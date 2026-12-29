/** PDF matnini admin brauzerining o'zida ajratadi: fayl serverga yuborilmaydi. */
// @ts-ignore Vite worker faylining manzilini beradi
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";

export async function readPdfPages(
  file: File,
  onProgress: (done: number, total: number) => void
): Promise<string[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const doc = await task.promise;
    const pages: string[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const content = await (await doc.getPage(n)).getTextContent();
      const text = content.items
        .map((item) => ("str" in item ? item.str + (item.hasEOL ? "\n" : "") : ""))
        .join("")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
      pages.push(text);
      onProgress(n, doc.numPages);
    }
    return pages;
  } finally {
    await task.destroy();
  }
}
