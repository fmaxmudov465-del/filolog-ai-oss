import test from "node:test";
import assert from "node:assert/strict";
import { filterKnowledge } from "../src/services/knowledgeView.ts";
import { pathFromRoute, routeFromPath } from "../src/hooks/useUrlRoute.ts";

const item = (id, category, title, updatedAt) => ({
  id, category, title, summary: "", content: "", published: true,
  authorUid: "a", createdAt: updatedAt, updatedAt,
});
const items = [
  item("1", "grammar", "So‘z turkumlari", "2026-01-01"),
  item("2", "literature", "G‘azal", "2026-03-01"),
];

test("bilimlar bazasi: yangi maqola yuqorida, bo'lim bo'yicha saralanadi", () => {
  assert.deepEqual(filterKnowledge(items, "all", "").map((i) => i.id), ["2", "1"]);
  assert.deepEqual(filterKnowledge(items, "grammar", "").map((i) => i.id), ["1"]);
});

test("bilimlar bazasi: tutuq belgisi turlicha yozilsa ham topiladi", () => {
  assert.deepEqual(filterKnowledge(items, "all", "so'z").map((i) => i.id), ["1"]);
  assert.deepEqual(filterKnowledge(items, "all", "gʻazal").map((i) => i.id), ["2"]);
});

test("bilimlar bazasi: o'z manzili bor", () => {
  assert.equal(pathFromRoute("knowledge"), "/knowledge");
  assert.equal(routeFromPath("/knowledge"), "knowledge");
});
