import { Router, Request, Response } from 'express';
import { tradeStore } from '../server';
import { TradeSchema, Trade } from '../types';

const router = Router();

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

export default router;
