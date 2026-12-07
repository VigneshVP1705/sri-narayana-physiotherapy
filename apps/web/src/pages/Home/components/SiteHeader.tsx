import { useId, useState, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";

import { clinicConfig } from "../../../config/clinic";
import { BOOKING_ROUTE, navItems } from "../homeContent";
import { focusRing } from "./ui";

function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();

  const closeMenu = () => setMenuOpen(false);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") closeMenu();
  };

  return (
    <header
      className="sticky top-0 z-50 border-b border-[#ECE8E3] bg-white/90 backdrop-blur-md"
      onKeyDown={handleKeyDown}
    >
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-3 sm:px-6 md:py-4"
      >
        <a href="#home" className={`shrink-0 rounded-md ${focusRing}`} onClick={closeMenu}>
          <img
            src="/assets/clinic-logo.webp"
            alt={clinicConfig.name}
            className="h-10 w-auto object-contain md:h-14"
          />
        </a>

        <ul className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                className={`rounded-lg px-4 py-2 text-sm font-medium text-[#3A3734] transition-colors hover:bg-[#F6F4F1] hover:text-[#111111] ${focusRing}`}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <Link
            to={BOOKING_ROUTE}
            className={`hidden min-h-11 items-center whitespace-nowrap sm:inline-flex rounded-xl bg-[#E30613] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#C70511] md:px-5 ${focusRing}`}
          >
            Book Appointment
          </Link>

          <button
            type="button"
            className={`inline-flex size-11 items-center justify-center rounded-xl border border-[#ECE8E3] text-[#111111] md:hidden ${focusRing}`}
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            <span className="sr-only">{menuOpen ? "Close menu" : "Open menu"}</span>
          </button>
        </div>
      </nav>

      <div
        id={menuId}
        hidden={!menuOpen}
        className="border-t border-[#ECE8E3] bg-white md:hidden"
      >
        <ul className="mx-auto flex max-w-7xl flex-col px-5 py-3">
          {navItems.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                onClick={closeMenu}
                className={`flex min-h-12 items-center rounded-lg px-3 text-base font-medium text-[#111111] hover:bg-[#F6F4F1] ${focusRing}`}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}

export default SiteHeader;
