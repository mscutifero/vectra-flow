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

const kbCache: Record<string, string> = {};

function loadKb(countryCode: string): string {
  if (kbCache[countryCode]) return kbCache[countryCode];
  const filePath = join(KB_DIR, `${countryCode.toUpperCase()}.md`);
  try {
    const content = readFileSync(filePath, 'utf-8');
    kbCache[countryCode] = content;
    return content;
  } catch {
    return '';
  }
}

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

    // The document is sent to Claude vision so it can actually read the page:
    // PDFs go in a `document` block (base64, GA — no beta header needed), images
    // in an `image` block. We pin to the model's native multimodal support so the
    // oracle extracts real fields rather than echoing the PO context back.
    const documentBlock =
      params.documentMediaType === 'application/pdf'
        ? {
            type: 'document',
            source: {
              type: 'base64',
              media_type: 'application/pdf',
              data: params.documentBase64,
            },
          }
        : {
            type: 'image',
            source: {
              type: 'base64',
              media_type: params.documentMediaType,
              data: params.documentBase64,
            },
          };

    // The `document` content block isn't in this SDK version's param types yet,
    // but the Messages API accepts it on anthropic-version 2023-06-01 — cast through.
    const contentBlocks = [
      documentBlock,
      {
        type: 'text',
        text:
          'Read the attached shipping document (Bill of Lading) and extract its fields. ' +
          'Compare them against the purchase order below and decide whether to release escrow.\n\n' +
          `Purchase Order Context:\n${params.purchaseOrderContext}`,
      },
    ] as unknown as Anthropic.MessageParam['content'];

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

  // Load KB dynamically for all jurisdictions in the corridor
  const jurisdictions = [params.originCountry, params.transitHub, params.destinationCountry]
    .filter((c, i, arr) => c && arr.indexOf(c) === i);

  const kbSection = jurisdictions
    .map((code) => {
      const content = loadKb(code);
      return content ? `## ${code} Compliance Knowledge\n${content}` : '';
    })
    .filter(Boolean)
    .join('\n\n');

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

  // Deterministic sanctions check against OFAC SDN list (NOT via LLM)
  const sanctionsPath = join(__dirname, '../data/sanctions-ofac.json');
  const sanctionsList = JSON.parse(readFileSync(sanctionsPath, 'utf-8')) as string[];

  const decisionReasons = [...partial.decisionReasons];
  let overallStatus = partial.overallStatus;

  const normalizedExporter = normalizeName(params.exporterName);
  const normalizedImporter = normalizeName(params.importerName);

  // Match requires the full normalized query to equal a sanctions entry,
  // or the sanctions entry to be fully contained in the query (for entity names within longer strings).
  // Minimum 6 chars to avoid partial-name false positives.
  function isSanctionsMatch(query: string, entry: string): boolean {
    if (query === entry) return true;
    if (entry.length >= 6 && query.includes(entry)) return true;
    if (query.length >= 6 && entry.includes(query)) return true;
    return false;
  }

  const isExporterSanctioned = sanctionsList.some((s) =>
    isSanctionsMatch(normalizedExporter, normalizeName(s)),
  );
  const isImporterSanctioned = sanctionsList.some((s) =>
    isSanctionsMatch(normalizedImporter, normalizeName(s)),
  );

  if (isExporterSanctioned) {
    overallStatus = 'BLOCKED';
    decisionReasons.push('Exporter matches OFAC SDN sanctions list');
  }
  if (isImporterSanctioned) {
    overallStatus = 'BLOCKED';
    decisionReasons.push('Importer matches OFAC SDN sanctions list');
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
// Function 3: scoreCreditRisk (Claude-powered)
// ---------------------------------------------------------------------------

export async function scoreCreditRisk(params: {
  importerName: string;
  amount: number;
  goodsCategory: string;
  corridor: string[];
}): Promise<CreditAssessment> {
  const client = new Anthropic();

  const corridorStr = params.corridor.join(' → ');
  const prompt = `You are a trade finance credit analyst. Assess the credit risk for this trade:

- Importer: ${sanitizeForPrompt(params.importerName)}
- Amount: USD ${params.amount}
- Goods: ${sanitizeForPrompt(params.goodsCategory)}
- Corridor: ${corridorStr}

Provide a credit risk assessment as JSON with exactly these fields:
- score: number 0-100 (higher = less risky, 75+ is good, below 50 is high risk)
- rationale: string explaining your assessment (2-3 sentences)
- suggestedApr: number (annual percentage rate for financing, typically 6-18%)
- suggestedTenorMonths: number (repayment period, typically 1-6 months)
- recommendation: one of "APPROVE", "APPROVE_WITH_CONDITIONS", "REJECT"

Consider: trade amount relative to typical SME trade finance, goods liquidity/resale value, corridor risk factors (political stability, FX volatility, trade restrictions), and importer profile.

Return ONLY valid JSON, no markdown.`;

  const response = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 500,
    messages: [{ role: 'user', content: prompt }],
  });

  const text = response.content[0].type === 'text' ? response.content[0].text : '';
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Credit scoring: failed to parse Claude response');
  }

  const parsed = JSON.parse(jsonMatch[0]);
  return {
    score: Math.max(0, Math.min(100, Number(parsed.score))),
    rationale: String(parsed.rationale),
    suggestedApr: Number(parsed.suggestedApr),
    suggestedTenorMonths: Number(parsed.suggestedTenorMonths),
    recommendation: parsed.recommendation === 'REJECT' ? 'REJECT'
      : parsed.recommendation === 'APPROVE_WITH_CONDITIONS' ? 'APPROVE_WITH_CONDITIONS'
      : 'APPROVE',
  };
}

// ---------------------------------------------------------------------------
// Function 4: screenSanctions (standalone OFAC screening)
// ---------------------------------------------------------------------------

export interface SanctionsScreenResult {
  clear: boolean;
  entities: Array<{ name: string; sanctioned: boolean; matchedEntry?: string }>;
}

export function screenSanctions(names: string[]): SanctionsScreenResult {
  const sanctionsPath = join(__dirname, '../data/sanctions-ofac.json');
  const sanctionsList = JSON.parse(readFileSync(sanctionsPath, 'utf-8')) as string[];

  function isSanctionsMatch(query: string, entry: string): boolean {
    if (query === entry) return true;
    if (entry.length >= 6 && query.includes(entry)) return true;
    if (query.length >= 6 && entry.includes(query)) return true;
    return false;
  }

  const entities = names.map((name) => {
    const normalized = normalizeName(name);
    const match = sanctionsList.find((s) => isSanctionsMatch(normalized, normalizeName(s)));
    return {
      name,
      sanctioned: !!match,
      ...(match ? { matchedEntry: match } : {}),
    };
  });

  return {
    clear: entities.every((e) => !e.sanctioned),
    entities,
  };
}
