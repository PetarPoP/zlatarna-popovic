import { Link, useNavigate } from "@tanstack/react-router";
import type { AnchorHTMLAttributes, Ref } from "react";
import { canMorph, morphOpen, rememberItems } from "@/lib/gallery-preview";
import type { GalleryItem } from "@/server/gallery";

type ItemLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  item: GalleryItem;
  ref?: Ref<HTMLAnchorElement>;
};

/**
 * Opens a gallery item in the quick-view modal over the current page.
 * The address bar shows /gallery/$id, so a reload or a shared link opens the full page.
 * On desktop, the card image flies into the dialog: put `data-morph-image`
 * on the image frame.
 */
export function ItemLink({ item, onClick, ...props }: ItemLinkProps) {
  const navigate = useNavigate();

  const options = {
    to: ".",
    search: (prev: Record<string, unknown>) => ({ ...prev, item: item.id }),
    mask: {
      to: "/gallery/$id",
      params: { id: String(item.id) },
      unmaskOnReload: false,
    },
    resetScroll: false,
  } as const;

  return (
    <Link
      {...props}
      {...options}
      data-gallery-item={item.id}
      onClick={(e) => {
        rememberItems(item);
        onClick?.(e);
        const plainClick =
          e.button === 0 &&
          !e.metaKey &&
          !e.ctrlKey &&
          !e.shiftKey &&
          !e.altKey;
        if (e.defaultPrevented || !plainClick || !canMorph()) return;

        // morphOpen navigates; the Link must not navigate too.
        e.preventDefault();
        morphOpen(e.currentTarget, () => navigate(options));
      }}
    />
  );
}
