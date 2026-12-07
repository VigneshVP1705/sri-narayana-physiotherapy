import { UserRound } from "lucide-react";

import type { TeamMember } from "../homeContent";
import { SectionHeading } from "./ui";

function TeamSection({ members }: { members: TeamMember[] }) {
  if (members.length === 0) return null;

  return (
    <section aria-labelledby="team-heading" className="px-5 py-16 sm:px-6 md:py-28">
      <div className="mx-auto max-w-7xl">
        <SectionHeading id="team-heading" eyebrow="Our Team" title="Meet our physiotherapists" />

        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((member) => (
            <li
              key={member.name}
              className="overflow-hidden rounded-3xl border border-[#ECE8E3] bg-white"
            >
              <div className="aspect-[4/3] bg-[#F6F4F1]">
                {member.photo ? (
                  <img
                    src={member.photo}
                    alt={`Portrait of ${member.name}`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-[#C9C3BC]">
                    <UserRound size={56} aria-hidden="true" />
                  </div>
                )}
              </div>
              <div className="p-6">
                <h3 className="text-lg font-bold text-[#111111]">{member.name}</h3>
                <p className="mt-1 text-sm font-medium text-[#E30613]">{member.role}</p>
                {member.bio ? (
                  <p className="mt-3 text-sm leading-relaxed text-[#5C5853]">{member.bio}</p>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default TeamSection;
