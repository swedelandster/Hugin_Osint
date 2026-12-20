/* v9.720: dork watch + result parser, TLS inspector + BGP/RPKI monitor, image compare + batch EXIF GPS map. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { PNG } = require('pngjs');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');

assert.ok(html.indexOf('id="od-watch-dork-btn"') >= 0 || html.indexOf('Watch this dork') >= 0, 'watch this dork UI in build');
assert.ok(html.indexOf('id="od-tls-card"') >= 0 && html.indexOf('id="od-rpki-card"') >= 0, 'TLS and RPKI cards in build');
assert.ok(html.indexOf('id="od-imgcompare-card"') >= 0 && html.indexOf('id="od-imggps-card"') >= 0, 'image compare and GPS cards in build');
assert.ok(html.indexOf('odDorkParserRun') >= 0 && html.indexOf('inspect_tls') >= 0 && html.indexOf('odRpkiCheck') >= 0, 'helpers in build');

function makeExifJpeg(lat, lon, dt, make, model) {
  const b = Buffer.alloc(1024), T = 6;
  b.write('Exif\0\0', 0, 'latin1');
  b.write('II', T, 'latin1'); b.writeUInt16LE(42, T + 2); b.writeUInt32LE(8, T + 4);
  const latRef = lat < 0 ? 'S' : 'N', lonRef = lon < 0 ? 'W' : 'E';
  const alat = Math.abs(lat), alon = Math.abs(lon);
  function dms(v) { const d = Math.floor(v), m = Math.floor((v - d) * 60), s = (v - d - m / 60) * 3600; return [[d, 1], [m, 1], [Math.round(s * 1000), 1000]]; }
  function writeRats(off, rats) { rats.forEach((r, i) => { b.writeUInt32LE(r[0], T + off + i * 8); b.writeUInt32LE(r[1], T + off + i * 8 + 4); }); }
  const ifd0Size = 2 + 4 * 12 + 4, gpsOff = 8 + ifd0Size, gpsSize = 2 + 4 * 12 + 4;
  let dataOff = gpsOff + gpsSize;
  const makeBuf = Buffer.from(make + '\0', 'latin1'), modelBuf = Buffer.from(model + '\0', 'latin1'), dtBuf = Buffer.from(dt + '\0', 'latin1');
  const makeOff = dataOff; makeBuf.copy(b, T + dataOff); dataOff += makeBuf.length;
  const modelOff = dataOff; modelBuf.copy(b, T + dataOff); dataOff += modelBuf.length;
  const dtOff = dataOff; dtBuf.copy(b, T + dataOff); dataOff += dtBuf.length;
  const latOff = dataOff; writeRats(latOff, dms(alat)); dataOff += 24;
  const lonOff = dataOff; writeRats(lonOff, dms(alon)); dataOff += 24;
  let p = T + 8; b.writeUInt16LE(4, p); p += 2;
  function e(tag, type, count, val, inline) { b.writeUInt16LE(tag, p); b.writeUInt16LE(type, p + 2); b.writeUInt32LE(count, p + 4); if (inline) inline(p + 8); else b.writeUInt32LE(val, p + 8); p += 12; }
  e(271, 2, makeBuf.length, makeOff); e(272, 2, modelBuf.length, modelOff); e(306, 2, dtBuf.length, dtOff); e(34853, 4, 1, 0, (o) => b.writeUInt32LE(gpsOff, o));
  b.writeUInt32LE(0, p);
  let gp = T + gpsOff; b.writeUInt16LE(4, gp); gp += 2;
  function ge(tag, type, count, val, inline) { b.writeUInt16LE(tag, gp); b.writeUInt16LE(type, gp + 2); b.writeUInt32LE(count, gp + 4); if (inline) inline(gp + 8); else b.writeUInt32LE(val, gp + 8); gp += 12; }
  ge(1, 2, 2, 0, (o) => b.write(latRef + '\0', o, 'latin1'));
  ge(2, 5, 3, latOff);
  ge(3, 2, 2, 0, (o) => b.write(lonRef + '\0', o, 'latin1'));
  ge(4, 5, 3, lonOff);
  b.writeUInt32LE(0, gp);
  return b.subarray(0, 400);
}
function makePng(w, h, fn) {
  const png = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, c = fn(x, y, w, h); png.data[i] = c[0]; png.data[i + 1] = c[1]; png.data[i + 2] = c[2]; png.data[i + 3] = 255; }
  return PNG.sync.write(png);
}

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9720: static checks (playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => {
      try {
        if (window !== window.top) return;
        const now = new Date().toISOString();
        const cases = [
          { id: 'case_dw', title: 'Dork Watch Case', status: 'open', priority: 'normal', owner: 'Analyst', summary: '', tags: [], createdAt: now, updatedAt: now, notes: [], links: [], findings: [], custody: [], snapshots: [], comments: [], tasks: [] },
          { id: 'case_img', title: 'Image Case', status: 'open', priority: 'normal', owner: 'Analyst', summary: '', tags: [], createdAt: now, updatedAt: now, notes: [], links: [], findings: [], custody: [], snapshots: [], comments: [], tasks: [] }
        ];
        localStorage.setItem('hugin_eula_v1', JSON.stringify({ version: '1.0', acceptedAt: now }));
        localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: cases }));
        localStorage.setItem('od-case-active', 'case_dw');
        localStorage.setItem('hugin_invest_link_v1', JSON.stringify({ caseId: 'case_dw' }));
        localStorage.setItem('hugin_entity_graph_v1', JSON.stringify({ version: 1, nodes: [], edges: [] }));
        localStorage.setItem('hugin_evidence_library_v1', JSON.stringify({ items: [] }));
        ['od_watchlist_v1', 'hugin_tls_history_v1', 'hugin_rpki_watch_v1', 'hugin_dork_recipes_v1', 'hugin_custom_playbooks_v1', 'hugin_local_rag_index_v1', 'od_agent_cfg_v1', 'hugin_playbooks_v1'].forEach((k) => localStorage.removeItem(k));
      } catch (e) {}
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
    await page.goto('file://' + FILE);
    await page.waitForFunction(() => typeof window.odWatchDorkAdd === 'function' && typeof window.odDorkParserRun === 'function' && typeof window.odTlsInspect === 'function' && typeof window.odRpkiAdd === 'function' && typeof window.odImageCompare === 'function' && typeof window.odImageGpsRun === 'function', null, { timeout: 20000 });
    await page.evaluate(() => { const b = document.getElementById('od-bootscreen'); if (b) b.remove(); });
    await page.waitForTimeout(700);

    /* ================= 1a. Watch this dork ================= */
    const watchDork = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      $('dork-site').value = 'watch.example'; $('dork-filetype').value = 'pdf'; $('dork-keywords').value = 'leak'; updateDork();
      $('od-watch-dork-btn').click(); await wait(80);
      const panel = $('od-watch-dork-panel');
      const preview = $('od-watch-dork-preview').textContent;
      const caseOpts = Array.from($('od-watch-dork-case').options).map((o) => ({ v: o.value, t: o.textContent }));
      $('od-watch-dork-interval').value = '60'; $('od-watch-dork-case').value = 'case_dw'; $('od-watch-dork-webhook').value = 'https://hooks.example/dork';
      $('od-watch-dork-add').click(); await wait(100);
      const list = JSON.parse(localStorage.getItem('od_watchlist_v1') || '[]');
      const status = $('od-watch-dork-status').textContent;
      $('od-watch-dork-add').click(); await wait(80);
      const list2 = JSON.parse(localStorage.getItem('od_watchlist_v1') || '[]');
      const dupStatus = $('od-watch-dork-status').textContent;
      return { visible: !panel.hidden, preview: preview, caseOpts: caseOpts, list: list, status: status, dupCount: list2.length, dupStatus: dupStatus };
    });
    assert.ok(watchDork.visible && watchDork.preview === 'site:watch.example filetype:pdf leak', 'Watch this dork panel shows current dork: ' + JSON.stringify(watchDork));
    assert.ok(watchDork.caseOpts.some((o) => o.v === 'case_dw' && /Dork Watch Case/.test(o.t)), 'watch dork panel lists cases');
    assert.strictEqual(watchDork.list.length, 1, 'watch record added');
    assert.ok(watchDork.list[0].query === 'site:watch.example filetype:pdf leak' && watchDork.list[0].engine === 'google' && watchDork.list[0].interval === 60 && watchDork.list[0].caseId === 'case_dw' && watchDork.list[0].webhook === 'https://hooks.example/dork' && watchDork.list[0].notify === true && watchDork.list[0].state === '', 'watch record stores query, engine, interval, case, webhook and notify: ' + JSON.stringify(watchDork.list[0]));
    assert.ok(/Added to Watchlist: 60 min/.test(watchDork.status) && /captures changes to Dork Watch Case/.test(watchDork.status), 'watch status message: ' + watchDork.status);
    assert.ok(watchDork.dupCount === 1 && /already in the Watchlist/.test(watchDork.dupStatus), 'duplicate dork is rejected');
    console.log('ok    v9720: Watch this dork sends current dork with interval, case capture, notify and webhook to Watchlist');

    /* ================= 1b. Result parser ================= */
    const parser = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      window.__copied = [];
      try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__copied.push(String(t)); } }, configurable: true }); } catch (e) {}
      if ($('od-watch-dork-panel')) $('od-watch-dork-close').click();
      $('od-rp-open-btn').click(); await wait(350);
      const tab = document.querySelector('#od-rp-panel [data-od-rp-tab="parser"]'); if (tab) tab.click(); await wait(100);
      $('od-rp-parser-input').value = 'https://www.example.com/admin/login?next=/dashboard&debug=1\nhttps://example.com/admin/login?debug=1\nhttps://docs.example.org/files/report.pdf?token=abc\nContact ops@example.com or visit portal.example.net/secret/path?uid=42';
      $('od-rp-parser-run').click(); await wait(120);
      const st = window.odDorkParserState();
      const sum = $('od-rp-parser-summary').textContent;
      const rows = document.querySelectorAll('#od-rp-parser-results .od-rp-parser-sug').length;
      const domChips = Array.from(document.querySelectorAll('#od-rp-parser-results .od-rp-domain-chip strong')).map((x) => x.textContent);
      const sugs = st ? st.suggestions.map((s) => ({ site: s.site, inurl: s.inurl, dork: s.dork })) : [];
      const idx = sugs.findIndex((s) => s.site === 'portal.example.net' && /secret\/path/.test(s.inurl));
      const useBtn = document.querySelector('#od-rp-parser-results [data-od-parser-use="' + idx + '"]');
      if (useBtn) useBtn.click(); await wait(100);
      const used = { site: $('dork-site').value, inurl: $('dork-inurl').value, keywords: $('dork-keywords').value, out: $('dork-output').textContent };
      $('od-rp-parser-copyall').click(); await wait(120);
      const copied = window.__copied.slice();
      // add domains to graph
      $('od-rp-parser-graph').click(); await wait(100);
      const graph1 = JSON.parse(localStorage.getItem('hugin_entity_graph_v1') || '{"nodes":[],"edges":[]}');
      $('od-rp-parser-graph').click(); await wait(80);
      const graph2 = JSON.parse(localStorage.getItem('hugin_entity_graph_v1') || '{"nodes":[],"edges":[]}');
      // save to case
      const before = (JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).find((c) => c.id === 'case_dw') || {};
      $('od-rp-parser-save').click(); await wait(300);
      const afterCase = (JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).find((c) => c.id === 'case_dw') || {};
      const evs = JSON.parse(localStorage.getItem('hugin_evidence_library_v1') || '{"items":[]}').items || [];
      const saveStatus = $('od-rp-parser-status').textContent;
      // send to matrix
      $('od-rp-parser-matrix').click(); await wait(120);
      const matrixTargets = $('od-rp-matrix-targets').value;
      const matrixVisible = !$('od-rp-matrix').hidden;
      return {
        urls: st.urls, domains: st.domains.map((d) => ({ host: d.host, count: d.count, paths: d.paths, params: d.params })), emails: st.emails, paths: st.paths, params: st.params,
        sum: sum, rows: rows, domChips: domChips, sugs: sugs, used: used, copied: copied, copiedExpected: sugs.map((s) => s.dork).join('\n'),
        graph1: graph1.nodes.map((n) => ({ name: n.name, type: n.type })), graph2Count: graph2.nodes.length,
        findingsBefore: (before.findings || []).length, findingsAfter: (afterCase.findings || []).length, finding: (afterCase.findings || [])[0] || null,
        evidence: evs.find((x) => x.tool === 'Dork Result Parser') || null, saveStatus: saveStatus, matrixTargets: matrixTargets, matrixVisible: matrixVisible
      };
    });
    assert.strictEqual(parser.urls.length, 4, 'four unique URLs parsed: ' + JSON.stringify(parser.urls));
    assert.deepStrictEqual(parser.domains.map((d) => d.host).sort(), ['docs.example.org', 'example.com', 'portal.example.net'], 'three unique domains parsed: ' + JSON.stringify(parser.domains));
    const ex = parser.domains.find((d) => d.host === 'example.com');
    assert.ok(ex.count === 2 && ex.paths.indexOf('/admin/login') >= 0 && ex.params.indexOf('debug') >= 0 && ex.params.indexOf('next') >= 0, 'example.com aggregates URL count, path and query parameters: ' + JSON.stringify(ex));
    assert.deepStrictEqual(parser.emails, ['ops@example.com'], 'emails parsed');
    assert.ok(parser.paths.indexOf('/files/report.pdf') >= 0 && parser.paths.indexOf('/secret/path') >= 0, 'paths extracted');
    assert.ok(parser.params.indexOf('token') >= 0 && parser.params.indexOf('uid') >= 0, 'query parameters extracted');
    assert.ok(/4 URLs/.test(parser.sum) && /3 domains/.test(parser.sum) && /1 email/.test(parser.sum), 'parser summary chips: ' + parser.sum);
    assert.strictEqual(parser.rows, parser.sugs.length, 'suggestion rows rendered');
    assert.ok(parser.sugs.some((s) => s.site === 'example.com' && s.inurl === '/admin/login' && s.dork === 'site:example.com inurl:/admin/login'), 'path follow-up dork suggested: ' + JSON.stringify(parser.sugs));
    assert.ok(parser.sugs.some((s) => s.site === 'docs.example.org' && s.inurl === 'token=' && /inurl:token=/.test(s.dork)), 'parameter follow-up dork suggested');
    assert.ok(parser.domChips.indexOf('example.com') >= 0 && parser.domChips.indexOf('portal.example.net') >= 0, 'domain chips rendered');
    assert.deepStrictEqual(parser.used, { site: 'portal.example.net', inurl: '/secret/path', keywords: '', out: 'site:portal.example.net inurl:/secret/path' }, 'Use applies the suggestion to generator fields and output: ' + JSON.stringify(parser.used));
    assert.deepStrictEqual(parser.copied, [parser.copiedExpected], 'Copy all writes all suggested dorks');
    assert.strictEqual(parser.graph1.length, 3, 'three domains added to graph');
    assert.ok(parser.graph1.every((n) => n.type === 'domain' && ['docs.example.org', 'example.com', 'portal.example.net'].indexOf(n.name) >= 0), 'graph nodes are typed domains');
    assert.strictEqual(parser.graph2Count, 3, 'second add to graph does not duplicate');
    assert.strictEqual(parser.findingsAfter, parser.findingsBefore + 1, 'Save to case adds a finding');
    assert.ok(parser.finding && parser.finding.source === 'Dork Result Parser' && /Parsed 4 URL/.test(parser.finding.title || '') && /Follow-up dorks:/.test(parser.finding.description || '') && /portal\.example\.net/.test(parser.finding.description || ''), 'saved finding contains parser summary: ' + JSON.stringify({ title: parser.finding && parser.finding.title, desc: (parser.finding && parser.finding.description || '').slice(0, 260) }));
    assert.ok(parser.evidence && parser.evidence.kind === 'case-capture' && /Follow-up dorks:/.test(parser.evidence.text || '') && /site:example\.com inurl:\/admin\/login/.test(parser.evidence.text || ''), 'evidence library stores parsed summary and follow-up dorks');
    assert.strictEqual(parser.matrixTargets, 'example.com\ndocs.example.org\nportal.example.net', 'Send domains to matrix fills targets in frequency order');
    assert.ok(parser.matrixVisible, 'parser switches to batch matrix pane');
    console.log('ok    v9720: result parser extracts URLs/domains/paths/params/emails, builds follow-up dorks and routes to generator/case/graph/matrix');

    /* ================= 2a. TLS inspector ================= */
    const tls = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const certA = { fingerprint_sha256: 'a'.repeat(64), subject: 'CN=old.example', issuer: 'CN=Old CA', not_before: 'Jan 1 00:00:00 2026 GMT', not_after: 'Apr 1 00:00:00 2026 GMT', serial: '111', san: ['old.example', 'www.old.example'], days_left: 30, pem: '-----BEGIN CERTIFICATE-----\nOLD\n-----END CERTIFICATE-----' };
      const certB = { fingerprint_sha256: 'b'.repeat(64), subject: 'CN=old.example', issuer: 'CN=New CA', not_before: 'Feb 1 00:00:00 2026 GMT', not_after: 'Aug 1 00:00:00 2026 GMT', serial: '222', san: ['old.example', 'api.old.example'], days_left: 120, pem: '-----BEGIN CERTIFICATE-----\nNEW\n-----END CERTIFICATE-----' };
      window.__tlsMode = 'A'; window.__tlsCalls = [];
      window.fetch = async function (u) {
        const url = String(u); window.__tlsCalls.push(url);
        if (url.indexOf('/net_tls') >= 0) {
          const B = window.__tlsMode === 'B';
          return { ok: true, status: 200, json: async () => ({ ok: true, host: 'tls.example', port: 443, address: '203.0.113.9', version: B ? 'TLSv1.3' : 'TLSv1.2', cipher: { name: B ? 'TLS_AES_256_GCM_SHA384' : 'ECDHE-RSA-AES128-GCM-SHA256', protocol: B ? 'TLSv1.3' : 'TLSv1.2', bits: 256 }, alpn: 'h2', verified: !B, verify_error: B ? 'certificate has expired' : '', cert: B ? certB : certA, chain: [{ position: 0, subject: 'CN=old.example', issuer: B ? 'CN=New CA' : 'CN=Old CA', not_before: 'Feb 1 00:00:00 2026 GMT', not_after: 'Aug 1 00:00:00 2026 GMT', fingerprint_sha256: B ? 'b'.repeat(64) : 'a'.repeat(64) }, { position: 1, subject: B ? 'CN=New CA' : 'CN=Old CA', issuer: 'CN=Old Root', not_before: 'Jan 1 00:00:00 2025 GMT', not_after: 'Jan 1 00:00:00 2030 GMT', fingerprint_sha256: 'c'.repeat(64) }], chain_length: 2 }) };
        }
        return { ok: true, status: 200, json: async () => ({}) };
      };
      $('od-tls-host').value = 'tls.example'; $('od-tls-port').value = '443';
      $('od-tls-run').click(); await wait(180);
      const first = {
        status: $('od-tls-status').textContent, out: $('od-tls-out').textContent, html: $('od-tls-out').innerHTML, changes: $('od-tls-changes').textContent,
        chainRows: document.querySelectorAll('#od-tls-out .od-tls-chain-row').length, sans: Array.from(document.querySelectorAll('#od-tls-out .od-tls-san')).map((x) => x.textContent), hist: $('od-tls-history').textContent,
        histData: JSON.parse(localStorage.getItem('hugin_tls_history_v1') || '{}')
      };
      window.__tlsMode = 'B';
      $('od-tls-run').click(); await wait(180);
      const second = { status: $('od-tls-status').textContent, changes: $('od-tls-changes').textContent, hist: $('od-tls-history').textContent, histData: JSON.parse(localStorage.getItem('hugin_tls_history_v1') || '{}'), out: $('od-tls-out').textContent };
      return { first: first, second: second, calls: window.__tlsCalls.slice() };
    });
    assert.ok(tls.calls.length === 2 && /\/net_tls\?host=tls\.example&port=443/.test(tls.calls[0]), 'TLS inspector calls helper /net_tls with host and port: ' + JSON.stringify(tls.calls));
    assert.ok(/TLSv1\.2/.test(tls.first.status) && /ECDHE-RSA-AES128-GCM-SHA256/.test(tls.first.status) && /verified/.test(tls.first.status), 'first TLS summary: ' + tls.first.status);
    assert.ok(tls.first.out.indexOf('TLSv1.2 · ECDHE-RSA-AES128-GCM-SHA256 · 256 bits · ALPN h2') >= 0 && tls.first.out.indexOf('CN=old.example') >= 0 && tls.first.out.indexOf('CN=Old CA') >= 0 && tls.first.out.indexOf('a'.repeat(64)) >= 0 && tls.first.out.indexOf('-----BEGIN CERTIFICATE-----') >= 0, 'first TLS output includes version, cipher, subject, issuer, fingerprint and PEM');
    assert.ok(tls.first.chainRows === 2 && tls.first.sans.join(',') === 'old.example,www.old.example', 'first TLS output shows chain and SANs');
    assert.ok(/First inspection for tls\.example stored as baseline/.test(tls.first.changes) && tls.first.histData['tls.example'].length === 1, 'first TLS inspection stored as baseline');
    assert.ok(/TLSv1\.3/.test(tls.second.status) && /not verified/.test(tls.second.status), 'second TLS summary reflects new cipher and verification failure: ' + tls.second.status);
    const tlsCh = tls.second.changes;
    for (const needle of ['Certificate fingerprint changed', 'Issuer changed', 'Expiry changed', 'SANs changed', 'added: api.old.example', 'removed: www.old.example', 'Cipher/TLS changed', 'Verification status changed']) assert.ok(tlsCh.indexOf(needle) >= 0, 'TLS change list includes ' + needle + ': ' + tlsCh);
    assert.ok(tls.second.histData['tls.example'].length === 2 && /History for tls\.example \(2\)/.test(tls.second.hist) && /TLSv1\.3/.test(tls.second.hist), 'TLS history stores two inspections and renders history');
    console.log('ok    v9720: TLS inspector shows chain, SANs, expiry, cipher, PEM and diffs against per-host history');

    /* ================= 2b. BGP / RPKI monitor ================= */
    const rpki = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      window.__rpkiMode = 'base'; window.__rpkiWebhooks = []; window.__rpkiNotified = []; window.__rpkiCalls = [];
      try {
        function FakeNotify(title, opts) { window.__rpkiNotified.push({ title: title, body: opts && opts.body }); }
        FakeNotify.permission = 'granted'; FakeNotify.requestPermission = async () => 'granted';
        Object.defineProperty(window, 'Notification', { value: FakeNotify, configurable: true, writable: true });
      } catch (e) {}
      window.fetch = async function (u, opts) {
        const url = String(u); window.__rpkiCalls.push(url);
        const okj = (obj) => ({ ok: true, status: 200, json: async () => obj });
        if (url.indexOf('hooks.example/rpki') >= 0) { window.__rpkiWebhooks.push(JSON.parse((opts && opts.body) || '{}')); return { ok: true, status: 200, json: async () => ({}) }; }
        if (url.indexOf('announced-prefixes/data.json?resource=AS64500') >= 0) {
          const prefixes = window.__rpkiMode === 'base' ? ['203.0.113.0/24'] : ['203.0.113.0/24', '198.51.100.0/24'];
          return okj({ data: { prefixes: prefixes.map((p) => ({ prefix: p })) } });
        }
        if (url.indexOf('rpki-validation/data.json?resource=AS64500') >= 0) {
          const p = decodeURIComponent((url.match(/prefix=([^&]+)/) || [])[1] || '');
          if (window.__rpkiMode === 'base') return okj({ data: { status: 'valid', reason: 'ok' } });
          return okj({ data: { status: 'invalid', reason: 'no ROA for ' + p } });
        }
        if (url.indexOf('prefix-overview/data.json') >= 0) return okj({ data: { asns: [{ asn: 64500, holder: 'Test AS' }] } });
        if (url.indexOf('routing-status/data.json') >= 0) return okj({ data: { observed: true, origin: '64500' } });
        if (url.indexOf('rpki-validation/data.json') >= 0) return okj({ data: { status: 'unknown', reason: 'no data' } });
        return okj({ data: {} });
      };
      // navigate to network tab / open RPKI card
      document.querySelector('li[data-key="tab-bc-net"]').click(); await wait(200);
      const card = $('od-rpki-card'); if (card) card.open = true;
      $('od-rpki-input').value = 'as64500'; $('od-rpki-webhook').value = 'https://hooks.example/rpki'; $('od-rpki-notify').checked = true;
      $('od-rpki-add').click(); await wait(80);
      let list = JSON.parse(localStorage.getItem('hugin_rpki_watch_v1') || '[]');
      const m0 = list[0] || {};
      const newRow = ($('od-rpki-list').textContent || '');
      const checkBtn = document.querySelector('#od-rpki-list [data-rpki-check="' + m0.id + '"]'); if (checkBtn) checkBtn.click(); await wait(200);
      list = JSON.parse(localStorage.getItem('hugin_rpki_watch_v1') || '[]');
      const base = { state: list[0].state, snapshot: list[0].snapshot, changes: list[0].changes, invalidCount: list[0].invalidCount, row: $('od-rpki-list').textContent, webhooks: window.__rpkiWebhooks.length, notified: window.__rpkiNotified.length };
      // same check
      document.querySelector('#od-rpki-list [data-rpki-check="' + m0.id + '"]').click(); await wait(200);
      list = JSON.parse(localStorage.getItem('hugin_rpki_watch_v1') || '[]');
      const same = { state: list[0].state, snapshot: list[0].snapshot.prefixes, row: $('od-rpki-list').textContent, webhooks: window.__rpkiWebhooks.length, notified: window.__rpkiNotified.length };
      // changed check
      window.__rpkiMode = 'changed';
      document.querySelector('#od-rpki-list [data-rpki-check="' + m0.id + '"]').click(); await wait(220);
      list = JSON.parse(localStorage.getItem('hugin_rpki_watch_v1') || '[]');
      const changed = { state: list[0].state, changes: list[0].changes, invalidCount: list[0].invalidCount, row: $('od-rpki-list').textContent, webhooks: window.__rpkiWebhooks.slice(), notified: window.__rpkiNotified.slice(), status: $('od-rpki-status').textContent, rpki: list[0].snapshot.rpki };
      // prefix monitor
      $('od-rpki-input').value = '198.51.100.0/24'; $('od-rpki-webhook').value = '';
      $('od-rpki-add').click(); await wait(80);
      const list2 = JSON.parse(localStorage.getItem('hugin_rpki_watch_v1') || '[]');
      const pm = list2.find((m) => m.type === 'prefix') || {};
      const pmRes = pm.id ? await window.odRpkiCheck(pm.id) : null;
      const list3 = JSON.parse(localStorage.getItem('hugin_rpki_watch_v1') || '[]');
      const pmNow = list3.find((m) => m.id === pm.id) || {};
      return { m0: { resource: m0.resource, type: m0.type, state: m0.state, notify: m0.notify, webhook: m0.webhook }, newRow: newRow, base: base, same: same, changed: changed, pm: { resource: pm.resource, type: pm.type, state: pmNow.state, snapshot: pmNow.snapshot, last: pmRes && pmRes.monitor && pmRes.monitor.state } };
    });
    assert.deepStrictEqual({ resource: rpki.m0.resource, type: rpki.m0.type, state: rpki.m0.state, notify: rpki.m0.notify, webhook: rpki.m0.webhook }, { resource: 'AS64500', type: 'asn', state: 'new', notify: true, webhook: 'https://hooks.example/rpki' }, 'ASN monitor added with normalized resource, notify and webhook');
    assert.ok(/Not checked/.test(rpki.newRow) && /AS64500/.test(rpki.newRow), 'new monitor row shows resource and not-checked state');
    assert.ok(rpki.base.state === 'baseline' && rpki.base.snapshot.prefixes.length === 1 && rpki.base.snapshot.valid === 1 && rpki.base.snapshot.invalid === 0 && rpki.base.changes === null && rpki.base.notified === 0 && rpki.base.webhooks === 0, 'first check stores valid baseline without alert: ' + JSON.stringify(rpki.base));
    assert.ok(rpki.same.state === 'same' && rpki.same.webhooks === 0 && rpki.same.notified === 0, 'unchanged check marks same without alert');
    assert.ok(rpki.changed.state === 'changed' && rpki.changed.changes.prefixesAdded.join(',') === '198.51.100.0/24' && rpki.changed.changes.rpkiChanged.length === 2 && rpki.changed.invalidCount === 2, 'changed check reports added prefix and RPKI changes: ' + JSON.stringify(rpki.changed.changes));
    assert.ok(rpki.changed.rpki['198.51.100.0/24'].status === 'invalid' && rpki.changed.rpki['203.0.113.0/24'].status === 'invalid', 'RPKI statuses stored invalid for changed prefixes');
    assert.ok(rpki.changed.webhooks.length === 1 && rpki.changed.webhooks[0].resource === 'AS64500' && rpki.changed.webhooks[0].state === 'changed' && rpki.changed.webhooks[0].invalidCount === 2 && rpki.changed.webhooks[0].changes.prefixesAdded.length === 1, 'changed monitor posts JSON webhook payload: ' + JSON.stringify(rpki.changed.webhooks[0]));
    assert.ok(rpki.changed.notified.length === 1 && /AS64500/.test(rpki.changed.notified[0].body || ''), 'browser notification fired on route/RPKI change: ' + JSON.stringify(rpki.changed.notified));
    assert.ok(/Changed/.test(rpki.changed.row) && /\+1 prefix/.test(rpki.changed.row) && /198\.51\.100\.0\/24 · invalid/.test(rpki.changed.row) && /RPKI 0 valid · 2 invalid/.test(rpki.changed.row), 'monitor row shows state, changes and RPKI badges: ' + rpki.changed.row);
    assert.ok(rpki.pm.resource === '198.51.100.0/24' && rpki.pm.type === 'prefix' && rpki.pm.state === 'warning' && rpki.pm.snapshot.asns.join(',') === 'AS64500' && rpki.pm.snapshot.observed === true && rpki.pm.snapshot.origin === '64500' && rpki.pm.snapshot.rpki['198.51.100.0/24'].status === 'unknown', 'prefix monitor resolves origin ASN, observed state and RPKI unknown: ' + JSON.stringify(rpki.pm));
    console.log('ok    v9720: BGP/RPKI monitor stores baselines, detects prefix/RPKI changes, alerts via notification/webhook and checks prefixes');

    /* ================= 3a. Image comparison ================= */
    await page.evaluate(() => { document.querySelector('li[data-key="tab-bc-img"]').click(); });
    await page.waitForTimeout(250);
    const bufA = makePng(16, 16, (x, y) => [x * 16, y * 16, (x + y) * 8]);
    const bufB = makePng(16, 16, (x, y) => [x * 16, y * 16, (x + y) * 8]);
    const bufC = makePng(16, 16, (x, y) => (x < 8 ? [255 - x * 10, y * 12, 30] : [x * 16, y * 16, (x + y) * 8]));
    await page.setInputFiles('#od-imgcmp-a', { name: 'before.png', mimeType: 'image/png', buffer: bufA });
    await page.setInputFiles('#od-imgcmp-b', { name: 'after.png', mimeType: 'image/png', buffer: bufB });
    const cmpSame = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const card = $('od-imgcompare-card'); if (card) card.open = true;
      $('od-imgcmp-run').click(); await wait(260);
      const s = window.odImageCompareState();
      return { state: s ? { shaMatch: s.shaMatch, dHashSim: s.dHashSim, aHashSim: s.aHashSim, pixels: s.pixels } : null, status: $('od-imgcmp-status').textContent, metrics: $('od-imgcmp-metrics').textContent, canvasHidden: $('od-imgcmp-canvas').hidden, canvasW: $('od-imgcmp-canvas').width, dlDisabled: $('od-imgcmp-download').disabled, meta: $('od-imgcmp-meta').textContent };
    });
    assert.ok(cmpSame.state && cmpSame.state.shaMatch === true && cmpSame.state.dHashSim === 100 && cmpSame.state.aHashSim === 100 && cmpSame.state.pixels.changedPixels === 0 && cmpSame.state.pixels.changedPct === 0, 'identical images produce SHA match, 100% hash similarity and zero changed pixels: ' + JSON.stringify(cmpSame.state));
    assert.ok(/Identical file bytes/.test(cmpSame.status) && /SHA-256Match/.test(cmpSame.metrics.replace(/\s+/g, '')) && !cmpSame.canvasHidden && cmpSame.canvasW === 16 && !cmpSame.dlDisabled, 'identical comparison UI shows match metrics and diff canvas');
    assert.ok(/before\.png/.test(cmpSame.meta) && /after\.png/.test(cmpSame.meta) && /SHA-256/.test(cmpSame.meta), 'metadata table lists files and SHA-256');
    await page.setInputFiles('#od-imgcmp-b', { name: 'modified.png', mimeType: 'image/png', buffer: bufC });
    const cmpDiff = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      $('od-imgcmp-run').click(); await wait(260);
      const s = window.odImageCompareState();
      const data = $('od-imgcmp-canvas').getContext('2d').getImageData(0, 0, 16, 16).data;
      let red = 0; for (let i = 0; i < data.length; i += 4) if (data[i] > 200 && data[i + 1] < 100) red++;
      return { state: s ? { shaMatch: s.shaMatch, dHashSim: s.dHashSim, aHashSim: s.aHashSim, pixels: s.pixels } : null, status: $('od-imgcmp-status').textContent, metrics: $('od-imgcmp-metrics').textContent, redPixels: red, meta: $('od-imgcmp-meta').textContent };
    });
    assert.ok(cmpDiff.state && cmpDiff.state.shaMatch === false && cmpDiff.state.pixels.changedPixels > 0 && cmpDiff.state.pixels.changedPct > 10 && cmpDiff.state.dHashSim < 100 && cmpDiff.state.aHashSim < 100, 'modified image shows changed pixels and lower perceptual similarity: ' + JSON.stringify(cmpDiff.state));
    assert.ok(/% of pixels changed/.test(cmpDiff.status) && cmpDiff.redPixels > 50, 'diff canvas highlights changed pixels in red: ' + cmpDiff.redPixels + ' / ' + cmpDiff.status);
    assert.ok(/before\.png/.test(cmpDiff.meta) && /modified\.png/.test(cmpDiff.meta) && /is-diff|Yes/.test(cmpDiff.meta), 'metadata comparison marks changed rows');
    console.log('ok    v9720: image comparison computes SHA-256, dHash/aHash similarity, pixel diff percentages and renders a diff preview');

    /* ================= 3b. Batch image GPS ================= */
    const jpg1 = makeExifJpeg(55.6761, 12.5683, '2024:05:01 10:00:00', 'TestCam', 'ModelA');
    const jpg2 = makeExifJpeg(55.6810, 12.5750, '2024:05:01 11:30:00', 'TestCam', 'ModelB');
    const jpg3 = Buffer.from('plain-no-exif-image-data', 'latin1');
    await page.setInputFiles('#od-imggps-input', [
      { name: 'img1.jpg', mimeType: 'image/jpeg', buffer: jpg1 },
      { name: 'img2.jpg', mimeType: 'image/jpeg', buffer: jpg2 },
      { name: 'plain.jpg', mimeType: 'image/jpeg', buffer: jpg3 }
    ]);
    const gps = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      // minimal Leaflet stub to avoid tile network requests while verifying layer calls
      window.__fakeMap = null;
      window.L = {
        map: function (el) { const m = { layers: [], fitBounds: function (c) { m.bounds = c; }, setView: function (c, z) { m.view = [c, z]; }, removeLayer: function (l) { m.layers = m.layers.filter((x) => x !== l); }, invalidateSize: function () { m.invalidated = true; } }; el._fakeMap = m; window.__fakeMap = m; return m; },
        tileLayer: function () { return { addTo: function () { return this; } }; },
        polyline: function (coords, opts) { return { kind: 'polyline', coords: coords, opts: opts, addTo: function (m) { m.layers.push(this); return this; } }; },
        circleMarker: function (latlng, opts) { return { kind: 'marker', latlng: latlng, opts: opts, addTo: function (m) { m.layers.push(this); return this; }, bindPopup: function (h) { this.popup = h; return this; } }; },
        latLngBounds: function (c) { return c; }
      };
      const card = $('od-imggps-card'); if (card) card.open = true;
      $('od-imggps-run').click(); await wait(350);
      const st = window.odImageGpsState();
      const m = window.__fakeMap;
      return {
        state: st ? { count: st.count, gpsCount: st.gpsCount, distanceKm: st.distanceKm, files: st.files.map((f) => ({ name: f.name, lat: f.lat, lon: f.lon, timeLabel: f.timeLabel, camera: f.camera, hasGps: f.hasGps })) } : null,
        status: $('od-imggps-status').textContent, table: $('od-imggps-table').textContent,
        mapHidden: $('od-imggps-map').hidden, mapLayers: m ? m.layers.map((l) => ({ kind: l.kind, coordsLen: l.coords ? l.coords.length : 0, latlng: l.latlng || null, popup: l.popup || '' })) : [], bounds: m && m.bounds, sendDisabled: $('od-imggps-send').disabled
      };
    });
    assert.ok(gps.state && gps.state.count === 3 && gps.state.gpsCount === 2, 'three images scanned, two geotagged: ' + JSON.stringify(gps.state));
    assert.deepStrictEqual(gps.state.files.map((f) => f.name), ['img1.jpg', 'img2.jpg', 'plain.jpg'], 'files sorted by EXIF time with non-geotagged last');
    const g1 = gps.state.files[0], g2 = gps.state.files[1];
    assert.ok(Math.abs(g1.lat - 55.6761) < 0.0005 && Math.abs(g1.lon - 12.5683) < 0.0005 && g1.timeLabel === '2024-05-01 10:00:00' && g1.camera === 'TestCam ModelA', 'first GPS/EXIF parsed: ' + JSON.stringify(g1));
    assert.ok(Math.abs(g2.lat - 55.6810) < 0.0005 && Math.abs(g2.lon - 12.5750) < 0.0005 && g2.timeLabel === '2024-05-01 11:30:00' && g2.camera === 'TestCam ModelB', 'second GPS/EXIF parsed: ' + JSON.stringify(g2));
    assert.ok(gps.state.distanceKm > 0.5 && gps.state.distanceKm < 1.2, 'route distance computed: ' + gps.state.distanceKm);
    assert.ok(/2 of 3 images geotagged/.test(gps.status) && /route .* km/.test(gps.status) && /10:00:00 → .*11:30:00/.test(gps.status), 'GPS summary status: ' + gps.status);
    assert.ok(/img1\.jpg/.test(gps.table) && /testcam modela/i.test(gps.table) && /55\.67610, 12\.56830/.test(gps.table) && /plain\.jpg/.test(gps.table), 'GPS table lists files, coordinates and camera: ' + gps.table.slice(0, 240));
    assert.ok(!gps.mapHidden && gps.mapLayers.length === 3 && gps.mapLayers[0].kind === 'polyline' && gps.mapLayers[0].coordsLen === 2 && gps.mapLayers.filter((l) => l.kind === 'marker').length === 2, 'map shows route polyline and two markers: ' + JSON.stringify(gps.mapLayers));
    assert.ok(gps.mapLayers[1].popup.indexOf('1. img1.jpg') >= 0 && gps.mapLayers[1].popup.indexOf('2024-05-01 10:00:00') >= 0, 'marker popup shows order, file and timestamp: ' + gps.mapLayers[1].popup);
    assert.ok(Array.isArray(gps.bounds) && gps.bounds.length === 2 && !gps.sendDisabled, 'map fits bounds and Send route to case is enabled');
    const gpsSaved = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-case-tab]').click(); await wait(350);
      window.huginCaseSetActive('case_img'); await wait(150);
      document.querySelector('li[data-key="tab-bc-img"]').click(); await wait(200);
      const before = (JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).find((c) => c.id === 'case_img') || {};
      $('od-imggps-send').click(); await wait(320);
      const after = (JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).find((c) => c.id === 'case_img') || {};
      const evs = JSON.parse(localStorage.getItem('hugin_evidence_library_v1') || '{"items":[]}').items || [];
      return { before: (before.findings || []).length, after: (after.findings || []).length, finding: (after.findings || [])[0] || null, evidence: evs.find((x) => x.tool === 'Image GPS batch') || null, status: $('od-imggps-status').textContent };
    });
    assert.strictEqual(gpsSaved.after, gpsSaved.before + 1, 'Send route to case adds one finding to the active case');
    assert.ok(gpsSaved.finding && gpsSaved.finding.source === 'Image GPS batch' && /55\.676/.test(gpsSaved.finding.description || '') && /openstreetmap\.org/.test(gpsSaved.finding.description || ''), 'finding contains GPS route with map links: ' + JSON.stringify({ title: gpsSaved.finding && gpsSaved.finding.title, desc: (gpsSaved.finding && gpsSaved.finding.description || '').slice(0, 260) }));
    assert.ok(gpsSaved.evidence && gpsSaved.evidence.kind === 'case-capture' && /55\.681/.test(gpsSaved.evidence.text || '') && /img2\.jpg/.test(gpsSaved.evidence.text || ''), 'evidence library stores GPS route detail');
    assert.ok(/Saved GPS route \(2 points\)/.test(gpsSaved.status), 'GPS save status: ' + gpsSaved.status);
    console.log('ok    v9720: batch image EXIF GPS parses multiple images, draws timed route and sends it to case/evidence');

    assert.deepStrictEqual(errors, [], 'no page errors');
    console.log('ok    v9720: dork extras, network TLS/RPKI and image compare/GPS');
  } finally { await browser.close(); }
})().catch((e) => { console.error('fail  v9720: ' + (e && e.stack || e)); process.exit(1); });
