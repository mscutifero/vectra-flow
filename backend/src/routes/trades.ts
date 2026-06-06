import { Router, Request, Response } from 'express';
import { tradeStore } from '../server';
import { TradeSchema, Trade } from '../types';
import { verifyDocument } from '../services/claude';
import { createEscrowOnChain, fundEscrowFromVault, getTxUrl, VAULT_COP_ADDRESS } from '../services/chain';

/** Strip characters that could be used for prompt injection in trade context fields. */
function sanitizeForContext(input: string): string {
  return String(input)
    .replace(/[<>\[\]{}\\]/g, '')
    .replace(/\n|\r/g, ' ')
    .replace(/ignore (previous|all|above)/gi, '[filtered]')
    .slice(0, 300);
}

const router = Router();

// GET / — list all trades
router.get('/', (_req: Request, res: Response) => {
  const trades = Array.from(tradeStore.values()) as Trade[];
  res.json({ trades });
});

// POST / — create a new trade
router.post('/', (req: Request, res: Response) => {
  const { importer, exporter, amount, corridor, goodsCategory, mode } = req.body;

  if (!importer || !exporter || !amount || !corridor || !goodsCategory || !mode) {
    res.status(400).json({
      success: false,
      error: 'Missing required fields: importer, exporter, amount, corridor, goodsCategory, mode',
    });
    return;
  }

  const tradeId = `trade-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const rawTrade = {
    tradeId,
    importer,
    exporter,
    amount: Number(amount),
    corridor: Array.isArray(corridor) ? corridor : [corridor],
    goodsCategory,
    mode,
    escrowState: 'PENDING' as const,
    txHashes: {},
    createdAt: new Date().toISOString(),
  };

  const parseResult = TradeSchema.safeParse(rawTrade);
  if (!parseResult.success) {
    res.status(400).json({
      success: false,
      error: 'Invalid trade data',
      details: parseResult.error.flatten(),
    });
    return;
  }

  const trade: Trade = parseResult.data;
  tradeStore.set(tradeId, trade);

  res.status(201).json({ success: true, data: { tradeId, trade } });
});

// GET /:id — retrieve a trade by ID
router.get('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const trade = tradeStore.get(id);

  if (!trade) {
    res.status(404).json({ success: false, error: `Trade not found: ${id}` });
    return;
  }

  res.json({ success: true, data: trade });
});

// POST /:id/fund — create escrow on-chain and fund from vault
router.post('/:id/fund', async (req: Request, res: Response) => {
  const { id } = req.params;

  const trade = tradeStore.get(id) as Trade | undefined;

  if (!trade) {
    res.status(404).json({ success: false, error: `Trade not found: ${id}` });
    return;
  }

  try {
    const deadlineUnix = Math.floor(Date.now() / 1000) + 7 * 86400;
    const passportHash = trade.txHashes.passportHash ?? id;

    const createTxHash = await createEscrowOnChain({
      escrowId: id,
      importer: trade.importer,
      exporter: trade.exporter,
      amountUsdc: trade.amount,
      deadlineUnix,
      passportHash,
    });

    const fundTxHash = await fundEscrowFromVault({
      escrowId: id,
      vaultAddress: VAULT_COP_ADDRESS,
      amountUsdc: trade.amount,
    });

    const updatedTrade: Trade = {
      ...trade,
      escrowState: 'FUNDED',
      txHashes: {
        ...trade.txHashes,
        createTx: createTxHash,
        fundTx: fundTxHash,
        explorerUrl: getTxUrl(fundTxHash),
      },
    };

    tradeStore.set(id, updatedTrade);
    res.json({ success: true, data: updatedTrade });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Blockchain transaction failed';
    console.error('[trades/fund] error:', message);
    res.status(500).json({ success: false, error: message });
  }
});

// POST /:id/ship — upload shipping doc and verify via oracle
router.post('/:id/ship', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { documentBase64, documentMediaType } = req.body as {
    documentBase64?: string;
    documentMediaType?: 'image/png' | 'image/jpeg' | 'application/pdf';
  };

  if (!documentBase64 || !documentMediaType) {
    res.status(400).json({
      success: false,
      error: 'Missing required fields: documentBase64, documentMediaType',
    });
    return;
  }

  // Reject oversized documents (4 MB base64 limit — decodes to ~3MB, within Claude vision limits)
  if (documentBase64.length > 4_000_000) {
    res.status(413).json({ error: 'Document too large. Maximum 3MB.' });
    return;
  }

  const trade = tradeStore.get(id) as Trade | undefined;
  if (!trade) {
    res.status(404).json({ success: false, error: `Trade not found: ${id}` });
    return;
  }

  // Sanitize all user-controlled trade fields before interpolating into the Claude prompt
  const tradeContext = [
    `Trade ID: ${sanitizeForContext(trade.tradeId)}`,
    `Importer: ${sanitizeForContext(trade.importer)}`,
    `Exporter: ${sanitizeForContext(trade.exporter)}`,
    `Amount: ${trade.amount} USDC`,
    `Goods: ${sanitizeForContext(trade.goodsCategory)}`,
    `Corridor: ${trade.corridor.map(sanitizeForContext).join(' -> ')}`,
  ].join('\n');

  const verification = await verifyDocument({
    documentBase64,
    documentMediaType,
    purchaseOrderContext: tradeContext,
  });

  res.json({
    tradeId: id,
    verification,
    escrowState: trade.escrowState,
  });
});

export default router;
