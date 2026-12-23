/* v9.628+: Deep OSINT Lab – Tier 1
   EXIF GPS + map, reverse IP / reverse analytics, full DNS overview,
   local tech fingerprint, offline phone parsing, per-engine dork
   translation, page snapshots + watch alerts, local case similarity.
   Network calls use key-free endpoints and the configured CORS proxy. */
(function () {
  'use strict';

  var SNAP_KEY = 'hugin_deep_snapshots_v1';
  var WATCH_KEY = 'hugin_deep_watch_v1';
  var CASE_KEY = 'hugin_case_management_v1';
  var lastFocus = null;
  var JINA = 'https://r.jina.ai/';
  var PUBLIC_PROXIES = [
    'https://api.allorigins.win/raw?url=',
    'https://api.codetabs.com/v1/proxy?quest='
  ];
  var STOP = {
    the: 1, and: 1, for: 1, with: 1, from: 1, that: 1, this: 1, were: 1, was: 1,
    are: 1, has: 1, have: 1, had: 1, not: 1, but: 1, you: 1, your: 1, our: 1,
    its: 1, into: 1, about: 1, after: 1, before: 1, over: 1, under: 1, than: 1,
    them: 1, they: 1, their: 1, there: 1, these: 1, those: 1, will: 1, would: 1,
    can: 1, could: 1, should: 1, may: 1, might: 1, must: 1, all: 1, any: 1,
    new: 1, one: 1, two: 1, use: 1, used: 1, using: 1, also: 1, more: 1, most: 1
  };

  function $(id) { return document.getElementById(id); }
  function val(id) { var e = $(id); return e ? String(e.value || '').trim() : ''; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(m, k) { if (typeof window.odToast === 'function') window.odToast(m, k || 'success'); }
  function out(id, text) { var e = $(id); if (e) e.textContent = text == null ? '' : String(text); }
  function html(id, markup) { var e = $(id); if (e) e.innerHTML = markup == null ? '' : String(markup); }
  function bytes(n) { n = Number(n) || 0; return n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; }
  function nowIso() { return new Date().toISOString(); }
  function stamp() { return nowIso().replace('T', ' ').slice(0, 19) + 'Z'; }
  function cleanHost(v) {
    return String(v || '').trim().toLowerCase()
      .replace(/^[a-z]+:\/\//, '').replace(/^www\./, '')
      .split('/')[0].split('?')[0].split('#')[0]
      .replace(/:\d+$/, '').replace(/\.$/, '');
  }
  function asUrl(v) {
    var s = String(v || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    return 'https://' + s.replace(/^\/+/, '');
  }
  function isIp(v) {
    return /^(\d{1,3}\.){3}\d{1,3}$/.test(v) || /^[0-9a-f:]+$/i.test(v) && v.indexOf(':') >= 0;
  }
  function uniq(a) {
    var seen = {}, out = [];
    (a || []).forEach(function (x) { var k = String(x); if (!seen[k]) { seen[k] = 1; out.push(x); } });
    return out;
  }
  function proxyPrefix() { try { return ((document.getElementById('api-proxy-url') || {}).value || '').trim(); } catch (e) { return ''; } }
  function proxied(url, prefix) { return (prefix || '') + encodeURIComponent(url); }
  function fetchRaw(url, opts) {
    var f = (typeof window.odFetch === 'function') ? window.odFetch : fetch;
    var o = Object.assign({ cache: 'no-store' }, opts || {});
    if (!o.timeout) o.timeout = 22000;
    return f(url, o);
  }
  async function fetchTextSmart(url, opts) {
    var prefix = proxyPrefix();
    var base = opts || {};
    var tries = [];
    var isFile = false;
    try { isFile = location.protocol === 'file:'; } catch (e) { }
    if (prefix) tries.push({ url: proxied(url, prefix), via: 'configured proxy', opts: base });
    // From file:// every cross-origin fetch is a CORS request; try the
    // reader first so ordinary pages do not produce noisy failed requests.
    if (!isFile) tries.push({ url: url, via: 'direct', opts: base });
    // r.jina.ai is a key-free reader that can return the original HTML and
    // sends CORS headers, so it works from a file:// or localhost origin.
    tries.push({
      url: JINA + url,
      via: 'r.jina.ai reader',
      opts: Object.assign({}, base, {
        headers: Object.assign({}, base.headers || {}, { 'x-return-format': 'html' })
      })
    });
    if (isFile) tries.push({ url: url, via: 'direct', opts: base });
    PUBLIC_PROXIES.forEach(function (p) { tries.push({ url: p + encodeURIComponent(url), via: 'public proxy', opts: base }); });
    var last = null;
    for (var i = 0; i < tries.length; i++) {
      try {
        var o = Object.assign({}, tries[i].opts);
        o.timeout = Math.min(Number(o.timeout) || 15000, 15000);
        var r = await fetchRaw(tries[i].url, o);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        var t = await r.text();
        if (!t || !t.length) throw new Error('empty response');
        return { text: t, via: tries[i].via, url: tries[i].url };
      } catch (e) { last = e; }
    }
    throw new Error('Could not fetch page' + (last ? ' (' + last.message + ')' : '') + '. Add a CORS proxy under API & Proxy if the site blocks direct access.');
  }
  async function fetchJsonSmart(url, opts) {
    var prefix = proxyPrefix();
    var tries = [];
    tries.push({ url: url, via: 'direct' });
    if (prefix) tries.push({ url: proxied(url, prefix), via: 'configured proxy' });
    PUBLIC_PROXIES.forEach(function (p) { tries.push({ url: p + encodeURIComponent(url), via: 'public proxy' }); });
    var last = null;
    for (var i = 0; i < tries.length; i++) {
      try {
        var r = await fetchRaw(tries[i].url, opts);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        var t = await r.text();
        var j = JSON.parse(t);
        return { data: j, via: tries[i].via };
      } catch (e) { last = e; }
    }
    throw new Error('Lookup failed' + (last ? ' (' + last.message + ')' : ''));
  }
  function download(name, text, type) {
    try {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain' }));
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(a.href); } catch (e) { } }, 2500);
    } catch (e) { toast('Download failed', 'error'); }
  }
  function copyText(text) {
    var t = String(text == null ? '' : text);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(function () { toast('Copied', 'success'); }, function () { fallbackCopy(t); });
    } else fallbackCopy(t);
  }
  function fallbackCopy(t) {
    try {
      var ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('Copied', 'success');
    } catch (e) { toast('Copy failed', 'error'); }
  }
  function switchTab(id) {
    try {
      var li = document.querySelector('[onclick*="' + id + '"]');
      if (li && typeof window.odSwitchTab === 'function') window.odSwitchTab(id, li);
    } catch (e) { }
  }
  function switchCase(id) {
    try { if (typeof window.huginCaseReload === 'function') window.huginCaseReload(); } catch (e) { }
    try { if (typeof window.huginCaseSetActive === 'function') window.huginCaseSetActive(id); } catch (e) { }
    switchTab('case-tab');
    setTimeout(function () { try { if (typeof window.huginCaseRender === 'function') window.huginCaseRender(); } catch (e) { } }, 90);
  }
  function sha256Hex(text) {
    if (!(window.crypto && crypto.subtle)) return Promise.resolve('n/a');
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(text))).then(function (h) {
      return [].map.call(new Uint8Array(h), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    });
  }
  function readFile(file) {
    if (!file) throw new Error('Choose a file first');
    return file.arrayBuffer();
  }

  /* ---------------- DNS-over-HTTPS ---------------- */
  var DOH = ['https://dns.google/resolve?', 'https://cloudflare-dns.com/dns-query?'];
  var DNS_TYPES = {
    1: 'A', 2: 'NS', 5: 'CNAME', 6: 'SOA', 12: 'PTR', 15: 'MX', 16: 'TXT',
    28: 'AAAA', 33: 'SRV', 43: 'DS', 46: 'RRSIG', 48: 'DNSKEY', 257: 'CAA'
  };
  async function doh(name, type) {
    var q = 'name=' + encodeURIComponent(name) + '&type=' + encodeURIComponent(type) + '&do=1';
    var last = null;
    for (var i = 0; i < DOH.length; i++) {
      try {
        var r = await fetchJsonSmart(DOH[i] + q, { headers: { Accept: 'application/dns-json' }, timeout: 12000 });
        var j = r.data;
        if (j && (j.Status === 0 || j.Answer || j.Authority)) return { json: j, via: i === 0 ? 'Google DoH' : 'Cloudflare DoH' };
      } catch (e) { last = e; }
    }
    throw last || new Error('DNS lookup failed');
  }
  function answerList(j, type) {
    var all = [].concat(j.Answer || [], j.Authority || []);
    return all.filter(function (a) { return !type || a.type === type || DNS_TYPES[a.type] === type; });
  }
  function txtValue(a) {
    return String(a.data || '').replace(/^"/, '').replace(/"$/, '').replace(/"\s+"/g, '');
  }

  /* ---------------- 1. EXIF GPS ---------------- */
  function exifParse(u8) {
    if (typeof window.aiExifParse === 'function') return window.aiExifParse(u8);
    return null;
  }
  function parseGps(v) {
    var m = String(v || '').match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
    return m ? { lat: Number(m[1]), lon: Number(m[2]) } : null;
  }
  function clearExifMap() {
    var box = $('od-deep-exif-map');
    if (!box) return;
    if (box._odDeepMap) { try { box._odDeepMap.remove(); } catch (e) { } box._odDeepMap = null; }
    box.innerHTML = '';
    box.hidden = true;
  }
  function showExifMap(p) {
    var box = $('od-deep-exif-map');
    if (!box) return;
    clearExifMap();
    box.hidden = false;
    if (window.L && typeof window.L.map === 'function') {
      try {
        var map = window.L.map(box, { scrollWheelZoom: false }).setView([p.lat, p.lon], 13);
        window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap contributors'
        }).addTo(map);
        window.L.marker([p.lat, p.lon]).addTo(map).bindPopup(esc(p.lat.toFixed(5) + ', ' + p.lon.toFixed(5))).openPopup();
        box._odDeepMap = map;
        setTimeout(function () { try { map.invalidateSize(); } catch (e) { } }, 250);
        return;
      } catch (e) { }
    }
    box.innerHTML = '<a href="https://www.openstreetmap.org/?mlat=' + encodeURIComponent(p.lat) + '&mlon=' + encodeURIComponent(p.lon) + '#map=15/' + encodeURIComponent(p.lat) + '/' + encodeURIComponent(p.lon) + '" target="_blank" rel="noopener">Open map</a>';
  }
  async function exifRun(input) {
    var file = input && input.files && input.files[0];
    out('od-deep-exif-out', 'Reading image locally …');
    html('od-deep-exif-links', '');
    clearExifMap();
    try {
      var buf = await readFile(file);
      var ex = exifParse(new Uint8Array(buf));
      if (!ex) { out('od-deep-exif-out', 'No EXIF metadata found. Many social networks strip EXIF, and PNG/WebP often carry none.'); return; }
      var labels = { make: 'Camera make', model: 'Camera model', software: 'Software', dt: 'Date/time', artist: 'Artist', copyright: 'Copyright', iso: 'ISO', exp: 'Exposure', fnum: 'Aperture', gps: 'GPS' };
      var lines = ['File: ' + (file && file.name || 'image'), 'Size: ' + bytes(file && file.size), ''];
      Object.keys(labels).forEach(function (k) { if (ex[k] != null && ex[k] !== '') lines.push(labels[k] + ': ' + ex[k]); });
      out('od-deep-exif-out', lines.join('\n'));
      var p = parseGps(ex.gps);
      if (p) {
        showExifMap(p);
        html('od-deep-exif-links',
          '<button type="button" class="btn btn-secondary btn-sm" onclick="odDeepGeo(' + p.lat + ',' + p.lon + ')">Open in Geo tab</button> ' +
          '<a class="btn btn-secondary btn-sm" href="https://www.google.com/maps?q=' + encodeURIComponent(p.lat + ',' + p.lon) + '" target="_blank" rel="noopener">Google Maps</a> ' +
          '<a class="btn btn-secondary btn-sm" href="https://www.openstreetmap.org/?mlat=' + encodeURIComponent(p.lat) + '&mlon=' + encodeURIComponent(p.lon) + '#map=15/' + encodeURIComponent(p.lat) + '/' + encodeURIComponent(p.lon) + '" target="_blank" rel="noopener">OpenStreetMap</a> ' +
          '<button type="button" class="btn btn-secondary btn-sm" onclick="odDeepCopyText(\'geo:' + p.lat + ',' + p.lon + '\')">Copy geo: link</button> ' +
          '<button type="button" class="btn btn-secondary btn-sm" onclick="odDeepExifToCase(' + p.lat + ',' + p.lon + ')">Send GPS to case</button>');
      }
    } catch (e) { out('od-deep-exif-out', 'Could not read EXIF: ' + ((e && e.message) || e)); }
  }

  /* ---------------- 2. Reverse IP + reverse analytics ---------------- */
  async function resolveIps(host) {
    if (isIp(host)) return [host];
    var found = [];
    for (var i = 0; i < 2; i++) {
      var type = i === 0 ? 'A' : 'AAAA';
      try {
        var r = await doh(host, type);
        answerList(r.json, type).forEach(function (a) { if (a.data) found.push(String(a.data)); });
      } catch (e) { }
    }
    return uniq(found);
  }
  async function internetDb(ip) {
    try {
      var r = await fetchJsonSmart('https://internetdb.shodan.io/' + encodeURIComponent(ip), { timeout: 12000 });
      return r.data;
    } catch (e) { return null; }
  }
  async function hackerTarget(kind, q) {
    try {
      var r = await fetchTextSmart('https://api.hackertarget.com/' + kind + '/?q=' + encodeURIComponent(q), { timeout: 15000 });
      var t = String(r.text || '').trim();
      if (/error|API count exceeded|no records/i.test(t) && !/\n/.test(t)) return { error: t, via: r.via };
      return { text: t, via: r.via };
    } catch (e) { return { error: (e && e.message) || String(e) }; }
  }
  function analyticsIds(htmlText) {
    var s = String(htmlText || '');
    var rules = [
      [/\bUA-\d{4,12}-\d{1,4}\b/g, 'Google Analytics (Universal)'],
      [/\bG-[A-Z0-9]{6,14}\b/g, 'Google Analytics 4'],
      [/\bGTM-[A-Z0-9]{4,12}\b/g, 'Google Tag Manager'],
      [/\bGT-[A-Z0-9]{6,14}\b/g, 'Google Tag'],
      [/\bAW-\d{6,14}\b/g, 'Google Ads'],
      [/\bDC-\d{6,14}\b/g, 'Google Floodlight'],
      [/\bca-pub-\d{10,22}\b/g, 'Google AdSense'],
      [/\bpub-\d{10,22}\b/g, 'Google AdSense'],
      [/\bMC-\d{6,14}\b/g, 'Mailchimp']
    ];
    var found = [], seen = {};
    rules.forEach(function (r) {
      var m; while ((m = r[0].exec(s)) !== null) {
        var v = m[0];
        if (!seen[v]) { seen[v] = 1; found.push({ value: v, type: r[1] }); }
      }
    });
    var services = [
      ['googletagmanager.com', 'Google Tag Manager'],
      ['google-analytics.com', 'Google Analytics'],
      ['doubleclick.net', 'Google Ads / DoubleClick'],
      ['connect.facebook.net', 'Meta Pixel'],
      ['hotjar.com', 'Hotjar'],
      ['clarity.ms', 'Microsoft Clarity'],
      ['matomo.js', 'Matomo'],
      ['plausible.io', 'Plausible'],
      ['umami.is', 'Umami'],
      ['segment.com', 'Segment'],
      ['mixpanel.com', 'Mixpanel'],
      ['amplitude.com', 'Amplitude'],
      ['hs-scripts.com', 'HubSpot'],
      ['intercom.io', 'Intercom']
    ];
    var svc = services.filter(function (x) { return s.indexOf(x[0]) >= 0; }).map(function (x) { return x[1]; });
    return { ids: found, services: uniq(svc) };
  }
  async function reverseRun() {
    var raw = val('od-deep-rev-input');
    if (!raw) { out('od-deep-rev-out', 'Enter a domain or IP address.'); return; }
    var host = cleanHost(raw);
    out('od-deep-rev-out', 'Resolving ' + host + ' …');
    var lines = ['Reverse IP / analytics for ' + host, ''];
    try {
      var ips = await resolveIps(host);
      if (!ips.length) lines.push('No A/AAAA records found.');
      lines.push('Addresses: ' + (ips.join(', ') || '(none)'));
      for (var i = 0; i < ips.length; i++) {
        var ip = ips[i];
        lines.push('');
        lines.push('— ' + ip + ' —');
        var db = await internetDb(ip);
        if (db) {
          if (db.hostnames && db.hostnames.length) lines.push('Hostnames: ' + db.hostnames.join(', '));
          if (db.ports && db.ports.length) lines.push('Open ports: ' + db.ports.join(', '));
          if (db.tags && db.tags.length) lines.push('Tags: ' + db.tags.join(', '));
          if (db.cpes && db.cpes.length) lines.push('CPEs: ' + db.cpes.slice(0, 20).join(', '));
          if (db.vulns && db.vulns.length) lines.push('Known CVEs: ' + db.vulns.slice(0, 30).join(', '));
        } else lines.push('InternetDB: no data (or lookup failed).');
        var rev = await hackerTarget('reverseiplookup', ip);
        if (rev.text) {
          var hosts = rev.text.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
          lines.push('Reverse IP hostnames (' + hosts.length + ', via HackerTarget):');
          hosts.slice(0, 80).forEach(function (h) { lines.push('  ' + h); });
          if (hosts.length > 80) lines.push('  … ' + (hosts.length - 80) + ' more');
        } else if (rev.error) lines.push('Reverse IP: ' + rev.error);
      }
      lines.push('');
      lines.push('Reverse analytics:');
      var page = null;
      try { page = await fetchTextSmart(asUrl(host), { timeout: 20000 }); } catch (e) { page = null; }
      if (page) {
        var a = analyticsIds(page.text);
        if (a.ids.length) {
          a.ids.forEach(function (x) { lines.push('  ' + x.type + ': ' + x.value); });
        } else lines.push('  No common analytics/tag IDs found in the HTML.');
        if (a.services.length) lines.push('  Detected analytics/tag services: ' + a.services.join(', '));
        var lookup = a.ids.filter(function (x) { return /^(UA-|G-|GTM-)/.test(x.value); }).slice(0, 2);
        for (var k = 0; k < lookup.length; k++) {
          var id = lookup[k].value;
          var hit = await hackerTarget('analyticslookup', id);
          if (hit.text) {
            var sites = hit.text.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
            lines.push('  Reverse lookup for ' + id + ' (' + sites.length + '):');
            sites.slice(0, 50).forEach(function (s) { lines.push('    ' + s); });
          } else if (hit.error) lines.push('  Reverse lookup for ' + id + ': ' + hit.error);
        }
      } else lines.push('  Could not fetch homepage HTML (CORS or network). Add a CORS proxy under API & Proxy.');
      lines.push('');
      lines.push('Note: HackerTarget is a free service with a daily request limit. InternetDB is key-free.');
      out('od-deep-rev-out', lines.join('\n'));
      var d = cleanHost(host);
      html('od-deep-rev-links',
        '<a class="btn btn-secondary btn-sm" href="https://www.shodan.io/host/' + encodeURIComponent(ips[0] || host) + '" target="_blank" rel="noopener">Shodan</a> ' +
        '<a class="btn btn-secondary btn-sm" href="https://www.criminalip.io/asset/search?query=' + encodeURIComponent(ips[0] || host) + '" target="_blank" rel="noopener">Criminal IP</a> ' +
        '<a class="btn btn-secondary btn-sm" href="https://builtwith.com/' + encodeURIComponent(d) + '" target="_blank" rel="noopener">BuiltWith</a> ' +
        '<a class="btn btn-secondary btn-sm" href="https://publicwww.com/websites/' + encodeURIComponent(d) + '/" target="_blank" rel="noopener">PublicWWW</a> ' +
        '<a class="btn btn-secondary btn-sm" href="https://www.similarweb.com/website/' + encodeURIComponent(d) + '/" target="_blank" rel="noopener">Similarweb</a>');
    } catch (e) { out('od-deep-rev-out', 'Reverse lookup failed: ' + ((e && e.message) || e)); }
  }

  /* ---------------- 3. Full DNS overview ---------------- */
  function flatAnswers(j, type) {
    var list = answerList(j, type);
    return list.map(function (a) {
      var v = type === 'TXT' ? txtValue(a) : String(a.data || '');
      return { name: a.name || '', ttl: a.TTL || a.ttl || '', type: DNS_TYPES[a.type] || type, data: v };
    });
  }
  async function dnsRun() {
    var domain = cleanHost(val('od-deep-dns-input'));
    if (!domain || domain.indexOf('.') < 0) { out('od-deep-dns-out', 'Enter a domain such as example.com'); return; }
    var selectors = (val('od-deep-dns-selectors') || 'default,google,selector1,selector2').split(/[,\s]+/).filter(Boolean);
    out('od-deep-dns-out', 'Querying DNS records for ' + domain + ' …');
    var tasks = [
      ['A', domain], ['AAAA', domain], ['CNAME', domain], ['MX', domain], ['NS', domain],
      ['SOA', domain], ['TXT', domain], ['CAA', domain], ['DS', domain], ['DNSKEY', domain],
      ['TXT', '_dmarc.' + domain], ['TXT', '_mta-sts.' + domain], ['TXT', '_smtp._tls.' + domain],
      ['TXT', 'default._bimi.' + domain], ['TXT', '_domainkey.' + domain]
    ];
    selectors.slice(0, 8).forEach(function (s) { tasks.push(['TXT', s + '._domainkey.' + domain]); });
    var results = [], used = {};
    var i = 0;
    async function worker() {
      while (i < tasks.length) {
        var idx = i++;
        try {
          var r = await doh(tasks[idx][1], tasks[idx][0]);
          used[r.via] = 1;
          results[idx] = { name: tasks[idx][1], type: tasks[idx][0], rows: flatAnswers(r.json, tasks[idx][0]), ad: !!(r.json && r.json.AD) };
        } catch (e) {
          results[idx] = { name: tasks[idx][1], type: tasks[idx][0], rows: [], error: (e && e.message) || 'lookup failed' };
        }
      }
    }
    await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
    var lines = ['DNS overview for ' + domain, 'Resolver: ' + (Object.keys(used).join(' + ') || 'DoH'), ''];
    var ad = results.some(function (x) { return x && x.ad; });
    lines.push('DNSSEC validated (AD flag): ' + (ad ? 'yes' : 'no/unavailable'));
    lines.push('');
    results.forEach(function (r) {
      if (!r) return;
      var label = r.name === domain ? r.type : r.type + ' @ ' + r.name;
      lines.push(label + ' (' + r.rows.length + ')');
      if (r.error && !r.rows.length) lines.push('  lookup failed: ' + r.error);
      else if (!r.rows.length) lines.push('  (no record)');
      else r.rows.forEach(function (a) {
        lines.push('  ' + a.data + (a.ttl ? '  [TTL ' + a.ttl + ']' : '') + (a.name && a.name !== r.name ? '  (' + a.name + ')' : ''));
      });
      lines.push('');
    });
    lines.push('Tip: DMARC, MTA-STS, TLS-RPT and BIMI are read as TXT records on their well-known names.');
    out('od-deep-dns-out', lines.join('\n'));
    html('od-deep-dns-links',
      '<a class="btn btn-secondary btn-sm" href="https://dnsviz.net/d/' + encodeURIComponent(domain) + '/dnssec/" target="_blank" rel="noopener">DNSViz</a> ' +
      '<a class="btn btn-secondary btn-sm" href="https://mxtoolbox.com/SuperTool.aspx?action=mx%3a' + encodeURIComponent(domain) + '" target="_blank" rel="noopener">MXToolbox</a> ' +
      '<a class="btn btn-secondary btn-sm" href="https://www.whatsmydns.net/#A/' + encodeURIComponent(domain) + '" target="_blank" rel="noopener">WhatsMyDNS</a>');
    window.__odDeepDns = { domain: domain, results: results, at: nowIso() };
  }

  /* ---------------- 4. Tech fingerprint ---------------- */
  var TECH_RULES = [
    { n: 'WordPress', c: 'CMS', re: /wp-content\/|wp-includes\/|wp-json\//i },
    { n: 'Drupal', c: 'CMS', re: /Drupal\.settings|sites\/default\/files|X-Generator:\s*Drupal/i },
    { n: 'Joomla', c: 'CMS', re: /\/media\/system\/js\/|option=com_/i },
    { n: 'Shopify', c: 'Platform', re: /cdn\.shopify\.com|Shopify\.theme|shopify-section/i },
    { n: 'Wix', c: 'Platform', re: /wixstatic\.com|wix\.com\/|wix-code/i },
    { n: 'Squarespace', c: 'Platform', re: /squarespace\.com|static1\.squarespace/i },
    { n: 'Webflow', c: 'Platform', re: /webflow\.com|data-wf-page/i },
    { n: 'Next.js', c: 'Framework', re: /__NEXT_DATA__|_next\/static\//i },
    { n: 'Nuxt', c: 'Framework', re: /__NUXT__|_nuxt\//i },
    { n: 'React', c: 'JavaScript', re: /react(?:-dom)?[.\-/]|data-reactroot|__REACT_DEVTOOLS/i },
    { n: 'Vue.js', c: 'JavaScript', re: /vue(?:\.min)?\.js|data-v-[a-f0-9]{6,}|__VUE__/i },
    { n: 'Angular', c: 'JavaScript', re: /ng-version|angular(?:\.min)?\.js|ng-app=/i },
    { n: 'Svelte', c: 'JavaScript', re: /svelte-[a-z0-9]|__svelte/i },
    { n: 'jQuery', c: 'JavaScript', re: /jquery(?:-[\d.]+)?(?:\.min)?\.js/i },
    { n: 'Bootstrap', c: 'CSS', re: /bootstrap(?:\.min)?\.(?:css|js)|bootstrap@/i },
    { n: 'Tailwind CSS', c: 'CSS', re: /tailwind(?:\.min)?\.css|tailwindcss/i },
    { n: 'Google Analytics', c: 'Analytics', re: /googletagmanager\.com\/gtag|google-analytics\.com|\bUA-\d{4,12}-\d{1,4}\b|\bG-[A-Z0-9]{6,14}\b/ },
    { n: 'Google Tag Manager', c: 'Tag manager', re: /googletagmanager\.com\/gtm|\bGTM-[A-Z0-9]{4,12}\b/ },
    { n: 'Meta Pixel', c: 'Advertising', re: /connect\.facebook\.net|fbq\s*\(/i },
    { n: 'Hotjar', c: 'Analytics', re: /hotjar\.com|hj\s*\(/i },
    { n: 'Microsoft Clarity', c: 'Analytics', re: /clarity\.ms/i },
    { n: 'Matomo', c: 'Analytics', re: /matomo\.js|piwik\.js/i },
    { n: 'Plausible', c: 'Analytics', re: /plausible\.io/i },
    { n: 'Umami', c: 'Analytics', re: /umami\.is|data-website-id/i },
    { n: 'Segment', c: 'Analytics', re: /segment\.com\/analytics|analytics\.js/i },
    { n: 'Mixpanel', c: 'Analytics', re: /mixpanel\.com|mixpanel\.init/i },
    { n: 'Amplitude', c: 'Analytics', re: /amplitude\.com|amplitude\.getInstance/i },
    { n: 'HubSpot', c: 'Marketing', re: /hs-scripts\.com|hubspot\.com/i },
    { n: 'Intercom', c: 'Support', re: /intercom\.io|intercomSettings/i },
    { n: 'Zendesk', c: 'Support', re: /zendesk\.com|zE\s*\(/i },
    { n: 'Cloudflare', c: 'CDN', re: /cdnjs\.cloudflare\.com|cf-ray|cloudflare/i },
    { n: 'CloudFront', c: 'CDN', re: /cloudfront\.net|x-amz-cf-id/i },
    { n: 'Fastly', c: 'CDN', re: /fastly\.net|x-served-by/i },
    { n: 'Akamai', c: 'CDN', re: /akamaihd\.net|x-akamai/i },
    { n: 'Netlify', c: 'Hosting', re: /netlify\.com|x-nf-request-id/i },
    { n: 'Vercel', c: 'Hosting', re: /vercel\.com|x-vercel-id|__NEXT_DATA__/i },
    { n: 'GitHub Pages', c: 'Hosting', re: /github\.io|github\.com\/.*\/pages/i },
    { n: 'nginx', c: 'Web server', re: /^nginx/i, h: 'server' },
    { n: 'Apache', c: 'Web server', re: /^apache/i, h: 'server' },
    { n: 'Microsoft IIS', c: 'Web server', re: /^microsoft-iis/i, h: 'server' },
    { n: 'LiteSpeed', c: 'Web server', re: /litespeed/i, h: 'server' },
    { n: 'PHP', c: 'Language', re: /x-powered-by:\s*php|\.php(?:[?"']|$)/i },
    { n: 'ASP.NET', c: 'Language', re: /x-powered-by:\s*asp\.net|x-aspnet-version/i },
    { n: 'Django', c: 'Framework', re: /csrfmiddlewaretoken|django/i },
    { n: 'Rails', c: 'Framework', re: /csrf-token.*rails|action_dispatch/i },
    { n: 'Laravel', c: 'Framework', re: /laravel_session|XSRF-TOKEN/i }
  ];
  async function techRun() {
    var input = val('od-deep-tech-input');
    if (!input) { out('od-deep-tech-out', 'Enter a URL or domain.'); return; }
    var url = asUrl(input);
    out('od-deep-tech-out', 'Fetching ' + url + ' …');
    var page = null, headers = {}, lines = ['Tech fingerprint for ' + url, ''];
    try {
      page = await fetchTextSmart(url, { headers: { Accept: 'text/html,application/xhtml+xml' }, timeout: 22000 });
    } catch (e) {
      lines.push('HTML fetch failed: ' + ((e && e.message) || e));
    }
    try {
      var mic = await fetchJsonSmart('https://api.microlink.io/?url=' + encodeURIComponent(url) + '&meta=false', { timeout: 15000 });
      var j = mic.data || {};
      var h = j.headers || (j.data && j.data.headers) || null;
      if (h && typeof h === 'object') Object.keys(h).forEach(function (k) { headers[String(k).toLowerCase()] = h[k]; });
    } catch (e) { }
    var blob = (page ? page.text : '') + '\n' + Object.keys(headers).map(function (k) { return k + ': ' + headers[k]; }).join('\n');
    var found = [];
    TECH_RULES.forEach(function (r) {
      var text = r.h ? String(headers[r.h] || '') : blob;
      if (r.re.test(text)) found.push({ name: r.n, cat: r.c });
    });
    var gen = (page ? page.text : '').match(/<meta[^>]+name=["']generator["'][^>]+content=["']([^"']+)["']/i);
    if (gen && gen[1]) found.unshift({ name: 'Generator: ' + gen[1], cat: 'Meta' });
    var title = (page ? page.text : '').match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (title && title[1]) lines.push('Title: ' + title[1].replace(/\s+/g, ' ').trim());
    if (headers.server) lines.push('Server header: ' + headers.server);
    if (headers['x-powered-by']) lines.push('X-Powered-By: ' + headers['x-powered-by']);
    lines.push('Fetched via: ' + (page ? page.via : 'headers only'));
    lines.push('');
    if (!found.length) lines.push('No known technologies matched. The site may be static, obfuscated, or behind a proxy.');
    else {
      var groups = {};
      found.forEach(function (f) { (groups[f.cat] = groups[f.cat] || []).push(f.name); });
      Object.keys(groups).sort().forEach(function (g) {
        lines.push(g + ':');
        uniq(groups[g]).forEach(function (n) { lines.push('  · ' + n); });
      });
    }
    lines.push('');
    lines.push('Local signature match only – not a full Wappalyzer database. Header access is limited by CORS.');
    out('od-deep-tech-out', lines.join('\n'));
    window.__odDeepTech = { url: url, found: found, at: nowIso() };
  }

  /* ---------------- 5. Offline phone parser ---------------- */
  var PHONE_COUNTRIES = [
    { c: '1', iso: 'US/CA', name: 'United States / Canada', n: [10], mobile: /^[2-9]\d{2}[2-9]\d{6}$/, fixed: /^[2-9]\d{2}[2-9]\d{6}$/, note: 'NANP: mobile and fixed share the same numbering plan.' },
    { c: '7', iso: 'RU/KZ', name: 'Russia / Kazakhstan', n: [10], mobile: /^9\d{9}$/, fixed: /^[3-8]\d{9}$/ },
    { c: '20', iso: 'EG', name: 'Egypt', n: [10], mobile: /^1[0-2]\d{8}$/, fixed: /^[2-8]\d{8}$/ },
    { c: '27', iso: 'ZA', name: 'South Africa', n: [9], mobile: /^[6-8]\d{8}$/, fixed: /^[1-5]\d{8}$/ },
    { c: '30', iso: 'GR', name: 'Greece', n: [10], mobile: /^69\d{8}$/, fixed: /^2\d{9}$/ },
    { c: '31', iso: 'NL', name: 'Netherlands', n: [9], mobile: /^6\d{8}$/, fixed: /^(1[0-9]|2[0-9]|3[0-9]|4[0-9]|5[0-9]|7[0-9]|8[0-9])\d{7}$/ },
    { c: '32', iso: 'BE', name: 'Belgium', n: [9], mobile: /^4\d{8}$/, fixed: /^[1-3]\d{7,8}$/ },
    { c: '33', iso: 'FR', name: 'France', n: [9], mobile: /^[67]\d{8}$/, fixed: /^[1-5]\d{8}$/ },
    { c: '34', iso: 'ES', name: 'Spain', n: [9], mobile: /^[67]\d{8}$/, fixed: /^[89]\d{8}$/ },
    { c: '36', iso: 'HU', name: 'Hungary', n: [9], mobile: /^[23]\d{8}$/, fixed: /^[1-9]\d{8}$/ },
    { c: '39', iso: 'IT', name: 'Italy', n: [9, 10], mobile: /^3\d{8,9}$/, fixed: /^0\d{8,9}$/ },
    { c: '40', iso: 'RO', name: 'Romania', n: [9], mobile: /^7\d{8}$/, fixed: /^[2-3]\d{8}$/ },
    { c: '41', iso: 'CH', name: 'Switzerland', n: [9], mobile: /^7[5-9]\d{7}$/, fixed: /^[1-6]\d{8}$/ },
    { c: '43', iso: 'AT', name: 'Austria', n: [10], mobile: /^6[5-9]\d{8}$/, fixed: /^[1-5]\d{9}$/ },
    { c: '44', iso: 'GB', name: 'United Kingdom', n: [10], mobile: /^7\d{9}$/, fixed: /^[1-3]\d{8,9}$/, note: 'UK mobile numbers start with 7.' },
    { c: '45', iso: 'DK', name: 'Denmark', n: [8], mobile: /^[2-5]\d{7}$/, fixed: /^[6-9]\d{7}$/, note: 'Denmark: 8 digits; mobile numbers commonly start with 2–5.' },
    { c: '46', iso: 'SE', name: 'Sweden', n: [9], mobile: /^7[02369]\d{7}$/, fixed: /^[1-9]\d{7,8}$/, note: 'Swedish mobile numbers start with 70, 72, 73, 76 or 79.' },
    { c: '47', iso: 'NO', name: 'Norway', n: [8], mobile: /^[49]\d{7}$/, fixed: /^[23567]\d{7}$/ },
    { c: '48', iso: 'PL', name: 'Poland', n: [9], mobile: /^[5-8]\d{8}$/, fixed: /^[1-4]\d{8}$/ },
    { c: '49', iso: 'DE', name: 'Germany', n: [10, 11], mobile: /^1[5-7]\d{8,9}$/, fixed: /^[2-9]\d{8,10}$/ },
    { c: '51', iso: 'PE', name: 'Peru', n: [9], mobile: /^9\d{8}$/, fixed: /^[1-8]\d{8}$/ },
    { c: '52', iso: 'MX', name: 'Mexico', n: [10], mobile: /^1?\d{10}$/, fixed: /^\d{10}$/ },
    { c: '54', iso: 'AR', name: 'Argentina', n: [10], mobile: /^9\d{10}$/, fixed: /^[1-8]\d{9}$/ },
    { c: '55', iso: 'BR', name: 'Brazil', n: [10, 11], mobile: /^[6-9]\d{9,10}$/, fixed: /^[1-5]\d{9}$/ },
    { c: '56', iso: 'CL', name: 'Chile', n: [9], mobile: /^9\d{8}$/, fixed: /^[2-8]\d{8}$/ },
    { c: '57', iso: 'CO', name: 'Colombia', n: [10], mobile: /^3\d{9}$/, fixed: /^[1-8]\d{9}$/ },
    { c: '60', iso: 'MY', name: 'Malaysia', n: [9, 10], mobile: /^1\d{8,9}$/, fixed: /^[3-9]\d{7,8}$/ },
    { c: '61', iso: 'AU', name: 'Australia', n: [9], mobile: /^4\d{8}$/, fixed: /^[2-8]\d{8}$/ },
    { c: '62', iso: 'ID', name: 'Indonesia', n: [9, 10, 11], mobile: /^8\d{8,10}$/, fixed: /^[2-7]\d{7,10}$/ },
    { c: '63', iso: 'PH', name: 'Philippines', n: [10], mobile: /^9\d{9}$/, fixed: /^[2-8]\d{9}$/ },
    { c: '64', iso: 'NZ', name: 'New Zealand', n: [8, 9], mobile: /^2\d{7,8}$/, fixed: /^[3-9]\d{7,8}$/ },
    { c: '65', iso: 'SG', name: 'Singapore', n: [8], mobile: /^[89]\d{7}$/, fixed: /^6\d{7}$/ },
    { c: '66', iso: 'TH', name: 'Thailand', n: [9], mobile: /^[689]\d{8}$/, fixed: /^2\d{8}$/ },
    { c: '81', iso: 'JP', name: 'Japan', n: [10], mobile: /^[789]0\d{8}$/, fixed: /^[1-6]\d{9}$/ },
    { c: '82', iso: 'KR', name: 'South Korea', n: [9, 10], mobile: /^1[0-9]\d{7,8}$/, fixed: /^[2-6]\d{7,8}$/ },
    { c: '84', iso: 'VN', name: 'Vietnam', n: [9], mobile: /^[35789]\d{8}$/, fixed: /^2\d{9}$/ },
    { c: '86', iso: 'CN', name: 'China', n: [11], mobile: /^1[3-9]\d{9}$/, fixed: /^0\d{9,11}$/ },
    { c: '90', iso: 'TR', name: 'Turkey', n: [10], mobile: /^5\d{9}$/, fixed: /^[2-4]\d{9}$/ },
    { c: '91', iso: 'IN', name: 'India', n: [10], mobile: /^[6-9]\d{9}$/, fixed: /^[1-5]\d{9}$/ },
    { c: '92', iso: 'PK', name: 'Pakistan', n: [10], mobile: /^3\d{9}$/, fixed: /^[2-9]\d{9}$/ },
    { c: '351', iso: 'PT', name: 'Portugal', n: [9], mobile: /^9[1236]\d{7}$/, fixed: /^2\d{8}$/ },
    { c: '353', iso: 'IE', name: 'Ireland', n: [9], mobile: /^8[3-9]\d{7}$/, fixed: /^[1-7]\d{7,8}$/ },
    { c: '358', iso: 'FI', name: 'Finland', n: [9, 10], mobile: /^4[0-9]\d{6,8}$/, fixed: /^[1-3]\d{7,9}$/ },
    { c: '380', iso: 'UA', name: 'Ukraine', n: [9], mobile: /^[3-9]\d{8}$/, fixed: /^[1-2]\d{8}$/ },
    { c: '852', iso: 'HK', name: 'Hong Kong', n: [8], mobile: /^[4-9]\d{7}$/, fixed: /^[2-3]\d{7}$/ },
    { c: '886', iso: 'TW', name: 'Taiwan', n: [9], mobile: /^9\d{8}$/, fixed: /^[2-8]\d{8}$/ },
    { c: '971', iso: 'AE', name: 'United Arab Emirates', n: [9], mobile: /^5\d{8}$/, fixed: /^[2-7]\d{8}$/ },
    { c: '972', iso: 'IL', name: 'Israel', n: [9], mobile: /^5\d{8}$/, fixed: /^[2-4]\d{8}$/ }
  ].sort(function (a, b) { return b.c.length - a.c.length; });

  function phoneParse(raw, region) {
    var s = String(raw || '').trim();
    if (!s) return null;
    var plus = false;
    s = s.replace(/[^\d+]/g, '');
    if (s.indexOf('00') === 0) { s = '+' + s.slice(2); }
    if (s.charAt(0) === '+') { plus = true; s = s.slice(1); }
    var digits = s.replace(/\D/g, '');
    if (!digits) return null;
    var country = null, nsn = digits, byIso = null;
    if (plus) {
      for (var i = 0; i < PHONE_COUNTRIES.length; i++) {
        var c = PHONE_COUNTRIES[i];
        if (digits.indexOf(c.c) === 0) { country = c; nsn = digits.slice(c.c.length); break; }
      }
    } else if (region) {
      byIso = PHONE_COUNTRIES.filter(function (x) { return x.iso.indexOf(region) >= 0; })[0] || null;
      if (byIso) { country = byIso; nsn = digits; if (nsn.indexOf(byIso.c) === 0 && nsn.length > byIso.n[0]) nsn = nsn.slice(byIso.c.length); }
    }
    if (!country) {
      // Infer from length and strong mobile prefixes when no country was supplied.
      var candidates = PHONE_COUNTRIES.filter(function (x) { return x.n.indexOf(digits.length) >= 0; });
      if (candidates.length === 1) { country = candidates[0]; nsn = digits; }
      else {
        var mobileHit = candidates.filter(function (x) { return x.mobile.test(digits); });
        if (mobileHit.length === 1) { country = mobileHit[0]; nsn = digits; }
      }
    }
    var type = 'unknown', matched = '';
    if (country) {
      if (country.mobile.test(nsn)) { type = 'mobile'; matched = 'mobile prefix'; }
      else if (country.fixed.test(nsn)) { type = 'fixed'; matched = 'fixed-line range'; }
      else if (country.n.indexOf(nsn.length) < 0) type = 'invalid-length';
      else type = 'unknown-prefix';
    } else type = 'unknown-country';
    return { raw: raw, e164: country ? '+' + country.c + nsn : '+' + digits, country: country, nsn: nsn, type: type, matched: matched, digits: digits };
  }
  function phoneRun() {
    var raw = val('od-deep-phone-input');
    var region = val('od-deep-phone-region');
    var r = phoneParse(raw, region);
    if (!r) { out('od-deep-phone-out', 'Enter a phone number.'); return; }
    var lines = [
      'Input: ' + r.raw,
      'Parsed digits: ' + r.digits,
      'E.164 (best effort): ' + r.e164,
      'Country: ' + (r.country ? r.country.name + ' (' + r.country.iso + ', +' + r.country.c + ')' : 'not identified'),
      'National number: ' + r.nsn,
      'Type (heuristic): ' + r.type + (r.matched ? ' · ' + r.matched : ''),
      'Length: ' + r.nsn.length + ' digits' + (r.country ? ' (expected ' + r.country.n.join('/') + ')' : '')
    ];
    if (r.country && r.country.note) lines.push('Note: ' + r.country.note);
    lines.push('');
    lines.push('Carrier: cannot be resolved reliably offline because of number portability. Use the links below for a live lookup.');
    lines.push('This is a lightweight offline heuristic – not libphonenumber.');
    out('od-deep-phone-out', lines.join('\n'));
    var cc = r.country ? r.country.iso.slice(0, 2).toLowerCase() : '';
    var q = encodeURIComponent(r.e164.replace(/^\+/, ''));
    html('od-deep-phone-links',
      '<a class="btn btn-secondary btn-sm" href="https://www.truecaller.com/search/' + encodeURIComponent(cc) + '/' + q + '" target="_blank" rel="noopener">Truecaller</a> ' +
      '<a class="btn btn-secondary btn-sm" href="https://www.google.com/search?q=' + encodeURIComponent('"' + r.e164 + '"') + '" target="_blank" rel="noopener">Google</a> ' +
      '<a class="btn btn-secondary btn-sm" href="https://sync.me/search/?number=' + q + '" target="_blank" rel="noopener">Sync.me</a> ' +
      '<a class="btn btn-secondary btn-sm" href="https://www.phoneinfoga.org/" target="_blank" rel="noopener">PhoneInfoga</a>');
  }

  /* ---------------- 6. Dork translation ---------------- */
  function translateDork(q, engine) {
    var s = String(q || '').trim();
    if (!s) return s;
    function rep(name, to) {
      s = s.replace(new RegExp('(^|\\s)' + name + '\\s*:', 'gi'), function (m, pre) { return to ? pre + to + ':' : pre; });
    }
    if (engine === 'google') { rep('ext', 'filetype'); rep('mime', 'filetype'); }
    else if (engine === 'bing') { rep('ext', 'filetype'); rep('mime', 'filetype'); }
    else if (engine === 'duckduckgo') { rep('ext', 'filetype'); rep('mime', 'filetype'); rep('inbody', 'inurl'); }
    else if (engine === 'yandex') {
      rep('filetype', 'mime'); rep('ext', 'mime');
      rep('intitle', 'title'); rep('allintitle', 'title');
      rep('inurl', 'url'); rep('allinurl', 'url');
      rep('inbody', 'intext'); rep('intext', 'intext');
    } else if (engine === 'baidu') {
      rep('ext', 'filetype'); rep('mime', 'filetype');
      rep('inbody', 'intext');
    }
    return s;
  }
  function engineUrl(engine, q) {
    try { if (typeof window.buildEngineUrl === 'function') { var u = window.buildEngineUrl(engine, q); if (u) return u; } } catch (e) { }
    var map = { google: 'https://www.google.com/search?q=', bing: 'https://www.bing.com/search?q=', yandex: 'https://yandex.com/search/?text=', duckduckgo: 'https://duckduckgo.com/?q=', baidu: 'https://www.baidu.com/s?wd=' };
    return (map[engine] || map.google) + encodeURIComponent(q);
  }
  function dorkRun() {
    var q = val('od-deep-dork-input');
    if (!q) { out('od-deep-dork-out', 'Enter a Google-style dork, for example: site:example.com filetype:pdf "annual report"'); return; }
    var engines = [
      ['google', 'Google'], ['bing', 'Bing'], ['yandex', 'Yandex'], ['duckduckgo', 'DuckDuckGo'], ['baidu', 'Baidu']
    ];
    var lines = ['Dork translation', 'Input: ' + q, ''];
    var links = '';
    engines.forEach(function (e) {
      var tq = translateDork(q, e[0]);
      lines.push(e[1] + ':');
      lines.push('  ' + tq);
      lines.push('  ' + engineUrl(e[0], tq));
      lines.push('');
      links += '<a class="btn btn-secondary btn-sm" href="' + esc(engineUrl(e[0], tq)) + '" target="_blank" rel="noopener">Open ' + esc(e[1]) + '</a> ';
    });
    lines.push('Operators are translated where the target engine uses a different name. Unsupported operators are left in place and may be ignored by that engine.');
    out('od-deep-dork-out', lines.join('\n'));
    html('od-deep-dork-links', links);
  }

  /* ---------------- 7. Snapshots + archive ---------------- */
  function loadSnapshots() {
    try { var o = JSON.parse(localStorage.getItem(SNAP_KEY) || '{}'); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; }
  }
  function saveSnapshots(o) {
    try {
      localStorage.setItem(SNAP_KEY, JSON.stringify(o));
      return true;
    } catch (e) {
      // Trim aggressively and retry once.
      try {
        Object.keys(o).forEach(function (u) { o[u] = (o[u] || []).slice(0, 2).map(function (s) { s.text = String(s.text || '').slice(0, 40000); return s; }); });
        localStorage.setItem(SNAP_KEY, JSON.stringify(o));
        return true;
      } catch (e2) { toast('Snapshot storage is full – export and delete older snapshots.', 'warn'); return false; }
    }
  }
  async function captureSnapshot(url, opts) {
    var target = asUrl(url);
    var page = await fetchTextSmart(target, { headers: { Accept: 'text/html,application/xhtml+xml' }, timeout: 25000 });
    var h = await sha256Hex(page.text);
    var rec = {
      url: target,
      capturedAt: nowIso(),
      sha256: h,
      size: page.text.length,
      via: page.via,
      text: page.text.slice(0, 220000)
    };
    var db = loadSnapshots();
    db[target] = [rec].concat(db[target] || []).slice(0, 8);
    rec.stored = saveSnapshots(db);
    return rec;
  }
  function diffLines(aStr, bStr) {
    // Minified HTML often has almost no newlines. Break it at tag boundaries
    // so a snapshot diff highlights individual elements instead of one line.
    function lines(s) {
      return String(s || '').replace(/>\s*</g, '>\n<').split(/\r?\n/).slice(0, 700);
    }
    var a = lines(aStr);
    var b = lines(bStr);
    var n = a.length, m = b.length, dp = [], i, j;
    for (i = 0; i <= n; i++) { dp[i] = new Array(m + 1).fill(0); }
    for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    var rows = []; i = 0; j = 0;
    while (i < n && j < m) {
      if (a[i] === b[j]) { rows.push({ t: 'ctx', s: a[i] }); i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { rows.push({ t: 'del', s: a[i++] }); }
      else { rows.push({ t: 'add', s: b[j++] }); }
    }
    while (i < n) rows.push({ t: 'del', s: a[i++] });
    while (j < m) rows.push({ t: 'add', s: b[j++] });
    return rows;
  }
  function renderSnapshot(url) {
    var target = asUrl(url || val('od-deep-snap-input'));
    var db = loadSnapshots();
    var list = db[target] || [];
    var box = $('od-deep-snap-out');
    if (!box) return;
    if (!list.length) { box.innerHTML = '<div class="od-deep-empty">No local snapshots for ' + esc(target) + ' yet.</div>'; return; }
    var added = 0, removed = 0, rows = [];
    if (list.length > 1) {
      rows = diffLines(list[1].text, list[0].text);
      added = rows.filter(function (r) { return r.t === 'add'; }).length;
      removed = rows.filter(function (r) { return r.t === 'del'; }).length;
    }
    var h = '<div class="od-deep-snap-head"><b>' + esc(target) + '</b><small>' + list.length + ' snapshot(s) · latest ' + esc(list[0].capturedAt) + '</small></div>';
    h += '<div class="od-deep-snap-meta">Latest SHA-256: <code>' + esc(list[0].sha256) + '</code> · ' + bytes(list[0].size) + ' · via ' + esc(list[0].via || '?') + '</div>';
    if (list.length > 1) {
      h += '<div class="od-deep-diff-stat">Diff latest vs previous: +' + added + ' / −' + removed + ' lines</div>';
      h += '<div class="od-deep-diff">' + rows.slice(0, 500).map(function (r) {
        return '<div class="od-deep-diff-' + r.t + '">' + (r.t === 'add' ? '+ ' : r.t === 'del' ? '− ' : '  ') + esc(r.s) + '</div>';
      }).join('') + '</div>';
      if (rows.length > 500) h += '<div class="od-deep-empty">Diff truncated to 500 lines.</div>';
    } else h += '<div class="od-deep-empty">Capture one more snapshot to see a diff.</div>';
    box.innerHTML = h;
  }
  async function snapshotRun() {
    var raw = val('od-deep-snap-input');
    if (!raw) { out('od-deep-snap-out', 'Enter a URL to snapshot.'); toast('Enter a URL', 'warn'); return; }
    var target = asUrl(raw);
    var box = $('od-deep-snap-out');
    if (box) box.innerHTML = '<div class="od-deep-empty">Capturing ' + esc(target) + ' …</div>';
    try {
      var rec = await captureSnapshot(target);
      renderSnapshot(target);
      renderWatch();
      toast(rec.stored ? 'Snapshot saved' : 'Fetched, but local storage is full', rec.stored ? 'success' : 'warn');
    } catch (e) {
      if (box) box.innerHTML = '<div class="od-deep-empty">Capture failed: ' + esc((e && e.message) || e) + '</div>';
    }
  }
  function waybackSave(url) {
    try {
      return fetchRaw('https://web.archive.org/save/' + encodeURIComponent(url), { mode: 'no-cors', timeout: 12000 })
        .then(function () { return true; }, function () { return false; });
    } catch (e) { return Promise.resolve(false); }
  }
  function openWayback(url) { window.open('https://web.archive.org/save/' + encodeURIComponent(url), '_blank', 'noopener'); }
  function openArchiveToday(url) { window.open('https://archive.ph/submit/?url=' + encodeURIComponent(url), '_blank', 'noopener'); }
  function snapshotWarc() {
    var target = asUrl(val('od-deep-snap-input'));
    var db = loadSnapshots();
    var list = target ? (db[target] || []) : Object.keys(db).reduce(function (a, k) { return a.concat(db[k] || []); }, []);
    if (!list.length) { toast('No snapshots to export', 'warn'); return; }
    var lines = list.map(function (s) {
      return JSON.stringify({
        warcType: 'response',
        warcDate: s.capturedAt,
        warcTargetURI: s.url,
        contentType: 'text/html; charset=utf-8',
        contentLength: s.size,
        sha256: s.sha256,
        via: s.via,
        content: s.text
      });
    });
    download('hugin-warc-style-' + new Date().toISOString().slice(0, 10) + '.jsonl', lines.join('\n') + '\n', 'application/x-ndjson');
    toast('WARC-style JSONL exported', 'success');
  }

  /* ---------------- 8. Page watch with change alerts ---------------- */
  function loadWatches() {
    try { var a = JSON.parse(localStorage.getItem(WATCH_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function saveWatches(a) { try { localStorage.setItem(WATCH_KEY, JSON.stringify(a.slice(0, 100))); } catch (e) { } }
  function watchStateLabel(s) {
    return s === 'changed' ? 'Changed' : s === 'same' ? 'No change' : s === 'error' ? 'Error' : s === 'running' ? 'Checking…' : 'First check';
  }
  function renderWatch() {
    var box = $('od-deep-watch-list');
    var a = loadWatches();
    var badge = $('od-deep-watch-badge');
    if (badge) {
      var changed = a.filter(function (x) { return x.state === 'changed'; }).length;
      badge.textContent = String(a.length);
      badge.className = 'od-deep-badge' + (changed ? ' changed' : '');
      badge.title = changed + ' changed page(s)';
    }
    if (!box) return;
    /* delegated once: watch ids and the watched URL travel via data-* instead of inline JS strings */
    if (!box.__odWatchDelegated) {
      box.__odWatchDelegated = true;
      box.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('[data-watch-action]') : null;
        if (!btn) return;
        var act = btn.getAttribute('data-watch-action'), id = btn.getAttribute('data-watch-id');
        if (act === 'check') odDeepWatchCheck(id);
        else if (act === 'shot') odDeepWatchShot(id);
        else if (act === 'diff') odDeepWatchShotDiff(id);
        else if (act === 'snap') odDeepSnapView(btn.getAttribute('data-watch-url'));
        else if (act === 'del') odDeepWatchDel(id);
      });
    }
    if (!a.length) { box.innerHTML = '<div class="od-deep-empty">No page watches yet. Add a URL above to start monitoring changes.</div>'; return; }
    box.innerHTML = a.map(function (x) {
      var st = x.state || '';
      return '<div class="od-deep-watch-item">' +
        '<div class="od-deep-watch-main"><b>' + esc(x.url) + '</b>' +
        '<small>' + (x.interval ? x.interval + ' min' : 'manual') + ' · ' + esc(x.lastRun ? new Date(x.lastRun).toLocaleString() : 'not checked yet') + (x.autoArchive ? ' · auto-archive' : '') + (x.shotState ? ' · screenshot: ' + esc(x.shotState) : '') + '</small></div>' +
        '<span class="od-deep-state ' + esc(st) + '">' + esc(watchStateLabel(st)) + '</span>' +
        '<div class="od-deep-watch-actions">' +
        '<button type="button" class="btn btn-secondary btn-sm" data-watch-action="check" data-watch-id="' + esc(x.id) + '">Check now</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-watch-action="shot" data-watch-id="' + esc(x.id) + '">Browser shot</button>' +
        (x.prevShotId && x.lastShotId ? '<button type="button" class="btn btn-secondary btn-sm" data-watch-action="diff" data-watch-id="' + esc(x.id) + '">Diff</button>' : '') +
        '<button type="button" class="btn btn-secondary btn-sm" data-watch-action="snap" data-watch-url="' + esc(x.url) + '">Snapshots</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-watch-action="del" data-watch-id="' + esc(x.id) + '">✕</button>' +
        '</div></div>';
    }).join('');
  }
  function addWatch(url, interval, autoArchive) {
    var target = asUrl(url);
    if (!target) { toast('Enter a URL', 'warn'); return; }
    var a = loadWatches();
    if (a.some(function (x) { return x.url === target; })) { toast('Already being watched', 'warn'); return; }
    a.unshift({ id: 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), url: target, interval: Number(interval) || 0, nextAt: Date.now(), lastHash: '', state: '', lastRun: 0, autoArchive: !!autoArchive });
    saveWatches(a);
    renderWatch();
    toast('Page watch added', 'success');
    setTimeout(checkAllDue, 800);
  }
  async function checkWatch(id) {
    var a = loadWatches();
    var x = a.filter(function (y) { return y.id === id; })[0];
    if (!x) return;
    x.state = 'running'; x.lastRun = Date.now(); saveWatches(a); renderWatch();
    try {
      var page = await fetchTextSmart(x.url, { headers: { Accept: 'text/html,application/xhtml+xml' }, timeout: 25000 });
      var h = await sha256Hex(page.text);
      var prev = x.lastHash;
      x.lastHash = h;
      x.state = !prev ? 'first' : (prev !== h ? 'changed' : 'same');
      x.lastSize = page.text.length;
      x.nextAt = Date.now() + (Number(x.interval) || 0) * 60000;
      if (!prev || prev !== h) {
        // Archive locally on first check and on every change.
        var db = loadSnapshots();
        var rec = { url: x.url, capturedAt: nowIso(), sha256: h, size: page.text.length, via: page.via, text: page.text.slice(0, 220000) };
        db[x.url] = [rec].concat(db[x.url] || []).slice(0, 8);
        saveSnapshots(db);
        if (prev && prev !== h && x.autoArchive) {
          var ok = await waybackSave(x.url);
          x.archivedAt = nowIso();
          x.archiveOk = ok;
        }
        if (prev && prev !== h && 'Notification' in window && Notification.permission === 'granted') {
          try { new Notification('Hugin page watch', { body: x.url + ' changed' }); } catch (e) { }
        }
      }
    } catch (e) {
      x.state = 'error';
      x.error = (e && e.message) || String(e);
      x.nextAt = Date.now() + Math.max(5, Number(x.interval) || 0) * 60000;
    }
    saveWatches(a);
    renderWatch();
    return x;
  }
  function checkAllDue() {
    if (document.hidden) return;
    var a = loadWatches();
    var due = a.filter(function (x) { return x.state !== 'running' && (!x.nextAt || x.nextAt <= Date.now()); });
    if (!due.length) return;
    due.slice(0, 3).forEach(function (x) { checkWatch(x.id); });
  }
  /* v9.704: watch browser screenshots and visual diff through the desktop bridge */
  function watchBridgeBase() { try { return localStorage.getItem('hugin_bridge_url') || 'http://127.0.0.1:8668'; } catch (e) { return 'http://127.0.0.1:8668'; } }
  function shotGet(id) {
    return new Promise(function (res) {
      try {
        var r = indexedDB.open('hugin_shots_v1', 1);
        r.onerror = function () { res(null); };
        r.onsuccess = function () {
          try {
            var q = r.result.transaction('shots', 'readonly').objectStore('shots').get(id);
            q.onsuccess = function () { res(q.result || null); };
            q.onerror = function () { res(null); };
          } catch (e) { res(null); }
        };
      } catch (e) { res(null); }
    });
  }
  function dataUrlBlob(u) {
    var p = String(u || '').split(','), m = /^data:([^;]+);base64$/i.exec(p[0] || '');
    if (!m || p.length < 2) return null;
    try { var bin = atob(p[1] || ''), arr = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); return new Blob([arr], { type: m[1] }); } catch (e) { return null; }
  }
  async function watchShot(id) {
    var a = loadWatches();
    var x = a.filter(function (y) { return y.id === id; })[0];
    if (!x) return null;
    if (!/^https?:\/\//i.test(x.url)) { toast('Invalid URL', 'warn'); return null; }
    x.shotState = 'capturing'; saveWatches(a); renderWatch();
    try {
      var ctrl = new AbortController(), timer = setTimeout(function () { try { ctrl.abort(); } catch (e) { } }, 50000);
      var bHeaders = (typeof window.odBridgeHeaders === 'function') ? window.odBridgeHeaders({ 'Content-Type': 'application/json' }) : { 'Content-Type': 'application/json' };
      var r = await fetch(watchBridgeBase().replace(/\/+$/, '') + '/browse', { method: 'POST', headers: bHeaders, body: JSON.stringify({ url: x.url, screenshot: true, maxChars: 1000 }), signal: ctrl.signal });
      clearTimeout(timer);
      if (!r.ok) throw new Error('bridge HTTP ' + r.status);
      var d = await r.json();
      if (!d || !d.ok || !d.screenshot) throw new Error((d && d.error) || 'no screenshot');
      var blob = dataUrlBlob(d.screenshot);
      if (!blob) throw new Error('invalid screenshot data');
      if (typeof window.odShotAdd !== 'function') throw new Error('screenshot archive unavailable');
      var rec = await window.odShotAdd(blob, x.url, 'Watch screenshot: ' + x.url);
      var hash = (rec && rec.sha256) || '';
      x.prevShotHash = x.shotHash || '';
      x.shotHash = hash;
      x.prevShotId = x.lastShotId || '';
      x.lastShotId = (rec && rec.id) || '';
      x.shotState = !x.prevShotHash ? 'first' : (x.prevShotHash === hash ? 'same' : 'changed');
      x.shotAt = nowIso();
      a = loadWatches().map(function (y) { return y.id === x.id ? Object.assign({}, y, x) : y; });
      saveWatches(a); renderWatch();
      toast('Screenshot captured: ' + x.shotState, 'success');
      return x;
    } catch (e) {
      x.shotState = 'error';
      x.error = (e && e.message) || String(e);
      saveWatches(loadWatches().map(function (y) { return y.id === x.id ? Object.assign({}, y, x) : y; }));
      renderWatch();
      toast('Browser shot failed: ' + x.error, 'warn');
      return null;
    }
  }
  async function watchShotDiff(id) {
    var x = loadWatches().filter(function (y) { return y.id === id; })[0];
    if (!x || !x.prevShotId || !x.lastShotId) { toast('Take at least two browser screenshots first', 'warn'); return; }
    var prev = await shotGet(x.prevShotId), cur = await shotGet(x.lastShotId);
    if (!prev || !cur || !prev.blob || !cur.blob) { toast('Screenshot missing in archive', 'warn'); return; }
    var ov = document.createElement('div'); ov.className = 'od-shot-modal'; ov.id = 'od-watch-shot-diff';
    ov.innerHTML = '<div class="od-shot-modal-box" style="max-width:980px"><div class="od-shot-modal-head"><b>Browser screenshot diff – ' + esc(x.url) + '</b><button type="button" class="od-shot-x">✕</button></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div><small>Previous · ' + esc((prev.sha256 || '').slice(0, 12)) + '… · ' + esc(new Date(prev.capturedAt).toLocaleString()) + '</small><img style="max-width:100%;display:block" src="' + URL.createObjectURL(prev.blob) + '" alt="Previous screenshot"></div>' +
      '<div><small>Current · ' + esc((cur.sha256 || '').slice(0, 12)) + '… · ' + esc(new Date(cur.capturedAt).toLocaleString()) + '</small><img style="max-width:100%;display:block" src="' + URL.createObjectURL(cur.blob) + '" alt="Current screenshot"></div></div>' +
      '<p class="small-muted">' + (prev.sha256 === cur.sha256 ? 'No file change detected between the two screenshots.' : 'Screenshots differ (SHA-256) – compare the two images side by side.') + '</p></div>';
    document.body.appendChild(ov);
    function close() { ov.querySelectorAll('img').forEach(function (im) { try { URL.revokeObjectURL(im.src); } catch (e) { } }); ov.remove(); }
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.classList.contains('od-shot-x')) close(); });
  }
  window.odDeepWatchShot = watchShot;
  window.odDeepWatchShotDiff = watchShotDiff;
  function watchAddRun() {
    addWatch(val('od-deep-watch-input'), val('od-deep-watch-interval'), $('od-deep-watch-auto') && $('od-deep-watch-auto').checked);
  }
  function watchDelete(id) {
    saveWatches(loadWatches().filter(function (x) { return x.id !== id; }));
    renderWatch();
  }
  function watchCheckAll() {
    loadWatches().forEach(function (x) { checkWatch(x.id); });
  }
  function requestNotify() {
    if (!('Notification' in window)) { toast('Notifications are not supported in this browser', 'warn'); return; }
    Notification.requestPermission().then(function (p) { toast('Notification permission: ' + p, p === 'granted' ? 'success' : 'warn'); });
  }

  /* ---------------- 9. Local case similarity ---------------- */
  function tokenize(s) {
    return String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').split(/\s+/).filter(function (t) { return t.length > 1 && !STOP[t]; });
  }
  function caseText(c) {
    var parts = [c.title, c.summary, c.owner, c.folder, (c.tags || []).join(' ')];
    (c.notes || []).forEach(function (n) { parts.push(n.text || n.title || ''); });
    (c.links || []).forEach(function (l) { parts.push(l.title || '', l.url || ''); });
    (c.findings || []).forEach(function (f) {
      parts.push(f.title || '', f.value || '', f.source || '', f.description || '', (f.tags || []).join(' '));
    });
    (c.custody || []).forEach(function (x) { parts.push(x.action || '', x.detail || ''); });
    return parts.filter(Boolean).join(' \n ').slice(0, 30000);
  }
  function loadCases() {
    try {
      var d = JSON.parse(localStorage.getItem(CASE_KEY) || '{}');
      return Array.isArray(d.cases) ? d.cases.filter(function (c) { return c && c.id && c.title; }) : [];
    } catch (e) { return []; }
  }
  function ngrams(s) {
    var t = String(s || '').toLowerCase().replace(/\s+/g, ' ').slice(0, 9000);
    var set = {};
    for (var i = 0; i + 3 <= t.length; i++) set[t.slice(i, i + 3)] = 1;
    return set;
  }
  function jaccard(a, b) {
    var ka = Object.keys(a), kb = Object.keys(b);
    if (!ka.length || !kb.length) return 0;
    var hit = 0;
    ka.forEach(function (k) { if (b[k]) hit++; });
    return hit / (ka.length + kb.length - hit);
  }
  function snippet(text, query) {
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    var q = tokenize(query)[0] || '';
    var at = q ? t.toLowerCase().indexOf(q) : -1;
    if (at < 0) return t.slice(0, 180) + (t.length > 180 ? '…' : '');
    var start = Math.max(0, at - 80), end = Math.min(t.length, at + 120);
    return (start ? '…' : '') + t.slice(start, end) + (end < t.length ? '…' : '');
  }
  function caseSearch(query) {
    var q = String(query || '').trim();
    var cases = loadCases();
    var box = $('od-deep-cases-out');
    if (!box) return;
    if (!q) { box.innerHTML = '<div class="od-deep-empty">Enter a search phrase or use “Search with active case”.</div>'; return; }
    if (!cases.length) { box.innerHTML = '<div class="od-deep-empty">No cases found in local storage. Create a case under Case Management first.</div>'; return; }
    var docs = cases.map(function (c) { return { c: c, text: caseText(c) }; });
    var qt = tokenize(q);
    var df = {};
    docs.forEach(function (d) {
      var seen = {};
      tokenize(d.text).forEach(function (t) { if (!seen[t]) { seen[t] = 1; df[t] = (df[t] || 0) + 1; } });
    });
    var N = docs.length;
    function vec(tokens) {
      var tf = {}, max = 0;
      tokens.forEach(function (t) { tf[t] = (tf[t] || 0) + 1; if (tf[t] > max) max = tf[t]; });
      var v = {}, norm = 0;
      Object.keys(tf).forEach(function (t) {
        var idf = Math.log((N + 1) / ((df[t] || 0) + 1)) + 1;
        var w = (0.5 + 0.5 * tf[t] / (max || 1)) * idf;
        v[t] = w; norm += w * w;
      });
      norm = Math.sqrt(norm) || 1;
      Object.keys(v).forEach(function (t) { v[t] /= norm; });
      return v;
    }
    var qv = vec(qt), qg = ngrams(q);
    var results = docs.map(function (d) {
      var dv = vec(tokenize(d.text));
      var dot = 0;
      Object.keys(qv).forEach(function (t) { if (dv[t]) dot += qv[t] * dv[t]; });
      var ng = jaccard(qg, ngrams(d.text));
      var exact = d.text.toLowerCase().indexOf(q.toLowerCase()) >= 0 ? 0.15 : 0;
      return { c: d.c, score: dot * 0.75 + ng * 0.35 + exact, text: d.text };
    }).filter(function (r) { return r.score > 0.001; }).sort(function (a, b) { return b.score - a.score; }).slice(0, 12);
    if (!results.length) { box.innerHTML = '<div class="od-deep-empty">No similar cases found. Try fewer or different words.</div>'; return; }
    box.innerHTML = '<div class="od-deep-empty">Local TF-IDF + character n-gram similarity – not neural embeddings.</div>' + results.map(function (r) {
      var pct = Math.min(99, Math.round(r.score * 100));
      return '<div class="od-deep-case-result">' +
        '<div class="od-deep-case-head"><b>' + esc(r.c.title) + '</b><span class="od-deep-score">' + pct + '%</span></div>' +
        '<div class="od-deep-case-meta">' + esc(r.c.status || 'open') + ' · ' + esc(r.c.priority || 'normal') + ' · ' + esc(r.c.updatedAt ? new Date(r.c.updatedAt).toLocaleString() : '') + '</div>' +
        '<p>' + esc(snippet(r.text, q)) + '</p>' +
        '<button type="button" class="btn btn-secondary btn-sm" onclick="odDeepOpenCase(\'' + esc(r.c.id) + '\')">Open case</button>' +
        '</div>';
    }).join('');
  }

  /* ---------------- UI ---------------- */
  function cardHtml() {
    return '<details class="card" id="od-deeposint-card" data-od-tool-group="intel">' +
      '<summary><h3>Deep OSINT Lab</h3><span class="od-deep-badge" id="od-deep-watch-badge">0</span></summary>' +
      '<p class="small-muted" style="margin:4px 0 8px;">Deeper Tier 1 tools: EXIF GPS + map, reverse IP / analytics, full DNS overview, local tech fingerprint, offline phone parsing, per-engine dork translation, page snapshots with change alerts, and local case similarity search.</p>' +
      '<div class="od-deep-launch">' +
      '<button type="button" class="btn btn-primary btn-sm" onclick="odDeepOpen()">Open Deep OSINT Lab</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" onclick="odDeepOpen(\'exif\')">EXIF GPS</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" onclick="odDeepOpen(\'reverse\')">Reverse IP</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" onclick="odDeepOpen(\'dns\')">DNS overview</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" onclick="odDeepOpen(\'tech\')">Tech fingerprint</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" onclick="odDeepOpen(\'phone\')">Phone</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" onclick="odDeepOpen(\'dork\')">Dork translate</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" onclick="odDeepOpen(\'snapshot\')">Snapshots</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" onclick="odDeepOpen(\'watch\')">Page watch</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" onclick="odDeepOpen(\'cases\')">Case similarity</button>' +
      '</div></details>';
  }
  var PANEL = {
    exif: '<h3>EXIF GPS</h3><p class="small-muted">Read GPS and camera metadata locally from an image, show it on a map and open the built-in Geo tab.</p>' +
      '<label class="od-file-pick"><span>Choose image</span><input type="file" id="od-deep-exif-input" class="od-file-native" accept="image/*,.heic,.tif,.tiff" onchange="odDeepExif(this)"/></label>' +
      '<div id="od-deep-exif-links" class="od-deep-links"></div><div id="od-deep-exif-map" class="od-deep-map" hidden></div><pre id="od-deep-exif-out" class="od-deep-pre"></pre>',
    reverse: '<h3>Reverse IP + reverse analytics</h3><p class="small-muted">Resolve a domain, list reverse-IP hostnames via Shodan InternetDB and HackerTarget, then extract analytics/tag IDs from the homepage. A CORS proxy may be required.</p>' +
      '<div class="od-deep-row"><input type="text" id="od-deep-rev-input" placeholder="example.com or 8.8.8.8" onkeydown="if(event.key===\'Enter\')odDeepReverse()"/><button type="button" class="btn btn-primary btn-sm" onclick="odDeepReverse()">Run reverse lookup</button></div>' +
      '<div id="od-deep-rev-links" class="od-deep-links"></div><pre id="od-deep-rev-out" class="od-deep-pre"></pre>',
    dns: '<h3>Full DNS record overview</h3><p class="small-muted">Queries A, AAAA, CNAME, MX, NS, SOA, TXT, CAA, DS and DNSKEY plus DMARC, MTA-STS, TLS-RPT, BIMI and DKIM selectors via DNS-over-HTTPS.</p>' +
      '<div class="od-deep-row"><input type="text" id="od-deep-dns-input" placeholder="example.com" onkeydown="if(event.key===\'Enter\')odDeepDns()"/></div>' +
      '<div class="od-deep-row"><input type="text" id="od-deep-dns-selectors" value="default,google,selector1,selector2" placeholder="DKIM selectors"/><button type="button" class="btn btn-primary btn-sm" onclick="odDeepDns()">Load DNS records</button></div>' +
      '<div id="od-deep-dns-links" class="od-deep-links"></div><pre id="od-deep-dns-out" class="od-deep-pre"></pre>',
    tech: '<h3>Local tech fingerprint</h3><p class="small-muted">Fetches the page and matches common CMS, framework, analytics, CDN and server signatures locally. Header access is CORS-limited; a proxy improves results.</p>' +
      '<div class="od-deep-row"><input type="text" id="od-deep-tech-input" placeholder="https://example.com" onkeydown="if(event.key===\'Enter\')odDeepTech()"/><button type="button" class="btn btn-primary btn-sm" onclick="odDeepTech()">Fingerprint</button></div>' +
      '<pre id="od-deep-tech-out" class="od-deep-pre"></pre>',
    phone: '<h3>Offline phone parser</h3><p class="small-muted">Country, calling code and line type from a compact offline table. Carrier names are not resolved offline because of number portability.</p>' +
      '<div class="od-deep-row"><input type="text" id="od-deep-phone-input" placeholder="+45 20 12 34 56" onkeydown="if(event.key===\'Enter\')odDeepPhone()"/><select id="od-deep-phone-region" class="od-deep-select"><option value="">Auto / international</option><option value="DK">DK</option><option value="SE">SE</option><option value="NO">NO</option><option value="FI">FI</option><option value="DE">DE</option><option value="GB">GB</option><option value="US">US</option><option value="FR">FR</option><option value="NL">NL</option><option value="ES">ES</option><option value="IT">IT</option><option value="PL">PL</option><option value="IN">IN</option><option value="CN">CN</option><option value="BR">BR</option><option value="AU">AU</option></select><button type="button" class="btn btn-primary btn-sm" onclick="odDeepPhone()">Parse</button></div>' +
      '<div id="od-deep-phone-links" class="od-deep-links"></div><pre id="od-deep-phone-out" class="od-deep-pre"></pre>',
    dork: '<h3>Dork translation per engine</h3><p class="small-muted">Paste a Google-style dork and get the closest query for Bing, Yandex, DuckDuckGo and Baidu, with direct search links.</p>' +
      '<textarea id="od-deep-dork-input" rows="4" placeholder="site:example.com filetype:pdf &quot;annual report&quot;"></textarea>' +
      '<div class="od-deep-row"><button type="button" class="btn btn-primary btn-sm" onclick="odDeepDork()">Translate dork</button></div>' +
      '<div id="od-deep-dork-links" class="od-deep-links"></div><pre id="od-deep-dork-out" class="od-deep-pre"></pre>',
    snapshot: '<h3>Page snapshots + archive</h3><p class="small-muted">Store page snapshots locally with SHA-256, compare the latest two versions, export WARC-style JSONL and open Wayback / archive.today.</p>' +
      '<div class="od-deep-row"><input type="text" id="od-deep-snap-input" placeholder="https://example.com/page" onkeydown="if(event.key===\'Enter\')odDeepSnap()"/><button type="button" class="btn btn-primary btn-sm" onclick="odDeepSnap()">Capture snapshot</button></div>' +
      '<div class="od-deep-row"><button type="button" class="btn btn-secondary btn-sm" onclick="odDeepSnapshotView()">Show snapshots</button><button type="button" class="btn btn-secondary btn-sm" onclick="odDeepWayback()">Open Wayback save</button><button type="button" class="btn btn-secondary btn-sm" onclick="odDeepArchiveToday()">Open archive.today</button><button type="button" class="btn btn-secondary btn-sm" onclick="odDeepSnapWarc()">Export WARC-style JSONL</button><button type="button" class="btn btn-secondary btn-sm" onclick="odDeepAddWatchFromSnap()">Add to page watch</button></div>' +
      '<div id="od-deep-snap-out" class="od-deep-results"></div>',
    watch: '<h3>Page watch + change alerts</h3><p class="small-muted">Checks pages while Hugin is open. On change it saves a local snapshot, can request a Wayback save and can send a browser notification.</p>' +
      '<div class="od-deep-row"><input type="text" id="od-deep-watch-input" placeholder="https://example.com/page"/><select id="od-deep-watch-interval" class="od-deep-select"><option value="0">Manual</option><option value="15">15 min</option><option value="60" selected>1 hour</option><option value="360">6 hours</option><option value="1440">24 hours</option></select><button type="button" class="btn btn-primary btn-sm" onclick="odDeepWatchAdd()">Add watch</button></div>' +
      '<div class="od-deep-row"><label class="od-deep-check"><input type="checkbox" id="od-deep-watch-auto"/> Auto-request Wayback save on change</label><button type="button" class="btn btn-secondary btn-sm" onclick="odDeepNotify()">Enable notifications</button><button type="button" class="btn btn-secondary btn-sm" onclick="odDeepWatchCheckAll()">Check all now</button></div>' +
      '<div id="od-deep-watch-list" class="od-deep-watch-list"></div>',
    cases: '<h3>Local case similarity search</h3><p class="small-muted">Ranks your local cases by TF-IDF and character n-gram cosine similarity. Everything stays in this browser – this is not a neural embedding model.</p>' +
      '<div class="od-deep-row"><input type="text" id="od-deep-cases-input" placeholder="e.g. exposed admin panel Copenhagen" onkeydown="if(event.key===\'Enter\')odDeepCaseSearch()"/><button type="button" class="btn btn-primary btn-sm" onclick="odDeepCaseSearch()">Search cases</button><button type="button" class="btn btn-secondary btn-sm" onclick="odDeepCaseCurrent()">Search with active case</button></div>' +
      '<div id="od-deep-cases-out" class="od-deep-results"></div>'
  };
  function overlayHtml() {
    var tabs = [
      ['exif', 'EXIF GPS'], ['reverse', 'Reverse IP'], ['dns', 'DNS'], ['tech', 'Tech'], ['phone', 'Phone'],
      ['dork', 'Dork'], ['snapshot', 'Snapshots'], ['watch', 'Page watch'], ['cases', 'Case similarity']
    ];
    return '<div id="od-deep-overlay" class="od-deep-overlay" hidden>' +
      '<div class="od-deep-box" role="dialog" aria-modal="true" aria-label="Deep OSINT Lab">' +
      '<div class="od-deep-head"><div><b>Deep OSINT Lab</b><small>Tier 1 – key-free where possible · local where possible</small></div><button type="button" class="od-deep-x" onclick="odDeepClose()" aria-label="Close">✕</button></div>' +
      '<div class="od-deep-tabs" role="tablist" aria-label="Deep OSINT tools">' + tabs.map(function (t) {
        return '<button type="button" role="tab" id="od-deep-tab-' + t[0] + '" aria-controls="od-deep-panel-' + t[0] + '" aria-selected="false" tabindex="-1" data-deep-tab="' + t[0] + '" onclick="odDeepTab(\'' + t[0] + '\')">' + esc(t[1]) + '</button>';
      }).join('') + '</div>' +
      '<div class="od-deep-body">' + Object.keys(PANEL).map(function (k) {
        return '<section class="od-deep-panel" role="tabpanel" id="od-deep-panel-' + k + '" aria-labelledby="od-deep-tab-' + k + '" data-deep-panel="' + k + '" hidden>' + PANEL[k] + '</section>';
      }).join('') + '</div></div></div>';
  }
  function buildUi() {
    if (!$('od-deeposint-card')) {
      var host = $('od-tools-hubs') || $('tools-tab');
      if (host) host.insertAdjacentHTML('beforeend', cardHtml());
    }
    // Launcher in the tool-group bar, so the lab is reachable even when the
    // "OSINT lookup" card group is filtered out.
    if (!$('od-deep-nav-btn')) {
      var nav = $('od-tool-nav');
      if (nav) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'od-deep-nav-btn';
        btn.className = 'od-deep-nav-btn';
        btn.textContent = 'Deep OSINT';
        btn.title = 'Open the Deep OSINT Lab';
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          openOverlay();
        });
        nav.appendChild(btn);
      }
    }
    if (!$('od-deep-overlay')) {
      var wrap = document.createElement('div');
      wrap.innerHTML = overlayHtml();
      document.body.appendChild(wrap.firstChild);
      var ov = $('od-deep-overlay');
      if (ov) {
        ov.addEventListener('click', function (e) { if (e.target === ov) closeOverlay(); });
        var list = ov.querySelector('.od-deep-tabs');
        if (list) list.addEventListener('keydown', function (e) {
          if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].indexOf(e.key) < 0) return;
          var tabs = [].slice.call(ov.querySelectorAll('[data-deep-tab]'));
          var cur = tabs.indexOf(document.activeElement);
          if (cur < 0) cur = tabs.indexOf(ov.querySelector('[data-deep-tab].active'));
          var next = cur;
          if (e.key === 'ArrowLeft') next = (cur - 1 + tabs.length) % tabs.length;
          else if (e.key === 'ArrowRight') next = (cur + 1) % tabs.length;
          else if (e.key === 'Home') next = 0;
          else if (e.key === 'End') next = tabs.length - 1;
          e.preventDefault();
          if (tabs[next]) { tabs[next].focus(); setTab(tabs[next].getAttribute('data-deep-tab'), true); }
        });
      }
      document.addEventListener('keydown', function (e) {
        if (!ov || ov.hidden) return;
        if (e.key === 'Escape') { closeOverlay(); return; }
        if (e.key !== 'Tab') return;
        var focusables = [].slice.call(ov.querySelectorAll('.od-deep-box button, .od-deep-box a[href], .od-deep-box input, .od-deep-box select, .od-deep-box textarea'))
          .filter(function (el) { return !el.disabled && el.offsetParent !== null; });
        if (!focusables.length) return;
        var first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      });
    }
    renderWatch();
    // Restore the last tab so reopening feels natural.
    try {
      var last = localStorage.getItem('hugin_deep_tab') || 'exif';
      setTab(last, false);
    } catch (e) { setTab('exif', false); }
  }
  function setTab(name, persist) {
    var ov = $('od-deep-overlay'); if (!ov) return;
    var target = PANEL[name] ? name : 'exif';
    ov.querySelectorAll('[data-deep-tab]').forEach(function (b) {
      var on = b.getAttribute('data-deep-tab') === target;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.setAttribute('tabindex', on ? '0' : '-1');
    });
    ov.querySelectorAll('[data-deep-panel]').forEach(function (p) {
      p.hidden = p.getAttribute('data-deep-panel') !== target;
    });
    if (persist !== false) { try { localStorage.setItem('hugin_deep_tab', target); } catch (e) { } }
  }
  function openOverlay(name) {
    buildUi();
    var ov = $('od-deep-overlay'); if (!ov) return;
    if (ov.hidden) { try { lastFocus = document.activeElement; } catch (e) { lastFocus = null; } }
    ov.hidden = false;
    setTab(name || 'exif', true);
    var first = ov.querySelector('.od-deep-panel:not([hidden]) input, .od-deep-panel:not([hidden]) textarea, .od-deep-panel:not([hidden]) button');
    if (first) setTimeout(function () { try { first.focus(); } catch (e) { } }, 80);
  }
  function closeOverlay() {
    var ov = $('od-deep-overlay'); if (ov) ov.hidden = true;
    if (lastFocus && typeof lastFocus.focus === 'function') { try { lastFocus.focus(); } catch (e) { } }
    lastFocus = null;
  }

  /* ---------------- public API ---------------- */
  window.odDeepOpen = openOverlay;
  window.odDeepClose = closeOverlay;
  window.odDeepTab = function (name) { setTab(name, true); };
  window.odDeepExif = exifRun;
  window.odDeepReverse = reverseRun;
  window.odDeepDns = dnsRun;
  window.odDeepTech = techRun;
  window.odDeepPhone = phoneRun;
  window.odDeepDork = dorkRun;
  window.odDeepSnap = snapshotRun;
  window.odDeepSnapshotView = function () {
    var url = val('od-deep-snap-input');
    if (!url) { toast('Enter a URL first', 'warn'); return; }
    renderSnapshot(url);
    window.__odDeepSnapUrl = asUrl(url);
  };
  window.odDeepSnapView = function (url) {
    openOverlay('snapshot');
    var input = $('od-deep-snap-input'); if (input) input.value = url || '';
    renderSnapshot(url);
  };
  window.odDeepWayback = function () {
    var u = val('od-deep-snap-input') || window.__odDeepSnapUrl;
    if (!u) { toast('Enter a URL first', 'warn'); return; }
    openWayback(asUrl(u));
  };
  window.odDeepArchiveToday = function () {
    var u = val('od-deep-snap-input') || window.__odDeepSnapUrl;
    if (!u) { toast('Enter a URL first', 'warn'); return; }
    openArchiveToday(asUrl(u));
  };
  window.odDeepSnapWarc = snapshotWarc;
  window.odDeepAddWatchFromSnap = function () {
    var u = val('od-deep-snap-input') || window.__odDeepSnapUrl;
    if (!u) { toast('Enter a URL first', 'warn'); return; }
    addWatch(asUrl(u), 60, true);
    setTab('watch', true);
  };
  window.odDeepWatchAdd = watchAddRun;
  window.odDeepWatchCheck = checkWatch;
  window.odDeepWatchDel = watchDelete;
  window.odDeepWatchCheckAll = watchCheckAll;
  window.odDeepWatchDue = checkAllDue;
  window.odDeepWatchList = loadWatches;
  window.odDeepNotify = requestNotify;
  window.odDeepCaseSearch = function () { caseSearch(val('od-deep-cases-input')); };
  window.odDeepCaseCurrent = function () {
    var c = null;
    try { c = window.huginCaseActive ? window.huginCaseActive() : null; } catch (e) { }
    if (!c) { toast('No active case', 'warn'); return; }
    var input = $('od-deep-cases-input');
    var text = String(c.title || '') + ' ' + String(c.summary || '');
    (c.findings || []).slice(0, 5).forEach(function (f) { text += ' ' + (f.title || '') + ' ' + (f.value || '') + ' ' + (f.description || ''); });
    if (input) input.value = text.trim().slice(0, 300);
    caseSearch(text);
  };
  window.odDeepOpenCase = function (id) { closeOverlay(); switchCase(id); };
  window.odDeepGeo = function (lat, lon) {
    closeOverlay();
    setTimeout(function () {
      if (typeof window.odGeoOpenLink === 'function') window.odGeoOpenLink('geo:' + lat + ',' + lon);
      else { try { location.hash = 'geo=' + lat + ',' + lon; } catch (e) { } }
    }, 120);
  };
  window.odDeepCopyText = copyText;
  window.odDeepCopyEl = function (id) { var e = $(id); if (e) copyText(e.innerText || e.textContent || ''); };
  window.odDeepExifToCase = function (lat, lon) {
    var txt = 'GPS from EXIF: ' + lat + ', ' + lon + ' · geo:' + lat + ',' + lon;
    if (typeof window.huginCaseCapture === 'function') window.huginCaseCapture('EXIF GPS', 'GPS coordinates', txt, 'geo:' + lat + ',' + lon, true);
    else copyText(txt);
    toast('Sent to active case', 'success');
  };

  function init() {
    buildUi();
    setInterval(checkAllDue, 60000);
    setTimeout(checkAllDue, 12000);
    window.addEventListener('online', function () { setTimeout(checkAllDue, 1500); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(checkAllDue, 1200); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
