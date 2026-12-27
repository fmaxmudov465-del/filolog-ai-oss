import { useState } from "react";
import { ShieldCheck, AlertTriangle, Send, Check } from "lucide-react";

interface AiResponseFooterProps {
  sourceName?: string;
  sourceAuthor?: string;
  workTitle?: string;
  pageOrLink?: string;
  isVerifiedSource?: boolean;
  labLabel?: string;
  itemTitle?: string;
  onReportError?: (errorCategory: string, comment: string) => { ok: boolean; reason?: string } | void;
}

export function AiResponseFooter({
  sourceName = "O‘zbek tilining izohli lug‘ati & Ilmiy manbalar",
  sourceAuthor = "",
  workTitle = "",
  pageOrLink = "",
  isVerifiedSource = true,
  onReportError,
}: AiResponseFooterProps) {
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [errorCategory, setErrorCategory] = useState("Noto‘g‘ri talqin");
  const [comment, setComment] = useState("");
  const [reported, setReported] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (reported) return;
    setReportError(null);
    if (onReportError) {
      const outcome = onReportError(errorCategory, comment);
      if (outcome && outcome.ok === false) {
        setReportError(
          outcome.reason === "duplicate"
            ? "Bu xato bo‘yicha xabar avval yuborilgan."
            : "Iltimos, biroz kutib qayta yuboring."
        );
        return;
      }
    }
    setReported(true);
    setReportModalOpen(false);
  };

  const subtitleParts = [
    sourceAuthor,
    workTitle && workTitle !== sourceName ? workTitle : "",
    pageOrLink,
    isVerifiedSource ? "«Manbadan tekshiring» eslatmasi" : "Asosiy lug‘at va manbalardan tekshiring",
  ].filter(Boolean);

  return (
    <div className="mt-6 pt-4 border-t border-gold/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-ink-muted">
      {/* 1. Sourced Explanation Badge */}
      <div className="flex items-start gap-2.5 min-w-0">
        <ShieldCheck className={`w-4 h-4 shrink-0 mt-0.5 ${isVerifiedSource ? "text-forest" : "text-burgundy"}`} />
        <div className="min-w-0">
          <p className="font-medium text-ink break-words">
            {isVerifiedSource
              ? `Manba: ${sourceName}`
              : "AI talqini — manba bilan tasdiqlanmagan"}
          </p>
          <p className="text-[11px] text-ink-soft break-words">
            {subtitleParts.join(" · ")}
          </p>
        </div>
      </div>

      {/* 2. Report Incorrect Button ("Noto‘g‘ri") */}
      <div className="shrink-0">
        {reported ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-forest/10 text-forest font-medium">
            <Check className="w-3.5 h-3.5" />
            <span>Xabar yuborildi. Rahmat!</span>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => {
              setReportError(null);
              setReportModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] rounded-sm border border-burgundy/40 bg-ivory text-burgundy hover:bg-burgundy hover:text-ivory transition-colors cursor-pointer whitespace-nowrap"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Noto‘g‘ri</span>
          </button>
        )}
      </div>

      {/* Report Modal */}
      {reportModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/55 backdrop-blur-[2px]"
          onClick={() => setReportModalOpen(false)}
        >
          <form
            onSubmit={handleReportSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-ivory border border-burgundy/40 rounded-sm shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-gold/25 pb-3">
              <h3 className="font-serif text-xl font-semibold text-ink">
                Xato haqida xabar berish
              </h3>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="p-1 rounded-sm border border-gold/30 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1">
                Xato turi:
              </label>
              <select
                value={errorCategory}
                onChange={(e) => setErrorCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-ivory-light border border-gold/35 rounded-sm"
              >
                <option value="Noto‘g‘ri talqin">Noto‘g‘ri talqin / Ma’no xatosi</option>
                <option value="Imlo xatosi">Imlo yoki tinish belgisi xatosi</option>
                <option value="Manba xatoligi">Manba yoki darslik havolasi xatosi</option>
                <option value="Boshqa">Boshqa xatolik</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1">
                Izoh (ixtiyoriy):
              </label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Qayerida xatolik borligini qisqacha yozing..."
                className="w-full p-3 text-sm bg-ivory-light border border-gold/35 rounded-sm"
              />
            </div>

            {reportError && (
              <p className="text-xs text-burgundy bg-burgundy/8 border border-burgundy/30 rounded-sm px-3 py-2">
                {reportError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="px-4 py-2 text-xs rounded-sm border border-gold/40 cursor-pointer"
              >
                Bekor qilish
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm bg-burgundy text-ivory hover:bg-burgundy-deep cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Yuborish</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
