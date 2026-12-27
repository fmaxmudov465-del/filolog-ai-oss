import { ArrowRight, Compass, Layers, Code2, History } from "lucide-react";
import type { AppRoute } from "../types/filolog";
import { LABS, MANUSCRIPT_BORDER_IMAGE } from "../data/uzbekContent";
import { LAB_THEMES } from "../data/labThemes";
import { BrandMark, OrnamentalDivider, SafeImage } from "./Ornament";

const TECHNOLOGIES = [
  {
    name: "React 19 va TypeScript",
    note: "Modulli, ishonchli va tezkor foydalanuvchi interfeysi hamda qat’iy tiplashtirilgan arxitektura.",
  },
  {
    name: "Tailwind CSS",
    note: "Iliq fil suyagi, pergament, antiqa oltin, to‘q bordo va chuqur yashil ranglar tizimida moslashuvchan dizayn.",
  },
  {
    name: "Node.js va Express",
    note: "API kalitlarni himoyalagan holda so‘rovlarni xavfsiz qayta ishlovchi server qatlami.",
  },
  {
    name: "Google Gemini API",
    note: "Har bir laboratoriya uchun alohida ekspert ko‘rsatmalari va tuzilgan JSON tahlil javoblari.",
  },
  {
    name: "Mahalliy arxiv va PDF eksport",
    note: "Brauzer xotirasidagi tahlil tarixi, sevimlilar va o‘zbek lotin apostroflarini aniq saqlovchi A4 PDF chop etish tizimi.",
  },
];

const DEVELOPMENT_TIMELINE = [
  {
    stage: "01. G‘oya va akademik dizayn",
    period: "2026",
    detail:
      "O‘zbek tili va mumtoz adabiyotini chuqur o‘rganish uchun qadimiy qo‘lyozmalar va Sharqona kutubxona ruhidagi klassik raqamli platforma konsepsiyasi shakllantirildi.",
  },
  {
    stage: "02. Oltita asosiy laboratoriya",
    period: "2026",
    detail:
      "Tilshunoslik, Adabiyotshunoslik, So‘z xazinasi, She’riyat laboratoriyasi, Matn muharriri va Filolog PostMaker bo‘limlari yagona ilmiy tizimga birlashtirildi.",
  },
  {
    stage: "03. Mumtoz adabiyot katalogi",
    period: "2026",
    detail:
      "Alisher Navoiy, Bobur, Mashrab, Ogahiy va boshqa mumtoz adiblarning qidiriladigan katalogi hamda to‘qima iqtiboslarsiz akademik sharh xizmati yaratildi.",
  },
  {
    stage: "04. Tadqiqot vositalari va «Ustozdan so‘rang»",
    period: "2026",
    detail:
      "Dalil, talqin va noaniq ma’lumotlarni qat’iy ajratuvchi «Ustozdan so‘rang» maslahatchisi, professional tahlil tarixi, sevimlilar tizimi, PDF eksport va o‘zbekcha bildirishnomalar qo‘shildi.",
  },
  {
    stage: "05. Mualliflik va nashr identifikatsiyasi",
    period: "2026",
    detail:
      "Loyiha muallifligi, kolofon bo‘limi, PDF hisobotlardagi mualliflik yozuvi hamda batafsil «Loyiha haqida» sahifasi rasman joylashtirildi.",
  },
];

export function AboutPage({
  onNavigate,
}: {
  onNavigate: (route: AppRoute) => void;
}) {
  return (
    <div className="paper-texture min-h-[calc(100vh-5rem)] py-14 lg:py-20 animate-view-enter">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Page Header */}
        <header className="text-center max-w-3xl mx-auto">
          <p className="text-xs font-medium text-burgundy tracking-wide mb-3">
            Loyiha haqida · 2026
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold text-ink">
            FILOLOG AI
          </h1>
          <p className="mt-3 font-serif italic text-xl sm:text-2xl text-gold-deep">
            Ilm, til va tafakkur bir maskanda.
          </p>
          <OrnamentalDivider className="mt-6" />
        </header>

        {/* 1. Project Introduction */}
        <section className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
          <div className="md:col-span-7 space-y-5 text-base text-ink-muted leading-relaxed">
            <h2 className="font-serif text-3xl font-semibold text-ink">
              Loyiha tanishtiruvi
            </h2>
            <p className="editorial-dropcap text-ink">
              FILOLOG AI — o‘zbek tili va adabiyoti bilan shug‘ullanuvchi
              talabalar, o‘qituvchilar, tadqiqotchilar, muharrirlar, ijodkorlar
              va kitobxonlar uchun yaratilgan ixtisoslashgan raqamli filologiya
              laboratoriyasidir. Bu oddiy suhbat oynasi emas, balki tilshunoslik,
              adabiyotshunoslik, lug‘atshunoslik, she’riyat tahlili, matn tahriri
              va ma’rifiy kontent tayyorlashni birlashtirgan yaxlit ilmiy
              muhitdir.
            </p>
            <p>
              Platforma o‘zbek lotin yozuvidagi barcha nozik imlo me’yorlariga
              (o‘, g‘, sh, ch, ng hamda tutuq belgisi ’) amal qilgan holda
              ishlaydi va har bir javobda ishonchli dalil bilan adabiy talqinni
              bir-biridan aniq ajratib ko‘rsatadi.
            </p>
          </div>
          <div className="md:col-span-5">
            <div className="rounded-sm overflow-hidden border border-gold/35 bg-parchment">
              <SafeImage
                src={MANUSCRIPT_BORDER_IMAGE}
                alt="Sharqona naqshli qadimiy qo‘lyozma sahifasi"
                fallbackTitle="Sharqona qo‘lyozma merosi"
                className="w-full aspect-[4/3] object-cover"
              />
            </div>
            <p className="mt-2.5 text-xs font-serif italic text-ink-soft text-center">
              Sharqona kitobat san’ati va mumtoz qo‘lyozma an’analaridan ilhomlangan
            </p>
          </div>
        </section>

        {/* 2. Purpose and Vision */}
        <section className="p-7 sm:p-10 bg-ivory-light border border-gold/35 rounded-sm">
          <div className="flex items-center gap-2.5 mb-5">
            <Compass className="w-5 h-5 text-gold-deep" strokeWidth={1.6} />
            <h2 className="font-serif text-3xl font-semibold text-ink">
              Maqsad va qarash
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-sm sm:text-base text-ink-muted leading-relaxed">
            <div className="space-y-2.5">
              <h3 className="font-serif text-xl font-semibold text-forest">
                Loyiha maqsadi
              </h3>
              <p>
                Zamonaviy sun’iy intellekt imkoniyatlarini o‘zbek filologiyasi
                an’analari bilan uyg‘unlashtirib, ona tilimiz imlosi, grammatikasi
                va badiiy merosini chuqur, tizimli hamda ishonchli tarzda
                o‘rganishga ko‘maklashish.
              </p>
            </div>
            <div className="space-y-2.5">
              <h3 className="font-serif text-xl font-semibold text-burgundy">
                Strategik qarash
              </h3>
              <p>
                O‘zbek tilida fikrlovchi har bir o‘quvchi va tadqiqotchi uchun
                akademik halollik tamoyiliga sodiq, qulay va nufuzli raqamli
                kutubxona hamda ijodiy-tahliliy laboratoriyani rivojlantirish.
              </p>
            </div>
          </div>
        </section>

        {/* 3. Classic Academic Author Profile Section */}
        <section
          aria-labelledby="author-profile-heading"
          className="relative overflow-hidden p-8 sm:p-10 rounded-sm bg-forest text-ivory border border-gold/45"
        >
          <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
            {/* Classic Geometric Eastern Monogram Medallion */}
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
              <svg
                viewBox="0 0 120 120"
                className="w-full h-full text-gold-light"
                fill="none"
                aria-hidden="true"
              >
                <rect
                  x="22"
                  y="22"
                  width="76"
                  height="76"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeOpacity="0.85"
                />
                <rect
                  x="22"
                  y="22"
                  width="76"
                  height="76"
                  transform="rotate(45 60 60)"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeOpacity="0.85"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="33"
                  fill="#112B25"
                  stroke="currentColor"
                  strokeWidth="1.1"
                  strokeOpacity="0.65"
                />
              </svg>
              <span className="absolute font-serif text-3xl font-semibold tracking-wider text-gold-light">
                FM
              </span>
            </div>

            <div className="flex-1 text-center md:text-left space-y-3">
              <p className="text-xs font-medium text-gold-light tracking-wide">
                Loyiha muallifi · 2026
              </p>
              <h2
                id="author-profile-heading"
                className="font-serif text-3xl sm:text-4xl font-semibold text-ivory"
              >
                Furqat Maxmudov
              </h2>
              <p className="text-sm sm:text-base text-ivory/85 leading-relaxed max-w-2xl">
                FILOLOG AI platformasining muallifi va tashabbuskori. Loyiha
                o‘zbek tili, adabiyoti va raqamli texnologiyalar tutashgan
                nuqtada mustaqil ilmiy-ma’rifiy tashabbus sifatida ishlab
                chiqilgan.
              </p>
              <div className="pt-3 border-t border-gold-light/25 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-5 text-xs text-gold-light/90">
                <span>Loyiha nomi: FILOLOG AI</span>
                <span className="hidden sm:inline" aria-hidden="true">
                  ·
                </span>
                <span>Nashr yili: 2026</span>
                <span className="hidden sm:inline" aria-hidden="true">
                  ·
                </span>
                <span>© 2026 Furqat Maxmudov</span>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Six Academic Laboratories */}
        <section>
          <div className="flex items-center gap-2.5 mb-6">
            <Layers className="w-5 h-5 text-emerald" strokeWidth={1.6} />
            <h2 className="font-serif text-3xl font-semibold text-ink">
              Oltita akademik laboratoriya
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
            {LABS.map((lab) => {
              const theme = LAB_THEMES[lab.id];
              return (
                <button
                  key={lab.id}
                  type="button"
                  onClick={() => onNavigate(lab.id)}
                  className={`group academic-card overflow-hidden h-full flex flex-col justify-between bg-ivory-light border border-gold/30 rounded-sm ${theme.cardBorderHover} cursor-pointer text-left`}
                >
                  <span
                    className={`block w-full h-[3px] shrink-0 ${theme.topBar}`}
                    aria-hidden="true"
                  />
                  <div className="flex-1 p-5 flex flex-col justify-between gap-4">
                    <div>
                      <p className={`text-xs font-semibold tabular-nums ${theme.textAccent}`}>
                        {lab.number}. {lab.category}
                      </p>
                      <p className="font-serif text-xl font-semibold text-ink mt-1.5 leading-snug">
                        {lab.title}
                      </p>
                      <p className="text-xs text-ink-muted mt-2.5 leading-relaxed">
                        {lab.description}
                      </p>
                    </div>
                    <div
                      className={`pt-3 border-t ${theme.divider} flex items-center justify-between text-xs font-medium ${theme.textAccent}`}
                    >
                      <span>Ochish</span>
                      <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 5. Technologies Used */}
        <section className="p-7 sm:p-10 bg-parchment/55 border border-gold/30 rounded-sm">
          <div className="flex items-center gap-2.5 mb-6">
            <Code2 className="w-5 h-5 text-gold-deep" strokeWidth={1.6} />
            <h2 className="font-serif text-3xl font-semibold text-ink">
              Qo‘llanilgan texnologiyalar
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {TECHNOLOGIES.map((tech) => (
              <div
                key={tech.name}
                className="p-5 bg-ivory-light border border-gold/25 rounded-sm"
              >
                <h3 className="font-serif text-xl font-semibold text-ink">
                  {tech.name}
                </h3>
                <p className="text-sm text-ink-muted mt-1.5 leading-relaxed">
                  {tech.note}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Project Development History */}
        <section>
          <div className="flex items-center gap-2.5 mb-6">
            <History className="w-5 h-5 text-gold-deep" strokeWidth={1.6} />
            <h2 className="font-serif text-3xl font-semibold text-ink">
              Loyiha rivojlanish tarixi
            </h2>
          </div>
          <div className="divide-y divide-gold/30 border-t border-b border-gold/30">
            {DEVELOPMENT_TIMELINE.map((item) => (
              <div
                key={item.stage}
                className="py-5 grid grid-cols-1 md:grid-cols-12 gap-3"
              >
                <div className="md:col-span-4">
                  <p className="font-serif text-xl font-semibold text-ink">
                    {item.stage}
                  </p>
                  <p className="text-xs text-burgundy tabular-nums mt-0.5">
                    {item.period}
                  </p>
                </div>
                <div className="md:col-span-8">
                  <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Academic Integrity & Authorship Attribution Notice */}
        <section className="p-6 sm:p-8 bg-ivory-light border border-gold/30 rounded-sm text-center space-y-3">
          <BrandMark className="w-8 h-8 mx-auto" />
          <p className="font-serif text-2xl font-semibold text-ink">
            FILOLOG AI
          </p>
          <p className="font-serif italic text-base text-gold-deep">
            Ilm, til va tafakkur bir maskanda.
          </p>
          <p className="text-sm font-medium text-ink">
            Loyiha muallifi: Furqat Maxmudov
          </p>
          <p className="text-xs text-ink-muted">
            © 2026 Furqat Maxmudov. Barcha huquqlar himoyalangan.
          </p>
          <p className="text-[11px] text-ink-soft max-w-xl mx-auto pt-2 leading-relaxed">
            Ushbu sahifadagi yozuvlar loyiha muallifligi va foydalanish
            huquqlarini ko‘rsatish maqsadida joylashtirilgan.
          </p>
        </section>
      </div>
    </div>
  );
}
