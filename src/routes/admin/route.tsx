import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AdminNav } from "@/components/admin/AdminNav";
import { getAdminSession } from "@/server/functions";

export const Route = createFileRoute("/admin")({
  beforeLoad: async () => {
    const { isAdmin } = await getAdminSession();
    if (!isAdmin) throw redirect({ to: "/admin/login" });
  },
  head: () => ({
    meta: [
      { title: "Admin | Zlatarna Popović" },
      { name: "description", content: "Admin panel za upravljanje sadržajem" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  return (
    <div className="min-h-screen bg-cream text-ink lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <AdminNav />
      <main className="min-w-0 p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}
