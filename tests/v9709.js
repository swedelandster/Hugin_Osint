/* v9.709: hub count badges, tool deep-links + command palette routing,
   dead-code cleanup after merges, and Chart.js resize inside hub panels. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const FILE = path.join(__dirname, '..', 'Hugin.html');
const URL = 'file://' + FILE;

(async () => {
  /* 1. Dead code from the merges is gone from the built single file. */
  const html = fs.readFileSync(FILE, 'utf8');
  const dead = ['function lookupRDAP', 'function tsDecode', 'function tsEncode', 'function tsNow', 'function tsOut',
    'function odToolsMasonry', 'function odToolsReflow', 'OD_TOOLS_CARDS', '#od-tools-grid{display:flex', '#od-tools-grid>.od-tools-col'];
  const remaining = dead.filter((s) => html.indexOf(s) >= 0);
  assert.deepStrictEqual(remaining, [], 'retired code still present: ' + remaining.join(', '));
  console.log('ok    v9709: dead RDAP/timestamp/Tools-masonry code and CSS removed');

  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9709: skipped runtime checks (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
    await page.goto(URL);
    await page.waitForTimeout(6200);

    /* 2. Tool-count badges on every hub match its member cards. */
    const badges = await page.evaluate(() => {
      const hubs = [...document.querySelectorAll('.od-hub')];
      const rows = hubs.map((h) => {
        const badge = h.querySelector(':scope > summary > .od-hub-count');
        const actual = h.querySelectorAll(':scope > .od-hub-panels > .od-hub-panel > .od-hub-slot > *').length;
        return { id: h.id, shown: badge ? badge.textContent.trim() : null, actual,
          aria: badge ? badge.getAttribute('aria-label') : null };
      });
      return {
        total: hubs.length,
        rows,
        missing: rows.filter((r) => !r.shown).map((r) => r.id),
        wrong: rows.filter((r) => r.shown !== String(r.actual)).map((r) => r.id),
        ariaBad: rows.filter((r) => !r.aria || !/\b\d+ tools?\b/.test(r.aria)).map((r) => r.id)
      };
    });
    assert.strictEqual(badges.total, 30, '30 hubs have badges');
    assert.deepStrictEqual(badges.missing, [], 'every hub has a count badge');
    assert.deepStrictEqual(badges.wrong, [], 'hub badge equals member card count');
    assert.deepStrictEqual(badges.ariaBad, [], 'hub badge has an accessible tool count label');
    const badgeMap = Object.fromEntries(badges.rows.map((r) => [r.id, r.shown]));
    assert.strictEqual(badgeMap['od-hub-net-dns'], '6', 'Domains & DNS hub shows 6 tools');
    assert.strictEqual(badgeMap['od-hub-gen-target'], '2', 'Generator target hub shows 2 tools');
    assert.strictEqual(badgeMap['od-hub-img-archive'], '2', 'Screenshot archive hub shows 2 tools');
    assert.strictEqual(badgeMap['od-dash-tools'], '1', 'legacy dashboard setup hub shows 1 tool');
    console.log('ok    v9709: every hub shows the correct tool-count badge');

    /* 3. #tool=<id> deep-links switch tab, open hub and select the matching panel. */
    await page.goto(URL + '#tool=od-dns-card');
    await page.waitForTimeout(6000);
    const dns = await page.evaluate(() => {
      const hub = document.getElementById('od-hub-net-dns');
      return {
        netActive: document.getElementById('bc-net-tab').classList.contains('active'),
        hubOpen: hub.open,
        selected: [...hub.querySelectorAll('.od-hub-tab')].findIndex((t) => t.getAttribute('aria-selected') === 'true'),
        panelVisible: !document.getElementById('od-hub-net-dns-panel-1').hidden,
        card: document.getElementById('od-dns-card').offsetHeight > 30
      };
    });
    assert.ok(dns.netActive && dns.hubOpen && dns.selected === 1 && dns.panelVisible && dns.card, 'DNS deep-link reveals DNS records tab: ' + JSON.stringify(dns));

    await page.evaluate(() => { location.hash = '#tool=od-bridge-card'; });
    await page.waitForTimeout(900);
    const api = await page.evaluate(() => {
      const card = document.getElementById('od-bridge-card');
      const panel = card.closest('.od-api-panel');
      return {
        apiActive: document.getElementById('api-tab').classList.contains('active'),
        panel: panel ? panel.getAttribute('data-od-api-panel') : null,
        panelVisible: !!panel && !panel.hidden,
        cardVisible: card.getBoundingClientRect().height > 30
      };
    });
    assert.ok(api.apiActive && api.panel === 'bridge' && api.panelVisible && api.cardVisible, 'API bridge deep-link opens the bridge sub-tab: ' + JSON.stringify(api));

    await page.evaluate(() => { location.hash = '#tool=od-ocrsearch-card'; });
    await page.waitForTimeout(900);
    const ocr = await page.evaluate(() => {
      const card = document.getElementById('od-ocrsearch-card');
      const panel = card.closest('.od-hub-panel');
      const hub = card.closest('.od-hub');
      return {
        imgActive: document.getElementById('bc-img-tab').classList.contains('active'),
        hubOpen: !!hub && hub.open,
        hubId: hub && hub.id,
        panelVisible: !!panel && !panel.hidden,
        visible: card.getBoundingClientRect().height > 30
      };
    });
    assert.ok(ocr.imgActive && ocr.hubId === 'od-hub-img-archive' && ocr.hubOpen && ocr.panelVisible && ocr.visible, 'nested OCR search deep-link works: ' + JSON.stringify(ocr));
    console.log('ok    v9709: #tool deep-links open hub cards, nested tools and API sub-tabs');

    /* 4. Command palette finds hub tools, switches tab and selects the sub-tab. */
    await page.goto(URL);
    await page.waitForTimeout(6000);
    const palette = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-key="tab-bc-net"]').click(); await wait(450);
      const hub = document.getElementById('od-hub-net-dns');
      hub.open = true;
      hub.querySelectorAll('.od-hub-tab')[1].click(); await wait(120);
      document.querySelector('li[data-key="tab-gen"]').click(); await wait(300);
      window.odPalOpen();
      const input = document.getElementById('od-palette-input');
      input.value = 'RDAP / WHOIS';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await wait(120);
      const items = [...document.querySelectorAll('#od-palette-list li')].map((li) => li.textContent);
      const first = document.querySelector('#od-palette-list li');
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await wait(500);
      return {
        items,
        first: first ? first.textContent : '',
        paletteHidden: document.getElementById('od-palette').hidden,
        netActive: document.getElementById('bc-net-tab').classList.contains('active'),
        hubOpen: hub.open,
        selected: [...hub.querySelectorAll('.od-hub-tab')].findIndex((t) => t.getAttribute('aria-selected') === 'true'),
        panelVisible: !document.getElementById('od-hub-net-dns-panel-0').hidden,
        focused: document.activeElement === hub.querySelectorAll('.od-hub-tab')[0]
      };
    });
    assert.ok(palette.items.some((t) => /RDAP \/ WHOIS/.test(t) && /Domains & DNS/.test(t)), 'palette lists hub tool with hub name: ' + JSON.stringify(palette.items.slice(0, 4)));
    assert.ok(palette.paletteHidden && palette.netActive && palette.hubOpen && palette.selected === 0 && palette.panelVisible && palette.focused, 'palette Enter opens the hub tool and sub-tab: ' + JSON.stringify(palette));
    console.log('ok    v9709: command palette routes searches to hub tools and sub-tabs');

    /* 5. Chart.js resizes when the seeded engine-usage panel is revealed. */
    const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx2.addInitScript(() => {
      try {
        localStorage.setItem('hugin-dash-v1', JSON.stringify({
          history: [{ label: 'osint test', count: 4, ts: Date.now(), type: 'dork' }],
          engines: { google: 4, bing: 2 },
          queries: { 'osint test': 1 },
          type: 'bar'
        }));
      } catch (e) { }
    });
    const p2 = await ctx2.newPage();
    const errors2 = [];
    p2.on('pageerror', (e) => errors2.push(String(e && e.message || e)));
    await p2.goto(URL);
    await p2.waitForTimeout(6200);
    const charts = await p2.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-key="tab-dash"]').click(); await wait(850);
      const hub = document.getElementById('od-hub-dash-stats');
      hub.open = true;
      const engineTab = hub.querySelector('.od-hub-tab[aria-controls="od-hub-dash-stats-panel-1"]');
      const statsTab = hub.querySelector('.od-hub-tab[aria-controls="od-hub-dash-stats-panel-0"]');
      const cv = document.getElementById('dash-engine-chart');
      const measure = () => {
        const r = cv.getBoundingClientRect();
        const ch = window.Chart && Chart.getChart ? Chart.getChart(cv) : null;
        return { w: Math.round(r.width), h: Math.round(r.height), disp: getComputedStyle(cv).display, cw: ch ? ch.width : 0, chh: ch ? ch.height : 0, has: !!ch };
      };
      const before = measure();
      engineTab.click(); await wait(550);
      const shown = measure();
      statsTab.click(); await wait(350);
      const hidden = measure();
      engineTab.click(); await wait(550);
      const reshown = measure();
      document.querySelector('li[data-key="tab-bc-net"]').click(); await wait(350);
      document.querySelector('li[data-key="tab-dash"]').click(); await wait(550);
      const afterReturn = measure();
      return { before, shown, hidden, reshown, afterReturn };
    });
    assert.ok(charts.shown.w >= 300 && charts.shown.h >= 150 && charts.shown.has && charts.shown.cw >= 300 && charts.shown.chh >= 150, 'engine usage chart gets real dimensions when its panel opens: ' + JSON.stringify(charts.shown));
    assert.ok(charts.reshown.w >= 300 && charts.reshown.cw >= 300, 'chart restores size after hide/show cycle: ' + JSON.stringify(charts.reshown));
    assert.ok(charts.afterReturn.w >= 300 && charts.afterReturn.cw >= 300, 'chart keeps size after leaving and returning to Dashboard: ' + JSON.stringify(charts.afterReturn));
    assert.deepStrictEqual(errors2, [], 'no page errors in chart context');
    await ctx2.close();
    console.log('ok    v9709: Chart.js resizes correctly in hidden hub sub-tabs');

    assert.deepStrictEqual(errors, [], 'no page errors');
    console.log('ok    v9709: hub badges, deep-links, palette, cleanup and chart resize');
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error('fail  v9709: ' + (e && e.stack || e)); process.exit(1); });
