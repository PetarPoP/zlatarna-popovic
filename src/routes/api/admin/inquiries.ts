import { createFileRoute } from "@tanstack/react-router";
import { prisma } from "@/lib/prisma";

// GET /api/admin/inquiries - Fetch all inquiries
async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const unreadOnly = searchParams.get("unread") === "true";

    const where = unreadOnly ? { isRead: false } : {};

    const inquiries = await prisma.inquiry.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    return Response.json({ success: true, inquiries });
  } catch (error) {
    console.error("Error fetching inquiries:", error);
    return Response.json(
      { success: false, error: "Failed to fetch inquiries" },
      { status: 500 },
    );
  }
}

// PATCH /api/admin/inquiries - Mark inquiry as read/unread
async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, isRead } = body;

    if (id === undefined || isRead === undefined) {
      return Response.json(
        { success: false, error: "Missing id or isRead" },
        { status: 400 },
      );
    }

    const inquiry = await prisma.inquiry.update({
      where: { id: Number(id) },
      data: { isRead: Boolean(isRead) },
    });

    return Response.json({ success: true, inquiry });
  } catch (error) {
    console.error("Error updating inquiry:", error);
    return Response.json(
      { success: false, error: "Failed to update inquiry" },
      { status: 500 },
    );
  }
}

// DELETE /api/admin/inquiries - Delete inquiry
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

    await prisma.inquiry.delete({
      where: { id: Number(id) },
    });

    return Response.json({ success: true });
  } catch (error) {
    console.error("Error deleting inquiry:", error);
    return Response.json(
      { success: false, error: "Failed to delete inquiry" },
      { status: 500 },
    );
  }
}

export const Route = createFileRoute("/api/admin/inquiries")({
  server: {
    handlers: {
      GET: ({ request }) => GET(request),
      PATCH: ({ request }) => PATCH(request),
      DELETE: ({ request }) => DELETE(request),
    },
  },
});
