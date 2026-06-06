import { Router, Request, Response } from 'express';
import { createHash } from 'crypto';
import { createEscrowOnChain, fundEscrowFromVault, releaseEscrowOnChain, getEscrowState, getTxUrl, VAULT_COP_ADDRESS } from '../../services/chain';
import { verifyDocument } from '../../services/claude';
import { getTrade, setTrade } from '../../services/db';
import { TradeSchema, Trade } from '../../types';

const router = Router();

/**
 * POST /v1/escrow/create
 *
 * Create a trade, run escrow on-chain, and fund from vault — single call.
 * Returns escrow ID and transaction hashes.
 */
router.post('/create', async (req: Request, res: Response): Promise<void> => {
  const { importer, exporter, amount, corridor, goodsCategory, mode } = req.body;

  if (!importer || !exporter || !amount || !corridor || !goodsCategory) {
    res.status(400).json({
      error: 'validation_error',
      message: 'Required fields: importer, exporter, amount, corridor, goodsCategory',
    });
    return;
  }

  try {
    const tradeId = `trade-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const rawTrade = {
      tradeId,
      importer,
      exporter,
      amount: Number(amount),
      corridor: Array.isArray(corridor) ? corridor : [corridor],
      goodsCategory,
      mode: mode || 'B',
      escrowState: 'PENDING' as const,
      txHashes: {},
      createdAt: new Date().toISOString(),
    };

    const parseResult = TradeSchema.safeParse(rawTrade);
    if (!parseResult.success) {
      res.status(400).json({
        error: 'validation_error',
        message: 'Invalid trade data',
        details: parseResult.error.flatten(),
      });
      return;
    }

    const trade: Trade = parseResult.data;

    const deadlineUnix = Math.floor(Date.now() / 1000) + 7 * 86400;
    const createTxHash = await createEscrowOnChain({
      escrowId: tradeId,
      importer,
      exporter,
      amountUsdc: Number(amount),
      deadlineUnix,
      passportHash: tradeId,
    });

    const fundTxHash = await fundEscrowFromVault({
      escrowId: tradeId,
      vaultAddress: VAULT_COP_ADDRESS,
      amountUsdc: Number(amount),
    });

    const updatedTrade: Trade = {
      ...trade,
      escrowState: 'FUNDED',
      txHashes: {
        createTx: createTxHash,
        fundTx: fundTxHash,
        explorerUrl: getTxUrl(fundTxHash),
      },
    };
    setTrade(tradeId, updatedTrade);

    res.status(201).json({
      success: true,
      data: {
        escrowId: tradeId,
        state: 'FUNDED',
        amount: Number(amount),
        createTx: createTxHash,
        fundTx: fundTxHash,
        explorerUrl: getTxUrl(fundTxHash),
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Escrow creation failed';
    res.status(500).json({ error: 'service_error', message });
  }
});

/**
 * POST /v1/escrow/verify
 *
 * Upload a shipping document, AI oracle verifies it,
 * and conditionally releases the escrow on-chain.
 */
router.post('/verify', async (req: Request, res: Response): Promise<void> => {
  const { escrowId, documentBase64, documentMediaType, tradeContext } = req.body;

  if (!escrowId || !documentBase64 || !documentMediaType) {
    res.status(400).json({
      error: 'validation_error',
      message: 'Required fields: escrowId, documentBase64, documentMediaType',
    });
    return;
  }

  if (documentBase64.length > 4_000_000) {
    res.status(413).json({ error: 'payload_too_large', message: 'Document max 3MB' });
    return;
  }

  const validTypes = ['image/png', 'image/jpeg', 'application/pdf'];
  if (!validTypes.includes(documentMediaType)) {
    res.status(400).json({
      error: 'validation_error',
      message: 'documentMediaType must be: image/png, image/jpeg, or application/pdf',
    });
    return;
  }

  try {
    const contextStr = tradeContext ? JSON.stringify(tradeContext) : `Escrow: ${escrowId}`;

    const verification = await verifyDocument({
      documentBase64,
      documentMediaType: documentMediaType as 'image/png' | 'image/jpeg' | 'application/pdf',
      purchaseOrderContext: contextStr,
    });

    const shouldRelease = verification.recommendation === 'RELEASE' && verification.confidence >= 0.85;
    let releaseTx: string | undefined;

    if (shouldRelease) {
      const docHash = createHash('sha256').update(documentBase64).digest('hex');
      releaseTx = await releaseEscrowOnChain({ escrowId, docHash });

      const trade = getTrade(escrowId);
      if (trade) {
        setTrade(escrowId, {
          ...trade,
          escrowState: 'RELEASED',
          txHashes: { ...trade.txHashes, releaseTx },
        });
      }
    }

    res.json({
      success: true,
      data: {
        escrowId,
        status: shouldRelease ? 'RELEASED' : verification.recommendation,
        confidence: verification.confidence,
        extractedFields: verification.extractedFields,
        complianceFlags: verification.complianceFlags,
        ...(releaseTx ? { releaseTx, explorerUrl: getTxUrl(releaseTx) } : {}),
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Verification failed';
    res.status(500).json({ error: 'service_error', message });
  }
});

/**
 * GET /v1/escrow/:id
 *
 * Get escrow state and details.
 */
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const trade = getTrade(id);
  if (!trade) {
    res.status(404).json({ error: 'not_found', message: `Escrow not found: ${id}` });
    return;
  }

  let onChainState: string | undefined;
  try {
    onChainState = await getEscrowState(id);
  } catch {
    // on-chain state lookup may fail if escrow not yet created
  }

  res.json({
    success: true,
    data: {
      escrowId: id,
      state: trade.escrowState,
      onChainState,
      amount: trade.amount,
      importer: trade.importer,
      exporter: trade.exporter,
      corridor: trade.corridor,
      txHashes: trade.txHashes,
      createdAt: trade.createdAt,
    },
  });
});

export default router;
