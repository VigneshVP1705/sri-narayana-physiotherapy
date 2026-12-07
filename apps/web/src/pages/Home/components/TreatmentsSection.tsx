import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

import { BOOKING_ROUTE, treatments } from "../homeContent";
import { SectionHeading, WhatsAppButton, focusRing } from "./ui";

function TreatmentsSection() {
  return (
    <section
      id="treatments"
      aria-labelledby="treatments-heading"
      className="scroll-mt-24 px-5 py-16 sm:px-6 md:py-28"
    >
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          id="treatments-heading"
          eyebrow="Our Services"
          title="Physiotherapy services for everyday movement"
          description="Explore our physiotherapy service categories. Specific treatments can be confirmed with our clinic."
        />

        <ul className="mt-8 grid gap-3 sm:mt-12 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {treatments.map(({ icon: Icon, title, description }) => (
            <li key={title}>
              <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-[#ECE8E3] bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-[#F3C9CC] hover:shadow-xl hover:shadow-black/5 sm:p-7 md:p-8">
                <div className="flex items-start justify-between gap-4">
                  <span className="flex size-12 items-center justify-center rounded-2xl sm:size-14 bg-[#FDECEE] text-[#E30613] transition-colors duration-300 group-hover:bg-[#E30613] group-hover:text-white">
                    <Icon size={26} aria-hidden="true" />
                  </span>
                  <ArrowUpRight
                    size={22}
                    aria-hidden="true"
                    className="text-[#C9C3BC] transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#E30613]"
                  />
                </div>
                <h3 className="mt-5 text-xl font-bold sm:mt-10 sm:text-2xl tracking-tight text-[#111111]">{title}</h3>
                <p className="mt-3 flex-1 text-base leading-relaxed text-[#5C5853]">
                  {description}
                </p>
                <Link
                  to={BOOKING_ROUTE}
                  className={`mt-3 inline-flex min-h-11 sm:mt-6 items-center gap-1.5 self-start rounded-md text-sm font-semibold text-[#E30613] after:absolute after:inset-0 after:content-[''] ${focusRing}`}
                >
                  Book a visit
                  <span className="sr-only">for {title}</span>
                </Link>
              </article>
            </li>
          ))}

          <li className="sm:col-span-2">
            <div className="flex h-full flex-col justify-between gap-8 rounded-3xl bg-[#111111] p-7 text-white md:flex-row md:items-end md:p-10">
              <div className="max-w-md">
                <h3 className="text-balance text-2xl font-bold tracking-tight md:text-3xl">
                  Not sure which service you need?
                </h3>
                <p className="mt-3 text-base leading-relaxed text-[#BDB8B2]">
                  Tell us what you are experiencing and our clinic will guide
                  you to the right appointment.
                </p>
              </div>
              <WhatsAppButton
                label="Ask on WhatsApp"
                className="w-full shrink-0 md:w-auto"
              />
            </div>
          </li>
        </ul>
      </div>
    </section>
  );
}

export default TreatmentsSection;
