import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Search,
  XCircle,
} from "lucide-react";
import type { DetectiveCase, LabId } from "../../types/filolog";
import {
  DETECTIVE_CASES,
  getLevelBadgeLabel,
} from "../../data/educationContent";

interface LiteraryDetectiveProps {
  solvedCaseIds: Set<string>;
  onCompleteCase: (item: DetectiveCase, isCorrect: boolean, cluesUsed: number) => void;
  onOpenFollowUpLab: (lab: LabId, text: string, mode?: string) => void;
}

const KIND_LABELS: Record<DetectiveCase["kind"], string> = {
  shaxs: "Adib / shaxs",
  asar: "Badiiy asar",
  qahramon: "Qahramon",
};

export function LiteraryDetective({
  solvedCaseIds,
  onCompleteCase,
  onOpenFollowUpLab,
}: LiteraryDetectiveProps) {
  const [caseIndex, setCaseIndex] = useState(0);
  const [revealedClues, setRevealedClues] = useState(1);
  const [selected, setSelected] = useState<number | null>(null);

  const activeCase = DETECTIVE_CASES[caseIndex];
  const answered = selected !== null;
  const isCorrect = answered && selected === activeCase.correctIndex;

  const switchCase = (idx: number) => {
    setCaseIndex(idx);
    setRevealedClues(1);
    setSelected(null);
  };

  const handleRevealNext = () => {
    if (revealedClues < activeCase.clues.length) {
      setRevealedClues((c) => c + 1);
    }
  };

  const handleGuess = (idx: number) => {
    if (answered) return;
    setSelected(idx);
    setRevealedClues(activeCase.clues.length);
    onCompleteCase(activeCase, idx === activeCase.correctIndex, revealedClues);
  };

  return (
    <div className="space-y-6">
      {/* Case selector strip */}
      <div className="flex flex-wrap gap-2">
        {DETECTIVE_CASES.map((item, idx) => {
          const isCurrent = idx === caseIndex;
          const isSolved = solvedCaseIds.has(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => switchCase(idx)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm border transition-colors cursor-pointer ${
                isCurrent
                  ? "bg-burgundy text-ivory border-burgundy"
                  : isSolved
                    ? "bg-emerald/10 text-emerald border-emerald/35 hover:bg-emerald/15"
                    : "bg-ivory-light text-ink-muted border-gold/30 hover:text-ink hover:bg-parchment/60"
              }`}
            >
              {isSolved && <CheckCircle2 className="w-3 h-3" />}
              <span className="tabular-nums">{idx + 1}.</span>
              <span className="truncate max-w-[140px]">{item.title}</span>
            </button>
          );
        })}
      </div>

      {/* Main detective card */}
      <article className="overflow-hidden bg-ivory-light border border-burgundy/30 rounded-sm">
        <span
          className="block w-full h-[3px] bg-burgundy"
          aria-hidden="true"
        />
        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-burgundy tracking-wide">
                Adabiy detektiv · {KIND_LABELS[activeCase.kind]} ·{" "}
                {getLevelBadgeLabel(activeCase.level)}
              </p>
              <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-ink mt-1">
                {activeCase.title}
              </h3>
            </div>
            <div className="inline-flex items-center gap-2 text-xs text-ink-soft shrink-0">
              <Search className="w-4 h-4 text-burgundy" />
              <span className="tabular-nums">
                Ishoralar: {revealedClues} / {activeCase.clues.length}
              </span>
            </div>
          </div>

          {/* Progressive clues */}
          <div className="space-y-3">
            {activeCase.clues.map((clue, idx) => {
              const visible = idx < revealedClues;
              return (
                <div
                  key={`${activeCase.id}-clue-${idx}`}
                  className={`p-4 rounded-sm border transition-colors ${
                    visible
                      ? "bg-parchment/55 border-gold/35 text-ink"
                      : "bg-ivory border-dashed border-gold/30 text-ink-soft"
                  }`}
                >
                  <p className="text-[11px] font-medium text-burgundy mb-1 tabular-nums">
                    {idx + 1}-ishora
                  </p>
                  {visible ? (
                    <p className="text-sm leading-relaxed">{clue}</p>
                  ) : (
                    <p className="text-xs italic">
                      Bu ishora hozircha yopiq — kerak bo‘lsa pastdagi tugma orqali oching.
                    </p>
                  )}
                </div>
              );
            })}

            {!answered && revealedClues < activeCase.clues.length && (
              <button
                type="button"
                onClick={handleRevealNext}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-sm border border-burgundy/40 bg-ivory text-burgundy hover:bg-burgundy hover:text-ivory transition-colors cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Keyingi ishorani ochish ({revealedClues + 1}/3)</span>
              </button>
            )}
          </div>

          {/* Guess options */}
          <div className="pt-4 border-t border-gold/25">
            <p className="text-xs font-medium text-ink mb-3">
              Taxminingizni tanlang:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeCase.options.map((opt, idx) => {
                const isChosen = selected === idx;
                const isRightOpt = idx === activeCase.correctIndex;
                let cls =
                  "border-gold/35 bg-ivory text-ink hover:border-burgundy/60 hover:bg-parchment/50 cursor-pointer";
                if (answered) {
                  if (isRightOpt) {
                    cls = "border-emerald bg-emerald/10 text-ink cursor-default";
                  } else if (isChosen && !isRightOpt) {
                    cls = "border-burgundy bg-burgundy/10 text-ink cursor-default";
                  } else {
                    cls = "border-gold/25 bg-ivory/60 text-ink-soft cursor-default";
                  }
                }
                return (
                  <button
                    key={`${activeCase.id}-opt-${idx}`}
                    type="button"
                    disabled={answered}
                    onClick={() => handleGuess(idx)}
                    className={`px-4 py-3 text-left text-sm rounded-sm border flex items-center justify-between gap-3 transition-colors ${cls}`}
                  >
                    <span className="font-medium">{opt}</span>
                    {answered && isRightOpt && (
                      <CheckCircle2 className="w-4 h-4 text-emerald shrink-0" />
                    )}
                    {answered && isChosen && !isRightOpt && (
                      <XCircle className="w-4 h-4 text-burgundy shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Explanation after completing */}
          {answered && (
            <div
              className={`p-5 rounded-sm border space-y-3 ${
                isCorrect
                  ? "bg-emerald/8 border-emerald/30"
                  : "bg-parchment/70 border-burgundy/30"
              }`}
            >
              <div>
                <p
                  className={`text-xs font-semibold ${
                    isCorrect ? "text-emerald" : "text-burgundy"
                  }`}
                >
                  {isCorrect
                    ? "Topdingiz! Ajoyib kuzatuvchanlik."
                    : "To‘g‘ri javob quyidagicha:"}
                </p>
                <p className="font-serif text-2xl font-semibold text-ink mt-1">
                  {activeCase.answerLabel}
                </p>
              </div>
              <p className="text-sm text-ink-muted leading-relaxed">
                {activeCase.explanation}
              </p>
              <p className="text-[11px] text-ink-soft">
                Manba yo‘nalishi: {activeCase.sourceHint}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onOpenFollowUpLab(
                      activeCase.targetLab,
                      activeCase.followUpPrompt,
                      activeCase.targetMode
                    )
                  }
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-sm bg-burgundy text-ivory hover:bg-burgundy-deep transition-colors cursor-pointer"
                >
                  <span>Chuqurroq tahlil qilish</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    switchCase((caseIndex + 1) % DETECTIVE_CASES.length)
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm border border-gold/45 bg-ivory text-ink hover:bg-parchment transition-colors cursor-pointer"
                >
                  <span>Keyingi jumboq</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
