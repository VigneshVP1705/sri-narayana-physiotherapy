import { ArrowUpRight, MapPin, Phone, ShieldCheck } from "lucide-react";
import { clinicConfig } from "../../config/clinic";
import { formatDate, formatTime, SESSION_MINUTES } from "./booking-utils";

interface BookingSidebarProps {
  treatment: string;
  date: string;
  time: string;
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-surface/10 py-3.5 last:border-b-0">
      <dt className="text-sm text-surface/55">{label}</dt>
      <dd
        className={`text-right text-sm font-semibold ${
          value === "Not selected" ? "text-surface/40" : "text-surface"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

function BookingSidebar({ treatment, date, time }: BookingSidebarProps) {
  return (
    <aside className="flex flex-col gap-5 lg:sticky lg:top-24">
      <div className="rounded-3xl bg-ink p-6 text-surface md:p-7">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-surface/50">
          Your request
        </p>
        <dl className="mt-4" aria-live="polite">
          <SummaryRow label="Treatment" value={treatment || "Not selected"} />
          <SummaryRow label="Date" value={date ? formatDate(date) : "Not selected"} />
          <SummaryRow label="Time" value={time ? formatTime(time) : "Not selected"} />
          <SummaryRow label="Duration" value={`${SESSION_MINUTES} minutes`} />
        </dl>
        <p className="mt-5 rounded-2xl bg-surface/5 p-4 text-sm leading-6 text-surface/70">
          This is a request, not a confirmed booking. Our clinic team will
          review it and contact you to confirm.
        </p>
      </div>

      <div className="rounded-3xl border border-line bg-canvas p-6 md:p-7">
        <h2 className="font-semibold text-ink">Need help booking?</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Prefer speaking with someone? Contact the clinic directly.
        </p>

        <a
          href={`tel:${clinicConfig.contact.phone}`}
          className="mt-5 flex items-center justify-between rounded-xl border border-line bg-surface p-4 transition hover:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <span className="flex items-center gap-3 text-sm font-semibold text-ink">
            <Phone size={17} className="text-brand" aria-hidden="true" />
            Call the clinic
          </span>
          <ArrowUpRight size={17} className="text-muted" aria-hidden="true" />
        </a>

        <p className="mt-5 flex items-start gap-3 text-sm leading-6 text-muted">
          <MapPin size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
          Sothupakkam, Tamil Nadu
        </p>
      </div>

      <p className="flex items-start gap-3 px-2 text-xs leading-6 text-muted">
        <ShieldCheck size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
        Your information is used only to manage your appointment request.
      </p>
    </aside>
  );
}

export default BookingSidebar;
