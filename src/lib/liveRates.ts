import { CELO_RPC_URL, type FiatCode } from './constants';

export interface MarketSnapshot {
  fiatBase: 'USD';
  fxRatesFromUsd: Record<FiatCode, number>;
  fxSource: string;
  fxUpdatedAt: string;
  fxIsFallback: boolean;
  stablecoinUsd: {
    USDC: number;
    cUSD: number;
    USDT: number;
  };
  celoUsd: number;
  cryptoSource: string;
  cryptoIsFallback: boolean;
  gasPriceWei: string;
  celoTransferGasUnits: number;
  celoGasCostUsd: number;
  fetchedAt: string;
}

const FALLBACK_FX_RATES: Record<FiatCode, number> = {
  USD: 1,
  GBP: 0.7707,
  EUR: 0.9238,
  PHP: 64.0861,
  KES: 130.16,
  BRL: 5.6793,
  NGN: 1369.03,
  MXN: 19.7626,
};

const DEFAULT_GAS_UNITS = 65000;
const CACHE_TTL_MS = 60_000;

let cachedSnapshot: { data: MarketSnapshot; expiresAt: number } | null = null;

async function fetchJsonWithTimeout(url: string, init?: RequestInit, timeoutMs = 8000): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${url}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchFiatRates(): Promise<{
  rates: Record<FiatCode, number>;
  source: string;
  updatedAt: string;
  isFallback: boolean;
}> {
  // Primary: open.er-api.com (keyless, CORS *)
  try {
    const data = (await fetchJsonWithTimeout('https://open.er-api.com/v6/latest/USD')) as {
      result?: string;
      time_last_update_utc?: string;
      rates?: Record<string, number>;
    };
    if (data?.result === 'success' && data.rates) {
      const rates: Record<FiatCode, number> = {
        USD: 1,
        GBP: data.rates.GBP ?? FALLBACK_FX_RATES.GBP,
        EUR: data.rates.EUR ?? FALLBACK_FX_RATES.EUR,
        PHP: data.rates.PHP ?? FALLBACK_FX_RATES.PHP,
        KES: data.rates.KES ?? FALLBACK_FX_RATES.KES,
        BRL: data.rates.BRL ?? FALLBACK_FX_RATES.BRL,
        NGN: data.rates.NGN ?? FALLBACK_FX_RATES.NGN,
        MXN: data.rates.MXN ?? FALLBACK_FX_RATES.MXN,
      };
      return {
        rates,
        source: 'open.er-api.com (Live Keyless FX)',
        updatedAt: data.time_last_update_utc ?? new Date().toUTCString(),
        isFallback: false,
      };
    }
  } catch {
    // Fall through to Frankfurter
  }

  // Secondary: Frankfurter API (keyless, CORS *, covers major currencies; merges fallback for non-ECB currencies)
  try {
    const data = (await fetchJsonWithTimeout(
      'https://api.frankfurter.dev/v1/latest?base=USD&symbols=GBP,EUR,PHP,BRL,MXN',
    )) as { date?: string; rates?: Record<string, number> };
    if (data?.rates) {
      const rates: Record<FiatCode, number> = {
        USD: 1,
        GBP: data.rates.GBP ?? FALLBACK_FX_RATES.GBP,
        EUR: data.rates.EUR ?? FALLBACK_FX_RATES.EUR,
        PHP: data.rates.PHP ?? FALLBACK_FX_RATES.PHP,
        KES: FALLBACK_FX_RATES.KES,
        BRL: data.rates.BRL ?? FALLBACK_FX_RATES.BRL,
        NGN: FALLBACK_FX_RATES.NGN,
        MXN: data.rates.MXN ?? FALLBACK_FX_RATES.MXN,
      };
      return {
        rates,
        source: 'api.frankfurter.dev (ECB Live FX + Fallback)',
        updatedAt: data.date ?? new Date().toISOString().slice(0, 10),
        isFallback: false,
      };
    }
  } catch {
    // Fall through to static emergency fallback
  }

  return {
    rates: { ...FALLBACK_FX_RATES },
    source: 'Offline Reference Fallback (Live FX unreachable)',
    updatedAt: new Date().toUTCString(),
    isFallback: true,
  };
}

async function fetchStablecoinPrices(): Promise<{
  stablecoinUsd: { USDC: number; cUSD: number; USDT: number };
  celoUsd: number;
  source: string;
  isFallback: boolean;
}> {
  try {
    const url =
      'https://api.coingecko.com/api/v3/simple/price?ids=celo-dollar,usd-coin,tether,celo&vs_currencies=usd';
    const data = (await fetchJsonWithTimeout(url)) as Record<string, { usd?: number }>;
    const usdc = data['usd-coin']?.usd;
    const cusd = data['celo-dollar']?.usd;
    const usdt = data['tether']?.usd;
    const celo = data['celo']?.usd;

    if (typeof usdc === 'number' && typeof usdt === 'number') {
      return {
        stablecoinUsd: {
          USDC: usdc,
          cUSD: typeof cusd === 'number' ? cusd : 1.0,
          USDT: usdt,
        },
        celoUsd: typeof celo === 'number' ? celo : 0.05,
        source: 'api.coingecko.com (Live Free API)',
        isFallback: false,
      };
    }
  } catch {
    // Graceful fallback on 429 rate-limit or network error
  }

  return {
    stablecoinUsd: { USDC: 1.0, cUSD: 1.0, USDT: 1.0 },
    celoUsd: 0.05,
    source: 'Par Peg Fallback ($1.0000; CoinGecko rate-limited/offline)',
    isFallback: true,
  };
}

async function fetchCeloGasPriceWei(): Promise<bigint> {
  try {
    const data = (await fetchJsonWithTimeout(CELO_RPC_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', method: 'eth_gasPrice', params: [], id: 1 }),
    })) as { result?: string };
    if (data?.result) {
      return BigInt(data.result);
    }
  } catch {
    // Fallback conservative 200 gwei on Celo
  }
  return 200_000_000_000n;
}

async function trySameOriginMarketApi(): Promise<{
  fxRates?: Record<FiatCode, number>;
  fxSource?: string;
  fxUpdatedAt?: string;
  stablecoinUsd?: { USDC: number; cUSD: number; USDT: number };
  celoUsd?: number;
  cryptoSource?: string;
} | null> {
  if (typeof window === 'undefined') return null;
  try {
    const res = (await fetchJsonWithTimeout('/api/market', undefined, 4000)) as {
      fxRates?: Record<FiatCode, number>;
      fxSource?: string;
      fxUpdatedAt?: string;
      stablecoinUsd?: { USDC: number; cUSD: number; USDT: number };
      celoUsd?: number;
      cryptoSource?: string;
    };
    if (res?.fxRates || res?.stablecoinUsd) return res;
  } catch {
    // Fall back to direct browser fetches
  }
  return null;
}

export async function fetchMarketSnapshot(forceRefresh = false): Promise<MarketSnapshot> {
  if (!forceRefresh && cachedSnapshot && Date.now() < cachedSnapshot.expiresAt) {
    return cachedSnapshot.data;
  }

  const sameOrigin = await trySameOriginMarketApi();

  const [fx, crypto, gasPriceWei] = await Promise.all([
    sameOrigin?.fxRates
      ? Promise.resolve({
          rates: sameOrigin.fxRates,
          source: sameOrigin.fxSource ?? 'open.er-api.com (Live Keyless FX)',
          updatedAt: sameOrigin.fxUpdatedAt ?? new Date().toUTCString(),
          isFallback: false,
        })
      : fetchFiatRates(),
    sameOrigin?.stablecoinUsd
      ? Promise.resolve({
          stablecoinUsd: sameOrigin.stablecoinUsd,
          celoUsd: sameOrigin.celoUsd ?? 0.05,
          source: sameOrigin.cryptoSource ?? 'api.coingecko.com (Live Free API)',
          isFallback: false,
        })
      : fetchStablecoinPrices(),
    fetchCeloGasPriceWei(),
  ]);

  const celoGasNative = (Number(gasPriceWei) * DEFAULT_GAS_UNITS) / 1e18;
  const celoGasCostUsd = Math.max(0.0001, celoGasNative * crypto.celoUsd);

  const snapshot: MarketSnapshot = {
    fiatBase: 'USD',
    fxRatesFromUsd: fx.rates,
    fxSource: fx.source,
    fxUpdatedAt: fx.updatedAt,
    fxIsFallback: fx.isFallback,
    stablecoinUsd: crypto.stablecoinUsd,
    celoUsd: crypto.celoUsd,
    cryptoSource: crypto.source,
    cryptoIsFallback: crypto.isFallback,
    gasPriceWei: gasPriceWei.toString(),
    celoTransferGasUnits: DEFAULT_GAS_UNITS,
    celoGasCostUsd,
    fetchedAt: new Date().toISOString(),
  };

  cachedSnapshot = {
    data: snapshot,
    expiresAt: Date.now() + CACHE_TTL_MS,
  };

  return snapshot;
}

export function getMidMarketRate(
  fxRatesFromUsd: Record<FiatCode, number>,
  from: FiatCode,
  to: FiatCode,
): number {
  if (from === to) return 1;
  const fromPerUsd = fxRatesFromUsd[from];
  const toPerUsd = fxRatesFromUsd[to];
  if (!fromPerUsd || !toPerUsd) {
    throw new Error(`Unsupported currency pair ${from}->${to}`);
  }
  return toPerUsd / fromPerUsd;
}
