import { Router, Request, Response } from 'express';
import { tradeStore } from '../server';
import { TradeSchema, Trade } from '../types';
import { verifyDocument } from '../services/claude';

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

// POST /:id/fund — mark trade as funded, record fundTx
router.post('/:id/fund', (req: Request, res: Response) => {
  const { id } = req.params;
  const { fundTx } = req.body;

  const trade = tradeStore.get(id) as Trade | undefined;

  if (!trade) {
    res.status(404).json({ success: false, error: `Trade not found: ${id}` });
    return;
  }

  const updatedTrade: Trade = {
    ...trade,
    escrowState: 'FUNDED',
    txHashes: {
      ...trade.txHashes,
      fundTx: fundTx ?? undefined,
    },
  };

  tradeStore.set(id, updatedTrade);

  res.json({ success: true, data: updatedTrade });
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

  const trade = tradeStore.get(id) as Trade | undefined;
  if (!trade) {
    res.status(404).json({ success: false, error: `Trade not found: ${id}` });
    return;
  }

  const tradeContext = [
    `Trade ID: ${trade.tradeId}`,
    `Importer: ${trade.importer}`,
    `Exporter: ${trade.exporter}`,
    `Amount: ${trade.amount} USDC`,
    `Goods: ${trade.goodsCategory}`,
    `Corridor: ${trade.corridor.join(' → ')}`,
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
