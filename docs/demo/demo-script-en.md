# Celo Stablecoin Corridor Agent — Demo Walkthrough Script (75s)

- **Video**: [`corridor-agent-demo.mp4`](./corridor-agent-demo.mp4) (1280×720, H.264, 75 seconds, burned-in English captions)
- **Subtitles**: [`subtitles-en.srt`](./subtitles-en.srt)
- **Agent Identity**: ERC-8004 Agent `#10220` on Celo Mainnet (`chainId: 42220`), Attribution Tag `celo_ece06f6283ef`

## Scene Breakdown

| Time | Scene | Visual (`docs/screenshots/`) | Narration / English Caption |
|---|---|---|---|
| `00:00 – 00:15` | **Scene 1: Live Quote (`USD → GBP`)** | `01-quotes-usd-gbp.png` | Welcome to the Celo Stablecoin Corridor Agent (ERC-8004 #10220). Using live `open.er-api.com` FX, live CoinGecko stablecoin pegs, and live Celo mainnet gas, the agent quotes `1,000 USD → GBP` and selects **Celo USDC → Coinbase Advanced Spot** (`~0.01%` measured spot cost) for an estimated **`£770.28 GBP`** payout. |
| `00:15 – 00:30` | **Scene 2: Cost Breakdown & Settlement Guardrail** | `02-execution-playbook-gbp.png` | All three Celo stablecoins (`USDC` 0.061%, `cUSD` 0.360%, `USDT` 0.466%) are compared side-by-side with exact peg spreads and sub-cent Celo gas. The step-by-step playbook surfaces a verified operational guardrail: **Wise GBP inbound must enter via Krak same-name UK FPS; direct Wirex GBP deposits are returned.** |
| `00:30 – 00:45` | **Scene 3: Empirical Remittance Rail (`USD → PHP`)** | `03-quotes-usd-php.png` | Selecting `USD → PHP` switches to the measured **Maya PHP** remittance rail (`~0.30%` comprehensive loss). At `1 USD = 64.0861 PHP`, the recipient receives **`₱63,861.06 PHP`** in 10–30 minutes, saving **`₱2,017.97`** compared to a 3.5% traditional bank wire. |
| `00:45 – 01:00` | **Scene 4: Transparent Provenance (`EUR → USD`)** | `04-quotes-eur-usd.png` | Pairs outside the measured set, such as `EUR → USD`, are transparently badged **`ESTIMATED MODEL`** with conservative off-ramp assumptions layered atop live FX (`1 EUR = 1.0825 USD`) and CoinGecko spreads, yielding **`$1,077.60 USD`** via Celo USDC. |
| `01:00 – 01:15` | **Scene 5: ERC-8004 On-Chain Verification** | `05-onchain-identity.png` | Switching to **On-Chain Identity** performs live read-only JSON-RPC checks against `https://forno.celo.org`: `ownerOf(10220)` matches wallet `0xA8a8...6128`, native CELO balance (`0.8549 CELO`) is live, and both `registerTx` and `setURITx` verify the official `celo_ece06f6283ef` attribution suffix. |
