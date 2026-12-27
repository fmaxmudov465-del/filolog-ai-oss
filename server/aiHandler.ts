import type { Response } from "express";
import {
  consumeAiQuota,
  getUsageSnapshot,
  logAiRequest,
  type AuthenticatedRequest,
} from "./accessControl.ts";
import {
  getCachedResult,
  getGeminiClient,
  mapGeminiError,
  setCachedResult,
} from "./services/gemini.ts";
import { InputError } from "./validation.ts";

type Ai = NonNullable<ReturnType<typeof getGeminiClient>>;
type Caller = NonNullable<AuthenticatedRequest["caller"]>;
type Usage = ReturnType<typeof getUsageSnapshot>;

export interface AiPlan {
  /** Jurnalga yoziladigan bo'lim nomi */
  lab?: string;
  /** Keshdan olingan javob jurnalda boshqa nom bilan yozilsa */
  cacheEndpoint?: string;
  /** Tayyor javob keshda bo'lsa qaytaradi, aks holda undefined */
  cached: () => unknown;
  /** AI'ga so'rov yuboradi va natijani keshga yozadi */
  run: (ai: Ai) => Promise<unknown>;
  /** Mijozga qaytariladigan JSON */
  reply: (value: any, usage: Usage) => object;
}

/** Bitta kesh kaliti bilan ishlaydigan odatiy so'rovlar uchun. */
export function byKey(key: string, generate: (ai: Ai) => Promise<unknown>) {
  return {
    cached: () => getCachedResult(key),
    run: async (ai: Ai) => {
      const value = await generate(ai);
      setCachedResult(key, value);
      return value;
    },
  };
}

/**
 * Barcha AI endpointlari uchun umumiy tartib:
 * kalit → tekshirish → kesh → AI → limitni hisoblash → jurnal → xatolar.
 */
export function aiHandler(
  info: { name: string; endpoint: string; lab: string },
  prepare: (body: any, caller: Caller) => AiPlan | Promise<AiPlan>
) {
  return async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const started = Date.now();
    const caller = req.caller!;
    let lab = info.lab;
    const log = (status: number, endpoint = info.endpoint, errorCode?: string) =>
      logAiRequest({
        role: caller.role,
        subjectTag: caller.subjectTag,
        endpoint,
        lab,
        status,
        durationMs: Date.now() - started,
        ...(errorCode ? { errorCode } : {}),
      });

    try {
      const ai = getGeminiClient();
      if (!ai) {
        log(503, info.endpoint, "NO_KEY");
        res.status(503).json({
          error:
            "Serverda GEMINI_API_KEY sozlanmagan. Iltimos, Settings > Secrets bo‘limida API kalitini tekshiring.",
        });
        return;
      }

      const plan = await prepare(req.body ?? {}, caller);
      lab = plan.lab ?? lab;

      const cached = plan.cached();
      if (cached !== undefined) {
        log(200, plan.cacheEndpoint);
        res.setHeader("X-Cache", "HIT");
        res.json(plan.reply(cached, getUsageSnapshot(caller)));
        return;
      }

      const value = await plan.run(ai);
      const usage = consumeAiQuota(caller);
      log(200);
      res.json(plan.reply(value, usage));
    } catch (error) {
      if (error instanceof InputError) {
        res.status(error.status).json({ error: error.message });
        return;
      }
      console.error(`FILOLOG AI ${info.name} error:`, error);
      const mapped = mapGeminiError(error);
      log(mapped.status, info.endpoint, String(mapped.status));
      res.status(mapped.status).json({ error: mapped.message });
    }
  };
}
