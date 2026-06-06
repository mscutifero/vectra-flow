'use client';

import { motion } from 'framer-motion';

const FLAGS: Record<string, string> = {
  CO: '🇨🇴',
  HK: '🇭🇰',
  CN: '🇨🇳',
  BR: '🇧🇷',
  MX: '🇲🇽',
  US: '🇺🇸',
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
    CLEAR: { label: 'GO ✓', bg: 'bg-green-900', border: 'border-green-500', text: 'text-green-400' },
    ACTION_REQUIRED: { label: 'HOLD ⚠', bg: 'bg-amber-900', border: 'border-amber-500', text: 'text-amber-400' },
    BLOCKED: { label: 'BLOCK ✗', bg: 'bg-red-900', border: 'border-red-500', text: 'text-red-400' },
  }[status];

  return (
    <div className={`inline-flex items-center px-6 py-3 rounded-full border-2 ${config.bg} ${config.border}`}>
      <span className={`text-2xl font-bold tracking-wider ${config.text}`}>{config.label}</span>
    </div>
  );
}

function ObligationCard({ ob }: { ob: Obligation }) {
  const isPassed = ob.status === 'passed' || ob.status === 'auto-filed' || ob.status === 'compliant';
  const isBlocked = ob.status === 'blocked' || ob.status === 'failed';

  const icon = isBlocked ? '✗' : isPassed ? '✓' : '⚠';
  const colorClass = isBlocked
    ? 'border-red-700 bg-red-950 text-red-300'
    : isPassed
    ? 'border-green-700 bg-green-950 text-green-300'
    : 'border-amber-700 bg-amber-950 text-amber-300';

  return (
    <div className={`border rounded px-3 py-2 text-xs ${colorClass}`}>
      <span className="font-bold mr-1">{icon}</span>
      {ob.requirement}
      <span className="text-gray-500 ml-1 text-xs">({ob.status})</span>
    </div>
  );
}

function RiskMeter({ score }: { score: number }) {
  const color =
    score < 40 ? 'bg-green-500' : score < 70 ? 'bg-amber-500' : 'bg-red-500';
  const label =
    score < 40 ? 'Low Risk' : score < 70 ? 'Medium Risk' : 'High Risk';

  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-gray-500 w-16">Risk Score</span>
      <div className="flex-1 bg-gray-800 rounded-full h-2">
        <div
          className={`h-2 rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${Math.min(100, score)}%` }}
        />
      </div>
      <span className="text-xs text-gray-400 w-24 text-right">
        {score}/100 — {label}
      </span>
    </div>
  );
}

function SkeletonPulse() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-6 bg-gray-800 rounded w-1/2" />
      <div className="h-16 bg-gray-800 rounded w-40 mx-auto" />
      <div className="flex gap-4 justify-center">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-20 w-28 bg-gray-800 rounded" />
        ))}
      </div>
      <div className="h-24 bg-gray-800 rounded" />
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
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <SkeletonPulse />
      </div>
    );
  }

  const byJurisdiction = corridor.reduce<Record<string, Obligation[]>>((acc, jur) => {
    acc[jur] = obligations.filter((o) => o.jurisdiction === jur);
    return acc;
  }, {});

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-6">
      {/* Header banner */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-400 font-mono">
          <span className="text-blue-400 font-semibold">{corridor.length} jurisdictions</span>
          {' · '}
          <span className="text-white font-semibold">{policyCount} policy obligations</span>
          {' · '}
          <span className="text-purple-400">AI-harmonized</span>
        </div>
        <div className="text-xs text-gray-600 font-mono">HKTE Hackathon 2026</div>
      </div>

      {/* Status badge */}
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
              <div className="bg-gray-800 border border-gray-700 rounded-lg px-5 py-3 text-center">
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
                <div className="w-8 h-0.5 bg-blue-600" />
                <div className="text-blue-400 text-lg -ml-1">▶</div>
              </motion.div>
            )}
          </div>
        ))}
      </div>

      {/* Obligations grid */}
      <div>
        <h3 className="text-xs text-gray-500 uppercase tracking-wider mb-3 font-semibold">
          Compliance Obligations
        </h3>
        <div className="grid grid-cols-3 gap-4">
          {corridor.map((code) => (
            <div key={code} className="space-y-2">
              <div className="flex items-center gap-1 mb-2">
                <span className="text-base">{FLAGS[code] ?? '🌐'}</span>
                <span className="text-xs font-semibold text-gray-300">{code}</span>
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
          <h3 className="text-xs text-gray-500 uppercase tracking-wider mb-2 font-semibold">
            Decision Reasons
          </h3>
          <div className="flex flex-wrap gap-2">
            {decisionReasons.map((reason, i) => (
              <span
                key={i}
                className="bg-gray-800 border border-gray-700 text-gray-300 text-xs px-3 py-1 rounded-full"
              >
                {reason}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Risk score meter */}
      <RiskMeter score={riskScore} />
    </div>
  );
}
