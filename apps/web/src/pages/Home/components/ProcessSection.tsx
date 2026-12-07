import { SectionHeading } from "./ui";

const steps = [
  {
    title: "Book your visit",
    description: "Book online, call the clinic or send a WhatsApp message.",
  },
  {
    title: "Initial assessment",
    description: "We listen to your concerns and understand how you move.",
  },
  {
    title: "Your care plan",
    description: "Physiotherapy planned around your needs and daily routine.",
  },
  {
    title: "Ongoing support",
    description: "Guidance at each session as you work towards your goals.",
  },
];

function ProcessSection() {
  return (
    <section aria-labelledby="process-heading" className="px-5 pb-20 sm:px-6 md:pb-28">
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          id="process-heading"
          eyebrow="Your First Visit"
          title="What to expect, step by step"
          align="center"
        />

        <ol className="relative mt-14 grid gap-10 md:grid-cols-4 md:gap-6">
          <span
            className="absolute left-6 top-6 hidden h-px w-[calc(100%-3rem)] bg-[#ECE8E3] md:block"
            aria-hidden="true"
          />
          {steps.map((step, index) => (
            <li key={step.title} className="relative flex gap-5 md:flex-col md:gap-6">
              <span className="relative flex size-12 shrink-0 items-center justify-center rounded-full border-4 border-white bg-[#E30613] text-base font-bold text-white shadow-md shadow-red-900/20">
                {index + 1}
              </span>
              <div>
                <h3 className="text-lg font-semibold text-[#111111]">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5C5853]">{step.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default ProcessSection;
