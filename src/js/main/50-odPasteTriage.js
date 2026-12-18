/* v9.698: Paste & Triage – local indicator extraction inbox. */
(function () {
  'use strict';
  var GROUPS = [
    { type: 'url', label: 'URLs', badge: 'URL' },
    { type: 'domain', label: 'Domains', badge: 'Domain' },
    { type: 'ip', label: 'IP addresses', badge: 'IP' },
    { type: 'email', label: 'Emails', badge: 'Email' },
    { type: 'hash', label: 'Hashes (MD5 / SHA-1 / SHA-256)', badge: 'Hash' },
    { type: 'cve', label: 'CVEs', badge: 'CVE' },
    { type: 'btc', label: 'Bitcoin addresses', badge: 'BTC' },
    { type: 'eth', label: 'Ethereum addresses', badge: 'ETH' }
  ];
  var checked = {};
  var items = [];
  var bound = false;
  function $(id) { return document.getElementById(id); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(msg, type) { try { if (window.odToast) window.odToast(msg, type || 'success'); } catch (e) { } }
  function status(msg) { var el = $('od-triage-status'); if (el) el.textContent = msg || ''; }

  function isIPv6(v) {
    if (!/^[0-9a-f:]+$/i.test(v) || (v.match(/:/g) || []).length < 2 || v.length > 45) return false;
    if ((v.match(/::/g) || []).length > 1) return false;
    try { new URL('http://[' + v + ']/'); return true; } catch (e) { return false; }
  }

  function extract(raw) {
    var text = String(raw || '');
    var found = {}, order = [];
    function add(type, value, sub) {
      value = String(value == null ? '' : value).trim();
      if (!value) return;
      var key = type + '|' + value.toLowerCase();
      if (found[key]) return;
      found[key] = { type: type, value: value, key: key, sub: sub || '' };
      order.push(found[key]);
    }
    var reUrl = /https?:\/\/[^\s<>"'`]+/gi, m;
    while ((m = reUrl.exec(text))) {
      var u = m[0].replace(/[.,;:!?)\]}'"]+$/, '');
      if (!u) continue;
      add('url', u, 'URL');
      try {
        var host = new URL(u).hostname.toLowerCase().replace(/^www\./i, '');
        if (/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(host)) add('domain', host, 'Domain');
      } catch (e) { }
    }
    text.split(/[\s,;<>"'`()\[\]{}]+/).forEach(function (tok) {
      var t = tok.trim().replace(/^[."'`]+|[.,;!?"'`]+$/g, '');
      if (!t || /^https?:\/\//i.test(t)) return;
      if (/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,63}$/i.test(t)) {
        add('email', t, 'Email');
        var dom = t.split('@')[1];
        if (dom) add('domain', dom.toLowerCase().replace(/^www\./i, ''), 'Domain');
        return;
      }
      if (t.indexOf('@') >= 0) return;
      if (/^CVE-\d{4}-\d{4,7}$/i.test(t)) { add('cve', t.toUpperCase(), 'CVE'); return; }
      if (/^0x[a-fA-F0-9]{40}$/.test(t)) { add('eth', t, 'ETH'); return; }
      if (/^(?:bc1[a-zA-HJ-NP-Z0-9]{11,71}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/.test(t)) { add('btc', t, 'BTC'); return; }
      if (/^[a-fA-F0-9]{32}$/.test(t)) { add('hash', t.toLowerCase(), 'MD5'); return; }
      if (/^[a-fA-F0-9]{40}$/.test(t)) { add('hash', t.toLowerCase(), 'SHA-1'); return; }
      if (/^[a-fA-F0-9]{64}$/.test(t)) { add('hash', t.toLowerCase(), 'SHA-256'); return; }
      if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(t)) {
        var four = t.split('.');
        if (four.every(function (o) { return o.length <= 3 && +o >= 0 && +o <= 255; })) add('ip', t, 'IPv4');
        return;
      }
      if (isIPv6(t)) { add('ip', t.toLowerCase(), 'IPv6'); return; }
      if (/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(t)) {
        add('domain', t.toLowerCase().replace(/^www\./i, ''), 'Domain');
      }
    });
    return order;
  }

  function selectedItems() {
    return items.filter(function (it) { return checked[it.key] !== false; });
  }

  function updateSummary() {
    var el = $('od-triage-summary');
    if (!el) return;
    if (!items.length) {
      el.textContent = 'Paste text to extract indicators locally. Nothing leaves this browser.';
      return;
    }
    var sel = selectedItems().length;
    el.textContent = items.length + ' indicator' + (items.length === 1 ? '' : 's') + ' found · ' + sel + ' selected';
  }

  function syncGroupBox(box) {
    if (!box) return;
    var type = box.getAttribute('data-triage-group-box');
    var groupItems = items.filter(function (it) { return it.type === type; });
    var boxes = box.querySelectorAll('[data-triage-item]');
    var on = 0;
    Array.prototype.forEach.call(boxes, function (cb) { if (cb.checked) on++; });
    var head = box.querySelector('[data-triage-group]');
    if (!head) return;
    head.checked = groupItems.length > 0 && on === groupItems.length;
    head.indeterminate = on > 0 && on < groupItems.length;
  }

  function renderList() {
    var list = $('od-triage-list');
    updateSummary();
    if (!list) return;
    if (!items.length) {
      list.innerHTML = '<div class="od-triage-empty">No indicators yet. Paste domains, emails, URLs, IP addresses, hashes, CVEs or crypto addresses above.</div>';
      return;
    }
    var html = '';
    GROUPS.forEach(function (g) {
      var groupItems = items.filter(function (it) { return it.type === g.type; });
      if (!groupItems.length) return;
      var onCount = groupItems.filter(function (it) { return checked[it.key] !== false; }).length;
      var allOn = onCount === groupItems.length;
      html += '<div class="od-triage-group" data-triage-group-box="' + g.type + '">' +
        '<div class="od-triage-ghead"><label><input type="checkbox" data-triage-group="' + g.type + '"' + (allOn ? ' checked' : '') + ' aria-label="Select all ' + esc(g.label) + '"><span>' + esc(g.label) + '</span><span class="od-triage-cnt">' + groupItems.length + '</span></label></div>' +
        '<ul class="od-triage-items">';
      groupItems.forEach(function (it) {
        var isOn = checked[it.key] !== false;
        html += '<li class="od-triage-item"><label><input type="checkbox" data-triage-item="' + esc(it.key) + '"' + (isOn ? ' checked' : '') + '><code>' + esc(it.value) + '</code></label><span class="od-triage-badge">' + esc(it.sub || g.badge) + '</span></li>';
      });
      html += '</ul></div>';
    });
    list.innerHTML = html;
    list.querySelectorAll('.od-triage-group').forEach(function (box) {
      var head = box.querySelector('[data-triage-group]');
      var on = box.querySelectorAll('[data-triage-item]:checked').length;
      var total = box.querySelectorAll('[data-triage-item]').length;
      if (head) head.indeterminate = on > 0 && on < total;
    });
  }

  function reextract() {
    var inp = $('od-triage-input');
    items = extract(inp ? inp.value : '');
    status('');
    renderList();
  }

  function openModal() {
    var p = $('od-triage');
    if (!p) return;
    window.odTriageReturnFocus = document.activeElement;
    p.hidden = false;
    var inp = $('od-triage-input');
    if (inp) {
      inp.focus();
      try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (e) { }
    }
  }

  function closeModal() {
    var p = $('od-triage');
    if (!p || p.hidden) return;
    p.hidden = true;
    var rf = window.odTriageReturnFocus;
    window.odTriageReturnFocus = null;
    if (rf && rf.focus) { try { rf.focus(); } catch (e) { } }
  }

  function copyFallback(txt) {
    var ta = document.createElement('textarea');
    ta.value = txt;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { }
    ta.remove();
    return ok;
  }
  function copyText(txt) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(txt).then(function () { return true; }, function () { return copyFallback(txt); });
      }
    } catch (e) { }
    return Promise.resolve(copyFallback(txt));
  }

  window.odTriageExtract = extract;
  window.odTriageOpen = openModal;
  window.odTriageClose = closeModal;
  window.odTriageClear = function () {
    checked = {};
    items = [];
    var inp = $('od-triage-input');
    if (inp) { inp.value = ''; inp.focus(); }
    status('');
    renderList();
  };
  window.odTriageAddToCase = async function () {
    var sel = selectedItems();
    if (!sel.length) {
      status('Select at least one indicator first.');
      toast('Select at least one indicator first.', 'warn');
      return { added: 0, skipped: 0, caseTitle: '' };
    }
    if (typeof window.huginCaseImportIndicators !== 'function') {
      status('Case Management is not ready yet.');
      toast('Case Management is not ready yet.', 'warn');
      return { added: 0, skipped: 0, caseTitle: '' };
    }
    try {
      var res = await window.huginCaseImportIndicators(sel, { source: 'Paste & Triage' });
      var msg = 'Added ' + res.added + ' indicator' + (res.added === 1 ? '' : 's') + ' to \'' + res.caseTitle + '\'' + (res.skipped ? ' · ' + res.skipped + ' duplicate' + (res.skipped === 1 ? '' : 's') + ' skipped' : '');
      status(msg);
      toast(msg, res.added ? 'success' : 'warn');
      return res;
    } catch (e) {
      status('Could not add indicators to the case.');
      toast('Could not add indicators to the case.', 'error');
      return { added: 0, skipped: 0, caseTitle: '', error: String(e) };
    }
  };
  window.odTriageAddToGraph = function () {
    var sel = selectedItems();
    if (!sel.length) {
      status('Select at least one indicator first.');
      toast('Select at least one indicator first.', 'warn');
      return { added: 0, skipped: 0 };
    }
    if (typeof window.huginERAddNodes !== 'function') {
      status('Graph is not ready yet.');
      toast('Graph is not ready yet.', 'warn');
      return { added: 0, skipped: 0 };
    }
    var res = window.huginERAddNodes(sel);
    var msg = 'Added ' + res.added + ' ' + (res.added === 1 ? 'entity' : 'entities') + ' to the Graph' + (res.skipped ? ' · ' + res.skipped + ' already present' : '');
    status(msg);
    toast(msg, res.added ? 'success' : 'warn');
    return res;
  };
  window.odTriageCopy = async function () {
    var sel = selectedItems();
    if (!sel.length) {
      status('Select at least one indicator first.');
      toast('Select at least one indicator first.', 'warn');
      return false;
    }
    var ok = await copyText(sel.map(function (it) { return it.value; }).join('\n'));
    var msg = ok ? ('Copied ' + sel.length + ' indicator' + (sel.length === 1 ? '' : 's')) : 'Clipboard is not available in this browser.';
    status(msg);
    toast(msg, ok ? 'success' : 'warn');
    return ok;
  };

  function init() {
    var p = $('od-triage');
    if (!p || bound) return;
    bound = true;
    var inp = $('od-triage-input');
    if (inp) inp.addEventListener('input', reextract);
    var list = $('od-triage-list');
    if (list) {
      list.addEventListener('change', function (e) {
        var t = e.target;
        if (!t || !t.matches) return;
        if (t.matches('[data-triage-item]')) {
          checked[t.getAttribute('data-triage-item')] = !!t.checked;
          syncGroupBox(t.closest('.od-triage-group'));
          status('');
          updateSummary();
        } else if (t.matches('[data-triage-group]')) {
          var type = t.getAttribute('data-triage-group');
          var on = !!t.checked;
          items.forEach(function (it) { if (it.type === type) checked[it.key] = on; });
          var box = t.closest('.od-triage-group');
          if (box) box.querySelectorAll('[data-triage-item]').forEach(function (cb) { cb.checked = on; });
          t.indeterminate = false;
          status('');
          updateSummary();
        }
      });
    }
    p.addEventListener('mousedown', function (e) { if (e.target === p) closeModal(); });
    document.addEventListener('keydown', function (e) {
      var p0 = $('od-triage');
      if (!p0 || p0.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeModal(); return; }
      if (e.key !== 'Tab') return;
      var f = Array.prototype.slice.call(p0.querySelectorAll('button,textarea,input,[href],[tabindex]:not([tabindex="-1"])')).filter(function (el) { return !el.disabled && el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }, true);
    document.addEventListener('keydown', function (e) {
      if (!(e.ctrlKey || e.metaKey) || !e.shiftKey || e.altKey) return;
      if (String(e.key || '').toLowerCase() !== 'v') return;
      var t = e.target || {};
      var tag = String(t.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable) return;
      var p0 = $('od-triage');
      if (p0 && !p0.hidden) { e.preventDefault(); var i0 = $('od-triage-input'); if (i0) i0.focus(); return; }
      e.preventDefault();
      openModal();
    });
    renderList();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
