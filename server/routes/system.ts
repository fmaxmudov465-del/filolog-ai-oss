import type { Express } from "express";
import {
  attachCaller,
  getSettings,
  getUsageSnapshot,
  type AuthenticatedRequest,
} from "../accessControl.ts";
import {
  SERVER_REFRESH_INTERVAL_MS,
  lastServerRefreshAt,
  serverRefreshCount,
} from "../services/gemini.ts";

export function registerSystemRoutes(app: Express): void {
  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      refreshIntervalSeconds: SERVER_REFRESH_INTERVAL_MS / 1000,
      lastRefreshedAt: lastServerRefreshAt,
      refreshCount: serverRefreshCount,
    });
  });
  // Server-authoritative caller role + daily quota status
  app.get("/api/usage", attachCaller, (req: AuthenticatedRequest, res) => {
    const caller = req.caller!;
    res.json({
      usage: getUsageSnapshot(caller),
      role: caller.role,
      isAdmin: caller.isAdmin,
    });
  });
  app.get("/api/settings/public", (_req, res) => {
    const s = getSettings();
    res.json({
      guestDailyLimit: s.guestDailyLimit,
      registeredDailyLimit: s.registeredDailyLimit,
      rateLimitPerMinute: s.rateLimitPerMinute,
      maintenanceMode: s.maintenanceMode,
      announcement: s.announcement,
    });
  });
}
