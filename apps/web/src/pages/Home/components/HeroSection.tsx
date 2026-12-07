import type { CSSProperties, ReactNode } from "react";
import { MapPin, MessageCircle, Phone } from "lucide-react";

import { clinicConfig } from "../../../config/clinic";
import { locationLabel, phoneUrl, whatsappUrl } from "../homeContent";
import { BookButton, WhatsAppButton, focusRing } from "./ui";

const revealBase = "home-reveal";

function Reveal({
  delay,
  className = "",
  children,
}: {
  delay: number;
  className?: string;
  children: ReactNode;
}) {
  const style: CSSProperties = { animationDelay: `${delay}ms` };
  return (
    <div className={`${revealBase} ${className}`} style={style}>
      {children}
    </div>
  );
}

function HeroSection() {
  return (
    <section
      id="home"
      aria-labelledby="hero-heading"
      className="relative scroll-mt-24 overflow-hidden bg-[#F6F4F1] px-5 pb-14 pt-8 sm:px-6 md:pb-28 md:pt-16"
    >
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        <div>
          <Reveal delay={0}>
            <p className="inline-flex items-center gap-2 rounded-full border border-[#F3C9CC] bg-white px-3.5 py-1.5 text-sm font-semibold text-[#B0040F]">
              <span className="size-2 rounded-full bg-[#E30613]" aria-hidden="true" />
              {clinicConfig.name}
            </p>
          </Reveal>

          <Reveal delay={120}>
            <h1
              id="hero-heading"
              className="mt-5 text-[2.75rem] font-bold leading-[0.98] tracking-tight text-[#111111] sm:text-6xl lg:text-[5.5rem]"
            >
              Move Better.
              <span className="mt-1 block text-[#E30613]">
                Live{" "}
                <span className="relative inline-block">
                  Better.
                  <span
                    className="absolute -bottom-1 left-0 -z-10 h-3 w-full rounded-full bg-[#E30613]/15 md:h-4"
                    aria-hidden="true"
                  />
                </span>
              </span>
            </h1>
          </Reveal>

          <Reveal delay={240}>
            <p className="mt-7 max-w-lg text-pretty text-lg leading-relaxed text-[#5C5853] md:text-xl">
              Personalized physiotherapy care at {clinicConfig.name}, to support
              better movement, mobility and recovery.
            </p>
          </Reveal>

          <Reveal delay={360} className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <BookButton className="w-full sm:w-auto" />
            <WhatsAppButton className="w-full sm:w-auto" />
          </Reveal>

          <Reveal
            delay={480}
            className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-[#E4E0DA] pt-6 text-sm text-[#5C5853]"
          >
            <span className="inline-flex items-center gap-2">
              <MapPin size={18} className="text-[#E30613]" aria-hidden="true" />
              {locationLabel}
            </span>
            <a
              href={phoneUrl}
              className={`inline-flex items-center gap-2 rounded-md font-semibold text-[#111111] underline-offset-4 hover:underline ${focusRing}`}
            >
              <Phone size={16} className="text-[#E30613]" aria-hidden="true" />
              {clinicConfig.contact.phone}
            </a>
          </Reveal>
        </div>

        <Reveal delay={200} className="relative sm:pb-8 lg:pb-0">
          <div className="relative overflow-hidden rounded-[2rem] bg-[#ECE8E3] shadow-2xl shadow-black/10 lg:rounded-[2.5rem]">
            <img
              src="/assets/home/hero-physiotherapy.jpg"
              alt="Physiotherapist guiding a patient through a knee exercise on a treatment table"
              className="aspect-[4/3] w-full object-cover lg:aspect-[4/5]"
              fetchPriority="high"
            />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/40 to-transparent"
              aria-hidden="true"
            />
            <p className="absolute bottom-5 left-5 rounded-full bg-white/95 px-5 py-2 text-sm font-semibold text-[#111111] backdrop-blur-sm">
              Care. Movement. Recovery.
            </p>
          </div>

          <div
            className={`${revealBase} absolute -bottom-2 right-4 hidden items-center sm:flex gap-3 rounded-2xl border border-[#ECE8E3] bg-white p-3 pr-5 shadow-xl shadow-black/10 sm:right-6 lg:-left-10 lg:bottom-16 lg:right-auto`}
            style={{ animationDelay: "650ms" }}
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#E30613] text-white">
              <MessageCircle size={20} aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#111111]">Questions first?</p>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`rounded-sm text-sm text-[#5C5853] underline-offset-4 hover:text-[#E30613] hover:underline ${focusRing}`}
              >
                Message us on WhatsApp
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export default HeroSection;
