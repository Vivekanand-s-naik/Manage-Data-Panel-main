import app from "../server/app.js";
import { loadVehicleDataFromExcel } from "../server/services/vehicleLookupService.js";

let initialized = false;

/**
 * Serverless function entry point
 */
export default async function handler(req, res) {
  if (!initialized) {
    loadVehicleDataFromExcel();
    initialized = true;
  }
  return app(req, res);
}
