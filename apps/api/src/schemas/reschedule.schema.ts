
import { z } from "zod";

export const rescheduleRequestSchema = z.object({
  requested_date: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format")
    .refine((value) => {
      const date = new Date(`${value}T00:00:00Z`);

      return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
      );
    }, "Invalid calendar date"),

  requested_time: z.string()
    .regex(
      /^([01]\d|2[0-3]):[0-5]\d$/,
      "Invalid time format"
    ),
});

export type RescheduleRequestInput = z.infer<
  typeof rescheduleRequestSchema
>;
