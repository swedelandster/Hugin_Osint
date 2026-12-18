#!/usr/bin/env node
/* v9.521: ISS + California CCTV + saved case layers, KDF metadata/key rotation,
   agent prompt library, daily token cap and task webhook. */
'use strict';
const path = require('path');
const fs = require('fs');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('v9521 test skipped (playwright not installed)'); return; }
  if (!fs.existsSync(FILE)) { console.error('Hugin.html missing – run npm run build'); process.exit(1); }
  let browser;
  try { browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] }); }
  catch (e) { console.log('v9521 test skipped (chromium unavailable)'); return; }
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(2600);
  await page.addStyleTag({ content: '#od-bootscreen{display:none!important}' });
  const r = await page.evaluate(async () => {
    const boot = document.getElementById('od-bootscreen'); if (boot) boot.remove();
    const ls = document.getElementById('languageSelect'); ls.value = 'en'; switchLanguage('en', true);
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));
    const out = { ok: true, notes: [] };
    const fail = (m) => { out.ok = false; out.notes.push(m); };

    // Live layers: ISS + California CCTV + saved case state
    localStorage.setItem('od-case-active', 'case_live');
    document.querySelector('li[data-key="tab-geo"]').click(); await wait(700);
    document.getElementById('od-live-card').open = true; await wait(300);
    const of = window.fetch;
    window.fetch = function (u, o) {
      u = String(u);
      if (u.indexOf('wheretheiss.at') >= 0) return Promise.resolve({ ok:true, status:200, json:function () { return Promise.resolve({ latitude: 12.3, longitude: 45.6, altitude: 420, velocity: 27600 }); } });
      if (u.indexOf('cctvStatusD03') >= 0) return Promise.resolve({ ok:true, status:200, json:function () { return Promise.resolve({ data:[{ cctv:{ location:{ latitude:'38.4', longitude:'-121.5', locationName:'Cam One', district:'3' }, inService:'true', imageData:{ static:{ currentImageURL:'https://img/1.jpg' }, streamingVideoURL:'' } } }] }); } });
      return of.call(window, u, o);
    };
    document.querySelector('.od-live-btn[data-layer="iss"]').click(); await wait(1200);
    document.querySelector('.od-live-btn[data-layer="cctv_ca"]').click(); await wait(1200);
    if (document.getElementById('od-live-n-iss').textContent !== '1') fail('ISS count wrong');
    if (document.getElementById('od-live-n-cctv_ca').textContent !== '1') fail('Caltrans count wrong');
    document.getElementById('od-live-save').click(); await wait(200);
    var st = JSON.parse(localStorage.getItem('od_live_case_state_v1') || '{}');
    if (!st.case_live || !st.case_live.layers.iss) fail('case layer state not saved');
    document.getElementById('od-live-load').click(); await wait(500);
    if (!/loaded/i.test(document.getElementById('od-live-status').textContent)) fail('case layer state not loaded');

    // Agent v3: prompt library + daily cap + webhook
    var card = document.getElementById('ai-agent-card'); card.open = true;
    document.querySelector('li[data-key="tab-ai"]').click(); await wait(700);
    document.getElementById('ai-input').value = 'Prompt from test';
    document.getElementById('ai-prompt-save').click();
    if (document.getElementById('ai-prompt-select').options.length < 2) fail('prompt not saved');
    document.getElementById('ai-input').value = '';
    document.getElementById('ai-prompt-select').selectedIndex = 1;
    document.getElementById('ai-prompt-use').click();
    if (document.getElementById('ai-input').value !== 'Prompt from test') fail('prompt not applied');
    var sel = document.getElementById('ai-provider'); sel.value = 'custom'; sel.dispatchEvent(new Event('change', { bubbles:true }));
    document.getElementById('ai-endpoint').value = 'http://127.0.0.1:9/v1';
    document.getElementById('ai-model').value = 'test';
    document.getElementById('ai-approve').value = 'auto';
    localStorage.setItem('od_agent_usage_v1', JSON.stringify({ in:0, out:0, total:100, runs:1, cost:0, day:new Date().toISOString().slice(0,10), dayTokens:100 }));
    document.getElementById('ai-daily').value = '10';
    document.getElementById('ai-input').value = 'blocked'; document.getElementById('ai-send').click(); await wait(400);
    if (!/daily token cap/i.test(document.getElementById('ai-status').textContent)) fail('daily cap not enforced');
    if (document.getElementById('ai-send').disabled) fail('send stayed disabled after daily cap');
    document.getElementById('ai-daily').value = '0';
    window.__hooks = 0;
    window.fetch = function (u, o) {
      u = String(u);
      if (u.indexOf('hook.test') >= 0) { window.__hooks++; return Promise.resolve({ ok:true, status:200 }); }
      if (u.indexOf('127.0.0.1:9') >= 0) return Promise.resolve({ ok:true, status:200, headers:{ get:function () { return 'application/json'; } }, json:function () { return Promise.resolve({ choices:[{ message:{ role:'assistant', content:'task ok' } }], usage:{ prompt_tokens:5, completion_tokens:5 } }); } });
      return of.call(window, u, o);
    };
    document.getElementById('ai-webhook').value = 'https://hook.test/x';
    document.getElementById('ai-task-prompt').value = 'webhook task';
    document.getElementById('ai-task-add').click(); await wait(200);
    document.querySelector('.ai-task [data-task-act="run"]').click();
    for (var i = 0; i < 80; i++) { await wait(150); if (!document.getElementById('ai-send').disabled) break; }
    if (window.__hooks !== 1) fail('task webhook not called: ' + window.__hooks);

    // Crypto: KDF metadata, rotation, old password rejected
    localStorage.setItem('api-key-openai', 'sk-test');
    await window.odAppLockLockWithPassword('oldpass123');
    var env = JSON.parse(localStorage.getItem('hugin_app_lock_v1') || '{}');
    if (env.kdf !== 'PBKDF2-SHA-256' || Number(env.iter) !== 150000 || Number(env.v) !== 2) fail('KDF metadata missing');
    await window.odAppLockRotate('oldpass123', 'newpass456');
    var oldFailed = false, newOk = false, key = '';
    try { await window.odAppLockUnlockWithPassword('oldpass123'); } catch (e) { oldFailed = true; }
    try { await window.odAppLockUnlockWithPassword('newpass456'); newOk = true; key = localStorage.getItem('api-key-openai') || ''; } catch (e) { }
    if (!oldFailed) fail('old password still works after rotation');
    if (!newOk || key !== 'sk-test') fail('new password did not restore keys');
    return out;
  });
  if (errors.length) { r.ok = false; r.notes.push('page errors: ' + errors.join(' | ')); }
  await browser.close();
  if (!r.ok) { console.error('fail  v9521 ' + r.notes.join(' | ')); process.exit(1); }
  console.log('ok    live ISS/CCTV + case layers, KDF rotation, prompts, daily cap and webhook');
})().catch((e) => { console.error(e); process.exit(1); });
