import { Router, Request, Response } from 'express';
import { harmonizeCompliance, scoreCreditRisk } from '../../services/claude';

const router = Router();

/**
 * POST /v1/compliance/harmonize
 *
 * Multi-jurisdiction AI compliance harmonization.
 * Analyzes trade corridors across origin → transit → destination,
 * returning a compliance passport with obligations and risk score.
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
  } = req.body;

  if (!originCountry || !transitHub || !destinationCountry || amount === undefined || !currency || !goodsCategory || !importerName || !exporterName) {
    res.status(400).json({
      error: 'validation_error',
      message: 'Required fields: originCountry, transitHub, destinationCountry, amount, currency, goodsCategory, importerName, exporterName',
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

    res.json({
      success: true,
      data: {
        corridor: passport.corridor,
        overallStatus: passport.overallStatus,
        riskScore: passport.riskScore,
        policyCount: passport.policyCount,
        obligations: passport.obligations,
        decisionReasons: passport.decisionReasons,
        travelRule: passport.travelRule,
        passportHash: passport.passportHash,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Compliance harmonization failed';
    res.status(500).json({ error: 'service_error', message });
  }
});

/**
 * POST /v1/compliance/credit-score
 *
 * AI-powered credit risk assessment for trade finance.
 * Returns score (0-100), recommendation, and suggested terms.
 */
router.post('/credit-score', async (req: Request, res: Response): Promise<void> => {
  const { importerName, amount, goodsCategory, corridor } = req.body;

  if (!importerName || amount === undefined || !goodsCategory || !corridor) {
    res.status(400).json({
      error: 'validation_error',
      message: 'Required fields: importerName, amount, goodsCategory, corridor',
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

    res.json({
      success: true,
      data: {
        score: assessment.score,
        recommendation: assessment.recommendation,
        rationale: assessment.rationale,
        suggestedApr: assessment.suggestedApr,
        suggestedTenorMonths: assessment.suggestedTenorMonths,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Credit scoring failed';
    res.status(500).json({ error: 'service_error', message });
  }
});

export default router;
