import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ItemLink } from "@/components/ItemLink";
import { LazyImage } from "@/components/LazyImage";
import { useLanguage } from "@/lib/language-context";
import { cn, scrollBehavior, spring } from "@/lib/utils";
import type { GalleryItem } from "@/server/gallery";

type GalleryGridProps = {
  items: GalleryItem[];
};

export function GalleryGrid({ items }: GalleryGridProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const { t } = useLanguage();

  const categories = useMemo(() => {
    return Array.from(new Set(items.map((item) => item.category)));
  }, [items]);

  const translateCategory = useCallback(
    (category: string): string => {
      return (t.categories as Record<string, string>)[category] || category;
    },
    [t],
  );

  const filteredItems = useMemo(() => {
    let result = items;

    if (selectedCategory) {
      result = result.filter((item) => item.category === selectedCategory);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter(
        (item) =>
          item.title.toLowerCase().includes(query) ||
          item.description.toLowerCase().includes(query) ||
          item.category.toLowerCase().includes(query),
      );
    }

    return result;
  }, [items, selectedCategory, searchQuery]);

  const clearFilters = () => {
    setSelectedCategory(null);
    setSearchQuery("");
  };

  const hasActiveFilters =
    selectedCategory !== null || searchQuery.trim() !== "";
  const gridRef = useRef<HTMLDivElement>(null);
  const shownCategory = useRef(selectedCategory);

  // A new category brings the results back into view. Not on load and not
  // while the user types: the search field must stay where it is.
  useEffect(() => {
    if (shownCategory.current === selectedCategory) return;
    shownCategory.current = selectedCategory;
    const grid = gridRef.current;
    if (grid && grid.getBoundingClientRect().top < 0) {
      grid.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
    }
  }, [selectedCategory]);

  const positions = useMemo(
    () => new Map(items.map((item, i) => [item.id, i])),
    [items],
  );

  const resultLabel = useMemo(() => {
    const n = filteredItems.length;
    const parts = [
      `${n} ${n === 1 ? t.gallery.productWord : t.gallery.productsWord}`,
    ];
    if (selectedCategory)
      parts.push(translateCategory(selectedCategory).toUpperCase());
    if (searchQuery.trim()) parts.push(`"${searchQuery}"`);
    return parts.join(" · ");
  }, [
    filteredItems.length,
    selectedCategory,
    searchQuery,
    t,
    translateCategory,
  ]);

  return (
    <div className="border-t border-ink/15">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-5 pb-16 pt-6 md:grid-cols-[240px_minmax(0,1fr)] md:gap-10 md:px-12 md:pb-24 md:pt-7">
        {/* Sidebar */}
        <aside className="flex flex-col gap-6 md:gap-7 md:pt-1">
          <label className="eyebrow flex flex-col gap-2.5 text-stone">
            {t.gallery.searchLabelShort}
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.gallery.searchPlaceholder}
              className="w-full rounded-full border border-ink/20 bg-paper px-4 py-3 font-sans text-sm font-normal normal-case text-ink outline-none placeholder:text-pebble focus:border-ink/40"
            />
          </label>

          {/* Mobile category chips */}
          <div className="scroller-x -mr-5 flex gap-1.5 pb-1 md:hidden">
            <button
              type="button"
              onClick={() => setSelectedCategory(null)}
              className={cn(
                "press flex-none whitespace-nowrap rounded-full border px-3.5 py-2.5 text-[0.8125rem]",
                selectedCategory === null
                  ? "border-forest bg-forest text-cream"
                  : "border-ink/20 bg-transparent text-ink",
              )}
            >
              {t.gallery.all}
            </button>
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  "press flex-none whitespace-nowrap rounded-full border px-3.5 py-2.5 text-[0.8125rem]",
                  selectedCategory === category
                    ? "border-forest bg-forest text-cream"
                    : "border-ink/20 bg-transparent text-ink",
                )}
              >
                {translateCategory(category)}
              </button>
            ))}
          </div>

          {/* Desktop category list */}
          <div className="hidden flex-col gap-1 md:flex">
            <span className="eyebrow mb-2 text-stone">
              {t.gallery.categoriesLabelShort}
            </span>
            <button
              type="button"
              onClick={() => setSelectedCategory(null)}
              className={cn(
                "press flex items-baseline justify-between border-b border-ink/8 py-2 text-left font-serif text-2xl",
                selectedCategory === null && "italic text-forest",
              )}
            >
              {t.gallery.all}
              <span className="eyebrow text-stone">{items.length}</span>
            </button>
            {categories.map((category) => {
              const count = items.filter(
                (item) => item.category === category,
              ).length;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={cn(
                    "press flex items-baseline justify-between border-b border-ink/8 py-2 text-left font-serif text-2xl",
                    selectedCategory === category && "italic text-forest",
                  )}
                >
                  {translateCategory(category)}
                  <span className="eyebrow text-stone">{count}</span>
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="press w-fit cursor-pointer border-b border-forest pb-0.5 text-[0.8125rem] text-forest"
            >
              {t.gallery.clearFilters} ×
            </button>
          )}
        </aside>

        {/* Results */}
        <div ref={gridRef} className="scroll-mt-24 md:pt-1">
          <div className="eyebrow mb-5 flex items-center justify-between text-stone">
            <span>{resultLabel}</span>
            <span>{t.gallery.availableFirst}</span>
          </div>

          <AnimatePresence initial={false}>
            {filteredItems.length === 0 && (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="flex flex-col items-center gap-3 py-20 text-center"
              >
                <span className="font-serif text-5xl">
                  {t.gallery.emptyPrefix} <i>{t.gallery.emptyItalic}</i>
                </span>
                <span className="text-sm text-stone">
                  {t.gallery.noResultsHint}
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Cards enter and leave one by one; the rest slide to their new place. */}
          <div className="relative grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4 md:gap-x-5 md:gap-y-7">
            <AnimatePresence initial={false} mode="popLayout">
              {filteredItems.map((item) => {
                const idx = String((positions.get(item.id) ?? 0) + 1).padStart(
                  2,
                  "0",
                );
                return (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={spring}
                  >
                    <ItemLink
                      item={item}
                      className="group flex flex-col gap-2.5"
                    >
                      {/* The frame morphs, not the img: the hover scale of
                          the img must not enter the morph. */}
                      <div
                        data-morph-image=""
                        className={cn(
                          "relative aspect-[4/5] overflow-hidden rounded-[4px]",
                          !item.isAvailable && "opacity-70",
                        )}
                      >
                        <LazyImage
                          src={item.image}
                          alt={item.title}
                          className={cn(
                            "object-cover group-hover:scale-[1.04]",
                            !item.isAvailable && "grayscale",
                          )}
                        />
                        {!item.isAvailable && (
                          <span className="absolute bottom-2.5 left-2.5 rounded-full bg-ink px-2.5 py-1.5 font-mono text-[0.625rem] uppercase tracking-wide text-cream">
                            {t.gallery.unavailableBadge}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-[24px_1fr] gap-1.5 md:grid-cols-[28px_1fr]">
                        <span className="pt-1 font-mono text-[0.625rem] uppercase tracking-wide text-stone">
                          {idx}
                        </span>
                        <div className="flex flex-col gap-0.5">
                          <span className="w-fit font-serif text-[1.125rem] leading-[1.1] md:text-[1.3125rem]">
                            {item.title}
                          </span>
                          <span className="text-xs text-stone">
                            {translateCategory(item.category)}
                          </span>
                        </div>
                      </div>
                    </ItemLink>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
