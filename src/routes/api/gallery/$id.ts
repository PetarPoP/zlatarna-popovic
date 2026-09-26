import { createFileRoute } from "@tanstack/react-router";
import { prisma } from "@/lib/prisma";

// GET /api/gallery/[id] - Fetch single gallery item (public)
async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    const item = await prisma.galleryItem.findUnique({
      where: { id: Number(id) },
      select: {
        id: true,
        title: true,
        description: true,
        category: true,
        image: true,
      },
    });

    if (!item) {
      return Response.json(
        { success: false, error: "Item not found" },
        { status: 404 },
      );
    }

    return Response.json({ success: true, item });
  } catch (error) {
    console.error("Error fetching gallery item:", error);
    return Response.json(
      { success: false, error: "Failed to fetch gallery item" },
      { status: 500 },
    );
  }
}

export const Route = createFileRoute("/api/gallery/$id")({
  server: {
    handlers: {
      GET: ({ request, params }) =>
        GET(request, { params: Promise.resolve(params) }),
    },
  },
});
