/* v9.728: Entity 360 - aggregate every local trace of one email/domain/IP/username across cases, findings, evidence, graph, watchlist, snapshots and histories. */
(function () {
  'use strict';
  var matchesCache = null;
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nowIso() { return new Date().toISOString(); }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function toast(m, k) { try { if (window.odToast) window.odToast(String(m), k || 'success'); } catch (e) {} }
  function setStatus(msg, bad) { var el = $('od-e360-status'); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function oneLine(v, max) { var s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); return s.length > (max || 300) ? s.slice(0, (max || 300) - 1) + '…' : s; }
  function safe(v, max) {
    if (v == null) return '';
    if (typeof v === 'string') return v;
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    try { return JSON.stringify(v); } catch (e) { return ''; }
  }
  function fmtTime(v) {
    if (v == null || v === '') return '';
    var d = typeof v === 'number' ? new Date(v < 1e12 ? v * 1000 : v) : new Date(v);
    if (!isFinite(d.getTime())) return String(v);
    return d.toISOString().slice(0, 19).replace('T', ' ');
  }
  function timeMs(v) {
    if (v == null || v === '') return 0;
    if (typeof v === 'number') return v < 1e12 ? v * 1000 : v;
    var n = Date.parse(String(v));
    return isFinite(n) ? n : 0;
  }
  function digitsOnly(v){ return String(v==null?'':v).replace(/[^0-9]/g,''); }
  function validIbanFormat(v){
    var s=String(v||'').replace(/[\s-]/g,'').toUpperCase();
    return /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s);
  }
  function validWallet(v){
    var s=String(v||'').trim();
    return /^0x[a-fA-F0-9]{40}$/.test(s) || /^(?:bc1[a-zA-HJ-NP-Z0-9]{11,71}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/.test(s);
  }
  function classify(input, forcedType) {
    var raw = String(input == null ? '' : input).trim();
    if (!raw) return { error: 'Enter a selector value (email, domain, IP, username, phone, wallet, IBAN, passport, address, vehicle, device, agency or travel).' };
    raw = raw.replace(/^mailto:/i, '').trim();
    var type = String(forcedType || 'auto').toLowerCase();
    if (type === 'auto') {
      var compact = raw.replace(/[\s-]/g, '');
      if (/^https?:\/\//i.test(raw)) {
        try { raw = new URL(raw).hostname; type = 'domain'; } catch (e) { return { error: 'Could not parse the URL hostname.' }; }
      } else if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(raw)) type = 'email';
      else if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(raw)) type = 'ip';
      else if (validWallet(raw)) type = 'wallet';
      else if (validIbanFormat(raw)) type = 'iban';
      else if (/^\+?[\d\s().-]{7,22}$/.test(raw) && digitsOnly(raw).length >= 7 && digitsOnly(raw).length <= 15) type = 'phone';
      else if (/^[A-Z]{1,2}\d{6,9}$/i.test(raw) || (/^[A-Z0-9<]{7,20}$/.test(raw) && /[A-Z]/.test(raw) && /\d/.test(raw) && raw === raw.toUpperCase())) type = 'passport';
      else if (/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(raw)) type = 'domain';
      else if (/^@?[a-z0-9][a-z0-9._-]{1,64}$/i.test(raw)) type = 'username';
      else return { error: 'Could not auto-detect a selector type. Choose a type or enter an email, domain, IP, username, phone, wallet, IBAN, passport, address, vehicle, device, agency or travel.' };
    }
    var norm = raw;
    if (type === 'email') {
      norm = raw.toLowerCase();
      if (!/^[^@\s]+@[^@\s]+$/.test(norm)) return { error: 'Enter a valid email address.' };
    } else if (type === 'ip') {
      norm = raw.replace(/^\[|\]$/g, '').toLowerCase();
      var parts = norm.split('.'), okIp = parts.length === 4 && parts.every(function (p) { return /^\d{1,3}$/.test(p) && Number(p) >= 0 && Number(p) <= 255; });
      if (!okIp) return { error: 'Enter a valid IPv4 address.' };
    } else if (type === 'domain') {
      norm = raw.toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/^www\./, '').split(/[\/?#:]/)[0].replace(/^\.+|\.+$/g, '');
      if (!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9-]{2,63}$/i.test(norm)) return { error: 'Enter a valid domain name.' };
    } else if (type === 'username') {
      norm = raw.toLowerCase().replace(/^@+/, '');
      if (!/^[a-z0-9][a-z0-9._-]{1,64}$/i.test(norm)) return { error: 'Enter a username (2-65 characters: letters, numbers, dot, underscore or hyphen).' };
    } else if (type === 'phone') {
      var dg = digitsOnly(raw);
      if (dg.length < 7 || dg.length > 15) return { error: 'Enter a phone number with 7-15 digits (international prefix optional).' };
      norm = (/^\s*\+/.test(raw) ? '+' : '') + dg;
    } else if (type === 'wallet') {
      norm = raw.trim();
      if (!validWallet(norm)) return { error: 'Enter a valid Bitcoin (bc1… / 1… / 3…) or Ethereum (0x + 40 hex) wallet address.' };
    } else if (type === 'iban') {
      norm = raw.replace(/[\s-]/g, '').toUpperCase();
      if (!validIbanFormat(norm)) return { error: 'Enter a valid IBAN (2-letter country code + 2 check digits + 11-30 alphanumerics).' };
    } else if (type === 'passport') {
      norm = raw.replace(/\s+/g, '').toUpperCase();
      if (!/^[A-Z0-9<]{5,24}$/.test(norm)) return { error: 'Enter a passport / document number or MRZ fragment (5-24 letters, digits or <).' };
    } else if (type === 'address' || type === 'vehicle' || type === 'device' || type === 'agency' || type === 'travel') {
      norm = raw.replace(/\s+/g, ' ').trim();
      if (norm.length < 2) return { error: 'Enter at least 2 characters for ' + type + '.' };
    } else return { error: 'Unknown selector type.' };
    return { query: norm, type: type, raw: raw };
  }
  function buildMatcher(q, type) {
    var e = String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    try {
      if (type === 'email') return new RegExp('(^|[^a-z0-9._%+\\-])' + e + '(?![a-z0-9\\-])', 'i');
      if (type === 'ip') return new RegExp('(^|[^0-9.])' + e + '(?![0-9.])', 'i');
      if (type === 'domain') return new RegExp('(^|[^a-z0-9\\-])' + e + '(?![a-z0-9\\-])', 'i');
      if (type === 'phone') {
        var dg = digitsOnly(q);
        var p = dg.split('').join('[^0-9]{0,4}');
        return new RegExp('(^|[^0-9])' + p + '(?![0-9])', 'i');
      }
      if (type === 'iban') {
        var p2 = String(q).split('').join('[\\s-]{0,2}');
        return new RegExp('(^|[^A-Z0-9])' + p2 + '(?![A-Z0-9])', 'i');
      }
      if (type === 'wallet') return new RegExp('(^|[^a-zA-Z0-9])' + e + '(?![a-zA-Z0-9])', /^0x/i.test(q) ? 'i' : '');
      if (type === 'passport') return new RegExp('(^|[^A-Z0-9<])' + e + '(?![A-Z0-9<])', 'i');
      return new RegExp(e, 'i');
    } catch (err) { return new RegExp(e, 'i'); }
  }
  function hit(str, m) { return !!str && m.test(String(str)); }
  function pushEvent(out, ev) {
    if (!ev) return;
    out.push({
      at: ev.at || '', time: timeMs(ev.at), kind: ev.kind || 'Event', title: String(ev.title || '').slice(0, 220),
      detail: oneLine(ev.detail || '', 650), source: String(ev.source || '').slice(0, 180),
      url: /^https?:\/\//i.test(String(ev.url || '')) ? String(ev.url).slice(0, 900) : '',
      caseId: ev.caseId || '', caseTitle: ev.caseTitle || '', refId: ev.refId || ''
    });
  }
  function gather(query, type, raw) {
    var m = buildMatcher(query, type);
    var events = [], relatedCases = {}, relatedFindings = {};
    var counts = { cases: 0, findings: 0, evidence: 0, graph: 0, graphEdges: 0, watchlist: 0, snapshots: 0, dork: 0, network: 0, requests: 0, rdap: 0, total: 0 };

    /* Cases + nested records */
    var cdoc = read('hugin_case_management_v1', { cases: [] });
    var cases = Array.isArray(cdoc.cases) ? cdoc.cases : [];
    cases.forEach(function (c) {
      if (!c || !c.id) return;
      var ctitle = String(c.title || c.id), foundHere = false;
      function markCase() { foundHere = true; relatedCases[c.id] = { id: c.id, title: ctitle, status: c.status || '', priority: c.priority || '' }; }
      var structuredText = '';
      try { structuredText = c.structured ? Object.keys(c.structured.fields || {}).map(function (k) { return k + ': ' + safe(c.structured.fields[k], 500); }).join('\n') : ''; } catch (e) {}
      var caseText = [c.title, c.summary, c.owner, c.status, c.priority, (Array.isArray(c.tags) ? c.tags.join(' ') : ''), structuredText].join('\n');
      if (hit(caseText, m)) {
        markCase();
        pushEvent(events, { kind: 'Case', title: 'Case: ' + ctitle, detail: [c.summary, c.status ? 'Status: ' + c.status : '', c.owner ? 'Owner: ' + c.owner : '', Array.isArray(c.tags) && c.tags.length ? 'Tags: ' + c.tags.join(', ') : ''].filter(Boolean).join(' · '), at: c.createdAt || c.updatedAt || '', source: 'Case management', caseId: c.id, caseTitle: ctitle, refId: c.id });
      }
      if (structuredText && hit(structuredText, m)) {
        markCase();
        var sf = Object.keys(c.structured.fields || {}).filter(function (k) { return hit(safe(c.structured.fields[k], 1000), m); }).map(function (k) { return k + ': ' + oneLine(safe(c.structured.fields[k], 240), 240); }).join(' · ');
        pushEvent(events, { kind: 'Structured', title: 'Structured fields: ' + ctitle, detail: sf, at: c.updatedAt || c.createdAt || '', source: 'Case management', caseId: c.id, caseTitle: ctitle });
      }
      (Array.isArray(c.notes) ? c.notes : []).forEach(function (n) {
        if (!n || !hit([n.text, n.title, n.note].join('\n'), m)) return;
        markCase();
        pushEvent(events, { kind: 'Note', title: 'Note in ' + ctitle, detail: oneLine(n.text || n.note || n.title || '', 500), at: n.createdAt || n.addedAt || c.updatedAt || '', source: 'Case management', caseId: c.id, caseTitle: ctitle, refId: n.id || '' });
      });
      (Array.isArray(c.links) ? c.links : []).forEach(function (l) {
        if (!l || !hit([l.title, l.url, l.note, l.description].join('\n'), m)) return;
        markCase();
        pushEvent(events, { kind: 'Source', title: oneLine(l.title || l.url || 'Source link', 180), detail: l.url || l.note || '', url: l.url || '', at: l.createdAt || l.addedAt || '', source: 'Case management · ' + ctitle, caseId: c.id, caseTitle: ctitle });
      });
      (Array.isArray(c.comments) ? c.comments : []).forEach(function (cm) {
        if (!cm || !hit([cm.text, cm.authorName, cm.targetTitle].join('\n'), m)) return;
        markCase();
        pushEvent(events, { kind: 'Comment', title: 'Comment by ' + (cm.authorName || 'analyst') + ' in ' + ctitle, detail: oneLine(cm.text || '', 500), at: cm.at || cm.createdAt || cm.updatedAt || '', source: 'Case management', caseId: c.id, caseTitle: ctitle });
      });
      (Array.isArray(c.tasks) ? c.tasks : []).forEach(function (t) {
        if (!t || !hit([t.title, t.assignee, t.note, t.status].join('\n'), m)) return;
        markCase();
        pushEvent(events, { kind: 'Task', title: 'Task: ' + (t.title || '(untitled)'), detail: [t.assignee ? 'Assignee: ' + t.assignee : '', t.status ? 'Status: ' + t.status : '', t.due ? 'Due: ' + t.due : ''].filter(Boolean).join(' · '), at: t.due || t.createdAt || '', source: 'Case management · ' + ctitle, caseId: c.id, caseTitle: ctitle });
      });
      (Array.isArray(c.custody) ? c.custody : []).forEach(function (cu) {
        if (!cu || !hit([cu.action, cu.detail, cu.actor].join('\n'), m)) return;
        markCase();
        pushEvent(events, { kind: 'Custody', title: 'Custody: ' + (cu.action || 'entry') + ' · ' + ctitle, detail: oneLine(cu.detail || '', 500), at: cu.ts || cu.at || '', source: 'Chain of custody', caseId: c.id, caseTitle: ctitle });
      });
      (Array.isArray(c.findings) ? c.findings : []).forEach(function (f) {
        if (!f) return;
        var evParts = (Array.isArray(f.evidence) ? f.evidence : []).map(function (ev) {
          if (!ev) return '';
          var val = String(ev.value || ev.text || '');
          if (/^data:/i.test(val) || val.length > 4000) val = '';
          return [ev.title, ev.kind, ev.sha256, val].join(' ');
        }).join('\n');
        var relParts = (Array.isArray(f.relations) ? f.relations : []).map(function (r) { return typeof r === 'string' ? r : [r && r.target, r && r.type, r && r.label, r && r.value].join(' '); }).join(' ');
        var ftext = [f.title, f.description, f.value, f.url, f.source, f.type, f.confidence, f.status, Array.isArray(f.tags) ? f.tags.join(' ') : f.tags, evParts, relParts, f.latitude, f.longitude, f.coords].join('\n');
        if (!hit(ftext, m)) return;
        markCase();
        relatedFindings[c.id + '|' + (f.id || f.title || '')] = 1;
        counts.findings++;
        pushEvent(events, { kind: 'Finding', title: f.title || f.value || 'Finding', detail: [f.description, f.value, f.source ? 'Source: ' + f.source : '', f.status ? 'Status: ' + f.status : '', f.confidence ? 'Confidence: ' + f.confidence : ''].filter(Boolean).join(' · '), url: f.url || '', at: f.createdAt || f.addedAt || f.updatedAt || '', source: 'Case: ' + ctitle + (f.source ? ' · ' + f.source : ''), caseId: c.id, caseTitle: ctitle, refId: f.id || '' });
      });
    });
    counts.cases = Object.keys(relatedCases).length;

    /* Evidence library */
    var evDoc = read('hugin_evidence_library_v1', { items: [] });
    var evItems = Array.isArray(evDoc.items) ? evDoc.items : (evDoc && Array.isArray(evDoc) ? evDoc : []);
    evItems.forEach(function (it) {
      if (!it) return;
      var txt = [it.title, it.tool, it.engine, it.url, it.kind, it.sha256, Array.isArray(it.tags) ? it.tags.join(' ') : it.tags, it.text, it.detail].join('\n');
      if (!hit(txt, m)) return;
      counts.evidence++;
      if (it.caseId && !relatedCases[it.caseId]) {
        var c0 = cases.filter(function (x) { return x && x.id === it.caseId; })[0];
        relatedCases[it.caseId] = { id: it.caseId, title: c0 ? String(c0.title || c0.id) : it.caseId, status: c0 ? c0.status || '' : '', priority: c0 ? c0.priority || '' : '' };
      }
      pushEvent(events, { kind: 'Evidence', title: it.title || it.tool || 'Evidence item', detail: [it.tool ? 'Tool: ' + it.tool : '', it.kind ? 'Kind: ' + it.kind : '', oneLine(it.text || it.detail || '', 300)].filter(Boolean).join(' · '), url: it.url || '', at: it.capturedAt || it.createdAt || '', source: 'Evidence library' + (it.sha256 ? ' · ' + String(it.sha256).slice(0, 12) : ''), caseId: it.caseId || '', caseTitle: it.caseId && relatedCases[it.caseId] ? relatedCases[it.caseId].title : '' });
    });
    counts.cases = Object.keys(relatedCases).length;

    /* Entity graph */
    var g = read('hugin_entity_graph_v1', { nodes: [], edges: [] });
    var nodes = Array.isArray(g.nodes) ? g.nodes : [], edges = Array.isArray(g.edges) ? g.edges : [];
    var nodeName = {}, matchedNodeIds = {};
    nodes.forEach(function (n) {
      if (!n) return;
      nodeName[n.id] = n.name || n.id;
      var txt = [n.name, n.type, n.notes, n.description, n.label, n.value, n.email, n.domain, n.url].join('\n');
      if (!hit(txt, m)) return;
      counts.graph++; matchedNodeIds[n.id] = 1;
      pushEvent(events, { kind: 'Graph node', title: (n.name || n.id || 'Node') + (n.type ? ' (' + n.type + ')' : ''), detail: oneLine(n.notes || n.description || '', 400), url: n.url || '', at: n.createdAt || n.updatedAt || '', source: 'Entity graph', refId: n.id || '' });
    });
    edges.forEach(function (ed) {
      if (!ed) return;
      var fn = nodeName[ed.from] || ed.from || '', tn = nodeName[ed.to] || ed.to || '';
      var t = [fn, tn, ed.label, ed.type, ed.notes, ed.source, ed.evidenceHash].join('\n');
      if (!hit(t, m)) return;
      counts.graphEdges++;
      pushEvent(events, { kind: 'Graph edge', title: fn + ' —' + (ed.label || ed.type || 'related') + '→ ' + tn, detail: [ed.notes, ed.source ? 'Source: ' + ed.source : ''].filter(Boolean).join(' · '), at: ed.createdAt || ed.observedAt || ed.updatedAt || '', source: 'Entity graph' });
    });

    /* Watchlist */
    var wl = read('od_watchlist_v1', []);
    (Array.isArray(wl) ? wl : []).forEach(function (w) {
      if (!w) return;
      var entText = Array.isArray(w.entries) ? w.entries.map(function (e) { return [e && e.title, e && e.link, e && e.summary, e && e.updated].join(' '); }).join('\n') : '';
      var txt = [w.query, w.url, w.engine, w.kind, w.feedKind, w.feedTitle, w.lastContent, entText].join('\n');
      if (!hit(txt, m)) return;
      counts.watchlist++;
      var matchingEntries = (Array.isArray(w.entries) ? w.entries : []).filter(function (e) { return e && hit([e.title, e.link, e.summary].join('\n'), m); }).slice(0, 5).map(function (e) { return e.title || e.link; });
      pushEvent(events, { kind: 'Watchlist', title: 'Watch: ' + (w.query || w.url || 'monitor'), detail: [w.kind === 'feed' ? 'Feed: ' + (w.feedKind || 'feed') + (w.feedTitle ? ' · ' + w.feedTitle : '') : 'Kind: ' + (w.kind || 'page'), w.state ? 'State: ' + w.state : '', w.caseId ? 'Capture case: ' + w.caseId : '', matchingEntries.length ? 'Entries: ' + matchingEntries.join(' | ') : ''].filter(Boolean).join(' · '), url: /^https?:\/\//i.test(String(w.query || w.url || '')) ? (w.query || w.url) : '', at: w.lastChangedAt || w.lastRun || w.lastChecked || '', source: 'Watchlist', caseId: w.caseId || '' });
      if (w.caseId && !relatedCases[w.caseId]) {
        var cw = cases.filter(function (x) { return x && x.id === w.caseId; })[0];
        relatedCases[w.caseId] = { id: w.caseId, title: cw ? String(cw.title || cw.id) : w.caseId, status: cw ? cw.status || '' : '', priority: cw ? cw.priority || '' : '' };
      }
    });
    counts.cases = Object.keys(relatedCases).length;

    /* Saved snapshot */
    var snap = read('od_snapshot_last', null);
    if (snap && typeof snap === 'object') {
      var hits = [];
      function scanSnap(v, path) {
        if (v == null || hits.length >= 12) return;
        if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
          var s = String(v);
          if (/api-key|apikey|password|token|secret/i.test(path)) return;
          if (s && s.length < 4000 && hit(s, m)) hits.push(path + ': ' + oneLine(s, 160));
          return;
        }
        if (Array.isArray(v)) { v.forEach(function (x, i) { scanSnap(x, path + '[' + i + ']'); }); return; }
        if (typeof v === 'object') { Object.keys(v).forEach(function (k) { if (k === 'at') return; scanSnap(v[k], path ? path + '.' + k : k); }); }
      }
      scanSnap(snap, '');
      if (hits.length) {
        counts.snapshots = 1;
        pushEvent(events, { kind: 'Snapshot', title: 'Saved form snapshot', detail: hits.join(' · '), at: snap.at || snap.createdAt || '', source: 'Snapshot' });
      }
    }

    /* Dork history / network history */
    var dh = read('dork_engine_history', []);
    (Array.isArray(dh) ? dh : []).forEach(function (h) {
      if (!h) return;
      var s = typeof h === 'string' ? h : (h.dork || h.query || h.url || h.q || '');
      if (!hit(s, m)) return;
      counts.dork++;
      pushEvent(events, { kind: 'Dork', title: 'Dork: ' + oneLine(s, 180), detail: typeof h === 'object' && h.engine ? 'Engine: ' + h.engine : '', at: typeof h === 'object' ? (h.at || h.ts || h.time || '') : '', source: 'Dork history', url: /^https?:\/\//i.test(String(typeof h === 'object' ? (h.url || '') : s)) ? (h.url || s) : '' });
    });
    var nh = read('od-net-history', []);
    (Array.isArray(nh) ? nh : []).forEach(function (n) {
      if (!n) return;
      var s = typeof n === 'string' ? n : safe(n, 1000);
      if (!hit(s, m)) return;
      counts.network++;
      pushEvent(events, { kind: 'Network', title: 'Network lookup: ' + oneLine(s, 180), detail: '', at: typeof n === 'object' ? (n.at || n.ts || '') : '', source: 'Network history' });
    });

    /* RDAP history */
    var rd = read('hugin_rdap_hist_v1', {});
    if (rd && typeof rd === 'object' && !Array.isArray(rd)) {
      Object.keys(rd).forEach(function (k) {
        var v = rd[k];
        var txt = k + '\n' + safe(v, 4000);
        if (!hit(txt, m)) return;
        counts.rdap++;
        pushEvent(events, { kind: 'RDAP', title: 'RDAP history: ' + k, detail: oneLine([v && v.registrar, v && v.status, v && v.expires].filter(Boolean).join(' · ') || safe(v, 240), 400), url: /^https?:\/\//i.test(k) ? k : '', at: v && (v.checkedAt || v.updatedAt || v.at) || '', source: 'RDAP history' });
      });
    }

    /* Request log */
    var rl = read('hugin_request_log_v1', []);
    (Array.isArray(rl) ? rl : []).forEach(function (r) {
      if (!r) return;
      var txt = [r.maskedUrl, r.url, r.error, r.label, r.method, r.status].join('\n');
      if (!hit(txt, m)) return;
      counts.requests++;
      pushEvent(events, { kind: 'Request', title: (r.method || 'GET') + ' ' + oneLine(r.maskedUrl || r.url || '', 180), detail: [r.status ? 'HTTP ' + r.status : '', r.error || ''].filter(Boolean).join(' · '), at: r.at || r.createdAt || '', source: 'Request log' });
    });

    /* Deduplicate events and sort ascending by time, undated last */
    var seen = {}, uniq = [];
    events.forEach(function (ev) {
      var key = [ev.kind, ev.title, ev.detail, ev.at, ev.caseId].join('|');
      if (seen[key]) return; seen[key] = 1; uniq.push(ev);
    });
    uniq.sort(function (a, b) {
      var ta = a.time || 0, tb = b.time || 0;
      if (ta && tb && ta !== tb) return ta - tb;
      if (ta && !tb) return -1;
      if (!ta && tb) return 1;
      return 0;
    });
    counts.total = uniq.length;
    var sources = 0;
    ['cases', 'findings', 'evidence', 'graph', 'graphEdges', 'watchlist', 'snapshots', 'dork', 'network', 'rdap', 'requests'].forEach(function (k) { if (counts[k]) sources++; });
    var latest = uniq.length ? uniq[uniq.length - 1] : null;
    return { query: query, type: type, raw: raw || query, generatedAt: nowIso(), counts: counts, sources: sources, events: uniq, relatedCases: Object.keys(relatedCases).map(function (k) { return relatedCases[k]; }), latest: latest };
  }

  function renderSummary(last) {
    var box = $('od-e360-summary'); if (!box) return;
    var c = last.counts;
    var tiles = [
      ['Cases', c.cases], ['Findings', c.findings], ['Evidence', c.evidence], ['Graph nodes', c.graph],
      ['Graph edges', c.graphEdges], ['Watchlist', c.watchlist], ['Snapshots', c.snapshots], ['Dork / network', c.dork + c.network],
      ['Request log', c.requests], ['RDAP', c.rdap]
    ];
    box.innerHTML = tiles.map(function (t) { return '<div class="od-e360-stat" data-e360-stat="' + t[0].toLowerCase().replace(/[^a-z]+/g, '-') + '"><span>' + esc(t[0]) + '</span><strong>' + Number(t[1] || 0) + '</strong></div>'; }).join('') +
      (last.latest ? '<div class="od-e360-latest" style="grid-column:1/-1;">Latest local trace: ' + esc(last.latest.kind) + ' · ' + esc(last.latest.title) + (last.latest.at ? ' · ' + esc(fmtTime(last.latest.at)) : '') + '</div>' : '') +
      (last.relatedCases.length ? '<div class="od-e360-latest" style="grid-column:1/-1;">Related cases: ' + last.relatedCases.map(function (rc) { return '<button type="button" class="btn btn-secondary btn-sm" data-e360-case="' + esc(rc.id) + '">' + esc(rc.title) + '</button>'; }).join(' ') + '</div>' : '');
  }
  function renderTimeline(last) {
    var box = $('od-e360-timeline'); if (!box) return;
    if (!last.events.length) { box.innerHTML = '<div class="od-e360-empty">No local matches for <strong>' + esc(last.query) + '</strong> (' + esc(last.type) + ') in cases, evidence, graph, watchlist, snapshots or histories.</div>'; return; }
    box.innerHTML = last.events.map(function (ev) {
      var caseLink = ev.caseId ? '<button type="button" class="btn btn-secondary btn-sm" data-e360-case="' + esc(ev.caseId) + '">Open case</button>' : '';
      var urlLink = ev.url ? '<a href="' + esc(ev.url) + '" target="_blank" rel="noopener noreferrer">' + esc(oneLine(ev.url, 80)) + '</a>' : '';
      return '<div class="od-e360-ev" data-e360-kind="' + esc(ev.kind) + '"><time>' + esc(ev.at ? fmtTime(ev.at) : 'undated') + '</time><span class="od-e360-tag">' + esc(ev.kind) + '</span><div><b>' + esc(ev.title) + '</b>' + (ev.detail ? '<p>' + esc(ev.detail) + '</p>' : '') + '<p>' + esc(ev.source || '') + (urlLink ? ' · ' + urlLink : '') + (caseLink ? ' ' + caseLink : '') + '</p></div></div>';
    }).join('');
  }
  function render(last) {
    var badge = $('od-e360-count'); if (badge) badge.textContent = String(last.counts.total || 0);
    renderSummary(last); renderTimeline(last);
    setStatus(last.counts.total ? ('Entity 360: ' + last.counts.total + ' local match' + (last.counts.total === 1 ? '' : 'es') + ' for "' + last.query + '" (' + last.type + ') across ' + last.sources + ' source' + (last.sources === 1 ? '' : 's') + '.') : ('No local matches for "' + last.query + '" (' + last.type + ').'), !last.counts.total);
  }
  function run(queryArg, typeArg) {
    var qInput = $('od-e360-query'), tInput = $('od-e360-type');
    var raw = queryArg != null ? queryArg : (qInput ? qInput.value : '');
    var ft = typeArg != null ? typeArg : (tInput ? tInput.value : 'auto');
    var cl = classify(raw, ft);
    if (cl.error) { setStatus(cl.error, true); return null; }
    var last = gather(cl.query, cl.type, cl.raw);
    window._odEntity360Last = last;
    render(last);
    try { window.odEntity360LastMatches = last; } catch (e) {}
    return last;
  }
  function summaryMarkdown(last) {
    if (!last) return '';
    var lines = [];
    lines.push('# Entity 360: ' + last.query);
    lines.push('');
    lines.push('Type: ' + last.type);
    lines.push('Generated: ' + last.generatedAt);
    lines.push('Matches: ' + last.counts.total + ' across ' + last.sources + ' source(s)');
    lines.push('');
    lines.push('## Counts');
    lines.push('- Cases: ' + last.counts.cases);
    lines.push('- Findings: ' + last.counts.findings);
    lines.push('- Evidence: ' + last.counts.evidence);
    lines.push('- Graph nodes: ' + last.counts.graph + ' / edges: ' + last.counts.graphEdges);
    lines.push('- Watchlist: ' + last.counts.watchlist);
    lines.push('- Snapshots: ' + last.counts.snapshots);
    lines.push('- Dork history: ' + last.counts.dork + ' / network history: ' + last.counts.network);
    lines.push('- Request log: ' + last.counts.requests + ' / RDAP history: ' + last.counts.rdap);
    if (last.relatedCases.length) {
      lines.push('');
      lines.push('## Related cases');
      last.relatedCases.forEach(function (rc) { lines.push('- ' + rc.title + ' (' + rc.id + ')' + (rc.status ? ' · ' + rc.status : '')); });
    }
    lines.push('');
    lines.push('## Timeline');
    if (!last.events.length) lines.push('- No local matches.');
    last.events.forEach(function (ev) {
      lines.push('- [' + (ev.at ? fmtTime(ev.at) : 'undated') + '] ' + ev.kind + ': ' + ev.title + (ev.detail ? ' — ' + ev.detail : '') + (ev.url ? ' (' + ev.url + ')' : '') + (ev.caseTitle ? ' [' + ev.caseTitle + ']' : ''));
    });
    return lines.join('\n');
  }
  function csvCell(v) { v = String(v == null ? '' : v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function summaryCsv(last) {
    if (!last) return '';
    var rows = [['time', 'kind', 'title', 'detail', 'source', 'url', 'caseId', 'caseTitle']];
    last.events.forEach(function (ev) { rows.push([ev.at ? fmtTime(ev.at) : '', ev.kind, ev.title, ev.detail, ev.source, ev.url, ev.caseId, ev.caseTitle]); });
    return rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n';
  }
  function download(name, text, mime) {
    try {
      var blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' }), url = URL.createObjectURL(blob);
      var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 1200);
      return true;
    } catch (e) { return false; }
  }
  function safeName(s) { return String(s || 'entity').replace(/[^a-z0-9._-]+/gi, '_').slice(0, 60) || 'entity'; }
  function exportAs(fmt) {
    var last = window._odEntity360Last;
    if (!last) { setStatus('Run an entity lookup first, then export.', true); return false; }
    fmt = String(fmt || 'json').toLowerCase();
    var base = 'hugin-entity360-' + safeName(last.query);
    var ok = false;
    if (fmt === 'csv') ok = download(base + '.csv', summaryCsv(last), 'text/csv;charset=utf-8');
    else if (fmt === 'md' || fmt === 'markdown') ok = download(base + '.md', summaryMarkdown(last), 'text/markdown;charset=utf-8');
    else ok = download(base + '.json', JSON.stringify(last, null, 2), 'application/json');
    if (ok) { setStatus('Exported Entity 360 as ' + (fmt === 'md' ? 'Markdown' : fmt.toUpperCase()) + '.'); toast('Entity 360 exported', 'success'); }
    else setStatus('Could not create the export.', true);
    return ok;
  }
  async function copySummary() {
    var last = window._odEntity360Last;
    if (!last) { setStatus('Run an entity lookup first, then copy.', true); return false; }
    var text = summaryMarkdown(last), ok = false;
    try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); ok = true; } } catch (e) {}
    if (!ok) {
      try {
        var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove();
      } catch (e2) { ok = false; }
    }
    setStatus(ok ? 'Copied Entity 360 summary to the clipboard.' : 'Clipboard is unavailable in this browser.', !ok);
    if (ok) toast('Summary copied', 'success');
    return ok;
  }
  async function saveToCase() {
    var last = window._odEntity360Last;
    if (!last) { setStatus('Run an entity lookup first, then save it.', true); return false; }
    var mdAll = summaryMarkdown(last);
    var compact = 'Entity 360 for ' + last.query + ' (' + last.type + '): ' + last.counts.total + ' local match' + (last.counts.total === 1 ? '' : 'es') +
      ' · cases ' + last.counts.cases + ' · findings ' + last.counts.findings + ' · evidence ' + last.counts.evidence + ' · graph ' + last.counts.graph +
      ' · watchlist ' + last.counts.watchlist + ' · snapshots ' + last.counts.snapshots + '.\n' +
      last.events.slice(0, 12).map(function (ev) { return '• ' + ev.kind + ': ' + ev.title + (ev.at ? ' (' + fmtTime(ev.at) + ')' : ''); }).join('\n');
    var ok = false, activeId = '';
    try {
      if (typeof window.huginCaseCapture === 'function') ok = !!window.huginCaseCapture('Entity 360', last.query, compact.slice(0, 900), '', true);
      try { activeId = (window.huginCaseActiveId && window.huginCaseActiveId()) || localStorage.getItem('od-case-active') || ''; } catch (e0) {}
    } catch (e) { ok = false; }
    var ev = null;
    try {
      if (typeof window.huginEvidenceSave === 'function') {
        ev = await window.huginEvidenceSave({ title: 'Entity 360: ' + last.query, tool: 'Entity 360', engine: 'Local aggregation', url: last.raw && /^https?:\/\//i.test(last.raw) ? last.raw : '', text: mdAll, kind: 'entity-360', tags: ['entity-360', last.type], caseId: activeId || null });
      }
    } catch (e2) {}
    if (ok || ev) {
      setStatus('Saved Entity 360 for "' + last.query + '" to the active case and evidence library.');
      toast('Entity 360 saved to case', 'success');
      try { if (window.odOverviewRefresh) window.odOverviewRefresh(); if (window.odCaseInboxRefresh) window.odCaseInboxRefresh(); } catch (e3) {}
      return true;
    }
    setStatus('Could not save Entity 360 to a case.', true);
    return false;
  }
  function openCase(caseId) {
    if (!caseId) return false;
    try {
      if (typeof window.huginCaseSetActive === 'function') window.huginCaseSetActive(caseId);
      localStorage.setItem('od-case-active', caseId);
      var tabLi = document.querySelector('[data-case-tab]') || document.querySelector('li[data-key="case-tab"]');
      if (typeof window.odSwitchTab === 'function') window.odSwitchTab('case-tab', tabLi);
      try { document.querySelector('li[data-case-tab]').click(); } catch (e) {}
      return true;
    } catch (e) { return false; }
  }
  function wire() {
    var btn = $('od-e360-run'); if (btn) btn.addEventListener('click', function () { run(); });
    var q = $('od-e360-query'); if (q) q.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); run(); } });
    var t = $('od-e360-type'); if (t) t.addEventListener('change', function () { if (($('od-e360-query') || {}).value) run(); });
    var ej = $('od-e360-export-json'); if (ej) ej.addEventListener('click', function () { exportAs('json'); });
    var ec = $('od-e360-export-csv'); if (ec) ec.addEventListener('click', function () { exportAs('csv'); });
    var em = $('od-e360-export-md'); if (em) em.addEventListener('click', function () { exportAs('md'); });
    var cp = $('od-e360-copy'); if (cp) cp.addEventListener('click', copySummary);
    var sv = $('od-e360-save'); if (sv) sv.addEventListener('click', saveToCase);
    var box = $('od-e360-card'); if (box) box.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-e360-case]') : null;
      if (b) openCase(b.getAttribute('data-e360-case'));
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
  window.odEntity360 = run;
  window.odEntity360Gather = function (query, type) { var cl = classify(query, type || 'auto'); if (cl.error) return { error: cl.error }; return gather(cl.query, cl.type, cl.raw); };
  window.odEntity360State = function () { return window._odEntity360Last || null; };
  window.odEntity360Export = exportAs;
  window.odEntity360Summary = function (fmt) { var last = window._odEntity360Last; if (!last) return ''; return fmt === 'csv' ? summaryCsv(last) : fmt === 'json' ? JSON.stringify(last, null, 2) : summaryMarkdown(last); };
  window.odEntity360Copy = copySummary;
  window.odEntity360Save = saveToCase;
})();
