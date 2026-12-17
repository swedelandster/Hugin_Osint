/* v9.697: subtle animated network in the topbar - constantly moving, low attention.
   Deliberately lightweight: a small canvas, 18 nodes and distance-based edges. */
(function () {
  'use strict';
  var wrap = document.getElementById('od-head-net-wrap');
  var cv = document.getElementById('od-head-net');
  if (!wrap || !cv || !cv.getContext) return;
  var ctx = cv.getContext('2d');
  var W = 0, H = 0, dpr = 1, nodes = [], raf = 0, last = 0;
  var N = 18;
  var reduce = false;
  try { reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}

  function light() { return document.body && document.body.classList.contains('light-theme'); }
  function size() {
    var r = wrap.getBoundingClientRect();
    W = Math.max(0, Math.round(r.width));
    H = Math.max(0, Math.round(r.height));
    if (!W || !H) return false;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }
  /* deterministisk PRNG: den statiske frame (reduced motion) skal vaere identisk
     hver gang, saa visuelle regressionstests ikke bliver tilfaeldige */
  var seedState = 0x9e3779b9;
  function rnd() {
    seedState = (seedState + 0x6D2B79F5) | 0;
    var t = Math.imul(seedState ^ (seedState >>> 15), 1 | seedState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function seed() {
    seedState = 0x9e3779b9;
    nodes = [];
    for (var i = 0; i < N; i++) {
      nodes.push({
        x: rnd() * W,
        y: rnd() * H,
        vx: (rnd() - 0.5) * 0.012,
        vy: (rnd() - 0.5) * 0.012,
        r: 1 + rnd() * 1.3
      });
    }
  }
  function draw(t) {
    raf = 0;
    if (!W || !H) return;
    var dt = last ? Math.min(48, t - last) : 16;
    last = t;
    ctx.clearRect(0, 0, W, H);
    var isLight = light();
    var nodeCol = isLight ? '14,116,144' : '34,211,238';
    var lineCol = isLight ? '14,116,144' : '74,222,128';
    var maxD = Math.min(W, H) * 0.95 + 34;
    var i, j, n;
    if (!reduce) {
      for (i = 0; i < nodes.length; i++) {
        n = nodes[i];
        n.x += n.vx * dt;
        n.y += n.vy * dt;
        if (n.x < 0) { n.x = 0; n.vx = Math.abs(n.vx); } else if (n.x > W) { n.x = W; n.vx = -Math.abs(n.vx); }
        if (n.y < 0) { n.y = 0; n.vy = Math.abs(n.vy); } else if (n.y > H) { n.y = H; n.vy = -Math.abs(n.vy); }
      }
    }
    for (i = 0; i < nodes.length; i++) {
      for (j = i + 1; j < nodes.length; j++) {
        var a = nodes[i], b = nodes[j];
        var dx = a.x - b.x, dy = a.y - b.y;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d >= maxD) continue;
        var al = (1 - d / maxD) * 0.14;
        ctx.strokeStyle = 'rgba(' + lineCol + ',' + al.toFixed(3) + ')';
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
    for (i = 0; i < nodes.length; i++) {
      n = nodes[i];
      ctx.fillStyle = 'rgba(' + nodeCol + ',0.26)';
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!reduce) raf = requestAnimationFrame(draw);
  }
  function start() {
    if (raf || reduce) return;
    last = 0;
    raf = requestAnimationFrame(draw);
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }
  function init(tries) {
    if (!size()) {
      if (tries > 0) setTimeout(function () { init(tries - 1); }, 200);
      return;
    }
    seed();
    if (reduce) draw(performance.now()); else start();
  }
  window.addEventListener('resize', function () {
    if (size()) {
      seed();
      if (reduce) draw(performance.now());
    }
  }, { passive: true });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else start();
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(10); });
  else init(10);
})();
