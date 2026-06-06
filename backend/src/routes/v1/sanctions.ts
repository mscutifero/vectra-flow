import { Router, Request, Response } from 'express';
import { screenSanctions } from '../../services/claude';

const router = Router();

/**
 * POST /v1/sanctions/screen
 *
 * Screen one or more entity names against OFAC SDN sanctions list.
 * Returns per-entity results and overall clear/blocked status.
 *
 * Body:
 *   names: string[]  — entity names to screen (max 50)
 *
 * Response:
 *   { success, data: { clear, entities: [{name, sanctioned, matchedEntry?}] } }
 */
router.post('/screen', (req: Request, res: Response): void => {
  const { names } = req.body;

  if (!names || !Array.isArray(names) || names.length === 0) {
    res.status(400).json({
      error: 'validation_error',
      message: 'Required field: names (non-empty array of strings)',
    });
    return;
  }

  if (names.length > 50) {
    res.status(400).json({
      error: 'validation_error',
      message: 'Maximum 50 names per request',
    });
    return;
  }

  const invalidNames = names.filter((n: unknown) => typeof n !== 'string' || n.length === 0 || n.length > 200);
  if (invalidNames.length > 0) {
    res.status(400).json({
      error: 'validation_error',
      message: 'Each name must be a non-empty string (max 200 chars)',
    });
    return;
  }

  const result = screenSanctions(names);

  res.json({
    success: true,
    data: result,
  });
});

export default router;
