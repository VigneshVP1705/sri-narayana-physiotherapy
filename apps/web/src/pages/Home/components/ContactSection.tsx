import { MapPin, MessageCircle, Navigation, Phone } from "lucide-react";

import { clinicConfig } from "../../../config/clinic";
import { phoneUrl, whatsappUrl } from "../homeContent";
import { BookButton, SectionHeading, WhatsAppButton, buttonStyles, focusRing } from "./ui";

const mapQuery = encodeURIComponent(
  `${clinicConfig.name}, ${clinicConfig.location.address}, ${clinicConfig.location.state}`,
);
const mapEmbedUrl = `https://www.google.com/maps?q=${mapQuery}&output=embed`;
const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

function ContactSection() {
  const contactRows = [
    { icon: Phone, label: "Phone", value: clinicConfig.contact.phone, href: phoneUrl, external: false },
    {
      icon: MessageCircle,
      label: "WhatsApp",
      value: `+${clinicConfig.contact.whatsapp}`,
      href: whatsappUrl,
      external: true,
    },
  ];

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="scroll-mt-24 px-5 py-16 sm:px-6 md:py-28"
    >
      <div className="mx-auto max-w-7xl overflow-hidden rounded-[2rem] border border-[#ECE8E3] bg-white lg:rounded-[2.5rem]">
        <div className="grid gap-10 p-6 sm:p-10 lg:grid-cols-2 lg:gap-16 lg:p-14">
          <div>
            <SectionHeading
              id="contact-heading"
              eyebrow="Contact"
              title="Ready to book an appointment?"
              description={`Get in touch with ${clinicConfig.name}. Book online, call, or send us a message on WhatsApp.`}
            />
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <BookButton className="w-full sm:w-auto" />
              <WhatsAppButton className="w-full sm:w-auto" />
              <a href={phoneUrl} className={`${buttonStyles.dark} w-full sm:w-auto`}>
                <Phone size={18} aria-hidden="true" />
                Call Clinic
              </a>
            </div>

            <dl className="mt-10 grid gap-3 sm:grid-cols-2">
              {contactRows.map(({ icon: Icon, label, value, href, external }) => (
                <div key={label} className="flex items-start gap-4 rounded-2xl bg-[#F6F4F1] p-5">
                  <Icon size={20} className="mt-0.5 shrink-0 text-[#E30613]" aria-hidden="true" />
                  <div>
                    <dt className="text-sm text-[#5C5853]">{label}</dt>
                    <dd>
                      <a
                        href={href}
                        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className={`rounded-md text-base font-semibold text-[#111111] underline-offset-4 hover:underline ${focusRing}`}
                      >
                        {value}
                        {external ? <span className="sr-only"> (opens in a new tab)</span> : null}
                      </a>
                    </dd>
                  </div>
                </div>
              ))}
              <div className="flex items-start gap-4 rounded-2xl bg-[#F6F4F1] p-5 sm:col-span-2">
                <MapPin size={20} className="mt-0.5 shrink-0 text-[#E30613]" aria-hidden="true" />
                <div>
                  <dt className="text-sm text-[#5C5853]">Address</dt>
                  <dd className="text-base font-semibold leading-relaxed text-[#111111]">
                    {clinicConfig.location.address}
                    <span className="block text-sm font-normal text-[#5C5853]">
                      {clinicConfig.location.state}, {clinicConfig.location.country}
                    </span>
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          <div className="relative min-h-80 overflow-hidden rounded-3xl bg-[#ECE8E3]">
            <iframe
              title={`Map showing ${clinicConfig.name}`}
              src={mapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="absolute inset-0 size-full border-0 grayscale-[0.3]"
            />
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`absolute bottom-4 left-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-[#111111] shadow-lg shadow-black/10 hover:text-[#E30613] ${focusRing}`}
            >
              <Navigation size={16} className="text-[#E30613]" aria-hidden="true" />
              Get directions
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ContactSection;
