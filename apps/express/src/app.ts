// express app: routes and middleware live here
import express from "express";
import cookieParser from "cookie-parser";
import authRoutes from "./features/auth/authRoutes.js";
import { errorHandler } from "./middleware/error.js";

const app = express();

app.use(express.json());
app.use(cookieParser());

// health check, is the server alive
app.get("/health", (req, res) => {

  res.json({ data: { status: "ok" } });
});

app.use("/api/v1/auth", authRoutes);

app.use(errorHandler);

export default app;
