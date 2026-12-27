import { test } from "node:test";
import assert from "node:assert/strict";
import { startApp, newIp } from "./helpers.mjs";

const call = await startApp();
const ANALYZE = "/api/filolog/analyze";
const text = (t) => ({ lab: "linguist", text: t });
const essay = { mode: "certificate", topic: "Vatan", essayText: "Vatan haqida yozilgan uzun esse matni shu yerda." };

test("sog'lik tekshiruvi ishlaydi", async () => {
  assert.equal((await call("get", "/api/health")).code, 200);
});

test("bo'sh matn va noto'g'ri laboratoriya rad etiladi", async () => {
  assert.equal((await call("post", ANALYZE, { body: text("") })).code, 400);
  assert.equal((await call("post", ANALYZE, { body: { lab: "yoq", text: "a" } })).code, 400);
});

test("muvaffaqiyatli so'rov 1 ta hisoblanadi, keshdagi javob hisoblanmaydi", async () => {
  const ip = newIp();
  const first = await call("post", ANALYZE, { user: "kesh", body: text("Bahor keldi."), ip });
  assert.equal(first.code, 200);
  assert.equal(first.body.usage.used, 1);
  const second = await call("post", ANALYZE, { user: "kesh", body: text("Bahor keldi."), ip });
  assert.equal(second.headers["X-Cache"], "HIT");
  assert.equal(second.body.usage.used, 1);
});

test("AI xatosi limitdan yechilmaydi", async () => {
  const failed = await call("post", ANALYZE, { user: "xatochi", body: text("XATO") });
  assert.notEqual(failed.code, 200);
  const usage = await call("get", "/api/usage", { user: "xatochi" });
  assert.equal(usage.body.usage.used, 0);
});

test("bir nechta gap: faqat tasdiqlangan foydalanuvchiga", async () => {
  const body = { sentences: ["Bahor keldi.", "Gul ochildi."] };
  const route = "/api/syntax/analyze";
  assert.equal((await call("post", route, { body })).code, 403);
  assert.equal((await call("post", route, { user: "un1", body })).code, 403);
  assert.equal((await call("post", route, { user: "tasdiqlangan", body })).code, 200);
});

test("sertifikat bahosi: faqat tasdiqlangan foydalanuvchiga", async () => {
  const route = "/api/filolog/essay";
  assert.equal((await call("post", route, { body: essay })).code, 403);
  assert.equal((await call("post", route, { user: "un2", body: essay })).code, 403);
  assert.equal((await call("post", route, { user: "talaba", body: essay })).code, 200);
});

test("tasdiqlanmagan hisob limiti mehmonniki bilan teng", async () => {
  const usage = await call("get", "/api/usage", { user: "un3" });
  assert.equal(usage.body.usage.limit, 5);
});

test("admin endpointlari begonaga yopiq", async () => {
  const route = "/api/admin/overview";
  assert.equal((await call("get", route)).code, 401);
  assert.equal((await call("get", route, { user: "oddiy" })).code, 403);
  assert.equal((await call("get", route, { user: "admin1" })).code, 200);
});
