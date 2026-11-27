import {
  lookupVehicleByNumber,
  getVehicleStoreStats
} from "../services/vehicleLookupService.js";

/**
 * GET /api/vehicles/lookup/:vehicleNumber
 * Look up vehicle and employee owner information from the in-memory Excel store
 */
export const lookupVehicle = (req, res, next) => {
  try {
    const rawParam = req.params.vehicleNumber ?? "";
    const result = lookupVehicleByNumber(rawParam);

    if (!result.validQuery) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid vehicle registration number."
      });
    }

    if (!result.found) {
      return res.status(404).json({
        success: false,
        message: "Vehicle Not Found. No matching registration record exists."
      });
    }

    return res.status(200).json({
      success: true,
      message: result.isDuplicate
        ? result.duplicateMessage
        : "Vehicle registration record found.",
      data: {
        registrationNumber: result.normalizedQuery,
        isDuplicate: result.isDuplicate,
        duplicateCount: result.duplicateCount,
        hasConflictingOwners: result.hasConflictingOwners,
        duplicateMessage: result.duplicateMessage,
        vehicleInfo: result.primaryRecord.vehicleInfo,
        ownerInfo: result.primaryRecord.ownerInfo,
        additionalInfo: result.primaryRecord.additionalInfo,
        records: result.records
      }
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/vehicles/stats
 * Return safe metadata about the loaded Excel dataset
 */
export const getVehicleStats = (_req, res, next) => {
  try {
    const stats = getVehicleStoreStats();
    return res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    return next(error);
  }
};
