#!/usr/bin/env node
/**
 * Local preview server for `dist/` that also serves `/api/market`
 * by fetching live open.er-api.com and api.coingecko.com quotes.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const PORT = Number(process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
};

let cache = { data: null, expires: 0 };

async function getLiveMarketJson() {
  if (cache.data && Date.now() < cache.expires) return cache.data;

  const payload = {};
  try {
    const fxRes = await fetch('https://open.er-api.com/v6/latest/USD');
    const fx = await fxRes.json();
    if (fx?.result === 'success' && fx.rates) {
      payload.fxRates = {
        USD: 1,
        GBP: fx.rates.GBP,
        EUR: fx.rates.EUR,
        PHP: fx.rates.PHP,
        KES: fx.rates.KES,
        BRL: fx.rates.BRL,
        NGN: fx.rates.NGN,
        MXN: fx.rates.MXN,
      };
      payload.fxSource = 'open.er-api.com (Live Keyless FX)';
      payload.fxUpdatedAt = fx.time_last_update_utc;
    }
  } catch {
    // ignore
  }

  try {
    const cgRes = await fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=celo-dollar,usd-coin,tether,celo&vs_currencies=usd',
    );
    if (cgRes.ok) {
      const cg = await cgRes.json();
      if (cg['usd-coin']?.usd && cg['tether']?.usd) {
        payload.stablecoinUsd = {
          USDC: cg['usd-coin'].usd,
          cUSD: cg['celo-dollar']?.usd ?? 1.0,
          USDT: cg['tether'].usd,
        };
        payload.celoUsd = cg['celo']?.usd ?? 0.05;
        payload.cryptoSource = 'api.coingecko.com (Live Free API)';
      }
    }
  } catch {
    // ignore
  }

  cache = { data: payload, expires: Date.now() + 60_000 };
  return payload;
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/api/market') {
    const data = await getLiveMarketJson();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
    return;
  }

  let filePath = path.join(DIST_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Preview server listening at http://127.0.0.1:${PORT}`);
});
