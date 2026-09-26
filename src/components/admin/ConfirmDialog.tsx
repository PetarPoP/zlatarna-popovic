import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type ReactNode, useCallback, useRef, useState } from "react";

type ConfirmOptions = {
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
};

type PendingConfirm = ConfirmOptions & {
  resolve: (value: boolean) => void;
};

/**
 * Renders a styled confirmation dialog in place of `confirm()`. Returns a
 * `confirm(options)` function resolving to `true`/`false`, and the dialog
 * element to render once anywhere in the tree.
 */
export function useConfirm(): [
  (options: ConfirmOptions) => Promise<boolean>,
  ReactNode,
] {
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  const cached = useRef<PendingConfirm | null>(null);
  if (pending) cached.current = pending;

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setPending({ ...options, resolve });
    });
  }, []);

  const close = useCallback((value: boolean) => {
    setPending((current) => {
      current?.resolve(value);
      return null;
    });
  }, []);

  const prefersReducedMotion = useReducedMotion();
  const current = pending ?? cached.current;

  const element = (
    <DialogPrimitive.Root
      open={!!pending}
      onOpenChange={(next) => {
        if (!next) close(false);
      }}
    >
      <AnimatePresence>
        {pending && current && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-50 bg-ink/40"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              />
            </DialogPrimitive.Overlay>
            <DialogPrimitive.Content
              asChild
              forceMount
              aria-describedby={
                current.description ? "confirm-dialog-description" : undefined
              }
              className="fixed inset-0 z-50 flex items-center justify-center p-5"
            >
              <motion.div
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.96 }
                }
                animate={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: 1, scale: 1 }
                }
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.96 }
                }
                transition={{ type: "spring", bounce: 0, duration: 0.3 }}
                className="w-full max-w-sm rounded-2xl bg-paper p-6"
              >
                <DialogPrimitive.Title className="font-serif text-2xl leading-tight">
                  {current.title}
                </DialogPrimitive.Title>
                {current.description && (
                  <DialogPrimitive.Description
                    id="confirm-dialog-description"
                    className="mt-2 text-sm leading-relaxed text-stone"
                  >
                    {current.description}
                  </DialogPrimitive.Description>
                )}
                <div className="mt-6 flex gap-2">
                  <button
                    type="button"
                    onClick={() => close(false)}
                    className="press flex-1 rounded-full border border-ink/20 py-[13px] text-[0.8125rem]"
                  >
                    {current.cancelLabel ?? "Odustani"}
                  </button>
                  <button
                    type="button"
                    onClick={() => close(true)}
                    className="press flex-1 rounded-full bg-rust py-[13px] text-[0.8125rem] font-medium text-cream"
                  >
                    {current.confirmLabel ?? "Obriši"}
                  </button>
                </div>
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );

  return [confirm, element];
}
