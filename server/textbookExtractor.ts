import type { GoogleGenAI } from "@google/genai";
import mammoth from "mammoth";

export interface ExtractedChunk {
  id: string;
  topicIds: string[];
  lesson: string;
  title: string;
  page: number;
  pageLabel: string;
  kind: "rule" | "note" | "exercise" | "extracted";
  content: string;
}

export interface ExtractedTextbookResult {
  title: string;
  shortTitle: string;
  fileType: "pdf" | "docx" | "image";
  totalPages: number;
  usedOcr: boolean;
  chunks: ExtractedChunk[];
  warning?: string;
}

const TOPIC_KEYWORD_RULES: Array<{ topicId: string; patterns: RegExp[] }> = [
  {
    topicId: "yigiq_yoyiq",
    patterns: [/yig['‘`]?iq/i, /yoyiq/i, /51-dars/i],
  },
  {
    topicId: "sodda_qoshma",
    patterns: [/sodda\s+gap/i, /qo['‘`]?shma\s+gap/i, /30-dars/i],
  },
  {
    topicId: "gap_bolaklari",
    patterns: [/gap\s+bo['‘`]?lak/i, /35-dars/i],
  },
  {
    topicId: "ega_kesim",
    patterns: [/\bega\b/i, /\bkesim/i, /bog['‘`]?lama/i, /ot\s+kesim/i, /fe['‘`]?l\s+kesim/i],
  },
  {
    topicId: "ikkinchi_darajali",
    patterns: [/aniqlovchi/i, /to['‘`]?ldiruvchi/i, /\bhol\b/i, /holning/i, /ikkinchi\s+darajali/i],
  },
  {
    topicId: "atov_soz_gap",
    patterns: [/atov\s+gap/i, /so['‘`]?z-gap/i, /49-dars/i, /50-dars/i],
  },
  {
    topicId: "egali_egasiz",
    patterns: [/egali\s+gap/i, /egasiz\s+gap/i, /shaxsi\s+ma['‘`’]?lum/i, /shaxsi\s+noma['‘`’]?lum/i],
  },
  {
    topicId: "uyushiq_ajratilgan",
    patterns: [/uyushiq/i, /ajratilgan/i, /umumlashtiruvchi/i, /undalma/i, /kiritma/i],
  },
];

function detectTopicIds(text: string): string[] {
  const matched: string[] = [];
  for (const rule of TOPIC_KEYWORD_RULES) {
    if (rule.patterns.some((p) => p.test(text))) {
      matched.push(rule.topicId);
    }
  }
  return matched;
}

function detectLessonLabel(text: string, fallback: string): string {
  const match = text.match(/\b(\d{1,3}(?:[–-]\d{1,3})?-dars(?:lar)?)\b/i);
  if (match) return match[1];
  const bobMatch = text.match(/\b(\d{1,2}-(?:bo['‘`]?lim|bob|mavzu))\b/i);
  if (bobMatch) return bobMatch[1];
  return fallback;
}

function detectTitle(text: string, fallback: string): string {
  const lines = text
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 4 && l.length <= 120);
  const heading = lines.find((l) =>
    /(\d+-dars|bilib\s+oling|yig['‘`]?iq|yoyiq|ega|kesim|aniqlovchi|to['‘`]?ldiruvchi|\bhol\b|atov|uyushiq|ajratilgan|sintaksis)/i.test(
      l
    )
  );
  if (heading) return heading.slice(0, 95);
  return (lines[0] || fallback).slice(0, 95);
}

function sanitizeBaseName(fileName: string): string {
  const base = fileName.replace(/\.[a-z0-9]+$/i, "").replace(/[_-]+/g, " ").trim();
  return base.slice(0, 90) || "Yuklangan manba";
}

function detectChunkKind(text: string): ExtractedChunk["kind"] {
  if (/bilib\s+oling|ta['‘`’]?rif|qoida|deyiladi|hisoblanadi/i.test(text)) {
    return "rule";
  }
  if (/mashq|topshiriq|uyga\s+vazifa/i.test(text)) {
    return "exercise";
  }
  if (/eslatma|izoh/i.test(text)) {
    return "note";
  }
  return "extracted";
}

/**
 * Extract page-numbered text from a PDF buffer using Mozilla pdfjs-dist (legacy Node build).
 */
export async function extractPdfBuffer(
  buffer: Buffer,
  fileName: string
): Promise<ExtractedTextbookResult> {
  const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
    disableFontFace: true,
    verbosity: 0,
  });

  const pdfDoc = await loadingTask.promise;
  const totalPages = pdfDoc.numPages;
  const maxPagesToIndex = Math.min(totalPages, 200);
  const chunks: ExtractedChunk[] = [];
  let nonEmptyChars = 0;

  for (let pageNum = 1; pageNum <= maxPagesToIndex; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const content = await page.getTextContent();
    const parts: string[] = [];
    let lastY: number | null = null;

    for (const item of content.items) {
      if ("str" in item && typeof item.str === "string") {
        const currentY =
          "transform" in item && Array.isArray(item.transform)
            ? Number(item.transform[5])
            : null;
        if (lastY !== null && currentY !== null && Math.abs(currentY - lastY) > 6) {
          parts.push("\n");
        }
        parts.push(item.str);
        if ("hasEOL" in item && item.hasEOL) {
          parts.push("\n");
        } else {
          parts.push(" ");
        }
        if (currentY !== null) lastY = currentY;
      }
    }

    const pageText = parts
      .join("")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    if (pageText.length < 25) continue;
    nonEmptyChars += pageText.length;

    const lesson = detectLessonLabel(pageText, `${pageNum}-sahifa`);
    const title = detectTitle(pageText, `${pageNum}-bet`);
    const topicIds = detectTopicIds(pageText);

    // Keep chunks compact yet complete (cap very dense pages cleanly)
    chunks.push({
      id: `pdf-${Date.now()}-${pageNum}`,
      topicIds,
      lesson,
      title,
      page: pageNum,
      pageLabel: `${pageNum}-bet`,
      kind: detectChunkKind(pageText),
      content: pageText.slice(0, 3200),
    });
  }

  // Keep memory footprint healthy if user uploads a massive textbook
  const prioritized =
    chunks.length > 90
      ? [
          ...chunks.filter((c) => c.topicIds.length > 0 || c.kind === "rule"),
          ...chunks.filter((c) => c.topicIds.length === 0 && c.kind !== "rule"),
        ]
          .slice(0, 90)
          .sort((a, b) => a.page - b.page)
      : chunks;

  const cleanName = sanitizeBaseName(fileName);
  const warning =
    nonEmptyChars < 80
      ? "Ushbu PDF asosan skanerlangan rasmlardan iborat ko‘rinadi (ichki matn qatlami topilmadi). Kerakli sahifani rasm (JPG/PNG) ko‘rinishida yuklasangiz, OCR orqali o‘qib beraman."
      : totalPages > maxPagesToIndex
        ? `Darslik juda katta (${totalPages} bet). Dastlabki ${maxPagesToIndex} bet indekslashtirildi.`
        : undefined;

  return {
    title: cleanName,
    shortTitle: cleanName.slice(0, 32),
    fileType: "pdf",
    totalPages,
    usedOcr: false,
    chunks: prioritized,
    warning,
  };
}

/**
 * Extract structured text sections from a DOCX buffer via mammoth.
 */
export async function extractDocxBuffer(
  buffer: Buffer,
  fileName: string
): Promise<ExtractedTextbookResult> {
  const { value } = await mammoth.extractRawText({ buffer });
  const raw = (value || "").replace(/\r\n/g, "\n").trim();

  if (!raw) {
    return {
      title: sanitizeBaseName(fileName),
      shortTitle: sanitizeBaseName(fileName).slice(0, 32),
      fileType: "docx",
      totalPages: 0,
      usedOcr: false,
      chunks: [],
      warning: "DOCX hujjatidan matn topilmadi. Fayl bo‘sh yoki faqat rasmlardan iborat bo‘lishi mumkin.",
    };
  }

  const paragraphs = raw
    .split(/\n{2,}/)
    .map((p) => p.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean);

  const chunks: ExtractedChunk[] = [];
  let current = "";
  let sectionIdx = 1;

  const flush = () => {
    const trimmed = current.trim();
    if (!trimmed) return;
    const lesson = detectLessonLabel(trimmed, `${sectionIdx}-bo‘lim`);
    chunks.push({
      id: `docx-${Date.now()}-${sectionIdx}`,
      topicIds: detectTopicIds(trimmed),
      lesson,
      title: detectTitle(trimmed, `${sectionIdx}-bo‘lim`),
      page: sectionIdx,
      pageLabel: `${sectionIdx}-bo‘lim`,
      kind: detectChunkKind(trimmed),
      content: trimmed.slice(0, 3200),
    });
    sectionIdx++;
    current = "";
  };

  for (const para of paragraphs) {
    const looksLikeNewLesson = /^\d{1,3}-dars\b/i.test(para) && current.length > 200;
    if (looksLikeNewLesson || current.length + para.length > 2400) {
      flush();
    }
    current += (current ? "\n\n" : "") + para;
  }
  flush();

  const cleanName = sanitizeBaseName(fileName);
  return {
    title: cleanName,
    shortTitle: cleanName.slice(0, 32),
    fileType: "docx",
    totalPages: chunks.length,
    usedOcr: false,
    chunks: chunks.slice(0, 90),
  };
}

/**
 * OCR an uploaded textbook page image using Gemini multimodal Interactions API.
 */
export async function extractImageWithGemini(
  ai: GoogleGenAI,
  buffer: Buffer,
  mimeType: string,
  fileName: string
): Promise<ExtractedTextbookResult> {
  const base64 = buffer.toString("base64");
  const interaction = await ai.interactions.create({
    model: "gemini-3.5-flash-lite",
    input: [
      {
        type: "image",
        mime_type: mimeType,
        data: base64,
      },
      {
        type: "text",
        text: "Ushbu darslik yoki qo‘llanma sahifasidagi barcha o‘zbekcha matnni (sarlavha, dars raqami, «Bilib oling» qoidalari, mashqlar, misollar va pastki/yuqori sahifa raqami bilan) xatosiz, o‘zgartirmasdan ko‘chirib yozing. Agar sahifa raqami ko‘rinsa, eng oxirida [SAHIFA: X] shaklida yozing. Izoh qo‘shmang.",
      },
    ],
    store: false,
  });

  const extractedText = (interaction.output_text || "").trim();
  const pageMatch = extractedText.match(/\[SAHIFA:\s*(\d{1,4})\]/i);
  const pageNum = pageMatch ? Number(pageMatch[1]) : 1;
  const cleanedText = extractedText
    .replace(/\[SAHIFA:\s*\d{1,4}\]/gi, "")
    .trim();

  const cleanName = sanitizeBaseName(fileName);
  if (!cleanedText) {
    return {
      title: cleanName,
      shortTitle: cleanName.slice(0, 32),
      fileType: "image",
      totalPages: 1,
      usedOcr: true,
      chunks: [],
      warning: "Rasmdan matn ajratib bo‘lmadi. Iltimos, yorug‘roq va aniqroq surat yuklang.",
    };
  }

  return {
    title: cleanName,
    shortTitle: cleanName.slice(0, 32),
    fileType: "image",
    totalPages: 1,
    usedOcr: true,
    chunks: [
      {
        id: `img-${Date.now()}-1`,
        topicIds: detectTopicIds(cleanedText),
        lesson: detectLessonLabel(cleanedText, `${pageNum}-sahifa`),
        title: detectTitle(cleanedText, cleanName),
        page: pageNum,
        pageLabel: pageMatch ? `${pageNum}-bet` : "Yuklangan rasm",
        kind: detectChunkKind(cleanedText),
        content: cleanedText.slice(0, 3800),
      },
    ],
  };
}
