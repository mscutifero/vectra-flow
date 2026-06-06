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
