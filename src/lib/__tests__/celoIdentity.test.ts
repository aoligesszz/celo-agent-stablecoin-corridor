import { describe, expect, it } from 'vitest';
import { decodeAbiStringSafe, decodeRegisterTxMetadata } from '../celoIdentity';

function toBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function toHexUtf8(str: string): { hex: string; byteLength: number } {
  const bytes = new TextEncoder().encode(str);
  return {
    hex: Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(''),
    byteLength: bytes.length,
  };
}

describe('celoIdentity ABI helpers', () => {
  it('decodes valid base64 JSON data URI from ABI string response', () => {
    const payload =
      'data:application/json;base64,' +
      toBase64Utf8(JSON.stringify({ name: 'Stablecoin Corridor Agent', active: true }));
    const { hex, byteLength } = toHexUtf8(payload);
    const pad = (32 - (byteLength % 32)) % 32;
    const encoded =
      '0x' +
      (32).toString(16).padStart(64, '0') +
      byteLength.toString(16).padStart(64, '0') +
      hex +
      '00'.repeat(pad);

    const parsed = decodeAbiStringSafe(encoded);
    expect(parsed.status).toBe('valid_json_uri');
    expect(parsed.parsedJson?.name).toBe('Stablecoin Corridor Agent');
    expect(parsed.parsedJson?.active).toBe(true);
  });

  it('handles the observed 96-byte raw tokenURI(10220) framing artifact cleanly without garbled text', () => {
    // Exact response observed from forno.celo.org eth_call tokenURI(10220)
    const observedHex =
      '0x' +
      '0000000000000000000000000000000000000000000000000000000000000020' +
      '0000000000000000000000000000000000000000000000000000000000000020' +
      '0000000000000000000000000000000000000000000000000000000000000311';

    const parsed = decodeAbiStringSafe(observedHex);
    expect(parsed.status).toBe('raw_bytes_present');
    expect(parsed.decodedText).toBeNull();
    expect(parsed.rawHexPreview).toContain('0311');
  });

  it('decodes EIP-8004 metadata from register(string) calldata with trailing attribution suffix', () => {
    const jsonUri =
      'data:application/json;base64,' +
      toBase64Utf8(JSON.stringify({ name: 'Stablecoin Corridor Agent', x402Support: false }));
    const { hex, byteLength } = toHexUtf8(jsonUri);
    const pad = (32 - (byteLength % 32)) % 32;
    const suffix = '63656c6f5f656365303666363238336566110080218021802180218021802180218021';
    const inputHex =
      '0xf2c298be' +
      (32).toString(16).padStart(64, '0') +
      byteLength.toString(16).padStart(64, '0') +
      hex +
      '00'.repeat(pad) +
      suffix;

    const decoded = decodeRegisterTxMetadata(inputHex);
    expect(decoded?.name).toBe('Stablecoin Corridor Agent');
    expect(decoded?.x402Support).toBe(false);
  });
});
