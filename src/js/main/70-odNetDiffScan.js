/* v9.721: RDAP + DNS structured snapshot diff and save active scan/banner results to a case with evidence, snapshot and custody. */
(function () {
  'use strict';
  var NK = 'hugin_net_diff_v1';
  var DNS_TYPES = ['A', 'AAAA', 'MX', 'NS', 'TXT', 'CNAME'];
  var TYPE_NUM = { 1: 'A', 28: 'AAAA', 15: 'MX', 2: 'NS', 16: 'TXT', 5: 'CNAME' };
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nowIso() { return new Date().toISOString(); }
  function fmt(iso) { try { return iso ? new Date(iso).toLocaleString() : ''; } catch (e) { return String(iso || ''); } }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function loadStore() { var s = read(NK, { version: 1, domains: {} }); if (!s.domains || typeof s.domains !== 'object' || Array.isArray(s.domains)) s.domains = {}; return s; }
  function saveStore(s) { write(NK, s); }
  function setStatus(id, msg, bad) { var el = $(id); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function toast(m, k) { try { if (window.odToast) window.odToast(String(m), k || 'success'); } catch (e) {} }
  function normDomain(v) {
    return String(v == null ? '' : v).trim().toLowerCase().replace(/^[a-z][a-z0-9+.-]*:\/\//, '').split('/')[0].split('?')[0].split('#')[0].replace(/:\d+$/, '').replace(/\.$/, '');
  }
  function validDomain(d) { return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(d); }
  function uniqSorted(a) { var seen = {}, out = []; (a || []).forEach(function (x) { var s = String(x == null ? '' : x).trim(); if (s && !seen[s]) { seen[s] = 1; out.push(s); } }); out.sort(); return out; }
  function diffSet(oldArr, newArr) {
    var oldSet = {}, newSet = {}, added = [], removed = [];
    (oldArr || []).forEach(function (x) { oldSet[String(x)] = 1; }); (newArr || []).forEach(function (x) { newSet[String(x)] = 1; });
    (newArr || []).forEach(function (x) { if (!oldSet[String(x)]) added.push(String(x)); });
    (oldArr || []).forEach(function (x) { if (!newSet[String(x)]) removed.push(String(x)); });
    return { added: added.sort(), removed: removed.sort() };
  }

  /* ===== RDAP extraction ===== */
  function vcardName(ent) {
    var arr = ent && ent.vcardArray && ent.vcardArray[1];
    if (!Array.isArray(arr)) return '';
    for (var i = 0; i < arr.length; i++) if (arr[i] && arr[i][0] === 'fn' && arr[i][3]) return String(arr[i][3]);
    return '';
  }
  function entityNames(list, role) {
    var out = [];
    (list || []).forEach(function (e) {
      if (role && (e.roles || []).indexOf(role) < 0) return;
      var n = vcardName(e); if (n && out.indexOf(n) < 0) out.push(n);
    });
    return out;
  }
  function rdapEvent(d, action) {
    var e = ((d && d.events) || []).filter(function (x) { return x && x.eventAction === action; })[0];
    return e && e.eventDate ? String(e.eventDate).slice(0, 10) : '';
  }
  function rdapSnapshotFrom(raw, d) {
    d = d || {};
    var domain = normDomain(d.ldhName || raw || '');
    var ns = (d.nameservers || []).map(function (n) { return String((n && (n.ldhName || n.name)) || '').toLowerCase().replace(/\.$/, ''); }).filter(Boolean);
    var status = (d.status || []).map(function (s) { return String(s); }).filter(Boolean);
    var reg = entityNames(d.entities, 'registrar');
    return {
      at: nowIso(), domain: domain, name: String(d.ldhName || raw || ''),
      registrar: reg.join(', '),
      orgs: entityNames(d.entities).slice(0, 6),
      nameservers: uniqSorted(ns), status: uniqSorted(status),
      registered: rdapEvent(d, 'registration'), expires: rdapEvent(d, 'expiration'),
      updated: rdapEvent(d, 'last changed') || rdapEvent(d, 'last update of RDAP database'),
      secureDns: d.secureDNS ? (d.secureDNS.delegationSigned ? 'signed' : 'unsigned') : ''
    };
  }
  function diffRdap(prev, cur) {
    if (!prev || !cur) return { changes: [], fields: {} };
    var changes = [], fields = {};
    if (String(prev.registrar || '') !== String(cur.registrar || '')) { fields.registrar = { from: prev.registrar || '', to: cur.registrar || '' }; changes.push('Registrar changed: ' + (prev.registrar || '—') + ' → ' + (cur.registrar || '—')); }
    var ns = diffSet(prev.nameservers, cur.nameservers);
    if (ns.added.length || ns.removed.length) {
      fields.nameservers = ns;
      changes.push('Nameservers changed: ' + (ns.added.length ? 'added: ' + ns.added.join(', ') : '') + (ns.added.length && ns.removed.length ? ' · ' : '') + (ns.removed.length ? 'removed: ' + ns.removed.join(', ') : ''));
    }
    var st = diffSet(prev.status, cur.status);
    if (st.added.length || st.removed.length) {
      fields.status = st;
      changes.push('Status changed: ' + (st.added.length ? 'added: ' + st.added.join(', ') : '') + (st.added.length && st.removed.length ? ' · ' : '') + (st.removed.length ? 'removed: ' + st.removed.join(', ') : ''));
    }
    if (String(prev.expires || '') !== String(cur.expires || '')) { fields.expires = { from: prev.expires || '', to: cur.expires || '' }; changes.push('Expiry changed: ' + (prev.expires || '—') + ' → ' + (cur.expires || '—')); }
    if (String(prev.updated || '') !== String(cur.updated || '')) { fields.updated = { from: prev.updated || '', to: cur.updated || '' }; changes.push('Updated date changed: ' + (prev.updated || '—') + ' → ' + (cur.updated || '—')); }
    if (String(prev.registered || '') !== String(cur.registered || '')) { fields.registered = { from: prev.registered || '', to: cur.registered || '' }; changes.push('Registered date changed: ' + (prev.registered || '—') + ' → ' + (cur.registered || '—')); }
    return { changes: changes, fields: fields };
  }

  /* ===== DNS via DNS-over-HTTPS (dns.google) ===== */
  async function fetchDnsType(domain, type) {
    var url = 'https://dns.google/resolve?name=' + encodeURIComponent(domain) + '&type=' + encodeURIComponent(type);
    var res = await fetch(url, { cache: 'no-store' });
    if (!res || !res.ok) throw new Error('DNS ' + type + ' HTTP ' + (res ? res.status : '?'));
    var j = await res.json();
    var out = [];
    ((j && j.Answer) || []).forEach(function (a) {
      if (!a || (a.type != null && TYPE_NUM[a.type] && TYPE_NUM[a.type] !== type)) return;
      var v = String(a.data == null ? '' : a.data).trim();
      if (type === 'TXT') v = v.replace(/^"|"$/g, '');
      if (type === 'NS' || type === 'CNAME' || type === 'MX') v = v.replace(/\.$/, type === 'NS' || type === 'CNAME' ? '' : '');
      if (v) out.push(v);
    });
    return uniqSorted(out);
  }
  async function fetchDns(domain) {
    var recs = {}, okCount = 0, errors = [];
    var results = await Promise.all(DNS_TYPES.map(function (t) { return fetchDnsType(domain, t).then(function (v) { return { type: t, ok: true, values: v }; }, function (e) { return { type: t, ok: false, error: String((e && e.message) || e) }; }); }));
    results.forEach(function (r) { if (r.ok) { okCount++; recs[r.type] = r.values; } else errors.push(r.error); });
    if (!okCount) throw new Error('DNS lookup failed: ' + (errors[0] || 'no response'));
    return { at: nowIso(), records: recs, errors: errors };
  }
  function diffDns(prev, cur) {
    if (!prev || !cur) return { changes: [], fields: {} };
    var changes = [], fields = {};
    var p = prev.records || {}, c = cur.records || {};
    DNS_TYPES.forEach(function (t) {
      var d = diffSet(p[t] || [], c[t] || []);
      if (d.added.length || d.removed.length) {
        fields[t] = d;
        changes.push(t + ' changed: ' + (d.added.length ? 'added ' + d.added.join(', ') : '') + (d.added.length && d.removed.length ? ' · ' : '') + (d.removed.length ? 'removed ' + d.removed.join(', ') : ''));
      }
    });
    return { changes: changes, fields: fields };
  }

  function storeSnapshot(domain, patch) {
    var store = loadStore();
    var rec = store.domains[domain] || { domain: domain, snapshots: [] };
    if (!Array.isArray(rec.snapshots)) rec.snapshots = [];
    var prevRdap = null, prevDns = null;
    for (var i = 0; i < rec.snapshots.length; i++) {
      var s = rec.snapshots[i];
      if (!prevRdap && s && s.rdap) prevRdap = s.rdap;
      if (!prevDns && s && s.dns) prevDns = s.dns;
      if (prevRdap && prevDns) break;
    }
    var rdiff = patch.rdap ? diffRdap(prevRdap, patch.rdap) : null;
    var ddiff = patch.dns ? diffDns(prevDns, patch.dns) : null;
    var snap = { at: nowIso(), rdap: patch.rdap || null, dns: patch.dns || null };
    rec.snapshots.unshift(snap);
    if (rec.snapshots.length > 30) rec.snapshots.length = 30;
    rec.updatedAt = snap.at;
    store.domains[domain] = rec;
    var keys = Object.keys(store.domains);
    if (keys.length > 80) {
      keys.sort(function (a, b) { return String(store.domains[a].updatedAt || '') < String(store.domains[b].updatedAt || '') ? -1 : 1; });
      keys.slice(0, keys.length - 80).forEach(function (k) { delete store.domains[k]; });
    }
    saveStore(store);
    return { domain: domain, record: rec, snapshot: snap, prevRdap: prevRdap, prevDns: prevDns, rdapDiff: rdiff, dnsDiff: ddiff };
  }

  function captureRdap(raw, d) {
    var domain = normDomain(raw || (d && d.ldhName) || '');
    if (!domain) return null;
    var rdap = rdapSnapshotFrom(raw, d);
    var res = storeSnapshot(domain, { rdap: rdap });
    window._odNetDiffLastRdap = res;
    return res;
  }

  function baselineAndChanges(res) {
    var parts = [];
    if (res.rdapDiff) {
      if (res.prevRdap) parts.push(res.rdapDiff.changes.length ? 'RDAP changes: ' + res.rdapDiff.changes.join(' · ') : 'RDAP unchanged');
      else parts.push('RDAP baseline stored');
    }
    if (res.dnsDiff) {
      if (res.prevDns) parts.push(res.dnsDiff.changes.length ? 'DNS changes: ' + res.dnsDiff.changes.join(' · ') : 'DNS unchanged');
      else parts.push('DNS baseline stored');
    }
    return parts;
  }

  async function run(domainArg) {
    var inp = $('od-netdiff-domain'), btn = $('od-netdiff-run');
    var domain = normDomain(domainArg != null ? domainArg : (inp ? inp.value : ''));
    if (!domain) { setStatus('od-netdiff-status', 'Enter a domain first (e.g. example.com).', true); if (inp) inp.focus(); return null; }
    if (!validDomain(domain)) { setStatus('od-netdiff-status', 'Invalid domain: ' + domain, true); return null; }
    if (inp) inp.value = domain;
    setStatus('od-netdiff-status', 'Checking RDAP and DNS for ' + domain + '…');
    if (btn) btn.disabled = true;
    try {
      var rdapPromise = (async function () {
        try {
          var r = await fetch('https://rdap.org/domain/' + encodeURIComponent(domain), { cache: 'no-store' });
          if (!r) throw new Error('No response');
          if (r.status === 404) throw new Error('No RDAP record found');
          if (!r.ok) throw new Error('HTTP ' + r.status);
          var j = await r.json();
          return { ok: true, snap: rdapSnapshotFrom(domain, j) };
        } catch (e) { return { ok: false, error: String((e && e.message) || e) }; }
      })();
      var dnsPromise = fetchDns(domain).then(function (d) { return { ok: true, snap: d }; }, function (e) { return { ok: false, error: String((e && e.message) || e) }; });
      var both = await Promise.all([rdapPromise, dnsPromise]);
      var rr = both[0], dr = both[1];
      if (!rr.ok && !dr.ok) {
        setStatus('od-netdiff-status', 'Both RDAP and DNS failed for ' + domain + ' · RDAP: ' + rr.error + ' · DNS: ' + dr.error, true);
        window._odNetDiffLast = { ok: false, domain: domain, rdapError: rr.error, dnsError: dr.error };
        return window._odNetDiffLast;
      }
      var res = storeSnapshot(domain, { rdap: rr.ok ? rr.snap : null, dns: dr.ok ? dr.snap : null });
      res.rdapError = rr.ok ? '' : rr.error; res.dnsError = dr.ok ? '' : dr.error; res.ok = true;
      var parts = baselineAndChanges(res);
      var summary = 'Diff for ' + domain + ' · ' + (rr.ok ? 'RDAP ok' : 'RDAP failed: ' + rr.error) + ' · ' + (dr.ok ? 'DNS ok' : 'DNS failed: ' + dr.error) + ' · ' + parts.join(' · ');
      window._odNetDiffLast = res;
      renderDomain(domain, res);
      renderList();
      setStatus('od-netdiff-status', summary);
      return res;
    } finally { if (btn) btn.disabled = false; }
  }

  function renderDomain(domain, res) {
    var out = $('od-netdiff-out'); if (!out) return;
    var store = loadStore(), rec = store.domains[domain];
    if (!rec || !rec.snapshots || !rec.snapshots.length) { out.innerHTML = '<div class="od-small-muted">No snapshot stored for ' + esc(domain) + ' yet. Run a check to create a baseline.</div>'; return; }
    var snap = (res && res.snapshot) || rec.snapshots[0];
    var r = snap.rdap, d = snap.dns;
    var html = '<div class="od-nd-card"><div class="od-nd-head"><strong>' + esc(domain) + '</strong><small>' + esc(fmt(snap.at)) + ' · ' + rec.snapshots.length + ' snapshot' + (rec.snapshots.length === 1 ? '' : 's') + ' stored</small></div>';
    if (r) {
      html += '<div class="od-nd-kv"><div><span>Registrar</span><strong>' + esc(r.registrar || '—') + '</strong></div><div><span>Registered</span><strong>' + esc(r.registered || '—') + '</strong></div><div><span>Expires</span><strong>' + esc(r.expires || '—') + '</strong></div><div><span>Updated</span><strong>' + esc(r.updated || '—') + '</strong></div></div>';
      html += '<div class="od-nd-line"><b>Nameservers</b> ' + (r.nameservers && r.nameservers.length ? r.nameservers.map(function (x) { return '<code>' + esc(x) + '</code>'; }).join(' ') : '—') + '</div>';
      html += '<div class="od-nd-line"><b>Status</b> ' + (r.status && r.status.length ? r.status.map(function (x) { return '<span class="od-nd-pill">' + esc(x) + '</span>'; }).join(' ') : '—') + '</div>';
    } else if (res && res.rdapError) html += '<div class="od-nd-err">RDAP failed: ' + esc(res.rdapError) + '</div>';
    if (d) {
      html += '<div class="od-nd-dns">' + DNS_TYPES.map(function (t) {
        var vals = (d.records && d.records[t]) || [];
        return '<div class="od-nd-line"><b>' + t + '</b> ' + (vals.length ? vals.map(function (x) { return '<code>' + esc(x) + '</code>'; }).join(' ') : '<span class="od-small-muted">—</span>') + '</div>';
      }).join('') + '</div>';
    } else if (res && res.dnsError) html += '<div class="od-nd-err">DNS failed: ' + esc(res.dnsError) + '</div>';
    var changes = [];
    if (res) {
      if (res.rdapDiff && res.rdapDiff.changes.length) changes = changes.concat(res.rdapDiff.changes);
      if (res.dnsDiff && res.dnsDiff.changes.length) changes = changes.concat(res.dnsDiff.changes);
    }
    if (res) {
      var prevFound = (res.rdapDiff && res.prevRdap) || (res.dnsDiff && res.prevDns);
      if (changes.length) html += '<div class="od-nd-changes"><strong>Changes since previous snapshot</strong><ul>' + changes.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>';
      else if (prevFound) html += '<div class="od-nd-same">No RDAP or DNS changes since previous snapshot.</div>';
      else html += '<div class="od-nd-base">Baseline stored for ' + esc(domain) + ((res.rdapDiff ? '' : ' · RDAP unavailable') + (res.dnsDiff ? '' : ' · DNS unavailable')) + '. Run again later to detect changes.</div>';
    } else {
      var latestPrev = rec.snapshots[1];
      if (latestPrev) html += '<div class="od-nd-card-foot">Previous snapshot: ' + esc(fmt(latestPrev.at)) + ' · ' + (latestPrev.rdap ? 'RDAP + ' : '') + (latestPrev.dns ? 'DNS' : '') + ' stored.</div>';
    }
    html += '</div>';
    out.innerHTML = html;
  }

  function renderList() {
    var box = $('od-netdiff-list'), store = loadStore(), keys = Object.keys(store.domains), badge = $('od-netdiff-count');
    if (badge) badge.textContent = String(keys.length);
    if (!box) return;
    if (!keys.length) { box.innerHTML = '<div class="od-small-muted">No RDAP/DNS snapshots yet. Check a domain to store its first baseline.</div>'; return; }
    keys.sort(function (a, b) { return String(store.domains[b].updatedAt || '') < String(store.domains[a].updatedAt || '') ? -1 : 1; });
    box.innerHTML = keys.map(function (d) {
      var rec = store.domains[d], n = (rec.snapshots || []).length, last = (rec.snapshots || [])[0] || {};
      return '<div class="od-nd-row" data-nd-domain="' + esc(d) + '"><div><strong>' + esc(d) + '</strong><small>' + esc(fmt(rec.updatedAt)) + ' · ' + n + ' snapshot' + (n === 1 ? '' : 's') + ' · ' + (last.rdap ? 'RDAP' : 'no RDAP') + ' / ' + (last.dns ? 'DNS' : 'no DNS') + '</small></div><div class="od-nd-row-actions"><button type="button" class="btn btn-secondary btn-sm" data-nd-show="' + esc(d) + '">Show</button><button type="button" class="btn btn-secondary btn-sm" data-nd-del="' + esc(d) + '">Delete</button></div></div>';
    }).join('');
  }

  function showDomain(domain) {
    domain = normDomain(domain);
    var store = loadStore(); if (!store.domains[domain]) { setStatus('od-netdiff-status', 'No stored snapshots for ' + domain + '.', true); return null; }
    var inp = $('od-netdiff-domain'); if (inp) inp.value = domain;
    var rec = store.domains[domain];
    renderDomain(domain, null);
    var last = (rec.snapshots || [])[0] || {};
    setStatus('od-netdiff-status', 'Showing latest snapshot for ' + domain + ' (' + fmt(rec.updatedAt) + ', ' + (rec.snapshots || []).length + ' stored).');
    return rec;
  }
  function deleteDomain(domain) {
    domain = normDomain(domain);
    var store = loadStore(); if (!store.domains[domain]) return false;
    delete store.domains[domain]; saveStore(store); renderList();
    var out = $('od-netdiff-out'); if (out) out.innerHTML = '';
    setStatus('od-netdiff-status', 'Deleted stored snapshots for ' + domain + '.');
    return true;
  }

  /* ===== Save active scanner result to case/evidence ===== */
  function readCaseStore() { var d = read('hugin_case_management_v1', { cases: [] }); return Array.isArray(d.cases) ? d.cases : []; }
  function activeStoreCaseId() {
    try { var l = read('hugin_invest_link_v1', {}); if (l && l.caseId) return String(l.caseId); var a = localStorage.getItem('od-case-active'); if (a) return String(a); } catch (e) {}
    return '';
  }
  function sleepMs(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }
  async function waitForCustody(caseId, minLen, maxMs) {
    var end = Date.now() + maxMs, latest = null;
    while (Date.now() < end) {
      latest = readCaseStore().filter(function (c) { return c && c.id === caseId; })[0] || null;
      if (latest && Array.isArray(latest.custody) && latest.custody.length >= minLen) return latest;
      await sleepMs(25);
    }
    return latest;
  }
  async function saveScanToCase() {
    var last = window._odScanLast;
    if (!last || !last.lines || !last.lines.length) { setStatus('od-scancase-status', 'Run a port scan or banner grab first, then save the result to the active case.', true); return null; }
    var isBanner = last.kind === 'banner';
    var origin = isBanner ? 'Banner grab' : 'Port scan';
    var host = String(last.host || 'unknown');
    var term = isBanner ? (host + ':' + (last.port || '?')) : (host + (last.address ? ' (' + last.address + ')' : ''));
    var detail = last.lines.join('\n');
    setStatus('od-scancase-status', 'Saving ' + origin.toLowerCase() + ' result for ' + host + ' to the active case…');
    var targetId = activeStoreCaseId();
    var beforeCase = targetId ? (readCaseStore().filter(function (c) { return c && c.id === targetId; })[0] || null) : null;
    var beforeCustody = beforeCase && Array.isArray(beforeCase.custody) ? beforeCase.custody.length : 0;
    var beforeFindings = beforeCase && Array.isArray(beforeCase.findings) ? beforeCase.findings.length : 0;
    var ok = false; try { ok = window.huginCaseCapture ? window.huginCaseCapture(origin, term, detail, '', true) : false; } catch (e) { ok = false; }
    if (!ok) { setStatus('od-scancase-status', 'Could not save the scan result to a case.', true); return null; }
    var postId = targetId || activeStoreCaseId();
    var postCase = postId ? (readCaseStore().filter(function (c) { return c && c.id === postId; })[0] || null) : null;
    if (postCase) targetId = postCase.id;
    var afterFindings = postCase && Array.isArray(postCase.findings) ? postCase.findings.length : 0;
    var needCustody = (!beforeCase || afterFindings > beforeFindings) ? beforeCustody + 1 : beforeCustody;
    if (targetId) { try { await waitForCustody(targetId, needCustody, 1800); } catch (e) {} }
    var snapOk = false;
    try { if (typeof window.huginCaseSnapshot === 'function') { await window.huginCaseSnapshot(); snapOk = true; } } catch (e) {}
    var summary = { ok: true, kind: last.kind, origin: origin, host: host, term: term, at: last.at || nowIso(), snapshot: snapOk, open: Array.isArray(last.open) ? last.open.slice() : [], port: last.port || null, detail: detail };
    window._odScanCaseLast = summary;
    setStatus('od-scancase-status', 'Saved ' + (isBanner ? 'banner' : 'port scan') + ' for ' + term + ' to the active case: finding + evidence' + (snapOk ? ' + snapshot' : '') + ' + custody chain.');
    toast('Scan result saved to case', 'success');
    try { if (window.odOverviewRefresh) window.odOverviewRefresh(); } catch (e) {}
    return summary;
  }

  window.odNetDiffRun = run;
  window.odNetDiffCaptureRdap = captureRdap;
  window.odNetDiffState = function () { return loadStore(); };
  window.odNetDiffDomain = function (d) { return loadStore().domains[normDomain(d)] || null; };
  window.odNetDiffShow = showDomain;
  window.odNetDiffDelete = deleteDomain;
  window.odNetDiffLast = function () { return window._odNetDiffLast || null; };
  window.odScanSaveToCase = saveScanToCase;
  window.odScanLastResult = function () { return window._odScanLast || null; };

  function wire() {
    var runBtn = $('od-netdiff-run'); if (runBtn) runBtn.addEventListener('click', function () { run(); });
    var inp = $('od-netdiff-domain'); if (inp) inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); run(); } });
    var list = $('od-netdiff-list'); if (list) list.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('button') : null; if (!b) return;
      var show = b.getAttribute('data-nd-show'); if (show) { showDomain(show); return; }
      var del = b.getAttribute('data-nd-del'); if (del) deleteDomain(del);
    });
    var save = $('od-scancase-save'); if (save) save.addEventListener('click', function () { saveScanToCase(); });
    renderList();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
