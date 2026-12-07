export const treatments = [
  "General Physiotherapy Consultation",
  "Pain Management",
  "Orthopedic Rehabilitation",
  "Sports Injury Rehabilitation",
  "Post-Surgical Rehabilitation",
  "Neurological Rehabilitation",
  "Mobility and Exercise",
  "Other / Not Sure",
];

export const SESSION_MINUTES = 30;
export const NOTES_MAX_LENGTH = 500;
export const NAME_MAX_LENGTH = 100;

export const today = new Date().toLocaleDateString("en-CA", {
  timeZone: "Asia/Kolkata",
});

export interface BookingFormValues {
  patientName: string;
  phone: string;
  email: string;
  treatment: string;
  date: string;
  notes: string;
}

export type BookingField = keyof BookingFormValues | "slot";
export type BookingErrors = Partial<Record<BookingField, string>>;

export const fieldIds: Record<BookingField, string> = {
  patientName: "booking-name",
  phone: "booking-phone",
  email: "booking-email",
  treatment: "booking-treatment",
  date: "booking-date",
  notes: "booking-notes",
  slot: "booking-slots",
};

const PHONE_PATTERN = /^[6-9][0-9]{9}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateField(
  field: BookingField,
  values: BookingFormValues,
  selectedSlot: string
): string | undefined {
  switch (field) {
    case "patientName": {
      const name = values.patientName.trim();
      if (!name) return "Please enter the patient's full name.";
      if (name.length > NAME_MAX_LENGTH)
        return `Name must be ${NAME_MAX_LENGTH} characters or fewer.`;
      return undefined;
    }
    case "phone":
      if (!values.phone) return "Please enter a mobile number.";
      if (!PHONE_PATTERN.test(values.phone))
        return "Enter a valid 10-digit mobile number starting with 6, 7, 8 or 9.";
      return undefined;
    case "email": {
      const email = values.email.trim();
      if (email && !EMAIL_PATTERN.test(email))
        return "Enter a valid email address, or leave this field empty.";
      return undefined;
    }
    case "treatment":
      return values.treatment ? undefined : "Please choose a treatment.";
    case "date":
      if (!values.date) return "Please choose an appointment date.";
      if (values.date < today) return "Please choose today or a future date.";
      return undefined;
    case "slot":
      return selectedSlot
        ? undefined
        : "Please select an available appointment time.";
    case "notes":
      return values.notes.length > NOTES_MAX_LENGTH
        ? `Notes must be ${NOTES_MAX_LENGTH} characters or fewer.`
        : undefined;
  }
}

const validationOrder: BookingField[] = [
  "patientName",
  "phone",
  "email",
  "treatment",
  "date",
  "slot",
  "notes",
];

export function validateBooking(
  values: BookingFormValues,
  selectedSlot: string
): BookingErrors {
  const errors: BookingErrors = {};
  for (const field of validationOrder) {
    const message = validateField(field, values, selectedSlot);
    if (message) errors[field] = message;
  }
  return errors;
}

export function firstInvalidField(errors: BookingErrors) {
  return validationOrder.find((field) => errors[field]);
}

export function formatDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatDateShort(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function formatTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function fieldClass(hasError: boolean) {
  return [
    "w-full rounded-xl border bg-surface px-4 py-3.5 text-base text-ink outline-none transition duration-200 placeholder:text-muted/70 sm:text-sm",
    "focus-visible:ring-4",
    hasError
      ? "border-brand focus-visible:border-brand focus-visible:ring-brand/15"
      : "border-line hover:border-muted/50 focus-visible:border-brand focus-visible:ring-brand/15",
  ].join(" ");
}
