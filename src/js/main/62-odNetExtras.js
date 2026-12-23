/* v9.720: TLS certificate inspector (helper server) + BGP/RPKI monitor (RIPEstat). */
(function () {
  'use strict';
  var TLSK = 'hugin_tls_history_v1', RPKIK = 'hugin_rpki_watch_v1';
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function nowIso() { return new Date().toISOString(); }
  function fmt(t) { try { return t ? new Date(t).toLocaleString() : ''; } catch (e) { return String(t || ''); } }
  function toast(m, k) { try { if (window.odToast) window.odToast(String(m), k || 'success'); } catch (e) {} }
  function status(id, msg, bad) { var el = $(id); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function helperBase() {
    try { if (typeof window.odSrvGet === 'function') { var u = window.odSrvGet(); if (u) return String(u).replace(/\/+$/, ''); } } catch (e) {}
    var raw = ''; try { raw = localStorage.getItem('od-scan-url') || ''; } catch (e) {}
    raw = String(raw || 'http://127.0.0.1:8666').trim().replace(/\/+$/, '');
    if (!/^https?:\/\//i.test(raw)) raw = 'http://' + raw;
    return raw;
  }
  function helperFetch(path, params) {
    var base = helperBase(), qs = [];
    Object.keys(params || {}).forEach(function (k) { if (params[k] !== undefined && params[k] !== null && params[k] !== '') qs.push(encodeURIComponent(k) + '=' + encodeURIComponent(String(params[k]))); });
    var url = base + path + (qs.length ? '?' + qs.join('&') : '');
    return odHelperFetch(url).catch(function () { throw new Error('Could not reach the helper server at ' + base + '. Start hugin-holehe-server.py or check the server URL.'); }).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (j) {
        if (!res.ok || !j || j.ok === false) throw new Error((j && j.error) || ('Helper server error (HTTP ' + res.status + ')'));
        return j;
      });
    });
  }

  /* ================= TLS inspector ================= */
  function tlsHistAll() { var d = read(TLSK, {}); return (d && typeof d === 'object' && !Array.isArray(d)) ? d : {}; }
  function tlsHist(host) { var a = tlsHistAll()[host]; return Array.isArray(a) ? a : []; }
  function diffSets(a, b) {
    a = arr(a); b = arr(b); var old = {}, cur = {};
    a.forEach(function (x) { old[String(x)] = 1; }); b.forEach(function (x) { cur[String(x)] = 1; });
    return { added: b.filter(function (x) { return !old[String(x)]; }), removed: a.filter(function (x) { return !cur[String(x)]; }) };
  }
  function compareTls(prev, cur) {
    if (!prev) return null;
    var changes = [];
    if ((prev.fingerprint || '') !== (cur.fingerprint || '')) changes.push('Certificate fingerprint changed: ' + String(prev.fingerprint || '').slice(0, 12) + '… → ' + String(cur.fingerprint || '').slice(0, 12) + '…');
    if ((prev.issuer || '') !== (cur.issuer || '')) changes.push('Issuer changed: ' + (prev.issuer || '—') + ' → ' + (cur.issuer || '—'));
    if ((prev.subject || '') !== (cur.subject || '')) changes.push('Subject changed: ' + (prev.subject || '—') + ' → ' + (cur.subject || '—'));
    if ((prev.notAfter || '') !== (cur.notAfter || '')) changes.push('Expiry changed: ' + (prev.notAfter || '—') + ' → ' + (cur.notAfter || '—'));
    var sd = diffSets(prev.san || [], cur.san || []);
    if (sd.added.length || sd.removed.length) changes.push('SANs changed' + (sd.added.length ? ' · added: ' + sd.added.join(', ') : '') + (sd.removed.length ? ' · removed: ' + sd.removed.join(', ') : ''));
    if (Number(prev.chainLength || 0) !== Number(cur.chainLength || 0)) changes.push('Chain length changed: ' + (prev.chainLength || 0) + ' → ' + (cur.chainLength || 0));
    if ((prev.version || '') !== (cur.version || '') || (prev.cipherName || '') !== (cur.cipherName || '')) changes.push('Cipher/TLS changed: ' + (prev.version || '?') + ' ' + (prev.cipherName || '?') + ' → ' + (cur.version || '?') + ' ' + (cur.cipherName || '?'));
    if (!!prev.verified !== !!cur.verified) changes.push('Verification status changed: ' + (prev.verified ? 'verified' : 'unverified') + ' → ' + (cur.verified ? 'verified' : 'unverified'));
    return { changes: changes };
  }
  function renderTlsHistory(host) {
    var box = $('od-tls-history'); if (!box) return;
    var hist = tlsHist(host);
    if (!hist.length) { box.innerHTML = ''; return; }
    box.innerHTML = '<h4>History for ' + esc(host) + ' (' + hist.length + ')</h4><div class="od-tls-hist-list">' + hist.map(function (h) {
      return '<div class="od-tls-hist-row"><span class="od-tls-hist-time">' + esc(fmt(h.at)) + '</span><span>' + esc(h.version || '') + ' · ' + esc(h.cipherName || '') + '</span><code title="' + esc(h.fingerprint || '') + '">' + esc(String(h.fingerprint || '').slice(0, 16)) + '…</code><span>chain ' + esc(String(h.chainLength || 0)) + '</span></div>';
    }).join('') + '</div>';
  }
  function renderTls(rec, diff, err) {
    var out = $('od-tls-out'), chg = $('od-tls-changes'); if (!out) return;
    if (err) { out.hidden = false; out.innerHTML = '<div class="od-tls-error">' + esc(err) + '</div>'; if (chg) chg.innerHTML = ''; return; }
    out.hidden = false;
    var cert = rec.cert || {}, chain = arr(rec.chain || []);
    var san = arr(rec.san || []);
    var days = (rec.daysLeft == null) ? '' : (' · ' + rec.daysLeft + ' day' + (rec.daysLeft === 1 ? '' : 's') + ' left');
    var rows = [
      ['Host', rec.host + ':' + rec.port + (rec.address ? ' (' + rec.address + ')' : '')],
      ['TLS', (rec.version || '?') + ' · ' + (rec.cipherName || '?') + (rec.cipherBits ? ' · ' + rec.cipherBits + ' bits' : '') + (rec.alpn ? ' · ALPN ' + rec.alpn : '')],
      ['Verification', rec.verified ? 'Verified' : ('Not verified' + (rec.verifyError ? ' · ' + rec.verifyError : ''))],
      ['Subject', cert.subject || rec.subject || '—'],
      ['Issuer', cert.issuer || rec.issuer || '—'],
      ['Validity', (cert.not_before || rec.notBefore || '?') + ' → ' + (cert.not_after || rec.notAfter || '?') + days],
      ['Serial', cert.serial || rec.serial || '—'],
      ['SHA-256 fingerprint', cert.fingerprint_sha256 || rec.fingerprint || '—']
    ];
    var html = '<div class="od-tls-grid">' + rows.map(function (r) { return '<div class="od-tls-k">' + esc(r[0]) + '</div><div class="od-tls-v">' + esc(r[1]) + '</div>'; }).join('') + '</div>';
    html += '<div class="od-tls-sans"><strong>Subject alternative names (' + san.length + ')</strong><div>' + (san.length ? san.map(function (s) { return '<span class="od-tls-san">' + esc(s) + '</span>'; }).join('') : '<span class="small-muted">None</span>') + '</div></div>';
    if (chain.length) {
      html += '<div class="od-tls-chain"><strong>Certificate chain (' + chain.length + ')</strong><div class="od-tls-chain-list">' + chain.map(function (c, i) {
        return '<div class="od-tls-chain-row"><span class="od-tls-chain-idx">#' + (i + 1) + '</span><div><div><strong>' + esc(c.subject || '(undecoded)') + '</strong></div><div class="small-muted">Issuer: ' + esc(c.issuer || '—') + ' · ' + esc(c.not_before || '') + ' → ' + esc(c.not_after || '') + '</div><code title="' + esc(c.fingerprint_sha256 || '') + '">' + esc(String(c.fingerprint_sha256 || '').slice(0, 24)) + '…</code></div></div>';
      }).join('') + '</div></div>';
    }
    if (cert.pem) html += '<details class="od-tls-pem"><summary>Certificate PEM</summary><pre>' + esc(cert.pem) + '</pre></details>';
    out.innerHTML = html;
    if (chg) {
      if (!diff) chg.innerHTML = '<div class="od-tls-baseline">First inspection for ' + esc(rec.host) + ' stored as baseline.</div>';
      else if (diff.changes.length) chg.innerHTML = '<div class="od-tls-changed"><strong>Changes since last inspection</strong><ul>' + diff.changes.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>';
      else chg.innerHTML = '<div class="od-tls-same">No changes since last inspection.</div>';
    }
    renderTlsHistory(rec.host);
  }
  async function tlsRun() {
    var hostIn = $('od-tls-host'), portIn = $('od-tls-port'), btn = $('od-tls-run');
    var host = String(hostIn ? hostIn.value : '').trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
    var port = Number(portIn ? portIn.value : 443);
    if (!host) { status('od-tls-status', 'Enter a host first (e.g. example.com).', true); if (hostIn) hostIn.focus(); return null; }
    if (!Number.isInteger(port) || port < 1 || port > 65535) { status('od-tls-status', 'Enter a valid port (1–65535).', true); if (portIn) portIn.focus(); return null; }
    status('od-tls-status', 'Connecting to ' + host + ':' + port + ' via helper server…');
    if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, true, 'Inspecting…'); else btn.disabled = true; }
    try {
      var j = await helperFetch('/net_tls', { host: host, port: port, timeout: 8 });
      var cert = j.cert || {}, ci = j.cipher || {};
      var rec = {
        at: nowIso(), host: host, port: port, address: j.address || '', version: j.version || '', alpn: j.alpn || '',
        cipher: ci, cipherName: ci.name || '', cipherBits: ci.bits || 0,
        verified: !!j.verified, verifyError: j.verify_error || '',
        cert: cert, subject: cert.subject || '', issuer: cert.issuer || '', notBefore: cert.not_before || cert.not_before_iso || '', notAfter: cert.not_after || cert.not_after_iso || '',
        daysLeft: cert.days_left != null ? cert.days_left : null, serial: cert.serial || '', san: arr(cert.san), chain: arr(j.chain), chainLength: Number(j.chain_length) || arr(j.chain).length || 1,
        fingerprint: cert.fingerprint_sha256 || cert.sha256 || ''
      };
      var all = tlsHistAll(), hist = arr(all[host]), prev = hist[0] || null, diff = compareTls(prev, rec);
      hist.unshift(rec); if (hist.length > 10) hist.length = 10; all[host] = hist; write(TLSK, all);
      renderTls(rec, diff, null);
      var msg = host + ':' + port + ' · ' + (rec.version || 'TLS') + ' · ' + (rec.cipherName || 'cipher') + ' · ' + (rec.verified ? 'verified' : 'not verified') + (diff ? (diff.changes.length ? ' · ' + diff.changes.length + ' change(s) since last inspection' : ' · no changes') : ' · baseline stored');
      status('od-tls-status', msg);
      window._odTlsLast = { record: rec, diff: diff, history: hist };
      return window._odTlsLast;
    } catch (e) {
      var err = String((e && e.message) || e);
      status('od-tls-status', 'Error: ' + err, true);
      renderTls(null, null, err);
      return null;
    } finally { if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, false); else btn.disabled = false; } }
  }
  window.odTlsInspect = tlsRun;
  window.odTlsHistory = tlsHistAll;

  /* ================= BGP / RPKI monitor ================= */
  function loadMonitors() { var a = read(RPKIK, []); return Array.isArray(a) ? a : []; }
  function saveMonitors(a) { write(RPKIK, arr(a).slice(0, 60)); }
  function normResource(raw) {
    var s = String(raw || '').trim();
    if (!s) return null;
    if (/^as\s*\d+$/i.test(s) || /^\d+$/.test(s)) {
      var n = Number(s.replace(/[^\d]/g, ''));
      if (!Number.isInteger(n) || n < 1 || n > 4294967295) return null;
      return { resource: 'AS' + n, type: 'asn' };
    }
    var m = s.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?:\/(\d{1,2}))?$/);
    if (!m) return null;
    var octs = [m[1], m[2], m[3], m[4]].map(Number);
    if (octs.some(function (x) { return x < 0 || x > 255; })) return null;
    var p = m[5] === undefined ? 32 : Number(m[5]);
    if (p < 0 || p > 32) return null;
    return { resource: octs.join('.') + '/' + p, type: 'prefix' };
  }
  async function ripe(url) {
    var r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error('RIPEstat HTTP ' + r.status);
    var j = await r.json();
    if (!j || !j.data) throw new Error('RIPEstat returned no data');
    return j.data;
  }
  async function collectRpkiState(mon) {
    var resource = mon.resource, prefixes = [], asns = [], observed = null, origin = '';
    if (mon.type === 'asn') {
      var ap = await ripe('https://stat.ripe.net/data/announced-prefixes/data.json?resource=' + encodeURIComponent(resource));
      var seen = {};
      arr(ap.prefixes).forEach(function (p) { var v = p && p.prefix; if (v && !seen[v]) { seen[v] = 1; prefixes.push(v); } });
      prefixes.sort();
    } else {
      var po = await ripe('https://stat.ripe.net/data/prefix-overview/data.json?resource=' + encodeURIComponent(resource));
      arr(po.asns).forEach(function (a) { if (a && (a.asn != null)) asns.push('AS' + a.asn); });
      asns = asns.filter(function (v, i, a) { return a.indexOf(v) === i; }).sort();
      prefixes = [resource];
      try {
        var rs = await ripe('https://stat.ripe.net/data/routing-status/data.json?resource=' + encodeURIComponent(resource));
        observed = rs.observed !== false; origin = rs.origin ? String(rs.origin) : '';
      } catch (e) { observed = null; origin = ''; }
    }
    var rpki = {}, list = prefixes.slice(0, 8);
    await Promise.all(list.map(function (p) {
      var u = 'https://stat.ripe.net/data/rpki-validation/data.json?resource=' + encodeURIComponent(mon.type === 'asn' ? resource : p) + (mon.type === 'asn' ? '&prefix=' + encodeURIComponent(p) : '');
      return ripe(u).then(function (d) { rpki[p] = { status: String((d && d.status) || 'unknown').toLowerCase(), reason: String((d && d.reason) || '') }; }).catch(function () { rpki[p] = { status: 'unknown', reason: 'lookup failed' }; });
    }));
    var valid = 0, invalid = 0, unknown = 0;
    Object.keys(rpki).forEach(function (p) { var st = rpki[p].status; if (st === 'valid') valid++; else if (st === 'invalid') invalid++; else unknown++; });
    return { prefixes: prefixes, asns: asns, observed: observed, origin: origin, rpki: rpki, valid: valid, invalid: invalid, unknown: unknown };
  }
  function diffRpki(prev, cur) {
    var out = { prefixesAdded: [], prefixesRemoved: [], asnsAdded: [], asnsRemoved: [], rpkiChanged: [], observedChanged: false };
    if (!prev) return out;
    var pd = diffSets(prev.prefixes || [], cur.prefixes || []); out.prefixesAdded = pd.added; out.prefixesRemoved = pd.removed;
    var ad = diffSets(prev.asns || [], cur.asns || []); out.asnsAdded = ad.added; out.asnsRemoved = ad.removed;
    var keys = {}; Object.keys(prev.rpki || {}).forEach(function (k) { keys[k] = 1; }); Object.keys(cur.rpki || {}).forEach(function (k) { keys[k] = 1; });
    Object.keys(keys).sort().forEach(function (k) {
      var a = prev.rpki && prev.rpki[k] ? prev.rpki[k].status : 'absent', b = cur.rpki && cur.rpki[k] ? cur.rpki[k].status : 'absent';
      if (a !== b) out.rpkiChanged.push({ prefix: k, from: a, to: b });
    });
    if (prev.observed !== cur.observed && (prev.observed !== null && cur.observed !== null) && prev.observed !== undefined && cur.observed !== undefined) out.observedChanged = true;
    if ((prev.origin || '') !== (cur.origin || '')) out.observedChanged = true;
    return out;
  }
  function changeSummary(ch) {
    if (!ch) return '';
    var bits = [];
    if (ch.prefixesAdded.length) bits.push('+' + ch.prefixesAdded.length + ' prefix' + (ch.prefixesAdded.length === 1 ? '' : 'es') + ' (' + ch.prefixesAdded.slice(0, 3).join(', ') + ')');
    if (ch.prefixesRemoved.length) bits.push('−' + ch.prefixesRemoved.length + ' prefix' + (ch.prefixesRemoved.length === 1 ? '' : 'es') + ' (' + ch.prefixesRemoved.slice(0, 3).join(', ') + ')');
    if (ch.asnsAdded.length) bits.push('+' + ch.asnsAdded.length + ' origin AS');
    if (ch.asnsRemoved.length) bits.push('−' + ch.asnsRemoved.length + ' origin AS');
    if (ch.rpkiChanged.length) bits.push(ch.rpkiChanged.length + ' RPKI change' + (ch.rpkiChanged.length === 1 ? '' : 's'));
    if (ch.observedChanged) bits.push('routing/origin state changed');
    return bits.join(' · ');
  }
  function renderMonitorRow(m) {
    var st = m.state || 'new';
    var label = st === 'baseline' ? 'Baseline' : st === 'changed' ? 'Changed' : st === 'warning' ? 'RPKI warning' : st === 'same' ? 'No change' : st === 'error' ? 'Error' : 'Not checked';
    var snap = m.snapshot || {};
    var rpki = snap.rpki || {};
    var rpkiHtml = Object.keys(rpki).sort().map(function (p) { var stt = rpki[p].status || 'unknown'; return '<span class="od-rpki-roa od-rpki-roa-' + esc(stt) + '">' + esc(p) + ' · ' + esc(stt) + '</span>'; }).join('');
    var changes = changeSummary(m.changes);
    var bits = [];
    if (snap.prefixes) bits.push(snap.prefixes.length + ' prefix' + (snap.prefixes.length === 1 ? '' : 'es'));
    if (snap.asns && snap.asns.length) bits.push('origins: ' + snap.asns.join(', '));
    if (snap.valid != null) bits.push('RPKI ' + snap.valid + ' valid · ' + snap.invalid + ' invalid · ' + snap.unknown + ' unknown');
    if (snap.observed != null) bits.push(snap.observed ? 'announced' : 'not observed');
    return '<div class="od-rpki-item od-rpki-state-' + esc(st) + '" data-rpki-id="' + esc(m.id) + '">' +
      '<div class="od-rpki-item-head"><strong>' + esc(m.resource) + '</strong><span class="od-rpki-badge">' + esc(label) + '</span><small>' + (m.lastCheckAt ? 'checked ' + esc(fmt(m.lastCheckAt)) : 'not checked yet') + '</small></div>' +
      '<div class="od-rpki-item-meta">' + esc(bits.join(' · ')) + '</div>' +
      (rpkiHtml ? '<div class="od-rpki-roas">' + rpkiHtml + '</div>' : '') +
      (m.error ? '<div class="od-rpki-err">' + esc(m.error) + '</div>' : '') +
      (changes ? '<div class="od-rpki-changes">Changes: ' + esc(changes) + '</div>' : '') +
      (m.changes && m.changes.rpkiChanged && m.changes.rpkiChanged.length ? '<div class="od-rpki-changes">RPKI: ' + m.changes.rpkiChanged.map(function (x) { return esc(x.prefix + ': ' + x.from + ' → ' + x.to); }).join(' · ') + '</div>' : '') +
      '<div class="od-rpki-actions"><button type="button" class="btn btn-secondary btn-sm" data-rpki-check="' + esc(m.id) + '">Check now</button><button type="button" class="btn btn-secondary btn-sm" data-rpki-del="' + esc(m.id) + '">Delete</button></div></div>';
  }
  function renderRpki() {
    var box = $('od-rpki-list'); if (!box) return;
    var list = loadMonitors();
    var cnt = $('od-rpki-checkall'); if (cnt) cnt.disabled = !list.length;
    if (!list.length) { box.innerHTML = '<div class="od-rpki-empty">No monitors yet. Add an ASN (e.g. AS13335) or an IPv4 prefix (e.g. 1.1.1.0/24) and press Check now.</div>'; return; }
    box.innerHTML = list.map(renderMonitorRow).join('');
  }
  function fireAlert(m, changed, summary) {
    if (m.notify !== false && 'Notification' in window && Notification.permission === 'granted') { try { new Notification('Hugin BGP/RPKI monitor', { body: m.resource + ': ' + (summary || m.state) }); } catch (e) {} }
    if (m.webhook) {
      try { fetch(m.webhook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ monitor: m.id, resource: m.resource, type: m.type, state: m.state, changes: m.changes || null, snapshot: m.snapshot || null, invalidCount: m.invalidCount || 0, unvalidatedCount: m.unvalidatedCount || 0, at: nowIso() }) }).catch(function () {}); } catch (e) {}
    }
    m.lastAlertAt = nowIso();
  }
  async function checkMonitor(id) {
    var list = loadMonitors(), m = list.find(function (x) { return x.id === id; }); if (!m) return null;
    status('od-rpki-status', 'Checking ' + m.resource + ' via RIPEstat…');
    try {
      var cur = await collectRpkiState(m);
      var prev = m.snapshot || null, changes = diffRpki(prev, cur), prevState = m.state;
      var routeChanged = !!(changes.prefixesAdded.length || changes.prefixesRemoved.length || changes.asnsAdded.length || changes.asnsRemoved.length || changes.observedChanged);
      var rpkiChanged = changes.rpkiChanged.length > 0;
      var unvalidated = cur.invalid + cur.unknown;
      var state;
      if (!prev) state = unvalidated > 0 ? 'warning' : 'baseline';
      else if (routeChanged || rpkiChanged) state = 'changed';
      else if (unvalidated > 0) state = 'warning';
      else state = 'same';
      var shouldAlert = (!prev && unvalidated > 0) || routeChanged || rpkiChanged || (unvalidated > 0 && prevState !== 'warning');
      m.snapshot = cur; m.changes = prev ? changes : null; m.state = state; m.invalidCount = cur.invalid; m.unvalidatedCount = unvalidated; m.error = ''; m.lastCheckAt = nowIso(); m.nextAt = Date.now() + 5 * 60 * 1000;
      if (state === 'changed' || state === 'warning') m.lastChangedAt = nowIso();
      if (shouldAlert) fireAlert(m, changes, changeSummary(changes) || (unvalidated > 0 ? unvalidated + ' prefix(es) not RPKI valid' : ''));
      saveMonitors(list); renderRpki();
      var summary = m.resource + ' · ' + state + ' · ' + cur.prefixes.length + ' prefix' + (cur.prefixes.length === 1 ? '' : 'es') + ' · RPKI ' + cur.valid + '/' + cur.invalid + '/' + cur.unknown + (changeSummary(changes) ? ' · ' + changeSummary(changes) : '');
      status('od-rpki-status', summary);
      window._odRpkiLast = { monitor: m, snapshot: cur, changes: prev ? changes : null };
      return window._odRpkiLast;
    } catch (e) {
      m.state = 'error'; m.error = String((e && e.message) || e); m.lastCheckAt = nowIso(); saveMonitors(list); renderRpki();
      status('od-rpki-status', 'Error checking ' + m.resource + ': ' + m.error, true);
      return null;
    }
  }
  window.odRpkiAdd = function (resource, opts) {
    opts = opts || {}; var nr = normResource(resource);
    if (!nr) { status('od-rpki-status', 'Enter an AS number (AS13335) or an IPv4 prefix (1.1.1.0/24).', true); return null; }
    var list = loadMonitors();
    if (list.some(function (m) { return m.resource === nr.resource; })) { status('od-rpki-status', nr.resource + ' is already monitored.', true); return null; }
    var m = { id: 'r_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5), resource: nr.resource, type: nr.type, notify: opts.notify !== false, webhook: String(opts.webhook || '').trim(), state: 'new', snapshot: null, changes: null, invalidCount: 0, error: '', lastCheckAt: null, lastChangedAt: null, createdAt: nowIso(), nextAt: Date.now() + 5 * 60 * 1000 };
    list.unshift(m); saveMonitors(list); renderRpki(); status('od-rpki-status', 'Added monitor for ' + m.resource + '. Press Check now to create the baseline.');
    return m;
  };
  window.odRpkiCheck = checkMonitor;
  window.odRpkiCheckAll = async function () { var list = loadMonitors(); for (var i = 0; i < list.length; i++) await checkMonitor(list[i].id); return list.length; };
  window.odRpkiRemove = async function (id) {
    var list = loadMonitors(), m = list.find(function (x) { return x.id === id; }); if (!m) return false;
    var ok = false; try { ok = window.odAsk ? await window.odAsk('Delete monitor for ' + m.resource + '?', { danger: true, title: 'Delete BGP monitor' }) : window.confirm('Delete monitor for ' + m.resource + '?'); } catch (e) { ok = false; }
    if (!ok) return false;
    saveMonitors(loadMonitors().filter(function (x) { return x.id !== id; })); renderRpki(); status('od-rpki-status', 'Deleted monitor for ' + m.resource + '.'); return true;
  };
  window.odRpkiList = loadMonitors;

  function wire() {
    var tlsBtn = $('od-tls-run'); if (tlsBtn) tlsBtn.addEventListener('click', tlsRun);
    ['od-tls-host', 'od-tls-port'].forEach(function (id) { var el = $(id); if (el) el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); tlsRun(); } }); });
    var add = $('od-rpki-add');
    if (add) add.addEventListener('click', function () {
      var inp = $('od-rpki-input'), wh = $('od-rpki-webhook'), nt = $('od-rpki-notify');
      var m = window.odRpkiAdd(inp ? inp.value : '', { webhook: wh ? wh.value : '', notify: nt ? !!nt.checked : true });
      if (m) { if (inp) inp.value = ''; if (wh) wh.value = ''; }
    });
    var inp = $('od-rpki-input'); if (inp) inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); if (add) add.click(); } });
    var all = $('od-rpki-checkall'); if (all) all.addEventListener('click', function () { window.odRpkiCheckAll(); });
    var list = $('od-rpki-list');
    if (list) list.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-rpki-check], [data-rpki-del]') : null; if (!b) return;
      var c = b.getAttribute('data-rpki-check'); if (c) { checkMonitor(c); return; }
      var d = b.getAttribute('data-rpki-del'); if (d) window.odRpkiRemove(d);
    });
    renderRpki();
    var saved = tlsHistAll(); var first = Object.keys(saved)[0]; if (first) renderTlsHistory(first);
    setInterval(function () {
      if (document.hidden) return;
      loadMonitors().forEach(function (m) { if (m.nextAt && m.nextAt <= Date.now()) checkMonitor(m.id); });
    }, 60000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
