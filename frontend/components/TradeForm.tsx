'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import JourneyMap, { JourneyMapProps } from '@/components/JourneyMap';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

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

type FieldErrors = Partial<Record<keyof TradeFormState, string>>;

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const LATAM_COUNTRIES = [
  { code: 'AR', name: 'Argentina' },
  { code: 'BO', name: 'Bolivia' },
  { code: 'BR', name: 'Brazil' },
  { code: 'CL', name: 'Chile' },
  { code: 'CO', name: 'Colombia' },
  { code: 'CR', name: 'Costa Rica' },
  { code: 'CU', name: 'Cuba' },
  { code: 'DO', name: 'Dominican Republic' },
  { code: 'EC', name: 'Ecuador' },
  { code: 'SV', name: 'El Salvador' },
  { code: 'GT', name: 'Guatemala' },
  { code: 'HN', name: 'Honduras' },
  { code: 'MX', name: 'Mexico' },
  { code: 'NI', name: 'Nicaragua' },
  { code: 'PA', name: 'Panama' },
  { code: 'PY', name: 'Paraguay' },
  { code: 'PE', name: 'Peru' },
  { code: 'PR', name: 'Puerto Rico' },
  { code: 'UY', name: 'Uruguay' },
  { code: 'VE', name: 'Venezuela' },
];

const EXPORTER_COUNTRIES = [
  { code: 'CN', name: 'China' },
  { code: 'HK', name: 'Hong Kong' },
  { code: 'TW', name: 'Taiwan' },
  { code: 'JP', name: 'Japan' },
  { code: 'KR', name: 'South Korea' },
  { code: 'VN', name: 'Vietnam' },
  { code: 'TH', name: 'Thailand' },
  { code: 'MY', name: 'Malaysia' },
  { code: 'SG', name: 'Singapore' },
  { code: 'IN', name: 'India' },
  { code: 'ID', name: 'Indonesia' },
  { code: 'PH', name: 'Philippines' },
];

const GOODS_CATEGORIES = [
  { code: 'consumer electronics', name: 'Consumer Electronics' },
  { code: 'textiles', name: 'Textiles & Apparel' },
  { code: 'machinery', name: 'Machinery & Equipment' },
  { code: 'automotive parts', name: 'Automotive Parts' },
  { code: 'chemicals', name: 'Chemicals' },
  { code: 'food & agriculture', name: 'Food & Agriculture' },
  { code: 'medical devices', name: 'Medical Devices' },
  { code: 'raw materials', name: 'Raw Materials' },
  { code: 'solar & energy', name: 'Solar & Energy' },
  { code: 'pharmaceuticals', name: 'Pharmaceuticals' },
];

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

const STEPS = [
  { num: 1, label: 'Trade Details' },
  { num: 2, label: 'AI Compliance' },
  { num: 3, label: 'Fund Escrow' },
  { num: 4, label: 'Verify & Release' },
];

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function Label({ children, error }: { children: React.ReactNode; error?: string }) {
  return (
    <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${error ? 'text-red-400' : 'text-gray-500'}`}>
      {children}
    </label>
  );
}

function Input({
  value,
  onChange,
  type = 'text',
  readOnly,
  placeholder,
  error,
}: {
  value: string | number;
  onChange?: (v: string) => void;
  type?: string;
  readOnly?: boolean;
  placeholder?: string;
  error?: string;
}) {
  return (
    <div>
      <input
        type={type}
        value={value}
        readOnly={readOnly}
        placeholder={placeholder}
        onChange={(e) => onChange?.(e.target.value)}
        className={`w-full bg-navy-800/80 border rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none transition-all duration-200 ${
          error
            ? 'border-red-500 focus:border-red-400 shadow-[0_0_8px_rgba(239,68,68,0.15)]'
            : readOnly
            ? 'border-teal-800/30 text-gray-500 cursor-not-allowed'
            : 'border-teal-800/50 focus:border-cyan-400/60 focus:shadow-[0_0_12px_rgba(0,255,255,0.08)]'
        }`}
      />
      {error && <p className="text-red-400 text-xs mt-1.5 font-medium">{error}</p>}
    </div>
  );
}

function Select({
  value,
  onChange,
  options,
  placeholder,
  error,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { code: string; name: string }[];
  placeholder?: string;
  error?: string;
}) {
  return (
    <div>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full bg-navy-800/80 border rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none appearance-none transition-all duration-200 ${
          error
            ? 'border-red-500 focus:border-red-400 shadow-[0_0_8px_rgba(239,68,68,0.15)]'
            : 'border-teal-800/50 focus:border-cyan-400/60 focus:shadow-[0_0_12px_rgba(0,255,255,0.08)]'
        }`}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.code} value={o.code}>
            {o.name} ({o.code})
          </option>
        ))}
      </select>
      {error && <p className="text-red-400 text-xs mt-1.5 font-medium">{error}</p>}
    </div>
  );
}

function Spinner() {
  return (
    <div className="inline-block w-4 h-4 border-2 border-white/80 border-t-transparent rounded-full animate-spin mr-2" />
  );
}

function StepIndicator({ current }: { current: number }) {
  return (
    <div className="flex items-center gap-2 mb-8">
      {STEPS.map((step, i) => (
        <div key={step.num} className="flex items-center">
          <div className="flex items-center gap-2">
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                step.num < current
                  ? 'bg-mint-400/20 text-mint-400 border border-mint-400/50 shadow-glow-green'
                  : step.num === current
                  ? 'bg-cyan-400/15 text-cyan-400 border border-cyan-400/50 shadow-glow-cyan'
                  : 'bg-navy-800 text-gray-600 border border-teal-800/40'
              }`}
            >
              {step.num < current ? '✓' : step.num}
            </div>
            <span
              className={`text-xs font-semibold hidden sm:block transition-colors ${
                step.num === current ? 'text-cyan-400' : step.num < current ? 'text-mint-400' : 'text-gray-600'
              }`}
            >
              {step.label}
            </span>
          </div>
          {i < STEPS.length - 1 && (
            <div className={`w-10 h-px mx-3 transition-colors ${step.num < current ? 'bg-mint-400/40' : 'bg-teal-800/40'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function TradeForm() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<TradeFormState>(DEFAULTS);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [passport, setPassport] = useState<JourneyMapProps | null>(null);
  const [tradeId, setTradeId] = useState<string | null>(null);
  const [creditResult, setCreditResult] = useState<CreditResult | null>(null);
  const [fundTxHash, setFundTxHash] = useState<string | null>(null);
  const [fundingLoading, setFundingLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [oracleResult, setOracleResult] = useState<OracleResult | null>(null);
  const [overrideLoading, setOverrideLoading] = useState(false);

  function setField<K extends keyof TradeFormState>(key: K, value: TradeFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => { const next = { ...prev }; delete next[key]; return next; });
    }
  }

  function validateStep1(): boolean {
    const errors: FieldErrors = {};
    if (!form.importerName.trim()) errors.importerName = 'Importer name is required';
    if (!form.importerCountry) errors.importerCountry = 'Select a country';
    if (!form.exporterName.trim()) errors.exporterName = 'Exporter name is required';
    if (!form.exporterCountry) errors.exporterCountry = 'Select a country';
    if (!form.amountUsdc || form.amountUsdc <= 0) errors.amountUsdc = 'Amount must be greater than 0';
    if (form.amountUsdc > 1_000_000) errors.amountUsdc = 'Maximum amount is $1,000,000';
    if (!form.goodsCategory) errors.goodsCategory = 'Select a goods category';
    if (!form.goodsDescription.trim()) errors.goodsDescription = 'Describe the goods';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmitTrade() {
    if (!validateStep1()) return;
    setError(null);
    setLoading(true);
    try {
      const tradePayload = {
        importer: form.importerName,
        exporter: form.exporterName,
        amount: form.amountUsdc,
        corridor: [form.importerCountry, 'HK', form.exporterCountry],
        goodsCategory: form.goodsCategory,
        mode: form.mode,
      };
      const tradeRes = await api.createTrade(tradePayload);
      const id = tradeRes.data?.tradeId ?? tradeRes.tradeId ?? tradeRes.id;
      if (!id) throw new Error('Failed to get trade ID from server');
      setTradeId(id);

      const harmonizeRes = await api.harmonize({
        tradeId: id,
        originCountry: form.importerCountry,
        transitHub: 'HK',
        destinationCountry: form.exporterCountry,
        amount: form.amountUsdc,
        currency: 'USDC',
        goodsCategory: form.goodsCategory,
        importerName: form.importerName,
        exporterName: form.exporterName,
      });
      const passportRes = harmonizeRes.passport ?? harmonizeRes;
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
        const creditRaw = await api.creditScore({
          tradeId: id,
          importerName: form.importerName,
          amount: form.amountUsdc,
          goodsCategory: form.goodsCategory,
          corridor: [form.importerCountry, 'HK', form.exporterCountry],
        });
        const assessment = creditRaw.assessment ?? creditRaw;
        setCreditResult({
          score: assessment.score ?? 0,
          grade: assessment.recommendation ?? 'N/A',
          recommendation: assessment.rationale ?? '',
          limit: form.amountUsdc,
        });
      }
      setStep(2);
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
      const res = await api.fundTrade(tradeId);
      const txHash = res.data?.txHashes?.fundTx ?? res.txHash;
      setFundTxHash(txHash);
      setStep(4);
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
        escrowId: tradeId,
        documentBase64: base64,
        documentMediaType: file.type,
        tradeContext: {
          importer: form.importerName,
          exporter: form.exporterName,
          amount: form.amountUsdc,
          goods: form.goodsDescription,
          corridor: [form.importerCountry, 'HK', form.exporterCountry],
        },
      });
      setOracleResult({
        recommendation: res.escrowState === 'RELEASED' ? 'RELEASED' : res.verification?.recommendation ?? 'HOLD',
        confidence: res.verification?.confidence ?? 0,
        extractedFields: res.verification?.extractedFields ?? {},
        txHash: res.releaseTx,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setVerifyLoading(false);
    }
  }

  return (
    <div className="max-w-3xl">
      <StepIndicator current={step} />

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-300 text-sm px-5 py-3.5 rounded-xl mb-6">
          {error}
        </div>
      )}

      {/* STEP 1 */}
      {step === 1 && (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-extrabold text-white tracking-tight mb-1">Trade Details</h2>
            <p className="text-gray-500 text-sm">Enter counterparties, amount, and goods information.</p>
          </div>

          <div className="flex gap-3">
            {(['A', 'B'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setField('mode', m)}
                className={`px-5 py-2.5 rounded-full text-sm font-bold transition-all duration-200 border ${
                  form.mode === m
                    ? 'bg-cyan-400/15 border-cyan-400/50 text-cyan-400 shadow-glow-cyan'
                    : 'bg-navy-800 border-teal-800/40 text-gray-500 hover:text-white hover:border-teal-700'
                }`}
              >
                {m === 'A' ? 'A — Direct Pay' : 'B — Finance & Protect'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-5">
            <div>
              <Label error={fieldErrors.importerName}>Importer Name</Label>
              <Input value={form.importerName} onChange={(v) => setField('importerName', v)} error={fieldErrors.importerName} placeholder="Full legal name" />
            </div>
            <div>
              <Label error={fieldErrors.importerCountry}>Importer Country</Label>
              <Select value={form.importerCountry} onChange={(v) => setField('importerCountry', v)} options={LATAM_COUNTRIES} placeholder="Select country..." error={fieldErrors.importerCountry} />
            </div>
            <div>
              <Label error={fieldErrors.exporterName}>Exporter Name</Label>
              <Input value={form.exporterName} onChange={(v) => setField('exporterName', v)} error={fieldErrors.exporterName} placeholder="Full legal name" />
            </div>
            <div>
              <Label error={fieldErrors.exporterCountry}>Exporter Country</Label>
              <Select value={form.exporterCountry} onChange={(v) => setField('exporterCountry', v)} options={EXPORTER_COUNTRIES} placeholder="Select country..." error={fieldErrors.exporterCountry} />
            </div>
            <div>
              <Label error={fieldErrors.amountUsdc}>Amount (USDC)</Label>
              <Input type="number" value={form.amountUsdc} onChange={(v) => setField('amountUsdc', Number(v))} error={fieldErrors.amountUsdc} />
            </div>
            <div>
              <Label>Transit Hub</Label>
              <Input value="Hong Kong (HK)" readOnly />
            </div>
            <div>
              <Label error={fieldErrors.goodsCategory}>Goods Category</Label>
              <Select value={form.goodsCategory} onChange={(v) => setField('goodsCategory', v)} options={GOODS_CATEGORIES} placeholder="Select category..." error={fieldErrors.goodsCategory} />
            </div>
            <div>
              <Label error={fieldErrors.goodsDescription}>Goods Description</Label>
              <Input value={form.goodsDescription} onChange={(v) => setField('goodsDescription', v)} error={fieldErrors.goodsDescription} placeholder="e.g. 1,000 USB-C power banks" />
            </div>
          </div>

          <button
            onClick={handleSubmitTrade}
            disabled={loading}
            className="w-full bg-cyan-400 hover:bg-cyan-500 disabled:opacity-50 text-navy-900 px-6 py-3.5 rounded-full font-bold text-sm transition-all duration-200 hover:-translate-y-0.5 shadow-glow-cyan flex items-center justify-center"
          >
            {loading && <Spinner />}
            {loading ? 'Running AI Compliance...' : 'Continue — Run Compliance Check'}
          </button>
        </div>
      )}

      {/* STEP 2 */}
      {step === 2 && passport && (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-extrabold text-white tracking-tight mb-1">Compliance Passport</h2>
            <p className="text-gray-500 text-sm">
              AI analyzed regulations across {passport.corridor.join(' → ')}
            </p>
          </div>

          <JourneyMap {...passport} />

          {creditResult && (
            <div className="glass border border-teal-800/40 rounded-2xl p-5 space-y-3">
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                Credit Assessment
              </h3>
              <div className="flex gap-6 text-sm">
                <div>
                  <span className="text-gray-500">Score </span>
                  <span className={`font-extrabold ${creditResult.score >= 60 ? 'text-mint-400' : 'text-red-400'}`}>
                    {creditResult.score}/100
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Decision </span>
                  <span className={`font-extrabold ${creditResult.grade === 'APPROVE' ? 'text-mint-400' : creditResult.grade === 'REJECT' ? 'text-red-400' : 'text-amber-400'}`}>
                    {creditResult.grade}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Amount </span>
                  <span className="text-white font-extrabold">${creditResult.limit?.toLocaleString()}</span>
                </div>
              </div>
              <p className="text-gray-400 text-sm">{creditResult.recommendation}</p>
            </div>
          )}

          {passport.overallStatus === 'BLOCKED' ? (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-5">
              <p className="text-red-300 font-bold">Trade blocked by compliance check</p>
              <p className="text-red-500/70 text-xs mt-1">Cannot proceed due to sanctions or regulatory restrictions.</p>
            </div>
          ) : (
            <div className="flex gap-3">
              <button
                onClick={() => setStep(1)}
                className="px-6 py-3 rounded-full font-semibold text-sm text-gray-400 hover:text-white border border-teal-800/50 hover:border-cyan-400/30 transition-all duration-200"
              >
                Back
              </button>
              <button
                onClick={() => setStep(3)}
                className="flex-1 bg-cyan-400 hover:bg-cyan-500 text-navy-900 px-6 py-3 rounded-full font-bold text-sm transition-all duration-200 hover:-translate-y-0.5 shadow-glow-cyan"
              >
                Continue — Fund Escrow
              </button>
            </div>
          )}
        </div>
      )}

      {/* STEP 3 */}
      {step === 3 && (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-extrabold text-white tracking-tight mb-1">Fund Escrow</h2>
            <p className="text-gray-500 text-sm">Lock USDC in on-chain escrow until shipment is verified.</p>
          </div>

          <div className="glass border border-teal-800/40 rounded-2xl p-6 space-y-5">
            <div className="grid grid-cols-2 gap-5 text-sm">
              <div>
                <p className="text-gray-500 text-xs uppercase font-bold mb-1">Amount</p>
                <p className="text-white font-extrabold text-xl tracking-tight">${form.amountUsdc.toLocaleString()} <span className="text-cyan-400 text-sm">USDC</span></p>
              </div>
              <div>
                <p className="text-gray-500 text-xs uppercase font-bold mb-1">Vault</p>
                <p className="text-white font-semibold">HK CNH Corridor</p>
              </div>
              <div>
                <p className="text-gray-500 text-xs uppercase font-bold mb-1">Exporter</p>
                <p className="text-gray-300 text-sm">{form.exporterName}</p>
              </div>
              <div>
                <p className="text-gray-500 text-xs uppercase font-bold mb-1">Network</p>
                <p className="text-gray-300 text-sm">Base Sepolia</p>
              </div>
            </div>
            <div className="border-t border-teal-800/30 pt-4">
              <p className="text-xs text-gray-500">
                Funds transfer from vault to escrow contract. Exporter receives funds only after AI oracle verifies shipment documents.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setStep(2)}
              className="px-6 py-3 rounded-full font-semibold text-sm text-gray-400 hover:text-white border border-teal-800/50 hover:border-cyan-400/30 transition-all duration-200"
            >
              Back
            </button>
            <button
              onClick={handleFund}
              disabled={fundingLoading}
              className="flex-1 bg-mint-400 hover:bg-mint-500 disabled:opacity-50 text-navy-900 px-6 py-3.5 rounded-full font-bold text-sm transition-all duration-200 hover:-translate-y-0.5 shadow-glow-green flex items-center justify-center"
            >
              {fundingLoading && <Spinner />}
              {fundingLoading ? 'Funding on-chain...' : `Confirm — Lock $${form.amountUsdc.toLocaleString()} USDC`}
            </button>
          </div>
        </div>
      )}

      {/* STEP 4 */}
      {step === 4 && (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-extrabold text-white tracking-tight mb-1">Verify & Release</h2>
            <p className="text-gray-500 text-sm">Upload Bill of Lading. AI oracle verifies and releases funds.</p>
          </div>

          {fundTxHash && (
            <div className="bg-mint-400/10 border border-mint-400/30 rounded-xl p-4 shadow-glow-green">
              <p className="text-mint-400 font-bold text-sm">Escrow funded on-chain</p>
              <a
                href={`https://sepolia.basescan.org/tx/${fundTxHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-mint-500 hover:text-mint-400 text-xs font-mono mt-1 break-all underline block"
              >
                tx: {fundTxHash}
              </a>
            </div>
          )}

          <div className="glass border border-teal-800/40 rounded-2xl p-6 space-y-4">
            <div>
              <Label>Bill of Lading (PNG, JPG, or PDF)</Label>
              <input
                type="file"
                accept="image/png,image/jpeg,application/pdf"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="block w-full text-sm text-gray-400 file:mr-4 file:py-2.5 file:px-5 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-teal-800 file:text-white hover:file:bg-teal-700 cursor-pointer transition-colors"
              />
            </div>
            <button
              onClick={handleVerify}
              disabled={!file || verifyLoading}
              className="w-full bg-cyan-400 hover:bg-cyan-500 disabled:opacity-50 text-navy-900 px-5 py-3.5 rounded-full font-bold text-sm transition-all duration-200 hover:-translate-y-0.5 shadow-glow-cyan flex items-center justify-center"
            >
              {verifyLoading && <Spinner />}
              {verifyLoading ? 'AI Oracle verifying...' : 'Verify Document & Release Funds'}
            </button>
          </div>

          {oracleResult && <OracleResultCard result={oracleResult} />}

          {oracleResult && oracleResult.recommendation !== 'RELEASED' && oracleResult.recommendation !== 'APPROVE' && (
            <button
              onClick={async () => {
                if (!tradeId) return;
                setOverrideLoading(true);
                setError(null);
                try {
                  const res = await api.manualRelease(tradeId);
                  setOracleResult({
                    recommendation: 'RELEASED',
                    confidence: 1,
                    extractedFields: oracleResult.extractedFields,
                    txHash: res.releaseTx,
                  });
                } catch (err: unknown) {
                  setError(err instanceof Error ? err.message : 'Manual release failed');
                } finally {
                  setOverrideLoading(false);
                }
              }}
              disabled={overrideLoading}
              className="w-full border border-amber-500/40 hover:border-amber-400/60 bg-amber-500/10 text-amber-300 px-5 py-3.5 rounded-full font-bold text-sm transition-all duration-200 flex items-center justify-center"
            >
              {overrideLoading && <Spinner />}
              {overrideLoading ? 'Releasing...' : 'Override — Release Manually'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function OracleResultCard({ result }: { result: OracleResult }) {
  const released = result.recommendation === 'RELEASED' || result.recommendation === 'APPROVE';

  return (
    <div className={`border rounded-2xl p-5 space-y-3 ${
      released ? 'bg-mint-400/10 border-mint-400/30 shadow-glow-green' : 'bg-amber-500/10 border-amber-500/30'
    }`}>
      {released ? (
        <div>
          <p className="text-mint-400 font-extrabold text-lg">Escrow Released On-Chain</p>
          {result.txHash && (
            <a
              href={`https://sepolia.basescan.org/tx/${result.txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-mint-500 hover:text-mint-400 text-xs font-mono mt-1 break-all underline block"
            >
              tx: {result.txHash}
            </a>
          )}
        </div>
      ) : (
        <p className="text-amber-300 font-bold">Manual Review Required</p>
      )}

      <div className="text-xs space-y-1">
        <div className="flex gap-2">
          <span className="text-gray-500">Recommendation:</span>
          <span className={released ? 'text-mint-400 font-semibold' : 'text-amber-400 font-semibold'}>
            {result.recommendation}
          </span>
        </div>
        <div className="flex gap-2">
          <span className="text-gray-500">Confidence:</span>
          <span className="text-white font-semibold">{Math.round((result.confidence ?? 0) * 100)}%</span>
        </div>
      </div>

      {result.extractedFields && Object.keys(result.extractedFields).length > 0 && (
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wider font-bold mb-1">Extracted Fields</p>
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
