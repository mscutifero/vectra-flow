import { Router, Request, Response } from 'express';
import { getVaultInfo, VAULT_COP_ADDRESS } from '../../services/chain';

const router = Router();

/**
 * GET /v1/vault/status
 *
 * Returns current vault liquidity and state from on-chain.
 */
router.get('/status', async (_req: Request, res: Response): Promise<void> => {
  try {
    const info = await getVaultInfo();

    res.json({
      success: true,
      data: {
        address: VAULT_COP_ADDRESS,
        corridorName: info.corridorName,
        frozen: info.frozen,
        totalDeposited: info.totalDeposited,
        totalLocked: info.totalLocked,
        available: info.available,
        chain: 'base-sepolia',
        chainId: 84532,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Vault status unavailable';
    res.status(500).json({ error: 'service_error', message });
  }
});

export default router;
