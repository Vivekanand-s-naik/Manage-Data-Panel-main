import express from "express";
import cors from "cors";
import morgan from "morgan";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { config } from "./config/env.js";
import apiRoutes from "./routes/index.js";
import { notFoundHandler } from "./middleware/notFoundHandler.js";
import { errorHandler } from "./middleware/errorHandler.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, "public");
const publicIndexHtml = path.join(publicDir, "index.html");

const app = express();

// Security & Parsing Middleware
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const allowedOrigins = [
        config.clientUrl,
        `http://localhost:${config.port}`,
        `http://127.0.0.1:${config.port}`
      ].filter(Boolean);
      if (allowedOrigins.includes(origin) || config.nodeEnv !== "production") {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Access-Password"]
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// Request Logging
if (config.nodeEnv !== "test") {
  app.use(morgan("dev"));
}

// API Routes
app.use("/api", apiRoutes);

// 404 Handler for undefined /api/* routes and restricted data paths
app.use("/api/*", notFoundHandler);
app.use("/data/*", notFoundHandler);

// Serve frontend static assets from server/public
if (fs.existsSync(publicIndexHtml)) {
  app.use(express.static(publicDir));

  app.get("*", (req, res, next) => {
    if (path.extname(req.path)) {
      return notFoundHandler(req, res, next);
    }
    return res.sendFile(publicIndexHtml);
  });
} else {
  app.get("/", (_req, res) => {
    res.status(200).json({
      success: true,
      message:
        "Vehicle Number Lookup API Server is running. Run 'npm run build' to generate static frontend assets in server/public."
    });
  });

  app.use(notFoundHandler);
}

// Centralized Error Handling Middleware
app.use(errorHandler);

export default app;
