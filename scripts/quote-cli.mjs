#!/usr/bin/env node
/**
 * CLI Quote Runner for Celo Stablecoin Corridor Agent.
 * Usage:
 *   node scripts/quote-cli.mjs --amount 1000 --from USD --to GBP
 *   node scripts/quote-cli.mjs --amount 1000 --from USD --to PHP --json
 */

const VALID = ['USD', 'GBP', 'PHP', 'EUR', 'KES', 'BRL', 'NGN', 'MXN'];

function parseArgs(argv) {
  const args = { amount: 1000, from: 'USD', to: 'GBP', json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--amount' && argv[i + 1]) args.amount = Number(argv[++i]);
    else if (a === '--from' && argv[i + 1]) args.from = argv[++i].toUpperCase();
    else if (a === '--to' && argv[i + 1]) args.to = argv[++i].toUpperCase();
    else if (a === '--json') args.json = true;
  }
  if (!VALID.includes(args.from) || !VALID.includes(args.to) || args.from === args.to) {
    throw new Error(`Invalid pair ${args.from}->${args.to}. Supported: ${VALID.join(', ')}`);
  }
  if (!Number.isFinite(args.amount) || args.amount <= 0) {
    throw new Error(`Invalid amount: ${args.amount}`);
  }
  return args;
}

async function fetchRates() {
  const fxRes = await fetch('https://open.er-api.com/v6/latest/USD');
  const fxJson = await fxRes.json();
  let crypto = {
    'usd-coin': { usd: 1 },
    'celo-dollar': { usd: 1 },
    tether: { usd: 1 },
    celo: { usd: 0.05 },
  };
  let cryptoSource = 'Par Peg Fallback';
  try {
    const cgRes = await fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=celo-dollar,usd-coin,tether,celo&vs_currencies=usd',
    );
    if (cgRes.ok) {
      crypto = await cgRes.json();
      cryptoSource = 'api.coingecko.com';
    }
  } catch {
    // keep fallback
  }

  const rpcRes = await fetch('https://forno.celo.org', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', method: 'eth_gasPrice', params: [], id: 1 }),
  });
  const rpcJson = await rpcRes.json();
  const gasPriceWei = BigInt(rpcJson.result || '0x2e90edd000');
  const celoUsd = crypto.celo?.usd ?? 0.05;
  const gasUsd = ((Number(gasPriceWei) * 65000) / 1e18) * celoUsd;

  return {
    fxRates: fxJson.rates,
    fxUpdatedAt: fxJson.time_last_update_utc,
    stablecoins: {
      USDC: crypto['usd-coin']?.usd ?? 1,
      cUSD: crypto['celo-dollar']?.usd ?? 1,
      USDT: crypto.tether?.usd ?? 1,
    },
    cryptoSource,
    gasUsd,
  };
}

function buildQuotes(amount, from, to, market) {
  const midRate = market.fxRates[to] / market.fxRates[from];
  const usdEq = amount / market.fxRates[from];
  const onRampPct = from === 'USD' ? 0 : 0.15;

  let specs;
  if (from === 'USD' && to === 'GBP') {
    specs = [
      { coin: 'USDC', fee: 0.01, kind: 'EMPIRICAL', rail: 'Coinbase Advanced Spot -> Krak -> Wise GBP', eta: '15-45m' },
      { coin: 'cUSD', fee: 0.16, kind: 'ESTIMATED', rail: 'Mento Swap -> Coinbase Advanced -> Krak -> Wise', eta: '20-50m' },
      { coin: 'USDT', fee: 0.35, kind: 'ESTIMATED', rail: 'Spot USDT/GBP -> Krak -> Wise', eta: '20-60m' },
    ];
  } else if (from === 'USD' && to === 'PHP') {
    specs = [
      { coin: 'USDC', fee: 0.3, kind: 'EMPIRICAL', rail: 'Remittance Corridor -> Maya PHP', eta: '10-30m' },
      { coin: 'USDT', fee: 0.45, kind: 'ESTIMATED', rail: 'USDT/PHP Off-Ramp -> Maya PHP', eta: '15-40m' },
      { coin: 'cUSD', fee: 0.5, kind: 'ESTIMATED', rail: 'Mento Swap -> Remittance -> Maya PHP', eta: '15-45m' },
    ];
  } else if (['KES', 'BRL', 'NGN', 'MXN'].includes(to)) {
    specs = [
      { coin: 'cUSD', fee: 0.5, kind: 'ESTIMATED', rail: `Mento ${to}m Local Off-Ramp`, eta: '5-20m' },
      { coin: 'USDC', fee: 0.65, kind: 'ESTIMATED', rail: `Regional Liquidity Desk -> ${to}`, eta: '15-45m' },
      { coin: 'USDT', fee: 0.75, kind: 'ESTIMATED', rail: `OTC/P2P Off-Ramp -> ${to}`, eta: '20-60m' },
    ];
  } else {
    specs = [
      { coin: 'USDC', fee: 0.25, kind: 'ESTIMATED', rail: `Institutional Spot -> ${to}`, eta: '15-45m' },
      { coin: 'cUSD', fee: 0.35, kind: 'ESTIMATED', rail: `Mento FX Pool -> ${to}`, eta: '15-45m' },
      { coin: 'USDT', fee: 0.4, kind: 'ESTIMATED', rail: `Exchange Spot -> ${to}`, eta: '20-60m' },
    ];
  }

  return specs
    .map((s) => {
      const pegPct = Math.min(0.8, Math.abs(market.stablecoins[s.coin] - 1) * 100);
      const gasPct = (market.gasUsd / usdEq) * 100;
      const totalCostPct = onRampPct + pegPct + s.fee + gasPct;
      const payout = amount * midRate * (1 - totalCostPct / 100);
      return { ...s, midRate, totalCostPct, payout };
    })
    .sort((a, b) => b.payout - a.payout);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const market = await fetchRates();
  const quotes = buildQuotes(args.amount, args.from, args.to, market);

  if (args.json) {
    console.log(JSON.stringify({ agentId: 10220, attributionTag: 'celo_ece06f6283ef', ...args, quotes }, null, 2));
    return;
  }

  console.log(`\nCelo Stablecoin Corridor Agent (#10220) — ${args.amount} ${args.from} -> ${args.to}`);
  console.log(`Mid-Market FX: 1 ${args.from} = ${quotes[0].midRate.toFixed(4)} ${args.to} (open.er-api.com)`);
  console.log(`Crypto Pegs (${market.cryptoSource}): USDC $${market.stablecoins.USDC} | cUSD $${market.stablecoins.cUSD} | USDT $${market.stablecoins.USDT}`);
  console.log('-'.repeat(92));
  quotes.forEach((q, idx) => {
    const tag = idx === 0 ? '[RECOMMENDED]' : '             ';
    console.log(
      `${tag} ${q.coin.padEnd(4)} | ${q.kind.padEnd(9)} | Payout: ${q.payout.toFixed(2)} ${args.to} | Cost: ${q.totalCostPct.toFixed(3)}% | ETA: ${q.eta} | ${q.rail}`,
    );
  });
  if (args.to === 'GBP') {
    console.log(
      '\nGUARDRAIL: Wise GBP inbound MUST enter via Krak same-name UK FPS. Wirex GBP direct to Wise is rejected/returned.',
    );
  }
  console.log('');
}

main().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
