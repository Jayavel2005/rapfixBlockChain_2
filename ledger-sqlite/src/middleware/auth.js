import { CONFIG } from "../config.js";

export function apiKey(req, res, next) {
  const key = req.header("x-api-key");
  if (key !== CONFIG.LEDGER_API_KEY) {
    return res.status(403).json({ error: "Unauthorized" });
  }
  next();
}
