import { Suspense, lazy, useCallback, useEffect, useMemo, useState, useRef } from "react";
import { useUrlRoute } from "./hooks/useUrlRoute";
import type {
  AppRoute,
  ArchiveTab,
  DailyQuestionItem,
  DailyWordEntry,
  DetectiveCase,
  FavoriteCouplet,
  FavoriteMaterial,
  FavoriteWord,
  JournalEntry,
  LabId,
  PdfDocumentPayload,
  SavedAnalysisRecord,
  ScholarProfile,
  SessionHistoryItem,
  ToastMessage,
} from "./types/filolog";
import {
  clearArchive,
  clearHistory,
  deleteArchiveRecord,
  loadArchive,
  loadFavoriteCouplets,
  loadFavoriteMaterials,
  loadFavoriteWords,
  loadHistory,
  loadProfile,
  saveAnalysisRecord,
  saveHistoryItem,
  saveProfile,
  toggleArchiveFavorite,
  toggleFavoriteCouplet,
  toggleFavoriteMaterial,
  toggleFavoriteWord,
  updateFavoriteCoupletNote,
} from "./services/filologApi";
import {
  LabActionsContext,
  type LabActionsContextValue,
} from "./context/LabActionsContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import type { QueryDocumentSnapshot } from "firebase/firestore";
import {
  clearUserAnalysisHistoryCloud,
  deleteJournalEntryCloud,
  deleteUserAnalysisCloud,
  fetchLearningJournal,
  fetchUserAnalysisHistory,
  fetchUserFavorites,
  removeFavoriteCoupletCloud,
  removeFavoriteMaterialCloud,
  removeFavoriteWordCloud,
  saveFavoriteCoupletCloud,
  saveFavoriteMaterialCloud,
  saveFavoriteWordCloud,
  saveJournalEntryCloud,
  saveUserAnalysisToCloud,
  toggleUserAnalysisFavoriteCloud,
  updateFavoriteCoupletNoteCloud,
} from "./services/firestoreService";
import {
  GUEST_IMPORT_KEYS,
  clearGuestData,
  countGuestData,
  declineGuestImport,
  mergeInto,
  readGuestData,
  type GuestData,
} from "./services/guestImport";
import { scopedKey } from "./services/localScope";
import { GuestImportBanner } from "./components/GuestImportBanner";
import {
  loadLocalJournal,
  makeJournalEntryId,
  mergeJournalEntries,
  saveLocalJournal,
} from "./services/journalService";
import { computeKnowledgeLevel } from "./data/educationContent";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { LandingPage } from "./components/LandingPage";
import { AuthModal } from "./components/AuthModal";
import { ScholarDrawer } from "./components/ScholarDrawer";
import { LabShell } from "./components/LabChrome";
import { PrintSheet } from "./components/PrintSheet";
import { ToastStack } from "./components/Toast";
import type { JournalTab } from "./components/education/JournalPage";
import { UserTestingModal } from "./components/UserTestingModal";

// Sahifalar kerak bo'lganda yuklanadi
const AboutPage = lazy(() =>
  import("./components/AboutPage").then((m) => ({ default: m.AboutPage }))
);
const ArchivePage = lazy(() =>
  import("./components/ArchivePage").then((m) => ({ default: m.ArchivePage }))
);
const UserDashboard = lazy(() =>
  import("./components/UserDashboard").then((m) => ({ default: m.UserDashboard }))
);
const AdminDashboard = lazy(() =>
  import("./components/AdminDashboard").then((m) => ({ default: m.AdminDashboard }))
);
const LinguistLab = lazy(() =>
  import("./components/labs/LinguistLab").then((m) => ({ default: m.LinguistLab }))
);
const LiteraryLab = lazy(() =>
  import("./components/labs/LiteraryLab").then((m) => ({ default: m.LiteraryLab }))
);
const LexicographerLab = lazy(() =>
  import("./components/labs/LexicographerLab").then((m) => ({ default: m.LexicographerLab }))
);
const PoetryLab = lazy(() =>
  import("./components/labs/PoetryLab").then((m) => ({ default: m.PoetryLab }))
);
const EditorLab = lazy(() =>
  import("./components/labs/EditorLab").then((m) => ({ default: m.EditorLab }))
);
const PostMakerLab = lazy(() =>
  import("./components/labs/PostMakerLab").then((m) => ({ default: m.PostMakerLab }))
);
const UstozLab = lazy(() =>
  import("./components/labs/UstozLab").then((m) => ({ default: m.UstozLab }))
);
const EssayLab = lazy(() =>
  import("./components/labs/EssayLab").then((m) => ({ default: m.EssayLab }))
);
const SyntaxLabPage = lazy(() =>
  import("./components/syntax/SyntaxLabPage").then((m) => ({ default: m.SyntaxLabPage }))
);
const ConverterTool = lazy(() =>
  import("./components/ConverterTool").then((m) => ({ default: m.ConverterTool }))
);
const KnowledgePage = lazy(() =>
  import("./components/KnowledgePage").then((m) => ({ default: m.KnowledgePage }))
);
const JournalPage = lazy(() =>
  import("./components/education/JournalPage").then((m) => ({ default: m.JournalPage }))
);

function AppContent() {
  const { user, profile: cloudProfile, authReady } = useAuth();
  const [route, setRoute] = useUrlRoute();
  const [archiveTab, setArchiveTab] = useState<ArchiveTab>("tarix");
  const [journalTab, setJournalTab] = useState<JournalTab>("overview");
  const [testingModalOpen, setTestingModalOpen] = useState(false);
  const [prefill, setPrefill] = useState<{
    lab: LabId;
    text: string;
    mode?: string;
    nonce: number;
  } | null>(null);

  const [profile, setProfile] = useState<ScholarProfile | null>(() =>
    loadProfile()
  );
  const [history, setHistory] = useState<SessionHistoryItem[]>(() =>
    loadHistory()
  );
  const [records, setRecords] = useState<SavedAnalysisRecord[]>(() =>
    loadArchive()
  );
  const [favoriteWords, setFavoriteWords] = useState<FavoriteWord[]>(() =>
    loadFavoriteWords()
  );
  const [favoriteMaterials, setFavoriteMaterials] = useState<
    FavoriteMaterial[]
  >(() => loadFavoriteMaterials());
  const [favoriteCouplets, setFavoriteCouplets] = useState<
    FavoriteCouplet[]
  >(() => loadFavoriteCouplets());
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(() =>
    loadLocalJournal()
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [printPayload, setPrintPayload] = useState<PdfDocumentPayload | null>(
    null
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [historyCursor, setHistoryCursor] = useState<QueryDocumentSnapshot | null>(null);
  const [hasMoreHistory, setHasMoreHistory] = useState(false);
  const [loadingMoreHistory, setLoadingMoreHistory] = useState(false);

  // Hisob almashganda ekrandagi ma'lumot shu hisobnikiga almashtiriladi
  const previousUid = useRef<string | null>(null);
  useEffect(() => {
    if (!authReady) return;
    const uid = user?.uid ?? null;
    setProfile(loadProfile());
    setHistory(loadHistory());
    setRecords(loadArchive());
    setFavoriteWords(loadFavoriteWords());
    setFavoriteMaterials(loadFavoriteMaterials());
    setFavoriteCouplets(loadFavoriteCouplets());
    setJournalEntries(loadLocalJournal());
    if (previousUid.current && previousUid.current !== uid) {
      // Chiqishda ochiq natijalar ham ekrandan olinadi
      setPrefill(null);
      setPrintPayload(null);
      setDrawerOpen(false);
      setRoute("home");
    }
    previousUid.current = uid;
  }, [authReady, user?.uid]);

  // Sync first page of private user records & favorites from Firestore when signed in
  useEffect(() => {
    if (!authReady || !user) {
      setHistoryCursor(null);
      setHasMoreHistory(false);
      return;
    }
    let cancelled = false;
    Promise.all([
      fetchUserAnalysisHistory(user.uid).catch(() => null),
      fetchUserFavorites(user.uid).catch(() => null),
      fetchLearningJournal(user.uid).catch(() => null),
    ]).then(([cloudPage, cloudFavs, cloudJournal]) => {
      if (cancelled) return;
      if (cloudJournal && cloudJournal.length > 0) {
        setJournalEntries((prev) =>
          saveLocalJournal(mergeJournalEntries(cloudJournal, prev))
        );
      }
      if (cloudPage) {
        setHistoryCursor(cloudPage.lastDoc);
        setHasMoreHistory(cloudPage.hasMore);
        if (cloudPage.items.length > 0) {
          setRecords((prev) => {
            const map = new Map<string, SavedAnalysisRecord>();
            for (const rec of cloudPage.items) map.set(rec.id, rec);
            for (const rec of prev) {
              if (!map.has(rec.id)) map.set(rec.id, rec);
            }
            return Array.from(map.values())
              .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
          });
        }
      }
      if (cloudFavs) {
        if (cloudFavs.words.length > 0) {
          setFavoriteWords((prev) => {
            const map = new Map<string, FavoriteWord>();
            for (const w of cloudFavs.words) map.set(w.word.toLowerCase(), w);
            for (const w of prev) {
              const key = w.word.toLowerCase();
              if (!map.has(key)) map.set(key, w);
            }
            return Array.from(map.values());
          });
        }
        if (cloudFavs.materials.length > 0) {
          setFavoriteMaterials((prev) => {
            const map = new Map<string, FavoriteMaterial>();
            for (const m of cloudFavs.materials) map.set(m.id, m);
            for (const m of prev) {
              if (!map.has(m.id)) map.set(m.id, m);
            }
            return Array.from(map.values());
          });
        }
        if (cloudFavs.couplets.length > 0) {
          setFavoriteCouplets((prev) => {
            const map = new Map<string, FavoriteCouplet>();
            for (const c of cloudFavs.couplets) map.set(c.id, c);
            for (const c of prev) {
              if (!map.has(c.id)) map.set(c.id, c);
            }
            return Array.from(map.values());
          });
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const notify = useCallback(
    (type: "success" | "error" | "info", text: string) => {
      const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const cloudSync = useCallback(
    (task: Promise<unknown>) => {
      task.catch(() =>
        notify("error", "Bulut bilan sinxronlab bo‘lmadi. O‘zgarish faqat shu brauzerda bajarildi.")
      );
    },
    [notify]
  );

  const [guestData, setGuestData] = useState<GuestData | null>(null);
  const [importingGuest, setImportingGuest] = useState(false);

  useEffect(() => {
    if (!authReady) return;
    setGuestData(user?.emailVerified ? readGuestData(user.uid) : null);
  }, [authReady, user?.uid, user?.emailVerified]);

  const handleImportGuestData = async () => {
    if (!user || !guestData) return;
    setImportingGuest(true);
    const uid = user.uid;
    // Ekrandagi ro'yxat bulutdagi yozuvlarni ham o'z ichiga oladi
    const recs = mergeInto<SavedAnalysisRecord>(scopedKey(GUEST_IMPORT_KEYS.records), records, guestData.records, (r) => r.id);
    const words = mergeInto<FavoriteWord>(scopedKey(GUEST_IMPORT_KEYS.words), favoriteWords, guestData.words, (w) => w.word.toLowerCase());
    const materials = mergeInto<FavoriteMaterial>(scopedKey(GUEST_IMPORT_KEYS.materials), favoriteMaterials, guestData.materials, (m) => m.id);
    const couplets = mergeInto<FavoriteCouplet>(scopedKey(GUEST_IMPORT_KEYS.couplets), favoriteCouplets, guestData.couplets, (c) => c.id);
    const journal = mergeInto<JournalEntry>(scopedKey(GUEST_IMPORT_KEYS.journal), journalEntries, guestData.journal, (j) => j.id);
    setRecords(recs.list);
    setFavoriteWords(words.list);
    setFavoriteMaterials(materials.list);
    setFavoriteCouplets(couplets.list);
    setJournalEntries(saveLocalJournal(journal.list));
    // Hisobning o'z xotirasiga o'tdi: mehmon nusxasi boshqalarga ko'rinmaydi
    clearGuestData();

    const writes = [
      ...recs.added.map((r) => () => saveUserAnalysisToCloud(uid, r)),
      ...words.added.map((w) => () => saveFavoriteWordCloud(uid, w)),
      ...materials.added.map((m) => () => saveFavoriteMaterialCloud(uid, m)),
      ...couplets.added.map((c) => () => saveFavoriteCoupletCloud(uid, c)),
      ...journal.added.map((j) => () => saveJournalEntryCloud(uid, j)),
    ];
    let failed = 0;
    for (const write of writes) {
      await write().catch(() => failed++);
    }
    setImportingGuest(false);
    setGuestData(null);
    if (failed) {
      notify("error", `${failed} ta yozuv bulutga saqlanmadi, ular shu brauzerda hisobingizda turibdi.`);
    } else {
      notify("success", "Ma’lumotlar hisobingizga ko‘chirildi.");
    }
  };

  const handleLoadMoreHistory = useCallback(async () => {
    if (!user || !historyCursor || loadingMoreHistory) return;
    setLoadingMoreHistory(true);
    try {
      const nextPage = await fetchUserAnalysisHistory(user.uid, {
        cursor: historyCursor,
      });
      setHistoryCursor(nextPage.lastDoc);
      setHasMoreHistory(nextPage.hasMore);
      if (nextPage.items.length > 0) {
        setRecords((prev) => {
          const map = new Map<string, SavedAnalysisRecord>();
          for (const rec of prev) map.set(rec.id, rec);
          for (const rec of nextPage.items) map.set(rec.id, rec);
          return Array.from(map.values()).sort((a, b) =>
            b.timestamp.localeCompare(a.timestamp)
          );
        });
      }
    } catch {
      notify("error", "Qo‘shimcha tahlillarni yuklab bo‘lmadi.");
    } finally {
      setLoadingMoreHistory(false);
    }
  }, [user, historyCursor, loadingMoreHistory, notify]);

  const scrollTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleNavigate = useCallback(
    (target: AppRoute, sectionId?: string) => {
      if (sectionId && target === "home") {
        if (route !== "home") {
          setRoute("home");
          setTimeout(() => {
            document
              .getElementById(sectionId)
              ?.scrollIntoView({ behavior: "smooth" });
          }, 80);
        } else {
          document
            .getElementById(sectionId)
            ?.scrollIntoView({ behavior: "smooth" });
        }
        return;
      }
      setRoute(target);
      scrollTop();
    },
    [route]
  );

  const handleOpenLabWithPrefill = useCallback(
    (lab: LabId, text: string, mode?: string) => {
      setPrefill({ lab, text, mode, nonce: Date.now() });
      setRoute(lab);
      scrollTop();
    },
    []
  );

  const handleRecordHistory = (
    lab: LabId,
    mode: string,
    inputPreview: string
  ) => {
    const next = saveHistoryItem({ lab, mode, inputPreview });
    setHistory(next);
  };

  const handleSaveProfile = (next: ScholarProfile | null) => {
    setProfile(next);
    saveProfile(next);
    notify(
      "success",
      next ? "Tadqiqotchi profili saqlandi." : "Profil ma’lumotlari tozalandi."
    );
  };

  const handleClearHistory = () => {
    clearHistory();
    clearArchive();
    setHistory([]);
    setRecords([]);
    setHistoryCursor(null);
    setHasMoreHistory(false);
    if (user && user.emailVerified) {
      cloudSync(clearUserAnalysisHistoryCloud(user.uid));
    }
    notify("success", "Barcha tahlil tarixi tozalandi.");
  };

  const handleSaveRecord = useCallback(
    (entry: Omit<SavedAnalysisRecord, "id" | "timestamp" | "isFavorite">) => {
      const { record, all } = saveAnalysisRecord(entry);
      setRecords(all);
      if (user && user.emailVerified) {
        cloudSync(saveUserAnalysisToCloud(user.uid, record));
      }
      return record;
    },
    [user, cloudSync]
  );

  const handleToggleRecordFavorite = useCallback(
    (id: string) => {
      const target = records.find((r) => r.id === id);
      const next = toggleArchiveFavorite(id);
      setRecords(next);
      if (user && user.emailVerified && target) {
        cloudSync(toggleUserAnalysisFavoriteCloud(id, !target.isFavorite));
      }
      notify(
        "success",
        target?.isFavorite
          ? "Tahlil sevimlilardan olib tashlandi."
          : "Tahlil sevimlilarga qo‘shildi."
      );
    },
    [records, notify, user, cloudSync]
  );

  const handleDeleteRecord = useCallback(
    (id: string) => {
      const next = deleteArchiveRecord(id);
      setRecords(next);
      if (user && user.emailVerified) {
        cloudSync(deleteUserAnalysisCloud(id));
      }
      notify("success", "Tahlil tarixdan o‘chirildi.");
    },
    [notify, user, cloudSync]
  );

  const handleToggleWordFav = useCallback(
    (item: Omit<FavoriteWord, "addedAt">) => {
      const { list, added } = toggleFavoriteWord(item);
      setFavoriteWords(list);
      if (user && user.emailVerified) {
        if (added) {
          cloudSync(saveFavoriteWordCloud(user.uid, item));
        } else {
          cloudSync(removeFavoriteWordCloud(user.uid, item.word));
        }
      }
      notify(
        "success",
        added
          ? `«${item.word}» sevimli so‘zlarga qo‘shildi.`
          : `«${item.word}» sevimli so‘zlardan olib tashlandi.`
      );
    },
    [notify, user, cloudSync]
  );

  const handleToggleMaterialFav = useCallback(
    (item: Omit<FavoriteMaterial, "addedAt">) => {
      const { list, added } = toggleFavoriteMaterial(item);
      setFavoriteMaterials(list);
      if (user && user.emailVerified) {
        if (added) {
          cloudSync(saveFavoriteMaterialCloud(user.uid, item));
        } else {
          cloudSync(removeFavoriteMaterialCloud(user.uid, item.id));
        }
      }
      notify(
        "success",
        added
          ? `«${item.title}» sevimli materiallarga qo‘shildi.`
          : `«${item.title}» sevimlilardan olib tashlandi.`
      );
    },
    [notify, user, cloudSync]
  );

  const handleToggleCoupletFav = useCallback(
    (item: Omit<FavoriteCouplet, "addedAt">) => {
      const { list, added } = toggleFavoriteCouplet(item);
      setFavoriteCouplets(list);
      if (user && user.emailVerified) {
        if (added) {
          cloudSync(saveFavoriteCoupletCloud(user.uid, item));
        } else {
          cloudSync(removeFavoriteCoupletCloud(user.uid, item.id));
        }
      }
      notify(
        "success",
        added
          ? "Bayt «Mumtoz baytlar» to‘plamiga saqlandi."
          : "Bayt to‘plamdan olib tashlandi."
      );
    },
    [notify, user, cloudSync]
  );

  const handleUpdateCoupletNote = useCallback(
    (id: string, note: string) => {
      const list = updateFavoriteCoupletNote(id, note);
      setFavoriteCouplets(list);
      if (user && user.emailVerified) {
        cloudSync(updateFavoriteCoupletNoteCloud(user.uid, id, note));
      }
      notify(
        "success",
        note.trim() ? "Shaxsiy izoh saqlandi." : "Shaxsiy izoh olib tashlandi."
      );
    },
    [notify, user, cloudSync]
  );

  const handleExportPdf = useCallback(
    (payload: PdfDocumentPayload) => {
      setPrintPayload(payload);
      notify(
        "info",
        "PDF saqlash oynasi ochildi — «PDF sifatida saqlash» bandini tanlang."
      );
      setTimeout(() => {
        window.print();
      }, 120);
    },
    [notify]
  );

  const handleExportWord = useCallback(
    (payload: PdfDocumentPayload) => {
      notify("info", "Word (.docx) hujjati tayyorlanmoqda...");
      import("./lib/exportDocx")
        .then(({ exportPayloadToDocx }) => exportPayloadToDocx(payload))
        .then(() => {
          notify("success", "Word (.docx) hujjati muvaffaqiyatli yuklab olindi.");
        })
        .catch(() => {
          notify("error", "Word (.docx) hujjatini yaratishda xatolik yuz berdi.");
        });
    },
    [notify]
  );

  const openArchive = useCallback((tab: ArchiveTab = "tarix") => {
    setArchiveTab(tab);
    setRoute("archive");
    scrollTop();
  }, []);

  const openJournal = useCallback((tab: JournalTab = "overview") => {
    setJournalTab(tab);
    setRoute("journal");
    scrollTop();
  }, []);

  const appendJournalEntry = useCallback(
    (entryInput: Omit<JournalEntry, "id" | "createdAt" | "level">) => {
      const level = computeKnowledgeLevel(
        journalEntries.length + records.length
      ).id;
      const entry: JournalEntry = {
        ...entryInput,
        id: makeJournalEntryId(entryInput.kind, entryInput.itemKey),
        level,
        createdAt: new Date().toISOString(),
      };
      setJournalEntries((prev) => saveLocalJournal([entry, ...prev]));
      if (user && user.emailVerified) {
        cloudSync(saveJournalEntryCloud(user.uid, entry));
      }
      return entry;
    },
    [journalEntries.length, records.length, user, cloudSync]
  );

  const handleToggleDailyWordFav = useCallback(
    (word: DailyWordEntry) => {
      handleToggleWordFav({
        word: word.word,
        meaning: word.meaning,
        layer: word.layer,
        example: word.example,
      });
    },
    [handleToggleWordFav]
  );

  const handleMarkWordLearned = useCallback(
    (word: DailyWordEntry) => {
      const already = journalEntries.some(
        (e) => e.kind === "word" && e.itemKey === word.key
      );
      if (already) return;
      appendJournalEntry({
        kind: "word",
        itemKey: word.key,
        title: word.word,
        detail: word.meaning,
      });
      notify("success", `«${word.word}» filologiya jurnaliga qo‘shildi.`);
    },
    [journalEntries, appendJournalEntry, notify]
  );

  const handleAnswerQuestion = useCallback(
    (q: DailyQuestionItem, _chosenIndex: number, isCorrect: boolean) => {
      appendJournalEntry({
        kind: "quiz",
        itemKey: q.id,
        title: q.question,
        detail: isCorrect
          ? "To‘g‘ri javob berildi."
          : `Izoh o‘rganildi: ${q.options[q.correctIndex]}`,
        isCorrect,
        score: isCorrect ? 100 : 0,
      });
    },
    [appendJournalEntry]
  );

  const handleCompleteDetective = useCallback(
    (item: DetectiveCase, isCorrect: boolean, cluesUsed: number) => {
      appendJournalEntry({
        kind: "detective",
        itemKey: item.id,
        title: `${item.title} — ${item.answerLabel}`,
        detail: isCorrect
          ? `${cluesUsed} ta ishora bilan topildi.`
          : `Izoh ko‘rib chiqildi (${cluesUsed} ta ishora).`,
        isCorrect,
      });
      notify(
        "success",
        isCorrect
          ? "Ajoyib! Jumboq natijasi jurnalga yozildi."
          : "Javob va izoh jurnalga saqlandi."
      );
    },
    [appendJournalEntry, notify]
  );

  const handleDeleteJournalEntry = useCallback(
    (id: string) => {
      setJournalEntries((prev) =>
        saveLocalJournal(prev.filter((item) => item.id !== id))
      );
      if (user && user.emailVerified) {
        cloudSync(deleteJournalEntryCloud(id));
      }
      notify("success", "Jurnal yozuvi o‘chirildi.");
    },
    [user, notify, cloudSync]
  );

  const favoriteRecordIds = useMemo(
    () => new Set(records.filter((r) => r.isFavorite).map((r) => r.id)),
    [records]
  );

  const favoritesTotal =
    favoriteRecordIds.size +
    favoriteWords.length +
    favoriteMaterials.length +
    favoriteCouplets.length;

  const actionsValue: LabActionsContextValue = useMemo(
    () => ({
      saveRecord: handleSaveRecord,
      toggleRecordFavorite: handleToggleRecordFavorite,
      isRecordFavorite: (id: string) => favoriteRecordIds.has(id),
      toggleWordFav: handleToggleWordFav,
      isWordFav: (word: string) =>
        favoriteWords.some(
          (w) => w.word.trim().toLowerCase() === word.trim().toLowerCase()
        ),
      toggleMaterialFav: handleToggleMaterialFav,
      isMaterialFav: (id: string) =>
        favoriteMaterials.some((m) => m.id === id),
      toggleCoupletFav: handleToggleCoupletFav,
      isCoupletFav: (id: string) => favoriteCouplets.some((c) => c.id === id),
      getCoupletNote: (id: string) =>
        favoriteCouplets.find((c) => c.id === id)?.note ?? "",
      updateCoupletNote: handleUpdateCoupletNote,
      exportPdf: handleExportPdf,
      exportWord: handleExportWord,
      notify,
      openArchive,
      openUstoz: () => handleNavigate("ustoz"),
      archiveCount: records.length,
      favoritesCount: favoritesTotal,
    }),
    [
      handleSaveRecord,
      handleToggleRecordFavorite,
      favoriteRecordIds,
      handleToggleWordFav,
      favoriteWords,
      handleToggleMaterialFav,
      favoriteMaterials,
      handleToggleCoupletFav,
      favoriteCouplets,
      handleUpdateCoupletNote,
      handleExportPdf,
      handleExportWord,
      notify,
      openArchive,
      handleNavigate,
      records.length,
      favoritesTotal,
    ]
  );

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && drawerOpen) {
        setDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [drawerOpen]);

  const activePrefill = (lab: LabId) =>
    prefill && prefill.lab === lab ? prefill : undefined;

  return (
    <LabActionsContext.Provider value={actionsValue}>
      <div className="no-print min-h-screen flex flex-col bg-ivory text-ink">
        {/* Accessible skip link for keyboard users */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-forest focus:text-ivory focus:rounded-sm focus:text-sm"
        >
          Asosiy mazmunga o‘tish
        </a>

        <Header
          route={route}
          profile={profile}
          onNavigate={handleNavigate}
          onOpenScholarModal={() => setDrawerOpen(true)}
          onLogoutNotify={() =>
            notify("info", "Tizimdan muvaffaqiyatli chiqdingiz.")
          }
        />

        <main id="main-content" className="flex-1">
          <Suspense fallback={<div className="py-24 text-center text-sm text-stone-500">Yuklanmoqda…</div>}>
          {route === "home" && (
            <LandingPage
              userName={cloudProfile?.displayName || user?.displayName || profile?.name}
              journalEntries={journalEntries}
              recentRecords={records}
              favoriteWords={favoriteWords}
              isWordFav={(word) =>
                favoriteWords.some(
                  (w) => w.word.trim().toLowerCase() === word.trim().toLowerCase()
                )
              }
              onToggleWordFav={handleToggleDailyWordFav}
              onMarkWordLearned={handleMarkWordLearned}
              onAnswerQuestion={handleAnswerQuestion}
              onOpenJournal={openJournal}
              onNavigate={handleNavigate}
              onOpenLabWithPrefill={handleOpenLabWithPrefill}
              onOpenTestingModal={() => setTestingModalOpen(true)}
            />
          )}

          {route === "about" && <AboutPage onNavigate={handleNavigate} />}

          {route === "knowledge" && (
            <KnowledgePage onBack={() => handleNavigate("home")} />
          )}

          {route === "ustoz" && (
            <UstozLab
              onBack={() => handleNavigate("home")}
              onSaveRecord={handleSaveRecord}
              onToggleFavoriteRecord={handleToggleRecordFavorite}
              favoriteIds={favoriteRecordIds}
              onExportPdf={handleExportPdf}
              onNotify={notify}
            />
          )}

          {route === "essay" && (
            <EssayLab
              onBack={() => handleNavigate("home")}
              onSaveRecord={handleSaveRecord}
              onToggleFavoriteRecord={handleToggleRecordFavorite}
              favoriteIds={favoriteRecordIds}
              onExportPdf={handleExportPdf}
              onOpenArchive={() => openArchive("tarix")}
              onNotify={notify}
            />
          )}

          {route === "syntax" && (
            <SyntaxLabPage
              records={records}
              onBack={() => handleNavigate("home")}
              onSaveRecord={handleSaveRecord}
              onExportPdf={handleExportPdf}
              onNotify={notify}
            />
          )}

          {route === "journal" && (
            <JournalPage
              key={journalTab}
              entries={journalEntries}
              records={records}
              favoriteWordsCount={favoriteWords.length}
              initialTab={journalTab}
              isWordFav={(word) =>
                favoriteWords.some(
                  (w) => w.word.trim().toLowerCase() === word.trim().toLowerCase()
                )
              }
              onToggleWordFav={handleToggleDailyWordFav}
              onMarkWordLearned={handleMarkWordLearned}
              onAnswerQuestion={handleAnswerQuestion}
              onCompleteDetective={handleCompleteDetective}
              onDeleteEntry={handleDeleteJournalEntry}
              onBack={() => handleNavigate("home")}
              onNavigate={handleNavigate}
              onOpenLabWithPrefill={handleOpenLabWithPrefill}
              onExportPdf={handleExportPdf}
            />
          )}

          {route === "archive" && (
            <ArchivePage
              key={archiveTab}
              records={records}
              favoriteWords={favoriteWords}
              favoriteMaterials={favoriteMaterials}
              favoriteCouplets={favoriteCouplets}
              initialTab={archiveTab}
              onBack={() => handleNavigate("home")}
              onToggleFavoriteRecord={handleToggleRecordFavorite}
              onDeleteRecord={handleDeleteRecord}
              onClearAllRecords={handleClearHistory}
              onRemoveFavoriteWord={handleToggleWordFav}
              onRemoveFavoriteMaterial={handleToggleMaterialFav}
              onRemoveFavoriteCouplet={handleToggleCoupletFav}
              onUpdateCoupletNote={handleUpdateCoupletNote}
              onOpenWordInLab={(word) =>
                handleOpenLabWithPrefill("lexicographer", word)
              }
              onOpenMaterialInLab={(lab, prompt, mode) =>
                handleOpenLabWithPrefill(lab, prompt ?? "", mode)
              }
              onOpenCoupletInPoetry={(lines) =>
                handleOpenLabWithPrefill("poetry", lines, "mumtoz")
              }
              onExportPdf={handleExportPdf}
              onNotify={notify}
              hasMoreRecords={hasMoreHistory}
              loadingMoreRecords={loadingMoreHistory}
              onLoadMoreRecords={handleLoadMoreHistory}
            />
          )}

          {route === "dashboard" && (
            <UserDashboard
              records={records}
              favoriteWords={favoriteWords}
              favoriteCoupletsCount={favoriteCouplets.length}
              onOpenCouplets={() => openArchive("sevimli_bayt")}
              onBack={() => handleNavigate("home")}
              onNavigate={handleNavigate}
              onExportPdf={handleExportPdf}
              onNotify={notify}
            />
          )}

          {route === "admin" && (
            <AdminDashboard
              onBack={() => handleNavigate("home")}
              onNotify={notify}
            />
          )}

          {route === "linguist" && (
            <LabShell
              labId="linguist"
              onBack={() => handleNavigate("home")}
              onSwitchLab={(lab) => handleNavigate(lab)}
            >
              <LinguistLab
                key={activePrefill("linguist")?.nonce ?? "linguist"}
                initialText={activePrefill("linguist")?.text}
                initialMode={activePrefill("linguist")?.mode}
                onRecordHistory={(mode, text) =>
                  handleRecordHistory("linguist", mode, text)
                }
              />
            </LabShell>
          )}

          {route === "literary" && (
            <LabShell
              labId="literary"
              onBack={() => handleNavigate("home")}
              onSwitchLab={(lab) => handleNavigate(lab)}
            >
              <LiteraryLab
                key={activePrefill("literary")?.nonce ?? "literary"}
                initialText={activePrefill("literary")?.text}
                initialMode={activePrefill("literary")?.mode}
                onRecordHistory={(mode, text) =>
                  handleRecordHistory("literary", mode, text)
                }
              />
            </LabShell>
          )}

          {route === "lexicographer" && (
            <LabShell
              labId="lexicographer"
              onBack={() => handleNavigate("home")}
              onSwitchLab={(lab) => handleNavigate(lab)}
            >
              <LexicographerLab
                key={activePrefill("lexicographer")?.nonce ?? "lexicographer"}
                initialText={activePrefill("lexicographer")?.text}
                onRecordHistory={(mode, text) =>
                  handleRecordHistory("lexicographer", mode, text)
                }
              />
            </LabShell>
          )}

          {route === "poetry" && (
            <LabShell
              labId="poetry"
              onBack={() => handleNavigate("home")}
              onSwitchLab={(lab) => handleNavigate(lab)}
            >
              <PoetryLab
                key={activePrefill("poetry")?.nonce ?? "poetry"}
                initialText={activePrefill("poetry")?.text}
                initialMode={activePrefill("poetry")?.mode}
                onRecordHistory={(mode, text) =>
                  handleRecordHistory("poetry", mode, text)
                }
              />
            </LabShell>
          )}

          {route === "editor" && (
            <LabShell
              labId="editor"
              onBack={() => handleNavigate("home")}
              onSwitchLab={(lab) => handleNavigate(lab)}
            >
              <EditorLab
                onRecordHistory={(mode, text) =>
                  handleRecordHistory("editor", mode, text)
                }
              />
            </LabShell>
          )}

          {route === "postmaker" && (
            <LabShell
              labId="postmaker"
              onBack={() => handleNavigate("home")}
              onSwitchLab={(lab) => handleNavigate(lab)}
            >
              <PostMakerLab
                onRecordHistory={(mode, text) =>
                  handleRecordHistory("postmaker", mode, text)
                }
              />
            </LabShell>
          )}

          {route === "converter" && (
            <ConverterTool
              onBack={() => handleNavigate("home")}
              onNotify={notify}
            />
          )}
          </Suspense>
        </main>

        <Footer onNavigate={handleNavigate} />

        {testingModalOpen && (
          <UserTestingModal
            onClose={() => setTestingModalOpen(false)}
            onNotify={notify}
          />
        )}

        <ScholarDrawer
          open={drawerOpen}
          profile={profile}
          history={history}
          archiveCount={records.length}
          favoritesCount={favoritesTotal}
          onClose={() => setDrawerOpen(false)}
          onSaveProfile={handleSaveProfile}
          onClearHistory={handleClearHistory}
          onOpenLab={(lab) => handleNavigate(lab)}
          onOpenArchive={openArchive}
        />

        <AuthModal onNotify={notify} />

        {guestData && (
          <GuestImportBanner
            count={countGuestData(guestData)}
            busy={importingGuest}
            onAccept={handleImportGuestData}
            onDecline={() => {
              if (user) declineGuestImport(user.uid);
              setGuestData(null);
            }}
          />
        )}
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </div>

      {/* Vector A4 Printable PDF Sheet (only visible during print/PDF export) */}
      <PrintSheet payload={printPayload} />
    </LabActionsContext.Provider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
