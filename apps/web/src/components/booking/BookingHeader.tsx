import { ArrowUpRight, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { clinicConfig } from "../../config/clinic";

function BookingHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 md:px-8">
        <Link
          to="/"
          className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
        >
          <img
            src="/assets/clinic-logo.webp"
            alt="Sri Narayana Physiotherapy Clinic — home"
            className="h-10 w-auto object-contain md:h-11"
          />
        </Link>

        <nav aria-label="Booking page" className="flex items-center gap-2 md:gap-3">
          <a
            href={`tel:${clinicConfig.contact.phone}`}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink transition hover:border-brand hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand md:px-4"
          >
            <Phone size={15} aria-hidden="true" className="text-brand" />
            <span className="hidden sm:inline">Call the clinic</span>
            <span className="sr-only sm:hidden">Call the clinic</span>
          </a>
          <Link
            to="/"
            className="group inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-muted transition hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Back to website
            <ArrowUpRight
              size={16}
              aria-hidden="true"
              className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </Link>
        </nav>
      </div>
    </header>
  );
}

export default BookingHeader;
