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
const engine = ['engine/vendor/three.iife.js', 'engine/motion-engine.js', 'engine/character.js', 'engine/three-scene.js', 'engine/scenery.js']
  .map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/<\/script/gi, '<\\/script'))
  .join('\n;\n');
const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
// Template library, inlined so the picker works offline.
const lib = JSON.parse(fs.readFileSync(path.join(ROOT, 'templates/index.json'), 'utf8')).templates
  .map((t) => ({ id: t.id, name: t.name, category: t.category, format: t.format, seconds: t.seconds, style: t.style, summary: t.summary, spec: JSON.parse(fs.readFileSync(path.join(ROOT, t.path), 'utf8')) }));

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
  details { border: 1px solid #26262e; border-radius: 10px; padding: 10px 12px; background: #131318; }
  summary { cursor: pointer; font-weight: 600; }
  details[open] summary { margin-bottom: 10px; }
  select, input[type=text] { width: 100%; }
  input[type=text] { background: #16161c; color: #dcdce4; border: 1px solid #2c2c36; border-radius: 8px; padding: 7px 10px; font: inherit; }
  .row { margin-bottom: 10px; }
  #tplInfo { margin-top: 6px; }
  #prompt { height: 150px; }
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
  <details open>
    <summary>Templates (${lib.length})</summary>
    <select id="tpl" aria-label="Template"></select>
    <div id="tplInfo" class="hint"></div>
  </details>
  <div><label>Format</label><div class="chips" id="formats"></div></div>
  <div><label>Visual style</label><div class="chips" id="chips"></div></div>
  <details>
    <summary>Prompt builder</summary>
    <div class="row"><label for="pTopic">1. What is it about?</label><input type="text" id="pTopic" placeholder="why ice floats"></div>
    <div class="row"><label>2. Who is it for?</label><div class="chips" data-q="aud"></div></div>
    <div class="row"><label>3. Format</label><div class="chips" data-q="fmt"></div></div>
    <div class="row"><label>4. Length</label><div class="chips" data-q="len"></div></div>
    <div class="row"><label for="pStyle">5. Visual style</label><select id="pStyle"></select></div>
    <div class="row"><label for="pDetail">Details: objects, camera, mood</label><input type="text" id="pDetail" placeholder="an iceberg and fish; calm camera; curious mood"></div>
    <div class="row"><label for="pBrand">Brand: colors, logo, @handle</label><input type="text" id="pBrand" placeholder="@myhandle"></div>
    <div class="row"><label>Sound</label><div class="chips" data-q="snd"></div></div>
    <label for="prompt">Ready prompt: paste it into any chat agent that has the motionagentvideo skill or prompt</label>
    <textarea id="prompt" readonly></textarea>
    <div class="bar" style="margin-top:8px"><button id="copyPrompt">Copy prompt</button></div>
  </details>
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
const LIB = ${json(lib)};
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
    fit(); show(); chips(); formats();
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
// ---- template picker
(function () {
  const sel = $('tpl');
  const o0 = document.createElement('option'); o0.value = ''; o0.textContent = 'Pick a template…'; sel.appendChild(o0);
  let group = null, cat = '';
  for (const t of LIB) {
    if (t.category !== cat) { cat = t.category; group = document.createElement('optgroup'); group.label = cat; sel.appendChild(group); }
    const o = document.createElement('option'); o.value = t.id; o.textContent = t.name + '  ·  ' + t.format + ' · ' + t.seconds + ' s'; group.appendChild(o);
  }
  sel.onchange = () => {
    const t = LIB.find((x) => x.id === sel.value);
    if (!t) return;
    spec = JSON.parse(JSON.stringify(t.spec)); styleId = null; t0reset();
    $('json').value = JSON.stringify(spec, null, 2);
    $('tplInfo').textContent = t.summary + ' (id: ' + t.id + ')';
    mount();
  };
})();
function t0reset() { t = 1.5; playing = false; $('play').textContent = '▶ Play'; }
// ---- format switch for the current spec
function formats() {
  $('formats').innerHTML = '';
  for (const f of ['9:16', '16:9', '1:1', '4:5']) {
    const b = document.createElement('button');
    b.textContent = f;
    if ((spec.format || '9:16') === f) b.className = 'on';
    b.onclick = () => { spec.format = f; $('json').value = JSON.stringify(spec, null, 2); mount(); };
    $('formats').appendChild(b);
  }
}
// ---- prompt builder
const Q = {
  aud: ['everyone', 'students', 'kids', 'customers', 'a niche audience'],
  fmt: ['9:16 vertical', '16:9 horizontal', '1:1 square', '4:5 feed'],
  len: ['15-second', '30-second', '60-second', '2 to 3 minute'],
  snd: ['silent + sound effects', 'my music file', 'my own voiceover per scene', 'no sound at all'],
};
const pick = { aud: 0, fmt: 0, len: 1, snd: 0 };
document.querySelectorAll('[data-q]').forEach((box) => {
  const q = box.dataset.q;
  Q[q].forEach((v, i) => {
    const b = document.createElement('button'); b.textContent = v;
    b.onclick = () => { pick[q] = i; [...box.children].forEach((c, j) => c.className = j === i ? 'on' : ''); buildPrompt(); };
    if (i === pick[q]) b.className = 'on';
    box.appendChild(b);
  });
});
for (const [id, st] of Object.entries(STYLES)) {
  const o = document.createElement('option'); o.value = id; o.textContent = st.name + ' (' + id + ')'; $('pStyle').appendChild(o);
}
function buildPrompt() {
  const st = STYLES[$('pStyle').value];
  const topic = $('pTopic').value.trim() || '[topic]';
  const lines = [
    'Make a ' + Q.len[pick.len] + ' ' + Q.fmt[pick.fmt].split(' ')[0] + ' video about ' + topic + ' for ' + Q.aud[pick.aud] + '.',
    'Style: ' + $('pStyle').value + (st ? ' (' + st.name + ', good for ' + st.bestFor + ')' : '') + '.',
  ];
  if ($('pDetail').value.trim()) lines.push('Details: ' + $('pDetail').value.trim() + '.');
  if ($('pBrand').value.trim()) lines.push('Brand: ' + $('pBrand').value.trim() + '.');
  lines.push('Sound: ' + Q.snd[pick.snd] + '.');
  lines.push('First show me three concepts, then the script per scene, then build it.');
  $('prompt').value = lines.join('\\n');
}
['pTopic', 'pDetail', 'pBrand', 'pStyle'].forEach((id) => $(id).addEventListener('input', buildPrompt));
$('copyPrompt').onclick = () => navigator.clipboard && navigator.clipboard.writeText($('prompt').value);
buildPrompt();
window.addEventListener('resize', fit);
mount().then(() => requestAnimationFrame((n) => { last = n; loop(n); }));
</script>
</body>
</html>
`;
fs.writeFileSync(out, html);
console.log('Preview:', out);
