import { useEffect, useState } from "react";
import {
  Search,
  ArrowRight,
  BookOpen,
  Compass,
  Feather,
  GitBranch,
  History,
  Layers,
  Quote,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  ExternalLink,
} from "lucide-react";
import type {
  ClassicalEquivalentDetail,
  FollowUpMessage,
  LexicographerResult,
  PdfDocumentPayload,
  SourceCitation,
} from "../../types/filolog";
import { CLASSICAL_COUPLETS, DAILY_WORD, RARE_WORDS } from "../../data/uzbekContent";
import { analyzeWithFilolog, formatCoupletCopyText } from "../../services/filologApi";
import { submitErrorReport } from "../../services/errorReports";
import {
  CopyButton,
  FavoriteButton,
  OrnamentalDivider,
  PdfExportButton,
  WordExportButton,
} from "../Ornament";
import { CoupletCard } from "../CoupletCard";
import { LabEmpty, LabError, LabLoading, SessionFollowUp } from "../LabChrome";
import { SourcesCard, reliabilityMeta } from "../SourcesCard";
import { AiResponseFooter } from "../AiResponseFooter";
import { useLabActions } from "../../context/LabActionsContext";

interface LexicographerLabProps {
  initialText?: string;
  onRecordHistory: (mode: string, text: string) => void;
}

const ALL_FUNCTIONAL_STYLES = [
  "Badiiy",
  "Ilmiy",
  "Publitsistik",
  "So‘zlashuv",
  "Rasmiy",
];

function normalizeCertainty(
  raw?: string
): "tasdiqlangan" | "taxminiy" | "tasdiqlanmagan" {
  const val = (raw ?? "").toLowerCase().trim();
  if (val === "aniq" || val === "tasdiqlangan") return "tasdiqlangan";
  if (val === "taxminiy") return "taxminiy";
  return "tasdiqlanmagan";
}

function isSafeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

function buildClassicalItems(res: LexicographerResult): ClassicalEquivalentDetail[] {
  if (res.classicalDetails && res.classicalDetails.length > 0) {
    return res.classicalDetails;
  }
  return (res.classicalEquivalents ?? []).map((raw) => {
    const parts = raw.split(/\s*[—–-]\s*/);
    const term = (parts[0] || raw).trim();
    const explanation =
      parts.length > 1 ? parts.slice(1).join(" — ").trim() : "Tarixiy/mumtoz muqobil.";
    return {
      term,
      explanation,
      verificationStatus: "tasdiqlanmagan",
    };
  });
}

export function LexicographerLab({
  initialText = "",
  onRecordHistory,
}: LexicographerLabProps) {
  const [query, setQuery] = useState(initialText);
  const [result, setResult] = useState<LexicographerResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [followUps, setFollowUps] = useState<FollowUpMessage[]>([]);
  const [savedRecordId, setSavedRecordId] = useState<string | null>(null);
  const {
    saveRecord,
    toggleRecordFavorite,
    isRecordFavorite,
    toggleWordFav,
    isWordFav,
    toggleCoupletFav,
    isCoupletFav,
    getCoupletNote,
    updateCoupletNote,
    openArchive,
    exportPdf,
    exportWord,
    notify,
  } = useLabActions();

  const lexiconCouplets = CLASSICAL_COUPLETS.filter((c) => c.showInLexicon);

  const makeExcerptId = (prefix: string, word: string, text: string) =>
    `${prefix}-${word}-${text}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 110);

  const buildPdfPayload = (res: LexicographerResult): PdfDocumentPayload => {
    const classicalItems = buildClassicalItems(res);
    const sources: SourceCitation[] = res.sources ?? [];

    return {
      title: `${res.word} — Lug‘aviy tadqiqot`,
      subtitle: [
        res.partOfSpeech,
        res.usageDomain || "",
        res.pronunciationNote || "",
      ]
        .filter(Boolean)
        .join(" · "),
      labLabel: "So‘z xazinasi",
      timestamp: new Date().toISOString(),
      sections: [
        { heading: "Lug‘aviy ma’nosi va izohlar", items: res.meanings },
        ...(res.usageDomain || res.stylisticFeatures
          ? [
              {
                heading: "Uslubiy xususiyatlar va qo‘llanish doirasi",
                body: [
                  res.usageDomain
                    ? `Qo‘llanish doirasi: ${res.usageDomain}`
                    : "",
                  res.stylisticFeatures?.styles?.length
                    ? `Funksional uslublar: ${res.stylisticFeatures.styles.join(", ")}`
                    : "",
                  res.stylisticFeatures?.registerNote || "",
                ]
                  .filter(Boolean)
                  .join("\n"),
              },
            ]
          : []),
        {
          heading: "Leksik munosabatlar",
          items: [
            `Sinonimlar: ${res.synonyms.join(", ") || "qayd etilmadi"}`,
            `Antonimlar: ${res.antonyms.join(", ") || "qayd etilmadi"}`,
            ...(res.paronyms?.length
              ? res.paronyms.map((p) => `Paronim: ${p.word} — ${p.difference}`)
              : []),
            ...(res.homonyms?.length
              ? res.homonyms.map((h) => `Shakldosh: ${h.word} — ${h.meaning}`)
              : []),
          ],
        },
        {
          heading: `Etimologiya (${
            reliabilityMeta(normalizeCertainty(res.etymology.certainty)).label
          })`,
          body: res.etymology.origin,
          accent:
            normalizeCertainty(res.etymology.certainty) === "tasdiqlangan"
              ? ("fact" as const)
              : ("uncertain" as const),
        },
        {
          heading: "So‘z yasalishi va grammatika",
          body: `${res.wordFormation}\n\n${res.grammarNotes}`,
        },
        { heading: "Qo‘llanilish misollari", items: res.examples },
        { heading: "Badiiy qo‘llanilish", body: res.literaryUsage },
        ...(classicalItems.length
          ? [
              {
                heading: "Mumtoz va eski o‘zbek tilidagi muqobillar",
                items: classicalItems.map((c) => {
                  const src = [
                    c.sourceName,
                    c.sourceAuthor ? `(${c.sourceAuthor})` : "",
                    c.sourceWork && c.sourceWork !== c.sourceName
                      ? c.sourceWork
                      : "",
                    c.pageOrLink,
                  ]
                    .filter(Boolean)
                    .join(" ");
                  const badge =
                    c.verificationStatus === "tasdiqlangan"
                      ? "Tasdiqlangan"
                      : c.verificationStatus === "taxminiy"
                      ? "Taxminiy"
                      : "AI talqini — manba bilan tasdiqlanmagan";
                  return `${c.term} — ${c.explanation}${
                    src ? ` | Manba: ${src}` : ""
                  } [${badge}]`;
                }),
                accent: "interpretation" as const,
              },
            ]
          : []),
      ],
      sources,
      footerNote:
        "Ushbu tahlil FILOLOG AI platformasida shakllantirildi. Ilmiy ishlarda ma’lumotlarni «O‘zbek tilining izohli lug‘ati» va rasmiy akademik manbalar bilan tekshirish tavsiya etiladi.",
    };
  };

  const buildCopyText = (data: LexicographerResult): string => {
    const classicalItems = buildClassicalItems(data);
    const parts = [
      `${data.word} (${data.partOfSpeech})${
        data.usageDomain ? ` · Qo‘llanish doirasi: ${data.usageDomain}` : ""
      }`,
      data.pronunciationNote ? `Talaffuz / urg‘u: ${data.pronunciationNote}` : "",
      `\nMa’nolari:\n${data.meanings.map((m, i) => `${i + 1}. ${m}`).join("\n")}`,
      data.stylisticFeatures?.styles?.length
        ? `\nUslubiy xususiyatlar: ${data.stylisticFeatures.styles.join(", ")}\n${data.stylisticFeatures.registerNote}`
        : "",
      `\nSinonimlar: ${data.synonyms.join(", ") || "—"}`,
      `Antonimlar: ${data.antonyms.join(", ") || "—"}`,
      data.paronyms?.length
        ? `Paronimlar: ${data.paronyms.map((p) => `${p.word} (${p.difference})`).join("; ")}`
        : "",
      data.homonyms?.length
        ? `Shakldoshlar: ${data.homonyms.map((h) => `${h.word} (${h.meaning})`).join("; ")}`
        : "",
      `\nEtimologiya (${data.etymology.certainty}): ${data.etymology.origin}`,
      `So‘z yasalishi: ${data.wordFormation}`,
      `Grammatika: ${data.grammarNotes}`,
      classicalItems.length
        ? `\nMumtoz va eski o‘zbek tilidagi muqobillar:\n${classicalItems
            .map((c) => {
              const label =
                c.verificationStatus === "tasdiqlangan"
                  ? "Tasdiqlangan"
                  : c.verificationStatus === "taxminiy"
                  ? "Taxminiy"
                  : "AI talqini — manba bilan tasdiqlanmagan";
              return `- ${c.term}: ${c.explanation} [${label}]`;
            })
            .join("\n")}`
        : "",
      data.sources?.length
        ? `\nManbalar:\n${data.sources
            .map(
              (s) =>
                `- ${s.sourceName}${s.author ? ` (${s.author})` : ""} — ${
                  s.workTitle || s.sourceName
                }${s.pageOrLink ? `, ${s.pageOrLink}` : ""}`
            )
            .join("\n")}`
        : "",
    ];
    return parts.filter(Boolean).join("\n");
  };

  const handleLookup = async (wordOverride?: string) => {
    const target = (wordOverride ?? query).trim();
    if (!target) {
      const msg = "Iltimos, izlanayotgan so‘z yoki iborani kiriting.";
      setError(msg);
      notify("error", msg);
      return;
    }
    if (wordOverride) setQuery(wordOverride);
    setError(null);
    setLoading(true);
    setFollowUps([]);
    notify("info", `«${target}» so‘zi lug‘aviy va tarixiy jihatdan tadqiq etilmoqda...`);
    try {
      const data = await analyzeWithFilolog<LexicographerResult>({
        lab: "lexicographer",
        mode: "soz_tadqiqi",
        text: target,
      });
      setResult(data);
      const copyOut = buildCopyText(data);
      const saved = saveRecord({
        lab: "lexicographer",
        labLabel: "So‘z xazinasi",
        mode: "So‘z tadqiqi",
        title: `${data.word} (${data.partOfSpeech})`,
        inputPreview: data.meanings[0] ?? target,
        inputText: target,
        copyText: copyOut,
        pdfPayload: buildPdfPayload(data),
      });
      setSavedRecordId(saved.id);
      onRecordHistory("soz_tadqiqi", target);
      notify("success", `«${data.word}» bo‘yicha ma’lumot arxivga saqlandi.`);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "So‘zni tadqiq etishda xatolik yuz berdi.";
      setError(msg);
      notify("error", msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialText && initialText.trim()) {
      setQuery(initialText.trim());
    }
  }, [initialText]);

  const copySummary = result ? buildCopyText(result) : "";
  const classicalItems = result ? buildClassicalItems(result) : [];
  const activeStyleSet = new Set(
    (result?.stylisticFeatures?.styles ?? []).map((s) => s.toLowerCase().trim())
  );
  const firstVerifiedSource = result?.sources?.find(
    (s) => s.reliability === "tasdiqlangan"
  );
  const primarySource = firstVerifiedSource ?? result?.sources?.[0];
  const etymologyCertainty = result
    ? normalizeCertainty(result.etymology.certainty)
    : "tasdiqlanmagan";
  const etymologyMeta = reliabilityMeta(etymologyCertainty);
  const EtymologyIcon = etymologyMeta.icon;

  return (
    <div className="space-y-8">
      {/* Search bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleLookup();
        }}
        className="bg-ivory-light border border-gold/35 rounded-sm p-5 sm:p-6"
      >
        <label
          htmlFor="lex-input"
          className="block font-serif text-xl font-medium text-ink mb-3"
        >
          So‘z yoki ibora kiriting
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-ink-soft absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              id="lex-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Masalan: tafakkur, sabo, sarchashma, mehr..."
              className="w-full pl-11 pr-4 py-3 text-base bg-ivory border border-gold/40 rounded-sm text-ink placeholder:text-ink-soft focus:border-gold-deep focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-7 py-3 min-h-[46px] text-sm font-medium rounded-sm bg-gold-deep text-ivory hover:bg-gold-text transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <span>{loading ? "Izlanmoqda..." : "Tadqiq etish"}</span>
          </button>
        </div>
      </form>

      {error && <LabError message={error} />}
      {loading && (
        <LabLoading
          message={`«${query}» so‘zining lug‘aviy, uslubiy va tarixiy qatlamlari o‘rganilmoqda...`}
        />
      )}

      {!loading && result && (
        <article className="space-y-5 animate-view-enter">
          {/* 1. Primary Header Card */}
          <header className="bg-ivory-light border border-gold/45 rounded-sm p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-gold-text">
                  <span>{result.partOfSpeech}</span>
                  {result.usageDomain && (
                    <>
                      <span className="text-gold/60">·</span>
                      <span className="text-forest">{result.usageDomain}</span>
                    </>
                  )}
                  {result.pronunciationNote && (
                    <>
                      <span className="text-gold/60">·</span>
                      <span className="text-ink-muted">{result.pronunciationNote}</span>
                    </>
                  )}
                </div>
                <h2 className="font-serif text-4xl sm:text-5xl font-semibold text-ink break-words">
                  {result.word}
                </h2>
                {result.meanings[0] && (
                  <p className="text-sm sm:text-base text-ink-muted leading-relaxed max-w-3xl">
                    {result.meanings[0]}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <FavoriteButton
                  active={isWordFav(result.word)}
                  labelAdd="So‘zni saqlash"
                  labelRemove="Saqlangan"
                  onClick={() =>
                    toggleWordFav({
                      word: result.word,
                      meaning: result.meanings[0] ?? "",
                      layer: result.usageDomain || result.partOfSpeech,
                      example: result.examples[0],
                    })
                  }
                />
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
                  onClick={() => exportWord(buildPdfPayload(result))}
                />
                <PdfExportButton
                  onClick={() => exportPdf(buildPdfPayload(result))}
                />
                <CopyButton
                  text={copySummary}
                  label="Nusxalash"
                  onCopied={() =>
                    notify("success", `«${result.word}» ma’lumoti nusxalandi.`)
                  }
                />
              </div>
            </div>
          </header>

          {/* 2. Lug‘aviy ma’no + Uslubiy xususiyatlar */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <section className="lg:col-span-7 p-5 sm:p-6 bg-ivory-light border border-gold/30 rounded-sm space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-gold/20 pb-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-gold-deep shrink-0" />
                  <h3 className="font-serif text-xl sm:text-2xl font-semibold text-ink">
                    Lug‘aviy ma’nosi va izohlar
                  </h3>
                </div>
                <span className="text-xs text-ink-soft tabular-nums">
                  {result.meanings.length} ta izoh
                </span>
              </div>
              <ol className="space-y-3 text-sm sm:text-base text-ink leading-relaxed">
                {result.meanings.map((m, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 p-3 bg-ivory border border-gold/15 rounded-sm"
                  >
                    <span className="font-serif text-base font-semibold text-gold-text tabular-nums shrink-0 w-5">
                      {idx + 1}.
                    </span>
                    <span className="flex-1 min-w-0 break-words">{m}</span>
                  </li>
                ))}
              </ol>
            </section>

            <section className="lg:col-span-5 p-5 sm:p-6 bg-parchment/50 border border-gold/35 rounded-sm space-y-4 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b border-gold/25 pb-3">
                  <Compass className="w-4 h-4 text-burgundy shrink-0" />
                  <h3 className="font-serif text-xl sm:text-2xl font-semibold text-ink">
                    Uslubiy xususiyatlar
                  </h3>
                </div>

                {result.usageDomain && (
                  <div className="p-3 bg-ivory-light border border-gold/25 rounded-sm">
                    <p className="text-[11px] font-medium text-ink-soft uppercase tracking-wide">
                      Qo‘llanish doirasi
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-ink">
                      {result.usageDomain}
                    </p>
                  </div>
                )}

                <div>
                  <p className="text-[11px] font-medium text-ink-soft uppercase tracking-wide mb-2">
                    Funksional uslublar
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2">
                    {ALL_FUNCTIONAL_STYLES.map((styleName) => {
                      const isActive = Array.from(activeStyleSet).some((s) =>
                        s.includes(styleName.toLowerCase().slice(0, 5))
                      );
                      return (
                        <div
                          key={styleName}
                          className={`px-3 py-2 text-xs font-medium rounded-sm border flex items-center gap-2 ${
                            isActive
                              ? "border-forest/45 bg-forest/10 text-forest"
                              : "border-gold/20 bg-ivory/60 text-ink-soft"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rotate-45 shrink-0 ${
                              isActive ? "bg-forest" : "bg-gold/30"
                            }`}
                            aria-hidden="true"
                          />
                          <span>{styleName}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed pt-3 border-t border-gold/20">
                {result.stylisticFeatures?.registerNote ||
                  result.grammarNotes}
              </p>
            </section>
          </div>

          {/* 3. Leksik munosabatlar Card (Sinonim, Antonim, Paronim, Shakldosh) */}
          <section className="p-5 sm:p-6 bg-ivory-light border border-gold/30 rounded-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-gold/20 pb-3">
              <GitBranch className="w-4 h-4 text-forest shrink-0" />
              <h3 className="font-serif text-xl sm:text-2xl font-semibold text-ink">
                Leksik munosabatlar
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-ivory border border-forest/20 rounded-sm space-y-1.5">
                <h4 className="text-xs font-semibold text-forest uppercase tracking-wide">
                  Sinonimlar (ma’nodoshlar)
                </h4>
                <p className="text-sm text-ink leading-relaxed break-words">
                  {result.synonyms.length > 0
                    ? result.synonyms.join(" · ")
                    : "Aniq sinonimi qayd etilmadi."}
                </p>
              </div>

              <div className="p-4 bg-ivory border border-burgundy/20 rounded-sm space-y-1.5">
                <h4 className="text-xs font-semibold text-burgundy uppercase tracking-wide">
                  Antonimlar (zid ma’noli so‘zlar)
                </h4>
                <p className="text-sm text-ink leading-relaxed break-words">
                  {result.antonyms.length > 0
                    ? result.antonyms.join(" · ")
                    : "To‘g‘ridan-to‘g‘ri antonimi mavjud emas."}
                </p>
              </div>

              <div className="p-4 bg-ivory border border-gold/30 rounded-sm space-y-2">
                <h4 className="text-xs font-semibold text-gold-text uppercase tracking-wide">
                  Paronimlar
                </h4>
                {result.paronyms && result.paronyms.length > 0 ? (
                  <ul className="space-y-1.5 text-sm text-ink leading-relaxed">
                    {result.paronyms.map((p, idx) => (
                      <li key={idx} className="break-words">
                        <span className="font-semibold text-ink">{p.word}</span>
                        <span className="text-ink-muted"> — {p.difference}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-ink-soft italic">
                    Ushbu so‘z uchun keng tarqalgan paronim qayd etilmadi.
                  </p>
                )}
              </div>

              <div className="p-4 bg-ivory border border-academic-blue/25 rounded-sm space-y-2">
                <h4 className="text-xs font-semibold text-academic-blue uppercase tracking-wide">
                  Shakldoshlar (omonimlar)
                </h4>
                {result.homonyms && result.homonyms.length > 0 ? (
                  <ul className="space-y-1.5 text-sm text-ink leading-relaxed">
                    {result.homonyms.map((h, idx) => (
                      <li key={idx} className="break-words">
                        <span className="font-semibold text-ink">{h.word}</span>
                        <span className="text-ink-muted"> — {h.meaning}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-ink-soft italic">
                    Ushbu so‘zda shakldosh (omonim) qatlami qayd etilmadi.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* 4. Etimologiya & So‘z yasalishi va grammatika Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <section className="p-5 sm:p-6 bg-parchment/55 border border-gold/35 rounded-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gold/25 pb-2.5">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-burgundy shrink-0" />
                  <h4 className="font-serif text-xl font-semibold text-ink">
                    Kelib chiqishi (etimologiya)
                  </h4>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-sm border ${etymologyMeta.className}`}
                >
                  <EtymologyIcon className="w-3 h-3 shrink-0" />
                  <span>{etymologyMeta.label}</span>
                </span>
              </div>
              <p className="text-sm text-ink leading-relaxed break-words">
                {result.etymology.origin}
              </p>
            </section>

            <section className="p-5 sm:p-6 bg-ivory-light border border-gold/30 rounded-sm space-y-3">
              <div className="flex items-center gap-2 border-b border-gold/20 pb-2.5">
                <Layers className="w-4 h-4 text-forest shrink-0" />
                <h4 className="font-serif text-xl font-semibold text-ink">
                  So‘z yasalishi va grammatika
                </h4>
              </div>
              <div className="space-y-2.5 text-sm text-ink-muted leading-relaxed">
                <p className="break-words">
                  <span className="font-semibold text-ink">Tuzilishi va yasalishi:</span>{" "}
                  {result.wordFormation}
                </p>
                <p className="pt-2.5 border-t border-gold/15 break-words">
                  <span className="font-semibold text-ink">Grammatik xususiyat:</span>{" "}
                  {result.grammarNotes}
                </p>
              </div>
            </section>
          </div>

          {/* 5. Qo‘llanilish misollari va badiiy qo‘llanish Card */}
          <section className="p-5 sm:p-6 bg-ivory-light border border-gold/30 rounded-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-gold/20 pb-3">
              <Quote className="w-4 h-4 text-gold-deep shrink-0" />
              <h3 className="font-serif text-xl sm:text-2xl font-semibold text-ink">
                Qo‘llanilish misollari va badiiy nutq
              </h3>
            </div>
            <ul className="space-y-3 text-base font-serif italic text-ink">
              {result.examples.map((ex, idx) => {
                const exId = makeExcerptId("lex-ex", result.word, ex);
                const saved = isCoupletFav(exId);
                return (
                  <li
                    key={idx}
                    className="p-3.5 bg-ivory border border-gold/25 rounded-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <span className="leading-relaxed break-words">“{ex}”</span>
                    <div className="flex items-center gap-2 shrink-0 not-italic font-sans">
                      <CopyButton
                        text={formatCoupletCopyText({
                          lines: ex,
                          author: "So‘z xazinasi misoli",
                          source: result.word,
                          genre: result.partOfSpeech,
                        })}
                        label="Nusxa"
                        onCopied={() =>
                          notify("success", "Misol manbasi bilan nusxalandi.")
                        }
                      />
                      <FavoriteButton
                        active={saved}
                        compact
                        onClick={() =>
                          toggleCoupletFav({
                            id: exId,
                            lines: ex,
                            author: "So‘z xazinasi",
                            source: `«${result.word}» misoli`,
                            genre: result.partOfSpeech,
                            contextNote: result.meanings[0] ?? "",
                            targetLab: "lexicographer",
                          })
                        }
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="p-3.5 bg-parchment/45 border border-gold/20 rounded-sm text-sm text-ink-muted leading-relaxed">
              <span className="font-semibold text-ink">Badiiy qo‘llanilish:</span>{" "}
              {result.literaryUsage}
            </p>
          </section>

          {/* 6. Tarixiy va mumtoz til bo‘limi (Expanded Card) */}
          <section className="p-5 sm:p-6 bg-ivory-light border border-burgundy/30 rounded-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-burgundy/20 pb-3">
              <div className="flex items-center gap-2">
                <Feather className="w-4 h-4 text-burgundy shrink-0" />
                <h3 className="font-serif text-xl sm:text-2xl font-semibold text-ink">
                  Mumtoz va eski o‘zbek tilidagi muqobillar
                </h3>
              </div>
              <span className="text-xs text-ink-soft">
                Tarixiy leksikologiya · {classicalItems.length} ta muqobil
              </span>
            </div>

            {classicalItems.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {classicalItems.map((eq, idx) => {
                  const eqId = makeExcerptId("lex-eq", result.word, eq.term);
                  const hasSource = Boolean(
                    eq.sourceName?.trim() ||
                      eq.sourceAuthor?.trim() ||
                      eq.sourceWork?.trim()
                  );
                  const status: "tasdiqlangan" | "taxminiy" | "tasdiqlanmagan" =
                    hasSource ? eq.verificationStatus : "tasdiqlanmagan";
                  const BadgeIcon =
                    status === "tasdiqlangan"
                      ? ShieldCheck
                      : status === "taxminiy"
                      ? ShieldQuestion
                      : ShieldAlert;
                  const badgeClass =
                    status === "tasdiqlangan"
                      ? "border-forest/30 bg-forest/8 text-forest"
                      : status === "taxminiy"
                      ? "border-gold/45 bg-parchment text-gold-text"
                      : "border-burgundy/35 bg-burgundy/8 text-burgundy";
                  const badgeLabel =
                    status === "tasdiqlangan"
                      ? "Tasdiqlangan manba"
                      : status === "taxminiy"
                      ? "Taxminiy — tekshiring"
                      : "AI talqini — manba bilan tasdiqlanmagan";
                  const safeUrl = isSafeExternalUrl(eq.pageOrLink);

                  return (
                    <div
                      key={`${eq.term}-${idx}`}
                      className="p-4 bg-ivory border border-gold/25 rounded-sm flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <h4 className="font-serif text-2xl font-semibold text-burgundy break-words">
                            {eq.term}
                          </h4>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-sm border shrink-0 ${badgeClass}`}
                          >
                            <BadgeIcon className="w-3 h-3 shrink-0" />
                            <span>{badgeLabel}</span>
                          </span>
                        </div>

                        <p className="text-sm text-ink leading-relaxed break-words">
                          {eq.explanation}
                        </p>

                        {hasSource ? (
                          <div className="p-2.5 bg-parchment/50 border border-gold/20 rounded-sm text-xs text-ink-muted space-y-0.5">
                            {eq.sourceName && (
                              <p className="break-words">
                                <span className="font-semibold text-ink">Manba:</span>{" "}
                                {eq.sourceName}
                              </p>
                            )}
                            {eq.sourceAuthor && (
                              <p className="break-words">
                                <span className="font-semibold text-ink">Muallif:</span>{" "}
                                {eq.sourceAuthor}
                              </p>
                            )}
                            {eq.sourceWork && eq.sourceWork !== eq.sourceName && (
                              <p className="break-words">
                                <span className="font-semibold text-ink">
                                  Asar / lug‘at:
                                </span>{" "}
                                {eq.sourceWork}
                              </p>
                            )}
                            {eq.pageOrLink && (
                              <p className="break-words">
                                <span className="font-semibold text-ink">
                                  Sahifa / havola:
                                </span>{" "}
                                {safeUrl ? (
                                  <a
                                    href={safeUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-forest underline"
                                  >
                                    <span>{eq.pageOrLink}</span>
                                    <ExternalLink className="w-3 h-3 shrink-0" />
                                  </a>
                                ) : (
                                  <span>{eq.pageOrLink}</span>
                                )}
                              </p>
                            )}
                          </div>
                        ) : (
                          <p className="text-[11px] text-burgundy/90 italic">
                            AI talqini — manba bilan tasdiqlanmagan.
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-gold/15">
                        <CopyButton
                          text={`${result.word} — ${eq.term}: ${eq.explanation}${
                            hasSource
                              ? ` (Manba: ${eq.sourceName || eq.sourceWork})`
                              : " [AI talqini — manba bilan tasdiqlanmagan]"
                          }`}
                          label="Nusxa"
                          onCopied={() =>
                            notify("success", "Mumtoz muqobil nusxalandi.")
                          }
                        />
                        <FavoriteButton
                          active={isCoupletFav(eqId)}
                          compact
                          onClick={() =>
                            toggleCoupletFav({
                              id: eqId,
                              lines: `${eq.term} — ${eq.explanation}`,
                              author: eq.sourceAuthor || "Mumtoz lug‘at qatlami",
                              source:
                                eq.sourceWork ||
                                eq.sourceName ||
                                `«${result.word}» muqobili`,
                              genre: "Mumtoz muqobil",
                              contextNote: result.literaryUsage,
                              targetLab: "lexicographer",
                            })
                          }
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-ink-muted leading-relaxed">
                Ushbu so‘z uchun mumtoz yoki eski o‘zbek tilida tasdiqlangan alohida muqobil topilmadi.{" "}
                <span className="text-burgundy font-medium">
                  AI talqini — manba bilan tasdiqlanmagan.
                </span>
              </p>
            )}
          </section>

          {/* 7. Manbalar tizimi Card */}
          <SourcesCard
            sources={result.sources}
            knowledgeSources={result.knowledgeSources}
          />

          {/* 8. Joriy sessiya muhokamasi Card */}
          <SessionFollowUp
            labId="lexicographer"
            scopeLabel={result.word}
            contextSummary={[
              `So‘z: ${result.word} (${result.partOfSpeech})`,
              result.usageDomain ? `Qo‘llanish doirasi: ${result.usageDomain}` : "",
              `Ma’nolari: ${result.meanings.join("; ")}`,
              result.stylisticFeatures?.styles?.length
                ? `Uslublar: ${result.stylisticFeatures.styles.join(", ")} (${result.stylisticFeatures.registerNote})`
                : "",
              `Sinonimlar: ${result.synonyms.join(", ") || "yo‘q"}`,
              `Antonimlar: ${result.antonyms.join(", ") || "yo‘q"}`,
              result.paronyms?.length
                ? `Paronimlar: ${result.paronyms.map((p) => `${p.word} — ${p.difference}`).join("; ")}`
                : "",
              result.homonyms?.length
                ? `Shakldoshlar: ${result.homonyms.map((h) => `${h.word} — ${h.meaning}`).join("; ")}`
                : "",
              `Etimologiya (${result.etymology.certainty}): ${result.etymology.origin}`,
              classicalItems.length
                ? `Mumtoz muqobillar: ${classicalItems.map((c) => `${c.term} (${c.explanation})`).join("; ")}`
                : "",
            ]
              .filter(Boolean)
              .join("\n")}
            messages={followUps}
            onUpdateMessages={setFollowUps}
            quickPrompts={[
              `«${result.word}» so‘zi ishtirokida 3 ta badiiy va rasmiy gap tuzing`,
              `«${result.word}» ning sinonimlaridan ma’no nozikligi bilan farqi nima?`,
              `«${result.word}» mumtoz adabiyotda qanday ohangda ishlatiladi?`,
            ]}
            placeholder={`Masalan: «${result.word}» so‘zi ishtirokida 3 ta rasmiy gap tuzib bering...`}
          />

          {/* 9. Sourced footer & Error Report */}
          <AiResponseFooter
            sourceName={primarySource?.sourceName}
            sourceAuthor={primarySource?.author}
            workTitle={primarySource?.workTitle}
            pageOrLink={primarySource?.pageOrLink}
            isVerifiedSource={Boolean(firstVerifiedSource)}
            onReportError={(errorCategory, comment) => {
              const res = submitErrorReport({
                labLabel: "So‘z xazinasi",
                itemTitle: result.word,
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

      {!loading && !result && (
        <LabEmpty
          title="Lug‘aviy tadqiqot kutmoqda"
          description="Istalgan o‘zbekcha so‘zni yuqorida izlang yoki quyidagi «Bugungi so‘z» va «Unutilayotgan so‘zlar» bo‘limidan birini tanlang."
        />
      )}

      <OrnamentalDivider />

      {/* Bugungi so‘z + Unutilayotgan so‘zlar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-4 overflow-hidden bg-parchment/75 border border-gold/40 rounded-sm flex flex-col justify-between">
          <span className="block w-full h-[3px] bg-gold shrink-0" aria-hidden="true" />
          <div className="p-7 flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <p className="text-xs font-medium text-gold-text">
                  Bugungi so‘z · {DAILY_WORD.layer}
                </p>
                <FavoriteButton
                  active={isWordFav(DAILY_WORD.word)}
                  compact
                  onClick={() =>
                    toggleWordFav({
                      word: DAILY_WORD.word,
                      meaning: DAILY_WORD.meaning,
                      layer: DAILY_WORD.layer,
                      example: DAILY_WORD.example,
                    })
                  }
                />
              </div>
              <h3 className="font-serif text-5xl font-semibold text-ink">
                {DAILY_WORD.word}
              </h3>
              <p className="mt-4 text-sm text-ink leading-relaxed">
                {DAILY_WORD.meaning}
              </p>
              <p className="mt-3 font-serif italic text-lg text-ink-muted">
                “{DAILY_WORD.example}”
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleLookup(DAILY_WORD.word)}
              className="mt-6 inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-medium rounded-sm bg-gold-deep text-ivory hover:bg-gold-text transition-colors cursor-pointer"
            >
              <span>Batafsil o‘rganish</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-8">
          <h3 className="font-serif text-3xl font-semibold text-ink mb-4">
            Unutilayotgan so‘zlar
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
            {RARE_WORDS.map((item) => (
              <div
                key={item.word}
                className="p-4 text-left bg-ivory-light border border-gold/25 rounded-sm hover:border-gold hover:bg-ivory transition-colors group flex flex-col justify-between gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleLookup(item.word)}
                    className="text-left flex-1 cursor-pointer"
                  >
                    <span className="font-serif text-2xl font-semibold text-ink group-hover:text-forest transition-colors">
                      {item.word}
                    </span>
                    <span className="block text-[11px] text-ink-soft mt-0.5">
                      {item.layer}
                    </span>
                  </button>
                  <FavoriteButton
                    active={isWordFav(item.word)}
                    compact
                    onClick={() =>
                      toggleWordFav({
                        word: item.word,
                        meaning: item.meaning,
                        layer: item.layer,
                        example: item.example,
                      })
                    }
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleLookup(item.word)}
                  className="text-left text-xs text-ink-muted leading-relaxed cursor-pointer"
                >
                  {item.meaning}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <OrnamentalDivider />

      {/* So‘z xazinasidagi mumtoz baytlar */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-burgundy mb-1">
              So‘z san’ati va lug‘aviy shohidlar · {lexiconCouplets.length} ta bayt
            </p>
            <h3 className="font-serif text-3xl font-semibold text-ink">
              So‘z xazinasidagi mumtoz baytlar
            </h3>
            <p className="text-sm text-ink-muted mt-1 leading-relaxed">
              Har bir baytni muallifi va manbasi bilan bir bosishda nusxalang yoki
              shaxsiy izoh bilan alohida «Mumtoz baytlar» to‘plamiga saqlang.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openArchive("sevimli_bayt")}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-forest hover:underline cursor-pointer whitespace-nowrap shrink-0 min-h-[36px]"
          >
            <span>To‘plamni ochish</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {lexiconCouplets.map((c) => {
            const saved = isCoupletFav(c.id);
            return (
              <CoupletCard
                key={c.id}
                lines={c.lines}
                author={c.author}
                source={c.source}
                genre={c.genre}
                contextNote={c.contextNote}
                sourceNote={c.sourceNote}
                note={getCoupletNote(c.id)}
                saved={saved}
                compact
                onToggleSave={() =>
                  toggleCoupletFav({
                    id: c.id,
                    lines: c.lines,
                    author: c.author,
                    source: c.source,
                    genre: c.genre,
                    contextNote: c.contextNote,
                    targetLab: "lexicographer",
                  })
                }
                onSaveNote={(note) => updateCoupletNote(c.id, note)}
                onCopied={() =>
                  notify("success", `${c.author} bayti manbasi bilan nusxalandi.`)
                }
              />
            );
          })}
        </div>
      </section>
    </div>
  );
}
