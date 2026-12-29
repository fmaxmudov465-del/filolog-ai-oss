import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Shield,
  Users,
  Activity,
  BookOpen,
  Settings,
  Server,
  RefreshCw,
  Loader2,
  Plus,
  Trash2,
  Edit3,
  Save,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  fetchAdminGuestUsage,
  fetchAdminOverview,
  fetchAdminRequests,
  fetchAdminSystemStatus,
  saveAdminSettings,
} from "../services/filologApi";
import type { QueryDocumentSnapshot } from "firebase/firestore";
import {
  adminCountKnowledge,
  adminCountUsers,
  adminDeleteKnowledgeDoc,
  adminListKnowledge,
  adminListUsers,
  adminSaveKnowledgeDoc,
  adminSyncPlatformSettings,
  adminUpdateUser,
} from "../services/firestoreService";
import type {
  AdminOverviewData,
  AiRequestLogEntry,
  GuestUsageSummaryRow,
  KnowledgeBaseDoc,
  PlatformSettingsDoc,
  SystemStatusData,
  UserProfileDoc,
} from "../types/filolog";
import { AdminBookUpload } from "./AdminBookUpload";

interface AdminDashboardProps {
  onBack: () => void;
  onNotify: (type: "success" | "error" | "info", text: string) => void;
}

const KB_CATEGORIES: { id: KnowledgeBaseDoc["category"]; label: string }[] = [
  { id: "vocabulary", label: "Lug‘at / so‘z" },
  { id: "grammar", label: "Grammatika" },
  { id: "literature", label: "Adabiyot" },
  { id: "reference", label: "Ilmiy manba" },
];

export function AdminDashboard({ onBack, onNotify }: AdminDashboardProps) {
  const { user, isAdmin, refreshUsage } = useAuth();
  const [tab, setTab] = useState<
    "stats" | "users" | "requests" | "knowledge" | "settings" | "system"
  >("stats");

  const [loading, setLoading] = useState(false);
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [requests, setRequests] = useState<AiRequestLogEntry[]>([]);
  const [guests, setGuests] = useState<GuestUsageSummaryRow[]>([]);
  const [users, setUsers] = useState<UserProfileDoc[]>([]);
  const [usersCount, setUsersCount] = useState(0);
  const [usersLoaded, setUsersLoaded] = useState(false);
  const [usersCursor, setUsersCursor] = useState<QueryDocumentSnapshot | null>(null);
  const [usersHasMore, setUsersHasMore] = useState(false);
  const [usersLoadingMore, setUsersLoadingMore] = useState(false);

  const [kbDocs, setKbDocs] = useState<KnowledgeBaseDoc[]>([]);
  const [kbCount, setKbCount] = useState(0);
  const [kbLoaded, setKbLoaded] = useState(false);
  const [kbCursor, setKbCursor] = useState<QueryDocumentSnapshot | null>(null);
  const [kbHasMore, setKbHasMore] = useState(false);
  const [kbLoadingMore, setKbLoadingMore] = useState(false);

  const [sysStatus, setSysStatus] = useState<SystemStatusData | null>(null);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<PlatformSettingsDoc>({
    guestDailyLimit: 5,
    registeredDailyLimit: 30,
    rateLimitPerMinute: 12,
    maintenanceMode: false,
    announcement: "",
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Knowledge Base / Vocabulary modal state
  const [kbModalOpen, setKbModalOpen] = useState(false);
  const [editingKb, setEditingKb] = useState<KnowledgeBaseDoc | null>(null);
  const [kbTitle, setKbTitle] = useState("");
  const [kbCategory, setKbCategory] =
    useState<KnowledgeBaseDoc["category"]>("vocabulary");
  const [kbSummary, setKbSummary] = useState("");
  const [kbContent, setKbContent] = useState("");
  const [kbLayer, setKbLayer] = useState("");
  const [kbExample, setKbExample] = useState("");
  const [kbSource, setKbSource] = useState("");
  const [kbPublished, setKbPublished] = useState(true);
  const [savingKb, setSavingKb] = useState(false);

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [ov, reqs, gst, sys] = await Promise.all([
        fetchAdminOverview(),
        fetchAdminRequests(80),
        fetchAdminGuestUsage(),
        fetchAdminSystemStatus(),
      ]);
      setOverview(ov);
      setSettingsForm(ov.settings);
      setRequests(reqs.requests);
      setGuests(gst.guests);
      setSysStatus(sys);

      // Lightweight aggregate counts only (1 read per 1,000 docs)
      const [uCount, kCount] = await Promise.all([
        adminCountUsers().catch(() => 0),
        adminCountKnowledge().catch(() => 0),
      ]);
      setUsersCount(uCount);
      setKbCount(kCount);
      // Invalidate lazy tab caches so revisiting them refreshes cleanly
      setUsersLoaded(false);
      setKbLoaded(false);
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Ma’lumotlarni yuklab bo‘lmadi."
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin, onNotify]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // Quietly refresh live server metrics every 15s while admin panel is open & visible
  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    const refreshServerMetrics = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const [ov, reqs, gst, sys] = await Promise.all([
          fetchAdminOverview(),
          fetchAdminRequests(80),
          fetchAdminGuestUsage(),
          fetchAdminSystemStatus(),
        ]);
        if (cancelled) return;
        setOverview(ov);
        setRequests(reqs.requests);
        setGuests(gst.guests);
        setSysStatus(sys);
      } catch {
        // Ignore transient background refresh errors
      }
    };
    const intervalId = window.setInterval(() => {
      void refreshServerMetrics();
    }, 15_000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void refreshServerMetrics();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [isAdmin]);

  // Lazy-load paginated users only when the Users tab is opened
  useEffect(() => {
    if (!isAdmin || tab !== "users" || usersLoaded) return;
    let cancelled = false;
    adminListUsers()
      .then((page) => {
        if (cancelled) return;
        setUsers(page.items);
        setUsersCursor(page.lastDoc);
        setUsersHasMore(page.hasMore);
        setUsersLoaded(true);
      })
      .catch(() => {
        if (!cancelled) onNotify("error", "Foydalanuvchilar ro‘yxatini yuklab bo‘lmadi.");
      });
    return () => {
      cancelled = true;
    };
  }, [isAdmin, tab, usersLoaded, onNotify]);

  // Lazy-load paginated knowledge base only when the Knowledge tab is opened
  useEffect(() => {
    if (!isAdmin || tab !== "knowledge" || kbLoaded) return;
    let cancelled = false;
    adminListKnowledge()
      .then((page) => {
        if (cancelled) return;
        setKbDocs(page.items);
        setKbCursor(page.lastDoc);
        setKbHasMore(page.hasMore);
        setKbLoaded(true);
      })
      .catch(() => {
        if (!cancelled) onNotify("error", "Bilimlar bazasini yuklab bo‘lmadi.");
      });
    return () => {
      cancelled = true;
    };
  }, [isAdmin, tab, kbLoaded, onNotify]);

  const handleLoadMoreUsers = async () => {
    if (!usersCursor || usersLoadingMore) return;
    setUsersLoadingMore(true);
    try {
      const page = await adminListUsers({ cursor: usersCursor });
      setUsers((prev) => {
        const map = new Map(prev.map((u) => [u.uid, u]));
        for (const u of page.items) map.set(u.uid, u);
        return Array.from(map.values());
      });
      setUsersCursor(page.lastDoc);
      setUsersHasMore(page.hasMore);
    } catch {
      onNotify("error", "Qo‘shimcha foydalanuvchilarni yuklab bo‘lmadi.");
    } finally {
      setUsersLoadingMore(false);
    }
  };

  const handleLoadMoreKb = async () => {
    if (!kbCursor || kbLoadingMore) return;
    setKbLoadingMore(true);
    try {
      const page = await adminListKnowledge({ cursor: kbCursor });
      setKbDocs((prev) => {
        const map = new Map(prev.map((k) => [k.id, k]));
        for (const k of page.items) map.set(k.id, k);
        return Array.from(map.values());
      });
      setKbCursor(page.lastDoc);
      setKbHasMore(page.hasMore);
    } catch {
      onNotify("error", "Qo‘shimcha yozuvlarni yuklab bo‘lmadi.");
    } finally {
      setKbLoadingMore(false);
    }
  };

  if (!user || !isAdmin) {
    return (
      <div className="paper-texture min-h-[calc(100vh-5rem)] py-16 px-4">
        <div className="max-w-lg mx-auto bg-ivory-light border border-burgundy/35 rounded-sm p-8 text-center space-y-4">
          <Shield className="w-8 h-8 text-burgundy mx-auto" />
          <h1 className="font-serif text-3xl font-semibold text-ink">
            Kirish taqiqlangan
          </h1>
          <p className="text-sm text-ink-muted leading-relaxed">
            Administrator boshqaruv paneliga faqat server tomonida tasdiqlangan
            administrator hisobi bilan kirish mumkin.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="px-5 py-2.5 text-sm font-medium rounded-sm bg-forest text-ivory cursor-pointer"
          >
            Bosh sahifaga qaytish
          </button>
        </div>
      </div>
    );
  }

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const { settings } = await saveAdminSettings(settingsForm);
      setSettingsForm(settings);
      if (user) {
        await adminSyncPlatformSettings(user.uid, settings).catch(() => {});
      }
      await refreshUsage();
      onNotify("success", "Platforma limitlari va sozlamalar saqlandi.");
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Sozlamalarni saqlab bo‘lmadi."
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleToggleUserDisabled = async (target: UserProfileDoc) => {
    if (target.uid === user.uid) {
      onNotify("error", "O‘z hisobingizni bloklab bo‘lmaydi.");
      return;
    }
    try {
      await adminUpdateUser(target.uid, { isDisabled: !target.isDisabled });
      setUsers((prev) =>
        prev.map((u) =>
          u.uid === target.uid ? { ...u, isDisabled: !u.isDisabled } : u
        )
      );
      onNotify("success", "Foydalanuvchi holati yangilandi.");
    } catch {
      onNotify("error", "Foydalanuvchi holatini o‘zgartirib bo‘lmadi.");
    }
  };

  const openNewKb = () => {
    setEditingKb(null);
    setKbTitle("");
    setKbCategory("vocabulary");
    setKbSummary("");
    setKbContent("");
    setKbLayer("");
    setKbExample("");
    setKbSource("");
    setKbPublished(true);
    setKbModalOpen(true);
  };

  const openEditKb = (docItem: KnowledgeBaseDoc) => {
    setEditingKb(docItem);
    setKbTitle(docItem.title);
    setKbCategory(docItem.category);
    setKbSummary(docItem.summary);
    setKbContent(docItem.content);
    setKbLayer(docItem.layer || "");
    setKbExample(docItem.example || "");
    setKbSource(docItem.sourceNote || "");
    setKbPublished(docItem.published);
    setKbModalOpen(true);
  };

  const handleSaveKb = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kbTitle.trim() || !kbSummary.trim() || !kbContent.trim()) return;
    setSavingKb(true);
    try {
      const saved = await adminSaveKnowledgeDoc(
        user.uid,
        {
          title: kbTitle,
          category: kbCategory,
          summary: kbSummary,
          content: kbContent,
          layer: kbLayer,
          example: kbExample,
          sourceNote: kbSource,
          published: kbPublished,
        },
        editingKb
      );
      if (editingKb) {
        setKbDocs((prev) =>
          prev.map((item) => (item.id === saved.id ? saved : item))
        );
      } else {
        setKbDocs((prev) => [saved, ...prev]);
        setKbCount((c) => c + 1);
      }
      setKbModalOpen(false);
      onNotify(
        "success",
        editingKb
          ? "Bilimlar bazasi hujjati yangilandi."
          : "Yangi material qo‘shildi."
      );
    } catch {
      onNotify("error", "Materialni saqlashda xatolik yuz berdi.");
    } finally {
      setSavingKb(false);
    }
  };

  const handleDeleteKb = async (id: string) => {
    try {
      await adminDeleteKnowledgeDoc(id);
      setKbDocs((prev) => prev.filter((k) => k.id !== id));
      setKbCount((c) => Math.max(0, c - 1));
      onNotify("success", "Material o‘chirildi.");
    } catch {
      onNotify("error", "Materialni o‘chirib bo‘lmadi.");
    }
  };

  const maxDayTotal = Math.max(
    1,
    ...(overview?.dailySeries.map((d) => d.total) || [1])
  );

  return (
    <div className="paper-texture min-h-[calc(100vh-5rem)] pb-20 animate-view-enter">
      <div className="border-b border-gold/25 bg-parchment/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-forest cursor-pointer min-h-[36px]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Bosh sahifa</span>
          </button>
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm border border-gold/35 bg-ivory-light hover:bg-parchment cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Yangilash</span>
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-8">
        <header className="border-b border-gold/30 pb-6">
          <p className="text-xs font-medium text-burgundy mb-2">
            Himoyalangan ma’muriy bo‘lim · Server RBAC
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-ink">
            Administrator boshqaruv paneli
          </h1>
          <p className="text-sm text-ink-muted mt-2">
            Foydalanuvchilar, kunlik AI limitlari, so‘rov monitoringi, lug‘at va
            bilimlar bazasini boshqarish markazi.
          </p>
        </header>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-gold/25 pb-3">
          {(
            [
              { id: "stats", label: "Statistika", icon: Activity },
              { id: "users", label: `Foydalanuvchilar (${usersCount})`, icon: Users },
              { id: "requests", label: "AI so‘rovlar", icon: Shield },
              { id: "knowledge", label: `Lug‘at va baza (${kbCount})`, icon: BookOpen },
              { id: "settings", label: "Limitlar", icon: Settings },
              { id: "system", label: "Tizim holati", icon: Server },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-sm border transition-colors cursor-pointer ${
                  tab === item.id
                    ? "bg-burgundy text-ivory border-burgundy"
                    : "bg-ivory-light text-ink-muted border-gold/30 hover:text-ink"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Statistics Tab */}
        {tab === "stats" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 bg-ivory-light border border-gold/30 rounded-sm">
                <p className="text-xs text-ink-soft">Bugungi jami so‘rov</p>
                <p className="font-serif text-4xl font-semibold text-ink mt-1 tabular-nums">
                  {overview?.requestsToday ?? 0}
                </p>
              </div>
              <div className="p-5 bg-ivory-light border border-gold/30 rounded-sm">
                <p className="text-xs text-ink-soft">Mehmon so‘rovlari</p>
                <p className="font-serif text-4xl font-semibold text-burgundy mt-1 tabular-nums">
                  {overview?.guestRequestsToday ?? 0}
                </p>
                <p className="text-[11px] text-ink-soft mt-1 tabular-nums">
                  {overview?.activeGuestsToday ?? 0} faol mehmon
                </p>
              </div>
              <div className="p-5 bg-ivory-light border border-gold/30 rounded-sm">
                <p className="text-xs text-ink-soft">A’zo so‘rovlari</p>
                <p className="font-serif text-4xl font-semibold text-forest mt-1 tabular-nums">
                  {(overview?.userRequestsToday ?? 0) +
                    (overview?.adminRequestsToday ?? 0)}
                </p>
                <p className="text-[11px] text-ink-soft mt-1 tabular-nums">
                  {overview?.activeUsersToday ?? 0} faol a’zo
                </p>
              </div>
              <div className="p-5 bg-ivory-light border border-gold/30 rounded-sm">
                <p className="text-xs text-ink-soft">Oxirgi xatolar</p>
                <p className="font-serif text-4xl font-semibold text-ink mt-1 tabular-nums">
                  {overview?.errorCountRecent ?? 0}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="p-6 bg-ivory-light border border-gold/30 rounded-sm space-y-4">
                <h2 className="font-serif text-2xl font-semibold text-ink">
                  So‘nggi 7 kunlik faollik
                </h2>
                {overview && overview.dailySeries.length > 0 ? (
                  <div className="space-y-2.5">
                    {overview.dailySeries.map((day) => (
                      <div key={day.day} className="space-y-1 text-xs">
                        <div className="flex justify-between text-ink-muted tabular-nums">
                          <span>{day.day}</span>
                          <span>
                            {day.total} (mehmon: {day.guests}, a’zo: {day.users})
                          </span>
                        </div>
                        <div className="h-2 bg-parchment rounded-sm overflow-hidden">
                          <div
                            className="h-full bg-forest"
                            style={{
                              width: `${Math.max(4, Math.round((day.total / maxDayTotal) * 100))}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-ink-soft">
                    Hozircha kunlik statistika shakllanmagan.
                  </p>
                )}
              </div>

              <div className="p-6 bg-ivory-light border border-gold/30 rounded-sm space-y-4">
                <h2 className="font-serif text-2xl font-semibold text-ink">
                  Anonim mehmon sarfi (bugun)
                </h2>
                {guests.length === 0 ? (
                  <p className="text-sm text-ink-soft">
                    Bugun mehmonlar tomonidan AI so‘rov yuborilmagan.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="border-b border-gold/30 text-ink-soft">
                        <tr>
                          <th className="py-2">Anonim kod</th>
                          <th className="py-2">So‘rovlar</th>
                          <th className="py-2">Oxirgi faollik</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gold/15 tabular-nums">
                        {guests.map((g) => (
                          <tr key={g.guestTag}>
                            <td className="py-2 font-mono text-ink">
                              {g.guestTag}
                            </td>
                            <td className="py-2">{g.requestCount}</td>
                            <td className="py-2 text-ink-muted">
                              {new Date(g.lastRequestAt).toLocaleTimeString("uz-UZ")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {tab === "users" && (
          <div className="bg-ivory-light border border-gold/30 rounded-sm overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-parchment/60 border-b border-gold/30 text-xs text-ink-soft">
                <tr>
                  <th className="px-4 py-3">Ism</th>
                  <th className="px-4 py-3">Pochta</th>
                  <th className="px-4 py-3">Maqom</th>
                  <th className="px-4 py-3">Holat</th>
                  <th className="px-4 py-3 text-right">Amal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold/15">
                {users.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-ink-soft text-sm"
                    >
                      Ro‘yxatdan o‘tgan foydalanuvchilar hali yo‘q.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.uid}>
                      <td className="px-4 py-3 font-medium text-ink">
                        {u.displayName}
                      </td>
                      <td className="px-4 py-3 text-ink-muted">{u.email}</td>
                      <td className="px-4 py-3 text-xs">
                        {u.role === "admin" ? (
                          <span className="text-burgundy font-medium">
                            Administrator
                          </span>
                        ) : (
                          "Foydalanuvchi"
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {u.isDisabled ? (
                          <span className="text-burgundy">Bloklangan</span>
                        ) : (
                          <span className="text-forest">Faol</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {u.uid !== user.uid && (
                          <button
                            type="button"
                            onClick={() => handleToggleUserDisabled(u)}
                            className="px-3 py-1 text-xs rounded-sm border border-gold/40 hover:bg-parchment cursor-pointer"
                          >
                            {u.isDisabled ? "Faollashtirish" : "Bloklash"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            {usersHasMore && (
              <div className="p-4 border-t border-gold/20 text-center">
                <button
                  type="button"
                  onClick={handleLoadMoreUsers}
                  disabled={usersLoadingMore}
                  className="px-4 py-2 text-xs font-medium rounded-sm border border-gold/40 bg-ivory hover:bg-parchment cursor-pointer disabled:opacity-60"
                >
                  {usersLoadingMore ? "Yuklanmoqda..." : "Ko‘proq yuklash"}
                </button>
              </div>
            )}
          </div>
        )}

        {/* AI Request Logs Tab */}
        {tab === "requests" && (
          <div className="bg-ivory-light border border-gold/30 rounded-sm overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-parchment/60 border-b border-gold/30 text-ink-soft">
                <tr>
                  <th className="px-4 py-3">Vaqt</th>
                  <th className="px-4 py-3">Rol</th>
                  <th className="px-4 py-3">Anonim ID</th>
                  <th className="px-4 py-3">Bo‘lim</th>
                  <th className="px-4 py-3">Holat</th>
                  <th className="px-4 py-3">Davomiylik</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold/15 tabular-nums">
                {requests.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-ink-soft text-sm"
                    >
                      Hozircha AI so‘rovlar jurnali bo‘sh.
                    </td>
                  </tr>
                ) : (
                  requests.map((req) => (
                    <tr key={req.id}>
                      <td className="px-4 py-2.5 text-ink-muted">
                        {new Date(req.timestamp).toLocaleString("uz-UZ")}
                      </td>
                      <td className="px-4 py-2.5 capitalize">{req.role}</td>
                      <td className="px-4 py-2.5 font-mono text-ink">
                        {req.subjectTag}
                      </td>
                      <td className="px-4 py-2.5">{req.lab}</td>
                      <td className="px-4 py-2.5">
                        <span
                          className={
                            req.status >= 400 ? "text-burgundy font-medium" : "text-forest"
                          }
                        >
                          {req.status}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-ink-muted">
                        {req.durationMs} ms
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Knowledge Base & Vocabulary Tab */}
        {tab === "knowledge" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm text-ink-muted">
                Lug‘at maqolalari va ilmiy bilimlar bazasi hujjatlarini yarating
                hamda tahrirlang.
              </p>
              <button
                type="button"
                onClick={openNewKb}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Yangi yozuv</span>
              </button>
            </div>

            {user && (
              <AdminBookUpload
                adminUid={user.uid}
                onNotify={onNotify}
                onAdded={(doc) => {
                  setKbDocs((prev) => [doc, ...prev]);
                  setKbCount((c) => c + 1);
                }}
                onRemoved={(ids) => {
                  setKbDocs((prev) => prev.filter((k) => !ids.includes(k.id)));
                  setKbCount((c) => Math.max(0, c - ids.length));
                }}
              />
            )}

            {kbDocs.length === 0 ? (
              <div className="p-12 bg-ivory-light border border-dashed border-gold/40 rounded-sm text-center">
                <p className="font-serif text-2xl text-ink">
                  Bilimlar bazasi hali bo‘sh
                </p>
                <p className="text-sm text-ink-muted mt-2">
                  Yangi lug‘at so‘zi yoki akademik ma’lumotnoma qo‘shing.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {kbDocs.map((k) => (
                  <article
                    key={k.id}
                    className="p-5 bg-ivory-light border border-gold/30 rounded-sm space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-burgundy font-medium">
                        {KB_CATEGORIES.find((c) => c.id === k.category)?.label}
                      </span>
                      <span
                        className={k.published ? "text-forest" : "text-ink-soft"}
                      >
                        {k.published ? "Nashr etilgan" : "Qoralama"}
                      </span>
                    </div>
                    <h3 className="font-serif text-2xl font-semibold text-ink">
                      {k.title}
                    </h3>
                    <p className="text-sm text-ink-muted">{k.summary}</p>
                    <div className="flex items-center gap-2 pt-3 border-t border-gold/20">
                      <button
                        type="button"
                        onClick={() => openEditKb(k)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-sm border border-gold/35 bg-ivory cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Tahrirlash</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteKb(k.id)}
                        className="ml-auto p-1.5 rounded-sm border border-burgundy/30 text-burgundy hover:bg-burgundy hover:text-ivory cursor-pointer"
                        aria-label="O‘chirish"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {kbHasMore && (
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={handleLoadMoreKb}
                  disabled={kbLoadingMore}
                  className="px-5 py-2.5 text-sm font-medium rounded-sm border border-gold/40 bg-ivory-light hover:bg-parchment cursor-pointer disabled:opacity-60"
                >
                  {kbLoadingMore ? "Yuklanmoqda..." : "Ko‘proq yuklash"}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Quota & Platform Settings Tab */}
        {tab === "settings" && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-2xl bg-ivory-light border border-gold/30 rounded-sm p-6 space-y-5"
          >
            <h2 className="font-serif text-2xl font-semibold text-ink">
              AI foydalanish limitlari va sozlamalar
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  Mehmon (kunlik)
                </label>
                <input
                  type="number"
                  min={0}
                  max={500}
                  value={settingsForm.guestDailyLimit}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({
                      ...prev,
                      guestDailyLimit: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2 text-sm bg-ivory border border-gold/35 rounded-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  Ro‘yxatdan o‘tgan (kunlik)
                </label>
                <input
                  type="number"
                  min={1}
                  max={5000}
                  value={settingsForm.registeredDailyLimit}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({
                      ...prev,
                      registeredDailyLimit: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2 text-sm bg-ivory border border-gold/35 rounded-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  Daqiqalik cheklov
                </label>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={settingsForm.rateLimitPerMinute}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({
                      ...prev,
                      rateLimitPerMinute: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2 text-sm bg-ivory border border-gold/35 rounded-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1">
                Platforma e’loni (ixtiyoriy)
              </label>
              <textarea
                rows={2}
                maxLength={500}
                value={settingsForm.announcement}
                onChange={(e) =>
                  setSettingsForm((prev) => ({
                    ...prev,
                    announcement: e.target.value,
                  }))
                }
                placeholder="Laboratoriya sahifalari yuqorisida ko‘rinadigan qisqa xabar..."
                className="w-full px-3 py-2 text-sm bg-ivory border border-gold/35 rounded-sm"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={settingsForm.maintenanceMode}
                onChange={(e) =>
                  setSettingsForm((prev) => ({
                    ...prev,
                    maintenanceMode: e.target.checked,
                  }))
                }
              />
              <span>Texnik profilaktika rejimi (AI so‘rovlarni vaqtincha to‘xtatish)</span>
            </label>

            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft cursor-pointer disabled:opacity-60"
            >
              {savingSettings ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Sozlamalarni saqlash</span>
            </button>
          </form>
        )}

        {/* System Status Tab */}
        {tab === "system" && sysStatus && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-5 bg-ivory-light border border-gold/30 rounded-sm">
              <p className="text-xs text-ink-soft">Gemini API</p>
              <p className="font-serif text-2xl font-semibold text-ink mt-1">
                {sysStatus.geminiConfigured ? "Sozlangan" : "Sozlanmagan"}
              </p>
            </div>
            <div className="p-5 bg-ivory-light border border-gold/30 rounded-sm">
              <p className="text-xs text-ink-soft">Firebase loyiha</p>
              <p className="font-mono text-sm text-ink mt-2 break-all">
                {sysStatus.firebaseProjectId}
              </p>
            </div>
            <div className="p-5 bg-ivory-light border border-gold/30 rounded-sm">
              <p className="text-xs text-ink-soft">Server ish vaqti</p>
              <p className="font-serif text-2xl font-semibold text-ink mt-1 tabular-nums">
                {Math.floor(sysStatus.uptimeSeconds / 60)} daq{" "}
                {sysStatus.uptimeSeconds % 60} son
              </p>
            </div>
            <div className="p-5 bg-ivory-light border border-gold/30 rounded-sm">
              <p className="text-xs text-ink-soft">Xotira (RSS / Heap)</p>
              <p className="font-serif text-2xl font-semibold text-ink mt-1 tabular-nums">
                {sysStatus.memoryRssMb} / {sysStatus.memoryHeapUsedMb} MB
              </p>
            </div>
            <div className="p-5 bg-ivory-light border border-gold/30 rounded-sm">
              <p className="text-xs text-ink-soft">Node.js versiyasi</p>
              <p className="font-mono text-lg text-ink mt-1">
                {sysStatus.nodeVersion}
              </p>
            </div>
            <div className="p-5 bg-ivory-light border border-gold/30 rounded-sm">
              <p className="text-xs text-ink-soft">Oxirgi tekshiruv</p>
              <p className="text-sm text-ink mt-2 tabular-nums">
                {new Date(sysStatus.checkedAt).toLocaleString("uz-UZ")}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Knowledge Base / Vocabulary Editor Modal */}
      {kbModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/55 backdrop-blur-[2px]"
          onClick={() => setKbModalOpen(false)}
        >
          <form
            onSubmit={handleSaveKb}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-ivory border border-gold/40 rounded-sm shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-gold/25 pb-3">
              <h2 className="font-serif text-2xl font-semibold text-ink">
                {editingKb ? "Yozuvni tahrirlash" : "Yangi lug‘at / bilimlar yozuvi"}
              </h2>
              <button
                type="button"
                onClick={() => setKbModalOpen(false)}
                className="p-1.5 rounded-sm border border-gold/30 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-ink mb-1">
                  Sarlavha / So‘z
                </label>
                <input
                  type="text"
                  value={kbTitle}
                  onChange={(e) => setKbTitle(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm bg-ivory-light border border-gold/35 rounded-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  Toifa
                </label>
                <select
                  value={kbCategory}
                  onChange={(e) =>
                    setKbCategory(e.target.value as KnowledgeBaseDoc["category"])
                  }
                  className="w-full px-3 py-2 text-sm bg-ivory-light border border-gold/35 rounded-sm"
                >
                  {KB_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink mb-1">
                Qisqa izoh / ma’no
              </label>
              <input
                type="text"
                value={kbSummary}
                onChange={(e) => setKbSummary(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-ivory-light border border-gold/35 rounded-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink mb-1">
                To‘liq mazmun
              </label>
              <textarea
                rows={5}
                value={kbContent}
                onChange={(e) => setKbContent(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-ivory-light border border-gold/35 rounded-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  Qatlam / kelib chiqish (ixtiyoriy)
                </label>
                <input
                  type="text"
                  value={kbLayer}
                  onChange={(e) => setKbLayer(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-ivory-light border border-gold/35 rounded-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  Manba (ixtiyoriy)
                </label>
                <input
                  type="text"
                  value={kbSource}
                  onChange={(e) => setKbSource(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-ivory-light border border-gold/35 rounded-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink mb-1">
                Misol (ixtiyoriy)
              </label>
              <input
                type="text"
                value={kbExample}
                onChange={(e) => setKbExample(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-ivory-light border border-gold/35 rounded-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={kbPublished}
                onChange={(e) => setKbPublished(e.target.checked)}
              />
              <span>Ommaviy ko‘rinishda nashr etish</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setKbModalOpen(false)}
                className="px-4 py-2 text-sm rounded-sm border border-gold/40 cursor-pointer"
              >
                Bekor qilish
              </button>
              <button
                type="submit"
                disabled={savingKb}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium rounded-sm bg-forest text-ivory cursor-pointer disabled:opacity-60"
              >
                {savingKb && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Saqlash</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
