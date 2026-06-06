import VaultDashboard from '@/components/VaultDashboard';

export default function VaultPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">Isolated Market Vaults</h1>
      <p className="text-gray-400 mb-6">
        Each corridor is a risk-isolated vault. Freeze one without affecting others.
      </p>
      <VaultDashboard />
    </div>
  );
}
