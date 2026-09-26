import { Link } from "@tanstack/react-router";
import { LazyImage } from "@/components/LazyImage";
import { OpenArrow } from "@/components/OpenArrow";
import { useLanguage } from "@/lib/language-context";
import { SERVICES } from "@/lib/services";

export function SnapShowcase() {
  const { t, language } = useLanguage();

  return (
    <section
      id="about"
      className="bg-forest px-5 py-16 text-cream md:px-12 md:py-[88px]"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-10 flex items-end justify-between gap-6 md:mb-[40px]">
          <h2 className="font-serif text-[2.75rem] font-normal tracking-[-0.02em] md:text-[5.25rem]">
            {t.showcase.headingA}{" "}
            <i className="text-gold">{t.showcase.headingItalic}</i>{" "}
            {t.showcase.headingB}
          </h2>
          <span className="eyebrow hidden text-gold md:inline">
            {t.showcase.eyebrow}
          </span>
        </div>

        <div className="grid gap-10 md:grid-cols-3 md:gap-[24px]">
          {SERVICES.map((service, index) => {
            const text = service.text[language];
            return (
              <Link
                key={service.slug}
                to="/usluge/$slug"
                params={{ slug: service.slug }}
                className="group flex flex-col gap-[18px] outline-none"
              >
                <div className="relative h-[320px] overflow-hidden group-focus-visible:outline-2 group-focus-visible:outline-offset-4 group-focus-visible:outline-gold">
                  <LazyImage
                    src={service.cover}
                    alt={text.title}
                    className="object-cover group-hover:scale-[1.04]"
                  />
                  <span className="pointer-events-none absolute top-[10px] left-4 font-serif text-[4rem] leading-none text-cream italic">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <OpenArrow />
                </div>
                <h3 className="font-serif text-[2.375rem] font-normal">
                  {text.title}
                </h3>
                <p className="text-[0.9375rem] leading-[1.6] text-cream/78">
                  {text.summary}
                </p>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
