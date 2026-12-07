import { Clock3, MapPin, ShieldCheck } from "lucide-react";

function BookingIntro() {
  return (
    <section className="mx-auto max-w-6xl px-5 pb-10 pt-10 md:px-8 md:pb-14 md:pt-16">
      <div className="grid items-end gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand">
            Appointments
          </p>
          <h1 className="mt-4 text-balance text-4xl font-semibold leading-[1.02] tracking-[-0.04em] text-ink sm:text-5xl md:text-6xl">
            Book Your Appointment
          </h1>
          <p className="mt-5 max-w-xl text-pretty text-base leading-7 text-muted md:text-lg md:leading-8">
            Thoughtful physiotherapy care starts with a simple conversation.
            Choose a time that works for you, and our team will call to confirm
            your visit.
          </p>

          <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-3 text-sm text-ink/80">
            <li className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-brand" aria-hidden="true" />
              Personalised care plan
            </li>
            <li className="flex items-center gap-2">
              <Clock3 size={18} className="text-brand" aria-hidden="true" />
              30-minute sessions
            </li>
            <li className="flex items-center gap-2">
              <MapPin size={18} className="text-brand" aria-hidden="true" />
              Sothupakkam, Tamil Nadu
            </li>
          </ul>
        </div>

        <div className="relative hidden h-64 overflow-hidden rounded-3xl bg-line lg:block">
          <img
            src="/assets/home/hero-physiotherapy.jpg"
            alt="A physiotherapist guiding a patient through a knee exercise"
            className="absolute inset-0 size-full object-cover"
          />
        </div>
      </div>
    </section>
  );
}

export default BookingIntro;
