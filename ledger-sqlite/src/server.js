import express from "express";
import cors from "cors";
import { CONFIG } from "./config.js";
import { Ledger } from "./blockchain/ledger.js";
import { apiKey } from "./middleware/auth.js";

const app = express();
const ledger = new Ledger();

app.use(cors());
app.use(express.json());
app.use(apiKey);

app.post("/ingest", (req, res) => {
  try {
    const payload = req.body;
    ledger.addTransaction(payload, payload?.timestamp);
    const auto = ledger.maybeAutoMine();
    res.json({
      message: "Transaction ingested",
      autoMined: !!auto,
      block: auto ?? null,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post("/blocks", (req, res) => {
  try {
    const block = ledger.mineBlock();
    res.json({ message: "Block mined", block });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.get("/chain", (req, res) => {
  res.json(ledger.getChain());
});

app.get("/status", (req, res) => {
  const chain = ledger.getChain();
  const verification = ledger.verifyChain();
  res.json({
    blocks: chain.length,
    pending: ledger.countPending(),
    verification,
  });
});

app.get("/pending", (req, res) => {
  res.json(ledger.getPending());
});

if (CONFIG.AUTO_MINE_INTERVAL > 0) {
  setInterval(() => {
    try {
      ledger.maybeAutoMine();
    } catch {}
  }, CONFIG.AUTO_MINE_INTERVAL);
}

app.listen(CONFIG.PORT, () => {
  console.log(`⛓️  SQLite Ledger running on http://localhost:${CONFIG.PORT}`);
});
