'use client';

import { useState, useEffect } from 'react';
import { apiFetch } from '../lib/api';

interface Vault {
  id: string;
  corridorName: string;
  address: string;
  status: 'ACTIVE' | 'FROZEN';
  freezeReason?: string;
  totalDeposited: string;
  totalLocked: string;
  available: string;
  activeEscrows: number;
}

function fmt(n: string | number) {
  const num = typeof n === 'string' ? parseFloat(n) : n;
  return `$${num.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

function StatusDot({ status }: { status: 'ACTIVE' | 'FROZEN' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-sm font-bold ${
        status === 'ACTIVE' ? 'text-mint-400' : 'text-red-400'
      }`}
    >
      <span
        className={`w-2.5 h-2.5 rounded-full animate-glow-pulse ${
          status === 'ACTIVE' ? 'bg-mint-400 shadow-glow-green' : 'bg-red-400'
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
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="glass border border-teal-800/60 rounded-2xl p-7 max-w-sm w-full mx-4 space-y-5">
        <h3 className="text-white font-extrabold text-lg tracking-tight">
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
            className="px-5 py-2.5 text-sm text-gray-400 hover:text-white rounded-full border border-teal-800/40 hover:border-teal-700 transition-all duration-200"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className={`px-5 py-2.5 text-sm font-bold rounded-full transition-all duration-200 ${
              action === 'freeze'
                ? 'bg-red-500/20 border border-red-500/50 text-red-300 hover:bg-red-500/30'
                : 'bg-mint-400/20 border border-mint-400/50 text-mint-400 hover:bg-mint-400/30'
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
  const [vault, setVault] = useState<Vault | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<{ action: 'freeze' | 'unfreeze' } | null>(null);

  async function fetchVault() {
    try {
      const data = await apiFetch<any>('/api/vault');
      setVault({
        id: data.id,
        corridorName: data.corridorName,
        address: data.address,
        status: data.frozen ? 'FROZEN' : 'ACTIVE',
        totalDeposited: data.totalDeposited,
        totalLocked: data.totalLocked,
        available: data.available,
        activeEscrows: data.activeEscrows,
      });
      setError(null);
    } catch (e: any) {
      setError(e.message || 'Failed to load vault data');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchVault();
    const interval = setInterval(fetchVault, 10000);
    return () => clearInterval(interval);
  }, []);

  async function confirmAction() {
    if (!modal || !vault) return;
    try {
      if (modal.action === 'freeze') {
        await apiFetch('/api/vault/freeze', {
          method: 'POST',
          body: JSON.stringify({ reason: 'Emergency freeze by operator' }),
        });
      } else {
        await apiFetch('/api/vault/unfreeze', { method: 'POST' });
      }
      await fetchVault();
    } catch (e: any) {
      setError(e.message || `Failed to ${modal.action} vault`);
    }
    setModal(null);
  }

  if (loading) {
    return (
      <div className="space-y-6 max-w-4xl">
        <div className="glass border border-teal-800/40 rounded-2xl p-8 text-center text-gray-500">
          Loading vault data from Base Sepolia...
        </div>
      </div>
    );
  }

  if (error || !vault) {
    return (
      <div className="space-y-6 max-w-4xl">
        <div className="glass border border-red-500/30 rounded-2xl p-8 text-center text-red-400">
          {error || 'Failed to load vault'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Risk isolation notice */}
      <div className="glass border border-cyan-400/20 rounded-xl p-4">
        <p className="text-cyan-400 font-bold text-sm mb-1">
          Isolated Market Vaults — Morpho Blue-inspired risk isolation
        </p>
        <p className="text-gray-500 text-xs">
          Each corridor is a separate vault. If one freezes, others continue operating.
        </p>
      </div>

      {/* Vault card */}
      <div
        className={`glass rounded-2xl border p-6 space-y-5 transition-all ${
          vault.status === 'FROZEN' ? 'border-red-500/30' : 'border-teal-800/40'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-white font-extrabold text-lg tracking-tight">{vault.corridorName}</h3>
            <p className="text-gray-600 text-xs mt-0.5 font-mono truncate">{vault.address}</p>
          </div>
          <StatusDot status={vault.status} />
        </div>

        {vault.freezeReason && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2.5 text-xs text-red-300">
            {vault.freezeReason}
          </div>
        )}

        {/* Stats grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div className="bg-navy-800/60 border border-teal-800/30 rounded-xl px-4 py-3">
            <p className="text-gray-500 text-xs font-bold uppercase mb-1">Deposited</p>
            <p className="text-white font-extrabold">{fmt(vault.totalDeposited)}</p>
          </div>
          <div className="bg-navy-800/60 border border-teal-800/30 rounded-xl px-4 py-3">
            <p className="text-gray-500 text-xs font-bold uppercase mb-1">Locked</p>
            <p className="text-amber-400 font-extrabold">{fmt(vault.totalLocked)}</p>
          </div>
          <div className="bg-navy-800/60 border border-teal-800/30 rounded-xl px-4 py-3">
            <p className="text-gray-500 text-xs font-bold uppercase mb-1">Available</p>
            <p className={`font-extrabold ${vault.status === 'FROZEN' ? 'text-red-400' : 'text-mint-400'}`}>
              {vault.status === 'FROZEN' ? '$0 (frozen)' : fmt(vault.available)}
            </p>
          </div>
          <div className="bg-navy-800/60 border border-teal-800/30 rounded-xl px-4 py-3">
            <p className="text-gray-500 text-xs font-bold uppercase mb-1">Escrows</p>
            <p className="text-cyan-400 font-extrabold">{vault.activeEscrows}</p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-gray-600">
            Chain: <span className="text-gray-400 font-bold">Base Sepolia (84532)</span>
          </p>
          {vault.status === 'ACTIVE' ? (
            <button
              onClick={() => setModal({ action: 'freeze' })}
              className="bg-red-500/15 border border-red-500/40 hover:bg-red-500/25 text-red-300 text-xs px-5 py-2.5 rounded-full font-bold transition-all duration-200"
            >
              Emergency Freeze
            </button>
          ) : (
            <button
              onClick={() => setModal({ action: 'unfreeze' })}
              className="border border-teal-700 hover:border-mint-400/40 text-gray-300 hover:text-mint-400 text-xs px-5 py-2.5 rounded-full font-bold transition-all duration-200"
            >
              Unfreeze Vault
            </button>
          )}
        </div>
      </div>

      {/* Explainer */}
      <div className="glass border border-teal-800/30 rounded-xl p-4 text-xs text-gray-500 space-y-1">
        <p className="font-bold text-gray-400">Vault isolation:</p>
        <p>Each vault&apos;s liquidity is ring-fenced. Data refreshes every 10s from on-chain state.</p>
      </div>

      {modal && (
        <ConfirmModal
          vaultName={vault.corridorName}
          action={modal.action}
          onConfirm={confirmAction}
          onCancel={() => setModal(null)}
        />
      )}
    </div>
  );
}
