/* v9.733: Trace engine - one artifact becomes a causal chain across validation, local corpus, pivots, case, graph and custody. */
(function () {
  'use strict';
  var M = window.odMega;
  if (!M) return;
  var TRACE_KEY = 'hugin_trace_v1', LAST_KEY = 'hugin_trace_last_v1';
  var lastTrace = null;
  var $ = M.$, esc = M.esc;

  function storeTraces() { var d = M.read(TRACE_KEY, { items: [] }); return { items: Array.isArray(d.items) ? d.items : [] }; }
  function saveTrace(t) {
    var d = storeTraces(); d.items = [t].concat(d.items.filter(function (x) { return x.id !== t.id; })).slice(0, 50);
    M.write(TRACE_KEY, d); try { M.write(LAST_KEY, t); } catch (e) {}
  }
  function hostOf(v) {
    v = String(v || '').trim();
    if (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v)) return v.split('@')[1].toLowerCase();
    try { return new URL(/^https?:\/\//i.test(v) ? v : 'https://' + v).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
  }
  function localMatches(seed) {
    var q = String(seed || '').toLowerCase(), out = [], seen = {};
    M.readCases().forEach(function (c) {
      var title = M.caseTitle(c);
      var fields = [title, c.summary, (c.notes || []).map(function (n) { return n.text; }).join(' '), (c.findings || []).map(function (f) { return [f.title, f.value, f.description, f.source].join(' '); }).join(' '), (c.links || []).map(function (l) { return [l.title, l.url].join(' '); }).join(' ')];
      if (fields.join('\n').toLowerCase().indexOf(q) < 0) return;
      var key = 'case:' + c.id; if (seen[key]) return; seen[key] = 1;
      out.push({ kind: 'case', id: c.id, title: title, detail: 'Case contains this artifact' });
    });
    M.graphState().nodes.forEach(function (n) {
      if (String(n.name || '').toLowerCase().indexOf(q) < 0 && q.indexOf(String(n.name || '').toLowerCase()) < 0) return;
      var key = 'node:' + n.id; if (seen[key]) return; seen[key] = 1;
      out.push({ kind: 'graph', id: n.id, title: n.name, detail: 'Graph node · ' + (n.type || 'other') });
    });
    M.evidenceList().forEach(function (e) {
      var txt = [e.title, e.tool, e.url, e.text].join(' ').toLowerCase();
      if (txt.indexOf(q) < 0) return;
      var key = 'evidence:' + e.id; if (seen[key]) return; seen[key] = 1;
      out.push({ kind: 'evidence', id: e.id, title: e.title || 'Evidence', detail: 'Evidence library · SHA-256 ' + String(e.sha256 || '').slice(0, 12) + '…' });
    });
    return out;
  }
  function linksFor(type, seed) {
    var host = hostOf(seed);
    if (type === 'wallet') {
      if (/^0x/i.test(seed)) return [{ label: 'Etherscan address', url: 'https://etherscan.io/address/' + encodeURIComponent(seed) }, { label: 'Blockscout', url: 'https://eth.blockscout.com/address/' + encodeURIComponent(seed) }];
      return [{ label: 'Blockchain.com explorer', url: 'https://www.blockchain.com/explorer/addresses/btc/' + encodeURIComponent(seed) }];
    }
    if (type === 'domain') return [{ label: 'RDAP / WHOIS', url: 'https://rdap.org/domain/' + encodeURIComponent(host) }, { label: 'Certificate Transparency', url: 'https://crt.sh/?q=' + encodeURIComponent(host) }, { label: 'Wayback Machine', url: 'https://web.archive.org/web/*/' + encodeURIComponent(host) }];
    if (type === 'ip') return [{ label: 'IP intelligence', url: 'https://ipwho.is/' + encodeURIComponent(seed) }, { label: 'Shodan InternetDB', url: 'https://internetdb.shodan.io/' + encodeURIComponent(seed) }];
    if (type === 'email') return [{ label: 'Gravatar check', url: 'https://gravatar.com/' + encodeURIComponent(seed.split('@')[0]) }, { label: 'Domain RDAP', url: 'https://rdap.org/domain/' + encodeURIComponent(host) }];
    if (type === 'phone') return [{ label: 'Phone region lookup', url: 'https://www.google.com/search?q=' + encodeURIComponent(seed) }];
    if (type === 'iban') return [{ label: 'IBAN validation reference', url: 'https://www.iban.com/validate' }];
    return [{ label: 'Web search', url: 'https://www.google.com/search?q=' + encodeURIComponent(seed) }];
  }
  function derivedNodes(seed, info) {
    var out = [], host = hostOf(seed);
    if (host && host.toLowerCase() !== String(seed).toLowerCase() && (info.type === 'email' || info.type === 'domain')) out.push({ name: host, type: 'domain' });
    if (info.type === 'wallet') out.push({ name: /^0x/i.test(seed) ? 'Ethereum' : 'Bitcoin', type: 'other' });
    if (info.type === 'domain') out.push({ name: 'RDAP / WHOIS', type: 'other' });
    return out;
  }
  async function run(seed, opts) {
    opts = opts || {};
    seed = String(seed == null ? (($('od-trace-seed') || {}).value || '') : seed).trim();
    if (!seed) { M.status('od-trace-status', 'Enter a wallet, domain, IP, email, phone, IBAN or name first.', true); return null; }
    if (seed.length > 300) seed = seed.slice(0, 300);
    var el = $('od-trace-seed'); if (el && !opts.silent) el.value = seed;
    var info = M.detectType(seed);
    var norm = M.normalizeIndicator(info.type, seed);
    if (norm.value) seed = norm.value;
    if (el && !opts.silent) el.value = seed;
    if (info.type === 'iban') { info.valid = M.validIban(seed); if (!info.valid) info.label = 'IBAN (checksum failed)'; }
    var fp = await M.sha256Hex(seed);
    var matches = localMatches(seed);
    var links = linksFor(info.type, seed);
    var steps = [];
    steps.push({ title: 'Classify artifact', detail: info.label + ' · type ' + info.type, state: 'done', confidence: info.type === 'other' ? 'low' : 'high' });
    steps.push({ title: 'SHA-256 fingerprint', detail: fp, state: 'done', confidence: 'high' });
    if (info.type === 'iban') steps.push({ title: 'IBAN checksum', detail: info.valid ? 'Mod-97 checksum valid.' : 'Mod-97 checksum failed – check the IBAN.', state: 'done', confidence: info.valid ? 'high' : 'low' });
    if (info.type === 'ip') {
      var priv = /^10\.|^127\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./.test(seed);
      steps.push({ title: 'Address class', detail: priv ? 'Private / loopback IPv4 address.' : 'Public IPv4 address – ready for geo/ASN lookup.', state: 'done', confidence: 'medium' });
    }
    steps.push({ title: 'Local corpus matches', detail: matches.length ? matches.length + ' local record' + (matches.length === 1 ? '' : 's') + ' reference this artifact.' : 'No existing local record references this artifact yet.', state: 'done', confidence: matches.length ? 'medium' : 'low' });
    var nextLinks = links.map(function (l) { return l.label; }).join(' · ');
    steps.push({ title: 'External pivot surface', detail: nextLinks, links: links, state: 'next', confidence: 'medium' });
    var derived = derivedNodes(seed, info);
    steps.push({ title: 'Graph pivots', detail: (derived.length ? derived.map(function (d) { return d.name; }).join(', ') : 'Artifact itself') + ' can be added as graph node' + (derived.length > 1 ? 's' : '') + ' with provenance edges.', state: 'next', confidence: 'medium' });
    steps.push({ title: 'Case linkage + custody', detail: 'Send to case stores the trace as a finding with SHA-256 evidence and a custody entry.', state: 'next', confidence: 'high' });
    var payload = { seed: seed, type: info.type, at: M.nowIso(), fp: fp, matches: matches.map(function (m) { return m.kind + ':' + m.id; }), steps: steps.map(function (s) { return s.title + '|' + s.detail; }) };
    var anchor = await M.sha256Hex(M.canon(payload));
    steps.push({ title: 'Trace anchor', detail: anchor, state: 'done', confidence: 'high' });
    var trace = { id: M.uid('trace'), seed: seed, type: info.type, label: info.label, asset: info.asset || '', createdAt: M.nowIso(), fingerprint: fp, anchor: anchor, steps: steps, matches: matches, links: links, derived: derived };
    lastTrace = trace; saveTrace(trace);
    if (!opts.silent) { render(trace); M.status('od-trace-status', 'Trace ready · ' + info.label + ' · ' + matches.length + ' local match' + (matches.length === 1 ? '' : 'es') + '.', false); }
    return trace;
  }
  function render(t) {
    var box = $('od-trace-out'); if (!box) return;
    if (!t) { box.innerHTML = '<div class="od-mega-note">No trace yet. Enter an artifact and press Trace this.</div>'; return; }
    var paper = t.seed;
    if (window.odGovernanceCanAccess && !window.odGovernanceCanAccess(M.activeCaseId())) paper = t.seed;
    var html = '<div class="od-mega-stats">' +
      '<div class="od-mega-stat"><b>' + esc(t.label) + '</b><span>Artifact type</span></div>' +
      '<div class="od-mega-stat"><b>' + esc(t.matches.length) + '</b><span>Local matches</span></div>' +
      '<div class="od-mega-stat"><b>' + esc(t.steps.length) + '</b><span>Chain steps</span></div>' +
      '<div class="od-mega-stat"><b class="od-mega-mono" style="font-size:10px">' + esc(String(t.anchor).slice(0, 12)) + '…</b><span>Anchor SHA-256</span></div>' +
      '</div>';
    html += '<div class="od-mega-list">' + t.steps.map(function (s, i) {
      var links = (s.links || []).map(function (l) { return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + esc(l.label) + '</a>'; }).join(' · ');
      return '<div class="od-mega-step ' + (s.state === 'next' ? 'next' : '') + '"><span class="num">' + (i + 1) + '</span><div><div class="st">' + esc(s.title) + ' <span class="meta" style="font-weight:400;color:var(--text-muted);font-size:10.5px">· ' + esc(s.state) + ' · ' + esc(s.confidence) + '</span></div><div class="sd">' + esc(s.detail) + '</div>' + (links ? '<div class="sd">' + links + '</div>' : '') + '</div></div>';
    }).join('') + '</div>';
    if (t.matches.length) {
      html += '<div class="od-mega-chips">' + t.matches.slice(0, 12).map(function (m) { return '<span class="od-mega-chip ok" title="' + esc(m.detail) + '">' + esc(m.kind) + ': ' + esc(m.title) + '</span>'; }).join('') + '</div>';
    }
    box.innerHTML = html;
  }
  function traceText(t) {
    if (!t) return '';
    return ['TRACE ' + t.seed + ' (' + t.label + ')', 'Created: ' + t.createdAt, 'Fingerprint: ' + t.fingerprint, 'Anchor: ' + t.anchor, ''].concat(t.steps.map(function (s, i) { return (i + 1) + '. ' + s.title + ' — ' + s.detail; })).join('\n');
  }
  async function sendCase(t) {
    t = t || lastTrace || M.read(LAST_KEY, null);
    if (!t) { M.status('od-trace-status', 'Run a trace first.', true); return null; }
    var items = [{ type: t.type === 'wallet' ? 'wallet' : t.type, value: t.seed, title: 'Trace: ' + t.seed, summary: traceText(t) }];
    t.derived.forEach(function (d) { items.push({ type: d.type, value: d.name, title: 'Trace pivot: ' + d.name, summary: 'Derived from trace of ' + t.seed }); });
    var res = await M.addIndicators(items, { source: 'Trace engine', tag: 'trace', title: 'Trace: ' + t.seed, description: traceText(t), caseSummary: 'Trace chain generated by the Trace engine.' });
    try { if (window.huginCaseNoteAdd) window.huginCaseNoteAdd('Trace engine:\n' + traceText(t)); } catch (e) {}
    try { if (window.huginEvidenceSave) await window.huginEvidenceSave({ title: 'Trace: ' + t.seed, tool: 'Trace engine', text: JSON.stringify(t, null, 2), kind: 'trace', tags: ['trace', t.type], caseId: res && res.caseId }); } catch (e) {}
    M.status('od-trace-status', 'Trace saved to case "' + ((res && res.caseTitle) || '') + '" with finding, SHA-256 evidence and custody.', false);
    M.toast('Trace saved to case', 'success');
    return res;
  }
  function sendGraph(t) {
    t = t || lastTrace || M.read(LAST_KEY, null);
    if (!t) { M.status('od-trace-status', 'Run a trace first.', true); return null; }
    var nodes = [{ name: t.seed, type: t.type === 'domain' ? 'domain' : t.type, notes: 'Trace · ' + t.label + ' · anchor ' + String(t.anchor).slice(0, 16) }];
    t.derived.forEach(function (d) { nodes.push({ name: d.name, type: d.type, notes: 'Derived from trace of ' + t.seed }); });
    var edges = t.derived.map(function (d) { return { from: t.seed, to: d.name, label: 'pivot', source: 'Trace engine', confidence: 'medium' }; });
    t.matches.filter(function (m) { return m.kind === 'graph'; }).slice(0, 8).forEach(function (m) { edges.push({ from: t.seed, to: m.title, label: 'linked to', source: 'Trace engine', confidence: 'medium' }); });
    var res = M.addGraph(nodes, edges);
    M.status('od-trace-status', 'Graph: ' + res.nodes + ' node(s), ' + res.edges + ' edge(s) added.', false);
    M.toast('Trace added to graph', 'success');
    return res;
  }
  async function showMap(t) {
    t = t || lastTrace || M.read(LAST_KEY, null);
    if (!t) { M.status('od-trace-status', 'Run a trace first.', true); return false; }
    var coords = M.parseCoords(t.seed);
    if (!coords) {
      var found = null;
      M.readCases().forEach(function (c) { if (found) return; (c.findings || []).forEach(function (f) { if (found) return; if (JSON.stringify(f).toLowerCase().indexOf(t.seed.toLowerCase()) >= 0) { var raw = (f.latitude != null && f.longitude != null) ? (f.latitude + ',' + f.longitude) : [f.coordinates, f.coords, f.description, f.value, f.title].filter(Boolean).join(' '); var p = M.parseCoords(raw); if (p) found = p; } }); });
      coords = found;
    }
    if (!coords) { M.status('od-trace-status', 'No coordinates in this trace. Add a geocoded finding or use Geo area search.', true); return false; }
    await M.addIndicators([{ type: 'other', value: t.seed, title: 'Trace geo: ' + t.seed, summary: 'Trace coordinate from Trace engine\nlat: ' + coords.lat + ' lon: ' + coords.lon }], { source: 'Trace engine', tag: 'trace-geo', title: 'Trace geo: ' + t.seed, description: 'Geocoded trace point.' });
    if (typeof window.odCaseMapShow === 'function') { try { await window.odCaseMapShow(); } catch (e) {} }
    else if (typeof window.gtOpenPoint === 'function') { try { await window.gtOpenPoint(coords.lat, coords.lon, t.seed, 8); } catch (e) {} }
    M.status('od-trace-status', 'Trace point added to case map at ' + coords.lat + ', ' + coords.lon + '.', false);
    return coords;
  }
  function example() {
    var el = $('od-trace-seed'); if (el) el.value = '0x7b2e9c41d8f3a6e0c5b1d9f4a7e2c8b6d3f0a1c9';
    run();
  }
  function init() {
    var card = M.addCard('case-tab', {
      id: 'od-trace-card', title: 'Trace engine', badge: 'TRACE THIS',
      sub: 'Turn one artifact into a causal chain: validate, fingerprint, pivot, link to case and graph, and preserve custody.',
      html: '<div class="od-mega-grid"><div class="od-mega-field"><label for="od-trace-seed">Artifact: wallet, domain, IP, email, phone, IBAN or name</label><input id="od-trace-seed" type="text" placeholder="0x7b2e… or portal-mekong.example or 198.51.100.77" /></div></div>' +
        '<div class="od-mega-btns"><button type="button" class="od-mega-btn primary" id="od-trace-run">Trace this</button><button type="button" class="od-mega-btn" id="od-trace-example">Load example</button><button type="button" class="od-mega-btn" id="od-trace-case">Send trace to case</button><button type="button" class="od-mega-btn" id="od-trace-graph">Add to graph</button><button type="button" class="od-mega-btn" id="od-trace-map">Show on map</button><button type="button" class="od-mega-btn" id="od-trace-copy">Copy trace</button><button type="button" class="od-mega-btn" id="od-trace-overlap">Find case overlaps</button></div>' +
        '<div class="od-mega-status" id="od-trace-status" role="status" aria-live="polite">Ready.</div><div id="od-trace-out" class="od-mega-list"><div class="od-mega-note">No trace yet. Enter an artifact and press Trace this.</div></div>'
    });
    if (!card) return;
    $('od-trace-run').addEventListener('click', function () { run(); });
    $('od-trace-seed').addEventListener('keydown', function (e) { if (e.key === 'Enter') run(); });
    $('od-trace-example').addEventListener('click', example);
    $('od-trace-case').addEventListener('click', function () { sendCase(); });
    $('od-trace-graph').addEventListener('click', function () { sendGraph(); });
    $('od-trace-map').addEventListener('click', function () { showMap(); });
    $('od-trace-copy').addEventListener('click', function () { var t = lastTrace || M.read(LAST_KEY, null); if (t) M.copy(traceText(t), 'Trace copied'); });
    $('od-trace-overlap').addEventListener('click', function () {
      var out = $('od-trace-overlap-out'); if (!out) return;
      var rows = M.correlateCases({ minCases: 2 });
      if (!rows.length) { out.innerHTML = '<div class="od-mega-note">No shared indicators found across cases yet.</div>'; M.status('od-trace-status', 'No cross-case overlaps found.'); return; }
      out.innerHTML = '<div class="od-mega-note"><b>' + rows.length + '</b> shared indicator(s) across cases:</div>' + rows.slice(0, 30).map(function (r) {
        return '<div class="od-mega-row"><strong>' + esc(r.value) + '</strong> <span class="od-mega-chip kw">' + esc(r.type) + '</span> <span class="meta">in ' + r.count + ' cases: ' + esc(r.cases.map(function (c) { return c.title; }).join(', ')) + '</span></div>';
      }).join('');
      M.status('od-trace-status', rows.length + ' shared indicator(s) found across cases.');
    });
    var old = M.read(LAST_KEY, null); if (old) { lastTrace = old; render(old); }
  }
  window.odTraceRun = run;
  window.odTraceSendCase = sendCase;
  window.odTraceSendGraph = sendGraph;
  window.odTraceShowMap = showMap;
  window.odTraceText = traceText;
  window.odTraceState = function () { return { last: lastTrace || M.read(LAST_KEY, null), items: storeTraces().items }; };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
})();
