import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { auth } from "../lib/firebase";
import {
  createOrEnsureUserProfile,
  fetchUserProfile,
  updateOwnUserProfile,
} from "../services/firestoreService";
import { fetchServerUsage, USAGE_EVENT_NAME } from "../services/filologApi";
import type { AccessRole, UsageSnapshot, UserProfileDoc } from "../types/filolog";
import { setStorageScope } from "../services/localScope";

export type AuthModalTab = "login" | "register" | "reset";

interface AuthContextValue {
  user: User | null;
  profile: UserProfileDoc | null;
  authReady: boolean;
  role: AccessRole;
  isAdmin: boolean;
  usage: UsageSnapshot | null;
  guestModeChosen: boolean;
  authModalOpen: boolean;
  authModalTab: AuthModalTab;
  openAuthModal: (tab?: AuthModalTab) => void;
  closeAuthModal: () => void;
  continueAsGuest: () => void;
  refreshUsage: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (
    name: string,
    email: string,
    password: string
  ) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  logout: () => Promise<void>;
  saveProfileChanges: (updates: {
    displayName: string;
    academicRole?: string;
    bio?: string;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapFirebaseAuthError(error: unknown): string {
  const code = String((error as { code?: string })?.code || "");
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Elektron pochta yoki parol noto‘g‘ri kiritilgan.";
    case "auth/email-already-in-use":
      return "Ushbu elektron pochta allaqachon ro‘yxatdan o‘tgan. «Kirish» bo‘limidan foydalaning.";
    case "auth/weak-password":
      return "Parol kamida 6 ta belgidan iborat bo‘lishi kerak.";
    case "auth/invalid-email":
      return "Iltimos, to‘g‘ri elektron pochta manzilini kiriting.";
    case "auth/operation-not-allowed":
      return "Elektron pochta orqali kirish Firebase Console sozlamalarida hali yoqilmagan. Administrator Authentication → Sign-in method bo‘limida Email/Password usulini faollashtirishi lozim.";
    case "auth/popup-closed-by-user":
      return "Kirish oynasi yopildi. Qaytadan urinib ko‘ring.";
    case "auth/too-many-requests":
      return "Juda ko‘p urinish qilindi. Biroz kutib qayta urining.";
    case "auth/network-request-failed":
      return "Tarmoq bilan aloqa uzildi. Internet ulanishingizni tekshiring.";
    default:
      return "Autentifikatsiya jarayonida xatolik yuz berdi. Qayta urinib ko‘ring.";
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileDoc | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [usage, setUsage] = useState<UsageSnapshot | null>(null);
  const [guestModeChosen, setGuestModeChosen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<AuthModalTab>("login");

  const refreshUsage = useCallback(async () => {
    try {
      const next = await fetchServerUsage();
      if (next) setUsage(next);
    } catch {
      // Ignore transient offline errors
    }
  }, []);

  const syncProfileForUser = useCallback(
    async (fbUser: User, serverIsAdmin: boolean, isNewSignup = false) => {
      try {
        const created = await createOrEnsureUserProfile({
          uid: fbUser.uid,
          email: fbUser.email || "",
          displayName:
            fbUser.displayName || fbUser.email?.split("@")[0] || "Foydalanuvchi",
          isBootstrappedAdmin: serverIsAdmin && fbUser.emailVerified,
          photoURL: fbUser.photoURL || undefined,
          skipLookup: isNewSignup,
        });
        setProfile(created);
      } catch {
        // Avoid issuing a redundant second getDoc read if the initial call failed
        setProfile({
          uid: fbUser.uid,
          email: fbUser.email || "",
          displayName:
            fbUser.displayName || fbUser.email?.split("@")[0] || "Foydalanuvchi",
          role: serverIsAdmin ? "admin" : "user",
          isDisabled: false,
          preferredScript: "latin",
        });
      }
    },
    []
  );

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const fetched = await fetchUserProfile(auth.currentUser.uid);
      if (fetched) setProfile(fetched);
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      // Holat yangilanishidan oldin: komponentlar to'g'ri hisob xotirasini o'qisin
      setStorageScope(fbUser?.uid ?? null);
      setUser(fbUser);
      setAuthReady(true);

      const serverUsage = await fetchServerUsage().catch(() => null);
      if (serverUsage) setUsage(serverUsage);

      if (fbUser) {
        setGuestModeChosen(false);
        await syncProfileForUser(fbUser, Boolean(serverUsage?.isAdmin));
      } else {
        setProfile(null);
      }
    });
    return unsub;
  }, [syncProfileForUser]);

  // Listen for live quota updates emitted by filologApi.ts after any AI request
  useEffect(() => {
    const handler = (event: Event) => {
      const custom = event as CustomEvent<UsageSnapshot>;
      if (custom.detail) {
        setUsage(custom.detail);
      }
    };
    window.addEventListener(USAGE_EVENT_NAME, handler);
    return () => window.removeEventListener(USAGE_EVENT_NAME, handler);
  }, []);

  // Keep server role, quota, announcement, and maintenance status synced every 15s
  useEffect(() => {
    const REFRESH_MS = 15_000;
    const syncIfVisible = () => {
      if (document.visibilityState === "visible") {
        void refreshUsage();
      }
    };
    const intervalId = window.setInterval(syncIfVisible, REFRESH_MS);
    document.addEventListener("visibilitychange", syncIfVisible);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", syncIfVisible);
    };
  }, [refreshUsage]);

  const openAuthModal = useCallback((tab: AuthModalTab = "login") => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const continueAsGuest = useCallback(() => {
    setGuestModeChosen(true);
    setAuthModalOpen(false);
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setAuthModalOpen(false);
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error));
    }
  }, []);

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      try {
        const cred = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        const safeName = name.trim().slice(0, 120);
        if (safeName) {
          await updateProfile(cred.user, { displayName: safeName });
        }
        await sendEmailVerification(cred.user).catch(() => {});
        const serverUsage = await fetchServerUsage().catch(() => null);
        if (serverUsage) setUsage(serverUsage);
        await syncProfileForUser(cred.user, Boolean(serverUsage?.isAdmin), true);
        setAuthModalOpen(false);
      } catch (error) {
        throw new Error(mapFirebaseAuthError(error));
      }
    },
    [syncProfileForUser]
  );

  const loginWithGoogle = useCallback(async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      setAuthModalOpen(false);
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error));
    }
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error));
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error));
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    await refreshUsage();
  }, [refreshUsage]);

  const saveProfileChanges = useCallback(
    async (updates: { displayName: string; academicRole?: string; bio?: string }) => {
      if (!auth.currentUser) throw new Error("Avval tizimga kiring.");
      await updateOwnUserProfile(auth.currentUser.uid, updates);
      if (updates.displayName.trim()) {
        await updateProfile(auth.currentUser, {
          displayName: updates.displayName.trim().slice(0, 120),
        }).catch(() => {});
      }
      await refreshProfile();
    },
    [refreshProfile]
  );

  // Server-authoritative admin flag (verified ID token + verified email + server allowlist)
  const isAdmin = Boolean(user && usage?.isAdmin);
  const role: AccessRole = user ? (isAdmin ? "admin" : "user") : "guest";

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      authReady,
      role,
      isAdmin,
      usage,
      guestModeChosen,
      authModalOpen,
      authModalTab,
      openAuthModal,
      closeAuthModal,
      continueAsGuest,
      refreshUsage,
      refreshProfile,
      loginWithEmail,
      registerWithEmail,
      loginWithGoogle,
      resetPassword,
      resendVerificationEmail,
      logout,
      saveProfileChanges,
    }),
    [
      user,
      profile,
      authReady,
      role,
      isAdmin,
      usage,
      guestModeChosen,
      authModalOpen,
      authModalTab,
      openAuthModal,
      closeAuthModal,
      continueAsGuest,
      refreshUsage,
      refreshProfile,
      loginWithEmail,
      registerWithEmail,
      loginWithGoogle,
      resetPassword,
      resendVerificationEmail,
      logout,
      saveProfileChanges,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
