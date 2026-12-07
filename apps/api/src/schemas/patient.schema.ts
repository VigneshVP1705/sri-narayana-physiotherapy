
import { z } from "zod";

export const createPatientSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(150, "Name cannot exceed 150 characters"),

  phone: z
    .string()
    .trim()
    .min(10, "Phone number must contain at least 10 characters")
    .max(20, "Phone number cannot exceed 20 characters"),

  email: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .max(254)
    .optional()
    .or(z.literal("")),
});

export type CreatePatientInput = z.infer<
  typeof createPatientSchema
>;
