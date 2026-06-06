import type { Metadata } from 'next';
import './globals.css';
import { ThirdwebProvider } from 'thirdweb/react';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Corridor — The Rail Beneath the Rails',
  description: 'Programmable CNH clearing hub for LatAm-China trade',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-950 text-white min-h-screen">
        <ThirdwebProvider>
          <nav className="border-b border-gray-800 px-6 py-4 flex items-center gap-8">
            <span className="text-xl font-bold text-white">
              <span className="text-blue-400">◈</span> Corridor
            </span>
            <span className="text-xs text-gray-500 font-mono">The Rail Beneath the Rails</span>
            <div className="ml-auto flex gap-6 text-sm">
              <Link href="/" className="text-gray-300 hover:text-white">Dashboard</Link>
              <Link href="/trade" className="text-gray-300 hover:text-white">New Trade</Link>
              <Link href="/vault" className="text-gray-300 hover:text-white">Vaults</Link>
              <Link href="/regulator" className="text-gray-300 hover:text-white">Regulator</Link>
            </div>
          </nav>
          <main className="p-6">{children}</main>
        </ThirdwebProvider>
      </body>
    </html>
  );
}
