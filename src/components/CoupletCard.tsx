import { useEffect, useState } from "react";
import { PenLine, Check, X, ArrowRight } from "lucide-react";
import { CopyButton, FavoriteButton } from "./Ornament";
import { formatCoupletCopyText } from "../services/filologApi";

interface CoupletCardProps {
  lines: string;
  author: string;
  source: string;
  genre?: string;
  contextNote?: string;
  sourceNote?: string;
  note?: string;
  saved: boolean;
  onToggleSave: () => void;
  onSaveNote?: (note: string) => void;
  onCopied?: () => void;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}

export function CoupletCard({
  lines,
  author,
  source,
  genre,
  contextNote,
  sourceNote,
  note = "",
  saved,
  onToggleSave,
  onSaveNote,
  onCopied,
  actionLabel,
  onAction,
  compact = false,
}: CoupletCardProps) {
  const [editingNote, setEditingNote] = useState(false);
  const [draftNote, setDraftNote] = useState(note);

  useEffect(() => {
    setDraftNote(note);
  }, [note]);

  const copyText = formatCoupletCopyText({
    lines,
    author,
    source,
    genre,
    note: saved && note ? note : undefined,
  });

  const handleSaveNote = () => {
    onSaveNote?.(draftNote);
    setEditingNote(false);
  };

  return (
    <article
      className={`bg-ivory-light border border-gold/30 rounded-sm hover:border-gold transition-colors flex flex-col justify-between gap-4 ${
        compact ? "p-4 sm:p-5" : "p-5 sm:p-6"
      }`}
    >
      <div className="space-y-3">
        {/* Unboxed scholarly metadata line */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-ink-soft leading-snug">
            <span className="font-medium text-burgundy">{author}</span>
            {source ? (
              <>
                <span aria-hidden="true"> · </span>
                <span>«{source}»</span>
              </>
            ) : null}
            {genre ? (
              <>
                <span aria-hidden="true"> · </span>
                <span>{genre}</span>
              </>
            ) : null}
          </p>
        </div>

        {/* Couplet lines framed by delicate horizontal hairlines */}
        <blockquote className="py-3 border-t border-b border-gold/25">
          <p
            className={`font-serif italic text-ink whitespace-pre-line leading-relaxed ${
              compact ? "text-lg sm:text-xl" : "text-xl sm:text-2xl"
            }`}
          >
            {lines}
          </p>
        </blockquote>

        {contextNote && (
          <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
            {contextNote}
          </p>
        )}

        {sourceNote && (
          <p className="text-[11px] text-ink-soft leading-relaxed">
            {sourceNote}
          </p>
        )}

        {/* Saved personal note display or inline editor */}
        {saved && onSaveNote && (
          <div className="pt-1">
            {editingNote ? (
              <div className="space-y-2 p-3 bg-parchment/45 border border-gold/30 rounded-sm">
                <label className="block text-[11px] font-medium text-burgundy">
                  Shaxsiy izoh yoki ilmiy sharh (maksimal 1000 belgi)
                </label>
                <textarea
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  rows={2}
                  maxLength={1000}
                  placeholder="Masalan: Darsda badiiy san’atlarni tushuntirish uchun qulay namuna..."
                  className="w-full p-2.5 text-xs bg-ivory border border-gold/35 rounded-sm text-ink placeholder:text-ink-soft focus:border-forest focus:outline-none leading-relaxed resize-y"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDraftNote(note);
                      setEditingNote(false);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[32px] text-xs rounded-sm border border-gold/35 text-ink-muted hover:bg-ivory cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Bekor</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveNote}
                    className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[32px] text-xs font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Saqlash</span>
                  </button>
                </div>
              </div>
            ) : note ? (
              <div className="p-3 bg-parchment/45 border border-gold/25 rounded-sm flex items-start justify-between gap-3">
                <div className="text-xs text-ink leading-relaxed min-w-0">
                  <span className="font-medium text-forest">Shaxsiy izoh: </span>
                  <span className="whitespace-pre-line">{note}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingNote(true)}
                  className="p-1.5 text-ink-muted hover:text-forest cursor-pointer shrink-0"
                  aria-label="Izohni tahrirlash"
                >
                  <PenLine className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* Action footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gold/20">
        <div className="flex flex-wrap items-center gap-2">
          {saved && onSaveNote && !editingNote && (
            <button
              type="button"
              onClick={() => setEditingNote(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] text-xs font-medium text-ink-muted hover:text-forest border border-gold/30 rounded-sm bg-ivory hover:bg-parchment transition-colors cursor-pointer whitespace-nowrap"
            >
              <PenLine className="w-3.5 h-3.5 text-gold-deep" />
              <span>{note ? "Izohni tahrirlash" : "Izoh qo‘shish"}</span>
            </button>
          )}
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex items-center gap-1 text-xs font-medium text-forest hover:underline cursor-pointer min-h-[36px] px-1 whitespace-nowrap"
            >
              <span>{actionLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <CopyButton
            text={copyText}
            label="Nusxa"
            onCopied={onCopied}
          />
          <FavoriteButton
            active={saved}
            labelAdd="To‘plamga"
            labelRemove="To‘plamda"
            onClick={onToggleSave}
          />
        </div>
      </div>
    </article>
  );
}
