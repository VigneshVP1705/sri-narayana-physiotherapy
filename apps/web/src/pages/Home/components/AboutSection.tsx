import { Check, MapPin } from "lucide-react";

import { clinicConfig } from "../../../config/clinic";
import { SectionHeading } from "./ui";

const promises = [
  "Care planned around your needs",
  "Clear guidance at every session",
  "Easy booking by phone or WhatsApp",
];

function AboutSection() {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="scroll-mt-24 bg-[#F6F4F1] px-5 py-16 sm:px-6 md:py-28"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <div className="relative">
          <div className="overflow-hidden rounded-[2rem] bg-[#ECE8E3] lg:rounded-[2.5rem]">
            <img
              src="/assets/home/about-clinic.jpg"
              alt="Physiotherapist assisting a patient with a gentle shoulder exercise using a resistance band"
              loading="lazy"
              className="aspect-[4/3] w-full object-cover lg:aspect-[5/6]"
            />
          </div>
          <address className="absolute -bottom-6 left-4 right-4 flex items-start gap-3 rounded-2xl bg-[#111111] p-5 not-italic text-white shadow-xl shadow-black/10 sm:left-6 sm:right-auto sm:max-w-sm">
            <MapPin size={20} className="mt-0.5 shrink-0 text-[#FF5A64]" aria-hidden="true" />
            <span className="text-sm leading-relaxed">{clinicConfig.location.address}</span>
          </address>
        </div>

        <div className="pt-6 lg:pt-0">
          <SectionHeading
            id="about-heading"
            eyebrow="About Our Clinic"
            title="Supporting your journey towards better movement"
          />
          <div className="mt-6 flex flex-col gap-4 text-base leading-relaxed text-[#5C5853] md:text-lg">
            <p>
              {clinicConfig.name} provides physiotherapy services in{" "}
              {clinicConfig.location.area}, {clinicConfig.location.state}.
            </p>
            <p>
              Contact our clinic to learn more about our services and
              appointment availability.
            </p>
          </div>

          <ul className="mt-8 flex flex-col gap-3">
            {promises.map((item) => (
              <li key={item} className="flex items-center gap-3 text-base font-medium text-[#111111]">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#E30613] text-white">
                  <Check size={16} strokeWidth={3} aria-hidden="true" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export default AboutSection;
