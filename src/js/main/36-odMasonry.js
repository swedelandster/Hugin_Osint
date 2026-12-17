/* v9.628: independent masonry columns for .grid-2 panels (Images & Metadata),
   so opening a card in one column never pushes the cards in the other column. */
(function () {
  'use strict';
  function sync(grid) {
    if (!grid) return;
    var cols = grid.querySelectorAll(':scope > .od-mason-col');
    if (cols.length < 2) return;
    var order = 0;
    Array.prototype.slice.call(grid.children).forEach(function (c) {
      if (c.classList && c.classList.contains('od-mason-col')) return;
      order++;
      if (!c.style.getPropertyValue('--od-mason-order')) c.style.setProperty('--od-mason-order', String(order));
      var i = Number(c.style.getPropertyValue('--od-mason-order')) || order;
      (i % 2 ? cols[1] : cols[0]).appendChild(c);
    });
  }
  function build(grid, min) {
    if (!grid || grid.getAttribute('data-od-masonry') === '1') return;
    if (grid.children.length < (min || 3)) return;
    grid.setAttribute('data-od-masonry', '1');
    grid.classList.add('od-masonry');
    var kids = Array.prototype.slice.call(grid.children);
    var c1 = document.createElement('div'), c2 = document.createElement('div');
    c1.className = 'od-mason-col'; c2.className = 'od-mason-col';
    grid.appendChild(c1); grid.appendChild(c2);
    kids.forEach(function (k, i) { k.style.setProperty('--od-mason-order', String(i)); (i % 2 ? c2 : c1).appendChild(k); });
    try {
      new MutationObserver(function () { sync(grid); }).observe(grid, { childList: true });
    } catch (e) {}
  }
  /* v9.697: ét sammenhaengende masonry-flow for hele fanen (Geo, Images,
     Network, Identity). Foer laa kortene i separate grid-raekker: naar eet kort
     blev aabnet/lukket, aendrede raekken hoejde og skubbede alle blokke
     nedenunder. Nu har hver kolonne sin egen stak. */
  var FLOW_TABS = ['geo-tab', 'bc-img-tab', 'bc-net-tab', 'bc-id-tab'];
  function flowAppendLate(tab) {
    var wrap = tab.querySelector(':scope > .od-masonry-flow');
    if (!wrap) return;
    var cols = wrap.querySelectorAll(':scope > .od-mason-col');
    if (cols.length < 2) return;
    Array.prototype.slice.call(tab.children).forEach(function (c) {
      if (c.nodeType !== 1 || c.tagName !== 'DETAILS' || !c.classList.contains('card')) return;
      var small = cols[0].offsetHeight <= cols[1].offsetHeight ? cols[0] : cols[1];
      small.appendChild(c);
    });
  }
  function buildFlow(tab) {
    if (!tab || tab.getAttribute('data-od-flow') === '1') return;
    if (window.innerWidth <= 700) return;
    var grids = Array.prototype.slice.call(tab.querySelectorAll(':scope > .grid-2'));
    var cards = [], anchor = null;
    grids.forEach(function (g) {
      var kids = Array.prototype.slice.call(g.children).filter(function (c) { return c.nodeType === 1; });
      if (!kids.length || !kids.every(function (c) { return c.classList.contains('card'); })) return;
      if (!anchor) anchor = g;
      kids.forEach(function (c) { cards.push(c); });
    });
    Array.prototype.slice.call(tab.children).forEach(function (c) {
      if (c.nodeType === 1 && c.tagName === 'DETAILS' && c.classList.contains('card')) cards.push(c);
    });
    if (cards.length < 3) return;
    var wrap = document.createElement('div');
    wrap.className = 'od-masonry od-masonry-flow';
    var c1 = document.createElement('div'), c2 = document.createElement('div');
    c1.className = 'od-mason-col'; c2.className = 'od-mason-col';
    wrap.appendChild(c1); wrap.appendChild(c2);
    cards.forEach(function (c, i) { (i % 2 ? c2 : c1).appendChild(c); });
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(wrap, anchor);
    else tab.appendChild(wrap);
    grids.forEach(function (g) { if (g.parentNode && !g.children.length) g.remove(); });
    tab.setAttribute('data-od-flow', '1');
    try { new MutationObserver(function () { flowAppendLate(tab); }).observe(tab, { childList: true }); } catch (e) {}
  }
  var flowResizeTmr = null;
  function initFlows() {
    FLOW_TABS.forEach(function (id) { var tab = document.getElementById(id); if (tab) buildFlow(tab); });
  }
  window.addEventListener('resize', function () {
    clearTimeout(flowResizeTmr);
    flowResizeTmr = setTimeout(initFlows, 150);
  });
  var SEL = '#bc-img-tab > .grid-2.od-grid-single, #bc-id-tab > .grid-2, #bc-net-tab > .grid-2.od-grid-single';
  /* v9.697: app-wide politik - alle kort-raekker i fanerne bliver uafhaengige
     kolonner, saa et aabnet kort ikke skubber sine naboer. Kun rene kort-
     containere rammes; formular-grids inde i kortene roeres ikke. */
  function genericEligible(g) {
    if (!g || g.classList.contains('od-masonry') || g.classList.contains('od-grid-single')) return false;
    if (g.closest('#case-tab, #er-map-tab, #user-tab')) return false;
    var kids = Array.prototype.slice.call(g.children).filter(function (c) { return c.nodeType === 1; });
    if (kids.length < 2) return false;
    return kids.every(function (c) { return c.classList.contains('card'); });
  }
  function initGeneric() {
    if (window.innerWidth <= 700) return;
    document.querySelectorAll('main.workspace section.tab-content .grid-2').forEach(function (g) {
      if (genericEligible(g)) build(g, 2);
    });
  }
  function init() {
    initFlows();
    if (window.innerWidth <= 700) return;
    initGeneric();
    document.querySelectorAll(SEL).forEach(function (g) { build(g); sync(g); });
  }
  function reset() {
    document.querySelectorAll('#bc-img-tab .od-masonry, #bc-id-tab .od-masonry, #bc-net-tab .od-masonry').forEach(function (g) {
      var cols = g.querySelectorAll(':scope > .od-mason-col');
      if (cols.length < 2) return;
      Array.prototype.slice.call(cols[0].children).concat(Array.prototype.slice.call(cols[1].children)).forEach(function (c) { g.appendChild(c); });
      cols.forEach(function (c) { c.remove(); });
      g.classList.remove('od-masonry'); g.removeAttribute('data-od-masonry');
      Array.prototype.slice.call(g.children).sort(function (a, b) { return (Number(a.style.getPropertyValue('--od-mason-order')) || 0) - (Number(b.style.getPropertyValue('--od-mason-order')) || 0); }).forEach(function (c) { g.appendChild(c); });
    });
    init();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.addEventListener('load', init);
})();
