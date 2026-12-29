/* try-controls.js: the regulators of the research pages (motore 9, 2026-12-16, Federico: «i regolatori devono
   comparire subito, appena carico la pagina, così come i file 3D: sta roba deve essere immediata, perfetta»).
   Block 13 of model-stage.js (the library window.Regs, the toolbar and clip bar, the controls of a try), moved here
   as it was: the page preloads this file in its head and reads it right after its chip column, so the rows of a
   try are drawn in their final form in the first paint that shows them, long before model-stage.js (which comes
   after model-viewer). It needs neither the model nor model-stage.js. Written into the pages by
   drafts/research/tools/add_preload.py. */

/* ---- 13 (library). THE FAMILY OF REGULATORS (drafts/research/controls_fix, board 3, approved by Federico on
   2026-12-16): window.Regs, the drawn regulators of block 13 (tape, slide, crank, selector, map, stick) and the play
   of a figure (block 14). Copied from regs3.js and fam3.js of the board; nothing here runs until a row asks for it. */
(function (root) {
  'use strict';
  var R = {};
  /* ---- tokens ---------------------------------------------------------------------------------------------- */
  var CS = null, TK = {};
  function rgb(s) {
    s = (s || '').trim(); var m;
    if ((m = /^#([0-9a-f]{3,8})$/i.exec(s))) { var h = m[1]; if (h.length <= 4) h = h.split('').map(function (c) { return c + c; }).join(''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
    if ((m = /rgba?\(([^)]+)\)/i.exec(s))) return m[1].split(/[ ,/]+/).slice(0, 3).map(Number);
    return [128, 128, 128];
  }
  function tk(n) { if (!TK[n]) { CS = CS || getComputedStyle(document.documentElement); TK[n] = rgb(CS.getPropertyValue(n)); } return TK[n]; }
  function mix(a, b, t) { a = typeof a === 'string' ? tk(a) : a; b = typeof b === 'string' ? tk(b) : b; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function col(c, al) { c = typeof c === 'string' ? tk(c) : c; return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (al === undefined ? 1 : al) + ')'; }
  /* measured once and all together: a <div> put in the page and read makes it all laid out again; a token changes with
     the window */
  var PX = {}, KNOWN = ['--ct', '--ct-glyph', '--chip-w', '--chip-h', '--clip-w'];
  function px(n) {
    if (n in PX) return PX[n];
    var box = document.createElement('div'), names = KNOWN.indexOf(n) < 0 ? [n] : KNOWN;
    box.style.position = 'absolute'; box.style.visibility = 'hidden';
    names.forEach(function (k) { var p = document.createElement('div'); p.style.width = 'var(' + k + ')'; p.style.position = 'absolute'; box.appendChild(p); });
    document.body.appendChild(box);
    names.forEach(function (k, i) { PX[k] = box.children[i].getBoundingClientRect().width; });
    box.remove();
    return PX[n];
  }
  R.tk = tk; R.mix = mix; R.col = col; R.px = px;
  R.chip = function () { return { w: px('--chip-w'), h: px('--chip-h') }; };
  window.addEventListener('resize', function () { CS = null; TK = {}; PX = {}; });

  /* ---- snapping: an edge on a device pixel, a line of lwd device px centred on pixels -------------------------- */
  function E(x, k) { return Math.round(x * k) / k; }
  function C(x, k, lwd) { return lwd % 2 ? (Math.floor(x * k) + 0.5) / k : Math.round(x * k) / k; }
  function LW(css, k) { return Math.max(1, Math.round(css * k)); }
  R.E = E; R.C = C; R.LW = LW;

  /* ---- a canvas in device pixels ----------------------------------------------------------------------------- */
  /* every canvas re-snapped whenever the page may have moved it: scroll, resize, any change of the height of the page
     (content above it laid out again), batched in one frame */
  var SNAPS = [], snapPend = 0;
  function resnap() { if (snapPend) return; snapPend = requestAnimationFrame(function () { snapPend = 0; var w = [], i; for (i = 0; i < SNAPS.length; i++) w.push(SNAPS[i]()); for (i = 0; i < w.length; i++) if (w[i]) w[i](); }); }
  window.addEventListener('scroll', resnap, { passive: true });
  window.addEventListener('resize', resnap);
  if (document.body) new ResizeObserver(resnap).observe(document.body);
  else document.addEventListener('DOMContentLoaded', function () { new ResizeObserver(resnap).observe(document.body); });
  R.resnap = resnap;
  function Surface(host, size, painter, scale) {
    scale = scale || 1;
    var cv = document.createElement('canvas'), ctx = cv.getContext('2d'), Wp = 0, Hp = 0, z = [0, 0], S = null, ro, after = [];
    cv.className = 'rg-cv';
    host.appendChild(cv);
    function fit() {
      z = size();
      cv.style.width = z[0] * scale + 'px'; cv.style.height = z[1] * scale + 'px';
    }
    function draw(s) {
      if (s) S = s;
      if (!Wp || !S) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, Wp, Hp);
      var k = Wp / z[0];
      ctx.setTransform(k, 0, 0, k, 0, 0);
      painter(ctx, k, S, z[0], z[1]);
      for (var i = 0; i < after.length; i++) after[i]();
    }
    fit();
    /* what a copy needs to draw the same thing again at another size (the 3x of board 2: redrawn, never enlarged) */
    cv.__rg = { paint: painter, state: function () { return S; }, size: function () { return z; } };
    ro = new ResizeObserver(function (en) {
      var e = en[0], d = e.devicePixelContentBoxSize && e.devicePixelContentBoxSize[0];
      var dpr = window.devicePixelRatio || 1, cw = e.contentRect.width, ch = e.contentRect.height;
      Wp = d ? d.inlineSize : 0; Hp = d ? d.blockSize : 0;
      /* as the engine: the device box only when it agrees with the ratio (an emulated ratio does not move it) */
      if (Math.abs(Wp - cw * dpr) > 1.5 || Math.abs(Hp - ch * dpr) > 1.5) { Wp = Math.round(cw * dpr); Hp = Math.round(ch * dpr); }
      if (cv.width !== Wp || cv.height !== Hp) { cv.width = Wp; cv.height = Hp; }
      snap();
      draw();
    });
    /* board 2: the canvas moved by less than half a device px so that its first pixel is a whole device pixel of the
       screen (a box at 1.25 or 1.5 often starts between two): the drawing is never resampled */
    /* read, and the write given back: the snaps of a frame are read together and written together */
    function read() {
      var dpr = window.devicePixelRatio || 1, r = cv.getBoundingClientRect(), x = r.left - (cv.__dx || 0), y = r.top - (cv.__dy || 0);
      return function () {
        var fx = x * dpr - Math.round(x * dpr), fy = y * dpr - Math.round(y * dpr);
        cv.__dx = -fx / dpr; cv.__dy = -fy / dpr;
        cv.style.transform = Math.abs(fx) > 0.01 || Math.abs(fy) > 0.01 ? 'translate(' + cv.__dx.toFixed(4) + 'px,' + cv.__dy.toFixed(4) + 'px)' : '';
      };
    }
    function snap() { read()(); }
    SNAPS.push(function () { return cv.isConnected ? read() : null; });
    try { ro.observe(cv, { box: 'device-pixel-content-box' }); } catch (e) { ro.observe(cv); }
    window.addEventListener('resize', function () { var o = z.join(); fit(); if (o !== z.join()) draw(); });
    return { cv: cv, draw: draw, after: after, refit: function () { fit(); draw(); }, size: function () { return z; } };
  }
  R.Surface = Surface;
  /* ---- drawing bits ------------------------------------------------------------------------------------------ */
  /* a dome lit from the top left (a knob, a carriage, a handle): fills only */
  function dome(ctx, cx, cy, r, L) {
    var hl = L.off ? 0.08 : L.press ? 0.42 : L.hover ? 0.5 : 0.32;
    var g = ctx.createRadialGradient(cx - 0.35 * r, cy - 0.4 * r, 0, cx, cy, r);
    g.addColorStop(0, col(mix('--control-hover', '--text-4', hl)));
    g.addColorStop(0.55, col(L.off ? '--control-active' : '--control-hover'));
    g.addColorStop(1, col(L.off ? mix('--control', '--surface-0', 0.3) : '--control'));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI); ctx.fill();
  }
  function disc(ctx, cx, cy, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI); ctx.fill(); }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  function ring(ctx, cx, cy, r, k) { var w = LW(2, k) / k; ctx.strokeStyle = col('--accent-text'); ctx.lineWidth = w; ctx.beginPath(); ctx.arc(cx, cy, r - w / 2, 0, 2 * Math.PI); ctx.stroke(); }
  function ringR(ctx, x, y, w, h, r, k) { var lw = LW(2, k) / k; ctx.strokeStyle = col('--accent-text'); ctx.lineWidth = lw; rr(ctx, x + lw / 2, y + lw / 2, w - lw, h - lw, Math.max(0, r - lw / 2)); ctx.stroke(); }
  /* a line of 1 css px (whole device px), axis-aligned ones on pixel centres */
  function line(ctx, k, x1, y1, x2, y2, c, w) {
    var lwd = LW(w || 1, k), lw = lwd / k;
    if (x1 === x2) { x1 = x2 = C(x1, k, lwd); y1 = E(y1, k); y2 = E(y2, k); }
    else if (y1 === y2) { y1 = y2 = C(y1, k, lwd); x1 = E(x1, k); x2 = E(x2, k); }
    ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  R.dome = dome; R.disc = disc; R.rr = rr; R.line = line; R.ring = ring; R.ringR = ringR;

  /* ---- the hand: pointer captured, local CSS coordinates; looks: hover, press, kbd -------------------------- */
  function hand(el, H) {
    var drag = null;
    function loc(ev) { var r = el.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }
    el.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0 || H.off()) return;
      drag = { id: ev.pointerId };
      try { el.setPointerCapture(ev.pointerId); } catch (e) { /* old */ }
      H.look.press = true; H.look.kbd = false;
      if (ev.pointerType !== 'mouse') ev.preventDefault();
      H.down(ev, loc(ev));
      H.paint();
    });
    el.addEventListener('pointermove', function (ev) { if (drag && ev.pointerId === drag.id) H.move(ev, loc(ev)); });
    function end(ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      drag = null; H.look.press = false;
      if (H.up) H.up(ev); H.paint();
    }
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
    el.addEventListener('pointerenter', function (ev) { if (ev.pointerType === 'mouse' && matchMedia('(hover:hover)').matches) { H.look.hover = true; H.paint(); } });
    el.addEventListener('pointerleave', function () { if (H.look.hover) { H.look.hover = false; H.paint(); } });
    el.addEventListener('focus', function () { H.look.kbd = el.matches(':focus-visible'); H.paint(); });
    el.addEventListener('blur', function () { H.look.kbd = false; H.paint(); });
  }
  /* the mouse wheel on a control: a fine step a notch, only once the pointer has been over it a moment */
  function notches(el, fn) {
    var inAt = 0, roll = 0;
    el.addEventListener('pointerenter', function () { inAt = performance.now(); roll = 0; });
    el.addEventListener('wheel', function (ev) {
      if (document.activeElement !== el && performance.now() - inAt < 250) return;
      ev.preventDefault();
      var m = ev.deltaMode === 1 ? 33 : ev.deltaMode === 2 ? 100 : 1, side = Math.abs(ev.deltaX) > Math.abs(ev.deltaY);
      roll += (side ? ev.deltaX : -ev.deltaY) * m;
      var n = roll < 0 ? Math.ceil(roll / 100) : Math.floor(roll / 100);
      if (n) { roll -= n * 100; fn(n, ev.shiftKey); }
    }, { passive: false });
  }
  R.hand = hand; R.notches = notches;

  /* ---- a drawn control: the common part --------------------------------------------------------------------- */
  /* spec: size() -> [w, h]; paint(ctx, k, S, w, h); state (object); pointer: down/move/up; keys(ev) -> bool; role;
     aria(S) -> {now, text}; touch ('none' | 'pan-y' | 'manipulation') */
  function Drawn(host, spec) {
    var el = document.createElement('div');
    el.className = 'rg ' + (spec.cls || '');
    el.tabIndex = spec.readonly ? -1 : 0;
    if (spec.role) el.setAttribute('role', spec.role);
    if (spec.label) el.setAttribute('aria-label', spec.label);
    el.style.touchAction = spec.touch || 'none';
    host.appendChild(el);
    var api = { el: el, look: { hover: false, press: false, kbd: false, off: false, end: 0 }, S: spec.state, mirrors: [], listeners: [] };
    var surf = Surface(el, spec.size, function (ctx, k, S, w, h) { spec.paint(ctx, k, S, w, h); }, 1);
    api.surf = surf;
    function full() { var o = {}; for (var a in api.S) o[a] = api.S[a]; o.L = api.look; return o; }
    api.paint = function () {
      var s = full();
      surf.draw(s);
      api.mirrors.forEach(function (m) { m.draw(s); });
      if (spec.aria) { var a = spec.aria(api.S); if (a.now !== undefined) el.setAttribute('aria-valuenow', String(a.now)); if (a.text) el.setAttribute('aria-valuetext', a.text); if (a.min !== undefined) el.setAttribute('aria-valuemin', String(a.min)); if (a.max !== undefined) el.setAttribute('aria-valuemax', String(a.max)); }
      el.classList.toggle('is-off', api.look.off);
    };
    /* a change of state: drawn and sent in this call */
    api.set = function (patch, quiet) {
      var ch = false;
      for (var a in patch) if (api.S[a] !== patch[a]) { api.S[a] = patch[a]; ch = true; }
      if (spec.ends) api.look.end = spec.ends(api.S);
      api.paint();
      if (ch && !quiet) api.listeners.forEach(function (f) { f(api.S); });
      return ch;
    };
    api.on = function (f) { api.listeners.push(f); };
    api.off = function () { return api.look.off; };
    /* the 3x: the device pixels of the control, each one drawn 3 x 3 (no smoothing): what the screen shows, enlarged */
    /* the copy at 3x (or any scale): the same painter on a canvas N times as large, so a drawing and never pixels */
    api.mirror = function (h2, N) { var m = Surface(h2, spec.size, spec.paint, N || 3); api.mirrors.push(m); m.draw(full()); return m; };
    api.still = function (h2, look, state) {      /* a state of the strip: drawn once */
      var w = document.createElement('div'); w.className = 'rg rg-still'; h2.appendChild(w);
      var s = {}; var a; for (a in api.S) s[a] = api.S[a]; if (state) for (a in state) s[a] = state[a];
      var L = { hover: false, press: false, kbd: false, off: false, end: 0 }; for (a in look) L[a] = look[a];
      if (spec.ends && !('end' in look)) L.end = spec.ends(s);
      s.L = L;
      var m = Surface(w, spec.size, spec.paint, 1); m.draw(s); return m;
    };
    /* regolatori 5: the glide of a value of the state (keys, notches, a press that chooses a place) */
    var glides = {};
    api.glide = function (key, to) {
      if (!glides[key]) glides[key] = R.glider(function (v) { var p = {}; p[key] = v; api.set(p); }, function () { return api.S[key]; });
      glides[key].go(to);
    };
    api.retarget = function (key, to) { if (glides[key]) glides[key].retarget(to); else { var p = {}; p[key] = to; api.set(p); } };
    api.goal = function (key) { return glides[key] ? glides[key].goal() : api.S[key]; };
    api.gliding = function (key) { return !!(glides[key] && glides[key].busy()); };
    api.stopGlide = function () { for (var g in glides) glides[g].stop(); };
    if (!spec.readonly) {
      hand(el, { look: api.look, off: api.off, paint: api.paint, down: function (ev, p) { if (!spec.keepGlide) api.stopGlide(); if (spec.down) spec.down(api, ev, p); }, move: function (ev, p) { if (spec.move) spec.move(api, ev, p); }, up: function (ev) { if (spec.up) spec.up(api, ev); } });
      el.addEventListener('keydown', function (ev) { if (!api.look.off && spec.keys && spec.keys(api, ev)) ev.preventDefault(); });
      if (spec.notch) notches(el, function (n, sh) { if (!api.look.off) spec.notch(api, n, sh); });
      if (spec.dbl) el.addEventListener('dblclick', function () { if (!api.look.off) spec.dbl(api); });
    }
    if (spec.ends) api.look.end = spec.ends(api.S);
    api.paint();
    return api;
  }
  R.Drawn = Drawn;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function snapq(v, q) { return q ? Math.round(v / q) * q : v; }
  R.clamp = clamp; R.snapq = snapq;
  /* board 2: a drag moves the value by whole quanta counted from the value it grabbed, so the first change comes after a
     whole quantum of hand (2 px or more), never after half of one; a value at a stop or off the grid joins the grid of
     the quantum only when it moves */
  R.fromGrab = function (v0, pos, q) {
    if (!q) return pos;
    var n = (pos - v0) / q, m = n > 0 ? Math.floor(n + 1e-9) : Math.ceil(n - 1e-9);
    if (!m) return v0;
    var t = v0 + m * q, g = Math.round(t / q) * q;
    return Math.abs(g - t) < q / 2 ? (m > 0 ? Math.min(g, t) : Math.max(g, t)) : t;
  };
  /* THE RULE OF BOARD 2 for every continuous control: the smallest step a drag can make is the least whole multiple of
     the fine step that asks at least MINPX px of the hand (gain: units per px) */
  R.MINPX = 2;
  R.quantum = function (fine, gain) { return fine * Math.max(1, Math.ceil(R.MINPX * gain / fine - 1e-9)); };
  /* regolatori 5 (2026-12-16, Federico: «quando regolo qualcosa con i regolatori è come se tremolasse tutto e ci sono
     dei glitch»): a drag is followed CONTINUOUSLY, the value is the hand's own (only the figure written is rounded), so
     the model moves at every pixel and never waits a pixel to jump a step. A step of a key, of a notch of the mouse
     wheel or of a press is not a jump either: the value goes there in GLIDE ms (ease out), a new step heads on from
     where the value is to the new goal, and the hand takes the value where it is at once (no glide behind a drag). */
  R.GLIDE = 110;
  var REDUCED = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  /* g: an object kept by the caller; put(v) writes a value; now() reads it */
  R.glider = function (put, now) {
    var G = { to: null, from: 0, t0: 0, raf: 0 };
    function step() {
      G.raf = 0;
      if (G.to === null) return;
      var u = Math.min(1, (performance.now() - G.t0) / R.GLIDE), e = 1 - Math.pow(1 - u, 3), to = G.to;
      if (u >= 1) G.to = null; else G.raf = requestAnimationFrame(step);
      put(u >= 1 ? to : G.from + (to - G.from) * e);
    }
    return {
      go: function (to) {
        var v = now();
        if (REDUCED || v === null || !isFinite(v) || Math.abs(to - v) < 1e-9) { this.stop(); put(to); return; }
        G.from = v; G.to = to; G.t0 = performance.now();
        if (!G.raf) G.raf = requestAnimationFrame(step);
      },
      /* where the value is going (a new step adds to that), else where it is */
      /* the same glide, its end moved (a hand that drags on during it: no new start, so never behind the hand) */
      retarget: function (to) { if (G.to === null) put(to); else G.to = to; },
      goal: function () { return G.to !== null ? G.to : now(); },
      busy: function () { return G.to !== null; },
      stop: function () { if (G.raf) cancelAnimationFrame(G.raf); G.raf = 0; G.to = null; }
    };
  };

  /* ======================================================================== ICONS of the toolbar, drawn (board 3)
     On the 24-unit grid of the site, the glyph a whole number of device px, centred on a whole device px; one stroke
     of whole device px for all (1 at 100 %, 2 at 200 %), the straight ones on pixel centres; the play a filled
     triangle whose centre of area is on the centre of the button. */
  var ICONS = {
    minus: [['l', 5, 12, 19, 12]],
    plus: [['l', 5, 12, 19, 12], ['l', 12, 5, 12, 19]],
    pause: [['l', 8.5, 5.5, 8.5, 18.5], ['l', 15.5, 5.5, 15.5, 18.5]],
    reset: [['p', 4, 9, 4, 4, 9, 4], ['p', 15, 4, 20, 4, 20, 9], ['p', 20, 15, 20, 20, 15, 20], ['p', 9, 20, 4, 20, 4, 15]],
    guide: [['p', 4, 9, 4, 4, 9, 4], ['p', 15, 4, 20, 4, 20, 9], ['p', 20, 15, 20, 20, 15, 20], ['p', 9, 20, 4, 20, 4, 15], ['l', 12, 9.2, 12, 14.8], ['l', 9.2, 12, 14.8, 12]],
    spin: [['a', 12, 12, 8.8, 90, 399.5], ['p', 21.2, 2.6, 21.2, 7.8, 16, 7.8]],
    proj: [['p', 12, 2.2, 21.2, 7, 21.2, 17, 12, 21.8, 2.8, 17, 2.8, 7, 12, 2.2], ['p', 21.2, 7, 12, 12.4, 2.8, 7], ['l', 12, 12.4, 12, 21.8]],
    explode: [['l', 12, 9, 12, 3], ['p', 9.6, 5.4, 12, 3, 14.4, 5.4], ['l', 12, 15, 12, 21], ['p', 9.6, 18.6, 12, 21, 14.4, 18.6], ['l', 9, 12, 3, 12], ['p', 5.4, 9.6, 3, 12, 5.4, 14.4], ['l', 15, 12, 21, 12], ['p', 18.6, 9.6, 21, 12, 18.6, 14.4]],
    play: [['tri']],
    prev: [['p', 15, 6, 9, 12, 15, 18]],
    next: [['p', 9, 6, 15, 12, 9, 18]],
    close: [['l', 6, 6, 18, 18], ['l', 18, 6, 6, 18]]
  };
  /* Everything below is laid out in DEVICE pixels, from the middle of the canvas (Wp / 2, Hp / 2): a shape that is
     symmetric about the middle is snapped on one side and mirrored on the other, so it stays symmetric at 125 and
     150 % too; a line centred on the middle sits on it when its width has the parity of the box, else half a device
     pixel off, the least there is. */
  var TRI_C = 3.31 / 11;   /* the centre of the ink of the stroked play, from its flat side, a part of its width */
  function cD(x, lwd) { return lwd % 2 ? Math.floor(x) + 0.5 : Math.round(x); }      /* a line centre, device px */
  R.icon = function (ctx, k, name, w, h, glyph, color, ox, oy) {
    var Wp = Math.round(w * k), Hp = Math.round(h * k), mx = Wp / 2 + (ox || 0), my = Hp / 2 + (oy || 0);
    var GD = Math.round(glyph * k), u = GD / 24;
    var lwd = Math.max(1, Math.round(1.8 * u)), lw = lwd;
    function X(x) { return mx + (x - 12) * u; } function Y(y) { return my + (y - 12) * u; }
    /* an end of a straight stroke: on a whole device px; mirrored when its partner is the mirror image */
    function eX(a, b) { var v = Math.round(X(a)); return (a + b === 24 && a > b) ? 2 * mx - Math.round(X(b)) : v; }
    function eY(a, b) { var v = Math.round(Y(a)); return (a + b === 24 && a > b) ? 2 * my - Math.round(Y(b)) : v; }
    function lC(v, half) { var c = cD(v, lwd); return c; }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    (ICONS[name] || []).forEach(function (p) {
      ctx.beginPath();
      if (p[0] === 'l') {
        var x1, y1, x2, y2;
        ctx.lineCap = 'butt';
        if (p[1] === p[3]) { x1 = x2 = lC(X(p[1])); y1 = eY(p[2], p[4]); y2 = eY(p[4], p[2]); }
        else if (p[2] === p[4]) { y1 = y2 = lC(Y(p[2])); x1 = eX(p[1], p[3]); x2 = eX(p[3], p[1]); }
        else { x1 = X(p[1]); y1 = Y(p[2]); x2 = X(p[3]); y2 = Y(p[4]); ctx.lineCap = 'round'; }
        ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.lineCap = 'round';
      } else if (p[0] === 'p') {
        for (var i = 1; i < p.length; i += 2) {
          var x = X(p[i]), y = Y(p[i + 1]);
          var vx = (i > 1 && p[i] === p[i - 2]) || (i + 2 < p.length && p[i] === p[i + 2]), hy = (i > 1 && p[i + 1] === p[i - 1]) || (i + 2 < p.length && p[i + 1] === p[i + 3]);
          if (vx) x = p[i] > 12 ? 2 * mx - lC(2 * mx - x) : lC(x);
          if (hy) y = p[i + 1] > 12 ? 2 * my - lC(2 * my - y) : lC(y);
          if (i === 1) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else if (p[0] === 'a') {
        ctx.arc(X(p[1]), Y(p[2]), p[3] * u, (p[4] - 90) * Math.PI / 180, (p[5] - 90) * Math.PI / 180); ctx.stroke();
      } else if (p[0] === 'tri') {
        /* the play of the site (M8 5.2v13.6L19 12z, stroked): the flat side on a pixel centre, chosen of the two
           around the place that puts the centre of the ink (3.31 units from the flat side, round joins) nearest the
           middle; the apex on the middle row, top and bottom mirrored */
        /* regolatori 4 (2026-12-16): the apex free within 0.75 device px of its place, so that the flat side on a
           pixel centre and the centre of the ink on the middle hold together (the centre of the ink moves with the
           width, TRI_C of it from the flat side): under 0.3 device px at every ratio */
        var t = mx - TRI_C * 11 * u, xc = cD(t, lwd), best = null;
        [xc - 1, xc, xc + 1].forEach(function (x0) {
          var w = Math.max(11 * u - 0.75, Math.min(11 * u + 0.75, (mx - x0) / TRI_C)), e = Math.abs(x0 + TRI_C * w - mx);
          if (!best || e < best.e - 1e-6 || (Math.abs(e - best.e) <= 1e-6 && Math.abs(w - 11 * u) < Math.abs(best.w - 11 * u))) best = { x0: x0, w: w, e: e };
        });
        var hh = Math.round(6.8 * u);
        ctx.moveTo(best.x0, my - hh); ctx.lineTo(best.x0, my + hh); ctx.lineTo(best.x0 + best.w, my); ctx.closePath(); ctx.stroke();
      }
    });
    ctx.restore();
  };
  R.iconStroke = function (k, glyph) { return Math.max(1, Math.round(1.8 * Math.round(glyph * k) / 24)); };
  /* the play of a figure: a filled triangle 7 x 8, its centre of area on the middle of the disc, flat side on a whole
     device px, top and bottom mirrored; the stop a square of 6, its side of the parity of the disc so it is centred */
  R.figTri = function (ctx, k, w, h, playing, color) {
    var Wp = Math.round(w * k), Hp = Math.round(h * k), mx = Wp / 2, my = Hp / 2;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = color;
    function par(v, P) { var r = Math.round(v); return (r - P) % 2 ? (v > r ? r + 1 : r - 1) : r; }
    if (playing) { var sw = par(6 * k, Wp), sh = par(6 * k, Hp); ctx.fillRect((Wp - sw) / 2, (Hp - sh) / 2, sw, sh); ctx.restore(); return; }
    /* the width chosen of 7k and the whole device px around it so that the centre of area (a third of the width from
       the flat side) falls nearest the middle: under half a device px at every ratio (1.5: 10 px, 0.33 off) */
    var tw = 7 * k, x0 = Math.round(mx - tw / 3), th = par(8 * k, Hp), y0 = (Hp - th) / 2;
    [Math.floor(7 * k), Math.ceil(7 * k), 7 * k].forEach(function (w2) { var a = Math.round(mx - w2 / 3); if (Math.abs(a + w2 / 3 - mx) < Math.abs(x0 + tw / 3 - mx) - 1e-6) { tw = w2; x0 = a; } });
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + tw, my); ctx.lineTo(x0, Hp - y0); ctx.closePath(); ctx.fill();
    ctx.restore();
  };
  root.Regs = R;
})(window);

/* THE FAMILY OF BOARD 2 (controls_fix, 2026-12-16): one hand for every drawn regulator. Loaded after regs2.js, it
   adds the common measures and the light, and replaces the drawn controls of board 1 (stick, crank, selector, map)
   and adds the tape (straight and curved) and the quadrant.
   One language: fills only, no outline; a SEAT (a hole of the page fill, --surface-0) where something moves; a PLATE
   or a WELL in the fill of a resting control (--control); a BODY (knob, arm, grip, pin) a step lighter, lit by one
   light from the top left with Lambert plus a soft highlight, computed per device pixel or per gradient stop from
   the normal of the shape (sphere, dish, flat face with a bevel, cylinder), never a gradient by eye. One measure for
   the ticks (TICK: 3, 5, 7 px long, one device px wide below 200 %), one for a rail (RAIL 4), one index: the point
   6 x 4 in the accent of the wheel, the only accent of a control. Figures in the font of the site at --fs-xs, every
   NUMGAP px at most. Every continuous control: the smallest step a drag can make asks at least R.MINPX px of the hand,
   the whole travel at most about STROKE px; the pointer is captured, so a drag counts outside the control too. */
(function (R) {
  'use strict';
  var col = R.col, mix = R.mix, tk = R.tk, E = R.E, clamp = R.clamp, snapq = R.snapq, rr = R.rr, disc = R.disc, RAD = Math.PI / 180;
  /* tokens in px, cached: R.px lays out an element, a painter must never do that */
  var pxc = {}, px0 = R.px, FONT = null;
  R.px = function (n) { var v = pxc[n]; if (v === undefined) v = pxc[n] = px0(n); return v; };
  R.chip = function () { return { w: R.px('--chip-w'), h: R.px('--chip-h') }; };
  window.addEventListener('resize', function () { pxc = {}; FONT = null; }, true);
  /* ======================================================================= THE STYLE SHEET OF EVERY REGULATOR
     (board 3) one table, read by every painter and by the CSS of the board (custom properties written at load); no
     painter keeps a measure of its own. Lengths in CSS px. */
  var STYLE = R.STYLE = {
    NUM_SIZE: '--fs-xs',          /* the one size of every figure and letter of a regulator (the chips' size) */
    NUM_WEIGHT: 400,              /* one weight: the chosen value is told by its tone, never by bold */
    NUM_TONE: '--text-3',         /* a figure of a scale, a station not chosen */
    NUM_ON: '--text-1',           /* the figure of the chosen station */
    NUM_OUT: ['--text-4', 0.55],  /* a figure outside the reachable travel */
    GAP: 4,                       /* the least white between a figure and anything else: tick, edge, index, figure */
    TICK: [3, 5, 7],              /* unit, 5 units, 10 units */
    TICK_INK: [0.5, 0.75, 1],     /* their ink, of --text-4 */
    TICK_TONE: '--text-4',
    TICK_W: 1,                    /* in DEVICE px below 200 %, two at 200 % and over: always whole device px */
    RAIL: 4,                      /* a rail (the slot of the pins) */
    NEEDLE: 2.5,                  /* a needle, a link, a pointer arm */
    TIP: [6, 4],                  /* the index, in --accent: the point of the wheel */
    R_SEAT: 3, R_PLATE: 2,        /* corner radii of a seat (a window) and of what slides in it */
    ROUND: 50,                    /* the one diameter of the round regulators (stick, crank) */
    ARC_R: 230,                   /* the one radius of every curved scale: the curved tapes look alike whatever their range */
    LIGHT: [-0.5, -0.6, 0.62],    /* from the top left, toward the eye */
    LIP: 0.35,                    /* the lower lip of a seat: --control toward --control-hover */
    /* the lit materials: [dark end, light end] as [token, token, mix], ambient, highlight */
    TONE: {
      knob:  { dk: ['--control', '--surface-0', 0.2], lt: ['--control-hover', '--text-3', 0.46], amb: 0.22, spk: 0.32 },
      metal: { dk: ['--control', '--surface-0', 0.1], lt: ['--control-hover', '--text-3', 0.3], amb: 0.22, spk: 0.2 },
      well:  { dk: ['--surface-0', '--control', 0.15], lt: ['--control', '--control-hover', 0.5], amb: 0.3, spk: 0.06 },
      plate: { dk: ['--surface-0', '--control', 0.5], lt: ['--control', '--control-hover', 0.55], amb: 0.35, spk: 0.06 },
      tape:  { dk: ['--surface-0', '--control', 0.4], lt: ['--control', '--control-hover', 0.6], amb: 0.4, spk: 0.06 }
    }
  };
  var F = R.F = { TICK: STYLE.TICK, RAIL: STYLE.RAIL, TIP: STYLE.TIP, TIPZ: STYLE.TIP[1], NUMGAP: 40, STROKE: 480, GAP: STYLE.GAP };
  function font() { if (!FONT) FONT = STYLE.NUM_WEIGHT + ' ' + R.px(STYLE.NUM_SIZE) + 'px ' + getComputedStyle(document.body).fontFamily; return FONT; }
  function capH() { return 0.7 * R.px(STYLE.NUM_SIZE); }
  function tw(k) { return Math.max(1, Math.floor(k + 0.01)); }
  F.font = font; F.tw = tw;

  /* ---------------------------------------------------------------------------------------------- the light */
  function nrm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  var LD = nrm(STYLE.LIGHT), HV = nrm([LD[0], LD[1], LD[2] + 1]);
  /* the ends of a lit material: dk where the light does not reach, lt in full light */
  function tones(kind, look) {
    look = look || {};
    var t = STYLE.TONE[kind] || STYLE.TONE.tape, dk = mix(t.dk[0], t.dk[1], t.dk[2]), lt = mix(t.lt[0], t.lt[1], t.lt[2]), spk = t.spk, amb = t.amb;
    if (look.off) { lt = mix(dk, lt, 0.45); spk *= 0.2; }
    else if ((kind === 'knob' || kind === 'metal') && (look.hover || look.press)) lt = mix(lt, '--text-2', 0.18);
    return { dk: dk, lt: lt, sp: tk('--text-1'), spk: spk, amb: amb };
  }
  function shadeAt(T, n) {
    var d = n[0] * LD[0] + n[1] * LD[1] + n[2] * LD[2], h = n[0] * HV[0] + n[1] * HV[1] + n[2] * HV[2];
    var i = T.amb + (1 - T.amb) * (d > 0 ? d : 0), s = h > 0 ? Math.pow(h, 22) * T.spk : 0;
    return [T.dk[0] + (T.lt[0] - T.dk[0]) * i + T.sp[0] * s, T.dk[1] + (T.lt[1] - T.dk[1]) * i + T.sp[1] * s, T.dk[2] + (T.lt[2] - T.dk[2]) * i + T.sp[2] * s];
  }
  /* normals of a unit disc (u right, v down, z to the eye) */
  var N = {
    sphere: function (u, v) { return [u, v, Math.sqrt(Math.max(0, 1 - u * u - v * v))]; },
    dome: function (u, v) { return nrm([0.8 * u, 0.8 * v, Math.sqrt(Math.max(0.05, 1 - 0.64 * (u * u + v * v)))]); },
    dish: function (u, v) { var q = Math.hypot(u, v); return q > 0.9 ? nrm([u * 1.6, v * 1.6, 1]) : nrm([-0.5 * u, -0.5 * v, 1]); },
    flat: function (b) { return function (u, v) { var q = Math.hypot(u, v); if (q < 1 - b) return [0, 0, 1]; var t = Math.min(1, (q - 1 + b) / b) * 1.1; return nrm([u / q * t, v / q * t, 1]); }; },
    tilt: function (n0, b) { return function (u, v) { var q = Math.hypot(u, v); if (q < 1 - b) return n0; var t = Math.min(1, (q - 1 + b) / b) * 0.9; return nrm([n0[0] + u / q * t, n0[1] + v / q * t, n0[2]]); }; }
  };
  F.N = N; F.tones = tones;
  /* a lit ellipse (cx, cy, rx, ry in CSS px of the control), painted per device pixel, 4 x 4 samples on the edge */
  var TMP = document.createElement('canvas'), TX = TMP.getContext('2d');
  function litDisc(ctx, k, cx, cy, rx, ry, T, nf, alpha) {
    recDisc(cx, cy, Math.max(rx, ry));
    var X = cx * k, Y = cy * k, RX = rx * k, RY = ry * k;
    var x0 = Math.floor(X - RX) - 1, y0 = Math.floor(Y - RY) - 1, W = Math.ceil(X + RX) + 2 - x0, H = Math.ceil(Y + RY) + 2 - y0;
    if (W <= 0 || H <= 0 || RX <= 0 || RY <= 0) return;
    if (TMP.width < W || TMP.height < H) { TMP.width = Math.max(TMP.width, W); TMP.height = Math.max(TMP.height, H); }
    var img = TX.createImageData(W, H), d = img.data, e = 1.5 / Math.min(RX, RY), lo = (1 - e) * (1 - e), hi = (1 + e) * (1 + e), A = 255 * (alpha === undefined ? 1 : alpha);
    for (var py = 0; py < H; py++) for (var px = 0; px < W; px++) {
      var u = (x0 + px + 0.5 - X) / RX, v = (y0 + py + 0.5 - Y) / RY, q = u * u + v * v, cov = 1;
      if (q > hi) continue;
      if (q > lo) {
        cov = 0;
        for (var j = 0; j < 4; j++) for (var i = 0; i < 4; i++) { var a = (x0 + px + (i + 0.5) / 4 - X) / RX, b = (y0 + py + (j + 0.5) / 4 - Y) / RY; if (a * a + b * b <= 1) cov++; }
        if (!cov) continue; cov /= 16;
        var r = Math.sqrt(q); if (r > 0.999) { u /= r * 1.001; v /= r * 1.001; }
      }
      var c = shadeAt(T, nf(u, v)), o = 4 * (py * W + px);
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = A * cov;
    }
    TX.putImageData(img, 0, 0);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(TMP, 0, 0, W, H, x0, y0, W, H); ctx.restore();
  }
  F.litDisc = litDisc;
  /* the soft shadow a body throws on what it stands on: a Gaussian fall-off, offset away from the light */
  function shadow(ctx, cx, cy, r, a) {
    var g = ctx.createRadialGradient(cx + 1, cy + 1.4, 0, cx + 1, cy + 1.4, r * 1.45), s0 = tk('--surface-0');
    for (var i = 0; i <= 8; i++) { var t = i / 8; g.addColorStop(t, col(s0, (a || 0.7) * Math.exp(-3.2 * t * t) * (1 - t))); }
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx + 1, cy + 1.4, r * 1.45, 0, 2 * Math.PI); ctx.fill();
  }
  F.shadow = shadow;
  /* a bar (an arm, a needle, a link): a rounded stroke whose shade across it is that of a flattened cylinder */
  function bar(ctx, x1, y1, x2, y2, w, T, flat) {
    var L = Math.hypot(x2 - x1, y2 - y1) || 1, ax = -(y2 - y1) / L, ay = (x2 - x1) / L, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    var g = ctx.createLinearGradient(mx - ax * w / 2, my - ay * w / 2, mx + ax * w / 2, my + ay * w / 2), f = flat === undefined ? 0.75 : flat;
    for (var i = 0; i <= 12; i++) { var t = -1 + i / 6, s = t * (1 - f) + (Math.abs(t) > 0.7 ? Math.sign(t) * (Math.abs(t) - 0.7) / 0.3 * f : 0); g.addColorStop(i / 12, col(shadeAt(T, nrm([s * ax, s * ay, Math.sqrt(Math.max(0.02, 1 - s * s))])))); }
    ctx.strokeStyle = g; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    recSeg(x1, y1, x2, y2, w / 2);
  }
  F.bar = bar;
  /* the index: the point of the wheel, 6 x 4, apex at (x, y); ang the way the apex points (0 down, PI up, else any) */
  function tip(ctx, k, x, y, ang, off, free) {
    var w = F.TIP[0], h = F.TIP[1], c = col(off ? '--text-4' : '--accent');
    ctx.save(); ctx.fillStyle = c; ctx.beginPath();
    if (!ang || Math.abs(ang - Math.PI) < 1e-9) {
      var s = ang ? -1 : 1, X = free ? x * k : Math.round(x * k * 2) / 2, Y = Math.round(y * k), hw = w * k / 2, hh = Math.round(h * k);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.moveTo(X - hw, Y - s * hh); ctx.lineTo(X + hw, Y - s * hh); ctx.lineTo(X, Y);
    } else {
      ctx.translate(x, y); ctx.rotate(ang);
      ctx.moveTo(-w / 2, -h); ctx.lineTo(w / 2, -h); ctx.lineTo(0, 0);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
    var sa = Math.sin(ang || 0), ca = Math.cos(ang || 0), P = function (u, v) { return [x + u * ca - v * sa, y + u * sa + v * ca]; }, A = P(-w / 2, -h), B = P(w / 2, -h);
    recSeg(A[0], A[1], B[0], B[1]); recSeg(B[0], B[1], x, y); recSeg(x, y, A[0], A[1]);
  }
  F.tip = tip;
  /* a tick across x (vertical), on whole device px */
  /* free: a tick of a scale that moves with the value, placed where it is (antialiased) and never on the nearest pixel,
     so it runs smoothly instead of in pixel steps (regolatori 5) */
  function vtick(ctx, k, x, y0, y1, c, free) {
    var t = tw(k), X = free ? x * k - t / 2 : Math.round(x * k - t / 2);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = c; ctx.fillRect(X, Math.round(y0 * k), t, Math.round(y1 * k) - Math.round(y0 * k)); ctx.restore();
    recSeg((X + t / 2) / k, Math.round(y0 * k) / k, (X + t / 2) / k, Math.round(y1 * k) / k, t / 2 / k);
  }
  function rtick(ctx, k, cx, cy, a, r0, r1, c) {        /* radial, a clockwise from 12 o'clock, radians */
    var s = Math.sin(a), q = Math.cos(a);
    ctx.strokeStyle = c; ctx.lineWidth = tw(k) / k; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(cx + r0 * s, cy - r0 * q); ctx.lineTo(cx + r1 * s, cy - r1 * q); ctx.stroke();
    recSeg(cx + r0 * s, cy - r0 * q, cx + r1 * s, cy - r1 * q, tw(k) / k / 2);
  }
  /* board 3, measuring only: the record of a paint. Every figure's INK box (from the outlines of its glyphs, as the
     font draws them) and every other mark (ticks, edges, needles, the index, discs), in CSS px of the control. A
     figure with a scope (the label of the map, in its pill) is compared only with the marks of its scope. */
  F.rec = null;
  function recNum(b, sc) { if (F.rec) F.rec.push(['n', b, sc || '']); }
  function recSeg(x1, y1, x2, y2, hw, sc) { if (F.rec) F.rec.push(['s', [x1, y1, x2, y2, hw || 0], sc || '']); }
  function recDisc(x, y, r) { if (F.rec) F.rec.push(['d', [x, y, r], '']); }
  function recRect(x0, y0, x1, y1, sc) { recSeg(x0, y0, x1, y0, 0, sc); recSeg(x1, y0, x1, y1, 0, sc); recSeg(x1, y1, x0, y1, 0, sc); recSeg(x0, y1, x0, y0, 0, sc); }
  F.recSeg = recSeg; F.recDisc = recDisc; F.recRect = recRect;
  /* the ink box of a figure */
  function inkBox(ctx, t) {
    ctx.font = font(); var m = ctx.measureText(t);
    return { l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent };
  }
  /* THE one way a figure is written: its ink centred on (x, y), the pen on whole device px; returns the ink box */
  function fig(ctx, k, t, x, y, c, alpha, sc, free) {
    var b = inkBox(ctx, t), X = (x - (b.r - b.l) / 2), Y = (y + (b.a - b.d) / 2);
    if (!free) { X = Math.round(X * k) / k; Y = Math.round(Y * k) / k; }
    if (alpha === 0) return [X - b.l, Y - b.a, X + b.r, Y + b.d];
    ctx.fillStyle = c; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    var ga = ctx.globalAlpha; if (alpha != null) ctx.globalAlpha = ga * alpha; ctx.fillText(t, X, Y); ctx.globalAlpha = ga;
    var box = [X - b.l, Y - b.a, X + b.r, Y + b.d]; if (alpha == null || alpha > 0.05) recNum(box, sc); return box;
  }
  /* a figure set off a point along a unit direction: its ink starts GAP beyond the point */
  function figOff(ctx, k, t, ax, ay, ex, ey, c) {
    var b = inkBox(ctx, t), d = STYLE.GAP + Math.abs(ex) * b.w / 2 + Math.abs(ey) * b.h / 2;
    return fig(ctx, k, t, ax + ex * d, ay + ey * d, c);
  }
  function num(ctx, k, t, x, y, align, c, alpha) { return fig(ctx, k, t, x, y, c, alpha); }   /* y: the middle of the ink */
  F.fig = fig; F.figOff = figOff; F.inkBox = inkBox;
  F.vtick = vtick; F.rtick = rtick; F.num = num;
  var TA = STYLE.TICK_INK;
  function tickKind(u, mid, major) { var e = 1e-6; if (Math.abs(u / major - Math.round(u / major)) < e) return 2; if (mid && Math.abs(u / mid - Math.round(u / mid)) < e) return 1; return 0; }
  /* a seat cut into the column (surface-2): the hollow in the page fill, and its lower lip, which faces the light, one
     device px lighter all along the bottom (the same shape one device px lower, under it): without the lip a seat of
     #0D0D0F on #121216 is dark on dark and vanishes */
  function seat(ctx, k, x, y, w, h, r) {
    var X0 = E(x, k), Y0 = E(y, k), W = E(x + w, k) - X0, H = E(y + h, k) - Y0;
    ctx.fillStyle = col(mix('--control', '--control-hover', 0.35)); rr(ctx, X0, Y0 + 1 / k, W, H, r); ctx.fill();
    ctx.fillStyle = col('--surface-0'); rr(ctx, X0, Y0, W, H, r); ctx.fill();
  }
  F.seat = seat;
  /* a geared drag: dx (or the move along a tangent) in px to value, continuous (regolatori 5: the hand's own value,
     the scale and the model move at every pixel; only the figure on the line is rounded) */
  function geared(a, o, du, ev, fr) {
    var g = (ev && ev.shiftKey) ? o.gain / 4 : o.gain, f = fr();
    a.__pos = clamp(a.__pos + du * g, f[0], f[1]);
    a.set({ v: a.__pos });
  }
  /* a step of a key or a notch: on the grid of the fine change, counted from where the value is going, reached in a
     glide */
  function keysLinear(a, ev, o, fr) {
    var n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key], f = fr(), put = function (v) { a.glide('v', clamp(snapq(clamp(v, f[0], f[1]), o.fine), f[0], f[1])); };
    if (n) { put(a.goal('v') + n * o.fine * (ev.shiftKey ? 10 : 1)); return true; }
    if (ev.key === 'PageUp' || ev.key === 'PageDown') { put(a.goal('v') + (ev.key === 'PageUp' ? 1 : -1) * o.step); return true; }
    if (ev.key === 'Home' || ev.key === 'End') { put(ev.key === 'Home' ? f[0] : f[1]); return true; }
    return false;
  }

  /* ============================================================================= THE TAPE (straight and curved)
     A scale that runs under a fixed index; the hand takes the scale and the number under the finger stays under the
     finger (o.pxu px of scale and of hand per unit). Straight: a linear travel (platform Z). Curved: a goniometer,
     the band bent on a disc of radius ARC (an angle reads as an angle: IMTOP tilt, platform joints).
     regolatori 6 (2026-12-16, Federico: «i finecorsa ... sono troppo spessi e poi terminano e diventano neri nei fine
     corsa: questo è inaccettabile»): a THIN band as the wheel of the guide, BAND px tall in a seat one px wider all
     round, as wide as a chip, the point in the accent above it, its apex on the top edge of the band. Inside the band
     only the ticks (three lengths); the figures under the band on the fill of the column, no box, centred on their
     tick (following the arc when curved), fading near the two sides, never cut. The band never ends: one material over
     its whole width at every value; past a stop the ticks go on, faint and without figures, and the stop itself is a
     tick of the whole height, lighter, which comes to rest exactly under the point. A stop of the moment (what the
     other axes leave free, o.free) is drawn the same way, and the figures past it fade out. */
  var TB = STYLE.TAPE = { BAND: 8, SEAT: 1, TICK: [3, 4.5, 6], OUT: 0.35, FADE: 6, STOP: '--text-3' };
  R.tape = function (host, o) {
    var curved = !!o.curved;
    o.gain = -1 / o.pxu;                                 /* drag right: the scale goes right, smaller under the index */
    /* a page may give the arc its own radius (data-arc-r): the platform's joints, flatter so the column fits */
    var ARC = o.arcR || STYLE.ARC_R, yb = STYLE.TIP[1], B = TB.BAND, SE = TB.SEAT;
    function nh() { return inkBox(TX, '0').h; }
    /* the radius of the centre of a figure's ink at the angle a of its tick: GAP below the seat along that radius */
    function rFig(a) { return ARC - B - SE - (STYLE.GAP + nh() / 2) / Math.cos(a); }
    /* the height: straight, the seat, GAP, the figures; curved, down to the lowest ink a figure shows (the narrowest
       one, as far out as it goes before it is a third faded), or the ends of the seat, whichever is lower */
    function size() { var r = raw(); return [r[0], Math.ceil(r[1] + 0.5)]; }
    function raw() {
      var c = R.chip(), w = c.w, h;
      if (!curved) h = yb + B + SE + STYLE.GAP + nh();
      else {
        var cy = yb + ARC, xm = w / 2 - STYLE.GAP - 0.3 * TB.FADE - inkBox(TX, '0').w / 2, a = Math.asin(Math.min(1, xm / ARC)), r = rFig(a), it;
        for (it = 0; it < 4; it++) { a = Math.asin(Math.min(1, xm / r)); r = rFig(a); }   /* the figure whose ink is a third faded */
        var al = Math.asin((w / 2) / (ARC + SE));
        h = Math.max(cy - r * Math.cos(a) + nh() / 2, cy - (ARC - B - SE) * Math.cos(al) + 1);
      }
      return [w, h];
    }
    function fr() { return o.free ? o.free() : [o.lo, o.hi]; }
    function paint(ctx, k, S, w, h) {
      var L = S.L, xc = w / 2, f = fr(), v = S.v, T = tones('tape', L), i, Rc = ARC, AU = o.pxu / Rc, cy = yb + Rc;
      if (L.hover || L.press) T.lt = mix(T.lt, '--control-hover', 0.5);
      var bandC = col(T.lt), lit = col(mix(T.lt, '--text-4', 0.22)), shade = col(mix(T.lt, '--surface-0', 0.25)), lw1 = 1 / k;
      var lip = col(mix('--control', '--control-hover', 0.35)), s0 = col('--surface-0'), ac = 0;
      /* the seat, its lower lip, the band */
      if (curved) {
        var al = Math.asin((w / 2) / (Rc + SE));
        ac = Math.asin((w / 2 - SE) / Rc);
        var sector = function (r0, r1, a, dy) { ctx.beginPath(); ctx.arc(xc, cy + (dy || 0), r0, -Math.PI / 2 - a, -Math.PI / 2 + a); ctx.arc(xc, cy + (dy || 0), r1, -Math.PI / 2 + a, -Math.PI / 2 - a, true); ctx.closePath(); };
        ctx.fillStyle = lip; sector(Rc + SE, Rc - B - SE, al, lw1); ctx.fill();
        ctx.fillStyle = s0; sector(Rc + SE, Rc - B - SE, al); ctx.fill();
        ctx.save(); sector(Rc, Rc - B, ac); ctx.clip();
        ctx.fillStyle = bandC; ctx.fillRect(0, 0, w, h);
        ctx.lineWidth = lw1;
        ctx.strokeStyle = lit; ctx.beginPath(); ctx.arc(xc, cy, Rc - lw1 / 2, -Math.PI / 2 - ac, -Math.PI / 2 + ac); ctx.stroke();
        ctx.strokeStyle = shade; ctx.beginPath(); ctx.arc(xc, cy, Rc - B + lw1 / 2, -Math.PI / 2 - ac, -Math.PI / 2 + ac); ctx.stroke();
        if (F.rec) [Rc + SE, Rc - B - SE].forEach(function (r0) { for (var j = 0; j < 24; j++) { var t0 = -al + 2 * al * j / 24, t1 = -al + 2 * al * (j + 1) / 24; recSeg(xc + r0 * Math.sin(t0), cy - r0 * Math.cos(t0), xc + r0 * Math.sin(t1), cy - r0 * Math.cos(t1)); } });
      } else {
        seat(ctx, k, 0, yb - SE, w, B + 2 * SE, STYLE.R_SEAT);
        recRect(0, yb - SE, w, yb + B + SE);
        var X0 = E(SE, k), X1 = E(w - SE, k), Y0 = E(yb, k), Y1 = E(yb + B, k);
        ctx.save(); rr(ctx, X0, Y0, X1 - X0, Y1 - Y0, 1.5); ctx.clip();
        ctx.fillStyle = bandC; ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
        ctx.fillStyle = lit; ctx.fillRect(X0, Y0, X1 - X0, lw1);
        ctx.fillStyle = shade; ctx.fillRect(X0, Y1 - lw1, X1 - X0, lw1);
      }
      /* the ticks over the whole window, past the stops too (faint there); the stops of now a tick of the whole band */
      var c4 = tk(STYLE.TICK_TONE), offK = L.off ? 0.6 : 1, half = (w / 2 + 2) / o.pxu;
      var i0 = Math.ceil((v - half) / o.minor - 1e-9), i1 = Math.floor((v + half) / o.minor + 1e-9);
      function tickAt(u, len, c) {
        if (curved) rtick(ctx, k, xc, cy, (u - v) * AU, Rc, Rc - len, c);
        else vtick(ctx, k, xc + (u - v) * o.pxu, yb, yb + len, c, true);
      }
      for (i = i0; i <= i1; i++) {
        var u = i * o.minor, kd = tickKind(u, o.mid, o.major), out = u < f[0] - 1e-9 || u > f[1] + 1e-9;
        if (Math.abs(u - f[0]) < 1e-9 || Math.abs(u - f[1]) < 1e-9) continue;
        tickAt(u, TB.TICK[kd], col(c4, TA[kd] * (out ? TB.OUT : 1) * offK));
      }
      var stopC = col(L.off ? '--text-4' : TB.STOP);
      [f[0], f[1]].forEach(function (s) { if (Math.abs(s - v) <= half) tickAt(s, B, stopC); });
      ctx.restore();
      /* the figures under the band, on the fill of the column: only on the mechanical scale, fading past a stop of the
         moment and near the two sides of the control */
      var j0 = Math.ceil((Math.max(o.lo, v - half - 1) - 1e-9) / o.every), j1 = Math.floor((Math.min(o.hi, v + half + 1) + 1e-9) / o.every);
      ctx.font = font();
      for (i = j0; i <= j1; i++) {
        var uu = i * o.every, a = (uu - v) * AU, tx = o.lab ? o.lab(uu) : String(Math.round(uu)), bx = inkBox(ctx, tx), p;
        if (curved) { var r = rFig(a); p = [xc + r * Math.sin(a), cy - r * Math.cos(a)]; }
        else p = [xc + (uu - v) * o.pxu, yb + B + SE + STYLE.GAP + nh() / 2];
        var ge = Math.min(p[0] - bx.w / 2, w - (p[0] + bx.w / 2));
        var past = uu < f[0] ? (f[0] - uu) * o.pxu : uu > f[1] ? (uu - f[1]) * o.pxu : 0;
        var fa = clamp((ge - STYLE.GAP) / TB.FADE, 0, 1) * clamp(1 - past / 8, 0, 1) * offK;
        if (fa <= 0) continue;
        fig(ctx, k, tx, p[0], p[1], col(STYLE.NUM_TONE), fa, '', true);
      }
      tip(ctx, k, xc, yb, 0, L.off);
      if (L.kbd) R.ringR(ctx, 0, 0, w, h, 4, k);
    }
    var api = R.Drawn(host, { cls: curved ? 'rg-tape is-curved' : 'rg-tape', label: o.label, role: 'slider', size: size, paint: paint, state: { v: o.v }, touch: 'pan-y',
      ends: function (S) { var f = fr(); return S.v <= f[0] + 1e-9 ? -1 : S.v >= f[1] - 1e-9 ? 1 : 0; },
      aria: function (S) { return { now: S.v, min: fr()[0], max: fr()[1], text: o.fmt(S.v) }; },
      down: function (a, ev) { a.__x = ev.clientX; a.__pos = a.S.v; a.__v0 = a.S.v; },
      move: function (a, ev) { var dx = ev.clientX - a.__x; if (!dx) return; a.__x = ev.clientX; geared(a, o, dx, ev, fr); },
      keys: function (a, ev) { return keysLinear(a, ev, o, fr); },
      notch: function (a, n, sh) { var f = fr(); a.glide('v', clamp(snapq(a.goal('v') + n * o.fine * (sh ? 10 : 1), o.fine), f[0], f[1])); },
      dbl: function (a) { a.glide('v', o.home); }
    });
    /* the rhythm of the column is counted from the ink (--ink-b of slant.css): the white the canvas keeps below the
       lowest ink it can show, which the tape knows (on the arc, a figure out on a side) */
    function inkB() { host.style.setProperty('--ink-b', Math.max(0, size()[1] - raw()[1]).toFixed(2) + 'px'); }
    inkB();
    window.addEventListener('resize', inkB);
    return api;
  };

  /* ===================================================================================================== THE STICK
     Two axes of position. The pose is a function of where the hand is only: o.G px of hand per degree of tilt in
     every direction, the rim is the real stop of that direction (o.lim), let go it comes back in BACK ms (the one
     animation of the family). A: a round well, the knob a sphere; the rim is the stop. B: the well is the shape of the
     real stops (14 to 55 degrees with the direction), rings every 10 degrees, a smaller knob. State: x, y, the share
     of the stop (as board 1). */
  R.stick = function (host, o) {
    o = o || {};
    var BACK = 130, back = null, raf = 0, G = o.G || 2, MAX = o.max || 55.5;
    function size() { var c = R.chip(); return [3 * c.h, STYLE.ROUND + 2]; }
    function lim(th) { return o.lim ? o.lim(th) : MAX; }
    function paint(ctx, k, S, w, h) {
      var c = R.chip(), cx = w / 2, cy = h / 2, L = S.L, r = STYLE.ROUND / 2, d = Math.min(1, Math.hypot(S.x, S.y)), th = Math.atan2(S.y, S.x), t = d * lim(th / RAD), kx, ky, rk;
      {
        litDisc(ctx, k, cx, cy, r, r, tones('well', L), N.dish);
        rk = c.h / 2; var T = r - rk - 1.5;
        if (d > 0.999 && !L.off) {
          ctx.strokeStyle = col(mix('--control-hover', '--text-4', 0.35)); ctx.lineWidth = 1.5; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(cx, cy, r - 1.2, -th - 0.5, -th + 0.5); ctx.stroke();
        }
        kx = cx + d * T * Math.cos(th); ky = cy - d * T * Math.sin(th);
      }
      shadow(ctx, kx, ky, rk, 0.75);
      litDisc(ctx, k, kx, ky, rk, rk, tones('knob', L), N.dome);
      disc(ctx, kx, ky, 1.75, col(L.off ? '--text-4' : '--accent'));
      if (L.kbd) R.ring(ctx, cx, cy, w / 2, k);
    }
    function pose(hx, hy) {                               /* hand vector (px, y up) to the state */
      var th = Math.atan2(hy, hx), m = lim(th / RAD), t = Math.min(Math.hypot(hx, hy) / G, m), d = m ? t / m : 0;
      return { x: d * Math.cos(th), y: d * Math.sin(th) };
    }
    var api = R.Drawn(host, { cls: 'rg-stick', label: o.label, role: 'group', size: size, paint: paint, state: { x: 0, y: 0 }, touch: 'none',
      aria: function (S) { return { text: o.text ? o.text(S) : '' }; },
      down: function (a, ev) {
        stopBack();
        var d = Math.hypot(a.S.x, a.S.y), th = Math.atan2(a.S.y, a.S.x), m = lim(th / RAD) * G * d;   /* taken where it is */
        a.__o = [ev.clientX - m * Math.cos(th), ev.clientY + m * Math.sin(th)];
      },
      move: function (a, ev) { a.set(pose(ev.clientX - a.__o[0], -(ev.clientY - a.__o[1]))); },
      up: function (a) { letGo(a); },
      keys: function (a, ev) {
        var A = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
        if (!A) return false;
        var busy = kg && kg.busy(), b0 = busy ? kTo : [a.S.x, a.S.y];
        stopBack();
        var s = ev.shiftKey ? 0.25 : 1, x = A[0] ? A[0] * s : b0[0], y = A[1] ? A[1] * s : b0[1], d = Math.hypot(x, y);
        if (d > 1) { x /= d; y /= d; }
        if (busy && Math.abs(kTo[0] - x) < 1e-9 && Math.abs(kTo[1] - y) < 1e-9) return true;    /* the key held: on its way */
        keyGo(a, x, y);
        return true;
      }
    });
    api.el.addEventListener('keyup', function (ev) { if (/^Arrow/.test(ev.key)) letGo(api); });
    /* regolatori 5: an arrow takes the knob to the rim in a glide of R.GLIDE (both axes in one step, one pose a frame),
       never a jump */
    var kg = null, kFrom = [0, 0], kTo = [0, 0], ku = 1;
    function keyGo(a, x, y) {
      kFrom = [a.S.x, a.S.y]; kTo = [x, y]; ku = 0;
      if (!kg) kg = R.glider(function (u) { ku = u; a.set({ x: kFrom[0] + (kTo[0] - kFrom[0]) * u, y: kFrom[1] + (kTo[1] - kFrom[1]) * u }); }, function () { return ku; });
      kg.go(1);
    }
    function stopBack() { back = null; if (raf) cancelAnimationFrame(raf); raf = 0; if (kg) kg.stop(); }
    function letGo(a) {
      if (kg) kg.stop();
      if (!a.S.x && !a.S.y) return;
      back = { x: a.S.x, y: a.S.y, t0: performance.now() };
      raf = requestAnimationFrame(function step() {
        raf = 0; if (!back) return;
        var s = Math.min(1, (performance.now() - back.t0) / BACK), e = 1 - Math.pow(1 - s, 3);
        a.set({ x: back.x * (1 - e), y: back.y * (1 - e) });
        if (s < 1) raf = requestAnimationFrame(step); else back = null;
      });
    }
    return api;
  };

  /* ===================================================================================================== THE CRANK
     The crank of the bench at its proportions (bench.glb: handle radius 45 mm, grip 19 mm across and 36 long, arm
     ends 9 mm round, pulley 16 mm), on a disc that turns with it and carries 24 ticks (the arrow step, 15 degrees)
     read under the fixed point. Turned by the hand around the hub, endless both ways: one turn of the hand, one turn.
     A: seen from the front. B: from above at 30 degrees, the grip standing on the arm. Value in turns. */
  R.crank = function (host, o) {
    var RY = 1;
    function size() { var c = R.chip(); return [3 * c.h, STYLE.TIP[1] + 1 + STYLE.ROUND + 1]; }
    function geo(w, h) {
      var R0 = STYLE.ROUND / 2; return { cx: w / 2, cy: STYLE.TIP[1] + 1 + R0, R: R0, s: (R0 - 1.5) / 54.5, ry: 1 };
    }
    function paint(ctx, k, S, w, h) {
      var g = geo(w, h), L = S.L, a = S.v * 2 * Math.PI, cx = g.cx, cy = g.cy, s = g.s, i;
      var hr = 45 * s, gx = cx + hr * Math.sin(a), gy = cy - hr * Math.cos(a) * g.ry;
      {
        shadow(ctx, cx, cy, g.R, 0.5);
        litDisc(ctx, k, cx, cy, g.R, g.R, tones('plate', L), N.flat(0.1));
        for (i = 0; i < 24; i++) { var kd = i % 6 ? 0 : 1; rtick(ctx, k, cx, cy, a + i * 15 * RAD, g.R - 1.5, g.R - 1.5 - F.TICK[kd], col('--text-4', TA[kd])); }
        litDisc(ctx, k, cx, cy, 8 * s + 1, 8 * s + 1, tones('metal', L), N.flat(0.35));
        shadow(ctx, (cx + gx) / 2, (cy + gy) / 2, 6, 0.35);
        bar(ctx, cx, cy, gx, gy, 18 * s, tones('metal', L), 0.8);
        litDisc(ctx, k, cx, cy, 4 * s + 0.6, 4 * s + 0.6, tones('knob', L), N.sphere);
        shadow(ctx, gx, gy, 9.5 * s, 0.8);
        litDisc(ctx, k, gx, gy, 9.5 * s, 9.5 * s, tones('knob', L), N.flat(0.45));
        tip(ctx, k, cx, cy - g.R, 0, L.off);
      }
      if (L.kbd) R.ring(ctx, w / 2, h / 2, w / 2, k);
    }
    function ang(p) { var z = size(), g = geo(z[0], z[1]); return Math.atan2(p[0] - g.cx, -(p[1] - g.cy) / g.ry) / RAD; }
    var HUB = 6;
    function near(p) { var z = size(), g = geo(z[0], z[1]); return Math.hypot(p[0] - g.cx, (p[1] - g.cy) / g.ry) < HUB; }
    var api = R.Drawn(host, { cls: 'rg-crank', label: o.label, role: 'slider', size: size, paint: paint, state: { v: o.v || 0 }, touch: 'none',
      aria: function (S) { return { now: +S.v.toFixed(3), text: o.fmt(S.v) }; },
      /* regolatori 5: the angle of the hand is taken only once the hand is HUB px off the hub (near it the angle is
         noise): a press near the middle, then a move out, turns nothing until the hand goes round */
      down: function (a, ev, p) { a.__th = near(p) ? null : ang(p); },
      move: function (a, ev, p) {
        if (near(p)) { a.__th = null; return; }
        var th = ang(p);
        if (a.__th === null) { a.__th = th; return; }
        var d = th - a.__th; a.__th = th;
        while (d > 180) d -= 360; while (d < -180) d += 360;
        if (d) a.set({ v: a.S.v + d / 360 * (ev.shiftKey ? 0.25 : 1) });
      },
      keys: function (a, ev) {
        var n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key];
        if (n) { a.glide('v', Math.round((a.goal('v') + n / 24) * 24) / 24); return true; }
        if (ev.key === 'PageUp' || ev.key === 'PageDown') { a.glide('v', a.goal('v') + (ev.key === 'PageUp' ? 1 : -1)); return true; }
        return false;
      },
      notch: function (a, n) { a.glide('v', Math.round((a.goal('v') + n / 24) * 24) / 24); }
    });
    return api;
  };

  /* ===================================================================================== THE SELECTOR OF POSITIONS
     A: the positions on their true arc: a raised band with a hole at every position, a pin in the chosen hole, the
     link from the pivot to the pin, the point outside the band on the chosen one. B: a rotary switch: a knob, its
     positions around it (true angles when they are at least 20 degrees apart, else 30 degrees apart), the point on
     its rim. Press a position, or drag: STATION px of hand along the arc a position (A), or turn the knob (B). */
  R.selector = function (host, o) {
    var STATION = 24, st = o.stations, NST = st.length, FAR = o.pivot === 'far', api = null;
    function size() { var c = R.chip(); return [c.w, o.rows * c.h]; }
    function dirOf(a) { var t = (o.base + o.dir * a) * RAD; return [Math.cos(t), -Math.sin(t)]; }
    /* regolatori 5 (2026-12-16, Federico: «devo poter regolare tutte le posizioni e si devono vedere tutti i buchi»):
       'far', the pivot out of the control, only the band of the arc drawn, as large as the control allows, so every
       hole at its true angle is a hole of its own; the largest radius whose band and figures fit, computed once */
    var FIT = null;
    function rOutOf(r) { return FAR ? r + 4.5 : r + 5.5 + STYLE.TIP[1] + 0.5; }
    function fitFar(ctx, w, h) {
      if (FIT && FIT.w === w && FIT.h === h) return FIT;
      var M = 2, a0 = st[0][0], a1 = st[NST - 1][0], out = null, r, i, j;
      for (r = 600; r >= 20 && !out; r -= 1) {
        var bb = [1e9, 1e9, -1e9, -1e9], ex = 6 / r / RAD;
        var add = function (x, y, rx, ry) { bb[0] = Math.min(bb[0], x - rx); bb[1] = Math.min(bb[1], y - ry); bb[2] = Math.max(bb[2], x + rx); bb[3] = Math.max(bb[3], y + ry); };
        for (j = 0; j <= 32; j++) { var e = dirOf(a0 - ex + (a1 - a0 + 2 * ex) * j / 32); add(e[0] * r, e[1] * r, 4.5, 4.5); }
        RAY = null;
        var g0 = { cx: 0, cy: 0, r: r }, rr = ray(ctx, g0);
        for (i = 0; i < NST; i++) {
          if (!st[i][1]) continue;
          var e2 = dirOf(st[i][0]), b = inkBox(ctx, st[i][1]), d = rOutOf(r) + rr + entry(ctx, st[i][1], e2);
          add(e2[0] * d, e2[1] * d, b.w / 2, b.h / 2);
        }
        if (bb[2] - bb[0] <= w - 2 * M && bb[3] - bb[1] <= h - 2 * M)
          out = { w: w, h: h, r: r, cx: M - bb[0] + (w - 2 * M - (bb[2] - bb[0])) / 2, cy: M - bb[1] + (h - 2 * M - (bb[3] - bb[1])) / 2 };
      }
      RAY = null;
      FIT = out || { w: w, h: h, r: 20, cx: 10, cy: 10 };
      return FIT;
    }
    function geo(w, h) {
      if (FAR) return FIT && FIT.w === w && FIT.h === h ? FIT : { cx: 10, cy: 10, r: Math.min(w, h) };
      return o.pivot === 'tl' ? { cx: 14, cy: 9, r: Math.min(w - 46, h - 38) } : { cx: 10, cy: h - 15, r: Math.min(w - 52, (h - 32) / 0.94) };
    }
    /* the distance from the centre of a figure's ink to where the ray from the pivot enters it */
    function entry(ctx, t, e) { var b = inkBox(ctx, t), ax = Math.abs(e[0]) > 1e-6 ? b.w / 2 / Math.abs(e[0]) : 1e9, ay = Math.abs(e[1]) > 1e-6 ? b.h / 2 / Math.abs(e[1]) : 1e9; return Math.min(ax, ay); }
    /* the one gap along the ray, the same for every figure: the least that keeps every figure GAP from the band and
       from the index standing on its own hole (the base corners of the point reach sideways) */
    var RAY = null;
    function ray(ctx, g) {
      if (RAY !== null) return RAY;
      var G = STYLE.GAP, rOut = rOutOf(g.r), need = G;
      for (var i = 0; i < NST; i++) {
        if (!st[i][1]) continue;
        var e = dirOf(st[i][0]), b = inkBox(ctx, st[i][1]), p = [-e[1], e[0]], s = G;
        var pts = (FAR ? [[rOut, 0], [g.r, -4.5], [g.r, 4.5]] : [[g.r + 5.5, 0], [rOut, -STYLE.TIP[0] / 2], [rOut, STYLE.TIP[0] / 2]]).map(function (q) { return [e[0] * q[0] + p[0] * q[1], e[1] * q[0] + p[1] * q[1]]; });
        for (var it = 0; it < 80; it++, s += 0.25) {
          var d = rOut + s + entry(ctx, st[i][1], e), cx = e[0] * d, cy = e[1] * d, m = 1e9;
          pts.forEach(function (q) { var dx = Math.max(Math.abs(q[0] - cx) - b.w / 2, 0), dy = Math.max(Math.abs(q[1] - cy) - b.h / 2, 0); m = Math.min(m, Math.hypot(dx, dy)); });
          var nx = Math.max(Math.abs(cx) - b.w / 2, 0), ny = Math.max(Math.abs(cy) - b.h / 2, 0);    /* the nearest ink to the pivot */
          if (m >= G && Math.hypot(nx, ny) - (g.r + 4.5) >= G - 1e-9) break;
        }
        need = Math.max(need, s);
      }
      RAY = need;
      return RAY;
    }
    /* the station the pointer is at: by its direction from the pivot (the nearest hole to the finger, however dense) */
    function aim(p) {
      var z = size(), g = geo(z[0], z[1]), dx = p[0] - g.cx, dy = p[1] - g.cy, l = Math.hypot(dx, dy) || 1, best = 0, bd = -2;
      for (var q = 0; q < NST; q++) { var e = dirOf(st[q][0]), d = (dx * e[0] + dy * e[1]) / l; if (d > bd) { bd = d; best = q; } }
      return best;
    }
    /* regolatori 6: the link as long as it can be with both its ends inside the control at every hole (at 50 degrees it
       ran out of the top edge and was cut), at most 26 px */
    function linkLen(g, w, h) {
      if (g.lk !== undefined) return g.lk;
      var m = 1.5, L = Math.min(26, g.r * 0.4);
      for (var i = 0; i < NST; i++) {
        var e = dirOf(st[i][0]), x = g.cx + e[0] * g.r, y = g.cy + e[1] * g.r;
        if (e[0] > 1e-9) L = Math.min(L, (x - m) / e[0]); else if (e[0] < -1e-9) L = Math.min(L, (w - m - x) / -e[0]);
        if (e[1] > 1e-9) L = Math.min(L, (y - m) / e[1]); else if (e[1] < -1e-9) L = Math.min(L, (h - m - y) / -e[1]);
      }
      g.lk = Math.max(6, L);
      return g.lk;
    }
    /* the angle the pin is drawn at: on its way while it glides to a new hole, else on the chosen one */
    function shownAng(S) { return api && api.gliding('a') && typeof S.a === 'number' ? S.a : st[S.i][0]; }
    function paint(ctx, k, S, w, h) {
      var g = FAR ? fitFar(ctx, w, h) : geo(w, h), L = S.L, i, c4 = tk('--text-4');
      ctx.font = font();
      {
        var a0 = st[0][0], a1 = st[NST - 1][0], t0 = -(o.base + o.dir * a0) * RAD, t1 = -(o.base + o.dir * a1) * RAD, ex = 6 / g.r;
        ctx.strokeStyle = col(shadeAt(tones('plate', L), [0, 0, 1])); ctx.lineWidth = 9; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(g.cx, g.cy, g.r, Math.min(t0, t1) - ex, Math.max(t0, t1) + ex); ctx.stroke();
        if (F.rec) for (var j = 0; j < 24; j++) { var q0 = Math.min(t0, t1) - ex + (Math.abs(t1 - t0) + 2 * ex) * j / 24, q1 = Math.min(t0, t1) - ex + (Math.abs(t1 - t0) + 2 * ex) * (j + 1) / 24; recSeg(g.cx + g.r * Math.cos(q0), g.cy + g.r * Math.sin(q0), g.cx + g.r * Math.cos(q1), g.cy + g.r * Math.sin(q1), 4.5); }
        for (i = 0; i < NST; i++) {
          var e = dirOf(st[i][0]), x = g.cx + e[0] * g.r, y = g.cy + e[1] * g.r;
          if (FAR && i === S.i) { disc(ctx, x, y, 3.7, col(L.off ? '--text-4' : '--accent')); continue; }
          if (FAR) {
            /* regolatori 5 (coordinator, 2026-12-16: «si devono vedere tutti i buchi»): each hole a dark well with a
               light rim, at least 3:1 on the band at DPR 1 and 1.5; the chosen one the only accent */
            ctx.strokeStyle = col(S.hv === i && !L.off ? '--text-2' : '--text-4'); ctx.lineWidth = 1.5;
            disc(ctx, x, y, 3.1, col('--surface-0'));
            ctx.beginPath(); ctx.arc(x, y, 3.1, 0, 2 * Math.PI); ctx.stroke();
            continue;
          }
          litDisc(ctx, k, x, y, FAR ? 2.6 : 2.4, FAR ? 2.6 : 2.4, { dk: tk('--surface-0'), lt: mix('--surface-0', '--control', 0.6), sp: tk('--text-1'), spk: 0, amb: 0.2 }, N.dish);
          if (S.hv === i && i !== S.i && !L.off) disc(ctx, x, y, FAR ? 2.6 : 2.4, col('--text-4', 0.5));
        }
        var d = dirOf(FAR ? shownAng(S) : st[S.i][0]), px = g.cx + d[0] * g.r, py = g.cy + d[1] * g.r;
        if (FAR) {
          /* the selector: its arm from inside the arc to the pin, the pin smaller than the hole, the hole's accent round it */
          var ri = g.r - linkLen(g, w, h);
          bar(ctx, g.cx + d[0] * ri, g.cy + d[1] * ri, px, py, 2.5, tones('metal', L), 0.4);
          shadow(ctx, px, py, 2.2, 0.7); litDisc(ctx, k, px, py, 2.2, 2.2, tones('knob', L), N.sphere);
        } else {
          bar(ctx, g.cx, g.cy, px, py, 2.5, tones('metal', L), 0.4);
          shadow(ctx, g.cx, g.cy, 4, 0.6); litDisc(ctx, k, g.cx, g.cy, 4, 4, tones('knob', L), N.sphere);
          shadow(ctx, px, py, 3.6, 0.7); litDisc(ctx, k, px, py, 3.6, 3.6, tones('knob', L), N.sphere);
          tip(ctx, k, px + d[0] * 5.5, py + d[1] * 5.5, Math.atan2(d[0], -d[1]), L.off);
        }
        /* the figures: all on one circle, set off GAP beyond the outer end of the index (the farthest mark) */
        var rOut = rOutOf(g.r);
        for (i = 0; i < NST; i++) {
          if (!st[i][1]) continue;
          var e2 = dirOf(st[i][0]), on = i === S.i;
          /* board 3 (2026-12-16): every figure the same distance from the arc along its radius: the ray from the pivot
             enters its ink GAP beyond the outer end of the index, whatever the direction */
          var d2 = rOut + ray(ctx, g) + entry(ctx, st[i][1], e2);
          fig(ctx, k, st[i][1], g.cx + e2[0] * d2, g.cy + e2[1] * d2, col(on ? STYLE.NUM_ON : STYLE.NUM_TONE));
        }
      }
      if (L.kbd) R.ringR(ctx, 0, 0, w, h, 4, k);
    }
    function nearest(p) {
      var z = size(), g = geo(z[0], z[1]), best = 0, bd = 1e9;
      for (var i = 0; i < NST; i++) { var e = dirOf(st[i][0]), r = g.r; var d = Math.hypot(p[0] - g.cx - e[0] * r, p[1] - g.cy - e[1] * r); if (d < bd) { bd = d; best = i; } }
      return [best, bd];
    }
    /* a new hole: chosen at once (the field, the page), the pin drawn gliding there from where it is shown */
    function pick(a, i) {
      if (i === a.S.i) return;
      if (FAR) { a.S.a = shownAng(a.S); a.set({ i: i }); a.glide('a', st[i][0]); }
      else a.set({ i: i });
    }
    api = R.Drawn(host, { cls: 'rg-sel', label: o.label, role: 'slider', size: size, paint: paint, state: { i: o.i || 0, hv: -1, a: st[o.i || 0][0] }, touch: 'none', keepGlide: FAR,
      ends: function (S) { return S.i === 0 ? -1 : S.i === NST - 1 ? 1 : 0; },
      aria: function (S) { return { now: S.i + 1, min: 1, max: NST, text: o.fmt(S.i) }; },
      down: function (a, ev, p) {
        pick(a, aim(p));                               /* board 3: the hole the finger points at from the pivot, at once */
      },
      move: function (a, ev, p) {
        pick(a, aim(p));
      },
      keys: function (a, ev) {
        var n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key];
        if (n) { pick(a, clamp(a.S.i + n, 0, NST - 1)); return true; }
        if (ev.key === 'Home' || ev.key === 'End') { pick(a, ev.key === 'Home' ? 0 : NST - 1); return true; }
        return false;
      },
      notch: function (a, n) { pick(a, clamp(a.S.i + (n > 0 ? 1 : -1), 0, NST - 1)); }
    });
    api.el.addEventListener('pointermove', function (ev) { if (ev.buttons) return; var r = api.el.getBoundingClientRect(), p = [ev.clientX - r.left, ev.clientY - r.top], n = nearest(p); api.set({ hv: n[1] <= (FAR ? 7 : 12) ? n[0] : -1 }, true); });
    api.el.addEventListener('pointerleave', function () { api.set({ hv: -1 }, true); });
    return api;
  };

  /* ================================================================================================= THE POINT MAP
     The plan of the artifact from its CAD (the top view of the figure «Order of the picked points», same way up as
     the window), its 39 divots. The point nearest the pointer is the one a press picks: it grows and shows its name
     before the press. The chosen one: a light bead with the point above it. Arrows: the previous and the next in the
     order of the protocol. A: the plate flat. B: the plate in relief, each surface lit by its own normal (the
     tilted plane, the convex and the concave caps), the divots as lit pits. */
  R.map = function (host, o) {
    var D = o.data, GN = { ref: 'Reference', hor: 'Horizontal', til: 'Tilted', cvx: 'Convex', ccv: 'Concave' };
    var paths = D.paths.map(function (p) { return [p[0], new Path2D(p[1])]; });
    function size() { var w = R.chip().w; return [w, w]; }
    function tf(w) { var b = D.box, s = (w - 10) / Math.max(b[2] - b[0], b[3] - b[1]); return { s: s, X: function (x) { return 5 + (x - b[0]) * s; }, Y: function (y) { return 5 + (y - b[1]) * s; } }; }
    /* the caps of the two spherical surfaces: centre (their first divot) and the radius of their ring of five, from
       the divots of the page */
    function caps() {
      var out = {};
      ['cvx', 'ccv'].forEach(function (g) { var q = D.pts.filter(function (p) { return p[2] === g; }), c = q[0], r = 0; q.forEach(function (p) { r = Math.max(r, Math.hypot(p[0] - c[0], p[1] - c[1])); }); out[g] = [c[0], c[1], r]; });
      return out;
    }
    var CAPS = caps();
    function paint(ctx, k, S, w, h) {
      var T = tf(w), L = S.L, cur = D.pts[S.i], lw = F.tw(k) / k;
      ctx.save(); ctx.translate(T.X(0), T.Y(0)); ctx.scale(T.s, T.s);
      var outline = paths.filter(function (p) { return p[0] === 'fg-o'; });
      ctx.fillStyle = col(mix('--control', '--control-hover', 0.25));
      outline.forEach(function (p) { ctx.fill(p[1], 'evenodd'); });
      ctx.restore();
      ctx.save(); ctx.translate(T.X(0), T.Y(0)); ctx.scale(T.s, T.s);
      ctx.lineWidth = lw / T.s; ctx.lineJoin = 'round';
      paths.forEach(function (p) { ctx.strokeStyle = col('--text-4', p[0] === 'fg-o' ? 0.75 : 0.45); ctx.stroke(p[1]); });
      ctx.restore();
      var same = cur ? cur[2] : null;
      D.pts.forEach(function (p, i) {
        if (i === S.i) return;
        var x = T.X(p[0]), y = T.Y(p[1]), hv = S.hv === i && !L.off, r = hv ? 2.6 : p[2] === 'ref' ? 1.7 : 1.4;
        disc(ctx, x, y, r, col(hv ? '--text-1' : p[2] === same ? '--text-3' : '--text-4', hv ? 1 : p[2] === same ? 1 : 0.8));
      });
      if (cur) {
        var cx = T.X(cur[0]), cy = T.Y(cur[1]);
        shadow(ctx, cx, cy, 2.6, 0.8); litDisc(ctx, k, cx, cy, 2.6, 2.6, tones('knob', L), N.sphere);
        tip(ctx, k, cx, cy - 3.5, 0, L.off);
      }
      /* board 3 (2026-12-16, Federico): no label over the drawing; the name of the point under the pointer is read on
         the line of the row (o.peek), in a muted tone, and becomes the value on the press */
      if (L.kbd) R.ringR(ctx, 0, 0, w, h, 4, k);
    }
    function label(i) { var p = D.pts[i]; return p[2] === 'ref' ? p[3] : GN[p[2]].slice(0, 3) + ' ' + p[3]; }
    function pick(p) {
      var T = tf(size()[0]), best = -1, bd = 1e9;
      D.pts.forEach(function (q, i) { var d = Math.hypot(T.X(q[0]) - p[0], T.Y(q[1]) - p[1]); if (d < bd) { bd = d; best = i; } });
      return best;
    }
    var api = R.Drawn(host, { cls: 'rg-map', label: o.label, role: 'slider', size: size, paint: paint, state: { i: o.i || 0, hv: -1 }, touch: 'none',
      ends: function (S) { return S.i === 0 ? -1 : S.i === D.pts.length - 1 ? 1 : 0; },
      aria: function (S) { return { now: S.i + 1, min: 1, max: D.pts.length, text: o.fmt ? o.fmt(S.i) : label(S.i) }; },
      down: function (a, ev, p) { a.set({ i: pick(p), hv: -1 }); },
      move: function (a, ev, p) { a.set({ i: pick(p) }); },
      keys: function (a, ev) {
        var n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key], M = D.pts.length;
        if (n) { a.set({ i: clamp(a.S.i + n, 0, M - 1) }); return true; }
        if (ev.key === 'Home' || ev.key === 'End') { a.set({ i: ev.key === 'Home' ? 0 : M - 1 }); return true; }
        return false;
      },
      notch: function (a, n) { a.set({ i: clamp(a.S.i + (n > 0 ? 1 : -1), 0, D.pts.length - 1) }); }
    });
    function peek() { if (o.peek) o.peek(api.S.hv >= 0 && api.S.hv !== api.S.i && !api.look.off ? (o.name || label)(api.S.hv) : null); }
    api.el.addEventListener('pointermove', function (ev) { if (ev.buttons || ev.pointerType !== 'mouse') return; var r = api.el.getBoundingClientRect(); api.set({ hv: pick([ev.clientX - r.left, ev.clientY - r.top]) }, true); peek(); });
    api.el.addEventListener('pointerleave', function () { api.set({ hv: -1 }, true); peek(); });
    api.on(function () { peek(); });
    api.label = label;
    return api;
  };

  /* =============================================================================== THE SLIDE (pins, 1 mm detents)
     The rail of the family with its true scale under it, a lit carriage with the point above it, the walls of the two
     mechanical stops. Detents where the real pin has them (whole mm, plus the two stops). Press the carriage: taken
     where it is; press the rail: it goes there; the hand moves it 1 : 1. */
  R.slide = function (host, o) {
    function size() { var c = R.chip(); return [c.w, c.h + F.TIPZ]; }
    function geom(w) { return { a0: 8, a1: w - 8, y: F.TIPZ + 7 }; }
    function at(g, v) { return g.a0 + (v - o.lo) / (o.hi - o.lo) * (g.a1 - g.a0); }
    function paint(ctx, k, S, w, h) {
      var g = geom(w), L = S.L, j, c4 = tk('--text-4');
      seat(ctx, k, g.a0 - 5, g.y - F.RAIL / 2, g.a1 - g.a0 + 10, F.RAIL, 2);
      for (j = Math.ceil(o.lo / o.minor - 1e-9); j * o.minor <= o.hi + 1e-9; j++) {
        var u = j * o.minor, kd = tickKind(u, 0, o.major), x = at(g, u);
        vtick(ctx, k, x, g.y + F.RAIL / 2 + 2, g.y + F.RAIL / 2 + 2 + F.TICK[kd === 2 ? 2 : 0], col(c4, TA[kd === 2 ? 2 : 0]));
      }
      [[o.lo, -1], [o.hi, 1]].forEach(function (s) {
        var x = at(g, s[0]) + s[1] * 4;
        ctx.fillStyle = col(L.end === s[1] ? '--text-2' : '--text-4'); ctx.fillRect(E(x - 1, k), E(g.y - 4, k), E(2, k), E(8, k));
      });
      var cx = at(g, S.v), M = tones('knob', L);
      shadow(ctx, cx, g.y, 4, 0.7);
      var gr = ctx.createLinearGradient(cx - 3, 0, cx + 3, 0);
      for (j = 0; j <= 8; j++) { var t = -1 + j / 4; gr.addColorStop(j / 8, col(shadeAt(M, nrm([t * 0.9, -0.2, Math.sqrt(Math.max(0.05, 1 - 0.81 * t * t))])))); }
      ctx.fillStyle = gr; rr(ctx, cx - 3, g.y - 5, 6, 10, 2); ctx.fill();
      tip(ctx, k, cx, g.y - 6, 0, L.off, true);
      if (L.kbd) R.ringR(ctx, 0, 0, w, h, 4, k);
    }
    function q(v) { var c = [clamp(Math.round(v / o.detent) * o.detent, o.lo, o.hi), o.lo, o.hi]; c.sort(function (a, b) { return Math.abs(a - v) - Math.abs(b - v); }); return c[0]; }
    /* regolatori 5: keys, notches and a press on the rail go to a detent in a glide; the hand drags the carriage
       continuously (1 : 1, at every pixel), and where it lets go the pin stays */
    function put(a, v) { a.glide('v', q(clamp(v, o.lo, o.hi))); }
    var api = R.Drawn(host, { cls: 'rg-slide', label: o.label, role: 'slider', size: size, paint: paint, state: { v: o.v }, touch: 'pan-y',
      ends: function (S) { return S.v <= o.lo + 1e-9 ? -1 : S.v >= o.hi - 1e-9 ? 1 : 0; },
      aria: function (S) { return { now: S.v, min: o.lo, max: o.hi, text: o.fmt(S.v) }; },
      down: function (a, ev, p) {
        var z = size(), g = geom(z[0]), per = (o.hi - o.lo) / (g.a1 - g.a0);
        a.__pos = a.S.v; a.__x = ev.clientX; a.__per = per;
        /* a press on the rail: the carriage goes there, and a drag then carries it on from there */
        if (Math.abs(p[0] - at(g, a.S.v)) > 6) { a.__pos = clamp(o.lo + (p[0] - g.a0) * per, o.lo, o.hi); a.glide('v', a.__pos); }
      },
      move: function (a, ev) {
        var dx = ev.clientX - a.__x; if (!dx) return; a.__x = ev.clientX;
        a.__pos = clamp(a.__pos + dx * a.__per * (ev.shiftKey ? 0.25 : 1), o.lo, o.hi);
        if (a.gliding('v')) a.retarget('v', a.__pos); else a.set({ v: a.__pos });
      },
      keys: function (a, ev) {
        var n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key], st = o.detent;
        if (n) { var gv = a.goal('v'); put(a, n > 0 ? Math.min(o.hi, Math.floor(gv / st + 1e-9) * st + st) : Math.max(o.lo, Math.ceil(gv / st - 1e-9) * st - st)); return true; }
        if (ev.key === 'Home' || ev.key === 'End') { put(a, ev.key === 'Home' ? o.lo : o.hi); return true; }
        return false;
      },
      notch: function (a, n) { a.el.dispatchEvent(new KeyboardEvent('keydown', { key: n > 0 ? 'ArrowRight' : 'ArrowLeft' })); },
      dbl: function (a) { put(a, o.home); }
    });
    return api;
  };
})(window.Regs);

/* ---- 13 (toolbar). THE TOOLBAR AND THE CLIP BAR OF BOARD 3 (controls_fix, approved by Federico on 2026-12-16).
   The icons of a window's toolbar (.win-tools .ct: zoom, turntable, projection, starting view, explode, play and
   pause, the guided look) are painted in device pixels by Regs.icon: the glyph a whole number of device px centred on
   a whole device px, one stroke of whole device px for all, the straight ones on pixel centres. The blocks above
   still write their SVG; a button is known by the paths of its SVG (or by data-icon), the SVG leaves and a canvas
   takes its place. The ink follows the button: pressed in the accent, disabled faint, under the mouse or the
   keyboard focus bright, else the grey of the toolbar; the fills stay those of .ct in slant.css. A block that
   changes an icon writes data-icon. The cursor of a clip (.clip-rail): a rail of 3 px on a whole device px with the
   dot round it, the accent up to the dot, the ring of the keyboard round the dot; the native input lies on top of
   it, transparent, and calls __paint whenever its value is written. */
(function (R) {
  'use strict';
  if (!R || !R.icon || !R.Surface || !window.ResizeObserver) return;
  var BY_D = {
    'M12 5v14M5 12h14': 'plus',
    'M5 12h14': 'minus',
    'M20.8 12a8.8 8.8 0 1 1-3.2-6.8|M21.2 2.6v5.2H16': 'spin',
    'M12 2.2 21.2 7v10L12 21.8 2.8 17V7z|M12 12.4 21.2 7M12 12.4 2.8 7M12 12.4v9.4': 'proj',
    'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5': 'reset',
    'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5|M12 9.2v5.6M9.2 12h5.6': 'guide',
    'M8 5.2v13.6L19 12z': 'play',
    'M8.5 5.5v13M15.5 5.5v13': 'pause',
    'M12 9V3M9.6 5.4 12 3l2.4 2.4M12 15v6M9.6 18.6 12 21l2.4-2.4M9 12H3M5.4 9.6 3 12l2.4 2.4M15 12h6M18.6 9.6 21 12l-2.4 2.4': 'explode',
    'M15 6l-6 6 6 6': 'prev',
    'M9 6l6 6-6 6': 'next',
    'M6 6l12 12M18 6 6 18': 'close'
  };
  function svgName(b) {
    var s = b.querySelector('svg');
    if (!s) return null;
    return BY_D[Array.prototype.map.call(s.querySelectorAll('path'), function (p) { return p.getAttribute('d'); }).join('|')] || null;
  }
  function tone(b, L) {
    if (b.getAttribute('aria-disabled') === 'true' || b.disabled) return '--text-4';
    if (b.getAttribute('aria-pressed') === 'true') return '--accent-text';
    return L.hover || L.kbd ? '--text-1' : '--text-3';
  }
  /* THE BOX ON THE PIXELS: a toolbar often starts between two device pixels (the page above it is laid out in
     fractions), and a box of an even number of device pixels has its middle on a pixel corner, where a line of one
     device pixel cannot be centred. The button is moved by less than half a device px (the translate property,
     which the grow of the hover, a transform, leaves alone) so that its middle falls where the stroke of its icon
     is centred: on a pixel centre for an odd stroke, on a pixel corner for an even one; the canvas is put on whole
     device px and the icon is drawn about the true middle of the button. Again whenever the page may have moved it. */
  var BOXES = [], boxPend = 0;
  function placeAll() {
    boxPend = 0;
    var d = window.devicePixelRatio || 1;
    BOXES = BOXES.filter(function (o) { return o.b.isConnected; });
    var RECT = BOXES.map(function (o) { return o.b.getBoundingClientRect(); });
    BOXES.forEach(function (o, i) {
      var r = RECT[i];
      if (!r.width) return;
      var c = R.px('--ct'), odd = R.iconStroke(d, R.px('--ct-glyph')) % 2 === 1, Wp = Math.round(c * d);
      var X = ((r.left + r.right) / 2 - o.tx) * d, Y = ((r.top + r.bottom) / 2 - o.ty) * d;
      var TX = odd ? Math.floor(X) + 0.5 : Math.round(X), TY = odd ? Math.floor(Y) + 0.5 : Math.round(Y);
      o.tx = (TX - X) / d; o.ty = (TY - Y) / d;
      o.b.style.translate = Math.abs(o.tx) > 0.001 || Math.abs(o.ty) > 0.001 ? o.tx.toFixed(4) + 'px ' + o.ty.toFixed(4) + 'px' : '';
      /* the canvas: its first pixel on a whole device px, the icon drawn about TX, TY */
      var bl = TX - c * d / 2, bt = TY - c * d / 2, cl = Math.round(bl), ct = Math.round(bt);
      o.cv.__dx = (cl - bl) / d; o.cv.__dy = (ct - bt) / d;
      o.cv.style.transform = 'translate(' + o.cv.__dx.toFixed(4) + 'px,' + o.cv.__dy.toFixed(4) + 'px)';
      var ox = TX - (cl + Wp / 2), oy = TY - (ct + Wp / 2);
      if (ox !== o.ox || oy !== o.oy) { o.ox = ox; o.oy = oy; o.draw(); }
    });
  }
  function place() { if (!boxPend) boxPend = requestAnimationFrame(placeAll); }
  window.addEventListener('scroll', place, { passive: true });
  window.addEventListener('resize', place);
  var boxRO = new ResizeObserver(place);
  boxRO.observe(document.body);
  function button(b) {
    if (b.__ct) return;
    var name = b.getAttribute('data-icon') || svgName(b);
    if (!name) return;
    var L = { hover: false, kbd: false }, s = b.querySelector('svg'), box = { b: b, tx: 0, ty: 0, ox: 0, oy: 0 };
    if (s) s.parentNode.removeChild(s);
    b.setAttribute('data-icon', name);
    b.classList.add('ct-d');
    var surf = R.Surface(b, function () { var c = R.px('--ct'); return [c, c]; }, function (ctx, k, S, w, h) {
      R.icon(ctx, k, S.icon, w, h, R.px('--ct-glyph'), R.col(S.tone), box.ox, box.oy);
    }, 1);
    function draw() { surf.draw({ icon: b.getAttribute('data-icon'), tone: tone(b, L) }); }
    b.__ct = { draw: draw };
    box.cv = surf.cv; box.draw = draw;
    BOXES.push(box);
    place();
    boxRO.observe(b);
    b.addEventListener('pointerenter', function (ev) { if (ev.pointerType !== 'touch') { L.hover = true; draw(); } });
    b.addEventListener('pointerleave', function () { if (L.hover) { L.hover = false; draw(); } });
    b.addEventListener('pointerdown', function () { if (L.kbd) { L.kbd = false; draw(); } });
    b.addEventListener('focus', function () { L.kbd = b.matches(':focus-visible'); draw(); });
    b.addEventListener('blur', function () { L.kbd = false; draw(); });
    new MutationObserver(function () {
      /* an SVG written into it again by an older block: its name, and the canvas back */
      var n = svgName(b);
      if (n) { b.innerHTML = ''; b.appendChild(surf.cv); b.setAttribute('data-icon', n); }
      draw();
    }).observe(b, { attributes: true, attributeFilter: ['aria-pressed', 'aria-disabled', 'data-icon', 'disabled'], childList: true });
    draw();
  }
  function rail(w) {
    var inp = w.querySelector('.clip-range');
    if (!inp || w.__rail) return;
    w.__rail = true;
    var L = { hover: false, kbd: false };
    var surf = R.Surface(w, function () { return [w.getBoundingClientRect().width || R.px('--clip-w'), R.px('--ct')]; },
      function (ctx, k, S, W, H) {
        var top = Math.floor((H - 3) / 2), x0 = 5.5, x1 = W - 5.5, x = R.E(x0 + S.p * (x1 - x0), k);
        ctx.fillStyle = R.col('--control-hover'); R.rr(ctx, 0, R.E(top, k), W, R.E(3, k), 1.5); ctx.fill();
        if (S.p > 0) { ctx.fillStyle = R.col('--accent'); R.rr(ctx, 0, R.E(top, k), x, R.E(3, k), 1.5); ctx.fill(); }
        R.disc(ctx, x, R.E(top, k) + 1.5, 5.5, R.col(S.hover ? '--accent-hover' : '--accent'));
        if (S.kbd) {
          ctx.strokeStyle = R.col('--accent-text'); ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(x, R.E(top, k) + 1.5, 9, 0, 2 * Math.PI); ctx.stroke();
        }
      }, 1);
    surf.cv.classList.add('clip-cv');
    w.insertBefore(surf.cv, inp);
    function draw() {
      var max = +inp.max || 1;
      surf.draw({ p: Math.max(0, Math.min(1, typeof inp.__p === 'number' ? inp.__p : (+inp.value - (+inp.min || 0)) / max)), hover: L.hover, kbd: L.kbd });
    }
    inp.__paint = draw;
    new ResizeObserver(function () { surf.refit(); }).observe(w);
    inp.addEventListener('input', draw);
    inp.addEventListener('pointerenter', function (ev) { if (ev.pointerType !== 'touch') { L.hover = true; draw(); } });
    inp.addEventListener('pointerleave', function () { if (L.hover) { L.hover = false; draw(); } });
    inp.addEventListener('pointerdown', function () { if (L.kbd) { L.kbd = false; draw(); } });
    inp.addEventListener('focus', function () { L.kbd = inp.matches(':focus-visible'); draw(); });
    inp.addEventListener('blur', function () { L.kbd = false; draw(); });
    draw();
  }
  function scan(root) {
    Array.prototype.forEach.call(root.querySelectorAll('.ct'), button);
    Array.prototype.forEach.call(root.querySelectorAll('.clip-rail'), rail);
  }
  function tools() { Array.prototype.forEach.call(document.querySelectorAll('.win-tools'), function (t) {
    if (t.__tb) return;
    t.__tb = true;
    scan(t);
    /* buttons that come later (explode, once the model has said it can) */
    new MutationObserver(function (list) {
      list.forEach(function (m) {
        Array.prototype.forEach.call(m.addedNodes, function (n) {
          if (n.nodeType !== 1) return;
          if (n.matches('.ct')) button(n);
          else if (n.matches('.clip-rail')) rail(n);
          else scan(n);
        });
      });
    }).observe(t, { childList: true, subtree: true });
  }); }
  tools();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tools);
})(window.Regs);

/* ---- 13. THE CONTROLS OF A TRY (2026-12-11 evening, Federico: the wheel of the morning was «un
   mix mascherato di slider», and «nessuna isteresi e nessuna inerzia fra il comando e il
   modello»). A row of a try, whoever built it (block 11, or the script of a page), is
       <div class="try-row" data-control="wheel|step"><input class="try-v" type="number" ...></div>
   The field carries the value and is not shown: min, max, value, disabled, and
     step            what one ridge of the wheel, one press of − or +, one arrow key and one notch
                     of the mouse wheel are worth (data-step when the field keeps step="any");
     data-fine       the finest change of a drag on the wheel (default a tenth of the step; the
                     step itself for a wheel that clicks); Shift makes a drag ten times slower
                     and an arrow key or a notch one fine change;
     data-digits     decimals shown (default those of the fine change, or of the step);
     data-unit       a symbol written after the value: mm, °, %; a longer unit stays in the name;
     data-sign       "always": a plus before a positive value;
     data-home       where a double click on the wheel goes back to (default the value the row
                     was made with);
     data-stop-min, data-stop-max   what holds the value at that end, in words: shown while the
                     value is there, in one note at the foot of the try (.try-stop), after the
                     actions, so nothing moves when it comes and goes.
   THE WHEEL (data-control="wheel"; 2026-12-15, drawn again, see the drum below): a short slot on a
   knurled cylinder seen edge on, turning with the value. No cursor travels, no bar fills, no end
   is drawn. It is worked by a drag along it (pointer capture: it counts anywhere until the hand
   lets go; the whole span in WH_STROKE px of drag, the same on every wheel, a quarter with
   Shift; data-stroke and data-span on the field change the gain), the mouse wheel and the arrow
   keys (a fine change each, ten with Shift; Page Up and Down a step), Home and End (the two
   ends), a double click (home). At an end the value and the surface stop dead. Only a
   continuous, fine setting of a real quantity is a wheel.
   THE SYRINGE (data-control="syringe"): see syringeUp below.
   THE STEPPER (data-control="step", and every row without the attribute): − value +, a step a
   press, repeated while the button is held. A row that brings its own two .try-step buttons
   keeps them and their listeners (the pages written before this block): the block only
   repeats their click while they are held. The two signs are drawn, not typed: two bars of
   whole device pixels in the middle of the button (.is-minus, .is-plus).
   NO INERTIA: the value is written in the field inside the event, and "input" and "change"
   leave at once, in that call; the ridges and the figures are redrawn in the same call. A page
   answers "change" by setting its nodes and asking for a render in that same call, never
   through a spring, an ease or a follower; when it writes the field itself (field.value = x,
   min, max, disabled) the row follows in that call too. Nothing moves after the hand stops.
   window.tryControls.scan(root) makes the rows of a root that is not a chip column. */
(function () {
  /* THE DRUM OF A WHEEL (2026-12-15, Federico: «ste manopole non sembrano dei veri asset 3D ... le barrette non
     rimangono parallele quando si ruotano, si avvicinano e si allontanano»; prototype drafts/research/controls_fix,
     variant A, point 6 x 4). No element per ridge and no rounding: one <canvas> whose memory is its CSS box in device
     pixels (device-pixel-content-box, so whole device pixels at 100, 125, 150, 200 % and after a zoom), painted
     analytically column by column of device pixels, WH_SUB samples a column. The model: a knurled cylinder, axis
     vertical, seen edge on through a slot of 56 x 8 px; the slot shows the arc +-WH_TM of it, R = 28 / sin(WH_TM), the
     column at x shows the angle asin(x / R). The ridges are at a constant angular pitch WH_PITCH / R and the drum turns
     by s / R, s the arc rolled under the hand (a float): a ridge is where R asin(x / R) - s is a whole number of
     pitches plus a half, a smooth crest (WH_DUTY of the pitch at half height, smoothstep flanks), never a step. Light
     from the top left as on the rest of the site: a Lambert fall-off to the two sides, crests light and grooves dark,
     one soft highlight a little left of the middle, a bevel of 1 px at top (lit) and bottom (shade), corners rounded by
     1.5 px. The drum lies in a seat of the page fill one px wider all round: no stroke anywhere. The one fixed mark is
     a point in the accent, 6 x 4, above the middle, its apex on the top edge of the drum; nothing on the drum is in
     the accent. Under the mouse and under the hand the crests are a step lighter. */
  var WH_W = 56, WH_H = 8, WH_SEAT = 1, WH_PITCH = 4, WH_DUTY = 0.45, WH_SOFT = 0.34, WH_SUB = 16;
  var WH_LAMB = 1.3, WH_BEVEL = 1, WH_CORNER = 1.5, WH_HOVER = 1.12, WH_HLX = -5, WH_HLW = 9;
  var WH_TM = 42 * Math.PI / 180, WH_TIP = [6, 4];
  var WH_STROKE = 480;      /* px of drag for the whole travel of a wheel, the same on every wheel of the site */
  var WH_SHIFT = 0.25;      /* a drag with Shift: a quarter */
  var WH_ENDLESS = 1000;    /* a wheel of more steps than this has no ends (the crank of the bench): it keeps the ratio
                               of the drum of before, a step every WH_STEP_PX of drag (a groove every 7.5 degrees of a
                               drum of radius 28 at its middle) */
  var WH_STEP_PX = 28 * 7.5 * Math.PI / 180;
  function whRgb(s) {
    s = (s || '').trim();
    var m;
    if ((m = /^#([0-9a-f]{3,8})$/i.exec(s))) {
      var h = m[1];
      if (h.length <= 4) h = h.split('').map(function (c) { return c + c; }).join('');
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    if ((m = /rgba?\(([^)]+)\)/i.exec(s))) return m[1].split(/[ ,/]+/).slice(0, 3).map(Number);
    return [128, 128, 128];
  }
  function whMix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function whTokens(el) {
    var cs = getComputedStyle(el), g = function (n) { return whRgb(cs.getPropertyValue(n)); };
    return { s0: g('--surface-0'), ctl: g('--control'), t1: g('--text-1'), t4: g('--text-4'), acc: g('--accent') };
  }
  /* coverage 0-1 per device pixel of a rounded rectangle */
  function whRect(Wp, Hp, x0, y0, x1, y1, r) {
    var a = new Float32Array(Wp * Hp), N = 4;
    for (var py = Math.max(0, Math.floor(y0)); py < Math.min(Hp, Math.ceil(y1)); py++) {
      for (var px = Math.max(0, Math.floor(x0)); px < Math.min(Wp, Math.ceil(x1)); px++) {
        var c = 0;
        for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) {
          var X = px + (i + 0.5) / N, Y = py + (j + 0.5) / N;
          if (X < x0 || X > x1 || Y < y0 || Y > y1) continue;
          var dx = Math.max(x0 + r - X, 0, X - (x1 - r)), dy = Math.max(y0 + r - Y, 0, Y - (y1 - r));
          if (dx * dx + dy * dy <= r * r) c++;
        }
        a[py * Wp + px] = c / (N * N);
      }
    }
    return a;
  }
  /* coverage of the point: a triangle, apex down on the top edge of the drum */
  function whTip(Wp, Hp, xc, yApex, sx, sy) {
    var a = new Float32Array(Wp * Hp), N = 8, b = WH_TIP[0] / 2 * sx, h = WH_TIP[1] * sy, top = yApex - h;
    for (var py = Math.max(0, Math.floor(top) - 1); py < Math.min(Hp, Math.ceil(yApex) + 1); py++) {
      for (var px = Math.max(0, Math.floor(xc - b) - 1); px < Math.min(Wp, Math.ceil(xc + b) + 1); px++) {
        var c = 0;
        for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) {
          var X = px + (i + 0.5) / N, Y = py + (j + 0.5) / N;
          if (Y >= top && Y <= yApex && Math.abs(X - xc) <= b * (yApex - Y) / h) c++;
        }
        a[py * Wp + px] = c / (N * N);
      }
    }
    return a;
  }
  /* what does not depend on the turn, for a canvas of Wp x Hp device pixels over a box of cssW x cssH: the masks, and
     per column the arc R asin(x / R) of every sample, the share of the drum, the Lambert fall-off and the highlight */
  function whLayout(Wp, Hp, cssW, cssH) {
    var sx = Wp / cssW, sy = Hp / cssH;
    var bx0 = Math.round(WH_SEAT * sx), bx1 = Wp - bx0;
    var bh = Math.max(1, Math.round(WH_H * sy)), by0 = Math.round((Hp - bh) / 2), by1 = by0 + bh;
    var sy0 = by0 - Math.round(WH_SEAT * sy), sy1 = by1 + Math.round(WH_SEAT * sy), xc = (bx0 + bx1) / 2;
    var L = {
      Wp: Wp, Hp: Hp, sx: sx, by0: by0, by1: by1, sy1: sy1, xc: xc, hw: (bx1 - bx0) / 2 / sx,
      bev: Math.max(1, Math.round(WH_BEVEL * sy)), top: Math.max(0, Math.floor(by0 - WH_TIP[1] * sy) - 1),
      seat: whRect(Wp, Hp, 0, sy0, Wp, sy1, (WH_CORNER + WH_SEAT) * sx),
      body: whRect(Wp, Hp, bx0, by0, bx1, by1, WH_CORNER * sx),
      tip: whTip(Wp, Hp, xc, by0, sx, sy)
    };
    var R = L.hw / Math.sin(WH_TM);
    L.arcs = new Float32Array(Wp * WH_SUB); L.cnt = new Uint8Array(Wp); L.lam = new Float32Array(Wp); L.hl = new Float32Array(Wp);
    for (var px = 0; px < Wp; px++) {
      var n = 0, la = 0, h = 0;
      for (var j = 0; j < WH_SUB; j++) {
        var X = px + (j + 0.5) / WH_SUB;
        if (X < bx0 || X >= bx1) continue;
        var x = (X - xc) / sx, t = x / R, th = Math.asin(t > 1 ? 1 : t < -1 ? -1 : t);
        L.arcs[px * WH_SUB + n] = R * th;
        la += Math.pow(Math.cos(th), WH_LAMB);
        var e = (x - WH_HLX) / WH_HLW;
        h += Math.exp(-e * e);
        n++;
      }
      L.cnt[px] = n; L.lam[px] = n ? la / n : 0; L.hl[px] = n ? h / n : 0;
    }
    L.colM = new Float32Array(Wp * 3); L.colT = new Float32Array(Wp * 3); L.colB = new Float32Array(Wp * 3);
    return L;
  }
  /* paint the drum into img (RGBA, Wp x Hp) for the arc s; look: hover, off, colours */
  function whPaint(L, img, s, look) {
    var Wp = L.Wp, C = look.c, arcs = L.arcs, IP = 1 / WH_PITCH, colM = L.colM, colT = L.colT, colB = L.colB;
    var G = whMix(C.s0, C.ctl, 0.3), K = whMix(C.ctl, C.t4, 0.55);
    if (look.off) K = whMix(G, K, 0.45);
    else if (look.hover) K = [K[0] * WH_HOVER, K[1] * WH_HOVER, K[2] * WH_HOVER];
    var hlK = look.off ? 0.3 : 1, A0 = WH_DUTY / 2 / WH_SOFT + 0.5, IS = 1 / WH_SOFT, px, c;
    for (px = 0; px < Wp; px++) {
      var n = L.cnt[px];
      if (!n) continue;
      var pc = 0, b0 = px * WH_SUB;
      for (var j = 0; j < n; j++) {
        var u = (arcs[b0 + j] - s) * IP, d = u - Math.floor(u) - 0.5, e = A0 - (d < 0 ? -d : d) * IS;
        pc += e <= 0 ? 0 : e >= 1 ? 1 : e * e * (3 - 2 * e);
      }
      pc /= n;
      var sh = 0.26 + 0.74 * L.lam[px], hl = L.hl[px], q = 3 * px;
      for (c = 0; c < 3; c++) {
        var mid = (G[c] + (K[c] - G[c]) * pc) * sh + C.t1[c] * hl * (0.06 + 0.2 * pc) * hlK;
        colM[q + c] = mid;
        colT[q + c] = (G[c] + (K[c] - G[c]) * (0.55 + 0.25 * pc)) * sh * 1.12 + C.t1[c] * hl * 0.12 * hlK;
        colB[q + c] = mid * 0.5;
      }
    }
    var d8 = img.data, A = look.off ? C.t4 : C.acc, S = C.s0;
    for (var py = L.top; py < L.sy1; py++) {
      var kind = py < L.by0 || py >= L.by1 ? 0 : py < L.by0 + L.bev ? 1 : py >= L.by1 - L.bev ? 3 : 2;
      var cols = kind === 1 ? colT : kind === 3 ? colB : colM;
      for (px = 0; px < Wp; px++) {
        var i = py * Wp + px, o = 4 * i, sa = L.seat[i], ba = kind ? L.body[i] : 0, ta = L.tip[i];
        var r = S[0], g = S[1], b = S[2], a = sa;
        if (ba > 0) {
          var na = ba + a * (1 - ba), qx = 3 * px, k1 = a * (1 - ba);
          r = (cols[qx] * ba + r * k1) / na; g = (cols[qx + 1] * ba + g * k1) / na; b = (cols[qx + 2] * ba + b * k1) / na;
          a = na;
        }
        if (ta > 0) {
          var nt = ta + a * (1 - ta), k2 = a * (1 - ta);
          r = (A[0] * ta + r * k2) / nt; g = (A[1] * ta + g * k2) / nt; b = (A[2] * ta + b * k2) / nt;
          a = nt;
        }
        d8[o] = r; d8[o + 1] = g; d8[o + 2] = b; d8[o + 3] = a * 255;
      }
    }
  }
  window.tryWheelPaint = { layout: whLayout, paint: whPaint, tokens: whTokens, PITCH: WH_PITCH, TM: WH_TM };
  var SIGN = 0.42;          /* the − and the + of a stepper are this long, of the height of their button */
  var HOLD_MS = 380;        /* a button held this long starts to repeat */
  var REPEAT_MS = 70;       /* then a step every this long */
  var NOTCH = 100;          /* what a notch of a mouse wheel scrolls, px: a step */
  var HOVER_MS = 250;       /* a mouse wheel rolled sooner than this after the pointer came in scrolls the page */
  var SCROLL_MS = 400;      /* and so does one rolled while the page is scrolling */
  var WATCH = ['min', 'max', 'step', 'disabled', 'aria-label', 'data-step', 'data-fine', 'data-digits',
    'data-unit', 'data-sign', 'data-stop-min', 'data-stop-max'];
  var VAL = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  var lastScroll = 0;
  window.addEventListener('scroll', function () { lastScroll = performance.now(); }, { passive: true, capture: true });
  function num(x) { var v = parseFloat(x); return isFinite(v) ? v : null; }
  function decimals(q) {
    var s = String(+Number(q).toFixed(6)), i = s.indexOf('.');
    return i < 0 ? 0 : Math.min(6, s.length - i - 1);
  }
  function snap(v, q) { return Math.round(v / q) * q; }
  /* what is drawn on device pixels (the grooves of a wheel, the signs of a stepper) is placed
     again when the zoom or the screen changes */
  var drawn = [];
  window.addEventListener('resize', function () {
    for (var i = drawn.length - 1; i >= 0; i--) {
      if (drawn[i].el.isConnected === false) drawn.splice(i, 1); else drawn[i].fn();
    }
  });
  /* a sign of a stepper: a glyph sits where its font puts it, under the middle of the disc and
     soft. Two bars instead, of whole device pixels on whole device pixels, their length and
     their thickness both odd or both even: the cross has four equal arms, at any zoom */
  function sign(b) {
    var r = b.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var dpr = window.devicePixelRatio || 1;
    var t = Math.max(1, Math.round(dpr)), l = t + 2 * Math.round((r.height * SIGN * dpr - t) / 2);
    /* a half pixel that is left over goes above and to the left: a sign a hair high reads as centred */
    var x = Math.ceil((r.width * dpr - l) / 2 - 0.5), y = Math.ceil((r.height * dpr - l) / 2 - 0.5);
    var key = l + ' ' + t + ' ' + x + ' ' + y + ' ' + dpr;
    if (b.__sign === key) return;
    b.__sign = key;
    b.style.setProperty('--sign', l / dpr + 'px');
    b.style.setProperty('--sign-w', t / dpr + 'px');
    b.style.setProperty('--sign-x', x / dpr + 'px');
    b.style.setProperty('--sign-y', y / dpr + 'px');
  }
  /* the stop notes at the foot of a try are gone (REVIEW_2 C6, 2026-12-11): a state that matters is a
     line of the readout. The attributes data-stop-min and data-stop-max are still read, and ignored */
  function stops() {}
  /* Reset shows only once something has been moved (C7): a row away from the value it was made with,
     or a choice of the try away from where it stood */
  function tryOf(el) { return el && el.closest ? el.closest('.try') : null; }
  function resetOf(box) {
    var b = box.querySelectorAll('button'), i;
    for (i = 0; i < b.length; i++) if (b[i].textContent.trim() === 'Reset') return b[i];
    return null;
  }
  function chosen(box) {
    return Array.prototype.map.call(box.querySelectorAll('.surf button'), function (b) { return b.getAttribute('aria-pressed'); }).join();
  }
  function moved(box) {
    if (!box) return;
    var r = resetOf(box);
    if (!r) return;
    if (box.__chosen === undefined) box.__chosen = chosen(box);
    var rows = box.querySelectorAll('.try-row'), m = chosen(box) !== box.__chosen;
    for (var i = 0; !m && i < rows.length; i++) if (rows[i].__away && rows[i].__away()) m = true;
    box.__away = m;      /* Reset stays in its place, dimmed at rest: block 19 (2026-12-16) */
  }
  document.addEventListener('click', function (ev) {
    var box = tryOf(ev.target);
    if (box && resetOf(box)) window.setTimeout(function () { moved(box); }, 0);
  }, true);
  /* the readout (C5): the lines a page writes as "name   value" become a name on the left and the
     value on the right, in the type of the site with tabular figures */
  function split(t) {
    var L = [];
    t.split('\n').forEach(function (ln) {
      if (!ln.trim()) return;
      var m = /^(.*?\S)\s{2,}(\S.*)$/.exec(ln) || /^(.*\D)\s+([\u2212+\-]?\d.*)$/.exec(ln);
      L.push(m ? [m[1].trim(), m[2].trim()] : [ln.trim(), '']);
    });
    return L;
  }
  function lines(out) {
    if (out.__own === out.textContent) return;
    var frag = document.createDocumentFragment();
    split(out.textContent).forEach(function (p) {
      var row = document.createElement('span'), a = document.createElement('span'), b = document.createElement('span');
      row.className = 'try-l';
      a.textContent = p[0];
      b.textContent = p[1];
      row.appendChild(a); row.appendChild(b);
      frag.appendChild(row);
    });
    out.textContent = '';
    out.appendChild(frag);
    out.__own = out.textContent;
  }
  /* a page writes the whole text at every move of the hand. Rows taken away and made again send the browser through the
     :has() rules of slant.css for the whole page each time (6 ms, 25 on a phone): when the rows are the same in number,
     only their figures are written, in the text that is there. A text that ends with a new line is the beginning of one
     that the page goes on writing: that goes the way of before */
  var TEXT = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
  function inPlace(out, t) {
    var K = out.children, L, i, j, n;
    if (out.__own === undefined || out.__own !== TEXT.get.call(out) || /\n\s*$/.test(t)) return false;
    L = split(t);
    if (!L.length || L.length !== K.length || out.childNodes.length !== K.length) return false;
    for (i = 0; i < L.length; i++) {
      if (K[i].className !== 'try-l' || K[i].childNodes.length !== 2) return false;
      for (j = 0; j < 2; j++) { n = K[i].childNodes[j]; if (n.childNodes.length !== (L[i][j] ? 1 : 0) || (L[i][j] && n.firstChild.nodeType !== 3)) return false; }
    }
    for (i = 0; i < L.length; i++) for (j = 0; j < 2; j++) {
      n = K[i].childNodes[j].firstChild;
      if (n && n.nodeValue !== L[i][j]) n.nodeValue = L[i][j];
    }
    out.__own = TEXT.get.call(out);
    return true;
  }
  function readouts(root) {
    var o = root.querySelectorAll ? root.querySelectorAll('.try-out') : [];
    Array.prototype.forEach.call(o, function (out) {
      if (out.__lines) return;
      out.__lines = true;
      lines(out);
      if (TEXT && TEXT.set) Object.defineProperty(out, 'textContent', { configurable: true, get: function () { return TEXT.get.call(this); }, set: function (t) { if (!inPlace(this, String(t === null || t === undefined ? '' : t))) TEXT.set.call(this, t); } });
      if (window.MutationObserver) new MutationObserver(function () { lines(out); }).observe(out, { childList: true, characterData: true, subtree: true });
    });
  }

  /* THE SYRINGE (2026-12-15, the mould, «Silicone poured»; Federico: «molto più grande, verticale, molto meno diretta:
     a grande spostamento corrisponde piccolo riempimento»; in the lab the mould is cast with the real 100 ml
     catheter-tip syringe, in more than one fill; he chose ONE syringe, prototype S1 of drafts/research/controls_fix).
     The fifth control of the site, only for a volume poured. The page writes
         <div class="try-row" data-control="syringe" data-mode="S1">
           <input class="try-v" type="number" min="0" max=V value="0" data-volume=V data-unit="ml" data-digits="0"
                  data-home="0" data-fill="#AC8168" aria-label=...></div>
     V, the ml to pour (from the CAD), takes N = ceil(V / 100) fills of the syringe, the last one only the rest. The
     field holds the TOTAL POURED in ml, shown on the line of the name; the fill shown is chosen by a stepper
     «− Fill n of N +», a row of this block (data-control="step") put under the syringe. A change writes the field,
     sets field.__syringe = { k, content, poured, contents } (k from 1, content the ml left in syringe k, poured the
     total) and sends, in that call, "input" and "change" on the field and "syringe" (the same detail) on the row; a
     change of the fill sends "syringe" only. Reset: the page writes field.value = 0, every fill is full again and the
     stepper is back on fill 1 (a value above 0 is shared out from fill 1).
     THE DRAWING is the syringe of the scene (drafts/research/src/mould/syringe_geo.py, mm): barrel outside 39.5,
     bore 34 (1 ml = 1.101 mm of stroke), 0 ml at the inner front face, flange 66 x 2.2, catheter tip, dark seal with
     two ribs whose front face reads the scale, rod, thumb disc and ring; an opaline barrel with a black line every
     10 ml. Standing, tip down, at the largest scale that puts it in the room the chip column has left beside the
     scene (SY_MIN to SY_MAX px tall, true proportions); under 600 px, and where that room is under SY_MIN (a low
     window), it lies, tip to the right, as long as the row.
     THE HAND: the plunger is taken anywhere on the drawing and pushed toward the tip (down, or right when lying):
     SY_DRAG px of drag pour 100 ml at every size (Shift a quarter), captured, no inertia, the plunger drawn follows
     in proportion in the same frame; mouse wheel and arrows 1 ml (Shift 10), Page Up/Down 10 ml, Home full, End
     empty, double click full. */
  var SY_NS = 'http://www.w3.org/2000/svg';
  var SY_ID = 34, SY_OD = 39.5, SY_ML = 1000 / (Math.PI * 17 * 17), SY_T1 = 20, SY_T2 = 17;
  var SY_Z0 = SY_T2 + 1.5 + SY_T1 + 3.4, SY_ZF = SY_Z0 + 110 + 23, SY_CAP = 100;
  var SY_ROD = (SY_ZF + 2.2 + 50) - (SY_Z0 + 40 * SY_ML + 13);   /* seal back to disc: 50 mm out of the barrel at 40 ml */
  var SY_FL = 66, SY_FT = 2.2, SY_Z1 = SY_T2, SY_Z2 = SY_Z1 + 1.5, SY_Z3 = SY_Z2 + SY_T1;
  var SY_OUTER = [[3.1, 0], [3.1, 0.3], [3.65, SY_Z1], [5.4, SY_Z1], [5.4, SY_Z2], [4.8, SY_Z2], [5.2, SY_Z3], [6.5, SY_Z3 + 0.4],
    [17, SY_Z0 - 1.2], [SY_OD / 2 - 0.6, SY_Z0 - 0.4], [SY_OD / 2, SY_Z0 + 0.4], [SY_OD / 2, SY_ZF - 5], [SY_OD / 2 + 0.8, SY_ZF - 5],
    [SY_OD / 2 + 0.8, SY_ZF]];
  var SY_LTOT = SY_Z0 + SY_CAP * SY_ML + 13 + SY_ROD + 2 + 2.5 + 30;  /* tip to the top of the ring, drawn out to 100 ml */
  var SY_MIN = 240, SY_MAX = 400, SY_DRAG = 200, SY_NARROW = '(max-width:600px)';
  var SY_SC = 1 / SY_ML;    /* board 3: standing, 100 ml are 100 px (the syringe 298 px tall); the hand 2 px a ml */
  var syUid = 0;
  function syEl(tag, attrs, parent) {
    var n = document.createElementNS(SY_NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function f3(x) { return (Math.round(x * 1000) / 1000).toString(); }
  /* the syringe in an <svg>: o 'v' (tip down) or 'h' (tip right), sc px/mm, the figures every `every` ml */
  function syDraw(svg, o, sc, every, fs, uid) {
    var W = SY_FL / 2, w, h;
    if (o === 'v') { w = 2 * W * sc; h = SY_LTOT * sc; } else { w = SY_LTOT * sc; h = 2 * W * sc; }
    svg.setAttribute('width', f3(w)); svg.setAttribute('height', f3(h));
    svg.setAttribute('viewBox', '0 0 ' + f3(w) + ' ' + f3(h));
    var c = W * sc;
    function P(z, r) { return o === 'v' ? [c + r * sc, (SY_LTOT - z) * sc] : [(SY_LTOT - z) * sc, c - r * sc]; }
    function poly(pts) { return pts.map(function (p, i) { var q = P(p[0], p[1]); return (i ? 'L' : 'M') + f3(q[0]) + ' ' + f3(q[1]); }).join(' ') + ' Z'; }
    function side(prof) {
      var a = prof.map(function (p) { return [p[1], p[0]]; }), b = prof.slice().reverse().map(function (p) { return [p[1], -p[0]]; });
      return poly(a.concat(b));
    }
    function box(z0, z1, r0, r1) { return poly([[z0, r0], [z1, r0], [z1, r1], [z0, r1]]); }
    var defs = syEl('defs', {}, svg);
    function across(id, stops) {
      var g = syEl('linearGradient', { id: uid + id, x1: '0', y1: '0', x2: o === 'v' ? '1' : '0', y2: o === 'v' ? '0' : '1' }, defs);
      stops.forEach(function (s) { syEl('stop', { offset: s[0], 'class': s[1], 'stop-opacity': s[2] }, g); });
      return 'url(#' + uid + id + ')';
    }
    var gGlass = across('g', [[0, 'sy-c1', 0.10], [0.16, 'sy-c1', 0.30], [0.26, 'sy-c1', 0.14], [0.62, 'sy-c1', 0.05], [0.78, 'sy-c1', 0.16], [0.9, 'sy-c1', 0.06], [1, 'sy-c1', 0.10]]);
    var gSil = across('s', [[0, 'sy-fill', 0.72], [0.3, 'sy-fill', 1], [1, 'sy-fill', 0.78]]);
    var gSeal = across('r', [[0, 'sy-s0', 1], [0.25, 'sy-ctl', 1], [0.55, 'sy-s0', 1], [1, 'sy-s0', 1]]);
    var gRod = across('p', [[0, 'sy-c1', 0.30], [0.3, 'sy-c1', 0.55], [1, 'sy-c1', 0.32]]);
    /* the opaline body first, then what it holds seen through the wall, then the reflections, the walls, the print */
    syEl('path', { 'class': 'sy-glass', d: side(SY_OUTER) }, svg);
    var inside = syEl('g', { 'class': 'sy-inside' }, svg);
    var sil = syEl('path', { fill: gSil, 'class': 'sy-sil' }, inside);
    var mv = syEl('g', { 'class': 'sy-move' }, inside);
    var zs = SY_Z0, h2 = SY_ID / 2 - 0.05;
    syEl('path', { fill: gSeal, d: side([[0, zs - 3], [6, zs - 2.8], [12.5, zs - 1.4], [15.5, zs - 0.4], [h2, zs + 0.4], [h2, zs + 2.6],
      [h2 - 1, zs + 3.4], [h2 - 1, zs + 9.6], [h2, zs + 10.4], [h2, zs + 12.4], [h2 - 1.5, zs + 13], [0, zs + 13]]) }, mv);
    var zr0 = zs + 13, zd = zr0 + SY_ROD;
    syEl('path', { 'class': 'sy-rod', fill: gRod, d: box(zr0, zr0 + 2, -14.5, 14.5) }, mv);
    syEl('path', { 'class': 'sy-rod', fill: gRod, d: box(zr0 + 2, zd, -15.5, 15.5) }, mv);
    syEl('path', { 'class': 'sy-rib', d: box(zr0 + 2, zd, -1, 1) }, mv);
    syEl('path', { 'class': 'sy-disc', d: side([[17.6, zd], [18, zd + 0.4], [18, zd + 1.6], [17.6, zd + 2]]) }, mv);
    var cz = zd + 2 + 2.5 + 15, q = P(cz, 0), r1 = 15 * sc, r2 = 12.6 * sc;
    syEl('path', { 'class': 'sy-disc', d: box(zd + 2, cz - 14.6, -2.5, 2.5) }, mv);
    syEl('path', { 'class': 'sy-disc', 'fill-rule': 'evenodd', d:
      'M' + f3(q[0] - r1) + ' ' + f3(q[1]) + ' a' + f3(r1) + ' ' + f3(r1) + ' 0 1 0 ' + f3(2 * r1) + ' 0 a' + f3(r1) + ' ' + f3(r1) + ' 0 1 0 ' + f3(-2 * r1) + ' 0 Z ' +
      'M' + f3(q[0] - r2) + ' ' + f3(q[1]) + ' a' + f3(r2) + ' ' + f3(r2) + ' 0 1 0 ' + f3(2 * r2) + ' 0 a' + f3(r2) + ' ' + f3(r2) + ' 0 1 0 ' + f3(-2 * r2) + ' 0 Z' }, mv);
    syEl('path', { fill: gGlass, d: side(SY_OUTER) }, svg);
    syEl('path', { 'class': 'sy-wall', d: box(SY_Z0, SY_ZF - 5, SY_ID / 2, SY_OD / 2) }, svg);
    syEl('path', { 'class': 'sy-wall', d: box(SY_Z0, SY_ZF - 5, -SY_OD / 2, -SY_ID / 2) }, svg);
    var fr = 2.2, fl = SY_FL / 2;
    syEl('path', { 'class': 'sy-flange', d: poly([[SY_ZF, -fl + fr], [SY_ZF, fl - fr], [SY_ZF + 0.6, fl], [SY_ZF + SY_FT - 0.6, fl], [SY_ZF + SY_FT, fl - fr],
      [SY_ZF + SY_FT, -fl + fr], [SY_ZF + SY_FT - 0.6, -fl], [SY_ZF + 0.6, -fl]]) }, svg);
    /* the print: a line every 10 ml on whole device pixels, the figures every `every` ml */
    var dpr = window.devicePixelRatio || 1, pr = syEl('g', { 'class': 'sy-print' }, svg);
    /* board 3: the lines as long as leaves a figure of three digits GAP from its line and from the wall */
    var GAP = window.Regs && window.Regs.STYLE ? window.Regs.STYLE.GAP : 4;
    var len = o === 'h' ? 0.42 * SY_OD : Math.max(0.12 * SY_OD, Math.min(0.42 * SY_OD, ((SY_ID + SY_OD) / 2 * sc - 2 * GAP - 0.5 - 1.8 * fs) / sc));
    for (var m = 0; m <= SY_CAP; m += 10) {
      var z = SY_Z0 + m * SY_ML, a = P(z, SY_OD / 2 - 0.3), b = P(z, SY_OD / 2 - len);
      if (o === 'v') { var y = (Math.floor(a[1] * dpr) + 0.5) / dpr; syEl('line', { x1: f3(a[0]), x2: f3(b[0]), y1: f3(y), y2: f3(y) }, pr); }
      else { var x = (Math.floor(a[0] * dpr) + 0.5) / dpr; syEl('line', { x1: f3(x), x2: f3(x), y1: f3(a[1]), y2: f3(b[1]) }, pr); }
      /* no figures where even every 50 ml they would touch; none that cannot keep GAP from the flange */
      var fy = P(SY_ZF, 0), my2 = P(z, 0), clearF = o !== 'v' || Math.abs(fy[1] - my2[1]) - 0.37 * fs >= GAP;
      if (every && m > 0 && m % every === 0 && clearF) {
        var tx = syEl('text', { 'class': 'sy-n', 'dominant-baseline': 'central' }, pr), e = P(z, SY_OD / 2 - len);
        if (o === 'v') { tx.setAttribute('x', f3(e[0] - GAP - 0.5)); tx.setAttribute('y', f3(e[1])); tx.setAttribute('text-anchor', 'end'); }
        else { tx.setAttribute('x', f3(e[0])); tx.setAttribute('y', f3(e[1] + 1.5 + fs * 0.55)); tx.setAttribute('text-anchor', 'middle'); }
        tx.textContent = String(m);
      }
    }
    /* board 3 (2026-12-16, Federico): a figure over the dark rubber of the seal is drawn again in a light tone, clipped
       to the seal, so every figure reads at every level («100» at rest sits on the seal) */
    var clip = syEl('clipPath', { id: uid + 'k' }, defs), crect = syEl('rect', { x: '0', y: '0', width: '0', height: '0' }, clip);
    var lit = syEl('g', { 'class': 'sy-print is-on', 'clip-path': 'url(#' + uid + 'k)' }, svg);
    Array.prototype.forEach.call(pr.querySelectorAll('text'), function (t) { lit.appendChild(t.cloneNode(true)); });
    function seal(ml) {
      var a = P(SY_Z0 + ml * SY_ML - 3, SY_OD / 2), b = P(SY_Z0 + ml * SY_ML + 13, -SY_OD / 2);
      crect.setAttribute('x', f3(Math.min(a[0], b[0]))); crect.setAttribute('y', f3(Math.min(a[1], b[1])));
      crect.setAttribute('width', f3(Math.abs(b[0] - a[0]))); crect.setAttribute('height', f3(Math.abs(b[1] - a[1])));
    }
    return {
      w: w, h: h, sc: sc, o: o,
      /* the plunger and the silicone for ml in the syringe */
      set: function (ml) {
        var d = ml * SY_ML * sc;
        mv.setAttribute('transform', o === 'v' ? 'translate(0 ' + f3(-d) + ')' : 'translate(' + f3(-d) + ' 0)');
        var s = SY_Z0 + ml * SY_ML;
        seal(ml);
        sil.setAttribute('d', ml <= 1e-6 ? '' : side([[1.45, 0.3], [1.5, SY_Z3], [2.6, SY_Z0 - 2.4], [SY_ID / 2 - 2, SY_Z0 - 0.3], [h2, SY_Z0], [h2, s + 0.4],
          [15.5, s - 0.4], [12.5, s - 1.4], [6, s - 2.8], [0, s - 3]]));
      }
    };
  }
  /* the room the chip column leaves for the standing syringe: the column ends with the scene (the model-viewer), the
     Reset of the try counted even while it is hidden, so the drawing does not change when it comes */
  function syRoom(row, cur) {
    var col = row.closest ? row.closest('.mv-parts') : null, stage = col && col.parentNode;
    var mv = stage && stage.querySelector ? stage.querySelector('model-viewer') : null;
    if (!col || !mv) return SY_MAX;
    var bottom = mv.getBoundingClientRect().bottom, used = 0, extra = 0;
    var walk = function (p) {
      for (var n = p.firstElementChild; n; n = n.nextElementSibling) {
        if (n.hidden) {
          if (n.tagName === 'BUTTON' && n.textContent.trim() === 'Reset') {
            var any = col.querySelector('.mv-part:not([hidden])');
            extra += (any ? any.getBoundingClientRect().height : 20) + 4 + 3;
          }
          continue;
        }
        var r = n.getBoundingClientRect();
        if (r.height) used = Math.max(used, r.bottom);
      }
    };
    walk(col);
    Array.prototype.forEach.call(col.querySelectorAll(':scope > .try'), walk);
    var pad = parseFloat(getComputedStyle(col).paddingBottom) || 0;
    return Math.min(SY_MAX, cur + bottom - used - pad - extra);
  }
  function syringeUp(row) {
    var field = row.querySelector('.try-v');
    var out = document.createElement('output'), figs = document.createTextNode(''), unit = document.createElement('span');
    out.className = 'try-num'; unit.className = 'try-u';
    out.appendChild(figs); out.appendChild(unit);
    out.setAttribute('aria-hidden', 'true');
    var wrap = document.createElement('div');
    wrap.className = 'try-syringes';
    row.classList.add('is-ctl', 'is-syringe');
    row.insertBefore(wrap, row.firstChild);
    row.insertBefore(out, wrap.nextSibling);
    var poured = [], b = null, dr = null, cur = 0, P = null, hgt = SY_MAX;
    function raw() { return VAL && VAL.get ? VAL.get.call(field) : field.value; }
    function setRaw(x) { if (VAL && VAL.set) VAL.set.call(field, x); else field.value = x; }
    function vol() { return num(field.getAttribute('data-volume')) || num(field.max) || SY_CAP; }
    function N() { return Math.max(1, Math.ceil(vol() / SY_CAP - 1e-9)); }
    function capOf(k) { return Math.min(SY_CAP, vol() - k * SY_CAP); }
    function total() { return poured.reduce(function (a, c) { return a + c; }, 0); }
    function off() { return field.disabled; }
    function share(t) {
      poured = [];
      for (var k = 0; k < N(); k++) { var p = Math.max(0, Math.min(capOf(k), t)); poured.push(p); t -= p; }
      if (total() <= 1e-9) cur = 0;
      cur = Math.min(cur, N() - 1);
    }
    share(num(raw()) || 0);
    /* the fills (board 3, 2026-12-16): one segment a fill under the name «Fill», the level of each segment is what is
       left in that fill, the chosen one tinted; a press or the arrows choose the fill the syringe shows */
    var fname = document.createElement('span'), seg = document.createElement('div'), cells = [];
    fname.className = 'try-n'; fname.textContent = 'Fill';
    seg.className = 'try-fills';
    seg.setAttribute('role', 'radiogroup');
    seg.setAttribute('aria-label', 'Fill of the syringe shown');
    row.parentNode.insertBefore(fname, row.nextSibling);
    row.parentNode.insertBefore(seg, fname.nextSibling);
    function choose(k) {
      if (off() || k === cur) return;
      if (glide) glide.stop();
      cur = k;
      show();
      var d = detail(cur);
      field.__syringe = d;
      row.dispatchEvent(new CustomEvent('syringe', { bubbles: true, detail: d }));
    }
    function cellsUp() {
      var n = N();
      if (cells.length === n) return;
      while (seg.firstChild) seg.removeChild(seg.firstChild);
      cells = [];
      for (var k = 0; k < n; k++) {
        var c = document.createElement('button'), i = document.createElement('i');
        c.type = 'button'; c.className = 'try-fill';
        c.setAttribute('role', 'radio');
        c.appendChild(document.createTextNode(String(k + 1)));
        i.appendChild(document.createElement('b'));
        c.appendChild(i);
        c.addEventListener('click', choose.bind(null, k));
        c.addEventListener('keydown', function (ev) {
          var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
          if (!d) return;
          ev.preventDefault();
          var k2 = Math.max(0, Math.min(N() - 1, cur + d));
          choose(k2);
          cells[k2].focus({ preventScroll: true });
        });
        seg.appendChild(c);
        cells.push(c);
      }
    }
    /* lying under 600 px, and wherever the column leaves less than SY_MIN px for it standing (a low window): never a
       squeezed syringe in between */
    function orient(room) { return (window.matchMedia && matchMedia(SY_NARROW).matches) || room < SY_LTOT * SY_SC - 0.5 ? 'h' : 'v'; }
    /* the drawing, made again when the orientation, the width, the room, the volume or the type change */
    function build() {
      var Wc = wrap.clientWidth, fs = parseFloat(getComputedStyle(wrap).fontSize) || 11;
      if (!Wc) return;
      var room = syRoom(row, b ? b.getBoundingClientRect().height : 0), o = orient(room);
      if (o === 'v') hgt = room;
      var k = [o, Wc, Math.round(hgt), vol(), fs].join();
      if (P === k) return;
      P = k;
      while (wrap.firstChild) wrap.removeChild(wrap.firstChild);
      var sc = o === 'v' ? SY_SC : Wc / SY_LTOT;
      var pitch = 10 * SY_ML * sc, need = o === 'v' ? fs * 1.15 : fs * 1.75 + 3, every = pitch >= need ? 10 : 2 * pitch >= need ? 20 : 5 * pitch >= need ? 50 : 0;
      wrap.classList.toggle('is-h', o === 'h');
      var had = b && document.activeElement === b;
      b = document.createElement('div');
      b.className = 'try-syringe';
      b.tabIndex = 0;
      b.setAttribute('role', 'slider');
      b.setAttribute('aria-orientation', o === 'v' ? 'vertical' : 'horizontal');
      var svg = syEl('svg', { 'aria-hidden': 'true', focusable: 'false' }, b);
      dr = syDraw(svg, o, sc, every, fs, 'sy' + (++syUid) + '-');
      wrap.appendChild(b);
      hand(b);
      if (had) b.focus({ preventScroll: true });
    }
    function show() {
      build();
      if (!dr) return;
      var k = cur, cap = capOf(k), left = cap - poured[k];
      dr.set(left);
      b.setAttribute('aria-label', (field.getAttribute('aria-label') || 'Silicone poured') + ', fill ' + (k + 1) + ' of ' + N());
      b.setAttribute('aria-valuemin', '0');
      b.setAttribute('aria-valuemax', f3(cap));
      b.setAttribute('aria-valuenow', f3(poured[k]));
      var pr = Math.round(poured[k]);   /* whole ml that add up: poured and left from the same rounding */
      b.setAttribute('aria-valuetext', pr + ' ml poured, ' + Math.max(0, Math.round(cap - pr)) + ' ml left of ' + Math.round(cap));
      if (off()) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
      var t = total(), u = field.getAttribute('data-unit') || 'ml', dg = num(field.getAttribute('data-digits')) || 0;
      var tx = typeof field.__show === 'function' ? field.__show(t) : t.toFixed(dg);
      if (figs.nodeValue !== tx) figs.nodeValue = tx;
      if (unit.textContent !== u) unit.textContent = u;
      if (row.classList.contains('is-off') !== off()) row.classList.toggle('is-off', off());
      cellsUp();
      cells.forEach(function (c, k) {
        var on = k === cur, cap = capOf(k), left = cap - poured[k], w = (100 * left / cap).toFixed(2) + '%';
        if (c.getAttribute('aria-checked') !== String(on)) c.setAttribute('aria-checked', String(on));
        c.tabIndex = on ? 0 : -1;
        if (c.disabled !== off()) c.disabled = off();
        c.setAttribute('aria-label', 'Fill ' + (k + 1) + ' of ' + N() + ', ' + Math.round(left) + ' ml left');
        if (c.lastChild.firstChild.style.width !== w) c.lastChild.firstChild.style.width = w;
      });
      var fc = field.getAttribute('data-fill') || row.getAttribute('data-fill');
      if (fc && wrap.__fill !== fc) { wrap.__fill = fc; wrap.style.setProperty('--syr-fill', fc); }
      moved(tryOf(row));
    }
    function detail(k) {
      return { k: k + 1, content: capOf(k) - poured[k], poured: total(), contents: poured.map(function (p, i) { return capOf(i) - p; }) };
    }
    /* fill k poured p ml: the field, the row, then the page, in this call */
    function put(k, p) {
      if (off()) return false;
      p = Math.max(0, Math.min(capOf(k), p));
      if (Math.abs(p - poured[k]) < 1e-9) return false;
      poured[k] = p;
      setRaw(String(+total().toFixed(6)));
      show();
      var d = detail(k);
      field.__syringe = d;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
      row.dispatchEvent(new CustomEvent('syringe', { bubbles: true, detail: d }));
      return true;
    }
    if (VAL && VAL.get && VAL.set) {
      try {
        Object.defineProperty(field, 'value', { configurable: true,
          get: function () { return VAL.get.call(field); },
          set: function (x) { if (glide) glide.stop(); VAL.set.call(field, x); share(num(x) || 0); show(); field.__syringe = detail(cur); } });
      } catch (e) { /* follows at its next change */ }
    }
    if (window.MutationObserver) new MutationObserver(function () { share(Math.min(total(), vol())); P = null; show(); }).observe(field, { attributes: true,
      attributeFilter: ['disabled', 'aria-label', 'data-unit', 'data-digits', 'data-volume', 'data-fill'] });
    /* regolatori 5: a key, a notch or a double click pours in a glide (the fill shown); the hand stops it */
    var glide = window.Regs && window.Regs.glider ? window.Regs.glider(function (p) { put(cur, p); }, function () { return poured[cur]; }) : null;
    function pourTo(p) { p = Math.max(0, Math.min(capOf(cur), p)); if (glide) glide.go(p); else put(cur, p); }
    function goal() { return glide ? glide.goal() : poured[cur]; }
    function hand(el) {
      var drag = null, pos = 0, inAt = 0, roll = 0;
      el.addEventListener('pointerdown', function (ev) {
        if (ev.button !== 0 || off()) return;
        if (glide) glide.stop();
        drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, p0: poured[cur] };
        pos = poured[cur];
        try { el.setPointerCapture(ev.pointerId); } catch (e) { /* an old browser */ }
        el.classList.add('is-held');
        row.classList.add('is-turning');
      });
      el.addEventListener('pointermove', function (ev) {
        if (!drag || ev.pointerId !== drag.id) return;
        var da = dr.o === 'v' ? ev.clientY - drag.y : ev.clientX - drag.x;
        drag.x = ev.clientX; drag.y = ev.clientY;
        if (!da) return;
        /* toward the tip pours, SY_DRAG px for 100 ml at every size */
        pos = Math.max(0, Math.min(capOf(cur), pos + da * SY_CAP / SY_DRAG * (ev.shiftKey ? 0.25 : 1)));
        /* regolatori 5: the plunger where the hand is, continuous (only the figure is whole ml) */
        put(cur, pos);
      });
      function end(ev) {
        if (!drag || (ev && ev.pointerId !== drag.id)) return;
        var id = drag.id;
        drag = null;
        el.classList.remove('is-held');
        row.classList.remove('is-turning');
        try { el.releasePointerCapture(id); } catch (e) { /* already */ }
      }
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
      el.addEventListener('lostpointercapture', end);
      el.addEventListener('dblclick', function () { pourTo(0); });
      el.addEventListener('pointerenter', function () { inAt = performance.now(); roll = 0; });
      el.addEventListener('wheel', function (ev) {
        var now = performance.now();
        if (off() || (document.activeElement !== el && (now - inAt < HOVER_MS || now - lastScroll < SCROLL_MS))) return;
        ev.preventDefault();
        var k = ev.deltaMode === 1 ? NOTCH / 3 : ev.deltaMode === 2 ? NOTCH : 1;
        roll += (Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY) * k;
        var n = roll < 0 ? Math.ceil(roll / NOTCH) : Math.floor(roll / NOTCH);
        if (n) { roll -= n * NOTCH; pourTo(Math.round(goal()) + n * (ev.shiftKey ? 10 : 1)); }
      }, { passive: false });
      el.addEventListener('keydown', function (ev) {
        var n = 0, big = ev.shiftKey ? 10 : 1;
        if (ev.key === 'ArrowDown' || ev.key === 'ArrowRight') n = big;
        else if (ev.key === 'ArrowUp' || ev.key === 'ArrowLeft') n = -big;
        else if (ev.key === 'PageDown') n = 10;
        else if (ev.key === 'PageUp') n = -10;
        else if (ev.key === 'Home' || ev.key === 'End') { ev.preventDefault(); pourTo(ev.key === 'Home' ? 0 : capOf(cur)); return; }
        if (!n) return;
        ev.preventDefault();
        pourTo(Math.round(goal()) + n);
      });
    }
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () { show(); });
      ro.observe(wrap);
      var col = row.closest ? row.closest('.mv-parts') : null, mvw = col && col.parentNode && col.parentNode.querySelector('model-viewer');
      if (mvw) ro.observe(mvw);
    }
    if (window.matchMedia) { var mq = matchMedia(SY_NARROW); if (mq.addEventListener) mq.addEventListener('change', show); else mq.addListener(show); }
    row.__away = function () { return total() > 1e-9; };
    row.__syringe = { els: function () { return [b]; }, poured: function () { return poured.slice(); }, fill: function () { return cur; },
      scale: function () { return dr ? dr.sc : 0; }, height: function () { return hgt; } };
    show();
  }

  /* THE DRAWN REGULATORS (board 3 of drafts/research/controls_fix, approved by Federico 2026-12-16: «stesso stile,
     lettere e numeri non attaccati, ben proporzionati, parti di una stessa libreria»). Each is one <canvas> painted in
     device pixels by window.Regs (above this block): one style sheet (Regs.STYLE), one light, one index (the point 6 x 4
     in the accent), figures in the site font at --fs-xs with at least GAP px of white round their ink. A row
         <div class="try-row" data-control="tape|tape-curved|slide|crank|holes|map"><input class="try-v" ...></div>
     reads its field as the wheel does (min, max, value, step, data-fine, data-digits, data-unit, data-sign, data-home,
     aria-label, field.__show) and writes it back in the call of the pointer or key event that moved it, then "input"
     and "change" leave in that call (the page sets its nodes and asks for a frame there: the model is drawn in the
     next frame, the regulator in this one). A page that writes field.value, min, max or disabled is followed in that
     call. Per kind:
       tape          a straight graduated tape under the fixed point (a linear travel: Z of the platform). The scale is
                     the mechanical range (data-lo, data-hi, else min and max as the row was made); min and max are what
                     is free now (past them the ticks are faint, a
                     tick of the whole band at each stop). data-pxu px of hand a unit (2), data-ticks "minor,mid,major,every"
                     (1,5,10,20). The hand takes the scale: drag right, smaller values under the point.
       tape-curved   the same tape bent on the one radius ARC_R (an angle: joints, tilt), pxu 4 when the range fits in
                     480 px, else 2; figures signed.
       slide         a rail with its scale, a lit carriage and the two stops (the sliding pins of the guide): detents
                     every data-detent (else step) plus the two stops; data-major ticks (5 detents).
       crank         the crank of the bench at its proportions, endless both ways: the field in turns, one turn of the
                     hand round the hub one turn; arrows 1/24 turn, Page one turn.
       holes         positions on their true arc, a pin in the chosen hole and the link from the pivot (the release hole
                     of the bench): the stations min, min + step ... max, in degrees from the vertical; data-labels the
                     stations that carry a figure (all if absent). Press or drag: the hole the finger points at.
       map           the plan of the points (the artifact): data in <script type="application/json" class="try-map">
                     inside the row ({box, paths, pts}); the field is the index from 1. The name of the point under the
                     mouse is read on the line of the row in a muted tone, and becomes the value on the press. */
  var RG_KINDS = { tape: 1, 'tape-curved': 1, slide: 1, crank: 1, holes: 1, map: 1 };
  function rgUp(row, kind) {
    var R = window.Regs, field = row.querySelector('.try-v');
    if (!R || !R.tape) return false;
    var out = document.createElement('output'), figs = document.createTextNode(''), unit = document.createElement('span');
    out.className = 'try-num'; unit.className = 'try-u';
    out.appendChild(figs); out.appendChild(unit);
    out.setAttribute('aria-hidden', 'true');
    row.classList.add('is-ctl', 'is-rg', 'is-' + kind);
    function raw() { return VAL && VAL.get ? VAL.get.call(field) : field.value; }
    function setRaw(x) { if (VAL && VAL.set) VAL.set.call(field, x); else field.value = x; }
    function at(n) { return num(field.getAttribute(n)); }
    function value() { return num(raw()); }
    var lo0 = at('data-lo'), hi0 = at('data-hi');
    if (lo0 === null) lo0 = num(field.min);
    if (hi0 === null) hi0 = num(field.max);
    var stp = at('data-step') || num(field.step) || 1, fine = at('data-fine') || stp, rest = value();
    function free() { var a = num(field.min), b = num(field.max); return [a === null ? lo0 : a, b === null ? hi0 : b]; }
    function digits() { var d = at('data-digits'); return d !== null ? Math.max(0, Math.min(6, Math.round(d))) : decimals(fine); }
    function text(v) {
      if (v === null || v === undefined) return raw();
      if (typeof field.__show === 'function') return field.__show(v);
      var t = Math.abs(v).toFixed(digits()), zero = Number(t) === 0;
      if (v < 0 && !zero) return '−' + t;
      return (v > 0 && !zero && field.getAttribute('data-sign') === 'always' ? '+' : '') + t;
    }
    function said(v) { var u = field.getAttribute('data-unit') || ''; return text(v) + (u === '°' || u === '%' ? u : u ? ' ' + u : ''); }
    var home = at('data-home');
    if (home === null) home = rest === null ? 0 : rest;
    var api = null, st = null, map = null, peeking = null;
    var o = { label: field.getAttribute('aria-label') || '', fmt: said, home: home, v: rest === null ? 0 : rest };
    if (kind === 'tape' || kind === 'tape-curved') {
      var curved = kind === 'tape-curved', tks = (field.getAttribute('data-ticks') || '').split(',').map(Number);
      var pxu = at('data-pxu') || (curved ? ((hi0 - lo0) * 4 <= 480 ? 4 : 2) : 2);
      o.lo = lo0; o.hi = hi0; o.fine = fine; o.step = stp; o.pxu = pxu; o.curved = curved; o.free = free; o.arcR = at('data-arc-r');
      o.minor = tks[0] || 1; o.mid = tks[1] || 5; o.major = tks[2] || 10; o.every = tks[3] || (curved && pxu === 4 ? 10 : 20);
      if (curved) o.lab = function (u) { return (u > 0 ? '+' : u < 0 ? '−' : '') + Math.abs(Math.round(u)); };
      api = R.tape(row, o);
    } else if (kind === 'slide') {
      var det = at('data-detent') || stp;
      o.lo = lo0; o.hi = hi0; o.detent = det; o.fine = det; o.step = det; o.minor = det; o.major = at('data-major') || 5 * det;
      api = R.slide(row, o);
    } else if (kind === 'crank') {
      api = R.crank(row, o);
    } else if (kind === 'holes') {
      var labs = (field.getAttribute('data-labels') || '').split(',').filter(Boolean).map(Number), list = [];
      for (var h = lo0; h <= hi0 + 1e-9; h += stp) list.push(+h.toFixed(6));
      st = list;
      o.stations = list.map(function (v) { return [v, !labs.length || labs.some(function (l) { return Math.abs(l - v) < 1e-9; }) ? String(Math.round(v)) : '']; });
      o.rows = at('data-rows') || 4; o.pivot = field.getAttribute('data-pivot') || 'tl';
      o.base = at('data-base') === null ? -90 : at('data-base'); o.dir = at('data-dir') || 1;
      o.i = idx(o.v);
      o.fmt = function (i) { return said(st[i]); };
      api = R.selector(row, o);
    } else if (kind === 'map') {
      var src = row.querySelector('script.try-map');
      try { map = JSON.parse(src ? src.textContent : 'null'); } catch (e) { map = null; }
      if (!map) return false;
      o.data = map; o.i = Math.max(-1, Math.round(o.v) - 1);
      o.name = function (i) { return typeof field.__show === 'function' ? field.__show(i + 1) : String(i + 1); };
      o.fmt = function (i) { return o.name(i); };
      /* the name under the mouse on the line only: the state is not read back from the field here, since the map calls
         this before the hand's value has reached the field (a press was undone, regolatori 4) */
      o.peek = function (t) { peeking = t; line(); };
      api = R.map(row, o);
    }
    function idx(v) {
      var b = 0;
      for (var i = 1; i < st.length; i++) if (Math.abs(st[i] - v) < Math.abs(st[b] - v)) b = i;
      return b;
    }
    /* the state of the drawing from the value of the field */
    function stateOf(v) {
      if (v === null) return null;
      if (kind === 'holes') return { i: idx(v) };
      /* the map: no divot chosen below 1 (the artifact, its pointer on the board), drawn without its index */
      if (kind === 'map') return { i: Math.max(-1, Math.min(map.pts.length - 1, Math.round(v) - 1)) };
      return { v: v };
    }
    function valueOf(S) { return kind === 'holes' ? st[S.i] : kind === 'map' ? S.i + 1 : S.v; }
    row.insertBefore(out, row.firstChild);
    var lbl = o.label;
    function line() {
      var v = value(), u = field.getAttribute('data-unit') || '', tx = peeking || text(v);
      if (figs.nodeValue !== tx) figs.nodeValue = tx;
      var uu = peeking ? '' : u;
      if (unit.textContent !== uu) { unit.textContent = uu; unit.classList.toggle('is-tight', uu === '°' || uu === '%' || uu === ''); }
      out.classList.toggle('is-peek', !!peeking);
    }
    function sync() {
      var v = value(), off = field.disabled;
      line();
      if (row.classList.contains('is-off') !== off) row.classList.toggle('is-off', off);
      var l2 = field.getAttribute('aria-label') || '';
      if (l2 !== lbl) { lbl = l2; api.el.setAttribute('aria-label', l2); }
      var s = stateOf(v), ch = api.look.off !== off;
      api.look.off = off;
      if (s) api.set(s, true); else if (ch) api.paint();
      moved(tryOf(row));
    }
    /* the hand moved it: the field, the line, then the page, in this call */
    api.on(function (S) {
      var v = valueOf(S);
      if (field.disabled || v === null || v === undefined) return;
      var v0 = value();
      if (v0 !== null && Math.abs(v - v0) < 1e-9) return;
      setRaw(String(+(+v).toFixed(6)));
      peeking = null;
      sync();
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
    });
    if (VAL && VAL.get && VAL.set) {
      try {
        Object.defineProperty(field, 'value', { configurable: true,
          get: function () { return VAL.get.call(field); },
          set: function (x) {
            /* a page that writes another value (Reset) ends a glide; the same value written back does not */
            var was = value(); VAL.set.call(field, x);
            if (api.stopGlide && was !== null && Math.abs((num(x) || 0) - was) > 1e-6) api.stopGlide();
            sync();
          } });
      } catch (e) { /* the row then follows at its next change */ }
    }
    if (window.MutationObserver) new MutationObserver(sync).observe(field, { attributes: true, attributeFilter: WATCH });
    row.__away = function () { var v = value(); return rest !== null && v !== null && Math.abs(v - rest) > 1e-9; };
    row.__rg = api;
    sync();
    return true;
  }

  function upgrade(row) {
    if (row.__try) return;
    var field = row.querySelector('.try-v');
    if (!field) return;
    row.__try = true;
    if (row.getAttribute('data-control') === 'syringe') { syringeUp(row); return; }
    if (RG_KINDS[row.getAttribute('data-control')] && rgUp(row, row.getAttribute('data-control'))) return;
    var isWheel = row.getAttribute('data-control') === 'wheel';
    var old = row.querySelectorAll('.try-step');
    var down = old.length > 1 ? old[0] : null, up = old.length > 1 ? old[old.length - 1] : null;
    var own = !down;                          /* the buttons are made here */
    var out = document.createElement('output'), figs = document.createTextNode(''), unit = document.createElement('span');
    out.className = 'try-num';
    unit.className = 'try-u';
    out.appendChild(figs);
    out.appendChild(unit);
    var wheel = null, cv = null, ctx = null, WL = null, img = null, key = '', pos = null, look = null, note = null, drag = null;

    function raw() { return VAL && VAL.get ? VAL.get.call(field) : field.value; }
    function setRaw(x) { if (VAL && VAL.set) VAL.set.call(field, x); else field.value = x; }
    function lo() { return num(field.min); }
    function hi() { return num(field.max); }
    function clamp(v) { return Math.max(lo(), Math.min(hi(), v)); }
    function numeric() { return field.type === 'number' && lo() !== null && hi() !== null && hi() >= lo(); }
    function off() { return field.disabled; }
    function value() { return num(raw()); }
    function stepOf() {
      var s = num(field.getAttribute('data-step')) || num(field.step) || num(field.getAttribute('data-key-step'));
      return s && s > 0 ? s : Math.max(1e-6, (hi() - lo()) / 100);
    }
    function fineOf() {
      var f = num(field.getAttribute('data-fine'));
      if (f && f > 0) return f;
      return isWheel ? stepOf() / 10 : stepOf();
    }
    function digits() {
      var d = num(field.getAttribute('data-digits'));
      if (d !== null) return Math.max(0, Math.min(6, Math.round(d)));
      return own || isWheel ? decimals(isWheel ? fineOf() : stepOf()) : 0;
    }
    /* the value as the row shows it: its digits, an English point, a true minus */
    function text() {
      var v = value();
      if (field.type !== 'number' || v === null) return raw();
      if (typeof field.__show === 'function') return field.__show(v);
      var t = Math.abs(v).toFixed(digits()), zero = Number(t) === 0;
      if (v < 0 && !zero) return '−' + t;
      return (v > 0 && !zero && field.getAttribute('data-sign') === 'always' ? '+' : '') + t;
    }
    /* THE WHEEL: the drum is painted (whPaint) for the arc s rolled, in px, in the call that changes the value or
       the hand. A drag rolls the surface as far as the hand: the whole span of the control in WH_STROKE px (or
       data-stroke on the field or the row), whatever the size of the drum; the span is data-span, else max - min as
       the row was made, so a page that tightens min and max as other axes move does not change the gain. A wheel
       with no ends (more than WH_ENDLESS steps) keeps the ratio of before, a step every WH_STEP_PX. The surface holds
       what the hand rolled while it stands within half a fine change of the value; a stop holds both. */
    var span = 0, ref = null, cssW = 0, cssH = 0;
    function spanOf() {
      if (!(span > 0)) span = num(field.getAttribute('data-span')) || ((hi() || 0) - (lo() || 0));
      return span > 0 ? span : 1;
    }
    function gain() {
      var st = num(field.getAttribute('data-stroke')) || num(row.getAttribute('data-stroke'));
      if (!st && spanOf() / stepOf() > WH_ENDLESS) return stepOf() / WH_STEP_PX;
      return spanOf() / (st > 0 ? st : WH_STROKE);
    }
    function arc() {
      var p = pos === null ? value() : pos;
      if (ref === null) ref = p === null ? 0 : p;
      return ((p === null ? ref : p) - ref) / gain();
    }
    function turn() {
      if (!WL) return;
      var s = arc(), k = s.toFixed(4) + look.hover + look.off;
      if (k === key) return;
      key = k;
      whPaint(WL, img, s, look);
      ctx.putImageData(img, 0, 0);
    }
    /* the canvas in whole device pixels: device-pixel-content-box where the browser gives it, else CSS x ratio */
    function measure(w, h, W, H) {
      if (!w || !h) return false;
      var d = window.devicePixelRatio || 1;
      /* the device box is taken when it agrees with the ratio (an emulated ratio does not move it) */
      if (Math.abs(W - w * d) > 1.5 || Math.abs(H - h * d) > 1.5) W = H = 0;
      W = W || Math.round(w * d);
      H = H || Math.round(h * d);
      if (WL && W === WL.Wp && H === WL.Hp && w === cssW && h === cssH) return true;
      cssW = w; cssH = h;
      cv.width = W; cv.height = H;
      look.c = whTokens(wheel);
      WL = whLayout(W, H, w, h);
      img = ctx.createImageData(W, H);
      key = '';
      turn();
      return true;
    }
    /* everything the row shows, from the field as it is now */
    function sync() {
      var tx = text(), u = field.getAttribute('data-unit') || '', v = value(), o = off(), n = numeric();
      var atLo = n && v !== null && v <= lo() + 1e-9, atHi = n && v !== null && v >= hi() - 1e-9;
      if (figs.nodeValue !== tx) figs.nodeValue = tx;
      if (unit.textContent !== u) {
        unit.textContent = u;
        unit.classList.toggle('is-tight', u === '°' || u === '%' || u === '');
      }
      if (row.classList.contains('is-off') !== o) row.classList.toggle('is-off', o);
      if (own && down) { down.disabled = o || atLo; up.disabled = o || atHi; }
      var label = field.getAttribute('aria-label') || '';
      if (wheel) {
        if (n) {
          wheel.setAttribute('aria-valuemin', String(lo()));
          wheel.setAttribute('aria-valuemax', String(hi()));
          if (v !== null) wheel.setAttribute('aria-valuenow', String(v));
        }
        wheel.setAttribute('aria-valuetext', tx + (u ? ' ' + u : ''));
        if (label) wheel.setAttribute('aria-label', label);
        if (o) wheel.setAttribute('aria-disabled', 'true'); else wheel.removeAttribute('aria-disabled');
        /* the surface stands where the value is (regolatori 5: the value is the hand's own, continuous; a page that
           writes the field, a reset, a stop or a glide, puts it there too, at every change and not by half steps) */
        if (v !== null) pos = v;
        look.off = o;
        turn();
      } else if (label) {
        out.setAttribute('aria-label', label + ': ' + tx + (u ? ' ' + u : ''));
      }
      var sMin = field.getAttribute('data-stop-min'), sMax = field.getAttribute('data-stop-max');
      if (sMin !== null || sMax !== null || note !== null) {
        var s = atLo && sMin ? sMin : atHi && sMax ? sMax : '';
        if (s !== note) { note = s; stops(row, s); }
      }
      moved(tryOf(row));
    }
    /* a new value: the field, the row, then the page, all in this call */
    function put(v) {
      if (off() || !numeric()) return false;
      v = clamp(v);
      var v0 = value();
      if (v0 !== null && Math.abs(v - v0) < 1e-9) return false;
      setRaw(String(+v.toFixed(6)));
      sync();
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
    /* regolatori 5: a step (a key, a notch, a press of − or +) is reached in a glide, counted from where the value is
       going; the hand stops the glide and takes the value where it is */
    var glide = window.Regs && window.Regs.glider ? window.Regs.glider(function (v) { put(v); turn(); }, value) : null;
    function goTo(v) { if (off() || !numeric()) return; v = clamp(v); if (glide) glide.go(v); else put(v); }
    function stepBy(n, fine) {
      if (off() || !numeric()) return;
      var v0 = glide ? glide.goal() : value();
      if (v0 === null) v0 = clamp(0);
      goTo(snap(v0 + n * (fine ? fineOf() : stepOf()), fineOf()));
    }
    /* the wheel: a fine step a notch or an arrow, ten with Shift */
    function fineBy(n, ten) { stepBy(n * (ten ? 10 : 1), true); }

    /* the page writes the field when it likes (a clamp, a reset): the row follows in that call */
    if (VAL && VAL.get && VAL.set) {
      try {
        Object.defineProperty(field, 'value', {
          configurable: true,
          get: function () { return VAL.get.call(field); },
          set: function (x) {
            var was = value(); VAL.set.call(field, x);
            if (glide && glide.busy() && was !== null && Math.abs((num(x) || 0) - was) > 1e-6) glide.stop();
            sync();
          }
        });
      } catch (e) { /* the row then follows at its next change */ }
    }
    if (window.MutationObserver) {
      new MutationObserver(sync).observe(field, { attributes: true, attributeFilter: WATCH });
    }

    /* a button held repeats its own click; the click the release sends was done at the press */
    function hold(b) {
      var t1 = 0, t2 = 0, swallow = false;
      function fire() { if (b.disabled) stop(); else b.click(); }
      function stop() {
        window.clearTimeout(t1);
        window.clearInterval(t2);
        t1 = t2 = 0;
        window.removeEventListener('pointerup', release, true);
        window.removeEventListener('pointercancel', release, true);
      }
      function release() { stop(); window.setTimeout(function () { swallow = false; }, 0); }
      b.addEventListener('pointerdown', function (ev) {
        if (ev.button !== 0 || b.disabled || t1 || t2) return;
        var touch = ev.pointerType === 'touch';       /* a finger may be scrolling: its first step waits for the click */
        if (!touch) { swallow = true; fire(); }
        t1 = window.setTimeout(function () {
          t1 = 0;
          swallow = true;
          if (touch) fire();
          t2 = window.setInterval(fire, REPEAT_MS);
        }, HOLD_MS);
        window.addEventListener('pointerup', release, true);
        window.addEventListener('pointercancel', release, true);
      });
      row.addEventListener('click', function (ev) {
        if (swallow && ev.isTrusted && (ev.target === b || b.contains(ev.target))) { ev.stopPropagation(); ev.preventDefault(); }
      }, true);
    }
    function button(sign) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'try-step';
      b.textContent = sign < 0 ? '−' : '+';
      b.addEventListener('click', function (ev) { stepBy(sign, ev.shiftKey); });
      return b;
    }

    row.classList.add('is-ctl');
    if (isWheel) {
      wheel = document.createElement('div');
      wheel.className = 'try-wheel';
      cv = document.createElement('canvas');
      cv.className = 'try-wheel-c';
      cv.setAttribute('aria-hidden', 'true');
      wheel.appendChild(cv);
      ctx = cv.getContext('2d');
      look = { hover: false, off: false, c: null };
      wheel.tabIndex = 0;
      wheel.setAttribute('role', 'slider');
      wheel.setAttribute('aria-orientation', 'horizontal');
      out.setAttribute('aria-hidden', 'true');
      if (down) down.hidden = up.hidden = true;
      row.classList.add('is-wheel');
      row.insertBefore(wheel, row.firstChild);
      row.insertBefore(out, wheel.nextSibling);
    } else {
      if (own) {
        down = button(-1);
        up = button(1);
        row.insertBefore(down, row.firstChild);
        row.appendChild(up);
      }
      row.insertBefore(out, down.nextSibling);
      down.classList.add('is-minus');
      up.classList.add('is-plus');
      hold(down);
      hold(up);
      var signs = function () { sign(down); sign(up); };
      signs();
      if (window.ResizeObserver) new ResizeObserver(signs).observe(up);
      drawn.push({ el: up, fn: signs });
    }
    var first = value(), rest = first === null ? null : first;
    row.__away = function () { var v = value(); return rest !== null && v !== null && Math.abs(v - rest) > 1e-9; };
    function home() {
      var h = num(field.getAttribute('data-home'));
      return h !== null ? h : rest;
    }
    function label() {
      /* the buttons made here are named after the field */
      var name = field.getAttribute('aria-label') || '';
      if (own && down && name) { down.setAttribute('aria-label', name + ', down'); up.setAttribute('aria-label', name + ', up'); }
    }
    label();

    if (wheel) {
      /* a drag along the wheel: captured, so it counts anywhere, past the drum and out of the window; linear; the
         press focuses the wheel as any press does (no ring from the mouse, the keys work after it) */
      wheel.addEventListener('pointerdown', function (ev) {
        if (ev.button !== 0 || off() || !numeric()) return;
        if (glide) glide.stop();
        var v = value();
        pos = v === null ? clamp(0) : v;
        drag = { id: ev.pointerId, x: ev.clientX, moved: false };
        try { wheel.setPointerCapture(ev.pointerId); } catch (e) { /* an old browser */ }
        look.hover = true;
        turn();
      });
      wheel.addEventListener('pointermove', function (ev) {
        if (!drag || ev.pointerId !== drag.id) return;
        var dx = ev.clientX - drag.x;
        if (!dx) return;
        drag.x = ev.clientX;
        if (!drag.moved) { drag.moved = true; row.classList.add('is-turning'); }
        /* the surface rolls as far as the hand (a quarter with Shift); at a stop the value and the surface stop.
           regolatori 5: the value is where the hand is, continuous, never rounded to a step (only its figure is) */
        pos = clamp(pos + dx * gain() * (ev.shiftKey ? WH_SHIFT : 1));
        var v = pos;
        if (put(v)) {
          /* the page may have held it (a stop that moved): the hand holds what the field holds */
          var got = value();
          if (got !== null && Math.abs(got - v) > 1e-9) pos = got;
        }
        turn();
      });
      var end = function (ev) {
        if (!drag || (ev && ev.pointerId !== drag.id)) return;
        var id = drag.id;
        drag = null;
        row.classList.remove('is-turning');
        look.hover = wheel.matches(':hover') && !!window.matchMedia && matchMedia('(hover:hover)').matches;
        try { wheel.releasePointerCapture(id); } catch (e) { /* already */ }
        turn();
      };
      wheel.addEventListener('pointerup', end);
      wheel.addEventListener('pointercancel', end);
      wheel.addEventListener('lostpointercapture', end);
      wheel.addEventListener('dblclick', function () {
        var h = home();
        if (h !== null && !off() && numeric()) goTo(h);
      });
      /* the mouse wheel and the trackpad: a notch, a fine change (ten with Shift) */
      var inAt = 0, roll = 0;
      wheel.addEventListener('pointerenter', function (ev) {
        inAt = performance.now();
        roll = 0;
        if (ev.pointerType === 'mouse' && !off()) { look.hover = true; turn(); }
      });
      wheel.addEventListener('pointerleave', function () { if (!drag && look.hover) { look.hover = false; turn(); } });
      wheel.addEventListener('wheel', function (ev) {
        var now = performance.now();
        if (off() || !numeric() || (document.activeElement !== wheel && (now - inAt < HOVER_MS || now - lastScroll < SCROLL_MS))) return;
        ev.preventDefault();
        var k = ev.deltaMode === 1 ? NOTCH / 3 : ev.deltaMode === 2 ? NOTCH : 1;
        var side = Math.abs(ev.deltaX) > Math.abs(ev.deltaY);
        roll += (side ? (ev.shiftKey ? -ev.deltaX : ev.deltaX) : -ev.deltaY) * k;
        var n = roll < 0 ? Math.ceil(roll / NOTCH) : Math.floor(roll / NOTCH);
        if (n) { roll -= n * NOTCH; fineBy(n, ev.shiftKey); }
      }, { passive: false });
      wheel.addEventListener('keydown', function (ev) {
        var n = 0;
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowUp') n = 1;
        else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowDown') n = -1;
        else if (ev.key === 'PageUp') n = 10;
        else if (ev.key === 'PageDown') n = -10;
        else if (ev.key === 'Home' || ev.key === 'End') {
          ev.preventDefault();
          if (!off() && numeric()) goTo(ev.key === 'Home' ? lo() : hi());
          return;
        }
        if (!n) return;
        ev.preventDefault();
        if (Math.abs(n) === 1) fineBy(n, ev.shiftKey); else stepBy(n / 10, false);
      });
      row.__arc = arc;
      var again = function () { var r = cv.getBoundingClientRect(); measure(r.width, r.height); };
      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function (en) {
          var e = en[0], r = e.contentRect, d = e.devicePixelContentBoxSize && e.devicePixelContentBoxSize[0];
          measure(r.width, r.height, d ? d.inlineSize : 0, d ? d.blockSize : 0);
        });
        try { ro.observe(cv, { box: 'device-pixel-content-box' }); } catch (e) { ro.observe(cv); }
      } else {
        drawn.push({ el: wheel, fn: again });
        again();
      }
    }
    sync();
  }

  /* THE STICK (2026-12-15, Federico: «un analogico come quello del joystick della PlayStation o dell'Xbox»): the
     fourth control, only for a continuous setting on two axes. The page writes
         <div class="try-stick" aria-label="Marker tilt"></div>
     (optional: data-dead, a dead zone as a share of the travel, default 0; data-curve, the power of the curve,
     default 1; class is-off or aria-disabled="true" to switch it off) and listens to its event "stick",
     detail = { x, y, rx, ry, held, end }:
       x, y   WHERE THE KNOB IS, each in [-1, 1] inside the unit disc, x to the right, y up (past the dead zone,
              raised to the curve: with the defaults x = rx, y = ry);
       rx, ry the raw deflection (where the knob is drawn), held true while a hand or a key holds it, end true on
              the last event of a return (x = y = 0).
     COMMAND OF POSITION (2026-12-15 evening, Federico: «deve essere molto più reattivo col movimento e univoco,
     deterministico [...] se l'analogico tende a tornare al centro, al centro quindi la faccia deve essere nella
     posizione corretta»): the page makes its pose a function of x, y only, no speed, no integration, no state. The
     event leaves in the same call as the pointer move that moved the knob, so the page can set its nodes before the
     next frame; a knob held still sends nothing and nothing moves. Let go, the knob goes back to the middle by
     itself in STICK_BACK ms on a smooth curve (an event every frame, the last with end = true at exactly 0), as a
     real stick does. The knob is grabbed where it is pressed (anywhere in the well, also halfway back) and follows
     the hand as far as the rim; the mouse, a finger (touch-action none, pointer captured) and the arrow keys (a held
     arrow pushes the knob toward the rim at a constant speed, the whole travel in STICK_KEY s, Shift four times
     slower, two arrows together go diagonally; let go, the knob goes back). el.stick is { x, y, rx, ry, held }. */
  /* the drawing and the hand of the stick are Regs.stick (board 3, form A, approved 2026-12-16): a round well and a
     lit dome as knob, the rim the stop in that direction, data-g px of hand a degree (2) up to data-max degrees (55.5),
     data-lim the 36 real stops every 10 degrees (from the direction to the right, counterclockwise) when they differ
     with the direction; arrows put the knob on the rim on that side (Shift a quarter), let go it comes back to the
     middle in 130 ms, the one animation. */
  function stickUp(el) {
    if (el.__stick) return;
    var R = window.Regs;
    if (!R || !R.stick) return;
    el.__stick = true;
    var old = el.querySelector('.try-stick-knob');
    if (old) old.parentNode.removeChild(old);
    el.removeAttribute('tabindex');
    /* data-lim is read again whenever it changes (regolatori 4): the page writes it once the model and the camera
       are known, since the joint's stop in a direction of the knob depends on how the window sees the marker */
    var limS = null, L36 = [];
    function lim(th) {
      var t = el.getAttribute('data-lim') || '';
      if (t !== limS) { limS = t; L36 = t.split(',').map(Number).filter(function (x) { return isFinite(x) && x > 0; }); }
      if (L36.length !== 36) return num(el.getAttribute('data-max')) || 55.5;
      var x = ((th % 360) + 360) % 360 / 10, i = Math.floor(x) % 36, j = (i + 1) % 36, s = x - Math.floor(x);
      return L36[i] * (1 - s) + L36[j] * s;
    }
    var keyHeld = false, wasHeld = false;
    el.stick = { x: 0, y: 0, rx: 0, ry: 0, held: false };
    function isOff() { return el.classList.contains('is-off') || el.getAttribute('aria-disabled') === 'true'; }
    var api = R.stick(el, { G: num(el.getAttribute('data-g')) || 2, max: num(el.getAttribute('data-max')) || 55.5, lim: lim,
      label: el.getAttribute('aria-label') || 'Stick',
      text: function (S) { var d = Math.min(1, Math.sqrt(S.x * S.x + S.y * S.y)); return d ? Math.round(d * 100) + ' percent of the stop, toward ' + Math.round((Math.atan2(S.y, S.x) * 180 / Math.PI + 360) % 360) + ' degrees' : 'Centre'; } });
    api.el.setAttribute('aria-roledescription', 'joystick');
    function send(S) {
      var held = api.look.press || keyHeld;
      el.stick.x = el.stick.rx = S.x; el.stick.y = el.stick.ry = S.y; el.stick.held = held;
      el.classList.toggle('is-held', held);
      var end = !held && !S.x && !S.y;
      if (end && !wasHeld && !el.__moved) return;
      wasHeld = held; el.__moved = !end;
      el.dispatchEvent(new CustomEvent('stick', { bubbles: true, detail: { x: S.x, y: S.y, rx: S.x, ry: S.y, held: held, end: end } }));
    }
    api.on(send);
    api.el.addEventListener('keydown', function (ev) { if (/^Arrow/.test(ev.key) && !isOff()) keyHeld = true; }, true);
    api.el.addEventListener('keyup', function (ev) { if (/^Arrow/.test(ev.key)) keyHeld = false; }, true);
    function offNow() {
      var o = isOff();
      if (o === api.look.off) return;
      api.look.off = o;
      if (o) { keyHeld = false; api.set({ x: 0, y: 0 }); } else api.paint();
    }
    if (window.MutationObserver) new MutationObserver(function () { el.classList.toggle('is-off', el.getAttribute('aria-disabled') === 'true'); offNow(); })
      .observe(el, { attributes: true, attributeFilter: ['aria-disabled'] });
    offNow();
  }

  function scan(root) {
    if (!root || root.nodeType !== 1 && root.nodeType !== 9) return;
    if (root.classList && root.classList.contains('try-stick')) stickUp(root);
    var sticks = root.querySelectorAll ? root.querySelectorAll('.try-stick') : [];
    for (var si = 0; si < sticks.length; si++) stickUp(sticks[si]);
    if (root.classList && root.classList.contains('try-row')) upgrade(root);
    else if (root.closest) { var up = root.closest('.try-row'); if (up) upgrade(up); }
    var rows = root.querySelectorAll ? root.querySelectorAll('.try-row') : [];
    for (var i = 0; i < rows.length; i++) upgrade(rows[i]);
    readouts(root.nodeType === 9 ? root : (tryOf(root) || root));
    var boxes = root.querySelectorAll ? root.querySelectorAll('.try') : [];
    for (i = 0; i < boxes.length; i++) moved(boxes[i]);
    moved(tryOf(root));
  }
  window.tryControls = { scan: scan };
  function start() {
    scan(document);
    if (!window.MutationObserver) return;
    /* the rows go in the chip column of a window, when its model has loaded: only those are watched */
    var mo = new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var a = list[i].addedNodes;
        for (var j = 0; j < a.length; j++) if (a[j].nodeType === 1) scan(a[j]);
      }
    });
    Array.prototype.forEach.call(document.querySelectorAll('.mv-parts, [data-try-root]'), function (c) {
      mo.observe(c, { childList: true, subtree: true });
    });
  }
  /* try-controls.js is read by the page right after its chip column (motore 9): the rows there now are dressed at
     once, and a row a script of the page adds later is dressed in the task that adds it, before any paint */
  if (document.readyState === 'loading') {
    scan(document);
    var early = window.MutationObserver ? new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var t = list[i].target, a = list[i].addedNodes;
        if (!t.closest || !t.closest('.mv-parts, [data-try-root]')) {
          for (var j = 0; j < a.length; j++) if (a[j].nodeType === 1 && a[j].matches('.mv-parts, [data-try-root]')) scan(a[j]);
          continue;
        }
        for (j = 0; j < a.length; j++) if (a[j].nodeType === 1) scan(a[j]);
      }
    }) : null;
    if (early) early.observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener('DOMContentLoaded', function () { if (early) early.disconnect(); start(); });
  } else start();
})();
