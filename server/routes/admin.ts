import type { Express } from "express";
import {
  getAdminOverview,
  getGuestUsageSummary,
  getRecentLogs,
  getSettings,
  getSystemStatus,
  requireAdmin,
  updateSettings,
  type AuthenticatedRequest,
} from "../accessControl.ts";

export function registerAdminRoutes(app: Express): void {
  // Protected Administrator API routes (verified ID token + verified email + server allowlist)
  app.get("/api/admin/overview", requireAdmin, (_req, res) => {
    res.json(getAdminOverview());
  });
  app.get("/api/admin/requests", requireAdmin, (req, res) => {
    const limit = Number(req.query.limit) || 60;
    res.json({ requests: getRecentLogs(limit) });
  });
  app.get("/api/admin/guest-usage", requireAdmin, (_req, res) => {
    res.json({ guests: getGuestUsageSummary() });
  });
  app.get("/api/admin/settings", requireAdmin, (_req, res) => {
    res.json({ settings: getSettings() });
  });
  app.put("/api/admin/settings", requireAdmin, (req: AuthenticatedRequest, res) => {
    const result = updateSettings(req.body ?? {}, req.caller!.uid || "admin");
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ settings: result.settings });
  });
  app.get("/api/admin/system", requireAdmin, (_req, res) => {
    res.json(getSystemStatus());
  });
}
