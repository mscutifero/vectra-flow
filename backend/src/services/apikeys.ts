import crypto from 'crypto';

export interface ApiKey {
  id: string;
  name: string;
  tier: string;
  rateLimitPerMinute: number;
  monthlyQuota: number;
  active: boolean;
}

interface StoredKey {
  id: string;
  keyHash: string;
  name: string;
  tier: string;
  rateLimitPerMinute: number;
  monthlyQuota: number;
  active: boolean;
  createdAt: string;
}

interface UsageEntry {
  apiKeyId: string;
  endpoint: string;
  method: string;
  statusCode: number;
  responseTimeMs: number;
  tokensUsed: number;
  createdAt: string;
}

const keys = new Map<string, StoredKey>();
const usage: UsageEntry[] = [];

function hashKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex');
}

export function validateApiKey(rawKey: string): ApiKey | null {
  const hash = hashKey(rawKey);
  for (const k of keys.values()) {
    if (k.keyHash === hash && k.active) {
      return { id: k.id, name: k.name, tier: k.tier, rateLimitPerMinute: k.rateLimitPerMinute, monthlyQuota: k.monthlyQuota, active: k.active };
    }
  }
  return null;
}

export function checkRateLimit(keyId: string, limitPerMinute: number): boolean {
  const oneMinuteAgo = new Date(Date.now() - 60_000).toISOString();
  const count = usage.filter(u => u.apiKeyId === keyId && u.createdAt > oneMinuteAgo).length;
  return count < limitPerMinute;
}

export function checkMonthlyQuota(keyId: string, quota: number): boolean {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);
  const iso = startOfMonth.toISOString();
  const count = usage.filter(u => u.apiKeyId === keyId && u.createdAt > iso).length;
  return count < quota;
}

export function logUsage(params: {
  apiKeyId: string; endpoint: string; method: string;
  statusCode: number; responseTimeMs: number; tokensUsed?: number;
}): void {
  usage.push({ ...params, tokensUsed: params.tokensUsed ?? 0, createdAt: new Date().toISOString() });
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

  keys.set(id, { id, keyHash: hash, name, tier, rateLimitPerMinute: rate, monthlyQuota: quota, active: true, createdAt: new Date().toISOString() });
  return { id, key: rawKey };
}

export function ensureDemoKey(): { id: string; key: string; tier: string } {
  const rawKey = process.env.DEMO_API_KEY || 'vf_demo_playground_key_hkfintech2026';
  const hash = hashKey(rawKey);

  for (const k of keys.values()) {
    if (k.keyHash === hash) return { id: k.id, key: rawKey, tier: k.tier };
  }

  const id = 'key_demo_playground';
  const tier = 'growth';
  keys.set(id, { id, keyHash: hash, name: 'Demo Playground', tier, rateLimitPerMinute: 200, monthlyQuota: 50000, active: true, createdAt: new Date().toISOString() });
  return { id, key: rawKey, tier };
}

export function getUsageStats(keyId: string): { today: number; thisMonth: number } {
  const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
  const startOfMonth = new Date(); startOfMonth.setDate(1); startOfMonth.setHours(0, 0, 0, 0);

  const today = usage.filter(u => u.apiKeyId === keyId && u.createdAt > startOfDay.toISOString()).length;
  const thisMonth = usage.filter(u => u.apiKeyId === keyId && u.createdAt > startOfMonth.toISOString()).length;
  return { today, thisMonth };
}
