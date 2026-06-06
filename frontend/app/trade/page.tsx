import TradeForm from '@/components/TradeForm';

export default function TradePage() {
  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">New Trade</h1>
      <p className="text-gray-400 mb-6">
        Submit a cross-border trade for AI compliance harmonization and escrow funding.
      </p>
      <TradeForm />
    </div>
  );
}
