import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import app from "./app.js";
import { config } from "./config/env.js";
import { loadVehicleDataFromExcel } from "./services/vehicleLookupService.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicIndexHtml = path.join(__dirname, "public", "index.html");

const startServer = () => {
  try {
    // Load and index Excel vehicle records in memory on startup
    const stats = loadVehicleDataFromExcel();
    console.log(
      `📊 Excel data loaded: ${stats.totalRows} rows, ${stats.totalVehicleEntries} vehicle registrations (${stats.uniqueVehicles} unique plates, ${stats.duplicateNumbersCount} plates with multiple entries)`
    );

    // Start HTTP Server
    app.listen(config.port, () => {
      console.log(`🚀 Vehicle Lookup Server running in ${config.nodeEnv} mode on http://localhost:${config.port}`);
      if (fs.existsSync(publicIndexHtml)) {
        console.log(`🌐 Static frontend served from server/public at: http://localhost:${config.port}`);
      } else {
        console.log("⚠️ Static frontend not found in server/public (run 'npm run build' to compile)");
      }
      console.log(`🩺 Health check available at: http://localhost:${config.port}/api/health`);
      if (config.accessPassword) {
        console.log("🔒 Access password protection is ENABLED (via ACCESS_PASSWORD)");
      } else {
        console.log("🔓 Access password protection is DISABLED (set ACCESS_PASSWORD in .env to enable)");
      }
    });

    process.on("unhandledRejection", (err) => {
      console.error(`💥 Unhandled Rejection: ${err.message}`);
    });
  } catch (error) {
    console.error(`❌ Failed to start server: ${error.message}`);
    process.exit(1);
  }
};

startServer();
