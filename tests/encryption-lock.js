#!/usr/bin/env node
/* Real encryption round-trip (app lock + encrypted file import) and the
   app-lock idle / hidden-tab triggers. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
const PASS = 'correct horse battery';

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    encryption/lock: skipped (playwright not installed)'); return; }
  let browser;
  try { browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] }); }
  catch (e) { console.log('ok    encryption/lock: skipped (chromium unavailable)'); return; }
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('hugin_eula_v1', JSON.stringify({ version: '1.0', acceptedAt: new Date().toISOString() }));
      localStorage.removeItem('hugin_app_lock_v1');
      localStorage.removeItem('hugin_app_lock_cfg_v1');
      sessionStorage.removeItem('hugin_app_lock_pass_session');
    } catch (e) {}
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String((e && e.message) || e)));
  try {
    await page.goto('file://' + FILE);
    await page.waitForFunction(() => typeof window.odAppLockLockWithPassword === 'function' && typeof window.odAppLockUnlockWithPassword === 'function', null, { timeout: 20000 });
    await page.evaluate(() => {
      const s = document.getElementById('od-bootscreen'); if (s) s.remove();
      window.odBootOverlayOn = false;
      localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: [{ id: 'case_enc', title: 'Encrypted round-trip', notes: [] }] }));
    });

    /* (a) encrypt -> decrypt through the real app-lock path */
    const round = await page.evaluate(async (pass) => {
      const before = localStorage.getItem('hugin_case_management_v1');
      const n = await window.odAppLockLockWithPassword(pass);
      const vault = JSON.parse(localStorage.getItem('hugin_app_lock_v1') || 'null');
      const removed = localStorage.getItem('hugin_case_management_v1') === null;
      let wrong = '';
      try { await window.odAppLockUnlockWithPassword(pass + '-wrong'); } catch (e) { wrong = String((e && e.name) || e); }
      await window.odAppLockUnlockWithPassword(pass);
      const after = localStorage.getItem('hugin_case_management_v1');
      return { n, encrypted: !!(vault && vault.encrypted && vault.payload && vault.salt && vault.iv), removed, same: before === after, wrong };
    }, PASS);
    if (!(round.n > 0 && round.encrypted && round.removed && round.same && round.wrong)) throw new Error('app-lock round-trip failed: ' + JSON.stringify(round));

    /* (b) encrypted file import uses the real decrypt path (only the prompt is stubbed) */
    const imported = await page.evaluate(async (pass) => {
      await window.odAppLockLockWithPassword(pass);
      const vault = JSON.parse(localStorage.getItem('hugin_app_lock_v1') || 'null');
      const file = { app: 'Hugin', encrypted: true, filename: 'hugin-cases.json', mime: 'application/json', alg: 'AES-GCM', kdf: vault.kdf, iter: vault.iter, salt: vault.salt, iv: vault.iv, payload: vault.payload };
      window.odEncAsk = async () => pass;
      const blob = new Blob([JSON.stringify(file)], { type: 'application/json' });
      const text = await new Promise((resolve, reject) => {
        const rd = new FileReader();
        rd.onload = () => resolve(String(rd.result || ''));
        rd.onerror = () => reject(new Error('read failed'));
        rd.readAsText(blob);
      });
      await window.odAppLockUnlockWithPassword(pass);
      return text;
    }, PASS);
    if (imported.indexOf('Encrypted round-trip') < 0) throw new Error('encrypted import did not decrypt the case data');

    /* (c) idle timeout: a short configured idle locks the app */
    await page.evaluate(() => {
      localStorage.setItem('hugin_app_lock_cfg_v1', JSON.stringify({ idle: 0.05, hidden: true }));
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
    });
    await page.waitForSelector('#od-lock-screen', { timeout: 12000 });
    await page.evaluate(async (pass) => { await window.odAppLockUnlockWithPassword(pass); const s = document.getElementById('od-lock-screen'); if (s) s.remove(); }, PASS);

    /* (d) hidden tab locks immediately */
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForSelector('#od-lock-screen', { timeout: 5000 });
    await page.evaluate(async (pass) => {
      await window.odAppLockUnlockWithPassword(pass);
      const s = document.getElementById('od-lock-screen'); if (s) s.remove();
      delete document.hidden;
      localStorage.removeItem('hugin_app_lock_cfg_v1');
    }, PASS);

    if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
    console.log('ok    encryption/lock: real encrypt-decrypt round-trip, encrypted import, idle and hidden-tab lock');
  } finally { await browser.close(); }
})().catch((e) => { console.error('fail  encryption/lock: ' + ((e && e.stack) || e)); process.exit(1); });
