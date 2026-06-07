# HONESTY.md — Full Transparency Report

> What we actually built during the HKTE Fintech Hackathon 2026, starting from zero.

---

## Why this project exists

Cross-border trade between Latin America and China moves $287B per year. For SMEs — think a Colombian importer buying power banks from Shenzhen — the experience is brutal: 3–5 day bank wires, 2–4% fees, zero transparency, and no way to finance the purchase upfront.

Vectra Flow is a **programmable settlement layer** that sits underneath fintechs. One REST API gives them AI-powered compliance, on-chain escrow with automatic release, and isolated per-corridor liquidity vaults — with every dollar clearing through Hong Kong.

The thesis: if you make compliance instant (AI), escrow trustless (blockchain), and release automatic (AI oracle reads the shipping document), you collapse a 5-day, $315-cost process into 60 seconds at 40 bps. Hong Kong is the architectural center because it's the world's largest offshore CNH clearing hub.

**We are not a fintech. We are the infrastructure layer fintechs plug into.** The product is the API. The dashboard exists only to showcase what the API does.

---

## Timeline

Everything was built in ~16 hours between the evening of June 6 and the morning of June 7, 2026. The first commit (`chore: init repo`) is at 18:51 on June 6; the latest commit is at 10:11 on June 7. 16 commits total. Zero pre-existing code.

---

## The product: the `/v1` API

**This is the real product.** The frontend is a showcase dashboard — a way to visualize what the API does. But what a fintech actually integrates is this:

```bash
curl https://backend-deep-admin-s-projects.vercel.app/v1/escrow/create \
  -H "x-api-key: vf_live_…" \
  -d '{ "importer":"Maria Restrepo", "exporter":"Shenzhen Brightway",
        "amount":4500, "corridor":["CO","HK","CN"],
        "goodsCategory":"Consumer Electronics" }'
# → { "escrowState": "FUNDED", "settledIn": "41s" }
```

One API call. Compliance, escrow, settlement — done.

### API endpoints (all functional, all real)

| Endpoint | What it does | How it works |
|----------|-------------|--------------|
| `POST /v1/sanctions/screen` | Screens any entity name against the **real OFAC SDN list** (19,023 entries). Returns `clear: true/false` with matched entry. | Deterministic string matching with Unicode normalization. No AI — pure code. Zero false negatives on exact matches. |
| `POST /v1/compliance/harmonize` | Takes a trade corridor (origin, transit hub, destination) and returns a **full compliance passport**: obligations per jurisdiction, FATF Travel Rule fields, risk score, overall status. | Calls Claude Opus with jurisdiction-specific knowledge base (32 country files as RAG context). Returns structured JSON via Zod-validated tool_use. |
| `POST /v1/compliance/credit-score` | Assesses credit risk for a trade: score 0–100, suggested APR, tenor, and approve/reject recommendation. | Calls Claude Haiku for fast, cost-efficient underwriting. |
| `POST /v1/escrow/create` | Creates a trade escrow — funds are locked until shipment is verified. Anchors compliance passport hash on-chain. | Real Solidity contract on Base Sepolia (TradeEscrow.sol). Or simulated in sandbox mode for zero-setup demos. |
| `POST /v1/escrow/verify` | **The AI oracle.** Upload a Bill of Lading (image or PDF) → Claude vision reads the document, extracts fields, compares to purchase order, decides RELEASE or REJECT → if approved, triggers on-chain release automatically. | Claude vision (multimodal) + on-chain transaction. This is the key innovation: no human in the loop between document and payment. |
| `GET /v1/escrow/:id` | Query the current state of any escrow (None / Funded / Released / Refunded). | Reads from chain (live) or in-memory store (sandbox). |
| `GET /v1/vault/status` | Returns live corridor vault liquidity: total deposited, locked in escrows, available, frozen status. | Reads from MarketVault contract on-chain. |
| `GET /v1/keys/usage` | Per-key usage metering: calls today, calls this month, tier, rate limit. | In-memory counters (functional, resets on restart). |
| `GET /v1/keys/demo` | Returns a stable public demo key for the playground. | Auto-bootstrapped on server start. |
| `GET /health` | Reports service status and chain mode (live/demo). | Always real. |

### API authentication and metering

- Every `/v1` endpoint requires an `x-api-key` header
- Keys are hashed with SHA-256 and looked up server-side (the raw key is never stored)
- Four tiers: sandbox (10/min, 100/month), starter (60/min, 5K/month), growth (200/min, 50K/month), enterprise (1K/min, 500K/month)
- Rate limiting and monthly quota enforcement are functional
- A public demo key (`vf_demo_playground_key_hkfintech2026`) is auto-generated at boot for the playground

### Security hardening

- Prompt injection sanitization on all user-facing inputs before they reach Claude
- Unicode NFD normalization for sanctions matching (defeats homoglyph/confusable attacks)
- CORS restricted to frontend origin
- Request body size limit (10 MB)
- Error messages never leak internal details to the client

---

## What is fully functional

### Smart contracts (Solidity, deployed on Base Sepolia)

| Contract | What it does | Status |
|----------|-------------|--------|
| **TradeEscrow.sol** | Holds USDC in escrow per-trade; oracle releases on doc verification; auto-refund after deadline | Deployed, tested on-chain |
| **MarketVault.sol** | Isolated per-corridor lending pool; deposit/withdraw/freeze/unfreeze; funds escrows | Deployed, tested on-chain |
| **MockUSDC.sol** | ERC-20 test token (6 decimals) | Deployed |

All three contracts are live on Base Sepolia and callable from the backend when env vars are set.

### Frontend — a showcase dashboard (NOT the product)

The frontend exists to **demonstrate** what the API does. It is not the product — a fintech would never use our UI. They'd call the API from their own app.

| Page | Purpose |
|------|---------|
| `/developers` | **API Playground** — lets you hit the real `/v1` endpoints from a browser, see JSON responses, copy cURL/JS/Python code snippets, and watch the usage meter tick up. This is the closest thing to "the product experience" for a developer evaluating integration. |
| `/trade` | Visual walkthrough of the full trade pipeline (compliance → credit → escrow → oracle release). Every step calls the real API. |
| `/vault` | Shows vault liquidity and emergency freeze — demonstrates the isolation architecture. |
| `/regulator` | Paste a tx hash → verify compliance trail with zero PII. Shows how HKMA/SFC could audit trades without accessing customer data. |
| `/` (Landing) | Positioning page with live stats, SWIFT comparison, and feature grid. |

### Knowledge base

32 jurisdiction-specific compliance markdown files (AR, BO, BR, CL, CN, CO, CR, CU, DO, EC, GT, HK, HN, ID, IN, JP, KR, MX, MY, NI, PA, PE, PH, PR, PY, SG, SV, TH, TW, UY, VE, VN) used as RAG context for the compliance harmonizer. These make the AI responses jurisdiction-aware rather than generic.
We use US Treasury- Sanctions List to be compliant at all time.

---

## What is mocked / simulated

| Component | What's simulated | Why |
|-----------|-----------------|-----|
| **Blockchain in sandbox mode** | When env vars are missing, the chain layer generates fake tx hashes and keeps an in-memory vault. No RPC calls. | So the demo never dies from a bad RPC, unfunded wallet, or missing key. Judges can `git clone` and run it in 30 seconds. |
| **Trade store (DB)** | Trades are stored in an in-memory `Map`, not a persistent database. They reset on server restart. | Hackathon scope — persistence is trivial to add but not needed for a demo. |
| **API key metering** | Usage counters live in memory (not SQLite/Postgres). Rate limits and quotas work correctly per session but reset on restart. | Same reason. |
| **Wallet addresses** | In live mode, both importer and exporter addresses default to the oracle wallet (so we can demo the full flow with one funded key). In production, these would be separate parties. | Single-wallet demo constraint. |
| **Multi-corridor vaults** | The sandbox simulates multiple corridors; live mode has one deployed vault (COP/CNH). | One vault is enough to prove isolation architecture. |
| **Pricing page "Subscribe" buttons** | The tier cards on `/developers` are inert — no Stripe integration. | Out of scope. |
| **Custom API domain** | The API runs at `backend-deep-admin-s-projects.vercel.app`. A vanity domain (`api.vectraflow.xyz`) could be added but is not configured yet. | Low priority — the backend works and is publicly accessible. |
| **Fiat off-ramp / on-ramp** | No actual COP→USD→CNH FX conversion happens. The flow uses MockUSDC as a proxy for stablecoin settlement. | Requires licensed banking partners. |
| **CBDC / mBridge integration** | Mentioned in roadmap, not built. | Out of scope (government infrastructure). |
| **Decentralized oracle** | The "oracle" is our backend wallet. Production would use Chainlink CCIP or similar. We're honest about this. | Centralization is acceptable at demo stage; the mechanism is real. |

---

## What is NOT in the repo

- No real custody or money-transmission license
- No production authentication (OAuth, SSO)
- No mainnet deployment, in roadmap
- No real fiat banking integration
- No CI/CD pipeline (builds verified manually)
- No automated test suite (contracts were tested via Hardhat console; backend via manual API calls)

---

## Tech stack

| Layer | Technology |
|-------|-----------|
| Smart contracts | Solidity 0.8.20, Hardhat, Base Sepolia (L2) |
| Backend | Node.js 20, TypeScript, Express |
| AI | Anthropic Claude (Opus for compliance + oracle vision, Haiku for credit scoring), Zod structured output |
| Frontend | Next.js 14, Tailwind CSS, Framer Motion, Lucide icons |
| Sanctions | Real OFAC SDN list (19,023 entries, deterministic matching) |
| Auth | API key with SHA-256 hashing, rate limiting, tiered quotas |

---

## How to verify

### Live deployment (publicly accessible now)

| Surface | URL |
|---------|-----|
| Frontend | https://www.vectraflow.xyz |
| Backend API | https://backend-deep-admin-s-projects.vercel.app |

```bash
# Hit the live API right now
curl https://backend-deep-admin-s-projects.vercel.app/v1/sanctions/screen \
  -H "x-api-key: vf_demo_playground_key_hkfintech2026" \
  -H "Content-Type: application/json" \
  -d '{"names":["ACE ELECTRONIC HK CO., LIMITED"]}'
# → {"success":true,"data":{"clear":false,"entities":[{"name":"ACE ELECTRONIC HK CO., LIMITED","sanctioned":true,...}]}}
```

### Run locally (zero setup, sandbox mode)

```bash
npm install --prefix backend
npm install --prefix frontend
cd backend && npm run dev     # http://localhost:3001
cd frontend && npm run dev    # http://localhost:3000
```

For live on-chain mode, set `ORACLE_PRIVATE_KEY`, `ESCROW_ADDRESS`, `VAULT_COP_ADDRESS`, `MOCK_USDC_ADDRESS`, and `ANTHROPIC_API_KEY` in `backend/.env`.

---

## Git history (proof of timeline)

```
a8ac88a  Jun 6, 18:51  chore: init repo
f06b2f7  Jun 6, 18:59  chore: scaffold project structure
4be71e6  Jun 6, 19:02  feat(contracts): add MarketVault and TradeEscrow
ef774af  Jun 6, 19:03  fix(contracts): guard createEscrow against re-creation
7f0827a  Jun 6, 19:06  feat(backend): server foundation, types, chain stub, KB files
03dd8fb  Jun 6, 19:12  feat(backend): AI oracle + compliance harmonizer endpoints
d3876cd  Jun 6, 19:14  feat(backend): regulator lookup, trades list/ship, hero scenario
be84a24  Jun 6, 19:21  feat(frontend): Journey Map, Trade Form, Vault Dashboard, Regulator View
27a18b4  Jun 6, 19:25  docs: add demo seed data, BoL info, full README
a1cb70c  Jun 6, 20:05  security: prompt sanitization, sanctions normalization, input limits
297a3d3  Jun 6, 22:53  feat: add Vectra Flow public API layer (/v1/) + redesign frontend
fa36259  Jun 7, 10:11  feat: migrate to design system — light mode, zero radius
798e5ff  Jun 7, 11:07  chore: add HONESTY.md, Vercel config, simplify backend for deploy
1e84218  Jun 7, 11:14  feat: mobile responsive nav + update docs with live deployment URLs
4bc5ad7  Jun 7, 11:24  feat: apply Vectra Flow v2 brand identity — teal/emerald palette + logo
9266818  Jun 7, 11:28  feat: add logo to footer + green V favicon
```

Everything from first commit to current state: started from an empty repo, deployed live at https://www.vectraflow.xyz.
