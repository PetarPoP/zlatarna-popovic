import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "motion/react";
import { useRef, useState } from "react";
import { useLanguage } from "@/lib/language-context";
import { cn, scrollBehavior, spring } from "@/lib/utils";

type NavItem = {
  label: string;
  href: string;
  isPage?: boolean;
};

export function Logo({ accent = "forest" }: { accent?: "forest" | "gold" }) {
  return (
    <span className="font-serif text-[1.375rem] leading-none md:text-2xl">
      Zlatarna{" "}
      <i className={accent === "gold" ? "text-gold" : "text-forest"}>Popović</i>
    </span>
  );
}

/** Circle that the mobile menu grows out of: centred on the menu button. */
type RevealCircle = { x: number; y: number; radius: number };

export function Navigation() {
  const [isOpen, setIsOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [circle, setCircle] = useState<RevealCircle | null>(null);
  const lastScrollY = useRef(0);
  // Scroll to run after the menu has closed, so the page is not locked.
  const pendingScroll = useRef<(() => void) | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const { scrollY } = useScroll();
  const reduceMotion = useReducedMotion();
  const pathname = useLocation({ select: (location) => location.pathname });
  const navigate = useNavigate();
  const { language, setLanguage, t } = useLanguage();

  const isHomePage = pathname === "/";
  const hash = (id: string) => (isHomePage ? `#${id}` : `/#${id}`);

  const navItems: NavItem[] = [
    { label: t.nav.about, href: hash("about") },
    { label: t.nav.collections, href: hash("collections") },
    { label: t.nav.gallery, href: "/gallery", isPage: true },
    { label: t.nav.contact, href: hash("contact") },
  ];

  useMotionValueEvent(scrollY, "change", (latest: number) => {
    const delta = latest - lastScrollY.current;
    lastScrollY.current = latest;
    setScrolled(latest > 8);
    if (latest < 80) {
      setHidden(false);
    } else if (delta > 6) {
      setHidden(true);
    } else if (delta < -6) {
      setHidden(false);
    }
  });

  const openMenu = () => {
    const rect = menuButtonRef.current?.getBoundingClientRect();
    if (rect) {
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );
      setCircle({ x, y, radius });
    }
    setIsOpen(true);
  };

  const scrollToSection = (targetId: string) => {
    if (isHomePage) {
      document
        .getElementById(targetId)
        ?.scrollIntoView({ behavior: scrollBehavior() });
      return;
    }
    navigate({
      to: "/",
      hash: targetId,
      hashScrollIntoView: { behavior: scrollBehavior() },
    });
  };

  const handleHashNavigation = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
  ) => {
    e.preventDefault();
    const targetId = href.replace(/^\/?#/, "");
    if (isOpen) {
      pendingScroll.current = () => scrollToSection(targetId);
      setIsOpen(false);
    } else {
      scrollToSection(targetId);
    }
  };

  const isActive = (item: NavItem) =>
    item.isPage && pathname.startsWith(item.href);
  const bookHref = hash("booking");

  const circleAt = (radius: number) =>
    circle ? `circle(${radius}px at ${circle.x}px ${circle.y}px)` : undefined;
  const menuHidden =
    reduceMotion || !circle ? { opacity: 0 } : { clipPath: circleAt(0) };
  const menuShown =
    reduceMotion || !circle
      ? { opacity: 1 }
      : { clipPath: circleAt(circle.radius) };

  return (
    <>
      <motion.nav
        animate={{ y: hidden && !isOpen ? "-100%" : "0%" }}
        transition={spring}
        className={cn(
          "sticky top-0 z-50 bg-cream/70 text-ink backdrop-blur-xl backdrop-saturate-150 transition-shadow duration-300 [@media(prefers-contrast:more)]:border-b [@media(prefers-contrast:more)]:border-ink [@media(prefers-reduced-transparency:reduce)]:bg-cream",
          // Scroll edge: a soft shadow only when content passes under the bar.
          scrolled &&
            "shadow-[0_1px_0_rgb(29_26_22/0.06),0_10px_24px_-14px_rgb(29_26_22/0.25)]",
        )}
      >
        <div className="mx-auto flex h-[var(--nav-height)] max-w-[1440px] items-center justify-between px-5 md:px-12">
          <Link to="/" aria-label="Zlatarna Popović" className="press">
            <Logo />
          </Link>

          <div className="hidden items-center gap-8 text-[0.8125rem] md:flex">
            {navItems.map((item) =>
              item.isPage ? (
                <Link
                  key={item.href}
                  to={item.href}
                  className={cn(
                    "press pb-0.5 hover:opacity-75",
                    isActive(item) && "border-b border-ink",
                  )}
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => handleHashNavigation(e, item.href)}
                  className="press pb-0.5 hover:opacity-75"
                >
                  {item.label}
                </a>
              ),
            )}
          </div>

          <div className="hidden items-center gap-[18px] text-[0.8125rem] md:flex">
            <fieldset className="eyebrow m-0 flex items-center gap-1 border-0 p-0">
              <legend className="sr-only">Language</legend>
              <button
                type="button"
                onClick={() => setLanguage("hr")}
                className={cn(
                  "press cursor-pointer",
                  language === "hr" ? "text-ink" : "text-stone hover:text-ink",
                )}
                aria-pressed={language === "hr"}
              >
                HR
              </button>
              <span className="text-stone">/</span>
              <button
                type="button"
                onClick={() => setLanguage("en")}
                className={cn(
                  "press cursor-pointer",
                  language === "en" ? "text-ink" : "text-stone hover:text-ink",
                )}
                aria-pressed={language === "en"}
              >
                EN
              </button>
            </fieldset>
            <a
              href={bookHref}
              onClick={(e) => handleHashNavigation(e, bookHref)}
              className="press rounded-full bg-forest px-5 py-[11px] text-cream hover:opacity-85"
            >
              {t.nav.book}
            </a>
          </div>

          <button
            ref={menuButtonRef}
            type="button"
            onClick={openMenu}
            aria-label={t.nav.menu}
            aria-expanded={isOpen}
            className="press flex h-11 w-11 cursor-pointer flex-col items-center justify-center gap-[5px] rounded-full border border-ink/20 md:hidden"
          >
            <span className="h-[1.5px] w-4 bg-ink" />
            <span className="h-[1.5px] w-4 bg-ink" />
          </button>
        </div>
      </motion.nav>

      <DialogPrimitive.Root open={isOpen} onOpenChange={setIsOpen}>
        <AnimatePresence
          onExitComplete={() => {
            pendingScroll.current?.();
            pendingScroll.current = null;
          }}
        >
          {isOpen && (
            <DialogPrimitive.Portal forceMount>
              {/* Radix locks page scroll through the overlay; the menu covers it. */}
              <DialogPrimitive.Overlay
                forceMount
                className="fixed inset-0 z-[59] md:hidden"
              />
              <DialogPrimitive.Content
                forceMount
                asChild
                aria-describedby={undefined}
                // Return focus to the menu button without a scroll jump.
                onCloseAutoFocus={(e) => {
                  e.preventDefault();
                  menuButtonRef.current?.focus({ preventScroll: true });
                }}
              >
                <motion.div
                  initial={menuHidden}
                  animate={menuShown}
                  exit={menuHidden}
                  transition={{ type: "spring", bounce: 0, duration: 0.5 }}
                  className="fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-forest text-cream outline-none md:hidden"
                >
                  <DialogPrimitive.Title className="sr-only">
                    {t.nav.menu}
                  </DialogPrimitive.Title>
                  <div className="flex h-[var(--nav-height)] shrink-0 items-center justify-between px-5">
                    <Link
                      to="/"
                      onClick={() => setIsOpen(false)}
                      className="press"
                    >
                      <Logo accent="gold" />
                    </Link>
                    <DialogPrimitive.Close
                      aria-label={t.nav.closeMenu}
                      className="press flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-cream/30 text-lg"
                    >
                      ×
                    </DialogPrimitive.Close>
                  </div>

                  <nav className="flex flex-col px-5 pt-10">
                    {navItems.map((item, i) => {
                      const active = isActive(item);
                      const className = cn(
                        "press flex items-baseline justify-between border-b border-cream/15 py-3.5 font-serif text-[3.25rem] leading-none",
                        active && "italic text-gold",
                      );
                      const content = (
                        <>
                          {item.label}
                          <span
                            className={cn(
                              "eyebrow not-italic",
                              !active && "text-gold",
                            )}
                          >
                            {String(i + 1).padStart(2, "0")}
                          </span>
                        </>
                      );
                      return (
                        <motion.div
                          key={item.href}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ ...spring, delay: 0.08 + i * 0.03 }}
                        >
                          {item.isPage ? (
                            <Link
                              to={item.href}
                              onClick={() => setIsOpen(false)}
                              className={className}
                            >
                              {content}
                            </Link>
                          ) : (
                            <a
                              href={item.href}
                              onClick={(e) =>
                                handleHashNavigation(e, item.href)
                              }
                              className={className}
                            >
                              {content}
                            </a>
                          )}
                        </motion.div>
                      );
                    })}
                  </nav>

                  <div className="mt-auto flex flex-col gap-4 px-5 pt-10 pb-7">
                    <div className="flex gap-2 text-[0.8125rem]">
                      {(["hr", "en"] as const).map((lang) => (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => setLanguage(lang)}
                          aria-pressed={language === lang}
                          className={cn(
                            "press cursor-pointer rounded-full px-4 py-2.5",
                            language === lang
                              ? "bg-cream text-forest"
                              : "border border-cream/30",
                          )}
                        >
                          {lang === "hr" ? t.nav.hrvatski : t.nav.english}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-col gap-1 text-sm text-cream/75">
                      <span>{t.contact.address}</span>
                      <a href="tel:+38763330632">+387 63 330 632</a>
                      <span>{t.footer.hoursShort}</span>
                    </div>
                    <a
                      href={bookHref}
                      onClick={(e) => handleHashNavigation(e, bookHref)}
                      className="press rounded-full bg-gold p-4 text-center text-[0.9375rem] font-medium text-forest"
                    >
                      {t.nav.book}
                    </a>
                  </div>
                </motion.div>
              </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
          )}
        </AnimatePresence>
      </DialogPrimitive.Root>
    </>
  );
}
