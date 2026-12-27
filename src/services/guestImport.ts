/** Mehmon paytida shu brauzerda saqlangan ma'lumotni hisobga ko'chirish. */
import type {
  FavoriteCouplet,
  FavoriteMaterial,
  FavoriteWord,
  JournalEntry,
  SavedAnalysisRecord,
} from "../types/filolog";
import { getLegacyOwner } from "./localScope";

const KEYS = {
  records: "filolog_ai_archive_v2",
  words: "filolog_ai_fav_words_v1",
  materials: "filolog_ai_fav_materials_v1",
  couplets: "filolog_ai_fav_couplets_v1",
  journal: "filolog_ai_learning_journal_v1",
} as const;

export interface GuestData {
  records: SavedAnalysisRecord[];
  words: FavoriteWord[];
  materials: FavoriteMaterial[];
  couplets: FavoriteCouplet[];
  journal: JournalEntry[];
}

function read<T>(key: string): T[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value.filter(Boolean) : [];
  } catch {
    return [];
  }
}

function declinedKey(uid: string): string {
  return `filolog_guest_import_declined:${uid}`;
}

export function countGuestData(data: GuestData): number {
  return Object.values(data).reduce((sum, list) => sum + list.length, 0);
}

/** Taklif qilinadigan ma'lumot bo'lmasa yoki rad etilgan bo'lsa null */
export function readGuestData(uid: string): GuestData | null {
  try {
    // Egasi aniq hisobga tegishli eski ma'lumot mehmonniki emas
    const owner = getLegacyOwner();
    if (owner && owner === uid) return null;
    if (localStorage.getItem(declinedKey(uid))) return null;
  } catch {
    return null;
  }
  const data: GuestData = {
    records: read<SavedAnalysisRecord>(KEYS.records),
    words: read<FavoriteWord>(KEYS.words),
    materials: read<FavoriteMaterial>(KEYS.materials),
    couplets: read<FavoriteCouplet>(KEYS.couplets),
    journal: read<JournalEntry>(KEYS.journal),
  };
  return countGuestData(data) > 0 ? data : null;
}

export function declineGuestImport(uid: string): void {
  try {
    localStorage.setItem(declinedKey(uid), "1");
  } catch {
    // Private rejim
  }
}

export function clearGuestData(): void {
  try {
    for (const key of Object.values(KEYS)) localStorage.removeItem(key);
  } catch {
    // Private rejim
  }
}

/** Hisobdagi ro'yxatga yo'q elementlarni qo'shadi va saqlaydi */
export function mergeInto<T>(
  storageKey: string,
  current: T[],
  incoming: T[],
  idOf: (item: T) => string
): { list: T[]; added: T[] } {
  const known = new Set(current.map(idOf));
  const added = incoming.filter((item) => !known.has(idOf(item)));
  const list = [...current, ...added];
  try {
    localStorage.setItem(storageKey, JSON.stringify(list));
  } catch {
    // Xotira to'lgan: ro'yxat ekranda qoladi
  }
  return { list, added };
}

export const GUEST_IMPORT_KEYS = KEYS;
