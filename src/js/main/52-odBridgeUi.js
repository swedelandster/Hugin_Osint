/* v9.703: desktop browser bridge status and settings card (API & Proxy tab) */
(function () {
  'use strict';
  var DEFAULT = 'http://127.0.0.1:8668';
  function base() { try { return localStorage.getItem('hugin_bridge_url') || DEFAULT; } catch (e) { return DEFAULT; } }
  function authHeaders(extra) {
    var h = Object.assign({}, extra || {});
    try {
      var t = (typeof window.odBridgeToken === 'function') ? window.odBridgeToken() : '';
      if (t) h['X-Hugin-Token'] = t;
    } catch (e) {}
    return h;
  }
  function $(id) { return document.getElementById(id); }
  function msg(t, k) { if (window.odToast) odToast(t, k || 'info'); }
  function setStatus(text, state) {
    var el = $('od-bridge-status');
    if (el) { el.textContent = text; el.className = 'od-bridge-status' + (state ? ' ' + state : ''); }
  }
  function withTimeout(promise, ms) {
    return Promise.race([promise, new Promise(function (res, rej) { setTimeout(function () { rej(new Error('timeout')); }, ms); })]);
  }
  window.odBridgeStatus = async function (manual) {
    var b = base();
    try {
      var r = await withTimeout(fetch(b + '/status', { cache: 'no-store', headers: authHeaders({ 'Accept': 'application/json' }) }), 3500);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var d = await r.json();
      var list = (d.allowlist || []).join(', ');
      var al = $('od-bridge-allow');
      if (al && document.activeElement !== al) al.value = list;
      setStatus('Bridge running on 127.0.0.1:' + d.port + ' · ' + (d.browser || 'idle') + ' · ' + (d.headless ? 'headless' : 'visible') + ' · profile: ' + (d.profile || '—'), 'ok');
      if (manual) msg('Browser bridge is running', 'success');
      return d;
    } catch (e) {
      setStatus('Browser bridge not reachable at ' + b + ' – start the Hugin desktop app (HUGIN_NO_BROWSER_BRIDGE=1 disables it).', 'bad');
      if (manual) msg('Browser bridge not reachable', 'warn');
      return null;
    }
  };
  window.odBridgeSaveAllowlist = async function () {
    var input = $('od-bridge-allow');
    var list = String(input ? input.value : '').split(/[,\s]+/).map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean);
    try {
      var r = await withTimeout(fetch(base() + '/config', { method: 'POST', headers: authHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify({ allowlist: list }) }), 5000);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var d = await r.json();
      if (input) input.value = (d.allowlist || []).join(', ');
      setStatus('Allowlist saved' + ((d.allowlist || []).length ? ': ' + d.allowlist.join(', ') : ' (all domains allowed)'), 'ok');
      msg('Allowlist saved', 'success');
    } catch (e) { msg('Could not save allowlist – bridge not reachable', 'warn'); }
  };
  window.odBridgeOpenVisible = async function () {
    var url = String(($('od-bridge-url') || {}).value || '').trim();
    try {
      var r = await withTimeout(fetch(base() + '/show', { method: 'POST', headers: authHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify(url ? { url: url } : {}) }), 40000);
      var d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || ('HTTP ' + r.status));
      setStatus('Visible browser opened' + (d.url ? ': ' + d.url : ''), 'ok');
      msg('Visible browser opened', 'success');
    } catch (e) { msg('Could not open visible browser: ' + (e && e.message || e), 'warn'); }
  };
  function init() {
    var card = $('od-bridge-card');
    if (!card) return;
    setStatus('Press Check status to contact the local browser bridge (desktop app).', '');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
