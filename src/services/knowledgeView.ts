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

/** Qidirilgan so'z atrofidagi parcha va (kitob bo'lsa) sahifa raqami. */
export function findExcerpt(content: string, search: string): { text: string; page?: string } | null {
  const needle = normalize(search);
  if (!needle) return null;
  // Tutuq belgisi almashtirilganda uzunlik o'zgarmaydi, o'rinlar mos qoladi
  const hay = content.toLowerCase().replace(/[\u2018\u2019\u02BB\u02BC`´]/g, "'");
  const at = hay.indexOf(needle);
  if (at < 0) return null;
  const pages = content.slice(0, at).match(/\[\d+-bet\]/g);
  const text = content
    .slice(Math.max(0, at - 80), at + needle.length + 160)
    .replace(/\s+/g, " ")
    .trim();
  return { text: `…${text}…`, page: pages?.[pages.length - 1].slice(1, -1) };
}
