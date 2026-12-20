/* v9.693: UI/UX optimization pass – compact topbar and single-row tabs,
   per-tab tool filter with expand/collapse, clearer button hierarchy,
   readable controls and larger hit targets, one heading per tab with
   dashboard statistics first, and guided empty states (My Pins, AI Agent,
   Connection Graph, Case Management). */
'use strict';
const path = require('path');
const fs = require('fs');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    UI/UX UX pass: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(3800);

  const r = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    const steps = {};
    const step = (name, ok, detail) => steps[name] = { ok: !!ok, detail: detail == null ? '' : String(detail).slice(0, 900) };
    const tab = (sel) => { const el = document.querySelector(sel); if (el) el.click(); return !!el; };
    const rect = (el) => el ? el.getBoundingClientRect() : { width: 0, height: 0, top: 0 };
    try {
      /* 1. Compact topbar, single-row tabs, slim banner. */
      const top = rect(document.querySelector('.topbar'));
      const tabsBar = document.querySelector('.main-tabs');
      /* My Pins is merged into Dashboard and hidden, so only visible tabs count. */
      const tabs = [...document.querySelectorAll('#tab-list li')].filter((li) => li.getClientRects().length);
      const tops = tabs.map((li) => Math.round(li.getBoundingClientRect().top));
      const singleRow = tops.length > 0 && tops.every((t) => Math.abs(t - tops[0]) <= 2);
      const banner = rect(document.querySelector('#generator-tab .cy-banner'));
      const logo = rect(document.getElementById('od-logo-img'));
      const compactOk = top.height <= 110 && tabsBar && rect(tabsBar).height <= 46 &&
        singleRow && tabsBar.scrollWidth <= tabsBar.clientWidth + 2 &&
        banner.height <= 42 && logo.height <= 44;
      step('compact topbar, single-row tabs and slim banner', compactOk,
        JSON.stringify({ top: Math.round(top.height), tabs: Math.round(rect(tabsBar).height), singleRow,
          scroll: [tabsBar.scrollWidth, tabsBar.clientWidth], banner: Math.round(banner.height), logo: Math.round(logo.height) }));

      const labels = tabs.map((li) => li.textContent.replace(/\s+/g, ' ').trim());
      const shortLabels = labels.some((t) => /Network/i.test(t)) && !labels.some((t) => /Network & Domain/i.test(t)) &&
        labels.some((t) => /Graph/i.test(t)) && labels.some((t) => /Cases/i.test(t));
      step('concise tab labels', shortLabels, labels.join(' | '));

      /* 2. Per-tab filter + expand/collapse. */
      const filterTabs = [...document.querySelectorAll('main.workspace > section.tab-content')]
        .filter((s) => s.querySelector(':scope > .od-tab-filter'))
        .map((s) => s.id);
      tab('li[data-key="tab-tools"]');
      await sleep(300);
      const tools = document.getElementById('tools-tab');
      const input = tools.querySelector('.od-tab-filter-input');
      const cards = [...tools.querySelectorAll('details.card')].filter((d) => !d.closest('.od-hub-panel'));
      input.value = 'hash';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await sleep(120);
      const shown = cards.filter((d) => !d.classList.contains('od-filter-hidden'));
      const countTxt = tools.querySelector('.od-tab-filter-count').textContent;
      const filterWorks = shown.length >= 1 && shown.length < cards.length && /of/i.test(countTxt) &&
        shown.every((d) => d.open !== undefined);
      tools.querySelector('[data-od-filter-act="clear"]').click();
      await sleep(100);
      tools.querySelector('[data-od-filter-act="expand"]').click();
      await sleep(80);
      const expanded = cards.every((d) => d.open === true);
      tools.querySelector('[data-od-filter-act="collapse"]').click();
      await sleep(80);
      const collapsed = cards.every((d) => d.open === false);
      step('per-tab filter with expand/collapse', filterTabs.length >= 5 && filterWorks && expanded && collapsed,
        JSON.stringify({ filterTabs: filterTabs.length, shown: shown.length, total: cards.length, countTxt, expanded, collapsed }));

      /* 3. Button hierarchy + generator copy/export menus. */
      tab('li[data-key="tab-gen"]');
      await sleep(250);
      const gen = document.getElementById('generator-tab');
      const copyMenu = document.getElementById('od-menu-copy');
      const exportMenu = document.getElementById('od-menu-export');
      const cta = gen.querySelector('.od-quick-actions .od-cta-primary');
      const buttonsInDom = ['copyDork()', 'delDorkLink()', 'copyCurl()', "exportToFile('txt')", "exportToFile('json')", 'resetForm()']
        .every((needle) => [...document.querySelectorAll('.od-quick-actions button')].some((b) => (b.getAttribute('onclick') || '').includes(needle)));
      const primaryBtn = gen.querySelector('.od-quick-actions .btn-success');
      const resetBtn = gen.querySelector('.od-quick-actions .od-btn-danger');
      const hierarchyOk = !!cta && !!copyMenu && !!exportMenu && buttonsInDom &&
        !!primaryBtn && !!resetBtn && getComputedStyle(resetBtn).color !== getComputedStyle(primaryBtn).color;
      step('button hierarchy and generator menus', hierarchyOk,
        JSON.stringify({ cta: !!cta, copyMenu: !!copyMenu, exportMenu: !!exportMenu, buttonsInDom }));

      /* 4. Readable controls + larger click targets + one heading per tab. */
      const pin = document.querySelector('.od-pin-btn');
      const inputEl = gen.querySelector('input[type="text"], input[type="search"]');
      const sizes = {
        pin: pin ? Math.round(rect(pin).width) : 0,
        inputH: inputEl ? Math.round(rect(inputEl).height) : 0
      };
      const sections = [...document.querySelectorAll('main.workspace > section.tab-content')];
      const multiH1 = sections.filter((s) => s.querySelectorAll('h1').length > 1).map((s) => s.id);
      const bannerTitleHidden = (() => {
        const t = gen.querySelector('.cy-banner .cy-title');
        if (!t) return true;
        const cs = getComputedStyle(t);
        return cs.position === 'absolute' && parseFloat(cs.width) <= 2;
      })();
      step('larger targets and single heading hierarchy',
        sizes.pin >= 32 && sizes.inputH >= 32 && multiH1.length === 0 && bannerTitleHidden,
        JSON.stringify({ sizes, multiH1, bannerTitleHidden }));

      /* 5. Dashboard opens with action-first overview + case feed; tool usage and legacy setup collapse. */
      tab('li[data-key="tab-dash"]');
      await sleep(900);
      const dash = document.getElementById('dashboard-tab');
      const bannerD = dash.querySelector(':scope > .cy-banner');
      const switchD = bannerD ? bannerD.nextElementSibling : null;
      const ov = document.getElementById('od-ov-card');
      const cf = document.getElementById('od-cf-card');
      const kpis = document.getElementById('dash-kpis');
      const statsHub = document.getElementById('od-hub-dash-stats');
      const toolsHub = document.getElementById('od-dash-tools');
      const gs = document.getElementById('od-gs-card');
      const setup = document.getElementById('od-case-card');
      const dashOk = !!switchD && switchD.classList.contains('od-dash-switch') && !!ov && ov.previousElementSibling === switchD &&
        !!ov.querySelector('#od-ov-actions') && !!ov.querySelector('#od-ov-metrics') && ov.textContent.trim().length > 0 &&
        !!cf && cf.previousElementSibling === ov && cf.textContent.trim().length > 0 &&
        !!kpis && kpis.textContent.trim().length > 0 &&
        !!statsHub && statsHub.open === false && !!toolsHub && toolsHub.open === false &&
        !!gs && !gs.closest('.od-hub') && !!setup && toolsHub.contains(setup);
      step('dashboard opens with action overview + case feed, tool usage and setup collapsed', dashOk,
        JSON.stringify({ switch: switchD && switchD.className, overview: !!ov, feed: !!cf, kpi: kpis ? kpis.textContent.trim().length : 0,
          statsOpen: statsHub ? statsHub.open : null, toolsOpen: toolsHub ? toolsHub.open : null, gsTop: !!(gs && !gs.closest('.od-hub')) }));

      /* 6. AI Agent welcome, prompt chips, real toggle switches. */
      tab('li[data-key="tab-ai"]');
      await sleep(500);
      const welcome = document.getElementById('ai-welcome');
      const chip = welcome && welcome.querySelector('[data-ai-prompt]');
      const aiInput = document.getElementById('ai-input');
      const welcomeShown = !!welcome && !welcome.hidden && rect(welcome).height > 30;
      let chipFilled = false;
      if (chip && aiInput) {
        const expected = chip.getAttribute('data-ai-prompt');
        chip.click();
        chipFilled = aiInput.value === expected && document.activeElement === aiInput;
      }
      const aiChat = document.getElementById('ai-chat');
      const probe = document.createElement('div');
      probe.textContent = 'probe';
      aiChat.appendChild(probe);
      await sleep(80);
      const hiddenWhenChat = welcome.hidden === true;
      probe.remove();
      await sleep(80);
      const shownAgain = welcome.hidden === false;
      const toggle = document.getElementById('ai-proxy');
      const toggleLabel = toggle && toggle.closest('label');
      const toggleCs = toggle ? getComputedStyle(toggle) : null;
      const toggleOk = !!toggle && !!toggleLabel && toggleLabel.classList.contains('ai-agent-check') &&
        toggleCs.appearance === 'none' && Math.round(rect(toggle).width) >= 36 && Math.round(rect(toggle).height) >= 20;
      sizes.checkbox = toggle ? Math.round(rect(toggle).width) : 0;
      step('AI Agent welcome, prompt chips and toggle switches', welcomeShown && chipFilled && hiddenWhenChat && shownAgain && toggleOk,
        JSON.stringify({ welcomeShown, chipFilled, hiddenWhenChat, shownAgain, toggleOk, toggleW: toggle ? Math.round(rect(toggle).width) : 0 }));

      /* 7. My Pins readable label + empty-state guidance. */
      tab('#tab-user-li');
      await sleep(300);
      const userTitle = document.getElementById('od-user-title').textContent.trim();
      const userTabLabel = document.querySelector('#tab-user-li').textContent.replace(/\s+/g, ' ').trim();
      const userEmpty = document.getElementById('od-user-empty');
      const userActions = userEmpty && userEmpty.parentElement.querySelectorAll('.od-empty-actions button');
      const pinsOk = /My Pins/.test(userTitle) && /My Pins/i.test(userTabLabel) && !!userEmpty && userActions && userActions.length >= 3;
      step('My Pins label and guided empty state', pinsOk,
        JSON.stringify({ userTitle, userTabLabel, actions: userActions ? userActions.length : 0 }));

      /* 8. Connection Graph empty state with actions; cards collapsed. */
      tab('li[data-er-i18n="tab"]');
      await sleep(700);
      const graph = document.getElementById('er-graph');
      const empty = graph && graph.querySelector('.er-empty');
      const graphBtns = empty ? [...empty.querySelectorAll('.od-empty-actions button')] : [];
      const extractCard = document.getElementById('od-graph-extract-card');
      const nodeName = document.getElementById('er-node-name');
      let addFocus = false;
      if (graphBtns.length) { graphBtns[0].click(); addFocus = document.activeElement === nodeName; }
      const graphOk = !!empty && graphBtns.length >= 2 && addFocus && extractCard && extractCard.open === false;
      step('Connection Graph empty state guidance', graphOk,
        JSON.stringify({ buttons: graphBtns.length, addFocus, extractOpen: extractCard ? extractCard.open : null }));

      /* 9. Case Management empty state hides case-only context. */
      tab('li[data-case-tab]');
      await sleep(600);
      const caseTab = document.getElementById('case-tab');
      const hcCount = parseInt((document.getElementById('hc-count') || {}).textContent || '0', 10);
      const investBar = document.getElementById('od-invest-bar');
      const stepsEl = document.querySelector('.od-case-steps');
      const heroKicker = document.querySelector('.hc-hero .hc-kicker');
      const kickerHidden = heroKicker && getComputedStyle(heroKicker).display === 'none';
      const caseOk = hcCount === 0 ? (caseTab.classList.contains('od-no-case') &&
        (!investBar || getComputedStyle(investBar).display === 'none') && !!stepsEl && !!kickerHidden) : true;
      step('Case Management empty state hides case context', caseOk,
        JSON.stringify({ hcCount, noCaseClass: caseTab.classList.contains('od-no-case'),
          investDisplay: investBar ? getComputedStyle(investBar).display : null, steps: !!stepsEl, kickerHidden: !!kickerHidden }));

      /* 10. Version and changelog. */
      const ver = (document.querySelector('meta[name="version"]') || {}).content;
      step('version 9.693+', ver === '9.693' || ver === '9.694' || ver === '9.695' || ver === '9.696' || ver === '9.697' || ver === '9.698' || ver === '9.699' || ver === '9.700' || ver === '9.701' || ver === '9.702' || ver === '9.703' || ver === '9.704' || ver === '9.705' || ver === '9.706' || ver === '9.707' || ver === '9.708' || ver === '9.709' || ver === '9.710' || ver === '9.711' || ver === '9.712' || ver === '9.713' || ver === '9.714' || ver === '9.715' || ver === '9.716' || ver === '9.717' || ver === '9.718' || ver === '9.719' || ver === '9.720' || ver === '9.721' || ver === '9.722', ver);
    } catch (e) {
      step('exception', false, (e && e.stack) || e);
    }
    return { steps };
  });

  await browser.close();

  const txt = fs.readFileSync(path.join(__dirname, '..', 'Hugin_features_EN.txt'), 'utf8');
  const changelogOk = /"v":"9\.693"/.test(fs.readFileSync(FILE, 'utf8')) || /"v":"9\.694"/.test(fs.readFileSync(FILE, 'utf8')) || /"v":"9\.695"/.test(fs.readFileSync(FILE, 'utf8'));
  const pdfTxtOk = (txt.includes('(v9.693)') || txt.includes('(v9.694)') || txt.includes('(v9.695)') || txt.includes('(v9.696)')) && /22\. UI\/UX Optimizations/.test(txt);
  r.steps['release docs and changelog'] = { ok: changelogOk && pdfTxtOk, detail: JSON.stringify({ changelogOk, pdfTxtOk }) };

  const failed = Object.entries(r.steps).filter(([, v]) => !v.ok);
  if (failed.length || pageErrors.length) {
    console.error('fail  UI/UX pass: ' + JSON.stringify({ failed, pageErrors: pageErrors.slice(0, 3) }, null, 1));
    process.exit(1);
  }
  console.log('ok    UI/UX pass: compact topbar/tabs/banner, tab filter, button hierarchy, targets, dashboard order and empty states');
})().catch((e) => { console.error(e); process.exit(1); });
