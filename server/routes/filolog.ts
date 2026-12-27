import type { Express } from "express";
import {
  LAB_SCHEMAS,
  LAB_SYSTEM_INSTRUCTIONS,
  MUMTOZ_COMMENTARY_INSTRUCTION,
  MUMTOZ_COMMENTARY_SCHEMA,
  USTOZ_INSTRUCTION,
  USTOZ_SCHEMA,
  type LabId,
} from "../prompts.ts";
import {
  ESSAY_SCHEMAS,
  ESSAY_SYSTEM_INSTRUCTIONS,
  type EssayMode,
} from "../essayPrompts.ts";
import {
  attachCaller,
  enforceAiQuota,
} from "../accessControl.ts";
import { aiHandler, byKey } from "../aiHandler.ts";
import { InputError } from "../validation.ts";
import {
  hasFullAccess,
  upgradeMessage,
} from "../permissions.ts";
import {
  FAST_MODEL,
  EDITOR_FALLBACK_MODEL,
  VALID_LABS,
  SPEED_DIRECTIVES,
  normalizeText,
  buildCacheKey,
  callGeminiFast,
} from "../services/gemini.ts";
import { articlesPrompt, fetchArticles, selectArticles } from "../services/knowledge.ts";

export function registerFilologRoutes(app: Express): void {
  // AI Endpoints — open to guests & registered users, strictly quota-gated server-side
  app.post(
    "/api/filolog/analyze",
    attachCaller,
    enforceAiQuota,
    aiHandler({ name: "analyze", endpoint: "analyze", lab: "unknown" }, async (body, caller) => {

        const { lab, mode, text, options } = body;

        if (typeof lab !== "string" || !VALID_LABS.has(lab)) {
          throw new InputError(400, "Noto‘g‘ri laboratoriya turi tanlandi.");
        }
        if (typeof text !== "string" || text.trim().length === 0) {
          throw new InputError(400, "Iltimos, tahlil uchun matn kiriting.");
        }
        if (text.length > 20000) {
          throw new InputError(400, "Matn hajmi juda katta. Maksimal 20 000 ta belgi kiritish mumkin.");
        }

        const typedLab = lab as LabId;
        const safeMode = typeof mode === "string" ? mode.slice(0, 80) : "default";
        const safeOptions =
          options && typeof options === "object"
            ? JSON.stringify(options).slice(0, 1000)
            : "";

        const countUzbekVowels = (line: string): number => {
          const matches = line.match(/o['‘’ʻʼ`′]|[aeiou]/gi);
          return matches ? matches.length : 0;
        };

        const analyzePoemSyllables = (poemText: string) => {
          const lines = poemText
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter((l) => l.length > 0);
          const counted = lines.map((line, index) => ({
            index: index + 1,
            line,
            syllables: countUzbekVowels(line),
          }));
          const validCounts = counted.filter((c) => c.syllables > 0);
          const freq = new Map<number, number>();
          for (const item of validCounts) {
            freq.set(item.syllables, (freq.get(item.syllables) ?? 0) + 1);
          }
          let topCount = 0;
          let topFreq = 0;
          for (const [count, countFreq] of freq.entries()) {
            if (
              countFreq > topFreq ||
              (countFreq === topFreq && count > topCount)
            ) {
              topCount = count;
              topFreq = countFreq;
            }
          }
          const isMajoritySame =
            validCounts.length > 0 && topFreq > validCounts.length / 2;
          const detectedLabel = isMajoritySame
            ? `barmoq vazni, ${topCount} bo‘g‘in`
            : null;
          const linesBlock = counted
            .map((c) => `${c.index}-misra (${c.syllables} bo‘g‘in): ${c.line}`)
            .join("\n");
          const sequence = counted.map((c) => c.syllables).join(", ");
          const summary = detectedLabel
            ? `${detectedLabel} (${topFreq}/${validCounts.length} misrada bir xil)`
            : "Misralar bo‘yicha bo‘g‘in soni turlicha";

          return {
            counted,
            topCount,
            topFreq,
            totalValid: validCounts.length,
            isMajoritySame,
            detectedLabel,
            sequence,
            promptBlock: [
              "KOD ORQALI HISOBLANGAN BO‘G‘INLAR SONI (unli harflar: a, e, i, o, u, o‘ bo‘yicha tayyor ma’lumot):",
              linesBlock,
              `Bo‘g‘inlar ketma-ketligi: ${sequence}`,
              `Dastlabki vazn xulosasi: ${summary}`,
              detectedLabel
                ? `MUHIM: Misralarning aksariyatida bo‘g‘inlar soni bir xil (${topCount}). Shu sababli vaznni «${detectedLabel}» deb chiqaring va turoqlarini aniq ko‘rsating. «Erkin vazn» demang.`
                : "",
            ]
              .filter(Boolean)
              .join("\n"),
          };
        };

        const poetrySyllables =
          typedLab === "poetry" ? analyzePoemSyllables(text) : null;

        const lexArticles =
          typedLab === "lexicographer"
            ? selectArticles(text, await fetchArticles())
            : [];

        const cacheKey = buildCacheKey("analyze", {
          lab: typedLab,
          mode: safeMode,
          text: normalizeText(text),
          options: safeOptions,
          ...(typedLab === "lexicographer" ? { lexV: 2 } : {}),
          ...(poetrySyllables ? { syllableSeq: poetrySyllables.sequence } : {}),
          ...(lexArticles.length
            ? { articles: lexArticles.map((a) => `${a.id}:${a.updatedAt}`) }
            : {}),
        });

        return {
          lab: typedLab,
          ...byKey(cacheKey, async (ai) => {

          const promptParts = [
            `Laboratoriya: ${typedLab}`,
            `Rejim: ${safeMode}`,
            safeOptions ? `Qo‘shimcha sozlamalar: ${safeOptions}` : "",
            poetrySyllables ? poetrySyllables.promptBlock : "",
            lexArticles.length ? articlesPrompt(lexArticles) : "",
            `Foydalanuvchi matni / so‘rovi:\n"""\n${text.trim()}\n"""`,
          ]
            .filter(Boolean)
            .join("\n\n");

          const { parsed } = await callGeminiFast(ai, {
            input: promptParts,
            systemInstruction:
              LAB_SYSTEM_INSTRUCTIONS[typedLab] + SPEED_DIRECTIVES.analyze,
            schema: LAB_SCHEMAS[typedLab],
            dedupKey: cacheKey,
            ...(typedLab === "editor"
              ? {
                  primaryModel: FAST_MODEL,
                  fallbackModel: EDITOR_FALLBACK_MODEL,
                }
              : {}),
          });

          let finalResult: unknown = parsed;
          if (
            typedLab === "poetry" &&
            poetrySyllables?.detectedLabel &&
            parsed &&
            typeof parsed === "object"
          ) {
            const p = parsed as Record<string, unknown>;
            const fm =
              p.formAndMeter && typeof p.formAndMeter === "object"
                ? { ...(p.formAndMeter as Record<string, unknown>) }
                : {};
            const existingMeter =
              typeof fm.meterName === "string" ? fm.meterName.trim() : "";
            const labelRegex = new RegExp(
              `barmoq\\s+vazni\\s*,\\s*${poetrySyllables.topCount}\\s+bo['‘’]g['‘’]in`,
              "i"
            );
            if (!labelRegex.test(existingMeter)) {
              const cleanedMeter = existingMeter
                .replace(/erkin\s+vazn|sarbast/gi, "")
                .replace(/^[\s—–:,-]+/, "")
                .trim();
              fm.meterName = cleanedMeter
                ? `${poetrySyllables.detectedLabel} — ${cleanedMeter}`
                : poetrySyllables.detectedLabel;
            }
            fm.tradition = "Barmoq vazni";
            finalResult = { ...p, formAndMeter: fm };
          }
          if (
            typedLab === "lexicographer" &&
            finalResult &&
            typeof finalResult === "object"
          ) {
            finalResult = {
              ...(finalResult as Record<string, unknown>),
              knowledgeSources: lexArticles.map((a) => ({
                id: a.id,
                title: a.title,
              })),
            };
          }
            return finalResult;
          }),
          reply: (result, usage) => ({
            result,
            usage,
            meta: { lab: typedLab, mode: safeMode, timestamp: new Date().toISOString() },
          }),
        };
      })
  );
  app.post(
    "/api/filolog/mumtoz-commentary",
    attachCaller,
    enforceAiQuota,
    aiHandler({ name: "mumtoz-commentary", endpoint: "mumtoz", lab: "mumtoz" }, (body, caller) => {

        const { authorName, era, focus, question, works } = body;
        if (typeof authorName !== "string" || authorName.trim().length === 0) {
          throw new InputError(400, "Iltimos, mumtoz adibni tanlang.");
        }
        if (typeof question === "string" && question.length > 4000) {
          throw new InputError(400, "Savol juda uzun. Maksimal 4 000 ta belgi kiritish mumkin.");
        }

        const safeAuthor = authorName.trim().slice(0, 120);
        const safeEra = typeof era === "string" ? era.slice(0, 100) : "";
        const safeFocus = typeof focus === "string" ? focus.slice(0, 120) : "Umumiy ilmiy sharh";
        const safeWorks = Array.isArray(works)
          ? works.slice(0, 10).filter((w): w is string => typeof w === "string").join(", ")
          : "";
        const safeQuestion =
          typeof question === "string" && question.trim()
            ? question.trim().slice(0, 2000)
            : `${safeAuthor} ijodi va o‘zbek mumtoz adabiyotidagi o‘rni bo‘yicha «${safeFocus}» yo‘nalishida akademik sharh bering.`;

        const cacheKey = buildCacheKey("mumtoz", {
          author: normalizeText(safeAuthor),
          era: normalizeText(safeEra),
          focus: normalizeText(safeFocus),
          question: normalizeText(safeQuestion),
        });

        return {
          lab: "mumtoz",
          ...byKey(cacheKey, async (ai) => {

          const promptParts = [
            `Mumtoz adib: ${safeAuthor}`,
            safeEra ? `Davri: ${safeEra}` : "",
            safeWorks ? `Ma’lum asarlari (ma’lumot uchun): ${safeWorks}` : "",
            `Sharh yo‘nalishi: ${safeFocus}`,
            `Tadqiqot savoli / mavzu:\n"""\n${safeQuestion}\n"""`,
            `MUHIM ESLATMA: To‘qima bayt, misra, sahifa raqami, nashr ma’lumoti yoki tasdiqlanmagan sana yozmang. Faktlar va talqinlarni alohida ajrating, bahsli holatlarni ochiq ko‘rsating.`,
          ]
            .filter(Boolean)
            .join("\n\n");

          const { parsed } = await callGeminiFast(ai, {
            input: promptParts,
            systemInstruction:
              MUMTOZ_COMMENTARY_INSTRUCTION + SPEED_DIRECTIVES.mumtoz,
            schema: MUMTOZ_COMMENTARY_SCHEMA,
            dedupKey: cacheKey,
          });
            return parsed;
          }),
          reply: (result, usage) => ({
            result,
            usage,
            meta: { author: safeAuthor, focus: safeFocus, timestamp: new Date().toISOString() },
          }),
        };
      })
  );
  app.post(
    "/api/filolog/ustoz",
    attachCaller,
    enforceAiQuota,
    aiHandler({ name: "ustoz", endpoint: "ustoz", lab: "ustoz" }, async (body, caller) => {

        const { question, field } = body;
        if (typeof question !== "string" || question.trim().length === 0) {
          throw new InputError(400, "Iltimos, savolingizni kiriting.");
        }
        if (question.length > 5000) {
          throw new InputError(400, "Savol juda uzun. Maksimal 5 000 ta belgi kiritish mumkin.");
        }

        const safeField =
          typeof field === "string" && field.trim()
            ? field.trim().slice(0, 120)
            : "Umumiy filologiya";

        const articles = selectArticles(question, await fetchArticles());
        const cacheKey = buildCacheKey("ustoz", {
          field: normalizeText(safeField),
          question: normalizeText(question),
          // Maqola o'zgarsa eski javob keshdan qaytmaydi
          ...(articles.length ? { articles: articles.map((a) => `${a.id}:${a.updatedAt}`) } : {}),
        });

        return {
          lab: "ustoz",
          ...byKey(cacheKey, async (ai) => {

          const promptParts = [
            `Yo‘nalish: ${safeField}`,
            `Tadqiqot savoli:\n"""\n${question.trim()}\n"""`,
            `MUHIM: Ta’rif, batafsil tushuntirish, misollar, tasdiqlangan dalillar, adabiy talqinlar, bahsli/noaniq jihatlar hamda faqat ishonchli haqiqiy manbalar ro‘yxatini alohida ajratib bering.`,
            ...(articles.length ? [articlesPrompt(articles)] : []),
          ].join("\n\n");

          const { parsed } = await callGeminiFast(ai, {
            input: promptParts,
            systemInstruction: USTOZ_INSTRUCTION + SPEED_DIRECTIVES.ustoz,
            schema: USTOZ_SCHEMA,
            dedupKey: cacheKey,
          });
            // Ro'yxatni model emas, server qo'yadi
            return {
              ...(parsed as Record<string, unknown>),
              knowledgeSources: articles.map((a) => ({ id: a.id, title: a.title })),
            };
          }),
          reply: (result, usage) => ({
            result,
            usage,
            meta: { field: safeField, timestamp: new Date().toISOString() },
          }),
        };
      })
  );
  // Essay Laboratory endpoint (create, check, mentor, certificate)
  const VALID_ESSAY_MODES: ReadonlySet<string> = new Set<EssayMode>([
    "create",
    "check",
    "mentor",
    "certificate",
  ]);
  app.post(
    "/api/filolog/essay",
    attachCaller,
    enforceAiQuota,
    aiHandler({ name: "essay", endpoint: "essay", lab: "essay" }, (body, caller) => {

        const {
          mode,
          topic,
          essayText,
          essayType,
          length,
          level,
          notes,
          step,
          studentAnswer,
        } = body;

        if (typeof mode !== "string" || !VALID_ESSAY_MODES.has(mode)) {
          throw new InputError(400, "Noto‘g‘ri esse rejimi tanlandi.");
        }
        const typedMode = mode as EssayMode;
        const modeLabel = `essay:${typedMode}`;

        if (typedMode === "certificate" && !hasFullAccess(caller)) {
          throw new InputError(403, upgradeMessage(caller, "Sertifikat bahosi"));
        }

        const safeTopic = typeof topic === "string" ? topic.trim().slice(0, 600) : "";
        const safeText = typeof essayText === "string" ? essayText.trim() : "";
        const safeNotes = typeof notes === "string" ? notes.trim().slice(0, 1500) : "";
        const safeStudentAnswer =
          typeof studentAnswer === "string" ? studentAnswer.trim().slice(0, 4000) : "";

        if (safeText.length > 20000) {
          throw new InputError(400, "Esse matni juda uzun. Maksimal 20 000 ta belgi kiritish mumkin.");
        }

        if (typedMode === "create" && !safeTopic) {
          throw new InputError(400, "Iltimos, esse mavzusini kiriting.");
        }
        if ((typedMode === "check" || typedMode === "certificate") && safeText.length < 30) {
          throw new InputError(400, "Tahlil qilish uchun kamida 30 belgidan iborat esse matnini kiriting.");
        }
        if (typedMode === "mentor" && !safeTopic && !safeText && !safeStudentAnswer) {
          throw new InputError(400, "Ustoz rejimi uchun mavzu yoki yozgan matningizni kiriting.");
        }

        const safeEssayType =
          typeof essayType === "string" ? essayType.slice(0, 60) : "muhokama";
        const safeLength =
          typeof length === "string" ? length.slice(0, 40) : "orta";
        const safeLevel =
          typeof level === "string" ? level.slice(0, 40) : "orta";
        const safeStep =
          typeof step === "string" ? step.slice(0, 40) : "topic_analysis";

        const promptParts: string[] = [];
        if (typedMode === "create") {
          const lengthMap: Record<string, string> = {
            qisqa: "Qisqa (taxminan 200–250 so‘z)",
            orta: "O‘rtacha (taxminan 300–400 so‘z)",
            keng: "Kengaytirilgan (taxminan 500–650 so‘z)",
          };
          const levelMap: Record<string, string> = {
            boshlangich: "Boshlang‘ich (maktab o‘quvchilari uchun tushunarli)",
            orta: "O‘rta (litsey / kollej / abituriyent darajasi)",
            akademik: "Akademik (oliy ta’lim va tadqiqot darajasi)",
          };
          promptParts.push(
            `Vazifa: Esse yaratish`,
            `Esse mavzusi: ${safeTopic}`,
            `Esse turi: ${safeEssayType}`,
            `Hajmi: ${lengthMap[safeLength] || safeLength}`,
            `Murakkablik darajasi: ${levelMap[safeLevel] || safeLevel}`,
            safeNotes ? `Qo‘shimcha ko‘rsatmalar: ${safeNotes}` : ""
          );
        } else if (typedMode === "check") {
          promptParts.push(
            `Vazifa: Esse matnini barcha 8 mezon bo‘yicha sinchiklab tekshirish`,
            safeTopic ? `Esse mavzusi: ${safeTopic}` : "",
            `Tekshiriladigan esse matni:\n"""\n${safeText}\n"""`
          );
        } else if (typedMode === "mentor") {
          promptParts.push(
            `Vazifa: Ustoz rejimi — tayyor esse YOZMA, talabani bosqichma-bosqich yo‘naltir`,
            `Bosqich kodi: ${safeStep}`,
            safeTopic ? `Esse mavzusi: ${safeTopic}` : "",
            safeStudentAnswer
              ? `Talabaning javobi / tezisi / fikri:\n"""\n${safeStudentAnswer}\n"""`
              : "",
            safeText ? `Talabaning joriy qoralamasi:\n"""\n${safeText}\n"""` : ""
          );
        } else {
          promptParts.push(
            `Vazifa: Milliy sertifikatga tayyorgarlik mezonlari bo‘yicha taxminiy o‘quv baholash`,
            safeTopic ? `Esse mavzusi: ${safeTopic}` : "",
            `Baholanadigan esse matni:\n"""\n${safeText}\n"""`,
            `ESLATMA: Natijani rasmiy sertifikat bahosi sifatida ko‘rsatma; taxminiy o‘quv bahosi deb ochiq yoz.`
          );
        }

        const cacheKey = buildCacheKey("essay", {
          mode: typedMode,
          topic: normalizeText(safeTopic),
          text: normalizeText(safeText),
          essayType: safeEssayType,
          length: safeLength,
          level: safeLevel,
          notes: normalizeText(safeNotes),
          step: safeStep,
          studentAnswer: normalizeText(safeStudentAnswer),
        });

        return {
          lab: modeLabel,
          ...byKey(cacheKey, async (ai) => {

          const essaySpeedDirective =
            typedMode === "create"
              ? SPEED_DIRECTIVES.essayCreate
              : SPEED_DIRECTIVES.essayAnalysis;

          const { parsed } = await callGeminiFast(ai, {
            input: promptParts.filter(Boolean).join("\n\n"),
            systemInstruction:
              ESSAY_SYSTEM_INSTRUCTIONS[typedMode] + essaySpeedDirective,
            schema: ESSAY_SCHEMAS[typedMode],
            dedupKey: cacheKey,
          });
            return parsed;
          }),
          reply: (result, usage) => ({
            result,
            usage,
            meta: { mode: typedMode, timestamp: new Date().toISOString() },
          }),
        };
      })
  );
  app.post(
    "/api/filolog/followup",
    attachCaller,
    enforceAiQuota,
    aiHandler({ name: "followup", endpoint: "followup", lab: "unknown" }, (body, caller) => {

        const { lab, context, question, history } = body;
        if (typeof lab !== "string" || !VALID_LABS.has(lab)) {
          throw new InputError(400, "Noto‘g‘ri laboratoriya turi tanlandi.");
        }
        if (typeof question !== "string" || question.trim().length === 0) {
          throw new InputError(400, "Iltimos, savolingizni kiriting.");
        }
        if (question.length > 4000) {
          throw new InputError(400, "Savol juda uzun. Maksimal 4 000 ta belgi kiritish mumkin.");
        }

        const typedLab = lab as LabId;
        const safeContext =
          typeof context === "string" ? context.slice(0, 8000) : "";
        const recentHistory = Array.isArray(history)
          ? history
              .slice(-8)
              .filter(
                (m): m is { role: string; text: string } =>
                  Boolean(m) &&
                  typeof m.role === "string" &&
                  typeof m.text === "string"
              )
              .map(
                (m) =>
                  `${m.role === "user" ? "Foydalanuvchi" : "Filolog AI"}: ${m.text.slice(0, 1500)}`
              )
              .join("\n")
          : "";

        const followupCacheKey = buildCacheKey("followup", {
          lab: typedLab,
          context: normalizeText(safeContext).slice(0, 1600),
          history: recentHistory,
          question: normalizeText(question),
        });

        return {
          lab: typedLab,
          cacheEndpoint: "followup-cache",
          ...byKey(followupCacheKey, async (ai) => {

          const prompt = [
            safeContext ? `Joriy tahlil konteksti (MUHIM: javobni aynan shu so‘z/matn doirasida bering):\n${safeContext}` : "",
            recentHistory ? `Oldingi sessiya muhokamasi:\n${recentHistory}` : "",
            `Foydalanuvchining qo‘shimcha savoli:\n${question.trim()}`,
          ]
            .filter(Boolean)
            .join("\n\n");

          const systemFollowup = `${LAB_SYSTEM_INSTRUCTIONS[typedLab]}\n\nJORIY SESSIYA MUHOKAMASI QOIDALARI:\n- Javobni FAQAT yuqoridagi tahlil qilinayotgan so‘z yoki matn doirasida, oldingi kontekstni saqlagan holda bering.\n- Zarur bo‘lsa, qo‘shimcha aniq misollar va tushuntirishlar keltiring (to‘qima muallif iqtibosisiz, o‘zingiz tuzgan misolni «tuzilgan misol» deb belgilang).\n- Tasdiqlanmagan ma’lumot yoki soxta manba yozmang; noaniq bo‘lsa, «manba bilan tasdiqlanmagan» deb ochiq ayting.${SPEED_DIRECTIVES.followup}`;

          const { text: answer } = await callGeminiFast(ai, {
            input: prompt,
            systemInstruction: systemFollowup,
            dedupKey: followupCacheKey,
            ...(typedLab === "editor"
              ? {
                  primaryModel: FAST_MODEL,
                  fallbackModel: EDITOR_FALLBACK_MODEL,
                }
              : {}),
          });
            return answer;
          }),
          reply: (answer, usage) => ({ answer, usage, timestamp: new Date().toISOString() }),
        };
      })
  );
}
