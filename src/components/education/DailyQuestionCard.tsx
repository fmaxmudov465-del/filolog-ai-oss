import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  XCircle,
} from "lucide-react";
import type { DailyQuestionItem } from "../../types/filolog";
import {
  DAILY_QUESTIONS,
  getLevelBadgeLabel,
} from "../../data/educationContent";

interface DailyQuestionCardProps {
  question: DailyQuestionItem;
  alreadyAnsweredCorrectly?: boolean;
  onAnswer: (question: DailyQuestionItem, chosenIndex: number, isCorrect: boolean) => void;
  onAskUstoz?: () => void;
  onOpenJournal?: () => void;
  compact?: boolean;
}

export function DailyQuestionCard({
  question,
  alreadyAnsweredCorrectly,
  onAnswer,
  onAskUstoz,
  onOpenJournal,
  compact = false,
}: DailyQuestionCardProps) {
  const [altIndex, setAltIndex] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [recordedIds, setRecordedIds] = useState<Set<string>>(() => new Set());

  const activeQuestion = altIndex === null ? question : DAILY_QUESTIONS[altIndex];
  const isTodayQuestion = altIndex === null;
  const answered = selected !== null;
  const isCorrect = answered && selected === activeQuestion.correctIndex;

  const handleSelect = (idx: number) => {
    if (answered) return;
    setSelected(idx);
    const correct = idx === activeQuestion.correctIndex;
    if (!recordedIds.has(activeQuestion.id)) {
      setRecordedIds((prev) => new Set(prev).add(activeQuestion.id));
      onAnswer(activeQuestion, idx, correct);
    }
  };

  const handleNextQuestion = () => {
    const currentIdx =
      altIndex === null
        ? DAILY_QUESTIONS.findIndex((q) => q.id === question.id)
        : altIndex;
    const nextIdx = (currentIdx + 1) % DAILY_QUESTIONS.length;
    setAltIndex(nextIdx);
    setSelected(null);
  };

  return (
    <article className="academic-card h-full overflow-hidden bg-ivory-light border border-academic-blue/30 rounded-sm flex flex-col">
      <span
        className="block w-full h-[3px] bg-academic-blue shrink-0"
        aria-hidden="true"
      />
      <div className="flex-1 p-6 sm:p-7 flex flex-col justify-between gap-5">
        <div>
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <p className="text-xs font-medium text-academic-blue tracking-wide">
                {isTodayQuestion ? "Kun savoli" : "Qo‘shimcha mashq"} ·{" "}
                {activeQuestion.category}
              </p>
              <p className="text-[11px] text-ink-soft mt-0.5">
                {getLevelBadgeLabel(activeQuestion.level)}
                {isTodayQuestion && alreadyAnsweredCorrectly && !answered
                  ? " · Bugun yechilgan"
                  : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={handleNextQuestion}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-sm border border-academic-blue/30 bg-ivory text-ink-muted hover:text-ink hover:bg-parchment/70 transition-colors cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Boshqa savol</span>
            </button>
          </div>

          <h3
            className={`font-serif font-semibold text-ink leading-snug ${
              compact ? "text-xl sm:text-2xl" : "text-2xl sm:text-[1.7rem]"
            }`}
          >
            {activeQuestion.question}
          </h3>

          <div className="mt-5 space-y-2.5" role="group" aria-label="Javob variantlari">
            {activeQuestion.options.map((opt, idx) => {
              const isChosen = selected === idx;
              const isRightOpt = idx === activeQuestion.correctIndex;
              let stateClasses =
                "border-gold/35 bg-ivory text-ink hover:border-academic-blue/60 hover:bg-parchment/50 cursor-pointer";
              if (answered) {
                if (isRightOpt) {
                  stateClasses =
                    "border-emerald bg-emerald/10 text-ink cursor-default";
                } else if (isChosen && !isRightOpt) {
                  stateClasses =
                    "border-burgundy bg-burgundy/10 text-ink cursor-default";
                } else {
                  stateClasses =
                    "border-gold/25 bg-ivory/60 text-ink-soft cursor-default";
                }
              }

              const letter = String.fromCharCode(65 + idx);
              return (
                <button
                  key={`${activeQuestion.id}-${idx}`}
                  type="button"
                  disabled={answered}
                  onClick={() => handleSelect(idx)}
                  className={`w-full px-4 py-3 text-left text-sm rounded-sm border flex items-center justify-between gap-3 transition-colors ${stateClasses}`}
                >
                  <span className="flex items-start gap-2.5">
                    <span className="font-serif font-semibold text-academic-blue shrink-0">
                      {letter}.
                    </span>
                    <span className="leading-snug">{opt}</span>
                  </span>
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

          {answered && (
            <div
              className={`mt-5 p-4 rounded-sm border text-sm leading-relaxed ${
                isCorrect
                  ? "bg-emerald/8 border-emerald/30 text-ink"
                  : "bg-parchment/65 border-burgundy/30 text-ink"
              }`}
            >
              <p
                className={`text-xs font-semibold mb-1.5 ${
                  isCorrect ? "text-emerald" : "text-burgundy"
                }`}
              >
                {isCorrect
                  ? "To‘g‘ri javob! Barakalla."
                  : "Bu safar biroz boshqacha chiqdi — izohga e’tibor bering:"}
              </p>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                {activeQuestion.explanation}
              </p>
              <p className="text-[11px] text-ink-soft mt-2">
                Manba yo‘nalishi: {activeQuestion.sourceHint}
              </p>
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-academic-blue/20 flex flex-wrap items-center justify-between gap-3">
          {onAskUstoz ? (
            <button
              type="button"
              onClick={onAskUstoz}
              className="text-xs font-medium text-academic-blue hover:text-ink transition-colors cursor-pointer"
            >
              Ustozdan batafsil so‘rash →
            </button>
          ) : (
            <span className="text-[11px] text-ink-soft">
              Natija jurnalga avtomatik yoziladi
            </span>
          )}

          {onOpenJournal && (
            <button
              type="button"
              onClick={onOpenJournal}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-forest hover:text-emerald transition-colors cursor-pointer"
            >
              <span>Jurnalni ko‘rish</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
