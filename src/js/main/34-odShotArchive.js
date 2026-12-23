/* v9.623: Screenshot archive - local evidence gallery (IndexedDB), SHA-256, attach to case. */
(function () {
  'use strict';
  var DB = 'hugin_shots_v1', STORE = 'shots', META = 'hugin_shot_meta_v1';
  var db = null, shots = [];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function openDb() {
    return new Promise(function (res, rej) {
      if (db) return res(db);
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(STORE, { keyPath: 'id' }); };
      r.onsuccess = function () { db = r.result; res(db); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function tx(mode) { return db.transaction(STORE, mode).objectStore(STORE); }
  function loadAll() { return openDb().then(function () { return new Promise(function (res) { var r = tx('readonly').getAll(); r.onsuccess = function () { shots = r.result || []; res(shots); }; r.onerror = function () { res(shots); }; }); }); }
  function put(rec) { return openDb().then(function () { return new Promise(function (res, rej) { var r = tx('readwrite').put(rec); r.onsuccess = function () { res(); }; r.onerror = function () { rej(r.error); }; }); }); }
  function del(id) { return openDb().then(function () { return new Promise(function (res) { var r = tx('readwrite').delete(id); r.onsuccess = r.onerror = function () { res(); }; }); }); }
  function sha256(buf) { return crypto.subtle.digest('SHA-256', buf).then(function (h) { return [].map.call(new Uint8Array(h), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }); }
  function blobToDataUrl(b) { return new Promise(function (res) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.readAsDataURL(b); }); }
  function thumb(dataUrl) {
    return new Promise(function (res) {
      var img = new Image();
      img.onload = function () {
        var max = 320, w = img.width, h = img.height, s = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        try { res(c.toDataURL('image/jpeg', 0.7)); } catch (e) { res(dataUrl); }
      };
      img.onerror = function () { res(dataUrl); };
      img.src = dataUrl;
    });
  }
  function toast(m, k) { if (window.odToast) odToast(m, k || 'success'); }
  var shotQuery = '';
  /* v9.704: best-effort native OCR at archive time (TextDetector); never blocks archiving. */
  function readOcr(blob) {
    return new Promise(function (res) {
      try {
        var TD = window.TextDetector || (typeof TextDetector !== 'undefined' ? TextDetector : null);
        if (!TD || !window.createImageBitmap) return res('');
        createImageBitmap(blob).then(function (bmp) {
          return new TD().detect(bmp).then(function (blocks) {
            res((blocks || []).map(function (b) { return b.rawValue; }).filter(Boolean).join(' ').slice(0, 2000));
          }, function () { res(''); });
        }, function () { res(''); });
      } catch (e) { res(''); }
    });
  }
  function hay(s) { return [s.name, s.note, s.sourceUrl, s.sha256, s.ocr || ''].join(' ').toLowerCase(); }

  function addBlob(blob, sourceUrl, note) {
    if (!blob || !/^image\//.test(blob.type || '')) { toast('Only image files are supported', 'warn'); return Promise.resolve(); }
    if (shots.length >= 300) { toast('Archive is full (300) - delete some first', 'warn'); return Promise.resolve(); }
    return blob.arrayBuffer().then(sha256).then(function (h) {
      return Promise.all([blobToDataUrl(blob), readOcr(blob)]).then(function (rr) {
        var du = rr[0], ocr = rr[1];
        return thumb(du).then(function (th) {
          var rec = { id: 'sh_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6), name: blob.name || 'screenshot', type: blob.type, size: blob.size, sha256: h, sourceUrl: sourceUrl || '', note: note || '', ocr: ocr || '', capturedAt: new Date().toISOString(), blob: blob, thumb: th };
          return put(rec).then(function () { shots.unshift(rec); render(); toast('Screenshot archived'); return rec; });
        });
      });
    }).catch(function () { toast('Could not read the image', 'error'); });
  }

  function card() { return document.getElementById('od-shot-card'); }
  function render() {
    var box = document.getElementById('od-shot-gallery'); if (!box) return;
    var cnt = document.getElementById('od-shot-count'); if (cnt) cnt.textContent = String(shots.length);
    if (!shots.length) { box.innerHTML = '<div class="od-shot-empty">No screenshots yet. Upload, paste (Ctrl+V) or drop images here.</div>'; return; }
    var q = String(shotQuery || '').trim().toLowerCase();
    var shown = q ? shots.filter(function (s) { return hay(s).indexOf(q) >= 0; }) : shots;
    if (!shown.length) { box.innerHTML = '<div class="od-shot-empty">No screenshots match the search.</div>'; return; }
    box.innerHTML = shown.map(function (s) {
      return '<div class="od-shot-item" data-shot="' + esc(s.id) + '">' +
        '<img class="od-shot-th" src="' + esc(s.thumb) + '" alt="' + esc(s.name) + '" loading="lazy">' +
        '<div class="od-shot-meta"><b>' + esc(s.name) + '</b>' +
        '<small>' + esc((s.sha256 || '').slice(0, 12)) + '… · ' + esc(String(s.size)) + ' B</small>' +
        (s.sourceUrl ? '<small class="od-shot-src">' + esc(s.sourceUrl) + '</small>' : '') +
        (s.ocr ? '<small class="od-shot-ocr" title="' + esc(s.ocr.slice(0, 400)) + '">' + esc(s.ocr.slice(0, 80)) + (s.ocr.length > 80 ? '…' : '') + '</small>' : '') +
        '<div class="od-shot-act">' +
        '<button type="button" data-shot-view="' + esc(s.id) + '">View</button>' +
        '<button type="button" data-shot-case="' + esc(s.id) + '">To case</button>' +
        '<button type="button" data-shot-dl="' + esc(s.id) + '">Download</button>' +
        '<button type="button" data-shot-del="' + esc(s.id) + '">✕</button>' +
        '</div></div></div>';
    }).join('');
  }

  function find(id) { return shots.filter(function (s) { return s.id === id; })[0]; }
  function view(id) {
    var s = find(id); if (!s) return;
    var url = URL.createObjectURL(s.blob);
    var ov = document.createElement('div'); ov.className = 'od-shot-modal';
    ov.innerHTML = '<div class="od-shot-modal-box"><div class="od-shot-modal-head"><b>' + esc(s.name) + '</b><button type="button" class="od-shot-x">✕</button></div>' +
      '<img src="' + url + '" alt="' + esc(s.name) + '"><div class="od-shot-modal-meta"><code>' + esc(s.sha256) + '</code>' +
      '<label>Source URL <input type="text" class="od-shot-url" value="' + esc(s.sourceUrl) + '" placeholder="https://…"></label>' +
      '<label>Note <input type="text" class="od-shot-note" value="' + esc(s.note) + '" placeholder="What does this show?"></label>' +
      '<button type="button" class="od-shot-save">Save metadata</button></div></div>';
    document.body.appendChild(ov);
    function close() { URL.revokeObjectURL(url); ov.remove(); }
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.classList.contains('od-shot-x')) close(); });
    ov.querySelector('.od-shot-save').addEventListener('click', function () {
      s.sourceUrl = ov.querySelector('.od-shot-url').value.trim(); s.note = ov.querySelector('.od-shot-note').value.trim();
      put(s).then(function () { render(); toast('Metadata saved'); close(); });
    });
  }
  function toCase(id) {
    var s = find(id); if (!s) return;
    if (typeof window.huginCaseAddShot !== 'function') { toast('Case module not ready', 'error'); return; }
    blobToDataUrl(s.blob).then(function (du) { window.huginCaseAddShot({ name: s.name, sha256: s.sha256, size: s.size, sourceUrl: s.sourceUrl, note: s.note, capturedAt: s.capturedAt, dataUrl: du }); });
  }
  function download(id) { var s = find(id); if (!s) return; var a = document.createElement('a'); a.href = URL.createObjectURL(s.blob); a.download = s.name || 'screenshot.png'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); }
  function remove(id) { del(id).then(function () { shots = shots.filter(function (s) { return s.id !== id; }); render(); }); }
  function exportManifest() {
    var man = shots.map(function (s) { return { id: s.id, name: s.name, type: s.type, size: s.size, sha256: s.sha256, sourceUrl: s.sourceUrl, note: s.note, ocr: (s.ocr || '').slice(0, 2000), capturedAt: s.capturedAt }; });
    var txt = JSON.stringify({ app: 'HUGIN', kind: 'screenshot-archive', exportedAt: new Date().toISOString(), count: man.length, shots: man }, null, 2);
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = 'hugin-screenshot-archive.json'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  function build() {
    var tab = document.getElementById('bc-img-tab'); if (!tab || card()) return;
    var grid = tab.querySelector('.grid-2') || tab;
    var d = document.createElement('details'); d.className = 'card'; d.id = 'od-shot-card';
    d.innerHTML = '<summary><span>Screenshot archive</span><span class="od-sum-count" id="od-shot-count">0</span></summary>' +
      '<div class="od-shot-body">' +
      '<p class="od-shot-hint">Local evidence gallery. Images are hashed (SHA-256) and stored only in this browser. Attach them to the active case.</p>' +
      '<div class="od-shot-drop" id="od-shot-drop">Drop images here, paste (Ctrl+V), or <label class="od-shot-pick">choose files<input type="file" id="od-shot-file" accept="image/*" multiple hidden></label></div>' +
      '<input type="search" id="od-shot-search" class="od-shot-search" placeholder="Search screenshots (name, note, source, OCR text)…" aria-label="Search screenshots"/>' +
      '<div class="od-shot-actions"><button type="button" id="od-shot-export">Export manifest</button><button type="button" id="od-shot-clear">Clear all</button></div>' +
      '<div class="od-shot-gallery" id="od-shot-gallery"></div>' +
      '</div>';
    grid.appendChild(d);
    document.getElementById('od-shot-file').addEventListener('change', function (e) { [].forEach.call(e.target.files || [], function (f) { addBlob(f, '', ''); }); e.target.value = ''; });
    var drop = document.getElementById('od-shot-drop');
    drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('over'); });
    drop.addEventListener('dragleave', function () { drop.classList.remove('over'); });
    drop.addEventListener('drop', function (e) { e.preventDefault(); drop.classList.remove('over'); [].forEach.call((e.dataTransfer && e.dataTransfer.files) || [], function (f) { addBlob(f, '', ''); }); });
    document.getElementById('od-shot-export').addEventListener('click', exportManifest);
    document.getElementById('od-shot-search').addEventListener('input', function (e) { shotQuery = e.target.value || ''; render(); });
    document.getElementById('od-shot-clear').addEventListener('click', async function () { if (!(window.odAsk ? await window.odAsk('Delete all archived screenshots?', { danger: true, title: 'Clear screenshot archive' }) : confirm('Delete all archived screenshots?'))) return; openDb().then(function () { return new Promise(function (res) { var r = tx('readwrite').clear(); r.onsuccess = r.onerror = function () { res(); }; }); }).then(function () { shots = []; render(); }); });
    d.addEventListener('click', function (e) {
      var t = e.target;
      if (t.dataset.shotView) view(t.dataset.shotView);
      else if (t.dataset.shotCase) toCase(t.dataset.shotCase);
      else if (t.dataset.shotDl) download(t.dataset.shotDl);
      else if (t.dataset.shotDel) remove(t.dataset.shotDel);
    });
    document.addEventListener('paste', function (e) {
      var tabEl = document.getElementById('bc-img-tab'); if (!tabEl || !tabEl.classList.contains('active')) return;
      var items = (e.clipboardData && e.clipboardData.items) || [];
      [].forEach.call(items, function (it) { if (it.type && /^image\//.test(it.type)) { var f = it.getAsFile(); if (f) addBlob(f, '', ''); } });
    });
    loadAll().then(render);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
  window.addEventListener('load', function () { build(); loadAll().then(render); });
  window.odShotAdd = addBlob;
  window.odShotList = function () { return loadAll().then(function () { return shots.slice(); }); };
  window.odShotRefresh = function () { return loadAll().then(function () { render(); return shots.slice(); }); };
  window.odShotSearch = function (q) { shotQuery = String(q == null ? '' : q); var inp = document.getElementById('od-shot-search'); if (inp) inp.value = shotQuery; render(); return shots.filter(function (s) { return !shotQuery.trim() || hay(s).indexOf(shotQuery.trim().toLowerCase()) >= 0; }).length; };
})();
