import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { useLanguage } from "@/lib/language-context";
import { scrollBehavior } from "@/lib/utils";

type FooterProps = {
  /** Booking panel rendered inside the footer on the homepage. */
  booking?: ReactNode;
  /** Adds room at the bottom on mobile for a page's fixed bottom bar. */
  reserveBottomBar?: boolean;
};

/** Client-side link to a section of the homepage (no full page load). */
function SectionLink({
  section,
  className,
  children,
}: {
  section: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      to="/"
      hash={section}
      hashScrollIntoView={{ behavior: scrollBehavior() }}
      className={className}
    >
      {children}
    </Link>
  );
}

function InfoColumns({ className }: { className?: string }) {
  const { t } = useLanguage();

  return (
    <>
      <div className={className}>
        <span className="eyebrow text-gold">{t.footer.salon}</span>
        <span>
          {t.footer.addressLine1}
          <br />
          {t.footer.addressLine2}
        </span>
      </div>
      <div className={className}>
        <span className="eyebrow text-gold">{t.footer.workingHours}</span>
        <span>
          {t.footer.weekdaysLong}
          <br />
          {t.footer.saturdayLong}
        </span>
      </div>
      <div className={className}>
        <span className="eyebrow text-gold">{t.footer.contactUs}</span>
        <span>
          <a href="tel:+38763330632">+387 63 330 632</a>
          <br />
          <a href="mailto:info@zlatarna-popovic.ba">info@zlatarna-popovic.ba</a>
        </span>
      </div>
      <div className={className}>
        <span className="eyebrow text-gold">{t.footer.navigation}</span>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <SectionLink section="collections" className="hover:opacity-75">
            {t.nav.collections}
          </SectionLink>
          <Link to="/gallery" className="hover:opacity-75">
            {t.nav.gallery}
          </Link>
          <SectionLink section="contact" className="hover:opacity-75">
            {t.nav.contact}
          </SectionLink>
        </div>
      </div>
    </>
  );
}

function Wordmark({ large }: { large: boolean }) {
  const { t } = useLanguage();

  return (
    <div
      className="relative overflow-hidden"
      style={{
        height: large
          ? "clamp(120px, 20vw, 250px)"
          : "clamp(110px, 16vw, 200px)",
        marginTop: large ? "clamp(40px, 5vw, 64px)" : "48px",
      }}
    >
      <span
        aria-hidden="true"
        className="absolute top-0 left-1/2 -translate-x-1/2 whitespace-nowrap font-serif italic leading-[0.8] tracking-[-0.04em] text-forest-deep select-none"
        style={{
          fontSize: large
            ? "clamp(150px, 33vw, 420px)"
            : "clamp(140px, 27vw, 340px)",
        }}
      >
        Popović
      </span>
      <div className="eyebrow absolute right-0 bottom-[22px] left-0 flex justify-between gap-4 text-cream/60">
        <span>© 2026 Zlatarna Popović</span>
        <span>{t.footer.rights.replace(/\.$/, "")}</span>
      </div>
    </div>
  );
}

export function Footer({ booking, reserveBottomBar }: FooterProps) {
  const { t } = useLanguage();
  const column = "flex flex-col gap-1.5";
  const barSpace = reserveBottomBar ? "pb-24 md:pb-0" : "";

  if (booking) {
    return (
      <footer
        id="contact"
        className={`overflow-hidden bg-forest px-5 pt-16 text-cream md:px-12 md:pt-[88px] ${barSpace}`}
      >
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-12 grid items-end gap-10 lg:grid-cols-[7fr_5fr] lg:gap-16">
            <h2 className="m-0 font-serif text-[3.25rem] leading-[0.95] font-normal tracking-[-0.02em] md:text-[5.25rem]">
              {t.footer.bookTitleA}{" "}
              <i className="text-gold">{t.footer.bookTitleB}</i>{" "}
              {t.footer.bookTitleC}
            </h2>
            <div className="grid grid-cols-2 gap-6 text-sm text-cream/78">
              <InfoColumns className={column} />
            </div>
          </div>
          <div id="booking" className="scroll-mt-28">
            {booking}
          </div>
          <Wordmark large />
        </div>
      </footer>
    );
  }

  return (
    <footer
      className={`overflow-hidden bg-forest px-5 pt-14 text-cream md:px-12 ${barSpace}`}
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="grid grid-cols-2 items-start gap-6 text-sm text-cream/78 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
          <InfoColumns className={column} />
          <SectionLink
            section="booking"
            className="press col-span-2 inline-flex items-center gap-2 justify-self-start rounded-full bg-gold px-[26px] py-[15px] font-medium text-forest hover:opacity-85 lg:col-span-1"
          >
            {t.footer.bookCta}
            <ArrowRight className="size-4" aria-hidden="true" />
          </SectionLink>
        </div>
        <Wordmark large={false} />
      </div>
    </footer>
  );
}
