
import { Pool } from "pg";
import { env } from "./env.js";

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

// pool.on("error", (error) => {
//   console.error("Unexpected PostgreSQL pool error:", error);
// });

pool.on("error", (error) => {
  console.error("PostgreSQL pool error:", error);
});