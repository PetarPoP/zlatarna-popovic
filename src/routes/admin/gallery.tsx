import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AdminSheet } from "@/components/admin/AdminSheet";
import { useConfirm } from "@/components/admin/ConfirmDialog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/gallery")({
  head: () => ({ meta: [{ title: "Admin | Zlatarna Popović" }] }),
  component: GalleryPage,
});

type GalleryItem = {
  id: number;
  title: string;
  description: string;
  category: string;
  image: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  isAvailable: boolean;
};

type FormData = {
  title: string;
  description: string;
  category: string;
  image: string;
  sortOrder: number;
  isAvailable: boolean;
};

const defaultFormData: FormData = {
  title: "",
  description: "",
  category: "",
  image: "",
  sortOrder: 0,
  isAvailable: true,
};

const categories = [
  "Prstenje",
  "Ogrlice",
  "Naušnice",
  "Narukvice",
  "Satovi",
  "Privjesci",
  "Broševi",
];

function GalleryPage() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null);
  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [confirm, confirmDialog] = useConfirm();

  const fetchItems = async () => {
    try {
      const response = await fetch("/api/admin/gallery");
      const result = await response.json();
      if (result.success) {
        setItems(result.items);
      } else {
        setHasError(true);
      }
    } catch (error) {
      console.error("Error fetching gallery items:", error);
      setHasError(true);
      toast.error("Greška pri učitavanju galerije");
    } finally {
      setIsLoading(false);
    }
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: fetch once on mount
  useEffect(() => {
    fetchItems();
  }, []);

  const handleOpenPanel = (item?: GalleryItem) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        title: item.title,
        description: item.description,
        category: item.category,
        image: item.image,
        sortOrder: item.sortOrder,
        isAvailable: item.isAvailable,
      });
    } else {
      setEditingItem(null);
      setFormData(defaultFormData);
    }
    setIsPanelOpen(true);
  };

  const handleClosePanel = () => {
    setIsPanelOpen(false);
    setEditingItem(null);
    setFormData(defaultFormData);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !formData.title ||
      !formData.description ||
      !formData.category ||
      !formData.image
    ) {
      toast.error("Popunite sva obavezna polja");
      return;
    }

    setIsSubmitting(true);

    try {
      const isEditing = !!editingItem;
      const response = await fetch("/api/admin/gallery", {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isEditing ? { id: editingItem.id, ...formData } : formData,
        ),
      });

      const result = await response.json();
      if (result.success) {
        if (isEditing) {
          setItems((prev) =>
            prev.map((item) =>
              item.id === editingItem.id ? result.item : item,
            ),
          );
          toast.success("Stavka ažurirana");
        } else {
          setItems((prev) => [result.item, ...prev]);
          toast.success("Stavka dodana");
        }
        handleClosePanel();
      } else {
        toast.error(result.error || "Greška pri spremanju");
      }
    } catch (error) {
      console.error("Error saving item:", error);
      toast.error("Greška pri spremanju");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!editingItem) return;
    if (
      !(await confirm({
        title: "Obriši stavku?",
        description: "Ova radnja se ne može poništiti.",
      }))
    )
      return;

    try {
      const response = await fetch(`/api/admin/gallery?id=${editingItem.id}`, {
        method: "DELETE",
      });

      const result = await response.json();
      if (result.success) {
        setItems((prev) => prev.filter((item) => item.id !== editingItem.id));
        toast.success("Stavka obrisana");
        handleClosePanel();
      } else {
        toast.error("Greška pri brisanju");
      }
    } catch (error) {
      console.error("Error deleting item:", error);
      toast.error("Greška pri brisanju");
    }
  };

  const handleToggleAvailability = async (item: GalleryItem) => {
    const nextAvailable = !item.isAvailable;
    setItems((prev) =>
      prev.map((i) =>
        i.id === item.id ? { ...i, isAvailable: nextAvailable } : i,
      ),
    );
    try {
      const response = await fetch("/api/admin/gallery", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, isAvailable: nextAvailable }),
      });
      const result = await response.json();
      if (!result.success) {
        throw new Error(result.error);
      }
      if (editingItem?.id === item.id) {
        setEditingItem({ ...editingItem, isAvailable: nextAvailable });
        setFormData((prev) => ({ ...prev, isAvailable: nextAvailable }));
      }
    } catch (error) {
      console.error("Error toggling availability:", error);
      setItems((prev) =>
        prev.map((i) =>
          i.id === item.id ? { ...i, isAvailable: item.isAvailable } : i,
        ),
      );
      toast.error("Greška pri ažuriranju dostupnosti");
    }
  };

  const filteredItems =
    selectedCategory === "all"
      ? items
      : items.filter((item) => item.category === selectedCategory);

  const uniqueCategories = Array.from(
    new Set(items.map((item) => item.category)),
  );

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
        Greška pri učitavanju galerije. Provjerite vezu s bazom podataka.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-6">
      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <h1 className="font-serif text-4xl leading-none sm:text-[3.5rem]">
            Galerija{" "}
            <i className="text-bronze text-xl sm:text-[1.75rem]">
              {items.length} stavke
            </i>
          </h1>
          <button
            type="button"
            onClick={() => handleOpenPanel()}
            className="press self-start rounded-full bg-forest px-[18px] py-3 text-[0.8125rem] font-medium text-cream hover:bg-forest-soft"
          >
            + Dodaj stavku
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={cn(
              "press rounded-full border px-[13px] py-[7px] text-[0.8125rem]",
              selectedCategory === "all"
                ? "border-forest bg-forest text-cream"
                : "border-ink/20 bg-transparent text-ink hover:bg-ink/5",
            )}
          >
            Sve kategorije
          </button>
          {uniqueCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "press rounded-full border px-[13px] py-[7px] text-[0.8125rem]",
                selectedCategory === cat
                  ? "border-forest bg-forest text-cream"
                  : "border-ink/20 bg-transparent text-ink hover:bg-ink/5",
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        {filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-ink/12 bg-paper p-8 text-center text-stone">
            Nema stavki u galeriji
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filteredItems.map((item) => (
              // biome-ignore lint/a11y/useSemanticElements: card contains a nested interactive toggle, so it cannot itself be a <button>
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => handleOpenPanel(item)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleOpenPanel(item);
                  }
                }}
                className={cn(
                  "press flex w-full cursor-pointer flex-col overflow-hidden rounded-2xl border bg-paper text-left",
                  editingItem?.id === item.id && isPanelOpen
                    ? "border-forest"
                    : "border-ink/12 hover:border-ink/25",
                )}
              >
                <div className="relative h-[150px] w-full">
                  <img
                    src={item.image}
                    alt={item.title}
                    className={cn(
                      "absolute inset-0 h-full w-full object-cover",
                      !item.isAvailable && "opacity-60 grayscale",
                    )}
                  />
                  <span className="absolute left-2 top-2 rounded-full bg-cream/90 px-2 py-0.5 font-mono text-[0.625rem]">
                    #{item.sortOrder}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate font-serif text-lg">
                      {item.title}
                    </span>
                    <span className="text-[0.6875rem] text-stone">
                      {item.category}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleAvailability(item);
                    }}
                    aria-label="Dostupno na stranici"
                    className={cn(
                      "press relative h-[18px] w-[30px] shrink-0 rounded-full",
                      item.isAvailable ? "bg-forest" : "bg-ink/20",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute top-[2px] left-[2px] h-[14px] w-[14px] rounded-full bg-white transition-transform duration-200 ease-out",
                        item.isAvailable ? "translate-x-3" : "translate-x-0",
                      )}
                    />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <AdminSheet
        open={isPanelOpen}
        onClose={handleClosePanel}
        title={editingItem ? "Uredi stavku" : "Dodaj stavku"}
        desktopClassName="sticky top-8 flex max-h-[calc(100vh-4rem)] flex-col gap-3.5 overflow-y-auto rounded-2xl border border-ink/12 bg-paper p-6"
        mobileClassName="flex flex-col gap-3.5 p-6"
      >
        {isPanelOpen && (
          <>
            <div className="flex items-baseline justify-between">
              <span className="font-serif text-[1.875rem]">Uredi stavku</span>
              <button
                type="button"
                onClick={handleClosePanel}
                className="text-lg text-stone transition-colors hover:text-ink"
                aria-label="Zatvori"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
              {formData.image ? (
                <div className="relative h-[150px] w-full overflow-hidden rounded-xl">
                  <img
                    src={formData.image}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                    onError={() => toast.error("Neispravan URL slike")}
                  />
                </div>
              ) : (
                <div className="flex h-[150px] w-full items-center justify-center rounded-xl bg-sand text-sm text-stone">
                  Bez slike
                </div>
              )}

              <label className="flex flex-col gap-1.5">
                <span className="eyebrow text-stone">NAZIV</span>
                <input
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  placeholder="Npr. Dijamantni prsten 'Vječnost'"
                  className="rounded-[10px] border border-ink/18 bg-white px-3.5 py-[11px] font-sans text-sm text-ink outline-none focus:border-forest"
                />
              </label>

              <div className="grid grid-cols-[1fr_90px] gap-2.5">
                <label className="flex flex-col gap-1.5">
                  <span className="eyebrow text-stone">KATEGORIJA</span>
                  <select
                    value={formData.category}
                    onChange={(e) =>
                      setFormData({ ...formData, category: e.target.value })
                    }
                    className="rounded-[10px] border border-ink/18 bg-white px-3.5 py-[11px] font-sans text-sm text-ink outline-none focus:border-forest"
                  >
                    <option value="">Odaberi</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="eyebrow text-stone">REDOSLIJED</span>
                  <input
                    type="number"
                    value={formData.sortOrder}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        sortOrder: Number.parseInt(e.target.value, 10) || 0,
                      })
                    }
                    className="w-full rounded-[10px] border border-ink/18 bg-white px-3.5 py-[11px] font-sans text-sm text-ink outline-none focus:border-forest"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="eyebrow text-stone">URL SLIKE</span>
                <input
                  value={formData.image}
                  onChange={(e) =>
                    setFormData({ ...formData, image: e.target.value })
                  }
                  placeholder="https://images.unsplash.com/..."
                  className="rounded-[10px] border border-ink/18 bg-white px-3.5 py-[11px] font-mono text-[0.8125rem] text-stone outline-none focus:border-forest"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="eyebrow text-stone">OPIS</span>
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  rows={3}
                  className="resize-none rounded-[10px] border border-ink/18 bg-white px-3.5 py-[11px] font-sans text-sm leading-relaxed text-ink outline-none focus:border-forest"
                />
              </label>

              <div className="flex items-center justify-between text-sm">
                Dostupno na stranici
                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      isAvailable: !prev.isAvailable,
                    }))
                  }
                  className={cn(
                    "press relative h-[22px] w-10 rounded-full",
                    formData.isAvailable ? "bg-forest" : "bg-ink/20",
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-[3px] left-[3px] h-4 w-4 rounded-full bg-white transition-transform duration-200 ease-out",
                      formData.isAvailable
                        ? "translate-x-[18px]"
                        : "translate-x-0",
                    )}
                  />
                </button>
              </div>

              <div className="mt-auto flex gap-2 pt-2">
                {editingItem && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="press rounded-full border border-rust/40 px-4 py-[13px] text-[0.8125rem] text-rust"
                  >
                    Obriši
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleClosePanel}
                  className="press flex-1 rounded-full border border-ink/20 py-[13px] text-[0.8125rem]"
                >
                  Odustani
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="press flex-1 rounded-full bg-forest py-[13px] text-[0.8125rem] font-medium text-cream hover:bg-forest-soft disabled:opacity-50"
                >
                  {isSubmitting ? "Spremanje…" : "Spremi"}
                </button>
              </div>
            </form>
          </>
        )}
      </AdminSheet>
      {confirmDialog}
    </div>
  );
}
