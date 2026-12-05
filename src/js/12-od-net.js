
/* ===== OD NET (v8.89): IP & Netværk-hurtigpivot i API-fanen ===== */
(function(){
  function netVal(){
    const el = document.getElementById('od-net-input');
    const v = (el && el.value ? el.value : '').trim();
    if (!v){
      const L = (document.getElementById('languageSelect') || {}).value || 'da';
      const dict = (typeof translations !== 'undefined') ? (translations[L] || translations['en']) : {};
      odToast(dict['net-no-input'] || 'Indtast et domæne eller en IP.', 'warn');
      return null;
    }
    return v;
  }
  window.odNetRun = function(provider){
    const v = netVal(); if (!v) return; histAdd(v);
    const isIp = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(v);
    const query = isIp ? v : ('site:' + v);
    if (typeof window.applyQuickSearch === 'function') window.applyQuickSearch(query);
    const sel = document.getElementById('api-provider-select');
    if (sel) sel.value = provider;
    if (typeof runAdvancedApiSearch === 'function') runAdvancedApiSearch();
  };
  window.odNetGeo = function(){
    const v = netVal(); if (!v) return; histAdd(v);
    const gi = document.getElementById('gt-input'); if (gi) gi.value = v;
    const btn = document.querySelector('[onclick*="geo-tab"]');
    if (typeof skiftFane === 'function' && btn) skiftFane('geo-tab', btn);
    setTimeout(function(){ if (typeof window.gtLookup === 'function') window.gtLookup(); }, 150);
  };
  window.odNetRev = function(){
    const v = netVal(); if (!v) return; histAdd(v);
    const ri = document.getElementById('gt-revdns'); if (ri) ri.value = v;
    const btn = document.querySelector('[onclick*="geo-tab"]');
    if (typeof skiftFane === 'function' && btn) skiftFane('geo-tab', btn);
    setTimeout(function(){ if (typeof window.gtRevDns === 'function') window.gtRevDns(); }, 150);
  };

  /* ===== v8.90: historik, RDAP, CIDR, koer-alle-gratis, resultat-pivot ===== */
  function histGet(){ try { return JSON.parse(odLsGet('od-net-history') || '[]'); } catch(e){ return []; } }
  function histAdd(v){
    let h = histGet().filter(function(x){ return x !== v; });
    h.unshift(v); h = h.slice(0, 5);
    odLsSet('od-net-history', JSON.stringify(h));
    histRender();
  }
  function histRender(){
    const box = document.getElementById('od-net-history'); if (!box) return;
    box.innerHTML = '';
    const h = histGet();
    box.style.display = h.length ? 'flex' : 'none';
    if (!h.length) return;
    const L = (document.getElementById('languageSelect') || {}).value || 'da';
    const dict = (typeof translations !== 'undefined') ? (translations[L] || translations['en']) : {};
    const lab = document.createElement('span'); lab.className = 'tips-label';
    lab.textContent = ' ' + (dict['net-hist'] || 'Seneste:'); box.appendChild(lab);
    h.forEach(function(v){
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tip-chip'; b.textContent = v;
      b.onclick = function(){ const ni = document.getElementById('od-net-input'); if (ni){ ni.value = v; ni.focus(); } };
      box.appendChild(b);
    });
    const x = document.createElement('button'); x.type = 'button'; x.className = 'tips-x'; x.textContent = '';
    x.title = dict['net-hist-clear'] || '';
    x.onclick = function(){ odLsDel('od-net-history'); histRender(); };
    box.appendChild(x);
  }
  window.odNetRunAll = async function(){
    const v = netVal(); if (!v) return; histAdd(v);
    const isIp = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(v);
    const query = isIp ? v : ('site:' + v);
    if (typeof window.applyQuickSearch === 'function') window.applyQuickSearch(query);
    const sel = document.getElementById('api-provider-select');
    window.OD_NET_APPEND = true;
    try {
      if (sel) sel.value = 'crtsh';
      await runAdvancedApiSearch();
      if (sel) sel.value = 'wayback';
      await runAdvancedApiSearch();
    } finally { window.OD_NET_APPEND = false; }
  };
  window.odNetRDAP = function(){
    const v = netVal(); if (!v) return; histAdd(v);
    const di = document.getElementById('dns-input'); if (di) di.value = v;
    if (typeof lookupRDAP === 'function') lookupRDAP();
  };
  window.odNetCIDR = function(){
    const raw = (document.getElementById('od-net-input').value || '').trim();
    const out = document.getElementById('od-net-cidr-out');
    if (!out) return;
    const L = (document.getElementById('languageSelect') || {}).value || 'da';
    const dict = (typeof translations !== 'undefined') ? (translations[L] || translations['en']) : {};
    const err = function(){ out.style.display = 'flex'; out.innerHTML = '';
      const sp = document.createElement('span'); sp.style.color = '#f87171';
      sp.textContent = dict['net-cidr-err'] || 'Ugyldigt CIDR - brug /24 til /32 (fx 192.168.1.0/24).';
      out.appendChild(sp); };
    const m = raw.match(/^(\d{1,3}(?:\.\d{1,3}){3})\/(\d{1,2})$/);
    if (!m || +m[2] < 24 || +m[2] > 32){ err(); return; }
    const base = m[1].split('.').map(Number);
    if (base.some(function(p){ return p > 255; })){ err(); return; }
    const bits = +m[2];
    const start = ((base[0] << 24) | (base[1] << 16) | (base[2] << 8) | base[3]) >>> 0;
    const count = Math.pow(2, 32 - bits);
    const maxIps = Math.min(count, 256);
    out.style.display = 'flex'; out.innerHTML = '';
    for (let i = 0; i < maxIps; i++){
      const a = (start + i) >>> 0;
      const ip = ((a >>> 24) & 255) + '.' + ((a >>> 16) & 255) + '.' + ((a >>> 8) & 255) + '.' + (a & 255);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tip-chip';
      b.style.margin = '2px'; b.textContent = ip;
      b.title = dict['net-cidr-hint'] || '';
      b.onclick = function(){ const ni = document.getElementById('od-net-input'); if (ni){ ni.value = ip; ni.focus(); } };
      out.appendChild(b);
    }
    histAdd(m[1] + '/' + bits);
  };
  /* v8.90: klik paa API-resultat -> IP/hostnamae sendes til netvaerkskortets input */
  const cont = document.getElementById('api-results-container');
  if (cont) cont.addEventListener('click', function(ev){
    if (ev.target && ev.target.closest && ev.target.closest('a')) return;
    const it = ev.target && ev.target.closest ? ev.target.closest('.api-item') : null;
    if (!it) return;
    const txt = it.textContent || '';
    const ipm = txt.match(/\b\d{1,3}(?:\.\d{1,3}){3}\b/);
    let val = null;
    if (ipm) val = ipm[0];
    else { const hm = txt.match(/\b(?:[a-z0-9-]+\.)+[a-z]{2,}\b/i); if (hm) val = hm[0].replace(/^\*\./, ''); }
    if (val){ const ni = document.getElementById('od-net-input'); if (ni){ ni.value = val; ni.focus(); } }
  });
  histRender();
})();

/* v9.529: nøglefri in-app OSINT-værktøjer – IP Intelligence, CVE-opslag og
   Certificate Transparency. Alle tre bruger gratis, CORS-venlige API'er og
   skriver rent tekst til deres <pre>, så intet eksternt data bliver HTML. */
(function () {
  'use strict';

  function lang() {
    var el = document.getElementById('languageSelect');
    return (el && el.value) || 'da';
  }
  function T(key, fallback) {
    try {
      if (typeof translations !== 'undefined' && translations) {
        var L = lang();
        var v = (translations[L] && translations[L][key]) || (translations.da && translations.da[key]) || (translations.en && translations.en[key]);
        if (v) return v;
      }
    } catch (e) {}
    return fallback == null ? key : fallback;
  }
  function el(id) { return document.getElementById(id); }
  function setOut(id, text) { var o = el(id); if (o) o.textContent = text; }
  function errText(e) { return T('tool-error', 'Lookup failed: ') + ((e && e.message) || e || ''); }
  function isIPv4(v) {
    var p = String(v).split('.');
    if (p.length !== 4) return false;
    for (var i = 0; i < 4; i++) { if (!/^\d{1,3}$/.test(p[i]) || Number(p[i]) > 255) return false; }
    return true;
  }
  function isIPv6(v) { return String(v).indexOf(':') >= 0 && /^[0-9a-fA-F:.]+$/.test(v); }
  function jsonOf(url) {
    return odFetch(url).then(function (r) { return r.ok ? r.json() : null; });
  }

  /* ---------- IP Intelligence ---------- */
  async function odIpIntel() {
    var inp = el('od-ipintel-input');
    if (!inp) return;
    var ip = inp.value.trim();
    if (!ip) { setOut('od-ipintel-out', T('tool-need-input', 'Enter a value first.')); return; }
    if (!isIPv4(ip) && !isIPv6(ip)) { setOut('od-ipintel-out', T('tool-bad-input', 'Invalid input.')); return; }
    setOut('od-ipintel-out', T('tool-loading', 'Looking up…'));
    try {
      var res = await Promise.allSettled([
        jsonOf('https://internetdb.shodan.io/' + encodeURIComponent(ip)),
        jsonOf('https://ipwho.is/' + encodeURIComponent(ip))
      ]);
      var db = res[0].status === 'fulfilled' ? res[0].value : null;
      var geo = res[1].status === 'fulfilled' ? res[1].value : null;
      var lines = ['IP: ' + ip];
      if (geo && geo.success !== false) {
        var loc = [geo.city, geo.region, geo.country].filter(Boolean).join(', ');
        var cc = geo.country_code ? ' (' + geo.country_code + ')' : '';
        if (loc || cc) lines.push('Geo: ' + loc + cc);
        var conn = geo.connection || {};
        if (conn.asn) lines.push('ASN: AS' + conn.asn + (conn.org ? ' – ' + conn.org : ''));
        if (conn.isp && conn.isp !== conn.org) lines.push('ISP: ' + conn.isp);
        var tz = geo.timezone || {};
        if (tz.id) lines.push('TZ: ' + tz.id + (tz.utc ? ' (UTC' + tz.utc + ')' : ''));
      } else if (geo && geo.success === false) {
        lines.push('Geo: ' + (geo.message || T('tool-none', 'No data found.')));
      }
      if (db) {
        lines.push('Ports: ' + ((db.ports && db.ports.length) ? db.ports.join(', ') : T('tool-none', 'No data found.')));
        if (db.hostnames && db.hostnames.length) lines.push('Hostnames: ' + db.hostnames.join(', '));
        if (db.cpes && db.cpes.length) lines.push('CPEs: ' + db.cpes.join(', '));
        if (db.tags && db.tags.length) lines.push('Tags: ' + db.tags.join(', '));
        if (db.vulns && db.vulns.length) lines.push('Vulns: ' + db.vulns.join(', '));
      } else {
        lines.push('InternetDB: ' + T('tool-none', 'No data found.'));
      }
      if (lines.length <= 2 && (!db || !db.ports || !db.ports.length) && (!geo || geo.success === false)) {
        setOut('od-ipintel-out', T('tool-none', 'No data found.'));
      } else {
        setOut('od-ipintel-out', lines.join('\n'));
      }
    } catch (e) { setOut('od-ipintel-out', errText(e)); }
  }

  /* ---------- CVE-opslag ---------- */
  function normCve(raw) {
    var m = String(raw).match(/(\d{4})[-_ ]?(\d{4,})/);
    return m ? 'CVE-' + m[1] + '-' + m[2] : null;
  }
  async function odCveLookup() {
    var inp = el('od-cve-input');
    if (!inp) return;
    var raw = inp.value.trim();
    if (!raw) { setOut('od-cve-out', T('tool-need-input', 'Enter a value first.')); return; }
    var id = normCve(raw);
    if (!id) { setOut('od-cve-out', T('tool-bad-input', 'Invalid input.')); return; }
    setOut('od-cve-out', T('tool-loading', 'Looking up…'));
    try {
      /* MITRE leverer CVE-teksten; NVD supplerer CVSS, CWE og CISA KEV,
         når MITRE mangler felterne. Begge er gratis og CORS-venlige. */
      var pair = await Promise.allSettled([
        odFetch('https://cveawg.mitre.org/api/cve/' + encodeURIComponent(id)),
        odFetch('https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=' + encodeURIComponent(id))
      ]);
      var mitre = null, nvd = null;
      if (pair[0].status === 'fulfilled') {
        var mr = pair[0].value;
        if (mr.ok) { try { mitre = await mr.json(); } catch (e) {} }
      }
      if (pair[1].status === 'fulfilled' && pair[1].value.ok) {
        try {
          var nj = await pair[1].value.json();
          if (nj && nj.vulnerabilities && nj.vulnerabilities.length) nvd = nj.vulnerabilities[0].cve;
        } catch (e) {}
      }
      if (!mitre && !nvd) { setOut('od-cve-out', id + '\n\n' + T('tool-none', 'No data found.')); return; }
      var meta = (mitre && mitre.cveMetadata) || {};
      var cna = (mitre && mitre.containers && mitre.containers.cna) || {};
      var desc = '';
      (cna.descriptions || []).forEach(function (x) {
        if (!desc && (x.lang || '').toLowerCase() === 'en') desc = x.value || '';
      });
      if (!desc && cna.descriptions && cna.descriptions.length) desc = cna.descriptions[0].value || '';
      if (!desc && nvd) {
        (nvd.descriptions || []).forEach(function (x) {
          if (!desc && (x.lang || '').toLowerCase() === 'en') desc = x.value || '';
        });
      }
      var cvss = null;
      var allMetrics = [];
      (cna.metrics || []).forEach(function (m) { allMetrics.push(m); });
      ((mitre && mitre.containers && mitre.containers.adp) || []).forEach(function (a) {
        (a.metrics || []).forEach(function (m) { allMetrics.push(m); });
      });
      allMetrics.forEach(function (m) {
        if (cvss) return;
        var v = m.cvssV3_1 || m.cvssV3_0 || m.cvssV4_0 || m.cvssV2_0;
        if (v) cvss = { score: v.baseScore, severity: v.baseSeverity || '', vector: v.vectorString || '', version: m.cvssV4_0 ? '4.0' : m.cvssV3_1 ? '3.1' : m.cvssV3_0 ? '3.0' : '2.0' };
      });
      if (!cvss && nvd && nvd.metrics) {
        var nvdKeys = ['cvssMetricV40', 'cvssMetricV31', 'cvssMetricV30', 'cvssMetricV2'];
        for (var mi = 0; mi < nvdKeys.length && !cvss; mi++) {
          var arr = nvd.metrics[nvdKeys[mi]] || [];
          if (arr.length && arr[0].cvssData) {
            var cd = arr[0].cvssData;
            cvss = { score: cd.baseScore, severity: cd.baseSeverity || arr[0].baseSeverity || '', vector: cd.vectorString || '', version: cd.version || '3.1' };
          }
        }
      }
      var cwes = [];
      (cna.problemTypes || []).forEach(function (p) {
        (p.descriptions || []).forEach(function (x) { if (x.cweId) cwes.push(x.cweId); else if (x.description) cwes.push(x.description); });
      });
      if (!cwes.length && nvd) {
        (nvd.weaknesses || []).forEach(function (w) {
          (w.description || []).forEach(function (x) { if (x.value) cwes.push(x.value); });
        });
      }
      var refs = (cna.references || []).map(function (x) { return x.url; }).filter(Boolean);
      if (!refs.length && nvd) refs = (nvd.references || []).map(function (x) { return x.url; }).filter(Boolean).slice(0, 20);
      var out = [id];
      var st = meta.state || (nvd && nvd.vulnStatus) || '';
      var pub = meta.datePublished || (nvd && nvd.published) || '';
      if (st || pub) out.push('State: ' + st + (pub ? ' · Published: ' + String(pub).slice(0, 10) : ''));
      out.push('CVSS: ' + (cvss ? cvss.score + ' ' + cvss.severity + ' (v' + cvss.version + ')' : '–'));
      if (cvss && cvss.vector) out.push('Vector: ' + cvss.vector);
      if (cwes.length) out.push('CWE: ' + cwes.filter(function (v, i, a) { return a.indexOf(v) === i; }).join(', '));
      if (nvd && nvd.cisaExploitAdd) {
        out.push('CISA KEV: ' + (nvd.cisaVulnerabilityName || 'Known exploited') + ' · added ' + String(nvd.cisaExploitAdd).slice(0, 10) + (nvd.cisaActionDue ? ' · action due ' + String(nvd.cisaActionDue).slice(0, 10) : ''));
      }
      if (desc) out.push('', desc);
      if (refs.length) { out.push('', 'References (' + refs.length + '):'); refs.forEach(function (u) { out.push('- ' + u); }); }
      setOut('od-cve-out', out.join('\n'));
    } catch (e) { setOut('od-cve-out', errText(e)); }
  }

  /* ---------- Certificate Transparency ---------- */
  async function odCtSubdomains() {
    var inp = el('od-ct-input');
    if (!inp) return;
    var raw = inp.value.trim();
    if (!raw) { setOut('od-ct-out', T('tool-need-input', 'Enter a value first.')); return; }
    var domain = raw.replace(/^https?:\/\//i, '').split('/')[0].split('?')[0].split('#')[0].toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) { setOut('od-ct-out', T('tool-bad-input', 'Invalid input.')); return; }
    setOut('od-ct-out', T('tool-loading', 'Looking up…'));
    try {
      var r = await odFetch('https://crt.sh/?q=' + encodeURIComponent('%.' + domain) + '&output=json');
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var rows = await r.json();
      if (!Array.isArray(rows)) throw new Error('Unexpected response');
      var seen = Object.create(null);
      rows.forEach(function (row) {
        if (!row || !row.name_value) return;
        String(row.name_value).split('\n').forEach(function (n) {
          n = n.trim().toLowerCase().replace(/^\*\./, '').replace(/\.$/, '');
          if (!n) return;
          if (n !== domain && n.slice(-(domain.length + 1)) !== '.' + domain) return;
          if (!/^[a-z0-9._-]+$/.test(n)) return;
          seen[n] = 1;
        });
      });
      var list = Object.keys(seen).sort();
      if (!list.length) { setOut('od-ct-out', T('tool-none', 'No data found.')); return; }
      var CAP = 1000;
      var shown = list.slice(0, CAP);
      var out = T('ct-count', 'Found {n} unique hostnames:').replace('{n}', String(list.length)) + '\n\n' + shown.join('\n');
      if (list.length > CAP) out += '\n\n' + T('ct-more', '… and {n} more (not shown)').replace('{n}', String(list.length - CAP));
      setOut('od-ct-out', out);
    } catch (e) { setOut('od-ct-out', errText(e)); }
  }

  /* ---------- ASN & BGP-routing (RIPEstat) ---------- */
  function normAsn(v) {
    var m = String(v).trim().match(/^(?:as)?\s*(\d{1,10})$/i);
    return m ? 'AS' + m[1] : null;
  }
  async function odAsnLookup() {
    var inp = el('od-asn-input');
    if (!inp) return;
    var raw = inp.value.trim();
    if (!raw) { setOut('od-asn-out', T('tool-need-input', 'Enter a value first.')); return; }
    var asn = normAsn(raw);
    var ip = (!asn && (isIPv4(raw) || isIPv6(raw))) ? raw : null;
    if (!asn && !ip) { setOut('od-asn-out', T('tool-bad-input', 'Invalid input.')); return; }
    setOut('od-asn-out', T('tool-loading', 'Looking up…'));
    try {
      var lines = [];
      var targetAsn = asn;
      if (ip) {
        lines.push('IP: ' + ip);
        var pref = await jsonOf('https://stat.ripe.net/data/prefix-overview/data.json?resource=' + encodeURIComponent(ip));
        var pd = pref && pref.status !== 'error' ? pref.data : null;
        if (pd) {
          if (pd.resource) lines.push('Prefix: ' + pd.resource + (pd.announced === true ? ' (announced)' : pd.announced === false ? ' (not announced)' : ''));
          if (pd.asns && pd.asns.length) {
            targetAsn = 'AS' + pd.asns[0].asn;
            pd.asns.forEach(function (a) { lines.push('ASN: AS' + a.asn + (a.holder ? ' – ' + a.holder : '')); });
          } else {
            lines.push('ASN: ' + T('tool-none', 'No data found.'));
          }
          if (pd.block && pd.block.resource) lines.push('Block: ' + pd.block.resource + (pd.block.desc ? ' – ' + pd.block.desc : ''));
          if (pd.related_prefixes && pd.related_prefixes.length) lines.push('Related prefixes: ' + pd.related_prefixes.join(', '));
        }
      }
      if (targetAsn) {
        var ar = await jsonOf('https://stat.ripe.net/data/as-overview/data.json?resource=' + encodeURIComponent(targetAsn));
        var ad = ar && ar.status !== 'error' ? ar.data : null;
        if (ad) {
          if (!ip) lines.push('ASN: ' + targetAsn);
          if (ad.holder) lines.push('Holder: ' + ad.holder);
          if (ad.announced !== undefined) lines.push('Announced: ' + (ad.announced ? 'yes' : 'no'));
          if (ad.block && ad.block.resource) lines.push('Block: ' + ad.block.resource + (ad.block.desc ? ' – ' + ad.block.desc : ''));
        }
        var nr = await jsonOf('https://stat.ripe.net/data/asn-neighbours/data.json?resource=' + encodeURIComponent(targetAsn));
        var nd = nr && nr.status !== 'error' ? nr.data : null;
        if (nd && nd.neighbour_counts) {
          var c = nd.neighbour_counts;
          lines.push('Neighbours: ' + (c.unique != null ? c.unique + ' unique' : '') + ((c.left != null || c.right != null) ? ' (left ' + (c.left || 0) + ', right ' + (c.right || 0) + ')' : ''));
        }
        if (nd && nd.neighbours && nd.neighbours.length) {
          var top = nd.neighbours.slice().sort(function (a, b) { return (b.power || 0) - (a.power || 0); }).slice(0, 10);
          lines.push('', 'Top neighbours:');
          top.forEach(function (n) { lines.push('- AS' + n.asn + ' · ' + n.type + ' · power ' + (n.power != null ? n.power : '?')); });
        }
      }
      if (!lines.length) { setOut('od-asn-out', T('tool-none', 'No data found.')); return; }
      setOut('od-asn-out', lines.join('\n'));
    } catch (e) { setOut('od-asn-out', errText(e)); }
  }

  /* ---------- LEI / virksomhedsopslag (GLEIF) ---------- */
  function gleifName(name) {
    if (!name) return '';
    if (typeof name === 'string') return name;
    return name.name || '';
  }
  function gleifAddress(a) {
    if (!a) return '';
    var parts = [];
    (a.addressLines || []).forEach(function (x) { if (x) parts.push(x); });
    var tail = [a.postalCode, a.city, a.region, a.country].filter(Boolean).join(' ');
    if (tail) parts.push(tail);
    return parts.join(', ');
  }
  function leiRows(records, single) {
    var out = [];
    records.forEach(function (rec) {
      var at = (rec && rec.attributes) || {};
      var e = at.entity || {};
      out.push(gleifName(e.legalName) || '(unknown)');
      out.push('LEI: ' + (at.lei || rec.id || '–'));
      var meta = [];
      if (e.status) meta.push('Status: ' + e.status);
      if (e.jurisdiction) meta.push('Jurisdiction: ' + e.jurisdiction);
      if (e.legalForm && (e.legalForm.other || e.legalForm.id)) meta.push('Legal form: ' + (e.legalForm.other || e.legalForm.id));
      if (meta.length) out.push(meta.join(' · '));
      var addr = gleifAddress(e.legalAddress);
      if (addr) out.push('Address: ' + addr);
      if (e.registeredAs) out.push('Registered as: ' + e.registeredAs);
      var reg = at.registration || {};
      if (reg.status || reg.lastUpdateDate) out.push('Registration: ' + [reg.status, reg.lastUpdateDate ? 'updated ' + String(reg.lastUpdateDate).slice(0, 10) : ''].filter(Boolean).join(' · '));
      out.push('');
    });
    return out;
  }
  async function odLeiLookup() {
    var inp = el('od-lei-input');
    if (!inp) return;
    var q = inp.value.trim();
    if (!q) { setOut('od-lei-out', T('tool-need-input', 'Enter a value first.')); return; }
    setOut('od-lei-out', T('tool-loading', 'Looking up…'));
    try {
      var single = /^[0-9A-Z]{20}$/i.test(q);
      var url = single
        ? 'https://api.gleif.org/api/v1/lei-records/' + encodeURIComponent(q.toUpperCase())
        : 'https://api.gleif.org/api/v1/lei-records?filter%5Bentity.legalName%5D=' + encodeURIComponent(q) + '&page%5Bsize%5D=5';
      var r = await odFetch(url);
      if (r.status === 404) { setOut('od-lei-out', q + '\n\n' + T('tool-none', 'No data found.')); return; }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var d = await r.json();
      var rows = single ? (d && d.data ? [d.data] : []) : ((d && d.data) || []);
      if (!rows.length && !single) {
        var r2 = await odFetch('https://api.gleif.org/api/v1/lei-records?filter%5Bfulltext%5D=' + encodeURIComponent(q) + '&page%5Bsize%5D=5');
        if (r2.ok) { var d2 = await r2.json(); rows = (d2 && d2.data) || []; d = d2; }
      }
      if (!rows.length) { setOut('od-lei-out', T('tool-none', 'No data found.')); return; }
      var out = [];
      if (!single) {
        var total = (d.meta && d.meta.pagination && d.meta.pagination.total) || rows.length;
        out.push(T('lei-count', 'Found {n} LEI records (showing {m}):').replace('{n}', String(total)).replace('{m}', String(rows.length)));
        out.push('');
      }
      out = out.concat(leiRows(rows, single));
      setOut('od-lei-out', out.join('\n').replace(/\n+$/, ''));
    } catch (e) { setOut('od-lei-out', errText(e)); }
  }

  window.odIpIntel = odIpIntel;
  window.odCveLookup = odCveLookup;
  window.odCtSubdomains = odCtSubdomains;
  window.odAsnLookup = odAsnLookup;
  window.odLeiLookup = odLeiLookup;
})();
