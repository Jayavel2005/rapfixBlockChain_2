import { stmts, db } from "../db/sqlite.js";
import { sha256 } from "./hash.js";
import { CONFIG } from "../config.js";

export class Ledger {
  addTransaction(payload, timestamp) {
    const ts = timestamp || new Date().toISOString();
    stmts.insertPending.run(ts, JSON.stringify(payload));
  }

  getPending() {
    return stmts.selectAllPending.all().map((r) => ({
      id: r.id,
      timestamp: r.timestamp,
      payload: JSON.parse(r.payload),
    }));
  }

  countPending() {
    return stmts.countPending.get().c;
  }

  getLastBlock() {
    return stmts.getLastBlock.get();
  }

  mineBlock() {
    const pending = stmts.selectAllPending.all();
    if (pending.length === 0) throw new Error("No pending transactions to mine.");

    const last = this.getLastBlock();
    const idx = last ? last.idx + 1 : 0;
    const timestamp = new Date().toISOString();
    const previousHash = last ? last.hash : "0";

    const txPayloads = pending.map((p) => JSON.parse(p.payload));
    const blockString = idx + timestamp + previousHash + JSON.stringify(txPayloads);
    const hash = sha256(blockString);

    const insertTx = db.transaction(() => {
      stmts.insertBlock.run(idx, timestamp, previousHash, hash);
      for (const p of pending) {
        stmts.insertBlockTx.run(idx, p.payload);
      }
      stmts.clearPending.run();
    });

    insertTx();
    return { idx, timestamp, previousHash, hash, transactions: txPayloads };
  }

  getChain() {
    const rows = stmts.getChain.all();
    return rows.map((r) => ({
      idx: r.idx,
      timestamp: r.timestamp,
      previousHash: r.previous_hash,
      hash: r.hash,
      transactions: JSON.parse(r.tx_payloads).map((t) => JSON.parse(t)),
    }));
  }

  verifyChain() {
    const chain = this.getChain();
    for (let i = 0; i < chain.length; i++) {
      const block = chain[i];
      const expectedPrev = i === 0 ? "0" : chain[i - 1].hash;
      if (block.previousHash !== expectedPrev) {
        return { ok: false, at: block.idx, reason: "previousHash mismatch" };
      }
      const recalculated = sha256(
        block.idx + block.timestamp + block.previousHash + JSON.stringify(block.transactions)
      );
      if (recalculated !== block.hash) {
        return { ok: false, at: block.idx, reason: "hash mismatch" };
      }
    }
    return { ok: true, blocks: chain.length };
  }

  maybeAutoMine() {
    const n = this.countPending();
    if (CONFIG.TXS_PER_BLOCK > 0 && n >= CONFIG.TXS_PER_BLOCK) {
      return this.mineBlock();
    }
    return null;
  }
}
