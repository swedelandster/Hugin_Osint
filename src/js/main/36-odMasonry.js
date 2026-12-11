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
  function build(grid) {
    if (!grid || grid.getAttribute('data-od-masonry') === '1') return;
    if (grid.children.length < 3) return;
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
  var SEL = '#bc-img-tab > .grid-2.od-grid-single, #bc-id-tab > .grid-2, #bc-net-tab > .grid-2.od-grid-single';
  function init() {
    if (window.innerWidth <= 700) return;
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
