
/* ===== OD NET (v8.89): IP & Network quick pivot in the API tab ===== */
(function(){
  function netVal(){
    const el = document.getElementById('od-net-input');
    const v = (el && el.value ? el.value : '').trim();
    if (!v){
      const L = (document.getElementById('languageSelect') || {}).value || 'en';
      const dict = (typeof translations !== 'undefined') ? (translations[L] || translations['en']) : {};
      odToast(dict['net-no-input'] || 'Enter a domain or an IP.', 'warn');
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
    if (typeof odSwitchTab === 'function' && btn) odSwitchTab('geo-tab', btn);
    setTimeout(function(){ if (typeof window.gtLookup === 'function') window.gtLookup(); }, 150);
  };
  window.odNetRev = function(){
    const v = netVal(); if (!v) return; histAdd(v);
    const ri = document.getElementById('gt-revdns'); if (ri) ri.value = v;
    const btn = document.querySelector('[onclick*="geo-tab"]');
    if (typeof odSwitchTab === 'function' && btn) odSwitchTab('geo-tab', btn);
    setTimeout(function(){ if (typeof window.gtRevDns === 'function') window.gtRevDns(); }, 150);
  };

  /* ===== v8.90: history, RDAP, CIDR, run-all-free, result pivot ===== */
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
    const L = (document.getElementById('languageSelect') || {}).value || 'en';
    const dict = (typeof translations !== 'undefined') ? (translations[L] || translations['en']) : {};
    const lab = document.createElement('span'); lab.className = 'tips-label';
    lab.textContent = ' ' + (dict['net-hist'] || 'Recent:'); box.appendChild(lab);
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
    const ri = document.getElementById('od-rdap-input'); if (ri) ri.value = v;
    try { if (window.odOpenTool) window.odOpenTool('od-rdap-card', { focus: true }); else if (window.odHubShowCard) window.odHubShowCard('od-rdap-card'); } catch (e) {}
    if (typeof odRdapLookup === 'function') odRdapLookup();
  };
  window.odNetCIDR = function(){
    const raw = (document.getElementById('od-net-input').value || '').trim();
    const out = document.getElementById('od-net-cidr-out');
    if (!out) return;
    const L = (document.getElementById('languageSelect') || {}).value || 'en';
    const dict = (typeof translations !== 'undefined') ? (translations[L] || translations['en']) : {};
    const err = function(){ out.style.display = 'flex'; out.innerHTML = '';
      const sp = document.createElement('span'); sp.style.color = '#f87171';
      sp.textContent = dict['net-cidr-err'] || 'Invalid CIDR - use /24 to /32 (e.g. 192.168.1.0/24).';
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
  /* v8.90: click an API result -> IP/hostname is sent to the network card input */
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

/* v9.529: key-free in-app OSINT tools – IP Intelligence, CVE lookup and
   Certificate Transparency. All three use free, CORS-friendly APIs and
   write plain text to their <pre>, so no external data becomes HTML. */
(function () {
  'use strict';

  function lang() {
    var el = document.getElementById('languageSelect');
    return (el && el.value) || 'en';
  }
  function T(key, fallback) {
    try {
      if (typeof translations !== 'undefined' && translations) {
        var L = lang();
        var v = (translations[L] && translations[L][key]) || (translations.en && translations.da[key]) || (translations.en && translations.en[key]);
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

  /* ---------- CVE lookup ---------- */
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
      /* MITRE provides the CVE text; NVD supplements CVSS, CWE and CISA KEV
         when MITRE is missing the fields. Both are free and CORS-friendly. */
      var pair = await Promise.allSettled([
        odFetch('https://cveawg.mitre.org/api/cve/' + encodeURIComponent(id)),
        odFetch('https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=' + encodeURIComponent(id)),
        odFetch('https://api.first.org/data/v1/epss?cve=' + encodeURIComponent(id)),
        odFetch('https://vulnerability.circl.lu/api/vulnerability/' + encodeURIComponent(id))
      ]);
      var mitre = null, nvd = null, epss = null, kev = null;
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
      if (pair[2].status === 'fulfilled' && pair[2].value.ok) {
        try { var ej = await pair[2].value.json(); if (ej && ej.data && ej.data.length) epss = ej.data[0]; } catch (e) {}
      }
      if (pair[3].status === 'fulfilled' && pair[3].value.ok) {
        try {
          var cj = await pair[3].value.json();
          ((cj && cj.containers && cj.containers.adp) || []).forEach(function (a) {
            (a.other || []).forEach(function (o) { if (o && o.type === 'kev' && o.content && !kev) kev = o.content; });
          });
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
      if (epss) out.push('EPSS: ' + (Number(epss.epss) * 100).toFixed(1) + '%' + (epss.percentile != null ? ' (percentile ' + (Number(epss.percentile) * 100).toFixed(1) + '%)' : '') + (epss.date ? ' · ' + epss.date : ''));
      if (cwes.length) out.push('CWE: ' + cwes.filter(function (v, i, a) { return a.indexOf(v) === i; }).join(', '));
      if (nvd && nvd.cisaExploitAdd) {
        out.push('CISA KEV: ' + (nvd.cisaVulnerabilityName || 'Known exploited') + ' · added ' + String(nvd.cisaExploitAdd).slice(0, 10) + (nvd.cisaActionDue ? ' · action due ' + String(nvd.cisaActionDue).slice(0, 10) : ''));
      } else if (kev && kev.dateAdded) {
        out.push('CISA KEV: Known exploited · added ' + String(kev.dateAdded).slice(0, 10));
      }
      if (desc) out.push('', desc);
      if (refs.length) { out.push('', 'References (' + refs.length + '):'); refs.forEach(function (u) { out.push('- ' + u); }); }
      setOut('od-cve-out', out.join('\n'));
    } catch (e) { setOut('od-cve-out', errText(e)); }
  }

  /* ---------- Certificate Transparency ---------- */
  async function ctFetch(url, ms) {
    return odFetch(url, { timeout: ms });
  }
  function ctCollect(seen, domain, names) {
    names.forEach(function (n) {
      n = String(n || '').trim().toLowerCase().replace(/^\*\./, '').replace(/\.$/, '');
      if (!n) return;
      if (n !== domain && n.slice(-(domain.length + 1)) !== '.' + domain) return;
      if (!/^[a-z0-9._-]+$/.test(n)) return;
      seen[n] = 1;
    });
  }
  async function odCtSubdomains() {
    var inp = el('od-ct-input');
    if (!inp) return;
    var raw = inp.value.trim();
    if (!raw) { setOut('od-ct-out', T('tool-need-input', 'Enter a value first.')); return; }
    var domain = raw.replace(/^https?:\/\//i, '').split('/')[0].split('?')[0].split('#')[0].toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) { setOut('od-ct-out', T('tool-bad-input', 'Invalid input.')); return; }
    setOut('od-ct-out', T('tool-loading', 'Looking up…'));
    var seen = Object.create(null);
    var source = 'crt.sh', errors = [];
    try {
      /* crt.sh can be very slow (30-60 s on large domains) - hence our own longer timeout */
      var r = await ctFetch('https://crt.sh/?q=' + encodeURIComponent('%.' + domain) + '&output=json', 65000);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var rows = await r.json();
      if (!Array.isArray(rows)) throw new Error('Unexpected response');
      rows.forEach(function (row) {
        if (!row || !row.name_value) return;
        ctCollect(seen, domain, String(row.name_value).split('\n'));
      });
    } catch (e) {
      errors.push('crt.sh: ' + ((e && e.message) || e));
      source = 'Cert Spotter';
      try {
        var r2 = await ctFetch('https://api.certspotter.com/v1/issuances?domain=' + encodeURIComponent(domain) + '&include_subdomains=true&expand=dns_names', 20000);
        if (!r2.ok) throw new Error('HTTP ' + r2.status);
        var rows2 = await r2.json();
        if (!Array.isArray(rows2)) throw new Error('Unexpected response');
        rows2.forEach(function (row) { if (row && row.dns_names) ctCollect(seen, domain, row.dns_names); });
      } catch (e2) {
        errors.push('Cert Spotter: ' + ((e2 && e2.message) || e2));
        setOut('od-ct-out', T('tool-error', 'Lookup failed: ') + errors.join(' | '));
        return;
      }
    }
    var list = Object.keys(seen).sort();
    if (!list.length) { setOut('od-ct-out', T('tool-none', 'No data found.')); return; }
    var CAP = 1000;
    var shown = list.slice(0, CAP);
    var out = (source === 'crt.sh' ? '' : T('ct-fallback', 'crt.sh did not answer – used Cert Spotter instead.') + '\n\n')
      + T('ct-count', 'Found {n} unique hostnames:').replace('{n}', String(list.length)) + '\n\n' + shown.join('\n');
    if (list.length > CAP) out += '\n\n' + T('ct-more', '… and {n} more (not shown)').replace('{n}', String(list.length - CAP));
    setOut('od-ct-out', out);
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


  /* ---------- RDAP / WHOIS ---------- */
  function rdapVcardName(ent) {
    var arr = ent && ent.vcardArray && ent.vcardArray[1];
    if (!Array.isArray(arr)) return '';
    for (var i = 0; i < arr.length; i++) if (arr[i] && arr[i][0] === 'fn' && arr[i][3]) return String(arr[i][3]);
    return '';
  }
  function rdapEntityNames(list, role) {
    var out = [];
    (list || []).forEach(function (e) {
      if (role && (e.roles || []).indexOf(role) < 0) return;
      var n = rdapVcardName(e);
      if (n && out.indexOf(n) < 0) out.push(n);
    });
    return out;
  }
  function rdapEvent(d, action) {
    var e = (d.events || []).filter(function (x) { return x && x.eventAction === action; })[0];
    return e && e.eventDate ? String(e.eventDate).slice(0, 10) : '';
  }
  async function odRdapLookup() {
    var inp = el('od-rdap-input');
    if (!inp) return;
    var raw = inp.value.trim().replace(/^https?:\/\//i, '').split('/')[0].split('?')[0];
    if (!raw) { setOut('od-rdap-out', T('tool-need-input', 'Enter a value first.')); return; }
    var ip = isIPv4(raw) || isIPv6(raw);
    if (!ip && !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(raw)) { setOut('od-rdap-out', T('tool-bad-input', 'Invalid input.')); return; }
    setOut('od-rdap-out', T('tool-loading', 'Looking up…'));
    try {
      var r = await odFetch('https://rdap.org/' + (ip ? 'ip/' : 'domain/') + encodeURIComponent(raw));
      if (r.status === 404) { setOut('od-rdap-out', raw + '\n\n' + T('tool-none', 'No data found.')); return; }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var d = await r.json();
      var out = [];
      if (ip) {
        out.push('IP: ' + (d.startAddress || '') + (d.endAddress ? ' - ' + d.endAddress : ''));
        if (d.name) out.push('Name: ' + d.name);
        if (d.handle) out.push('Handle: ' + d.handle);
        if (d.country) out.push('Country: ' + d.country);
        if (d.type) out.push('Type: ' + d.type);
        var orgs = rdapEntityNames(d.entities);
        if (orgs.length) out.push('Org: ' + orgs.slice(0, 3).join(', '));
        var cre = rdapEvent(d, 'registration'); if (cre) out.push('Registered: ' + cre);
        var upd = rdapEvent(d, 'last changed'); if (upd) out.push('Updated: ' + upd);
      } else {
        out.push('Domain: ' + String(d.ldhName || raw).toUpperCase());
        if ((d.status || []).length) out.push('Status: ' + d.status.join(', '));
        var reg = rdapEntityNames(d.entities, 'registrar');
        if (reg.length) out.push('Registrar: ' + reg.join(', '));
        var cr = rdapEvent(d, 'registration'); if (cr) out.push('Registered: ' + cr);
        var ex = rdapEvent(d, 'expiration'); if (ex) out.push('Expires: ' + ex);
        var lu = rdapEvent(d, 'last changed') || rdapEvent(d, 'last update of RDAP database'); if (lu) out.push('Updated: ' + lu);
        var ns = (d.nameservers || []).map(function (n) { return n.ldhName; }).filter(Boolean);
        if (ns.length) { out.push('Nameservers (' + ns.length + '):'); ns.forEach(function (n) { out.push('- ' + n); }); }
        if (d.secureDNS) out.push('DNSSEC: ' + (d.secureDNS.delegationSigned ? 'signed' : 'unsigned'));
      }
      /* v9.704: local RDAP history and change detection */
      try {
        var hk = (ip ? 'ip:' : 'domain:') + raw.toLowerCase();
        var hist = JSON.parse(localStorage.getItem('hugin_rdap_hist_v1') || '{}');
        var summary = out.join('\n');
        var prev = hist[hk];
        if (prev && prev.text && prev.text !== summary) {
          var pLines = prev.text.split('\n'), cLines = summary.split('\n');
          var added = cLines.filter(function (l) { return pLines.indexOf(l) < 0; });
          var removed = pLines.filter(function (l) { return cLines.indexOf(l) < 0; });
          out.push('', 'Changes since ' + String(prev.ts || '').slice(0, 19).replace('T', ' ') + ' UTC:');
          added.forEach(function (l) { out.push('+ ' + l); });
          removed.forEach(function (l) { out.push('- ' + l); });
          if (!added.length && !removed.length) out.push('  (no change)');
        } else if (prev) out.push('', 'Same as last lookup (' + String(prev.ts || '').slice(0, 19).replace('T', ' ') + ' UTC).');
        hist[hk] = { ts: new Date().toISOString(), text: summary };
        var hk2 = Object.keys(hist); if (hk2.length > 80) { hk2.sort(function (a, b) { return String(hist[a].ts) < String(hist[b].ts) ? -1 : 1; }); hk2.slice(0, hk2.length - 80).forEach(function (k) { delete hist[k]; }); }
        localStorage.setItem('hugin_rdap_hist_v1', JSON.stringify(hist));
      } catch (e2) { }
      try { if (window.odNetDiffCaptureRdap) window.odNetDiffCaptureRdap(raw, d); } catch (e3) { }
      setOut('od-rdap-out', out.join('\n'));
    } catch (e) { setOut('od-rdap-out', errText(e)); }
  }
  window.odRdapHistory = function (key) { try { return (JSON.parse(localStorage.getItem('hugin_rdap_hist_v1') || '{}'))[String(key || '').toLowerCase()] || null; } catch (e) { return null; } };

  /* ---------- Package vulnerabilities (OSV) ---------- */
  var OSV_ECOSYSTEMS = { npm: 'npm', pypi: 'PyPI', python: 'PyPI', pip: 'PyPI', go: 'Go', golang: 'Go', maven: 'Maven', nuget: 'NuGet', packagist: 'Packagist', composer: 'Packagist', rubygems: 'RubyGems', gem: 'RubyGems', cargo: 'crates.io', 'crates.io': 'crates.io', rust: 'crates.io', hex: 'Hex', pub: 'Pub', dart: 'Pub' };
  function osvParse(raw) {
    var s = String(raw || '').trim();
    var eco = 'npm', rest = s;
    var m = s.match(/^([A-Za-z0-9_.-]+):(.+)$/);
    if (m && m[1].indexOf('@') < 0) { eco = m[1]; rest = m[2]; }
    var at = rest.lastIndexOf('@');
    var name = rest, version = '';
    if (at > 0) { name = rest.slice(0, at); version = rest.slice(at + 1); }
    var norm = OSV_ECOSYSTEMS[eco.toLowerCase()] || eco;
    return { ecosystem: norm, name: name.trim(), version: version.trim() };
  }
  function osvFixed(v) {
    var fixed = [];
    (v.affected || []).forEach(function (a) {
      (a.ranges || []).forEach(function (r) {
        (r.events || []).forEach(function (e) { if (e.fixed && fixed.indexOf(e.fixed) < 0) fixed.push(e.fixed); });
      });
    });
    return fixed;
  }
  async function odOsvLookup() {
    var inp = el('od-osv-input');
    if (!inp) return;
    var raw = inp.value.trim();
    if (!raw) { setOut('od-osv-out', T('tool-need-input', 'Enter a value first.')); return; }
    var q = osvParse(raw);
    if (!q.name) { setOut('od-osv-out', T('tool-bad-input', 'Invalid input.')); return; }
    setOut('od-osv-out', T('tool-loading', 'Looking up…'));
    try {
      var payload = { package: { name: q.name, ecosystem: q.ecosystem } };
      if (q.version) payload.version = q.version;
      var r = await odFetch('https://api.osv.dev/v1/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var d = await r.json();
      var vulns = (d && d.vulns) || [];
      var label = q.ecosystem + ':' + q.name + (q.version ? '@' + q.version : '');
      if (!vulns.length) { setOut('od-osv-out', 'Package: ' + label + '\n\n' + T('tool-none', 'No data found.')); return; }
      var out = ['Package: ' + label, 'Vulnerabilities: ' + vulns.length];
      vulns.slice(0, 15).forEach(function (v) {
        out.push('');
        out.push((v.id || '?') + ((v.aliases || []).length ? ' · ' + v.aliases.join(', ') : ''));
        if (v.summary) out.push('  ' + v.summary);
        var ds = v.database_specific || {};
        var sev = ds.severity ? String(ds.severity).toUpperCase() : '';
        var vectors = (v.severity || []).map(function (x) { return x && x.score; }).filter(Boolean);
        if (sev || vectors.length) out.push('  Severity: ' + [sev, vectors[0] || ''].filter(Boolean).join(' · '));
        var fixed = osvFixed(v);
        if (fixed.length) out.push('  Fixed: ' + fixed.join(', '));
        if (v.modified) out.push('  Updated: ' + String(v.modified).slice(0, 10));
        (v.references || []).map(function (x) { return x.url; }).filter(Boolean).slice(0, 3).forEach(function (u) { out.push('  ' + u); });
      });
      if (vulns.length > 15) out.push('', T('osv-more', '… and {n} more (not shown)').replace('{n}', String(vulns.length - 15)));
      setOut('od-osv-out', out.join('\n'));
    } catch (e) { setOut('od-osv-out', errText(e)); }
  }

  /* ---------- Global Hack Map lite: ransomware + CISA KEV + critical CVEs/EPSS + malicious packages ---------- */
  var TM_CENTROIDS = {"AW":[12.5,-69.97],"AF":[33,65],"AO":[-12.5,18.5],"AI":[18.25,-63.17],"AX":[60.12,19.9],"AL":[41,20],"AD":[42.5,1.5],"AE":[24,54],"AR":[-34,-64],"AM":[40,45],"AS":[-14.33,-170],"TF":[-49.25,69.17],"AG":[17.05,-61.8],"AU":[-27,133],"AT":[47.33,13.33],"AZ":[40.5,47.5],"BI":[-3.5,30],"BE":[50.83,4],"BJ":[9.5,2.25],"BF":[13,-2],"BD":[24,90],"BG":[43,25],"BH":[26,50.55],"BS":[24.25,-76],"BA":[44,18],"BL":[18.5,-63.42],"SH":[-15.95,-5.72],"BY":[53,28],"BZ":[17.25,-88.75],"BM":[32.33,-64.75],"BO":[-17,-65],"BQ":[12.18,-68.25],"BR":[-10,-55],"BB":[13.17,-59.53],"BN":[4.5,114.67],"BT":[27.5,90.5],"BV":[-54.43,3.4],"BW":[-22,24],"CF":[7,21],"CA":[60,-95],"CC":[-12.5,96.83],"CH":[47,8],"CL":[-30,-71],"CN":[35,105],"CI":[8,-5],"CM":[6,12],"CD":[0,25],"CG":[-1,15],"CK":[-21.23,-159.77],"CO":[4,-72],"KM":[-12.17,44.25],"CV":[16,-24],"CR":[10,-84],"CU":[21.5,-80],"CW":[12.12,-68.93],"CX":[-10.5,105.67],"KY":[19.5,-80.5],"CY":[35,33],"CZ":[49.75,15.5],"DE":[51,9],"DJ":[11.5,43],"DM":[15.42,-61.33],"DK":[56,10],"DO":[19,-70.67],"DZ":[28,3],"EC":[-2,-77.5],"EG":[27,30],"ER":[15,39],"EH":[24.5,-13],"ES":[40,-4],"EE":[59,26],"ET":[8,38],"FI":[64,26],"FJ":[-18,175],"FK":[-51.75,-59],"FR":[46,2],"FO":[62,-7],"FM":[6.92,158.25],"GA":[-1,11.75],"GB":[54,-2],"GE":[42,43.5],"GG":[49.47,-2.58],"GH":[8,-2],"GI":[36.13,-5.35],"GN":[11,-10],"GP":[16.25,-61.58],"GM":[13.47,-16.57],"GW":[12,-15],"GQ":[2,10],"GR":[39,22],"GD":[12.12,-61.67],"GL":[72,-40],"GT":[15.5,-90.25],"GF":[4,-53],"GU":[13.47,144.78],"GY":[5,-59],"HK":[22.27,114.19],"HM":[-53.1,72.52],"HN":[15,-86.5],"HR":[45.17,15.5],"HT":[19,-72.42],"HU":[47,20],"ID":[-5,120],"IM":[54.25,-4.5],"IN":[20,77],"IO":[-6,71.5],"IE":[53,-8],"IR":[32,53],"IQ":[33,44],"IS":[65,-18],"IL":[31.47,35.13],"IT":[42.83,12.83],"JM":[18.25,-77.5],"JE":[49.25,-2.17],"JO":[31,36],"JP":[36,138],"KZ":[48,68],"KE":[1,38],"KG":[41,75],"KH":[13,105],"KI":[1.42,173],"KN":[17.33,-62.75],"KR":[37,127.5],"XK":[42.67,21.17],"KW":[29.5,45.75],"LA":[18,105],"LB":[33.83,35.83],"LR":[6.5,-9.5],"LY":[25,17],"LC":[13.88,-60.97],"LI":[47.27,9.53],"LK":[7,81],"LS":[-29.5,28.5],"LT":[56,24],"LU":[49.75,6.17],"LV":[57,25],"MO":[22.17,113.55],"MF":[18.08,-63.95],"MA":[32,-5],"MC":[43.73,7.4],"MD":[47,29],"MG":[-20,47],"MV":[3.25,73],"MX":[23,-102],"MH":[9,168],"MK":[41.83,22],"ML":[17,-4],"MT":[35.83,14.58],"MM":[22,98],"ME":[42.5,19.3],"MN":[46,105],"MP":[15.2,145.75],"MZ":[-18.25,35],"MR":[20,-12],"MS":[16.75,-62.2],"MQ":[14.67,-61],"MU":[-20.28,57.55],"MW":[-13.5,34],"MY":[2.5,112.5],"YT":[-12.83,45.17],"NA":[-22,17],"NC":[-21.5,165.5],"NE":[16,8],"NF":[-29.03,167.95],"NG":[10,8],"NI":[13,-85],"NU":[-19.03,-169.87],"NL":[52.5,5.75],"NO":[62,10],"NP":[28,84],"NR":[-0.53,166.92],"NZ":[-41,174],"OM":[21,57],"PK":[30,70],"PA":[9,-80],"PN":[-25.07,-130.1],"PE":[-10,-76],"PH":[13,122],"PW":[7.5,134.5],"PG":[-6,147],"PL":[52,20],"PR":[18.25,-66.5],"KP":[40,127],"PT":[39.5,-8],"PY":[-23,-58],"PS":[31.9,35.2],"PF":[-15,-140],"QA":[25.5,51.25],"RE":[-21.15,55.5],"RO":[46,25],"RU":[60,100],"RW":[-2,30],"SA":[25,45],"SD":[15,30],"SN":[14,-14],"SG":[1.37,103.8],"GS":[-54.5,-37],"SJ":[78,20],"SB":[-8,159],"SL":[8.5,-11.5],"SV":[13.83,-88.92],"SM":[43.77,12.42],"SO":[10,49],"PM":[46.83,-56.33],"RS":[44,21],"SS":[7,30],"ST":[1,7],"SR":[4,-56],"SK":[48.67,19.5],"SI":[46.12,14.82],"SE":[62,15],"SZ":[-26.5,31.5],"SX":[18.03,-63.05],"SC":[-4.58,55.67],"SY":[35,38],"TC":[21.75,-71.58],"TD":[15,19],"TG":[8,1.17],"TH":[15,100],"TJ":[39,71],"TK":[-9,-172],"TM":[40,60],"TL":[-8.83,125.92],"TO":[-20,-175],"TT":[11,-61],"TN":[34,9],"TR":[39,35],"TV":[-8,178],"TW":[23.5,121],"TZ":[-6,35],"UG":[1,32],"UA":[49,32],"UM":[19.3,166.63],"UY":[-33,-56],"US":[38,-97],"UZ":[41,64],"VA":[41.9,12.45],"VC":[13.25,-61.2],"VE":[8,-66],"VG":[18.43,-64.62],"VI":[18.35,-64.93],"VN":[16.17,107.83],"VU":[-16,167],"WF":[-13.3,-176.2],"WS":[-13.58,-172.33],"YE":[15,48],"ZA":[-29,24],"ZM":[-15,30],"ZW":[-20,30]};
  var TM_KEV_URL = 'https://raw.githubusercontent.com/aboutcode-org/aboutcode-mirror-kev/main/known_exploited_vulnerabilities.json';
  var TM_RANSOM_URL = 'https://ransom.privtools.eu/assets/recent.json';
  var TM_GH_URL = 'https://api.github.com/advisories?type=malware&per_page=20';
  var tmMap = null, tmLayer = null;
  function tmEsc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function tmStrip(v) { return String(v == null ? '' : v).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); }
  function tmDays() { var sel = el('od-threatmap-window'); return sel ? Math.max(1, Math.min(120, Number(sel.value) || 30)) : 30; }
  function tmDate(ms) { return new Date(ms).toISOString().slice(0, 10); }
  function tmCacheGet(key, ttl) {
    try { var o = JSON.parse(localStorage.getItem(key) || 'null'); if (o && o.ts && Date.now() - o.ts < ttl) return o.data; } catch (e) {}
    return null;
  }
  function tmCacheSet(key, data) { try { localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data: data })); } catch (e) {} }
  async function tmGetJson(url, cacheKey, ttl) {
    if (cacheKey) { var cached = tmCacheGet(cacheKey, ttl); if (cached) return cached; }
    var r = await odFetch(url);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    var j = await r.json();
    if (cacheKey) tmCacheSet(cacheKey, j);
    return j;
  }
  function tmEnsureMap() {
    var box = el('od-threatmap-map');
    if (!box || !window.L) return null;
    box.style.display = 'block';
    if (!tmMap) {
      box.textContent = '';
      tmMap = L.map(box).setView([20, 0], 2);
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', { attribution: 'Tiles &copy; Esri', maxZoom: 18 }).addTo(tmMap);
      tmLayer = L.layerGroup().addTo(tmMap);
    }
    setTimeout(function () { try { tmMap.invalidateSize(); } catch (e) {} }, 150);
    return tmMap;
  }
  function tmDrawCountries(byCountry) {
    var map = tmEnsureMap();
    if (!map) return 0;
    tmLayer.clearLayers();
    var pts = [];
    Object.keys(byCountry).forEach(function (code) {
      var ll = TM_CENTROIDS[code];
      if (!ll || code === 'AQ') return;
      var arr = byCountry[code];
      var groups = {};
      arr.forEach(function (v) { groups[v.group] = (groups[v.group] || 0) + 1; });
      var top = Object.keys(groups).sort(function (a, b) { return groups[b] - groups[a]; }).slice(0, 5)
        .map(function (g) { return tmEsc(g) + ' (' + groups[g] + ')'; }).join(', ');
      var radius = Math.min(28, 5 + Math.sqrt(arr.length) * 3);
      L.circleMarker(ll, { radius: radius, color: '#f87171', weight: 1, fillColor: '#f87171', fillOpacity: 0.35 })
        .bindPopup('<b>' + tmEsc(code) + '</b> &middot; ' + arr.length + '<br>' + top
          + '<br><button type="button" class="btn btn-secondary btn-sm" onclick="odThreatMapFilterCountry(\'' + tmEsc(code) + '\')">' + tmEsc(T('tm-country-filter', 'Country')) + ': ' + tmEsc(code) + '</button>')
        .addTo(tmLayer);
      pts.push(ll);
    });
    if (pts.length) { try { map.fitBounds(pts, { padding: [20, 20], maxZoom: 5 }); } catch (e) {} }
    return pts.length;
  }
  function tmFillSelect(id, values, allLabel) {
    var sel = el(id);
    if (!sel) return;
    var cur = sel.value;
    sel.innerHTML = '<option value="">' + tmEsc(allLabel) + '</option>' + values.map(function (v) { return '<option value="' + tmEsc(v) + '">' + tmEsc(v) + '</option>'; }).join('');
    sel.value = (cur && values.indexOf(cur) >= 0) ? cur : '';
  }
  function odThreatMapFilterCountry(code) {
    var sel = el('od-threatmap-country');
    if (sel) sel.value = String(code || '');
    odThreatMapRun();
  }
  window.odThreatMapFilterCountry = odThreatMapFilterCountry;
  function odThreatMapClear() {
    var out = el('od-threatmap-out'); if (out) out.textContent = '';
    var st = el('od-threatmap-status'); if (st) st.textContent = '';
    if (tmLayer) tmLayer.clearLayers();
    var box = el('od-threatmap-map'); if (box) box.style.display = 'none';
  }
  async function odThreatMapRun() {
    var out = el('od-threatmap-out'), st = el('od-threatmap-status');
    if (out) out.textContent = '';
    if (st) st.textContent = T('tm-loading', 'Loading threat data…');
    var days = tmDays();
    var from = Date.now() - days * 864e5;
    var iso = new Date(from).toISOString().slice(0, 19) + '.000';
    var isoEnd = new Date().toISOString().slice(0, 19) + '.000';
    var nvdUrl = 'https://services.nvd.nist.gov/rest/json/cves/2.0?pubStartDate=' + encodeURIComponent(iso) + '&pubEndDate=' + encodeURIComponent(isoEnd) + '&cvssV3Severity=CRITICAL&resultsPerPage=50';
    var res = await Promise.allSettled([
      tmGetJson(TM_KEV_URL, 'od_tm_kev_v1', 6 * 3600e3),
      tmGetJson(TM_RANSOM_URL, 'od_tm_ransom_v1', 15 * 60e3),
      tmGetJson(nvdUrl, null, 0),
      tmGetJson(TM_GH_URL, 'od_tm_gh_v1', 6 * 3600e3)
    ]);
    var kev = res[0].status === 'fulfilled' ? res[0].value : null;
    var ransom = res[1].status === 'fulfilled' ? res[1].value : null;
    var nvd = res[2].status === 'fulfilled' ? res[2].value : null;
    var gh = res[3].status === 'fulfilled' ? res[3].value : null;
    var failed = ['KEV', 'Ransomware', 'NVD', 'GitHub'].filter(function (n, i) { return res[i].status !== 'fulfilled'; });
    var lines = [];

    /* Ransomware claims */
    var byCountry = {}, groupCount = {};
    if (Array.isArray(ransom)) {
      var claims = [];
      ransom.forEach(function (v) {
        var t = Date.parse(v.discovered || '');
        if (!(t >= from)) return;
        claims.push({
          country: String(v.country || '').toUpperCase() || '??',
          group: tmStrip(v.group_name) || '?',
          title: tmStrip(v.post_title),
          activity: String(v.activity || ''),
          ts: t
        });
      });
      var sectors = claims.map(function (c) { return c.activity; }).filter(Boolean).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort();
      var countries = claims.map(function (c) { return c.country; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort();
      tmFillSelect('od-threatmap-sector', sectors, T('tm-all', 'All'));
      tmFillSelect('od-threatmap-country', countries, T('tm-all', 'All'));
      var sectorSel = (el('od-threatmap-sector') || {}).value || '';
      var countrySel = (el('od-threatmap-country') || {}).value || '';
      var filtered = claims.filter(function (c) {
        return (!sectorSel || c.activity === sectorSel) && (!countrySel || c.country === countrySel);
      });
      filtered.forEach(function (c) {
        (byCountry[c.country] = byCountry[c.country] || []).push({ group: c.group, title: c.title, activity: c.activity });
        groupCount[c.group] = (groupCount[c.group] || 0) + 1;
      });
      var total = filtered.length;
      var markers = tmDrawCountries(byCountry);
      lines.push(T('tm-ransom', 'Ransomware claims') + ' (' + days + ' ' + T('tm-days', 'days') + '): ' + total + ' · ' + Object.keys(byCountry).length + ' ' + T('tm-countries', 'countries'));
      var topC = Object.keys(byCountry).sort(function (a, b) { return byCountry[b].length - byCountry[a].length; }).slice(0, 12);
      if (topC.length) lines.push('  ' + topC.map(function (c) { return (c === '??' ? T('tm-unknown-country', 'Unknown') : c) + ' ' + byCountry[c].length; }).join(' · '));
      var topG = Object.keys(groupCount).sort(function (a, b) { return groupCount[b] - groupCount[a]; }).slice(0, 10);
      if (topG.length) lines.push('  ' + T('tm-groups', 'Groups') + ': ' + topG.map(function (g) { return g + ' (' + groupCount[g] + ')'; }).join(' · '));
      if (markers) lines.push('  ' + T('tm-map', 'Map') + ': ' + markers + ' ' + T('tm-countries', 'countries'));
      var newest = filtered.slice().sort(function (a, b) { return b.ts - a.ts; }).slice(0, 8);
      if (newest.length) {
        lines.push('  ' + T('tm-latest', 'Latest claims') + ':');
        newest.forEach(function (c) { lines.push('  ' + new Date(c.ts).toISOString().slice(0, 10) + ' · ' + c.country + ' · ' + c.group + ' · ' + (c.title || '').slice(0, 60)); });
      }
      lines.push('');
    }

    /* CISA KEV */
    if (kev && Array.isArray(kev.vulnerabilities)) {
      var all = kev.vulnerabilities;
      var recent = all.filter(function (v) { return (v.dateAdded || '') >= tmDate(from); })
        .sort(function (a, b) { return String(b.dateAdded).localeCompare(String(a.dateAdded)); });
      var shown = recent.length ? recent : all.slice().sort(function (a, b) { return String(b.dateAdded).localeCompare(String(a.dateAdded)); }).slice(0, 10);
      lines.push('CISA KEV (' + (kev.catalogVersion || '?') + '): ' + all.length + ' ' + T('tm-total', 'total') + ' · ' + recent.length + ' ' + T('tm-new', 'new') + ' ' + days + ' ' + T('tm-days', 'days'));
      shown.slice(0, 12).forEach(function (v) {
        lines.push('  ' + v.cveID + ' · ' + v.vendorProject + ' ' + v.product + ' · ' + v.dateAdded + (v.knownRansomwareCampaignUse === 'Known' ? ' · ' + T('tm-ransom-use', 'ransomware') : ''));
      });
      lines.push('');
    }

    /* Critical CVEs + EPSS */
    var cveRows = [];
    if (nvd && Array.isArray(nvd.vulnerabilities)) {
      nvd.vulnerabilities.forEach(function (x) {
        var c = x.cve || {};
        var m = (c.metrics && (c.metrics.cvssMetricV31 || c.metrics.cvssMetricV30 || c.metrics.cvssMetricV2)) || [];
        var sc = m[0] && m[0].cvssData ? m[0].cvssData.baseScore : '';
        var desc = (c.descriptions || []).filter(function (d) { return d.lang === 'en'; })[0];
        cveRows.push({ id: c.id, score: sc, desc: desc ? desc.value : '' });
      });
    }
    var epss = {};
    if (cveRows.length) {
      try {
        var ids = cveRows.map(function (r) { return r.id; }).slice(0, 40);
        var e = await tmGetJson('https://api.first.org/data/v1/epss?cve=' + ids.join(','), 'od_tm_epss_v1', 3600e3);
        (e.data || []).forEach(function (x) { epss[x.cve] = x.epss; });
      } catch (e) {}
    }
    if (cveRows.length) {
      lines.push(T('tm-cve', 'Critical CVEs') + ' (' + days + ' ' + T('tm-days', 'days') + '): ' + (nvd.totalResults || cveRows.length));
      cveRows.slice(0, 15).forEach(function (r) {
        var p = epss[r.id] != null ? Number(epss[r.id]) : null;
        lines.push('  ' + r.id + ' · CVSS ' + (r.score || '?') + (p != null ? ' · EPSS ' + (p * 100).toFixed(1) + '%' : '') + (r.desc ? ' · ' + r.desc.slice(0, 110) : ''));
      });
      lines.push('');
    }

    /* Malicious packages */
    if (Array.isArray(gh) && gh.length) {
      lines.push(T('tm-packages', 'Malicious packages') + ' (GitHub Advisory): ' + gh.length);
      gh.slice(0, 12).forEach(function (a) {
        lines.push('  ' + (a.ghsa_id || '?') + ' · ' + (a.summary || '') + (a.published_at ? ' · ' + String(a.published_at).slice(0, 10) : ''));
      });
      lines.push('');
    } else if (gh && gh.message) {
      lines.push(T('tm-packages', 'Malicious packages') + ': ' + gh.message);
    }

    if (!lines.length) lines.push(T('tool-none', 'No data found.'));
    if (out) out.textContent = lines.join('\n').replace(/\n+$/, '');
    if (st) st.textContent = failed.length
      ? T('tm-partial', 'Could not fetch: ') + failed.join(', ') + ' – ' + T('tm-partial-hint', 'try again or check the CORS proxy.')
      : T('tm-done', 'Done') + ' · ' + new Date().toLocaleTimeString();
  }

  window.odIpIntel = odIpIntel;
  window.odCveLookup = odCveLookup;
  window.odCtSubdomains = odCtSubdomains;
  window.odAsnLookup = odAsnLookup;
  window.odLeiLookup = odLeiLookup;
  window.odOsvLookup = odOsvLookup;
  window.odRdapLookup = odRdapLookup;
  window.odThreatMapRun = odThreatMapRun;
  window.odThreatMapClear = odThreatMapClear;
})();
