import { test } from "node:test";
import assert from "node:assert/strict";
import { sandbox, fakeResponse } from "./helpers.mjs";

const load = sandbox({ PLATFORM_DAILY_LIMIT: "400" });
const access = await load("server/accessControl.ts");

const who = (headers = {}) => access.resolveCaller({ headers, socket: { remoteAddress: "10.9.9.9" } });
const guest = (ip) => who({ "x-forwarded-for": ip });
const user = (name) => who({ authorization: `Bearer ${name}` });

/** Bitta muvaffaqiyatli AI so'rovi: 200 yoki rad etish kodi qaytadi. */
function hit(caller) {
  const res = fakeResponse();
  let allowed = false;
  access.enforceAiQuota({ caller }, res, () => (allowed = true));
  if (!allowed) return res.code;
  access.consumeAiQuota(caller);
  res.json({});
  return 200;
}

test("mehmon: kuniga jami 5 ta (birinchi so'rov ham hisobda)", async () => {
  const first = await guest("1.1.1.1");
  assert.equal(hit(first), 200);
  const again = await who({ "x-forwarded-for": "1.1.1.1", cookie: `filolog_gid=${first.guestCookieToSet}` });
  let total = 1;
  while (hit(again) === 200) total++;
  assert.equal(total, 5);
});

test("cookie o'chirilsa ham bitta IP'dan 30 tadan oshmaydi", async () => {
  let ok = 0;
  for (let i = 0; i < 60; i++) if (hit(await guest("2.2.2.2")) === 200) ok++;
  assert.equal(ok, 30);
});

test("soxta X-Forwarded-For IP chegarasini aylanib o'tmaydi", async () => {
  let ok = 0;
  for (let i = 0; i < 60; i++) if (hit(await guest(`9.9.${i}.1, 3.3.3.3`)) === 200) ok++;
  assert.equal(ok, 30);
});

test("parallel so'rovlar limitdan oshmaydi, xato bo'lsa joy qaytadi", async () => {
  const caller = await guest("4.4.4.4");
  const open = [];
  for (let i = 0; i < 10; i++) {
    const res = fakeResponse();
    access.enforceAiQuota({ caller }, res, () => open.push(res));
  }
  assert.equal(open.length, 5);
  open.forEach((res) => res.json({})); // hisoblanmagan so'rovlar
  assert.equal(hit(caller), 200);
});

test("buzuq cookie serverni yiqitmaydi", async () => {
  await assert.doesNotReject(who({ cookie: "a=%E0%A4%A" }));
});

test("bloklangan foydalanuvchi 403 oladi", async () => {
  assert.equal(hit(await user("blocked")), 403);
  assert.equal(hit(await user("faol")), 200);
});

test("fayl yuklash: daqiqasiga 5 ta", async () => {
  const caller = await user("yuklovchi");
  let ok = 0;
  for (let i = 0; i < 9; i++) access.enforceUploadLimit({ caller }, fakeResponse(), () => ok++);
  assert.equal(ok, 5);
});

test("butun platforma: kuniga 400 tadan oshmaydi", async () => {
  for (let i = 0; i < 30; i++) {
    const caller = await user(`p${i}`);
    for (let j = 0; j < 20; j++) hit(caller);
  }
  assert.equal(access.getAdminOverview().requestsToday, 400);
});
