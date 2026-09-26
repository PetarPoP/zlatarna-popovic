import { createFileRoute } from "@tanstack/react-router";
import { Collections } from "@/components/Collections";
import { BookingPanel } from "@/components/Contact";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { Navigation } from "@/components/Navigation";
import { SnapShowcase } from "@/components/SnapShowcase";
import { fetchHeroItems } from "@/server/functions";

export const Route = createFileRoute("/")({
  loader: () => fetchHeroItems(),
  component: Home,
});

function Home() {
  const items = Route.useLoaderData();

  return (
    <div className="min-h-screen bg-cream text-ink">
      <Navigation />

      <main>
        <Hero items={items} />

        <SnapShowcase />

        <Collections items={items.slice(0, 8)} />
      </main>

      <Footer booking={<BookingPanel />} reserveBottomBar />
    </div>
  );
}
