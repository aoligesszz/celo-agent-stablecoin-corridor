import { useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Info,
  RefreshCw,
  TrendingDown,
} from 'lucide-react';
import {
  CURRENCIES,
  PRESET_CORRIDORS,
  type FiatCode,
  type StablecoinSymbol,
} from '../lib/constants';
import type { QuoteComparisonResult } from '../lib/corridorModel';
import { ExecutionPlaybook } from './ExecutionPlaybook';

interface CorridorQuotesViewProps {
  amount: number;
  from: FiatCode;
  to: FiatCode;
  onAmountChange: (val: number) => void;
  onFromChange: (val: FiatCode) => void;
  onToChange: (val: FiatCode) => void;
  onSwapCurrencies: () => void;
  onSelectPreset: (from: FiatCode, to: FiatCode) => void;
  onRefreshRates: () => void;
  loadingRates: boolean;
  comparison: QuoteComparisonResult;
}

const AMOUNT_PRESETS = [250, 1000, 5000, 10000];
const CURRENCY_LIST = Object.keys(CURRENCIES) as FiatCode[];

function fmtCurrency(val: number, code: FiatCode): string {
  const meta = CURRENCIES[code];
  return `${meta.symbol}${val.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function CorridorQuotesView({
  amount,
  from,
  to,
  onAmountChange,
  onFromChange,
  onToChange,
  onSwapCurrencies,
  onSelectPreset,
  onRefreshRates,
  loadingRates,
  comparison,
}: CorridorQuotesViewProps) {
  const [selectedId, setSelectedId] = useState<StablecoinSymbol | null>(null);
  const activeQuote =
    comparison.quotes.find((q) => q.id === selectedId) ?? comparison.cheapest;
  const { cheapest, market } = comparison;

  return (
    <div className="space-y-6">
      {/* Control Card */}
      <section className="rounded-2xl border border-[#E4E0D3] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#132318]">
              Compare Stablecoin FX Corridors on Celo
            </h2>
            <p className="text-xs text-[#4A5D50]">
              Real-time FX & CoinGecko peg spreads combined with empirical and conservative payout rails
            </p>
          </div>
          <button
            type="button"
            onClick={onRefreshRates}
            disabled={loadingRates}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8D3C3] bg-[#FAF8F2] px-3 py-1.5 text-xs font-semibold text-[#132318] transition hover:bg-[#EFECE2] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingRates ? 'animate-spin' : ''}`} />
            {loadingRates ? 'Refreshing...' : 'Refresh Live Rates'}
          </button>
        </div>

        {/* Preset Pairs */}
        <div className="mt-4 flex flex-wrap gap-2">
          {PRESET_CORRIDORS.map((preset) => {
            const active = preset.from === from && preset.to === to;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setSelectedId(null);
                  onSelectPreset(preset.from, preset.to);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? 'border-[#132318] bg-[#132318] text-[#FCFF52]'
                    : 'border-[#E4E0D3] bg-[#FAF8F2] text-[#132318] hover:border-[#132318]/40'
                }`}
              >
                <span>{preset.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                    preset.tag === 'Measured'
                      ? active
                        ? 'bg-[#1A7F4B] text-white'
                        : 'bg-[#E9F9F0] text-[#1A7F4B]'
                      : active
                        ? 'bg-white/15 text-white'
                        : 'bg-[#EFECE2] text-[#5B6B60]'
                  }`}
                >
                  {preset.tag}
                </span>
              </button>
            );
          })}
        </div>

        {/* Input Row */}
        <div className="mt-5 grid gap-4 md:grid-cols-12 md:items-end">
          <div className="md:col-span-5">
            <label
              htmlFor="send-amount"
              className="block text-xs font-semibold uppercase tracking-wide text-[#4A5D50]"
            >
              Send Amount ({from})
            </label>
            <div className="mt-1.5 flex items-center rounded-xl border border-[#D8D3C3] bg-[#FAF8F2] px-3 py-2 focus-within:border-[#132318] focus-within:bg-white">
              <span className="mr-2 text-sm font-bold text-[#4A5D50]">
                {CURRENCIES[from].symbol}
              </span>
              <input
                id="send-amount"
                type="number"
                min={1}
                step="any"
                value={amount || ''}
                onChange={(e) => onAmountChange(Math.max(1, Number(e.target.value) || 0))}
                className="w-full bg-transparent font-mono text-lg font-bold text-[#132318] outline-none"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {AMOUNT_PRESETS.map((presetAmt) => (
                <button
                  key={presetAmt}
                  type="button"
                  onClick={() => onAmountChange(presetAmt)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    amount === presetAmt
                      ? 'bg-[#FCFF52] font-bold text-[#132318] ring-1 ring-[#132318]/20'
                      : 'bg-[#F3EFE4] text-[#4A5D50] hover:bg-[#E8E3D5]'
                  }`}
                >
                  {CURRENCIES[from].symbol}
                  {presetAmt.toLocaleString('en-US')}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="from-currency"
              className="block text-xs font-semibold uppercase tracking-wide text-[#4A5D50]"
            >
              Source Currency
            </label>
            <select
              id="from-currency"
              value={from}
              onChange={(e) => {
                setSelectedId(null);
                onFromChange(e.target.value as FiatCode);
              }}
              className="mt-1.5 w-full rounded-xl border border-[#D8D3C3] bg-[#FAF8F2] px-3 py-2.5 text-sm font-semibold text-[#132318] outline-none focus:border-[#132318] focus:bg-white"
            >
              {CURRENCY_LIST.map((code) => (
                <option key={code} value={code} disabled={code === to}>
                  {code} — {CURRENCIES[code].name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-center md:col-span-1 md:pb-1">
            <button
              type="button"
              onClick={() => {
                setSelectedId(null);
                onSwapCurrencies();
              }}
              aria-label="Swap source and target currencies"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#D8D3C3] bg-[#FAF8F2] text-[#132318] transition hover:bg-[#FCFF52]"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="to-currency"
              className="block text-xs font-semibold uppercase tracking-wide text-[#4A5D50]"
            >
              Target Currency
            </label>
            <select
              id="to-currency"
              value={to}
              onChange={(e) => {
                setSelectedId(null);
                onToChange(e.target.value as FiatCode);
              }}
              className="mt-1.5 w-full rounded-xl border border-[#D8D3C3] bg-[#FAF8F2] px-3 py-2.5 text-sm font-semibold text-[#132318] outline-none focus:border-[#132318] focus:bg-white"
            >
              {CURRENCY_LIST.map((code) => (
                <option key={code} value={code} disabled={code === from}>
                  {code} — {CURRENCIES[code].name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Live Data Strip */}
        <div className="mt-5 grid gap-2 rounded-xl border border-[#EFECE2] bg-[#FAF8F2] p-3 text-xs text-[#4A5D50] sm:grid-cols-3">
          <div>
            <span className="font-semibold text-[#132318]">Mid-Market FX:</span>{' '}
            <span className="font-mono font-bold text-[#132318]">
              1 {from} = {comparison.midMarketRate.toFixed(4)} {to}
            </span>
            <div className="mt-0.5 text-[11px] text-[#667A6C]">
              Source: {market.fxSource}
            </div>
          </div>
          <div>
            <span className="font-semibold text-[#132318]">Stablecoin Pegs:</span>{' '}
            <span className="font-mono text-[#132318]">
              USDC ${market.stablecoinUsd.USDC.toFixed(4)} · cUSD $
              {market.stablecoinUsd.cUSD.toFixed(4)} · USDT $
              {market.stablecoinUsd.USDT.toFixed(4)}
            </span>
            <div className="mt-0.5 text-[11px] text-[#667A6C]">
              Source: {market.cryptoSource}
            </div>
          </div>
          <div>
            <span className="font-semibold text-[#132318]">Celo Mainnet Gas:</span>{' '}
            <span className="font-mono font-bold text-[#1A7F4B]">
              ${market.celoGasCostUsd.toFixed(4)} (~{(Number(market.gasPriceWei) / 1e9).toFixed(1)} gwei)
            </span>
            <div className="mt-0.5 text-[11px] text-[#667A6C]">
              Updated {new Date(market.fetchedAt).toLocaleTimeString()}
            </div>
          </div>
        </div>
      </section>

      {/* Recommended Cheapest Route Hero */}
      <section className="rounded-2xl border-2 border-[#1A7F4B]/30 bg-gradient-to-br from-white via-white to-[#E9F9F0]/60 p-5 shadow-sm">
        <div className="grid gap-5 md:grid-cols-[1fr_290px] md:items-center">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#1A7F4B] px-3 py-1 text-xs font-bold text-white">
                <Award className="h-3.5 w-3.5" />
                RECOMMENDED CHEAPEST CORRIDOR
              </span>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${
                  cheapest.provenance === 'empirical'
                    ? 'bg-[#FCFF52] text-[#132318]'
                    : 'bg-[#FEF6E6] text-[#B45309]'
                }`}
              >
                {cheapest.provenance === 'empirical'
                  ? 'EMPIRICAL (MEASURED RAIL)'
                  : 'ESTIMATED MODEL'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#D8D3C3] bg-white px-2.5 py-1 text-xs font-medium text-[#4A5D50]">
                <Clock className="h-3.5 w-3.5" />
                ETA {cheapest.eta}
              </span>
            </div>

            <h3 className="text-xl font-extrabold text-[#132318] sm:text-2xl">
              {cheapest.stablecoin === cheapest.onChainSymbol
                ? `${cheapest.stablecoin} Corridor`
                : `${cheapest.stablecoin} (${cheapest.onChainSymbol}) Corridor`}
            </h3>
            <p className="text-sm text-[#4A5D50]">{cheapest.provenanceSummary}</p>

            {/* Hops */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {cheapest.hops.map((hop, idx) => (
                <div key={hop} className="flex items-center gap-1.5">
                  <span className="rounded-lg border border-[#D8D3C3] bg-white px-2.5 py-1 text-xs font-semibold text-[#132318]">
                    {hop}
                  </span>
                  {idx < cheapest.hops.length - 1 && (
                    <ArrowRight className="h-3.5 w-3.5 text-[#1A7F4B]" />
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#1A7F4B]/20 bg-white p-4 text-right shadow-xs">
            <div className="text-xs font-semibold uppercase tracking-wide text-[#4A5D50]">
              Estimated Recipient Payout
            </div>
            <div className="mt-1 font-mono text-3xl font-extrabold text-[#132318]">
              {fmtCurrency(cheapest.payoutAmount, to)}{' '}
              <span className="text-base font-bold text-[#4A5D50]">{to}</span>
            </div>
            <div className="mt-1.5 flex items-center justify-end gap-2 text-xs">
              <span className="rounded-md bg-[#E9F9F0] px-2 py-0.5 font-mono font-bold text-[#1A7F4B]">
                Total Cost: {cheapest.totalCostPct.toFixed(3)}% (
                {fmtCurrency(
                  cheapest.totalCostSourceUsd * market.fxRatesFromUsd[from],
                  from,
                )}
                )
              </span>
            </div>
            <div className="mt-2 flex items-center justify-end gap-1 text-xs font-medium text-[#1A7F4B]">
              <TrendingDown className="h-3.5 w-3.5" />
              <span>
                Saves {fmtCurrency(comparison.savingsVsBankReceive, to)} vs 3.5% bank wire
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Way Stablecoin Comparison Cards */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-bold text-[#132318]">
            All Celo Stablecoin Corridor Quotes ({comparison.quotes.length})
          </h3>
          <span className="text-xs text-[#4A5D50]">
            Click a card to inspect its step-by-step execution playbook
          </span>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {comparison.quotes.map((q) => {
            const isSelected = activeQuote.id === q.id;
            return (
              <div
                key={q.id}
                onClick={() => setSelectedId(q.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(q.id);
                  }
                }}
                className={`cursor-pointer rounded-2xl border p-5 transition ${
                  isSelected
                    ? 'border-[#132318] bg-white ring-2 ring-[#FCFF52] shadow-md'
                    : 'border-[#E4E0D3] bg-white hover:border-[#132318]/40 shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-extrabold text-[#132318]">
                        {q.stablecoin}
                      </span>
                      <span className="rounded-md bg-[#FAF8F2] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#4A5D50]">
                        {q.onChainSymbol}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-[#4A5D50]">{q.eta}</div>
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    {q.isCheapest && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#1A7F4B] px-2.5 py-0.5 text-[11px] font-bold text-white">
                        <CheckCircle2 className="h-3 w-3" /> Cheapest
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        q.provenance === 'empirical'
                          ? 'bg-[#E9F9F0] text-[#1A7F4B]'
                          : 'bg-[#FEF6E6] text-[#B45309]'
                      }`}
                    >
                      {q.provenance === 'empirical' ? 'Measured' : 'Estimated'}
                    </span>
                  </div>
                </div>

                <div className="mt-4 border-y border-[#EFECE2] py-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#4A5D50]">
                    Net Payout
                  </div>
                  <div className="mt-0.5 font-mono text-2xl font-extrabold text-[#132318]">
                    {fmtCurrency(q.payoutAmount, to)}
                  </div>
                  <div className="mt-1 font-mono text-xs text-[#4A5D50]">
                    Eff. Rate: 1 {from} = {q.effectiveRate.toFixed(4)} {to}
                  </div>
                </div>

                <dl className="mt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-[#4A5D50]">Peg Spread (CoinGecko):</dt>
                    <dd className="font-mono font-semibold text-[#132318]">
                      {q.costBreakdown.pegSpreadPct.toFixed(3)}%
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#4A5D50]">
                      {q.costBreakdown.channelFeeMeasured ? 'Channel (Measured):' : 'Channel (Est.):'}
                    </dt>
                    <dd className="font-mono font-semibold text-[#132318]">
                      {(q.costBreakdown.channelFeePct + q.costBreakdown.onRampFeePct).toFixed(2)}%
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#4A5D50]">Celo Gas (Mainnet):</dt>
                    <dd className="font-mono font-semibold text-[#1A7F4B]">
                      ${q.costBreakdown.celoGasUsd.toFixed(4)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-[#EFECE2] pt-1.5 font-bold">
                    <dt className="text-[#132318]">Total All-In Cost:</dt>
                    <dd className="font-mono text-[#132318]">{q.totalCostPct.toFixed(3)}%</dd>
                  </div>
                </dl>

                <p className="mt-3 line-clamp-2 text-[11px] leading-relaxed text-[#5B6B60]">
                  {q.routeLabel}
                </p>

                <div className="mt-3 flex items-center justify-between text-xs font-semibold text-[#132318]">
                  <span>{isSelected ? 'Viewing execution steps' : 'View execution steps'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Playbook for selected corridor */}
      <ExecutionPlaybook quote={activeQuote} comparison={comparison} />

      {/* Cost Model & Provenance Reference Table */}
      <section className="rounded-2xl border border-[#E4E0D3] bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 text-[#1A7F4B]" />
          <h3 className="text-sm font-bold text-[#132318]">
            Corridor Cost Model & Data Provenance
          </h3>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EFECE2] text-[#4A5D50]">
                <th className="py-2 pr-4 font-semibold">Corridor / Component</th>
                <th className="py-2 pr-4 font-semibold">Cost / Rule</th>
                <th className="py-2 pr-4 font-semibold">Classification</th>
                <th className="py-2 font-semibold">Source / Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4F1E7] text-[#132318]">
              <tr>
                <td className="py-2.5 pr-4 font-semibold">USD → GBP (USDC)</td>
                <td className="py-2.5 pr-4 font-mono">~0.01% all-in spot</td>
                <td className="py-2.5 pr-4">
                  <span className="rounded-full bg-[#E9F9F0] px-2 py-0.5 font-semibold text-[#1A7F4B]">
                    Empirical (Measured)
                  </span>
                </td>
                <td className="py-2.5 text-[#4A5D50]">
                  Coinbase Advanced USDC→GBP spot conversion; GBP enters Wise via Krak same-name FPS (Wirex direct GBP is rejected).
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold">USD → PHP (USDC)</td>
                <td className="py-2.5 pr-4 font-mono">~0.30% all-in loss</td>
                <td className="py-2.5 pr-4">
                  <span className="rounded-full bg-[#E9F9F0] px-2 py-0.5 font-semibold text-[#1A7F4B]">
                    Empirical (Measured)
                  </span>
                </td>
                <td className="py-2.5 text-[#4A5D50]">
                  Measured USD→PHP remittance rail payout directly to Maya wallet.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold">Other Pairs & Alternative Coins</td>
                <td className="py-2.5 pr-4 font-mono">0.16% – 0.75% + peg spread</td>
                <td className="py-2.5 pr-4">
                  <span className="rounded-full bg-[#FEF6E6] px-2 py-0.5 font-semibold text-[#B45309]">
                    Estimated (Model)
                  </span>
                </td>
                <td className="py-2.5 text-[#4A5D50]">
                  Conservative off-ramp & Mento swap fee assumptions layered atop live FX and CoinGecko peg quotes.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold">Live FX, Peg & Celo Gas</td>
                <td className="py-2.5 pr-4 font-mono">Real-time</td>
                <td className="py-2.5 pr-4">
                  <span className="rounded-full bg-[#F3EFE4] px-2 py-0.5 font-semibold text-[#132318]">
                    Live Public APIs
                  </span>
                </td>
                <td className="py-2.5 text-[#4A5D50]">
                  open.er-api.com / api.frankfurter.dev (FX), api.coingecko.com (stablecoins & CELO), forno.celo.org (gasPrice).
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
