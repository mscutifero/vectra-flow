import { Router, Request, Response } from 'express';
import { createApiKey, getUsageStats, validateApiKey, ensureDemoKey } from '../../services/apikeys';

const router = Router();

/**
 * GET /v1/keys/demo
 *
 * Returns a stable, rate-limited public demo key so the in-product API
 * playground can issue live /v1 calls with zero onboarding. Demo affordance
 * only — real tenants receive scoped keys from the dashboard.
 */
router.get('/demo', (_req: Request, res: Response): void => {
  const demo = ensureDemoKey();
  res.json({
    success: true,
    data: {
      key: demo.key,
      tier: demo.tier,
      note: 'Public demo key — rate limited. Issue your own key for production.',
    },
  });
});

/**
 * POST /v1/keys/create
 *
 * Create a new API key. Protected by admin secret.
 * In production this would be behind an auth wall / dashboard.
 */
router.post('/create', (req: Request, res: Response): void => {
  const adminSecret = process.env.ADMIN_SECRET || 'vectra-admin-dev';
  const providedSecret = req.headers['x-admin-secret'] as string;

  if (providedSecret !== adminSecret) {
    res.status(403).json({ error: 'forbidden', message: 'Invalid admin secret' });
    return;
  }

  const { name, tier } = req.body as { name?: string; tier?: string };

  if (!name) {
    res.status(400).json({ error: 'validation_error', message: 'Required field: name' });
    return;
  }

  const validTiers = ['free', 'starter', 'growth', 'enterprise'];
  const selectedTier = validTiers.includes(tier ?? '') ? tier! : 'free';

  const result = createApiKey(name, selectedTier);

  res.status(201).json({
    success: true,
    data: {
      id: result.id,
      key: result.key,
      tier: selectedTier,
      message: 'Store this key securely — it cannot be retrieved again.',
    },
  });
});

/**
 * GET /v1/keys/usage
 *
 * Get usage stats for the authenticated API key.
 * Requires x-api-key header.
 */
router.get('/usage', (req: Request, res: Response): void => {
  const rawKey = req.headers['x-api-key'] as string;

  if (!rawKey) {
    res.status(401).json({ error: 'unauthorized', message: 'Missing x-api-key header' });
    return;
  }

  const apiKey = validateApiKey(rawKey);
  if (!apiKey) {
    res.status(401).json({ error: 'unauthorized', message: 'Invalid API key' });
    return;
  }

  const stats = getUsageStats(apiKey.id);

  res.json({
    success: true,
    data: {
      keyId: apiKey.id,
      name: apiKey.name,
      tier: apiKey.tier,
      rateLimitPerMinute: apiKey.rateLimitPerMinute,
      monthlyQuota: apiKey.monthlyQuota,
      usage: stats,
    },
  });
});

export default router;
