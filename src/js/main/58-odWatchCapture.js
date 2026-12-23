/* v9.716: closed monitoring loop – changed watches become evidence, a finding and a custody entry in the selected case. */
(function () {
  'use strict';
  var CK = 'hugin_case_management_v1';
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } }
  function canon(v) {
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    var ks = Object.keys(v).filter(function (k) { return v[k] !== undefined; }).sort();
    return '{' + ks.map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
  }
  async function sha256Hex(data) {
    if (!(window.crypto && window.crypto.subtle)) throw new Error('crypto-unavailable');
    var buf = new TextEncoder().encode(String(data == null ? '' : data));
    var digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.prototype.map.call(new Uint8Array(digest), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  function watchUrl(w) {
    var q = String(w.query || w.url || '').trim();
    if (/^https?:\/\//i.test(q)) return q;
    try {
      if (typeof window.buildEngineUrl === 'function') { var u = window.buildEngineUrl(w.engine || 'google', q); if (u) return u; }
    } catch (e) {}
    return q;
  }
  function diffSummary(prev, cur) {
    var a = String(prev || '').split('\n').slice(0, 260);
    var b = String(cur || '').split('\n').slice(0, 260);
    var n = a.length, m = b.length, dp = [];
    for (var i = 0; i <= n; i++) dp[i] = new Array(m + 1).fill(0);
    for (i = n - 1; i >= 0; i--) for (var j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    var added = [], removed = [], x = 0, y = 0;
    while (x < n && y < m) {
      if (a[x] === b[y]) { x++; y++; }
      else if (dp[x + 1][y] >= dp[x][y + 1]) removed.push(a[x++]);
      else added.push(b[y++]);
    }
    while (x < n) removed.push(a[x++]);
    while (y < m) added.push(b[y++]);
    return { added: added, removed: removed, addCount: added.length, delCount: removed.length };
  }

  window.huginWatchCaptureChange = async function (watch, meta) {
    watch = watch || {}; meta = meta || {};
    var caseId = String(watch.caseId || '').trim();
    if (!caseId) return { ok: false, reason: 'no-case' };
    var doc = read(CK, { cases: [] });
    var cases = Array.isArray(doc.cases) ? doc.cases : [];
    var c = cases.find(function (x) { return x && x.id === caseId; });
    if (!c) return { ok: false, reason: 'case-not-found' };
    var now = new Date().toISOString();
    var prev = String(meta.prevContent != null ? meta.prevContent : (watch.prevContent || ''));
    var cur = String(meta.currentContent != null ? meta.currentContent : (watch.lastContent || ''));
    var isImg = meta.kind === 'img' || watch.kind === 'img';
    var isFeed = !isImg && (meta.kind === 'feed' || watch.kind === 'feed');
    var feedMeta = meta.feed || {};
    var feedEntries = Array.isArray(feedMeta.entries) ? feedMeta.entries : (Array.isArray(watch.newEntries) ? watch.newEntries : []);
    var feedKind = String(feedMeta.kind || watch.feedKind || 'feed');
    var feedTitle = String(feedMeta.title || watch.feedTitle || '');
    var url = watchUrl(watch);
    var diff = isImg || isFeed ? { added: isFeed ? feedEntries.map(function (e) { return String((e && (e.title || e.link || e.id)) || '') + (e && e.link ? ' — ' + e.link : ''); }) : [], removed: [], addCount: isFeed ? feedEntries.length : 0, delCount: 0 } : diffSummary(prev, cur);
    var titleBase = String(watch.query || watch.url || 'Watched page').replace(/^https?:\/\//i, '').slice(0, 100);
    var lines = [];
    lines.push('Watchlist change detected');
    lines.push('Watch: ' + String(watch.query || watch.url || '(unknown)'));
    lines.push('URL: ' + url);
    lines.push('Case: ' + String(c.title || caseId) + ' (' + caseId + ')');
    lines.push('Detected: ' + now);
    lines.push('Previous SHA-256: ' + String(meta.prevHash || ''));
    lines.push('Current SHA-256: ' + String(meta.hash || ''));
    if (isImg) {
      lines.push('Kind: image');
      lines.push('The monitored image content changed. A thumbnail is kept in the Watchlist entry; the new content hash is recorded above.');
    } else if (isFeed) {
      lines.push('Kind: feed (' + feedKind + ')');
      if (feedTitle) lines.push('Feed: ' + feedTitle);
      lines.push('New entries: ' + feedEntries.length);
      feedEntries.slice(0, 60).forEach(function (e) {
        lines.push('- ' + String((e && (e.title || e.id || '(untitled)')) || '(untitled)').slice(0, 300));
        if (e && e.link) lines.push('  ' + String(e.link).slice(0, 500));
        if (e && e.updated) lines.push('  Updated: ' + String(e.updated).slice(0, 120));
        if (e && e.summary) lines.push('  ' + String(e.summary).slice(0, 500));
      });
      lines.push(''); lines.push('Current excerpt:');
      lines.push(feedEntries.slice(0, 20).map(function (e) { return (e && (e.title || e.link || e.id)) || ''; }).join('\n').slice(0, 1800));
    } else {
      lines.push('Kind: text');
      lines.push('Changed lines: +' + diff.addCount + ' / -' + diff.delCount);
      if (diff.removed.length) {
        lines.push(''); lines.push('Removed:');
        diff.removed.slice(0, 40).forEach(function (l) { lines.push('- ' + l.slice(0, 300)); });
      }
      if (diff.added.length) {
        lines.push(''); lines.push('Added:');
        diff.added.slice(0, 40).forEach(function (l) { lines.push('+ ' + l.slice(0, 300)); });
      }
      lines.push(''); lines.push('Current excerpt:');
      lines.push(cur.slice(0, 1800));
    }
    lines.push(''); lines.push('Generated locally by Hugin OSINT Watchlist.');
    var text = lines.join('\n');
    var evidence = null;
    if (typeof window.huginEvidenceSave === 'function') {
      evidence = await window.huginEvidenceSave({
        title: ('Watch change: ' + titleBase).slice(0, 180), tool: 'Watchlist', engine: 'Watchlist', url: url,
        text: text, kind: 'watch-change', tags: isFeed ? ['watchlist', 'change', 'feed'] : ['watchlist', 'change'], caseId: caseId, capturedAt: now
      });
    }
    var evHash = (evidence && evidence.sha256) ? evidence.sha256 : await sha256Hex(text);
    var findingId = 'entry_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5);
    var finding = {
      id: findingId,
      title: ('Watchlist change: ' + titleBase).slice(0, 180),
      description: 'Detected ' + now + '. Previous hash: ' + String(meta.prevHash || '') + ' → current hash: ' + String(meta.hash || '') +
        (isFeed ? '. New entries: ' + feedEntries.length : '') + '. Changed lines: +' + diff.addCount + ' / -' + diff.delCount + '. Snapshot excerpt stored as evidence ' + evHash.slice(0, 12) + '…',
      value: String(watch.query || watch.url || '').slice(0, 300),
      url: /^https?:\/\//i.test(url) ? url : '',
      source: 'Watchlist monitoring', type: 'document', confidence: 'medium', status: 'unverified',
      tags: isFeed ? ['watchlist', 'change', 'feed'] : ['watchlist', 'change'], createdAt: now, updatedAt: now,
      evidence: [{ id: evidence ? evidence.id : ('ev_' + Date.now().toString(36)), kind: 'text', title: 'Watchlist change snapshot', sha256: evHash, size: text.length, capturedAt: now }]
    };
    c.findings = Array.isArray(c.findings) ? c.findings : [];
    c.findings.unshift(finding);
    if (c.findings.length > 250) c.findings.length = 250;
    c.updatedAt = now;
    c.custody = Array.isArray(c.custody) ? c.custody : [];
    var prevHash = c.custody.length ? c.custody[c.custody.length - 1].hash : 'GENESIS';
    var actor = String(c.owner || localStorage.getItem('hugin_actor_v1') || '').trim().slice(0, 100);
    var body = { seq: c.custody.length + 1, ts: now, action: 'watch.change', detail: ('Watchlist change: ' + titleBase + ' · ' + evHash.slice(0, 12)).slice(0, 200), prevHash: prevHash };
    if (actor) body.actor = actor;
    var chainHash = await sha256Hex(canon(body));
    c.custody.push(Object.assign({}, body, { hash: chainHash, at: body.ts }));
    try { localStorage.setItem(CK, JSON.stringify({ version: doc.version || 2, cases: cases, updatedAt: now })); }
    catch (e) { return { ok: false, reason: 'storage' }; }
    try { if (window.huginCaseReload) window.huginCaseReload(); } catch (e) {}
    try { if (window.odOverviewRefresh) window.odOverviewRefresh(); } catch (e) {}
    try { if (window.odCaseInboxRefresh) window.odCaseInboxRefresh(); } catch (e) {}
    return {
      ok: true, caseId: caseId, caseTitle: String(c.title || caseId), findingId: findingId,
      evidenceId: evidence ? evidence.id : null, evidenceHash: evHash, custodyHash: chainHash,
      snapshotHash: String(meta.hash || ''), prevHash: String(meta.prevHash || ''),
      added: diff.addCount, removed: diff.delCount, text: text
    };
  };
})();
