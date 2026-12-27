import { useEffect, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  FileText,
  Plus,
  Trash2,
  Edit3,
  Loader2,
  Bookmark,
  AlertCircle,
  CheckCircle2,
  LogOut,
  Save,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import type { QueryDocumentSnapshot } from "firebase/firestore";
import {
  countUserSavedDocuments,
  createSavedDocumentCloud,
  deleteSavedDocumentCloud,
  fetchSavedDocuments,
  updateSavedDocumentCloud,
} from "../services/firestoreService";
import type {
  AppRoute,
  FavoriteWord,
  PdfDocumentPayload,
  SavedAnalysisRecord,
  SavedDocumentRecord,
} from "../types/filolog";
import { OrnamentalDivider, PdfExportButton, CopyButton } from "./Ornament";

const DOC_CATEGORIES: { id: SavedDocumentRecord["category"]; label: string }[] = [
  { id: "note", label: "Qayd" },
  { id: "essay", label: "Maqola / esse" },
  { id: "analysis", label: "Tahlil" },
  { id: "vocabulary", label: "Lug‘at to‘plami" },
  { id: "reference", label: "Manba / havola" },
];

interface UserDashboardProps {
  records: SavedAnalysisRecord[];
  favoriteWords: FavoriteWord[];
  favoriteCoupletsCount: number;
  onOpenCouplets: () => void;
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
  onExportPdf: (payload: PdfDocumentPayload) => void;
  onNotify: (type: "success" | "error" | "info", text: string) => void;
}

export function UserDashboard({
  records,
  favoriteWords,
  favoriteCoupletsCount,
  onOpenCouplets,
  onBack,
  onNavigate,
  onExportPdf,
  onNotify,
}: UserDashboardProps) {
  const {
    user,
    profile,
    isAdmin,
    usage,
    openAuthModal,
    resendVerificationEmail,
    saveProfileChanges,
    resetPassword,
    logout,
  } = useAuth();

  const [tab, setTab] = useState<"overview" | "documents" | "favorites" | "settings">(
    "overview"
  );
  const [docs, setDocs] = useState<SavedDocumentRecord[]>([]);
  const [docsCount, setDocsCount] = useState(0);
  const [docsLoaded, setDocsLoaded] = useState(false);
  const [docsCursor, setDocsCursor] = useState<QueryDocumentSnapshot | null>(null);
  const [docsHasMore, setDocsHasMore] = useState(false);
  const [docsLoading, setDocsLoading] = useState(false);
  const [docsLoadingMore, setDocsLoadingMore] = useState(false);
  const [docsError, setDocsError] = useState<string | null>(null);

  // Document editor state
  const [editingDoc, setEditingDoc] = useState<SavedDocumentRecord | null>(null);
  const [docFormOpen, setDocFormOpen] = useState(false);
  const [docTitle, setDocTitle] = useState("");
  const [docCategory, setDocCategory] = useState<SavedDocumentRecord["category"]>("note");
  const [docBody, setDocBody] = useState("");
  const [docTags, setDocTags] = useState("");
  const [docSaving, setDocSaving] = useState(false);

  // Profile settings state
  const [displayName, setDisplayName] = useState(profile?.displayName || user?.displayName || "");
  const [academicRole, setAcademicRole] = useState(profile?.academicRole || "Tadqiqotchi");
  const [bio, setBio] = useState(profile?.bio || "");
  const [profileSaving, setProfileSaving] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.displayName || user?.displayName || "");
    setAcademicRole(profile?.academicRole || "Tadqiqotchi");
    setBio(profile?.bio || "");
  }, [profile, user]);

  // Fetch only a lightweight aggregate count on initial dashboard load
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setDocsLoaded(false);
    setDocs([]);
    setDocsCursor(null);
    setDocsHasMore(false);
    countUserSavedDocuments(user.uid)
      .then((count) => {
        if (!cancelled) setDocsCount(count);
      })
      .catch(() => {
        // Ignore if unverified or offline
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Lazy-load full document bodies only when the documents tab is opened
  useEffect(() => {
    if (!user || tab !== "documents" || docsLoaded) return;
    let cancelled = false;
    setDocsLoading(true);
    setDocsError(null);
    fetchSavedDocuments(user.uid)
      .then((page) => {
        if (!cancelled) {
          setDocs(page.items);
          setDocsCursor(page.lastDoc);
          setDocsHasMore(page.hasMore);
          setDocsLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDocsError(
            user.emailVerified
              ? "Saqlangan hujjatlarni yuklab bo‘lmadi."
              : "Bulutli hujjatlar uchun avval elektron pochtangizni tasdiqlang."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setDocsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, tab, docsLoaded]);

  const handleLoadMoreDocs = async () => {
    if (!user || !docsCursor || docsLoadingMore) return;
    setDocsLoadingMore(true);
    try {
      const page = await fetchSavedDocuments(user.uid, { cursor: docsCursor });
      setDocs((prev) => {
        const map = new Map(prev.map((item) => [item.id, item]));
        for (const item of page.items) map.set(item.id, item);
        return Array.from(map.values());
      });
      setDocsCursor(page.lastDoc);
      setDocsHasMore(page.hasMore);
    } catch {
      onNotify("error", "Qo‘shimcha hujjatlarni yuklab bo‘lmadi.");
    } finally {
      setDocsLoadingMore(false);
    }
  };

  if (!user) {
    return (
      <div className="paper-texture min-h-[calc(100vh-5rem)] py-16 px-4">
        <div className="max-w-xl mx-auto bg-ivory-light border border-gold/35 rounded-sm p-8 sm:p-10 text-center space-y-5">
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink">
            Shaxsiy kabinet
          </h1>
          <p className="text-sm text-ink-muted leading-relaxed">
            Bulutli tahlil tarixi, saqlangan hujjatlar, sevimli so‘zlar va
            kengaytirilgan kunlik AI limitidan foydalanish uchun tizimga kiring
            yoki ro‘yxatdan o‘ting.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => openAuthModal("login")}
              className="px-6 py-2.5 text-sm font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft cursor-pointer"
            >
              Kirish
            </button>
            <button
              type="button"
              onClick={() => openAuthModal("register")}
              className="px-6 py-2.5 text-sm font-medium rounded-sm border border-gold/40 bg-ivory text-ink hover:bg-parchment cursor-pointer"
            >
              Ro‘yxatdan o‘tish
            </button>
          </div>
        </div>
      </div>
    );
  }

  const openNewDoc = () => {
    setEditingDoc(null);
    setDocTitle("");
    setDocCategory("note");
    setDocBody("");
    setDocTags("");
    setDocFormOpen(true);
  };

  const openEditDoc = (d: SavedDocumentRecord) => {
    setEditingDoc(d);
    setDocTitle(d.title);
    setDocCategory(d.category);
    setDocBody(d.body);
    setDocTags(d.tags.join(", "));
    setDocFormOpen(true);
  };

  const handleSaveDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim() || !docBody.trim()) return;
    if (!user.emailVerified) {
      onNotify(
        "error",
        "Bulutga hujjat saqlash uchun avval elektron pochtangizni tasdiqlang."
      );
      return;
    }
    setDocSaving(true);
    try {
      const parsedTags = docTags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 10);

      if (editingDoc) {
        await updateSavedDocumentCloud(editingDoc.id, {
          title: docTitle,
          category: docCategory,
          body: docBody,
          tags: parsedTags,
        });
        setDocs((prev) =>
          prev.map((item) =>
            item.id === editingDoc.id
              ? {
                  ...item,
                  title: docTitle.trim(),
                  category: docCategory,
                  body: docBody,
                  tags: parsedTags,
                  updatedAt: new Date().toISOString(),
                }
              : item
          )
        );
        onNotify("success", "Hujjat yangilandi.");
      } else {
        const created = await createSavedDocumentCloud(user.uid, {
          title: docTitle,
          category: docCategory,
          body: docBody,
          tags: parsedTags,
        });
        setDocs((prev) => [created, ...prev]);
        setDocsCount((c) => c + 1);
        onNotify("success", "Yangi hujjat bulutga saqlandi.");
      }
      setDocFormOpen(false);
    } catch {
      onNotify(
        "error",
        "Hujjatni saqlashda xatolik yuz berdi. Elektron pochtangiz tasdiqlanganini tekshiring."
      );
    } finally {
      setDocSaving(false);
    }
  };

  const handleDeleteDoc = async (id: string) => {
    try {
      await deleteSavedDocumentCloud(id);
      setDocs((prev) => prev.filter((d) => d.id !== id));
      setDocsCount((c) => Math.max(0, c - 1));
      onNotify("success", "Hujjat o‘chirildi.");
    } catch {
      onNotify("error", "Hujjatni o‘chirib bo‘lmadi.");
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setProfileSaving(true);
    try {
      await saveProfileChanges({
        displayName,
        academicRole,
        bio,
      });
      onNotify("success", "Profil ma’lumotlari saqlandi.");
    } catch {
      onNotify("error", "Profilni saqlashda xatolik yuz berdi.");
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!user.email) return;
    try {
      await resetPassword(user.email);
      onNotify(
        "info",
        "Parolni yangilash havolasi elektron pochtangizga yuborildi."
      );
    } catch {
      onNotify("error", "Parolni tiklash xatini yuborib bo‘lmadi.");
    }
  };

  const pct = usage ? Math.min(100, Math.round((usage.used / Math.max(1, usage.limit)) * 100)) : 0;

  return (
    <div className="paper-texture min-h-[calc(100vh-5rem)] pb-20 animate-view-enter">
      <div className="border-b border-gold/25 bg-parchment/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-forest cursor-pointer min-h-[36px]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Bosh sahifa</span>
          </button>
          <span className="text-xs text-ink-soft">
            {isAdmin ? "Administrator" : "Ro‘yxatdan o‘tgan foydalanuvchi"} ·{" "}
            {user.email}
          </span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-8">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-gold/30 pb-6">
          <div>
            <p className="text-xs font-medium text-burgundy mb-2">
              Shaxsiy ilmiy makon
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-ink">
              {profile?.displayName || user.displayName || "Shaxsiy kabinet"}
            </h1>
            <p className="text-sm text-ink-muted mt-2 tabular-nums">
              {profile?.academicRole || "Tadqiqotchi"} ·{" "}
              {records.length} tahlil · {docsCount} hujjat ·{" "}
              {favoriteCoupletsCount} bayt · {favoriteWords.length} sevimli so‘z
            </p>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate("admin")}
              className="px-4 py-2 text-sm font-medium rounded-sm bg-burgundy text-ivory hover:bg-burgundy/90 cursor-pointer shrink-0"
            >
              Boshqaruv panelini ochish
            </button>
          )}
        </header>

        {!user.emailVerified && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-sm bg-parchment border border-gold/50 text-sm text-ink">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-burgundy shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-burgundy">
                  Elektron pochtangiz hali tasdiqlanmagan
                </p>
                <p className="text-xs text-ink-muted mt-0.5">
                  Bulutli tahlil tarixi, sevimlilar va hujjatlarni sinxronlash uchun
                  pochtangizdagi tasdiqlash havolasini bosing.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                try {
                  await resendVerificationEmail();
                  onNotify("success", "Tasdiqlash xati qayta yuborildi.");
                } catch {
                  onNotify("error", "Xatni qayta yuborib bo‘lmadi. Biroz kuting.");
                }
              }}
              className="px-3.5 py-2 text-xs font-medium rounded-sm border border-gold/50 bg-ivory-light hover:bg-ivory cursor-pointer whitespace-nowrap shrink-0"
            >
              Qayta yuborish
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-gold/25 pb-3" role="tablist">
          {(
            [
              { id: "overview", label: "Umumiy ko‘rinish" },
              { id: "documents", label: `Saqlangan hujjatlar (${docsCount})` },
              { id: "favorites", label: `Sevimlilar (${favoriteWords.length})` },
              { id: "settings", label: "Profil va sozlamalar" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`px-4 py-2 text-sm font-medium rounded-sm border transition-colors cursor-pointer ${
                tab === item.id
                  ? "bg-forest text-ivory border-forest"
                  : "bg-ivory-light text-ink-muted border-gold/30 hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {tab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-ivory-light border border-gold/30 rounded-sm p-6 space-y-5">
              <div>
                <p className="text-xs font-medium text-burgundy">
                  Kunlik AI so‘rov limiti
                </p>
                <h2 className="font-serif text-3xl font-semibold text-ink mt-1 tabular-nums">
                  {usage ? `${usage.remaining} / ${usage.limit}` : "—"} qolgan
                </h2>
                <p className="text-xs text-ink-muted mt-1">
                  Bugun ishlatildi: {usage?.used ?? 0} ta · Limit har kuni UTC
                  00:00 da yangilanadi · Daqiqasiga maksimal{" "}
                  {usage?.rateLimitPerMinute ?? 12} ta so‘rov.
                </p>
              </div>
              <div className="h-2.5 w-full bg-parchment rounded-sm overflow-hidden border border-gold/25">
                <div
                  className={`h-full transition-all duration-300 ${
                    pct >= 90 ? "bg-burgundy" : "bg-forest"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <OrnamentalDivider />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 items-stretch">
                <div className="overflow-hidden h-full bg-ivory border border-emerald/25 rounded-sm flex flex-col">
                  <span className="block w-full h-[2px] bg-emerald" aria-hidden="true" />
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <p className="text-xs text-ink-soft">Tahlillar</p>
                    <p className="font-serif text-3xl font-semibold text-emerald mt-1 tabular-nums">
                      {records.length}
                    </p>
                  </div>
                </div>
                <div className="overflow-hidden h-full bg-ivory border border-academic-blue/25 rounded-sm flex flex-col">
                  <span className="block w-full h-[2px] bg-academic-blue" aria-hidden="true" />
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <p className="text-xs text-ink-soft">Hujjatlar</p>
                    <p className="font-serif text-3xl font-semibold text-academic-blue mt-1 tabular-nums">
                      {docsCount}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenCouplets}
                  className="overflow-hidden h-full bg-ivory border border-burgundy/25 rounded-sm text-left hover:border-burgundy/60 hover:bg-parchment/45 transition-colors cursor-pointer flex flex-col"
                >
                  <span className="block w-full h-[2px] bg-burgundy" aria-hidden="true" />
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <p className="text-xs text-ink-soft">Mumtoz baytlar</p>
                    <p className="font-serif text-3xl font-semibold text-burgundy mt-1 tabular-nums">
                      {favoriteCoupletsCount}
                    </p>
                  </div>
                </button>
                <div className="overflow-hidden h-full bg-ivory border border-gold/35 rounded-sm flex flex-col">
                  <span className="block w-full h-[2px] bg-gold" aria-hidden="true" />
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <p className="text-xs text-ink-soft">Sevimli so‘zlar</p>
                    <p className="font-serif text-3xl font-semibold text-gold-text mt-1 tabular-nums">
                      {favoriteWords.length}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-ivory-light border border-gold/30 rounded-sm p-6 space-y-4">
              <h3 className="font-serif text-2xl font-semibold text-ink">
                Tezkor havolalar
              </h3>
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate("archive")}
                  className="w-full py-2.5 px-4 text-left text-sm font-medium rounded-sm border border-gold/30 bg-ivory hover:bg-parchment inline-flex items-center gap-2.5 cursor-pointer"
                >
                  <Bookmark className="w-4 h-4 text-gold-deep" />
                  <span>Tarix va sevimlilar</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("journal")}
                  className="w-full py-2.5 px-4 text-left text-sm font-medium rounded-sm border border-gold/30 bg-ivory hover:bg-parchment inline-flex items-center gap-2.5 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-emerald" />
                  <span>Filologiya jurnali</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("syntax")}
                  className="w-full py-2.5 px-4 text-left text-sm font-medium rounded-sm border border-gold/30 bg-ivory hover:bg-parchment inline-flex items-center gap-2.5 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-forest" />
                  <span>Sintaktik tahlil (Darslik)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab("documents");
                    openNewDoc();
                  }}
                  className="w-full py-2.5 px-4 text-left text-sm font-medium rounded-sm border border-gold/30 bg-ivory hover:bg-parchment inline-flex items-center gap-2.5 cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-forest" />
                  <span>Yangi hujjat yaratish</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("ustoz")}
                  className="w-full py-2.5 px-4 text-left text-sm font-medium rounded-sm border border-gold/30 bg-ivory hover:bg-parchment inline-flex items-center gap-2.5 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-burgundy" />
                  <span>Ustozdan so‘rang</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Saved Documents Tab */}
        {tab === "documents" && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm text-ink-muted">
                Shaxsiy ilmiy qaydlar, maqolalar, lug‘at to‘plamlari va manbalaringiz
                xavfsiz tarzda bulutda saqlanadi.
              </p>
              <button
                type="button"
                onClick={openNewDoc}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Yangi hujjat</span>
              </button>
            </div>

            {docsError && (
              <div className="p-4 rounded-sm bg-burgundy/8 border border-burgundy/30 text-sm text-ink">
                {docsError}
              </div>
            )}

            {docsLoading ? (
              <div className="py-12 text-center">
                <Loader2 className="w-6 h-6 animate-spin text-gold-deep mx-auto" />
              </div>
            ) : docs.length === 0 ? (
              <div className="p-12 bg-ivory-light border border-dashed border-gold/40 rounded-sm text-center">
                <p className="font-serif text-2xl text-ink">
                  Saqlangan hujjatlar hali yo‘q
                </p>
                <p className="text-sm text-ink-muted mt-2">
                  Birinchi ilmiy qaydingiz yoki maqolangizni «Yangi hujjat» tugmasi
                  orqali qo‘shing.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {docs.map((d) => (
                  <article
                    key={d.id}
                    className="p-5 bg-ivory-light border border-gold/30 rounded-sm flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs text-ink-soft mb-1.5">
                        <span className="text-burgundy font-medium">
                          {DOC_CATEGORIES.find((c) => c.id === d.category)?.label ||
                            d.category}
                        </span>
                        <span className="tabular-nums">
                          {new Date(d.updatedAt).toLocaleDateString("uz-UZ")}
                        </span>
                      </div>
                      <h3 className="font-serif text-2xl font-semibold text-ink">
                        {d.title}
                      </h3>
                      <p className="text-sm text-ink-muted mt-2 line-clamp-3 whitespace-pre-line">
                        {d.body}
                      </p>
                      {d.tags.length > 0 && (
                        <p className="text-[11px] text-ink-soft mt-2">
                          Teglar: {d.tags.join(" · ")}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-gold/20">
                      <button
                        type="button"
                        onClick={() => openEditDoc(d)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-sm border border-gold/35 bg-ivory hover:bg-parchment cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Tahrirlash</span>
                      </button>
                      <CopyButton
                        text={`${d.title}\n\n${d.body}`}
                        label="Nusxa"
                        onCopied={() => onNotify("success", "Hujjat nusxalandi.")}
                      />
                      <PdfExportButton
                        label="PDF"
                        onClick={() =>
                          onExportPdf({
                            title: d.title,
                            subtitle:
                              DOC_CATEGORIES.find((c) => c.id === d.category)
                                ?.label || "Hujjat",
                            labLabel: "Shaxsiy kabinet · Saqlangan hujjat",
                            timestamp: d.updatedAt,
                            sections: [
                              {
                                heading: "Hujjat matni",
                                body: d.body,
                              },
                            ],
                          })
                        }
                      />
                      <button
                        type="button"
                        onClick={() => handleDeleteDoc(d.id)}
                        className="ml-auto p-1.5 rounded-sm border border-burgundy/30 text-burgundy hover:bg-burgundy hover:text-ivory cursor-pointer"
                        aria-label="Hujjatni o‘chirish"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {docsHasMore && (
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={handleLoadMoreDocs}
                  disabled={docsLoadingMore}
                  className="px-5 py-2.5 text-sm font-medium rounded-sm border border-gold/40 bg-ivory-light text-ink hover:bg-parchment cursor-pointer disabled:opacity-60"
                >
                  {docsLoadingMore ? "Yuklanmoqda..." : "Ko‘proq yuklash"}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Favorites Tab */}
        {tab === "favorites" && (
          <div className="space-y-5">
            <div className="p-5 bg-parchment/55 border border-gold/35 rounded-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-serif text-xl font-semibold text-ink">
                  Mumtoz baytlar to‘plami ({favoriteCoupletsCount})
                </p>
                <p className="text-xs text-ink-muted mt-0.5">
                  Saqlangan baytlarni muallif/janr bo‘yicha filtrlash, shaxsiy izoh
                  qo‘shish, barchasini nusxalash va PDF shaklida eksport qilish.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenCouplets}
                className="px-4 py-2 text-xs font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                To‘plamni ochish
              </button>
            </div>

            {favoriteWords.length === 0 ? (
              <div className="p-12 bg-ivory-light border border-dashed border-gold/40 rounded-sm text-center">
                <p className="font-serif text-2xl text-ink">
                  Sevimli so‘zlar hali qo‘shilmagan
                </p>
                <p className="text-sm text-ink-muted mt-2">
                  So‘z xazinasi laboratoriyasida foydali so‘zlarni saqlab boring.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {favoriteWords.map((w) => (
                  <div
                    key={w.word}
                    className="p-5 bg-ivory-light border border-gold/30 rounded-sm space-y-2"
                  >
                    <h3 className="font-serif text-2xl font-semibold text-ink">
                      {w.word}
                    </h3>
                    {w.layer && (
                      <p className="text-xs text-burgundy">{w.layer}</p>
                    )}
                    <p className="text-sm text-ink-muted">{w.meaning}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Settings Tab */}
        {tab === "settings" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={handleSaveProfile}
              className="lg:col-span-2 bg-ivory-light border border-gold/30 rounded-sm p-6 space-y-4"
            >
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Profil ma’lumotlari
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Ism va familiya
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm bg-ivory border border-gold/35 rounded-sm focus:border-forest focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Ilmiy maqom
                  </label>
                  <input
                    type="text"
                    value={academicRole}
                    onChange={(e) => setAcademicRole(e.target.value)}
                    placeholder="Talaba, O‘qituvchi, Tadqiqotchi..."
                    className="w-full px-3 py-2 text-sm bg-ivory border border-gold/35 rounded-sm focus:border-forest focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Qisqacha ma’lumot
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  maxLength={500}
                  placeholder="Tadqiqot yo‘nalishingiz haqida..."
                  className="w-full px-3 py-2 text-sm bg-ivory border border-gold/35 rounded-sm focus:border-forest focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={profileSaving}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft cursor-pointer disabled:opacity-60"
              >
                {profileSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>O‘zgarishlarni saqlash</span>
              </button>
            </form>

            <div className="bg-ivory-light border border-gold/30 rounded-sm p-6 space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Hisob xavfsizligi
              </h2>
              <div className="text-xs text-ink-muted space-y-2">
                <p>
                  <strong className="text-ink">Pochta:</strong> {user.email}
                </p>
                <p className="inline-flex items-center gap-1.5">
                  <strong className="text-ink">Tasdiqlangan:</strong>
                  {user.emailVerified ? (
                    <span className="inline-flex items-center gap-1 text-forest">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Ha
                    </span>
                  ) : (
                    <span className="text-burgundy">Yo‘q</span>
                  )}
                </p>
                <p>
                  <strong className="text-ink">Kirish huquqi:</strong>{" "}
                  {isAdmin ? "Administrator" : "Foydalanuvchi"}
                </p>
              </div>

              <div className="pt-3 border-t border-gold/20 space-y-2.5">
                <button
                  type="button"
                  onClick={handlePasswordReset}
                  className="w-full py-2 px-3 text-xs font-medium rounded-sm border border-gold/40 bg-ivory hover:bg-parchment cursor-pointer"
                >
                  Parolni yangilash havolasini yuborish
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    onNavigate("home");
                  }}
                  className="w-full py-2 px-3 text-xs font-medium rounded-sm border border-burgundy/35 text-burgundy hover:bg-burgundy/5 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Hisobdan chiqish</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Document Editor Modal */}
      {docFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/55 backdrop-blur-[2px]"
          onClick={() => setDocFormOpen(false)}
        >
          <form
            onSubmit={handleSaveDoc}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-ivory border border-gold/40 rounded-sm shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-gold/25 pb-3">
              <h2 className="font-serif text-2xl font-semibold text-ink">
                {editingDoc ? "Hujjatni tahrirlash" : "Yangi hujjat"}
              </h2>
              <button
                type="button"
                onClick={() => setDocFormOpen(false)}
                className="p-1.5 rounded-sm border border-gold/30 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-ink mb-1">
                  Sarlavha
                </label>
                <input
                  type="text"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm bg-ivory-light border border-gold/35 rounded-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  Toifa
                </label>
                <select
                  value={docCategory}
                  onChange={(e) =>
                    setDocCategory(e.target.value as SavedDocumentRecord["category"])
                  }
                  className="w-full px-3 py-2 text-sm bg-ivory-light border border-gold/35 rounded-sm"
                >
                  {DOC_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink mb-1">
                Matn
              </label>
              <textarea
                value={docBody}
                onChange={(e) => setDocBody(e.target.value)}
                required
                rows={8}
                className="w-full px-3 py-2 text-sm bg-ivory-light border border-gold/35 rounded-sm leading-relaxed"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink mb-1">
                Teglar (vergul bilan ajrating)
              </label>
              <input
                type="text"
                value={docTags}
                onChange={(e) => setDocTags(e.target.value)}
                placeholder="navoiy, aruz, leksikologiya"
                className="w-full px-3 py-2 text-sm bg-ivory-light border border-gold/35 rounded-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDocFormOpen(false)}
                className="px-4 py-2 text-sm rounded-sm border border-gold/40 text-ink cursor-pointer"
              >
                Bekor qilish
              </button>
              <button
                type="submit"
                disabled={docSaving}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft cursor-pointer disabled:opacity-60"
              >
                {docSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Saqlash</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
