import { createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import { hr } from "date-fns/locale";
import { ArrowRight } from "lucide-react";
import { Suspense, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AdminSheet } from "@/components/admin/AdminSheet";
import { useConfirm } from "@/components/admin/ConfirmDialog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/inquiries")({
  validateSearch: (search: Record<string, unknown>): { unread?: boolean } =>
    search.unread === true || search.unread === "true" ? { unread: true } : {},
  head: () => ({ meta: [{ title: "Admin | Zlatarna Popović" }] }),
  component: InquiriesPage,
});

type Inquiry = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  isRead: boolean;
  createdAt: string;
};

const PRODUCT_PREFIX = /^\[UPIT ZA PROIZVOD: (.+?) - (.+?)\]\n\n([\s\S]*)$/;

function parseInquiry(inq: Inquiry) {
  const match = inq.message.match(PRODUCT_PREFIX);
  if (!match) {
    return { productTitle: null as string | null, message: inq.message };
  }
  const [, productTitle, , rest] = match;
  return { productTitle, message: rest };
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

type Filter = "all" | "unread" | "product";

function InquiriesPageContent() {
  const initialFilter: Filter = Route.useSearch().unread ? "unread" : "all";

  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [filter, setFilter] = useState<Filter>(initialFilter);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [confirm, confirmDialog] = useConfirm();

  const fetchInquiries = async () => {
    try {
      const response = await fetch("/api/admin/inquiries");
      const result = await response.json();
      if (result.success) {
        setInquiries(result.inquiries);
      } else {
        setHasError(true);
      }
    } catch (error) {
      console.error("Error fetching inquiries:", error);
      setHasError(true);
      toast.error("Greška pri učitavanju upita");
    } finally {
      setIsLoading(false);
    }
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: fetch once on mount
  useEffect(() => {
    fetchInquiries();
  }, []);

  const parsed = useMemo(() => {
    const map = new Map<
      number,
      { productTitle: string | null; message: string }
    >();
    for (const inq of inquiries) {
      map.set(inq.id, parseInquiry(inq));
    }
    return map;
  }, [inquiries]);

  const counts = useMemo(
    () => ({
      all: inquiries.length,
      unread: inquiries.filter((i) => !i.isRead).length,
      product: inquiries.filter((i) => parsed.get(i.id)?.productTitle).length,
    }),
    [inquiries, parsed],
  );

  const filteredInquiries = useMemo(() => {
    if (filter === "unread") return inquiries.filter((i) => !i.isRead);
    if (filter === "product")
      return inquiries.filter((i) => parsed.get(i.id)?.productTitle);
    return inquiries;
  }, [inquiries, filter, parsed]);

  const markAsReadOnServer = async (id: number) => {
    try {
      const response = await fetch("/api/admin/inquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isRead: true }),
      });
      const result = await response.json();
      if (result.success) {
        setInquiries((prev) =>
          prev.map((i) => (i.id === id ? { ...i, isRead: true } : i)),
        );
      }
    } catch (error) {
      console.error("Mark as read failed:", error);
    }
  };

  const handleSelect = (inq: Inquiry) => {
    setSelectedId(inq.id);
    if (!inq.isRead) {
      markAsReadOnServer(inq.id);
    }
  };

  const handleToggleRead = async (id: number, currentIsRead: boolean) => {
    try {
      const response = await fetch("/api/admin/inquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isRead: !currentIsRead }),
      });
      const result = await response.json();
      if (result.success) {
        setInquiries((prev) =>
          prev.map((i) => (i.id === id ? { ...i, isRead: !currentIsRead } : i)),
        );
        toast.success(
          currentIsRead ? "Označeno kao nepročitano" : "Označeno kao pročitano",
        );
      } else {
        toast.error("Greška pri ažuriranju");
      }
    } catch (error) {
      console.error("Error toggling read status:", error);
      toast.error("Greška pri ažuriranju");
    }
  };

  const handleDelete = async (id: number) => {
    if (
      !(await confirm({
        title: "Obriši upit?",
        description: "Ova radnja se ne može poništiti.",
      }))
    )
      return;

    try {
      const response = await fetch(`/api/admin/inquiries?id=${id}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (result.success) {
        setInquiries((prev) => prev.filter((i) => i.id !== id));
        if (selectedId === id) setSelectedId(null);
        toast.success("Upit obrisan");
      } else {
        toast.error("Greška pri brisanju upita");
      }
    } catch (error) {
      console.error("Error deleting inquiry:", error);
      toast.error("Greška pri brisanju upita");
    }
  };

  const selected = inquiries.find((i) => i.id === selectedId) || null;
  const selectedParsed = selected ? parsed.get(selected.id) : null;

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
        Greška pri učitavanju upita. Provjerite vezu s bazom podataka.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start lg:gap-0 lg:-m-8 lg:h-[calc(100vh)]">
      <div className="flex flex-col lg:h-full lg:overflow-y-auto lg:border-r lg:border-ink/12 lg:p-8">
        <div className="flex flex-col gap-3.5 pb-3">
          <h1 className="font-serif text-4xl leading-none sm:text-[3.5rem]">
            Upiti
          </h1>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={cn(
                "press rounded-full px-[13px] py-[7px] text-[0.8125rem]",
                filter === "all"
                  ? "bg-forest text-cream"
                  : "border border-ink/20 hover:bg-ink/5",
              )}
            >
              Svi {counts.all}
            </button>
            <button
              type="button"
              onClick={() => setFilter("unread")}
              className={cn(
                "press rounded-full px-[13px] py-[7px] text-[0.8125rem]",
                filter === "unread"
                  ? "bg-forest text-cream"
                  : "border border-ink/20 hover:bg-ink/5",
              )}
            >
              Nepročitani {counts.unread}
            </button>
            <button
              type="button"
              onClick={() => setFilter("product")}
              className={cn(
                "press rounded-full px-[13px] py-[7px] text-[0.8125rem]",
                filter === "product"
                  ? "bg-forest text-cream"
                  : "border border-ink/20 hover:bg-ink/5",
              )}
            >
              O proizvodu {counts.product}
            </button>
          </div>
        </div>

        {filteredInquiries.length === 0 ? (
          <p className="py-8 text-center text-sm text-stone">Nema upita</p>
        ) : (
          filteredInquiries.map((inq) => {
            const p = parsed.get(inq.id);
            return (
              <button
                type="button"
                key={inq.id}
                onClick={() => handleSelect(inq)}
                className={cn(
                  "press flex w-full flex-col gap-1.5 border-t border-ink/8 border-l-[3px] py-4 pl-4 pr-1 text-left",
                  selectedId === inq.id
                    ? "border-l-gold bg-paper"
                    : "border-l-transparent hover:bg-paper/60",
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      "flex items-center gap-2 text-sm",
                      !inq.isRead && "font-medium",
                    )}
                  >
                    {!inq.isRead && (
                      <span className="h-[7px] w-[7px] rounded-full bg-gold" />
                    )}
                    {inq.name}
                  </span>
                  <span className="font-mono text-[0.6875rem] text-stone">
                    {format(new Date(inq.createdAt), "d. MMM", { locale: hr })}
                  </span>
                </div>
                {p?.productTitle && (
                  <span className="self-start rounded-full bg-sand px-2 py-0.5 text-[0.6875rem]">
                    {p.productTitle}
                  </span>
                )}
                <span className="line-clamp-2 text-[0.8125rem] leading-relaxed text-stone">
                  {p?.message ?? inq.message}
                </span>
              </button>
            );
          })
        )}
      </div>

      <AdminSheet
        open={!!(selected && selectedParsed)}
        onClose={() => setSelectedId(null)}
        title={selected?.name ?? ""}
        desktopClassName="static flex h-full flex-col gap-6 overflow-y-auto p-12"
        mobileClassName="flex flex-col gap-6 bg-cream p-6"
      >
        {selected && selectedParsed && (
          <>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-forest font-serif text-2xl text-cream">
                  {getInitials(selected.name)}
                </span>
                <div className="flex flex-col gap-0.5">
                  <span className="font-serif text-[2.25rem] leading-none">
                    {selected.name}
                  </span>
                  <span className="text-[0.8125rem] text-stone">
                    {selected.email}
                    {selected.phone ? ` · ${selected.phone}` : ""}
                  </span>
                </div>
              </div>
              <span className="font-mono text-[0.6875rem] text-stone">
                {format(new Date(selected.createdAt), "d. MMM yyyy.", {
                  locale: hr,
                })}
              </span>
            </div>

            {selectedParsed.productTitle && (
              <div className="flex items-center gap-3.5 rounded-2xl border border-ink/10 bg-paper p-3">
                <div className="flex flex-col">
                  <span className="eyebrow text-stone">UPIT O ARTIKLU</span>
                  <span className="font-serif text-[1.375rem]">
                    {selectedParsed.productTitle}
                  </span>
                </div>
              </div>
            )}

            <p className="font-serif text-2xl leading-snug text-pretty sm:text-[2rem]">
              &ldquo;{selectedParsed.message}&rdquo;
            </p>

            <div className="mt-auto flex flex-wrap gap-2">
              <a
                href={`mailto:${selected.email}`}
                className="press inline-flex items-center gap-1.5 rounded-full bg-forest px-[22px] py-[13px] text-[0.8125rem] font-medium text-cream hover:bg-forest-soft"
              >
                Odgovori emailom
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => handleToggleRead(selected.id, selected.isRead)}
                className="press rounded-full border border-ink/20 px-[18px] py-[13px] text-[0.8125rem]"
              >
                Označi kao {selected.isRead ? "nepročitano" : "pročitano"}
              </button>
              <button
                type="button"
                onClick={() => handleDelete(selected.id)}
                className="press ml-auto rounded-full border border-rust/40 px-[18px] py-[13px] text-[0.8125rem] text-rust"
              >
                Obriši
              </button>
            </div>
          </>
        )}
      </AdminSheet>
      {confirmDialog}
    </div>
  );
}

function InquiriesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-forest border-t-transparent motion-reduce:animate-none" />
        </div>
      }
    >
      <InquiriesPageContent />
    </Suspense>
  );
}
