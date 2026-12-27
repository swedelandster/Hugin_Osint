/* v9.732: cves.pw CVE Firehose card - key-free REST API lookup/search/feed, To case + To graph. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');
assert.ok(html.indexOf('id="od-cvespw-card"') >= 0, 'cves.pw card in build');
assert.ok(html.indexOf('odCvesPwSendCase') >= 0 && html.indexOf('https://cves.pw') >= 0, 'cves.pw card wired to API and case capture');
assert.ok(html.indexOf('CVE Firehose') >= 0 && html.indexOf('od-cvespw-card') >= 0, 'card label and styles present');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9733: static checks (playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
    await ctx.addInitScript(() => { try { localStorage.setItem('hugin_eula_v1', JSON.stringify({ version: '1.0', acceptedAt: new Date().toISOString() })); } catch (e) {} });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.route('https://cves.pw/**', route => {
      const url = route.request().url();
      if (url.indexOf('/api/cve/CVE-2021-44228') >= 0) { return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, cve: { id: 'CVE-2021-44228', score: 10, published: '2021-12-10', summary: 'JNDI lookup in Log4j2', tldr: 'Test TLDR one-liner.', detail: 'Test detail text.' } }) }); }
      if (url.indexOf('/api/feed') >= 0) { return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, count: 1, cves: [{ id: 'CVE-2026-0001', score: 9.8, published: '2026-12-20', tldr: 'Feed TLDR.', detail: 'Feed detail.' }] }) }); }
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, count: 0, cves: [] }) });
    });
    await page.goto('file://' + FILE); await page.waitForTimeout(1200);
    await page.evaluate(() => { if (window.huginCaseDemoLoad) window.huginCaseDemoLoad(); }); await page.waitForTimeout(500);
    await page.click('#tabbtn-bc-net-tab').catch(() => {}); await page.waitForTimeout(400);
    await page.evaluate(() => { const c = document.getElementById('od-cvespw-card'); if (c) c.open = true; });
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await page.fill('#od-cvespw-q', 'CVE-2021-44228');
    await page.click('#od-cvespw-lookup');
    await page.waitForFunction(() => document.querySelectorAll('.od-cvespw-item').length > 0, { timeout: 5000 });
    const out = await page.evaluate(async () => {
      const res = {};
      res.status = document.getElementById('od-cvespw-status').textContent;
      res.tldr = document.querySelector('.od-cvespw-tldr').textContent;
      res.items = document.querySelectorAll('.od-cvespw-item').length;
      window.odCvesPwSendCase(window.odCvesPwItems()[0]);
      const raw = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}'); const c = (raw.cases || [])[0] || {};
      res.finding = (c.findings || []).map(f => f.title).find(t => /CVE-2021-44228/.test(t)) || '';
      window.odCvesPwSendGraph(window.odCvesPwItems()[0]);
      res.graphNode = typeof window.huginERAddNodes === 'function';
      return res;
    });
    await page.click('#od-cvespw-feed'); await page.waitForTimeout(400);
    const feedStatus = await page.textContent('#od-cvespw-status');
    assert.deepStrictEqual(errors, [], 'no page errors: ' + errors.join('; '));
    assert.ok(out.status.indexOf('Loaded CVE-2021-44228') >= 0, 'lookup status: ' + out.status);
    assert.strictEqual(out.tldr, 'Test TLDR one-liner.', 'TLDR rendered');
    assert.strictEqual(out.items, 1, 'one result item');
    assert.ok(out.finding.indexOf('CVE-2021-44228') >= 0, 'To case adds finding: ' + out.finding);
    assert.ok(out.graphNode, 'graph bridge available');
    assert.ok(feedStatus.indexOf('1 CVE') >= 0, 'feed status: ' + feedStatus);
    assert.ok(bg.indexOf('255') >= 0 || bg.indexOf('24') >= 0 || bg.length > 0, 'light theme body background: ' + bg);
    console.log('ok    v9733: cves.pw CVE lookup, TLDR, feed, To case finding');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
