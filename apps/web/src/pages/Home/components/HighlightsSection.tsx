import { Plus } from "lucide-react";

import { highlights, treatments } from "../homeContent";

const ribbonItems = [
  ...treatments.map((t) => t.title),
  ...highlights.map((h) => h.title),
];

function HighlightsSection() {
  return (
    <>
      <div className="overflow-hidden bg-[#E30613] py-4 text-white" aria-hidden="true">
        <div className="animate-clinic-marquee flex w-max">
          {[0, 1].map((copy) => (
            <ul key={copy} className="flex shrink-0 items-center">
              {ribbonItems.map((item) => (
                <li
                  key={`${copy}-${item}`}
                  className="flex items-center gap-6 px-6 text-lg font-semibold tracking-tight md:text-xl"
                >
                  <span className="home-heading">{item}</span>
                  <Plus size={18} className="opacity-70" />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>

      <section aria-label="Our approach" className="px-5 pt-16 sm:px-6 md:pt-24">
        <ul className="mx-auto grid max-w-7xl gap-4 md:grid-cols-3">
          {highlights.map(({ icon: Icon, title, description }) => (
            <li
              key={title}
              className="flex items-start gap-4 rounded-3xl bg-[#F6F4F1] p-6 md:p-8"
            >
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white text-[#E30613] shadow-sm">
                <Icon size={22} aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-lg font-semibold text-[#111111]">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-[#5C5853]">{description}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export default HighlightsSection;
