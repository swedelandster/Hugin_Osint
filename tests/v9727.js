/* v9.727: fullscreen workspace mode – Office-style shell, toggle, Esc exit, shortcut, docs. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');
const txt = fs.readFileSync(path.join(ROOT, 'Hugin_features_EN.txt'), 'utf8');

assert.ok(html.indexOf('id="od-fullscreen-btn"') >= 0 && html.indexOf('onclick="odFullscreenToggle()"') >= 0, 'fullscreen toggle button in build');
assert.ok(html.indexOf('odFullscreenEnter') >= 0 && html.indexOf('odFullscreenExit') >= 0 && html.indexOf('odFullscreenIsActive') >= 0, 'fullscreen API wired in build');
assert.ok(html.indexOf('od-fs-statusbar') >= 0 && html.indexOf('od-fs-title') >= 0 && html.indexOf('od-fs-ic-exit') >= 0, 'Office-style fullscreen shell in build');
assert.ok(html.indexOf('hugin-fullscreen-css') >= 0 && html.indexOf('body.od-fullscreen .topbar') >= 0, 'fullscreen stylesheet in build');
assert.ok(html.indexOf('Fullscreen workspace mode') >= 0 && html.indexOf('Ctrl+Shift+F') >= 0, 'fullscreen documented in in-app docs');
assert.ok(/Fullscreen Workspace Mode \(v[\d.]+\)/.test(txt) && txt.indexOf('Esc exits fullscreen') >= 0, 'feature list documents fullscreen');
assert.ok(fs.existsSync(path.join(ROOT, 'Hugin_features_EN.pdf')), 'feature PDF exists');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9727: static checks (playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => {
      try {
        if (window !== window.top) return;
        localStorage.setItem('hugin_eula_v1', JSON.stringify({ version: '1.0', acceptedAt: new Date().toISOString() }));
        localStorage.setItem('dork_engine_theme', 'dark');
        localStorage.setItem('hugin_theme_v2', 'dark');
        // Force the CSS fallback path so the test is deterministic in headless browsers.
        Element.prototype.requestFullscreen = function () { return Promise.reject(new Error('blocked')); };
      } catch (e) {}
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
    await page.goto('file://' + FILE);
    await page.waitForFunction(() => typeof window.odFullscreenToggle === 'function' && typeof window.odFullscreenIsActive === 'function', null, { timeout: 20000 });
    await page.evaluate(() => { const b = document.getElementById('od-bootscreen'); if (b) b.remove(); window.odAsk = async () => true; });
    await page.waitForTimeout(650);

    const st0 = await page.evaluate(() => {
      const btn = document.getElementById('od-fullscreen-btn');
      return { pressed: btn.getAttribute('aria-pressed'), label: btn.getAttribute('aria-label'), tip: btn.getAttribute('data-tip'), active: window.odFullscreenIsActive(), fs: document.documentElement.classList.contains('od-fullscreen') };
    });
    assert.strictEqual(st0.pressed, 'false', 'toggle starts unpressed');
    assert.ok(/Enter fullscreen/.test(st0.label) && /Enter fullscreen/.test(st0.tip), 'button label describes entering');
    assert.strictEqual(st0.active, false, 'fullscreen inactive on boot');
    assert.strictEqual(st0.fs, false, 'no fullscreen class on boot');

    await page.click('#od-fullscreen-btn');
    await page.waitForFunction(() => window.odFullscreenIsActive() && document.documentElement.classList.contains('od-fullscreen'));
    await page.waitForTimeout(80);
    const st1 = await page.evaluate(() => {
      const btn = document.getElementById('od-fullscreen-btn');
      const bar = document.getElementById('od-fs-statusbar');
      const title = document.getElementById('od-fs-title');
      const cs = bar ? getComputedStyle(bar) : null;
      const footer = document.querySelector('.site-footer');
      return {
        pressed: btn.getAttribute('aria-pressed'), label: btn.getAttribute('aria-label'),
        bodyCls: document.body.classList.contains('od-fullscreen'),
        barVisible: !!(bar && cs && cs.display !== 'none' && cs.position === 'fixed'),
        barText: bar ? bar.textContent : '',
        titleText: title ? title.textContent : '',
        titleVisible: title ? getComputedStyle(title).display !== 'none' : false,
        footerHidden: footer ? getComputedStyle(footer).display === 'none' : true
      };
    });
    assert.strictEqual(st1.pressed, 'true', 'toggle pressed in fullscreen');
    assert.ok(/Exit fullscreen/.test(st1.label) && /Esc/.test(st1.label), 'button label describes Esc exit');
    assert.strictEqual(st1.bodyCls, true, 'body fullscreen class applied');
    assert.strictEqual(st1.barVisible, true, 'status bar visible in fullscreen');
    assert.ok(/Esc/.test(st1.barText) && /Hugin OSINT/.test(st1.barText), 'status bar shows Esc hint');
    assert.ok(st1.titleVisible && /Hugin OSINT/.test(st1.titleText), 'ribbon title visible');
    assert.strictEqual(st1.footerHidden, true, 'footer hidden in fullscreen');

    // Switching tabs updates the ribbon title and status bar.
    await page.evaluate(() => { const li = document.querySelector('li[data-key="tab-gen"]'); if (li) li.click(); });
    await page.waitForTimeout(160);
    const tabInfo = await page.evaluate(() => ({
      title: document.getElementById('od-fs-title').textContent,
      status: document.getElementById('od-fs-status-tab').textContent
    }));
    assert.ok(/Dork Generator/.test(tabInfo.title) && /Dork Generator/.test(tabInfo.status), 'title/status follow active tab');

    // Esc exits fullscreen.
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !window.odFullscreenIsActive() && !document.documentElement.classList.contains('od-fullscreen'));
    const st2 = await page.evaluate(() => {
      const btn = document.getElementById('od-fullscreen-btn');
      return { pressed: btn.getAttribute('aria-pressed'), label: btn.getAttribute('aria-label') };
    });
    assert.strictEqual(st2.pressed, 'false', 'toggle unpressed after Esc');
    assert.ok(/Enter fullscreen/.test(st2.label), 'label restored after Esc');

    // Ctrl+Shift+F toggles fullscreen.
    await page.keyboard.press('Control+Shift+F');
    await page.waitForFunction(() => window.odFullscreenIsActive());
    await page.keyboard.press('Control+Shift+F');
    await page.waitForFunction(() => !window.odFullscreenIsActive());
    assert.strictEqual(await page.evaluate(() => window.odFullscreenIsActive()), false, 'Ctrl+Shift+F toggles fullscreen off');

    // An open dialog closes first on Esc; a second Esc leaves fullscreen.
    await page.click('#od-fullscreen-btn');
    await page.waitForFunction(() => window.odFullscreenIsActive());
    await page.evaluate(() => { if (window.odPalOpen) window.odPalOpen(); });
    await page.waitForTimeout(120);
    const palOpen = await page.evaluate(() => { const p = document.getElementById('od-palette'); return !!(p && !p.hidden); });
    if (palOpen) {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(140);
      assert.strictEqual(await page.evaluate(() => window.odFullscreenIsActive()), true, 'Esc closes the dialog before leaving fullscreen');
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !window.odFullscreenIsActive());
    } else {
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !window.odFullscreenIsActive());
    }

    assert.deepStrictEqual(errors, [], 'no page errors');
    console.log('ok    v9727: fullscreen toggle, Office-style shell, Esc exit, shortcut and docs');
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error('fail  v9727: ' + (e && e.stack || e)); process.exit(1); });
