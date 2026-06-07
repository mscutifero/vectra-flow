# Vectra Flow

**The programmable settlement layer for LatAm-China cross-border trade.**

One REST API. AI compliance. On-chain escrow. Isolated market vaults. Every dollar clears through Hong Kong.

> HKTE Fintech Hackathon 2026 — Track: HK Financial Infrastructure

---

## Live Demo

| Surface | URL |
|---------|-----|
| **Dashboard** | https://www.vectraflow.xyz |
| **API** | https://backend-deep-admin-s-projects.vercel.app |

```bash
# Try it right now — real OFAC sanctions screening
curl https://backend-deep-admin-s-projects.vercel.app/v1/sanctions/screen \
  -H "x-api-key: vf_demo_playground_key_hkfintech2026" \
  -H "Content-Type: application/json" \
  -d '{"names":["ACE ELECTRONIC HK CO., LIMITED"]}'
```

---

## What We Built

Vectra Flow is **infrastructure, not an app**. Fintechs plug in via our API — they keep the customer relationship, we handle compliance, custody, and clearing invisibly.

### The `/v1` API (the product)

| Endpoint | What it does |
|----------|-------------|
| `POST /v1/sanctions/screen` | Real OFAC SDN list (19,023 entries) — deterministic matching |
| `POST /v1/compliance/harmonize` | AI multi-jurisdiction compliance passport (Claude Opus) |
| `POST /v1/compliance/credit-score` | AI trade-finance underwriting (Claude Haiku) |
| `POST /v1/escrow/create` | Create + fund on-chain escrow (Base Sepolia) |
| `POST /v1/escrow/verify` | AI oracle reads Bill of Lading, auto-releases funds |
| `GET /v1/vault/status` | Live corridor vault liquidity |
| `GET /v1/keys/usage` | Per-key metering and rate limits |

Authentication: API key (SHA-256 hashed, tiered rate limits).

### Dashboard (showcase)

The frontend visualizes what the API does — it is not the product itself.

| Page | Purpose |
|------|---------|
| `/developers` | API playground — hit real endpoints, copy cURL/JS/Python snippets |
| `/trade` | Full settlement pipeline: compliance → credit → escrow → oracle release |
| `/vault` | Corridor vault liquidity + emergency freeze |
| `/regulator` | Paste tx hash → verify compliance trail, zero PII |

---

## How It Works

```
Fintech App
    ↓ API call
┌─────────────────────────────────────────────────┐
│  VECTRA FLOW                                    │
│                                                 │
│  1. AI Compliance    → Multi-jurisdiction pass  │
│  2. AI Credit Score  → Instant underwriting     │
│  3. On-chain Escrow  → USDC locked in vault     │
│  4. AI Oracle        → Reads B/L, releases $    │
│                                                 │
│  Hong Kong CNH Clearing Hub (center node)       │
└─────────────────────────────────────────────────┘
    ↓ settled
Chinese Supplier (T+0, 60 seconds)
```

---

## Why Hong Kong

HK is not cosmetic — it is architecturally central:

- **CNH Clearing**: HK processes ~HKD 11T daily — the world's largest offshore yuan hub
- **Regulatory**: Compliance passport follows HKMA AML/CFT + FATF Travel Rule
- **Regulator View**: Built for HKMA/SFC zero-PII verification
- **mBridge alignment**: Private-sector complement to the HK-CN-UAE-Thailand CBDC pilot

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Smart Contracts | Solidity 0.8.20 · Base Sepolia · ethers v6 |
| Backend API | Node.js 20 · TypeScript · Express |
| AI | Anthropic Claude (Opus + Haiku) · Zod structured output |
| Frontend | Next.js 14 · Tailwind CSS · Framer Motion |
| Sanctions | Real US Treasury OFAC SDN (19,023 entries) |

---

## Run Locally

```bash
npm install --prefix backend
npm install --prefix frontend

# Backend (sandbox mode — zero config required)
cd backend && npm run dev     # http://localhost:3001

# Frontend
cd frontend && npm run dev    # http://localhost:3000
```

The backend auto-detects its mode:
- **Live** — `ORACLE_PRIVATE_KEY` + contract addresses set → real Base Sepolia transactions
- **Sandbox** — missing env → simulated chain in memory, everything else works end-to-end

Only `ANTHROPIC_API_KEY` is needed for AI features. Everything else falls back gracefully.

---

## Demo Guide (90 seconds)

1. **Dashboard** → positioning, live stats, SWIFT vs Vectra comparison
2. **Developers** → hit "Sanctions screen" (real OFAC hit), then "Compliance harmonize" (live Claude). Copy the cURL snippet — this is what a fintech integrates
3. **New Trade** → run the full pipeline: compliance → credit → fund escrow → upload Bill of Lading → AI oracle reads and releases
4. **Regulator** → paste tx hash → "COMPLIANCE TRAIL INTACT" with zero PII
5. **Vaults** → emergency-freeze one corridor; others unaffected

---

## Repo Structure

```
/
├── backend/          Express API server (the product)
│   └── src/
│       ├── routes/v1/    Public API endpoints
│       ├── services/     AI, chain, sanctions, API keys
│       └── data/         OFAC SDN list + jurisdiction KB (32 countries)
├── frontend/         Next.js dashboard (showcase)
│   ├── app/          Pages (dashboard, trade, vault, regulator, developers)
│   └── components/   UI components
├── contracts/        Solidity smart contracts
│   └── src/          TradeEscrow.sol, MarketVault.sol, MockUSDC.sol
├── HONESTY.md        Full transparency: what's real, what's mocked, timeline
└── README.md         You are here
```

---

## Transparency

See **[HONESTY.md](./HONESTY.md)** for full disclosure of:
- Every API endpoint and how it works under the hood
- What is fully functional vs. simulated
- What is intentionally out of scope
- Complete git history with timestamps
- Security measures implemented

We believe radical honesty builds trust. Everything is documented.

---

## Out of Scope (by design)

Real custody/licensing · production OAuth · mainnet deployment · fiat on/off ramp · CI/CD pipeline.

*We demo the mechanism, not a licensed processor.*

---

*"Hong Kong is not where we incorporated. Hong Kong is where every dollar clears."*
