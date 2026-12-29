import { useMemo, useState } from "react";
import { Search, BookOpenText, Scale, AlertTriangle, ArrowRight } from "lucide-react";
import type {
  ClassicalCommentaryResult,
  FollowUpMessage,
} from "../../types/filolog";
import {
  CLASSICAL_AUTHORS,
  CLASSICAL_COUPLETS,
  MUMTOZ_CENTURY_FILTERS,
  MUMTOZ_COMMENTARY_FOCUS,
  type CenturyFilter,
  type ClassicalAuthor,
} from "../../data/uzbekContent";
import { generateMumtozCommentary } from "../../services/filologApi";
import { CopyButton, FavoriteButton, OrnamentalDivider, PdfExportButton } from "../Ornament";
import { CoupletCard } from "../CoupletCard";
import { LabError, LabLoading, SessionFollowUp } from "../LabChrome";
import { useLabActions } from "../../context/LabActionsContext";

interface MumtozDirectoryProps {
  initialAuthorId?: string;
  onSendToFreeAnalysis: (prompt: string) => void;
  onRecordHistory: (mode: string, text: string) => void;
}

export function MumtozDirectory({
  initialAuthorId,
  onSendToFreeAnalysis,
  onRecordHistory,
}: MumtozDirectoryProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [century, setCentury] = useState<CenturyFilter>("barchasi");
  const [selectedId, setSelectedId] = useState<string>(
    initialAuthorId && CLASSICAL_AUTHORS.some((a) => a.id === initialAuthorId)
      ? initialAuthorId
      : CLASSICAL_AUTHORS[0].id
  );

  const [focus, setFocus] = useState<string>(MUMTOZ_COMMENTARY_FOCUS[0]);
  const [customQuestion, setCustomQuestion] = useState("");
  const [commentary, setCommentary] = useState<ClassicalCommentaryResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [followUps, setFollowUps] = useState<FollowUpMessage[]>([]);
  const [savedRecordId, setSavedRecordId] = useState<string | null>(null);
  const {
    saveRecord,
    toggleRecordFavorite,
    isRecordFavorite,
    toggleMaterialFav,
    isMaterialFav,
    toggleCoupletFav,
    isCoupletFav,
    getCoupletNote,
    updateCoupletNote,
    openArchive,
    exportPdf,
    notify,
  } = useLabActions();

  const filteredAuthors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CLASSICAL_AUTHORS.filter((author) => {
      if (century !== "barchasi" && author.centuryGroup !== century) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        author.name,
        author.fullName ?? "",
        author.penName ?? "",
        author.era,
        author.region,
        author.contribution,
        ...author.keyWorks,
        ...author.genres,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [searchQuery, century]);

  const selectedAuthor: ClassicalAuthor = useMemo(() => {
    return (
      CLASSICAL_AUTHORS.find((a) => a.id === selectedId) ??
      CLASSICAL_AUTHORS[0]
    );
  }, [selectedId]);

  const authorCouplets = useMemo(
    () => CLASSICAL_COUPLETS.filter((c) => c.authorId === selectedAuthor.id),
    [selectedAuthor.id]
  );

  const handleSelectAuthor = (author: ClassicalAuthor) => {
    setSelectedId(author.id);
    setCommentary(null);
    setError(null);
    setFollowUps([]);
    setCustomQuestion("");
  };

  const buildPdfPayload = (res: ClassicalCommentaryResult) => ({
    title: res.title,
    subtitle: res.authorAndEra,
    labLabel: "Mumtoz adabiyot — Akademik sharh",
    timestamp: new Date().toISOString(),
    originalText: customQuestion.trim() || `${selectedAuthor.name} — ${focus}`,
    sections: [
      { heading: "Qisqa ilmiy xulosa", body: res.executiveSummary },
      ...(res.verifiedHistoricalFacts.length
        ? [
            {
              heading: "Tarixiy dalillar (AI, tekshiring)",
              items: res.verifiedHistoricalFacts,
              accent: "fact" as const,
            },
          ]
        : []),
      { heading: "Ilmiy-adabiy tahlil", body: res.literaryAnalysis },
      ...(res.keyWorksCommentary.length
        ? [
            {
              heading: "Asarlar sharhi",
              items: res.keyWorksCommentary.map((w) => `${w.workTitle} — ${w.note}`),
            },
          ]
        : []),
      ...(res.interpretations.length
        ? [
            {
              heading: "Adabiy talqinlar",
              items: res.interpretations,
              accent: "interpretation" as const,
            },
          ]
        : []),
      ...(res.uncertaintiesAndDebates.length
        ? [
            {
              heading: "Bahsli va tekshirish talab etadigan jihatlar",
              items: res.uncertaintiesAndDebates,
              accent: "uncertain" as const,
            },
          ]
        : []),
      ...(res.studyDirections.length
        ? [{ heading: "Manbalarni o‘rganish yo‘nalishlari", items: res.studyDirections }]
        : []),
    ],
    footerNote: res.integrityNotice,
  });

  const handleGenerateCommentary = async () => {
    setError(null);
    setLoading(true);
    setFollowUps([]);
    notify("info", `${selectedAuthor.name} merosi bo‘yicha sharh tayyorlanmoqda...`);
    try {
      const data = await generateMumtozCommentary({
        authorName: selectedAuthor.fullName || selectedAuthor.name,
        era: `${selectedAuthor.era} (${selectedAuthor.region})`,
        focus,
        question: customQuestion.trim(),
        works: selectedAuthor.keyWorks,
      });
      setCommentary(data);
      const copyOut = [
        data.title,
        data.authorAndEra,
        "",
        data.executiveSummary,
        "",
        "Dalillar (AI, tekshiring):",
        ...data.verifiedHistoricalFacts.map((f) => `• ${f}`),
        "",
        data.literaryAnalysis,
      ].join("\n");
      const saved = saveRecord({
        lab: "mumtoz",
        labLabel: "Mumtoz adabiyot",
        mode: focus,
        title: data.title,
        inputPreview: `${selectedAuthor.name} — ${customQuestion.trim() || focus}`.slice(0, 140),
        inputText: customQuestion.trim() || `${selectedAuthor.name} — ${focus}`,
        copyText: copyOut,
        pdfPayload: buildPdfPayload(data),
      });
      setSavedRecordId(saved.id);
      onRecordHistory(
        "mumtoz_sharh",
        `${selectedAuthor.name} — ${focus}${customQuestion.trim() ? `: ${customQuestion.trim().slice(0, 80)}` : ""}`
      );
      notify("success", "Akademik sharh tayyorlandi va arxivga saqlandi.");
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Akademik sharh tayyorlashda xatolik yuz berdi.";
      setError(msg);
      notify("error", msg);
    } finally {
      setLoading(false);
    }
  };

  const fullCopyText = commentary
    ? [
        commentary.title,
        commentary.authorAndEra,
        "",
        commentary.executiveSummary,
        "",
        "Tarixiy-adabiy dalillar (AI, tekshiring):",
        ...commentary.verifiedHistoricalFacts.map((f) => `• ${f}`),
        "",
        "Ilmiy-adabiy tahlil:",
        commentary.literaryAnalysis,
        "",
        "Adabiy talqinlar:",
        ...commentary.interpretations.map((i) => `• ${i}`),
        commentary.uncertaintiesAndDebates.length
          ? "\nBahsli va tekshirish talab etadigan jihatlar:\n" +
            commentary.uncertaintiesAndDebates.map((u) => `• ${u}`).join("\n")
          : "",
        `\nEslatma: ${commentary.integrityNotice}`,
      ]
        .filter(Boolean)
        .join("\n")
    : "";

  return (
    <div className="space-y-8">
      {/* Archival search & era filter bar */}
      <div className="bg-ivory-light border border-gold/30 rounded-sm p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-burgundy mb-1">
              O‘zbek mumtoz adabiyoti katalogi · {CLASSICAL_AUTHORS.length} nafar adib
            </p>
            <h2 className="font-serif text-3xl font-semibold text-ink">
              Mumtoz adiblar va akademik sharh
            </h2>
            <p className="text-sm text-ink-muted mt-1 leading-relaxed">
              Adib, taxallus, asar nomi, janr yoki adabiy muhit bo‘yicha qidiring va
              to‘qima iqtiboslarsiz ilmiy sharh oling.
            </p>
          </div>
          <div className="relative w-full md:w-80 shrink-0">
            <Search className="w-4 h-4 text-ink-soft absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Adib, asar yoki muhit izlash..."
              aria-label="Mumtoz adiblarni izlash"
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-ivory border border-gold/35 rounded-sm text-ink placeholder:text-ink-soft focus:border-forest focus:outline-none"
            />
          </div>
        </div>

        <div
          className="flex flex-wrap gap-2 pt-3 border-t border-gold/20"
          role="tablist"
          aria-label="Davr bo‘yicha saralash"
        >
          {MUMTOZ_CENTURY_FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={century === item.id}
              onClick={() => setCentury(item.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
                century === item.id
                  ? "bg-forest text-ivory border-forest"
                  : "bg-ivory text-ink-muted border-gold/30 hover:border-gold hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          ))}
          {(searchQuery || century !== "barchasi") && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setCentury("barchasi");
              }}
              className="px-3 py-1.5 text-xs font-medium text-burgundy hover:underline cursor-pointer whitespace-nowrap"
            >
              Saralashni tozalash
            </button>
          )}
        </div>
      </div>

      {/* Main 2-column scholarly layout: Directory list + Selected Author Monograph */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left: Searchable Author Directory */}
        <aside className="lg:col-span-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-ink-soft px-1 pb-1">
            <span>Topilgan adiblar</span>
            <span className="tabular-nums">{filteredAuthors.length} ta</span>
          </div>

          {filteredAuthors.length === 0 ? (
            <div className="p-6 bg-ivory-light border border-dashed border-gold/40 rounded-sm text-center">
              <p className="font-serif text-xl text-ink">Mos adib topilmadi</p>
              <p className="text-xs text-ink-muted mt-1">
                Boshqa so‘z kiriting yoki davr filtrini «Barcha davrlar»ga o‘zgartiring.
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[680px] overflow-y-auto pr-1">
              {filteredAuthors.map((author) => {
                const isSelected = author.id === selectedAuthor.id;
                return (
                  <button
                    key={author.id}
                    type="button"
                    onClick={() => handleSelectAuthor(author)}
                    className={`w-full text-left p-4 rounded-sm border transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-forest text-ivory border-forest"
                        : "bg-ivory-light text-ink border-gold/25 hover:border-gold hover:bg-ivory"
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <h3
                        className={`font-serif text-xl font-semibold ${
                          isSelected ? "text-ivory" : "text-ink"
                        }`}
                      >
                        {author.name}
                      </h3>
                      <span
                        className={`text-[11px] tabular-nums shrink-0 ${
                          isSelected ? "text-gold-light" : "text-burgundy"
                        }`}
                      >
                        {author.era}
                      </span>
                    </div>
                    <p
                      className={`text-xs mt-1 ${
                        isSelected ? "text-ivory/75" : "text-ink-soft"
                      }`}
                    >
                      {author.region}
                    </p>
                    <p
                      className={`text-xs mt-2 line-clamp-1 ${
                        isSelected ? "text-ivory/85" : "text-ink-muted"
                      }`}
                    >
                      {author.keyWorks.join(" · ")}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Right: Selected Author Dossier + Gemini Academic Commentary */}
        <section className="lg:col-span-8 space-y-6">
          <div className="bg-ivory-light border border-gold/35 rounded-sm p-6 sm:p-8 space-y-6">
            <div className="border-b border-gold/25 pb-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-burgundy mb-1.5">
                    {selectedAuthor.region} · {selectedAuthor.era}
                  </p>
                  <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-ink">
                    {selectedAuthor.fullName || selectedAuthor.name}
                  </h2>
                </div>
                <FavoriteButton
                  active={isMaterialFav(`author-${selectedAuthor.id}`)}
                  labelAdd="Materialni saqlash"
                  labelRemove="Saqlangan"
                  onClick={() =>
                    toggleMaterialFav({
                      id: `author-${selectedAuthor.id}`,
                      title: selectedAuthor.fullName || selectedAuthor.name,
                      subtitle: `${selectedAuthor.era} · ${selectedAuthor.region}`,
                      summary: selectedAuthor.contribution,
                      prompt: selectedAuthor.samplePrompt,
                      targetLab: "literary",
                      targetMode: "mumtoz",
                    })
                  }
                />
              </div>
              {selectedAuthor.penName && (
                <p className="text-xs text-ink-soft mt-1.5">
                  Taxallus: {selectedAuthor.penName}
                </p>
              )}
              <p className="mt-4 text-base text-ink-muted leading-relaxed">
                {selectedAuthor.contribution}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
              <div>
                <h3 className="font-serif text-lg font-semibold text-ink mb-2">
                  Asosiy asarlari
                </h3>
                <ul className="space-y-1 text-ink-muted list-disc pl-5">
                  {selectedAuthor.keyWorks.map((work) => (
                    <li key={work}>{work}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-serif text-lg font-semibold text-ink mb-2">
                  Janrlar va manba izohi
                </h3>
                <p className="text-xs font-medium text-forest mb-2">
                  {selectedAuthor.genres.join(" · ")}
                </p>
                <p className="text-xs text-ink-soft leading-relaxed">
                  {selectedAuthor.sourceNote}
                </p>
              </div>
            </div>

            {authorCouplets.length > 0 && (
              <>
                <OrnamentalDivider />
                <div className="space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-serif text-2xl font-semibold text-ink">
                      Tasdiqlangan mumtoz baytlar
                    </h3>
                    <button
                      type="button"
                      onClick={() => openArchive("sevimli_bayt")}
                      className="text-xs font-medium text-forest hover:underline cursor-pointer"
                    >
                      Saqlangan to‘plamni ochish →
                    </button>
                  </div>
                  <div className="space-y-4">
                    {authorCouplets.map((c) => (
                      <CoupletCard
                        key={c.id}
                        lines={c.lines}
                        author={c.author}
                        source={c.source}
                        genre={c.genre}
                        contextNote={c.contextNote}
                        sourceNote={c.sourceNote}
                        note={getCoupletNote(c.id)}
                        saved={isCoupletFav(c.id)}
                        compact
                        onToggleSave={() =>
                          toggleCoupletFav({
                            id: c.id,
                            lines: c.lines,
                            author: c.author,
                            source: c.source,
                            genre: c.genre,
                            contextNote: c.contextNote,
                            targetLab: "literary",
                          })
                        }
                        onSaveNote={(note) => updateCoupletNote(c.id, note)}
                        onCopied={() =>
                          notify(
                            "success",
                            `${c.author} bayti manbasi bilan nusxalandi.`
                          )
                        }
                      />
                    ))}
                  </div>
                </div>
              </>
            )}

            <OrnamentalDivider />

            {/* Academic Commentary Generator */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-serif text-2xl font-semibold text-ink">
                  Akademik sharh tayyorlash
                </h3>
                <span className="text-xs text-forest font-medium">
                  To‘qima iqtibos va soxta manbasiz tahlil
                </span>
              </div>

              <div>
                <p className="text-xs text-ink-soft mb-2">Tadqiqot yo‘nalishi</p>
                <div className="flex flex-wrap gap-2">
                  {MUMTOZ_COMMENTARY_FOCUS.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFocus(f)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-sm border transition-colors cursor-pointer ${
                        focus === f
                          ? "bg-burgundy text-ivory border-burgundy"
                          : "bg-ivory text-ink-muted border-gold/30 hover:border-gold hover:text-ink"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="mumtoz-question"
                  className="block text-xs text-ink-soft mb-1.5"
                >
                  Aniq savol yoki asar nomi (ixtiyoriy)
                </label>
                <textarea
                  id="mumtoz-question"
                  value={customQuestion}
                  onChange={(e) => setCustomQuestion(e.target.value)}
                  rows={3}
                  placeholder={`Masalan: ${selectedAuthor.samplePrompt}`}
                  className="w-full p-3.5 text-sm bg-ivory border border-gold/30 rounded-sm text-ink placeholder:text-ink-soft focus:border-forest focus:outline-none leading-relaxed resize-y"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onSendToFreeAnalysis(selectedAuthor.samplePrompt)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-forest transition-colors cursor-pointer"
                >
                  <span>Erkin tahlil oynasiga o‘tkazish</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleGenerateCommentary}
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft transition-colors cursor-pointer disabled:opacity-60"
                >
                  <BookOpenText className="w-4 h-4" />
                  <span>
                    {loading ? "Sharh tayyorlanmoqda..." : "Akademik sharh yaratish"}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {error && <LabError message={error} />}
          {loading && (
            <LabLoading
              message={`${selectedAuthor.name} merosi bo‘yicha akademik sharh tayyorlanmoqda...`}
            />
          )}

          {!loading && commentary && (
            <article className="bg-ivory-light border border-gold/35 rounded-sm p-6 sm:p-8 space-y-7 animate-view-enter">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-gold/25 pb-5">
                <div className="max-w-3xl">
                  <p className="text-xs font-medium text-burgundy mb-1.5">
                    {commentary.authorAndEra}
                  </p>
                  <h3 className="font-serif text-3xl font-semibold text-ink">
                    {commentary.title}
                  </h3>
                  <p className="mt-3 text-base text-ink-muted leading-relaxed">
                    {commentary.executiveSummary}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {savedRecordId && (
                    <FavoriteButton
                      active={isRecordFavorite(savedRecordId)}
                      onClick={() => toggleRecordFavorite(savedRecordId)}
                    />
                  )}
                  <PdfExportButton
                    onClick={() => exportPdf(buildPdfPayload(commentary))}
                  />
                  <CopyButton
                    text={fullCopyText}
                    label="Sharhni nusxalash"
                    onCopied={() =>
                      notify("success", "Akademik sharh nusxalandi.")
                    }
                  />
                </div>
              </div>

              {/* Verified Facts vs Interpretations */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <section className="p-5 bg-ivory border border-forest/25 rounded-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <Scale className="w-4 h-4 text-forest" />
                    <h4 className="font-serif text-xl font-semibold text-forest">
                      Tarixiy dalillar (AI, tekshiring)
                    </h4>
                  </div>
                  <ul className="space-y-2 text-sm text-ink list-disc pl-5 leading-relaxed">
                    {commentary.verifiedHistoricalFacts.map((fact, idx) => (
                      <li key={idx}>{fact}</li>
                    ))}
                  </ul>
                </section>

                <section className="p-5 bg-parchment/55 border border-gold/35 rounded-sm">
                  <h4 className="font-serif text-xl font-semibold text-burgundy mb-3">
                    Adabiy talqinlar
                  </h4>
                  <ul className="space-y-2 text-sm text-ink list-disc pl-5 leading-relaxed">
                    {commentary.interpretations.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </section>
              </div>

              <section>
                <h4 className="font-serif text-2xl font-semibold text-ink mb-2">
                  Ilmiy-adabiy tahlil
                </h4>
                <p className="text-base text-ink leading-relaxed whitespace-pre-line">
                  {commentary.literaryAnalysis}
                </p>
              </section>

              {commentary.keyWorksCommentary.length > 0 && (
                <section>
                  <h4 className="font-serif text-2xl font-semibold text-ink mb-3">
                    Asarlar sharhi
                  </h4>
                  <div className="divide-y divide-gold/25 border-t border-b border-gold/25">
                    {commentary.keyWorksCommentary.map((item, idx) => (
                      <div key={idx} className="py-3.5 grid grid-cols-1 md:grid-cols-12 gap-2">
                        <p className="md:col-span-4 font-serif text-lg font-semibold text-burgundy">
                          {item.workTitle}
                        </p>
                        <p className="md:col-span-8 text-sm text-ink-muted leading-relaxed">
                          {item.note}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {commentary.uncertaintiesAndDebates.length > 0 && (
                <section className="p-5 bg-ivory border border-burgundy/25 rounded-sm">
                  <div className="flex items-center gap-2 mb-2.5">
                    <AlertTriangle className="w-4 h-4 text-burgundy" />
                    <h4 className="font-serif text-xl font-semibold text-burgundy">
                      Bahsli va tekshirish talab etadigan jihatlar
                    </h4>
                  </div>
                  <ul className="space-y-1.5 text-sm text-ink-muted list-disc pl-5 leading-relaxed">
                    {commentary.uncertaintiesAndDebates.map((u, idx) => (
                      <li key={idx}>{u}</li>
                    ))}
                  </ul>
                </section>
              )}

              {commentary.studyDirections.length > 0 && (
                <section>
                  <h4 className="font-serif text-xl font-semibold text-ink mb-2">
                    Manbalarni o‘rganish yo‘nalishlari
                  </h4>
                  <ul className="space-y-1.5 text-sm text-ink-muted list-disc pl-5 leading-relaxed">
                    {commentary.studyDirections.map((d, idx) => (
                      <li key={idx}>{d}</li>
                    ))}
                  </ul>
                </section>
              )}

              <p className="text-xs text-ink-soft border-t border-gold/20 pt-4 leading-relaxed">
                Akademik halollik eslatmasi: {commentary.integrityNotice}
              </p>

              <SessionFollowUp
                labId="literary"
                contextSummary={`Mumtoz adib: ${selectedAuthor.name} (${selectedAuthor.era})\nSharh: ${commentary.executiveSummary}`}
                messages={followUps}
                onUpdateMessages={setFollowUps}
                placeholder={`Masalan: ${selectedAuthor.name}ning qaysi asarlarida tarixiy voqealar aks etgan?`}
              />
            </article>
          )}
        </section>
      </div>
    </div>
  );
}
