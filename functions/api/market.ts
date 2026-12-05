export async function onRequestGet(): Promise<Response> {
  const [fxRes, cgRes] = await Promise.allSettled([
    fetch('https://open.er-api.com/v6/latest/USD'),
    fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=celo-dollar,usd-coin,tether,celo&vs_currencies=usd',
      { headers: { 'User-Agent': 'celo-stablecoin-corridor-agent/1.0' } },
    ),
  ]);

  let fxRates: Record<string, number> | undefined;
  let fxSource: string | undefined;
  let fxUpdatedAt: string | undefined;

  if (fxRes.status === 'fulfilled' && fxRes.value.ok) {
    const d = (await fxRes.value.json()) as {
      result?: string;
      time_last_update_utc?: string;
      rates?: Record<string, number>;
    };
    if (d?.result === 'success' && d.rates) {
      fxRates = {
        USD: 1,
        GBP: d.rates.GBP ?? 0.7707,
        EUR: d.rates.EUR ?? 0.9238,
        PHP: d.rates.PHP ?? 64.0861,
        KES: d.rates.KES ?? 130.16,
        BRL: d.rates.BRL ?? 5.6793,
        NGN: d.rates.NGN ?? 1369.03,
        MXN: d.rates.MXN ?? 19.7626,
      };
      fxSource = 'open.er-api.com (Live Keyless FX)';
      fxUpdatedAt = d.time_last_update_utc;
    }
  }

  let stablecoinUsd: { USDC: number; cUSD: number; USDT: number } | undefined;
  let celoUsd: number | undefined;
  let cryptoSource: string | undefined;

  if (cgRes.status === 'fulfilled' && cgRes.value.ok) {
    const cg = (await cgRes.value.json()) as Record<string, { usd?: number }>;
    if (cg['usd-coin']?.usd && cg['tether']?.usd) {
      stablecoinUsd = {
        USDC: cg['usd-coin'].usd,
        cUSD: cg['celo-dollar']?.usd ?? 1.0,
        USDT: cg['tether'].usd,
      };
      celoUsd = cg['celo']?.usd ?? 0.05;
      cryptoSource = 'api.coingecko.com (Live Free API)';
    }
  }

  return new Response(
    JSON.stringify({
      fxRates,
      fxSource,
      fxUpdatedAt,
      stablecoinUsd,
      celoUsd,
      cryptoSource,
    }),
    {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=60',
      },
    },
  );
}
