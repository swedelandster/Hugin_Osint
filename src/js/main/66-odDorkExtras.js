/* v9.720: Watch this dork + search-result parser with follow-up dork suggestions. */
(function () {
  'use strict';
  var OP_FIELDS = ['dork-exclude-site', 'dork-exclude-inurl', 'dork-exclude-intitle', 'dork-exclude-intext', 'dork-exclude-filetype', 'dork-exclude-words', 'dork-or', 'dork-subdomains', 'dork-filetype', 'dork-inurl', 'dork-intitle', 'dork-intext', 'dork-keywords', 'dork-inanchor', 'dork-numrange', 'dork-after', 'dork-before', 'dork-allintitle', 'dork-allinurl', 'dork-allintext', 'dork-imgsize', 'dork-license'];
  var FILE_EXT = { pdf: 1, doc: 1, docx: 1, xls: 1, xlsx: 1, ppt: 1, pptx: 1, png: 1, jpg: 1, jpeg: 1, gif: 1, svg: 1, webp: 1, html: 1, htm: 1, php: 1, js: 1, json: 1, xml: 1, txt: 1, csv: 1, zip: 1, rar: 1, exe: 1, apk: 1, mp4: 1, mp3: 1, css: 1, md: 1, yaml: 1, yml: 1, env: 1, log: 1, sql: 1 };
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } }
  function nowIso() { return new Date().toISOString(); }
  function status(id, msg, bad) { var el = $(id); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function toast(m, k) { try { if (window.odToast) window.odToast(String(m), k || 'success'); } catch (e) {} }
  function copyText(text) {
    text = String(text == null ? '' : text);
    try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return false; }); } catch (e) {}
    try { var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); ta.remove(); return Promise.resolve(ok); } catch (e) { return Promise.resolve(false); }
  }

  /* ================= Watch this dork ================= */
  function fillWatchCases() {
    var sel = $('od-watch-dork-case'); if (!sel) return;
    var cur = sel.value || '', cases = [];
    try { var doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}'); cases = Array.isArray(doc.cases) ? doc.cases : []; } catch (e) {}
    sel.innerHTML = '<option value="">No case capture</option>' + cases.filter(function (c) { return c && c.id; }).map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(String(c.title || c.titleKey || c.id).slice(0, 80)) + '</option>'; }).join('');
    if (cur && Array.prototype.some.call(sel.options, function (o) { return o.value === cur; })) sel.value = cur;
  }
  function currentDork() {
    var out = $('dork-output'); var t = out && out.hasAttribute('data-active') && !out.hidden ? String(out.textContent || '').trim() : '';
    if (!t) { try { if (typeof updateDork === 'function') updateDork(); } catch (e) {} t = out && out.hasAttribute('data-active') && !out.hidden ? String(out.textContent || '').trim() : ''; }
    return t;
  }
  function currentEngine() {
    var b = document.querySelector('#search-engine-list .engine-btn[aria-pressed="true"], .engine-btn[aria-pressed="true"]');
    return b ? String(b.getAttribute('data-engine') || 'google') : 'google';
  }
  function toggleWatchPanel(force) {
    var p = $('od-watch-dork-panel'); if (!p) return false;
    var show = force === true ? true : p.hidden;
    if (!show) { p.hidden = true; return false; }
    fillWatchCases();
    var dork = currentDork(), prev = $('od-watch-dork-preview');
    if (prev) prev.textContent = dork || '(no dork generated yet)';
    var st = $('od-watch-dork-status'); if (st) st.textContent = dork ? '' : 'Generate a dork first, then add it to the Watchlist.';
    p.hidden = false;
    try { var inp = $('od-watch-dork-interval'); if (inp) inp.focus(); } catch (e) {}
    return true;
  }
  function addWatchDork() {
    var dork = currentDork();
    if (!dork) { status('od-watch-dork-status', 'Generate a dork first.', true); return null; }
    var iv = Number((($('od-watch-dork-interval') || {}).value) || 60); if (!isFinite(iv) || iv < 0) iv = 60;
    var caseSel = $('od-watch-dork-case'), caseId = String(caseSel ? caseSel.value : '').trim();
    var notifyEl = $('od-watch-dork-notify'), notify = notifyEl ? !!notifyEl.checked : true;
    var whEl = $('od-watch-dork-webhook'), webhook = String(whEl ? whEl.value : '').trim();
    var engine = currentEngine();
    var raw = read('od_watchlist_v1', []); var a = Array.isArray(raw) ? raw : [];
    if (a.some(function (w) { return w && w.query === dork && (w.engine || '') === engine; })) { status('od-watch-dork-status', 'This dork is already in the Watchlist.', true); return null; }
    var watch = { id: 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), query: dork, engine: engine, interval: iv, notify: notify, webhook: webhook, caseId: caseId, nextAt: Date.now(), lastHash: '', state: '', lastRun: 0 };
    a.unshift(watch); try { localStorage.setItem('od_watchlist_v1', JSON.stringify(a.slice(0, 100))); } catch (e) {}
    try { if (typeof window.odWatchRender === 'function') window.odWatchRender(); } catch (e) {}
    try { if (window.odOverviewRefresh) window.odOverviewRefresh(); } catch (e) {}
    status('od-watch-dork-status', 'Added to Watchlist: ' + (iv ? iv + ' min' : 'manual') + ' · ' + engine + (caseId ? ' · captures changes to ' + caseSel.options[caseSel.selectedIndex].textContent : ' · no case capture'));
    toast('Dork added to Watchlist (' + (iv ? iv + ' min' : 'manual') + ')', 'success');
    window._odWatchDorkLast = watch;
    return watch;
  }
  window.odWatchDorkOpen = function () { return toggleWatchPanel(true); };
  window.odWatchDorkAdd = addWatchDork;

  /* ================= Result parser ================= */
  function parseResultText(text) {
    text = String(text || '');
    var map = {}, urls = [], emails = {};
    function addEmail(m) { var e = String(m || '').toLowerCase(); if (e && e.indexOf('@') > 0) emails[e] = 1; }
    function addUrl(raw) {
      raw = String(raw || '').trim().replace(/[)\].,;:"'<>]+$/g, '');
      if (!raw) return;
      var href = /^https?:\/\//i.test(raw) ? raw : ('https://' + raw);
      var u; try { u = new URL(href); } catch (e) { return; }
      if (!/^https?:$/.test(u.protocol)) return;
      var host = u.hostname.toLowerCase().replace(/^www\./i, '').replace(/\.$/, '');
      if (!host || host.indexOf('.') < 0 || !/^[a-z0-9.-]+$/.test(host)) return;
      var tld = host.split('.').pop(); if (FILE_EXT[tld]) return;
      var path = u.pathname || '/', params = [];
      try { u.searchParams.forEach(function (v, k) { if (params.indexOf(k) < 0) params.push(k); }); } catch (e) {}
      var clean = 'https://' + host + (u.port ? ':' + u.port : '') + (path === '/' && !u.search ? '' : path) + (u.search || '');
      if (urls.indexOf(clean) < 0) urls.push(clean);
      if (!map[host]) map[host] = { host: host, count: 0, paths: [], params: [], urls: [] };
      var d = map[host]; d.count++; if (d.urls.indexOf(clean) < 0) d.urls.push(clean);
      if (path && path !== '/' && d.paths.indexOf(path) < 0) d.paths.push(path);
      params.forEach(function (p) { if (d.params.indexOf(p) < 0) d.params.push(p); });
    }
    (text.match(/https?:\/\/[^\s<>"')]+/gi) || []).forEach(addUrl);
    (text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || []).forEach(addEmail);
    var rest = text.replace(/https?:\/\/[^\s<>"')]+/gi, ' ').replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, ' ');
    rest.replace(/\b((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24})([^\s,;)"'<>]*)/gi, function (m, host, path) { addUrl(host + (path || '')); return m; });
    var domainRows = Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return b.count - a.count || a.host.localeCompare(b.host); });
    var suggestions = [];
    domainRows.forEach(function (d) {
      var added = false;
      d.paths.slice(0, 3).forEach(function (p) { suggestions.push({ domain: d.host, site: d.host, inurl: p, label: 'Path ' + p + ' on ' + d.host, dork: 'site:' + d.host + ' inurl:' + p }); added = true; });
      d.params.slice(0, 3).forEach(function (p) { suggestions.push({ domain: d.host, site: d.host, inurl: p + '=', label: 'Parameter ' + p + ' on ' + d.host, dork: 'site:' + d.host + ' inurl:' + p + '=' }); added = true; });
      if (!added) suggestions.push({ domain: d.host, site: d.host, inurl: '', label: 'Domain ' + d.host, dork: 'site:' + d.host + ' (filetype:pdf OR filetype:xlsx OR "index of")' });
    });
    suggestions = suggestions.slice(0, 30);
    var paths = [], params = [];
    domainRows.forEach(function (d) { d.paths.forEach(function (p) { if (paths.indexOf(p) < 0) paths.push(p); }); d.params.forEach(function (p) { if (params.indexOf(p) < 0) params.push(p); }); });
    return { text: text, urls: urls, domains: domainRows, emails: Object.keys(emails), paths: paths, params: params, suggestions: suggestions };
  }
  function renderParser(state) {
    state = state || window._odParserState; var sum = $('od-rp-parser-summary'), res = $('od-rp-parser-results'); if (!sum || !res) return;
    if (!state || !state.urls.length && !state.domains.length && !state.emails.length) { sum.innerHTML = ''; res.innerHTML = '<div class="od-rp-empty">Paste result URLs or text above and press Parse results.</div>'; return; }
    sum.innerHTML = '<span class="od-rp-stat">' + state.urls.length + ' URL' + (state.urls.length === 1 ? '' : 's') + '</span><span class="od-rp-stat">' + state.domains.length + ' domain' + (state.domains.length === 1 ? '' : 's') + '</span><span class="od-rp-stat">' + state.paths.length + ' path' + (state.paths.length === 1 ? '' : 's') + '</span><span class="od-rp-stat">' + state.params.length + ' quer' + (state.params.length === 1 ? 'y' : 'ies') + ' param' + (state.params.length === 1 ? '' : 's') + '</span>' + (state.emails.length ? '<span class="od-rp-stat">' + state.emails.length + ' email' + (state.emails.length === 1 ? '' : 's') + '</span>' : '');
    var domainsHtml = state.domains.length ? '<div class="od-rp-parser-domains">' + state.domains.map(function (d) { return '<span class="od-rp-domain-chip"><strong>' + esc(d.host) + '</strong><span>' + d.count + '</span>' + (d.paths.length ? '<small>' + esc(d.paths.slice(0, 2).join(' · ')) + '</small>' : '') + (d.params.length ? '<small>?' + esc(d.params.slice(0, 2).join('&')) + '</small>' : '') + '</span>'; }).join('') + '</div>' : '';
    var sugHtml = state.suggestions.length ? '<div class="od-rp-parser-suggestions"><strong>' + state.suggestions.length + ' follow-up dork' + (state.suggestions.length === 1 ? '' : 's') + '</strong>' + state.suggestions.map(function (s, i) {
      return '<div class="od-rp-parser-sug" data-rp-sug-idx="' + i + '"><code>' + esc(s.dork) + '</code><span class="od-rp-parser-sug-label">' + esc(s.label) + '</span><button type="button" class="btn btn-secondary btn-sm" data-od-parser-use="' + i + '">Use</button><button type="button" class="btn btn-secondary btn-sm" data-od-parser-copy="' + i + '">Copy</button></div>';
    }).join('') + '</div>' : '<div class="od-rp-empty">No dork suggestions could be built from that text.</div>';
    res.innerHTML = domainsHtml + sugHtml;
  }
  function parserRun() {
    var inp = $('od-rp-parser-input'), text = String(inp ? inp.value : '').trim();
    if (!text) { status('od-rp-parser-status', 'Paste search results, URLs or text first.', true); return null; }
    var state = parseResultText(text); window._odParserState = state; renderParser(state);
    status('od-rp-parser-status', 'Parsed ' + state.urls.length + ' URL' + (state.urls.length === 1 ? '' : 's') + ' · ' + state.domains.length + ' domain' + (state.domains.length === 1 ? '' : 's') + ' · ' + state.suggestions.length + ' follow-up dork suggestion' + (state.suggestions.length === 1 ? '' : 's'));
    return state;
  }
  function useSuggestion(idx) {
    var st = window._odParserState, s = st && st.suggestions && st.suggestions[idx]; if (!s) return false;
    OP_FIELDS.forEach(function (id) { var el = $(id); if (!el) return; if (el.type === 'checkbox') el.checked = false; else if (el.tagName === 'SELECT') el.selectedIndex = 0; else el.value = ''; });
    var site = $('dork-site'), inurl = $('dork-inurl'); if (site) site.value = s.site; if (inurl) inurl.value = s.inurl || '';
    try { var ps = $('dork-preset-category'); if (ps) ps.value = ''; if (typeof updateDork === 'function') updateDork(); } catch (e) {}
    try { if (typeof odPresetResetStateSync === 'function') odPresetResetStateSync(); } catch (e) {}
    status('od-rp-parser-status', 'Applied to generator: ' + s.dork);
    toast('Follow-up dork applied to generator', 'success'); return true;
  }
  async function parserSaveCase() {
    var st = window._odParserState; if (!st || !st.urls.length && !st.domains.length) { status('od-rp-parser-status', 'Parse some results first.', true); return false; }
    var lines = ['Dork result parser summary', 'URLs: ' + st.urls.length + ' · domains: ' + st.domains.length + ' · paths: ' + st.paths.length + ' · query params: ' + st.params.length + ' · emails: ' + st.emails.length, '', 'URLs:']; st.urls.slice(0, 80).forEach(function (u) { lines.push('- ' + u); });
    lines.push('', 'Domains:'); st.domains.slice(0, 80).forEach(function (d) { lines.push('- ' + d.host + ' (' + d.count + ')' + (d.paths.length ? ' paths: ' + d.paths.join(', ') : '') + (d.params.length ? ' params: ' + d.params.join(', ') : '')); });
    lines.push('', 'Follow-up dorks:'); st.suggestions.forEach(function (s) { lines.push('- ' + s.dork); });
    var detail = lines.join('\n');
    var ok = false; try { ok = window.huginCaseCapture ? window.huginCaseCapture('Dork Result Parser', 'Parsed ' + st.urls.length + ' URL(s) · ' + st.domains.length + ' domain(s)', detail, '', true) : false; } catch (e) { ok = false; }
    if (ok) { status('od-rp-parser-status', 'Saved parser summary and follow-up dorks to the active case + evidence library.'); toast('Parser results saved to case', 'success'); try { if (window.odOverviewRefresh) window.odOverviewRefresh(); if (window.odCaseInboxRefresh) window.odCaseInboxRefresh(); } catch (e) {} }
    else status('od-rp-parser-status', 'Could not save parser results to a case.', true);
    return ok;
  }
  function parserAddGraph() {
    var st = window._odParserState; if (!st || !st.domains.length) { status('od-rp-parser-status', 'Parse some domains first.', true); return 0; }
    var g = read('hugin_entity_graph_v1', { version: 1, nodes: [], edges: [] }); g.nodes = Array.isArray(g.nodes) ? g.nodes : []; g.edges = Array.isArray(g.edges) ? g.edges : [];
    var have = {}; g.nodes.forEach(function (n) { if (n && n.name) have[String(n.name).toLowerCase()] = 1; });
    var added = 0, now = nowIso();
    st.domains.forEach(function (d) { if (have[d.host.toLowerCase()]) return; g.nodes.push({ id: 'er_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6), name: d.host, type: 'domain', notes: 'Imported from dork result parser', createdAt: now }); have[d.host.toLowerCase()] = 1; added++; });
    try { localStorage.setItem('hugin_entity_graph_v1', JSON.stringify(g)); } catch (e) { status('od-rp-parser-status', 'Could not save domains to the graph.', true); return 0; }
    try { if (typeof window.huginERRender === 'function') window.huginERRender(); } catch (e) {}
    try { if (window.odOverviewRefresh) window.odOverviewRefresh(); } catch (e) {}
    status('od-rp-parser-status', added ? ('Added ' + added + ' domain' + (added === 1 ? '' : 's') + ' to the graph.') : 'All parsed domains are already in the graph.');
    if (added) toast('Added ' + added + ' domain(s) to graph', 'success');
    return added;
  }
  function parserToMatrix() {
    var st = window._odParserState; if (!st || !st.domains.length) { status('od-rp-parser-status', 'Parse some domains first.', true); return false; }
    var ta = $('od-rp-matrix-targets'); if (ta) { ta.value = st.domains.map(function (d) { return d.host; }).join('\n'); ta.dispatchEvent(new Event('input', { bubbles: true })); }
    var tab = document.querySelector('[data-od-rp-tab="matrix"]'); if (tab) tab.click();
    var ms = $('od-rp-matrix-status'); if (ms) ms.textContent = 'Loaded ' + st.domains.length + ' parsed domain' + (st.domains.length === 1 ? '' : 's') + ' into matrix targets.';
    return true;
  }
  window.odRenderDorkParser = function () { renderParser(); return window._odParserState || null; };
  window.odDorkParserRun = parserRun;
  window.odDorkParserState = function () { return window._odParserState || null; };

  function buildParser() {
    var panel = $('od-rp-panel'); if (!panel) return false;
    if ($('od-rp-parser')) return true;
    var tabs = panel.querySelector('.od-rp-tabs');
    if (tabs) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'od-rp-tab'; b.setAttribute('data-od-rp-tab', 'parser'); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', 'false'); b.setAttribute('aria-controls', 'od-rp-parser'); b.textContent = 'Result parser'; tabs.appendChild(b);
    }
    var sec = document.createElement('section'); sec.id = 'od-rp-parser'; sec.className = 'od-rp-pane'; sec.setAttribute('role', 'tabpanel'); sec.hidden = true;
    sec.innerHTML = '<p class="od-rp-hint">Paste search results, URLs or a block of text. The parser extracts unique URLs, domains, paths, query parameters and emails, then builds follow-up dork suggestions you can apply, copy, save to a case, add to the graph or send to the batch matrix.</p>' +
      '<label class="od-rp-field" for="od-rp-parser-input">Search results / URLs<textarea id="od-rp-parser-input" rows="5" placeholder="https://example.com/admin/login?next=/dashboard&#10;https://docs.example.org/report.pdf"></textarea></label>' +
      '<div class="od-rp-row"><button type="button" class="btn btn-secondary btn-sm" id="od-rp-parser-run">Parse results</button><button type="button" class="btn btn-secondary btn-sm" id="od-rp-parser-clear">Clear</button><button type="button" class="btn btn-secondary btn-sm" id="od-rp-parser-copyall">Copy all dorks</button><button type="button" class="btn btn-secondary btn-sm" id="od-rp-parser-matrix">Send domains to matrix</button><button type="button" class="btn btn-secondary btn-sm" id="od-rp-parser-graph">Add domains to graph</button><button type="button" class="btn btn-secondary btn-sm" id="od-rp-parser-save">Save to case</button></div>' +
      '<p id="od-rp-parser-status" class="od-rp-status" role="status"></p><div id="od-rp-parser-summary" class="od-rp-parser-summary"></div><div id="od-rp-parser-results" class="od-rp-parser-results"><div class="od-rp-empty">Paste result URLs or text above and press Parse results.</div></div>';
    panel.appendChild(sec);
    sec.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('button') : null; if (!b) return;
      if (b.id === 'od-rp-parser-run') { parserRun(); return; }
      if (b.id === 'od-rp-parser-clear') { var ta = $('od-rp-parser-input'); if (ta) { ta.value = ''; ta.focus(); } window._odParserState = null; renderParser(null); status('od-rp-parser-status', ''); return; }
      if (b.id === 'od-rp-parser-copyall') { var st = window._odParserState; var txt = st ? st.suggestions.map(function (s) { return s.dork; }).join('\n') : ''; if (!txt) { status('od-rp-parser-status', 'No suggestions to copy.', true); return; } copyText(txt).then(function (ok) { toast(ok ? 'Copied ' + st.suggestions.length + ' follow-up dorks' : 'Copy failed', ok ? 'success' : 'warn'); }); return; }
      if (b.id === 'od-rp-parser-matrix') { parserToMatrix(); return; }
      if (b.id === 'od-rp-parser-graph') { parserAddGraph(); return; }
      if (b.id === 'od-rp-parser-save') { parserSaveCase(); return; }
      var u = b.getAttribute('data-od-parser-use'); if (u != null) { useSuggestion(Number(u)); return; }
      var c = b.getAttribute('data-od-parser-copy'); if (c != null) { var st2 = window._odParserState, s = st2 && st2.suggestions && st2.suggestions[Number(c)]; if (s) copyText(s.dork).then(function (ok) { toast(ok ? 'Dork copied' : 'Copy failed', ok ? 'success' : 'warn'); }); }
    });
    return true;
  }
  function buildWatch() {
    var rpBtn = $('od-rp-open-btn'); if (!rpBtn) return false;
    if (!$('od-watch-dork-btn')) {
      var wb = document.createElement('button'); wb.type = 'button'; wb.className = 'btn btn-secondary btn-sm'; wb.id = 'od-watch-dork-btn'; wb.textContent = 'Watch this dork';
      rpBtn.parentNode.insertBefore(wb, rpBtn.nextSibling);
      wb.addEventListener('click', function () { toggleWatchPanel(); });
    }
    if (!$('od-watch-dork-panel')) {
      var p = document.createElement('div'); p.id = 'od-watch-dork-panel'; p.className = 'od-watch-dork-panel'; p.hidden = true;
      p.innerHTML = '<div class="od-watch-dork-head"><strong>Watch this dork</strong><button type="button" class="btn btn-secondary btn-sm" id="od-watch-dork-close" aria-label="Close watch dork panel">Close</button></div>' +
        '<code id="od-watch-dork-preview" class="od-watch-dork-preview"></code>' +
        '<div class="od-watch-dork-grid"><label>Check interval<select id="od-watch-dork-interval"><option value="0">Manual</option><option value="15">15 min</option><option value="60" selected>1 hour</option><option value="1440">24 hours</option></select></label><label>Capture changes to case<select id="od-watch-dork-case"><option value="">No case capture</option></select></label><label class="od-watch-dork-check"><input type="checkbox" id="od-watch-dork-notify" checked/> Notify</label><label>Webhook URL<input id="od-watch-dork-webhook" type="url" placeholder="Optional webhook URL"/></label></div>' +
        '<div class="od-rp-row"><button type="button" class="btn btn-secondary btn-sm" id="od-watch-dork-add">Add to Watchlist</button><button type="button" class="btn btn-secondary btn-sm" id="od-watch-dork-view">Open Watchlist</button></div><p id="od-watch-dork-status" class="od-small-status" role="status"></p>';
      var cc = $('od-cc-panel'); var host = cc && cc.parentNode ? cc.parentNode : (rpBtn.closest('.form-group') || rpBtn.parentNode);
      if (cc && cc.nextSibling) host.insertBefore(p, cc.nextSibling); else host.appendChild(p);
      p.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('button') : null; if (!b) return;
        if (b.id === 'od-watch-dork-close') toggleWatchPanel(false);
        else if (b.id === 'od-watch-dork-add') addWatchDork();
        else if (b.id === 'od-watch-dork-view') { try { if (window.odOpenTool) window.odOpenTool('od-watch-card', {}); } catch (e) {} }
      });
    }
    return true;
  }
  var tries = 0;
  function boot() {
    var ok1 = buildParser(), ok2 = buildWatch();
    if (ok1 && ok2) { renderParser(null); return; }
    if (tries++ < 30) setTimeout(boot, 200);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
