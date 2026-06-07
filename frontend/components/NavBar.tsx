'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const LINKS = [
  { href: '/', label: 'Dashboard' },
  { href: '/trade', label: 'New Trade' },
  { href: '/vault', label: 'Vaults' },
  { href: '/regulator', label: 'Regulator' },
  { href: '/developers', label: 'Developers' },
];

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export default function NavBar() {
  const pathname = usePathname();
  const [chainMode, setChainMode] = useState<'live' | 'demo' | null>(null);
  const [online, setOnline] = useState<boolean | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/health`)
      .then((r) => r.json())
      .then((d) => {
        setChainMode(d.chainMode ?? null);
        setOnline(true);
      })
      .catch(() => setOnline(false));
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <nav className="bg-surface border-b border-border sticky top-0 z-50">
      <div className="max-w-content mx-auto px-4 sm:px-6 h-14 flex items-center gap-4 sm:gap-6">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <span className="w-7 h-7 bg-brand-500 grid place-items-center">
            <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
              <path d="M4 5l8 14 8-14" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </span>
          <span className="text-[15px] font-bold text-fg tracking-tight">
            Vectra Flow
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-1 ml-2">
          {LINKS.map((l) => {
            const active = l.href === '/' ? pathname === '/' : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`text-sm px-3 py-1.5 font-medium transition-colors ${
                  active
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-fg-secondary hover:text-fg hover:bg-subtle'
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </div>

        <div className="ml-auto flex items-center gap-3">
          <span className="hidden sm:inline-flex items-center gap-2 text-xs font-mono px-3 py-1.5 border border-border bg-surface">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                online === false ? 'bg-error-500' : chainMode === 'live' ? 'bg-success-500' : 'bg-brand-500'
              }`}
            />
            <span className="text-fg-secondary">
              {online === false
                ? 'API offline'
                : chainMode === 'live'
                ? 'Base Sepolia'
                : 'Sandbox'}
            </span>
          </span>
          <Link
            href="/developers"
            className="bg-brand-500 text-white text-xs font-semibold px-4 py-2 hover:bg-brand-600 transition-colors hidden sm:inline-block"
          >
            Get API key
          </Link>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden w-9 h-9 grid place-items-center text-fg-secondary hover:text-fg"
            aria-label="Toggle menu"
          >
            {mobileOpen ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 12h18M3 6h18M3 18h18"/></svg>
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-surface px-4 pb-4 pt-2">
          <div className="flex flex-col gap-1">
            {LINKS.map((l) => {
              const active = l.href === '/' ? pathname === '/' : pathname.startsWith(l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`text-sm px-3 py-2.5 font-medium transition-colors ${
                    active
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-fg-secondary hover:text-fg hover:bg-subtle'
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
          </div>
          <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-mono text-fg-secondary">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  online === false ? 'bg-error-500' : chainMode === 'live' ? 'bg-success-500' : 'bg-brand-500'
                }`}
              />
              {online === false ? 'API offline' : chainMode === 'live' ? 'Base Sepolia' : 'Sandbox'}
            </span>
            <Link
              href="/developers"
              className="bg-brand-500 text-white text-xs font-semibold px-4 py-2 hover:bg-brand-600 transition-colors"
            >
              Get API key
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
