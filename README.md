# Corridor — The Rail Beneath the Rails

> **HKTE Hackathon 2026** · Track: HK Financial Infrastructure  
> *Programmable CNH clearing hub for LatAm–China cross-border trade*

## What We Built

Corridor is B2B infrastructure that fintechs plug into to offer small importers a way to **pay or finance** overseas suppliers, with funds held in **isolated smart-contract vaults** that release automatically when an **AI oracle verifies the shipment**.

### Why It Wins

| Criteria | How Corridor scores |
|---|---|
| **Innovation (20)** | AI oracle auto-releases escrow + isolated vault architecture (DeFi meets TradeFi) |
| **Impact & Scale (20)** | $900B LatAm–China corridor, SME capital access, vaults scale without systemic risk |
| **Feasibility (15)** | thirdweb eliminates toolchain complexity; Claude structured output is production-ready |
| **HK Alignment (15)** | Every trade routes through the HK CNH vault; compliance follows HKMA/AMLO/FATF |
| **Presentation (10)** | Journey Map UI + live AI doc verification = dramatic, concrete demo |

## Architecture

```
LatAm FinTech Console (Next.js)
       │ POST /api/trades / /compliance / /oracle
       ▼
Backend (Node.js + TypeScript + Express)
  ├─ AI Compliance Harmonizer (Claude claude-opus-4-8) → Compliance Passport
  ├─ AI Oracle (Claude vision) → verifies Bill of Lading vs PO
  └─ Chain client (thirdweb SDK)
            │ createEscrow / registerFunding / release
            ▼
Base Sepolia: MarketVault · TradeEscrow
  └─ COP/CNH Vault (hero) · BRL/CNH Vault (isolation demo)
```

## Quick Start

### 1. Prerequisites

- Node.js 20+
- A Base Sepolia ETH faucet (https://www.coinbase.com/faucets/base-ethereum-sepolia-faucet)
- thirdweb account + project (https://thirdweb.com/dashboard)
- Anthropic API key (https://console.anthropic.com)

### 2. Clone & Install

```bash
git clone https://github.com/your-username/corridor
cd corridor

npm install --prefix backend
npm install --prefix frontend
```

### 3. Deploy Contracts (thirdweb Dashboard)

1. Go to https://thirdweb.com/dashboard → Deploy Contract
2. Deploy **MockUSDC**: use the built-in ERC-20 template, 6 decimals, mint 10M to yourself
3. Deploy **MarketVault** (`contracts/src/MarketVault.sol`): pass MockUSDC address + "COP/CNH"
4. Deploy second **MarketVault**: pass MockUSDC address + "BRL/CNH"  
5. Deploy **TradeEscrow** (`contracts/src/TradeEscrow.sol`): pass MockUSDC address + your oracle wallet address
6. Deposit 50,000 MockUSDC into each MarketVault via the dashboard

### 4. Environment Setup

```bash
cp .env.example backend/.env
cp .env.example frontend/.env.local  # only needs NEXT_PUBLIC_THIRDWEB_CLIENT_ID
```

Fill in `backend/.env`:
```
ANTHROPIC_API_KEY=sk-ant-...
BASE_SEPOLIA_RPC_URL=https://sepolia.base.org
ORACLE_PRIVATE_KEY=0x...
THIRDWEB_CLIENT_ID=...
THIRDWEB_SECRET_KEY=...
ESCROW_ADDRESS=0x...
VAULT_BRL_ADDRESS=0x...
VAULT_COP_ADDRESS=0x...
MOCK_USDC_ADDRESS=0x...
```

### 5. Run

```bash
# Terminal 1: Backend
cd backend && npm run dev

# Terminal 2: Frontend  
cd frontend && npm run dev
```

Open http://localhost:3000

## Demo Guide (90 seconds)

### Setup before demo
1. Backend running, ANTHROPIC_API_KEY valid
2. Contract addresses in .env (or stubs will return mock hashes — still works for UI demo)

### Happy Path (Mode B — Finance & Protect)
1. Navigate to **New Trade** → form pre-filled with hero scenario
2. Click **Submit Trade** → watch AI Compliance Harmonizer run
3. **Journey Map** appears: 3 jurisdictions · 11 policy obligations · GO ✓
4. Click **Fund via COP/CNH Vault** → escrow funded instantly
5. Upload `bol_valid.png` (or any image) → AI Oracle verifies → **Escrow Released On-Chain** ✓
6. Copy the tx hash

### Regulator View (HKMA demo)
7. Navigate to **Regulator** → paste tx hash → **COMPLIANCE TRAIL INTACT ✓**
8. Note: no names, no amounts — only jurisdiction trail

### Blocked Path (Sanctions)
9. Back to **New Trade** → change Exporter to "Sanctioned Trading LLC"
10. Submit → **Journey Map** shows BLOCK ✗ — vault never funds

### Vault Isolation
11. Navigate to **Vaults** → BRL/CNH vault shows FROZEN 🔴
12. Note: COP/CNH vault still ACTIVE 🟢 → risk isolation works

## Tech Stack

| Layer | Technology |
|---|---|
| Smart Contracts | Solidity 0.8.20 · Base Sepolia · thirdweb |
| Blockchain Client | thirdweb SDK v5 |
| Backend | Node.js 20 · TypeScript · Express |
| AI | Anthropic Claude claude-opus-4-8 · Zod structured output |
| Frontend | Next.js 14 · Tailwind CSS · framer-motion · thirdweb React SDK |

## Out of Scope (by design)

Real custody/licensing · real Chainlink oracles · real OFAC feed · production auth · mainnet.
*We demo the mechanism, not a licensed processor.*

## Team

HKTE Hackathon 2026 Team — Corridor

---

*"Hong Kong is not where we incorporated. Hong Kong is where every dollar clears."*
