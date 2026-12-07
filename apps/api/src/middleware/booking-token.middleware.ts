
import { createHash } from "node:crypto";
import type { RequestHandler } from "express";
import { pool } from "../config/database.js";

export interface BookingAccess {
  appointmentId: string;
}

export const authenticateBookingToken: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    // 1. Read token from custom request header
    const token = req.header("x-booking-token");

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Booking access token is required",
      });
    }

    // 2. Validate token format (32 random bytes = 64 hex characters)
    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired booking token",
      });
    }

    // 3. Hash the supplied token
    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    // 4. Find a valid, non-revoked token
    const result = await pool.query(
      `SELECT appointment_id
       FROM public.appointment_access_tokens
       WHERE token_hash = $1
         AND expires_at > NOW()
         AND revoked_at IS NULL
       LIMIT 1`,
      [tokenHash]
    );

    if (result.rowCount === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired booking token",
      });
    }

    // 5. Attach authorized appointment to response locals
    res.locals.bookingAccess = {
      appointmentId: result.rows[0].appointment_id,
    } satisfies BookingAccess;

    return next();
  } catch (error) {
    console.error("Booking token authentication failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify booking access",
    });
  }
};
