import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useRef, useState } from "react";
import { ProductInquiry } from "@/components/ProductInquiry";
import { useLanguage } from "@/lib/language-context";
import { splitTitle } from "@/lib/split-title";
import { scrollBehavior } from "@/lib/utils";
import type { GalleryItem } from "@/server/gallery";

type GalleryItemContentProps = {
  item: GalleryItem;
  prevItem: GalleryItem | null;
  nextItem: GalleryItem | null;
  index: number;
  total: number;
};

function TitleParts({
  title,
  className,
}: {
  title: string;
  className?: string;
}) {
  const { prefix, italic } = splitTitle(title);
  return (
    <span className={className}>
      {prefix}
      {italic && (
        <>
          {" "}
          <i className="text-forest">{italic}</i>
        </>
      )}
    </span>
  );
}

export function GalleryItemContent({
  item,
  prevItem,
  nextItem,
  index,
  total,
}: GalleryItemContentProps) {
  const { t } = useLanguage();
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const inquiryRef = useRef<HTMLDivElement>(null);

  const translateCategory = (category: string): string => {
    return (t.categories as Record<string, string>)[category] || category;
  };

  const positionLabel = String(index + 1).padStart(2, "0");

  const openInquiry = () => {
    setInquiryOpen(true);
    requestAnimationFrame(() => {
      inquiryRef.current?.scrollIntoView({
        behavior: scrollBehavior(),
        block: "center",
      });
    });
  };

  return (
    <div className="pb-8 md:pb-16">
      <div className="mx-auto max-w-[1440px]">
        {/* Sub-bar (desktop) */}
        <div className="eyebrow hidden items-center justify-between px-12 py-5 text-stone md:flex">
          <Link
            to="/gallery"
            className="press inline-flex items-center gap-1.5 hover:opacity-75"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            {t.gallery.backToGallery}
          </Link>
          <span>
            {t.nav.gallery.toUpperCase()} /{" "}
            {translateCategory(item.category).toUpperCase()} / {positionLabel}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-10 pb-16 md:grid-cols-2 md:gap-14 md:px-12">
          {/* Image */}
          <div className="relative">
            <img
              src={item.image}
              alt={item.title}
              className="aspect-square w-full object-cover md:rounded-[4px]"
            />
            {/* Mobile overlay controls */}
            <div className="absolute inset-x-4 top-[52px] flex justify-between md:hidden">
              <Link
                to="/gallery"
                aria-label={t.gallery.backToGallery}
                className="press flex h-11 w-11 items-center justify-center rounded-full bg-cream/80 backdrop-blur-md [@media(prefers-reduced-transparency:reduce)]:bg-cream"
              >
                <ArrowLeft className="size-5" aria-hidden="true" />
              </Link>
              <span className="eyebrow flex h-11 items-center rounded-full bg-cream/80 px-3.5 text-ink backdrop-blur-md [@media(prefers-reduced-transparency:reduce)]:bg-cream">
                {positionLabel} / {total}
              </span>
            </div>
          </div>

          {/* Content */}
          <div className="flex flex-col gap-6 px-5 pt-3 md:px-0 md:pt-3">
            <div className="eyebrow flex items-center gap-3">
              <span className="text-bronze-deep">
                {translateCategory(item.category).toUpperCase()}
              </span>
              <span className="flex items-center gap-1.5 text-forest">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${item.isAvailable ? "bg-leaf" : "bg-pebble"}`}
                />
                {item.isAvailable ? t.gallery.available : t.gallery.unavailable}
              </span>
            </div>

            <h1 className="font-serif text-[3rem] font-normal leading-[0.95] tracking-[-0.02em] md:text-[5.75rem] md:leading-[0.9] md:tracking-[-0.03em]">
              <TitleParts title={item.title} />
            </h1>

            <p className="text-[0.9375rem] leading-relaxed text-ink-soft md:text-[1.0625rem] md:leading-[1.65]">
              {item.description}
            </p>

            <div ref={inquiryRef}>
              <ProductInquiry
                item={item}
                open={inquiryOpen}
                onOpenChange={setInquiryOpen}
                toggleClassName="hidden md:flex"
              />
            </div>
          </div>
        </div>

        {/* Prev / Next */}
        <div className="mt-4 hidden grid-cols-2 border-t border-ink/15 md:grid">
          {prevItem ? (
            <Link
              to="/gallery/$id"
              params={{ id: String(prevItem.id) }}
              className="press group flex items-center gap-5 border-r border-ink/15 px-12 py-7 hover:opacity-75"
            >
              <ArrowLeft className="size-6 shrink-0" aria-hidden="true" />
              <img
                src={prevItem.image}
                alt=""
                className="h-16 w-16 rounded-full object-cover"
              />
              <div className="flex flex-col gap-0.5">
                <span className="eyebrow text-stone">
                  {t.gallery.prevLabel}
                </span>
                <span className="font-serif text-[1.75rem] leading-none">
                  <TitleParts title={prevItem.title} />
                </span>
              </div>
            </Link>
          ) : (
            <div />
          )}
          {nextItem ? (
            <Link
              to="/gallery/$id"
              params={{ id: String(nextItem.id) }}
              className="press group flex items-center justify-end gap-5 px-12 py-7 text-right hover:opacity-75"
            >
              <div className="flex flex-col gap-0.5">
                <span className="eyebrow text-stone">
                  {t.gallery.nextLabel}
                </span>
                <span className="font-serif text-[1.75rem] leading-none">
                  <TitleParts title={nextItem.title} />
                </span>
              </div>
              <img
                src={nextItem.image}
                alt=""
                className="h-16 w-16 rounded-full object-cover"
              />
              <ArrowRight className="size-6 shrink-0" aria-hidden="true" />
            </Link>
          ) : (
            <div />
          )}
        </div>
      </div>

      {/* Mobile fixed bottom bar */}
      <div className="fixed inset-x-3 bottom-3.5 z-30 flex gap-2 md:hidden">
        {nextItem ? (
          <Link
            to="/gallery/$id"
            params={{ id: String(nextItem.id) }}
            aria-label={t.gallery.nextLabel}
            className="press flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-ink/20 bg-cream/80 backdrop-blur-xl [@media(prefers-reduced-transparency:reduce)]:bg-cream"
          >
            <ArrowRight className="size-5" aria-hidden="true" />
          </Link>
        ) : (
          <span className="h-14 w-14 shrink-0 rounded-full border border-ink/10 bg-cream/50" />
        )}
        <button
          type="button"
          onClick={openInquiry}
          className="press flex flex-1 items-center justify-center rounded-full bg-forest px-4 text-[0.9375rem] font-medium text-cream"
        >
          {t.modal.interested}
        </button>
      </div>
    </div>
  );
}
