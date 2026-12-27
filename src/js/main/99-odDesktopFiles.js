/* v9.733: Desktop helper extensions - folder hashing + watch diff, mail/database inspection, bulk OCR, case evidence export. */
(function () {
  'use strict';
  var M = window.odMega;
  if (!M) return;
  var SNAP_KEY = 'hugin_folder_snap_v1', INSPECT_KEY = 'hugin_inspect_v1', OCR_KEY = 'hugin_ocr_bulk_v1';
  var $ = M.$, esc = M.esc;
  var lastDiff = null, lastInspect = null, lastOcr = null;

  function fileName(f) { return String(f && (f.webkitRelativePath || f.name) || 'file').replace(/^\/+/, ''); }
  async function hashFiles(files) {
    var arr = Array.from(files || []).slice(0, 300), out = [];
    for (var i = 0; i < arr.length; i++) {
      var f = arr[i]; if (!f) continue;
      var buf;
      try { buf = await f.arrayBuffer(); } catch (e) { try { buf = new Uint8Array(await new Response(f).arrayBuffer()).buffer; } catch (e2) { buf = new ArrayBuffer(0); } }
      var sha = await M.sha256Hex(buf);
      out.push({ name: fileName(f), size: Number(f.size || (buf && buf.byteLength) || 0), hash: sha, type: f.type || '' });
    }
    out.sort(function (a, b) { return a.name.localeCompare(b.name); });
    var root = await M.sha256Hex(out.map(function (x) { return x.hash + '  ' + x.name; }).join('\n') || 'EMPTY');
    return { at: M.nowIso(), root: root, count: out.length, files: out, totalBytes: out.reduce(function (s, x) { return s + x.size; }, 0) };
  }
  function diffManifests(prev, cur) {
    var pm = {}, cm = {}, out = { new: [], changed: [], deleted: [] };
    (prev && prev.files || []).forEach(function (f) { pm[f.name] = f; });
    (cur && cur.files || []).forEach(function (f) { cm[f.name] = f; });
    Object.keys(cm).forEach(function (n) { if (!pm[n]) out.new.push(cm[n]); else if (pm[n].hash !== cm[n].hash) out.changed.push(cm[n]); });
    Object.keys(pm).forEach(function (n) { if (!cm[n]) out.deleted.push(pm[n]); });
    return out;
  }
  async function hashFolder(files) {
    var cur = await hashFiles(files);
    var prev = M.read(SNAP_KEY, null);
    lastDiff = { cur: cur, prev: prev, diff: diffManifests(prev, cur), at: M.nowIso() };
    M.write(SNAP_KEY, cur);
    renderHash(lastDiff);
    M.status('od-lf-status', 'Folder hashed · ' + cur.count + ' file(s) · root ' + cur.root.slice(0, 16) + '…' + (prev ? ' · ' + lastDiff.diff.new.length + ' new · ' + lastDiff.diff.changed.length + ' changed · ' + lastDiff.diff.deleted.length + ' deleted' : ' · first snapshot'), false);
    return lastDiff;
  }
  function renderHash(d) {
    var box = $('od-lf-hash-out'); if (!box) return;
    if (!d) { box.innerHTML = '<div class="od-mega-note">No folder snapshot yet. Choose a folder to hash every file and compare it with the previous snapshot.</div>'; return; }
    var cur = d.cur || d, diff = d.diff || { new: [], changed: [], deleted: [] };
    var html = '<div class="od-mega-stats"><div class="od-mega-stat"><b>' + cur.count + '</b><span>Files</span></div><div class="od-mega-stat"><b>' + (cur.totalBytes / 1024).toFixed(1) + '</b><span>KB total</span></div><div class="od-mega-stat"><b>' + diff.new.length + '</b><span>New</span></div><div class="od-mega-stat"><b>' + diff.changed.length + '</b><span>Changed</span></div><div class="od-mega-stat"><b>' + diff.deleted.length + '</b><span>Deleted</span></div></div>';
    html += '<div class="od-mega-code">Folder root SHA-256: ' + esc(cur.root) + '</div>';
    var rows = [].concat(diff.new.map(function (f) { return ['new', f]; }), diff.changed.map(function (f) { return ['changed', f]; }), (cur.files || []).slice(0, 60).map(function (f) { return ['', f]; }));
    html += '<div class="od-mega-table-wrap"><table class="od-mega-table"><thead><tr><th>State</th><th>File</th><th>Bytes</th><th>SHA-256</th></tr></thead><tbody>' + rows.slice(0, 80).map(function (r) { return '<tr><td>' + (r[0] ? '<span class="od-mega-chip ' + (r[0] === 'changed' ? 'kw' : 'ok') + '">' + r[0] + '</span>' : '') + '</td><td>' + esc(r[1].name) + '</td><td>' + r[1].size + '</td><td class="mono">' + esc(String(r[1].hash).slice(0, 20)) + '…</td></tr>'; }).join('') + '</tbody></table></div>';
    box.innerHTML = html;
  }
  async function addDiffToCase() {
    if (!lastDiff) { M.status('od-lf-status', 'Hash a folder first.', true); return null; }
    var changed = [].concat(lastDiff.diff.new, lastDiff.diff.changed);
    if (!changed.length) { M.status('od-lf-status', 'No new or changed files to add.', true); return null; }
    var items = changed.slice(0, 100).map(function (f) { return { type: 'device', value: f.name + ' · ' + f.hash.slice(0, 16), title: 'Folder watch: ' + f.name, summary: 'File ' + f.name + '\nSize ' + f.size + ' bytes\nSHA-256 ' + f.hash }; });
    items.unshift({ type: 'other', value: 'Folder snapshot ' + lastDiff.cur.root, title: 'Folder snapshot · ' + lastDiff.cur.count + ' files', summary: 'Root: ' + lastDiff.cur.root + '\nNew: ' + lastDiff.diff.new.length + ' · changed: ' + lastDiff.diff.changed.length + ' · deleted: ' + lastDiff.diff.deleted.length });
    var res = await M.addIndicators(items, { source: 'Folder watch', tag: 'folder-watch', title: 'Folder snapshot', description: 'Hashed folder snapshot with new/changed files.', caseSummary: 'Local folder hashing and watch diff.' });
    try { if (window.huginCaseNoteAdd) window.huginCaseNoteAdd('Folder watch: ' + changed.length + ' new/changed file(s) · root ' + lastDiff.cur.root); } catch (e) {}
    try { if (window.huginEvidenceSave) await window.huginEvidenceSave({ title: 'Folder snapshot manifest', tool: 'Local files & folder watch', text: JSON.stringify({ snapshot: lastDiff.cur, diff: lastDiff.diff }, null, 2), kind: 'folder-watch', tags: ['folder', 'hash'], caseId: res && res.caseId }); } catch (e) {}
    M.status('od-lf-status', 'Added ' + changed.length + ' new/changed file(s) to case "' + ((res && res.caseTitle) || '') + '".', false);
    M.toast('Folder diff saved to case', 'success');
    return res;
  }

  function extractPrintable(buf) {
    var a = new Uint8Array(buf), runs = [], cur = '';
    for (var i = 0; i < a.length && runs.length < 4000; i++) {
      var b = a[i];
      if ((b >= 32 && b <= 126) || b === 9) { cur += String.fromCharCode(b); if (cur.length > 4000) { runs.push(cur.slice(0, 4000)); cur = ''; } }
      else if (b === 10 || b === 13) { if (cur.length >= 4) runs.push(cur); cur = ''; }
      else { if (cur.length >= 4) runs.push(cur); cur = ''; }
    }
    if (cur.length >= 4) runs.push(cur);
    return runs.join('\n');
  }
  function extractFromText(text) {
    text = String(text || '');
    var out = { emails: [], phones: [], urls: [], domains: [], wallets: [], ibans: [] };
    function push(a, v) { v = String(v || '').trim(); if (v && a.indexOf(v) < 0) a.push(v); }
    (text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || []).forEach(function (v) { push(out.emails, v.toLowerCase()); });
    (text.match(/\b0x[a-fA-F0-9]{8,}\b/g) || []).forEach(function (v) { push(out.wallets, v); });
    (text.match(/\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/g) || []).forEach(function (v) { if (M.validIban(v)) push(out.ibans, v); });
    (text.match(/https?:\/\/[^\s"'<>]+/gi) || []).forEach(function (v) { push(out.urls, v); try { var h = new URL(v).hostname.toLowerCase(); if (h) push(out.domains, h); } catch (e) {} });
    (text.match(/(?:\+?\d[\d ().-]{7,}\d)/g) || []).forEach(function (v) { var d = v.replace(/\D/g, ''); if (d.length >= 8 && d.length <= 16) push(out.phones, v.trim()); });
    return out;
  }
  async function inspectFiles(files) {
    var arr = Array.from(files || []).slice(0, 40), res = [];
    for (var i = 0; i < arr.length; i++) {
      var f = arr[i]; if (!f) continue;
      var buf; try { buf = await f.arrayBuffer(); } catch (e) { buf = new ArrayBuffer(0); }
      var bytes = new Uint8Array(buf), head = bytes.slice(0, 64);
      var headStr = ''; for (var j = 0; j < head.length; j++) headStr += String.fromCharCode(head[j]);
      var kind = 'binary';
      var headTrim = headStr.replace(/^\u0000+/, '');
      if (headStr.indexOf('SQLite format 3') === 0 || headTrim.indexOf('SQLite format 3') === 0) kind = 'sqlite';
      else if (headStr.indexOf('!BDN') === 0 || headStr.indexOf('!BD') === 0) kind = 'pst';
      else if (/^(From |From:)/i.test(headStr) && /^(From|Subject|Date|To):/m.test(headStr)) kind = 'email';
      else if (/^\s*</.test(headStr) || /\.(txt|json|csv|log|md)$/i.test(f.name || '')) kind = 'text';
      var text = extractPrintable(buf);
      var ent = extractFromText(text);
      var row = { name: fileName(f), size: Number(f.size || 0), sha256: await M.sha256Hex(buf), kind: kind, entities: ent, printableChars: text.length, preview: text.slice(0, 1600) };
      res.push(row);
    }
    lastInspect = { at: M.nowIso(), files: res };
    M.write(INSPECT_KEY, { version: 1, result: lastInspect });
    renderInspect();
    M.status('od-lf-status', 'Inspected ' + res.length + ' file(s) · ' + res.reduce(function (s, x) { return s + Object.keys(x.entities).reduce(function (a, k) { return a + x.entities[k].length; }, 0); }, 0) + ' indicator(s) extracted.', false);
    return lastInspect;
  }
  function renderInspect() {
    var box = $('od-lf-inspect-out'); if (!box) return;
    if (!lastInspect) { box.innerHTML = '<div class="od-mega-note">No files inspected yet. Supports SQLite, PST, MBOX/EML and text/binary string extraction.</div>'; return; }
    var html = '<div class="od-mega-list">' + lastInspect.files.map(function (f) {
      var counts = Object.keys(f.entities).filter(function (k) { return f.entities[k].length; }).map(function (k) { return k + ' ' + f.entities[k].length; }).join(' · ');
      return '<div class="od-mega-row"><strong>' + esc(f.name) + '</strong> <span class="od-mega-chip">' + esc(f.kind) + '</span> <span class="meta">' + f.size + ' bytes · SHA-256 ' + esc(f.sha256.slice(0, 16)) + '…</span>' +
        '<div class="meta">' + esc(counts || 'No indicators extracted') + '</div>' +
        (f.entities.emails.length ? '<div class="od-mega-chips" style="margin-top:4px">' + f.entities.emails.slice(0, 5).concat(f.entities.wallets, f.entities.ibans, f.entities.urls).slice(0, 8).map(function (v) { return '<span class="od-mega-chip">' + esc(v) + '</span>'; }).join('') + '</div>' : '') +
        '<details class="od-mega-details"><summary>Printable preview</summary><pre class="od-mega-code" style="white-space:pre-wrap;max-height:160px;overflow:auto">' + esc(f.preview.slice(0, 1000)) + '</pre></details></div>';
    }).join('') + '</div>';
    box.innerHTML = html;
  }
  async function inspectToCase() {
    if (!lastInspect || !lastInspect.files.length) { M.status('od-lf-status', 'Inspect a file first.', true); return null; }
    var items = [], seen = {};
    lastInspect.files.forEach(function (f) {
      Object.keys(f.entities).forEach(function (k) {
        var type = { emails: 'email', phones: 'phone', urls: 'domain', domains: 'domain', wallets: 'wallet', ibans: 'iban' }[k] || 'other';
        f.entities[k].slice(0, 40).forEach(function (v) { var key = type + ':' + v.toLowerCase(); if (seen[key]) return; seen[key] = 1; items.push({ type: type, value: v, title: 'File extract: ' + v, summary: 'Extracted from ' + f.name + ' (' + f.kind + ') · SHA-256 ' + f.sha256 }); });
      });
      items.push({ type: 'device', value: f.name + ' · ' + f.sha256.slice(0, 16), title: 'File inspected: ' + f.name, summary: 'Kind ' + f.kind + ' · size ' + f.size + '\nSHA-256 ' + f.sha256 + '\nIndicators: ' + Object.keys(f.entities).map(function (k) { return k + '=' + f.entities[k].length; }).join(', ') });
    });
    var res = await M.addIndicators(items, { source: 'Local file inspection', tag: 'file-inspect', title: 'Local file inspection', description: 'Indicators extracted from local mail/database files.', caseSummary: 'Mail/database inspection with string extraction and SHA-256.' });
    try { if (window.huginEvidenceSave) await window.huginEvidenceSave({ title: 'File inspection report', tool: 'Local file inspection', text: JSON.stringify(lastInspect, null, 2), kind: 'file-inspect', tags: ['files', 'inspect'], caseId: res && res.caseId }); } catch (e) {}
    M.status('od-lf-status', 'File inspection saved to case "' + ((res && res.caseTitle) || '') + '".', false);
    return res;
  }
  function exportInspect() {
    if (!lastInspect) { M.status('od-lf-status', 'Inspect a file first.', true); return false; }
    M.download('hugin-file-inspection.json', JSON.stringify(lastInspect, null, 2), 'application/json');
    M.status('od-lf-status', 'Inspection report exported.', false);
    return true;
  }
  async function ocrImages(files) {
    var arr = Array.from(files || []).slice(0, 20);
    if (!arr.length) return { ok: false, error: 'Choose image files first.' };
    var TD = window.TextDetector || (typeof TextDetector !== 'undefined' ? TextDetector : null);
    if (!TD) { lastOcr = { at: M.nowIso(), available: false, error: 'Native TextDetector is not available in this browser.', results: [] }; renderOcr(); M.status('od-lf-status', lastOcr.error, true); return lastOcr; }
    var detector = new TD(), results = [];
    for (var i = 0; i < arr.length; i++) {
      var f = arr[i]; try {
        var bmp = await createImageBitmap(f); var blocks = await detector.detect(bmp); var lines = (blocks || []).map(function (b) { return b.rawText || ''; }).filter(Boolean);
        results.push({ name: fileName(f), text: lines.join('\n'), lines: lines.length }); try { bmp.close(); } catch (e) {}
      } catch (e) { results.push({ name: fileName(f), text: '', lines: 0, error: (e && e.message) || 'OCR failed' }); }
    }
    lastOcr = { at: M.nowIso(), available: true, results: results };
    M.write(OCR_KEY, { version: 1, result: lastOcr });
    renderOcr();
    M.status('od-lf-status', 'Bulk OCR: ' + results.length + ' image(s) processed.', false);
    return lastOcr;
  }
  function renderOcr() {
    var box = $('od-lf-ocr-out'); if (!box) return;
    if (!lastOcr) { box.innerHTML = '<div class="od-mega-note">No bulk OCR run yet. Uses the browser\'s native TextDetector when available.</div>'; return; }
    if (!lastOcr.available) { box.innerHTML = '<div class="od-mega-note">' + esc(lastOcr.error) + '</div>'; return; }
    box.innerHTML = '<div class="od-mega-list">' + lastOcr.results.map(function (r) { return '<div class="od-mega-row"><strong>' + esc(r.name) + '</strong> <span class="meta">' + esc(r.lines) + ' line(s)' + (r.error ? ' · ' + esc(r.error) : '') + '</span><div class="od-mega-code" style="white-space:pre-wrap;margin-top:4px">' + esc(String(r.text || '').slice(0, 800)) + '</div></div>'; }).join('') + '</div>';
  }
  async function ocrToCase() {
    if (!lastOcr || !lastOcr.results || !lastOcr.results.length) { M.status('od-lf-status', 'Run bulk OCR first.', true); return null; }
    var items = lastOcr.results.filter(function (r) { return r.text; }).map(function (r) { return { type: 'other', value: r.name, title: 'Bulk OCR: ' + r.name, summary: r.text.slice(0, 1000) }; });
    if (!items.length) { M.status('od-lf-status', 'No OCR text to save.', true); return null; }
    var res = await M.addIndicators(items, { source: 'Bulk OCR', tag: 'ocr', title: 'Bulk OCR', description: 'Local OCR results from image files.', caseSummary: 'Bulk OCR of image files.' });
    try { if (window.huginEvidenceSave) await window.huginEvidenceSave({ title: 'Bulk OCR results', tool: 'Bulk OCR', text: JSON.stringify(lastOcr, null, 2), kind: 'ocr', tags: ['ocr'], caseId: res && res.caseId }); } catch (e) {}
    M.status('od-lf-status', 'OCR results saved to case.', false);
    return res;
  }
  function init() {
    var card = M.addCard('tools-tab', {
      id: 'od-lf-card', title: 'Local files: folder watch, mail/DB inspect & bulk OCR', badge: 'DESKTOP HELPER',
      sub: 'Hash a whole folder and diff against the last snapshot, inspect SQLite / PST / MBOX / EML and binary files with indicator extraction, and run bulk native OCR. Everything stays local.',
      html: '<div class="od-mega-lbl">Folder hashing & watch diff</div>' +
        '<div class="od-mega-btns"><label class="od-mega-btn" for="od-lf-folder">Choose folder…</label><input id="od-lf-folder" type="file" class="od-file-native" webkitdirectory multiple style="max-width:220px" /><button type="button" class="od-mega-btn" id="od-lf-diff-case">Add new/changed to case</button></div>' +
        '<div id="od-lf-hash-out" class="od-mega-list"></div>' +
        '<div class="od-mega-lbl">Mail / database / binary inspection</div>' +
        '<div class="od-mega-btns"><label class="od-mega-btn" for="od-lf-files">Choose files…</label><input id="od-lf-files" type="file" class="od-file-native" multiple accept=".eml,.mbox,.pst,.sqlite,.db,.sqlite3,.txt,.json,.log,.bin,.dat" style="max-width:220px" /><button type="button" class="od-mega-btn" id="od-lf-inspect">Inspect files</button><button type="button" class="od-mega-btn" id="od-lf-inspect-case">Add extracts to case</button><button type="button" class="od-mega-btn" id="od-lf-inspect-export">Export JSON</button></div>' +
        '<div id="od-lf-inspect-out" class="od-mega-list"></div>' +
        '<div class="od-mega-lbl">Bulk OCR</div>' +
        '<div class="od-mega-btns"><label class="od-mega-btn" for="od-lf-images">Choose images…</label><input id="od-lf-images" type="file" class="od-file-native" multiple accept="image/*" style="max-width:220px" /><button type="button" class="od-mega-btn" id="od-lf-ocr-btn">Run bulk OCR</button><button type="button" class="od-mega-btn" id="od-lf-ocr-case">Save OCR text to case</button></div>' +
        '<div id="od-lf-ocr-out" class="od-mega-list"></div>' +
        '<div class="od-mega-status" id="od-lf-status" role="status" aria-live="polite">Ready. Files are read locally in the browser and never uploaded.</div>'
    });
    if (!card) return;
    var folderEl = $('od-lf-folder');
    if (folderEl) folderEl.addEventListener('change', function () { if (folderEl.files && folderEl.files.length) hashFolder(folderEl.files); });
    var filesEl = $('od-lf-files'), imgEl = $('od-lf-images');
    $('od-lf-diff-case').addEventListener('click', addDiffToCase);
    $('od-lf-inspect').addEventListener('click', function () { if (filesEl && filesEl.files && filesEl.files.length) inspectFiles(filesEl.files); else M.status('od-lf-status', 'Choose files to inspect first.', true); });
    $('od-lf-inspect-case').addEventListener('click', inspectToCase);
    $('od-lf-inspect-export').addEventListener('click', exportInspect);
    $('od-lf-ocr-btn').addEventListener('click', function () { if (imgEl && imgEl.files && imgEl.files.length) ocrImages(imgEl.files); else M.status('od-lf-status', 'Choose images for bulk OCR first.', true); });
    $('od-lf-ocr-case').addEventListener('click', ocrToCase);
    var saved = M.read(SNAP_KEY, null); if (saved) { lastDiff = { cur: saved, prev: null, diff: { new: [], changed: [], deleted: [] } }; renderHash(lastDiff); }
    var ins = M.read(INSPECT_KEY, null); if (ins && ins.result) { lastInspect = ins.result; renderInspect(); }
    var ocr = M.read(OCR_KEY, null); if (ocr && ocr.result) { lastOcr = ocr.result; renderOcr(); }
  }
  window.odLocalFilesHash = hashFolder;
  window.odLocalFilesHashFile = async function (file) { var buf = await file.arrayBuffer(); return { name: fileName(file), size: file.size, sha256: await M.sha256Hex(buf) }; };
  window.odLocalFilesInspect = inspectFiles;
  window.odLocalFilesInspectAddToCase = inspectToCase;
  window.odLocalFilesOcr = ocrImages;
  window.odLocalFilesOcrAddToCase = ocrToCase;
  window.odLocalFilesState = function () { return { diff: lastDiff, inspect: lastInspect, ocr: lastOcr }; };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
})();
