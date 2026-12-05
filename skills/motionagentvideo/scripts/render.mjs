#!/usr/bin/env node
/*
 * motionagentvideo renderer: spec.json -> MP4
 *
 *   node scripts/render.mjs <spec.json> [--style <id>] [--out video.mp4]
 *        [--fps 30] [--workers 4] [--fit-audio] [--still <seconds,...>] [--sheet [fraction]] [--quality 92]
 *
 * Needs Node 18+, playwright (with Chromium) and ffmpeg/ffprobe on PATH.
 *
 * Audio:
 *   - spec.audio = { src, volume }            background music, looped and faded out
 *   - scene.voFile                            narration for the scene (starts at scene.voDelay, default 0.15 s)
 *   - dialog line.voFile                      one audio file per spoken line
 *   - sound effects                           pop, whoosh, stamp, ding, tick, swoosh, boom; placed
 *                                             automatically (spec.sfx: false to turn off) or via scene.sfx
 * Every voFile also drives lip-sync: its loudness envelope is measured per frame
 * and handed to the characters who speak it.
 */
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// CommonJS require, so a globally installed playwright (NODE_PATH) also resolves.
const { chromium } = createRequire(import.meta.url)('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENGINE = path.resolve(HERE, '../engine');
const SIZES = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080], '4:5': [1080, 1350] };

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
  if (!Number.isFinite(d)) throw new Error(`Cannot read audio duration: ${file}`);
  return d;
}

// Loudness envelope (0..1) sampled at `fps`, for lip-sync.
function loudnessEnvelope(file, fps) {
  const rate = 8000;
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(rate), '-f', 's16le', '-'], { maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error(`Cannot decode audio: ${file}`);
  const pcm = new Int16Array(r.stdout.buffer, r.stdout.byteOffset, Math.floor(r.stdout.length / 2));
  const win = Math.round(rate / fps);
  const rms = [];
  for (let i = 0; i < pcm.length; i += win) {
    let sum = 0;
    const end = Math.min(pcm.length, i + win);
    for (let j = i; j < end; j++) sum += pcm[j] * pcm[j];
    rms.push(Math.sqrt(sum / Math.max(1, end - i)));
  }
  const sorted = [...rms].sort((a, b) => a - b);
  const ref = sorted[Math.floor(sorted.length * 0.95)] || 1;
  // fast attack, slower release, so mouths snap open and ease shut
  let v = 0;
  return rms.map((x) => {
    const target = Math.min(1, x / ref);
    v = target > v ? target : v * 0.6 + target * 0.4;
    return Math.round(v * 100) / 100;
  });
}

// Relative asset paths (src, logo, voFile) become file:// URLs the page can load.
function absolutize(node, baseDir) {
  if (Array.isArray(node)) return node.forEach((n) => absolutize(n, baseDir));
  if (!node || typeof node !== 'object') return;
  for (const [k, v] of Object.entries(node)) {
    const isFile = ['src', 'logo', 'voFile'].includes(k) || (k === 'sound' && /\.(wav|mp3|m4a|ogg|aac)$/i.test(v));
    if (typeof v === 'string' && isFile && !/^(https?:|data:|file:)/.test(v)) {
      node[k] = pathToFileURL(path.resolve(baseDir, v)).href;
    } else absolutize(v, baseDir);
  }
}

const fileFromUrl = (u) => (u.startsWith('file:') ? fileURLToPath(u) : u);

// Resolve audio-driven timing and envelopes before the page sees the spec.
function prepareAudio(spec, fps, fit) {
  for (const s of spec.scenes || []) {
    if (s.voFile) {
      const f = fileFromUrl(s.voFile);
      s._voDur = probeDuration(f);
      s._env = loudnessEnvelope(f, fps);
      s._envFps = fps;
      if (fit || s.duration == null) s.duration = Math.max(s.minDuration || 0, s._voDur + (s.voDelay ?? 0.15) + (s.pad ?? 0.35));
    }
    if (s.type === 'dialog' && (s.lines || []).some((l) => l.voFile)) {
      let t = s.startAt ?? 0.5;
      for (const ln of s.lines) {
        if (ln.voFile) {
          const f = fileFromUrl(ln.voFile);
          const d = probeDuration(f);
          ln._env = loudnessEnvelope(f, fps);
          ln._envFps = fps;
          if (fit || ln.dur == null) ln.dur = d + 0.3;
        }
        const words = String(ln.text || '').split(/\s+/).filter(Boolean).length;
        ln.at = ln.at ?? t;
        ln.dur = ln.dur ?? Math.max(1.4, words / 2.5 + 0.5);
        t = ln.at + ln.dur + (s.gap ?? 0.25);
      }
      const last = s.lines[s.lines.length - 1];
      if (fit || s.duration == null) s.duration = last.at + last.dur + 0.8;
    }
  }
}

// ---------------------------------------------------------------- sound effects
const SFX = {
  pop: ['-f', 'lavfi', '-i', "aevalsrc='0.8*sin(2*PI*(420+1400*t)*t)*exp(-28*t)':s=44100:d=0.18"],
  whoosh: ['-f', 'lavfi', '-i', 'anoisesrc=d=0.55:c=pink:a=0.6:r=44100', '-af', 'bandpass=f=1100:w=900,afade=t=in:d=0.3:curve=qsin,afade=t=out:st=0.3:d=0.25,volume=1.6'],
  stamp: ['-f', 'lavfi', '-i', "aevalsrc='(0.9*sin(2*PI*70*t)+0.6*sin(2*PI*140*t))*exp(-16*t)':s=44100:d=0.35", '-af', 'lowpass=f=900,volume=1.4'],
  ding: ['-f', 'lavfi', '-i', "aevalsrc='(0.6*sin(2*PI*1318*t)+0.3*sin(2*PI*2637*t)+0.15*sin(2*PI*3951*t))*exp(-3.5*t)':s=44100:d=1.3"],
  tick: ['-f', 'lavfi', '-i', "aevalsrc='0.7*sin(2*PI*2200*t)*exp(-90*t)':s=44100:d=0.05"],
  swoosh: ['-f', 'lavfi', '-i', 'anoisesrc=d=0.35:c=white:a=0.4:r=44100', '-af', 'highpass=f=2500,afade=t=in:d=0.15,afade=t=out:st=0.15:d=0.2'],
  boom: ['-f', 'lavfi', '-i', "aevalsrc='(sin(2*PI*45*t)+0.5*sin(2*PI*30*t))*exp(-4*t)':s=44100:d=1.2", '-af', 'lowpass=f=300,volume=1.8'],
};
const sfxCache = {};
function sfxFile(name, dir) {
  if (!SFX[name]) return null;
  if (sfxCache[name]) return sfxCache[name];
  const f = path.join(dir, `sfx-${name}.wav`);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...SFX[name], f]);
  if (r.status !== 0) return null;
  return (sfxCache[name] = f);
}

// Where sounds go: scene transitions, stamps, reveals, pops, and any scene.sfx entries
// ([{ "at": 1.2, "sound": "ding" | "path/to/file.wav", "volume": 1 }]).
function sfxEvents(spec, timing) {
  if (spec.sfx === false) return [];
  const ev = [];
  const add = (t, sound, volume) => ev.push(/\.(wav|mp3|m4a|ogg|aac)$/i.test(sound) ? { t, file: fileFromUrl(sound), volume } : { t, sound, volume });
  (spec.scenes || []).forEach((s, i) => {
    const t0 = timing[i]?.start ?? 0;
    const d = s.duration ?? 4;
    if (s.sfx === false) return;
    if (i > 0 && (s.transition || '') !== 'cut') add(t0 - 0.12, 'whoosh', 0.7);
    if (s.type === 'hook' || s.type === 'title') add(t0 + 0.25, 'pop', 0.8);
    if (s.type === 'mythFact') add(t0 + (s.revealAt ?? d * 0.45) + 0.35, 'stamp');
    if (s.type === 'quiz') add(t0 + (s.revealAt ?? d * 0.62), 'ding');
    if (s.type === 'bigNumber' || s.type === 'stat') add(t0 + 0.25 + (s.countDur ?? Math.min(1.8, d * 0.5)), 'ding', 0.8);
    if (s.type === 'flipCounter') add(t0 + 0.3 + (s.rollDur ?? 1.8), 'stamp', 0.8);
    if (s.type === 'ranking') add(t0 + 0.2, 'boom', 0.6);
    (s.props || []).forEach((pr, j) => {
      const at = t0 + (pr.at ?? 0.2 + j * 0.15);
      if (pr.stamp != null) add(at + 0.25, 'stamp');
      else if (pr.thought != null) add(at + 0.3, 'pop', 0.7);
      else if (pr.enter === 'slam') add(at + 0.15, 'stamp', 0.8);
      else if (pr.enter === 'pop' || pr.icon || pr.emoji) add(at + 0.1, 'pop', 0.45);
    });
    (Array.isArray(s.sfx) ? s.sfx : []).forEach((x) => add(t0 + (x.at ?? 0), x.sound || 'pop', x.volume));
  });
  // keep it tidy: at most one sound per 0.12 s
  ev.sort((a, b) => a.t - b.t);
  return ev.filter((e, k) => k === 0 || e.t - ev[k - 1].t > 0.12).map((e) => ({ ...e, t: Math.max(0, e.t) }));
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const specPath = args._[0];
  if (!specPath) {
    console.error('Usage: node scripts/render.mjs <spec.json> [--style id] [--out video.mp4] [--fit-audio] [--still seconds]');
    process.exit(1);
  }
  const specDir = path.dirname(path.resolve(specPath));
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  const styles = JSON.parse(fs.readFileSync(path.join(ENGINE, 'styles.json'), 'utf8'));
  absolutize(spec, specDir);

  const fps = Number(args.fps || spec.fps || 30);
  prepareAudio(spec, fps, !!args['fit-audio']);

  const styleId = typeof args.style === 'string' ? args.style : undefined;
  const label = styleId || (typeof spec.style === 'string' ? spec.style : spec.style?.base) || 'pop-cartoon';
  const out = path.resolve(args.out || path.join(specDir, `${path.basename(specPath, '.json')}-${label}.mp4`));
  const quality = Number(args.quality || 92);
  const [W, H] = SIZES[spec.format || '9:16'] || SIZES['9:16'];

  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const newPage = async () => {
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
    for (const t of String(args.still).split(',').map(Number)) {
      await page.evaluate((tt) => window.__seek(tt), t);
      const file = out.replace(/\.mp4$/, '') + `-t${t}.png`;
      await page.screenshot({ path: file });
      console.log('still:', file);
    }
    await browser.close();
    return;
  }

  if (args.sheet !== undefined) {
    // Contact sheet: one frame per scene (at `--sheet <fraction>` of each scene, default 0.72), tiled into one PNG.
    const page = await newPage();
    const timing = await page.evaluate(() => window.__scenes);
    const frac = Number(args.sheet) > 0 && Number(args.sheet) < 1 ? Number(args.sheet) : 0.72;
    const tmpS = fs.mkdtempSync(path.join(os.tmpdir(), 'mav-sheet-'));
    const files = [];
    for (let i = 0; i < timing.length; i++) {
      const t = timing[i].start + (timing[i].end - timing[i].start) * frac;
      await page.evaluate((tt) => window.__seek(tt), t);
      const f = path.join(tmpS, `s${String(i).padStart(2, '0')}.png`);
      await page.screenshot({ path: f });
      files.push(f);
    }
    await browser.close();
    const cols = Math.min(files.length, W < H ? 6 : 3);
    const rows = Math.ceil(files.length / cols);
    const tw = W < H ? 360 : 640, th = Math.round((tw * H) / W);
    const file = out.replace(/\.mp4$/, '') + '-sheet.png';
    const inputs = files.flatMap((f) => ['-i', f]);
    const scaled = files.map((_, i) => `[${i}:v]scale=${tw}:${th}[v${i}]`).join(';');
    const layout = files.map((_, i) => `${(i % cols) * tw}_${Math.floor(i / cols) * th}`).join('|');
    const filter = files.length > 1
      ? `${scaled};${files.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${files.length}:layout=${layout}:fill=black[o]`
      : `[0:v]scale=${tw}:${th}[o]`;
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filter, '-map', '[o]', '-frames:v', '1', file]);
    if (r.status !== 0) throw new Error('ffmpeg sheet failed: ' + r.stderr);
    fs.rmSync(tmpS, { recursive: true, force: true });
    console.log(`sheet: ${file} (${files.length} scenes, ${cols}x${rows})`);
    return;
  }

  const probe = await newPage();
  const duration = await probe.evaluate(() => window.__duration);
  const timing = await probe.evaluate(() => window.__scenes);
  const total = Math.ceil(duration * fps);
  const workers = Math.max(1, Math.min(Number(args.workers || Math.min(4, os.cpus().length)), total));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mav-frames-'));
  console.log(`Rendering ${total} frames (${duration.toFixed(2)} s @ ${fps} fps), style "${label}", ${workers} workers`);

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
  console.log(`  frames done in ${((Date.now() - t0) / 1000).toFixed(1)} s`);

  // Mix narration, dialog lines and music, using the engine's own scene start times.
  const ff = ['-y', '-framerate', String(fps), '-i', path.join(tmp, 'f%06d.jpg')];
  const filters = [];
  const mixIn = [];
  let idx = 1;
  const addVoice = (file, atSec, vol) => {
    ff.push('-i', fileFromUrl(file));
    const ms = Math.max(0, Math.round(atSec * 1000));
    filters.push(`[${idx}:a]adelay=${ms}|${ms},volume=${vol ?? 1}[v${idx}]`);
    mixIn.push(`[v${idx}]`);
    idx++;
  };
  spec.scenes.forEach((s, i) => {
    const start = timing[i]?.start ?? 0;
    if (s.voFile) addVoice(s.voFile, start + (s.voDelay ?? 0.15), s.voVolume);
    if (s.type === 'dialog') for (const ln of s.lines || []) if (ln.voFile) addVoice(ln.voFile, start + ln.at, ln.volume);
  });
  // Built-in sound effects, synthesized with ffmpeg (no sound files shipped). spec.sfx: false turns them off.
  for (const ev of sfxEvents(spec, timing)) {
    const file = ev.file || sfxFile(ev.sound, tmp);
    if (!file) continue;
    addVoice(file, ev.t, (ev.volume ?? 1) * (spec.sfxVolume ?? 0.55));
  }
  if (spec.audio?.src) {
    ff.push('-stream_loop', '-1', '-i', fileFromUrl(spec.audio.src));
    const vol = spec.audio.volume ?? (mixIn.length ? 0.18 : 0.8);
    filters.push(`[${idx}:a]volume=${vol},afade=t=out:st=${Math.max(0, duration - 1.2)}:d=1.2[m]`);
    mixIn.push('[m]');
    idx++;
  }
  if (mixIn.length) {
    filters.push(`${mixIn.join('')}amix=inputs=${mixIn.length}:normalize=0,apad,atrim=0:${duration}[aout]`);
    ff.push('-filter_complex', filters.join(';'), '-map', '0:v', '-map', '[aout]', '-c:a', 'aac', '-b:a', '192k');
  }
  ff.push('-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-movflags', '+faststart', '-t', String(duration), out);
  const r = spawnSync('ffmpeg', ff, { stdio: ['ignore', 'ignore', 'pipe'], encoding: 'utf8' });
  fs.rmSync(tmp, { recursive: true, force: true });
  if (r.status !== 0) { console.error(r.stderr.slice(-2000)); process.exit(1); }
  console.log('Done:', out);
}

main().catch((e) => { console.error(e); process.exit(1); });
