import { describe, expect, it } from 'vitest';
import { computeCorridorQuotes } from '../corridorModel';
import type { MarketSnapshot } from '../liveRates';

const mockMarket: MarketSnapshot = {
  fiatBase: 'USD',
  fxRatesFromUsd: {
    USD: 1,
    GBP: 0.77,
    EUR: 0.92,
    PHP: 64.0,
    KES: 130.0,
    BRL: 5.68,
    NGN: 1370.0,
    MXN: 19.8,
  },
  fxSource: 'test-fixture',
  fxUpdatedAt: '2026-12-05T00:00:00Z',
  fxIsFallback: false,
  stablecoinUsd: {
    USDC: 1.0,
    cUSD: 1.0,
    USDT: 1.0,
  },
  celoUsd: 0.05,
  cryptoSource: 'test-fixture',
  cryptoIsFallback: false,
  gasPriceWei: '200000000000',
  celoTransferGasUnits: 65000,
  celoGasCostUsd: 0.00065,
  fetchedAt: '2026-12-05T00:00:00Z',
};

describe('computeCorridorQuotes', () => {
  it('recommends USDC (empirical 0.01% Coinbase Advanced) as cheapest for USD->GBP and includes Wise/Krak/Wirex warning', () => {
    const res = computeCorridorQuotes({
      amount: 1000,
      from: 'USD',
      to: 'GBP',
      market: mockMarket,
    });

    expect(res.cheapest.stablecoin).toBe('USDC');
    expect(res.cheapest.provenance).toBe('empirical');
    expect(res.cheapest.costBreakdown.channelFeePct).toBeCloseTo(0.01, 4);
    expect(res.cheapest.costBreakdown.channelFeeMeasured).toBe(true);
    expect(res.cheapest.warnings.some((w) => w.includes('Krak') && w.includes('Wirex'))).toBe(true);
    expect(res.quotes).toHaveLength(3);
    expect(res.quotes[0].payoutAmount).toBeGreaterThan(res.quotes[1].payoutAmount);
  });

  it('recommends USDC (empirical 0.30% Maya rail) as cheapest for USD->PHP', () => {
    const res = computeCorridorQuotes({
      amount: 1000,
      from: 'USD',
      to: 'PHP',
      market: mockMarket,
    });

    expect(res.cheapest.stablecoin).toBe('USDC');
    expect(res.cheapest.provenance).toBe('empirical');
    expect(res.cheapest.costBreakdown.channelFeePct).toBeCloseTo(0.3, 4);
    expect(res.cheapest.routeLabel).toContain('Maya');
    expect(res.savingsVsBankReceive).toBeGreaterThan(0);
  });

  it('marks all routes as estimated for EUR->USD and sorts by payout descending', () => {
    const res = computeCorridorQuotes({
      amount: 2000,
      from: 'EUR',
      to: 'USD',
      market: mockMarket,
    });

    expect(res.quotes.every((q) => q.provenance === 'estimated')).toBe(true);
    expect(res.quotes.every((q) => !q.costBreakdown.channelFeeMeasured)).toBe(true);
    expect(res.quotes[0].payoutAmount).toBeGreaterThanOrEqual(res.quotes[1].payoutAmount);
    expect(res.quotes[1].payoutAmount).toBeGreaterThanOrEqual(res.quotes[2].payoutAmount);
  });

  it('recommends cUSD (Mento local stablecoin rail) for USD->KES and marks as estimated', () => {
    const res = computeCorridorQuotes({
      amount: 500,
      from: 'USD',
      to: 'KES',
      market: mockMarket,
    });

    expect(res.cheapest.stablecoin).toBe('cUSD');
    expect(res.cheapest.provenance).toBe('estimated');
    expect(res.cheapest.routeLabel).toContain('KESm');
  });

  it('attaches Wise/Krak/Wirex guardrail whenever destination is GBP (e.g. EUR->GBP)', () => {
    const res = computeCorridorQuotes({
      amount: 1000,
      from: 'EUR',
      to: 'GBP',
      market: mockMarket,
    });

    expect(res.cheapest.provenance).toBe('estimated');
    expect(res.cheapest.warnings.some((w) => w.includes('Krak') && w.includes('Wise'))).toBe(true);
  });
});
