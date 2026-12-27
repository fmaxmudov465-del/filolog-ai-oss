import type { AppRoute } from "../types/filolog";
import { LABS } from "../data/uzbekContent";
import { LAB_THEMES } from "../data/labThemes";
import { BrandMark, OrnamentalDivider } from "./Ornament";

interface FooterProps {
  onNavigate: (route: AppRoute, sectionId?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-forest-deep text-ivory/90 border-t border-gold/35">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate("home")}
              className="inline-flex items-center gap-2.5 text-ivory hover:text-gold-light transition-colors cursor-pointer"
            >
              <BrandMark className="w-7 h-7 [&_path]:text-gold-light [&_line]:text-gold-light" />
              <span className="font-serif text-2xl font-semibold tracking-wider">
                FILOLOG AI
              </span>
            </button>
            <p className="font-serif italic text-lg text-gold-light/95">
              Ilm, til va tafakkur bir maskanda.
            </p>
            <p className="text-sm text-ivory/75 max-w-sm leading-relaxed">
              O‘zbek tili, mumtoz va zamonaviy adabiyoti, lug‘atshunoslik,
              she’riyat tahlili hamda matn tahriri uchun yaratilgan intellektual
              akademik laboratoriya.
            </p>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="font-serif text-lg font-medium text-gold-light">
              Laboratoriyalar
            </h3>
            <ul className="space-y-2.5 text-sm">
              {LABS.map((lab) => {
                const theme = LAB_THEMES[lab.id];
                return (
                  <li key={lab.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(lab.id)}
                      className="inline-flex items-center gap-2.5 text-ivory/80 hover:text-gold-light transition-colors cursor-pointer text-left"
                    >
                      <span
                        className={`w-2 h-2 rotate-45 shrink-0 ${theme.indicator} ring-1 ring-ivory/25`}
                        aria-hidden="true"
                      />
                      <span>{lab.title}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="font-serif text-lg font-medium text-gold-light">
              Bo‘limlar
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate("home")}
                  className="text-ivory/80 hover:text-gold-light transition-colors cursor-pointer"
                >
                  Bosh sahifa
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate("home", "mumtoz-adabiyot")}
                  className="text-ivory/80 hover:text-gold-light transition-colors cursor-pointer"
                >
                  Mumtoz adabiyot
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate("syntax")}
                  className="text-ivory/80 hover:text-gold-light transition-colors cursor-pointer"
                >
                  Sintaktik tahlil
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate("essay")}
                  className="text-ivory/80 hover:text-gold-light transition-colors cursor-pointer"
                >
                  Esse laboratoriyasi
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate("ustoz")}
                  className="text-ivory/80 hover:text-gold-light transition-colors cursor-pointer"
                >
                  Ustozdan so‘rang
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate("archive")}
                  className="text-ivory/80 hover:text-gold-light transition-colors cursor-pointer"
                >
                  Tarix va sevimlilar
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate("journal")}
                  className="text-ivory/80 hover:text-gold-light transition-colors cursor-pointer"
                >
                  Filologiya jurnali
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate("about")}
                  className="text-ivory/80 hover:text-gold-light transition-colors cursor-pointer"
                >
                  Loyiha haqida
                </button>
              </li>
            </ul>
          </div>
        </div>

        <OrnamentalDivider tone="dark" className="my-10" />

        {/* Dedicated classical authorship colophon */}
        <div className="mb-8 px-6 py-6 rounded-sm bg-forest/70 border border-gold-light/25 flex flex-col sm:flex-row items-center justify-between gap-6 text-center sm:text-left">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div
              className="w-12 h-12 rounded-sm border border-gold-light/45 bg-forest-deep flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <span className="font-serif text-lg font-semibold tracking-wider text-gold-light">
                FM
              </span>
            </div>
            <div>
              <p className="font-serif text-xl font-semibold tracking-wider text-ivory">
                FILOLOG AI
              </p>
              <p className="font-serif italic text-sm text-gold-light/95">
                Ilm, til va tafakkur bir maskanda.
              </p>
            </div>
          </div>

          <div className="space-y-1 sm:text-right">
            <p className="text-sm font-medium text-ivory">
              Loyiha muallifi: Furqat Maxmudov
            </p>
            <p className="text-xs text-gold-light/85">
              O‘zbek filologiyasi raqamli laboratoriyasi · 2026
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ivory/75 text-center sm:text-left">
          <p>© 2026 Furqat Maxmudov. Barcha huquqlar himoyalangan.</p>
          <p>O‘zbek lotin yozuvi · Akademik tahlil tamoyillari asosida</p>
        </div>
      </div>
    </footer>
  );
}
