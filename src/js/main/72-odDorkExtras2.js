/* v9.722: Dork engine variants translation (Bing/Yandex/DDG/Baidu) with operator warnings + quick date/noise chips. */
(function () {
  'use strict';
  var ENGINES = {
    bing: { name: 'Bing', map: {}, unsupported: ['inanchor', 'allintitle', 'allinurl', 'allintext', 'numrange', 'after', 'before', 'license', 'imgsize'] },
    duckduckgo: { name: 'DuckDuckGo', map: {}, unsupported: ['inurl', 'intext', 'inanchor', 'allintitle', 'allinurl', 'allintext', 'numrange', 'after', 'before', 'license', 'imgsize'] },
    yandex: { name: 'Yandex', map: { filetype: 'mime', intitle: 'title', inurl: 'url' }, unsupported: ['intext', 'inanchor', 'allintitle', 'allinurl', 'allintext', 'numrange', 'after', 'before', 'license', 'imgsize'] },
    baidu: { name: 'Baidu', map: {}, unsupported: ['inanchor', 'allintitle', 'allinurl', 'allintext', 'numrange', 'after', 'before', 'license', 'imgsize'] }
  };
  var NOISE = { pinterest: 'pinterest.com', facebook: 'facebook.com', linkedin: 'linkedin.com', youtube: 'youtube.com', amazon: 'amazon.com' };
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(m, k) { try { if (window.odToast) window.odToast(String(m), k || 'success'); } catch (e) {} }
  function todayMinus(days) { var d = new Date(Date.now() - days * 86400000), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }

  function tokenize(dork) {
    var s = String(dork || '').trim(), out = [], cur = '', inQ = false;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch === '"') { inQ = !inQ; cur += ch; }
      else if (!inQ && /\s/.test(ch)) { if (cur) { out.push(cur); cur = ''; } }
      else if (!inQ && (ch === '(' || ch === ')')) { if (cur) { out.push(cur); cur = ''; } out.push(ch); }
      else cur += ch;
    }
    if (cur) out.push(cur);
    return out;
  }
  function translateDork(dork, engine) {
    engine = String(engine || '').toLowerCase();
    var def = ENGINES[engine]; if (!def || engine === 'google') return { engine: 'google', name: 'Google', query: String(dork || ''), warnings: [], unsupported: [], changed: false };
    var tokens = tokenize(dork), out = [], warnings = [], unsupported = [], seenWarn = {};
    tokens.forEach(function (tok) {
      if (tok.charAt(0) === '"' || tok === '(' || tok === ')' || /^OR$/i.test(tok)) { out.push(tok); return; }
      var m = tok.match(/^(-?)([a-zA-Z]+):(.*)$/s);
      if (!m) { out.push(tok); return; }
      var neg = m[1], opRaw = m[2], rest = m[3], op = opRaw.toLowerCase();
      if (def.unsupported.indexOf(op) >= 0) {
        unsupported.push(op);
        if (!seenWarn[op]) { seenWarn[op] = 1; warnings.push(op + ': is not supported by ' + def.name + ' and was omitted'); }
        return;
      }
      var mapped = def.map[op] || op;
      if (mapped !== op) out.push(neg + mapped + ':' + rest);
      else out.push(tok);
    });
    var q = out.join(' ').replace(/\s+/g, ' ').trim();
    return { engine: engine, name: def.name, query: q, warnings: warnings, unsupported: unsupported, changed: engine !== 'google' && (q !== String(dork || '').trim() || warnings.length > 0) };
  }
  function currentDorkText() {
    var out = $('dork-output');
    if (out && out.hasAttribute('data-active') && !out.hidden) return String(out.textContent || '').trim();
    return '';
  }
  function variants(dorkArg) {
    var dork = dorkArg != null ? String(dorkArg) : currentDorkText();
    var res = ['bing', 'duckduckgo', 'yandex', 'baidu'].map(function (e) { return translateDork(dork, e); });
    window._odDorkVariants = { source: dork, variants: res, at: new Date().toISOString() };
    renderVariants();
    return window._odDorkVariants;
  }
  function renderVariants() {
    var box = $('od-dork-variants-out'); if (!box) return;
    var last = window._odDorkVariants;
    if (!last || !last.source) { box.innerHTML = '<div class="od-small-muted">Generate a dork first, then translate it to Bing, DuckDuckGo, Yandex and Baidu with operator warnings.</div>'; return; }
    box.innerHTML = last.variants.map(function (v) {
      return '<div class="od-dv-row" data-dork-variant="' + esc(v.engine) + '"><div class="od-dv-head"><strong>' + esc(v.name) + '</strong><button type="button" class="btn btn-secondary btn-sm" data-dork-variant-copy="' + esc(v.engine) + '">Copy</button></div><code class="od-dv-q">' + esc(v.query || '(empty query)') + '</code>' +
        (v.warnings.length ? '<ul class="od-dv-warn">' + v.warnings.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>' : '<div class="od-dv-ok">All operators supported by ' + esc(v.name) + '.</div>') + '</div>';
    }).join('');
    var st = $('od-dork-variants-status'); if (st) st.textContent = 'Translated "' + last.source.slice(0, 80) + '" to ' + last.variants.length + ' engines.';
  }
  function copyVariant(engine) {
    var last = window._odDorkVariants; if (!last) return '';
    var v = last.variants.filter(function (x) { return x.engine === engine; })[0]; if (!v) return '';
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v.query); } catch (e) {}
    toast(v.name + ' variant copied', 'success');
    return v.query;
  }

  function applyDateChip(days) {
    var after = $('dork-after'); if (!after) return '';
    var val = todayMinus(Number(days) || 0);
    after.value = val;
    if (typeof window.updateDork === 'function') { try { window.updateDork(); } catch (e) {} }
    refreshChipState();
    return val;
  }
  function splitList(v) { return String(v || '').split(/[\s,;]+/).map(function (s) { return s.trim(); }).filter(Boolean); }
  function noiseToggle(domain) {
    domain = String(domain || '').trim().toLowerCase(); if (!domain) return { domain: '', active: false };
    var inp = $('dork-exclude-site'); if (!inp) return { domain: domain, active: false };
    var list = splitList(inp.value), idx = list.indexOf(domain), active = false;
    if (idx >= 0) { list.splice(idx, 1); active = false; } else { list.push(domain); active = true; }
    inp.value = list.join(', ');
    if (typeof window.updateDork === 'function') { try { window.updateDork(); } catch (e) {} }
    refreshChipState();
    return { domain: domain, active: active, list: list };
  }
  function noiseToggleKey(key) { return noiseToggle(NOISE[key] || key); }
  function refreshChipState() {
    var after = $('dork-after'), ex = $('dork-exclude-site'), list = splitList(ex ? ex.value : '');
    document.querySelectorAll('[data-dork-noise]').forEach(function (b) {
      var d = b.getAttribute('data-dork-noise');
      var on = list.indexOf(d) >= 0;
      b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    document.querySelectorAll('[data-dork-days]').forEach(function (b) {
      var d = b.getAttribute('data-dork-days');
      b.classList.toggle('is-active', !!after && after.value === todayMinus(Number(d)));
    });
  }

  window.odDorkTranslate = translateDork;
  window.odDorkVariants = variants;
  window.odDorkApplyDateChip = applyDateChip;
  window.odDorkNoiseToggle = noiseToggle;
  window.odDorkVariantsState = function () { return window._odDorkVariants || null; };

  function wire() {
    var run = $('od-dork-variants-run'); if (run) run.addEventListener('click', function () { variants(); });
    var box = $('od-dork-variants-out'); if (box) box.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-dork-variant-copy]') : null; if (!b) return;
      copyVariant(b.getAttribute('data-dork-variant-copy'));
    });
    document.querySelectorAll('[data-dork-days]').forEach(function (b) { b.addEventListener('click', function () { applyDateChip(b.getAttribute('data-dork-days')); }); });
    document.querySelectorAll('[data-dork-noise]').forEach(function (b) { b.addEventListener('click', function () { noiseToggle(b.getAttribute('data-dork-noise')); }); });
    var clear = $('od-dork-noise-clear'); if (clear) clear.addEventListener('click', function () {
      var inp = $('dork-exclude-site'); if (inp) inp.value = '';
      if (typeof window.updateDork === 'function') { try { window.updateDork(); } catch (e) {} }
      refreshChipState();
    });
    refreshChipState();
    var out = $('dork-output');
    if (out && typeof MutationObserver !== 'undefined') {
      try { new MutationObserver(function () { if (window._odDorkVariants && window._odDorkVariants.source) variants(); }).observe(out, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['data-active', 'hidden'] }); } catch (e) {}
    }
    if (out) out.addEventListener('input', function () { refreshChipState(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
