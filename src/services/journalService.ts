import type { JournalEntry } from "../types/filolog";
import { scopedKey } from "./localScope";

const JOURNAL_STORAGE_KEY = "filolog_ai_learning_journal_v1";
const MAX_LOCAL_JOURNAL_ITEMS = 120;

export function makeJournalEntryId(kind: string, itemKey: string): string {
  const safeKey = itemKey
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `jrn-${kind}-${safeKey || "item"}-${Date.now().toString(36)}`
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 120);
}

export function loadLocalJournal(): JournalEntry[] {
  try {
    const raw = window.localStorage.getItem(scopedKey(JOURNAL_STORAGE_KEY));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is JournalEntry => {
        return (
          item &&
          typeof item.id === "string" &&
          typeof item.kind === "string" &&
          typeof item.title === "string" &&
          typeof item.createdAt === "string"
        );
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, MAX_LOCAL_JOURNAL_ITEMS);
  } catch {
    return [];
  }
}

export function saveLocalJournal(entries: JournalEntry[]): JournalEntry[] {
  const normalized = [...entries]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, MAX_LOCAL_JOURNAL_ITEMS);
  try {
    window.localStorage.setItem(scopedKey(JOURNAL_STORAGE_KEY),
      JSON.stringify(normalized)
    );
  } catch {
    // Storage quota or private mode; return in-memory list safely
  }
  return normalized;
}

export function mergeJournalEntries(
  primary: JournalEntry[],
  secondary: JournalEntry[]
): JournalEntry[] {
  const map = new Map<string, JournalEntry>();
  for (const item of primary) map.set(item.id, item);
  for (const item of secondary) {
    if (!map.has(item.id)) map.set(item.id, item);
  }
  return Array.from(map.values())
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, MAX_LOCAL_JOURNAL_ITEMS);
}

export function clearLocalJournal(): void {
  try {
    window.localStorage.removeItem(scopedKey(JOURNAL_STORAGE_KEY));
  } catch {
    // Ignore
  }
}
