'use client';

import { useState } from 'react';
import { api } from '@/lib/api';


const FLAGS: Record<string, string> = {
  CO: '🇨🇴', HK: '🇭🇰', CN: '🇨🇳', BR: '🇧🇷', MX: '🇲🇽', US: '🇺🇸',
};

interface ObligationEntry {
  jurisdiction: string;
  requirement: string;
  status?: string;
}

interface TrailResult {
  intact: boolean;
  decision?: string;
  corridor?: string[];
  policyCount?: number;
  obligations?: ObligationEntry[];
  reason?: string;
}

function Spinner() {
  return (
    <div className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
  );
}

export default function RegulatorView() {
  const [txHash, setTxHash] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TrailResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleVerify() {
    if (!txHash.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await api.regulatorLookup(txHash.trim());
      setResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Lookup failed');
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') handleVerify();
  }

  return (
    <div className="max-w-2xl space-y-6">
      {/* Privacy notice */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
        <p className="text-sm text-gray-400">
          <span className="text-blue-400 font-semibold">Zero PII policy:</span>{' '}
          This view exposes compliance decisions and obligation trails only.
          No importer/exporter names, amounts, or addresses are returned.
        </p>
      </div>

      {/* HKMA badge */}
      <div className="flex items-center gap-3">
        <div className="text-2xl">🏦</div>
        <div>
          <p className="text-white font-semibold">HKMA Compliance Trail Verification</p>
          <p className="text-gray-500 text-xs">Hong Kong Monetary Authority · SFC · Corridor Protocol</p>
        </div>
      </div>

      {/* Input */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider">
          Transaction Hash
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={txHash}
            onChange={(e) => setTxHash(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="0x..."
            className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white text-sm font-mono focus:outline-none focus:border-blue-500"
          />
          <button
            onClick={handleVerify}
            disabled={loading || !txHash.trim()}
            className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-5 py-2.5 rounded-lg font-semibold text-sm transition-colors flex items-center whitespace-nowrap"
          >
            {loading && <Spinner />}
            {loading ? 'Verifying…' : 'Verify Trail'}
          </button>
        </div>
        <button
          onClick={async () => {
            try {
              const res = await api.listTrades?.() ?? await fetch((process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001') + '/api/trades').then(r => r.json());
              const trades = res.trades ?? [];
              const last = trades[trades.length - 1];
              if (last?.txHashes?.fundTx) setTxHash(last.txHashes.fundTx);
              else if (last?.tradeId) setTxHash(last.tradeId);
            } catch {}
          }}
          className="text-xs text-blue-500 hover:text-blue-400 transition-colors"
        >
          Load latest trade hash
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-950 border border-red-700 text-red-300 text-sm px-4 py-3 rounded-lg">
          ✗ {error}
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="space-y-4">
          {result.intact ? (
            <>
              {/* Success banner */}
              <div className="bg-green-950 border-2 border-green-600 rounded-xl p-5 text-center">
                <p className="text-green-300 text-2xl font-bold">✓ COMPLIANCE TRAIL INTACT</p>
                <p className="text-green-600 text-xs mt-2 font-mono">
                  Verified by Hong Kong CNH Clearing Layer
                </p>
              </div>

              {/* Trail details */}
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Decision: </span>
                    <span className="text-white font-semibold">{result.decision ?? 'CLEAR'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Policy Count: </span>
                    <span className="text-white font-semibold">{result.policyCount ?? '—'}</span>
                  </div>
                </div>

                {result.corridor && result.corridor.length > 0 && (
                  <div>
                    <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Corridor</p>
                    <div className="flex items-center gap-2">
                      {result.corridor.map((code, i) => (
                        <div key={code} className="flex items-center gap-2">
                          <span className="text-base">{FLAGS[code] ?? '🌐'}</span>
                          <span className="text-sm text-gray-300 font-mono">{code}</span>
                          {i < (result.corridor?.length ?? 0) - 1 && (
                            <span className="text-gray-600">→</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {result.obligations && result.obligations.length > 0 && (
                  <div>
                    <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">
                      Obligations (no PII)
                    </p>
                    <div className="space-y-2">
                      {result.obligations.map((ob, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-3 bg-gray-800 rounded-lg px-3 py-2 text-sm"
                        >
                          <span className="text-base">{FLAGS[ob.jurisdiction] ?? '🌐'}</span>
                          <div>
                            <span className="text-gray-400 font-mono text-xs">{ob.jurisdiction}</span>
                            <p className="text-gray-300 text-xs mt-0.5">{ob.requirement}</p>
                          </div>
                          {ob.status && (
                            <span
                              className={`ml-auto text-xs font-semibold ${
                                ob.status === 'passed' || ob.status === 'compliant'
                                  ? 'text-green-400'
                                  : ob.status === 'blocked'
                                  ? 'text-red-400'
                                  : 'text-amber-400'
                              }`}
                            >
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
            <div className="bg-red-950 border-2 border-red-600 rounded-xl p-5 text-center space-y-2">
              <p className="text-red-300 text-2xl font-bold">✗ TRAIL VERIFICATION FAILED</p>
              {result.reason && (
                <p className="text-red-500 text-sm">{result.reason}</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
