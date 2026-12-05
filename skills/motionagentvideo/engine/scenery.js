/*
 * motionagentvideo: scenery module
 *
 * Adds illustrated backdrops, extra icons, and storytelling scenes on top of the core engine.
 *   - prop  `scenery`  full-frame layered landscape behind a scene (also `"scenery": "..."` on any scene)
 *   - props `stamp`, `thought`, `tag`
 *   - scenes `clock`, `flipCounter`, `crossSection`, `branches`
 *   - icons  car ship volcano mountain tree fish house dino magnifier
 * Every property is a pure function of scene time, like the rest of the engine.
 */
(function () {
  const MA = window.MotionAgent;
  if (!MA) return;
  const NS = 'http://www.w3.org/2000/svg';
  let uid = 0;

  function svgEl(tag, parent, attrs = {}) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (parent) parent.appendChild(e);
    return e;
  }
  const mod = (a, n) => ((a % n) + n) % n;
  // Simple cartoon face (eyes, cheeks, smile) on a circle of radius r.
  function face(parent, cx, cy, r) {
    const ink = '#3A2A1E';
    svgEl('circle', parent, { cx: cx - r * 0.32, cy: cy - r * 0.12, r: r * 0.1, fill: ink });
    svgEl('circle', parent, { cx: cx + r * 0.32, cy: cy - r * 0.12, r: r * 0.1, fill: ink });
    svgEl('circle', parent, { cx: cx - r * 0.5, cy: cy + r * 0.2, r: r * 0.12, fill: '#FF9C8A', opacity: 0.6 });
    svgEl('circle', parent, { cx: cx + r * 0.5, cy: cy + r * 0.2, r: r * 0.12, fill: '#FF9C8A', opacity: 0.6 });
    svgEl('path', parent, { d: `M${cx - r * 0.26},${cy + r * 0.18} Q${cx},${cy + r * 0.48} ${cx + r * 0.26},${cy + r * 0.18}`, fill: 'none', stroke: ink, 'stroke-width': r * 0.08, 'stroke-linecap': 'round' });
  }

  // ---------------------------------------------------------------- icons
  const ICONS = {
    car: (c) => `<g class="car"><path d="M-46,10 v-10 q0,-8 8,-9 l10,-2 l12,-14 q4,-5 11,-5 h22 q7,0 11,6 l9,13 l10,2 q8,1 8,9 v10 q0,4 -4,4 h-93 q-4,0 -4,-4Z" fill="${c.accent}" stroke="${c.line}"/><path d="M-22,-12 l9,-11 q2,-3 6,-3 h8 v14Z M6,-12 v-14 h12 q4,0 6,3 l7,11Z" fill="#DDF2FF" stroke="${c.line}"/><circle cx="-26" cy="14" r="11" fill="#2B2B33" stroke="${c.line}"/><circle cx="26" cy="14" r="11" fill="#2B2B33" stroke="${c.line}"/><circle cx="-26" cy="14" r="4" fill="#C9CED8"/><circle cx="26" cy="14" r="4" fill="#C9CED8"/><rect x="38" y="-2" width="8" height="5" rx="2" fill="${c.warm}"/></g>`,
    ship: (c) => `<path d="M-46,14 h92 l-14,22 h-64Z" fill="${c.accent}" stroke="${c.line}"/><line x1="0" y1="14" x2="0" y2="-44" stroke="${c.line}" stroke-width="4"/><path d="M4,-40 q30,22 0,48Z" fill="#FFFFFF" stroke="${c.line}"/><path d="M-4,-34 q-26,20 0,42Z" fill="#F3F0E6" stroke="${c.line}"/><path d="M0,-44 l14,5 l-14,5Z" fill="${c.accent2}" stroke="${c.line}"/>`,
    volcano: (c) => `<g class="smoke" fill="#9A9AA6" stroke="${c.line}"><circle cx="-6" cy="-34" r="9"/><circle cx="6" cy="-42" r="11"/><circle cx="0" cy="-26" r="7"/></g><path d="M-48,40 L-12,-18 h24 L48,40Z" fill="#8A6A55" stroke="${c.line}" stroke-linejoin="round"/><path d="M-12,-18 h24 l-4,10 q-8,6 -16,0Z" fill="${c.accent}" stroke="${c.line}"/><path d="M-4,-8 q-6,20 -14,30 M6,-8 q4,18 12,26" fill="none" stroke="${c.warm}" stroke-width="5" stroke-linecap="round"/>`,
    mountain: (c) => `<path d="M-48,38 L-8,-38 L14,4 L24,-12 L48,38Z" fill="#7D8798" stroke="${c.line}" stroke-linejoin="round"/><path d="M-8,-38 L-20,-15 l7,-3 l5,6 l6,-7 l6,4Z" fill="#FFFFFF" stroke="${c.line}" stroke-linejoin="round"/><path d="M38,-44 v14" stroke="${c.line}" stroke-width="3"/><path d="M38,-44 l12,4 l-12,4Z" fill="${c.accent}" stroke="${c.line}"/>`,
    tree: (c) => `<rect x="-7" y="6" width="14" height="36" rx="3" fill="#7A5236" stroke="${c.line}"/><circle cx="0" cy="-14" r="30" fill="${c.green}" stroke="${c.line}"/><circle cx="-10" cy="-22" r="6" fill="#FFFFFF" opacity=".35"/>`,
    fish: (c) => `<path d="M-34,0 q20,-26 50,-6 l18,-14 v40 l-18,-14 q-30,20 -50,-6Z" fill="${c.cool}" stroke="${c.line}" stroke-linejoin="round"/><circle cx="-20" cy="-4" r="4" fill="${c.line}"/><path d="M-4,-14 q6,14 0,28" fill="none" stroke="${c.line}" stroke-width="3"/>`,
    house: (c) => `<path d="M-40,-4 L0,-40 L40,-4Z" fill="${c.accent}" stroke="${c.line}" stroke-linejoin="round"/><rect x="-32" y="-6" width="64" height="44" fill="${c.card}" stroke="${c.line}"/><rect x="-8" y="12" width="16" height="26" fill="${c.accent2}" stroke="${c.line}"/><rect x="-26" y="2" width="12" height="12" fill="#BFE3F5" stroke="${c.line}"/><rect x="14" y="2" width="12" height="12" fill="#BFE3F5" stroke="${c.line}"/>`,
    dino: (c) => `<path d="M-40,22 q-4,-24 18,-30 q20,-6 34,0 q8,-30 22,-36 q10,-4 10,6 q0,6 -8,6 q-8,8 -10,30 q14,12 16,30 h-10 l-6,-12 l-6,12 h-10 l2,-12 h-26 l-2,12 h-10 l2,-14 q-14,4 -30,0 q12,0 14,-2Z" fill="${c.green}" stroke="${c.line}" stroke-linejoin="round"/><circle cx="38" cy="-35" r="2.6" fill="${c.line}"/>`,
    magnifier: (c) => `<line x1="14" y1="14" x2="40" y2="40" stroke="${c.line}" stroke-width="12" stroke-linecap="round"/><line x1="14" y1="14" x2="40" y2="40" stroke="${c.accent2}" stroke-width="6" stroke-linecap="round"/><circle cx="-8" cy="-8" r="30" fill="#DDF2FF" stroke="${c.line}" stroke-width="6"/><path d="M-26,-14 q4,-14 18,-18" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>`,
    wombat: (c) => `<ellipse cx="2" cy="10" rx="42" ry="28" fill="#9C7A5B" stroke="${c.line}"/><ellipse cx="-30" cy="-6" rx="18" ry="16" fill="#9C7A5B" stroke="${c.line}"/><circle cx="-38" cy="-22" r="6" fill="#9C7A5B" stroke="${c.line}"/><circle cx="-22" cy="-22" r="6" fill="#9C7A5B" stroke="${c.line}"/><ellipse cx="-42" cy="-2" rx="7" ry="5" fill="${c.line}"/><circle cx="-30" cy="-10" r="2.6" fill="${c.line}"/><path d="M-20,34 v6 h10 v-6 M18,34 v6 h10 v-6" fill="#9C7A5B" stroke="${c.line}"/>`,
  };
  for (const [k, v] of Object.entries(ICONS)) MA.registerIcon(k, v);

  // ---------------------------------------------------------------- scenery
  const TONES = {
    day: { sky: ['#7EC3EE', '#D7EEF9'], far: '#A9C1DA', mid: '#86C077', near: '#5E9F58', ground: '#6DB35E', road: '#4A4F5C', water: ['#46ABDA', '#16507E'], sand: '#EBCB8D', sand2: '#D9AE6A', trunk: '#7A5236', leaf: '#3E8E4F', leaf2: '#56A85F', snow: '#FFFFFF', rock: '#8590A2', wall: '#F2E2C2', floor: '#C98F5A', glow: '#FFF4C2', cloud: '#FFFFFF' },
    dusk: { sky: ['#3A2C5F', '#F2955E'], far: '#7A5A84', mid: '#59466E', near: '#40324F', ground: '#4A3B5A', road: '#2E2A3A', water: ['#5C6AA6', '#1E2A52'], sand: '#D3A273', sand2: '#B7845A', trunk: '#4A3326', leaf: '#3E4B50', leaf2: '#56616A', snow: '#F6DCD2', rock: '#6A5876', wall: '#E9C9A8', floor: '#8C5A3C', glow: '#FFD38A', cloud: '#F7C9B0' },
    night: { sky: ['#0F1636', '#2D3D78'], far: '#2A3766', mid: '#202C55', near: '#172042', ground: '#1B2647', road: '#262D44', water: ['#21457A', '#0A1630'], sand: '#6E6C82', sand2: '#58566C', trunk: '#2E2A3A', leaf: '#1F3D44', leaf2: '#2A4C55', snow: '#CBD6F2', rock: '#3D4870', wall: '#3B3F66', floor: '#4A3A4E', glow: '#FFE08A', cloud: '#56628F' },
  };
  const DEFAULT_TIME = { 'night-road': 'night', volcano: 'dusk', space: 'night' };

  function cloudPath(x, y, s) {
    return `M${x - 30 * s},${y} a${14 * s},${14 * s} 0 0 1 ${18 * s},${-14 * s} a${20 * s},${20 * s} 0 0 1 ${36 * s},${-4 * s} a${14 * s},${14 * s} 0 0 1 ${22 * s},${18 * s}Z`;
  }
  function pine(g, x, base, h, col, col2) {
    const w = h * 0.42;
    svgEl('rect', g, { x: x - h * 0.035, y: base - h * 0.18, width: h * 0.07, height: h * 0.18, fill: '#3B2A22' });
    for (let i = 0; i < 3; i++) {
      const top = base - h * (0.38 + i * 0.25) - h * 0.12;
      const ww = w * (1 - i * 0.22);
      svgEl('path', g, { d: `M${x},${top} L${x + ww / 2},${top + h * 0.42} L${x - ww / 2},${top + h * 0.42}Z`, fill: i % 2 ? col2 : col });
    }
  }
  function ridge(r, x0, x1, base, amp, n) {
    let d = `M${x0},${base}`;
    const step = (x1 - x0) / n;
    for (let i = 0; i <= n; i++) d += ` L${x0 + i * step},${base - amp * (0.35 + r() * 0.65)}`;
    return d + ` L${x1},${base + 4000} L${x0},${base + 4000}Z`;
  }
  function hillPath(x0, x1, base, amp, k, ph) {
    let d = `M${x0},${base + 4000} L${x0},${base}`;
    for (let x = x0; x <= x1; x += 20) d += ` L${x},${base - amp * (0.5 + 0.5 * Math.sin(x * k + ph))}`;
    return d + ` L${x1},${base + 4000}Z`;
  }

  MA.registerProp('scenery', (ctx, root, pr, { scene }) => {
    const { W, H, U, P } = ctx;
    const kind = pr.scenery;
    const time = pr.time || DEFAULT_TIME[kind] || (ctx.darkBg ? 'night' : 'day');
    const T = { ...TONES[time] || TONES.day };
    if (pr.sky) T.sky = [ctx.color(pr.sky[0] || pr.sky), ctx.color(pr.sky[1] || pr.sky)];
    if (pr.ground) T.ground = ctx.color(pr.ground);
    const hz = (pr.horizon ?? (kind === 'sea' ? 0.42 : kind === 'room' ? 0.7 : P ? 0.6 : 0.64)) * H;
    const pan = (pr.pan ?? 0) * U; // px per second for the nearest layer
    const ext = Math.abs(pan) * (scene.duration || 8) + 10;
    const X0 = -ext, X1 = W + ext;
    const r = ctx.rng(pr.seed ?? kind.length * 13 + 5);
    const id = 'sc' + (++uid);

    const wrap = ctx.mk('div', null, 'mav-scenery', { position: 'absolute', inset: 0, zIndex: 0, overflow: 'hidden', pointerEvents: 'none' });
    root.prepend(wrap);
    const svg = svgEl('svg', wrap, { width: W, height: H, viewBox: `0 0 ${W} ${H}` });
    const defs = svgEl('defs', svg);
    const grad = (gid, a, b, vertical = true) => {
      const g = svgEl('linearGradient', defs, { id: gid, x1: 0, y1: 0, x2: vertical ? 0 : 1, y2: vertical ? 1 : 0 });
      svgEl('stop', g, { offset: '0', 'stop-color': a });
      svgEl('stop', g, { offset: '1', 'stop-color': b });
      return `url(#${gid})`;
    };
    const layers = []; // { g, depth }
    const layer = (depth) => { const g = svgEl('g', svg); layers.push({ g, depth }); return g; };
    const anim = [];

    // sky
    if (kind !== 'room') {
      svgEl('rect', svg, { x: 0, y: 0, width: W, height: H, fill: grad(id + 'sky', T.sky[0], T.sky[1]) });
      if (time === 'night' || kind === 'space') {
        const sg = svgEl('g', svg);
        const n = kind === 'space' ? 160 : 70;
        for (let i = 0; i < n; i++) {
          const s = svgEl('circle', sg, { cx: r() * W, cy: r() * (kind === 'space' ? H : hz * 0.9), r: (r() * 0.16 + 0.06) * U, fill: '#FFFFFF' });
          const ph = r() * 6, sp = 1 + r() * 2;
          anim.push((lt) => s.setAttribute('opacity', (0.45 + 0.45 * Math.sin(lt * sp + ph)).toFixed(2)));
        }
      }
      if (kind === 'space') {
        [[0.2, 0.3, T.sky[1]], [0.8, 0.7, '#7B4FA8']].forEach(([x, y, c2], i) => {
          const rg = svgEl('radialGradient', defs, { id: id + 'neb' + i });
          svgEl('stop', rg, { offset: '0', 'stop-color': c2, 'stop-opacity': 0.55 });
          svgEl('stop', rg, { offset: '1', 'stop-color': c2, 'stop-opacity': 0 });
          svgEl('circle', svg, { cx: x * W, cy: y * H, r: 45 * U, fill: `url(#${id}neb${i})` });
        });
      }
      const sun = pr.sun ?? ((kind === 'desert' || kind === 'hills') && time !== 'night');
      if (sun) {
        const [sx, sy] = Array.isArray(sun) ? sun : [0.8, P ? 0.36 : 0.3];
        const g = svgEl('g', svg);
        const k = pr.sunSize ?? 1;
        svgEl('circle', g, { cx: sx * W, cy: sy * H, r: 13 * U * k, fill: T.glow, opacity: 0.35 });
        svgEl('circle', g, { cx: sx * W, cy: sy * H, r: 8 * U * k, fill: time === 'dusk' ? '#FFB36B' : '#FFE27A' });
        if (pr.sunFace) face(g, sx * W, sy * H, 8 * U * k);
      }
      const moon = pr.moon ?? (kind === 'night-road');
      if (moon) {
        const [mx, my] = Array.isArray(moon) ? moon : [0.8, P ? 0.4 : 0.32];
        const k = pr.moonSize ?? 1;
        svgEl('circle', svg, { cx: mx * W, cy: my * H, r: 14 * U * k, fill: '#FFF3C4', opacity: 0.12 });
        svgEl('circle', svg, { cx: mx * W, cy: my * H, r: 7.5 * U * k, fill: '#FFF3C4' });
        if (pr.moonFace) face(svg, mx * W, my * H, 7.5 * U * k);
        else {
          svgEl('circle', svg, { cx: mx * W - 2 * U * k, cy: my * H - 1.4 * U * k, r: 1.3 * U * k, fill: '#E9DDA8' });
          svgEl('circle', svg, { cx: mx * W + 2.4 * U * k, cy: my * H + 1.8 * U * k, r: 0.9 * U * k, fill: '#E9DDA8' });
        }
      }
      if (kind !== 'space' && pr.clouds !== false) {
        const cg = svgEl('g', svg, { fill: T.cloud, opacity: time === 'night' ? 0.3 : 0.92 });
        for (let i = 0; i < (pr.clouds || 3); i++) {
          const c = svgEl('path', cg, { d: cloudPath(0, 0, (0.7 + r() * 0.6) * U * 0.45) });
          const x0 = r() * W, y = (0.5 + r() * 0.3) * hz, sp = (0.6 + r()) * U;
          anim.push((lt) => c.setAttribute('transform', `translate(${mod(x0 + lt * sp, W + 40 * U) - 20 * U},${y})`));
        }
      }
    }

    const farRidge = (amp, col, depth = 0.2) => svgEl('path', layer(depth), { d: ridge(r, X0, X1, hz, amp, Math.round((X1 - X0) / (14 * U))), fill: col });

    switch (kind) {
      case 'night-road':
      case 'road':
      case 'hills':
      case 'farm': {
        farRidge(16 * U, T.far, 0.15);
        svgEl('path', layer(0.35), { d: hillPath(X0, X1, hz + 2 * U, 7 * U, 0.004, 1), fill: T.mid });
        const tg = layer(0.55);
        for (let x = X0; x < X1; x += (5 + r() * 7) * U) pine(tg, x, hz + 4 * U + r() * 2 * U, (5 + r() * 5) * U, T.leaf, T.leaf2);
        svgEl('rect', layer(0.8), { x: X0, y: hz + 4 * U, width: X1 - X0, height: H, fill: T.ground });
        if (kind === 'farm') {
          const fg = layer(0.8);
          const bx = W * 0.25, by = hz + 6 * U;
          svgEl('path', fg, { d: `M${bx - 12 * U},${by} v${-12 * U} l${12 * U},${-8 * U} l${12 * U},${8 * U} v${12 * U}Z`, fill: '#B53A2E', stroke: '#3A1A16', 'stroke-width': 0.4 * U });
          svgEl('path', fg, { d: `M${bx - 4 * U},${by} v${-7 * U} h${8 * U} v${7 * U}Z M${bx - 4 * U},${by - 7 * U} l${8 * U},${7 * U} M${bx + 4 * U},${by - 7 * U} l${-8 * U},${7 * U}`, fill: '#FFFFFF', stroke: '#FFFFFF', 'stroke-width': 0.5 * U, 'fill-opacity': 0 });
          for (let x = W * 0.45; x < X1; x += 4 * U) svgEl('rect', fg, { x, y: by - 4 * U, width: 0.9 * U, height: 5 * U, fill: '#8A5A3A' });
          svgEl('rect', fg, { x: W * 0.45, y: by - 3.2 * U, width: X1 - W * 0.45, height: 0.8 * U, fill: '#8A5A3A' });
        }
        if (kind === 'night-road' || kind === 'road') {
          const ry = hz + (P ? 14 : 12) * U, rh = (P ? 9 : 8) * U;
          svgEl('rect', svg, { x: 0, y: ry, width: W, height: rh, fill: T.road });
          svgEl('rect', svg, { x: 0, y: ry - 0.5 * U, width: W, height: 0.6 * U, fill: '#000000', opacity: 0.25 });
          const dg = svgEl('g', svg);
          const dashes = [];
          for (let x = -20 * U; x < W + 20 * U; x += 12 * U) dashes.push(svgEl('rect', dg, { x, y: ry + rh / 2 - 0.4 * U, width: 6 * U, height: 0.8 * U, fill: '#F4E6B8', opacity: 0.85 }));
          const spd = (pr.roadSpeed ?? (pr.car ? 0 : 8)) * U;
          anim.push((lt) => dg.setAttribute('transform', `translate(${-mod(lt * spd, 12 * U)},0)`));
          if (pr.car) {
            const car = typeof pr.car === 'object' ? pr.car : {};
            const cw = (car.size ?? (P ? 26 : 18)) * U;
            const cg = svgEl('g', svg);
            const inner = svgEl('svg', cg, { viewBox: '-56 -56 112 112', width: cw, height: cw, overflow: 'visible' });
            inner.innerHTML = ctx.iconSvg('car', { color: ctx.color(car.color, ctx.C.accent) }).replace(/^<svg[^>]*>|<\/svg>$/g, '');
            inner.setAttribute('stroke-width', Math.max(2.5, ctx.st.outline || 3));
            const dir = car.dir === 'left' ? -1 : 1;
            if (dir < 0) inner.setAttribute('transform', 'scale(-1,1)');
            const from = (car.from ?? (dir > 0 ? -0.2 : 1.2)) * W, to = (car.to ?? (dir > 0 ? 0.55 : 0.45)) * W;
            const at = car.at ?? 0, dur = car.dur ?? 2.2;
            const beam = time === 'night' ? svgEl('path', cg, { d: `M${dir * cw * 0.4},${-cw * 0.02} l${dir * 22 * U},${-3 * U} v${7 * U}Z`, fill: '#FFF2B0', opacity: 0.35 }) : null;
            anim.push((lt) => {
              const k = ctx.Ease.outCubic(ctx.clamp((lt - at) / dur));
              const x = from + (to - from) * k;
              const bump = Math.sin(lt * 20) * 0.15 * U * (k < 1 ? 1 : 0.4);
              cg.setAttribute('transform', `translate(${x},${ry + rh * 0.35 + bump})`);
              inner.setAttribute('x', -cw / 2); inner.setAttribute('y', -cw * 0.62);
              dg.setAttribute('transform', `translate(${-mod(lt * (8 * U) * (1 - k * 0.7), 12 * U)},0)`);
              if (beam) beam.setAttribute('opacity', 0.35);
            });
          }
        }
        break;
      }
      case 'mountains': {
        farRidge(22 * U, T.far, 0.15);
        const mg = layer(0.4);
        const peaks = pr.peaks || [[0.5, P ? 0.28 : 0.3, 1], [0.2, 0.42, 0.7], [0.82, 0.4, 0.75]];
        peaks.forEach(([px, py, s]) => {
          const x = px * W, y = py * H, w = (P ? 40 : 30) * U * s;
          svgEl('path', mg, { d: `M${x - w},${hz + 2 * U} L${x},${y} L${x + w},${hz + 2 * U}Z`, fill: T.rock });
          svgEl('path', mg, { d: `M${x},${y} L${x + w},${hz + 2 * U} L${x + w * 0.2},${hz + 2 * U}Z`, fill: '#000000', opacity: 0.14 });
          const sh = (hz - y) * 0.28;
          svgEl('path', mg, { d: `M${x},${y} L${x + w * sh / (hz - y)},${y + sh} l${-w * 0.12},${-sh * 0.25} l${-w * 0.14},${sh * 0.3} l${-w * 0.14},${-sh * 0.3} L${x - w * sh / (hz - y)},${y + sh}Z`, fill: T.snow });
        });
        svgEl('rect', layer(0.8), { x: X0, y: hz + 2 * U, width: X1 - X0, height: H, fill: T.ground });
        break;
      }
      case 'forest': {
        farRidge(14 * U, T.far, 0.15);
        [[0.3, 6, 9, T.leaf2], [0.55, 9, 14, T.leaf], [0.85, 14, 22, T.leaf]].forEach(([d, h0, h1, col], row) => {
          const g = layer(d);
          for (let x = X0; x < X1; x += (h0 * 0.45 + r() * 3) * U) pine(g, x, hz + row * 3 * U + r() * U, (h0 + r() * (h1 - h0)) * U, col, row === 0 ? T.leaf : T.leaf2);
        });
        svgEl('rect', layer(0.9), { x: X0, y: hz + 8 * U, width: X1 - X0, height: H, fill: T.ground });
        break;
      }
      case 'desert': {
        svgEl('path', layer(0.2), { d: hillPath(X0, X1, hz, 6 * U, 0.003, 2), fill: T.sand2 });
        svgEl('path', layer(0.5), { d: hillPath(X0, X1, hz + 5 * U, 5 * U, 0.005, 0.5), fill: T.sand });
        const cg = layer(0.6);
        [0.2, 0.75].forEach((cx) => {
          const x = cx * W, y = hz + 8 * U, s = U * (P ? 1.3 : 1);
          svgEl('path', cg, { d: `M${x},${y} v${-14 * s} a${2 * s},${2 * s} 0 0 1 ${4 * s},0 v${14 * s}Z M${x},${y - 7 * s} h${-4 * s} v${-4 * s} a${1.5 * s},${1.5 * s} 0 0 1 ${3 * s},0 v${1 * s}Z M${x + 4 * s},${y - 9 * s} h${4 * s} v${-4 * s} a${1.5 * s},${1.5 * s} 0 0 0 ${-3 * s},0`, fill: '#4F9A5A' });
        });
        svgEl('rect', layer(0.8), { x: X0, y: hz + 9 * U, width: X1 - X0, height: H, fill: T.sand });
        break;
      }
      case 'volcano': {
        farRidge(12 * U, T.far, 0.15);
        const vg = layer(0.4);
        const vx = (pr.x ?? 0.5) * W, top = (pr.top ?? (P ? 0.34 : 0.3)) * H, vw = (P ? 42 : 34) * U, cw = 5 * U;
        svgEl('path', vg, { d: `M${vx - vw},${hz + 3 * U} L${vx - cw},${top} h${2 * cw} L${vx + vw},${hz + 3 * U}Z`, fill: '#6B5045' });
        svgEl('path', vg, { d: `M${vx + cw},${top} L${vx + vw},${hz + 3 * U} h${-vw * 0.6}Z`, fill: '#000000', opacity: 0.18 });
        const erupt = pr.erupt !== false;
        const glow = svgEl('ellipse', vg, { cx: vx, cy: top, rx: cw * 1.4, ry: 1.2 * U, fill: '#FF7A2F' });
        const lava = svgEl('path', vg, { d: `M${vx - 1.5 * U},${top} q${-2 * U},${12 * U} ${-8 * U},${22 * U} M${vx + 1.5 * U},${top} q${2 * U},${10 * U} ${6 * U},${18 * U}`, fill: 'none', stroke: '#FF8A3D', 'stroke-width': 1.2 * U, 'stroke-linecap': 'round' });
        if (erupt) {
          const sg = svgEl('g', svg);
          const puffs = [...Array(9)].map((_, i) => ({ c: svgEl('circle', sg, { fill: i % 3 ? '#8E8794' : '#6E6876' }), ph: i / 9, dx: (r() - 0.5) * 14 * U }));
          const sparks = [...Array(14)].map(() => ({ c: svgEl('circle', sg, { r: 0.5 * U, fill: '#FFC15A' }), ph: r(), dx: (r() - 0.5) * 30 * U }));
          anim.push((lt) => {
            const g = 0.7 + 0.3 * Math.sin(lt * 9);
            glow.setAttribute('opacity', g.toFixed(2));
            lava.setAttribute('stroke-dasharray', `${24 * U * ctx.clamp(lt / 2)} ${40 * U}`);
            puffs.forEach((p) => {
              const k = mod(lt * 0.25 + p.ph, 1);
              p.c.setAttribute('cx', vx + p.dx * k);
              p.c.setAttribute('cy', top - k * (top + 8 * U));
              p.c.setAttribute('r', (3 + k * 14) * U);
              p.c.setAttribute('opacity', (0.85 * (1 - k * 0.7)).toFixed(2));
            });
            sparks.forEach((s) => {
              const k = mod(lt * 0.6 + s.ph, 1);
              s.c.setAttribute('cx', vx + s.dx * k);
              s.c.setAttribute('cy', top - 18 * U * k + 30 * U * k * k);
              s.c.setAttribute('opacity', (1 - k).toFixed(2));
            });
          });
        }
        svgEl('rect', layer(0.8), { x: X0, y: hz + 3 * U, width: X1 - X0, height: H, fill: T.ground });
        break;
      }
      case 'city': {
        const cg = layer(0.3);
        for (let x = X0; x < X1; x += (6 + r() * 6) * U) {
          const w = (5 + r() * 6) * U, h = (10 + r() * (P ? 34 : 24)) * U;
          svgEl('rect', cg, { x, y: hz - h, width: w, height: h + 2 * U, fill: r() < 0.5 ? T.far : T.mid });
          for (let wy = hz - h + 2 * U; wy < hz - U; wy += 2.6 * U) for (let wx = x + U; wx < x + w - U; wx += 2.2 * U) {
            if (r() < (time === 'night' ? 0.45 : 0.25)) svgEl('rect', cg, { x: wx, y: wy, width: 1.1 * U, height: 1.3 * U, fill: time === 'day' ? '#DDEFFF' : T.glow, opacity: 0.85 });
          }
        }
        svgEl('rect', layer(0.8), { x: X0, y: hz, width: X1 - X0, height: H, fill: T.road });
        break;
      }
      case 'sea': {
        const surf = svgEl('path', svg, { fill: grad(id + 'water', T.water[0], T.water[1]) });
        const crest = svgEl('path', svg, { fill: 'none', stroke: '#FFFFFF', 'stroke-width': 0.5 * U, opacity: 0.6 });
        const amp = 0.9 * U, wl = 18 * U;
        anim.push((lt) => {
          let d = `M0,${H} L0,${hz}`;
          let c = '';
          for (let x = 0; x <= W + 20; x += 12) {
            const y = hz + Math.sin((x / wl) * Math.PI * 2 + lt * 2) * amp;
            d += ` L${x},${y}`;
            c += `${c ? ' L' : 'M'}${x},${y}`;
          }
          surf.setAttribute('d', d + ` L${W},${H}Z`);
          crest.setAttribute('d', c);
        });
        for (let i = 0; i < 4; i++) svgEl('path', svg, { d: `M${(0.15 + i * 0.22) * W},${hz} l${-6 * U},${H} h${5 * U}Z`, fill: '#FFFFFF', opacity: 0.05 });
        if (pr.seabed !== false) svgEl('path', svg, { d: hillPath(0, W, H - 4 * U, 3 * U, 0.01, 0), fill: T.sand2, opacity: 0.9 });
        if (pr.island) {
          const ix = (pr.island.x ?? 0.5) * W, it = (pr.island.top ?? 0.3) * H, iw = (pr.island.width ?? 0.7) * W;
          svgEl('path', svg, { d: `M${ix - iw / 2},${H} L${ix - 4 * U},${it} q${4 * U},${-3 * U} ${8 * U},0 L${ix + iw / 2},${H}Z`, fill: '#5E9F58', stroke: '#2E4A2E', 'stroke-width': 0.4 * U });
          svgEl('path', svg, { d: `M${ix - iw / 2},${H} L${ix - (iw / 2) * ((hz - it) / (H - it)) - 4 * U},${hz} h${iw * ((hz - it) / (H - it)) + 8 * U} L${ix + iw / 2},${H}Z`, fill: '#7A6A58', opacity: 0.85 });
        }
        if (pr.iceberg) {
          // Iceberg: a small tip above the waterline, most of the mass below (above = fraction showing, default 0.1).
          const ib = pr.iceberg === true ? {} : pr.iceberg;
          const ix = (ib.x ?? 0.5) * W, iw = (ib.width ?? (P ? 0.5 : 0.3)) * W;
          const depth = Math.min(H - hz - 6 * U, (ib.depth ?? 0.8) * (H - hz));
          const above = Math.max(3 * U, depth * (ib.above ?? 0.1) * 1.3);
          svgEl('path', svg, { d: `M${ix - iw * 0.5},${hz + 2 * U} Q${ix - iw * 0.62},${hz + depth * 0.6} ${ix - iw * 0.18},${hz + depth} Q${ix + iw * 0.3},${hz + depth * 1.04} ${ix + iw * 0.52},${hz + depth * 0.45} Q${ix + iw * 0.56},${hz + 4 * U} ${ix + iw * 0.4},${hz} Z`, fill: '#BFE6F7', opacity: 0.85, stroke: '#7FB8D6', 'stroke-width': 0.4 * U });
          svgEl('path', svg, { d: `M${ix - iw * 0.4},${hz + 0.5 * U} L${ix - iw * 0.14},${hz - above} L${ix + iw * 0.04},${hz - above * 0.7} L${ix + iw * 0.3},${hz + 0.5 * U} Z`, fill: '#F4FBFF', stroke: '#7FB8D6', 'stroke-width': 0.4 * U });
        }
        const bg = svgEl('g', svg, { fill: '#FFFFFF', opacity: 0.45 });
        const bubbles = [...Array(14)].map(() => ({ c: svgEl('circle', bg, { r: (0.3 + r() * 0.5) * U }), x: r() * W, ph: r() }));
        anim.push((lt) => bubbles.forEach((b) => { const k = mod(lt * 0.18 + b.ph, 1); b.c.setAttribute('cx', b.x + Math.sin(lt * 2 + b.ph * 9) * U); b.c.setAttribute('cy', H - k * (H - hz)); }));
        const fishN = pr.fish ?? 3;
        for (let i = 0; i < fishN; i++) {
          const f = svgEl('svg', svg, { viewBox: '-56 -56 112 112', width: 9 * U, height: 9 * U, overflow: 'visible' });
          f.innerHTML = ctx.iconSvg('fish', { color: ['#FF8A5B', '#FFD166', '#7CC6FE'][i % 3] }).replace(/^<svg[^>]*>|<\/svg>$/g, '');
          f.setAttribute('stroke-width', 3);
          const y = hz + (0.25 + r() * 0.6) * (H - hz), sp = (3 + r() * 4) * U, x0 = r() * W, dir = i % 2 ? 1 : -1;
          anim.push((lt) => { f.setAttribute('x', mod(x0 - dir * lt * sp, W + 20 * U) - 10 * U); f.setAttribute('y', y + Math.sin(lt * 2 + i) * U); f.setAttribute('transform', dir > 0 ? '' : ''); });
        }
        break;
      }
      case 'room': {
        const wall = ctx.color(pr.wall, T.wall), floor = ctx.color(pr.floor, T.floor);
        svgEl('rect', svg, { x: 0, y: 0, width: W, height: hz, fill: wall });
        svgEl('rect', svg, { x: 0, y: hz, width: W, height: H - hz, fill: floor });
        svgEl('rect', svg, { x: 0, y: hz - 1.2 * U, width: W, height: 1.2 * U, fill: '#000000', opacity: 0.15 });
        const wx = (typeof pr.window === 'number' ? pr.window : 0.26) * W, wy = hz * 0.3, ww = (P ? 30 : 22) * U, wh = (P ? 24 : 18) * U;
        if (pr.window !== false) {
          svgEl('rect', svg, { x: wx - ww / 2, y: wy, width: ww, height: wh, fill: grad(id + 'win', TONES[pr.outside || 'day'].sky[0], TONES[pr.outside || 'day'].sky[1]), stroke: '#5A3E2B', 'stroke-width': 1.2 * U });
          svgEl('path', svg, { d: `M${wx},${wy} v${wh} M${wx - ww / 2},${wy + wh / 2} h${ww}`, stroke: '#5A3E2B', 'stroke-width': 0.8 * U });
          svgEl('circle', svg, { cx: wx - ww * 0.2, cy: wy + wh * 0.75, r: 4 * U, fill: '#5E9F58' });
        }
        if (pr.screen !== false) {
          const sx = (typeof pr.screen === 'number' ? pr.screen : 0.72) * W;
          svgEl('rect', svg, { x: sx - 11 * U, y: hz * 0.38, width: 22 * U, height: 13 * U, rx: U, fill: '#1E2430', stroke: '#111', 'stroke-width': 0.6 * U });
          const scr = svgEl('rect', svg, { x: sx - 10 * U, y: hz * 0.38 + U, width: 20 * U, height: 11 * U, fill: '#3FA66B' });
          anim.push((lt) => scr.setAttribute('opacity', (0.85 + 0.1 * Math.sin(lt * 5)).toFixed(2)));
        }
        if (pr.sofa !== false) {
          const sx = W * 0.5, sy = hz + 2 * U, sw = (P ? 52 : 40) * U, sc = ctx.color(pr.sofa, ctx.C.accent);
          svgEl('rect', svg, { x: sx - sw / 2, y: sy - 12 * U, width: sw, height: 10 * U, rx: 2.5 * U, fill: sc });
          svgEl('rect', svg, { x: sx - sw / 2 - 3 * U, y: sy - 6 * U, width: sw + 6 * U, height: 9 * U, rx: 2.5 * U, fill: sc });
          svgEl('rect', svg, { x: sx - sw / 2 - 3 * U, y: sy - 6 * U, width: sw + 6 * U, height: 9 * U, rx: 2.5 * U, fill: '#000', opacity: 0.12 });
        }
        svgEl('ellipse', svg, { cx: W * 0.5, cy: hz + (H - hz) * 0.45, rx: W * 0.32, ry: (H - hz) * 0.18, fill: ctx.C.accent2, opacity: 0.35 });
        break;
      }
      case 'space':
        break;
      default:
        svgEl('rect', layer(0.8), { x: X0, y: hz, width: X1 - X0, height: H, fill: T.ground });
    }

    if (pan) anim.push((lt) => layers.forEach(({ g, depth }) => g.setAttribute('transform', `translate(${-pan * lt * depth},0)`)));
    if (pr.dim) svgEl('rect', svg, { x: 0, y: 0, width: W, height: H, fill: '#000000', opacity: pr.dim });
    // Keep loose text (titles, notes) readable when the sky is close to the style's text color.
    const lk = (h) => ctx.luminance(h);
    const skyL = (lk(T.sky[0]) + lk(T.sky[1])) / 2, inkL = lk(ctx.C.ink);
    const ratio = (Math.max(skyL, inkL) + 0.05) / (Math.min(skyL, inkL) + 0.05);
    if (ratio < 3.2) {
      const halo = inkL > 0.5 ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.8)';
      const onCard = (el) => { for (let n = el; n && n !== root; n = n.parentElement) if (n.style.background || n.style.backgroundColor) return true; return false; };
      for (const el of root.querySelectorAll('.mav-text')) if (!onCard(el)) el.style.textShadow = `0 0 ${0.5 * U}px ${halo}, 0 0 ${1.2 * U}px ${halo}, 0 ${0.2 * U}px ${0.4 * U}px ${halo}`;
    }
    const at = pr.at ?? 0;
    return (lt) => {
      wrap.style.opacity = pr._backdrop ? 1 : ctx.clamp((lt - at) / 0.4);
      for (const f of anim) f(lt);
    };
  });

  // ---------------------------------------------------------------- props: stamp, thought, tag
  // Rotated rubber stamp that slams in: { "stamp": "NO!", "x": .5, "y": .3, "rotate": -8 }
  MA.registerProp('stamp', (ctx, root, pr, { at }) => {
    const { U } = ctx;
    const col = ctx.color(pr.color, ctx.C.accent);
    const el = ctx.mk('div', root, '', { fontFamily: `'${ctx.st.fonts.display}'`, fontWeight: 900, fontSize: (pr.size || 9) * U + 'px', color: col, border: `${0.8 * U}px solid ${col}`, borderRadius: 1.2 * U + 'px', padding: `${0.2 * U}px ${1.6 * U}px`, background: ctx.hexA(ctx.C.card, pr.fill === false ? 0 : 0.92), letterSpacing: '0.04em', zIndex: 6, whiteSpace: 'nowrap' });
    el.textContent = ctx.caseT(pr.stamp);
    ctx.place(el, pr.x ?? 0.5, pr.y ?? 0.35);
    return (lt) => {
      const k = ctx.ep(lt, at, 0.35);
      const s = 2.2 - 1.2 * Math.min(1, k.e * 1.05);
      ctx.setTf(el, `rotate(${pr.rotate ?? -8}deg)`, `scale(${s})`);
      el.style.opacity = k.p > 0 ? Math.min(1, k.p * 3) : 0;
      if (pr.exitAt != null) el.style.opacity = lt >= pr.exitAt ? 0 : el.style.opacity;
    };
  });

  // Thought cloud with emoji, icons or text: { "thought": ["🌙", "🚗"], "x": .55, "y": .2, "from": [.4, .45] }
  MA.registerProp('thought', (ctx, root, pr, { at }) => {
    const { U, W, H } = ctx;
    const size = (pr.size || 26) * U;
    const box = ctx.mk('div', root, '', { width: size * 1.5 + 'px', height: size + 'px', zIndex: 6 });
    ctx.place(box, pr.x ?? 0.6, pr.y ?? 0.22);
    box.innerHTML = `<svg viewBox="-75 -50 150 100" width="100%" height="100%" style="position:absolute;inset:0;overflow:visible"><path d="M-55,10 a22,22 0 0 1 10,-38 a30,30 0 0 1 50,-12 a26,26 0 0 1 45,14 a22,22 0 0 1 2,40 a24,24 0 0 1 -40,14 a30,30 0 0 1 -48,-4 a20,20 0 0 1 -19,-14Z" fill="${ctx.C.card}" stroke="${ctx.C.line}" stroke-width="${Math.max(2, ctx.st.outline)}"/></svg>`;
    const inner = ctx.mk('div', box, '', { position: 'absolute', inset: '18% 14%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1.5 * U + 'px' });
    const items = Array.isArray(pr.thought) ? pr.thought : [pr.thought];
    const vis = items.map((v) => {
      if (typeof v === 'string' && v.split(/\s+/).length > 1) {
        const tb = ctx.textBlock(inner, v, { size: pr.textSize || 3.6, weight: 800, maxW: 0.4 });
        return tb.el;
      }
      const w = ctx.mk('div', inner, '');
      ctx.visual(w, v, (size / U) * 0.42);
      return w;
    });
    const [fx, fy] = pr.from || [(pr.x ?? 0.6) - 0.12, (pr.y ?? 0.22) + 0.14];
    const dots = [0.25, 0.5, 0.72].map((k, i) => {
      const d = ctx.mk('div', root, '', { width: (1.2 + i * 0.8) * U + 'px', height: (1.2 + i * 0.8) * U + 'px', borderRadius: '50%', background: ctx.C.card, border: `${Math.max(2, ctx.st.outline - 1)}px solid ${ctx.C.line}`, zIndex: 6 });
      ctx.place(d, fx + ((pr.x ?? 0.6) - fx) * k * 0.7, fy + ((pr.y ?? 0.22) - fy) * k * 0.85);
      return d;
    });
    return (lt) => {
      dots.forEach((d, i) => { const k = ctx.ep(lt, at + i * 0.1, 0.25); ctx.setTf(d, `scale(${k.e})`); });
      const k = ctx.ep(lt, at + 0.3, 0.45);
      ctx.setTf(box, `scale(${k.e})`, k.p >= 1 ? ctx.loopTf('float', lt, 0.4) : '');
      vis.forEach((v, i) => { const q = ctx.ep(lt, at + 0.55 + i * 0.25, 0.4); v.style.transform = `scale(${q.e})`; });
      const gone = pr.exitAt != null && lt >= pr.exitAt;
      [box, ...dots].forEach((e) => (e.style.opacity = gone ? 0 : 1));
    };
  });

  // Label card with a small heading and a big value: { "tag": "Distance by car", "value": "1,236 km", "x": .7, "y": .2 }
  MA.registerProp('tag', (ctx, root, pr, { at }) => {
    const { U } = ctx;
    const el = ctx.mk('div', root, '', { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 0.3 * U + 'px', padding: `${1 * U}px ${2 * U}px`, zIndex: 6, transform: `rotate(${pr.rotate ?? 0}deg)` });
    ctx.applyCard(el, pr.color ? ctx.color(pr.color) : undefined);
    const k = ctx.mk('div', el, '', { fontFamily: `'${ctx.st.fonts.body}'`, fontWeight: 700, fontSize: (pr.size || 3) * U + 'px', color: ctx.C.muted, whiteSpace: 'nowrap' });
    k.textContent = ctx.caseT(pr.tag);
    let v = null;
    if (pr.value != null) {
      v = ctx.mk('div', el, '', { fontFamily: `'${ctx.st.fonts.display}'`, fontWeight: 800, fontSize: (pr.size || 3) * 2.1 * U + 'px', color: ctx.color(pr.valueColor, ctx.C.accent), whiteSpace: 'nowrap', lineHeight: 1 });
      v.textContent = String(pr.value);
    }
    ctx.place(el, pr.x ?? 0.5, pr.y ?? 0.3);
    return (lt) => {
      const q = ctx.ep(lt, at);
      const en = ctx.enterTf(pr.enter || 'pop', q.e, q.p);
      ctx.setTf(el, en.tf, `rotate(${pr.rotate ?? 0}deg)`);
      el.style.opacity = pr.exitAt != null && lt >= pr.exitAt ? 0 : en.o;
    };
  });

  // ---------------------------------------------------------------- scene: clock
  // "If Earth's history were one day": a 24-hour dial whose hand sweeps to `to`, with marks along the way.
  const hhmm = (h) => { const t = Math.max(0, Math.min(h, 24 - 1 / 3600)); const H = Math.floor(t), M = Math.floor((t - H) * 60); return `${String(H).padStart(2, '0')}:${String(M).padStart(2, '0')}`; };
  MA.registerScene('clock', {
    build(ctx, root, s) {
      const { W, H, U, P, C } = ctx;
      const ups = [];
      const t = ctx.sceneTitle(root, s.title, 0.05, { highlight: s.highlight });
      if (t) ups.push(t);
      const hours = s.hours || 24;
      const cy = s.y ?? (P ? 0.47 : 0.54);
      const size = (P ? 66 : 50) * U;
      const box = ctx.mk('div', root, '', { width: size + 'px', height: size + 'px' });
      ctx.place(box, 0.5, cy);
      const svg = svgEl('svg', box, { viewBox: '-110 -110 220 220', width: '100%', height: '100%', overflow: 'visible' });
      svgEl('circle', svg, { r: 100, fill: C.card, stroke: C.line, 'stroke-width': Math.max(3, ctx.st.outline) });
      const arcs = (s.segments || []).map((seg) => {
        const a0 = (seg.from / hours) * 360 - 90, a1 = (seg.to / hours) * 360 - 90;
        const p = (a) => [Math.cos((a * Math.PI) / 180) * 88, Math.sin((a * Math.PI) / 180) * 88];
        const [x0, y0] = p(a0), [x1, y1] = p(a1);
        return svgEl('path', svg, { d: `M${x0},${y0} A88,88 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1},${y1}`, fill: 'none', stroke: ctx.color(seg.color, C.accent2), 'stroke-width': 12, opacity: 0.85 });
      });
      for (let i = 0; i < hours; i++) {
        const a = (i / hours) * Math.PI * 2 - Math.PI / 2;
        const major = i % (hours / 8) === 0;
        svgEl('line', svg, { x1: Math.cos(a) * (major ? 70 : 76), y1: Math.sin(a) * (major ? 70 : 76), x2: Math.cos(a) * 80, y2: Math.sin(a) * 80, stroke: C.line, 'stroke-width': major ? 3 : 1.5 });
        if (major) { const tx = svgEl('text', svg, { x: Math.cos(a) * 58, y: Math.sin(a) * 58 + 5, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: C.ink, 'font-family': ctx.st.fonts.body }); tx.textContent = i; }
      }
      const hand = svgEl('g', svg);
      svgEl('line', hand, { x1: 0, y1: 10, x2: 0, y2: -84, stroke: C.accent, 'stroke-width': 5, 'stroke-linecap': 'round' });
      svgEl('circle', svg, { r: 7, fill: C.accent, stroke: C.line, 'stroke-width': 2 });
      const digital = ctx.mk('div', root, '', { fontFamily: `'${ctx.st.fonts.display}'`, fontWeight: 800, fontSize: (P ? 11 : 8) * U + 'px', color: C.ink, fontVariantNumeric: 'tabular-nums' });
      if (P) ctx.place(digital, 0.5, cy - size / H / 2 - 0.05);
      else ctx.place(digital, 0.5 + size / W / 2 + 0.13, cy);
      const label = s.label ? ctx.textBlock(root, s.label, { size: P ? 4.6 : 3.8, weight: 700, font: ctx.st.fonts.body, maxW: 0.8, highlight: s.highlight }) : null;
      if (label) ctx.place(label.el, 0.5, cy + size / H / 2 + 0.045);
      const markTag = ctx.mk('div', root, '', { fontFamily: `'${ctx.st.fonts.body}'`, fontWeight: 800, fontSize: (P ? 4.2 : 3.2) * U + 'px', padding: `${0.6 * U}px ${1.8 * U}px`, whiteSpace: 'nowrap', zIndex: 4, color: C.ink });
      ctx.applyCard(markTag);
      markTag.style.color = C.ink;
      ctx.place(markTag, 0.5, cy + size / H / 2 + (label ? 0.11 : 0.045));
      const marks = (s.marks || []).map((m) => {
        const a = (m.at / hours) * Math.PI * 2 - Math.PI / 2;
        const dot = svgEl('circle', svg, { cx: Math.cos(a) * 88, cy: Math.sin(a) * 88, r: 6, fill: ctx.color(m.color, C.warm), stroke: C.line, 'stroke-width': 2 });
        return { ...m, dot, text: m.label ? (m.time === false ? m.label : `${typeof m.time === 'string' ? m.time : hhmm(m.at)} · ${m.label}`) : (typeof m.time === 'string' ? m.time : hhmm(m.at)) };
      });
      const from = s.from ?? 0, to = s.to ?? 24, t0 = s.sweepAt ?? 0.6, dur = s.sweepDur ?? Math.max(1.5, (s.duration || 6) * 0.6);
      ups.push((lt) => {
        const q = ctx.ep(lt, 0.1, 0.6);
        ctx.setTf(box, `scale(${0.6 + 0.4 * q.e})`);
        box.style.opacity = q.p;
        arcs.forEach((a) => a.setAttribute('opacity', 0.85 * q.p));
        const k = (s.ease === 'linear' ? (x) => x : ctx.Ease.inOutCubic)(ctx.clamp((lt - t0) / dur));
        const h = from + (to - from) * k;
        hand.setAttribute('transform', `rotate(${(h / hours) * 360})`);
        digital.textContent = s.showTime === false ? '' : hhmm(h);
        digital.style.opacity = q.p;
        if (label) ctx.animWords(label.words, lt, t0 + dur * 0.6, 'rise', 0.04);
        let cur = null;
        marks.forEach((m) => { const on = h >= m.at - 1e-6; m.dot.setAttribute('opacity', on ? 1 : 0.25); m.dot.setAttribute('r', on ? 7 : 5); if (on) cur = m; });
        markTag.style.opacity = cur ? 1 : 0;
        if (cur && markTag.textContent !== cur.text) markTag.textContent = cur.text;
      });
      return ups;
    },
  });

  // ---------------------------------------------------------------- scene: flipCounter
  // Rolling tiles for a year or a count: { "type": "flipCounter", "value": "1872", "from": "1800", "label": "December" }
  MA.registerScene('flipCounter', {
    build(ctx, root, s) {
      const { U, P, C } = ctx;
      const ups = [];
      const t = ctx.sceneTitle(root, s.title, 0.05, { highlight: s.highlight });
      if (t) ups.push(t);
      const val = String(s.value);
      const from = String(s.from ?? '').padStart(val.length, '0');
      const cy = s.y ?? (P ? 0.42 : 0.48);
      const row = ctx.mk('div', root, '', { display: 'flex', gap: 1.2 * U + 'px', padding: `${1.6 * U}px`, background: s.plate === false ? 'transparent' : '#1B1D24', borderRadius: 2 * U + 'px' });
      ctx.place(row, 0.5, cy);
      const n = val.length;
      const tileW = Math.min((P ? 18 : 14) * U, ((P ? 0.86 : 0.7) * ctx.W) / n - 1.2 * U), tileH = tileW * 1.45;
      const tiles = [...val].map((ch, i) => {
        const tile = ctx.mk('div', row, '', { width: tileW + 'px', height: tileH + 'px', borderRadius: 1.2 * U + 'px', background: ctx.color(s.tileColor, '#2B2E38'), overflow: 'hidden', position: 'relative', boxShadow: `inset 0 ${-0.4 * U}px 0 rgba(0,0,0,.35)` });
        ctx.mk('div', tile, '', { position: 'absolute', left: 0, right: 0, top: '50%', height: Math.max(2, 0.25 * U) + 'px', background: 'rgba(0,0,0,.45)', zIndex: 2 });
        const isDigit = /\d/.test(ch);
        const strip = ctx.mk('div', tile, '', { position: 'absolute', left: 0, right: 0, top: 0, display: 'flex', flexDirection: 'column' });
        const digits = isDigit ? [...Array(10)].map((_, d) => d) : [ch];
        digits.forEach((d) => {
          const c = ctx.mk('div', strip, '', { height: tileH + 'px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: `'${ctx.st.fonts.display}'`, fontWeight: 800, fontSize: tileH * 0.72 + 'px', color: ctx.color(s.digitColor, '#F4F1EA') });
          c.textContent = d;
        });
        const start = isDigit ? +(/\d/.test(from[i]) ? from[i] : 0) : 0, end = isDigit ? +ch : 0;
        const spins = isDigit ? (s.spins ?? 1) * (n - i) : 0;
        return { strip, start, end, spins, isDigit };
      });
      const label = s.label ? ctx.textBlock(root, s.label, { size: P ? 5 : 4, weight: 700, font: ctx.st.fonts.body, maxW: 0.8, highlight: s.highlight }) : null;
      if (label) ctx.place(label.el, 0.5, cy + tileH / ctx.H / 2 + 0.07);
      const dur = s.rollDur ?? 1.8;
      ups.push((lt) => {
        const q = ctx.ep(lt, 0.1, 0.5);
        ctx.setTf(row, `scale(${0.7 + 0.3 * q.e})`);
        row.style.opacity = q.p;
        tiles.forEach((tl, i) => {
          if (!tl.isDigit) return;
          const k = ctx.Ease.outCubic(ctx.clamp((lt - 0.3 - i * 0.08) / dur));
          const total = tl.spins * 10 + mod(tl.end - tl.start, 10);
          const pos = mod(tl.start + total * k, 10);
          const whole = Math.floor(pos), frac = pos - whole;
          // two-cell window: current digit sliding up into the next
          tl.strip.style.transform = `translateY(${-(whole + frac) * (tileH)}px)`;
          if (whole === 9 && frac > 0) tl.strip.style.transform = `translateY(${-(9 * tileH) + 0}px)`;
        });
        if (label) ctx.animWords(label.words, lt, 0.4 + dur * 0.7, 'rise', 0.04);
      });
      return ups;
    },
  });

  // ---------------------------------------------------------------- scene: crossSection
  // Layers of a planet ("sphere") or of the ground ("strata"), revealed one by one with labels.
  MA.registerScene('crossSection', {
    build(ctx, root, s) {
      const { W, H, U, P, C } = ctx;
      const ups = [];
      const t = ctx.sceneTitle(root, s.title, 0.05, { highlight: s.highlight });
      if (t) ups.push(t);
      const layers = s.layers || [];
      const times = s.times || ctx.autoTimes(layers.length, s.duration || 6, 0.6, 0.6);
      const cy = s.y ?? (P ? 0.46 : 0.54);
      const items = [];
      if ((s.mode || 'sphere') === 'sphere') {
        const twoCol = P && layers.length > 3;
        const size = (P ? (twoCol ? 60 : 70) : 52) * U;
        const box = ctx.mk('div', root, '', { width: size + 'px', height: size + 'px' });
        ctx.place(box, s.x ?? (P ? 0.5 : 0.36), cy);
        const svg = svgEl('svg', box, { viewBox: '-110 -110 220 220', width: '100%', height: '100%', overflow: 'visible' });
        const n = layers.length;
        layers.forEach((L, i) => {
          const rr = L.r ?? 100 * (1 - i / (n + 0.4));
          const half = svgEl('path', svg, { d: `M0,${-rr} A${rr},${rr} 0 0 1 0,${rr} A${rr},${rr} 0 0 1 0,${-rr}Z`, fill: ctx.color(L.color, [C.cool, C.warm, C.accent3, C.accent][i % 4]), stroke: C.line, 'stroke-width': 2 });
          const tg = ctx.mk('div', root, '', { fontFamily: `'${ctx.st.fonts.body}'`, fontWeight: 800, fontSize: (P ? 3.6 : 3) * U + 'px', padding: `${0.4 * U}px ${1.2 * U}px`, whiteSpace: 'nowrap', zIndex: 4 });
          ctx.applyCard(tg); tg.style.color = C.ink;
          tg.innerHTML = `${ctx.esc(L.name)}${L.note ? `<span style="font-weight:600;opacity:.7"> · ${ctx.esc(L.note)}</span>` : ''}`;
          const ly = cy - (size / H / 2) * (rr / 110) * 0.9 + i * 0.0;
          const lx = P ? 0.5 : 0.72;
          if (twoCol) ctx.place(tg, i % 2 ? 0.72 : 0.28, cy + size / H / 2 + 0.035 + Math.floor(i / 2) * 0.045);
          else if (P) ctx.place(tg, 0.5, cy + size / H / 2 + 0.035 + i * 0.045);
          else ctx.place(tg, lx, cy - 0.2 + i * 0.09, 'left');
          items.push({ half, tg, at: times[i], ly });
        });
        if (s.hole) {
          const line = svgEl('line', svg, { x1: 0, y1: -108, x2: 0, y2: 108, stroke: C.ink, 'stroke-width': 3, 'stroke-dasharray': '6 5' });
          const dot = svgEl('circle', svg, { r: 6, fill: ctx.color(s.hole.color, C.accent), stroke: C.line, 'stroke-width': 2 });
          const h0 = s.hole.at ?? 1, hd = s.hole.dur ?? 3;
          ups.push((lt) => {
            const k = ctx.Ease.inOutCubic(ctx.clamp((lt - h0) / hd));
            line.setAttribute('opacity', ctx.clamp((lt - h0 + 0.5) / 0.5));
            dot.setAttribute('cy', -108 + 216 * k);
            dot.setAttribute('opacity', lt >= h0 ? 1 : 0);
          });
        }
        const svgSpin = s.spin ? svgEl('g', svg) : null;
        ups.push((lt) => {
          const q = ctx.ep(lt, 0.1, 0.6);
          ctx.setTf(box, `scale(${0.7 + 0.3 * q.e})`);
          box.style.opacity = q.p;
          items.forEach((it, i) => {
            const k = ctx.ep(lt, it.at, 0.5);
            // outer layers stay full; inner layers grow in from the center
            it.half.setAttribute('transform', i === 0 ? '' : `scale(${Math.max(0.001, k.e)})`);
            it.tg.style.opacity = k.p > 0 ? 1 : 0;
            ctx.setTf(it.tg, ctx.enterTf('rise', k.e, k.p).tf);
          });
        });
        if (svgSpin) svgSpin.remove();
      } else {
        // strata: horizontal bands from the surface down
        const top = s.top ?? (P ? 0.3 : 0.28), bottom = s.bottom ?? (P ? 0.72 : s.note ? 0.72 : 0.8);
        const x0 = 0.06 * W, x1 = 0.94 * W;
        const wrap = ctx.mk('div', root, '', { position: 'absolute', left: x0 + 'px', top: top * H + 'px', width: x1 - x0 + 'px', height: (bottom - top) * H + 'px', overflow: 'hidden', borderRadius: 1.6 * U + 'px', border: `${Math.max(3, ctx.st.outline)}px solid ${C.line}` });
        const total = layers.reduce((a, L) => a + (L.h ?? 1), 0);
        let acc = 0;
        layers.forEach((L, i) => {
          const h = ((L.h ?? 1) / total) * 100;
          const band = ctx.mk('div', wrap, '', { position: 'absolute', left: 0, right: 0, top: acc + '%', height: h + '%', background: ctx.color(L.color, ['#C9A36B', '#A77A4E', '#8A5E3C', '#6E4A30'][i % 4]), display: 'flex', alignItems: 'center', paddingLeft: 2 * U + 'px', boxShadow: 'inset 0 2px 0 rgba(0,0,0,.18)' });
          const tg = ctx.mk('div', band, '', { fontFamily: `'${ctx.st.fonts.body}'`, fontWeight: 800, fontSize: (P ? 3.6 : 3) * U + 'px', color: '#FFFFFF', textShadow: '0 2px 3px rgba(0,0,0,.45)', whiteSpace: 'nowrap' });
          tg.textContent = L.name + (L.note ? ` · ${L.note}` : '');
          items.push({ band, tg, at: times[i] });
          acc += h;
        });
        if (s.chamber) {
          const ch = ctx.mk('div', wrap, '', { position: 'absolute', left: '50%', bottom: '6%', width: '34%', height: '26%', transform: 'translateX(-50%)', borderRadius: '50% 50% 40% 40%', background: 'radial-gradient(circle at 50% 40%, #FFD166, #FF6B2C 55%, #B8321E)' });
          const pipe = ctx.mk('div', wrap, '', { position: 'absolute', left: '50%', top: 0, bottom: '30%', width: '5%', transform: 'translateX(-50%)', background: 'linear-gradient(#FF8A3D, #FF6B2C)' });
          ups.push((lt) => {
            const k = ctx.ep(lt, s.chamber.at ?? 1, 0.8);
            ch.style.opacity = k.p; pipe.style.opacity = ctx.clamp((lt - (s.chamber.at ?? 1) - 0.4) / 0.6);
            pipe.style.clipPath = `inset(${(1 - ctx.clamp((lt - (s.chamber.at ?? 1) - 0.4) / 1.2)) * 100}% 0 0 0)`;
          });
        }
        ups.push((lt) => items.forEach((it) => {
          const k = ctx.ep(lt, it.at, 0.5);
          it.band.style.clipPath = `inset(0 ${(1 - k.e) * 100}% 0 0)`;
          it.tg.style.opacity = ctx.clamp((lt - it.at - 0.2) / 0.3);
        }));
      }
      if (s.note) {
        const side = !P && (s.mode || 'sphere') === 'sphere';
        const nt = ctx.textBlock(root, s.note, { size: P ? 4.4 : 3.6, weight: 700, font: ctx.st.fonts.body, maxW: side ? 0.36 : 0.84, highlight: s.highlight });
        if (side) ctx.place(nt.el, s.noteX ?? 0.8, s.noteY ?? Math.min(0.78, cy - 0.2 + layers.length * 0.09 + 0.08));
        else ctx.place(nt.el, s.noteX ?? 0.5, s.noteY ?? (P ? 0.76 : 0.8));
        ups.push((lt) => ctx.animWords(nt.words, lt, s.noteAt ?? Math.max(...times, 0.5) + 0.5, 'rise', 0.04));
      }
      return ups;
    },
  });

  // ---------------------------------------------------------------- scene: branches
  // A family tree that splits from one root into several tips, then traces one path:
  // { "type": "branches", "root": "66 million years ago", "tips": [{ "emoji": "🦖", "label": "T. rex" }, ...], "highlight": 4 }
  MA.registerScene('branches', {
    build(ctx, root, s) {
      const { W, H, U, P, C } = ctx;
      const ups = [];
      const t = ctx.sceneTitle(root, s.title, 0.05, { highlight: s.highlightWords });
      if (t) ups.push(t);
      const tips = s.tips || [];
      const n = tips.length;
      const top = s.top ?? (P ? 0.3 : 0.3), bottom = s.bottom ?? (P ? 0.7 : s.note ? 0.66 : 0.76);
      const rootX = 0.5 * W, rootY = bottom * H, forkY = (top + (bottom - top) * 0.55) * H;
      const svg = svgEl('svg', root, { width: W, height: H, style: 'position:absolute;inset:0;overflow:visible;z-index:1' });
      const xs = tips.map((_, i) => (n === 1 ? 0.5 : 0.1 + (0.8 * i) / (n - 1)) * W);
      const sw = Math.max(1.2 * U, 6);
      const trunk = svgEl('path', svg, { d: `M${rootX},${rootY} L${rootX},${forkY}`, stroke: C.line, 'stroke-width': sw, fill: 'none', 'stroke-linecap': 'round' });
      const paths = xs.map((x) => svgEl('path', svg, { d: `M${rootX},${forkY} C${rootX},${forkY - 6 * U} ${x},${forkY - 4 * U} ${x},${top * H + 7 * U}`, stroke: C.line, 'stroke-width': sw * 0.7, fill: 'none', 'stroke-linecap': 'round', pathLength: 100, 'stroke-dasharray': '0 100' }));
      const hlIdx = s.highlight;
      const hlPath = hlIdx != null ? svgEl('path', svg, { d: `M${rootX},${rootY} L${rootX},${forkY} C${rootX},${forkY - 6 * U} ${xs[hlIdx]},${forkY - 4 * U} ${xs[hlIdx]},${top * H + 7 * U}`, stroke: ctx.color(s.hlColor, C.warm), 'stroke-width': sw * 1.1, fill: 'none', 'stroke-linecap': 'round', pathLength: 100, 'stroke-dasharray': '0 100' }) : null;
      const nodes = tips.map((tp, i) => {
        const el = ctx.mk('div', root, '', { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.6 * U + 'px', zIndex: 3 });
        const disc = ctx.mk('div', el, '', { width: (P ? 12 : 10) * U + 'px', height: (P ? 12 : 10) * U + 'px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' });
        ctx.applyCard(disc, i === hlIdx ? ctx.color(s.hlColor, C.warm) : undefined);
        disc.style.borderRadius = '50%';
        ctx.visual(disc, tp.icon || tp.emoji || tp.src ? (tp.src ? { src: tp.src } : tp.icon || tp.emoji) : '•', (P ? 8 : 7));
        if (tp.label) { const lb = ctx.mk('div', el, '', { textShadow: `0 0 ${0.6 * U}px ${C.bg}`, fontFamily: `'${ctx.st.fonts.body}'`, fontWeight: 800, fontSize: (P ? 3 : 2.6) * U + 'px', color: C.ink, whiteSpace: 'nowrap' }); lb.textContent = tp.label; }
        ctx.place(el, xs[i] / W, top + 0.01);
        return el;
      });
      const rl = s.root ? ctx.mk('div', root, '', { fontFamily: `'${ctx.st.fonts.body}'`, fontWeight: 800, fontSize: (P ? 3.6 : 3) * U + 'px', padding: `${0.4 * U}px ${1.4 * U}px`, whiteSpace: 'nowrap', zIndex: 3 }) : null;
      if (rl) { ctx.applyCard(rl); rl.style.color = C.ink; rl.textContent = s.root; ctx.place(rl, 0.5, bottom + 0.035); }
      const growAt = 0.4, growDur = s.growDur ?? 1.4, hlAt = s.highlightAt ?? growAt + growDur + 0.6;
      ups.push((lt) => {
        const k0 = ctx.clamp((lt - growAt) / 0.5);
        trunk.setAttribute('stroke-dasharray', `${(rootY - forkY) * k0} 10000`);
        paths.forEach((p, i) => p.setAttribute('stroke-dasharray', `${ctx.Ease.outCubic(ctx.clamp((lt - growAt - 0.4 - i * 0.08) / growDur)) * 100} 100`));
        nodes.forEach((el, i) => { const q = ctx.ep(lt, growAt + 0.4 + growDur * 0.8 + i * 0.08, 0.4); ctx.setTf(el, `scale(${q.e})`); });
        if (rl) rl.style.opacity = ctx.clamp((lt - 0.2) / 0.3);
        if (hlPath) hlPath.setAttribute('stroke-dasharray', `${ctx.Ease.inOutCubic(ctx.clamp((lt - hlAt) / 1.2)) * 100} 100`);
      });
      if (s.note) {
        const nt = ctx.textBlock(root, s.note, { size: P ? 4.4 : 3.6, weight: 700, font: ctx.st.fonts.body, maxW: 0.84, highlight: s.highlightWords });
        ctx.place(nt.el, 0.5, s.noteY ?? (P ? 0.78 : 0.8));
        ups.push((lt) => ctx.animWords(nt.words, lt, hlAt + 0.4, 'rise', 0.04));
      }
      return ups;
    },
  });

  // Sun arc and a shadow that follows it. noonAltitude 90 = sun straight overhead at noon (no shadow).
  // { "type": "sunPath", "noonAltitude": 90, "subject": "pole" | icon | emoji, "from": 7, "to": 17, "sweepDur": 6, "noonNote": "No shadow!" }
  MA.registerScene('sunPath', {
    autoDuration: (s) => 0.6 + (s.sweepDur ?? 6) + (s.holdNoon ?? 1.2) + 1.2,
    build(ctx, root, s) {
      const { W, H, U, P, C } = ctx;
      const ups = [];
      const t = ctx.sceneTitle(root, s.title, 0.05, { highlight: s.highlight });
      if (t) ups.push(t);
      const gy = (s.groundY ?? (P ? 0.66 : 0.7)) * H, cx = 0.5 * W;
      const arcTop = (s.arcTop ?? (P ? 0.24 : 0.22)) * H;
      const arcW = (P ? 0.4 : 0.34) * W, arcH = gy - arcTop;
      const N = ((s.noonAltitude ?? 90) * Math.PI) / 180;
      const svg = svgEl('svg', root, { width: W, height: H, style: 'position:absolute;inset:0;overflow:visible;z-index:1' });
      // the sun's path, drawn as a dashed half ellipse
      const pts = [];
      for (let i = 0; i <= 40; i++) { const f = (Math.PI * i) / 40; pts.push(`${cx - arcW * Math.cos(f)},${gy - arcH * Math.sin(f) * Math.sin(N)}`); }
      svgEl('path', svg, { d: 'M' + pts.join(' L'), fill: 'none', stroke: ctx.hexA(C.ink, 0.35), 'stroke-width': 0.4 * U, 'stroke-dasharray': `${1.2 * U} ${1.2 * U}` });
      if (s.groundPatch !== false) svgEl('ellipse', svg, { cx, cy: gy + 2 * U, rx: (P ? 40 : 34) * U, ry: 6 * U, fill: ctx.color(s.groundColor, C.green), opacity: 0.85, stroke: C.line, 'stroke-width': Math.max(2, ctx.st.outline * 0.6) });
      const shadow = svgEl('path', svg, { fill: '#000000', opacity: 0.38 });
      const hSub = (s.subjectSize ?? (P ? 18 : 22)) * U;
      const sub = s.subject || 'pole';
      if (sub === 'pole') {
        svgEl('rect', svg, { x: cx - 0.6 * U, y: gy - hSub, width: 1.2 * U, height: hSub, fill: C.line });
        svgEl('path', svg, { d: `M${cx + 0.6 * U},${gy - hSub} l${7 * U},${2 * U} l${-7 * U},${2.2 * U}Z`, fill: ctx.color(s.flagColor, C.accent), stroke: C.line, 'stroke-width': 0.3 * U });
      } else {
        const holder = ctx.mk('div', root, '', { position: 'absolute', zIndex: 2, width: hSub + 'px', height: hSub + 'px', left: cx - hSub / 2 + 'px', top: gy - hSub + 'px', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' });
        ctx.visual(holder, sub, hSub / U);
      }
      const sunEl = ctx.mk('div', root, '', { position: 'absolute', zIndex: 2, width: 12 * U + 'px', height: 12 * U + 'px', left: 0, top: 0 });
      sunEl.innerHTML = ctx.iconSvg('sun', { face: !!s.sunFace });
      const timeEl = ctx.mk('div', root, '', { fontFamily: `'${ctx.st.fonts.display}'`, fontWeight: 800, fontSize: (P ? 4.2 : 3.4) * U + 'px', padding: `${0.3 * U}px ${1.6 * U}px`, zIndex: 3, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' });
      ctx.applyCard(timeEl);
      timeEl.style.color = C.ink;
      ctx.place(timeEl, 0.5, gy / H + (P ? 0.07 : 0.1));
      if (s.showTime === false) timeEl.style.display = 'none';
      let noteEl = null;
      if (s.noonNote) {
        noteEl = ctx.mk('div', root, '', { fontFamily: `'${ctx.st.fonts.display}'`, fontWeight: 900, fontSize: (P ? 6 : 5) * U + 'px', color: C.accent, zIndex: 4, whiteSpace: 'nowrap', textShadow: `0 0 ${0.8 * U}px ${C.bg}` });
        noteEl.textContent = ctx.caseT(s.noonNote);
        ctx.place(noteEl, s.noteX ?? (P ? 0.5 : 0.72), s.noteY ?? (P ? 0.5 : 0.44));
      }
      const h0 = s.from ?? 7, h1 = s.to ?? 17, sweep = s.sweepDur ?? 6, hold = s.holdNoon ?? 1.2, t0 = 0.6;
      const hourAt = (lt) => {
        const half = sweep / 2, k = lt - t0;
        if (k <= 0) return h0;
        if (k < half) return h0 + (12 - h0) * ctx.Ease.inOutCubic(k / half);
        if (k < half + hold) return 12;
        return 12 + (h1 - 12) * ctx.Ease.inOutCubic(ctx.clamp((k - half - hold) / half));
      };
      ups.push((lt) => {
        const h = hourAt(lt);
        const f = (Math.PI * (h - 6)) / 12;
        const sx = cx - arcW * Math.cos(f), sy = gy - arcH * Math.sin(f) * Math.sin(N);
        sunEl.style.transform = `translate(${sx - 6 * U}px, ${sy - 6 * U}px)`;
        const d = [-Math.cos(f), Math.sin(f) * Math.sin(N), Math.sin(f) * Math.cos(N)];
        let tipX = 0, tipZ = 0;
        if (d[1] > 0.02) { tipX = (-hSub * d[0]) / d[1]; tipZ = (-hSub * d[2]) / d[1]; }
        const len = Math.hypot(tipX, tipZ), maxL = hSub * 3.2;
        if (len > maxL) { tipX *= maxL / len; tipZ *= maxL / len; }
        const bw = (sub === 'pole' ? 2.6 : 6) * U;
        const ty = gy - tipZ * 0.35;
        shadow.setAttribute('d', `M${cx - bw / 2},${gy + 0.6 * U} L${cx + tipX - bw * 0.45},${ty + 0.6 * U} Q${cx + tipX},${ty + 1.4 * U} ${cx + tipX + bw * 0.45},${ty - 0.6 * U} L${cx + bw / 2},${gy - 0.6 * U} Z`);
        const hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 5) * 5;
        timeEl.textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
        if (noteEl) { const atNoon = t0 + sweep / 2; const q = ctx.ep(lt, atNoon, 0.35); ctx.setTf(noteEl, `rotate(-6deg) scale(${q.p > 0 ? 2 - q.e : 0})`); noteEl.style.opacity = q.p > 0 ? 1 : 0; }
      });
      return ups;
    },
  });

  MA.SCENERY = ['night-road', 'road', 'hills', 'farm', 'mountains', 'forest', 'desert', 'volcano', 'city', 'sea', 'room', 'space'];
})();
