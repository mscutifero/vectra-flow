import RegulatorView from '@/components/RegulatorView';

export default function RegulatorPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">Regulator View</h1>
      <p className="text-gray-400 mb-6">
        HKMA / SFC compliance trail verification. Zero PII exposed.
      </p>
      <RegulatorView />
    </div>
  );
}
