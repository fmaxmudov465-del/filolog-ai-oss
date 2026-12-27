import { useState } from "react";
import { ArrowRight, Compass, RefreshCw } from "lucide-react";
import type { DiscoveryItem } from "../../types/filolog";
import { DISCOVERY_POOL } from "../../data/educationContent";

const ACCENT_STYLES: Record<
  DiscoveryItem["accent"],
  { topBar: string; kicker: string; button: string; border: string }
> = {
  emerald: {
    topBar: "bg-emerald",
    kicker: "text-emerald",
    button: "bg-emerald text-ivory hover:bg-forest",
    border: "border-emerald/30",
  },
  burgundy: {
    topBar: "bg-burgundy",
    kicker: "text-burgundy",
    button: "bg-burgundy text-ivory hover:bg-burgundy-deep",
    border: "border-burgundy/30",
  },
  gold: {
    topBar: "bg-gold",
    kicker: "text-gold-text",
    button: "bg-gold-deep text-ivory hover:bg-gold-text",
    border: "border-gold/40",
  },
  purple: {
    topBar: "bg-muted-purple",
    kicker: "text-muted-purple",
    button: "bg-muted-purple text-ivory hover:bg-muted-purple-deep",
    border: "border-muted-purple/30",
  },
  blue: {
    topBar: "bg-academic-blue",
    kicker: "text-academic-blue",
    button: "bg-academic-blue text-ivory hover:bg-academic-blue-deep",
    border: "border-academic-blue/30",
  },
  forest: {
    topBar: "bg-forest",
    kicker: "text-forest",
    button: "bg-forest text-ivory hover:bg-emerald",
    border: "border-forest/30",
  },
};

interface InteractiveDiscoveryProps {
  onSelectDiscovery: (item: DiscoveryItem) => void;
}

export function InteractiveDiscovery({
  onSelectDiscovery,
}: InteractiveDiscoveryProps) {
  const [index, setIndex] = useState<number>(() => {
    const todaySeed = new Date().getDate();
    return todaySeed % DISCOVERY_POOL.length;
  });

  const item = DISCOVERY_POOL[index];
  const style = ACCENT_STYLES[item.accent];

  const handleRecommendNew = () => {
    if (DISCOVERY_POOL.length <= 1) return;
    let next = index;
    while (next === index) {
      next = Math.floor(Math.random() * DISCOVERY_POOL.length);
    }
    setIndex(next);
  };

  return (
    <div
      className={`overflow-hidden bg-ivory-light border rounded-sm flex flex-col h-full ${style.border}`}
    >
      <span
        className={`block w-full h-[3px] shrink-0 ${style.topBar}`}
        aria-hidden="true"
      />
      <div className="flex-1 p-6 sm:p-7 flex flex-col justify-between gap-5">
        <div>
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="inline-flex items-center gap-2">
              <Compass className={`w-4 h-4 ${style.kicker}`} />
              <p className={`text-xs font-medium tracking-wide ${style.kicker}`}>
                Bugun nimani o‘rganamiz?
              </p>
            </div>
            <span className="text-[11px] text-ink-soft">{item.kindLabel}</span>
          </div>

          <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-ink leading-snug">
            {item.title}
          </h3>
          <p className="mt-3 text-sm text-ink-muted leading-relaxed">
            {item.summary}
          </p>
        </div>

        <div className="pt-4 border-t border-gold/25 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onSelectDiscovery(item)}
            className={`inline-flex items-center gap-2 px-5 py-2.5 min-h-[40px] text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${style.button}`}
          >
            <span>{item.actionLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleRecommendNew}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] text-xs font-medium rounded-sm border border-gold/45 bg-ivory text-ink hover:bg-parchment/75 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Menga yangi mavzu tavsiya qil</span>
          </button>
        </div>
      </div>
    </div>
  );
}
