import { createFileRoute, Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { hr } from "date-fns/locale";
import { ArrowRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/")({
  head: () => ({ meta: [{ title: "Admin | Zlatarna Popović" }] }),
  component: AdminDashboard,
});

type Stats = {
  appointments: {
    total: number;
    pending: number;
    today: number;
  };
  inquiries: {
    total: number;
    unread: number;
  };
  gallery: {
    total: number;
  };
};

type Appointment = {
  id: number;
  name: string;
  email: string;
  service: string;
  appointmentDate: string;
  appointmentTime: string;
  status: string;
  createdAt: string;
};

type Inquiry = {
  id: number;
  name: string;
  email: string;
  message: string;
  isRead: boolean;
  createdAt: string;
};

const serviceLabels: Record<string, string> = {
  consultation: "Konzultacija",
  engraving: "Graviranje",
  repair: "Popravak",
  custom: "Izrada po narudžbi",
  appraisal: "Procjena vrijednosti",
};

const statusLabels: Record<string, string> = {
  pending: "Na čekanju",
  confirmed: "Potvrđeno",
  completed: "Završeno",
  cancelled: "Otkazano",
};

const statusChip: Record<string, { bg: string; bar: string; fg: string }> = {
  pending: { bg: "bg-gold/15", bar: "border-gold", fg: "text-gold-deep" },
  confirmed: { bg: "bg-forest/10", bar: "border-forest", fg: "text-forest" },
  completed: { bg: "bg-sand", bar: "border-pebble", fg: "text-stone" },
  cancelled: { bg: "bg-rust/10", bar: "border-rust", fg: "text-rust" },
};

const scheduleSlots = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
];

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentInquiries, setRecentInquiries] = useState<Inquiry[]>([]);
  const [todayAppointments, setTodayAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const todayIso = new Date().toISOString().split("T")[0];
        const [statsRes, apptRes] = await Promise.all([
          fetch("/api/admin/stats"),
          fetch(`/api/admin/appointments?date=${todayIso}`),
        ]);
        const statsResult = await statsRes.json();
        const apptResult = await apptRes.json();

        if (statsResult.success) {
          setStats(statsResult.stats);
          setRecentInquiries(statsResult.recent.inquiries);
        } else {
          setHasError(true);
        }

        if (apptResult.success) {
          setTodayAppointments(apptResult.appointments);
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
        setHasError(true);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const todayLabel = useMemo(
    () =>
      format(new Date(), "EEEE, d. MMMM yyyy.", { locale: hr }).toUpperCase(),
    [],
  );

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "jutro";
    if (hour < 18) return "dan";
    return "večer";
  }, []);

  const slotAppointments = useMemo(() => {
    const map = new Map<string, Appointment>();
    for (const apt of todayAppointments) {
      const time = format(new Date(apt.appointmentTime), "HH:mm");
      map.set(time, apt);
    }
    return map;
  }, [todayAppointments]);

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-forest border-t-transparent motion-reduce:animate-none" />
      </div>
    );
  }

  if (hasError || !stats) {
    return (
      <div className="rounded-2xl border border-ink/12 bg-paper p-8 text-center text-stone">
        Greška pri učitavanju podataka. Provjerite vezu s bazom podataka.
      </div>
    );
  }

  const statCards = [
    {
      title: "Danas rezervacije",
      value: stats.appointments.today,
      sub: "termina",
      href: "/admin/appointments",
      filled: false,
    },
    {
      title: "Na čekanju",
      value: stats.appointments.pending,
      sub: "rezervacija",
      href: "/admin/appointments?status=pending",
      filled: true,
    },
    {
      title: "Nepročitano upita",
      value: stats.inquiries.unread,
      sub: "upita",
      href: "/admin/inquiries?unread=true",
      filled: true,
    },
    {
      title: "Galerija stavke",
      value: stats.gallery.total,
      sub: "stavki",
      href: "/admin/gallery",
      filled: false,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow text-stone">{todayLabel}</span>
          <h1 className="mt-1 font-serif text-5xl leading-none sm:text-[3.5rem]">
            Dobro <i className="text-forest">{greeting}.</i>
          </h1>
        </div>
        <Link
          to="/admin/gallery"
          className="press self-start rounded-full border border-ink/20 px-[18px] py-[11px] text-[0.8125rem] hover:bg-ink/5"
        >
          + Nova stavka galerije
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {statCards.map((card) => (
          <Link
            key={card.title}
            to={card.href}
            className={cn(
              "press flex flex-col gap-1.5 rounded-2xl border p-4 sm:p-5",
              card.filled
                ? "border-forest bg-forest text-cream hover:bg-forest-soft"
                : "border-ink/12 bg-paper text-ink hover:border-ink/25",
            )}
          >
            <span
              className={cn(
                "text-[0.8125rem]",
                card.filled ? "opacity-75" : "text-stone",
              )}
            >
              {card.title}
            </span>
            <span className="flex items-baseline gap-2">
              <span className="font-serif text-4xl leading-none sm:text-[3.5rem]">
                {card.value}
              </span>
              <span
                className={cn(
                  "text-[0.8125rem]",
                  card.filled ? "opacity-70" : "text-stone",
                )}
              >
                {card.sub}
              </span>
            </span>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <div className="flex min-h-0 flex-col rounded-2xl border border-ink/12 bg-paper">
          <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
            <span className="font-serif text-2xl">Današnji raspored</span>
            <Link
              to="/admin/appointments"
              className="inline-flex items-center gap-1 text-[0.8125rem] text-stone hover:text-ink"
            >
              Sve rezervacije
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="flex flex-col px-5 py-2">
            {scheduleSlots.map((time) => {
              const apt = slotAppointments.get(time);
              const chip = apt ? statusChip[apt.status] : null;
              return (
                <div
                  key={time}
                  className="grid min-h-[34px] grid-cols-[56px_1fr] items-center gap-3 border-b border-dashed border-ink/8"
                >
                  <span className="font-mono text-[0.6875rem] text-stone">
                    {time}
                  </span>
                  {apt && chip && (
                    <div
                      className={cn(
                        "flex items-center justify-between rounded-[10px] border-l-[3px] px-3 py-1.5 text-[0.8125rem]",
                        chip.bg,
                        chip.bar,
                      )}
                    >
                      <span>
                        <b className="font-medium">{apt.name}</b> ·{" "}
                        {serviceLabels[apt.service] || apt.service}
                      </span>
                      <span className={cn("text-[0.6875rem]", chip.fg)}>
                        {statusLabels[apt.status]}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
            {todayAppointments.length === 0 && (
              <p className="py-6 text-center text-sm text-stone">
                Nema termina za danas
              </p>
            )}
          </div>
        </div>

        <div className="flex min-h-0 flex-col rounded-2xl border border-ink/12 bg-paper">
          <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
            <span className="font-serif text-2xl">Nedavni upiti</span>
            <Link
              to="/admin/inquiries"
              className="inline-flex items-center gap-1 text-[0.8125rem] text-stone hover:text-ink"
            >
              Prikaži sve
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          {recentInquiries.length === 0 ? (
            <p className="py-6 text-center text-sm text-stone">Nema upita</p>
          ) : (
            recentInquiries.map((inq) => (
              <div
                key={inq.id}
                className="grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-3 border-b border-ink/8 px-5 py-3.5 last:border-b-0"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-forest font-serif text-[1.0625rem] text-cream">
                  {getInitials(inq.name)}
                </span>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span
                    className={cn(
                      "flex items-center gap-1.5 text-sm",
                      !inq.isRead && "font-medium",
                    )}
                  >
                    {inq.name}
                    {!inq.isRead && (
                      <span className="h-[7px] w-[7px] rounded-full bg-gold" />
                    )}
                  </span>
                  <span className="truncate text-[0.8125rem] text-stone">
                    {inq.message}
                  </span>
                </div>
                <span className="font-mono text-[0.6875rem] text-stone">
                  {format(new Date(inq.createdAt), "d. MMM", { locale: hr })}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
