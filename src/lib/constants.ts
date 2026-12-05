export type FiatCode = 'USD' | 'GBP' | 'PHP' | 'EUR' | 'KES' | 'BRL' | 'NGN' | 'MXN';
export type StablecoinSymbol = 'USDC' | 'cUSD' | 'USDT';

export const CELO_RPC_URL = 'https://forno.celo.org';
export const CELO_CHAIN_ID = 42220;
export const ERC8004_REGISTRY = '0x8004A169FB4a3325136EB29fA0ceB6D2e539a432' as const;
export const AGENT_ID = 10220;
export const AGENT_WALLET = '0xA8a82Fe49c22fc06Eb6CB7a1E417a3A56f516128' as const;
export const REGISTER_TX_HASH =
  '0x682a9a7391617b10511c752c8f8192374539b8768de5dc6b7399c91ac8aad5e9' as const;
export const SET_URI_TX_HASH =
  '0x5bc037ca4d423889ceb62ceedae0d18ff9cc6766fd4a0371cea2d4e04a0269d6' as const;

export const ATTRIBUTION_TAG = 'celo_ece06f6283ef';
export const ATTRIBUTION_SUFFIX =
  '0x63656c6f5f656365303666363238336566110080218021802180218021802180218021' as const;

export const CELOSCAN_BASE = 'https://celoscan.io';
export const GITHUB_REPO_URL = 'https://github.com/aoligesszz/celo-agent-stablecoin-corridor';

export interface CeloTokenInfo {
  symbol: StablecoinSymbol;
  onChainSymbol: string;
  label: string;
  address: `0x${string}`;
  decimals: number;
  coingeckoId: 'usd-coin' | 'celo-dollar' | 'tether';
}

export const CELO_TOKENS: Record<StablecoinSymbol, CeloTokenInfo> = {
  USDC: {
    symbol: 'USDC',
    onChainSymbol: 'USDC',
    label: 'USD Coin (Native Celo)',
    address: '0xcebA9300f2b948710d2653dD7B07f33A8B32118C',
    decimals: 6,
    coingeckoId: 'usd-coin',
  },
  cUSD: {
    symbol: 'cUSD',
    onChainSymbol: 'USDm',
    label: 'Celo Dollar (Mento USDm)',
    address: '0x765DE816845861e75A25fCA122bb6898B8B1282a',
    decimals: 18,
    coingeckoId: 'celo-dollar',
  },
  USDT: {
    symbol: 'USDT',
    onChainSymbol: 'USD₮',
    label: 'Tether USD (Native Celo)',
    address: '0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e',
    decimals: 6,
    coingeckoId: 'tether',
  },
};

export interface CurrencyMeta {
  code: FiatCode;
  name: string;
  symbol: string;
  decimals: number;
  mentoLocalToken?: string;
}

export const CURRENCIES: Record<FiatCode, CurrencyMeta> = {
  USD: { code: 'USD', name: 'US Dollar', symbol: '$', decimals: 2, mentoLocalToken: 'USDm (cUSD)' },
  GBP: { code: 'GBP', name: 'British Pound', symbol: '£', decimals: 2, mentoLocalToken: 'GBPm' },
  PHP: { code: 'PHP', name: 'Philippine Peso', symbol: '₱', decimals: 2, mentoLocalToken: 'PHPm' },
  EUR: { code: 'EUR', name: 'Euro', symbol: '€', decimals: 2, mentoLocalToken: 'EURm (cEUR)' },
  KES: { code: 'KES', name: 'Kenyan Shilling', symbol: 'KSh', decimals: 2, mentoLocalToken: 'KESm (cKES)' },
  BRL: { code: 'BRL', name: 'Brazilian Real', symbol: 'R$', decimals: 2, mentoLocalToken: 'BRLm (cREAL)' },
  NGN: { code: 'NGN', name: 'Nigerian Naira', symbol: '₦', decimals: 2, mentoLocalToken: 'NGNm (cNGN)' },
  MXN: { code: 'MXN', name: 'Mexican Peso', symbol: 'MX$', decimals: 2, mentoLocalToken: 'MXNm' },
};

export interface PresetCorridor {
  from: FiatCode;
  to: FiatCode;
  label: string;
  tag: 'Measured' | 'Estimated';
}

export const PRESET_CORRIDORS: PresetCorridor[] = [
  { from: 'USD', to: 'GBP', label: 'USD → GBP', tag: 'Measured' },
  { from: 'USD', to: 'PHP', label: 'USD → PHP', tag: 'Measured' },
  { from: 'EUR', to: 'USD', label: 'EUR → USD', tag: 'Estimated' },
  { from: 'USD', to: 'EUR', label: 'USD → EUR', tag: 'Estimated' },
  { from: 'GBP', to: 'USD', label: 'GBP → USD', tag: 'Estimated' },
  { from: 'USD', to: 'KES', label: 'USD → KES', tag: 'Estimated' },
  { from: 'USD', to: 'BRL', label: 'USD → BRL', tag: 'Estimated' },
  { from: 'USD', to: 'NGN', label: 'USD → NGN', tag: 'Estimated' },
  { from: 'USD', to: 'MXN', label: 'USD → MXN', tag: 'Estimated' },
];

export const EMERGING_MENTO_CURRENCIES = new Set<FiatCode>(['KES', 'BRL', 'NGN', 'MXN']);
