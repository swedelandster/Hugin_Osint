/* v9.722: video multiframe OCR (6-12 frames with timestamps) + OCR text to entities (graph + case via Triage format). */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function setStatus(id, msg, bad) { var el = $(id); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function toast(m, k) { try { if (window.odToast) window.odToast(String(m), k || 'success'); } catch (e) {} }
  function fmtTime(sec) { sec = Math.max(0, Number(sec) || 0); var m = Math.floor(sec / 60), s = sec - m * 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s.toFixed(2).replace(/\.00$/, ''); }
  function textDetector() { try { return window.TextDetector || (typeof TextDetector !== 'undefined' ? TextDetector : null); } catch (e) { return null; } }
  function frameTimes(duration, count) {
    var n = Math.max(6, Math.min(12, Number(count) || 8)), d = Math.max(0.1, Number(duration) || 1), out = [];
    for (var i = 0; i < n; i++) out.push({ index: i + 1, time: d * (i + 0.5) / n });
    return out;
  }
  function seekVideo(video, t) {
    return new Promise(function (resolve, reject) {
      var done = false, timer = setTimeout(function () { if (!done) { done = true; reject(new Error('Seek timeout')); } }, 6000);
      function ok() { if (done) return; done = true; clearTimeout(timer); video.removeEventListener('seeked', ok); resolve(); }
      video.addEventListener('seeked', ok);
      try { video.currentTime = t; } catch (e) { done = true; clearTimeout(timer); reject(e); }
    });
  }
  async function analyzeFrames(frames, detector) {
    var results = [], allText = [], missing = false;
    var TD = detector || textDetector();
    for (var i = 0; i < frames.length; i++) {
      var fr = frames[i], text = '';
      if (fr && fr.text != null) text = String(fr.text);
      else if (fr && fr.dataUrl) {
        if (!TD) { missing = true; text = ''; }
        else {
          try {
            var img = await new Promise(function (res, rej) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = rej; im.src = fr.dataUrl; });
            var blocks = await new TD().detect(img);
            text = (blocks || []).map(function (b) { return b.rawValue || b.text || ''; }).filter(Boolean).join(' ').trim();
          } catch (e) { text = ''; }
        }
      }
      var rec = { index: fr.index != null ? fr.index : i + 1, time: Number(fr.time) || 0, timeLabel: fmtTime(Number(fr.time) || 0), text: text, w: fr.w || 0, h: fr.h || 0 };
      results.push(rec); if (text) allText.push('[' + rec.timeLabel + '] ' + text);
    }
    return { frames: results, text: allText.join('\n'), frameCount: results.length, ocrAvailable: !missing && !!TD, emptyFrames: results.filter(function (r) { return !r.text; }).length, at: new Date().toISOString() };
  }
  async function extractFrames(file, count) {
    var url = URL.createObjectURL(file), video = document.createElement('video');
    video.muted = true; video.preload = 'auto'; video.playsInline = true; video.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:320px;';
    document.body.appendChild(video);
    try {
      await new Promise(function (resolve, reject) {
        var timer = setTimeout(function () { reject(new Error('Could not load video metadata')); }, 15000);
        video.onloadedmetadata = function () { clearTimeout(timer); resolve(); };
        video.onerror = function () { clearTimeout(timer); reject(new Error('Could not decode video in this browser')); };
        video.src = url;
      });
      var times = frameTimes(video.duration, count), out = [];
      for (var i = 0; i < times.length; i++) {
        await seekVideo(video, times[i].time);
        var c = document.createElement('canvas'), w = video.videoWidth || 640, h = video.videoHeight || 360;
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(video, 0, 0, w, h);
        out.push({ index: times[i].index, time: times[i].time, dataUrl: c.toDataURL('image/jpeg', 0.82), w: w, h: h });
      }
      return out;
    } finally { try { video.remove(); } catch (e) {} try { URL.revokeObjectURL(url); } catch (e2) {} }
  }
  async function videoOcrRun(opts) {
    opts = opts || {};
    var inp = $('od-vidocr-file'), file = opts.file || (inp && inp.files && inp.files[0]);
    var count = Number((($('od-vidocr-count') || {}).value) || opts.count || 8);
    var btn = $('od-vidocr-run');
    if (!file && !opts.frames) { setStatus('od-vidocr-status', 'Choose a video file first.', true); return null; }
    if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, true, 'Extracting…'); else btn.disabled = true; }
    setStatus('od-vidocr-status', 'Extracting ' + Math.max(6, Math.min(12, count)) + ' frames' + (file ? ' from ' + file.name : '') + ' and running OCR…');
    try {
      var rawFrames;
      if (opts.frames) rawFrames = opts.frames;
      else if (typeof window.__odVideoFrameProvider === 'function') rawFrames = await window.__odVideoFrameProvider(file, count);
      else rawFrames = await extractFrames(file, count);
      var analyzed = await analyzeFrames(rawFrames, opts.detector);
      analyzed.fileName = file ? file.name : (opts.fileName || 'frames');
      window._odVideoOcrLast = analyzed;
      renderVideoOcr();
      var msg = analyzed.ocrAvailable ? ('OCR analysed ' + analyzed.frameCount + ' frames · ' + (analyzed.frameCount - analyzed.emptyFrames) + ' with text · ' + analyzed.text.length + ' chars') : ('TextDetector is not available in this browser — extracted ' + analyzed.frameCount + ' frames with timestamps but no OCR text.');
      setStatus('od-vidocr-status', msg, !analyzed.ocrAvailable);
      return analyzed;
    } catch (e) {
      setStatus('od-vidocr-status', 'Video OCR failed: ' + String((e && e.message) || e), true); return null;
    } finally { if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, false); else btn.disabled = false; } }
  }
  function renderVideoOcr() {
    var box = $('od-vidocr-out'); if (!box) return;
    var last = window._odVideoOcrLast;
    if (!last) { box.innerHTML = '<div class="od-small-muted">No video analysed yet. Frame timestamps are relative to the start of the clip.</div>'; return; }
    box.innerHTML = '<div class="od-vo-summary"><strong>' + esc(last.fileName) + '</strong> · ' + last.frameCount + ' frames · ' + (last.frameCount - last.emptyFrames) + ' with text · OCR ' + (last.ocrAvailable ? 'available' : 'unavailable') + '</div>' +
      '<div class="od-vo-frames">' + last.frames.map(function (f) {
        return '<div class="od-vo-frame" data-vidocr-frame="' + f.index + '"><span class="od-vo-time">' + esc(f.timeLabel) + '</span><span class="od-vo-text">' + (f.text ? esc(f.text) : '<span class="od-small-muted">(no text)</span>') + '</span></div>';
      }).join('') + '</div>' +
      (last.text ? '<details class="od-vo-all"><summary>All OCR text (' + last.text.length + ' chars)</summary><pre id="od-vidocr-alltext">' + esc(last.text) + '</pre></details>' : '');
  }

  /* ===== OCR text -> entities (graph + case) ===== */
  function extractOcrEntities(text) {
    text = String(text || '');
    var found = {}, order = [];
    function add(type, value, label) {
      value = String(value || '').trim().replace(/^[("'`]+|[).,;:"'`]+$/g, ''); if (!value) return;
      var k = type + '|' + value.toLowerCase(); if (found[k]) return;
      found[k] = { key: k, type: type, value: value, label: label || type, title: (label || type) + ': ' + value };
      order.push(found[k]);
    }
    // URLs first, then domains/emails from token scan
    (text.match(/https?:\/\/[^\s<>"')\]]+/gi) || []).forEach(function (u) {
      var clean = u.replace(/[.,;:!?]+$/, ''); add('url', clean, 'URL');
      try { var host = new URL(clean).hostname.toLowerCase().replace(/^www\./, ''); if (host && host.indexOf('.') > 0) add('domain', host, 'Domain'); } catch (e) {}
    });
    (text.match(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,63}\b/gi) || []).forEach(function (em) { add('email', em, 'Email'); var dom = em.split('@')[1]; if (dom) add('domain', dom.toLowerCase().replace(/^www\./, ''), 'Domain'); });
    var phRe = /\+?\d[\d\s().-]{7,}\d/g, pm;
    while ((pm = phRe.exec(text))) {
      var ph = pm[0].trim(), digits = ph.replace(/\D/g, ''), before = text.slice(Math.max(0, pm.index - 4), pm.index);
      if ((pm.index > 0 && /\w/.test(text.charAt(pm.index - 1))) || /\w/.test(text.charAt(pm.index + pm[0].length))) continue;
      if (digits.length < 8 || digits.length > 15) continue;
      if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(ph)) continue;
      if (/^\d{4}-\d{2}-\d{2}/.test(ph) || /CVE-$/i.test(before)) continue;
      add('phone', ph, 'Phone');
    }
    (text.match(/\b(?:bc1[a-zA-HJ-NP-Z0-9]{11,71}|[13][a-km-zA-HJ-NP-Z1-9]{25,34}|0x[a-fA-F0-9]{40})\b/g) || []).forEach(function (c) { add(/^0x/i.test(c) ? 'eth' : 'btc', c, /^0x/i.test(c) ? 'ETH' : 'BTC'); });
    (text.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g) || []).forEach(function (ip) { if (ip.split('.').every(function (o) { return Number(o) <= 255; })) add('ip', ip, 'IPv4'); });
    var uhRe = /(^|[^\w])@([A-Za-z0-9_]{2,30})\b/g, um;
    while ((um = uhRe.exec(text))) add('username', '@' + um[2], 'Username');
    var skip = { http: 1, https: 1, url: 1, email: 1, domain: 1, phone: 1, username: 1 };
    text.split(/[\s,;<>"'`()\[\]{}]+/).forEach(function (tok) {
      var t = tok.trim().replace(/^[."'`]+|[.,;!?"'`]+$/g, ''); if (!t || /^https?:\/\//i.test(t) || t.indexOf('@') >= 0) return;
      if (/^CVE-\d{4}-\d{4,7}$/i.test(t)) { add('cve', t.toUpperCase(), 'CVE'); return; }
      if (/^[a-fA-F0-9]{32}$/.test(t)) { add('hash', t.toLowerCase(), 'MD5'); return; }
      if (/^[a-fA-F0-9]{40}$/.test(t)) { add('hash', t.toLowerCase(), 'SHA-1'); return; }
      if (/^[a-fA-F0-9]{64}$/.test(t)) { add('hash', t.toLowerCase(), 'SHA-256'); return; }
      if (/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(t)) { add('domain', t.toLowerCase().replace(/^www\./, ''), 'Domain'); }
    });
    return order;
  }
  async function sendOcrToEntities(textArg) {
    var inp = $('od-ocrent-input');
    var text = textArg != null ? String(textArg) : (inp ? inp.value : '');
    if (!text.trim()) {
      var last = window._odVideoOcrLast;
      if (last && last.text) text = last.text; else { text = inp ? inp.value : ''; }
    }
    if (!text.trim()) { setStatus('od-ocrent-status', 'Paste OCR text or run video OCR first.', true); return null; }
    var items = extractOcrEntities(text);
    if (!items.length) { setStatus('od-ocrent-status', 'No entities found in the OCR text.', true); return { items: [], caseResult: null, graphResult: null }; }
    var result = { items: items, caseResult: null, graphResult: null, at: new Date().toISOString() };
    try { if (typeof window.huginCaseImportIndicators === 'function') result.caseResult = await window.huginCaseImportIndicators(items, { source: 'OCR Triage', tag: 'ocr', title: 'OCR Triage', description: 'Entities extracted from OCR text.' }); } catch (e) { result.caseError = String(e); }
    try { if (typeof window.huginERAddNodes === 'function') result.graphResult = window.huginERAddNodes(items.map(function (it) { return { type: it.type, value: it.value }; })); } catch (e2) { result.graphError = String(e2); }
    window._odOcrEntitiesLast = result;
    renderOcrEntities();
    var added = result.caseResult ? result.caseResult.added : 0, gadd = result.graphResult ? result.graphResult.added : 0;
    setStatus('od-ocrent-status', 'Extracted ' + items.length + ' entities (' + summarizeTypes(items) + ') · added ' + added + ' to case · added ' + gadd + ' to graph.');
    toast('OCR entities sent to case and graph', 'success');
    return result;
  }
  function summarizeTypes(items) { var c = {}; items.forEach(function (i) { c[i.type] = (c[i.type] || 0) + 1; }); return Object.keys(c).map(function (k) { return c[k] + ' ' + k; }).join(', '); }
  function renderOcrEntities() {
    var box = $('od-ocrent-out'); if (!box) return;
    var last = window._odOcrEntitiesLast;
    if (!last || !last.items) { box.innerHTML = '<div class="od-small-muted">Entities extracted from image/video OCR text are shown here and can be sent to the active case and graph.</div>'; return; }
    box.innerHTML = '<div class="od-small-muted" style="margin-bottom:4px;">' + last.items.length + ' entities · ' + esc(summarizeTypes(last.items)) + (last.caseResult ? ' · case: +' + last.caseResult.added + ' (skip ' + last.caseResult.skipped + ')' : '') + (last.graphResult ? ' · graph: +' + last.graphResult.added + ' (skip ' + last.graphResult.skipped + ')' : '') + '</div>' +
      '<div class="od-oe-chips">' + last.items.map(function (it) { return '<span class="od-oe-chip od-oe-' + esc(it.type) + '"><b>' + esc(it.label) + '</b> ' + esc(it.value) + '</span>'; }).join('') + '</div>';
  }
  function useVideoText() {
    var last = window._odVideoOcrLast, inp = $('od-ocrent-input');
    if (!last || !last.text) { setStatus('od-ocrent-status', 'Run video OCR with text first.', true); return false; }
    if (inp) inp.value = last.text;
    setStatus('od-ocrent-status', 'Copied OCR text into the entity field (' + last.text.length + ' chars). Press Send OCR to case & graph.');
    return true;
  }

  window.odVideoOcrAnalyze = analyzeFrames;
  window.odVideoOcrFrameTimes = frameTimes;
  window.odVideoOcrRun = videoOcrRun;
  window.odVideoOcrState = function () { return window._odVideoOcrLast || null; };
  window.odOcrExtractEntities = extractOcrEntities;
  window.odOcrSendToEntities = sendOcrToEntities;
  window.odOcrUseVideoText = useVideoText;
  window.odOcrEntitiesState = function () { return window._odOcrEntitiesLast || null; };

  function wire() {
    var run = $('od-vidocr-run'); if (run) run.addEventListener('click', function () { videoOcrRun(); });
    var use = $('od-vidocr-use'); if (use) use.addEventListener('click', useVideoText);
    var send = $('od-ocrent-send'); if (send) send.addEventListener('click', function () { sendOcrToEntities(); });
    var det = $('od-ocrent-detect'); if (det) det.addEventListener('click', function () {
      var items = extractOcrEntities(($('od-ocrent-input') || {}).value || '');
      window._odOcrEntitiesLast = { items: items, caseResult: null, graphResult: null, at: new Date().toISOString() };
      renderOcrEntities();
      setStatus('od-ocrent-status', items.length ? 'Detected ' + items.length + ' entities (' + summarizeTypes(items) + ').' : 'No entities found in the OCR text.', !items.length);
    });
    var inp = $('od-vidocr-file'); if (inp) inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0]; setStatus('od-vidocr-status', f ? 'Selected ' + f.name + ' (' + Math.round(f.size / 1024) + ' KB). Press Extract frames & OCR.' : 'No video selected.');
    });
    renderVideoOcr(); renderOcrEntities();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
