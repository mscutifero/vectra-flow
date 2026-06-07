'use client';

const FLAGS: Record<string, string> = {
  AR: '🇦🇷', BO: '🇧🇴', BR: '🇧🇷', CL: '🇨🇱', CO: '🇨🇴',
  CR: '🇨🇷', CU: '🇨🇺', DO: '🇩🇴', EC: '🇪🇨', SV: '🇸🇻',
  GT: '🇬🇹', HN: '🇭🇳', MX: '🇲🇽', NI: '🇳🇮', PA: '🇵🇦',
  PY: '🇵🇾', PE: '🇵🇪', PR: '🇵🇷', UY: '🇺🇾', VE: '🇻🇪',
  CN: '🇨🇳', HK: '🇭🇰', TW: '🇹🇼', JP: '🇯🇵', KR: '🇰🇷',
  VN: '🇻🇳', TH: '🇹🇭', MY: '🇲🇾', SG: '🇸🇬', IN: '🇮🇳',
  ID: '🇮🇩', PH: '🇵🇭',
};

const ROLES: Record<number, string> = { 0: 'ORIGIN', 1: 'HUB', 2: 'DESTINATION' };

interface Obligation {
  jurisdiction: string;
  requirement: string;
  status: string;
  severity: string;
}

export interface JourneyMapProps {
  corridor: string[];
  obligations: Obligation[];
  policyCount: number;
  overallStatus: 'CLEAR' | 'ACTION_REQUIRED' | 'BLOCKED';
  decisionReasons: string[];
  riskScore: number;
  isLoading?: boolean;
}

function StatusBadge({ status }: { status: JourneyMapProps['overallStatus'] }) {
  const config = {
    CLEAR: { label: 'CLEAR', bg: 'bg-success-50', border: 'border-success-500', text: 'text-success-600' },
    ACTION_REQUIRED: { label: 'HOLD', bg: 'bg-warning-50', border: 'border-warning-500', text: 'text-warning-600' },
    BLOCKED: { label: 'BLOCKED', bg: 'bg-error-50', border: 'border-error-500', text: 'text-error-600' },
  }[status];

  return (
    <div className={`inline-flex items-center px-6 py-3 border ${config.bg} ${config.border}`}>
      <span className={`text-xl font-bold tracking-wider font-mono ${config.text}`}>{config.label}</span>
    </div>
  );
}

function ObligationCard({ ob }: { ob: Obligation }) {
  const isPassed = ob.status === 'passed' || ob.status === 'auto-filed' || ob.status === 'compliant';
  const isBlocked = ob.status === 'blocked' || ob.status === 'failed';

  const colorClass = isBlocked
    ? 'border-error-500 bg-error-50 text-error-600'
    : isPassed
    ? 'border-success-500 bg-success-50 text-success-600'
    : 'border-warning-500 bg-warning-50 text-warning-600';

  const icon = isBlocked ? '✗' : isPassed ? '✓' : '⚠';

  return (
    <div className={`border px-3 py-2 text-xs ${colorClass}`}>
      <span className="font-bold mr-1">{icon}</span>
      {ob.requirement}
      <span className="opacity-50 ml-1">({ob.status})</span>
    </div>
  );
}

function RiskMeter({ score }: { score: number }) {
  const color = score < 40 ? 'bg-success-500' : score < 70 ? 'bg-warning-500' : 'bg-error-500';
  const label = score < 40 ? 'Low Risk' : score < 70 ? 'Medium Risk' : 'High Risk';

  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-fg-tertiary font-semibold w-16">Risk</span>
      <div className="flex-1 bg-muted h-2.5">
        <div className={`h-2.5 transition-all duration-700 ${color}`} style={{ width: `${Math.min(100, score)}%` }} />
      </div>
      <span className="text-xs text-fg-secondary w-28 text-right font-mono">{score}/100 — {label}</span>
    </div>
  );
}

export default function JourneyMap({
  corridor, obligations, policyCount, overallStatus, decisionReasons, riskScore, isLoading,
}: JourneyMapProps) {
  if (isLoading) {
    return (
      <div className="bg-surface border border-border p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-muted w-1/2" />
          <div className="h-16 bg-muted w-40 mx-auto" />
          <div className="flex gap-4 justify-center">
            {[0, 1, 2].map((i) => <div key={i} className="h-20 w-28 bg-muted" />)}
          </div>
        </div>
      </div>
    );
  }

  const byJurisdiction = corridor.reduce<Record<string, Obligation[]>>((acc, jur) => {
    acc[jur] = obligations.filter((o) => o.jurisdiction === jur);
    return acc;
  }, {});

  return (
    <div className="bg-surface border border-border p-6 space-y-6 shadow-xs">
      <div className="flex items-center justify-between">
        <div className="text-sm text-fg-secondary font-mono">
          <span className="text-brand-600 font-semibold">{corridor.length} jurisdictions</span>
          {' · '}
          <span className="text-fg font-semibold">{policyCount} obligations</span>
          {' · '}
          <span className="text-success-600">AI-harmonized</span>
        </div>
      </div>

      <div className="flex justify-center">
        <StatusBadge status={overallStatus} />
      </div>

      <div className="flex items-center justify-center gap-2">
        {corridor.map((code, i) => (
          <div key={code} className="flex items-center gap-2">
            <div className="flex flex-col items-center">
              <div className="border border-border bg-surface px-5 py-3 text-center">
                <div className="text-2xl mb-1">{FLAGS[code] ?? '🌐'}</div>
                <div className="text-fg font-bold text-sm">{code}</div>
                <div className="text-fg-tertiary text-xs mt-0.5 font-mono">{ROLES[i] ?? 'TRANSIT'}</div>
              </div>
            </div>
            {i < corridor.length - 1 && (
              <div className="flex items-center">
                <div className="w-8 h-0.5 bg-brand-500" />
                <div className="text-brand-500 text-lg -ml-1">▶</div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div>
        <h3 className="text-xs font-mono uppercase tracking-widest text-fg-tertiary mb-3 font-medium">Compliance Obligations</h3>
        <div className="grid grid-cols-3 gap-4">
          {corridor.map((code) => (
            <div key={code} className="space-y-2">
              <div className="flex items-center gap-1.5 mb-2">
                <span className="text-base">{FLAGS[code] ?? '🌐'}</span>
                <span className="text-xs font-bold text-fg">{code}</span>
              </div>
              {(byJurisdiction[code]?.length ?? 0) > 0 ? (
                byJurisdiction[code].map((ob, j) => <ObligationCard key={j} ob={ob} />)
              ) : (
                <div className="text-xs text-fg-tertiary italic">No obligations</div>
              )}
            </div>
          ))}
        </div>
      </div>

      {decisionReasons.length > 0 && (
        <div>
          <h3 className="text-xs font-mono uppercase tracking-widest text-fg-tertiary mb-2 font-medium">Decision Reasons</h3>
          <div className="flex flex-wrap gap-2">
            {decisionReasons.map((reason, i) => (
              <span key={i} className="bg-subtle border border-border text-fg-secondary text-xs px-3 py-1.5">{reason}</span>
            ))}
          </div>
        </div>
      )}

      <RiskMeter score={riskScore} />
    </div>
  );
}
