'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';

const steps = [
  { num: '01', title: 'Submit Trade', desc: 'Importer submits trade details — counterparty, amount, goods category.' },
  { num: '02', title: 'AI Compliance', desc: 'Claude harmonizes regulations across origin, transit hub, and destination.' },
  { num: '03', title: 'Vault Escrow', desc: 'USDC locked in isolated vault. Seller guaranteed, buyer protected.' },
  { num: '04', title: 'Oracle Release', desc: 'AI verifies Bill of Lading. Smart contract releases funds to seller.' },
];

interface Stats {
  totalTrades: number;
  fundedTrades: number;
  vaultLiquidity: string;
  corridors: number;
}

export default function Home() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    apiFetch<Stats>('/api/vault/stats').then(setStats).catch(() => {});
  }, []);

  const statCards = [
    { label: 'Total Trades', value: stats ? String(stats.totalTrades) : '—', sub: 'cross-border settlements' },
    { label: 'USDC in Vaults', value: stats ? `$${parseFloat(stats.vaultLiquidity).toLocaleString(undefined, { maximumFractionDigits: 0 })}` : '—', sub: `across ${stats?.corridors ?? '—'} corridor(s)` },
    { label: 'Avg Settlement', value: '< 60s', sub: 'vs. 3-5 days SWIFT' },
  ];

  return (
    <div className="max-w-5xl mx-auto">
      {/* Hero */}
      <div className="mb-12">
        <h1 className="text-5xl font-extrabold tracking-tight mb-3">
          <span className="text-gradient-cyan">Vectra Flow</span> <span className="text-white">API</span>
        </h1>
        <p className="text-gray-300 text-lg font-medium">
          Cross-Border Trade Infrastructure — LatAm → Asia-Pacific
        </p>
        <p className="text-gray-600 text-sm mt-2 font-mono">
          AI compliance · On-chain escrow · Isolated market vaults
        </p>
      </div>

      {/* Banner */}
      <div className="glass border border-teal-800/60 rounded-2xl p-5 mb-10 flex items-center gap-5">
        <div className="w-3 h-3 rounded-full bg-mint-400 animate-glow-pulse" />
        <div className="flex-1">
          <p className="text-sm font-semibold text-cyan-400">Live on Base Sepolia Testnet</p>
          <p className="text-xs text-gray-500 mt-0.5">
            Real smart contracts · OFAC screening · Claude AI compliance harmonization
          </p>
        </div>
        <Link
          href="/trade"
          className="bg-cyan-400 hover:bg-cyan-500 text-navy-900 text-sm px-5 py-2.5 rounded-full transition-all duration-200 font-semibold hover:-translate-y-0.5 shadow-glow-cyan"
        >
          New Trade →
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-5 mb-12">
        {statCards.map((s) => (
          <div
            key={s.label}
            className="glass border border-teal-800/40 rounded-xl p-6 hover:-translate-y-0.5 transition-all duration-200 hover:shadow-card-hover"
          >
            <p className="text-gray-500 text-xs uppercase tracking-wider font-semibold mb-2">{s.label}</p>
            <p className="text-3xl font-extrabold text-white tracking-tight mb-1">{s.value}</p>
            <p className="text-gray-600 text-xs">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* CTAs */}
      <div className="flex gap-4 mb-14">
        <Link
          href="/trade"
          className="bg-cyan-400 hover:bg-cyan-500 text-navy-900 px-7 py-3.5 rounded-full font-bold text-sm transition-all duration-200 hover:-translate-y-0.5 shadow-glow-cyan"
        >
          Get Started — New Trade
        </Link>
        <Link
          href="/regulator"
          className="border border-teal-700 hover:border-cyan-400/40 text-gray-300 hover:text-white px-7 py-3.5 rounded-full font-semibold text-sm transition-all duration-200"
        >
          Regulator View
        </Link>
      </div>

      {/* How it works */}
      <div>
        <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-5">
          How It Works
        </h2>
        <div className="grid grid-cols-4 gap-4">
          {steps.map((step, i) => (
            <div
              key={step.num}
              className="glass border border-teal-800/40 rounded-xl p-5 relative group hover:-translate-y-0.5 transition-all duration-200 hover:border-glow-cyan"
            >
              {i < steps.length - 1 && (
                <div className="absolute top-7 -right-3 text-cyan-400/50 text-sm font-bold z-10">→</div>
              )}
              <div className="text-cyan-400 font-mono text-xs font-bold mb-3">{step.num}</div>
              <h3 className="text-white font-bold text-sm mb-2 tracking-tight">{step.title}</h3>
              <p className="text-gray-500 text-xs leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
