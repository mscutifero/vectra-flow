import { z } from 'zod';

// Compliance Passport (output from Claude Compliance Harmonizer)
export const ObligationSchema = z.object({
  jurisdiction: z.string(),
  requirement: z.string(),
  status: z.enum(['auto-filed', 'passed', 'pending_exporter', 'requires_action', 'blocked']),
  reference: z.string(),
  severity: z.enum(['info', 'required', 'blocking']),
});

export const CompliancePassportSchema = z.object({
  corridor: z.array(z.string()),      // e.g. ["CO", "HK", "CN"]
  obligations: z.array(ObligationSchema),
  policyCount: z.number(),
  overallStatus: z.enum(['CLEAR', 'ACTION_REQUIRED', 'BLOCKED']),
  decisionReasons: z.array(z.string()),
  riskScore: z.number().min(0).max(100),
  travelRule: z.object({
    applicable: z.boolean(),
    requiredOriginatorFields: z.array(z.string()),
    requiredBeneficiaryFields: z.array(z.string()),
  }),
  passportHash: z.string().optional(),  // added after generation
});

// Oracle Verification (output from Claude doc verifier)
export const OracleVerificationSchema = z.object({
  verified: z.boolean(),
  confidence: z.number().min(0).max(1),
  extractedFields: z.object({
    shipmentId: z.string(),
    origin: z.string(),
    destination: z.string(),
    goods: z.string(),
    value: z.number(),
    date: z.string(),
  }),
  complianceFlags: z.array(z.string()),
  recommendation: z.enum(['RELEASE', 'HOLD', 'REJECT']),
  rejectionReason: z.string().optional(),
});

// Credit Assessment
export const CreditAssessmentSchema = z.object({
  score: z.number().min(0).max(100),
  rationale: z.string(),
  suggestedApr: z.number(),
  suggestedTenorMonths: z.number(),
  recommendation: z.enum(['APPROVE', 'APPROVE_WITH_CONDITIONS', 'REJECT']),
});

// Trade (in-memory store)
export const TradeSchema = z.object({
  tradeId: z.string(),
  importer: z.string(),
  exporter: z.string(),
  amount: z.number(),   // USDC (human-readable, e.g. 4500)
  corridor: z.array(z.string()),
  goodsCategory: z.string(),
  mode: z.enum(['A', 'B']),
  passport: CompliancePassportSchema.optional(),
  creditAssessment: CreditAssessmentSchema.optional(),
  escrowState: z.enum(['PENDING', 'FUNDED', 'RELEASED', 'REFUNDED']).default('PENDING'),
  txHashes: z.object({
    createTx: z.string().optional(),
    fundTx: z.string().optional(),
    releaseTx: z.string().optional(),
    refundTx: z.string().optional(),
    passportHash: z.string().optional(),
    explorerUrl: z.string().optional(),
  }).default({}),
  createdAt: z.string(),  // ISO date
});

export type Obligation = z.infer<typeof ObligationSchema>;
export type CompliancePassport = z.infer<typeof CompliancePassportSchema>;
export type OracleVerification = z.infer<typeof OracleVerificationSchema>;
export type CreditAssessment = z.infer<typeof CreditAssessmentSchema>;
export type Trade = z.infer<typeof TradeSchema>;
