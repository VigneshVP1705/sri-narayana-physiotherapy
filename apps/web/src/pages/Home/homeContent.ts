import {
  Activity,
  CalendarCheck,
  Dumbbell,
  HandHeart,
  HeartPulse,
  Move,
  Sparkles,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import { clinicConfig } from "../../config/clinic";

export type NavItem = { label: string; href: string };

export type IconItem = {
  icon: LucideIcon;
  title: string;
  description: string;
};

export type TeamMember = {
  name: string;
  role: string;
  photo?: string;
  bio?: string;
};

export const BOOKING_ROUTE = "/book-appointment";

export const whatsappUrl = `https://wa.me/${clinicConfig.contact.whatsapp}`;
export const phoneUrl = `tel:${clinicConfig.contact.phone}`;

export const locationLabel = [
  clinicConfig.location.area,
  clinicConfig.location.city,
  clinicConfig.location.state,
]
  .filter(Boolean)
  .join(", ");

export const navItems: NavItem[] = [
  { label: "Home", href: "#home" },
  { label: "About", href: "#about" },
  { label: "Treatments", href: "#treatments" },
  { label: "Contact", href: "#contact" },
];

export const highlights: IconItem[] = [
  {
    icon: UserRound,
    title: "Personalized care",
    description: "Care planned around your needs, goals and daily routine.",
  },
  {
    icon: Move,
    title: "Movement first",
    description: "A focus on helping you move with more comfort and confidence.",
  },
  {
    icon: HeartPulse,
    title: "Recovery support",
    description: "Guidance through each step of your physiotherapy journey.",
  },
];

export const treatments: IconItem[] = [
  {
    icon: Activity,
    title: "Pain Management",
    description: "Physiotherapy support for pain and movement-related concerns.",
  },
  {
    icon: HeartPulse,
    title: "Rehabilitation",
    description: "Individualized rehabilitation to support functional recovery.",
  },
  {
    icon: Dumbbell,
    title: "Sports Physiotherapy",
    description:
      "Rehabilitation and movement support for sports-related injuries.",
  },
  {
    icon: Move,
    title: "Mobility & Exercise",
    description:
      "Exercise-based support to improve mobility and physical function.",
  },
];

export const reasons: IconItem[] = [
  {
    icon: HandHeart,
    title: "Patient-focused care",
    description:
      "You are listened to, and your comfort comes first at every session.",
  },
  {
    icon: Sparkles,
    title: "Personalized treatment",
    description:
      "Your physiotherapy is tailored to you rather than a one-size-fits-all plan.",
  },
  {
    icon: HeartPulse,
    title: "Recovery support",
    description:
      "Ongoing guidance to help you build mobility and return to daily activities.",
  },
  {
    icon: CalendarCheck,
    title: "Easy to reach",
    description:
      "Book online, call the clinic or message us directly on WhatsApp.",
  },
];

/**
 * Add verified team members here to display the team section.
 * The section stays hidden while this list is empty.
 */
export const teamMembers: TeamMember[] = [];
