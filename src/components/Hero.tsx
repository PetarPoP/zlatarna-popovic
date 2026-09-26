import { Link } from "@tanstack/react-router";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { ItemLink } from "@/components/ItemLink";
import { useLanguage } from "@/lib/language-context";
import type { GalleryItem } from "@/server/gallery";

const PILL_RINGS =
  "https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=800&q=80";
const PILL_EARRINGS =
  "https://images.unsplash.com/photo-1629224316810-9d8805b95e76?auto=format&fit=crop&w=800&q=80";
const PILL_WATCHES =
  "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=900&q=80";

type HeroContent = {
  line1Before: string;
  line1Italic: string;
  line2Before: string;
  line2After: string;
  line3Before: string;
  line3Italic: string;
};

const CONTENT: Record<"hr" | "en", HeroContent> = {
  hr: {
    line1Before: "Prstenje,",
    line1Italic: "ogrlice,",
    line2Before: "naušnice",
    line2After: "i satovi",
    line3Before: "ručno,",
    line3Italic: "od 1990.",
  },
  en: {
    line1Before: "Rings,",
    line1Italic: "necklaces,",
    line2Before: "earrings",
    line2After: "and watches",
    line3Before: "handmade,",
    line3Italic: "since 1990.",
  },
};

type HeroImageSlotProps = {
  pool: GalleryItem[];
  fallbackSrc: string;
  className: string;
  priority?: boolean;
  intervalMs: number;
  delayMs: number;
};

function HeroImageSlot({
  pool,
  fallbackSrc,
  className,
  priority,
  intervalMs,
  delayMs,
}: HeroImageSlotProps) {
  const prefersReducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  // The image before the change: it stays opaque under the new image until
  // the new one has faded in.
  const [under, setUnder] = useState<GalleryItem | null>(null);
  const indexRef = useRef(index);
  indexRef.current = index;
  // Hero makes a new pool array on each render; the timer must not restart.
  const poolRef = useRef(pool);
  poolRef.current = pool;
  const pausedRef = useRef(false);
  const slotRef = useRef<HTMLAnchorElement>(null);
  const hasItems = pool.length > 0;

  useEffect(() => {
    if (!hasItems || pool.length <= 1 || prefersReducedMotion) return;
    let intervalId: ReturnType<typeof setInterval> | undefined;
    // Hidden: the item is in the dialog, and the flight back needs it here.
    const advance = () => {
      if (pausedRef.current || slotRef.current?.style.visibility === "hidden")
        return;
      const items = poolRef.current;
      setUnder(items[indexRef.current % items.length]);
      setIndex((i) => (i + 1) % pool.length);
    };
    const startTimeout = setTimeout(() => {
      advance();
      intervalId = setInterval(advance, intervalMs);
    }, delayMs);
    return () => {
      clearTimeout(startTimeout);
      if (intervalId) clearInterval(intervalId);
    };
  }, [hasItems, pool.length, prefersReducedMotion, intervalMs, delayMs]);

  const current = hasItems ? pool[index % pool.length] : null;
  const next = hasItems ? pool[(index + 1) % pool.length] : null;

  // Load the next image before its turn, so it does not fade in empty.
  useEffect(() => {
    if (next) new Image().src = next.image;
  }, [next]);
  const pause = () => {
    pausedRef.current = true;
  };
  const resume = () => {
    pausedRef.current = false;
  };
  const imageClass =
    "absolute inset-0 h-full w-full object-cover transition-transform duration-[600ms] group-hover:scale-[1.03]";
  // The slot fades in once on first paint. It is plain CSS, so it runs from the
  // server HTML and does not wait for hydration. Rotations fade in the motion
  // layer below; this element stays mounted, so the CSS fade does not repeat.
  // transition-none: duration-700 would also give every property a 700ms
  // transition, and the visibility change after a flight back (hidden ->
  // visible) would then keep one frame hidden.
  const slotClass = `group relative overflow-hidden rounded-full animate-in fade-in duration-700 ease-out transition-none ${className}`;
  // Above the fold: load at once, so the fade does not show an empty pill.
  const loading = "eager";
  const fetchPriority = priority ? "high" : "auto";

  if (!current) {
    return (
      <span aria-hidden="true" className={slotClass}>
        <img
          src={fallbackSrc}
          alt=""
          loading={loading}
          fetchPriority={fetchPriority}
          className={imageClass}
        />
      </span>
    );
  }

  return (
    <ItemLink
      item={current}
      aria-label={current.title}
      ref={slotRef}
      // The whole slot flies into the dialog: its pill corners are here.
      data-morph-image=""
      className={slotClass}
      // Hold the image still while the user points at it or focuses it.
      onMouseEnter={pause}
      onMouseLeave={resume}
      onFocus={pause}
      onBlur={resume}
    >
      {/* The new image fades in on top of the old one, which stays opaque
          under it and goes away when the fade ends. Two images that fade at
          once let the page show through. The fade is a CSS animation: it
          ends on the base opacity. A motion fade wrote opacity 0 back for
          one frame at the end, and the old image showed through. */}
      {[under, current].map((shown) =>
        shown && (shown === current || shown.id !== current.id) ? (
          <span
            key={shown.id}
            className={`absolute inset-0 ${
              shown === current && under
                ? "animate-in fade-in duration-800 ease-in-out"
                : ""
            }`}
            onAnimationEnd={
              shown === current
                ? (e) => {
                    if (e.target === e.currentTarget) setUnder(null);
                  }
                : undefined
            }
          >
            <img
              src={shown.image}
              alt=""
              loading={loading}
              fetchPriority={fetchPriority}
              className={imageClass}
            />
          </span>
        ) : null,
      )}
    </ItemLink>
  );
}

function distributeIntoSlots(
  items: GalleryItem[],
): [GalleryItem[], GalleryItem[], GalleryItem[]] {
  const slots: [GalleryItem[], GalleryItem[], GalleryItem[]] = [[], [], []];
  items.forEach((item, i) => {
    slots[i % 3].push(item);
  });
  return slots;
}

export function Hero({ items = [] }: { items?: GalleryItem[] }) {
  const { t, language } = useLanguage();
  const content = CONTENT[language];
  const [slot1, slot2, slot3] = distributeIntoSlots(items.slice(0, 9));
  const label = `${content.line1Before} ${content.line1Italic} ${content.line2Before} ${content.line2After} ${content.line3Before} ${content.line3Italic}`;

  return (
    <section className="relative flex min-h-[calc(100dvh-var(--nav-height))] flex-col bg-cream text-ink">
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-center px-5 pt-7 pb-28 md:px-12 md:pt-16 md:pb-[72px]">
        <h1
          aria-label={label}
          // @container: the mobile type size follows the width of the heading.
          className="@container m-0 font-serif leading-none font-normal tracking-[-0.03em] md:tracking-[-0.035em]"
        >
          {/* Mobile: five stacked lines (design M1), with the three images on
              the first three lines. The widest line fills the width: about 5em
              in Croatian and 5.3em in English, where the last line wraps. The
              images scale with the type (em), as on desktop. */}
          <span
            aria-hidden="true"
            className={`flex flex-col gap-[0.07em] md:hidden ${
              language === "en"
                ? "text-[length:min(7rem,calc(100cqw/5.35))]"
                : "text-[length:min(7rem,calc(100cqw/5.1))]"
            }`}
          >
            <span className="flex items-center gap-[0.17em]">
              {content.line1Before}
              <HeroImageSlot
                pool={slot1}
                fallbackSrc={PILL_RINGS}
                className="h-[0.8em] w-[1.53em] shrink-0"
                intervalMs={7000}
                delayMs={7000}
              />
            </span>
            <span className="flex items-center gap-[0.17em]">
              <i className="text-forest">{content.line1Italic}</i>
              <HeroImageSlot
                pool={slot3}
                fallbackSrc={PILL_WATCHES}
                className="h-[0.8em] w-[1.53em] shrink-0"
                intervalMs={8000}
                delayMs={10000}
              />
            </span>
            <span className="flex items-center gap-[0.17em]">
              {content.line2Before}
              <HeroImageSlot
                pool={slot2}
                fallbackSrc={PILL_EARRINGS}
                className="h-[0.8em] w-[1.53em] shrink-0"
                intervalMs={7500}
                delayMs={8500}
              />
            </span>
            <span>{content.line2After}</span>
            <span>
              {content.line3Before}{" "}
              <i className="text-bronze">{content.line3Italic}</i>
            </span>
          </span>

          {/* Desktop: three lines; image sizes scale with the type (em) so the
              composition keeps the design proportions at every width. The block
              is centered as a unit, lines stay left-aligned as in the design. */}
          <span
            aria-hidden="true"
            className={`mx-auto hidden w-fit flex-col gap-[0.04em] md:flex ${
              // The widest English line is about 10.3em, the Croatian one 8em:
              // English gets a smaller size, so both fill the same width.
              language === "en"
                ? "text-[clamp(64px,8.7vw,128px)]"
                : "text-[clamp(84px,11.2vw,164px)]"
            }`}
          >
            <span className="flex items-center gap-[0.19em] whitespace-nowrap">
              {content.line1Before}
              <HeroImageSlot
                pool={slot1}
                fallbackSrc={PILL_RINGS}
                className="h-[0.8em] w-[1.89em] shrink-0"
                priority
                intervalMs={7000}
                delayMs={7000}
              />
              <i className="text-forest">{content.line1Italic}</i>
            </span>
            <span className="flex items-center gap-[0.19em] pl-[0.81em] whitespace-nowrap">
              {content.line2Before}
              <HeroImageSlot
                pool={slot2}
                fallbackSrc={PILL_EARRINGS}
                className="h-[0.8em] w-[1.5em] shrink-0"
                intervalMs={7500}
                delayMs={8500}
              />
              {content.line2After}
            </span>
            <span className="flex items-center gap-[0.19em] whitespace-nowrap">
              {content.line3Before}{" "}
              <i className="text-bronze">{content.line3Italic}</i>
              <HeroImageSlot
                pool={slot3}
                fallbackSrc={PILL_WATCHES}
                className="h-[0.8em] w-[2.3em] shrink-0"
                intervalMs={8000}
                delayMs={10000}
              />
            </span>
          </span>
        </h1>

        <p className="mt-6 text-[0.9375rem] leading-[1.6] text-ink-soft md:hidden">
          {t.hero.description}
        </p>

        <div className="mt-14 hidden grid-cols-12 items-end gap-5 md:grid">
          <p className="col-span-5 m-0 text-[1rem] leading-[1.6] text-ink-soft lg:col-span-4">
            {t.hero.description}
          </p>
          <div className="col-span-7 col-start-6 flex justify-end gap-3 lg:col-span-6 lg:col-start-7">
            <a
              href="#collections"
              className="press rounded-full bg-ink px-7 py-4 text-[0.875rem] text-cream hover:opacity-75"
            >
              {t.hero.cta}
            </a>
            <a
              href="#contact"
              className="press rounded-full border border-ink px-7 py-4 text-[0.875rem] hover:opacity-75"
            >
              {t.hero.ctaSalon}
            </a>
          </div>
        </div>
      </div>

      <div className="fixed inset-x-3 bottom-3.5 z-40 flex gap-2 rounded-full bg-forest/85 p-2 shadow-[0_8px_24px_rgb(19_53_44/0.25)] backdrop-blur-xl backdrop-saturate-150 md:hidden [@media(prefers-reduced-transparency:reduce)]:bg-forest">
        <Link
          to="/gallery"
          className="press flex-1 rounded-full py-3.5 text-center text-[0.875rem] text-cream hover:opacity-85"
        >
          {t.hero.barGallery}
        </Link>
        <a
          href="#booking"
          className="press flex-[1.4] rounded-full bg-gold py-3.5 text-center text-[0.875rem] font-medium text-forest hover:opacity-85"
        >
          {t.hero.barBook}
        </a>
      </div>
    </section>
  );
}
