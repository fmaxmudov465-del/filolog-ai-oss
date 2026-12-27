import { useState, useEffect } from "react";
import { X, Trash2, Clock, User } from "lucide-react";
import type { ArchiveTab, LabId, ScholarProfile, SessionHistoryItem } from "../types/filolog";
import { LABS } from "../data/uzbekContent";

interface ScholarDrawerProps {
  open: boolean;
  profile: ScholarProfile | null;
  history: SessionHistoryItem[];
  archiveCount?: number;
  favoritesCount?: number;
  onClose: () => void;
  onSaveProfile: (profile: ScholarProfile | null) => void;
  onClearHistory: () => void;
  onOpenLab: (lab: LabId) => void;
  onOpenArchive?: (tab?: ArchiveTab) => void;
}

const ROLES = [
  "Talaba",
  "O‘qituvchi / Ustoz",
  "Tadqiqotchi / Filolog",
  "Yozuvchi / Muharrir",
  "Adabiyot ixlosmandi",
];

export function ScholarDrawer({
  open,
  profile,
  history,
  archiveCount,
  favoritesCount,
  onClose,
  onSaveProfile,
  onClearHistory,
  onOpenLab,
  onOpenArchive,
}: ScholarDrawerProps) {
  const [name, setName] = useState(profile?.name ?? "");
  const [role, setRole] = useState(profile?.role ?? ROLES[0]);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setName(profile?.name ?? "");
    setRole(profile?.role ?? ROLES[0]);
  }, [profile, open]);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) {
      onSaveProfile(null);
    } else {
      onSaveProfile({ name: cleaned, role });
    }
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const getLabTitle = (id: LabId) =>
    LABS.find((l) => l.id === id)?.shortTitle ?? id;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scholar-drawer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-ivory h-full shadow-xl border-l border-gold/30 flex flex-col animate-view-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-gold/25 flex items-center justify-between bg-ivory-light">
          <div>
            <h2
              id="scholar-drawer-title"
              className="font-serif text-2xl font-semibold text-ink"
            >
              Shaxsiy ish daftari
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Ro‘yxatdan o‘tish talab etilmaydi · Mahalliy xotira
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-sm border border-gold/25 text-ink-muted hover:text-ink hover:bg-parchment transition-colors cursor-pointer"
            aria-label="Yopish"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
          {/* Optional local scholar identity */}
          <section>
            <div className="flex items-center gap-2 text-ink mb-3">
              <User className="w-4 h-4 text-gold-deep" />
              <h3 className="font-serif text-xl font-medium">
                Tadqiqotchi profili
              </h3>
            </div>
            <p className="text-xs text-ink-muted leading-relaxed mb-4">
              Dastlabki versiyada akkaunt ochish shart emas. Istasangiz, o‘zingizga
              qulay bo‘lishi uchun ism va maqomingizni mahalliy brauzeringizda
              saqlashingiz mumkin.
            </p>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label
                  htmlFor="scholar-name"
                  className="block text-xs font-medium text-ink-muted mb-1.5"
                >
                  Ismingiz (ixtiyoriy)
                </label>
                <input
                  id="scholar-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Masalan: Azizbek Rahimov"
                  className="w-full px-3.5 py-2.5 text-sm bg-ivory-light border border-gold/35 rounded-sm text-ink placeholder:text-ink-soft focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="scholar-role"
                  className="block text-xs font-medium text-ink-muted mb-1.5"
                >
                  Yo‘nalishingiz
                </label>
                <select
                  id="scholar-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-ivory-light border border-gold/35 rounded-sm text-ink focus:border-forest focus:outline-none"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft transition-colors cursor-pointer"
                >
                  Saqlash
                </button>
                {savedNotice && (
                  <span className="text-xs text-forest font-medium">
                    Mahalliy xotiraga saqlandi.
                  </span>
                )}
              </div>
            </form>
          </section>

          <div className="h-px bg-gold/20" />

          {/* Quick navigation to Archive & Favorites */}
          <section className="space-y-3">
            <h3 className="font-serif text-xl font-medium text-ink">
              Arxiv va sevimlilar
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onOpenArchive?.("tarix");
                  onClose();
                }}
                className="p-3 text-left rounded-sm bg-ivory-light border border-gold/30 hover:border-gold hover:bg-parchment/60 transition-colors cursor-pointer"
              >
                <p className="text-xs text-ink-soft">Tahlil tarixi</p>
                <p className="font-serif text-2xl font-semibold text-ink tabular-nums">
                  {archiveCount ?? history.length}
                </p>
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenArchive?.("sevimli_tahlil");
                  onClose();
                }}
                className="p-3 text-left rounded-sm bg-ivory-light border border-gold/30 hover:border-gold hover:bg-parchment/60 transition-colors cursor-pointer"
              >
                <p className="text-xs text-ink-soft">Sevimlilar</p>
                <p className="font-serif text-2xl font-semibold text-burgundy tabular-nums">
                  {favoritesCount ?? 0}
                </p>
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                onOpenArchive?.("tarix");
                onClose();
              }}
              className="w-full py-2.5 px-4 text-xs font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft transition-colors cursor-pointer"
            >
              To‘liq arxiv va sevimlilarni ochish
            </button>
          </section>

          <div className="h-px bg-gold/20" />

          {/* Local analysis history */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-ink">
                <Clock className="w-4 h-4 text-gold-deep" />
                <h3 className="font-serif text-xl font-medium">
                  So‘nggi tahlillar
                </h3>
              </div>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="inline-flex items-center gap-1 text-xs text-burgundy hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Tozalash</span>
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <div className="p-5 bg-parchment/55 border border-gold/20 rounded-sm text-center">
                <p className="text-sm text-ink-muted">
                  Hozircha saqlangan tahlillar yo‘q.
                </p>
                <p className="text-xs text-ink-soft mt-1">
                  Laboratoriyalarda ishlaganingizda so‘nggi so‘rovlaringiz shu yerda ko‘rinadi.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-gold/20 border-t border-b border-gold/20">
                {history.slice(0, 8).map((item) => (
                  <li key={item.id} className="py-3">
                    <button
                      type="button"
                      onClick={() => {
                        onOpenLab(item.lab);
                        onClose();
                      }}
                      className="w-full text-left group cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs text-ink-soft mb-1">
                        <span className="font-medium text-burgundy">
                          {getLabTitle(item.lab)}
                        </span>
                        <span className="tabular-nums">
                          {new Date(item.timestamp).toLocaleTimeString("uz-UZ", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <p className="text-sm text-ink line-clamp-2 group-hover:text-forest transition-colors">
                        {item.inputPreview}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
