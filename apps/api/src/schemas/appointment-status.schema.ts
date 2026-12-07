import { z } from "zod";

export const appointmentStatusSchema = z.object({
  status: z.enum([
    "confirmed",
    "rejected",
    "cancellation_requested",
    "cancelled",
    "completed",
  ]),
});

export type AppointmentStatusInput = z.infer<
  typeof appointmentStatusSchema
>;