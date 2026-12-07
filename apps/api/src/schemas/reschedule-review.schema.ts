import { z } from "zod";

export const rescheduleReviewSchema = z.object({
  status: z.enum(["approved", "rejected"]),
});

export type RescheduleReviewInput = z.infer<
  typeof rescheduleReviewSchema
>;