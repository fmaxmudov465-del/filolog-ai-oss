import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./helpers.mjs";
import { setStorageScope, scopedKey } from "../src/services/localScope.ts";

const data = new Map();
globalThis.localStorage = {
  getItem: (k) => (data.has(k) ? data.get(k) : null),
  setItem: (k, v) => data.set(k, String(v)),
  removeItem: (k) => data.delete(k),
};

test("brauzerda har bir hisobning ma'lumoti alohida saqlanadi", () => {
  setStorageScope(null);
  assert.equal(scopedKey("arxiv"), "arxiv");
  setStorageScope("ali");
  assert.equal(scopedKey("arxiv"), "arxiv:ali");
  setStorageScope("vali");
  assert.equal(scopedKey("arxiv"), "arxiv:vali");
});

// Bu matn tekshiruvi: qoidalar emulyatorda ishga tushirilmaydi
test("firestore.rules: taqiq sukut bo'yicha, yozishda blok tekshiriladi", () => {
  const rules = fs.readFileSync(path.join(ROOT, "firestore.rules"), "utf-8");
  assert.match(rules, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
  assert.equal(rules.match(/allow (create|update): if isActive\(\)/g)?.length, 8);
});
