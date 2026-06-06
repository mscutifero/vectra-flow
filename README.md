# Corridor

Cross-border trade finance infrastructure for LatAm→China payments using thirdweb + Claude AI.

## Project Structure

- `contracts/` — Solidity smart contracts (MarketVault, TradeEscrow)
- `backend/` — Express API server with Claude AI integration
- `frontend/` — Next.js frontend with thirdweb wallet integration

## Getting Started

1. Copy `.env.example` to `.env` and fill in your keys
2. Deploy contracts and update addresses in `.env`
3. Run backend: `cd backend && npm run dev`
4. Run frontend: `cd frontend && npm run dev`
