import { useEffect, useState } from "react";
import { RotateCcw, Sparkles } from "lucide-react";
import type { FollowUpMessage, LinguistResult } from "../../types/filolog";
import { LINGUIST_MODES, SAMPLE_INPUTS } from "../../data/uzbekContent";
import { analyzeWithFilolog } from "../../services/filologApi";
import { CopyButton, FavoriteButton, OrnamentalDivider, PdfExportButton, WordExportButton } from "../Ornament";
import { LabEmpty, LabError, LabLoading, SessionFollowUp } from "../LabChrome";
import { AiResponseFooter } from "../AiResponseFooter";
import { submitErrorReport } from "../../services/errorReports";
import { useLabActions } from "../../context/LabActionsContext";

interface LinguistLabProps {
  initialText?: string;
  initialMode?: string;
  onRecordHistory: (mode: string, text: string) => void;
}

export function LinguistLab({
  initialText = "",
  initialMode = "imlo",
  onRecordHistory,
}: LinguistLabProps) {
  const [mode, setMode] = useState<string>(initialMode || "imlo");
  const [text, setText] = useState(initialText);
  const [result, setResult] = useState<LinguistResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [followUps, setFollowUps] = useState<FollowUpMessage[]>([]);
  const [savedRecordId, setSavedRecordId] = useState<string | null>(null);
  const { saveRecord, toggleRecordFavorite, isRecordFavorite, exportPdf, exportWord, notify } =
    useLabActions();

  useEffect(() => {
    if (initialText) setText(initialText);
  }, [initialText]);

  const buildPdfPayload = (res: LinguistResult, orig: string) => ({
    title: `Tilshunoslik tahlili — ${LINGUIST_MODES.find((m) => m.id === mode)?.label ?? mode}`,
    subtitle: res.detectedStyle,
    labLabel: "Tilshunoslik laboratoriyasi",
    timestamp: new Date().toISOString(),
    originalText: orig,
    sections: [
      { heading: "Umumiy xulosa", body: res.summary },
      ...(res.correctedText
        ? [{ heading: "Me’yoriy ko‘rinish", body: res.correctedText }]
        : []),
      ...(res.findings?.length
        ? [
            {
              heading: "Topilmalar va imlo/grammatika izohlari",
              items: res.findings.map(
                (f) =>
                  `[${f.category}] ${f.original} → ${f.suggestion} (${f.explanation})`
              ),
              accent: "fact" as const,
            },
          ]
        : []),
      ...(res.sections?.map((s) => ({ heading: s.title, body: s.content })) ?? []),
      ...(res.recommendations?.length
        ? [{ heading: "Tavsiyalar", items: res.recommendations }]
        : []),
      ...(res.factNote
        ? [{ heading: "Akademik izoh", body: res.factNote, accent: "uncertain" as const }]
        : []),
    ],
  });

  const handleAnalyze = async () => {
    const cleaned = text.trim();
    if (!cleaned) {
      const msg = "Iltimos, tahlil qilish uchun matn kiriting.";
      setError(msg);
      notify("error", msg);
      return;
    }
    setError(null);
    setLoading(true);
    setFollowUps([]);
    notify("info", "Matn tilshunoslik nuqtayi nazaridan tahlil qilinmoqda...");
    try {
      const data = await analyzeWithFilolog<LinguistResult>({
        lab: "linguist",
        mode,
        text: cleaned,
      });
      setResult(data);
      const modeLabel = LINGUIST_MODES.find((m) => m.id === mode)?.label ?? mode;
      const copyOut = [
        `Uslub / xususiyat: ${data.detectedStyle}`,
        `Xulosa: ${data.summary}`,
        data.correctedText ? `\nMe’yoriy matn:\n${data.correctedText}` : "",
        data.findings?.length
          ? `\nTopilmalar:\n${data.findings
              .map(
                (f) =>
                  `- [${f.category}] ${f.original} → ${f.suggestion}: ${f.explanation}`
              )
              .join("\n")}`
          : "",
      ]
        .filter(Boolean)
        .join("\n");
      const saved = saveRecord({
        lab: "linguist",
        labLabel: "Tilshunoslik laboratoriyasi",
        mode: modeLabel,
        title: `${modeLabel} — ${data.detectedStyle}`,
        inputPreview: cleaned.slice(0, 140),
        inputText: cleaned,
        copyText: copyOut,
        pdfPayload: buildPdfPayload(data, cleaned),
      });
      setSavedRecordId(saved.id);
      onRecordHistory(mode, cleaned.slice(0, 140));
      notify("success", "Tilshunoslik tahlili yakunlandi va arxivga saqlandi.");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Tahlil jarayonida xatolik yuz berdi.";
      setError(msg);
      notify("error", msg);
    } finally {
      setLoading(false);
    }
  };

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const fullCopyText = result
    ? [
        `Uslub / xususiyat: ${result.detectedStyle}`,
        `Xulosa: ${result.summary}`,
        result.correctedText ? `\nMe’yoriy matn:\n${result.correctedText}` : "",
        result.findings?.length
          ? `\nTopilmalar:\n${result.findings
              .map(
                (f) =>
                  `- [${f.category}] ${f.original} → ${f.suggestion}: ${f.explanation}`
              )
              .join("\n")}`
          : "",
      ]
        .filter(Boolean)
        .join("\n")
    : "";

  return (
    <div className="space-y-8">
      {/* Mode selector */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Tahlil rejimi">
        {LINGUIST_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={mode === m.id}
            onClick={() => setMode(m.id)}
            className={`px-4 py-2 min-h-[40px] text-sm font-medium rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
              mode === m.id
                ? "bg-emerald text-ivory border-emerald"
                : "bg-ivory-light text-ink-muted border-gold/30 hover:border-emerald/60 hover:text-ink"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Editor */}
      <div className="bg-ivory-light border border-gold/30 rounded-sm p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <label
            htmlFor="linguist-input"
            className="font-serif text-xl font-medium text-ink"
          >
            Tahlil uchun matn
          </label>
          <div className="flex items-center gap-3 text-xs text-ink-soft">
            <span className="tabular-nums">{wordCount} so‘z</span>
            <button
              type="button"
              onClick={() => setText(SAMPLE_INPUTS.linguist)}
              className="text-emerald font-medium hover:underline cursor-pointer"
            >
              Namuna matn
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
          id="linguist-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={7}
          placeholder="O‘zbek tilidagi jumla, abzas yoki maqolangizni bu yerga kiriting..."
          className="w-full p-4 text-base bg-ivory border border-gold/30 rounded-sm text-ink placeholder:text-ink-soft focus:border-emerald focus:outline-none leading-relaxed resize-y"
        />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-ink-soft">
            Rejim: {LINGUIST_MODES.find((m) => m.id === mode)?.label} · O‘zbek lotin imlosi
          </p>
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading}
            className="inline-flex items-center gap-2 px-6 py-2.5 min-h-[44px] text-sm font-medium rounded-sm bg-emerald text-ivory hover:bg-emerald-deep transition-colors cursor-pointer disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            <span>{loading ? "Tahlil qilinmoqda..." : "Tahlilni boshlash"}</span>
          </button>
        </div>
      </div>

      {error && <LabError message={error} />}
      {loading && <LabLoading message="Matn tilshunoslik nuqtayi nazaridan tekshirilmoqda..." />}

      {!loading && !result && (
        <LabEmpty
          title="Tahlil natijasi shu yerda ko‘rinadi"
          description="Yuqoridagi maydonga matn kiriting, kerakli tahlil rejimini tanlang va «Tahlilni boshlash» tugmasini bosing."
        />
      )}

      {!loading && result && (
        <article className="bg-ivory-light border border-emerald/30 rounded-sm p-6 sm:p-8 space-y-8 animate-view-enter">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-emerald/20 pb-5">
            <div>
              <p className="text-xs font-medium text-emerald mb-1.5">
                {LINGUIST_MODES.find((m) => m.id === mode)?.label} · {result.detectedStyle}
              </p>
              <h2 className="font-serif text-3xl font-semibold text-ink">
                Filologik xulosa
              </h2>
              <p className="mt-2 text-base text-ink-muted leading-relaxed max-w-3xl">
                {result.summary}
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
                text={fullCopyText}
                label="Natijani nusxalash"
                onCopied={() => notify("success", "Tahlil natijasi nusxalandi.")}
              />
            </div>
          </div>

          {result.correctedText && (
            <section className="p-5 bg-parchment/55 border border-gold/30 rounded-sm">
              <div className="flex items-center justify-between gap-3 mb-2.5">
                <h3 className="font-serif text-xl font-semibold text-ink">
                  Tavsiya etilgan me’yoriy ko‘rinish
                </h3>
                <CopyButton text={result.correctedText} label="Matnni nusxalash" />
              </div>
              <p className="text-base text-ink leading-relaxed whitespace-pre-line">
                {result.correctedText}
              </p>
            </section>
          )}

          {result.findings && result.findings.length > 0 && (
            <section>
              <h3 className="font-serif text-2xl font-semibold text-ink mb-4">
                Topilmalar va izohlar ({result.findings.length})
              </h3>
              <div className="divide-y divide-gold/25 border-t border-b border-gold/25">
                {result.findings.map((finding, idx) => (
                  <div key={idx} className="py-4 grid grid-cols-1 md:grid-cols-12 gap-3">
                    <div className="md:col-span-3">
                      <p className="text-xs font-medium text-burgundy">
                        {finding.category}
                      </p>
                      <p className="mt-1 text-sm text-ink-muted line-through decoration-burgundy/50">
                        {finding.original}
                      </p>
                    </div>
                    <div className="md:col-span-3">
                      <p className="text-xs text-ink-soft">Tavsiya / Tahlil</p>
                      <p className="mt-1 text-sm font-semibold text-emerald">
                        {finding.suggestion}
                      </p>
                    </div>
                    <div className="md:col-span-6">
                      <p className="text-xs text-ink-soft">Asos</p>
                      <p className="mt-1 text-sm text-ink leading-relaxed">
                        {finding.explanation}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {result.sections && result.sections.length > 0 && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {result.sections.map((sec, idx) => (
                <div
                  key={idx}
                  className="p-5 bg-ivory border border-gold/25 rounded-sm space-y-2"
                >
                  <h4 className="font-serif text-xl font-semibold text-ink">
                    {sec.title}
                  </h4>
                  <p className="text-sm text-ink-muted leading-relaxed whitespace-pre-line">
                    {sec.content}
                  </p>
                </div>
              ))}
            </section>
          )}

          {result.recommendations && result.recommendations.length > 0 && (
            <section>
              <OrnamentalDivider className="mb-6" />
              <h3 className="font-serif text-2xl font-semibold text-ink mb-3">
                Nutqni boyitish tavsiyalari
              </h3>
              <ul className="space-y-2 text-sm text-ink-muted list-disc pl-5 leading-relaxed">
                {result.recommendations.map((rec, idx) => (
                  <li key={idx}>{rec}</li>
                ))}
              </ul>
            </section>
          )}

          {result.factNote && (
            <p className="text-xs text-ink-soft border-t border-gold/20 pt-4 leading-relaxed">
              Izoh: {result.factNote}
            </p>
          )}

          <SessionFollowUp
            labId="linguist"
            scopeLabel={text.trim().slice(0, 60) + (text.trim().length > 60 ? "…" : "")}
            contextSummary={`Asl matn: ${text}\nXulosa: ${result.summary}\nUslub: ${result.detectedStyle}${result.correctedText ? `\nMe’yoriy matn: ${result.correctedText}` : ""}`}
            messages={followUps}
            onUpdateMessages={setFollowUps}
            quickPrompts={[
              "Topilgan asosiy xatolarni qisqacha qoida bilan tushuntiring",
              "Bu matnni rasmiyroq uslubda qanday yozish mumkin?",
            ]}
            placeholder="Masalan: Ushbu gapdagi kesimning turini batafsil tushuntiring..."
          />

          <AiResponseFooter
            sourceName="O‘zbek tilining imlo qoidalari va akademik grammatika"
            isVerifiedSource={false}
            onReportError={(errorCategory, comment) => {
              const res = submitErrorReport({
                labLabel: "Tilshunoslik laboratoriyasi",
                itemTitle: text.trim().slice(0, 80) || result.detectedStyle,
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
