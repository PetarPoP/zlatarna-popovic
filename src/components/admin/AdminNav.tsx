import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { adminLogout } from "@/server/functions";

const navItems = [
  { label: "Pregled", href: "/admin" as const },
  {
    label: "Rezervacije",
    href: "/admin/appointments" as const,
    badgeKey: "pending" as const,
  },
  {
    label: "Upiti",
    href: "/admin/inquiries" as const,
    badgeKey: "unread" as const,
  },
  { label: "Galerija", href: "/admin/gallery" as const },
];

type Badges = {
  pending: number;
  unread: number;
};

export function AdminNav() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const navigate = useNavigate();
  const [badges, setBadges] = useState<Badges>({ pending: 0, unread: 0 });

  const handleLogout = async () => {
    await adminLogout();
    await navigate({ to: "/admin/login" });
  };

  useEffect(() => {
    let cancelled = false;

    const fetchBadges = async () => {
      try {
        const response = await fetch("/api/admin/stats");
        const result = await response.json();
        if (!cancelled && result.success) {
          setBadges({
            pending: result.stats.appointments.pending,
            unread: result.stats.inquiries.unread,
          });
        }
      } catch (error) {
        console.error("Error fetching admin badges:", error);
      }
    };

    fetchBadges();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <aside className="sticky top-0 z-40 flex flex-col gap-4 bg-forest px-4 py-4 text-cream lg:h-screen lg:gap-7 lg:px-4 lg:py-7">
      <div className="flex items-center justify-between lg:block lg:px-2.5">
        <div className="flex items-baseline gap-2.5">
          <span className="font-serif text-3xl italic leading-none lg:text-[2.25rem]">
            ZP
          </span>
          <span className="eyebrow text-gold">ADMIN</span>
        </div>
        <div className="flex items-center gap-4 text-xs text-cream/60 lg:hidden">
          <Link
            to="/"
            className="press inline-flex items-center gap-1 hover:text-cream"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Stranica
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="press cursor-pointer hover:text-cream"
          >
            Odjava
          </button>
        </div>
      </div>

      <nav className="-mx-4 scroller-x flex gap-1 px-4 text-sm lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
        {navItems.map((item) => {
          const isActive =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href);
          const badgeCount = item.badgeKey ? badges[item.badgeKey] : undefined;

          return (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                "press flex shrink-0 items-center justify-between gap-3 whitespace-nowrap rounded-xl px-3 py-2.5",
                isActive
                  ? "bg-cream/10 text-cream"
                  : "text-cream/75 hover:bg-cream/5 hover:text-cream",
              )}
            >
              {item.label}
              {!!badgeCount && (
                <span className="rounded-full bg-gold px-2 py-0.5 text-[0.6875rem] text-forest">
                  {badgeCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto hidden flex-col items-start gap-2 px-3 text-[0.8125rem] text-cream/60 lg:flex">
        <Link
          to="/"
          className="press inline-flex items-center gap-1 hover:text-cream"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Povratak na stranicu
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="press cursor-pointer hover:text-cream"
        >
          Odjava
        </button>
      </div>
    </aside>
  );
}
