/* v9.722: Quick Tools extras - universal chained decoder, text diff, timezone/date converter and hash identifier. */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function cut(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function setStatus(id, msg, bad) { var el = $(id); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }

  /* ================= 1. Universal decoder ================= */
  function decodeB64UrlSeg(seg) {
    var s = String(seg || '').replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
    var bin = atob(s), bytes = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  }
  function printableRatio(s) {
    if (!s) return 0; var ok = 0, len = s.length;
    for (var i = 0; i < len; i++) { var c = s.charCodeAt(i); if (c === 0xFFFD) continue; if (c === 9 || c === 10 || c === 13 || (c >= 32 && c !== 127)) ok++; }
    return ok / len;
  }
  function tryBase64(s) {
    var t = String(s || '').trim(); if (t.length < 8 || /\s/.test(t)) return null;
    if (!/^[A-Za-z0-9+/_=-]+$/.test(t)) return null;
    var clean = t.replace(/\s+/g, ''); if (clean.length % 4 === 1) return null;
    var urlSafe = /[-_]/.test(clean), std = clean.replace(/-/g, '+').replace(/_/g, '/'); while (std.length % 4) std += '=';
    try {
      var bin = atob(std); if (!bin.length) return null;
      var bytes = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
      if (text === s || !text.length || printableRatio(text) < 0.85) return null;
      return { text: text, type: urlSafe ? 'Base64URL' : 'Base64' };
    } catch (e) { return null; }
  }
  function tryHex(s) {
    var t = String(s || '').trim().replace(/^0x/i, ''); if (t.length < 8 || t.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(t)) return null;
    try {
      var bytes = new Uint8Array(t.length / 2); for (var i = 0; i < bytes.length; i++) bytes[i] = parseInt(t.substr(i * 2, 2), 16);
      var text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
      if (!text.length || printableRatio(text) < 0.85) return null;
      return { text: text, type: 'Hex' };
    } catch (e) { return null; }
  }
  function decodeHtmlEntities(s) {
    var t = String(s || ''), out = t.replace(/&(amp|lt|gt|quot|apos|nbsp);/gi, function (m, n) { return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }[n.toLowerCase()]; })
      .replace(/&#x([0-9a-f]+);/gi, function (m, h) { try { return String.fromCodePoint(parseInt(h, 16)); } catch (e) { return m; } })
      .replace(/&#(\d+);/g, function (m, d) { try { return String.fromCodePoint(Number(d)); } catch (e) { return m; } });
    return out !== t ? out : null;
  }
  function decodeUrlPct(s) { var t = String(s || ''); if (!/%[0-9a-fA-F]{2}/.test(t)) return null; try { var o = decodeURIComponent(t); return o !== t ? o : null; } catch (e) { return null; } }
  function adaptBias(delta, numPoints, firstTime) {
    delta = firstTime ? Math.floor(delta / 700) : Math.floor(delta / 2); delta += Math.floor(delta / numPoints);
    var k = 0; while (delta > 455) { delta = Math.floor(delta / 35); k += 36; } return k + Math.floor(36 * delta / (delta + 38));
  }
  function punycodeLabelDecode(input) {
    var output = [], n = 128, i = 0, bias = 72, b = input.lastIndexOf('-');
    var basic = b >= 0 ? input.slice(0, b) : ''; for (var j = 0; j < basic.length; j++) output.push(basic.charCodeAt(j));
    var idx = b >= 0 ? b + 1 : 0;
    function digit(c) { if (c >= 48 && c <= 57) return c - 22; if (c >= 65 && c <= 90) return c - 65; if (c >= 97 && c <= 122) return c - 97; return 36; }
    while (idx < input.length) {
      var oldi = i, w = 1;
      for (var k = 36; ; k += 36) {
        if (idx >= input.length) throw new Error('truncated');
        var d = digit(input.charCodeAt(idx++)); if (d >= 36) throw new Error('bad digit');
        i += d * w; var t = k <= bias ? 1 : (k >= bias + 26 ? 26 : k - bias); if (d < t) break; w *= 36 - t;
      }
      var outLen = output.length + 1, oldiMin = oldi; bias = adaptBias(i - oldi, outLen, oldi === 0);
      n += Math.floor(i / outLen); i = i % outLen; output.splice(i, 0, n); i++;
    }
    return String.fromCodePoint.apply(null, output);
  }
  function decodePunycode(s) {
    var t = String(s || '').trim(); if (!/xn--/i.test(t)) return null;
    try {
      var host = t.replace(/^https?:\/\//i, '').split(/[\/?#]/)[0];
      var out = host.split('.').map(function (lbl) { return /^xn--/i.test(lbl) ? punycodeLabelDecode(lbl.slice(4).toLowerCase()) : lbl; }).join('.');
      return out !== host ? out : null;
    } catch (e) { return null; }
  }
  function decodeJwt(s) {
    var t = String(s || '').trim(); if (!/^[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]*$/.test(t)) return null;
    try {
      var parts = t.split('.'), header = JSON.parse(decodeB64UrlSeg(parts[0])), payload = JSON.parse(decodeB64UrlSeg(parts[1]));
      return { header: header, payload: payload, signature: parts[2] || '', signaturePresent: !!parts[2] };
    } catch (e) { return null; }
  }
  function decodeChain(input) {
    var original = String(input == null ? '' : input), cur = original.trim(), layers = [], jwt = null, finalText = cur;
    if (!cur) return { input: original, layers: [], final: '', changed: false, jwt: null };
    var jw = decodeJwt(cur);
    if (jw) {
      jwt = jw; finalText = JSON.stringify({ header: jw.header, payload: jw.payload }, null, 2);
      layers.push({ type: 'JWT (decoded header + payload, signature not verified)', preview: cut(finalText, 160) });
      return { input: original, layers: layers, final: finalText, changed: true, jwt: jwt };
    }
    for (var step = 0; step < 6; step++) {
      var next = null, type = '';
      var pc = decodePunycode(cur); if (pc) { next = pc; type = 'Punycode → Unicode'; }
      if (!next) { var u = decodeUrlPct(cur); if (u) { next = u; type = 'URL percent-decoding'; } }
      if (!next) { var h = decodeHtmlEntities(cur); if (h) { next = h; type = 'HTML entities'; } }
      if (!next) { var x = tryHex(cur); if (x) { next = x.text; type = 'Hex'; } }
      if (!next) { var b = tryBase64(cur); if (b) { next = b.text; type = b.type; } }
      if (!next) break;
      layers.push({ type: type, preview: cut(next, 160) });
      cur = next.trim(); finalText = cur;
    }
    return { input: original, layers: layers, final: finalText, changed: !!layers.length, jwt: null };
  }
  function runUniversal(arg) {
    var inp = $('od-universal-input'), text = arg != null ? String(arg) : (inp ? inp.value : '');
    if (!text.trim()) { setStatus('od-universal-status', 'Enter a value to decode first.', true); return null; }
    var res = decodeChain(text); window._odUniversalLast = res;
    var box = $('od-universal-out'); if (box) {
      if (!res.layers.length) box.innerHTML = '<div class="od-small-muted">No Base64, Hex, URL, HTML entity, Punycode or JWT layer detected.</div>';
      else box.innerHTML = '<div class="od-universal-layers">' + res.layers.map(function (l, i) { return '<div class="od-universal-layer" data-layer-type="' + esc(l.type) + '"><span>' + (i + 1) + '</span><strong>' + esc(l.type) + '</strong><code>' + esc(l.preview) + '</code></div>'; }).join('') + '</div>' + (res.jwt ? '<div class="od-universal-jwt"><span>alg</span><code>' + esc(String(res.jwt.header.alg || '')) + '</code><span>payload</span><pre>' + esc(JSON.stringify(res.jwt.payload, null, 2)) + '</pre>' + (res.jwt.signaturePresent ? '<small>Signature present (not verified locally)</small>' : '') + '</div>' : '') + '<div class="od-universal-final"><div class="od-universal-final-head"><strong>Final output</strong><button type="button" class="btn btn-secondary btn-sm" id="od-universal-copy">Copy</button></div><pre>' + esc(res.final) + '</pre></div>';
      var cp = $('od-universal-copy'); if (cp) cp.addEventListener('click', function () { try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(res.final); } catch (e) {} try { if (window.odToast) window.odToast('Decoded output copied', 'success'); } catch (e2) {} });
    }
    setStatus('od-universal-status', res.layers.length ? ('Decoded ' + res.layers.length + ' layer' + (res.layers.length === 1 ? '' : 's') + ': ' + res.layers.map(function (l) { return l.type; }).join(' → ') + '.') : 'No known encoding layer detected.', !res.layers.length);
    return res;
  }

  /* ================= 2. Text diff ================= */
  function lineDiff(a, b) {
    var la = String(a == null ? '' : a).replace(/\r\n/g, '\n').split('\n'), lb = String(b == null ? '' : b).replace(/\r\n/g, '\n').split('\n');
    if (la.length && la[la.length - 1] === '' && String(a).endsWith('\n')) la.pop(); if (lb.length && lb[lb.length - 1] === '' && String(b).endsWith('\n')) lb.pop();
    var n = la.length, m = lb.length, ops = [];
    if (n * m > 250000) { var setB = {}; lb.forEach(function (x) { setB[x] = (setB[x] || 0) + 1; }); la.forEach(function (x) { if (setB[x] > 0) { setB[x]--; ops.push({ type: 'same', text: x }); } else ops.push({ type: 'del', text: x }); }); var setA = {}; la.forEach(function (x) { setA[x] = (setA[x] || 0) + 1; }); lb.forEach(function (x) { if (setA[x] > 0) setA[x]--; else ops.push({ type: 'add', text: x }); }); }
    else {
      var dp = []; for (var i = 0; i <= n; i++) dp.push(new Uint32Array(m + 1));
      for (var ii = n - 1; ii >= 0; ii--) for (var jj = m - 1; jj >= 0; jj--) dp[ii][jj] = la[ii] === lb[jj] ? (dp[ii + 1][jj + 1] + 1) : Math.max(dp[ii + 1][jj], dp[ii][jj + 1]);
      var x = 0, y = 0;
      while (x < n && y < m) { if (la[x] === lb[y]) { ops.push({ type: 'same', text: la[x] }); x++; y++; } else if (dp[x + 1][y] >= dp[x][y + 1]) { ops.push({ type: 'del', text: la[x] }); x++; } else { ops.push({ type: 'add', text: lb[y] }); y++; } }
      while (x < n) { ops.push({ type: 'del', text: la[x++] }); } while (y < m) { ops.push({ type: 'add', text: lb[y++] }); }
    }
    var added = ops.filter(function (o) { return o.type === 'add'; }).length, removed = ops.filter(function (o) { return o.type === 'del'; }).length, same = ops.filter(function (o) { return o.type === 'same'; }).length;
    var unified = ops.map(function (o) { return (o.type === 'add' ? '+ ' : o.type === 'del' ? '- ' : '  ') + o.text; }).join('\n');
    var total = added + removed + same, similarity = (same / Math.max(1, Math.max(n, m))) * 100;
    return { linesA: n, linesB: m, ops: ops, added: added, removed: removed, same: same, unchangedPct: Math.round(similarity * 10) / 10, changed: added + removed > 0, unified: unified };
  }
  function runTextDiff(args) {
    args = args || {};
    var a = args.a != null ? String(args.a) : (($('od-textdiff-a') || {}).value || ''), b = args.b != null ? String(args.b) : (($('od-textdiff-b') || {}).value || '');
    var res = lineDiff(a, b); window._odTextDiffLast = res;
    var box = $('od-textdiff-out'); if (box) {
      box.innerHTML = '<div class="od-td-stats"><span><b>+' + res.added + '</b> added</span><span><b>-' + res.removed + '</b> removed</span><span><b>' + res.same + '</b> unchanged</span><span><b>' + res.unchangedPct + '%</b> line match</span></div><pre class="od-td-unified">' + (res.ops.length ? res.ops.map(function (o) { return '<div class="od-td-line od-td-' + o.type + '">' + esc((o.type === 'add' ? '+ ' : o.type === 'del' ? '- ' : '  ') + o.text) + '</div>'; }).join('') : '<div class="od-small-muted">Both texts are empty.</div>') + '</pre>';
    }
    setStatus('od-textdiff-status', res.changed ? ('Diff: +' + res.added + ' added · -' + res.removed + ' removed · ' + res.same + ' unchanged · ' + res.unchangedPct + '% line match.') : ('Texts are identical (' + res.same + ' lines).'));
    return res;
  }

  /* ================= 3. Timezone / date ================= */
  var ZONES = ['UTC', 'Europe/Copenhagen', 'Europe/London', 'Europe/Berlin', 'Europe/Paris', 'Europe/Athens', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Sao_Paulo', 'Asia/Dubai', 'Asia/Kolkata', 'Asia/Bangkok', 'Asia/Shanghai', 'Asia/Tokyo', 'Asia/Seoul', 'Australia/Sydney', 'Pacific/Auckland'];
  function tzOffsetMs(date, tz) {
    try {
      var dtf = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour12: false, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
      var parts = dtf.formatToParts(date), o = {}; parts.forEach(function (p) { if (p.type !== 'literal') o[p.type] = p.value; });
      var asUtc = Date.UTC(Number(o.year), Number(o.month) - 1, Number(o.day), Number(o.hour) % 24, Number(o.minute), Number(o.second));
      return asUtc - Math.floor(date.getTime() / 1000) * 1000;
    } catch (e) { return 0; }
  }
  function parseLocalParts(s) { var m = String(s || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/); if (!m) return null; return { y: +m[1], mo: +m[2], d: +m[3], h: +m[4], mi: +m[5], s: +(m[6] || 0) }; }
  function zonedToUtc(localStr, tz) {
    var p = parseLocalParts(localStr); if (!p) return NaN;
    var guess = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s);
    var off = tzOffsetMs(new Date(guess), tz); var utc = guess - off;
    var off2 = tzOffsetMs(new Date(utc), tz); if (off2 !== off) utc = guess - off2;
    return utc;
  }
  function formatInZone(ms, tz) {
    try {
      var dtf = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour12: false, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'short' });
      var parts = dtf.formatToParts(new Date(ms)), o = {}; parts.forEach(function (p) { o[p.type] = p.value; });
      return o.year + '-' + o.month + '-' + o.day + ' ' + o.hour + ':' + o.minute + ':' + o.second + ' ' + (o.timeZoneName || tz) + ' (' + tz + ')';
    } catch (e) { return new Date(ms).toISOString(); }
  }
  function relativeText(ms, nowMs) {
    var now = nowMs != null ? nowMs : Date.now(), diff = ms - now, abs = Math.abs(diff), fut = diff >= 0;
    var units = [[31536000000, 'year'], [2592000000, 'month'], [604800000, 'week'], [86400000, 'day'], [3600000, 'hour'], [60000, 'minute'], [1000, 'second']];
    for (var i = 0; i < units.length; i++) { if (abs >= units[i][0]) { var n = Math.round(abs / units[i][0]); return fut ? ('in ' + n + ' ' + units[i][1] + (n === 1 ? '' : 's')) : (n + ' ' + units[i][1] + (n === 1 ? '' : 's') + ' ago'); } }
    return 'just now';
  }
  function tzConvert(localStr, fromTz, toTz, nowMs) {
    fromTz = String(fromTz || 'UTC'); toTz = String(toTz || 'UTC');
    var utc = zonedToUtc(localStr, fromTz); if (!isFinite(utc)) throw new Error('Invalid local date/time (expected YYYY-MM-DDTHH:mm)');
    return { epoch: utc, iso: new Date(utc).toISOString(), fromTz: fromTz, toTz: toTz, sourceFormatted: formatInZone(utc, fromTz), targetFormatted: formatInZone(utc, toTz), relative: relativeText(utc, nowMs), offsetFromHours: tzOffsetMs(new Date(utc), fromTz) / 3600000, offsetToHours: tzOffsetMs(new Date(utc), toTz) / 3600000 };
  }
  function runTz(args) {
    args = args || {}; var local = args.local != null ? args.local : (($('od-tz-local') || {}).value || ''), from = args.from || (($('od-tz-from') || {}).value || 'UTC'), to = args.to || (($('od-tz-to') || {}).value || 'Europe/Copenhagen');
    var box = $('od-tz-out');
    try {
      var res = tzConvert(local, from, to, args.nowMs); window._odTzLast = res;
      if (box) box.innerHTML = '<div class="od-tz-grid"><div class="od-tz-k">Source</div><div class="od-tz-v">' + esc(res.sourceFormatted) + ' · UTC' + (res.offsetFromHours >= 0 ? '+' : '') + res.offsetFromHours + '</div><div class="od-tz-k">Target</div><div class="od-tz-v">' + esc(res.targetFormatted) + ' · UTC' + (res.offsetToHours >= 0 ? '+' : '') + res.offsetToHours + '</div><div class="od-tz-k">UTC / ISO</div><div class="od-tz-v">' + esc(res.iso) + ' · epoch ' + res.epoch + '</div><div class="od-tz-k">Relative</div><div class="od-tz-v">' + esc(res.relative) + '</div></div>';
      setStatus('od-tz-status', res.sourceFormatted + ' → ' + res.targetFormatted + ' · ' + res.relative);
      return res;
    } catch (e) { if (box) box.innerHTML = '<div class="od-small-muted">' + esc(String((e && e.message) || e)) + '</div>'; setStatus('od-tz-status', 'Enter a date/time first.', true); return null; }
  }
  function fillTzSelects() {
    ['od-tz-from', 'od-tz-to'].forEach(function (id, idx) {
      var sel = $(id); if (!sel || sel.options.length) return;
      sel.innerHTML = ZONES.map(function (z) { return '<option value="' + esc(z) + '">' + esc(z) + '</option>'; }).join('');
      sel.value = idx === 0 ? 'UTC' : 'Europe/Copenhagen';
    });
  }

  /* ================= 4. Hash identifier ================= */
  function hashIdentify(value) {
    var s = String(value == null ? '' : value).trim(); if (!s) return { value: '', length: 0, candidates: [] };
    var candidates = [];
    function add(name, confidence, notes) { candidates.push({ name: name, confidence: confidence || 'medium', notes: notes || '' }); }
    if (/^\$2[aby]?\$\d{2}\$/.test(s)) add('bcrypt', 'high', '60-char modular crypt format');
    else if (/^\$argon2(id|i|d)\$/.test(s)) add('Argon2 (' + s.match(/^\$argon2(id|i|d)/)[1] + ')', 'high', 'PHC string format');
    else if (/^\$6\$/.test(s)) add('SHA-512 crypt (sha512crypt)', 'high', 'Unix /etc/shadow');
    else if (/^\$5\$/.test(s)) add('SHA-256 crypt (sha256crypt)', 'high', 'Unix /etc/shadow');
    else if (/^\$1\$/.test(s)) add('MD5 crypt (md5crypt)', 'high', 'Legacy Unix /etc/shadow');
    else if (/^\$y\$/.test(s)) add('yescrypt', 'high', 'Unix /etc/shadow');
    else if (/^\{SSHA\}/i.test(s)) add('LDAP SSHA', 'high', 'Base64 salt + SHA-1');
    else if (/^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\./.test(s)) add('JWT (not a hash)', 'high', 'Use the universal decoder to inspect header/payload');
    else if (/^[a-f0-9]+$/i.test(s)) {
      var n = s.length;
      var map = {
        8: [['CRC-32', 'medium', '32-bit checksum (hex)'], ['Adler-32', 'low', '']],
        16: [['CRC-64', 'medium', '64-bit checksum'], ['MySQL323 / DES fragment', 'low', '']],
        32: [['MD5', 'high', '128-bit; also NTLM, MD4, LM hash'], ['NTLM', 'medium', 'Windows password hash (same length as MD5)'], ['MD4', 'medium', '']],
        40: [['SHA-1', 'high', '160-bit'], ['MySQL5', 'medium', 'MySQL PASSWORD() SHA-1 variant'], ['RIPEMD-160', 'low', '']],
        56: [['SHA-224', 'high', '224-bit'], ['SHA3-224', 'medium', '']],
        64: [['SHA-256', 'high', '256-bit'], ['BLAKE2s-256', 'medium', ''], ['SHA3-256 / Keccak-256', 'medium', ''], ['NTLMv2 hash fragment', 'low', '']],
        80: [['RIPEMD-320', 'medium', '']],
        96: [['SHA-384', 'high', '384-bit'], ['SHA3-384', 'medium', '']],
        128: [['SHA-512', 'high', '512-bit'], ['BLAKE2b-512', 'medium', ''], ['SHA3-512 / Whirlpool', 'low', '']]
      };
      (map[n] || []).forEach(function (x) { add(x[0], x[1], x[2]); });
      if (!map[n]) add('Unknown hex digest (' + n + ' hex chars / ' + (n * 4) + ' bits)', 'low', 'Length does not match a common hash');
      else add('Other ' + (n * 4) + '-bit hex digest', 'low', 'Any ' + n + '-char hex output could be a truncated or custom hash');
    } else if (/^[A-Za-z0-9+/]+={0,2}$/.test(s) && s.length % 4 === 0) {
      if (s.length === 27 || s.length === 31) add('Base64-encoded MD5/SHA-1 fragment', 'low', 'Decode first; charset alone is ambiguous');
      else add('Base64-like string', 'low', 'Not a hex hash; decode it first');
    } else if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)) add('UUID (not a hash)', 'high', 'Identifier, not a cryptographic digest');
    else add('Not a recognised hash format', 'low', 'Expected hex, modular crypt ($...) or JWT format');
    return { value: s, length: s.length, candidates: candidates };
  }
  function runHashId(arg) {
    var inp = $('od-hashid-input'), val = arg != null ? String(arg) : (inp ? inp.value : '');
    var res = hashIdentify(val); window._odHashIdLast = res;
    var box = $('od-hashid-out'); if (box) box.innerHTML = !res.value ? '<div class="od-small-muted">Paste a hash to identify likely algorithms from length, charset and prefix.</div>' : '<div class="od-small-muted" style="margin-bottom:4px;">' + res.length + ' chars</div>' + res.candidates.map(function (c) { return '<div class="od-hashid-row od-hashid-' + esc(c.confidence) + '"><strong>' + esc(c.name) + '</strong><span class="od-hashid-conf">' + esc(c.confidence) + '</span>' + (c.notes ? '<small>' + esc(c.notes) + '</small>' : '') + '</div>'; }).join('');
    setStatus('od-hashid-status', res.value ? ('Likely: ' + res.candidates.filter(function (c) { return c.confidence === 'high'; }).map(function (c) { return c.name; }).join(', ') + (res.candidates.some(function (c) { return c.confidence === 'high'; }) ? '' : res.candidates[0].name) + '.') : 'Enter a hash first.', !res.value);
    return res;
  }

  window.odQuickDecode = decodeChain;
  window.odQuickDecodeRun = runUniversal;
  window.odQuickDiff = lineDiff;
  window.odQuickDiffRun = runTextDiff;
  window.odTzConvert = tzConvert;
  window.odTzRun = runTz;
  window.odTzZones = ZONES.slice();
  window.odTzRelative = relativeText;
  window.odHashIdentify = hashIdentify;
  window.odHashIdRun = runHashId;

  function wire() {
    var ub = $('od-universal-run'); if (ub) ub.addEventListener('click', function () { runUniversal(); });
    var db = $('od-textdiff-run'); if (db) db.addEventListener('click', function () { runTextDiff(); });
    var tb = $('od-tz-run'); if (tb) tb.addEventListener('click', function () { runTz(); });
    var hb = $('od-hashid-run'); if (hb) hb.addEventListener('click', function () { runHashId(); });
    var hi = $('od-hashid-input'); if (hi) hi.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); runHashId(); } });
    fillTzSelects();
    var now = $('od-tz-now'); if (now) now.addEventListener('click', function () { var lt = $('od-tz-local'); if (lt) { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; lt.value = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()); runTz(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
