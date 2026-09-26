import { useLanguage } from "@/lib/language-context";

type GalleryHeaderProps = {
  count: number;
};

export function GalleryHeader({ count }: GalleryHeaderProps) {
  const { t } = useLanguage();

  return (
    <header className="mx-auto grid max-w-[1440px] grid-cols-1 items-end gap-6 px-5 pb-10 pt-10 md:grid-cols-[minmax(0,1fr)_380px] md:gap-12 md:px-12 md:pb-12 md:pt-14">
      <h1 className="font-serif text-[5.25rem] font-normal leading-[0.8] tracking-[-0.04em] md:text-[12.25rem]">
        {t.gallery.title}{" "}
        <i className="text-[1.75rem] italic leading-none tracking-[-0.01em] text-bronze md:text-[4rem]">
          {count} {t.gallery.pieces}
        </i>
      </h1>
      <p className="hidden text-base leading-relaxed text-ink-soft md:block">
        {t.gallery.pageDescription}
      </p>
    </header>
  );
}
