import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileDown,
  History,
  Loader2,
  MessageSquareText,
  Scissors,
  Sparkles,
  Upload,
  AlertCircle,
  XCircle,
} from "lucide-react";
import type { PdfDocumentPayload, SavedAnalysisRecord } from "../../types/filolog";
import type {
  SentenceSyntaxAnalysis,
  StudentSyntaxCheckResult,
  SyntaxTopicId,
  TextbookQaResult,
  TextbookSource,
} from "../../types/syntax";
import {
  DEFAULT_TEXTBOOK_SOURCE,
  SYNTAX_QUICK_EXAMPLES,
  SYNTAX_TOPICS,
} from "../../data/syntaxTextbooks";
import {
  deleteCustomTextbook,
  getAllAvailableSources,
  listCustomTextbooks,
  retrieveRelevantChunks,
  saveCustomTextbook,
  splitIntoSentences,
} from "../../services/textbookStore";
import { useAuth } from "../../context/AuthContext";
import {
  analyzeSentencesWithTextbook,
  askTextbookSource,
  checkStudentSyntaxAnalysis,
} from "../../services/syntaxApi";
import {
  InteractiveSentenceView,
  formatAnalysisPlainText,
} from "./InteractiveSentenceView";
import { TextbookUploadPanel } from "./TextbookUploadPanel";

interface SyntaxLabPageProps {
  records: SavedAnalysisRecord[];
  onBack: () => void;
  onSaveRecord: (
    entry: Omit<SavedAnalysisRecord, "id" | "timestamp" | "isFavorite">
  ) => SavedAnalysisRecord;
  onExportPdf: (payload: PdfDocumentPayload) => void;
  onNotify: (type: "success" | "error" | "info", text: string) => void;
}

type SyntaxTab = "analyze" | "check" | "ask" | "sources";

export function SyntaxLabPage({
  records,
  onBack,
  onSaveRecord,
  onExportPdf,
  onNotify,
}: SyntaxLabPageProps) {
  const { user } = useAuth();
  const [tab, setTab] = useState<SyntaxTab>("analyze");
  const [customSources, setCustomSources] = useState<TextbookSource[]>([]);
  const [activeSourceId, setActiveSourceId] = useState<string>(
    DEFAULT_TEXTBOOK_SOURCE.id
  );
  const [topicId, setTopicId] = useState<SyntaxTopicId>("yigiq_yoyiq");

  // Analyze tab state
  const [inputMode, setInputMode] = useState<"single" | "multi" | "text">("single");
  const [sentenceInput, setSentenceInput] = useState<string>("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResults, setAnalysisResults] = useState<SentenceSyntaxAnalysis[]>([]);
  const [savedKeys, setSavedKeys] = useState<Set<string>>(() => new Set());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Student check tab state
  const [checkSentence, setCheckSentence] = useState("Dadam qo‘li ochiq edilar.");
  const [stuSubject, setStuSubject] = useState("");
  const [stuPredicate, setStuPredicate] = useState("");
  const [stuSecondary, setStuSecondary] = useState("");
  const [stuType, setStuType] = useState<"yig‘iq" | "yoyiq" | "boshqa">("yig‘iq");
  const [stuReasoning, setStuReasoning] = useState("");
  const [checkingStudent, setCheckingStudent] = useState(false);
  const [studentResult, setStudentResult] =
    useState<StudentSyntaxCheckResult | null>(null);

  // Source Q&A tab state
  const [qaQuestion, setQaQuestion] = useState("");
  const [qaLoading, setQaLoading] = useState(false);
  const [qaResult, setQaResult] = useState<TextbookQaResult | null>(null);

  useEffect(() => {
    listCustomTextbooks().then((items) => {
      setCustomSources(items);
    });
  }, [user?.uid]);

  const allSources = useMemo(
    () => getAllAvailableSources(customSources),
    [customSources]
  );

  const activeSource = useMemo(
    () =>
      allSources.find((s) => s.id === activeSourceId) || DEFAULT_TEXTBOOK_SOURCE,
    [allSources, activeSourceId]
  );

  const activeTopic = useMemo(
    () => SYNTAX_TOPICS.find((t) => t.id === topicId) || SYNTAX_TOPICS[0],
    [topicId]
  );

  const syntaxHistory = useMemo(
    () => records.filter((r) => r.mode === "syntax_darslik").slice(0, 10),
    [records]
  );

  const parsedSentencesPreview = useMemo(() => {
    if (inputMode === "single") {
      return sentenceInput.trim() ? [sentenceInput.trim()] : [];
    }
    if (inputMode === "multi") {
      return sentenceInput
        .split(/\n+/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 2)
        .slice(0, 8);
    }
    return splitIntoSentences(sentenceInput).slice(0, 8);
  }, [inputMode, sentenceInput]);

  const buildPdfPayloadForList = (
    list: SentenceSyntaxAnalysis[],
    customTitle?: string
  ): PdfDocumentPayload => ({
    title:
      customTitle ||
      (list.length === 1
        ? `Sintaktik tahlil: ${list[0].sentence.slice(0, 56)}`
        : `Darslik asosida sintaktik tahlil (${list.length} ta gap)`),
    subtitle: `${activeTopic.title} · ${activeSource.shortTitle}`,
    labLabel: "Darslik asosida sintaktik tahlil",
    timestamp: new Date().toISOString(),
    originalText: list.map((a, i) => `${i + 1}. ${a.sentence}`).join("\n"),
    sections: list.map((a, idx) => ({
      heading: `${idx + 1}. ${a.sentence} — [${a.sentenceTypeLabel}]`,
      body: [
        `Grammatik asos: ${a.grammaticalBase}`,
        `Ega: ${
          a.subject.present
            ? `${a.subject.text} (so‘rog‘i: ${a.subject.question}; ${a.subject.partOfSpeech}${a.subject.linkedTo ? `; bog‘langan: ${a.subject.linkedTo}` : ""})`
            : "Yo‘q (egasiz gap)"
        }`,
        `Kesim: ${a.predicate.text} (${a.predicate.type}, ${a.predicate.structure}${a.predicate.question ? `; so‘rog‘i: ${a.predicate.question}` : ""})`,
        `Ikkinchi darajali bo‘laklar: ${
          a.secondaryMembers.length > 0
            ? a.secondaryMembers
                .map(
                  (m) =>
                    `${m.text} — ${m.subtype || m.role} (so‘rog‘i: ${m.question}; bog‘langan: ${m.linkedTo}${m.connectionType ? `; bog‘lanish: ${m.connectionType}` : ""})`
                )
                .join("; ")
            : "Yo‘q"
        }`,
        `Asoslash: ${a.reasoning}`,
        `Grammatik munosabatlar:\n${a.relations.map((r) => `• ${r}`).join("\n")}`,
        `Darslikdagi qoida: ${a.textbookRule}`,
        `Manba: ${a.sourceCitation.sourceTitle} · ${a.sourceCitation.lesson} · ${a.sourceCitation.page}`,
      ].join("\n"),
      accent: a.sourceFound ? "fact" : "uncertain",
    })),
    footerNote:
      "Ushbu sintaktik tahlil tanlangan darslik/o‘quv manbasidagi qoidalar va sahifa ma’lumotlariga tayangan holda shakllantirildi.",
  });

  const handleSaveOne = (a: SentenceSyntaxAnalysis) => {
    const key = `${a.sentence}__${activeSource.id}`;
    const payload = buildPdfPayloadForList([a]);
    onSaveRecord({
      lab: "linguist",
      labLabel: "Darslik asosida sintaktik tahlil",
      mode: "syntax_darslik",
      title: `${a.sentenceTypeLabel}: ${a.sentence.slice(0, 62)}`,
      inputPreview: a.sentence.slice(0, 120),
      inputText: a.sentence,
      copyText: formatAnalysisPlainText(a),
      pdfPayload: payload,
    });
    setSavedKeys((prev) => new Set(prev).add(key));
    onNotify("success", "Sintaktik tahlil tarixga saqlandi.");
  };

  const handleRunAnalysis = async (overrideSentences?: string[]) => {
    const targetList = overrideSentences ?? parsedSentencesPreview;
    if (targetList.length === 0) {
      onNotify("error", "Iltimos, tahlil qilish uchun kamida bitta gap kiriting.");
      return;
    }

    setErrorMsg(null);
    setAnalyzing(true);
    try {
      const relevantChunks = retrieveRelevantChunks(
        activeSource,
        topicId,
        targetList.join(" "),
        10
      );
      const data = await analyzeSentencesWithTextbook({
        sentences: targetList,
        topicId,
        topicTitle: `${activeTopic.lessonRef}: ${activeTopic.title}`,
        sourceId: activeSource.id,
        sourceTitle: activeSource.title,
        sourceChunks: relevantChunks,
      });
      setAnalysisResults(data.results || []);
      if ((data.results || []).length > 0) {
        onSaveRecord({
          lab: "linguist",
          labLabel: "Darslik asosida sintaktik tahlil",
          mode: "syntax_darslik",
          title:
            data.results.length === 1
              ? `${data.results[0].sentenceTypeLabel}: ${data.results[0].sentence.slice(0, 60)}`
              : `${data.results.length} ta gap tahlili (${activeTopic.shortTitle})`,
          inputPreview: targetList[0].slice(0, 120),
          inputText: targetList.join("\n"),
          copyText: data.results.map(formatAnalysisPlainText).join("\n\n---\n\n"),
          pdfPayload: buildPdfPayloadForList(data.results),
        });
        onNotify(
          "success",
          `${data.results.length} ta gap «${activeSource.shortTitle}» asosida tahlil qilindi.`
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Sintaktik tahlil bajarilmadi.";
      setErrorMsg(msg);
      onNotify("error", msg);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCheckStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkSentence.trim()) {
      onNotify("error", "Iltimos, tekshiriladigan gapni kiriting.");
      return;
    }
    setCheckingStudent(true);
    setErrorMsg(null);
    try {
      const relevantChunks = retrieveRelevantChunks(
        activeSource,
        topicId,
        `${checkSentence} ${stuSubject} ${stuPredicate}`,
        10
      );
      const res = await checkStudentSyntaxAnalysis({
        sentence: checkSentence.trim(),
        topicId,
        topicTitle: `${activeTopic.lessonRef}: ${activeTopic.title}`,
        sourceTitle: activeSource.title,
        sourceChunks: relevantChunks,
        studentAnalysis: {
          subject: stuSubject.trim(),
          predicate: stuPredicate.trim(),
          secondaryMembers: stuSecondary.trim(),
          sentenceType: stuType,
          reasoning: stuReasoning.trim(),
        },
      });
      setStudentResult(res);
      onNotify("success", "O‘z tahlilingiz darslik asosida tekshirildi.");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Tekshirishda xatolik yuz berdi.";
      setErrorMsg(msg);
      onNotify("error", msg);
    } finally {
      setCheckingStudent(false);
    }
  };

  const handleAskSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qaQuestion.trim()) {
      onNotify("error", "Iltimos, manba bo‘yicha savolingizni kiriting.");
      return;
    }
    setQaLoading(true);
    setErrorMsg(null);
    try {
      const relevantChunks = retrieveRelevantChunks(
        activeSource,
        topicId,
        qaQuestion,
        8
      );
      const res = await askTextbookSource({
        question: qaQuestion.trim(),
        sourceTitle: activeSource.title,
        sourceChunks: relevantChunks,
      });
      setQaResult(res);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Manbadan javob olib bo‘lmadi.";
      setErrorMsg(msg);
      onNotify("error", msg);
    } finally {
      setQaLoading(false);
    }
  };

  const handleAddSource = async (source: TextbookSource) => {
    await saveCustomTextbook(source);
    setCustomSources((prev) => [source, ...prev.filter((s) => s.id !== source.id)]);
  };

  const handleDeleteSource = async (id: string) => {
    await deleteCustomTextbook(id);
    setCustomSources((prev) => prev.filter((s) => s.id !== id));
    if (activeSourceId === id) {
      setActiveSourceId(DEFAULT_TEXTBOOK_SOURCE.id);
    }
    onNotify("info", "Yuklangan manba o‘chirildi.");
  };

  return (
    <div className="paper-texture min-h-[calc(100vh-5rem)] pb-20">
      {/* Deep Forest Academic Hero Header */}
      <section className="forest-pattern text-ivory border-b border-gold/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-medium text-gold-light hover:text-ivory transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Bosh sahifaga qaytish</span>
          </button>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl space-y-3">
              <p className="text-xs font-medium text-gold-light tracking-wide">
                Professional sintaksis moduli · Manbaga asoslangan tahlil
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.9rem] font-semibold leading-tight text-ivory">
                Darslik asosida sintaktik tahlil
              </h1>
              <p className="text-sm sm:text-base text-ivory/82 leading-relaxed">
                Ona tili darsliklari, qo‘llanmalar va o‘quv adabiyotlariga tayangan
                holda gaplarni 8 bosqichda tahlil qiling. Har bir xulosa darslik
                qoidasi va sahifasi bilan asoslanadi.
              </p>
            </div>

            {/* Active Textbook Selector */}
            <div className="w-full lg:w-80 shrink-0 p-4 rounded-sm bg-forest-deep/85 border border-gold-light/35 space-y-2">
              <label
                htmlFor="syntax-source-select"
                className="block text-[11px] font-medium text-gold-light uppercase tracking-wide"
              >
                Faol darslik / manba
              </label>
              <select
                id="syntax-source-select"
                value={activeSource.id}
                onChange={(e) => setActiveSourceId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-sm bg-ivory text-ink border border-gold/40 focus:outline-none focus:ring-2 focus:ring-gold"
              >
                {allSources.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.shortTitle} ({s.chunks.length} bo‘lim)
                  </option>
                ))}
              </select>
              <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-ivory/80">
                <button
                  type="button"
                  onClick={() => setTab("sources")}
                  className="inline-flex items-center gap-1 text-gold-light hover:text-ivory cursor-pointer"
                >
                  <Upload className="w-3 h-3" />
                  <span>Manba yuklash</span>
                </button>
              </div>
            </div>
          </div>

          {/* Extensible Topic Registry Strip */}
          <div className="pt-2">
            <p className="text-[11px] text-ivory/70 mb-2">
              O‘quv mavzusi (kengaytiriladigan sintaksis arxitekturasi):
            </p>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {SYNTAX_TOPICS.map((t) => {
                const selected = t.id === topicId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTopicId(t.id)}
                    className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-sm border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selected
                        ? "bg-gold text-forest-deep border-gold font-semibold"
                        : "bg-forest-deep/60 text-ivory/85 border-gold-light/25 hover:border-gold-light/60"
                    }`}
                  >
                    <span>{t.shortTitle}</span>
                    <span className="ml-1.5 opacity-75 text-[10px]">
                      {t.lessonRef}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Workspace */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Selected Topic Context Card */}
        <div className="p-4 sm:p-5 rounded-sm bg-ivory-light border border-gold/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-forest">
              Tanlangan mavzu: {activeTopic.lessonRef} — {activeTopic.title} (
              {activeTopic.defaultPage})
              {!activeTopic.isPrimaryActive && (
                <span className="ml-2 text-gold-text font-normal">
                  · Darslik qoidasi asosida qo‘llab-quvvatlanadi
                </span>
              )}
            </p>
            <p className="text-xs sm:text-sm text-ink-muted">
              {activeTopic.summary}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-gold/30 pb-3">
          {[
            { id: "analyze" as const, label: "Sintaktik tahlil", icon: Sparkles },
            {
              id: "check" as const,
              label: "O‘z tahlilimni tekshirish",
              icon: ClipboardCheck,
            },
            {
              id: "ask" as const,
              label: "Manba bilan savol-javob",
              icon: MessageSquareText,
            },
            {
              id: "sources" as const,
              label: `Yuklangan manbalar (${allSources.length})`,
              icon: BookOpen,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-xs sm:text-sm font-medium rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-forest text-ivory border-forest"
                    : "bg-ivory-light text-ink-muted border-gold/30 hover:bg-parchment/70 hover:text-ink"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {errorMsg && (
          <div className="p-4 rounded-sm border border-burgundy/40 bg-burgundy/[0.06] text-sm text-burgundy flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* TAB 1: ANALYZE */}
        {tab === "analyze" && (
          <div className="space-y-8">
            <div className="rounded-sm border border-gold/35 bg-ivory-light p-5 sm:p-7 space-y-5">
              {/* Input Mode Switch */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: "single" as const, label: "Bitta gap" },
                    { id: "multi" as const, label: "Bir nechta gap (har qatorda)" },
                    { id: "text" as const, label: "Matndan avtomatik ajratish" },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setInputMode(m.id)}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-sm border transition-colors cursor-pointer ${
                        inputMode === m.id
                          ? "bg-gold/25 text-ink border-gold-deep/60"
                          : "bg-ivory text-ink-muted border-gold/25 hover:bg-parchment/60"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                {inputMode === "text" && parsedSentencesPreview.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-forest">
                    <Scissors className="w-3.5 h-3.5" />
                    <span>{parsedSentencesPreview.length} ta gap ajratildi</span>
                  </span>
                )}
              </div>

              <div>
                <label
                  htmlFor="syntax-sentence-input"
                  className="block text-xs font-semibold text-ink mb-2"
                >
                  {inputMode === "single"
                    ? "Tahlil qilinadigan gapni kiriting:"
                    : inputMode === "multi"
                      ? "Har bir qatorga alohida gap kiriting (maksimal 8 ta):"
                      : "Matnni joylashtiring — gaplar avtomatik ajratilib ketma-ket tahlil qilinadi:"}
                </label>
                <textarea
                  id="syntax-sentence-input"
                  rows={inputMode === "single" ? 2 : 5}
                  value={sentenceInput}
                  onChange={(e) => setSentenceInput(e.target.value)}
                  placeholder={
                    inputMode === "single"
                      ? "Masalan: Dadam qo‘li ochiq edilar.  yoki  Erta bahorda gulzorlar ochildi."
                      : inputMode === "multi"
                        ? "Men — o‘qituvchi.\nGapirishni bilish talentdir.\nErta bahorda daraxtlar gulladi."
                        : "O‘zbek tili boy va go‘zal tildir. Mutolaa insonni bilimdonlik sari yetaklaydi. Men — o‘qituvchi."
                  }
                  className="w-full px-4 py-3 text-base font-serif rounded-sm border border-gold/40 bg-ivory text-ink placeholder:text-ink-soft/70 focus:outline-none focus:ring-2 focus:ring-forest/40 leading-relaxed"
                />
              </div>

              {/* Preview split sentences when in multi/text mode */}
              {inputMode !== "single" && parsedSentencesPreview.length > 0 && (
                <div className="p-3.5 rounded-sm bg-ivory border border-gold/25 space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">
                    Tahlilga yuboriladigan gaplar ({parsedSentencesPreview.length}):
                  </p>
                  <ol className="list-decimal list-inside space-y-1 text-xs text-ink-muted">
                    {parsedSentencesPreview.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={analyzing || parsedSentencesPreview.length === 0}
                    onClick={() => handleRunAnalysis()}
                    className="inline-flex items-center gap-2 px-6 py-2.5 min-h-[44px] text-sm font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft disabled:opacity-55 transition-colors cursor-pointer"
                  >
                    {analyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-gold-light" />
                        <span>Darslik asosida tahlil qilinmoqda…</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-gold-light" />
                        <span>Tahlil qilish</span>
                      </>
                    )}
                  </button>

                  {analysisResults.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onExportPdf(buildPdfPayloadForList(analysisResults))
                      }
                      className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-medium rounded-sm border border-gold/55 bg-ivory text-ink hover:bg-parchment transition-colors cursor-pointer"
                    >
                      <FileDown className="w-4 h-4 text-forest" />
                      <span>Barchasini PDF qilish</span>
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-ink-soft">
                  Faol manba: <strong className="text-ink">{activeSource.shortTitle}</strong>
                </p>
              </div>

              {/* Quick Textbook Examples */}
              <div className="pt-4 border-t border-gold/20 space-y-2.5">
                <p className="text-xs font-medium text-ink-soft">
                  51-dars va murakkab namunalar (bosib sinab ko‘ring):
                </p>
                <div className="flex flex-wrap gap-2">
                  {SYNTAX_QUICK_EXAMPLES.map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      title={`${ex.sourceNote} — ${ex.hint}`}
                      onClick={() => {
                        setInputMode("single");
                        setSentenceInput(ex.sentence);
                      }}
                      className="px-3 py-1.5 text-xs rounded-sm border border-gold/30 bg-ivory hover:border-forest/50 hover:bg-forest/[0.05] text-ink transition-colors cursor-pointer text-left"
                    >
                      <span className="font-serif font-semibold">{ex.sentence}</span>
                      <span className="ml-1.5 text-[10px] text-ink-soft">
                        {ex.category === "murakkab" ? "· murakkab" : ex.category === "yigiq" ? "· yig‘iq" : ""}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Results */}
            {analysisResults.length > 0 && (
              <div className="space-y-6">
                {analysisResults.map((res, idx) => {
                  const key = `${res.sentence}__${activeSource.id}`;
                  return (
                    <InteractiveSentenceView
                      key={`${res.sentence}-${idx}`}
                      analysis={res}
                      index={analysisResults.length > 1 ? idx : undefined}
                      pdfUrl={activeSource.pdfUrl}
                      isSaved={savedKeys.has(key)}
                      onSaveToArchive={() => handleSaveOne(res)}
                      onCopyText={(txt) => {
                        navigator.clipboard?.writeText(txt).catch(() => {});
                        onNotify("success", "Tahlil matni nusxalandi.");
                      }}
                      onExportPdf={() =>
                        onExportPdf(buildPdfPayloadForList([res]))
                      }
                    />
                  );
                })}
              </div>
            )}

            {/* Recent Syntax History */}
            {syntaxHistory.length > 0 && (
              <div className="rounded-sm border border-gold/30 bg-ivory-light p-5 sm:p-6 space-y-3">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-forest" />
                  <h3 className="font-serif text-2xl font-semibold text-ink">
                    Yaqinda qilingan sintaktik tahlillar
                  </h3>
                </div>
                <div className="divide-y divide-gold/20">
                  {syntaxHistory.slice(0, 6).map((rec) => (
                    <div
                      key={rec.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink truncate">
                          {rec.title}
                        </p>
                        <p className="text-[11px] text-ink-soft">
                          {new Date(rec.timestamp).toLocaleString("uz-UZ")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setInputMode(
                              rec.inputText.includes("\n") ? "multi" : "single"
                            );
                            setSentenceInput(rec.inputText);
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="px-3 py-1 text-xs rounded-sm border border-gold/35 bg-ivory text-ink hover:bg-parchment cursor-pointer"
                        >
                          Qayta ochish
                        </button>
                        <button
                          type="button"
                          onClick={() => onExportPdf(rec.pdfPayload)}
                          className="px-3 py-1 text-xs rounded-sm bg-forest text-ivory hover:bg-forest-soft cursor-pointer"
                        >
                          PDF
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: STUDENT SELF-CHECK */}
        {tab === "check" && (
          <div className="space-y-6">
            <form
              onSubmit={handleCheckStudent}
              className="rounded-sm border border-gold/35 bg-ivory-light p-5 sm:p-7 space-y-5"
            >
              <div>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
                  O‘z tahlilingizni tekshirtiring
                </h2>
                <p className="text-sm text-ink-muted mt-1">
                  Gapni mustaqil tahlil qilib yozing — tizim xatolarni topib, nima
                  sababdan xato ekanini {activeSource.shortTitle} qoidalari asosida
                  tushuntiradi.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Tahlil qilinayotgan gap
                </label>
                <input
                  type="text"
                  value={checkSentence}
                  onChange={(e) => setCheckSentence(e.target.value)}
                  className="w-full px-4 py-2.5 text-base font-serif rounded-sm border border-gold/40 bg-ivory text-ink focus:outline-none focus:ring-2 focus:ring-forest/40"
                  placeholder="Masalan: Dadam qo‘li ochiq edilar."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1.5">
                    Siz topgan EGA
                  </label>
                  <input
                    type="text"
                    value={stuSubject}
                    onChange={(e) => setStuSubject(e.target.value)}
                    placeholder="Masalan: Dadam (egasiz bo‘lsa: yo‘q)"
                    className="w-full px-3.5 py-2 text-sm rounded-sm border border-gold/35 bg-ivory text-ink focus:outline-none focus:ring-2 focus:ring-forest/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1.5">
                    Siz topgan KESIM
                  </label>
                  <input
                    type="text"
                    value={stuPredicate}
                    onChange={(e) => setStuPredicate(e.target.value)}
                    placeholder="Masalan: qo‘li ochiq edilar"
                    className="w-full px-3.5 py-2 text-sm rounded-sm border border-gold/35 bg-ivory text-ink focus:outline-none focus:ring-2 focus:ring-forest/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1.5">
                    Ikkinchi darajali bo‘laklar (aniqlovchi, to‘ldiruvchi, hol)
                  </label>
                  <input
                    type="text"
                    value={stuSecondary}
                    onChange={(e) => setStuSecondary(e.target.value)}
                    placeholder="Masalan: yo‘q  yoki  Erta bahorda — payt holi"
                    className="w-full px-3.5 py-2 text-sm rounded-sm border border-gold/35 bg-ivory text-ink focus:outline-none focus:ring-2 focus:ring-forest/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1.5">
                    Gap turi
                  </label>
                  <select
                    value={stuType}
                    onChange={(e) =>
                      setStuType(e.target.value as "yig‘iq" | "yoyiq" | "boshqa")
                    }
                    className="w-full px-3.5 py-2 text-sm rounded-sm border border-gold/35 bg-ivory text-ink focus:outline-none focus:ring-2 focus:ring-forest/40"
                  >
                    <option value="yig‘iq">Yig‘iq gap</option>
                    <option value="yoyiq">Yoyiq gap</option>
                    <option value="boshqa">Qo‘shma gap / boshqa tur</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Nima sababdan shunday deb hisoblaysiz? (ixtiyoriy izoh)
                </label>
                <textarea
                  rows={2}
                  value={stuReasoning}
                  onChange={(e) => setStuReasoning(e.target.value)}
                  placeholder="Masalan: 4 ta so‘z bo‘lgani uchun yoyiq deb o‘yladim..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-sm border border-gold/35 bg-ivory text-ink focus:outline-none focus:ring-2 focus:ring-forest/40"
                />
              </div>

              <button
                type="submit"
                disabled={checkingStudent}
                className="inline-flex items-center gap-2 px-6 py-2.5 min-h-[44px] text-sm font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft disabled:opacity-60 transition-colors cursor-pointer"
              >
                {checkingStudent ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-gold-light" />
                    <span>Tekshirilmoqda…</span>
                  </>
                ) : (
                  <>
                    <ClipboardCheck className="w-4 h-4 text-gold-light" />
                    <span>Tahlilimni tekshirish</span>
                  </>
                )}
              </button>
            </form>

            {studentResult && (
              <div className="space-y-6">
                <div className="rounded-sm border border-gold/35 bg-ivory-light p-5 sm:p-7 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gold/25">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-forest">
                        Tekshiruv xulosasi
                      </p>
                      <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-ink mt-1">
                        {studentResult.scoreLabel}
                      </h3>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-sm border self-start sm:self-auto ${
                        studentResult.overallStatus === "correct"
                          ? "bg-emerald/12 text-emerald border-emerald/40"
                          : studentResult.overallStatus === "partial"
                            ? "bg-gold/20 text-ink border-gold-deep/50"
                            : "bg-burgundy/12 text-burgundy border-burgundy/40"
                      }`}
                    >
                      {studentResult.overallStatus === "correct" ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : studentResult.overallStatus === "partial" ? (
                        <AlertCircle className="w-4 h-4" />
                      ) : (
                        <XCircle className="w-4 h-4" />
                      )}
                      <span>
                        {studentResult.overallStatus === "correct"
                          ? "To‘g‘ri"
                          : studentResult.overallStatus === "partial"
                            ? "Qisman to‘g‘ri"
                            : "Xatolar mavjud"}
                      </span>
                    </span>
                  </div>

                  <p className="text-sm text-ink leading-relaxed">
                    {studentResult.summary}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {studentResult.feedbackItems.map((item, i) => (
                      <div
                        key={i}
                        className={`p-4 rounded-sm border ${
                          item.status === "correct"
                            ? "border-emerald/35 bg-emerald/[0.04]"
                            : item.status === "partial"
                              ? "border-gold/50 bg-gold/[0.08]"
                              : "border-burgundy/35 bg-burgundy/[0.05]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-xs font-semibold uppercase tracking-wide text-ink">
                            {item.partName}
                          </span>
                          <span className="text-[11px] font-medium text-ink-muted">
                            {item.status === "correct"
                              ? "✓ To‘g‘ri"
                              : item.status === "partial"
                                ? "△ Aniqlik kerak"
                                : "✕ Xato"}
                          </span>
                        </div>
                        <p className="text-xs text-ink-soft">
                          <strong>Sizniki:</strong> {item.studentValue}
                        </p>
                        <p className="text-xs text-ink mt-0.5">
                          <strong>To‘g‘ri javob:</strong> {item.expectedValue}
                        </p>
                        <p className="text-xs text-ink-muted mt-2 leading-relaxed">
                          {item.explanation}
                        </p>
                      </div>
                    ))}
                  </div>

                  {studentResult.mistakes.length > 0 && (
                    <div className="p-4 rounded-sm border border-burgundy/30 bg-burgundy/[0.04] space-y-1.5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-burgundy">
                        E’tibor berish kerak bo‘lgan xatolar
                      </p>
                      <ul className="list-disc list-inside text-sm text-ink space-y-1">
                        {studentResult.mistakes.map((m, i) => (
                          <li key={i}>{m}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <p className="text-xs font-serif italic text-forest">
                    {studentResult.encouragement}
                  </p>
                </div>

                <InteractiveSentenceView
                  analysis={studentResult.referenceAnalysis}
                  pdfUrl={activeSource.pdfUrl}
                  onExportPdf={() =>
                    onExportPdf(
                      buildPdfPayloadForList(
                        [studentResult.referenceAnalysis],
                        `Tekshirilgan tahlil: ${studentResult.sentence.slice(0, 48)}`
                      )
                    )
                  }
                />
              </div>
            )}
          </div>
        )}

        {/* TAB 3: SOURCE Q&A */}
        {tab === "ask" && (
          <div className="space-y-6">
            <form
              onSubmit={handleAskSource}
              className="rounded-sm border border-gold/35 bg-ivory-light p-5 sm:p-7 space-y-4"
            >
              <div>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
                  Tanlangan manba bo‘yicha savol-javob
                </h2>
                <p className="text-sm text-ink-muted mt-1">
                  Savolga faqat <strong>{activeSource.shortTitle}</strong> ichida
                  mavjud qoidalar asosida javob beriladi. Manbada topilmasa, buni
                  ochiq aytamiz.
                </p>
              </div>
              <textarea
                rows={3}
                value={qaQuestion}
                onChange={(e) => setQaQuestion(e.target.value)}
                placeholder="Masalan: 8-sinf Ona tili darsligida yig‘iq gap qanday ta’riflangan?"
                className="w-full px-4 py-3 text-sm sm:text-base rounded-sm border border-gold/40 bg-ivory text-ink focus:outline-none focus:ring-2 focus:ring-forest/40"
              />
              <div className="flex flex-wrap gap-2">
                {[
                  "Yig‘iq gap qanday ta’riflangan?",
                  "Murakkab kesim ibora bilan ifodalansa gap yoyiq bo‘ladimi?",
                  "To‘ldiruvchi va hol o‘rtasidagi farq nima?",
                ].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setQaQuestion(q)}
                    className="px-3 py-1.5 text-xs rounded-sm border border-gold/30 bg-ivory text-ink-muted hover:text-ink hover:bg-parchment/70 cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                disabled={qaLoading}
                className="inline-flex items-center gap-2 px-6 py-2.5 min-h-[42px] text-sm font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft disabled:opacity-60 transition-colors cursor-pointer"
              >
                {qaLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-gold-light" />
                    <span>Manbadan qidirilmoqda…</span>
                  </>
                ) : (
                  <>
                    <MessageSquareText className="w-4 h-4 text-gold-light" />
                    <span>Manbadan javob olish</span>
                  </>
                )}
              </button>
            </form>

            {qaResult && (
              <div
                className={`rounded-sm border p-5 sm:p-7 space-y-4 ${
                  qaResult.foundInSource
                    ? "border-forest/35 bg-ivory-light"
                    : "border-burgundy/40 bg-burgundy/[0.04]"
                }`}
              >
                <div className="flex items-center gap-2">
                  {qaResult.foundInSource ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-burgundy" />
                  )}
                  <h3 className="font-serif text-2xl font-semibold text-ink">
                    {qaResult.foundInSource
                      ? "Manbada tasdiqlangan javob"
                      : "Tanlangan manbada ma’lumot topilmadi"}
                  </h3>
                </div>
                <p className="text-sm sm:text-base text-ink leading-relaxed">
                  {qaResult.answer}
                </p>
                {qaResult.exactQuotes.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-forest">
                      Manbadan aniq iqtiboslar:
                    </p>
                    {qaResult.exactQuotes.map((q, i) => (
                      <blockquote
                        key={i}
                        className="pl-4 py-2 border-l-2 border-gold bg-ivory/75 font-serif text-base text-ink italic"
                      >
                        «{q}»
                      </blockquote>
                    ))}
                  </div>
                )}
                {qaResult.citations.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {qaResult.citations.map((c, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 text-xs rounded-sm border border-forest/25 bg-forest/[0.06] text-forest"
                      >
                        {c.sourceTitle} · {c.lesson} · {c.page}
                      </span>
                    ))}
                  </div>
                )}
                {qaResult.missingNote && (
                  <p className="text-xs text-burgundy italic">
                    {qaResult.missingNote}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: UPLOADED SOURCES */}
        {tab === "sources" && (
          <TextbookUploadPanel
            sources={allSources}
            activeSourceId={activeSource.id}
            onSelectSource={setActiveSourceId}
            onAddSource={handleAddSource}
            onDeleteSource={handleDeleteSource}
            onNotify={onNotify}
          />
        )}
      </div>
    </div>
  );
}
