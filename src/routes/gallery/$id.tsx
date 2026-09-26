import { createFileRoute, notFound } from "@tanstack/react-router";
import { Footer } from "@/components/Footer";
import { GalleryItemContent } from "@/components/GalleryItemContent";
import { Navigation } from "@/components/Navigation";
import { fetchGalleryItem } from "@/server/functions";

export const Route = createFileRoute("/gallery/$id")({
  loader: async ({ params }) => {
    const id = Number(params.id);
    const data = Number.isInteger(id)
      ? await fetchGalleryItem({ data: id })
      : null;
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.item.title} | Zlatarna Popović` },
          { name: "description", content: loaderData.item.description },
          { property: "og:image", content: loaderData.item.image },
        ]
      : [{ title: "Nije pronađeno | Zlatarna Popović" }],
  }),
  component: GalleryItemPage,
});

function GalleryItemPage() {
  const { item, prevItem, nextItem, index, total } = Route.useLoaderData();

  return (
    <div className="min-h-screen bg-cream text-ink">
      <Navigation />

      <main>
        <GalleryItemContent
          item={item}
          prevItem={prevItem}
          nextItem={nextItem}
          index={index}
          total={total}
        />
      </main>

      <Footer reserveBottomBar />
    </div>
  );
}
