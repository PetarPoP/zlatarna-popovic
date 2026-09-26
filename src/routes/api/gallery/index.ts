import { createFileRoute } from "@tanstack/react-router";
import { prisma } from "@/lib/prisma";

// GET /api/gallery - Fetch all gallery items (public)
async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");

    const where = category ? { category } : {};

    const items = await prisma.galleryItem.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        title: true,
        description: true,
        category: true,
        image: true,
        isAvailable: true,
      },
    });

    return Response.json({ success: true, items });
  } catch (error) {
    console.error("Error fetching gallery items:", error);
    return Response.json(
      { success: false, error: "Failed to fetch gallery items" },
      { status: 500 },
    );
  }
}

export const Route = createFileRoute("/api/gallery/")({
  server: {
    handlers: {
      GET: ({ request }) => GET(request),
    },
  },
});
