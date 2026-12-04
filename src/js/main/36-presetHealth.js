/* v9.518: preset health – last verified + dead-engine marks from CI. */
(function () {
  'use strict';
  function data() { return window.OD_PRESET_HEALTH || { checkedAt:'', counts:{}, presets:{} }; }
  function engineId(name) {
    var n = String(name || '').trim().toLowerCase(); if (!n) return '';
    var btns = document.querySelectorAll('#search-engine-list .engine-btn[data-engine]');
    for (var i = 0; i < btns.length; i++) {
      var c = btns[i].cloneNode(true);
      c.querySelectorAll('.eng-type-badge,.eng-health-badge').forEach(function (x) { x.remove(); });
      if ((c.textContent || '').trim().replace(/\s+/g, ' ').toLowerCase() === n) return btns[i].getAttribute('data-engine');
    }
    return '';
  }
  function health(value, engine) {
    var d = data(), e = d.presets && d.presets[String(value || '')];
    var state = e && e.state ? String(e.state).toUpperCase() : '';
    var id = engineId(engine);
    var eh = (window.OD_ENGINE_HEALTH || {})[id] || '';
    if (eh === 'MISSING' || eh === 'EMPTY' || state === 'DEAD_ENGINE') state = 'DEAD_ENGINE';
    else if (!state) state = d.checkedAt ? 'OK' : 'UNKNOWN';
    return { state: state === 'DEAD_ENGINE' ? 'dead' : state === 'OK' ? 'ok' : 'unknown', checkedAt: (e && e.checkedAt) || d.checkedAt || '', engine: engine || '', engineId: id };
  }
  function summary() {
    var d = data(), dead = Number(d.counts && d.counts.dead) || 0;
    return { checkedAt: d.checkedAt || '', dead: dead, total: Number(d.counts && d.counts.total) || 0 };
  }
  window.odPresetHealth = health;
  window.odPresetHealthSummary = summary;
})();
