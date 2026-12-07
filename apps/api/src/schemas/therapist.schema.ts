import { z } from "zod";

export const createTherapistSchema = z.object({
  full_name: z.string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(150),

  phone: z.string()
    .trim()
    .max(20)
    .optional(),

  email: z.string()
    .trim()
    .email("Invalid email address")
    .max(254)
    .optional()
    .or(z.literal("")),

  specialization: z.string()
    .trim()
    .max(150)
    .optional(),
});

export type CreateTherapistInput = z.infer<
  typeof createTherapistSchema
>;