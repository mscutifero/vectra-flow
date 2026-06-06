import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import oracleRouter from './routes/oracle';
import complianceRouter from './routes/compliance';
import regulatorRouter from './routes/regulator';
import tradesRouter from './routes/trades';

dotenv.config();

const app = express();
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type'],
}));
app.use(express.json({ limit: '10mb' }));  // big for base64 images

// In-memory trade store — exported so routes can use it
export const tradeStore = new Map<string, unknown>();

// Health
app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'corridor-backend' }));

// Routes
app.use('/api/oracle', oracleRouter);
app.use('/api/compliance', complianceRouter);
app.use('/api/regulator', regulatorRouter);
app.use('/api/trades', tradesRouter);

// Centralized error handler — must have 4 parameters to be recognized by Express as an error handler.
// Logs full error server-side and returns a generic message to the client to avoid leaking internals.
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' }); // never leak err.message in prod
});

const PORT = process.env.PORT || 3001;
if (require.main === module) {
  app.listen(PORT, () => console.log(`Corridor backend running on port ${PORT}`));
}

export default app;
