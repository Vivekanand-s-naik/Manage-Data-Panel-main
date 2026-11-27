import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load .env from current working directory, server folder, and root folder
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

export const config = {
  port: parseInt(process.env.PORT, 10) || 5000,
  clientUrl: process.env.CLIENT_URL || "",
  nodeEnv: process.env.NODE_ENV || "development",
  accessPassword: (process.env.ACCESS_PASSWORD || process.env.APP_PASSWORD || "").trim(),
  excelFilePath: process.env.EXCEL_FILE_PATH
    ? path.resolve(process.env.EXCEL_FILE_PATH)
    : path.resolve(__dirname, "../data/vehicle-data.xlsx")
};
