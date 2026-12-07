import { clinicConfig } from "../../../config/clinic";
import { locationLabel, navItems, phoneUrl, whatsappUrl } from "../homeContent";
import { BookButton, focusRing } from "./ui";

const linkClass = `rounded-md text-sm text-[#BDB8B2] transition-colors hover:text-white ${focusRing} focus-visible:ring-offset-[#111111]`;

function SiteFooter() {
  return (
    <footer className="bg-[#111111] px-5 pb-8 pt-16 text-white sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-10 md:grid-cols-[2fr_1fr_1fr]">
          <div>
            <span className="inline-flex rounded-2xl bg-white px-5 py-3">
              <img
                src="/assets/clinic-logo.webp"
                alt={clinicConfig.name}
                loading="lazy"
                className="h-12 w-auto object-contain"
              />
            </span>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#BDB8B2]">
              Personalized physiotherapy care in {locationLabel}.
            </p>
            <BookButton className="mt-6 w-full sm:w-auto" />
          </div>

          <nav aria-label="Footer">
            <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-white">
              Explore
            </h2>
            <ul className="mt-4 flex flex-col gap-3">
              {navItems.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className={linkClass}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-white">
              Contact
            </h2>
            <ul className="mt-4 flex flex-col gap-3">
              <li>
                <a href={phoneUrl} className={linkClass}>
                  {clinicConfig.contact.phone}
                </a>
              </li>
              <li>
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
                  WhatsApp
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
              <li>
                <address className="text-sm not-italic leading-relaxed text-[#BDB8B2]">
                  {clinicConfig.location.address}
                </address>
              </li>
            </ul>
          </div>
        </div>

        <p className="mt-14 border-t border-white/10 pt-6 text-sm text-[#8C8781]">
          {"© "}
          {new Date().getFullYear()} {clinicConfig.name}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

export default SiteFooter;
