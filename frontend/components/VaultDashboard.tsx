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
    <span className={`inline-flex items-center gap-1.5 text-xs font-mono font-medium uppercase tracking-wide ${
      status === 'ACTIVE' ? 'text-success-600' : 'text-error-600'
    }`}>
      <span className={`w-[6px] h-[6px] rounded-full ${status === 'ACTIVE' ? 'bg-success-500' : 'bg-error-500'}`} />
      {status === 'ACTIVE' ? 'Released' : 'Frozen'}
    </span>
  );
}

function ConfirmModal({
  vaultName, action, onConfirm, onCancel,
}: {
  vaultName: string; action: 'freeze' | 'unfreeze'; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 bg-[rgba(20,20,26,.5)] backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-surface border border-border max-w-sm w-full mx-4 shadow-lg overflow-hidden">
        <div className="px-6 py-5 border-b border-border-subtle flex items-center justify-between">
          <h3 className="text-fg font-bold text-lg">{action === 'freeze' ? 'Emergency Freeze' : 'Unfreeze Vault'}</h3>
          <button onClick={onCancel} className="w-7 h-7 bg-subtle text-fg-secondary grid place-items-center text-sm hover:bg-muted">✕</button>
        </div>
        <div className="px-6 py-5">
          <p className="text-fg-secondary text-sm">
            {action === 'freeze'
              ? `Freeze the ${vaultName} vault? All active escrows will remain locked until the freeze is lifted.`
              : `Unfreeze the ${vaultName} vault? Trading will resume on this corridor.`}
          </p>
        </div>
        <div className="px-6 py-4 border-t border-border-subtle bg-subtle flex gap-3 justify-end">
          <button onClick={onCancel} className="px-5 py-2.5 text-sm text-fg-secondary hover:text-fg hover:bg-muted transition-colors">Cancel</button>
          <button
            onClick={onConfirm}
            className={`px-5 py-2.5 text-sm font-semibold transition-colors ${
              action === 'freeze' ? 'bg-error-500 text-white hover:bg-error-600' : 'bg-brand-500 text-white hover:bg-brand-600'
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
        id: data.id, corridorName: data.corridorName, address: data.address,
        status: data.frozen ? 'FROZEN' : 'ACTIVE',
        totalDeposited: data.totalDeposited, totalLocked: data.totalLocked,
        available: data.available, activeEscrows: data.activeEscrows,
      });
      setError(null);
    } catch (e: any) {
      setError(e.message || 'Failed to load vault data');
    } finally { setLoading(false); }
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
        await apiFetch('/api/vault/freeze', { method: 'POST', body: JSON.stringify({ reason: 'Emergency freeze by operator' }) });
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
      <div className="max-w-4xl">
        <div className="bg-surface border border-border p-8 text-center text-fg-tertiary">Loading vault data from Base Sepolia...</div>
      </div>
    );
  }

  if (error || !vault) {
    return (
      <div className="max-w-4xl">
        <div className="bg-error-50 border border-error-500 p-8 text-center text-error-600">{error || 'Failed to load vault'}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Risk isolation notice */}
      <div className="bg-brand-50 border border-brand-200 p-4">
        <p className="text-brand-700 font-semibold text-sm mb-1">Isolated Market Vaults — Morpho Blue-inspired risk isolation</p>
        <p className="text-fg-tertiary text-xs">Each corridor is a separate vault. If one freezes, others continue operating.</p>
      </div>

      {/* Vault card */}
      <div className={`bg-surface border p-6 space-y-5 shadow-xs ${vault.status === 'FROZEN' ? 'border-error-500' : 'border-border'}`}>
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-fg font-bold text-lg tracking-tight">{vault.corridorName}</h3>
            <p className="text-fg-tertiary text-xs mt-0.5 font-mono truncate">{vault.address}</p>
          </div>
          <StatusDot status={vault.status} />
        </div>

        {vault.freezeReason && (
          <div className="bg-error-50 border border-error-500 px-4 py-2.5 text-xs text-error-600">{vault.freezeReason}</div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div className="bg-subtle border border-border px-4 py-3">
            <p className="text-xs font-mono uppercase tracking-wide text-fg-tertiary mb-1">Deposited</p>
            <p className="text-fg font-bold font-mono tabular">{fmt(vault.totalDeposited)}</p>
          </div>
          <div className="bg-subtle border border-border px-4 py-3">
            <p className="text-xs font-mono uppercase tracking-wide text-fg-tertiary mb-1">Locked</p>
            <p className="text-warning-600 font-bold font-mono tabular">{fmt(vault.totalLocked)}</p>
          </div>
          <div className="bg-subtle border border-border px-4 py-3">
            <p className="text-xs font-mono uppercase tracking-wide text-fg-tertiary mb-1">Available</p>
            <p className={`font-bold font-mono tabular ${vault.status === 'FROZEN' ? 'text-error-500' : 'text-success-600'}`}>
              {vault.status === 'FROZEN' ? '$0 (frozen)' : fmt(vault.available)}
            </p>
          </div>
          <div className="bg-subtle border border-border px-4 py-3">
            <p className="text-xs font-mono uppercase tracking-wide text-fg-tertiary mb-1">Escrows</p>
            <p className="text-brand-600 font-bold font-mono tabular">{vault.activeEscrows}</p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-fg-tertiary">
            Chain: <span className="text-fg-secondary font-semibold">Base Sepolia (84532)</span>
          </p>
          {vault.status === 'ACTIVE' ? (
            <button onClick={() => setModal({ action: 'freeze' })} className="bg-error-500 hover:bg-error-600 text-white text-xs px-5 py-2.5 font-semibold transition-colors">
              Emergency Freeze
            </button>
          ) : (
            <button onClick={() => setModal({ action: 'unfreeze' })} className="border border-border-strong text-fg-secondary hover:text-fg text-xs px-5 py-2.5 font-semibold hover:bg-subtle transition-colors">
              Unfreeze Vault
            </button>
          )}
        </div>
      </div>

      {/* Explainer */}
      <div className="bg-subtle border border-border p-4 text-xs text-fg-tertiary space-y-1">
        <p className="font-semibold text-fg-secondary">Vault isolation:</p>
        <p>Each vault&apos;s liquidity is ring-fenced. Data refreshes every 10s from on-chain state.</p>
      </div>

      {modal && (
        <ConfirmModal vaultName={vault.corridorName} action={modal.action} onConfirm={confirmAction} onCancel={() => setModal(null)} />
      )}
    </div>
  );
}
