import { useEffect, useRef, useState } from "react";
import {
  Menu,
  X,
  ChevronDown,
  UserCircle,
  Bookmark,
  Shield,
  LogOut,
  GraduationCap,
  BookOpenText,
  Library,
} from "lucide-react";
import type { AppRoute, ScholarProfile } from "../types/filolog";
import { useAuth } from "../context/AuthContext";
import { BrandMark } from "./Ornament";

interface HeaderProps {
  route: AppRoute;
  profile: ScholarProfile | null;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
  onOpenScholarModal: () => void;
  onLogoutNotify: () => void;
}

export function Header({
  route,
  profile,
  onNavigate,
  onOpenScholarModal,
  onLogoutNotify,
}: HeaderProps) {
  const {
    user,
    profile: cloudProfile,
    isAdmin,
    usage,
    openAuthModal,
    continueAsGuest,
    logout,
  } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [menuOpen]);

  const handleLink = (target: AppRoute, sectionId?: string) => {
    setMobileOpen(false);
    setMenuOpen(false);
    onNavigate(target, sectionId);
  };

  const navItems: {
    label: string;
    route: AppRoute;
    sectionId?: string;
    active: boolean;
  }[] = [
    {
      label: "Bosh sahifa",
      route: "home",
      active: route === "home",
    },
    {
      label: "Laboratoriyalar",
      route: "home",
      sectionId: "laboratoriyalar",
      active:
        route === "linguist" ||
        route === "poetry" ||
        route === "editor" ||
        route === "postmaker" ||
        route === "essay" ||
        route === "syntax",
    },
    {
      label: "So‘z xazinasi",
      route: "lexicographer",
      active: route === "lexicographer",
    },
    {
      label: "Adabiyot olami",
      route: "literary",
      active: route === "literary",
    },
    {
      label: "Loyiha haqida",
      route: "about",
      active: route === "about",
    },
  ];

  const displayName =
    cloudProfile?.displayName ||
    user?.displayName ||
    profile?.name ||
    user?.email?.split("@")[0] ||
    "Foydalanuvchi";
  const shortName = displayName.split(" ")[0].slice(0, 14);
  const initials = displayName
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleSignOut = async () => {
    setMenuOpen(false);
    setMobileOpen(false);
    await logout();
    onLogoutNotify();
    onNavigate("home");
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-ivory/95 backdrop-blur-sm border-b border-gold/30 shadow-[0_1px_0_rgba(176,138,69,0.12)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-20 flex items-center justify-between gap-6 lg:gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleLink("home")}
          className="inline-flex items-center gap-2.5 text-ink hover:text-emerald transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0"
          aria-label="FILOLOG AI bosh sahifa"
        >
          <BrandMark className="w-7 h-7 shrink-0" />
          <span className="font-serif text-xl sm:text-[1.45rem] font-semibold tracking-wider text-ink">
            FILOLOG AI
          </span>
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav
          className="hidden lg:flex items-center gap-7"
          aria-label="Asosiy navigatsiya"
        >
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleLink(item.route, item.sectionId)}
              aria-current={item.active ? "page" : undefined}
              className={`group relative py-2 text-sm transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                item.active
                  ? "text-ink font-semibold"
                  : "text-ink-muted font-medium hover:text-ink"
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`absolute left-0 right-0 bottom-0 h-[2px] rounded-full transition-all duration-200 ${
                  item.active
                    ? "bg-emerald opacity-100 scale-x-100"
                    : "bg-gold/80 opacity-0 scale-x-50 group-hover:opacity-100 group-hover:scale-x-100"
                }`}
                aria-hidden="true"
              />
            </button>
          ))}
        </nav>

        {/* Zone 3: Single account control / dropdown */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:block relative" ref={menuRef}>
            {user ? (
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-sm border border-gold/35 bg-ivory-light hover:bg-parchment transition-colors cursor-pointer whitespace-nowrap shrink-0"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={displayName}
                    className="w-7 h-7 rounded-sm object-cover border border-gold/40"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-sm bg-forest text-ivory text-xs font-serif font-semibold inline-flex items-center justify-center border border-gold/40">
                    {initials || "F"}
                  </span>
                )}
                <span className="text-sm font-medium text-ink">{shortName}</span>
                {usage && (
                  <span className="text-[11px] text-ink-soft tabular-nums border-l border-gold/30 pl-2">
                    {usage.remaining}/{usage.limit}
                  </span>
                )}
                <ChevronDown className="w-3.5 h-3.5 text-ink-muted" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft transition-colors cursor-pointer whitespace-nowrap shrink-0"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
              >
                <span>Kirish</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-80" />
              </button>
            )}

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-64 bg-ivory-light border border-gold/40 rounded-sm shadow-xl py-2 z-50 animate-view-enter"
              >
                {user ? (
                  <>
                    <div className="px-4 py-2.5 border-b border-gold/20">
                      <p className="text-sm font-semibold text-ink truncate">
                        {displayName}
                      </p>
                      <p className="text-xs text-ink-soft truncate">{user.email}</p>
                      <div className="mt-2 flex items-center justify-between text-[11px]">
                        <span className="font-medium text-burgundy">
                          {isAdmin ? "Administrator" : "Foydalanuvchi"}
                        </span>
                        {usage && (
                          <span className="text-ink-muted tabular-nums">
                            Kunlik: {usage.remaining}/{usage.limit} qolgan
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleLink("dashboard")}
                      className="w-full px-4 py-2.5 text-left text-sm text-ink hover:bg-parchment inline-flex items-center gap-2.5 cursor-pointer"
                    >
                      <UserCircle className="w-4 h-4 text-forest" />
                      <span>Shaxsiy kabinet</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleLink("archive")}
                      className="w-full px-4 py-2.5 text-left text-sm text-ink hover:bg-parchment inline-flex items-center gap-2.5 cursor-pointer"
                    >
                      <Bookmark className="w-4 h-4 text-gold-deep" />
                      <span>Tarix va sevimlilar</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleLink("journal")}
                      className="w-full px-4 py-2.5 text-left text-sm text-ink hover:bg-parchment inline-flex items-center gap-2.5 cursor-pointer"
                    >
                      <GraduationCap className="w-4 h-4 text-emerald" />
                      <span>Filologiya jurnali</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleLink("syntax")}
                      className="w-full px-4 py-2.5 text-left text-sm text-ink hover:bg-parchment inline-flex items-center gap-2.5 cursor-pointer"
                    >
                      <BookOpenText className="w-4 h-4 text-forest" />
                      <span>Sintaktik tahlil</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleLink("knowledge")}
                      className="w-full px-4 py-2.5 text-left text-sm text-ink hover:bg-parchment inline-flex items-center gap-2.5 cursor-pointer"
                    >
                      <Library className="w-4 h-4 text-gold-deep" />
                      <span>Bilimlar bazasi</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleLink("essay")}
                      className="w-full px-4 py-2.5 text-left text-sm text-ink hover:bg-parchment inline-flex items-center gap-2.5 cursor-pointer"
                    >
                      <Bookmark className="w-4 h-4 text-forest" />
                      <span>Esse laboratoriyasi</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleLink("ustoz")}
                      className="w-full px-4 py-2.5 text-left text-sm text-ink hover:bg-parchment inline-flex items-center gap-2.5 cursor-pointer"
                    >
                      <GraduationCap className="w-4 h-4 text-burgundy" />
                      <span>Ustozdan so‘rang</span>
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleLink("admin")}
                        className="w-full px-4 py-2.5 text-left text-sm text-burgundy font-medium hover:bg-parchment inline-flex items-center gap-2.5 cursor-pointer border-t border-gold/15"
                      >
                        <Shield className="w-4 h-4" />
                        <span>Boshqaruv paneli</span>
                      </button>
                    )}

                    <div className="border-t border-gold/20 mt-1 pt-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleSignOut}
                        className="w-full px-4 py-2.5 text-left text-sm text-burgundy hover:bg-parchment inline-flex items-center gap-2.5 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Chiqish</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="px-4 py-2.5 border-b border-gold/20">
                      <p className="text-xs font-medium text-burgundy">
                        Mehmon rejimi
                      </p>
                      {usage && (
                        <p className="text-xs text-ink-muted mt-1 tabular-nums">
                          Bugungi qolgan limit: {usage.remaining} / {usage.limit}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        openAuthModal("login");
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm font-medium text-forest hover:bg-parchment cursor-pointer"
                    >
                      Kirish
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        openAuthModal("register");
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm text-ink hover:bg-parchment cursor-pointer"
                    >
                      Ro‘yxatdan o‘tish
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        continueAsGuest();
                      }}
                      className="w-full px-4 py-2.5 text-left text-xs text-ink-muted hover:bg-parchment cursor-pointer"
                    >
                      Mehmon sifatida davom etish
                    </button>

                    <div className="border-t border-gold/20 mt-1 pt-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleLink("syntax")}
                        className="w-full px-4 py-2.5 text-left text-sm text-forest hover:bg-parchment inline-flex items-center gap-2 cursor-pointer"
                      >
                        <BookOpenText className="w-4 h-4" />
                        <span>Sintaktik tahlil</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleLink("journal")}
                        className="w-full px-4 py-2.5 text-left text-sm text-emerald hover:bg-parchment inline-flex items-center gap-2 cursor-pointer"
                      >
                        <GraduationCap className="w-4 h-4" />
                        <span>Filologiya jurnali</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleLink("knowledge")}
                        className="w-full px-4 py-2.5 text-left text-sm text-forest hover:bg-parchment inline-flex items-center gap-2 cursor-pointer"
                      >
                        <Library className="w-4 h-4" />
                        <span>Bilimlar bazasi</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          onOpenScholarModal();
                        }}
                        className="w-full px-4 py-2.5 text-left text-xs text-ink-muted hover:bg-parchment cursor-pointer"
                      >
                        Mahalliy tarix va profil
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-sm border border-gold/30 text-ink hover:bg-parchment transition-colors cursor-pointer"
            aria-label={mobileOpen ? "Menyuni yopish" : "Menyuni ochish"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-gold/25 bg-ivory-light px-4 py-4 shadow-sm animate-view-enter">
          <nav
            className="flex flex-col divide-y divide-gold/15"
            aria-label="Mobil navigatsiya"
          >
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLink(item.route, item.sectionId)}
                className={`py-3 text-left text-base font-medium transition-colors cursor-pointer ${
                  item.active ? "text-forest font-semibold" : "text-ink"
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleLink("syntax")}
              className={`py-3 text-left text-base font-medium transition-colors cursor-pointer ${
                route === "syntax" ? "text-forest font-semibold" : "text-ink"
              }`}
            >
              Sintaktik tahlil
            </button>
            <button
              type="button"
              onClick={() => handleLink("essay")}
              className={`py-3 text-left text-base font-medium transition-colors cursor-pointer ${
                route === "essay" ? "text-forest font-semibold" : "text-ink"
              }`}
            >
              Esse laboratoriyasi
            </button>
            <button
              type="button"
              onClick={() => handleLink("ustoz")}
              className={`py-3 text-left text-base font-medium transition-colors cursor-pointer ${
                route === "ustoz" ? "text-forest font-semibold" : "text-ink"
              }`}
            >
              Ustozdan so‘rang
            </button>
            <button
              type="button"
              onClick={() => handleLink("archive")}
              className={`py-3 text-left text-base font-medium transition-colors cursor-pointer ${
                route === "archive" ? "text-forest font-semibold" : "text-ink"
              }`}
            >
              Tarix va sevimlilar
            </button>
            <button
              type="button"
              onClick={() => handleLink("journal")}
              className={`py-3 text-left text-base font-medium transition-colors cursor-pointer ${
                route === "journal" ? "text-forest font-semibold" : "text-ink"
              }`}
            >
              Filologiya jurnali
            </button>
            <button
              type="button"
              onClick={() => handleLink("knowledge")}
              className={`py-3 text-left text-base font-medium transition-colors cursor-pointer ${
                route === "knowledge" ? "text-forest font-semibold" : "text-ink"
              }`}
            >
              Bilimlar bazasi
            </button>

            <div className="pt-4 space-y-2.5">
              {usage && (
                <p className="text-xs text-ink-muted tabular-nums">
                  {user ? "Shaxsiy limit" : "Mehmon limiti"}: bugun{" "}
                  <strong className="text-ink">
                    {usage.remaining} / {usage.limit}
                  </strong>{" "}
                  qolgan
                </p>
              )}

              {user ? (
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => handleLink("dashboard")}
                    className="w-full py-2.5 px-4 min-h-[44px] text-sm font-medium rounded-sm bg-forest text-ivory cursor-pointer"
                  >
                    Shaxsiy kabinet ({shortName})
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleLink("admin")}
                      className="w-full py-2.5 px-4 min-h-[44px] text-sm font-medium rounded-sm border border-burgundy/40 text-burgundy cursor-pointer"
                    >
                      Boshqaruv paneli
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full py-2 px-4 text-xs font-medium text-ink-muted hover:text-burgundy cursor-pointer"
                  >
                    Chiqish
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      openAuthModal("login");
                    }}
                    className="py-2.5 px-3 min-h-[44px] text-sm font-medium rounded-sm bg-forest text-ivory cursor-pointer"
                  >
                    Kirish
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      openAuthModal("register");
                    }}
                    className="py-2.5 px-3 min-h-[44px] text-sm font-medium rounded-sm border border-gold/40 bg-ivory text-ink cursor-pointer"
                  >
                    Ro‘yxatdan o‘tish
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      continueAsGuest();
                    }}
                    className="col-span-2 py-2 px-3 text-xs font-medium text-burgundy cursor-pointer"
                  >
                    Mehmon sifatida davom etish
                  </button>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
