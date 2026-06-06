import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import oracleRouter from './routes/oracle';
import complianceRouter from './routes/compliance';
import regulatorRouter from './routes/regulator';
import tradesRouter from './routes/trades';

dotenv.config();

const app = express();
app.use(cors());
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

const PORT = process.env.PORT || 3001;
if (require.main === module) {
  app.listen(PORT, () => console.log(`Corridor backend running on port ${PORT}`));
}

export default app;
