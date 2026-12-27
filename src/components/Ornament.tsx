import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function BrandMark({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Classic 8-point Eastern geometric star housing an open book motif */}
      <rect
        x="7"
        y="7"
        width="18"
        height="18"
        transform="rotate(45 16 16)"
        stroke="currentColor"
        strokeWidth="1.2"
        className="text-gold"
      />
      <rect
        x="7"
        y="7"
        width="18"
        height="18"
        stroke="currentColor"
        strokeWidth="1.2"
        className="text-gold"
      />
      <path
        d="M16 11.5C14.3 10.6 12.1 10.7 10.5 11.5V20.5C12.1 19.7 14.3 19.7 16 20.6C17.7 19.7 19.9 19.7 21.5 20.5V11.5C19.9 10.7 17.7 10.6 16 11.5Z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
        className="text-forest"
      />
      <line
        x1="16"
        y1="11.5"
        x2="16"
        y2="20.6"
        stroke="currentColor"
        strokeWidth="1.15"
        className="text-forest"
      />
    </svg>
  );
}

export function OrnamentalDivider({
  tone = "light",
  className = "",
}: {
  tone?: "light" | "dark";
  className?: string;
}) {
  const lineColor =
    tone === "dark" ? "bg-gold-light/30" : "bg-gold/35";
  const strokeColor = tone === "dark" ? "#D9BA78" : "#8A682C";
  return (
    <div
      className={`flex items-center justify-center gap-4 ${className}`}
      aria-hidden="true"
    >
      <div className={`h-px flex-1 max-w-[120px] ${lineColor}`} />
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path
          d="M8 1L15 8L8 15L1 8L8 1Z"
          stroke={strokeColor}
          strokeWidth="1"
          strokeOpacity="0.8"
        />
        <path d="M8 4.5L11.5 8L8 11.5L4.5 8L8 4.5Z" fill={strokeColor} fillOpacity="0.45" />
      </svg>
      <div className={`h-px flex-1 max-w-[120px] ${lineColor}`} />
    </div>
  );
}

export function CopyButton({
  text,
  label = "Nusxalash",
  className = "",
  onCopied,
}: {
  text: string;
  label?: string;
  className?: string;
  onCopied?: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onCopied?.();
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      onCopied?.();
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-sm border border-gold/40 bg-ivory-light text-ink hover:bg-parchment hover:border-gold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${className}`}
      aria-label={label}
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5 text-forest" />
          <span>Nusxalandi</span>
        </>
      ) : (
        <>
          <Copy className="w-3.5 h-3.5 text-gold-deep" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}

export function FavoriteButton({
  active,
  onClick,
  labelAdd = "Sevimlilarga",
  labelRemove = "Saqlangan",
  compact = false,
  className = "",
}: {
  active: boolean;
  onClick: () => void;
  labelAdd?: string;
  labelRemove?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={active ? "Sevimlilardan olib tashlash" : "Sevimlilarga qo‘shish"}
      className={`inline-flex items-center gap-1.5 ${
        compact ? "p-2 min-h-[36px] min-w-[36px] justify-center" : "px-3 py-1.5 min-h-[36px]"
      } text-xs font-medium rounded-sm border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
        active
          ? "bg-burgundy text-ivory border-burgundy hover:bg-burgundy-deep"
          : "bg-ivory-light text-ink border-gold/40 hover:bg-parchment hover:border-gold"
      } ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="w-3.5 h-3.5"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.9"
        aria-hidden="true"
      >
        <path
          d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"
          strokeLinejoin="round"
        />
      </svg>
      {!compact && <span>{active ? labelRemove : labelAdd}</span>}
    </button>
  );
}

export function PdfExportButton({
  onClick,
  label = "PDF eksport",
  className = "",
}: {
  onClick: () => void;
  label?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-sm border border-forest/35 bg-ivory-light text-forest hover:bg-forest hover:text-ivory transition-colors cursor-pointer whitespace-nowrap shrink-0 ${className}`}
      aria-label={label}
    >
      <svg
        viewBox="0 0 24 24"
        className="w-3.5 h-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6M12 18v-6M9 15l3 3 3-3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>{label}</span>
    </button>
  );
}

export function WordExportButton({
  onClick,
  label = "Word (.docx)",
  loading = false,
  className = "",
}: {
  onClick: () => void;
  label?: string;
  loading?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-sm border border-academic-blue/35 bg-ivory-light text-academic-blue hover:bg-academic-blue hover:text-ivory transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60 ${className}`}
      aria-label={label}
    >
      <svg
        viewBox="0 0 24 24"
        className="w-3.5 h-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6M8 13l1.4 4L11 13.5 12.6 17 14 13" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>{loading ? "Yuklanmoqda..." : label}</span>
    </button>
  );
}

export function SafeImage({
  src,
  alt,
  className = "",
  fallbackTitle,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-parchment text-ink-muted p-8 text-center border border-gold/25 ${className}`}
      >
        <BrandMark className="w-10 h-10 mb-3 opacity-70" />
        {fallbackTitle ? (
          <p className="font-serif text-lg text-ink">{fallbackTitle}</p>
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
