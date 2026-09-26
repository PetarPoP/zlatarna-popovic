import { createFileRoute } from "@tanstack/react-router";
import { prisma } from "@/lib/prisma";

// GET /api/admin/gallery - Fetch all gallery items
async function GET() {
  try {
    const items = await prisma.galleryItem.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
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

// POST /api/admin/gallery - Create new gallery item
async function POST(request: Request) {
  try {
    const body = await request.json();
    const { title, description, category, image, sortOrder, isAvailable } =
      body;

    if (!title || !description || !category || !image) {
      return Response.json(
        { success: false, error: "Missing required fields" },
        { status: 400 },
      );
    }

    const item = await prisma.galleryItem.create({
      data: {
        title,
        description,
        category,
        image,
        sortOrder: sortOrder ?? 0,
        isAvailable: isAvailable ?? true,
      },
    });

    return Response.json({ success: true, item });
  } catch (error) {
    console.error("Error creating gallery item:", error);
    return Response.json(
      { success: false, error: "Failed to create gallery item" },
      { status: 500 },
    );
  }
}

// PATCH /api/admin/gallery - Update gallery item
async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, title, description, category, image, sortOrder, isAvailable } =
      body;

    if (!id) {
      return Response.json(
        { success: false, error: "Missing id" },
        { status: 400 },
      );
    }

    const data: Record<string, unknown> = {};
    if (title !== undefined) data.title = title;
    if (description !== undefined) data.description = description;
    if (category !== undefined) data.category = category;
    if (image !== undefined) data.image = image;
    if (sortOrder !== undefined) data.sortOrder = sortOrder;
    if (isAvailable !== undefined) data.isAvailable = isAvailable;

    const item = await prisma.galleryItem.update({
      where: { id: Number(id) },
      data,
    });

    return Response.json({ success: true, item });
  } catch (error) {
    console.error("Error updating gallery item:", error);
    return Response.json(
      { success: false, error: "Failed to update gallery item" },
      { status: 500 },
    );
  }
}

// DELETE /api/admin/gallery - Delete gallery item
async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return Response.json(
        { success: false, error: "Missing id" },
        { status: 400 },
      );
    }

    await prisma.galleryItem.delete({
      where: { id: Number(id) },
    });

    return Response.json({ success: true });
  } catch (error) {
    console.error("Error deleting gallery item:", error);
    return Response.json(
      { success: false, error: "Failed to delete gallery item" },
      { status: 500 },
    );
  }
}

export const Route = createFileRoute("/api/admin/gallery")({
  server: {
    handlers: {
      GET: () => GET(),
      POST: ({ request }) => POST(request),
      PATCH: ({ request }) => PATCH(request),
      DELETE: ({ request }) => DELETE(request),
    },
  },
});
