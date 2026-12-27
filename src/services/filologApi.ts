import { registerPersonalKeys, scopedKey } from "./localScope";
import { auth } from "../lib/firebase";
import type {
  AdminOverviewData,
  AiRequestLogEntry,
  EssayMentorStep,
  EssayMode,
  FavoriteCouplet,
  FavoriteMaterial,
  FavoriteWord,
  FollowUpMessage,
  GuestUsageSummaryRow,
  LabId,
  PdfDocumentPayload,
  PlatformSettingsDoc,
  SavedAnalysisRecord,
  ScholarProfile,
  SessionHistoryItem,
  SystemStatusData,
  UsageSnapshot,
  UstozResult,
} from "../types/filolog";

export const USAGE_EVENT_NAME = "filolog:usage-update";

const LEGACY_HISTORY_KEY = "filolog_ai_session_history_v1";
const ARCHIVE_KEY = "filolog_ai_archive_v2";
const WORD_FAV_KEY = "filolog_ai_fav_words_v1";
const MATERIAL_FAV_KEY = "filolog_ai_fav_materials_v1";
const COUPLET_FAV_KEY = "filolog_ai_fav_couplets_v1";
const PROFILE_KEY = "filolog_ai_profile_v1";
registerPersonalKeys([
  ARCHIVE_KEY,
  LEGACY_HISTORY_KEY,
  WORD_FAV_KEY,
  MATERIAL_FAV_KEY,
  COUPLET_FAV_KEY,
  PROFILE_KEY,
]);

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

async function buildAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const token = await currentUser.getIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Proceed without token (server treats safely as guest / rejects admin)
    }
  }
  return headers;
}

export async function fetchServerUsage(): Promise<UsageSnapshot | null> {
  const headers = await buildAuthHeaders();
  const response = await fetch("/api/usage", {
    method: "GET",
    headers,
    credentials: "include",
  });
  if (!response.ok) return null;
  const data = await response.json().catch(() => null);
  return (data?.usage as UsageSnapshot) || null;
}

const AI_FETCH_TIMEOUT_MS = 45_000;

async function fetchAiWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = AI_FETCH_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if ((err as { name?: string })?.name === "AbortError") {
      throw new Error(
        "So‘rov javob vaqti tugadi. Iltimos, qisqaroq matn bilan qayta urinib ko‘ring."
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function analyzeWithFilolog<T>(params: {
  lab: LabId;
  mode: string;
  text: string;
  options?: Record<string, unknown>;
}): Promise<T> {
  const headers = await buildAuthHeaders();
  const response = await fetchAiWithTimeout("/api/filolog/analyze", {
    method: "POST",
    headers,
    credentials: "include",
    body: JSON.stringify(params),
  });

  const data = await response.json().catch(() => ({}));
  emitUsage(data?.usage);
  if (!response.ok) {
    throw new Error(
      data?.error ||
        "Server bilan bog‘lanishda xatolik yuz berdi. Iltimos, qayta urinib ko‘ring."
    );
  }
  return data.result as T;
}

export async function generateMumtozCommentary(params: {
  authorName: string;
  era: string;
  focus: string;
  question: string;
  works: string[];
}): Promise<import("../types/filolog").ClassicalCommentaryResult> {
  const headers = await buildAuthHeaders();
  const response = await fetchAiWithTimeout("/api/filolog/mumtoz-commentary", {
    method: "POST",
    headers,
    credentials: "include",
    body: JSON.stringify(params),
  });

  const data = await response.json().catch(() => ({}));
  emitUsage(data?.usage);
  if (!response.ok) {
    throw new Error(
      data?.error ||
        "Akademik sharh olishda xatolik yuz berdi. Iltimos, qayta urinib ko‘ring."
    );
  }
  return data.result;
}

export async function askUstoz(params: {
  question: string;
  field: string;
}): Promise<UstozResult> {
  const headers = await buildAuthHeaders();
  const response = await fetchAiWithTimeout("/api/filolog/ustoz", {
    method: "POST",
    headers,
    credentials: "include",
    body: JSON.stringify(params),
  });

  const data = await response.json().catch(() => ({}));
  emitUsage(data?.usage);
  if (!response.ok) {
    throw new Error(
      data?.error ||
        "Ustozdan javob olishda xatolik yuz berdi. Iltimos, qayta urinib ko‘ring."
    );
  }
  return data.result as UstozResult;
}

export async function runEssayLab<T>(params: {
  mode: EssayMode;
  topic?: string;
  essayText?: string;
  essayType?: string;
  length?: string;
  level?: string;
  notes?: string;
  step?: EssayMentorStep;
  studentAnswer?: string;
}): Promise<T> {
  const headers = await buildAuthHeaders();
  const response = await fetchAiWithTimeout("/api/filolog/essay", {
    method: "POST",
    headers,
    credentials: "include",
    body: JSON.stringify(params),
  });

  const data = await response.json().catch(() => ({}));
  emitUsage(data?.usage);
  if (!response.ok) {
    throw new Error(
      data?.error ||
        "Esse laboratoriyasi so‘rovi bajarilmadi. Iltimos, qayta urinib ko‘ring."
    );
  }
  return data.result as T;
}

export async function askFilologFollowUp(params: {
  lab: LabId;
  context: string;
  question: string;
  history: FollowUpMessage[];
}): Promise<string> {
  const headers = await buildAuthHeaders();
  const response = await fetchAiWithTimeout("/api/filolog/followup", {
    method: "POST",
    headers,
    credentials: "include",
    body: JSON.stringify(params),
  });

  const data = await response.json().catch(() => ({}));
  emitUsage(data?.usage);
  if (!response.ok) {
    throw new Error(
      data?.error ||
        "Savolga javob olishda xatolik yuz berdi. Iltimos, qayta urinib ko‘ring."
    );
  }
  return String(data.answer || "");
}

/* ---------- Admin Protected Server API Helpers ---------- */

async function adminFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = await buildAuthHeaders();
  const response = await fetch(url, {
    ...init,
    headers: { ...headers, ...(init?.headers as Record<string, string> | undefined) },
    credentials: "include",
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || "Administrator so‘rovi bajarilmadi.");
  }
  return data as T;
}

export function fetchAdminOverview(): Promise<AdminOverviewData> {
  return adminFetch<AdminOverviewData>("/api/admin/overview");
}

export function fetchAdminRequests(limit = 60): Promise<{ requests: AiRequestLogEntry[] }> {
  return adminFetch<{ requests: AiRequestLogEntry[] }>(
    `/api/admin/requests?limit=${encodeURIComponent(String(limit))}`
  );
}

export function fetchAdminGuestUsage(): Promise<{ guests: GuestUsageSummaryRow[] }> {
  return adminFetch<{ guests: GuestUsageSummaryRow[] }>("/api/admin/guest-usage");
}

export function saveAdminSettings(
  settings: Partial<PlatformSettingsDoc>
): Promise<{ settings: PlatformSettingsDoc }> {
  return adminFetch<{ settings: PlatformSettingsDoc }>("/api/admin/settings", {
    method: "PUT",
    body: JSON.stringify(settings),
  });
}

export function fetchAdminSystemStatus(): Promise<SystemStatusData> {
  return adminFetch<SystemStatusData>("/api/admin/system");
}


/* ---------- Professional Analysis Archive ---------- */

export function loadArchive(): SavedAnalysisRecord[] {
  try {
    const raw = localStorage.getItem(scopedKey(ARCHIVE_KEY));
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, 80) : [];
    }
  } catch {
    return [];
  }
  return [];
}

function persistArchive(records: SavedAnalysisRecord[]): void {
  try {
    localStorage.setItem(scopedKey(ARCHIVE_KEY), JSON.stringify(records.slice(0, 80)));
  } catch {
    // Ignore storage quota errors
  }
}

export function saveAnalysisRecord(
  entry: Omit<SavedAnalysisRecord, "id" | "timestamp" | "isFavorite">
): { record: SavedAnalysisRecord; all: SavedAnalysisRecord[] } {
  const existing = loadArchive();
  const record: SavedAnalysisRecord = {
    ...entry,
    id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    isFavorite: false,
  };
  const all = [record, ...existing].slice(0, 80);
  persistArchive(all);
  return { record, all };
}

export function toggleArchiveFavorite(id: string): SavedAnalysisRecord[] {
  const all = loadArchive().map((rec) =>
    rec.id === id ? { ...rec, isFavorite: !rec.isFavorite } : rec
  );
  persistArchive(all);
  return all;
}

export function deleteArchiveRecord(id: string): SavedAnalysisRecord[] {
  const all = loadArchive().filter((rec) => rec.id !== id);
  persistArchive(all);
  return all;
}

export function clearArchive(): void {
  try {
    localStorage.removeItem(scopedKey(ARCHIVE_KEY));
    localStorage.removeItem(scopedKey(LEGACY_HISTORY_KEY));
  } catch {
    // Ignore
  }
}

/* ---------- Favorites: Words & Literary Materials ---------- */

export function loadFavoriteWords(): FavoriteWord[] {
  try {
    const raw = localStorage.getItem(scopedKey(WORD_FAV_KEY));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toggleFavoriteWord(
  item: Omit<FavoriteWord, "addedAt">
): { list: FavoriteWord[]; added: boolean } {
  const existing = loadFavoriteWords();
  const norm = item.word.trim().toLowerCase();
  const found = existing.some((w) => w.word.trim().toLowerCase() === norm);
  let list: FavoriteWord[];
  if (found) {
    list = existing.filter((w) => w.word.trim().toLowerCase() !== norm);
  } else {
    list = [{ ...item, addedAt: new Date().toISOString() }, ...existing].slice(
      0,
      100
    );
  }
  try {
    localStorage.setItem(scopedKey(WORD_FAV_KEY), JSON.stringify(list));
  } catch {
    // Ignore
  }
  return { list, added: !found };
}

export function loadFavoriteMaterials(): FavoriteMaterial[] {
  try {
    const raw = localStorage.getItem(scopedKey(MATERIAL_FAV_KEY));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toggleFavoriteMaterial(
  item: Omit<FavoriteMaterial, "addedAt">
): { list: FavoriteMaterial[]; added: boolean } {
  const existing = loadFavoriteMaterials();
  const found = existing.some((m) => m.id === item.id);
  let list: FavoriteMaterial[];
  if (found) {
    list = existing.filter((m) => m.id !== item.id);
  } else {
    list = [{ ...item, addedAt: new Date().toISOString() }, ...existing].slice(
      0,
      80
    );
  }
  try {
    localStorage.setItem(scopedKey(MATERIAL_FAV_KEY), JSON.stringify(list));
  } catch {
    // Ignore
  }
  return { list, added: !found };
}

/* ---------- Favorites: Classical Couplets Collection ---------- */

export function loadFavoriteCouplets(): FavoriteCouplet[] {
  try {
    const raw = localStorage.getItem(scopedKey(COUPLET_FAV_KEY));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toggleFavoriteCouplet(
  item: Omit<FavoriteCouplet, "addedAt">
): { list: FavoriteCouplet[]; added: boolean } {
  const existing = loadFavoriteCouplets();
  const found = existing.some((c) => c.id === item.id);
  let list: FavoriteCouplet[];
  if (found) {
    list = existing.filter((c) => c.id !== item.id);
  } else {
    list = [{ ...item, addedAt: new Date().toISOString() }, ...existing].slice(
      0,
      200
    );
  }
  try {
    localStorage.setItem(scopedKey(COUPLET_FAV_KEY), JSON.stringify(list));
  } catch {
    // Ignore
  }
  return { list, added: !found };
}

export function updateFavoriteCoupletNote(
  id: string,
  note: string
): FavoriteCouplet[] {
  const cleaned = note.trim().slice(0, 1000);
  const list = loadFavoriteCouplets().map((c) =>
    c.id === id ? { ...c, note: cleaned || undefined } : c
  );
  try {
    localStorage.setItem(scopedKey(COUPLET_FAV_KEY), JSON.stringify(list));
  } catch {
    // Ignore
  }
  return list;
}

export function formatCoupletCopyText(couplet: {
  lines: string;
  author: string;
  source: string;
  genre?: string;
  note?: string;
}): string {
  const attributionParts = [
    couplet.author.trim(),
    couplet.source.trim() ? `«${couplet.source.trim()}»` : "",
    couplet.genre?.trim() ? couplet.genre.trim() : "",
  ].filter(Boolean);
  const parts = [
    couplet.lines.trim(),
    attributionParts.length ? `— ${attributionParts.join(", ")}` : "",
  ];
  if (couplet.note && couplet.note.trim()) {
    parts.push(`Izoh: ${couplet.note.trim()}`);
  }
  return parts.filter(Boolean).join("\n");
}

export function formatCoupletCollectionCopyText(
  couplets: FavoriteCouplet[],
  heading = "Mumtoz baytlar to‘plami — FILOLOG AI"
): string {
  const header = `${heading} (${couplets.length} ta)\n${"—".repeat(36)}`;
  const body = couplets
    .map((c, idx) => `${idx + 1}.\n${formatCoupletCopyText(c)}`)
    .join("\n\n");
  return `${header}\n\n${body}\n\n${"—".repeat(36)}\n© 2026 Furqat Maxmudov · FILOLOG AI`;
}

export function buildCoupletCollectionPdfPayload(
  couplets: FavoriteCouplet[],
  filterSubtitle = "Barcha saqlangan baytlar"
): PdfDocumentPayload {
  return {
    title: "Mumtoz baytlar to‘plami",
    subtitle: `${filterSubtitle} · ${couplets.length} ta bayt`,
    labLabel: "Mumtoz adabiyot va so‘z xazinasi arxivi",
    timestamp: new Date().toISOString(),
    sections: couplets.map((c, idx) => {
      const meta = [c.author, c.source ? `«${c.source}»` : "", c.genre || ""]
        .filter(Boolean)
        .join(" · ");
      const bodyParts = [c.lines.trim()];
      if (c.contextNote?.trim()) {
        bodyParts.push(`\nAdabiy izoh: ${c.contextNote.trim()}`);
      }
      if (c.note?.trim()) {
        bodyParts.push(`\nShaxsiy sharh: ${c.note.trim()}`);
      }
      return {
        heading: `${idx + 1}. ${meta}`,
        body: bodyParts.join("\n"),
        accent: idx % 2 === 1 ? "interpretation" : "default",
      };
    }),
    footerNote:
      "Ushbu to‘plam FILOLOG AI platformasida foydalanuvchi tomonidan shakllantirilgan. Aniq bayt matnlarini ilmiy ishlarda tanqidiy nashrlar bilan solishtirish tavsiya etiladi.",
  };
}

/* ---------- Legacy history compatibility ---------- */

export function loadHistory(): SessionHistoryItem[] {
  try {
    const raw = localStorage.getItem(scopedKey(LEGACY_HISTORY_KEY));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 30) : [];
  } catch {
    return [];
  }
}

export function saveHistoryItem(
  item: Omit<SessionHistoryItem, "id" | "timestamp">
): SessionHistoryItem[] {
  const existing = loadHistory();
  const next: SessionHistoryItem[] = [
    {
      ...item,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
    },
    ...existing,
  ].slice(0, 30);
  try {
    localStorage.setItem(scopedKey(LEGACY_HISTORY_KEY), JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function clearHistory(): void {
  clearArchive();
}

/* ---------- Scholar Profile ---------- */

export function loadProfile(): ScholarProfile | null {
  try {
    const raw = localStorage.getItem(scopedKey(PROFILE_KEY));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.name === "string" && parsed.name.trim()) {
      return {
        name: parsed.name.trim(),
        role: typeof parsed.role === "string" ? parsed.role : "Tadqiqotchi",
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveProfile(profile: ScholarProfile | null): void {
  try {
    if (!profile) {
      localStorage.removeItem(scopedKey(PROFILE_KEY));
      return;
    }
    localStorage.setItem(scopedKey(PROFILE_KEY), JSON.stringify(profile));
  } catch {
    // Ignore
  }
}

/* ---------- Download formatted text fallback ---------- */

export function downloadTextFile(payload: PdfDocumentPayload): void {
  const lines: string[] = [
    "FILOLOG AI — Akademik tahlil hujjati",
    "======================================",
    payload.title,
    `${payload.labLabel} · ${payload.subtitle}`,
    `Sana: ${new Date(payload.timestamp).toLocaleString("uz-UZ")}`,
    "",
  ];
  if (payload.originalText) {
    lines.push("TAHLIL ETILGAN MATN / SAVOL:");
    lines.push(payload.originalText);
    lines.push("");
  }
  for (const section of payload.sections) {
    lines.push(section.heading.toUpperCase());
    if (section.body) lines.push(section.body);
    if (section.items && section.items.length > 0) {
      for (const item of section.items) lines.push(`- ${item}`);
    }
    lines.push("");
  }
  if (payload.footerNote) {
    lines.push("--------------------------------------");
    lines.push(payload.footerNote);
  }
  lines.push("--------------------------------------");
  lines.push("FILOLOG AI — Ilm, til va tafakkur bir maskanda.");
  lines.push("Loyiha muallifi: Furqat Maxmudov");
  lines.push("© 2026 Furqat Maxmudov. Barcha huquqlar himoyalangan.");
  const blob = new Blob([lines.join("\n")], {
    type: "text/plain;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `filolog-ai-${payload.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 40)}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
