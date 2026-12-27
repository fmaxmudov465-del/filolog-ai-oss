import { DEFAULT_TEXTBOOK_SOURCE, SYNTAX_TOPICS } from "../data/syntaxTextbooks";
import type {
  SyntaxTopicId,
  TextbookChunk,
  TextbookSource,
} from "../types/syntax";

import { getLegacyOwner, getStorageScope } from "./localScope";

const DB_NAME = "filolog_textbooks_db";
const STORE_NAME = "textbooks";
const DB_VERSION = 1;
const LS_FALLBACK_KEY = "filolog_custom_textbooks_v1";

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readLocalStorageFallback(): TextbookSource[] {
  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalStorageFallback(items: TextbookSource[]): void {
  try {
    // Keep localStorage copy compact
    const trimmed = items.slice(0, 8);
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors
  }
}

type OwnedSource = TextbookSource & { ownerUid?: string | null };

export async function listCustomTextbooks(): Promise<TextbookSource[]> {
  const scope = getStorageScope();
  const items: OwnedSource[] = await listAllTextbooks();
  return items.filter(
    (item) => (item.ownerUid !== undefined ? item.ownerUid : getLegacyOwner()) === scope
  );
}

async function listAllTextbooks(): Promise<TextbookSource[]> {
  const db = await openDb();
  if (!db) {
    return readLocalStorageFallback();
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = Array.isArray(req.result)
          ? (req.result as TextbookSource[])
          : [];
        items.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
        resolve(items);
      };
      req.onerror = () => resolve(readLocalStorageFallback());
    } catch {
      resolve(readLocalStorageFallback());
    }
  });
}

export async function saveCustomTextbook(input: TextbookSource): Promise<void> {
  const source: OwnedSource = { ...input, ownerUid: getStorageScope() };
  const db = await openDb();
  if (!db) {
    const existing = readLocalStorageFallback().filter((s) => s.id !== source.id);
    writeLocalStorageFallback([source, ...existing]);
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(source);
      tx.oncomplete = () => resolve();
      tx.onerror = () => {
        const existing = readLocalStorageFallback().filter(
          (s) => s.id !== source.id
        );
        writeLocalStorageFallback([source, ...existing]);
        resolve();
      };
    } catch {
      resolve();
    }
  });
}

export async function deleteCustomTextbook(id: string): Promise<void> {
  const db = await openDb();
  if (!db) {
    const remaining = readLocalStorageFallback().filter((s) => s.id !== id);
    writeLocalStorageFallback(remaining);
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function getAllAvailableSources(
  customSources: TextbookSource[]
): TextbookSource[] {
  return [DEFAULT_TEXTBOOK_SOURCE, ...customSources];
}

/**
 * Normalize Uzbek apostrophes and casing for lexical chunk matching.
 */
function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[`'’ʻʼ‘]/g, "'")
    .replace(/[^a-zа-яёўқғҳ0-9'\s-]+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Select the most relevant indexed chunks from the chosen textbook(s)
 * so every AI call stays strictly grounded within a compact prompt budget.
 */
export function retrieveRelevantChunks(
  source: TextbookSource,
  topicId: SyntaxTopicId,
  queryText = "",
  maxChunks = 10
): { lesson: string; title: string; page: string; text: string }[] {
  const topicDef = SYNTAX_TOPICS.find((t) => t.id === topicId);
  const queryTokens = normalizeText(
    `${topicDef?.title || ""} ${topicDef?.keywords.join(" ") || ""} ${queryText}`
  )
    .split(" ")
    .filter((w) => w.length >= 3);

  const uniqueTokens = Array.from(new Set(queryTokens));

  const scored: Array<{ chunk: TextbookChunk; score: number }> =
    source.chunks.map((chunk) => {
      let score = 0;
      if (chunk.topicIds.includes(topicId)) {
        score += chunk.kind === "rule" ? 40 : 25;
      }
      // Keep core 8-sinf Ona tili structural & secondary-member rules reliably present
      if (
        chunk.id === "8s-35-rule" ||
        chunk.id === "8s-47-rule" ||
        chunk.id === "8s-58-rule" ||
        chunk.id === "8s-61-rule" ||
        chunk.id === "8s-63-rule"
      ) {
        score += 22;
      }
      if (
        topicId === "yigiq_yoyiq" &&
        (chunk.id === "8s-51-rule" ||
          chunk.id === "8s-42-rule" ||
          chunk.id === "8s-39-rule")
      ) {
        score += chunk.id === "8s-51-rule" ? 60 : 22;
      }

      const hay = normalizeText(`${chunk.lesson} ${chunk.title} ${chunk.content}`);
      for (const tok of uniqueTokens) {
        if (hay.includes(tok)) {
          score += tok.length >= 5 ? 6 : 3;
        }
      }

      if (chunk.kind === "rule") score += 4;
      return { chunk, score };
    });

  scored.sort((a, b) => b.score - a.score || a.chunk.page - b.chunk.page);

  const selected = scored.filter((item) => item.score > 0).slice(0, maxChunks);
  const finalList =
    selected.length > 0 ? selected : scored.slice(0, Math.min(4, maxChunks));

  return finalList.map(({ chunk }) => ({
    lesson: chunk.lesson,
    title: chunk.title,
    page: chunk.pageLabel,
    text: chunk.content.slice(0, 1400),
  }));
}

/**
 * Split Uzbek prose text into clean sentences without breaking common abbreviations
 * or initials like A. Navoiy, O‘. Hoshimov, F. Bekon, sh.k., b.
 */
export function splitIntoSentences(rawText: string): string[] {
  const cleaned = rawText
    .replace(/\r\n/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();

  if (!cleaned) return [];

  // Temporarily protect common dots in abbreviations/initials
  const protectedText = cleaned
    .replace(/\b([A-ZА-ЯЁЎҚҒҲ][a-z]?(?:‘|'|’)?)(\.)(?=\s*[A-ZА-ЯЁЎҚҒҲa-z])/g, "$1∯")
    .replace(/\b(mas|va b|b|sh\.k|q|dars|bet|mashq|topshiriq|sinf|prof|dots)\./gi, "$1∯");

  const segments = protectedText
    .split(/(?<=[.!?…])\s+|\n+/)
    .map((s) => s.replace(/∯/g, ".").replace(/\s+/g, " ").trim())
    .filter((s) => s.length >= 2);

  return segments.slice(0, 20);
}
