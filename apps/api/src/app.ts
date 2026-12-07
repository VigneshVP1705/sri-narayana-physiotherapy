
import express from "express";
import cors from "cors";
import helmet from "helmet";

import { env } from "./config/env.js";
import healthRoutes from "./routes/health.routes.js";
import databaseRoutes from "./routes/database.routes.js";
import patientRoutes from "./routes/patient.routes.js";
import appointmentRoutes from "./routes/appointment.routes.js";
import therapistRoutes from "./routes/therapist.routes.js";
import availabilityRoutes from "./routes/availability.routes.js";
import authRoutes from "./routes/auth.routes.js";

const app = express();

app.use(helmet());


const allowedOrigins = [
  "http://localhost:5173",
  "http://192.168.1.2:5173",
  env.CLIENT_URL,
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "10kb" }));
app.use((req, res, next) => {
  if (req.method === "GET") {
    res.setHeader(
      "Cache-Control",
      "no-store, no-cache, must-revalidate, proxy-revalidate"
    );
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
  }

  next();
});
app.use("/api/health", healthRoutes);
app.use("/api", databaseRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/therapists", therapistRoutes);
app.use("/api/availability", availabilityRoutes);
app.use("/api/auth", authRoutes);

export default app;
