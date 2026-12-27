/**
 * Limit, sozlama va loglarni Firestore'da saqlash (server_runtime to'plami).
 * Mijozlar bu to'plamga kira olmaydi: qoidalar sukut bo'yicha taqiqlaydi.
 * Serverda huquq bo'lmasa, ilova avvalgidek lokal JSON fayl bilan ishlaydi.
 */
import crypto from "crypto";

const COLLECTION = "server_runtime";
const TIMEOUT_MS = 8000;

export interface RemoteState {
  settings?: unknown;
  usage: Record<string, unknown>;
  guestIp: Record<string, unknown>;
  logs?: unknown[];
  guestSecret?: string;
}

export type PartName = "settings" | "usage" | "logs";

let db: any = null;
const dirty = new Set<PartName>();
let running: Promise<void> | null = null;
let snapshot: ((part: PartName) => { id: string; json: string }) | null = null;

function withTimeout<T>(promise: Promise<T>): Promise<T> {
  let timer: NodeJS.Timeout;
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("Firestore javob bermadi")), TIMEOUT_MS);
    }),
  ]).finally(() => clearTimeout(timer));
}

function parse(doc: any): any {
  try {
    return doc?.exists ? JSON.parse(doc.data().json) : undefined;
  } catch {
    return undefined;
  }
}

export function isRemoteReady(): boolean {
  return db !== null;
}

/** Ulanib, saqlangan holatni o'qiydi. Muvaffaqiyatsiz bo'lsa null (hech narsa yozilmaydi). */
export async function connectRemote(
  getDb: () => Promise<any>,
  days: string[],
  getSnapshot: (part: PartName) => { id: string; json: string }
): Promise<RemoteState | null> {
  try {
    const candidate = await getDb();
    const col = candidate.collection(COLLECTION);
    const ids = ["settings", "logs", "secret", ...days.map((d) => `usage_${d}`)];
    const docs: any[] = await withTimeout(Promise.all(ids.map((id) => col.doc(id).get())));
    const [settingsDoc, logsDoc, secretDoc, ...usageDocs] = docs;

    let guestSecret: string | undefined = parse(secretDoc)?.value;
    if (!guestSecret) {
      guestSecret = crypto.randomBytes(32).toString("hex");
      await withTimeout(col.doc("secret").set({ json: JSON.stringify({ value: guestSecret }) }));
    }

    const state: RemoteState = {
      settings: parse(settingsDoc),
      logs: parse(logsDoc),
      usage: {},
      guestIp: {},
      guestSecret,
    };
    usageDocs.forEach((doc, i) => {
      const value = parse(doc);
      if (value?.usage) state.usage[days[i]] = value.usage;
      if (value?.guestIp) state.guestIp[days[i]] = value.guestIp;
    });

    db = candidate;
    snapshot = getSnapshot;
    return state;
  } catch (err) {
    console.warn("Firestore'ga ulanib bo'lmadi:", (err as Error)?.message ?? err);
    return null;
  }
}

async function drain(): Promise<void> {
  while (db && snapshot && dirty.size > 0) {
    const part = dirty.values().next().value as PartName;
    dirty.delete(part);
    try {
      const { id, json } = snapshot(part);
      await withTimeout(db.collection(COLLECTION).doc(id).set({ json }));
    } catch (err) {
      // Keyingi yozishda qayta urinadi
      dirty.add(part);
      console.warn("Firestore'ga yozib bo'lmadi:", (err as Error)?.message ?? err);
      return;
    }
  }
}

/** Bir vaqtda bitta yozuv; yozish davomidagi o'zgarishlar keyingisiga qo'shiladi. */
export function flushRemote(...parts: PartName[]): Promise<void> {
  if (!db) return Promise.resolve();
  for (const part of parts) dirty.add(part);
  running ??= drain().finally(() => {
    running = null;
  });
  return running;
}
