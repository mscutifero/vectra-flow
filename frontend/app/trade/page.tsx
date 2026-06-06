import TradeForm from '@/components/TradeForm';

export default function TradePage() {
  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight mb-1">New Trade</h1>
      <p className="text-gray-500 mb-8 text-sm">
        Submit a cross-border trade for AI compliance harmonization and escrow funding.
      </p>
      <TradeForm />
    </div>
  );
}
