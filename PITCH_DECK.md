# Corridor — Pitch Deck
## HKTE Hackathon 2026 · Hybrid Sequoia + Oren Klaff Template

> **Pitch expert notes** are inline in *italics*. Remove before presenting.

---

## ⚡ PRE-PITCH MINDSET (Klaff: Frame Control)

*Before you walk in: You are NOT asking for their approval. You are showing them a problem they admitted exists, and the solution they couldn't build. The frame is: "We built what incumbents said was impossible." Hold that frame. Never break it. If a judge challenges you, prize-flip: "That's a good question — here's why that objection actually confirms our thesis."*

---

## SLIDE 1 — THE HOOK
**Title:** "How many countries? How many policies?"

**Headline:** *We built the answer.*

**Body:**
> "A payment from LatAm to China — how many countries? How many policies? People who've worked on this for years are still trying to mitigate it."
>
> — The brief that launched this hackathon

Those aren't our words. They're the exact problem statement from the challenge organizers.

**We took them literally.**

**Speaker notes (Klaff — Pattern Interrupt):**
*Open with silence. Show this slide. Read the quote slowly. Then: "We didn't try to solve part of this problem. We built infrastructure that eliminates it — programmatically, automatically, with AI and blockchain as the two load-bearing pillars. Not as buzzwords. As the actual mechanism."*

*Why this works: You've borrowed their authority and reflected it back. The judges feel heard AND they want to see where you're going.*

**Visual:** Dark slide. White text. The quote in large font, attributed. Nothing else. Maximum contrast.

---

## SLIDE 2 — THE PRIZE FRAME
**Title:** Maria's 5 Days

**Headline:** She loses $315 every single time. Your fintech loses her trust. We fix both.

**Body:**

```
Maria Restrepo
SME importer, Bogotá, Colombia
Buying 1,000 USB-C power banks from Shenzhen

Current reality:
• Day 1: Wire transfer initiated
• Day 3: SWIFT correspondent routing
• Day 5: Funds arrive (maybe)
• Total cost: 4% FX spread + fees = ~$315 on a $4,500 order
• Capital gap: She can't even afford the goods upfront

Corridor:
• Day 0: Vault funds escrow in seconds
• AI verifies shipment doc
• Contract releases automatically
• Cost: 40 bps = $18
• Capital gap: Solved by the lending pool
```

**Speaker notes (Klaff — Prize + Emotion):**
*"Maria is not a user persona. She's 200 million SME importers across Latin America who are systematically excluded from global trade because the infrastructure was built for banks, not businesses. Your fintech wants these customers. We make them accessible — compliantly, instantly, cheaply. We're not asking you to take a bet on us. We're asking you to recognize an inevitability."*

*Why this works: Emotional hook (Maria) + quantified pain ($315) + prize flip (fintechs need US, not the other way around).*

**Visual:** Split screen — left: timeline of pain (slow, expensive). Right: Corridor timeline (instant, cheap). Use red vs green color coding.

---

## SLIDE 3 — THE BIG IDEA
**Title:** Programmable Money for Trade

**Headline:** Hong Kong, reimagined as a clearing hub that fintechs can call with an API.

**Body:**

**One sentence:** Corridor makes Hong Kong's CNH clearing infrastructure programmatically accessible to any fintech via smart contracts, AI compliance, and on-chain escrow — so a Colombian importer can pay a Chinese supplier in under 60 seconds with full regulatory proof.

**One number:** $900 billion. That's the annual LatAm-China trade corridor. Less than 0.01% of it flows through infrastructure as modern as what we built last night.

**One visual:** The HK node at the center of a web connecting CO, BR, MX (left) to CN (right).

**Speaker notes (Klaff — Inevitable Frame):**
*"The technology to do this has existed for 3 years: stablecoins, AI document understanding, programmable smart contracts. What was missing was someone willing to assemble it into a compliant, usable product designed specifically for the trade finance use case. That's Corridor. The question isn't whether this will happen. The question is who builds it."*

**Visual:** HK at center of the web. Animated if possible. Strong, clean, inevitable.

---

## SLIDE 4 — PROBLEM
**Title:** Three Walls, One Trade

**Headline:** Cross-border SME trade fails at compliance, capital, and trust — simultaneously.

**Body:**

| Wall | What breaks | Cost |
|------|-------------|------|
| **Compliance fragmentation** | 3 jurisdictions × different rules = weeks of manual work | Delays kill deals |
| **Capital gap** | Buyers can't pre-fund; suppliers won't ship without payment | $2.5T trade finance gap globally (ADB) |
| **Trust deficit** | No trustless escrow across borders = 30-day manual arbitration | $40-70 intermediary deductions per wire (SWIFT) |

**The compounding effect:** Even if you solve one wall, the other two kill the deal.

**Why now:** Incumbents built for banks. SMEs got the leftovers.

**Speaker notes:**
*"These aren't three separate problems. They're one system failure — the correspondent banking model was designed when digital didn't exist. It's not malicious. It's architectural. And architectural problems require architectural solutions."*

**Visual:** Three brick wall icons with an SME importer blocked in front of them.

---

## SLIDE 5 — WHY EXISTING SOLUTIONS FAIL
**Title:** Good Products. Wrong Architecture.

**Headline:** Everyone solved pieces. Nobody solved the system.

**Body:**

| Solution | What they do | Fatal flaw |
|----------|-------------|------------|
| **Legacy banks** | International wires | 3-5 days, 2-4% fees, no API |
| **Fintech apps** (Wise, Airwallex) | Fast FX transfer | No trade verification, no escrow, no financing |
| **Pure crypto / OTC** | Fast settlement | No compliance, no fiat off-ramp in China |
| **LiquidTrust** ($4M seed, J.P. Morgan) | Bank-based B2B escrow | Manual release, no oracle, no financing, off-chain opaque |

**The gap:** Nobody combines AI-verified escrow + crowd financing + compliance proof in one programmable API.

**Speaker notes (Klaff — Competitor as Social Proof):**
*"LiquidTrust just raised $4M with J.P. Morgan backing for manual bank-based escrow. That validates the market. But manual + bank-based is exactly the architecture we're replacing. They protect money that already exists, and release it manually. We unlock money that doesn't exist yet, and release it automatically."*

**Visual:** 2×2 matrix: X-axis = Automation, Y-axis = Financing. Corridor in top-right quadrant alone.

---

## SLIDE 6 — OUR SOLUTION
**Title:** Corridor

**Headline:** The rail beneath the rails — infrastructure fintechs plug into, not compete with.

**Body:**

**What we are:** Non-custodial B2B trade infrastructure. Fintechs operate the rail. We provide:

```
API / SDK
    ↓
AI Compliance Harmonizer   →  Compliance passport (3 jurisdictions, auto-filed)
AI Credit Scorer           →  Instant financing approval
AI Oracle                  →  Bill of Lading verification
    ↓
Smart Contract Layer
    ├── MarketVault (isolated per corridor: COP/CNH, BRL/CNH...)
    └── TradeEscrow (auto-releases when oracle confirms shipment)
    ↓
Hong Kong CNH Clearing Hub
    ↓
Chinese Supplier (CNY, T+0)
```

**Key design decision:** Isolated Market Vaults. One corridor freezes → others unaffected. Risk-isolated from day one.

**Speaker notes:**
*"We're not a fintech. We have no money-transmitter license to get. We're infrastructure — like Stripe is to payments, but for trade finance. The fintech plugs in, their customers get a seamless experience, and we handle the compliance, capital, and settlement layer."*

**Visual:** Clean architecture diagram (CO→HK→CN flow with vault + escrow layer).

---

## SLIDE 7 — THE AI + BLOCKCHAIN COMBO
**Title:** Not a Gimmick. Both Load-Bearing.

**Headline:** Remove AI → manual compliance, no oracle. Remove blockchain → no trustless escrow, no proof.

**Body:**

**AI does:**
- Map 3-jurisdiction compliance obligations in seconds (Colombia UIAF + Hong Kong AMLO + China SAFE)
- Verify Bill of Lading against Purchase Order via document vision
- Credit-score the importer for instant financing decisions

**Blockchain does:**
- Hold funds in non-custodial escrow (no money-transmitter license)
- Auto-release when oracle confirms — no human in the loop
- Anchor compliance passport hash on-chain (verifiable by regulator, no PII)
- Isolated vault architecture prevents systemic risk contagion

**The compound:** AI removes the information asymmetry. Blockchain removes the trust requirement. Together: a fully automated, fully auditable trade settlement.

**Objection pre-empt:** *"Why not just a database?"* → Regulator in HK can verify a trade from Colombia without trusting us — they verify the on-chain hash. A database requires trusting Corridor. The chain doesn't.

**Visual:** Two pillars holding up a bridge. AI on left, Blockchain on right. "Trade Settlement" on the bridge.

---

## SLIDE 8 — HONG KONG AS THE STRATEGIC HUB
**Title:** Hong Kong Is Where Every Dollar Clears

**Headline:** Not where we incorporated. Where the architecture lives.

**Body:**

**Why HK is structurally central (not cosmetic):**

1. **CNH Clearing:** HK processes ~HKD 11 trillion daily in offshore yuan — the world's largest CNH hub. Every Corridor trade routes through the HK vault in CNH.

2. **Regulatory alignment:** Compliance passport follows HKMA AML/CFT guidelines as primary standard. The Regulator View is built for HKMA/SFC verification.

3. **Project mBridge:** HK-CN-UAE-Thailand CBDC cross-border pilot validates exactly this architecture. Corridor is the private-sector complement.

4. **FATF Travel Rule:** HK enforced June 2023 via AMLO amendment. We implement it programmatically — originator/beneficiary fields auto-populated in every passport.

5. **Greater Bay Area:** As GBA capital flows expand, the HK clearing layer becomes MORE strategic, not less.

**Speaker notes:**
*"We didn't put HK in the deck to appeal to this hackathon. HK is literally the node where every trade clears in our architecture. The vault is denominated in CNH. The compliance passport follows HKMA guidelines. The regulator view is built for HKMA/SFC. If you removed HK from Corridor, the product doesn't work."*

**Visual:** Map of LatAm → HK → CN with dollar amounts. HK node glowing.

---

## SLIDE 9 — BUSINESS MODEL
**Title:** Revenue at Two Moments. Both Programmatic.

**Headline:** We capture value at the exact milliseconds of highest leverage.

**Body:**

**Fee 1: Flat Compliance Fee — $2.00 per trade**
- Captured at: API initialization (before any settlement)
- What it covers: AI harmonization compute, sanctions screening, blockchain anchoring
- Collected regardless of whether the trade settles

**Fee 2: Protocol Spread — 40 basis points**
- Captured at: Smart contract settlement (Hong Kong CNH clearing)
- Applied to: Total transaction volume
- Traditional cost: 2-4% (banks) → Our cost: 0.40% → **10x cheaper for the importer, captured as margin**

**Unit economics at scale:**
```
$100M monthly volume:
  Compliance fees: ~22,000 trades × $2 = $44,000/month
  Protocol spread: $100M × 0.40% = $400,000/month
  Total: ~$444,000/month at $100M volume
```

**Future revenue:** Financing take-rate (when we operate the pool), SaaS tiers for API access, white-label fintech licensing.

**Speaker notes:**
*"The business model is designed so revenue scales with volume, not headcount. We're not selling consulting. We're taking a spread on every dollar that flows through the protocol. At $1B monthly volume — which is less than 1% of the SAM — that's $4.4M/month."*

**Visual:** Revenue timeline chart (Year 1 conservative → Year 3 growth). Two distinct fee capture moments highlighted on the flow diagram.

---

## SLIDE 10 — MARKET SIZE
**Title:** $287B and Growing

**Headline:** We need 0.1% to be a $100M revenue business.

**Body:**

```
TAM: $287B
China–Latin America annual trade highway
(MOFCOM 2024 data)

SAM: $130B
SME-controlled segment — the underserved majority
who pay disproportionate fees and face systematic exclusion

SOM: $4.2B
Target in 18-24 months via 3-5 major LatAm fintech partnerships
```

**Why SMEs are the unlock:**
- Banks build for enterprises (>$10M transactions)
- Crypto is inaccessible for non-technical importers
- Corridor hits the $5K–$500K sweet spot — Maria's segment

**Tailwinds:**
- China-LatAm trade +22% YoY (post-COVID recovery)
- Stablecoin regulatory clarity improving globally
- HK Web3 sandbox accelerating institutional adoption

**Visual:** TAM/SAM/SOM concentric circles. Growth trendline for China-LatAm trade.

---

## SLIDE 11 — TRACTION + ROADMAP
**Title:** Built in 24 Hours. Designed for Years.

**Headline:** Working demo today. Production path clear.

**Body:**

**What exists now (24h hackathon build):**
- ✅ Smart contracts deployed (Base Sepolia): MarketVault + TradeEscrow
- ✅ AI Compliance Harmonizer: 11 obligations, 3 jurisdictions, <10s
- ✅ AI Oracle: Bill of Lading verification → on-chain auto-release
- ✅ Regulator View: tx hash → compliance trail, zero PII
- ✅ Vault isolation: freeze BRL/CNH → COP/CNH unaffected

**Production roadmap:**
```
Phase 1 (0-6 months): Production
  ├── Real contract audits (Certik/OpenZeppelin)
  ├── thirdweb Engine for oracle key management
  ├── Chainlink CCIP for decentralized oracle
  └── First fintech pilot partner

Phase 2 (6-18 months): Scale
  ├── 3-5 LatAm fintech integrations
  ├── Real OFAC + UIAF + SAMR API feeds
  ├── MXN/CNH + BRL/CNH vaults live
  └── HK correspondent bank partnership

Phase 3 (18-36 months): Ecosystem
  ├── Trade credit protocol
  ├── Cross-chain (Solana, other L2s)
  └── CBDC bridge (Project mBridge integration)
```

**Visual:** Timeline with milestone markers. Current position clearly marked.

---

## SLIDE 12 — THE CLOSE
**Title:** They Protect the Payment. We Make the Payment Possible.

**Headline:** *Infrastructure for fintechs. Capital for importers. Compliance for regulators. Proof for everyone.*

**Body:**

**The one-line pitch:**
> Corridor is the programmable CNH clearing rail that turns Hong Kong into a real-time compliance hub — replacing 5-day bank wires with 60-second AI-verified, on-chain-settled trade finance for LatAm-China SMEs.

**Why we win:**
- Incumbents (LiquidTrust) solve escrow. We solve escrow + financing + compliance + oracle.
- HK is architecturally central, not cosmetically labeled.
- AI and blockchain are each essential — neither is decorative.
- Non-custodial = no license = buildable now, investable immediately.

**The ask:** [For hackathon: prize + mentorship + pilot connections]

**Closing line (say this out loud, then stop talking):**
> *"Transparent. Fast. Efficient. Safe. That's Corridor."*

**Speaker notes (Klaff — Strong Close):**
*End with silence. Let the last slide sit. Don't fill the air. If they're writing notes, you won. If they're asking questions immediately, you won. The strongest close is confidence — not a call to action, not a recap. Just the tagline and silence.*

**Visual:** The Corridor logo + tagline + QR code to the GitHub repo. Clean. Nothing else.

---

## APPENDIX A — OBJECTION HANDLING

*(Have these ready for Q&A. Don't volunteer them.)*

**"What if the AI makes a wrong compliance decision?"**
> "Good question — and we anticipated it. The LLM harmonizes and explains. The safety-critical decisions — sanctions screening, threshold checks — are deterministic code, not AI. A sanctioned entity cannot slip through because the AI 'feels good about it.' The code blocks it."

**"Why blockchain and not a database?"**
> "A regulator in Hong Kong can verify a trade from Colombia without trusting us. They paste the transaction hash. The hash on-chain matches the compliance passport we stored. A database requires trusting Corridor's servers. The blockchain doesn't require trusting anyone."

**"Aren't you a fintech? Don't you need a license?"**
> "We're non-custodial infrastructure. We never hold funds. The fintech holds the license and the customer relationship. We provide the rails. This is the same reason Stripe doesn't need a banking license — they're the infrastructure layer."

**"What's your moat?"**
> "Three things: the isolated vault architecture (takes time to replicate safely), the AI compliance KB (jurisdiction-specific, improves with each trade), and the network effect — once 3-5 LatAm fintechs integrate, their trade data trains a better oracle than anyone starting from scratch."

**"Is the oracle centralized?"**
> "For the demo, yes — we run the oracle. The production path is Chainlink CCIP with custom compute for document verification. We're honest about this. The mechanism is real; the decentralization is roadmap."

---

## APPENDIX B — STARTUP EVALUATION SCORECARD

*(Self-assessment against standard VC criteria — use this to stress-test your answers)*

| Criterion | Score | Honest Assessment |
|-----------|-------|-------------------|
| **Problem clarity** | 9/10 | Pain is real, quantified, acknowledged by the brief itself |
| **Solution fit** | 8/10 | Strong. Demo works. Architecture is sound. |
| **Market size** | 9/10 | $287B TAM, undeniable, growing |
| **Why now** | 8/10 | Stablecoins + AI maturity is real tailwind |
| **Team** | ?/10 | *Fill in your team slide — this is what judges Google* |
| **Business model** | 8/10 | Two fee moments, clear unit economics |
| **Competition** | 7/10 | LiquidTrust validates market, we differentiate clearly |
| **HK alignment** | 9/10 | Structural, not cosmetic — strongest card for this event |
| **Defensibility** | 7/10 | First-mover + data moat. Not impossible to copy. |
| **Demo quality** | 8/10 | Live AI oracle release is the wow moment |

**Overall investor-readiness:** Pre-seed fundable with a strong team slide. The product insight is there. The narrative is tight. The execution risk is the open question — answer it with the team.

---

## APPENDIX C — PITCH TIMING GUIDE

**3-minute version:**
- Slides 1-3 (Klaff frame): 60 seconds total
- Slides 4-5 (Problem/Competition): 30 seconds
- Slide 6-7 (Solution + AI+BC): 40 seconds
- Slide 8 (HK): 20 seconds
- Slide 9-10 (Business + Market): 20 seconds
- Slide 12 (Close): 10 seconds

**5-minute version:** Add Slides 11 (Roadmap) and slow down the demo section.

**Demo-only version (if separate demo slot):** Skip to demo immediately after Slide 3. Return to business model only if asked.

---

## DESIGN NOTES (for Canva/Google Slides)

- **Color palette:** Black (#0a0a0a) background · Blue (#1a56db) accent · Green (#057a55) for GO · Red (#e02424) for BLOCK · White text
- **Font:** Inter or Neue Haas Grotesk — clean, modern, financial
- **Slide count:** Max 12 content slides + appendix (don't show appendix unless Q&A)
- **No bullets on presentation slides** — use tables, diagrams, or single sentences
- **Every number needs a source** in the speaker notes (even if you don't say it on stage)
- **HK flag 🇭🇰** appears on Slides 3, 8, and 12 — repetition is intentional

---

*"Hong Kong is not where we incorporated. Hong Kong is where every dollar clears."*
