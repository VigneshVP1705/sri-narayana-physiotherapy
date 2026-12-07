
import { Router } from "express";
import { pool } from "../config/database.js";
import { createPatientSchema } from "../schemas/patient.schema.js";
import {
  authenticateStaff,
  requireAdmin,
} from "../middleware/auth.middleware.js";

const router = Router();

router.post(
  "/",
  authenticateStaff,
  requireAdmin,
  async (req, res) => {
  try {
    const validation = createPatientSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid patient information",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const { full_name, phone, email } = validation.data;

    const result = await pool.query(
      `INSERT INTO public.patients (full_name, phone, email)
       VALUES ($1, $2, $3)
       RETURNING id, full_name, phone, email, created_at`,
      [full_name, phone, email || null]
    );

    return res.status(201).json({
      success: true,
      message: "Patient created successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Patient creation failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create patient",
    });
  }
});

router.get(
  "/",
  authenticateStaff,
  requireAdmin,
  async (req, res) => {
  try {
    // 1. Read pagination values from query parameters
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 10)
    );

    // 2. Calculate how many records to skip
    const offset = (page - 1) * limit;

    // 3. Fetch patients
    const patientsResult = await pool.query(
      `SELECT id, full_name, phone, email, created_at
       FROM public.patients
       ORDER BY created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    // 4. Get total patient count
    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM public.patients`
    );

    const total = countResult.rows[0].total;

    // 5. Return response
    return res.status(200).json({
      success: true,
      data: patientsResult.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Fetching patients failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch patients",
    });
  }
});

export default router;
