/* v9.733: Evidence binder - numbered exhibits, redaction log, Merkle root, signed manifest, print/export. */
(function () {
  'use strict';
  var M = window.odMega;
  if (!M) return;
  var BIND_KEY = 'hugin_binder_v1';
  var $ = M.$, esc = M.esc;
  var manifest = null;

  function approvalGate(type, title, caseId) {
    if (!(window.odGovernanceRequiresApproval && window.odGovernanceRequiresApproval())) return true;
    var list = (window.odGovernanceApprovals ? window.odGovernanceApprovals() : []) || [];
    if (list.some(function (a) { return a.type === type && a.caseId === caseId && a.status === 'approved'; })) return true;
    if (window.odGovernanceRequestApproval) window.odGovernanceRequestApproval({ type: type, title: title, caseId: caseId });
    M.status('od-bind-status', 'Approval required — request queued in Team governance.', true);
    return false;
  }
  async function merkle(hashes) {
    if (!hashes || !hashes.length) return M.sha256Hex('EMPTY');
    var level = hashes.slice();
    while (level.length > 1) {
      var next = [];
      for (var i = 0; i < level.length; i += 2) {
        var a = level[i], b = i + 1 < level.length ? level[i + 1] : level[i];
        next.push(await M.sha256Hex(a + b));
      }
      level = next;
    }
    return level[0];
  }
  function caseById(id) { var list = M.readCases(); return list.filter(function (c) { return c.id === id; })[0] || null; }
  async function build(caseIdArg) {
    var id = caseIdArg || M.activeCaseId();
    var c = caseById(id) || M.activeCase();
    if (!c) { M.status('od-bind-status', 'No case available. Create or select a case first.', true); return null; }
    var exhibits = [], n = 0;
    function add(kind, title, content, ref) {
      exhibits.push({ id: 'A-' + (++n), kind: kind, title: String(title || (kind + ' ' + n)).slice(0, 180), hash: '', contentSha256: content.length, ref: ref || '' });
      return exhibits[exhibits.length - 1];
    }
    var fItems = (Array.isArray(c.findings) ? c.findings : []).map(function (f) {
      var content = M.canon({ title: f.title || '', description: f.description || '', value: f.value || '', source: f.source || '', url: f.url || '', type: f.type || '', confidence: f.confidence || '', status: f.status || '', tags: f.tags || [], createdAt: f.createdAt || '' });
      return { kind: 'Finding', title: f.title || f.value || 'Finding', content: content, ref: f.id || '' };
    });
    var nItems = (Array.isArray(c.notes) ? c.notes : []).map(function (x, i) {
      var content = M.canon({ note: x.text || '', createdAt: x.createdAt || x.addedAt || '', ref: x.id || ('note' + i) });
      return { kind: 'Note', title: String(x.text || 'Note').slice(0, 80), content: content, ref: x.id || '' };
    });
    var cItems = (Array.isArray(c.custody) ? c.custody : []).map(function (x, i) {
      var content = M.canon(x);
      return { kind: 'Custody', title: String((x.action || 'custody') + ' · ' + (x.detail || '')).slice(0, 100), content: content, ref: x.id || x.hash || ('custody' + i) };
    });
    var all = fItems.concat(nItems).concat(cItems);
    var payloadExhibits = [];
    for (var i = 0; i < all.length && exhibits.length < 300; i++) {
      var ex = add(all[i].kind, all[i].title, all[i].content, all[i].ref);
      ex.hash = await M.sha256Hex(all[i].content);
      payloadExhibits.push({ id: ex.id, kind: ex.kind, title: ex.title, hash: ex.hash, ref: ex.ref });
    }
    var root = await merkle(payloadExhibits.map(function (x) { return x.hash; }));
    var payload = {
      version: '1.0', standard: 'HUGIN Exhibit Binder', caseId: c.id, caseTitle: M.caseTitle(c),
      builtAt: M.nowIso(), exhibits: payloadExhibits, merkleRoot: root,
      redactions: [], custodyCount: (c.custody || []).length, findingCount: (c.findings || []).length, noteCount: (c.notes || []).length
    };
    var sig = await M.signPayload(payload);
    manifest = { version: '1.0', payload: payload, signature: sig };
    M.write(BIND_KEY, manifest);
    render();
    M.status('od-bind-status', 'Binder built · ' + payload.exhibits.length + ' exhibits · Merkle ' + root.slice(0, 16) + '… · signed.', false);
    M.toast('Evidence binder built', 'success');
    return manifest;
  }
  function verify() {
    if (!manifest) manifest = M.read(BIND_KEY, null);
    if (!manifest || !manifest.payload) { M.status('od-bind-status', 'Build a binder first.', true); return { ok: false }; }
    return (async function () {
      var p = manifest.payload;
      var root = await merkle((p.exhibits || []).map(function (x) { return x.hash; }));
      var merkleOk = root === p.merkleRoot;
      var sig = await M.verifySigned(p, manifest.signature);
      var ok = merkleOk && sig.ok;
      M.status('od-bind-status', ok ? 'Binder verified · Merkle root valid · signature valid · ' + p.exhibits.length + ' exhibits.' : 'Binder verification FAILED · ' + (merkleOk ? '' : 'Merkle root mismatch ') + (sig.ok ? '' : sig.error), !ok);
      var box = $('od-bind-verify'); if (box) box.innerHTML = '<div class="od-mega-row ' + (ok ? '' : 'flag') + '"><strong>' + (ok ? 'Verified' : 'Verification failed') + '</strong><div class="meta">Merkle: ' + esc(p.merkleRoot) + ' · ' + (merkleOk ? 'match' : 'MISMATCH') + ' · signature: ' + (sig.ok ? 'valid' : esc(sig.error)) + ' · key ' + esc(String((manifest.signature && manifest.signature.keyFp) || '').slice(0, 16)) + '…</div></div>';
      return { ok: ok, merkleOk: merkleOk, sigOk: sig.ok, root: root, error: sig.error || '' };
    })();
  }
  function addRedaction() {
    if (!manifest) { M.status('od-bind-status', 'Build a binder first.', true); return null; }
    var exId = (($('od-bind-red-ex') || {}).value || '').trim().toUpperCase();
    var note = (($('od-bind-red-note') || {}).value || '').trim();
    if (!manifest.payload.exhibits.some(function (x) { return x.id === exId; })) { M.status('od-bind-status', 'Choose a valid exhibit ID (e.g. A-1).', true); return null; }
    if (note.length < 3) { M.status('od-bind-status', 'Add a redaction reason.', true); return null; }
    manifest.payload.redactions.push({ at: M.nowIso(), exhibitId: exId, note: note.slice(0, 300) });
    // redactions are part of the signed manifest: re-sign
    (async function () {
      manifest.signature = await M.signPayload(manifest.payload);
      M.write(BIND_KEY, manifest);
      render();
      M.status('od-bind-status', 'Redaction logged on ' + exId + ' and manifest re-signed.', false);
      try { if (window.huginCaseNoteAdd) window.huginCaseNoteAdd('Binder redaction · ' + exId + ' · ' + note); } catch (e) {}
    })();
    return true;
  }
  function manifestHtml() {
    if (!manifest) return '';
    var p = manifest.payload;
    var rows = p.exhibits.map(function (x) { return '<tr><td>' + esc(x.id) + '</td><td>' + esc(x.kind) + '</td><td>' + esc(x.title) + '</td><td class="mono">' + esc(x.hash) + '</td></tr>'; }).join('');
    var reds = p.redactions.length ? '<h3>Redaction log</h3><ul>' + p.redactions.map(function (r) { return '<li>' + esc(r.at) + ' · ' + esc(r.exhibitId) + ' · ' + esc(r.note) + '</li>'; }).join('') + '</ul>' : '';
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>HUGIN Exhibit Binder — ' + esc(p.caseTitle) + '</title><style>body{font:13px/1.5 Arial,sans-serif;color:#111;margin:32px}h1{font-size:22px}h2{font-size:15px;margin-top:24px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #bbb;padding:4px 6px;text-align:left;vertical-align:top}.mono{font-family:monospace;font-size:10px;word-break:break-all}.sig{margin-top:20px;font-size:11px;word-break:break-all}@media print{body{margin:12mm}}</style></head><body>' +
      '<h1>HUGIN Exhibit Binder — ' + esc(p.caseTitle) + '</h1>' +
      '<p>Case ' + esc(p.caseId) + ' · built ' + esc(p.builtAt) + ' · ' + p.exhibits.length + ' exhibits · ' + p.findingCount + ' findings · ' + p.noteCount + ' notes · ' + p.custodyCount + ' custody entries</p>' +
      '<p><strong>Merkle root:</strong> <span class="mono">' + esc(p.merkleRoot) + '</span></p>' +
      '<h2>Exhibits</h2><table><thead><tr><th>Exhibit</th><th>Kind</th><th>Title</th><th>SHA-256</th></tr></thead><tbody>' + rows + '</tbody></table>' + reds +
      '<div class="sig"><strong>Signed manifest:</strong> ' + esc(manifest.signature.alg) + ' · key ' + esc(manifest.signature.keyFp) + '<br>Payload SHA-256: ' + esc(manifest.signature.payloadSha256) + '<br>Signature: ' + esc(manifest.signature.sig) + '</div>' +
      '</body></html>';
  }
  function render() {
    var box = $('od-bind-out'); if (!box) return;
    if (!manifest) { box.innerHTML = '<div class="od-mega-note">No binder built for the active case yet.</div>'; return; }
    var p = manifest.payload;
    var html = '<div class="od-mega-stats"><div class="od-mega-stat"><b>' + p.exhibits.length + '</b><span>Exhibits</span></div><div class="od-mega-stat"><b>' + p.findingCount + '</b><span>Findings</span></div><div class="od-mega-stat"><b>' + p.noteCount + '</b><span>Notes</span></div><div class="od-mega-stat"><b>' + p.custodyCount + '</b><span>Custody entries</span></div><div class="od-mega-stat"><b>' + p.redactions.length + '</b><span>Redactions</span></div></div>';
    html += '<div class="od-mega-row"><strong>' + esc(p.caseTitle) + '</strong> <span class="meta">Case ' + esc(p.caseId) + ' · built ' + esc(p.builtAt) + '</span><div class="od-mega-code" style="margin-top:4px">Merkle root: ' + esc(p.merkleRoot) + '</div><div class="od-mega-code" style="margin-top:4px">Key ' + esc(String(manifest.signature.keyFp || '').slice(0, 24)) + '… · payload ' + esc(String(manifest.signature.payloadSha256 || '').slice(0, 24)) + '…</div></div>';
    html += '<div class="od-mega-table-wrap"><table class="od-mega-table"><thead><tr><th>ID</th><th>Kind</th><th>Title</th><th>SHA-256</th></tr></thead><tbody>' + p.exhibits.slice(0, 80).map(function (x) { return '<tr><td>' + esc(x.id) + '</td><td>' + esc(x.kind) + '</td><td>' + esc(x.title) + '</td><td class="mono">' + esc(String(x.hash).slice(0, 16)) + '…</td></tr>'; }).join('') + '</tbody></table></div>';
    if (p.redactions.length) html += '<div class="od-mega-list">' + p.redactions.map(function (r) { return '<div class="od-mega-row"><strong>' + esc(r.exhibitId) + '</strong> <span class="meta">' + esc(r.at) + '</span><div>' + esc(r.note) + '</div></div>'; }).join('') + '</div>';
    box.innerHTML = html;
  }
  async function saveToCase() {
    if (!manifest) { M.status('od-bind-status', 'Build a binder first.', true); return null; }
    if (!approvalGate('binder-save', 'Save exhibit binder to case', manifest.payload.caseId)) return null;
    var p = manifest.payload;
    var text = JSON.stringify(manifest, null, 2);
    var res = await M.addIndicators([{ type: 'other', value: 'Evidence binder ' + p.caseId, title: 'Evidence binder · ' + p.exhibits.length + ' exhibits', summary: 'Merkle root: ' + p.merkleRoot + '\nSigned manifest: ' + manifest.signature.alg + ' · key ' + manifest.signature.keyFp }], { source: 'Evidence binder', tag: 'binder', title: 'Evidence binder', description: 'Signed exhibit binder with Merkle root.', caseSummary: 'Numbered exhibits, redaction log and signed manifest.' });
    try { if (window.huginEvidenceSave) await window.huginEvidenceSave({ title: 'Signed exhibit binder · ' + p.caseTitle, tool: 'Evidence binder', text: text, kind: 'binder', tags: ['binder', 'exhibits'], caseId: p.caseId }); } catch (e) {}
    try { if (window.huginCaseNoteAdd) window.huginCaseNoteAdd('Exhibit binder built: ' + p.exhibits.length + ' exhibits · Merkle ' + p.merkleRoot); } catch (e) {}
    M.status('od-bind-status', 'Binder manifest saved to case evidence.', false);
    M.toast('Binder saved to case', 'success');
    return res;
  }
  async function exportManifest() {
    if (!manifest) { M.status('od-bind-status', 'Build a binder first.', true); return false; }
    if (!approvalGate('binder-export', 'Export signed exhibit binder', manifest.payload.caseId)) return false;
    M.download('hugin-binder-' + manifest.payload.caseId + '.json', JSON.stringify(manifest, null, 2), 'application/json');
    M.status('od-bind-status', 'Signed binder manifest exported.', false);
    return true;
  }
  async function printBinder() {
    if (!manifest) { M.status('od-bind-status', 'Build a binder first.', true); return false; }
    if (!approvalGate('binder-print', 'Print exhibit binder', manifest.payload.caseId)) return false;
    var html = manifestHtml();
    M.download('hugin-binder-' + manifest.payload.caseId + '.html', html, 'text/html');
    try {
      var w = window.open('', '_blank');
      if (w) { w.document.open(); w.document.write(html); w.document.close(); setTimeout(function () { try { w.print(); } catch (e) {} }, 250); }
    } catch (e) {}
    M.status('od-bind-status', 'Printable exhibit binder generated.', false);
    return true;
  }
  function init() {
    var card = M.addCard('case-tab', {
      id: 'od-bind-card', title: 'Evidence binder & exhibits', badge: 'COURT PACK',
      sub: 'Number findings, notes and custody as exhibits A-1…; log redactions; hash into a Merkle root; sign and export a printable binder.',
      html: '<div class="od-mega-btns"><button type="button" class="od-mega-btn primary" id="od-bind-build">Build binder for active case</button><button type="button" class="od-mega-btn" id="od-bind-verify">Verify manifest</button><button type="button" class="od-mega-btn" id="od-bind-case">Save manifest to case</button><button type="button" class="od-mega-btn" id="od-bind-export">Export signed JSON</button><button type="button" class="od-mega-btn" id="od-bind-print">Print / export HTML</button><button type="button" class="od-mega-btn" id="od-bind-copy">Copy Merkle root</button></div>' +
        '<div class="od-mega-grid3"><div class="od-mega-field"><label for="od-bind-red-ex">Redact exhibit</label><input id="od-bind-red-ex" type="text" placeholder="e.g. A-3" /></div><div class="od-mega-field"><label for="od-bind-red-note">Redaction reason</label><input id="od-bind-red-note" type="text" placeholder="Personal data / witness identity" /></div><div class="od-mega-field"><label>&nbsp;</label><button type="button" class="od-mega-btn" id="od-bind-red-add">Log redaction + re-sign</button></div></div>' +
        '<div class="od-mega-status" id="od-bind-status" role="status" aria-live="polite">Ready. Exhibits are built from the active case.</div>' +
        '<div id="od-bind-verify"></div><div id="od-bind-out" class="od-mega-list"></div>'
    });
    if (!card) return;
    $('od-bind-build').addEventListener('click', function () { build(); });
    $('od-bind-verify').addEventListener('click', verify);
    $('od-bind-case').addEventListener('click', saveToCase);
    $('od-bind-export').addEventListener('click', exportManifest);
    $('od-bind-print').addEventListener('click', printBinder);
    $('od-bind-red-add').addEventListener('click', addRedaction);
    $('od-bind-copy').addEventListener('click', function () { if (manifest) M.copy(manifest.payload.merkleRoot, 'Merkle root copied'); });
    var saved = M.read(BIND_KEY, null);
    if (saved && saved.payload) { manifest = saved; render(); }
  }
  window.odBinderBuild = build;
  window.odBinderVerify = verify;
  window.odBinderAddRedaction = addRedaction;
  window.odBinderExport = exportManifest;
  window.odBinderSaveCase = saveToCase;
  window.odBinderHtml = function () { return manifestHtml(); };
  window.odBinderState = function () { return manifest; };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
})();
