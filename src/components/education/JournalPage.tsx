import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpenText,
  CheckCircle2,
  GraduationCap,
  HelpCircle,
  Search,
  Trash2,
} from "lucide-react";
import type {
  AppRoute,
  DailyQuestionItem,
  DailyWordEntry,
  DetectiveCase,
  JournalEntry,
  JournalEntryKind,
  LabId,
  PdfDocumentPayload,
  SavedAnalysisRecord,
} from "../../types/filolog";
import {
  computeKnowledgeLevel,
  getDailyQuestion,
  getDailyWord,
  getLevelBadgeLabel,
} from "../../data/educationContent";
import { OrnamentalDivider, PdfExportButton } from "../Ornament";
import { DailyQuestionCard } from "./DailyQuestionCard";
import { DailyWordCard } from "./DailyWordCard";
import { LiteraryDetective } from "./LiteraryDetective";

export type JournalTab = "overview" | "quiz" | "detective" | "history";

interface JournalPageProps {
  entries: JournalEntry[];
  records: SavedAnalysisRecord[];
  favoriteWordsCount: number;
  initialTab?: JournalTab;
  isWordFav: (word: string) => boolean;
  onToggleWordFav: (word: DailyWordEntry) => void;
  onMarkWordLearned: (word: DailyWordEntry) => void;
  onAnswerQuestion: (
    q: DailyQuestionItem,
    chosenIndex: number,
    isCorrect: boolean
  ) => void;
  onCompleteDetective: (
    item: DetectiveCase,
    isCorrect: boolean,
    cluesUsed: number
  ) => void;
  onDeleteEntry: (id: string) => void;
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
  onOpenLabWithPrefill: (lab: LabId, text: string, mode?: string) => void;
  onExportPdf: (payload: PdfDocumentPayload) => void;
}

const KIND_META: Record<
  JournalEntryKind,
  { label: string; color: string; dot: string }
> = {
  word: {
    label: "O‘rganilgan so‘z",
    color: "text-gold-text",
    dot: "bg-gold",
  },
  quiz: {
    label: "Kun savoli",
    color: "text-academic-blue",
    dot: "bg-academic-blue",
  },
  detective: {
    label: "Adabiy detektiv",
    color: "text-burgundy",
    dot: "bg-burgundy",
  },
  analysis: {
    label: "Adabiy tahlil",
    color: "text-emerald",
    dot: "bg-emerald",
  },
  activity: {
    label: "Ta’limiy mashq",
    color: "text-muted-purple",
    dot: "bg-muted-purple",
  },
};

export function JournalPage({
  entries,
  records,
  favoriteWordsCount,
  initialTab = "overview",
  isWordFav,
  onToggleWordFav,
  onMarkWordLearned,
  onAnswerQuestion,
  onCompleteDetective,
  onDeleteEntry,
  onBack,
  onNavigate,
  onOpenLabWithPrefill,
  onExportPdf,
}: JournalPageProps) {
  const [tab, setTab] = useState<JournalTab>(initialTab);
  const [kindFilter, setKindFilter] = useState<JournalEntryKind | "all">("all");

  const todayWord = useMemo(() => getDailyWord(), []);
  const todayQuestion = useMemo(() => getDailyQuestion(), []);

  const learnedWordCount = useMemo(() => {
    const keys = new Set(
      entries.filter((e) => e.kind === "word").map((e) => e.itemKey)
    );
    return keys.size;
  }, [entries]);

  const quizStats = useMemo(() => {
    const quizEntries = entries.filter((e) => e.kind === "quiz");
    const correct = quizEntries.filter((e) => e.isCorrect).length;
    return {
      total: quizEntries.length,
      correct,
    };
  }, [entries]);

  const solvedCaseIds = useMemo(
    () =>
      new Set(
        entries.filter((e) => e.kind === "detective").map((e) => e.itemKey)
      ),
    [entries]
  );

  const learnedWordKeys = useMemo(
    () =>
      new Set(
        entries.filter((e) => e.kind === "word").map((e) => e.itemKey)
      ),
    [entries]
  );

  const isTodayQuestionDone = useMemo(
    () =>
      entries.some(
        (e) =>
          e.kind === "quiz" && e.itemKey === todayQuestion.id && e.isCorrect
      ),
    [entries, todayQuestion.id]
  );

  // Calmly calculated from real user activities + saved analyses
  const totalCompletedActivities = entries.length + records.length;
  const levelInfo = computeKnowledgeLevel(totalCompletedActivities);

  const filteredEntries = useMemo(() => {
    if (kindFilter === "all") return entries;
    return entries.filter((e) => e.kind === kindFilter);
  }, [entries, kindFilter]);

  const handleExportJournalPdf = () => {
    onExportPdf({
      title: "Shaxsiy filologiya jurnali",
      subtitle: `${levelInfo.label} · ${levelInfo.subtitle}`,
      labLabel: "FILOLOG AI · Ta’lim va Jurnal",
      timestamp: new Date().toISOString(),
      sections: [
        {
          heading: "Umumiy ko‘rinish",
          items: [
            `Bilim bosqichi: ${levelInfo.label} (${levelInfo.subtitle})`,
            `O‘rganilgan so‘zlar: ${learnedWordCount} ta (sevimli so‘zlar: ${favoriteWordsCount} ta)`,
            `Yechilgan savollar: ${quizStats.total} ta (to‘g‘ri: ${quizStats.correct} ta)`,
            `Adabiy detektiv jumboqlari: ${solvedCaseIds.size} ta`,
            `Saqlangan AI tahlillar: ${records.length} ta`,
          ],
        },
        {
          heading: "Oxirgi yozuvlar",
          items:
            entries.length > 0
              ? entries.slice(0, 20).map((e) => {
                  const dateLabel = new Date(e.createdAt).toLocaleDateString(
                    "uz-UZ"
                  );
                  return `[${KIND_META[e.kind].label} · ${dateLabel}] ${e.title} — ${e.detail}`;
                })
              : ["Hozircha jurnalda yozuvlar yo‘q."],
        },
      ],
      footerNote:
        "Barcha ko‘rsatkichlar faqat foydalanuvchining haqiqiy bajarilgan mashqlari asosida shakllantirilgan.",
    });
  };

  return (
    <div className="paper-texture min-h-[calc(100vh-5rem)] pb-20 animate-view-enter">
      {/* Slim breadcrumb bar */}
      <div className="border-b border-gold/25 bg-parchment/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-forest cursor-pointer min-h-[36px]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Bosh sahifa</span>
          </button>
          <span className="text-xs text-ink-soft">
            Shaxsiy ta’lim kundaligi · {levelInfo.label}
          </span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-8">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-5 border-b border-gold/30 pb-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-burgundy tracking-wide mb-2">
              FILOLOG AI · Mustaqil o‘rganish tizimi
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-ink">
              Filologiya jurnali
            </h1>
            <p className="text-sm sm:text-base text-ink-muted mt-2.5 leading-relaxed">
              O‘rgangan so‘zlaringiz, yechgan savollaringiz, adabiy detektiv
              jumboqlari va saqlangan tahlillaringizni xotirjam va izchil kuzatib
              boring.
            </p>
          </div>
          <div className="shrink-0">
            <PdfExportButton
              label="Jurnalni PDF yuklab olish"
              onClick={handleExportJournalPdf}
            />
          </div>
        </header>

        {/* Sub-navigation Tabs */}
        <div
          className="flex flex-wrap gap-2 border-b border-gold/25 pb-3"
          role="tablist"
        >
          {(
            [
              { id: "overview", label: "Umumiy ko‘rinish", icon: GraduationCap },
              { id: "quiz", label: "Kun savoli va mashq", icon: HelpCircle },
              { id: "detective", label: "Adabiy detektiv", icon: Search },
              {
                id: "history",
                label: `Jurnal yozuvlari (${entries.length})`,
                icon: BookOpenText,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-sm border transition-colors cursor-pointer ${
                  tab === item.id
                    ? "bg-forest text-ivory border-forest"
                    : "bg-ivory-light text-ink-muted border-gold/30 hover:text-ink hover:bg-parchment/55"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: Overview */}
        {tab === "overview" && (
          <div className="space-y-8">
            {/* Calm Knowledge Level Card (no streaks / pressure / fake %) */}
            <div className="overflow-hidden bg-ivory-light border border-emerald/30 rounded-sm">
              <span
                className="block w-full h-[3px] bg-emerald"
                aria-hidden="true"
              />
              <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-6 space-y-3">
                  <p className="text-xs font-medium text-emerald tracking-wide">
                    Bilim bosqichingiz
                  </p>
                  <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-ink">
                    {levelInfo.label}{" "}
                    <span className="font-normal italic text-ink-soft text-2xl">
                      · {levelInfo.subtitle}
                    </span>
                  </h2>
                  <p className="text-sm text-ink-muted leading-relaxed">
                    {levelInfo.encouragement}
                  </p>
                  <p className="text-xs text-ink-soft pt-1">
                    Jami bajarilgan faoliyatlar: <strong className="text-ink tabular-nums">{totalCompletedActivities}</strong> ta
                    {" · "}Shoshilmasdan, o‘zingizga qulay sur’atda davom eting.
                  </p>
                </div>

                <div className="lg:col-span-6 space-y-3">
                  <p className="text-xs font-medium text-ink">
                    Sizga mos keyingi qadamlar
                  </p>
                  <div className="space-y-2.5">
                    {levelInfo.recommendations.map((rec) => (
                      <button
                        key={rec.title}
                        type="button"
                        onClick={() =>
                          rec.route === "journal"
                            ? setTab(
                                rec.title.toLowerCase().includes("detektiv")
                                  ? "detective"
                                  : "quiz"
                              )
                            : onNavigate(rec.route)
                        }
                        className="w-full p-3.5 text-left rounded-sm border border-gold/30 bg-ivory hover:border-emerald/50 hover:bg-parchment/45 transition-colors flex items-center justify-between gap-4 cursor-pointer"
                      >
                        <div>
                          <p className="text-sm font-medium text-ink">
                            {rec.title}
                          </p>
                          <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">
                            {rec.description}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-emerald shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Real User Statistics (no fabricated numbers) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
              <div className="overflow-hidden bg-ivory-light border border-gold/35 rounded-sm flex flex-col">
                <span className="block w-full h-[3px] bg-gold" aria-hidden="true" />
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <p className="text-xs text-ink-soft">O‘rganilgan so‘zlar</p>
                  <p className="font-serif text-4xl font-semibold text-gold-text mt-2 tabular-nums">
                    {learnedWordCount}
                  </p>
                  <p className="text-[11px] text-ink-muted mt-1 tabular-nums">
                    Sevimli so‘zlar: {favoriteWordsCount} ta
                  </p>
                </div>
              </div>

              <div className="overflow-hidden bg-ivory-light border border-academic-blue/30 rounded-sm flex flex-col">
                <span className="block w-full h-[3px] bg-academic-blue" aria-hidden="true" />
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <p className="text-xs text-ink-soft">Yechilgan savollar</p>
                  <p className="font-serif text-4xl font-semibold text-academic-blue mt-2 tabular-nums">
                    {quizStats.total}
                  </p>
                  <p className="text-[11px] text-ink-muted mt-1 tabular-nums">
                    {quizStats.total > 0
                      ? `To‘g‘ri javoblar: ${quizStats.correct} ta`
                      : "Hali savol yechilmagan"}
                  </p>
                </div>
              </div>

              <div className="overflow-hidden bg-ivory-light border border-burgundy/30 rounded-sm flex flex-col">
                <span className="block w-full h-[3px] bg-burgundy" aria-hidden="true" />
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <p className="text-xs text-ink-soft">Adabiy detektiv</p>
                  <p className="font-serif text-4xl font-semibold text-burgundy mt-2 tabular-nums">
                    {solvedCaseIds.size}
                  </p>
                  <p className="text-[11px] text-ink-muted mt-1">
                    Yakunlangan jumboqlar
                  </p>
                </div>
              </div>

              <div className="overflow-hidden bg-ivory-light border border-emerald/30 rounded-sm flex flex-col">
                <span className="block w-full h-[3px] bg-emerald" aria-hidden="true" />
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <p className="text-xs text-ink-soft">Saqlangan tahlillar</p>
                  <p className="font-serif text-4xl font-semibold text-emerald mt-2 tabular-nums">
                    {records.length}
                  </p>
                  <p className="text-[11px] text-ink-muted mt-1">
                    Laboratoriyalardagi ishlar
                  </p>
                </div>
              </div>
            </div>

            <OrnamentalDivider />

            {/* Today's Word + Today's Question side-by-side */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              <DailyWordCard
                word={todayWord}
                isWordFav={isWordFav}
                onToggleFavorite={onToggleWordFav}
                onMarkLearned={onMarkWordLearned}
                learnedKeys={learnedWordKeys}
                onExploreInLexicon={(w) =>
                  onOpenLabWithPrefill("lexicographer", w)
                }
              />
              <DailyQuestionCard
                question={todayQuestion}
                alreadyAnsweredCorrectly={isTodayQuestionDone}
                onAnswer={onAnswerQuestion}
                onAskUstoz={() => onNavigate("ustoz")}
              />
            </div>
          </div>
        )}

        {/* TAB 2: Quiz practice */}
        {tab === "quiz" && (
          <div className="max-w-3xl mx-auto">
            <DailyQuestionCard
              question={todayQuestion}
              alreadyAnsweredCorrectly={isTodayQuestionDone}
              onAnswer={onAnswerQuestion}
              onAskUstoz={() => onNavigate("ustoz")}
            />
          </div>
        )}

        {/* TAB 3: Literary Detective */}
        {tab === "detective" && (
          <LiteraryDetective
            solvedCaseIds={solvedCaseIds}
            onCompleteCase={onCompleteDetective}
            onOpenFollowUpLab={onOpenLabWithPrefill}
          />
        )}

        {/* TAB 4: Full Chronological Journal History */}
        {tab === "history" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: "all", label: "Barchasi" },
                  { id: "word", label: "So‘zlar" },
                  { id: "quiz", label: "Savollar" },
                  { id: "detective", label: "Detektiv" },
                  { id: "analysis", label: "Tahlillar" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setKindFilter(f.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-sm border transition-colors cursor-pointer ${
                    kindFilter === f.id
                      ? "bg-parchment border-gold text-ink"
                      : "bg-ivory-light border-gold/25 text-ink-muted hover:text-ink"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {filteredEntries.length === 0 ? (
              <div className="p-12 bg-ivory-light border border-dashed border-gold/40 rounded-sm text-center space-y-2">
                <p className="font-serif text-2xl text-ink">
                  Bu bo‘limda hozircha yozuvlar yo‘q
                </p>
                <p className="text-sm text-ink-muted">
                  Bugungi so‘zni o‘rganing, savolga javob bering yoki adabiy
                  detektiv jumboqlaridan birini yechib ko‘ring.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gold/25 border border-gold/30 rounded-sm bg-ivory-light">
                {filteredEntries.map((entry) => {
                  const meta = KIND_META[entry.kind];
                  return (
                    <div
                      key={entry.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className={`w-2 h-2 rotate-45 shrink-0 ${meta.dot}`}
                            aria-hidden="true"
                          />
                          <span className={`font-medium ${meta.color}`}>
                            {meta.label}
                          </span>
                          <span className="text-ink-soft">·</span>
                          <span className="text-ink-soft">
                            {getLevelBadgeLabel(entry.level)}
                          </span>
                          <span className="text-ink-soft">·</span>
                          <span className="text-ink-soft tabular-nums">
                            {new Date(entry.createdAt).toLocaleDateString(
                              "uz-UZ"
                            )}
                          </span>
                          {typeof entry.isCorrect === "boolean" && (
                            <>
                              <span className="text-ink-soft">·</span>
                              <span
                                className={`inline-flex items-center gap-1 font-medium ${
                                  entry.isCorrect
                                    ? "text-emerald"
                                    : "text-burgundy"
                                }`}
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                {entry.isCorrect ? "To‘g‘ri" : "O‘rganildi"}
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="font-serif text-xl font-semibold text-ink">
                          {entry.title}
                        </h3>
                        <p className="text-sm text-ink-muted leading-relaxed">
                          {entry.detail}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        className="p-2 rounded-sm border border-burgundy/25 text-burgundy hover:bg-burgundy hover:text-ivory transition-colors cursor-pointer self-start shrink-0"
                        aria-label="Yozuvni o‘chirish"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
