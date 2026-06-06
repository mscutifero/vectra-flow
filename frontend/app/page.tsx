import Link from 'next/link';

const stats = [
  { label: 'Total Trades', value: '3', sub: 'cross-border settlements' },
  { label: 'USDC in Vaults', value: '$125,000', sub: 'across 2 corridors' },
  { label: 'Avg Settlement', value: '< 60s', sub: 'vs. 3-5 days SWIFT' },
];

const steps = [
  { num: '01', title: 'Submit Trade', desc: 'Importer submits trade details — counterparty, amount, goods category.' },
  { num: '02', title: 'AI Compliance', desc: 'Claude harmonizes regulations across origin, transit hub, and destination jurisdictions.' },
  { num: '03', title: 'Vault Funds Escrow', desc: 'USDC locked in isolated HK CNH vault. Seller guaranteed, buyer protected.' },
  { num: '04', title: 'Oracle Releases', desc: 'AI verifies Bill of Lading. Smart contract releases funds to seller.' },
];

export default function Home() {
  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-10">
        <h1 className="text-4xl font-bold mb-2">
          Corridor <span className="text-blue-400">Console</span>
        </h1>
        <p className="text-gray-400 text-lg">
          Fintech Infrastructure for LatAm→China Trade
        </p>
        <p className="text-gray-600 text-sm mt-1 font-mono">
          Programmable CNH clearing · AI compliance harmonization · On-chain escrow
        </p>
      </div>

      {/* Hero scenario banner */}
      <div className="bg-gray-900 border border-blue-800 rounded-lg p-4 mb-8 flex items-center gap-4">
        <div className="text-2xl">🇨🇴→🇭🇰→🇨🇳</div>
        <div>
          <p className="text-sm font-semibold text-blue-300">Hero Scenario Active</p>
          <p className="text-xs text-gray-400">
            Maria Restrepo (Colombia) · 4,500 USDC · Shenzhen Brightway Electronics · via HK CNH Vault
          </p>
        </div>
        <Link
          href="/trade"
          className="ml-auto bg-blue-600 hover:bg-blue-500 text-white text-sm px-4 py-2 rounded-lg transition-colors font-medium"
        >
          Run Demo →
        </Link>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-4 mb-10">
        {stats.map((s) => (
          <div
            key={s.label}
            className="bg-gray-900 border border-gray-800 rounded-lg p-5"
          >
            <p className="text-gray-500 text-xs uppercase tracking-wider mb-1">{s.label}</p>
            <p className="text-3xl font-bold text-white mb-1">{s.value}</p>
            <p className="text-gray-600 text-xs">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* CTA */}
      <div className="flex gap-4 mb-12">
        <Link
          href="/trade"
          className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
        >
          Get Started — New Trade
        </Link>
        <Link
          href="/regulator"
          className="bg-gray-800 hover:bg-gray-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
        >
          Regulator View
        </Link>
      </div>

      {/* How it works */}
      <div>
        <h2 className="text-lg font-semibold text-gray-300 mb-4">How It Works</h2>
        <div className="grid grid-cols-4 gap-4">
          {steps.map((step, i) => (
            <div
              key={step.num}
              className="bg-gray-900 border border-gray-800 rounded-lg p-4 relative"
            >
              {i < steps.length - 1 && (
                <div className="absolute top-6 -right-2 text-gray-700 text-xs font-bold z-10">→</div>
              )}
              <div className="text-blue-500 font-mono text-xs font-bold mb-2">{step.num}</div>
              <h3 className="text-white font-semibold text-sm mb-2">{step.title}</h3>
              <p className="text-gray-500 text-xs leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
