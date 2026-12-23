/* v9.728: Similar images - local perceptual dHash/aHash matching across screenshot archive and case evidence images. */
(function () {
  'use strict';
  var hashCache = {};
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function setStatus(msg, bad) { var el = $('od-similar-status'); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function fmtTime(v) { try { var d = v ? new Date(v) : null; return d && isFinite(d.getTime()) ? d.toLocaleString() : ''; } catch (e) { return ''; } }
  function fmtBytes(n) { n = Number(n) || 0; if (n < 1024) return n + ' B'; if (n < 1048576) return (n / 1024).toFixed(1) + ' KB'; return (n / 1048576).toFixed(2) + ' MB'; }
  function dataUrlToBlob(du) {
    try {
      var m = /^data:([^;,]+)?(;base64)?,([\s\S]*)$/i.exec(String(du || ''));
      if (!m) return null;
      var mime = m[1] || 'image/png', bin = m[2] ? atob(m[3]) : decodeURIComponent(m[3]);
      var u8 = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      return new Blob([u8], { type: mime });
    } catch (e) { return null; }
  }
  function collectCandidates() {
    var out = [];
    var shotPromise = (typeof window.odShotList === 'function') ? window.odShotList().catch(function () { return []; }) : Promise.resolve([]);
    return shotPromise.then(function (shots) {
      (Array.isArray(shots) ? shots : []).forEach(function (s) {
        if (!s || !s.blob) return;
        out.push({
          key: 'archive:' + s.id, source: 'archive', id: s.id || '', name: s.name || 'screenshot',
          thumb: s.thumb || '', blob: s.blob, dataUrl: '', sha256: s.sha256 || '', size: s.size || s.blob.size || 0,
          capturedAt: s.capturedAt || '', sourceUrl: s.sourceUrl || '', note: s.note || '', ocr: s.ocr || '', caseId: '', caseTitle: ''
        });
      });
      var cdoc = read('hugin_case_management_v1', { cases: [] });
      var cases = Array.isArray(cdoc.cases) ? cdoc.cases : [];
      cases.forEach(function (c) {
        if (!c || !c.id) return;
        var ctitle = String(c.title || c.id);
        (Array.isArray(c.findings) ? c.findings : []).forEach(function (f) {
          if (!f) return;
          var base = 'case:' + c.id + ':' + (f.id || '');
          var evs = Array.isArray(f.evidence) ? f.evidence : [];
          var added = 0;
          evs.forEach(function (ev, ei) {
            if (!ev) return;
            var du = String(ev.value || ev.dataUrl || '');
            if (!/^data:image\//i.test(du)) return;
            added++;
            out.push({
              key: base + ':ev' + ei + ':' + (ev.sha256 || ''), source: 'case', id: (f.id || '') + ':' + ei, name: ev.title || f.title || ('Evidence image ' + (ei + 1)),
              thumb: du, blob: null, dataUrl: du, sha256: ev.sha256 || '', size: ev.size || du.length,
              capturedAt: ev.capturedAt || f.createdAt || f.addedAt || '', sourceUrl: f.url || '', note: f.description || '', ocr: '',
              caseId: c.id, caseTitle: ctitle, findingId: f.id || '', findingTitle: f.title || ''
            });
          });
          var direct = String(f.dataUrl || f.image || f.imageData || '');
          if (!added && /^data:image\//i.test(direct)) {
            out.push({
              key: base + ':direct', source: 'case', id: f.id || '', name: f.title || 'Case image',
              thumb: direct, blob: null, dataUrl: direct, sha256: (Array.isArray(f.evidence) && f.evidence[0] && f.evidence[0].sha256) || '', size: direct.length,
              capturedAt: f.createdAt || f.addedAt || '', sourceUrl: f.url || '', note: f.description || '', ocr: '',
              caseId: c.id, caseTitle: ctitle, findingId: f.id || '', findingTitle: f.title || ''
            });
          }
        });
      });
      var evDoc = read('hugin_evidence_library_v1', { items: [] });
      var evItems = Array.isArray(evDoc.items) ? evDoc.items : [];
      evItems.forEach(function (it) {
        if (!it) return;
        var du = String(it.dataUrl || it.image || '');
        if (!/^data:image\//i.test(du)) return;
        out.push({
          key: 'evidence:' + (it.id || it.sha256 || ''), source: 'evidence', id: it.id || '', name: it.title || it.tool || 'Evidence image',
          thumb: du, blob: null, dataUrl: du, sha256: it.sha256 || '', size: it.size || du.length,
          capturedAt: it.capturedAt || '', sourceUrl: it.url || '', note: it.text || '', ocr: '', caseId: it.caseId || '', caseTitle: it.caseId || ''
        });
      });
      var seen = {}, unique = [];
      out.forEach(function (c) {
        var k = c.source + ':' + (c.id || '') + ':' + (c.sha256 || '') + ':' + (c.dataUrl ? c.dataUrl.length : 0);
        if (seen[k]) return; seen[k] = 1; unique.push(c);
      });
      return unique;
    });
  }
  async function candidateHashes(c) {
    var ck = c.key + ':v1';
    if (hashCache[ck]) return hashCache[ck];
    var src = c.blob || c.dataUrl;
    if (!src) return null;
    var h = await window.odImageHashes(src);
    hashCache[ck] = h;
    return h;
  }
  function scoreClass(v, exact) { return exact || v >= 90 ? 'is-ok' : v >= 75 ? 'is-warn' : 'is-low'; }
  function renderQuery(q) {
    var box = $('od-similar-query'); if (!box) return;
    if (!q) { box.innerHTML = ''; return; }
    box.innerHTML = '<img src="' + esc(q.preview) + '" alt="Query image"/>' +
      '<div><b>' + esc(q.name) + '</b><br><small>' + esc(q.width + '×' + q.height) + ' · ' + esc(fmtBytes(q.size)) + ' · SHA-256 ' + esc(String(q.hash || '').slice(0, 16)) + '…</small><br>' +
      '<small>dHash <code>' + esc(q.dHash) + '</code> · aHash <code>' + esc(q.aHash) + '</code></small></div>';
  }
  function renderResults(last) {
    var box = $('od-similar-results'); if (!box) return;
    if (!last) { box.innerHTML = ''; return; }
    if (!last.results.length) {
      box.innerHTML = '<div class="od-similar-empty">' + (last.candidatesCount ? 'No comparable local images found.' : 'No archived screenshots or embedded case evidence images found to compare against. Archive a screenshot or attach an image to a case first.') + '</div>';
      return;
    }
    box.innerHTML = last.results.map(function (r) {
      var exact = !!r.exact;
      var cls = scoreClass(r.score, exact);
      var open = r.sourceUrl ? '<a href="' + esc(r.sourceUrl) + '" target="_blank" rel="noopener noreferrer">Source ↗</a>' : '';
      var caseBtn = r.caseId ? ' <button type="button" class="btn btn-secondary btn-sm" data-sim-case="' + esc(r.caseId) + '">Open case</button>' : '';
      return '<div class="od-similar-card-item" data-sim-source="' + esc(r.source) + '">' +
        '<img class="od-similar-th" src="' + esc(r.thumb) + '" alt="' + esc(r.name) + '" loading="lazy"/>' +
        '<div class="od-similar-info"><b>' + esc(r.name) + '</b>' +
        '<span class="od-similar-score ' + cls + '">' + (exact ? 'Exact match · ' : '') + Math.round(r.score) + '% similarity</span>' +
        '<small>dHash ' + r.dHashSim.toFixed(1) + '% · aHash ' + r.aHashSim.toFixed(1) + '%</small>' +
        '<small>' + esc(r.source === 'archive' ? 'Screenshot archive' : r.source === 'case' ? ('Case: ' + (r.caseTitle || r.caseId)) : 'Evidence library') + (r.capturedAt ? ' · ' + esc(fmtTime(r.capturedAt)) : '') + '</small>' +
        (r.sha256 ? '<small>SHA-256 ' + esc(String(r.sha256).slice(0, 16)) + '…</small>' : '') +
        (open || caseBtn ? '<small>' + open + caseBtn + '</small>' : '') +
        '</div></div>';
    }).join('');
  }
  async function run() {
    var fileInput = $('od-similar-file'), btn = $('od-similar-run');
    var file = fileInput && fileInput.files && fileInput.files[0];
    if (!file) {
      var aiInput = $('ai-img-input');
      if (aiInput && aiInput.files && aiInput.files[0]) file = aiInput.files[0];
    }
    if (!file) { setStatus('Choose a query image first.', true); return null; }
    if (typeof window.odImageHashes !== 'function') { setStatus('Image hashing module is not ready.', true); return null; }
    setStatus('Comparing query image locally…'); if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, true, 'Comparing…'); else btn.disabled = true; }
    var previewUrl = '';
    try {
      previewUrl = URL.createObjectURL(file);
      var qh = await window.odImageHashes(file);
      var query = { name: file.name || 'query image', size: file.size || 0, type: file.type || '', width: qh.width, height: qh.height, hash: qh.hash || '', dHash: qh.dHash, aHash: qh.aHash, preview: previewUrl };
      renderQuery(query);
      var candidates = await collectCandidates();
      setStatus('Comparing against ' + candidates.length + ' local image' + (candidates.length === 1 ? '' : 's') + '…');
      var results = [];
      for (var i = 0; i < candidates.length; i++) {
        var c = candidates[i];
        try {
          var ch = await candidateHashes(c);
          if (!ch) continue;
          var sim = window.odImageSimilarity(query, ch);
          var exact = !!(query.hash && c.sha256 && query.hash === c.sha256);
          results.push({
            source: c.source, id: c.id, name: c.name, thumb: c.thumb || c.dataUrl || '', caseId: c.caseId || '', caseTitle: c.caseTitle || '',
            sourceUrl: c.sourceUrl || '', sha256: c.sha256 || '', capturedAt: c.capturedAt || '', size: c.size || 0,
            width: ch.width, height: ch.height, dHash: ch.dHash, aHash: ch.aHash,
            dHashSim: exact ? 100 : sim.dHashSim, aHashSim: exact ? 100 : sim.aHashSim,
            score: exact ? 100 : sim.score, exact: exact
          });
        } catch (e) { /* skip unreadable candidate */ }
      }
      results.sort(function (a, b) { if (a.exact !== b.exact) return a.exact ? -1 : 1; if (b.score !== a.score) return b.score - a.score; return String(a.name).localeCompare(String(b.name)); });
      var shown = results.slice(0, 60);
      var last = {
        query: { name: query.name, size: query.size, type: query.type, width: query.width, height: query.height, hash: query.hash, dHash: query.dHash, aHash: query.aHash },
        candidatesCount: candidates.length, matchedCount: results.length, results: shown, at: new Date().toISOString()
      };
      window._odImgSimilarLast = last;
      renderResults(last);
      var badge = $('od-similar-count'); if (badge) badge.textContent = String(results.length);
      if (!candidates.length) setStatus('No local images to compare against yet.', true);
      else if (!results.length) setStatus('Compared ' + candidates.length + ' local images, but none could be decoded.', true);
      else setStatus('Compared ' + candidates.length + ' local image' + (candidates.length === 1 ? '' : 's') + ': ' + results.length + ' ranked, top ' + Math.round(results[0].score) + '% similar (' + results[0].name + ').');
      return last;
    } catch (e) {
      setStatus('Could not compare image: ' + String((e && e.message) || e), true);
      return null;
    } finally {
      if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, false); else btn.disabled = false; }
    }
  }
  function openCase(caseId) {
    try {
      if (typeof window.huginCaseSetActive === 'function') window.huginCaseSetActive(caseId);
      localStorage.setItem('od-case-active', caseId);
      var li = document.querySelector('li[data-case-tab]');
      if (li) li.click();
    } catch (e) {}
  }
  function wire() {
    var btn = $('od-similar-run'); if (btn) btn.addEventListener('click', run);
    var file = $('od-similar-file'); if (file) file.addEventListener('change', function () {
      var f = file.files && file.files[0];
      if (!f) { renderQuery(null); return; }
      var url = URL.createObjectURL(f);
      var q = $('od-similar-query');
      if (q) q.innerHTML = '<img src="' + esc(url) + '" alt="Query image"/><div><b>' + esc(f.name) + '</b><br><small>' + esc(fmtBytes(f.size)) + ' · ready to compare</small></div>';
      setStatus('Query image selected. Click Find similar images.');
    });
    var box = $('od-similar-results'); if (box) box.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-sim-case]') : null;
      if (b) openCase(b.getAttribute('data-sim-case'));
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
  window.odImageSimilarRun = run;
  window.odImageSimilarState = function () { return window._odImgSimilarLast || null; };
  window.odImageSimilarCandidates = collectCandidates;
})();
