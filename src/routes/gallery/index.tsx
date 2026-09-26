import { createFileRoute } from "@tanstack/react-router";
import { Footer } from "@/components/Footer";
import { GalleryGrid } from "@/components/GalleryGrid";
import { GalleryHeader } from "@/components/GalleryHeader";
import { Navigation } from "@/components/Navigation";
import { fetchGalleryItems } from "@/server/functions";

export const Route = createFileRoute("/gallery/")({
  loader: () => fetchGalleryItems(),
  head: () => ({
    meta: [
      { title: "Galerija | Zlatarna Popović" },
      {
        name: "description",
        content: "Pregledajte našu kolekciju finog nakita i satova.",
      },
    ],
  }),
  component: GalleryPage,
});

function GalleryPage() {
  const galleryItems = Route.useLoaderData();

  return (
    <div className="min-h-screen bg-cream text-ink">
      <Navigation />

      <main>
        <GalleryHeader count={galleryItems.length} />
        <GalleryGrid items={galleryItems} />
      </main>

      <Footer />
    </div>
  );
}
