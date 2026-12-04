#!/usr/bin/env node
/* v9.509: AI agent end-to-end test (stubbed providers, no network).
   Verifies tool approval (approve/reject), the Anthropic native adapter and
   the OpenAI-compatible path. Skips when Playwright/Chromium is unavailable. */
'use strict';
const path = require('path');
const fs = require('fs');
const FILE = path.join(__dirname, '..', 'Hugin.html');

async function main() {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('agent test skipped (playwright not installed)'); return; }
  if (!fs.existsSync(FILE)) { console.error('Hugin.html missing – run npm run build'); process.exit(1); }
  let browser;
  try { browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] }); }
  catch (e) { console.log('agent test skipped (chromium unavailable)'); return; }
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(2400);
  const result = await page.evaluate(async () => {
    window.odBootOverlayOn = false;
    var s = document.getElementById('od-bootscreen'); if (s) s.classList.remove('obc-on', 'obc-fade');
    var out = { ok: true, notes: [] };
    function fail(msg) { out.ok = false; out.notes.push(msg); }
    function toolCall(name, args) { return { choices: [{ message: { role: 'assistant', content: null, tool_calls: [{ id: 'c1', type: 'function', function: { name: name, arguments: JSON.stringify(args) } }] } }] }; }
    function done(text) { return { choices: [{ message: { role: 'assistant', content: text } }] }; }
    function anthTool(name, input) { return { content: [{ type: 'tool_use', id: 'toolu_1', name: name, input: input }] }; }
    function anthDone(text) { return { content: [{ type: 'text', text: text }] }; }
    async function waitSend() { for (var i = 0; i < 80; i++) { await new Promise(r => setTimeout(r, 100)); if (!document.getElementById('ai-send').disabled) return; } }
    async function waitApproval() { for (var i = 0; i < 50; i++) { if (document.querySelector('.ai-approval')) return true; await new Promise(r => setTimeout(r, 100)); } return false; }
    async function send(text) { document.getElementById('ai-input').value = text; document.getElementById('ai-send').click(); }

    var sel = document.getElementById('ai-provider');
    sel.value = 'custom'; sel.dispatchEvent(new Event('change', { bubbles: true }));
    document.getElementById('ai-endpoint').value = 'http://127.0.0.1:9/v1';
    document.getElementById('ai-model').value = 'test';
    document.getElementById('ai-approve').value = 'ask';
    window.__queue = [];
    window.fetch = function () { return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve(window.__queue.shift()); }, text: function () { return Promise.resolve(''); } }); };

    // 1) approval + approve
    window.__queue = [toolCall('build_dork', { site: 'approve.example', filetype: 'pdf' }), done('done-a')];
    await send('approve run');
    if (!(await waitApproval())) fail('approval card not shown');
    var before = document.getElementById('dork-output').textContent;
    var btns = document.querySelectorAll('.ai-approval .btn');
    if (btns.length !== 3) fail('expected 3 approval buttons, got ' + btns.length);
    if (before.indexOf('approve.example') >= 0) fail('tool ran before approval');
    if (btns[0]) btns[0].click();
    await waitSend();
    if (document.getElementById('dork-output').textContent.indexOf('approve.example') < 0) fail('approved tool did not build dork');

    // 2) approval + reject
    window.__queue = [toolCall('build_dork', { site: 'reject.example' }), done('done-b')];
    await send('reject run');
    if (!(await waitApproval())) fail('approval card not shown (reject)');
    var btns2 = document.querySelectorAll('.ai-approval .btn');
    if (btns2[1]) btns2[1].click();
    await waitSend();
    if (document.getElementById('dork-output').textContent.indexOf('reject.example') >= 0) fail('rejected tool still ran');
    if (document.getElementById('ai-chat').textContent.indexOf('rejected by user') < 0) fail('rejection not reported to the model');

    // 3) Anthropic native (auto approve)
    var reqs = [];
    document.getElementById('ai-approve').value = 'auto';
    document.getElementById('api-key-anthropic').value = 'testkey';
    sel.value = 'anthropic'; sel.dispatchEvent(new Event('change', { bubbles: true }));
    window.__queue = [anthTool('build_dork', { site: 'anth.example', inurl: 'admin' }), anthDone('done-c')];
    window.fetch = function (url, opts) { var body = {}; try { body = JSON.parse(opts.body); } catch (e) { } reqs.push({ url: String(url), key: opts.headers['x-api-key'], body: body }); return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve(window.__queue.shift()); }, text: function () { return Promise.resolve(''); } }); };
    await send('anthropic run');
    await waitSend();
    if (document.getElementById('dork-output').textContent.indexOf('anth.example') < 0) fail('anthropic tool call did not build dork');
    if (!reqs.length || reqs[0].url.indexOf('/messages') < 0) fail('anthropic did not call /messages');
    if (reqs[0] && reqs[0].key !== 'testkey') fail('anthropic missing x-api-key');
    if (reqs[0] && (!reqs[0].body.tools || !reqs[0].body.tools.length)) fail('anthropic missing tools');
    return out;
  });
  await browser.close();
  if (errors.length) { console.error('FAIL agent test: ' + errors.slice(0, 3).join(' | ')); process.exit(1); }
  if (!result.ok) { console.error('FAIL agent test: ' + result.notes.join(' | ')); process.exit(1); }
  console.log('ok    agent tool approval + Anthropic adapter');
}

main().catch((e) => { console.error(e); process.exit(1); });
