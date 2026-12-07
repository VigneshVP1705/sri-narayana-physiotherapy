import { reasons } from "../homeContent";
import { BookButton } from "./ui";

function WhyChooseSection() {
  return (
    <section
      aria-labelledby="why-heading"
      className="bg-[#111111] px-5 py-16 text-white sm:px-6 md:py-28"
    >
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[2fr_3fr] lg:gap-20">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#FF5A64]">
            Why Choose Us
          </p>
          <h2
            id="why-heading"
            className="mt-3 text-balance text-3xl font-bold tracking-tight md:text-4xl"
          >
            Care that centres on you and your recovery
          </h2>
          <p className="mt-4 text-pretty text-base leading-relaxed text-[#BDB8B2] md:text-lg">
            Every visit is about helping you move with more ease, at a pace
            that suits you.
          </p>
          <BookButton className="mt-8 w-full sm:w-auto" />
        </div>

        <ul className="grid gap-px overflow-hidden rounded-3xl border border-white/10 bg-white/10 sm:grid-cols-2">
          {reasons.map(({ icon: Icon, title, description }) => (
            <li key={title} className="bg-[#111111] p-7 md:p-8">
              <Icon size={24} className="text-[#FF5A64]" aria-hidden="true" />
              <h3 className="mt-6 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#BDB8B2]">{description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default WhyChooseSection;
