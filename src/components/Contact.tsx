import {
  addMonths,
  format,
  isBefore,
  isSameDay,
  startOfDay,
  startOfMonth,
} from "date-fns";
import { enUS, hr } from "date-fns/locale";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/lib/language-context";
import type { Translations } from "@/lib/translations";
import { cn, scrollBehavior, spring } from "@/lib/utils";

const SERVICE_KEYS = [
  "serviceConsultation",
  "serviceEngraving",
  "serviceRepair",
  "serviceCustom",
  "serviceAppraisal",
] as const;

type ServiceKey = (typeof SERVICE_KEYS)[number];

const SERVICE_VALUES: Record<ServiceKey, string> = {
  serviceConsultation: "consultation",
  serviceEngraving: "engraving",
  serviceRepair: "repair",
  serviceCustom: "custom",
  serviceAppraisal: "appraisal",
};

const MORNING_TIMES = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30"];
const NOON_TIMES = ["12:00", "12:30", "13:00", "13:30"];
const ALL_TIMES = [...MORNING_TIMES, ...NOON_TIMES];

function buildMonthGrid(month: Date) {
  const first = startOfMonth(month);
  const firstWeekday = (first.getDay() + 6) % 7; // Monday-first
  const daysInMonth = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0,
  ).getDate();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++)
    cells.push(new Date(month.getFullYear(), month.getMonth(), d));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function isDayDisabled(day: Date) {
  const today = startOfDay(new Date());
  return isBefore(day, today) || day.getDay() === 0;
}

/** Slots that remain on a day, given how many are booked. */
function freeSlotsOn(booked: number) {
  return ALL_TIMES.length - booked;
}

/** A day with this many free slots or fewer shows the "few slots" dot. */
const FEW_SLOTS = 3;

/** Below this width the panel shows one step at a time. */
const STEPPED_QUERY = "(width < 80rem)";

const monthVariants = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 32 }),
  center: { opacity: 1, x: 0 },
  exit: (direction: number) => ({ opacity: 0, x: direction * -32 }),
};

export function BookingPanel() {
  const { t, language } = useLanguage();
  const dateLocale = language === "hr" ? hr : enUS;
  const formRef = useRef<HTMLFormElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const todayMonth = useMemo(() => startOfMonth(new Date()), []);
  const maxMonth = useMemo(() => addMonths(todayMonth, 2), [todayMonth]);

  const [viewMonth, setViewMonth] = useState(todayMonth);
  // 1 = moved to a later month, -1 = to an earlier month.
  const [monthDirection, setMonthDirection] = useState(0);
  const [bookedByDate, setBookedByDate] = useState<Record<string, number>>({});
  const [selectedService, setSelectedService] = useState("");
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedTime, setSelectedTime] = useState("");
  const [bookedTimes, setBookedTimes] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "", phone: "" });
  const [inquiryOpen, setInquiryOpen] = useState(false);
  // Current step on screens that show one step at a time (0 = service).
  const [step, setStep] = useState(0);

  const canGoPrev = viewMonth > todayMonth;
  const canGoNext = viewMonth < maxMonth;

  useEffect(() => {
    if (!selectedDate) {
      setBookedTimes([]);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const dateStr = format(selectedDate, "yyyy-MM-dd");
        const response = await fetch(`/api/appointments?date=${dateStr}`);
        const result = await response.json();
        if (!cancelled && result.success) setBookedTimes(result.bookedTimes);
      } catch {
        // ignore, degrade gracefully
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedDate]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const monthStr = format(viewMonth, "yyyy-MM");
        const response = await fetch(`/api/appointments?month=${monthStr}`);
        const result = await response.json();
        if (!cancelled && result.success) setBookedByDate(result.bookedByDate);
      } catch {
        // Without the counts the calendar shows no availability dots.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [viewMonth]);

  const changeMonth = (delta: number) => {
    setMonthDirection(delta);
    setViewMonth((m) => addMonths(m, delta));
  };

  const availableTimes = useMemo(() => {
    if (!selectedDate) return ALL_TIMES;
    const dayOfWeek = selectedDate.getDay();
    if (dayOfWeek === 6) return ALL_TIMES.filter((time) => time <= "13:30");
    return ALL_TIMES.filter((time) => time < "14:00");
  }, [selectedDate]);

  const cells = useMemo(() => buildMonthGrid(viewMonth), [viewMonth]);

  const isFormValid =
    formData.name.trim() !== "" &&
    formData.email.trim() !== "" &&
    formData.phone.trim() !== "" &&
    selectedDate !== undefined &&
    selectedTime !== "" &&
    selectedService !== "";

  const stepDone = [
    selectedService !== "",
    selectedDate !== undefined,
    selectedTime !== "",
  ];
  const canReach = (index: number) => stepDone.slice(0, index).every(Boolean);

  const goToStep = (index: number) => {
    setStep(index);
    if (!window.matchMedia(STEPPED_QUERY).matches) return;
    // A tall step can leave the card top above the screen; bring it back.
    const top = cardRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) {
      window.scrollBy({ top: top - 96, behavior: scrollBehavior() });
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedDate || !selectedTime || !selectedService) {
      toast.error(t.contact.errorMessage);
      return;
    }
    setIsSubmitting(true);
    const data = {
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      date: format(selectedDate, "yyyy-MM-dd"),
      time: selectedTime,
      service: selectedService,
      notes: "",
    };
    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json();
      if (result.success) {
        toast.success(t.contact.successReservationTitle, {
          description: t.contact.successReservation,
        });
        formRef.current?.reset();
        setSelectedDate(undefined);
        setSelectedTime("");
        setSelectedService("");
        setFormData({ name: "", email: "", phone: "" });
        setStep(0);
      } else {
        toast.error(result.error || t.contact.errorMessage);
      }
    } catch {
      toast.error(t.contact.errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeServiceKey = SERVICE_KEYS.find(
    (key) => SERVICE_VALUES[key] === selectedService,
  );
  const serviceLabel = activeServiceKey ? t.contact[activeServiceKey] : "";
  const summaryDate = selectedDate
    ? format(selectedDate, "EEE, d. MMMM", { locale: dateLocale })
    : "";
  const summaryParts = [serviceLabel, summaryDate, selectedTime].filter(
    Boolean,
  );
  // The first step that still blocks the booking, shown next to the summary.
  const missingStep = !selectedService
    ? t.contact.missingService
    : !selectedDate
      ? t.contact.missingDate
      : !selectedTime
        ? t.contact.missingTime
        : !isFormValid
          ? t.contact.missingDetails
          : null;

  return (
    <div className="flex flex-col gap-4">
      <form ref={formRef} onSubmit={handleSubmit}>
        <div
          ref={cardRef}
          className="grid gap-6 rounded-[20px] border border-cream/18 bg-forest-soft p-4 sm:p-6 xl:grid-cols-[300px_minmax(0,1fr)_300px] xl:gap-0 xl:p-0"
        >
          {/* Step progress — only on screens that show one step at a time */}
          <ol className="grid grid-cols-4 gap-2 xl:hidden">
            {t.contact.stepLabels.map((label, i) => (
              <li key={label}>
                <button
                  type="button"
                  disabled={!canReach(i)}
                  onClick={() => goToStep(i)}
                  aria-current={step === i ? "step" : undefined}
                  className="press flex w-full flex-col gap-2 pt-1 text-left font-mono text-[0.625rem] tracking-[0.08em] uppercase disabled:cursor-not-allowed"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-[2px] w-full rounded-full transition-colors",
                      i <= step ? "bg-gold" : "bg-cream/15",
                    )}
                  />
                  <span
                    className={cn(
                      "transition-colors",
                      step === i
                        ? "text-cream"
                        : canReach(i)
                          ? "text-cream/60"
                          : "text-cream/30",
                    )}
                  >
                    {label}
                  </span>
                </button>
              </li>
            ))}
          </ol>

          {/* Column 1 — service */}
          <div
            className={cn(
              step === 0 ? "flex" : "hidden",
              "stepped-panel flex-col gap-[6px] xl:flex xl:border-r xl:border-cream/12 xl:p-[28px]",
            )}
          >
            <span className="eyebrow mb-[4px] text-gold xl:mb-[10px]">
              {t.contact.step1}
            </span>
            <div className="flex flex-col gap-2">
              {SERVICE_KEYS.map((key) => {
                const value = SERVICE_VALUES[key];
                const active = selectedService === value;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setSelectedService(value);
                      goToStep(1);
                    }}
                    aria-pressed={active}
                    className="press flex w-full items-center gap-3 rounded-[12px] border px-[14px] py-3 text-left text-[0.875rem] leading-[1.3] text-cream"
                    style={{
                      borderColor: active ? "#c8a25e" : "rgba(243,238,229,.1)",
                      backgroundColor: active
                        ? "rgba(200,162,94,.12)"
                        : "transparent",
                    }}
                  >
                    <span
                      className="h-[14px] w-[14px] shrink-0 rounded-full border border-gold"
                      style={{
                        backgroundColor: active ? "#c8a25e" : "transparent",
                      }}
                    />
                    {t.contact[key]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Column 2 — date */}
          <div
            className={cn(
              step === 1 ? "flex" : "hidden",
              "stepped-panel flex-col gap-4 xl:flex xl:border-r xl:border-cream/12 xl:p-[28px]",
            )}
          >
            <div className="flex items-center justify-between">
              <span className="eyebrow whitespace-nowrap text-gold">
                {t.contact.step2}
              </span>
              <div className="flex items-center gap-[10px]">
                <button
                  type="button"
                  disabled={!canGoPrev}
                  onClick={() => changeMonth(-1)}
                  className="press flex h-[34px] w-[34px] items-center justify-center rounded-full border border-cream/25 text-cream disabled:opacity-30"
                  aria-label="Previous month"
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                </button>
                <span className="min-w-[120px] text-center font-serif text-[1.375rem] whitespace-nowrap capitalize sm:min-w-[140px] sm:text-[1.75rem]">
                  {format(viewMonth, "LLLL yyyy", { locale: dateLocale })}
                </span>
                <button
                  type="button"
                  disabled={!canGoNext}
                  onClick={() => changeMonth(1)}
                  className="press flex h-[34px] w-[34px] items-center justify-center rounded-full border border-cream/25 text-cream disabled:opacity-30"
                  aria-label="Next month"
                >
                  <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div>
              <div className="mb-[6px] grid grid-cols-7 gap-1 text-center font-mono text-[0.625rem] text-cream/50">
                {t.contact.weekdaysShort.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </div>
              {/* The new month slides in from the side of the arrow that was pressed. */}
              <div className="relative overflow-hidden">
                <AnimatePresence
                  initial={false}
                  mode="popLayout"
                  custom={monthDirection}
                >
                  <motion.div
                    key={viewMonth.toISOString()}
                    custom={monthDirection}
                    variants={monthVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={spring}
                    className="grid grid-cols-7 gap-1"
                  >
                    {cells.map((day, i) => {
                      if (!day) {
                        // biome-ignore lint/suspicious/noArrayIndexKey: empty calendar cell has no identity
                        return <span key={`empty-${i}`} />;
                      }
                      const disabled = isDayDisabled(day);
                      const selected =
                        selectedDate && isSameDay(day, selectedDate);
                      const today = isSameDay(day, new Date());
                      const free = freeSlotsOn(
                        bookedByDate[format(day, "yyyy-MM-dd")] ?? 0,
                      );
                      const full = !disabled && free <= 0;
                      const closed = day.getDay() === 0 || full;
                      const isPast = disabled && day.getDay() !== 0;
                      return (
                        <button
                          key={day.toISOString()}
                          type="button"
                          disabled={disabled || full}
                          aria-pressed={Boolean(selected)}
                          onClick={() => {
                            setSelectedDate(day);
                            setSelectedTime("");
                            goToStep(2);
                          }}
                          className="press relative flex h-11 items-center justify-center rounded-[12px] border font-serif text-[1.125rem] sm:h-[52px] sm:text-[1.375rem]"
                          style={{
                            borderColor: today
                              ? "rgba(243,238,229,.5)"
                              : selected
                                ? "#c8a25e"
                                : "transparent",
                            backgroundColor: selected
                              ? "#c8a25e"
                              : "transparent",
                            color: selected
                              ? "#13352c"
                              : disabled || full
                                ? "rgba(243,238,229,.25)"
                                : "#f3eee5",
                          }}
                        >
                          {day.getDate()}
                          {!selected && !isPast && (
                            <span
                              aria-hidden="true"
                              className={
                                closed
                                  ? "absolute bottom-[8px] left-1/2 h-px w-[10px] -translate-x-1/2 bg-cream/50"
                                  : `absolute bottom-[7px] left-1/2 h-[4px] w-[4px] -translate-x-1/2 rounded-full ${
                                      free <= FEW_SLOTS ? "bg-gold" : "bg-mint"
                                    }`
                              }
                            />
                          )}
                        </button>
                      );
                    })}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
            <div className="flex flex-wrap gap-5 text-[0.75rem] text-cream/60">
              <span className="flex items-center gap-1.5">
                <span className="h-[6px] w-[6px] rounded-full bg-mint" />{" "}
                {t.contact.legendFree}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-[6px] w-[6px] rounded-full bg-gold" />{" "}
                {t.contact.legendFew}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-px w-[10px] bg-cream/50" />{" "}
                {t.contact.legendClosed}
              </span>
            </div>
          </div>

          {/* Column 3 — time */}
          <div
            className={cn(
              step === 2 ? "flex" : "hidden",
              "stepped-panel flex-col gap-[14px] xl:flex xl:p-[28px]",
            )}
          >
            <div className="flex items-baseline justify-between">
              <span className="eyebrow text-gold">{t.contact.step3}</span>
              {selectedDate && (
                <span className="text-[0.75rem] text-cream/60">
                  {
                    availableTimes.filter((time) => !bookedTimes.includes(time))
                      .length
                  }{" "}
                  {t.contact.slotsFreeLabel}
                </span>
              )}
            </div>
            <span className="font-serif text-[1.5rem] italic">
              {selectedDate
                ? format(selectedDate, "EEEE, d. MMMM", { locale: dateLocale })
                : t.contact.selectDateFirst}
            </span>
            {selectedDate && (
              // Keyed on the date, so the slots fade in again for each new day.
              <motion.div
                key={selectedDate.toISOString()}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                className="flex flex-col gap-[14px]"
              >
                <span className="text-[0.75rem] text-cream/55">
                  {t.contact.morning}
                </span>
                <div className="grid grid-cols-3 gap-[6px] sm:grid-cols-4 xl:grid-cols-3">
                  {MORNING_TIMES.filter((time) =>
                    availableTimes.includes(time),
                  ).map((time) => (
                    <TimeSlot
                      key={time}
                      time={time}
                      booked={bookedTimes.includes(time)}
                      selected={selectedTime === time}
                      onSelect={(time) => {
                        setSelectedTime(time);
                        goToStep(3);
                      }}
                    />
                  ))}
                </div>
                <span className="text-[0.75rem] text-cream/55">
                  {t.contact.noon}
                </span>
                <div className="grid grid-cols-3 gap-[6px] sm:grid-cols-4 xl:grid-cols-3">
                  {NOON_TIMES.filter((time) =>
                    availableTimes.includes(time),
                  ).map((time) => (
                    <TimeSlot
                      key={time}
                      time={time}
                      booked={bookedTimes.includes(time)}
                      selected={selectedTime === time}
                      onSelect={(time) => {
                        setSelectedTime(time);
                        goToStep(3);
                      }}
                    />
                  ))}
                </div>
                {availableTimes.length === 0 && (
                  <p className="text-sm text-cream/50">
                    {t.contact.noSlotsAvailable}
                  </p>
                )}
              </motion.div>
            )}
          </div>

          {/* Summary + contact details — spans the full width of the card */}
          <div
            className={cn(
              step === 3 ? "flex sm:grid" : "hidden",
              "stepped-panel flex-col gap-3 sm:grid-cols-2 xl:col-span-3 xl:grid xl:grid-cols-[minmax(0,1fr)_200px_200px_200px_auto] xl:items-center xl:border-t xl:border-cream/12 xl:py-[18px] xl:pr-5 xl:pl-[28px]",
            )}
          >
            <span className="eyebrow text-gold sm:col-span-2 xl:hidden">
              {t.contact.step4}
            </span>
            <div className="mb-2 flex flex-col gap-0.5 sm:col-span-2 xl:col-span-1 xl:mb-0">
              <span className="font-mono text-[0.625rem] text-cream/55">
                {t.contact.yourAppointment}
              </span>
              <span className="font-serif text-[1.5rem] leading-none">
                {summaryParts.length > 0 ? summaryParts.join(" · ") : "—"}
              </span>
              {missingStep && (
                <span className="text-[0.75rem] text-gold" aria-live="polite">
                  {missingStep}
                </span>
              )}
            </div>
            <input
              name="name"
              required
              value={formData.name}
              onChange={handleInputChange}
              placeholder={t.contact.namePlaceholder}
              className="rounded-full sm:col-span-2 xl:col-span-1 border border-cream/25 bg-transparent px-4 py-[14px] text-[0.875rem] text-cream transition-colors placeholder:text-cream/40 focus:border-gold focus:outline-none"
            />
            <input
              name="email"
              type="email"
              required
              value={formData.email}
              onChange={handleInputChange}
              placeholder={t.contact.emailPlaceholder}
              className="rounded-full border border-cream/25 bg-transparent px-4 py-[14px] text-[0.875rem] text-cream transition-colors placeholder:text-cream/40 focus:border-gold focus:outline-none"
            />
            <input
              name="phone"
              type="tel"
              required
              value={formData.phone}
              onChange={handleInputChange}
              placeholder={t.contact.phonePlaceholder}
              className="rounded-full border border-cream/25 bg-transparent px-4 py-[14px] text-[0.875rem] text-cream transition-colors placeholder:text-cream/40 focus:border-gold focus:outline-none"
            />
            <button
              type="submit"
              disabled={!isFormValid || isSubmitting}
              className="press mt-2 inline-flex items-center justify-center gap-2 rounded-full px-[26px] py-[15px] text-[0.875rem] font-medium whitespace-nowrap text-forest disabled:cursor-not-allowed sm:col-span-2 xl:col-span-1 xl:mt-0"
              style={{
                backgroundColor: isFormValid
                  ? "#c8a25e"
                  : "rgba(200,162,94,.45)",
              }}
            >
              {isSubmitting ? (
                t.contact.sending
              ) : (
                <>
                  {t.contact.bookNowArrow}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>

          {/* Back / next — only on screens that show one step at a time */}
          <div className="flex items-center justify-between border-t border-cream/12 pt-4 xl:hidden">
            <button
              type="button"
              onClick={() => goToStep(step - 1)}
              className={cn(
                "press inline-flex items-center gap-1.5 text-[0.8125rem] text-cream/70 hover:text-cream",
                step === 0 && "invisible",
              )}
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              {t.contact.stepBack}
            </button>
            {step < 3 && (
              <button
                type="button"
                disabled={!stepDone[step]}
                onClick={() => goToStep(step + 1)}
                className="press inline-flex items-center gap-1.5 rounded-full border border-cream/25 px-4 py-2 text-[0.8125rem] text-cream disabled:opacity-30"
              >
                {t.contact.stepNext}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </form>

      <button
        type="button"
        onClick={() => setInquiryOpen((v) => !v)}
        aria-expanded={inquiryOpen}
        className="press inline-flex items-center gap-1.5 self-start text-[0.8125rem] text-cream/70 underline underline-offset-4 hover:opacity-75"
      >
        {inquiryOpen ? t.contact.inquiryClose : t.contact.inquiryToggle}
        {!inquiryOpen && <ArrowRight className="size-3.5" aria-hidden="true" />}
      </button>

      <AnimatePresence initial={false}>
        {inquiryOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={spring}
            className="overflow-hidden"
          >
            <InquiryForm t={t} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function TimeSlot({
  time,
  booked,
  selected,
  onSelect,
}: {
  time: string;
  booked: boolean;
  selected: boolean;
  onSelect: (time: string) => void;
}) {
  return (
    <button
      type="button"
      disabled={booked}
      aria-pressed={selected}
      onClick={() => onSelect(time)}
      className="press rounded-[10px] border py-[10px] text-center font-mono text-[0.8125rem]"
      style={{
        borderColor: selected
          ? "#c8a25e"
          : booked
            ? "rgba(243,238,229,.06)"
            : "rgba(243,238,229,.22)",
        backgroundColor: selected ? "#c8a25e" : "transparent",
        color: selected
          ? "#13352c"
          : booked
            ? "rgba(243,238,229,.25)"
            : "#f3eee5",
        textDecoration: booked ? "line-through" : "none",
      }}
    >
      {time}
    </button>
  );
}

function InquiryForm({ t }: { t: Translations }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });

  const isValid =
    formData.name.trim() !== "" &&
    formData.email.trim() !== "" &&
    formData.message.trim() !== "";

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const result = await response.json();
      if (result.success) {
        toast.success(t.contact.successTitle, {
          description: t.contact.successInquiry,
        });
        formRef.current?.reset();
        setFormData({ name: "", email: "", phone: "", message: "" });
      } else {
        toast.error(result.error || t.contact.errorMessage);
      }
    } catch {
      toast.error(t.contact.errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-[20px] border border-cream/18 bg-forest-soft p-4 md:p-6"
    >
      <div className="grid gap-3 md:grid-cols-3">
        <input
          name="name"
          required
          value={formData.name}
          onChange={handleChange}
          placeholder={t.contact.namePlaceholder}
          className="rounded-full border border-cream/20 bg-transparent px-4 py-3 text-sm text-cream placeholder:text-cream/40 focus:border-gold focus:outline-none"
        />
        <input
          name="email"
          type="email"
          required
          value={formData.email}
          onChange={handleChange}
          placeholder={t.contact.emailPlaceholder}
          className="rounded-full border border-cream/20 bg-transparent px-4 py-3 text-sm text-cream placeholder:text-cream/40 focus:border-gold focus:outline-none"
        />
        <input
          name="phone"
          type="tel"
          value={formData.phone}
          onChange={handleChange}
          placeholder={t.contact.phonePlaceholder}
          className="rounded-full border border-cream/20 bg-transparent px-4 py-3 text-sm text-cream placeholder:text-cream/40 focus:border-gold focus:outline-none"
        />
      </div>
      <textarea
        name="message"
        required
        rows={3}
        value={formData.message}
        onChange={handleChange}
        placeholder={t.contact.messagePlaceholder}
        className="resize-none rounded-[16px] border border-cream/20 bg-transparent px-4 py-3 text-sm text-cream placeholder:text-cream/40 focus:border-gold focus:outline-none"
      />
      <button
        type="submit"
        disabled={!isValid || isSubmitting}
        className="press self-start rounded-full bg-gold px-7 py-[13px] text-[0.8125rem] font-medium text-forest hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-45"
      >
        {isSubmitting ? t.contact.sending : t.contact.send}
      </button>
    </form>
  );
}
