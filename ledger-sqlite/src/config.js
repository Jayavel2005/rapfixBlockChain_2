import dotenv from "dotenv";
dotenv.config();

export const CONFIG = {
  PORT: process.env.PORT || 8081,
  LEDGER_API_KEY: process.env.LEDGER_API_KEY || "rapfix_secret_key_123",
  DB_FILE: process.env.DB_FILE || "./ledger.db",
  TXS_PER_BLOCK: parseInt(process.env.TXS_PER_BLOCK || "10"),
  AUTO_MINE_INTERVAL: parseInt(process.env.AUTO_MINE_INTERVAL || "0"),
};
