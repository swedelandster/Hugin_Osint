#!/usr/bin/env node
/* v9.510: streaming, chat persistence, token budget, retry, lock defaults and
   engine health badges (stubbed providers, no real network). */
'use strict';
const path = require('path');
const fs = require('fs');
const FILE = path.join(__dirname, '..', 'Hugin.html');

async function main() {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('v9510 test skipped (playwright not installed)'); return; }
  if (!fs.existsSync(FILE)) { console.error('Hugin.html missing – run npm run build'); process.exit(1); }
  let browser;
  try { browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] }); }
  catch (e) { console.log('v9510 test skipped (chromium unavailable)'); return; }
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
    function done(text, usage) { return { ok: true, status: 200, headers: { get: function () { return 'application/json'; } }, json: function () { return Promise.resolve({ choices: [{ message: { role: 'assistant', content: text } }], usage: usage || null }); }, text: function () { return Promise.resolve(''); } }; }
    function sse(chunks) {
      var enc = new TextEncoder();
      return {
        ok: true, status: 200,
        headers: { get: function (h) { return h.toLowerCase() === 'content-type' ? 'text/event-stream' : null; } },
        body: new ReadableStream({ start: function (c) { chunks.forEach(function (x) { c.enqueue(enc.encode(x)); }); c.close(); } }),
        text: function () { return Promise.resolve(''); }
      };
    }
    var origFetch = window.fetch;
    window.__calls = 0;
    window.fetch = function (u, o) {
      if (String(u).indexOf('127.0.0.1:9') < 0) return origFetch.call(window, u, o);
      window.__calls++;
      return Promise.resolve(window.__queue.shift());
    };
    async function waitSend() { for (var i = 0; i < 120; i++) { await new Promise(r => setTimeout(r, 100)); if (!document.getElementById('ai-send').disabled) return; } fail('send never finished'); }
    function send(text) { document.getElementById('ai-input').value = text; document.getElementById('ai-send').click(); }
    function chat() { return document.getElementById('ai-chat').textContent; }
    function status() { return document.getElementById('ai-status').textContent; }

    var sel = document.getElementById('ai-provider');
    sel.value = 'custom'; sel.dispatchEvent(new Event('change', { bubbles: true }));
    document.getElementById('ai-endpoint').value = 'http://127.0.0.1:9/v1';
    document.getElementById('ai-model').value = 'test';
    document.getElementById('ai-approve').value = 'auto';
    document.getElementById('ai-budget').value = '20000';

    // 1) streaming text + persistence
    window.__calls = 0; window.__queue = [sse(['data: {"choices":[{"delta":{"content":"Hel"}}]}\n\n', 'data: {"choices":[{"delta":{"content":"lo"}}]}\n\n', 'data: [DONE]\n\n'])];
    send('stream text'); await waitSend();
    if (chat().indexOf('Hello') < 0) fail('streamed text missing');
    if (status().indexOf('tokens') < 0) fail('token usage missing from status: ' + status());
    if ((JSON.parse(localStorage.getItem('od_agent_chat_v1') || '[]')).length < 2) fail('chat not persisted');

    // 2) streamed tool call
    window.__calls = 0; window.__queue = [
      sse(['data: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"call_1","function":{"name":"build_dork","arguments":"{\\"site\\":\\"stream.example\\"}"}}]}}]}\n\n', 'data: [DONE]\n\n']),
      sse(['data: {"choices":[{"delta":{"content":"Done"}}]}\n\n', 'data: [DONE]\n\n'])
    ];
    send('tool stream'); await waitSend();
    if (document.getElementById('dork-output').textContent.indexOf('stream.example') < 0) fail('streamed tool call did not run');

    // 3) token budget stops the loop
    document.getElementById('ai-budget').value = '500';
    window.__queue = [done('big', { total_tokens: 5000 })];
    send('budget test'); await waitSend();
    if (!/budget/i.test(status())) fail('budget warning missing: ' + status());

    // 4) retry on 429
    window.__calls = 0; window.__queue = [
      { ok: false, status: 429, headers: { get: function (h) { return h.toLowerCase() === 'retry-after' ? '0' : null; } }, text: function () { return Promise.resolve('rate'); } },
      sse(['data: {"choices":[{"delta":{"content":"OK"}}]}\n\n', 'data: [DONE]\n\n'])
    ];
    send('retry test'); await waitSend();
    if (window.__calls !== 2) fail('expected 2 fetch calls on retry, got ' + window.__calls);
    if (chat().indexOf('OK') < 0) fail('retry did not produce the answer');

    // 5) lock defaults (fresh config)
    localStorage.removeItem('hugin_applock_cfg_v1');
    localStorage.removeItem('od_applock_cfg_v1');
    if (window.odAppLockRenderCfg) window.odAppLockRenderCfg();
    var idle = document.getElementById('od-applock-idle'), hid = document.getElementById('od-applock-hidden');
    if (idle && idle.value !== '10') fail('default idle is not 10 min: ' + (idle && idle.value));
    if (hid && !hid.checked) fail('lock-on-hide is not default');

    // 6) engine health badge
    window.OD_ENGINE_HEALTH = { google: 'MISSING' };
    if (window.odEngBadgePaint) window.odEngBadgePaint();
    var g = document.querySelector('.engine-btn[data-engine="google"]');
    if (!g || !g.classList.contains('eng-dead') || !g.querySelector('.eng-health-badge')) fail('dead engine badge not painted');
    window.OD_ENGINE_HEALTH = {};
    if (window.odEngBadgePaint) window.odEngBadgePaint();
    if (g && (g.classList.contains('eng-dead') || g.querySelector('.eng-health-badge'))) fail('dead engine badge not cleared');

    return out;
  });

  if (errors.length) { result.ok = false; result.notes.push('page errors: ' + errors.join(' | ')); }

  // 7) history survives reload
  await page.reload();
  await page.waitForTimeout(2400);
  const persisted = await page.evaluate(() => {
    window.odBootOverlayOn = false;
    var s = document.getElementById('od-bootscreen'); if (s) s.classList.remove('obc-on', 'obc-fade');
    var text = document.getElementById('ai-chat').textContent;
    return { hello: text.indexOf('Hello') >= 0, user: text.indexOf('stream text') >= 0, stored: (JSON.parse(localStorage.getItem('od_agent_chat_v1') || '[]')).length };
  });
  if (!persisted.hello || !persisted.user || persisted.stored < 2) {
    result.ok = false; result.notes.push('chat history not restored after reload: ' + JSON.stringify(persisted));
  }

  await browser.close();
  if (!result.ok) { console.error('fail  v9510 ' + result.notes.join(' | ')); process.exit(1); }
  console.log('ok    streaming, persistence, budget, retry, lock defaults and engine badges');
}

main().catch((e) => { console.error(e); process.exit(1); });
