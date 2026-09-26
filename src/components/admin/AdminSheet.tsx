import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  AnimatePresence,
  motion,
  useDragControls,
  useReducedMotion,
} from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia("(min-width: 64rem)");
    setIsDesktop(mql.matches);
    const handleChange = (event: MediaQueryListEvent) =>
      setIsDesktop(event.matches);
    mql.addEventListener("change", handleChange);
    return () => mql.removeEventListener("change", handleChange);
  }, []);

  return isDesktop;
}

type AdminSheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Classes for the static `lg:` panel wrapper. */
  desktopClassName?: string;
  /** Classes for the mobile bottom-sheet content, applied below the grab handle. */
  mobileClassName?: string;
};

/**
 * Below `lg`: a draggable Radix Dialog bottom sheet with Escape, focus trap,
 * and drag-to-dismiss. At `lg` and up: a plain inline panel, no dialog.
 */
export function AdminSheet({
  open,
  onClose,
  title,
  children,
  desktopClassName,
  mobileClassName,
}: AdminSheetProps) {
  const isDesktop = useIsDesktop();
  const prefersReducedMotion = useReducedMotion();
  const dragControls = useDragControls();
  const sheetRef = useRef<HTMLDivElement>(null);

  // Keep the last open content around while the sheet animates closed, so it
  // does not go blank mid-exit when the caller clears its selection.
  const [cached, setCached] = useState({ title, children });
  useEffect(() => {
    if (open) setCached({ title, children });
  }, [open, title, children]);

  if (isDesktop) {
    if (!open) return null;
    return <aside className={desktopClassName}>{children}</aside>;
  }

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-40 bg-ink/40"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              />
            </DialogPrimitive.Overlay>
            <DialogPrimitive.Content
              asChild
              forceMount
              aria-describedby={undefined}
            >
              <motion.div
                ref={sheetRef}
                drag="y"
                dragControls={dragControls}
                dragListener={false}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0.05, bottom: 1 }}
                onDragEnd={(_event, info) => {
                  const sheetHeight =
                    sheetRef.current?.offsetHeight ?? window.innerHeight;
                  const projected =
                    info.offset.y +
                    ((info.velocity.y / 1000) * 0.998) / (1 - 0.998);
                  if (projected > sheetHeight * 0.5) onClose();
                }}
                initial={prefersReducedMotion ? { opacity: 0 } : { y: "100%" }}
                animate={prefersReducedMotion ? { opacity: 1 } : { y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { y: "100%" }}
                transition={{ type: "spring", bounce: 0, duration: 0.35 }}
                className={cn(
                  "fixed inset-x-0 bottom-0 z-50 max-h-[88vh] overflow-y-auto rounded-t-2xl border-t border-ink/12 bg-paper",
                  mobileClassName,
                )}
              >
                <div
                  className="-mx-6 flex cursor-grab touch-none justify-center pb-1 pt-2 active:cursor-grabbing"
                  onPointerDown={(event) => dragControls.start(event)}
                >
                  <span className="h-1 w-10 rounded-full bg-ink/20" />
                </div>
                <DialogPrimitive.Title className="sr-only">
                  {cached.title}
                </DialogPrimitive.Title>
                {cached.children}
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}
