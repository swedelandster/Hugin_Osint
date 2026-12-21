/* v9.707: hub cards with accessible sub-tabs and the duplicate cleanup
   (RDAP, timestamp, monitoring, GLEIF ownership, screenshot OCR, domain checks). */
'use strict';
const path = require('path');
const assert = require('assert');
const FILE = path.join(__dirname, '..', 'Hugin.html');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9707: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
  try {
    await page.goto('file://' + FILE);
    await page.waitForTimeout(6200);

    /* 1. Hub counts, preserved card ids and ARIA wiring. */
    const hubs = await page.evaluate(() => {
      const count = (tab) => document.querySelectorAll('#' + tab + ' .od-hub').length;
      const out = {
        net: count('bc-net-tab'), img: count('bc-img-tab'), geo: count('geo-tab'), tools: count('tools-tab'),
        id: count('bc-id-tab'), cs: count('case-tab'), graph: count('er-map-tab'), dash: count('dashboard-tab'),
        gen: count('generator-tab'), api: document.querySelectorAll('#api-tab #od-bridge-card').length,
        mapOutside: !document.getElementById('geo-card-map').closest('.od-hub'),
        allOk: true, bad: []
      };
      const cards = ['od-rdap-card', 'od-dns-card', 'od-watch-card', 'od-vp-card', 'od-tsdec-card', 'od-lei-card', 'od-own-card',
        'od-shot-card', 'od-ocrsearch-card', 'od-pb-card', 'od-ev-card', 'od-case-extra-card', 'er-graph-card', 'od-dash-stats-card',
        'od-dash-tools', 'od-gs-card', 'od-case-card', 'dork-gen-card', 'od-hub-gen-adv'];
      cards.forEach((id) => { if (!document.getElementById(id)) out.bad.push(id); });
      document.querySelectorAll('.od-hub').forEach((hub) => {
        const nav = hub.querySelector(':scope > .od-hub-tabs');
        if (!nav || nav.getAttribute('role') !== 'tablist') { out.allOk = false; out.bad.push('tablist ' + hub.id); return; }
        const tabs = [...nav.querySelectorAll('.od-hub-tab')];
        const sel = tabs.filter((t) => t.getAttribute('aria-selected') === 'true');
        if (sel.length !== 1) { out.allOk = false; out.bad.push('selected ' + hub.id); }
        tabs.forEach((t) => {
          const p = document.getElementById(t.getAttribute('aria-controls'));
          if (!p || p.getAttribute('role') !== 'tabpanel' || !p.closest('#' + hub.closest('.tab-content').id)) { out.allOk = false; out.bad.push('panel ' + t.id); }
        });
        const panels = [...hub.querySelectorAll(':scope > .od-hub-panels > .od-hub-panel')];
        const visible = panels.filter((p) => !p.hidden);
        if (visible.length !== 1) { out.allOk = false; out.bad.push('visible ' + hub.id); }
      });
      return out;
    });
    assert.deepStrictEqual([hubs.net, hubs.img, hubs.geo, hubs.tools, hubs.id, hubs.cs, hubs.graph, hubs.dash, hubs.gen],
      [6, 4, 3, 4, 2, 3, 3, 4, 2], 'hub counts per tab: ' + JSON.stringify(hubs));
    assert.ok(hubs.mapOutside, 'shared geo map stays visible outside hubs');
    assert.strictEqual(hubs.api, 1, 'bridge card lives inside API tab card');
    assert.ok(hubs.allOk && hubs.bad.length === 0, 'hub ARIA wiring: ' + JSON.stringify(hubs.bad));
    console.log('ok    v9707: hub counts, preserved cards and ARIA tablist wiring');

    /* 2. Network: tab switch, keyboard, saved state, monitoring merge. */
    await page.evaluate(() => { document.querySelector('li[data-key="tab-bc-net"]').click(); });
    await page.waitForTimeout(450);
    const net = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const hub = document.getElementById('od-hub-net-dns');
      hub.open = true;
      const tabs = [...hub.querySelectorAll('.od-hub-tab')];
      tabs[1].click(); await wait(120);
      const p0 = document.getElementById('od-hub-net-dns-panel-0');
      const p1 = document.getElementById('od-hub-net-dns-panel-1');
      const dnsCard = document.getElementById('od-dns-card');
      const clicked = { p0Hidden: p0.hidden, p1Hidden: p1.hidden, dnsOpen: dnsCard.open, saved: localStorage.getItem('od_hub_tab_od-hub-net-dns') };
      tabs[1].focus();
      hub.querySelector('.od-hub-tabs').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await wait(80);
      const afterRight = [...hub.querySelectorAll('.od-hub-tab')].findIndex((t) => t.getAttribute('aria-selected') === 'true');
      hub.querySelector('.od-hub-tabs').dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
      await wait(80);
      const afterEnd = [...hub.querySelectorAll('.od-hub-tab')].findIndex((t) => t.getAttribute('aria-selected') === 'true');
      hub.querySelector('.od-hub-tabs').dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
      await wait(80);
      const afterHome = [...hub.querySelectorAll('.od-hub-tab')].findIndex((t) => t.getAttribute('aria-selected') === 'true');
      hub.querySelector('.od-hub-tabs').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      await wait(80);
      const afterWrap = [...hub.querySelectorAll('.od-hub-tab')].findIndex((t) => t.getAttribute('aria-selected') === 'true');
      tabs[1].click(); await wait(80);
      const th = document.getElementById('od-hub-net-threat');
      th.open = true;
      const thTabs = [...th.querySelectorAll('.od-hub-tab')];
      thTabs[thTabs.length - 1].click(); await wait(120);
      const vp = document.getElementById('od-vp-card'), watch = document.getElementById('od-watch-card');
      const samePanel = vp.closest('.od-hub-panel') === watch.closest('.od-hub-panel');
      const panelVisible = !vp.closest('.od-hub-panel').hidden;
      const vpH = Math.round(vp.getBoundingClientRect().height), watchH = Math.round(watch.getBoundingClientRect().height);
      const thTabsTxt = thTabs.map((t) => t.textContent.trim());
      return { clicked, afterRight, afterEnd, afterHome, afterWrap, samePanel, panelVisible, vpH, watchH, thTabsTxt };
    });
    assert.strictEqual(net.clicked.p0Hidden, true, 'RDAP panel hidden after DNS tab click');
    assert.strictEqual(net.clicked.p1Hidden, false, 'DNS panel shown');
    assert.strictEqual(net.clicked.dnsOpen, true, 'DNS card body opens inside the active panel');
    assert.strictEqual(net.clicked.saved, '1', 'active hub sub-tab saved');
    assert.deepStrictEqual([net.afterRight, net.afterEnd, net.afterHome, net.afterWrap], [2, 5, 0, 5], 'hub keyboard navigation: ' + JSON.stringify(net));
    assert.ok(net.samePanel && net.panelVisible && net.vpH > 80 && net.watchH > 80, 'Visualping + Watchlist share a visible monitoring panel: ' + JSON.stringify(net));
    assert.ok(net.thTabsTxt.some((t) => /Monitoring/i.test(t)), 'monitoring panel label present');
    console.log('ok    v9707: network sub-tabs, keyboard navigation, saved state and monitoring merge');

    /* 3. RDAP dedup: DNS card has no duplicate button; dashboard routing fills RDAP. */
    const rdap = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const dnsBtn = !!document.querySelector('#od-dns-card button[onclick="lookupRDAP()"]');
      const rdapCount = document.querySelectorAll('#od-rdap-card').length;
      const hub = document.getElementById('od-hub-net-dns');
      hub.querySelectorAll('.od-hub-tab')[1].click();
      const netInput = document.getElementById('od-net-input');
      netInput.value = 'example.com';
      window.odFetch = async () => ({ ok: true, status: 200, json: async () => ({ ldhName: 'EXAMPLE.COM', status: ['active'] }) });
      const ri = document.getElementById('od-rdap-input'); ri.value = '';
      try { window.odNetRDAP(); } catch (e) { return { error: String(e) }; }
      await wait(350);
      return {
        dnsBtn, rdapCount, ri: ri.value,
        panel0Visible: !document.getElementById('od-hub-net-dns-panel-0').hidden,
        out: (document.getElementById('od-rdap-out').textContent || '').slice(0, 200)
      };
    });
    assert.ok(!rdap.dnsBtn, 'DNS card no longer duplicates the RDAP button');
    assert.strictEqual(rdap.rdapCount, 1, 'one dedicated RDAP card');
    assert.strictEqual(rdap.ri, 'example.com', 'dashboard RDAP button routes into RDAP card');
    assert.ok(rdap.panel0Visible && /EXAMPLE\.COM/.test(rdap.out), 'RDAP tab opens and renders result: ' + JSON.stringify(rdap));
    console.log('ok    v9707: single RDAP/WHOIS tool and dashboard routing');
    await page.evaluate(() => { document.getElementById('od-hub-net-dns').querySelectorAll('.od-hub-tab')[1].click(); });

    /* 4. Timestamp merge + Unix column. */
    const ts = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const hub = document.getElementById('od-hub-net-active'); hub.open = true;
      const tabs = [...hub.querySelectorAll('.od-hub-tab')];
      const idx = tabs.findIndex((t) => /Timestamp/i.test(t.textContent));
      tabs[idx].click(); await wait(100);
      const input = document.getElementById('od-tsdec-input');
      input.value = '1765707600'; window.odTsDecRun(); await wait(80);
      const html1 = document.getElementById('od-tsdec-out').textContent;
      input.value = '2026-11-14 09:00:00'; window.odTsDecRun(); await wait(80);
      const html2 = document.getElementById('od-tsdec-out').textContent;
      const expected = String(Math.floor(new Date('2026-11-14 09:00:00').getTime() / 1000));
      return {
        tsCardGone: !document.getElementById('od-ts-card'),
        head: document.querySelector('#od-tsdec-out thead') ? document.querySelector('#od-tsdec-out thead').textContent : '',
        hasEpoch: html1.indexOf('1765707600') >= 0,
        dateToUnix: html2.indexOf(expected) >= 0,
        expected
      };
    });
    assert.ok(ts.tsCardGone, 'separate Unix Timestamp card merged away');
    assert.ok(/Unix \(s\)/.test(ts.head) && ts.hasEpoch && ts.dateToUnix, 'timestamp decoder covers Unix and date->Unix: ' + JSON.stringify(ts));
    console.log('ok    v9707: Unix timestamp converter folded into OSINT Timestamp Decoder');

    /* 5. GLEIF ownership nested in LEI; screenshot OCR search nested in archive; domain check dedup. */
    const merged = await page.evaluate(() => {
      const lei = document.getElementById('od-lei-card'), own = document.getElementById('od-own-card');
      const li = document.getElementById('od-lei-input'), oi = document.getElementById('od-own-input');
      li.value = 'Acme Holding'; li.dispatchEvent(new Event('input', { bubbles: true }));
      const shot = document.getElementById('od-shot-card'), ocr = document.getElementById('od-ocrsearch-card');
      const sel = document.getElementById('od-bc-sel-net');
      const opts = sel ? [...sel.options].map((o) => o.value) : [];
      return {
        ownInLei: !!lei && !!own && lei.contains(own), ownNotCard: own && !own.classList.contains('card'), ownOpen: own && own.open,
        mirror: oi && oi.value === 'Acme Holding',
        ocrInShot: !!shot && !!ocr && shot.contains(ocr), ocrNotCard: ocr && !ocr.classList.contains('card'), ocrOpen: ocr && ocr.open,
        bcOpts: opts, hasIdn: opts.indexOf('idn') >= 0, hasWhatcms: opts.indexOf('whatcms') >= 0
      };
    });
    assert.ok(merged.ownInLei && merged.ownNotCard && merged.ownOpen && merged.mirror, 'GLEIF ownership merged into LEI card with synced input: ' + JSON.stringify(merged));
    assert.ok(merged.ocrInShot && merged.ocrNotCard && merged.ocrOpen, 'OCR search merged into screenshot archive card');
    assert.ok(merged.hasIdn && merged.hasWhatcms && merged.bcOpts.indexOf('icann') < 0, 'domain check list drops duplicate ICANN WHOIS but keeps unique links: ' + JSON.stringify(merged.bcOpts));
    console.log('ok    v9707: GLEIF, screenshot/OCR and domain-check duplicate cleanup');

    /* 6. Tools hubs + group filter, Tools no longer has the timestamp card. */
    await page.evaluate(() => { document.querySelector('li[data-key="tab-tools"]').click(); });
    await page.waitForTimeout(450);
    const tools = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const hubs = [...document.querySelectorAll('#od-tools-hubs > .od-hub')];
      const visible = () => hubs.filter((h) => getComputedStyle(h).display !== 'none' && !h.hasAttribute('data-od-hidden')).map((h) => h.id);
      const textBefore = visible();
      document.querySelector('#od-tool-nav [data-od-tool-group="intel"]').click(); await wait(120);
      const intel = visible();
      document.querySelector('#od-tool-nav [data-od-tool-group="plugins"]').click(); await wait(120);
      const plugins = visible();
      document.querySelector('#od-tool-nav [data-od-tool-group="text"]').click(); await wait(120);
      const textAfter = visible();
      return { count: hubs.length, textBefore, intel, plugins, textAfter, tsCard: !!document.getElementById('od-ts-card') };
    });
    assert.strictEqual(tools.count, 4, 'four Tools hubs');
    assert.deepStrictEqual(tools.textBefore.slice().sort(), ['od-hub-tools-hash', 'od-hub-tools-text'], 'Text group shows its two hubs');
    assert.deepStrictEqual(tools.intel, ['od-hub-tools-intel'], 'OSINT lookups group filters to its hub');
    assert.deepStrictEqual(tools.plugins, ['od-hub-tools-plugins'], 'Plugins group filters to its hub');
    assert.deepStrictEqual(tools.textAfter.slice().sort(), ['od-hub-tools-hash', 'od-hub-tools-text'], 'Text group restores');
    assert.ok(!tools.tsCard, 'Unix Timestamp card gone from Tools');
    console.log('ok    v9707: Tools hubs and group filter');

    /* 7. Dashboard hubs (existing fold reused), Graph hubs / empty-state reveal, Generator hubs adv gating, API bridge tab. */
    await page.evaluate(() => { document.querySelector('li[data-key="tab-dash"]').click(); });
    await page.waitForTimeout(800);
    const dash = await page.evaluate(() => {
      const tools = document.getElementById('od-dash-tools');
      const stats = document.getElementById('od-hub-dash-stats');
      const history = document.getElementById('od-hub-dash-history');
      const gs = document.getElementById('od-gs-card');
      const setup = document.getElementById('od-case-card');
      const ov = document.getElementById('od-ov-card');
      const cf = document.getElementById('od-cf-card');
      return {
        count: document.querySelectorAll('#dashboard-tab .od-hub').length,
        statsOpen: stats.open, statsTitle: (stats.querySelector(':scope > summary h3') || {}).textContent,
        historyOpen: history.open, historyTabs: [...history.querySelectorAll('.od-hub-tab')].map((t) => t.textContent.trim()),
        toolsOpen: tools.open, toolsTabs: [...tools.querySelectorAll('.od-hub-tab')].map((t) => t.textContent.trim()),
        toolsContains: tools.contains(setup) && !tools.contains(gs),
        gsInHub: !!gs.closest('.od-hub'), overviewTop: !!ov && !ov.closest('.od-hub'), feedInHub: !!cf.closest('.od-hub'),
        kpisH: Math.round(document.getElementById('dash-kpis').getBoundingClientRect().height),
        children: [...document.getElementById('dashboard-tab').children].slice(0, 5).map((e) => e.id || e.className)
      };
    });
    assert.strictEqual(dash.count, 4, 'four Dashboard hubs');
    assert.ok(dash.statsOpen === false && dash.statsTitle === 'Tool usage (local)', 'tool usage hub is closed and renamed: ' + JSON.stringify(dash));
    assert.ok(dash.historyOpen === false && JSON.stringify(dash.historyTabs) === JSON.stringify(['Recent searches', 'Activity timeline', 'Import & comparison']), 'history hub is closed with recent, activity and comparison');
    assert.ok(dash.toolsOpen === false && dash.toolsContains && JSON.stringify(dash.toolsTabs) === JSON.stringify(['Legacy setup']), 'legacy setup is a closed one-tool hub');
    assert.ok(dash.gsInHub && dash.overviewTop && dash.feedInHub && dash.kpisH > 10, 'overview stays top-level, feed and search live in the extras hub; KPIs still render');
    assert.deepStrictEqual(dash.children, ['cy-banner', 'od-dash-switch', 'od-ov-card', 'od-hub-dash-stats', 'od-hub-dash-history'], 'dashboard top-level order');

    await page.evaluate(() => { document.querySelector('li[data-er-i18n="tab"]').click(); });
    await page.waitForTimeout(800);
    const graph = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const explore = document.getElementById('od-hub-graph-explore');
      const extract = document.getElementById('od-graph-extract-card');
      const graphH = Math.round(document.getElementById('er-graph').getBoundingClientRect().height);
      const firstPanel = !document.getElementById('od-hub-graph-explore-panel-0').hidden;
      const extractOpenBefore = extract.open;
      const empty = document.querySelector('#er-graph .od-empty-actions');
      const btns = empty ? [...empty.querySelectorAll('button')] : [];
      if (btns.length > 1) { btns[1].click(); await wait(150); }
      const extractOpenAfter = extract.open;
      const extractPanelVisible = !extract.closest('.od-hub-panel').hidden;
      const buildHub = document.getElementById('od-hub-graph-build');
      const addBtn = document.getElementById('er-add-card');
      const selectedAdd = () => !addBtn.closest('.od-hub-panel').hidden && buildHub.open;
      const buildCount = document.querySelectorAll('#er-map-tab .od-hub').length;
      return { exploreOpen: explore.open, graphH, firstPanel, extractOpenBefore, extractOpenAfter, extractPanelVisible, selectedAdd: selectedAdd(), buildCount, pivotTab: !![...document.querySelectorAll('#od-hub-graph-tools .od-hub-tab')].find((t) => /Graph pivot/.test(t.textContent)) };
    });
    assert.ok(graph.exploreOpen && graph.graphH > 200 && graph.firstPanel, 'graph canvas is default visible panel: ' + JSON.stringify(graph));
    assert.ok(graph.extractOpenBefore === false && graph.extractOpenAfter && graph.extractPanelVisible, 'auto-extract action reveals its hub panel');
    assert.strictEqual(graph.buildCount, 3, 'three Graph hubs');
    assert.ok(graph.pivotTab, 'graph tools hub includes Graph pivot panel');
    console.log('ok    v9707: dashboard and graph hubs, lazy member open and empty-state reveal');

    const gen = await page.evaluate(() => {
      const adv = document.getElementById('od-hub-gen-adv');
      return { count: document.querySelectorAll('#generator-tab .od-hub').length, ui: adv.getAttribute('data-ui'),
        tabs: [...adv.querySelectorAll('.od-hub-tab')].map((t) => t.textContent.trim()) };
    });
    assert.strictEqual(gen.count, 2, 'two Generator hubs beside the main dork field');
    assert.strictEqual(gen.ui, 'adv', 'operators/history/anonymity hub follows advanced UI gating');
    assert.deepStrictEqual(gen.tabs, ['Advanced operators', 'Session history', 'Anonymity & network'], 'generator hub tabs');

    await page.evaluate(() => { document.querySelector('li[data-key="tab-api"]').click(); });
    await page.waitForTimeout(400);
    const api = await page.evaluate(() => {
      const sub = [...document.querySelectorAll('#api-tab .od-subtab')].map((b) => b.getAttribute('data-od-api-tab'));
      const b = document.querySelector('.od-subtab[data-od-api-tab="bridge"]');
      if (b) b.click();
      const bridge = document.getElementById('od-bridge-card');
      return { sub, inPanel: bridge.parentElement.getAttribute('data-od-api-panel'), bridgeVisible: Math.round(bridge.getBoundingClientRect().height) > 50, panelShown: !bridge.parentElement.hidden };
    });
    assert.deepStrictEqual(api.sub, ['proxy', 'custom', 'keys', 'bridge', 'backup'], 'API subtabs include bridge in order');
    assert.ok(api.inPanel === 'bridge' && api.panelShown && api.bridgeVisible, 'desktop bridge card is a visible API subtab panel: ' + JSON.stringify(api));
    console.log('ok    v9707: generator advanced hub and API Desktop bridge subtab');

    /* 8. Saved sub-tab restores after reload (network DNS was left on DNS records). */
    await page.reload();
    await page.waitForTimeout(5200);
    await page.evaluate(() => { document.querySelector('li[data-key="tab-bc-net"]').click(); });
    await page.waitForTimeout(500);
    const restored = await page.evaluate(() => {
      const hub = document.getElementById('od-hub-net-dns');
      const sel = [...hub.querySelectorAll('.od-hub-tab')].findIndex((t) => t.getAttribute('aria-selected') === 'true');
      return { sel, p1Hidden: document.getElementById('od-hub-net-dns-panel-1').hidden, dnsOpen: document.getElementById('od-dns-card').open };
    });
    assert.ok(restored.sel === 1 && restored.p1Hidden === false && restored.dnsOpen, 'last chosen sub-tab restored after reload: ' + JSON.stringify(restored));
    console.log('ok    v9707: remembered hub sub-tab restored after reload');
    assert.deepStrictEqual(errors, [], 'no page errors');
    console.log('ok    v9707: hub cards, accessible sub-tabs and duplicate cleanup');
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error('fail  v9707: ' + (e && e.stack || e)); process.exit(1); });
