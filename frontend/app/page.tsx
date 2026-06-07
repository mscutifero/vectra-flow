'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ShieldCheck,
  Boxes,
  ScanLine,
  Cpu,
  Globe2,
  Lock,
  Plug,
  Check,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';

interface Stats {
  totalTrades: number;
  fundedTrades: number;
  vaultLiquidity: string;
  corridors: number;
}

const STEPS = [
  { icon: Plug, num: '01', title: 'Submit trade', desc: 'Your app posts counterparties, amount and goods to one endpoint.' },
  { icon: ScanLine, num: '02', title: 'AI compliance', desc: 'Claude harmonizes origin, transit and destination rules + OFAC screening.' },
  { icon: Lock, num: '03', title: 'Vault escrow', desc: 'USDC locks in an isolated corridor vault. Buyer protected, seller guaranteed.' },
  { icon: Cpu, num: '04', title: 'Oracle release', desc: 'AI verifies the Bill of Lading; the contract releases funds automatically.' },
];

const FEATURES = [
  { icon: Plug, title: 'Embed in your app', desc: 'A single REST API. Your fintech keeps the customer relationship; we move the money.' },
  { icon: ShieldCheck, title: 'AI compliance engine', desc: 'Multi-jurisdiction harmonization, Travel Rule logic, and live OFAC SDN screening.' },
  { icon: Lock, title: 'Programmable escrow', desc: 'Funds release only when an AI oracle verifies shipment — no chargebacks, no trust gap.' },
  { icon: Boxes, title: 'Isolated market vaults', desc: 'Each corridor is ring-fenced. Freeze one without touching the rest of the network.' },
];

const COMPARISON = [
  { label: 'Settlement time', swift: '3–5 days', vectra: 'Under 60 seconds' },
  { label: 'Compliance', swift: 'Manual, per-bank', vectra: 'AI-harmonized, automated' },
  { label: 'Counterparty risk', swift: 'Trust + paperwork', vectra: 'On-chain escrow + oracle' },
  { label: 'Transparency', swift: 'Opaque correspondent chain', vectra: 'Auditable trail, zero PII' },
  { label: 'Integration', swift: 'Months of banking ops', vectra: 'One API key' },
];

const TRUST = ['HKMA aligned', 'SFC', 'FATF Travel Rule', 'OFAC SDN', 'HK AMLO', 'Base · USDC', 'thirdweb'];

export default function Home() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    apiFetch<Stats>('/api/vault/stats').then(setStats).catch(() => {});
  }, []);

  const statCards = [
    { value: stats ? String(stats.totalTrades) : '—', label: 'Settlements processed' },
    {
      value: stats
        ? `$${parseFloat(stats.vaultLiquidity).toLocaleString(undefined, { maximumFractionDigits: 0 })}`
        : '—',
      label: 'USDC in market vaults',
    },
    { value: '< 60s', label: 'Avg settlement (vs 3–5d SWIFT)' },
    { value: '$900B', label: 'LatAm–China corridor TAM' },
  ];

  return (
    <div className="space-y-24">
      {/* ---------------- HERO ---------------- */}
      <section className="pt-6">
        <div className="grid lg:grid-cols-[1.15fr_0.85fr] gap-10 items-center">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono px-3 py-1.5 border border-brand-200 bg-brand-50 text-brand-700 mb-6">
              <span className="w-1.5 h-1.5 rounded-full bg-success-500" />
              The rail beneath the rails · HK CNH clearing
            </div>
            <h1 className="text-4xl sm:text-6xl font-bold tracking-tight leading-[1.05] text-fg mb-5">
              Cross-border settlement,
              <br />
              <span className="text-brand-600">as one API call.</span>
            </h1>
            <p className="text-fg-secondary text-lg max-w-xl leading-relaxed mb-8">
              Vectra Flow is the infrastructure layer fintechs plug into to pay and finance overseas
              suppliers — AI compliance, on-chain escrow and isolated vaults, cleared through Hong Kong.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/trade" className="bg-gradient-to-r from-[#1A4D4F] to-[#2ECC71] hover:from-[#154040] hover:to-[#27AE60] text-white px-6 py-3.5 text-sm font-semibold flex items-center gap-2 transition-all">
                Run a live trade <ArrowRight size={16} />
              </Link>
              <Link href="/developers" className="border border-border-strong text-fg px-6 py-3.5 text-sm font-semibold hover:bg-subtle transition-colors">
                Explore the API
              </Link>
            </div>
          </div>

          {/* Code card */}
          <div className="bg-[var(--neutral-950)] border border-border p-5">
            <div className="flex items-center gap-1.5 mb-4">
              <span className="w-2.5 h-2.5 rounded-full bg-error-500 opacity-70" />
              <span className="w-2.5 h-2.5 rounded-full bg-warning-500 opacity-70" />
              <span className="w-2.5 h-2.5 rounded-full bg-success-500 opacity-70" />
              <span className="ml-3 text-xs text-[var(--neutral-500)] font-mono">settle.sh</span>
            </div>
            <pre className="text-[12.5px] leading-relaxed overflow-x-auto whitespace-pre text-[var(--neutral-300)] font-mono">
{`$ curl `}<span className="text-brand-300">api.vectraflow.dev/v1/escrow/create</span>{` \\
  -H `}<span className="text-success-500">&quot;x-api-key: vf_live_…&quot;</span>{` \\
  -d '{
    `}<span className="text-[var(--neutral-400)]">&quot;importer&quot;</span>{`: `}<span className="text-success-500">&quot;Maria Restrepo&quot;</span>{`,
    `}<span className="text-[var(--neutral-400)]">&quot;exporter&quot;</span>{`: `}<span className="text-success-500">&quot;Shenzhen Brightway&quot;</span>{`,
    `}<span className="text-[var(--neutral-400)]">&quot;amount&quot;</span>{`: `}<span className="text-brand-300">4500</span>{`,
    `}<span className="text-[var(--neutral-400)]">&quot;corridor&quot;</span>{`: [`}<span className="text-success-500">&quot;CO&quot;,&quot;HK&quot;,&quot;CN&quot;</span>{`]
  }'

`}<span className="text-success-500">{`{ "escrowState": "FUNDED", "settledIn": "41s" }`}</span>
            </pre>
          </div>
        </div>

        {/* Trust marquee */}
        <div className="mt-12 overflow-hidden">
          <div className="flex gap-3 whitespace-nowrap">
            {[...TRUST, ...TRUST].map((t, i) => (
              <span
                key={i}
                className="text-xs font-mono text-fg-tertiary border border-border px-4 py-1.5 bg-surface"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- STATS ---------------- */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statCards.map((s) => (
          <div key={s.label} className="bg-surface border border-border p-5 shadow-xs">
            <p className="text-3xl font-bold tracking-tight text-fg font-mono tabular mb-1">{s.value}</p>
            <p className="text-fg-tertiary text-xs font-mono uppercase tracking-wide">{s.label}</p>
          </div>
        ))}
      </section>

      {/* ---------------- FOR FINTECHS ---------------- */}
      <section>
        <SectionHeading kicker="Built for fintechs" title="The settlement layer, not the front end.">
          You own the customer. We handle compliance, custody and clearing — invisibly, behind your brand.
        </SectionHeading>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-8">
          {FEATURES.map((f) => (
            <div key={f.title} className="bg-surface border border-border p-6 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all">
              <div className="w-10 h-10 grid place-items-center bg-brand-50 border border-brand-200 mb-4">
                <f.icon size={18} className="text-brand-600" />
              </div>
              <h3 className="text-fg font-bold tracking-tight mb-1.5">{f.title}</h3>
              <p className="text-fg-secondary text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- COMPARISON ---------------- */}
      <section>
        <SectionHeading kicker="Why it matters" title="A different rail entirely.">
          The $900B LatAm–China corridor still clears like it&apos;s 1975. We rebuilt the mechanism.
        </SectionHeading>
        <div className="bg-surface border border-border overflow-x-auto mt-8 shadow-xs">
          <div className="grid grid-cols-[1.2fr_1fr_1fr] text-sm min-w-[540px]">
            <div className="px-4 sm:px-5 py-3 sm:py-4 text-[10px] font-mono font-medium uppercase tracking-widest text-fg-tertiary">Dimension</div>
            <div className="px-4 sm:px-5 py-3 sm:py-4 text-[10px] font-mono font-medium uppercase tracking-widest text-fg-tertiary border-l border-border">
              Traditional SWIFT
            </div>
            <div className="px-4 sm:px-5 py-3 sm:py-4 text-[10px] font-mono font-medium uppercase tracking-widest text-brand-700 border-l border-border bg-brand-50">
              Vectra Flow
            </div>
            {COMPARISON.map((row) => (
              <div key={row.label} className="contents">
                <div className="px-4 sm:px-5 py-3 sm:py-4 text-fg font-medium border-t border-border text-xs sm:text-sm">{row.label}</div>
                <div className="px-4 sm:px-5 py-3 sm:py-4 text-fg-secondary border-t border-l border-border flex items-center gap-2 text-xs sm:text-sm">
                  <X size={14} className="text-error-500 shrink-0" /> {row.swift}
                </div>
                <div className="px-4 sm:px-5 py-3 sm:py-4 text-fg border-t border-l border-border bg-brand-50 flex items-center gap-2 text-xs sm:text-sm">
                  <Check size={14} className="text-success-600 shrink-0" /> {row.vectra}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- HOW IT WORKS (Stepper) ---------------- */}
      <section>
        <SectionHeading kicker="How it works" title="Four steps, one settlement.">
          Every trade flows through the same programmable pipeline — auditable end to end.
        </SectionHeading>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-8">
          {STEPS.map((step, i) => (
            <div key={step.num} className="relative bg-surface border border-border p-6 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all">
              {i < STEPS.length - 1 && (
                <ArrowRight size={16} className="hidden lg:block absolute top-1/2 -right-2.5 -translate-y-1/2 text-brand-400 z-10" />
              )}
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 grid place-items-center bg-brand-50 border border-brand-200">
                  <step.icon size={18} className="text-brand-600" />
                </div>
                <span className="text-brand-500 font-mono text-xs font-bold">{step.num}</span>
              </div>
              <h3 className="text-fg font-bold tracking-tight text-sm mb-1.5">{step.title}</h3>
              <p className="text-fg-tertiary text-xs leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- CTA ---------------- */}
      <section className="bg-surface border border-border p-8 sm:p-12 text-center shadow-sm">
        <Globe2 size={28} className="mx-auto text-brand-500 mb-4" />
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-3 text-fg">
          Hong Kong is where every dollar clears.
        </h2>
        <p className="text-fg-secondary max-w-xl mx-auto mb-7">
          Plug into the corridor in an afternoon. Sandbox keys are free and live right now.
        </p>
        <div className="flex flex-wrap gap-3 justify-center">
          <Link href="/developers" className="bg-gradient-to-r from-[#1A4D4F] to-[#2ECC71] hover:from-[#154040] hover:to-[#27AE60] text-white px-7 py-3.5 text-sm font-semibold flex items-center gap-2 transition-all">
            Get your API key <ArrowRight size={16} />
          </Link>
          <Link href="/trade" className="border border-border-strong text-fg px-7 py-3.5 text-sm font-semibold hover:bg-subtle transition-colors">
            See a live trade
          </Link>
        </div>
      </section>
    </div>
  );
}

function SectionHeading({
  kicker,
  title,
  children,
}: {
  kicker: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-mono font-medium uppercase tracking-widest text-fg-brand mb-2">{kicker}</p>
      <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-3 text-fg">{title}</h2>
      <p className="text-fg-secondary leading-relaxed">{children}</p>
    </div>
  );
}
