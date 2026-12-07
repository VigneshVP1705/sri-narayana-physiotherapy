import { AlertCircle, CalendarDays, Check, RotateCw } from "lucide-react";
import type { AvailableSlot } from "../../services/api";
import { formatDateShort, formatTime, SESSION_MINUTES } from "./booking-utils";

interface TimeSlotPickerProps {
  id: string;
  date: string;
  slots: AvailableSlot[];
  selectedSlot: string;
  loading: boolean;
  loadError: string;
  validationError?: string;
  onSelect: (time: string) => void;
  onRetry: () => void;
}

function SlotLegend() {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
      <li className="flex items-center gap-1.5">
        <span className="size-3 rounded-sm border border-line bg-surface" aria-hidden="true" />
        Available
      </li>
      <li className="flex items-center gap-1.5">
        <span className="size-3 rounded-sm bg-brand" aria-hidden="true" />
        Selected
      </li>
      <li className="flex items-center gap-1.5">
        <span
          className="size-3 rounded-sm border border-dashed border-line bg-canvas"
          aria-hidden="true"
        />
        Unavailable
      </li>
    </ul>
  );
}

function TimeSlotPicker({
  id,
  date,
  slots,
  selectedSlot,
  loading,
  loadError,
  validationError,
  onSelect,
  onRetry,
}: TimeSlotPickerProps) {
  const headingId = `${id}-heading`;

  if (!date) {
    return (
      <div
        id={id}
        tabIndex={-1}
        className="rounded-2xl border border-dashed border-line bg-canvas px-5 py-8 text-center outline-none"
      >
        <CalendarDays size={24} className="mx-auto text-muted" aria-hidden="true" />
        <p className="mt-3 text-sm font-semibold text-ink">Choose a date first</p>
        <p className="mt-1 text-sm text-muted">
          Available appointment times will appear here.
        </p>
        {validationError && (
          <p id={`${id}-error`} className="mt-3 text-sm text-brand">
            {validationError}
          </p>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p id={headingId} className="text-sm font-semibold text-ink">
            Available times for {formatDateShort(date)}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {SESSION_MINUTES}-minute session
          </p>
        </div>
        <SlotLegend />
      </div>

      <div aria-live="polite" aria-busy={loading}>
        {loading && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            <span className="sr-only">Loading available times…</span>
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="h-14 animate-pulse rounded-xl bg-canvas"
                aria-hidden="true"
              />
            ))}
          </div>
        )}

        {!loading && loadError && (
          <div
            role="alert"
            className="flex flex-col gap-4 rounded-2xl border border-brand/20 bg-brand-soft p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3 text-sm text-brand-strong">
              <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-brand/30 bg-surface px-4 py-2 text-sm font-semibold text-brand-strong transition hover:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <RotateCw size={15} aria-hidden="true" />
              Try again
            </button>
          </div>
        )}

        {!loading && !loadError && slots.length === 0 && (
          <div className="rounded-2xl border border-dashed border-line bg-canvas px-5 py-8 text-center">
            <CalendarDays size={24} className="mx-auto text-muted" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-ink">
              No available times for this date
            </p>
            <p className="mt-1 text-sm text-muted">Please select another date.</p>
          </div>
        )}

        {!loading && !loadError && slots.length > 0 && (
          <div
            id={id}
            role="group"
            aria-labelledby={headingId}
            aria-describedby={validationError ? `${id}-error` : undefined}
            tabIndex={-1}
            className="grid grid-cols-2 gap-3 outline-none sm:grid-cols-3 xl:grid-cols-4"
          >
            {slots.map((slot) => {
              const selected = selectedSlot === slot.time;
              const unavailable = slot.available_therapist_count <= 0;
              const label = formatTime(slot.time);

              if (unavailable) {
                return (
                  <button
                    key={slot.time}
                    type="button"
                    disabled
                    aria-label={`${label}, unavailable`}
                    className="flex h-14 cursor-not-allowed flex-col items-center justify-center rounded-xl border border-dashed border-line bg-canvas text-sm font-medium text-muted/70 line-through"
                  >
                    {label}
                  </button>
                );
              }

              return (
                <button
                  key={slot.time}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelect(slot.time)}
                  className={`flex h-14 flex-col items-center justify-center rounded-xl border px-3 text-sm font-semibold transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                    selected
                      ? "border-brand bg-brand text-surface shadow-lg shadow-brand/20"
                      : "border-line bg-surface text-ink hover:-translate-y-0.5 hover:border-brand hover:text-brand"
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    {selected && <Check size={15} aria-hidden="true" />}
                    {label}
                  </span>
                  {slot.available_therapist_count === 1 && (
                    <span
                      className={`text-[11px] font-medium ${
                        selected ? "text-surface/85" : "text-muted"
                      }`}
                    >
                      1 therapist free
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {validationError && !loading && (
        <p
          id={`${id}-error`}
          className="mt-3 flex items-start gap-1.5 text-sm text-brand"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          {validationError}
        </p>
      )}

      {slots.length > 0 && !loading && (
        <p className="mt-3 text-xs text-muted">
          Available times are updated from the clinic schedule.
        </p>
      )}
    </div>
  );
}

export default TimeSlotPicker;
