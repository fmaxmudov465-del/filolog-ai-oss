import { useState } from "react";
import { PenTool, RotateCcw } from "lucide-react";
import type { EditorResult, FollowUpMessage } from "../../types/filolog";
import { EDITOR_MODES, SAMPLE_INPUTS } from "../../data/uzbekContent";
import { analyzeWithFilolog } from "../../services/filologApi";
import { CopyButton, FavoriteButton, PdfExportButton, WordExportButton } from "../Ornament";
import { LabError, LabLoading, SessionFollowUp } from "../LabChrome";
import { AiResponseFooter } from "../AiResponseFooter";
import { submitErrorReport } from "../../services/errorReports";
import { useLabActions } from "../../context/LabActionsContext";

export function EditorLab({
  onRecordHistory,
}: {
  onRecordHistory: (mode: string, text: string) => void;
}) {
  const [mode, setMode] = useState<string>("tahrir_ravon");
  const [original, setOriginal] = useState("");
  const [result, setResult] = useState<EditorResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [followUps, setFollowUps] = useState<FollowUpMessage[]>([]);
  const [savedRecordId, setSavedRecordId] = useState<string | null>(null);
  const { saveRecord, toggleRecordFavorite, isRecordFavorite, exportPdf, exportWord, notify } =
    useLabActions();

  const buildPdfPayload = (res: EditorResult, orig: string) => ({
    title: `Tahrir natijasi — ${EDITOR_MODES.find((m) => m.id === mode)?.label ?? mode}`,
    subtitle: "Asl va tahrirlangan matn solishtirmasi",
    labLabel: "Matn muharriri",
    timestamp: new Date().toISOString(),
    originalText: orig,
    sections: [
      { heading: "Tahrirlangan matn", body: res.editedText },
      { heading: "Muharrir izohi", body: res.summary },
      ...(res.changes.length
        ? [
            {
              heading: "Asosiy tuzatishlar",
              items: res.changes.map(
                (c) => `${c.before} → ${c.after} (${c.reason})`
              ),
              accent: "fact" as const,
            },
          ]
        : []),
      { heading: "Ma’no saqlanishi", body: res.meaningPreservedNote },
    ],
  });

  const handleEdit = async () => {
    const cleaned = original.trim();
    if (!cleaned) {
      const msg = "Iltimos, tahrir qilish uchun matn kiriting.";
      setError(msg);
      notify("error", msg);
      return;
    }
    setError(null);
    setLoading(true);
    setFollowUps([]);
    notify("info", "Matn tanlangan uslubda tahrirlanmoqda...");
    try {
      const data = await analyzeWithFilolog<EditorResult>({
        lab: "editor",
        mode,
        text: cleaned,
      });
      setResult(data);
      const modeLabel = EDITOR_MODES.find((m) => m.id === mode)?.label ?? mode;
      const saved = saveRecord({
        lab: "editor",
        labLabel: "Matn muharriri",
        mode: modeLabel,
        title: `${modeLabel} — Tahrir`,
        inputPreview: cleaned.slice(0, 140),
        inputText: cleaned,
        copyText: data.editedText,
        pdfPayload: buildPdfPayload(data, cleaned),
      });
      setSavedRecordId(saved.id);
      onRecordHistory(mode, cleaned.slice(0, 140));
      notify("success", "Tahrir yakunlandi va arxivga saqlandi.");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Tahrirlash jarayonida xatolik yuz berdi.";
      setError(msg);
      notify("error", msg);
    } finally {
      setLoading(false);
    }
  };

  const originalWords = original.trim() ? original.trim().split(/\s+/).length : 0;
  const editedWords = result?.editedText?.trim()
    ? result.editedText.trim().split(/\s+/).length
    : 0;

  return (
    <div className="space-y-8">
      {/* 9 editing modes */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Tahrir rejimi">
        {EDITOR_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={mode === m.id}
            onClick={() => setMode(m.id)}
            className={`px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-medium rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
              mode === m.id
                ? "bg-academic-blue text-ivory border-academic-blue"
                : "bg-ivory-light text-ink-muted border-gold/30 hover:border-academic-blue/60 hover:text-ink"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Side-by-side editor */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Left: Original Text */}
        <div className="flex flex-col bg-ivory-light border border-gold/30 rounded-sm p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-ink">
                Asl matn
              </h2>
              <p className="text-xs text-ink-soft tabular-nums">
                {originalWords} so‘z
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setOriginal(SAMPLE_INPUTS.editor)}
                className="text-xs text-academic-blue font-medium hover:underline cursor-pointer whitespace-nowrap"
              >
                Namuna
              </button>
              {original && (
                <>
                  <CopyButton text={original} label="Nusxa" />
                  <button
                    type="button"
                    onClick={() => {
                      setOriginal("");
                      setResult(null);
                      setError(null);
                      setFollowUps([]);
                    }}
                    className="p-1.5 text-burgundy hover:bg-parchment rounded-sm cursor-pointer"
                    aria-label="Tozalash"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>
          <textarea
            value={original}
            onChange={(e) => setOriginal(e.target.value)}
            rows={11}
            placeholder="Tahrirlamoqchi bo‘lgan matningizni bu yerga joylashtiring..."
            className="flex-1 w-full p-4 text-base bg-ivory border border-gold/25 rounded-sm text-ink placeholder:text-ink-soft focus:border-academic-blue focus:outline-none leading-relaxed resize-y"
          />
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={handleEdit}
              disabled={loading}
              className="inline-flex items-center gap-2 px-6 py-2.5 min-h-[44px] text-sm font-medium rounded-sm bg-academic-blue text-ivory hover:bg-academic-blue-deep transition-colors cursor-pointer disabled:opacity-60"
            >
              <PenTool className="w-4 h-4" />
              <span>
                {loading
                  ? "Tahrirlanmoqda..."
                  : `${EDITOR_MODES.find((m) => m.id === mode)?.label}`}
              </span>
            </button>
          </div>
        </div>

        {/* Right: Edited Text */}
        <div className="flex flex-col bg-parchment/45 border border-gold/35 rounded-sm p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-ink">
                Tahrirlangan matn
              </h2>
              <p className="text-xs text-ink-soft tabular-nums">
                {result ? `${editedWords} so‘z` : "Natija kutilmoqda"}
              </p>
            </div>
            {result?.editedText && (
              <div className="flex flex-wrap items-center gap-1.5">
                {savedRecordId && (
                  <FavoriteButton
                    active={isRecordFavorite(savedRecordId)}
                    onClick={() => toggleRecordFavorite(savedRecordId)}
                    compact
                  />
                )}
                <WordExportButton
                  onClick={() => exportWord(buildPdfPayload(result, original))}
                  label="Word"
                />
                <PdfExportButton
                  onClick={() => exportPdf(buildPdfPayload(result, original))}
                  label="PDF"
                />
                <CopyButton
                  text={result.editedText}
                  label="Nusxalash"
                  onCopied={() => notify("success", "Tahrirlangan matn nusxalandi.")}
                />
              </div>
            )}
          </div>

          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <LabLoading message="Matn qayta ishlanmoqda..." />
            </div>
          ) : result ? (
            <div className="flex-1 flex flex-col space-y-4">
              <div className="flex-1 p-4 bg-ivory-light border border-gold/25 rounded-sm text-base text-ink leading-relaxed whitespace-pre-line min-h-[240px]">
                {result.editedText}
              </div>
              <p className="text-xs text-forest leading-relaxed">
                {result.meaningPreservedNote}
              </p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-ivory-light/60 border border-dashed border-gold/35 rounded-sm min-h-[280px]">
              <p className="font-serif text-xl text-ink">
                Tahrirlangan variant shu yerda aks etadi
              </p>
              <p className="text-xs text-ink-muted mt-2 max-w-xs leading-relaxed">
                Chap tomondagi oynaga matn kiriting, uslubni tanlang va natijani
                yonma-yon solishtiring.
              </p>
            </div>
          )}
        </div>
      </div>

      {error && <LabError message={error} />}

      {/* Summary & Change Breakdown */}
      {!loading && result && (
        <article className="bg-ivory-light border border-gold/30 rounded-sm p-6 sm:p-8 space-y-6 animate-view-enter">
          <div>
            <h3 className="font-serif text-2xl font-semibold text-ink mb-2">
              Muharrir izohi
            </h3>
            <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
              {result.summary}
            </p>
          </div>

          {result.changes && result.changes.length > 0 && (
            <section>
              <h4 className="font-serif text-xl font-semibold text-ink mb-3">
                Asosiy tuzatishlar
              </h4>
              <div className="divide-y divide-gold/25 border-t border-b border-gold/25">
                {result.changes.map((c, idx) => (
                  <div key={idx} className="py-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 text-sm">
                    <div className="md:col-span-4 text-ink-muted line-through decoration-burgundy/40">
                      {c.before}
                    </div>
                    <div className="md:col-span-4 font-medium text-forest">
                      {c.after}
                    </div>
                    <div className="md:col-span-4 text-ink-muted leading-relaxed">
                      {c.reason}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <SessionFollowUp
            labId="editor"
            scopeLabel={EDITOR_MODES.find((m) => m.id === mode)?.label ?? "Matn tahriri"}
            contextSummary={`Asl matn: ${original}\nTahrirlangan matn: ${result.editedText}\nMuharrir izohi: ${result.summary}`}
            messages={followUps}
            onUpdateMessages={setFollowUps}
            placeholder="Masalan: Yana ham qisqaroq yoki rasmiyroq variantini bering..."
          />

          <AiResponseFooter
            sourceName="O‘zbek adabiy tili va tahrir me’yorlari"
            isVerifiedSource={false}
            onReportError={(errorCategory, comment) => {
              const res = submitErrorReport({
                labLabel: "Matn muharriri",
                itemTitle: original.trim().slice(0, 80) || "Tahrir natijasi",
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
