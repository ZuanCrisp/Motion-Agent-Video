#!/usr/bin/env node
/*
 * Render one still per style into a single grid image.
 *   node scripts/gallery.mjs <spec.json> [--t 2.5] [--out style-gallery.png] [--cols 8] [--width 270]
 */
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENGINE = path.resolve(HERE, '../engine');

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const specPath = argv.find((a) => a.endsWith('.json'));
if (!specPath) { console.error('Usage: node scripts/gallery.mjs <spec.json> [--t 2.5] [--out gallery.png]'); process.exit(1); }

const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const styles = JSON.parse(fs.readFileSync(path.join(ENGINE, 'styles.json'), 'utf8'));
const t = Number(opt('t', 2.5));
const cols = Number(opt('cols', 8));
const width = Number(opt('width', 270));
const out = path.resolve(opt('out', path.join(path.dirname(specPath), 'style-gallery.png')));
const [W, H] = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080], '4:5': [1080, 1350] }[spec.format || '9:16'];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mav-gallery-'));
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ids = Object.keys(styles);
await Promise.all(ids.map(async (id, i) => {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.addInitScript(([s, st, sid]) => { window.__SPEC = s; window.__STYLES = st; window.__STYLE_ID = sid; }, [spec, styles, id]);
  await page.goto(pathToFileURL(path.join(ENGINE, 'player.html')).href);
  await page.waitForFunction(() => window.__ready || window.__error, null, { timeout: 60000 });
  await page.evaluate((tt) => window.__seek(tt), t);
  await page.screenshot({ path: path.join(tmp, `s${String(i).padStart(2, '0')}.png`) });
  await page.close();
  console.log('  ', id);
}));
await browser.close();

const rows = Math.ceil(ids.length / cols);
const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(tmp, 's%02d.png'),
  '-vf', `scale=${width}:-1,tile=${cols}x${rows}:padding=6:color=white`, '-frames:v', '1', out]);
fs.rmSync(tmp, { recursive: true, force: true });
if (r.status !== 0) { console.error(String(r.stderr)); process.exit(1); }
console.log('Gallery:', out, `(order: ${ids.join(', ')})`);
