import { Router } from 'express';
import { apiKeyAuth } from '../../middleware/apiAuth';
import complianceRouter from './compliance';
import sanctionsRouter from './sanctions';
import escrowRouter from './escrow';
import vaultRouter from './vault';

const router = Router();

router.use(apiKeyAuth);

router.use('/compliance', complianceRouter);
router.use('/sanctions', sanctionsRouter);
router.use('/escrow', escrowRouter);
router.use('/vault', vaultRouter);

export default router;
