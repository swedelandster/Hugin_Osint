/* v9.681: active network scanning (local helper ports/banner/FTP/SFTP) and
   the plugin/extension system (custom engines + tools without editing code). */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const FILE = path.join(__dirname, '..', 'Hugin.html');

/* 1) Embedded Python helper server endpoints (no external network). */
(function testServer() {
  const html = fs.readFileSync(FILE, 'utf8');
  const m = html.match(/const OD_HOLEHE_SRV = ("(?:[^"\\]|\\.)*");/);
  if (!m) { console.error('fail  embedded helper server string not found'); process.exit(1); }
  let srv;
  try { srv = JSON.parse(m[1]); } catch (e) { console.error('fail  embedded helper server is not parseable: ' + e.message); process.exit(1); }
  const ver = spawnSync('python3', ['--version']);
  if (ver.error || ver.status !== 0) {
    console.log('ok    active network helper tests: skipped (python3 not installed)');
    return;
  }
  const tmp = path.join(os.tmpdir(), 'hugin-server-test-' + process.pid + '.py');
  try {
    fs.writeFileSync(tmp, srv);
    const res = spawnSync('python3', [path.join(__dirname, 'v9681_server.py'), tmp], { encoding: 'utf8', timeout: 60000 });
    if (res.status !== 0) {
      console.error('fail  active network helper endpoints\n' + (res.stdout || '') + (res.stderr || ''));
      process.exit(1);
    }
  } finally {
    try { fs.unlinkSync(tmp); } catch (e) {}
  }
  console.log('ok    active network helper: port scan, banner grab, FTP/SFTP endpoints');
})();

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    plugins + active scanner UI: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(4500);

  const r = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    const out = { steps: {}, errors: [] };
    const step = (name, ok, detail) => out.steps[name] = { ok: !!ok, detail: detail == null ? '' : String(detail).slice(0, 400) };

    try {
      /* Plugin cards + active scanner surfaces exist, with no native title attributes. */
      const beforeCount = document.querySelectorAll('#search-engine-list .engine-btn').length;
      const cards = {
        card: !!document.getElementById('od-plugins-card'),
        nav: !!document.querySelector('#od-tool-nav [data-od-tool-group="plugins"]'),
        scan: !!document.getElementById('od-activescan-card'),
        scanFields: ['od-scan-host', 'od-scan-ports', 'od-banner-host', 'od-banner-port', 'od-ftp-host', 'od-sftp-host'].every((id) => !!document.getElementById(id)),
        nativeTitles: document.querySelectorAll('#od-plugins-card [title], #od-activescan-card [title]').length
      };
      step('surfaces', cards.card && cards.nav && cards.scan && cards.scanFields && cards.nativeTitles === 0, JSON.stringify(cards));

      /* Add a custom engine through the form. */
      document.querySelector('#od-tool-nav [data-od-tool-group="plugins"]').click();
      await sleep(120);
      const cardVisible = getComputedStyle(document.getElementById('od-plugins-card')).display !== 'none';
      document.getElementById('od-plugin-type').value = 'engine';
      document.getElementById('od-plugin-name').value = 'Acme Search';
      document.getElementById('od-plugin-desc').value = 'Internal test engine';
      document.getElementById('od-plugin-url').value = 'https://acme.example/search?q={query}';
      document.getElementById('od-plugin-add-btn').click();
      await sleep(150);
      const stored = JSON.parse(localStorage.getItem('hugin_plugins_v1') || '[]');
      const enginePlugin = stored.find((p) => p.type === 'engine' && p.name === 'Acme Search');
      const engineBtn = document.querySelector('#search-engine-list .engine-btn[data-engine^="plg_"]');
      const afterCount = document.querySelectorAll('#search-engine-list .engine-btn').length;
      step('add engine form', cardVisible && enginePlugin && engineBtn && afterCount === beforeCount + 1 &&
        /Added plugin/.test(document.getElementById('od-plugin-status').textContent || ''),
        JSON.stringify({ cardVisible, enginePlugin: !!enginePlugin, btn: !!engineBtn, beforeCount, afterCount }));

      let engineUrl = '', engineLabel = '', engineSelected = false;
      if (engineBtn && enginePlugin) {
        engineBtn.click();
        engineSelected = engineBtn.classList.contains('selected') && engineBtn.getAttribute('aria-pressed') === 'true';
        engineUrl = window.buildEngineUrl('plg_' + enginePlugin.id, 'site:example.com');
        engineLabel = (window.getEngineLabels() || {})['plg_' + enginePlugin.id] || '';
      }
      step('engine integration', engineSelected && engineUrl === 'https://acme.example/search?q=site%3Aexample.com' && engineLabel === 'Acme Search',
        JSON.stringify({ engineSelected, engineUrl, engineLabel }));

      /* Import fetch/open/POST tools as JSON. */
      const importRes = window.odPluginImportJson(JSON.stringify({ plugins: [
        { id: 'demo_tool', type: 'tool', name: 'Demo Lookup', inputLabel: 'Target', action: 'fetch', method: 'GET', url: 'https://api.example.test/lookup?q={input}' },
        { id: 'post_tool', type: 'tool', name: 'Post Tool', action: 'fetch', method: 'POST', headers: { 'X-Test': '{input_raw}' }, body: '{"q":"{input_json}"}', url: 'https://api.example.test/post' },
        { id: 'open_tool', type: 'tool', name: 'Open Tool', action: 'open', url: 'https://open.example.test/search?q={input}' }
      ] }));
      await sleep(120);
      const toolsRendered = ['demo_tool', 'post_tool', 'open_tool'].every((id) => !!document.querySelector('[data-plugin-tool-row="' + id + '"]'));
      step('import tools', importRes.ok && importRes.added === 3 && toolsRendered,
        JSON.stringify({ ok: importRes.ok, added: importRes.added, updated: importRes.updated, toolsRendered, err: importRes.error }));

      /* Run fetch tool. */
      const calls = [];
      const realFetch = window.fetch;
      window.fetch = function (url, opts) {
        calls.push({ url: String(url), opts: opts || {} });
        return Promise.resolve({ ok: true, status: 200, statusText: 'OK', text: () => Promise.resolve('{"result":"ok"}') });
      };
      document.getElementById('od-plugin-tool-in-demo_tool').value = 'hello world';
      window.odPluginRunTool('demo_tool');
      await sleep(120);
      const demoOut = document.getElementById('od-plugin-tool-out-demo_tool').textContent;
      step('run fetch tool', calls.length === 1 && calls[0].url === 'https://api.example.test/lookup?q=hello%20world' &&
        calls[0].opts.method === 'GET' && /HTTP 200/.test(demoOut) && /"result": "ok"/.test(demoOut),
        JSON.stringify({ calls: calls.map((c) => c.url), demoOut: demoOut.slice(0, 120) }));

      /* Run POST tool with templated header + JSON body. */
      document.getElementById('od-plugin-tool-in-post_tool').value = 'hello "world"';
      window.odPluginRunTool('post_tool');
      await sleep(120);
      const pc = calls[calls.length - 1];
      step('run POST tool', !!pc && pc.url === 'https://api.example.test/post' && pc.opts.method === 'POST' &&
        pc.opts.headers && pc.opts.headers['X-Test'] === 'hello "world"' &&
        typeof pc.opts.body === 'string' && JSON.stringify(JSON.parse(pc.opts.body)) === JSON.stringify({ q: 'hello "world"' }),
        JSON.stringify({ url: pc && pc.url, opts: pc && { method: pc.opts.method, headers: pc.opts.headers, body: pc.opts.body } }));

      /* Run open tool. */
      let opened = '';
      const realOpen = window.open;
      window.open = function (u) { opened = String(u); return null; };
      document.getElementById('od-plugin-tool-in-open_tool').value = 'a b';
      window.odPluginRunTool('open_tool');
      await sleep(60);
      window.open = realOpen;
      const openOut = document.getElementById('od-plugin-tool-out-open_tool').textContent;
      step('run open tool', opened === 'https://open.example.test/search?q=a%20b' && /Opened:/.test(openOut),
        JSON.stringify({ opened, openOut: openOut.slice(0, 120) }));

      /* Invalid plugin is rejected and storage unchanged. */
      const beforeBad = JSON.parse(localStorage.getItem('hugin_plugins_v1') || '[]').length;
      const badRes = window.odPluginImportJson(JSON.stringify({ type: 'engine', name: 'Bad', url: 'javascript:alert(1){query}' }));
      const afterBad = JSON.parse(localStorage.getItem('hugin_plugins_v1') || '[]').length;
      step('reject bad plugin', badRes.ok === false && /http/i.test(badRes.error || '') && beforeBad === afterBad,
        JSON.stringify({ ok: badRes.ok, error: badRes.error, beforeBad, afterBad }));

      /* Delete one tool and toggle the engine off/on. */
      const delOk = window.odPluginDelete('open_tool');
      const delGone = !document.querySelector('[data-plugin-tool-row="open_tool"]');
      const engineId = enginePlugin ? enginePlugin.id : '';
      if (engineId) {
        window.odPluginToggle(engineId);
        const hiddenBtn = !document.querySelector('#search-engine-list .engine-btn[data-engine="plg_' + engineId + '"]');
        window.odPluginToggle(engineId);
        const shownBtn = !!document.querySelector('#search-engine-list .engine-btn[data-engine="plg_' + engineId + '"]');
        step('delete + toggle plugin', delOk && delGone && hiddenBtn && shownBtn,
          JSON.stringify({ delOk, delGone, hiddenBtn, shownBtn }));
      } else step('delete + toggle plugin', false, 'no engine plugin');

      /* Active scanner UI with a stubbed helper server. */
      const scanCalls = [];
      window.fetch = function (url, opts) {
        const u = String(url);
        scanCalls.push(u);
        const j = (obj) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(obj) });
        if (u.indexOf('/status') >= 0) return j({ ok: true, version: '5.4', worker: true, active_scan: true, ftp: true, collab: true, sftp: false });
        if (u.indexOf('/net_ports') >= 0) return j({ ok: true, host: 'scan.test', address: '203.0.113.5', scanned: 4, timeout: 0.8, open: [21, 80], elapsed: 0.12 });
        if (u.indexOf('/net_banner') >= 0) return j({ ok: true, host: 'scan.test', port: 21, probe: 'auto', address: '203.0.113.5', banner: '220 scan.test FTP ready', bytes: 24, service: 'ftp', tls: null, elapsed: 0.05 });
        if (u.indexOf('/net_ftp') >= 0) {
          if (u.indexOf('action=get') >= 0) return j({ ok: true, name: 'readme.txt', size: 5, data: 'aGVsbG8=' });
          return j({ ok: true, path: '{%PATH%}', count: 2, entries: [
            { name: 'pub', type: 'dir', size: 0, modify: '' },
            { name: 'readme.txt', type: 'file', size: 5, modify: '2026-01-01' }
          ] });
        }
        if (u.indexOf('/net_sftp') >= 0) return j({ ok: true, path: '/home/test', count: 1, entries: [
          { name: 'notes.md', type: 'file', size: 10, modify: '' }
        ] });
        return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({ ok: false, error: 'no stub' }) });
      };
      // simple path echo for FTP list so directory navigation can be checked
      const origFetchStub = window.fetch;
      window.fetch = function (url, opts) {
        const u = String(url);
        if (u.indexOf('/net_ftp') >= 0 && u.indexOf('action=list') >= 0) {
          const m = u.match(/[?&]path=([^&]*)/);
          const p = m ? decodeURIComponent(m[1]) : '/';
          const base = origFetchStub(url, opts);
          return base.then((res) => res.json()).then((obj) => ({
            ok: true, status: 200,
            json: () => Promise.resolve(Object.assign({}, obj, { path: p, entries: p === '/pub' ? [{ name: 'nested.txt', type: 'file', size: 3, modify: '' }] : obj.entries }))
          }));
        }
        return origFetchStub(url, opts);
      };

      document.querySelector('li[data-key="tab-bc-net"]').click();
      await sleep(250);
      document.getElementById('od-activescan-card').open = true;
      window.odScanPing();
      await sleep(80);
      const pingText = document.getElementById('od-scan-status').textContent;

      document.getElementById('od-scan-host').value = 'scan.test';
      document.getElementById('od-scan-ports').value = '21,80,443,8080';
      document.querySelector('#od-scan-ports-btn').click();
      await sleep(100);
      const scanOut = document.getElementById('od-scan-ports-out').textContent;
      const bannerBtns = [...document.querySelectorAll('#od-scan-ports-banners button')];
      step('port scan UI', /v5\.4/.test(pingText) && /FTP ready/.test(pingText) && /SFTP unavailable/.test(pingText) &&
        /21\/tcp\s+ftp/.test(scanOut) && /80\/tcp\s+http/.test(scanOut) && !/443\/tcp/.test(scanOut) &&
        bannerBtns.length === 2 && scanCalls.some((u) => /\/net_ports\?/.test(u) && /host=scan\.test/.test(u) && /ports=21%2C80%2C443%2C8080/.test(u)),
        JSON.stringify({ pingText, scanOut: scanOut.slice(0, 180), btns: bannerBtns.map((b) => b.textContent), calls: scanCalls.slice(0, 3) }));

      if (bannerBtns.length) bannerBtns[0].click();
      await sleep(100);
      const bannerVisible = !document.querySelector('[data-od-scan-panel="banner"]').hidden;
      const bannerText = document.getElementById('od-banner-out').textContent;
      step('banner grab UI', bannerVisible && document.getElementById('od-banner-host').value === 'scan.test' &&
        document.getElementById('od-banner-port').value === '21' && /220 scan\.test FTP ready/.test(bannerText) &&
        /Service: ftp/.test(bannerText), JSON.stringify({ bannerVisible, bannerText: bannerText.slice(0, 160) }));

      document.querySelector('[data-od-scan-tab="ftp"]').click();
      document.getElementById('od-ftp-host').value = 'ftp.test';
      window.odFtpList();
      await sleep(100);
      const ftpOut = document.getElementById('od-ftp-out');
      const ftpStatus = document.getElementById('od-ftp-status').textContent;
      const ftpNames = [...ftpOut.querySelectorAll('.od-remote-entry')].map((e) => e.getAttribute('data-name'));
      // navigate into the pub directory via the Open button
      const pubRow = [...ftpOut.querySelectorAll('.od-remote-entry')].find((e) => e.getAttribute('data-name') === 'pub');
      if (pubRow) pubRow.querySelector('button').click();
      await sleep(100);
      const ftpAfter = [...document.getElementById('od-ftp-out').querySelectorAll('.od-remote-entry')].map((e) => e.getAttribute('data-name'));
      const ftpPathField = document.getElementById('od-ftp-path').value;
      // download a file from the initial listing (go back to root first)
      if (pubRow) { document.getElementById('od-ftp-path').value = '/'; window.odFtpList(); await sleep(100); }
      let dlName = '';
      const realCreate = URL.createObjectURL;
      const realClick = HTMLAnchorElement.prototype.click;
      URL.createObjectURL = function () { return 'blob:test'; };
      HTMLAnchorElement.prototype.click = function () { dlName = this.download; };
      const readmeRow = [...document.getElementById('od-ftp-out').querySelectorAll('.od-remote-entry')].find((e) => e.getAttribute('data-name') === 'readme.txt');
      if (readmeRow) readmeRow.querySelector('button').click();
      await sleep(100);
      URL.createObjectURL = realCreate;
      HTMLAnchorElement.prototype.click = realClick;
      const ftpDownloadStatus = document.getElementById('od-ftp-status').textContent;
      step('FTP client UI', /2 entries/.test(ftpStatus) && ftpNames.indexOf('pub') >= 0 && ftpNames.indexOf('readme.txt') >= 0 &&
        ftpAfter.length === 1 && ftpAfter[0] === 'nested.txt' && /^\/pub$/.test(ftpPathField) &&
        dlName === 'readme.txt' && /Downloaded readme\.txt/.test(ftpDownloadStatus),
        JSON.stringify({ ftpStatus, ftpNames, ftpAfter, ftpPathField, dlName, ftpDownloadStatus, calls: scanCalls.filter((u) => /net_ftp/.test(u)).slice(-4) }));

      document.querySelector('[data-od-scan-tab="sftp"]').click();
      document.getElementById('od-sftp-host').value = 'sftp.test';
      window.odSftpList();
      await sleep(100);
      const sftpOut = document.getElementById('od-sftp-out').textContent;
      const sftpStatus = document.getElementById('od-sftp-status').textContent;
      step('SFTP client UI', /notes\.md/.test(sftpOut) && /\/home\/test/.test(sftpOut) && /1 entries/.test(sftpStatus) &&
        scanCalls.some((u) => /\/net_sftp\?/.test(u) && /host=sftp\.test/.test(u) && /action=list/.test(u)),
        JSON.stringify({ sftpOut: sftpOut.slice(0, 160), sftpStatus }));

      window.fetch = realFetch;
    } catch (e) {
      out.errors.push(String((e && e.stack) || e));
    }
    out.hasEditor = document.getElementById('od-plugins-card') !== null;
    out.pluginCount = JSON.parse(localStorage.getItem('hugin_plugins_v1') || '[]').length;
    return out;
  });

  const failed = Object.entries(r.steps).filter(([, v]) => !v.ok);
  const expectedSteps = ['surfaces', 'add engine form', 'engine integration', 'import tools', 'run fetch tool', 'run POST tool', 'run open tool', 'reject bad plugin', 'delete + toggle plugin', 'port scan UI', 'banner grab UI', 'FTP client UI', 'SFTP client UI'];
  const missing = expectedSteps.filter((s) => !r.steps[s]);
  if (failed.length || missing.length || r.errors.length || pageErrors.length) {
    console.error('fail  plugins + active scanner: ' + JSON.stringify({ failed, missing, errors: r.errors, pageErrors: pageErrors.slice(0, 3) }, null, 1));
    await browser.close();
    process.exit(1);
  }

  /* Reload: the custom engine and tool survive from localStorage. */
  await page.reload();
  await page.waitForTimeout(4500);
  const persisted = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    await sleep(150);
    const btn = document.querySelector('#search-engine-list .engine-btn[data-engine^="plg_"]');
    return {
      stored: JSON.parse(localStorage.getItem('hugin_plugins_v1') || '[]').map((p) => p.type + ':' + p.name),
      engineBtn: btn ? btn.textContent : '',
      toolRow: !!document.querySelector('[data-plugin-tool-row="demo_tool"]')
    };
  });
  await browser.close();
  if (!persisted.engineBtn.includes('Acme Search') || !persisted.toolRow || pageErrors.length) {
    console.error('fail  plugin persistence after reload: ' + JSON.stringify({ persisted, pageErrors: pageErrors.slice(0, 3) }));
    process.exit(1);
  }
  console.log('ok    plugins: custom engine + custom tools (fetch/open/validation/toggle/delete/persist)');
  console.log('ok    active network scanner UI: port scan, banner, FTP/SFTP browser');
})().catch((e) => { console.error(e); process.exit(1); });
