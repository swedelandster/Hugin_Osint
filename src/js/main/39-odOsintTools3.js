/* ===== v9.625: third wave of key-free OSINT tools =====
   Email/domain posture, subdomain takeover review, historical weather,
   HTTP headers and redirects, OOXML inspection, file type/entropy,
   video metadata, QR/barcode, OpenPGP, Bitcoin, archive OCR search,
   LSB analysis, sanctions screening and evidence bundles.
   Network lookups use key-free CORS endpoints; file tools stay local. */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }
  function out(id, text) { var e = $(id); if (e) e.textContent = text == null ? '' : String(text); }
  function fail(id, e) { out(id, 'Failed: ' + ((e && e.message) || e || 'unknown error')); }
  function toast(m, k) { if (typeof window.odToast === 'function') window.odToast(m, k || 'success'); }
  function val(id) { var e = $(id); return e ? String(e.value || '').trim() : ''; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function cleanDomain(v) {
    return String(v || '').trim().toLowerCase()
      .replace(/^[a-z]+:\/\//, '').replace(/^www\./, '')
      .split('/')[0].split('?')[0].split('#')[0].replace(/\.$/, '');
  }
  function hex(buf) {
    return [].map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  function sha256(buf) {
    if (!window.crypto || !crypto.subtle) return Promise.resolve('');
    return crypto.subtle.digest('SHA-256', buf).then(hex);
  }
  function sha1(buf) {
    if (!window.crypto || !crypto.subtle) return Promise.resolve('');
    return crypto.subtle.digest('SHA-1', buf).then(hex);
  }
  function bytes(n) {
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1048576).toFixed(1) + ' MB';
  }
  async function fetchJson(url, opt) {
    var f = (typeof window.odFetch === 'function') ? window.odFetch : fetch;
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;
    var o = Object.assign({ cache: 'no-store' }, opt || {});
    if (ctrl && !o.signal) o.signal = ctrl.signal;
    try {
      var r = await f(url, o);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } finally { if (timer) clearTimeout(timer); }
  }
  async function fetchText(url, opt) {
    var f = (typeof window.odFetch === 'function') ? window.odFetch : fetch;
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;
    var o = Object.assign({ cache: 'no-store' }, opt || {});
    if (ctrl && !o.signal) o.signal = ctrl.signal;
    try {
      var r = await f(url, o);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.text();
    } finally { if (timer) clearTimeout(timer); }
  }
  function proxyPrefix() {
    try { return ((document.getElementById('api-proxy-url') || {}).value || '').trim(); } catch (e) { return ''; }
  }
  function viaProxy(url) { var p = proxyPrefix(); return p ? p + encodeURIComponent(url) : url; }
  async function readFile(file, max) {
    if (!file) throw new Error('Choose a file first');
    if (max && file.size > max) throw new Error('File is too large (limit ' + bytes(max) + ')');
    return new Uint8Array(await file.arrayBuffer());
  }
  function download(name, blob) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { try { URL.revokeObjectURL(a.href); } catch (e) { } }, 3000);
  }

  /* ---------------- DNS-over-HTTPS helpers ---------------- */
  var DOH = [
    'https://dns.google/resolve?',
    'https://cloudflare-dns.com/dns-query?'
  ];
  async function doh(name, type) {
    var q = 'name=' + encodeURIComponent(name) + '&type=' + encodeURIComponent(type) + '&do=1';
    var last = null;
    for (var i = 0; i < DOH.length; i++) {
      try {
        return await fetchJson(DOH[i] + q, { headers: { Accept: 'application/dns-json' } });
      } catch (e) { last = e; }
    }
    throw last || new Error('DNS lookup failed');
  }
  function answers(j, type) {
    return ((j && j.Answer) || []).filter(function (a) { return !type || a.type === type; });
  }
  function txt(j) {
    return answers(j, 16).map(function (a) {
      return String(a.data || '').replace(/^"/, '').replace(/"$/, '').replace(/"\s+"/g, '');
    });
  }
  function adFlag(j) { return !!(j && (j.AD === true || j.ad === true)); }

  /* ---------------- 1. Email and domain posture ---------------- */
  function parseSpf(records) {
    var lines = [], flags = [];
    if (!records.length) { flags.push('No SPF record'); return { lines: ['SPF: missing'], flags: flags, strict: false }; }
    if (records.length > 1) flags.push('More than one SPF record');
    var rec = records[0];
    var terms = rec.split(/\s+/).slice(1);
    var all = terms.filter(function (t) { return /all$/i.test(t); }).pop() || '';
    var lookups = terms.filter(function (t) { return /^(include:|a(:|$)|mx(:|$)|ptr(:|$)|exists:|redirect=)/i.test(t); }).length;
    var strict = /^-all$/i.test(all);
    if (!all) flags.push('SPF has no all mechanism');
    else if (!strict) flags.push('SPF all is not -all (' + all + ')');
    if (lookups > 10) flags.push('SPF needs ' + lookups + ' DNS lookups (limit 10)');
    lines.push('SPF: ' + rec);
    lines.push('  Mechanisms: ' + (terms.join(' ') || '(none)'));
    lines.push('  Lookups: ' + lookups + '/10 · all: ' + (all || 'none'));
    return { lines: lines, flags: flags, strict: strict, record: rec };
  }
  function tagMap(rec) {
    var map = {};
    String(rec || '').split(';').forEach(function (p) {
      var i = p.indexOf('=');
      if (i > 0) map[p.slice(0, i).trim().toLowerCase()] = p.slice(i + 1).trim();
    });
    return map;
  }
  async function postureRun() {
    var domain = cleanDomain(val('od-posture-input'));
    if (!domain || domain.indexOf('.') < 0) { out('od-posture-out', 'Enter a domain such as example.com'); return; }
    var selectors = (val('od-posture-selectors') || 'default,google,selector1,selector2').split(/[,\s]+/).filter(Boolean);
    out('od-posture-out', 'Querying DNS for ' + domain + ' …');
    try {
      var settled = await Promise.allSettled([
        doh(domain, 'TXT'), doh('_dmarc.' + domain, 'TXT'), doh('default._bimi.' + domain, 'TXT'),
        doh('_mta-sts.' + domain, 'TXT'), doh(domain, 'A')
      ]);
      var pick = function (i) { return settled[i].status === 'fulfilled' ? settled[i].value : null; };
      var root = pick(0), dmarcJ = pick(1), bimiJ = pick(2), mtaJ = pick(3), aJ = pick(4);
      var dnssec = [root, dmarcJ, bimiJ, mtaJ, aJ].some(adFlag);
      var spf = parseSpf(txt(root));
      var lines = ['Domain: ' + domain, ''];
      lines = lines.concat(spf.lines);
      lines.push('');
      var flags = spf.flags.slice();
      var dmarc = txt(dmarcJ).filter(function (r) { return /^v=DMARC1/i.test(r); })[0] || '';
      if (!dmarc) { lines.push('DMARC: missing'); flags.push('No DMARC record'); }
      else {
        var m = tagMap(dmarc);
        lines.push('DMARC: ' + dmarc);
        lines.push('  policy: ' + (m.p || 'none') + ' · subdomain: ' + (m.sp || '—') + ' · pct: ' + (m.pct || '100') + ' · alignment: adkim=' + (m.adkim || 'r') + ', aspf=' + (m.aspf || 'r'));
        if (m.rua) lines.push('  reports: ' + m.rua);
        if ((m.p || '').toLowerCase() !== 'reject') flags.push('DMARC policy is ' + (m.p || 'none') + ' (not reject)');
      }
      lines.push('');
      var dkimFound = [];
      for (var i = 0; i < selectors.length && i < 8; i++) {
        try {
          var d = await doh(selectors[i] + '._domainkey.' + domain, 'TXT');
          var rec = txt(d).filter(function (r) { return /v=DKIM1|k=|p=/.test(r); })[0];
          if (rec) {
            var key = (rec.match(/p=([^;\s]+)/) || [])[1] || '';
            dkimFound.push(selectors[i]);
            lines.push('DKIM selector "' + selectors[i] + '": present · key ' + ((rec.match(/k=([a-z0-9]+)/i) || [])[1] || 'rsa') + ' · ' + key.length + ' base64 chars');
          }
        } catch (e) { }
      }
      if (!dkimFound.length) { lines.push('DKIM: none found for the checked selectors'); flags.push('No DKIM key found for tested selectors'); }
      lines.push('');
      var bimi = txt(bimiJ).filter(function (r) { return /^v=BIMI1/i.test(r); })[0] || '';
      if (bimi) { var b = tagMap(bimi); lines.push('BIMI: present · logo ' + (b.l || '—') + ' · authority ' + (b.a || '—')); }
      else lines.push('BIMI: not configured');
      var mta = txt(mtaJ).filter(function (r) { return /^v=STSv1/i.test(r); })[0] || '';
      if (mta) { lines.push('MTA-STS: ' + mta); }
      else lines.push('MTA-STS: not configured');
      if (!mta) flags.push('No MTA-STS policy');
      lines.push('');
      lines.push('DNSSEC validation (AD flag): ' + (dnssec ? 'yes' : 'no or unsigned'));
      if (!dnssec) flags.push('DNSSEC not validated');
      var score = 0;
      if (spf.strict) score += 2; else if (spf.record) score += 1;
      var mp = (dmarc && (tagMap(dmarc).p || '').toLowerCase()) || '';
      if (mp === 'reject') score += 3; else if (mp === 'quarantine') score += 2;
      if (dkimFound.length) score += 1;
      if (dnssec) score += 1;
      if (mta) score += 1;
      if (bimi) score += 1;
      var grade = score >= 8 ? 'A' : score >= 6 ? 'B' : score >= 4 ? 'C' : score >= 2 ? 'D' : 'E';
      lines.push('Posture score: ' + score + '/9 · grade ' + grade);
      if (flags.length) { lines.push(''); lines.push('Findings:'); flags.forEach(function (f) { lines.push('  - ' + f); }); }
      out('od-posture-out', lines.join('\n'));
    } catch (e) { fail('od-posture-out', e); }
  }

  /* ---------------- 2. Subdomain takeover review ---------------- */
  var TAKEOVER = [
    [/\.github\.io$/i, 'GitHub Pages'],
    [/\.herokuapp\.com$/i, 'Heroku'],
    [/\.azurewebsites\.net$/i, 'Azure App Service'],
    [/\.cloudapp\.azure\.com$/i, 'Azure Cloud App'],
    [/\.trafficmanager\.net$/i, 'Azure Traffic Manager'],
    [/\.cloudfront\.net$/i, 'CloudFront'],
    [/\.s3\.amazonaws\.com$/i, 'Amazon S3'],
    [/\.elasticbeanstalk\.com$/i, 'Elastic Beanstalk'],
    [/\.netlify\.app$/i, 'Netlify'],
    [/\.vercel\.app$/i, 'Vercel'],
    [/\.pages\.dev$/i, 'Cloudflare Pages'],
    [/\.web\.app$/i, 'Firebase Hosting'],
    [/\.firebaseapp\.com$/i, 'Firebase'],
    [/\.pantheonsite\.io$/i, 'Pantheon'],
    [/\.wpengine\.com$/i, 'WP Engine'],
    [/\.kinsta\.cloud$/i, 'Kinsta'],
    [/\.fly\.dev$/i, 'Fly.io'],
    [/\.onrender\.com$/i, 'Render'],
    [/\.myshopify\.com$/i, 'Shopify'],
    [/\.zendesk\.com$/i, 'Zendesk'],
    [/\.statuspage\.io$/i, 'Statuspage'],
    [/\.readme\.io$/i, 'ReadMe'],
    [/\.unbounce\.com$/i, 'Unbounce'],
    [/\.surveymonkey\.com$/i, 'SurveyMonkey'],
    [/\.freshdesk\.com$/i, 'Freshdesk'],
    [/\.helpjuice\.com$/i, 'Helpjuice'],
    [/\.ghost\.io$/i, 'Ghost'],
    [/\.gitbook\.io$/i, 'GitBook'],
    [/\.teamwork\.com$/i, 'Teamwork'],
    [/\.wordpress\.com$/i, 'WordPress.com'],
    [/\.blogspot\.com$/i, 'Blogspot'],
    [/\.tumblr\.com$/i, 'Tumblr']
  ];
  function takeoverService(target) {
    for (var i = 0; i < TAKEOVER.length; i++) if (TAKEOVER[i][0].test(target)) return TAKEOVER[i][1];
    return '';
  }
  async function mapLimit(items, limit, fn) {
    var res = new Array(items.length), idx = 0;
    async function worker() {
      while (idx < items.length) {
        var i = idx++;
        try { res[i] = await fn(items[i], i); } catch (e) { res[i] = { error: (e && e.message) || String(e) }; }
      }
    }
    var workers = [];
    for (var w = 0; w < Math.min(limit, items.length); w++) workers.push(worker());
    await Promise.all(workers);
    return res;
  }
  async function crtNames(domain) {
    var url = 'https://crt.sh/?q=' + encodeURIComponent('%25.' + domain) + '&output=json';
    var r = await fetch(viaProxy(url), { cache: 'no-store' });
    if (!r.ok) throw new Error('CT HTTP ' + r.status);
    var arr = await r.json();
    var set = {};
    (arr || []).forEach(function (row) {
      String(row.name_value || '').split('\n').forEach(function (n) {
        n = n.trim().toLowerCase().replace(/^\*\./, '');
        if (n && n.indexOf(domain) >= 0 && n.slice(-domain.length) === domain) set[n] = 1;
      });
    });
    return Object.keys(set);
  }
  async function takeoverRun() {
    var raw = val('od-takeover-input');
    var domain = cleanDomain(val('od-takeover-domain'));
    var hosts = raw.split(/\r?\n|,|\s+/).map(cleanDomain).filter(Boolean);
    out('od-takeover-out', 'Resolving …');
    try {
      var notes = [];
      if (!hosts.length && domain) {
        try { hosts = await crtNames(domain); notes.push('Enumerated ' + hosts.length + ' hosts from Certificate Transparency.'); }
        catch (e) { notes.push('CT enumeration unavailable (' + ((e && e.message) || e) + '). Paste hosts manually.'); }
      }
      if (!hosts.length) { out('od-takeover-out', notes.concat('Enter a root domain or paste one host per line.').join('\n')); return; }
      hosts = hosts.filter(function (h, i) { return h && hosts.indexOf(h) === i; }).slice(0, 60);
      var rows = await mapLimit(hosts, 6, async function (h) {
        var cj = await doh(h, 'CNAME');
        var cn = answers(cj, 5)[0];
        var target = cn ? String(cn.data || '').replace(/\.$/, '').toLowerCase() : '';
        var line = { host: h, target: target, status: cj.Status };
        if (!target) { line.risk = ''; return line; }
        var svc = takeoverService(target);
        if (svc) {
          line.service = svc; line.risk = 'review';
          try {
            var tj = await doh(target, 'A');
            var hasA = answers(tj, 1).length > 0;
            if (tj.Status === 3 || !hasA) { line.risk = 'high'; line.note = 'target has no A record'; }
          } catch (e) { }
        }
        return line;
      });
      var lines = notes.slice();
      if (lines.length) lines.push('');
      rows.forEach(function (r) {
        if (r.error) { lines.push(r.host + ' — error: ' + r.error); return; }
        if (!r.target) { lines.push(r.host + ' — no CNAME'); return; }
        lines.push(r.host + ' → ' + r.target + (r.service ? '  [' + r.service + ']' : ''));
        if (r.risk === 'high') lines.push('    HIGH: dangling CNAME to ' + r.service + (r.note ? ' (' + r.note + ')' : ''));
        else if (r.risk === 'review') lines.push('    REVIEW: CNAME points at ' + r.service + ' — confirm the claim is still owned.');
      });
      var flagged = rows.filter(function (r) { return r && r.risk; }).length;
      lines.push('');
      lines.push('Checked ' + rows.length + ' hosts · ' + flagged + ' need review. DNS evidence only; confirm takeover in a browser.');
      out('od-takeover-out', lines.join('\n'));
    } catch (e) { fail('od-takeover-out', e); }
  }

  /* ---------------- 3. Historical weather and daylight ---------------- */
  var WMO = { 0: 'Clear', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Rime fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Dense drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 66: 'Freezing rain', 67: 'Freezing rain', 71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains', 80: 'Rain showers', 81: 'Rain showers', 82: 'Violent showers', 85: 'Snow showers', 86: 'Snow showers', 95: 'Thunderstorm', 96: 'Thunderstorm with hail', 99: 'Thunderstorm with hail' };
  async function weatherRun() {
    var lat = Number(val('od-weather-lat')), lon = Number(val('od-weather-lon'));
    var date = val('od-weather-date'); var time = val('od-weather-time') || '12:00';
    if (!isFinite(lat) || !isFinite(lon) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) { out('od-weather-out', 'Enter latitude, longitude and a date (YYYY-MM-DD).'); return; }
    out('od-weather-out', 'Fetching historical weather …');
    var url = 'https://archive-api.open-meteo.com/v1/archive?latitude=' + lat + '&longitude=' + lon +
      '&start_date=' + date + '&end_date=' + date +
      '&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,rain_sum,snowfall_sum,wind_speed_10m_max,weather_code,sunrise,sunset' +
      '&hourly=temperature_2m,precipitation,cloud_cover,wind_speed_10m,weather_code&timezone=auto';
    try {
      var j = await fetchJson(url);
      var d = (j.daily || {}), h = (j.hourly || {});
      var idx = 0, dDate = (d.time || [])[0] || date;
      var lines = ['Location: ' + lat + ', ' + lon + ' · ' + dDate, ''];
      if (d.temperature_2m_max) lines.push('Temperature: ' + d.temperature_2m_min[0] + ' to ' + d.temperature_2m_max[0] + ' °C');
      if (d.precipitation_sum) lines.push('Precipitation: ' + d.precipitation_sum[0] + ' mm · rain ' + (d.rain_sum || [0])[0] + ' mm · snow ' + (d.snowfall_sum || [0])[0] + ' cm');
      if (d.wind_speed_10m_max) lines.push('Max wind: ' + d.wind_speed_10m_max[0] + ' km/h');
      if (d.weather_code) lines.push('Conditions: ' + (WMO[d.weather_code[0]] || ('code ' + d.weather_code[0])));
      if (d.sunrise && d.sunset) {
        var sr = new Date(d.sunrise[0]), ss = new Date(d.sunset[0]);
        lines.push('Sunrise: ' + d.sunrise[0].replace('T', ' ') + ' · Sunset: ' + d.sunset[0].replace('T', ' ') + ' · daylight ' + ((ss - sr) / 3600000).toFixed(1) + ' h');
      }
      if (h.time && h.time.length) {
        var want = date + 'T' + (time.length === 5 ? time : '12:00');
        var hi = h.time.indexOf(want);
        if (hi < 0) { hi = Math.max(0, Math.round((Number((time || '12:00').split(':')[0]) - Number((h.time[0] || 'T00:00').split('T')[1].slice(0, 2))) )); }
        if (hi >= 0 && hi < h.time.length) {
          lines.push('');
          lines.push('Around ' + h.time[hi].replace('T', ' ') + ':');
          lines.push('  ' + h.temperature_2m[hi] + ' °C · ' + h.precipitation[hi] + ' mm · cloud ' + h.cloud_cover[hi] + '% · wind ' + h.wind_speed_10m[hi] + ' km/h · ' + (WMO[h.weather_code[hi]] || ('code ' + h.weather_code[hi])));
        }
      }
      lines.push('');
      lines.push('Source: Open-Meteo historical archive (ERA5). Time zone: ' + (j.timezone || 'auto') + '.');
      out('od-weather-out', lines.join('\n'));
    } catch (e) { fail('od-weather-out', e); }
  }

  /* ---------------- 4. HTTP headers and redirects ---------------- */
  var SEC_HEADERS = ['strict-transport-security', 'content-security-policy', 'x-frame-options', 'x-content-type-options', 'referrer-policy', 'permissions-policy', 'cross-origin-opener-policy', 'cross-origin-resource-policy'];
  async function httpRun() {
    var raw = val('od-http-input').trim();
    if (!raw) { out('od-http-out', 'Enter a URL or domain.'); return; }
    var url = /^https?:\/\//i.test(raw) ? raw : 'https://' + raw;
    out('od-http-out', 'Requesting headers …');
    try {
      var j = null, via = 'Microlink (key-free)';
      try {
        j = await fetchJson('https://api.microlink.io/?url=' + encodeURIComponent(url) + '&meta=false');
      } catch (e) { j = null; }
      var lines = ['URL: ' + url, ''];
      var headers = null, status = null, redirects = [], finalUrl = '';
      if (j && j.status === 'success') {
        headers = j.headers || (j.data && j.data.headers) || null;
        status = j.statusCode || (j.data && j.data.statusCode) || null;
        redirects = j.redirects || [];
        finalUrl = (j.data && j.data.url) || url;
      } else {
        via = 'direct fetch (CORS-limited)';
        var r = await fetch(url, { cache: 'no-store', redirect: 'follow' });
        status = r.status; finalUrl = r.url || url;
        headers = {};
        r.headers.forEach(function (v, k) { headers[k] = v; });
      }
      lines.push('Status: ' + (status || 'unknown') + ' · via ' + via);
      lines.push('Final URL: ' + finalUrl);
      if (redirects && redirects.length) {
        lines.push('Redirect chain:');
        redirects.forEach(function (x) {
          lines.push('  ' + (x.statusCode || x.status || '?') + '  ' + (x.url || x.location || ''));
        });
      }
      lines.push('');
      if (headers) {
        var keys = Object.keys(headers).sort();
        keys.forEach(function (k) {
          var v = headers[k];
          lines.push(k + ': ' + (Array.isArray(v) ? v.join(' | ') : v));
        });
        lines.push('');
        lines.push('Security posture:');
        SEC_HEADERS.forEach(function (h) {
          lines.push('  ' + (headers[h] ? 'present' : 'missing') + '  ' + h);
        });
        var cookies = headers['set-cookie'];
        if (cookies) {
          lines.push('');
          lines.push('Cookies:');
          (Array.isArray(cookies) ? cookies : [cookies]).forEach(function (c) {
            var flags = [];
            if (/;\s*secure/i.test(c)) flags.push('Secure');
            if (/;\s*httponly/i.test(c)) flags.push('HttpOnly');
            var sm = String(c).match(/;\s*samesite=([^;]+)/i);
            if (sm) flags.push('SameSite=' + sm[1]);
            lines.push('  ' + String(c).split(';')[0] + '  [' + (flags.join(', ') || 'no flags') + ']');
          });
        }
      }
      lines.push('');
      lines.push('Only response headers are read; no cookies are sent by this tool.');
      out('od-http-out', lines.join('\n'));
    } catch (e) { fail('od-http-out', e); }
  }

  /* ---------------- ZIP reader used by OOXML and bundles ---------------- */
  function readZip(buf) {
    var u8 = new Uint8Array(buf), dv = new DataView(buf);
    var eocd = -1;
    for (var i = u8.length - 22; i >= Math.max(0, u8.length - 65558); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('Not a ZIP-based file');
    var count = dv.getUint16(eocd + 10, true), off = dv.getUint32(eocd + 16, true);
    if (count > 5000) throw new Error('ZIP has too many entries');
    var entries = [], p = off;
    for (var n = 0; n < count && p + 46 <= u8.length; n++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      var nameLen = dv.getUint16(p + 28, true), extra = dv.getUint16(p + 30, true), comment = dv.getUint16(p + 32, true);
      entries.push({
        name: new TextDecoder('utf-8').decode(u8.slice(p + 46, p + 46 + nameLen)),
        method: dv.getUint16(p + 10, true),
        csize: dv.getUint32(p + 20, true),
        usize: dv.getUint32(p + 24, true),
        lho: dv.getUint32(p + 42, true)
      });
      p += 46 + nameLen + extra + comment;
    }
    return { u8: u8, dv: dv, entries: entries };
  }
  async function zipData(zip, entry) {
    if (entry.usize > 25 * 1024 * 1024) throw new Error('Entry too large: ' + entry.name);
    var lho = entry.lho, dv = zip.dv;
    if (dv.getUint32(lho, true) !== 0x04034b50) throw new Error('Bad local header');
    var nlen = dv.getUint16(lho + 26, true), elen = dv.getUint16(lho + 28, true);
    var start = lho + 30 + nlen + elen;
    var data = zip.u8.slice(start, start + entry.csize);
    if (entry.method === 0) return data;
    if (entry.method === 8) {
      if (!window.DecompressionStream) throw new Error('This browser cannot inflate ZIP entries');
      var ds = new DecompressionStream('deflate-raw');
      var stream = new Blob([data]).stream().pipeThrough(ds);
      return new Uint8Array(await new Response(stream).arrayBuffer());
    }
    throw new Error('Unsupported ZIP compression method ' + entry.method);
  }
  function xmlDoc(text) { return new DOMParser().parseFromString(text, 'application/xml'); }
  function xmlAll(doc, name) {
    return [].filter.call(doc.getElementsByTagName('*'), function (e) { return e.localName === name; });
  }
  function xmlText(doc, name) {
    var e = xmlAll(doc, name)[0];
    return e ? String(e.textContent || '').trim() : '';
  }

  /* ---------------- 5. OOXML inspector ---------------- */
  async function ooxmlInspect(input) {
    var file = input && input.files && input.files[0];
    out('od-ooxml-out', 'Reading ' + (file ? file.name : 'file') + ' …');
    try {
      var bytesIn = await readFile(file, 80 * 1024 * 1024);
      var zip = readZip(bytesIn.buffer);
      var names = zip.entries.map(function (e) { return e.name; });
      var find = function (n) { return zip.entries.filter(function (e) { return e.name === n; })[0]; };
      var readEntry = async function (name) {
        var e = find(name);
        if (!e) return '';
        try { return new TextDecoder('utf-8').decode(await zipData(zip, e)); } catch (err) { return ''; }
      };
      var lines = ['File: ' + file.name + ' · ' + bytes(file.size), 'ZIP entries: ' + zip.entries.length, ''];
      var core = await readEntry('docProps/core.xml');
      if (core) {
        var c = xmlDoc(core);
        lines.push('Core properties:');
        [['title', 'Title'], ['subject', 'Subject'], ['creator', 'Author'], ['lastModifiedBy', 'Last modified by'], ['created', 'Created'], ['modified', 'Modified'], ['revision', 'Revision'], ['description', 'Description'], ['keywords', 'Keywords'], ['category', 'Category']].forEach(function (p) {
          var v = xmlText(c, p[0]); if (v) lines.push('  ' + p[1] + ': ' + v);
        });
        lines.push('');
      }
      var app = await readEntry('docProps/app.xml');
      if (app) {
        var a = xmlDoc(app);
        lines.push('Application:');
        [['Application', 'Application'], ['AppVersion', 'Version'], ['Company', 'Company'], ['Manager', 'Manager'], ['Pages', 'Pages'], ['Words', 'Words'], ['Characters', 'Characters'], ['TotalTime', 'Editing minutes']].forEach(function (p) {
          var v = xmlText(a, p[0]); if (v) lines.push('  ' + p[1] + ': ' + v);
        });
        lines.push('');
      }
      var custom = await readEntry('docProps/custom.xml');
      if (custom) {
        var cu = xmlDoc(custom), props = xmlAll(cu, 'property');
        if (props.length) {
          lines.push('Custom properties:');
          props.slice(0, 20).forEach(function (p) { lines.push('  ' + (p.getAttribute('name') || '?') + ': ' + String(p.textContent || '').trim()); });
          lines.push('');
        }
      }
      var tracked = 0, deletions = 0, comments = 0, hiddenSheets = [], hiddenSlides = [], external = [], embedded = [], macros = [];
      for (var i = 0; i < names.length; i++) {
        var n = names[i];
        if (n === 'word/document.xml') {
          var doc = await readEntry(n);
          tracked = (doc.match(/<w:ins\b/g) || []).length;
          deletions = (doc.match(/<w:del\b/g) || []).length;
        }
        if (n === 'word/comments.xml') { var cm = await readEntry(n); comments = (cm.match(/<w:comment\b/g) || []).length; }
        if (n === 'xl/workbook.xml') {
          var wb = await readEntry(n);
          if (wb) {
            var wd = xmlDoc(wb);
            xmlAll(wd, 'sheet').forEach(function (s) {
              var st = s.getAttribute('state');
              if (st === 'hidden' || st === 'veryHidden') hiddenSheets.push((s.getAttribute('name') || 'sheet') + ' (' + st + ')');
            });
          }
        }
        if (/^ppt\/slides\/slide\d+\.xml$/.test(n)) {
          var sl = await readEntry(n);
          if (/<p:sld\b[^>]*\bshow="0"/.test(sl)) hiddenSlides.push(n.replace('ppt/slides/', '').replace('.xml', ''));
        }
        if (/\.rels$/.test(n)) {
          var rels = await readEntry(n);
          var re = /<Relationship\b[^>]*>/g, m;
          while ((m = re.exec(rels))) {
            var tag = m[0];
            if (!/TargetMode="External"/.test(tag)) continue;
            var t = (tag.match(/Target="([^"]+)"/) || [])[1];
            if (t && external.indexOf(t) < 0) external.push(t);
          }
        }
        if (/\/embeddings\//.test(n) || /(^|\/)oleObject/i.test(n) || /vbaProject\.bin$/i.test(n)) {
          embedded.push(n + ' (' + bytes((find(n) || {}).usize || 0) + ')');
        }
        if (/vbaProject\.bin$/i.test(n)) macros.push(n);
      }
      lines.push('Content:');
      lines.push('  Tracked insertions: ' + tracked + ' · deletions: ' + deletions);
      lines.push('  Comments: ' + comments);
      lines.push('  Hidden sheets: ' + (hiddenSheets.length ? hiddenSheets.join(', ') : 'none'));
      lines.push('  Hidden slides: ' + (hiddenSlides.length ? hiddenSlides.join(', ') : 'none'));
      lines.push('  Macros: ' + (macros.length ? macros.join(', ') : 'none'));
      lines.push('  Embedded objects: ' + embedded.length);
      embedded.slice(0, 20).forEach(function (e) { lines.push('    ' + e); });
      lines.push('  External links: ' + external.length);
      external.slice(0, 20).forEach(function (e) { lines.push('    ' + e); });
      var flags = [];
      if (tracked || deletions) flags.push('Tracked changes may reveal prior text');
      if (comments) flags.push('Comments can contain internal names or notes');
      if (external.length) flags.push('External links point outside the document');
      if (macros.length) flags.push('Contains VBA macros');
      if (embedded.length) flags.push('Contains embedded objects');
      if (flags.length) { lines.push(''); lines.push('Findings:'); flags.forEach(function (f) { lines.push('  - ' + f); }); }
      lines.push('');
      lines.push('All parsing is local; nothing is uploaded.');
      out('od-ooxml-out', lines.join('\n'));
    } catch (e) { fail('od-ooxml-out', e); }
  }

  /* ---------------- 6. File type, entropy and strings ---------------- */
  var MAGIC = [
    { re: /^\x89PNG\r\n\x1a\n/, type: 'PNG image' },
    { re: /^\xFF\xD8\xFF/, type: 'JPEG image' },
    { re: /^GIF8[79]a/, type: 'GIF image' },
    { re: /^%PDF-/, type: 'PDF document' },
    { re: /^PK\x03\x04/, type: 'ZIP archive' },
    { re: /^Rar!\x1a\x07/, type: 'RAR archive' },
    { re: /^7z\xBC\xAF\x27\x1C/, type: '7-Zip archive' },
    { re: /^\x1F\x8B/, type: 'GZIP archive' },
    { re: /^\x7FELF/, type: 'ELF executable' },
    { re: /^MZ/, type: 'PE executable' },
    { re: /^\xCA\xFE\xBA\xBE/, type: 'Mach-O / Java class' },
    { re: /^SQLite format 3/, type: 'SQLite database' },
    { re: /^OggS/, type: 'Ogg media' },
    { re: /^RIFF....WAVE/s, type: 'WAV audio' },
    { re: /^RIFF....AVI /s, type: 'AVI video' },
    { re: /^fLaC/, type: 'FLAC audio' },
    { re: /^\x00\x00\x00.(ftyp|moov|mdat)/s, type: 'MP4 / QuickTime video' },
    { re: /^(II\*\x00|MM\x00\*)/, type: 'TIFF image' },
    { re: /^BM/, type: 'BMP image' },
    { re: /^\x00\x00\x01\x00/, type: 'ICO image' },
    { re: /^D0CF\x11\xE0\xA1\xB1\x1A\xE1/, type: 'OLE2 (legacy Office)' }
  ];
  var EXT = {
    png: 'PNG image', jpg: 'JPEG image', jpeg: 'JPEG image', gif: 'GIF image', webp: 'WebP image', bmp: 'BMP image', ico: 'ICO image',
    pdf: 'PDF document', zip: 'ZIP archive', rar: 'RAR archive', '7z': '7-Zip archive', gz: 'GZIP archive', tar: 'TAR archive',
    doc: 'OLE2 (legacy Office)', xls: 'OLE2 (legacy Office)', ppt: 'OLE2 (legacy Office)',
    docx: 'OOXML Word document', xlsx: 'OOXML Excel workbook', pptx: 'OOXML PowerPoint presentation',
    mp4: 'MP4 video', mov: 'QuickTime video', avi: 'AVI video', mkv: 'Matroska video', webm: 'WebM video',
    mp3: 'MP3 audio', wav: 'WAV audio', flac: 'FLAC audio', ogg: 'Ogg media',
    exe: 'PE executable', dll: 'PE executable', elf: 'ELF executable', so: 'ELF executable',
    sqlite: 'SQLite database', db: 'SQLite database', html: 'HTML document', htm: 'HTML document', json: 'JSON text', xml: 'XML text', csv: 'CSV text', txt: 'Plain text'
  };
  function entropy(u8) {
    var c = new Array(256).fill(0), n = Math.min(u8.length, 2 * 1024 * 1024);
    for (var i = 0; i < n; i++) c[u8[i]]++;
    var e = 0;
    for (var j = 0; j < 256; j++) if (c[j]) { var p = c[j] / n; e -= p * Math.log2(p); }
    return e;
  }
  function detectType(u8, name) {
    var head = '';
    for (var i = 0; i < Math.min(u8.length, 512); i++) head += String.fromCharCode(u8[i]);
    for (var k = 0; k < MAGIC.length; k++) if (MAGIC[k].re.test(head)) return MAGIC[k].type;
    var textHead = head.replace(/\x00/g, '');
    if (/^\s*<!doctype html/i.test(textHead) || /^\s*<html/i.test(textHead)) return 'HTML document';
    if (/^\s*<\?xml/i.test(textHead)) return 'XML text';
    if (/^\s*[{[]/.test(textHead)) return 'JSON text';
    var ext = (String(name || '').split('.').pop() || '').toLowerCase();
    if (ext && EXT[ext]) return EXT[ext] + ' (extension only)';
    if (u8.length && u8.slice(0, 256).filter(function (b) { return b === 9 || b === 10 || b === 13 || (b >= 32 && b < 127); }).length > 240) return 'Plain text';
    return 'Unknown binary';
  }
  async function fileTypeAnalyze(input) {
    var file = input && input.files && input.files[0];
    out('od-filetype-out', 'Reading ' + (file ? file.name : 'file') + ' …');
    try {
      var u8 = await readFile(file, 100 * 1024 * 1024);
      var declared = detectType(u8, file.name);
      var ext = (file.name.split('.').pop() || '').toLowerCase();
      var expected = EXT[ext] || '';
      var lines = ['File: ' + file.name, 'Size: ' + bytes(file.size), 'Detected: ' + declared];
      if (expected && declared !== expected && declared.indexOf('extension only') < 0) lines.push('Extension says: ' + expected + ' — mismatch');
      if (declared === 'ZIP archive' || /OOXML/.test(declared)) {
        try {
          var zip = readZip(u8.buffer);
          var names = zip.entries.map(function (e) { return e.name; });
          var kind = names.indexOf('word/document.xml') >= 0 ? 'OOXML Word document' : names.indexOf('xl/workbook.xml') >= 0 ? 'OOXML Excel workbook' : names.indexOf('ppt/presentation.xml') >= 0 ? 'OOXML PowerPoint presentation' : names.indexOf('AndroidManifest.xml') >= 0 ? 'Android APK' : names.indexOf('META-INF/MANIFEST.MF') >= 0 ? 'Java JAR' : '';
          if (kind) lines.push('ZIP content: ' + kind + ' · ' + zip.entries.length + ' entries');
          lines.push('Top entries: ' + names.slice(0, 12).join(', ') + (names.length > 12 ? ' …' : ''));
        } catch (e) { lines.push('ZIP parse: ' + ((e && e.message) || e)); }
      }
      lines.push('Shannon entropy: ' + entropy(u8).toFixed(2) + ' bits/byte ' + (entropy(u8) > 7.5 ? '(high — packed or encrypted)' : entropy(u8) < 4 ? '(low — text or structured data)' : ''));
      var [h1, h256] = await Promise.all([sha1(u8), sha256(u8)]);
      if (h1) lines.push('SHA-1: ' + h1);
      if (h256) lines.push('SHA-256: ' + h256);
      var text = '';
      var lim = Math.min(u8.length, 2 * 1024 * 1024);
      for (var i = 0; i < lim; i++) text += String.fromCharCode(u8[i]);
      var strings = text.match(/[ -~]{6,}/g) || [];
      lines.push('');
      lines.push('Strings (' + strings.length + '):');
      strings.slice(0, 25).forEach(function (s) { lines.push('  ' + s.slice(0, 120)); });
      var urls = [], m, re = /https?:\/\/[^\s"'<>]{4,200}/g;
      while ((m = re.exec(text)) && urls.length < 15) urls.push(m[0]);
      var emails = [], re2 = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
      while ((m = re2.exec(text)) && emails.length < 15) emails.push(m[0]);
      if (urls.length) { lines.push(''); lines.push('URLs:'); urls.forEach(function (u) { lines.push('  ' + u); }); }
      if (emails.length) { lines.push(''); lines.push('Emails:'); emails.forEach(function (e) { lines.push('  ' + e); }); }
      out('od-filetype-out', lines.join('\n'));
    } catch (e) { fail('od-filetype-out', e); }
  }

  /* ---------------- 7. Video metadata and first frame ---------------- */
  function boxesOf(buf, start, end) {
    var dv = new DataView(buf), list = [], p = start;
    while (p + 8 <= end) {
      var size = dv.getUint32(p), type = '';
      for (var i = 0; i < 4; i++) type += String.fromCharCode(dv.getUint8(p + 4 + i));
      var hdr = 8;
      if (size === 1) { size = Number(dv.getBigUint64(p + 8)); hdr = 16; }
      else if (size === 0) size = end - p;
      if (size < hdr || p + size > end) break;
      list.push({ type: type, start: p, end: p + size, body: p + hdr });
      p += size;
    }
    return list;
  }
  function qtDate(sec) {
    if (!sec) return '';
    var ms = (sec - 2082844800) * 1000;
    var d = new Date(ms);
    return isNaN(d.getTime()) ? '' : d.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  }
  function utfText(u8) {
    return new TextDecoder('utf-8', { fatal: false }).decode(u8).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '').trim();
  }
  function quicktimeStrings(buf) {
    var u8 = new Uint8Array(buf), lim = Math.min(u8.length, 4 * 1024 * 1024), text = '';
    for (var i = 0; i < lim; i++) if (u8[i] >= 32 && u8[i] < 127) text += String.fromCharCode(u8[i]); else text += ' ';
    var found = [];
    ['com.apple.quicktime.make', 'com.apple.quicktime.model', 'com.apple.quicktime.software', 'com.apple.quicktime.creationdate', 'com.apple.quicktime.location.ISO6709'].forEach(function (k) {
      var idx = text.indexOf(k);
      if (idx >= 0) {
        var seg = text.slice(idx + k.length, idx + k.length + 120).replace(/\s+/g, ' ').trim();
        found.push(k.replace('com.apple.quicktime.', '') + ': ' + (seg.split(' ').filter(Boolean).slice(0, 3).join(' ') || 'present'));
      }
    });
    return found;
  }
  function videoFrame(file) {
    return new Promise(function (resolve) {
      var v = document.createElement('video');
      v.muted = true; v.preload = 'metadata';
      var url = URL.createObjectURL(file);
      var done = false;
      function finish(res) { if (done) return; done = true; try { URL.revokeObjectURL(url); } catch (e) { } resolve(res); }
      v.onerror = function () { finish(null); };
      v.onloadeddata = function () {
        try { v.currentTime = Math.min(0.1, (v.duration || 1) / 2); } catch (e) { }
      };
      v.onseeked = function () {
        try {
          var c = document.createElement('canvas');
          c.width = v.videoWidth; c.height = v.videoHeight;
          c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
          finish({ dataUrl: c.toDataURL('image/jpeg', 0.85), w: c.width, h: c.height });
        } catch (e) { finish(null); }
      };
      v.src = url;
      setTimeout(function () { finish(null); }, 12000);
    });
  }
  async function ocrDataUrl(dataUrl) {
    if (!('TextDetector' in window)) return null;
    var img = await new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = rej; i.src = dataUrl; });
    var td = new TextDetector();
    var blocks = await td.detect(img);
    return (blocks || []).map(function (b) { return b.rawValue; }).filter(Boolean).join(' ');
  }
  async function videoInspect(input) {
    var file = input && input.files && input.files[0];
    out('od-vidmeta-out', 'Reading ' + (file ? file.name : 'file') + ' …');
    try {
      var u8 = await readFile(file, 300 * 1024 * 1024);
      var buf = u8.buffer;
      var top = boxesOf(buf, 0, u8.length);
      var moov = top.filter(function (b) { return b.type === 'moov'; })[0];
      var lines = ['File: ' + file.name + ' · ' + bytes(file.size), 'Top-level atoms: ' + top.map(function (b) { return b.type; }).join(', '), ''];
      if (moov) {
        var kids = boxesOf(buf, moov.body, moov.end);
        var mv = kids.filter(function (b) { return b.type === 'mvhd'; })[0];
        if (mv) {
          var dv = new DataView(buf), ver = dv.getUint8(mv.body);
          var created = ver === 1 ? Number(dv.getBigUint64(mv.body + 4)) : dv.getUint32(mv.body + 4);
          var modified = ver === 1 ? Number(dv.getBigUint64(mv.body + 12)) : dv.getUint32(mv.body + 8);
          var timescale = ver === 1 ? dv.getUint32(mv.body + 20) : dv.getUint32(mv.body + 12);
          var duration = ver === 1 ? Number(dv.getBigUint64(mv.body + 24)) : dv.getUint32(mv.body + 16);
          lines.push('Creation: ' + (qtDate(created) || '—'));
          lines.push('Modified: ' + (qtDate(modified) || '—'));
          lines.push('Duration: ' + (timescale ? (duration / timescale).toFixed(2) : '?') + ' s');
          lines.push('');
        }
        var udta = kids.filter(function (b) { return b.type === 'udta'; })[0];
        if (udta) {
          var fields = boxesOf(buf, udta.body, udta.end);
          fields.forEach(function (f) {
            if (['©xyz', '©day', '©mak', '©mod', '©swr', '©too'].indexOf(f.type) < 0) return;
            var t = utfText(u8.slice(f.body, Math.min(f.end, f.body + 400)));
            lines.push(f.type.replace('©', '') + ': ' + t.slice(0, 200));
          });
        }
        var found = quicktimeStrings(buf);
        found.forEach(function (f) { lines.push(f); });
      }
      var iso = new TextDecoder('latin1').decode(u8.slice(0, Math.min(u8.length, 4 * 1024 * 1024))).match(/[+-]\d{1,3}\.\d{2,}[+-]\d{1,3}\.\d{2,}/);
      if (iso) lines.push('ISO 6709 coordinates in metadata: ' + iso[0]);
      lines.push('');
      lines.push('First frame:');
      var frame = await videoFrame(file);
      if (frame) {
        lines.push('  ' + frame.w + '×' + frame.h + ' · thumbnail captured locally');
        var ocr = await ocrDataUrl(frame.dataUrl).catch(function () { return null; });
        if (ocr) lines.push('  OCR: ' + ocr.slice(0, 800));
        else if (!('TextDetector' in window)) lines.push('  OCR: not available in this browser (native TextDetector missing)');
        else lines.push('  OCR: no text found');
      } else lines.push('  Could not decode a frame');
      out('od-vidmeta-out', lines.join('\n'));
    } catch (e) { fail('od-vidmeta-out', e); }
  }

  /* ---------------- 8. QR and barcode decoder ---------------- */
  async function qrDecode(input) {
    var file = input && input.files && input.files[0];
    out('od-qr-out', 'Decoding …');
    try {
      if (!('BarcodeDetector' in window)) {
        out('od-qr-out', 'This browser has no native BarcodeDetector. Chrome or Edge on desktop and Android support it; no data leaves the device.');
        return;
      }
      var bmp = await createImageBitmap(file);
      var formats = [];
      try { formats = await BarcodeDetector.getSupportedFormats(); } catch (e) { }
      var det = new BarcodeDetector(formats && formats.length ? { formats: formats.filter(function (f) { return /qr|ean|code|upc|itf|aztec|data_matrix|pdf417/i.test(f); }) } : undefined);
      var codes = await det.detect(bmp);
      if (!codes.length) { out('od-qr-out', 'No barcode or QR code found in ' + file.name + '.'); return; }
      var lines = ['File: ' + file.name, ''];
      codes.forEach(function (c) {
        lines.push('Format: ' + c.format);
        lines.push('Value: ' + c.rawValue);
        var r = c.boundingBox || {};
        if (r.width) lines.push('Box: ' + Math.round(r.x || 0) + ',' + Math.round(r.y || 0) + ' ' + Math.round(r.width) + '×' + Math.round(r.height));
        lines.push('');
      });
      lines.push('Decoded locally.');
      out('od-qr-out', lines.join('\n'));
    } catch (e) { fail('od-qr-out', e); }
  }

  /* ---------------- 9. OpenPGP key lookup ---------------- */
  function armorToBytes(text) {
    var m = String(text).match(/-----BEGIN PGP PUBLIC KEY BLOCK-----([\s\S]*?)-----END/);
    if (!m) throw new Error('No public key block in the response');
    var b64 = m[1].split(/\r?\n/).filter(function (l) { return l && l.indexOf(':') < 0 && l.charAt(0) !== '='; }).join('').replace(/\s+/g, '');
    try { return Uint8Array.from(atob(b64), function (c) { return c.charCodeAt(0); }); }
    catch (e) { throw new Error('Could not decode the key block'); }
  }
  function pgpPackets(u8) {
    var list = [], p = 0;
    while (p < u8.length) {
      var h = u8[p++];
      if (!(h & 0x80)) break;
      var tag, len, b;
      if (h & 0x40) {
        tag = h & 0x3f; b = u8[p++];
        if (b < 192) len = b;
        else if (b < 224) { len = ((b - 192) << 8) + u8[p++] + 192; }
        else if (b === 255) { len = (u8[p] << 24) | (u8[p + 1] << 16) | (u8[p + 2] << 8) | u8[p + 3]; p += 4; }
        else { len = 1 << (b & 0x1f); }
      } else {
        tag = (h >> 2) & 0x0f;
        var lt = h & 3;
        if (lt === 0) len = u8[p++];
        else if (lt === 1) { len = (u8[p] << 8) | u8[p + 1]; p += 2; }
        else if (lt === 2) { len = (u8[p] << 24) | (u8[p + 1] << 16) | (u8[p + 2] << 8) | u8[p + 3]; p += 4; }
        else len = u8.length - p;
      }
      if (len < 0 || p + len > u8.length) break;
      list.push({ tag: tag, body: u8.slice(p, p + len) });
      p += len;
    }
    return list;
  }
  var PGP_ALGO = { 1: 'RSA', 2: 'RSA', 3: 'RSA', 16: 'ElGamal', 17: 'DSA', 18: 'ECDH', 19: 'ECDSA', 22: 'EdDSA', 25: 'X25519', 26: 'X448', 27: 'Ed25519', 28: 'Ed448' };
  async function pgpRun() {
    var q = val('od-pgp-input');
    if (!q) { out('od-pgp-out', 'Enter an email address or a full fingerprint.'); return; }
    out('od-pgp-out', 'Looking up the key …');
    try {
      var isFp = /^[0-9a-fA-F\s]{32,64}$/.test(q) && q.replace(/\s/g, '').length >= 32;
      var url = isFp ? 'https://keys.openpgp.org/vks/v1/by-fingerprint/' + q.replace(/\s/g, '').toUpperCase()
        : 'https://keys.openpgp.org/vks/v1/by-email/' + encodeURIComponent(q);
      var armor = await fetchText(url);
      var u8 = armorToBytes(armor);
      var packets = pgpPackets(u8);
      var keys = packets.filter(function (p) { return p.tag === 6; });
      var uids = packets.filter(function (p) { return p.tag === 13 || p.tag === 17; }).map(function (p) { return utfText(p.body); }).filter(Boolean);
      if (!keys.length) throw new Error('No public key packet found');
      var k = keys[0].body;
      var ver = k[0], created = (k[1] << 24) | (k[2] << 16) | (k[3] << 8) | k[4];
      var algo = PGP_ALGO[k[5]] || ('algorithm ' + k[5]);
      var fp = '';
      if (ver === 4) {
        var pre = new Uint8Array([0x99, (k.length >> 8) & 255, k.length & 255]);
        var all = new Uint8Array(pre.length + k.length); all.set(pre); all.set(k, pre.length);
        var h = await sha1(all);
        fp = (h || '').toUpperCase();
      } else {
        var all2 = new Uint8Array(1 + k.length); all2[0] = 0x9a; all2.set(k, 1);
        var h2 = await sha1(all2); fp = (h2 || '').toUpperCase();
      }
      var pretty = fp.replace(/(.{4})/g, '$1 ').trim();
      var lines = ['Armor: ' + bytes(armor.length) + ' · ' + keys.length + ' public key packet(s)', ''];
      lines.push('Fingerprint: ' + (pretty || 'unavailable'));
      if (fp) lines.push('Key ID: ' + fp.slice(-16));
      lines.push('Version: v' + ver + ' · algorithm: ' + algo);
      if (created) lines.push('Created: ' + new Date(created * 1000).toISOString().replace('T', ' ').slice(0, 19) + ' UTC');
      lines.push('');
      lines.push('User IDs:');
      (uids.length ? uids : ['(none published)']).forEach(function (u) { lines.push('  ' + u); });
      lines.push('');
      lines.push('Open: https://keys.openpgp.org/search?q=' + encodeURIComponent(q));
      lines.push('keys.openpgp.org verifies email addresses before publishing them.');
      out('od-pgp-out', lines.join('\n'));
    } catch (e) { fail('od-pgp-out', e); }
  }

  /* ---------------- 10. Bitcoin address inspector ---------------- */
  async function btcRun() {
    var addr = val('od-btc-input').replace(/\s/g, '');
    if (!/^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/.test(addr)) { out('od-btc-out', 'Enter a Bitcoin mainnet address (bc1…, 1… or 3…).'); return; }
    out('od-btc-out', 'Querying mempool.space …');
    try {
      var j = await fetchJson('https://mempool.space/api/address/' + encodeURIComponent(addr));
      var s = j.chain_stats || {};
      var bal = ((s.funded_txo_sum || 0) - (s.spent_txo_sum || 0)) / 1e8;
      var lines = ['Address: ' + addr, 'Balance: ' + bal.toFixed(8) + ' BTC', 'Received: ' + ((s.funded_txo_sum || 0) / 1e8).toFixed(8) + ' BTC · transactions in: ' + (s.funded_txo_count || 0)];
      lines.push('Sent: ' + ((s.spent_txo_sum || 0) / 1e8).toFixed(8) + ' BTC · transactions out: ' + (s.spent_txo_count || 0));
      lines.push('Confirmed transactions: ' + (s.tx_count || 0) + ' · unconfirmed: ' + ((j.mempool_stats && j.mempool_stats.tx_count) || 0));
      try {
        var txs = await fetchJson('https://mempool.space/api/address/' + encodeURIComponent(addr) + '/txs');
        if (txs && txs.length) {
          lines.push('');
          lines.push('Recent transactions:');
          txs.slice(0, 8).forEach(function (t) {
            var tme = t.status && t.status.block_time ? new Date(t.status.block_time * 1000).toISOString().replace('T', ' ').slice(0, 19) : 'unconfirmed';
            lines.push('  ' + String(t.txid).slice(0, 20) + '… · ' + tme + ' · ' + ((t.fee || 0) / 1e8).toFixed(8) + ' BTC fee');
          });
        }
      } catch (e) { }
      lines.push('');
      lines.push('Open: https://mempool.space/address/' + addr);
      lines.push('Public chain data only; this is not a balance guarantee for off-chain accounts.');
      out('od-btc-out', lines.join('\n'));
    } catch (e) { fail('od-btc-out', e); }
  }

  /* ---------------- 11. OCR search in the screenshot archive ---------------- */
  var OCR_KEY = 'hugin_shot_ocr_v1';
  function ocrCache() { try { return JSON.parse(localStorage.getItem(OCR_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function ocrCacheSave(c) { try { localStorage.setItem(OCR_KEY, JSON.stringify(c)); } catch (e) { } }
  function shotDb() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open('hugin_shots_v1');
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
      r.onupgradeneeded = function () { };
    });
  }
  function allShots() {
    return shotDb().then(function (db) {
      return new Promise(function (res) {
        try {
          var t = db.transaction('shots', 'readonly');
          var q = t.objectStore('shots').getAll();
          q.onsuccess = function () { res(q.result || []); };
          q.onerror = function () { res([]); };
        } catch (e) { res([]); }
      });
    }).catch(function () { return []; });
  }
  async function ocrShot(shot, cache) {
    if (cache[shot.sha256]) return cache[shot.sha256];
    if (!('TextDetector' in window)) return '';
    try {
      var bmp = await createImageBitmap(shot.blob);
      var td = new TextDetector();
      var blocks = await td.detect(bmp);
      var text = (blocks || []).map(function (b) { return b.rawValue; }).filter(Boolean).join(' ');
      if (text) { cache[shot.sha256] = text.slice(0, 2000); ocrCacheSave(cache); }
      return text;
    } catch (e) { return ''; }
  }
  async function ocrSearchRun() {
    var q = val('od-ocrsearch-input').toLowerCase();
    var useOcr = !!($('od-ocrsearch-ocr') && $('od-ocrsearch-ocr').checked);
    out('od-ocrsearch-out', 'Reading the local screenshot archive …');
    try {
      var shots = await allShots();
      if (!shots.length) { out('od-ocrsearch-out', 'The screenshot archive is empty. Add images in Images & Metadata first.'); return; }
      var cache = ocrCache();
      var scanned = 0, hits = [];
      for (var i = 0; i < shots.length; i++) {
        var s = shots[i];
        var hay = [s.name, s.note, s.sourceUrl, s.sha256].join(' ').toLowerCase();
        var ocr = '';
        if (useOcr && scanned < 25) { ocr = await ocrShot(s, cache); scanned++; hay += ' ' + ocr.toLowerCase(); }
        if (!q || hay.indexOf(q) >= 0) {
          var ctx = '';
          if (q && ocr) { var at = ocr.toLowerCase().indexOf(q); if (at >= 0) ctx = ocr.slice(Math.max(0, at - 40), Math.min(ocr.length, at + q.length + 60)); }
          hits.push({ s: s, ctx: ctx });
        }
      }
      if (!hits.length) { out('od-ocrsearch-out', 'No matches in ' + shots.length + ' screenshots.' + (useOcr && !('TextDetector' in window) ? ' OCR is not available in this browser.' : '')); return; }
      var lines = ['Screenshots: ' + shots.length + ' · matches: ' + hits.length + (useOcr ? ' · OCR scanned: ' + scanned : ''), ''];
      hits.slice(0, 40).forEach(function (h) {
        lines.push('• ' + h.s.name + ' · ' + (h.s.sha256 || '').slice(0, 12) + '…');
        if (h.s.sourceUrl) lines.push('  source: ' + h.s.sourceUrl);
        if (h.s.note) lines.push('  note: ' + h.s.note);
        if (h.ctx) lines.push('  text: …' + h.ctx.replace(/\s+/g, ' ') + '…');
      });
      if (!('TextDetector' in window)) lines.push('', 'Native OCR is unavailable in this browser; metadata search still works.');
      out('od-ocrsearch-out', lines.join('\n'));
    } catch (e) { fail('od-ocrsearch-out', e); }
  }

  /* ---------------- 12. LSB steganography analysis ---------------- */
  function loadBitmap(blob, max) {
    return createImageBitmap(blob).then(function (bmp) {
      var s = Math.min(1, max / Math.max(bmp.width, bmp.height));
      var c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(bmp.width * s)); c.height = Math.max(1, Math.round(bmp.height * s));
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      return c;
    });
  }
  function chiSquareP(pairs) {
    var chi = 0, df = 0;
    for (var i = 0; i < 128; i++) {
      var a = pairs[i * 2], b = pairs[i * 2 + 1], e = (a + b) / 2;
      if (e > 0) { chi += ((a - e) * (a - e)) / e; df++; }
    }
    if (!df) return 0;
    var z = (Math.cbrt(chi / df) - (1 - 2 / (9 * df))) / Math.sqrt(2 / (9 * df));
    return 1 - 0.5 * (1 + erf(z / Math.SQRT2));
  }
  function erf(x) {
    var s = x < 0 ? -1 : 1; x = Math.abs(x);
    var a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741, a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
    var t = 1 / (1 + p * x);
    var y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
    return s * y;
  }
  async function stageRun(input) {
    var file = input && input.files && input.files[0];
    if (!file) { out('od-steg-out', 'Choose an image first.'); return; }
    out('od-steg-out', 'Analysing LSB planes …');
    try {
      var canvas = await loadBitmap(file, 1600);
      var ctx = canvas.getContext('2d');
      var data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      var channel = val('od-steg-channel') || 'rgb';
      var bits = [], counts = new Array(256).fill(0), ones = 0;
      for (var i = 0; i < data.length; i += 4) {
        var take = channel === 'r' ? [0] : channel === 'g' ? [1] : channel === 'b' ? [2] : channel === 'a' ? [3] : [0, 1, 2];
        for (var t = 0; t < take.length; t++) {
          var v = data[i + take[t]];
          counts[v]++;
          var bit = v & 1;
          bits.push(bit); ones += bit;
        }
      }
      var bytesArr = [];
      for (var j = 0; j + 7 < bits.length; j += 8) {
        var v = 0;
        for (var k = 0; k < 8; k++) v = (v << 1) | bits[j + k];
        bytesArr.push(v);
      }
      var text = '';
      for (var q = 0; q < bytesArr.length; q++) text += (bytesArr[q] >= 32 && bytesArr[q] < 127) || bytesArr[q] === 10 || bytesArr[q] === 13 || bytesArr[q] === 9 ? String.fromCharCode(bytesArr[q]) : ' ';
      var strings = (text.match(/[ -~]{8,}/g) || []).sort(function (a, b) { return b.length - a.length; }).slice(0, 8);
      var magic = [];
      ['HUGIN', 'PK', '%PDF', 'https://', 'BEGIN '].forEach(function (m) { if (text.indexOf(m) >= 0) magic.push(m); });
      var p = chiSquareP(counts);
      var ratio = bits.length ? ones / bits.length : 0;
      var lines = ['File: ' + file.name + ' · ' + bytes(file.size), 'Pixels analysed: ' + canvas.width + '×' + canvas.height + ' · channel ' + channel.toUpperCase(), ''];
      lines.push('LSB ones: ' + (ratio * 100).toFixed(2) + '% (random data is ~50%)');
      lines.push('Chi-square p-value: ' + p.toFixed(4) + ' — ' + (p > 0.95 ? 'values look equalised; possible sequential LSB embedding' : 'no strong sequential-embedding signal'));
      if (magic.length) { lines.push(''); lines.push('Magic markers found: ' + magic.join(', ')); }
      if (strings.length) {
        lines.push('');
        lines.push('Longest extracted strings:');
        strings.forEach(function (s) { lines.push('  ' + s.slice(0, 160)); });
      } else {
        lines.push('');
        lines.push('No readable LSB text extracted. This does not prove the image is clean.');
      }
      out('od-steg-out', lines.join('\n'));
    } catch (e) { fail('od-steg-out', e); }
  }

  /* ---------------- 13. Sanctions list screening ---------------- */
  function normName(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function tokens(s) { return normName(s).split(' ').filter(function (t) { return t.length > 1; }); }
  function nameScore(a, b) {
    var na = normName(a), nb = normName(b);
    if (!na || !nb) return 0;
    if (na === nb) return 1;
    var A = tokens(a), B = tokens(b);
    var setB = {}; B.forEach(function (t) { setB[t] = 1; });
    var inter = A.filter(function (t) { return setB[t]; }).length;
    var base = inter / Math.max(1, Math.min(A.length, B.length));
    var sub = na.indexOf(nb) >= 0 || nb.indexOf(na) >= 0 ? 0.15 : 0;
    return Math.min(0.99, base * 0.9 + sub);
  }
  function splitCsv(line, delim) {
    var out = [], cur = '', q = false;
    for (var i = 0; i < line.length; i++) {
      var c = line[i];
      if (c === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
      else if (c === delim && !q) { out.push(cur); cur = ''; }
      else cur += c;
    }
    out.push(cur);
    return out;
  }
  function screenText(listText, name) {
    var lines = String(listText || '').split(/\r?\n/).filter(function (l) { return l.trim(); });
    if (!lines.length || !name) return [];
    var delim = lines[0].indexOf('\t') >= 0 ? '\t' : lines[0].indexOf(';') >= 0 ? ';' : ',';
    var head = splitCsv(lines[0], delim).map(normName);
    var nameIdx = head.findIndex(function (h) { return /(^| )(name|sdn|full name|entity|individual|alias)/.test(h); });
    var start = nameIdx >= 0 ? 1 : 0;
    if (nameIdx < 0) nameIdx = 0;
    var results = [];
    lines.slice(start).forEach(function (line, i) {
      var cols = splitCsv(line, delim);
      var raw = cols[nameIdx] || cols[0] || line;
      raw.split(/\s*[;|]\s*/).forEach(function (alias) {
        var sc = nameScore(name, alias);
        if (sc >= 0.5) results.push({ score: sc, name: alias.trim(), line: line.slice(0, 200), index: i + start + 1 });
      });
    });
    results.sort(function (a, b) { return b.score - a.score; });
    return results.slice(0, 25);
  }
  function sanctionsRun() {
    var list = val('od-sanctions-list');
    var name = val('od-sanctions-name');
    if (!list) { out('od-sanctions-out', 'Paste a sanctions list (CSV, TSV or one name per line) first.'); return; }
    if (!name) { out('od-sanctions-out', 'Enter the name to screen.'); return; }
    var hits = window.odSanctionsScreenText(list, name);
    var lines = ['Screening: ' + name, 'List lines: ' + list.split(/\r?\n/).filter(Boolean).length, ''];
    if (!hits.length) lines.push('No matches above 50% similarity.');
    else hits.forEach(function (h) { lines.push('• ' + (h.score * 100).toFixed(0) + '%  ' + h.name + '  (line ' + h.index + ')'); lines.push('   ' + h.line); });
    lines.push('');
    lines.push('Local, deterministic matching only. Not a legal determination — verify against the official list.');
    out('od-sanctions-out', lines.join('\n'));
  }
  window.odSanctionsScreenText = screenText;
  /* v9.704: screen every graph node and case finding title/value against the pasted list */
  function sanctionsScreenAll() {
    var list = val('od-sanctions-list');
    if (!list) { out('od-sanctions-out', 'Paste a sanctions list (CSV, TSV or one name per line) first.'); return; }
    var names = {};
    try { var g = JSON.parse(localStorage.getItem('hugin_entity_graph_v1') || '{}'); (g.nodes || []).forEach(function (n) { if (n && n.name) names[String(n.name).trim()] = 1; }); } catch (e) { }
    try { var cm = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}'); (cm.cases || []).forEach(function (c) { if (c.title) names[String(c.title).trim()] = 1; (c.findings || []).forEach(function (f) { if (f.title) names[String(f.title).trim()] = 1; if (f.value) names[String(f.value).trim()] = 1; }); }); } catch (e) { }
    var keys = Object.keys(names).filter(function (k) { return k.length >= 2 && k.length <= 120; }).slice(0, 300);
    if (!keys.length) { out('od-sanctions-out', 'No case or graph names to screen.'); return; }
    var lines = ['Bulk screening: ' + keys.length + ' name(s) from cases and graph', ''], hitCount = 0;
    keys.forEach(function (name) {
      var hits = window.odSanctionsScreenText(list, name);
      if (hits.length) { hitCount++; lines.push('• ' + name + ' → ' + hits.slice(0, 3).map(function (h) { return (h.score * 100).toFixed(0) + '% ' + h.name; }).join(' · ')); }
    });
    lines.push('', hitCount ? hitCount + ' name(s) matched above 50% similarity.' : 'No matches above 50% similarity.', 'Local, deterministic matching only. Not a legal determination — verify against the official list.');
    out('od-sanctions-out', lines.join('\n'));
    return { screened: keys.length, hits: hitCount };
  }
  window.odSanctionsScreenAll = sanctionsScreenAll;

  /* ---------------- 14. Evidence bundle (ZIP) ---------------- */
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(u8) {
    var c = 0xffffffff;
    for (var i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  function zipStore(files) {
    var parts = [], central = [], offset = 0;
    var now = new Date();
    var dosTime = ((now.getHours() & 31) << 11) | ((now.getMinutes() & 63) << 5) | ((now.getSeconds() / 2) & 31);
    var dosDate = (((now.getFullYear() - 1980) & 127) << 9) | (((now.getMonth() + 1) & 15) << 5) | (now.getDate() & 31);
    files.forEach(function (f) {
      var name = new TextEncoder().encode(f.name);
      var data = f.data;
      var crc = crc32(data);
      var lh = new Uint8Array(30 + name.length), dv = new DataView(lh.buffer);
      dv.setUint32(0, 0x04034b50, true); dv.setUint16(4, 20, true); dv.setUint16(6, 0x0800, true);
      dv.setUint16(8, 0, true); dv.setUint16(10, dosTime, true); dv.setUint16(12, dosDate, true);
      dv.setUint32(14, crc, true); dv.setUint32(18, data.length, true); dv.setUint32(22, data.length, true);
      dv.setUint16(26, name.length, true); dv.setUint16(28, 0, true);
      lh.set(name, 30);
      var cd = new Uint8Array(46 + name.length), cv = new DataView(cd.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true); cv.setUint16(12, dosTime, true); cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true);
      cv.setUint16(28, name.length, true); cv.setUint16(30, 0, true); cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true); cv.setUint16(36, 0, true); cv.setUint32(38, 0, true); cv.setUint32(42, offset, true);
      cd.set(name, 46);
      parts.push(lh, data); central.push(cd);
      offset += lh.length + data.length;
    });
    var cdSize = central.reduce(function (a, b) { return a + b.length; }, 0);
    var eocd = new Uint8Array(22), ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(4, 0, true); ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
    ev.setUint32(12, cdSize, true); ev.setUint32(16, offset, true); ev.setUint16(20, 0, true);
    return new Blob(parts.concat(central).concat([eocd]), { type: 'application/zip' });
  }
  async function bundleRun() {
    out('od-bundle-out', 'Building the bundle …');
    try {
      var files = [];
      var manifest = { app: 'HUGIN OSINT', kind: 'evidence-bundle', generatedAt: new Date().toISOString(), files: [] };
      var caseObj = (typeof window.huginCaseActive === 'function') ? window.huginCaseActive() : null;
      if (caseObj) {
        var caseJson = new TextEncoder().encode(JSON.stringify(caseObj, null, 2));
        files.push({ name: 'case.json', data: caseJson });
        manifest.case = { id: caseObj.id, title: caseObj.title, sha256: await sha256(caseJson) };
      }
      var shots = await allShots();
      var total = 0;
      for (var i = 0; i < shots.length && files.length < 120; i++) {
        var s = shots[i];
        if (!s.blob) continue;
        if (total + s.blob.size > 150 * 1024 * 1024) { manifest.truncated = true; break; }
        var buf = new Uint8Array(await s.blob.arrayBuffer());
        var safe = String(s.name || 'screenshot.png').replace(/[^\w.\-]+/g, '_').slice(0, 60) || 'screenshot.png';
        var path = 'screenshots/' + (s.sha256 || '').slice(0, 8) + '-' + safe;
        files.push({ name: path, data: buf });
        manifest.files.push({ path: path, size: buf.length, sha256: await sha256(buf), sourceUrl: s.sourceUrl || '', note: s.note || '', capturedAt: s.capturedAt || '' });
        total += buf.length;
      }
      files.push({ name: 'manifest.json', data: new TextEncoder().encode(JSON.stringify(manifest, null, 2)) });
      var blob = zipStore(files);
      var id = caseObj ? caseObj.id : 'evidence';
      download('hugin-bundle-' + id + '-' + new Date().toISOString().slice(0, 10) + '.zip', blob);
      out('od-bundle-out', 'Bundle ready: ' + files.length + ' files · ' + bytes(blob.size) + (manifest.truncated ? ' (archive truncated at 150 MB)' : '') + '\nIncludes case.json, manifest.json and ' + shots.length + ' archived screenshot(s).');
      toast('Evidence bundle downloaded');
    } catch (e) { fail('od-bundle-out', e); }
  }

  /* ---------------- bindings ---------------- */
  window.odPostureRun = postureRun;
  window.odTakeoverRun = takeoverRun;
  window.odWeatherRun = weatherRun;
  window.odHttpRun = httpRun;
  window.odOoxmlInspect = ooxmlInspect;
  window.odFileTypeAnalyze = fileTypeAnalyze;
  window.odVideoInspect = videoInspect;
  window.odQrDecode = qrDecode;
  window.odPgpRun = pgpRun;
  window.odBtcRun = btcRun;
  window.odOcrSearchRun = ocrSearchRun;
  window.odStegRun = stageRun;
  window.odSanctionsRun = sanctionsRun;
  window.odBundleRun = bundleRun;
  window.odFileTypeFile = fileTypeAnalyze;
  window.odStegFile = stageRun;
  window.odZipStore = zipStore;
  window.odStegDetectText = function (blob, channel) {
    return loadBitmap(blob, 1600).then(function (canvas) {
      var data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      var bits = [], counts = new Array(256).fill(0);
      for (var i = 0; i < data.length; i += 4) {
        var take = channel === 'r' ? [0] : channel === 'g' ? [1] : channel === 'b' ? [2] : [0, 1, 2];
        take.forEach(function (t) { var v = data[i + t]; counts[v]++; bits.push(v & 1); });
      }
      var bytesArr = [];
      for (var j = 0; j + 7 < bits.length; j += 8) { var v = 0; for (var k = 0; k < 8; k++) v = (v << 1) | bits[j + k]; bytesArr.push(v); }
      var text = '';
      bytesArr.forEach(function (b) { text += (b >= 32 && b < 127) || b === 10 || b === 13 || b === 9 ? String.fromCharCode(b) : ' '; });
      return { text: text, p: chiSquareP(counts), strings: (text.match(/[ -~]{8,}/g) || []).sort(function (a, b) { return b.length - a.length; }).slice(0, 8) };
    });
  };
})();
