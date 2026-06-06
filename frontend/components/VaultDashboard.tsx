'use client';

import { useState } from 'react';

interface Vault {
  id: string;
  name: string;
  corridor: string;
  status: 'ACTIVE' | 'FROZEN';
  freezeReason?: string;
  totalDeposited: number;
  totalLocked: number;
  available: number;
  apy: number;
  activeEscrows: number;
}

const INITIAL_VAULTS: Vault[] = [
  {
    id: 'cop-cnh',
    name: 'COP/CNH (Hero Corridor)',
    corridor: '🇨🇴 → 🇭🇰 → 🇨🇳',
    status: 'ACTIVE',
    totalDeposited: 125000,
    totalLocked: 4500,
    available: 120500,
    apy: 8.5,
    activeEscrows: 1,
  },
  {
    id: 'brl-cnh',
    name: 'BRL/CNH (Brazil Corridor)',
    corridor: '🇧🇷 → 🇭🇰 → 🇨🇳',
    status: 'FROZEN',
    freezeReason: 'Local FX controls triggered — BRL capital outflows suspended',
    totalDeposited: 85000,
    totalLocked: 0,
    available: 0,
    apy: 7.2,
    activeEscrows: 0,
  },
];

function fmt(n: number) {
  return `$${n.toLocaleString()}`;
}

function StatusDot({ status }: { status: 'ACTIVE' | 'FROZEN' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
        status === 'ACTIVE' ? 'text-green-400' : 'text-red-400'
      }`}
    >
      <span
        className={`w-2 h-2 rounded-full ${
          status === 'ACTIVE' ? 'bg-green-400' : 'bg-red-400'
        }`}
      />
      {status}
    </span>
  );
}

function ConfirmModal({
  vaultName,
  action,
  onConfirm,
  onCancel,
}: {
  vaultName: string;
  action: 'freeze' | 'unfreeze';
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 max-w-sm w-full mx-4 space-y-4">
        <h3 className="text-white font-bold text-lg">
          {action === 'freeze' ? 'Emergency Freeze' : 'Unfreeze Vault'}
        </h3>
        <p className="text-gray-400 text-sm">
          {action === 'freeze'
            ? `Freeze the ${vaultName} vault? All active escrows will remain locked until the freeze is lifted.`
            : `Unfreeze the ${vaultName} vault? Trading will resume on this corridor.`}
        </p>
        <div className="flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${
              action === 'freeze'
                ? 'bg-red-700 hover:bg-red-600 text-white'
                : 'bg-green-700 hover:bg-green-600 text-white'
            }`}
          >
            {action === 'freeze' ? 'Freeze' : 'Unfreeze'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function VaultDashboard() {
  const [vaults, setVaults] = useState<Vault[]>(INITIAL_VAULTS);
  const [modal, setModal] = useState<{ vaultId: string; action: 'freeze' | 'unfreeze' } | null>(null);

  function handleAction(vaultId: string, action: 'freeze' | 'unfreeze') {
    setModal({ vaultId, action });
  }

  function confirmAction() {
    if (!modal) return;
    setVaults((prev) =>
      prev.map((v) =>
        v.id === modal.vaultId
          ? {
              ...v,
              status: modal.action === 'freeze' ? 'FROZEN' : 'ACTIVE',
              freezeReason:
                modal.action === 'freeze'
                  ? 'Manually frozen by operator'
                  : undefined,
              available:
                modal.action === 'freeze'
                  ? 0
                  : v.totalDeposited - v.totalLocked,
            }
          : v
      )
    );
    setModal(null);
  }

  const modalVault = vaults.find((v) => v.id === modal?.vaultId);

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Risk isolation notice */}
      <div className="bg-gray-900 border border-blue-800 rounded-lg p-4">
        <p className="text-blue-300 font-semibold text-sm mb-1">
          Isolated Market Vaults — inspired by Morpho Blue risk isolation
        </p>
        <p className="text-gray-500 text-xs">
          Each corridor is a separate vault. If one freezes, others continue operating.
          Operator A cannot drain Operator B&apos;s liquidity.
        </p>
      </div>

      {/* Vault cards */}
      <div className="grid grid-cols-1 gap-5">
        {vaults.map((vault) => (
          <div
            key={vault.id}
            className={`bg-gray-900 rounded-xl border p-5 space-y-4 ${
              vault.status === 'FROZEN' ? 'border-red-800' : 'border-gray-800'
            }`}
          >
            {/* Header */}
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-white font-bold text-base">{vault.name}</h3>
                <p className="text-gray-500 text-xs mt-0.5 font-mono">{vault.corridor}</p>
              </div>
              <StatusDot status={vault.status} />
            </div>

            {vault.freezeReason && (
              <div className="bg-red-950 border border-red-800 rounded px-3 py-2 text-xs text-red-300">
                ⚠ {vault.freezeReason}
              </div>
            )}

            {/* Stats grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div className="bg-gray-800 rounded-lg px-3 py-2">
                <p className="text-gray-500 text-xs mb-0.5">Total Deposited</p>
                <p className="text-white font-semibold">{fmt(vault.totalDeposited)}</p>
              </div>
              <div className="bg-gray-800 rounded-lg px-3 py-2">
                <p className="text-gray-500 text-xs mb-0.5">Locked in Escrow</p>
                <p className="text-amber-400 font-semibold">{fmt(vault.totalLocked)}</p>
              </div>
              <div className="bg-gray-800 rounded-lg px-3 py-2">
                <p className="text-gray-500 text-xs mb-0.5">Available Liquidity</p>
                <p
                  className={`font-semibold ${
                    vault.status === 'FROZEN' ? 'text-red-400' : 'text-green-400'
                  }`}
                >
                  {vault.status === 'FROZEN' ? '$0 (frozen)' : fmt(vault.available)}
                </p>
              </div>
              <div className="bg-gray-800 rounded-lg px-3 py-2">
                <p className="text-gray-500 text-xs mb-0.5">APY (estimate)</p>
                <p className="text-blue-400 font-semibold">{vault.apy}%</p>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <p className="text-xs text-gray-600">
                Active Escrows: <span className="text-gray-400 font-semibold">{vault.activeEscrows}</span>
              </p>
              {vault.status === 'ACTIVE' ? (
                <button
                  onClick={() => handleAction(vault.id, 'freeze')}
                  className="bg-red-800 hover:bg-red-700 text-white text-xs px-4 py-2 rounded-lg font-semibold transition-colors"
                >
                  Emergency Freeze
                </button>
              ) : (
                <button
                  onClick={() => handleAction(vault.id, 'unfreeze')}
                  className="bg-gray-700 hover:bg-gray-600 text-white text-xs px-4 py-2 rounded-lg font-semibold transition-colors"
                >
                  Unfreeze Vault
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Isolation explainer */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 text-xs text-gray-500 space-y-1">
        <p className="font-semibold text-gray-400">How vault isolation works:</p>
        <p>→ BRL/CNH vault is currently frozen due to capital flow restrictions.</p>
        <p>→ COP/CNH vault continues operating normally — zero contagion.</p>
        <p>→ Each vault&apos;s liquidity is ring-fenced; no cross-vault borrowing.</p>
      </div>

      {modal && modalVault && (
        <ConfirmModal
          vaultName={modalVault.name}
          action={modal.action}
          onConfirm={confirmAction}
          onCancel={() => setModal(null)}
        />
      )}
    </div>
  );
}
