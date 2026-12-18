#!/usr/bin/env node
/* v9.517: agent v2 – fetch_url tool, usage meter, chat export and scheduled tasks.
   Providers and the fetched page are stubbed, so this runs without network. */
'use strict';
const path = require('path');
const fs = require('fs');
const FILE = path.join(__dirname, '..', 'Hugin.html');

async function main() {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('agent v2 test skipped (playwright not installed)'); return; }
  if (!fs.existsSync(FILE)) { console.error('Hugin.html missing – run npm run build'); process.exit(1); }
  let browser;
  try { browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] }); }
  catch (e) { console.log('agent v2 test skipped (chromium unavailable)'); return; }
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(2600);
  await page.addStyleTag({ content: '#od-bootscreen{display:none!important}' });

  const result = await page.evaluate(async () => {
    var boot = document.getElementById('od-bootscreen'); if (boot) boot.remove();
    window.odBootOverlayOn = false;
    var ls = document.getElementById('languageSelect'); if (ls) { ls.value = 'en'; try { switchLanguage('en', true); } catch (e) {} }
    var card = document.getElementById('ai-agent-card'); if (card) card.open = true;
    var aiTab = document.querySelector('li[data-key="tab-ai"]'); if (aiTab) aiTab.click();
    await new Promise(function (r) { setTimeout(r, 800); });
    var out = { ok: true, notes: [] };
    function fail(m) { out.ok = false; out.notes.push(m); }
    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    function jsonResp(obj) { return { ok:true, status:200, headers:{ get:function (h) { return h.toLowerCase() === 'content-type' ? 'application/json' : null; } }, json:function () { return Promise.resolve(obj); }, text:function () { return Promise.resolve(''); } }; }
    function tool(name, args) { return { choices: [{ message: { role:'assistant', content:null, tool_calls:[{ id:'c1', type:'function', function:{ name:name, arguments: JSON.stringify(args) } }] } }] }; }

    var sel = document.getElementById('ai-provider'); sel.value = 'custom'; sel.dispatchEvent(new Event('change', { bubbles:true }));
    document.getElementById('ai-endpoint').value = 'http://127.0.0.1:9/v1';
    document.getElementById('ai-model').value = 'gpt-4o-mini';
    document.getElementById('ai-approve').value = 'auto';
    window.__q = [
      jsonResp(tool('fetch_url', { url:'https://example.test/page', max_chars:2000 })),
      jsonResp({ choices:[{ message:{ role:'assistant', content:'Page says: Example Domain' } }], usage:{ prompt_tokens:100, completion_tokens:50 } })
    ];
    var realFetch = window.fetch;
    window.fetch = function (u, o) {
      u = String(u);
      if (u.indexOf('example.test') >= 0) {
        var html = '<html><head><title>Example Domain</title><meta name="description" content="A test page"></head><body><h1>Example Domain</h1><p>This domain is for use in examples.</p><script>x()</script></body></html>';
        return Promise.resolve({ ok:true, status:200, headers:{ get:function (h) { return h.toLowerCase() === 'content-type' ? 'text/html' : null; } }, text:function () { return Promise.resolve(html); } });
      }
      if (u.indexOf('127.0.0.1:9') >= 0) return Promise.resolve(window.__q.shift());
      return realFetch.call(window, u, o);
    };
    function waitSend() { return new Promise(function (res) { var i = 0; var t = setInterval(function () { if (!document.getElementById('ai-send').disabled || i++ > 150) { clearInterval(t); res(); } }, 100); }); }

    document.getElementById('ai-input').value = 'fetch the page';
    document.getElementById('ai-send').click();
    await waitSend();
    var chat = document.getElementById('ai-chat').textContent;
    if (chat.indexOf('Tool: fetch_url') < 0) fail('fetch_url tool card missing');
    if (chat.indexOf('Example Domain') < 0) fail('fetched page text missing');
    if (chat.indexOf('Page says: Example Domain') < 0) fail('agent answer missing');
    var usage = document.getElementById('ai-usage').textContent;
    if (!/[1-9]/.test(usage)) fail('usage meter did not count tokens: ' + usage);

    // scheduled task + run now
    document.getElementById('ai-task-prompt').value = 'scheduled test';
    document.getElementById('ai-task-every').value = '60';
    document.getElementById('ai-task-add').click();
    await wait(300);
    if (document.querySelectorAll('.ai-task').length !== 1) fail('task row missing');
    window.__q.push(jsonResp({ choices:[{ message:{ role:'assistant', content:'scheduled done' } }], usage:{ prompt_tokens:5, completion_tokens:5 } }));
    var runBtn = document.querySelector('.ai-task [data-task-act="run"]');
    if (!runBtn) fail('task run button missing'); else runBtn.click();
    await waitSend();
    if (document.getElementById('ai-chat').textContent.indexOf('scheduled done') < 0) fail('scheduled task did not run');
    if (document.querySelectorAll('.ai-task').length !== 1) fail('task disappeared');

    // usage reset
    document.getElementById('ai-usage-reset').click();
    if (!/^0 tokens/.test(document.getElementById('ai-usage').textContent)) fail('usage reset failed');
    out.chat = chat.slice(0, 160);
    out.usage = usage;
    return out;
  });

  // Export chat (.md) through the global export-encryption prompt.
  let downloadName = null, downloadSize = 0;
  try {
    const dl = new Promise((res) => page.once('download', res));
    await page.click('#ai-export-md');
    await page.waitForSelector('#od-enc-overlay.on', { timeout: 5000 });
    await page.click('[data-enc="no"]');
    const d = await Promise.race([dl, new Promise((r) => setTimeout(() => r(null), 5000))]);
    if (d) { downloadName = d.suggestedFilename(); const pth = await d.path(); downloadSize = pth ? fs.statSync(pth).size : 0; }
  } catch (e) { result.ok = false; result.notes.push('export failed: ' + e.message); }
  if (!downloadName || !/\.md$/.test(downloadName) || downloadSize < 20) { result.ok = false; result.notes.push('chat export missing or empty: ' + downloadName + '/' + downloadSize); }

  if (errors.length) { result.ok = false; result.notes.push('page errors: ' + errors.join(' | ')); }
  await browser.close();
  if (!result.ok) { console.error('fail  agent v2 ' + result.notes.join(' | ')); process.exit(1); }
  console.log('ok    agent v2: fetch_url, usage meter, tasks and chat export');
}

main().catch((e) => { console.error(e); process.exit(1); });
