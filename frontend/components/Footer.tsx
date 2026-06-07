import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="border-t border-border mt-24">
      <div className="max-w-content mx-auto px-6 py-10 grid gap-8 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="w-6 h-6 bg-brand-500 grid place-items-center">
              <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5">
                <path d="M4 5l8 14 8-14" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </span>
            <span className="font-bold text-fg tracking-tight">Vectra Flow</span>
          </div>
          <p className="text-fg-secondary text-sm max-w-xs leading-relaxed">
            The settlement layer fintechs plug into to move money across borders — AI compliance and
            programmable on-chain escrow, cleared through Hong Kong.
          </p>
        </div>
        <div>
          <p className="text-xs font-mono font-medium uppercase tracking-widest text-fg-tertiary mb-3">Product</p>
          <ul className="space-y-2 text-sm">
            <li><Link href="/trade" className="text-fg-secondary hover:text-fg-brand transition-colors">New Trade</Link></li>
            <li><Link href="/vault" className="text-fg-secondary hover:text-fg-brand transition-colors">Market Vaults</Link></li>
            <li><Link href="/regulator" className="text-fg-secondary hover:text-fg-brand transition-colors">Regulator View</Link></li>
            <li><Link href="/developers" className="text-fg-secondary hover:text-fg-brand transition-colors">API & Docs</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-mono font-medium uppercase tracking-widest text-fg-tertiary mb-3">Compliance</p>
          <ul className="space-y-2 text-sm text-fg-secondary">
            <li>FATF Travel Rule</li>
            <li>OFAC SDN screening</li>
            <li>HKMA · SFC aligned</li>
            <li>HK AMLO ready</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="max-w-content mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-fg-tertiary">
          <p>&copy; 2026 Vectra Flow &middot; HKTE Fintech Hackathon</p>
          <p className="font-mono">&ldquo;Hong Kong is where every dollar clears.&rdquo;</p>
        </div>
      </div>
    </footer>
  );
}
