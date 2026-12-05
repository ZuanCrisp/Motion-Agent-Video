#!/usr/bin/env node
/*
 * motionagentvideo renderer: spec.json -> MP4
 *
 *   node scripts/render.mjs <spec.json> [--style <id>] [--out video.mp4]
 *        [--fps 30] [--workers 4] [--fit-audio] [--still <seconds>] [--quality 92]
 *
 * Needs: Node 18+, playwright (with Chromium) and ffmpeg/ffprobe on PATH.
 */
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// CommonJS require so a globally installed playwright (NODE_PATH) also works.
const { chromium } = createRequire(import.meta.url)('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENGINE = path.resolve(HERE, '../engine');

function parseArgs(argv) {
  const a = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k.startsWith('--')) {
      const key = k.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) a[key] = true;
      else { a[key] = next; i++; }
    } else a._.push(k);
  }
  return a;
}

function probeDuration(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' });
  const d = parseFloat(r.stdout);
  if (!Number.isFinite(d)) throw new Error(`Tidak bisa membaca durasi audio: ${file}`);
  return d;
}

// Make relative asset paths (src, logo, voFile, audio.src) absolute so the page can load them.
function absolutize(node, baseDir) {
  if (Array.isArray(node)) return node.forEach((n) => absolutize(n, baseDir));
  if (!node || typeof node !== 'object') return;
  for (const [k, v] of Object.entries(node)) {
    if (typeof v === 'string' && ['src', 'logo', 'voFile'].includes(k) && !/^(https?:|data:|file:)/.test(v)) {
      node[k] = pathToFileURL(path.resolve(baseDir, v)).href;
    } else absolutize(v, baseDir);
  }
}

const fileFromUrl = (u) => (u.startsWith('file:') ? fileURLToPath(u) : u);

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const specPath = args._[0];
  if (!specPath) {
    console.error('Pakai: node scripts/render.mjs <spec.json> [--style id] [--out video.mp4] [--fit-audio] [--still detik]');
    process.exit(1);
  }
  const specDir = path.dirname(path.resolve(specPath));
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  const styles = JSON.parse(fs.readFileSync(path.join(ENGINE, 'styles.json'), 'utf8'));
  absolutize(spec, specDir);

  if (args['fit-audio']) {
    for (const s of spec.scenes) {
      if (s.voFile) s.duration = Math.max(s.minDuration || 0, probeDuration(fileFromUrl(s.voFile)) + (s.pad ?? 0.45));
    }
  }

  const styleId = typeof args.style === 'string' ? args.style : undefined;
  const fps = Number(args.fps || spec.fps || 30);
  const label = styleId || (typeof spec.style === 'string' ? spec.style : spec.style?.base) || 'pop-kartun';
  const out = path.resolve(args.out || path.join(specDir, `${path.basename(specPath, '.json')}-${label}.mp4`));
  const quality = Number(args.quality || 92);

  const browser = await chromium.launch();
  const newPage = async () => {
    const [W, H] = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080], '4:5': [1080, 1350] }[spec.format || '9:16'];
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    await page.addInitScript(([s, st, id]) => { window.__SPEC = s; window.__STYLES = st; window.__STYLE_ID = id; }, [spec, styles, styleId]);
    page.on('pageerror', (e) => console.error('[page]', e.message));
    await page.goto(pathToFileURL(path.join(ENGINE, 'player.html')).href);
    await page.waitForFunction(() => window.__ready || window.__error, null, { timeout: 60000 });
    const err = await page.evaluate(() => window.__error);
    if (err) throw new Error(err);
    return page;
  };

  if (args.still !== undefined) {
    const page = await newPage();
    const times = String(args.still).split(',').map(Number);
    for (const t of times) {
      await page.evaluate((tt) => window.__seek(tt), t);
      const file = out.replace(/\.mp4$/, '') + `-t${t}.png`;
      await page.screenshot({ path: file });
      console.log('still:', file);
    }
    await browser.close();
    return;
  }

  const probe = await newPage();
  const duration = await probe.evaluate(() => window.__duration);
  const total = Math.ceil(duration * fps);
  const workers = Math.max(1, Math.min(Number(args.workers || Math.min(4, os.cpus().length)), total));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mav-frames-'));
  console.log(`Render ${total} frame (${duration.toFixed(2)} detik @${fps}fps), gaya "${label}", ${workers} worker`);

  const pages = [probe, ...(await Promise.all([...Array(workers - 1)].map(newPage)))];
  let done = 0;
  const t0 = Date.now();
  await Promise.all(pages.map(async (page, w) => {
    for (let f = w; f < total; f += workers) {
      await page.evaluate((tt) => window.__seek(tt), f / fps);
      await page.screenshot({ path: path.join(tmp, `f${String(f).padStart(6, '0')}.jpg`), type: 'jpeg', quality });
      done++;
      if (done % 60 === 0) process.stdout.write(`  ${done}/${total}\r`);
    }
  }));
  await browser.close();
  console.log(`  frame selesai dalam ${((Date.now() - t0) / 1000).toFixed(1)} detik`);

  // Audio: optional music bed (spec.audio) + per-scene voiceover (scene.voFile).
  const ff = ['-y', '-framerate', String(fps), '-i', path.join(tmp, 'f%06d.jpg')];
  const filters = [];
  const mixIn = [];
  let idx = 1;
  let t = 0;
  for (const s of spec.scenes) {
    if (s.voFile) {
      ff.push('-i', fileFromUrl(s.voFile));
      const ms = Math.round((t + (s.voDelay ?? 0.15)) * 1000);
      filters.push(`[${idx}:a]adelay=${ms}|${ms},volume=${s.voVolume ?? 1}[v${idx}]`);
      mixIn.push(`[v${idx}]`);
      idx++;
    }
    t += s.duration ?? 4;
  }
  if (spec.audio?.src) {
    ff.push('-stream_loop', '-1', '-i', fileFromUrl(spec.audio.src));
    const vol = spec.audio.volume ?? (mixIn.length ? 0.18 : 0.8);
    filters.push(`[${idx}:a]volume=${vol},afade=t=out:st=${Math.max(0, duration - 1.2)}:d=1.2[m]`);
    mixIn.push('[m]');
    idx++;
  }
  if (mixIn.length) {
    filters.push(`${mixIn.join('')}amix=inputs=${mixIn.length}:normalize=0,atrim=0:${duration}[aout]`);
    ff.push('-filter_complex', filters.join(';'), '-map', '0:v', '-map', '[aout]', '-c:a', 'aac', '-b:a', '192k');
  }
  ff.push('-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-movflags', '+faststart', '-t', String(duration), out);
  const r = spawnSync('ffmpeg', ff, { stdio: ['ignore', 'ignore', 'pipe'], encoding: 'utf8' });
  fs.rmSync(tmp, { recursive: true, force: true });
  if (r.status !== 0) { console.error(r.stderr.slice(-2000)); process.exit(1); }
  console.log('Selesai:', out);
}

main().catch((e) => { console.error(e); process.exit(1); });
