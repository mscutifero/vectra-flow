# Vectra Flow — The Settlement Layer Beneath the Rails

> **HKTE Fintech Hackathon 2026** · Track: HK Financial Infrastructure
> *Programmable CNH clearing for LatAm–China cross-border trade*

Vectra Flow is the **infrastructure layer fintechs plug into** to pay and finance overseas
suppliers. One REST API gives them AI compliance, on-chain escrow, and isolated market vaults —
with every dollar clearing through Hong Kong. The fintech keeps the customer; we move the money.

```bash
curl https://backend-deep-admin-s-projects.vercel.app/v1/escrow/create \
  -H "x-api-key: vf_live_…" \
  -d '{ "importer":"Maria Restrepo", "exporter":"Shenzhen Brightway",
        "amount":4500, "corridor":["CO","HK","CN"],
        "goodsCategory":"Consumer Electronics" }'
# → { "escrowState": "FUNDED", "settledIn": "41s" }
```

## What's inside

| Surface | What it does |
|---|---|
| **`/v1/*` public API** | The product. Key-authed, rate-limited, metered endpoints any fintech integrates against. |
| **Developer console** (`/developers`) | Live in-browser playground that calls the real `/v1` API, with cURL/JS/Python snippets, usage metering, and pricing tiers. |
| **Trade console** (`/trade`) | The same pipeline as a guided 4-step wizard: compliance → credit → escrow → oracle release. |
| **Market vaults** (`/vault`) | Isolated per-corridor liquidity with emergency freeze. |
| **Regulator view** (`/regulator`) | Zero-PII compliance-trail verification for HKMA / SFC. |

## The `/v1` API

| Endpoint | Powered by |
|---|---|
| `POST /v1/sanctions/screen` | Deterministic OFAC SDN match (19,023 entries) |
| `POST /v1/compliance/harmonize` | Claude `claude-opus-4-8` → multi-jurisdiction passport + Travel Rule |
| `POST /v1/compliance/credit-score` | Claude `claude-haiku-4-5` → trade-finance underwriting |
| `POST /v1/escrow/create` | Base Sepolia — create + fund escrow from the vault |
| `POST /v1/escrow/verify` | Claude vision reads the Bill of Lading → on-chain release |
| `GET  /v1/escrow/:id` | Escrow state (store + chain) |
| `GET  /v1/vault/status` | Live corridor vault liquidity |
| `GET  /v1/keys/usage` | Per-key metering |

Auth: `x-api-key` → SHA-256 → SQLite lookup. Tiers: sandbox / starter / growth / enterprise,
each with its own rate limit and monthly quota.

## Why it wins

| Criterion | How Vectra Flow scores |
|---|---|
| **Innovation** | AI oracle auto-releases escrow; isolated vaults bring Morpho-Blue risk isolation to TradeFi. |
| **Impact & scale** | $900B LatAm–China corridor; SME capital access; the API model scales to any fintech. |
| **Feasibility** | Runs today on Base Sepolia + Claude structured output. Live demo key, zero-setup sandbox. |
| **HK alignment** | Every trade clears through the HK CNH vault; compliance follows HKMA / AMLO / FATF. |
| **Presentation** | A live, clickable API playground + on-chain settlement = a concrete, dramatic demo. |

## Live deployment

| Surface | URL |
|---------|-----|
| **Frontend** | https://www.vectraflow.xyz |
| **Backend API** | https://backend-deep-admin-s-projects.vercel.app |

Both are deployed on Vercel and publicly accessible. The backend runs in **sandbox mode** (simulated chain) — all AI endpoints (Claude) and sanctions screening are fully live.

## Run it

### Live mode vs. sandbox

The backend auto-detects its mode:

- **Live** — when `ORACLE_PRIVATE_KEY` + the three contract addresses are valid, every escrow/vault
  action is a real Base Sepolia transaction.
- **Sandbox** — if those are missing or still placeholders, the chain layer is simulated in memory.
  The whole product still runs end-to-end (compliance, sanctions, playground, dashboards) from a
  fresh clone with **zero setup** — so a demo can never be killed by a flaky RPC or an unfunded wallet.

`GET /health` reports the active `chainMode`.

### Quick start (local)

```bash
npm install --prefix backend
npm install --prefix frontend

# backend (.env optional in sandbox mode; required for live on-chain)
cp .env.example backend/.env   # fill ANTHROPIC_API_KEY at minimum
cd backend && npm run dev      # http://localhost:3001

# frontend
cd frontend && npm run dev     # http://localhost:3000
```

Only `ANTHROPIC_API_KEY` is needed for the AI features; everything chain-related falls back to
sandbox if unset.

## Demo guide (90 seconds)

1. **Dashboard** → the positioning, live network stats, SWIFT-vs-Vectra comparison.
2. **Developers** → hit **Sanctions screen** in the playground — it returns a real OFAC hit on
   *ACE ELECTRONIC HK CO., LIMITED*. Then run **Compliance harmonize** (live Claude) and watch the
   usage meter tick up. Copy the cURL snippet — this is what a fintech integrates.
3. **New Trade** → run the pre-filled hero scenario end to end: compliance passport → fund escrow →
   upload a Bill of Lading → AI oracle (Claude vision) reads the document and releases on-chain.
   No document handy? Step 4 has one-click **sample B/Ls** — the *valid* one releases, the
   *mismatched* one is rejected. Copy the tx hash.
4. **Regulator** → paste the hash → **COMPLIANCE TRAIL INTACT** with zero PII.
5. **Vaults** → emergency-freeze the corridor; note other corridors are unaffected.

## Tech stack

| Layer | Technology |
|---|---|
| Public API | Node.js 20 · TypeScript · Express · SQLite metering |
| AI | Anthropic Claude (`claude-opus-4-8`, `claude-haiku-4-5`) · Zod structured output |
| Chain | Solidity 0.8.20 · Base Sepolia · ethers v6 · thirdweb |
| Frontend | Next.js 14 · Tailwind · framer-motion · lucide-react |

## Out of scope (by design)

Real custody/licensing · production auth · mainnet. *We demo the mechanism, not a licensed processor.*

---

*"Hong Kong is not where we incorporated. Hong Kong is where every dollar clears."*
