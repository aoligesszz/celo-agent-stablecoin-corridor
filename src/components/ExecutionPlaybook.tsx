import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import {
  AGENT_ID,
  ATTRIBUTION_TAG,
  CELOSCAN_BASE,
  CURRENCIES,
} from '../lib/constants';
import type { CorridorQuote, QuoteComparisonResult } from '../lib/corridorModel';

interface ExecutionPlaybookProps {
  quote: CorridorQuote;
  comparison: QuoteComparisonResult;
}

export function ExecutionPlaybook({ quote, comparison }: ExecutionPlaybookProps) {
  const [copied, setCopied] = useState(false);
  const receiveMeta = CURRENCIES[quote.receiveCurrency];

  const receiptPayload = {
    agentId: AGENT_ID,
    chainId: 42220,
    attributionTag: ATTRIBUTION_TAG,
    generatedAt: comparison.market.fetchedAt,
    pair: `${quote.sendCurrency}->${quote.receiveCurrency}`,
    sendAmount: quote.sendAmount,
    recommendedStablecoin: quote.stablecoin,
    tokenAddress: quote.tokenAddress,
    route: quote.routeLabel,
    provenance: quote.provenance,
    midMarketRate: Number(quote.midMarketRate.toFixed(6)),
    effectiveRate: Number(quote.effectiveRate.toFixed(6)),
    estimatedPayout: Number(quote.payoutAmount.toFixed(2)),
    totalCostPct: Number(quote.totalCostPct.toFixed(4)),
    eta: quote.eta,
    warnings: quote.warnings,
    fxSource: comparison.market.fxSource,
  };

  async function handleCopyJson() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(receiptPayload, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  }

  return (
    <div className="rounded-2xl border border-[#E4E0D3] bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFECE2] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-[#132318] px-2.5 py-0.5 text-xs font-semibold text-[#FCFF52]">
              {quote.stablecoin} ({quote.onChainSymbol})
            </span>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                quote.provenance === 'empirical'
                  ? 'bg-[#E9F9F0] text-[#1A7F4B]'
                  : 'bg-[#FEF6E6] text-[#B45309]'
              }`}
            >
              {quote.provenance === 'empirical' ? 'EMPIRICAL BENCHMARK' : 'ESTIMATED MODEL'}
            </span>
          </div>
          <h3 className="mt-2 text-lg font-bold text-[#132318]">
            Step-by-Step Execution Playbook
          </h3>
          <p className="mt-0.5 text-sm text-[#4A5D50]">{quote.routeLabel}</p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={`${CELOSCAN_BASE}/token/${quote.tokenAddress}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8D3C3] bg-[#FAF8F2] px-3 py-2 text-xs font-medium text-[#132318] transition hover:bg-[#F1EDE0]"
          >
            Celo Contract <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={handleCopyJson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#132318] bg-[#132318] px-3 py-2 text-xs font-semibold text-[#FCFF52] transition hover:opacity-90"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied JSON Receipt' : 'Copy Quote JSON'}
          </button>
        </div>
      </div>

      {quote.warnings.length > 0 && (
        <div className="mt-4 rounded-xl border border-amber-300 bg-[#FEF6E6] p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]" />
            <div>
              <h4 className="text-sm font-bold text-[#92400E]">
                Mandatory Settlement Guardrail
              </h4>
              {quote.warnings.map((w, idx) => (
                <p key={idx} className="mt-1 text-sm leading-relaxed text-[#78350F]">
                  {w}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {quote.steps.map((s) => (
          <div
            key={s.step}
            className="flex gap-3.5 rounded-xl border border-[#EFECE2] bg-[#FAF8F2]/60 p-4"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FCFF52] text-xs font-bold text-[#132318] ring-1 ring-[#132318]/15">
              {s.step}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#132318]">{s.title}</div>
              <p className="mt-1 text-xs leading-relaxed text-[#4A5D50]">{s.detail}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EFECE2] bg-[#F7F4EA] px-4 py-3 text-xs text-[#4A5D50]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#1A7F4B]" />
          <span>
            Attribution tag <code className="font-mono font-semibold text-[#132318]">{ATTRIBUTION_TAG}</code>{' '}
            appended to Celo settlement calldata
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[#132318]">
          <Terminal className="h-3.5 w-3.5 text-[#4A5D50]" />
          <span>
            Expected net payout: {receiveMeta.symbol}
            {quote.payoutAmount.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{' '}
            {quote.receiveCurrency}
          </span>
        </div>
      </div>
    </div>
  );
}
