import { useEffect, useState } from "react";
import { RotateCcw, BookOpen } from "lucide-react";
import type { FollowUpMessage, LiteraryResult } from "../../types/filolog";
import { CLASSICAL_AUTHORS, SAMPLE_INPUTS } from "../../data/uzbekContent";
import { analyzeWithFilolog, formatCoupletCopyText } from "../../services/filologApi";
import { CopyButton, FavoriteButton, OrnamentalDivider, PdfExportButton, WordExportButton } from "../Ornament";
import { LabEmpty, LabError, LabLoading, SessionFollowUp } from "../LabChrome";
import { AiResponseFooter } from "../AiResponseFooter";
import { submitErrorReport } from "../../services/errorReports";
import { MumtozDirectory } from "./MumtozDirectory";
import { useLabActions } from "../../context/LabActionsContext";

interface LiteraryLabProps {
  initialText?: string;
  initialMode?: string;
  onRecordHistory: (mode: string, text: string) => void;
}

const LITERARY_MODES = [
  { id: "tahlil", label: "Asar / Parcha tahlili" },
  { id: "mumtoz", label: "Mumtoz adabiyot" },
  { id: "qiyosiy", label: "Qiyosiy tahlil" },
];

export function LiteraryLab({
  initialText = "",
  initialMode = "tahlil",
  onRecordHistory,
}: LiteraryLabProps) {
  const [mode, setMode] = useState(initialMode || "tahlil");
  const [text, setText] = useState(initialText);
  const [result, setResult] = useState<LiteraryResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [followUps, setFollowUps] = useState<FollowUpMessage[]>([]);
  const [savedRecordId, setSavedRecordId] = useState<string | null>(null);
  const {
    saveRecord,
    toggleRecordFavorite,
    isRecordFavorite,
    toggleCoupletFav,
    isCoupletFav,
    exportPdf,
    exportWord,
    notify,
  } = useLabActions();

  useEffect(() => {
    if (initialText) setText(initialText);
    if (initialMode) setMode(initialMode);
  }, [initialText, initialMode]);

  const buildPdfPayload = (res: LiteraryResult, q: string) => ({
    title: res.title,
    subtitle: LITERARY_MODES.find((m) => m.id === mode)?.label ?? "Adabiy tahlil",
    labLabel: "Adabiyotshunoslik laboratoriyasi",
    timestamp: new Date().toISOString(),
    originalText: q,
    sections: [
      { heading: "Umumiy kirish", body: res.overview },
      { heading: "Mavzu va asosiy g‘oya", body: res.themeAndIdea },
      ...(res.establishedFacts.length
        ? [
            {
              heading: "Asosiy dalillar (AI, tekshiring)",
              items: res.establishedFacts,
              accent: "fact" as const,
            },
          ]
        : []),
      ...(res.interpretations.length
        ? [
            {
              heading: "Adabiy talqinlar va mulohazalar",
              items: res.interpretations,
              accent: "interpretation" as const,
            },
          ]
        : []),
      ...(res.artisticDevices.length
        ? [
            {
              heading: "Badiiy san’atlar va ramzlar",
              items: res.artisticDevices.map(
                (d) => `${d.name}: «${d.excerpt}» — ${d.effect}`
              ),
            },
          ]
        : []),
      {
        heading: "Qahramon ruhiyati, kompozitsiya va uslub",
        body: res.characterAndComposition,
      },
      ...(res.uncertaintyDisclaimer
        ? [
            {
              heading: "Noaniqlik va manba eslatmasi",
              body: res.uncertaintyDisclaimer,
              accent: "uncertain" as const,
            },
          ]
        : []),
    ],
  });

  const runAnalysis = async (overrideText?: string, overrideMode?: string) => {
    const query = (overrideText ?? text).trim();
    const targetMode = overrideMode ?? mode;
    if (!query) {
      const msg = "Iltimos, asar nomi, parcha yoki adabiy savolingizni kiriting.";
      setError(msg);
      notify("error", msg);
      return;
    }
    setError(null);
    setLoading(true);
    setFollowUps([]);
    notify("info", "Asar badiiy va g‘oyaviy jihatdan tahlil qilinmoqda...");
    try {
      const data = await analyzeWithFilolog<LiteraryResult>({
        lab: "literary",
        mode: targetMode,
        text: query,
      });
      setResult(data);
      const copyOut = `${data.title}\n\n${data.overview}\n\nMavzu va g‘oya:\n${data.themeAndIdea}\n\nQahramon va kompozitsiya:\n${data.characterAndComposition}`;
      const saved = saveRecord({
        lab: "literary",
        labLabel: "Adabiyotshunoslik laboratoriyasi",
        mode: LITERARY_MODES.find((m) => m.id === targetMode)?.label ?? targetMode,
        title: data.title,
        inputPreview: query.slice(0, 140),
        inputText: query,
        copyText: copyOut,
        pdfPayload: buildPdfPayload(data, query),
      });
      setSavedRecordId(saved.id);
      onRecordHistory(targetMode, query.slice(0, 140));
      notify("success", "Adabiy tahlil tayyorlandi va arxivga saqlandi.");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Tahlil jarayonida xatolik yuz berdi.";
      setError(msg);
      notify("error", msg);
    } finally {
      setLoading(false);
    }
  };

  const fullCopy = result
    ? `${result.title}\n\n${result.overview}\n\nMavzu va g‘oya:\n${result.themeAndIdea}\n\nQahramon va kompozitsiya:\n${result.characterAndComposition}`
    : "";

  return (
    <div className="space-y-8">
      {/* Mode selector */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Adabiy tahlil rejimi">
        {LITERARY_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={mode === m.id}
            onClick={() => setMode(m.id)}
            className={`px-4 py-2 min-h-[40px] text-sm font-medium rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
              mode === m.id
                ? "bg-burgundy text-ivory border-burgundy"
                : "bg-ivory-light text-ink-muted border-gold/30 hover:border-burgundy/60 hover:text-ink"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Mumtoz adabiyot searchable directory & AI academic commentary */}
      {mode === "mumtoz" ? (
        <MumtozDirectory
          initialAuthorId={
            CLASSICAL_AUTHORS.find((a) => a.samplePrompt === initialText)?.id
          }
          onSendToFreeAnalysis={(prompt) => {
            setMode("tahlil");
            setText(prompt);
          }}
          onRecordHistory={onRecordHistory}
        />
      ) : (
        <>
      {/* Classical Authors quick shelf */}
      <section className="bg-burgundy-deep text-ivory rounded-sm p-5 sm:p-6 border border-gold/35">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-4">
          <h2 className="font-serif text-2xl font-medium text-gold-light">
            Mumtoz adabiyot darg‘alari
          </h2>
          <button
            type="button"
            onClick={() => setMode("mumtoz")}
            className="text-xs text-gold-light hover:underline cursor-pointer"
          >
            To‘liq katalogni ochish →
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {CLASSICAL_AUTHORS.slice(0, 6).map((author) => (
            <button
              key={author.name}
              type="button"
              onClick={() => {
                setText(author.samplePrompt);
              }}
              className="p-3 text-left rounded-sm bg-ink/25 border border-gold-light/25 hover:border-gold-light hover:bg-burgundy transition-colors cursor-pointer"
            >
              <p className="font-serif text-base font-medium text-ivory leading-snug">
                {author.name.split(" ").slice(-1)[0]}
              </p>
              <p className="text-[11px] text-gold-light/85 tabular-nums mt-0.5">
                {author.era}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Text input */}
      <div className="bg-ivory-light border border-gold/30 rounded-sm p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <label
            htmlFor="literary-input"
            className="font-serif text-xl font-medium text-ink"
          >
            Asar, parcha yoki tahlil mavzusi
          </label>
          <div className="flex items-center gap-3 text-xs text-ink-soft">
            <button
              type="button"
              onClick={() => setText(SAMPLE_INPUTS.literary)}
              className="text-burgundy font-medium hover:underline cursor-pointer"
            >
              Namuna mavzu
            </button>
            {text && (
              <button
                type="button"
                onClick={() => {
                  setText("");
                  setResult(null);
                  setError(null);
                  setFollowUps([]);
                }}
                className="inline-flex items-center gap-1 text-burgundy hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Tozalash</span>
              </button>
            )}
          </div>
        </div>
        <textarea
          id="literary-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          placeholder="She’r, hikoya parchasi, roman mavzusi yoki mualliflar qiyosini yozing..."
          className="w-full p-4 text-base bg-ivory border border-gold/30 rounded-sm text-ink placeholder:text-ink-soft focus:border-burgundy focus:outline-none leading-relaxed resize-y"
        />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-ink-soft">
            O‘zbek va jahon adabiyoti · Dalil va talqin qat’iy ajratiladi
          </p>
          <button
            type="button"
            onClick={() => runAnalysis()}
            disabled={loading}
            className="inline-flex items-center gap-2 px-6 py-2.5 min-h-[44px] text-sm font-medium rounded-sm bg-burgundy text-ivory hover:bg-burgundy-deep transition-colors cursor-pointer disabled:opacity-60"
          >
            <BookOpen className="w-4 h-4" />
            <span>{loading ? "Tahlil qilinmoqda..." : "Adabiy tahlil"}</span>
          </button>
        </div>
      </div>

      {error && <LabError message={error} />}
      {loading && <LabLoading message="Asar badiiy va g‘oyaviy jihatdan tahlil qilinmoqda..." />}

      {!loading && !result && (
        <LabEmpty
          title="Adabiy tadqiqot sahifasi"
          description="Yuqoridan mumtoz shoirni tanlang yoki o‘zingiz istagan badiiy parcha va asar mavzusini kiriting."
        />
      )}

      {!loading && result && (
        <article className="bg-ivory-light border border-burgundy/30 rounded-sm p-6 sm:p-8 space-y-8 animate-view-enter">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-burgundy/20 pb-5">
            <div className="max-w-3xl">
              <p className="text-xs font-medium text-burgundy mb-1.5">
                Adabiyotshunoslik tahlili
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-ink">
                {result.title}
              </h2>
              <p className="mt-3 text-base text-ink-muted leading-relaxed">
                {result.overview}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {savedRecordId && (
                <FavoriteButton
                  active={isRecordFavorite(savedRecordId)}
                  onClick={() => toggleRecordFavorite(savedRecordId)}
                />
              )}
              <WordExportButton
                onClick={() => exportWord(buildPdfPayload(result, text))}
              />
              <PdfExportButton
                onClick={() => exportPdf(buildPdfPayload(result, text))}
              />
              <CopyButton
                text={fullCopy}
                label="Nusxalash"
                onCopied={() => notify("success", "Adabiy tahlil nusxalandi.")}
              />
            </div>
          </div>

          <section>
            <h3 className="font-serif text-2xl font-semibold text-ink mb-2">
              Mavzu va asosiy g‘oya
            </h3>
            <p className="text-base text-ink leading-relaxed whitespace-pre-line max-w-4xl">
              {result.themeAndIdea}
            </p>
          </section>

          {/* Strict Fact vs Interpretation Separation */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="p-5 bg-ivory border border-forest/25 rounded-sm">
              <h3 className="font-serif text-xl font-semibold text-forest mb-3">
                Asosiy dalillar (AI, tekshiring)
              </h3>
              {result.establishedFacts.length > 0 ? (
                <ul className="space-y-2 text-sm text-ink list-disc pl-5 leading-relaxed">
                  {result.establishedFacts.map((fact, idx) => (
                    <li key={idx}>{fact}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-soft italic">
                  Ushbu parcha bo‘yicha qo‘shimcha tarixiy dalil talab etilmaydi.
                </p>
              )}
            </section>

            <section className="p-5 bg-parchment/55 border border-gold/35 rounded-sm">
              <h3 className="font-serif text-xl font-semibold text-burgundy mb-3">
                Adabiy talqinlar va mulohazalar
              </h3>
              <ul className="space-y-2 text-sm text-ink list-disc pl-5 leading-relaxed">
                {result.interpretations.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </section>
          </div>

          {result.artisticDevices && result.artisticDevices.length > 0 && (
            <section>
              <h3 className="font-serif text-2xl font-semibold text-ink mb-4">
                Badiiy san’atlar va ramzlar
              </h3>
              <div className="divide-y divide-gold/25 border-t border-b border-gold/25">
                {result.artisticDevices.map((dev, idx) => {
                  const devId = `lit-dev-${result.title}-${dev.excerpt}`
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/^-|-$/g, "")
                    .slice(0, 110);
                  return (
                    <div key={idx} className="py-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                      <div className="md:col-span-3">
                        <p className="font-serif text-lg font-semibold text-burgundy">
                          {dev.name}
                        </p>
                      </div>
                      <div className="md:col-span-4 space-y-2">
                        <p className="text-sm italic text-ink">“{dev.excerpt}”</p>
                        <div className="flex items-center gap-2">
                          <CopyButton
                            text={formatCoupletCopyText({
                              lines: dev.excerpt,
                              author: result.title,
                              source: dev.name,
                              genre: "Badiiy parcha",
                            })}
                            label="Nusxa"
                            onCopied={() =>
                              notify("success", "Badiiy parcha manbasi bilan nusxalandi.")
                            }
                          />
                          <FavoriteButton
                            active={isCoupletFav(devId)}
                            compact
                            onClick={() =>
                              toggleCoupletFav({
                                id: devId,
                                lines: dev.excerpt,
                                author: result.title,
                                source: dev.name,
                                genre: "Badiiy parcha",
                                contextNote: dev.effect,
                                targetLab: "literary",
                              })
                            }
                          />
                        </div>
                      </div>
                      <div className="md:col-span-5">
                        <p className="text-sm text-ink-muted leading-relaxed">
                          {dev.effect}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section>
            <OrnamentalDivider className="mb-6" />
            <h3 className="font-serif text-2xl font-semibold text-ink mb-2">
              Qahramon ruhiyati, kompozitsiya va uslub
            </h3>
            <p className="text-base text-ink-muted leading-relaxed whitespace-pre-line">
              {result.characterAndComposition}
            </p>
          </section>

          {result.uncertaintyDisclaimer && (
            <p className="text-xs text-ink-soft border-t border-gold/20 pt-4 leading-relaxed">
              Akademik eslatma: {result.uncertaintyDisclaimer}
            </p>
          )}

          <SessionFollowUp
            labId="literary"
            scopeLabel={result.title}
            contextSummary={`Mavzu: ${result.title}\nAsl matn/savol: ${text.slice(0, 1200)}\nAsosiy g‘oya: ${result.themeAndIdea}`}
            messages={followUps}
            onUpdateMessages={setFollowUps}
            quickPrompts={[
              "Bosh obraz yoki ramzning badiiy vazifasi nima?",
              "Matndagi badiiy san’atlarga yana misol keltiring",
            ]}
            placeholder="Masalan: bosh ramz nima?"
          />

          <AiResponseFooter
            sourceName="Adabiy tahlil — birlamchi manbalar bilan tekshiring"
            isVerifiedSource={false}
            onReportError={(errorCategory, comment) => {
              const res = submitErrorReport({
                labLabel: "Adabiyotshunoslik laboratoriyasi",
                itemTitle: result.title,
                errorCategory,
                comment,
              });
              if (res.ok) {
                notify("success", "Xato haqidagi xabar saqlandi. Rahmat!");
              }
              return res;
            }}
          />
        </article>
      )}
        </>
      )}
    </div>
  );
}
