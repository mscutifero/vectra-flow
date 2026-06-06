// Hero scenario seed data for hackathon demo

export const heroTrade = {
  importer: 'Maria Restrepo',
  exporter: 'Shenzhen Brightway Electronics Co., Ltd',
  amount: 4500,
  currency: 'USDC',
  goodsCategory: 'consumer electronics',
  goods: '1,000 USB-C power banks',
  corridor: ['CO', 'HK', 'CN'],
  mode: 'B' as const,
  // Locked FX rate for demo
  fxRate: { COPUSD: 0.000245, lockedAt: '2026-06-06' },
  // COP installment plan (3 months)
  copInstallments: [
    { month: 1, amountCOP: 7_650_000, dueDateOffset: 30 },
    { month: 2, amountCOP: 7_650_000, dueDateOffset: 60 },
    { month: 3, amountCOP: 7_788_000, dueDateOffset: 90 }, // includes APR
  ],
  deadline: Math.floor(Date.now() / 1000) + 7 * 24 * 3600, // 7 days
};

export const sanctionedTrade = {
  importer: 'Carlos Mendoza',
  exporter: 'Sanctioned Trading LLC',
  amount: 2000,
  currency: 'USDC',
  goodsCategory: 'general merchandise',
  goods: '500 units assorted goods',
  corridor: ['CO', 'HK', 'CN'],
  mode: 'A' as const,
};
