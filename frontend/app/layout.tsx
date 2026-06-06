import type { Metadata } from 'next';
import './globals.css';
import { ThirdwebProvider } from 'thirdweb/react';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Vectra Flow API — Cross-Border Trade Infrastructure',
  description: 'AI compliance, on-chain escrow, isolated vaults for LatAm-China trade',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-navy-900 text-white min-h-screen font-sans">
        <ThirdwebProvider>
          <nav className="glass-nav border-b border-teal-800/50 px-8 py-4 flex items-center gap-8 sticky top-0 z-50">
            <Link href="/" className="flex items-center gap-2">
              <span className="text-cyan-400 text-2xl font-black tracking-tight">◈</span>
              <span className="text-xl font-bold text-white tracking-tight">Vectra Flow</span>
            </Link>
            <span className="text-xs text-gray-500 font-mono hidden md:block">
              API
            </span>
            <div className="ml-auto flex gap-1">
              <NavLink href="/">Dashboard</NavLink>
              <NavLink href="/trade">New Trade</NavLink>
              <NavLink href="/vault">Vaults</NavLink>
              <NavLink href="/regulator">Regulator</NavLink>
            </div>
          </nav>
          <main className="p-8 max-w-6xl mx-auto">{children}</main>
        </ThirdwebProvider>
      </body>
    </html>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="text-sm text-gray-400 hover:text-cyan-400 px-4 py-2 rounded-full hover:bg-teal-900/50 transition-all duration-200"
    >
      {children}
    </Link>
  );
}
