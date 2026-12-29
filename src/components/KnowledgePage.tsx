import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Search } from "lucide-react";
import type { KnowledgeBaseDoc } from "../types/filolog";
import { fetchKnowledgeArticles } from "../services/firestoreService";
import { filterKnowledge, findExcerpt, type KnowledgeFilter } from "../services/knowledgeView";
import { OrnamentalDivider } from "./Ornament";

const CATEGORIES: { id: KnowledgeFilter; label: string }[] = [
  { id: "all", label: "Barchasi" },
  { id: "vocabulary", label: "Lug‘at" },
  { id: "grammar", label: "Grammatika" },
  { id: "literature", label: "Adabiyot" },
  { id: "reference", label: "Ma’lumotnoma" },
];

const categoryLabel = (id: KnowledgeBaseDoc["category"]) =>
  CATEGORIES.find((c) => c.id === id)?.label ?? "Ma’lumotnoma";

export function KnowledgePage({ onBack }: { onBack: () => void }) {
  const [items, setItems] = useState<KnowledgeBaseDoc[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [category, setCategory] = useState<KnowledgeFilter>("all");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(() => {
    setStatus("loading");
    fetchKnowledgeArticles()
      .then((list) => {
        setItems(list);
        setStatus("ready");
      })
      .catch(() => setStatus("error"));
  }, []);

  useEffect(load, [load]);

  const visible = filterKnowledge(items, category, search);
  const open = items.find((item) => item.id === openId);

  return (
    <div className="paper-texture min-h-[calc(100vh-5rem)] py-10 lg:py-16 animate-view-enter">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <button
          type="button"
          onClick={open ? () => setOpenId(null) : onBack}
          className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{open ? "Maqolalar ro‘yxatiga" : "Bosh sahifaga"}</span>
        </button>

        {open ? (
          <article className="bg-ivory-light border border-gold/30 rounded-sm p-6 sm:p-10 space-y-5">
            <p className="text-xs font-medium text-burgundy tracking-wide">
              {categoryLabel(open.category)}
              {open.layer ? ` · ${open.layer}` : ""}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink break-words">
              {open.title}
            </h1>
            {open.summary && (
              <p className="font-serif italic text-lg text-gold-deep break-words">{open.summary}</p>
            )}
            <div className="text-base text-ink-muted leading-relaxed whitespace-pre-wrap break-words">
              {open.content}
            </div>
            {open.example && (
              <p className="border-l-2 border-gold/60 pl-4 font-serif italic text-ink whitespace-pre-wrap break-words">
                {open.example}
              </p>
            )}
            {open.sourceNote && (
              <p className="text-xs text-ink-soft break-words">Manba: {open.sourceNote}</p>
            )}
          </article>
        ) : (
          <>
            <header className="text-center">
              <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-ink">
                Bilimlar bazasi
              </h1>
              <p className="mt-3 font-serif italic text-lg text-gold-deep">
                Til va adabiyotga oid tekshirilgan maqolalar.
              </p>
              <OrnamentalDivider className="mt-6" />
            </header>

            <div className="space-y-4">
              <label className="relative block">
                <span className="sr-only">Maqolalardan qidirish</span>
                <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Maqolalardan qidirish…"
                  className="w-full pl-10 pr-3 py-3 text-sm bg-ivory-light border border-gold/35 rounded-sm text-ink"
                />
              </label>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Bo‘limlar">
                {CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={category === c.id}
                    onClick={() => setCategory(c.id)}
                    className={`px-4 py-2 text-sm rounded-sm border cursor-pointer transition-colors ${
                      category === c.id
                        ? "bg-forest text-ivory border-forest"
                        : "bg-ivory-light text-ink border-gold/35 hover:bg-parchment"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {status === "loading" && (
              <p className="py-12 text-center text-sm text-ink-muted">Yuklanmoqda…</p>
            )}
            {status === "error" && (
              <div className="py-12 text-center space-y-3">
                <p className="text-sm text-burgundy">Maqolalarni yuklab bo‘lmadi.</p>
                <button
                  type="button"
                  onClick={load}
                  className="px-4 py-2 text-sm rounded-sm bg-forest text-ivory cursor-pointer"
                >
                  Qayta urinish
                </button>
              </div>
            )}
            {status === "ready" && visible.length === 0 && (
              <p className="py-12 text-center text-sm text-ink-muted">
                {items.length === 0 ? "Hozircha maqola yo‘q." : "Hech narsa topilmadi."}
              </p>
            )}
            {status === "ready" && visible.length > 0 && (
              <ul className="space-y-3">
                {visible.map((item) => {
                  const found = findExcerpt(item.content, search);
                  return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenId(item.id);
                        window.scrollTo({ top: 0 });
                      }}
                      className="w-full text-left bg-ivory-light border border-gold/30 rounded-sm p-5 hover:bg-parchment transition-colors cursor-pointer"
                    >
                      <span className="block text-xs font-medium text-burgundy">
                        {categoryLabel(item.category)}
                      </span>
                      <span className="block mt-1 font-serif text-xl font-semibold text-ink break-words">
                        {item.title}
                      </span>
                      {found ? (
                        <span className="block mt-1 text-sm text-ink-muted break-words">
                          {found.page && <strong className="text-forest">{found.page}: </strong>}
                          {found.text}
                        </span>
                      ) : (
                        item.summary && (
                          <span className="block mt-1 text-sm text-ink-muted break-words">
                            {item.summary}
                          </span>
                        )
                      )}
                    </button>
                  </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}
