import type { Metadata } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import './globals.css';
import { ThirdwebProvider } from 'thirdweb/react';
import NavBar from '@/components/NavBar';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Vectra Flow — Cross-Border Settlement Infrastructure',
  description:
    'The compliant settlement layer fintechs plug into for cross-border payments: AI compliance, on-chain escrow, and isolated market vaults — cleared through Hong Kong.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <ThirdwebProvider>
          <NavBar />
          <main className="px-4 sm:px-6 py-8 sm:py-10 max-w-content mx-auto min-h-[70vh]">{children}</main>
          <Footer />
        </ThirdwebProvider>
      </body>
    </html>
  );
}
