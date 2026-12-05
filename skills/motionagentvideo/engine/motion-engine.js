/*
 * motionagentvideo engine
 * Turns a JSON video spec + a style preset into a deterministic, seekable
 * animation on a DOM stage. Every visual property is a pure function of time,
 * so any frame can be rendered in any order (needed for frame-by-frame MP4 export).
 */
(function (global) {
  'use strict';

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  const Ease = {
    linear: (t) => t,
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    outBack: (t) => {
      const c1 = 1.70158, c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },
    outElastic: (t) => {
      if (t === 0 || t === 1) return t;
      return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
    },
  };

  const FORMATS = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080], '4:5': [1080, 1350] };

  const MOTION = {
    bouncy: { ease: Ease.outBack, dur: 0.55, stagger: 0.08 },
    crisp: { ease: Ease.outExpo, dur: 0.42, stagger: 0.05 },
    smooth: { ease: Ease.outCubic, dur: 0.8, stagger: 0.1 },
    wobbly: { ease: Ease.outBack, dur: 0.6, stagger: 0.09, wobble: true },
    stepped: { ease: Ease.outCubic, dur: 0.5, stagger: 0.07, steps: 5 },
  };

  const TRANSITION_WINDOW = 0.32;

  // Extension registries: extra scene types and prop kinds (characters, 3D, ...)
  // live in their own files and plug in through MotionAgent.registerScene/registerProp.
  const EXT_SCENES = {};
  const EXT_PROPS = {};

  // ---------------------------------------------------------------- helpers

  function mk(tag, parent, cls, css, html) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (css) Object.assign(el.style, css);
    if (html != null) el.innerHTML = html;
    if (parent) parent.appendChild(el);
    return el;
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function deepMerge(base, over) {
    const out = Array.isArray(base) ? base.slice() : { ...base };
    for (const k of Object.keys(over || {})) {
      const v = over[k];
      out[k] = v && typeof v === 'object' && !Array.isArray(v) && base && typeof base[k] === 'object'
        ? deepMerge(base[k], v)
        : v;
    }
    return out;
  }

  function hexA(hex, a) {
    const h = String(hex).replace('#', '');
    if (h.length !== 6) return hex;
    const n = parseInt(h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  function luminance(hex) {
    const h = String(hex).replace('#', '');
    if (h.length !== 6) return 0.5;
    const n = parseInt(h, 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }

  const isEmoji = (s) => /\p{Extended_Pictographic}/u.test(s || '');
  const normWord = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

  // Deterministic pseudo random, so "random" decoration is identical on every render.
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }

  // ---------------------------------------------------------------- style

  function resolveStyle(specStyle, styles, overrideId) {
    let base = 'pop-cartoon';
    let over = {};
    if (typeof specStyle === 'string') base = specStyle;
    else if (specStyle && typeof specStyle === 'object') {
      base = specStyle.base || base;
      over = { ...specStyle };
      delete over.base;
    }
    if (overrideId) base = overrideId;
    if (!styles[base]) throw new Error(`Unknown style "${base}". Available: ${Object.keys(styles).join(', ')}`);
    const st = deepMerge(styles[base], over);
    st.id = base;
    return st;
  }

  function shadowCss(st, U, color) {
    const L = color || st.colors.line;
    switch (st.shadow) {
      case 'hard': return `${0.7 * U}px ${0.7 * U}px 0 ${L}`;
      case 'brutal': return `${1.1 * U}px ${1.1 * U}px 0 ${L}`;
      case 'soft': return `0 ${0.8 * U}px ${2.6 * U}px rgba(0,0,0,.14)`;
      case 'glow': return `0 0 ${2.4 * U}px ${hexA(st.colors.accent, 0.35)}`;
      default: return 'none';
    }
  }

  function patternCss(st, U) {
    const c = st.colors;
    const ink = c.ink;
    switch (st.pattern) {
      case 'dots': return { backgroundImage: `radial-gradient(${hexA(ink, 0.09)} ${0.35 * U}px, transparent ${0.4 * U}px)`, backgroundSize: `${4 * U}px ${4 * U}px` };
      case 'grid': return { backgroundImage: `linear-gradient(${hexA(ink, 0.08)} 2px, transparent 2px), linear-gradient(90deg, ${hexA(ink, 0.08)} 2px, transparent 2px)`, backgroundSize: `${7 * U}px ${7 * U}px` };
      case 'swissgrid': return { backgroundImage: `linear-gradient(90deg, ${hexA(ink, 0.06)} 1px, transparent 1px)`, backgroundSize: `${12.5 * U}px 100%` };
      case 'ruled': return { backgroundImage: `linear-gradient(90deg, transparent ${9 * U}px, ${hexA('#E63946', 0.35)} ${9 * U}px, ${hexA('#E63946', 0.35)} ${9 * U + 3}px, transparent ${9 * U + 3}px), linear-gradient(${hexA('#1D4ED8', 0.13)} 2px, transparent 2px)`, backgroundSize: `100% 100%, 100% ${6 * U}px` };
      case 'stripes': return { backgroundImage: `repeating-linear-gradient(135deg, ${hexA(ink, 0.04)} 0 ${2 * U}px, transparent ${2 * U}px ${4 * U}px)` };
      case 'speedlines': return { backgroundImage: `repeating-linear-gradient(115deg, ${hexA(c.accent, 0.06)} 0 ${0.4 * U}px, transparent ${0.4 * U}px ${6 * U}px)` };
      case 'checker': return { backgroundImage: `conic-gradient(${hexA(ink, 0.05)} 25%, transparent 0 50%, ${hexA(ink, 0.05)} 0 75%, transparent 0)`, backgroundSize: `${8 * U}px ${8 * U}px` };
      case 'halftone': return { backgroundImage: `radial-gradient(${hexA(c.accent, 0.16)} ${0.55 * U}px, transparent ${0.6 * U}px)`, backgroundSize: `${2.2 * U}px ${2.2 * U}px` };
      case 'scanlines': return { backgroundImage: `repeating-linear-gradient(0deg, ${hexA(c.accent, 0.05)} 0 2px, transparent 2px ${0.8 * U}px), linear-gradient(${hexA(c.accent, 0.06)} 1px, transparent 1px), linear-gradient(90deg, ${hexA(c.accent, 0.06)} 1px, transparent 1px)`, backgroundSize: `100% 100%, ${9 * U}px ${9 * U}px, ${9 * U}px ${9 * U}px` };
      case 'pixelgrid': return { backgroundImage: `linear-gradient(${hexA('#000000', 0.18)} 2px, transparent 2px), linear-gradient(90deg, ${hexA('#000000', 0.18)} 2px, transparent 2px)`, backgroundSize: `${2 * U}px ${2 * U}px` };
      case 'grain': return { backgroundImage: `radial-gradient(ellipse at center, transparent 55%, ${hexA(ink, 0.22)} 100%), radial-gradient(${hexA(ink, 0.05)} 1px, transparent 1.5px)`, backgroundSize: `100% 100%, ${0.9 * U}px ${0.9 * U}px` };
      case 'finelines': return { backgroundImage: `radial-gradient(ellipse at 50% 40%, ${hexA(c.accent, 0.12)}, transparent 60%), repeating-linear-gradient(90deg, ${hexA(c.accent, 0.05)} 0 1px, transparent 1px ${5 * U}px)` };
      case 'geometric': return { backgroundImage: `conic-gradient(from 45deg, ${hexA(c.accent2, 0.06)} 25%, transparent 0 50%, ${hexA(c.accent2, 0.06)} 0 75%, transparent 0), radial-gradient(${hexA(c.accent, 0.12)} ${0.6 * U}px, transparent ${0.7 * U}px)`, backgroundSize: `${6 * U}px ${6 * U}px, ${6 * U}px ${6 * U}px` };
      case 'confetti': return { backgroundImage: `radial-gradient(${hexA(c.accent, 0.3)} ${0.5 * U}px, transparent ${0.6 * U}px), radial-gradient(${hexA(c.cool, 0.3)} ${0.5 * U}px, transparent ${0.6 * U}px), radial-gradient(${hexA(c.warm, 0.45)} ${0.5 * U}px, transparent ${0.6 * U}px)`, backgroundSize: `${11 * U}px ${11 * U}px, ${13 * U}px ${13 * U}px, ${9 * U}px ${9 * U}px`, backgroundPosition: `0 0, ${4 * U}px ${6 * U}px, ${7 * U}px ${2 * U}px` };
      case 'leaves': return { backgroundImage: `radial-gradient(ellipse ${1.4 * U}px ${0.6 * U}px, ${hexA(c.accent2, 0.13)} 98%, transparent 100%)`, backgroundSize: `${9 * U}px ${9 * U}px` };
      case 'stars': return {};
      default: return {};
    }
  }

  // ---------------------------------------------------------------- icons

  // Built-in cartoon icon set, drawn in the active style's outline + palette.
  // viewBox is -50..50. `face` adds blinking eyes + smile.
  const ICONS = {
    sun: (c) => `<g class="rays">${[...Array(8)].map((_, i) => `<rect x="-4" y="-47" width="8" height="16" rx="4" transform="rotate(${i * 45})" fill="${c.warm}" stroke="${c.line}"/>`).join('')}</g><circle r="27" fill="${c.warm}" stroke="${c.line}"/>`,
    moon: (c) => `<g transform="translate(12,0)"><path d="M10,-38 A38,38 0 1,0 10,38 A48,48 0 0,1 10,-38Z" fill="${c.warm}" stroke="${c.line}"/><circle cx="-24" cy="14" r="4" fill="${hexA(c.line, 0.25)}"/></g>`,
    moonFull: (c) => `<circle r="38" fill="${c.warm}" stroke="${c.line}"/><circle cx="-18" cy="-16" r="5" fill="${hexA(c.line, 0.15)}"/><circle cx="20" cy="18" r="4" fill="${hexA(c.line, 0.15)}"/>`,
    cloud: (c) => `<g fill="${c.line}" stroke="${c.line}"><circle cx="-20" cy="6" r="18"/><circle cx="2" cy="-8" r="24"/><circle cx="24" cy="6" r="17"/><rect x="-38" y="6" width="78" height="18" rx="9"/></g><g fill="#FFFFFF"><circle cx="-20" cy="6" r="16"/><circle cx="2" cy="-8" r="22"/><circle cx="24" cy="6" r="15"/><rect x="-36" y="8" width="74" height="14" rx="7"/></g>`,
    earth: (c) => `<circle r="40" fill="${c.cool}" stroke="${c.line}"/><path d="M-30,-12 q8,-14 22,-8 q6,8 -4,14 q-10,4 -8,14 q-10,-6 -10,-20Z M8,-30 q16,2 22,14 q-10,2 -14,10 q-8,-8 -8,-24Z M4,14 q14,-2 20,8 q-6,14 -18,12 q-6,-10 -2,-20Z" fill="${c.green}" stroke="${c.line}"/>`,
    molecule: (c) => `<line x1="-18" y1="10" x2="16" y2="-12" stroke="${c.line}" stroke-width="7"/><circle cx="-18" cy="10" r="18" fill="${c.accent3}" stroke="${c.line}"/><circle cx="18" cy="-12" r="14" fill="${c.accent2}" stroke="${c.line}"/><circle cx="-24" cy="4" r="4" fill="#fff" opacity=".7"/>`,
    eye: (c) => `<path d="M-44,0 Q0,-36 44,0 Q0,36 -44,0Z" fill="#fff" stroke="${c.line}"/><circle r="15" fill="${c.cool}" stroke="${c.line}"/><circle r="7" fill="${c.line}"/><circle cx="-5" cy="-5" r="3" fill="#fff"/>`,
    star: (c) => `<path d="M0,-44 L12,-14 L44,-12 L19,8 L28,40 L0,22 L-28,40 L-19,8 L-44,-12 L-12,-14Z" fill="${c.warm}" stroke="${c.line}" stroke-linejoin="round"/>`,
    bulb: (c) => `<path d="M-26,-10 a26,26 0 1,1 52,0 c0,14 -12,18 -12,30 h-28 c0,-12 -12,-16 -12,-30Z" fill="${c.warm}" stroke="${c.line}"/><rect x="-14" y="22" width="28" height="16" rx="4" fill="${c.muted}" stroke="${c.line}"/><path d="M-8,4 l8,8 l8,-8" fill="none" stroke="${c.line}" stroke-width="4"/>`,
    check: (c) => `<circle r="40" fill="${c.green}" stroke="${c.line}"/><path d="M-18,0 L-5,14 L20,-14" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`,
    cross: (c) => `<circle r="40" fill="${c.accent}" stroke="${c.line}"/><path d="M-15,-15 L15,15 M15,-15 L-15,15" stroke="#fff" stroke-width="10" stroke-linecap="round"/>`,
    question: (c) => `<path d="M-40,-30 q0,-12 12,-12 h56 q12,0 12,12 v40 q0,12 -12,12 h-30 l-18,16 v-16 h-8 q-12,0 -12,-12Z" fill="${c.card}" stroke="${c.line}"/><text y="10" text-anchor="middle" font-size="44" font-weight="800" fill="${c.accent}" font-family="sans-serif">?</text>`,
    heart: (c) => `<path d="M0,36 C-50,4 -36,-40 0,-16 C36,-40 50,4 0,36Z" fill="${c.accent}" stroke="${c.line}"/>`,
    coin: (c) => `<circle r="38" fill="${c.warm}" stroke="${c.line}"/><circle r="28" fill="none" stroke="${hexA(c.line, 0.35)}" stroke-width="4"/><text y="13" text-anchor="middle" font-size="38" font-weight="900" fill="${c.line}" font-family="sans-serif">$</text>`,
    clock: (c) => `<circle r="40" fill="${c.card}" stroke="${c.line}"/><g class="hand"><line x1="0" y1="0" x2="0" y2="-28" stroke="${c.accent}" stroke-width="6" stroke-linecap="round"/></g><line x1="0" y1="0" x2="16" y2="0" stroke="${c.line}" stroke-width="6" stroke-linecap="round"/><circle r="5" fill="${c.line}"/>`,
    book: (c) => `<path d="M0,-28 C-14,-36 -32,-36 -42,-30 V32 C-32,26 -14,26 0,34 C14,26 32,26 42,32 V-30 C32,-36 14,-36 0,-28Z" fill="${c.card}" stroke="${c.line}"/><line x1="0" y1="-28" x2="0" y2="34" stroke="${c.line}"/><path d="M-32,-16 h22 M-32,-4 h22 M10,-16 h22 M10,-4 h22" stroke="${hexA(c.line, 0.4)}" stroke-width="3"/>`,
    rocket: (c) => `<g class="flame"><path d="M-10,28 Q0,56 10,28Z" fill="${c.warm}" stroke="${c.line}"/></g><path d="M0,-44 C22,-24 22,10 14,30 H-14 C-22,10 -22,-24 0,-44Z" fill="${c.card}" stroke="${c.line}"/><circle cy="-10" r="9" fill="${c.cool}" stroke="${c.line}"/><path d="M-16,10 L-30,30 L-14,26Z M16,10 L30,30 L14,26Z" fill="${c.accent}" stroke="${c.line}"/>`,
    crown: (c) => `<path d="M-40,24 L-44,-22 L-20,0 L0,-34 L20,0 L44,-22 L40,24Z" fill="${c.warm}" stroke="${c.line}" stroke-linejoin="round"/><rect x="-40" y="24" width="80" height="12" rx="3" fill="${c.accent}" stroke="${c.line}"/>`,
    flag: (c) => `<line x1="-30" y1="-42" x2="-30" y2="44" stroke="${c.line}" stroke-width="7" stroke-linecap="round"/><path d="M-30,-40 Q0,-50 34,-36 V0 Q0,-12 -30,-2Z" fill="${c.accent}" stroke="${c.line}"/>`,
    pin: (c) => `<path d="M0,44 C-8,24 -32,8 -32,-12 A32,32 0 1,1 32,-12 C32,8 8,24 0,44Z" fill="${c.accent}" stroke="${c.line}"/><circle cy="-12" r="12" fill="#fff" stroke="${c.line}"/>`,
    fire: (c) => `<path d="M0,44 C-30,44 -36,16 -24,-6 C-18,6 -10,8 -10,8 C-14,-14 0,-34 6,-44 C8,-24 34,-12 30,16 C28,34 16,44 0,44Z" fill="${c.accent}" stroke="${c.line}"/><path d="M0,40 C-12,40 -16,26 -8,14 C-4,22 4,20 4,8 C14,18 16,40 0,40Z" fill="${c.warm}"/>`,
    buddy: (c) => `<g class="arm-l"><line x1="-30" y1="6" x2="-48" y2="-12" stroke="${c.line}" stroke-width="7" stroke-linecap="round"/></g><g class="arm-r"><line x1="30" y1="6" x2="48" y2="-12" stroke="${c.line}" stroke-width="7" stroke-linecap="round"/></g><path d="M-32,40 C-38,0 -30,-36 0,-36 C30,-36 38,0 32,40Z" fill="${c.accent2}" stroke="${c.line}"/><ellipse cx="-14" cy="16" rx="6" ry="4" fill="${hexA(c.accent, 0.5)}"/><ellipse cx="14" cy="16" rx="6" ry="4" fill="${hexA(c.accent, 0.5)}"/>`,
  };

  function faceSvg(c, cy = -2, scale = 1) {
    return `<g class="face" transform="translate(0,${cy}) scale(${scale})"><g class="eyes"><ellipse cx="-10" cy="-4" rx="4" ry="5.5" fill="${c.line}"/><ellipse cx="10" cy="-4" rx="4" ry="5.5" fill="${c.line}"/></g><path d="M-9,8 Q0,16 9,8" fill="none" stroke="${c.line}" stroke-width="3.5" stroke-linecap="round"/></g>`;
  }

  function iconSvg(name, st, opts = {}) {
    const c = { ...st.colors };
    if (opts.color) c.accent = c.accent2 = opts.color;
    const wantsFace = opts.face ?? name === 'buddy';
    const draw = name === 'moon' && wantsFace ? ICONS.moonFull : ICONS[name];
    if (!draw) return null;
    const sw = Math.max(2.5, st.outline || 3);
    const face = wantsFace ? faceSvg(c, name === 'buddy' ? -6 : name === 'cloud' ? 2 : 0, name === 'buddy' ? 1.2 : 1) : '';
    return `<svg viewBox="-56 -56 112 112" width="100%" height="100%" style="overflow:visible" stroke-width="${sw}">${draw(c)}${face}</svg>`;
  }

  function animateIcon(node, name, t) {
    const eyes = node.querySelector('.eyes');
    if (eyes) {
      const blink = (t % 3.1) < 0.12;
      eyes.setAttribute('transform', blink ? 'translate(0,-4) scale(1,0.12) translate(0,4)' : '');
    }
    if (name === 'sun') node.querySelector('.rays')?.setAttribute('transform', `rotate(${t * 18})`);
    if (name === 'clock') node.querySelector('.hand')?.setAttribute('transform', `rotate(${t * 120})`);
    if (name === 'rocket') node.querySelector('.flame')?.setAttribute('transform', `translate(0,28) scale(1,${1 + Math.sin(t * 30) * 0.25}) translate(0,-28)`);
    if (name === 'buddy') {
      node.querySelector('.arm-r')?.setAttribute('transform', `rotate(${Math.sin(t * 7) * 18} 30 6)`);
      node.querySelector('.arm-l')?.setAttribute('transform', `rotate(${Math.sin(t * 3) * 6} -30 6)`);
    }
  }

  // ---------------------------------------------------------------- engine

  function createEngine(stage, spec, styles, opts = {}) {
    const fmt = FORMATS[spec.format || '9:16'] || FORMATS['9:16'];
    const W = fmt[0], H = fmt[1];
    const U = Math.min(W, H) / 100;
    const P = H > W; // portrait
    const st = resolveStyle(spec.style, styles, opts.styleId);
    const C = st.colors;
    const motion = { ...(MOTION[st.motion] || MOTION.smooth) };
    const color = (v, fallback) => {
      if (!v) return fallback;
      if (v[0] === '@') return C[v.slice(1)] || fallback;
      return v;
    };
    const darkBg = luminance(C.bg) < 0.3;
    const meta = spec.meta || {};
    const locale = meta.locale || 'en-US';

    stage.innerHTML = '';
    Object.assign(stage.style, {
      position: 'relative', width: W + 'px', height: H + 'px', overflow: 'hidden',
      background: C.bg, color: C.ink, fontFamily: `'${st.fonts.body}', 'Inter', sans-serif`,
    });

    // ---- easing / enter helpers
    function ep(lt, at, dur) {
      let p = clamp((lt - at) / (dur || motion.dur));
      if (motion.steps) p = Math.floor(p * motion.steps) / motion.steps;
      return { p, e: p <= 0 ? 0 : p >= 1 ? 1 : motion.ease(p) };
    }

    function enterTf(kind, e, p, k = 1) {
      const d = U * k;
      const o = clamp(p * 2.5);
      switch (kind) {
        case 'none': return { tf: '', o: 1 };
        case 'fade': return { tf: '', o: clamp(p * 1.4) };
        case 'rise': return { tf: `translateY(${(1 - e) * 8 * d}px)`, o };
        case 'drop': return { tf: `translateY(${-(1 - e) * 40 * d}px)`, o };
        case 'slide-left': return { tf: `translateX(${-(1 - e) * 60 * d}px)`, o };
        case 'slide-right': return { tf: `translateX(${(1 - e) * 60 * d}px)`, o };
        case 'zoom': return { tf: `scale(${lerp(2.2, 1, e)})`, o };
        case 'spin': return { tf: `rotate(${(1 - e) * -200}deg) scale(${e})`, o };
        case 'slam': return { tf: `scale(${lerp(2.6, 1, e)}) rotate(${(1 - e) * -6}deg)`, o: clamp(p * 4) };
        case 'pop':
        default: return { tf: `scale(${Math.max(0, e)})`, o };
      }
    }

    function loopTf(kind, t, amt = 1) {
      switch (kind) {
        case 'float': return `translateY(${Math.sin(t * 2.1) * 1.4 * U * amt}px)`;
        case 'bob': return `translateY(${Math.abs(Math.sin(t * 4)) * -2 * U * amt}px)`;
        case 'spin': return `rotate(${t * 40 * amt}deg)`;
        case 'pulse': return `scale(${1 + Math.sin(t * 5) * 0.05 * amt})`;
        case 'wiggle': return `rotate(${Math.sin(t * 7) * 6 * amt}deg)`;
        case 'sway': return `rotate(${Math.sin(t * 1.6) * 4 * amt}deg)`;
        case 'shake': return `translateX(${Math.sin(t * 45) * 0.5 * U * amt}px)`;
        default: return '';
      }
    }

    const wob = (t, seed) => (motion.wobble ? `rotate(${Math.sin(t * 2.3 + seed) * 1.2}deg)` : '');

    function applyCard(el, fill, opts2 = {}) {
      Object.assign(el.style, {
        background: fill || C.card,
        borderRadius: (opts2.radius ?? st.radius) + 'px',
        border: st.outline ? `${st.outline}px solid ${opts2.line || C.line}` : 'none',
        boxShadow: opts2.noShadow ? 'none' : shadowCss(st, U),
      });
    }

    const caseT = (s) => (st.titleCase === 'uppercase' ? String(s).toUpperCase() : String(s));

    // Word-split text block. Returns { el, words: [{el, hl}] }.
    function textBlock(parent, text, o = {}) {
      const el = mk('div', parent, 'mav-text', {
        fontFamily: `'${o.font || st.fonts.display}', sans-serif`,
        fontSize: (o.size || 10) * U + 'px',
        fontWeight: o.weight || 800,
        lineHeight: o.lh || 1.08,
        textAlign: o.align || 'center',
        color: o.color || C.ink,
        maxWidth: (o.maxW || 0.86) * W + 'px',
        letterSpacing: o.ls || (st.titleCase === 'uppercase' ? '0.01em' : '-0.01em'),
        transform: st.titleSkew && o.skew !== false ? `skewX(${st.titleSkew}deg)` : '',
      });
      const hl = new Set((o.highlight || []).map(normWord));
      const words = [];
      const parts = caseT(text).split(/(\s+)/);
      for (const part of parts) {
        if (!part) continue;
        if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(' ')); continue; }
        const isHl = hl.has(normWord(part));
        const w = mk('span', el, 'mav-w', { display: 'inline-block', whiteSpace: 'pre', position: 'relative' });
        if (st.titleEffect === 'ransom' && !o.font && (o.size || 10) >= 5) ransomWord(w, part, isHl, words.length);
        else w.textContent = part;
        if (isHl && st.titleEffect !== 'ransom') styleHighlight(w);
        words.push({ el: w, hl: isHl });
      }
      return { el, words };
    }

    // Cut-out letters on paper scraps, each slightly rotated (style titleEffect: "ransom").
    function ransomWord(w, word, isHl, seed) {
      const r = rng(seed * 31 + word.length * 7 + 3);
      const papers = isHl ? [C.accent, C.accent3, C.warm] : [C.card, '#FFFFFF', C.bg2, C.warm];
      [...word].forEach((ch) => {
        const bg = papers[Math.floor(r() * papers.length)];
        mk('span', w, '', {
          display: 'inline-block', padding: '0 0.08em', margin: '0 0.015em', background: bg,
          color: luminance(bg) > 0.5 ? C.ink : '#FFFFFF', transform: `rotate(${(r() - 0.5) * 12}deg) translateY(${(r() - 0.5) * 0.08}em)`,
          fontFamily: r() < 0.5 ? `'${st.fonts.display}'` : 'Georgia, serif', fontWeight: r() < 0.5 ? 900 : 700,
          boxShadow: `0.04em 0.05em 0 ${hexA('#000000', 0.25)}`,
        }).textContent = ch;
      });
    }

    function styleHighlight(w) {
      const hlColor = C.accent;
      if (st.highlight === 'box') {
        Object.assign(w.style, { background: hlColor, color: luminance(hlColor) > 0.45 ? '#111' : '#fff', padding: '0 0.12em', borderRadius: Math.min(st.radius, 12) + 'px' });
      } else if (st.highlight === 'marker') {
        Object.assign(w.style, { color: C.ink, backgroundImage: `linear-gradient(${hexA(C.warm, 0.85)}, ${hexA(C.warm, 0.85)})`, backgroundRepeat: 'no-repeat', backgroundPosition: '0 88%', backgroundSize: '0% 38%', padding: '0 0.06em' });
        w.dataset.marker = '1';
      } else {
        Object.assign(w.style, { color: hlColor, textShadow: st.shadow === 'glow' ? `0 0 ${2 * U}px ${hexA(hlColor, 0.7)}` : '' });
      }
    }

    function animWords(words, lt, at, kind = 'pop', stagger) {
      const sg = stagger ?? motion.stagger;
      words.forEach((w, i) => {
        const { p, e } = ep(lt, at + i * sg);
        const { tf, o } = enterTf(kind, e, p, 0.6);
        w.el.style.transform = tf;
        w.el.style.opacity = o;
        if (w.el.dataset.marker) {
          const m = ep(lt, at + i * sg + 0.35, 0.45).e;
          w.el.style.backgroundSize = `${clamp(m) * 100}% 38%`;
        }
      });
    }

    function fitText(el, maxW, maxH, minSize) {
      let fs = parseFloat(el.style.fontSize);
      const min = minSize || 3.2 * U;
      el.style.maxWidth = maxW + 'px';
      for (let i = 0; i < 40 && fs > min; i++) {
        if (el.scrollWidth <= maxW + 1 && el.offsetHeight <= maxH) break;
        fs *= 0.94;
        el.style.fontSize = fs + 'px';
      }
      return fs;
    }

    function place(el, x, y, anchor = 'center') {
      const tx = anchor === 'left' ? '0' : anchor === 'right' ? '-100%' : '-50%';
      Object.assign(el.style, { position: 'absolute', left: x * W + 'px', top: y * H + 'px' });
      if (!el.style.width) el.style.width = 'max-content';
      if (!el.style.maxWidth) el.style.maxWidth = 0.92 * W + 'px';
      el.dataset.base = `translate(${tx},-50%)`;
      el.style.transform = el.dataset.base;
    }

    function setTf(el, ...tfs) {
      el.style.transform = [el.dataset.base || '', ...tfs].filter(Boolean).join(' ');
    }

    function visual(parent, v, sizeU) {
      // v: icon name | emoji | {icon}|{emoji}|{src}
      const box = mk('div', parent, 'mav-visual', { width: sizeU * U + 'px', height: sizeU * U + 'px', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' });
      const spec2 = typeof v === 'string' ? (ICONS[v] ? { icon: v } : isEmoji(v) ? { emoji: v } : { text: v }) : v || {};
      if (spec2.icon && ICONS[spec2.icon]) {
        box.innerHTML = iconSvg(spec2.icon, st, { face: spec2.face, color: color(spec2.color) });
        box.dataset.icon = spec2.icon;
      } else if (spec2.src) {
        mk('img', box, '', { width: '100%', height: '100%', objectFit: spec2.fit || 'contain', borderRadius: spec2.round ? '50%' : '0' }).src = spec2.src;
      } else if (spec2.emoji) {
        box.textContent = spec2.emoji;
        Object.assign(box.style, { fontSize: sizeU * 0.82 * U + 'px', lineHeight: 1, fontFamily: "'Noto Color Emoji','Apple Color Emoji','Segoe UI Emoji',sans-serif" });
      } else if (spec2.text) {
        box.textContent = spec2.text;
        Object.assign(box.style, { fontFamily: `'${st.fonts.display}'`, fontWeight: 800, fontSize: sizeU * 0.6 * U + 'px', color: C.accent });
      }
      return box;
    }

    // ---- props: free-placed illustration elements, available on every scene
    function buildProps(root, svgLayer, props, scene) {
      const items = [];
      (props || []).forEach((pr, idx) => {
        const at = pr.at ?? 0.2 + idx * 0.15;
        const extKey = Object.keys(EXT_PROPS).find((k) => pr[k] != null);
        if (extKey) {
          items.push({ kind: 'ext', update: EXT_PROPS[extKey](ctx, root, pr, { at, scene, index: idx }) });
          return;
        }
        if (pr.shape === 'wave' || pr.shape === 'arrow' || pr.shape === 'line') {
          const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          svgLayer.appendChild(g);
          const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          g.appendChild(path);
          const col = color(pr.color, C.accent);
          path.setAttribute('fill', 'none');
          path.setAttribute('stroke', col);
          path.setAttribute('stroke-width', (pr.stroke || 1.1) * U);
          path.setAttribute('stroke-linecap', 'round');
          path.setAttribute('stroke-linejoin', 'round');
          if (pr.dashed) path.setAttribute('stroke-dasharray', `${2 * U} ${1.6 * U}`);
          if (st.shadow === 'glow') path.style.filter = `drop-shadow(0 0 ${U}px ${col})`;
          let head = null;
          if (pr.shape === 'arrow') {
            head = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            head.setAttribute('fill', col);
            g.appendChild(head);
          }
          let label = null;
          if (pr.label) {
            label = mk('div', root, 'mav-plabel', { position: 'absolute', fontFamily: `'${st.fonts.display}'`, fontWeight: 800, fontSize: (pr.labelSize || 4.2) * U + 'px', color: col, whiteSpace: 'nowrap', textShadow: darkBg ? 'none' : `0 2px 0 ${C.bg}` });
            label.textContent = caseT(pr.label);
          }
          items.push({ pr, at, g, path, head, label, kind: pr.shape });
          return;
        }
        const wrap = mk('div', root, 'mav-prop', { position: 'absolute', zIndex: pr.z ?? 1 });
        const sizeU = pr.size ?? 18;
        let inner;
        if (pr.shape === 'circle' || pr.shape === 'rect' || pr.shape === 'burst') {
          inner = mk('div', wrap, '', { width: sizeU * U + 'px', height: (pr.h ?? sizeU) * U + 'px' });
          if (pr.shape === 'burst') {
            const col = color(pr.color, C.warm);
            const pts = [];
            for (let i = 0; i < 24; i++) { const r = i % 2 ? 36 : 50; const a = (i / 24) * Math.PI * 2; pts.push(`${50 + Math.cos(a) * r}% ${50 + Math.sin(a) * r}%`); }
            Object.assign(inner.style, { background: col, clipPath: `polygon(${pts.join(',')})` });
          } else {
            Object.assign(inner.style, {
              background: color(pr.color, C.accent),
              borderRadius: pr.shape === 'circle' ? '50%' : (pr.radius ?? st.radius) + 'px',
              border: pr.outline === false || !st.outline ? 'none' : `${st.outline}px solid ${C.line}`,
              opacity: pr.opacity ?? 1,
            });
          }
        } else if (pr.shape === 'text') {
          inner = mk('div', wrap, '', { fontFamily: `'${st.fonts.display}'`, fontWeight: pr.weight || 800, fontSize: (pr.size || 6) * U + 'px', color: color(pr.color, C.ink), whiteSpace: 'nowrap', textAlign: 'center' });
          inner.textContent = caseT(pr.text || '');
        } else {
          inner = visual(wrap, pr.icon ? { icon: pr.icon, face: pr.face, color: pr.color } : pr.emoji ? { emoji: pr.emoji } : pr.src ? { src: pr.src, round: pr.round } : '', sizeU);
          if (st.shadow === 'glow' && pr.icon) inner.style.filter = `drop-shadow(0 0 ${1.2 * U}px ${hexA(C.accent, 0.5)})`;
        }
        if (pr.flip) inner.style.transform = 'scaleX(-1)';
        place(wrap, pr.x ?? 0.5, pr.y ?? 0.5);
        if (pr.rotate) wrap.dataset.base += ` rotate(${pr.rotate}deg)`;
        items.push({ pr, at, wrap, inner, kind: 'el', seed: idx * 1.7 });
      });

      return function update(lt) {
        for (const it of items) {
          if (it.kind === 'ext') { it.update(lt); continue; }
          const pr = it.pr;
          if (it.kind === 'el') {
            const { p, e } = ep(lt, it.at, pr.enterDur);
            const en = enterTf(pr.enter || 'pop', e, p);
            let x = pr.x ?? 0.5, y = pr.y ?? 0.5;
            if (pr.moveTo) {
              const m = Ease.inOutCubic(clamp((lt - (pr.moveTo.at ?? it.at + 0.6)) / (pr.moveTo.dur || 1.2)));
              x = lerp(x, pr.moveTo.x ?? x, m);
              y = lerp(y, pr.moveTo.y ?? y, m);
              it.wrap.style.left = x * W + 'px';
              it.wrap.style.top = y * H + 'px';
            }
            let out = 1;
            if (pr.exitAt != null) out = 1 - clamp((lt - pr.exitAt) / 0.35);
            setTf(it.wrap, en.tf, p >= 1 ? loopTf(pr.loop || 'none', lt, pr.loopAmt || 1) : '', wob(lt, it.seed));
            it.wrap.style.opacity = en.o * out * (pr.shape ? 1 : pr.opacity ?? 1);
            if (it.inner.dataset.icon) animateIcon(it.inner, it.inner.dataset.icon, lt);
          } else {
            const p = clamp((lt - it.at) / (pr.dur || 1.0));
            const pe = Ease.outCubic(p);
            it.g.style.opacity = p > 0 ? 1 : 0;
            if (it.kind === 'wave') {
              const x0 = (pr.x ?? 0.1) * W, y0 = (pr.y ?? 0.5) * H;
              const width = (pr.width ?? 60) * U * pe;
              const amp = (pr.amplitude ?? 4) * U, lam = (pr.wavelength ?? 18) * U;
              const phase = lt * (pr.speed ?? 1.5) * Math.PI * 2;
              let d = '';
              const n = Math.max(2, Math.ceil(width / 6));
              for (let i = 0; i <= n; i++) {
                const xx = (i / n) * width;
                const yy = y0 + Math.sin((xx / lam) * Math.PI * 2 - phase) * amp;
                d += (i ? 'L' : 'M') + (x0 + xx).toFixed(1) + ',' + yy.toFixed(1);
              }
              it.path.setAttribute('d', p > 0 ? d : '');
              if (it.label) {
                Object.assign(it.label.style, { left: x0 + width + 2 * U + 'px', top: y0 + 'px', transform: 'translateY(-50%)', opacity: clamp((p - 0.6) * 3) });
              }
            } else {
              const [ax, ay] = pr.from || [0.2, 0.5];
              const [bx, by] = pr.to || [0.8, 0.5];
              const Ax = ax * W, Ay = ay * H, Bx = lerp(Ax, bx * W, pe), By = lerp(Ay, by * H, pe);
              let d = `M${Ax},${Ay} L${Bx},${By}`;
              if (pr.curve) {
                const mx = (Ax + bx * W) / 2 + pr.curve * U, my = (Ay + by * H) / 2 - pr.curve * U;
                const qx = lerp(Ax, mx, pe), qy = lerp(Ay, my, pe);
                d = `M${Ax},${Ay} Q${qx},${qy} ${Bx},${By}`;
              }
              it.path.setAttribute('d', p > 0 ? d : '');
              if (it.head) {
                const ang = Math.atan2(by * H - Ay, bx * W - Ax);
                const s = (pr.headSize || 3.2) * U;
                const h1 = [Bx - Math.cos(ang - 0.5) * s, By - Math.sin(ang - 0.5) * s];
                const h2 = [Bx - Math.cos(ang + 0.5) * s, By - Math.sin(ang + 0.5) * s];
                it.head.setAttribute('d', p > 0.05 ? `M${Bx},${By} L${h1} L${h2}Z` : '');
              }
              if (it.label) Object.assign(it.label.style, { left: bx * W + 'px', top: by * H - 3.5 * U + 'px', transform: 'translate(-50%,-50%)', opacity: clamp((p - 0.7) * 4) });
            }
            if (pr.exitAt != null) it.g.style.opacity = 1 - clamp((lt - pr.exitAt) / 0.35);
          }
        }
      };
    }

    // Region helpers so layouts adapt to portrait / landscape.
    const R = P
      ? { titleY: 0.15, midY: 0.44, capY: 0.79, contentTop: 0.25, contentBottom: 0.7 }
      : { titleY: 0.14, midY: 0.5, capY: 0.88, contentTop: 0.27, contentBottom: 0.8 };

    function sceneTitle(root, text, lt0 = 0.05, o = {}) {
      if (!text) return null;
      const tb = textBlock(root, text, { size: o.size || (P ? 7.4 : 6.4), highlight: o.highlight, maxW: 0.88 });
      place(tb.el, 0.5, o.y ?? R.titleY);
      fitText(tb.el, 0.88 * W, (P ? 0.16 : 0.18) * H);
      return (lt) => animWords(tb.words, lt, lt0, o.enter || 'rise');
    }

    function autoTimes(n, dur, start = 0.5, endFrac = 0.62) {
      const end = Math.max(start + 0.4, dur * endFrac);
      return [...Array(n)].map((_, i) => (n <= 1 ? start : start + (i * (end - start)) / (n - 1)));
    }

    function numberFmt(v, decimals = 0) {
      return new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(v);
    }

    // ---------------------------------------------------------------- scene types
    const SCENES = {
      hook(root, s) {
        const ups = [];
        const group = mk('div', root, '', { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2.4 * U + 'px' });
        let kick = null;
        if (s.kicker) {
          kick = mk('div', group, '', { fontFamily: `'${st.fonts.body}'`, fontWeight: 700, fontSize: (P ? 4.4 : 3.6) * U + 'px', padding: `${0.8 * U}px ${2.6 * U}px`, color: luminance(C.accent) > 0.5 ? '#111' : '#fff', whiteSpace: 'nowrap' });
          kick.textContent = caseT(s.kicker);
          applyCard(kick, C.accent, { radius: 999 });
        }
        const tb = textBlock(group, s.title, { size: s.size || (P ? 12.5 : 10), highlight: s.highlight, maxW: 0.88 });
        let sub = null;
        if (s.sub) {
          sub = textBlock(group, s.sub, { size: P ? 4.6 : 3.8, weight: 600, font: st.fonts.body, color: C.muted, maxW: 0.8 });
        }
        place(group, 0.5, s.y ?? (P ? 0.42 : 0.48));
        fitText(tb.el, 0.88 * W, (P ? 0.34 : 0.42) * H);
        ups.push((lt) => {
          if (kick) { const { p, e } = ep(lt, 0.05); const en = enterTf('pop', e, p); kick.style.transform = en.tf + ' ' + loopTf('wiggle', lt, 0.4); kick.style.opacity = en.o; }
          animWords(tb.words, lt, s.kicker ? 0.3 : 0.1, s.enter || 'pop');
          if (sub) animWords(sub.words, lt, 0.4 + tb.words.length * motion.stagger, 'rise', 0.03);
          group.style.transform = group.dataset.base + ' ' + `scale(${1 + lt * 0.012})`;
        });
        return ups;
      },

      illustration(root, s) {
        const ups = [];
        const t = sceneTitle(root, s.title, 0.05, { highlight: s.highlight });
        if (t) ups.push(t);
        if (s.note) {
          const card = mk('div', root, '', { padding: `${1.8 * U}px ${3 * U}px`, maxWidth: 0.84 * W + 'px' });
          applyCard(card);
          const tb = textBlock(card, s.note, { size: P ? 4.6 : 3.8, weight: 700, font: st.fonts.body, highlight: s.highlight, skew: false });
          place(card, 0.5, s.noteY ?? (P ? 0.66 : 0.78));
          const at = s.noteAt ?? Math.min(2, s.duration * 0.45);
          ups.push((lt) => { const { p, e } = ep(lt, at); const en = enterTf('rise', e, p); setTf(card, en.tf); card.style.opacity = en.o; animWords(tb.words, lt, at + 0.1, 'fade', 0.03); });
        }
        return ups;
      },

      bigNumber(root, s) {
        const ups = [];
        const t = sceneTitle(root, s.title, 0.05, { highlight: s.highlight });
        if (t) ups.push(t);
        const cy = s.y ?? (P ? 0.43 : 0.5);
        const ringSize = (P ? 58 : 52) * U;
        const ring = mk('div', root, '', { width: ringSize + 'px', height: ringSize + 'px' }, `<svg viewBox="0 0 100 100" width="100%" height="100%"><circle cx="50" cy="50" r="44" fill="${hexA(C.accent2, darkBg ? 0.12 : 0.14)}" stroke="none"/><circle class="arc" cx="50" cy="50" r="44" fill="none" stroke="${C.accent2}" stroke-width="3.2" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90 50 50)"/></svg>`);
        place(ring, 0.5, cy);
        const arc = ring.querySelector('.arc');
        const num = mk('div', root, '', { fontFamily: `'${st.fonts.display}'`, fontWeight: 800, fontSize: (s.size || (P ? 24 : 22)) * U + 'px', lineHeight: 1, color: C.accent, whiteSpace: 'nowrap', textShadow: st.shadow === 'hard' || st.shadow === 'brutal' ? `${0.6 * U}px ${0.6 * U}px 0 ${C.line}` : st.shadow === 'glow' ? `0 0 ${3 * U}px ${hexA(C.accent, 0.6)}` : 'none', transform: st.titleSkew ? `skewX(${st.titleSkew}deg)` : '' });
        place(num, 0.5, cy);
        num.textContent = `${s.prefix || ''}${numberFmt(s.value, s.decimals ?? (String(s.value).split('.')[1] || '').length)}${s.suffix || ''}`;
        fitText(num, ringSize * 0.76, ringSize * 0.6, 6 * U);
        const label = textBlock(root, s.label || '', { size: P ? 5 : 4, weight: 700, font: st.fonts.body, maxW: 0.8, highlight: s.highlight, skew: false });
        place(label.el, 0.5, cy + ringSize / H / 2 + (P ? 0.06 : 0.09));
        fitText(label.el, 0.8 * W, 0.12 * H);
        const decimals = s.decimals ?? (String(s.value).split('.')[1] || '').length;
        const countDur = s.countDur ?? Math.min(1.8, s.duration * 0.5);
        const vu = visualUnit(s.icon);
        function visualUnit(icon) {
          if (!icon) return null;
          const v = mk('div', root, '');
          visual(v, icon, P ? 16 : 14);
          place(v, P ? 0.5 : 0.22, P ? cy - ringSize / H / 2 : cy);
          v.style.zIndex = 3;
          return v;
        }
        ups.push((lt) => {
          const { p, e } = ep(lt, 0.15, 0.6);
          setTf(ring, `scale(${e})`);
          ring.style.opacity = clamp(p * 2);
          const c = Ease.outCubic(clamp((lt - 0.25) / countDur));
          arc.setAttribute('stroke-dasharray', `${c * 100} 100`);
          const v = (s.from ?? 0) + (s.value - (s.from ?? 0)) * c;
          num.textContent = `${s.prefix || ''}${numberFmt(v, decimals)}${s.suffix || ''}`;
          const np = ep(lt, 0.2);
          setTf(num, enterTf('pop', np.e, np.p).tf, c >= 1 ? loopTf('pulse', lt, 0.5) : '');
          num.style.opacity = np.p > 0 ? 1 : 0;
          animWords(label.words, lt, 0.5 + countDur * 0.6, 'rise', 0.04);
          if (vu) { const q = ep(lt, 0.35); setTf(vu, enterTf('drop', q.e, q.p).tf, q.p >= 1 ? loopTf('float', lt) : ''); vu.style.opacity = q.p > 0 ? 1 : 0; vu.querySelector('[data-icon]') && animateIcon(vu.querySelector('[data-icon]'), vu.querySelector('[data-icon]').dataset.icon, lt); }
        });
        return ups;
      },

      list(root, s) { return listLike(root, s, { numbered: false }); },
      steps(root, s) { return listLike(root, s, { numbered: true, focus: true }); },

      compare(root, s) {
        const ups = [];
        const t = sceneTitle(root, s.title, 0.05, { highlight: s.highlight });
        if (t) ups.push(t);
        const items = s.items || [];
        const max = s.max ?? Math.max(...items.map((i) => i.value));
        const top = R.contentTop + 0.02, bottom = R.contentBottom;
        const rowH = Math.min((bottom - top) / items.length, P ? 0.13 : 0.16);
        const times = autoTimes(items.length, s.duration, 0.5, 0.45);
        const rows = items.map((it, i) => {
          const y = top + rowH * (i + 0.5) + ((bottom - top) - rowH * items.length) / 2;
          const row = mk('div', root, '', { width: 0.86 * W + 'px', display: 'flex', flexDirection: 'column', gap: 0.8 * U + 'px' });
          place(row, 0.5, y);
          const head = mk('div', row, '', { display: 'flex', alignItems: 'center', gap: 1.6 * U + 'px', fontFamily: `'${st.fonts.body}'`, fontWeight: 800, fontSize: (P ? 4.4 : 3.4) * U + 'px' });
          if (it.icon || it.emoji) visual(head, it.icon || it.emoji, P ? 7 : 5.5);
          mk('div', head, '', { flex: 1 }).textContent = caseT(it.label);
          const val = mk('div', head, '', { color: color(it.color, C.accent), fontFamily: `'${st.fonts.display}'` });
          const track = mk('div', row, '', { height: (P ? 4.2 : 3.4) * U + 'px', borderRadius: Math.min(st.radius, 2.1 * U) + 'px', background: hexA(C.ink, 0.08), overflow: 'hidden', border: st.outline ? `${Math.max(2, st.outline - 2)}px solid ${C.line}` : 'none' });
          const bar = mk('div', track, '', { height: '100%', width: '0%', background: color(it.color, [C.accent, C.accent2, C.accent3, C.warm][i % 4]), borderRadius: 'inherit' });
          return { row, bar, val, it, at: times[i] };
        });
        const decimals = s.decimals ?? 0;
        ups.push((lt) => rows.forEach((r) => {
          const { p, e } = ep(lt, r.at);
          const en = enterTf('slide-left', e, p, 0.5);
          setTf(r.row, en.tf);
          r.row.style.opacity = en.o;
          const g = Ease.outCubic(clamp((lt - r.at - 0.2) / 1.0));
          r.bar.style.width = (r.it.value / max) * 100 * g + '%';
          r.val.textContent = `${numberFmt(r.it.value * g, decimals)}${s.unit || r.it.unit || ''}`;
        }));
        return ups;
      },

      chart(root, s) {
        const ups = [];
        const t = sceneTitle(root, s.title, 0.05, { highlight: s.highlight });
        if (t) ups.push(t);
        const items = s.items || [];
        const max = s.max ?? Math.max(...items.map((i) => i.value)) * 1.08;
        const area = { x: 0.08, w: 0.84, top: R.contentTop + 0.04, bottom: R.contentBottom };
        const box = mk('div', root, '', { position: 'absolute', left: area.x * W + 'px', top: area.top * H + 'px', width: area.w * W + 'px', height: (area.bottom - area.top) * H + 'px', borderBottom: `${Math.max(3, st.outline)}px solid ${C.ink}` });
        const n = items.length;
        const gap = 0.22;
        const bw = (area.w * W) / (n + (n + 1) * gap);
        const times = autoTimes(n, s.duration, 0.4, 0.4);
        const decimals = s.decimals ?? 0;
        const bars = items.map((it, i) => {
          const left = bw * gap + i * bw * (1 + gap);
          const isHi = s.highlightIndex === i || it.highlight;
          const col = color(it.color, isHi ? C.accent : (s.highlightIndex != null ? C.muted : [C.accent3, C.accent2, C.accent, C.warm][i % 4]));
          const bar = mk('div', box, '', { position: 'absolute', bottom: 0, left: left + 'px', width: bw + 'px', height: '0px', background: col, borderRadius: `${Math.min(st.radius, bw / 3)}px ${Math.min(st.radius, bw / 3)}px 0 0`, border: st.outline ? `${st.outline}px solid ${C.line}` : 'none', borderBottom: 'none', boxShadow: st.shadow === 'glow' ? `0 0 ${2 * U}px ${hexA(col, 0.6)}` : 'none' });
          const val = mk('div', box, '', { position: 'absolute', left: left + bw / 2 + 'px', transform: 'translateX(-50%)', fontFamily: `'${st.fonts.display}'`, fontWeight: 800, fontSize: Math.min(bw * 0.42, (P ? 5 : 4) * U) + 'px', color: isHi ? C.accent : C.ink, whiteSpace: 'nowrap' });
          const lab = mk('div', box, '', { position: 'absolute', top: '100%', marginTop: 1.2 * U + 'px', left: left + bw / 2 + 'px', transform: 'translateX(-50%)', fontFamily: `'${st.fonts.body}'`, fontWeight: 700, fontSize: Math.min(bw * 0.3, (P ? 3.6 : 3) * U) + 'px', textAlign: 'center', width: bw * 1.3 + 'px', lineHeight: 1.1 });
          lab.textContent = caseT(it.label);
          return { bar, val, lab, it, at: times[i] };
        });
        const hpx = (area.bottom - area.top) * H;
        ups.push((lt) => bars.forEach((b) => {
          const g = ep(lt, b.at, 0.9);
          const h = (b.it.value / max) * hpx * Math.max(0, g.e);
          b.bar.style.height = h + 'px';
          b.val.style.bottom = h + 1 * U + 'px';
          b.val.textContent = `${s.prefix || ''}${numberFmt(b.it.value * clamp(g.e), decimals)}${s.unit || ''}`;
          b.val.style.opacity = clamp(g.p * 3);
          b.lab.style.opacity = clamp((lt - b.at + 0.2) * 3);
        }));
        return ups;
      },

      timeline(root, s) {
        const ups = [];
        const t = sceneTitle(root, s.title, 0.05, { highlight: s.highlight });
        if (t) ups.push(t);
        const ev = s.events || [];
        const times = autoTimes(ev.length, s.duration, 0.5, 0.7);
        const top = R.contentTop + 0.01, bottom = R.contentBottom + 0.02;
        const line = mk('div', root, '', { position: 'absolute', background: C.ink, borderRadius: '99px' });
        const nodes = ev.map((e, i) => {
          const f = ev.length === 1 ? 0.5 : i / (ev.length - 1);
          const node = mk('div', root, '', { display: 'flex', alignItems: 'center', gap: 2 * U + 'px' });
          const dot = mk('div', node, '', { width: 4.2 * U + 'px', height: 4.2 * U + 'px', borderRadius: '50%', background: color(e.color, C.accent), border: `${Math.max(3, st.outline)}px solid ${C.line}`, flex: 'none' });
          const card = mk('div', node, '', { padding: `${1.2 * U}px ${2.2 * U}px`, maxWidth: (P ? 0.66 : 0.19) * W + 'px' });
          applyCard(card);
          if (e.icon) { const v = visual(card, e.icon, P ? 7 : 6); v.style.float = 'right'; v.style.marginLeft = U + 'px'; }
          mk('div', card, '', { fontFamily: `'${st.fonts.display}'`, fontWeight: 800, fontSize: (P ? 5.2 : 4) * U + 'px', color: color(e.color, C.accent), lineHeight: 1.05 }).textContent = caseT(e.year || e.label || '');
          mk('div', card, '', { fontFamily: `'${st.fonts.body}'`, fontWeight: 600, fontSize: (P ? 3.7 : 2.9) * U + 'px', lineHeight: 1.2, marginTop: 0.4 * U + 'px' }).textContent = e.text || '';
          if (P) {
            place(node, 0.14, lerp(top + 0.04, bottom - 0.04, f), 'left');
            node.dataset.base = 'translate(-2.1%,-50%)';
          } else {
            node.style.flexDirection = 'column';
            place(node, lerp(0.15, 0.85, f), 0.5);
            node.dataset.base = 'translate(-50%,-14%)';
          }
          return { node, at: times[i] };
        });
        if (P) Object.assign(line.style, { left: 0.14 * W + 2.1 * U - 0.4 * U + 'px', top: top * H + 'px', width: 0.8 * U + 'px' });
        else Object.assign(line.style, { top: 0.5 * H + 2.1 * U - 0.4 * U + 'px', left: 0.1 * W + 'px', height: 0.8 * U + 'px' });
        ups.push((lt) => {
          const g = Ease.inOutCubic(clamp((lt - 0.3) / (times[times.length - 1] || 1)));
          if (P) line.style.height = (bottom - top) * H * g + 'px';
          else line.style.width = 0.8 * W * g + 'px';
          nodes.forEach((n) => { const { p, e } = ep(lt, n.at); const en = enterTf(P ? 'slide-right' : 'rise', e, p, 0.3); setTf(n.node, en.tf); n.node.style.opacity = en.o; });
        });
        return ups;
      },

      versus(root, s) {
        const ups = [];
        const t = sceneTitle(root, s.title, 0.05, { highlight: s.highlight });
        if (t) ups.push(t);
        const sides = [s.a || {}, s.b || {}];
        const colY = P ? 0.36 : 0.5;
        const cols = sides.map((sd, i) => {
          const col = mk('div', root, '', { width: (P ? 0.4 : 0.34) * W + 'px', padding: `${2.4 * U}px ${1.6 * U}px`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.4 * U + 'px', textAlign: 'center' });
          applyCard(col, color(sd.color, i ? C.accent : C.accent2));
          const fg = luminance(color(sd.color, i ? C.accent : C.accent2)) > 0.45 ? '#111' : '#fff';
          if (sd.icon) visual(col, sd.icon, P ? 20 : 18);
          mk('div', col, '', { fontFamily: `'${st.fonts.display}'`, fontWeight: 800, fontSize: (P ? 6.2 : 5.2) * U + 'px', color: fg, lineHeight: 1.05 }).textContent = caseT(sd.name || '');
          if (sd.sub) mk('div', col, '', { fontFamily: `'${st.fonts.body}'`, fontWeight: 600, fontSize: (P ? 3.6 : 3) * U + 'px', color: fg, opacity: 0.85 }).textContent = sd.sub;
          (sd.points || []).forEach((pt) => mk('div', col, '', { fontFamily: `'${st.fonts.body}'`, fontWeight: 700, fontSize: (P ? 3.6 : 3) * U + 'px', color: fg }).textContent = '• ' + pt);
          place(col, i ? (P ? 0.73 : 0.72) : (P ? 0.27 : 0.28), colY + (P ? 0.08 : 0.04));
          return col;
        });
        const vs = mk('div', root, '', { width: 15 * U + 'px', height: 15 * U + 'px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: `'${st.fonts.display}'`, fontWeight: 900, fontSize: 6.4 * U + 'px', color: luminance(C.warm) > 0.45 ? '#111' : '#fff', zIndex: 3 });
        vs.textContent = 'VS';
        applyCard(vs, C.warm, { radius: 999 });
        place(vs, 0.5, colY + (P ? 0.08 : 0.04));
        const rows = (s.rows || []).map((r, i) => {
          const row = mk('div', root, '', { width: 0.86 * W + 'px', display: 'grid', gridTemplateColumns: '1fr 1.2fr 1fr', alignItems: 'center', padding: `${1 * U}px ${2 * U}px`, fontFamily: `'${st.fonts.body}'`, fontWeight: 700, fontSize: (P ? 3.8 : 3) * U + 'px', textAlign: 'center' });
          applyCard(row, C.card, { noShadow: true });
          const win = r.win;
          mk('div', row, '', { color: win === 'a' ? C.green : C.ink, fontWeight: 800 }).textContent = (r.a ?? '') + (win === 'a' ? ' ✓' : '');
          mk('div', row, '', { color: C.muted, fontSize: (P ? 3.2 : 2.6) * U + 'px' }).textContent = caseT(r.label || '');
          mk('div', row, '', { color: win === 'b' ? C.green : C.ink, fontWeight: 800 }).textContent = (r.b ?? '') + (win === 'b' ? ' ✓' : '');
          place(row, 0.5, (P ? 0.6 : 0.66) + i * (P ? 0.065 : 0.075));
          return row;
        });
        if (!P && rows.length) { cols.forEach((c) => { c.style.top = 0.38 * H + 'px'; }); vs.style.top = 0.38 * H + 'px'; }
        const rt = autoTimes(rows.length, s.duration, 1.3, 0.6);
        ups.push((lt) => {
          cols.forEach((c, i) => { const { p, e } = ep(lt, 0.2); const en = enterTf(i ? 'slide-right' : 'slide-left', e, p, 0.6); setTf(c, en.tf); c.style.opacity = en.o; });
          const v = ep(lt, 0.65); setTf(vs, enterTf('slam', v.e, v.p).tf, v.p >= 1 ? loopTf('pulse', lt) : ''); vs.style.opacity = v.p > 0 ? 1 : 0;
          rows.forEach((r, i) => { const { p, e } = ep(lt, rt[i]); const en = enterTf('rise', e, p); setTf(r, en.tf); r.style.opacity = en.o; });
        });
        return ups;
      },

      quote(root, s) {
        const ups = [];
        const mark = mk('div', root, '', { fontFamily: `'${st.fonts.display}'`, fontWeight: 900, fontSize: 40 * U + 'px', lineHeight: 1, color: hexA(C.accent, 0.9) });
        mark.textContent = '“';
        place(mark, 0.5, P ? 0.24 : 0.22);
        const tb = textBlock(root, s.text, { size: s.size || (P ? 7.4 : 6), weight: 700, highlight: s.highlight, maxW: 0.84, lh: 1.18 });
        place(tb.el, 0.5, P ? 0.44 : 0.5);
        fitText(tb.el, 0.84 * W, (P ? 0.32 : 0.42) * H);
        const by = mk('div', root, '', { fontFamily: `'${st.fonts.body}'`, fontWeight: 700, fontSize: (P ? 4.2 : 3.4) * U + 'px', color: C.muted, display: 'flex', alignItems: 'center', gap: 1.6 * U + 'px' });
        if (s.icon) visual(by, s.icon, 8);
        mk('span', by).textContent = s.author ? '~ ' + s.author : '';
        place(by, 0.5, P ? 0.64 : 0.76);
        ups.push((lt) => {
          const m = ep(lt, 0, 0.6); setTf(mark, enterTf('drop', m.e, m.p).tf); mark.style.opacity = m.p > 0 ? 1 : 0;
          animWords(tb.words, lt, 0.3, 'fade', Math.min(0.12, (s.duration * 0.5) / Math.max(1, tb.words.length)));
          const b = ep(lt, 0.4 + tb.words.length * 0.08); setTf(by, enterTf('rise', b.e, b.p).tf); by.style.opacity = b.p;
        });
        return ups;
      },

      mythFact(root, s) {
        const ups = [];
        const t = sceneTitle(root, s.title, 0.05, { highlight: s.highlight });
        if (t) ups.push(t);
        const cw = (P ? 0.84 : 0.6) * W, ch = (P ? 0.42 : 0.58) * H;
        const holder = mk('div', root, '', { width: cw + 'px', height: ch + 'px', perspective: 300 * U + 'px' });
        place(holder, 0.5, P ? 0.46 : 0.55);
        const flip = mk('div', holder, '', { position: 'relative', width: '100%', height: '100%', transformStyle: 'preserve-3d' });
        const faces = [
          { tag: s.mythLabel || 'MYTH', text: s.myth, col: C.accent, icon: 'cross' },
          { tag: s.factLabel || 'FACT', text: s.fact, col: C.green, icon: 'check' },
        ].map((f, i) => {
          const face = mk('div', flip, '', { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2.4 * U + 'px', padding: 4 * U + 'px', backfaceVisibility: 'hidden', transform: i ? 'rotateY(180deg)' : '' });
          applyCard(face);
          visual(face, f.icon, P ? 16 : 13);
          const tag = mk('div', face, '', { fontFamily: `'${st.fonts.display}'`, fontWeight: 900, fontSize: (P ? 7 : 5.6) * U + 'px', color: f.col, border: `${0.7 * U}px solid ${f.col}`, padding: `0 ${2 * U}px`, borderRadius: 1.4 * U + 'px', transform: 'rotate(-4deg)' });
          tag.textContent = f.tag;
          const tb = textBlock(face, f.text || '', { size: P ? 5.4 : 4.4, weight: 700, font: st.fonts.body, maxW: P ? 0.74 : 0.52, highlight: s.highlight, skew: false });
          fitText(tb.el, cw * 0.86, ch * 0.42);
          return { face, tb, tag };
        });
        const revealAt = s.revealAt ?? s.duration * 0.45;
        ups.push((lt) => {
          const a = ep(lt, 0.15); holder.style.opacity = a.p > 0 ? 1 : 0; setTf(holder, enterTf('pop', a.e, a.p).tf);
          const f = Ease.inOutCubic(clamp((lt - revealAt) / 0.7));
          flip.style.transform = `rotateY(${f * 180}deg) scale(${1 + Math.sin(f * Math.PI) * 0.06})`;
          animWords(faces[0].tb.words, lt, 0.4, 'fade', 0.03);
          animWords(faces[1].tb.words, lt, revealAt + 0.5, 'fade', 0.03);
          faces.forEach((fc, i) => { const sp = ep(lt, i ? revealAt + 0.35 : 0.3, 0.4); fc.tag.style.transform = `rotate(-4deg) scale(${lerp(2.2, 1, Ease.outBack(sp.p))})`; fc.tag.style.opacity = sp.p; });
        });
        return ups;
      },

      quiz(root, s) {
        const ups = [];
        const q = textBlock(root, s.question, { size: P ? 7 : 5.6, highlight: s.highlight, maxW: 0.88 });
        place(q.el, 0.5, P ? 0.17 : 0.16);
        fitText(q.el, 0.88 * W, 0.18 * H);
        const opts2 = s.options || [];
        const revealAt = s.revealAt ?? s.duration * 0.62;
        const letters = 'ABCDEF';
        const times = autoTimes(opts2.length, s.duration, 0.7, 0.3);
        const cards = opts2.map((o, i) => {
          const card = mk('div', root, '', { width: (P ? 0.84 : 0.4) * W + 'px', display: 'flex', alignItems: 'center', gap: 2 * U + 'px', padding: `${1.6 * U}px ${2.4 * U}px`, fontFamily: `'${st.fonts.body}'`, fontWeight: 700, fontSize: (P ? 4.6 : 3.6) * U + 'px' });
          applyCard(card);
          const badge = mk('div', card, '', { width: 7 * U + 'px', height: 7 * U + 'px', flex: 'none', borderRadius: Math.min(st.radius, 3.5 * U) + 'px', background: C.accent3, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: `'${st.fonts.display}'`, fontWeight: 800 });
          badge.textContent = letters[i];
          mk('div', card, '', { flex: 1 }).textContent = o;
          const x = P ? 0.5 : (i % 2 ? 0.72 : 0.28);
          const y = P ? 0.33 + i * 0.1 : 0.4 + Math.floor(i / 2) * 0.17;
          place(card, x, y);
          return { card, badge, at: times[i], correct: i === s.answer };
        });
        const timer = mk('div', root, '', { width: 14 * U + 'px', height: 14 * U + 'px' }, `<svg viewBox="0 0 100 100" width="100%" height="100%"><circle cx="50" cy="50" r="42" fill="${C.card}" stroke="${hexA(C.ink, 0.15)}" stroke-width="10"/><circle class="arc" cx="50" cy="50" r="42" fill="none" stroke="${C.accent}" stroke-width="10" pathLength="100" transform="rotate(-90 50 50)"/><text class="n" x="50" y="62" text-anchor="middle" font-size="36" font-weight="800" fill="${C.ink}" font-family="${st.fonts.display}, sans-serif"></text></svg>`);
        place(timer, 0.5, P ? 0.76 : 0.82);
        const arc = timer.querySelector('.arc'), num = timer.querySelector('.n');
        const tStart = (times[times.length - 1] || 0.7) + 0.4;
        ups.push((lt) => {
          animWords(q.words, lt, 0.05, 'pop');
          cards.forEach((c) => {
            const { p, e } = ep(lt, c.at); const en = enterTf('rise', e, p);
            let extra = '';
            if (lt >= revealAt) {
              const r = clamp((lt - revealAt) / 0.3);
              if (c.correct) { c.card.style.background = C.green; c.badge.style.background = '#111'; c.card.style.color = luminance(C.green) > 0.45 ? '#111' : '#fff'; extra = `scale(${1 + Math.sin(r * Math.PI) * 0.08})`; }
              else c.card.style.opacity = lerp(1, 0.35, r);
            } else { c.card.style.background = C.card; c.card.style.opacity = en.o; c.card.style.color = C.ink; }
            setTf(c.card, en.tf, extra);
          });
          const span = Math.max(0.5, revealAt - tStart);
          const k = clamp((lt - tStart) / span);
          timer.style.opacity = lt < tStart - 0.2 ? 0 : lt > revealAt + 0.4 ? 1 - clamp((lt - revealAt - 0.4) / 0.3) : 1;
          arc.setAttribute('stroke-dasharray', `${(1 - k) * 100} 100`);
          num.textContent = lt >= revealAt ? '✓' : String(Math.max(1, Math.ceil((1 - k) * Math.min(5, Math.round(span)))));
        });
        return ups;
      },

      ranking(root, s) {
        const ups = [];
        const rank = mk('div', root, '', { fontFamily: `'${st.fonts.display}'`, fontWeight: 900, fontSize: (P ? 30 : 26) * U + 'px', lineHeight: 1, color: C.accent, textShadow: st.shadow === 'glow' ? `0 0 ${3 * U}px ${hexA(C.accent, 0.6)}` : st.outline ? `${0.8 * U}px ${0.8 * U}px 0 ${C.line}` : 'none' });
        rank.textContent = '#' + (s.rank ?? 1);
        place(rank, P ? 0.5 : 0.22, P ? 0.2 : 0.42);
        const vis = s.icon ? mk('div', root, '') : null;
        if (vis) { visual(vis, s.icon, P ? 26 : 24); place(vis, P ? 0.5 : 0.22, P ? 0.4 : 0.42); vis.style.marginTop = (P ? 0 : 20 * U) + 'px'; }
        const tb = textBlock(root, s.title || '', { size: P ? 8 : 7, highlight: s.highlight, maxW: P ? 0.86 : 0.56 });
        place(tb.el, P ? 0.5 : 0.62, P ? 0.56 : 0.38);
        fitText(tb.el, (P ? 0.86 : 0.56) * W, 0.2 * H);
        let desc = null;
        if (s.desc) { desc = textBlock(root, s.desc, { size: P ? 4.4 : 3.6, weight: 600, font: st.fonts.body, color: C.muted, maxW: P ? 0.8 : 0.52, skew: false }); place(desc.el, P ? 0.5 : 0.62, P ? 0.66 : 0.56); }
        ups.push((lt) => {
          const r = ep(lt, 0.05, 0.45); setTf(rank, enterTf('slam', r.e, r.p).tf, r.p >= 1 && lt < 0.9 ? loopTf('shake', lt, 1 - clamp((lt - 0.5) / 0.4)) : ''); rank.style.opacity = r.p > 0 ? 1 : 0;
          if (vis) { const v = ep(lt, 0.35); setTf(vis, enterTf('pop', v.e, v.p).tf, v.p >= 1 ? loopTf('float', lt) : ''); vis.style.opacity = v.p > 0 ? 1 : 0; const ic = vis.querySelector('[data-icon]'); if (ic) animateIcon(ic, ic.dataset.icon, lt); }
          animWords(tb.words, lt, 0.5, 'rise');
          if (desc) animWords(desc.words, lt, 0.8 + tb.words.length * motion.stagger, 'fade', 0.03);
        });
        return ups;
      },

      textPunch(root, s) {
        const ups = [];
        const lines = s.lines || [s.text];
        const n = lines.length;
        const per = (s.duration - 0.4) / n;
        const blocks = lines.map((ln, i) => {
          const tb = textBlock(root, ln, { size: s.size || (P ? 14 : 11), highlight: s.highlight, maxW: 0.9 });
          place(tb.el, 0.5, s.y ?? (P ? 0.42 : 0.48));
          fitText(tb.el, 0.9 * W, (P ? 0.4 : 0.6) * H);
          return { tb, at: 0.1 + i * per, end: s.stack ? 1e9 : 0.1 + (i + 1) * per };
        });
        if (s.stack) {
          // stacked mode: all lines visible, arranged vertically
          const gapY = (P ? 0.12 : 0.16);
          blocks.forEach((b, i) => { b.tb.el.style.top = ((s.y ?? (P ? 0.42 : 0.48)) + (i - (n - 1) / 2) * gapY) * H + 'px'; });
        }
        ups.push((lt) => blocks.forEach((b) => {
          const vis = lt < b.end || s.stack;
          b.tb.el.style.display = vis ? '' : 'none';
          if (vis) animWords(b.tb.words, lt, b.at, s.enter || 'slam', Math.min(0.12, (per * 0.5) / Math.max(1, b.tb.words.length)));
        }));
        return ups;
      },

      image(root, s) {
        const ups = [];
        const full = (s.frame || 'full') === 'full';
        const frame = mk('div', root, '', full
          ? { position: 'absolute', inset: 0, overflow: 'hidden' }
          : { width: (P ? 0.8 : 0.5) * W + 'px', height: (P ? 0.44 : 0.62) * H + 'px', overflow: 'hidden', padding: 1.6 * U + 'px', paddingBottom: 7 * U + 'px' });
        if (!full) { frame.style.boxSizing = 'border-box'; applyCard(frame, '#fff', { radius: Math.min(st.radius, 1.2 * U) }); place(frame, 0.5, P ? 0.4 : 0.46); frame.dataset.base += ` rotate(${s.tilt ?? -2}deg)`; }
        // Inner clip box so the Ken Burns zoom never covers the polaroid border.
        const clip = mk('div', frame, '', { width: '100%', height: '100%', overflow: 'hidden', borderRadius: full ? 0 : Math.min(st.radius, 0.6 * U) + 'px' });
        const img = mk('img', clip, '', { width: '100%', height: '100%', objectFit: 'cover', display: 'block' });
        img.src = s.src;
        let shade = null;
        if (full) shade = mk('div', root, '', { position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${hexA('#000000', 0.35)} 0%, transparent 30%, transparent 55%, ${hexA('#000000', 0.7)} 100%)` });
        let tb = null;
        if (s.title) {
          tb = textBlock(root, s.title, { size: P ? 8 : 6.4, highlight: s.highlight, color: full ? '#fff' : C.ink, maxW: 0.86 });
          place(tb.el, 0.5, full ? (P ? 0.62 : 0.72) : (P ? 0.72 : 0.86));
          fitText(tb.el, 0.86 * W, 0.18 * H);
          if (full) tb.el.style.textShadow = `0 ${0.4 * U}px ${2 * U}px rgba(0,0,0,.6)`;
        }
        if (s.credit) { const cr = mk('div', root, '', { position: 'absolute', right: 2 * U + 'px', bottom: 1.4 * U + 'px', fontSize: 2.2 * U + 'px', color: full ? '#fff' : C.muted, opacity: 0.8 }); cr.textContent = s.credit; }
        const kb = s.kenBurns || { from: 1.0, to: 1.14, panX: -2, panY: -1 };
        ups.push((lt) => {
          const k = clamp(lt / s.duration);
          img.style.transform = `scale(${lerp(kb.from ?? 1, kb.to ?? 1.14, k)}) translate(${(kb.panX ?? 0) * k}%, ${(kb.panY ?? 0) * k}%)`;
          if (!full) { const a = ep(lt, 0.05); setTf(frame, enterTf('drop', a.e, a.p, 0.5).tf); frame.style.opacity = a.p > 0 ? 1 : 0; }
          if (shade) shade.style.opacity = 1;
          if (tb) animWords(tb.words, lt, 0.35, 'rise');
        });
        return ups;
      },

      outro(root, s) {
        const ups = [];
        const tb = textBlock(root, s.title || '', { size: P ? 9.4 : 8, highlight: s.highlight, maxW: 0.88 });
        place(tb.el, 0.5, P ? 0.36 : 0.36);
        fitText(tb.el, 0.88 * W, 0.26 * H);
        let sub = null;
        if (s.sub) { sub = textBlock(root, s.sub, { size: P ? 4.6 : 3.8, weight: 600, font: st.fonts.body, color: C.muted, maxW: 0.8, skew: false }); place(sub.el, 0.5, P ? 0.5 : 0.56); }
        let cta = null;
        if (s.cta) {
          cta = mk('div', root, '', { fontFamily: `'${st.fonts.display}'`, fontWeight: 800, fontSize: (P ? 5.2 : 4.2) * U + 'px', padding: `${1.6 * U}px ${4 * U}px`, color: luminance(C.accent) > 0.45 ? '#111' : '#fff', whiteSpace: 'nowrap' });
          cta.textContent = caseT(s.cta);
          applyCard(cta, C.accent, { radius: 999 });
          place(cta, 0.5, P ? 0.6 : 0.7);
        }
        let handle = null;
        if (meta.handle || s.handle) {
          handle = mk('div', root, '', { fontFamily: `'${st.fonts.body}'`, fontWeight: 700, fontSize: (P ? 4 : 3.2) * U + 'px', color: C.ink, opacity: 0.8 });
          handle.textContent = s.handle || meta.handle;
          place(handle, 0.5, P ? 0.68 : 0.82);
        }
        ups.push((lt) => {
          animWords(tb.words, lt, 0.1, 'pop');
          if (sub) animWords(sub.words, lt, 0.5, 'rise', 0.03);
          if (cta) { const c = ep(lt, 0.8); setTf(cta, enterTf('pop', c.e, c.p).tf, c.p >= 1 ? loopTf('pulse', lt, 1.2) : ''); cta.style.opacity = c.p > 0 ? 1 : 0; }
          if (handle) handle.style.opacity = clamp((lt - 1.1) * 3) * 0.85;
        });
        return ups;
      },
    };
    SCENES.title = SCENES.hook;
    SCENES.stat = SCENES.bigNumber;

    function listLike(root, s, o) {
      const ups = [];
      const t = sceneTitle(root, s.title, 0.05, { highlight: s.highlight });
      if (t) ups.push(t);
      const items = s.items || [];
      const n = items.length;
      const times = s.times || autoTimes(n, s.duration, 0.55, 0.72);
      const grid = !P && n >= 3;
      const top = R.contentTop + 0.01, bottom = R.contentBottom + 0.02;
      const rowH = (bottom - top) / n;
      const cardsEl = items.map((it, i) => {
        const obj = typeof it === 'string' ? { text: it } : it;
        const card = mk('div', root, '', { display: 'flex', alignItems: 'center', gap: 2.2 * U + 'px', padding: `${1.5 * U}px ${2.4 * U}px`, width: grid ? 0.84 * W / Math.min(n, 4) - 2 * U + 'px' : 0.84 * W + 'px', boxSizing: 'border-box', flexDirection: grid ? 'column' : 'row', textAlign: grid ? 'center' : 'left' });
        applyCard(card);
        if (o.numbered) {
          const b = mk('div', card, '', { width: 8 * U + 'px', height: 8 * U + 'px', flex: 'none', borderRadius: Math.min(st.radius, 4 * U) + 'px', background: [C.accent, C.accent2, C.accent3, C.warm][i % 4], color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: `'${st.fonts.display}'`, fontWeight: 800, fontSize: 4.6 * U + 'px' });
          b.textContent = i + 1;
        }
        if (obj.icon || obj.emoji) visual(card, obj.icon || obj.emoji, grid ? 12 : (P ? 8.5 : 7));
        const tx = mk('div', card, '', { flex: 1 });
        if (obj.head) mk('div', tx, '', { fontFamily: `'${st.fonts.display}'`, fontWeight: 800, fontSize: (P ? 4.8 : 3.8) * U + 'px', color: color(obj.color, C.accent), lineHeight: 1.1 }).textContent = caseT(obj.head);
        mk('div', tx, '', { fontFamily: `'${st.fonts.body}'`, fontWeight: 700, fontSize: (P ? (n > 4 ? 3.7 : 4.2) : 3.2) * U + 'px', lineHeight: 1.18 }).textContent = obj.text || '';
        if (grid) {
          const cols = Math.min(n, 4);
          const row = Math.floor(i / cols), col = i % cols;
          place(card, 0.08 + (0.84 / cols) * (col + 0.5), (n > cols ? 0.42 + row * 0.28 : 0.52));
        } else {
          place(card, 0.5, top + rowH * (i + 0.5));
        }
        return { card, at: times[i], next: times[i + 1] ?? 1e9 };
      });
      ups.push((lt) => cardsEl.forEach((c, i) => {
        const { p, e } = ep(lt, c.at);
        const en = enterTf(grid ? 'rise' : (i % 2 ? 'slide-right' : 'slide-left'), e, p, 0.5);
        let focus = '';
        let op = en.o;
        if (o.focus && p > 0) {
          const active = lt >= c.at && lt < c.next;
          const k = active ? 1 : 0;
          focus = `scale(${1 + 0.04 * k})`;
          op = en.o * (active || lt < c.at ? 1 : 0.55);
        }
        setTf(c.card, en.tf, focus, wob(lt, i));
        c.card.style.opacity = op;
      }));
      return ups;
    }

    // ---------------------------------------------------------------- build timeline
    const bgLayer = mk('div', stage, 'mav-bg', { position: 'absolute', inset: '-10%', ...patternCss(st, U) });
    let starLayer = null;
    if (st.pattern === 'stars') {
      const r = rng(7);
      const stars = [...Array(90)].map(() => `<circle cx="${(r() * 100).toFixed(2)}" cy="${(r() * 100).toFixed(2)}" r="${(r() * 0.18 + 0.05).toFixed(2)}" fill="${C.ink}" opacity="${(r() * 0.6 + 0.2).toFixed(2)}"/>`).join('');
      starLayer = mk('div', stage, '', { position: 'absolute', inset: 0 }, `<svg viewBox="0 0 100 ${100 * H / W}" preserveAspectRatio="none" width="100%" height="100%">${stars}</svg>`);
    }
    const blobs = [];
    if (st.blobs) {
      [[C.accent2, 0.15, 0.2], [C.accent, 0.85, 0.75], [C.accent3, 0.8, 0.1]].forEach(([c, x, y], i) => {
        const b = mk('div', stage, '', { position: 'absolute', width: 70 * U + 'px', height: 70 * U + 'px', borderRadius: '50%', background: `radial-gradient(circle, ${hexA(c, darkBg ? 0.28 : 0.2)}, transparent 68%)` });
        blobs.push({ b, x, y, i });
      });
    }

    // Helpers handed to extension modules.
    const ctx = {
      W, H, U, P, R, st, C, motion, meta, darkBg, locale, spec,
      mk, esc, hexA, luminance, clamp, lerp, Ease, rng, color, caseT,
      ep, enterTf, loopTf, wob, applyCard, shadowCss, textBlock, styleHighlight, animWords, fitText,
      place, setTf, visual, iconSvg: (name, o) => iconSvg(name, st, o), animateIcon, sceneTitle, numberFmt, autoTimes,
    };

    const scenesRoot = mk('div', stage, '', { position: 'absolute', inset: 0 });
    let tCursor = 0;
    const scenes = (spec.scenes || []).map((s, idx) => {
      s.duration = s.duration ?? EXT_SCENES[s.type]?.autoDuration?.(s, ctx) ?? 4;
      // Root stays displayed while building so fitText can measure; hidden right after.
      const root = mk('div', scenesRoot, 'mav-scene', { position: 'absolute', inset: 0, transformOrigin: '50% 50%' });
      if (s.bg) root.style.background = color(s.bg);
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('width', W); svg.setAttribute('height', H);
      Object.assign(svg.style, { position: 'absolute', inset: 0, overflow: 'visible', zIndex: 2 });
      root.appendChild(svg);
      const ext = EXT_SCENES[s.type];
      const builder = ext ? (r, sc) => ext.build(ctx, r, sc) : SCENES[s.type] || SCENES.illustration;
      const ups = builder(root, s) || [];
      // `scenery` on a scene is shorthand for a full-frame backdrop prop drawn behind everything.
      const props = s.scenery ? [{ ...(typeof s.scenery === 'object' ? s.scenery : { scenery: s.scenery }), at: 0, _backdrop: true }, ...(s.props || [])] : s.props;
      if (props) ups.push(buildProps(root, svg, props, s));
      root.style.display = 'none';
      const start = tCursor;
      tCursor += s.duration;
      return { s, root, ups, start, end: tCursor, idx, transition: s.transition || st.transition };
    });
    const duration = tCursor;

    // ---- overlays: transition panel, captions, progress, watermark
    const panel = mk('div', stage, '', { position: 'absolute', top: '-10%', bottom: '-10%', left: 0, width: '130%', background: C.accent, zIndex: 20, display: 'none', transform: 'skewX(-12deg)' });
    mk('div', panel, '', { position: 'absolute', top: 0, bottom: 0, right: 0, width: '22%', background: C.accent2 });
    const flash = mk('div', stage, '', { position: 'absolute', inset: 0, background: darkBg ? '#fff' : C.bg2, zIndex: 20, opacity: 0, pointerEvents: 'none' });

    const capWrap = mk('div', stage, 'mav-cap', { position: 'absolute', left: 0, right: 0, top: R.capY * H + 'px', display: 'flex', justifyContent: 'center', zIndex: 15, pointerEvents: 'none' });
    const capBox = mk('div', capWrap, '', { maxWidth: 0.86 * W + 'px', textAlign: 'center', fontFamily: `'${st.fonts.display}'`, fontWeight: 800, fontSize: (P ? 5.4 : 4.2) * U + 'px', lineHeight: 1.15, padding: `${0.8 * U}px ${2.4 * U}px`, transformOrigin: '50% 50%' });
    styleCaption(capBox);
    function styleCaption(el) {
      switch (st.caption) {
        case 'pill': Object.assign(el.style, { background: C.card, color: C.ink, borderRadius: '999px', border: st.outline ? `${Math.max(3, st.outline - 1)}px solid ${C.line}` : 'none', boxShadow: shadowCss(st, U) }); break;
        case 'box': Object.assign(el.style, { background: '#000', color: '#fff', borderRadius: Math.min(st.radius, 8) + 'px', boxShadow: st.shadow === 'brutal' ? `${0.8 * U}px ${0.8 * U}px 0 ${C.accent}` : 'none' }); break;
        case 'glow': Object.assign(el.style, { color: '#fff', textShadow: `0 0 ${1.6 * U}px ${C.accent}, 0 ${0.3 * U}px ${0.6 * U}px rgba(0,0,0,.8)` }); break;
        case 'marker': Object.assign(el.style, { color: C.ink, background: hexA(C.warm, 0.75), transform: 'rotate(-1.5deg)', borderRadius: '6px' }); break;
        case 'plain-dark': Object.assign(el.style, { color: '#fff', background: hexA('#000000', 0.62), borderRadius: Math.min(st.radius, 10) + 'px' }); break;
        default: Object.assign(el.style, { color: C.ink, textShadow: darkBg ? 'none' : `0 0 ${U}px ${C.bg}, 0 0 ${U}px ${C.bg}` });
      }
    }
    // Active caption word: the palette color that contrasts best with the caption background.
    const capBg = { box: '#000000', 'plain-dark': '#1a1a1a', glow: C.bg, pill: C.card, marker: C.warm }[st.caption] || C.bg;
    const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const activeWordColor = [C.accent, C.warm, C.accent2, C.accent3, C.cool]
      .map((c) => [c, contrast(c, capBg)])
      .find(([, k]) => k >= 4.5)?.[0] || (luminance(capBg) < 0.4 ? '#FFFFFF' : '#000000');

    // Caption chunks from narration (`vo`), unless spec.captions === false.
    const chunks = [];
    if (spec.captions !== false) {
      scenes.forEach((sc) => {
        const text = sc.s.caption ?? sc.s.vo;
        if (!text) return;
        const words = String(text).split(/\s+/).filter(Boolean);
        const groups = [];
        let cur = [];
        for (const w of words) {
          const len = cur.join(' ').length + w.length;
          if (cur.length && (cur.length >= 4 || len > 24)) { groups.push(cur); cur = []; }
          cur.push(w);
          if (/[.,!?;:]$/.test(w) && cur.length >= 2) { groups.push(cur); cur = []; }
        }
        if (cur.length) groups.push(cur);
        const t0 = sc.start + 0.15, t1 = sc.end - 0.1;
        const total = groups.reduce((a, g) => a + g.join(' ').length + 3, 0);
        let acc = t0;
        groups.forEach((g) => {
          const d = ((g.join(' ').length + 3) / total) * (t1 - t0);
          chunks.push({ t0: acc, t1: acc + d, words: g });
          acc += d;
        });
      });
    }
    let capIdx = -2;

    const progress = st.progress && spec.progress !== false ? mk('div', stage, '', { position: 'absolute', left: 0, top: 0, height: 0.7 * U + 'px', width: '0%', background: C.accent, zIndex: 16 }) : null;
    if (meta.handle || meta.logo) {
      const wm = mk('div', stage, '', { position: 'absolute', top: (P ? 3.2 : 2.6) * U + 'px', right: 3 * U + 'px', display: 'flex', alignItems: 'center', gap: U + 'px', fontFamily: `'${st.fonts.body}'`, fontWeight: 700, fontSize: 2.8 * U + 'px', color: C.ink, opacity: 0.7, zIndex: 16 });
      if (meta.logo) mk('img', wm, '', { height: 5 * U + 'px' }).src = meta.logo;
      if (meta.handle) mk('span', wm).textContent = meta.handle;
    }

    function seek(t) {
      t = clamp(t, 0, duration);
      // background drift
      bgLayer.style.transform = `translate(${(t * 0.6 * U) % (4 * U)}px, ${(t * 0.9 * U) % (4 * U)}px)`;
      if (starLayer) starLayer.style.transform = `translateY(${-t * 0.3 * U}px)`;
      blobs.forEach(({ b, x, y, i }) => {
        b.style.left = (x + Math.sin(t * 0.3 + i * 2) * 0.06) * W - 35 * U + 'px';
        b.style.top = (y + Math.cos(t * 0.25 + i) * 0.05) * H - 35 * U + 'px';
      });

      let panelOn = false, flashOp = 0;
      for (let i = 0; i < scenes.length; i++) {
        const sc = scenes[i];
        const prev = scenes[i - 1], next = scenes[i + 1];
        const tw = TRANSITION_WINDOW;
        const inKind = prev ? sc.transition : 'none';
        const outKind = next ? next.transition : 'none';
        const twIn = inKind === 'slide' || inKind === 'zoom' ? tw : 0;
        const twOut = outKind === 'slide' || outKind === 'zoom' ? tw : 0;
        const visible = t >= sc.start - twIn && (t < sc.end + twOut || (i === scenes.length - 1 && t <= sc.end));
        sc.root.style.display = visible ? '' : 'none';
        if (!visible) continue;
        let tf = '', op = 1;
        if (t < sc.start + twIn && twIn) {
          const p = Ease.inOutCubic(clamp((t - (sc.start - twIn)) / (2 * twIn)));
          if (inKind === 'slide') tf = `translateX(${(1 - p) * W}px)`;
          if (inKind === 'zoom') { tf = `scale(${lerp(0.82, 1, p)})`; op = p; }
        } else if (t > sc.end - twOut && twOut) {
          const p = Ease.inOutCubic(clamp((t - (sc.end - twOut)) / (2 * twOut)));
          if (outKind === 'slide') tf = `translateX(${-p * W}px)`;
          if (outKind === 'zoom') { tf = `scale(${lerp(1, 1.22, p)})`; op = 1 - p; }
        }
        sc.root.style.transform = tf;
        sc.root.style.opacity = op;
        sc.root.style.zIndex = t >= sc.start ? 2 : 1;
        const lt = Math.max(0, t - sc.start);
        for (const u of sc.ups) u(lt);
        // boundary effects owned by the incoming scene
        if (prev && Math.abs(t - sc.start) < tw) {
          if (inKind === 'wipe') {
            panelOn = true;
            const p = (t - (sc.start - tw)) / (2 * tw);
            const x = p < 0.5 ? lerp(-1.35, -0.15, Ease.outCubic(p * 2)) : lerp(-0.15, 1.1, Ease.inOutCubic((p - 0.5) * 2));
            panel.style.transform = `translateX(${x * W}px) skewX(-12deg)`;
          }
          if (inKind === 'flash') flashOp = Math.max(flashOp, 1 - Math.abs(t - sc.start) / (tw * 0.7));
        }
      }
      // wipe: hide outgoing/incoming swap under the panel
      panel.style.display = panelOn ? '' : 'none';
      flash.style.opacity = clamp(flashOp) * 0.9;

      // captions
      let ci = -1;
      for (let i = 0; i < chunks.length; i++) if (t >= chunks[i].t0 && t < chunks[i].t1) { ci = i; break; }
      if (ci !== capIdx) {
        capIdx = ci;
        capBox.innerHTML = ci < 0 ? '' : chunks[ci].words.map((w) => `<span>${esc(caseT(w))}</span>`).join(' ');
        capBox.style.visibility = ci < 0 ? 'hidden' : 'visible';
      }
      if (ci >= 0) {
        const ch = chunks[ci];
        const k = clamp((t - ch.t0) / Math.min(0.16, ch.t1 - ch.t0));
        const base = st.caption === 'marker' ? 'rotate(-1.5deg) ' : '';
        capBox.style.transform = base + `scale(${lerp(0.86, 1, Ease.outBack(k))})`;
        const wp = (t - ch.t0) / (ch.t1 - ch.t0);
        const spans = capBox.children;
        const active = Math.min(spans.length - 1, Math.floor(wp * spans.length));
        for (let j = 0; j < spans.length; j++) spans[j].style.color = j === active ? activeWordColor : '';
      }
      if (progress) progress.style.width = (t / duration) * 100 + '%';
    }

    return { W, H, duration, fps: spec.fps || 30, seek, style: st, scenes: scenes.map((s) => ({ start: s.start, end: s.end, type: s.s.type })) };
  }

  // ---------------------------------------------------------------- fonts
  async function loadFonts(spec, styles, styleId) {
    const st = resolveStyle(spec.style, styles, styleId);
    const fams = [st.fonts.google].filter(Boolean);
    for (const f of fams) {
      if (document.querySelector(`link[data-mav-font="${f}"]`)) continue;
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = `https://fonts.googleapis.com/css2?family=${f}&display=block`;
      l.dataset.mavFont = f;
      document.head.appendChild(l);
      await new Promise((res) => { l.onload = res; l.onerror = res; setTimeout(res, 6000); });
    }
    const loads = [st.fonts.display, st.fonts.body].flatMap((fam) => [400, 700, 800].map((w) => document.fonts.load(`${w} 40px '${fam}'`).catch(() => null)));
    await Promise.race([Promise.all(loads), new Promise((r) => setTimeout(r, 6000))]);
    await document.fonts.ready;
  }

  global.MotionAgent = {
    FORMATS, Ease,
    get ICONS() { return Object.keys(ICONS); },
    registerIcon(name, draw) { ICONS[name] = draw; },
    async mount(stage, spec, styles, opts = {}) {
      await loadFonts(spec, styles, opts.styleId);
      return createEngine(stage, JSON.parse(JSON.stringify(spec)), styles, opts);
    },
    resolveStyle,
    registerScene(type, def) { EXT_SCENES[type] = def; },
    registerProp(key, build) { EXT_PROPS[key] = build; },
  };
})(typeof window !== 'undefined' ? window : globalThis);
