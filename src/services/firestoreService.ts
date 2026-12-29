import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../lib/firebase";
import type {
  FavoriteCouplet,
  FavoriteMaterial,
  FavoriteWord,
  JournalEntry,
  KnowledgeBaseDoc,
  PlatformSettingsDoc,
  SavedAnalysisRecord,
  SavedDocumentRecord,
  UserProfileDoc,
} from "../types/filolog";

export const ANALYSIS_PAGE_SIZE = 20;
export const FAVORITES_PAGE_SIZE = 30;
export const DOCUMENTS_PAGE_SIZE = 15;
export const ADMIN_USERS_PAGE_SIZE = 25;
export const KNOWLEDGE_PAGE_SIZE = 20;
export const KNOWLEDGE_ARTICLES_LIMIT = 400;
const BATCH_CHUNK_LIMIT = 450;

export interface PaginatedResult<T> {
  items: T[];
  lastDoc: QueryDocumentSnapshot | null;
  hasMore: boolean;
}

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === "string") return val;
  return new Date().toISOString();
}

function makeSafeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 120);
}

function slicePage<T>(
  docs: QueryDocumentSnapshot[],
  pageSize: number,
  mapper: (docSnap: QueryDocumentSnapshot) => T
): PaginatedResult<T> {
  const hasMore = docs.length > pageSize;
  const pageDocs = hasMore ? docs.slice(0, pageSize) : docs;
  return {
    items: pageDocs.map(mapper),
    lastDoc: pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null,
    hasMore,
  };
}

function mapUserDoc(docSnap: QueryDocumentSnapshot): UserProfileDoc {
  const d = docSnap.data();
  return {
    uid: String(d.uid || docSnap.id),
    email: String(d.email || ""),
    displayName: String(d.displayName || ""),
    academicRole:
      typeof d.academicRole === "string" ? d.academicRole : undefined,
    role: d.role === "admin" ? "admin" : "user",
    isDisabled: Boolean(d.isDisabled),
    bio: typeof d.bio === "string" ? d.bio : undefined,
    preferredScript: "latin",
    photoURL: typeof d.photoURL === "string" ? d.photoURL : undefined,
    createdAt: tsToIso(d.createdAt),
    updatedAt: tsToIso(d.updatedAt),
  };
}

function mapKnowledgeDoc(docSnap: QueryDocumentSnapshot): KnowledgeBaseDoc {
  const d = docSnap.data();
  return {
    id: docSnap.id,
    title: String(d.title || ""),
    category: d.category || "reference",
    summary: String(d.summary || ""),
    content: String(d.content || ""),
    layer: typeof d.layer === "string" ? d.layer : undefined,
    example: typeof d.example === "string" ? d.example : undefined,
    sourceNote: typeof d.sourceNote === "string" ? d.sourceNote : undefined,
    published: Boolean(d.published),
    authorUid: String(d.authorUid || ""),
    createdAt: tsToIso(d.createdAt),
    updatedAt: tsToIso(d.updatedAt),
  };
}

function mapAnalysisDoc(docSnap: QueryDocumentSnapshot): SavedAnalysisRecord {
  const d = docSnap.data();
  return {
    id: docSnap.id,
    lab: d.lab,
    labLabel: String(d.labLabel || ""),
    mode: String(d.mode || ""),
    title: String(d.title || ""),
    inputPreview: String(d.inputPreview || ""),
    inputText: String(d.inputText || ""),
    copyText: String(d.copyText || ""),
    pdfPayload: d.pdfPayload || {
      title: String(d.title || ""),
      subtitle: String(d.mode || ""),
      labLabel: String(d.labLabel || ""),
      timestamp: tsToIso(d.createdAt),
      sections: [],
    },
    timestamp: tsToIso(d.createdAt),
    isFavorite: Boolean(d.isFavorite),
  };
}

function mapSavedDocument(docSnap: QueryDocumentSnapshot, fallbackUid: string): SavedDocumentRecord {
  const d = docSnap.data();
  return {
    id: docSnap.id,
    userId: String(d.userId || fallbackUid),
    title: String(d.title || ""),
    category: d.category || "note",
    body: String(d.body || ""),
    tags: Array.isArray(d.tags) ? d.tags.map(String).slice(0, 10) : [],
    createdAt: tsToIso(d.createdAt),
    updatedAt: tsToIso(d.updatedAt),
  };
}

/* ---------- 1. Users ---------- */

export async function fetchUserProfile(uid: string): Promise<UserProfileDoc | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) return null;
    return mapUserDoc(snap as QueryDocumentSnapshot);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createOrEnsureUserProfile(params: {
  uid: string;
  email: string;
  displayName: string;
  isBootstrappedAdmin?: boolean;
  photoURL?: string;
  skipLookup?: boolean;
}): Promise<UserProfileDoc> {
  if (!params.skipLookup) {
    const existing = await fetchUserProfile(params.uid);
    if (existing) return existing;
  }

  const path = `users/${params.uid}`;
  const safeName = (
    params.displayName ||
    params.email.split("@")[0] ||
    "Foydalanuvchi"
  )
    .trim()
    .slice(0, 120);
  const role: "user" | "admin" = params.isBootstrappedAdmin ? "admin" : "user";

  const payload: Record<string, unknown> = {
    uid: params.uid,
    email: params.email.slice(0, 200),
    displayName: safeName,
    academicRole: "Tadqiqotchi",
    role,
    isDisabled: false,
    preferredScript: "latin",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (params.photoURL) {
    payload.photoURL = params.photoURL.slice(0, 500);
  }

  try {
    await setDoc(doc(db, "users", params.uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  const now = new Date().toISOString();
  return {
    uid: params.uid,
    email: params.email,
    displayName: safeName,
    academicRole: "Tadqiqotchi",
    role,
    isDisabled: false,
    preferredScript: "latin",
    photoURL: params.photoURL,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateOwnUserProfile(
  uid: string,
  updates: { displayName: string; academicRole?: string; bio?: string }
): Promise<void> {
  const path = `users/${uid}`;
  const payload: Record<string, unknown> = {
    displayName: updates.displayName.trim().slice(0, 120) || "Foydalanuvchi",
    updatedAt: serverTimestamp(),
  };
  if (updates.academicRole !== undefined) {
    payload.academicRole = updates.academicRole.trim().slice(0, 80);
  }
  if (updates.bio !== undefined) {
    payload.bio = updates.bio.trim().slice(0, 500);
  }
  try {
    await updateDoc(doc(db, "users", uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminCountUsers(): Promise<number> {
  const path = "users";
  try {
    const snap = await getCountFromServer(collection(db, path));
    return snap.data().count;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminListUsers(opts?: {
  pageSize?: number;
  cursor?: QueryDocumentSnapshot | null;
}): Promise<PaginatedResult<UserProfileDoc>> {
  const path = "users";
  const pageSize = opts?.pageSize ?? ADMIN_USERS_PAGE_SIZE;
  const constraints: QueryConstraint[] = [
    orderBy("createdAt", "desc"),
    ...(opts?.cursor ? [startAfter(opts.cursor)] : []),
    limit(pageSize + 1),
  ];
  try {
    const snap = await getDocs(query(collection(db, path), ...constraints));
    return slicePage(snap.docs, pageSize, mapUserDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateUser(
  uid: string,
  updates: { role?: "user" | "admin"; isDisabled?: boolean }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, "users", uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/* ---------- 2. Analysis History (Owner-only, Paginated) ---------- */

export async function fetchUserAnalysisHistory(
  uid: string,
  opts?: {
    pageSize?: number;
    cursor?: QueryDocumentSnapshot | null;
    favoritesOnly?: boolean;
  }
): Promise<PaginatedResult<SavedAnalysisRecord>> {
  const path = "analysis_history";
  const pageSize = opts?.pageSize ?? ANALYSIS_PAGE_SIZE;
  const constraints: QueryConstraint[] = [
    where("userId", "==", uid),
    ...(opts?.favoritesOnly ? [where("isFavorite", "==", true)] : []),
    orderBy("createdAt", "desc"),
    ...(opts?.cursor ? [startAfter(opts.cursor)] : []),
    limit(pageSize + 1),
  ];
  try {
    const snap = await getDocs(query(collection(db, path), ...constraints));
    return slicePage(snap.docs, pageSize, mapAnalysisDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as T;
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export async function saveUserAnalysisToCloud(
  uid: string,
  record: SavedAnalysisRecord
): Promise<void> {
  const safeId =
    record.id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 120) || makeSafeId("rec");
  const path = `analysis_history/${safeId}`;
  try {
    await setDoc(doc(db, "analysis_history", safeId), {
      userId: uid,
      lab: record.lab,
      labLabel: record.labLabel.slice(0, 120),
      mode: record.mode.slice(0, 80),
      title: record.title.slice(0, 240) || "Tahlil",
      inputPreview: record.inputPreview.slice(0, 600),
      inputText: (record.inputText || "").slice(0, 20000),
      copyText: record.copyText.slice(0, 30000),
      pdfPayload: stripUndefinedDeep(record.pdfPayload),
      isFavorite: record.isFavorite,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleUserAnalysisFavoriteCloud(
  recordId: string,
  isFavorite: boolean
): Promise<void> {
  const path = `analysis_history/${recordId}`;
  try {
    await updateDoc(doc(db, "analysis_history", recordId), {
      isFavorite,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserAnalysisCloud(recordId: string): Promise<void> {
  const path = `analysis_history/${recordId}`;
  try {
    await deleteDoc(doc(db, "analysis_history", recordId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Deletes all analysis history documents belonging to `uid` in chunked writeBatch commits.
 */
export async function clearUserAnalysisHistoryCloud(uid: string): Promise<number> {
  const path = "analysis_history";
  let deleted = 0;
  try {
    while (true) {
      const snap = await getDocs(
        query(collection(db, path), where("userId", "==", uid), limit(BATCH_CHUNK_LIMIT))
      );
      if (snap.empty) break;
      const batch = writeBatch(db);
      for (const docSnap of snap.docs) {
        batch.delete(docSnap.ref);
      }
      await batch.commit();
      deleted += snap.docs.length;
      if (snap.docs.length < BATCH_CHUNK_LIMIT) break;
    }
    return deleted;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* ---------- 3. Favorites (Owner-only, Paginated & Batched Sync) ---------- */

export async function fetchUserFavorites(
  uid: string,
  opts?: {
    pageSize?: number;
    cursor?: QueryDocumentSnapshot | null;
    kind?: "word" | "material" | "couplet";
  }
): Promise<{
  words: FavoriteWord[];
  materials: FavoriteMaterial[];
  couplets: FavoriteCouplet[];
  lastDoc: QueryDocumentSnapshot | null;
  hasMore: boolean;
}> {
  const path = "favorites";
  const pageSize = opts?.pageSize ?? FAVORITES_PAGE_SIZE;
  const constraints: QueryConstraint[] = [
    where("userId", "==", uid),
    ...(opts?.kind ? [where("kind", "==", opts.kind)] : []),
    orderBy("createdAt", "desc"),
    ...(opts?.cursor ? [startAfter(opts.cursor)] : []),
    limit(pageSize + 1),
  ];
  try {
    const snap = await getDocs(query(collection(db, path), ...constraints));
    const hasMore = snap.docs.length > pageSize;
    const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
    const words: FavoriteWord[] = [];
    const materials: FavoriteMaterial[] = [];
    const couplets: FavoriteCouplet[] = [];

    for (const docSnap of pageDocs) {
      const d = docSnap.data();
      if (d.kind === "word") {
        words.push({
          word: String(d.title || ""),
          meaning: String(d.content || ""),
          layer: typeof d.subtitle === "string" ? d.subtitle : undefined,
          example: typeof d.example === "string" ? d.example : undefined,
          addedAt: tsToIso(d.createdAt),
        });
      } else if (d.kind === "couplet") {
        const subRaw = typeof d.subtitle === "string" ? d.subtitle : "";
        const [authorPart, ...genreRest] = subRaw.split(" · ");
        couplets.push({
          id: String(d.itemKey || docSnap.id),
          lines: String(d.content || ""),
          author: (authorPart || "Noma’lum muallif").trim(),
          source: String(d.title || ""),
          genre: genreRest.join(" · ").trim() || (typeof d.targetMode === "string" ? d.targetMode : undefined),
          contextNote: typeof d.example === "string" ? d.example : undefined,
          note: typeof d.note === "string" ? d.note : undefined,
          targetLab:
            d.targetLab === "lexicographer" || d.targetLab === "poetry"
              ? d.targetLab
              : "literary",
          addedAt: tsToIso(d.createdAt),
        });
      } else {
        materials.push({
          id: String(d.itemKey || docSnap.id),
          title: String(d.title || ""),
          subtitle: String(d.subtitle || ""),
          summary: String(d.content || ""),
          prompt: typeof d.example === "string" ? d.example : undefined,
          targetLab: d.targetLab || "literary",
          targetMode: typeof d.targetMode === "string" ? d.targetMode : undefined,
          addedAt: tsToIso(d.createdAt),
        });
      }
    }
    return {
      words,
      materials,
      couplets,
      lastDoc: pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null,
      hasMore,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// Lotin kalitlarining ID'si o'zgarmaydi; kirill va arab yozuviga xesh qo'shiladi
function favDocId(
  uid: string,
  kind: "word" | "material" | "couplet",
  key: string
): string {
  const legacy = legacyFavDocId(uid, kind, key);
  const normalized = key.trim().toLowerCase();
  if (!/[\p{Script=Cyrillic}\p{Script=Arabic}]/u.test(normalized)) return legacy;
  let hash = 0x811c9dc5;
  for (const ch of normalized) {
    hash = Math.imul(hash ^ ch.codePointAt(0)!, 0x01000193) >>> 0;
  }
  return `${legacy.slice(0, 110)}-${hash.toString(36)}`;
}

/** Eski ID bilan saqlangan hujjat aynan shu so'zniki bo'lsa, uni ham o'chiradi */
async function removeLegacyFavorite(
  uid: string,
  kind: "word" | "material" | "couplet",
  key: string
): Promise<void> {
  const legacy = legacyFavDocId(uid, kind, key);
  if (legacy === favDocId(uid, kind, key)) return;
  try {
    const ref = doc(db, "favorites", legacy);
    const snap = await getDoc(ref);
    const itemKey = String(snap.data()?.itemKey ?? "");
    if (itemKey.toLowerCase() === key.trim().toLowerCase().slice(0, 160)) {
      await deleteDoc(ref);
    }
  } catch {
    // Eski hujjat yo'q: qoidalar mavjud bo'lmagan hujjatni o'qishni rad etadi
  }
}

function legacyFavDocId(
  uid: string,
  kind: "word" | "material" | "couplet",
  key: string
): string {
  const cleanKey = key
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 60);
  return `fav-${uid.slice(0, 12)}-${kind}-${cleanKey || "item"}`.slice(0, 120);
}

function buildFavoriteWordPayload(
  uid: string,
  word: Omit<FavoriteWord, "addedAt">
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    userId: uid,
    kind: "word",
    itemKey: word.word.trim().toLowerCase().slice(0, 160),
    title: word.word.slice(0, 200),
    content: word.meaning.slice(0, 2000),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (word.layer) payload.subtitle = word.layer.slice(0, 200);
  if (word.example) payload.example = word.example.slice(0, 600);
  return payload;
}

function buildFavoriteMaterialPayload(
  uid: string,
  mat: Omit<FavoriteMaterial, "addedAt">
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    userId: uid,
    kind: "material",
    itemKey: mat.id.slice(0, 160),
    title: mat.title.slice(0, 200),
    subtitle: mat.subtitle.slice(0, 200),
    content: mat.summary.slice(0, 2000),
    targetLab: mat.targetLab,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (mat.prompt) payload.example = mat.prompt.slice(0, 600);
  if (mat.targetMode) payload.targetMode = mat.targetMode.slice(0, 80);
  return payload;
}

function buildFavoriteCoupletPayload(
  uid: string,
  couplet: Omit<FavoriteCouplet, "addedAt">
): Record<string, unknown> {
  const subtitle = [couplet.author.trim(), couplet.genre?.trim() || ""]
    .filter(Boolean)
    .join(" · ")
    .slice(0, 200);
  const payload: Record<string, unknown> = {
    userId: uid,
    kind: "couplet",
    itemKey: couplet.id.slice(0, 160),
    title: (couplet.source || couplet.author || "Mumtoz bayt").slice(0, 200),
    subtitle,
    content: couplet.lines.slice(0, 2000),
    targetLab: couplet.targetLab,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (couplet.contextNote) payload.example = couplet.contextNote.slice(0, 600);
  if (couplet.note?.trim()) payload.note = couplet.note.trim().slice(0, 1000);
  if (couplet.genre) payload.targetMode = couplet.genre.slice(0, 80);
  return payload;
}

export async function saveFavoriteWordCloud(
  uid: string,
  word: Omit<FavoriteWord, "addedAt">
): Promise<void> {
  const id = favDocId(uid, "word", word.word);
  try {
    await setDoc(doc(db, "favorites", id), buildFavoriteWordPayload(uid, word));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `favorites/${id}`);
  }
}

export async function removeFavoriteWordCloud(uid: string, word: string): Promise<void> {
  const id = favDocId(uid, "word", word);
  await removeLegacyFavorite(uid, "word", word);
  try {
    await deleteDoc(doc(db, "favorites", id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `favorites/${id}`);
  }
}

export async function saveFavoriteMaterialCloud(
  uid: string,
  mat: Omit<FavoriteMaterial, "addedAt">
): Promise<void> {
  const id = favDocId(uid, "material", mat.id);
  try {
    await setDoc(doc(db, "favorites", id), buildFavoriteMaterialPayload(uid, mat));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `favorites/${id}`);
  }
}

export async function removeFavoriteMaterialCloud(uid: string, matId: string): Promise<void> {
  const id = favDocId(uid, "material", matId);
  try {
    await deleteDoc(doc(db, "favorites", id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `favorites/${id}`);
  }
}

export async function saveFavoriteCoupletCloud(
  uid: string,
  couplet: Omit<FavoriteCouplet, "addedAt">
): Promise<void> {
  const id = favDocId(uid, "couplet", couplet.id);
  try {
    await setDoc(doc(db, "favorites", id), buildFavoriteCoupletPayload(uid, couplet));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `favorites/${id}`);
  }
}

export async function updateFavoriteCoupletNoteCloud(
  uid: string,
  coupletId: string,
  note: string
): Promise<void> {
  const id = favDocId(uid, "couplet", coupletId);
  try {
    await updateDoc(doc(db, "favorites", id), {
      note: note.trim().slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `favorites/${id}`);
  }
}

export async function removeFavoriteCoupletCloud(
  uid: string,
  coupletId: string
): Promise<void> {
  const id = favDocId(uid, "couplet", coupletId);
  try {
    await deleteDoc(doc(db, "favorites", id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `favorites/${id}`);
  }
}

/**
 * Atomically syncs multiple unsynced local favorites in chunked writeBatch commits.
 */
export async function batchSyncLocalFavoritesToCloud(
  uid: string,
  words: Omit<FavoriteWord, "addedAt">[],
  materials: Omit<FavoriteMaterial, "addedAt">[],
  couplets: Omit<FavoriteCouplet, "addedAt">[] = []
): Promise<void> {
  const ops: { id: string; payload: Record<string, unknown> }[] = [
    ...words.map((w) => ({
      id: favDocId(uid, "word", w.word),
      payload: buildFavoriteWordPayload(uid, w),
    })),
    ...materials.map((m) => ({
      id: favDocId(uid, "material", m.id),
      payload: buildFavoriteMaterialPayload(uid, m),
    })),
    ...couplets.map((c) => ({
      id: favDocId(uid, "couplet", c.id),
      payload: buildFavoriteCoupletPayload(uid, c),
    })),
  ];
  if (ops.length === 0) return;

  try {
    for (let i = 0; i < ops.length; i += BATCH_CHUNK_LIMIT) {
      const chunk = ops.slice(i, i + BATCH_CHUNK_LIMIT);
      const batch = writeBatch(db);
      for (const item of chunk) {
        batch.set(doc(db, "favorites", item.id), item.payload);
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, "favorites");
  }
}

/* ---------- 4. Saved Documents (Owner-only, Paginated & Counted) ---------- */

export async function countUserSavedDocuments(uid: string): Promise<number> {
  const path = "saved_documents";
  try {
    const snap = await getCountFromServer(
      query(collection(db, path), where("userId", "==", uid))
    );
    return snap.data().count;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchSavedDocuments(
  uid: string,
  opts?: {
    pageSize?: number;
    cursor?: QueryDocumentSnapshot | null;
    category?: SavedDocumentRecord["category"];
  }
): Promise<PaginatedResult<SavedDocumentRecord>> {
  const path = "saved_documents";
  const pageSize = opts?.pageSize ?? DOCUMENTS_PAGE_SIZE;
  const constraints: QueryConstraint[] = [
    where("userId", "==", uid),
    ...(opts?.category ? [where("category", "==", opts.category)] : []),
    orderBy("updatedAt", "desc"),
    ...(opts?.cursor ? [startAfter(opts.cursor)] : []),
    limit(pageSize + 1),
  ];
  try {
    const snap = await getDocs(query(collection(db, path), ...constraints));
    return slicePage(snap.docs, pageSize, (d) => mapSavedDocument(d, uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createSavedDocumentCloud(
  uid: string,
  input: {
    title: string;
    category: SavedDocumentRecord["category"];
    body: string;
    tags?: string[];
  }
): Promise<SavedDocumentRecord> {
  const id = makeSafeId("doc");
  const safeTags = (input.tags || [])
    .map((t) => t.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 10);
  try {
    await setDoc(doc(db, "saved_documents", id), {
      userId: uid,
      title: input.title.trim().slice(0, 200),
      category: input.category,
      body: input.body.slice(0, 30000),
      tags: safeTags,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `saved_documents/${id}`);
  }
  const now = new Date().toISOString();
  return {
    id,
    userId: uid,
    title: input.title.trim(),
    category: input.category,
    body: input.body,
    tags: safeTags,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateSavedDocumentCloud(
  docId: string,
  input: {
    title: string;
    category: SavedDocumentRecord["category"];
    body: string;
    tags?: string[];
  }
): Promise<void> {
  const safeTags = (input.tags || [])
    .map((t) => t.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 10);
  try {
    await updateDoc(doc(db, "saved_documents", docId), {
      title: input.title.trim().slice(0, 200),
      category: input.category,
      body: input.body.slice(0, 30000),
      tags: safeTags,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `saved_documents/${docId}`);
  }
}

export async function deleteSavedDocumentCloud(docId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, "saved_documents", docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `saved_documents/${docId}`);
  }
}

/* ---------- 5. Knowledge Base & Vocabulary (Admin Write, Public Published Read) ---------- */

export async function fetchPublishedKnowledge(opts?: {
  category?: KnowledgeBaseDoc["category"];
  pageSize?: number;
  cursor?: QueryDocumentSnapshot | null;
}): Promise<PaginatedResult<KnowledgeBaseDoc>> {
  const path = "knowledge_base";
  const pageSize = opts?.pageSize ?? KNOWLEDGE_PAGE_SIZE;
  const constraints: QueryConstraint[] = [
    where("published", "==", true),
    ...(opts?.category ? [where("category", "==", opts.category)] : []),
    orderBy("updatedAt", "desc"),
    ...(opts?.cursor ? [startAfter(opts.cursor)] : []),
    limit(pageSize + 1),
  ];
  try {
    const snap = await getDocs(query(collection(db, path), ...constraints));
    return slicePage(snap.docs, pageSize, mapKnowledgeDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * O'quvchilar sahifasi uchun nashr etilgan maqolalar. Faqat bitta shart bilan
 * so'raladi, shuning uchun qo'shimcha (composite) indeks talab qilmaydi.
 */
export async function fetchKnowledgeArticles(): Promise<KnowledgeBaseDoc[]> {
  const path = "knowledge_base";
  try {
    const snap = await getDocs(
      query(collection(db, path), where("published", "==", true), limit(KNOWLEDGE_ARTICLES_LIMIT))
    );
    return snap.docs.map(mapKnowledgeDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/** Bitta PDF kitobdan yaratilgan yozuvlar (kitob nomi `layer` maydonida). */
export async function adminFindBookParts(book: string): Promise<string[]> {
  const path = "knowledge_base";
  try {
    const snap = await getDocs(query(collection(db, path), where("layer", "==", book)));
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminCountKnowledge(): Promise<number> {
  const path = "knowledge_base";
  try {
    const snap = await getCountFromServer(collection(db, path));
    return snap.data().count;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminListKnowledge(opts?: {
  pageSize?: number;
  cursor?: QueryDocumentSnapshot | null;
}): Promise<PaginatedResult<KnowledgeBaseDoc>> {
  const path = "knowledge_base";
  const pageSize = opts?.pageSize ?? KNOWLEDGE_PAGE_SIZE;
  const constraints: QueryConstraint[] = [
    orderBy("updatedAt", "desc"),
    ...(opts?.cursor ? [startAfter(opts.cursor)] : []),
    limit(pageSize + 1),
  ];
  try {
    const snap = await getDocs(query(collection(db, path), ...constraints));
    return slicePage(snap.docs, pageSize, mapKnowledgeDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Saves or updates a knowledge base entry and returns the resulting document
 * so callers can update local state without re-fetching the entire collection.
 */
export async function adminSaveKnowledgeDoc(
  adminUid: string,
  input: Omit<KnowledgeBaseDoc, "id" | "authorUid" | "createdAt" | "updatedAt">,
  existing?: KnowledgeBaseDoc | null
): Promise<KnowledgeBaseDoc> {
  const id = existing?.id || makeSafeId("kb");
  const payload: Record<string, unknown> = {
    title: input.title.trim().slice(0, 200),
    category: input.category,
    summary: input.summary.trim().slice(0, 600),
    content: input.content.trim().slice(0, 20000),
    published: Boolean(input.published),
    updatedAt: serverTimestamp(),
  };
  if (input.layer?.trim()) payload.layer = input.layer.trim().slice(0, 100);
  if (input.example?.trim()) payload.example = input.example.trim().slice(0, 600);
  if (input.sourceNote?.trim()) payload.sourceNote = input.sourceNote.trim().slice(0, 400);

  try {
    if (existing) {
      await updateDoc(doc(db, "knowledge_base", id), payload);
    } else {
      await setDoc(doc(db, "knowledge_base", id), {
        ...payload,
        authorUid: adminUid,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existing ? OperationType.UPDATE : OperationType.CREATE,
      `knowledge_base/${id}`
    );
  }

  const now = new Date().toISOString();
  return {
    id,
    title: input.title.trim(),
    category: input.category,
    summary: input.summary.trim(),
    content: input.content.trim(),
    layer: input.layer?.trim() || undefined,
    example: input.example?.trim() || undefined,
    sourceNote: input.sourceNote?.trim() || undefined,
    published: Boolean(input.published),
    authorUid: existing?.authorUid || adminUid,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
}

export async function adminDeleteKnowledgeDoc(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, "knowledge_base", id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `knowledge_base/${id}`);
  }
}

/* ---------- 6. Platform Settings Sync (Admin Write, Public Read) ---------- */

export async function adminSyncPlatformSettings(
  adminUid: string,
  settings: PlatformSettingsDoc
): Promise<void> {
  const path = "platform_settings/public_quotas";
  try {
    await setDoc(doc(db, "platform_settings", "public_quotas"), {
      guestDailyLimit: settings.guestDailyLimit,
      registeredDailyLimit: settings.registeredDailyLimit,
      rateLimitPerMinute: settings.rateLimitPerMinute,
      maintenanceMode: settings.maintenanceMode,
      announcement: (settings.announcement || "").slice(0, 500),
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/* ---------- 7. Learning Journal (Owner-only, No Composite Index Needed) ---------- */

function mapJournalDoc(docSnap: QueryDocumentSnapshot): JournalEntry {
  const d = docSnap.data();
  const kind =
    d.kind === "word" ||
    d.kind === "quiz" ||
    d.kind === "detective" ||
    d.kind === "analysis" ||
    d.kind === "activity"
      ? d.kind
      : "activity";
  const level =
    d.level === "boshlangich" || d.level === "orta" || d.level === "yuqori"
      ? d.level
      : "boshlangich";
  return {
    id: docSnap.id,
    kind,
    itemKey: String(d.itemKey || docSnap.id),
    title: String(d.title || ""),
    detail: String(d.detail || ""),
    level,
    isCorrect: typeof d.isCorrect === "boolean" ? d.isCorrect : undefined,
    score: typeof d.score === "number" ? d.score : undefined,
    createdAt: tsToIso(d.createdAt),
  };
}

export async function fetchLearningJournal(
  uid: string,
  maxItems = 60
): Promise<JournalEntry[]> {
  const path = "learning_journal";
  try {
    const snap = await getDocs(
      query(
        collection(db, path),
        where("userId", "==", uid),
        limit(maxItems)
      )
    );
    return snap.docs
      .map(mapJournalDoc)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveJournalEntryCloud(
  uid: string,
  entry: JournalEntry
): Promise<void> {
  const safeId =
    entry.id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 120) ||
    makeSafeId("jrn");
  const path = `learning_journal/${safeId}`;
  const payload: Record<string, unknown> = {
    userId: uid,
    kind: entry.kind,
    itemKey: entry.itemKey.slice(0, 160),
    title: entry.title.slice(0, 200),
    detail: entry.detail.slice(0, 1000),
    level: entry.level,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (typeof entry.isCorrect === "boolean") {
    payload.isCorrect = entry.isCorrect;
  }
  if (typeof entry.score === "number" && Number.isFinite(entry.score)) {
    payload.score = Math.max(0, Math.min(100, Math.round(entry.score)));
  }
  try {
    await setDoc(doc(db, "learning_journal", safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteJournalEntryCloud(entryId: string): Promise<void> {
  const safeId = entryId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 120);
  if (!safeId) return;
  const path = `learning_journal/${safeId}`;
  try {
    await deleteDoc(doc(db, "learning_journal", safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

