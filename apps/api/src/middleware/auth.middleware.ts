import { Request, Response, NextFunction } from "express";
import { supabase } from "../config/supabase.js";
import { pool } from "../config/database.js";

export interface AuthenticatedUser {
  id: string;
  email?: string;
  role: "admin" | "therapist";
  therapist_id: string | null;
}
declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export async function authenticateStaff(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    // 1. Read Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication token required",
      });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token",
      });
    }

    // 2. Verify token with Supabase
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);

    if (error || !user) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token",
      });
    }

    // 3. Find staff profile
    const result = await pool.query(
      `SELECT
     id,
     role,
     therapist_id,
     is_active
   FROM public.staff_profiles
   WHERE id = $1`,
      [user.id],
    );
    if (result.rowCount === 0) {
      return res.status(403).json({
        success: false,
        message: "Staff access not found",
      });
    }

    const staff = result.rows[0];

    // 4. Check whether staff is active
    if (!staff.is_active) {
      return res.status(403).json({
        success: false,
        message: "Staff account is inactive",
      });
    }

    // 5. Attach authenticated user to request
    req.user = {
      id: user.id,
      email: user.email,
      role: staff.role,
      therapist_id: staff.therapist_id,
    };

    next();
  } catch (error) {
    console.error("Authentication middleware error:", error);

    return res.status(500).json({
      success: false,
      message: "Authentication failed",
    });
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access required",
    });
  }

  next();
}


export function requireTherapist(
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  if (req.user.role !== "therapist") {
    return res.status(403).json({
      success: false,
      message: "Therapist access required",
    });
  }

  if (!req.user.therapist_id) {
    return res.status(403).json({
      success: false,
      message: "No therapist profile is linked to this account",
    });
  }

  next();
}