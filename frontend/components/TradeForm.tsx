'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import JourneyMap, { JourneyMapProps } from '@/components/JourneyMap';

interface TradeFormState {
  importerName: string;
  importerCountry: string;
  exporterName: string;
  exporterCountry: string;
  amountUsdc: number;
  goodsCategory: string;
  goodsDescription: string;
  mode: 'A' | 'B';
}

interface CreditResult {
  score: number;
  grade: string;
  recommendation: string;
  limit: number;
}

interface OracleResult {
  recommendation: string;
  confidence: number;
  extractedFields: Record<string, string>;
  txHash?: string;
}

const DEFAULTS: TradeFormState = {
  importerName: 'Maria Restrepo',
  importerCountry: 'CO',
  exporterName: 'Shenzhen Brightway Electronics Co., Ltd',
  exporterCountry: 'CN',
  amountUsdc: 4500,
  goodsCategory: 'consumer electronics',
  goodsDescription: '1,000 USB-C power banks',
  mode: 'B',
};

function Label({ children }: { children: React.ReactNode }) {
  return <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">{children}</label>;
}

function Input({
  value,
  onChange,
  type = 'text',
  readOnly,
  placeholder,
}: {
  value: string | number;
  onChange?: (v: string) => void;
  type?: string;
  readOnly?: boolean;
  placeholder?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      readOnly={readOnly}
      placeholder={placeholder}
      onChange={(e) => onChange?.(e.target.value)}
      className={`w-full bg-gray-800 border rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500 ${
        readOnly ? 'border-gray-700 text-gray-500 cursor-not-allowed' : 'border-gray-700'
      }`}
    />
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="bg-red-950 border border-red-700 text-red-300 text-sm px-4 py-3 rounded-lg">
      ✗ {message}
    </div>
  );
}

function Spinner() {
  return (
    <div className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
  );
}

export default function TradeForm() {
  const [form, setForm] = useState<TradeFormState>(DEFAULTS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [passport, setPassport] = useState<JourneyMapProps | null>(null);
  const [tradeId, setTradeId] = useState<string | null>(null);
  const [creditResult, setCreditResult] = useState<CreditResult | null>(null);
  const [funded, setFunded] = useState(false);
  const [fundingLoading, setFundingLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [oracleResult, setOracleResult] = useState<OracleResult | null>(null);

  function setField<K extends keyof TradeFormState>(key: K, value: TradeFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    setPassport(null);
    setCreditResult(null);
    setFunded(false);
    setOracleResult(null);

    try {
      const tradePayload = {
        importer: { name: form.importerName, country: form.importerCountry },
        exporter: { name: form.exporterName, country: form.exporterCountry },
        amount: form.amountUsdc,
        currency: 'USDC',
        goods: { category: form.goodsCategory, description: form.goodsDescription },
        transitHub: 'HK',
        mode: form.mode,
      };

      const tradeRes = await api.createTrade(tradePayload);
      const id = tradeRes.tradeId ?? tradeRes.id ?? tradeRes._id ?? 'demo-trade-1';
      setTradeId(id);

      const harmonizePayload = {
        tradeId: id,
        importerCountry: form.importerCountry,
        exporterCountry: form.exporterCountry,
        transitHub: 'HK',
        amount: form.amountUsdc,
        goodsCategory: form.goodsCategory,
      };

      const passportRes = await api.harmonize(harmonizePayload);

      const journeyProps: JourneyMapProps = {
        corridor: passportRes.corridor ?? [form.importerCountry, 'HK', form.exporterCountry],
        obligations: passportRes.obligations ?? [],
        policyCount: passportRes.policyCount ?? passportRes.obligations?.length ?? 0,
        overallStatus: passportRes.overallStatus ?? passportRes.status ?? 'CLEAR',
        decisionReasons: passportRes.decisionReasons ?? passportRes.reasons ?? [],
        riskScore: passportRes.riskScore ?? 25,
      };
      setPassport(journeyProps);

      if (form.mode === 'B') {
        const creditRes = await api.creditScore({
          tradeId: id,
          importerName: form.importerName,
          importerCountry: form.importerCountry,
          amount: form.amountUsdc,
        });
        setCreditResult(creditRes);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleFund() {
    if (!tradeId) return;
    setFundingLoading(true);
    setError(null);
    try {
      await api.fundTrade(tradeId);
      setFunded(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Funding failed');
    } finally {
      setFundingLoading(false);
    }
  }

  async function handleVerify() {
    if (!file || !tradeId) return;
    setVerifyLoading(true);
    setError(null);
    try {
      const base64 = await fileToBase64(file);
      const res = await api.verifyOracle({
        tradeId,
        document: base64,
        filename: file.name,
        mimeType: file.type,
      });
      setOracleResult(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setVerifyLoading(false);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Mode toggle */}
      <div className="flex gap-3">
        {(['A', 'B'] as const).map((m) => (
          <button
            key={m}
            onClick={() => setField('mode', m)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors border ${
              form.mode === m
                ? 'bg-blue-600 border-blue-500 text-white'
                : 'bg-gray-800 border-gray-700 text-gray-400 hover:text-white'
            }`}
          >
            {m === 'A' ? 'A — Direct Pay' : 'B — Finance & Protect'}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Importer Name</Label>
            <Input value={form.importerName} onChange={(v) => setField('importerName', v)} />
          </div>
          <div>
            <Label>Importer Country</Label>
            <Input value={form.importerCountry} onChange={(v) => setField('importerCountry', v)} />
          </div>
          <div>
            <Label>Exporter Name</Label>
            <Input value={form.exporterName} onChange={(v) => setField('exporterName', v)} />
          </div>
          <div>
            <Label>Exporter Country</Label>
            <Input value={form.exporterCountry} onChange={(v) => setField('exporterCountry', v)} />
          </div>
          <div>
            <Label>Amount (USDC)</Label>
            <Input
              type="number"
              value={form.amountUsdc}
              onChange={(v) => setField('amountUsdc', Number(v))}
            />
          </div>
          <div>
            <Label>Transit Hub</Label>
            <Input value="via Hong Kong CNH Vault" readOnly />
          </div>
          <div>
            <Label>Goods Category</Label>
            <Input value={form.goodsCategory} onChange={(v) => setField('goodsCategory', v)} />
          </div>
          <div>
            <Label>Goods Description</Label>
            <Input value={form.goodsDescription} onChange={(v) => setField('goodsDescription', v)} />
          </div>
        </div>

        {error && <ErrorBanner message={error} />}

        <button
          type="submit"
          disabled={loading}
          className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-6 py-3 rounded-lg font-semibold transition-colors flex items-center"
        >
          {loading && <Spinner />}
          {loading ? 'Running AI Compliance…' : 'Submit Trade for AI Harmonization'}
        </button>
      </form>

      {/* Journey Map result */}
      {passport && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-white">Compliance Passport</h2>
          <JourneyMap {...passport} />
        </div>
      )}

      {/* Credit assessment (Mode B) */}
      {creditResult && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-2">
          <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
            Credit Assessment
          </h2>
          <div className="flex gap-6 text-sm">
            <div>
              <span className="text-gray-500">Score </span>
              <span className="text-white font-bold">{creditResult.score}</span>
            </div>
            <div>
              <span className="text-gray-500">Grade </span>
              <span className="text-blue-400 font-bold">{creditResult.grade}</span>
            </div>
            <div>
              <span className="text-gray-500">Limit </span>
              <span className="text-green-400 font-bold">${creditResult.limit?.toLocaleString()}</span>
            </div>
          </div>
          <p className="text-gray-400 text-sm">{creditResult.recommendation}</p>
        </div>
      )}

      {/* Fund Trade button (after compliance passport) */}
      {passport && !funded && (
        <button
          onClick={handleFund}
          disabled={fundingLoading}
          className="bg-green-700 hover:bg-green-600 disabled:opacity-50 text-white px-6 py-3 rounded-lg font-semibold transition-colors flex items-center"
        >
          {fundingLoading && <Spinner />}
          {fundingLoading ? 'Funding…' : `Fund Trade — $${form.amountUsdc.toLocaleString()} USDC into HK Vault`}
        </button>
      )}

      {/* Funded confirmation */}
      {funded && (
        <div className="bg-green-950 border border-green-700 rounded-xl p-4">
          <p className="text-green-300 font-semibold">
            ✓ ${form.amountUsdc.toLocaleString()} USDC locked in HK CNH Vault
          </p>
          <p className="text-green-600 text-xs mt-1">
            Escrow active — awaiting Bill of Lading verification
          </p>
        </div>
      )}

      {/* Upload Bill of Lading */}
      {funded && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
            Upload Bill of Lading
          </h2>
          <div>
            <Label>Document (PNG, JPG, or PDF)</Label>
            <input
              type="file"
              accept="image/png,image/jpeg,application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:bg-gray-700 file:text-white hover:file:bg-gray-600 cursor-pointer"
            />
          </div>
          <button
            onClick={handleVerify}
            disabled={!file || verifyLoading}
            className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-5 py-2 rounded-lg font-semibold text-sm transition-colors flex items-center"
          >
            {verifyLoading && <Spinner />}
            {verifyLoading ? 'Verifying…' : 'Verify & Release'}
          </button>

          {oracleResult && <OracleResultCard result={oracleResult} />}
        </div>
      )}
    </div>
  );
}

function OracleResultCard({ result }: { result: OracleResult }) {
  const released = result.recommendation === 'RELEASED' || result.recommendation === 'APPROVE';
  const mockTxHash =
    result.txHash ?? '0x7f3a1b2c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f90a1b2c3d4e5f6a7b8c9d0e1f2';

  return (
    <div
      className={`border rounded-xl p-4 space-y-3 ${
        released
          ? 'bg-green-950 border-green-700'
          : 'bg-amber-950 border-amber-700'
      }`}
    >
      {released ? (
        <div>
          <p className="text-green-300 font-bold text-lg">✓ Escrow Released On-Chain</p>
          <p className="text-green-600 text-xs font-mono mt-1 break-all">tx: {mockTxHash}</p>
        </div>
      ) : (
        <p className="text-amber-300 font-bold">⚠ Manual Review Required</p>
      )}

      <div className="text-xs space-y-1">
        <div className="flex gap-2">
          <span className="text-gray-500">Recommendation:</span>
          <span className={released ? 'text-green-400' : 'text-amber-400'}>
            {result.recommendation}
          </span>
        </div>
        <div className="flex gap-2">
          <span className="text-gray-500">Confidence:</span>
          <span className="text-white">{Math.round((result.confidence ?? 0) * 100)}%</span>
        </div>
      </div>

      {result.extractedFields && Object.keys(result.extractedFields).length > 0 && (
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Extracted Fields</p>
          <div className="grid grid-cols-2 gap-1">
            {Object.entries(result.extractedFields).map(([k, v]) => (
              <div key={k} className="text-xs">
                <span className="text-gray-600">{k}: </span>
                <span className="text-gray-300">{v}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1] ?? result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
