import VaultDashboard from '@/components/VaultDashboard';

export default function VaultPage() {
  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight mb-1">Isolated Market Vaults</h1>
      <p className="text-gray-500 mb-8 text-sm">
        Each corridor is a risk-isolated vault. Freeze one without affecting others.
      </p>
      <VaultDashboard />
    </div>
  );
}
