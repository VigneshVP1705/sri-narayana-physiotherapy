import { Router } from "express";
import { pool } from "../config/database.js";
import { createTherapistSchema } from "../schemas/therapist.schema.js";
import { z } from "zod";
import {
  authenticateStaff,
  requireAdmin,
} from "../middleware/auth.middleware.js";

const router = Router();

// CREATE THERAPIST
router.post("/", authenticateStaff, requireAdmin, async (req, res) => {
  try {
    const validation = createTherapistSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid therapist information",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const { full_name, phone, email, specialization } = validation.data;

    const result = await pool.query(
      `INSERT INTO public.therapists
       (full_name, phone, email, specialization)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [full_name, phone || null, email || null, specialization || null],
    );

    return res.status(201).json({
      success: true,
      message: "Therapist created successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Therapist creation failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create therapist",
    });
  }
});

// GET ALL THERAPISTS
router.get("/", authenticateStaff, requireAdmin, async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT *
       FROM public.therapists
       ORDER BY created_at DESC`,
    );

    return res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error("Fetching therapists failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch therapists",
    });
  }
});

router.patch("/:id", authenticateStaff, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const idValidation = z.string().uuid().safeParse(id);

    if (!idValidation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid therapist ID",
      });
    }

    const updateSchema = createTherapistSchema.partial().extend({
      is_active: z.boolean().optional(),
    });

    const validation = updateSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid therapist information",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const updates = validation.data;
    const fields = Object.keys(updates) as (keyof typeof updates)[];

    if (fields.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one field to update",
      });
    }

    const columnMap = {
      full_name: "full_name",
      phone: "phone",
      email: "email",
      specialization: "specialization",
      is_active: "is_active",
    } as const;

    const values: unknown[] = [];
    const setClauses = fields.map((field, index) => {
      values.push(updates[field] ?? null);
      return `${columnMap[field]} = $${index + 1}`;
    });

    values.push(id);

    const result = await pool.query(
      `UPDATE public.therapists
       SET ${setClauses.join(", ")},
           updated_at = NOW()
       WHERE id = $${values.length}
       RETURNING *`,
      values,
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Therapist not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Therapist updated successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Therapist update failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update therapist",
    });
  }
});


router.get(
  "/:id/appointments",
  authenticateStaff,
  async (req, res) => {
    try {
      // 1. Validate therapist ID
      const idValidation = z.string().uuid().safeParse(req.params.id);

      if (!idValidation.success) {
        return res.status(400).json({
          success: false,
          message: "Invalid therapist ID",
        });
      }

      const therapistId = idValidation.data;

      // 2. Check therapist ownership
      if (
        req.user?.role === "therapist" &&
        req.user.therapist_id !== therapistId
      ) {
        return res.status(403).json({
          success: false,
          message: "You can only access your own appointments",
        });
      }

      // 3. Fetch appointments
      const result = await pool.query(
        `SELECT
           a.id,
           p.full_name AS patient_name,
           p.phone AS patient_phone,
           TO_CHAR(a.appointment_date, 'YYYY-MM-DD') AS appointment_date,
           TO_CHAR(a.appointment_time, 'HH24:MI') AS appointment_time,
           a.reason,
           a.status
         FROM public.appointments a
         INNER JOIN public.patients p ON p.id = a.patient_id
         WHERE a.therapist_id = $1
         ORDER BY a.appointment_date DESC, a.appointment_time DESC`,
        [therapistId]
      );

      return res.status(200).json({
        success: true,
        data: result.rows,
      });
    } catch (error) {
      console.error("Fetching therapist appointments failed:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch therapist appointments",
      });
    }
  }
);


// GET ACTIVE THERAPISTS FOR PUBLIC BOOKING
router.get("/public", async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         id,
         full_name,
         specialization
       FROM public.therapists
       WHERE is_active = TRUE
       ORDER BY full_name ASC`,
    );

    return res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error("Fetching public therapists failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch available therapists",
    });
  }
});

export default router;
