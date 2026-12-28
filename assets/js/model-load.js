/* model-load.js: the loading ring of every <model-viewer> on the site (block 18 of model-stage.js until 2026-12-16,
   now its own file so that projects.html, which does not load the engine, has the same ring without a copy).
   model-stage.js adds this file to the work pages; projects.html links it with defer. Its CSS is in slant.css
   (the comment «the load of a model (block 18»). A viewer added later (projects.html clones its viewers from a <template>
   when a card is opened) is fitted when it enters the page. */
/* ---- 18. LOADING (2026-12-15, Federico: «rotellina caricamento pulita gradevole minimale al centro con percentuale»;
   «graduale e non che parte già dal 70 percento»; then, on the first ring: «deve essere molto più fluido e gradevole
   il caricamento. Ora fa schifo, è scattoso»; «scritta più centrata orizzontalmente»; «sfondo trasparente»).
   In every <model-viewer>, its slot "progress-bar" (so model-viewer's own bar is never drawn) holds, in the middle of
   the stage, a thin ring (--load-d, stroke --load-w with round ends: a track in the controls' fill, an arc in the
   accent filling clockwise from twelve o'clock) and, --load-gap under it, the per cent in tabular figures, on nothing.
   It shows only when the model is not drawn LOAD_SHOW ms after the stage came into view; it comes and goes by its
   opacity alone, in LOAD_FADE ms.
   ONE MOTION. What the ring shows is not model-viewer's progress (it comes in bursts, then stands still while the
   shaders compile) but one curve of the time, planned when the ring shows over the time expected until the first frame
   of the model, times PRUD: a gentle start, a straight run to V_LIN, then slower towards V_CAP but never slower than
   floorAt() (no plateau at 90); at the time expected it stands at V_AT1. It is played by the compositor (Web Animations of transform
   alone: two half rings turned in two half clips and a turned round end for the arc; strips of digits stepped for the
   figures), so it goes on while the main thread is busy. The script never moves what is on the screen: it changes the
   speed of the curve from a moment LEAD ms ahead (within INC_MAX points a frame, and DINC points a frame of change at
   a time), and the curve with its new speed is played by a second, hidden copy of the arc and the figures (a layer),
   identical until that moment; once that copy runs on the compositor the two layers swap, in one frame. A running
   animation that shows is never changed (changing one, measured 2026-12-15, can paint one frame of an older value).
   When the first frame of the model is drawn the same way closes it to 100 from where it stands, at the speed it had,
   in 250 ms + 3 a point (at most 420), landing with no speed; it holds LOAD_HOLD ms and fades.
   Expected: what this model took last time (localStorage, LOAD_KEY + its address), else its size (a HEAD request) at
   the speed the browser reports plus the after; while it comes, the bytes left at the speed seen; once it came, the
   after less the time since. The after (decoding, the shaders, the first frame) is what it took last time, else
   LOAD_POST_A + LOAD_POST_KB a KB, times how much slower than this site's own computer a fixed little loop runs.
   RING OR SCENE, NEVER BOTH (2026-12-16, Federico: «non ci deve essere scena 3D con anello di caricamento»; «direttamente
   la scena con breve dissolvenza in entrata, super gradevole, minimale»). A viewer with a poster (.mv-poster-img, the
   opening frame written by add_preload.py, which fades it in) never shows the ring. A viewer without one keeps a
   cover (.mv-wait, the colour of the stage under it) over the scene until the model is drawn and the ring has gone
   entirely; then the cover fades in SCENE_FADE ms, ease-out: the scene comes in. With prefers-reduced-motion it goes at
   once. Until the model is ready the cursor on the scene is "progress" (the cover, or a clear one over a poster). */
/* ---- FRAMING FROM THE FILE (motore 8, 2026-12-16, Federico: «il caricamento deve essere velocissimo per i modelli 3D,
   se non istantaneo»). At load model-viewer 4.0 reads every vertex of the model three times in JavaScript to frame it
   (ModelScene.updateBoundingBox: the box; updateFraming: the radius about the camera target and the idealAspect): 650 ms
   on the mould before its first frame. The last step of the build of a GLB (drafts/research/tools/glb_frame.py, from
   glb_fast.py) writes in its asset.extras.mvFrame the box model-viewer computes and the convex hull of the vertices it
   frames: the radius and the idealAspect take their largest value over all the vertices at a vertex of that hull, for
   any target, so the same formulas run here over a few thousand points, to the same last bit. The file is used only when it describes the
   model loaded (as many objects with a geometry and vertices, every object visible, the root untransformed, as many
   baked shadows marked and kept as the build found); otherwise, and for a GLB without it, model-viewer computes as
   always. Patched once on the prototype of ModelScene, found through the first viewer. */
(function () {
  'use strict';
  if (window.__mvFramePatch) return;
  function sceneOf(v) {
    for (var o = v; o; o = Object.getPrototypeOf(o)) {
      var s = Object.getOwnPropertySymbols(o);
      for (var i = 0; i < s.length; i++) if (s[i].description === 'scene') return v[s[i]];
    }
    return null;
  }
  function data(sc) {
    var F = null;
    try {
      var g = sc.currentGLTF, a = g && g.parser && g.parser.json && g.parser.json.asset;
      F = a && a.extras && a.extras.mvFrame;
    } catch (e) { F = null; }
    if (!F || F.v !== 1 || !F.box || F.box.length !== 6 || typeof F.hull64 !== 'string') return null;
    if (!F.__pts) {
      try {
        var b = window.atob(F.hull64), u = new Uint8Array(b.length);
        for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
        if (u.length % 24) return null;
        F.__pts = new Float64Array(u.buffer);
      } catch (e) { return null; }
    }
    return F;
  }
  /* the model as the file describes it: counts, nothing hidden, the root where the file has it */
  function fits(t, F) {
    var n = 0, m = 0, ok = true, E = t.matrix && t.matrix.elements;
    for (var i = 0; ok && E && i < 16; i++) if (E[i] !== (i % 5 ? 0 : 1)) ok = false;
    if (!ok || !E) return false;
    t.traverse(function (o) {
      if (!o.visible) ok = false;
      var g = o.geometry, p = g && g.attributes && g.attributes.position;
      if (p) { n += p.count; m++; }
    });
    return ok && n === F.n && m === F.m;
  }
  function patch(P) {
    if (!P || P.__frameFromFile || typeof P.updateBoundingBox !== 'function' || typeof P.updateFraming !== 'function') return;
    P.__frameFromFile = true;
    var box0 = P.updateBoundingBox, frame0 = P.updateFraming;
    P.updateBoundingBox = function () {
      var t = this.model, F = t ? data(this) : null;
      this.__frameF = null;
      if (!F || !this.bakedShadows || !this.boundingBox || !fits(t, F)) return box0.apply(this, arguments);
      this.target.remove(t);
      /* what the reading of every vertex did on the way: the world matrices of the visible objects */
      t.updateMatrixWorld(true);
      this.findBakedShadows(t);
      if (this.bakedShadows.size !== F.marked) { this.target.add(t); return box0.apply(this, arguments); }
      this.setBakedShadowVisibility(false);
      var B = this.boundingBox, V = B.min.constructor;
      this.boundingBox = new B.constructor(new V(F.box[0], F.box[1], F.box[2]), new V(F.box[3], F.box[4], F.box[5]));
      this.checkBakedShadows();
      this.setBakedShadowVisibility();
      if (this.bakedShadows.size !== F.kept) { this.target.add(t); return box0.apply(this, arguments); }
      this.boundingBox.getSize(this.size);
      this.target.add(t);
      this.__frameF = F;
    };
    P.updateFraming = async function () {
      var t = this.model, F = this.__frameF;
      if (t == null || !F || data(this) !== F) return frame0.apply(this, arguments);
      this.target.remove(t);
      this.setBakedShadowVisibility(false);
      var e = this.boundingSphere.center;
      this.element.requestUpdate('cameraTarget');
      await this.element.updateComplete;
      e.copy(this.getTarget());
      var H = F.__pts, r2 = 0, i, x, y, z, d;
      for (i = 0; i < H.length; i += 3) {
        x = e.x - H[i]; y = e.y - H[i + 1]; z = e.z - H[i + 2];
        d = x * x + y * y + z * z;
        if (d > r2) r2 = d;
      }
      this.boundingSphere.radius = Math.sqrt(r2);
      var D = this.idealCameraDistance(), a = 0;
      for (i = 0; i < H.length; i += 3) {
        x = H[i] - e.x; y = H[i + 1] - e.y; z = H[i + 2] - e.z;
        a = Math.max(a, Math.sqrt(x * x + z * z) / (D - Math.abs(y)));
      }
      this.idealAspect = a / Math.tan(this.framedFoVDeg / 2 * Math.PI / 180);
      this.setBakedShadowVisibility();
      this.target.add(t);
    };
  }
  window.__mvFramePatch = function (v) {
    var sc = v && sceneOf(v);
    if (sc) patch(Object.getPrototypeOf(sc));
  };
  if (window.customElements && window.customElements.whenDefined) {
    window.customElements.whenDefined('model-viewer').then(function () {
      var v = document.querySelector('model-viewer');
      if (v) window.__mvFramePatch(v);
    });
  }
})();

(function () {
  'use strict';
  if (window.__mvLoadRing) return;   /* once, whoever adds it */
  window.__mvLoadRing = true;
  var LOAD_SHOW = 250, LOAD_FADE = 120, LOAD_HOLD = 200, SCENE_FADE = 200;
  var CALM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* pins stay away while the cover is up (they belong to the scene) */
  if (document.head) {
    var sty = document.createElement('style');
    sty.textContent = 'model-viewer[data-mv-wait]>[slot^="hotspot"]{visibility:hidden!important}';
    document.head.appendChild(sty);
  }
  function poster(v) { return v.querySelector('.mv-poster-img'); }
  /* the first painted colour behind the viewer: what an empty stage shows */
  function under(v) {
    for (var e = v; e && e.nodeType === 1; e = e.parentElement) {
      var b = getComputedStyle(e).backgroundColor;
      if (b && b !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(b)) return b;
    }
    return getComputedStyle(document.body).backgroundColor || '#000';
  }
  var V_LIN = 70, V_CAP = 97, V_AT1 = 85, V_TOP = 99.4;   /* 99.4: the figures (rounded) reach 100 only in the close */
  /* the least speed on the screen, points a ms: no plateau at 90 (main, 2026-12-16: never less than 1.5 points in a
     second under 95, 0.5 above); a little over, for the frames the compositor drops */
  function floorAt(v) { return (v < 95 ? 2.0 : 0.6) / 1000; }
  var PRUD = 1.3;                    /* the time still expected, times this: better close early from 65 than wait at 92 */
  var CLOSE_A = 250, CLOSE_B = 3, CLOSE_MAX = 420, CLOSE_DSTEP = 0.45;   /* ms, ms a point, ms; points a frame a frame */
  var RAMP = 160;                    /* ms of the curve to come up to speed from rest */
  var FRAME = 1000 / 60;
  var INC_MAX = 1.3, DINC = 0.12;    /* points a frame, and its change at a time: under 1.7 and 0.3 */
  var RATE_EVERY = 100, RATE_MIN = 0.15;
  var LEAD = 250, LEAD_CLOSE = 80;   /* ms ahead a new speed, or the close, starts: the hidden layer is ready by then */
  var LATE = 0;                      /* the swap is painted (two frames after it is made) before that start, or not made */
  var E_MIN = 1300, E_MAX = 120000;   /* 1300: the straight run of the curve stays under INC_MAX a frame */
  var LOAD_P0 = 0.75, LOAD_P1 = 0.94, LOAD_MBPS = 10, LOAD_POST_A = 1000, LOAD_POST_KB = 0.25;   /* fitted on the eight scenes, 2026-12-16 */
  var LOAD_CPU_REF = 0.7;            /* ms: the little loop on this site's own computer */
  var LOAD_CPU_EXP = 0.7;            /* a CPU 6 times slower made the scenes 2.6 to 4.9 times slower (the GPU and the decoders are not slowed): 6^0.7 = 3.5 */
  var LOAD_TAIL = 0.3, LOAD_KEY = 'mv-load:', WAIT_STEADY = 1500, STEADY = 12;
  var cpu = 0;
  function speed() {
    if (cpu) return cpu;
    var best = 1e9, x = 0;
    for (var k = 0; k < 4; k++) {   /* the best of four: the first runs before the code is compiled */
      var t = performance.now();
      for (var i = 0; i < 40000; i++) x += Math.sqrt(i + x % 7);
      best = Math.min(best, performance.now() - t);
    }
    cpu = Math.max(1, Math.min(8, best / LOAD_CPU_REF)) + (x < 0 ? 1 : 0);
    speed.raw = best;
    return cpu;
  }
  var CAN = typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function';
  function mem(src) { try { return JSON.parse(localStorage.getItem(LOAD_KEY + src) || 'null'); } catch (e) { return null; } }
  function keep(src, o) { try { localStorage.setItem(LOAD_KEY + src, JSON.stringify(o)); } catch (e) { /* private mode */ } }
  function el(tag, cls, parent, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function smooth(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  /* the document's clock (the animations' startTime) runs on performance.now(); the timeline's own time is the last
     frame of the main thread, behind the compositor when the main thread is busy */
  function now() { return performance.now(); }

  /* the curve, sampled where it crosses every quarter of a point: [ms of the curve, points] */
  function curve(E) {
    var A = (V_LIN + (V_CAP - V_LIN) * Math.log((V_CAP - V_LIN) / (V_CAP - V_AT1))) / E;   /* points a ms */
    var T = [0], V = [0], t = 0, v = 0, next = 0.25, dt = 1;
    while (v < V_TOP && t < 4 * E_MAX) {
      var g = v < V_LIN ? 1 : Math.max(0, (V_CAP - v) / (V_CAP - V_LIN));
      var s = Math.max(floorAt(v), A * g) * (0.04 + 0.96 * smooth((t + dt / 2) / RAMP));
      var v2 = Math.min(V_TOP, v + s * dt);
      while (next <= v2 + 1e-9 && next <= V_TOP) {
        T.push(t + dt * (next - v) / Math.max(1e-12, v2 - v)); V.push(next); next += 0.25;
      }
      v = v2; t += dt;
    }
    return { T: T, V: V, E: E };
  }
  /* a sampled function: value at x, x at a value (both rising), slope */
  function at(X, Y, x) {
    if (x <= X[0]) return Y[0];
    if (x >= X[X.length - 1]) return Y[Y.length - 1];
    var lo = 0, hi = X.length - 1;
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (X[m] <= x) lo = m; else hi = m; }
    return Y[lo] + (Y[hi] - Y[lo]) * (x - X[lo]) / Math.max(1e-9, X[hi] - X[lo]);
  }
  function slope(X, Y, x) { var h = 8; return (at(X, Y, x + h) - at(X, Y, x - h)) / (2 * h); }

  /* the strips: hundreds blank, 1; tens blank, 1-9, then 0 (for 100); units 0-9 (a blank is a no-break space: a plain
     one would collapse to a line of no height and shift its strip by one figure) */
  var COLS = [
    { strip: ['\u00a0', '1'], at: function (pc) { return pc >= 100 ? 1 : 0; } },
    { strip: ['\u00a0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], at: function (pc) { return pc >= 100 ? 10 : Math.floor(pc / 10); } },
    { strip: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'], at: function (pc) { return pc % 10; } }
  ];
  /* how many blank columns lead: the group slides by half of them, so the figures shown stay centred */
  function blanks(pc) { return pc >= 100 ? 0 : pc >= 10 ? 1 : 2; }

  function setup(viewer) {
    if (window.__mvFramePatch && window.customElements && window.customElements.get('model-viewer')) window.__mvFramePatch(viewer);
    if (viewer.__mvLoad) return;
    var box = el('div', 'mv-load');
    box.setAttribute('slot', 'progress-bar');
    box.setAttribute('aria-hidden', 'true');
    box.hidden = true;
    var ring = el('div', 'mv-load-r', box);
    el('div', 'mv-load-track', ring);
    el('i', 'mv-load-end', ring);
    var txt = el('div', 'mv-load-t', box);
    /* a layer: right clip, a rotor holding the LEFT half ring (out of sight at 0 deg, the right half full at 180); left
       clip, a rotor holding the RIGHT half ring, the same from six o'clock; the rotor of the moving round end; and the
       figures (strips in columns, then the per cent), all in the same place in both layers */
    function layer() {
      var L = { arc: el('div', 'mv-load-l', ring) };
      L.rotR = el('div', 'mv-load-rot', el('div', 'mv-load-h mv-load-hr', L.arc));
      el('div', 'mv-load-arc', el('div', 'mv-load-half mv-load-hl', L.rotR));
      L.rotL = el('div', 'mv-load-rot', el('div', 'mv-load-h mv-load-hl', L.arc));
      el('div', 'mv-load-arc', el('div', 'mv-load-half mv-load-hr', L.rotL));
      L.rotE = el('div', 'mv-load-rot mv-load-rote', L.arc);
      el('i', 'mv-load-end', L.rotE);
      L.grp = el('span', 'mv-load-n', txt);
      L.strips = COLS.map(function (c) {
        var s = el('span', 'mv-load-s', el('span', 'mv-load-c', L.grp));
        c.strip.forEach(function (d) { el('span', '', s, d); });
        return s;
      });
      el('span', 'mv-load-pc', L.grp, '%');
      L.anims = [];
      return L;
    }
    var LY = [layer(), layer()], on = 0;
    function vis(i) { LY[i].arc.style.opacity = LY[i].grp.style.opacity = '1'; LY[1 - i].arc.style.opacity = LY[1 - i].grp.style.opacity = '0'; on = i; }
    vis(0);
    viewer.appendChild(box);
    /* the cover (no poster) or a clear sheet (poster): under the ring in the slot, over the scene */
    var cover = null, coverFade = null;
    function wait() {
      if (cover) return;
      cover = document.createElement('div');
      cover.className = 'mv-wait';
      cover.setAttribute('slot', 'progress-bar');
      cover.setAttribute('aria-hidden', 'true');
      var plain = !poster(viewer);
      cover.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;' +
        (plain ? 'background:' + under(viewer) + ';' : '');
      viewer.insertBefore(cover, box);
      if (plain) viewer.setAttribute('data-mv-wait', '');
    }
    function unwait() {
      if (!cover) return;
      var c0 = cover;
      cover = null;
      viewer.removeAttribute('data-mv-wait');
      if (CALM || !c0.style.background || !CAN) { c0.remove(); return; }
      c0.style.pointerEvents = 'none';
      coverFade = c0.animate([{ opacity: 1 }, { opacity: 0 }], { duration: SCENE_FADE, easing: 'ease-out', fill: 'forwards' });
      coverFade.onfinish = function () { c0.remove(); coverFade = null; };
    }
    /* the words of the poster slot are for a page without this script */
    Array.prototype.forEach.call(viewer.querySelectorAll('.mv-poster'), function (x) { x.style.visibility = 'hidden'; });

    var st = viewer.__mvLoad = { done: false, box: box, log: /[?&]loadlog\b/.test(location.search) ? [] : null };
    var src = '', t0 = 0, tDl = 0, tDlEnd = 0, p = 0, pA = 0, kb = 0, seen = false, timer = 0, tick = 0;
    var leadS = LEAD, c = null, seg = null, plan = null, dw = 0, lh = 0, ink = [], closing = false, fade = null, swap = 0, gen = 0, hold = 0;
    function reset() {
      src = viewer.getAttribute('src') || '';
      t0 = performance.now(); tDl = tDlEnd = 0; p = 0; pA = 0; kb = 0; closing = false;
      if (!mem(src)) size();
      st.done = false;
      st.poster = !!poster(viewer);
      if ((src || viewer.hasAttribute('data-later')) && !viewer.loaded) wait();
    }
    reset();
    function size() {
      if (!src || !window.fetch) return;
      var a = src;
      fetch(src, { method: 'HEAD' }).then(function (r) {
        var n = +r.headers.get('content-length');
        if (a === src && n > 0) kb = n / 1024;
      }).catch(function () { /* the guess stays */ });
    }
    function postGuess() {
      var last = mem(src);
      if (last && last.post > 0) return last.post;
      return (LOAD_POST_A + LOAD_POST_KB * (kb || 4000)) * Math.pow(speed(), LOAD_CPU_EXP);
    }
    /* ms still expected until the first frame of the model */
    function still(t) {
      var post = postGuess(), last = mem(src), x;
      if (tDlEnd) { x = t - tDlEnd; return Math.max(post - x, LOAD_TAIL * Math.max(x, post)); }
      var f = tDl ? (p - pA) / Math.max(1e-6, LOAD_P1 - pA) : 0;
      if (tDl && f > 0.02) return (t - tDl) * (1 - f) / f + post;
      var mbps = navigator.connection && navigator.connection.downlink > 0 ? navigator.connection.downlink : LOAD_MBPS;
      var whole = last && last.whole > 0 ? last.whole : (kb || 4000) * 8 / 1024 / mbps * 1000 + post;
      x = t - t0;
      return Math.max(whole - x, LOAD_TAIL * Math.max(whole, x));
    }
    function measure() {
      /* the ring on whole device pixels (the stage may sit at half a pixel): a thin circle drawn between two pixels is
         blurred, and its axis would be half a pixel off the figures'. By layout, not by a transform: the arc's parts
         are layers of their own, and a layer moved by a fraction of a pixel is resampled, which blurs it */
      box.style.left = box.style.top = '';
      var r0 = ring.getBoundingClientRect(), k = window.devicePixelRatio || 1;
      var sx = (Math.round(r0.left * k) - r0.left * k) / k, sy = (Math.round(r0.top * k) - r0.top * k) / k;
      if (sx) box.style.left = sx + 'px';
      if (sy) box.style.top = sy + 'px';
      var w = 0, s = LY[0].strips[2];
      Array.prototype.forEach.call(s.childNodes, function (d) { w = Math.max(w, d.getBoundingClientRect().width); });
      /* whole pixels, an even width: every step of a strip and the half width the group slides by stay on the pixel
         grid, so the figures are never drawn between two pixels (blurred) */
      dw = Math.max(2, 2 * Math.round(w / 2));
      box.style.setProperty('--load-dw', dw + 'px');
      lh = Math.round(s.firstChild.getBoundingClientRect().height);
      box.style.setProperty('--load-lh', lh + 'px');
      /* the per cent in a box of an even width: the group of figures is then exactly as wide as the ring or a whole
         even number of pixels off it, so the two boxes sit on the same pixel grid and are snapped alike */
      var pr = LY[0].grp.lastChild;
      pr.style.width = '';
      var pwr = pr.getBoundingClientRect().width, gpw = 2 * Math.ceil(pwr / 2);
      LY.forEach(function (L) { L.grp.lastChild.style.width = gpw + 'px'; });
      /* «scritta più centrata»: centred by the ink, not by the boxes. The figures sit in cells and the per cent after
         them; a 1 has more room on its left than a 4, the % its own side bearings, and the glyphs land on the pixel
         grid, so the ink of "100%" or "25%" can sit a pixel off the axis. Each value is drawn once, off screen, with
         the same font, size and sub-pixel start, and its ink is read back: the shift that puts the middle of the ink
         on the ring's axis, in whole device pixels, goes into the slide of the group */
      ink = [];
      var dpr = window.devicePixelRatio || 1, cs = getComputedStyle(txt), g = LY[0].grp;
      var gw = g.getBoundingClientRect().width, tr = txt.getBoundingClientRect(), rr = ring.getBoundingClientRect();
      var gl = tr.left + (tr.width - gw) / 2, axis = rr.left + rr.width / 2;
      var B = Math.floor(gl * dpr) - 4, cw = Math.ceil((gw + 8) * dpr) + 8, chh = Math.ceil(lh * dpr) + 8;
      var cv = document.createElement('canvas'); cv.width = cw; cv.height = chh;
      var c = cv.getContext('2d', { willReadFrequently: true });
      try {
        c.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + parseFloat(cs.fontSize) * dpr + 'px ' + cs.fontFamily;
        c.textBaseline = 'middle'; c.fillStyle = '#fff';
        for (var pc = 0; pc <= 100; pc++) {
          var str = String(pc), n = str.length, sh = (3 - n) * dw / 2, x0 = gl - sh;
          c.clearRect(0, 0, cw, chh);
          for (var j = 0; j < n; j++) {
            var ch = str.charAt(j), adv = c.measureText(ch).width / dpr;
            c.fillText(ch, (x0 + (3 - n + j) * dw + (dw - adv) / 2) * dpr - B, chh / 2);
          }
          c.fillText('%', (x0 + 3 * dw) * dpr - B, chh / 2);
          var px = c.getImageData(0, 0, cw, chh).data, col = new Float32Array(cw), top = 0;
          for (var y = 0; y < chh; y++) for (var x = 0; x < cw; x++) col[x] = Math.max(col[x], px[(y * cw + x) * 4 + 3]);
          for (x = 0; x < cw; x++) top = Math.max(top, col[x]);
          var i0 = -1, i1 = -1;
          for (x = 0; x < cw; x++) if (col[x] > top / 2) { if (i0 < 0) i0 = x; i1 = x; }
          /* the edges where the ink crosses half its strength, to a fraction of a pixel */
          var le = i0 > 0 ? i0 - (col[i0] - top / 2) / Math.max(1, col[i0] - col[i0 - 1]) : i0;
          var ri = i1 + 1 < cw ? i1 + 1 + (col[i1] - top / 2) / Math.max(1, col[i1] - col[i1 + 1]) : i1 + 1;
          var off = (B + (le + ri) / 2) / dpr - axis;
          ink.push(i0 >= 0 && isFinite(off) && Math.abs(off) < dw ? Math.round(off * dpr) / dpr : 0);
        }
      } catch (e) { ink = []; }
      if (st.log) st.ink = ink;
    }
    function rot(deg) { return 'rotate(' + deg.toFixed(3) + 'deg)'; }
    /* the plan P (X: times on the document's clock, rising; Y: points) played by layer L */
    function play(L, P) {
      L.anims.forEach(function (a) { a.cancel(); });
      L.anims = [];
      var X = P.X, Y = P.Y, x0 = X[0], D = Math.max(1, X[X.length - 1] - x0);
      function go(node, frames) {
        var a = node.animate(frames, { duration: D, fill: 'both', easing: 'linear' });
        a.startTime = x0;
        L.anims.push(a);
      }
      var fR = [], fL = [], fE = [], last = -1;
      X.forEach(function (x, i) {
        var off = Math.min(1, (x - x0) / D);
        if (off <= last) return;
        last = off;
        var v = Y[i];
        fR.push({ offset: off, transform: rot(Math.min(v, 50) * 3.6) });
        fL.push({ offset: off, transform: rot(Math.max(0, v - 50) * 3.6) });
        fE.push({ offset: off, transform: rot(v * 3.6) });
      });
      if (fR.length === 1) { fR.push({ offset: 1, transform: fR[0].transform }); fL.push({ offset: 1, transform: fL[0].transform }); fE.push({ offset: 1, transform: fE[0].transform }); }
      go(L.rotR, fR); go(L.rotL, fL); go(L.rotE, fE);
      var k0 = Math.round(Y[0]), k1 = Math.round(Y[Y.length - 1]);
      /* the figures: the arc's value rounded, a step at the instant the plan crosses each half point where that strip
         changes (so arc and figures never differ by more than half a point) */
      function steps(value) {
        var was = value(k0), fr = [{ offset: 0, transform: was, easing: 'step-end' }];
        for (var k = k0 + 1; k <= k1; k++) {
          var y = value(k);
          if (y === was) continue;
          var off = Math.min(1, Math.max(0, (at(Y, X, k - 0.5) - x0) / D));
          if (off <= fr[fr.length - 1].offset) fr[fr.length - 1].transform = y;
          else fr.push({ offset: off, transform: y, easing: 'step-end' });
          was = y;
        }
        if (fr[fr.length - 1].offset < 1 || fr.length === 1) fr.push({ offset: 1, transform: was });
        return fr;
      }
      COLS.forEach(function (col, i) {
        go(L.strips[i], steps(function (pc) { return 'translateY(' + (-col.at(pc) * lh) + 'px)'; }));
      });
      go(L.grp, steps(function (pc) { return 'translateX(' + (-blanks(pc) * dw / 2 - (ink[pc] || 0)) + 'px)'; }));
    }
    /* the plan from the curve c on its clock seg (from the document's time X0 the curve's time is TAU0 + R (x - X0)),
       with what the plan before showed until X0 */
    function fromCurve(X0, TAU0, R) {
      var X = [], Y = [];
      if (plan) for (var i = 0; i < plan.X.length && plan.X[i] < X0; i++) if (plan.X[i] >= X0 - 2000) { X.push(plan.X[i]); Y.push(plan.Y[i]); }
      var xp = X0, vp = at(c.T, c.V, TAU0), tp = TAU0;
      X.push(xp); Y.push(vp);
      /* at the speed R of the curve, but never under the floor on the screen, whatever R */
      for (var j = 0; j < c.T.length; j++) if (c.T[j] > TAU0) {
        xp += Math.min((c.T[j] - tp) / R, (c.V[j] - vp) / floorAt(vp));
        X.push(xp); Y.push(c.V[j]); tp = c.T[j]; vp = c.V[j];
      }
      return { X: X, Y: Y };
    }
    /* the new plan on the hidden layer; once it runs on the compositor, the swap (one frame); then the old layer stops */
    function swapTo(P, then, late) {
      var g = ++gen, L = LY[1 - on];
      play(L, P);
      swap = 1;
      var ready = L.anims.map(function (a) { return a.ready; });
      Promise.all(ready).then(function () {
        requestAnimationFrame(function () { requestAnimationFrame(function () {
          if (g !== gen) return;
          /* too late (the main thread was held): past X0 the two layers part, so no swap; the plan that shows goes on */
          if (now() + 2 * FRAME > P.X0 + LATE) {
            L.anims.forEach(function (a) { a.cancel(); });
            L.anims = [];
            swap = 0;
            if (st.log) st.log.push(['late', Math.round(performance.now() - t0), Math.round(now() - P.X0)]);
            if (late) late();
            return;
          }
          var old = LY[on];
          vis(1 - on);
          plan = P;
          if (st.log) st.log.push(['swap', Math.round(performance.now() - t0), Math.round(now() - P.X0)]);
          requestAnimationFrame(function () { requestAnimationFrame(function () {
            if (g !== gen) return;
            old.anims.forEach(function (a) { a.cancel(); });
            old.anims = [];
            swap = 0;
            if (then) then();
          }); });
        }); });
      });
    }
    function steer() {
      if (box.hidden || closing || swap || !seg) return;
      /* where the curve stands is read from what shows (the floor can put the plan ahead of the curve's clock) */
      var t = now(), tau = at(c.V, c.T, at(plan.X, plan.Y, t));
      var s = slope(c.T, c.V, tau);
      var want = tau < c.E ? (c.E - tau) / Math.max(1, PRUD * still(performance.now())) : 1;
      if (s > 0) {
        want = Math.min(want, INC_MAX / (s * FRAME));
        var dmax = DINC / (s * FRAME);
        want = seg.r + Math.max(-dmax, Math.min(dmax, (want - seg.r) * 0.5));
        want = Math.max(want, floorAt(at(c.T, c.V, tau)) / s);
      }
      want = Math.max(RATE_MIN, want);
      if (Math.abs(want - seg.r) < 0.02 * seg.r) return;
      var X0 = t + leadS, TAU0 = at(c.V, c.T, at(plan.X, plan.Y, X0));
      var P = fromCurve(X0, TAU0, want), was = seg;
      P.X0 = X0;
      seg = { x: X0, tau: TAU0, r: want };
      if (st.log) st.log.push([Math.round(performance.now() - t0), Math.round(TAU0), +want.toFixed(3)]);
      /* too late: the main thread is slower than LEAD; the next one starts further ahead */
      swapTo(P, function () { leadS = Math.max(LEAD, leadS * 0.8); }, function () { seg = was; leadS = Math.min(2000, leadS * 2); });
    }
    function opacity(from, to, done) {
      if (fade) fade.cancel();
      fade = box.animate([{ opacity: from }, { opacity: to }], { duration: LOAD_FADE, fill: 'forwards', easing: 'linear' });
      if (done) fade.onfinish = done;
    }
    function show() {
      timer = 0;
      /* a viewer that has had a poster in this load never shows the ring, also after the poster has gone (it goes
         when the model shows, before the load is over), unless the poster could not load */
      if (poster(viewer)) st.poster = true;
      if (st.poster && !viewer.hasAttribute('data-poster-failed')) return;
      if (st.done || !box.hidden || !CAN) return;
      box.hidden = false;
      st.shown = performance.now() - t0;
      measure();
      var E = Math.max(E_MIN, Math.min(E_MAX, PRUD * still(performance.now())));
      if (st.log) st.cpu = [speed(), speed.raw, Math.round(E)];
      c = curve(E);
      var x = now();
      seg = { x: x, tau: 0, r: 1 }; leadS = LEAD;
      plan = fromCurve(x, 0, 1);
      play(LY[on], plan);
      opacity(0, 1);
      if (!tick) tick = window.setInterval(steer, RATE_EVERY);
    }
    function hide() {
      if (tick) { window.clearInterval(tick); tick = 0; }
      if (hold) { window.clearTimeout(hold); hold = 0; }
      gen++; swap = 0;
      LY.forEach(function (L) { L.anims.forEach(function (a) { a.cancel(); }); L.anims = []; });
      plan = null; seg = null; c = null;
      if (fade) { fade.cancel(); fade = null; }
      box.hidden = true;
    }
    function arm() { if (!timer && !st.done && box.hidden && seen) timer = window.setTimeout(show, LOAD_SHOW); }
    /* from v0 at s0 points a ms, at the document's time x0, to 100, landing with no speed, in T = 250 ms + 3 ms a point
       (at most 420): the speed goes straight up from s0 to a peak and straight down to 0, one acceleration for both (the
       least one that covers the points left), so the step of a frame changes by the same little amount every frame */
    function closer(x0, v0, s0) {
      var d = Math.max(0, 100 - v0), T = Math.min(CLOSE_MAX, CLOSE_A + CLOSE_B * d);
      T = Math.max(T, FRAME * Math.sqrt(4 * d / CLOSE_DSTEP));   /* only from under ~10 %: the change of step stays small */
      s0 = Math.max(0, s0);
      var a, tp, vp;
      if (s0 * T / 2 >= d) {   /* already fast: slowing down alone covers it, in less time */
        T = Math.max(FRAME, 2 * d / Math.max(1e-9, s0)); a = s0 / T; tp = 0; vp = s0;
      } else {
        var lo = s0 / T, hi = 1;
        for (var it = 0; it < 60; it++) {
          a = (lo + hi) / 2; tp = (a * T - s0) / (2 * a); vp = (a * T + s0) / 2;
          if ((s0 + vp) / 2 * tp + vp * (T - tp) / 2 > d) hi = a; else lo = a;
        }
        a = (lo + hi) / 2; tp = (a * T - s0) / (2 * a); vp = (a * T + s0) / 2;
      }
      var ptp = v0 + s0 * tp + a * tp * tp / 2;
      function pos(t) {
        if (t <= tp) return v0 + s0 * t + a * t * t / 2;
        var u = t - tp; return Math.min(100, ptp + vp * u - a * u * u / 2);
      }
      var X = [], Y = [];
      if (plan) for (var i = 0; i < plan.X.length && plan.X[i] < x0; i++) if (plan.X[i] >= x0 - 2000) { X.push(plan.X[i]); Y.push(plan.Y[i]); }
      for (var k = 0; k <= 120; k++) {
        X.push(x0 + k / 120 * T);
        Y.push(k === 120 ? 100 : pos(k / 120 * T));
      }
      return { X: X, Y: Y, X0: x0, end: x0 + T };
    }
    function end(ok) {
      if (st.done) return;
      st.done = true;
      if (timer) { window.clearTimeout(timer); timer = 0; }
      var t = performance.now();
      if (ok && src) {
        var pp = tDlEnd ? t - tDlEnd : 0;
        keep(src, { whole: t - t0, post: pp > 0 ? pp : postGuess() });
      }
      if (box.hidden) { unwait(); return; }
      if (tick) { window.clearInterval(tick); tick = 0; }
      closing = true;
      close();
    }
    /* the close, from what shows LEAD_CLOSE ms from now (a swap under way is dropped); again if it came too late */
    function close(n) {
      /* each retry starts twice as far ahead: on a slow phone two frames of the main thread can take longer than
         LEAD_CLOSE, and a close that is always late would never come */
      n = n || 0;
      var x0 = now() + Math.min(1000, LEAD_CLOSE * Math.pow(2, n)), v0 = at(plan.X, plan.Y, x0), s0 = slope(plan.X, plan.Y, x0);
      var P = closer(x0, v0, s0);
      if (st.log) st.close = [Math.round(performance.now() - t0), +v0.toFixed(2), +s0.toFixed(4), x0];
      swapTo(P, function () {
        hold = window.setTimeout(function () {
          hold = 0;
          if (st.done) opacity(1, 0, function () { if (st.done) { hide(); unwait(); } });
        }, Math.max(0, P.end - now()) + LOAD_HOLD);
      }, function () { close(n + 1); });
    }
    /* for the tests (?loadlog): the ring stood still at v per cent */
    if (st.log) {
      st.force = function (v) {
        if (box.hidden) { box.hidden = false; measure(); }
        vis(0);
        play(LY[0], { X: [0, 1], Y: [v, v] });
        LY[0].anims.forEach(function (a) { a.pause(); a.currentTime = 0; });
        if (fade) fade.cancel();
      };
    }
    viewer.addEventListener('progress', function (ev) {
      var v = ev.detail && typeof ev.detail.totalProgress === 'number' ? ev.detail.totalProgress : 0;
      if (st.done && v < 1 && (viewer.getAttribute('src') || '') !== src) { hide(); reset(); }   /* a new source: a new load */
      /* a viewer that has just come into the page (cloned from a <template>) reports 0, 0.1, 1 for nothing, then
         starts again from 0 with its model: what goes back is a load starting over */
      if (!st.done && v + 0.05 < p) { p = 0; pA = 0; tDl = tDlEnd = 0; }
      p = Math.max(p, v);
      var t = performance.now();
      if (!tDl && p >= LOAD_P0) { tDl = t; pA = p; }
      if (!tDlEnd && p >= LOAD_P1) tDlEnd = t;
      arm();
    });
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (en) {
        seen = en.some(function (e) { return e.isIntersecting; });
        if (seen) arm(); else if (timer) { window.clearTimeout(timer); timer = 0; }
      }).observe(viewer);
    } else seen = true;
    /* the first frame: model-viewer fires load when the model is in the scene and draws it in the next frames; the
       first of them can hold the GPU for a few hundred ms (its shaders, its textures: measured 2026-12-16, up to 333 ms
       with no frame painted at all, and a second pause can come a few frames later), so the close waits for STEADY
       steady frames in a row, about 200 ms (at most WAIT_STEADY ms):
       begun inside that pause it would be painted half-way, as a jump */
    viewer.addEventListener('load', function () {
      var a = performance.now(), last = a, good = 0;
      (function next() {
        window.requestAnimationFrame(function () {
          var n = performance.now();
          good = n - last < 40 && !viewer.__fill ? good + 1 : 0; last = n;
          if (good >= STEADY || (n - a > WAIT_STEADY && !viewer.__fill)) end(true); else next();
        });
      })();
    });
    viewer.addEventListener('error', function () { end(false); unwait(); });
    if (viewer.loaded) st.done = true; else arm();
  }
  /* the Draco decoder: model-viewer asks for it only once the model has come and been read, so it would wait on the
     critical path (load_fix, 2026-12-15); fetched now, the same request then comes from the browser's cache. A fetch
     and not a <link rel=preload>, which on a slow line warns that it was not used within seconds of the page's load */
  function draco() {
    if (!window.fetch || !window.customElements) return;
    var MV = window.customElements.get('model-viewer');
    var a = (MV && MV.dracoDecoderLocation) || 'https://www.gstatic.com/draco/versioned/decoders/1.5.6/';
    ['draco_wasm_wrapper.js', 'draco_decoder.wasm'].forEach(function (f) {
      fetch(a + f, { mode: 'cors', credentials: 'same-origin' }).then(function (r) { return r.arrayBuffer(); }).catch(function () { /* it comes later */ });
    });
  }
  function start() {
    var all = document.querySelectorAll('model-viewer');
    if (all.length) draco();
    Array.prototype.forEach.call(all, setup);
    /* viewers that come later, cloned from a <template> (projects.html): fitted as they enter the page */
    var later = Array.prototype.some.call(document.querySelectorAll('template'), function (t) {
      return t.content && t.content.querySelector('model-viewer');
    });
    if (later && window.MutationObserver) {
      new MutationObserver(function (ms) {
        ms.forEach(function (m) {
          Array.prototype.forEach.call(m.addedNodes, function (n) {
            if (n.nodeType !== 1) return;
            if (n.localName === 'model-viewer') setup(n);
            else Array.prototype.forEach.call(n.querySelectorAll('model-viewer'), setup);
          });
        });
      }).observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

/* ---- PHONES (2026-12-26, Federico: «si blocca tutto, non riesco più a navigare, si impalla il telefono»). A phone
   draws the whole screen, the browser's own bars too, with one small GPU and little memory. So there: the light variant
   of a model (X.m.glb beside X.glb: written in the head of the work pages by add_preload.py, here for the templates of
   projects.html), at most two pixels per CSS pixel whatever the screen has (a fixed number: the resolution still never
   changes while something moves, block 21 of model-stage.js), and the memory of the GPU given back when the page is
   left: a page kept for the back button would hold it, one page after the other. Nothing of this runs on a desktop. */
(function () {
  'use strict';
  if (window.__phone === undefined) window.__phone = !!window.matchMedia && window.matchMedia('(pointer:coarse) and (max-width:950px)').matches;
  if (!(window.__phone || window.__calm) || !window.customElements) return;
  var CAP = window.__phone ? 2 : Infinity;
  /* the models of projects.html that have a light variant */
  var LIGHT = ['fixed-gear-bike', 'lathe-chuck', 'rzeppa-joint', 'wheel-rim', 'pug-statue', 'periflex-coupling', 'bearing'];
  if (window.__phone) [].forEach.call(document.querySelectorAll('template'), function (t) {
    [].forEach.call(t.content ? t.content.querySelectorAll('model-viewer[src]') : [], function (v) {
      var s = v.getAttribute('src'), n = s.split('/').pop().replace(/\.glb$/, '');
      if (LIGHT.indexOf(n) >= 0) v.setAttribute('src', s.replace(/\.glb$/, '.m.glb'));
    });
  });
  function rendererOf(v) {
    for (var o = v; o; o = Object.getPrototypeOf(o)) {
      var s = Object.getOwnPropertySymbols(o);
      for (var i = 0; i < s.length; i++) if (s[i].description === 'renderer') return v[s[i]];
    }
    return null;
  }
  var R = null;
  window.__drained = function (f) {
    var c = R && R.threeRenderer && R.threeRenderer.getContext(), s = !window.__phone && c && c.fenceSync && !c.isContextLost() ? c.fenceSync(c.SYNC_GPU_COMMANDS_COMPLETE, 0) : null, t0 = performance.now();
    if (!s) { f(); return; }
    c.flush();
    (function look() {
      if (performance.now() - t0 > 2000 || c.isContextLost() || c.getSyncParameter(s, c.SYNC_STATUS) === c.SIGNALED) { c.deleteSync(s); f(); }
      else window.setTimeout(look, 4);
    })();
  };
  function cap(v) {
    var r = R || rendererOf(v);
    if (!r || r.__cap || typeof r.updateRendererSize !== 'function') return;
    R = r; r.__cap = true;
    /* reading a model is four heavy steps in a row, the file, the copy, the scene, the first drawing: on the work pages a frame and a
       finger at rest between one and the next */
    var L = r.loader, take = L && L.load;
    if (window.__calm && typeof take === 'function' && typeof L.preload === 'function') {
      var rest = function (v) { return new Promise(function (k) { window.__calm(k, v && v.localName ? v : null); }); };
      L.load = function (u, v, f) {
        var sc = null, put;
        for (var o = v; o && !sc; o = Object.getPrototypeOf(o)) {
          Object.getOwnPropertySymbols(o).forEach(function (k) { if (k.description === 'scene') sc = v[k]; });
        }
        put = sc && sc.setupScene;
        if (typeof put === 'function' && !sc.__rest) {
          sc.__rest = true;
          sc.setupScene = function () { return Promise.resolve(put.apply(sc, arguments)).then(function () { return rest(v); }); };
        }
        return Promise.resolve(L.preload(u, v, f)).then(function () { return rest(v); }).then(function () { return take.call(L, u, v, f); })
          .then(function (g) { return rest(v).then(function () { return g; }); });
      };
    }
    var size = r.updateRendererSize;
    r.updateRendererSize = function () {
      var d = window.devicePixelRatio;
      if (!(d > CAP)) return size.call(r);
      /* model-viewer reads window.devicePixelRatio here and nowhere else: it is shown the capped one for this call */
      var own = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio');
      Object.defineProperty(window, 'devicePixelRatio', { value: CAP, configurable: true });
      try { return size.call(r); } finally {
        if (own) Object.defineProperty(window, 'devicePixelRatio', own); else delete window.devicePixelRatio;
      }
    };
  }
  /* the soft shadow under a clip draws the whole scene once more in every frame: here at most every SHADOW ms, and once
     more when the clip stops, so the shadow at rest is the exact one */
  var SHADOW = window.__phone ? 60 : 0;
  function shadow(v) {
    var sc = null;
    for (var o = v; o && !sc; o = Object.getPrototypeOf(o)) {
      Object.getOwnPropertySymbols(o).forEach(function (k) { if (k.description === 'scene') sc = v[k]; });
    }
    if (!sc || sc.__sparse || typeof sc.renderShadow !== 'function') return;
    sc.__sparse = true;
    var draw = sc.renderShadow, last = 0, late = 0;
    sc.renderShadow = function (r) {
      if (sc.__empty) return;
      var n = performance.now();
      if (sc.shadow && sc.shadow.needsUpdate && n - last < SHADOW) {
        if (!late) late = window.setTimeout(function () { late = 0; if (sc.shadow && sc.shadow.needsUpdate) sc.queueRender(); }, SHADOW);
        return;
      }
      if (sc.shadow && sc.shadow.needsUpdate) last = n;
      return draw.call(sc, r);
    };
  }
  /* the first drawing of a model compiles its shaders and hands its geometry to the GPU in one go, and while that lasts
     nothing answers, not even the scroll. Here the model waits out of the drawing, under the poster or the ring, until
     the shaders are ready (block 16 of model-stage.js compiles them in the driver's own threads; READY ms at most), then
     its parts are handed to the GPU a few at a time, MANY meshes or HEAVY vertices a frame at most, and at
     the end all are drawn at once with their shadow. A part waits outside every layer
     of the camera: its visibility, which the clips, the chips and block 12 of model-stage.js use, is never touched */
  var MANY = window.__phone ? 24 : 16, HEAVY = 40000, READY = 8000;
  var QUICK = 12, SLOW = 28;   /* ms of the page a batch may take on a desktop: under QUICK the next one is twice as big, over SLOW half */
  /* a picture of 4000 x 4000 handed over in one go holds the page for a fifth of a second: here every picture over PLAIN pixels
     goes to the GPU in strips, a turn of the queue each, before the parts that wear it are drawn. three.js makes the
     texture itself, empty (source.dataReady, its own switch), so its state is the one it would have */
  var PLAIN = 1 << 20, STRIP = 1 << 20;
  function pictures(root, gl, turn, end) {
    var seen = [], jobs = [], c = gl && gl.getContext && gl.getContext();
    if (window.__phone || !c || !gl.initTexture || !gl.properties || !gl.state || !window.ImageBitmap || !c.texStorage2D) { end(); return; }
    root.traverse(function (o) {
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) {
        if (!m) return;
        Object.keys(m).forEach(function (k) {
          var x = m[k], d = x && x.isTexture && x.source && x.source.data;
          if (!(d instanceof window.ImageBitmap) || seen.indexOf(x.source) >= 0) return;
          seen.push(x.source);
          if (d.width * d.height > PLAIN && !x.flipY && !x.premultiplyAlpha && x.source.dataReady !== false && gl.properties.get(x.source).__version === undefined &&
              d.width <= gl.capabilities.maxTextureSize && d.height <= gl.capabilities.maxTextureSize && x.format === 1023 && x.type === 1009) jobs.push(x);
        });
      });
    });
    function next() {
      var x = jobs.shift(), d, y = 0, rows;
      if (!x) { end(); return; }
      d = x.source.data; rows = Math.max(16, Math.floor(STRIP / d.width));
      x.source.dataReady = false;
      var mip = c.generateMipmap;
      try { c.generateMipmap = function () {}; gl.initTexture(x); } finally { delete c.generateMipmap; if (c.generateMipmap !== mip) c.generateMipmap = mip; x.source.dataReady = true; }
      function bind() { gl.state.activeTexture(c.TEXTURE0); gl.state.bindTexture(c.TEXTURE_2D, gl.properties.get(x).__webglTexture); }
      function strip() {
        var h, k = 0, a = performance.now();
        bind();
        c.pixelStorei(c.UNPACK_FLIP_Y_WEBGL, false); c.pixelStorei(c.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); c.pixelStorei(c.UNPACK_ALIGNMENT, x.unpackAlignment);
        c.pixelStorei(c.UNPACK_COLORSPACE_CONVERSION_WEBGL, c.NONE);
        do {
          h = Math.min(rows, d.height - y);
          c.pixelStorei(c.UNPACK_SKIP_ROWS, y);
          c.texSubImage2D(c.TEXTURE_2D, 0, 0, y, d.width, h, c.RGBA, c.UNSIGNED_BYTE, d);
          y += h;
        } while (y < d.height && ++k < 3 && performance.now() - a < 5);   /* three at most, while they cost the page nothing */
        c.pixelStorei(c.UNPACK_SKIP_ROWS, 0);
        if (y < d.height) { gl.state.unbindTexture(); turn(strip); return; }
        if (x.generateMipmaps) c.generateMipmap(c.TEXTURE_2D);
        gl.state.unbindTexture();
        turn(next);
      }
      turn(strip);
    }
    next();
  }
  function fill(v) {
    var sc = null;
    for (var o = v; o && !sc; o = Object.getPrototypeOf(o)) {
      Object.getOwnPropertySymbols(o).forEach(function (k) { if (k.description === 'scene') sc = v[k]; });
    }
    var root = sc && sc._model, all = [], t0 = performance.now(), i = 0, from = 0, me = {};
    if (!root || typeof sc.queueRender !== 'function') return;
    v.__fill = me; sc.__empty = true;   /* nothing is there to cast a shadow */
    /* on the work pages each step waits for a finger at rest (window.__calm, written in their head by add_preload.py) */
    function later(f) { window.requestAnimationFrame(function () { window.__drained(function () { if (window.__calm) window.__calm(f, v); else f(); }); }); }
    function soon(f) { window.__drained(function () { if (window.__calm) window.__calm(f, v); else f(); }); }   /* no frame to wait for */
    var many = MANY, heavy = HEAVY;
    function out() {
      root.traverse(function (o) { if ((o.isMesh || o.isLine || o.isPoints) && o.layers && o.layers.mask) { all.push([o, o.layers.mask]); o.layers.mask = 0; } });
      root.traverse(function (o) {
        /* three.js sorts a skinned mesh by the sphere of its pose, and to find it bends every vertex; an opaque one needs no order */
        if (o.isSkinnedMesh && o.boundingSphere === null && o.geometry.boundingSphere && o.material && !o.material.transparent) {
          o.boundingSphere = o.geometry.boundingSphere.clone(); o.boundingSphere.radius = Infinity;
        }
      });
    }
    out();
    function open() { out(); step(); }   /* again: a script of the page may have added a piece meanwhile */
    function done() {
      /* a copy made meanwhile by the page has copied the empty mask as well */
      all.forEach(function (a) { a[0].layers.mask = a[1]; });
      sc.traverse(function (o) { if (o.layers && o.layers.mask === 0) o.layers.mask = 1; });
      sc.__empty = false;
      if (sc.shadow) sc.shadow.needsUpdate = true;
      sc.queueRender();
      window.requestAnimationFrame(function () { window.requestAnimationFrame(function () { if (v.__fill === me) v.__fill = null; }); });
    }
    function step() {
      if (v.__fill !== me) return;
      for (var j = from; j < i; j++) all[j][0].layers.mask = 0;   /* handed over: the next frame draws only the next ones */
      from = i;
      for (var k = 0, w = 0, p; k < many && w < heavy && i < all.length; k++, i++) {
        all[i][0].layers.mask = all[i][1];
        p = all[i][0].geometry && all[i][0].geometry.attributes.position;
        w += p ? p.count : 0;
      }
      if (i >= all.length) { done(); return; }
      sc.queueRender();
      if (window.__phone) { later(step); return; }
      /* how long the frame that draws them holds the page: from its start to the first timer after it */
      window.requestAnimationFrame(function () {
        var a = performance.now(), c = new MessageChannel();
        c.port1.onmessage = function () {
          var d = performance.now() - a, z = d < QUICK ? 2 : d > SLOW ? 0.5 : 1;
          many = Math.max(8, Math.min(256, many * z)); heavy = Math.max(20000, Math.min(640000, heavy * z));
          soon(step);
        };
        c.port2.postMessage(0);
      });
    }
    /* the beams in sight are read (block 15 of model-stage.js). At READY they no longer wait for the shaders nor for a free moment of
       the page, which on a slow phone may not come: they are read from here, a turn at a time, for a second more at most */
    function seen(b) {
      if (!b || b.done || (b.clear && b.clear())) return true;
      var late = performance.now() - t0 - READY;
      if (late > 0) { b.asked = true; if (b.turn) b.turn(); }
      return late > 1000 || !!(b.clear && b.clear());
    }
    /* the pictures go up while the driver compiles */
    var up = window.__phone ? 2 : 0;
    (function wait() {
      if (v.__fill !== me) return;
      if (!up) { up = 1; soon(function () { pictures(root, R && R.threeRenderer, soon, function () { up = 2; }); }); }
      if (up === 2 && seen(v.__softBeams) && (!window.__mvStage || (v.__warm && v.__warm.ready) || performance.now() - t0 > READY)) later(open); else window.setTimeout(wait, 30);
    })();
  }
  document.addEventListener('load', function (e) {
    if (e.target && e.target.localName === 'model-viewer') { shadow(e.target); if (!e.target.__fill) fill(e.target); }
  }, true);
  /* model-viewer fires this one just before it draws a new model for the first time */
  document.addEventListener('before-render', function (e) { if (e.target && e.target.localName === 'model-viewer') { shadow(e.target); fill(e.target); } }, true);
  window.customElements.whenDefined('model-viewer').then(function () {
    [].forEach.call(document.querySelectorAll('model-viewer'), function (v) { cap(v); if (v.loaded) shadow(v); });   /* a model can be there before this file */
    if (!R && window.MutationObserver) {
      var o = new MutationObserver(function () { var v = document.querySelector('model-viewer'); if (v) { cap(v); if (R) o.disconnect(); } });
      o.observe(document.body, { childList: true, subtree: true });
    }
  });
  var gone = false;
  window.addEventListener('pagehide', function () {
    if (!window.__phone || !R || !R.threeRenderer) return;
    gone = true;
    try { R.threeRenderer.forceContextLoss(); } catch (e) { /* it was lost already */ }
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted && gone) window.location.reload(); });
})();
