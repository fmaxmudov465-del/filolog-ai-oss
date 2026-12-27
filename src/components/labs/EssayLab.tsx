import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Edit3,
  FilePlus2,
  GraduationCap,
  Info,
  RotateCcw,
  Save,
  Sparkles,
  AlertTriangle,
} from "lucide-react";
import type {
  EssayCertificateResult,
  EssayCheckResult,
  EssayCreateResult,
  EssayMentorResult,
  EssayMentorStep,
  EssayMode,
  PdfDocumentPayload,
  SavedAnalysisRecord,
} from "../../types/filolog";
import { downloadTextFile, runEssayLab } from "../../services/filologApi";
import { createSavedDocumentCloud } from "../../services/firestoreService";
import { useAuth } from "../../context/AuthContext";
import {
  CopyButton,
  FavoriteButton,
  OrnamentalDivider,
  PdfExportButton,
} from "../Ornament";
import { LabError, LabLoading } from "../LabChrome";

const ESSAY_TABS: {
  id: EssayMode;
  label: string;
  shortLabel: string;
  icon: typeof FilePlus2;
  subtitle: string;
}[] = [
  {
    id: "create",
    label: "Esse yaratish",
    shortLabel: "Yaratish",
    icon: FilePlus2,
    subtitle: "Mavzu, tur, hajm va daraja asosida namuna esse va reja",
  },
  {
    id: "check",
    label: "Esse tekshirish",
    shortLabel: "Tekshirish",
    icon: ClipboardCheck,
    subtitle: "Imlo, punktuatsiya, grammatika, uslub va mantiqiy tahlil",
  },
  {
    id: "mentor",
    label: "Ustoz rejimi",
    shortLabel: "Ustoz",
    icon: GraduationCap,
    subtitle: "Tayyor esse bermasdan, 6 bosqichda yozishni o‘rgatadi",
  },
  {
    id: "certificate",
    label: "Milliy sertifikat",
    shortLabel: "Sertifikat",
    icon: Award,
    subtitle: "Baholash mezonlari bo‘yicha taxminiy o‘quv tahlili",
  },
];

const ESSAY_TYPES = [
  { id: "muhokama", label: "Muhokama essesi" },
  { id: "tahliliy", label: "Tahliliy esse" },
  { id: "argumentativ", label: "Argumentativ esse" },
  { id: "adabiy", label: "Adabiy esse" },
  { id: "qiyosiy", label: "Qiyosiy esse" },
  { id: "ijodiy", label: "Ijodiy esse" },
];

const LENGTH_OPTIONS = [
  { id: "qisqa", label: "Qisqa (200–250 so‘z)" },
  { id: "orta", label: "O‘rtacha (300–400 so‘z)" },
  { id: "keng", label: "Keng (500–650 so‘z)" },
];

const LEVEL_OPTIONS = [
  { id: "boshlangich", label: "Boshlang‘ich (maktab)" },
  { id: "orta", label: "O‘rta (litsey / abituriyent)" },
  { id: "akademik", label: "Akademik (oliy ta’lim)" },
];

const MENTOR_STEPS: { id: EssayMentorStep; number: string; label: string }[] = [
  { id: "topic_analysis", number: "1", label: "Mavzuni tahlil qilish" },
  { id: "thesis", number: "2", label: "Tezis yaratish" },
  { id: "arguments", number: "3", label: "Dalillar topish" },
  { id: "paragraphs", number: "4", label: "Abzats shakllantirish" },
  { id: "draft_review", number: "5", label: "Matnni tahlil qilish" },
  { id: "final_summary", number: "6", label: "Umumiy xulosa" },
];

const SAMPLE_TOPIC =
  "Raqamli texnologiyalar davrida kitobxonlik madaniyatini asrash nega muhim?";

const SAMPLE_ESSAY_TEXT = `Hozirgi zamonda odamlar juda ko'p telefon va internet ishlatadi. Shu sababli kitob oqish kamayib bormoqda deb aytishadi. Bu muammo yoshlar tafakkuriga ta'sir qilishi mumkin.

Birinchidan, kitob o'qish insonni chuqur fikrlashga o'rgatadi. Qisqa xabarlar va videolar ko'pincha tez qabul qilinadi, lekin uzoq mulohaza talab qilmaydi. Badiiy yoki ilmiy asar esa so'z boyligini oshiradi va diqqatni jamlash qobiliyatini rivojlantiradi.

Ikkinchidan, oilada va maktabda kitobxonlik muhiti bo'lsa, bolalar ham kitobga qiziqadi. Masalan, kechqurun birga kitob muhokama qilish yaxshi natija beradi. Ammo hamma vaqt texnikadan voz kechish shart emas, elektron kitoblar ham foydali bo'lishi mumkin.

Xulosa qilib aytganda, texnologiya va kitobxonlik bir-biriga zid emas. Muhimi, biz undan to'g'ri foydalanishimiz va kitob o'qishga doim vaqt ajratishimiz kerak.`;

interface EssayLabProps {
  onBack: () => void;
  onSaveRecord: (
    entry: Omit<SavedAnalysisRecord, "id" | "timestamp" | "isFavorite">
  ) => SavedAnalysisRecord;
  onToggleFavoriteRecord: (id: string) => void;
  favoriteIds: Set<string>;
  onExportPdf: (payload: PdfDocumentPayload) => void;
  onOpenArchive: () => void;
  onNotify: (type: "success" | "error" | "info", text: string) => void;
}

function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

function statusBadgeStyle(status: string): { label: string; cls: string } {
  const norm = status.toLowerCase();
  if (norm.includes("yaxshi") && !norm.includes("kerak")) {
    return {
      label: "Yaxshi",
      cls: "bg-forest/12 text-forest border-forest/30",
    };
  }
  if (norm.includes("jiddiy")) {
    return {
      label: "Jiddiy e’tibor",
      cls: "bg-burgundy/12 text-burgundy border-burgundy/35",
    };
  }
  return {
    label: "Yaxshilash kerak",
    cls: "bg-gold/18 text-ink border-gold/45",
  };
}

function severityStyle(severity: string): string {
  const norm = severity.toLowerCase();
  if (norm.includes("yuqori")) return "bg-burgundy/12 text-burgundy border-burgundy/35";
  if (norm.includes("past")) return "bg-forest/10 text-forest border-forest/25";
  return "bg-gold/18 text-ink border-gold/40";
}

export function EssayLab({
  onBack,
  onSaveRecord,
  onToggleFavoriteRecord,
  favoriteIds,
  onExportPdf,
  onOpenArchive,
  onNotify,
}: EssayLabProps) {
  const { user, usage, openAuthModal } = useAuth();
  const [activeTab, setActiveTab] = useState<EssayMode>("create");

  // Shared draft state so user can seamlessly move between Create -> Edit -> Check -> Certificate
  const [topic, setTopic] = useState("");
  const [draftText, setDraftText] = useState("");
  const [editingDraft, setEditingDraft] = useState(false);

  // Create settings
  const [essayType, setEssayType] = useState("muhokama");
  const [length, setLength] = useState("orta");
  const [level, setLevel] = useState("orta");
  const [notes, setNotes] = useState("");

  // Mentor settings
  const [mentorStep, setMentorStep] = useState<EssayMentorStep>("topic_analysis");
  const [studentAnswer, setStudentAnswer] = useState("");

  // Results per tab
  const [createResult, setCreateResult] = useState<EssayCreateResult | null>(null);
  const [checkResult, setCheckResult] = useState<EssayCheckResult | null>(null);
  const [mentorResult, setMentorResult] = useState<EssayMentorResult | null>(null);
  const [certResult, setCertResult] = useState<EssayCertificateResult | null>(null);

  const [savedRecordIds, setSavedRecordIds] = useState<Partial<Record<EssayMode, string>>>({});
  const savedRecordId = savedRecordIds[activeTab] ?? null;
  const [savingDoc, setSavingDoc] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wordCount = useMemo(() => countWords(draftText), [draftText]);
  const currentTabMeta = ESSAY_TABS.find((t) => t.id === activeTab)!;

  const buildPdfPayload = (): PdfDocumentPayload | null => {
    const now = new Date().toISOString();
    if (activeTab === "create" && createResult) {
      return {
        title: createResult.title,
        subtitle: `${createResult.essayTypeLabel} · Esse yaratish`,
        labLabel: "Esse laboratoriyasi",
        timestamp: now,
        originalText: topic.trim() || undefined,
        sections: [
          { heading: "Esse rejasi", items: createResult.outline },
          { heading: "To‘liq esse matni", body: draftText.trim() || createResult.fullEssay },
          { heading: "Asosiy mantiqiy dalillar", items: createResult.arguments, accent: "fact" },
          { heading: "Hayotiy misollar", items: createResult.realWorldExamples },
          { heading: "Uslubiy izohlar", items: createResult.styleNotes },
          {
            heading: "Dalillarning aniqligi haqida eslatma",
            body: createResult.factualityNotice,
            accent: "uncertain",
          },
        ],
      };
    }
    if (activeTab === "check" && checkResult) {
      return {
        title: topic.trim() ? `Esse tekshiruvi: ${topic.trim()}` : "Esse tekshiruvi hisoboti",
        subtitle: "8 mezon bo‘yicha filologik tahlil",
        labLabel: "Esse laboratoriyasi",
        timestamp: now,
        originalText: draftText.trim() || undefined,
        sections: [
          { heading: "Umumiy xulosa", body: checkResult.overallSummary },
          {
            heading: "Mezonlar bo‘yicha natija",
            items: checkResult.rubricChecks.map((r) => `${r.criterion}: ${r.note}`),
          },
          ...(checkResult.issues.length
            ? [
                {
                  heading: "Aniqlangan xatolar va tavsiyalar",
                  items: checkResult.issues.map(
                    (i) => `[${i.category}] ${i.original} → ${i.suggestion} (${i.explanation})`
                  ),
                  accent: "fact" as const,
                },
              ]
            : []),
          { heading: "Mantiqiy izchillik", body: checkResult.logicAndCoherenceNote },
          { heading: "Kirish va xulosa uyg‘unligi", body: checkResult.introConclusionAlignment },
          { heading: "Tuzatilgan matn", body: checkResult.correctedText },
        ],
      };
    }
    if (activeTab === "mentor" && mentorResult) {
      return {
        title: `Ustoz rejimi: ${mentorResult.stepTitle}`,
        subtitle: topic.trim() || "Bosqichma-bosqich esse yo‘riqnomasi",
        labLabel: "Esse laboratoriyasi — Ustoz rejimi",
        timestamp: now,
        originalText: studentAnswer.trim() || draftText.trim() || undefined,
        sections: [
          { heading: "Ustoz izohi", body: mentorResult.guidingExplanation },
          ...(mentorResult.feedbackOnStudentWork
            ? [
                {
                  heading: "Sizning ishingizga tahlil",
                  body: mentorResult.feedbackOnStudentWork,
                  accent: "interpretation" as const,
                },
              ]
            : []),
          { heading: "O‘ylab ko‘rish uchun savollar", items: mentorResult.probingQuestions },
          { heading: "Amaliy tavsiyalar", items: mentorResult.actionableTips },
          { heading: "Namuna qolip (tayyor esse emas)", body: mentorResult.sampleFrame },
          { heading: "Tekshiruv ro‘yxati", items: mentorResult.checklist },
        ],
      };
    }
    if (activeTab === "certificate" && certResult) {
      return {
        title: topic.trim()
          ? `Milliy sertifikat tahlili: ${topic.trim()}`
          : "Milliy sertifikat mezonlari bo‘yicha tahlil",
        subtitle: certResult.estimatedScore,
        labLabel: "Esse laboratoriyasi — Taxminiy baholash",
        timestamp: now,
        originalText: draftText.trim() || undefined,
        sections: [
          { heading: "Taxminiy ball va izohi", body: `${certResult.estimatedScore}\n${certResult.scoreExplanation}` },
          {
            heading: "Mezonlar kesimida natija",
            items: certResult.criteria.map(
              (c) => `${c.name} (${c.scoreLabel}): Kuchli — ${c.strengths}; Takomillashtirish — ${c.weaknesses}`
            ),
          },
          { heading: "Aniqlangan kamchiliklar", items: certResult.keyDeficiencies },
          { heading: "Yaxshilash rejasi", items: certResult.improvementPlan },
          {
            heading: "Muhim eslatma",
            body: certResult.officialDisclaimer,
            accent: "uncertain",
          },
        ],
      };
    }
    return null;
  };

  const handleSaveDraftToCabinet = async () => {
    const content = draftText.trim() || createResult?.fullEssay?.trim() || "";
    if (!content) {
      onNotify("error", "Saqlash uchun avval esse matnini kiriting yoki yarating.");
      return;
    }
    if (!user) {
      onNotify("info", "Qoralamalarni bulutda saqlash uchun tizimga kiring.");
      openAuthModal("login");
      return;
    }
    if (!user.emailVerified) {
      onNotify("error", "Bulutda saqlash uchun avval elektron pochtangizni tasdiqlang.");
      return;
    }
    setSavingDoc(true);
    try {
      await createSavedDocumentCloud(user.uid, {
        title: (topic.trim() || createResult?.title || "Saqlangan esse qoralamasi").slice(0, 180),
        category: "essay",
        body: content.slice(0, 30000),
        tags: ["esse", activeTab],
      });
      onNotify("success", "Esse qoralamasi shaxsiy kabinetga saqlandi.");
    } catch {
      onNotify("error", "Qoralamani kabinetga saqlab bo‘lmadi. Qayta urinib ko‘ring.");
    } finally {
      setSavingDoc(false);
    }
  };

  const handleGenerate = async () => {
    const cleanedTopic = topic.trim();
    if (!cleanedTopic) {
      setError("Iltimos, esse mavzusini kiriting.");
      onNotify("error", "Iltimos, esse mavzusini kiriting.");
      return;
    }
    setError(null);
    setLoading(true);
    onNotify("info", "Mavzu asosida namuna esse va reja tayyorlanmoqda...");
    try {
      const data = await runEssayLab<EssayCreateResult>({
        mode: "create",
        topic: cleanedTopic,
        essayType: ESSAY_TYPES.find((t) => t.id === essayType)?.label || essayType,
        length,
        level,
        notes: notes.trim(),
      });
      setCreateResult(data);
      setDraftText(data.fullEssay);
      setEditingDraft(false);

      const saved = onSaveRecord({
        lab: "essay",
        labLabel: "Esse laboratoriyasi",
        mode: "Esse yaratish",
        title: data.title,
        inputPreview: cleanedTopic.slice(0, 140),
        inputText: cleanedTopic,
        copyText: `${data.title}\n\n${data.fullEssay}`,
        pdfPayload: {
          title: data.title,
          subtitle: `${data.essayTypeLabel} · Esse yaratish`,
          labLabel: "Esse laboratoriyasi",
          timestamp: new Date().toISOString(),
          originalText: cleanedTopic,
          sections: [
            { heading: "Esse rejasi", items: data.outline },
            { heading: "To‘liq esse matni", body: data.fullEssay },
            { heading: "Mantiqiy dalillar", items: data.arguments, accent: "fact" },
            { heading: "Hayotiy misollar", items: data.realWorldExamples },
            { heading: "Eslatma", body: data.factualityNotice, accent: "uncertain" },
          ],
        },
      });
      setSavedRecordIds((prev) => ({ ...prev, create: saved.id }));
      onNotify("success", "Esse yaratildi va tahlil tarixiga saqlandi.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Esse yaratishda xatolik yuz berdi.";
      setError(msg);
      onNotify("error", msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCheck = async () => {
    const cleaned = draftText.trim();
    if (cleaned.length < 30) {
      const msg = "Tekshirish uchun kamida 30 belgidan iborat esse matnini kiriting.";
      setError(msg);
      onNotify("error", msg);
      return;
    }
    setError(null);
    setLoading(true);
    onNotify("info", "Esse 8 ta akademik mezon bo‘yicha tekshirilmoqda...");
    try {
      const data = await runEssayLab<EssayCheckResult>({
        mode: "check",
        topic: topic.trim(),
        essayText: cleaned,
      });
      setCheckResult(data);
      const saved = onSaveRecord({
        lab: "essay",
        labLabel: "Esse laboratoriyasi",
        mode: "Esse tekshirish",
        title: topic.trim() ? `Tekshiruv: ${topic.trim().slice(0, 80)}` : "Esse tekshiruvi",
        inputPreview: cleaned.slice(0, 140),
        inputText: cleaned,
        copyText: `${data.overallSummary}\n\nTuzatilgan matn:\n${data.correctedText}`,
        pdfPayload: {
          title: topic.trim() ? `Esse tekshiruvi: ${topic.trim()}` : "Esse tekshiruvi",
          subtitle: "8 mezon bo‘yicha tahlil",
          labLabel: "Esse laboratoriyasi",
          timestamp: new Date().toISOString(),
          originalText: cleaned,
          sections: [
            { heading: "Umumiy xulosa", body: data.overallSummary },
            ...(data.issues.length
              ? [
                  {
                    heading: "Aniqlangan xatolar",
                    items: data.issues.map(
                      (i) => `[${i.category}] ${i.original} → ${i.suggestion} (${i.explanation})`
                    ),
                    accent: "fact" as const,
                  },
                ]
              : []),
            { heading: "Tuzatilgan matn", body: data.correctedText },
          ],
        },
      });
      setSavedRecordIds((prev) => ({ ...prev, check: saved.id }));
      onNotify("success", "Esse tekshiruvi yakunlandi va saqlandi.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Esse tekshirishda xatolik yuz berdi.";
      setError(msg);
      onNotify("error", msg);
    } finally {
      setLoading(false);
    }
  };

  const handleMentor = async () => {
    if (!topic.trim() && !draftText.trim() && !studentAnswer.trim()) {
      const msg = "Iltimos, mavzu, fikringiz yoki qoralama matningizni kiriting.";
      setError(msg);
      onNotify("error", msg);
      return;
    }
    setError(null);
    setLoading(true);
    onNotify("info", "Ustoz bosqich bo‘yicha yo‘naltiruvchi tahlil tayyorlamoqda...");
    try {
      const data = await runEssayLab<EssayMentorResult>({
        mode: "mentor",
        step: mentorStep,
        topic: topic.trim(),
        studentAnswer: studentAnswer.trim(),
        essayText: draftText.trim(),
      });
      setMentorResult(data);
      const saved = onSaveRecord({
        lab: "essay",
        labLabel: "Esse laboratoriyasi",
        mode: `Ustoz: ${data.stepTitle}`,
        title: `Ustoz rejimi — ${data.stepTitle}`,
        inputPreview: (studentAnswer.trim() || topic.trim() || draftText.trim()).slice(0, 140),
        inputText: studentAnswer.trim() || draftText.trim() || topic.trim(),
        copyText: `${data.stepTitle}\n\n${data.guidingExplanation}\n\nSavollar:\n${data.probingQuestions
          .map((q) => `- ${q}`)
          .join("\n")}`,
        pdfPayload: {
          title: `Ustoz rejimi: ${data.stepTitle}`,
          subtitle: topic.trim() || "Bosqichma-bosqich yo‘riqnoma",
          labLabel: "Esse laboratoriyasi — Ustoz rejimi",
          timestamp: new Date().toISOString(),
          ...(studentAnswer.trim() || draftText.trim()
            ? { originalText: studentAnswer.trim() || draftText.trim() }
            : {}),
          sections: [
            { heading: "Ustoz izohi", body: data.guidingExplanation },
            { heading: "Yo‘naltiruvchi savollar", items: data.probingQuestions ?? [] },
            { heading: "Amaliy tavsiyalar", items: data.actionableTips ?? [] },
            { heading: "Namuna qolip", body: data.sampleFrame },
          ],
        },
      });
      setSavedRecordIds((prev) => ({ ...prev, mentor: saved.id }));
      onNotify("success", "Ustoz ko‘rsatmalari tayyorlandi.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Ustoz rejimida xatolik yuz berdi.";
      setError(msg);
      onNotify("error", msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCertificate = async () => {
    const cleaned = draftText.trim();
    if (cleaned.length < 30) {
      const msg = "Baholash uchun kamida 30 belgidan iborat esse matnini kiriting.";
      setError(msg);
      onNotify("error", msg);
      return;
    }
    setError(null);
    setLoading(true);
    onNotify("info", "Milliy sertifikat mezonlari bo‘yicha taxminiy tahlil qilinmoqda...");
    try {
      const data = await runEssayLab<EssayCertificateResult>({
        mode: "certificate",
        topic: topic.trim(),
        essayText: cleaned,
      });
      setCertResult(data);
      const saved = onSaveRecord({
        lab: "essay",
        labLabel: "Esse laboratoriyasi",
        mode: "Milliy sertifikat",
        title: `Taxminiy baho (${data.estimatedPercent}%)${topic.trim() ? ` — ${topic.trim().slice(0, 60)}` : ""}`,
        inputPreview: cleaned.slice(0, 140),
        inputText: cleaned,
        copyText: `${data.estimatedScore}\n\n${data.scoreExplanation}\n\n${data.officialDisclaimer}`,
        pdfPayload: {
          title: "Milliy sertifikat mezonlari bo‘yicha tahlil",
          subtitle: data.estimatedScore,
          labLabel: "Esse laboratoriyasi",
          timestamp: new Date().toISOString(),
          originalText: cleaned,
          sections: [
            { heading: "Taxminiy ball", body: `${data.estimatedScore}\n${data.scoreExplanation}` },
            { heading: "Kamchiliklar", items: data.keyDeficiencies },
            { heading: "Yaxshilash tavsiyalari", items: data.improvementPlan },
            { heading: "Muhim eslatma", body: data.officialDisclaimer, accent: "uncertain" },
          ],
        },
      });
      setSavedRecordIds((prev) => ({ ...prev, certificate: saved.id }));
      onNotify("success", "Taxminiy baholash yakunlandi va saqlandi.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Baholashda xatolik yuz berdi.";
      setError(msg);
      onNotify("error", msg);
    } finally {
      setLoading(false);
    }
  };

  const activePdf = buildPdfPayload();

  return (
    <div className="paper-texture min-h-[calc(100vh-5rem)] pb-20 animate-view-enter">
      {/* Sub-navigation bar */}
      <div className="border-b border-gold/25 bg-parchment/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4 overflow-x-auto">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-forest transition-colors whitespace-nowrap cursor-pointer pr-3 border-r border-gold/30 min-h-[38px]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Bosh sahifa</span>
            </button>
            <span className="text-xs font-semibold text-forest whitespace-nowrap">
              Esse laboratoriyasi
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {usage && (
              <span className="text-xs text-ink-muted tabular-nums pr-2 border-r border-gold/30 whitespace-nowrap">
                {user ? "Kunlik limit:" : "Mehmon limiti:"}{" "}
                <strong className="text-ink">
                  {usage.remaining}/{usage.limit}
                </strong>
              </span>
            )}
            <button
              type="button"
              onClick={onOpenArchive}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-sm border border-gold/40 bg-ivory-light text-ink hover:bg-parchment transition-colors whitespace-nowrap cursor-pointer"
            >
              <Bookmark className="w-3.5 h-3.5 text-gold-deep" />
              <span>Arxiv</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-8">
        {/* Header */}
        <header className="max-w-3xl">
          <p className="text-xs font-medium text-burgundy tracking-wide mb-2">
            Akademik yozuv va tahlil moduli · O‘zbek lotin yozuvi
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-ink">
            Esse laboratoriyasi
          </h1>
          <p className="mt-3 text-sm sm:text-base text-ink-muted leading-relaxed">
            Esse tuzish, 8 ta mezon asosida xatolarni tekshirish, Ustoz bilan
            bosqichma-bosqich mashq qilish hamda Milliy sertifikatga tayyorgarlik
            bo‘yicha taxminiy tahlil olish uchun yagona ilmiy maydon.
          </p>
        </header>

        {/* 4 Mode Tabs */}
        <div
          className="grid grid-cols-2 lg:grid-cols-4 gap-3"
          role="tablist"
          aria-label="Esse laboratoriyasi bo‘limlari"
        >
          {ESSAY_TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(t.id);
                  setError(null);
                }}
                className={`p-4 text-left rounded-sm border transition-all cursor-pointer ${
                  active
                    ? "bg-forest text-ivory border-forest shadow-sm"
                    : "bg-ivory-light text-ink border-gold/30 hover:border-gold hover:bg-parchment/50"
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${active ? "text-gold-light" : "text-burgundy"}`}
                    strokeWidth={1.7}
                  />
                  <span className="font-serif text-lg font-semibold leading-tight">
                    <span className="hidden sm:inline">{t.label}</span>
                    <span className="sm:hidden">{t.shortLabel}</span>
                  </span>
                </div>
                <p
                  className={`text-[11px] leading-snug ${
                    active ? "text-ivory/80" : "text-ink-soft"
                  }`}
                >
                  {t.subtitle}
                </p>
              </button>
            );
          })}
        </div>

        {/* Utility Row: Topic & quick sample */}
        <div className="bg-ivory-light border border-gold/30 rounded-sm p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="essay-topic"
              className="font-serif text-xl font-medium text-ink"
            >
              Esse mavzusi
            </label>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => {
                  setTopic(SAMPLE_TOPIC);
                  if (activeTab === "check" || activeTab === "certificate") {
                    setDraftText(SAMPLE_ESSAY_TEXT);
                  }
                }}
                className="font-medium text-forest hover:text-burgundy underline-offset-4 hover:underline cursor-pointer"
              >
                Namuna mavzu/matn
              </button>
              {(topic || draftText || studentAnswer) && (
                <button
                  type="button"
                  onClick={() => {
                    setTopic("");
                    setDraftText("");
                    setStudentAnswer("");
                    setNotes("");
                    setError(null);
                  }}
                  className="inline-flex items-center gap-1 text-ink-soft hover:text-burgundy cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Tozalash</span>
                </button>
              )}
            </div>
          </div>

          <input
            id="essay-topic"
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Masalan: Raqamli texnologiyalar davrida kitobxonlik madaniyatini asrash nega muhim?"
            className="w-full px-4 py-2.5 text-sm bg-ivory border border-gold/35 rounded-sm text-ink placeholder:text-ink-soft focus:border-forest focus:outline-none"
          />

          {/* CREATE TAB CONTROLS */}
          {activeTab === "create" && (
            <div className="space-y-4 pt-2 border-t border-gold/20">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="essay-type"
                    className="block text-xs font-medium text-burgundy mb-1.5"
                  >
                    Esse turi
                  </label>
                  <select
                    id="essay-type"
                    value={essayType}
                    onChange={(e) => setEssayType(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-ivory border border-gold/35 rounded-sm text-ink focus:border-forest focus:outline-none"
                  >
                    {ESSAY_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="essay-length"
                    className="block text-xs font-medium text-burgundy mb-1.5"
                  >
                    Hajmi
                  </label>
                  <select
                    id="essay-length"
                    value={length}
                    onChange={(e) => setLength(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-ivory border border-gold/35 rounded-sm text-ink focus:border-forest focus:outline-none"
                  >
                    {LENGTH_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="essay-level"
                    className="block text-xs font-medium text-burgundy mb-1.5"
                  >
                    Murakkablik darajasi
                  </label>
                  <select
                    id="essay-level"
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-ivory border border-gold/35 rounded-sm text-ink focus:border-forest focus:outline-none"
                  >
                    {LEVEL_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="essay-notes"
                  className="block text-xs font-medium text-burgundy mb-1.5"
                >
                  Qo‘shimcha fikr yoki talab (ixtiyoriy)
                </label>
                <input
                  id="essay-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Masalan: ko‘proq ta’lim va oila tarbiyasiga urg‘u bering"
                  className="w-full px-4 py-2 text-sm bg-ivory border border-gold/35 rounded-sm text-ink placeholder:text-ink-soft focus:border-forest focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-ink-soft">
                  Uydirma manba va soxta statistikadan holi tuzilgan namuna esse.
                </span>
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-6 py-2.5 min-h-[44px] text-sm font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{loading ? "Yaratilmoqda..." : "Esse yaratish"}</span>
                </button>
              </div>
            </div>
          )}

          {/* CHECK & CERTIFICATE CONTROLS */}
          {(activeTab === "check" || activeTab === "certificate") && (
            <div className="space-y-4 pt-2 border-t border-gold/20">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="essay-draft-input"
                  className="text-xs font-medium text-burgundy"
                >
                  Esse matningizni kiriting yoki shu yerga joylang
                </label>
                <span className="text-xs text-ink-soft tabular-nums">
                  {wordCount} so‘z · {draftText.length} belgi
                </span>
              </div>
              <textarea
                id="essay-draft-input"
                rows={9}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder="Esse matningizni kiriting (kirish, asosiy qism va xulosa bilan)..."
                className="w-full px-4 py-3 text-sm bg-ivory border border-gold/35 rounded-sm text-ink leading-relaxed placeholder:text-ink-soft focus:border-forest focus:outline-none resize-y"
              />
              {activeTab === "certificate" && (
                <p className="text-xs text-ink-muted bg-parchment/60 border border-gold/30 rounded-sm px-3.5 py-2.5 flex items-start gap-2">
                  <Info className="w-4 h-4 text-gold-deep shrink-0 mt-0.5" />
                  <span>
                    Ushbu tahlil sun’iy intellekt tomonidan tuziladigan{" "}
                    <strong>taxminiy o‘quv bahosi</strong>dir va rasmiy Milliy
                    sertifikat natijasi hisoblanmaydi.
                  </span>
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleSaveDraftToCabinet}
                  disabled={savingDoc || !draftText.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] text-xs font-medium rounded-sm border border-gold/45 bg-ivory text-ink hover:bg-parchment disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5 text-forest" />
                  <span>{savingDoc ? "Saqlanmoqda..." : "Qoralamani kabinetga saqlash"}</span>
                </button>
                <button
                  type="button"
                  onClick={activeTab === "check" ? handleCheck : handleCertificate}
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-6 py-2.5 min-h-[44px] text-sm font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {activeTab === "check" ? (
                    <ClipboardCheck className="w-4 h-4" />
                  ) : (
                    <Award className="w-4 h-4" />
                  )}
                  <span>
                    {loading
                      ? "Tahlil qilinmoqda..."
                      : activeTab === "check"
                        ? "Esseni tekshirish"
                        : "Mezonlar bo‘yicha baholash"}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* MENTOR TAB CONTROLS */}
          {activeTab === "mentor" && (
            <div className="space-y-4 pt-2 border-t border-gold/20">
              <div>
                <p className="text-xs font-medium text-burgundy mb-2">
                  Bosqichni tanlang (Ustoz tayyor esse yozib bermaydi, sizga yozishni o‘rgatadi)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {MENTOR_STEPS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setMentorStep(s.id)}
                      className={`px-3 py-2 text-left text-xs font-medium rounded-sm border transition-colors cursor-pointer ${
                        mentorStep === s.id
                          ? "bg-burgundy text-ivory border-burgundy"
                          : "bg-ivory text-ink-muted border-gold/30 hover:border-gold hover:text-ink"
                      }`}
                    >
                      <span className="block text-[10px] opacity-80">
                        {s.number}-bosqich
                      </span>
                      <span className="leading-snug">{s.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="mentor-student-answer"
                  className="block text-xs font-medium text-burgundy mb-1.5"
                >
                  Sizning fikringiz, tezisingiz yoki savolingiz (ixtiyoriy)
                </label>
                <textarea
                  id="mentor-student-answer"
                  rows={3}
                  value={studentAnswer}
                  onChange={(e) => setStudentAnswer(e.target.value)}
                  placeholder="Masalan: Menimcha, kitobxonlik tafakkurni kengaytiradi, chunki..."
                  className="w-full px-4 py-2.5 text-sm bg-ivory border border-gold/35 rounded-sm text-ink placeholder:text-ink-soft focus:border-forest focus:outline-none resize-y"
                />
              </div>

              <div>
                <label
                  htmlFor="mentor-draft"
                  className="block text-xs font-medium text-burgundy mb-1.5"
                >
                  Yozgan qoralama abzatsingiz (5–6-bosqichlar uchun tavsiya etiladi)
                </label>
                <textarea
                  id="mentor-draft"
                  rows={4}
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder="O‘zingiz yozgan matnni kiriting — ustoz uni qayta yozmasdan tahlil qiladi..."
                  className="w-full px-4 py-2.5 text-sm bg-ivory border border-gold/35 rounded-sm text-ink placeholder:text-ink-soft focus:border-forest focus:outline-none resize-y"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleMentor}
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-6 py-2.5 min-h-[44px] text-sm font-medium rounded-sm bg-burgundy text-ivory hover:bg-burgundy-deep disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>{loading ? "Tayyorlanmoqda..." : "Ustozdan yo‘riqnoma olish"}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Loading & Error states */}
        {loading && (
          <LabLoading
            message={`${currentTabMeta.label} bo‘yicha akademik tahlil tayyorlanmoqda...`}
          />
        )}
        {error && !loading && <LabError message={error} />}

        {/* ACTION BAR WHEN A RESULT EXISTS */}
        {!loading && activePdf && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-parchment/55 border border-gold/30 rounded-sm">
            <div className="flex flex-wrap items-center gap-2">
              {savedRecordId && (
                <FavoriteButton
                  active={favoriteIds.has(savedRecordId)}
                  onClick={() => onToggleFavoriteRecord(savedRecordId)}
                />
              )}
              <PdfExportButton onClick={() => onExportPdf(activePdf)} />
              <button
                type="button"
                onClick={() => {
                  downloadTextFile(activePdf);
                  onNotify("success", "Esse hisoboti .txt fayl sifatida yuklab olindi.");
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-sm border border-gold/40 bg-ivory-light text-ink hover:bg-ivory cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-forest" />
                <span>.TXT yuklab olish</span>
              </button>
            </div>
            <button
              type="button"
              onClick={handleSaveDraftToCabinet}
              disabled={savingDoc}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] text-xs font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingDoc ? "Saqlanmoqda..." : "Kabinetga saqlash"}</span>
            </button>
          </div>
        )}

        {/* RESULTS: CREATE */}
        {!loading && activeTab === "create" && createResult && (
          <article className="bg-ivory-light border border-gold/35 rounded-sm p-6 sm:p-8 space-y-7 animate-view-enter">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gold/25 pb-5">
              <div>
                <p className="text-xs font-medium text-burgundy mb-1">
                  {createResult.essayTypeLabel} · {countWords(draftText || createResult.fullEssay)} so‘z
                </p>
                <h2 className="font-serif text-3xl font-semibold text-ink">
                  {createResult.title}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <CopyButton text={draftText || createResult.fullEssay} />
                <button
                  type="button"
                  onClick={() => setEditingDraft((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-sm border border-gold/40 bg-ivory text-ink hover:bg-parchment cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{editingDraft ? "Ko‘rish rejimi" : "Matnni tahrirlash"}</span>
                </button>
              </div>
            </div>

            {editingDraft ? (
              <div className="space-y-2">
                <label
                  htmlFor="generated-essay-editor"
                  className="text-xs font-medium text-burgundy"
                >
                  Yaratilgan esseni o‘z uslubingizga moslab tahrirlang
                </label>
                <textarea
                  id="generated-essay-editor"
                  rows={12}
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  className="w-full px-4 py-3 text-sm bg-ivory border border-gold/40 rounded-sm text-ink leading-relaxed focus:border-forest focus:outline-none resize-y"
                />
              </div>
            ) : (
              <div className="space-y-4 text-ink leading-[1.85] text-[15px] whitespace-pre-line font-sans">
                {draftText || createResult.fullEssay}
              </div>
            )}

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setActiveTab("check")}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm bg-parchment border border-gold/40 text-ink hover:bg-gold/20 cursor-pointer"
              >
                <ClipboardCheck className="w-3.5 h-3.5 text-forest" />
                <span>Tekshirishga yuborish</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("certificate")}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm bg-parchment border border-gold/40 text-ink hover:bg-gold/20 cursor-pointer"
              >
                <Award className="w-3.5 h-3.5 text-burgundy" />
                <span>Sertifikat mezonida baholash</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <OrnamentalDivider />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-4 bg-ivory border border-gold/25 rounded-sm space-y-2">
                <h3 className="font-serif text-xl font-semibold text-ink">Esse rejasi</h3>
                <ol className="list-decimal list-inside space-y-1.5 text-sm text-ink-muted">
                  {(createResult.outline ?? []).map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ol>
              </div>
              <div className="p-4 bg-ivory border border-gold/25 rounded-sm space-y-2">
                <h3 className="font-serif text-xl font-semibold text-ink">
                  Mantiqiy dalillar
                </h3>
                <ul className="list-disc list-inside space-y-1.5 text-sm text-ink-muted">
                  {(createResult.arguments ?? []).map((arg, idx) => (
                    <li key={idx}>{arg}</li>
                  ))}
                </ul>
              </div>
              <div className="p-4 bg-ivory border border-gold/25 rounded-sm space-y-2">
                <h3 className="font-serif text-xl font-semibold text-ink">
                  Hayotiy misollar
                </h3>
                <ul className="list-disc list-inside space-y-1.5 text-sm text-ink-muted">
                  {(createResult.realWorldExamples ?? []).map((ex, idx) => (
                    <li key={idx}>{ex}</li>
                  ))}
                </ul>
              </div>
              <div className="p-4 bg-ivory border border-gold/25 rounded-sm space-y-2">
                <h3 className="font-serif text-xl font-semibold text-ink">
                  Uslub va tuzilma izohlari
                </h3>
                <ul className="list-disc list-inside space-y-1.5 text-sm text-ink-muted">
                  {(createResult.styleNotes ?? []).map((n, idx) => (
                    <li key={idx}>{n}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="p-4 bg-parchment/60 border border-gold/35 rounded-sm text-xs text-ink-muted flex items-start gap-2.5">
              <Info className="w-4 h-4 text-gold-deep shrink-0 mt-0.5" />
              <span>{createResult.factualityNotice}</span>
            </div>
          </article>
        )}

        {/* RESULTS: CHECK */}
        {!loading && activeTab === "check" && checkResult && (
          <article className="bg-ivory-light border border-gold/35 rounded-sm p-6 sm:p-8 space-y-7 animate-view-enter">
            <div>
              <p className="text-xs font-medium text-burgundy mb-1">
                8 mezon asosida tekshiruv natijasi
              </p>
              <h2 className="font-serif text-3xl font-semibold text-ink">
                Umumiy filologik xulosa
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-ink-muted leading-relaxed">
                {checkResult.overallSummary}
              </p>
            </div>

            {/* 8 criteria grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {(checkResult.rubricChecks ?? []).map((r, idx) => {
                const badge = statusBadgeStyle(r.status);
                return (
                  <div
                    key={idx}
                    className="p-3.5 bg-ivory border border-gold/25 rounded-sm space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-ink leading-snug">
                        {r.criterion}
                      </p>
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded-sm border shrink-0 ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <p className="text-xs text-ink-muted leading-relaxed">{r.note}</p>
                  </div>
                );
              })}
            </div>

            {/* Individual errors */}
            <section className="space-y-3">
              <h3 className="font-serif text-2xl font-semibold text-ink">
                Aniqlangan xatolar va tavsiyalar ({(checkResult.issues ?? []).length})
              </h3>
              {(checkResult.issues ?? []).length === 0 ? (
                <div className="p-4 bg-forest/10 border border-forest/25 rounded-sm text-sm text-forest flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Muhim imlo yoki grammatik xato aniqlanmadi.</span>
                </div>
              ) : (
                <div className="space-y-3">
                  {(checkResult.issues ?? []).map((issue, idx) => (
                    <div
                      key={idx}
                      className="p-4 bg-ivory border border-gold/30 rounded-sm space-y-2"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-sm bg-parchment border border-gold/35 text-ink">
                          {issue.category}
                        </span>
                        <span
                          className={`text-[10px] font-medium px-2 py-0.5 rounded-sm border ${severityStyle(
                            issue.severity
                          )}`}
                        >
                          {issue.severity}
                        </span>
                      </div>
                      <p className="text-sm text-ink">
                        <span className="line-through text-burgundy/90 mr-2">
                          {issue.original}
                        </span>
                        <span className="text-ink-soft mr-2">→</span>
                        <strong className="text-forest">{issue.suggestion}</strong>
                      </p>
                      <p className="text-xs text-ink-muted leading-relaxed">
                        {issue.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Repeated words */}
            {(checkResult.repeatedWords ?? []).length > 0 && (
              <section className="space-y-3">
                <h3 className="font-serif text-2xl font-semibold text-ink">
                  Takroriy so‘zlar
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {(checkResult.repeatedWords ?? []).map((rw, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 bg-ivory border border-gold/25 rounded-sm"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-serif text-lg font-semibold text-ink">
                          “{rw.word}”
                        </span>
                        <span className="text-xs text-burgundy tabular-nums">
                          {rw.count} marta
                        </span>
                      </div>
                      <p className="text-xs text-ink-muted mt-1.5">
                        Muqobillar: {(rw.alternatives ?? []).join(", ")}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-ivory border border-gold/25 rounded-sm">
                <h4 className="font-serif text-lg font-semibold text-ink mb-1">
                  Mantiqiy izchillik
                </h4>
                <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                  {checkResult.logicAndCoherenceNote}
                </p>
              </div>
              <div className="p-4 bg-ivory border border-gold/25 rounded-sm">
                <h4 className="font-serif text-lg font-semibold text-ink mb-1">
                  Kirish va xulosa uyg‘unligi
                </h4>
                <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                  {checkResult.introConclusionAlignment}
                </p>
              </div>
            </div>

            {/* Corrected essay */}
            <section className="space-y-3 pt-4 border-t border-gold/25">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-serif text-2xl font-semibold text-ink">
                  Tuzatilgan variant
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  <CopyButton text={checkResult.correctedText} />
                  <button
                    type="button"
                    onClick={() => {
                      setDraftText(checkResult.correctedText);
                      onNotify("success", "Tuzatilgan matn muharrirga ko‘chirildi.");
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Muharrirga ko‘chirish</span>
                  </button>
                </div>
              </div>
              <div className="p-5 bg-ivory border border-gold/30 rounded-sm text-sm text-ink leading-[1.85] whitespace-pre-line">
                {checkResult.correctedText}
              </div>
            </section>
          </article>
        )}

        {/* RESULTS: MENTOR */}
        {!loading && activeTab === "mentor" && mentorResult && (
          <article className="bg-ivory-light border border-gold/35 rounded-sm p-6 sm:p-8 space-y-6 animate-view-enter">
            <div>
              <p className="text-xs font-medium text-burgundy mb-1">
                Ustoz rejimi · Tayyor esse emas, amaliy yo‘riqnoma
              </p>
              <h2 className="font-serif text-3xl font-semibold text-ink">
                {mentorResult.stepTitle}
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-ink-muted leading-relaxed">
                {mentorResult.guidingExplanation}
              </p>
            </div>

            {mentorResult.feedbackOnStudentWork && (
              <div className="p-4 bg-forest/8 border border-forest/25 rounded-sm">
                <h3 className="font-serif text-xl font-semibold text-forest mb-1.5">
                  Sizning fikringiz / matningiz tahlili
                </h3>
                <p className="text-sm text-ink leading-relaxed">
                  {mentorResult.feedbackOnStudentWork}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-4 bg-ivory border border-gold/25 rounded-sm space-y-2">
                <h3 className="font-serif text-xl font-semibold text-ink">
                  O‘ylab ko‘rish uchun savollar
                </h3>
                <ol className="list-decimal list-inside space-y-2 text-sm text-ink-muted">
                  {(mentorResult.probingQuestions ?? []).map((q, idx) => (
                    <li key={idx}>{q}</li>
                  ))}
                </ol>
              </div>

              <div className="p-4 bg-ivory border border-gold/25 rounded-sm space-y-2">
                <h3 className="font-serif text-xl font-semibold text-ink">
                  Amaliy tavsiyalar
                </h3>
                <ul className="list-disc list-inside space-y-2 text-sm text-ink-muted">
                  {(mentorResult.actionableTips ?? []).map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="p-4 bg-parchment/65 border border-gold/35 rounded-sm space-y-1.5">
              <p className="text-xs font-semibold text-burgundy">
                Namuna tuzilma qolipi (o‘zingiz to‘ldiring)
              </p>
              <p className="font-serif italic text-base sm:text-lg text-ink leading-relaxed">
                {mentorResult.sampleFrame}
              </p>
            </div>

            <div className="p-4 bg-ivory border border-gold/25 rounded-sm space-y-2">
              <h3 className="font-serif text-lg font-semibold text-ink">
                Bosqich yakuni tekshiruv ro‘yxati
              </h3>
              <ul className="space-y-1.5 text-sm text-ink-muted">
                {(mentorResult.checklist ?? []).map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-forest shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gold/20">
              <p className="text-xs text-ink-muted max-w-xl">
                <strong className="text-ink">Keyingi qadam:</strong>{" "}
                {mentorResult.nextStepAdvice}
              </p>
              {(() => {
                const idx = MENTOR_STEPS.findIndex((s) => s.id === mentorStep);
                const next = MENTOR_STEPS[idx + 1];
                if (!next) return null;
                return (
                  <button
                    type="button"
                    onClick={() => {
                      setMentorStep(next.id);
                      setMentorResult(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-medium rounded-sm bg-forest text-ivory hover:bg-forest-soft cursor-pointer"
                  >
                    <span>
                      {next.number}-bosqich: {next.label}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                );
              })()}
            </div>
          </article>
        )}

        {/* RESULTS: CERTIFICATE */}
        {!loading && activeTab === "certificate" && certResult && (
          <article className="bg-ivory-light border border-gold/35 rounded-sm p-6 sm:p-8 space-y-7 animate-view-enter">
            {/* Explicit non-official disclaimer banner */}
            <div className="p-4 bg-burgundy/8 border border-burgundy/30 rounded-sm flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-burgundy shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-ink leading-relaxed">
                <strong className="text-burgundy block mb-0.5">
                  Muhim eslatma — rasmiy sertifikat bahosi emas
                </strong>
                {certResult.officialDisclaimer}
              </div>
            </div>

            {/* Score overview */}
            <div className="p-6 bg-forest text-ivory rounded-sm border border-gold/40 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-1.5 max-w-2xl">
                <p className="text-xs text-gold-light tracking-wide">
                  Taxminiy o‘quv bahosi
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-ivory">
                  {certResult.estimatedScore}
                </h2>
                <p className="text-sm text-ivory/85 leading-relaxed">
                  {certResult.scoreExplanation}
                </p>
              </div>
              <div className="w-24 h-24 rounded-full border-2 border-gold-light bg-forest-deep flex flex-col items-center justify-center shrink-0">
                <span className="font-serif text-3xl font-semibold text-gold-light tabular-nums">
                  {Math.max(0, Math.min(100, certResult.estimatedPercent))}%
                </span>
                <span className="text-[10px] text-ivory/75">taxminiy</span>
              </div>
            </div>

            {/* Criteria breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(certResult.criteria ?? []).map((c, idx) => (
                <div
                  key={idx}
                  className="p-4 bg-ivory border border-gold/25 rounded-sm space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-serif text-lg font-semibold text-ink leading-snug">
                      {c.name}
                    </h3>
                    <span className="text-xs font-semibold text-burgundy tabular-nums shrink-0">
                      {c.scoreLabel}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-parchment rounded-full overflow-hidden">
                    <div
                      className="h-full bg-forest transition-all duration-300"
                      style={{
                        width: `${Math.max(0, Math.min(100, c.percent || 0))}%`,
                      }}
                    />
                  </div>
                  <p className="text-xs text-ink-muted">
                    <strong className="text-forest">Kuchli jihat:</strong>{" "}
                    {c.strengths}
                  </p>
                  <p className="text-xs text-ink-muted">
                    <strong className="text-burgundy">Kamchilik:</strong>{" "}
                    {c.weaknesses}
                  </p>
                  <p className="text-xs text-ink leading-relaxed">
                    <strong className="text-ink">Tavsiya:</strong>{" "}
                    {c.recommendation}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-ivory border border-gold/25 rounded-sm space-y-2">
                <h3 className="font-serif text-xl font-semibold text-burgundy">
                  Asosiy kamchiliklar
                </h3>
                <ul className="list-disc list-inside space-y-1.5 text-sm text-ink-muted">
                  {(certResult.keyDeficiencies ?? []).map((d, idx) => (
                    <li key={idx}>{d}</li>
                  ))}
                </ul>
              </div>
              <div className="p-4 bg-ivory border border-gold/25 rounded-sm space-y-2">
                <h3 className="font-serif text-xl font-semibold text-forest">
                  Yaxshilash bo‘yicha rejalar
                </h3>
                <ul className="list-disc list-inside space-y-1.5 text-sm text-ink-muted">
                  {(certResult.improvementPlan ?? []).map((p, idx) => (
                    <li key={idx}>{p}</li>
                  ))}
                </ul>
              </div>
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
