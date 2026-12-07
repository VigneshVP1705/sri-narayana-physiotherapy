
import { z } from "zod";

const availabilityFields = {
  therapist_id: z.string().uuid("Invalid therapist ID"),

  day_of_week: z.number().int().min(0).max(6),

  start_time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Invalid start time"),

  end_time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Invalid end time"),

  is_available: z.boolean().default(true),
};

const validateTimeRange = (data: {
  start_time?: string;
  end_time?: string;
}) => {
  if (
    data.start_time &&
    data.end_time &&
    data.start_time >= data.end_time
  ) {
    return false;
  }

  return true;
};

export const createAvailabilitySchema = z
  .object(availabilityFields)
  .refine(validateTimeRange, {
    message: "End time must be after start time",
    path: ["end_time"],
  });

export const updateAvailabilitySchema = z
  .object({
    day_of_week: availabilityFields.day_of_week.optional(),
    start_time: availabilityFields.start_time.optional(),
    end_time: availabilityFields.end_time.optional(),
    is_available: availabilityFields.is_available.optional(),
  })
  .refine(validateTimeRange, {
    message: "End time must be after start time",
    path: ["end_time"],
  });
