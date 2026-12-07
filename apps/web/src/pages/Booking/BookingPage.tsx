
import { useState, useRef } from "react";
import type { FormEvent } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  HeartPulse,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { Link } from "react-router-dom";
import { clinicConfig } from "../../config/clinic";
import {
  createBooking,
  getAvailableSlots,
  type AvailableSlot,
} from "../../services/api";

const treatments = [
  "General Physiotherapy Consultation",
  "Pain Management",
  "Orthopedic Rehabilitation",
  "Sports Injury Rehabilitation",
  "Post-Surgical Rehabilitation",
  "Neurological Rehabilitation",
  "Mobility and Exercise",
  "Other / Not Sure",
];

const fieldClass =
  "w-full rounded-xl border border-[#E8E5E1] bg-white px-4 py-3.5 text-sm text-[#242321] outline-none transition duration-200 placeholder:text-[#AAA49D] hover:border-[#C9C2B9] focus:border-[#E30613] focus:ring-4 focus:ring-red-50";

const today = new Date().toLocaleDateString("en-CA", {
  timeZone: "Asia/Kolkata",
});

function BookingPage() {
  const [form, setForm] = useState({
    patientName: "",
    phone: "",
    email: "",
    treatment: "",
    date: "",
    notes: "",
  });
const slotRequestId = useRef(0);
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotError, setSlotError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [booking, setBooking] = useState<{
    id: string;
    date: string;
    time: string;
    status: string;
  } | null>(null);

  const updateField = (
    field: keyof typeof form,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };


async function handleDateChange(date: string) {
  // Invalidate any previous request so an older response
  // cannot overwrite the latest selected date.
  const requestId = ++slotRequestId.current;

  setForm((previous) => ({
    ...previous,
    date,
  }));

  setSelectedSlot("");
  setSlots([]);
  setSlotError("");

  if (!date) {
    setLoadingSlots(false);
    return;
  }

  setLoadingSlots(true);

  try {
    const result = await getAvailableSlots(date, 30);

    if (requestId !== slotRequestId.current) return;

    setSlots(result.available_slots ?? []);
  } catch (error) {
    if (requestId !== slotRequestId.current) return;

    setSlotError(
      error instanceof Error
        ? error.message
        : "Unable to load appointment times."
    );
  } finally {
    if (requestId === slotRequestId.current) {
      setLoadingSlots(false);
    }
  }
}


  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setSubmitError("");

    if (!selectedSlot) {
      setSubmitError("Please select an available appointment time.");
      return;
    }

    setSubmitting(true);

    try {
      const result = await createBooking({
        patient: {
          full_name: form.patientName.trim(),
          phone: form.phone.trim(),
          ...(form.email.trim()
            ? { email: form.email.trim() }
            : {}),
        },
        appointment: {
          appointment_date: form.date,
          appointment_time: selectedSlot,
          reason: [
            `Treatment: ${form.treatment}`,
            form.notes.trim()
              ? `Additional notes: ${form.notes.trim()}`
              : "",
          ]
            .filter(Boolean)
            .join(". "),
          duration_minutes: 30,
        },
      });

      setBooking({
        id: result.data.id,
        date: result.data.appointment_date,
        time: result.data.appointment_time,
        status: result.data.status,
      });
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "We couldn't submit your booking. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const formattedDate = (date: string) =>
    new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  const formattedTime = (time: string) => {
    const [hours, minutes] = time.split(":").map(Number);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);

    return date.toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  if (booking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F3EF] px-5 py-12">
        <div className="w-full max-w-xl rounded-[2rem] border border-[#EAE6DF] bg-white p-8 text-center shadow-[0_25px_80px_rgba(35,30,20,0.08)] md:p-12">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-50 text-green-600">
            <CheckCircle2 size={42} />
          </div>

          <p className="mt-7 text-xs font-bold uppercase tracking-[0.22em] text-[#E30613]">
            Request received
          </p>

          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#191817] md:text-4xl">
            You're one step closer to feeling better.
          </h1>

          <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-[#77716A]">
            Your appointment request has been submitted.
            Our clinic team will review it and contact you
            to confirm your appointment.
          </p>

          <div className="mt-8 rounded-2xl bg-[#F8F7F4] p-6 text-left">
            <div className="flex justify-between gap-4 border-b border-[#E9E5DE] pb-4">
              <span className="text-sm text-[#817B73]">Booking reference</span>
              <span className="text-sm font-semibold text-[#242321]">
                {booking.id.slice(0, 8).toUpperCase()}
              </span>
            </div>

            <div className="flex justify-between gap-4 border-b border-[#E9E5DE] py-4">
              <span className="text-sm text-[#817B73]">Date</span>
              <span className="text-sm font-semibold text-[#242321]">
                {formattedDate(booking.date)}
              </span>
            </div>

            <div className="flex justify-between gap-4 border-b border-[#E9E5DE] py-4">
              <span className="text-sm text-[#817B73]">Time</span>
              <span className="text-sm font-semibold text-[#242321]">
                {formattedTime(booking.time)}
              </span>
            </div>

            <div className="flex justify-between gap-4 pt-4">
              <span className="text-sm text-[#817B73]">Status</span>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold capitalize text-amber-700">
                {booking.status}
              </span>
            </div>
          </div>

          <Link
            to="/"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#E30613] px-7 py-4 text-sm font-bold text-white transition hover:bg-[#BD0610]"
          >
            Back to homepage <ArrowRight size={17} />
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F3EF] text-[#201F1D]">
      {/* Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#EAE6DF] bg-[#F5F3EF]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-5 py-4 md:px-10">
          <Link to="/" className="flex items-center gap-3">
            <img
              src="/assets/clinic-logo.webp"
              alt="Sri Narayana Physiotherapy Clinic"
              className="h-11 w-auto object-contain"
            />
          </Link>

          <Link
            to="/"
            className="group flex items-center gap-2 text-sm font-semibold text-[#625D56] transition hover:text-[#E30613]"
          >
            Back to website
            <ArrowUpRight
              size={16}
              className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-[1440px] px-5 pb-12 pt-12 md:px-10 md:pb-20 md:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_0.9fr]">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E6DCD5] bg-white/70 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-[#8A3B36]">
              <Sparkles size={14} />
              Care that moves with you
            </div>

            <h1 className="mt-7 text-[clamp(3.2rem,7vw,6.6rem)] font-semibold leading-[0.98] tracking-[-0.065em] text-[#1C1B19]">
              Your journey
              <br />
              to better
              <span className="relative ml-3 inline-block text-[#E30613]">
                movement.
              </span>
            </h1>

            <p className="mt-7 max-w-lg text-base leading-8 text-[#77716A] md:text-lg">
              Thoughtful physiotherapy care starts with a
              simple conversation. Choose a time that works
              for you and let our team take it from there.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4 text-sm text-[#625D56]">
              <div className="flex items-center gap-2">
                <ShieldCheck size={18} className="text-[#E30613]" />
                Personalised care
              </div>
              <div className="flex items-center gap-2">
                <Clock3 size={18} className="text-[#E30613]" />
                Easy appointment requests
              </div>
            </div>
          </div>

          {/* Image panel */}
          <div className="relative min-h-[340px] overflow-hidden rounded-[2rem] bg-[#DAD4CA] shadow-[0_25px_70px_rgba(42,35,25,0.12)] md:min-h-[480px]">
            <img
              src="/assets/physiotherapy-hero.webp"
              alt="Physiotherapy care and rehabilitation"
              className="absolute inset-0 h-full w-full object-cover"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent" />

            <div className="absolute bottom-0 left-0 right-0 p-7 text-white md:p-9">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-white/70">
                Sri Narayana Physiotherapy Clinic
              </span>
              <h2 className="mt-3 max-w-sm text-2xl font-semibold leading-tight md:text-3xl">
                Every movement matters. Every step counts.
              </h2>
              <div className="mt-5 flex items-center gap-2 text-sm text-white/80">
                <MapPin size={16} />
                Sothupakkam, Tamil Nadu
              </div>
            </div>

            <div className="absolute right-5 top-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/30 bg-white/20 text-white shadow-lg backdrop-blur-md">
              <HeartPulse size={27} />
            </div>
          </div>
        </div>
      </section>

      {/* Booking area */}
      <section className="border-t border-[#E9E4DC] bg-white py-16 md:py-24">
        <div className="mx-auto max-w-[1440px] px-5 md:px-10">
          <div className="mb-12 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#E30613]">
              Your appointment
            </p>
            <h2 className="mt-4 text-4xl font-semibold tracking-[-0.05em] text-[#1C1B19] md:text-5xl">
              Let's get you moving.
            </h2>
            <p className="mt-4 text-base leading-7 text-[#817B73]">
              Complete the details below. Choose from the
              appointment times currently available.
            </p>
          </div>

          <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
            {/* Form */}
            <form
              onSubmit={handleSubmit}
              className="rounded-[2rem] border border-[#EAE6DF] bg-white p-6 shadow-[0_15px_60px_rgba(35,30,20,0.045)] md:p-10"
            >
              {/* Patient details */}
              <div>
                <div className="mb-7 flex items-center gap-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FCEBED] text-[#E30613]">
                    <UserRound size={21} />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold">Your details</h3>
                    <p className="mt-1 text-xs text-[#99928A]">
                      Tell us how to reach you
                    </p>
                  </div>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <label className="mb-2 block text-sm font-semibold">
                      Full name <span className="text-[#E30613]">*</span>
                    </label>
                    <input
                      required
                      maxLength={100}
                      autoComplete="name"
                      value={form.patientName}
                      onChange={(e) =>
                        updateField("patientName", e.target.value)
                      }
                      placeholder="Your full name"
                      className={fieldClass}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Mobile number <span className="text-[#E30613]">*</span>
                    </label>
                    <input
                      required
                      type="tel"
                      inputMode="numeric"
                      pattern="[6-9][0-9]{9}"
                      maxLength={10}
                      autoComplete="tel-national"
                      value={form.phone}
                      onChange={(e) =>
                        updateField(
                          "phone",
                          e.target.value.replace(/\D/g, "").slice(0, 10)
                        )
                      }
                      placeholder="10-digit mobile number"
                      className={fieldClass}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Email address
                    </label>
                    <input
                      type="email"
                      autoComplete="email"
                      value={form.email}
                      onChange={(e) =>
                        updateField("email", e.target.value)
                      }
                      placeholder="Optional"
                      className={fieldClass}
                    />
                  </div>
                </div>
              </div>

              <div className="my-10 h-px bg-[#EEEAE4]" />

              {/* Treatment */}
              <div>
                <div className="mb-7 flex items-center gap-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FCEBED] text-[#E30613]">
                    <Stethoscope size={21} />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold">What brings you in?</h3>
                    <p className="mt-1 text-xs text-[#99928A]">
                      Choose the closest option
                    </p>
                  </div>
                </div>

                <label className="mb-2 block text-sm font-semibold">
                  Treatment <span className="text-[#E30613]">*</span>
                </label>
                <select
                  required
                  value={form.treatment}
                  onChange={(e) =>
                    updateField("treatment", e.target.value)
                  }
                  className={fieldClass}
                >
                  <option value="">Select a treatment</option>
                  {treatments.map((treatment) => (
                    <option key={treatment} value={treatment}>
                      {treatment}
                    </option>
                  ))}
                </select>
              </div>

              <div className="my-10 h-px bg-[#EEEAE4]" />

              {/* Schedule */}
              <div>
                <div className="mb-7 flex items-center gap-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FCEBED] text-[#E30613]">
                    <CalendarDays size={21} />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold">Find your time</h3>
                    <p className="mt-1 text-xs text-[#99928A]">
                      Select a date and available appointment
                    </p>
                  </div>
                </div>

                <label className="mb-2 block text-sm font-semibold">
                  Appointment date <span className="text-[#E30613]">*</span>
                </label>
                <input
                  required
                  type="date"
                  min={today}
                  value={form.date}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className={fieldClass}
                />

                {form.date && (
                  <div className="mt-7">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold">
                        Available appointment times
                      </p>
                      <span className="text-xs text-[#99928A]">
                        30-minute session
                      </span>
                    </div>

                    {loadingSlots && (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {Array.from({ length: 6 }).map((_, index) => (
                          <div
                            key={index}
                            className="h-12 animate-pulse rounded-xl bg-[#F1EFEB]"
                          />
                        ))}
                      </div>
                    )}

                    {!loadingSlots && slotError && (
                      <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
                        {slotError}
                      </div>
                    )}

                    {!loadingSlots &&
                      !slotError &&
                      slots.length === 0 && (
                        <div className="rounded-2xl border border-dashed border-[#DDD6CC] bg-[#FAF9F7] px-5 py-8 text-center">
                          <CalendarDays
                            size={25}
                            className="mx-auto text-[#A49C91]"
                          />
                          <p className="mt-3 text-sm font-semibold">
                            No available times for this date
                          </p>
                          <p className="mt-1 text-xs text-[#99928A]">
                            Please select another date.
                          </p>
                        </div>
                      )}

                    {!loadingSlots && !slotError && slots.length > 0 && (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {slots.map((slot) => {
                          const selected = selectedSlot === slot.time;

                          return (
                            <button
                              key={slot.time}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => setSelectedSlot(slot.time)}
                              className={`group flex items-center justify-center gap-2 rounded-xl border px-3 py-3.5 text-sm font-semibold transition duration-200 ${
                                selected
                                  ? "border-[#E30613] bg-[#E30613] text-white shadow-lg shadow-red-100"
                                  : "border-[#EAE6DF] bg-white text-[#45413C] hover:-translate-y-0.5 hover:border-[#E30613] hover:text-[#E30613]"
                              }`}
                            >
                              {selected && <Check size={15} />}
                              {formattedTime(slot.time)}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {slots.length > 0 && !loadingSlots && (
                      <p className="mt-3 text-xs text-[#99928A]">
                        Available times are updated from the clinic schedule.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="my-10 h-px bg-[#EEEAE4]" />

              {/* Notes */}
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Anything else we should know?
                </label>
                <textarea
                  rows={4}
                  maxLength={500}
                  value={form.notes}
                  onChange={(e) =>
                    updateField("notes", e.target.value)
                  }
                  placeholder="Share any additional information (optional)"
                  className={`${fieldClass} resize-y`}
                />
                <p className="mt-2 text-right text-xs text-[#AAA49D]">
                  {form.notes.length}/500
                </p>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="mt-7 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700"
                >
                  {submitError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !selectedSlot || loadingSlots}
                className="mt-8 flex w-full items-center justify-center gap-3 rounded-xl bg-[#E30613] px-6 py-4 text-sm font-bold text-white shadow-[0_10px_25px_rgba(227,6,19,0.17)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#BD0610] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
              >
                {submitting ? "Submitting your request..." : "Request appointment"}
                {!submitting && <ArrowRight size={18} />}
              </button>

              <p className="mt-4 text-center text-xs leading-6 text-[#99928A]">
                Your appointment remains pending until the clinic confirms it.
              </p>
            </form>

            {/* Booking summary / trust panel */}
            <aside className="space-y-5 lg:sticky lg:top-28">
              <div className="overflow-hidden rounded-[2rem] bg-[#1B1A18] p-7 text-white md:p-8">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
                  <HeartPulse size={25} className="text-[#FF6B70]" />
                </div>

                <p className="mt-7 text-xs font-bold uppercase tracking-[0.2em] text-white/45">
                  Your care journey
                </p>

                <h3 className="mt-3 text-3xl font-semibold leading-tight tracking-tight">
                  Good care begins with a conversation.
                </h3>

                <p className="mt-4 text-sm leading-7 text-white/60">
                  Send your request and our clinic team will
                  contact you to confirm the appointment.
                </p>

                <div className="mt-8 space-y-5">
                  {[
                    "Choose a convenient date",
                    "Select an available time",
                    "Our team confirms your request",
                  ].map((item, index) => (
                    <div key={item} className="flex items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-bold text-[#FF7A7E]">
                        0{index + 1}
                      </span>
                      <span className="text-sm text-white/80">{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-[2rem] border border-[#EAE6DF] bg-[#F8F7F4] p-7">
                <h3 className="font-semibold">Need help booking?</h3>
                <p className="mt-2 text-sm leading-6 text-[#817B73]">
                  Prefer speaking with someone? Contact the clinic directly.
                </p>

                <a
                  href={`tel:${clinicConfig.contact.phone}`}
                  className="mt-5 flex items-center justify-between rounded-xl border border-[#E4DED5] bg-white p-4 transition hover:border-[#E30613]"
                >
                  <span className="flex items-center gap-3 text-sm font-semibold">
                    <Phone size={17} className="text-[#E30613]" />
                    Call the clinic
                  </span>
                  <ArrowUpRight size={17} className="text-[#8B847A]" />
                </a>

                <div className="mt-5 flex items-start gap-3 text-sm leading-6 text-[#817B73]">
                  <MapPin size={18} className="mt-1 shrink-0 text-[#E30613]" />
                  Sothupakkam, Tamil Nadu
                </div>
              </div>

              <div className="flex items-start gap-3 px-2 text-xs leading-6 text-[#99928A]">
                <ShieldCheck size={17} className="mt-1 shrink-0" />
                Your information is used to manage your appointment request.
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E9E4DC] bg-[#F5F3EF] px-5 py-8 md:px-10">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-3 text-xs text-[#8A847B] md:flex-row">
          <span>Sri Narayana Physiotherapy Clinic</span>
          <span>Care • Movement • Recovery</span>
        </div>
      </footer>
    </main>
  );
}

export default BookingPage;
