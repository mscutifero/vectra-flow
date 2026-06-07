import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

const dataDir = path.resolve(__dirname, '../../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(path.join(dataDir, 'currier.db'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS api_keys (
    id TEXT PRIMARY KEY,
    key_hash TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    tier TEXT NOT NULL DEFAULT 'free',
    rate_limit_per_minute INTEGER NOT NULL DEFAULT 60,
    monthly_quota INTEGER NOT NULL DEFAULT 1000,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS api_usage (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    api_key_id TEXT NOT NULL,
    endpoint TEXT NOT NULL,
    method TEXT NOT NULL,
    status_code INTEGER NOT NULL,
    response_time_ms INTEGER NOT NULL,
    tokens_used INTEGER DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY (api_key_id) REFERENCES api_keys(id)
  )
`);

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_usage_key_time ON api_usage(api_key_id, created_at)
`);

export interface ApiKey {
  id: string;
  name: string;
  tier: string;
  rateLimitPerMinute: number;
  monthlyQuota: number;
  active: boolean;
}

const findByHash = db.prepare('SELECT * FROM api_keys WHERE key_hash = ? AND active = 1');
const insertKey = db.prepare(`
  INSERT INTO api_keys (id, key_hash, name, tier, rate_limit_per_minute, monthly_quota, active, created_at)
  VALUES (?, ?, ?, ?, ?, ?, 1, ?)
`);
const insertUsage = db.prepare(`
  INSERT INTO api_usage (api_key_id, endpoint, method, status_code, response_time_ms, tokens_used, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);
const countRecentCalls = db.prepare(`
  SELECT COUNT(*) as cnt FROM api_usage
  WHERE api_key_id = ? AND created_at > ?
`);
const countMonthCalls = db.prepare(`
  SELECT COUNT(*) as cnt FROM api_usage
  WHERE api_key_id = ? AND created_at > ?
`);

function hashKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex');
}

export function validateApiKey(rawKey: string): ApiKey | null {
  const hash = hashKey(rawKey);
  const row = findByHash.get(hash) as any;
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    tier: row.tier,
    rateLimitPerMinute: row.rate_limit_per_minute,
    monthlyQuota: row.monthly_quota,
    active: !!row.active,
  };
}

export function checkRateLimit(keyId: string, limitPerMinute: number): boolean {
  const oneMinuteAgo = new Date(Date.now() - 60_000).toISOString();
  const row = countRecentCalls.get(keyId, oneMinuteAgo) as { cnt: number };
  return row.cnt < limitPerMinute;
}

export function checkMonthlyQuota(keyId: string, quota: number): boolean {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);
  const row = countMonthCalls.get(keyId, startOfMonth.toISOString()) as { cnt: number };
  return row.cnt < quota;
}

export function logUsage(params: {
  apiKeyId: string;
  endpoint: string;
  method: string;
  statusCode: number;
  responseTimeMs: number;
  tokensUsed?: number;
}): void {
  insertUsage.run(
    params.apiKeyId,
    params.endpoint,
    params.method,
    params.statusCode,
    params.responseTimeMs,
    params.tokensUsed ?? 0,
    new Date().toISOString()
  );
}

export function createApiKey(name: string, tier: string = 'free'): { id: string; key: string } {
  const id = `key_${crypto.randomBytes(8).toString('hex')}`;
  const rawKey = `vf_${crypto.randomBytes(24).toString('hex')}`;
  const hash = hashKey(rawKey);

  const limits: Record<string, { rate: number; quota: number }> = {
    free: { rate: 10, quota: 100 },
    starter: { rate: 60, quota: 5000 },
    growth: { rate: 200, quota: 50000 },
    enterprise: { rate: 1000, quota: 500000 },
  };

  const { rate, quota } = limits[tier] ?? limits.free;

  insertKey.run(id, hash, name, tier, rate, quota, new Date().toISOString());

  return { id, key: rawKey };
}

/**
 * Ensure a stable, public demo API key exists so the in-product API playground
 * can make live /v1 calls without an admin onboarding step. Idempotent.
 *
 * This is a hackathon/demo affordance — in production, keys are issued per
 * tenant behind the dashboard auth wall. The demo key is rate-limited like any
 * other ("growth" tier) so it cannot be abused to exhaust the backend.
 */
export function ensureDemoKey(): { id: string; key: string; tier: string } {
  const rawKey = process.env.DEMO_API_KEY || 'vf_demo_playground_key_hkfintech2026';
  const hash = hashKey(rawKey);
  const existing = db.prepare('SELECT id, tier FROM api_keys WHERE key_hash = ?').get(hash) as
    | { id: string; tier: string }
    | undefined;

  if (existing) {
    return { id: existing.id, key: rawKey, tier: existing.tier };
  }

  const id = 'key_demo_playground';
  const tier = 'growth';
  const { rate, quota } = { rate: 200, quota: 50000 };
  insertKey.run(id, hash, 'Demo Playground', tier, rate, quota, new Date().toISOString());
  return { id, key: rawKey, tier };
}

export function getUsageStats(keyId: string): { today: number; thisMonth: number } {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const today = (countRecentCalls.get(keyId, startOfDay.toISOString()) as { cnt: number }).cnt;
  const thisMonth = (countMonthCalls.get(keyId, startOfMonth.toISOString()) as { cnt: number }).cnt;
  return { today, thisMonth };
}
