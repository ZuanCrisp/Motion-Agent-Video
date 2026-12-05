/*
 * motionagentvideo: 2D character module
 *
 * A jointed SVG puppet (hips, knees, shoulders, elbows, head) whose pose is a pure
 * function of time, so it renders frame-exact like the rest of the engine.
 *   - actions: idle, walk, run, jump, wave, point, talk, think, cheer, shrug, nod, sit
 *   - moods:   happy, neutral, sad, surprised, angry, thinking, excited
 *   - lip-sync from text (letter-to-viseme timing) or from an audio loudness envelope
 *   - speech bubbles and a two-or-more character `dialog` scene
 */
(function () {
  'use strict';
  const MA = window.MotionAgent;
  if (!MA) throw new Error('character.js must load after motion-engine.js');

  const SVGNS = 'http://www.w3.org/2000/svg';

  // ---------------------------------------------------------------- looks
  const PRESETS = {
    kai: { skin: '#F2C29B', hair: '#2B1B17', hairStyle: 'short', shirt: '@accent2', pants: '#34415E', shoes: '#26232E' },
    maya: { skin: '#E3AE86', hair: '#5A2E1A', hairStyle: 'long', shirt: '@accent', pants: '#2F3B55', shoes: '#26232E' },
    nadia: { skin: '#D9A47E', hair: '#2B1B17', hairStyle: 'hijab', hijab: '@accent3', shirt: '@warm', pants: '#3B3B5A', shoes: '#26232E' },
    leo: { skin: '#8D5A3B', hair: '#1A1210', hairStyle: 'curly', shirt: '@warm', pants: '#2E2E38', shoes: '#F4F4F4' },
    sora: { skin: '#F5D3B5', hair: '#1E1E2A', hairStyle: 'bun', shirt: '@accent3', pants: '#2B2B3B', shoes: '#26232E' },
    prof: { skin: '#F0C8A6', hair: '#DADADA', hairStyle: 'bald', shirt: '#FFFFFF', coat: true, tie: '@accent', pants: '#4A4A52', shoes: '#26232E', glasses: true, beard: '#DADADA' },
    max: { skin: '#E7B98F', hair: '#C2562B', hairStyle: 'cap', cap: '@accent', shirt: '@cool', pants: '#3A3A46', shoes: '#F4F4F4' },
    robo: { robot: true, metal: '#B8C4D6', panel: '#8C99AE', light: '@accent2', shoes: '#5B6478' },
  };

  function resolveLook(ctx, pr) {
    // A look object may start from a preset: { base: 'leo', glasses: true }
    const ch = pr.character;
    const base = typeof ch === 'string' ? PRESETS[ch] || PRESETS.kai : { ...(PRESETS[ch?.base] || PRESETS.kai), ...(ch || {}) };
    const look = { ...base, ...(pr.look || {}) };
    for (const k of Object.keys(look)) if (typeof look[k] === 'string' && look[k][0] === '@') look[k] = ctx.color(look[k]);
    return look;
  }

  // ---------------------------------------------------------------- mouths & faces
  // Mouth centre is (0, 15) in head coordinates.
  const MOUTH = {
    closed: { d: 'M-8,15 Q0,16.5 8,15', fill: false },
    small: { d: 'M-6,15 a6,2.6 0 1,0 12,0 a6,2.6 0 1,0 -12,0', fill: true },
    E: { d: 'M-10,13 Q0,15.5 10,13 Q0,24 -10,13Z', fill: true },
    A: { d: 'M-9,12 Q0,9.5 9,12 Q9.5,27 0,27 Q-9.5,27 -9,12Z', fill: true },
    O: { d: 'M-6,17 a6,7.5 0 1,0 12,0 a6,7.5 0 1,0 -12,0', fill: true },
  };
  const MOOD = {
    happy: { mouth: 'M-10,12 Q0,23 10,12', brow: [-4, 4], browY: -17, eye: 1 },
    neutral: { mouth: 'M-7,15 Q0,17 7,15', brow: [0, 0], browY: -16, eye: 1 },
    sad: { mouth: 'M-9,20 Q0,11 9,20', brow: [14, -14], browY: -16, eye: 0.9 },
    surprised: { mouth: 'M-5,17 a5,6.5 0 1,0 10,0 a5,6.5 0 1,0 -10,0', brow: [-6, 6], browY: -22, eye: 1.25, fill: true },
    angry: { mouth: 'M-8,18 Q0,13 8,18', brow: [-18, 18], browY: -14, eye: 0.85 },
    thinking: { mouth: 'M-3,16 Q4,14 9,12', brow: [0, -14], browY: -17, eye: 1 },
    excited: { mouth: 'M-11,11 Q0,11 11,11 Q9,26 0,26 Q-9,26 -11,11Z', brow: [-8, 8], browY: -20, eye: 1.15, fill: true },
  };

  // Text to viseme track: vowels open the mouth, m/b/p close it, punctuation pauses.
  function textVisemes(text, t0, t1) {
    const units = [];
    for (const ch of String(text || '').toLowerCase()) {
      if ('a'.includes(ch)) units.push(['A', 1]);
      else if ('ei'.includes(ch)) units.push(['E', 0.9]);
      else if ('ou'.includes(ch)) units.push(['O', 1]);
      else if ('mbp'.includes(ch)) units.push(['closed', 0.55]);
      else if ('fvw'.includes(ch)) units.push(['small', 0.5]);
      else if (/\p{L}|\p{N}/u.test(ch)) units.push(['small', 0.42]);
      else if (/[.,!?;:]/.test(ch)) units.push(['closed', 1.8]);
      else if (ch === ' ') units.push(['closed', 0.3]);
    }
    const total = units.reduce((a, u) => a + u[1], 0) || 1;
    const track = [];
    let t = t0;
    for (const [v, w] of units) {
      const d = (w / total) * (t1 - t0);
      track.push({ t0: t, t1: t + d, v });
      t += d;
    }
    return track;
  }

  function visemeAt(track, t) {
    let lo = 0, hi = track.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (t < track[mid].t0) hi = mid - 1;
      else if (t >= track[mid].t1) lo = mid + 1;
      else return track[mid].v;
    }
    return 'closed';
  }

  // Loudness envelope (0..1, sampled at envFps) to viseme.
  function envViseme(env, envFps, t, frameSalt) {
    const i = Math.floor(t * envFps);
    if (i < 0 || i >= env.length) return null;
    const v = env[i];
    if (v > 0.55) return (i + frameSalt) % 5 === 0 ? 'O' : 'A';
    if (v > 0.3) return 'E';
    if (v > 0.12) return 'small';
    return 'closed';
  }

  // ---------------------------------------------------------------- poses
  // Angles in degrees. 0 = limb hangs straight down; positive = swings toward the
  // direction the character faces. Elbow/knee angles bend relative to the parent.
  const REST = { thighF: 0, shinF: 0, thighB: 0, shinB: 0, armF: 8, foreF: 10, armB: -8, foreB: 10, lean: 0, bodyY: 0, headTilt: 0, headY: 0 };

  function pose(action, t, at) {
    const p = { ...REST };
    const lt = Math.max(0, t - at);
    const breathe = Math.sin(t * 2.2);
    switch (action) {
      case 'walk':
      case 'run': {
        const run = action === 'run';
        const f = run ? 2.6 : 1.7;
        const ph = t * f * Math.PI * 2;
        const amp = run ? 38 : 26;
        p.thighF = Math.sin(ph) * amp;
        p.thighB = -Math.sin(ph) * amp;
        p.shinF = -Math.max(0, -Math.cos(ph)) * (run ? 70 : 40);
        p.shinB = -Math.max(0, Math.cos(ph)) * (run ? 70 : 40);
        p.armF = -Math.sin(ph) * (run ? 45 : 26);
        p.armB = Math.sin(ph) * (run ? 45 : 26);
        p.foreF = run ? 70 : 20;
        p.foreB = run ? 70 : 20;
        p.bodyY = -Math.abs(Math.cos(ph)) * (run ? 7 : 4);
        p.lean = run ? 10 : 3;
        p.headTilt = Math.sin(ph) * 2;
        break;
      }
      case 'jump': {
        const c = (lt % 1.1) / 1.1;
        const air = c > 0.25 && c < 0.85 ? Math.sin(((c - 0.25) / 0.6) * Math.PI) : 0;
        const crouch = c <= 0.25 ? Math.sin((c / 0.25) * Math.PI) : c >= 0.85 ? Math.sin(((c - 0.85) / 0.15) * Math.PI) * 0.6 : 0;
        p.bodyY = -air * 70 + crouch * 14;
        p.thighF = 30 * crouch + 20 * air; p.shinF = -60 * crouch - 30 * air;
        p.thighB = 30 * crouch + 10 * air; p.shinB = -60 * crouch - 40 * air;
        p.armF = 150 * air - 20 * crouch; p.armB = -150 * air - 20 * crouch;
        p.foreF = 10; p.foreB = 10;
        break;
      }
      case 'wave':
        p.armF = 150; p.foreF = 20 + Math.sin(t * 9) * 28;
        p.armB = -6 + breathe * 2; p.headTilt = 4; p.bodyY = breathe;
        break;
      case 'point':
        p.armF = 84; p.foreF = 4; p.armB = -4; p.lean = 2; p.headTilt = 2; p.bodyY = breathe;
        break;
      case 'talk':
        p.armF = 14 + Math.sin(t * 2.6) * 12; p.foreF = 70 + Math.sin(t * 3.1) * 25;
        p.armB = -10 + Math.sin(t * 1.9 + 1) * 6; p.foreB = 20;
        p.headTilt = Math.sin(t * 1.7) * 4; p.bodyY = breathe;
        break;
      case 'think':
        p.armF = -28; p.foreF = -145; p.armB = 10; p.foreB = 80;
        p.headTilt = -7; p.bodyY = breathe;
        break;
      case 'cheer': {
        const b = Math.abs(Math.sin(t * 6));
        p.armF = 165 - b * 15; p.armB = -165 + b * 15; p.foreF = -10; p.foreB = -10;
        p.bodyY = -b * 12; p.thighF = 6 * b; p.thighB = -6 * b;
        break;
      }
      case 'shrug': {
        const k = Math.min(1, lt / 0.3);
        p.armF = 30 * k; p.foreF = 80 * k; p.armB = -30 * k; p.foreB = -80 * k;
        p.headTilt = 9 * k; p.bodyY = -3 * k;
        break;
      }
      case 'nod':
        p.headY = Math.max(0, Math.sin(t * 7)) * 5; p.headTilt = 2; p.bodyY = breathe;
        break;
      case 'sit':
        p.thighF = 88; p.shinF = -88; p.thighB = 84; p.shinB = -84; p.bodyY = 36; p.armF = 20; p.foreF = -40; p.armB = 16; p.foreB = -40;
        break;
      case 'idle':
      default:
        p.armF = 6 + breathe * 2; p.armB = -6 - breathe * 2; p.bodyY = breathe * 1.2; p.headTilt = Math.sin(t * 0.9) * 1.5;
    }
    return p;
  }

  function mixPose(a, b, k) {
    const out = {};
    for (const key of Object.keys(REST)) out[key] = a[key] + (b[key] - a[key]) * k;
    return out;
  }

  // ---------------------------------------------------------------- drawing
  function limb(cls, x, y, len, w, col, line, ow, child) {
    return `<g class="${cls}" data-x="${x}" data-y="${y}" transform="translate(${x},${y})">` +
      `<line x1="0" y1="0" x2="0" y2="${len}" stroke="${line}" stroke-width="${w + ow * 2}" stroke-linecap="round"/>` +
      `<line x1="0" y1="0" x2="0" y2="${len}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>` +
      (child || '') + '</g>';
  }

  function hairBack(L, line) {
    if (L.hairStyle === 'long') return `<path d="M-38,-190 Q-46,-140 -34,-122 L34,-122 Q46,-140 38,-190Z" fill="${L.hair}" stroke="${line}"/>`;
    if (L.hairStyle === 'hijab') return `<path d="M-44,-186 Q-48,-120 -40,-112 Q0,-100 40,-112 Q48,-120 44,-186 A44,44 0 0,0 -44,-186Z" fill="${L.hijab}" stroke="${line}"/>`;
    return '';
  }

  function hairFront(L, line) {
    switch (L.hairStyle) {
      case 'long':
      case 'short':
        return `<path d="M-37,-188 Q-36,-226 0,-224 Q36,-226 37,-188 Q26,-206 8,-200 Q-10,-212 -37,-188Z" fill="${L.hair}" stroke="${line}"/>`;
      case 'bun':
        return `<circle cx="0" cy="-226" r="14" fill="${L.hair}" stroke="${line}"/><path d="M-37,-186 Q-36,-224 0,-222 Q36,-224 37,-186 Q20,-204 0,-200 Q-20,-204 -37,-186Z" fill="${L.hair}" stroke="${line}"/>`;
      case 'curly':
        return [...Array(7)].map((_, i) => `<circle cx="${-30 + i * 10}" cy="${-212 - Math.sin((i / 6) * Math.PI) * 10}" r="11" fill="${L.hair}" stroke="${line}"/>`).join('');
      case 'spiky':
        return `<path d="M-37,-190 L-30,-222 L-18,-206 L-8,-230 L4,-208 L16,-228 L24,-206 L36,-218 L37,-190 Q0,-200 -37,-190Z" fill="${L.hair}" stroke="${line}"/>`;
      case 'bald':
        return `<path d="M-37,-176 Q-42,-196 -30,-204 L-27,-182Z M37,-176 Q42,-196 30,-204 L27,-182Z" fill="${L.hair}" stroke="${line}"/>`;
      case 'cap':
        return `<path d="M-37,-192 Q-34,-230 0,-228 Q34,-230 37,-192Z" fill="${L.cap}" stroke="${line}"/><path d="M10,-194 Q40,-200 56,-190 Q40,-184 10,-188Z" fill="${L.cap}" stroke="${line}"/>`;
      case 'hijab':
        return `<path d="M-34,-196 Q0,-232 34,-196 Q0,-212 -34,-196Z" fill="${L.hijab}" stroke="${line}"/>`;
      default:
        return '';
    }
  }

  function buildSvg(ctx, L) {
    const line = ctx.C.line;
    const ow = Math.max(2.5, ctx.st.outline || 3);
    const shade = (hex) => ctx.hexA(hex, 0.75);
    const robot = !!L.robot;
    const skin = robot ? L.metal : L.skin;
    const shirt = robot ? L.metal : L.shirt;
    const pants = robot ? L.panel : L.pants;
    const shoe = (cls) => `<ellipse class="${cls}" cx="7" cy="40" rx="15" ry="8" fill="${L.shoes}" stroke="${line}" stroke-width="${ow}"/>`;
    const hand = `<circle cx="0" cy="30" r="8.5" fill="${skin}" stroke="${line}" stroke-width="${ow}"/>`;
    const legF = limb('thighF', 9, -82, 38, 17, pants, line, ow, limb('shinF', 0, 38, 36, 15, pants, line, ow, shoe('footF')));
    const legB = limb('thighB', -9, -82, 38, 17, shade(pants), line, ow, limb('shinB', 0, 38, 36, 15, shade(pants), line, ow, shoe('footB')));
    const armF = limb('armF', 18, -136, 30, 13, shirt, line, ow, limb('foreF', 0, 30, 28, 11, skin, line, ow, hand));
    const armB = limb('armB', -18, -136, 30, 13, shade(shirt), line, ow, limb('foreB', 0, 30, 28, 11, skin, line, ow, hand));

    let torso;
    if (robot) {
      torso = `<rect x="-32" y="-150" width="64" height="74" rx="14" fill="${L.metal}" stroke="${line}" stroke-width="${ow}"/>` +
        `<rect x="-18" y="-136" width="36" height="22" rx="5" fill="${L.panel}" stroke="${line}" stroke-width="${ow * 0.7}"/>` +
        `<circle class="core" cx="0" cy="-125" r="6" fill="${L.light}"/>`;
    } else {
      torso = `<rect x="-30" y="-92" width="60" height="16" rx="6" fill="${pants}" stroke="${line}" stroke-width="${ow}"/>` +
        `<path d="M-30,-140 Q-32,-150 -18,-152 L18,-152 Q32,-150 30,-140 L28,-84 L-28,-84Z" fill="${shirt}" stroke="${line}" stroke-width="${ow}" stroke-linejoin="round"/>`;
      if (L.coat) torso += `<path d="M-30,-140 Q-32,-150 -18,-152 L-6,-152 L-4,-84 L-30,-84Z M30,-140 Q32,-150 18,-152 L6,-152 L4,-84 L30,-84Z" fill="#F7F7F2" stroke="${line}" stroke-width="${ow}" stroke-linejoin="round"/>`;
      if (L.tie) torso += `<path d="M0,-150 L5,-140 L2,-112 L0,-106 L-2,-112 L-5,-140Z" fill="${L.tie}" stroke="${line}" stroke-width="${ow * 0.6}"/>`;
    }

    let head;
    if (robot) {
      head = `<line x1="0" y1="-222" x2="0" y2="-238" stroke="${line}" stroke-width="${ow}"/><circle class="antenna" cx="0" cy="-240" r="6" fill="${L.light}" stroke="${line}" stroke-width="${ow * 0.7}"/>` +
        `<rect x="-38" y="-222" width="76" height="66" rx="18" fill="${L.metal}" stroke="${line}" stroke-width="${ow}"/>` +
        `<rect x="-30" y="-212" width="60" height="44" rx="10" fill="#1E2433"/>` +
        `<g class="face" transform="translate(0,-190)"><g class="eyes"><rect x="-17" y="-9" width="10" height="12" rx="3" fill="${L.light}"/><rect x="7" y="-9" width="10" height="12" rx="3" fill="${L.light}"/></g>` +
        `<rect class="led" x="-11" y="10" width="22" height="3" rx="1.5" fill="${L.light}"/></g>`;
    } else {
      const glasses = L.glasses ? `<g fill="none" stroke="${line}" stroke-width="${ow * 0.7}"><circle cx="-12" cy="-4" r="10"/><circle cx="12" cy="-4" r="10"/><line x1="-2" y1="-4" x2="2" y2="-4"/></g>` : '';
      const beard = L.beard ? `<path d="M-24,4 Q-22,34 0,36 Q22,34 24,4 Q14,22 0,22 Q-14,22 -24,4Z" fill="${L.beard}" stroke="${line}" stroke-width="${ow * 0.7}"/>` : '';
      head = hairBack(L, line) +
        `<rect x="-8" y="-160" width="16" height="12" fill="${skin}" stroke="${line}" stroke-width="${ow}"/>` +
        `<circle cx="-36" cy="-184" r="7" fill="${skin}" stroke="${line}" stroke-width="${ow}"/><circle cx="36" cy="-184" r="7" fill="${skin}" stroke="${line}" stroke-width="${ow}"/>` +
        `<ellipse cx="0" cy="-188" rx="37" ry="36" fill="${skin}" stroke="${line}" stroke-width="${ow}"/>` +
        `<g class="face" transform="translate(0,-186)">` +
        `<ellipse cx="-20" cy="8" rx="6" ry="4" fill="${ctx.hexA(ctx.C.accent, 0.35)}"/><ellipse cx="20" cy="8" rx="6" ry="4" fill="${ctx.hexA(ctx.C.accent, 0.35)}"/>` +
        `<g class="eyes"><ellipse cx="-12" cy="-4" rx="4.6" ry="6" fill="#1E1A24"/><ellipse cx="12" cy="-4" rx="4.6" ry="6" fill="#1E1A24"/><circle cx="-10.5" cy="-6.5" r="1.6" fill="#fff"/><circle cx="13.5" cy="-6.5" r="1.6" fill="#fff"/></g>` +
        `<line class="browL" x1="-18" y1="0" x2="-6" y2="0" stroke="#1E1A24" stroke-width="3.2" stroke-linecap="round"/>` +
        `<line class="browR" x1="6" y1="0" x2="18" y2="0" stroke="#1E1A24" stroke-width="3.2" stroke-linecap="round"/>` +
        beard +
        `<path class="mouth" d="${MOUTH.closed.d}" fill="none" stroke="#1E1A24" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
        glasses + `</g>` + hairFront(L, line);
    }

    return `<svg viewBox="-100 -250 200 300" width="100%" height="100%" style="overflow:visible">` +
      `<ellipse class="shadow" cx="0" cy="6" rx="46" ry="8" fill="rgba(0,0,0,.16)"/>` +
      `<g class="body">${armB}${legB}${torso}${legF}<g class="head" data-x="0" data-y="-150">${head}</g>${armF}</g></svg>`;
  }

  // ---------------------------------------------------------------- the actor
  // Builds one character and returns { update(lt), anchor(lt) }.
  function createActor(ctx, root, pr, opts = {}) {
    const { W, H, U } = ctx;
    const L = resolveLook(ctx, pr);
    const sizeU = pr.size ?? (ctx.P ? 44 : 50);
    const hPx = sizeU * U;
    const wPx = (hPx * 200) / 300;
    const wrap = ctx.mk('div', root, 'mav-char', { position: 'absolute', width: wPx + 'px', height: hPx + 'px', zIndex: pr.z ?? 4 });
    wrap.innerHTML = buildSvg(ctx, L);
    const q = (c) => wrap.querySelector('.' + c);
    const parts = Object.fromEntries(['thighF', 'shinF', 'thighB', 'shinB', 'armF', 'foreF', 'armB', 'foreB'].map((n) => [n, q(n)]));
    const body = q('body'), head = q('head'), eyes = q('eyes'), mouth = q('mouth'), browL = q('browL'), browR = q('browR'), led = q('led'), shadow = q('shadow');
    const robot = !!L.robot;

    // Movement keyframes: path [{x, y, at}] or walkTo {x, y, at, dur}.
    const x0 = pr.x ?? 0.5, y0 = pr.y ?? (ctx.P ? 0.7 : 0.82);
    let keys = [{ x: x0, y: y0, at: 0 }];
    if (pr.path) keys = [{ x: x0, y: y0, at: 0 }, ...pr.path.map((k) => ({ x: k.x ?? x0, y: k.y ?? y0, at: k.at }))];
    else if (pr.walkTo) {
      const a = pr.walkTo.at ?? (opts.at ?? 0) + 0.3;
      keys = [{ x: x0, y: y0, at: a }, { x: pr.walkTo.x ?? x0, y: pr.walkTo.y ?? y0, at: a + (pr.walkTo.dur ?? 2) }];
    }
    const actions = pr.actions ? [...pr.actions].sort((a, b) => a.at - b.at) : [{ at: 0, action: pr.action || 'idle' }];
    const moods = pr.moods ? [...pr.moods].sort((a, b) => a.at - b.at) : [{ at: 0, mood: pr.mood || 'happy' }];
    const enterAt = opts.at ?? pr.at ?? 0.1;

    // Talking: explicit windows, or the whole scene narration when talk === true.
    const scene = opts.scene || {};
    let talks = [];
    if (Array.isArray(pr.talk)) talks = pr.talk.map((w) => ({ from: w.from, to: w.to, text: w.text || scene.vo || '', env: w._env, envFps: w._envFps }));
    else if (pr.talk) talks = [{ from: scene.voDelay ?? 0.15, to: scene._voDur ? (scene.voDelay ?? 0.15) + scene._voDur : scene.duration - 0.15, text: scene.vo || '', env: scene._env, envFps: scene._envFps }];
    talks.forEach((w) => { if (!w.env) w.track = textVisemes(w.text, w.from, w.to); });
    const salt = Math.round((pr.x ?? 0.5) * 7);

    function at(list, lt, key) {
      let cur = list[0], prev = list[0];
      for (const it of list) if (it.at <= lt) { prev = cur; cur = it; }
      return { cur, prev, k: ctx.clamp((lt - cur.at) / 0.25) };
    }

    function position(lt) {
      if (keys.length === 1) return { x: keys[0].x, y: keys[0].y, moving: false, dir: 0 };
      if (lt <= keys[0].at) return { x: keys[0].x, y: keys[0].y, moving: false, dir: 0 };
      for (let i = 1; i < keys.length; i++) {
        const a = keys[i - 1], b = keys[i];
        if (lt <= b.at) {
          // Linear travel keeps the feet in step with the walk cycle (no sliding).
          const kk = ctx.clamp((lt - a.at) / Math.max(0.001, b.at - a.at));
          return { x: a.x + (b.x - a.x) * kk, y: a.y + (b.y - a.y) * kk, moving: Math.abs(b.x - a.x) + Math.abs(b.y - a.y) > 0.001, dir: Math.sign(b.x - a.x) };
        }
      }
      const z = keys[keys.length - 1];
      return { x: z.x, y: z.y, moving: false, dir: 0 };
    }

    let facing = pr.face === 'left' ? -1 : 1;
    let lastDir = 0;

    function talkState(lt) {
      for (const w of talks) {
        if (lt < w.from || lt > w.to) continue;
        if (w.env) return envViseme(w.env, w.envFps || 30, lt - w.from, salt) || 'closed';
        return visemeAt(w.track, lt);
      }
      return null;
    }

    function update(lt) {
      const { p: ep, e } = ctx.ep(lt, enterAt, 0.5);
      const pos = position(lt);
      if (pos.dir) lastDir = pos.dir;
      const face = pos.moving && pos.dir ? pos.dir : pr.face ? (pr.face === 'left' ? -1 : 1) : lastDir || facing;

      const A = at(actions, lt);
      let action = A.cur.action;
      const viseme = talkState(lt);
      if (pos.moving && (action === 'idle' || action === 'talk')) action = pr.moveAction || 'walk';
      if (viseme && action === 'idle') action = 'talk';
      const cur = pose(action, lt, A.cur.at);
      const prevAction = A.prev === A.cur ? action : A.prev.action;
      const P = A.k < 1 ? mixPose(pose(prevAction, lt, A.prev.at), cur, A.k) : cur;

      for (const [n, g] of Object.entries(parts)) {
        // SVG rotates clockwise, so "toward the facing side" (+x) is a negative angle.
        g.setAttribute('transform', `translate(${g.dataset.x},${g.dataset.y}) rotate(${-P[n]})`);
      }
      body.setAttribute('transform', `translate(0,${P.bodyY}) rotate(${P.lean} 0 -80)`);
      head.setAttribute('transform', `translate(0,${P.headY}) rotate(${P.headTilt} 0 -150)`);
      if (shadow) shadow.setAttribute('rx', 46 + Math.min(0, P.bodyY) * 0.3);

      // face
      const M = at(moods, lt).cur;
      const mood = MOOD[M.mood] || MOOD.happy;
      const blink = (lt + salt * 0.37) % 3.3 < 0.12;
      eyes.setAttribute('transform', blink ? 'translate(0,-4) scale(1,0.12) translate(0,4)' : `translate(0,-4) scale(${mood.eye}) translate(0,4)`);
      if (browL) {
        browL.setAttribute('transform', `translate(0,${mood.browY}) rotate(${mood.brow[0]} -12 0)`);
        browR.setAttribute('transform', `translate(0,${mood.browY}) rotate(${mood.brow[1]} 12 0)`);
      }
      if (robot) {
        const lv = { closed: 3, small: 6, E: 9, O: 13, A: 16 }[viseme || 'closed'];
        led.setAttribute('height', lv);
        led.setAttribute('y', 11.5 - lv / 2);
      } else if (viseme) {
        const m = MOUTH[viseme];
        mouth.setAttribute('d', m.d);
        mouth.setAttribute('fill', m.fill ? '#1E1A24' : 'none');
      } else {
        mouth.setAttribute('d', mood.mouth);
        mouth.setAttribute('fill', mood.fill ? '#1E1A24' : 'none');
      }

      const en = ctx.enterTf(pr.enter || 'rise', e, ep, 0.6);
      wrap.style.left = pos.x * W + 'px';
      wrap.style.top = pos.y * H + 'px';
      wrap.style.transform = `translate(-50%, -${(250 / 300) * 100}%) ${en.tf} scaleX(${face})`;
      wrap.style.opacity = en.o;
      if (pr.exitAt != null) wrap.style.opacity = en.o * (1 - ctx.clamp((lt - pr.exitAt) / 0.35));
    }

    // Top-centre of the head in stage pixels (for speech bubbles).
    function anchor(lt) {
      const pos = position(lt);
      return { x: pos.x * W, y: pos.y * H - hPx * (250 / 300) * 0.98, w: wPx };
    }

    return { update, anchor };
  }

  // ---------------------------------------------------------------- speech bubbles
  function createBubble(ctx, root, text, o = {}) {
    const { U, C, st } = ctx;
    const el = ctx.mk('div', root, 'mav-bubble', {
      position: 'absolute', zIndex: 8, padding: `${1.4 * U}px ${2.2 * U}px`, maxWidth: (ctx.P ? 0.62 : 0.36) * ctx.W + 'px',
      width: 'max-content', fontFamily: `'${st.fonts.body}', sans-serif`, fontWeight: 700, fontSize: (ctx.P ? 4 : 3.2) * U + 'px', lineHeight: 1.2,
      color: C.ink, textAlign: 'left',
    });
    ctx.applyCard(el, C.card, { radius: Math.max(14, Math.min(st.radius, 3 * U)) });
    const tb = ctx.textBlock(el, text, { size: ctx.P ? 4 : 3.2, weight: 700, font: st.fonts.body, align: 'left', maxW: ctx.P ? 0.56 : 0.32, skew: false, highlight: o.highlight });
    tb.el.style.width = 'auto';
    const tail = ctx.mk('div', el, '', {
      position: 'absolute', width: 2.4 * U + 'px', height: 2.4 * U + 'px', background: C.card, bottom: -1.3 * U + 'px',
      borderRight: st.outline ? `${st.outline}px solid ${C.line}` : 'none', borderBottom: st.outline ? `${st.outline}px solid ${C.line}` : 'none',
      transform: 'rotate(45deg)',
    });
    return { el, tb, tail };
  }

  function placeBubble(ctx, b, anchor) {
    const { W, U } = ctx;
    const w = b.el.offsetWidth, h = b.el.offsetHeight;
    let x = anchor.x - w / 2;
    x = Math.max(2 * U, Math.min(W - w - 2 * U, x));
    const y = Math.max(2 * U, anchor.y - h - 3 * U);
    b.el.style.left = x + 'px';
    b.el.style.top = y + 'px';
    b.tail.style.left = Math.max(1.5 * U, Math.min(w - 4 * U, anchor.x - x - 1.2 * U)) + 'px';
  }

  // ---------------------------------------------------------------- registrations
  // Character as a prop on any scene: { "character": "kai", "x": .3, "action": "wave", "talk": true, "say": [...] }
  MA.registerProp('character', (ctx, root, pr, opts) => {
    const actor = createActor(ctx, root, pr, opts);
    const says = (pr.say || []).map((s) => ({ ...s, b: createBubble(ctx, root, s.text, s) }));
    return (lt) => {
      actor.update(lt);
      for (const s of says) {
        const on = lt >= s.at && lt < s.at + (s.dur ?? 2.5);
        s.b.el.style.display = on ? '' : 'none';
        if (!on) continue;
        placeBubble(ctx, s.b, actor.anchor(lt));
        const k = ctx.ep(lt, s.at, 0.35);
        s.b.el.style.transform = `scale(${Math.max(0, k.e)})`;
        s.b.el.style.transformOrigin = '50% 100%';
        ctx.animWords(s.b.tb.words, lt, s.at + 0.1, 'fade', 0.03);
      }
    };
  });

  // Dialog scene: a cast of characters taking turns, each line lip-synced with a bubble.
  function lineTimes(s) {
    let t = s.startAt ?? 0.5;
    return (s.lines || []).map((ln) => {
      const words = String(ln.text || '').split(/\s+/).filter(Boolean).length;
      const at = ln.at ?? t;
      const dur = ln.dur ?? Math.max(1.4, words / 2.5 + 0.5);
      t = at + dur + (s.gap ?? 0.25);
      return { ...ln, at, dur };
    });
  }

  MA.registerScene('dialog', {
    autoDuration(s) {
      const ls = lineTimes(s);
      const last = ls[ls.length - 1];
      return last ? last.at + last.dur + 0.8 : 4;
    },
    build(ctx, root, s) {
      const ups = [];
      const t = ctx.sceneTitle(root, s.title, 0.05, { highlight: s.highlight });
      if (t) ups.push(t);
      const groundY = s.groundY ?? (ctx.P ? 0.7 : 0.84);
      if (s.ground !== false) {
        ctx.mk('div', root, '', { position: 'absolute', left: 0, right: 0, top: groundY * ctx.H + 'px', bottom: 0, background: ctx.hexA(ctx.C.ink, 0.06), borderTop: `${Math.max(3, ctx.st.outline)}px solid ${ctx.hexA(ctx.C.ink, 0.25)}` });
      }
      const lines = lineTimes(s);
      const cast = (s.cast || []).map((c, i) => {
        const id = c.id || c.character || 'c' + i;
        const mine = lines.filter((l) => (l.who || (s.cast[0] && (s.cast[0].id || s.cast[0].character))) === id);
        const pr = {
          ...c,
          size: c.size ?? (ctx.P ? 58 : 52),
          y: c.y ?? groundY,
          x: c.x ?? (s.cast.length === 1 ? 0.5 : 0.22 + (i * 0.56) / Math.max(1, s.cast.length - 1)),
          face: c.face ?? (i === 0 ? 'right' : 'left'),
          talk: mine.map((l) => ({ from: l.at, to: l.at + l.dur - 0.15, text: l.text, _env: l._env, _envFps: l._envFps })),
          actions: [{ at: 0, action: c.action || 'idle' }, ...mine.filter((l) => l.action).map((l) => ({ at: l.at, action: l.action })), ...(c.actions || [])],
          moods: [{ at: 0, mood: c.mood || 'happy' }, ...mine.filter((l) => l.mood).map((l) => ({ at: l.at, mood: l.mood }))],
        };
        // Revert a line's action after the line ends.
        mine.forEach((l) => { if (l.action) pr.actions.push({ at: l.at + l.dur, action: c.action || 'idle' }); });
        pr.actions.sort((a, b) => a.at - b.at);
        return { id, actor: createActor(ctx, root, pr, { at: c.at ?? 0.1 + i * 0.15, scene: s }) };
      });
      const bubbles = lines.map((l) => ({ l, b: createBubble(ctx, root, l.text, l), who: cast.find((c) => c.id === (l.who || cast[0]?.id)) }));
      ups.push((lt) => {
        cast.forEach((c) => c.actor.update(lt));
        for (const { l, b, who } of bubbles) {
          const on = lt >= l.at && lt < l.at + l.dur;
          b.el.style.display = on ? '' : 'none';
          if (!on || !who) continue;
          placeBubble(ctx, b, who.actor.anchor(lt));
          const k = ctx.ep(lt, l.at, 0.3);
          b.el.style.transformOrigin = '50% 100%';
          b.el.style.transform = `scale(${Math.max(0, k.e)})`;
          ctx.animWords(b.tb.words, lt, l.at + 0.05, 'fade', Math.min(0.06, (l.dur * 0.5) / Math.max(1, b.tb.words.length)));
        }
      });
      return ups;
    },
  });

  MA.CHARACTERS = Object.keys(PRESETS);
  MA.CHARACTER_PRESETS = PRESETS;
  MA.ACTIONS = ['idle', 'walk', 'run', 'jump', 'wave', 'point', 'talk', 'think', 'cheer', 'shrug', 'nod', 'sit'];
  MA.MOODS = Object.keys(MOOD);
})();
