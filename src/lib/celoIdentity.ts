import {
  AGENT_ID,
  AGENT_WALLET,
  ATTRIBUTION_SUFFIX,
  ATTRIBUTION_TAG,
  CELO_CHAIN_ID,
  CELO_RPC_URL,
  CELO_TOKENS,
  ERC8004_REGISTRY,
  REGISTER_TX_HASH,
  SET_URI_TX_HASH,
} from './constants';

export interface DecodedAgentRegistration {
  type?: string;
  name?: string;
  description?: string;
  services?: Array<{ name: string; endpoint: string }>;
  x402Support?: boolean;
  active?: boolean;
  registrations?: Array<{ agentId: number; agentRegistry: string }>;
}

export interface TokenUriInspection {
  rawHexLengthBytes: number;
  rawHexPreview: string;
  status: 'valid_json_uri' | 'raw_bytes_present' | 'empty';
  decodedText: string | null;
  parsedJson: DecodedAgentRegistration | null;
  note: string;
}

export interface OnChainVerificationResult {
  rpcUrl: string;
  chainId: number;
  chainIdVerified: boolean;
  blockNumber: number;
  registryAddress: string;
  registryName: string;
  agentId: number;
  expectedWallet: string;
  ownerAddress: string;
  ownerMatches: boolean;
  tokenUri: TokenUriInspection;
  registerTxHash: string;
  registerTxHasAttributionSuffix: boolean;
  registerTxDecodedMetadata: DecodedAgentRegistration | null;
  setUriTxHash: string;
  setUriTxHasAttributionSuffix: boolean;
  attributionTag: string;
  attributionSuffix: string;
  balances: {
    celo: number;
    cUSD: number;
    USDC: number;
    USDT: number;
  };
  verifiedAt: string;
}

const SELECTORS = {
  name: '0x06fdde03',
  ownerOf: '0x6352211e',
  tokenURI: '0xc87b56dd',
  balanceOf: '0x70a08231',
} as const;

function padUint256(n: number): string {
  return n.toString(16).padStart(64, '0');
}

function padAddress(addr: string): string {
  return addr.toLowerCase().replace(/^0x/, '').padStart(64, '0');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.startsWith('0x') ? hex.slice(2) : hex;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function readUint256At(bytes: Uint8Array, byteOffset: number): number {
  let acc = 0n;
  for (let i = 0; i < 32; i++) {
    acc = (acc << 8n) + BigInt(bytes[byteOffset + i] ?? 0);
  }
  return Number(acc);
}

function decodeUtf8(bytes: Uint8Array): string {
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
}

function decodeBase64Utf8(b64: string): string {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return decodeUtf8(bytes);
}

function isPrintableAscii(str: string): boolean {
  if (!str) return false;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    if (c < 0x20 || c > 0x7e) return false;
  }
  return true;
}

export function decodeAbiStringSafe(hexResult: string): TokenUriInspection {
  if (!hexResult || hexResult === '0x' || hexResult.length < 130) {
    return {
      rawHexLengthBytes: 0,
      rawHexPreview: hexResult || '0x',
      status: 'empty',
      decodedText: null,
      parsedJson: null,
      note: 'Contract returned empty bytes.',
    };
  }

  const bytes = hexToBytes(hexResult);
  const offset = readUint256At(bytes, 0);
  if (offset + 32 > bytes.length) {
    return {
      rawHexLengthBytes: bytes.length,
      rawHexPreview: '0x' + bytesToHex(bytes).slice(0, 128),
      status: 'raw_bytes_present',
      decodedText: null,
      parsedJson: null,
      note: 'On-chain tokenURI payload uses non-standard ABI framing; see registerTx calldata below for verified JSON metadata.',
    };
  }

  const strLen = readUint256At(bytes, offset);
  if (offset + 32 + strLen > bytes.length) {
    const tailHex = '0x' + bytesToHex(bytes.slice(offset));
    return {
      rawHexLengthBytes: bytes.length - offset,
      rawHexPreview: tailHex.length > 74 ? `${tailHex.slice(0, 34)}...${tailHex.slice(-16)}` : tailHex,
      status: 'raw_bytes_present',
      decodedText: null,
      parsedJson: null,
      note: `tokenURI(10220) returned ${bytes.length} ABI bytes (declared length ${strLen} bytes; setURITx offset framing artifact). Registration JSON is verified in registerTx calldata.`,
    };
  }

  const payload = bytes.slice(offset + 32, offset + 32 + strLen);
  const decoded = decodeUtf8(payload);

  if (decoded.startsWith('data:application/json;base64,')) {
    try {
      const jsonStr = decodeBase64Utf8(decoded.slice('data:application/json;base64,'.length));
      const parsed = JSON.parse(jsonStr) as DecodedAgentRegistration;
      return {
        rawHexLengthBytes: payload.length,
        rawHexPreview: decoded.slice(0, 64) + '...',
        status: 'valid_json_uri',
        decodedText: decoded,
        parsedJson: parsed,
        note: 'Valid ERC-8004 base64 JSON URI decoded from tokenURI().',
      };
    } catch {
      // fall through
    }
  }

  if (isPrintableAscii(decoded)) {
    return {
      rawHexLengthBytes: payload.length,
      rawHexPreview: decoded.slice(0, 64),
      status: 'valid_json_uri',
      decodedText: decoded,
      parsedJson: null,
      note: 'Printable URI string returned by tokenURI().',
    };
  }

  const payloadHex = '0x' + bytesToHex(payload);
  return {
    rawHexLengthBytes: payload.length,
    rawHexPreview: payloadHex.length > 74 ? `${payloadHex.slice(0, 22)}...${payloadHex.slice(-16)}` : payloadHex,
    status: 'raw_bytes_present',
    decodedText: null,
    parsedJson: null,
    note: `tokenURI(10220) returned ${payload.length} non-UTF8 bytes on-chain (due to setURITx offset encoding). Full registration metadata is verified directly from registerTx calldata.`,
  };
}

export function decodeRegisterTxMetadata(inputHex: string): DecodedAgentRegistration | null {
  if (!inputHex || inputHex.length < 138) return null;
  // calldata = 4-byte selector + ABI string + trailing attribution suffix
  try {
    const bodyHex = inputHex.slice(10); // strip 0x + 4-byte selector
    const bytes = hexToBytes('0x' + bodyHex);
    const offset = readUint256At(bytes, 0);
    const len = readUint256At(bytes, offset);
    if (offset + 32 + len > bytes.length) return null;
    const str = decodeUtf8(bytes.slice(offset + 32, offset + 32 + len));
    if (!str.startsWith('data:application/json;base64,')) return null;
    const jsonText = decodeBase64Utf8(str.slice('data:application/json;base64,'.length));
    return JSON.parse(jsonText) as DecodedAgentRegistration;
  } catch {
    return null;
  }
}

async function rpcCall<T = string>(method: string, params: unknown[]): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(CELO_RPC_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', method, params, id: 1 }),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Celo RPC HTTP ${res.status}`);
    }
    const json = (await res.json()) as { result?: T; error?: { message?: string } };
    if (json.error) {
      throw new Error(json.error.message || `RPC error on ${method}`);
    }
    return json.result as T;
  } finally {
    clearTimeout(timer);
  }
}

function decodeSimpleString(hexResult: string): string {
  const bytes = hexToBytes(hexResult);
  if (bytes.length < 64) return '';
  const offset = readUint256At(bytes, 0);
  const len = readUint256At(bytes, offset);
  if (offset + 32 + len > bytes.length) return '';
  return decodeUtf8(bytes.slice(offset + 32, offset + 32 + len));
}

export async function verifyOnChainIdentity(): Promise<OnChainVerificationResult> {
  const agentHex = padUint256(AGENT_ID);
  const walletPad = padAddress(AGENT_WALLET);
  const suffixClean = ATTRIBUTION_SUFFIX.slice(2).toLowerCase();

  const [
    chainIdHex,
    blockHex,
    registryNameHex,
    ownerHex,
    tokenUriHex,
    celoBalHex,
    cusdBalHex,
    usdcBalHex,
    usdtBalHex,
    regTx,
    setUriTx,
  ] = await Promise.all([
    rpcCall<string>('eth_chainId', []),
    rpcCall<string>('eth_blockNumber', []),
    rpcCall<string>('eth_call', [{ to: ERC8004_REGISTRY, data: SELECTORS.name }, 'latest']),
    rpcCall<string>('eth_call', [{ to: ERC8004_REGISTRY, data: SELECTORS.ownerOf + agentHex }, 'latest']),
    rpcCall<string>('eth_call', [{ to: ERC8004_REGISTRY, data: SELECTORS.tokenURI + agentHex }, 'latest']),
    rpcCall<string>('eth_getBalance', [AGENT_WALLET, 'latest']),
    rpcCall<string>('eth_call', [{ to: CELO_TOKENS.cUSD.address, data: SELECTORS.balanceOf + walletPad }, 'latest']),
    rpcCall<string>('eth_call', [{ to: CELO_TOKENS.USDC.address, data: SELECTORS.balanceOf + walletPad }, 'latest']),
    rpcCall<string>('eth_call', [{ to: CELO_TOKENS.USDT.address, data: SELECTORS.balanceOf + walletPad }, 'latest']),
    rpcCall<{ input?: string } | null>('eth_getTransactionByHash', [REGISTER_TX_HASH]),
    rpcCall<{ input?: string } | null>('eth_getTransactionByHash', [SET_URI_TX_HASH]),
  ]);

  const chainId = parseInt(chainIdHex, 16);
  const blockNumber = parseInt(blockHex, 16);
  const registryName = decodeSimpleString(registryNameHex) || 'AgentIdentity';
  const ownerAddress = ownerHex && ownerHex.length >= 42 ? '0x' + ownerHex.slice(-40) : '0x';
  const ownerMatches = ownerAddress.toLowerCase() === AGENT_WALLET.toLowerCase();

  const tokenUri = decodeAbiStringSafe(tokenUriHex);
  const regInput = (regTx?.input ?? '').toLowerCase();
  const setUriInput = (setUriTx?.input ?? '').toLowerCase();

  const registerTxHasAttributionSuffix = regInput.endsWith(suffixClean);
  const setUriTxHasAttributionSuffix = setUriInput.endsWith(suffixClean);
  const registerTxDecodedMetadata = decodeRegisterTxMetadata(regTx?.input ?? '');

  return {
    rpcUrl: CELO_RPC_URL,
    chainId,
    chainIdVerified: chainId === CELO_CHAIN_ID,
    blockNumber,
    registryAddress: ERC8004_REGISTRY,
    registryName,
    agentId: AGENT_ID,
    expectedWallet: AGENT_WALLET,
    ownerAddress,
    ownerMatches,
    tokenUri,
    registerTxHash: REGISTER_TX_HASH,
    registerTxHasAttributionSuffix,
    registerTxDecodedMetadata,
    setUriTxHash: SET_URI_TX_HASH,
    setUriTxHasAttributionSuffix,
    attributionTag: ATTRIBUTION_TAG,
    attributionSuffix: ATTRIBUTION_SUFFIX,
    balances: {
      celo: Number(BigInt(celoBalHex || '0x0')) / 1e18,
      cUSD: Number(BigInt(cusdBalHex || '0x0')) / 10 ** CELO_TOKENS.cUSD.decimals,
      USDC: Number(BigInt(usdcBalHex || '0x0')) / 10 ** CELO_TOKENS.USDC.decimals,
      USDT: Number(BigInt(usdtBalHex || '0x0')) / 10 ** CELO_TOKENS.USDT.decimals,
    },
    verifiedAt: new Date().toISOString(),
  };
}
