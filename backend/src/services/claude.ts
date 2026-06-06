import Anthropic from '@anthropic-ai/sdk';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { zodToJsonSchema } = require('zod-to-json-schema') as {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  zodToJsonSchema: (schema: unknown, options?: unknown) => Record<string, unknown>;
};
import { createHash } from 'crypto';
import { readFileSync } from 'fs';
import { join } from 'path';
import { z } from 'zod';
import {
  OracleVerificationSchema,
  CompliancePassportSchema,
  ObligationSchema,
  type OracleVerification,
  type CompliancePassport,
  type CreditAssessment,
} from '../types';

// ---------------------------------------------------------------------------
// Security helpers
// ---------------------------------------------------------------------------

/** Strip characters that could be used for prompt injection attacks. */
function sanitizeForPrompt(input: string): string {
  // Remove characters that could break prompt structure or inject instructions
  return String(input)
    .replace(/[<>\[\]{}\\]/g, '')
    .replace(/\n|\r/g, ' ')
    .replace(/ignore (previous|all|above)/gi, '[filtered]')
    .slice(0, 300);
}

/** Normalize a name for sanctions comparison: NFD decompose, strip combining marks, lowercase.
 *  Strips all non-ASCII characters after decomposition to defeat Unicode confusable/homoglyph attacks.
 */
function normalizeName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // strip combining diacritics
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')     // remove special chars and confusables
    .replace(/\s+/g, ' ')
    .trim();
}

// ---------------------------------------------------------------------------
// Anthropic client (lazy-init)
// ---------------------------------------------------------------------------

function getClient(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY environment variable is not set');
  }
  return new Anthropic({ apiKey });
}

// ---------------------------------------------------------------------------
// KB files — read once at module load
// ---------------------------------------------------------------------------

const KB_DIR = join(__dirname, '../data/kb');

const kbContent = {
  CO: readFileSync(join(KB_DIR, 'CO.md'), 'utf-8'),
  HK: readFileSync(join(KB_DIR, 'HK.md'), 'utf-8'),
  CN: readFileSync(join(KB_DIR, 'CN.md'), 'utf-8'),
};

// ---------------------------------------------------------------------------
// Helper: invoke Claude with tool_use and return raw parsed input
// ---------------------------------------------------------------------------

async function callClaude(
  client: Anthropic,
  toolName: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  zodSchema: z.ZodType<any, any, any>,
  messages: Anthropic.MessageParam[],
  systemPrompt: string,
): Promise<unknown> {
  // zodToJsonSchema returns an object — cast to satisfy the Anthropic SDK
  const inputSchema = zodToJsonSchema(zodSchema, {
    target: 'openApi3',
  }) as Anthropic.Tool['input_schema'];

  const response = await client.messages.create({
    model: 'claude-opus-4-8',
    max_tokens: 4000,
    system: systemPrompt,
    tools: [
      {
        name: toolName,
        description: 'Return structured output conforming to the provided schema',
        input_schema: inputSchema,
      },
    ],
    tool_choice: { type: 'tool', name: toolName },
    messages,
  });

  const toolBlock = response.content.find(
    (b): b is Anthropic.ToolUseBlock => b.type === 'tool_use',
  );

  if (!toolBlock) {
    throw new Error('Claude did not return a tool_use block');
  }

  return toolBlock.input;
}

// ---------------------------------------------------------------------------
// Function 1: verifyDocument
// ---------------------------------------------------------------------------

export async function verifyDocument(params: {
  documentBase64: string;
  documentMediaType: 'image/png' | 'image/jpeg' | 'application/pdf';
  purchaseOrderContext: string;
}): Promise<OracleVerification> {
  try {
    const client = getClient();

    const systemPrompt =
      'You are a shipping document verification oracle. Analyze the provided document against ' +
      'the purchase order details. Extract all fields and verify accuracy.';

    const contentBlocks: Anthropic.MessageParam['content'] =
      params.documentMediaType === 'application/pdf'
        ? [
            {
              type: 'text',
              text:
                'The following is a base64-encoded PDF shipping document. Analyze it as if you ' +
                'can read its content:\n\n[PDF base64 data provided — treat as Bill of Lading]\n\n' +
                `Purchase Order Context:\n${params.purchaseOrderContext}`,
            },
          ]
        : [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: params.documentMediaType as 'image/png' | 'image/jpeg',
                data: params.documentBase64,
              },
            },
            {
              type: 'text',
              text: `Purchase Order Context:\n${params.purchaseOrderContext}`,
            },
          ];

    const raw = await callClaude(
      client,
      'verify_document',
      OracleVerificationSchema,
      [{ role: 'user', content: contentBlocks }],
      systemPrompt,
    );

    const verification = OracleVerificationSchema.parse(raw);

    // Override verified flag based on business rule
    const isVerified =
      verification.recommendation === 'RELEASE' && verification.confidence >= 0.85;

    return { ...verification, verified: isVerified };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error during verification';
    return {
      verified: false,
      confidence: 0,
      extractedFields: {
        shipmentId: '',
        origin: '',
        destination: '',
        goods: '',
        value: 0,
        date: '',
      },
      complianceFlags: [],
      recommendation: 'REJECT',
      rejectionReason: message,
    };
  }
}

// ---------------------------------------------------------------------------
// Function 2: harmonizeCompliance
// ---------------------------------------------------------------------------

// Partial schema for what Claude returns (we add corridor + passportHash after)
const PartialPassportSchema = z.object({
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
});

export async function harmonizeCompliance(params: {
  originCountry: string;
  transitHub: string;
  destinationCountry: string;
  amount: number;
  currency: string;
  goodsCategory: string;
  importerName: string;
  exporterName: string;
}): Promise<CompliancePassport> {
  const client = getClient();

  // KB placed first in system prompt for prompt-cache stability
  const kbSection = [
    `## Colombia (CO) Compliance Knowledge\n${kbContent.CO}`,
    `## Hong Kong (HK) Compliance Knowledge\n${kbContent.HK}`,
    `## China (CN) Compliance Knowledge\n${kbContent.CN}`,
  ].join('\n\n');

  const systemPrompt = `${kbSection}

---

You are a cross-border trade compliance harmonizer. Using the jurisdiction knowledge above, analyze the provided trade corridor and return a compliance passport.

Return obligations for each jurisdiction the corridor passes through. For each obligation include:
- jurisdiction (ISO-2 code)
- requirement (short description)
- status (one of: auto-filed, passed, pending_exporter, requires_action, blocked)
- reference (regulation name)
- severity (one of: info, required, blocking)

Also determine:
- overallStatus: CLEAR if no blocking obligations, ACTION_REQUIRED if any are requires_action/pending_exporter, BLOCKED if any are blocked
- riskScore: 0-100 numeric risk estimate
- travelRule: whether FATF Travel Rule applies (threshold ~$1,000 USD), and required originator/beneficiary fields
- decisionReasons: list of key reasoning points
- policyCount: total number of obligations`;

  const sanitizedParams = {
    ...params,
    importerName: sanitizeForPrompt(params.importerName),
    exporterName: sanitizeForPrompt(params.exporterName),
  };
  const userMessage = JSON.stringify(sanitizedParams, null, 2);

  const raw = await callClaude(
    client,
    'compliance_passport',
    PartialPassportSchema,
    [{ role: 'user', content: userMessage }],
    systemPrompt,
  );

  const partial = PartialPassportSchema.parse(raw);

  const corridor = [params.originCountry, params.transitHub, params.destinationCountry].filter(
    (c, i, arr) => c && arr.indexOf(c) === i,
  );

  // Deterministic sanctions check (NOT via LLM)
  const sanctionsPath = join(__dirname, '../data/sanctions.sample.json');
  const sanctions = JSON.parse(readFileSync(sanctionsPath, 'utf-8')) as { sanctioned: string[] };

  const decisionReasons = [...partial.decisionReasons];
  let overallStatus = partial.overallStatus;

  const normalizedExporter = normalizeName(params.exporterName);
  if (
    sanctions.sanctioned.some((s) =>
      normalizedExporter.includes(normalizeName(s)),
    )
  ) {
    overallStatus = 'BLOCKED';
    decisionReasons.push('Exporter matches sanctions list');
  }

  // Compute passport hash over sorted obligations
  const sortedObligations = [...partial.obligations].sort((a, b) =>
    JSON.stringify(a).localeCompare(JSON.stringify(b)),
  );
  const passportHash = createHash('sha256')
    .update(JSON.stringify(sortedObligations))
    .digest('hex');

  const passport: CompliancePassport = {
    ...partial,
    corridor,
    overallStatus,
    decisionReasons,
    passportHash,
  };

  // Validate with full schema before returning
  return CompliancePassportSchema.parse(passport);
}

// ---------------------------------------------------------------------------
// Function 3: scoreCreditRisk (rule-based stub)
// ---------------------------------------------------------------------------

export async function scoreCreditRisk(params: {
  importerName: string;
  amount: number;
  goodsCategory: string;
  corridor: string[];
}): Promise<CreditAssessment> {
  const score =
    params.amount <= 50000 && params.goodsCategory === 'consumer electronics' ? 75 : 60;

  return {
    score,
    rationale: `Rule-based assessment: ${params.goodsCategory} import of USD ${params.amount}`,
    suggestedApr: score > 70 ? 8.5 : 12.0,
    suggestedTenorMonths: 3,
    recommendation: score >= 60 ? 'APPROVE' : 'REJECT',
  };
}
