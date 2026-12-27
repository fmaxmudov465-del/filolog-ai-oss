/** Bilimlar bazasi ro'yxatini saralash va qidirish (tarmoqsiz, sof funksiya). */
import type { KnowledgeBaseDoc } from "../types/filolog";

export type KnowledgeFilter = KnowledgeBaseDoc["category"] | "all";

// O'zbek lotin yozuvidagi turli tutuq belgilari qidiruvda bir xil hisoblanadi
const normalize = (text: string) =>
  text.toLowerCase().replace(/[\u2018\u2019\u02BB\u02BC`´]/g, "'").trim();

export function filterKnowledge(
  items: KnowledgeBaseDoc[],
  category: KnowledgeFilter,
  search: string
): KnowledgeBaseDoc[] {
  const needle = normalize(search);
  return items
    .filter((item) => category === "all" || item.category === category)
    .filter(
      (item) =>
        !needle ||
        normalize(`${item.title} ${item.summary} ${item.content}`).includes(needle)
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
