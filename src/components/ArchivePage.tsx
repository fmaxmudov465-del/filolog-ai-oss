import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Search,
  Trash2,
  Bookmark,
  Clock,
  FileDown,
  Eye,
  X,
  ArrowRight,
} from "lucide-react";
import type {
  ArchiveLabKey,
  ArchiveTab,
  FavoriteCouplet,
  FavoriteMaterial,
  FavoriteWord,
  LabId,
  PdfDocumentPayload,
  SavedAnalysisRecord,
} from "../types/filolog";
import {
  buildCoupletCollectionPdfPayload,
  downloadTextFile,
  formatCoupletCollectionCopyText,
} from "../services/filologApi";
import {
  CopyButton,
  FavoriteButton,
  OrnamentalDivider,
  PdfExportButton,
} from "./Ornament";
import { CoupletCard } from "./CoupletCard";

const LAB_FILTER_OPTIONS: { id: "barchasi" | ArchiveLabKey; label: string }[] = [
  { id: "barchasi", label: "Barchasi" },
  { id: "linguist", label: "Tilshunoslik" },
  { id: "literary", label: "Adabiyotshunoslik" },
  { id: "mumtoz", label: "Mumtoz sharh" },
  { id: "lexicographer", label: "So‘z xazinasi" },
  { id: "poetry", label: "She’riyat" },
  { id: "editor", label: "Matn muharriri" },
  { id: "postmaker", label: "PostMaker" },
  { id: "essay", label: "Esse laboratoriyasi" },
  { id: "ustoz", label: "Ustozdan so‘rang" },
];

interface ArchivePageProps {
  records: SavedAnalysisRecord[];
  favoriteWords: FavoriteWord[];
  favoriteMaterials: FavoriteMaterial[];
  favoriteCouplets: FavoriteCouplet[];
  initialTab?: ArchiveTab;
  onBack: () => void;
  onToggleFavoriteRecord: (id: string) => void;
  onDeleteRecord: (id: string) => void;
  onClearAllRecords: () => void;
  onRemoveFavoriteWord: (word: FavoriteWord) => void;
  onRemoveFavoriteMaterial: (material: FavoriteMaterial) => void;
  onRemoveFavoriteCouplet: (couplet: FavoriteCouplet) => void;
  onUpdateCoupletNote: (id: string, note: string) => void;
  onOpenWordInLab: (word: string) => void;
  onOpenMaterialInLab: (lab: LabId, prompt?: string, mode?: string) => void;
  onOpenCoupletInPoetry: (lines: string) => void;
  onExportPdf: (payload: PdfDocumentPayload) => void;
  onNotify: (type: "success" | "error" | "info", text: string) => void;
  hasMoreRecords?: boolean;
  loadingMoreRecords?: boolean;
  onLoadMoreRecords?: () => void;
}

export function ArchivePage({
  records,
  favoriteWords,
  favoriteMaterials,
  favoriteCouplets,
  initialTab = "tarix",
  onBack,
  onToggleFavoriteRecord,
  onDeleteRecord,
  onClearAllRecords,
  onRemoveFavoriteWord,
  onRemoveFavoriteMaterial,
  onRemoveFavoriteCouplet,
  onUpdateCoupletNote,
  onOpenWordInLab,
  onOpenMaterialInLab,
  onOpenCoupletInPoetry,
  onExportPdf,
  onNotify,
  hasMoreRecords = false,
  loadingMoreRecords = false,
  onLoadMoreRecords,
}: ArchivePageProps) {
  const [tab, setTab] = useState<ArchiveTab>(initialTab);
  const [labFilter, setLabFilter] = useState<"barchasi" | ArchiveLabKey>("barchasi");
  const [coupletAuthorFilter, setCoupletAuthorFilter] = useState<string>("barchasi");
  const [coupletGenreFilter, setCoupletGenreFilter] = useState<string>("barchasi");
  const [search, setSearch] = useState("");
  const [viewingRecord, setViewingRecord] = useState<SavedAnalysisRecord | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const favRecordCount = records.filter((r) => r.isFavorite).length;

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((rec) => {
      if (tab === "sevimli_tahlil" && !rec.isFavorite) return false;
      if (labFilter !== "barchasi" && rec.lab !== labFilter) return false;
      if (!q) return true;
      return [rec.title, rec.inputPreview, rec.labLabel, rec.mode, rec.copyText]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [records, tab, labFilter, search]);

  const filteredWords = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return favoriteWords;
    return favoriteWords.filter((w) =>
      `${w.word} ${w.meaning} ${w.layer ?? ""}`.toLowerCase().includes(q)
    );
  }, [favoriteWords, search]);

  const filteredMaterials = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return favoriteMaterials;
    return favoriteMaterials.filter((m) =>
      `${m.title} ${m.subtitle} ${m.summary}`.toLowerCase().includes(q)
    );
  }, [favoriteMaterials, search]);

  const coupletAuthors = useMemo(() => {
    const set = new Set<string>();
    for (const c of favoriteCouplets) {
      if (c.author.trim()) set.add(c.author.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "uz"));
  }, [favoriteCouplets]);

  const coupletGenres = useMemo(() => {
    const set = new Set<string>();
    for (const c of favoriteCouplets) {
      if (c.genre?.trim()) set.add(c.genre.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "uz"));
  }, [favoriteCouplets]);

  const filteredCouplets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return favoriteCouplets.filter((c) => {
      if (coupletAuthorFilter !== "barchasi" && c.author.trim() !== coupletAuthorFilter) {
        return false;
      }
      if (coupletGenreFilter !== "barchasi" && (c.genre?.trim() || "") !== coupletGenreFilter) {
        return false;
      }
      if (!q) return true;
      return `${c.lines} ${c.author} ${c.source} ${c.genre ?? ""} ${c.contextNote ?? ""} ${c.note ?? ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [favoriteCouplets, coupletAuthorFilter, coupletGenreFilter, search]);

  const coupletFilterLabel = useMemo(() => {
    const parts: string[] = [];
    if (coupletAuthorFilter !== "barchasi") parts.push(coupletAuthorFilter);
    if (coupletGenreFilter !== "barchasi") parts.push(coupletGenreFilter);
    if (search.trim()) parts.push(`«${search.trim()}»`);
    return parts.length ? parts.join(" · ") : "Barcha saqlangan baytlar";
  }, [coupletAuthorFilter, coupletGenreFilter, search]);

  const coupletsBulkCopyText = useMemo(
    () =>
      formatCoupletCollectionCopyText(
        filteredCouplets,
        coupletFilterLabel === "Barcha saqlangan baytlar"
          ? "Mumtoz baytlar to‘plami — FILOLOG AI"
          : `Mumtoz baytlar to‘plami (${coupletFilterLabel})`
      ),
    [filteredCouplets, coupletFilterLabel]
  );

  return (
    <div className="paper-texture min-h-[calc(100vh-5rem)] pb-20 animate-view-enter">
      <div className="border-b border-gold/25 bg-parchment/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-forest transition-colors cursor-pointer min-h-[36px]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Bosh sahifa</span>
          </button>
          <span className="text-xs text-ink-soft tabular-nums truncate">
            {records.length} tahlil · {favoriteCouplets.length} bayt ·{" "}
            {favoriteWords.length} so‘z · {favoriteMaterials.length} material
          </span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-8">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-gold/30 pb-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-burgundy mb-2">
              Shaxsiy ilmiy arxiv · Mahalliy brauzer xotirasi
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-ink">
              Tahlil tarixi va sevimlilar
            </h1>
            <p className="mt-2 text-sm sm:text-base text-ink-muted leading-relaxed">
              Saqlangan barcha tahlillarni qayta oching, nusxalang, PDF shaklida
              eksport qiling yoki sevimli so‘z va adabiy materiallarni boshqaring.
            </p>
          </div>
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-ink-soft absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Arxivdan qidirish..."
              aria-label="Arxivdan qidirish"
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-ivory-light border border-gold/35 rounded-sm text-ink placeholder:text-ink-soft focus:border-forest focus:outline-none"
            />
          </div>
        </header>

        {/* Primary Archive Tabs */}
        <div
          className="flex flex-wrap items-center justify-between gap-4"
        >
          <div
            className="flex flex-wrap gap-2"
            role="tablist"
            aria-label="Arxiv bo‘limlari"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "tarix"}
              onClick={() => setTab("tarix")}
              className={`inline-flex items-center gap-2 px-4 py-2 min-h-[42px] text-sm font-medium rounded-sm border transition-colors cursor-pointer ${
                tab === "tarix"
                  ? "bg-forest text-ivory border-forest"
                  : "bg-ivory-light text-ink-muted border-gold/30 hover:border-gold hover:text-ink"
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>Barcha tarix ({records.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "sevimli_tahlil"}
              onClick={() => setTab("sevimli_tahlil")}
              className={`inline-flex items-center gap-2 px-4 py-2 min-h-[42px] text-sm font-medium rounded-sm border transition-colors cursor-pointer ${
                tab === "sevimli_tahlil"
                  ? "bg-burgundy text-ivory border-burgundy"
                  : "bg-ivory-light text-ink-muted border-gold/30 hover:border-gold hover:text-ink"
              }`}
            >
              <Bookmark className="w-4 h-4" />
              <span>Sevimli tahlillar ({favRecordCount})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "sevimli_bayt"}
              onClick={() => setTab("sevimli_bayt")}
              className={`px-4 py-2 min-h-[42px] text-sm font-medium rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
                tab === "sevimli_bayt"
                  ? "bg-burgundy text-ivory border-burgundy"
                  : "bg-ivory-light text-ink-muted border-gold/30 hover:border-gold hover:text-ink"
              }`}
            >
              Mumtoz baytlar ({favoriteCouplets.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "sevimli_soz"}
              onClick={() => setTab("sevimli_soz")}
              className={`px-4 py-2 min-h-[42px] text-sm font-medium rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
                tab === "sevimli_soz"
                  ? "bg-burgundy text-ivory border-burgundy"
                  : "bg-ivory-light text-ink-muted border-gold/30 hover:border-gold hover:text-ink"
              }`}
            >
              So‘zlar ({favoriteWords.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "sevimli_material"}
              onClick={() => setTab("sevimli_material")}
              className={`px-4 py-2 min-h-[42px] text-sm font-medium rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
                tab === "sevimli_material"
                  ? "bg-burgundy text-ivory border-burgundy"
                  : "bg-ivory-light text-ink-muted border-gold/30 hover:border-gold hover:text-ink"
              }`}
            >
              Adabiy materiallar ({favoriteMaterials.length})
            </button>
          </div>

          {(tab === "tarix" && records.length > 0) && (
            <div className="flex items-center gap-2">
              {confirmClear ? (
                <>
                  <span className="text-xs text-burgundy font-medium">
                    Barchasini o‘chirasizmi?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllRecords();
                      setConfirmClear(false);
                    }}
                    className="px-3 py-1.5 text-xs font-medium bg-burgundy text-ivory rounded-sm cursor-pointer"
                  >
                    Ha, o‘chirish
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-3 py-1.5 text-xs border border-gold/40 text-ink rounded-sm cursor-pointer"
                  >
                    Bekor
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-burgundy hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Tarixni tozalash</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Records List (History & Favorite Analyses) */}
        {(tab === "tarix" || tab === "sevimli_tahlil") && (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2 pb-2 border-b border-gold/20">
              {LAB_FILTER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLabFilter(opt.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-sm border transition-colors cursor-pointer ${
                    labFilter === opt.id
                      ? "bg-parchment-deep text-ink border-gold"
                      : "bg-ivory text-ink-muted border-gold/20 hover:border-gold/50"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {filteredRecords.length === 0 ? (
              <div className="p-12 bg-ivory-light border border-dashed border-gold/40 rounded-sm text-center">
                <p className="font-serif text-2xl text-ink">
                  {tab === "sevimli_tahlil"
                    ? "Sevimli tahlillar hali qo‘shilmagan"
                    : "Saqlangan tahlillar topilmadi"}
                </p>
                <p className="text-sm text-ink-muted mt-2 max-w-md mx-auto">
                  Laboratoriyalarda yoki «Ustozdan so‘rang» bo‘limida tahlil
                  bajarganingizda barcha natijalar shu arxivda saqlanadi.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredRecords.map((rec) => (
                  <article
                    key={rec.id}
                    className="bg-ivory-light border border-gold/30 rounded-sm p-5 sm:p-6 hover:border-gold transition-colors"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-soft mb-1.5">
                          <span className="font-medium text-burgundy">
                            {rec.labLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{rec.mode}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {new Date(rec.timestamp).toLocaleString("uz-UZ", {
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <h2 className="font-serif text-2xl font-semibold text-ink truncate">
                          {rec.title}
                        </h2>
                        <p className="text-sm text-ink-muted mt-1.5 line-clamp-2 leading-relaxed">
                          {rec.inputPreview}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setViewingRecord(rec)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Ko‘rish</span>
                        </button>
                        <FavoriteButton
                          active={rec.isFavorite}
                          onClick={() => onToggleFavoriteRecord(rec.id)}
                          compact
                        />
                        <CopyButton
                          text={rec.copyText}
                          label="Nusxa"
                          onCopied={() =>
                            onNotify("success", "Tahlil natijasi nusxalandi.")
                          }
                        />
                        <PdfExportButton
                          onClick={() => onExportPdf(rec.pdfPayload)}
                          label="PDF"
                        />
                        <button
                          type="button"
                          onClick={() => onDeleteRecord(rec.id)}
                          className="inline-flex items-center justify-center p-2 min-h-[36px] min-w-[36px] rounded-sm border border-burgundy/30 text-burgundy hover:bg-burgundy hover:text-ivory transition-colors cursor-pointer"
                          aria-label="Tahlilni o‘chirish"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {tab === "tarix" && hasMoreRecords && onLoadMoreRecords && (
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={onLoadMoreRecords}
                  disabled={loadingMoreRecords}
                  className="px-5 py-2.5 text-sm font-medium rounded-sm border border-gold/40 bg-ivory-light text-ink hover:bg-parchment transition-colors cursor-pointer disabled:opacity-60"
                >
                  {loadingMoreRecords ? "Yuklanmoqda..." : "Ko‘proq yuklash"}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Favorite Classical Couplets Collection */}
        {tab === "sevimli_bayt" && (
          <div className="space-y-6">
            {favoriteCouplets.length > 0 && (
              <div className="bg-ivory-light border border-gold/30 rounded-sm p-5 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-burgundy">
                      Shaxsiy «Mumtoz baytlar» javoni ·{" "}
                      <span className="tabular-nums">{filteredCouplets.length}</span>{" "}
                      / {favoriteCouplets.length} ta ko‘rinmoqda
                    </p>
                    <p className="text-xs text-ink-muted mt-1">
                      Tanlangan filtrdagi barcha baytlarni bir bosishda manbasi va
                      shaxsiy izohlari bilan nusxalang yoki PDF shaklida eksport qiling.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <CopyButton
                      text={coupletsBulkCopyText}
                      label={`Barchasini nusxalash (${filteredCouplets.length})`}
                      onCopied={() =>
                        onNotify(
                          "success",
                          `${filteredCouplets.length} ta bayt manbasi bilan nusxalandi.`
                        )
                      }
                    />
                    <PdfExportButton
                      label="To‘plam PDF"
                      onClick={() =>
                        onExportPdf(
                          buildCoupletCollectionPdfPayload(
                            filteredCouplets,
                            coupletFilterLabel
                          )
                        )
                      }
                    />
                  </div>
                </div>

                {(coupletAuthors.length > 1 || coupletGenres.length > 1) && (
                  <div className="pt-3 border-t border-gold/20 space-y-3">
                    {coupletAuthors.length > 1 && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs text-ink-soft mr-1">Muallif:</span>
                        <button
                          type="button"
                          onClick={() => setCoupletAuthorFilter("barchasi")}
                          className={`px-3 py-1.5 text-xs font-medium rounded-sm border transition-colors cursor-pointer ${
                            coupletAuthorFilter === "barchasi"
                              ? "bg-forest text-ivory border-forest"
                              : "bg-ivory text-ink-muted border-gold/25 hover:border-gold"
                          }`}
                        >
                          Barchasi
                        </button>
                        {coupletAuthors.map((author) => (
                          <button
                            key={author}
                            type="button"
                            onClick={() => setCoupletAuthorFilter(author)}
                            className={`px-3 py-1.5 text-xs font-medium rounded-sm border transition-colors cursor-pointer ${
                              coupletAuthorFilter === author
                                ? "bg-forest text-ivory border-forest"
                                : "bg-ivory text-ink-muted border-gold/25 hover:border-gold"
                            }`}
                          >
                            {author}
                          </button>
                        ))}
                      </div>
                    )}
                    {coupletGenres.length > 1 && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs text-ink-soft mr-1">Janr:</span>
                        <button
                          type="button"
                          onClick={() => setCoupletGenreFilter("barchasi")}
                          className={`px-3 py-1.5 text-xs font-medium rounded-sm border transition-colors cursor-pointer ${
                            coupletGenreFilter === "barchasi"
                              ? "bg-burgundy text-ivory border-burgundy"
                              : "bg-ivory text-ink-muted border-gold/25 hover:border-gold"
                          }`}
                        >
                          Barchasi
                        </button>
                        {coupletGenres.map((genre) => (
                          <button
                            key={genre}
                            type="button"
                            onClick={() => setCoupletGenreFilter(genre)}
                            className={`px-3 py-1.5 text-xs font-medium rounded-sm border transition-colors cursor-pointer ${
                              coupletGenreFilter === genre
                                ? "bg-burgundy text-ivory border-burgundy"
                                : "bg-ivory text-ink-muted border-gold/25 hover:border-gold"
                            }`}
                          >
                            {genre}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {favoriteCouplets.length === 0 ? (
              <div className="p-12 bg-ivory-light border border-dashed border-gold/40 rounded-sm text-center space-y-4">
                <div>
                  <p className="font-serif text-2xl text-ink">
                    Mumtoz baytlar to‘plami hali bo‘sh
                  </p>
                  <p className="text-sm text-ink-muted mt-2 max-w-lg mx-auto leading-relaxed">
                    So‘z xazinasi, Mumtoz adabiyot katalogi yoki She’riyat
                    laboratoriyasidagi sara baytlarni xatcho‘p tugmasi bilan shu
                    to‘plamga jamlang.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenMaterialInLab("literary", "", "mumtoz")}
                    className="px-4 py-2 text-sm font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft transition-colors cursor-pointer"
                  >
                    Mumtoz adabiyotni ochish
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenWordInLab("")}
                    className="px-4 py-2 text-sm font-medium rounded-sm border border-gold/40 bg-ivory text-ink hover:bg-parchment transition-colors cursor-pointer"
                  >
                    So‘z xazinasiga o‘tish
                  </button>
                </div>
              </div>
            ) : filteredCouplets.length === 0 ? (
              <div className="p-10 bg-ivory-light border border-dashed border-gold/40 rounded-sm text-center space-y-3">
                <p className="font-serif text-2xl text-ink">
                  Tanlangan filtr bo‘yicha bayt topilmadi
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCoupletAuthorFilter("barchasi");
                    setCoupletGenreFilter("barchasi");
                    setSearch("");
                  }}
                  className="text-xs font-medium text-burgundy hover:underline cursor-pointer"
                >
                  Filtrlarni tozalash
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredCouplets.map((c) => (
                  <CoupletCard
                    key={c.id}
                    lines={c.lines}
                    author={c.author}
                    source={c.source}
                    genre={c.genre}
                    contextNote={c.contextNote}
                    note={c.note ?? ""}
                    saved
                    onToggleSave={() => onRemoveFavoriteCouplet(c)}
                    onSaveNote={(note) => onUpdateCoupletNote(c.id, note)}
                    onCopied={() =>
                      onNotify("success", `${c.author} bayti manbasi bilan nusxalandi.`)
                    }
                    actionLabel="She’riyatda tahlil"
                    onAction={() => onOpenCoupletInPoetry(c.lines)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Favorite Words */}
        {tab === "sevimli_soz" && (
          <div>
            {filteredWords.length === 0 ? (
              <div className="p-12 bg-ivory-light border border-dashed border-gold/40 rounded-sm text-center">
                <p className="font-serif text-2xl text-ink">
                  Sevimli so‘zlar hali yo‘q
                </p>
                <p className="text-sm text-ink-muted mt-2">
                  So‘z xazinasi bo‘limida qiziqarli so‘zlarni xatcho‘p tugmasi
                  bilan saqlab qo‘yishingiz mumkin.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredWords.map((word) => (
                  <div
                    key={word.word}
                    className="p-5 bg-ivory-light border border-gold/30 rounded-sm flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-serif text-3xl font-semibold text-ink">
                          {word.word}
                        </h3>
                        <FavoriteButton
                          active
                          compact
                          onClick={() => onRemoveFavoriteWord(word)}
                        />
                      </div>
                      {word.layer && (
                        <p className="text-xs text-burgundy mt-1">{word.layer}</p>
                      )}
                      <p className="text-sm text-ink-muted mt-2 leading-relaxed">
                        {word.meaning}
                      </p>
                      {word.example && (
                        <p className="text-sm font-serif italic text-ink mt-2">
                          “{word.example}”
                        </p>
                      )}
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-gold/20">
                      <button
                        type="button"
                        onClick={() => onOpenWordInLab(word.word)}
                        className="text-xs font-medium text-forest hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>So‘z xazinasida ochish</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <CopyButton
                        text={`${word.word} — ${word.meaning}`}
                        label="Nusxa"
                        onCopied={() =>
                          onNotify("success", `«${word.word}» nusxalandi.`)
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Favorite Literary Materials */}
        {tab === "sevimli_material" && (
          <div>
            {filteredMaterials.length === 0 ? (
              <div className="p-12 bg-ivory-light border border-dashed border-gold/40 rounded-sm text-center">
                <p className="font-serif text-2xl text-ink">
                  Sevimli adabiy materiallar hali yo‘q
                </p>
                <p className="text-sm text-ink-muted mt-2">
                  Mumtoz adabiyot katalogida adiblar va adabiy materiallarni
                  xatcho‘p orqali saqlashingiz mumkin.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredMaterials.map((mat) => (
                  <div
                    key={mat.id}
                    className="p-6 bg-ivory-light border border-gold/30 rounded-sm flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs text-burgundy mb-1">
                            {mat.subtitle}
                          </p>
                          <h3 className="font-serif text-2xl font-semibold text-ink">
                            {mat.title}
                          </h3>
                        </div>
                        <FavoriteButton
                          active
                          compact
                          onClick={() => onRemoveFavoriteMaterial(mat)}
                        />
                      </div>
                      <p className="text-sm text-ink-muted mt-3 leading-relaxed">
                        {mat.summary}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-gold/20 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenMaterialInLab(
                            mat.targetLab,
                            mat.prompt,
                            mat.targetMode
                          )
                        }
                        className="text-xs font-medium text-forest hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>Laboratoriyada ochish</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <CopyButton
                        text={`${mat.title} (${mat.subtitle})\n${mat.summary}`}
                        label="Nusxa"
                        onCopied={() =>
                          onNotify("success", "Adabiy ma’lumot nusxalandi.")
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Full Record Revisit Modal */}
      {viewingRecord && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="archive-modal-title"
          onClick={() => setViewingRecord(null)}
        >
          <div
            className="w-full max-w-4xl max-h-[88vh] bg-ivory border border-gold/40 rounded-sm shadow-2xl flex flex-col animate-view-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-ivory-light border-b border-gold/25 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-burgundy">
                  {viewingRecord.labLabel} · {viewingRecord.mode}
                </p>
                <h2
                  id="archive-modal-title"
                  className="font-serif text-2xl font-semibold text-ink"
                >
                  {viewingRecord.title}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <FavoriteButton
                  active={
                    records.find((r) => r.id === viewingRecord.id)?.isFavorite ??
                    viewingRecord.isFavorite
                  }
                  onClick={() => onToggleFavoriteRecord(viewingRecord.id)}
                />
                <PdfExportButton
                  onClick={() => onExportPdf(viewingRecord.pdfPayload)}
                />
                <button
                  type="button"
                  onClick={() => {
                    downloadTextFile(viewingRecord.pdfPayload);
                    onNotify("success", "Matn fayli (.txt) yuklab olindi.");
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-sm border border-gold/40 bg-ivory-light text-ink hover:bg-parchment cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5 text-gold-deep" />
                  <span>TXT</span>
                </button>
                <CopyButton
                  text={viewingRecord.copyText}
                  label="Nusxa"
                  onCopied={() =>
                    onNotify("success", "Saqlangan tahlil nusxalandi.")
                  }
                />
                <button
                  type="button"
                  onClick={() => setViewingRecord(null)}
                  className="p-2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-sm border border-gold/30 text-ink-muted hover:bg-parchment cursor-pointer"
                  aria-label="Yopish"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
              {viewingRecord.pdfPayload.originalText && (
                <section className="p-4 bg-parchment/55 border border-gold/30 rounded-sm">
                  <p className="text-xs font-medium text-burgundy mb-1.5">
                    Asl matn / Savol
                  </p>
                  <p className="text-sm text-ink leading-relaxed whitespace-pre-line">
                    {viewingRecord.pdfPayload.originalText}
                  </p>
                </section>
              )}

              {viewingRecord.pdfPayload.sections.map((sec, idx) => {
                const style =
                  sec.accent === "fact"
                    ? "border-forest/30 bg-ivory"
                    : sec.accent === "interpretation"
                    ? "border-gold/40 bg-parchment/45"
                    : sec.accent === "uncertain"
                    ? "border-burgundy/30 bg-ivory"
                    : "border-gold/25 bg-ivory-light";

                return (
                  <section
                    key={idx}
                    className={`p-5 border rounded-sm space-y-2 ${style}`}
                  >
                    <h3 className="font-serif text-xl font-semibold text-ink">
                      {sec.heading}
                    </h3>
                    {sec.body && (
                      <p className="text-sm text-ink-muted leading-relaxed whitespace-pre-line">
                        {sec.body}
                      </p>
                    )}
                    {sec.items && sec.items.length > 0 && (
                      <ul className="space-y-1.5 text-sm text-ink list-disc pl-5 leading-relaxed">
                        {sec.items.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </section>
                );
              })}

              <OrnamentalDivider />
              <p className="text-xs text-ink-soft text-center">
                Saqlangan sana:{" "}
                {new Date(viewingRecord.timestamp).toLocaleString("uz-UZ")}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
