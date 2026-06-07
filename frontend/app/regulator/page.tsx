import RegulatorView from '@/components/RegulatorView';

export default function RegulatorPage() {
  return (
    <div>
      <p className="text-xs font-mono font-medium uppercase tracking-widest text-fg-brand mb-2">Oversight</p>
      <h1 className="text-3xl font-bold tracking-tight text-fg mb-1">Regulator View</h1>
      <p className="text-fg-secondary mb-8 text-sm max-w-xl">
        HKMA / SFC compliance-trail verification. Paste any settlement hash to audit the obligation trail —
        with zero personal data exposed.
      </p>
      <RegulatorView />
    </div>
  );
}
