import { useState } from "react";
import {
  BookOpen,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Copy,
  Check,
  Bookmark,
  FileDown,
  Info,
} from "lucide-react";
import { SYNTAX_ROLE_META } from "../../data/syntaxTextbooks";
import type { SentenceSyntaxAnalysis, SyntaxToken } from "../../types/syntax";

interface InteractiveSentenceViewProps {
  analysis: SentenceSyntaxAnalysis;
  index?: number;
  pdfUrl?: string;
  onCopyText?: (text: string) => void;
  onExportPdf?: () => void;
  onSaveToArchive?: () => void;
  isSaved?: boolean;
}

const LEGEND_ORDER: Array<{ role: string; label: string }> = [
  { role: "ega", label: "Ega" },
  { role: "kesim", label: "Kesim" },
  { role: "aniqlovchi", label: "Aniqlovchi" },
  { role: "toldiruvchi", label: "To‘ldiruvchi" },
  { role: "hol", label: "Hol" },
  { role: "undalma", label: "Undalma" },
  { role: "kiritma", label: "Kiritma" },
];

export function formatAnalysisPlainText(a: SentenceSyntaxAnalysis): string {
  const secondaryText =
    a.secondaryMembers.length > 0
      ? a.secondaryMembers
          .map((m) => {
            const conn = m.connectionType ? `; bog‘lanish: ${m.connectionType}` : "";
            return `${m.text} — ${m.subtype || m.role} (so‘rog‘i: ${m.question}; bog‘langan: ${m.linkedTo}${conn})`;
          })
          .join("\n  ")
      : "Yo‘q (ikkinchi darajali bo‘lak qatnashmagan)";

  const egaLinked = a.subject.linkedTo ? `; bog‘langan: ${a.subject.linkedTo}` : "";
  const kesimQ = a.predicate.question ? `; so‘rog‘i: ${a.predicate.question}` : "";

  return [
    `Gap: ${a.sentence}`,
    `Grammatik asos: ${a.grammaticalBase}`,
    `Ega: ${a.subject.present ? `${a.subject.text} (so‘rog‘i: ${a.subject.question}; ${a.subject.partOfSpeech}${egaLinked})` : "Mavjud emas (egasiz gap)"}`,
    `Kesim: ${a.predicate.text} (${a.predicate.type}, ${a.predicate.structure}${kesimQ})`,
    `Ikkinchi darajali bo‘laklar:\n  ${secondaryText}`,
    `Gap turi: ${a.sentenceTypeLabel}`,
    `Izoh: ${a.reasoning}`,
    `Grammatik munosabatlar:\n  ${a.relations.map((r) => `• ${r}`).join("\n  ")}`,
    `Darslik qoidasi: ${a.textbookRule}`,
    `Manba: ${a.sourceCitation.sourceTitle} · ${a.sourceCitation.lesson} · ${a.sourceCitation.page}`,
  ].join("\n");
}

function getPageNumberForHash(pageStr: string): number {
  const match = pageStr.match(/(\d{1,3})/);
  return match ? Number(match[1]) : 72;
}

export function InteractiveSentenceView({
  analysis,
  index,
  pdfUrl,
  onCopyText,
  onExportPdf,
  onSaveToArchive,
  isSaved = false,
}: InteractiveSentenceViewProps) {
  const [selectedTokenIdx, setSelectedTokenIdx] = useState<number | null>(0);
  const [copied, setCopied] = useState(false);

  const selectedToken: SyntaxToken | null =
    selectedTokenIdx !== null && analysis.tokens[selectedTokenIdx]
      ? analysis.tokens[selectedTokenIdx]
      : null;

  const isYigiq = analysis.sentenceType === "yig‘iq";
  const isYoyiq = analysis.sentenceType === "yoyiq";

  const handleCopy = () => {
    const text = formatAnalysisPlainText(analysis);
    if (onCopyText) {
      onCopyText(text);
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <article className="overflow-hidden rounded-sm border border-gold/35 bg-ivory-light shadow-[0_6px_22px_-16px_rgba(24,58,50,0.3)]">
      {/* Accent bar */}
      <span
        className={`block w-full h-[3px] ${
          isYigiq ? "bg-forest" : isYoyiq ? "bg-gold" : "bg-burgundy"
        }`}
        aria-hidden="true"
      />

      {/* Card header */}
      <div className="px-5 sm:px-7 py-5 border-b border-gold/25 bg-ivory/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
            {typeof index === "number" && (
              <span className="font-serif text-lg font-semibold text-forest tabular-nums">
                {index + 1}.
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-sm border ${
                isYigiq
                  ? "bg-forest text-ivory border-forest"
                  : isYoyiq
                    ? "bg-gold/20 text-ink border-gold-deep/50"
                    : "bg-burgundy/12 text-burgundy border-burgundy/35"
              }`}
            >
              {analysis.sentenceTypeLabel}
            </span>
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                analysis.sourceFound ? "text-emerald" : "text-burgundy"
              }`}
            >
              {analysis.sourceFound ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5" />
              )}
              <span>
                {analysis.sourceFound
                  ? `${analysis.sourceCitation.lesson} · ${analysis.sourceCitation.page}`
                  : "Manbada bevosita topilmadi"}
              </span>
            </span>
          </div>
          <h3 className="font-serif text-xl sm:text-2xl font-semibold text-ink leading-snug">
            {analysis.sentence}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-sm border border-gold/45 bg-ivory-light text-ink hover:bg-parchment transition-colors cursor-pointer whitespace-nowrap"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-forest" />
            )}
            <span>{copied ? "Nusxalandi" : "Nusxalash"}</span>
          </button>
          {onSaveToArchive && (
            <button
              type="button"
              onClick={onSaveToArchive}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
                isSaved
                  ? "bg-forest/10 text-forest border-forest/40"
                  : "border-gold/45 bg-ivory-light text-ink hover:bg-parchment"
              }`}
            >
              <Bookmark
                className={`w-3.5 h-3.5 ${isSaved ? "fill-forest text-forest" : "text-gold-deep"}`}
              />
              <span>{isSaved ? "Saqlangan" : "Saqlash"}</span>
            </button>
          )}
          {onExportPdf && (
            <button
              type="button"
              onClick={onExportPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>PDF</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive color-coded sentence tokens */}
      <div className="px-5 sm:px-7 py-6 border-b border-gold/20 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-ink-muted inline-flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-forest" />
            <span>
              Har bir bo‘lak ustiga bosing — uning sintaktik vazifasi va izohi ochiladi:
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-baseline gap-2.5 p-4 sm:p-5 rounded-sm bg-ivory border border-gold/25">
          {analysis.tokens.map((tok, idx) => {
            const meta = SYNTAX_ROLE_META[tok.role] || SYNTAX_ROLE_META.boshqa;
            const active = selectedTokenIdx === idx;
            return (
              <button
                key={`${tok.text}-${idx}`}
                type="button"
                onClick={() => setSelectedTokenIdx(active ? null : idx)}
                className={`px-2.5 py-1.5 rounded-sm text-base sm:text-lg font-serif font-semibold transition-all cursor-pointer ${meta.chipClass} ${
                  active ? "ring-2 ring-forest/55 shadow-sm -translate-y-0.5" : ""
                }`}
              >
                <span>{tok.text}</span>
                {tok.role !== "boshqa" && (
                  <span className="ml-1.5 text-[10px] font-sans font-semibold uppercase tracking-wide opacity-75">
                    {tok.roleLabel}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Selected token explanation drawer */}
        {selectedToken && (
          <div className="p-4 rounded-sm border border-forest/25 bg-forest/[0.04] flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-serif text-xl font-semibold text-ink">
                  «{selectedToken.text}»
                </span>
                <span
                  className={`px-2 py-0.5 text-[11px] font-semibold rounded-sm border ${
                    (SYNTAX_ROLE_META[selectedToken.role] || SYNTAX_ROLE_META.boshqa)
                      .badgeClass
                  }`}
                >
                  {selectedToken.roleLabel}
                  {selectedToken.subtype ? ` · ${selectedToken.subtype}` : ""}
                </span>
              </div>
              <p className="text-sm text-ink-muted leading-relaxed">
                {selectedToken.explanation}
              </p>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-soft pt-0.5">
                {selectedToken.question && (
                  <span>
                    <strong className="text-ink">So‘rog‘i:</strong>{" "}
                    {selectedToken.question}
                  </span>
                )}
                {selectedToken.linkedTo && (
                  <span>
                    <strong className="text-ink">Bog‘langan bo‘lak:</strong>{" "}
                    {selectedToken.linkedTo}
                  </span>
                )}
                {selectedToken.linkType && (
                  <span>
                    <strong className="text-ink">Bog‘lanish turi:</strong>{" "}
                    {selectedToken.linkType}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Color legend */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-[11px] text-ink-soft">
          {LEGEND_ORDER.map((item) => {
            const meta = SYNTAX_ROLE_META[item.role];
            return (
              <span key={item.role} className="inline-flex items-center gap-1.5">
                <span className={`w-2.5 h-2.5 rounded-full ${meta.dotClass}`} />
                <span>{item.label}</span>
              </span>
            );
          })}
        </div>
      </div>

      {/* Structured 8-step academic breakdown */}
      <div className="p-5 sm:p-7 space-y-5">
        {/* Prominent standalone Grammatical Base callout */}
        <div className="p-4 sm:p-5 rounded-sm border border-forest/35 bg-forest/[0.055] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-forest mb-1">
              Grammatik asos (gapning tayanch qismi)
            </p>
            <p className="font-serif text-xl sm:text-2xl font-semibold text-ink leading-snug">
              {analysis.grammaticalBase}
            </p>
          </div>
          <span className="inline-flex items-center px-3 py-1 text-xs font-medium rounded-sm border border-forest/30 bg-ivory-light text-forest shrink-0 self-start sm:self-center">
            {analysis.subject.present ? "Ega + kesim" : "Faqat kesim (egasiz)"}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          <div className="p-4 rounded-sm border border-emerald/25 bg-emerald/[0.04] flex flex-col">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald mb-1">
              Ega
            </p>
            {analysis.subject.present ? (
              <>
                <p className="font-serif text-lg font-semibold text-ink">
                  {analysis.subject.text}
                </p>
                <p className="text-xs text-ink-muted mt-1">
                  <strong>So‘rog‘i:</strong> {analysis.subject.question} ·{" "}
                  {analysis.subject.partOfSpeech}
                </p>
                <p className="text-xs text-ink-soft mt-1">
                  <strong>Bog‘langan:</strong>{" "}
                  {analysis.subject.linkedTo || `«${analysis.predicate.text}» kesimi bilan`}
                </p>
              </>
            ) : (
              <>
                <p className="font-serif text-lg font-semibold text-ink-muted">
                  Yo‘q (egasiz gap)
                </p>
                <p className="text-xs text-ink-soft mt-1">
                  {analysis.subject.note}
                </p>
              </>
            )}
          </div>

          <div className="p-4 rounded-sm border border-burgundy/25 bg-burgundy/[0.04] flex flex-col">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-burgundy mb-1">
              Kesim
            </p>
            <p className="font-serif text-lg font-semibold text-ink">
              {analysis.predicate.text}
            </p>
            <p className="text-xs text-ink-muted mt-1">
              {analysis.predicate.type} · {analysis.predicate.structure}
            </p>
            {analysis.predicate.question && (
              <p className="text-xs text-ink-soft mt-1">
                <strong>So‘rog‘i:</strong> {analysis.predicate.question}
              </p>
            )}
          </div>

          <div className="p-4 rounded-sm border border-gold/35 bg-gold/[0.08] flex flex-col">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-gold-text mb-1">
              Gap turi
            </p>
            <p className="font-serif text-lg font-semibold text-ink">
              {analysis.sentenceTypeLabel}
            </p>
            <p className="text-xs text-ink-muted mt-1">
              {analysis.secondaryMembers.length === 0
                ? "Ikkinchi darajali bo‘lak yo‘q"
                : `${analysis.secondaryMembers.length} ta ikkinchi darajali bo‘lak`}
            </p>
          </div>
        </div>

        {/* Secondary members list */}
        <div className="p-4 rounded-sm border border-gold/25 bg-ivory/60">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted mb-2.5">
            Ikkinchi darajali bo‘laklar (aniq turlari va bog‘lanishi)
          </p>
          {analysis.secondaryMembers.length === 0 ? (
            <p className="text-sm text-ink-muted">
              Ushbu gapda aniqlovchi, to‘ldiruvchi yoki hol qatnashmagan — faqat
              grammatik asosdan iborat.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {analysis.secondaryMembers.map((m, i) => {
                const roleKey =
                  m.role === "to‘ldiruvchi" ? "toldiruvchi" : m.role;
                const roleMeta =
                  SYNTAX_ROLE_META[roleKey] || SYNTAX_ROLE_META.boshqa;
                return (
                  <div
                    key={`${m.text}-${i}`}
                    className="p-3.5 rounded-sm border border-gold/25 bg-ivory-light space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-serif text-base font-semibold text-ink">
                        «{m.text}»
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[11px] font-semibold rounded-sm border ${roleMeta.badgeClass}`}
                      >
                        {m.subtype || m.role}
                      </span>
                    </div>
                    <p className="text-xs text-ink-muted leading-relaxed">
                      <strong>So‘rog‘i:</strong> {m.question} ·{" "}
                      <strong>Bog‘langan:</strong> {m.linkedTo}
                      {m.connectionType ? (
                        <>
                          {" "}
                          · <strong>Bog‘lanish:</strong> {m.connectionType}
                        </>
                      ) : null}
                    </p>
                    <p className="text-xs text-ink-soft leading-relaxed">
                      {m.explanation}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Reasoning & Grammatical Relations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-4 rounded-sm border border-forest/25 bg-ivory-light space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-forest">
              Nima sababdan «{analysis.sentenceTypeLabel}»?
            </p>
            <p className="text-sm text-ink leading-relaxed">
              {analysis.reasoning}
            </p>
            {(analysis.subject.note || analysis.predicate.note) && (
              <p className="text-xs text-ink-soft pt-1 leading-relaxed">
                {analysis.predicate.note || analysis.subject.note}
              </p>
            )}
          </div>

          <div className="p-4 rounded-sm border border-gold/25 bg-ivory-light space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Bo‘laklar orasidagi grammatik munosabat
            </p>
            <ul className="space-y-1.5 text-sm text-ink-muted">
              {analysis.relations.map((rel, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-gold-deep mt-2 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{rel}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Textbook rule & Citation block */}
        <div
          className={`p-4 sm:p-5 rounded-sm border ${
            analysis.sourceFound
              ? "border-forest/35 bg-forest/[0.045]"
              : "border-burgundy/35 bg-burgundy/[0.05]"
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-2 min-w-0 flex-1">
              <p
                className={`text-xs font-semibold uppercase tracking-wide inline-flex items-center gap-1.5 ${
                  analysis.sourceFound ? "text-forest" : "text-burgundy"
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Darslikdagi qoida va manba havolasi</span>
              </p>
              <p className="text-sm text-ink leading-relaxed font-serif text-[1.02rem]">
                {analysis.textbookRule}
              </p>
              <p className="text-xs text-ink-muted">
                <strong className="text-ink">Manba:</strong>{" "}
                {analysis.sourceCitation.sourceTitle} ·{" "}
                {analysis.sourceCitation.lesson} ·{" "}
                {analysis.sourceCitation.page}
              </p>
              {analysis.sourceCitation.note && (
                <p className="text-xs text-ink-soft italic">
                  {analysis.sourceCitation.note}
                </p>
              )}
            </div>

            {pdfUrl && analysis.sourceFound && (
              <a
                href={`${pdfUrl}#page=${getPageNumberForHash(
                  analysis.sourceCitation.page
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-sm border border-forest/40 bg-ivory-light text-forest hover:bg-forest hover:text-ivory transition-colors whitespace-nowrap shrink-0 self-start"
              >
                <span>Sahifani ochish</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
