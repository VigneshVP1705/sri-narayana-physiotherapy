import { Router } from "express";
import { pool } from "../config/database.js";
import { createAvailabilitySchema, updateAvailabilitySchema } from "../schemas/availability.schema.js";
import { z } from "zod";
import {
  authenticateStaff,
  requireAdmin,
} from "../middleware/auth.middleware.js";

const router = Router();

const slotQuerySchema = z.object({
  therapist_id: z.string().uuid("Invalid therapist ID").optional(),

  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format")
    .refine((value) => {
      const parsed = new Date(`${value}T00:00:00Z`);

      return (
        !Number.isNaN(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === value
      );
    }, "Invalid calendar date"),

  duration_minutes: z.coerce.number().int().min(1).max(240).default(30),
});

// GENERATE AVAILABLE APPOINTMENT SLOTS

router.get("/slots", async (req, res) => {
  try {
    const validation = slotQuerySchema.safeParse(req.query);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid slot search information",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const { therapist_id, date, duration_minutes } = validation.data;

    // 1. Find active therapists.
    const therapistsResult = therapist_id
      ? await pool.query(
          `SELECT id FROM public.therapists
           WHERE id = $1 AND is_active = TRUE`,
          [therapist_id],
        )
      : await pool.query(
          `SELECT id FROM public.therapists
           WHERE is_active = TRUE`,
        );

    if (therapistsResult.rowCount === 0) {
      return res.status(200).json({
        success: true,
        date,
        duration_minutes,
        available_slots: [],
      });
    }

    const dayOfWeek = new Date(`${date}T00:00:00Z`).getUTCDay();

    // 2. Get current date and time in India.
    const indiaParts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date());

    const getPart = (type: string) =>
      indiaParts.find((part) => part.type === type)?.value ?? "";

    const today = `${getPart("year")}-${getPart("month")}-${getPart("day")}`;

    const currentMinutes =
      Number(getPart("hour")) * 60 + Number(getPart("minute"));

    const toMinutes = (time: string): number => {
      const [hours, minutes] = time.split(":").map(Number);
      return hours * 60 + minutes;
    };

    // Map: appointment time -> therapists who can take that slot.
    const slotMap = new Map<string, Set<string>>();

    const SLOT_INTERVAL = 30;

    // 3. Generate slots separately for each therapist.
    for (const therapist of therapistsResult.rows) {
      const currentTherapistId = therapist.id;

      const [availabilityResult, appointmentsResult] = await Promise.all([
        pool.query(
          `SELECT
               TO_CHAR(start_time, 'HH24:MI') AS start_time,
               TO_CHAR(end_time, 'HH24:MI') AS end_time
             FROM public.therapist_availability
             WHERE therapist_id = $1
               AND day_of_week = $2
               AND is_available = TRUE
             ORDER BY start_time`,
          [currentTherapistId, dayOfWeek],
        ),

        pool.query(
          `SELECT
               TO_CHAR(appointment_time, 'HH24:MI') AS appointment_time,
               duration_minutes
             FROM public.appointments
             WHERE therapist_id = $1
               AND appointment_date = $2
               AND status IN (
                 'pending',
                 'confirmed',
                 'cancellation_requested'
               )`,
          [currentTherapistId, date],
        ),
      ]);

      // 4. Check each possible slot.
      for (const period of availabilityResult.rows) {
        const start = toMinutes(period.start_time);
        const end = toMinutes(period.end_time);

        for (
          let slotStart = start;
          slotStart + duration_minutes <= end;
          slotStart += SLOT_INTERVAL
        ) {
          const slotEnd = slotStart + duration_minutes;

          if (date < today || (date === today && slotStart <= currentMinutes)) {
            continue;
          }

          const hasConflict = appointmentsResult.rows.some((appointment) => {
            const existingStart = toMinutes(appointment.appointment_time);

            const existingEnd = existingStart + appointment.duration_minutes;

            return slotStart < existingEnd && slotEnd > existingStart;
          });

          if (hasConflict) continue;

          const hours = String(Math.floor(slotStart / 60)).padStart(2, "0");

          const minutes = String(slotStart % 60).padStart(2, "0");

          const slotTime = `${hours}:${minutes}`;

          if (!slotMap.has(slotTime)) {
            slotMap.set(slotTime, new Set());
          }

          // Set prevents counting the same therapist twice
          // if their availability periods overlap.
          slotMap.get(slotTime)!.add(currentTherapistId);
        }
      }
    }

    // 5. Return combined availability.
    const availableSlots = Array.from(slotMap.entries())
      .map(([time, therapists]) => ({
        time,
        available_therapist_count: therapists.size,
      }))
      .sort((a, b) => a.time.localeCompare(b.time));

    return res.status(200).json({
      success: true,
      date,
      duration_minutes,
      available_slots: availableSlots,
    });
  } catch (error) {
    console.error("Slot generation failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to generate appointment slots",
    });
  }
});

// CREATE AVAILABILITY
router.post("/", authenticateStaff, requireAdmin, async (req, res) => {
  try {
    const validation = createAvailabilitySchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid availability information",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const { therapist_id, day_of_week, start_time, end_time, is_available } =
      validation.data;

    const therapist = await pool.query(
      `SELECT id FROM public.therapists
       WHERE id = $1 AND is_active = TRUE`,
      [therapist_id],
    );

    if (therapist.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Active therapist not found",
      });
    }

    const result = await pool.query(
      `INSERT INTO public.therapist_availability
       (therapist_id, day_of_week, start_time, end_time, is_available)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [therapist_id, day_of_week, start_time, end_time, is_available],
    );

    return res.status(201).json({
      success: true,
      message: "Availability created successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Availability creation failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create availability",
    });
  }
});

// GET THERAPIST AVAILABILITY
// GET THERAPIST AVAILABILITY
router.get("/:therapistId", authenticateStaff, async (req, res) => {
  try {
    // 1. Validate therapist ID
    const idValidation = z.string().uuid().safeParse(req.params.therapistId);

    if (!idValidation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid therapist ID",
      });
    }

    const therapistId = idValidation.data;

    // 2. Therapists can only access their own availability
    if (
      req.user?.role === "therapist" &&
      req.user.therapist_id !== therapistId
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only access your own availability",
      });
    }

    // 3. Fetch availability
    const result = await pool.query(
      `SELECT
           id,
           therapist_id,
           day_of_week,
           TO_CHAR(start_time, 'HH24:MI') AS start_time,
           TO_CHAR(end_time, 'HH24:MI') AS end_time,
           is_available,
           created_at,
           updated_at
         FROM public.therapist_availability
         WHERE therapist_id = $1
         ORDER BY day_of_week, start_time`,
      [therapistId],
    );

    return res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error("Availability retrieval failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch availability",
    });
  }
});

router.patch("/:id", authenticateStaff, requireAdmin, async (req, res) => {
  try {
    const idValidation = z.string().uuid().safeParse(req.params.id);

    if (!idValidation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid availability ID",
      });
    }

    const validation = updateAvailabilitySchema.safeParse(req.body);
  

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid availability information",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const updates = validation.data;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one field to update",
      });
    }

    // Fetch existing availability.
    const existing = await pool.query(
      `SELECT * FROM public.therapist_availability
         WHERE id = $1`,
      [idValidation.data],
    );

    if (existing.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Availability not found",
      });
    }

    const current = existing.rows[0];

    const startTime = updates.start_time ?? current.start_time;
    const endTime = updates.end_time ?? current.end_time;
    const dayOfWeek = updates.day_of_week ?? current.day_of_week;

    if (startTime >= endTime) {
      return res.status(400).json({
        success: false,
        message: "End time must be after start time",
      });
    }

    // Check for overlapping periods.
    const nextIsAvailable = updates.is_available ?? current.is_available;

    // Check overlapping periods only when the
    // resulting availability is active.
    if (nextIsAvailable) {
      const overlap = await pool.query(
        `SELECT id
     FROM public.therapist_availability
     WHERE therapist_id = $1
       AND day_of_week = $2
       AND id != $3
       AND is_available = TRUE
       AND $4::time < end_time
       AND $5::time > start_time
     LIMIT 1`,
        [
          current.therapist_id,
          dayOfWeek,
          idValidation.data,
          startTime,
          endTime,
        ],
      );

      if (overlap.rowCount && overlap.rowCount > 0) {
        return res.status(409).json({
          success: false,
          message: "This availability overlaps with another period",
        });
      }
    }

    const fields = Object.keys(updates) as Array<keyof typeof updates>;

    const columnMap = {
      day_of_week: "day_of_week",
      start_time: "start_time",
      end_time: "end_time",
      is_available: "is_available",
    } as const;

    const values: unknown[] = [];

    const setClauses = fields.map((field, index) => {
      values.push(updates[field]);
      return `${columnMap[field]} = $${index + 1}`;
    });

    values.push(idValidation.data);

    const result = await pool.query(
      `UPDATE public.therapist_availability
         SET ${setClauses.join(", ")},
             updated_at = NOW()
         WHERE id = $${values.length}
         RETURNING *`,
      values,
    );

    return res.status(200).json({
      success: true,
      message: "Availability updated successfully",
      data: result.rows[0],
    });
 } catch (error) {
  console.error("Availability update failed:");

  if (error instanceof Error) {
    console.error("Message:", error.message);
    console.error("Stack:", error.stack);
  } else {
    console.error("Full error:", error);
  }

  return res.status(500).json({
    success: false,
    message: "Unable to update availability",
  });
}
});

// DELETE AVAILABILITY
router.delete("/:id", authenticateStaff, requireAdmin, async (req, res) => {
  try {
    const idValidation = z.string().uuid().safeParse(req.params.id);

    if (!idValidation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid availability ID",
      });
    }

    const result = await pool.query(
      `DELETE FROM public.therapist_availability
         WHERE id = $1
         RETURNING id`,
      [idValidation.data],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Availability not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Availability deleted successfully",
    });
  } catch (error) {
    console.error("Availability deletion failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete availability",
    });
  }
});

export default router;
