import RegulatorView from '@/components/RegulatorView';

export default function RegulatorPage() {
  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight mb-1">Regulator View</h1>
      <p className="text-gray-500 mb-8 text-sm">
        HKMA / SFC compliance trail verification. Zero PII exposed.
      </p>
      <RegulatorView />
    </div>
  );
}
