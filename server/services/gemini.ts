/** Gemini chaqiruvlari, kesh, zaxira model va xatolarni tushunarli qilish. */
import {
  createHash,
} from "crypto";
import {
  GoogleGenAI,
} from "@google/genai";
import {
  type LabId,
} from "../prompts.ts";

export const FAST_MODEL = "gemini-3.5-flash-lite";
export const EDITOR_FALLBACK_MODEL = "gemini-3.1-flash-lite";
export const FALLBACK_MODEL = "gemini-helium";
export const PRIMARY_TIMEOUT_MS = 22_000;
export const FALLBACK_TIMEOUT_MS = 22_000;
export const DAILY_QUOTA_COOLDOWN_MS = 10 * 60_000;
export const TRANSIENT_COOLDOWN_MS = 15_000;
export const SERVER_REFRESH_INTERVAL_MS = 15_000;
export const CACHE_TTL_MS = 2 * 60 * 60_000;
export const CACHE_MAX_ENTRIES = 400;
export const VALID_LABS: ReadonlySet<string> = new Set<LabId>([
  "linguist",
  "literary",
  "lexicographer",
  "poetry",
  "editor",
  "postmaker",
]);
export const SPEED_DIRECTIVES = {
  analyze:
    "\n\nTEZKORLIK VA IXCHAMLIK: Ortiqcha cho‘zmasdan, lo‘nda va ilmiy aniq javob bering. Asosiy izohlar 1–2 ravon gap, ro‘yxat bandlari 2–4 ta ixcham va takrorsiz band bo‘lsin. Barcha sxema maydonlarini to‘liq to‘ldiring.",
  mumtoz:
    "\n\nTEZKORLIK VA IXCHAMLIK: Lo‘nda va ilmiy aniq sharh bering: executiveSummary 2 gap, literaryAnalysis 1 ixcham abzas, ro‘yxatlar 2–3 band. To‘qima bayt yoki manba qo‘shmang.",
  ustoz:
    "\n\nTEZKORLIK VA IXCHAMLIK: Tezkor va aniq akademik javob bering: definition 1–2 gap, explanation 2–3 gap, examples 2 ta qisqa misol, qolgan ro‘yxatlar 2–3 band.",
  essayCreate:
    "\n\nTEZKORLIK VA IXCHAMLIK: Asosiy esse matnida tanlangan hajmni saqlang, yordamchi maydonlarni esa qisqa va lo‘nda yozing.",
  essayAnalysis:
    "\n\nTEZKORLIK VA IXCHAMLIK: Umumiy gaplarsiz aniq tahlil bering. Har bir izoh 1–2 gap, ro‘yxatlar ixcham bo‘lsin.",
  followup:
    "\n\nMUHIM: JSON emas, oddiy matnda 2–5 ta aniq, lo‘nda va ravon o‘zbekcha gap (kerak bo‘lsa qisqa misollar bilan) javob bering.",
  syntax:
    "\n\nTEZKORLIK TALABI: Barcha 8 bosqichli maydonlar va aniq subtype/question/linkedTo/linkType qiymatlari to‘liq bo‘lsin, lekin note/explanation/reasoning satrlari qisqa (1 ixcham gap, 6–16 so‘z) va takrorsiz yozilsin.",
} as const;
export let cachedAiClient: { key: string; client: GoogleGenAI } | null = null;
export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  if (!cachedAiClient || cachedAiClient.key !== apiKey) {
    cachedAiClient = {
      key: apiKey,
      client: new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { "User-Agent": "aistudio-build" } },
      }),
    };
  }
  return cachedAiClient.client;
}
export interface CacheEntry {
  value: unknown;
  expiresAt: number;
}
export const aiResponseCache = new Map<string, CacheEntry>();
export const inFlightRequests = new Map<string, Promise<unknown>>();
export const modelCooldownUntil = new Map<string, number>();
export let lastServerRefreshAt = new Date().toISOString();
export let serverRefreshCount = 0;
export function runServerMaintenanceTick(): void {
  const now = Date.now();
  for (const [key, entry] of aiResponseCache.entries()) {
    if (now > entry.expiresAt) {
      aiResponseCache.delete(key);
    }
  }
  for (const [model, until] of modelCooldownUntil.entries()) {
    if (now >= until) {
      modelCooldownUntil.delete(model);
    }
  }
  lastServerRefreshAt = new Date(now).toISOString();
  serverRefreshCount += 1;
}
export function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}
export function buildCacheKey(scope: string, payload: unknown): string {
  const digest = createHash("sha256")
    .update(`${scope}:${JSON.stringify(payload)}`)
    .digest("hex");
  return `${scope}:${digest}`;
}
export function getCachedResult(key: string): unknown | undefined {
  const entry = aiResponseCache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    aiResponseCache.delete(key);
    return undefined;
  }
  // Refresh insertion order for LRU eviction
  aiResponseCache.delete(key);
  aiResponseCache.set(key, entry);
  return entry.value;
}
export function setCachedResult(key: string, value: unknown): void {
  if (aiResponseCache.size >= CACHE_MAX_ENTRIES) {
    const oldestKey = aiResponseCache.keys().next().value;
    if (oldestKey !== undefined) {
      aiResponseCache.delete(oldestKey);
    }
  }
  aiResponseCache.set(key, {
    value,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}
export function runWithDedup<T>(key: string, task: () => Promise<T>): Promise<T> {
  const existing = inFlightRequests.get(key);
  if (existing) {
    return existing as Promise<T>;
  }
  const promise = task().finally(() => {
    inFlightRequests.delete(key);
  });
  inFlightRequests.set(key, promise);
  return promise;
}
export function isModelCoolingDown(model: string): boolean {
  const until = modelCooldownUntil.get(model);
  if (!until) return false;
  if (Date.now() >= until) {
    modelCooldownUntil.delete(model);
    return false;
  }
  return true;
}
export function extractRetrySeconds(msg: string): number | null {
  const m = msg.match(/retry in\s+(\d+(?:\.\d+)?)\s*(ms|s|m|h)/i);
  if (!m) return null;
  const val = Number(m[1]);
  if (!Number.isFinite(val) || val <= 0) return null;
  const unit = m[2].toLowerCase();
  if (unit === "ms") return Math.max(1, Math.ceil(val / 1000));
  if (unit === "s") return Math.ceil(val);
  if (unit === "m") return Math.ceil(val * 60);
  if (unit === "h") return Math.ceil(val * 3600);
  return null;
}
export function isDailyQuotaError(err: unknown): boolean {
  const msg = String((err as { message?: string })?.message || "");
  return /per\s*day|PerDay|requests\s+per\s+day|daily\s+limit/i.test(msg);
}
export function getCooldownRemainingMs(model: string): number {
  const until = modelCooldownUntil.get(model);
  if (!until) return 0;
  const remaining = until - Date.now();
  if (remaining <= 0) {
    modelCooldownUntil.delete(model);
    return 0;
  }
  return remaining;
}
export function markModelFailure(model: string, err: unknown): void {
  const errObj = err as { status?: number; code?: number; message?: string };
  const status = Number(errObj?.status || errObj?.code) || 0;
  const msg = String(errObj?.message || "");

  // Only apply a long cooldown when the API explicitly reports a DAILY quota cap.
  // Generic "quota exceeded" often refers to a short per-minute RPM burst!
  if (isDailyQuotaError(err)) {
    modelCooldownUntil.set(model, Date.now() + DAILY_QUOTA_COOLDOWN_MS);
    console.warn(`[FILOLOG AI] ${model} daily quota hit -> cooldown 10m`);
    return;
  }

  if (status === 429 || /RESOURCE_EXHAUSTED/i.test(msg)) {
    const retrySec = extractRetrySeconds(msg);
    const waitMs = retrySec ? Math.min(Math.max(retrySec * 1000, 3_000), 60_000) : 12_000;
    modelCooldownUntil.set(model, Date.now() + waitMs);
    console.warn(`[FILOLOG AI] ${model} 429 RPM limit -> cooldown ${Math.round(waitMs / 1000)}s`);
    return;
  }

  if (
    status === 404 ||
    status === 503 ||
    status === 504 ||
    /TIMEOUT|UNAVAILABLE|DEADLINE_EXCEEDED/i.test(msg)
  ) {
    modelCooldownUntil.set(model, Date.now() + TRANSIENT_COOLDOWN_MS);
  }
}
export function isRetryableOrFallbackError(error: unknown): boolean {
  const errObj = error as { status?: number; code?: number; message?: string };
  const status = Number(errObj?.status || errObj?.code) || 0;
  const msg = String(errObj?.message || "");
  if (
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    status === 404
  ) {
    return true;
  }
  return /RESOURCE_EXHAUSTED|UNAVAILABLE|DEADLINE_EXCEEDED|TIMEOUT|NOT_FOUND|fetch failed/i.test(
    msg
  );
}
export function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`TIMEOUT:${label}`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
export function sanitizeJsonOutput(raw: string): unknown {
  const trimmed = raw.trim();
  const unfenced = trimmed
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  return JSON.parse(unfenced);
}
export async function runInteractionText(
  ai: GoogleGenAI,
  model: string,
  params: {
    input: string;
    systemInstruction: string;
    schema?: Record<string, unknown>;
  }
): Promise<string> {
  const responseFormat = params.schema
    ? {
        type: "text" as const,
        mime_type: "application/json",
        schema: params.schema,
      }
    : undefined;

  const stream = await ai.interactions.create({
    model,
    input: params.input,
    system_instruction: params.systemInstruction,
    generation_config: {
      thinking_level: "minimal",
    },
    ...(responseFormat ? { response_format: responseFormat } : {}),
    stream: true,
    store: false,
  });

  let collected = "";
  for await (const event of stream) {
    if (
      event.event_type === "step.delta" &&
      event.delta?.type === "text" &&
      event.delta.text
    ) {
      collected += event.delta.text;
    }
  }
  return collected.trim();
}
export async function callGeminiFast(
  ai: GoogleGenAI,
  params: {
    input: string;
    systemInstruction: string;
    schema?: Record<string, unknown>;
    dedupKey?: string;
    timeoutOverrideMs?: number;
    primaryModel?: string;
    fallbackModel?: string;
  }
): Promise<{ text: string; parsed?: unknown; model: string }> {
  const primaryModel = params.primaryModel ?? FAST_MODEL;
  const fallbackModel = params.fallbackModel ?? FALLBACK_MODEL;

  const execute = async (): Promise<{ text: string; parsed?: unknown; model: string }> => {
    const candidates: Array<{ model: string; timeoutMs: number }> = [
      { model: primaryModel, timeoutMs: params.timeoutOverrideMs ?? PRIMARY_TIMEOUT_MS },
      ...(fallbackModel !== primaryModel
        ? [{ model: fallbackModel, timeoutMs: params.timeoutOverrideMs ?? FALLBACK_TIMEOUT_MS }]
        : []),
    ];

    const available = candidates.filter((c) => !isModelCoolingDown(c.model));
    let attempts = available;

    // If all models are in short cooldown, briefly wait for the soonest one (up to 4s)
    // and still keep the other candidate as backup if it wasn't hit by a daily cap.
    if (attempts.length === 0) {
      const sorted = [...candidates].sort(
        (a, b) => getCooldownRemainingMs(a.model) - getCooldownRemainingMs(b.model)
      );
      const soonestWait = getCooldownRemainingMs(sorted[0].model);
      if (soonestWait > 0 && soonestWait <= 4_000) {
        await delay(soonestWait);
      }
      attempts = [sorted[0]];
    }

    let lastError: unknown;
    for (let i = 0; i < attempts.length; i++) {
      const attempt = attempts[i];
      try {
        const rawOutput = await withTimeout(
          runInteractionText(ai, attempt.model, params),
          attempt.timeoutMs,
          attempt.model
        );
        if (!rawOutput) {
          lastError = new Error("EMPTY_RESPONSE");
          continue;
        }
        modelCooldownUntil.delete(attempt.model);
        if (params.schema) {
          const parsed = sanitizeJsonOutput(rawOutput);
          return { text: rawOutput, parsed, model: attempt.model };
        }
        return { text: rawOutput, model: attempt.model };
      } catch (err) {
        lastError = err;
        markModelFailure(attempt.model, err);
        const isParseError = err instanceof SyntaxError;
        if (!isParseError && !isRetryableOrFallbackError(err)) {
          throw err;
        }
        if (i + 1 < attempts.length) {
          console.warn(
            `[FILOLOG AI] Falling back ${attempt.model} -> ${attempts[i + 1].model}`
          );
        }
      }
    }

    // Fast single retry on primary if JSON parsing glitched
    if (lastError instanceof SyntaxError) {
      await delay(250);
      const rawOutput = await withTimeout(
        runInteractionText(ai, primaryModel, params),
        PRIMARY_TIMEOUT_MS,
        `${primaryModel}:retry`
      );
      if (rawOutput && params.schema) {
        const parsed = sanitizeJsonOutput(rawOutput);
        return { text: rawOutput, parsed, model: primaryModel };
      }
    }

    throw lastError || new Error("GEMINI_FAILED");
  };

  if (params.dedupKey) {
    return runWithDedup(params.dedupKey, execute);
  }
  return execute();
}
export function mapGeminiError(error: unknown): { status: number; message: string } {
  const errObj = error as { status?: number; message?: string; code?: number };
  const status = Number(errObj?.status || errObj?.code) || 500;
  const rawMessage = String(errObj?.message || "");

  if (
    status === 401 ||
    status === 403 ||
    rawMessage.includes("API_KEY_INVALID") ||
    rawMessage.includes("PERMISSION_DENIED")
  ) {
    return {
      status: 403,
      message:
        "Sun’iy intellekt kaliti yaroqsiz yoki ruxsat berilmagan. Iltimos, Settings > Secrets bo‘limidagi GEMINI_API_KEY qiymatini tekshiring.",
    };
  }
  if (status === 429 || rawMessage.includes("RESOURCE_EXHAUSTED")) {
    if (isDailyQuotaError(error)) {
      return {
        status: 429,
        message:
          "Bepul tarifdagi kunlik AI so‘rovlar me’yori tugadi. Limit yangilangach qayta urinib ko‘ring yoki ko‘proq limit uchun Settings > Secrets bo‘limida pullik API kalitini tanlang.",
      };
    }
    const retrySec = extractRetrySeconds(rawMessage);
    return {
      status: 429,
      message: retrySec && retrySec <= 120
        ? `Bir daqiqalik so‘rovlar me’yori to‘ldi. Iltimos, taxminan ${retrySec} soniya kutib qayta urinib ko‘ring.`
        : "So‘rovlar me’yori vaqtincha tugadi. Biroz (10–20 soniya) kutib qayta urinib ko‘ring.",
    };
  }
  if (rawMessage.startsWith("TIMEOUT:")) {
    return {
      status: 504,
      message:
        "Serverdan javob kutish vaqti tugadi. Iltimos, qaytadan urinib ko‘ring.",
    };
  }
  if (status === 404 || rawMessage.includes("NOT_FOUND")) {
    return {
      status: 404,
      message:
        "Tanlangan sun’iy intellekt modeli topilmadi. Iltimos, birozdan so‘ng qayta urinib ko‘ring.",
    };
  }
  if (error instanceof SyntaxError) {
    return {
      status: 502,
      message:
        "Tahlil natijasini tuzilgan shaklda o‘qib bo‘lmadi. Iltimos, qaytadan urinib ko‘ring.",
    };
  }
  if (rawMessage === "EMPTY_RESPONSE") {
    return {
      status: 502,
      message:
        "Sun’iy intellekt bo‘sh javob qaytardi. Iltimos, qayta urinib ko‘ring.",
    };
  }
  return {
    status: 500,
    message:
      "Tahlil jarayonida texnik xatolik yuz berdi. Iltimos, qayta urinib ko‘ring.",
  };
}
