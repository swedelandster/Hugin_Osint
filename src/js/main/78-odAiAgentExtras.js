/* v9.722: AI Agent extras - extra OSINT tools (watch, recipe/matrix, inbox/evidence search, case timeline) + provider fallback/local-only mode. */
(function () {
  'use strict';
  var MK = 'hugin_agent_mode_v1', WK = 'od_watchlist_v1', CK = 'hugin_case_management_v1', LK = 'hugin_invest_link_v1', EVK = 'hugin_evidence_library_v1';
  var PROVIDERS = {
    deepseek: { base: 'https://api.deepseek.com', model: 'deepseek-chat', keyId: 'api-key-deepseek', label: 'DeepSeek' },
    openai: { base: 'https://api.openai.com/v1', model: 'gpt-4o-mini', keyId: 'api-key-openai', label: 'OpenAI' },
    anthropic: { base: 'https://api.anthropic.com/v1', model: 'claude-sonnet-4-5', keyId: 'api-key-anthropic', label: 'Anthropic' },
    openrouter: { base: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini', keyId: 'api-key-openrouter', label: 'OpenRouter' },
    groq: { base: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile', keyId: 'api-key-groq', label: 'Groq' },
    ollama: { base: 'http://127.0.0.1:11434/v1', model: 'llama3.1', keyId: '', label: 'Ollama (local)' }
  };
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function setStatus(id, msg, bad) { var el = $(id); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function cut(s, n) { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function nowIso() { return new Date().toISOString(); }
  function activeCaseId() { try { var l = read(LK, {}); if (l && l.caseId) return String(l.caseId); var a = localStorage.getItem('od-case-active'); if (a) return String(a); } catch (e) {} return ''; }
  function cases() { var d = read(CK, { cases: [] }); return Array.isArray(d.cases) ? d.cases.filter(function (c) { return c && c.id; }) : []; }
  function caseTitle(c) { return String((c && (c.title || c.id)) || 'Case'); }

  /* ===== Extra tools ===== */
  function watchAdd(args) {
    args = args || {};
    var query = String(args.query || args.dork || '').trim(); if (!query) throw new Error('query required');
    var engine = String(args.engine || args.url || 'google').trim() || 'google', iv = args.interval == null ? 60 : Number(args.interval);
    if (!isFinite(iv) || iv < 0) iv = 60;
    var list = read(WK, []); if (!Array.isArray(list)) list = [];
    if (list.some(function (w) { return w && w.query === query && (w.engine || '') === engine; })) throw new Error('watch already exists for this query and engine');
    var watch = { id: 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), query: query, engine: engine, interval: iv, notify: args.notify !== false, webhook: String(args.webhook || ''), caseId: String(args.caseId || ''), nextAt: Date.now(), lastHash: '', state: '', lastRun: 0, source: 'AI Agent', createdAt: nowIso() };
    list.unshift(watch); write(WK, list.slice(0, 100));
    try { if (typeof window.odWatchRender === 'function') window.odWatchRender(); } catch (e) {}
    try { if (window.odOverviewRefresh) window.odOverviewRefresh(); } catch (e2) {}
    return { ok: true, added: true, watch: watch };
  }
  function runRecipe(args) {
    args = args || {};
    var list = (typeof window.odRecipesList === 'function') ? window.odRecipesList() : [];
    if (!Array.isArray(list) || !list.length) throw new Error('no dork recipes saved');
    var ref = String(args.recipe || args.recipeId || args.name || '').toLowerCase().trim();
    var recipe = list.filter(function (r) { return r && (String(r.id).toLowerCase() === ref || String(r.name).toLowerCase() === ref || (ref && String(r.name).toLowerCase().indexOf(ref) >= 0)); })[0];
    if (!recipe) throw new Error('recipe not found: ' + (args.recipe || args.recipeId || ''));
    var targets = [];
    if (Array.isArray(args.targets)) targets = args.targets; else if (typeof args.targets === 'string') targets = args.targets.split(/[\s,;\n]+/); else if (args.target) targets = [args.target]; else if (args.site) targets = [args.site];
    targets = targets.map(function (t) { return String(t || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, ''); }).filter(Boolean);
    if (!targets.length) throw new Error('at least one target/site required');
    if (targets.length > 50) throw new Error('too many targets (max 50)');
    var siteInp = $('dork-site'), out = $('dork-output'), results = [];
    targets.forEach(function (t) {
      if (typeof window.odRecipesApply === 'function') { try { window.odRecipesApply(recipe.id, true); } catch (e) {} }
      if (siteInp) siteInp.value = t;
      if (typeof window.updateDork === 'function') { try { window.updateDork(); } catch (e2) {} }
      var dork = out && out.hasAttribute('data-active') ? String(out.textContent || '').trim().split('\n')[0] : '';
      if (!dork) dork = 'site:' + t;
      var url = '';
      try { url = (typeof window.buildEngineUrl === 'function') ? window.buildEngineUrl(recipe.engine || 'google', dork) : ('https://www.google.com/search?q=' + encodeURIComponent(dork)); } catch (e3) { url = 'https://www.google.com/search?q=' + encodeURIComponent(dork); }
      results.push({ target: t, dork: dork, engine: recipe.engine || 'google', url: url });
    });
    var res = { ok: true, recipe: { id: recipe.id, name: recipe.name, engine: recipe.engine || 'google' }, targets: targets, count: results.length, results: results };
    window._odAgentRecipeLast = res;
    return res;
  }
  function searchInboxEvidence(args) {
    args = args || {};
    var q = String(args.query || '').trim().toLowerCase(); if (!q) throw new Error('query required');
    var terms = q.split(/\s+/).filter(Boolean), limit = Math.max(1, Math.min(50, Number(args.limit) || 20)), out = [], seen = {};
    function match(text) { var low = String(text || '').toLowerCase(); return terms.every(function (t) { return low.indexOf(t) >= 0; }); }
    function push(item) { var key = item.source + '|' + item.title + '|' + item.caseId + '|' + item.at; if (seen[key]) return; seen[key] = 1; out.push(item); }
    var evs = read(EVK, { items: [] }).items || [];
    evs.forEach(function (e) {
      if (!e) return; var hay = [e.title, e.tool, e.text, e.url, (e.tags || []).join(' ')].join(' ');
      if (!match(hay)) return; var cid = e.caseId || ''; var c = cases().filter(function (x) { return x.id === cid; })[0];
      push({ source: 'evidence', kind: 'evidence', title: String(e.title || e.tool || 'Evidence'), snippet: cut(e.text || '', 260), caseId: cid, caseTitle: c ? caseTitle(c) : '', tool: e.tool || '', at: e.capturedAt || '', url: e.url || '' });
    });
    cases().forEach(function (c) {
      (Array.isArray(c.comments) ? c.comments : []).forEach(function (cm) {
        if (!cm) return; var hay = [cm.text, cm.authorName, cm.targetTitle, cm.author, caseTitle(c)].join(' ');
        if (!match(hay)) return; push({ source: 'inbox', kind: 'comment', title: String(cm.authorName || cm.author || 'Comment') + ' on ' + caseTitle(c), snippet: cut(cm.text || '', 260), caseId: c.id, caseTitle: caseTitle(c), at: cm.at || cm.createdAt || cm.updatedAt || '', targetTitle: cm.targetTitle || '' });
      });
      (Array.isArray(c.tasks) ? c.tasks : []).forEach(function (t) {
        if (!t) return; var hay = [t.title, t.detail, t.status, caseTitle(c)].join(' '); if (!match(hay)) return;
        push({ source: 'inbox', kind: 'task', title: String(t.title || 'Task') + ' · ' + caseTitle(c), snippet: cut(t.detail || t.status || '', 260), caseId: c.id, caseTitle: caseTitle(c), at: t.createdAt || t.due || '' });
      });
    });
    var collab = read('hugin_collab_inbox_v1', []); if (Array.isArray(collab)) collab.forEach(function (m) { if (m && match([m.text || m.title || m.body || '', m.author || m.authorName || ''].join(' '))) push({ source: 'inbox', kind: 'collab', title: String(m.title || m.authorName || m.author || 'Inbox message'), snippet: cut(m.text || m.body || '', 260), caseId: m.caseId || '', caseTitle: '', at: m.at || m.createdAt || '' }); });
    out.sort(function (a, b) { return String(b.at || '') < String(a.at || '') ? -1 : 1; });
    return { ok: true, query: args.query, total: out.length, results: out.slice(0, limit) };
  }
  function caseTimeline(args) {
    args = args || {};
    var list = cases(), id = String(args.caseId || '').trim(), ref = String(args.case || args.title || '').toLowerCase().trim();
    var c = id ? list.filter(function (x) { return x.id === id; })[0] : (ref ? list.filter(function (x) { return caseTitle(x).toLowerCase().indexOf(ref) >= 0; })[0] : null);
    if (!c) c = list.filter(function (x) { return x.id === activeCaseId(); })[0] || list[0];
    if (!c) return { ok: false, caseId: null, title: '', count: 0, events: [], note: 'no case found' };
    var evs = [];
    function add(at, kind, text, refId) { var t = at ? Date.parse(at) : NaN; if (!isFinite(t)) t = 0; evs.push({ at: at || '', time: t, kind: kind, text: String(text || ''), ref: refId || '' }); }
    (Array.isArray(c.findings) ? c.findings : []).forEach(function (f) { if (!f) return; add(f.createdAt || f.addedAt, 'finding', 'Finding: ' + (f.title || f.value || 'Finding') + (f.status ? ' (' + f.status + ')' : '') + (f.confidence ? ' · ' + f.confidence + ' confidence' : ''), f.id || ''); if (f.review && f.review.reviewedAt) add(f.review.reviewedAt, 'review', 'Review: ' + (f.title || 'Finding') + ' → ' + (f.review.status || f.status || '') + (f.review.reviewer ? ' by ' + f.review.reviewer : '') + (f.review.rejectionReason ? ' · ' + f.review.rejectionReason : ''), f.id || ''); });
    (Array.isArray(c.notes) ? c.notes : []).forEach(function (n) { if (!n) return; add(n.createdAt || n.addedAt, 'note', 'Note: ' + cut(typeof n === 'string' ? n : (n.text || ''), 180), n.id || ''); });
    (Array.isArray(c.links) ? c.links : []).forEach(function (l) { if (!l) return; add(l.createdAt || l.addedAt, 'source', 'Source linked: ' + (l.title || l.url || 'source') + (l.url ? ' — ' + l.url : ''), ''); });
    (Array.isArray(c.comments) ? c.comments : []).forEach(function (cm) { if (!cm) return; add(cm.at || cm.createdAt, 'comment', 'Comment by ' + (cm.authorName || cm.author || 'Member') + ': ' + cut(cm.text || '', 180), cm.id || ''); });
    (Array.isArray(c.custody) ? c.custody : []).forEach(function (cu) { if (!cu) return; add(cu.ts || cu.at, 'custody', 'Custody #' + (cu.seq != null ? cu.seq : '?') + ' · ' + (cu.action || 'event') + (cu.detail ? ' · ' + cu.detail : ''), ''); });
    (read(EVK, { items: [] }).items || []).forEach(function (e) { if (e && e.caseId === c.id) add(e.capturedAt, 'evidence', 'Evidence captured: ' + (e.title || e.tool || 'Evidence') + (e.tool ? ' (' + e.tool + ')' : ''), e.id || ''); });
    evs.sort(function (a, b) { return a.time - b.time || a.kind.localeCompare(b.kind); });
    return { ok: true, caseId: c.id, title: caseTitle(c), count: evs.length, events: evs.slice(0, 200) };
  }

  /* ===== Provider fallback / local-only ===== */
  function modeCfg() { var c = read(MK, {}); return { localOnly: !!c.localOnly, fallback: Array.isArray(c.fallback) ? c.fallback.filter(function (p) { return PROVIDERS[p]; }) : (typeof c.fallback === 'string' ? c.fallback.split(/[\s,>]+/).filter(function (p) { return PROVIDERS[p]; }) : []), localModel: String(c.localModel || 'llama3.1') }; }
  function providerPlan(opts) {
    opts = opts || {}; var cfg = modeCfg();
    if (cfg.localOnly) return [{ provider: 'ollama', base: PROVIDERS.ollama.base, model: cfg.localModel || 'llama3.1', keyId: '', needsKey: false, localOnly: true, label: 'Ollama (local)' }];
    if (cfg.fallback.length) return cfg.fallback.map(function (id) { var d = PROVIDERS[id] || PROVIDERS.ollama; return { provider: id, base: d.base, model: d.model, keyId: d.keyId || '', needsKey: !!d.keyId, label: d.label, useEntered: id === opts.provider && opts.base ? false : false, customBase: id === opts.provider && opts.base ? opts.base : '', customModel: id === opts.provider && opts.model ? opts.model : '' }; });
    var cur = String(opts.provider || 'deepseek'); var d = PROVIDERS[cur] || PROVIDERS.deepseek;
    return [{ provider: cur, base: opts.base || d.base, model: opts.model || d.model, keyId: d.keyId || '', needsKey: !!d.keyId, label: d.label, useEntered: true }];
  }
  function saveMode(cfgArg) {
    var localEl = $('od-agent-local-only'), fbEl = $('od-agent-fallback'), lmEl = $('od-agent-local-model');
    var cfg = cfgArg || { localOnly: localEl ? !!localEl.checked : false, fallback: String(fbEl ? fbEl.value : '').split(/[\s,>]+/).map(function (s) { return s.trim().toLowerCase(); }).filter(function (p) { return PROVIDERS[p]; }), localModel: String(lmEl ? lmEl.value : '').trim() || 'llama3.1' };
    cfg = { localOnly: !!cfg.localOnly, fallback: (Array.isArray(cfg.fallback) ? cfg.fallback : []).filter(function (p) { return PROVIDERS[p]; }), localModel: String(cfg.localModel || 'llama3.1') };
    write(MK, cfg);
    if (localEl) localEl.checked = cfg.localOnly; if (fbEl) fbEl.value = cfg.fallback.join(', '); if (lmEl) lmEl.value = cfg.localModel;
    renderPlan();
    setStatus('od-agent-mode-status', cfg.localOnly ? 'Local-only mode ON: all AI Agent calls are locked to Ollama at 127.0.0.1:11434.' : ('Provider mode: ' + (cfg.fallback.length ? 'fallback order ' + cfg.fallback.join(' → ') : 'use the provider selected above')));
    return cfg;
  }
  function renderPlan() {
    var box = $('od-agent-mode-plan'); if (!box) return;
    var plan = providerPlan({ provider: ($('ai-provider') || {}).value || 'deepseek', base: ($('ai-endpoint') || {}).value || '', model: ($('ai-model') || {}).value || '' });
    box.innerHTML = plan.map(function (p, i) { return '<div class="od-agm-plan-row"><span>' + (i + 1) + '</span><strong>' + esc(p.label || p.provider) + '</strong><code>' + esc(p.base) + '</code><small>' + esc(p.model) + (p.localOnly ? ' · local only' : '') + '</small></div>'; }).join('');
    var cfg = modeCfg();
    var badge = $('od-agent-mode-badge'); if (badge) { badge.textContent = cfg.localOnly ? 'Local only' : (plan.length > 1 ? plan.length + ' fallbacks' : 'Direct'); badge.className = 'od-agm-badge' + (cfg.localOnly ? ' is-local' : (plan.length > 1 ? ' is-fallback' : '')); }
  }
  function wire() {
    var save = $('od-agent-mode-save'); if (save) save.addEventListener('click', function () { saveMode(); });
    var local = $('od-agent-local-only'); if (local) local.addEventListener('change', function () { saveMode(); });
    var fb = $('od-agent-fallback'); if (fb) fb.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); saveMode(); } });
    var cfg = modeCfg();
    var le = $('od-agent-local-only'); if (le) le.checked = cfg.localOnly;
    var fe = $('od-agent-fallback'); if (fe) fe.value = cfg.fallback.join(', ');
    var lm = $('od-agent-local-model'); if (lm) lm.value = cfg.localModel;
    renderPlan();
  }

  window.odAgentWatchAdd = watchAdd;
  window.odAgentRunRecipe = runRecipe;
  window.odAgentSearchInboxEvidence = searchInboxEvidence;
  window.odAgentCaseTimeline = caseTimeline;
  window.odAgentProviders = function () { return Object.keys(PROVIDERS); };
  window.odAgentModeState = modeCfg;
  window.odAgentProviderPlan = providerPlan;
  window.odAgentModeSave = saveMode;
  window.odAgentModeRender = renderPlan;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
