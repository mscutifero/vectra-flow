import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { Trade, TradeSchema } from '../types';

// Ensure data directory exists
const dataDir = path.resolve(__dirname, '../../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'currier.db');
const db = new Database(dbPath);

// Enable WAL mode for better concurrent read performance
db.pragma('journal_mode = WAL');

// Create trades table if it doesn't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS trades (
    id TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    created_at TEXT NOT NULL,
    escrow_state TEXT NOT NULL
  )
`);

// Prepared statements for performance
const getStmt = db.prepare('SELECT data FROM trades WHERE id = ?');
const upsertStmt = db.prepare(`
  INSERT OR REPLACE INTO trades (id, data, created_at, escrow_state)
  VALUES (?, ?, ?, ?)
`);
const getAllStmt = db.prepare('SELECT data FROM trades ORDER BY created_at DESC');
const deleteStmt = db.prepare('DELETE FROM trades WHERE id = ?');

export function getTrade(id: string): Trade | undefined {
  const row = getStmt.get(id) as { data: string } | undefined;
  if (!row) return undefined;

  const parsed = TradeSchema.safeParse(JSON.parse(row.data));
  return parsed.success ? parsed.data : undefined;
}

export function setTrade(id: string, trade: Trade): void {
  const data = JSON.stringify(trade);
  const createdAt = trade.createdAt || new Date().toISOString();
  const escrowState = trade.escrowState || 'PENDING';
  upsertStmt.run(id, data, createdAt, escrowState);
}

export function getAllTrades(): Trade[] {
  const rows = getAllStmt.all() as { data: string }[];
  const trades: Trade[] = [];
  for (const row of rows) {
    const parsed = TradeSchema.safeParse(JSON.parse(row.data));
    if (parsed.success) {
      trades.push(parsed.data);
    }
  }
  return trades;
}

export function deleteTrade(id: string): void {
  deleteStmt.run(id);
}
