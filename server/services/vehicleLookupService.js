import fs from "fs";
import XLSX from "xlsx";
import { config } from "../config/env.js";

/**
 * Placeholders that should never be treated as valid vehicle registration numbers
 */
const INVALID_PLACEHOLDERS = new Set([
  "NA",
  "N/A",
  "NIL",
  "NONE",
  "NULL",
  "NO",
  "NOTAPPLICABLE",
  "NOVEHICLE",
  "DONTHAVE",
  "0"
]);

/**
 * In-memory vehicle lookup store initialized once at server startup
 */
const vehicleStore = {
  loaded: false,
  loadedAt: null,
  totalRows: 0,
  totalVehicleEntries: 0,
  uniqueVehicles: 0,
  duplicateNumbersCount: 0,
  lookupMap: new Map()
};

/**
 * Normalize a vehicle registration number:
 * - Convert to uppercase
 * - Strip spaces, hyphens, and all non-alphanumeric characters
 */
export const normalizeRegistrationNumber = (value) => {
  return String(value ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
};

/**
 * Determine if a normalized registration string is valid
 */
export const isValidNormalizedPlate = (normalized) => {
  if (!normalized || normalized.length < 4) return false;
  if (INVALID_PLACEHOLDERS.has(normalized)) return false;
  // Must contain at least one digit
  if (!/\d/.test(normalized)) return false;
  return true;
};

/**
 * Build a case-insensitive, whitespace-trimmed header lookup for a single row
 */
const buildNormalizedRowAccessor = (rawRow) => {
  const map = new Map();
  for (const [key, value] of Object.entries(rawRow)) {
    const cleanKey = String(key)
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");
    map.set(cleanKey, String(value ?? "").trim());
  }

  return (...candidateKeys) => {
    for (const candidate of candidateKeys) {
      const normalizedCandidate = candidate.trim().toLowerCase().replace(/\s+/g, " ");
      if (map.has(normalizedCandidate)) {
        const val = map.get(normalizedCandidate);
        if (val !== undefined && val !== "") {
          return val;
        }
      }
    }
    return "";
  };
};

/**
 * Create a sanitized vehicle-owner record containing ONLY required fields.
 * Sensitive fields (RC copy URLs, vehicle photos, ID cards, passport photos,
 * payment links, payment proofs, transaction IDs) are strictly excluded.
 */
const createSanitizedRecord = ({
  normalizedPlate,
  originalPlate,
  vehicleType,
  vehicleSlot,
  getField
}) => {
  const fullName = getField("full name", "employee name", "name");
  const contactNumber = getField("contact number", "phone", "mobile", "phone number");
  const email = getField("email id", "email", "email address");
  const department = getField("department");
  const designation = getField("designation");
  const hospitalOrCollege = getField(
    "hospital/college name",
    "hospital / college name",
    "institution",
    "college name"
  );
  const stickerPlaced = getField("sticker placed", "sticker placed status");
  const stickerRemoved = getField("sticker removed", "sticker removed status");
  const registrationDate = getField("date", "registration date", "timestamp");

  return {
    vehicleInfo: {
      registrationNumber: normalizedPlate,
      originalRegistrationNumber: originalPlate,
      vehicleType: vehicleType || "",
      vehicleSlot
    },
    ownerInfo: {
      fullName: fullName || "",
      contactNumber: contactNumber || "",
      email: email || "",
      department: department || "",
      designation: designation || "",
      hospitalOrCollege: hospitalOrCollege || ""
    },
    additionalInfo: {
      stickerPlaced: stickerPlaced || "",
      stickerRemoved: stickerRemoved || "",
      registrationDate: registrationDate || ""
    }
  };
};

/**
 * Extract one or more registration numbers from a single cell
 * (Handles edge cases where an employee entered "KA19MK3744 , KA19ME4028" in one cell)
 */
const extractPlatesFromCell = (rawCellValue) => {
  if (!rawCellValue) return [];
  const trimmed = String(rawCellValue).trim();
  if (!trimmed) return [];

  const parts = trimmed
    .split(/[,;]/)
    .map((part) => part.trim())
    .filter(Boolean);

  const results = [];
  for (const part of parts) {
    const normalized = normalizeRegistrationNumber(part);
    if (isValidNormalizedPlate(normalized)) {
      results.push({
        normalized,
        original: part
      });
    }
  }
  return results;
};

/**
 * Load and index the Excel file into memory once when the server starts
 */
export const loadVehicleDataFromExcel = (customFilePath) => {
  const filePath = customFilePath || config.excelFilePath;

  if (!fs.existsSync(filePath)) {
    throw new Error(`Vehicle Excel data file not found at: ${filePath}`);
  }

  const workbook = XLSX.readFile(filePath, { cellDates: true });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error("The Excel workbook does not contain any worksheets.");
  }

  const worksheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json(worksheet, {
    defval: "",
    raw: false
  });

  const lookupMap = new Map();
  let totalVehicleEntries = 0;

  rows.forEach((rawRow) => {
    const getField = buildNormalizedRowAccessor(rawRow);

    // Process Vehicle 1
    const v1RawPlate = getField(
      "vehicle 1: registration number",
      "vehicle 1 registration number"
    );
    const v1Type = getField("vehicle 1 type", "vehicle 1: type");
    const v1Plates = extractPlatesFromCell(v1RawPlate);

    for (const plateObj of v1Plates) {
      const record = createSanitizedRecord({
        normalizedPlate: plateObj.normalized,
        originalPlate: plateObj.original,
        vehicleType: v1Type,
        vehicleSlot: "Vehicle 1",
        getField
      });

      if (!lookupMap.has(plateObj.normalized)) {
        lookupMap.set(plateObj.normalized, []);
      }
      lookupMap.get(plateObj.normalized).push(record);
      totalVehicleEntries += 1;
    }

    // Process Vehicle 2
    const v2RawPlate = getField(
      "vehicle 2: registration number",
      "vehicle 2 registration number"
    );
    const v2Type = getField("vehicle 2 type", "vehicle 2: type");
    const v2Plates = extractPlatesFromCell(v2RawPlate);

    for (const plateObj of v2Plates) {
      const record = createSanitizedRecord({
        normalizedPlate: plateObj.normalized,
        originalPlate: plateObj.original,
        vehicleType: v2Type,
        vehicleSlot: "Vehicle 2",
        getField
      });

      if (!lookupMap.has(plateObj.normalized)) {
        lookupMap.set(plateObj.normalized, []);
      }
      lookupMap.get(plateObj.normalized).push(record);
      totalVehicleEntries += 1;
    }
  });

  let duplicateNumbersCount = 0;
  for (const records of lookupMap.values()) {
    if (records.length > 1) {
      duplicateNumbersCount += 1;
    }
  }

  vehicleStore.loaded = true;
  vehicleStore.loadedAt = new Date().toISOString();
  vehicleStore.totalRows = rows.length;
  vehicleStore.totalVehicleEntries = totalVehicleEntries;
  vehicleStore.uniqueVehicles = lookupMap.size;
  vehicleStore.duplicateNumbersCount = duplicateNumbersCount;
  vehicleStore.lookupMap = lookupMap;

  return {
    loaded: vehicleStore.loaded,
    loadedAt: vehicleStore.loadedAt,
    totalRows: vehicleStore.totalRows,
    totalVehicleEntries: vehicleStore.totalVehicleEntries,
    uniqueVehicles: vehicleStore.uniqueVehicles,
    duplicateNumbersCount: vehicleStore.duplicateNumbersCount
  };
};

/**
 * Look up a vehicle by registration number from the in-memory store
 */
export const lookupVehicleByNumber = (rawVehicleNumber) => {
  if (!vehicleStore.loaded) {
    loadVehicleDataFromExcel();
  }

  const normalizedQuery = normalizeRegistrationNumber(rawVehicleNumber);
  if (!normalizedQuery) {
    return {
      validQuery: false,
      normalizedQuery: "",
      matches: []
    };
  }

  const matches = vehicleStore.lookupMap.get(normalizedQuery) || [];
  const isDuplicate = matches.length > 1;

  let hasConflictingOwners = false;
  if (isDuplicate) {
    const distinctOwners = new Set(
      matches.map(
        (m) =>
          `${m.ownerInfo.fullName.toLowerCase().replace(/[^a-z0-9]/g, "")}|${m.ownerInfo.contactNumber}`
      )
    );
    hasConflictingOwners = distinctOwners.size > 1;
  }

  return {
    validQuery: true,
    normalizedQuery,
    found: matches.length > 0,
    isDuplicate,
    duplicateCount: matches.length,
    hasConflictingOwners,
    duplicateMessage: isDuplicate
      ? `Duplicate registration number detected: "${normalizedQuery}" appears ${matches.length} times in the registration records. All matching records are displayed below to prevent returning inaccurate owner information.`
      : null,
    primaryRecord: matches[0] || null,
    records: matches
  };
};

/**
 * Return summary metadata about the loaded Excel dataset (safe public stats)
 */
export const getVehicleStoreStats = () => {
  if (!vehicleStore.loaded) {
    loadVehicleDataFromExcel();
  }
  return {
    loaded: vehicleStore.loaded,
    loadedAt: vehicleStore.loadedAt,
    totalRows: vehicleStore.totalRows,
    totalVehicleEntries: vehicleStore.totalVehicleEntries,
    uniqueVehicles: vehicleStore.uniqueVehicles,
    duplicateNumbersCount: vehicleStore.duplicateNumbersCount
  };
};
