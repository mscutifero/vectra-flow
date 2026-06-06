import { Router, Request, Response } from 'express';
import { createHash } from 'crypto';
import { verifyDocument } from '../services/claude';
import { releaseEscrowOnChain } from '../services/chain';
import { tradeStore } from '../server';
import type { Trade } from '../types';

const router = Router();

/**
 * POST /api/oracle/verify
 *
 * Verifies a shipping document (Bill of Lading) against trade context using
 * Claude vision, then conditionally releases the on-chain escrow.
 *
 * Body:
 *   escrowId: string
 *   documentBase64: string          — base64-encoded image or PDF
 *   documentMediaType: "image/png" | "image/jpeg" | "application/pdf"
 *   tradeContext: {
 *     importer: string
 *     exporter: string
 *     amount: number
 *     goods: string
 *     corridor: string[]
 *   }
 *
 * Response:
 *   escrowId: string
 *   verification: OracleVerification
 *   releaseTx?: string              — present if escrow was released
 *   escrowState: "FUNDED" | "RELEASED" | "REJECTED"
 */
router.post('/verify', async (req: Request, res: Response): Promise<void> => {
  const { escrowId, documentBase64, documentMediaType, tradeContext } = req.body as {
    escrowId?: string;
    documentBase64?: string;
    documentMediaType?: string;
    tradeContext?: {
      importer?: string;
      exporter?: string;
      amount?: number;
      goods?: string;
      corridor?: string[];
    };
  };

  // Reject oversized documents (4 MB base64 limit — decodes to ~3MB, within Claude vision limits)
  if (req.body.documentBase64 && req.body.documentBase64.length > 4_000_000) {
    res.status(413).json({ error: 'Document too large. Maximum 3MB.' });
    return;
  }

  // Validate required fields
  if (!escrowId || !documentBase64 || !documentMediaType || !tradeContext) {
    res.status(400).json({
      success: false,
      error: 'Missing required fields: escrowId, documentBase64, documentMediaType, tradeContext',
    });
    return;
  }

  const validMediaTypes = ['image/png', 'image/jpeg', 'application/pdf'] as const;
  type ValidMediaType = (typeof validMediaTypes)[number];

  if (!validMediaTypes.includes(documentMediaType as ValidMediaType)) {
    res.status(400).json({
      success: false,
      error: 'documentMediaType must be one of: image/png, image/jpeg, application/pdf',
    });
    return;
  }

  try {
    const verification = await verifyDocument({
      documentBase64,
      documentMediaType: documentMediaType as ValidMediaType,
      purchaseOrderContext: JSON.stringify(tradeContext),
    });

    const shouldRelease =
      verification.recommendation === 'RELEASE' && verification.confidence >= 0.85;

    if (shouldRelease) {
      const docHash = createHash('sha256').update(documentBase64).digest('hex');
      const releaseTx = await releaseEscrowOnChain({ escrowId, docHash });

      // Update trade in store if found
      const trade = tradeStore.get(escrowId) as Trade | undefined;
      if (trade) {
        const updatedTrade: Trade = {
          ...trade,
          escrowState: 'RELEASED',
          txHashes: {
            ...trade.txHashes,
            releaseTx,
          },
        };
        tradeStore.set(escrowId, updatedTrade);
      }

      res.json({
        escrowId,
        verification,
        releaseTx,
        escrowState: 'RELEASED',
      });
      return;
    }

    res.json({
      escrowId,
      verification,
      escrowState: shouldRelease ? 'RELEASED' : 'REJECTED',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unexpected error';
    res.status(500).json({ success: false, error: message });
  }
});

/**
 * POST /api/oracle/manual-release
 *
 * Manual override to release escrow when AI oracle gives HOLD.
 * Demo-only — in production this would require multi-sig approval.
 */
router.post('/manual-release', async (req: Request, res: Response): Promise<void> => {
  const { escrowId } = req.body as { escrowId?: string };

  if (!escrowId) {
    res.status(400).json({ success: false, error: 'Missing escrowId' });
    return;
  }

  const trade = tradeStore.get(escrowId) as Trade | undefined;
  if (!trade) {
    res.status(404).json({ success: false, error: `Trade not found: ${escrowId}` });
    return;
  }

  const releaseTx = await releaseEscrowOnChain({ escrowId, docHash: 'manual-override' });

  const updatedTrade: Trade = {
    ...trade,
    escrowState: 'RELEASED',
    txHashes: {
      ...trade.txHashes,
      releaseTx,
    },
  };
  tradeStore.set(escrowId, updatedTrade);

  res.json({
    escrowId,
    releaseTx,
    escrowState: 'RELEASED',
  });
});

export default router;
