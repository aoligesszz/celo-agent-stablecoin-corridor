import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, ExternalLink, ShieldCheck } from 'lucide-react';
import {
  AGENT_ID,
  ATTRIBUTION_TAG,
  CELOSCAN_BASE,
  CELO_CHAIN_ID,
  GITHUB_REPO_URL,
  type FiatCode,
} from './lib/constants';
import { computeCorridorQuotes } from './lib/corridorModel';
import { fetchMarketSnapshot, type MarketSnapshot } from './lib/liveRates';
import {
  verifyOnChainIdentity,
  type OnChainVerificationResult,
} from './lib/celoIdentity';
import { CorridorQuotesView } from './components/CorridorQuotesView';
import { OnChainIdentityView } from './components/OnChainIdentityView';

type ActiveTab = 'quotes' | 'identity';

const INITIAL_FALLBACK_MARKET: MarketSnapshot = {
  fiatBase: 'USD',
  fxRatesFromUsd: {
    USD: 1,
    GBP: 0.7707,
    EUR: 0.9238,
    PHP: 64.0861,
    KES: 130.16,
    BRL: 5.6793,
    NGN: 1369.03,
    MXN: 19.7626,
  },
  fxSource: 'Initializing live FX feed...',
  fxUpdatedAt: new Date().toUTCString(),
  fxIsFallback: true,
  stablecoinUsd: { USDC: 1.0, cUSD: 1.0, USDT: 1.0 },
  celoUsd: 0.05,
  cryptoSource: 'Initializing CoinGecko feed...',
  cryptoIsFallback: true,
  gasPriceWei: '200000000000',
  celoTransferGasUnits: 65000,
  celoGasCostUsd: 0.00065,
  fetchedAt: new Date().toISOString(),
};

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('quotes');
  const [amount, setAmount] = useState<number>(1000);
  const [from, setFrom] = useState<FiatCode>('USD');
  const [to, setTo] = useState<FiatCode>('GBP');

  const [market, setMarket] = useState<MarketSnapshot>(INITIAL_FALLBACK_MARKET);
  const [loadingRates, setLoadingRates] = useState<boolean>(true);

  const [verification, setVerification] = useState<OnChainVerificationResult | null>(
    null,
  );
  const [verifying, setVerifying] = useState<boolean>(true);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const loadMarket = useCallback(async (force = false) => {
    setLoadingRates(true);
    try {
      const snap = await fetchMarketSnapshot(force);
      setMarket(snap);
    } finally {
      setLoadingRates(false);
    }
  }, []);

  const loadVerification = useCallback(async () => {
    setVerifying(true);
    setVerifyError(null);
    try {
      const res = await verifyOnChainIdentity();
      setVerification(res);
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : String(err));
    } finally {
      setVerifying(false);
    }
  }, []);

  useEffect(() => {
    void loadMarket(false);
    void loadVerification();
  }, [loadMarket, loadVerification]);

  const comparison = useMemo(
    () => computeCorridorQuotes({ amount, from, to, market }),
    [amount, from, to, market],
  );

  function handleSwapCurrencies() {
    setFrom(to);
    setTo(from);
  }

  function handleSelectPreset(nextFrom: FiatCode, nextTo: FiatCode) {
    setFrom(nextFrom);
    setTo(nextTo);
  }

  return (
    <div className="min-h-screen bg-[#FAF8F2] text-[#132318]">
      {/* Header */}
      <header className="border-b border-[#E4E0D3] bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3.5">
            <img
              src="/logo.png"
              alt="Celo Corridor Agent"
              className="h-11 w-11 rounded-xl border border-[#E4E0D3] object-cover"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-[#132318] sm:text-xl">
                  Celo Stablecoin Corridor Agent
                </h1>
                <span className="rounded-full bg-[#FCFF52] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#132318]">
                  ERC-8004 #{AGENT_ID}
                </span>
              </div>
              <p className="text-xs text-[#4A5D50]">
                Track 1: Stablecoin Corridors · Attribution:{' '}
                <code className="font-mono font-semibold text-[#132318]">
                  {ATTRIBUTION_TAG}
                </code>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D3C3] bg-[#FAF8F2] px-3 py-1.5 text-xs font-semibold text-[#132318]">
              <span
                className={`h-2 w-2 rounded-full ${
                  verification?.ownerMatches ? 'bg-[#1A7F4B]' : 'bg-amber-500'
                }`}
              />
              <span>
                Celo #{CELO_CHAIN_ID}
                {verification ? ` · Block ${verification.blockNumber.toLocaleString('en-US')}` : ''}
              </span>
            </div>

            <nav
              aria-label="Primary sections"
              className="inline-flex rounded-xl border border-[#D8D3C3] bg-[#FAF8F2] p-1"
            >
              <button
                type="button"
                onClick={() => setActiveTab('quotes')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  activeTab === 'quotes'
                    ? 'bg-[#132318] text-[#FCFF52] shadow-xs'
                    : 'text-[#4A5D50] hover:text-[#132318]'
                }`}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                Corridor Quotes
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('identity')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  activeTab === 'identity'
                    ? 'bg-[#132318] text-[#FCFF52] shadow-xs'
                    : 'text-[#4A5D50] hover:text-[#132318]'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                On-Chain Identity
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === 'quotes' ? (
          <CorridorQuotesView
            amount={amount}
            from={from}
            to={to}
            onAmountChange={setAmount}
            onFromChange={(val) => {
              if (val === to) setTo(from);
              setFrom(val);
            }}
            onToChange={(val) => {
              if (val === from) setFrom(to);
              setTo(val);
            }}
            onSwapCurrencies={handleSwapCurrencies}
            onSelectPreset={handleSelectPreset}
            onRefreshRates={() => void loadMarket(true)}
            loadingRates={loadingRates}
            comparison={comparison}
          />
        ) : (
          <OnChainIdentityView
            verification={verification}
            verifying={verifying}
            error={verifyError}
            onReverify={() => void loadVerification()}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="mt-8 border-t border-[#E4E0D3] bg-white/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-[#4A5D50] sm:px-6">
          <div>
            Celo &ldquo;Agents Open for Business&rdquo; · Track 1 (Stablecoin Corridors) ·
            ERC-8004 Agent #{AGENT_ID}
          </div>
          <div className="flex flex-wrap items-center gap-4 font-medium">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[#132318] hover:underline"
            >
              GitHub <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={`${CELOSCAN_BASE}/address/0xA8a82Fe49c22fc06Eb6CB7a1E417a3A56f516128`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[#132318] hover:underline"
            >
              Celoscan <ExternalLink className="h-3 w-3" />
            </a>
            <span>X: @aoligeiak</span>
            <span>Telegram: @ligeilab</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
