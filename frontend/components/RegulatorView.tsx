'use client';

import { useState } from 'react';
import { Landmark, ShieldCheck, Search, EyeOff } from 'lucide-react';
import { api } from '@/lib/api';

const FLAGS: Record<string, string> = {
  CO: '🇨🇴', HK: '🇭🇰', CN: '🇨🇳', BR: '🇧🇷', MX: '🇲🇽', US: '🇺🇸',
  AR: '🇦🇷', PE: '🇵🇪', CL: '🇨🇱', VN: '🇻🇳', SG: '🇸🇬', IN: '🇮🇳',
};

interface ObligationEntry { jurisdiction: string; requirement: string; status?: string; }
interface TrailResult { intact: boolean; decision?: string; corridor?: string[]; policyCount?: number; obligations?: ObligationEntry[]; reason?: string; }

function Spinner() {
  return <div className="inline-block w-4 h-4 border-2 border-white/80 border-t-transparent rounded-full animate-spin mr-2" />;
}

export default function RegulatorView() {
  const [txHash, setTxHash] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TrailResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleVerify() {
    if (!txHash.trim()) return;
    setLoading(true); setError(null); setResult(null);
    try {
      const data = await api.regulatorLookup(txHash.trim());
      setResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Lookup failed');
    } finally { setLoading(false); }
  }

  return (
    <div className="max-w-2xl space-y-6">
      {/* Authority header */}
      <div className="bg-surface border border-border p-5 flex items-center gap-4 shadow-xs">
        <div className="w-11 h-11 grid place-items-center bg-brand-50 border border-brand-200">
          <Landmark size={20} className="text-brand-600" />
        </div>
        <div>
          <p className="text-fg font-bold tracking-tight">HKMA Compliance Trail Verification</p>
          <p className="text-fg-tertiary text-xs">Hong Kong Monetary Authority · SFC · Vectra Flow Protocol</p>
        </div>
      </div>

      {/* Privacy notice */}
      <div className="bg-brand-50 border border-brand-200 p-4 flex items-start gap-3">
        <EyeOff size={16} className="text-brand-600 mt-0.5 shrink-0" />
        <p className="text-sm text-fg-secondary">
          <span className="text-brand-700 font-semibold">Zero-PII policy.</span> This view exposes
          compliance decisions and obligation trails only — never importer/exporter names, amounts, or addresses.
        </p>
      </div>

      {/* Input */}
      <div className="bg-surface border border-border p-5 space-y-3 shadow-xs">
        <label className="block text-sm font-semibold text-fg-secondary">Transaction hash</label>
        <div className="flex gap-2">
          <input
            type="text" value={txHash} onChange={(e) => setTxHash(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleVerify()} placeholder="0x…"
            className="flex-1 h-[42px] bg-surface border border-border-strong px-3 text-fg text-sm font-mono focus:outline-none focus:border-brand-500 focus:shadow-focus transition-all"
          />
          <button
            onClick={handleVerify} disabled={loading || !txHash.trim()}
            className="bg-brand-500 hover:bg-brand-600 disabled:opacity-45 text-white px-5 py-2.5 text-sm font-semibold flex items-center whitespace-nowrap transition-colors"
          >
            {loading ? <Spinner /> : <Search size={15} className="mr-1.5" />}
            {loading ? 'Verifying…' : 'Verify trail'}
          </button>
        </div>
        <button
          onClick={async () => {
            try {
              const res = await api.listTrades();
              const trades = res.trades ?? [];
              const last = trades[trades.length - 1];
              if (last?.txHashes?.fundTx) setTxHash(last.txHashes.fundTx);
              else if (last?.tradeId) setTxHash(last.tradeId);
            } catch {}
          }}
          className="text-xs text-brand-600 hover:text-brand-700 transition-colors font-medium"
        >
          Load latest trade hash →
        </button>
      </div>

      {error && (
        <div className="bg-error-50 border border-error-500 text-error-600 text-sm px-4 py-3">{error}</div>
      )}

      {/* Result */}
      {result && (
        <div className="space-y-4">
          {result.intact ? (
            <>
              <div className="bg-success-50 border border-success-500 p-6 text-center">
                <ShieldCheck size={32} className="mx-auto text-success-600 mb-2" />
                <p className="text-success-600 text-xl font-bold tracking-tight">COMPLIANCE TRAIL INTACT</p>
                <p className="text-success-600 text-xs mt-1.5 font-mono opacity-70">Verified by the Hong Kong CNH clearing layer</p>
              </div>

              <div className="bg-surface border border-border p-5 space-y-5 shadow-xs">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-fg-tertiary">Decision: </span>
                    <span className="text-fg font-semibold">{result.decision ?? 'CLEAR'}</span>
                  </div>
                  <div>
                    <span className="text-fg-tertiary">Policy count: </span>
                    <span className="text-fg font-semibold font-mono">{result.policyCount ?? '—'}</span>
                  </div>
                </div>

                {result.corridor && result.corridor.length > 0 && (
                  <div>
                    <p className="text-xs font-mono uppercase tracking-widest text-fg-tertiary mb-2 font-medium">Corridor</p>
                    <div className="flex items-center gap-2">
                      {result.corridor.map((code, i) => (
                        <div key={code} className="flex items-center gap-2">
                          <span className="text-base">{FLAGS[code] ?? '🌐'}</span>
                          <span className="text-sm text-fg font-mono">{code}</span>
                          {i < (result.corridor?.length ?? 0) - 1 && <span className="text-brand-500">→</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {result.obligations && result.obligations.length > 0 && (
                  <div>
                    <p className="text-xs font-mono uppercase tracking-widest text-fg-tertiary mb-2 font-medium">Obligations (no PII)</p>
                    <div className="space-y-2">
                      {result.obligations.map((ob, i) => (
                        <div key={i} className="flex items-start gap-3 bg-subtle border border-border px-3 py-2.5 text-sm">
                          <span className="text-base">{FLAGS[ob.jurisdiction] ?? '🌐'}</span>
                          <div className="flex-1">
                            <span className="text-fg-tertiary font-mono text-xs">{ob.jurisdiction}</span>
                            <p className="text-fg-secondary text-xs mt-0.5">{ob.requirement}</p>
                          </div>
                          {ob.status && (
                            <span className={`text-xs font-semibold ${
                              ob.status === 'passed' || ob.status === 'compliant' || ob.status === 'auto-filed'
                                ? 'text-success-600'
                                : ob.status === 'blocked' ? 'text-error-500' : 'text-warning-600'
                            }`}>
                              {ob.status}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="bg-error-50 border border-error-500 p-6 text-center space-y-2">
              <p className="text-error-600 text-xl font-bold tracking-tight">✗ TRAIL VERIFICATION FAILED</p>
              {result.reason && <p className="text-error-500 text-sm">{result.reason}</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
