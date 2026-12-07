import { Router } from "express";
import { pool } from "../config/database.js";
import { createAppointmentSchema } from "../schemas/appointment.schema.js";
import { appointmentStatusSchema } from "../schemas/appointment-status.schema.js";
import { rescheduleRequestSchema } from "../schemas/reschedule.schema.js";
import { rescheduleReviewSchema } from "../schemas/reschedule-review.schema.js";

import {
  authenticateStaff,
  requireAdmin,
} from "../middleware/auth.middleware.js";
import { createPublicBookingSchema } from "../schemas/public-booking.schema.js";
import { generateBookingToken } from "../utils/booking-token.js";
import {
  authenticateBookingToken,
  type BookingAccess,
} from "../middleware/booking-token.middleware.js";
import sendAppointmentConfirmationEmail, {sendNewAppointmentNotificationEmail} from "../services/email.service.js";
import { z } from "zod";

const router = Router();

const isValidDate = (value: string) => {
  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
};

const calendarQuerySchema = z
  .object({
    start_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine(isValidDate, "Invalid start date"),

    end_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine(isValidDate, "Invalid end date"),

    therapist_id: z.string().uuid().optional(),

    status: z
      .enum([
        "pending",
        "confirmed",
        "rejected",
        "cancelled",
        "completed",
        "cancellation_requested",
      ])
      .optional(),
  })
  .refine((data) => data.start_date <= data.end_date, {
    message: "Start date must be before or equal to end date",
    path: ["start_date"],
  });

// PUBLIC BOOKING — CREATE PATIENT, APPOINTMENT AND ACCESS TOKEN

router.post("/book", async (req, res) => {
  const validation = createPublicBookingSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid booking information",
      errors: validation.error.flatten(),
    });
  }

  const { patient, appointment } = validation.data;

  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    // 1. Validate that the requested appointment is in the future.
    const futureCheck = await client.query(
      `SELECT
        ($1::date + $2::time) >
        (NOW() AT TIME ZONE 'Asia/Kolkata') AS is_future`,
      [appointment.appointment_date, appointment.appointment_time],
    );

    if (!futureCheck.rows[0].is_future) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "Please select a future appointment date and time",
      });
    }

    // 2. Find and lock one eligible therapist.
    // SKIP LOCKED prevents concurrent booking transactions
    // from selecting the same therapist simultaneously.
    // 2. Assign a therapist only if the patient selected one.
    let therapist: {
      id: string;
      full_name: string;
    } | null = null;

    const requestedTherapistId = appointment.therapist_id ?? null;

    if (requestedTherapistId) {
      const therapistResult = await client.query(
        `SELECT
       t.id,
       t.full_name
     FROM public.therapists t
     WHERE t.id = $4
       AND t.is_active = TRUE

       AND EXISTS (
         SELECT 1
         FROM public.therapist_availability av
         WHERE av.therapist_id = t.id
           AND av.day_of_week =
               EXTRACT(DOW FROM $1::date)::int
           AND av.is_available = TRUE
           AND av.start_time <= $2::time
           AND av.end_time >= (
             $2::time + ($3 * INTERVAL '1 minute')
           )
       )

       AND NOT EXISTS (
         SELECT 1
         FROM public.appointments a
         WHERE a.therapist_id = t.id
           AND a.appointment_date = $1
           AND a.status IN (
             'pending',
             'confirmed',
             'cancellation_requested'
           )
           AND $2::time <
               a.appointment_time +
               (a.duration_minutes * INTERVAL '1 minute')
           AND (
             $2::time + ($3 * INTERVAL '1 minute')
           ) > a.appointment_time
       )

     LIMIT 1
     FOR UPDATE OF t SKIP LOCKED`,
        [
          appointment.appointment_date,
          appointment.appointment_time,
          appointment.duration_minutes,
          requestedTherapistId,
        ],
      );

      if (therapistResult.rowCount === 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(409).json({
          success: false,
          message:
            "The selected therapist is not available for this appointment slot.",
        });
      }

      therapist = therapistResult.rows[0];
    }

   

    // 3. Create patient.
    const patientResult = await client.query(
      `INSERT INTO public.patients
        (full_name, phone, email)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [patient.full_name, patient.phone, patient.email || null],
    );

    const patientId = patientResult.rows[0].id;

    // 4. Create appointment with assigned therapist.
    const appointmentResult = await client.query(
      `INSERT INTO public.appointments (
         patient_id,
         therapist_id,
         appointment_date,
         appointment_time,
         reason,
         duration_minutes
       )
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING
         id,
         patient_id,
         therapist_id,
         TO_CHAR(appointment_date, 'YYYY-MM-DD') AS appointment_date,
         TO_CHAR(appointment_time, 'HH24:MI') AS appointment_time,
         reason,
         duration_minutes,
         status,
         created_at`,
      [
        patientId,
        therapist?.id ?? null,
        appointment.appointment_date,
        appointment.appointment_time,
        appointment.reason || null,
        appointment.duration_minutes,
      ],
    );

    const createdAppointment = appointmentResult.rows[0];

    // 5. Generate booking access token.
    const { token, tokenHash, expiresAt } = generateBookingToken();

    // 6. Store only the token hash.
    await client.query(
      `INSERT INTO public.appointment_access_tokens
        (appointment_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [createdAppointment.id, tokenHash, expiresAt],
    );

    // 7. Commit transaction.
    await client.query("COMMIT");
    transactionStarted = false;

    // 8. Notify the clinic about the new appointment request.
try {
  await sendNewAppointmentNotificationEmail({
    patientName: patient.full_name,
    patientEmail: patient.email || "Not provided",
    appointmentDate: createdAppointment.appointment_date,
    appointmentTime: createdAppointment.appointment_time,
    reason: createdAppointment.reason,
    therapistName: therapist?.full_name ?? null,
  });
} catch (emailError) {
  // Email failure must not affect the successfully saved booking.
  console.error(
    "Clinic appointment notification email failed:",
    emailError,
  );
}

    return res.status(201).json({
      success: true,
      message: "Appointment request submitted successfully",
      data: {
        ...createdAppointment,
        therapist_name: therapist?.full_name ?? null,
        booking_access_token: token,
        token_expires_at: expiresAt,
      },
    });
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
      transactionStarted = false;
    }

    console.error("Public booking creation failed:", error);

    const dbError = error as { code?: string };

    if (dbError.code === "23P01") {
      return res.status(409).json({
        success: false,
        message: "This appointment time is no longer available",
      });
    }

    if (dbError.code === "22007" || dbError.code === "22008") {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment date or time",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create appointment",
    });
  } finally {
    client.release();
  }
});

router.patch(
  "/reschedule-requests/:requestId/review",
  authenticateStaff,
  requireAdmin,
  async (req, res) => {
    const client = await pool.connect();

    try {
      // 1. Validate request ID
      const idValidation = z.string().uuid().safeParse(req.params.requestId);

      if (!idValidation.success) {
        return res.status(400).json({
          success: false,
          message: "Invalid reschedule request ID",
        });
      }

      // 2. Validate review status
      const validation = rescheduleReviewSchema.safeParse(req.body);

      if (!validation.success) {
        return res.status(400).json({
          success: false,
          message: "Status must be approved or rejected",
        });
      }

      const { status } = validation.data;
      const requestId = idValidation.data;

      await client.query("BEGIN");

      // 3. Lock request and original appointment
      const requestResult = await client.query(
        `SELECT
         r.id,
         r.appointment_id,
         r.requested_date,
         r.requested_time,
         r.status AS request_status,

         a.therapist_id,
         a.duration_minutes,
         a.status AS appointment_status

       FROM public.appointment_reschedule_requests r

       INNER JOIN public.appointments a
         ON r.appointment_id = a.id

       WHERE r.id = $1

       FOR UPDATE OF r, a`,
        [requestId],
      );

      if (requestResult.rowCount === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "Reschedule request not found",
        });
      }

      const request = requestResult.rows[0];

      // 4. Prevent reviewing the same request twice
      if (request.request_status !== "pending") {
        await client.query("ROLLBACK");

        return res.status(409).json({
          success: false,
          message: "This reschedule request has already been reviewed",
        });
      }

      if (request.appointment_status !== "confirmed") {
        await client.query("ROLLBACK");

        return res.status(409).json({
          success: false,
          message: "The original appointment is no longer confirmed",
        });
      }

      // 5. Approval-specific checks
      if (status === "approved") {
        if (!request.therapist_id) {
          await client.query("ROLLBACK");

          return res.status(400).json({
            success: false,
            message: "Assign a therapist before approving this request",
          });
        }

        // Ensure the requested appointment is in the future
        const futureCheck = await client.query(
          `SELECT
           ($1::date + $2::time) >
           (NOW() AT TIME ZONE 'Asia/Kolkata') AS is_future`,
          [request.requested_date, request.requested_time],
        );

        if (!futureCheck.rows[0].is_future) {
          await client.query("ROLLBACK");

          return res.status(400).json({
            success: false,
            message: "The requested appointment time has already passed",
          });
        }

        // 6. Verify therapist availability

        const availabilityResult = await client.query(
          `SELECT av.id
   FROM public.therapist_availability av
   INNER JOIN public.therapists t
     ON av.therapist_id = t.id
   WHERE av.therapist_id = $1
     AND t.is_active = TRUE
     AND av.day_of_week = EXTRACT(DOW FROM $2::date)::int
     AND av.is_available = TRUE
     AND av.start_time <= $3::time
     AND av.end_time >= (
       $3::time + ($4 * INTERVAL '1 minute')
     )
   LIMIT 1`,
          [
            request.therapist_id,
            request.requested_date,
            request.requested_time,
            request.duration_minutes,
          ],
        );

        if (availabilityResult.rowCount === 0) {
          await client.query("ROLLBACK");

          return res.status(409).json({
            success: false,
            message: "Therapist is not available at the requested time",
          });
        }

        // 7. Update the original appointment
        await client.query(
          `UPDATE public.appointments
         SET
           appointment_date = $1,
           appointment_time = $2,
           updated_at = NOW()
         WHERE id = $3`,
          [
            request.requested_date,
            request.requested_time,
            request.appointment_id,
          ],
        );
      }

      // 8. Approve or reject the request
      const updateResult = await client.query(
        `UPDATE public.appointment_reschedule_requests
       SET
         status = $1,
         reviewed_at = NOW()
       WHERE id = $2
       RETURNING
         id,
         appointment_id,
         status,
         reviewed_at`,
        [status, requestId],
      );

      await client.query("COMMIT");

      return res.status(200).json({
        success: true,
        message:
          status === "approved"
            ? "Reschedule request approved successfully"
            : "Reschedule request rejected successfully",
        data: updateResult.rows[0],
      });
    } catch (error) {
      await client.query("ROLLBACK");

      console.error("Reschedule review failed:", error);

      const dbError = error as { code?: string };

      // Therapist already has an overlapping appointment
      if (dbError.code === "23P01") {
        return res.status(409).json({
          success: false,
          message: "Therapist already has an appointment at this time",
        });
      }

      return res.status(500).json({
        success: false,
        message: "Unable to review reschedule request",
      });
    } finally {
      client.release();
    }
  },
);

// GET PENDING RESCHEDULE REQUESTS
router.get(
  "/reschedule-requests",
  authenticateStaff,
  requireAdmin,
  async (req, res) => {
    try {
      // 1. Pagination
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
      const offset = (page - 1) * limit;

      // 2. Fetch pending reschedule requests
      const result = await pool.query(
        `SELECT
         r.id AS request_id,
         r.appointment_id,
         r.requested_date,
         TO_CHAR(r.requested_time, 'HH24:MI') AS requested_time,
         r.status AS request_status,
         r.requested_at,

         a.appointment_date AS current_date,
         TO_CHAR(a.appointment_time, 'HH24:MI') AS current_time,
         a.duration_minutes,
         a.status AS appointment_status,

         p.full_name AS patient_name,
         p.phone AS patient_phone,

         t.full_name AS therapist_name

       FROM public.appointment_reschedule_requests r

       INNER JOIN public.appointments a
         ON r.appointment_id = a.id

       INNER JOIN public.patients p
         ON a.patient_id = p.id

       LEFT JOIN public.therapists t
         ON a.therapist_id = t.id

       WHERE r.status = 'pending'

       ORDER BY r.requested_at ASC

       LIMIT $1 OFFSET $2`,
        [limit, offset],
      );

      // 3. Get total pending requests
      const countResult = await pool.query(
        `SELECT COUNT(*)::int AS total
       FROM public.appointment_reschedule_requests
       WHERE status = 'pending'`,
      );

      const total = countResult.rows[0].total;

      // 4. Return response
      return res.status(200).json({
        success: true,
        data: result.rows,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      console.error("Fetching reschedule requests failed:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch reschedule requests",
      });
    }
  },
);

// PATIENT REQUESTS APPOINTMENT RESCHEDULE
router.post(
  "/:id/reschedule-request",
  authenticateBookingToken,
  async (req, res) => {
    try {
      // 1. Validate appointment ID
      // 1. Validate appointment ID
      const idValidation = z.string().uuid().safeParse(req.params.id);

      if (!idValidation.success) {
        return res.status(400).json({
          success: false,
          message: "Invalid appointment ID",
        });
      }

      // 2. Verify that this token belongs to the requested appointment
      const bookingAccess = res.locals.bookingAccess as BookingAccess;

      if (bookingAccess.appointmentId !== idValidation.data) {
        return res.status(404).json({
          success: false,
          message: "Appointment not found",
        });
      }

      const appointmentId = idValidation.data;

      // 2. Validate requested date and time
      const validation = rescheduleRequestSchema.safeParse(req.body);

      if (!validation.success) {
        return res.status(400).json({
          success: false,
          message: "Invalid reschedule information",
          errors: validation.error.flatten().fieldErrors,
        });
      }

      const { requested_date, requested_time } = validation.data;

      // 3. Find original appointment
      const appointmentResult = await pool.query(
        `SELECT id, status, appointment_date, appointment_time
       FROM public.appointments
       WHERE id = $1`,
        [appointmentId],
      );

      if (appointmentResult.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "Appointment not found",
        });
      }

      const appointment = appointmentResult.rows[0];

      // 4. Only confirmed appointments can be rescheduled
      if (appointment.status !== "confirmed") {
        return res.status(400).json({
          success: false,
          message: "Only confirmed appointments can be rescheduled",
        });
      }

      // 5. Prevent requesting the same date and time
      const sameDate =
        String(appointment.appointment_date).slice(0, 10) === requested_date;

      const sameTime =
        String(appointment.appointment_time).slice(0, 5) === requested_time;

      if (sameDate && sameTime) {
        return res.status(400).json({
          success: false,
          message: "Requested time is the same as the current appointment",
        });
      }

      // 6. Create reschedule request
      const requestResult = await pool.query(
        `INSERT INTO public.appointment_reschedule_requests
       (
         appointment_id,
         requested_date,
         requested_time
       )
       VALUES ($1, $2, $3)
       RETURNING
         id,
         appointment_id,
         TO_CHAR(requested_date, 'YYYY-MM-DD') AS requested_date,
         TO_CHAR(requested_time, 'HH24:MI') AS requested_time,
         status,
         requested_at`,
        [appointmentId, requested_date, requested_time],
      );

      return res.status(201).json({
        success: true,
        message: "Reschedule request submitted successfully",
        data: requestResult.rows[0],
      });
    } catch (error) {
      console.error("Reschedule request failed:", error);

      const dbError = error as { code?: string };

      // Duplicate pending request
      if (dbError.code === "23505") {
        return res.status(409).json({
          success: false,
          message: "A pending reschedule request already exists",
        });
      }

      return res.status(500).json({
        success: false,
        message: "Unable to submit reschedule request",
      });
    }
  },
);

router.post("/", authenticateStaff, requireAdmin, async (req, res) => {
  try {
    // 1. Validate request body
    const validation = createAppointmentSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment information",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const {
      patient_id,
      appointment_date,
      appointment_time,
      reason,
      duration_minutes,
    } = validation.data;

    // 2. Check whether patient exists
    const patientResult = await pool.query(
      `SELECT id FROM public.patients WHERE id = $1`,
      [patient_id],
    );

    if (patientResult.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Patient not found",
      });
    }

    // 3. Create appointment

    const appointmentResult = await pool.query(
      `INSERT INTO public.appointments
   (
     patient_id,
     appointment_date,
     appointment_time,
     reason,
     duration_minutes
   )
   VALUES ($1, $2, $3, $4, $5)
   RETURNING
     id,
     patient_id,
     TO_CHAR(appointment_date, 'YYYY-MM-DD') AS appointment_date,
     TO_CHAR(appointment_time, 'HH24:MI') AS appointment_time,
     reason,
     duration_minutes,
     status,
     created_at,
     updated_at`,
      [
        patient_id,
        appointment_date,
        appointment_time,
        reason || null,
        duration_minutes,
      ],
    );

    // 4. Return response
    return res.status(201).json({
      success: true,
      message: "Appointment request submitted successfully",
      data: appointmentResult.rows[0],
    });
  } catch (error) {
    console.error("Appointment creation failed:", error);

    const dbError = error as { code?: string };

    if (dbError.code === "23P01") {
      return res.status(409).json({
        success: false,
        message: "This appointment time is no longer available",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create appointment",
    });
  }
});

// PUBLIC — GET APPOINTMENT STATUS
router.get("/:id/public-status", authenticateBookingToken, async (req, res) => {
  try {
    // 1. Validate appointment ID
    const idValidation = z.string().uuid().safeParse(req.params.id);

    if (!idValidation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment ID",
      });
    }

    const appointmentId = idValidation.data;

    // 2. Verify token ownership
    const bookingAccess = res.locals.bookingAccess as BookingAccess;

    if (bookingAccess.appointmentId !== appointmentId) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    // 3. Fetch safe patient-facing appointment details
    const result = await pool.query(
      `SELECT
          a.id,
          p.full_name AS patient_name,
          TO_CHAR(a.appointment_date, 'YYYY-MM-DD') AS appointment_date,
          TO_CHAR(a.appointment_time, 'HH24:MI') AS appointment_time,
          a.duration_minutes,
          a.reason,
          a.status,
          t.full_name AS therapist_name,
          a.created_at,
          a.updated_at
        FROM public.appointments a
        INNER JOIN public.patients p
          ON a.patient_id = p.id
        LEFT JOIN public.therapists t
          ON a.therapist_id = t.id
        WHERE a.id = $1
        LIMIT 1`,
      [appointmentId],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Appointment details retrieved successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Public appointment status fetch failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve appointment details",
    });
  }
});

// ADMIN DASHBOARD STATISTICS
router.get(
  "/dashboard-stats",
  authenticateStaff,
  requireAdmin,
  async (_req, res) => {
    try {
      const result = await pool.query(`
        SELECT
          (SELECT COUNT(*)::int
           FROM public.appointments) AS total_appointments,

          (SELECT COUNT(*)::int
           FROM public.appointments
           WHERE status = 'pending') AS pending_appointments,

          (SELECT COUNT(*)::int
           FROM public.appointments
           WHERE status = 'confirmed') AS confirmed_appointments,

          (SELECT COUNT(*)::int
           FROM public.therapists
           WHERE is_active = TRUE) AS active_therapists
      `);

      return res.status(200).json({
        success: true,
        data: result.rows[0],
      });
    } catch (error) {
      console.error("Dashboard statistics failed:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch dashboard statistics",
      });
    }
  },
);

router.get("/", authenticateStaff, requireAdmin, async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const appointmentsResult = await pool.query(
      `SELECT
  a.id,
  a.patient_id,
  p.full_name AS patient_name,
  p.phone AS patient_phone,
  p.email AS patient_email,
  a.therapist_id,
  t.full_name AS therapist_name,
  TO_CHAR(a.appointment_date, 'YYYY-MM-DD') AS appointment_date,
  TO_CHAR(a.appointment_time, 'HH24:MI') AS appointment_time,
  a.duration_minutes,
  a.reason,
  a.status,
  a.created_at 
FROM public.appointments a
INNER JOIN public.patients p
  ON a.patient_id = p.id
LEFT JOIN public.therapists t
  ON a.therapist_id = t.id
       ORDER BY a.appointment_date DESC, a.appointment_time DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset],
    );

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM public.appointments`,
    );

    const total = countResult.rows[0].total;

    return res.status(200).json({
      success: true,
      data: appointmentsResult.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Fetching appointments failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch appointments",
    });
  }
});

// ADMIN — GET APPOINTMENTS FOR CALENDAR

router.get("/calendar", authenticateStaff, requireAdmin, async (req, res) => {
  try {
    // 1. Validate query parameters
    const validation = calendarQuerySchema.safeParse(req.query);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid calendar filters",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const { start_date, end_date, therapist_id, status } = validation.data;

    // 2. Fetch appointments within the selected date range
    const result = await pool.query(
      `
        SELECT
          a.id,
          a.patient_id,
          p.full_name AS patient_name,
          p.phone AS patient_phone,

          a.therapist_id,
          t.full_name AS therapist_name,

          TO_CHAR(
            a.appointment_date,
            'YYYY-MM-DD'
          ) AS appointment_date,

          TO_CHAR(
            a.appointment_time,
            'HH24:MI'
          ) AS appointment_time,

          a.duration_minutes,
          a.reason,
          a.status,
          a.created_at

        FROM public.appointments a

        INNER JOIN public.patients p
          ON a.patient_id = p.id

        LEFT JOIN public.therapists t
          ON a.therapist_id = t.id

        WHERE
          a.appointment_date BETWEEN $1::date AND $2::date

          AND (
            $3::uuid IS NULL
            OR a.therapist_id = $3::uuid
          )

          AND (
            $4::text IS NULL
            OR a.status = $4::text
          )

        ORDER BY
          a.appointment_date ASC,
          a.appointment_time ASC
        `,
      [start_date, end_date, therapist_id ?? null, status ?? null],
    );

    // 3. Return calendar appointments
    return res.status(200).json({
      success: true,
      message: "Calendar appointments retrieved successfully",
      data: result.rows,
    });
  } catch (error) {
    console.error("Calendar appointments fetch failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch calendar appointments",
    });
  }
});

router.patch(
  "/:id/status",
  authenticateStaff,
  requireAdmin,
  async (req, res) => {
    try {
      const { id } = req.params;

      const idValidation = z.string().uuid().safeParse(id);

      if (!idValidation.success) {
        return res.status(400).json({
          success: false,
          message: "Invalid appointment ID",
        });
      }

      const validation = appointmentStatusSchema.safeParse(req.body);

      if (!validation.success) {
        return res.status(400).json({
          success: false,
          message: "Invalid appointment status",
          errors: validation.error.flatten().fieldErrors,
        });
      }

      const { status } = validation.data;

      const existingAppointment = await pool.query(
        `SELECT id, status
         FROM public.appointments
         WHERE id = $1`,
        [id],
      );

      if (existingAppointment.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "Appointment not found",
        });
      }

      const currentStatus = existingAppointment.rows[0].status;

      const allowedTransitions: Record<string, string[]> = {
        pending: [
          "confirmed",
          "rejected",
          "cancellation_requested",
          "cancelled",
        ],
        confirmed: ["completed", "cancellation_requested", "cancelled"],
        cancellation_requested: ["confirmed", "cancelled"],
        rejected: [],
        cancelled: [],
        completed: [],
      };

      if (!allowedTransitions[currentStatus]?.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Cannot change appointment from ${currentStatus} to ${status}`,
        });
      }

      // Update appointment first.
      const updatedAppointment = await pool.query(
        `UPDATE public.appointments
         SET status = $1,
             updated_at = NOW()
         WHERE id = $2
         RETURNING
           id,
           patient_id,
           TO_CHAR(appointment_date, 'YYYY-MM-DD') AS appointment_date,
           TO_CHAR(appointment_time, 'HH24:MI') AS appointment_time,
           reason,
           status,
           created_at,
           updated_at`,
        [status, id],
      );

      let emailNotification: "sent" | "failed" | "skipped" = "skipped";

      // Send email only on the first pending -> confirmed transition.
      if (currentStatus === "pending" && status === "confirmed") {
        try {
          const detailsResult = await pool.query(
            `SELECT
               p.full_name AS patient_name,
               p.email AS patient_email,
               TO_CHAR(a.appointment_date, 'YYYY-MM-DD') AS appointment_date,
               TO_CHAR(a.appointment_time, 'HH24:MI') AS appointment_time,
               a.reason,
               t.full_name AS therapist_name
             FROM public.appointments a
             INNER JOIN public.patients p
               ON a.patient_id = p.id
             LEFT JOIN public.therapists t
               ON a.therapist_id = t.id
             WHERE a.id = $1`,
            [id],
          );

          const appointment = detailsResult.rows[0];

          if (appointment?.patient_email) {
            await sendAppointmentConfirmationEmail({
              patientName: appointment.patient_name,
              patientEmail: appointment.patient_email,
              appointmentDate: appointment.appointment_date,
              appointmentTime: appointment.appointment_time,
              reason: appointment.reason,
              therapistName: appointment.therapist_name,
            });

            emailNotification = "sent";
          } else {
            console.warn(
              `Confirmation email skipped: no patient email for appointment ${id}`,
            );
          }
        } catch (emailError) {
          console.error("Email notification error:", emailError);

          const dbError = emailError as {
            code?: string;
            message?: string;
            position?: string;
            detail?: string;
          };

          console.error("Error code:", dbError.code);
          console.error("Error message:", dbError.message);
          console.error("Error position:", dbError.position);
          console.error("Error detail:", dbError.detail);

          emailNotification = "failed";
        }
      }

      return res.status(200).json({
        success: true,
        message: "Appointment status updated successfully",
        data: updatedAppointment.rows[0],
        emailNotification,
      });
    } catch (error) {
      console.error("Appointment status update failed:", error);

      const dbError = error as { code?: string };

      if (dbError.code === "23P01") {
        return res.status(409).json({
          success: false,
          message: "This therapist already has an overlapping appointment",
        });
      }

      return res.status(500).json({
        success: false,
        message: "Unable to update appointment status",
      });
    }
  },
);

router.patch(
  "/:id/assign-therapist",
  authenticateStaff,
  requireAdmin,
  async (req, res) => {
    try {
      const { id } = req.params;

      const idValidation = z.string().uuid().safeParse(id);

      if (!idValidation.success) {
        return res.status(400).json({
          success: false,
          message: "Invalid appointment ID",
        });
      }

      const schema = z.object({
        therapist_id: z.string().uuid("Invalid therapist ID"),
      });

      const validation = schema.safeParse(req.body);

      if (!validation.success) {
        return res.status(400).json({
          success: false,
          message: "Invalid therapist information",
          errors: validation.error.flatten().fieldErrors,
        });
      }

      const { therapist_id } = validation.data;

      // Check therapist exists and is active
      const therapistResult = await pool.query(
        `SELECT id, full_name
       FROM public.therapists
       WHERE id = $1 AND is_active = TRUE`,
        [therapist_id],
      );

      if (therapistResult.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "Active therapist not found",
        });
      }

      // Assign therapist
      const appointmentResult = await pool.query(
        `UPDATE public.appointments
       SET therapist_id = $1,
           updated_at = NOW()
       WHERE id = $2
       RETURNING
         id,
         patient_id,
         therapist_id,
         TO_CHAR(appointment_date, 'YYYY-MM-DD') AS appointment_date,
         TO_CHAR(appointment_time, 'HH24:MI') AS appointment_time,
         reason,
         status`,
        [therapist_id, id],
      );

      if (appointmentResult.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "Appointment not found",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Therapist assigned successfully",
        data: appointmentResult.rows[0],
      });
    } catch (error) {
      console.error("Therapist assignment failed:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to assign therapist",
      });
    }
  },
);

export default router;
