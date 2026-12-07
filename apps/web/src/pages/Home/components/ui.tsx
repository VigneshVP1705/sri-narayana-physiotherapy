import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, MessageCircle } from "lucide-react";

import { BOOKING_ROUTE, whatsappUrl } from "../homeContent";

export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E30613] focus-visible:ring-offset-2";

const buttonBase = `inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-6 py-3 text-base font-semibold transition duration-200 ${focusRing}`;

export const buttonStyles = {
  primary: `${buttonBase} bg-[#E30613] text-white shadow-sm shadow-red-900/10 hover:bg-[#C70511] hover:shadow-md`,
  secondary: `${buttonBase} border border-[#E4E0DA] bg-white text-[#111111] hover:border-[#111111]`,
  dark: `${buttonBase} bg-[#111111] text-white hover:bg-black`,
};

export function BookButton({
  label = "Book an Appointment",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <Link to={BOOKING_ROUTE} className={`group ${buttonStyles.primary} ${className}`}>
      {label}
      <ArrowRight
        size={18}
        aria-hidden="true"
        className="transition-transform duration-200 group-hover:translate-x-0.5"
      />
    </Link>
  );
}

export function WhatsAppButton({
  label = "WhatsApp Us",
  variant = "secondary",
  className = "",
}: {
  label?: string;
  variant?: "secondary" | "dark";
  className?: string;
}) {
  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`${buttonStyles[variant]} ${className}`}
    >
      <MessageCircle size={18} aria-hidden="true" />
      {label}
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  id,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  id?: string;
}) {
  const centered = align === "center";
  return (
    <div className={centered ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#E30613]">
        {eyebrow}
      </p>
      <h2
        id={id}
        className="mt-3 text-balance text-3xl font-bold tracking-tight text-[#111111] md:text-4xl"
      >
        {title}
      </h2>
      {description ? (
        <p className="mt-4 text-pretty text-base leading-relaxed text-[#5C5853] md:text-lg">
          {description}
        </p>
      ) : null}
    </div>
  );
}
