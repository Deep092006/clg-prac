// express app: routes and middleware live here
import express from "express";
import cookieParser from "cookie-parser";
import authRoutes from "./features/auth/authRoutes.js";
import consentRoutes from "./features/consents/consentRoutes.js";
import masterRoutes from "./features/masters/masterRoutes.js";
import studentRoutes from "./features/student/studentRoutes.js";
import companyRoutes from "./features/department/companyRoutes.js";
import driveRoutes from "./features/department/driveRoutes.js";
import { errorHandler } from "./middleware/error.js";

const app = express();

app.use(express.json());
app.use(cookieParser());

// health check, is the server alive
app.get("/health", (req, res) => {

  res.json({ data: { status: "ok" } });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1", consentRoutes);
app.use("/api/v1", masterRoutes);
app.use("/api/v1", studentRoutes);
app.use("/api/v1", companyRoutes);
app.use("/api/v1", driveRoutes);

app.use(errorHandler);

export default app;
