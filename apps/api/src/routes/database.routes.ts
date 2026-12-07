
import { Router } from "express";
import { pool } from "../config/database.js";

const router = Router();

router.get("/health/db", async (_req, res) => {
  try {
    console.log("Attempting Supabase connection...");

    const result = await pool.query("SELECT NOW() AS current_time");

    console.log("Database connected successfully!");
    console.log("Database time:", result.rows[0].current_time);

    res.status(200).json({
      success: true,
      message: "Database connected successfully",
      databaseTime: result.rows[0].current_time,
    });
  } catch (error) {
    console.error("DATABASE ERROR:", error);

    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Unknown database error",
    });
  }
});

export default router;
