#!/usr/bin/env node
/*
 * Build a single self-contained preview.html (engine + styles + spec inlined).
 * Open it in any browser: play, scrub, switch style, or paste another spec JSON.
 *   node scripts/build-preview.mjs [spec.json] [--out preview.html]
 * Without a spec, the page opens with the bundled example.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const argv = process.argv.slice(2);
const oi = argv.indexOf('--out');
const out = path.resolve(oi >= 0 ? argv[oi + 1] : 'preview.html');
const specPath = argv.find((a) => a.endsWith('.json')) || path.join(ROOT, 'examples/why-is-the-sky-blue/spec.json');

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.gif': 'image/gif' };
function inlineAssets(node, base) {
  if (Array.isArray(node)) return node.forEach((n) => inlineAssets(n, base));
  if (!node || typeof node !== 'object') return;
  for (const [k, v] of Object.entries(node)) {
    if ((k === 'src' || k === 'logo') && typeof v === 'string' && !/^(https?:|data:)/.test(v)) {
      const f = path.resolve(base, v);
      if (fs.existsSync(f) && MIME[path.extname(f).toLowerCase()]) node[k] = `data:${MIME[path.extname(f).toLowerCase()]};base64,${fs.readFileSync(f).toString('base64')}`;
    } else inlineAssets(v, base);
  }
}

const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
inlineAssets(spec, path.dirname(specPath));
const styles = fs.readFileSync(path.join(ROOT, 'engine/styles.json'), 'utf8');
// Engine plus its modules, inlined in load order (three.js first, so 3D scenes work offline).
const engine = ['engine/vendor/three.iife.js', 'engine/motion-engine.js', 'engine/character.js', 'engine/three-scene.js']
  .map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/<\/script/gi, '<\\/script'))
  .join('\n;\n');
const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>motionagentvideo · preview</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #101014; color: #e9e9ee; font: 14px/1.45 Inter, system-ui, sans-serif; display: grid; grid-template-columns: minmax(0, 1fr) 340px; height: 100vh; }
  main { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 18px; gap: 14px; min-width: 0; }
  #viewport { position: relative; flex: 1; width: 100%; display: flex; align-items: center; justify-content: center; min-height: 0; }
  /* absolute, so the unscaled stage never stretches the viewport before fit() measures it */
  #frame { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); overflow: hidden; border-radius: 14px; box-shadow: 0 20px 60px rgba(0,0,0,.5); }
  #stage { transform-origin: 0 0; }
  .bar { display: flex; align-items: center; gap: 10px; width: min(720px, 100%); }
  button, select { background: #23232b; color: inherit; border: 1px solid #34343f; border-radius: 8px; padding: 7px 12px; font: inherit; cursor: pointer; }
  button:hover, select:hover { border-color: #5a5a6a; }
  input[type=range] { flex: 1; accent-color: #ff5a5f; }
  #time { font-variant-numeric: tabular-nums; min-width: 92px; text-align: right; color: #a6a6b4; }
  aside { border-left: 1px solid #26262e; padding: 18px; overflow: auto; display: flex; flex-direction: column; gap: 14px; }
  h1 { font-size: 15px; margin: 0; letter-spacing: .02em; }
  label { display: block; color: #a6a6b4; font-size: 12px; margin-bottom: 6px; }
  textarea { width: 100%; height: 300px; background: #16161c; color: #dcdce4; border: 1px solid #2c2c36; border-radius: 8px; padding: 10px; font: 12px/1.4 'JetBrains Mono', ui-monospace, monospace; resize: vertical; }
  .hint { color: #8b8b99; font-size: 12px; }
  #err { color: #ff8a8a; font-size: 12px; white-space: pre-wrap; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chips button { padding: 4px 9px; font-size: 12px; }
  .chips button.on { background: #ff5a5f; border-color: #ff5a5f; color: #fff; }
  @media (max-width: 900px) { body { grid-template-columns: 1fr; height: auto; } #viewport { height: 70vh; } }
</style>
</head>
<body>
<main>
  <div id="viewport"><div id="frame"><div id="stage"></div></div></div>
  <div class="bar">
    <button id="play" aria-label="Play or pause">▶ Play</button>
    <input id="scrub" type="range" min="0" max="1000" value="0" aria-label="Timeline">
    <span id="time">0.0 / 0.0 s</span>
  </div>
</main>
<aside>
  <h1>motionagentvideo · preview</h1>
  <div><label>Visual style</label><div class="chips" id="chips"></div></div>
  <div>
    <label for="json">Spec JSON (paste the output from Claude, ChatGPT or Gemini, then press Apply)</label>
    <textarea id="json" spellcheck="false"></textarea>
    <div class="bar" style="margin-top:8px"><button id="apply">Apply</button><button id="copy">Copy JSON</button></div>
    <div id="err"></div>
  </div>
  <p class="hint">This preview is for quick checks. For an MP4, run <code>node scripts/render.mjs spec.json</code>. Lip-sync from audio files only appears in rendered MP4s; here mouths follow the text.</p>
</aside>
<script>${engine}</script>
<script>
const STYLES = ${styles};
let spec = ${json(spec)};
let eng = null, styleId = null, t = 1.5, playing = false, last = 0;
const $ = (id) => document.getElementById(id);
$('json').value = JSON.stringify(spec, null, 2);

function fit() {
  if (!eng) return;
  const vp = $('viewport').getBoundingClientRect();
  const k = Math.min(vp.width / eng.W, vp.height / eng.H);
  $('stage').style.transform = 'scale(' + k + ')';
  $('frame').style.width = eng.W * k + 'px';
  $('frame').style.height = eng.H * k + 'px';
}
const fmt = (v) => v.toFixed(1);
function show() {
  eng.seek(t);
  $('scrub').value = Math.round((t / eng.duration) * 1000);
  $('time').textContent = fmt(t) + ' / ' + fmt(eng.duration) + ' s';
}
async function mount() {
  $('err').textContent = '';
  try {
    eng = await MotionAgent.mount($('stage'), spec, STYLES, { styleId });
    t = Math.min(t, eng.duration);
    fit(); show(); chips();
  } catch (e) { $('err').textContent = String(e.message || e); }
}
function chips() {
  const cur = styleId || (typeof spec.style === 'string' ? spec.style : spec.style && spec.style.base) || 'pop-cartoon';
  $('chips').innerHTML = '';
  for (const [id, s] of Object.entries(STYLES)) {
    const b = document.createElement('button');
    b.textContent = s.name; b.title = s.bestFor;
    if (id === cur) b.className = 'on';
    b.onclick = () => { styleId = id; mount(); };
    $('chips').appendChild(b);
  }
}
function loop(now) {
  if (playing) {
    t += (now - last) / 1000;
    if (t >= eng.duration) { t = eng.duration; playing = false; $('play').textContent = '▶ Play'; }
    show();
  }
  last = now;
  requestAnimationFrame(loop);
}
$('play').onclick = () => {
  if (!eng) return;
  if (t >= eng.duration) t = 0;
  playing = !playing;
  $('play').textContent = playing ? '❚❚ Pause' : '▶ Play';
};
$('scrub').oninput = (e) => { playing = false; $('play').textContent = '▶ Play'; t = (e.target.value / 1000) * eng.duration; show(); };
$('apply').onclick = () => {
  try { spec = JSON.parse($('json').value); styleId = null; t = 1.5; mount(); }
  catch (e) { $('err').textContent = 'Invalid JSON: ' + e.message; }
};
$('copy').onclick = () => navigator.clipboard && navigator.clipboard.writeText($('json').value);
window.addEventListener('resize', fit);
mount().then(() => requestAnimationFrame((n) => { last = n; loop(n); }));
</script>
</body>
</html>
`;
fs.writeFileSync(out, html);
console.log('Preview:', out);
