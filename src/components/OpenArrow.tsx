import { ArrowUpRight } from "lucide-react";

/**
 * Arrow in the corner of a card image: it tells that the card opens a new
 * page. It shows when the parent `group` has hover or keyboard focus. Touch
 * screens have no hover, so the arrow always shows there.
 */
export function OpenArrow() {
  return (
    <span
      aria-hidden="true"
      className="absolute top-4 right-4 flex size-12 -translate-y-2 items-center justify-center rounded-full bg-cream text-forest opacity-0 shadow-[0_8px_24px_rgb(19_53_44/0.25)] transition-[opacity,translate] duration-300 ease-out group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100"
    >
      <ArrowUpRight className="size-5" />
    </span>
  );
}
