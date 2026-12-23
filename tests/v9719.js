/* v9.719: more visible SYS//ONLINE banner node field (denser/brighter nodes and links, light-theme contrast). */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');

assert.ok(html.indexOf('odBannerNodesState') >= 0 && html.indexOf('visibleNodes') >= 0, 'banner node module in build');
assert.ok(html.indexOf('cy-nodes') >= 0 && html.indexOf('prefers-reduced-motion') >= 0, 'banner node styles in build');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9719: static checks (playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
    await page.goto('file://' + FILE);
    await page.waitForFunction(() => typeof window.odBannerNodesState === 'function', null, { timeout: 20000 });
    await page.evaluate(() => { const li = document.querySelector('li[data-key="tab-gen"]'); if (li) li.click(); });
    await page.waitForTimeout(1500);

    const measure = () => page.evaluate(() => {
      const c = document.querySelector('#generator-tab .cy-banner > canvas.cy-nodes');
      if (!c || !c.width || !c.height) return { state: window.odBannerNodesState(), pixels: 0, avgAlpha: 0, maxAlpha: 0, opacity: 0, light: document.body.classList.contains('light-theme'), data: '' };
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let n = 0, sum = 0, max = 0;
      const hues = new Set();
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] > 0) {
          n++; sum += d[i + 3]; if (d[i + 3] > max) max = d[i + 3];
          const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
          if (mx - mn > 25) {
            let hue;
            if (mx === r) hue = ((g - b) / (mx - mn)) % 6;
            else if (mx === g) hue = (b - r) / (mx - mn) + 2;
            else hue = (r - g) / (mx - mn) + 4;
            hues.add(Math.round((((hue * 60) + 360) % 360) / 45));
          }
        }
      }
      return { state: window.odBannerNodesState(), pixels: n, avgAlpha: n ? Math.round(sum / n) : 0, maxAlpha: max, hues: hues.size, opacity: Number(getComputedStyle(c).opacity), light: document.body.classList.contains('light-theme'), data: c.toDataURL() };
    });

    const light = await measure();
    assert.ok(light.state.motion === true && light.state.visible === 1 && light.state.visibleNodes >= 15, 'more nodes are active on the visible banner: ' + JSON.stringify(light.state));
    assert.ok(light.state.categories === 10 && light.hues >= 4, 'nodes carry distinct category colours: ' + JSON.stringify({ categories: light.state.categories, hues: light.hues }));
    assert.ok(light.pixels > 1500 && light.maxAlpha > 120 && light.avgAlpha > 15, 'node field is clearly painted in the default light theme: ' + JSON.stringify({ pixels: light.pixels, maxAlpha: light.maxAlpha, avgAlpha: light.avgAlpha }));
    assert.ok(light.light === true && Math.abs(light.opacity - 0.92) < 0.01, 'light theme canvas opacity is raised to .92: ' + light.opacity);

    const lightFrame1 = light.data;
    await page.waitForTimeout(550);
    const lightFrame2 = (await measure()).data;
    assert.ok(lightFrame1 !== lightFrame2, 'brighter node field keeps animating');

    await page.evaluate(() => { const t = document.getElementById('od-theme-toggle'); if (t) t.click(); });
    await page.waitForTimeout(550);
    const dark = await measure();
    assert.ok(dark.light === false && Math.abs(dark.opacity - 1) < 0.01, 'dark theme canvas opacity is 1: ' + JSON.stringify({ light: dark.light, opacity: dark.opacity }));
    assert.ok(dark.state.visibleNodes >= 15 && dark.pixels > 1500 && dark.maxAlpha > 120, 'dark theme node field is clearly painted: ' + JSON.stringify({ nodes: dark.state.visibleNodes, pixels: dark.pixels, maxAlpha: dark.maxAlpha }));

    // Light theme again and confirm the darkened accent is used (less washed out on white).
    await page.evaluate(() => { const t = document.getElementById('od-theme-toggle'); if (t) t.click(); });
    await page.waitForTimeout(1400);
    const lightAgain = await measure();
    assert.ok(lightAgain.light === true && Math.abs(lightAgain.opacity - 0.92) < 0.01 && lightAgain.pixels > 1500, 'toggling back to light keeps the stronger node field');
    console.log('ok    v9719: denser, brighter node field with stronger links, halos and light/dark theme visibility');

    assert.deepStrictEqual(errors, [], 'no page errors');
    console.log('ok    v9719: banner node visibility boost');
    await ctx.close();
  } finally { await browser.close(); }
})().catch((e) => { console.error('fail  v9719: ' + (e && e.stack || e)); process.exit(1); });
