import { Router, Request, Response } from 'express';
import { harmonizeCompliance, scoreCreditRisk } from '../services/claude';
import { tradeStore } from '../server';
import type { Trade } from '../types';

const router = Router();

/**
 * POST /api/compliance/harmonize
 *
 * Runs multi-jurisdiction compliance harmonization via Claude, applies a
 * deterministic sanctions check, and returns a CompliancePassport.
 *
 * Body:
 *   originCountry: string       — e.g. "CO"
 *   transitHub: string          — e.g. "HK"
 *   destinationCountry: string  — e.g. "CN"
 *   amount: number
 *   currency: string            — e.g. "USDC"
 *   goodsCategory: string
 *   importerName: string
 *   exporterName: string
 *   tradeId?: string            — optional: attach passport to existing trade
 *
 * Response:
 *   passport: CompliancePassport
 *   cached: boolean
 */
router.post('/harmonize', async (req: Request, res: Response): Promise<void> => {
  const {
    originCountry,
    transitHub,
    destinationCountry,
    amount,
    currency,
    goodsCategory,
    importerName,
    exporterName,
    tradeId,
  } = req.body as {
    originCountry?: string;
    transitHub?: string;
    destinationCountry?: string;
    amount?: number;
    currency?: string;
    goodsCategory?: string;
    importerName?: string;
    exporterName?: string;
    tradeId?: string;
  };

  if (
    !originCountry ||
    !transitHub ||
    !destinationCountry ||
    amount === undefined ||
    !currency ||
    !goodsCategory ||
    !importerName ||
    !exporterName
  ) {
    res.status(400).json({
      success: false,
      error:
        'Missing required fields: originCountry, transitHub, destinationCountry, amount, ' +
        'currency, goodsCategory, importerName, exporterName',
    });
    return;
  }

  try {
    const passport = await harmonizeCompliance({
      originCountry,
      transitHub,
      destinationCountry,
      amount: Number(amount),
      currency,
      goodsCategory,
      importerName,
      exporterName,
    });

    // Attach passport to existing trade if tradeId supplied
    if (tradeId) {
      const trade = tradeStore.get(tradeId) as Trade | undefined;
      if (trade) {
        const updatedTrade: Trade = { ...trade, passport };
        tradeStore.set(tradeId, updatedTrade);
      }
    }

    res.json({ passport, cached: false });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unexpected error';
    res.status(500).json({ success: false, error: message });
  }
});

/**
 * POST /api/compliance/credit-score
 *
 * Returns a rule-based credit risk assessment for a trade.
 *
 * Body:
 *   importerName: string
 *   amount: number
 *   goodsCategory: string
 *   corridor: string[]
 *   tradeId?: string   — optional: attach assessment to existing trade
 *
 * Response:
 *   assessment: CreditAssessment
 */
router.post('/credit-score', async (req: Request, res: Response): Promise<void> => {
  const { tradeId, importerName, amount, goodsCategory, corridor } = req.body as {
    tradeId?: string;
    importerName?: string;
    amount?: number;
    goodsCategory?: string;
    corridor?: string[];
    [key: string]: unknown;
  };

  if (!importerName || amount === undefined || !goodsCategory || !corridor) {
    res.status(400).json({
      success: false,
      error: 'Missing required fields: importerName, amount, goodsCategory, corridor',
    });
    return;
  }

  try {
    const assessment = await scoreCreditRisk({
      importerName,
      amount: Number(amount),
      goodsCategory,
      corridor: Array.isArray(corridor) ? corridor : [corridor],
    });

    // Attach assessment to existing trade if tradeId supplied
    if (tradeId) {
      const trade = tradeStore.get(tradeId) as Trade | undefined;
      if (trade) {
        const updatedTrade: Trade = { ...trade, creditAssessment: assessment };
        tradeStore.set(tradeId, updatedTrade);
      }
    }

    res.json({ assessment });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unexpected error';
    res.status(500).json({ success: false, error: message });
  }
});

export default router;
