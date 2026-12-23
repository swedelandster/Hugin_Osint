/* v9.721: AI report draft with citations (executive summary, timeline, red flags) using local Ollama with deterministic local fallback. */
(function () {
  'use strict';
  var CK = 'hugin_case_management_v1', LK = 'hugin_invest_link_v1', EVK = 'hugin_evidence_library_v1', RK = 'hugin_local_rag_index_v1';
  var LOCAL_BASE = 'http://127.0.0.1:11434';
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } }
  function nowIso() { return new Date().toISOString(); }
  function setStatus(msg, bad) { var el = $('od-rep-status'); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function toast(m, k) { try { if (window.odToast) window.odToast(String(m), k || 'success'); } catch (e) {} }
  function cut(s, n) { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function fmt(ts) {
    try { var d = new Date(ts); if (isNaN(d.getTime())) return String(ts || 'unknown time'); return d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC'; } catch (e) { return String(ts || ''); }
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function localTime(ts) { try { var d = new Date(ts); if (isNaN(d.getTime())) return ''; return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); } catch (e) { return ''; } }

  function allCases() { var d = read(CK, { cases: [] }); return Array.isArray(d.cases) ? d.cases.filter(function (c) { return c && c.id; }) : []; }
  function activeCaseId() { try { var l = read(LK, {}); if (l && l.caseId) return String(l.caseId); var a = localStorage.getItem('od-case-active'); if (a) return String(a); } catch (e) {} return ''; }
  function caseTitle(c) { return String((c && (c.title || c.id)) || 'Case'); }
  function refreshCaseSelect() {
    var sel = $('od-rep-case'); if (!sel) return;
    var cases = allCases(), cur = sel.value || activeCaseId(), act = activeCaseId();
    if (!cases.length) { sel.innerHTML = '<option value="">No cases yet</option>'; return; }
    sel.innerHTML = cases.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(caseTitle(c)) + (c.id === act ? ' (active)' : '') + '</option>'; }).join('');
    if (cases.some(function (c) { return c.id === cur; })) sel.value = cur;
    else sel.value = cases.some(function (c) { return c.id === act; }) ? act : cases[0].id;
  }
  function modelName() {
    var a = $('od-rep-model'), b = $('od-rag-model');
    return String((a && a.value) || (b && b.value) || 'llama3.1').trim() || 'llama3.1';
  }

  function buildReportData(caseId) {
    var cases = allCases(), c = cases.filter(function (x) { return x.id === caseId; })[0] || cases[0];
    if (!c) return null;
    var citations = [], byId = {}, byNote = {}, byLink = {};
    function addCit(kind, obj, title, text, url) {
      var n = citations.length + 1;
      var item = { n: n, kind: kind, id: obj && obj.id ? obj.id : ('c' + n), title: String(title || kind), text: String(text == null ? '' : text), url: String(url || ''), caseId: c.id, caseTitle: caseTitle(c) };
      citations.push(item); return item;
    }
    var findings = Array.isArray(c.findings) ? c.findings : [];
    findings.forEach(function (f) {
      if (!f) return;
      var ev = (Array.isArray(f.evidence) && f.evidence[0] && f.evidence[0].sha256) ? ('evidence SHA-256 ' + String(f.evidence[0].sha256).slice(0, 16) + '…') : '';
      var txt = [f.description || '', f.value ? ('Value: ' + f.value) : '', f.source ? ('Source: ' + f.source) : '', ev].filter(Boolean).join(' · ');
      var cit = addCit('finding', f, f.title || f.value || 'Finding', cut(txt, 700), f.url || f.source || '');
      cit.confidence = String(f.confidence || ''); cit.status = String(f.status || ''); cit.source = String(f.source || ''); cit.value = String(f.value || ''); cit.description = String(f.description || ''); cit.tags = Array.isArray(f.tags) ? f.tags.slice() : []; cit.createdAt = f.createdAt || f.addedAt || '';
      byId[f.id] = cit;
    });
    var notes = Array.isArray(c.notes) ? c.notes : [];
    notes.forEach(function (n, i) {
      var txt = typeof n === 'string' ? n : (n && (n.text || n.note || n.description) || '');
      if (!String(txt).trim()) return;
      var cit = addCit('note', n && typeof n === 'object' ? n : { id: 'note_' + i }, 'Case note', cut(txt, 700), '');
      cit.createdAt = (n && typeof n === 'object' && (n.createdAt || n.addedAt)) || '';
      byNote[i] = cit; cit.noteIndex = i;
    });
    var links = Array.isArray(c.links) ? c.links : [];
    links.forEach(function (l, i) {
      if (!l) return;
      var title = l.title || 'Source';
      var cit = addCit('link', l, title, l.url || l.description || '', l.url || '');
      cit.createdAt = l.createdAt || l.addedAt || ''; byLink[i] = cit;
    });
    var evs = read(EVK, { items: [] }).items || [];
    var evsForCase = evs.filter(function (e) { return e && e.caseId === c.id; });
    evsForCase.forEach(function (e) {
      var cit = addCit('evidence', e, e.title || e.tool || 'Evidence', cut(e.text || '', 600), e.url || '');
      cit.tool = e.tool || ''; cit.sha256 = e.sha256 || ''; cit.capturedAt = e.capturedAt || '';
    });

    /* Timeline entries (chronological). */
    var timeline = [];
    function addTl(when, text, cit, kind) { if (!when) return; var t = Date.parse(when); if (!isFinite(t)) return; timeline.push({ t: t, when: when, text: String(text), cite: cit ? cit.n : null, kind: kind || '' }); }
    findings.forEach(function (f, i) {
      var cit = byId[f.id]; if (!cit) return;
      var when = f.createdAt || f.addedAt || f.updatedAt;
      var st = [f.status ? f.status : '', f.confidence ? f.confidence + ' confidence' : ''].filter(Boolean).join(' · ');
      addTl(when, 'Finding: ' + (f.title || f.value || 'Finding') + (st ? ' (' + st + ')' : ''), cit, 'finding');
      var rel = Array.isArray(f.relations) ? f.relations : [];
      rel.forEach(function (r) { if (!r) return; var rh = (typeof r === 'string') ? r : (r.createdAt || r.at || ''); addTl(rh, 'Relation on "' + (f.title || 'finding') + '": ' + (typeof r === 'string' ? r : ((r.type || r.relation || 'related') + (r.target ? ' → ' + r.target : ''))), cit, 'relation'); });
    });
    notes.forEach(function (n, i) { var cit = byNote[i]; if (!cit) return; var when = (n && typeof n === 'object') ? (n.createdAt || n.addedAt) : ''; addTl(when, 'Note: ' + cut(typeof n === 'string' ? n : (n && n.text) || '', 110), cit, 'note'); });
    links.forEach(function (l, i) { var cit = byLink[i]; if (!cit) return; addTl(l && (l.createdAt || l.addedAt), 'Source linked: ' + (l.title || l.url || 'source'), cit, 'link'); });
    evsForCase.forEach(function (e) { var cit = citations.filter(function (x) { return x.kind === 'evidence' && x.id === (e.id || ''); })[0]; if (cit) addTl(e.capturedAt, 'Evidence captured: ' + (e.title || e.tool || 'Evidence'), cit, 'evidence'); });
    (Array.isArray(c.custody) ? c.custody : []).slice(0, 40).forEach(function (cu) {
      if (!cu) return;
      addTl(cu.ts || cu.at, 'Custody #' + (cu.seq != null ? cu.seq : '?') + ' · ' + (cu.action || 'event') + (cu.detail ? ' · ' + cu.detail : ''), null, 'custody');
    });
    timeline.sort(function (a, b) { return a.t - b.t; });
    if (timeline.length > 80) timeline = timeline.slice(0, 80);

    /* Red flags. */
    var redFlags = [];
    function flag(text, cit, severity) { redFlags.push({ text: text, cite: cit ? cit.n : null, severity: severity || 'warn' }); }
    if (!findings.length) flag('No findings recorded in this case yet.', null, 'warn');
    findings.forEach(function (f) {
      var cit = byId[f.id]; if (!cit) return;
      var status = String(f.status || '').toLowerCase(), conf = String(f.confidence || '').toLowerCase();
      if (status !== 'verified' && (conf === 'high' || conf === 'medium')) flag('Unverified ' + (conf || 'medium') + '-confidence finding: ' + cut(f.title || f.value || 'Finding', 120), cit, 'warn');
      if (status === 'rejected') flag('Rejected finding still present in the case: ' + cut(f.title || f.value || 'Finding', 120), cit, 'info');
      if (!String(f.source || '').trim() && !(Array.isArray(f.evidence) && f.evidence.length)) flag('Finding lacks a source URL and evidence: ' + cut(f.title || f.value || 'Finding', 120), cit, 'warn');
      if (!String(f.description || '').trim() && !String(f.value || '').trim()) flag('Finding has no value or description: ' + cut(f.title || 'Finding', 120), cit, 'info');
      if (!String(f.owner || f.reviewer || '').trim() && false) {}
    });
    var highFindings = findings.filter(function (f) { return String(f.confidence || '').toLowerCase() === 'high'; });
    var verifiedHigh = highFindings.filter(function (f) { return String(f.status || '').toLowerCase() === 'verified'; });
    if (highFindings.length && verifiedHigh.length < highFindings.length) flag((highFindings.length - verifiedHigh.length) + ' high-confidence finding' + ((highFindings.length - verifiedHigh.length) === 1 ? ' is' : 's are') + ' not verified.', null, 'warn');
    if (!links.length && !evsForCase.length) flag('No external sources or evidence items are attached to this case.', null, 'info');
    var unverified = findings.filter(function (f) { return String(f.status || '').toLowerCase() !== 'verified'; }).length;
    if (findings.length && unverified / findings.length >= 0.5) flag(unverified + ' of ' + findings.length + ' findings are not verified (' + Math.round(unverified / findings.length * 100) + '%).', null, 'warn');

    /* Deterministic executive summary. */
    var verified = findings.filter(function (f) { return String(f.status || '').toLowerCase() === 'verified'; });
    var rejected = findings.filter(function (f) { return String(f.status || '').toLowerCase() === 'rejected'; });
    var key = verified.slice(0, 3);
    var sum = 'Case "' + caseTitle(c) + '" (' + (c.status || 'open') + ', ' + (c.priority || 'normal') + ' priority) documents ' + findings.length + ' finding' + (findings.length === 1 ? '' : 's') + ' (' + verified.length + ' verified, ' + (unverified - rejected.length) + ' unverified, ' + rejected.length + ' rejected), ' + notes.length + ' note' + (notes.length === 1 ? '' : 's') + ', ' + links.length + ' source' + (links.length === 1 ? '' : 's') + ' and ' + evsForCase.length + ' evidence item' + (evsForCase.length === 1 ? '' : 's') + '.';
    if (key.length) {
      sum += ' Key verified finding' + (key.length === 1 ? '' : 's') + ': ' + key.map(function (f) { return cut(f.title || f.value || 'Finding', 90) + ' [' + byId[f.id].n + ']'; }).join('; ') + '.';
    } else if (findings.length) {
      sum += ' No finding is marked verified yet; top recorded item' + (findings.length === 1 ? '' : 's') + ': ' + findings.slice(0, 2).map(function (f) { return cut(f.title || f.value || 'Finding', 80) + ' [' + byId[f.id].n + ']'; }).join('; ') + '.';
    }
    if (String(c.summary || '').trim()) sum += ' Case summary: ' + cut(c.summary, 240);
    if (redFlags.length) sum += ' ' + redFlags.length + ' red flag' + (redFlags.length === 1 ? '' : 's') + ' identified.';

    return {
      caseId: c.id, title: caseTitle(c), status: String(c.status || 'open'), priority: String(c.priority || 'normal'), owner: String(c.owner || ''), tags: Array.isArray(c.tags) ? c.tags.slice() : [],
      findingsCount: findings.length, verifiedCount: verified.length, rejectedCount: rejected.length, unverifiedCount: unverified - rejected.length, notesCount: notes.length, linksCount: links.length, evidenceCount: evsForCase.length,
      citations: citations, timeline: timeline, redFlags: redFlags, summary: sum, summaryEngine: 'local', summaryModel: '', generatedAt: nowIso()
    };
  }

  async function tryOllamaSummary(data, model) {
    var prompt = ['Case: ' + data.title, 'Status: ' + data.status + ' · Priority: ' + data.priority + (data.owner ? ' · Owner: ' + data.owner : ''), data.summary, '', 'Numbered sources:'].join('\n');
    data.citations.slice(0, 24).forEach(function (c) {
      prompt += '\n[' + c.n + '] ' + c.kind + ': ' + c.title + (c.text ? ' — ' + cut(c.text, 240) : '') + (c.source ? ' (' + c.source + ')' : '') + (c.sha256 ? ' [SHA-256 ' + c.sha256.slice(0, 12) + '…]' : '');
    });
    var body = {
      model: model || 'llama3.1', stream: false,
      messages: [
        { role: 'system', content: 'You write concise OSINT case report executive summaries. Use ONLY the provided facts. Cite sources inline as [n] matching the numbered sources. Do not invent citations or facts. Keep it to one short paragraph.' },
        { role: 'user', content: prompt }
      ]
    };
    var ctrl = new AbortController(), timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 20000);
    try {
      var res = await fetch(LOCAL_BASE + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal });
      if (!res || !res.ok) throw new Error('HTTP ' + (res ? res.status : '?'));
      var j = await res.json();
      var txt = j && j.message && j.message.content ? String(j.message.content).trim() : '';
      if (!txt) throw new Error('Empty response');
      return { ok: true, text: txt, model: model || 'llama3.1' };
    } catch (e) { return { ok: false, error: String((e && e.message) || e) }; }
    finally { clearTimeout(timer); }
  }

  function composeMarkdown(rep) {
    var lines = [];
    lines.push('# Report draft — ' + rep.title);
    lines.push('');
    lines.push('Generated: ' + rep.generatedAt + ' · Case: ' + rep.caseId + ' · Status: ' + rep.status + ' · Priority: ' + rep.priority + (rep.owner ? ' · Owner: ' + rep.owner : ''));
    lines.push('');
    lines.push('## Executive summary');
    lines.push('');
    lines.push(rep.summary + ' _(' + (rep.summaryEngine === 'ollama' ? 'Local Ollama · ' + rep.summaryModel : 'Deterministic local summary') + ')_');
    lines.push('');
    lines.push('## Timeline');
    lines.push('');
    if (rep.timeline.length) rep.timeline.forEach(function (t) { lines.push('- ' + fmt(t.when) + ' · ' + t.text + (t.cite ? ' [' + t.cite + ']' : '')); });
    else lines.push('- No dated events recorded.');
    lines.push('');
    lines.push('## Red flags');
    lines.push('');
    if (rep.redFlags.length) rep.redFlags.forEach(function (f) { lines.push('- ' + f.text + (f.cite ? ' [' + f.cite + ']' : '')); });
    else lines.push('- No red flags detected by the local checks.');
    lines.push('');
    lines.push('## Sources');
    lines.push('');
    rep.citations.forEach(function (c) {
      lines.push(c.n + '. [' + c.kind + '] ' + c.title + (c.status || c.confidence ? ' (' + [c.status, c.confidence ? c.confidence + ' confidence' : ''].filter(Boolean).join(', ') + ')' : '') + (c.url ? ' — ' + c.url : '') + (c.sha256 ? ' — SHA-256 ' + c.sha256.slice(0, 16) + '…' : ''));
    });
    if (!rep.citations.length) lines.push('No sources recorded in this case.');
    lines.push('');
    lines.push('---');
    lines.push('Generated locally by Hugin OSINT. Verify all facts and citations before external use.');
    return lines.join('\n');
  }

  function citeHtml(text, rep) {
    var safe = esc(text);
    return safe.replace(/\[(\d+)\]/g, function (m, n) {
      var k = Number(n);
      if (k >= 1 && k <= rep.citations.length) return '<button type="button" class="od-rep-cite" data-od-rep-cite="' + k + '" aria-label="Open citation ' + k + '">[' + k + ']</button>';
      return m;
    });
  }
  function renderReport(rep) {
    var out = $('od-rep-out'); if (!out) return;
    var badge = $('od-rep-count'); if (badge) badge.textContent = String(rep.citations.length);
    var h = '<div class="od-rep-head"><h4>' + esc(rep.title) + '</h4><div class="od-rep-meta"><span>' + esc(rep.caseId) + '</span><span>' + esc(rep.status) + ' · ' + esc(rep.priority) + '</span><span>' + esc(rep.findingsCount) + ' findings · ' + esc(rep.notesCount) + ' notes · ' + esc(rep.linksCount) + ' sources · ' + esc(rep.evidenceCount) + ' evidence</span><span class="od-rep-engine">' + (rep.summaryEngine === 'ollama' ? 'Local Ollama · ' + esc(rep.summaryModel) : 'Deterministic local summary') + '</span></div></div>';
    h += '<section class="od-rep-section"><h5>Executive summary</h5><p class="od-rep-summary">' + citeHtml(rep.summary, rep) + '</p></section>';
    h += '<section class="od-rep-section"><h5>Timeline (' + rep.timeline.length + ')</h5>' + (rep.timeline.length ? '<ul class="od-rep-timeline">' + rep.timeline.map(function (t) { return '<li><span class="od-rep-time">' + esc(fmt(t.when)) + '</span> ' + esc(t.text) + (t.cite ? ' <button type="button" class="od-rep-cite" data-od-rep-cite="' + t.cite + '" aria-label="Open citation ' + t.cite + '">[' + t.cite + ']</button>' : '') + '</li>'; }).join('') + '</ul>' : '<p class="od-small-muted">No dated events recorded.</p>') + '</section>';
    h += '<section class="od-rep-section"><h5>Red flags (' + rep.redFlags.length + ')</h5>' + (rep.redFlags.length ? '<ul class="od-rep-flags">' + rep.redFlags.map(function (f) { return '<li class="od-rep-flag od-rep-flag-' + esc(f.severity) + '">' + esc(f.text) + (f.cite ? ' <button type="button" class="od-rep-cite" data-od-rep-cite="' + f.cite + '" aria-label="Open citation ' + f.cite + '">[' + f.cite + ']</button>' : '') + '</li>'; }).join('') + '</ul>' : '<p class="od-small-muted">No red flags detected by the local checks.</p>') + '</section>';
    h += '<section class="od-rep-section"><h5>Sources (' + rep.citations.length + ')</h5><div class="od-rep-sources">' + (rep.citations.length ? rep.citations.map(function (c) {
      return '<div class="od-rep-source" data-od-rep-source="' + c.n + '"><span class="od-rep-num">[' + c.n + ']</span><span class="od-rep-kind od-rep-kind-' + esc(c.kind) + '">' + esc(c.kind) + '</span><div><strong>' + esc(c.title) + '</strong>' + (c.status || c.confidence ? ' <small>' + esc([c.status, c.confidence ? c.confidence + ' confidence' : ''].filter(Boolean).join(' · ')) + '</small>' : '') + (c.text ? '<div class="od-rep-excerpt">' + esc(cut(c.text, 260)) + '</div>' : '') + (c.url ? '<div class="od-rep-url">' + esc(c.url) + '</div>' : '') + (c.sha256 ? '<div class="od-rep-hash">SHA-256 ' + esc(c.sha256) + '</div>' : '') + '</div><button type="button" class="btn btn-secondary btn-sm od-rep-open" data-od-rep-open="' + c.n + '">Open</button></div>';
    }).join('') : '<p class="od-small-muted">No sources recorded in this case.</p>') + '</div></section>';
    out.innerHTML = h;
  }

  async function draftReport() {
    var btn = $('od-rep-draft'); if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, true, 'Drafting…'); else btn.disabled = true; }
    try {
      refreshCaseSelect();
      var sel = $('od-rep-case'), caseId = sel ? sel.value : '';
      var data = buildReportData(caseId);
      if (!data) { setStatus('Create a case with findings before drafting a report.', true); return null; }
      setStatus('Drafting report for ' + data.title + ' · ' + data.citations.length + ' source' + (data.citations.length === 1 ? '' : 's') + '…');
      var model = modelName();
      if (data.citations.length) {
        var ai = await tryOllamaSummary(data, model);
        if (ai.ok) { data.summary = ai.text; data.summaryEngine = 'ollama'; data.summaryModel = ai.model; }
        else { data.summaryEngine = 'local'; data.ollamaError = ai.error; }
      } else { data.summaryEngine = 'local'; data.ollamaError = 'no sources'; }
      data.model = model;
      data.markdown = composeMarkdown(data);
      window._odReportLast = data;
      renderReport(data);
      var msg = 'Draft ready · ' + data.citations.length + ' source' + (data.citations.length === 1 ? '' : 's') + ' cited · ' + (data.summaryEngine === 'ollama' ? 'executive summary written by local Ollama (' + data.summaryModel + ')' : 'deterministic local summary (local Ollama unavailable' + (data.ollamaError ? ': ' + cut(data.ollamaError, 80) : '') + ')') + '.';
      setStatus(msg);
      return data;
    } finally { if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, false); else btn.disabled = false; } }
  }

  function openCitation(n, kindHint) {
    var rep = window._odReportLast; if (!rep) return null;
    var c = rep.citations.filter(function (x) { return x.n === Number(n); })[0]; if (!c) return null;
    window._odReportLastOpened = c;
    try { if (c.caseId && typeof window.huginCaseSetActive === 'function') window.huginCaseSetActive(c.caseId); } catch (e) {}
    try {
      var tab = $('case-tab');
      if (tab && !tab.classList.contains('active')) {
        var li = document.querySelector('li[data-case-tab]');
        if (li) li.click(); else if (typeof window.odSwitchTab === 'function') window.odSwitchTab('case-tab', li);
      }
    } catch (e2) {}
    if (c.kind === 'evidence') {
      try { if (typeof window.odOpenTool === 'function') window.odOpenTool('od-ev-card', {}); } catch (e3) {}
    } else if (c.kind === 'finding') {
      try {
        var card = $('od-case-card'); if (card) card.open = true;
        var detail = $('od-case-detail'); if (detail && detail.scrollIntoView) detail.scrollIntoView({ block: 'nearest' });
      } catch (e4) {}
    }
    setStatus('Opened citation [' + c.n + '] · ' + c.kind + ': ' + cut(c.title, 100));
    return c;
  }
  async function copyMarkdown() {
    var rep = window._odReportLast;
    if (!rep || !rep.markdown) { setStatus('Draft a report first.', true); return false; }
    var ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(rep.markdown); ok = true; }
    } catch (e) {}
    if (!ok) {
      try {
        var ta = document.createElement('textarea'); ta.value = rep.markdown; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove();
      } catch (e2) { ok = false; }
    }
    setStatus(ok ? 'Report Markdown copied to clipboard.' : 'Copy failed - use Download .md instead.', !ok);
    return ok;
  }
  function downloadMarkdown() {
    var rep = window._odReportLast;
    if (!rep || !rep.markdown) { setStatus('Draft a report first.', true); return null; }
    var name = 'hugin-report-' + rep.caseId + '.md';
    window._odReportLastDownload = { filename: name, markdown: rep.markdown };
    try {
      var blob = new Blob([rep.markdown], { type: 'text/markdown;charset=utf-8' });
      var url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 1000);
    } catch (e) {}
    setStatus('Report downloaded: ' + name);
    return name;
  }
  function saveAsNote() {
    var rep = window._odReportLast;
    if (!rep || !rep.markdown) { setStatus('Draft a report first.', true); return false; }
    var ok = false;
    try {
      if (typeof window.huginCaseSetActive === 'function') window.huginCaseSetActive(rep.caseId);
      if (typeof window.huginCaseNoteAdd === 'function') ok = window.huginCaseNoteAdd(rep.markdown);
    } catch (e) { ok = false; }
    setStatus(ok ? 'Saved draft report as a case note in "' + rep.title + '".' : 'Could not save the draft as a case note.', !ok);
    if (ok) toast('Report draft saved as case note', 'success');
    return ok;
  }

  window.odReportDraft = draftReport;
  window.odReportBuild = buildReportData;
  window.odReportOpenCitation = function (n) { return openCitation(n); };
  window.odReportCopy = copyMarkdown;
  window.odReportDownload = downloadMarkdown;
  window.odReportSaveNote = saveAsNote;
  window.odReportState = function () { return { last: window._odReportLast || null, lastOpened: window._odReportLastOpened || null, lastDownload: window._odReportLastDownload || null }; };

  function wire() {
    var b = $('od-rep-draft'); if (b) b.addEventListener('click', function () { draftReport(); });
    var c = $('od-rep-copy'); if (c) c.addEventListener('click', copyMarkdown);
    var d = $('od-rep-download'); if (d) d.addEventListener('click', downloadMarkdown);
    var s = $('od-rep-save-note'); if (s) s.addEventListener('click', saveAsNote);
    var out = $('od-rep-out'); if (out) out.addEventListener('click', function (ev) {
      var b2 = ev.target && ev.target.closest ? ev.target.closest('button') : null; if (!b2) return;
      var cite = b2.getAttribute('data-od-rep-cite'); if (cite) { openCitation(cite); return; }
      var open = b2.getAttribute('data-od-rep-open'); if (open) openCitation(open);
    });
    var card = $('od-ai-report-card'); if (card) card.addEventListener('toggle', function () { if (card.open) refreshCaseSelect(); });
    var tab = $('ai-tab');
    if (tab && typeof MutationObserver !== 'undefined') {
      try { new MutationObserver(function () { if (tab.classList.contains('active')) refreshCaseSelect(); }).observe(tab, { attributes: true, attributeFilter: ['class'] }); } catch (e) {}
    }
    refreshCaseSelect();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
