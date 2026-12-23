/* v9.718: lightweight drifting node field behind every SYS//ONLINE banner (respects reduced motion). */
(function () {
  'use strict';
  var states = [], rafId = 0, last = 0, motionOn = true, resizeBound = false, pulseLevel = 0;
  function prefersReduce() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function parseColor(str) {
    str = String(str || '').trim();
    var m = str.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (m) {
      var h = m[1].length === 3 ? m[1].replace(/(.)/g, '$1$1') : m[1];
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    m = str.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
    if (m) return [Math.round(+m[1]), Math.round(+m[2]), Math.round(+m[3])];
    return null;
  }
  function accentOf(banner) {
    try {
      var cs = getComputedStyle(banner);
      var c = parseColor((cs.getPropertyValue('--tab') || cs.getPropertyValue('--accent') || '').trim());
      if (!c) { var dot = banner.querySelector('.cy-dot'); if (dot) c = parseColor(getComputedStyle(dot).backgroundColor); }
      if (!c) c = parseColor(cs.color);
      if (c) {
        if (document.body && document.body.classList.contains('light-theme')) c = [Math.round(c[0] * 0.58), Math.round(c[1] * 0.62), Math.round(c[2] * 0.66)];
        return c;
      }
    } catch (e) {}
    return [34, 211, 238];
  }
  /* v9.730: one colour per engine category, mirroring the --cat accents in the skin CSS
     (gen, cyber, code, osint, dns, reg, img, tor, social, plugins). */
  var CAT_HEX = ['#22d3ee', '#a78bfa', '#4ade80', '#f87171', '#fbbf24', '#94a3b8', '#fb7185', '#d946ef', '#2dd4bf', '#f472b6'];
  var catCache = null;
  function catColors() {
    if (!catCache) catCache = CAT_HEX.map(function (h) { return parseColor(h); });
    return catCache;
  }
  function dotRgb(c) {
    if (document.body && document.body.classList.contains('light-theme'))
      return Math.round(c[0] * 0.58) + ',' + Math.round(c[1] * 0.62) + ',' + Math.round(c[2] * 0.66);
    return c[0] + ',' + c[1] + ',' + c[2];
  }
  function makeNode(w, h, i, count) {
    var x = ((i + 0.5) / count) * w + (Math.random() - 0.5) * (w / count) * 0.7;
    var y = Math.random() * h;
    var ang = Math.random() * Math.PI * 2;
    var speed = 0.09 + Math.random() * 0.19;
    var cols = catColors();
    return {
      x: Math.max(4, Math.min(w - 4, x)), y: Math.max(4, Math.min(h - 4, y)),
      vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed,
      col: cols[i % cols.length],
      r: 1.1 + Math.random() * 1.4, tw: Math.random() * Math.PI * 2
    };
  }
  function resize(state) {
    if (!state.banner || !state.banner.isConnected) return;
    var r = state.banner.getBoundingClientRect();
    var w = Math.round(r.width), h = Math.round(r.height);
    if (!w || !h) { state.w = 0; state.h = 0; return; }
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (state.w === w && state.h === h && state.dpr === dpr && state.ctx) return;
    state.w = w; state.h = h; state.dpr = dpr;
    state.canvas.width = Math.max(1, Math.round(w * dpr));
    state.canvas.height = Math.max(1, Math.round(h * dpr));
    state.ctx = state.canvas.getContext('2d');
    if (state.ctx) state.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var count = Math.max(10, Math.min(22, Math.round(w / 95)));
    state.nodes = [];
    for (var i = 0; i < count; i++) state.nodes.push(makeNode(w, h, i, count));
    state.color = accentOf(state.banner);
    state.lastColorAt = 0;
  }
  function draw(state, dt, now) {
    if (!state.ctx || !state.w || !state.h) return;
    var w = state.w, h = state.h, ctx = state.ctx, nodes = state.nodes;
    if (!state.lastColorAt || now - state.lastColorAt > 1400) { state.color = accentOf(state.banner); state.lastColorAt = now; }
    var col = state.color, step = Math.max(0.2, Math.min(2, (dt || 16.7) / 16.7));
    /* activity pulse: short, calm brightening when something happens in the app */
    pulseLevel *= Math.pow(0.982, step);
    if (pulseLevel < 0.01) pulseLevel = 0;
    var boost = 1 + pulseLevel;
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      n.x += n.vx * step; n.y += n.vy * step; n.tw += 0.035 * step;
      var m = 5;
      if (n.x < m) { n.x = m; n.vx = Math.abs(n.vx); } else if (n.x > w - m) { n.x = w - m; n.vx = -Math.abs(n.vx); }
      if (n.y < m) { n.y = m; n.vy = Math.abs(n.vy); } else if (n.y > h - m) { n.y = h - m; n.vy = -Math.abs(n.vy); }
    }
    var link = Math.min(150, Math.max(72, w * 0.12));
    var rgb = col[0] + ',' + col[1] + ',' + col[2];
    for (i = 0; i < nodes.length; i++) {
      var a = nodes[i];
      for (var j = i + 1; j < nodes.length; j++) {
        var b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d < link) {
          var alpha = (1 - d / link) * 0.26 * boost;
          ctx.strokeStyle = 'rgba(' + rgb + ',' + alpha.toFixed(3) + ')';
          ctx.lineWidth = 0.85;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    for (i = 0; i < nodes.length; i++) {
      var p = nodes[i];
      var wave = 0.5 + 0.5 * Math.sin(p.tw);
      var halo = 0.06 + 0.06 * wave;
      /* each dot keeps its category colour; links stay on the tab accent */
      var prgb = dotRgb(p.col);
      ctx.fillStyle = 'rgba(' + prgb + ',' + halo.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 2.4, 0, Math.PI * 2); ctx.fill();
      var pulse = Math.min(1, (0.38 + 0.2 * wave) * boost);
      ctx.fillStyle = 'rgba(' + prgb + ',' + pulse.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    state.painted = true;
  }
  function isVisible(state) {
    if (!motionOn || document.hidden || !state.banner || !state.banner.isConnected || !state.canvas || state.canvas.hidden) return false;
    if (state.banner.offsetParent === null) return false;
    var r = state.banner.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < (window.innerHeight || 0) + 240;
  }
  function schedule() { if (!rafId && motionOn) rafId = requestAnimationFrame(tick); }
  function tick(now) {
    rafId = 0;
    if (!motionOn) return;
    if (!last) last = now;
    var dt = Math.max(0, Math.min(64, now - last)); last = now;
    var any = false;
    for (var i = 0; i < states.length; i++) {
      var st = states[i];
      if (!isVisible(st)) {
        /* clear stale pixels when a banner scrolls or tabs away */
        if (st.ctx && st.painted) { try { st.ctx.clearRect(0, 0, st.w, st.h); } catch (e) {} st.painted = false; }
        continue;
      }
      var rw = Math.round(st.banner.getBoundingClientRect().width);
      if (!st.w || rw !== st.w) resize(st);
      if (st.ctx) { draw(st, dt, now); any = true; }
    }
    if (any) schedule();
  }
  function clearHidden() {
    states.forEach(function (st) {
      if (!st.ctx || !st.canvas || (st.banner && st.banner.offsetParent !== null)) return;
      try {
        /* resetting the backing store fully releases the pixels; resize() rebuilds it when visible again */
        st.canvas.width = 0;
        st.canvas.height = 0;
        st.ctx = null;
        st.w = 0;
        st.h = 0;
        st.painted = false;
      } catch (e) {}
    });
  }
  function bindResize() {
    if (resizeBound) return; resizeBound = true;
    var tmr = null;
    document.addEventListener('click', function () { setTimeout(clearHidden, 150); }, true);
    window.addEventListener('resize', function () {
      clearTimeout(tmr);
      tmr = setTimeout(function () { states.forEach(function (st) { st.w = 0; st.h = 0; }); last = 0; schedule(); }, 140);
    });
  }
  function removeCanvases() {
    states.forEach(function (st) { try { if (st.canvas && st.canvas.parentNode) st.canvas.parentNode.removeChild(st.canvas); } catch (e) {} });
    states = [];
  }
  function build() {
    removeCanvases();
    var banners = document.querySelectorAll('.cy-banner');
    banners.forEach(function (b) {
      var canvas = document.createElement('canvas');
      canvas.className = 'cy-nodes'; canvas.setAttribute('aria-hidden', 'true'); canvas.width = 0; canvas.height = 0;
      b.insertBefore(canvas, b.firstChild);
      var st = { banner: b, canvas: canvas, ctx: null, w: 0, h: 0, dpr: 1, nodes: [], color: [34, 211, 238], lastColorAt: 0 };
      states.push(st);
    });
    bindResize();
    states.forEach(function (st) { if (isVisible(st)) resize(st); });
    last = 0; schedule();
  }
  function applyMotion() {
    var reduce = prefersReduce();
    if (reduce) {
      motionOn = false;
      if (rafId) { try { cancelAnimationFrame(rafId); } catch (e) {} rafId = 0; }
      removeCanvases();
      return;
    }
    motionOn = true; build();
  }
  window.odBannerPulse = function (strength) {
    pulseLevel = Math.min(1.2, pulseLevel + (Number(strength) || 0.5));
    schedule();
  };
  window.odBannerNodesState = function () {
    var vis = states.filter(isVisible);
    return { motion: motionOn, total: states.length, visible: vis.length, visibleNodes: vis.reduce(function (n, st) { return n + (st.nodes ? st.nodes.length : 0); }, 0), categories: CAT_HEX.length, reduced: prefersReduce() };
  };
  function boot() {
    applyMotion();
    /* quiet activity signal: a soft pulse whenever the app shows an event */
    try {
      if (typeof window.odToast === 'function' && !window.odToast.__odPulse) {
        var origToast = window.odToast;
        var wrappedToast = function () { try { window.odBannerPulse(0.35); } catch (e) {} return origToast.apply(this, arguments); };
        wrappedToast.__odPulse = true;
        window.odToast = wrappedToast;
      }
    } catch (e) {}
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      var handler = function () { applyMotion(); };
      if (mq.addEventListener) mq.addEventListener('change', handler); else if (mq.addListener) mq.addListener(handler);
    }
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { last = 0; states.forEach(function (st) { st.w = 0; st.h = 0; }); schedule(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
