import { registerPersonalKeys, scopedKey } from "./localScope";

export interface ErrorReportRecord {
  id: string;
  labLabel: string;
  itemTitle: string;
  errorCategory: string;
  comment: string;
  fingerprint: string;
  createdAt: string;
}

const REPORTS_KEY = "filolog_ai_error_reports_v1";
const MIN_INTERVAL_MS = 10_000;
const MAX_REPORTS = 120;

registerPersonalKeys([REPORTS_KEY]);

export function loadErrorReports(): ErrorReportRecord[] {
  try {
    const raw = localStorage.getItem(scopedKey(REPORTS_KEY));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function submitErrorReport(input: {
  labLabel: string;
  itemTitle: string;
  errorCategory: string;
  comment: string;
}): { ok: boolean; reason?: "duplicate" | "rate_limit"; record?: ErrorReportRecord } {
  const existing = loadErrorReports();
  const normalizedTitle = input.itemTitle.trim().toLowerCase().slice(0, 120);
  const fingerprint = `${input.labLabel}|${normalizedTitle}|${input.errorCategory}`.toLowerCase();

  if (existing.some((r) => r.fingerprint === fingerprint)) {
    return { ok: false, reason: "duplicate" };
  }

  const latest = existing[0];
  if (latest) {
    const elapsed = Date.now() - Date.parse(latest.createdAt);
    if (Number.isFinite(elapsed) && elapsed >= 0 && elapsed < MIN_INTERVAL_MS) {
      return { ok: false, reason: "rate_limit" };
    }
  }

  const record: ErrorReportRecord = {
    id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    labLabel: input.labLabel.trim().slice(0, 80),
    itemTitle: input.itemTitle.trim().slice(0, 160),
    errorCategory: input.errorCategory.trim().slice(0, 80),
    comment: input.comment.trim().slice(0, 800),
    fingerprint,
    createdAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(
      scopedKey(REPORTS_KEY),
      JSON.stringify([record, ...existing].slice(0, MAX_REPORTS))
    );
  } catch {
    // Ignore storage quota errors
  }

  return { ok: true, record };
}
