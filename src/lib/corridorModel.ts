import {
  ATTRIBUTION_TAG,
  CELO_TOKENS,
  CURRENCIES,
  EMERGING_MENTO_CURRENCIES,
  type FiatCode,
  type StablecoinSymbol,
} from './constants';
import { getMidMarketRate, type MarketSnapshot } from './liveRates';

export type ProvenanceKind = 'empirical' | 'estimated';

export interface ExecutionStep {
  step: number;
  title: string;
  detail: string;
}

export interface CostBreakdown {
  onRampFeePct: number;
  pegSpreadPct: number;
  channelFeePct: number;
  channelFeeLabel: string;
  channelFeeMeasured: boolean;
  celoGasUsd: number;
  celoGasPct: number;
}

export interface CorridorQuote {
  id: StablecoinSymbol;
  stablecoin: StablecoinSymbol;
  onChainSymbol: string;
  tokenAddress: `0x${string}`;
  routeLabel: string;
  hops: string[];
  provenance: ProvenanceKind;
  provenanceSummary: string;
  midMarketRate: number;
  effectiveRate: number;
  sendAmount: number;
  sendCurrency: FiatCode;
  sendUsdEquivalent: number;
  stablecoinAmount: number;
  payoutAmount: number;
  receiveCurrency: FiatCode;
  totalCostPct: number;
  totalCostSourceUsd: number;
  costBreakdown: CostBreakdown;
  eta: string;
  warnings: string[];
  steps: ExecutionStep[];
  isCheapest: boolean;
}

export interface QuoteComparisonResult {
  sendAmount: number;
  from: FiatCode;
  to: FiatCode;
  midMarketRate: number;
  quotes: CorridorQuote[];
  cheapest: CorridorQuote;
  runnerUp: CorridorQuote;
  savingsVsRunnerUpPct: number;
  savingsVsRunnerUpReceive: number;
  traditionalBankCostPct: number;
  traditionalBankPayout: number;
  savingsVsBankReceive: number;
  market: MarketSnapshot;
}

const WISE_KRAK_GUARDRAIL =
  'Operational Guardrail (Verified): GBP payout to Wise MUST enter via Krak same-name UK FPS transfer. Direct Wirex GBP deposits into Wise are rejected/returned and must transit Krak first.';

const TRADITIONAL_WIRE_BENCHMARK_PCT = 3.5;

interface RouteSpec {
  stablecoin: StablecoinSymbol;
  routeLabel: string;
  hops: string[];
  provenance: ProvenanceKind;
  provenanceSummary: string;
  onRampFeePct: number;
  channelFeePct: number;
  channelFeeLabel: string;
  channelFeeMeasured: boolean;
  eta: string;
  warnings: string[];
  steps: ExecutionStep[];
}

function buildRouteSpecs(from: FiatCode, to: FiatCode): RouteSpec[] {
  const fromMeta = CURRENCIES[from];
  const toMeta = CURRENCIES[to];

  // 1. Empirical Benchmark Pair: USD -> GBP
  if (from === 'USD' && to === 'GBP') {
    return [
      {
        stablecoin: 'USDC',
        routeLabel: 'Celo USDC → Coinbase Advanced Spot → Krak → Wise GBP',
        hops: ['USD', 'USDC (Celo)', 'Coinbase Advanced GBP', 'Krak FPS', 'Wise GBP'],
        provenance: 'empirical',
        provenanceSummary:
          'Measured route: Coinbase Advanced USDC→GBP spot conversion (~0.01% all-in) + Krak same-name UK FPS bridge into Wise.',
        onRampFeePct: 0,
        channelFeePct: 0.01,
        channelFeeLabel: 'Coinbase Advanced USDC→GBP Spot (Measured)',
        channelFeeMeasured: true,
        eta: '15–45 min',
        warnings: [WISE_KRAK_GUARDRAIL],
        steps: [
          {
            step: 1,
            title: 'Acquire / Hold Native USDC on Celo',
            detail: `Fund wallet on Celo Mainnet with native USDC (${CELO_TOKENS.USDC.address}). Gas fee is < $0.001.`,
          },
          {
            step: 2,
            title: 'Deposit USDC to Coinbase & Convert on Advanced Spot',
            detail: `Execute USDC→GBP limit/spot conversion on Coinbase Advanced (~0.01% measured all-in cost). Attach attribution tag ${ATTRIBUTION_TAG} on Celo settlement.`,
          },
          {
            step: 3,
            title: 'Withdraw GBP to Krak Same-Name Account',
            detail:
              'Send GBP via UK Faster Payments (FPS) to your Krak account under the exact same legal beneficiary name.',
          },
          {
            step: 4,
            title: 'Forward GBP from Krak to Wise',
            detail:
              'Transfer GBP from Krak to Wise GBP account. Do NOT send GBP directly from Wirex to Wise (will be returned).',
          },
        ],
      },
      {
        stablecoin: 'cUSD',
        routeLabel: 'Celo cUSD (USDm) → Mento Swap → Coinbase Advanced → Krak → Wise GBP',
        hops: ['USD', 'cUSD (USDm)', 'Mento USDC', 'Coinbase Advanced GBP', 'Krak → Wise'],
        provenance: 'estimated',
        provenanceSummary:
          'Estimated Mento swap leg (0.15%) + measured Coinbase Advanced GBP leg (0.01%) + live cUSD peg spread.',
        onRampFeePct: 0,
        channelFeePct: 0.16,
        channelFeeLabel: 'Mento Swap (0.15% Est.) + Coinbase GBP (0.01% Meas.)',
        channelFeeMeasured: false,
        eta: '20–50 min',
        warnings: [WISE_KRAK_GUARDRAIL],
        steps: [
          {
            step: 1,
            title: 'Hold or Mint cUSD (USDm) on Celo',
            detail: `Use cUSD / USDm (${CELO_TOKENS.cUSD.address}) on Celo Mainnet.`,
          },
          {
            step: 2,
            title: 'Swap cUSD → USDC via Celo Mento / DEX',
            detail: `Swap cUSD to native USDC with conservative 0.15% slippage/fee budget and attribution tag ${ATTRIBUTION_TAG}.`,
          },
          {
            step: 3,
            title: 'Convert USDC → GBP on Coinbase Advanced',
            detail: 'Deposit USDC to Coinbase Advanced and convert to GBP (~0.01% measured cost).',
          },
          {
            step: 4,
            title: 'Bridge GBP via Krak to Wise',
            detail: 'Withdraw GBP to Krak (same legal name) and forward via UK FPS into Wise.',
          },
        ],
      },
      {
        stablecoin: 'USDT',
        routeLabel: 'Celo USDT → Exchange Spot Off-Ramp → Krak → Wise GBP',
        hops: ['USD', 'USDT (Celo)', 'Spot USDT/GBP', 'Krak FPS', 'Wise GBP'],
        provenance: 'estimated',
        provenanceSummary:
          'Conservative estimated model: 0.35% spot USDT/GBP off-ramp & withdrawal spread + live USDT peg variance.',
        onRampFeePct: 0,
        channelFeePct: 0.35,
        channelFeeLabel: 'USDT/GBP Spot Off-Ramp (Estimated)',
        channelFeeMeasured: false,
        eta: '20–60 min',
        warnings: [WISE_KRAK_GUARDRAIL],
        steps: [
          {
            step: 1,
            title: 'Hold Native USDT on Celo',
            detail: `Use native Celo USDT (${CELO_TOKENS.USDT.address}) with sub-cent gas.`,
          },
          {
            step: 2,
            title: 'Route USDT to GBP-Enabled Spot Venue',
            detail: `Transfer USDT on Celo (tagged ${ATTRIBUTION_TAG}) to an exchange supporting USDT/GBP spot liquidity.`,
          },
          {
            step: 3,
            title: 'Convert USDT → GBP',
            detail: 'Execute spot USDT/GBP order (estimated ~0.35% spread + maker/taker fee).',
          },
          {
            step: 4,
            title: 'Settle GBP via Krak → Wise',
            detail: 'Route GBP through same-name Krak UK FPS into Wise to avoid return/rejection.',
          },
        ],
      },
    ];
  }

  // 2. Empirical Benchmark Pair: USD -> PHP
  if (from === 'USD' && to === 'PHP') {
    return [
      {
        stablecoin: 'USDC',
        routeLabel: 'Celo USDC → Remittance Rail → Maya PHP',
        hops: ['USD', 'USDC (Celo)', 'Remittance Rail', 'Maya PHP'],
        provenance: 'empirical',
        provenanceSummary:
          'Measured route: USD→PHP remittance corridor payout to Maya wallet (~0.30% comprehensive all-in loss).',
        onRampFeePct: 0,
        channelFeePct: 0.3,
        channelFeeLabel: 'USD→PHP Remittance Rail to Maya (Measured)',
        channelFeeMeasured: true,
        eta: '10–30 min',
        warnings: [],
        steps: [
          {
            step: 1,
            title: 'Prepare Native USDC on Celo',
            detail: `Verify USDC balance (${CELO_TOKENS.USDC.address}) on Celo Mainnet.`,
          },
          {
            step: 2,
            title: 'Initiate Celo Attributed Transfer',
            detail: `Send USDC via Celo remittance off-ramp partner with data suffix ${ATTRIBUTION_TAG}.`,
          },
          {
            step: 3,
            title: 'FX Conversion to Philippine Peso',
            detail: 'Corridor settles USDC→PHP at ~0.30% measured comprehensive FX + rail fee.',
          },
          {
            step: 4,
            title: 'Direct Credit to Maya Wallet',
            detail: 'Recipient receives PHP directly inside their Maya account via InstaPay/PESONet.',
          },
        ],
      },
      {
        stablecoin: 'USDT',
        routeLabel: 'Celo USDT → Remittance / P2P Off-Ramp → Maya PHP',
        hops: ['USD', 'USDT (Celo)', 'PHP Off-Ramp', 'Maya PHP'],
        provenance: 'estimated',
        provenanceSummary:
          'Estimated route: 0.30% Maya payout base + 0.15% conservative USDT off-ramp spread + live USDT peg variance.',
        onRampFeePct: 0,
        channelFeePct: 0.45,
        channelFeeLabel: 'USDT→PHP Off-Ramp to Maya (Estimated)',
        channelFeeMeasured: false,
        eta: '15–40 min',
        warnings: [],
        steps: [
          {
            step: 1,
            title: 'Hold Native USDT on Celo',
            detail: `Prepare native Celo USDT (${CELO_TOKENS.USDT.address}).`,
          },
          {
            step: 2,
            title: 'Dispatch USDT to PHP Payout Desk',
            detail: `Send USDT on Celo with attribution tag ${ATTRIBUTION_TAG}.`,
          },
          {
            step: 3,
            title: 'Convert USDT → PHP',
            detail: 'Convert USDT to PHP (estimated ~0.45% total spread and payout fee).',
          },
          {
            step: 4,
            title: 'Disburse to Maya PHP',
            detail: 'Credit PHP to recipient Maya wallet.',
          },
        ],
      },
      {
        stablecoin: 'cUSD',
        routeLabel: 'Celo cUSD (USDm) → Mento Swap → Remittance Rail → Maya PHP',
        hops: ['USD', 'cUSD (USDm)', 'Mento USDC', 'Remittance Rail', 'Maya PHP'],
        provenance: 'estimated',
        provenanceSummary:
          'Estimated route: 0.20% Mento cUSD→USDC conversion + 0.30% Maya payout rail + live cUSD peg variance.',
        onRampFeePct: 0,
        channelFeePct: 0.5,
        channelFeeLabel: 'Mento Swap + Maya Payout (Estimated)',
        channelFeeMeasured: false,
        eta: '15–45 min',
        warnings: [],
        steps: [
          {
            step: 1,
            title: 'Hold cUSD (USDm) on Celo',
            detail: `Prepare cUSD (${CELO_TOKENS.cUSD.address}) on Celo Mainnet.`,
          },
          {
            step: 2,
            title: 'Swap cUSD → USDC via Mento',
            detail: `Execute on-chain Mento swap with attribution suffix ${ATTRIBUTION_TAG} (~0.20% est. spread).`,
          },
          {
            step: 3,
            title: 'Route USDC to PHP Remittance Rail',
            detail: 'Forward USDC into the PHP remittance corridor (~0.30% Maya rail benchmark).',
          },
          {
            step: 4,
            title: 'Settle PHP in Maya',
            detail: 'Deliver PHP to recipient Maya wallet.',
          },
        ],
      },
    ];
  }

  // 3. Emerging-market corridors where Celo Mento local stablecoins shine (KES, BRL, NGN, MXN)
  const isEmergingDest = EMERGING_MENTO_CURRENCIES.has(to);
  const gbpWarnings = to === 'GBP' ? [WISE_KRAK_GUARDRAIL] : [];
  const onRampEstPct = from === 'USD' ? 0 : 0.15;
  const onRampDesc = from === 'USD' ? '' : `${from}→Stablecoin On-Ramp (0.15% Est.) + `;

  if (isEmergingDest) {
    const mentoTarget = toMeta.mentoLocalToken ?? `${to}m`;
    return [
      {
        stablecoin: 'cUSD',
        routeLabel: `Celo cUSD (USDm) → Mento ${mentoTarget} → Local ${to} Payout`,
        hops: [from, 'cUSD (USDm)', `Mento ${mentoTarget}`, `Local ${to} Bank/Mobile`],
        provenance: 'estimated',
        provenanceSummary: `Conservative estimate for Celo Mento native ${mentoTarget} corridor (0.50% off-ramp${from === 'USD' ? '' : ' + 0.15% source FX'}) using live mid-market FX.`,
        onRampFeePct: onRampEstPct,
        channelFeePct: 0.5,
        channelFeeLabel: `${onRampDesc}Mento ${mentoTarget} Local Off-Ramp (Estimated)`,
        channelFeeMeasured: false,
        eta: '5–20 min',
        warnings: gbpWarnings,
        steps: [
          {
            step: 1,
            title: `Acquire cUSD (USDm) from ${from}`,
            detail: `Convert ${fromMeta.code} into Celo cUSD (${CELO_TOKENS.cUSD.address}) on Celo Mainnet.`,
          },
          {
            step: 2,
            title: `Swap cUSD → ${mentoTarget} via Mento`,
            detail: `Execute native Celo Mento swap into ${mentoTarget} with attribution tag ${ATTRIBUTION_TAG}.`,
          },
          {
            step: 3,
            title: `Redeem ${mentoTarget} via Local Partner`,
            detail: `Off-ramp ${mentoTarget} into local ${to} bank/mobile money rail (estimated 0.50% partner fee).`,
          },
          {
            step: 4,
            title: `Confirm ${to} Settlement`,
            detail: `Verify local ${to} payout receipt against live FX benchmark.`,
          },
        ],
      },
      {
        stablecoin: 'USDC',
        routeLabel: `Celo USDC → Regional Liquidity Desk → Local ${to} Payout`,
        hops: [from, 'USDC (Celo)', 'Liquidity Desk', `Local ${to} Payout`],
        provenance: 'estimated',
        provenanceSummary: `Conservative estimate: 0.65% regional USDC→${to} off-ramp spread using live FX & CoinGecko peg data.`,
        onRampFeePct: onRampEstPct,
        channelFeePct: 0.65,
        channelFeeLabel: `${onRampDesc}USDC→${to} Liquidity Desk (Estimated)`,
        channelFeeMeasured: false,
        eta: '15–45 min',
        warnings: gbpWarnings,
        steps: [
          {
            step: 1,
            title: `Convert ${from} to Celo USDC`,
            detail: `Fund native USDC (${CELO_TOKENS.USDC.address}) on Celo Mainnet.`,
          },
          {
            step: 2,
            title: 'Send USDC with Celo Attribution',
            detail: `Dispatch USDC to regional off-ramp partner tagged with ${ATTRIBUTION_TAG}.`,
          },
          {
            step: 3,
            title: `Convert USDC → ${to}`,
            detail: `Settle at regional market maker rate (estimated 0.65% fee + spread).`,
          },
          {
            step: 4,
            title: `Local ${to} Bank / Wallet Credit`,
            detail: `Disburse ${to} to recipient local rail.`,
          },
        ],
      },
      {
        stablecoin: 'USDT',
        routeLabel: `Celo USDT → OTC / P2P Off-Ramp → Local ${to} Payout`,
        hops: [from, 'USDT (Celo)', 'OTC / P2P Desk', `Local ${to} Payout`],
        provenance: 'estimated',
        provenanceSummary: `Conservative estimate: 0.75% OTC/P2P USDT→${to} off-ramp spread + live peg variance.`,
        onRampFeePct: onRampEstPct,
        channelFeePct: 0.75,
        channelFeeLabel: `${onRampDesc}USDT→${to} OTC/P2P Off-Ramp (Estimated)`,
        channelFeeMeasured: false,
        eta: '20–60 min',
        warnings: gbpWarnings,
        steps: [
          {
            step: 1,
            title: `Prepare Celo USDT`,
            detail: `Acquire native Celo USDT (${CELO_TOKENS.USDT.address}).`,
          },
          {
            step: 2,
            title: 'Transfer USDT to Payout Desk',
            detail: `Send USDT on Celo with attribution tag ${ATTRIBUTION_TAG}.`,
          },
          {
            step: 3,
            title: `Execute USDT → ${to} Off-Ramp`,
            detail: `Convert USDT to ${to} via OTC/P2P liquidity desk (estimated 0.75% spread).`,
          },
          {
            step: 4,
            title: `Deliver ${to} Locally`,
            detail: `Confirm ${to} settlement in recipient account.`,
          },
        ],
      },
    ];
  }

  // 4. General major corridors (e.g., EUR -> USD, USD -> EUR, GBP -> USD, etc.)
  const eurMentoNote = from === 'EUR' || to === 'EUR' ? ' (via cEUR/EURm)' : '';
  return [
    {
      stablecoin: 'USDC',
      routeLabel: `Celo USDC → Institutional Spot Off-Ramp → ${to}`,
      hops: [from, 'USDC (Celo)', `Spot USDC/${to}`, `${to} Bank Rail`],
      provenance: 'estimated',
      provenanceSummary: `Conservative estimated model: ${from === 'USD' ? '0.25% spot off-ramp' : '0.15% on-ramp + 0.25% spot off-ramp'} + live CoinGecko USDC peg & live FX.`,
      onRampFeePct: onRampEstPct,
      channelFeePct: 0.25,
      channelFeeLabel: `${onRampDesc}USDC→${to} Spot Off-Ramp (Estimated)`,
      channelFeeMeasured: false,
      eta: '15–45 min',
      warnings: gbpWarnings,
      steps: [
        {
          step: 1,
          title: `Convert ${from} → Native Celo USDC`,
          detail: `On-ramp ${fromMeta.code} to native USDC (${CELO_TOKENS.USDC.address}) on Celo Mainnet.`,
        },
        {
          step: 2,
          title: 'Settle on Celo with Attribution Tag',
          detail: `Execute Celo transfer carrying ${ATTRIBUTION_TAG} suffix (<$0.001 gas).`,
        },
        {
          step: 3,
          title: `Convert USDC → ${to} at Spot Venue`,
          detail: `Sell USDC for ${toMeta.code} on institutional spot book (estimated 0.25% fee + spread).`,
        },
        {
          step: 4,
          title: `Withdraw ${to} via Local Payment Rail`,
          detail:
            to === 'GBP'
              ? 'Withdraw GBP to Krak (same legal name) and forward to Wise via UK FPS.'
              : `Disburse ${to} via local SEPA/ACH/FPS rail.`,
        },
      ],
    },
    {
      stablecoin: 'cUSD',
      routeLabel: `Celo cUSD (USDm)${eurMentoNote} → Mento / Off-Ramp → ${to}`,
      hops: [from, 'cUSD (USDm)', 'Mento FX Pool', `${to} Off-Ramp`],
      provenance: 'estimated',
      provenanceSummary: `Conservative estimated model: 0.35% Mento swap + fiat payout fee + live cUSD peg spread.`,
      onRampFeePct: onRampEstPct,
      channelFeePct: 0.35,
      channelFeeLabel: `${onRampDesc}Mento + ${to} Off-Ramp (Estimated)`,
      channelFeeMeasured: false,
      eta: '15–45 min',
      warnings: gbpWarnings,
      steps: [
        {
          step: 1,
          title: `Acquire cUSD (USDm) on Celo`,
          detail: `Hold or mint Celo cUSD (${CELO_TOKENS.cUSD.address}) from ${from}.`,
        },
        {
          step: 2,
          title: `Route via Mento FX Pool${eurMentoNote}`,
          detail: `Swap on Celo Mento with attribution suffix ${ATTRIBUTION_TAG}.`,
        },
        {
          step: 3,
          title: `Off-Ramp to ${to}`,
          detail: `Redeem via fiat partner (estimated 0.35% combined swap/off-ramp fee).`,
        },
        {
          step: 4,
          title: `Credit Recipient ${to} Account`,
          detail:
            to === 'GBP'
              ? 'Bridge GBP via Krak same-name transfer before depositing to Wise.'
              : `Deliver ${to} via local settlement network.`,
        },
      ],
    },
    {
      stablecoin: 'USDT',
      routeLabel: `Celo USDT → Exchange Spot Off-Ramp → ${to}`,
      hops: [from, 'USDT (Celo)', `Spot USDT/${to}`, `${to} Payout`],
      provenance: 'estimated',
      provenanceSummary: `Conservative estimated model: 0.40% USDT/${to} exchange off-ramp spread + live USDT peg variance.`,
      onRampFeePct: onRampEstPct,
      channelFeePct: 0.4,
      channelFeeLabel: `${onRampDesc}USDT→${to} Off-Ramp (Estimated)`,
      channelFeeMeasured: false,
      eta: '20–60 min',
      warnings: gbpWarnings,
      steps: [
        {
          step: 1,
          title: `On-Ramp ${from} → Celo USDT`,
          detail: `Fund native USDT (${CELO_TOKENS.USDT.address}) on Celo Mainnet.`,
        },
        {
          step: 2,
          title: 'Dispatch USDT on Celo',
          detail: `Route USDT with attribution tag ${ATTRIBUTION_TAG}.`,
        },
        {
          step: 3,
          title: `Trade USDT → ${to}`,
          detail: `Convert USDT into ${to} on spot exchange (estimated 0.40% spread/fee).`,
        },
        {
          step: 4,
          title: `Withdraw ${to}`,
          detail:
            to === 'GBP'
              ? 'Route GBP through same-name Krak FPS into Wise.'
              : `Withdraw ${to} to destination bank account.`,
        },
      ],
    },
  ];
}

export function computeCorridorQuotes(params: {
  amount: number;
  from: FiatCode;
  to: FiatCode;
  market: MarketSnapshot;
}): QuoteComparisonResult {
  const { amount, from, to, market } = params;
  const safeAmount = Number.isFinite(amount) && amount > 0 ? amount : 1000;
  const midMarketRate = getMidMarketRate(market.fxRatesFromUsd, from, to);
  const sendUsdEquivalent = safeAmount / market.fxRatesFromUsd[from];

  if (from === to) {
    throw new Error('Source and destination currencies must differ.');
  }

  const specs = buildRouteSpecs(from, to);

  const rawQuotes: CorridorQuote[] = specs.map((spec) => {
    const tokenInfo = CELO_TOKENS[spec.stablecoin];
    const tokenUsd = market.stablecoinUsd[spec.stablecoin] || 1;
    // Peg deviation from $1.00 acts as positive cost if off-peg below $1 or premium above $1 when entering/exiting
    const pegSpreadPct = Math.min(0.8, Math.abs(tokenUsd - 1) * 100);
    const celoGasUsd = market.celoGasCostUsd;
    const celoGasPct = sendUsdEquivalent > 0 ? (celoGasUsd / sendUsdEquivalent) * 100 : 0;

    const totalCostPct =
      spec.onRampFeePct + pegSpreadPct + spec.channelFeePct + celoGasPct;

    const effectiveMultiplier = Math.max(0.01, 1 - totalCostPct / 100);
    const stablecoinAmount = sendUsdEquivalent * Math.max(0.01, 1 - (spec.onRampFeePct + celoGasPct) / 100) / tokenUsd;
    const payoutAmount = safeAmount * midMarketRate * effectiveMultiplier;
    const effectiveRate = payoutAmount / safeAmount;
    const totalCostSourceUsd = sendUsdEquivalent * (totalCostPct / 100);

    return {
      id: spec.stablecoin,
      stablecoin: spec.stablecoin,
      onChainSymbol: tokenInfo.onChainSymbol,
      tokenAddress: tokenInfo.address,
      routeLabel: spec.routeLabel,
      hops: spec.hops,
      provenance: spec.provenance,
      provenanceSummary: spec.provenanceSummary,
      midMarketRate,
      effectiveRate,
      sendAmount: safeAmount,
      sendCurrency: from,
      sendUsdEquivalent,
      stablecoinAmount,
      payoutAmount,
      receiveCurrency: to,
      totalCostPct,
      totalCostSourceUsd,
      costBreakdown: {
        onRampFeePct: spec.onRampFeePct,
        pegSpreadPct,
        channelFeePct: spec.channelFeePct,
        channelFeeLabel: spec.channelFeeLabel,
        channelFeeMeasured: spec.channelFeeMeasured,
        celoGasUsd,
        celoGasPct,
      },
      eta: spec.eta,
      warnings: spec.warnings,
      steps: spec.steps,
      isCheapest: false,
    };
  });

  // Sort by highest net payout (lowest total cost)
  const quotes = [...rawQuotes].sort((a, b) => b.payoutAmount - a.payoutAmount);
  quotes[0].isCheapest = true;

  const cheapest = quotes[0];
  const runnerUp = quotes[1] ?? quotes[0];
  const savingsVsRunnerUpPct = Math.max(0, runnerUp.totalCostPct - cheapest.totalCostPct);
  const savingsVsRunnerUpReceive = Math.max(0, cheapest.payoutAmount - runnerUp.payoutAmount);

  const traditionalBankPayout =
    safeAmount * midMarketRate * (1 - TRADITIONAL_WIRE_BENCHMARK_PCT / 100);
  const savingsVsBankReceive = Math.max(0, cheapest.payoutAmount - traditionalBankPayout);

  return {
    sendAmount: safeAmount,
    from,
    to,
    midMarketRate,
    quotes,
    cheapest,
    runnerUp,
    savingsVsRunnerUpPct,
    savingsVsRunnerUpReceive,
    traditionalBankCostPct: TRADITIONAL_WIRE_BENCHMARK_PCT,
    traditionalBankPayout,
    savingsVsBankReceive,
    market,
  };
}
