import { useState, useMemo } from "react";
import {
  BookOpenText,
  Feather,
  Languages,
  Library,
  PenTool,
  ScrollText,
  ArrowRight,
  Scale,
  Sparkles,
  ShieldCheck,
  GraduationCap,
  Search,
  Bookmark,
  RefreshCw,
  CheckSquare,
} from "lucide-react";
import type {
  AppRoute,
  DailyQuestionItem,
  DailyWordEntry,
  DiscoveryItem,
  FavoriteWord,
  JournalEntry,
  LabId,
  SavedAnalysisRecord,
} from "../types/filolog";
import type { JournalTab } from "./education/JournalPage";
import {
  CLASSICAL_AUTHORS,
  HERO_IMAGE,
  LIBRARY_HALL_IMAGE,
  RARE_WORDS,
} from "../data/uzbekContent";
import {
  computeKnowledgeLevel,
  getDailyQuestion,
  getDailyWord,
  getFeaturedTopic,
  getLevelBadgeLabel,
} from "../data/educationContent";
import { OrnamentalDivider, SafeImage } from "./Ornament";
import { DailyWordCard } from "./education/DailyWordCard";
import { DailyQuestionCard } from "./education/DailyQuestionCard";
import { InteractiveDiscovery } from "./education/InteractiveDiscovery";

interface LandingPageProps {
  userName?: string | null;
  journalEntries: JournalEntry[];
  recentRecords: SavedAnalysisRecord[];
  favoriteWords: FavoriteWord[];
  isWordFav: (word: string) => boolean;
  onToggleWordFav: (word: DailyWordEntry) => void;
  onMarkWordLearned: (word: DailyWordEntry) => void;
  onAnswerQuestion: (
    q: DailyQuestionItem,
    chosenIndex: number,
    isCorrect: boolean
  ) => void;
  onOpenJournal: (tab?: JournalTab) => void;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
  onOpenLabWithPrefill: (lab: LabId, text: string, mode?: string) => void;
  onOpenTestingModal: () => void;
}

export function LandingPage({
  userName,
  journalEntries,
  recentRecords,
  favoriteWords,
  isWordFav,
  onToggleWordFav,
  onMarkWordLearned,
  onAnswerQuestion,
  onOpenJournal,
  onNavigate,
  onOpenLabWithPrefill,
  onOpenTestingModal,
}: LandingPageProps) {
  const [universalQuery, setUniversalQuery] = useState("");

  const todayWord = useMemo(() => getDailyWord(), []);
  const todayQuestion = useMemo(() => getDailyQuestion(), []);
  const featuredTopic = useMemo(() => getFeaturedTopic(), []);

  const learnedWordKeys = useMemo(
    () =>
      new Set(
        journalEntries.filter((e) => e.kind === "word").map((e) => e.itemKey)
      ),
    [journalEntries]
  );

  const isTodayQuestionDone = useMemo(
    () =>
      journalEntries.some(
        (e) =>
          e.kind === "quiz" && e.itemKey === todayQuestion.id && e.isCorrect
      ),
    [journalEntries, todayQuestion.id]
  );

  const totalCompleted = journalEntries.length + recentRecords.length;
  const levelInfo = computeKnowledgeLevel(totalCompleted);

  const recentSavedPreview = useMemo(() => {
    const items: {
      id: string;
      kindLabel: string;
      title: string;
      subtitle: string;
      accent: string;
      onClick: () => void;
    }[] = [];

    for (const rec of recentRecords.slice(0, 2)) {
      items.push({
        id: `rec-${rec.id}`,
        kindLabel: rec.labLabel || "Tahlil",
        title: rec.title,
        subtitle: new Date(rec.timestamp).toLocaleDateString("uz-UZ"),
        accent: "bg-emerald",
        onClick: () => onNavigate("archive"),
      });
    }

    for (const w of favoriteWords.slice(0, 2)) {
      items.push({
        id: `word-${w.word}`,
        kindLabel: "Sevimli so‘z",
        title: w.word,
        subtitle: w.meaning.slice(0, 72) + (w.meaning.length > 72 ? "…" : ""),
        accent: "bg-gold",
        onClick: () => onOpenLabWithPrefill("lexicographer", w.word),
      });
    }

    if (items.length < 3) {
      for (const j of journalEntries.slice(0, 3 - items.length)) {
        items.push({
          id: `jrn-${j.id}`,
          kindLabel:
            j.kind === "detective"
              ? "Adabiy detektiv"
              : j.kind === "quiz"
                ? "Kun savoli"
                : "Jurnal yozuvi",
          title: j.title,
          subtitle: new Date(j.createdAt).toLocaleDateString("uz-UZ"),
          accent: j.kind === "detective" ? "bg-burgundy" : "bg-academic-blue",
          onClick: () => onOpenJournal("history"),
        });
      }
    }

    return items.slice(0, 3);
  }, [
    recentRecords,
    favoriteWords,
    journalEntries,
    onNavigate,
    onOpenLabWithPrefill,
    onOpenJournal,
  ]);

  const scrollToLabs = () => {
    const el = document.getElementById("guruhlar");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const handleUniversalAction = (actionType: "izoh" | "tahlil" | "tahrir") => {
    const text = universalQuery.trim() || "Ona tili va adabiyot";
    if (actionType === "izoh") {
      onOpenLabWithPrefill("lexicographer", text);
    } else if (actionType === "tahlil") {
      onOpenLabWithPrefill("linguist", text);
    } else {
      onOpenLabWithPrefill("editor", text);
    }
  };

  const handleDiscoverySelect = (item: DiscoveryItem) => {
    if (item.route === "journal") {
      onOpenJournal(item.refId === "detective" ? "detective" : "quiz");
      return;
    }
    if (
      item.prefillText &&
      (item.route === "linguist" ||
        item.route === "literary" ||
        item.route === "lexicographer" ||
        item.route === "poetry" ||
        item.route === "editor" ||
        item.route === "postmaker")
    ) {
      onOpenLabWithPrefill(item.route, item.prefillText, item.prefillMode);
      return;
    }
    onNavigate(item.route);
  };

  return (
    <div className="paper-texture">
      {/* 1. HERO SECTION WITH UNIVERSAL SEARCH & 3 PRIMARY ACTIONS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-16 lg:pb-18">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Typography & Universal Search Column */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-xs font-medium text-burgundy tracking-wide mb-3">
              O‘zbek filologiyasi · Raqamli ilmiy maskan
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[3.2rem] font-semibold text-ink leading-[1.12] tracking-tight">
              Til — tafakkur ko‘zgusi, adabiyot — ruh tarjimoni.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-ink-muted leading-relaxed max-w-xl">
              O‘zbek tili va adabiyotining cheksiz olamiga sun’iy intellekt bilan
              sayohat qiling. Ilmiy tahlil, lug‘atshunoslik, she’riyat va matn
              tahriri uchun yagona akademik laboratoriya.
            </p>

            {/* UNIVERSAL SEARCH BAR & 3 PRIMARY ACTIONS */}
            <div className="mt-8 p-4 sm:p-5 rounded-sm bg-ivory-light border border-gold/40 shadow-sm space-y-4">
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-ink-soft">
                  <Search className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  value={universalQuery}
                  onChange={(e) => setUniversalQuery(e.target.value)}
                  placeholder="So‘z, she'r yoki matn kiriting..."
                  className="w-full pl-10 pr-4 py-3 min-h-[46px] text-sm sm:text-base bg-ivory border border-gold/35 rounded-sm text-ink placeholder:text-ink-soft focus:outline-none focus:border-forest"
                />
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <span className="text-xs font-medium text-ink-muted">
                  Tezkor amallar:
                </span>
                <div className="grid grid-cols-3 gap-2 flex-1 max-w-md">
                  <button
                    type="button"
                    onClick={() => handleUniversalAction("izoh")}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium rounded-sm bg-forest text-ivory hover:bg-emerald transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Izohlash</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUniversalAction("tahlil")}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium rounded-sm bg-burgundy text-ivory hover:bg-burgundy-deep transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Tahlil qilish</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUniversalAction("tahrir")}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium rounded-sm bg-academic-blue text-ivory hover:bg-academic-blue-deep transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Tahrirlash</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={scrollToLabs}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium rounded-sm border border-gold/50 bg-ivory text-ink hover:bg-parchment transition-colors cursor-pointer"
              >
                <span>Barcha vositalar guruhi</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Right Archival Illustration Column */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="relative flex-1 min-h-[260px] sm:min-h-[340px] lg:min-h-full overflow-hidden rounded-sm border border-gold/40 bg-parchment shadow-[0_18px_36px_-24px_rgba(48,37,29,0.35)]">
              <SafeImage
                src={HERO_IMAGE}
                alt="Qadimiy ochiq kitob va qo‘lyozmalar muhiti"
                fallbackTitle="FILOLOG AI — Qo‘lyozmalar kutubxonasi"
                className="w-full h-full object-cover"
              />
              <div
                className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-ink/45 to-transparent pointer-events-none"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. ENGAGING DAILY EDUCATIONAL DASHBOARD */}
      <section
        id="kundalik-talim"
        className="border-t border-gold/30 parchment-band py-16 lg:py-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Welcome message bar */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-gold/30">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-emerald tracking-wide mb-2">
                Kundalik mutolaa · {levelInfo.label} ({levelInfo.subtitle})
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-ink">
                {userName
                  ? `Xush kelibsiz, ${userName.split(" ")[0]}!`
                  : "Xush kelibsiz, aziz kitobxon!"}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-ink-muted leading-relaxed">
                Bugun bitta yangi so‘z, qisqa savol va qiziqarli adabiy mavzu
                bilan tafakkuringizni boyiting — o‘zingizga qulay sur’atda.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onOpenJournal("detective")}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-xs font-medium rounded-sm border border-burgundy/40 bg-ivory-light text-burgundy hover:bg-burgundy hover:text-ivory transition-colors cursor-pointer whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Adabiy detektiv</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenJournal("overview")}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-xs font-medium rounded-sm bg-forest text-ivory hover:bg-emerald transition-colors cursor-pointer whitespace-nowrap"
              >
                <GraduationCap className="w-4 h-4" />
                <span>Filologiya jurnali</span>
              </button>
            </div>
          </div>

          {/* Row A: Today's Word + Today's Question */}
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
              onOpenJournal={() => onOpenJournal("overview")}
              compact
            />
          </div>

          {/* Row B: Interactive Discovery + Featured Literary Topic */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            <InteractiveDiscovery onSelectDiscovery={handleDiscoverySelect} />

            <article className="overflow-hidden bg-ivory-light border border-muted-purple/30 rounded-sm flex flex-col h-full">
              <span
                className="block w-full h-[3px] bg-muted-purple shrink-0"
                aria-hidden="true"
              />
              <div className="flex-1 p-6 sm:p-7 flex flex-col justify-between gap-5">
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <p className="text-xs font-medium text-muted-purple tracking-wide">
                      Tavsiya etilgan adabiy mavzu · {featuredTopic.label}
                    </p>
                    <span className="text-[11px] text-ink-soft">
                      {getLevelBadgeLabel(featuredTopic.level)}
                    </span>
                  </div>
                  <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-ink leading-snug">
                    {featuredTopic.title}
                  </h3>
                  <p className="mt-3 text-sm text-ink-muted leading-relaxed">
                    {featuredTopic.summary}
                  </p>
                </div>

                <div className="pt-4 border-t border-muted-purple/20 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenLabWithPrefill(
                        featuredTopic.targetLab,
                        featuredTopic.prompt,
                        featuredTopic.targetMode
                      )
                    }
                    className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[40px] text-xs font-medium rounded-sm bg-muted-purple text-ivory hover:bg-muted-purple-deep transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Mavzuni tahlil qilish</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenJournal("detective")}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] text-xs font-medium rounded-sm border border-gold/45 bg-ivory text-ink hover:bg-parchment/75 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Detektiv jumboqni sinash</span>
                  </button>
                </div>
              </div>
            </article>
          </div>

          {/* Row C: Recently saved materials */}
          <div className="overflow-hidden bg-ivory-light/90 border border-gold/30 rounded-sm p-6 sm:p-7">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div className="inline-flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-gold-deep" />
                <h3 className="font-serif text-2xl font-semibold text-ink">
                  Yaqinda saqlangan materiallar
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("archive")}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-forest hover:text-burgundy transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
              >
                <span>Barcha arxiv va sevimlilar</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {recentSavedPreview.length === 0 ? (
              <div className="p-5 rounded-sm border border-dashed border-gold/40 bg-ivory text-sm text-ink-muted flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p>
                  Hozircha saqlangan materiallar yo‘q. Yuqoridagi «Bugungi so‘z»ni
                  saqlang, savolga javob bering yoki biror laboratoriyada tahlil
                  yarating — ular shu yerda ko‘rinadi.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenJournal("overview")}
                  className="text-xs font-medium text-emerald hover:text-ink transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Jurnalni ochish →
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
                {recentSavedPreview.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.onClick}
                    className="h-full text-left overflow-hidden rounded-sm border border-gold/30 bg-ivory hover:bg-parchment/50 transition-colors flex flex-col cursor-pointer"
                  >
                    <span
                      className={`block w-full h-[2px] ${item.accent}`}
                      aria-hidden="true"
                    />
                    <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                      <div>
                        <p className="text-[11px] text-ink-soft">
                          {item.kindLabel}
                        </p>
                        <p className="font-serif text-xl font-semibold text-ink mt-0.5 line-clamp-1">
                          {item.title}
                        </p>
                      </div>
                      <p className="text-xs text-ink-muted line-clamp-2">
                        {item.subtitle}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. LOGICAL GROUPS OF EXISTING FEATURES & TOOLS */}
      <section
        id="guruhlar"
        className="border-t border-gold/30 bg-ivory-light/70 py-20 lg:py-24"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="max-w-2xl mx-auto text-center">
            <p className="text-xs font-medium text-burgundy tracking-wide mb-2">
              Mantiqiy guruhlar bo‘yicha vositalar
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold text-ink">
              Filolog AI vositalari va laboratoriyalar
            </h2>
            <p className="mt-3 text-sm sm:text-base text-ink-muted leading-relaxed">
              Barcha imkoniyatlar to‘rt mantiqiy guruhga ajratildi. Har bir vositani
              qisqacha o‘rganib, misolni sinab ko‘ring.
            </p>
            <OrnamentalDivider className="mt-6" />
          </div>

          {/* GROUP 1: SO‘Z */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 border-b border-gold/30 pb-3">
              <span className="w-3 h-3 bg-forest rounded-sm" aria-hidden="true" />
              <h3 className="font-serif text-2xl font-semibold text-ink">
                1. So‘z — Lug‘atshunoslik va etimologiya
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              <div className="academic-card bg-ivory p-6 rounded-sm border border-gold/30 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-forest">Lug‘at laboratoriyasi</span>
                  <h4 className="font-serif text-xl font-semibold text-ink mt-1">
                    Lexicographer Lab
                  </h4>
                  <p className="mt-2.5 text-xs text-ink-muted leading-relaxed">
                    O‘zbek tilidagi so‘zlarning kelib chiqishi, ma’no qatlamlari, sinonim va iboralarni ilmiy tekshirish.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-gold/20 flex items-center justify-between">
                  <span className="text-[11px] text-ink-soft">Asosiy lug‘at vositasi</span>
                  <button
                    type="button"
                    onClick={() => onOpenLabWithPrefill("lexicographer", "Istiqlol")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm bg-forest text-ivory hover:bg-emerald transition-colors cursor-pointer"
                  >
                    <span>Misolni sinab ko‘rish</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="academic-card bg-ivory p-6 rounded-sm border border-gold/30 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-emerald">Bugungi so‘z</span>
                  <h4 className="font-serif text-xl font-semibold text-ink mt-1">
                    Bugungi so‘z — Ma’no va etimologiya
                  </h4>
                  <p className="mt-2.5 text-xs text-ink-muted leading-relaxed">
                    Har kuni yangi qiziqarli o‘zbekcha so‘z, uning lug‘aviy zamiri va mumtoz adabiyotdagi misoli.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-gold/20 flex items-center justify-between">
                  <span className="text-[11px] text-ink-soft">Kundalik bilim</span>
                  <button
                    type="button"
                    onClick={() => scrollToLabs()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm border border-gold/40 text-ink hover:bg-parchment transition-colors cursor-pointer"
                  >
                    <span>Ko‘rish</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="academic-card bg-ivory p-6 rounded-sm border border-gold/30 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-burgundy">Tarixiy qatlam</span>
                  <h4 className="font-serif text-xl font-semibold text-ink mt-1">
                    Unutilayotgan so‘zlar
                  </h4>
                  <p className="mt-2.5 text-xs text-ink-muted leading-relaxed">
                    Arxaizm va historizmlar lug‘ati, xalq tilidan kam foydalaniladigan nodir iboralar va atamalar.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-gold/20 flex items-center justify-between">
                  <span className="text-[11px] text-ink-soft">Leksik meros</span>
                  <button
                    type="button"
                    onClick={() => onOpenLabWithPrefill("lexicographer", "Shoir") }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm border border-gold/40 text-ink hover:bg-parchment transition-colors cursor-pointer"
                  >
                    <span>Misolni sinab ko‘rish</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* GROUP 2: ADABIYOT */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 border-b border-gold/30 pb-3">
              <span className="w-3 h-3 bg-burgundy rounded-sm" aria-hidden="true" />
              <h3 className="font-serif text-2xl font-semibold text-ink">
                2. Adabiyot — Adabiyotshunoslik va tahlil
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              <div className="academic-card bg-ivory p-6 rounded-sm border border-gold/30 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-burgundy">Adabiyot laboratoriyasi</span>
                  <h4 className="font-serif text-xl font-semibold text-ink mt-1">
                    Literary Lab
                  </h4>
                  <p className="mt-2.5 text-xs text-ink-muted leading-relaxed">
                    Badiiy asar g‘oyasi, obrazlar tizimi, kompozitsiya va poetik mahoratni ilmiy tahlil qilish.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-gold/20 flex items-center justify-between">
                  <span className="text-[11px] text-ink-soft">Adabiy tahlil</span>
                  <button
                    type="button"
                    onClick={() => onOpenLabWithPrefill("literary", "O‘tkan kunlar romani g‘oyasi")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm bg-burgundy text-ivory hover:bg-burgundy-deep transition-colors cursor-pointer"
                  >
                    <span>Misolni sinab ko‘rish</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="academic-card bg-ivory p-6 rounded-sm border border-gold/30 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-muted-purple">Detektiv jumboq</span>
                  <h4 className="font-serif text-xl font-semibold text-ink mt-1">
                    Adabiy detektiv
                  </h4>
                  <p className="mt-2.5 text-xs text-ink-muted leading-relaxed">
                    Adabiy qahramonlar va asarlar haqidagi qiziqarli topishmoqli jumboqlarni toping.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-gold/20 flex items-center justify-between">
                  <span className="text-[11px] text-ink-soft">Interaktiv o‘yin</span>
                  <button
                    type="button"
                    onClick={() => onOpenJournal("detective")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm border border-gold/40 text-ink hover:bg-parchment transition-colors cursor-pointer"
                  >
                    <span>Detektivni boshlash</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="academic-card bg-ivory p-6 rounded-sm border border-gold/30 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-gold-deep">She’riyat va vazn</span>
                  <h4 className="font-serif text-xl font-semibold text-ink mt-1">
                    Poetry Lab & Mumtoz
                  </h4>
                  <p className="mt-2.5 text-xs text-ink-muted leading-relaxed">
                    Aruz vazni, qofiya, radif va mumtoz g‘azallarni tahlil qilish hamda talqin etish.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-gold/20 flex items-center justify-between">
                  <span className="text-[11px] text-ink-soft">She’riyat tahlili</span>
                  <button
                    type="button"
                    onClick={() => onOpenLabWithPrefill("poetry", "Alisher Navoiy g‘azali")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm border border-gold/40 text-ink hover:bg-parchment transition-colors cursor-pointer"
                  >
                    <span>Misolni sinab ko‘rish</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* GROUP 3: MATN BILAN ISHLASH */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 border-b border-gold/30 pb-3">
              <span className="w-3 h-3 bg-academic-blue rounded-sm" aria-hidden="true" />
              <h3 className="font-serif text-2xl font-semibold text-ink">
                3. Matn bilan ishlash — Sintaksis, Tahrir va Konvertor
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
              <div className="academic-card bg-ivory p-6 rounded-sm border border-gold/30 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-forest">8-sinf Darsligi</span>
                  <h4 className="font-serif text-xl font-semibold text-ink mt-1">
                    Sintaktik tahlil
                  </h4>
                  <p className="mt-2.5 text-xs text-ink-muted leading-relaxed">
                    Ona tili darsligi 51-darsi asosida gaplarni 8 bosqichda grammatik asos va bo‘laklarga ko‘ra tahlil qilish.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-gold/20 flex items-center justify-between">
                  <span className="text-[11px] text-ink-soft">Darslik moduli</span>
                  <button
                    type="button"
                    onClick={() => onNavigate("syntax")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm bg-forest text-ivory hover:bg-emerald transition-colors cursor-pointer"
                  >
                    <span>Ochish</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="academic-card bg-ivory p-6 rounded-sm border border-gold/30 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-academic-blue">Tahrir & PostMaker</span>
                  <h4 className="font-serif text-xl font-semibold text-ink mt-1">
                    Editor Lab
                  </h4>
                  <p className="mt-2.5 text-xs text-ink-muted leading-relaxed">
                    Matndagi imlo, punktuatsiya va uslubiy xatolarni to‘g‘rilash hamda ijtimoiy tarmoq postlarini tayyorlash.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-gold/20 flex items-center justify-between">
                  <span className="text-[11px] text-ink-soft">Tahrir vositasi</span>
                  <button
                    type="button"
                    onClick={() => onOpenLabWithPrefill("editor", "Matnni tahrir qilish")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm bg-academic-blue text-ivory hover:bg-academic-blue-deep transition-colors cursor-pointer"
                  >
                    <span>Sinash</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="academic-card bg-ivory p-6 rounded-sm border border-gold/30 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-burgundy">Esse va sertifikat</span>
                  <h4 className="font-serif text-xl font-semibold text-ink mt-1">
                    Esse laboratoriyasi
                  </h4>
                  <p className="mt-2.5 text-xs text-ink-muted leading-relaxed">
                    Esse yozish, 8 mezonli tekshiruv va Ustoz bilan bosqichma-bosqich tayyorgarlik ko‘rish.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-gold/20 flex items-center justify-between">
                  <span className="text-[11px] text-ink-soft">Esse moduli</span>
                  <button
                    type="button"
                    onClick={() => onNavigate("essay")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm bg-burgundy text-ivory hover:bg-burgundy-deep transition-colors cursor-pointer"
                  >
                    <span>Ochish</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="academic-card bg-ivory p-6 rounded-sm border border-gold/30 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-emerald">Yangi imkoniyat</span>
                  <h4 className="font-serif text-xl font-semibold text-ink mt-1">
                    Lotin-Kirill konvertori
                  </h4>
                  <p className="mt-2.5 text-xs text-ink-muted leading-relaxed">
                    Matnlarni lotindan kirillga va kirilldan lotinga tutuq belgisi va digraflarni saqlagan holda o‘g‘iring.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-gold/20 flex items-center justify-between">
                  <span className="text-[11px] text-ink-soft">Konvertor</span>
                  <button
                    type="button"
                    onClick={() => onNavigate("converter")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm bg-forest text-ivory hover:bg-emerald transition-colors cursor-pointer"
                  >
                    <span>Konvertor</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* GROUP 4: BOSHQA VOSITALAR */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 border-b border-gold/30 pb-3">
              <span className="w-3 h-3 bg-gold-deep rounded-sm" aria-hidden="true" />
              <h3 className="font-serif text-2xl font-semibold text-ink">
                4. Boshqa vositalar — Sinov, Savollar va Jurnal
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
              <div className="academic-card bg-ivory p-6 rounded-sm border border-gold/30 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-forest">Kun savoli</span>
                  <h4 className="font-serif text-xl font-semibold text-ink mt-1">
                    Kun savoli va Testlar
                  </h4>
                  <p className="mt-2.5 text-xs text-ink-muted leading-relaxed">
                    Adabiyot va tilshunoslik bo‘yicha kundalik test savollari, izohlar va natijalar tahlili.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-gold/20 flex items-center justify-between">
                  <span className="text-[11px] text-ink-soft">Test sinovi</span>
                  <button
                    type="button"
                    onClick={() => onOpenJournal("quiz")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm border border-gold/40 text-ink hover:bg-parchment transition-colors cursor-pointer"
                  >
                    <span>Ko‘rish</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="academic-card bg-ivory p-6 rounded-sm border border-gold/30 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-burgundy">Metodik yordamchi</span>
                  <h4 className="font-serif text-xl font-semibold text-ink mt-1">
                    Ustozdan so‘rang
                  </h4>
                  <p className="mt-2.5 text-xs text-ink-muted leading-relaxed">
                    Istalgan filologik savolingizga tajribali ustoz obrazida ilmiy asoslangan batafsil javob oling.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-gold/20 flex items-center justify-between">
                  <span className="text-[11px] text-ink-soft">Metodist AI</span>
                  <button
                    type="button"
                    onClick={() => onNavigate("ustoz")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm bg-burgundy text-ivory hover:bg-burgundy-deep transition-colors cursor-pointer"
                  >
                    <span>Murojaat</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="academic-card bg-ivory p-6 rounded-sm border border-gold/30 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-emerald">Shaxsiy jurnal</span>
                  <h4 className="font-serif text-xl font-semibold text-ink mt-1">
                    Filologiya jurnali
                  </h4>
                  <p className="mt-2.5 text-xs text-ink-muted leading-relaxed">
                    Saqlangan so‘zlar, tahlillar va bilim darajangiz (boshlang‘ich, o‘rta, ilg‘or) hisobi.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-gold/20 flex items-center justify-between">
                  <span className="text-[11px] text-ink-soft">Shaxsiy profil</span>
                  <button
                    type="button"
                    onClick={() => onOpenJournal("overview")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm border border-gold/40 text-ink hover:bg-parchment transition-colors cursor-pointer"
                  >
                    <span>Jurnal</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="academic-card bg-ivory p-6 rounded-sm border border-gold/30 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-burgundy">Foydalanuvchi sinovi</span>
                  <h4 className="font-serif text-xl font-semibold text-ink mt-1">
                    4 ta sinov topshirig‘i
                  </h4>
                  <p className="mt-2.5 text-xs text-ink-muted leading-relaxed">
                    O‘quvchilar va o‘qituvchilar uchun amaliy topshiriqlarni sinab ko‘ring va fikringizni yuboring.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-gold/20 flex items-center justify-between">
                  <span className="text-[11px] text-ink-soft">Sinov vositasi</span>
                  <button
                    type="button"
                    onClick={onOpenTestingModal}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm bg-burgundy text-ivory hover:bg-burgundy-deep transition-colors cursor-pointer"
                  >
                    <span>Sinovni boshlash</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 4. DARK DEEP-FOREST MUMTOZ ADABIYOT SECTION */}
      <section
        id="mumtoz-adabiyot"
        className="relative forest-pattern text-ivory overflow-hidden py-20 lg:py-24 border-t border-b border-gold/30"
      >
        <div className="absolute inset-0 pointer-events-none">
          <SafeImage
            src={LIBRARY_HALL_IMAGE}
            alt="Sharqona klassik kutubxona zali"
            className="w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-forest-deep/90 via-forest/85 to-forest-deep/95" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-gold-light tracking-wide mb-2">
                Adabiy meros · XV–XX asrlar
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.7rem] font-semibold text-ivory">
                Mumtoz adabiyot
              </h2>
              <p className="mt-3 text-sm sm:text-base text-ivory/80 leading-relaxed">
                O‘zbek mumtoz so‘z san’ati namoyandalarining merosini ilmiy
                dalillar va adabiy talqinlar ajratilgan holda tadqiq eting.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("literary")}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-sm border border-gold-light/60 text-gold-light hover:bg-gold-light hover:text-forest-deep transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start md:self-auto"
            >
              <span>Adabiyotshunoslikka kirish</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {CLASSICAL_AUTHORS.slice(0, 6).map((author) => (
              <div
                key={author.name}
                className="h-full flex flex-col justify-between p-6 rounded-sm bg-forest-deep/75 border border-gold-light/25 hover:border-gold-light/60 transition-colors duration-200"
              >
                <div className="flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="font-serif text-2xl font-medium text-ivory">
                      {author.name}
                    </h3>
                    <span className="text-xs text-gold-light/90 tabular-nums shrink-0">
                      {author.era}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-ivory/70">
                    {author.keyWorks.join(" · ")}
                  </p>
                  <p className="mt-4 text-sm text-ivory/85 leading-relaxed">
                    {author.contribution}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenLabWithPrefill("literary", author.samplePrompt, "mumtoz")
                  }
                  className="mt-6 pt-3.5 border-t border-gold-light/20 inline-flex items-center justify-between text-xs font-medium text-gold-light hover:text-ivory transition-colors cursor-pointer"
                >
                  <span>Ijodini tahlil qilish</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. ACADEMIC PRINCIPLES & SOURCE DISCLAIMER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch mb-10">
          <div className="h-full p-7 bg-ivory-light border border-emerald/25 rounded-sm space-y-3">
            <div className="w-10 h-10 rounded-sm bg-emerald/10 border border-emerald/25 inline-flex items-center justify-center text-emerald">
              <Scale className="w-5 h-5" strokeWidth={1.6} />
            </div>
            <h3 className="font-serif text-2xl font-semibold text-ink">
              Dalil va talqin aniqligi
            </h3>
            <p className="text-sm text-ink-muted leading-relaxed">
              Tasdiqlangan adabiy-tarixiy faktlar hamda badiiy talqinlar bir-biridan
              qat’iy ajratib ko‘rsatiladi. To‘qima iqtibos va soxta manbalarga yo‘l
              qo‘yilmaydi.
            </p>
          </div>
          <div className="h-full p-7 bg-ivory-light border border-burgundy/25 rounded-sm space-y-3">
            <div className="w-10 h-10 rounded-sm bg-burgundy/10 border border-burgundy/25 inline-flex items-center justify-center text-burgundy">
              <Sparkles className="w-5 h-5" strokeWidth={1.6} />
            </div>
            <h3 className="font-serif text-2xl font-semibold text-ink">
              Adabiy til va imlo me’yori
            </h3>
            <p className="text-sm text-ink-muted leading-relaxed">
              O‘zbek lotin yozuvidagi barcha maxsus harf va belgilar — o‘, g‘, sh,
              ch, ng hamda tutuq belgisi (’) — to‘g‘ri va tabiiy qo‘llanadi.
            </p>
          </div>
          <div className="h-full p-7 bg-ivory-light border border-academic-blue/25 rounded-sm space-y-3">
            <div className="w-10 h-10 rounded-sm bg-academic-blue/10 border border-academic-blue/25 inline-flex items-center justify-center text-academic-blue">
              <ShieldCheck className="w-5 h-5" strokeWidth={1.6} />
            </div>
            <h3 className="font-serif text-2xl font-semibold text-ink">
              Mualliflik huquqi va hurmat
            </h3>
            <p className="text-sm text-ink-muted leading-relaxed">
              Foydalanuvchi she’ri yoki matni ruxsatsiz qayta yozilmaydi, asl ma’no
              saqlanadi va himoyalangan asarlardan faqat zarur qisqa parchalar
              tahlil qilinadi.
            </p>
          </div>
        </div>

        {/* Source Verification Reminder Note */}
        <div className="p-4 rounded-sm bg-parchment border border-gold/40 text-center">
          <p className="font-serif italic text-xs sm:text-sm text-ink-muted">
            «Manbadan tekshiring»: Barcha AI tahlillari, sintaktik qoidalar va lug‘aviy izohlar darslik hamda ilmiy manbalarga muvofiq taqdim etiladi. Natijalarni asl manbalar bilan solishtirib boring.
          </p>
        </div>
      </section>
    </div>
  );
}
