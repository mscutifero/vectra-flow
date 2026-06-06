// TODO: Add routes, middleware, and start logic
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// TODO: Mount routes here
// app.use('/api/oracle', oracleRouter);
// app.use('/api/compliance', complianceRouter);
// app.use('/api/regulator', regulatorRouter);

export default app;
