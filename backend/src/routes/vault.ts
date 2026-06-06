import { Router, Request, Response } from 'express';
import { getVaultInfo, freezeVault, unfreezeVault, VAULT_COP_ADDRESS } from '../services/chain';
import { tradeStore } from '../server';
import type { Trade } from '../types';

const router = Router();

// GET /api/vault — live vault data from chain
router.get('/', async (_req: Request, res: Response) => {
  try {
    const info = await getVaultInfo();
    const trades = Array.from(tradeStore.values()) as Trade[];
    const activeEscrows = trades.filter(t => t.escrowState === 'FUNDED').length;

    res.json({
      id: 'cop-cnh',
      address: VAULT_COP_ADDRESS,
      ...info,
      activeEscrows,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to read vault';
    res.status(500).json({ error: message });
  }
});

// GET /api/vault/stats — aggregate stats for homepage
router.get('/stats', async (_req: Request, res: Response) => {
  try {
    const info = await getVaultInfo();
    const trades = Array.from(tradeStore.values()) as Trade[];
    const totalTrades = trades.length;
    const fundedTrades = trades.filter(t => t.escrowState !== 'PENDING').length;

    res.json({
      totalTrades,
      fundedTrades,
      vaultLiquidity: info.totalDeposited,
      corridors: 1,
      frozen: info.frozen,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to read stats';
    res.status(500).json({ error: message });
  }
});

// POST /api/vault/freeze — freeze vault on-chain
router.post('/freeze', async (req: Request, res: Response) => {
  const { reason } = req.body as { reason?: string };
  try {
    const txHash = await freezeVault(reason || 'Emergency freeze by operator');
    res.json({ success: true, txHash, frozen: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Freeze failed';
    res.status(500).json({ error: message });
  }
});

// POST /api/vault/unfreeze — unfreeze vault on-chain
router.post('/unfreeze', async (_req: Request, res: Response) => {
  try {
    const txHash = await unfreezeVault();
    res.json({ success: true, txHash, frozen: false });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unfreeze failed';
    res.status(500).json({ error: message });
  }
});

export default router;
