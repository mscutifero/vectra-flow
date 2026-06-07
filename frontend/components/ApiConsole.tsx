'use client';

import { useEffect, useMemo, useState } from 'react';
import { Play, Copy, Check, KeyRound, Zap, Terminal, ShieldCheck, Boxes, Sparkles } from 'lucide-react';
import { callV1, getDemoKey, getUsage, API_BASE_URL, type V1Result } from '@/lib/api';

interface Endpoint {
  id: string; method: 'GET' | 'POST'; path: string; label: string; desc: string;
  defaultBody?: Record<string, unknown>; ai?: boolean; chain?: boolean;
}

const ENDPOINTS: Endpoint[] = [
  { id: 'sanctions', method: 'POST', path: '/v1/sanctions/screen', label: 'Sanctions screen', desc: 'Screen counterparties against the live OFAC SDN list (19,023 entries). Deterministic, sub-millisecond.', defaultBody: { names: ['Maria Restrepo', 'ACE ELECTRONIC HK CO., LIMITED'] } },
  { id: 'harmonize', method: 'POST', path: '/v1/compliance/harmonize', label: 'Compliance harmonize', desc: 'Harmonize obligations across origin → transit → destination into one passport, with a Travel Rule verdict.', ai: true, defaultBody: { originCountry: 'CO', transitHub: 'HK', destinationCountry: 'CN', amount: 4500, currency: 'USDC', goodsCategory: 'consumer electronics', importerName: 'Maria Restrepo', exporterName: 'Shenzhen Brightway Electronics Co., Ltd' } },
  { id: 'credit', method: 'POST', path: '/v1/compliance/credit-score', label: 'Credit score', desc: 'AI trade-finance underwriting: score, recommendation, and suggested APR / tenor for an importer.', ai: true, defaultBody: { importerName: 'Maria Restrepo', amount: 4500, goodsCategory: 'consumer electronics', corridor: ['CO', 'HK', 'CN'] } },
  { id: 'vault', method: 'GET', path: '/v1/vault/status', label: 'Vault status', desc: "Live liquidity, locked balance and freeze state of a corridor's isolated market vault.", chain: true },
];

const REFERENCE: Endpoint[] = [
  ...ENDPOINTS,
  { id: 'escrow-create', method: 'POST', path: '/v1/escrow/create', label: 'Create escrow', desc: 'Open and fund an on-chain escrow from the corridor vault in one call.', chain: true },
  { id: 'escrow-verify', method: 'POST', path: '/v1/escrow/verify', label: 'Verify & release', desc: 'AI oracle reads the Bill of Lading and releases escrow on a match.', ai: true, chain: true },
];

function curlSnippet(ep: Endpoint, body: string): string {
  const base = `curl ${ep.method === 'GET' ? '' : '-X POST '}${API_BASE_URL}${ep.path} \\\n  -H "x-api-key: vf_live_your_key" \\\n  -H "Content-Type: application/json"`;
  if (ep.method === 'GET') return base;
  return `${base} \\\n  -d '${body.replace(/\n\s*/g, ' ').trim()}'`;
}

function jsSnippet(ep: Endpoint, body: string): string {
  const init = ep.method === 'GET'
    ? `{\n  headers: { "x-api-key": "vf_live_your_key" }\n}`
    : `{\n  method: "POST",\n  headers: {\n    "x-api-key": "vf_live_your_key",\n    "Content-Type": "application/json"\n  },\n  body: JSON.stringify(${body.trim()})\n}`;
  return `const res = await fetch(\n  "${API_BASE_URL}${ep.path}",\n  ${init}\n);\nconst { data } = await res.json();`;
}

function pySnippet(ep: Endpoint, body: string): string {
  if (ep.method === 'GET') return `import requests\n\nr = requests.get(\n    "${API_BASE_URL}${ep.path}",\n    headers={"x-api-key": "vf_live_your_key"},\n)\nprint(r.json()["data"])`;
  return `import requests\n\nr = requests.post(\n    "${API_BASE_URL}${ep.path}",\n    headers={"x-api-key": "vf_live_your_key"},\n    json=${body.trim()},\n)\nprint(r.json()["data"])`;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1400); }} className="inline-flex items-center gap-1.5 text-xs text-fg-tertiary hover:text-fg-brand transition-colors">
      {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

function colorizeJson(json: string): string {
  return json
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?)/g, (m) => {
      let cls = 'text-brand-500';
      if (/^"/.test(m)) cls = /:$/.test(m) ? 'text-fg-tertiary' : 'text-success-600';
      else if (/true|false/.test(m)) cls = 'text-brand-400';
      else if (/null/.test(m)) cls = 'text-fg-tertiary';
      return `<span class="${cls}">${m}</span>`;
    });
}

const TIERS = [
  { name: 'Sandbox', price: '$0', rate: '10 req/min', quota: '100 calls/mo', cta: 'Current', highlight: false },
  { name: 'Starter', price: '$99', rate: '60 req/min', quota: '5k calls/mo', cta: 'Upgrade', highlight: false },
  { name: 'Growth', price: '$499', rate: '200 req/min', quota: '50k calls/mo', cta: 'Upgrade', highlight: true },
  { name: 'Enterprise', price: 'Custom', rate: '1k+ req/min', quota: 'Unmetered', cta: 'Contact', highlight: false },
];

type Lang = 'curl' | 'js' | 'python';

export default function ApiConsole() {
  const [active, setActive] = useState<Endpoint>(ENDPOINTS[0]);
  const [body, setBody] = useState<string>(JSON.stringify(ENDPOINTS[0].defaultBody ?? {}, null, 2));
  const [lang, setLang] = useState<Lang>('curl');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<V1Result | null>(null);
  const [bodyError, setBodyError] = useState<string | null>(null);
  const [demoKey, setDemoKey] = useState<string | null>(null);
  const [revealKey, setRevealKey] = useState(false);
  const [usage, setUsage] = useState<{ today: number; thisMonth: number; tier: string; rateLimitPerMinute: number; monthlyQuota: number } | null>(null);

  useEffect(() => { getDemoKey().then(setDemoKey).catch(() => setDemoKey(null)); refreshUsage(); }, []);

  function refreshUsage() {
    getUsage().then((r) => { if (r?.data) setUsage({ ...r.data.usage, tier: r.data.tier, rateLimitPerMinute: r.data.rateLimitPerMinute, monthlyQuota: r.data.monthlyQuota }); }).catch(() => {});
  }

  function selectEndpoint(ep: Endpoint) { setActive(ep); setBody(JSON.stringify(ep.defaultBody ?? {}, null, 2)); setResult(null); setBodyError(null); }

  async function run() {
    setBodyError(null);
    let parsed: Record<string, unknown> | undefined;
    if (active.method === 'POST') { try { parsed = JSON.parse(body); } catch { setBodyError('Request body is not valid JSON'); return; } }
    setRunning(true); setResult(null);
    try { const res = await callV1(active.method, active.path, parsed); setResult(res); refreshUsage(); }
    catch (e) { setResult({ ok: false, status: 0, durationMs: 0, body: { error: 'network_error', message: e instanceof Error ? e.message : 'Backend unreachable.' } }); }
    finally { setRunning(false); }
  }

  const snippet = useMemo(() => {
    if (lang === 'curl') return curlSnippet(active, body);
    if (lang === 'js') return jsSnippet(active, body);
    return pySnippet(active, body);
  }, [active, body, lang]);

  const maskedKey = demoKey ? demoKey.slice(0, 7) + '•'.repeat(18) + demoKey.slice(-4) : '…';

  return (
    <div className="space-y-12">
      {/* Hero */}
      <section>
        <div className="inline-flex items-center gap-2 text-xs font-mono px-3 py-1.5 border border-brand-200 bg-brand-50 text-brand-700 mb-5">
          <Terminal size={13} /> Developer Platform
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-fg mb-4">
          One API for <span className="text-brand-600">compliant cross-border settlement</span>
        </h1>
        <p className="text-fg-secondary text-lg max-w-2xl leading-relaxed">
          Screen sanctions, harmonize multi-jurisdiction compliance, underwrite trade credit, and
          settle into programmable on-chain escrow — from a single REST endpoint.
        </p>
        <div className="grid sm:grid-cols-3 gap-3 mt-7">
          <InfoChip label="Base URL" value={API_BASE_URL} mono />
          <InfoChip label="Auth header" value="x-api-key" mono />
          <InfoChip label="Format" value="JSON · REST" mono />
        </div>
      </section>

      {/* Playground */}
      <section className="bg-surface border border-border p-6 sm:p-7 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Zap size={16} className="text-brand-600" />
            <h2 className="font-bold text-fg tracking-tight">Live API playground</h2>
          </div>
          <span className="text-xs text-fg-tertiary font-mono">runs against the real backend</span>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {ENDPOINTS.map((ep) => (
            <button key={ep.id} onClick={() => selectEndpoint(ep)}
              className={`px-3.5 py-2 text-xs font-semibold border transition-colors flex items-center gap-1.5 ${
                active.id === ep.id ? 'bg-brand-50 border-brand-500 text-brand-700' : 'border-border text-fg-secondary hover:text-fg hover:border-border-strong'
              }`}
            >
              <span className={`font-mono ${ep.method === 'GET' ? 'text-success-600' : 'text-brand-600'}`}>{ep.method}</span>
              {ep.label}
              {ep.ai && <Sparkles size={11} className="text-brand-400" />}
            </button>
          ))}
        </div>

        <p className="text-sm text-fg-secondary mb-5 leading-relaxed">{active.desc}</p>

        <div className="grid lg:grid-cols-2 gap-5">
          {/* Request */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className={`px-2 py-1 ${active.method === 'GET' ? 'bg-success-50 text-success-600' : 'bg-brand-50 text-brand-700'}`}>{active.method}</span>
              <span className="text-fg-secondary">{active.path}</span>
            </div>

            {active.method === 'POST' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-mono uppercase tracking-wide text-fg-tertiary font-medium">Request body</label>
                  {bodyError && <span className="text-xs text-error-500">{bodyError}</span>}
                </div>
                <textarea value={body} onChange={(e) => setBody(e.target.value)} spellCheck={false} rows={10}
                  className={`w-full border bg-[var(--neutral-950)] text-[var(--neutral-300)] font-mono text-[12.5px] leading-relaxed px-4 py-3 focus:outline-none resize-y ${bodyError ? 'border-error-500' : 'border-border focus:border-brand-500'}`}
                />
              </div>
            )}

            <button onClick={run} disabled={running}
              className="w-full bg-brand-500 hover:bg-brand-600 disabled:opacity-45 text-white px-5 py-3 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              {running ? <span className="w-4 h-4 border-2 border-white/80 border-t-transparent rounded-full animate-spin" /> : <Play size={15} />}
              {running ? (active.ai ? 'Calling Claude…' : 'Running…') : 'Send request'}
            </button>

            <div className="border border-border overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-subtle">
                <div className="flex gap-1">
                  {(['curl', 'js', 'python'] as Lang[]).map((l) => (
                    <button key={l} onClick={() => setLang(l)}
                      className={`text-xs px-2.5 py-1 font-mono transition-colors ${lang === l ? 'bg-surface text-brand-700 shadow-xs' : 'text-fg-tertiary hover:text-fg-secondary'}`}
                    >
                      {l === 'js' ? 'JavaScript' : l === 'python' ? 'Python' : 'cURL'}
                    </button>
                  ))}
                </div>
                <CopyButton text={snippet} />
              </div>
              <pre className="bg-[var(--neutral-950)] text-[var(--neutral-300)] font-mono text-[12.5px] leading-relaxed px-4 py-3 overflow-x-auto whitespace-pre">{snippet}</pre>
            </div>
          </div>

          {/* Response */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-mono uppercase tracking-wide text-fg-tertiary font-medium">Response</label>
              {result && (
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className={`px-2 py-0.5 ${result.ok ? 'bg-success-50 text-success-600' : 'bg-error-50 text-error-500'}`}>{result.status || 'ERR'}</span>
                  <span className="text-fg-tertiary">{result.durationMs}ms</span>
                </div>
              )}
            </div>
            <div className="bg-[var(--neutral-950)] border border-border px-4 py-3 min-h-[280px] max-h-[420px] overflow-auto">
              {result ? (
                <pre className="whitespace-pre-wrap break-words text-[var(--neutral-300)] font-mono text-[12.5px] leading-relaxed" dangerouslySetInnerHTML={{ __html: colorizeJson(JSON.stringify(result.body, null, 2)) }} />
              ) : (
                <div className="h-full grid place-items-center text-center text-fg-tertiary text-sm py-16">
                  <div><Terminal size={26} className="mx-auto mb-3 opacity-40" />Send a request to see the response.</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* API key + usage */}
      <section className="grid lg:grid-cols-[1.1fr_1fr] gap-5">
        <div className="bg-surface border border-border p-6 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <KeyRound size={16} className="text-brand-600" />
            <h3 className="font-bold text-fg tracking-tight">Your demo key</h3>
          </div>
          <p className="text-fg-secondary text-sm mb-4">A public, rate-limited key wired into this playground. Production keys are scoped per tenant.</p>
          <div className="flex items-center gap-2 bg-[var(--neutral-950)] border border-border px-4 py-3">
            <code className="text-brand-300 text-sm font-mono flex-1 truncate">{revealKey ? demoKey ?? '…' : maskedKey}</code>
            <button onClick={() => setRevealKey((v) => !v)} className="text-xs text-fg-tertiary hover:text-fg">{revealKey ? 'Hide' : 'Reveal'}</button>
            {demoKey && <CopyButton text={demoKey} />}
          </div>
        </div>

        <div className="bg-surface border border-border p-6 shadow-xs">
          <h3 className="font-bold text-fg tracking-tight mb-4">Usage this period</h3>
          {usage ? (
            <div className="space-y-4">
              <UsageBar label="Today" value={usage.today} max={Math.max(usage.rateLimitPerMinute * 60, 50)} unit="calls" />
              <UsageBar label="This month" value={usage.thisMonth} max={usage.monthlyQuota} unit="calls" />
              <div className="flex gap-6 text-sm pt-1">
                <div><span className="text-fg-tertiary">Tier </span><span className="text-fg font-bold capitalize">{usage.tier}</span></div>
                <div><span className="text-fg-tertiary">Rate </span><span className="text-fg font-bold font-mono">{usage.rateLimitPerMinute}/min</span></div>
              </div>
            </div>
          ) : (
            <p className="text-fg-tertiary text-sm">Run a request to populate metering.</p>
          )}
        </div>
      </section>

      {/* Endpoint reference */}
      <section>
        <h2 className="text-xs font-mono uppercase tracking-widest text-fg-tertiary font-medium mb-5 flex items-center gap-2">
          <Boxes size={15} className="text-brand-600" /> Endpoint reference
        </h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {REFERENCE.map((ep) => (
            <div key={ep.id} className="bg-surface border border-border p-4 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all">
              <div className="flex items-center gap-2 mb-1.5">
                <span className={`text-[11px] font-mono px-1.5 py-0.5 ${ep.method === 'GET' ? 'bg-success-50 text-success-600' : 'bg-brand-50 text-brand-700'}`}>{ep.method}</span>
                <code className="text-sm text-fg font-mono">{ep.path}</code>
                {ep.ai && <Sparkles size={12} className="text-brand-400 ml-auto" />}
                {ep.chain && !ep.ai && <Boxes size={12} className="text-brand-600 ml-auto" />}
              </div>
              <p className="text-fg-tertiary text-xs leading-relaxed">{ep.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section>
        <h2 className="text-xs font-mono uppercase tracking-widest text-fg-tertiary font-medium mb-5 flex items-center gap-2">
          <ShieldCheck size={15} className="text-brand-600" /> Pricing
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {TIERS.map((t) => (
            <div key={t.name} className={`border p-5 hover:shadow-md hover:-translate-y-0.5 transition-all ${t.highlight ? 'border-brand-500 bg-brand-50' : 'border-border bg-surface'}`}>
              {t.highlight && <div className="text-[10px] font-mono font-medium uppercase tracking-widest text-brand-700 mb-2">Most popular</div>}
              <p className="text-fg font-bold tracking-tight">{t.name}</p>
              <p className="text-2xl font-bold text-fg font-mono mt-1 mb-3">
                {t.price}{t.price !== 'Custom' && t.price !== '$0' && <span className="text-sm text-fg-tertiary font-medium">/mo</span>}
              </p>
              <ul className="space-y-1.5 text-xs text-fg-secondary"><li>{t.rate}</li><li>{t.quota}</li></ul>
              <button className={`mt-4 w-full text-xs font-semibold py-2 transition-colors ${t.highlight ? 'bg-brand-500 text-white hover:bg-brand-600' : 'border border-border-strong text-fg-secondary hover:text-fg hover:bg-subtle'}`}>{t.cta}</button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function InfoChip({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="bg-surface border border-border px-4 py-3 shadow-xs">
      <p className="text-[10px] font-mono uppercase tracking-widest text-fg-tertiary font-medium mb-1">{label}</p>
      <p className={`text-sm text-brand-600 truncate ${mono ? 'font-mono' : ''}`}>{value}</p>
    </div>
  );
}

function UsageBar({ label, value, max, unit }: { label: string; value: number; max: number; unit: string }) {
  const pct = Math.min(100, max > 0 ? (value / max) * 100 : 0);
  return (
    <div>
      <div className="flex justify-between text-xs mb-1.5">
        <span className="text-fg-secondary">{label}</span>
        <span className="text-fg font-mono">{value.toLocaleString()} / {max.toLocaleString()} {unit}</span>
      </div>
      <div className="h-2 bg-muted overflow-hidden">
        <div className="h-full bg-brand-500 transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
