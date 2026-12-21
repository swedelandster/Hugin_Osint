/* v9.703: browser bridge UI card, graph highlight/export and agent case tools. */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const FILE = path.join(__dirname, '..', 'Hugin.html');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9703: skipped (playwright not installed)'); return; }
  const { BrowserBridge } = require('../desktop/browser-bridge');

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'hugin-9703-'));
  const bridge = new BrowserBridge({ port: 0, headless: true, profileDir: profile });
  const info = await bridge.start();
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e && e.message || e)));
  try {
    await page.addInitScript(({ port, token }) => { try { localStorage.setItem('hugin_bridge_url', 'http://127.0.0.1:' + port); localStorage.setItem('hugin_bridge_token', token); } catch (e) {} }, { port: info.port, token: info.token });
    await page.goto('file://' + FILE);
    await page.waitForTimeout(6500);

    /* 1) Browser bridge UI card: status, allowlist save, allowlist file. */
    await page.evaluate(() => { try { odSwitchTab('api-tab'); } catch (e) {} });
    await page.waitForTimeout(600);
    await page.evaluate(() => { const c = document.getElementById('od-bridge-card'); if (c) c.open = true; const b = document.querySelector('.od-subtab[data-od-api-tab="bridge"]'); if (b) b.click(); });
    await page.waitForTimeout(250);
    await page.click('button[onclick="odBridgeStatus(true)"]');
    await page.waitForTimeout(900);
    const status1 = await page.evaluate(() => document.getElementById('od-bridge-status').textContent);
    assert.ok(/Bridge running on 127\.0\.0\.1:/.test(status1), 'status shows running bridge: ' + status1);
    await page.fill('#od-bridge-allow', 'example.com, test.org');
    await page.click('button[onclick="odBridgeSaveAllowlist()"]');
    await page.waitForTimeout(800);
    const saved = JSON.parse(fs.readFileSync(path.join(profile, 'allowlist.json'), 'utf8'));
    assert.deepStrictEqual(saved, ['example.com', 'test.org']);
    const st = await (await fetch('http://127.0.0.1:' + info.port + '/status', { headers: { 'X-Hugin-Token': info.token } })).json();
    assert.deepStrictEqual(st.allowlist, ['example.com', 'test.org']);
    console.log('ok    browser bridge UI: status and allowlist editor');

    /* 2) Agent case tools: query_cases with references and add_case_tag. */
    await page.evaluate(() => { try { huginCaseCapture('Google', 'test target', 'detail about malware beacon', '', true); } catch (e) {} });
    await page.waitForTimeout(300);
    const q = await page.evaluate(() => window.huginAgentQueryCases('malware', 5));
    assert.strictEqual(q.total, 1);
    assert.ok(q.cases[0].matches.some((m) => m.indexOf('finding:') === 0), 'query_cases returns matched finding reference');
    const tag = await page.evaluate(() => window.huginAgentAddCaseTag('review'));
    assert.strictEqual(tag.ok, true);
    assert.ok(tag.tags.indexOf('review') >= 0);
    console.log('ok    agent tools: query_cases and add_case_tag');

    /* 3) Graph highlight (SVG), clusters clickable, export functions and clear. */
    await page.evaluate(() => {
      const d = { version: 1, nodes: [{ id: 'a', name: 'alpha.com', type: 'domain' }, { id: 'b', name: '1.2.3.4', type: 'ip' }, { id: 'c', name: 'x@y.com', type: 'email' }], edges: [{ id: 'e1', from: 'a', to: 'b', label: 'resolves' }, { id: 'e2', from: 'b', to: 'c', label: 'owner' }] };
      localStorage.setItem('hugin_entity_graph_v1', JSON.stringify(d));
      try { odSwitchTab('graph-tab'); } catch (e) {}
      setTimeout(() => { try { window.huginERReload(); } catch (e) {} }, 100);
    });
    await page.waitForTimeout(1500);
    const g = await page.evaluate(() => {
      const from = document.getElementById('er-from'), to = document.getElementById('er-to');
      from.value = 'a'; to.value = 'c';
      const p = window.huginERShortestPath();
      const hiNodes = document.querySelectorAll('.er-node.er-hi').length;
      const hiEdges = document.querySelectorAll('.er-edge-line.er-edge-hi').length;
      const comps = window.huginERClusters();
      const links = document.querySelectorAll('.er-cluster-link').length;
      document.querySelector('.er-cluster-link').click();
      const hiCluster = document.querySelectorAll('.er-node.er-hi').length;
      const exportsOk = [window.huginERExportPng, window.huginERExportSvg, window.huginERClearHighlight].every((f) => typeof f === 'function');
      window.huginERClearHighlight();
      return { path: p && p.length, hiNodes, hiEdges, comps: comps && comps.length, links, hiCluster, exportsOk, hiAfterClear: document.querySelectorAll('.er-node.er-hi').length };
    });
    assert.strictEqual(g.path, 3);
    assert.strictEqual(g.hiNodes, 3);
    assert.strictEqual(g.hiEdges, 2);
    assert.ok(g.comps >= 1 && g.links >= 1);
    assert.strictEqual(g.hiCluster, 3);
    assert.strictEqual(g.exportsOk, true);
    assert.strictEqual(g.hiAfterClear, 0);
    console.log('ok    graph: path/cluster highlight, clear and PNG/SVG export controls');
    assert.deepStrictEqual(pageErrors, []);
  } finally {
    await browser.close();
    await bridge.stop();
  }
  console.log('ok    v9703: browser bridge UI, agent case tools and graph highlight/export');
})().catch((e) => { console.error('fail  v9703: ' + (e && e.stack || e)); process.exit(1); });
