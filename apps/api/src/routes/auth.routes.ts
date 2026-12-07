
import { Router } from "express";
import { supabase } from "../config/supabase.js";
import { pool } from "../config/database.js";
import { loginSchema } from "../schemas/auth.schema.js";
import { authenticateStaff, requireAdmin } from "../middleware/auth.middleware.js";
const router = Router();

// STAFF LOGIN
router.post("/login", async (req, res) => {
  try {
    // 1. Validate input
    const validation = loginSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid login information",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const { email, password } = validation.data;

    // 2. Authenticate with Supabase
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user || !data.session) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // 3. Check staff profile
    const staffResult = await pool.query(
      `SELECT id, full_name, role, is_active
       FROM public.staff_profiles
       WHERE id = $1`,
      [data.user.id]
    );

    if (staffResult.rowCount === 0) {
      return res.status(403).json({
        success: false,
        message: "This account does not have staff access",
      });
    }

    const staff = staffResult.rows[0];

    // 4. Check staff account status
    if (!staff.is_active) {
      return res.status(403).json({
        success: false,
        message: "Your staff account is inactive",
      });
    }

    // 5. Return login information
    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        user: {
          id: staff.id,
          email: data.user.email,
          full_name: staff.full_name,
          role: staff.role,
        },
        session: {
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
          expires_at: data.session.expires_at,
          token_type: data.session.token_type,
        },
      },
    });
  } catch (error) {
    console.error("Staff login failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process login",
    });
  }
});





export default router;
