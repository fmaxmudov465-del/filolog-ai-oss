/**
 * Brauzerdagi ma'lumotni hisoblar bo'yicha ajratadi.
 * Mehmon eski kalitlarda qoladi, har bir hisob `kalit:uid` dan foydalanadi.
 */
const MIGRATION_FLAG = "filolog_scope_migrated_v1";

const PERSONAL_KEYS = [
  "filolog_ai_learning_journal_v1",
];

let currentUid: string | null = null;

export function registerPersonalKeys(keys: string[]): void {
  for (const key of keys) {
    if (!PERSONAL_KEYS.includes(key)) PERSONAL_KEYS.push(key);
  }
}

export function getStorageScope(): string | null {
  return currentUid;
}

export function scopedKey(base: string): string {
  return currentUid ? `${base}:${currentUid}` : base;
}

/** Ajratishdan oldingi egasi yo'q ma'lumot kimga tegishli (null = mehmon) */
export function getLegacyOwner(): string | null {
  try {
    const value = localStorage.getItem(MIGRATION_FLAG);
    return value && value !== "-" ? value : null;
  } catch {
    return null;
  }
}

export function setStorageScope(uid: string | null): void {
  currentUid = uid;
  try {
    if (localStorage.getItem(MIGRATION_FLAG) !== null) return;
    // Bir martalik: yangilanishda allaqachon kirgan foydalanuvchi arxivini yo'qotmasin
    if (uid) {
      for (const key of PERSONAL_KEYS) {
        const value = localStorage.getItem(key);
        if (value === null) continue;
        localStorage.setItem(`${key}:${uid}`, value);
        localStorage.removeItem(key);
      }
    }
    localStorage.setItem(MIGRATION_FLAG, uid ?? "-");
  } catch {
    // Private rejim yoki xotira to'lgan
  }
}
