import {
  CheckCircle2,
  ExternalLink,
  Lock,
  RefreshCw,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import {
  AGENT_ID,
  AGENT_WALLET,
  ATTRIBUTION_SUFFIX,
  ATTRIBUTION_TAG,
  CELOSCAN_BASE,
  CELO_CHAIN_ID,
  ERC8004_REGISTRY,
  REGISTER_TX_HASH,
  SET_URI_TX_HASH,
} from '../lib/constants';
import type { OnChainVerificationResult } from '../lib/celoIdentity';

interface OnChainIdentityViewProps {
  verification: OnChainVerificationResult | null;
  verifying: boolean;
  error: string | null;
  onReverify: () => void;
}

function shortHash(val: string, start = 10, end = 8): string {
  if (val.length <= start + end + 3) return val;
  return `${val.slice(0, start)}...${val.slice(-end)}`;
}

export function OnChainIdentityView({
  verification,
  verifying,
  error,
  onReverify,
}: OnChainIdentityViewProps) {
  const metadata = verification?.registerTxDecodedMetadata;

  return (
    <div className="space-y-6">
      {/* Top Identity Summary Card */}
      <section className="rounded-2xl border border-[#E4E0D3] bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFECE2] pb-5">
          <div className="flex items-center gap-4">
            <img
              src="/logo.png"
              alt="Celo Stablecoin Corridor Agent logo"
              className="h-14 w-14 rounded-2xl border border-[#E4E0D3] object-cover"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E9F9F0] px-2.5 py-0.5 text-xs font-bold text-[#1A7F4B]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  ERC-8004 VERIFIED ON CELO MAINNET
                </span>
                <span className="rounded-full bg-[#FCFF52] px-2.5 py-0.5 font-mono text-xs font-bold text-[#132318]">
                  Agent ID #{AGENT_ID}
                </span>
              </div>
              <h2 className="mt-1.5 text-xl font-extrabold text-[#132318]">
                {metadata?.name ?? 'Stablecoin Corridor Agent'}
              </h2>
              <p className="mt-0.5 text-sm text-[#4A5D50]">
                {metadata?.description ??
                  'Celo Agents Open for Business (Track 1: Stablecoin Corridors) FX routing and settlement agent.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onReverify}
            disabled={verifying}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#132318] px-4 py-2 text-xs font-semibold text-[#FCFF52] transition hover:opacity-90 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${verifying ? 'animate-spin' : ''}`} />
            {verifying ? 'Verifying on Celo...' : 'Re-Verify Live on Celo'}
          </button>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-[#EFECE2] bg-[#FAF8F2] p-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-[#4A5D50]">
              Identity Registry & Owner
            </div>
            <dl className="mt-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#4A5D50]">Network:</dt>
                <dd className="font-mono font-bold text-[#132318]">
                  Celo Mainnet (chainId {CELO_CHAIN_ID})
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#4A5D50]">ERC-8004 Registry:</dt>
                <dd className="font-mono">
                  <a
                    href={`${CELOSCAN_BASE}/address/${ERC8004_REGISTRY}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#1A7F4B] hover:underline"
                  >
                    {shortHash(ERC8004_REGISTRY)} <ExternalLink className="h-3 w-3" />
                  </a>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#4A5D50]">Agent Wallet:</dt>
                <dd className="font-mono">
                  <a
                    href={`${CELOSCAN_BASE}/address/${AGENT_WALLET}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#1A7F4B] hover:underline"
                  >
                    {shortHash(AGENT_WALLET)} <ExternalLink className="h-3 w-3" />
                  </a>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#4A5D50]">Official Attribution Tag:</dt>
                <dd className="rounded-md bg-[#FCFF52] px-2 py-0.5 font-mono font-bold text-[#132318]">
                  {ATTRIBUTION_TAG}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-[#EFECE2] bg-[#FAF8F2] p-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-[#4A5D50]">
              Live Wallet Balances (Read-Only RPC)
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-[#E4E0D3] bg-white p-3">
                <div className="text-[11px] font-semibold text-[#4A5D50]">CELO (Native)</div>
                <div className="mt-1 font-mono text-lg font-bold text-[#132318]">
                  {verification ? verification.balances.celo.toFixed(4) : '—'}
                </div>
              </div>
              <div className="rounded-lg border border-[#E4E0D3] bg-white p-3">
                <div className="text-[11px] font-semibold text-[#4A5D50]">cUSD (USDm)</div>
                <div className="mt-1 font-mono text-lg font-bold text-[#132318]">
                  {verification ? verification.balances.cUSD.toFixed(2) : '—'}
                </div>
              </div>
              <div className="rounded-lg border border-[#E4E0D3] bg-white p-3">
                <div className="text-[11px] font-semibold text-[#4A5D50]">USDC</div>
                <div className="mt-1 font-mono text-lg font-bold text-[#132318]">
                  {verification ? verification.balances.USDC.toFixed(2) : '—'}
                </div>
              </div>
              <div className="rounded-lg border border-[#E4E0D3] bg-white p-3">
                <div className="text-[11px] font-semibold text-[#4A5D50]">USDT (USD₮)</div>
                <div className="mt-1 font-mono text-lg font-bold text-[#132318]">
                  {verification ? verification.balances.USDT.toFixed(2) : '—'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Contract Verification Results */}
      <section className="rounded-2xl border border-[#E4E0D3] bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#132318]">
            Live Read-Only Contract Verification (`forno.celo.org`)
          </h3>
          {verification && (
            <span className="font-mono text-xs text-[#4A5D50]">
              Block #{verification.blockNumber.toLocaleString('en-US')} · Checked{' '}
              {new Date(verification.verifiedAt).toLocaleTimeString()}
            </span>
          )}
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            RPC verification error: {error}
          </div>
        )}

        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EFECE2] bg-[#FAF8F2] p-3.5 text-xs">
            <div className="flex items-center gap-2.5">
              <CheckCircle2
                className={`h-4 w-4 ${
                  verification?.ownerMatches ? 'text-[#1A7F4B]' : 'text-[#9CA3AF]'
                }`}
              />
              <div>
                <div className="font-semibold text-[#132318]">
                  ownerOf({AGENT_ID}) Contract Call
                </div>
                <div className="font-mono text-[11px] text-[#4A5D50]">
                  {verification ? verification.ownerAddress : 'Querying registry...'}
                </div>
              </div>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 font-bold ${
                verification?.ownerMatches
                  ? 'bg-[#E9F9F0] text-[#1A7F4B]'
                  : 'bg-[#EFECE2] text-[#4A5D50]'
              }`}
            >
              {verification?.ownerMatches ? 'MATCHES AGENT WALLET' : 'CHECKING'}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EFECE2] bg-[#FAF8F2] p-3.5 text-xs">
            <div className="flex items-center gap-2.5">
              <CheckCircle2
                className={`h-4 w-4 ${
                  verification?.registryName ? 'text-[#1A7F4B]' : 'text-[#9CA3AF]'
                }`}
              />
              <div>
                <div className="font-semibold text-[#132318]">
                  Registry Contract name() & tokenURI({AGENT_ID})
                </div>
                <div className="text-[11px] text-[#4A5D50]">
                  {verification
                    ? `${verification.registryName} · ${verification.tokenUri.note}`
                    : 'Reading tokenURI(10220)...'}
                </div>
                {verification && (
                  <div className="mt-1 font-mono text-[11px] text-[#132318]">
                    Raw preview: {verification.tokenUri.rawHexPreview}
                  </div>
                )}
              </div>
            </div>
            <span className="rounded-full bg-[#E9F9F0] px-2.5 py-0.5 font-bold text-[#1A7F4B]">
              {verification ? verification.registryName : 'LOADING'}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EFECE2] bg-[#FAF8F2] p-3.5 text-xs">
            <div className="flex items-center gap-2.5">
              <CheckCircle2
                className={`h-4 w-4 ${
                  verification?.registerTxHasAttributionSuffix &&
                  verification?.setUriTxHasAttributionSuffix
                    ? 'text-[#1A7F4B]'
                    : 'text-[#9CA3AF]'
                }`}
              />
              <div>
                <div className="font-semibold text-[#132318]">
                  On-Chain Attribution Suffix Proof ({ATTRIBUTION_TAG})
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-3 text-[11px] text-[#4A5D50]">
                  <a
                    href={`${CELOSCAN_BASE}/tx/${REGISTER_TX_HASH}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[#1A7F4B] hover:underline"
                  >
                    registerTx: {shortHash(REGISTER_TX_HASH)} <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={`${CELOSCAN_BASE}/tx/${SET_URI_TX_HASH}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[#1A7F4B] hover:underline"
                  >
                    setURITx: {shortHash(SET_URI_TX_HASH)} <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
            <span className="rounded-full bg-[#E9F9F0] px-2.5 py-0.5 font-bold text-[#1A7F4B]">
              {verification?.registerTxHasAttributionSuffix ? 'SUFFIX VERIFIED' : 'VERIFYING'}
            </span>
          </div>
        </div>

        {metadata && (
          <div className="mt-4 rounded-xl border border-[#EFECE2] bg-[#132318] p-4 text-xs text-[#FAF8F2]">
            <div className="mb-2 font-semibold text-[#FCFF52]">
              Decoded EIP-8004 Registration Metadata (from registerTx calldata)
            </div>
            <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-[#E2ECE5]">
              {JSON.stringify(metadata, null, 2)}
            </pre>
          </div>
        )}
      </section>

      {/* Local-Only Attributed Demo Transaction Path */}
      <section className="rounded-2xl border border-[#E4E0D3] bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-[#B45309]" />
            <h3 className="text-base font-bold text-[#132318]">
              Attributed On-Chain Quote Attestation Path
            </h3>
          </div>
          <span className="rounded-full bg-[#FEF6E6] px-2.5 py-0.5 text-xs font-bold text-[#B45309]">
            DISABLED IN PUBLIC WEB UI (READ-ONLY)
          </span>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-[#4A5D50]">
          For strict wallet key security, signing and broadcasting are disabled in the public web app.
          The repository includes an opt-in local CLI path using{' '}
          <code className="font-mono font-semibold text-[#132318]">
            @celo/attribution-tags
          </code>{' '}
          (<code className="font-mono font-semibold text-[#132318]">toDataSuffix('{ATTRIBUTION_TAG}')</code>)
          that defaults to a read-only dry-run and only signs when{' '}
          <code className="font-mono font-semibold text-[#132318]">ENABLE_ONCHAIN_DEMO=true</code>{' '}
          is explicitly set with a local key file.
        </p>

        <div className="mt-3 rounded-xl border border-[#EFECE2] bg-[#FAF8F2] p-3.5 text-xs">
          <div className="font-semibold text-[#132318]">Official Attribution Data Suffix:</div>
          <code className="mt-1 block break-all font-mono text-[11px] text-[#1A7F4B]">
            {ATTRIBUTION_SUFFIX}
          </code>
          <div className="mt-3 flex items-center gap-2 font-semibold text-[#132318]">
            <Terminal className="h-3.5 w-3.5" />
            Local CLI Commands:
          </div>
          <pre className="mt-1.5 overflow-x-auto rounded-lg bg-[#132318] p-3 font-mono text-[11px] text-[#FCFF52]">
{`# Read-only dry-run (verifies suffix & estimates live Celo gas):
node scripts/demo-attributed-tx.mjs

# Opt-in mainnet quote attestation (requires local key file or env):
ENABLE_ONCHAIN_DEMO=true CELO_KEY_FILE=~/.wallet-key node scripts/demo-attributed-tx.mjs`}
          </pre>
        </div>
      </section>
    </div>
  );
}
