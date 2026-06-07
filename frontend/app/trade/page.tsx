import TradeForm from '@/components/TradeForm';

export default function TradePage() {
  return (
    <div>
      <p className="text-xs font-mono font-medium uppercase tracking-widest text-fg-brand mb-2">New settlement</p>
      <h1 className="text-3xl font-bold tracking-tight text-fg mb-1">New Trade</h1>
      <p className="text-fg-secondary mb-8 text-sm max-w-xl">
        Submit a cross-border trade for AI compliance harmonization, credit underwriting, and on-chain
        escrow funding — the same flow your fintech triggers via the API.
      </p>
      <TradeForm />
    </div>
  );
}
