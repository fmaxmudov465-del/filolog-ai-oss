import { useState } from "react";
import {
  ArrowLeft,
  GraduationCap,
  Scale,
  AlertTriangle,
  BookMarked,
  RotateCcw,
  ArrowRight,
} from "lucide-react";
import type {
  FollowUpMessage,
  PdfDocumentPayload,
  SavedAnalysisRecord,
  UstozResult,
} from "../../types/filolog";
import { askUstoz } from "../../services/filologApi";
import {
  CopyButton,
  FavoriteButton,
  OrnamentalDivider,
  PdfExportButton,
} from "../Ornament";
import { LabEmpty, LabError, LabLoading, SessionFollowUp } from "../LabChrome";

const USTOZ_FIELDS = [
  "Tilshunoslik savoli",
  "Adabiyotshunoslik",
  "Mumtoz matnshunoslik",
  "Adabiyot nazariyasi",
  "Imlo va tahrir",
];

const QUICK_QUESTIONS = [
  {
    field: "Tilshunoslik savoli",
    question:
      "O‘zbek tilida lug‘aviy shakl yasovchi va sintaktik shakl yasovchi qo‘shimchalarning farqi nima?",
  },
  {
    field: "Adabiyot nazariyasi",
    question:
      "Mumtoz adabiyotda istiora, tashbeh va majoz san’atlarini qanday farqlash mumkin?",
  },
  {
    field: "Mumtoz matnshunoslik",
    question:
      "Aruz vaznidagi «bahr» va «rukn» tushunchalarini sodda ilmiy tilda tushuntiring.",
  },
  {
    field: "Imlo va tahrir",
    question:
      "O‘zbek lotin yozuvida tutuq belgisi (’) qaysi holatlarda qo‘yiladi va nima uchun u o‘/g‘ belgisidan farq qiladi?",
  },
];

interface UstozLabProps {
  onBack: () => void;
  onSaveRecord: (
    entry: Omit<SavedAnalysisRecord, "id" | "timestamp" | "isFavorite">
  ) => SavedAnalysisRecord;
  onToggleFavoriteRecord: (id: string) => void;
  favoriteIds: Set<string>;
  onExportPdf: (payload: PdfDocumentPayload) => void;
  onNotify: (type: "success" | "error" | "info", text: string) => void;
}

export function UstozLab({
  onBack,
  onSaveRecord,
  onToggleFavoriteRecord,
  favoriteIds,
  onExportPdf,
  onNotify,
}: UstozLabProps) {
  const [field, setField] = useState(USTOZ_FIELDS[0]);
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<UstozResult | null>(null);
  const [savedRecordId, setSavedRecordId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [followUps, setFollowUps] = useState<FollowUpMessage[]>([]);

  const buildPdfPayload = (
    res: UstozResult,
    q: string
  ): PdfDocumentPayload => ({
    title: res.title,
    subtitle: `${res.field} · Ustozdan so‘rang`,
    labLabel: "Ustozdan so‘rang — Ilmiy maslahatchi",
    timestamp: new Date().toISOString(),
    originalText: q,
    sections: [
      { heading: "Ilmiy ta’rif", body: res.definition },
      { heading: "Batafsil tushuntirish", body: res.explanation },
      ...(res.examples.length
        ? [
            {
              heading: "Misollar va izohlar",
              items: res.examples.map(
                (e) => `[${e.label}] ${e.text} — ${e.commentary}`
              ),
            },
          ]
        : []),
      ...(res.verifiedFacts.length
        ? [
            {
              heading: "Ilmiy dalillar (AI, tekshiring)",
              items: res.verifiedFacts,
              accent: "fact" as const,
            },
          ]
        : []),
      ...(res.interpretations.length
        ? [
            {
              heading: "Nazariy yondashuvlar va talqinlar",
              items: res.interpretations,
              accent: "interpretation" as const,
            },
          ]
        : []),
      ...(res.uncertainInfo.length
        ? [
            {
              heading: "Bahsli va noaniq ma’lumotlar",
              items: res.uncertainInfo,
              accent: "uncertain" as const,
            },
          ]
        : []),
      ...(res.references.length
        ? [
            {
              heading: "Ishonchli manbalar yo‘nalishi",
              items: res.references.map(
                (r) => `${r.title} (${r.type}) — ${r.note}`
              ),
            },
          ]
        : []),
    ],
    footerNote:
      "FILOLOG AI — Uydirma manba va sahifa raqamlarisiz akademik javob.",
  });

  const buildCopyText = (res: UstozResult) =>
    [
      res.title,
      `Yo‘nalish: ${res.field}`,
      "",
      `TA’RIF:\n${res.definition}`,
      "",
      `TUSHUNTIRISH:\n${res.explanation}`,
      res.examples.length
        ? `\nMISOLLAR:\n${res.examples
            .map((e) => `• [${e.label}] ${e.text} — ${e.commentary}`)
            .join("\n")}`
        : "",
      res.verifiedFacts.length
        ? `\nILMIY DALILLAR (AI, tekshiring):\n${res.verifiedFacts
            .map((f) => `• ${f}`)
            .join("\n")}`
        : "",
      res.interpretations.length
        ? `\nTALQINLAR:\n${res.interpretations.map((i) => `• ${i}`).join("\n")}`
        : "",
      res.uncertainInfo.length
        ? `\nBAHsLI / NOANIQ JIHATLAR:\n${res.uncertainInfo
            .map((u) => `• ${u}`)
            .join("\n")}`
        : "",
      res.references.length
        ? `\nMANBALAR:\n${res.references
            .map((r) => `• ${r.title} (${r.type}) — ${r.note}`)
            .join("\n")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

  const handleAsk = async (overrideQ?: string, overrideField?: string) => {
    const targetQ = (overrideQ ?? question).trim();
    const targetField = overrideField ?? field;
    if (!targetQ) {
      const msg = "Iltimos, o‘z ilmiy savolingizni kiriting.";
      setError(msg);
      onNotify("error", msg);
      return;
    }
    if (overrideQ) setQuestion(overrideQ);
    if (overrideField) setField(overrideField);
    setError(null);
    setLoading(true);
    setFollowUps([]);
    onNotify("info", "Ustoz savolingizni ilmiy jihatdan o‘rganmoqda...");
    try {
      const data = await askUstoz({ question: targetQ, field: targetField });
      setResult(data);
      const pdfPayload = buildPdfPayload(data, targetQ);
      const saved = onSaveRecord({
        lab: "ustoz",
        labLabel: "Ustozdan so‘rang",
        mode: targetField,
        title: data.title,
        inputPreview: targetQ.slice(0, 140),
        inputText: targetQ,
        copyText: buildCopyText(data),
        pdfPayload,
      });
      setSavedRecordId(saved.id);
      onNotify("success", "Akademik javob tayyorlandi va tarixga saqlandi.");
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Ustozdan javob olishda xatolik yuz berdi.";
      setError(msg);
      onNotify("error", msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="paper-texture min-h-[calc(100vh-5rem)] pb-20 animate-view-enter">
      {/* Sub-header */}
      <div className="border-b border-gold/25 bg-parchment/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-forest transition-colors cursor-pointer min-h-[36px]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Bosh sahifa</span>
          </button>
          <span className="text-xs text-burgundy font-medium">
            Ilmiy-metodik maslahatchi
          </span>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-8">
        {/* Hero Title */}
        <header className="border-b border-gold/30 pb-6 max-w-3xl">
          <p className="text-xs font-medium text-burgundy mb-2">
            Ta’rif · Tushuntirish · Misollar · Manbalar
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-ink">
            Ustozdan so‘rang
          </h1>
          <p className="mt-3 text-base text-ink-muted leading-relaxed">
            O‘zbek tilshunosligi, adabiyot nazariyasi, mumtoz matnshunoslik yoki
            imlo qoidalari bo‘yicha ilmiy savol bering. Har bir javobda
            ilmiy dalil, nazariy talqin va bahsli jihatlar alohida
            ajratib beriladi.
          </p>
        </header>

        {/* Ask Form */}
        <section className="bg-ivory-light border border-gold/35 rounded-sm p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Fan yo‘nalishi">
            {USTOZ_FIELDS.map((f) => (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={field === f}
                onClick={() => setField(f)}
                className={`px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-medium rounded-sm border transition-colors cursor-pointer ${
                  field === f
                    ? "bg-forest text-ivory border-forest"
                    : "bg-ivory text-ink-muted border-gold/30 hover:border-gold hover:text-ink"
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="ustoz-question"
                className="font-serif text-xl font-medium text-ink"
              >
                Ilmiy savolingiz
              </label>
              {question && (
                <button
                  type="button"
                  onClick={() => {
                    setQuestion("");
                    setResult(null);
                    setError(null);
                    setFollowUps([]);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-burgundy hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Tozalash</span>
                </button>
              )}
            </div>
            <textarea
              id="ustoz-question"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              rows={4}
              placeholder="Masalan: O‘zbek tilida qaysi holatlarda ergash gap bosh gapdan vergul bilan ajratiladi?"
              className="w-full p-4 text-base bg-ivory border border-gold/30 rounded-sm text-ink placeholder:text-ink-soft focus:border-forest focus:outline-none leading-relaxed resize-y"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-ink-soft">
              Faqat ishonchli manbalar · Uydirma sahifa raqami va iqtiboslarsiz
            </p>
            <button
              type="button"
              onClick={() => handleAsk()}
              disabled={loading}
              className="inline-flex items-center gap-2 px-7 py-3 min-h-[44px] text-sm font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft transition-colors cursor-pointer disabled:opacity-60"
            >
              <GraduationCap className="w-4 h-4" />
              <span>{loading ? "Javob tayyorlanmoqda..." : "Savol berish"}</span>
            </button>
          </div>
        </section>

        {/* Quick Starter Questions */}
        {!result && !loading && (
          <section className="space-y-3">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Namuna savollar
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q.question}
                  type="button"
                  onClick={() => handleAsk(q.question, q.field)}
                  className="text-left p-5 bg-ivory-light border border-gold/25 rounded-sm hover:border-gold hover:bg-parchment/45 transition-colors cursor-pointer group"
                >
                  <p className="text-xs font-medium text-burgundy mb-1.5">
                    {q.field}
                  </p>
                  <p className="text-sm text-ink leading-relaxed">
                    {q.question}
                  </p>
                  <p className="mt-3 text-xs font-medium text-forest inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                    <span>So‘rash</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}

        {error && <LabError message={error} />}
        {loading && (
          <LabLoading message="Ta’rif, dalillar, misollar va manbalar tizimlashtirilmoqda..." />
        )}

        {!loading && !result && (
          <LabEmpty
            title="Ilmiy maslahat olishga tayyor"
            description="Yuqoridagi maydonga istalgan filologik savolingizni yozing yoki namuna savollardan birini tanlang."
          />
        )}

        {/* Structured Academic Answer */}
        {!loading && result && (
          <article className="bg-ivory-light border border-gold/35 rounded-sm p-6 sm:p-8 space-y-8 animate-view-enter">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 border-b border-gold/25 pb-5">
              <div className="max-w-3xl">
                <p className="text-xs font-medium text-burgundy mb-1.5">
                  {result.field} · Akademik javob
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-ink">
                  {result.title}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {savedRecordId && (
                  <FavoriteButton
                    active={favoriteIds.has(savedRecordId)}
                    onClick={() => onToggleFavoriteRecord(savedRecordId)}
                  />
                )}
                <PdfExportButton
                  onClick={() => onExportPdf(buildPdfPayload(result, question))}
                />
                <CopyButton
                  text={buildCopyText(result)}
                  label="Nusxalash"
                  onCopied={() =>
                    onNotify("success", "Akademik javob nusxalandi.")
                  }
                />
              </div>
            </div>

            {/* 1. Definition */}
            <section className="p-5 sm:p-6 bg-parchment/60 border border-gold/35 rounded-sm">
              <h3 className="font-serif text-xl font-semibold text-burgundy mb-2">
                Ilmiy ta’rif
              </h3>
              <p className="text-base text-ink leading-relaxed font-medium">
                {result.definition}
              </p>
            </section>

            {/* 2. Explanation */}
            <section>
              <h3 className="font-serif text-2xl font-semibold text-ink mb-3">
                Batafsil tushuntirish
              </h3>
              <div className="text-base text-ink-muted leading-relaxed whitespace-pre-line max-w-4xl">
                {result.explanation}
              </div>
            </section>

            {/* 3. Examples */}
            {result.examples.length > 0 && (
              <section>
                <h3 className="font-serif text-2xl font-semibold text-ink mb-4">
                  Misollar va izohlar
                </h3>
                <div className="divide-y divide-gold/25 border-t border-b border-gold/25">
                  {result.examples.map((ex, idx) => (
                    <div
                      key={idx}
                      className="py-4 grid grid-cols-1 md:grid-cols-12 gap-3"
                    >
                      <div className="md:col-span-3">
                        <p className="text-xs font-medium text-burgundy">
                          {ex.label}
                        </p>
                      </div>
                      <div className="md:col-span-4">
                        <p className="font-serif italic text-lg text-ink">
                          “{ex.text}”
                        </p>
                      </div>
                      <div className="md:col-span-5">
                        <p className="text-sm text-ink-muted leading-relaxed">
                          {ex.commentary}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 4. Three-tier epistemic separation: Facts / Interpretations / Uncertain */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <section className="p-5 bg-ivory border border-forest/30 rounded-sm">
                <div className="flex items-center gap-2 mb-3">
                  <Scale className="w-4 h-4 text-forest" />
                  <h4 className="font-serif text-lg font-semibold text-forest">
                    Ilmiy dalillar (AI, tekshiring)
                  </h4>
                </div>
                <ul className="space-y-2 text-sm text-ink list-disc pl-4 leading-relaxed">
                  {result.verifiedFacts.map((fact, idx) => (
                    <li key={idx}>{fact}</li>
                  ))}
                </ul>
              </section>

              <section className="p-5 bg-parchment/50 border border-gold/40 rounded-sm">
                <h4 className="font-serif text-lg font-semibold text-ink mb-3">
                  Talqin va nazariy yondashuv
                </h4>
                <ul className="space-y-2 text-sm text-ink-muted list-disc pl-4 leading-relaxed">
                  {result.interpretations.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </section>

              <section className="p-5 bg-ivory border border-burgundy/30 rounded-sm">
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle className="w-4 h-4 text-burgundy" />
                  <h4 className="font-serif text-lg font-semibold text-burgundy">
                    Noaniq / bahsli jihatlar
                  </h4>
                </div>
                {result.uncertainInfo.length > 0 ? (
                  <ul className="space-y-2 text-sm text-ink-muted list-disc pl-4 leading-relaxed">
                    {result.uncertainInfo.map((u, idx) => (
                      <li key={idx}>{u}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-ink-soft italic">
                    Ushbu savol yuzasidan asosiy me’yorlar fanda keng e’tirof etilgan.
                  </p>
                )}
              </section>
            </div>

            {/* 5. Reliable References */}
            {result.references.length > 0 && (
              <section className="pt-2">
                <div className="flex items-center gap-2 mb-3">
                  <BookMarked className="w-4 h-4 text-gold-deep" />
                  <h3 className="font-serif text-2xl font-semibold text-ink">
                    Tavsiya etilgan ishonchli manbalar
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {result.references.map((ref, idx) => (
                    <div
                      key={idx}
                      className="p-4 bg-ivory border border-gold/25 rounded-sm"
                    >
                      <p className="text-xs font-medium text-burgundy">
                        {ref.type}
                      </p>
                      <p className="font-serif text-lg font-semibold text-ink mt-0.5">
                        {ref.title}
                      </p>
                      <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                        {ref.note}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {result.knowledgeSources && result.knowledgeSources.length > 0 && (
              <section className="p-4 bg-ivory border border-gold/25 rounded-sm">
                <h4 className="font-serif text-lg font-semibold text-ink">
                  Javob tayyorlashda berilgan maqolalar
                </h4>
                <ul className="mt-2 list-disc pl-5 text-sm text-ink-muted">
                  {result.knowledgeSources.map((source) => (
                    <li key={source.id}>{source.title}</li>
                  ))}
                </ul>
                <a href="/knowledge" target="_blank" rel="noopener" className="mt-2 inline-block text-sm text-forest underline">
                  Bilimlar bazasida o‘qish
                </a>
              </section>
            )}

            {/* 6. Follow-up suggested topics */}
            {result.followUpTopics.length > 0 && (
              <section>
                <OrnamentalDivider className="mb-5" />
                <h4 className="font-serif text-xl font-semibold text-ink mb-3">
                  Mavzuni chuqurlashtirish uchun savollar
                </h4>
                <div className="flex flex-wrap gap-2">
                  {result.followUpTopics.map((topic, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAsk(topic, field)}
                      className="px-4 py-2 text-xs text-left rounded-sm border border-gold/35 bg-ivory text-ink hover:bg-parchment hover:border-gold transition-colors cursor-pointer"
                    >
                      {topic} →
                    </button>
                  ))}
                </div>
              </section>
            )}

            <SessionFollowUp
              labId="literary"
              contextSummary={`Ustoz javobi: ${result.title}\nTa’rif: ${result.definition}`}
              messages={followUps}
              onUpdateMessages={setFollowUps}
              placeholder="Ustozga aniqlashtiruvchi qo‘shimcha savol bering..."
            />
          </article>
        )}
      </div>
    </div>
  );
}
