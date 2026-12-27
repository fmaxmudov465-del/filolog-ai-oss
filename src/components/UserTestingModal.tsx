import { useState } from "react";
import { CheckCircle2, Circle, HelpCircle, X, Award, ArrowRight } from "lucide-react";
import { OrnamentalDivider } from "./Ornament";

interface UserTestingModalProps {
  onClose: () => void;
  onNotify: (type: "success" | "error" | "info", text: string) => void;
}

interface TestTask {
  id: string;
  title: string;
  description: string;
  hint: string;
  sampleInput: string;
}

const TEST_TASKS: TestTask[] = [
  {
    id: "task-1",
    title: "1-topshiriq: So‘z izohi va manba",
    description: "«Istiqlol» so‘zining ma’nosini va kelib chiqish qatlamini aniqlang.",
    hint: "Lug‘atshunoslik laboratoriyasidan foydalaning.",
    sampleInput: "Istiqlol",
  },
  {
    id: "task-2",
    title: "2-topshiriq: Yig‘iq va yoyiq gap tahlili",
    description: "«O‘quvchilar dars qildilar» gapini 8 bosqichli sintaktik tahlildan o‘tkazing.",
    hint: "Sintaktik tahlil moduliga murojaat qiling.",
    sampleInput: "O‘quvchilar dars qildilar",
  },
  {
    id: "task-3",
    title: "3-topshiriq: Lotin-Kirill konvertatsiyasi",
    description: "«O‘zbekiston — buyuk kelajak sari qadam qo‘ymoqda» matnini kirill yozuviga o‘g‘iring.",
    hint: "Konvertor vositasidan foydalaning.",
    sampleInput: "O‘zbekiston — buyuk kelajak sari qadam qo‘ymoqda",
  },
  {
    id: "task-4",
    title: "4-topshiriq: Adabiy detektiv jumbog‘i",
    description: "Mumtoz adabiyot bo‘limidagi adabiy detektiv topishmoqni yeching.",
    hint: "Adabiy detektiv bo‘limini oching.",
    sampleInput: "Adabiy detektiv",
  },
];

export function UserTestingModal({ onClose, onNotify }: UserTestingModalProps) {
  const [completedTasks, setCompletedTasks] = useState<Record<string, boolean>>({});
  const [feedbackText, setFeedbackText] = useState("");
  const [difficultyRating, setDifficultyRating] = useState<number>(3);
  const [submitted, setSubmitted] = useState(false);

  const toggleTask = (id: string) => {
    setCompletedTasks((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const completedCount = Object.values(completedTasks).filter(Boolean).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    onNotify("success", "Foydalanuvchi sinov natijalari muvaffaqiyatli saqlandi! Rahmat.");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-ivory border border-gold/40 rounded-sm shadow-2xl p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-gold/25 pb-4">
          <div>
            <p className="text-xs font-medium text-forest">Foydalanuvchi sinovi va baholash</p>
            <h2 className="font-serif text-2xl font-semibold text-ink">
              O‘quvchi va o‘qituvchilar uchun sinov topshiriqlari
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-sm border border-gold/30 cursor-pointer hover:bg-parchment"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submitted ? (
          <div className="py-12 text-center space-y-4">
            <Award className="w-12 h-12 text-forest mx-auto" />
            <h3 className="font-serif text-3xl font-semibold text-ink">Sinov yakunlandi!</h3>
            <p className="text-sm text-ink-muted max-w-md mx-auto leading-relaxed">
              Ishtirokingiz uchun rahmat. Sizning fikringiz platformani yanada takomillashtirishga yordam beradi.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 text-sm font-medium rounded-sm bg-forest text-ivory cursor-pointer"
            >
              Yopish
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <p className="text-sm text-ink-muted leading-relaxed">
              Quyidagi 4 ta sinov topshirig‘ini bajarib, qayerda qiynalganingizni belgilang va fikringizni yuboring.
            </p>

            <div className="space-y-3">
              {TEST_TASKS.map((task) => {
                const isDone = !!completedTasks[task.id];
                return (
                  <div
                    key={task.id}
                    onClick={() => toggleTask(task.id)}
                    className={`p-4 rounded-sm border transition-colors cursor-pointer flex items-start gap-3.5 ${
                      isDone
                        ? "bg-forest/5 border-forest/40"
                        : "bg-ivory-light border-gold/30 hover:border-gold"
                    }`}
                  >
                    <button
                      type="button"
                      className="mt-0.5 text-forest shrink-0"
                      aria-label="Bajarildi"
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-5 h-5 text-forest fill-forest/15" />
                      ) : (
                        <Circle className="w-5 h-5 text-ink-soft" />
                      )}
                    </button>
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-serif text-lg font-semibold text-ink">
                          {task.title}
                        </h4>
                        <span className="text-[11px] font-mono text-ink-soft">
                          Sinov misoli: {task.sampleInput}
                        </span>
                      </div>
                      <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                        {task.description}
                      </p>
                      <p className="text-[11px] text-forest mt-1.5 font-medium">
                        💡 Maslahat: {task.hint}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-4 rounded-sm bg-parchment/75 border border-gold/30 space-y-4">
              <div className="flex items-center justify-between text-xs font-semibold text-ink">
                <span>Bajarilgan topshiriqlar:</span>
                <span className="font-serif text-lg text-forest tabular-nums">
                  {completedCount} / {TEST_TASKS.length}
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  Qaysi bo‘limda qiynadingiz yoki taklifingiz bormi?
                </label>
                <textarea
                  rows={3}
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Fikr va mulohazalaringizni yozing..."
                  className="w-full p-3 text-sm bg-ivory border border-gold/35 rounded-sm focus:outline-none focus:border-forest"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  Interfeys qulayligi darajasi (1 - qiyin, 5 - juda qulay):{" "}
                  <span className="font-bold text-forest">{difficultyRating} / 5</span>
                </label>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={difficultyRating}
                  onChange={(e) => setDifficultyRating(Number(e.target.value))}
                  className="w-full accent-forest cursor-pointer"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm rounded-sm border border-gold/40 cursor-pointer"
              >
                Bekor qilish
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium rounded-sm bg-forest text-ivory hover:bg-emerald transition-colors cursor-pointer"
              >
                <span>Natijani yuborish</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
