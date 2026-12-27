import { useRef, useState } from "react";
import {
  Upload,
  FileText,
  Trash2,
  CheckCircle2,
  Loader2,
  ChevronDown,
  ChevronUp,
  BookOpen,
  AlertTriangle,
} from "lucide-react";
import type { TextbookSource } from "../../types/syntax";
import { uploadAndExtractTextbook } from "../../services/syntaxApi";

interface TextbookUploadPanelProps {
  sources: TextbookSource[];
  activeSourceId: string;
  onSelectSource: (id: string) => void;
  onAddSource: (source: TextbookSource) => Promise<void>;
  onDeleteSource: (id: string) => Promise<void>;
  onNotify: (type: "success" | "error" | "info", text: string) => void;
}

export function TextbookUploadPanel({
  sources,
  activeSourceId,
  onSelectSource,
  onAddSource,
  onDeleteSource,
  onNotify,
}: TextbookUploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(sources[0]?.id || null);

  const handleFile = async (file: File | undefined | null) => {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      onNotify("error", "Fayl hajmi 15 MB dan oshmasligi kerak.");
      return;
    }
    setWarning(null);
    setUploading(true);
    try {
      const { source, warning: extractWarning, usedOcr } =
        await uploadAndExtractTextbook(file);
      if (extractWarning) setWarning(extractWarning);
      if (source.chunks.length === 0) {
        onNotify(
          "info",
          extractWarning || "Fayldan indekslash uchun yetarli matn topilmadi."
        );
        return;
      }
      await onAddSource(source);
      onSelectSource(source.id);
      setExpandedId(source.id);
      onNotify(
        "success",
        usedOcr
          ? `«${source.shortTitle}» rasmdan o‘qilib, ${source.chunks.length} ta bo‘lim indekslashtirildi.`
          : `«${source.shortTitle}» yuklandi va ${source.chunks.length} ta sahifa/bo‘lim indekslashtirildi.`
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Manbani yuklashda xatolik yuz berdi.";
      onNotify("error", msg);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-6">
      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFile(e.dataTransfer.files?.[0]);
        }}
        className={`rounded-sm border-2 border-dashed p-7 sm:p-9 text-center transition-colors ${
          dragging
            ? "border-forest bg-forest/[0.06]"
            : "border-gold/50 bg-ivory-light hover:border-forest/50"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,.png,.jpg,.jpeg,.webp"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />

        <div className="w-12 h-12 rounded-sm bg-forest text-ivory border border-gold/40 inline-flex items-center justify-center mb-4">
          {uploading ? (
            <Loader2 className="w-6 h-6 animate-spin text-gold-light" />
          ) : (
            <Upload className="w-6 h-6 text-gold-light" />
          )}
        </div>

        <h3 className="font-serif text-2xl font-semibold text-ink">
          Darslik yoki o‘quv manbasini yuklash
        </h3>
        <p className="mt-2 text-sm text-ink-muted max-w-xl mx-auto leading-relaxed">
          <strong>PDF</strong>, <strong>DOCX</strong> va{" "}
          <strong>rasm (PNG, JPG, WEBP)</strong> formatlarini yuklang (maksimal
          15 MB). Matn sahifa va mavzular bo‘yicha avtomatik indekslashtirilib,
          keyingi barcha tahlillarda manba va sahifasi ko‘rsatiladi.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2 px-6 py-2.5 min-h-[42px] text-sm font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft disabled:opacity-60 transition-colors cursor-pointer"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Indekslashtirilmoqda…</span>
              </>
            ) : (
              <>
                <FileText className="w-4 h-4" />
                <span>Fayl tanlash</span>
              </>
            )}
          </button>
        </div>

        <p className="mt-3 text-[11px] text-ink-soft">
          Yuklangan PDF va DOCX fayllarni o‘qish AI kunlik limitini sarflamaydi.
          Faqat rasm (OCR) o‘qilganda 1 ta so‘rov ishlatiladi.
        </p>
      </div>

      {warning && (
        <div className="p-4 rounded-sm border border-gold-deep/40 bg-gold/10 text-sm text-ink flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-gold-text mt-0.5 shrink-0" />
          <p>{warning}</p>
        </div>
      )}

      {/* Available Sources List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h4 className="font-serif text-2xl font-semibold text-ink">
            Indekslangan manbalar ({sources.length})
          </h4>
          <span className="text-xs text-ink-soft">
            Faol manbani tanlang — tahlil birinchi navbatda unga tayanadi
          </span>
        </div>

        {sources.map((src) => {
          const isActive = src.id === activeSourceId;
          const isExpanded = expandedId === src.id;
          return (
            <div
              key={src.id}
              className={`rounded-sm border overflow-hidden transition-colors ${
                isActive
                  ? "border-forest/55 bg-ivory-light shadow-sm"
                  : "border-gold/30 bg-ivory-light/80"
              }`}
            >
              <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-forest">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>
                        {src.isBuiltIn ? "Asosiy darslik" : src.fileType.toUpperCase()}
                      </span>
                    </span>
                    <span className="text-xs text-ink-soft">
                      · {src.chunks.length} ta indekslangan bo‘lim
                    </span>
                    {src.totalPages > 0 && (
                      <span className="text-xs text-ink-soft">
                        · {src.totalPages} bet/bo‘lim
                      </span>
                    )}
                  </div>
                  <h5 className="font-serif text-xl font-semibold text-ink">
                    {src.title}
                  </h5>
                  {src.authors && (
                    <p className="text-xs text-ink-muted leading-relaxed">
                      {src.authors} — {src.publisher}
                    </p>
                  )}
                  {src.isbn && (
                    <p className="text-[11px] text-ink-soft">
                      ISBN: {src.isbn}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectSource(src.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? "bg-forest text-ivory border-forest"
                        : "border-forest/40 bg-ivory text-forest hover:bg-forest/10"
                    }`}
                  >
                    {isActive && <CheckCircle2 className="w-3.5 h-3.5" />}
                    <span>{isActive ? "Faol manba" : "Tanlash"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : src.id)}
                    className="inline-flex items-center gap-1 px-3 py-2 min-h-[38px] text-xs font-medium rounded-sm border border-gold/35 text-ink-muted hover:bg-parchment transition-colors cursor-pointer"
                  >
                    <span>Mundarija</span>
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {!src.isBuiltIn && (
                    <button
                      type="button"
                      onClick={() => onDeleteSource(src.id)}
                      className="inline-flex items-center justify-center w-9 h-9 rounded-sm border border-burgundy/30 text-burgundy hover:bg-burgundy/10 transition-colors cursor-pointer"
                      aria-label="Manbani o‘chirish"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {isExpanded && (
                <div className="border-t border-gold/20 bg-ivory/60 px-4 sm:px-5 py-4 max-h-80 overflow-y-auto space-y-2.5">
                  {src.chunks.slice(0, 24).map((chunk) => (
                    <div
                      key={chunk.id}
                      className="p-3 rounded-sm border border-gold/20 bg-ivory-light"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-semibold text-forest">
                          {chunk.lesson} · {chunk.title}
                        </span>
                        <span className="text-[11px] font-medium text-gold-text tabular-nums">
                          {chunk.pageLabel}
                        </span>
                      </div>
                      <p className="text-xs text-ink-muted line-clamp-3 leading-relaxed">
                        {chunk.content}
                      </p>
                    </div>
                  ))}
                  {src.chunks.length > 24 && (
                    <p className="text-xs text-ink-soft italic text-center pt-1">
                      Yana {src.chunks.length - 24} ta bo‘lim indekslangan va
                      savol-tahlil vaqtida avtomatik qidiriladi.
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
