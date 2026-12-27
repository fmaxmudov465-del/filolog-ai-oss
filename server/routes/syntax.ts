import type { Express } from "express";
import path from "path";
import {
  createHash,
} from "crypto";
import multer from "multer";
import {
  STUDENT_CHECK_INSTRUCTION,
  STUDENT_CHECK_SCHEMA,
  SYNTAX_ANALYZE_INSTRUCTION,
  SYNTAX_BATCH_SCHEMA,
  TEXTBOOK_QA_INSTRUCTION,
  TEXTBOOK_QA_SCHEMA,
} from "../syntaxPrompts.ts";
import {
  extractDocxBuffer,
  extractImageWithGemini,
  extractPdfBuffer,
} from "../textbookExtractor.ts";
import {
  attachCaller,
  consumeAiQuota,
  enforceAiQuota,
  enforceUploadLimit,
  getUsageSnapshot,
  logAiRequest,
  type AuthenticatedRequest,
} from "../accessControl.ts";
import {
  hasFullAccess,
  upgradeMessage,
} from "../permissions.ts";
import {
  SPEED_DIRECTIVES,
  getGeminiClient,
  normalizeText,
  buildCacheKey,
  getCachedResult,
  setCachedResult,
  callGeminiFast,
  mapGeminiError,
} from "../services/gemini.ts";
import { aiHandler, byKey } from "../aiHandler.ts";
import { InputError, asText } from "../validation.ts";

export function registerSyntaxRoutes(app: Express): void {
  /* ---------- Darslik asosida sintaktik tahlil endpoints ---------- */

  const syntaxUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 15 * 1024 * 1024, files: 1 },
  });
  const ALLOWED_TEXTBOOK_EXT = new Set([".pdf", ".docx", ".png", ".jpg", ".jpeg", ".webp"]);
  const ALLOWED_IMAGE_MIME = new Set(["image/png", "image/jpeg", "image/webp"]);
  function sanitizeSourceChunks(raw: unknown): Array<{
    lesson: string;
    title: string;
    page: string;
    text: string;
  }> {
    if (!Array.isArray(raw)) return [];
    return raw
      .slice(0, 10)
      .filter(
        (c): c is { lesson?: unknown; title?: unknown; page?: unknown; text?: unknown } =>
          Boolean(c) && typeof c === "object"
      )
      .map((c) => ({
        lesson: typeof c.lesson === "string" ? c.lesson.slice(0, 80) : "Manba bo‘limi",
        title: typeof c.title === "string" ? c.title.slice(0, 120) : "",
        page: typeof c.page === "string" ? c.page.slice(0, 60) : "ko‘rsatilmagan",
        text:
          typeof c.text === "string"
            ? c.text.replace(/[ \t]+/g, " ").trim().slice(0, 1400)
            : "",
      }))
      .filter((c) => c.text.length > 0);
  }
  function formatSourceBlock(
    sourceTitle: string,
    chunks: Array<{ lesson: string; title: string; page: string; text: string }>
  ): string {
    if (chunks.length === 0) {
      return `MANBA: ${sourceTitle}\n(Ushbu manbadan mos qoida parchalari topilmadi — manbada mavjud bo‘lmagan qoidani unga nisbat bermang!)`;
    }
    const items = chunks.map(
      (c, i) =>
        `[${i + 1}] Manba: ${sourceTitle} | Dars/Bo‘lim: ${c.lesson} | Sahifa: ${c.page}${c.title ? ` | Sarlavha: ${c.title}` : ""}\n${c.text}`
    );
    return `TANLANGAN DARSLIK VA MANBA PARCHALARI:\n${items.join("\n\n---\n\n")}`;
  }
  app.post(
    "/api/syntax/extract",
    attachCaller,
    (req: AuthenticatedRequest, res, next) => {
      // Fayl xotiraga olinishidan oldin kirish tekshiriladi
      if (!hasFullAccess(req.caller!)) {
        res.status(req.caller!.uid ? 403 : 401).json({
          error: upgradeMessage(req.caller!, "Fayl yuklash"),
        });
        return;
      }
      next();
    },
    enforceUploadLimit,
    (req, res, next) => {
      syntaxUpload.single("file")(req, res, (err: unknown) => {
        if (err) {
          const code = (err as { code?: string })?.code;
          res.status(400).json({
            error:
              code === "LIMIT_FILE_SIZE"
                ? "Fayl hajmi 15 MB dan oshmasligi kerak."
                : "Faylni qabul qilishda xatolik yuz berdi.",
          });
          return;
        }
        next();
      });
    },
    async (req: AuthenticatedRequest, res) => {
      const started = Date.now();
      const caller = req.caller!;
      try {
        const file = req.file;
        if (!file || !file.buffer || file.buffer.length === 0) {
          res.status(400).json({
            error: "Iltimos, PDF, DOCX yoki rasm faylini tanlang.",
          });
          return;
        }

        const safeOriginalName = path.basename(file.originalname || "manba");
        const ext = path.extname(safeOriginalName).toLowerCase();
        if (!ALLOWED_TEXTBOOK_EXT.has(ext)) {
          res.status(400).json({
            error:
              "Faqat PDF, DOCX, PNG, JPG yoki WEBP formatidagi darslik va rasmlar qabul qilinadi.",
          });
          return;
        }

        if (ext === ".pdf") {
          const extracted = await extractPdfBuffer(file.buffer, safeOriginalName);
          res.json({
            extracted,
            usage: getUsageSnapshot(caller),
          });
          return;
        }

        if (ext === ".docx") {
          const extracted = await extractDocxBuffer(file.buffer, safeOriginalName);
          res.json({
            extracted,
            usage: getUsageSnapshot(caller),
          });
          return;
        }

        // Image OCR uses Gemini multimodal — enforce quota only for this path
        const ai = getGeminiClient();
        if (!ai) {
          res.status(503).json({
            error:
              "Serverda GEMINI_API_KEY sozlanmagan. Rasmni o‘qish (OCR) uchun API kalit talab qilinadi.",
          });
          return;
        }
        const mimeType = ALLOWED_IMAGE_MIME.has(file.mimetype)
          ? file.mimetype
          : ext === ".png"
            ? "image/png"
            : ext === ".webp"
              ? "image/webp"
              : "image/jpeg";

        let allowed = false;
        enforceAiQuota(req, res, () => {
          allowed = true;
        });
        if (!allowed) return;

        const snapshotBefore = getUsageSnapshot(caller);
        if (!caller.isAdmin && snapshotBefore.remaining <= 0) {
          res.status(429).json({
            error:
              "Bugungi AI so‘rovlar limitingiz tugadi. PDF/DOCX fayllarni esa cheklovsiz yuklashingiz mumkin.",
            usage: snapshotBefore,
          });
          return;
        }

        const extracted = await extractImageWithGemini(
          ai,
          file.buffer,
          mimeType,
          safeOriginalName
        );
        const usage = consumeAiQuota(caller);
        logAiRequest({
          role: caller.role,
          subjectTag: caller.subjectTag,
          endpoint: "syntax-ocr",
          lab: "syntax",
          status: 200,
          durationMs: Date.now() - started,
        });
        res.json({ extracted, usage });
      } catch (error) {
        console.error("FILOLOG AI syntax extract error:", error);
        res.status(500).json({
          error:
            "Fayldan matn ajratib olishda xatolik yuz berdi. Fayl buzilmaganini va formatini tekshiring.",
        });
      }
    }
  );
  app.post(
    "/api/syntax/analyze",
    attachCaller,
    enforceAiQuota,
    aiHandler({ name: "syntax analyze", endpoint: "syntax-analyze", lab: "syntax" }, (body, caller) => {

        const { sentences, topicId, topicTitle, sourceId, sourceTitle, sourceChunks } =
          body;

        const cleanSentences = Array.isArray(sentences)
          ? sentences
              .filter((s): s is string => typeof s === "string")
              .map((s) => s.trim())
              .filter((s) => s.length >= 2)
              .slice(0, 8)
              .map((s) => s.slice(0, 600))
          : [];

        if (cleanSentences.length === 0) {
          throw new InputError(400, "Iltimos, tahlil qilish uchun kamida bitta gap kiriting.");
        }

        if (cleanSentences.length > 1 && !hasFullAccess(caller)) {
          throw new InputError(403, upgradeMessage(caller, "Bir nechta gapni birdaniga tahlil qilish"));
        }

        const safeTopicId =
          typeof topicId === "string" && topicId.trim()
            ? topicId.trim().slice(0, 40)
            : "yigiq_yoyiq";
        const safeTopicTitle =
          typeof topicTitle === "string" && topicTitle.trim()
            ? topicTitle.trim().slice(0, 120)
            : "Yig‘iq va yoyiq gap";
        const safeSourceTitle =
          typeof sourceTitle === "string" && sourceTitle.trim()
            ? sourceTitle.trim().slice(0, 180)
            : "Ona tili. 8-sinf uchun darslik (2019)";
        const safeChunks = sanitizeSourceChunks(sourceChunks);

        const safeSourceId = typeof sourceId === "string" ? sourceId : "";
        const chunksHash = createHash("sha256")
          .update(JSON.stringify(safeChunks))
          .digest("hex")
          .slice(0, 16);

        const sentenceKey = (sentence: string) =>
          buildCacheKey("syntax-sentence-v3", {
            sentence: normalizeText(sentence),
            topicId: safeTopicId,
            topicTitle: safeTopicTitle,
            sourceId: safeSourceId,
            sourceTitle: safeSourceTitle,
            chunksHash,
          });

        // Har bir gap alohida keshlanadi: faqat keshda yo'qlari AI'ga yuboriladi
        const resolved: Array<unknown | undefined> = new Array(cleanSentences.length);
        const missing: Array<{ index: number; sentence: string; key: string }> = [];

        for (let i = 0; i < cleanSentences.length; i++) {
          const key = sentenceKey(cleanSentences[i]);
          const hit = getCachedResult(key);
          if (hit !== undefined) {
            resolved[i] = hit;
          } else {
            missing.push({ index: i, sentence: cleanSentences[i], key });
          }
        }

        return {
          cacheEndpoint: "syntax-analyze-cache",
          cached: () => (missing.length === 0 ? resolved : undefined),
          run: async (ai) => {
          const sourceBlock = formatSourceBlock(safeSourceTitle, safeChunks);
          const syntaxSystemInstruction = SYNTAX_ANALYZE_INSTRUCTION + SPEED_DIRECTIVES.syntax;

          // Keep <= 4 uncached sentences in a SINGLE API call to halve Free Tier RPM bursts
          // and daily quota consumption; only split into 2 batches for larger sets (5–8 sentences).
          const groups: Array<typeof missing> = [];
          if (missing.length <= 4) {
            groups.push(missing);
          } else {
            const mid = Math.ceil(missing.length / 2);
            groups.push(missing.slice(0, mid), missing.slice(mid));
          }

          const batchResponses: Array<{ group: typeof missing; list: unknown[] }> = [];
          for (let gi = 0; gi < groups.length; gi++) {
            const group = groups[gi];
            const groupKey = buildCacheKey("syntax-group-v3", {
              keys: group.map((g) => g.key),
            });
            const inputPrompt = [
              sourceBlock,
              `TANLANGAN MAVZU: ${safeTopicTitle} (${safeTopicId})`,
              `TAHLIL QILINADIGAN GAPLAR (${group.length} ta):`,
              group.map((g, idx) => `${idx + 1}. ${g.sentence}`).join("\n"),
              `HAR BIR GAP uchun results massivida aynan shu tartibda 1 ta to‘liq 8 bosqichli obyekt qaytaring. Har bir tokens elementi asl gap tartibida bo‘lsin.`,
            ].join("\n\n");

            const { parsed } = await callGeminiFast(ai, {
              input: inputPrompt,
              systemInstruction: syntaxSystemInstruction,
              schema: SYNTAX_BATCH_SCHEMA,
              dedupKey: groupKey,
              timeoutOverrideMs: group.length >= 3 ? 28_000 : undefined,
            });
            const parsedObj = parsed as { results?: unknown[] };
            const list = Array.isArray(parsedObj?.results) ? parsedObj.results : [];
            batchResponses.push({ group, list });
          }

          for (const { group, list } of batchResponses) {
            for (let j = 0; j < group.length; j++) {
              const item = list[j];
              if (item !== undefined) {
                resolved[group[j].index] = item;
                setCachedResult(group[j].key, item);
              }
            }
          }

          const finalResults = resolved.filter((r) => r !== undefined);
            return finalResults;
          },
          reply: (results, usage) => ({
            results,
            sourceTitle: safeSourceTitle,
            topicId: safeTopicId,
            usage,
            timestamp: new Date().toISOString(),
          }),
        };
      })
  );
  app.post(
    "/api/syntax/check-student",
    attachCaller,
    enforceAiQuota,
    aiHandler({ name: "syntax check-student", endpoint: "syntax-check-student", lab: "syntax" }, (body, caller) => {

        const {
          sentence,
          topicTitle,
          sourceTitle,
          sourceChunks,
          studentAnalysis,
        } = body;

        if (typeof sentence !== "string" || sentence.trim().length < 2) {
          throw new InputError(400, "Iltimos, tekshiriladigan gapni kiriting.");
        }
        const safeSentence = sentence.trim().slice(0, 600);
        const safeSourceTitle =
          typeof sourceTitle === "string" && sourceTitle.trim()
            ? sourceTitle.trim().slice(0, 180)
            : "Ona tili. 8-sinf uchun darslik (2019)";
        const safeTopicTitle =
          typeof topicTitle === "string" && topicTitle.trim()
            ? topicTitle.trim().slice(0, 120)
            : "Yig‘iq va yoyiq gap";
        const safeChunks = sanitizeSourceChunks(sourceChunks);
        const stu =
          studentAnalysis && typeof studentAnalysis === "object"
            ? (studentAnalysis as Record<string, unknown>)
            : {};

        const checkCacheKey = buildCacheKey("syntax-check-v2", {
          sentence: normalizeText(safeSentence),
          topicTitle: normalizeText(safeTopicTitle),
          sourceTitle: normalizeText(safeSourceTitle),
          chunksHash: createHash("sha256")
            .update(JSON.stringify(safeChunks))
            .digest("hex")
            .slice(0, 16),
          student: {
            subject: normalizeText(asText(stu.subject)).slice(0, 240),
            predicate: normalizeText(asText(stu.predicate)).slice(0, 240),
            secondaryMembers: normalizeText(asText(stu.secondaryMembers)).slice(0, 350),
            sentenceType: normalizeText(asText(stu.sentenceType)).slice(0, 80),
            reasoning: normalizeText(asText(stu.reasoning)).slice(0, 500),
          },
        });

        return {
          lab: "syntax",
          cacheEndpoint: "syntax-check-student-cache",
          ...byKey(checkCacheKey, async (ai) => {

          const inputPrompt = [
            formatSourceBlock(safeSourceTitle, safeChunks),
            `MAVZU: ${safeTopicTitle}`,
            `GAP: ${safeSentence}`,
            `O‘QUVCHINING O‘Z TAHLILI:\n- Ega: ${(asText(stu.subject) || "(kiritilmagan)").slice(0, 240)}\n- Kesim: ${(asText(stu.predicate) || "(kiritilmagan)").slice(0, 240)}\n- Ikkinchi darajali bo‘laklar: ${(asText(stu.secondaryMembers) || "(kiritilmagan)").slice(0, 350)}\n- Gap turi (yig‘iq/yoyiq): ${(asText(stu.sentenceType) || "(kiritilmagan)").slice(0, 80)}\n- O‘quvchi izohi: ${(asText(stu.reasoning) || "(kiritilmagan)").slice(0, 500)}`,
          ].join("\n\n");

          const { parsed } = await callGeminiFast(ai, {
            input: inputPrompt,
            systemInstruction: STUDENT_CHECK_INSTRUCTION + SPEED_DIRECTIVES.syntax,
            schema: STUDENT_CHECK_SCHEMA,
            dedupKey: checkCacheKey,
          });

          // Guarantee mathematical consistency of scoreLabel & overallStatus
          if (parsed && typeof parsed === "object" && Array.isArray((parsed as Record<string, unknown>).feedbackItems)) {
            const obj = parsed as Record<string, unknown>;
            const items = obj.feedbackItems as Array<{ status?: string }>;
            if (items.length > 0) {
              const correctCount = items.filter((it) => it?.status === "correct").length;
              const partialCount = items.filter((it) => it?.status === "partial").length;
              obj.scoreLabel = `${correctCount} / ${items.length}`;
              if (correctCount === items.length) {
                obj.overallStatus = "correct";
              } else if (correctCount === 0 && partialCount === 0) {
                obj.overallStatus = "incorrect";
              } else {
                obj.overallStatus = "partial";
              }
            }
          }
            return parsed;
          }),
          reply: (result, usage) => ({ result, usage, timestamp: new Date().toISOString() }),
        };
      })
  );
  app.post(
    "/api/syntax/ask-source",
    attachCaller,
    enforceAiQuota,
    aiHandler({ name: "syntax ask-source", endpoint: "syntax-ask", lab: "syntax" }, (body, caller) => {

        const { question, sourceTitle, sourceChunks } = body;
        if (typeof question !== "string" || question.trim().length < 2) {
          throw new InputError(400, "Iltimos, darslik bo‘yicha savolingizni kiriting.");
        }
        const safeQuestion = question.trim().slice(0, 1200);
        const safeSourceTitle =
          typeof sourceTitle === "string" && sourceTitle.trim()
            ? sourceTitle.trim().slice(0, 180)
            : "Ona tili. 8-sinf uchun darslik (2019)";
        const safeChunks = sanitizeSourceChunks(sourceChunks);

        const cacheKey = buildCacheKey("syntax-ask", {
          question: normalizeText(safeQuestion),
          sourceTitle: normalizeText(safeSourceTitle),
          chunksHash: createHash("sha256")
            .update(JSON.stringify(safeChunks))
            .digest("hex")
            .slice(0, 16),
        });

        return {
          lab: "syntax",
          cacheEndpoint: "syntax-ask-cache",
          ...byKey(cacheKey, async (ai) => {

          const inputPrompt = [
            formatSourceBlock(safeSourceTitle, safeChunks),
            `FOYDALANUVCHI SAVOLI:\n${safeQuestion}`,
          ].join("\n\n");

          const { parsed } = await callGeminiFast(ai, {
            input: inputPrompt,
            systemInstruction:
              TEXTBOOK_QA_INSTRUCTION +
              "\n\nTEZKORLIK: Qisqa, aniq va faqat manbaga tayangan holda javob bering.",
            schema: TEXTBOOK_QA_SCHEMA,
            dedupKey: cacheKey,
          });
            return parsed;
          }),
          reply: (result, usage) => ({ result, usage, timestamp: new Date().toISOString() }),
        };
      })
  );
}
