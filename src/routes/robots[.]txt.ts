import { createFileRoute } from "@tanstack/react-router";

// GET /robots.txt - Points crawlers at the sitemap and keeps them out of admin.
function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const body = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/

Sitemap: ${origin}/sitemap.xml
`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}

export const Route = createFileRoute("/robots.txt")({
  server: { handlers: { GET: ({ request }) => GET(request) } },
});
