import { useState } from "react";
import { Feather, RotateCcw } from "lucide-react";
import type { FollowUpMessage, PoetryResult } from "../../types/filolog";
import { SAMPLE_INPUTS } from "../../data/uzbekContent";
import { analyzeWithFilolog } from "../../services/filologApi";
import { CopyButton, FavoriteButton, OrnamentalDivider, PdfExportButton, WordExportButton } from "../Ornament";
import { LabEmpty, LabError, LabLoading, SessionFollowUp } from "../LabChrome";
import { AiResponseFooter } from "../AiResponseFooter";
import { submitErrorReport } from "../../services/errorReports";
import { useLabActions } from "../../context/LabActionsContext";

const POETRY_MODES = [
  { id: "mumtoz", label: "Mumtoz she’riyat" },
  { id: "zamonaviy", label: "Zamonaviy she’riyat" },
  { id: "shaxsiy_maslahat", label: "Shaxsiy she’rga maslahat" },
];

export function PoetryLab({
  initialText = "",
  initialMode = "zamonaviy",
  onRecordHistory,
}: {
  initialText?: string;
  initialMode?: string;
  onRecordHistory: (mode: string, text: string) => void;
}) {
  const [mode, setMode] = useState(initialMode || "zamonaviy");
  const [poem, setPoem] = useState(initialText);
  const [preserveOriginal, setPreserveOriginal] = useState(true);
  const [result, setResult] = useState<PoetryResult | null>(null);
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

  const currentCoupletId = `poetry-${poem.trim()}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 110);

  const buildPdfPayload = (res: PoetryResult, origPoem: string) => ({
    title: `She’riy tahlil — ${res.formAndMeter.tradition}`,
    subtitle: res.formAndMeter.meterName,
    labLabel: "She’riyat laboratoriyasi",
    timestamp: new Date().toISOString(),
    originalText: origPoem,
    sections: [
      {
        heading: "Vazn va ritm",
        body: `${res.formAndMeter.meterName}\n${res.formAndMeter.rhythmNote}`,
      },
      {
        heading: "Qofiya va radif",
        body: `Qofiya: ${res.rhymeAndRadif.rhymeScheme}\nRadif: ${res.rhymeAndRadif.radif}\n${res.rhymeAndRadif.harmonyNote}`,
      },
      ...(res.artisticDevices.length
        ? [
            {
              heading: "Badiiy san’atlar",
              items: res.artisticDevices.map(
                (d) => `${d.device} (${d.lineRef}): ${d.analysis}`
              ),
            },
          ]
        : []),
      { heading: "Obrazlar va hissiy ohang", body: res.imageryAndEmotion },
      {
        heading: "G‘oyaviy talqin",
        body: res.thematicInterpretation,
        accent: "interpretation" as const,
      },
      ...(res.craftSuggestions.length
        ? [{ heading: "Ijodiy tavsiyalar", items: res.craftSuggestions }]
        : []),
      ...(res.note
        ? [{ heading: "Akademik izoh", body: res.note, accent: "uncertain" as const }]
        : []),
    ],
  });

  const handleAnalyze = async () => {
    const cleaned = poem.trim();
    if (!cleaned) {
      const msg = "Iltimos, tahlil qilish uchun she’r yoki baytni kiriting.";
      setError(msg);
      notify("error", msg);
      return;
    }
    setError(null);
    setLoading(true);
    setFollowUps([]);
    notify("info", "She’r vazn, qofiya va badiiy san’atlar bo‘yicha tahlil qilinmoqda...");
    try {
      const data = await analyzeWithFilolog<PoetryResult>({
        lab: "poetry",
        mode,
        text: cleaned,
        options: {
          doNotRewrite: preserveOriginal,
        },
      });
      setResult(data);
      const copyOut = `Vazn: ${data.formAndMeter.tradition} — ${data.formAndMeter.meterName}\n${data.formAndMeter.rhythmNote}\n\nQofiya va radif: ${data.rhymeAndRadif.rhymeScheme} | Radif: ${data.rhymeAndRadif.radif}\n\nTalqin:\n${data.thematicInterpretation}`;
      const saved = saveRecord({
        lab: "poetry",
        labLabel: "She’riyat laboratoriyasi",
        mode: POETRY_MODES.find((m) => m.id === mode)?.label ?? mode,
        title: `${data.formAndMeter.tradition} — ${data.formAndMeter.meterName}`,
        inputPreview: cleaned.slice(0, 140),
        inputText: cleaned,
        copyText: copyOut,
        pdfPayload: buildPdfPayload(data, cleaned),
      });
      setSavedRecordId(saved.id);
      onRecordHistory(mode, cleaned.slice(0, 140));
      notify("success", "She’riy tahlil yakunlandi va arxivga saqlandi.");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "She’r tahlilida xatolik yuz berdi.";
      setError(msg);
      notify("error", msg);
    } finally {
      setLoading(false);
    }
  };

  const lineCount = poem.trim()
    ? poem.trim().split("\n").filter((l) => l.trim()).length
    : 0;

  const fullCopy = result
    ? `Vazn: ${result.formAndMeter.tradition} — ${result.formAndMeter.meterName}\n${result.formAndMeter.rhythmNote}\n\nQofiya va radif: ${result.rhymeAndRadif.rhymeScheme} | Radif: ${result.rhymeAndRadif.radif}\n\nTalqin:\n${result.thematicInterpretation}`
    : "";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="She’riyat tahlili rejimi">
        {POETRY_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={mode === m.id}
            onClick={() => setMode(m.id)}
            className={`px-4 py-2 min-h-[40px] text-sm font-medium rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
              mode === m.id
                ? "bg-muted-purple text-ivory border-muted-purple"
                : "bg-ivory-light text-ink-muted border-gold/30 hover:border-muted-purple/60 hover:text-ink"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="bg-ivory-light border border-gold/30 rounded-sm p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <label
            htmlFor="poetry-input"
            className="font-serif text-xl font-medium text-ink"
          >
            She’r yoki bayt matni
          </label>
          <div className="flex items-center gap-3 text-xs text-ink-soft">
            <span className="tabular-nums">{lineCount} misra</span>
            <button
              type="button"
              onClick={() => setPoem(SAMPLE_INPUTS.poetry)}
              className="text-muted-purple font-medium hover:underline cursor-pointer"
            >
              Namuna to‘rtlik
            </button>
            {poem && (
              <button
                type="button"
                onClick={() => {
                  setPoem("");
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
          id="poetry-input"
          value={poem}
          onChange={(e) => setPoem(e.target.value)}
          rows={7}
          placeholder="Misralarni har birini yangi qatordan kiriting..."
          className="w-full p-4 font-serif text-lg bg-ivory border border-gold/30 rounded-sm text-ink placeholder:text-ink-soft focus:border-muted-purple focus:outline-none leading-relaxed resize-y"
        />

        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <label className="inline-flex items-center gap-2.5 text-xs text-ink-muted cursor-pointer select-none">
            <input
              type="checkbox"
              checked={preserveOriginal}
              onChange={(e) => setPreserveOriginal(e.target.checked)}
              className="w-4 h-4 accent-muted-purple"
            />
            <span>Asl matnni qayta yozmasdan, faqat tahlil va maslahat berish</span>
          </label>
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 min-h-[44px] text-sm font-medium rounded-sm bg-muted-purple text-ivory hover:bg-muted-purple-deep transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <Feather className="w-4 h-4" />
            <span>{loading ? "Tahlil qilinmoqda..." : "She’rni tahlil qilish"}</span>
          </button>
        </div>
      </div>

      {error && <LabError message={error} />}
      {loading && <LabLoading message="Vazn, qofiya, radif va badiiy obrazlar o‘rganilmoqda..." />}

      {!loading && !result && (
        <LabEmpty
          title="She’riyat tahlili oynasi"
          description="O‘zingizning she’ringizni yoki mumtoz baytni kiriting. Biz uning vazni, qofiyasi, badiiy san’atlari va ohangini tahlil qilib beramiz."
        />
      )}

      {!loading && result && (
        <article className="bg-ivory-light border border-muted-purple/30 rounded-sm p-6 sm:p-8 space-y-8 animate-view-enter">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-muted-purple/20 pb-5">
            <div>
              <p className="text-xs font-medium text-muted-purple mb-1">
                {result.formAndMeter.tradition}
              </p>
              <h2 className="font-serif text-3xl font-semibold text-ink">
                Poetik tahlil
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {poem.trim() && (
                <FavoriteButton
                  active={isCoupletFav(currentCoupletId)}
                  labelAdd="Baytni to‘plamga"
                  labelRemove="To‘plamda"
                  onClick={() =>
                    toggleCoupletFav({
                      id: currentCoupletId,
                      lines: poem.trim(),
                      author:
                        mode === "mumtoz"
                          ? "Mumtoz bayt"
                          : "She’riyat laboratoriyasi",
                      source: result.formAndMeter.tradition,
                      genre: result.formAndMeter.meterName,
                      contextNote: result.thematicInterpretation.slice(0, 320),
                      targetLab: "poetry",
                    })
                  }
                />
              )}
              {savedRecordId && (
                <FavoriteButton
                  active={isRecordFavorite(savedRecordId)}
                  labelAdd="Tahlilni saqlash"
                  labelRemove="Tahlil saqlangan"
                  onClick={() => toggleRecordFavorite(savedRecordId)}
                  compact
                />
              )}
              <WordExportButton
                onClick={() => exportWord(buildPdfPayload(result, poem))}
              />
              <PdfExportButton
                onClick={() => exportPdf(buildPdfPayload(result, poem))}
              />
              <CopyButton
                text={fullCopy}
                label="Nusxalash"
                onCopied={() => notify("success", "She’riy tahlil nusxalandi.")}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="p-5 bg-parchment/55 border border-gold/30 rounded-sm space-y-2">
              <h3 className="font-serif text-xl font-semibold text-ink">
                Vazn va ritm
              </h3>
              <p className="text-sm font-semibold text-forest">
                {result.formAndMeter.meterName}
              </p>
              <p className="text-sm text-ink-muted leading-relaxed">
                {result.formAndMeter.rhythmNote}
              </p>
            </section>
            <section className="p-5 bg-ivory border border-gold/25 rounded-sm space-y-2">
              <h3 className="font-serif text-xl font-semibold text-ink">
                Qofiya va radif
              </h3>
              <p className="text-sm text-ink">
                <span className="font-semibold">Qofiya:</span>{" "}
                {result.rhymeAndRadif.rhymeScheme}
              </p>
              <p className="text-sm text-ink">
                <span className="font-semibold">Radif:</span>{" "}
                {result.rhymeAndRadif.radif}
              </p>
              <p className="text-sm text-ink-muted leading-relaxed">
                {result.rhymeAndRadif.harmonyNote}
              </p>
            </section>
          </div>

          {result.artisticDevices && result.artisticDevices.length > 0 && (
            <section>
              <h3 className="font-serif text-2xl font-semibold text-ink mb-4">
                Badiiy san’atlar
              </h3>
              <div className="divide-y divide-gold/25 border-t border-b border-gold/25">
                {result.artisticDevices.map((d, idx) => (
                  <div key={idx} className="py-4 grid grid-cols-1 md:grid-cols-12 gap-3">
                    <div className="md:col-span-3 font-serif text-lg font-semibold text-muted-purple">
                      {d.device}
                    </div>
                    <div className="md:col-span-4 text-sm italic text-ink">
                      {d.lineRef}
                    </div>
                    <div className="md:col-span-5 text-sm text-ink-muted leading-relaxed">
                      {d.analysis}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section>
              <h3 className="font-serif text-2xl font-semibold text-ink mb-2">
                Obrazlar va hissiy ohang
              </h3>
              <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
                {result.imageryAndEmotion}
              </p>
            </section>
            <section>
              <h3 className="font-serif text-2xl font-semibold text-ink mb-2">
                G‘oyaviy talqin
              </h3>
              <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
                {result.thematicInterpretation}
              </p>
            </section>
          </div>

          {result.craftSuggestions && result.craftSuggestions.length > 0 && (
            <section>
              <OrnamentalDivider className="mb-6" />
              <h3 className="font-serif text-2xl font-semibold text-ink mb-3">
                Badiiy mahoratni oshirish bo‘yicha tavsiyalar
              </h3>
              <ul className="space-y-2 text-sm text-ink-muted list-disc pl-5 leading-relaxed">
                {result.craftSuggestions.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            </section>
          )}

          {result.note && (
            <p className="text-xs text-ink-soft border-t border-gold/20 pt-4">
              Izoh: {result.note}
            </p>
          )}

          <SessionFollowUp
            labId="poetry"
            scopeLabel={result.formAndMeter.meterName}
            contextSummary={`She’r:\n${poem}\nVazn: ${result.formAndMeter.tradition} — ${result.formAndMeter.meterName}\nQofiya: ${result.rhymeAndRadif.rhymeScheme}`}
            messages={followUps}
            onUpdateMessages={setFollowUps}
            quickPrompts={[
              "Har bir misraning turoqlarga bo‘linishini ko‘rsating",
              "Qofiya va radifning ohangga ta’sirini izohlang",
            ]}
            placeholder="Masalan: 3-misradagi imlo yoki turoq bo‘linishini tekshirib bering..."
          />

          <AiResponseFooter
            sourceName="O‘zbek she’riyati nazariyasi (barmoq va aruz)"
            isVerifiedSource={false}
            onReportError={(errorCategory, comment) => {
              const res = submitErrorReport({
                labLabel: "She’riyat laboratoriyasi",
                itemTitle: result.formAndMeter.meterName,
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
    </div>
  );
}
