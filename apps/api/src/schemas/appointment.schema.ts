
import { z } from "zod";

export const createAppointmentSchema = z.object({
  patient_id: z.string().uuid("Invalid patient ID"),

  therapist_id: z
  .string()
  .uuid("Invalid therapist ID")
  .nullable()
  .optional(),

  appointment_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format"),

  appointment_time: z
    .string()
    .regex(
      /^([01]\d|2[0-3]):[0-5]\d$/,
      "Invalid time format"
    ),

  reason: z.string().trim().max(500).optional(),

  // Appointment duration in minutes
  duration_minutes: z.coerce
    .number()
    .int("Duration must be a whole number")
    .min(1, "Duration must be at least 1 minute")
    .max(240, "Duration cannot exceed 240 minutes")
    .default(30),
});

export type CreateAppointmentInput = z.infer<
  typeof createAppointmentSchema
>;
