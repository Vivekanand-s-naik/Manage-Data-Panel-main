import { getVehicleStoreStats } from "../services/vehicleLookupService.js";

/**
 * Health check controller
 * Endpoint: GET /api/health
 */
export const getHealth = (_req, res) => {
  try {
    const stats = getVehicleStoreStats();
    return res.status(200).json({
      success: true,
      message: "Vehicle Number Lookup API is running",
      dataStore: {
        loaded: stats.loaded,
        totalRows: stats.totalRows,
        uniqueVehicles: stats.uniqueVehicles
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "API is running, but Excel dataset failed to load",
      error: error.message
    });
  }
};
