import { createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import { hr } from "date-fns/locale";
import { Suspense, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AdminSheet } from "@/components/admin/AdminSheet";
import { useConfirm } from "@/components/admin/ConfirmDialog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/appointments")({
  validateSearch: (search: Record<string, unknown>): { status?: string } =>
    typeof search.status === "string" ? { status: search.status } : {},
  head: () => ({ meta: [{ title: "Admin | Zlatarna Popović" }] }),
  component: AppointmentsPage,
});

type Appointment = {
  id: number;
  name: string;
  email: string;
  phone: string;
  appointmentDate: string;
  appointmentTime: string;
  service: string;
  notes: string | null;
  status: string;
  createdAt: string;
};

const statusLabels: Record<string, string> = {
  pending: "Na čekanju",
  confirmed: "Potvrđeno",
  completed: "Završeno",
  cancelled: "Otkazano",
};

const statusChip: Record<string, { bg: string; fg: string }> = {
  pending: { bg: "bg-gold/20", fg: "text-gold-deep" },
  confirmed: { bg: "bg-forest/12", fg: "text-forest" },
  completed: { bg: "bg-sand", fg: "text-stone" },
  cancelled: { bg: "bg-rust/12", fg: "text-rust" },
};

const serviceLabels: Record<string, string> = {
  consultation: "Konzultacija",
  engraving: "Graviranje",
  repair: "Popravak",
  custom: "Izrada po narudžbi",
  appraisal: "Procjena vrijednosti",
};

const tabs = [
  { key: "all", label: "Sve" },
  { key: "pending", label: "Na čekanju" },
  { key: "confirmed", label: "Potvrđeno" },
  { key: "completed", label: "Završeno" },
  { key: "cancelled", label: "Otkazano" },
];

function AppointmentsPageContent() {
  const initialStatus = Route.useSearch().status || "all";

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [confirm, confirmDialog] = useConfirm();

  const fetchAppointments = async () => {
    try {
      const response = await fetch("/api/admin/appointments");
      const result = await response.json();
      if (result.success) {
        setAppointments(result.appointments);
      } else {
        setHasError(true);
      }
    } catch (error) {
      console.error("Error fetching appointments:", error);
      setHasError(true);
      toast.error("Greška pri učitavanju rezervacija");
    } finally {
      setIsLoading(false);
    }
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: fetch once on mount
  useEffect(() => {
    fetchAppointments();
  }, []);

  const handleStatusChange = async (id: number, newStatus: string) => {
    try {
      const response = await fetch("/api/admin/appointments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: newStatus }),
      });

      const result = await response.json();
      if (result.success) {
        setAppointments((prev) =>
          prev.map((apt) =>
            apt.id === id ? { ...apt, status: newStatus } : apt,
          ),
        );
        toast.success("Status ažuriran");
      } else {
        toast.error("Greška pri ažuriranju statusa");
      }
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Greška pri ažuriranju statusa");
    }
  };

  const handleDelete = async (id: number) => {
    if (
      !(await confirm({
        title: "Obriši rezervaciju?",
        description: "Ova radnja se ne može poništiti.",
      }))
    )
      return;

    try {
      const response = await fetch(`/api/admin/appointments?id=${id}`, {
        method: "DELETE",
      });

      const result = await response.json();
      if (result.success) {
        setAppointments((prev) => prev.filter((apt) => apt.id !== id));
        if (selectedId === id) setSelectedId(null);
        toast.success("Rezervacija obrisana");
      } else {
        toast.error("Greška pri brisanju rezervacije");
      }
    } catch (error) {
      console.error("Error deleting appointment:", error);
      toast.error("Greška pri brisanju rezervacije");
    }
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: appointments.length };
    for (const apt of appointments) {
      c[apt.status] = (c[apt.status] || 0) + 1;
    }
    return c;
  }, [appointments]);

  const filteredAppointments = useMemo(() => {
    const list =
      statusFilter === "all"
        ? appointments
        : appointments.filter((a) => a.status === statusFilter);
    return [...list].sort((a, b) => {
      const dateDiff =
        new Date(b.appointmentDate).getTime() -
        new Date(a.appointmentDate).getTime();
      if (dateDiff !== 0) return dateDiff;
      return (
        new Date(b.appointmentTime).getTime() -
        new Date(a.appointmentTime).getTime()
      );
    });
  }, [appointments, statusFilter]);

  const selected = appointments.find((a) => a.id === selectedId) || null;

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-forest border-t-transparent motion-reduce:animate-none" />
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="rounded-2xl border border-ink/12 bg-paper p-8 text-center text-stone">
        Greška pri učitavanju rezervacija. Provjerite vezu s bazom podataka.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-6">
      <div className="flex min-w-0 flex-col gap-5">
        <h1 className="font-serif text-4xl leading-none sm:text-[3.5rem]">
          Rezervacije
        </h1>

        <div className="flex flex-wrap gap-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={cn(
                "press flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[0.8125rem]",
                statusFilter === tab.key
                  ? "border-forest bg-forest text-cream"
                  : "border-ink/20 bg-transparent text-ink hover:bg-ink/5",
              )}
            >
              {tab.label}
              <span className="opacity-60">{counts[tab.key] || 0}</span>
            </button>
          ))}
        </div>

        <div className="overflow-hidden rounded-2xl border border-ink/12 bg-paper">
          <div className="hidden grid-cols-[110px_minmax(0,1fr)_minmax(0,1fr)_110px] gap-3 border-b border-ink/10 px-[18px] py-3 font-mono text-[0.625rem] text-stone sm:grid">
            <span>TERMIN</span>
            <span>KLIJENT</span>
            <span>USLUGA</span>
            <span>STATUS</span>
          </div>
          {filteredAppointments.length === 0 ? (
            <p className="p-8 text-center text-sm text-stone">
              Nema rezervacija
            </p>
          ) : (
            filteredAppointments.map((apt) => {
              const chip = statusChip[apt.status];
              return (
                <button
                  type="button"
                  key={apt.id}
                  onClick={() => setSelectedId(apt.id)}
                  className={cn(
                    "press grid w-full grid-cols-2 gap-3 border-b border-ink/6 px-[18px] py-3.5 text-left last:border-b-0 sm:grid-cols-[110px_minmax(0,1fr)_minmax(0,1fr)_110px] sm:items-center",
                    selectedId === apt.id ? "bg-sand" : "hover:bg-sand/50",
                  )}
                >
                  <div className="flex flex-col">
                    <span className="font-serif text-xl leading-none">
                      {format(new Date(apt.appointmentDate), "d. MMM", {
                        locale: hr,
                      })}
                    </span>
                    <span className="font-mono text-[0.6875rem] text-stone">
                      {format(new Date(apt.appointmentTime), "HH:mm")}
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-col">
                    <span className="text-sm font-medium">{apt.name}</span>
                    <span className="text-xs text-stone">{apt.phone}</span>
                  </div>
                  <span className="text-[0.8125rem]">
                    {serviceLabels[apt.service] || apt.service}
                  </span>
                  <span
                    className={cn(
                      "col-span-2 justify-self-start rounded-full px-2.5 py-1 text-[0.6875rem] sm:col-span-1",
                      chip.bg,
                      chip.fg,
                    )}
                  >
                    {statusLabels[apt.status]}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      <AdminSheet
        open={!!selected}
        onClose={() => setSelectedId(null)}
        title={selected?.name ?? ""}
        desktopClassName="sticky top-8 flex max-h-[calc(100vh-4rem)] flex-col gap-4 overflow-y-auto rounded-2xl border border-ink/12 bg-paper p-6"
        mobileClassName="flex flex-col gap-4 p-6"
      >
        {selected && (
          <>
            <div className="flex items-center justify-between">
              <span
                className={cn(
                  "self-start rounded-full px-2.5 py-1 text-[0.6875rem]",
                  statusChip[selected.status].bg,
                  statusChip[selected.status].fg,
                )}
              >
                {statusLabels[selected.status]}
              </span>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="text-lg text-stone transition-colors hover:text-ink lg:hidden"
                aria-label="Zatvori"
              >
                ×
              </button>
            </div>

            <span className="font-serif text-[2.5rem] leading-none">
              {selected.name}
            </span>

            <div className="flex items-center justify-between rounded-2xl bg-forest p-[18px] text-cream">
              <div className="flex flex-col">
                <span className="eyebrow text-gold">TERMIN</span>
                <span className="font-serif text-[1.75rem] leading-tight">
                  {format(new Date(selected.appointmentDate), "d. MMMM yyyy.", {
                    locale: hr,
                  })}
                </span>
              </div>
              <span className="font-serif text-4xl italic text-gold">
                {format(new Date(selected.appointmentTime), "HH:mm")}
              </span>
            </div>

            <dl className="grid grid-cols-[80px_1fr] gap-2.5 text-sm">
              <dt className="pt-0.5 font-mono text-[0.625rem] text-stone">
                USLUGA
              </dt>
              <dd>{serviceLabels[selected.service] || selected.service}</dd>
              <dt className="pt-0.5 font-mono text-[0.625rem] text-stone">
                TELEFON
              </dt>
              <dd>{selected.phone}</dd>
              <dt className="pt-0.5 font-mono text-[0.625rem] text-stone">
                EMAIL
              </dt>
              <dd className="break-all">{selected.email}</dd>
              <dt className="pt-0.5 font-mono text-[0.625rem] text-stone">
                PORUKA
              </dt>
              <dd className="leading-relaxed text-ink-soft">
                {selected.notes || "—"}
              </dd>
            </dl>

            <div className="mt-auto flex flex-col gap-2 pt-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleStatusChange(selected.id, "confirmed")}
                  className="press flex-1 rounded-full bg-forest py-[13px] text-[0.8125rem] font-medium text-cream"
                >
                  Potvrdi
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusChange(selected.id, "cancelled")}
                  className="press flex-1 rounded-full border border-rust/40 py-[13px] text-[0.8125rem] text-rust"
                >
                  Otkaži
                </button>
              </div>
              <div className="flex gap-2">
                <a
                  href={`tel:${selected.phone}`}
                  className="press flex-1 rounded-full border border-ink/20 py-3 text-center text-[0.8125rem]"
                >
                  Nazovi
                </a>
                <a
                  href={`mailto:${selected.email}`}
                  className="press flex-1 rounded-full border border-ink/20 py-3 text-center text-[0.8125rem]"
                >
                  Pošalji email
                </a>
              </div>
              <div className="flex gap-2 border-t border-ink/10 pt-2.5">
                <button
                  type="button"
                  onClick={() => handleStatusChange(selected.id, "completed")}
                  className="press flex-1 rounded-full border border-ink/20 py-2.5 text-[0.8125rem]"
                >
                  Označi završeno
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(selected.id)}
                  className="press rounded-full px-3.5 py-2.5 text-[0.8125rem] text-stone hover:text-rust"
                >
                  Obriši
                </button>
              </div>
            </div>
          </>
        )}
      </AdminSheet>
      {confirmDialog}
    </div>
  );
}

function AppointmentsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-forest border-t-transparent motion-reduce:animate-none" />
        </div>
      }
    >
      <AppointmentsPageContent />
    </Suspense>
  );
}
