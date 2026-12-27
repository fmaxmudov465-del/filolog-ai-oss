import { useEffect, useState } from "react";
import { X, Loader2, AlertCircle, CheckCircle2, Mail, Lock, User } from "lucide-react";
import { useAuth, type AuthModalTab } from "../context/AuthContext";
import { BrandMark, OrnamentalDivider } from "./Ornament";

interface AuthModalProps {
  onNotify: (type: "success" | "error" | "info", text: string) => void;
}

export function AuthModal({ onNotify }: AuthModalProps) {
  const {
    authModalOpen,
    authModalTab,
    closeAuthModal,
    continueAsGuest,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    resetPassword,
    usage,
  } = useAuth();

  const [tab, setTab] = useState<AuthModalTab>(authModalTab);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    setTab(authModalTab);
    setError(null);
    setResetSent(false);
  }, [authModalTab, authModalOpen]);

  useEffect(() => {
    if (!authModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAuthModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [authModalOpen, closeAuthModal]);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResetSent(false);

    if (!email.trim()) {
      setError("Iltimos, elektron pochta manzilingizni kiriting.");
      return;
    }

    setLoading(true);
    try {
      if (tab === "login") {
        await loginWithEmail(email, password);
        onNotify("success", "Xush kelibsiz! Tizimga muvaffaqiyatli kirdingiz.");
      } else if (tab === "register") {
        if (!name.trim()) {
          setError("Iltimos, ism va familiyangizni kiriting.");
          setLoading(false);
          return;
        }
        if (password.length < 6) {
          setError("Parol kamida 6 ta belgidan iborat bo‘lishi kerak.");
          setLoading(false);
          return;
        }
        await registerWithEmail(name, email, password);
        onNotify(
          "success",
          "Hisob yaratildi! Elektron pochtangizga tasdiqlash havolasi yuborildi."
        );
      } else {
        await resetPassword(email);
        setResetSent(true);
        onNotify(
          "info",
          "Parolni tiklash havolasi elektron pochtangizga yuborildi."
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Xatolik yuz berdi.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      await loginWithGoogle();
      onNotify("success", "Google hisobi orqali tizimga kirdingiz.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google orqali kirib bo‘lmadi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-heading"
      onClick={closeAuthModal}
    >
      <div
        className="w-full max-w-md bg-ivory border border-gold/40 rounded-sm shadow-2xl overflow-hidden animate-view-enter max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 pt-5 pb-4 bg-ivory-light border-b border-gold/25 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <BrandMark className="w-7 h-7 shrink-0" />
            <div>
              <p className="text-[11px] font-medium text-burgundy tracking-wide">
                Akademik kirish tizimi
              </p>
              <h2
                id="auth-modal-heading"
                className="font-serif text-2xl font-semibold text-ink leading-tight"
              >
                {tab === "login"
                  ? "Tizimga kirish"
                  : tab === "register"
                  ? "Ro‘yxatdan o‘tish"
                  : "Parolni tiklash"}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            className="p-2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-sm border border-gold/30 text-ink-muted hover:bg-parchment cursor-pointer"
            aria-label="Oynani yopish"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Tabs */}
          <div className="flex border-b border-gold/25 text-sm">
            {(
              [
                { id: "login", label: "Kirish" },
                { id: "register", label: "Ro‘yxatdan o‘tish" },
                { id: "reset", label: "Tiklash" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setError(null);
                  setResetSent(false);
                }}
                className={`flex-1 pb-2.5 text-center font-medium transition-colors cursor-pointer border-b-2 ${
                  tab === item.id
                    ? "border-forest text-forest font-semibold"
                    : "border-transparent text-ink-muted hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-sm bg-burgundy/8 border border-burgundy/30 text-xs text-ink leading-relaxed"
            >
              <AlertCircle className="w-4 h-4 text-burgundy shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {resetSent && (
            <div className="flex items-start gap-2.5 p-3 rounded-sm bg-forest/8 border border-forest/30 text-xs text-ink leading-relaxed">
              <CheckCircle2 className="w-4 h-4 text-forest shrink-0 mt-0.5" />
              <span>
                Parolni tiklash havolasi elektron pochtangizga yuborildi. Xat
                kelmasa, spam jildini ham tekshiring.
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === "register" && (
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Ism va familiya
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Masalan: Dilnoza Karimova"
                    required
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-ivory-light border border-gold/35 rounded-sm text-ink placeholder:text-ink-soft focus:border-forest focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Elektron pochta
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="siz@misol.uz"
                  required
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-ivory-light border border-gold/35 rounded-sm text-ink placeholder:text-ink-soft focus:border-forest focus:outline-none"
                />
              </div>
            </div>

            {tab !== "reset" && (
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Parol
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Kamida 6 ta belgi"
                    required
                    minLength={6}
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-ivory-light border border-gold/35 rounded-sm text-ink placeholder:text-ink-soft focus:border-forest focus:outline-none"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 min-h-[42px] text-sm font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft transition-colors cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {tab === "login"
                  ? "Kirish"
                  : tab === "register"
                  ? "Ro‘yxatdan o‘tish"
                  : "Tiklash havolasini yuborish"}
              </span>
            </button>
          </form>

          {tab !== "reset" && (
            <>
              <div className="flex items-center gap-3 text-[11px] text-ink-soft">
                <span className="flex-1 h-px bg-gold/25" />
                <span>yoki</span>
                <span className="flex-1 h-px bg-gold/25" />
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleGoogle}
                className="w-full py-2.5 px-4 min-h-[42px] text-sm font-medium rounded-sm border border-gold/40 bg-ivory-light text-ink hover:bg-parchment transition-colors cursor-pointer disabled:opacity-60"
              >
                Google orqali davom etish
              </button>
            </>
          )}

          <OrnamentalDivider className="w-32 mx-auto" />

          <div className="space-y-3 text-center">
            <button
              type="button"
              onClick={() => {
                continueAsGuest();
                onNotify("info", "Mehmon sifatida davom etyapsiz.");
              }}
              className="w-full py-2 px-4 text-xs font-medium text-burgundy border border-burgundy/30 rounded-sm hover:bg-burgundy/5 transition-colors cursor-pointer"
            >
              Mehmon sifatida davom etish
            </button>
            <p className="text-[11px] text-ink-soft leading-relaxed">
              Mehmonlar ro‘yxatdan o‘tmasdan barcha olti laboratoriyadan cheklangan
              kunlik limit doirasida foydalanishlari mumkin. Ro‘yxatdan o‘tgan
              foydalanuvchilar kengroq kunlik limit, bulutli tarix, shaxsiy hujjatlar
              va PDF eksport imkoniyatiga ega bo‘ladi.
              {usage && usage.role === "guest" && (
                <span className="block mt-1 font-medium text-ink-muted tabular-nums">
                  Bugungi mehmon limitingiz: {usage.remaining} / {usage.limit} qolgan.
                </span>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
