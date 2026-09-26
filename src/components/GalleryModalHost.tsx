import { useSearch } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { GalleryModal } from "@/components/GalleryModal";
import { getPreview, rememberItems } from "@/lib/gallery-preview";
import { fetchGalleryItem } from "@/server/functions";
import type { GalleryItem } from "@/server/gallery";

type ModalData = NonNullable<Awaited<ReturnType<typeof fetchGalleryItem>>>;

type Shown = {
  item: GalleryItem;
  prevItem: GalleryItem | null;
  nextItem: GalleryItem | null;
  index?: number;
  total?: number;
};

/**
 * Renders the quick-view modal when the URL has `?item=` (set by ItemLink).
 * The modal opens at once with the item the page already shows; neighbours
 * and the position load in the background. After `?item=` goes away, the
 * last item stays on screen until the exit animation is done.
 */
export function GalleryModalHost() {
  const { item: itemId } = useSearch({ strict: false });
  const [cache, setCache] = useState<Record<number, ModalData>>({});
  const [present, setPresent] = useState(false);
  const inFlight = useRef(new Set<number>());
  const openRef = useRef(false);

  const load = useCallback((id: number) => {
    if (inFlight.current.has(id)) return;
    inFlight.current.add(id);
    fetchGalleryItem({ data: id })
      .then((result) => {
        if (!result) return;
        rememberItems(result.item, result.prevItem, result.nextItem);
        setCache((prev) => ({ ...prev, [id]: result }));
      })
      .catch((error) => {
        inFlight.current.delete(id);
        console.error("Error loading gallery item:", error);
      });
  }, []);

  const data = itemId ? cache[itemId] : undefined;

  useEffect(() => {
    if (!itemId) return;
    load(itemId);
    // Load the neighbours too, so prev/next works without a wait.
    if (data?.prevItem) load(data.prevItem.id);
    if (data?.nextItem) load(data.nextItem.id);
  }, [itemId, data, load]);

  const item = itemId ? (data?.item ?? getPreview(itemId)) : null;
  const open = item !== null;
  openRef.current = open;
  if (open && !present) setPresent(true);

  const last = useRef<Shown | null>(null);
  if (item) {
    last.current = {
      item,
      prevItem: data?.prevItem ?? null,
      nextItem: data?.nextItem ?? null,
      index: data?.index,
      total: data?.total,
    };
  }

  if (!present || !last.current) return null;

  return (
    <GalleryModal
      {...last.current}
      open={open}
      onExited={() => {
        // A new item can open before the old exit ends; keep the modal then.
        if (!openRef.current) setPresent(false);
      }}
    />
  );
}
