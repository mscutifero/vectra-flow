import { Router, Request, Response } from 'express';
import { createHash } from 'crypto';
import { tradeStore } from '../server';
import { type Trade, type Obligation } from '../types';

const router = Router();

// GET /api/regulator/lookup — missing param → 400
router.get('/lookup', (_req: Request, res: Response) => {
  res.status(400).json({ error: 'Missing txHash parameter. Use /lookup/:txHash' });
});

// GET /api/regulator/lookup/:txHash
router.get('/lookup/:txHash', (req: Request, res: Response) => {
  const { txHash } = req.params;

  // Search all trades for a matching tx hash
  let foundTrade: Trade | undefined;
  for (const entry of tradeStore.values()) {
    const trade = entry as Trade;
    const hashes = trade.txHashes ?? {};
    if (
      hashes.createTx === txHash ||
      hashes.fundTx === txHash ||
      hashes.releaseTx === txHash ||
      hashes.refundTx === txHash
    ) {
      foundTrade = trade;
      break;
    }
  }

  if (!foundTrade) {
    res.status(404).json({ error: 'Transaction not found' });
    return;
  }

  const passport = foundTrade.passport;

  // Verify passport hash integrity
  let intact = false;
  if (passport && passport.passportHash && passport.obligations) {
    const sortedObligations = [...passport.obligations].sort((a, b) =>
      JSON.stringify(a).localeCompare(JSON.stringify(b)),
    );
    const recomputedHash = createHash('sha256')
      .update(JSON.stringify(sortedObligations))
      .digest('hex');
    intact = recomputedHash === passport.passportHash;
  }

  const obligations: Array<{
    jurisdiction: string;
    requirement: string;
    status: string;
    severity: string;
  }> = (passport?.obligations ?? []).map((o: Obligation) => ({
    jurisdiction: o.jurisdiction,
    requirement: o.requirement,
    status: o.status,
    severity: o.severity,
  }));

  const response = {
    intact,
    txHash,
    decision: (passport?.overallStatus ?? 'ACTION_REQUIRED') as
      | 'CLEAR'
      | 'ACTION_REQUIRED'
      | 'BLOCKED',
    corridor: foundTrade.corridor,
    policyCount: passport?.policyCount ?? 0,
    riskScore: passport?.riskScore ?? 0,
    passportHash: passport?.passportHash ?? '',
    obligations,
    escrowState: foundTrade.escrowState,
    message: intact ? 'Compliance trail intact ✓' : 'Compliance trail could not be verified',
  };

  res.json(response);
});

export default router;
