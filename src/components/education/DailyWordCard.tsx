import { useState } from "react";
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  HelpCircle,
  RefreshCw,
} from "lucide-react";
import type { DailyWordEntry } from "../../types/filolog";
import { DAILY_WORDS, getLevelBadgeLabel } from "../../data/educationContent";
import { OrnamentalDivider } from "../Ornament";

interface DailyWordCardProps {
  word: DailyWordEntry;
  isWordFav: (wordText: string) => boolean;
  onToggleFavorite: (word: DailyWordEntry) => void;
  onMarkLearned: (word: DailyWordEntry) => void;
  learnedKeys: Set<string>;
  onExploreInLexicon: (word: string) => void;
}

export function DailyWordCard({
  word,
  isWordFav,
  onToggleFavorite,
  onMarkLearned,
  learnedKeys,
  onExploreInLexicon,
}: DailyWordCardProps) {
  const [altIndex, setAltIndex] = useState<number | null>(null);

  const activeWord = altIndex === null ? word : DAILY_WORDS[altIndex];
  const isTodayWord = altIndex === null;
  const activeIsFavorite = isWordFav(activeWord.word);
  const activeIsLearned = learnedKeys.has(activeWord.key);

  const handleNextWord = () => {
    const currentIdx =
      altIndex === null
        ? DAILY_WORDS.findIndex((w) => w.key === word.key)
        : altIndex;
    const nextIdx = (currentIdx + 1) % DAILY_WORDS.length;
    setAltIndex(nextIdx);
  };

  const handleBackToToday = () => {
    setAltIndex(null);
  };

  return (
    <article className="academic-card h-full overflow-hidden bg-ivory-light border border-gold/40 rounded-sm flex flex-col">
      <span className="block w-full h-[3px] bg-gold shrink-0" aria-hidden="true" />
      <div className="flex-1 p-6 sm:p-7 flex flex-col justify-between gap-5">
        <div>
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <p className="text-xs font-medium text-gold-text tracking-wide">
                {isTodayWord ? "Bugungi so‘z" : "So‘z kashfiyoti"} ·{" "}
                {activeWord.partOfSpeech}
              </p>
              <p className="text-[11px] text-ink-soft mt-0.5">
                {activeWord.layer} · {getLevelBadgeLabel(activeWord.level)}
              </p>
            </div>
            <button
              type="button"
              onClick={handleNextWord}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-sm border border-gold/40 bg-ivory text-ink-muted hover:text-ink hover:bg-parchment/70 transition-colors cursor-pointer shrink-0"
              title="Boshqa so‘zni ko‘rish"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Boshqa so‘z</span>
            </button>
          </div>

          <h3 className="font-serif text-4xl sm:text-5xl font-semibold text-ink tracking-tight">
            {activeWord.word}
          </h3>

          <OrnamentalDivider className="my-4 justify-start" />

          <p className="text-sm sm:text-[0.95rem] text-ink leading-relaxed">
            {activeWord.meaning}
          </p>

          {/* Verified vs tentative origin note */}
          <div className="mt-4 p-3 rounded-sm bg-parchment/55 border border-gold/25 flex items-start gap-2.5">
            {activeWord.originVerified ? (
              <CheckCircle2 className="w-4 h-4 text-emerald shrink-0 mt-0.5" />
            ) : (
              <HelpCircle className="w-4 h-4 text-gold-text shrink-0 mt-0.5" />
            )}
            <div className="text-xs text-ink-muted leading-relaxed">
              <strong className="text-ink font-medium">
                {activeWord.originVerified
                  ? "Kelib chiqishi (umumtan olingan ma’lumot): "
                  : "Kelib chiqishi (aniqlashtirish talab etiladi): "}
              </strong>
              {activeWord.originNote}
            </div>
          </div>

          {/* Synonyms */}
          {activeWord.synonyms.length > 0 && (
            <p className="mt-4 text-xs text-ink-muted">
              <strong className="text-ink font-medium">Ma’nodoshlari:</strong>{" "}
              {activeWord.synonyms.join(", ")}
            </p>
          )}

          {/* Literary / educational example */}
          <blockquote className="mt-4 pl-3.5 border-l-2 border-gold/60">
            <p className="font-serif italic text-base sm:text-lg text-ink leading-snug">
              “{activeWord.example}”
            </p>
            <footer className="text-[11px] text-ink-soft mt-1">
              — {activeWord.exampleNote}
            </footer>
          </blockquote>
        </div>

        <div className="pt-4 border-t border-gold/25 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onToggleFavorite(activeWord)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
              activeIsFavorite
                ? "bg-gold/15 border-gold text-gold-text"
                : "border-gold/45 bg-ivory text-ink hover:bg-parchment/70"
            }`}
          >
            {activeIsFavorite ? (
              <BookmarkCheck className="w-3.5 h-3.5" />
            ) : (
              <Bookmark className="w-3.5 h-3.5" />
            )}
            <span>{activeIsFavorite ? "Sevimlilarda" : "So‘zni saqlash"}</span>
          </button>

          <button
            type="button"
            onClick={() => onMarkLearned(activeWord)}
            disabled={activeIsLearned}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-sm border transition-colors whitespace-nowrap ${
              activeIsLearned
                ? "border-emerald/35 bg-emerald/10 text-emerald cursor-default"
                : "border-emerald/40 bg-ivory text-emerald hover:bg-emerald hover:text-ivory cursor-pointer"
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>
              {activeIsLearned ? "Jurnalga qo‘shilgan" : "O‘rgandim"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onExploreInLexicon(activeWord.word)}
            className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-gold-text hover:text-ink transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Lug‘aviy tahlil</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          {!isTodayWord && (
            <button
              type="button"
              onClick={handleBackToToday}
              className="w-full text-left text-[11px] text-ink-soft hover:text-forest transition-colors cursor-pointer"
            >
              ← Bugungi so‘zga qaytish ({word.word})
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
