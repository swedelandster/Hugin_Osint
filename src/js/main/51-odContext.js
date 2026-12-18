/* v9.700: shared investigation context + global activity timeline */
(function () {
  'use strict';
  var CTX_KEY = 'hugin_invest_ctx_v1';
  var ACT_KEY = 'hugin_activity_v1';
  var MAX = 300;
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function parse(s, f) { try { var v = JSON.parse(s); return v == null ? f : v; } catch (e) { return f; } }
  function ctx() { var c = parse(lsGet(CTX_KEY), {}); return c && typeof c === 'object' ? c : {}; }
  function saveCtx(c) { c.updatedAt = new Date().toISOString(); lsSet(CTX_KEY, JSON.stringify(c)); syncCtx(); }
  function syncCtx() {
    var el = document.getElementById('od-ctx-target');
    if (el && document.activeElement !== el) el.value = ctx().target || '';
  }
  window.odCtx = {
    get: ctx,
    target: function () { return ctx().target || ''; },
    setTarget: function (v) { var c = ctx(); c.target = String(v || '').trim().slice(0, 300); saveCtx(c); return c.target; },
    clear: function () { var c = ctx(); delete c.target; saveCtx(c); }
  };
  window.odCtxSetTarget = function () {
    var el = document.getElementById('od-ctx-target');
    var v = el ? window.odCtx.setTarget(el.value) : '';
    if (window.odToast) odToast(v ? 'Context target set: ' + v : 'Context target cleared', v ? 'success' : 'info');
  };
  window.odCtxClearTarget = function () {
    window.odCtx.clear();
    var el = document.getElementById('od-ctx-target');
    if (el) el.value = '';
    if (window.odToast) odToast('Context target cleared', 'info');
  };

  function activity() { var a = parse(lsGet(ACT_KEY), []); return Array.isArray(a) ? a : []; }
  function saveActivity(a) { lsSet(ACT_KEY, JSON.stringify(a.slice(0, MAX))); renderActivity(); }
  window.odActivity = function (type, title, detail) {
    var a = activity();
    a.unshift({ ts: new Date().toISOString(), type: String(type || 'event').slice(0, 40), title: String(title || '').slice(0, 200), detail: String(detail || '').slice(0, 500) });
    saveActivity(a);
  };
  window.odActivityList = activity;
  window.odActivityClear = function () { saveActivity([]); };
  window.odActivityExport = function () {
    var data = activity();
    if (!data.length) return;
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = 'hugin-activity-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { try { URL.revokeObjectURL(a.href); } catch (e) {} }, 1500);
  };
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function renderActivity() {
    var box = document.getElementById('od-activity-list');
    if (!box) return;
    var a = activity();
    var fi = document.getElementById('od-activity-filter');
    var q = fi ? String(fi.value || '').toLowerCase().trim() : '';
    if (q) a = a.filter(function (x) { return ((x.type || '') + ' ' + (x.title || '') + ' ' + (x.detail || '')).toLowerCase().indexOf(q) >= 0; });
    if (!a.length) { box.innerHTML = '<p style="color:var(--text-muted);font-size:13px;">' + (activity().length ? 'No activity matches the filter.' : 'No activity yet.') + '</p>'; return; }
    box.innerHTML = a.slice(0, 60).map(function (x) {
      var d = x.ts;
      try { d = new Date(x.ts).toLocaleString(); } catch (e) {}
      return '<div class="od-activity-row"><span class="od-activity-time">' + esc(d) + '</span><span class="od-activity-type">' + esc(x.type) + '</span><span class="od-activity-title">' + esc(x.title) + '</span>' + (x.detail ? '<span class="od-activity-detail">' + esc(x.detail) + '</span>' : '') + '</div>';
    }).join('');
  }
  window.odActivityRender = renderActivity;

  function hook() {
    if (window.__odActivityHooked) return;
    window.__odActivityHooked = true;
    var wrap = function (name, type, label) {
      var orig = window[name];
      if (typeof orig !== 'function') return;
      window[name] = function () {
        var r = orig.apply(this, arguments);
        try { window.odActivity(type, label + ': ' + String(arguments[0] == null ? '' : arguments[0]).slice(0, 160)); } catch (e) {}
        return r;
      };
    };
    wrap('huginCaseCapture', 'case', 'Finding added');
    wrap('huginERAddNode', 'graph', 'Entity added');
    wrap('huginERAddEdge', 'graph', 'Relation added');
    wrap('odSendTo', 'send', 'Sent');
    renderActivity();
    syncCtx();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(hook, 0); });
  else setTimeout(hook, 0);
})();
