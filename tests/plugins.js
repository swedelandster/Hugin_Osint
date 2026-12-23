#!/usr/bin/env node
/* v9.697: plugin API regression - snippet library, storage, events, timers and cleanup. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    plugin API: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = [];
  /* imported plugin code asks for an explicit trust confirmation */
  page.on('dialog', (d) => d.accept());
  page.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
  page.on('console', (m) => {
    /* network noise from the helper-server ping (not running in tests) is not an app error */
    if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('CONSOLE ' + m.text().slice(0, 160));
  });
  const steps = {};
  const step = (k, ok, detail) => { steps[k] = { ok: !!ok, detail: detail == null ? '' : String(detail) }; };

  try {
    await page.goto('file://' + FILE);
    await page.waitForTimeout(2800);
    await page.evaluate(() => {
      const b = document.getElementById('od-bootscreen'); if (b) b.remove();
      try { const ls = document.getElementById('languageSelect'); ls.value = 'en'; switchLanguage('en', true); } catch (e) {}
    });
    await page.waitForTimeout(400);

    await page.evaluate(() => {
      const li = [...document.querySelectorAll('#tab-list > li')].find((x) => x.textContent.includes('Quick Tools'));
      if (li) li.click();
    });
    await page.waitForTimeout(500);
    await page.evaluate(() => { const c = document.getElementById('od-plugins-card'); if (c) c.open = true; });
    await page.waitForTimeout(400);

    const examples = await page.evaluate(() => [...document.querySelectorAll('#od-plugin-examples .od-plugin-example strong')].map((x) => x.textContent));
    step('snippet library renders five examples', examples.length === 5, examples.join(', '));

    async function addExample(name) {
      const ok = await page.evaluate((name) => {
        const row = [...document.querySelectorAll('#od-plugin-examples .od-plugin-example')].find((r) => (r.querySelector('strong') || {}).textContent === name);
        if (!row) return false;
        row.querySelector('button').click();
        return true;
      }, name);
      await page.waitForTimeout(450);
      return ok;
    }

    step('storage example added', await addExample('Remember the last dork keywords'));
    step('event example added', await addExample('Tab-switch toast'));

    await page.evaluate(() => {
      const li = [...document.querySelectorAll('#tab-list > li')].find((x) => x.textContent.includes('Dork Generator'));
      if (li) li.click();
    });
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      const el = document.getElementById('dork-keywords');
      el.value = 'hello plugin';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForTimeout(150);
    const stored = await page.evaluate(() => localStorage.getItem('hugin_plugin_data_v1:ex_remember_dork:last'));
    let storedVal = null;
    try { storedVal = JSON.parse(stored); } catch (e) {}
    step('per-plugin storage persists', storedVal === 'hello plugin', stored);

    const toast1 = await page.evaluate(() => (document.getElementById('od-toast-wrap') || {}).textContent || '');
    step('tab-change event fires', /Tab: generator-tab/.test(toast1), toast1.slice(-80));

    await page.evaluate(() => {
      const li = [...document.querySelectorAll('#tab-list > li')].find((x) => x.textContent.includes('Quick Tools'));
      if (li) li.click();
    });
    await page.waitForTimeout(450);
    await page.evaluate(() => {
      const btn = document.querySelector('[data-plugin-delete="ex_tab_toast"]');
      if (btn) btn.click();
      const wrap = document.getElementById('od-toast-wrap'); if (wrap) wrap.innerHTML = '';
    });
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      const li = [...document.querySelectorAll('#tab-list > li')].find((x) => x.textContent.includes('Dashboard'));
      if (li) li.click();
    });
    await page.waitForTimeout(450);
    const toast2 = await page.evaluate(() => (document.getElementById('od-toast-wrap') || {}).textContent || '');
    step('event listener removed on delete', !/Tab:/.test(toast2), toast2.slice(-80));

    await page.evaluate(() => {
      const btn = document.querySelector('[data-plugin-delete="ex_remember_dork"]');
      if (btn) btn.click();
    });
    await page.waitForTimeout(300);
    const afterDel = await page.evaluate(() => localStorage.getItem('hugin_plugin_data_v1:ex_remember_dork:last'));
    step('plugin storage cleared on delete', afterDel === null, afterDel);

    await page.evaluate(() => {
      window.odPluginImportJson(JSON.stringify({
        id: 'test_timer', type: 'code', name: 'Timer test', target: 'all', trigger: 'manual',
        code: 'window.__tick=(window.__tick||0)+1; api.interval(function(){window.__tick++;},50);'
      }));
      window.odPluginToggle('test_timer');
      const pl = window.odPluginGet().find((p) => p.id === 'test_timer');
      if (pl) window.odPluginRunCode(pl, true);
    });
    await page.waitForTimeout(250);
    const ticking = await page.evaluate(() => window.__tick || 0);
    await page.evaluate(() => window.odPluginDelete('test_timer'));
    await page.waitForTimeout(250);
    const afterStop = await page.evaluate(() => window.__tick || 0);
    step('api.interval runs', ticking > 1, ticking);
    step('api.interval cleaned up on delete', afterStop === ticking, afterStop + ' / ' + ticking);
  } catch (e) {
    step('exception', false, (e && e.stack) || e);
  }
  await browser.close();

  const failed = Object.entries(steps).filter(([, v]) => !v.ok);
  if (failed.length || errs.length) {
    console.error('fail  plugin API: ' + JSON.stringify({ failed, errors: [...new Set(errs)].slice(0, 6) }, null, 1));
    process.exit(1);
  }
  console.log('ok    plugin API: snippet library, storage, events, timers and cleanup');
})();
