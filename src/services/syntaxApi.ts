import { auth } from "../lib/firebase";
import { USAGE_EVENT_NAME } from "./filologApi";
import type { UsageSnapshot } from "../types/filolog";
import type {
  StudentSyntaxCheckResult,
  SyntaxBatchResponse,
  SyntaxTopicId,
  TextbookQaResult,
  TextbookSource,
} from "../types/syntax";

function emitUsage(usage: unknown): void {
  if (
    usage &&
    typeof usage === "object" &&
    "remaining" in usage &&
    "limit" in usage
  ) {
    window.dispatchEvent(
      new CustomEvent<UsageSnapshot>(USAGE_EVENT_NAME, {
        detail: usage as UsageSnapshot,
      })
    );
  }
}

async function getBearerHeaders(includeJson = true): Promise<Record<string, string>> {
  const headers: Record<string, string> = includeJson
    ? { "Content-Type": "application/json" }
    : {};
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const token = await currentUser.getIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Fall back to guest session cookie
    }
  }
  return headers;
}

export interface SourceChunkPayload {
  lesson: string;
  title: string;
  page: string;
  text: string;
}

export async function uploadAndExtractTextbook(file: File): Promise<{
  source: TextbookSource;
  warning?: string;
  usedOcr: boolean;
}> {
  const headers = await getBearerHeaders(false);
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("/api/syntax/extract", {
    method: "POST",
    headers,
    credentials: "include",
    body: formData,
  });

  const data = await response.json().catch(() => ({}));
  emitUsage(data?.usage);
  if (!response.ok) {
    throw new Error(
      data?.error || "Manba faylini o‘qib bo‘lmadi. Iltimos, qayta urinib ko‘ring."
    );
  }

  const extracted = data.extracted as {
    title: string;
    shortTitle: string;
    fileType: "pdf" | "docx" | "image";
    totalPages: number;
    usedOcr: boolean;
    chunks: TextbookSource["chunks"];
    warning?: string;
  };

  const source: TextbookSource = {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: extracted.title,
    shortTitle: extracted.shortTitle,
    fileType: extracted.fileType,
    fileName: file.name,
    totalPages: extracted.totalPages,
    isBuiltIn: false,
    uploadedAt: new Date().toISOString(),
    chunks: extracted.chunks || [],
  };

  return {
    source,
    warning: extracted.warning,
    usedOcr: Boolean(extracted.usedOcr),
  };
}

const SYNTAX_FETCH_TIMEOUT_MS = 45_000;

async function fetchSyntaxWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = SYNTAX_FETCH_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if ((err as { name?: string })?.name === "AbortError") {
      throw new Error(
        "So‘rov javob vaqti tugadi. Iltimos, kamroq gap bilan qayta urinib ko‘ring."
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function analyzeSentencesWithTextbook(params: {
  sentences: string[];
  topicId: SyntaxTopicId;
  topicTitle: string;
  sourceId: string;
  sourceTitle: string;
  sourceChunks: SourceChunkPayload[];
}): Promise<SyntaxBatchResponse> {
  const headers = await getBearerHeaders(true);
  const response = await fetchSyntaxWithTimeout("/api/syntax/analyze", {
    method: "POST",
    headers,
    credentials: "include",
    body: JSON.stringify(params),
  });

  const data = await response.json().catch(() => ({}));
  emitUsage(data?.usage);
  if (!response.ok) {
    throw new Error(
      data?.error || "Sintaktik tahlil bajarilmadi. Iltimos, qayta urinib ko‘ring."
    );
  }

  return data as SyntaxBatchResponse;
}

export async function checkStudentSyntaxAnalysis(params: {
  sentence: string;
  topicId: SyntaxTopicId;
  topicTitle: string;
  sourceTitle: string;
  sourceChunks: SourceChunkPayload[];
  studentAnalysis: {
    subject: string;
    predicate: string;
    secondaryMembers: string;
    sentenceType: string;
    reasoning: string;
  };
}): Promise<StudentSyntaxCheckResult> {
  const headers = await getBearerHeaders(true);
  const response = await fetchSyntaxWithTimeout("/api/syntax/check-student", {
    method: "POST",
    headers,
    credentials: "include",
    body: JSON.stringify(params),
  });

  const data = await response.json().catch(() => ({}));
  emitUsage(data?.usage);
  if (!response.ok) {
    throw new Error(
      data?.error || "O‘z tahlilingizni tekshirib bo‘lmadi. Iltimos, qayta urinib ko‘ring."
    );
  }

  return data.result as StudentSyntaxCheckResult;
}

export async function askTextbookSource(params: {
  question: string;
  sourceTitle: string;
  sourceChunks: SourceChunkPayload[];
}): Promise<TextbookQaResult> {
  const headers = await getBearerHeaders(true);
  const response = await fetchSyntaxWithTimeout("/api/syntax/ask-source", {
    method: "POST",
    headers,
    credentials: "include",
    body: JSON.stringify(params),
  });

  const data = await response.json().catch(() => ({}));
  emitUsage(data?.usage);
  if (!response.ok) {
    throw new Error(
      data?.error || "Manbadan javob olib bo‘lmadi. Iltimos, qayta urinib ko‘ring."
    );
  }

  return data.result as TextbookQaResult;
}
