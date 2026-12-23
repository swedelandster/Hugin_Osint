/* v9.720: local RAG over cases and evidence with citations (localhost Ollama, lexical/extractive fallback). */
(function () {
  'use strict';
  var RAGK = 'hugin_local_rag_index_v1', CK = 'hugin_case_management_v1', EVK = 'hugin_evidence_library_v1', CFGK = 'od_agent_cfg_v1';
  var STOP = { a: 1, an: 1, and: 1, any: 1, are: 1, as: 1, at: 1, be: 1, by: 1, can: 1, could: 1, did: 1, do: 1, does: 1, find: 1, for: 1, from: 1, has: 1, have: 1, how: 1, i: 1, in: 1, is: 1, it: 1, me: 1, my: 1, of: 1, on: 1, or: 1, our: 1, please: 1, show: 1, should: 1, tell: 1, that: 1, the: 1, their: 1, there: 1, they: 1, this: 1, to: 1, was: 1, we: 1, were: 1, what: 1, when: 1, where: 1, which: 1, who: 1, whom: 1, why: 1, will: 1, with: 1, would: 1, you: 1, your: 1, about: 1, evidence: 1, case: 1, cases: 1, document: 1, documents: 1 };
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function nowIso() { return new Date().toISOString(); }
  function cut(s, n) { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function setStatus(id, msg, bad) { var el = $(id); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function toast(m, k) { try { if (window.odToast) window.odToast(String(m), k || 'success'); } catch (e) {} }
  function tokens(s) {
    return String(s == null ? '' : s).toLowerCase().match(/[a-z0-9@._-]{2,}/g) ? String(s).toLowerCase().match(/[a-z0-9@._-]{2,}/g).filter(function (t) { return !STOP[t]; }) : [];
  }
  function localConfig() {
    var c = read(CFGK, {}), base = String(c.base || ''), local = false;
    try { var u = new URL(base); local = /^https?:$/.test(u.protocol) && /^(127\.0\.0\.1|localhost|\[::1\])$/i.test(u.hostname); } catch (e) {}
    if (!local) { base = 'http://127.0.0.1:11434'; }
    base = base.replace(/\/v1\/?$/, '');
    var prov = c.provider === 'ollama' || c.provider === 'custom' || local;
    return { base: base, model: (prov && c.model) ? String(c.model) : 'llama3.1' };
  }
  function modelFromUI() { var inp = $('od-rag-model'); return (inp && String(inp.value || '').trim()) || localConfig().model || 'llama3.1'; }
  function collectDocs() {
    var docs = [], seen = {};
    function add(d) { if (!d || !d.text || !String(d.text).trim() || seen[d.id]) return; seen[d.id] = 1; d.text = String(d.text).trim().slice(0, 1400); docs.push(d); }
    var cases = arr(read(CK, { cases: [] }).cases);
    cases.forEach(function (c) {
      if (!c || !c.id) return; var title = String(c.title || c.titleKey || c.id);
      var summary = [c.summary || '', (c.tags || []).join(', ')].filter(Boolean).join(' · ');
      if (summary.trim()) add({ id: 'case:' + c.id + ':summary', kind: 'case', title: title + ' · summary', caseId: c.id, caseTitle: title, ref: 'case', text: summary });
      arr(c.notes).forEach(function (n, i) { var txt = typeof n === 'string' ? n : (n && (n.text || n.note || n.description) || ''); if (txt.trim()) add({ id: 'case:' + c.id + ':note:' + i, kind: 'note', title: 'Note · ' + title, caseId: c.id, caseTitle: title, ref: 'case', text: txt }); });
      arr(c.findings).forEach(function (f, i) { if (!f) return; var txt = [f.title || '', f.value || '', f.description || '', f.source || '', f.confidence ? 'confidence: ' + f.confidence : '', f.status ? 'status: ' + f.status : '', (f.tags || []).join(', ')].filter(Boolean).join(' · '); if (txt.trim()) add({ id: 'case:' + c.id + ':finding:' + (f.id || i), kind: 'finding', title: String(f.title || f.value || 'Finding'), caseId: c.id, caseTitle: title, ref: 'case', url: /^https?:\/\//i.test(f.url || '') ? f.url : (/^https?:\/\//i.test(f.source || '') ? f.source : ''), text: txt }); });
    });
    arr(read(EVK, { items: [] }).items).forEach(function (x, i) {
      if (!x) return; var txt = [x.text || '', x.url || '', x.tool || ''].filter(Boolean).join('\n'); if (!txt.trim()) return;
      add({ id: 'evidence:' + (x.id || i), kind: 'evidence', title: String(x.title || x.tool || 'Evidence'), caseId: x.caseId || null, caseTitle: x.caseId ? (function () { var c = cases.find(function (cc) { return cc.id === x.caseId; }); return c ? String(c.title || c.id) : x.caseId; })() : '', ref: 'evidence', url: x.url || '', sha256: x.sha256 || '', text: txt, capturedAt: x.capturedAt || '' });
    });
    return docs.slice(0, 140);
  }
  async function embedTexts(texts, model, base) {
    if (!texts || !texts.length) return null;
    try {
      var res = await fetch(base + '/api/embed', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: model, input: texts }) });
      if (res.ok) {
        var j = await res.json();
        if (j && Array.isArray(j.embeddings) && j.embeddings.length === texts.length && j.embeddings.every(function (v) { return Array.isArray(v) && v.length; })) return j.embeddings;
      }
    } catch (e) {}
    if (texts.length <= 32) {
      try {
        var out = [];
        for (var i = 0; i < texts.length; i++) {
          var r = await fetch(base + '/api/embeddings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: model, prompt: texts[i] }) });
          if (!r.ok) return null;
          var d = await r.json();
          if (!d || !Array.isArray(d.embedding) || !d.embedding.length) return null;
          out.push(d.embedding);
        }
        return out;
      } catch (e2) {}
    }
    return null;
  }
  function cosine(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || !a.length || !b.length) return -1;
    var n = Math.min(a.length, b.length), dot = 0, na = 0, nb = 0;
    for (var i = 0; i < n; i++) { var x = Number(a[i]) || 0, y = Number(b[i]) || 0; dot += x * y; na += x * x; nb += y * y; }
    if (!na || !nb) return -1;
    return dot / (Math.sqrt(na) * Math.sqrt(nb));
  }
  function indexStats(idx) {
    var counts = {}; (idx.docs || []).forEach(function (d) { counts[d.kind] = (counts[d.kind] || 0) + 1; });
    return Object.keys(counts).map(function (k) { return counts[k] + ' ' + k + (counts[k] === 1 ? '' : 's'); }).join(' · ');
  }
  function updateIndexStatus(idx) {
    if (!idx || !idx.docs || !idx.docs.length) { setStatus('od-rag-index-status', 'No local index yet.'); return; }
    setStatus('od-rag-index-status', 'Indexed ' + idx.docs.length + ' local documents (' + indexStats(idx) + ') · ' + idx.mode + ' · model ' + idx.model + ' · ' + String(idx.createdAt || '').slice(0, 19).replace('T', ' ') + ' UTC');
  }
  window.odRagBuild = async function odRagBuild() {
    var btn = $('od-rag-build'); var model = modelFromUI(), base = localConfig().base;
    var docs = collectDocs();
    if (!docs.length) { setStatus('od-rag-index-status', 'No cases, findings, notes or evidence to index yet.', true); return null; }
    setStatus('od-rag-index-status', 'Building local index for ' + docs.length + ' documents using ' + model + ' at ' + base + '…');
    if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, true, 'Building…'); else btn.disabled = true; }
    try {
      var vecs = await embedTexts(docs.map(function (d) { return d.title + '\n' + d.text; }), model, base);
      var mode = vecs && vecs.length === docs.length ? 'embeddings' : 'lexical';
      if (mode === 'embeddings') {
        var maxDims = Math.max(32, Math.min(512, Math.floor(60000 / Math.max(1, docs.length))));
        docs.forEach(function (d, i) {
          var v = vecs[i]; if (Array.isArray(v) && v.length) { if (v.length > maxDims) v = v.slice(0, maxDims); d.vector = v.map(function (x) { return Math.round((Number(x) || 0) * 1e4) / 1e4; }); }
        });
      }
      var idx = { version: 1, createdAt: nowIso(), model: model, mode: mode, docs: docs };
      try { localStorage.setItem(RAGK, JSON.stringify(idx)); }
      catch (e) { idx.mode = 'lexical'; idx.docs.forEach(function (d) { delete d.vector; }); try { localStorage.setItem(RAGK, JSON.stringify(idx)); } catch (e2) {} }
      window._odRagIndex = idx; updateIndexStatus(idx);
      toast('Local RAG index built: ' + docs.length + ' documents (' + idx.mode + ')', 'success');
      return { docCount: docs.length, mode: idx.mode, model: model, stats: indexStats(idx) };
    } catch (e) {
      setStatus('od-rag-index-status', 'Index build failed: ' + String((e && e.message) || e), true); return null;
    } finally { if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, false); else btn.disabled = false; } }
  };
  window.odRagLoadIndex = function () { var idx = read(RAGK, null); if (idx && Array.isArray(idx.docs) && idx.docs.length) { window._odRagIndex = idx; updateIndexStatus(idx); return idx; } return null; };
  function retrieve(idx, question, qVec) {
    var qt = tokens(question), scored = [];
    (idx.docs || []).forEach(function (d) {
      var score = 0, sim = null;
      if (qVec && Array.isArray(d.vector)) { sim = cosine(d.vector, qVec); score = Math.max(0, sim); }
      if (!qVec || sim === null) {
        var hay = (d.title + ' ' + d.text).toLowerCase(), titleLow = String(d.title || '').toLowerCase();
        score = 0; qt.forEach(function (t) { var n = hay.split(t).length - 1; if (n > 0) score += n + (titleLow.indexOf(t) >= 0 ? 6 : 0); });
        if (!qt.length) score = 0;
      }
      if (score > 0) scored.push({ doc: d, score: score, sim: sim });
    });
    scored.sort(function (a, b) { return b.score - a.score || a.doc.title.localeCompare(b.doc.title); });
    return scored;
  }
  function snippet(text, toks, len) {
    var s = String(text || '').replace(/\s+/g, ' ').trim(), low = s.toLowerCase(), pos = -1;
    (toks || []).some(function (t) { var p = low.indexOf(t); if (p >= 0) { pos = p; return true; } return false; });
    if (pos < 0) return cut(s, len);
    var a = Math.max(0, pos - Math.floor(len * 0.35));
    return (a ? '…' : '') + s.slice(a, a + len) + (s.length > a + len ? '…' : '');
  }
  function answerHtml(answer, top) {
    var safe = esc(answer);
    return safe.replace(/\[(\d+)\]/g, function (m, n) {
      var k = Number(n); if (k >= 1 && k <= top.length) return '<button type="button" class="od-rag-cite" data-od-rag-doc="' + (k - 1) + '" aria-label="Open source ' + k + '">[' + k + ']</button>';
      return m;
    }).replace(/\n/g, '<br>');
  }
  window.odRagAsk = async function odRagAsk(question) {
    var qIn = $('od-rag-question'), q = String(question == null ? (qIn ? qIn.value : '') : question).trim();
    if (!q) { setStatus('od-rag-status', 'Enter a question first.', true); return null; }
    var idx = window._odRagIndex || window.odRagLoadIndex();
    if (!idx || !idx.docs || !idx.docs.length) { setStatus('od-rag-status', 'Build the local index first.', true); return null; }
    var btn = $('od-rag-ask'); if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, true, 'Asking…'); else btn.disabled = true; }
    setStatus('od-rag-status', 'Retrieving local excerpts…');
    try {
      var base = localConfig().base, model = idx.model || modelFromUI();
      var qVec = null, usedMode = idx.mode;
      if (idx.mode === 'embeddings') {
        var qv = await embedTexts([q], model, base);
        if (qv && qv[0]) { qVec = qv[0]; if (qVec.length > 512) qVec = qVec.slice(0, 512); }
        else usedMode = 'lexical (query embedding unavailable)';
      }
      var scored = retrieve(idx, q, qVec), top = scored.slice(0, 5);
      if (!top.length) {
        setStatus('od-rag-status', 'No relevant local case or evidence excerpts matched this question.', true);
        if ($('od-rag-result')) $('od-rag-result').innerHTML = '<div class="od-rag-empty">No relevant excerpts found in the local index. Try different keywords or rebuild the index.</div>';
        window._odRagLast = { question: q, answer: '', engine: '', mode: usedMode, docs: [] };
        return null;
      }
      var excerptText = top.map(function (r, i) { var d = r.doc; return '[' + (i + 1) + '] ' + d.title + ' (' + d.kind + (d.caseTitle ? ', case: ' + d.caseTitle : '') + ')\n' + String(d.text).slice(0, 700); }).join('\n\n');
      setStatus('od-rag-status', 'Asking local model ' + model + ' with ' + top.length + ' cited excerpt' + (top.length === 1 ? '' : 's') + '…');
      var answer = '', engine = 'extractive';
      try {
        var r = await fetch(base + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: model, stream: false, messages: [{ role: 'system', content: 'You are a local OSINT assistant. Answer only from the provided local case and evidence excerpts. Cite sources inline as [1], [2], ...; separate facts from inference and say when the excerpts are insufficient.' }, { role: 'user', content: 'Question: ' + q + '\n\nLocal excerpts:\n' + excerptText }] }) });
        if (r.ok) { var j = await r.json(); var a = (j && j.message && j.message.content) || (j && j.response) || ''; if (String(a).trim()) { answer = String(a).trim(); engine = 'ollama'; } }
      } catch (e) {}
      if (!answer) {
        engine = 'extractive';
        answer = 'Local extractive answer (Ollama chat unavailable):\n' + top.slice(0, 3).map(function (r, i) { return '[' + (i + 1) + '] ' + r.doc.title + ' — ' + snippet(r.doc.text, tokens(q), 190); }).join('\n');
      }
      window._odRagLast = { question: q, answer: answer, engine: engine, mode: usedMode, model: model, docs: top.map(function (r) { return { id: r.doc.id, kind: r.doc.kind, title: r.doc.title, caseId: r.doc.caseId, caseTitle: r.doc.caseTitle, ref: r.doc.ref, url: r.doc.url || '', sha256: r.doc.sha256 || '', text: r.doc.text, score: r.score, sim: r.sim }; }) };
      var sourcesHtml = top.map(function (r, i) {
        var d = r.doc;
        return '<div class="od-rag-src" data-od-rag-src="' + i + '"><button type="button" class="od-rag-src-btn" data-od-rag-doc="' + i + '"><span class="od-rag-num">[' + (i + 1) + ']</span> <strong>' + esc(d.title) + '</strong></button><span class="od-rag-kind">' + esc(d.kind) + '</span>' + (d.caseTitle ? '<span class="od-rag-case"> · ' + esc(d.caseTitle) + '</span>' : '') + '<p>' + esc(snippet(d.text, tokens(q), 210)) + '</p></div>';
      }).join('');
      $('od-rag-result').innerHTML = '<div class="od-rag-answer-head"><span class="od-rag-badge">' + (engine === 'ollama' ? 'Local Ollama' : 'Local extractive') + '</span><span class="od-rag-badge">' + esc(usedMode) + ' retrieval</span><span class="od-rag-badge">' + top.length + ' source' + (top.length === 1 ? '' : 's') + '</span></div>' +
        '<div class="od-rag-answer">' + answerHtml(answer, top) + '</div><div class="od-rag-sources"><h4>Sources (' + top.length + ')</h4>' + sourcesHtml + '</div>';
      setStatus('od-rag-status', 'Answered from ' + top.length + ' local excerpt' + (top.length === 1 ? '' : 's') + ' via ' + (engine === 'ollama' ? 'local Ollama' : 'extractive fallback') + ' · citations are clickable.');
      toast('Local RAG answer ready (' + top.length + ' cited sources)', 'success');
      return window._odRagLast;
    } catch (e) {
      setStatus('od-rag-status', 'RAG query failed: ' + String((e && e.message) || e), true); return null;
    } finally { if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, false); else btn.disabled = false; } }
  };
  window.odRagState = function () { return { index: window._odRagIndex || read(RAGK, null), last: window._odRagLast || null }; };
  function openDoc(doc) {
    if (!doc) return;
    if (doc.caseId && typeof window.huginCaseSetActive === 'function') { try { window.huginCaseSetActive(doc.caseId); } catch (e) {} }
    if (doc.kind === 'evidence' && typeof window.odOpenTool === 'function') { try { if (window.odOpenTool('od-ev-card', {})) return; } catch (e) {} }
    var li = document.querySelector('li[data-case-tab]') || document.querySelector('#tab-list li[onclick*="case-tab"]'); if (li) li.click();
  }
  function wire() {
    var base = localConfig(); var m = $('od-rag-model'); if (m) m.value = modelFromUI();
    var b = $('od-rag-build'); if (b) b.addEventListener('click', window.odRagBuild);
    var a = $('od-rag-ask'); if (a) a.addEventListener('click', function () { window.odRagAsk(); });
    var q = $('od-rag-question'); if (q) q.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); window.odRagAsk(); } });
    var res = $('od-rag-result'); if (res) res.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest('[data-od-rag-doc]') : null; if (!t) return;
      var idx = Number(t.getAttribute('data-od-rag-doc')), last = window._odRagLast; if (last && last.docs && last.docs[idx]) openDoc(last.docs[idx]);
    });
    window.odRagLoadIndex();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
