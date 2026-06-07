import VaultDashboard from '@/components/VaultDashboard';

export default function VaultPage() {
  return (
    <div>
      <p className="text-xs font-mono font-medium uppercase tracking-widest text-fg-brand mb-2">Liquidity</p>
      <h1 className="text-3xl font-bold tracking-tight text-fg mb-1">Isolated Market Vaults</h1>
      <p className="text-fg-secondary mb-8 text-sm max-w-xl">
        Each corridor is a risk-isolated vault. Freeze one in an emergency without affecting the others —
        Morpho-Blue-style isolation applied to cross-border settlement.
      </p>
      <VaultDashboard />
    </div>
  );
}
