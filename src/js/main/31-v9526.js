        /* v9.526: IOC Pivot – klassificér en selector og pivotér til de relevante værktøjer.
           Ren offline-klassificering; åbner kun eksterne værktøjer i nye faner på brugerens klik. */
        var OD_IOC_ENGINES = {
            ip:       ['shodan', 'censys', 'abuseipdb', 'otx', 'maltiverse', 'virustotal', 'greynoise', 'ipinfo', 'netlas', 'criminalip', 'onyphe', 'bgphe'],
            domain:   ['crtsh', 'securitytrails', 'virustotal', 'otx', 'urlscan', 'builtwith', 'wappalyzer', 'netcraft', 'dnsviz', 'intelx', 'hunter', 'netlas', 'dnsdumpster', 'viewdns'],
            url:      ['urlscan', 'virustotal', 'otx', 'urlhaus', 'intelx', 'wayback'],
            email:    ['emailrep', 'gravatar', 'epieos', 'socialsearcher', 'hibp', 'usersearch'],
            username: ['whatsmyname', 'idcrawl', 'socialsearcher', 'namechk', 'usersearch'],
            hash:     ['virustotal', 'malwarebazaar', 'threatfox', 'otx', 'pulsedive'],
            cve:      ['exploitdb', 'intelx'],
            asn:      ['ripestat'],
            coords:   ['nominatim', 'overpass'],
            phone:    ['truecaller', 'socialsearcher'],
            btc:      [],
            eth:      [],
            text:     ['google', 'duckduckgo', 'intelx']
        };
        var OD_IOC_EXTRA = {
            email: [{ n: 'Social Scan', u: function () { return 'https://github.com/pyupio/socialscan'; } }],
            phone: [{ n: 'Dead Trap', u: function () { return 'https://github.com/kaan-44/DeadTrap'; } }],
            btc:   [{ n: 'mempool.space', u: function (c) { return 'https://mempool.space/address/' + encodeURIComponent(c.v); } }],
            eth:   [{ n: 'Etherscan', u: function (c) { return 'https://etherscan.io/address/' + encodeURIComponent(c.v); } }],
            coords: [{ n: 'OpenStreetMap', u: function (c) { return 'https://www.openstreetmap.org/?mlat=' + encodeURIComponent(c.lat) + '&mlon=' + encodeURIComponent(c.lon) + '#map=12/' + encodeURIComponent(c.lat) + '/' + encodeURIComponent(c.lon); } }]
        };

        function odIocEsc(s) {
            return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
                return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
            });
        }

        function odIocClassify(raw) {
            var v = String(raw || '').trim();
            if (!v) return null;
            if (/^https?:\/\//i.test(v)) return { type: 'url', v: v };
            if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return { type: 'email', v: v };
            if (/^CVE-\d{4}-\d{4,}$/i.test(v)) return { type: 'cve', v: v.toUpperCase() };
            if (/^AS\d+$/i.test(v)) return { type: 'asn', v: v.toUpperCase() };
            if (/^0x[a-f0-9]{40}$/i.test(v)) return { type: 'eth', v: v };
            if (/^[a-f0-9]{32}$/i.test(v) || /^[a-f0-9]{40}$/i.test(v) || /^[a-f0-9]{64}$/i.test(v)) return { type: 'hash', v: v.toLowerCase() };
            if (/^(bc1[a-z0-9]{11,71}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/i.test(v)) return { type: 'btc', v: v };
            var ip4 = v.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
            if (ip4 && [+ip4[1], +ip4[2], +ip4[3], +ip4[4]].every(function (o) { return o <= 255; })) return { type: 'ip', v: v };
            if (/^[0-9a-f:]+$/i.test(v) && v.indexOf(':') >= 0 && v.length <= 45) return { type: 'ip', v: v };
            var co = v.match(/^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/);
            if (co && Math.abs(+co[1]) <= 90 && Math.abs(+co[2]) <= 180) return { type: 'coords', v: v, lat: co[1], lon: co[2] };
            if (/^\+?[\d\s().\/-]{7,20}$/.test(v) && v.replace(/\D/g, '').length >= 7) return { type: 'phone', v: v };
            if (/^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,64}$/i.test(v)) return { type: 'domain', v: v };
            if (/^[a-z0-9._-]{1,64}$/i.test(v)) return { type: 'username', v: v };
            return { type: 'text', v: v };
        }

        function odIocEngineLabel(key) {
            var b = document.querySelector('#search-engine-list .engine-btn[data-engine="' + key + '"]');
            return b ? (b.textContent || key).trim() : key;
        }

        function odIocPivotRun() {
            var inp = document.getElementById('od-ioc-input');
            var out = document.getElementById('od-ioc-out');
            if (!inp || !out) return;
            var c = odIocClassify(inp.value);
            if (!c) {
                out.innerHTML = '<p style="color:var(--text-muted);font-size:12px;margin:0;">' + odIocEsc(socT('ioc-empty')) + '</p>';
                return;
            }
            var parts = [];
            (OD_IOC_ENGINES[c.type] || []).forEach(function (k) {
                var url = '';
                try { url = buildEngineUrl(k, c.v); } catch (e) { }
                if (!url) return;
                parts.push('<a class="btn btn-sm" href="' + odIocEsc(url) + '" target="_blank" rel="noopener noreferrer">' + odIocEsc(odIocEngineLabel(k)) + '</a>');
            });
            (OD_IOC_EXTRA[c.type] || []).forEach(function (x) {
                var url = '';
                try { url = x.u(c); } catch (e) { }
                if (!url) return;
                parts.push('<a class="btn btn-sm" href="' + odIocEsc(url) + '" target="_blank" rel="noopener noreferrer">' + odIocEsc(x.n) + '</a>');
            });
            var typeLabel = socT('ioc-t-' + c.type) || c.type;
            out.innerHTML = '<p style="margin:0 0 8px;font-size:13px;"><b>' + odIocEsc(typeLabel) + '</b> · <code>' + odIocEsc(c.v) + '</code></p>'
                + (parts.length
                    ? '<div style="display:flex;flex-wrap:wrap;gap:6px;">' + parts.join('') + '</div>'
                    : '<p style="color:var(--text-muted);font-size:12px;margin:0;">' + odIocEsc(socT('ioc-none')) + '</p>');
        }
        window.odIocPivotRun = odIocPivotRun;
        window.odIocClassify = odIocClassify;
/* v9.588: cross-check a dork/text against several cases (include/exclude dropdown). */
(function () {
  'use strict';
  var CASE_KEY = 'hugin_case_management_v1';
  var state = { query: '', selected: {}, open: false };
  var T = {
    btn: 'Check in cases',
    title: 'Cross-check cases',
    placeholder: 'Text or dork to check…',
    all: 'All', none: 'None', invert: 'Invert',
    run: 'Check',
    hint: 'Click a case to include/exclude it. Nothing is changed.',
    included: 'included', excluded: 'excluded',
    noQuery: 'Enter text or a dork first.',
    noCases: 'No cases yet.',
    noHits: 'No matches in the selected cases.',
    hit: 'match',
    inCase: 'in case'
  };
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function readCases() { try { var d = JSON.parse(localStorage.getItem(CASE_KEY) || '{}'); return Array.isArray(d.cases) ? d.cases : []; } catch (e) { return []; } }
  function caseTitle(c) { return c.title || c.titleKey || c.id; }
  function textOf(c) {
    var out = [c.title, c.summary, c.owner].filter(Boolean).join('\n');
    (c.findings || []).forEach(function (f) { out += '\n' + [f.title, f.value, f.description, f.source, f.url].filter(Boolean).join(' '); });
    (c.notes || []).forEach(function (n) { out += '\n' + (n.text || ''); });
    (c.links || []).forEach(function (l) { out += '\n' + [l.title, l.url].filter(Boolean).join(' '); });
    return out;
  }
  function termsOf(text) {
    var t = String(text || '').trim();
    var terms = [];
    function add(v) {
      v = String(v || '').trim().replace(/^["']|["']$/g, '');
      if (v.length < 2) return;
      if (/^(?:site|filetype|inurl|intitle|intext|inanchor|allintitle|allinurl|allintext|after|before|numrange|imgsize|license|or)$/i.test(v)) return;
      if (terms.indexOf(v) < 0) terms.push(v);
    }
    var m;
    var rx = /\b(?:site|inurl|intitle|intext|inanchor|allintitle|allinurl|allintext|filetype):\s*("([^"]+)"|[^\s]+)/gi;
    while ((m = rx.exec(t))) add(m[2] || m[1]);
    var ur = /\bhttps?:\/\/[^\s"'<>]+/gi;
    while ((m = ur.exec(t))) { try { add(new URL(m[0]).hostname.replace(/^www\./i, '')); } catch (e) { add(m[0]); } }
    var em = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
    while ((m = em.exec(t))) add(m[0]);
    t.replace(/\b(?:site|filetype|inurl|intitle|intext|inanchor|allintitle|allinurl|allintext|after|before|numrange|imgsize|license):\S+/gi, ' ')
      .split(/[\s,;|()]+/).forEach(function (w) {
        w = w.replace(/^["']|["']$/g, '');
        if (w.length >= 3 && !/^(?:or|and|not)$/i.test(w)) add(w);
      });
    return terms;
  }
  function matches(text, terms) {
    var low = String(text || '').toLowerCase();
    var hits = [];
    terms.forEach(function (t) { if (low.indexOf(String(t).toLowerCase()) >= 0) hits.push(t); });
    return hits;
  }
  function run() {
    var q = state.query.trim();
    var out = document.getElementById('od-cc-results');
    if (!out) return;
    if (!q) { out.innerHTML = '<div class="od-cc-empty">' + esc(T.noQuery) + '</div>'; return; }
    var cases = readCases();
    if (!cases.length) { out.innerHTML = '<div class="od-cc-empty">' + esc(T.noCases) + '</div>'; return; }
    var terms = termsOf(q);
    var rows = [];
    cases.forEach(function (c) {
      var id = String(c.id || '');
      if (state.selected[id] === 'ex') return;
      var hits = matches(textOf(c), terms);
      if (hits.length) rows.push({ id: id, title: caseTitle(c), hits: hits });
    });
    if (!rows.length) { out.innerHTML = '<div class="od-cc-empty">' + esc(T.noHits) + '</div>'; return; }
    out.innerHTML = rows.map(function (r) {
      return '<button type="button" class="od-cc-hit" data-cc-open="' + esc(r.id) + '"><strong>' + esc(r.title) + '</strong><span>' +
        esc(r.hits.slice(0, 5).join(' · ')) + (r.hits.length > 5 ? ' +' + (r.hits.length - 5) : '') + '</span></button>';
    }).join('');
    out.querySelectorAll('[data-cc-open]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-cc-open');
        if (window.huginCaseSetActive) window.huginCaseSetActive(id);
        if (typeof skiftFane === 'function') skiftFane('case-tab', document.querySelector('.main-tabs li[data-case-tab]'));
      });
    });
  }
  function renderList() {
    var box = document.getElementById('od-cc-cases');
    if (!box) return;
    var cases = readCases();
    cases.forEach(function (c) { var id = String(c.id || ''); if (!state.selected[id]) state.selected[id] = 'in'; });
    box.innerHTML = cases.length ? cases.map(function (c) {
      var id = String(c.id || '');
      var st = state.selected[id] === 'ex' ? 'ex' : 'in';
      return '<button type="button" class="od-cc-case ' + st + '" data-cc-id="' + esc(id) + '" aria-pressed="' + (st === 'in') + '"><span class="od-cc-mark">' + (st === 'in' ? '✓' : '–') + '</span><span>' + esc(caseTitle(c)) + '</span></button>';
    }).join('') : '<div class="od-cc-empty">' + esc(T.noCases) + '</div>';
    box.querySelectorAll('[data-cc-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-cc-id');
        state.selected[id] = state.selected[id] === 'ex' ? 'in' : 'ex';
        renderList(); run();
      });
    });
    renderSummary();
  }
  function renderSummary() {
    var el = document.getElementById('od-cc-summary');
    if (!el) return;
    var inc = 0, exc = 0;
    Object.keys(state.selected).forEach(function (k) { if (state.selected[k] === 'in') inc++; else if (state.selected[k] === 'ex') exc++; });
    el.textContent = inc + ' ' + T.included + (exc ? ' · ' + exc + ' ' + T.excluded : '');
  }
  function setAll(mode) {
    var cases = readCases();
    cases.forEach(function (c) {
      var id = String(c.id || '');
      if (mode === 'all') state.selected[id] = 'in';
      else if (mode === 'none') state.selected[id] = 'ex';
      else state.selected[id] = state.selected[id] === 'ex' ? 'in' : 'ex';
    });
    renderList(); run();
  }
  function open(query) {
    var panel = document.getElementById('od-cc-panel');
    if (!panel) return;
    if (query != null) { state.query = String(query); var inp = document.getElementById('od-cc-query'); if (inp) inp.value = state.query; }
    panel.hidden = false; state.open = true;
    /* v9.601: ignore the click that opened the panel from an external button */
    state.guardUntil = Date.now() + 350;
    renderList();
    var inp = document.getElementById('od-cc-query');
    if (inp && !state.query) inp.focus();
    run();
  }
  function close() { var panel = document.getElementById('od-cc-panel'); if (panel) panel.hidden = true; state.open = false; }
  window.odCaseCrossCheck = function (query) {
    if (query == null) {
      var q = document.getElementById('dork-quick');
      if (!q || !q.value.trim()) q = document.getElementById('dork-output');
      query = q ? q.value || q.textContent || '' : '';
    }
    open(query);
  };
  function init() {
    var panel = document.getElementById('od-cc-panel');
    if (!panel) return;
    var inp = document.getElementById('od-cc-query');
    if (inp) inp.addEventListener('input', function () { state.query = inp.value; run(); });
    if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); run(); } });
    panel.querySelectorAll('[data-cc-all]').forEach(function (b) { b.addEventListener('click', function () { setAll(b.getAttribute('data-cc-all')); }); });
    var runBtn = document.getElementById('od-cc-run'); if (runBtn) runBtn.addEventListener('click', run);
    var closeBtn = document.getElementById('od-cc-close'); if (closeBtn) closeBtn.addEventListener('click', close);
    document.addEventListener('click', function (e) {
      if (!state.open) return;
      if (Date.now() < (state.guardUntil || 0)) return;
      if (!e.target.isConnected) return; /* clicked control re-rendered itself */
      if (panel.contains(e.target) || (e.target.closest && e.target.closest('[onclick*="odCaseCrossCheck"], .od-case-cross-btn'))) return;
      close();
    });
    renderList(); run();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
/* v9.605: local geolocation lab – coordinate conversion, triangulation and KML/GPX import-export.
   Everything runs in the browser; no API keys. */
(function () {
  'use strict';
  function el(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  var T = {
    title: 'Coordinate lab',
    hint: 'Paste coordinates in any common format and convert between them locally.',
    ph: '55.6761, 12.5683 · 55°40\'34"N 12°34\'06"E · 32U 511000 6170000 · u4pruydqqvj',
    out: 'Converted values',
    bad: 'Could not read the coordinates.',
    triTitle: 'Triangulation',
    triHint: 'Two bearings from known points give a crossing point. Format: lat, lon, bearing',
    triA: 'Point A',
    triB: 'Point B',
    triOut: 'Crossing point',
    triBad: 'Enter two valid points with bearings.',
    fileTitle: 'KML / GPX import & export',
    fileHint: 'Import waypoints from KML/KML/GPX or export the current points.',
    importBtn: 'Import file',
    exportKml: 'Export KML',
    exportGpx: 'Export GPX',
    points: 'Imported points',
    noPoints: 'No points yet.',
    copied: 'Copied'
  };
  function toast(m) { if (window.odToast) try { odToast(m, 'success'); } catch (e) { } }

  /* ---------- coordinate parsing ---------- */
  function parseCoords(text) {
    var t = String(text || '').trim();
    if (!t) return null;
    var m;
    // decimal "lat, lon" or "lat lon"
    m = t.match(/^(-?\d{1,3}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)$/);
    if (m) return { lat: +m[1], lon: +m[2] };
    // DMS
    var dms = /(-?\d{1,3})[°\s]+(\d{1,2})['′\s]+(\d{1,2}(?:\.\d+)?)["″\s]*([NSEW])/gi;
    var parts = [], mm;
    while ((mm = dms.exec(t))) {
      var v = Math.abs(+mm[1]) + (+mm[2]) / 60 + (+mm[3]) / 3600;
      if (/[SW]/i.test(mm[4]) || +mm[1] < 0) v = -v;
      parts.push({ v: v, a: mm[4].toUpperCase() });
    }
    if (parts.length === 2) {
      var lat = parts.find(function (p) { return p.a === 'N' || p.a === 'S'; });
      var lon = parts.find(function (p) { return p.a === 'E' || p.a === 'W'; });
      if (lat && lon) return { lat: lat.v, lon: lon.v };
    }
    // geohash
    if (/^[0123456789bcdefghjkmnpqrstuvwxyz]{4,12}$/i.test(t)) { var g = geohashDecode(t.toLowerCase()); if (g) return g; }
    // MGRS / UTM "32U 511000 6170000"
    m = t.match(/^(\d{1,2})\s*([C-HJ-NP-X])\s+(\d{4,7})\s+(\d{4,7})$/i);
    if (m) return utmToLatLon(+m[1], m[2].toUpperCase(), +m[3], +m[4]);
    // Plus code (Open Location Code), e.g. 9F4MG7X5+XX
    if (/^[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{0,3}$/i.test(t)) { var pl = plusDecode(t.toUpperCase()); if (pl) return pl; }
    return null;
  }

  /* ---------- formats ---------- */
  function toDMS(v, pos, neg) {
    var h = v < 0 ? neg : pos; v = Math.abs(v);
    var d = Math.floor(v), m = Math.floor((v - d) * 60), s = (((v - d) * 60) - m) * 60;
    return d + '°' + m + "'" + s.toFixed(1) + '"' + h;
  }
  function utmZone(lat, lon) {
    var z = Math.floor((lon + 180) / 6) + 1;
    var band = 'CDEFGHJKLMNPQRSTUVWX'[Math.max(0, Math.min(19, Math.floor((lat + 80) / 8)))];
    if (lat >= 72 && lat <= 84 && lon >= 0 && lon <= 42) { if (lon < 9) { z = 31; band = 'X'; } else if (lon < 21) { z = 33; band = 'X'; } else if (lon < 33) { z = 35; band = 'X'; } else if (lon < 42) { z = 37; band = 'X'; } }
    if (lat >= 56 && lat < 64 && lon >= 3 && lon < 12) z = 32;
    return { zone: z, band: band };
  }
  function latLonToUtm(lat, lon) {
    var z = utmZone(lat, lon), zone = z.zone;
    var a = 6378137.0, f = 1 / 298.257223563, k0 = 0.9996;
    var e2 = f * (2 - f), ep2 = e2 / (1 - e2);
    var phi = lat * Math.PI / 180, lam = lon * Math.PI / 180;
    var lam0 = ((zone - 1) * 6 - 180 + 3) * Math.PI / 180;
    var N = a / Math.sqrt(1 - e2 * Math.sin(phi) * Math.sin(phi));
    var Tt = Math.tan(phi) * Math.tan(phi);
    var C = ep2 * Math.cos(phi) * Math.cos(phi);
    var A = (lam - lam0) * Math.cos(phi);
    var M = a * ((1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 * e2 * e2 / 256) * phi - (3 * e2 / 8 + 3 * e2 * e2 / 32 + 45 * e2 * e2 * e2 / 1024) * Math.sin(2 * phi) + (15 * e2 * e2 / 256 + 45 * e2 * e2 * e2 / 1024) * Math.sin(4 * phi) - (35 * e2 * e2 * e2 / 3072) * Math.sin(6 * phi));
    var east = k0 * N * (A + (1 - Tt + C) * A * A * A / 6 + (5 - 18 * Tt + Tt * Tt + 72 * C - 58 * ep2) * A * A * A * A * A / 120) + 500000;
    var north = k0 * (M + N * Math.tan(phi) * (A * A / 2 + (5 - Tt + 9 * C + 4 * C * C) * A * A * A * A / 24 + (61 - 58 * Tt + Tt * Tt + 600 * C - 330 * ep2) * Math.pow(A, 6) / 720));
    if (lat < 0) north += 10000000;
    return { zone: zone, band: z.band, east: Math.round(east), north: Math.round(north) };
  }
  function utmToLatLon(zone, band, easting, northing) {
    var a = 6378137.0, f = 1 / 298.257223563, k0 = 0.9996;
    var e2 = f * (2 - f), e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
    var x = easting - 500000, y = northing;
    if ('CDEFGHJKLM'.indexOf(band) >= 0) y -= 10000000;
    var M = y / k0, mu = M / (a * (1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 * e2 * e2 / 256));
    var phi1 = mu + (3 * e1 / 2 - 27 * Math.pow(e1, 3) / 32) * Math.sin(2 * mu) + (21 * e1 * e1 / 16 - 55 * Math.pow(e1, 4) / 32) * Math.sin(4 * mu) + (151 * Math.pow(e1, 3) / 96) * Math.sin(6 * mu);
    var C1 = e2 / (1 - e2) * Math.cos(phi1) * Math.cos(phi1);
    var T1 = Math.tan(phi1) * Math.tan(phi1);
    var N1 = a / Math.sqrt(1 - e2 * Math.sin(phi1) * Math.sin(phi1));
    var R1 = a * (1 - e2) / Math.pow(1 - e2 * Math.sin(phi1) * Math.sin(phi1), 1.5);
    var D = x / (N1 * k0);
    var lat = phi1 - (N1 * Math.tan(phi1) / R1) * (D * D / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * (e2 / (1 - e2))) * Math.pow(D, 4) / 24 + (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * (e2 / (1 - e2)) - 3 * C1 * C1) * Math.pow(D, 6) / 720);
    var lon = (D - (1 + 2 * T1 + C1) * Math.pow(D, 3) / 6 + (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * (e2 / (1 - e2)) + 24 * T1 * T1) * Math.pow(D, 5) / 120) / Math.cos(phi1);
    return { lat: lat * 180 / Math.PI, lon: ((zone - 1) * 6 - 180 + 3) + lon * 180 / Math.PI };
  }
  var GH = '0123456789bcdefghjkmnpqrstuvwxyz';
  function geohashEncode(lat, lon, len) {
    len = len || 9; var out = '', even = true, bits = 0, ch = 0, minLat = -90, maxLat = 90, minLon = -180, maxLon = 180;
    while (out.length < len) {
      if (even) { var midLon = (minLon + maxLon) / 2; if (lon >= midLon) { ch = ch * 2 + 1; minLon = midLon; } else { ch = ch * 2; maxLon = midLon; } }
      else { var midLat = (minLat + maxLat) / 2; if (lat >= midLat) { ch = ch * 2 + 1; minLat = midLat; } else { ch = ch * 2; maxLat = midLat; } }
      even = !even;
      if (++bits === 5) { out += GH[ch]; bits = 0; ch = 0; }
    }
    return out;
  }
  function geohashDecode(h) {
    var even = true, minLat = -90, maxLat = 90, minLon = -180, maxLon = 180;
    for (var i = 0; i < h.length; i++) {
      var c = GH.indexOf(h[i]); if (c < 0) return null;
      for (var b = 4; b >= 0; b--) {
        var bit = (c >> b) & 1;
        if (even) { var midLon = (minLon + maxLon) / 2; if (bit) minLon = midLon; else maxLon = midLon; }
        else { var midLat = (minLat + maxLat) / 2; if (bit) minLat = midLat; else maxLat = midLat; }
        even = !even;
      }
    }
    return { lat: (minLat + maxLat) / 2, lon: (minLon + maxLon) / 2 };
  }
  var OLC = '23456789CFGHJMPQRVWX';
  function plusDecode(code) {
    code = code.replace(/0/g, '2'); // padding
    var sep = code.indexOf('+'); if (sep < 0) return null;
    var trimmed = code.replace(/\+/, '').replace(/0+$/, '');
    var lat = -90, lon = -180, res = 20;
    for (var i = 0; i < trimmed.length; i++) {
      var idx = OLC.indexOf(trimmed[i]); if (idx < 0) return null;
      res /= i === 0 ? 4 : 5;
      if (i % 2 === 0) lon += (idx % 4) * res; else lat += Math.floor(idx / 4) * res;
    }
    var sepLat = Math.floor((trimmed.length + 1) / 2);
    // OLC interleaves; this simple decode is accurate enough for a centre point
    return { lat: lat + res, lon: lon + res };
  }
  function mgrsApprox(lat, lon) {
    var u = latLonToUtm(lat, lon);
    var e100 = Math.floor(u.east / 100000), n100 = Math.floor(u.north / 100000);
    var E = 'ABCDEFGHJKLMNPQRSTUVWXYZ', N = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    var colBase = ((u.zone - 1) % 3) * 8;
    var eStr = E[colBase + e100 - 1] || '';
    var nStr = N[(n100 + (u.zone % 2 ? 0 : 5)) % 20] || '';
    return u.zone.toString().padStart(2, '0') + u.band + ' ' + eStr + nStr + ' ' + String(Math.floor(u.east % 100000)).padStart(5, '0') + ' ' + String(Math.floor(u.north % 100000)).padStart(5, '0');
  }

  /* ---------- UI ---------- */
  function renderCoord() {
    var out = el('gt-lab-out'); if (!out) return;
    var p = parseCoords(el('gt-lab-input').value);
    if (!p || !isFinite(p.lat) || !isFinite(p.lon)) { out.innerHTML = '<div class="od-cc-empty">' + esc(T.bad) + '</div>'; return; }
    var u = latLonToUtm(p.lat, p.lon);
    var rows = [
      ['Decimal', p.lat.toFixed(6) + ', ' + p.lon.toFixed(6)],
      ['DMS', toDMS(p.lat, 'N', 'S') + ' ' + toDMS(p.lon, 'E', 'W')],
      ['UTM', u.zone + u.band + ' ' + u.east + ' ' + u.north],
      ['MGRS', mgrsApprox(p.lat, p.lon)],
      ['Geohash', geohashEncode(p.lat, p.lon, 9)],
      ['Geo URI', 'geo:' + p.lat.toFixed(6) + ',' + p.lon.toFixed(6)]
    ];
    out.innerHTML = rows.map(function (r) { return '<div class="od-lab-row"><span>' + esc(r[0]) + '</span><code>' + esc(r[1]) + '</code><button type="button" class="hc-mini" data-lab-copy="' + esc(r[1]) + '">⧉</button></div>'; }).join('');
    out.querySelectorAll('[data-lab-copy]').forEach(function (b) { b.addEventListener('click', function () { try { navigator.clipboard.writeText(b.getAttribute('data-lab-copy')); toast(T.copied); } catch (e) { } }); });
    if (window.gtAddMarker) try { gtAddMarker({ latitude: p.lat, longitude: p.lon }, 'Coordinate lab'); } catch (e) { }
  }
  function parsePoint(text) {
    var p = parseCoords(text);
    return p && isFinite(p.lat) && isFinite(p.lon) ? p : null;
  }
  function bearingTo(a, brg, b, brg2) {
    // great-circle intersection of two initial bearings
    var toRad = Math.PI / 180, toDeg = 180 / Math.PI;
    var φ1 = a.lat * toRad, λ1 = a.lon * toRad, θ1 = brg * toRad, φ2 = b.lat * toRad, λ2 = b.lon * toRad, θ2 = brg2 * toRad;
    var dφ = φ2 - φ1, dλ = λ2 - λ1;
    var δ12 = 2 * Math.asin(Math.sqrt(Math.sin(dφ / 2) * Math.sin(dφ / 2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(dλ / 2) * Math.sin(dλ / 2)));
    if (!isFinite(δ12) || δ12 < 1e-9) return null;
    var θa = Math.atan2(Math.sin(dλ) * Math.cos(φ2), Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(dλ));
    var θb = Math.atan2(Math.sin(-dλ) * Math.cos(φ1), Math.cos(φ2) * Math.sin(φ1) - Math.sin(φ2) * Math.cos(φ1) * Math.cos(-dλ));
    var α1 = θ1 - θa, α2 = θ2 - θb;
    var α3 = Math.acos(-Math.cos(α1) * Math.cos(α2) + Math.sin(α1) * Math.sin(α2) * Math.cos(δ12));
    var σ13 = Math.atan2(Math.sin(δ12) * Math.sin(α1) * Math.sin(α2), Math.cos(α2) + Math.cos(α1) * Math.cos(α3));
    var φ3 = Math.asin(Math.sin(φ1) * Math.cos(σ13) + Math.cos(φ1) * Math.sin(σ13) * Math.cos(θ1));
    var λ3 = λ1 + Math.atan2(Math.sin(θ1) * Math.sin(σ13) * Math.cos(φ1), Math.cos(σ13) - Math.sin(φ1) * Math.sin(φ3));
    return { lat: φ3 * toDeg, lon: ((λ3 * toDeg + 540) % 360) - 180, distKm: σ13 * 6371.0088 };
  }
  function renderTri() {
    var out = el('gt-tri-out'); if (!out) return;
    function parseLine(v) {
      var m = String(v || '').match(/^\s*(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)\s*$/);
      return m ? { lat: +m[1], lon: +m[2], brg: +m[3] } : null;
    }
    var a = parseLine(el('gt-tri-a').value), b = parseLine(el('gt-tri-b').value);
    if (!a || !b) { out.innerHTML = '<div class="od-cc-empty">' + esc(T.triBad) + '</div>'; return; }
    var res = bearingTo(a, a.brg, b, b.brg);
    if (!res) { out.innerHTML = '<div class="od-cc-empty">' + esc(T.triBad) + '</div>'; return; }
    out.innerHTML = '<div class="od-lab-row"><span>' + esc(T.triOut) + '</span><code>' + res.lat.toFixed(5) + ', ' + res.lon.toFixed(5) + '</code><button type="button" class="hc-mini" data-tri-copy="1">⧉</button></div><div class="od-lab-row"><span>Distance A</span><code>' + res.distKm.toFixed(2) + ' km</code></div>';
    var cp = out.querySelector('[data-tri-copy]');
    if (cp) cp.addEventListener('click', function () { try { navigator.clipboard.writeText(res.lat.toFixed(6) + ', ' + res.lon.toFixed(6)); toast(T.copied); } catch (e) { } });
    if (window.gtAddMarker) try { gtAddMarker({ latitude: res.lat, longitude: res.lon }, 'Triangulation'); } catch (e) { }
    if (window.gtMap && window.L) { try { L.polyline([[a.lat, a.lon], [res.lat, res.lon], [b.lat, b.lon]], { color: '#22d3ee', dashArray: '5 5' }).addTo(gtMap); gtMap.fitBounds([[a.lat, a.lon], [b.lat, b.lon], [res.lat, res.lon]], { padding: [25, 25] }); } catch (e) { } }
  }
  var labPoints = [];
  function renderPoints() {
    var out = el('gt-lab-points'); if (!out) return;
    out.innerHTML = labPoints.length ? '<div class="od-lab-list">' + labPoints.map(function (p, i) { return '<div class="od-lab-row"><span>#' + (i + 1) + '</span><code>' + p.lat.toFixed(5) + ', ' + p.lon.toFixed(5) + (p.name ? ' · ' + esc(p.name) : '') + '</code></div>'; }).join('') + '</div>' : '<div class="od-cc-empty">' + esc(T.noPoints) + '</div>';
  }
  function importFile(input) {
    var f = input.files && input.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      var txt = String(r.result || '');
      var pts = [], m;
      var re = /<(?:Placemark|wpt|trkpt|rtept)\b[\s\S]*?<\/(?:Placemark|wpt|trkpt|rtept)>/gi;
      while ((m = re.exec(txt))) {
        var block = m[0];
        var coord = block.match(/<coordinates>\s*([-\d.]+)\s*,\s*([-\d.]+)/i) || block.match(/<(?:trkpt|wpt|rtept)[^>]*lat="([-\d.]+)"[^>]*lon="([-\d.]+)"/i);
        var name = block.match(/<name>([\s\S]*?)<\/name>/i);
        if (coord) {
          var lon = parseFloat(coord[1]), lat = parseFloat(coord[2]);
          if (/<(?:trkpt|wpt|rtept)/i.test(block) && /lat="/i.test(block)) { lat = parseFloat(coord[1]); lon = parseFloat(coord[2]); }
          if (isFinite(lat) && isFinite(lon)) pts.push({ lat: lat, lon: lon, name: name ? name[1].replace(/<[^>]+>/g, '').trim().slice(0, 80) : '' });
        }
      }
      labPoints = labPoints.concat(pts);
      renderPoints();
      pts.forEach(function (p) { if (window.gtAddMarker) try { gtAddMarker({ latitude: p.lat, longitude: p.lon }, p.name || 'KML/GPX'); } catch (e) { } });
      if (window.odToast) odToast(pts.length + ' points imported', 'success');
      input.value = '';
    };
    r.readAsText(f);
  }
  function exportFile(kind) {
    if (!labPoints.length) { if (window.odToast) odToast(T.noPoints, 'warn'); return; }
    var text, name, mime;
    if (kind === 'gpx') {
      text = '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Hugin OSINT" xmlns="http://www.topografix.com/GPX/1/1">\n' + labPoints.map(function (p) { return '  <wpt lat="' + p.lat + '" lon="' + p.lon + '"><name>' + esc(p.name || 'Hugin point') + '</name></wpt>'; }).join('\n') + '\n</gpx>\n';
      name = 'hugin-points.gpx'; mime = 'application/gpx+xml';
    } else {
      text = '<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document>' + labPoints.map(function (p) { return '<Placemark><name>' + esc(p.name || 'Hugin point') + '</name><Point><coordinates>' + p.lon + ',' + p.lat + ',0</coordinates></Point></Placemark>'; }).join('') + '</Document></kml>';
      name = 'hugin-points.kml'; mime = 'application/vnd.google-earth.kml+xml';
    }
    var blob = new Blob([text], { type: mime });
    if (window.odEncNativeDownload) { window.odEncNativeDownload(blob, name); return; }
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }
  window.odGeoLabExport = exportFile;
  function init() {
    if (!el('gt-lab-input')) return;
    el('gt-lab-input').addEventListener('input', renderCoord);
    el('gt-lab-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); renderCoord(); } });
    ['gt-tri-a', 'gt-tri-b'].forEach(function (id) { if (el(id)) el(id).addEventListener('input', renderTri); });
    if (el('gt-lab-file')) el('gt-lab-file').addEventListener('change', function () { importFile(this); });
    renderCoord(); renderTri(); renderPoints();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
/* v9.618: Claim check – run one claim against an official and an independent source set,
   side by side. It does not judge the claim; it only shows where to look. */
(function () {
  'use strict';
  function el(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  var SETS = {
    official: {
      title: 'Official sources',
      items: [
        ['Court records', 'site:courtlistener.com OR site:curia.europa.eu OR site:hudoc.echr.coe.int'],
        ['Government', 'site:gov OR site:gov.uk OR site:europa.eu'],
        ['Legislation', 'site:eur-lex.europa.eu OR site:legislation.gov.uk OR site:congress.gov'],
        ['Statistics', 'site:un.org OR site:worldbank.org OR site:oecd.org'],
        ['National archives', 'site:archives.gov OR site:nationalarchives.gov.uk OR site:bundesarchiv.de']
      ]
    },
    independent: {
      title: 'Independent sources',
      items: [
        ['Investigative media', 'site:occrp.org OR site:icij.org OR site:bellingcat.com'],
        ['Fact checkers', 'site:politifact.com OR site:fullfact.org OR site:snopes.com OR site:factcheck.org'],
        ['NGO / civil society', 'site:hrw.org OR site:amnesty.org OR site:aclu.org OR site:btselem.org'],
        ['Academic', 'site:scholar.google.com OR site:semanticscholar.org OR site:openalex.org'],
        ['Archives', 'site:ushmm.org OR site:yadvashem.org OR site:arolsen-archives.org']
      ]
    }
  };
  function buildQuery(claim, tpl) {
    var c = String(claim || '').trim().replace(/\s+/g, ' ');
    if (!c) return '';
    return tpl + ' ' + (/\s/.test(c) ? '"' + c.replace(/"/g, '') + '"' : c);
  }
  function render() {
    var out = el('od-claim-out'); if (!out) return;
    var claim = (el('od-claim-input') || {}).value || '';
    if (!claim.trim()) { out.innerHTML = '<div class="od-cc-empty">Write a claim first.</div>'; return; }
    var html = '';
    ['official', 'independent'].forEach(function (k) {
      var set = SETS[k];
      html += '<div class="od-claim-set"><h4>' + esc(set.title) + '</h4>';
      set.items.forEach(function (it) {
        var q = buildQuery(claim, it[1]);
        var url = 'https://www.google.com/search?q=' + encodeURIComponent(q);
        html += '<a class="od-claim-link" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer"><b>' + esc(it[0]) + '</b><span>' + esc(q) + '</span></a>';
      });
      html += '</div>';
    });
    out.innerHTML = html + '<p class="od-claim-note">These are search entry points, not a verdict. Compare the primary documents on both sides.</p>';
  }
  window.odClaimCheck = function (claim) {
    var panel = el('od-claim-panel'); if (!panel) return;
    if (claim != null && el('od-claim-input')) el('od-claim-input').value = String(claim);
    panel.hidden = false;
    render();
    var inp = el('od-claim-input'); if (inp && claim == null) inp.focus();
  };
  function init() {
    if (!el('od-claim-input')) return;
    el('od-claim-input').addEventListener('input', render);
    el('od-claim-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); render(); } });
    var run = el('od-claim-run'); if (run) run.addEventListener('click', render);
    var close = el('od-claim-close'); if (close) close.addEventListener('click', function () { var p = el('od-claim-panel'); if (p) p.hidden = true; });
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
/* v9.623: Screenshot archive - local evidence gallery (IndexedDB), SHA-256, attach to case. */
(function () {
  'use strict';
  var DB = 'hugin_shots_v1', STORE = 'shots', META = 'hugin_shot_meta_v1';
  var db = null, shots = [];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function openDb() {
    return new Promise(function (res, rej) {
      if (db) return res(db);
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(STORE, { keyPath: 'id' }); };
      r.onsuccess = function () { db = r.result; res(db); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function tx(mode) { return db.transaction(STORE, mode).objectStore(STORE); }
  function loadAll() { return openDb().then(function () { return new Promise(function (res) { var r = tx('readonly').getAll(); r.onsuccess = function () { shots = r.result || []; res(shots); }; r.onerror = function () { res(shots); }; }); }); }
  function put(rec) { return openDb().then(function () { return new Promise(function (res, rej) { var r = tx('readwrite').put(rec); r.onsuccess = function () { res(); }; r.onerror = function () { rej(r.error); }; }); }); }
  function del(id) { return openDb().then(function () { return new Promise(function (res) { var r = tx('readwrite').delete(id); r.onsuccess = r.onerror = function () { res(); }; }); }); }
  function sha256(buf) { return crypto.subtle.digest('SHA-256', buf).then(function (h) { return [].map.call(new Uint8Array(h), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }); }
  function blobToDataUrl(b) { return new Promise(function (res) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.readAsDataURL(b); }); }
  function thumb(dataUrl) {
    return new Promise(function (res) {
      var img = new Image();
      img.onload = function () {
        var max = 320, w = img.width, h = img.height, s = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        try { res(c.toDataURL('image/jpeg', 0.7)); } catch (e) { res(dataUrl); }
      };
      img.onerror = function () { res(dataUrl); };
      img.src = dataUrl;
    });
  }
  function toast(m, k) { if (window.odToast) odToast(m, k || 'success'); }

  function addBlob(blob, sourceUrl, note) {
    if (!blob || !/^image\//.test(blob.type || '')) { toast('Only image files are supported', 'warn'); return Promise.resolve(); }
    if (shots.length >= 300) { toast('Archive is full (300) - delete some first', 'warn'); return Promise.resolve(); }
    return blob.arrayBuffer().then(sha256).then(function (h) {
      return blobToDataUrl(blob).then(function (du) {
        return thumb(du).then(function (th) {
          var rec = { id: 'sh_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6), name: blob.name || 'screenshot', type: blob.type, size: blob.size, sha256: h, sourceUrl: sourceUrl || '', note: note || '', capturedAt: new Date().toISOString(), blob: blob, thumb: th };
          return put(rec).then(function () { shots.unshift(rec); render(); toast('Screenshot archived'); });
        });
      });
    }).catch(function () { toast('Could not read the image', 'error'); });
  }

  function card() { return document.getElementById('od-shot-card'); }
  function render() {
    var box = document.getElementById('od-shot-gallery'); if (!box) return;
    var cnt = document.getElementById('od-shot-count'); if (cnt) cnt.textContent = String(shots.length);
    if (!shots.length) { box.innerHTML = '<div class="od-shot-empty">No screenshots yet. Upload, paste (Ctrl+V) or drop images here.</div>'; return; }
    box.innerHTML = shots.map(function (s) {
      return '<div class="od-shot-item" data-shot="' + esc(s.id) + '">' +
        '<img class="od-shot-th" src="' + esc(s.thumb) + '" alt="' + esc(s.name) + '" loading="lazy">' +
        '<div class="od-shot-meta"><b>' + esc(s.name) + '</b>' +
        '<small>' + esc((s.sha256 || '').slice(0, 12)) + '… · ' + esc(String(s.size)) + ' B</small>' +
        (s.sourceUrl ? '<small class="od-shot-src">' + esc(s.sourceUrl) + '</small>' : '') +
        '<div class="od-shot-act">' +
        '<button type="button" data-shot-view="' + esc(s.id) + '">View</button>' +
        '<button type="button" data-shot-case="' + esc(s.id) + '">To case</button>' +
        '<button type="button" data-shot-dl="' + esc(s.id) + '">Download</button>' +
        '<button type="button" data-shot-del="' + esc(s.id) + '">✕</button>' +
        '</div></div></div>';
    }).join('');
  }

  function find(id) { return shots.filter(function (s) { return s.id === id; })[0]; }
  function view(id) {
    var s = find(id); if (!s) return;
    var url = URL.createObjectURL(s.blob);
    var ov = document.createElement('div'); ov.className = 'od-shot-modal';
    ov.innerHTML = '<div class="od-shot-modal-box"><div class="od-shot-modal-head"><b>' + esc(s.name) + '</b><button type="button" class="od-shot-x">✕</button></div>' +
      '<img src="' + url + '" alt="' + esc(s.name) + '"><div class="od-shot-modal-meta"><code>' + esc(s.sha256) + '</code>' +
      '<label>Source URL <input type="text" class="od-shot-url" value="' + esc(s.sourceUrl) + '" placeholder="https://…"></label>' +
      '<label>Note <input type="text" class="od-shot-note" value="' + esc(s.note) + '" placeholder="What does this show?"></label>' +
      '<button type="button" class="od-shot-save">Save metadata</button></div></div>';
    document.body.appendChild(ov);
    function close() { URL.revokeObjectURL(url); ov.remove(); }
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.classList.contains('od-shot-x')) close(); });
    ov.querySelector('.od-shot-save').addEventListener('click', function () {
      s.sourceUrl = ov.querySelector('.od-shot-url').value.trim(); s.note = ov.querySelector('.od-shot-note').value.trim();
      put(s).then(function () { render(); toast('Metadata saved'); close(); });
    });
  }
  function toCase(id) {
    var s = find(id); if (!s) return;
    if (typeof window.huginCaseAddShot !== 'function') { toast('Case module not ready', 'error'); return; }
    blobToDataUrl(s.blob).then(function (du) { window.huginCaseAddShot({ name: s.name, sha256: s.sha256, size: s.size, sourceUrl: s.sourceUrl, note: s.note, capturedAt: s.capturedAt, dataUrl: du }); });
  }
  function download(id) { var s = find(id); if (!s) return; var a = document.createElement('a'); a.href = URL.createObjectURL(s.blob); a.download = s.name || 'screenshot.png'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); }
  function remove(id) { del(id).then(function () { shots = shots.filter(function (s) { return s.id !== id; }); render(); }); }
  function exportManifest() {
    var man = shots.map(function (s) { return { id: s.id, name: s.name, type: s.type, size: s.size, sha256: s.sha256, sourceUrl: s.sourceUrl, note: s.note, capturedAt: s.capturedAt }; });
    var txt = JSON.stringify({ app: 'HUGIN', kind: 'screenshot-archive', exportedAt: new Date().toISOString(), count: man.length, shots: man }, null, 2);
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = 'hugin-screenshot-archive.json'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  function build() {
    var tab = document.getElementById('bc-img-tab'); if (!tab || card()) return;
    var grid = tab.querySelector('.grid-2') || tab;
    var d = document.createElement('details'); d.className = 'card'; d.id = 'od-shot-card';
    d.innerHTML = '<summary><span>Screenshot archive</span><span class="od-sum-count" id="od-shot-count">0</span></summary>' +
      '<div class="od-shot-body">' +
      '<p class="od-shot-hint">Local evidence gallery. Images are hashed (SHA-256) and stored only in this browser. Attach them to the active case.</p>' +
      '<div class="od-shot-drop" id="od-shot-drop">Drop images here, paste (Ctrl+V), or <label class="od-shot-pick">choose files<input type="file" id="od-shot-file" accept="image/*" multiple hidden></label></div>' +
      '<div class="od-shot-actions"><button type="button" id="od-shot-export">Export manifest</button><button type="button" id="od-shot-clear">Clear all</button></div>' +
      '<div class="od-shot-gallery" id="od-shot-gallery"></div>' +
      '</div>';
    grid.appendChild(d);
    document.getElementById('od-shot-file').addEventListener('change', function (e) { [].forEach.call(e.target.files || [], function (f) { addBlob(f, '', ''); }); e.target.value = ''; });
    var drop = document.getElementById('od-shot-drop');
    drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('over'); });
    drop.addEventListener('dragleave', function () { drop.classList.remove('over'); });
    drop.addEventListener('drop', function (e) { e.preventDefault(); drop.classList.remove('over'); [].forEach.call((e.dataTransfer && e.dataTransfer.files) || [], function (f) { addBlob(f, '', ''); }); });
    document.getElementById('od-shot-export').addEventListener('click', exportManifest);
    document.getElementById('od-shot-clear').addEventListener('click', function () { if (!confirm('Delete all archived screenshots?')) return; openDb().then(function () { return new Promise(function (res) { var r = tx('readwrite').clear(); r.onsuccess = r.onerror = function () { res(); }; }); }).then(function () { shots = []; render(); }); });
    d.addEventListener('click', function (e) {
      var t = e.target;
      if (t.dataset.shotView) view(t.dataset.shotView);
      else if (t.dataset.shotCase) toCase(t.dataset.shotCase);
      else if (t.dataset.shotDl) download(t.dataset.shotDl);
      else if (t.dataset.shotDel) remove(t.dataset.shotDel);
    });
    document.addEventListener('paste', function (e) {
      var tabEl = document.getElementById('bc-img-tab'); if (!tabEl || !tabEl.classList.contains('active')) return;
      var items = (e.clipboardData && e.clipboardData.items) || [];
      [].forEach.call(items, function (it) { if (it.type && /^image\//.test(it.type)) { var f = it.getAsFile(); if (f) addBlob(f, '', ''); } });
    });
    loadAll().then(render);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
  window.addEventListener('load', function () { build(); loadAll().then(render); });
  window.odShotAdd = addBlob;
})();
/* v9.623: geo: deep-links - open geo:lat,lon links and #geo= hashes on the Geo map. */
(function () {
  'use strict';
  function parseGeo(raw) {
    if (!raw) return null;
    var s = String(raw).trim();
    var zoom = null, label = '';
    if (/^geo:/i.test(s)) {
      s = s.replace(/^geo:/i, '');
      var parts = s.split(';');
      var coords = parts[0].split(',');
      for (var i = 1; i < parts.length; i++) {
        var kv = parts[i].split('=');
        if (/^z$/i.test((kv[0] || '').trim())) zoom = Number(kv[1]);
      }
      var lat = Number(coords[0]), lon = Number(coords[1]);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
      return { lat: lat, lon: lon, zoom: zoom, label: 'geo: link' };
    }
    s = s.replace(/^#?geo=/i, '');
    var seg = s.split(',');
    var la = Number(seg[0]), lo = Number(seg[1]);
    if (!Number.isFinite(la) || !Number.isFinite(lo)) return null;
    if (seg[2] != null && seg[2] !== '' && Number.isFinite(Number(seg[2]))) zoom = Number(seg[2]);
    if (seg[3]) label = decodeURIComponent(seg.slice(3).join(','));
    return { lat: la, lon: lo, zoom: zoom, label: label || 'geo: link' };
  }
  function openGeo(p) {
    if (!p) return;
    try {
      var li = document.querySelector('[onclick*="skiftFane(\'geo-tab\'"]');
      if (typeof window.skiftFane === 'function' && li) window.skiftFane('geo-tab', li);
    } catch (e) {}
    setTimeout(function () {
      if (typeof window.gtOpenPoint === 'function') window.gtOpenPoint(p.lat, p.lon, p.label, p.zoom);
    }, 350);
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  }
  function fromHash() {
    var m = location.hash.match(/^#geo=(.+)$/i);
    if (m) openGeo(parseGeo('geo=' + m[1]));
  }
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="geo:"]') : null;
    if (!a) return;
    var p = parseGeo(a.getAttribute('href'));
    if (p) { e.preventDefault(); openGeo(p); }
  }, true);
  window.addEventListener('hashchange', fromHash);
  function build() {
    var tab = document.getElementById('geo-tab'); if (!tab || document.getElementById('od-geo-open-row')) return;
    var cardEl = tab.querySelector('.card'); if (!cardEl) return;
    var row = document.createElement('div'); row.className = 'od-geo-open'; row.id = 'od-geo-open-row';
    row.innerHTML = '<input type="text" id="od-geo-open-input" placeholder="geo:55.6761,12.5683 or 55.6761,12.5683,12" aria-label="Open geo link">' +
      '<button type="button" id="od-geo-open-btn">Open geo: link</button>';
    cardEl.appendChild(row);
    function go() { var p = parseGeo(document.getElementById('od-geo-open-input').value); if (p) openGeo(p); else if (window.odToast) odToast('Enter geo:lat,lon or lat,lon', 'warn'); }
    document.getElementById('od-geo-open-btn').addEventListener('click', go);
    document.getElementById('od-geo-open-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { build(); fromHash(); }); else { build(); fromHash(); }
  window.addEventListener('load', function () { build(); fromHash(); });
  window.odGeoParse = parseGeo;
  window.odGeoOpenLink = function (s) { openGeo(parseGeo(s)); };
})();
/* ===== v9.624: second wave of key-free OSINT tools =====
   Email header analyzer, DoH comparison, GLEIF ownership chain, PDF
   metadata, perceptual image hashes, favicon hash and image redaction.
   Everything that can run locally runs locally; network lookups use
   CORS-enabled key-free endpoints only. */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }
  function out(id, text) { var e = $(id); if (e) e.textContent = text == null ? '' : text; }
  function loading(id) { out(id, 'Working…'); }
  function fail(id, e) { out(id, 'Lookup failed: ' + ((e && e.message) || e || 'unknown error')); }
  function fetchJson(url, opts) {
    var fn = (typeof window.odFetch === 'function') ? window.odFetch : fetch;
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 12000) : null;
    var o = Object.assign({}, opts || {});
    if (o.timeout == null) o.timeout = 12000;
    if (ctrl && !o.signal) o.signal = ctrl.signal;
    return fn(url, o).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).finally(function () { if (timer) clearTimeout(timer); });
  }
  function bytesToHex(buf) {
    var b = new Uint8Array(buf), s = '';
    for (var i = 0; i < b.length; i++) s += (b[i] < 16 ? '0' : '') + b[i].toString(16);
    return s;
  }
  function sha256(buf) {
    if (!window.crypto || !crypto.subtle) return Promise.resolve('(Web Crypto unavailable)');
    return crypto.subtle.digest('SHA-256', buf).then(bytesToHex);
  }
  function isIp(v) {
    return /^(?:\d{1,3}\.){3}\d{1,3}$/.test(v) || (v.indexOf(':') > 0 && /^[0-9a-fA-F:.]+$/.test(v));
  }
  function domainOf(mail) {
    var m = String(mail || '').match(/@([^>\s,;]+)/);
    return m ? m[1].replace(/[)>]+$/, '').toLowerCase() : '';
  }

  /* ---------------- Email header analyzer ---------------- */
  function parseHeaderBlock(text) {
    var lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
    var headers = [], cur = null;
    lines.forEach(function (line) {
      if (/^[ \t]/.test(line) && cur) { cur.value += ' ' + line.trim(); return; }
      var m = line.match(/^([A-Za-z0-9!#$%&'*+.^_`|~-]+):[ \t]*(.*)$/);
      if (m) { cur = { name: m[1], value: m[2] }; headers.push(cur); }
    });
    return headers;
  }
  function headerValues(headers, name) {
    var n = name.toLowerCase();
    return headers.filter(function (h) { return h.name.toLowerCase() === n; }).map(function (h) { return h.value; });
  }
  function headerOne(headers, name) { var v = headerValues(headers, name); return v.length ? v[0] : ''; }
  function authResults(headers) {
    var text = headerValues(headers, 'authentication-results').join('; ') + '; ' + headerValues(headers, 'received-spf').join('; ');
    var res = {}, re = /\b(spf|dkim|dmarc)\s*=\s*([a-z]+)/gi, m;
    while ((m = re.exec(text))) {
      var k = m[1].toLowerCase();
      if (!res[k]) res[k] = m[2].toLowerCase();
    }
    return res;
  }
  function receivedIp(value) {
    var m = String(value).match(/\[?((?:\d{1,3}\.){3}\d{1,3})\]?/);
    return m ? m[1] : '';
  }
  function dateAfterSemicolon(value) {
    var i = String(value).lastIndexOf(';');
    var raw = i >= 0 ? value.slice(i + 1) : value;
    raw = raw.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
    var t = Date.parse(raw);
    return isNaN(t) ? null : t;
  }
  function dkimInfo(headers) {
    return headerValues(headers, 'dkim-signature').map(function (v) {
      var d = (v.match(/\bd\s*=\s*([^;\s]+)/i) || [])[1] || '?';
      var s = (v.match(/\bs\s*=\s*([^;\s]+)/i) || [])[1] || '?';
      var a = (v.match(/\ba\s*=\s*([^;\s]+)/i) || [])[1] || '';
      return { d: d, s: s, a: a };
    });
  }
  function analyzeEmailHeaders() {
    var input = $('od-emlhdr-input');
    if (!input) return;
    var text = input.value.trim();
    if (!text) { out('od-emlhdr-out', 'Paste the raw message headers first.'); return; }
    var headers = parseHeaderBlock(text);
    if (!headers.length) { out('od-emlhdr-out', 'No RFC 5322 headers found. Paste the full header block, including lines such as From: and Received:.'); return; }
    var from = headerOne(headers, 'from');
    var replyTo = headerOne(headers, 'reply-to');
    var returnPath = headerOne(headers, 'return-path');
    var to = headerOne(headers, 'to');
    var subject = headerOne(headers, 'subject');
    var date = headerOne(headers, 'date');
    var msgId = headerOne(headers, 'message-id');
    var auth = authResults(headers);
    var dkims = dkimInfo(headers);
    var received = headerValues(headers, 'received');
    var lines = [];
    lines.push('From: ' + (from || '—'));
    lines.push('To: ' + (to || '—'));
    lines.push('Subject: ' + (subject || '—'));
    lines.push('Date: ' + (date || '—'));
    if (msgId) lines.push('Message-ID: ' + msgId);
    if (returnPath) lines.push('Return-Path: ' + returnPath);
    if (replyTo) lines.push('Reply-To: ' + replyTo);
    lines.push('');
    lines.push('Authentication');
    ['spf', 'dkim', 'dmarc'].forEach(function (k) {
      lines.push('  ' + k.toUpperCase() + ': ' + (auth[k] || 'not present'));
    });
    if (dkims.length) {
      lines.push('  DKIM signatures: ' + dkims.length);
      dkims.forEach(function (d, i) {
        lines.push('    ' + (i + 1) + '. d=' + d.d + ' · s=' + d.s + (d.a ? ' · ' + d.a : ''));
      });
    }
    lines.push('');
    lines.push('Received path (' + received.length + ' hop' + (received.length === 1 ? '' : 's') + ')');
    var stamps = [];
    received.forEach(function (r, i) {
      var ip = receivedIp(r);
      var t = dateAfterSemicolon(r);
      if (t != null) stamps.push(t);
      var short = r.replace(/\s+/g, ' ').slice(0, 220);
      lines.push('  ' + (i + 1) + '. ' + short + (ip ? '  [IP ' + ip + ']' : ''));
    });
    if (stamps.length > 1) {
      var delays = [], chrono = stamps.slice().reverse();
      for (var i = 1; i < chrono.length; i++) delays.push(Math.round((chrono[i] - chrono[i - 1]) / 1000));
      var maxDelay = Math.max.apply(null, delays.map(function (x) { return Math.abs(x); }));
      lines.push('');
      lines.push('Hop delays (seconds, oldest→newest): ' + delays.join(', ') + ' · largest ' + maxDelay + ' s');
    }
    var allIps = [];
    received.forEach(function (r) {
      var re = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g, m;
      while ((m = re.exec(r))) if (allIps.indexOf(m[0]) < 0) allIps.push(m[0]);
    });
    if (allIps.length) { lines.push(''); lines.push('IP addresses: ' + allIps.join(', ')); }
    var warn = [];
    var fromDom = domainOf(from), retDom = domainOf(returnPath), repDom = domainOf(replyTo);
    if (fromDom && retDom && fromDom !== retDom) warn.push('From domain (' + fromDom + ') differs from Return-Path domain (' + retDom + ').');
    if (fromDom && repDom && fromDom !== repDom) warn.push('Reply-To points to a different domain (' + repDom + ').');
    if (auth.spf === 'fail' || auth.spf === 'softfail') warn.push('SPF reports ' + auth.spf + '.');
    if (auth.dkim === 'fail') warn.push('DKIM reports fail.');
    if (auth.dmarc === 'fail') warn.push('DMARC reports fail.');
    if (!received.length) warn.push('No Received headers — the routing history is missing.');
    if (!msgId) warn.push('No Message-ID header.');
    if (warn.length) { lines.push(''); lines.push('Findings'); warn.forEach(function (w) { lines.push('  • ' + w); }); }
    out('od-emlhdr-out', lines.join('\n'));
  }
  window.odEmailHeaderAnalyze = analyzeEmailHeaders;

  /* ---------------- DNS-over-HTTPS resolver comparison ---------------- */
  function reversePtr(name) {
    if (!/^(?:\d{1,3}\.){3}\d{1,3}$/.test(name)) return name;
    return name.split('.').reverse().join('.') + '.in-addr.arpa';
  }
  function dohAnswerSummary(json) {
    if (!json) return { status: '—', flags: '', rows: [], keys: [], rcode: -1 };
    var rows = (json.Answer || []).map(function (a) {
      return 'type ' + a.type + ' · ttl ' + a.TTL + ' · ' + a.data;
    });
    var keys = (json.Answer || []).map(function (a) { return a.type + '|' + String(a.data).toLowerCase(); });
    return { status: json.Status === 0 ? 'NOERROR' : String(json.Status), flags: json.AD ? 'AD (DNSSEC validated)' : 'AD not set', rows: rows, keys: keys, rcode: json.Status };
  }
  async function dohCompare() {
    var input = $('od-doh-input'), typeEl = $('od-doh-type');
    if (!input) return;
    var raw = input.value.trim();
    if (!raw) { out('od-doh-out', 'Enter a domain or IP first.'); return; }
    var type = (typeEl && typeEl.value) || 'A';
    var name = raw;
    if (type === 'PTR') name = reversePtr(raw);
    if (type !== 'PTR' && isIp(name) && type !== 'A' && type !== 'AAAA') { out('od-doh-out', 'Use a domain name for ' + type + ' lookups.'); return; }
    loading('od-doh-out');
    var q = 'name=' + encodeURIComponent(name) + '&type=' + encodeURIComponent(type);
    var sources = [
      { name: 'Google Public DNS', url: 'https://dns.google/resolve?' + q },
      { name: 'Cloudflare 1.1.1.1', url: 'https://cloudflare-dns.com/dns-query?' + q }
    ];
    try {
      var results = await Promise.all(sources.map(async function (s) {
        var started = Date.now();
        try {
          var json = await fetchJson(s.url, { headers: { Accept: 'application/dns-json' }, cache: 'no-store' });
          return Object.assign({ name: s.name, ms: Date.now() - started, ok: true }, dohAnswerSummary(json));
        } catch (e) {
          return { name: s.name, ms: Date.now() - started, ok: false, error: (e && e.message) || String(e), rows: [] };
        }
      }));
      var lines = ['Query: ' + name + '  (' + type + ')', ''];
      results.forEach(function (r) {
        lines.push(r.name + ' — ' + (r.ok ? r.status + (r.flags ? ' · ' + r.flags : '') : 'unavailable: ' + r.error) + ' · ' + r.ms + ' ms');
        if (r.rows.length) r.rows.forEach(function (row) { lines.push('    ' + row); });
        else if (r.ok) lines.push('    (no answer records)');
        lines.push('');
      });
      var live = results.filter(function (r) { return r.ok; });
      var sets = live.map(function (r) { return (r.keys || []).slice().sort().join('\n'); });
      if (live.length > 1) {
        var same = sets.every(function (s) { return s === sets[0]; });
        lines.push(same ? 'Result: reachable resolvers agree on the answer records.' : 'Result: resolvers disagree — review the answer sets above.');
      }
      out('od-doh-out', lines.join('\n'));
    } catch (e) { fail('od-doh-out', e); }
  }
  window.odDohCompare = dohCompare;

  /* ---------------- GLEIF ownership chain ---------------- */
  function gleifName(rec) {
    var a = rec && rec.attributes, e = a && a.entity;
    return (e && e.legalName && e.legalName.name) || rec.id;
  }
  async function gleifRecord(lei) {
    var r = await fetchJson('https://api.gleif.org/api/v1/lei-records/' + encodeURIComponent(lei));
    return r && r.data;
  }
  async function gleifRel(lei, kind) {
    try {
      var r = await fetchJson('https://api.gleif.org/api/v1/lei-records/' + encodeURIComponent(lei) + '/' + kind);
      var rel = r && r.data && r.data.attributes && r.data.attributes.relationship;
      return rel && rel.endNode && rel.endNode.id ? rel.endNode.id : null;
    } catch (e) { return null; }
  }
  async function gleifResolve(query) {
    if (/^[0-9A-Z]{20}$/i.test(query)) return query.toUpperCase();
    var r = await fetchJson('https://api.gleif.org/api/v1/lei-records?filter%5Bentity.legalName%5D=' + encodeURIComponent(query) + '&page%5Bsize%5D=5');
    var list = (r && r.data) || [];
    if (!list.length) return null;
    var want = query.toLowerCase().trim();
    var exact = list.filter(function (rec) { return String(gleifName(rec)).toLowerCase().trim() === want; })[0];
    return (exact || list[0]).id;
  }
  async function ownershipChain() {
    var input = $('od-own-input');
    if (!input) return;
    var q = input.value.trim();
    if (!q) { out('od-own-out', 'Enter a company name or LEI first.'); return; }
    loading('od-own-out');
    try {
      var lei = await gleifResolve(q);
      if (!lei) { out('od-own-out', 'No LEI record found for "' + q + '".'); return; }
      var lines = ['Ownership chain', ''], seen = {};
      var current = lei;
      for (var depth = 0; depth < 8; depth++) {
        if (!current || seen[current]) break;
        seen[current] = true;
        var rec = await gleifRecord(current);
        if (!rec) break;
        var a = rec.attributes || {}, ent = a.entity || {};
        var meta = [ent.status, ent.jurisdiction, ent.legalAddress && ent.legalAddress.country].filter(Boolean).join(' · ');
        lines.push((depth === 0 ? 'Entity: ' : 'Parent: ') + gleifName(rec) + '  [' + current + ']' + (meta ? '  (' + meta + ')' : ''));
        var parent = await gleifRel(current, 'ultimate-parent-relationship');
        var direct = await gleifRel(current, 'direct-parent-relationship');
        var next = parent || direct;
        if (!next) { lines.push('  → no parent relationship in GLEIF'); break; }
        lines.push('  → ' + (parent ? 'ultimate' : 'direct') + ' parent'); 
        current = next;
      }
      lines.push('');
      var childResp = await fetchJson('https://api.gleif.org/api/v1/lei-records/' + encodeURIComponent(lei) + '/direct-children?page%5Bsize%5D=15');
      var children = (childResp && childResp.data) || [];
      lines.push('Direct children in GLEIF: ' + children.length + (childResp && childResp.meta && childResp.meta.pagination ? ' of ' + childResp.meta.pagination.total : ''));
      children.slice(0, 15).forEach(function (c) { lines.push('  • ' + gleifName(c) + '  [' + c.id + ']'); });
      out('od-own-out', lines.join('\n'));
    } catch (e) { fail('od-own-out', e); }
  }
  window.odOwnershipChain = ownershipChain;

  /* ---------------- PDF metadata (local) ---------------- */
  function decodePdfString(raw) {
    if (!raw) return '';
    if (raw[0] === '<') {
      var hex = raw.slice(1, -1).replace(/\s+/g, '');
      if (hex.length % 2) hex += '0';
      var bytes = [];
      for (var i = 0; i < hex.length; i += 2) bytes.push(parseInt(hex.substr(i, 2), 16) || 0);
      if (bytes[0] === 0xFE && bytes[1] === 0xFF) {
        var s = '';
        for (var j = 2; j + 1 < bytes.length; j += 2) s += String.fromCharCode((bytes[j] << 8) | bytes[j + 1]);
        return s;
      }
      return bytes.map(function (b) { return String.fromCharCode(b); }).join('');
    }
    var v = raw.slice(1, -1);
    v = v.replace(/\\([nrtbf()\\]|[0-7]{1,3})/g, function (m, x) {
      if (/^[0-7]+$/.test(x)) return String.fromCharCode(parseInt(x, 8));
      return ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', '(': '(', ')': ')', '\\': '\\' })[x] || x;
    });
    return v;
  }
  function pdfDate(s) {
    var m = String(s || '').match(/D:(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?/);
    if (!m) return s || '';
    return [m[1], m[2] || '01', m[3] || '01'].join('-') + (m[4] ? ' ' + [m[4], m[5] || '00', m[6] || '00'].join(':') : '');
  }
  function pdfInfoValue(text, key) {
    var re = new RegExp('/' + key + '\\s*(\\((?:\\\\.|[^\\\\)])*\\)|<[0-9A-Fa-f\\s]+>)');
    var m = text.match(re);
    return m ? decodePdfString(m[1]).trim() : '';
  }
  function xmpValue(text, tag) {
    var re = new RegExp('<' + tag + '[^>]*>([\\s\\S]*?)</' + tag + '>', 'i');
    var m = text.match(re);
    if (!m) return '';
    var inner = m[1].replace(/<rdf:li[^>]*>([\s\S]*?)<\/rdf:li>/gi, ' $1 ');
    return inner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  async function pdfMetadata(input) {
    var f = input.files && input.files[0];
    if (!f) return;
    out('od-pdfmeta-out', 'Reading ' + f.name + '…');
    try {
      var buf = await f.arrayBuffer();
      var text = new TextDecoder('latin1').decode(new Uint8Array(buf));
      var version = (text.match(/%PDF-(\d\.\d)/) || [])[1] || 'unknown';
      var lines = ['File: ' + f.name, 'Size: ' + (f.size / 1024).toFixed(1) + ' KB', 'PDF version: ' + version, 'SHA-256: ' + (await sha256(buf)), ''];
      lines.push('Document info');
      [['Title', 'Title'], ['Author', 'Author'], ['Subject', 'Subject'], ['Keywords', 'Keywords'], ['Creator', 'Creator'], ['Producer', 'Producer']].forEach(function (p) {
        var v = pdfInfoValue(text, p[1]);
        if (v) lines.push('  ' + p[0] + ': ' + v);
      });
      var created = pdfInfoValue(text, 'CreationDate'), modified = pdfInfoValue(text, 'ModDate');
      if (created) lines.push('  Created: ' + pdfDate(created));
      if (modified) lines.push('  Modified: ' + pdfDate(modified));
      if (!/\/Title|\/Author|\/Producer/.test(text)) lines.push('  (no uncompressed Info dictionary found — it may be stored in an object stream)');
      lines.push('');
      var xmp = '';
      var x1 = text.indexOf('<x:xmpmeta'), x2 = text.indexOf('</x:xmpmeta>');
      if (x1 >= 0 && x2 > x1) xmp = text.slice(x1, x2 + 12);
      if (xmp) {
        lines.push('XMP');
        [['dc:title', 'Title'], ['dc:creator', 'Creator'], ['xmp:CreateDate', 'Created'], ['xmp:ModifyDate', 'Modified'], ['xmp:CreatorTool', 'Creator tool'], ['pdf:Producer', 'Producer'], ['photoshop:City', 'City'], ['photoshop:Country', 'Country'], ['exif:GPSLatitude', 'GPS latitude'], ['exif:GPSLongitude', 'GPS longitude']].forEach(function (p) {
          var v = xmpValue(xmp, p[0]);
          if (v) lines.push('  ' + p[1] + ': ' + v);
        });
      } else lines.push('XMP: no uncompressed XMP packet found.');
      lines.push('');
      var pages = (text.match(/\/Type\s*\/Page(?![s])/g) || []).length;
      lines.push('Structure');
      lines.push('  Page objects found: ' + pages);
      var flags = [
        ['Encryption', /\/Encrypt\b/], ['AcroForm', /\/AcroForm\b/], ['JavaScript', /\/JavaScript\b|\/JS\b/],
        ['Embedded files', /\/EmbeddedFile\b/], ['Digital signature', /\/ByteRange\b/], ['Launch action', /\/Launch\b/],
        ['Rich media', /\/RichMedia\b/], ['Linearized', /\/Linearized\b/]
      ];
      flags.forEach(function (fl) { if (fl[1].test(text)) lines.push('  ' + fl[0] + ': yes'); });
      out('od-pdfmeta-out', lines.join('\n'));
    } catch (e) { fail('od-pdfmeta-out', e); }
  }
  window.odPdfMeta = pdfMetadata;

  /* ---------------- Perceptual image hashes (local) ---------------- */
  function loadBitmap(file) {
    if (window.createImageBitmap) return createImageBitmap(file);
    return new Promise(function (resolve, reject) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Unsupported image')); };
      img.src = url;
    });
  }
  function grayMatrix(src, w, h) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var ctx = c.getContext('2d'); ctx.drawImage(src, 0, 0, w, h);
    var d = ctx.getImageData(0, 0, w, h).data, g = [];
    for (var i = 0; i < w * h; i++) g.push(0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]);
    return g;
  }
  function bitsToHex(bits) {
    var hex = '', v = 0;
    for (var i = 0; i < bits.length; i++) {
      v = (v << 1) | (bits[i] ? 1 : 0);
      if ((i + 1) % 4 === 0) { hex += v.toString(16); v = 0; }
    }
    if (bits.length % 4) hex += v.toString(16);
    return hex;
  }
  function aHash(src) {
    var g = grayMatrix(src, 8, 8), avg = g.reduce(function (a, b) { return a + b; }, 0) / g.length;
    return bitsToHex(g.map(function (x) { return x > avg; }));
  }
  function dHash(src) {
    var g = grayMatrix(src, 9, 8), bits = [];
    for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) bits.push(g[y * 9 + x] > g[y * 9 + x + 1]);
    return bitsToHex(bits);
  }
  function dctMatrix(g, n) {
    var cos = [], out = [];
    for (var u = 0; u < n; u++) { cos[u] = []; for (var x = 0; x < n; x++) cos[u][x] = Math.cos(((2 * x + 1) * u * Math.PI) / (2 * n)); }
    for (var v = 0; v < n; v++) {
      out[v] = [];
      for (var w = 0; w < n; w++) {
        var sum = 0;
        for (var y = 0; y < n; y++) for (var xx = 0; xx < n; xx++) sum += g[y * n + xx] * cos[w][xx] * cos[v][y];
        var cu = w === 0 ? 1 / Math.sqrt(2) : 1, cv = v === 0 ? 1 / Math.sqrt(2) : 1;
        out[v][w] = 0.25 * cu * cv * sum;
      }
    }
    return out;
  }
  function pHash(src) {
    var g = grayMatrix(src, 32, 32), d = dctMatrix(g, 32), vals = [];
    for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) if (!(x === 0 && y === 0)) vals.push(d[y][x]);
    var sorted = vals.slice().sort(function (a, b) { return a - b; });
    var med = sorted[Math.floor(sorted.length / 2)];
    var bits = [];
    for (var yy = 0; yy < 8; yy++) for (var xx = 0; xx < 8; xx++) if (!(xx === 0 && yy === 0)) bits.push(d[yy][xx] > med);
    return bitsToHex(bits);
  }
  function hamming(a, b) {
    if (!a || !b) return null;
    var n1 = BigInt('0x' + a), n2 = BigInt('0x' + b), x = n1 ^ n2, c = 0;
    while (x) { c += Number(x & 1n); x >>= 1n; }
    return c;
  }
  async function imageHashes(input) {
    var files = Array.prototype.slice.call(input.files || []);
    if (!files.length) return;
    var lines = [], first = null;
    out('od-imghash-out', 'Analysing ' + files.length + ' image' + (files.length === 1 ? '' : 's') + '…');
    try {
      for (var i = 0; i < files.length; i++) {
        var f = files[i];
        var src = await loadBitmap(f);
        var a = aHash(src), d = dHash(src), p = pHash(src);
        var buf = await f.arrayBuffer();
        if (i === 0) first = d;
        lines.push(f.name + (f.size ? '  (' + (f.size / 1024).toFixed(1) + ' KB)' : ''));
        lines.push('  aHash: ' + a);
        lines.push('  dHash: ' + d);
        lines.push('  pHash: ' + p);
        lines.push('  SHA-256: ' + (await sha256(buf)));
        if (first && i > 0) lines.push('  dHash distance to first: ' + hamming(first, d) + ' / 64');
        lines.push('');
      }
      lines.push('Distances close to 0–8 indicate near-duplicates or re-encoded copies; above ~20 is usually a different image.');
      out('od-imghash-out', lines.join('\n'));
    } catch (e) { fail('od-imghash-out', e); }
  }
  window.odImageHash = imageHashes;

  /* ---------------- Favicon hash ---------------- */
  function murmur3(str, seed) {
    var h1 = seed | 0, c1 = 0xcc9e2d51, c2 = 0x1b873593, i = 0, len = str.length, k1;
    function rotl(x, r) { return (x << r) | (x >>> (32 - r)); }
    for (; i + 4 <= len; i += 4) {
      k1 = (str.charCodeAt(i) & 0xff) | ((str.charCodeAt(i + 1) & 0xff) << 8) | ((str.charCodeAt(i + 2) & 0xff) << 16) | ((str.charCodeAt(i + 3) & 0xff) << 24);
      k1 = Math.imul(k1, c1); k1 = rotl(k1, 15); k1 = Math.imul(k1, c2);
      h1 ^= k1; h1 = rotl(h1, 13); h1 = (Math.imul(h1, 5) + 0xe6546b64) | 0;
    }
    k1 = 0;
    switch (len & 3) {
      case 3: k1 ^= (str.charCodeAt(i + 2) & 0xff) << 16;
      case 2: k1 ^= (str.charCodeAt(i + 1) & 0xff) << 8;
      case 1: k1 ^= (str.charCodeAt(i) & 0xff); k1 = Math.imul(k1, c1); k1 = rotl(k1, 15); k1 = Math.imul(k1, c2); h1 ^= k1;
    }
    h1 ^= len; h1 ^= h1 >>> 16; h1 = Math.imul(h1, 0x85ebca6b); h1 ^= h1 >>> 13; h1 = Math.imul(h1, 0xc2b2ae35); h1 ^= h1 >>> 16;
    return h1 | 0;
  }
  function b64Lines(buf) {
    var b = new Uint8Array(buf), s = '';
    for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s).replace(/(.{76})/g, '$1\n') + '\n';
  }
  function faviconTargets(raw) {
    var u = raw.trim();
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    var url = new URL(u);
    var base = url.origin + '/';
    if (/\.(ico|png|svg|jpg|jpeg|gif|webp)$/i.test(url.pathname)) return [url.href];
    return [new URL('/favicon.ico', base).href];
  }
  async function fetchProxied(url) {
    var fn = (typeof window.odFetch === 'function') ? window.odFetch : fetch;
    try { return await fn(url, { cache: 'no-store' }); } catch (e) { /* try proxy below */ }
    var p = ($('api-proxy-url') || {}).value || '';
    p = String(p).trim();
    if (!p) throw new Error('The site blocks direct browser access. Add a CORS proxy in API & Proxy and try again.');
    return fn(p + encodeURIComponent(url), { cache: 'no-store' });
  }
  async function faviconHash() {
    var input = $('od-favicon-input');
    if (!input) return;
    var raw = input.value.trim();
    if (!raw) { out('od-favicon-out', 'Enter a domain or favicon URL first.'); return; }
    loading('od-favicon-out');
    try {
      var urls = faviconTargets(raw), lines = [], done = false;
      for (var i = 0; i < urls.length && !done; i++) {
        try {
          var r = await fetchProxied(urls[i]);
          if (!r.ok) { lines.push(urls[i] + ' → HTTP ' + r.status); continue; }
          var buf = await r.arrayBuffer();
          var ct = r.headers.get('content-type') || 'unknown';
          var b64 = b64Lines(buf);
          var mmh3 = murmur3(b64, 0);
          lines.push('Favicon: ' + urls[i]);
          lines.push('Content-Type: ' + ct);
          lines.push('Size: ' + buf.byteLength + ' bytes');
          lines.push('MMH3 (Shodan): ' + mmh3);
          lines.push('SHA-256: ' + (await sha256(buf)));
          lines.push('Base64 (first 120 chars): ' + b64.replace(/\n/g, '').slice(0, 120));
          done = true;
        } catch (e) { lines.push(urls[i] + ' → ' + ((e && e.message) || e)); }
      }
      if (!done && !lines.length) lines.push('Could not read a favicon. Try the direct image URL or configure the CORS proxy.');
      out('od-favicon-out', lines.join('\n'));
    } catch (e) { fail('od-favicon-out', e); }
  }
  window.odFaviconHash = faviconHash;

  /* ---------------- Image redaction (local) ---------------- */
  var RED = { img: null, boxes: [], drag: null, canvas: null, ctx: null, url: '' };
  function redraw() {
    if (!RED.canvas || !RED.img) return;
    var c = RED.canvas, ctx = RED.ctx;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(RED.img, 0, 0, c.width, c.height);
    ctx.fillStyle = '#000';
    RED.boxes.forEach(function (b) { ctx.fillRect(b.x, b.y, b.w, b.h); });
    if (RED.drag) {
      ctx.strokeStyle = '#f87171'; ctx.lineWidth = 2;
      ctx.strokeRect(RED.drag.x, RED.drag.y, RED.drag.w, RED.drag.h);
    }
  }
  function redactPoint(ev) {
    var c = RED.canvas, rect = c.getBoundingClientRect();
    var x = (ev.clientX - rect.left) * (c.width / rect.width);
    var y = (ev.clientY - rect.top) * (c.height / rect.height);
    return { x: Math.max(0, Math.min(c.width, x)), y: Math.max(0, Math.min(c.height, y)) };
  }
  async function redactLoad(input) {
    var f = input.files && input.files[0];
    if (!f) return;
    var canvas = $('od-redact-canvas'), wrap = $('od-redact-wrap');
    if (!canvas) return;
    try {
      var src = await loadBitmap(f);
      var max = 900, scale = Math.min(1, max / src.width);
      canvas.width = Math.max(1, Math.round(src.width * scale));
      canvas.height = Math.max(1, Math.round(src.height * scale));
      RED.img = src; RED.boxes = []; RED.drag = null; RED.canvas = canvas; RED.ctx = canvas.getContext('2d');
      if (wrap) wrap.hidden = false;
      redraw();
      out('od-redact-status', 'Loaded ' + f.name + ' · ' + src.width + '×' + src.height + ' px. Drag to draw black boxes, then save.');
      canvas.onpointerdown = function (ev) {
        ev.preventDefault(); canvas.setPointerCapture(ev.pointerId);
        var p = redactPoint(ev); RED.drag = { x: p.x, y: p.y, w: 0, h: 0, sx: p.x, sy: p.y }; redraw();
      };
      canvas.onpointermove = function (ev) {
        if (!RED.drag) return;
        var p = redactPoint(ev), d = RED.drag;
        d.x = Math.min(d.sx, p.x); d.y = Math.min(d.sy, p.y); d.w = Math.abs(p.x - d.sx); d.h = Math.abs(p.y - d.sy);
        redraw();
      };
      canvas.onpointerup = function () {
        if (!RED.drag) return;
        var d = RED.drag; RED.drag = null;
        if (d.w > 3 && d.h > 3) RED.boxes.push({ x: d.x, y: d.y, w: d.w, h: d.h });
        redraw();
        out('od-redact-status', RED.boxes.length + ' redaction box' + (RED.boxes.length === 1 ? '' : 'es') + '. Save when ready — the export is re-encoded and metadata is stripped.');
      };
    } catch (e) { out('od-redact-status', 'Could not load the image: ' + ((e && e.message) || e)); }
  }
  function redactUndo() { RED.boxes.pop(); redraw(); out('od-redact-status', RED.boxes.length + ' box(es) left.'); }
  function redactClear() { RED.boxes = []; RED.drag = null; redraw(); out('od-redact-status', 'All boxes cleared.'); }
  function redactSave() {
    if (!RED.img) { out('od-redact-status', 'Load an image first.'); return; }
    var o = document.createElement('canvas'); o.width = RED.img.width; o.height = RED.img.height;
    var ctx = o.getContext('2d'); ctx.drawImage(RED.img, 0, 0);
    var sx = o.width / RED.canvas.width, sy = o.height / RED.canvas.height;
    ctx.fillStyle = '#000';
    RED.boxes.forEach(function (b) { ctx.fillRect(b.x * sx, b.y * sy, b.w * sx, b.h * sy); });
    o.toBlob(function (blob) {
      if (!blob) { out('od-redact-status', 'Export failed.'); return; }
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'hugin-redacted.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      out('od-redact-status', 'Saved hugin-redacted.png at full resolution.');
    }, 'image/png');
  }
  window.odRedactLoad = redactLoad;
  window.odRedactUndo = redactUndo;
  window.odRedactClear = redactClear;
  window.odRedactSave = redactSave;

  /* ---------------- Optional OCR via the browser's native detector ---------------- */
  async function ocrImage(input) {
    var f = input.files && input.files[0];
    if (!f) return;
    out('od-ocr-out', 'Reading ' + f.name + '…');
    try {
      var src = await loadBitmap(f);
      var c = document.createElement('canvas');
      c.width = src.width; c.height = src.height;
      c.getContext('2d').drawImage(src, 0, 0);
      var TD = window.TextDetector || (typeof TextDetector !== 'undefined' ? TextDetector : null);
      if (!TD) {
        out('od-ocr-out', 'This browser does not expose the native TextDetector API, so no OCR engine is available.\n\nHugin ships as a single offline HTML file with no bundled OCR model. The feature activates automatically in browsers that provide TextDetector (mainly ChromeOS and some Android builds).');
        return;
      }
      var found = await new TD().detect(c);
      if (!found.length) { out('od-ocr-out', 'No text detected in ' + f.name + '.'); return; }
      var lines = ['OCR: ' + f.name, 'Blocks: ' + found.length, ''];
      found.forEach(function (b, i) {
        var box = b.boundingBox || {};
        lines.push((i + 1) + '. "' + String(b.rawValue || '').trim() + '"' + (box.width ? '  (' + Math.round(box.width) + '×' + Math.round(box.height) + ' px)' : ''));
      });
      out('od-ocr-out', lines.join('\n'));
    } catch (e) { fail('od-ocr-out', e); }
  }
  window.odOcrImage = ocrImage;

  /* ---------------- English labels for the new presets ---------------- */
  var OD2_I18N_EN = {
    'grp-patents': 'Patents & IP',
    'grp-parliament': 'Parliaments & politics',
    'grp-supply': 'Supply chain & packages',
    'opt-patent-google': 'Google Patents',
    'opt-patent-uspto': 'USPTO patent search',
    'opt-patent-epo': 'Espacenet (EPO)',
    'opt-patent-wipo': 'WIPO PATENTSCOPE',
    'opt-patent-lens': 'Lens.org',
    'opt-patent-fpo': 'FreePatentsOnline',
    'opt-patent-claims': 'Patent claims text',
    'opt-patent-pdf': 'Patent PDF documents',
    'opt-patent-assignee': 'Assignee / applicant fields',
    'opt-patent-trademark-us': 'USPTO trademarks',
    'opt-patent-trademark-eu': 'EUIPO trademarks',
    'opt-patent-copyright': 'US Copyright Office',
    'opt-patent-dmca': 'Lumen DMCA notices',
    'opt-patent-infringement': 'Patent infringement filings',
    'opt-pol-hansard': 'UK Hansard',
    'opt-pol-uk-parliament': 'UK Parliament papers',
    'opt-pol-us-congress': 'US Congress bills',
    'opt-pol-us-govinfo': 'US GovInfo records',
    'opt-pol-eu-parliament': 'European Parliament',
    'opt-pol-oireachtas': 'Oireachtas (Ireland)',
    'opt-pol-bundestag': 'Bundestag (Germany)',
    'opt-pol-assemblee': 'Assemblée nationale (France)',
    'opt-pol-congreso': 'Congreso de los Diputados (Spain)',
    'opt-pol-folketing': 'Folketinget (Denmark)',
    'opt-pol-storting': 'Stortinget (Norway)',
    'opt-pol-riksdag': 'Riksdagen (Sweden)',
    'opt-pol-australia': 'Australian Parliament',
    'opt-pol-canada': 'House of Commons (Canada)',
    'opt-pol-lobby': 'Lobby registers',
    'opt-pol-pecuniary': 'MP interests & donations',
    'opt-supply-npm': 'npm packages',
    'opt-supply-pypi': 'PyPI packages',
    'opt-supply-crates': 'Rust crates',
    'opt-supply-maven': 'Maven artifacts',
    'opt-supply-nuget': 'NuGet packages',
    'opt-supply-rubygems': 'RubyGems',
    'opt-supply-packagist': 'Packagist (PHP)',
    'opt-supply-go': 'Go modules',
    'opt-supply-osv': 'OSV advisories',
    'opt-supply-sbom': 'SBOM files',
    'opt-supply-lockfile': 'Dependency lockfiles',
    'opt-supply-requirements': 'requirements.txt',
    'opt-supply-dockerfile': 'Dockerfiles',
    'opt-supply-dependabot': 'Dependabot configs',
    'opt-supply-ghsa': 'GitHub advisories',
    'opt-supply-slsa': 'SLSA provenance',
    'opt-ac-nasa-ads': 'NASA ADS (astrophysics)',
    'opt-ac-pmc': 'PubMed Central full text',
    'opt-ac-datacite': 'DataCite metadata API',
    'opt-ac-software-heritage': 'Software Heritage archive',
    'opt-ac-retraction-watch': 'Retraction Watch',
    'opt-he-vaers': 'VAERS vaccine reports',
    'opt-he-faers': 'FDA adverse event reports',
    'opt-he-gho': 'WHO Global Health Observatory',
    'opt-he-nice': 'NICE guidance (UK)',
    'opt-he-tga': 'TGA (Australia)',
    'opt-env-eea': 'European Environment Agency',
    'opt-env-unep': 'UN Environment Programme',
    'opt-env-wri': 'World Resources Institute',
    'opt-env-ipcc': 'IPCC reports',
    'opt-env-ramsar': 'Ramsar wetlands',
    'opt-trans-icao': 'ICAO documents',
    'opt-trans-iata': 'IATA publications',
    'opt-trans-gisis': 'IMO GISIS registry',
    'opt-trans-mpa': 'Singapore MPA notices',
    'opt-trans-uscg': 'USCG PSIX vessels',
    'opt-sanc-uk-psc': 'UK PSC register',
    'opt-sanc-sec-13f': 'SEC 13F holdings',
    'opt-sanc-sec-proxy': 'SEC proxy statements',
    'opt-sanc-annualreports': 'AnnualReports.com'
  };
  try {
    if (typeof translations !== 'undefined' && translations.en) Object.assign(translations.en, OD2_I18N_EN);
  } catch (e) { /* dictionary unavailable – markup already carries English text */ }

  /* ---------------- Curated quick packs ---------------- */
  var OD2_PACKS = {
    corporate: {
      label: 'Corporate due diligence',
      fields: { 'dork-keywords': '"beneficial owner" OR "annual report" OR "registration number"', 'dork-filetype': 'pdf' }
    },
    breach: {
      label: 'Breach & leak triage',
      fields: { 'dork-keywords': '"combolist" OR "data breach" OR "leaked database"', 'dork-filetype': 'txt' }
    },
    media: {
      label: 'Media verification',
      fields: { 'dork-keywords': '"geolocation" OR "chronolocation" OR "image verification"', 'dork-filetype': 'pdf' }
    },
    supply: {
      label: 'Supply-chain audit',
      fields: { 'dork-keywords': '"package-lock.json" OR "requirements.txt" OR "go.sum"', 'dork-intext': 'dependencies' }
    },
    politics: {
      label: 'Political finance',
      fields: { 'dork-keywords': '"register of interests" OR "political donations" OR lobbying', 'dork-filetype': 'pdf' }
    },
    patents: {
      label: 'Patent landscape',
      fields: { 'dork-site': 'patents.google.com', 'dork-intext': 'Assignee', 'dork-keywords': 'claims' }
    }
  };
  var OD2_PACK_CLEAR = ['dork-filetype', 'dork-inurl', 'dork-intitle', 'dork-intext', 'dork-keywords', 'dork-inanchor',
    'dork-numrange', 'dork-after', 'dork-before', 'dork-allintitle', 'dork-allinurl', 'dork-allintext',
    'dork-exclude-intitle', 'dork-exclude-intext', 'dork-exclude-filetype', 'dork-exclude-words', 'dork-imgsize', 'dork-or', 'dork-site'];
  function applyPackFields(fields) {
    if (!fields) return;
    var additive = document.getElementById('preset-additive');
    var add = !!(additive && additive.checked);
    if (!add) {
      OD2_PACK_CLEAR.forEach(function (id) { var el = document.getElementById(id); if (el) el.value = ''; });
      var lic = document.getElementById('dork-license'); if (lic) lic.selectedIndex = 0;
      var sub = document.getElementById('dork-subdomains'); if (sub) sub.checked = false;
    }
    Object.keys(fields).forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      var val = String(fields[id]);
      if (add && el.value && el.value.trim()) {
        if (el.value.indexOf(val) < 0) el.value = el.value.trim() + ' ' + val;
      } else {
        el.value = val;
      }
    });
  }
  function odCuratedPackApply(sel) {
    var key = sel && sel.value;
    if (!key) return;
    var pack = OD2_PACKS[key];
    if (!pack) return;
    applyPackFields(pack.fields);
    if (typeof updateDork === 'function') updateDork();
    if (typeof odToast === 'function') odToast('Applied pack: ' + pack.label, 'ok');
    sel.value = '';
  }
  window.odCuratedPackApply = odCuratedPackApply;

})();
