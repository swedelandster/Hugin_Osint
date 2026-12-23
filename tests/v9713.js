/* v9.713: general EULA / first-run acceptance gate. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');

assert.ok(html.indexOf('End User License Agreement') >= 0, 'EULA text in build');
assert.ok(html.indexOf('hugin_eula_v1') >= 0, 'EULA storage key in build');
assert.ok(html.indexOf('Terms &amp; EULA') >= 0 && html.indexOf('window.odEulaOpen') >= 0, 'EULA reopen link present');
assert.ok(!/[\u00e6\u00f8\u00e5\u00c6\u00d8\u00c5]/.test(html), 'no Danish letters in build');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9713: general EULA (static checks; playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => { window.__OD_EULA_FORCE = true; });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('file://' + FILE);
    await page.waitForSelector('#od-eula-overlay.on', { timeout: 10000 });
    const first = await page.evaluate(() => {
      const ov = document.getElementById('od-eula-overlay');
      const box = ov.querySelector('.od-eula-box');
      const txt = box.textContent;
      return {
        shown: ov.classList.contains('on'), display: getComputedStyle(ov).display,
        role: box.getAttribute('role'), modal: box.getAttribute('aria-modal'), labelled: box.getAttribute('aria-labelledby'),
        title: (document.getElementById('od-eula-title') || {}).textContent || '',
        focus: document.activeElement && document.activeElement.id,
        textOk: /lawful use/i.test(txt) && /not legal advice/i.test(txt) && /No warranty/i.test(txt) && /local-first (OSINT|investigation) workbench/i.test(txt),
        stored: localStorage.getItem('hugin_eula_v1')
      };
    });
    assert.ok(first.shown && first.display === 'flex' && first.role === 'dialog' && first.modal === 'true' && first.labelled === 'od-eula-title', 'accessible EULA dialog shown: ' + JSON.stringify(first));
    assert.strictEqual(first.title, 'End User License Agreement');
    assert.strictEqual(first.focus, 'od-eula-accept');
    assert.ok(first.textOk, 'general EULA terms present');
    assert.strictEqual(first.stored, null, 'not accepted yet');

    await page.click('#od-eula-decline');
    const declined = await page.evaluate(() => ({
      shown: document.getElementById('od-eula-overlay').classList.contains('on'),
      err: (document.getElementById('od-eula-err') || {}).textContent || '',
      stored: localStorage.getItem('hugin_eula_v1')
    }));
    assert.ok(declined.shown && /must accept/i.test(declined.err) && declined.stored === null, 'Decline keeps gate closed: ' + JSON.stringify(declined));

    await page.click('#od-eula-accept');
    const accepted = await page.evaluate(() => {
      let rec = null; try { rec = JSON.parse(localStorage.getItem('hugin_eula_v1') || 'null'); } catch (e) {}
      return { shown: document.getElementById('od-eula-overlay').classList.contains('on'), rec };
    });
    assert.ok(!accepted.shown && accepted.rec && accepted.rec.version === '1.0' && !!accepted.rec.acceptedAt, 'Accept stores local acceptance: ' + JSON.stringify(accepted));
    const replayed = await page.evaluate(() => {
      const s = document.getElementById('od-bootscreen');
      return !!(s && s.classList.contains('obc-on'));
    });
    assert.ok(replayed, 'accepting the EULA replays the boot preloader');

    await page.reload();
    await page.waitForFunction(() => typeof window.huginEREnrichOpen === 'function' && typeof window.odThemeApply === 'function', null, { timeout: 20000 });
    await page.waitForTimeout(300);
    const reloaded = await page.evaluate(() => { const ov = document.getElementById('od-eula-overlay'); return {
      shown: !!(ov && ov.classList.contains('on')),
      openFn: typeof window.odEulaOpen
    }; });
    assert.ok(!reloaded.shown && reloaded.openFn === 'function', 'accepted EULA stays closed after reload');

    await page.evaluate(() => window.odEulaOpen());
    await page.waitForTimeout(60);
    const reopened = await page.evaluate(() => document.getElementById('od-eula-overlay').classList.contains('on'));
    assert.ok(reopened, 'EULA can be reopened from About/Terms link');
    await page.click('#od-eula-accept');
    await page.waitForTimeout(40);
    assert.ok(await page.evaluate(() => !document.getElementById('od-eula-overlay').classList.contains('on')), 'reopened EULA closes again');
    assert.deepStrictEqual(errors, [], 'no page errors');
    console.log('ok    v9713: general EULA gate, decline, accept, persistence and reopen');
  } finally { await browser.close(); }
})().catch((e) => { console.error('fail  v9713: ' + (e && e.stack || e)); process.exit(1); });
