import { test } from "node:test";
import assert from "node:assert/strict";
import { pageRange, splitBook } from "../src/services/bookChunks.ts";
import { findExcerpt } from "../src/services/knowledgeView.ts";
import { selectArticles } from "../server/services/knowledge.ts";

test("kitob qismlarga bo'linadi, sahifa raqami saqlanadi", () => {
  const parts = splitBook(["a".repeat(60), "", "b".repeat(60), "c".repeat(250)], 100);
  assert.ok(parts.every((p) => p.text.length <= 100));
  assert.equal(parts[0].fromPage, 1);
  assert.equal(pageRange(parts[1]), "3-bet");
  assert.equal(parts.map((p) => p.text).join("").split("c").length - 1, 250);
});

test("qidiruv parchani va sahifani ko'rsatadi", () => {
  const found = findExcerpt("[7-bet]\nkirish\n\n[8-bet]\nG‘azal janri haqida", "g'azal");
  assert.equal(found.page, "8-bet");
  assert.match(found.text, /G‘azal/);
  assert.equal(findExcerpt("matn", ""), null);
});

test("sarlavhada yo'q mavzu kitob matnidan topiladi", () => {
  const item = { id: "1", title: "Darslik — 1–5-betlar", summary: "", updatedAt: "1",
    content: "x ".repeat(3000) + "Metafora ko‘chimning bir turi." };
  const [match] = selectArticles("Metafora nima?", [item]);
  assert.match(match.content, /Metafora/);
});
