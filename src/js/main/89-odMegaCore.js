/* v9.733: Mega batch shared core - local helpers for trace, finance, binder, comms, geo, capture, automation, semantic, governance and files. */
(function () {
  'use strict';
  var CASES_KEY = 'hugin_case_management_v1';
  var LINK_KEY = 'hugin_invest_link_v1';
  var GRAPH_KEY = 'hugin_entity_graph_v1';
  var EV_KEY = 'hugin_evidence_library_v1';
  var SIGN_KEY = 'hugin_mega_sign_v1';

  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function nowIso() { return new Date().toISOString(); }
  function uid(p) { return (p || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7); }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function toast(m, k) { try { if (typeof window.odToast === 'function') window.odToast(String(m), k || 'success'); } catch (e) {} }
  function status(id, msg, bad) {
    var el = typeof id === 'string' ? $(id) : id; if (!el) return;
    el.textContent = String(msg == null ? '' : msg); el.classList.toggle('od-mega-err', !!bad);
  }
  function enc(s) { return new TextEncoder().encode(String(s)); }
  function dec(buf) { return new TextDecoder().decode(buf); }
  function b64(buf) { var a = new Uint8Array(buf), s = ''; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function unb64(str) { var raw = atob(String(str || '')), a = new Uint8Array(raw.length); for (var i = 0; i < raw.length; i++) a[i] = raw.charCodeAt(i); return a; }
  function subtle() { return !!(window.crypto && window.crypto.subtle); }
  async function sha256Hex(data) {
    if (!subtle()) throw new Error('WebCrypto SHA-256 is not available');
    var buf;
    if (typeof data === 'string') buf = enc(data);
    else if (data instanceof ArrayBuffer) buf = new Uint8Array(data);
    else if (ArrayBuffer.isView(data)) buf = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    else buf = enc(String(data));
    var d = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(d)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }
  function canon(v) {
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    var ks = Object.keys(v).filter(function (k) { return v[k] !== undefined; }).sort();
    return '{' + ks.map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
  }
  async function getSignKey() {
    if (!subtle()) throw new Error('WebCrypto is not available');
    var raw = read(SIGN_KEY, null);
    if (raw && raw.privateJwk && raw.publicJwk) {
      try {
        var priv = await crypto.subtle.importKey('jwk', raw.privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
        return { priv: priv, pub: raw.publicJwk, fp: await sha256Hex(canon(raw.publicJwk)) };
      } catch (e) {}
    }
    var kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    var privJ = await crypto.subtle.exportKey('jwk', kp.privateKey);
    var pubJ = await crypto.subtle.exportKey('jwk', kp.publicKey);
    write(SIGN_KEY, { privateJwk: privJ, publicJwk: pubJ, createdAt: nowIso() });
    return { priv: kp.privateKey, pub: pubJ, fp: await sha256Hex(canon(pubJ)) };
  }
  async function signPayload(payload) {
    var k = await getSignKey();
    var data = canon(payload);
    var sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k.priv, enc(data));
    return { alg: 'ECDSA-P256-SHA256', payloadSha256: await sha256Hex(data), sig: b64(sig), pubKey: k.pub, keyFp: k.fp, signedAt: nowIso() };
  }
  async function verifySigned(payload, signed) {
    try {
      if (!signed || !signed.pubKey || !signed.sig) return { ok: false, error: 'Missing signature' };
      var p = payload;
      if (signed.payloadSha256 && await sha256Hex(canon(p)) !== signed.payloadSha256) return { ok: false, error: 'Payload hash mismatch' };
      var key = await crypto.subtle.importKey('jwk', signed.pubKey, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      var ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, unb64(signed.sig), enc(canon(p)));
      return { ok: !!ok, error: ok ? '' : 'Signature mismatch' };
    } catch (e) { return { ok: false, error: (e && e.message) || 'Verification failed' }; }
  }
  function download(name, text, mime) {
    try {
      var blob = new Blob([text], { type: mime || 'application/json' });
      var url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} a.remove(); }, 700);
      return true;
    } catch (e) { toast('Download failed', 'warn'); return false; }
  }
  async function copy(text, okMsg) {
    var t = String(text == null ? '' : text);
    try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(t); toast(okMsg || 'Copied', 'success'); return true; } } catch (e) {}
    try {
      var ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.focus(); ta.select(); var ok = document.execCommand('copy'); ta.remove();
      if (ok) toast(okMsg || 'Copied', 'success'); return !!ok;
    } catch (e) { return false; }
  }

  function readCases() { var d = read(CASES_KEY, { cases: [] }); return Array.isArray(d.cases) ? d.cases.filter(function (c) { return c && c.id; }) : []; }
  function saveCases(list) { return write(CASES_KEY, { version: 2, cases: list || [], updatedAt: nowIso() }); }
  function activeCaseId() {
    try { var l = read(LINK_KEY, {}); if (l && l.caseId) return String(l.caseId); var a = localStorage.getItem('od-case-active'); if (a) return String(a); } catch (e) {}
    return '';
  }
  function activeCase() {
    var list = readCases(), id = activeCaseId();
    return list.filter(function (c) { return c.id === id; })[0] || list[0] || null;
  }
  function caseTitle(c) { return String((c && (c.title || c.id)) || 'Case'); }
  function caseMapPoints() {
    var out = [];
    readCases().forEach(function (c) {
      (Array.isArray(c.findings) ? c.findings : []).forEach(function (f, i) {
        var p = parseCoords([f.latitude, f.longitude].every(function (x) { return x != null; }) ? (Number(f.latitude) + ',' + Number(f.longitude)) : (f.lat != null && (f.lon != null || f.lng != null) ? (f.lat + ',' + (f.lon != null ? f.lon : f.lng)) : [f.coordinates, f.coords, f.location, f.description, f.value, f.title, f.source].filter(Boolean).join(' ')));
        if (!p) return;
        out.push({ id: (f.id || ('f' + i)), caseId: c.id, caseTitle: caseTitle(c), kind: 'finding', title: String(f.title || f.value || ('Finding ' + (i + 1))).slice(0, 160), lat: p.lat, lon: p.lon, source: String(f.source || f.url || 'Case finding'), value: String(f.value || '') });
      });
      (Array.isArray(c.route) ? c.route : []).forEach(function (l, i) {
        [['from', l.fromLat, l.fromLon], ['to', l.toLat, l.toLon]].forEach(function (a) {
          if (a[1] == null || a[2] == null) return;
          var la = Number(a[1]), lo = Number(a[2]);
          if (isFinite(la) && isFinite(lo) && la >= -90 && la <= 90 && lo >= -180 && lo <= 180) out.push({ id: (l.id || ('route' + i)) + '_' + a[0], caseId: c.id, caseTitle: caseTitle(c), kind: 'route', title: String(a[0] === 'from' ? l.from : l.to || 'Route leg').slice(0, 160), lat: la, lon: lo, source: 'Case route', value: String((l.from || '') + ' → ' + (l.to || '')) });
        });
      });
    });
    return out;
  }
  function graphState() {
    var g = read(GRAPH_KEY, { nodes: [], edges: [] });
    return { nodes: Array.isArray(g.nodes) ? g.nodes : [], edges: Array.isArray(g.edges) ? g.edges : [] };
  }
  function evidenceList() { var d = read(EV_KEY, { items: [] }); return Array.isArray(d.items) ? d.items : []; }
  async function addIndicators(items, opts) {
    if (typeof window.huginCaseImportIndicators !== 'function') { toast('Case management is unavailable', 'warn'); return { added: 0, skipped: 0, caseId: null, caseTitle: '' }; }
    return await window.huginCaseImportIndicators(items || [], opts || {});
  }
  function addGraph(nodes, edges) {
    var n = 0, e = 0;
    try { if (typeof window.huginERAddNodes === 'function') n = (window.huginERAddNodes(nodes || []) || {}).added || 0; } catch (err) {}
    try { if (typeof window.huginERAddEdges === 'function') e = (window.huginERAddEdges(edges || []) || {}).added || 0; } catch (err) {}
    return { nodes: n, edges: e };
  }
  function parseCoords(s) {
    if (s == null) return null;
    s = String(s);
    var m = s.match(/lat(?:itude)?\s*[:=]\s*(-?\d{1,2}(?:\.\d+)?)[^\n]{0,30}?(?:lon|lng|longitude)\s*[:=]\s*(-?\d{1,3}(?:\.\d+)?)/i);
    if (!m) m = s.match(/(?:lon|lng|longitude)\s*[:=]\s*(-?\d{1,3}(?:\.\d+)?)[^\n]{0,30}?lat(?:itude)?\s*[:=]\s*(-?\d{1,2}(?:\.\d+)?)/i);
    var lat, lon;
    if (m) {
      if (/^(?:lon|lng|longitude)/i.test(m[0])) { lon = Number(m[1]); lat = Number(m[2]); } else { lat = Number(m[1]); lon = Number(m[2]); }
    } else {
      var p = s.match(/(-?\d{1,2}\.\d+)\s*[,;]\s*(-?\d{1,3}\.\d+)/);
      if (!p) return null;
      lat = Number(p[1]); lon = Number(p[2]);
    }
    if (!isFinite(lat) || !isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
    return { lat: lat, lon: lon };
  }
  function haversineKm(a, b) {
    var R = 6371.0088, toR = Math.PI / 180;
    var dLat = (b[0] - a[0]) * toR, dLon = (b[1] - a[1]) * toR;
    var s = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a[0] * toR) * Math.cos(b[0] * toR) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
  }
  function detectType(v) {
    v = String(v || '').trim();
    if (/^0x[a-f0-9]{8,}$/i.test(v)) return { type: 'wallet', label: 'Ethereum wallet', asset: 'ETH' };
    if (/^(bc1|[13])[a-zA-HJ-NP-Z0-9]{20,}$/.test(v)) return { type: 'wallet', label: 'Bitcoin wallet', asset: 'BTC' };
    if (/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/i.test(v.replace(/\s+/g, ''))) return { type: 'iban', label: 'IBAN / bank account' };
    if (/^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/.test(v)) return { type: 'ip', label: 'IP address' };
    if (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v)) return { type: 'email', label: 'Email' };
    if (/^\+?[0-9][0-9 ().-]{7,}$/.test(v)) return { type: 'phone', label: 'Phone' };
    if (/^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:\/[^\s]*)?$/i.test(v)) return { type: 'domain', label: 'Domain / URL' };
    return { type: 'other', label: 'Person / name / other' };
  }
  function validIban(v) {
    v = String(v || '').replace(/\s+/g, '').toUpperCase();
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(v)) return false;
    var r = v.slice(4) + v.slice(0, 4), n = '';
    for (var i = 0; i < r.length; i++) n += /[A-Z]/.test(r[i]) ? String(r.charCodeAt(i) - 55) : r[i];
    var rem = 0;
    for (var j = 0; j < n.length; j++) rem = (rem * 10 + (n.charCodeAt(j) - 48)) % 97;
    return rem === 1;
  }
  function addCard(tabId, opts) {
    if (!opts || !opts.id || $(opts.id)) return $(opts.id);
    var tab = $(tabId); if (!tab) return null;
    var host = $('od-mega-stack-' + tabId);
    if (!host) {
      host = document.createElement('div'); host.id = 'od-mega-stack-' + tabId; host.className = 'od-mega-stack';
      var before = null;
      if (tabId === 'case-tab') before = $('od-case-hubs');
      if (before && before.parentNode === tab) tab.insertBefore(host, before); else tab.appendChild(host);
    }
    var d = document.createElement('details');
    d.className = 'card od-mega-card'; d.id = opts.id;
    if (opts.open !== false) d.open = true;
    d.innerHTML = '<summary><span>' + esc(opts.title) + '</span>' + (opts.badge ? '<span class="od-mega-badge">' + esc(opts.badge) + '</span>' : '') + '</summary>' +
      (opts.sub ? '<p class="od-mega-sub">' + esc(opts.sub) + '</p>' : '') + '<div class="od-mega-body">' + (opts.html || '') + '</div>';
    host.appendChild(d);
    return d;
  }
  function normalizeIndicator(type, value) {
    var t = String(type || '').toLowerCase().trim();
    var v = String(value == null ? '' : value).trim();
    if (!v) return { type: t || 'other', value: '' };
    if (t === 'email') v = v.toLowerCase();
    else if (t === 'domain') v = v.toLowerCase().replace(/^https?:\/\//,'').replace(/\/$/,'').replace(/^www\./,'');
    else if (t === 'url') { try { var u = new URL(v); u.hostname = u.hostname.toLowerCase(); v = u.toString(); } catch (e) { v = v.trim(); } }
    else if (t === 'ip') v = v.trim();
    else if (t === 'hash') v = v.toLowerCase().replace(/\s+/g,'');
    else if (t === 'cve') v = v.toUpperCase().replace(/\s+/g,'');
    else if (t === 'btc' || t === 'wallet' || t === 'eth' || t === 'crypto') { if (/^0x/i.test(v)) v = '0x' + v.slice(2).toLowerCase(); else v = v.trim(); }
    else if (t === 'iban') v = v.replace(/\s+/g,'').toUpperCase();
    else if (t === 'phone') { var d = v.replace(/[^\d+]/g,''); v = d || v; }
    else if (t === 'username') v = v.replace(/^@/,'').trim().toLowerCase();
    else v = v.trim();
    return { type: t || detectType(v), value: v };
  }
  function indicatorKey(type, value) {
    var n = normalizeIndicator(type, value);
    return n.type + '|' + n.value.toLowerCase();
  }
  function correlateCases(opts) {
    opts = opts || {};
    var minCases = Math.max(2, +(opts.minCases || 2));
    var map = {};
    readCases().forEach(function (c) {
      (Array.isArray(c.findings) ? c.findings : []).forEach(function (f) {
        var val = String(f.value || f.ioc || f.title || '').trim();
        if (!val) return;
        var type = String(f.type || detectType(val) || 'other').toLowerCase();
        var norm = normalizeIndicator(type, val);
        if (!norm.value) return;
        var k = norm.type + '|' + norm.value.toLowerCase();
        if (!map[k]) map[k] = { type: norm.type, value: norm.value, cases: {}, count: 0 };
        if (!map[k].cases[c.id]) { map[k].cases[c.id] = { id: c.id, title: caseTitle(c) }; map[k].count++; }
      });
    });
    return Object.keys(map).map(function (k) { var m = map[k]; return { type: m.type, value: m.value, count: m.count, cases: Object.keys(m.cases).map(function (id) { return m.cases[id]; }) }; })
      .filter(function (x) { return x.count >= minCases; })
      .sort(function (a, b) { return b.count - a.count || a.type.localeCompare(b.type) || a.value.localeCompare(b.value); });
  }

  function setActiveCasePanel() { return activeCase(); }

  window.odMega = {
    $: $, esc: esc, nowIso: nowIso, uid: uid, read: read, write: write, toast: toast, status: status,
    enc: enc, dec: dec, b64: b64, unb64: unb64, sha256Hex: sha256Hex, canon: canon,
    getSignKey: getSignKey, signPayload: signPayload, verifySigned: verifySigned, download: download, copy: copy,
    readCases: readCases, saveCases: saveCases, activeCaseId: activeCaseId, activeCase: activeCase, caseTitle: caseTitle,
    caseMapPoints: caseMapPoints, graphState: graphState, evidenceList: evidenceList,
    addIndicators: addIndicators, addGraph: addGraph, parseCoords: parseCoords, haversineKm: haversineKm,
    detectType: detectType, validIban: validIban, addCard: addCard, setActiveCasePanel: setActiveCasePanel,
    normalizeIndicator: normalizeIndicator, indicatorKey: indicatorKey, correlateCases: correlateCases
  };
})();
