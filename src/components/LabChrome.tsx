import { useState, type ReactNode } from "react";
import { ArrowLeft, Loader2, AlertCircle, MessageSquare, Send, GraduationCap, Bookmark } from "lucide-react";
import type { FollowUpMessage, LabId } from "../types/filolog";
import { LABS } from "../data/uzbekContent";
import { LAB_THEMES } from "../data/labThemes";
import { askFilologFollowUp } from "../services/filologApi";
import { useLabActions } from "../context/LabActionsContext";
import { useAuth } from "../context/AuthContext";
import { BrandMark, OrnamentalDivider } from "./Ornament";

interface LabShellProps {
  labId: LabId;
  onBack: () => void;
  onSwitchLab: (lab: LabId) => void;
  children: ReactNode;
}

export function LabShell({
  labId,
  onBack,
  onSwitchLab,
  children,
}: LabShellProps) {
  const current = LABS.find((l) => l.id === labId)!;
  const theme = LAB_THEMES[labId];
  const { openArchive, openUstoz, archiveCount } = useLabActions();
  const { usage, user, openAuthModal } = useAuth();

  return (
    <div className="paper-texture min-h-[calc(100vh-5rem)] pb-20 animate-view-enter">
      {/* Sub-navigation quick switch rail */}
      <div className="border-b border-gold/25 bg-parchment/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4 overflow-x-auto">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer pr-3 border-r border-gold/30 min-h-[38px]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Bosh sahifa</span>
            </button>
            <div className="flex items-center gap-1.5">
              {LABS.map((lab) => {
                const isActive = lab.id === labId;
                const labTheme = LAB_THEMES[lab.id];
                return (
                  <button
                    key={lab.id}
                    type="button"
                    onClick={() => onSwitchLab(lab.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 min-h-[36px] text-xs font-medium rounded-sm border transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? labTheme.activeTab
                        : "border-transparent text-ink-muted hover:text-ink hover:bg-ivory/80"
                    }`}
                  >
                    {!isActive && (
                      <span
                        className={`w-1.5 h-1.5 rotate-45 shrink-0 ${labTheme.indicator} opacity-80`}
                        aria-hidden="true"
                      />
                    )}
                    <span>{lab.shortTitle}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 pl-3 border-l border-gold/30">
            <button
              type="button"
              onClick={openUstoz}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-sm border border-gold/40 bg-ivory-light text-ink hover:bg-parchment transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <GraduationCap className="w-3.5 h-3.5 text-burgundy" />
              <span>Ustozdan so‘rang</span>
            </button>
            <button
              type="button"
              onClick={() => openArchive("tarix")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-sm border border-gold/40 bg-ivory-light text-ink hover:bg-parchment transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bookmark className="w-3.5 h-3.5 text-gold-deep" />
              <span className="tabular-nums">Arxiv ({archiveCount})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Distinct Laboratory Accent Line */}
      <div className={`h-[3px] w-full ${theme.topBar}`} aria-hidden="true" />

      {/* Editorial Lab Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8">
        <p className="mb-4 text-[11px] text-ink-muted">
          Shaxsiy yoki maxfiy ma’lumot kiritmang: matnlar Google Gemini xizmatiga yuboriladi va uni yaxshilashda ishlatilishi mumkin.
        </p>
        {usage?.announcement && (
          <div className="mb-5 px-4 py-2.5 rounded-sm bg-parchment border border-gold/35 text-xs text-ink">
            {usage.announcement}
          </div>
        )}
        <div
          className={`flex flex-col md:flex-row md:items-end justify-between gap-4 border-b pb-6 ${theme.divider}`}
        >
          <div className="max-w-3xl">
            <p className={`inline-flex items-center gap-2 text-xs font-semibold tracking-wide mb-2 ${theme.kicker}`}>
              <span className={`w-2 h-2 rotate-45 shrink-0 ${theme.indicator}`} aria-hidden="true" />
              <span>
                {current.number}. {current.category}
              </span>
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-ink leading-tight">
              {current.title}
            </h1>
            <p className="text-sm sm:text-base text-ink-muted mt-2.5 leading-relaxed">
              {current.description}
            </p>
          </div>

          {usage && (
            <div className="shrink-0 text-left md:text-right text-xs text-ink-muted space-y-1">
              <p className="tabular-nums">
                Bugungi qolgan AI so‘rov:{" "}
                <strong
                  className={
                    usage.remaining === 0 ? "text-burgundy" : "text-forest"
                  }
                >
                  {usage.remaining} / {usage.limit}
                </strong>
              </p>
              <p className="text-[11px] text-ink-soft">
                {usage.role === "admin"
                  ? "Administrator rejimi"
                  : user
                  ? "Ro‘yxatdan o‘tgan foydalanuvchi"
                  : "Mehmon rejimi"}
                {!user && (
                  <>
                    {" · "}
                    <button
                      type="button"
                      onClick={() => openAuthModal("register")}
                      className="text-burgundy underline hover:text-forest cursor-pointer"
                    >
                      Ko‘proq limit
                    </button>
                  </>
                )}
              </p>
            </div>
          )}
        </div>

        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}

export function LabError({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 p-4 rounded-sm bg-burgundy/8 border border-burgundy/30 text-burgundy-deep"
    >
      <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-burgundy" />
      <div className="text-sm leading-relaxed">
        <p className="font-semibold text-burgundy">Xatolik yuz berdi</p>
        <p className="mt-0.5 text-ink">{message}</p>
      </div>
    </div>
  );
}

export function LabLoading({ message = "Tahlil qilinmoqda..." }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center bg-ivory-light border border-gold/25 rounded-sm">
      <Loader2 className="w-7 h-7 text-gold-deep animate-spin mb-4" />
      <p className="font-serif text-xl text-ink font-medium">{message}</p>
      <p className="text-xs text-ink-muted mt-1.5">
        Iltimos, kuting. Filologik tahlil tayyorlanmoqda.
      </p>
    </div>
  );
}

export function LabEmpty({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center bg-ivory-light/70 border border-dashed border-gold/40 rounded-sm">
      <BrandMark className="w-10 h-10 mb-4 opacity-75" />
      <h3 className="font-serif text-2xl font-medium text-ink">{title}</h3>
      <p className="text-sm text-ink-muted mt-2 max-w-md leading-relaxed">
        {description}
      </p>
      <OrnamentalDivider className="w-40 mt-6" />
    </div>
  );
}

export function SessionFollowUp({
  labId,
  contextSummary,
  messages,
  onUpdateMessages,
  placeholder = "Tahlil yuzasidan qo‘shimcha savol bering...",
  scopeLabel,
  quickPrompts,
}: {
  labId: LabId;
  contextSummary: string;
  messages: FollowUpMessage[];
  onUpdateMessages: (msgs: FollowUpMessage[]) => void;
  placeholder?: string;
  scopeLabel?: string;
  quickPrompts?: string[];
}) {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const sendQuestion = async (rawQuestion: string) => {
    const cleaned = rawQuestion.trim();
    if (!cleaned || loading) return;
    setError(null);
    const nextWithUser: FollowUpMessage[] = [
      ...messages,
      { role: "user", text: cleaned, timestamp: new Date().toISOString() },
    ];
    onUpdateMessages(nextWithUser);
    setQuestion("");
    setLoading(true);
    try {
      const answer = await askFilologFollowUp({
        lab: labId,
        context: contextSummary,
        question: cleaned,
        history: messages,
      });
      onUpdateMessages([
        ...nextWithUser,
        { role: "assistant", text: answer, timestamp: new Date().toISOString() },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Savolga javob olishda xatolik yuz berdi."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(question);
  };

  const handleCopyMessage = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx((prev) => (prev === idx ? null : prev)), 1800);
  };

  const theme = LAB_THEMES[labId];
  return (
    <section className="p-5 sm:p-6 bg-parchment/40 border border-gold/30 rounded-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gold/20 pb-3">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-2">
            <MessageSquare className={`w-4 h-4 shrink-0 ${theme.textAccent}`} />
            <h3 className="font-serif text-xl sm:text-2xl font-semibold text-ink">
              Joriy sessiya muhokamasi
            </h3>
          </div>
          <p className="text-xs text-ink-muted">
            {scopeLabel
              ? `Kontekst faol: «${scopeLabel}» bo‘yicha savol bering — oldingi tahlil saqlanadi.`
              : "AI joriy tahlil kontekstini saqlagan holda qo‘shimcha misol va izoh beradi."}
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              onUpdateMessages([]);
              setError(null);
            }}
            className="text-xs font-medium text-burgundy hover:underline cursor-pointer whitespace-nowrap"
          >
            Muhokamani tozalash
          </button>
        )}
      </div>

      {quickPrompts && quickPrompts.length > 0 && messages.length === 0 && (
        <div className="flex flex-wrap gap-2">
          {quickPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={loading}
              onClick={() => void sendQuestion(prompt)}
              className="px-3 py-1.5 text-left text-xs rounded-sm border border-gold/35 bg-ivory-light text-ink hover:bg-parchment hover:border-gold transition-colors cursor-pointer disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {messages.length > 0 && (
        <div className="space-y-3">
          {messages.map((msg, idx) => (
            <div
              key={`${msg.timestamp}-${idx}`}
              className={`p-4 rounded-sm border text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-parchment/80 border-gold/35 text-ink ml-3 sm:ml-10"
                  : "bg-ivory-light border-gold/25 text-ink mr-1 sm:mr-6"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <p className={`text-xs font-medium ${theme.kicker}`}>
                  {msg.role === "user" ? "Sizning savolingiz" : "Filolog AI izohi"}
                </p>
                {msg.role === "assistant" && (
                  <button
                    type="button"
                    onClick={() => void handleCopyMessage(msg.text, idx)}
                    className="text-[11px] font-medium text-ink-soft hover:text-ink transition-colors cursor-pointer"
                  >
                    {copiedIdx === idx ? "Nusxalandi" : "Nusxalash"}
                  </button>
                )}
              </div>
              <div className="whitespace-pre-line break-words">{msg.text}</div>
            </div>
          ))}
        </div>
      )}

      {loading && (
        <div className="flex items-center gap-2 text-xs text-ink-muted py-1">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-gold-deep" />
          <span>Kontekst asosida javob tayyorlanmoqda...</span>
        </div>
      )}

      {error && (
        <div>
          <LabError message={error} />
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={placeholder}
          disabled={loading}
          className={`flex-1 px-4 py-2.5 min-h-[44px] text-sm bg-ivory-light border border-gold/35 rounded-sm text-ink placeholder:text-ink-soft focus:outline-none disabled:opacity-60 ${theme.focusBorder}`}
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-medium rounded-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 ${theme.button}`}
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          <span>Yuborish</span>
        </button>
      </form>
    </section>
  );
}
