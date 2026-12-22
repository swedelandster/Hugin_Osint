/* v9.718: drifting node field in the SYS//ONLINE banner, with reduced-motion support. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');

assert.ok(html.indexOf('id="hugin-banner-nodes"') >= 0 && html.indexOf('odBannerNodesState') >= 0, 'banner node module in build');
assert.ok(html.indexOf('cy-nodes') >= 0 && html.indexOf('prefers-reduced-motion') >= 0, 'banner node styles and reduced-motion rule in build');
assert.ok(html.indexOf('cy-nodes') >= 0 && html.indexOf('SYS//') >= 0, 'canvas class and SYS// status text present');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9718: static checks (playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    /* ---------- normal motion context ---------- */
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
    await page.goto('file://' + FILE);
    await page.waitForFunction(() => typeof window.odBannerNodesState === 'function', null, { timeout: 20000 });
    await page.evaluate(() => { const li = document.querySelector('li[data-key="tab-gen"]'); if (li) li.click(); });
    await page.waitForTimeout(400);
    await page.waitForTimeout(1400);

    const initial = await page.evaluate(() => {
      const banners = [...document.querySelectorAll('.cy-banner')];
      const canvases = [...document.querySelectorAll('.cy-banner > canvas.cy-nodes')];
      const genBanner = document.querySelector('#generator-tab .cy-banner');
      const genCanvas = genBanner ? genBanner.querySelector(':scope > canvas.cy-nodes') : null;
      const tt = genBanner ? genBanner.querySelector('.cy-tt') : null;
      let alphaPixels = 0;
      if (genCanvas && genCanvas.width && genCanvas.height) {
        try {
          const data = genCanvas.getContext('2d').getImageData(0, 0, genCanvas.width, genCanvas.height).data;
          for (let i = 3; i < data.length; i += 4) if (data[i] > 0) alphaPixels++;
        } catch (e) { alphaPixels = -1; }
      }
      const cs = genCanvas ? getComputedStyle(genCanvas) : null;
      return {
        state: window.odBannerNodesState(),
        banners: banners.length, canvases: canvases.length,
        allAriaHidden: canvases.every((c) => c.getAttribute('aria-hidden') === 'true'),
        allBeforeKick: canvases.every((c) => c.nextElementSibling && c.nextElementSibling.classList.contains('cy-tt')),
        gen: genCanvas ? {
          w: genCanvas.width, h: genCanvas.height, rectW: Math.round(genCanvas.getBoundingClientRect().width), rectH: Math.round(genCanvas.getBoundingClientRect().height),
          pointer: cs.pointerEvents, z: cs.zIndex, pos: cs.position, alphaPixels: alphaPixels, data: genCanvas.toDataURL()
        } : null,
        tt: tt ? { z: getComputedStyle(tt).zIndex, text: (genBanner.querySelector('.cy-kick') || {}).textContent || '' } : null,
        otherDrawn: [...document.querySelectorAll('.cy-banner')].filter((b) => !b.closest('#generator-tab')).some((b) => { const c = b.querySelector(':scope > canvas.cy-nodes'); return c && c.width > 0 && c.height > 0 && c.toDataURL().length > 500; })
      };
    });
    assert.strictEqual(initial.banners, 13, '13 tab banners present');
    assert.strictEqual(initial.canvases, initial.banners, 'one node canvas per banner');
    assert.ok(initial.allAriaHidden && initial.allBeforeKick, 'all canvases are decorative, aria-hidden and placed behind the banner content');
    assert.ok(initial.state.motion === true && initial.state.total === initial.banners && initial.state.visible === 1, 'normal motion context animates exactly the visible banner: ' + JSON.stringify(initial.state));
    assert.ok(initial.gen && initial.gen.w > 600 && initial.gen.h > 20 && initial.gen.rectW > 600 && initial.gen.rectH >= 30, 'active generator canvas has banner dimensions: ' + JSON.stringify(initial.gen && { w: initial.gen.w, h: initial.gen.h, rw: initial.gen.rectW, rh: initial.gen.rectH }));
    assert.ok(initial.gen.pointer === 'none' && initial.gen.pos === 'absolute' && initial.gen.z === '0', 'canvas is absolutely positioned, non-interactive and behind content');
    assert.ok(initial.gen.alphaPixels > 20, 'canvas has painted node/line pixels: ' + initial.gen.alphaPixels);
    assert.ok(initial.tt && initial.tt.z === '1' && /SYS\/\/\s*ONLINE/.test(initial.tt.text.replace(/\s+/g, ' ').trim()), 'SYS//ONLINE text stays above the canvas: ' + JSON.stringify(initial.tt));
    assert.ok(initial.gen.data.length > 1500, 'initial canvas frame has visible content');
    assert.ok(initial.otherDrawn === false, 'hidden tab banners are not drawn');

    const frame1 = await page.evaluate(() => document.querySelector('#generator-tab .cy-banner > canvas.cy-nodes').toDataURL());
    await page.waitForTimeout(650);
    const frame2 = await page.evaluate(() => document.querySelector('#generator-tab .cy-banner > canvas.cy-nodes').toDataURL());
    assert.ok(frame1 !== frame2, 'generator banner nodes move between frames');

    await page.evaluate(() => document.querySelector('li[data-key="tab-geo"]').click());
    await page.waitForTimeout(650);
    const geo1 = await page.evaluate(() => { const c = document.querySelector('#geo-tab .cy-banner > canvas.cy-nodes'); return { state: window.odBannerNodesState(), data: c ? c.toDataURL() : '', w: c ? c.width : 0, h: c ? c.height : 0 }; });
    await page.waitForTimeout(550);
    const geo2 = await page.evaluate(() => { const c = document.querySelector('#geo-tab .cy-banner > canvas.cy-nodes'); return c ? c.toDataURL() : ''; });
    assert.ok(geo1.state.visible === 1 && geo1.w > 300 && geo1.h > 20 && geo1.data !== geo2, 'switching tabs animates the visible Geo banner and keeps only one visible animation');
    assert.deepStrictEqual(errors, [], 'no page errors in normal motion context');
    await ctx.close();
    console.log('ok    v9718: normal motion draws drifting nodes and links behind SYS//ONLINE and animates the visible tab banner');

    /* ---------- reduced-motion context + dynamic preference change ---------- */
    const rctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const rpage = await rctx.newPage();
    const rErrors = [];
    rpage.on('pageerror', (e) => rErrors.push(String(e && e.message || e)));
    await rpage.goto('file://' + FILE);
    await rpage.waitForFunction(() => typeof window.odBannerNodesState === 'function', null, { timeout: 20000 });
    await rpage.waitForTimeout(900);
    const reduced = await rpage.evaluate(() => {
      const c = document.querySelector('#generator-tab .cy-banner > canvas.cy-nodes');
      return { state: window.odBannerNodesState(), canvases: document.querySelectorAll('.cy-nodes').length, banners: document.querySelectorAll('.cy-banner').length, kick: (document.querySelector('#generator-tab .cy-kick') || {}).textContent || '', display: c ? getComputedStyle(c).display : null };
    });
    assert.ok(reduced.banners === 13 && reduced.canvases === 0 && reduced.state.motion === false && reduced.state.total === 0 && reduced.state.reduced === true, 'prefers-reduced-motion skips canvases and animation entirely: ' + JSON.stringify(reduced));
    assert.ok(/SYS\/\/\s*ONLINE/.test(reduced.kick.replace(/\s+/g, ' ').trim()), 'SYS//ONLINE text still present without animation');

    await rpage.emulateMedia({ reducedMotion: 'no-preference' });
    await rpage.evaluate(() => { const li = document.querySelector('li[data-key="tab-gen"]'); if (li) li.click(); });
    await rpage.waitForTimeout(700);
    const enabled = await rpage.evaluate(() => ({ state: window.odBannerNodesState(), canvases: document.querySelectorAll('.cy-nodes').length, data: (() => { const c = document.querySelector('#generator-tab .cy-banner > canvas.cy-nodes'); return c ? c.toDataURL().length : 0; })() }));
    assert.ok(enabled.state.motion === true && enabled.canvases === 13 && enabled.data > 1500, 'changing preference to no-preference enables the banner animation: ' + JSON.stringify(enabled));

    await rpage.emulateMedia({ reducedMotion: 'reduce' });
    await rpage.waitForTimeout(700);
    const disabled = await rpage.evaluate(() => ({ state: window.odBannerNodesState(), canvases: document.querySelectorAll('.cy-nodes').length }));
    assert.ok(disabled.state.motion === false && disabled.canvases === 0, 'changing preference back to reduce removes the canvases: ' + JSON.stringify(disabled));
    assert.deepStrictEqual(rErrors, [], 'no page errors in reduced-motion context');
    await rctx.close();
    console.log('ok    v9718: prefers-reduced-motion disables the node field and dynamic preference changes are respected');
    console.log('ok    v9718: SYS//ONLINE banner node animation');
  } finally { await browser.close(); }
})().catch((e) => { console.error('fail  v9718: ' + (e && e.stack || e)); process.exit(1); });
