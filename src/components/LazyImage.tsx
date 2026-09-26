type LazyImageProps = {
  src: string;
  alt: string;
  className?: string;
};

/**
 * Native lazy image over a sand placeholder. The parent sets the size (aspect
 * ratio or fixed height), so the image never shifts the layout.
 */
export function LazyImage({ src, alt, className = "" }: LazyImageProps) {
  return (
    <div className="relative h-full w-full bg-sand">
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        className={`absolute inset-0 h-full w-full transition-[scale] duration-500 ${className}`}
      />
    </div>
  );
}
