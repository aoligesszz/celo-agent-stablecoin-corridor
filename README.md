<p align="center">
  <img src="public/logo.png" alt="Celo Stablecoin Corridor Agent Logo" width="112" />
</p>

<h1 align="center">Celo Stablecoin Corridor Agent</h1>

<p align="center">
  <strong>Celo "Agents Open for Business" Hackathon — Track 1: Stablecoin Corridors</strong><br/>
  ERC-8004 Agent ID <code>10220</code> · Celo Mainnet (<code>chainId: 42220</code>) · Attribution Tag <code>celo_ece06f6283ef</code>
</p>

<p align="center">
  <a href="https://celo-stablecoin-corridor.pages.dev"><strong>Live Web Demo</strong></a> ·
  <a href="docs/demo/corridor-agent-demo.mp4"><strong>Demo Video (75s MP4)</strong></a> ·
  <a href="docs/demo/demo-script-en.md"><strong>English Walkthrough Script</strong></a> ·
  <a href="https://celoscan.io/address/0xA8a82Fe49c22fc06Eb6CB7a1E417a3A56f516128"><strong>Agent Wallet on Celoscan</strong></a>
</p>

---

## Overview

**Celo Stablecoin Corridor Agent** is an FX and cross-border payout routing agent built on **Celo Mainnet (`42220`)**. Given a send amount and fiat currency pair (such as `USD → GBP`, `USD → PHP`, `EUR → USD`, `USD → KES`, `USD → BRL`, `USD → NGN`, or `USD → MXN`), the agent:

1. Pulls **live fiat FX rates** (`open.er-api.com`, fallback `api.frankfurter.dev`), **live stablecoin & CELO USD prices** (`api.coingecko.com`), and **live Celo Mainnet gas prices** (`https://forno.celo.org`) — all keyless public endpoints.
2. Computes and ranks three Celo stablecoin settlement paths side-by-side (**`USDC`**, **`cUSD (USDm)`**, and **`USDT`**) by estimated net recipient payout, effective rate, total cost breakdown (peg spread + channel fee + Celo gas), and settlement ETA.
3. Explicitly labels **empirical (measured)** corridor benchmarks versus **estimated** model paths without fabricating unverified rates, and surfaces mandatory operational settlement guardrails (such as Wise GBP inbound routing via Krak).
4. Verifies its own **ERC-8004 Agent Identity (`#10220`)** live via read-only Celo Mainnet JSON-RPC contract calls and includes an opt-in local CLI path using `@celo/attribution-tags` (`toDataSuffix('celo_ece06f6283ef')`).

---

## Live Demo & Media

- **Public Live Demo**: [https://celo-stablecoin-corridor.pages.dev](https://celo-stablecoin-corridor.pages.dev)
- **Demo Video (75s, 1280×720 H.264 with English Captions)**: [`docs/demo/corridor-agent-demo.mp4`](docs/demo/corridor-agent-demo.mp4)
- **English Subtitles & Script**: [`docs/demo/subtitles-en.srt`](docs/demo/subtitles-en.srt) · [`docs/demo/demo-script-en.md`](docs/demo/demo-script-en.md)

### Screenshots

| Live Corridor Quotes (`USD → GBP`) | On-Chain ERC-8004 Verification (`#10220`) |
|---|---|
| ![Corridor Quotes USD to GBP](docs/screenshots/01-quotes-usd-gbp.png) | ![On-Chain ERC-8004 Identity Verification](docs/screenshots/05-onchain-identity.png) |

Additional captured views in [`docs/screenshots/`](docs/screenshots):
- [`02-execution-playbook-gbp.png`](docs/screenshots/02-execution-playbook-gbp.png) — 3-way cost breakdown, step-by-step playbook, and Wise/Krak/Wirex operational guardrail
- [`03-quotes-usd-php.png`](docs/screenshots/03-quotes-usd-php.png) — `USD → PHP` measured remittance rail to Maya (`~0.30%` all-in loss)
- [`04-quotes-eur-usd.png`](docs/screenshots/04-quotes-eur-usd.png) — `EUR → USD` estimated model comparison with transparent provenance badges

---

## Architecture

```mermaid
flowchart LR
  UI["React + TypeScript Web UI<br/>(Corridor Quotes & Identity)"] --> Edge["/api/market Edge Function<br/>(Cloudflare Pages) + Direct API Fallback"]
  UI --> Model["src/lib/corridorModel.ts<br/>(USDC / cUSD / USDT Router)"]
  UI --> RPC["src/lib/celoIdentity.ts<br/>(Read-Only JSON-RPC Verifier)"]
  Edge --> FX["open.er-api.com /<br/>api.frankfurter.dev"]
  Edge --> CG["api.coingecko.com<br/>(cUSD, USDC, USDT, CELO)"]
  RPC --> Celo["Celo Mainnet RPC<br/>https://forno.celo.org (42220)"]
  CLI["scripts/demo-attributed-tx.mjs<br/>(Disabled by Default Dry-Run)"] --> Attr["@celo/attribution-tags<br/>toDataSuffix('celo_ece06f6283ef')"]
  Attr --> Celo
```

### Repository Structure

- `src/lib/constants.ts` — Celo mainnet constants, ERC-8004 registry/wallet addresses, native stablecoin contracts, and currency metadata
- `src/lib/liveRates.ts` — Keyless live FX, CoinGecko peg, and Celo gas fetcher with `/api/market` edge support and graceful fallbacks
- `src/lib/corridorModel.ts` — Pure deterministic multi-corridor quoting engine separating empirical benchmarks from model estimates
- `src/lib/celoIdentity.ts` — Read-only Celo Mainnet verifier (`ownerOf`, `tokenURI`, `name`, `eth_getBalance`, `balanceOf`, and `registerTx`/`setURITx` attribution suffix verification)
- `functions/api/market.ts` — Cloudflare Pages Function caching live FX and CoinGecko prices at the edge
- `scripts/quote-cli.mjs` — Terminal CLI for comparing live corridor quotes
- `scripts/demo-attributed-tx.mjs` — Safe dry-run by default; opt-in attributed quote-attestation transaction script

---

## Corridor Cost Model & Data Sources

All quotes combine **live mid-market FX** and **live CoinGecko stablecoin peg spreads** plus **live Celo Mainnet gas** (`eth_gasPrice * 65,000` units) with transparent channel cost provenance:

| Corridor | Recommended Rail | Channel Cost | Provenance | Operational Rule / Source |
|---|---|---|---|---|
| **USD → GBP** (`USDC`) | Celo `USDC` → Coinbase Advanced Spot (`USDC/GBP`) → Krak → Wise | **~0.01%** all-in conversion | **Empirical (Measured)** | **Mandatory Guardrail**: Wise GBP inbound **must** route via Krak same-name UK FPS; direct Wirex GBP deposits into Wise are returned/rejected and must transit Krak first. |
| **USD → PHP** (`USDC`) | Celo `USDC` → Remittance Corridor → Maya PHP | **~0.30%** comprehensive loss | **Empirical (Measured)** | Measured USD→PHP remittance channel payout into Maya wallet. |
| **USD → GBP / PHP** (`cUSD`, `USDT`) | Mento swap / Spot off-ramp | **0.16% – 0.50%** + peg spread | **Estimated (Model)** | Conservative Mento swap (`0.15%–0.20%`) and exchange off-ramp (`0.35%–0.45%`) assumptions. |
| **Major Pairs** (`EUR↔USD`, `GBP→USD`, `EUR→GBP`) | Institutional spot / Mento `cEUR` | **0.25% – 0.40%** (+ `0.15%` non-USD on-ramp) | **Estimated (Model)** | Conservative spread/fee assumptions atop live FX & CoinGecko pegs. |
| **Emerging Mento Rails** (`→ KES`, `→ BRL`, `→ NGN`, `→ MXN`) | Celo `cUSD (USDm)` → Mento (`KESm`/`BRLm`/`NGNm`/`MXNm`) | **0.50% – 0.75%** | **Estimated (Model)** | Models Celo Mento local stablecoin liquidity (`0.50%`) vs. regional `USDC`/`USDT` desks (`0.65%–0.75%`). |

### Live Public Data Endpoints (Keyless)
- **Fiat FX**: `https://open.er-api.com/v6/latest/USD` (primary) and `https://api.frankfurter.dev/v1/latest` (fallback)
- **Stablecoin & CELO Prices**: `https://api.coingecko.com/api/v3/simple/price?ids=celo-dollar,usd-coin,tether,celo&vs_currencies=usd`
- **Celo Mainnet RPC**: `https://forno.celo.org` (`chainId: 42220`)

---

## ERC-8004 On-Chain Identity & Attribution

- **Network**: Celo Mainnet (`chainId: 42220`)
- **Agent ID**: `10220`
- **ERC-8004 Identity Registry**: [`0x8004A169FB4a3325136EB29fA0ceB6D2e539a432`](https://celoscan.io/address/0x8004A169FB4a3325136EB29fA0ceB6D2e539a432)
- **Agent Wallet**: [`0xA8a82Fe49c22fc06Eb6CB7a1E417a3A56f516128`](https://celoscan.io/address/0xA8a82Fe49c22fc06Eb6CB7a1E417a3A56f516128)
- **Official Attribution Tag**: `celo_ece06f6283ef`
- **Attribution Data Suffix** (`toDataSuffix('celo_ece06f6283ef')`):
  `0x63656c6f5f656365303666363238336566110080218021802180218021802180218021`
- **Registration Transactions**:
  - `register`: [`0x682a9a7391617b10511c752c8f8192374539b8768de5dc6b7399c91ac8aad5e9`](https://celoscan.io/tx/0x682a9a7391617b10511c752c8f8192374539b8768de5dc6b7399c91ac8aad5e9)
  - `setAgentURI`: [`0x5bc037ca4d423889ceb62ceedae0d18ff9cc6766fd4a0371cea2d4e04a0269d6`](https://celoscan.io/tx/0x5bc037ca4d423889ceb62ceedae0d18ff9cc6766fd4a0371cea2d4e04a0269d6)

> **Note on `tokenURI(10220)`**: The registry's `ownerOf(10220)` returns `0xA8a82Fe49c22fc06Eb6CB7a1E417a3A56f516128` directly, and both registration transactions carry the verified `celo_ece06f6283ef` calldata suffix. The original `setAgentURI` transaction used a `0x20` offset framing instead of `0x40`, so `tokenURI(10220)` returns 32 raw bytes (`0x...0311`); the Identity UI handles this cleanly and decodes the verified EIP-8004 JSON payload directly from `registerTx` calldata.

---

## Local Setup & CLI Usage

### 1. Run the Web App Locally

```bash
npm install
npm run dev
```

Or build and serve the production bundle with the local `/api/market` proxy:

```bash
npm run build
node scripts/preview-with-api.mjs
```

### 2. Run Unit Tests

```bash
npm test
```

### 3. CLI Corridor Quoter

```bash
node scripts/quote-cli.mjs --amount 1000 --from USD --to GBP
node scripts/quote-cli.mjs --amount 1000 --from USD --to PHP --json
```

### 4. Attributed On-Chain TX Demo (Safe Dry-Run by Default)

By default (`ENABLE_ONCHAIN_DEMO` unset or `false`), the script **never** reads private keys and **never** broadcasts a transaction — it generates the `@celo/attribution-tags` calldata and runs a read-only `eth_estimateGas` against Celo Mainnet:

```bash
node scripts/demo-attributed-tx.mjs
```

To execute an opt-in 0-CELO quote-attestation self-transaction locally using your own key file (never commit `.env` or `.wallet-key`):

```bash
ENABLE_ONCHAIN_DEMO=true CELO_KEY_FILE=/path/to/.wallet-key node scripts/demo-attributed-tx.mjs
```

---

## Contact

- **X (Twitter)**: [@aoligeiak](https://x.com/aoligeiak)
- **Telegram**: [@ligeilab](https://t.me/ligeilab)
