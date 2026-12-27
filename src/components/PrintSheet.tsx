import type { PdfDocumentPayload } from "../types/filolog";
import { BrandMark } from "./Ornament";

export function PrintSheet({ payload }: { payload: PdfDocumentPayload | null }) {
  if (!payload) return null;

  return (
    <div className="print-only-sheet" aria-hidden="true">
      <div className="border-b-2 border-[#B08A45] pb-4 mb-6 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <BrandMark className="w-6 h-6" />
            <span className="font-serif text-xl font-bold tracking-wider text-[#30251D]">
              FILOLOG AI
            </span>
          </div>
          <p className="text-[11px] text-[#713B42] font-medium">
            {payload.labLabel} · {payload.subtitle}
          </p>
        </div>
        <div className="text-right text-[10px] text-[#5F4F42] tabular-nums">
          <p>Ilm, til va tafakkur bir maskanda.</p>
          <p className="mt-0.5">
            {new Date(payload.timestamp).toLocaleString("uz-UZ")}
          </p>
        </div>
      </div>

      <h1 className="font-serif text-3xl font-bold text-[#30251D] mb-4 leading-tight">
        {payload.title}
      </h1>

      {payload.originalText && (
        <div className="print-section mb-6 p-4 bg-[#FAF7F0] border border-[#D9C79E] rounded-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#713B42] mb-1.5">
            Asl matn / Tadqiqot savoli
          </p>
          <p className="text-[12px] text-[#30251D] leading-relaxed whitespace-pre-line">
            {payload.originalText}
          </p>
        </div>
      )}

      <div className="space-y-5">
        {payload.sections.map((section, idx) => {
          const borderClass =
            section.accent === "fact"
              ? "border-[#183A32]/40 bg-[#F4F7F5]"
              : section.accent === "interpretation"
              ? "border-[#B08A45]/50 bg-[#FBF7EE]"
              : section.accent === "uncertain"
              ? "border-[#713B42]/45 bg-[#FBF4F5]"
              : "border-[#30251D]/15";

          return (
            <section
              key={idx}
              className={`print-section p-3.5 border rounded-sm ${borderClass}`}
            >
              <h2 className="font-serif text-lg font-semibold text-[#30251D] mb-1.5">
                {section.heading}
              </h2>
              {section.body && (
                <p className="text-[12px] text-[#30251D] leading-relaxed whitespace-pre-line">
                  {section.body}
                </p>
              )}
              {section.items && section.items.length > 0 && (
                <ul className="mt-1.5 space-y-1 text-[12px] text-[#30251D] list-disc pl-5 leading-relaxed">
                  {section.items.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      {payload.sources && payload.sources.length > 0 && (
        <section className="print-section mt-5 p-3.5 border border-[#183A32]/35 bg-[#F4F7F5] rounded-sm">
          <h2 className="font-serif text-lg font-semibold text-[#183A32] mb-2">
            Ilmiy manbalar va ishonchlilik holati
          </h2>
          <ul className="space-y-1.5 text-[11px] text-[#30251D] list-disc pl-5 leading-relaxed">
            {payload.sources.map((src, i) => (
              <li key={i}>
                <strong>{src.sourceName}</strong>
                {src.author ? ` — Muallif: ${src.author}` : ""}
                {src.workTitle && src.workTitle !== src.sourceName
                  ? `, Asar: ${src.workTitle}`
                  : ""}
                {src.pageOrLink ? `, ${src.pageOrLink}` : ""}
                {" · "}
                <em>
                  {src.reliability === "tasdiqlangan"
                    ? "Tasdiqlangan"
                    : src.reliability === "taxminiy"
                    ? "Taxminiy"
                    : "AI talqini — manba bilan tasdiqlanmagan"}
                </em>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="mt-8 pt-3 border-t border-[#B08A45]/60 text-[10px] text-[#5F4F42] space-y-1">
        {payload.footerNote && (
          <p className="italic">{payload.footerNote}</p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 font-medium text-[#30251D]">
          <span>Loyiha muallifi: Furqat Maxmudov</span>
          <span>© 2026 Furqat Maxmudov. Barcha huquqlar himoyalangan.</span>
        </div>
      </footer>
    </div>
  );
}
