'use client';

import { motion } from 'framer-motion';

const FLAGS: Record<string, string> = {
  AR: '🇦🇷', BO: '🇧🇴', BR: '🇧🇷', CL: '🇨🇱', CO: '🇨🇴',
  CR: '🇨🇷', CU: '🇨🇺', DO: '🇩🇴', EC: '🇪🇨', SV: '🇸🇻',
  GT: '🇬🇹', HN: '🇭🇳', MX: '🇲🇽', NI: '🇳🇮', PA: '🇵🇦',
  PY: '🇵🇾', PE: '🇵🇪', PR: '🇵🇷', UY: '🇺🇾', VE: '🇻🇪',
  CN: '🇨🇳', HK: '🇭🇰', TW: '🇹🇼', JP: '🇯🇵', KR: '🇰🇷',
  VN: '🇻🇳', TH: '🇹🇭', MY: '🇲🇾', SG: '🇸🇬', IN: '🇮🇳',
  ID: '🇮🇩', PH: '🇵🇭',
};

const ROLES: Record<number, string> = {
  0: 'ORIGIN',
  1: 'HUB',
  2: 'DESTINATION',
};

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
    CLEAR: { label: 'CLEAR', bg: 'bg-mint-400/10', border: 'border-mint-400/50', text: 'text-mint-400', shadow: 'shadow-glow-green' },
    ACTION_REQUIRED: { label: 'HOLD', bg: 'bg-amber-500/10', border: 'border-amber-500/50', text: 'text-amber-400', shadow: '' },
    BLOCKED: { label: 'BLOCKED', bg: 'bg-red-500/10', border: 'border-red-500/50', text: 'text-red-400', shadow: '' },
  }[status];

  return (
    <div className={`inline-flex items-center px-6 py-3 rounded-full border ${config.bg} ${config.border} ${config.shadow}`}>
      <span className={`text-xl font-extrabold tracking-wider ${config.text}`}>{config.label}</span>
    </div>
  );
}

function ObligationCard({ ob }: { ob: Obligation }) {
  const isPassed = ob.status === 'passed' || ob.status === 'auto-filed' || ob.status === 'compliant';
  const isBlocked = ob.status === 'blocked' || ob.status === 'failed';

  const colorClass = isBlocked
    ? 'border-red-500/30 bg-red-500/5 text-red-300'
    : isPassed
    ? 'border-mint-400/30 bg-mint-400/5 text-mint-400'
    : 'border-amber-500/30 bg-amber-500/5 text-amber-300';

  const icon = isBlocked ? '✗' : isPassed ? '✓' : '⚠';

  return (
    <div className={`border rounded-lg px-3 py-2 text-xs ${colorClass}`}>
      <span className="font-bold mr-1">{icon}</span>
      {ob.requirement}
      <span className="opacity-50 ml-1">({ob.status})</span>
    </div>
  );
}

function RiskMeter({ score }: { score: number }) {
  const color =
    score < 40 ? 'bg-mint-400' : score < 70 ? 'bg-amber-400' : 'bg-red-400';
  const glowColor =
    score < 40 ? 'shadow-glow-green' : '';
  const label =
    score < 40 ? 'Low Risk' : score < 70 ? 'Medium Risk' : 'High Risk';

  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-gray-500 font-semibold w-16">Risk</span>
      <div className={`flex-1 bg-navy-800 rounded-full h-2.5 ${glowColor}`}>
        <div
          className={`h-2.5 rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${Math.min(100, score)}%` }}
        />
      </div>
      <span className="text-xs text-gray-400 w-28 text-right font-mono">
        {score}/100 — {label}
      </span>
    </div>
  );
}

function SkeletonPulse() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-6 bg-teal-900 rounded w-1/2" />
      <div className="h-16 bg-teal-900 rounded w-40 mx-auto" />
      <div className="flex gap-4 justify-center">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-20 w-28 bg-teal-900 rounded-lg" />
        ))}
      </div>
      <div className="h-24 bg-teal-900 rounded" />
    </div>
  );
}

export default function JourneyMap({
  corridor,
  obligations,
  policyCount,
  overallStatus,
  decisionReasons,
  riskScore,
  isLoading,
}: JourneyMapProps) {
  if (isLoading) {
    return (
      <div className="glass border border-teal-800/40 rounded-2xl p-6">
        <SkeletonPulse />
      </div>
    );
  }

  const byJurisdiction = corridor.reduce<Record<string, Obligation[]>>((acc, jur) => {
    acc[jur] = obligations.filter((o) => o.jurisdiction === jur);
    return acc;
  }, {});

  return (
    <div className="glass border border-teal-800/40 rounded-2xl p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-400 font-mono">
          <span className="text-cyan-400 font-semibold">{corridor.length} jurisdictions</span>
          {' · '}
          <span className="text-white font-semibold">{policyCount} obligations</span>
          {' · '}
          <span className="text-mint-400">AI-harmonized</span>
        </div>
      </div>

      {/* Status */}
      <div className="flex justify-center">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.4, type: 'spring' }}
        >
          <StatusBadge status={overallStatus} />
        </motion.div>
      </div>

      {/* Corridor path */}
      <div className="flex items-center justify-center gap-2">
        {corridor.map((code, i) => (
          <div key={code} className="flex items-center gap-2">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.2, duration: 0.3 }}
              className="flex flex-col items-center"
            >
              <div className="glass border border-teal-700/60 rounded-xl px-5 py-3 text-center hover:-translate-y-0.5 transition-all duration-200">
                <div className="text-2xl mb-1">{FLAGS[code] ?? '🌐'}</div>
                <div className="text-white font-bold text-sm">{code}</div>
                <div className="text-gray-500 text-xs mt-0.5 font-mono">
                  {ROLES[i] ?? 'TRANSIT'}
                </div>
              </div>
            </motion.div>
            {i < corridor.length - 1 && (
              <motion.div
                initial={{ opacity: 0, scaleX: 0 }}
                animate={{ opacity: 1, scaleX: 1 }}
                transition={{ delay: i * 0.2 + 0.15, duration: 0.25 }}
                className="flex items-center"
              >
                <div className="w-8 h-0.5 bg-gradient-to-r from-cyan-400 to-mint-400" />
                <div className="text-cyan-400 text-lg -ml-1">▶</div>
              </motion.div>
            )}
          </div>
        ))}
      </div>

      {/* Obligations */}
      <div>
        <h3 className="text-xs text-gray-500 uppercase tracking-wider mb-3 font-bold">
          Compliance Obligations
        </h3>
        <div className="grid grid-cols-3 gap-4">
          {corridor.map((code) => (
            <div key={code} className="space-y-2">
              <div className="flex items-center gap-1.5 mb-2">
                <span className="text-base">{FLAGS[code] ?? '🌐'}</span>
                <span className="text-xs font-bold text-gray-300">{code}</span>
              </div>
              {(byJurisdiction[code]?.length ?? 0) > 0 ? (
                byJurisdiction[code].map((ob, j) => (
                  <ObligationCard key={j} ob={ob} />
                ))
              ) : (
                <div className="text-xs text-gray-600 italic">No obligations</div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Decision reasons */}
      {decisionReasons.length > 0 && (
        <div>
          <h3 className="text-xs text-gray-500 uppercase tracking-wider mb-2 font-bold">
            Decision Reasons
          </h3>
          <div className="flex flex-wrap gap-2">
            {decisionReasons.map((reason, i) => (
              <span
                key={i}
                className="bg-teal-900/50 border border-teal-700/40 text-gray-300 text-xs px-3 py-1.5 rounded-full"
              >
                {reason}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Risk meter */}
      <RiskMeter score={riskScore} />
    </div>
  );
}
