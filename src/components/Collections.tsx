import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { ItemLink } from "@/components/ItemLink";
import { LazyImage } from "@/components/LazyImage";
import { useLanguage } from "@/lib/language-context";
import type { GalleryItem } from "@/server/gallery";

export function Collections({ items }: { items: GalleryItem[] }) {
  const { t } = useLanguage();

  return (
    <section
      id="collections"
      className="bg-cream px-5 py-16 text-ink md:px-12 md:py-24"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-10 flex items-end justify-between gap-6 md:mb-[40px]">
          <h2 className="font-serif text-[3.25rem] leading-[0.95] font-normal tracking-[-0.02em] md:text-[5.25rem]">
            {t.gallery.title}
          </h2>
          <Link
            to="/gallery"
            className="press hidden shrink-0 items-center gap-1.5 border-b border-ink pb-1 text-[0.875rem] hover:opacity-75 md:inline-flex"
          >
            {t.gallery.viewAllArrow}
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="py-12 text-center text-stone">
            {t.gallery.noResults}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-[20px]">
            {items.map((item, index) => (
              <ItemLink
                key={item.id}
                item={item}
                className="group flex flex-col gap-[10px]"
              >
                {/* The frame morphs, not the img: the hover scale of the
                    img must not enter the morph. */}
                <div
                  data-morph-image=""
                  className="relative aspect-square overflow-hidden rounded-[4px] bg-sand"
                >
                  <LazyImage
                    src={item.image}
                    alt={item.title}
                    className="object-cover group-hover:scale-[1.04]"
                  />
                </div>
                <div className="flex items-baseline justify-between gap-[10px]">
                  <h3 className="font-serif text-[1.3125rem] leading-[1.1] font-normal">
                    {item.title}
                  </h3>
                  <span className="shrink-0 font-mono text-[0.625rem] text-stone">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
              </ItemLink>
            ))}
          </div>
        )}

        <div className="mt-10 md:hidden">
          <Link
            to="/gallery"
            className="press inline-flex items-center gap-1.5 border-b border-ink pb-1 text-[0.875rem] hover:opacity-75"
          >
            {t.gallery.viewAllArrow}
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
