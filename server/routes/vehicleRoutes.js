import { Router } from "express";
import { lookupVehicle, getVehicleStats } from "../controllers/vehicleController.js";
import { requireAccessPassword } from "../middleware/authMiddleware.js";

const router = Router();

// Protect vehicle lookup routes when ACCESS_PASSWORD is set
router.use(requireAccessPassword);

// Summary statistics for loaded Excel records
router.get("/stats", getVehicleStats);

// Handle empty lookup parameter gracefully
router.get("/lookup", (_req, res) => {
  return res.status(400).json({
    success: false,
    message: "Please enter a valid vehicle registration number."
  });
});

// Main lookup endpoint: GET /api/vehicles/lookup/:vehicleNumber
router.get("/lookup/:vehicleNumber", lookupVehicle);

export default router;
