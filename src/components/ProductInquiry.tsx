import { ArrowRight, Loader2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/language-context";
import { cn, momentumSpring, spring } from "@/lib/utils";
import type { GalleryItem } from "@/server/gallery";

type ProductInquiryProps = {
  item: GalleryItem;
  className?: string;
  toggleClassName?: string;
  /** Controlled open state; falls back to internal state when omitted. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

type FormData = {
  name: string;
  email: string;
  phone: string;
  message: string;
};

type FormStatus = "idle" | "loading" | "success" | "error";

export function ProductInquiry({
  item,
  className,
  toggleClassName,
  open,
  onOpenChange,
}: ProductInquiryProps) {
  const { t } = useLanguage();
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = open ?? internalOpen;
  const setIsOpen = (value: boolean | ((prev: boolean) => boolean)) => {
    const next = typeof value === "function" ? value(isOpen) : value;
    setInternalOpen(next);
    onOpenChange?.(next);
  };
  const [formStatus, setFormStatus] = useState<FormStatus>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [formData, setFormData] = useState<FormData>({
    name: "",
    email: "",
    phone: "",
    message: "",
  });

  // Height of the panel content. The panel animates to it, so the swap from
  // the form to the success card does not jump.
  const contentRef = useRef<HTMLDivElement>(null);
  const [contentHeight, setContentHeight] = useState<number>();
  useEffect(() => {
    const el = contentRef.current;
    if (!isOpen || !el) return;
    const observer = new ResizeObserver(([entry]) =>
      setContentHeight(entry.borderBoxSize[0].blockSize),
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      setContentHeight(undefined);
    };
  }, [isOpen]);

  const translateCategory = (category: string): string => {
    return (t.categories as Record<string, string>)[category] || category;
  };

  const isFormValid =
    formData.name.trim() !== "" &&
    formData.email.trim() !== "" &&
    formData.message.trim() !== "";

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormStatus("loading");
    setErrorMessage("");

    try {
      const response = await fetch("/api/product-inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          productTitle: item.title,
          productCategory: item.category,
          productImage: item.image,
        }),
      });

      const result = await response.json();

      if (result.success) {
        setFormStatus("success");
        setFormData({ name: "", email: "", phone: "", message: "" });
      } else {
        setFormStatus("error");
        setErrorMessage(result.error || t.contact.errorMessage);
      }
    } catch {
      setFormStatus("error");
      setErrorMessage(t.contact.errorMessage);
    }
  };

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        className={cn(
          "press flex cursor-pointer items-center justify-between rounded-full px-6 py-[18px] text-[0.9375rem] font-medium",
          isOpen
            ? "border border-forest/30 bg-transparent text-forest hover:bg-forest/5"
            : "bg-forest text-cream hover:opacity-90",
          toggleClassName,
        )}
      >
        {isOpen ? t.modal.hideInquiry : t.modal.interested}
        {/* The arrow turns to point up when the form is open. */}
        <ArrowRight
          aria-hidden="true"
          className={cn(
            "size-4 transition-transform duration-200 ease-out",
            isOpen && "-rotate-90",
          )}
        />
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: contentHeight ?? "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={spring}
            className="overflow-hidden"
          >
            <div ref={contentRef} className="relative">
              <AnimatePresence initial={false} mode="popLayout">
                {formStatus === "success" ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={spring}
                    className="flex origin-top flex-col gap-2.5 rounded-[20px] bg-forest p-7 text-cream"
                  >
                    <motion.span
                      initial={{ opacity: 0, scale: 0.5 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ ...momentumSpring, delay: 0.1 }}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-gold text-lg text-forest"
                    >
                      ✓
                    </motion.span>
                    <span className="font-serif text-[2rem] leading-none">
                      {t.modal.successTitlePrefix}{" "}
                      <i className="text-gold">{t.modal.successTitleItalic}</i>
                    </span>
                    <span className="text-sm text-cream/78">
                      {t.modal.successMessage}
                    </span>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    exit={{ opacity: 0, transition: { duration: 0.15 } }}
                    onSubmit={handleSubmit}
                    className="flex flex-col gap-3.5 rounded-[20px] border border-ink/12 bg-paper p-6"
                  >
                    <div className="flex items-center gap-3 rounded-xl bg-sand p-2.5">
                      <img
                        src={item.image}
                        alt=""
                        className="h-10 w-10 rounded-lg object-cover"
                      />
                      <div className="flex flex-col text-[0.8125rem]">
                        <span className="eyebrow text-stone">
                          {t.modal.article}
                        </span>
                        <span>
                          {item.title} · {translateCategory(item.category)}
                        </span>
                      </div>
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        required
                        placeholder={`${t.contact.nameLabel} *`}
                        className="rounded-xl border border-ink/18 bg-white px-4 py-[13px] text-sm text-ink outline-none transition-colors focus:border-ink/40"
                      />
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        required
                        placeholder={`${t.contact.emailPlaceholder} *`}
                        className="rounded-xl border border-ink/18 bg-white px-4 py-[13px] text-sm text-ink outline-none transition-colors focus:border-ink/40"
                      />
                    </div>

                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      placeholder={`${t.contact.phoneLabel} ${t.modal.optional}`}
                      className="rounded-xl border border-ink/18 bg-white px-4 py-[13px] text-sm text-ink outline-none transition-colors focus:border-ink/40"
                    />

                    <textarea
                      name="message"
                      value={formData.message}
                      onChange={handleInputChange}
                      required
                      rows={3}
                      placeholder={t.modal.messagePlaceholder}
                      className="resize-none rounded-xl border border-ink/18 bg-white px-4 py-[13px] text-sm text-ink outline-none transition-colors focus:border-ink/40"
                    />

                    {formStatus === "error" && (
                      <div className="rounded-xl bg-rust/10 p-3 text-sm text-rust">
                        {errorMessage}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={!isFormValid || formStatus === "loading"}
                      className="press flex cursor-pointer items-center justify-center gap-2 rounded-full bg-gold px-4 py-[15px] text-sm font-medium text-forest hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {formStatus === "loading" ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />
                          {t.modal.sending}
                        </>
                      ) : (
                        <>
                          {t.modal.sendInquiry}
                          <ArrowRight className="size-4" aria-hidden="true" />
                        </>
                      )}
                    </button>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
