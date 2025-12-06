import Database from "better-sqlite3";
import { CONFIG } from "../config.js";

export const db = new Database(CONFIG.DB_FILE, { fileMustExist: false });

// Setup performance pragmas
db.pragma("journal_mode = WAL");
db.pragma("synchronous = NORMAL");

db.exec(`
CREATE TABLE IF NOT EXISTS pending_tx (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  timestamp TEXT NOT NULL,
  payload TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS blocks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  idx INTEGER UNIQUE NOT NULL,
  timestamp TEXT NOT NULL,
  previous_hash TEXT NOT NULL,
  hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS block_tx (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  block_idx INTEGER NOT NULL,
  payload TEXT NOT NULL,
  FOREIGN KEY(block_idx) REFERENCES blocks(idx)
);
`);

export const stmts = {
  insertPending: db.prepare(`INSERT INTO pending_tx (timestamp, payload) VALUES (?, ?)`),
  selectAllPending: db.prepare(`SELECT * FROM pending_tx ORDER BY id ASC`),
  countPending: db.prepare(`SELECT COUNT(1) AS c FROM pending_tx`),
  clearPending: db.prepare(`DELETE FROM pending_tx`),

  getLastBlock: db.prepare(`SELECT * FROM blocks ORDER BY idx DESC LIMIT 1`),
  insertBlock: db.prepare(`INSERT INTO blocks (idx, timestamp, previous_hash, hash) VALUES (?, ?, ?, ?)`),
  insertBlockTx: db.prepare(`INSERT INTO block_tx (block_idx, payload) VALUES (?, ?)`),
  getChain: db.prepare(`
    SELECT b.idx, b.timestamp, b.previous_hash, b.hash,
           COALESCE(json_group_array(bt.payload), '[]') AS tx_payloads
    FROM blocks b
    LEFT JOIN block_tx bt ON bt.block_idx = b.idx
    GROUP BY b.idx
    ORDER BY b.idx ASC;
  `),
};
