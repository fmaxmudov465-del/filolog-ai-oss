import { useState } from "react";
import { ScrollText, RotateCcw } from "lucide-react";
import type { FollowUpMessage, PostMakerResult } from "../../types/filolog";
import { POST_FORMATS, POST_STYLES, SAMPLE_INPUTS } from "../../data/uzbekContent";
import { analyzeWithFilolog } from "../../services/filologApi";
import { CopyButton, FavoriteButton, OrnamentalDivider, PdfExportButton, WordExportButton } from "../Ornament";
import { LabEmpty, LabError, LabLoading, SessionFollowUp } from "../LabChrome";
import { AiResponseFooter } from "../AiResponseFooter";
import { submitErrorReport } from "../../services/errorReports";
import { useLabActions } from "../../context/LabActionsContext";

export function PostMakerLab({
  onRecordHistory,
}: {
  onRecordHistory: (mode: string, text: string) => void;
}) {
  const [format, setFormat] = useState<string>(POST_FORMATS[0].id);
  const [style, setStyle] = useState<string>(POST_STYLES[1].id);
  const [topic, setTopic] = useState("");
  const [result, setResult] = useState<PostMakerResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [followUps, setFollowUps] = useState<FollowUpMessage[]>([]);
  const [savedRecordId, setSavedRecordId] = useState<string | null>(null);
  const { saveRecord, toggleRecordFavorite, isRecordFavorite, exportPdf, exportWord, notify } =
    useLabActions();

  const buildPdfPayload = (res: PostMakerResult, origTopic: string) => ({
    title: res.title,
    subtitle: `${POST_FORMATS.find((f) => f.id === format)?.label ?? format} · ${
      POST_STYLES.find((s) => s.id === style)?.label ?? style
    }`,
    labLabel: "Filolog PostMaker",
    timestamp: new Date().toISOString(),
    originalText: origTopic,
    sections: [
      { heading: "Post matni", body: res.content },
      ...(res.interactiveOptions?.length
        ? [{ heading: "Tanlov variantlari", items: res.interactiveOptions }]
        : []),
      ...(res.correctAnswerNote
        ? [{ heading: "To‘g‘ri javob izohi", body: res.correctAnswerNote }]
        : []),
      { heading: "Muhokamaga chorlov", body: res.callToAction },
      ...(res.hashtags?.length
        ? [
            {
              heading: "Heshteglar",
              body: res.hashtags
                .map((h) => (h.startsWith("#") ? h : `#${h}`))
                .join("  "),
            },
          ]
        : []),
    ],
    footerNote: res.factCheckNote,
  });

  const handleGenerate = async () => {
    const cleaned = topic.trim();
    if (!cleaned) {
      const msg = "Iltimos, post mavzusi yoki asosiy g‘oyani kiriting.";
      setError(msg);
      notify("error", msg);
      return;
    }
    setError(null);
    setLoading(true);
    setFollowUps([]);
    notify("info", "Adabiy-ma’rifiy kontent tayyorlanmoqda...");
    try {
      const data = await analyzeWithFilolog<PostMakerResult>({
        lab: "postmaker",
        mode: `${format}:${style}`,
        text: cleaned,
        options: {
          format: POST_FORMATS.find((f) => f.id === format)?.label,
          writingStyle: POST_STYLES.find((s) => s.id === style)?.label,
        },
      });
      setResult(data);
      const copyOut = [
        data.title,
        "",
        data.content,
        data.callToAction ? `\n${data.callToAction}` : "",
        data.hashtags?.length
          ? `\n${data.hashtags.map((h) => (h.startsWith("#") ? h : `#${h}`)).join(" ")}`
          : "",
      ]
        .filter(Boolean)
        .join("\n");
      const saved = saveRecord({
        lab: "postmaker",
        labLabel: "Filolog PostMaker",
        mode: POST_FORMATS.find((f) => f.id === format)?.label ?? format,
        title: data.title,
        inputPreview: cleaned.slice(0, 140),
        inputText: cleaned,
        copyText: copyOut,
        pdfPayload: buildPdfPayload(data, cleaned),
      });
      setSavedRecordId(saved.id);
      onRecordHistory(format, cleaned.slice(0, 140));
      notify("success", "Post tayyorlandi va arxivga saqlandi.");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Kontent yaratishda xatolik yuz berdi.";
      setError(msg);
      notify("error", msg);
    } finally {
      setLoading(false);
    }
  };

  const formattedPost = result
    ? [
        result.title,
        "",
        result.content,
        result.interactiveOptions?.length
          ? "\nVariantlar:\n" +
            result.interactiveOptions.map((o, i) => `${i + 1}. ${o}`).join("\n")
          : "",
        result.callToAction ? `\n${result.callToAction}` : "",
        result.hashtags?.length
          ? `\n${result.hashtags
              .map((h) => (h.startsWith("#") ? h : `#${h}`))
              .join(" ")}`
          : "",
      ]
        .filter((part, idx) => part !== "" || idx === 1)
        .join("\n")
    : "";

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls */}
        <div className="lg:col-span-5 bg-ivory-light border border-gold/30 rounded-sm p-5 sm:p-6 space-y-5">
          <div>
            <label
              htmlFor="post-format"
              className="block text-xs font-medium text-burgundy mb-2"
            >
              Kontent turi
            </label>
            <select
              id="post-format"
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-ivory border border-gold/30 rounded-sm text-ink focus:border-forest focus:outline-none"
            >
              {POST_FORMATS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="text-xs font-medium text-burgundy mb-2">
              Yozish uslubi
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2">
              {POST_STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStyle(s.id)}
                  className={`px-4 py-2 text-sm text-left font-medium rounded-sm border transition-colors cursor-pointer ${
                    style === s.id
                      ? "bg-forest text-ivory border-forest"
                      : "bg-ivory text-ink-muted border-gold/30 hover:border-gold hover:text-ink"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="post-topic"
                className="text-xs font-medium text-burgundy"
              >
                Mavzu, asar yoki g‘oya
              </label>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setTopic(SAMPLE_INPUTS.postmaker)}
                  className="text-forest hover:underline cursor-pointer"
                >
                  Namuna
                </button>
                {topic && (
                  <button
                    type="button"
                    onClick={() => {
                      setTopic("");
                      setResult(null);
                      setError(null);
                      setFollowUps([]);
                    }}
                    className="text-burgundy hover:underline cursor-pointer inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Tozalash</span>
                  </button>
                )}
              </div>
            </div>
            <textarea
              id="post-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              rows={5}
              placeholder="Masalan: Kitobxonlik madaniyati, Abdulla Qahhor hikoyalari yoki ona tilining sofligi haqida..."
              className="w-full p-3.5 text-sm bg-ivory border border-gold/30 rounded-sm text-ink placeholder:text-ink-soft focus:border-forest focus:outline-none leading-relaxed resize-y"
            />
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft transition-colors cursor-pointer disabled:opacity-60"
          >
            <ScrollText className="w-4 h-4" />
            <span>{loading ? "Tayyorlanmoqda..." : "Post yaratish"}</span>
          </button>
        </div>

        {/* Preview */}
        <div className="lg:col-span-7 space-y-5">
          {error && <LabError message={error} />}
          {loading && <LabLoading message="Adabiy-ma’rifiy kontent tayyorlanmoqda..." />}

          {!loading && !result && (
            <LabEmpty
              title="Nashr loyihasi shu yerda tayyor bo‘ladi"
              description="Chap tomondan kontent turi va uslubini tanlang, mavzuni kiriting — Telegram va ijtimoiy tarmoqlar uchun tayyor matn yaratiladi."
            />
          )}

          {!loading && result && (
            <article className="bg-ivory-light border border-gold/35 rounded-sm p-6 sm:p-8 space-y-6 animate-view-enter">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gold/25 pb-4">
                <div>
                  <p className="text-xs font-medium text-burgundy">
                    {POST_FORMATS.find((f) => f.id === format)?.label} ·{" "}
                    {POST_STYLES.find((s) => s.id === style)?.label}
                  </p>
                  <h2 className="font-serif text-3xl font-semibold text-ink mt-1.5">
                    {result.title}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {savedRecordId && (
                    <FavoriteButton
                      active={isRecordFavorite(savedRecordId)}
                      onClick={() => toggleRecordFavorite(savedRecordId)}
                    />
                  )}
                  <WordExportButton
                    onClick={() => exportWord(buildPdfPayload(result, topic))}
                  />
                  <PdfExportButton
                    onClick={() => exportPdf(buildPdfPayload(result, topic))}
                  />
                  <CopyButton
                    text={formattedPost}
                    label="To‘liq nusxalash"
                    onCopied={() => notify("success", "Post matni nusxalandi.")}
                  />
                </div>
              </div>

              <div className="text-base text-ink leading-relaxed whitespace-pre-line">
                {result.content}
              </div>

              {result.interactiveOptions && result.interactiveOptions.length > 0 && (
                <section className="p-5 bg-parchment/55 border border-gold/30 rounded-sm space-y-2.5">
                  <h3 className="font-serif text-lg font-semibold text-ink">
                    Tanlov variantlari
                  </h3>
                  <ul className="space-y-1.5 text-sm text-ink">
                    {result.interactiveOptions.map((opt, idx) => (
                      <li key={idx} className="tabular-nums">
                        {idx + 1}. {opt}
                      </li>
                    ))}
                  </ul>
                  {result.correctAnswerNote && (
                    <p className="text-xs text-forest pt-2 border-t border-gold/20">
                      To‘g‘ri javob izohi: {result.correctAnswerNote}
                    </p>
                  )}
                </section>
              )}

              {result.callToAction && (
                <p className="font-serif italic text-lg text-burgundy border-t border-b border-gold/20 py-4">
                  {result.callToAction}
                </p>
              )}

              {result.hashtags && result.hashtags.length > 0 && (
                <p className="text-xs text-forest font-medium">
                  {result.hashtags
                    .map((h) => (h.startsWith("#") ? h : `#${h}`))
                    .join("  ")}
                </p>
              )}

              {result.factCheckNote && (
                <p className="text-xs text-ink-soft leading-relaxed">
                  Eslatma: {result.factCheckNote}
                </p>
              )}

              <OrnamentalDivider />

              <SessionFollowUp
                labId="postmaker"
                scopeLabel={result.title}
                contextSummary={`Post sarlavhasi: ${result.title}\nMatn: ${result.content}`}
                messages={followUps}
                onUpdateMessages={setFollowUps}
                placeholder="Masalan: Ushbu postning sarlavhasiga 3 ta muqobil variant yozing..."
              />

              <AiResponseFooter
                sourceName="Filolog PostMaker — fakt va iqtiboslarni tekshiring"
                isVerifiedSource={false}
                onReportError={(errorCategory, comment) => {
                  const res = submitErrorReport({
                    labLabel: "Filolog PostMaker",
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
        </div>
      </div>
    </div>
  );
}
