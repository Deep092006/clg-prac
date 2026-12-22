// express app: routes and middleware live here
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import authRoutes from "./features/auth/authRoutes.js";
import consentRoutes from "./features/consents/consentRoutes.js";
import masterRoutes from "./features/masters/masterRoutes.js";
import studentRoutes from "./features/student/studentRoutes.js";
import companyRoutes from "./features/department/companyRoutes.js";
import driveRoutes from "./features/department/driveRoutes.js";
import operationsRoutes from "./features/department/operationsRoutes.js";
import prepareRoutes from "./features/department/prepareRoutes.js";
import studyPlanRoutes from "./features/studyPlan/studyPlanRoutes.js";
import atsRoutes from "./features/atsCheck/atsRoutes.js";
import mockRoutes from "./features/mockInterview/mockRoutes.js";
import companyPortalRoutes from "./features/company/companyRoutes.js";
import resumeAgentRoutes from "./features/resumeAgent/resumeAgentRoutes.js";
import adminRoutes from "./features/admin/adminRoutes.js";
import { Router } from "express";
import { protect } from "./middleware/auth.js";
import { asyncHandler } from "./middleware/error.js";
import { downloadFile } from "./features/files/fileController.js";
import { errorHandler } from "./middleware/error.js";

const app = express();

app.use(express.json());

// read-heavy student GETs: private short cache, browser revalidates behind
app.use((req, res, next) => {
  const cacheable = ["/api/v1/student/home", "/api/v1/student/drives", "/api/v1/student/prepare/resources"];
  if (req.method === "GET" && cacheable.includes(req.path)) {
    res.set("Cache-Control", "private, max-age=30, stale-while-revalidate=60");
  }
  next();
});
app.use(cookieParser());

// frontend runs on another origin, cookies need credentials allowed
app.use(
  cors({
    origin: process.env.CORS_ORIGIN ?? "http://localhost:3000",
    credentials: true,
  }),
);

// health check, is the server alive
app.get("/health", (req, res) => {

  res.json({ data: { status: "ok" } });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1", consentRoutes);
app.use("/api/v1", masterRoutes);
app.use("/api/v1", studentRoutes);
app.use("/api/v1", prepareRoutes);
app.use("/api/v1", studyPlanRoutes);
app.use("/api/v1", atsRoutes);
app.use("/api/v1", mockRoutes);
app.use("/api/v1", companyRoutes);
app.use("/api/v1", driveRoutes);
app.use("/api/v1", operationsRoutes);
app.use("/api/v1", companyPortalRoutes);
app.use("/api/v1", resumeAgentRoutes);
app.use("/api/v1", adminRoutes);

const fileRouter = Router();
fileRouter.get("/files/:id/download", protect, asyncHandler(downloadFile));
app.use("/api/v1", fileRouter);

app.use(errorHandler);

export default app;
