import { createServerFn } from "@tanstack/react-start";
import { getRequest, setResponseHeader } from "@tanstack/react-start/server";
import {
  adminCookie,
  clearAdminCookie,
  isAdminRequest,
  isValidAdminToken,
} from "./auth";
import { getAdjacentItems, getGalleryItem, getGalleryItems } from "./gallery";

export const fetchGalleryItems = createServerFn({ method: "GET" }).handler(() =>
  getGalleryItems(),
);

export const fetchHeroItems = createServerFn({ method: "GET" }).handler(
  async () => {
    try {
      const items = await getGalleryItems();
      return items.filter((item) => item.isAvailable).slice(0, 9);
    } catch (error) {
      console.error("Error fetching hero gallery items:", error);
      return [];
    }
  },
);

/** One gallery item plus its neighbours, or null when the id does not exist. */
export const fetchGalleryItem = createServerFn({ method: "GET" })
  .validator((id: number) => id)
  .handler(async ({ data: id }) => {
    const item = await getGalleryItem(id);
    if (!item) return null;
    const { prev, next, index, total } = await getAdjacentItems(item.id);
    return { item, prevItem: prev, nextItem: next, index, total };
  });

export const getAdminSession = createServerFn({ method: "GET" }).handler(
  () => ({
    isAdmin: isAdminRequest(getRequest()),
  }),
);

export const adminLogin = createServerFn({ method: "POST" })
  .validator((token: string) => token)
  .handler(({ data: token }) => {
    if (!isValidAdminToken(token)) return { ok: false };
    const secure = new URL(getRequest().url).protocol === "https:";
    setResponseHeader("set-cookie", adminCookie(token, secure));
    return { ok: true };
  });

export const adminLogout = createServerFn({ method: "POST" }).handler(() => {
  setResponseHeader("set-cookie", clearAdminCookie());
  return { ok: true };
});
