/* v9.733: Communications import - WhatsApp/Telegram/Signal/Discord/email exports into entities, timeline, keywords, case + graph. */
(function () {
  'use strict';
  var M = window.odMega;
  if (!M) return;
  var COMMS_KEY = 'hugin_comms_v1';
  var $ = M.$, esc = M.esc;
  var last = null;
  var EXAMPLE = [
    '[01/12/2026, 09:14:02] Operations Lead: The ledger is ready. Send the wallet 0x7b2e9c41d8f3a6e0c5b1d9f4a7e2c8b6d3f0a1c9 tomorrow.',
    '[01/12/2026, 09:16:44] Broker: Confirmed. Mekong Placement Ltd will split the transfer from AE070331234567890123456.',
    '[01/12/2026, 09:18:10] Operations Lead: Keep the chat on ops@mekong-placement.example and watch portal-mekong.example.',
    '[01/12/2026, 09:21:35] Broker: Address for the meeting is 13.7563, 100.5018. Bring cash and the manifest.',
    '[01/12/2026, 09:22:02] Operations Lead: Received. Delete after reading.'
  ].join('\n');

  function extractEntities(text) {
    var s = String(text || ''), out = { emails: [], phones: [], wallets: [], ibans: [], domains: [], urls: [] };
    function push(list, v) { v = String(v || '').trim(); if (!v) return; if (list.indexOf(v) < 0) list.push(v); }
    (s.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || []).forEach(function (v) { push(out.emails, v.toLowerCase()); });
    (s.match(/\b0x[a-fA-F0-9]{8,}\b/g) || []).forEach(function (v) { push(out.wallets, v); });
    (s.match(/\b(?:bc1[a-z0-9]{20,}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})\b/g) || []).forEach(function (v) { push(out.wallets, v); });
    (s.match(/\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/g) || []).forEach(function (v) { if (M.validIban(v)) push(out.ibans, v); });
    (s.match(/(?:\+?\d[\d ().-]{7,}\d)/g) || []).forEach(function (v) { var digits = v.replace(/\D/g, ''); if (digits.length >= 8 && digits.length <= 16 && !/^\d{4}[\/.-]\d{1,2}/.test(v.trim())) push(out.phones, v.trim()); });
    (s.match(/https?:\/\/[^\s<>"')]+/gi) || []).forEach(function (v) { push(out.urls, v.replace(/[.,;]+$/, '')); });
    (s.match(/\b(?:[a-z0-9-]+\.)+(?:com|net|org|io|example|ru|cn|th|my|ua|de|uk|info|biz|co|me|app|site)\b/gi) || []).forEach(function (v) { push(out.domains, v.toLowerCase()); });
    // remove domains already listed as email domains? keep domain list clean by dropping those equal to email host? still useful
    return out;
  }
  function parseEmail(text) {
    var head = {}, lines = String(text || '').split(/\r?\n/), bodyStart = 0;
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i];
      if (!l.trim()) { bodyStart = i + 1; break; }
      var m = l.match(/^([A-Za-z-]+):\s*(.*)$/);
      if (m) head[m[1].toLowerCase()] = m[2].trim();
      bodyStart = i + 1;
    }
    var subject = head.subject || 'Email message';
    var from = head.from || 'Unknown sender';
    var date = head.date || '';
    var body = lines.slice(bodyStart).join('\n').trim() || String(text || '').trim();
    return [{ speaker: from, at: date, text: subject + (body ? ' — ' + body : ''), channel: 'Email' }];
  }
  function parseMessages(text, platform) {
    text = String(text || '').replace(/\u200e|\u200f/g, '').trim();
    if (!text) return { platform: 'Chat', messages: [] };
    var auto = platform && platform !== 'auto' ? platform : (/^(From|Subject|Date|To):\s/m.test(text) ? 'Email' : (/\b\d{1,2}:\d{2}\s*[-–]\s*[^:]{1,60}:/m.test(text) ? 'WhatsApp' : (/,?\s*\[\d{1,2}:\d{2}\]/m.test(text) ? 'Telegram' : 'Chat')));
    if (auto === 'Email') return { platform: 'Email', messages: parseEmail(text) };
    var lines = text.split(/\r?\n/), msgs = [], cur = null;
    function add(speaker, at, body, channel) { cur = { speaker: String(speaker || 'Unknown').trim().slice(0, 80), at: String(at || '').trim(), text: String(body || '').trim(), channel: channel || auto }; msgs.push(cur); }
    lines.forEach(function (raw) {
      var line = raw.replace(/\s+$/, '');
      if (!line.trim()) return;
      var m;
      if ((m = line.match(/^\[?(\d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?)(?:\s*[APap]\.?[Mm]\.?)?\]?\s*[-–]?\s*([^:]{1,70}):\s*(.*)$/))) { add(m[3], m[1] + ' ' + m[2], m[4], 'WhatsApp'); return; }
      if ((m = line.match(/^([^:]{1,70}),?\s*\[(\d{1,2}:\d{2}(?::\d{2})?)\]\s*[:>]\s*(.*)$/))) { add(m[1], m[2], m[3], 'Telegram'); return; }
      if ((m = line.match(/^([^:]{1,70}):\s*(.*)$/)) && m[1].length < 40 && !/https?$/i.test(m[1])) { add(m[1], '', m[2], auto); return; }
      if (cur) cur.text += '\n' + line.trim();
      else add('Unknown', '', line.trim(), auto);
    });
    return { platform: auto, messages: msgs };
  }
  function parseAll(text, platform, keywords) {
    var parsed = parseMessages(text, platform);
    var kws = Array.isArray(keywords) ? keywords : String(keywords || '').split(/[\n,;]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    var entityMap = { emails: [], phones: [], wallets: [], ibans: [], domains: [], urls: [] };
    var keywordHits = [];
    parsed.messages.forEach(function (m, i) {
      m.index = i;
      m.entities = extractEntities(m.text);
      Object.keys(entityMap).forEach(function (k) { m.entities[k].forEach(function (v) { if (entityMap[k].indexOf(v) < 0) entityMap[k].push(v); }); });
      m.keywords = kws.filter(function (kw) { return kw && m.text.toLowerCase().indexOf(kw.toLowerCase()) >= 0; });
      m.keywords.forEach(function (kw) { keywordHits.push({ index: i, speaker: m.speaker, keyword: kw, snippet: m.text.slice(0, 140) }); });
    });
    return { platform: parsed.platform, messages: parsed.messages, entities: entityMap, keywords: kws, keywordHits: keywordHits, createdAt: M.nowIso() };
  }
  function summaryText(s) {
    if (!s) return '';
    var e = s.entities;
    return ['COMMUNICATIONS IMPORT · ' + s.platform, 'Messages: ' + s.messages.length, 'Speakers: ' + uniqueSpeakers(s).join(', '), 'Emails: ' + e.emails.length + ' · Phones: ' + e.phones.length + ' · Wallets: ' + e.wallets.length + ' · IBANs: ' + e.ibans.length + ' · Domains: ' + e.domains.length, 'Keyword hits: ' + s.keywordHits.length].concat(s.keywordHits.slice(0, 12).map(function (k) { return ' - [' + k.keyword + '] ' + k.speaker + ': ' + k.snippet; })).join('\n');
  }
  function uniqueSpeakers(s) { var out = []; (s.messages || []).forEach(function (m) { if (m.speaker && m.speaker !== 'Unknown' && out.indexOf(m.speaker) < 0) out.push(m.speaker); }); return out; }
  function render(s) {
    var box = $('od-comms-out'); if (!box) return;
    if (!s) { box.innerHTML = '<div class="od-mega-note">No communication imported yet. Paste an export or load the example.</div>'; return; }
    var e = s.entities;
    var html = '<div class="od-mega-stats"><div class="od-mega-stat"><b>' + s.messages.length + '</b><span>Messages</span></div><div class="od-mega-stat"><b>' + uniqueSpeakers(s).length + '</b><span>Speakers</span></div><div class="od-mega-stat"><b>' + (e.emails.length + e.phones.length + e.wallets.length + e.ibans.length + e.domains.length + e.urls.length) + '</b><span>Entities</span></div><div class="od-mega-stat"><b>' + s.keywordHits.length + '</b><span>Keyword hits</span></div><div class="od-mega-stat"><b>' + esc(s.platform) + '</b><span>Platform</span></div></div>';
    var chips = [];
    Object.keys(e).forEach(function (k) { e[k].slice(0, 12).forEach(function (v) { chips.push('<span class="od-mega-chip" title="' + esc(k) + '">' + esc(k.replace(/s$/, '')) + ': ' + esc(v) + '</span>'); }); });
    if (chips.length) html += '<div class="od-mega-chips">' + chips.join('') + '</div>';
    if (s.keywordHits.length) html += '<div class="od-mega-list">' + s.keywordHits.slice(0, 8).map(function (k) { return '<div class="od-mega-row flag"><strong>' + esc(k.keyword) + '</strong> <span class="meta">' + esc(k.speaker) + '</span><div>' + esc(k.snippet) + '</div></div>'; }).join('') + '</div>';
    html += '<div class="od-mega-table-wrap"><table class="od-mega-table"><thead><tr><th>When</th><th>Speaker</th><th>Message</th><th>Entities</th></tr></thead><tbody>' +
      s.messages.slice(0, 100).map(function (m) {
        var ent = [].concat(m.entities.emails, m.entities.wallets, m.entities.ibans, m.entities.phones, m.entities.domains, m.entities.urls).slice(0, 5).join(', ');
        return '<tr><td>' + esc(m.at || '—') + '</td><td>' + esc(m.speaker) + '</td><td>' + esc(m.text.slice(0, 320)) + (m.entities && m.keywords && m.keywords.length ? ' <span class="od-mega-chip kw">' + esc(m.keywords.join(', ')) + '</span>' : '') + '</td><td class="mono">' + esc(ent) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    box.innerHTML = html;
  }
  async function runImport(text, platform, keywords) {
    text = text == null ? (($('od-comms-input') || {}).value || '') : text;
    if (!String(text || '').trim()) { M.status('od-comms-status', 'Paste a chat or email export first.', true); return null; }
    var s = parseAll(text, platform || (($('od-comms-platform') || {}).value || 'auto'), keywords != null ? keywords : (($('od-comms-keys') || {}).value || ''));
    s.sha256 = await M.sha256Hex(String(text));
    s.rawLength = String(text).length;
    last = s;
    M.write(COMMS_KEY, { version: 1, state: s, raw: String(text).slice(0, 300000) });
    render(s);
    M.status('od-comms-status', s.platform + ' · ' + s.messages.length + ' message(s) · ' + s.keywordHits.length + ' keyword hit(s) · SHA-256 ' + s.sha256.slice(0, 12) + '…', false);
    return s;
  }
  function example() {
    var ta = $('od-comms-input'); if (ta) ta.value = EXAMPLE;
    var k = $('od-comms-keys'); if (k && !k.value.trim()) k.value = 'wallet, tomorrow, transfer, delete, cash';
    var p = $('od-comms-platform'); if (p) p.value = 'auto';
    runImport(EXAMPLE, 'auto', ($('od-comms-keys') || {}).value || '');
  }
  async function toCase() {
    if (!last) { M.status('od-comms-status', 'Import messages first.', true); return null; }
    if (window.odGovernanceRequiresApproval && window.odGovernanceRequiresApproval()) {
      var ap = (window.odGovernanceApprovals ? window.odGovernanceApprovals() : []) || [];
      if (!ap.some(function (a) { return a.type === 'comms-case' && a.caseId === M.activeCaseId() && a.status === 'approved'; })) {
        if (window.odGovernanceRequestApproval) window.odGovernanceRequestApproval({ type: 'comms-case', title: 'Send comms import to case', caseId: M.activeCaseId() });
        M.status('od-comms-status', 'Approval required — request queued in Team governance.', true); return null;
      }
    }
    var e = last.entities, items = [];
    function add(type, arr) { arr.slice(0, 30).forEach(function (v) { items.push({ type: type, value: v, title: 'Comms ' + type + ': ' + v, summary: 'Extracted from ' + last.platform + ' import · ' + last.messages.length + ' messages · transcript SHA-256 ' + last.sha256.slice(0, 16) }); }); }
    add('email', e.emails); add('phone', e.phones); add('wallet', e.wallets); add('iban', e.ibans); add('domain', e.domains); add('domain', e.urls);
    items.unshift({ type: 'other', value: 'Comms import ' + last.createdAt, title: 'Comms import · ' + last.platform + ' · ' + last.messages.length + ' messages', summary: summaryText(last) });
    var res = await M.addIndicators(items, { source: 'Communications import', tag: 'comms', title: 'Comms import', description: summaryText(last), caseSummary: 'Imported chat/email export with extracted entities and keyword hits.' });
    try { if (window.huginCaseNoteAdd) window.huginCaseNoteAdd('Communications import (' + last.platform + '):\n' + summaryText(last)); } catch (err) {}
    try { if (window.huginEvidenceSave) await window.huginEvidenceSave({ title: 'Comms transcript · ' + last.platform, tool: 'Communications import', text: JSON.stringify({ sha256: last.sha256, platform: last.platform, keywords: last.keywords, messages: last.messages, entities: last.entities }, null, 2), kind: 'comms', tags: ['comms', last.platform.toLowerCase()], caseId: res && res.caseId }); } catch (err) {}
    M.status('od-comms-status', 'Comms import saved to case "' + ((res && res.caseTitle) || '') + '" with entities and transcript evidence.', false);
    M.toast('Comms import saved to case', 'success');
    return res;
  }
  function toGraph() {
    if (!last) { M.status('od-comms-status', 'Import messages first.', true); return null; }
    var nodes = [], edges = [], seenNode = {}, seenEdge = {};
    function node(name, type, notes) { if (!name || seenNode[name.toLowerCase()]) return; seenNode[name.toLowerCase()] = 1; nodes.push({ name: name, type: type, notes: notes || ('Communications import · ' + last.platform) }); }
    uniqueSpeakers(last).forEach(function (sp) { node(sp, 'person', 'Speaker in ' + last.platform + ' import'); });
    var e = last.entities;
    e.emails.forEach(function (v) { node(v, 'email'); }); e.phones.forEach(function (v) { node(v, 'phone'); });
    e.wallets.forEach(function (v) { node(v, 'wallet'); }); e.ibans.forEach(function (v) { node(v, 'iban'); });
    e.domains.forEach(function (v) { node(v, 'domain'); });
    last.messages.forEach(function (m) {
      if (!m.speaker || m.speaker === 'Unknown') return;
      var list = [].concat(m.entities.emails, m.entities.wallets, m.entities.ibans, m.entities.phones, m.entities.domains).slice(0, 12);
      list.forEach(function (v) { var k = m.speaker.toLowerCase() + '|' + v.toLowerCase() + '|mentioned'; if (seenEdge[k]) return; seenEdge[k] = 1; edges.push({ from: m.speaker, to: v, label: 'mentioned', source: 'Communications import', confidence: 'medium' }); });
    });
    var res = M.addGraph(nodes, edges);
    M.status('od-comms-status', 'Graph: ' + res.nodes + ' node(s), ' + res.edges + ' edge(s) added.', false);
    M.toast('Comms entities added to graph', 'success');
    return res;
  }
  function exportJson() {
    if (!last) { M.status('od-comms-status', 'Import messages first.', true); return false; }
    M.download('hugin-comms-import.json', JSON.stringify({ generatedAt: M.nowIso(), state: last }, null, 2), 'application/json');
    M.status('od-comms-status', 'Comms import JSON exported.', false);
    return true;
  }
  function init() {
    var card = M.addCard('case-tab', {
      id: 'od-comms-card', title: 'Communications import', badge: 'CHATS & MAIL',
      sub: 'Paste WhatsApp, Telegram, Signal, Discord or email exports; extract people and indicators, keyword alerts, timeline, case + graph.',
      html: '<div class="od-mega-grid3"><div class="od-mega-field"><label for="od-comms-platform">Platform</label><select id="od-comms-platform"><option value="auto">Auto-detect</option><option value="WhatsApp">WhatsApp</option><option value="Telegram">Telegram</option><option value="Signal">Signal</option><option value="Discord">Discord</option><option value="Email">Email</option><option value="Chat">Generic chat</option></select></div><div class="od-mega-field"><label for="od-comms-keys">Keyword alerts (comma separated)</label><input id="od-comms-keys" type="text" value="wallet, tomorrow, transfer, delete, cash" /></div><div class="od-mega-field"><label>&nbsp;</label><label class="od-mega-btn" for="od-comms-file">Open export file…</label><input id="od-comms-file" type="file" class="od-file-native" accept=".txt,.eml,.json,.mbox,.log" style="max-width:200px" /></div></div>' +
        '<div class="od-mega-field"><label for="od-comms-input">Messages / email export</label><textarea id="od-comms-input" rows="6" placeholder="[01/12/2026, 09:14:02] Name: message text…"></textarea></div>' +
        '<div class="od-mega-btns"><button type="button" class="od-mega-btn primary" id="od-comms-parse">Parse communications</button><button type="button" class="od-mega-btn" id="od-comms-example">Load example</button><button type="button" class="od-mega-btn" id="od-comms-case">Send to case</button><button type="button" class="od-mega-btn" id="od-comms-graph">Add to graph</button><button type="button" class="od-mega-btn" id="od-comms-export">Export JSON</button><button type="button" class="od-mega-btn" id="od-comms-copy">Copy summary</button></div>' +
        '<div class="od-mega-status" id="od-comms-status" role="status" aria-live="polite">Ready.</div><div id="od-comms-out" class="od-mega-list"></div>'
    });
    if (!card) return;
    $('od-comms-parse').addEventListener('click', function () { runImport(); });
    $('od-comms-example').addEventListener('click', example);
    $('od-comms-case').addEventListener('click', function () { toCase(); });
    $('od-comms-graph').addEventListener('click', toGraph);
    $('od-comms-export').addEventListener('click', exportJson);
    $('od-comms-copy').addEventListener('click', function () { if (last) M.copy(summaryText(last), 'Comms summary copied'); });
    var fi = $('od-comms-file'); if (fi) fi.addEventListener('change', function () { var f = fi.files && fi.files[0]; if (!f) return; var rd = new FileReader(); rd.onload = function () { var ta = $('od-comms-input'); if (ta) ta.value = String(rd.result || ''); runImport(rd.result); }; rd.readAsText(f); });
    var saved = M.read(COMMS_KEY, null);
    if (saved && saved.state) { last = saved.state; render(saved.state); }
  }
  window.odCommsParse = parseAll;
  window.odCommsExtract = extractEntities;
  window.odCommsImport = runImport;
  window.odCommsToCase = toCase;
  window.odCommsToGraph = toGraph;
  window.odCommsState = function () { return last; };
  window.odCommsExample = EXAMPLE;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
})();
