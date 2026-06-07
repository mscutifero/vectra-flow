import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import oracleRouter from './routes/oracle';
import complianceRouter from './routes/compliance';
import regulatorRouter from './routes/regulator';
import tradesRouter from './routes/trades';
import vaultRouter from './routes/vault';
import v1Router from './routes/v1/index';
import keysRouter from './routes/v1/keys';
import { getTrade, setTrade, getAllTrades } from './services/db';
import { ensureDemoKey } from './services/apikeys';
import { CHAIN_MODE } from './services/chain';

dotenv.config();

// Bootstrap a stable public demo key so the in-product API playground works
// out of the box on a fresh clone.
ensureDemoKey();

const app = express();
app.use(cors({
  origin: process.env.FRONTEND_URL || /^http:\/\/localhost:\d+$/,
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'x-api-key', 'x-admin-secret'],
}));
app.use(express.json({ limit: '10mb' }));

// SQLite-backed trade store — exposes Map-like interface so routes continue to work
export const tradeStore = {
  get(id: string): unknown { return getTrade(id); },
  set(id: string, trade: unknown): void { setTrade(id, trade as any); },
  values(): unknown[] { return getAllTrades(); },
};

// Health
app.get('/health', (_req, res) =>
  res.json({ status: 'ok', service: 'vectra-flow-api', chainMode: CHAIN_MODE }),
);

// Dashboard routes (internal, no auth)
app.use('/api/oracle', oracleRouter);
app.use('/api/compliance', complianceRouter);
app.use('/api/regulator', regulatorRouter);
app.use('/api/trades', tradesRouter);
app.use('/api/vault', vaultRouter);

// API key management (no auth required for create/usage — handled internally)
app.use('/v1/keys', keysRouter);

// Public API v1 (requires x-api-key)
app.use('/v1', v1Router);

// Centralized error handler — must have 4 parameters to be recognized by Express as an error handler.
// Logs full error server-side and returns a generic message to the client to avoid leaking internals.
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' }); // never leak err.message in prod
});

const PORT = process.env.PORT || 3001;
if (require.main === module) {
  app.listen(PORT, () => console.log(`Vectra Flow API running on port ${PORT}`));
}

export default app;
