/* v9.733: Local semantic search - hashed token vectors across cases, evidence, comms, finance, traces; optional local Ollama ask with citations. */
(function () {
  'use strict';
  var M = window.odMega;
  if (!M) return;
  var $ = M.$, esc = M.esc;
  var DIM = 256;
  var STOP = { the: 1, and: 1, for: 1, with: 1, that: 1, this: 1, from: 1, are: 1, was: 1, were: 1, have: 1, has: 1, had: 1, not: 1, but: 1, you: 1, your: 1, into: 1, over: 1, under: 1, about: 1, after: 1, before: 1, they: 1, them: 1, their: 1, there: 1, here: 1, what: 1, when: 1, where: 1, which: 1, who: 1, how: 1, why: 1, all: 1, any: 1, can: 1, will: 1, would: 1, should: 1, could: 1, its: 1, of: 1, to: 1, in: 1, on: 1, at: 1, by: 1, or: 1, as: 1, is: 1, be: 1, an: 1, a: 1 };
  var lastQuery = '', lastResult = null;

  function tokenize(s) { return (String(s || '').toLowerCase().match(/[a-z0-9_@.\/-]{2,}/g) || []).filter(function (t) { return !STOP[t] && t.length <= 48; }); }
  function hash32(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function vectorize(text) {
    var toks = tokenize(text), v = new Float32Array(DIM);
    toks.forEach(function (t, i) {
      var h = hash32(t), idx = h % DIM, sign = (h & 0x100) ? 1 : -1;
      v[idx] += sign * 1.0;
      if (i + 1 < toks.length) { var h2 = hash32(t + '_' + toks[i + 1]), idx2 = h2 % DIM; v[idx2] += (h2 & 0x100 ? 1 : -1) * 0.5; }
    });
    var norm = Math.sqrt(v.reduce(function (a, x) { return a + x * x; }, 0)) || 1;
    for (var j = 0; j < DIM; j++) v[j] /= norm;
    return v;
  }
  function cosine(a, b) { var s = 0; for (var i = 0; i < DIM; i++) s += a[i] * b[i]; return s; }
  function buildDocs() {
    var docs = [], id = 0;
    function add(type, ref, title, text, extra) {
      text = String(text || '').trim(); if (!text) return;
      docs.push(Object.assign({ id: 'doc' + (++id), type: type, ref: String(ref || ''), title: String(title || type).slice(0, 180), text: text.slice(0, 12000) }, extra || {}));
    }
    M.readCases().forEach(function (c) {
      var title = M.caseTitle(c);
      var base = [c.summary || '', (c.notes || []).map(function (n) { return n.text; }).join('\n'), (c.links || []).map(function (l) { return [l.title, l.url].join(' '); }).join('\n')].filter(Boolean).join('\n');
      add('case', c.id, title, title + '\n' + base, { caseId: c.id, caseTitle: title });
      (c.findings || []).forEach(function (f) {
        add('finding', f.id || '', f.title || f.value || 'Finding', [f.title, f.value, f.description, f.source, f.url, (f.tags || []).join(' ')].filter(Boolean).join('\n'), { caseId: c.id, caseTitle: title });
      });
      (c.custody || []).slice(-30).forEach(function (x, i) {
        add('custody', (x && x.id) || (c.id + '_c' + i), 'Custody · ' + title, [x && x.action, x && x.detail, x && x.at].filter(Boolean).join(' '), { caseId: c.id, caseTitle: title });
      });
    });
    M.evidenceList().forEach(function (e) { add('evidence', e.id, e.title || 'Evidence', [e.tool, e.url, e.text, (e.tags || []).join(' ')].filter(Boolean).join('\n'), { caseId: e.caseId || '' }); });
    var comms = M.read('hugin_comms_v1', null);
    if (comms && comms.state) {
      (comms.state.messages || []).slice(0, 600).forEach(function (m, i) { add('comms', 'msg' + i, 'Comms · ' + (m.speaker || 'Unknown'), (m.at ? m.at + ' ' : '') + (m.speaker || '') + ': ' + m.text, {}); });
    }
    var fin = M.read('hugin_finance_v1', null);
    if (fin && fin.result) {
      var r = fin.result;
      var lines = (r.transactions || []).slice(0, 300).map(function (t) { return [t.ts, t.from, '->', t.to, t.amount, t.asset, t.note].join(' '); }).join('\n');
      add('finance', 'ledger', 'Financial ledger', lines + '\n' + (r.flags || []).map(function (f) { return f.text; }).join('\n'), {});
    }
    var traces = M.read('hugin_trace_v1', { items: [] });
    (traces.items || []).slice(0, 50).forEach(function (t) { add('trace', t.id, 'Trace · ' + t.seed, [t.seed, t.label, (t.steps || []).map(function (s) { return s.title + ' ' + s.detail; }).join('\n')].join('\n'), {}); });
    var binder = M.read('hugin_binder_v1', null);
    if (binder && binder.payload) add('binder', binder.payload.caseId, 'Binder · ' + binder.payload.caseTitle, [binder.payload.caseTitle, binder.payload.merkleRoot, (binder.payload.exhibits || []).map(function (x) { return x.id + ' ' + x.kind + ' ' + x.title; }).join('\n')].join('\n'), { caseId: binder.payload.caseId });
    var gs = M.graphState();
    (gs.nodes || []).slice(0, 600).forEach(function (n) { add('graph', n.id, 'Graph · ' + n.name, [n.name, n.type, n.notes].filter(Boolean).join('\n'), {}); });
    docs.forEach(function (d) { d.vec = vectorize(d.title + '\n' + d.text); d.lower = (d.title + '\n' + d.text).toLowerCase(); });
    return docs;
  }
  function snippet(text, q) {
    text = String(text || '').replace(/\s+/g, ' ').trim();
    var terms = tokenize(q), pos = -1;
    for (var i = 0; i < terms.length; i++) { var p = text.toLowerCase().indexOf(terms[i]); if (p >= 0 && (pos < 0 || p < pos)) pos = p; }
    if (pos < 0) pos = 0;
    var start = Math.max(0, pos - 70);
    return (start ? '…' : '') + text.slice(start, start + 300) + (text.length > start + 300 ? '…' : '');
  }
  function search(q, limit) {
    q = String(q || '').trim();
    if (!q) return [];
    var docs = buildDocs(), qv = vectorize(q), terms = tokenize(q), out = [];
    docs.forEach(function (d) {
      var cos = cosine(qv, d.vec);
      var hits = terms.filter(function (t) { return d.lower.indexOf(t) >= 0; }).length;
      var boost = terms.length ? (hits / terms.length) * 0.35 : 0;
      var score = cos * 0.65 + boost;
      if (score > 0.01) out.push({ id: d.id, type: d.type, ref: d.ref, title: d.title, caseId: d.caseId || '', caseTitle: d.caseTitle || '', score: Number(score.toFixed(4)), snippet: snippet(d.text, q), text: d.text });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out.slice(0, limit || 8);
  }
  function extractiveAnswer(q, cites) {
    var terms = tokenize(q), sents = [];
    cites.slice(0, 5).forEach(function (c, ci) {
      var parts = String(c.text || '').split(/(?<=[.!?])\s+|\n+/).map(function (s) { return s.trim(); }).filter(function (s) { return s.length > 15; });
      parts.sort(function (a, b) { var ha = terms.filter(function (t) { return a.toLowerCase().indexOf(t) >= 0; }).length, hb = terms.filter(function (t) { return b.toLowerCase().indexOf(t) >= 0; }).length; return hb - ha; });
      parts.slice(0, 2).forEach(function (s) { sents.push(s.slice(0, 240) + ' [' + (ci + 1) + ']'); });
    });
    if (!sents.length) return 'No matching local records were found for this question.';
    return 'Local extractive answer: ' + sents.slice(0, 5).join(' ');
  }
  async function ask(q, opts) {
    opts = opts || {};
    q = String(q == null ? (($('od-sem-q') || {}).value || '') : q).trim();
    if (!q) { M.status('od-sem-status', 'Enter a question or keywords.', true); return null; }
    lastQuery = q;
    var cites = search(q, 8);
    var res = { query: q, answer: '', mode: 'local', citations: cites };
    if (opts.useOllama || (($('od-sem-ollama') || {}).checked)) {
      var model = String(opts.model || (($('od-sem-model') || {}).value || 'llama3.2')).trim() || 'llama3.2';
      M.status('od-sem-status', 'Asking local Ollama model ' + model + '…', false);
      try {
        var ctrl = new AbortController(), timer = setTimeout(function () { ctrl.abort(); }, 9000);
        var ctx = cites.slice(0, 5).map(function (c, i) { return '[' + (i + 1) + '] (' + c.type + ') ' + c.title + '\n' + String(c.text || '').slice(0, 800); }).join('\n\n');
        var r = await fetch('http://127.0.0.1:11434/api/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal, body: JSON.stringify({ model: model, stream: false, prompt: 'Answer the investigation question using ONLY these local records. Cite [1], [2] etc. If unsure, say so.\n\nQuestion: ' + q + '\n\nRecords:\n' + (ctx || '(none)') }) });
        clearTimeout(timer);
        if (r.ok) { var j = await r.json(); if (j && j.response) { res.answer = String(j.response).trim(); res.mode = 'ollama'; } }
      } catch (e) { res.ollamaError = (e && e.message) || 'unavailable'; }
    }
    if (!res.answer) res.answer = extractiveAnswer(q, cites);
    lastResult = res; render(res);
    M.status('od-sem-status', cites.length + ' citation(s) · ' + res.mode + ' mode' + (res.ollamaError ? ' · Ollama unavailable, used local fallback' : '') + '.', false);
    return res;
  }
  function render(res) {
    var box = $('od-sem-out'); if (!box) return;
    if (!res) { box.innerHTML = '<div class="od-mega-note">No search yet. Ask a question across cases, evidence, comms, finance and traces.</div>'; return; }
    var html = '<div class="od-mega-row"><strong>Answer</strong> <span class="od-mega-chip ' + (res.mode === 'ollama' ? 'ok' : '') + '">' + esc(res.mode) + '</span><div style="margin-top:4px">' + esc(res.answer) + '</div></div>';
    if (res.citations.length) html += '<div class="od-mega-list">' + res.citations.map(function (c, i) {
      return '<div class="od-mega-row"><strong>[' + (i + 1) + '] ' + esc(c.title) + '</strong> <span class="od-mega-chip">' + esc(c.type) + '</span> <span class="meta">score ' + esc(c.score) + (c.caseTitle ? ' · ' + esc(c.caseTitle) : '') + '</span><div class="meta">' + esc(c.snippet) + '</div></div>';
    }).join('') + '</div>';
    box.innerHTML = html;
  }
  function init() {
    var card = M.addCard('ai-tab', {
      id: 'od-sem-card', title: 'Semantic search & local ask', badge: 'CITED ANSWERS',
      sub: 'Search cases, findings, custody, evidence, comms imports, financial ledgers and traces with hashed local vectors. Optional Ollama answer when localhost is available — every answer keeps citations.',
      html: '<div class="od-mega-field"><label for="od-sem-q">Question or keywords</label><input id="od-sem-q" type="text" placeholder="Where does the wallet link to Mekong Placement Ltd?" /></div>' +
        '<div class="od-mega-inline"><label><input type="checkbox" id="od-sem-ollama" /> Use local Ollama (127.0.0.1:11434) if available</label><label for="od-sem-model">Model</label><input id="od-sem-model" type="text" value="llama3.2" style="max-width:150px" /></div>' +
        '<div class="od-mega-btns"><button type="button" class="od-mega-btn primary" id="od-sem-ask">Ask / search locally</button><button type="button" class="od-mega-btn" id="od-sem-copy">Copy answer</button></div>' +
        '<div class="od-mega-status" id="od-sem-status" role="status" aria-live="polite">Index is built on demand from local data; no cloud request is made unless you enable local Ollama.</div>' +
        '<div id="od-sem-out" class="od-mega-list"></div>'
    });
    if (!card) return;
    $('od-sem-ask').addEventListener('click', function () { ask(); });
    $('od-sem-q').addEventListener('keydown', function (e) { if (e.key === 'Enter') ask(); });
    $('od-sem-copy').addEventListener('click', function () { if (lastResult) M.copy(lastResult.answer + '\n\nSources:\n' + lastResult.citations.map(function (c, i) { return '[' + (i + 1) + '] ' + c.title + ' (' + c.type + ')'; }).join('\n'), 'Answer copied'); });
  }
  window.odSemanticTokenize = tokenize;
  window.odSemanticDocs = buildDocs;
  window.odSemanticSearch = search;
  window.odSemanticAsk = ask;
  window.odSemanticState = function () { return lastResult; };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
})();
