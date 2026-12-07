import { Link } from "react-router-dom";
import { CalendarCheck, MessageCircle, Phone } from "lucide-react";

import { BOOKING_ROUTE, phoneUrl, whatsappUrl } from "../homeContent";
import { focusRing } from "./ui";

const iconButton = `flex size-12 shrink-0 items-center justify-center rounded-xl border border-[#ECE8E3] bg-white text-[#111111] ${focusRing}`;

function MobileActionBar() {
  return (
    <nav
      aria-label="Quick actions"
      className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-[#ECE8E3] bg-white/95 p-3 backdrop-blur-md md:hidden"
      style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
    >
      <a href={phoneUrl} className={iconButton}>
        <Phone size={20} aria-hidden="true" />
        <span className="sr-only">Call clinic</span>
      </a>
      <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={iconButton}>
        <MessageCircle size={20} aria-hidden="true" />
        <span className="sr-only">WhatsApp us (opens in a new tab)</span>
      </a>
      <Link
        to={BOOKING_ROUTE}
        className={`flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#E30613] text-base font-semibold text-white ${focusRing}`}
      >
        <CalendarCheck size={18} aria-hidden="true" />
        Book Appointment
      </Link>
    </nav>
  );
}

export default MobileActionBar;
