/** Kitob sahifalarini bilimlar bazasiga sig'adigan qismlarga bo'ladi (sof funksiya). */
export const PART_SIZE = 9000;
export const MAX_PARTS = 80;

export interface BookPart {
  fromPage: number;
  toPage: number;
  text: string;
}

export function splitBook(pages: string[], size = PART_SIZE): BookPart[] {
  const parts: BookPart[] = [];
  let current: BookPart | null = null;

  pages.forEach((raw, index) => {
    const page = index + 1;
    const text = raw.trim();
    if (!text) return;
    // Juda uzun sahifa bo'lak-bo'lak qo'shiladi, matn yo'qolmaydi
    for (let start = 0; start < text.length; start += size - 20) {
      const block = `[${page}-bet]\n${text.slice(start, start + size - 20)}`;
      if (current && current.text.length + block.length + 2 <= size) {
        current.text += `\n\n${block}`;
        current.toPage = page;
      } else {
        current = { fromPage: page, toPage: page, text: block };
        parts.push(current);
      }
    }
  });
  return parts;
}

export const pageRange = (part: BookPart) =>
  part.fromPage === part.toPage ? `${part.fromPage}-bet` : `${part.fromPage}–${part.toPage}-betlar`;
