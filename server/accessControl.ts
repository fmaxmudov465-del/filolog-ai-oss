import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import type { NextFunction, Request, Response } from "express";
import { getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { hasFullAccess } from "./permissions.ts";
import { connectRemote, flushRemote, isRemoteReady, type PartName } from "./runtimePersistence.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT_DIR, "data");
const STORE_PATH = path.join(DATA_DIR, "filolog-runtime.json");
const FIREBASE_CONFIG_PATH = path.join(ROOT_DIR, "firebase-applet-config.json");

const GUEST_COOKIE_NAME = "filolog_gid";
const BOOTSTRAPPED_ADMIN_EMAIL = "fmaxmudov465@gmail.com";
const MAX_LOGS = 200;
const KEEP_DAYS = 7;
// Gemini bepul tarifi: asosiy model kuniga 500 so'rov (2026-12-25), ~80%
const DEFAULT_PLATFORM_DAILY_LIMIT = 400;

export type AccessRole = "guest" | "user" | "admin";

export interface PlatformSettingsState {
  guestDailyLimit: number;
  registeredDailyLimit: number;
  rateLimitPerMinute: number;
  maintenanceMode: boolean;
  announcement: string;
  updatedAt: string;
  updatedBy: string;
}

export interface UsageBucket {
  count: number;
  role: AccessRole;
  lastAt: string;
}

export interface AiRequestLogEntry {
  id: string;
  timestamp: string;
  role: AccessRole;
  subjectTag: string;
  endpoint: string;
  lab: string;
  status: number;
  durationMs: number;
  errorCode?: string;
}

interface RuntimeStore {
  settings: PlatformSettingsState;
  usage: Record<string, Record<string, UsageBucket>>;
  logs: AiRequestLogEntry[];
  guestIp?: Record<string, Record<string, number>>;
}

export interface ResolvedCaller {
  role: AccessRole;
  isAdmin: boolean;
  uid: string | null;
  email: string | null;
  emailVerified: boolean;
  subjectKey: string;
  subjectTag: string;
  guestCookieToSet?: string;
  /** Faqat mehmon uchun: IP bo'yicha qo'shimcha shift kaliti */
  ipKey?: string;
  isDisabled?: boolean;
}

export interface UsageSnapshot {
  role: AccessRole;
  isAdmin: boolean;
  emailVerified: boolean;
  used: number;
  limit: number;
  remaining: number;
  resetAt: string;
  rateLimitPerMinute: number;
  maintenanceMode: boolean;
  announcement: string;
}

export interface AuthenticatedRequest extends Request {
  caller?: ResolvedCaller;
}

const DEFAULT_SETTINGS: PlatformSettingsState = {
  guestDailyLimit: 5,
  registeredDailyLimit: 30,
  rateLimitPerMinute: 12,
  maintenanceMode: false,
  announcement: "",
  updatedAt: new Date().toISOString(),
  updatedBy: "system",
};

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString("hex");

// Firestore'dan olinadi: qayta ishga tushganda mehmon hisobi o'zgarmaydi
let persistedSecret: string | null = null;

function getGuestSecret(): string {
  const fromEnv = process.env.GUEST_TOKEN_SECRET?.trim();
  if (fromEnv && fromEnv.length >= 16) return fromEnv;
  return persistedSecret ?? EPHEMERAL_SECRET;
}

function getAdminEmails(): Set<string> {
  const emails = new Set<string>([BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()]);
  const raw = process.env.ADMIN_EMAILS?.trim();
  if (raw) {
    for (const part of raw.split(",")) {
      const cleaned = part.trim().toLowerCase();
      if (cleaned && cleaned.includes("@")) emails.add(cleaned);
    }
  }
  return emails;
}

let cachedProjectId: string | null = null;
let firebaseAuthInitialized = false;

export function getFirebaseProjectId(): string | null {
  if (cachedProjectId !== null) return cachedProjectId;
  try {
    if (!fs.existsSync(FIREBASE_CONFIG_PATH)) return null;
    const raw = JSON.parse(fs.readFileSync(FIREBASE_CONFIG_PATH, "utf-8"));
    const projectId = typeof raw?.projectId === "string" ? raw.projectId.trim() : "";
    if (!projectId || projectId === "remixed-project-id") {
      return null;
    }
    cachedProjectId = projectId;
    return cachedProjectId;
  } catch {
    return null;
  }
}

function getAdminAuth() {
  const projectId = getFirebaseProjectId();
  if (!projectId) return null;
  if (!firebaseAuthInitialized) {
    // Initialize with projectId ONLY — verifyIdToken needs zero IAM roles.
    if (!getApps().length) {
      initializeApp({ projectId });
    }
    firebaseAuthInitialized = true;
  }
  return getAuth(getApp());
}

/* ---------- Persistent Runtime Store (Atomic JSON) ---------- */

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getNextResetIso(): string {
  const now = new Date();
  const next = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0)
  );
  return next.toISOString();
}

function loadStore(): RuntimeStore {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { settings: { ...DEFAULT_SETTINGS }, usage: {}, logs: [] };
    }
    const parsed = JSON.parse(fs.readFileSync(STORE_PATH, "utf-8"));
    return {
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed?.settings && typeof parsed.settings === "object"
          ? parsed.settings
          : {}),
      },
      usage: parsed?.usage && typeof parsed.usage === "object" ? parsed.usage : {},
      logs: Array.isArray(parsed?.logs) ? parsed.logs.slice(0, MAX_LOGS) : [],
      guestIp: parsed?.guestIp && typeof parsed.guestIp === "object" ? parsed.guestIp : {},
    };
  } catch {
    return { settings: { ...DEFAULT_SETTINGS }, usage: {}, logs: [] };
  }
}

const store: RuntimeStore = loadStore();
const minuteWindow = new Map<string, number[]>();

function pruneOldDays(): void {
  const keys = Object.keys(store.usage).sort();
  if (keys.length <= KEEP_DAYS) return;
  for (const oldKey of keys.slice(0, keys.length - KEEP_DAYS)) {
    delete store.usage[oldKey];
  }
  const today = getTodayKey();
  for (const day of Object.keys(store.guestIp ?? {})) {
    if (day !== today) delete store.guestIp![day];
  }
}

function saveStore(...parts: PartName[]): void {
  void flushRemote(...parts);
  try {
    pruneOldDays();
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), "utf-8");
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error("Failed to persist FILOLOG AI runtime store:", err);
  }
}

/* ---------- Doimiy saqlash (Firestore) ---------- */

async function getRuntimeDb(): Promise<any> {
  if (!getAdminAuth()) throw new Error("Firebase loyihasi sozlanmagan");
  const config = JSON.parse(fs.readFileSync(FIREBASE_CONFIG_PATH, "utf-8"));
  const { getFirestore } = await import("firebase-admin/firestore");
  return getFirestore(getApp(), config.firestoreDatabaseId || "(default)");
}

function snapshotPart(part: PartName): { id: string; json: string } {
  if (part === "settings") return { id: "settings", json: JSON.stringify(store.settings) };
  if (part === "logs") return { id: "logs", json: JSON.stringify(store.logs) };
  const day = getTodayKey();
  return {
    id: `usage_${day}`,
    json: JSON.stringify({ usage: store.usage[day] ?? {}, guestIp: store.guestIp?.[day] ?? {} }),
  };
}

/** Server so'rov qabul qilishidan oldin bir marta chaqiriladi. */
export async function initRuntimeStore(): Promise<void> {
  const days = Array.from({ length: KEEP_DAYS }, (_, i) =>
    new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10)
  );
  const remote = await connectRemote(getRuntimeDb, days, snapshotPart);
  if (!remote) {
    console.warn("Saqlash rejimi: lokal fayl (qayta ishga tushganda limitlar yo'qolishi mumkin).");
    return;
  }
  persistedSecret = remote.guestSecret ?? null;
  if (remote.settings && typeof remote.settings === "object") {
    store.settings = { ...DEFAULT_SETTINGS, ...(remote.settings as object) };
  }
  Object.assign(store.usage, remote.usage);
  store.guestIp = { ...(store.guestIp ?? {}), ...(remote.guestIp as RuntimeStore["guestIp"]) };
  if (Array.isArray(remote.logs)) store.logs = remote.logs.slice(0, MAX_LOGS) as AiRequestLogEntry[];
  console.log("Saqlash rejimi: Firestore.");

  // Konteyner to'xtatilishidan oldin oxirgi holat yoziladi
  process.once("SIGTERM", () => {
    const done = () => process.exit(0);
    setTimeout(done, 5000).unref();
    flushRemote("usage", "logs").then(done, done);
  });
}

/* ---------- Bekor qilingan sessiyalar ---------- */

let revocationCheckAvailable = true;

async function verifyToken(adminAuth: ReturnType<typeof getAuth>, token: string) {
  if (!revocationCheckAvailable) return adminAuth.verifyIdToken(token);
  try {
    return await adminAuth.verifyIdToken(token, true);
  } catch (err) {
    const code = (err as { code?: string })?.code ?? "";
    if (
      ["auth/id-token-revoked", "auth/user-disabled", "auth/id-token-expired", "auth/argument-error", "auth/user-not-found"].includes(code)
    ) {
      throw err;
    }
    // Serverda tekshirish huquqi yo'q: imzo tekshiruvi bilan davom etiladi
    const decoded = await adminAuth.verifyIdToken(token);
    revocationCheckAvailable = false;
    console.warn("Sessiyani bekor qilish tekshiruvi ishlamayapti:", code || (err as Error)?.message);
    return decoded;
  }
}

/* ---------- Privacy-Conscious Signed Anonymous Guest ID ---------- */

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const map: Record<string, string> = {};
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      map[key] = decodeURIComponent(val);
    } catch {
      // Buzuq cookie e'tiborsiz qoldiriladi
    }
  }
  return map;
}

function signToken(rawId: string): string {
  const sig = crypto
    .createHmac("sha256", getGuestSecret())
    .update(rawId)
    .digest("base64url")
    .slice(0, 22);
  return `${rawId}.${sig}`;
}

function verifySignedToken(token: string | undefined): string | null {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [rawId, sig] = parts;
  if (!/^[a-f0-9]{24}$/.test(rawId) || !sig) return null;
  const expected = signToken(rawId).split(".")[1];
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return null;
  if (!crypto.timingSafeEqual(a, b)) return null;
  return rawId;
}

function hashShort(input: string): string {
  return crypto
    .createHmac("sha256", getGuestSecret())
    .update(input)
    .digest("hex")
    .slice(0, 12);
}

/**
 * X-Forwarded-For'ning chap tomonini mijozning o'zi yozishi mumkin.
 * Faqat ishonchli proksilar qo'shgan o'ng tomondagi qiymat olinadi.
 */
function getClientIp(req: Request): string {
  const hops = Math.max(1, Number(process.env.TRUSTED_PROXY_HOPS) || 1);
  const forwarded = req.headers["x-forwarded-for"];
  const list =
    typeof forwarded === "string"
      ? forwarded.split(",").map((v) => v.trim()).filter(Boolean)
      : [];
  if (list.length > 0) {
    return list[Math.max(0, list.length - hops)];
  }
  return req.socket?.remoteAddress || "local";
}

function resolveGuestIdentity(req: Request): {
  subjectKey: string;
  subjectTag: string;
  ipKey: string;
  cookieToSet?: string;
} {
  const cookies = parseCookies(req.headers.cookie);
  let rawId = verifySignedToken(cookies[GUEST_COOKIE_NAME]);
  let cookieToSet: string | undefined;
  if (!rawId) {
    // Yangi ID darhol ishlatiladi: birinchi va keyingi so'rov bitta hisobga tushadi.
    rawId = crypto.randomBytes(12).toString("hex");
    cookieToSet = signToken(rawId);
  }
  const tag = hashShort(`g:${rawId}`);
  return {
    subjectKey: `guest:${tag}`,
    subjectTag: `m-${tag.slice(0, 8)}`,
    ipKey: hashShort(`ip:${getClientIp(req)}`),
    cookieToSet,
  };
}

/* ---------- Bloklangan hisobni tekshirish ---------- */

const disabledCache = new Map<string, { value: boolean; expiresAt: number }>();

/**
 * users/{uid}.isDisabled foydalanuvchining o'z tokeni bilan o'qiladi
 * (qoidalar egasiga ruxsat beradi, server uchun IAM huquqi kerak emas).
 * O'qib bo'lmasa, so'rov bloklanmaydi.
 */
async function isAccountDisabled(uid: string, idToken: string): Promise<boolean> {
  const cached = disabledCache.get(uid);
  if (cached && cached.expiresAt > Date.now()) return cached.value;
  try {
    const config = JSON.parse(fs.readFileSync(FIREBASE_CONFIG_PATH, "utf-8"));
    const database = config.firestoreDatabaseId || "(default)";
    const url =
      `https://firestore.googleapis.com/v1/projects/${config.projectId}` +
      `/databases/${database}/documents/users/${encodeURIComponent(uid)}`;
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${idToken}` },
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok && response.status !== 404) {
      console.warn("Bloklash holatini o'qib bo'lmadi:", response.status);
      return false;
    }
    const body = response.ok ? await response.json() : null;
    const value = body?.fields?.isDisabled?.booleanValue === true;
    disabledCache.set(uid, { value, expiresAt: Date.now() + 60_000 });
    return value;
  } catch (err) {
    console.warn("Bloklash holatini o'qib bo'lmadi:", err);
    return false;
  }
}

function applyGuestCookieIfNeeded(req: Request, res: Response, caller: ResolvedCaller): void {
  if (!caller.guestCookieToSet) return;
  const isHttps =
    req.secure || req.headers["x-forwarded-proto"] === "https";
  const attrs = [
    `${GUEST_COOKIE_NAME}=${encodeURIComponent(caller.guestCookieToSet)}`,
    "Path=/",
    "HttpOnly",
    `Max-Age=${60 * 60 * 24 * 30}`,
    isHttps ? "SameSite=None" : "SameSite=Lax",
    ...(isHttps ? ["Secure", "Partitioned"] : []),
  ];
  res.setHeader("Set-Cookie", attrs.join("; "));
}

/* ---------- Auth Token Verification & Role Resolution ---------- */

export async function resolveCaller(req: Request): Promise<ResolvedCaller> {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    const adminAuth = getAdminAuth();
    if (token && adminAuth) {
      try {
        const decoded = await verifyToken(adminAuth, token);
        const email = typeof decoded.email === "string" ? decoded.email.toLowerCase() : null;
        const emailVerified = Boolean(decoded.email_verified);
        const isAdmin =
          emailVerified && email !== null && getAdminEmails().has(email);
        const role: AccessRole = isAdmin ? "admin" : "user";
        const tag = hashShort(`u:${decoded.uid}`);
        return {
          role,
          isAdmin,
          uid: decoded.uid,
          email,
          emailVerified,
          subjectKey: `user:${decoded.uid}`,
          subjectTag: `${isAdmin ? "a" : "f"}-${tag.slice(0, 8)}`,
          isDisabled: !isAdmin && (await isAccountDisabled(decoded.uid, token)),
        };
      } catch {
        // Invalid/expired token — fall through safely to guest or rejected in requireAdmin
      }
    }
  }

  const guest = resolveGuestIdentity(req);
  return {
    role: "guest",
    isAdmin: false,
    uid: null,
    email: null,
    emailVerified: false,
    subjectKey: guest.subjectKey,
    subjectTag: guest.subjectTag,
    ipKey: guest.ipKey,
    guestCookieToSet: guest.cookieToSet,
  };
}

export async function attachCaller(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const caller = await resolveCaller(req);
    req.caller = caller;
    applyGuestCookieIfNeeded(req, res, caller);
    next();
  } catch {
    res.status(500).json({ error: "Foydalanuvchi maqomini tekshirishda xatolik yuz berdi." });
  }
}

export async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== "string" || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({
      error: "Administrator bo‘limiga kirish uchun avval tizimga kiring.",
    });
    return;
  }

  const token = authHeader.slice(7).trim();
  const adminAuth = getAdminAuth();
  if (!token || !adminAuth) {
    res.status(401).json({ error: "Autentifikatsiya tokeni tasdiqlanmadi." });
    return;
  }

  try {
    const decoded = await verifyToken(adminAuth, token);
    const email = typeof decoded.email === "string" ? decoded.email.toLowerCase() : null;
    const emailVerified = Boolean(decoded.email_verified);
    if (!emailVerified || !email || !getAdminEmails().has(email)) {
      res.status(403).json({
        error: "Sizda administrator huquqlari mavjud emas.",
      });
      return;
    }

    req.caller = {
      role: "admin",
      isAdmin: true,
      uid: decoded.uid,
      email,
      emailVerified: true,
      subjectKey: `user:${decoded.uid}`,
      subjectTag: `a-${hashShort(`u:${decoded.uid}`).slice(0, 8)}`,
    };
    next();
  } catch {
    res.status(401).json({
      error: "Sessiya muddati tugagan yoki token yaroqsiz. Qayta kiring.",
    });
  }
}

/* ---------- Quotas, Rate Limiting & Request Logging ---------- */

function getLimitForRole(caller: ResolvedCaller): number {
  const { role } = caller;
  // Pochtasi tasdiqlanmagan hisob mehmon limitidan foydalanadi
  if (role === "user" && !hasFullAccess(caller)) {
    return store.settings.guestDailyLimit;
  }
  if (role === "admin") {
    return Math.max(store.settings.registeredDailyLimit, 200);
  }
  if (role === "user") {
    return store.settings.registeredDailyLimit;
  }
  return store.settings.guestDailyLimit;
}

export function getUsageSnapshot(caller: ResolvedCaller): UsageSnapshot {
  const day = getTodayKey();
  const bucket = store.usage[day]?.[caller.subjectKey];
  const used = bucket?.count ?? 0;
  const limit = getLimitForRole(caller);
  return {
    role: caller.role,
    isAdmin: caller.isAdmin,
    emailVerified: caller.emailVerified,
    used,
    limit,
    remaining: Math.max(0, limit - used),
    resetAt: getNextResetIso(),
    rateLimitPerMinute: store.settings.rateLimitPerMinute,
    maintenanceMode: store.settings.maintenanceMode,
    announcement: store.settings.announcement,
  };
}

function checkRateLimit(subjectKey: string, limitPerMinute: number): boolean {
  const now = Date.now();
  const cutoff = now - 60_000;
  const hits = (minuteWindow.get(subjectKey) ?? []).filter((ts) => ts > cutoff);
  if (hits.length >= limitPerMinute) {
    minuteWindow.set(subjectKey, hits);
    return false;
  }
  hits.push(now);
  minuteWindow.set(subjectKey, hits);
  return true;
}

export function consumeAiQuota(caller: ResolvedCaller): UsageSnapshot {
  const day = getTodayKey();
  if (!store.usage[day]) {
    store.usage[day] = {};
  }
  const existing = store.usage[day][caller.subjectKey];
  store.usage[day][caller.subjectKey] = {
    count: (existing?.count ?? 0) + 1,
    role: caller.role,
    lastAt: new Date().toISOString(),
  };
  if (caller.role === "guest" && caller.ipKey) {
    store.guestIp ??= {};
    store.guestIp[day] ??= {};
    store.guestIp[day][caller.ipKey] = (store.guestIp[day][caller.ipKey] ?? 0) + 1;
  }
  saveStore("usage");
  return getUsageSnapshot(caller);
}

export function logAiRequest(entry: Omit<AiRequestLogEntry, "id" | "timestamp">): void {
  store.logs.unshift({
    ...entry,
    id: `log-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`,
    timestamp: new Date().toISOString(),
  });
  if (store.logs.length > MAX_LOGS) {
    store.logs.length = MAX_LOGS;
  }
  saveStore("logs");
}

/* Bajarilayotgan so'rovlar ham limitga sanaladi (parallel so'rovlar o'tib ketmasligi uchun) */
const pending = new Map<string, number>();

function getPending(key: string): number {
  return pending.get(key) ?? 0;
}

function reserve(res: Response, keys: string[]): void {
  for (const key of keys) pending.set(key, getPending(key) + 1);
  let released = false;
  const originalEnd = res.end;
  // Mijoz uzilsa ham joy handler javob yozguncha band turadi.
  res.end = function (this: Response, ...args: unknown[]) {
    if (!released) {
      released = true;
      for (const key of keys) {
        const left = getPending(key) - 1;
        if (left > 0) pending.set(key, left);
        else pending.delete(key);
      }
    }
    return (originalEnd as (...a: unknown[]) => Response).apply(this, args);
  } as Response["end"];
}

function getGuestIpDailyLimit(): number {
  const fromEnv = Number(process.env.GUEST_IP_DAILY_LIMIT);
  // Maktab kabi umumiy IP uchun bitta mehmon limitidan kengroq
  return fromEnv > 0 ? fromEnv : store.settings.guestDailyLimit * 6;
}

export function enforceAiQuota(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const caller = req.caller;
  if (!caller) {
    res.status(500).json({ error: "So‘rov egasini aniqlab bo‘lmadi." });
    return;
  }

  if (store.settings.maintenanceMode && !caller.isAdmin) {
    res.status(503).json({
      error:
        "Platformada qisqa texnik profilaktika ishlari olib borilmoqda. Iltimos, birozdan so‘ng qayta urinib ko‘ring.",
      code: "MAINTENANCE",
      usage: getUsageSnapshot(caller),
    });
    return;
  }

  if (caller.isDisabled) {
    res.status(403).json({
      error: "Hisobingiz administrator tomonidan bloklangan.",
      code: "ACCOUNT_DISABLED",
    });
    return;
  }

  if (!checkRateLimit(caller.subjectKey, store.settings.rateLimitPerMinute)) {
    res.status(429).json({
      error:
        "Juda ko‘p tezkor so‘rov yuborildi. Iltimos, bir daqiqa kutib qayta urinib ko‘ring.",
      code: "RATE_LIMIT",
      usage: getUsageSnapshot(caller),
    });
    return;
  }

  const snapshot = getUsageSnapshot(caller);
  if (snapshot.used + getPending(caller.subjectKey) >= snapshot.limit) {
    const message =
      caller.role === "guest"
        ? `Mehmonlar uchun kunlik AI tahlil limiti (${snapshot.limit} ta) tugadi. Ko‘proq limit va bulutli tarix uchun ro‘yxatdan o‘ting yoki ertaga qayta urining.`
        : `Kunlik AI tahlil limitingiz (${snapshot.limit} ta) tugadi. Limit UTC yarim tunda yangilanadi.`;
    res.status(429).json({
      error: message,
      code: "QUOTA_EXCEEDED",
      usage: snapshot,
    });
    return;
  }

  const day = getTodayKey();
  const reserveKeys = [caller.subjectKey];

  if (caller.role === "guest" && caller.ipKey) {
    const ipPendingKey = `ip:${caller.ipKey}`;
    const ipUsed = store.guestIp?.[day]?.[caller.ipKey] ?? 0;
    if (ipUsed + getPending(ipPendingKey) >= getGuestIpDailyLimit()) {
      res.status(429).json({
        error:
          "Shu tarmoqdan mehmonlar uchun kunlik limit tugadi. Ro‘yxatdan o‘ting yoki ertaga qayta urining.",
        code: "QUOTA_EXCEEDED",
        usage: snapshot,
      });
      return;
    }
    reserveKeys.push(ipPendingKey);
  }

  // Butun platforma shifti (PLATFORM_DAILY_LIMIT=0 o'chiradi)
  const platformLimit = Number(process.env.PLATFORM_DAILY_LIMIT ?? DEFAULT_PLATFORM_DAILY_LIMIT) || 0;
  if (platformLimit > 0 && !caller.isAdmin) {
    const total = Object.values(store.usage[day] ?? {}).reduce((sum, b) => sum + b.count, 0);
    if (total + getPending("platform") >= platformLimit) {
      res.status(429).json({
        error: "Platformaning bugungi AI so‘rov limiti tugadi. Ertaga qayta urinib ko‘ring.",
        code: "QUOTA_EXCEEDED",
        usage: snapshot,
      });
      return;
    }
    reserveKeys.push("platform");
  }

  reserve(res, reserveKeys);
  next();
}

/* Fayl yuklash: daqiqalik va bloklash tekshiruvi (AI limitini sarflamaydi) */
export function enforceUploadLimit(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const caller = req.caller!;
  if (caller.isDisabled) {
    res.status(403).json({ error: "Hisobingiz administrator tomonidan bloklangan." });
    return;
  }
  if (!checkRateLimit(`upload:${caller.subjectKey}`, 5)) {
    res.status(429).json({
      error: "Juda ko‘p fayl yuborildi. Bir daqiqa kutib qayta urining.",
      code: "RATE_LIMIT",
    });
    return;
  }
  next();
}

/* ---------- Settings & Admin Telemetry Helpers ---------- */

export function getSettings(): PlatformSettingsState {
  return { ...store.settings };
}

export function updateSettings(
  input: Partial<PlatformSettingsState>,
  adminUid: string
): { ok: true; settings: PlatformSettingsState } | { ok: false; error: string } {
  const guestDailyLimit =
    input.guestDailyLimit === undefined
      ? store.settings.guestDailyLimit
      : Number(input.guestDailyLimit);
  const registeredDailyLimit =
    input.registeredDailyLimit === undefined
      ? store.settings.registeredDailyLimit
      : Number(input.registeredDailyLimit);
  const rateLimitPerMinute =
    input.rateLimitPerMinute === undefined
      ? store.settings.rateLimitPerMinute
      : Number(input.rateLimitPerMinute);
  const maintenanceMode =
    input.maintenanceMode === undefined
      ? store.settings.maintenanceMode
      : Boolean(input.maintenanceMode);
  const announcement =
    input.announcement === undefined
      ? store.settings.announcement
      : String(input.announcement).trim().slice(0, 500);

  if (!Number.isInteger(guestDailyLimit) || guestDailyLimit < 0 || guestDailyLimit > 500) {
    return {
      ok: false,
      error: "Mehmonlar kunlik limiti 0 dan 500 gacha butun son bo‘lishi kerak.",
    };
  }
  if (
    !Number.isInteger(registeredDailyLimit) ||
    registeredDailyLimit < 1 ||
    registeredDailyLimit > 5000
  ) {
    return {
      ok: false,
      error: "Ro‘yxatdan o‘tganlar kunlik limiti 1 dan 5 000 gacha butun son bo‘lishi kerak.",
    };
  }
  if (
    !Number.isInteger(rateLimitPerMinute) ||
    rateLimitPerMinute < 1 ||
    rateLimitPerMinute > 120
  ) {
    return {
      ok: false,
      error: "Daqiqalik cheklov 1 dan 120 gacha butun son bo‘lishi kerak.",
    };
  }

  store.settings = {
    guestDailyLimit,
    registeredDailyLimit,
    rateLimitPerMinute,
    maintenanceMode,
    announcement,
    updatedAt: new Date().toISOString(),
    updatedBy: adminUid,
  };
  saveStore("settings");
  return { ok: true, settings: { ...store.settings } };
}

export function getAdminOverview() {
  const today = getTodayKey();
  const todayBuckets = store.usage[today] ?? {};

  let guestRequestsToday = 0;
  let userRequestsToday = 0;
  let adminRequestsToday = 0;
  let guestCountToday = 0;
  let userCountToday = 0;

  for (const bucket of Object.values(todayBuckets)) {
    if (bucket.role === "guest") {
      guestRequestsToday += bucket.count;
      guestCountToday += 1;
    } else if (bucket.role === "user") {
      userRequestsToday += bucket.count;
      userCountToday += 1;
    } else {
      adminRequestsToday += bucket.count;
    }
  }

  const dailySeries = Object.keys(store.usage)
    .sort()
    .slice(-7)
    .map((day) => {
      const buckets = Object.values(store.usage[day] ?? {});
      return {
        day,
        total: buckets.reduce((acc, b) => acc + b.count, 0),
        guests: buckets.filter((b) => b.role === "guest").reduce((acc, b) => acc + b.count, 0),
        users: buckets.filter((b) => b.role !== "guest").reduce((acc, b) => acc + b.count, 0),
      };
    });

  const errorCountRecent = store.logs.filter((l) => l.status >= 400).length;

  return {
    today,
    requestsToday: guestRequestsToday + userRequestsToday + adminRequestsToday,
    guestRequestsToday,
    userRequestsToday,
    adminRequestsToday,
    activeGuestsToday: guestCountToday,
    activeUsersToday: userCountToday,
    totalLoggedRequests: store.logs.length,
    errorCountRecent,
    dailySeries,
    settings: getSettings(),
  };
}

export function getRecentLogs(limit = 60): AiRequestLogEntry[] {
  return store.logs.slice(0, Math.min(Math.max(1, limit), MAX_LOGS));
}

export function getGuestUsageSummary() {
  const today = getTodayKey();
  const buckets = store.usage[today] ?? {};
  return Object.entries(buckets)
    .filter(([key]) => key.startsWith("guest:"))
    .map(([key, val]) => ({
      guestTag: `m-${key.slice(6, 14)}`,
      dayKey: today,
      requestCount: val.count,
      lastRequestAt: val.lastAt,
    }))
    .sort((a, b) => b.requestCount - a.requestCount)
    .slice(0, 50);
}

export function getSystemStatus() {
  const mem = process.memoryUsage();
  return {
    uptimeSeconds: Math.floor(process.uptime()),
    nodeVersion: process.version,
    memoryRssMb: Math.round(mem.rss / 1024 / 1024),
    memoryHeapUsedMb: Math.round(mem.heapUsed / 1024 / 1024),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    firebaseProjectId: getFirebaseProjectId() || "not-configured",
    storageWritable: fs.existsSync(DATA_DIR) || true,
    storageMode: isRemoteReady() ? "firestore" : "local",
    checkedAt: new Date().toISOString(),
  };
}
