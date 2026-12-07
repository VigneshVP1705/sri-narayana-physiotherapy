
import { z } from "zod";
import { createPatientSchema } from "./patient.schema.js";
import { createAppointmentSchema } from "./appointment.schema.js";

export const createPublicBookingSchema = z.object({
  patient: createPatientSchema,

  appointment: createAppointmentSchema.omit({
    patient_id: true,
  }),
});

export type CreatePublicBookingInput = z.infer<
  typeof createPublicBookingSchema
>;
