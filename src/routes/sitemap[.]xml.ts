import { createFileRoute } from "@tanstack/react-router";
import { prisma } from "@/lib/prisma";
import { SERVICES } from "@/lib/services";

type SitemapEntry = { path: string; lastmod?: Date; priority: string };

// GET /sitemap.xml - Public pages, service articles and gallery items.
// URLs use the request's origin, so the sitemap is right on any domain.
async function GET(request: Request) {
  const origin = new URL(request.url).origin;

  const entries: SitemapEntry[] = [
    { path: "/", priority: "1.0" },
    { path: "/gallery", priority: "0.8" },
    ...SERVICES.map((service) => ({
      path: `/usluge/${service.slug}`,
      priority: "0.7",
    })),
  ];

  try {
    const items = await prisma.galleryItem.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      select: { id: true, updatedAt: true },
    });
    for (const item of items) {
      entries.push({
        path: `/gallery/${item.id}`,
        lastmod: item.updatedAt,
        priority: "0.5",
      });
    }
  } catch (error) {
    // Still serve the static pages if the database is unreachable.
    console.error("Error fetching gallery items for sitemap:", error);
  }

  const urls = entries
    .map(({ path, lastmod, priority }) =>
      [
        "  <url>",
        `    <loc>${origin}${path}</loc>`,
        lastmod ? `    <lastmod>${lastmod.toISOString()}</lastmod>` : null,
        `    <priority>${priority}</priority>`,
        "  </url>",
      ]
        .filter(Boolean)
        .join("\n"),
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}

export const Route = createFileRoute("/sitemap.xml")({
  server: { handlers: { GET: ({ request }) => GET(request) } },
});
