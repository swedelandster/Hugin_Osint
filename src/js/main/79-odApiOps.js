/* v9.722: API & Proxy extras - proxy pool health-check/fallback, per-key test buttons, local request log with masked replay, scheduled backups with optional encryption. */
(function () {
  'use strict';
  var PK = 'hugin_proxy_pool_v1', RK = 'hugin_request_log_v1', BK = 'hugin_backup_schedule_v1';
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function nowIso() { return new Date().toISOString(); }
  function fmt(iso) { try { return iso ? new Date(iso).toLocaleString() : ''; } catch (e) { return String(iso || ''); } }
  function setStatus(id, msg, bad) { var el = $(id); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function toast(m, k) { try { if (window.odToast) window.odToast(String(m), k || 'success'); } catch (e) {} }
  function uid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  function cut(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  /* ================= 1. Proxy pool ================= */
  function pool() { var a = read(PK, []); return Array.isArray(a) ? a.filter(function (p) { return p && p.id && p.url; }).map(function (p, i) { return Object.assign({ order: i, enabled: true, status: 'untested', latency: null, error: '', lastCheck: '' }, p); }) : []; }
  function savePool(list) { write(PK, list.map(function (p, i) { return { id: p.id, label: p.label || '', url: p.url, enabled: p.enabled !== false, order: i, status: p.status || 'untested', latency: p.latency == null ? null : p.latency, error: p.error || '', lastCheck: p.lastCheck || '' }; })); }
  function addProxy(label, url) {
    url = String(url || '').trim(); label = String(label || '').trim() || url;
    if (!/^https?:\/\//i.test(url)) throw new Error('Proxy URL must start with http:// or https://');
    var list = pool(); if (list.some(function (p) { return p.url === url; })) throw new Error('Proxy already in pool');
    var p = { id: uid('px_'), label: label.slice(0, 80), url: url.slice(0, 500), enabled: true, status: 'untested', latency: null, error: '', lastCheck: '' };
    list.push(p); savePool(list); renderPool(); return p;
  }
  function removeProxy(id) { var list = pool().filter(function (p) { return p.id !== id; }); savePool(list); renderPool(); return list.length; }
  function moveProxy(id, dir) {
    var list = pool(), i = list.findIndex(function (p) { return p.id === id; }); if (i < 0) return false;
    var j = i + (dir < 0 ? -1 : 1); if (j < 0 || j >= list.length) return false;
    var tmp = list[i]; list[i] = list[j]; list[j] = tmp; savePool(list); renderPool(); return true;
  }
  function toggleProxy(id, on) { var list = pool(); var p = list.filter(function (x) { return x.id === id; })[0]; if (!p) return false; p.enabled = !!on; savePool(list); renderPool(); return true; }
  function checkProxy(p, testUrl) {
    var target = String(testUrl || 'https://example.com/').trim();
    var u = p.url + encodeURIComponent(target);
    var t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    var ctrl = new AbortController(), timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 8000);
    return fetch(u, { method: 'GET', signal: ctrl.signal, cache: 'no-store' }).then(function (res) {
      clearTimeout(timer); var ms = Math.round(((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0);
      var ok = !!res && (res.ok || res.type === 'opaque' || (res.status >= 200 && res.status < 400));
      return { ok: ok, status: res ? res.status : 0, latency: ms, error: ok ? '' : ('HTTP ' + (res ? res.status : '?')) };
    }, function (e) {
      clearTimeout(timer); var ms = Math.round(((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0);
      return { ok: false, status: 0, latency: ms, error: String((e && e.message) || e) };
    });
  }
  async function checkProxyById(id) {
    var list = pool(), p = list.filter(function (x) { return x.id === id; })[0]; if (!p) return null;
    var r = await checkProxy(p);
    var fresh = pool(), q = fresh.filter(function (x) { return x.id === id; })[0]; if (!q) return null;
    q.status = r.ok ? 'ok' : 'error'; q.latency = r.latency; q.error = r.error; q.lastCheck = nowIso();
    savePool(fresh); renderPool(); return q;
  }
  async function checkAllProxies() {
    var list = pool().filter(function (p) { return p.enabled !== false; }); if (!list.length) { setStatus('od-pp-status', 'Add at least one proxy to the pool first.', true); return []; }
    setStatus('od-pp-status', 'Checking ' + list.length + ' prox' + (list.length === 1 ? 'y' : 'ies') + ' in fallback order…');
    var out = [];
    for (var i = 0; i < list.length; i++) out.push(await checkProxyById(list[i].id));
    var ok = out.filter(function (p) { return p && p.status === 'ok'; });
    setStatus('od-pp-status', 'Health check complete: ' + ok.length + ' of ' + out.length + ' prox' + (out.length === 1 ? 'y' : 'ies') + ' healthy' + (ok.length ? ' · fastest: ' + ok.slice().sort(function (a, b) { return (a.latency || 99999) - (b.latency || 99999); })[0].label + ' (' + ok.slice().sort(function (a, b) { return (a.latency || 99999) - (b.latency || 99999); })[0].latency + ' ms)' : ''), !ok.length);
    return out;
  }
  function bestProxy() {
    var list = pool().filter(function (p) { return p.enabled !== false && p.status === 'ok'; });
    list.sort(function (a, b) { return a.order - b.order; });
    var p = list[0]; return p ? p.url : '';
  }
  async function proxyPoolFetch(url, opts) {
    var list = pool().filter(function (p) { return p.enabled !== false; });
    if (!list.length) return fetch(url, opts);
    var errors = [];
    for (var i = 0; i < list.length; i++) {
      var p = list[i], proxied = p.url + encodeURIComponent(String(url));
      try {
        var t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        var res = await fetch(proxied, opts);
        if (res && (res.ok || res.type === 'opaque')) {
          p.status = 'ok'; p.latency = Math.round(((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0); p.error = ''; p.lastCheck = nowIso();
          savePool(pool().map(function (x) { return x.id === p.id ? p : x; })); renderPool();
          return res;
        }
        p.status = 'error'; p.error = 'HTTP ' + (res ? res.status : '?'); p.lastCheck = nowIso(); errors.push(p.label + ': ' + p.error);
      } catch (e) { p.status = 'error'; p.error = String((e && e.message) || e); p.lastCheck = nowIso(); errors.push(p.label + ': ' + p.error); }
      savePool(pool().map(function (x) { return x.id === p.id ? p : x; })); renderPool();
    }
    throw new Error('All proxies failed: ' + errors.join(' | '));
  }
  function renderPool() {
    var box = $('od-pp-list'), list = pool(), badge = $('od-pp-count'); if (badge) badge.textContent = String(list.length);
    if (!box) return;
    if (!list.length) { box.innerHTML = '<div class="od-small-muted">No proxies yet. Add one or more CORS proxy prefixes (the target URL is appended URL-encoded) and run Health check to rank them by latency.</div>'; return; }
    box.innerHTML = list.map(function (p, i) {
      return '<div class="od-pp-item od-pp-status-' + esc(p.status || 'untested') + '" data-pp-id="' + esc(p.id) + '"><div class="od-pp-head"><span class="od-pp-order">' + (i + 1) + '</span><strong>' + esc(p.label) + '</strong><span class="od-pp-badge">' + esc(p.status || 'untested') + '</span>' + (p.latency != null ? '<small>' + p.latency + ' ms</small>' : '') + '</div><div class="od-pp-url"><code>' + esc(p.url) + '</code></div>' + (p.error ? '<div class="od-pp-err">' + esc(p.error) + '</div>' : '') + (p.lastCheck ? '<div class="od-pp-time">Checked ' + esc(fmt(p.lastCheck)) + '</div>' : '') +
        '<div class="od-pp-actions"><label class="od-pp-enable"><input type="checkbox" data-pp-enable="' + esc(p.id) + '"' + (p.enabled !== false ? ' checked' : '') + '/> Enabled</label><button type="button" class="btn btn-secondary btn-sm" data-pp-move="up" data-pp-id="' + esc(p.id) + '"' + (i === 0 ? ' disabled' : '') + '>Up</button><button type="button" class="btn btn-secondary btn-sm" data-pp-move="down" data-pp-id="' + esc(p.id) + '"' + (i === list.length - 1 ? ' disabled' : '') + '>Down</button><button type="button" class="btn btn-primary btn-sm" data-pp-check="' + esc(p.id) + '">Check</button><button type="button" class="btn btn-secondary btn-sm" data-pp-use="' + esc(p.id) + '">Use in proxy field</button><button type="button" class="btn btn-secondary btn-sm" data-pp-del="' + esc(p.id) + '">Delete</button></div></div>';
    }).join('');
  }

  /* ================= 2. API key test buttons ================= */
  var KEY_TESTS = {
    github: { label: 'GitHub', method: 'GET', url: 'https://api.github.com/user', headers: function (k) { return { Authorization: 'Bearer ' + k, Accept: 'application/vnd.github+json' }; }, parse: function (j, res) { var rem = res.headers && res.headers.get ? res.headers.get('x-ratelimit-remaining') : null; var lim = res.headers && res.headers.get ? res.headers.get('x-ratelimit-limit') : null; return { valid: true, quota: rem != null ? rem + (lim != null ? ' / ' + lim : '') + ' requests remaining' : (j && j.login ? 'user ' + j.login : '') }; } },
    shodan: { label: 'Shodan', method: 'GET', url: function (k) { return 'https://api.shodan.io/api-info?key=' + encodeURIComponent(k); }, parse: function (j) { return { valid: true, quota: (j.query_credits != null ? j.query_credits + ' query credits' : '') + (j.scan_credits != null ? (j.query_credits != null ? ' · ' : '') + j.scan_credits + ' scan credits' : '') + (j.plan ? ' · plan ' + j.plan : '') }; } },
    virustotal: { label: 'VirusTotal', method: 'GET', url: 'https://www.virustotal.com/api/v3/users/current', headers: function (k) { return { 'x-apikey': k }; }, parse: function (j) { var q = j && j.data && j.data.attributes && j.data.attributes.quotas; return { valid: true, quota: q && q.api_requests_daily ? (q.api_requests_daily.used + ' / ' + q.api_requests_daily.allowed + ' daily requests used') : (j && j.data && j.data.id ? 'account ' + j.data.id : '') }; } },
    hibp: { label: 'Have I Been Pwned', method: 'GET', url: 'https://haveibeenpwned.com/api/v3/subscription/status', headers: function (k) { return { 'hibp-api-key': k, 'User-Agent': 'Hugin-OSINT' }; }, parse: function (j) { return { valid: true, quota: j && j.SubscriptionStatus ? j.SubscriptionStatus + (j.DomainName ? ' · ' + j.DomainName : '') : '' }; } },
    ipinfo: { label: 'ipinfo.io', method: 'GET', url: function (k) { return 'https://ipinfo.io/me?token=' + encodeURIComponent(k); }, parse: function (j) { return { valid: true, quota: j && j.plan ? 'plan ' + j.plan : '' }; } },
    urlscan: { label: 'URLScan.io', method: 'GET', url: 'https://urlscan.io/user/quotas/', headers: function (k) { return { 'API-Key': k }; }, parse: function (j) { return { valid: true, quota: j && j.limits ? JSON.stringify(j.limits).slice(0, 100) : '' }; } },
    securitytrails: { label: 'SecurityTrails', method: 'GET', url: 'https://api.securitytrails.com/v1/account/usage', headers: function (k) { return { APIKEY: k }; }, parse: function (j) { return { valid: true, quota: j && j.monthly_usage != null ? j.monthly_usage + ' monthly usage' : '' }; } },
    greynoise: { label: 'GreyNoise', method: 'GET', url: function (k) { return 'https://api.greynoise.io/v2/riot/8.8.8.8'; }, headers: function (k) { return { key: k }; }, parse: function () { return { valid: true, quota: '' }; } }
  };
  function keyKindFromId(id) { return String(id || '').replace(/^api-key-/, ''); }
  function keyInput(kind) { return $('api-key-' + kind); }
  function keyTestStatusEl(kind) { return $('od-key-test-' + kind); }
  async function testKey(kind) {
    var def = KEY_TESTS[kind], inp = keyInput(kind), span = keyTestStatusEl(kind);
    function set(msg, cls) { if (span) { span.textContent = msg; span.className = 'od-key-test-status' + (cls ? ' ' + cls : ''); } }
    if (!inp) return { ok: false, error: 'key field not found' };
    var key = String(inp.value || '').trim();
    if (!key) { set('No key entered', 'is-missing'); return { ok: false, error: 'no key' }; }
    if (!def) { set('Key present · no online test endpoint configured for this provider', 'is-present'); return { ok: true, present: true, quota: '' }; }
    set('Testing…', 'is-testing');
    var url = typeof def.url === 'function' ? def.url(key) : def.url;
    var opts = { method: def.method || 'GET', headers: def.headers ? def.headers(key) : {} };
    var t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    try {
      var res = await fetch(url, opts);
      var ms = Math.round(((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0);
      if (!res || !res.ok) { var msg = 'Invalid or rejected · HTTP ' + (res ? res.status : '?') + ' · ' + ms + ' ms'; set(msg, 'is-bad'); return { ok: false, status: res ? res.status : 0, latency: ms }; }
      var j = null; try { j = await res.json(); } catch (e) {}
      var parsed = def.parse ? def.parse(j || {}, res) : { valid: true, quota: '' };
      if (parsed && parsed.valid === false) { set('Invalid key', 'is-bad'); return { ok: false, latency: ms }; }
      var txt = 'Valid · ' + (parsed.quota || 'key accepted') + ' · ' + ms + ' ms'; set(txt, 'is-ok');
      return { ok: true, latency: ms, quota: parsed.quota || '', detail: txt };
    } catch (e) {
      set('Test failed (network/CORS): ' + cut((e && e.message) || e, 80), 'is-bad'); return { ok: false, error: String((e && e.message) || e) };
    }
  }
  async function testAllKeys() {
    var kinds = Object.keys(KEY_TESTS).filter(function (k) { return keyInput(k); });
    var results = [];
    for (var i = 0; i < kinds.length; i++) { var r = await testKey(kinds[i]); results.push(Object.assign({ kind: kinds[i] }, r)); }
    var ok = results.filter(function (r) { return r.ok; }).length;
    setStatus('od-keytest-status', 'API key tests: ' + ok + ' valid of ' + results.length + ' configured key fields tested.');
    return results;
  }
  function injectKeyTestButtons() {
    document.querySelectorAll('input[id^="api-key-"]').forEach(function (inp) {
      var kind = keyKindFromId(inp.id);
      if (!kind || inp.getAttribute('data-key-test-injected') === '1') return;
      if (inp.closest('.od-key-test-row')) return;
      var group = inp.closest('.form-group'); if (!group) return;
      var row = document.createElement('div'); row.className = 'od-key-test-row';
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn btn-secondary btn-sm od-key-test-btn'; btn.setAttribute('data-key-test-btn', kind); btn.textContent = KEY_TESTS[kind] ? 'Test key' : 'Check key';
      var span = document.createElement('span'); span.id = 'od-key-test-' + kind; span.className = 'od-key-test-status'; span.setAttribute('aria-live', 'polite');
      btn.addEventListener('click', function () { testKey(kind); });
      row.appendChild(btn); row.appendChild(span); group.appendChild(row); inp.setAttribute('data-key-test-injected', '1');
    });
  }

  /* ================= 3. Local request log ================= */
  var MASK_KEYS = /^(key|api_key|apikey|api-key|token|access_token|refresh_token|auth|authorization|password|passwd|secret|signature|sig|cx|client_secret|session|sid)$/i;
  function maskUrl(url) {
    var s = String(url || '');
    try {
      var u = new URL(s, location.href);
      var changed = false;
      u.searchParams.forEach(function (v, k) { if (MASK_KEYS.test(k) || /key|token|secret|password/i.test(k)) { u.searchParams.set(k, '***'); changed = true; } });
      if (!changed) return s;
      return u.toString().replace(/%2A%2A%2A/g, '***');
    } catch (e) { return s.replace(/([?&](?:key|api_key|apikey|token|access_token|password|secret|signature|sig|cx)=)[^&#]*/gi, '$1***'); }
  }
  function logList() { var a = read(RK, []); return Array.isArray(a) ? a : []; }
  function logSave(a) { write(RK, a.slice(0, 100)); renderLog(); }
  function inferReason(status, err) {
    if (status >= 400) return status === 401 || status === 403 ? 'Auth/permission (' + status + ')' : status === 429 ? 'Rate limit (429)' : status === 404 ? 'Not found (404)' : status >= 500 ? 'Server error (' + status + ')' : 'HTTP ' + status;
    var s = String((err && err.name) || '') + ' ' + String((err && err.message) || err || '');
    if (/abort/i.test(s)) return 'Timeout/aborted';
    if (/failed to fetch|networkerror|load failed|typeerror/i.test(s)) return 'Network or CORS blocked';
    return s ? cut(s, 100) : 'Unknown error';
  }
  function recordLog(entry) { var list = logList(); list.unshift(entry); logSave(list); return entry; }
  async function reqReplay(id) {
    var list = logList(), item = list.filter(function (x) { return x.id === id; })[0]; if (!item) return null;
    item.replays = (Number(item.replays) || 0) + 1; item.lastReplayAt = nowIso();
    try {
      var res = await fetch(item.maskedUrl, { method: item.method || 'GET', cache: 'no-store' });
      item.replayStatus = res ? res.status : 0; item.replayError = '';
      logSave(list);
      setStatus('od-reqlog-status', 'Replayed masked request (' + (item.method || 'GET') + ' ' + cut(item.maskedUrl, 90) + '): HTTP ' + (res ? res.status : '?'));
      return { ok: !!res && res.ok, status: res ? res.status : 0, url: item.maskedUrl };
    } catch (e) {
      item.replayStatus = 0; item.replayError = inferReason(0, e); logSave(list);
      setStatus('od-reqlog-status', 'Replay failed: ' + item.replayError, true);
      return { ok: false, status: 0, error: item.replayError };
    }
  }
  function renderLog() {
    var box = $('od-reqlog-list'), list = logList(), badge = $('od-reqlog-count'); if (badge) badge.textContent = String(list.length);
    if (!box) return;
    if (!list.length) { box.innerHTML = '<div class="od-small-muted">No failed calls logged yet. Failed odFetch calls (HTTP errors, CORS/network failures, timeouts) are recorded locally with sensitive query values masked.</div>'; return; }
    box.innerHTML = list.map(function (x) {
      return '<div class="od-rl-item" data-rl-id="' + esc(x.id) + '"><div class="od-rl-head"><span class="od-rl-method">' + esc(x.method || 'GET') + '</span><span class="od-rl-status">' + esc(x.status || 0) + '</span><strong>' + esc(x.reason || '') + '</strong><small>' + esc(fmt(x.at)) + '</small></div><div class="od-rl-url"><code>' + esc(cut(x.maskedUrl || '', 180)) + '</code></div>' + (x.error ? '<div class="od-rl-err">' + esc(cut(x.error, 160)) + '</div>' : '') + (x.maskedFields && x.maskedFields.length ? '<div class="od-rl-masked">Masked: ' + esc(x.maskedFields.join(', ')) + '</div>' : '') + (x.replayStatus ? '<div class="od-rl-replay">Last replay: HTTP ' + esc(x.replayStatus) + (x.replays ? ' · ' + x.replays + ' replay(s)' : '') + '</div>' : '') + '<div class="od-rl-actions"><button type="button" class="btn btn-secondary btn-sm" data-rl-replay="' + esc(x.id) + '">Replay (masked)</button></div></div>';
    }).join('');
  }
  function installFetchLog() {
    if (typeof window.odFetch !== 'function' || window.odFetch.__odLogWrapped) return;
    var orig = window.odFetch;
    var wrapped = async function (url, opts) {
      var method = String((opts && opts.method) || 'GET').toUpperCase(), masked = maskUrl(url), fields = [];
      try { var u = new URL(String(url), location.href); u.searchParams.forEach(function (v, k) { if (MASK_KEYS.test(k) || /key|token|secret|password/i.test(k)) fields.push(k); }); } catch (e) {}
      try {
        var res = await orig.apply(this, arguments);
        if (res && res.ok === false) {
          var status = Number(res.status) || 0;
          recordLog({ id: uid('rl_'), at: nowIso(), method: method, maskedUrl: masked, status: status, reason: inferReason(status, null), error: '', maskedFields: fields, source: 'odFetch' });
        }
        return res;
      } catch (e) {
        recordLog({ id: uid('rl_'), at: nowIso(), method: method, maskedUrl: masked, status: 0, reason: inferReason(0, e), error: String((e && e.message) || e), maskedFields: fields, source: 'odFetch' });
        throw e;
      }
    };
    wrapped.__odLogWrapped = true; wrapped.__odOrig = orig;
    window.odFetch = wrapped;
  }
  function clearLog() { logSave([]); setStatus('od-reqlog-status', 'Request log cleared.'); return true; }

  /* ================= 4. Scheduled backups with optional encryption ================= */
  function schedCfg() { var c = read(BK, {}); return { enabled: !!c.enabled, everyDays: Number(c.everyDays) > 0 ? Number(c.everyDays) : 7, auto: !!c.auto, lastBackupAt: c.lastBackupAt || '', passphrase: String(c.passphrase || '') }; }
  function saveSchedCfg(c) { write(BK, { enabled: !!c.enabled, everyDays: Number(c.everyDays) > 0 ? Number(c.everyDays) : 7, auto: !!c.auto, lastBackupAt: c.lastBackupAt || '', passphrase: String(c.passphrase || '') }); renderSched(); }
  function allData() { var data = {}; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (!k) continue; data[k] = localStorage.getItem(k); } return data; }
  function bufToB64(buf) { var arr = new Uint8Array(buf), s = ''; for (var i = 0; i < arr.length; i++) s += String.fromCharCode(arr[i]); return btoa(s); }
  function b64ToBuf(b64) { var s = atob(b64), arr = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) arr[i] = s.charCodeAt(i); return arr; }
  async function encryptBackup(payload, passphrase) {
    if (!(window.crypto && crypto.subtle)) throw new Error('WebCrypto is not available');
    var enc = new TextEncoder(), salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    var base = await crypto.subtle.importKey('raw', enc.encode(String(passphrase)), 'PBKDF2', false, ['deriveKey']);
    var key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: 120000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
    var ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, enc.encode(JSON.stringify(payload)));
    return { type: 'hugin-encrypted-backup', version: 1, algorithm: 'AES-GCM', kdf: 'PBKDF2-SHA256', iterations: 120000, salt: bufToB64(salt), iv: bufToB64(iv), ciphertext: bufToB64(ct), createdAt: nowIso() };
  }
  async function decryptBackup(env, passphrase) {
    if (!env || env.type !== 'hugin-encrypted-backup') throw new Error('Not an encrypted Hugin backup');
    var enc = new TextEncoder(), dec = new TextDecoder(), salt = b64ToBuf(env.salt), iv = b64ToBuf(env.iv), ct = b64ToBuf(env.ciphertext);
    var base = await crypto.subtle.importKey('raw', enc.encode(String(passphrase || '')), 'PBKDF2', false, ['deriveKey']);
    var key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: Number(env.iterations) || 120000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    var pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, key, ct);
    return JSON.parse(dec.decode(pt));
  }
  async function runBackup(opts) {
    opts = opts || {}; var pass = opts.passphrase != null ? String(opts.passphrase) : schedCfg().passphrase;
    var payload = { app: 'HUGIN OSINT', type: 'hugin-full-backup', version: 2, exportedAt: nowIso(), keys: {}, data: allData() };
    var out = payload, encrypted = false;
    if (pass) { out = await encryptBackup(payload, pass); encrypted = true; }
    var name = 'hugin-full-backup-' + new Date().toISOString().slice(0, 10) + (encrypted ? '.enc' : '') + '.json';
    var json = JSON.stringify(out, null, 2);
    window._odBackupLast = { filename: name, encrypted: encrypted, payload: out, json: json, at: nowIso() };
    if (!opts.noDownload) { try { var blob = new Blob([json], { type: 'application/json' }), url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 1000); } catch (e) {} }
    var cfg = schedCfg(); cfg.lastBackupAt = nowIso(); saveSchedCfg(cfg);
    setStatus('od-bks-status', 'Backup ' + (encrypted ? 'encrypted (AES-GCM, PBKDF2-SHA256)' : 'saved unencrypted') + ': ' + name + ' (' + Math.round(json.length / 1024) + ' KB).');
    toast('Backup created: ' + name, 'success');
    return window._odBackupLast;
  }
  function backupDue(nowMs) {
    var cfg = schedCfg(); if (!cfg.enabled) return { due: false, reason: 'disabled' };
    var last = cfg.lastBackupAt ? Date.parse(cfg.lastBackupAt) : 0, now = nowMs != null ? nowMs : Date.now(), every = cfg.everyDays * 86400000;
    if (!last) return { due: true, reason: 'never backed up', nextAt: now };
    var nextAt = last + every; return { due: now >= nextAt, reason: now >= nextAt ? 'interval elapsed' : 'not due yet', nextAt: nextAt };
  }
  async function schedulerCheck(opts) {
    opts = opts || {}; var s = backupDue(opts.nowMs); var cfg = schedCfg();
    if (!s.due) { setStatus('od-bks-status', 'Backup schedule: next backup due ' + fmt(new Date(s.nextAt).toISOString()) + ' (' + cfg.everyDays + '-day interval).'); return { due: false, action: 'none', nextAt: s.nextAt }; }
    if (cfg.auto) {
      setStatus('od-bks-status', 'Scheduled backup is due (' + s.reason + ') — creating local export automatically…');
      var res = await runBackup({ noDownload: !!opts.noDownload, passphrase: cfg.passphrase });
      return { due: true, action: 'backup', backup: res };
    }
    try { if (typeof window.Notification !== 'undefined' && window.Notification.permission === 'granted') new window.Notification('Hugin backup due', { body: 'Your ' + cfg.everyDays + '-day backup interval has elapsed. Open API & Proxy to export.' }); } catch (e) {}
    setStatus('od-bks-status', 'Backup reminder: ' + s.reason + ' — press Create backup now to export all local data' + (cfg.passphrase ? ' (encrypted)' : '') + '.', true);
    return { due: true, action: 'reminder', nextAt: s.nextAt };
  }
  function renderSched() {
    var cfg = schedCfg(), en = $('od-bks-enabled'), ev = $('od-bks-days'), au = $('od-bks-auto'), pp = $('od-bks-pass');
    if (en) en.checked = cfg.enabled; if (ev) ev.value = String(cfg.everyDays); if (au) au.checked = cfg.auto; if (pp) pp.value = cfg.passphrase;
    var dueEl = $('od-bks-next'); if (dueEl) { var s = backupDue(); dueEl.textContent = !cfg.enabled ? 'Schedule disabled.' : (cfg.lastBackupAt ? 'Last backup: ' + fmt(cfg.lastBackupAt) + (s.due ? ' · DUE now' : ' · next: ' + fmt(new Date(s.nextAt).toISOString())) : 'No backup yet · due now.'); }
  }

  window.odProxyPoolList = pool;
  window.odProxyPoolAdd = addProxy;
  window.odProxyPoolRemove = removeProxy;
  window.odProxyPoolMove = moveProxy;
  window.odProxyPoolToggle = toggleProxy;
  window.odProxyPoolCheck = checkProxyById;
  window.odProxyPoolCheckAll = checkAllProxies;
  window.odProxyPoolBest = bestProxy;
  window.odProxyPoolFetch = proxyPoolFetch;
  window.odKeyTest = testKey;
  window.odKeyTestAll = testAllKeys;
  window.odKeyTests = function () { return Object.keys(KEY_TESTS); };
  window.odReqLogRecord = recordLog;
  window.odReqLogList = logList;
  window.odReqLogClear = clearLog;
  window.odReqLogReplay = reqReplay;
  window.odReqLogMaskUrl = maskUrl;
  window.odBackupNow = runBackup;
  window.odBackupDecrypt = decryptBackup;
  window.odBackupScheduleState = schedCfg;
  window.odBackupScheduleSave = saveSchedCfg;
  window.odBackupDue = backupDue;
  window.odBackupSchedulerCheck = schedulerCheck;
  window.odBackupLast = function () { return window._odBackupLast || null; };

  function wire() {
    var add = $('od-pp-add'); if (add) add.addEventListener('click', function () {
      try { addProxy((($('od-pp-label') || {}).value || ''), (($('od-pp-url') || {}).value || '')); var u = $('od-pp-url'); if (u) u.value = ''; var l = $('od-pp-label'); if (l) l.value = ''; setStatus('od-pp-status', 'Proxy added to the pool.'); } catch (e) { setStatus('od-pp-status', String((e && e.message) || e), true); }
    });
    var urlInp = $('od-pp-url'); if (urlInp) urlInp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); if (add) add.click(); } });
    var chk = $('od-pp-checkall'); if (chk) chk.addEventListener('click', function () { checkAllProxies(); });
    var ppBox = $('od-pp-list'); if (ppBox) ppBox.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('button') : null; if (!b) return;
      if (b.hasAttribute('data-pp-check')) { checkProxyById(b.getAttribute('data-pp-check')); return; }
      if (b.hasAttribute('data-pp-del')) { removeProxy(b.getAttribute('data-pp-del')); return; }
      if (b.hasAttribute('data-pp-move')) { moveProxy(b.getAttribute('data-pp-id'), b.getAttribute('data-pp-move') === 'up' ? -1 : 1); return; }
      if (b.hasAttribute('data-pp-use')) { var p = pool().filter(function (x) { return x.id === b.getAttribute('data-pp-use'); })[0]; var field = $('api-proxy-url'); if (p && field) { field.value = p.url; try { if (typeof window.updateProxyPreview === 'function') window.updateProxyPreview(); } catch (e) {} setStatus('od-pp-status', 'Copied "' + p.label + '" into the CORS proxy field.'); } }
    });
    if (ppBox) ppBox.addEventListener('change', function (ev) { var cb = ev.target && ev.target.closest ? ev.target.closest('[data-pp-enable]') : null; if (cb) toggleProxy(cb.getAttribute('data-pp-enable'), cb.checked); });
    var kt = $('od-keytest-all'); if (kt) kt.addEventListener('click', function () { testAllKeys(); });
    var rl = $('od-reqlog-list'); if (rl) rl.addEventListener('click', function (ev) { var b = ev.target && ev.target.closest ? ev.target.closest('[data-rl-replay]') : null; if (b) reqReplay(b.getAttribute('data-rl-replay')); });
    var rlc = $('od-reqlog-clear'); if (rlc) rlc.addEventListener('click', clearLog);
    var bks = $('od-bks-save'); if (bks) bks.addEventListener('click', function () {
      saveSchedCfg({ enabled: !!((($('od-bks-enabled') || {}).checked)), everyDays: Number((($('od-bks-days') || {}).value) || 7), auto: !!((($('od-bks-auto') || {}).checked)), passphrase: String((($('od-bks-pass') || {}).value) || ''), lastBackupAt: schedCfg().lastBackupAt });
      setStatus('od-bks-status', 'Backup schedule saved.');
    });
    var bkn = $('od-bks-now'); if (bkn) bkn.addEventListener('click', function () { runBackup().catch(function (e) { setStatus('od-bks-status', 'Backup failed: ' + String((e && e.message) || e), true); }); });
    var bkc = $('od-bks-check'); if (bkc) bkc.addEventListener('click', function () { schedulerCheck(); });
    injectKeyTestButtons(); installFetchLog(); renderPool(); renderLog(); renderSched();
    try { setInterval(function () { if (document.hidden) return; try { var s = backupDue(); if (s.due && schedCfg().enabled) schedulerCheck(); } catch (e) {} }, 60000); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
