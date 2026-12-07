import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

interface FormSectionProps {
  step: number;
  title: string;
  description: string;
  icon: LucideIcon;
  children: ReactNode;
}

function FormSection({
  step,
  title,
  description,
  icon: Icon,
  children,
}: FormSectionProps) {
  const headingId = `booking-step-${step}`;

  return (
    <section
      aria-labelledby={headingId}
      className="border-b border-line py-8 first:pt-0 last:border-b-0 last:pb-0 md:py-10"
    >
      <div className="mb-6 flex items-center gap-4">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <Icon size={20} aria-hidden="true" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
            Step {step} of 4
          </p>
          <h2 id={headingId} className="mt-0.5 text-lg font-semibold text-ink">
            {title}
          </h2>
          <p className="sr-only">{description}</p>
        </div>
      </div>
      <p className="-mt-3 mb-6 text-sm leading-6 text-muted" aria-hidden="true">
        {description}
      </p>
      {children}
    </section>
  );
}

export default FormSection;
