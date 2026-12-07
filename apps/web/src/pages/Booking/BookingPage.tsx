import { useRef, useState, useEffect } from "react";
import type { FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  LoaderCircle,
  MessageSquareText,
  Stethoscope,
  UserRound,
} from "lucide-react";
import {
  createBooking,
  getAvailableSlots,
  getPublicTherapists,
  type PublicTherapist,
  type AvailableSlot,
} from "../../services/api";
import BookingHeader from "../../components/booking/BookingHeader";
import BookingIntro from "../../components/booking/BookingIntro";
import BookingSidebar from "../../components/booking/BookingSidebar";
import BookingSuccess, {
  type SubmittedBooking,
} from "../../components/booking/BookingSuccess";
import FormField, { describedBy } from "../../components/booking/FormField";
import FormSection from "../../components/booking/FormSection";
import TimeSlotPicker from "../../components/booking/TimeSlotPicker";
import {
  fieldClass,
  fieldIds,
  firstInvalidField,
  NAME_MAX_LENGTH,
  NOTES_MAX_LENGTH,
  SESSION_MINUTES,
  today,
  treatments,
  validateBooking,
  validateField,
  type BookingErrors,
  type BookingField,
  type BookingFormValues,
} from "../../components/booking/booking-utils";

function BookingPage() {
  const [form, setForm] = useState<BookingFormValues>({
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
  const [errors, setErrors] = useState<BookingErrors>({});
  const [booking, setBooking] = useState<SubmittedBooking | null>(null);
  const [therapists, setTherapists] = useState<PublicTherapist[]>([]);
  const [selectedTherapistId, setSelectedTherapistId] = useState("");
  const [loadingTherapists, setLoadingTherapists] = useState(true);
  const [therapistError, setTherapistError] = useState("");
  const setFieldError = (field: BookingField, message?: string) =>
    setErrors((previous) => ({ ...previous, [field]: message }));

  const updateField = (field: keyof BookingFormValues, value: string) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    if (errors[field]) setFieldError(field, undefined);
  };

  const validateOnBlur = (field: keyof BookingFormValues) => {
    setFieldError(field, validateField(field, form, selectedSlot));
  };

  useEffect(() => {
    let isMounted = true;

    async function loadTherapists() {
      try {
        setLoadingTherapists(true);
        setTherapistError("");

        const data = await getPublicTherapists();

        if (isMounted) {
          setTherapists(data);
        }
      } catch (error) {
        if (isMounted) {
          setTherapistError(
            error instanceof Error
              ? error.message
              : "Unable to load therapists.",
          );
        }
      } finally {
        if (isMounted) {
          setLoadingTherapists(false);
        }
      }
    }

    loadTherapists();

    return () => {
      isMounted = false;
    };
  }, []);

  async function handleDateChange(date: string) {
    // Invalidate any previous request so an older response
    // cannot overwrite the latest selected date.
    const requestId = ++slotRequestId.current;

    setForm((previous) => ({ ...previous, date }));
    setErrors((previous) => ({
      ...previous,
      date: undefined,
      slot: undefined,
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
      const result = await getAvailableSlots(date, SESSION_MINUTES);

      if (requestId !== slotRequestId.current) return;

      setSlots(result.available_slots ?? []);
    } catch (error) {
      if (requestId !== slotRequestId.current) return;

      setSlotError(
        error instanceof Error
          ? error.message
          : "Unable to load appointment times.",
      );
    } finally {
      if (requestId === slotRequestId.current) {
        setLoadingSlots(false);
      }
    }
  }

  function handleSlotSelect(time: string) {
    setSelectedSlot(time);
    setFieldError("slot", undefined);
    setSubmitError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError("");

    const validationErrors = validateBooking(form, selectedSlot);
    const firstInvalid = firstInvalidField(validationErrors);

    if (firstInvalid) {
      setErrors(validationErrors);
      setSubmitError(
        firstInvalid === "slot" && Object.keys(validationErrors).length === 1
          ? "Please select an available appointment time."
          : "Please review the highlighted fields and try again.",
      );
      const target = document.getElementById(fieldIds[firstInvalid]);
      target?.focus();
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setSubmitting(true);

    try {
      const result = await createBooking({
        patient: {
          full_name: form.patientName.trim(),
          phone: form.phone.trim(),
          ...(form.email.trim() ? { email: form.email.trim() } : {}),
        },
        appointment: {
          appointment_date: form.date,
          appointment_time: selectedSlot,
          reason: [
            `Treatment: ${form.treatment}`,
            form.notes.trim() ? `Additional notes: ${form.notes.trim()}` : "",
          ]
            .filter(Boolean)
            .join(". "),
          duration_minutes: SESSION_MINUTES,
          therapist_id: selectedTherapistId || null,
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
          : "We couldn't submit your booking. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <BookingHeader />

      <main className="flex-1">
        {booking ? (
          <BookingSuccess booking={booking} />
        ) : (
          <>
            <BookingIntro />

            <div className="mx-auto max-w-6xl px-5 pb-16 md:px-8 md:pb-24">
              <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10">
                <form
                  noValidate
                  onSubmit={handleSubmit}
                  aria-label="Appointment request"
                  aria-busy={submitting}
                  className="rounded-3xl border border-line bg-surface p-5 shadow-[0_15px_60px_rgba(23,23,23,0.04)] sm:p-7 md:p-10"
                >
                  <fieldset disabled={submitting} className="contents">
                    <FormSection
                      step={1}
                      icon={UserRound}
                      title="Your details"
                      description="Tell us who the appointment is for and how to reach you."
                    >
                      <div className="grid gap-5 md:grid-cols-2">
                        <FormField
                          id={fieldIds.patientName}
                          label="Full name"
                          required
                          error={errors.patientName}
                          className="md:col-span-2"
                        >
                          <input
                            id={fieldIds.patientName}
                            required
                            maxLength={NAME_MAX_LENGTH}
                            autoComplete="name"
                            value={form.patientName}
                            onChange={(e) =>
                              updateField("patientName", e.target.value)
                            }
                            onBlur={() => validateOnBlur("patientName")}
                            placeholder="Patient's full name"
                            aria-invalid={Boolean(errors.patientName)}
                            aria-describedby={describedBy(
                              fieldIds.patientName,
                              undefined,
                              errors.patientName,
                            )}
                            className={fieldClass(Boolean(errors.patientName))}
                          />
                        </FormField>

                        <FormField
                          id={fieldIds.phone}
                          label="Mobile number"
                          required
                          hint="10 digits, e.g. 9876543210"
                          error={errors.phone}
                        >
                          <input
                            id={fieldIds.phone}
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
                                e.target.value.replace(/\D/g, "").slice(0, 10),
                              )
                            }
                            onBlur={() => validateOnBlur("phone")}
                            placeholder="10-digit mobile number"
                            aria-invalid={Boolean(errors.phone)}
                            aria-describedby={describedBy(
                              fieldIds.phone,
                              "hint",
                              errors.phone,
                            )}
                            className={fieldClass(Boolean(errors.phone))}
                          />
                        </FormField>

                        <FormField
                          id={fieldIds.email}
                          label="Email address"
                          optional
                          hint="For a copy of your request details"
                          error={errors.email}
                        >
                          <input
                            id={fieldIds.email}
                            type="email"
                            autoComplete="email"
                            value={form.email}
                            onChange={(e) =>
                              updateField("email", e.target.value)
                            }
                            onBlur={() => validateOnBlur("email")}
                            placeholder="name@example.com"
                            aria-invalid={Boolean(errors.email)}
                            aria-describedby={describedBy(
                              fieldIds.email,
                              "hint",
                              errors.email,
                            )}
                            className={fieldClass(Boolean(errors.email))}
                          />
                        </FormField>
                      </div>
                    </FormSection>

                    <FormSection
                      step={2}
                      icon={Stethoscope}
                      title="What brings you in?"
                      description="Choose the closest option — our physiotherapist will assess you in person."
                    >
                      <FormField
                        id={fieldIds.treatment}
                        label="Treatment"
                        required
                        error={errors.treatment}
                      >
                        <select
                          id={fieldIds.treatment}
                          required
                          value={form.treatment}
                          onChange={(e) =>
                            updateField("treatment", e.target.value)
                          }
                          onBlur={() => validateOnBlur("treatment")}
                          aria-invalid={Boolean(errors.treatment)}
                          aria-describedby={describedBy(
                            fieldIds.treatment,
                            undefined,
                            errors.treatment,
                          )}
                          className={fieldClass(Boolean(errors.treatment))}
                        >
                          <option value="">Select a treatment</option>
                          {treatments.map((treatment) => (
                            <option key={treatment} value={treatment}>
                              {treatment}
                            </option>
                          ))}
                        </select>
                      </FormField>
                    </FormSection>

                    <FormSection
                      step={3}
                      icon={CalendarDays}
                      title="Find your time"
                      description="Pick a date to see the times currently open in the clinic schedule. A suitable therapist is assigned by the clinic."
                    >
                      <div className="flex flex-col gap-6">
                        <FormField
                          id={fieldIds.date}
                          label="Appointment date"
                          required
                          error={errors.date}
                          className="sm:max-w-xs"
                        >
                          <input
                            id={fieldIds.date}
                            required
                            type="date"
                            min={today}
                            value={form.date}
                            onChange={(e) => handleDateChange(e.target.value)}
                            onBlur={() => validateOnBlur("date")}
                            aria-invalid={Boolean(errors.date)}
                            aria-describedby={describedBy(
                              fieldIds.date,
                              undefined,
                              errors.date,
                            )}
                            className={fieldClass(Boolean(errors.date))}
                          />
                        </FormField>

                        <TimeSlotPicker
                          id={fieldIds.slot}
                          date={form.date}
                          slots={slots}
                          selectedSlot={selectedSlot}
                          loading={loadingSlots}
                          loadError={slotError}
                          validationError={errors.slot}
                          onSelect={handleSlotSelect}
                          onRetry={() => handleDateChange(form.date)}
                        />

                        <FormField
                          id="booking-therapist"
                          label="Preferred therapist"
                          optional
                          hint="Choose a preferred therapist, or leave this blank for the clinic to assign one."
                        >
                          <select
                            id="booking-therapist"
                            value={selectedTherapistId}
                            onChange={(event) =>
                              setSelectedTherapistId(event.target.value)
                            }
                            className={fieldClass(false)}
                            disabled={
                              loadingTherapists || therapists.length === 0
                            }
                          >
                            <option value="">
                              {loadingTherapists
                                ? "Loading therapists..."
                                : "No preference"}
                            </option>

                            {therapists.map((therapist) => (
                              <option key={therapist.id} value={therapist.id}>
                                {therapist.full_name}
                                {therapist.specialization
                                  ? ` — ${therapist.specialization}`
                                  : ""}
                              </option>
                            ))}
                          </select>
                        </FormField>

                        {therapistError && (
                          <p className="text-sm text-amber-600">
                            Unable to load therapists. You can still book
                            without choosing one.
                          </p>
                        )}
                      </div>
                    </FormSection>

                    <FormSection
                      step={4}
                      icon={MessageSquareText}
                      title="Anything else we should know?"
                      description="Symptoms, previous injuries or surgeries, or access needs."
                    >
                      <FormField
                        id={fieldIds.notes}
                        label="Additional notes"
                        optional
                        error={errors.notes}
                      >
                        <textarea
                          id={fieldIds.notes}
                          rows={4}
                          maxLength={NOTES_MAX_LENGTH}
                          value={form.notes}
                          onChange={(e) => updateField("notes", e.target.value)}
                          placeholder="Share any additional information"
                          aria-invalid={Boolean(errors.notes)}
                          aria-describedby={`${fieldIds.notes}-count`}
                          className={`${fieldClass(Boolean(errors.notes))} resize-y`}
                        />
                        <p
                          id={`${fieldIds.notes}-count`}
                          className="mt-2 text-right text-xs text-muted"
                        >
                          {form.notes.length}/{NOTES_MAX_LENGTH}
                        </p>
                      </FormField>
                    </FormSection>
                  </fieldset>

                  {submitError && (
                    <div
                      role="alert"
                      className="mt-2 flex items-start gap-3 rounded-xl border border-brand/20 bg-brand-soft p-4 text-sm text-brand-strong"
                    >
                      <AlertCircle
                        size={18}
                        className="mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      {submitError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || !selectedSlot || loadingSlots}
                    aria-describedby="booking-submit-note"
                    className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl bg-brand px-6 py-4 text-sm font-bold text-surface shadow-[0_10px_25px_rgba(227,6,19,0.17)] transition duration-200 hover:-translate-y-0.5 hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:translate-y-0"
                  >
                    {submitting ? (
                      <>
                        <LoaderCircle
                          size={18}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                        Submitting your request…
                      </>
                    ) : (
                      <>
                        Request appointment
                        <ArrowRight size={18} aria-hidden="true" />
                      </>
                    )}
                  </button>

                  <p
                    id="booking-submit-note"
                    className="mt-4 text-center text-xs leading-6 text-muted"
                  >
                    {!selectedSlot && !submitting
                      ? "Select an available time to continue. "
                      : ""}
                    Your appointment remains pending until the clinic confirms
                    it.
                  </p>
                </form>

                <BookingSidebar
                  treatment={form.treatment}
                  date={form.date}
                  time={selectedSlot}
                />
              </div>
            </div>
          </>
        )}
      </main>

      <footer className="border-t border-line px-5 py-8 md:px-8">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-2 text-xs text-muted md:flex-row">
          <span>Sri Narayana Physiotherapy Clinic</span>
          <span>Care · Movement · Recovery</span>
        </div>
      </footer>
    </div>
  );
}

export default BookingPage;
