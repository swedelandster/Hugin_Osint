#!/usr/bin/env node
/* v9.519: mobile layout, keyboard/ARIA basics and PWA assets. */
'use strict';
const path = require('path');
const fs = require('fs');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  const pwa = {
    manifest: fs.existsSync(path.join(__dirname, '..', 'manifest.webmanifest')),
    sw: fs.existsSync(path.join(__dirname, '..', 'sw.js')),
    icon192: fs.existsSync(path.join(__dirname, '..', 'icon-192.png')),
    icon512: fs.existsSync(path.join(__dirname, '..', 'icon-512.png'))
  };
  const shell = fs.existsSync(path.join(__dirname, '..', 'src', 'shell.html')) ? fs.readFileSync(path.join(__dirname, '..', 'src', 'shell.html'), 'utf8') : '';
  const linkOk = /rel="manifest"/.test(shell) || (fs.existsSync(FILE) && /rel="manifest"/.test(fs.readFileSync(FILE, 'utf8')));
  const swOk = pwa.sw && /hugin-v/.test(fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8'));
  if (!(pwa.manifest && swOk && pwa.icon192 && pwa.icon512 && linkOk)) { console.error('fail  PWA assets/link missing: ' + JSON.stringify({ pwa, linkOk })); process.exit(1); }

  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('mobile/a11y test skipped (playwright not installed)'); return; }
  if (!fs.existsSync(FILE)) { console.error('Hugin.html missing – run npm run build'); process.exit(1); }
  let browser;
  try { browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] }); }
  catch (e) { console.log('mobile/a11y test skipped (chromium unavailable)'); return; }
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(2600);
  await page.addStyleTag({ content: '#od-bootscreen{display:none!important}' });
  const r = await page.evaluate(async () => {
    const boot = document.getElementById('od-bootscreen'); if (boot) boot.remove();
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));
    const out = { ok: true, notes: [] };
    const fail = (m) => { out.ok = false; out.notes.push(m); };
    if (document.documentElement.scrollWidth > innerWidth + 1) fail('horizontal overflow at start');
    const tabs = document.getElementById('tab-list');
    if (!tabs || tabs.scrollWidth <= tabs.clientWidth) fail('tab bar is not horizontally scrollable');
    if (!Array.from(tabs.querySelectorAll('li')).every((li) => li.getAttribute('role') === 'tab')) fail('tabs missing role=tab');
    const skip = document.querySelector('.skip-link');
    if (!skip) fail('skip link missing');
    else { skip.focus(); await wait(250); if (skip.getBoundingClientRect().top < 0) fail('skip link does not appear on focus'); }
    const geo = Array.from(tabs.querySelectorAll('li')).find((x) => /geo-tab/.test(x.getAttribute('onclick') || ''));
    if (!geo) fail('geo tab missing');
    else { geo.focus(); geo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await wait(350); if (!document.getElementById('geo-tab').classList.contains('active')) fail('Enter does not activate tab'); if (geo.getAttribute('aria-selected') !== 'true') fail('aria-selected not set'); }
    document.querySelector('li[data-key="tab-ai"]').click(); await wait(900);
    if (document.getElementById('ai-tab').getBoundingClientRect().width < 200) fail('AI tab not visible');
    if (document.documentElement.scrollWidth > innerWidth + 1) fail('horizontal overflow on AI tab');

    /* v9.698: header actions must sit on their own row under the tabs, never on top of them. */
    const act = document.querySelector('.od-head-bottom-actions').getBoundingClientRect();
    const tabsBox = tabs.getBoundingClientRect();
    if (act.top < tabsBox.bottom - 1) fail('header actions overlap the tab strip');

    /* Search-engine header wraps instead of collapsing the label to ~1px. */
    const genTab = document.querySelector('li[data-key="tab-gen"]');
    if (genTab) genTab.click();
    await wait(350);
    const engHead = document.querySelector('.eng-collapse-head');
    const engToggle = document.querySelector('.eng-collapse-toggle');
    const engRight = document.querySelector('.eng-head-right');
    if (engHead && engToggle && engRight) {
      const tr = engToggle.getBoundingClientRect(), rr = engRight.getBoundingClientRect();
      if (rr.top < tr.bottom - 1) fail('search-engine header controls overlap the label');
      if (engToggle.getBoundingClientRect().width < 150) fail('search-engine label collapsed');
      if (engHead.scrollWidth > engHead.clientWidth + 1) fail('search-engine header overflows');
    }

    /* Opening Dashboard must not show internal setup diagnostics as a toast. */
    const dashTab = document.querySelector('li[data-key="tab-dash"]');
    if (dashTab) dashTab.click();
    await wait(900);
    const diagToast = [...document.querySelectorAll('.od-toast')].some((t) => /Setup:|focus was stolen|Opsætning:/.test(t.textContent || ''));
    if (diagToast) fail('internal setup diagnostic toast leaked on Dashboard open');
    return out;
  });

  /* Narrow phone (320 px): workflow cards must stay inside the tab column. */
  await page.setViewportSize({ width: 320, height: 844 });
  await page.waitForTimeout(300);
  const narrow = await page.evaluate(async () => {
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));
    const caseTab = document.querySelector('li[data-case-tab]');
    if (caseTab) caseTab.click();
    await wait(500);
    document.querySelectorAll('#case-tab details.card').forEach((d) => { d.open = true; });
    await wait(250);
    const card = document.getElementById('od-pb-card');
    const root = document.getElementById('case-tab');
    const c = card ? card.getBoundingClientRect() : { right: 0 };
    const r = root ? root.getBoundingClientRect() : { right: 0 };
    return { overflow: c.right > r.right + 1, docOverflow: document.documentElement.scrollWidth > innerWidth + 1 };
  });
  if (narrow.overflow) { r.ok = false; r.notes.push('workflow card overflows at 320px'); }
  if (narrow.docOverflow) { r.ok = false; r.notes.push('horizontal overflow at 320px on Cases'); }
  if (errors.length) { r.ok = false; r.notes.push('page errors: ' + errors.join(' | ')); }
  await browser.close();
  if (!r.ok) { console.error('fail  mobile/a11y ' + r.notes.join(' | ')); process.exit(1); }
  console.log('ok    mobile layout, keyboard/ARIA and PWA assets');
})().catch((e) => { console.error(e); process.exit(1); });
