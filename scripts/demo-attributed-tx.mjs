#!/usr/bin/env node
/**
 * Celo Attributed Transaction Demo Path (Safe Dry-Run by Default).
 *
 * Uses @celo/attribution-tags to append `toDataSuffix('celo_ece06f6283ef')`
 * onto a self-directed 0-CELO quote-attestation calldata payload.
 *
 * Default behavior (ENABLE_ONCHAIN_DEMO !== 'true'):
 *   - Does NOT read any private key file.
 *   - Does NOT sign or broadcast any transaction.
 *   - Performs read-only eth_estimateGas against Celo mainnet and prints dry-run output.
 *
 * Opt-in mainnet execution (local operator only):
 *   ENABLE_ONCHAIN_DEMO=true CELO_KEY_FILE=~/workspace/celo-wallet/.wallet-key node scripts/demo-attributed-tx.mjs
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { toDataSuffix } from '@celo/attribution-tags';
import { createPublicClient, createWalletClient, http, stringToHex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { celo } from 'viem/chains';

const AGENT_ID = 10220;
const AGENT_WALLET = '0xA8a82Fe49c22fc06Eb6CB7a1E417a3A56f516128';
const ATTRIBUTION_TAG = 'celo_ece06f6283ef';
const EXPECTED_SUFFIX =
  '0x63656c6f5f656365303666363238336566110080218021802180218021802180218021';
const RPC_URL = process.env.CELO_RPC_URL || 'https://forno.celo.org';

function resolveKeyFromEnvOrFile() {
  if (process.env.CELO_PRIVATE_KEY && process.env.CELO_PRIVATE_KEY.trim()) {
    const k = process.env.CELO_PRIVATE_KEY.trim();
    return k.startsWith('0x') ? k : `0x${k}`;
  }
  const candidates = [
    process.env.CELO_KEY_FILE,
    path.join(os.homedir(), 'workspace/celo-wallet/.wallet-key'),
  ].filter(Boolean);

  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) {
      const k = fs.readFileSync(filePath, 'utf8').trim();
      if (k) {
        return k.startsWith('0x') ? k : `0x${k}`;
      }
    }
  }
  return null;
}

async function main() {
  const suffix = toDataSuffix(ATTRIBUTION_TAG);
  if (suffix.toLowerCase() !== EXPECTED_SUFFIX.toLowerCase()) {
    throw new Error(`Unexpected attribution suffix: ${suffix}`);
  }

  const memo = `corridor-quote:USD-GBP:1000:USDC:agent-${AGENT_ID}`;
  const memoHex = stringToHex(memo);
  const attributedCalldata = `${memoHex}${suffix.slice(2)}`;

  const publicClient = createPublicClient({
    chain: celo,
    transport: http(RPC_URL),
  });

  const [chainId, gasPrice, estimatedGas] = await Promise.all([
    publicClient.getChainId(),
    publicClient.getGasPrice(),
    publicClient.estimateGas({
      account: AGENT_WALLET,
      to: AGENT_WALLET,
      value: 0n,
      data: attributedCalldata,
    }),
  ]);

  const enabled = process.env.ENABLE_ONCHAIN_DEMO === 'true';

  console.log('=== Celo Stablecoin Corridor Agent — Attributed TX Demo ===');
  console.log(`Chain ID:          ${chainId} (Celo Mainnet)`);
  console.log(`Agent Wallet:      ${AGENT_WALLET}`);
  console.log(`Attribution Tag:   ${ATTRIBUTION_TAG}`);
  console.log(`Data Suffix:       ${suffix}`);
  console.log(`Payload Memo:      ${memo}`);
  console.log(`Calldata Bytes:    ${(attributedCalldata.length - 2) / 2}`);
  console.log(`Estimated Gas:     ${estimatedGas.toString()} units`);
  console.log(`Current Gas Price: ${(Number(gasPrice) / 1e9).toFixed(2)} gwei`);

  if (!enabled) {
    console.log('Mode:              DRY-RUN ONLY (ENABLE_ONCHAIN_DEMO != "true")');
    console.log('Status:            No private key read; no transaction broadcast.');
    return;
  }

  const privateKey = resolveKeyFromEnvOrFile();
  if (!privateKey) {
    console.error(
      'ERROR: ENABLE_ONCHAIN_DEMO=true was set, but no CELO_PRIVATE_KEY or readable CELO_KEY_FILE was found.',
    );
    process.exit(1);
  }

  const account = privateKeyToAccount(privateKey);
  if (account.address.toLowerCase() !== AGENT_WALLET.toLowerCase()) {
    throw new Error(`Loaded key address ${account.address} does not match expected agent wallet.`);
  }

  const walletClient = createWalletClient({
    account,
    chain: celo,
    transport: http(RPC_URL),
  });

  const txHash = await walletClient.sendTransaction({
    to: AGENT_WALLET,
    value: 0n,
    data: attributedCalldata,
  });

  console.log(`Broadcasted TX:    ${txHash}`);
  console.log(`Celoscan:          https://celoscan.io/tx/${txHash}`);
  const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
  console.log(`Confirmed Block:   ${receipt.blockNumber.toString()} (status: ${receipt.status})`);
}

main().catch((err) => {
  console.error('Demo TX error:', err?.message || err);
  process.exit(1);
});
