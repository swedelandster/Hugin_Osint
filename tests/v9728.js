/* v9.728: Entity 360, RSS/Atom/sitemap watch, reverse image + similar images, WARC/MHTML signed archive, Play case geo-timeline. */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert');
const { PNG } = require('pngjs');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');
const txt = fs.readFileSync(path.join(ROOT, 'Hugin_features_EN.txt'), 'utf8');

assert.ok(html.indexOf('id="od-e360-card"') >= 0 && html.indexOf('id="od-e360-query"') >= 0 && html.indexOf('id="od-e360-run"') >= 0, 'Entity 360 card in build');
assert.ok(html.indexOf('id="od-e360-export-json"') >= 0 && html.indexOf('id="od-e360-export-csv"') >= 0 && html.indexOf('id="od-e360-export-md"') >= 0 && html.indexOf('id="od-e360-save"') >= 0, 'Entity 360 export/save buttons in build');
assert.ok(html.indexOf('id="od-similar-card"') >= 0 && html.indexOf('id="od-similar-file"') >= 0 && html.indexOf('id="od-similar-run"') >= 0, 'similar images card in build');
assert.ok(html.indexOf('id="od-webarchive-card"') >= 0 && html.indexOf('id="od-wa-capture"') >= 0 && html.indexOf('id="od-wa-verify"') >= 0 && html.indexOf('id="od-wa-dl-warc"') >= 0 && html.indexOf('id="od-wa-dl-mhtml"') >= 0 && html.indexOf('id="od-wa-dl-manifest"') >= 0, 'web archive card in build');
assert.ok(html.indexOf('<label class="od-file-pick" for="od-wa-verify-file"><span>Choose manifest (.json)</span><input type="file" id="od-wa-verify-file" class="od-file-native"') >= 0, 'web archive manifest picker uses the app file-picker instead of the native Danish file input');
assert.ok(html.indexOf('id="od-cm-play"') >= 0 && html.indexOf('id="od-cm-pause"') >= 0 && html.indexOf('id="od-cm-step"') >= 0 && html.indexOf('id="od-cm-reset"') >= 0 && html.indexOf('id="od-cm-timeline"') >= 0, 'play case controls in build');
assert.ok(html.indexOf("data-rev=\"lens\"") >= 0 && html.indexOf("data-rev=\"yandex\"") >= 0 && html.indexOf("data-rev=\"tineye\"") >= 0 && html.indexOf("data-rev=\"bing\"") >= 0, 'reverse image buttons in build');
assert.ok(html.indexOf('odEntity360') >= 0 && html.indexOf('odImageSimilarRun') >= 0 && html.indexOf('odWebArchiveCapture') >= 0 && html.indexOf('huginWatchParseFeed') >= 0 && html.indexOf('odCaseMapPlay') >= 0, 'new helpers in build');
assert.ok(html.indexOf('Entity 360') >= 0 && html.indexOf('RSS/Atom') >= 0 && html.indexOf('Web archive') >= 0 && html.indexOf('Play case') >= 0, 'new features documented in in-app docs');
assert.ok(/Entity 360 .*\(v[\d.]+\)/.test(txt) && /RSS\/Atom and Sitemap Monitoring \(v[\d.]+\)/.test(txt) && /Web Archive .*\(v[\d.]+\)/.test(txt) && /Play Case Geo-Timeline \(v[\d.]+\)/.test(txt), 'feature list documents v9.728 features');
assert.ok(fs.existsSync(path.join(ROOT, 'Hugin_features_EN.pdf')), 'feature PDF exists');

function makePng(kind) {
  const w = 32, h = 32, png = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (kind === 'a') { png.data[i] = (x * 8) & 255; png.data[i + 1] = (y * 8) & 255; png.data[i + 2] = 64; }
      else if (kind === 'b') { const c = ((x < 16) !== (y < 16)) ? 255 : 10; png.data[i] = c; png.data[i + 1] = (x * 7) & 255; png.data[i + 2] = (y * 7) & 255; }
      else { png.data[i] = (y * 8) & 255; png.data[i + 1] = 200; png.data[i + 2] = (x * 8) & 255; }
      png.data[i + 3] = 255;
    }
  }
  return PNG.sync.write(png);
}
function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }
const pngA = makePng('a'), pngB = makePng('b'), pngC = makePng('c');
const urlA = 'data:image/png;base64,' + pngA.toString('base64');
const urlB = 'data:image/png;base64,' + pngB.toString('base64');
const urlC = 'data:image/png;base64,' + pngC.toString('base64');
const shaA = sha256(pngA), shaB = sha256(pngB), shaC = sha256(pngC);
const bytesA = Array.from(pngA);

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9728: static checks (playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const seed = { urlA, urlB, urlC, shaA, shaB, shaC, pngALen: pngA.length };
    await ctx.addInitScript((seed) => {
      try {
        if (window !== window.top) return;
        const iso = (s) => s;
        localStorage.setItem('hugin_eula_v1', JSON.stringify({ version: '1.0', acceptedAt: new Date().toISOString() }));
        const cases = [
          {
            id: 'case_e360', title: 'Entity 360 Case', status: 'open', priority: 'high', owner: 'Alice',
            summary: 'Investigation of analyst@example.com', tags: ['entity', 'test'],
            createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-03T00:00:00Z',
            notes: [{ id: 'n1', text: 'Note about analyst@example.com on 2026-01-02', createdAt: '2026-01-02T00:00:00Z' }],
            links: [{ id: 'l1', title: 'Profile for analyst@example.com', url: 'https://example.com/analyst@example.com', createdAt: '2026-01-02T12:00:00Z' }],
            findings: [{
              id: 'f1', title: 'Finding on analyst@example.com', description: 'Description mentions analyst@example.com', value: 'analyst@example.com',
              source: 'Test', type: 'email', confidence: 'high', status: 'unverified', tags: ['email'],
              createdAt: '2026-01-03T00:00:00Z', updatedAt: '2026-01-03T00:00:00Z',
              evidence: [{ id: 'fe1', kind: 'text', title: 'Email evidence', sha256: 'a'.repeat(64), value: 'analyst@example.com' }]
            }],
            comments: [{ id: 'c1', authorName: 'Bob', text: 'Comment on analyst@example.com', at: '2026-01-02T18:00:00Z' }],
            tasks: [{ id: 't1', title: 'Task for analyst@example.com', assignee: 'Bob', status: 'todo', createdAt: '2026-01-02T19:00:00Z' }],
            custody: [{ seq: 1, ts: '2026-01-01T00:00:00Z', action: 'case.create', detail: 'analyst@example.com case created', prevHash: 'GENESIS', hash: 'b'.repeat(64) }],
            snapshots: [], structured: null
          },
          { id: 'case_feed', title: 'Feed Case', status: 'open', priority: 'normal', owner: '', summary: '', tags: [], createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z', notes: [], links: [], findings: [], comments: [], tasks: [], custody: [], snapshots: [] },
          { id: 'case_arch', title: 'Archive Case', status: 'open', priority: 'normal', owner: '', summary: '', tags: [], createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z', notes: [], links: [], findings: [], comments: [], tasks: [], custody: [], snapshots: [] },
          {
            id: 'case_sim', title: 'Similar Case', status: 'open', priority: 'normal', owner: '', summary: '', tags: [],
            createdAt: '2026-02-01T00:00:00Z', updatedAt: '2026-02-01T00:00:00Z', notes: [], links: [], comments: [], tasks: [], custody: [], snapshots: [],
            findings: [{
              id: 'simf1', title: 'Checkerboard photo', description: 'Seeded case image', url: 'https://source.example/checker',
              createdAt: '2026-02-01T00:00:00Z',
              evidence: [{ id: 'simev1', kind: 'file', title: 'checker.png', value: seed.urlB, sha256: seed.shaB, size: seed.pngALen, capturedAt: '2026-02-01T00:00:00Z' }]
            }]
          },
          {
            id: 'case_map', title: 'Map Play Case', status: 'open', priority: 'normal', owner: '', summary: '', tags: [],
            createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-04T00:00:00Z', notes: [], links: [], comments: [], tasks: [], custody: [], snapshots: [],
            findings: [
              { id: 'mf1', title: 'First dock', description: 'Sighting', latitude: 55.6761, longitude: 12.5683, confidence: 'high', status: 'verified', source: 'Camera', createdAt: '2026-01-01T10:00:00Z' },
              { id: 'mf2', title: 'Second warehouse', description: 'Record', latitude: 55.6800, longitude: 12.5700, confidence: 'medium', status: 'unverified', source: 'Registry', createdAt: '2026-01-03T10:00:00Z' },
              { id: 'mf3', title: 'Third office', description: 'Photo', latitude: 55.6900, longitude: 12.5800, confidence: 'low', status: 'unverified', source: 'Photo', createdAt: '2026-01-02T10:00:00Z' },
              { id: 'mf4', title: 'Undated pier', description: 'Undated sighting', latitude: 55.7000, longitude: 12.6000, confidence: 'low', status: 'unverified', source: 'Tip', createdAt: 'undated', addedAt: 'undated' }
            ]
          }
        ];
        localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases, updatedAt: '2026-02-01T00:00:00Z' }));
        localStorage.setItem('hugin_invest_link_v1', JSON.stringify({ caseId: 'case_e360' }));
        localStorage.setItem('od-case-active', 'case_e360');
        localStorage.setItem('hugin_evidence_library_v1', JSON.stringify({ items: [
          { id: 'ev_e360', title: 'Evidence analyst@example.com', tool: 'Test', engine: 'Local', url: 'https://example.com/analyst@example.com', capturedAt: '2026-01-04T00:00:00Z', sha256: 'c'.repeat(64), size: 100, text: 'Evidence text for analyst@example.com', kind: 'text', tags: ['entity'], caseId: 'case_e360' },
          { id: 'ev_sim', title: 'Library gradient image', tool: 'Image', engine: 'Local', url: 'https://source.example/gradient', capturedAt: '2026-02-02T00:00:00Z', sha256: seed.shaC, size: seed.pngALen, text: 'Gradient image evidence', kind: 'image', tags: ['image'], dataUrl: seed.urlC }
        ] }));
        localStorage.setItem('hugin_entity_graph_v1', JSON.stringify({
          version: 1,
          nodes: [
            { id: 'n1', name: 'analyst@example.com', type: 'email', notes: 'node note', createdAt: '2026-01-05T00:00:00Z' },
            { id: 'n2', name: 'Bob', type: 'person', createdAt: '2026-01-05T00:00:00Z' }
          ],
          edges: [{ from: 'n1', to: 'n2', label: 'contact', notes: 'edge note', createdAt: '2026-01-06T00:00:00Z' }]
        }));
        localStorage.setItem('od_watchlist_v1', JSON.stringify([
          { id: 'w_e360', query: 'analyst@example.com', engine: 'google', interval: 60, notify: false, caseId: '', state: 'same', lastRun: Date.parse('2026-01-07T00:00:00Z'), lastHash: 'abc', kind: 'txt', lastContent: 'analyst@example.com feed' },
          { id: 'wfeed', query: 'https://feed.example.test/rss.xml', engine: 'url', interval: 0, notify: false, caseId: 'case_feed', state: 'same', lastRun: Date.parse('2026-01-07T00:00:00Z'), lastHash: 'oldhash', feedKeys: ['old-1'], kind: 'feed', feedKind: 'rss', feedTitle: 'Old Feed', entries: [{ id: 'old-1', title: 'Old item', link: 'https://feed.example.test/old', updated: '2026-01-01', summary: '' }], newEntries: [], lastChangedAt: 0 }
        ]));
        localStorage.setItem('od_snapshot_last', JSON.stringify({ at: '2026-01-08T00:00:00Z', target: 'analyst@example.com', query: 'example.com' }));
        localStorage.setItem('dork_engine_history', JSON.stringify(['"analyst@example.com" site:example.com']));
        localStorage.setItem('od-net-history', JSON.stringify(['analyst@example.com lookup']));
        localStorage.setItem('hugin_rdap_hist_v1', JSON.stringify({ 'analyst@example.com': { registrar: 'Example Registrar', status: 'active', checkedAt: '2026-01-11T00:00:00Z' } }));
        localStorage.setItem('hugin_request_log_v1', JSON.stringify([{ method: 'GET', maskedUrl: 'https://example.com/api/analyst@example.com?key=***', status: 500, error: 'boom', at: '2026-01-12T00:00:00Z' }]));
        localStorage.setItem('dork_engine_theme', 'light');
        localStorage.setItem('hugin_theme_v2', 'light');
      } catch (e) {}
    }, seed);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
    await page.goto('file://' + FILE);
    await page.waitForFunction(() => typeof window.odEntity360 === 'function' && typeof window.odImageSimilarRun === 'function' && typeof window.odWebArchiveCapture === 'function' && typeof window.huginWatchParseFeed === 'function' && typeof window.odCaseMapPlay === 'function', null, { timeout: 20000 });
    await page.evaluate(() => { const b = document.getElementById('od-bootscreen'); if (b) b.remove(); window.odAsk = async () => true; });
    await page.waitForTimeout(700);

    /* ================= 1. Entity 360 ================= */
    const e360 = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      window.odEncAsk = async () => false;
      const card = $('od-e360-card'); if (card) card.open = true;
      // The app clears dork history on boot by design, so seed it after boot.
      localStorage.setItem('dork_engine_history', JSON.stringify(['"analyst@example.com" site:example.com']));
      $('od-e360-query').value = 'analyst@example.com';
      $('od-e360-type').value = 'auto';
      const last = window.odEntity360('analyst@example.com', 'auto');
      await wait(60);
      const status = $('od-e360-status').textContent;
      const stats = Array.from(document.querySelectorAll('#od-e360-summary [data-e360-stat]')).map((el) => el.textContent);
      const timelineEls = document.querySelectorAll('#od-e360-timeline .od-e360-ev').length;
      const kinds = last.events.map((e) => e.kind);
      const md = window.odEntity360Summary('md');
      const csv = window.odEntity360Summary('csv');
      const json = window.odEntity360Summary('json');
      const exported = window.odEntity360Export('json');
      const saved = await window.odEntity360Save();
      await wait(160);
      const doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
      const c = (doc.cases || []).find((x) => x.id === 'case_e360') || {};
      const evDoc = JSON.parse(localStorage.getItem('hugin_evidence_library_v1') || '{}');
      const ev = (evDoc.items || []).find((x) => x.kind === 'entity-360') || null;
      const sorted = last.events.filter((e) => e.time > 0).every((e, i, arr) => i === 0 || arr[i - 1].time <= e.time);
      return {
        last: { query: last.query, type: last.type, counts: last.counts, sources: last.sources, total: last.events.length, first: last.events[0], lastEvent: last.events[last.events.length - 1], lastDated: last.events.filter((e) => e.time > 0).slice(-1)[0], kinds, related: last.relatedCases },
        status, stats, timelineEls, md: md.slice(0, 400), csvHead: csv.split('\r\n')[0], csvLines: csv.trim().split('\r\n').length, jsonOk: (() => { try { return JSON.parse(json).query === 'analyst@example.com'; } catch (e) { return false; } })(), exported, saved,
        savedFinding: (c.findings || []).find((f) => /^Entity 360/.test(f.source || '') || /Entity 360/.test(f.title || '')) || null,
        savedEvidence: ev ? { title: ev.title, kind: ev.kind, tags: ev.tags, hasMd: /# Entity 360: analyst@example.com/.test(ev.text || '') } : null,
        sorted
      };
    });
    assert.strictEqual(e360.last.query, 'analyst@example.com', 'entity query normalized');
    assert.strictEqual(e360.last.type, 'email', 'entity type auto-detected as email');
    assert.deepStrictEqual(e360.last.counts, { cases: 1, findings: 1, evidence: 1, graph: 1, graphEdges: 1, watchlist: 1, snapshots: 1, dork: 1, network: 1, requests: 1, rdap: 1, total: 16 }, 'Entity 360 aggregates every local source: ' + JSON.stringify(e360.last.counts));
    assert.strictEqual(e360.last.sources, 11, 'all 11 sources counted');
    assert.strictEqual(e360.last.total, 16, 'timeline has 16 unique events');
    assert.ok(e360.last.kinds.indexOf('Case') >= 0 && e360.last.kinds.indexOf('Finding') >= 0 && e360.last.kinds.indexOf('Evidence') >= 0 && e360.last.kinds.indexOf('Graph node') >= 0 && e360.last.kinds.indexOf('Graph edge') >= 0 && e360.last.kinds.indexOf('Watchlist') >= 0 && e360.last.kinds.indexOf('Snapshot') >= 0 && e360.last.kinds.indexOf('Dork') >= 0 && e360.last.kinds.indexOf('Network') >= 0 && e360.last.kinds.indexOf('RDAP') >= 0 && e360.last.kinds.indexOf('Request') >= 0 && e360.last.kinds.indexOf('Note') >= 0 && e360.last.kinds.indexOf('Comment') >= 0 && e360.last.kinds.indexOf('Task') >= 0 && e360.last.kinds.indexOf('Custody') >= 0 && e360.last.kinds.indexOf('Source') >= 0, 'all event kinds present: ' + JSON.stringify(e360.last.kinds));
    assert.ok(e360.last.first.kind === 'Case' && /2026-01-01/.test(e360.last.first.at) && e360.last.lastDated.kind === 'Request' && /2026-01-12/.test(e360.last.lastDated.at) && e360.last.lastEvent.time === 0, 'timeline sorted oldest to newest with undated last: ' + JSON.stringify({ first: e360.last.first, lastDated: e360.last.lastDated, last: e360.last.lastEvent }));
    assert.ok(e360.sorted, 'events sorted by timestamp');
    assert.ok(e360.last.related.some((r) => r.id === 'case_e360' && r.title === 'Entity 360 Case'), 'related case listed');
    assert.ok(/Entity 360: 16 local matches for "analyst@example\.com" \(email\) across 11 sources\./.test(e360.status), 'entity status: ' + e360.status);
    assert.strictEqual(e360.stats.length, 10, '10 stat tiles rendered');
    assert.strictEqual(e360.timelineEls, 16, '16 timeline rows rendered');
    assert.ok(/^# Entity 360: analyst@example\.com/.test(e360.md) && /## Counts/.test(e360.md) && /## Timeline/.test(e360.md), 'Markdown summary rendered');
    assert.ok(/^time,kind,title,detail,source,url,caseId,caseTitle/.test(e360.csvHead) && e360.csvLines === 17, 'CSV summary rendered with header and 16 rows');
    assert.ok(e360.jsonOk, 'JSON summary parseable');
    assert.strictEqual(e360.exported, true, 'Entity 360 export returns true');
    assert.strictEqual(e360.saved, true, 'Entity 360 save returns true');
    assert.ok(e360.savedFinding && /Entity 360/.test(e360.savedFinding.title || '') && e360.savedFinding.source === 'Entity 360', 'Entity 360 saved as case finding: ' + JSON.stringify(e360.savedFinding));
    assert.ok(e360.savedEvidence && e360.savedEvidence.kind === 'entity-360' && e360.savedEvidence.tags.indexOf('entity-360') >= 0 && e360.savedEvidence.hasMd, 'Entity 360 saved as evidence-library item: ' + JSON.stringify(e360.savedEvidence));
    console.log('ok    v9728: Entity 360 aggregates 11 local sources with timeline, exports and save-to-case');

    /* ================= 2. RSS/Atom + sitemap watch ================= */
    const feed = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const rss = '<?xml version="1.0"?><rss version="2.0"><channel><title>Feed Test</title><item><title>Old item</title><link>https://feed.example.test/old</link><guid>old-1</guid><pubDate>Mon, 01 Jan 2026 00:00:00 GMT</pubDate></item><item><title>New item</title><link>https://feed.example.test/new</link><guid>new-2</guid><pubDate>Tue, 02 Jan 2026 00:00:00 GMT</pubDate><description>Fresh entry</description></item></channel></rss>';
      const atom = '<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><title>Atom Test</title><entry><title>Atom One</title><id>a1</id><link rel="alternate" href="https://atom.example/1"/><updated>2026-01-01T00:00:00Z</updated><summary>One</summary></entry></feed>';
      const sitemap = '<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://site.example/a</loc><lastmod>2026-01-01</lastmod></url><url><loc>https://site.example/b</loc></url></urlset>';
      const parsed = {
        rss: window.huginWatchParseFeed(rss), atom: window.huginWatchParseFeed(atom), sitemap: window.huginWatchParseFeed(sitemap), plain: window.huginWatchParseFeed('<html>not a feed</html>')
      };
      const origFetch = window.fetch;
      window.fetch = async function (url, opts) {
        if (String(url).indexOf('feed.example.test/rss.xml') >= 0) return new Response(rss, { status: 200, statusText: 'OK', headers: { 'content-type': 'application/rss+xml' } });
        return origFetch(url, opts);
      };
      await window.odWatchCheck('wfeed');
      await wait(120);
      window.fetch = origFetch;
      const a = JSON.parse(localStorage.getItem('od_watchlist_v1') || '[]');
      const w = a.find((x) => x.id === 'wfeed') || {};
      const doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
      const c = (doc.cases || []).find((x) => x.id === 'case_feed') || {};
      const f = (c.findings || []).find((x) => /Watchlist change:/.test(x.title || '')) || null;
      const evDoc = JSON.parse(localStorage.getItem('hugin_evidence_library_v1') || '{}');
      const ev = (evDoc.items || []).find((x) => x.kind === 'watch-change' && /feed\.example\.test/.test(x.url || '')) || null;
      const chain = await window.huginCustodyVerify(c);
      const diffBtn = document.querySelector('[data-watch-diff="wfeed"]');
      if (diffBtn) diffBtn.click();
      await wait(30);
      const modal = document.querySelector('.od-wdiff-box');
      const modalText = modal ? modal.textContent : '';
      const modalX = modal ? modal.querySelector('.od-wdiff-x') : null; if (modalX) modalX.click();
      return {
        parsed: {
          rssKind: parsed.rss && parsed.rss.kind, rssTitle: parsed.rss && parsed.rss.title, rssLen: parsed.rss && parsed.rss.entries.length, rssNewTitle: parsed.rss && parsed.rss.entries[1] && parsed.rss.entries[1].title,
          atomKind: parsed.atom && parsed.atom.kind, atomLen: parsed.atom && parsed.atom.entries.length, atomLink: parsed.atom && parsed.atom.entries[0] && parsed.atom.entries[0].link,
          siteKind: parsed.sitemap && parsed.sitemap.kind, siteLen: parsed.sitemap && parsed.sitemap.entries.length, siteLoc: parsed.sitemap && parsed.sitemap.entries[0] && parsed.sitemap.entries[0].link,
          plain: parsed.plain
        },
        watch: { kind: w.kind, feedKind: w.feedKind, feedTitle: w.feedTitle, state: w.state, newEntries: w.newEntries, entriesLen: (w.entries || []).length, capture: w.capture || null },
        finding: f ? { title: f.title, description: f.description, tags: f.tags, source: f.source, evidenceLen: (f.evidence || []).length } : null,
        evidence: ev ? { title: ev.title, kind: ev.kind, tags: ev.tags, text: ev.text } : null,
        custody: (c.custody || []).map((x) => ({ action: x.action, detail: x.detail })), chain, modalText: modalText.slice(0, 500)
      };
    });
    assert.ok(feed.parsed.rssKind === 'rss' && feed.parsed.rssTitle === 'Feed Test' && feed.parsed.rssLen === 2 && feed.parsed.rssNewTitle === 'New item', 'RSS parsed: ' + JSON.stringify(feed.parsed));
    assert.ok(feed.parsed.atomKind === 'atom' && feed.parsed.atomLen === 1 && feed.parsed.atomLink === 'https://atom.example/1', 'Atom parsed: ' + JSON.stringify(feed.parsed));
    assert.ok(feed.parsed.siteKind === 'sitemap' && feed.parsed.siteLen === 2 && feed.parsed.siteLoc === 'https://site.example/a', 'sitemap parsed: ' + JSON.stringify(feed.parsed));
    assert.strictEqual(feed.parsed.plain, null, 'non-feed HTML is not treated as a feed');
    assert.ok(feed.watch.kind === 'feed' && feed.watch.feedKind === 'rss' && feed.watch.feedTitle === 'Feed Test' && feed.watch.state === 'changed' && feed.watch.newEntries.length === 1 && feed.watch.newEntries[0].title === 'New item' && feed.watch.newEntries[0].link === 'https://feed.example.test/new' && feed.watch.entriesLen === 2, 'feed check finds only the new entry: ' + JSON.stringify(feed.watch));
    assert.ok(feed.watch.capture && feed.watch.capture.findingId && feed.watch.capture.caseId === 'case_feed' && feed.watch.capture.evidenceHash, 'feed capture metadata stored: ' + JSON.stringify(feed.watch.capture));
    assert.ok(feed.finding && /^Watchlist change:/.test(feed.finding.title) && /New entries: 1/.test(feed.finding.description) && /Changed lines: \+1 \/ -0/.test(feed.finding.description) && feed.finding.source === 'Watchlist monitoring' && feed.finding.tags.length === 3 && feed.finding.tags.indexOf('feed') >= 0 && feed.finding.evidenceLen === 1, 'feed change finding created: ' + JSON.stringify(feed.finding));
    assert.ok(feed.evidence && feed.evidence.kind === 'watch-change' && /Kind: feed \(rss\)/.test(feed.evidence.text) && /Feed: Feed Test/.test(feed.evidence.text) && /New item/.test(feed.evidence.text) && /https:\/\/feed\.example\.test\/new/.test(feed.evidence.text) && feed.evidence.tags.indexOf('feed') >= 0, 'feed evidence snapshot contains new entries: ' + JSON.stringify(feed.evidence));
    assert.ok(feed.custody.some((x) => x.action === 'watch.change') && feed.chain.ok === true, 'feed capture appends a valid custody chain: ' + JSON.stringify(feed.custody) + ' chain=' + JSON.stringify(feed.chain));
    assert.ok(/New feed\/sitemap entries/.test(feed.modalText) && /New item/.test(feed.modalText), 'feed diff modal lists new entries: ' + feed.modalText);
    console.log('ok    v9728: RSS/Atom/sitemap parsing, new-entry diff and feed capture into case/evidence/custody');

    /* ================= 3. Reverse image search + similar images ================= */
    const rev = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const btns = Array.from(document.querySelectorAll('#od-aiimg-card [data-rev]')).map((b) => b.getAttribute('data-rev'));
      const opened = [];
      const origOpen = window.open;
      window.open = function (u) { opened.push(String(u)); return null; };
      $('ai-img-url').value = 'https://images.example/pic.png';
      window.aiRevOpen('lens'); window.aiRevOpen('yandex'); window.aiRevOpen('tineye'); window.aiRevOpen('bing');
      window.open = origOpen;
      const card = $('od-similar-card'); if (card) card.open = true;
      return { btns, opened, cardInImg: !!document.querySelector('#bc-img-tab #od-similar-card'), waInImg: !!document.querySelector('#bc-img-tab #od-webarchive-card'), aiCard: !!document.querySelector('#od-aiimg-card [data-rev="lens"]') };
    });
    assert.deepStrictEqual(rev.btns, ['lens', 'yandex', 'tineye', 'bing'], 'four reverse-image buttons inside image analysis card');
    assert.ok(rev.aiCard && rev.cardInImg && rev.waInImg, 'reverse buttons and new cards placed in Images tab');
    assert.ok(/lens\.google\.com\/uploadbyurl\?url=https%3A%2F%2Fimages\.example%2Fpic\.png/.test(rev.opened[0]), 'Lens URL: ' + rev.opened[0]);
    assert.ok(/yandex\.com\/images\/search\?rpt=imageview&url=https%3A%2F%2Fimages\.example%2Fpic\.png/.test(rev.opened[1]), 'Yandex URL: ' + rev.opened[1]);
    assert.ok(/tineye\.com\/\?url=https%3A%2F%2Fimages\.example%2Fpic\.png/.test(rev.opened[2]), 'TinEye URL: ' + rev.opened[2]);
    assert.ok(/bing\.com\/images\/search\?view=detailv2&iss=sbi&q=imgurl:https%3A%2F%2Fimages\.example%2Fpic\.png/.test(rev.opened[3]), 'Bing URL: ' + rev.opened[3]);

    await page.evaluate(async (bytesA) => {
      const file = new File([new Uint8Array(bytesA)], 'exact-query.png', { type: 'image/png' });
      await window.odShotAdd(file, 'https://source.example/exact', 'exact archived');
      await window.odShotList();
    }, bytesA);
    await page.evaluate(() => {
      if (typeof window.odSwitchTab === 'function') window.odSwitchTab('bc-img-tab');
      const c = document.getElementById('od-similar-card'); if (c) c.open = true;
    });
    await page.setInputFiles('#od-similar-file', { name: 'query.png', mimeType: 'image/png', buffer: pngA });
    await page.click('#od-similar-run');
    await page.waitForFunction(() => window.odImageSimilarState() && window.odImageSimilarState().results.length > 0, null, { timeout: 15000 });
    const sim = await page.evaluate(() => {
      const last = window.odImageSimilarState();
      return {
        last: { candidatesCount: last.candidatesCount, matchedCount: last.matchedCount, results: last.results.map((r) => ({ source: r.source, name: r.name, score: r.score, exact: r.exact, sha256: r.sha256, dHashSim: r.dHashSim, aHashSim: r.aHashSim })) },
        query: last.query, status: document.getElementById('od-similar-status').textContent,
        badge: document.getElementById('od-similar-count').textContent,
        queryImg: !!document.querySelector('#od-similar-query img'),
        cards: document.querySelectorAll('#od-similar-results .od-similar-card-item').length
      };
    });
    assert.ok(sim.last.candidatesCount >= 3 && sim.last.matchedCount >= 3, 'candidates include archive, case evidence and evidence library: ' + JSON.stringify(sim.last));
    assert.ok(sim.last.results[0].exact === true && sim.last.results[0].score === 100 && sim.last.results[0].source === 'archive' && sim.last.results[0].name === 'exact-query.png' && sim.last.results[0].sha256 === shaA, 'exact archive match ranked first: ' + JSON.stringify(sim.last.results[0]));
    assert.ok(sim.last.results.some((r) => r.source === 'case' && r.name === 'checker.png') && sim.last.results.some((r) => r.source === 'evidence' && r.name === 'Library gradient image'), 'case and evidence-library images compared: ' + JSON.stringify(sim.last.results));
    assert.ok(sim.query.hash === shaA && sim.query.dHash && sim.query.aHash && sim.query.width === 32 && sim.query.height === 32, 'query hashes computed: ' + JSON.stringify(sim.query));
    assert.ok(/Compared \d+ local images?: \d+ ranked, top 100% similar/.test(sim.status), 'similar status: ' + sim.status);
    assert.ok(sim.queryImg && sim.cards >= 3 && Number(sim.badge) >= 3, 'similar UI rendered');
    console.log('ok    v9728: reverse-image buttons and local dHash/aHash similar-image ranking');

    /* ================= 4. Web archive WARC/MHTML + signed manifest ================= */
    const wa = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const card = $('od-webarchive-card'); if (card) card.open = true;
      $('api-proxy-url').value = '';
      const pageHtml = '<!doctype html><html><head><title>Archive Test Page</title></head><body><h1>Hello archive</h1><p>Evidence body.</p></body></html>';
      const origFetch = window.fetch;
      window.fetch = async function (url, opts) {
        if (String(url).indexOf('archive.example.test/page') >= 0) return new Response(pageHtml, { status: 200, statusText: 'OK', headers: { 'content-type': 'text/html; charset=utf-8', 'x-test': 'yes' } });
        return origFetch(url, opts);
      };
      const cap = await window.odWebArchiveCapture('https://archive.example.test/page');
      window.fetch = origFetch;
      if (!cap) return { error: 'capture failed', status: $('od-wa-status').textContent };
      const warcText = await cap.outputs.warc.blob.text();
      const mhtmlText = await cap.outputs.mhtml.blob.text();
      const manifest = JSON.parse(cap.manifestText);
      const vGood = await window.odWebArchiveVerify(cap.manifest);
      const vGoodStr = await window.odWebArchiveVerify(cap.manifestText);
      const t1 = JSON.parse(cap.manifestText); t1.title = 'Tampered title';
      const vTamperTitle = await window.odWebArchiveVerify(t1);
      const t2 = JSON.parse(cap.manifestText); t2.files[0].sha256 = '0'.repeat(64);
      const vTamperFile = await window.odWebArchiveVerify(t2);
      const t3 = JSON.parse(cap.manifestText); delete t3.integrity;
      const vUnsigned = await window.odWebArchiveVerify(t3);
      const statusBeforeSave = $('od-wa-status').textContent;
      $('od-wa-case').value = 'case_arch';
      const saved = await window.odWebArchiveSaveToCase();
      await wait(120);
      const doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
      const c = (doc.cases || []).find((x) => x.id === 'case_arch') || {};
      const f = (c.findings || []).find((x) => /Web archive:/.test(x.title || '')) || null;
      const evDoc = JSON.parse(localStorage.getItem('hugin_evidence_library_v1') || '{}');
      const ev = (evDoc.items || []).find((x) => x.kind === 'web-archive') || null;
      const chain = await window.huginCustodyVerify(c);
      return {
        cap: { url: cap.url, title: cap.title, status: cap.status, contentType: cap.contentType, sha256: cap.sha256, byteCount: cap.byteCount, files: cap.files, manifestName: cap.manifestName, algorithm: manifest.integrity && manifest.integrity.algorithm, sig: manifest.integrity && manifest.integrity.signature, keyId: manifest.integrity && manifest.integrity.keyId, payloadSha256: manifest.integrity && manifest.integrity.payloadSha256, manifestSha: manifest.sha256 },
        warcText: warcText.slice(0, 1200), mhtmlText: mhtmlText.slice(0, 800),
        vGood, vGoodStr, vTamperTitle, vTamperFile, vUnsigned, saved,
        finding: f ? { title: f.title, source: f.source, tags: f.tags, description: f.description } : null,
        evidence: ev ? { title: ev.title, kind: ev.kind, tags: ev.tags, text: ev.text } : null,
        custody: (c.custody || []).map((x) => ({ action: x.action, detail: x.detail })), chain,
        hist: window.odWebArchiveHistory().length,
        buttons: { warc: !$('od-wa-dl-warc').disabled, mhtml: !$('od-wa-dl-mhtml').disabled, man: !$('od-wa-dl-manifest').disabled, save: !$('od-wa-save-case').disabled },
        status: $('od-wa-status').textContent, statusBeforeSave
      };
    });
    assert.ok(!wa.error, 'web archive capture succeeded: ' + JSON.stringify(wa));
    assert.ok(wa.cap.url === 'https://archive.example.test/page' && wa.cap.title === 'Archive Test Page' && wa.cap.status === 200 && /text\/html/.test(wa.cap.contentType), 'capture metadata: ' + JSON.stringify(wa.cap));
    assert.ok(wa.cap.sha256 === crypto.createHash('sha256').update('<!doctype html><html><head><title>Archive Test Page</title></head><body><h1>Hello archive</h1><p>Evidence body.</p></body></html>').digest('hex'), 'page SHA-256 matches body');
    assert.ok(wa.cap.files.length === 2 && wa.cap.files.some((f) => f.format === 'warc' && /\.warc$/.test(f.name)) && wa.cap.files.some((f) => f.format === 'mhtml' && /\.mhtml$/.test(f.name)), 'WARC and MHTML files listed: ' + JSON.stringify(wa.cap.files));
    assert.ok(wa.cap.algorithm === 'ECDSA-P256-SHA256' && wa.cap.sig && wa.cap.keyId && wa.cap.payloadSha256, 'manifest signed with ECDSA P-256: ' + JSON.stringify(wa.cap));
    assert.ok(/^WARC\/1\.0\r\nWARC-Type: warcinfo/.test(wa.warcText) && /WARC-Type: response/.test(wa.warcText) && /WARC-Target-URI: https:\/\/archive\.example\.test\/page/.test(wa.warcText) && /WARC-Payload-Digest: sha256:/.test(wa.warcText) && /Content-Type: text\/html; charset=utf-8/.test(wa.warcText), 'WARC 1.0 output valid: ' + wa.warcText.slice(0, 500));
    assert.ok(/^From: <Saved by Hugin OSINT>/.test(wa.mhtmlText) && /MIME-Version: 1\.0/.test(wa.mhtmlText) && /multipart\/related/.test(wa.mhtmlText) && /Content-Transfer-Encoding: base64/.test(wa.mhtmlText) && /Content-Location: https:\/\/archive\.example\.test\/page/.test(wa.mhtmlText), 'MHTML output valid: ' + wa.mhtmlText.slice(0, 400));
    assert.ok(wa.vGood.ok === true && wa.vGood.signatureOk && wa.vGood.hashOk && wa.vGood.filesOk && wa.vGood.pageOk, 'manifest verifies cleanly: ' + JSON.stringify(wa.vGood));
    assert.ok(wa.vGoodStr.ok === true, 'manifest verifies from JSON string');
    assert.ok(wa.vTamperTitle.ok === false && /invalid/i.test(wa.vTamperTitle.error || ''), 'tampered title is rejected: ' + JSON.stringify(wa.vTamperTitle));
    assert.ok(wa.vTamperFile.ok === false, 'tampered file digest is rejected: ' + JSON.stringify(wa.vTamperFile));
    assert.ok(wa.vUnsigned.ok === false && /not signed/i.test(wa.vUnsigned.error || ''), 'unsigned manifest is rejected: ' + JSON.stringify(wa.vUnsigned));
    assert.ok(wa.saved && wa.saved.ok === true && wa.saved.caseId === 'case_arch' && wa.saved.findingId && wa.saved.evidenceHash && wa.saved.custodyHash, 'archive saved to case: ' + JSON.stringify(wa.saved));
    assert.ok(wa.finding && /^Web archive: Archive Test Page/.test(wa.finding.title) && wa.finding.source === 'Web Archive' && wa.finding.tags.indexOf('web-archive') >= 0 && /Page SHA-256:/.test(wa.finding.description), 'archive finding created: ' + JSON.stringify(wa.finding));
    assert.ok(wa.evidence && wa.evidence.kind === 'web-archive' && wa.evidence.tags.indexOf('warc') >= 0 && /Web archive snapshot/.test(wa.evidence.text) && /Manifest:/.test(wa.evidence.text), 'archive evidence saved: ' + JSON.stringify(wa.evidence));
    assert.ok(wa.custody.some((x) => x.action === 'archive.capture') && wa.chain.ok === true, 'archive capture custody chain valid: ' + JSON.stringify(wa.custody) + ' chain=' + JSON.stringify(wa.chain));
    assert.ok(wa.hist >= 1 && wa.buttons.warc && wa.buttons.mhtml && wa.buttons.man && wa.buttons.save, 'archive history and download buttons ready');
    assert.ok(/Manifest signed|Archived "Archive Test Page"/.test(wa.statusBeforeSave), 'archive status updated: ' + wa.statusBeforeSave);
    assert.ok(/Saved archive finding and evidence to "Archive Case"/.test(wa.status), 'archive save status updated: ' + wa.status);
    console.log('ok    v9728: WARC/MHTML archive, signed manifest verify/tamper detection and save-to-case');

    /* ================= 5. Play case geo-timeline ================= */
    const play = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-case-tab]').click(); await wait(220);
      const card = $('od-case-map-card'); if (card) card.open = true;
      const layers = [];
      function mkLayer(kind, data) {
        return { kind: kind, data: data || {}, addTo: function (m) { this.map = m; layers.push(this); return this; }, bindPopup: function (h) { this.popup = h; return this; }, remove: function () { const i = layers.indexOf(this); if (i >= 0) layers.splice(i, 1); } };
      }
      let fakeMap = null;
      window.L = {
        map: function (el) { fakeMap = { el: el, bounds: null, setView: function (c, z) { this.view = [c, z]; return this; }, invalidateSize: function () {}, fitBounds: function (c) { this.bounds = c; } }; return fakeMap; },
        tileLayer: function () { return { addTo: function () { return this; } }; },
        polyline: function (c, o) { return mkLayer('polyline', { coords: c, opts: o }); },
        circleMarker: function (ll, o) { return mkLayer('marker', { latlng: ll, opts: o }); }
      };
      await window.odCaseMapShow('case_map');
      await wait(60);
      const last = window.odCaseMapState();
      const st0 = window.odCaseMapPlayState();
      const staticCount = layers.length;
      const staticMarkers = layers.filter((l) => l.kind === 'marker').length;
      const resetRet = window.odCaseMapReset();
      const resetState = window.odCaseMapPlayState();
      const resetStatus = $('od-cm-play-status').textContent;
      const chips = Array.from(document.querySelectorAll('#od-cm-timeline [data-cm-ev]')).map((b) => ({ pi: b.getAttribute('data-cm-ev'), text: b.textContent }));
      const step1Ret = window.odCaseMapStep();
      const step1 = {
        state: window.odCaseMapPlayState(), status: $('od-cm-play-status').textContent,
        markers: layers.filter((l) => l.kind === 'marker').length, polylines: layers.filter((l) => l.kind === 'polyline').length,
        activeChips: document.querySelectorAll('#od-cm-timeline .od-cm-ev.is-active').length
      };
      window.odCaseMapStep();
      const step2 = {
        state: window.odCaseMapPlayState(), status: $('od-cm-play-status').textContent,
        markers: layers.filter((l) => l.kind === 'marker').length, polylines: layers.filter((l) => l.kind === 'polyline').length,
        polyCoords: layers.filter((l) => l.kind === 'polyline').map((l) => l.data.coords.length)
      };
      window.odCaseMapReset(); await wait(20);
      const chip2 = document.querySelector('#od-cm-timeline [data-cm-ev="2"]');
      if (chip2) chip2.click(); await wait(30);
      const jumped = { state: window.odCaseMapPlayState(), status: $('od-cm-play-status').textContent };
      window.odCaseMapReset(); $('od-cm-speed').value = '4';
      await window.odCaseMapPlay();
      const playingNow = { state: window.odCaseMapPlayState(), label: $('od-cm-play').textContent, status: $('od-cm-play-status').textContent };
      $('od-cm-pause').click(); await wait(20);
      const paused = { state: window.odCaseMapPlayState(), label: $('od-cm-play').textContent, status: $('od-cm-play-status').textContent };
      window.odCaseMapReset(); await wait(20);
      $('od-cm-speed').value = '4';
      await window.odCaseMapPlay();
      await wait(900);
      const done = { state: window.odCaseMapPlayState(), label: $('od-cm-play').textContent, status: $('od-cm-play-status').textContent };
      window.odCaseMapReset(); await wait(20);
      const finalLayers = { markers: layers.filter((l) => l.kind === 'marker').length, polylines: layers.filter((l) => l.kind === 'polyline').length };
      return {
        points: last ? last.points.map((p) => ({ title: p.title, at: p.at, ts: p.ts })) : null,
        lastLayers: last ? last.layers : null, scanned: last ? last.scanned : null,
        st0: { total: st0.total, index: st0.index, playing: st0.playing, order: st0.order.map((o) => o.title) },
        staticCount, staticMarkers, resetRet, resetState: { total: resetState.total, index: resetState.index, playing: resetState.playing, order: resetState.order.map((o) => o.title) }, resetStatus,
        chips, step1Ret, step1, step2, jumped, playingNow, paused, done, finalLayers
      };
    });
    assert.ok(play.points && play.points.length === 4 && play.lastLayers === 4 && play.scanned === 4, 'case map collects 4 geocoded findings: ' + JSON.stringify(play.points));
    assert.ok(play.points.some((p) => p.title === 'Undated pier' && p.at === '' && p.ts === 0), 'undated finding kept with no timestamp: ' + JSON.stringify(play.points));
    assert.deepStrictEqual(play.st0.order, ['First dock', 'Third office', 'Second warehouse', 'Undated pier'], 'playback order chronological with undated last: ' + JSON.stringify(play.st0.order));
    assert.ok(play.st0.total === 4 && play.st0.index === 0 && play.st0.playing === false, 'initial playback state');
    assert.ok(play.staticMarkers === 4 && play.staticCount === 4, 'static case map markers rendered before playback');
    assert.ok(play.resetRet === true && play.resetState.index === 0 && play.resetState.playing === false && /Playback reset · 4 events ready\./.test(play.resetStatus), 'reset state/status: ' + play.resetStatus);
    assert.ok(play.chips.length === 4 && play.chips[0].text.indexOf('First dock') >= 0 && play.chips[0].text.indexOf('2026-01-01 10:00') >= 0 && play.chips[3].text.indexOf('undated') >= 0, 'timeline chips rendered: ' + JSON.stringify(play.chips));
    assert.ok(play.step1Ret === true && play.step1.state.index === 1 && play.step1.state.playing === false && /Playing: 1\/4 · 2026-01-01 10:00:00 · First dock/.test(play.step1.status), 'step 1 status: ' + play.step1.status);
    assert.ok(play.step1.markers === 5 && play.step1.polylines === 0 && play.step1.activeChips === 1, 'step 1 adds one marker and no polyline: ' + JSON.stringify(play.step1));
    assert.ok(play.step2.state.index === 2 && /Playing: 2\/4 · 2026-01-02 10:00:00 · Third office/.test(play.step2.status), 'step 2 status: ' + play.step2.status);
    assert.ok(play.step2.markers === 6 && play.step2.polylines === 1 && play.step2.polyCoords[0] === 2, 'step 2 adds second marker and route polyline: ' + JSON.stringify(play.step2));
    assert.ok(play.jumped.state.index === 2 && play.jumped.state.current && play.jumped.state.current.title === 'Third office' && /Playback: 2\/4/.test(play.jumped.status), 'timeline chip jumps to event: ' + JSON.stringify(play.jumped));
    assert.ok(play.playingNow.state.playing === true && play.playingNow.state.index === 1 && /⏸ Playing/.test(play.playingNow.label) && /Playing: 1\/4/.test(play.playingNow.status), 'play starts and advances: ' + JSON.stringify(play.playingNow));
    assert.ok(play.paused.state.playing === false && play.paused.state.index === 1 && /▶ Play case/.test(play.paused.label) && /Paused at 1\/4/.test(play.paused.status), 'pause stops playback: ' + JSON.stringify(play.paused));
    assert.ok(play.done.state.playing === false && play.done.state.index === 4 && /▶ Play case/.test(play.done.label) && /Playback complete: 4\/4 events · Map Play Case\./.test(play.done.status), 'playback completes: ' + JSON.stringify(play.done));
    assert.ok(play.finalLayers.markers === 4 && play.finalLayers.polylines === 0, 'reset clears playback layers but keeps static map: ' + JSON.stringify(play.finalLayers));
    console.log('ok    v9728: Play case geo-timeline orders events, reveals markers/route, steps, jumps, pauses and completes');

    assert.deepStrictEqual(errors, [], 'no page errors');
    console.log('ok    v9728: Entity 360, feed watch, similar images, signed web archive and play case');
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error('fail  v9728: ' + (e && e.stack || e)); process.exit(1); });
