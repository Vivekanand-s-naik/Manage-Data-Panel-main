import crypto from "crypto";
import { config } from "../config/env.js";

/**
 * Constant-time string comparison to prevent timing attacks
 */
const safeCompare = (input, expected) => {
  const inputBuf = Buffer.from(String(input ?? ""));
  const expectedBuf = Buffer.from(String(expected ?? ""));
  if (inputBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(inputBuf, expectedBuf);
};

/**
 * Extract access password from request headers
 */
const extractProvidedPassword = (req) => {
  const headerPassword = req.headers["x-access-password"];
  if (headerPassword) {
    return String(headerPassword).trim();
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }

  return "";
};

/**
 * Middleware to protect API endpoints when ACCESS_PASSWORD is configured
 */
export const requireAccessPassword = (req, res, next) => {
  // If no ACCESS_PASSWORD is set in the environment, allow access
  if (!config.accessPassword) {
    return next();
  }

  const provided = extractProvidedPassword(req);
  if (!provided || !safeCompare(provided, config.accessPassword)) {
    return res.status(401).json({
      success: false,
      passwordRequired: true,
      message: "Unauthorized. Please enter a valid access password to continue."
    });
  }

  return next();
};

/**
 * GET /api/auth/status
 * Reports whether server-side password protection is enabled and whether current token is valid
 */
export const getAuthStatus = (req, res) => {
  const passwordRequired = Boolean(config.accessPassword);
  if (!passwordRequired) {
    return res.status(200).json({
      success: true,
      passwordRequired: false,
      authenticated: true
    });
  }

  const provided = extractProvidedPassword(req);
  const authenticated = Boolean(provided && safeCompare(provided, config.accessPassword));

  return res.status(200).json({
    success: true,
    passwordRequired: true,
    authenticated
  });
};

/**
 * POST /api/auth/verify
 * Validates an access password sent by the client
 */
export const verifyAccessPassword = (req, res) => {
  if (!config.accessPassword) {
    return res.status(200).json({
      success: true,
      passwordRequired: false,
      authenticated: true,
      message: "No access password required."
    });
  }

  const password = String(req.body?.password ?? "").trim();
  if (!password || !safeCompare(password, config.accessPassword)) {
    return res.status(401).json({
      success: false,
      passwordRequired: true,
      authenticated: false,
      message: "Invalid access password. Please try again."
    });
  }

  return res.status(200).json({
    success: true,
    passwordRequired: true,
    authenticated: true,
    message: "Access granted."
  });
};
