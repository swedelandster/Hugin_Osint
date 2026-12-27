/* v9.733: Local automation rules - condition + actions (trace, graph, case, note), manual run, run log. */
(function () {
  'use strict';
  var M = window.odMega;
  if (!M) return;
  var RULE_KEY = 'hugin_automation_v1', LOG_KEY = 'hugin_automation_log_v1';
  var $ = M.$, esc = M.esc;

  function rulesStore() { var d = M.read(RULE_KEY, null); if (!d || !Array.isArray(d.rules)) return { version: 1, rules: [defaultRule()] }; return d; }
  function defaultRule() { return { id: 'rule_default_trace', name: 'Trace wallets & domains', trigger: 'manual', condition: 'type:wallet|domain', actions: ['trace', 'to_graph', 'to_note'], enabled: true, createdAt: M.nowIso() }; }
  function saveRules(d) { M.write(RULE_KEY, d); }
  function logStore() { var d = M.read(LOG_KEY, { items: [] }); return Array.isArray(d.items) ? d.items : []; }
  function saveLog(items) { M.write(LOG_KEY, { items: items.slice(0, 120) }); }
  function addLog(entry) { var items = logStore(); items.unshift(entry); saveLog(items); renderLog(); }
  function parseCondition(cond) {
    var tokens = String(cond || '').trim().split(/\s+/).filter(Boolean);
    return tokens.map(function (t) {
      if (/^type:/i.test(t)) return { kind: 'type', values: t.slice(5).toLowerCase().split('|').filter(Boolean) };
      if (/^keyword:/i.test(t)) return { kind: 'keyword', value: t.slice(8).toLowerCase() };
      return { kind: 'text', value: t.toLowerCase() };
    });
  }
  function matchCondition(item, cond) {
    var tokens = parseCondition(cond);
    if (!tokens.length) return true;
    var txt = [item.seed, item.title, item.text, item.value, item.caseTitle].filter(Boolean).join(' ').toLowerCase();
    return tokens.every(function (t) {
      if (t.kind === 'type') return t.values.indexOf(String(item.type || '').toLowerCase()) >= 0;
      if (t.kind === 'keyword') return txt.indexOf(t.value) >= 0;
      return txt.indexOf(t.value) >= 0;
    });
  }
  function addRule(data) {
    data = data || {};
    var name = String(data.name || (($('od-auto-name') || {}).value || '')).trim().slice(0, 100);
    if (!name) { M.status('od-auto-status', 'Enter a rule name.', true); return null; }
    var trigger = String(data.trigger || (($('od-auto-trigger') || {}).value || 'manual'));
    var condition = String(data.condition != null ? data.condition : (($('od-auto-cond') || {}).value || '')).trim();
    var actions = Array.isArray(data.actions) ? data.actions : [];
    if (!actions.length) {
      ['trace', 'to_graph', 'to_case', 'to_note'].forEach(function (a) { var cb = $('od-auto-act-' + a); if (cb && cb.checked) actions.push(a); });
    }
    if (!actions.length) actions = ['trace'];
    var rule = { id: M.uid('rule'), name: name, trigger: trigger, condition: condition, actions: actions, enabled: true, createdAt: M.nowIso() };
    var d = rulesStore(); d.rules.unshift(rule); saveRules(d); renderRules();
    M.status('od-auto-status', 'Rule "' + name + '" added.', false);
    ["od-auto-name", "od-auto-cond"].forEach(function (id) { var e = $(id); if (e) e.value = ''; });
    return rule;
  }
  function toggleRule(id) { var d = rulesStore(); var r = d.rules.find(function (x) { return x.id === id; }); if (!r) return false; r.enabled = !r.enabled; saveRules(d); renderRules(); return r.enabled; }
  function deleteRule(id) { var d = rulesStore(); var n = d.rules.length; d.rules = d.rules.filter(function (x) { return x.id !== id; }); saveRules(d); renderRules(); return d.rules.length !== n; }
  function candidates(opts) {
    if (opts && Array.isArray(opts.items)) return opts.items.map(function (x) { var d = M.detectType(x.seed || x.value || x.title || ''); return Object.assign({ type: d.type, text: [x.title, x.summary, x.text].filter(Boolean).join(' ') }, x); });
    var out = [];
    M.readCases().forEach(function (c) {
      (c.findings || []).forEach(function (f) {
        var seed = String(f.value || f.title || '').trim(); if (!seed) return;
        var d = M.detectType(seed);
        out.push({ seed: seed, type: d.type, title: f.title || '', text: [f.title, f.value, f.description, f.source, f.tags && f.tags.join(' ')].join(' '), caseId: c.id, caseTitle: M.caseTitle(c) });
      });
    });
    return out;
  }
  async function run(trigger, opts) {
    trigger = trigger || 'manual';
    var d = rulesStore();
    var active = d.rules.filter(function (r) { return r.enabled && (r.trigger === trigger || (trigger === 'manual' && r.trigger === 'manual')); });
    if (!active.length) { M.status('od-auto-status', 'No enabled rules for trigger "' + trigger + '".', true); return { rules: 0, matched: 0, actions: 0 }; }
    var items = candidates(opts);
    var seen = {}, matched = 0, actionCount = 0, results = [];
    for (var i = 0; i < active.length; i++) {
      var r = active[i];
      for (var j = 0; j < items.length; j++) {
        var it = items[j];
        if (!matchCondition(it, r.condition)) continue;
        var key = r.id + '|' + it.seed.toLowerCase(); if (seen[key]) continue; seen[key] = 1;
        matched++;
        var trace = null, did = [];
        if (r.actions.indexOf('trace') >= 0 || r.actions.indexOf('to_graph') >= 0 || r.actions.indexOf('to_case') >= 0) {
          try { trace = await window.odTraceRun(it.seed, { silent: true }); } catch (e) {}
        }
        if (r.actions.indexOf('trace') >= 0 && trace) did.push('trace');
        if (r.actions.indexOf('to_graph') >= 0 && trace) {
          var nodes = [{ name: trace.seed, type: trace.type === 'domain' ? 'domain' : trace.type, notes: 'Automation: ' + r.name }];
          trace.derived.forEach(function (dn) { nodes.push({ name: dn.name, type: dn.type, notes: 'Automation: ' + r.name }); });
          var edges = trace.derived.map(function (dn) { return { from: trace.seed, to: dn.name, label: 'pivot', source: 'Automation', confidence: 'medium' }; });
          var g = M.addGraph(nodes, edges); did.push('graph+' + g.nodes + '/' + g.edges);
        }
        if (r.actions.indexOf('to_case') >= 0 && trace) {
          try { var sc = await window.odTraceSendCase(trace); if (sc) did.push('case'); } catch (e) {}
        }
        if (r.actions.indexOf('to_note') >= 0) {
          try { if (window.huginCaseNoteAdd) { window.huginCaseNoteAdd('Automation "' + r.name + '" matched ' + it.seed + (it.caseTitle ? ' in ' + it.caseTitle : '') + '.'); did.push('note'); } } catch (e) {}
        }
        actionCount += did.length;
        var entry = { at: M.nowIso(), rule: r.name, seed: it.seed, type: it.type, actions: did, caseTitle: it.caseTitle || '', ok: true };
        results.push(entry); addLog(entry);
      }
    }
    M.status('od-auto-status', 'Automation: ' + active.length + ' rule(s) · ' + matched + ' match(es) · ' + actionCount + ' action(s).', false);
    M.toast('Automation run finished', 'success');
    return { rules: active.length, matched: matched, actions: actionCount, results: results };
  }
  function renderRules() {
    var box = $('od-auto-rules'); if (!box) return;
    var rules = rulesStore().rules;
    if (!rules.length) { box.innerHTML = '<div class="od-mega-note">No automation rules yet.</div>'; return; }
    box.innerHTML = '<div class="od-mega-list">' + rules.map(function (r) {
      return '<div class="od-mega-row"><strong>' + esc(r.name) + '</strong> <span class="od-mega-chip">' + esc(r.trigger) + '</span> <span class="od-mega-chip ' + (r.enabled ? 'ok' : 'flag') + '">' + (r.enabled ? 'enabled' : 'paused') + '</span>' +
        '<div class="meta">Condition: <code>' + esc(r.condition || 'any') + '</code> · Actions: ' + esc((r.actions || []).join(', ')) + '</div>' +
        '<div class="od-mega-btns" style="margin-top:5px"><button type="button" class="od-mega-btn" data-auto-toggle="' + esc(r.id) + '">' + (r.enabled ? 'Pause' : 'Enable') + '</button><button type="button" class="od-mega-btn danger" data-auto-del="' + esc(r.id) + '">Delete</button></div></div>';
    }).join('') + '</div>';
    box.querySelectorAll('[data-auto-toggle]').forEach(function (b) { b.addEventListener('click', function () { toggleRule(b.getAttribute('data-auto-toggle')); }); });
    box.querySelectorAll('[data-auto-del]').forEach(function (b) { b.addEventListener('click', function () { deleteRule(b.getAttribute('data-auto-del')); }); });
  }
  function renderLog() {
    var el = $('od-auto-log'); if (!el) return;
    var items = logStore();
    if (!items.length) { el.textContent = 'No automation runs yet.'; return; }
    el.textContent = items.slice(0, 40).map(function (e) { return e.at + ' · ' + e.rule + ' · ' + e.seed + ' · ' + (e.actions || []).join(', ') + (e.caseTitle ? ' · ' + e.caseTitle : ''); }).join('\n');
  }
  function init() {
    var card = M.addCard('ai-tab', {
      id: 'od-auto-card', title: 'Local automation rules', badge: 'PLAYBOOK ENGINE',
      sub: 'Condition + actions, fully local and approval-friendly: match findings by type or keyword, then trace, add to graph, save to case or append a note.',
      html: '<div class="od-mega-grid3"><div class="od-mega-field"><label for="od-auto-name">Rule name</label><input id="od-auto-name" type="text" placeholder="Trace wallets & domains" /></div><div class="od-mega-field"><label for="od-auto-trigger">Trigger</label><select id="od-auto-trigger"><option value="manual">Manual run</option><option value="case_update">Case update</option><option value="watch_hit">Geo watch hit</option><option value="inbox_item">Inbox item</option></select></div><div class="od-mega-field"><label for="od-auto-cond">Condition</label><input id="od-auto-cond" type="text" placeholder="type:wallet|domain keyword:transfer" /></div></div>' +
        '<div class="od-mega-inline"><label><input type="checkbox" id="od-auto-act-trace" checked /> Trace</label><label><input type="checkbox" id="od-auto-act-to_graph" checked /> Add to graph</label><label><input type="checkbox" id="od-auto-act-to_case" /> Send to case</label><label><input type="checkbox" id="od-auto-act-to_note" checked /> Append note</label></div>' +
        '<div class="od-mega-btns"><button type="button" class="od-mega-btn primary" id="od-auto-add">Add rule</button><button type="button" class="od-mega-btn" id="od-auto-run">Run enabled rules now</button></div>' +
        '<div class="od-mega-status" id="od-auto-status" role="status" aria-live="polite">Rules run only when you press the button. Conditions: type:wallet|domain, keyword:money, or plain text.</div>' +
        '<div id="od-auto-rules" class="od-mega-list"></div><div class="od-mega-lbl">Run log</div><pre id="od-auto-log" class="od-mega-log">No automation runs yet.</pre>'
    });
    if (!card) return;
    $('od-auto-add').addEventListener('click', function () { addRule(); });
    $('od-auto-run').addEventListener('click', function () { run('manual'); });
    renderRules(); renderLog();
  }
  window.odAutomationAdd = addRule;
  window.odAutomationToggle = toggleRule;
  window.odAutomationDelete = deleteRule;
  window.odAutomationRun = run;
  window.odAutomationLog = logStore;
  window.odAutomationState = function () { return { rules: rulesStore().rules, log: logStore() }; };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
})();
