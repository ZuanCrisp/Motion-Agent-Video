/*
 * motionagentvideo: 3D scene module (three.js, bundled in vendor/three.iife.js)
 *
 * Scene type `scene3d`: toon-shaded objects with cartoon outlines, an orbiting or
 * dollying camera, a 3D chibi character that walks and waves, and DOM labels pinned
 * to objects. Every transform is a function of time, so frames render in any order.
 */
(function () {
  'use strict';
  const MA = window.MotionAgent;
  if (!MA) throw new Error('three-scene.js must load after motion-engine.js');
  const DEG = Math.PI / 180;

  function toonGradient(T) {
    const tex = new T.DataTexture(new Uint8Array([80, 165, 255]), 3, 1, T.RedFormat);
    tex.minFilter = tex.magFilter = T.NearestFilter;
    tex.needsUpdate = true;
    return tex;
  }

  function makeMaterial(T, kind, color, grad) {
    switch (kind) {
      case 'standard': return new T.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05 });
      case 'metal': return new T.MeshStandardMaterial({ color, roughness: 0.25, metalness: 0.85 });
      case 'glass': return new T.MeshStandardMaterial({ color, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.45 });
      case 'flat': return new T.MeshBasicMaterial({ color });
      case 'glow': return new T.MeshBasicMaterial({ color });
      default: return new T.MeshToonMaterial({ color, gradientMap: grad });
    }
  }

  // ---------------------------------------------------------------- builder
  MA.registerScene('scene3d', {
    build(ctx, root, s) {
      const T = window.THREE;
      if (!T) throw new Error('scene3d needs vendor/three.iife.js loaded before three-scene.js');
      const { W, H, C, st } = ctx;
      const ups = [];

      // Canvas sits under the scene's text layers.
      const canvas = ctx.mk('canvas', root, '', { position: 'absolute', inset: 0, width: W + 'px', height: H + 'px', zIndex: 0 });
      canvas.width = W; canvas.height = H;
      const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(1);
      renderer.setSize(W, H, false);
      renderer.setClearColor(0x000000, 0);

      const scene = new T.Scene();
      const grad = toonGradient(T);
      const lineColor = new T.Color(C.line);
      const outlineOn = (st.outline || 0) > 0 && s.outline !== false;

      scene.add(new T.HemisphereLight('#ffffff', C.bg2, ctx.darkBg ? 1.6 : 1.25));
      const sun = new T.DirectionalLight('#ffffff', ctx.darkBg ? 2.4 : 2.0);
      sun.position.set(4, 7, 6);
      scene.add(sun);
      scene.add(new T.AmbientLight('#ffffff', 0.25));

      const col = (v, fb) => new T.Color(ctx.color(v, fb) || fb);

      function mesh(geo, color, kind, opts = {}) {
        const m = new T.Mesh(geo, makeMaterial(T, kind || s.material || 'toon', color, grad));
        if (outlineOn && opts.outline !== false && kind !== 'glass') {
          const hull = new T.Mesh(geo, new T.MeshBasicMaterial({ color: lineColor, side: T.BackSide }));
          hull.scale.setScalar(1 + (opts.hull ?? 0.045));
          m.add(hull);
        }
        return m;
      }

      // Ready-made objects. Each returns a Group about 1 unit tall/wide, base near y=0 when it stands on the floor.
      const rand = ctx.rng(11);
      const SHAPES = {
        box: (o) => mesh(new T.BoxGeometry(1, 1, 1), col(o.color, C.accent), o.material),
        sphere: (o) => mesh(new T.SphereGeometry(0.5, 48, 32), col(o.color, C.accent), o.material),
        cylinder: (o) => mesh(new T.CylinderGeometry(0.5, 0.5, 1, 48), col(o.color, C.accent2), o.material),
        cone: (o) => mesh(new T.ConeGeometry(0.5, 1, 48), col(o.color, C.warm), o.material),
        torus: (o) => mesh(new T.TorusGeometry(0.42, 0.16, 24, 64), col(o.color, C.accent3), o.material),
        capsule: (o) => mesh(new T.CapsuleGeometry(0.3, 0.5, 8, 24), col(o.color, C.accent2), o.material),
        gem: (o) => mesh(new T.OctahedronGeometry(0.55, 0), col(o.color, C.accent3), o.material || 'standard', { hull: 0.06 }),
        ico: (o) => mesh(new T.IcosahedronGeometry(0.55, 0), col(o.color, C.accent2), o.material, { hull: 0.06 }),
        knot: (o) => mesh(new T.TorusKnotGeometry(0.36, 0.12, 128, 24), col(o.color, C.accent), o.material),
        coin: (o) => {
          const g = new T.Group();
          const c = mesh(new T.CylinderGeometry(0.5, 0.5, 0.1, 48), col(o.color, C.warm), o.material || 'metal');
          c.rotation.x = Math.PI / 2;
          g.add(c);
          return g;
        },
        planet: (o) => {
          const g = new T.Group();
          g.add(mesh(new T.SphereGeometry(0.5, 48, 32), col(o.color, C.accent3), o.material));
          const ring = mesh(new T.TorusGeometry(0.78, 0.05, 12, 96), col(o.ringColor, C.warm), o.material, { hull: 0.25 });
          ring.rotation.x = 72 * DEG; ring.rotation.y = 12 * DEG;
          g.add(ring);
          return g;
        },
        earth: (o) => {
          const g = new T.Group();
          g.add(mesh(new T.SphereGeometry(0.5, 48, 32), col(o.color, C.cool), o.material));
          for (let i = 0; i < 9; i++) {
            const th = rand() * Math.PI * 2, ph = Math.acos(rand() * 1.6 - 0.8);
            const land = mesh(new T.DodecahedronGeometry(0.09 + rand() * 0.07, 0), col('@green', C.green), o.material, { outline: false });
            land.position.set(Math.sin(ph) * Math.cos(th) * 0.47, Math.cos(ph) * 0.47, Math.sin(ph) * Math.sin(th) * 0.47);
            land.scale.set(1.6, 0.5, 1.6);
            land.lookAt(0, 0, 0);
            g.add(land);
          }
          return g;
        },
        moon: (o) => {
          const g = new T.Group();
          g.add(mesh(new T.SphereGeometry(0.5, 48, 32), col(o.color, '#C9CCD6'), o.material));
          for (let i = 0; i < 6; i++) {
            const th = rand() * Math.PI * 2, ph = Math.acos(rand() * 1.6 - 0.8);
            const cr = mesh(new T.SphereGeometry(0.06 + rand() * 0.05, 16, 12), col('#9EA3B3'), o.material, { outline: false });
            cr.position.set(Math.sin(ph) * Math.cos(th) * 0.47, Math.cos(ph) * 0.47, Math.sin(ph) * Math.sin(th) * 0.47);
            cr.scale.set(1, 1, 0.35);
            cr.lookAt(0, 0, 0);
            g.add(cr);
          }
          return g;
        },
        sun: (o) => {
          const g = new T.Group();
          g.add(mesh(new T.SphereGeometry(0.5, 48, 32), col(o.color, C.warm), o.material || 'glow'));
          for (let i = 0; i < 10; i++) {
            const r = mesh(new T.ConeGeometry(0.08, 0.26, 12), col(o.color, C.warm), 'glow', { outline: false });
            const a = (i / 10) * Math.PI * 2;
            r.position.set(Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0);
            r.rotation.z = a - Math.PI / 2;
            g.add(r);
          }
          return g;
        },
        cloud: (o) => {
          const g = new T.Group();
          [[0, 0, 0, 0.42], [0.4, -0.08, 0, 0.32], [-0.42, -0.1, 0, 0.3], [0.1, 0.18, -0.1, 0.32]].forEach(([x, y, z, r]) => {
            const p = mesh(new T.SphereGeometry(r, 32, 24), col(o.color, '#FFFFFF'), o.material);
            p.position.set(x, y, z);
            g.add(p);
          });
          return g;
        },
        tree: (o) => {
          const g = new T.Group();
          const trunk = mesh(new T.CylinderGeometry(0.1, 0.13, 0.5, 16), col('#8B5A3C'), o.material);
          trunk.position.y = 0.25;
          const top = mesh(new T.IcosahedronGeometry(0.45, 0), col(o.color, C.green), o.material, { hull: 0.06 });
          top.position.y = 0.85;
          g.add(trunk, top);
          return g;
        },
        house: (o) => {
          const g = new T.Group();
          const base = mesh(new T.BoxGeometry(0.9, 0.7, 0.8), col(o.color, C.card), o.material);
          base.position.y = 0.35;
          const roof = mesh(new T.ConeGeometry(0.75, 0.5, 4), col(o.roofColor, C.accent), o.material);
          roof.position.y = 0.95; roof.rotation.y = Math.PI / 4;
          const door = mesh(new T.BoxGeometry(0.2, 0.34, 0.04), col('@line', C.line), 'flat', { outline: false });
          door.position.set(0, 0.17, 0.41);
          g.add(base, roof, door);
          return g;
        },
        rocket: (o) => {
          const g = new T.Group();
          const body = mesh(new T.CylinderGeometry(0.22, 0.26, 0.9, 32), col(o.color, C.card), o.material);
          body.position.y = 0.65;
          const nose = mesh(new T.ConeGeometry(0.22, 0.4, 32), col(o.noseColor, C.accent), o.material);
          nose.position.y = 1.3;
          const win = mesh(new T.SphereGeometry(0.09, 16, 12), col('@cool', C.cool), o.material);
          win.position.set(0, 0.8, 0.21);
          g.add(body, nose, win);
          for (let i = 0; i < 3; i++) {
            const fin = mesh(new T.BoxGeometry(0.04, 0.3, 0.25), col(o.noseColor, C.accent), o.material);
            const a = (i / 3) * Math.PI * 2;
            fin.position.set(Math.sin(a) * 0.26, 0.3, Math.cos(a) * 0.26);
            fin.rotation.y = a;
            g.add(fin);
          }
          const flame = mesh(new T.ConeGeometry(0.15, 0.4, 16), col('@warm', C.warm), 'glow', { outline: false });
          flame.rotation.x = Math.PI; flame.position.y = 0.0;
          flame.name = 'flame';
          g.add(flame);
          return g;
        },
        character: (o) => chibi(o),
      };

      // 3D chibi character, sharing looks with the 2D presets.
      function chibi(o) {
        const presets = MA.CHARACTER_PRESETS || {};
        const base = typeof o.character === 'string' ? presets[o.character] || {} : { ...(presets[o.character?.base] || {}), ...(o.character || {}) };
        const L = { skin: '#F2C29B', hair: '#2B1B17', shirt: '@accent2', pants: '#34415E', shoes: '#26232E', ...base, ...(o.look || {}) };
        const c = (v) => col(v, v);
        const g = new T.Group();
        const body = new T.Group();
        g.add(body);
        const torso = mesh(new T.CapsuleGeometry(0.27, 0.28, 8, 24), c(L.robot ? L.metal : L.shirt), o.material);
        torso.position.y = 0.88;
        const head = new T.Group();
        head.position.y = 1.45;
        head.add(mesh(new T.SphereGeometry(0.4, 40, 28), c(L.robot ? L.metal : L.skin), o.material));
        if (!L.robot && L.hairStyle !== 'bald') {
          const hairCol = L.hairStyle === 'hijab' ? L.hijab : L.hairStyle === 'cap' ? L.cap : L.hair;
          const hair = mesh(new T.SphereGeometry(0.43, 40, 20, 0, Math.PI * 2, 0, Math.PI * (L.hairStyle === 'hijab' ? 0.62 : 0.45)), c(hairCol), o.material);
          hair.rotation.x = -0.25;
          head.add(hair);
        }
        const eyes = new T.Group();
        [-0.14, 0.14].forEach((x) => {
          const e = new T.Mesh(new T.SphereGeometry(0.055, 16, 12), new T.MeshBasicMaterial({ color: L.robot ? c(L.light) : '#1E1A24' }));
          e.position.set(x, 0.02, 0.37);
          e.scale.set(0.8, 1.15, 0.5);
          eyes.add(e);
        });
        head.add(eyes);
        const limb = (len, r, color, x, y) => {
          const pivot = new T.Group();
          pivot.position.set(x, y, 0);
          const m = mesh(new T.CapsuleGeometry(r, len, 6, 16), c(color), o.material);
          m.position.y = -len / 2 - r * 0.6;
          pivot.add(m);
          return pivot;
        };
        const legL = limb(0.22, 0.1, L.robot ? L.panel : L.pants, -0.13, 0.55);
        const legR = limb(0.22, 0.1, L.robot ? L.panel : L.pants, 0.13, 0.55);
        const armL = limb(0.26, 0.075, L.robot ? L.metal : L.shirt, -0.36, 1.08);
        const armR = limb(0.26, 0.075, L.robot ? L.metal : L.shirt, 0.36, 1.08);
        body.add(torso, head, legL, legR, armL, armR);
        g.userData.rig = { body, head, eyes, legL, legR, armL, armR };
        return g;
      }

      function animateChibi(rig, action, t) {
        const breathe = Math.sin(t * 2.2);
        let lL = 0, lR = 0, aL = 0.1, aR = -0.1, aLz = 0.12, aRz = -0.12, bodyY = breathe * 0.01, headZ = Math.sin(t * 0.9) * 0.04;
        if (action === 'walk' || action === 'run') {
          const run = action === 'run';
          const ph = t * (run ? 2.6 : 1.7) * Math.PI * 2;
          const amp = run ? 0.9 : 0.55;
          lL = Math.sin(ph) * amp; lR = -lL; aL = -lL * 0.8; aR = -lR * 0.8;
          bodyY = Math.abs(Math.cos(ph)) * (run ? 0.08 : 0.04);
        } else if (action === 'wave') {
          aRz = -2.6 + Math.sin(t * 9) * 0.35; aR = 0;
        } else if (action === 'cheer') {
          const b = Math.abs(Math.sin(t * 6));
          aLz = 2.7 - b * 0.3; aRz = -2.7 + b * 0.3; bodyY = b * 0.12;
        } else if (action === 'jump') {
          const c = (t % 1.1) / 1.1;
          const air = c > 0.2 && c < 0.85 ? Math.sin(((c - 0.2) / 0.65) * Math.PI) : 0;
          bodyY = air * 0.7; aLz = 2.4 * air + 0.12; aRz = -2.4 * air - 0.12; lL = lR = 0.4 * air;
        } else if (action === 'point') {
          aR = -1.5; aRz = -0.2;
        }
        rig.legL.rotation.x = lL; rig.legR.rotation.x = lR;
        rig.armL.rotation.x = aL; rig.armR.rotation.x = aR;
        rig.armL.rotation.z = aLz; rig.armR.rotation.z = aRz;
        rig.body.position.y = bodyY;
        rig.head.rotation.z = headZ;
        rig.eyes.scale.y = (t % 3.3) < 0.12 ? 0.12 : 1;
      }

      // ---- floor
      const floorOn = s.floor !== false;
      if (floorOn) {
        const r = s.floorRadius ?? 4.2;
        const floor = mesh(new T.CylinderGeometry(r, r, 0.2, 96), col(s.floor === true || !s.floor ? '@bg2' : s.floor, C.bg2), 'toon', { hull: 0.012 });
        floor.position.y = -0.1;
        scene.add(floor);
      }

      // ---- objects
      const objs = (s.objects || []).map((o, i) => {
        const make = SHAPES[o.shape] || SHAPES.box;
        const obj = make(o);
        const holder = new T.Group();
        holder.add(obj);
        scene.add(holder);
        const sc = Array.isArray(o.scale) ? o.scale : [o.scale ?? 1, o.scale ?? 1, o.scale ?? 1];
        let blob = null;
        if (floorOn && o.shadow !== false && (o.pos?.[1] ?? 0) < 3) {
          blob = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.01, 32), new T.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.16 }));
          blob.scale.set(sc[0] * 0.9, 1, sc[2] * 0.9);
          scene.add(blob);
        }
        let label = null;
        if (o.label) {
          label = ctx.mk('div', root, '', { position: 'absolute', zIndex: 3, padding: `${0.6 * ctx.U}px ${1.6 * ctx.U}px`, fontFamily: `'${st.fonts.display}'`, fontWeight: 800, fontSize: (ctx.P ? 3.8 : 3) * ctx.U + 'px', whiteSpace: 'nowrap', color: ctx.C.ink });
          ctx.applyCard(label, ctx.C.card, { radius: 999, noShadow: true });
          label.textContent = ctx.caseT(o.label);
        }
        return { o, obj, holder, sc, blob, label, at: o.at ?? 0.2 + i * 0.15 };
      });

      // `camera.iso: true` gives an orthographic isometric view (diorama look); `zoom` sets the visible height in world units.
      const iso = !!s.camera?.iso;
      const viewH = s.camera?.zoom ?? (ctx.P ? 11 : 7);
      const cam = iso
        ? new T.OrthographicCamera((-viewH * W) / H / 2, (viewH * W) / H / 2, viewH / 2, -viewH / 2, 0.1, 200)
        : new T.PerspectiveCamera(s.camera?.fov ?? 40, W / H, 0.1, 200);
      const tmp = new T.Vector3();

      ups.push((lt) => {
        const dur = s.duration;
        for (const it of objs) {
          const { o, holder, obj, sc } = it;
          const { p, e } = ctx.ep(lt, it.at, o.enterDur ?? 0.6);
          let [x, y, z] = o.pos || [0, 0, 0];
          if (o.moveTo || o.walkTo) {
            const mv = o.moveTo || o.walkTo;
            const k = ctx.clamp((lt - (mv.at ?? it.at + 0.6)) / (mv.dur ?? 1.5));
            const kk = o.walkTo ? k : ctx.Ease.inOutCubic(k);
            const [tx, ty, tz] = mv.pos || [x, y, z];
            if (o.walkTo && k > 0 && k < 1) holder.rotation.y = Math.atan2(tx - x, tz - z);
            else if (o.walkTo && k >= 1) holder.rotation.y = (o.rot?.[1] ?? 0) * DEG;
            x += (tx - x) * kk; y += (ty - y) * kk; z += (tz - z) * kk;
          }
          if (o.orbit) {
            const a = ((o.orbit.phase ?? 0) + lt * (o.orbit.speed ?? 40)) * DEG;
            const [cx, cy, cz] = o.orbit.center || [0, y, 0];
            x = cx + Math.cos(a) * o.orbit.radius; z = cz + Math.sin(a) * o.orbit.radius; y = cy;
          }
          let enterY = 0, enterS = 1, enterR = 0;
          const kind = o.enter || 'pop';
          if (kind === 'pop') enterS = Math.max(0, e);
          if (kind === 'drop') enterY = (1 - e) * 5;
          if (kind === 'rise') enterY = -(1 - e) * 2;
          if (kind === 'spin') { enterS = Math.max(0, e); enterR = (1 - e) * Math.PI * 2; }
          const vis = kind === 'none' || p > 0;
          const out = o.exitAt != null ? 1 - ctx.clamp((lt - o.exitAt) / 0.4) : 1;
          const fl = o.float ? Math.sin(lt * 2 + it.at * 3) * o.float : 0;
          holder.visible = vis && out > 0.001;
          holder.position.set(x, y + enterY + fl, z);
          holder.scale.set(sc[0] * enterS * out, sc[1] * enterS * out, sc[2] * enterS * out);
          const [rx, ry, rz] = (o.rot || [0, 0, 0]).map((d) => d * DEG);
          const [sx, sy, sz] = (o.spin || [0, 0, 0]).map((d) => d * DEG * lt);
          obj.rotation.set(rx + sx, ry + sy + enterR, rz + sz);
          if (obj.userData.rig) {
            const moving = (o.walkTo || o.moveTo) && lt > ((o.walkTo || o.moveTo).at ?? 0) && lt < ((o.walkTo || o.moveTo).at ?? 0) + ((o.walkTo || o.moveTo).dur ?? 1.5);
            animateChibi(obj.userData.rig, moving ? (o.moveAction || 'walk') : o.action || 'idle', lt);
          }
          const flame = obj.getObjectByName && obj.getObjectByName('flame');
          if (flame) flame.scale.set(1, 1 + Math.sin(lt * 30) * 0.25, 1);
          if (it.blob) {
            it.blob.visible = holder.visible;
            it.blob.position.set(x, 0.012, z);
            const lift = Math.max(0, y + enterY + fl);
            const f = Math.max(0.2, 1 - lift * 0.25) * enterS * out;
            it.blob.scale.set(sc[0] * 0.9 * f, 1, sc[2] * 0.9 * f);
          }
        }

        // camera: orbit + dolly + height, looking at a target
        const c = s.camera || {};
        const k = ctx.clamp(lt / dur);
        const kE = ctx.Ease.inOutCubic(k);
        const d0 = c.distance ?? (ctx.P ? 13.5 : 8);
        const d = d0 + ((c.dollyTo ?? d0) - d0) * kE;
        const ang = ((c.angle ?? (iso ? 45 : 0)) + (c.orbit ?? (iso ? 0 : 25)) * kE) * DEG;
        const hgt = iso ? d * 0.5774 : (c.height ?? 2.4) + ((c.heightTo ?? c.height ?? 2.4) - (c.height ?? 2.4)) * kE;
        const [txx, tyy, tzz] = c.target || [0, 0.7, 0];
        if (iso) {
          const z = 1 + ((c.zoomTo ?? viewH) / viewH - 1) * kE;
          cam.zoom = 1 / z;
          cam.updateProjectionMatrix();
        }
        const hd = iso ? d * 0.8165 : d;
        cam.position.set(txx + Math.sin(ang) * hd, tyy + hgt, tzz + Math.cos(ang) * hd);
        cam.lookAt(txx, tyy, tzz);
        cam.updateMatrixWorld();
        renderer.render(scene, cam);

        // labels follow their objects on screen
        for (const it of objs) {
          if (!it.label) continue;
          tmp.copy(it.holder.position);
          tmp.y += (it.o.labelOffset ?? 0.8) * it.sc[1];
          tmp.project(cam);
          const lp = ctx.ep(lt, it.at + 0.4, 0.4);
          Object.assign(it.label.style, {
            left: ((tmp.x + 1) / 2) * W + 'px', top: ((1 - tmp.y) / 2) * H + 'px',
            transform: `translate(-50%,-100%) scale(${Math.max(0, lp.e)})`, opacity: it.holder.visible ? 1 : 0,
          });
        }
      });

      const title = ctx.sceneTitle(root, s.title, 0.05, { highlight: s.highlight });
      if (title) ups.push(title);
      if (s.note) {
        const card = ctx.mk('div', root, '', { padding: `${1.8 * ctx.U}px ${3 * ctx.U}px`, maxWidth: 0.84 * W + 'px', zIndex: 3 });
        ctx.applyCard(card);
        const tb = ctx.textBlock(card, s.note, { size: ctx.P ? 4.6 : 3.8, weight: 700, font: st.fonts.body, highlight: s.highlight, skew: false });
        ctx.place(card, 0.5, s.noteY ?? (ctx.P ? 0.66 : 0.8));
        const at = s.noteAt ?? Math.min(2, s.duration * 0.45);
        ups.push((lt) => { const { p, e } = ctx.ep(lt, at); const en = ctx.enterTf('rise', e, p); ctx.setTf(card, en.tf); card.style.opacity = en.o; ctx.animWords(tb.words, lt, at + 0.1, 'fade', 0.03); });
      }
      return ups;
    },
  });

  MA.SHAPES_3D = ['box', 'sphere', 'cylinder', 'cone', 'torus', 'capsule', 'gem', 'ico', 'knot', 'coin', 'planet', 'earth', 'moon', 'sun', 'cloud', 'tree', 'house', 'rocket', 'character'];
})();
