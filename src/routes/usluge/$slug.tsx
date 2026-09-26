import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Footer } from "@/components/Footer";
import { LazyImage } from "@/components/LazyImage";
import { Navigation } from "@/components/Navigation";
import { OpenArrow } from "@/components/OpenArrow";
import { useLanguage } from "@/lib/language-context";
import { findService, SERVICES, type ServiceBlock } from "@/lib/services";
import { scrollBehavior } from "@/lib/utils";

export const Route = createFileRoute("/usluge/$slug")({
  loader: ({ params }) => {
    const service = findService(params.slug);
    if (!service) throw notFound();
    return service;
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.text.hr.title} | Zlatarna Popović` },
          { name: "description", content: loaderData.text.hr.summary },
          { property: "og:image", content: loaderData.cover },
        ]
      : [{ title: "Nije pronađeno | Zlatarna Popović" }],
  }),
  component: ServicePage,
});

/** The last word of the title in italics, as in the other page headings. */
function Title({ text }: { text: string }) {
  const cut = text.lastIndexOf(" ");
  if (cut < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, cut)} <i className="text-forest">{text.slice(cut + 1)}</i>
    </>
  );
}

function Block({ block }: { block: ServiceBlock }) {
  switch (block.type) {
    case "heading":
      return (
        <h2 className="mx-auto mt-6 w-full max-w-[720px] font-serif text-[2rem] leading-[1.05] font-normal tracking-[-0.02em] md:text-[2.75rem]">
          {block.text}
        </h2>
      );
    case "paragraph":
      return (
        <p className="mx-auto w-full max-w-[720px] text-[1rem] leading-[1.7] text-ink-soft md:text-[1.0625rem]">
          {block.text}
        </p>
      );
    case "quote":
      return (
        <blockquote className="mx-auto my-6 w-full max-w-[880px] border-l-2 border-gold pl-6 font-serif text-[1.875rem] leading-[1.15] tracking-[-0.01em] text-forest italic md:pl-10 md:text-[2.75rem]">
          {block.text}
        </blockquote>
      );
    case "image":
      return (
        <figure className="mx-auto my-4 w-full max-w-[1080px]">
          <div className="aspect-[16/10] overflow-hidden rounded-[4px]">
            <LazyImage
              src={block.src}
              alt={block.caption}
              className="object-cover"
            />
          </div>
          <figcaption className="eyebrow mt-3 text-stone">
            {block.caption}
          </figcaption>
        </figure>
      );
    case "pair":
      return (
        <figure className="mx-auto my-4 w-full max-w-[1080px]">
          <div className="grid grid-cols-2 gap-3 md:gap-5">
            {block.images.map((src) => (
              <div
                key={src}
                className="aspect-[4/5] overflow-hidden rounded-[4px]"
              >
                <LazyImage src={src} alt="" className="object-cover" />
              </div>
            ))}
          </div>
          <figcaption className="eyebrow mt-3 text-stone">
            {block.caption}
          </figcaption>
        </figure>
      );
    case "facts":
      return (
        <dl className="mx-auto grid w-full max-w-[720px] grid-cols-1 border-y border-ink/15 sm:grid-cols-3">
          {block.items.map((fact) => (
            <div
              key={fact.label}
              className="flex flex-col gap-1.5 border-ink/15 py-4 not-last:border-b sm:px-5 sm:not-last:border-r sm:not-last:border-b-0 sm:first:pl-0"
            >
              <dt className="eyebrow text-bronze-deep">{fact.label}</dt>
              <dd className="text-[0.9375rem] text-ink">{fact.value}</dd>
            </div>
          ))}
        </dl>
      );
  }
}

function ServicePage() {
  const service = Route.useLoaderData();
  const { t, language } = useLanguage();
  const text = service.text[language];
  const index = SERVICES.findIndex((s) => s.slug === service.slug);
  const others = SERVICES.filter((s) => s.slug !== service.slug);
  const position = `${String(index + 1).padStart(2, "0")} / ${String(SERVICES.length).padStart(2, "0")}`;

  return (
    <div className="min-h-screen bg-cream text-ink">
      <Navigation />

      <main>
        <article className="mx-auto max-w-[1440px] px-5 pb-20 md:px-12 md:pb-28">
          <div className="eyebrow flex items-center justify-between py-5 text-stone">
            <Link
              to="/"
              hash="about"
              hashScrollIntoView={{ behavior: scrollBehavior() }}
              className="press inline-flex items-center gap-1.5 hover:opacity-75"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              {t.services.back}
            </Link>
            <span>
              {t.services.eyebrow} {position}
            </span>
          </div>

          <header className="mx-auto flex max-w-[1080px] flex-col gap-6 pt-6 pb-10 md:pt-12 md:pb-14">
            <h1 className="font-serif text-[3.25rem] leading-[0.95] font-normal tracking-[-0.02em] md:text-[6.5rem] md:leading-[0.9] md:tracking-[-0.035em]">
              <Title text={text.title} />
            </h1>
            <p className="max-w-[720px] text-[1.125rem] leading-[1.55] text-ink-soft md:text-[1.375rem]">
              {text.lead}
            </p>
          </header>

          <div className="aspect-[4/3] overflow-hidden rounded-[4px] bg-sand md:aspect-[21/9]">
            <img
              src={service.cover}
              alt={text.title}
              fetchPriority="high"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="flex flex-col gap-6 pt-12 md:pt-16">
            {text.body.map((block, i) => (
              // The body is static; its order never changes.
              // biome-ignore lint/suspicious/noArrayIndexKey: static content
              <Block key={i} block={block} />
            ))}
          </div>
        </article>

        <section className="bg-forest px-5 py-16 text-cream md:px-12 md:py-[88px]">
          <div className="mx-auto flex max-w-[1080px] flex-col items-start gap-6 md:flex-row md:items-end md:justify-between">
            <div className="flex max-w-[560px] flex-col gap-4">
              <h2 className="font-serif text-[2.5rem] leading-[1] font-normal tracking-[-0.02em] md:text-[3.75rem]">
                {t.services.ctaTitle}
              </h2>
              <p className="text-[0.9375rem] leading-[1.6] text-cream/78">
                {t.services.ctaText}
              </p>
            </div>
            <Link
              to="/"
              hash="booking"
              hashScrollIntoView={{ behavior: scrollBehavior() }}
              className="press inline-flex shrink-0 items-center gap-2 rounded-full bg-gold px-7 py-4 text-[0.875rem] font-medium text-forest hover:opacity-85"
            >
              {t.services.cta}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="mx-auto max-w-[1440px] px-5 py-16 md:px-12 md:py-[88px]">
          <h2 className="mb-8 font-serif text-[2.25rem] font-normal tracking-[-0.02em] md:mb-10 md:text-[3.5rem]">
            {t.services.more}
          </h2>
          <div className="grid gap-10 md:grid-cols-2 md:gap-6">
            {others.map((other) => {
              const otherText = other.text[language];
              return (
                <Link
                  key={other.slug}
                  to="/usluge/$slug"
                  params={{ slug: other.slug }}
                  className="group flex flex-col gap-4 outline-none"
                >
                  <div className="relative aspect-[16/10] overflow-hidden rounded-[4px] group-focus-visible:outline-2 group-focus-visible:outline-offset-4 group-focus-visible:outline-forest">
                    <LazyImage
                      src={other.cover}
                      alt={otherText.title}
                      className="object-cover group-hover:scale-[1.04]"
                    />
                    <OpenArrow />
                  </div>
                  <h3 className="font-serif text-[2rem] font-normal md:text-[2.375rem]">
                    {otherText.title}
                  </h3>
                  <p className="max-w-[560px] text-[0.9375rem] leading-[1.6] text-ink-soft">
                    {otherText.summary}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
