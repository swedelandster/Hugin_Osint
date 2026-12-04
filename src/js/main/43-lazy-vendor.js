/* v9.522: lazy execution of bundled vendor libs (Chart.js / Cytoscape stack). */
(function () {
  'use strict';
  var cache = {};
  var MAP = {
    chart: ['od-vendor-chart'],
    cy: ['od-vendor-layout', 'od-vendor-cose', 'od-vendor-cyto', 'od-vendor-fcose']
  };
  function runOne(id) {
    var el = document.getElementById(id); if (!el) return;
    var s = document.createElement('script');
    s.textContent = el.textContent; document.head.appendChild(s); s.remove();
  }
  window.odLoadVendor = function (name) {
    if (cache[name]) return cache[name];
    var ids = MAP[name] || []; if (!ids.length) return Promise.resolve();
    cache[name] = new Promise(function (resolve) {
      try { ids.forEach(runOne); } catch (e) { }
      resolve();
    });
    return cache[name];
  };
  document.addEventListener('click', function (e) {
    if (!e.target || !e.target.closest) return;
    if (e.target.closest('li[data-er-i18n="tab"]')) {
      if (window.odLoadVendor) window.odLoadVendor('cy').then(function () { setTimeout(function () { try { if (window.huginERRender) huginERRender(); } catch (err) { } }, 60); });
    }
  });
})();
