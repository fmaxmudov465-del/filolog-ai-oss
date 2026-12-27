import { BookMarked, ExternalLink, ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";
import type { SourceCitation } from "../types/filolog";

export function reliabilityMeta(status: SourceCitation["reliability"]): {
  label: string;
  className: string;
  icon: typeof ShieldCheck;
} {
  if (status === "tasdiqlangan") {
    return {
      label: "Tasdiqlangan",
      className: "border-forest/30 bg-forest/8 text-forest",
      icon: ShieldCheck,
    };
  }
  if (status === "taxminiy") {
    return {
      label: "Taxminiy — tekshiring",
      className: "border-gold/45 bg-parchment text-gold-text",
      icon: ShieldQuestion,
    };
  }
  return {
    label: "AI talqini — manba bilan tasdiqlanmagan",
    className: "border-burgundy/35 bg-burgundy/8 text-burgundy",
    icon: ShieldAlert,
  };
}

function isSafeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

interface SourcesCardProps {
  sources?: SourceCitation[];
  knowledgeSources?: { id: string; title: string }[];
  title?: string;
}

export function SourcesCard({
  sources = [],
  knowledgeSources = [],
  title = "Ilmiy manbalar va asoslar",
}: SourcesCardProps) {
  const hasAny = sources.length > 0 || knowledgeSources.length > 0;

  return (
    <section className="p-5 sm:p-6 bg-ivory border border-gold/30 rounded-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gold/20 pb-3">
        <div className="flex items-center gap-2">
          <BookMarked className="w-4 h-4 text-forest shrink-0" />
          <h3 className="font-serif text-xl sm:text-2xl font-semibold text-ink">
            {title}
          </h3>
        </div>
        {!hasAny && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-sm border border-burgundy/35 bg-burgundy/8 text-burgundy">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>AI talqini — manba bilan tasdiqlanmagan</span>
          </span>
        )}
      </div>

      {knowledgeSources.length > 0 && (
        <div className="p-3.5 bg-forest/6 border border-forest/25 rounded-sm space-y-2">
          <p className="text-[11px] font-semibold text-forest uppercase tracking-wide">
            Platforma bilimlar bazasidagi tasdiqlangan materiallar
          </p>
          <ul className="space-y-1.5 text-sm text-ink">
            {knowledgeSources.map((ks) => (
              <li key={ks.id} className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-forest shrink-0" />
                <span>«{ks.title}»</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {sources.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {sources.map((src, idx) => {
            const meta = reliabilityMeta(src.reliability);
            const Icon = meta.icon;
            const safeUrl = isSafeExternalUrl(src.pageOrLink);

            return (
              <div
                key={`${src.sourceName}-${idx}`}
                className="p-4 bg-ivory-light border border-gold/25 rounded-sm flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1.5 text-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="font-serif text-lg font-semibold text-ink leading-snug">
                      {src.sourceName}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-sm border shrink-0 ${meta.className}`}
                    >
                      <Icon className="w-3 h-3 shrink-0" />
                      <span>{meta.label}</span>
                    </span>
                  </div>

                  {src.author && src.author.trim() && (
                    <p className="text-xs text-ink-muted">
                      <span className="font-semibold text-ink">Muallif:</span>{" "}
                      {src.author}
                    </p>
                  )}

                  {src.workTitle && src.workTitle.trim() && (
                    <p className="text-xs text-ink-muted">
                      <span className="font-semibold text-ink">Asar / lug‘at:</span>{" "}
                      {src.workTitle}
                    </p>
                  )}

                  {src.pageOrLink && src.pageOrLink.trim() && (
                    <p className="text-xs text-ink-muted break-words">
                      <span className="font-semibold text-ink">Sahifa / havola:</span>{" "}
                      {safeUrl ? (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-forest underline hover:text-emerald"
                        >
                          <span>{src.pageOrLink}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ) : (
                        <span>{src.pageOrLink}</span>
                      )}
                    </p>
                  )}
                </div>

                {src.note && src.note.trim() && (
                  <p className="text-xs text-ink-soft leading-relaxed border-t border-gold/15 pt-2">
                    {src.note}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      ) : knowledgeSources.length === 0 ? (
        <p className="text-sm text-ink-muted leading-relaxed">
          Ushbu izoh bo‘yicha aniq sahifali yoki tekshirilgan manba keltirilmadi. Ilmiy ishlarda «O‘zbek tilining izohli lug‘ati» va rasmiy akademik manbalardan qayta tekshirish tavsiya etiladi.
        </p>
      ) : null}
    </section>
  );
}
