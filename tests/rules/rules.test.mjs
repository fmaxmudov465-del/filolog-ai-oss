// firestore.rules emulyatorda tekshiriladi. Haqiqiy bazaga ulanmaydi.
import fs from "node:fs";
import { after, before, beforeEach, test } from "node:test";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import {
  collection, deleteDoc, doc, getDoc, getDocs, query,
  serverTimestamp, setDoc, updateDoc, where,
} from "firebase/firestore";

let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-filolog",
    firestore: { rules: fs.readFileSync(new URL("../../firestore.rules", import.meta.url), "utf-8") },
  });
});
after(async () => env?.cleanup());

const now = () => ({ createdAt: serverTimestamp(), updatedAt: serverTimestamp() });

const profile = (uid, extra = {}) => ({
  uid, email: `${uid}@example.com`, displayName: uid, role: "user", isDisabled: false, ...now(), ...extra,
});

// Har bir shaxsiy to'plam uchun to'g'ri yozuv namunasi
const samples = {
  favorites: (userId) => ({
    userId, kind: "word", itemKey: "k1", title: "So'z", content: "Izoh", ...now(),
  }),
  analysis_history: (userId) => ({
    userId, lab: "linguist", labLabel: "Tilshunos", mode: "tahlil", title: "Sarlavha",
    inputPreview: "matn", copyText: "natija", isFavorite: false, ...now(),
  }),
  saved_documents: (userId) => ({
    userId, title: "Qayd", category: "note", body: "Matn", ...now(),
  }),
  learning_journal: (userId) => ({
    userId, kind: "word", itemKey: "k1", title: "So'z", detail: "Izoh", level: "orta", ...now(),
  }),
};

const as = (uid, token = {}) =>
  env.authenticatedContext(uid, { email: `${uid}@example.com`, email_verified: true, ...token }).firestore();
const guest = () => env.unauthenticatedContext().firestore();
const seed = (path, data) =>
  env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), path), data));

beforeEach(async () => {
  await env.clearFirestore();
  await seed("users/ali", profile("ali"));
  await seed("users/vali", profile("vali"));
  await seed("users/blok", profile("blok", { isDisabled: true }));
  await seed("users/boss", profile("boss", { role: "admin" }));
});

for (const [name, sample] of Object.entries(samples)) {
  test(`${name}: tasdiqlangan foydalanuvchi o'zinikini yozadi va o'qiydi`, async () => {
    const db = as("ali");
    await assertSucceeds(setDoc(doc(db, `${name}/a1`), sample("ali")));
    await assertSucceeds(getDoc(doc(db, `${name}/a1`)));
    await assertSucceeds(getDocs(query(collection(db, name), where("userId", "==", "ali"))));
  });

  test(`${name}: mehmon, tasdiqlanmagan va bloklangan hisob yozolmaydi`, async () => {
    await assertFails(setDoc(doc(guest(), `${name}/g1`), sample("ali")));
    await assertFails(setDoc(doc(as("ali", { email_verified: false }), `${name}/u1`), sample("ali")));
    await assertFails(setDoc(doc(as("blok"), `${name}/b1`), sample("blok")));
  });

  test(`${name}: begona odam o'qiy, o'zgartira va o'chira olmaydi`, async () => {
    await seed(`${name}/a1`, sample("ali"));
    const db = as("vali");
    await assertFails(getDoc(doc(db, `${name}/a1`)));
    await assertFails(updateDoc(doc(db, `${name}/a1`), { title: "Boshqa", updatedAt: serverTimestamp() }));
    await assertFails(deleteDoc(doc(db, `${name}/a1`)));
    await assertFails(getDocs(collection(db, name)));
  });

  test(`${name}: boshqa nomidan yozish va ortiqcha maydon rad etiladi`, async () => {
    await assertFails(setDoc(doc(as("vali"), `${name}/x1`), sample("ali")));
    await assertFails(setDoc(doc(as("ali"), `${name}/x2`), { ...sample("ali"), ortiqcha: true }));
  });
}

test("users: o'zini admin qila olmaydi va blokdan chiqara olmaydi", async () => {
  await assertFails(updateDoc(doc(as("ali"), "users/ali"), { role: "admin", updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(as("blok"), "users/blok"), { isDisabled: false, updatedAt: serverTimestamp() }));
  await assertFails(setDoc(doc(as("yangi"), "users/yangi"), profile("yangi", { role: "admin" })));
  await assertSucceeds(setDoc(doc(as("yangi"), "users/yangi"), profile("yangi")));
});

test("users: bloklangan hisob o'z profilini tahrirlay olmaydi", async () => {
  const change = { displayName: "Yangi ism", bio: "Matn", updatedAt: serverTimestamp() };
  await assertSucceeds(updateDoc(doc(as("ali"), "users/ali"), change));
  await assertFails(updateDoc(doc(as("blok"), "users/blok"), change));
  await assertSucceeds(getDoc(doc(as("blok"), "users/blok")));
});

test("users: begona profil yopiq, admin esa bloklay oladi", async () => {
  await assertFails(getDoc(doc(as("vali"), "users/ali")));
  await assertFails(getDocs(collection(as("vali"), "users")));
  await assertSucceeds(updateDoc(doc(as("boss"), "users/ali"), { isDisabled: true, updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(as("boss"), "users/vali"), { displayName: "Boshqa", updatedAt: serverTimestamp() }));
  await assertFails(setDoc(doc(as("ali"), "favorites/keyin"), samples.favorites("ali")));
});

test("users: bloklangan admin huquqini yo'qotadi", async () => {
  await seed("users/boss", profile("boss", { role: "admin", isDisabled: true }));
  await assertFails(getDocs(collection(as("boss"), "users")));
});

test("guest_usage: brauzerdan hech kim yozolmaydi", async () => {
  for (const db of [guest(), as("ali"), as("boss")]) {
    await assertFails(setDoc(doc(db, "guest_usage/g1"), { count: 0 }));
  }
});

test("platform_settings: limitni hamma o'qiydi, faqat admin o'zgartiradi", async () => {
  const settings = {
    guestDailyLimit: 5, registeredDailyLimit: 50, rateLimitPerMinute: 10,
    maintenanceMode: false, updatedBy: "boss", updatedAt: serverTimestamp(),
  };
  await assertSucceeds(setDoc(doc(as("boss"), "platform_settings/public_quotas"), settings));
  await assertSucceeds(getDoc(doc(guest(), "platform_settings/public_quotas")));
  await assertFails(setDoc(doc(as("ali"), "platform_settings/public_quotas"), { ...settings, updatedBy: "ali" }));
});

test("knowledge_base: mehmon faqat nashr qilingan maqolani o'qiydi", async () => {
  await seed("knowledge_base/ochiq", { published: true });
  await seed("knowledge_base/yopiq", { published: false });
  await assertSucceeds(getDoc(doc(guest(), "knowledge_base/ochiq")));
  await assertFails(getDoc(doc(guest(), "knowledge_base/yopiq")));
});

test("noma'lum to'plam (server_runtime) yopiq", async () => {
  await assertFails(getDoc(doc(as("boss"), "server_runtime/secret")));
  await assertFails(setDoc(doc(as("boss"), "server_runtime/secret"), { a: 1 }));
});
