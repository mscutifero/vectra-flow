const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export async function apiFetch<T = any>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  createTrade: (body: Record<string, any>) =>
    apiFetch('/api/trades', { method: 'POST', body: JSON.stringify(body) }),

  listTrades: () =>
    apiFetch<{ trades: any[] }>('/api/trades'),

  harmonize: (body: Record<string, any>) =>
    apiFetch('/api/compliance/harmonize', { method: 'POST', body: JSON.stringify(body) }),

  creditScore: (body: Record<string, any>) =>
    apiFetch('/api/compliance/credit-score', { method: 'POST', body: JSON.stringify(body) }),

  fundTrade: (tradeId: string) =>
    apiFetch(`/api/trades/${tradeId}/fund`, { method: 'POST' }),

  verifyOracle: (body: Record<string, any>) =>
    apiFetch('/api/oracle/verify', { method: 'POST', body: JSON.stringify(body) }),

  regulatorLookup: (txHash: string) =>
    apiFetch(`/api/regulator/lookup/${txHash}`),

  manualRelease: (escrowId: string) =>
    apiFetch('/api/oracle/manual-release', { method: 'POST', body: JSON.stringify({ escrowId }) }),
};

// ---------------------------------------------------------------------------
// Public /v1 API client — used by the in-product developer playground.
// Fetches a stable public demo key once, then calls the same endpoints an
// external fintech would integrate against.
// ---------------------------------------------------------------------------

export const API_BASE_URL = BASE_URL;

let demoKeyPromise: Promise<string> | null = null;

export function getDemoKey(): Promise<string> {
  if (!demoKeyPromise) {
    demoKeyPromise = apiFetch<{ data: { key: string } }>('/v1/keys/demo')
      .then((r) => r.data.key)
      .catch((e) => {
        demoKeyPromise = null;
        throw e;
      });
  }
  return demoKeyPromise;
}

export interface V1Result<T = any> {
  ok: boolean;
  status: number;
  durationMs: number;
  body: T;
}

/** Call a /v1 endpoint with the demo key; returns the raw response + metadata. */
export async function callV1(
  method: 'GET' | 'POST',
  path: string,
  body?: Record<string, unknown>
): Promise<V1Result> {
  const key = await getDemoKey();
  const start = performance.now();
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', 'x-api-key': key },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const durationMs = Math.round(performance.now() - start);
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, durationMs, body: json };
}

export function getUsage(): Promise<any> {
  return getDemoKey().then((key) =>
    fetch(`${BASE_URL}/v1/keys/usage`, { headers: { 'x-api-key': key } }).then((r) => r.json())
  );
}
