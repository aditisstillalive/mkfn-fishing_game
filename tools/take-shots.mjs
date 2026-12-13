// Takes the judge's screenshots: serves game/ locally, opens each scene in shots.json in headless
// Chromium at 1280 x 800, waits for the page to say the staged frame is painted
// (window.__shotReady), and saves a JPEG under screenshots/ that fits the 256 KiB cap.
// usage: node tools/take-shots.mjs   (needs playwright; PLAYWRIGHT_DIR may name its node_modules)
import http from 'node:http';
import { readFile, stat, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = resolve(fileURLToPath(new URL('..', import.meta.url)));
const require = createRequire(join(process.env.PLAYWRIGHT_DIR ?? join(process.env.HOME, '.makefun/tools/node_modules'), 'x.js'));
const { chromium } = require('playwright');
const root = join(here, 'game');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const MAX_BYTES = 262144;

const server = http.createServer(async (req, res) => {
  try {
    let file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    if (!file.startsWith(root)) throw new Error('outside');
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}/`;
const shots = JSON.parse(await readFile(join(here, 'shots.json'), 'utf8'));
const browser = await chromium.launch({ executablePath: process.env.MKFN_CHROME || undefined });
await mkdir(join(here, 'screenshots'), { recursive: true });
for (const shot of shots) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', (e) => console.error(`${shot.name}: ${e.message}`));
  await page.goto(base + shot.query);
  await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 120000 });
  let quality = 90;
  let bytes;
  do {
    bytes = await page.screenshot({ type: 'jpeg', quality });
    quality -= 4;
  } while (bytes.length > MAX_BYTES && quality > 40);
  await (await import('node:fs/promises')).writeFile(join(here, 'screenshots', shot.name), bytes);
  console.log(`${shot.name}: ${bytes.length} bytes, quality ${quality + 4}`);
  await page.close();
}
await browser.close();
server.close();
