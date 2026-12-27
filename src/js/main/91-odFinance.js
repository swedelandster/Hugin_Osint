/* v9.733: Financial tracing - bank/crypto CSV import, fund-flow heuristics, watchdog screening, case + graph export. */
(function () {
  'use strict';
  var M = window.odMega;
  if (!M) return;
  var FIN_KEY = 'hugin_finance_v1';
  var $ = M.$, esc = M.esc;
  var EXAMPLE = [
    'ts,from,to,amount,asset,note',
    '2026-12-01T09:10:00Z,exchange-hot-wallet-01,0x7b2e9c41d8f3a6e0c5b1d9f4a7e2c8b6d3f0a1c9,48200,USDT,deposit batch',
    '2026-12-01T11:25:00Z,0x7b2e9c41d8f3a6e0c5b1d9f4a7e2c8b6d3f0a1c9,0x4a9d77e1b6c0f2a8d5e3c1b7f9a2d4e6c8b0f1a3,44000,USDT,peel 1',
    '2026-12-01T14:40:00Z,0x4a9d77e1b6c0f2a8d5e3c1b7f9a2d4e6c8b0f1a3,0x9c1e2f4a6b8d0e2f4a6b8d0e2f4a6b8d0e2f4a6b,39750,USDT,peel 2',
    '2026-12-02T08:05:00Z,0x9c1e2f4a6b8d0e2f4a6b8d0e2f4a6b8d0e2f4a6b,Mekong Placement Ltd,39750,USDT,settlement',
    '2026-12-02T09:30:00Z,Mekong Placement Ltd,AE070331234567890123456,18500,USDT,split A',
    '2026-12-02T09:32:00Z,Mekong Placement Ltd,0x2f8a1c3e5b7d9f1a3c5e7b9d1f3a5c7e9b1d3f5a,16200,USDT,split B',
    '2026-12-02T10:15:00Z,AE070331234567890123456,0x7b2e9c41d8f3a6e0c5b1d9f4a7e2c8b6d3f0a1c9,18000,USDT,return test'
  ].join('\n');
  var lastResult = null;

  function splitLine(line, delim) {
    var out = [], cur = '', q = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (ch === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
      else if (ch === delim && !q) { out.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    out.push(cur.trim());
    return out;
  }
  function parseText(text) {
    text = String(text || '').trim();
    if (!text) return [];
    if (text[0] === '[' || text[0] === '{') {
      try {
        var j = JSON.parse(text), arr = Array.isArray(j) ? j : (Array.isArray(j.transactions) ? j.transactions : (Array.isArray(j.tx) ? j.tx : []));
        return arr.map(normTx).filter(function (x) { return x.from || x.to; });
      } catch (e) {}
    }
    var lines = text.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    if (!lines.length) return [];
    var delim = (lines[0].indexOf('\t') >= 0 ? '\t' : (lines[0].indexOf(';') >= 0 && lines[0].indexOf(',') < 0 ? ';' : ','));
    var rows = lines.map(function (l) { return splitLine(l, delim); });
    var head = rows[0].map(function (h) { return h.toLowerCase().replace(/[^a-z0-9]/g, ''); });
    var hasHead = head.some(function (h) { return ['from', 'to', 'amount', 'sender', 'receiver', 'value', 'asset', 'currency', 'ts', 'date', 'time'].indexOf(h) >= 0; });
    var idx = { from: 0, to: 1, amount: 2, asset: 3, ts: 4, note: 5 };
    if (hasHead) {
      rows.shift();
      idx = {};
      head.forEach(function (h, i) {
        if (/^(from|sender|source|fromwallet|fromaccount|payer)$/.test(h)) idx.from = i;
        else if (/^(to|receiver|recipient|towallet|toaccount|payee|beneficiary)$/.test(h)) idx.to = i;
        else if (/^(amount|value|sum)$/.test(h)) idx.amount = i;
        else if (/^(asset|currency|coin|token)$/.test(h)) idx.asset = i;
        else if (/^(ts|date|time|timestamp|datetime)$/.test(h)) idx.ts = i;
        else if (/^(note|memo|description|ref|reference)$/.test(h)) idx.note = i;
      });
    }
    return rows.map(function (r) {
      return normTx({ from: r[idx.from], to: r[idx.to], amount: r[idx.amount], asset: r[idx.asset], ts: r[idx.ts], note: r[idx.note] });
    }).filter(function (x) { return x.from && x.to; });
  }
  function normTx(o) {
    o = o || {};
    var amt = Number(String(o.amount == null ? o.value : o.amount).replace(/[^0-9.-]/g, ''));
    return {
      id: String(o.id || M.uid('tx')), from: String(o.from == null ? '' : o.from).trim(), to: String(o.to == null ? '' : o.to).trim(),
      amount: isFinite(amt) ? amt : 0, asset: String(o.asset || o.currency || '').trim().toUpperCase() || 'USD',
      ts: String(o.ts || o.date || o.time || '').trim(), note: String(o.note || o.memo || o.description || '').trim()
    };
  }
  function nodeType(name) {
    var d = M.detectType(name);
    if (d.type === 'wallet') return 'wallet';
    if (d.type === 'iban') return 'iban';
    if (/ltd|llc|inc|ag|fz|company|corp|holdings|exchange/i.test(name)) return 'org';
    return 'other';
  }
  function analyze(tx, watchTerms) {
    tx = (tx || []).map(normTx);
    var edges = tx.filter(function (t) { return t.from && t.to; });
    var nodesMap = {};
    function touch(n) { if (!n) return; nodesMap[n] = nodesMap[n] || { name: n, in: 0, out: 0, inCount: 0, outCount: 0, vol: 0, type: nodeType(n) }; return nodesMap[n]; }
    var volumes = {};
    edges.forEach(function (t) {
      var a = touch(t.from), b = touch(t.to);
      a.out += t.amount; a.outCount++; a.vol += Math.abs(t.amount);
      b.in += t.amount; b.inCount++; b.vol += Math.abs(t.amount);
      volumes[t.asset] = (volumes[t.asset] || 0) + Math.abs(t.amount);
    });
    // Build adjacency for peel chains
    var byFrom = {}; edges.forEach(function (t) { (byFrom[t.from] = byFrom[t.from] || []).push(t); });
    Object.keys(byFrom).forEach(function (k) { byFrom[k].sort(function (a, b) { return String(a.ts).localeCompare(String(b.ts)); }); });
    var flags = [], seenPeel = {};
    edges.forEach(function (t) {
      if (seenPeel[t.id] || !byFrom[t.to]) return;
      var chain = [t], cur = t, used = {}; used[t.id] = 1;
      for (var step = 0; step < 8; step++) {
        var next = (byFrom[cur.to] || []).filter(function (x) { return !used[x.id] && x.asset === cur.asset && x.amount > 0 && x.amount <= cur.amount * 1.03 && String(x.ts || '') >= String(cur.ts || ''); })[0];
        if (!next) break;
        used[next.id] = 1; chain.push(next); cur = next;
      }
      if (chain.length >= 3) {
        chain.forEach(function (c) { seenPeel[c.id] = 1; });
        flags.push({ type: 'peel_chain', level: 'high', text: 'Peel chain of ' + chain.length + ' hops (' + chain[0].asset + ' ' + chain[0].amount + ' → ' + chain[chain.length - 1].amount + ')', nodes: chain.map(function (c) { return c.from; }).concat(chain[chain.length - 1].to) });
      }
    });
    Object.keys(nodesMap).forEach(function (n) {
      var x = nodesMap[n];
      if (x.outCount >= 3) flags.push({ type: 'fan_out', level: 'medium', text: 'Fan-out: ' + n + ' sends to ' + x.outCount + ' destinations', nodes: [n] });
      if (x.inCount >= 3) flags.push({ type: 'fan_in', level: 'medium', text: 'Fan-in: ' + n + ' receives from ' + x.inCount + ' sources', nodes: [n] });
      if (x.inCount >= 2 && x.outCount >= 1 && x.in > 0) {
        var pass = Math.abs(x.in - x.out) / Math.max(x.in, x.out, 1);
        if (pass <= 0.08 && x.in >= 100) flags.push({ type: 'pass_through', level: 'medium', text: 'Pass-through: ' + n + ' moves ' + Math.round((1 - pass) * 100) + '% of incoming funds', nodes: [n] });
      }
    });
    (watchTerms || []).forEach(function (w) {
      w = String(w || '').trim(); if (!w) return;
      edges.forEach(function (t) {
        if ((t.from + ' ' + t.to + ' ' + t.note).toLowerCase().indexOf(w.toLowerCase()) >= 0) flags.push({ type: 'watchlist', level: 'high', text: 'Watchlist match "' + w + '": ' + t.from + ' → ' + t.to, nodes: [t.from, t.to] });
      });
    });
    // dedupe watchlist repeats
    var seenFlag = {}; flags = flags.filter(function (f) { var k = f.type + '|' + f.text; if (seenFlag[k]) return false; seenFlag[k] = 1; return true; });
    var nodes = Object.keys(nodesMap).map(function (k) { return nodesMap[k]; }).sort(function (a, b) { return b.vol - a.vol; });
    var timeline = edges.slice().sort(function (a, b) { return String(a.ts || '').localeCompare(String(b.ts || '')); });
    return { transactions: edges, nodes: nodes, volumes: volumes, flags: flags, timeline: timeline, risk: flags.some(function (f) { return f.level === 'high'; }) ? 'high' : (flags.length ? 'medium' : 'low'), createdAt: M.nowIso() };
  }
  function summaryText(r) {
    if (!r) return '';
    var vols = Object.keys(r.volumes).map(function (a) { return a + ' ' + r.volumes[a].toLocaleString('en-US'); }).join(', ');
    return ['FINANCIAL TRACE', 'Transactions: ' + r.transactions.length, 'Nodes: ' + r.nodes.length, 'Volume: ' + (vols || 'n/a'), 'Risk: ' + r.risk, 'Flags: ' + r.flags.length].concat(r.flags.map(function (f) { return ' - [' + f.level + '] ' + f.text; })).join('\n');
  }
  function render(r, watchTerms) {
    var box = $('od-fin-out'); if (!box) return;
    if (!r) { box.innerHTML = '<div class="od-mega-note">No transactions imported yet. Paste CSV/JSON or load the example.</div>'; return; }
    var html = '<div class="od-mega-stats">' +
      '<div class="od-mega-stat"><b>' + r.transactions.length + '</b><span>Transactions</span></div>' +
      '<div class="od-mega-stat"><b>' + r.nodes.length + '</b><span>Counterparties</span></div>' +
      '<div class="od-mega-stat"><b>' + esc(Object.keys(r.volumes).join(' / ') || '—') + '</b><span>Assets</span></div>' +
      '<div class="od-mega-stat"><b>' + r.flags.length + '</b><span>Heuristic flags</span></div>' +
      '<div class="od-mega-stat"><b>' + esc(r.risk.toUpperCase()) + '</b><span>Risk</span></div></div>';
    html += '<div class="od-mega-chips">' + Object.keys(r.volumes).map(function (a) { return '<span class="od-mega-chip">' + esc(a) + ' ' + esc(r.volumes[a].toLocaleString('en-US')) + '</span>'; }).join('') + (watchTerms && watchTerms.length ? '<span class="od-mega-chip kw">watch terms: ' + esc(watchTerms.join(', ')) + '</span>' : '') + '</div>';
    if (r.flags.length) html += '<div class="od-mega-list">' + r.flags.map(function (f) { return '<div class="od-mega-row flag"><strong>' + esc(f.type.replace(/_/g, ' ')) + '</strong> <span class="od-mega-chip ' + (f.level === 'high' ? 'flag' : 'kw') + '">' + esc(f.level) + '</span><div>' + esc(f.text) + '</div></div>'; }).join('') + '</div>';
    html += '<div class="od-mega-table-wrap"><table class="od-mega-table"><thead><tr><th>Time</th><th>From</th><th>To</th><th>Amount</th><th>Asset</th><th>Note</th></tr></thead><tbody>' +
      r.timeline.map(function (t) { return '<tr><td>' + esc(t.ts || '—') + '</td><td class="mono">' + esc(t.from) + '</td><td class="mono">' + esc(t.to) + '</td><td>' + esc(t.amount.toLocaleString('en-US')) + '</td><td>' + esc(t.asset) + '</td><td>' + esc(t.note || '') + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    box.innerHTML = html;
  }
  function importText(text, watchTerms) {
    var tx = parseText(text);
    if (!tx.length) { M.status('od-fin-status', 'No transactions found. Expected CSV columns ts,from,to,amount,asset,note or JSON.', true); return null; }
    var terms = Array.isArray(watchTerms) ? watchTerms : String(watchTerms || '').split(/[\n,;]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    var r = analyze(tx, terms);
    lastResult = r;
    M.write(FIN_KEY, { version: 1, result: r, watchTerms: terms, raw: String(text || '').slice(0, 200000) });
    render(r, terms);
    M.status('od-fin-status', 'Imported ' + r.transactions.length + ' transaction(s) · ' + r.flags.length + ' flag(s) · risk ' + r.risk + '.', false);
    return r;
  }
  function example() {
    var el = $('od-fin-input'); if (el) el.value = EXAMPLE;
    var w = $('od-fin-watch'); if (w && !w.value.trim()) w.value = 'Mekong Placement Ltd';
    importText(EXAMPLE, ($('od-fin-watch') || {}).value || '');
  }
  async function sendCase() {
    var r = lastResult; if (!r) { M.status('od-fin-status', 'Import transactions first.', true); return null; }
    if (window.odGovernanceRequiresApproval && window.odGovernanceRequiresApproval()) {
      var ap = (window.odGovernanceApprovals ? window.odGovernanceApprovals() : []) || [];
      if (!ap.some(function (a) { return a.type === 'finance-case' && a.caseId === M.activeCaseId() && a.status === 'approved'; })) {
        if (window.odGovernanceRequestApproval) window.odGovernanceRequestApproval({ type: 'finance-case', title: 'Send financial trace to case', caseId: M.activeCaseId() });
        M.status('od-fin-status', 'Approval required — request queued in Team governance.', true); return null;
      }
    }
    var items = r.nodes.slice(0, 30).map(function (n) { return { type: n.type, value: n.name, title: 'Finance counterparty: ' + n.name, summary: 'In ' + n.in.toLocaleString('en-US') + ' · out ' + n.out.toLocaleString('en-US') + ' · ' + n.inCount + ' in / ' + n.outCount + ' out' }; });
    items.unshift({ type: 'other', value: 'Financial trace ' + r.createdAt, title: 'Financial trace · ' + r.transactions.length + ' transactions · ' + r.flags.length + ' flags', summary: summaryText(r) });
    var res = await M.addIndicators(items, { source: 'Financial tracing', tag: 'finance', title: 'Financial trace', description: summaryText(r), caseSummary: 'Fund-flow ledger imported and analyzed with local heuristics.' });
    try { if (window.huginCaseNoteAdd) window.huginCaseNoteAdd('Financial tracing:\n' + summaryText(r)); } catch (e) {}
    try { if (window.huginEvidenceSave) await window.huginEvidenceSave({ title: 'Financial trace ledger', tool: 'Financial tracing', text: JSON.stringify(r, null, 2), kind: 'finance', tags: ['finance', r.risk], caseId: res && res.caseId }); } catch (e) {}
    M.status('od-fin-status', 'Financial trace saved to case "' + ((res && res.caseTitle) || '') + '".', false);
    M.toast('Financial trace saved to case', 'success');
    return res;
  }
  function sendGraph() {
    var r = lastResult; if (!r) { M.status('od-fin-status', 'Import transactions first.', true); return null; }
    var nodes = r.nodes.map(function (n) { return { name: n.name, type: n.type, notes: 'Financial trace · in ' + n.in + ' / out ' + n.out }; });
    var edges = r.transactions.map(function (t) { return { from: t.from, to: t.to, label: t.asset + ' ' + t.amount, source: 'Financial tracing', confidence: t.amount >= 10000 ? 'medium' : 'low' }; });
    var res = M.addGraph(nodes, edges);
    M.status('od-fin-status', 'Graph: ' + res.nodes + ' node(s), ' + res.edges + ' edge(s) added.', false);
    M.toast('Financial graph added', 'success');
    return res;
  }
  function exportJson() {
    var r = lastResult; if (!r) { M.status('od-fin-status', 'Import transactions first.', true); return false; }
    M.download('hugin-financial-trace.json', JSON.stringify({ generatedAt: M.nowIso(), summary: summaryText(r), result: r }, null, 2), 'application/json');
    M.status('od-fin-status', 'Financial trace JSON exported.', false);
    return true;
  }
  function init() {
    var card = M.addCard('case-tab', {
      id: 'od-fin-card', title: 'Financial tracing', badge: 'FUND FLOW',
      sub: 'Import bank or crypto transactions, detect peel chains, fan-in/fan-out and pass-through, screen a watchlist, and push the flow to case + graph.',
      html: '<div class="od-mega-grid"><div class="od-mega-field"><label for="od-fin-watch">Watchlist terms (comma or newline)</label><input id="od-fin-watch" type="text" placeholder="Mekong Placement Ltd, 0x2f8a…" /></div></div>' +
        '<div class="od-mega-field"><label for="od-fin-input">Transactions CSV / TSV / JSON (ts, from, to, amount, asset, note)</label><textarea id="od-fin-input" rows="5" placeholder="ts,from,to,amount,asset,note&#10;2026-12-01T09:10:00Z,walletA,walletB,48200,USDT,deposit"></textarea></div>' +
        '<div class="od-mega-inline"><label class="od-mega-btn" for="od-fin-file">Open file…</label><input id="od-fin-file" type="file" class="od-file-native" accept=".csv,.tsv,.json,.txt" style="max-width:220px" /></div>' +
        '<div class="od-mega-btns"><button type="button" class="od-mega-btn primary" id="od-fin-parse">Import transactions</button><button type="button" class="od-mega-btn" id="od-fin-example">Load example</button><button type="button" class="od-mega-btn" id="od-fin-case">Send to case</button><button type="button" class="od-mega-btn" id="od-fin-graph">Add to graph</button><button type="button" class="od-mega-btn" id="od-fin-export">Export JSON</button><button type="button" class="od-mega-btn" id="od-fin-copy">Copy summary</button></div>' +
        '<div class="od-mega-status" id="od-fin-status" role="status" aria-live="polite">Ready.</div><div id="od-fin-out" class="od-mega-list"></div>'
    });
    if (!card) return;
    $('od-fin-parse').addEventListener('click', function () { importText($('od-fin-input').value, $('od-fin-watch').value); });
    $('od-fin-example').addEventListener('click', example);
    $('od-fin-case').addEventListener('click', function () { sendCase(); });
    $('od-fin-graph').addEventListener('click', function () { sendGraph(); });
    $('od-fin-export').addEventListener('click', exportJson);
    $('od-fin-copy').addEventListener('click', function () { if (lastResult) M.copy(summaryText(lastResult), 'Financial summary copied'); });
    var fi = $('od-fin-file'); if (fi) fi.addEventListener('change', function () { var f = fi.files && fi.files[0]; if (!f) return; var rd = new FileReader(); rd.onload = function () { var ta = $('od-fin-input'); if (ta) ta.value = String(rd.result || ''); importText(rd.result, $('od-fin-watch').value); }; rd.readAsText(f); });
    var saved = M.read(FIN_KEY, null);
    if (saved && saved.result) { lastResult = saved.result; render(saved.result, saved.watchTerms || []); }
  }
  window.odFinanceParse = parseText;
  window.odFinanceAnalyze = analyze;
  window.odFinanceImport = importText;
  window.odFinanceSendCase = sendCase;
  window.odFinanceSendGraph = sendGraph;
  window.odFinanceState = function () { return lastResult; };
  window.odFinanceExample = EXAMPLE;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
})();
