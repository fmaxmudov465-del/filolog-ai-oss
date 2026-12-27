import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Server kodini vaqtinchalik papkaga nusxalaydi: testlar loyihadagi
 * data/ papkasiga (haqiqiy limit hisobiga) tegmaydi.
 */
export function sandbox(env = {}) {
  Object.assign(process.env, {
    GEMINI_API_KEY: "test-key",
    GUEST_TOKEN_SECRET: "test-secret-0123456789",
    PLATFORM_DAILY_LIMIT: "0",
    ...env,
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "filolog-test-"));
  for (const item of ["server", "server.ts", "firebase-applet-config.json", "package.json"]) {
    fs.cpSync(path.join(ROOT, item), path.join(dir, item), { recursive: true });
  }
  // Bloklanganlik Firestore REST orqali tekshiriladi: "blocked" foydalanuvchi bloklangan
  globalThis.fetch = async (url) => ({
    ok: true,
    status: 200,
    json: async () => ({ fields: { isDisabled: { booleanValue: String(url).endsWith("/blocked") } } }),
  });
  console.log = console.warn = console.error = () => {};
  return (file) => import(pathToFileURL(path.join(dir, file)).href);
}

export function fakeResponse() {
  let done;
  const res = {
    code: 200,
    body: null,
    headers: {},
    finished: new Promise((resolve) => (done = resolve)),
    setHeader(key, value) { this.headers[key] = value; },
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; return this.end(); },
    end() { done(); return this; },
  };
  return res;
}

let ipCounter = 0;
export const newIp = () => `10.0.${Math.floor(++ipCounter / 250)}.${ipCounter % 250}`;

/** server.ts'ni to'liq ishga tushirib, endpointni chaqirish imkonini beradi. */
export async function startApp() {
  const load = sandbox({ PORT: "1" });
  await load("server.ts");
  while (!globalThis.APP) await new Promise((r) => setTimeout(r, 20));
  const app = globalThis.APP;

  return async function call(method, route, { user, body = {}, ip = newIp() } = {}) {
    const found = app.routes.find(([m, p]) => m === method && p === route);
    if (!found) throw new Error(`Endpoint topilmadi: ${method} ${route}`);
    const handlers = found[2];
    const req = {
      headers: user ? { authorization: `Bearer ${user}` } : {},
      body,
      query: {},
      socket: { remoteAddress: ip },
    };
    const res = fakeResponse();
    let i = 0;
    const next = () => handlers[i++]?.(req, res, next);
    next();
    await res.finished;
    return res;
  };
}
