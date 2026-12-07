import { useEffect, useRef } from "react";
import { ArrowRight, Hourglass, PhoneCall } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDate, formatTime } from "./booking-utils";

export interface SubmittedBooking {
  id: string;
  date: string;
  time: string;
  status: string;
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line py-4 first:pt-0 last:border-b-0 last:pb-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-right text-sm font-semibold text-ink">{children}</dd>
    </div>
  );
}

function BookingSuccess({ booking }: { booking: SubmittedBooking }) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <section className="mx-auto flex max-w-xl flex-col px-5 py-12 md:py-20">
      <div className="rounded-3xl border border-line bg-surface p-7 shadow-[0_25px_80px_rgba(23,23,23,0.06)] md:p-10">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <Hourglass size={30} aria-hidden="true" />
        </div>

        <p className="mt-7 text-xs font-bold uppercase tracking-[0.22em] text-brand">
          Request submitted
        </p>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="mt-3 text-balance text-3xl font-semibold tracking-tight text-ink outline-none md:text-4xl"
        >
          Your appointment request is awaiting confirmation.
        </h1>
        <p className="mt-4 text-pretty text-base leading-7 text-muted">
          Your appointment is not confirmed yet. Our clinic team will review
          your request and contact you to confirm the date and time.
        </p>

        <dl className="mt-8 rounded-2xl bg-canvas p-6">
          <DetailRow label="Booking reference">
            <span className="font-mono tracking-wider">
              {booking.id.slice(0, 8).toUpperCase()}
            </span>
          </DetailRow>
          <DetailRow label="Requested date">{formatDate(booking.date)}</DetailRow>
          <DetailRow label="Requested time">{formatTime(booking.time)}</DetailRow>
          <DetailRow label="Status">
            <span className="inline-flex rounded-full bg-ink px-3 py-1 text-xs font-bold capitalize text-surface">
              {booking.status.replace(/_/g, " ")}
            </span>
          </DetailRow>
        </dl>

        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-line p-4 text-sm leading-6 text-muted">
          <PhoneCall size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
          Keep your phone nearby — we&apos;ll call the number you provided. Please
          note your booking reference for any questions.
        </div>

        <Link
          to="/"
          className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-7 py-4 text-sm font-bold text-surface transition hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:w-auto"
        >
          Back to homepage <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

export default BookingSuccess;
