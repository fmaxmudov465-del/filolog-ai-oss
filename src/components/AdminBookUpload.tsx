import { useState } from "react";
import { Upload, Trash2 } from "lucide-react";
import type { KnowledgeBaseDoc } from "../types/filolog";
import {
  adminDeleteKnowledgeDoc,
  adminFindBookParts,
  adminSaveKnowledgeDoc,
} from "../services/firestoreService";
import { MAX_PARTS, pageRange, splitBook, type BookPart } from "../services/bookChunks";
import { readPdfPages } from "../services/pdfBook";

interface Props {
  adminUid: string;
  onAdded: (doc: KnowledgeBaseDoc) => void;
  onRemoved: (ids: string[]) => void;
  onNotify: (type: "success" | "error" | "info", text: string) => void;
}

const inputClass = "w-full px-3 py-2 text-sm bg-ivory border border-gold/35 rounded-sm text-ink";

export function AdminBookUpload({ adminUid, onAdded, onRemoved, onNotify }: Props) {
  const [name, setName] = useState("");
  const [parts, setParts] = useState<BookPart[]>([]);
  const [allowed, setAllowed] = useState(false);
  const [busy, setBusy] = useState("");

  const handleFile = async (file: File) => {
    setParts([]);
    setBusy("PDF o‘qilmoqda…");
    try {
      const pages = await readPdfPages(file, (done, total) => setBusy(`O‘qilmoqda: ${done}/${total}-bet`));
      const found = splitBook(pages);
      if (pages.join("").length < 200) {
        onNotify("error", "Bu PDF’da matn yo‘q (skanerlangan rasm). Matnli PDF kerak.");
      } else if (found.length > MAX_PARTS) {
        onNotify("error", "Kitob juda katta. Uni bo‘limlarga bo‘lib yuklang.");
      } else {
        setParts(found);
        setName(file.name.replace(/\.pdf$/i, "").slice(0, 100));
      }
    } catch {
      onNotify("error", "PDF faylni o‘qib bo‘lmadi.");
    } finally {
      setBusy("");
    }
  };

  const handleSave = async () => {
    const book = name.trim().slice(0, 100);
    let saved = 0;
    try {
      setBusy("Tekshirilmoqda…");
      if ((await adminFindBookParts(book)).length > 0) {
        onNotify("error", "Shu nomli kitob bor. Avval uni o‘chiring yoki boshqa nom bering.");
        return;
      }
      for (const part of parts) {
        setBusy(`Saqlanmoqda: ${saved + 1}/${parts.length}-qism`);
        const doc = await adminSaveKnowledgeDoc(adminUid, {
          title: `${book} — ${pageRange(part)}`,
          category: "reference",
          summary: part.text.replace(/\[\d+-bet\]/g, "").replace(/\s+/g, " ").trim().slice(0, 300),
          content: part.text,
          layer: book,
          example: "",
          sourceNote: `${book}, ${pageRange(part)}`,
          published: true,
        });
        onAdded(doc);
        saved++;
      }
      setParts([]);
      setAllowed(false);
      onNotify("success", `«${book}» saqlandi: ${saved} ta qism.`);
    } catch {
      onNotify("error", `Saqlash to‘xtadi: ${saved}/${parts.length} qism. Kitobni o‘chirib, qayta yuklang.`);
    } finally {
      setBusy("");
    }
  };

  const handleRemove = async () => {
    const book = name.trim().slice(0, 100);
    setBusy("Qidirilmoqda…");
    try {
      const ids = await adminFindBookParts(book);
      if (ids.length === 0) {
        onNotify("info", "Bu nomdagi kitob topilmadi.");
      } else if (window.confirm(`«${book}» kitobining ${ids.length} ta qismi butunlay o‘chirilsinmi?`)) {
        for (const id of ids) await adminDeleteKnowledgeDoc(id);
        onRemoved(ids);
        onNotify("success", "Kitob o‘chirildi.");
      }
    } catch {
      onNotify("error", "Kitobni o‘chirishda xatolik yuz berdi.");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="p-4 bg-ivory-light border border-gold/30 rounded-sm space-y-3">
      <h3 className="font-serif text-xl font-semibold text-ink">PDF kitob yuklash</h3>
      <label className="inline-flex items-center gap-2 px-4 py-2 text-sm rounded-sm border border-gold/40 bg-ivory cursor-pointer">
        <Upload className="w-4 h-4" />
        <span>PDF tanlash</span>
        <input
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          disabled={Boolean(busy)}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void handleFile(file);
          }}
        />
      </label>
      <input
        type="text"
        value={name}
        maxLength={100}
        onChange={(e) => setName(e.target.value)}
        placeholder="Kitob nomi (muallif bilan)"
        aria-label="Kitob nomi"
        className={inputClass}
      />
      {busy && <p className="text-sm text-ink-muted" role="status">{busy}</p>}
      {parts.length > 0 && (
        <>
          <p className="text-sm text-ink-muted">
            {parts.length} ta qism, {parts[0].fromPage}–{parts[parts.length - 1].toPage}-betlar. Matn boshi
            to‘g‘ri o‘qilganini tekshiring:
          </p>
          <p className="max-h-32 overflow-auto whitespace-pre-wrap text-xs text-ink-soft border border-gold/25 p-2">
            {parts[0].text.slice(0, 600)}
          </p>
          <label className="flex items-start gap-2 text-sm text-ink">
            <input type="checkbox" checked={allowed} onChange={(e) => setAllowed(e.target.checked)} />
            <span>Bu kitobni hammaga ochiq joylashga ruxsatim bor.</span>
          </label>
          <button
            type="button"
            onClick={handleSave}
            disabled={!allowed || !name.trim() || Boolean(busy)}
            className="px-4 py-2 text-sm font-medium rounded-sm bg-forest text-ivory disabled:opacity-50 cursor-pointer"
          >
            Bazaga saqlash
          </button>
        </>
      )}
      {name.trim() && !busy && (
        <button
          type="button"
          onClick={handleRemove}
          className="flex items-center gap-1.5 text-xs text-burgundy cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Shu nomdagi kitobni o‘chirish</span>
        </button>
      )}
    </div>
  );
}
