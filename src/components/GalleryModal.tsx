import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import {
  AnimatePresence,
  motion,
  type PanInfo,
  useReducedMotion,
} from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Drawer } from "vaul";
import { ProductInquiry } from "@/components/ProductInquiry";
import {
  DESKTOP_QUERY,
  isMorphing,
  morphClose,
  showCardFor,
} from "@/lib/gallery-preview";
import { useLanguage } from "@/lib/language-context";
import { splitTitle } from "@/lib/split-title";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn, momentumSpring, project, spring } from "@/lib/utils";
import type { GalleryItem } from "@/server/gallery";

type GalleryModalProps = {
  /** False while the modal plays its exit; onExited fires when it is done. */
  open: boolean;
  onExited: () => void;
  item: GalleryItem;
  prevItem: GalleryItem | null;
  nextItem: GalleryItem | null;
  /** Position in the gallery; undefined until the neighbours have loaded. */
  index?: number;
  total?: number;
};

/** -1 = came from the previous item, 1 = came from the next item. */
type Direction = -1 | 0 | 1;

type PaneProps = {
  item: GalleryItem;
  prevItem: GalleryItem | null;
  nextItem: GalleryItem | null;
  direction: Direction;
  position: string | null;
  goTo: (target: GalleryItem | null, dir: Direction) => void;
};

const imageVariants = {
  enter: (direction: Direction) => ({
    x: direction === 0 ? 0 : `${direction * 100}%`,
  }),
  center: { x: 0 },
  exit: (direction: Direction) => ({
    x: direction === 0 ? 0 : `${direction * -100}%`,
  }),
};

const textVariants = {
  enter: (direction: Direction) => ({ opacity: 0, x: direction * 24 }),
  center: { opacity: 1, x: 0 },
  exit: (direction: Direction) => ({ opacity: 0, x: direction * -24 }),
};

/**
 * Quick view of a gallery item: a centered dialog on desktop, a bottom sheet
 * (Vaul) on mobile. Both share the swipeable image and the text pane.
 */
export function GalleryModal({
  open,
  onExited,
  item,
  prevItem,
  nextItem,
  index,
  total,
}: GalleryModalProps) {
  const router = useRouter();
  const navigate = useNavigate();
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const [direction, setDirection] = useState<Direction>(0);
  const [morphingOut, setMorphingOut] = useState(false);

  const close = useCallback(() => {
    // The panel flies back into the card it came from: the same path as the
    // opening, in reverse.
    setMorphingOut(true);
    if (!morphClose(item.id, () => router.history.back())) {
      setMorphingOut(false);
      router.history.back();
    }
  }, [router, item.id]);

  const goTo = useCallback(
    (target: GalleryItem | null, dir: Direction) => {
      if (!target) return;
      setDirection(dir);
      navigate({
        to: ".",
        search: (prev) => ({ ...prev, item: target.id }),
        mask: {
          to: "/gallery/$id",
          params: { id: String(target.id) },
          unmaskOnReload: false,
        },
        replace: true,
        resetScroll: false,
      });
    },
    [navigate],
  );

  // A new item can open while the dialog still plays its exit.
  useEffect(() => {
    if (open) setMorphingOut(false);
  }, [open]);

  // The card of the shown item stays hidden behind the dialog. On another
  // item, the old card fades back in and the new one fades out; on a close
  // without a flight, the card fades back in (a flight back puts it in place).
  useEffect(() => {
    showCardFor(open ? item.id : undefined);
  }, [open, item.id]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" && prevItem) goTo(prevItem, -1);
      if (e.key === "ArrowRight" && nextItem) goTo(nextItem, 1);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, prevItem, nextItem, goTo]);

  const position =
    index !== undefined && total !== undefined
      ? `${String(index + 1).padStart(2, "0")} / ${total}`
      : null;

  const pane: PaneProps = {
    item,
    prevItem,
    nextItem,
    direction,
    position,
    goTo,
  };

  return isDesktop ? (
    <DesktopDialog
      open={open}
      onExited={onExited}
      close={close}
      morphingOut={morphingOut}
      pane={pane}
    />
  ) : (
    <MobileSheet open={open} onExited={onExited} close={close} pane={pane} />
  );
}

type ShellProps = {
  open: boolean;
  onExited: () => void;
  close: () => void;
  pane: PaneProps;
};

function DesktopDialog({
  open,
  onExited,
  close,
  morphingOut,
  pane,
}: ShellProps & { morphingOut: boolean }) {
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();
  const { prevItem, nextItem, goTo } = pane;

  // The clicked card flies into this dialog, so the panel starts in place,
  // without its surface (see morphOpen).
  const [morphingIn] = useState(isMorphing);

  const hidden = { opacity: 0, scale: reduceMotion ? 1 : 0.96 };
  // The flight clips and fades the panel back into the card (morphClose).
  const exit = morphingOut ? { opacity: 1 } : hidden;

  const arrowClass =
    "press absolute top-1/2 flex h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full border border-cream/40 text-cream hover:bg-cream/10";

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <AnimatePresence onExitComplete={onExited}>
        {open && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay forceMount asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={spring}
                className="fixed inset-0 z-50 bg-forest/[78%] backdrop-blur-sm"
              />
            </DialogPrimitive.Overlay>

            {/* Full-screen content: the side arrows are inside the dialog, so
                they receive clicks. A click on the empty area closes it. */}
            <DialogPrimitive.Content
              forceMount
              onClick={(e) => {
                if (e.target === e.currentTarget) close();
              }}
              className="fixed inset-0 z-50 flex items-center justify-center px-24 py-6 outline-none"
            >
              <AnimatePresence>
                {prevItem && (
                  <motion.button
                    key="prev"
                    type="button"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => goTo(prevItem, -1)}
                    aria-label={t.gallery.prevLabel}
                    className={`${arrowClass} left-5`}
                  >
                    <ArrowLeft className="size-5" aria-hidden="true" />
                  </motion.button>
                )}
                {nextItem && (
                  <motion.button
                    key="next"
                    type="button"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => goTo(nextItem, 1)}
                    aria-label={t.gallery.nextLabel}
                    className={`${arrowClass} right-5`}
                  >
                    <ArrowRight className="size-5" aria-hidden="true" />
                  </motion.button>
                )}
              </AnimatePresence>

              <motion.div
                initial={morphingIn ? false : hidden}
                animate={{ opacity: 1, scale: 1 }}
                exit={exit}
                transition={spring}
                data-morph-panel=""
                data-morph-item={pane.item.id}
                data-morph={morphingIn ? "fly" : undefined}
                // Positioned, so it paints above the flight layer.
                className="relative grid max-h-[92vh] w-full max-w-[1000px] grid-cols-2 overflow-hidden rounded-[24px] bg-cream shadow-[0_24px_64px_rgb(19_53_44/0.25)]"
              >
                <ImagePane
                  {...pane}
                  className="h-[600px] max-h-[92vh] rounded-l-[24px]"
                />
                <div
                  data-morph-text=""
                  className="relative flex max-h-[92vh] flex-col overflow-y-auto p-10"
                >
                  <DialogPrimitive.Close
                    data-morph-fade=""
                    aria-label={t.modal.close}
                    className="press absolute top-5 right-5 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-ink/20 hover:bg-ink/5"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </DialogPrimitive.Close>
                  <TextPane {...pane} />
                </div>
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}

function MobileSheet({ open, onExited, close, pane }: ShellProps) {
  const { t } = useLanguage();

  return (
    <Drawer.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
      onAnimationEnd={(isOpen) => {
        if (!isOpen) onExited();
      }}
    >
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-forest/60" />
        <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 flex max-h-[94dvh] flex-col rounded-t-[24px] bg-cream outline-none">
          <div className="relative flex h-13 shrink-0 items-center justify-center">
            <Drawer.Handle className="!h-1.5 !w-10 !bg-ink/20" />
            <Drawer.Close
              aria-label={t.modal.close}
              className="press absolute top-1/2 right-3 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-ink/5"
            >
              <X className="size-4" aria-hidden="true" />
            </Drawer.Close>
          </div>
          <div className="overflow-y-auto overscroll-contain px-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <ImagePane
              {...pane}
              className="h-[40dvh] rounded-[18px]"
              showMobileControls
            />
            <div className="flex flex-col px-3 pt-5">
              <TextPane {...pane} />
            </div>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

function ImagePane({
  item,
  prevItem,
  nextItem,
  direction,
  position,
  goTo,
  className,
  showMobileControls,
}: PaneProps & { className?: string; showMobileControls?: boolean }) {
  const { t } = useLanguage();
  const areaRef = useRef<HTMLDivElement>(null);

  // Swipe: choose the target from where the flick is going, not where it was released.
  const handleDragEnd = (_: unknown, info: PanInfo) => {
    const width = areaRef.current?.offsetWidth ?? 300;
    const projected = info.offset.x + project(info.velocity.x);
    if (projected < -width / 3 && nextItem) goTo(nextItem, 1);
    else if (projected > width / 3 && prevItem) goTo(prevItem, -1);
  };

  return (
    <div
      ref={areaRef}
      // The sheet must not take horizontal swipes on the image as a drag.
      data-vaul-no-drag=""
      data-morph-image=""
      className={cn("relative overflow-hidden bg-sand", className)}
    >
      <AnimatePresence initial={false} custom={direction}>
        <motion.img
          key={item.id}
          data-morph-item={item.id}
          src={item.image}
          alt={item.title}
          custom={direction}
          variants={imageVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={momentumSpring}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          // Resist at the ends: nothing more to show in that direction.
          dragElastic={{
            left: nextItem ? 0.9 : 0.12,
            right: prevItem ? 0.9 : 0.12,
          }}
          onDragEnd={handleDragEnd}
          draggable={false}
          className="absolute inset-0 h-full w-full cursor-grab touch-pan-y object-cover active:cursor-grabbing"
        />
      </AnimatePresence>

      {showMobileControls && (
        <div className="eyebrow absolute right-3 bottom-3 flex items-center gap-1 rounded-full bg-cream/85 p-1 text-ink backdrop-blur-md [@media(prefers-reduced-transparency:reduce)]:bg-cream">
          <button
            type="button"
            onClick={() => goTo(prevItem, -1)}
            disabled={!prevItem}
            aria-label={t.gallery.prevLabel}
            className="press flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-30"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
          </button>
          {position && <span className="px-1">{position}</span>}
          <button
            type="button"
            onClick={() => goTo(nextItem, 1)}
            disabled={!nextItem}
            aria-label={t.gallery.nextLabel}
            className="press flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-30"
          >
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

function TextPane({ item, direction, position }: PaneProps) {
  const { t } = useLanguage();
  const { prefix, italic } = splitTitle(item.title);
  const category =
    (t.categories as Record<string, string>)[item.category] || item.category;

  return (
    <div className="flex flex-1 flex-col gap-4">
      {/* Only the item text slides; the actions below stay in place. */}
      <AnimatePresence initial={false} mode="popLayout" custom={direction}>
        <motion.div
          key={item.id}
          custom={direction}
          variants={textVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={spring}
          className="flex flex-col gap-4"
        >
          <span data-morph-fade="" className="eyebrow mt-2 text-bronze-deep">
            {category.toUpperCase()}
            {position && ` · ${position}`}
          </span>

          <DialogPrimitive.Title
            data-morph-fade=""
            className="mr-10 w-fit font-serif text-[2.5rem] leading-[0.92] font-normal tracking-[-0.02em] md:text-[4rem]"
          >
            {prefix}
            {italic && (
              <>
                {" "}
                <i className="text-forest">{italic}</i>
              </>
            )}
          </DialogPrimitive.Title>

          <DialogPrimitive.Description
            data-morph-fade=""
            className="text-[0.9375rem] leading-[1.6] text-ink-soft"
          >
            {item.description}
          </DialogPrimitive.Description>
        </motion.div>
      </AnimatePresence>

      <div data-morph-fade="" className="mt-auto">
        {/* A new key resets the form state for each item. */}
        <ProductInquiry key={item.id} item={item} />
      </div>

      <Link
        data-morph-fade=""
        to="/gallery/$id"
        params={{ id: String(item.id) }}
        className="press inline-flex w-fit items-center gap-1.5 self-start border-b border-ink pb-[3px] text-[0.8125rem] hover:opacity-75"
      >
        {t.modal.openFullPage}
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}
