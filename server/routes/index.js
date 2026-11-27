import { Router } from "express";
import healthRoutes from "./healthRoutes.js";
import vehicleRoutes from "./vehicleRoutes.js";
import { getAuthStatus, verifyAccessPassword } from "../middleware/authMiddleware.js";

const router = Router();

// Health check: GET /api/health
router.use("/", healthRoutes);

// Access protection endpoints
router.get("/auth/status", getAuthStatus);
router.post("/auth/verify", verifyAccessPassword);

// Vehicle lookup routes: /api/vehicles/*
router.use("/vehicles", vehicleRoutes);

export default router;
