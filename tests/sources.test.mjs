import { test } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.mjs";
import { selectArticles } from "../server/services/knowledge.ts";

const article = (id, title, summary = "") => ({ id, title, summary, content: "", updatedAt: "1" });

test("savolga mos maqola qo'shimchali so'z bo'yicha ham topiladi", () => {
  const items = [article("1", "Metafora va uning turlari"), article("2", "Aruz vazni")];
  assert.deepEqual(selectArticles("Metaforaning ma’nosi nima?", items).map((a) => a.id), ["1"]);
  assert.deepEqual(selectArticles("O‘zbek adabiyoti haqida ayting", items), []);
});

test("ustoz javobiga berilgan maqolalar ro'yxati qo'shiladi", async () => {
  const call = await startApp();
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init) =>
    String(url).includes(":runQuery")
      ? {
          ok: true,
          status: 200,
          json: async () => [
            { document: { name: "x/knowledge_base/kb1", fields: { title: { stringValue: "Metafora" } } } },
          ],
        }
      : original(url, init);
  const res = await call("post", "/api/filolog/ustoz", { body: { question: "Metafora nima?" } });
  assert.equal(res.code, 200);
  assert.deepEqual(res.body.result.knowledgeSources, [{ id: "kb1", title: "Metafora" }]);
});
