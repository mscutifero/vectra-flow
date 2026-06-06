// TODO: Add ThirdwebProvider, global styles, nav, and metadata
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Corridor',
  description: 'Cross-border trade finance for LatAm → China',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
