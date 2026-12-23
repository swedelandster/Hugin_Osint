/* v9.728: Web archive - save a page as WARC 1.0 + MHTML with a SHA-256 manifest signed by the local ECDSA P-256 signing key. */
(function () {
  'use strict';
  var SIGNK = 'hugin_evidence_signing_v1', HISTK = 'hugin_webarchive_hist_v1', CK = 'hugin_case_management_v1', LK = 'hugin_invest_link_v1';
  var lastCapture = null;
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nowIso() { return new Date().toISOString(); }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function toast(m, k) { try { if (window.odToast) window.odToast(String(m), k || 'success'); } catch (e) {} }
  function setStatus(id, msg, bad) { var el = $(id); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function fmtBytes(n) { n = Number(n) || 0; if (n < 1024) return n + ' B'; if (n < 1048576) return (n / 1024).toFixed(1) + ' KB'; return (n / 1048576).toFixed(2) + ' MB'; }
  function fmtTime(v) { try { var d = v ? new Date(v) : null; return d && isFinite(d.getTime()) ? d.toLocaleString() : ''; } catch (e) { return ''; } }
  function utf8(s) { return new TextEncoder().encode(String(s == null ? '' : s)); }
  function utf8Len(s) { return utf8(s).length; }
  function canon(v) {
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    var ks = Object.keys(v).filter(function (k) { return v[k] !== undefined; }).sort();
    return '{' + ks.map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
  }
  async function sha256Bytes(data) {
    if (!(window.crypto && crypto.subtle)) throw new Error('crypto-unavailable');
    var buf = data instanceof Uint8Array ? data : (typeof data === 'string' ? utf8(data) : new Uint8Array(data));
    return new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
  }
  async function sha256Hex(data) { var d = await sha256Bytes(data); return Array.prototype.map.call(d, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function toB64(bytes) { var a = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), s = ''; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function fromB64(v) { var b = atob(v), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function chunk76(b64) { return String(b64 || '').replace(/(.{76})/g, '$1\r\n').replace(/\r\n$/, ''); }
  function uuid() {
    try { if (crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {}
    var h = '0123456789abcdef', s = '';
    for (var i = 0; i < 36; i++) { if (i === 8 || i === 13 || i === 18 || i === 23) s += '-'; else if (i === 14) s += '4'; else s += h[Math.floor(Math.random() * 16)]; }
    return s;
  }
  function hostOf(url) { try { return new URL(url).hostname.replace(/[^a-z0-9.-]/gi, '').slice(0, 60) || 'page'; } catch (e) { return 'page'; } }
  function cleanHeader(v) { return String(v == null ? '' : v).replace(/[\r\n]+/g, ' ').replace(/[^\x20-\x7e]+/g, '?').slice(0, 300); }

  async function getSignKey() {
    if (window.odVaultEnabled && window.odVaultEnabled()) {
      var vk = window.odVaultGetSigningKey ? window.odVaultGetSigningKey() : null;
      if (!vk || !vk.privateJwk) throw new Error('vault-locked');
      var vp = await crypto.subtle.importKey('jwk', vk.privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
      return { priv: vp, pub: vk.publicJwk };
    }
    var raw = null; try { raw = localStorage.getItem(SIGNK); } catch (e) {}
    if (raw) {
      try {
        var j = JSON.parse(raw);
        if (j && j.privateJwk) {
          var p = await crypto.subtle.importKey('jwk', j.privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
          return { priv: p, pub: j.publicJwk };
        }
      } catch (e2) {}
    }
    if (!(window.crypto && crypto.subtle)) throw new Error('crypto-unavailable');
    var kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    var privJ = await crypto.subtle.exportKey('jwk', kp.privateKey), pubJ = await crypto.subtle.exportKey('jwk', kp.publicKey);
    try { localStorage.setItem(SIGNK, JSON.stringify({ privateJwk: privJ, publicJwk: pubJ, createdAt: nowIso() })); } catch (e3) {}
    return { priv: kp.privateKey, pub: pubJ };
  }
  async function signPayload(payload) {
    var data = canon(payload), k = await getSignKey();
    var sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k.priv, utf8(data));
    return { algorithm: 'ECDSA-P256-SHA256', payloadSha256: await sha256Hex(data), signature: toB64(sig), publicKey: k.pub, keyId: await sha256Hex(canon(k.pub)), signedAt: nowIso() };
  }
  async function verifyPayload(payload, integrity) {
    try {
      var pub = await crypto.subtle.importKey('jwk', integrity.publicKey, { name: 'ECDSA', namedCurve: 'P-256' }, true, ['verify']);
      var data = canon(payload), hash = await sha256Hex(data), keyId = await sha256Hex(canon(integrity.publicKey));
      var ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, fromB64(integrity.signature), utf8(data));
      return { ok: !!ok, hashOk: hash === integrity.payloadSha256, hash: hash, keyId: keyId };
    } catch (e) { return { ok: false, hashOk: false, error: String((e && e.message) || e) }; }
  }
  function proxyUrlFor(url) {
    var p = ''; try { p = (($('api-proxy-url') || {}).value || '').trim(); } catch (e) {}
    return p ? p + encodeURIComponent(url) : url;
  }
  async function fetchPage(rawUrl) {
    var target = String(rawUrl || '').trim();
    if (!/^https?:\/\//i.test(target)) throw new Error('Enter a valid http(s) URL.');
    var ctrl = null, timer = null;
    try { ctrl = new AbortController(); timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 20000); } catch (e) {}
    var res;
    try {
      res = await fetch(proxyUrlFor(target), { method: 'GET', cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
    } catch (e) {
      throw new Error('Fetch failed (network or CORS). Configure the CORS proxy in API & Proxy for cross-origin pages: ' + String((e && e.message) || e));
    } finally { if (timer) clearTimeout(timer); }
    if (!res) throw new Error('No response from server.');
    if (res.ok === false) throw new Error('HTTP ' + (res.status || '?') + ' ' + (res.statusText || ''));
    var body = await res.text();
    var headers = {};
    try {
      if (res.headers && typeof res.headers.forEach === 'function') {
        res.headers.forEach(function (v, k) { if (k && !/^set-cookie$/i.test(k) && !/^content-encoding$/i.test(k) && !/^content-length$/i.test(k)) headers[String(k).toLowerCase()] = String(v).slice(0, 600); });
      } else if (res.headers && typeof res.headers.get === 'function') {
        var ct0 = res.headers.get('content-type'); if (ct0) headers['content-type'] = String(ct0);
      }
    } catch (e2) {}
    var ct = headers['content-type'] || 'text/html; charset=utf-8';
    return {
      url: target, finalUrl: target, status: Number(res.status) || 200, statusText: String(res.statusText || 'OK'),
      contentType: ct, headers: headers, body: String(body == null ? '' : body), fetchedAt: nowIso()
    };
  }
  function extractTitle(html) {
    var m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(String(html || ''));
    if (!m) return '';
    return m[1].replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim().slice(0, 180);
  }
  function warcDate(iso) { try { return new Date(iso).toISOString().replace(/\.\d{3}Z$/, 'Z'); } catch (e) { return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'); } }
  async function buildWarc(cap) {
    var fetchedAt = cap.fetchedAt || nowIso();
    var body = String(cap.body == null ? '' : cap.body);
    var bodyBytes = utf8(body);
    var payloadDigest = 'sha256:' + toB64(await sha256Bytes(bodyBytes));
    var hdrLines = ['HTTP/1.1 ' + (Number(cap.status) || 200) + ' ' + (cap.statusText || 'OK')];
    var hdrs = cap.headers || {}, seen = {};
    Object.keys(hdrs).sort().forEach(function (k) {
      if (!k || !/^[a-z0-9-]+$/i.test(k)) return;
      var lk = k.toLowerCase(); if (lk === 'content-type' || lk === 'content-length' || seen[lk]) return; seen[lk] = 1;
      hdrLines.push(k + ': ' + cleanHeader(hdrs[k]));
    });
    if (!seen['content-type']) hdrLines.push('Content-Type: ' + cleanHeader(cap.contentType || 'text/html; charset=utf-8'));
    hdrLines.push('Content-Length: ' + bodyBytes.length);
    var httpHead = hdrLines.join('\r\n') + '\r\n\r\n';
    var block = httpHead + body;
    var blockDigest = 'sha256:' + toB64(await sha256Bytes(block));
    var ver = (typeof window.HUGIN_VERSION === 'string' && window.HUGIN_VERSION) ? window.HUGIN_VERSION : '9.729';
    var actor = ''; try { actor = String(localStorage.getItem('hugin_actor_v1') || '').trim(); } catch (e) {}
    var warcinfoBody = 'software: Hugin OSINT ' + ver + '\r\nformat: WARC File Format 1.0\r\n' + (actor ? 'operator: ' + cleanHeader(actor) + '\r\n' : '');
    var recInfo = ['WARC/1.0', 'WARC-Type: warcinfo', 'WARC-Date: ' + warcDate(fetchedAt), 'WARC-Record-ID: <urn:uuid:' + uuid() + '>', 'Content-Type: application/warc-fields', 'Content-Length: ' + utf8Len(warcinfoBody), '', warcinfoBody].join('\r\n') + '\r\n\r\n';
    var recResp = [
      'WARC/1.0', 'WARC-Type: response', 'WARC-Target-URI: ' + cleanHeader(cap.finalUrl || cap.url || ''),
      'WARC-Date: ' + warcDate(fetchedAt), 'WARC-Record-ID: <urn:uuid:' + uuid() + '>',
      'WARC-Block-Digest: ' + blockDigest, 'WARC-Payload-Digest: ' + payloadDigest,
      'Content-Type: application/http; msgtype=response', 'Content-Length: ' + utf8Len(block), '', block
    ].join('\r\n') + '\r\n\r\n';
    return recInfo + recResp;
  }
  function buildMhtml(cap) {
    var boundary = '----=_NextPart_HUGIN_' + uuid().replace(/-/g, '').slice(0, 20).toUpperCase();
    var body = String(cap.body == null ? '' : cap.body);
    var title = extractTitle(body) || cap.url;
    var date = new Date(cap.fetchedAt || Date.now()).toUTCString();
    var ct = cleanHeader(cap.contentType || 'text/html; charset=utf-8');
    var loc = cleanHeader(cap.finalUrl || cap.url || '');
    var b64 = chunk76(toB64(utf8(body)));
    return [
      'From: <Saved by Hugin OSINT>',
      'Subject: ' + cleanHeader(title),
      'Date: ' + date,
      'MIME-Version: 1.0',
      'Content-Type: multipart/related; type="text/html"; boundary="' + boundary + '"',
      '',
      '--' + boundary,
      'Content-Type: ' + ct,
      'Content-Transfer-Encoding: base64',
      'Content-Location: ' + loc,
      '',
      b64,
      '',
      '--' + boundary + '--',
      ''
    ].join('\r\n');
  }
  async function runCapture(rawUrl, opts) {
    opts = opts || {};
    var wantWarc = opts.warc !== false;
    var wantMhtml = opts.mhtml !== false;
    if (!wantWarc && !wantMhtml) { setStatus('od-wa-status', 'Select at least one archive format (WARC or MHTML).', true); return null; }
    var btn = $('od-wa-capture'); if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, true, 'Archiving…'); else btn.disabled = true; }
    setStatus('od-wa-status', 'Fetching page through ' + (proxyUrlFor('https://example.com') !== 'https://example.com' ? 'CORS proxy' : 'direct connection') + '…');
    try {
      var cap = await fetchPage(rawUrl);
      var title = extractTitle(cap.body) || cap.url;
      var fetchedAt = cap.fetchedAt || nowIso();
      var stamp = fetchedAt.replace(/[:.]/g, '-');
      var baseName = 'hugin-' + hostOf(cap.url) + '-' + stamp;
      var bodySha = await sha256Hex(utf8(cap.body));
      var bodyBytes = utf8(cap.body).length;
      var files = [], outputs = {};
      if (wantWarc) {
        var warc = await buildWarc(cap), warcSha = await sha256Hex(utf8(warc)), warcName = baseName + '.warc', warcBytes = utf8(warc).length;
        files.push({ name: warcName, format: 'warc', mediaType: 'application/warc', bytes: warcBytes, sha256: warcSha });
        outputs.warc = { name: warcName, sha256: warcSha, bytes: warcBytes, blob: new Blob([warc], { type: 'application/warc' }) };
      }
      if (wantMhtml) {
        var mhtml = buildMhtml(cap), mhtmlSha = await sha256Hex(utf8(mhtml)), mhtmlName = baseName + '.mhtml', mhtmlBytes = utf8(mhtml).length;
        files.push({ name: mhtmlName, format: 'mhtml', mediaType: 'multipart/related', bytes: mhtmlBytes, sha256: mhtmlSha });
        outputs.mhtml = { name: mhtmlName, sha256: mhtmlSha, bytes: mhtmlBytes, blob: new Blob([mhtml], { type: 'multipart/related' }) };
      }
      var payload = {
        type: 'hugin-web-archive-manifest', version: 1, app: 'Hugin OSINT',
        appVersion: (typeof window.HUGIN_VERSION === 'string' && window.HUGIN_VERSION) ? window.HUGIN_VERSION : '9.729',
        createdAt: nowIso(), url: cap.url, finalUrl: cap.finalUrl || cap.url, title: title, fetchedAt: fetchedAt,
        status: cap.status, contentType: cap.contentType, headers: cap.headers || {},
        byteCount: bodyBytes, sha256: bodySha, files: files
      };
      var integrity = await signPayload(payload);
      var manifest = Object.assign({}, payload, { integrity: integrity });
      var manifestText = JSON.stringify(manifest, null, 2);
      var manifestName = baseName + '.manifest.json';
      outputs.manifest = { name: manifestName, bytes: utf8Len(manifestText), sha256: await sha256Hex(manifestText), blob: new Blob([manifestText], { type: 'application/json' }) };
      lastCapture = {
        url: cap.url, finalUrl: cap.finalUrl || cap.url, title: title, fetchedAt: fetchedAt, capturedAt: nowIso(),
        status: cap.status, contentType: cap.contentType, sha256: bodySha, byteCount: bodyBytes, files: files,
        manifest: manifest, manifestText: manifestText, manifestName: manifestName, outputs: outputs
      };
      window._odWebArchiveLast = lastCapture;
      pushHistory(lastCapture);
      renderLast(lastCapture);
      setStatus('od-wa-status', 'Archived "' + title + '" · ' + files.map(function (f) { return f.format.toUpperCase() + ' ' + fmtBytes(f.bytes); }).join(' + ') + ' · SHA-256 ' + bodySha.slice(0, 16) + '… · manifest signed (ECDSA P-256, key ' + String(integrity.keyId || '').slice(0, 12) + '…).');
      toast('Web page archived with signed manifest', 'success');
      return lastCapture;
    } catch (e) {
      setStatus('od-wa-status', 'Archive failed: ' + String((e && e.message) || e), true);
      return null;
    } finally { if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, false); else btn.disabled = false; } }
  }
  function captureFromUI() {
    var url = (($('od-wa-url') || {}).value || '').trim();
    var warc = $('od-wa-warc'), mhtml = $('od-wa-mhtml');
    return runCapture(url, { warc: warc ? !!warc.checked : true, mhtml: mhtml ? !!mhtml.checked : true });
  }
  async function verifyManifest(input) {
    try {
      var man = input;
      if (typeof input === 'string') man = JSON.parse(input);
      if (!man || typeof man !== 'object') return { ok: false, error: 'No manifest data' };
      if (man.type !== 'hugin-web-archive-manifest') return { ok: false, error: 'Not a Hugin web archive manifest (type mismatch)' };
      if (!man.integrity) return { ok: false, error: 'Manifest is not signed' };
      var copy = {}; Object.keys(man).forEach(function (k) { if (k !== 'integrity') copy[k] = man[k]; });
      var r = await verifyPayload(copy, man.integrity);
      var filesOk = Array.isArray(man.files) && man.files.length > 0 && man.files.every(function (f) { return f && f.name && /^[0-9a-f]{64}$/i.test(String(f.sha256 || '')); });
      var pageOk = /^[0-9a-f]{64}$/i.test(String(man.sha256 || ''));
      var ok = !!(r.ok && r.hashOk && filesOk && pageOk);
      var err = !r.ok ? 'Signature is invalid' : !r.hashOk ? 'Payload hash is invalid' : !filesOk ? 'File digests are invalid' : !pageOk ? 'Page digest is invalid' : '';
      return {
        ok: ok, signatureOk: !!r.ok, hashOk: !!r.hashOk, filesOk: filesOk, pageOk: pageOk,
        keyId: r.keyId || '', signedAt: man.integrity.signedAt || '', url: man.url || '', title: man.title || '',
        sha256: man.sha256 || '', files: Array.isArray(man.files) ? man.files : [], error: err || r.error || ''
      };
    } catch (e) { return { ok: false, error: String((e && e.message) || e) }; }
  }
  async function verifyFileInput() {
    var inp = $('od-wa-verify-file'), file = inp && inp.files && inp.files[0];
    if (!file) {
      if (lastCapture && lastCapture.manifest) {
        var r0 = await verifyManifest(lastCapture.manifest); r0.source = 'last-capture'; window._odWebArchiveVerifyLast = r0;
        setVerifyUI(r0); return r0;
      }
      setStatus('od-wa-verify-status', 'Choose a saved manifest (.json) file to verify.', true);
      return null;
    }
    try {
      var txt = await file.text();
      var r = await verifyManifest(txt);
      window._odWebArchiveVerifyLast = r;
      setVerifyUI(r);
      return r;
    } catch (e) {
      setStatus('od-wa-verify-status', 'Could not read manifest: ' + String((e && e.message) || e), true);
      return null;
    }
  }
  function setVerifyUI(r) {
    var el = $('od-wa-verify-status'); if (!el) return;
    if (!r) return;
    if (r.ok) {
      el.textContent = 'Manifest valid: signature OK, payload hash OK, ' + r.files.length + ' file digest' + (r.files.length === 1 ? '' : 's') + ' OK · key ' + String(r.keyId || '').slice(0, 16) + '… · signed ' + fmtTime(r.signedAt) + (r.url ? ' · ' + r.url : '');
      el.style.color = '#15803d';
    } else {
      el.textContent = 'Manifest INVALID: ' + (r.error || 'verification failed') + (r.url ? ' · ' + r.url : '');
      el.style.color = '#b91c1c';
    }
  }
  function downloadBlob(blob, name) {
    if (!blob || !name) return false;
    try {
      var url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 1500); return true;
    } catch (e) { return false; }
  }
  function downloadOutput(kind) {
    if (!lastCapture || !lastCapture.outputs || !lastCapture.outputs[kind]) { setStatus('od-wa-status', 'Capture a page first to download ' + kind + '.', true); return false; }
    var o = lastCapture.outputs[kind];
    var ok = downloadBlob(o.blob, o.name);
    if (ok) setStatus('od-wa-status', 'Downloaded ' + o.name + ' (' + fmtBytes(o.bytes) + ').');
    return ok;
  }
  function refreshCaseSelect() {
    var sel = $('od-wa-case'); if (!sel) return;
    var doc = read(CK, { cases: [] }), list = Array.isArray(doc.cases) ? doc.cases.filter(function (c) { return c && c.id; }) : [];
    var cur = sel.value;
    var act = ''; try { var l = read(LK, {}); act = (l && l.caseId) || localStorage.getItem('od-case-active') || ''; } catch (e) {}
    sel.innerHTML = '<option value="">No case (evidence library only)</option>' + list.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.title || c.id) + (c.id === act ? ' (active)' : '') + '</option>'; }).join('');
    if (list.some(function (c) { return c.id === cur; })) sel.value = cur;
    else if (list.some(function (c) { return c.id === act; })) sel.value = act;
  }
  async function saveArchiveToCase() {
    if (!lastCapture) { setStatus('od-wa-status', 'Capture a page first to save it to a case.', true); return null; }
    var sel = $('od-wa-case'), caseId = sel ? sel.value : '';
    if (!caseId) { try { var l = read(LK, {}); caseId = (l && l.caseId) || localStorage.getItem('od-case-active') || ''; } catch (e) {} }
    var doc = read(CK, { cases: [] }), cases = Array.isArray(doc.cases) ? doc.cases : [];
    var c = cases.filter(function (x) { return x && x.id === caseId; })[0] || null;
    var lc = lastCapture, now = nowIso();
    var lines = [
      'Web archive snapshot', 'URL: ' + lc.url, 'Title: ' + lc.title, 'Captured: ' + lc.capturedAt,
      'HTTP status: ' + lc.status, 'Content-Type: ' + lc.contentType, 'Page SHA-256: ' + lc.sha256,
      'Manifest: ' + lc.manifestName + ' (ECDSA P-256 SHA-256 signed, key ' + String((lc.manifest.integrity || {}).keyId || '').slice(0, 16) + '…)',
      'Files:'
    ];
    lc.files.forEach(function (f) { lines.push('- ' + f.name + ' · ' + f.format.toUpperCase() + ' · ' + f.bytes + ' B · SHA-256 ' + f.sha256); });
    var summary = lines.join('\n');
    var evidence = null;
    try {
      if (typeof window.huginEvidenceSave === 'function') {
        evidence = await window.huginEvidenceSave({ title: ('Web archive: ' + lc.title).slice(0, 180), tool: 'Web Archive', engine: 'Web Archive', url: lc.url, text: summary, kind: 'web-archive', tags: ['web-archive', 'snapshot', 'warc', 'mhtml'], caseId: c ? c.id : null, capturedAt: now });
      }
    } catch (e) {}
    if (!c) {
      if (evidence) { setStatus('od-wa-status', 'Saved archive to the evidence library (no case selected).'); toast('Archive saved to evidence', 'success'); return { ok: true, caseId: null, evidenceId: evidence.id || null, evidenceHash: evidence.sha256 || '' }; }
      setStatus('od-wa-status', 'Could not save the archive (evidence module unavailable).', true); return null;
    }
    var evHash = (evidence && evidence.sha256) ? evidence.sha256 : await sha256Hex(summary);
    var findingId = 'entry_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5);
    var finding = {
      id: findingId,
      title: ('Web archive: ' + lc.title).slice(0, 180),
      description: 'Captured ' + lc.capturedAt + '. URL: ' + lc.url + '. Page SHA-256: ' + lc.sha256 + ' (' + lc.byteCount + ' B). Files: ' + lc.files.map(function (f) { return f.format.toUpperCase() + ' ' + f.name + ' [' + f.sha256.slice(0, 12) + '…]'; }).join(', ') + '. Manifest signed with ECDSA P-256 SHA-256 (key ' + String((lc.manifest.integrity || {}).keyId || '').slice(0, 16) + '…).',
      value: lc.url.slice(0, 300), url: lc.url, source: 'Web Archive', type: 'document', confidence: 'medium', status: 'unverified',
      tags: ['web-archive', 'snapshot'], createdAt: now, updatedAt: now,
      evidence: [{ id: evidence ? evidence.id : ('ev_' + Date.now().toString(36)), kind: 'text', title: 'Web archive manifest summary', sha256: evHash, size: summary.length, capturedAt: now }]
    };
    c.findings = Array.isArray(c.findings) ? c.findings : [];
    c.findings.unshift(finding); if (c.findings.length > 250) c.findings.length = 250;
    c.updatedAt = now;
    c.custody = Array.isArray(c.custody) ? c.custody : [];
    var prevHash = c.custody.length ? c.custody[c.custody.length - 1].hash : 'GENESIS';
    var actor = String(c.owner || localStorage.getItem('hugin_actor_v1') || '').trim().slice(0, 100);
    var body = { seq: c.custody.length + 1, ts: now, action: 'archive.capture', detail: ('Web archive: ' + lc.title + ' · ' + evHash.slice(0, 12)).slice(0, 200), prevHash: prevHash };
    if (actor) body.actor = actor;
    var chainHash = await sha256Hex(canon(body));
    c.custody.push(Object.assign({}, body, { hash: chainHash, at: now }));
    try { localStorage.setItem(CK, JSON.stringify({ version: doc.version || 2, cases: cases, updatedAt: now })); }
    catch (e) { setStatus('od-wa-status', 'Could not store the archive in the case (storage full?).', true); return null; }
    try { if (window.huginCaseReload) window.huginCaseReload(); } catch (e2) {}
    try { if (window.odOverviewRefresh) window.odOverviewRefresh(); if (window.odCaseInboxRefresh) window.odCaseInboxRefresh(); } catch (e3) {}
    setStatus('od-wa-status', 'Saved archive finding and evidence to "' + String(c.title || c.id) + '" with custody entry archive.capture.');
    toast('Archive saved to case', 'success');
    return { ok: true, caseId: c.id, caseTitle: String(c.title || c.id), findingId: findingId, evidenceId: evidence ? evidence.id : null, evidenceHash: evHash, custodyHash: chainHash };
  }
  function historyList() { var a = read(HISTK, []); return Array.isArray(a) ? a : []; }
  function pushHistory(lc) {
    var a = historyList();
    a.unshift({ at: lc.capturedAt, url: lc.url, title: lc.title, status: lc.status, contentType: lc.contentType, sha256: lc.sha256, byteCount: lc.byteCount, files: lc.files.map(function (f) { return { name: f.name, format: f.format, bytes: f.bytes, sha256: f.sha256 }; }) });
    write(HISTK, a.slice(0, 20));
    renderHistory();
  }
  function renderHistory() {
    var box = $('od-wa-history'); if (!box) return;
    var a = historyList(), badge = $('od-wa-count'); if (badge) badge.textContent = String(a.length);
    if (!a.length) { box.innerHTML = ''; return; }
    box.innerHTML = '<b class="od-small-muted">Recent archives (local history)</b><div class="od-wa-history-list">' + a.slice(0, 10).map(function (h) {
      return '<div class="od-wa-history-row"><span><b>' + esc(h.title || h.url) + '</b> · ' + esc(fmtTime(h.at)) + '</span><span><code>' + esc(String(h.sha256 || '').slice(0, 12)) + '…</code> · ' + esc((h.files || []).map(function (f) { return f.format.toUpperCase(); }).join('+')) + ' <button type="button" class="btn btn-secondary btn-sm" data-wa-use="' + esc(h.url) + '">Use URL</button></span></div>';
    }).join('') + '</div>';
  }
  function renderLast(lc) {
    var box = $('od-wa-out'); if (!box) return;
    if (!lc) { box.innerHTML = ''; return; }
    var integ = lc.manifest.integrity || {};
    box.innerHTML = '<div class="od-wa-card"><b>' + esc(lc.title || lc.url) + '</b>' +
      '<div class="od-wa-grid">' +
      '<div><span class="small-muted">URL</span><br><a href="' + esc(lc.url) + '" target="_blank" rel="noopener noreferrer">' + esc(lc.url) + '</a></div>' +
      '<div><span class="small-muted">Status</span><br>HTTP ' + esc(String(lc.status)) + ' · ' + esc(lc.contentType) + '</div>' +
      '<div><span class="small-muted">Captured</span><br>' + esc(fmtTime(lc.capturedAt)) + '</div>' +
      '<div><span class="small-muted">Page size / SHA-256</span><br>' + esc(fmtBytes(lc.byteCount)) + ' · <code>' + esc(lc.sha256) + '</code></div>' +
      '</div>' +
      '<div style="margin-top:8px;"><span class="od-wa-badge is-ok">Manifest signed</span> <small class="small-muted">' + esc(integ.algorithm || 'ECDSA-P256-SHA256') + ' · key ' + esc(String(integ.keyId || '').slice(0, 16)) + '… · ' + esc(fmtTime(integ.signedAt)) + '</small></div>' +
      '<div style="margin-top:8px;">' + lc.files.map(function (f) { return '<div><b>' + esc(f.format.toUpperCase()) + '</b> ' + esc(f.name) + ' · ' + esc(fmtBytes(f.bytes)) + ' · <code>' + esc(f.sha256) + '</code></div>'; }).join('') + '</div>' +
      '</div>';
    ['warc', 'mhtml', 'manifest'].forEach(function (k) {
      var map = { warc: 'od-wa-dl-warc', mhtml: 'od-wa-dl-mhtml', manifest: 'od-wa-dl-manifest' };
      var b = $(map[k]); if (b) b.disabled = !(lc.outputs && lc.outputs[k]);
    });
    var sb = $('od-wa-save-case'); if (sb) sb.disabled = false;
  }
  function wire() {
    var cap = $('od-wa-capture'); if (cap) cap.addEventListener('click', captureFromUI);
    var warc = $('od-wa-dl-warc'); if (warc) warc.addEventListener('click', function () { downloadOutput('warc'); });
    var mhtml = $('od-wa-dl-mhtml'); if (mhtml) mhtml.addEventListener('click', function () { downloadOutput('mhtml'); });
    var man = $('od-wa-dl-manifest'); if (man) man.addEventListener('click', function () { downloadOutput('manifest'); });
    var sc = $('od-wa-save-case'); if (sc) sc.addEventListener('click', saveArchiveToCase);
    var vf = $('od-wa-verify'); if (vf) vf.addEventListener('click', verifyFileInput);
    var card = $('od-webarchive-card'); if (card) card.addEventListener('toggle', function () { if (card.open) refreshCaseSelect(); });
    var hist = $('od-wa-history'); if (hist) hist.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-wa-use]') : null; if (!b) return;
      var inp = $('od-wa-url'); if (inp) { inp.value = b.getAttribute('data-wa-use') || ''; inp.focus(); }
    });
    var urlInput = $('od-wa-url'); if (urlInput) urlInput.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') captureFromUI(); });
    refreshCaseSelect(); renderHistory();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
  window.odWebArchiveCapture = runCapture;
  window.odWebArchiveVerify = verifyManifest;
  window.odWebArchiveVerifyFile = verifyFileInput;
  window.odWebArchiveState = function () { return window._odWebArchiveLast || lastCapture || null; };
  window.odWebArchiveBuildWarc = buildWarc;
  window.odWebArchiveBuildMhtml = buildMhtml;
  window.odWebArchiveSaveToCase = saveArchiveToCase;
  window.odWebArchiveHistory = historyList;
})();
