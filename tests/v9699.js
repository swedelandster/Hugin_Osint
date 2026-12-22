/* v9.699: Batch enrichment of graph entities. */
'use strict';
const path = require('path');
const fs = require('fs');
const FILE = path.join(__dirname, '..', 'Hugin.html');
const SEED = [
  { type: 'other', value: '8.8.8.8' },
  { type: 'ip', value: '1.1.1.1' },
  { type: 'ip', value: '9.9.9.9' },
  { type: 'ip', value: '4.2.2.2' },
  { type: 'ip', value: '7.7.7.7' },
  { type: 'ip', value: '192.168.1.5' },
  { type: 'ip', value: '198.51.100.24' },
  { type: 'ip', value: '100.64.0.7' },
  { type: 'ip', value: '224.0.0.1' },
  { type: 'ip', value: '999.1.1.1' },
  { type: 'ip', value: '2001:db8::1' },
  { type: 'ip', value: 'fe80::1' },
  { type: 'other', value: 'example.com' },
  { type: 'domain', value: 'partial.example.org' },
  { type: 'domain', value: 'portal.example.test' },
  { type: 'domain', value: 'foo.invalid' },
  { type: 'domain', value: 'bad domain' },
  { type: 'other', value: 'ops@northwind.org' },
  { type: 'email', value: 'admin@reserved.example' },
  { type: 'org', value: 'Northwind Maritime Ltd' },
  { type: 'org', value: '529900T8BM49AURSDO55' },
  { type: 'org', value: 'Unknown Org' },
  { type: 'person', value: 'Jane Doe' },
  { type: 'other', value: 'CVE-2026-1234' },
  { type: 'other', value: 'd41d8cd98f00b204e9800998ecf8427e' }
];

function installMock() {
  window.__calls = [];
  window.__inflight = 0;
  window.__maxInflight = 0;
  function delay(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function J(status, obj) {
    return delay(35).then(function () {
      return {
        ok: status >= 200 && status < 400,
        status: status,
        json: async function () { return obj; }
      };
    });
  }
  window.odFetch = async function (url) {
    window.__calls.push(url);
    window.__inflight++;
    if (window.__inflight > window.__maxInflight) window.__maxInflight = window.__inflight;
    try {
      var u = new URL(url);
      var h = u.hostname, p = u.pathname;
      if (h === 'ipwho.is') {
        var ip = decodeURIComponent(p.slice(1));
        if (ip === '8.8.8.8') return await J(200, { success: true, city: 'Mountain View', region: 'California', country: 'United States', country_code: 'US', connection: { asn: 15169, isp: 'Google LLC' } });
        if (ip === '1.1.1.1') return await J(200, { success: true, city: 'Sydney', country: 'Australia', country_code: 'AU', connection: { asn: 13335, isp: 'Cloudflare, Inc.' } });
        if (ip === '9.9.9.9') return await J(200, { success: true, city: 'Berkeley', country: 'United States', country_code: 'US', connection: { asn: 19281, isp: 'Quad9' } });
        if (ip === '4.2.2.2') return await J(200, { success: true });
        return await J(500, {});
      }
      if (h === 'internetdb.shodan.io') {
        var ip2 = decodeURIComponent(p.slice(1));
        if (ip2 === '8.8.8.8') return await J(200, { ports: [53, 443], hostnames: ['dns.google'], tags: ['cloud'], vulns: [] });
        if (ip2 === '1.1.1.1') return await J(404, {});
        if (ip2 === '9.9.9.9') return await J(500, {});
        if (ip2 === '4.2.2.2') return await J(404, {});
        return await J(500, {});
      }
      if (h === 'rdap.org') {
        if (p === '/domain/example.com') return await J(200, {
          status: ['client transfer prohibited'],
          events: [{ eventAction: 'registration', eventDate: '1995-08-14T04:00:00Z' }],
          entities: [{ roles: ['registrar'], vcardArray: ['vcard', [['fn', {}, 'text', 'RESERVED-Internet Assigned Numbers Authority']]] }],
          nameservers: [{ ldhName: 'A.IANA-SERVERS.NET.' }]
        });
        return await J(500, {});
      }
      if (h === 'dns.google' || h === 'cloudflare-dns.com') {
        var name = u.searchParams.get('name'), type = u.searchParams.get('type');
        if (name === '_dmarc.northwind.org' && type === 'TXT' && h === 'dns.google') return await J(500, {});
        if (h === 'dns.google' || h === 'cloudflare-dns.com') {
          if (name === 'example.com' && type === 'A') return await J(200, { Answer: [{ type: 1, data: '93.184.216.34' }] });
          if (name === 'example.com' && type === 'MX') return await J(200, { Answer: [{ type: 15, data: '10 mail.example.com.' }] });
          if (name === 'example.com' && type === 'TXT') return await J(200, { Answer: [{ type: 16, data: '"v=spf1 -all"' }] });
          if (name === 'partial.example.org' && type === 'A') return await J(200, { Answer: [{ type: 1, data: '203.0.113.10' }] });
          if (name === 'northwind.org' && type === 'MX') return await J(200, { Answer: [{ type: 15, data: '10 mx.northwind.org.' }] });
          if (name === 'northwind.org' && type === 'TXT') return await J(200, { Answer: [{ type: 16, data: '"v=spf1 mx -all"' }] });
          if (name === '_dmarc.northwind.org' && type === 'TXT') return await J(200, { Answer: [{ type: 16, data: '"v=DMARC1; p=reject"' }] });
          return await J(200, { Answer: [] });
        }
      }
      if (h === 'api.gleif.org') {
        var rec = { id: 'ABCDEF1234567890ABCD', attributes: { lei: 'ABCDEF1234567890ABCD', entity: { legalName: { name: 'Northwind Maritime Ltd' }, jurisdiction: 'NO', legalAddress: { country: 'NO' }, status: 'ACTIVE' }, registration: { status: 'LAPSED' } } };
        var rec2 = { id: '529900T8BM49AURSDO55', attributes: { lei: '529900T8BM49AURSDO55', entity: { legalName: { name: 'Northwind LEI Entity AS' }, jurisdiction: 'NO', legalAddress: { country: 'NO' }, status: 'ACTIVE' }, registration: { status: 'ISSUED' } } };
        if (p.indexOf('/lei-records/529900T8BM49AURSDO55') >= 0) return await J(200, { data: rec2 });
        if (decodeURIComponent(url).indexOf('Northwind') >= 0) return await J(200, { data: [rec] });
        return await J(200, { data: [] });
      }
      return await J(404, {});
    } finally {
      window.__inflight--;
    }
  };
}

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    Batch enrichment: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('dork_engine_lang', 'en');
      localStorage.setItem('dork_engine_lang_manual', '1');
    } catch (e) {}
  });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e && e.message || e)));
  await page.goto('file://' + FILE);
  await page.waitForFunction(() => typeof window.huginEREnrichOpen === 'function' && typeof window.huginERAddNodes === 'function' && typeof window.odThemeApply === 'function', null, { timeout: 20000 });
  await page.addStyleTag({ content: '#od-bootscreen{display:none!important}' });
  await page.waitForTimeout(250);

  const steps = {};
  const step = (name, ok, detail) => { steps[name] = { ok: !!ok, detail: detail == null ? '' : String(detail).slice(0, 1500) }; };

  try {
    /* 1. Toolbar button on the Graph tab is present, visible and English. */
    await page.evaluate(() => { var li = document.querySelector('li[onclick*="er-map-tab"]'); if (li) li.click(); });
    await page.waitForTimeout(250);
    const toolbar = await page.evaluate(() => {
      const b = document.getElementById('er-enrich-btn');
      if (!b) return { exists: false };
      const r = b.getBoundingClientRect();
      const parent = b.parentElement;
      return {
        exists: true, text: b.textContent.trim(), title: b.getAttribute('title') || b.getAttribute('data-tip') || '', onclick: b.getAttribute('onclick') || '',
        visible: r.width > 0 && r.height > 0 && r.left >= 0 && r.right <= innerWidth,
        nearIp: !!parent.querySelector('button[onclick="huginERAnalyzeIPs()"]'),
        inGraphTab: !!b.closest('#er-map-tab')
      };
    });
    step('graph toolbar Batch enrich button', toolbar.exists && toolbar.text === 'Batch enrich' && /huginEREnrichOpen/.test(toolbar.onclick) && /key-free/i.test(toolbar.title) && toolbar.visible && toolbar.nearIp && toolbar.inGraphTab, JSON.stringify(toolbar));

    /* 2. Empty graph modal state, ARIA, focus and Escape close. */
    await page.click('#er-enrich-btn');
    await page.waitForTimeout(100);
    const empty = await page.evaluate(() => {
      const ov = document.getElementById('er-enrich-overlay'), box = ov.querySelector('.er-enrich-box');
      return {
        open: ov.classList.contains('er-enrich-open'), display: getComputedStyle(ov).display,
        role: box.getAttribute('role'), modal: box.getAttribute('aria-modal'), labelled: box.getAttribute('aria-labelledby'),
        title: (document.getElementById('er-enrich-title') || {}).textContent || '',
        focusIn: box.contains(document.activeElement),
        listText: (document.querySelector('#er-enrich-list .er-enrich-empty') || {}).textContent || '',
        count: (document.getElementById('er-enrich-count') || {}).textContent || '',
        runDisabled: document.getElementById('er-enrich-run').disabled
      };
    });
    step('empty modal shows empty state and ARIA dialog', empty.open && empty.display === 'flex' && empty.role === 'dialog' && empty.modal === 'true' && empty.labelled === 'er-enrich-title' && empty.title === 'Batch enrich entities' && empty.focusIn && /No entities in the graph yet/.test(empty.listText) && empty.count === 'No entities' && empty.runDisabled, JSON.stringify(empty));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(60);
    const escClosed = await page.evaluate(() => !document.getElementById('er-enrich-overlay').classList.contains('er-enrich-open'));
    step('Escape closes enrichment modal', escClosed, String(escClosed));

    /* 3. Seed 25 entities, add existing note/stale enrichment and extra types, reload. */
    const seeded = await page.evaluate((items) => window.huginERAddNodes(items), SEED);
    await page.evaluate(() => {
      const key = Object.keys(localStorage).find((k) => /entity_graph/i.test(k)) || 'hugin_entity_graph_v1';
      const g = JSON.parse(localStorage.getItem(key));
      const n = g.nodes.find((x) => x.name === '8.8.8.8');
      if (n) n.notes = 'Existing context line\n[Enrichment 2025-01-01] stale old summary';
      localStorage.setItem(key, JSON.stringify(g));
    });
    await page.waitForTimeout(150);
    const preReload = await page.evaluate(() => (localStorage.getItem('hugin_entity_graph_v1') || '').length);
    if (!preReload) throw new Error('graph seed missing before reload');
    await page.reload();
    await page.waitForFunction(() => typeof window.huginEREnrichOpen === 'function' && typeof window.huginERAddNodes === 'function', null, { timeout: 20000 });
    await page.addStyleTag({ content: '#od-bootscreen{display:none!important}' });
    await page.waitForTimeout(250);
    await page.evaluate(() => { if (typeof window.huginERReload === 'function') window.huginERReload(); });
    await page.waitForFunction(() => { var el = document.getElementById('er-node-count'); return el && el.textContent.trim() === '25'; }, null, { timeout: 20000 });
    await page.evaluate(() => { var li = document.querySelector('li[onclick*="er-map-tab"]'); if (li) li.click(); });
    await page.waitForTimeout(200);

    /* 4. Classification, hints, selection controls and persistence across reopen. */
    await page.click('#er-enrich-btn');
    await page.waitForTimeout(100);
    const listInfo = await page.evaluate(() => {
      const list = document.getElementById('er-enrich-list');
      const items = [...list.querySelectorAll('.er-enrich-item')];
      const by = (name) => {
        const el = items.find((x) => x.querySelector('.er-enrich-name').textContent === name);
        if (!el) return null;
        const cb = el.querySelector('input[data-er-enrich-node]');
        return { kind: el.querySelector('.er-enrich-kind').textContent, hint: el.querySelector('.er-enrich-hint').textContent, checked: cb && cb.checked, id: cb && cb.getAttribute('data-er-enrich-node'), dot: el.querySelector('.er-dot').className };
      };
      return {
        count: items.length, summary: (document.getElementById('er-enrich-count') || {}).textContent || '',
        runDisabled: document.getElementById('er-enrich-run').disabled, focus: document.activeElement.id,
        ip: by('8.8.8.8'), priv: by('192.168.1.5'), dom: by('example.com'), resDom: by('portal.example.test'),
        email: by('ops@northwind.org'), resEmail: by('admin@reserved.example'), org: by('Northwind Maritime Ltd'), person: by('Jane Doe'), cve: by('CVE-2026-1234'),
        kinds: { d1: window.huginEREnrichKind('example.com'), e2: window.huginEREnrichKind('ops@northwind.org'), o3: window.huginEREnrichKind({ name: 'Jane Doe', type: 'person' }) },
        selected: items.filter((x) => x.querySelector('input').checked).length
      };
    });
    step('lists 25 entities with kinds and hints', seeded.added === 25 && seeded.total === 25 && listInfo.count === 25 && listInfo.selected === 25 && listInfo.summary === '25 of 25 selected' && !listInfo.runDisabled && listInfo.focus === 'er-enrich-run' &&
      listInfo.ip && listInfo.ip.kind === 'IP' && listInfo.ip.hint === 'geo + InternetDB' && listInfo.ip.dot.indexOf('ip') >= 0 &&
      listInfo.priv.kind === 'IP' && listInfo.priv.hint === 'reserved · local' &&
      listInfo.dom.kind === 'Domain' && listInfo.dom.hint === 'RDAP + DNS' &&
      listInfo.resDom.kind === 'Domain' && listInfo.resDom.hint === 'reserved · local' &&
      listInfo.email.kind === 'Email' && listInfo.email.hint === 'MX + SPF/DMARC' &&
      listInfo.resEmail.kind === 'Email' && listInfo.resEmail.hint === 'reserved · local' &&
      listInfo.org.kind === 'Organisation' && listInfo.org.hint === 'GLEIF LEI' &&
      listInfo.person.kind === 'Person' && listInfo.person.hint === 'local only' &&
      listInfo.cve.kind === 'Other' && listInfo.cve.hint === 'local only' &&
      listInfo.kinds.d1 === 'domain' && listInfo.kinds.e2 === 'email' && listInfo.kinds.o3 === 'person', JSON.stringify({ seeded, listInfo }));

    const selState = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const ov = document.getElementById('er-enrich-overlay');
      const first = ov.querySelector('input[data-er-enrich-node]');
      first.click();
      await wait(50);
      const c1 = (document.getElementById('er-enrich-count') || {}).textContent || '';
      const id1 = first.getAttribute('data-er-enrich-node');
      window.huginEREnrichClose();
      await wait(40);
      window.huginEREnrichOpen();
      await wait(40);
      const afterReopen = (document.getElementById('er-enrich-count') || {}).textContent || '';
      const persisted = document.querySelector('#er-enrich-list input[data-er-enrich-node="' + id1 + '"]');
      const keep = persisted && !persisted.checked;
      window.huginEREnrichSelectAll('none');
      const noneCount = (document.getElementById('er-enrich-count') || {}).textContent || '';
      const noneRun = document.getElementById('er-enrich-run').disabled;
      window.huginEREnrichSelectAll('network');
      const netCount = (document.getElementById('er-enrich-count') || {}).textContent || '';
      const netChecked = [...document.querySelectorAll('#er-enrich-list input[data-er-enrich-node]')].filter((x) => x.checked).length;
      const netRun = document.getElementById('er-enrich-run').disabled;
      window.huginEREnrichSelectAll('all');
      const allCount = (document.getElementById('er-enrich-count') || {}).textContent || '';
      return { c1, afterReopen, keep, noneCount, noneRun, netCount, netChecked, netRun, allCount };
    });
    step('selection buttons, counts and persisted checkbox state', selState.c1 === '24 of 25 selected' && selState.afterReopen === '24 of 25 selected' && selState.keep &&
      selState.noneCount === '0 of 25 selected' && selState.noneRun === true && selState.netCount === '22 of 25 selected' && selState.netChecked === 22 && selState.netRun === false && selState.allCount === '25 of 25 selected', JSON.stringify(selState));

    /* 5. Close button, Escape and backdrop return focus to the toolbar button. */
    const focusChecks = [];
    await page.click('#er-enrich-close');
    await page.waitForTimeout(60);
    focusChecks.push(await page.evaluate(() => ({ open: document.getElementById('er-enrich-overlay').classList.contains('er-enrich-open'), active: document.activeElement && document.activeElement.id })));
    await page.click('#er-enrich-btn');
    await page.waitForTimeout(60);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(60);
    focusChecks.push(await page.evaluate(() => ({ open: document.getElementById('er-enrich-overlay').classList.contains('er-enrich-open'), active: document.activeElement && document.activeElement.id })));
    await page.click('#er-enrich-btn');
    await page.waitForTimeout(60);
    await page.mouse.click(8, 8);
    await page.waitForTimeout(60);
    focusChecks.push(await page.evaluate(() => ({ open: document.getElementById('er-enrich-overlay').classList.contains('er-enrich-open'), active: document.activeElement && document.activeElement.id })));
    step('close buttons, Escape and backdrop return focus', focusChecks.every((x) => !x.open && x.active === 'er-enrich-btn') && focusChecks.length === 3, JSON.stringify(focusChecks));

    /* 6. Run enrichment: sequential mock responses, live progress, statuses. */
    await page.click('#er-enrich-btn');
    await page.waitForTimeout(80);
    await page.evaluate(installMock);
    const started = await page.evaluate(() => {
      window.__runP = window.huginEREnrichRun();
      return true;
    });
    await page.waitForTimeout(85);
    const live = await page.evaluate(() => {
      const ov = document.getElementById('er-enrich-overlay');
      const rows = [...document.querySelectorAll('#er-enrich-list-results .er-enrich-row')];
      const tags = rows.map((r) => (r.querySelector('[data-er-enrich-tag]') || {}).textContent || '');
      return {
        resultsShown: !document.getElementById('er-enrich-results').hidden,
        runHidden: document.getElementById('er-enrich-run').hidden,
        applyShown: !document.getElementById('er-enrich-apply').hidden,
        applyDisabled: document.getElementById('er-enrich-apply').disabled,
        backShown: !document.getElementById('er-enrich-back').hidden,
        rows: rows.length,
        working: tags.filter((t) => t === 'Working…').length,
        doneish: tags.filter((t) => t !== 'Working…').length,
        progress: (document.getElementById('er-enrich-progress') || {}).textContent || '',
        barWidth: document.getElementById('er-enrich-prog-bar').style.width,
        summary: (document.getElementById('er-enrich-summary') || {}).hidden,
        count: (document.getElementById('er-enrich-count') || {}).textContent || ''
      };
    });
    step('live incremental progress while running', live.resultsShown && live.runHidden && live.applyShown && live.applyDisabled && live.backShown && live.rows === 25 && live.working >= 1 && live.doneish >= 1 && /^Enriching \d+\/25…$/.test(live.progress) && /%$/.test(live.barWidth) && live.summary === true, JSON.stringify(live));

    const runResult = await page.evaluate(async () => {
      const r = await window.__runP;
      window.__runP = null;
      const ov = document.getElementById('er-enrich-overlay');
      const rows = [...document.querySelectorAll('#er-enrich-list-results .er-enrich-row')];
      const row = (name) => {
        const el = rows.find((x) => x.querySelector('strong') && x.querySelector('strong').textContent === name);
        if (!el) return null;
        return {
          tag: el.querySelector('[data-er-enrich-tag]').textContent,
          cls: el.querySelector('[data-er-enrich-tag]').className,
          out: el.querySelector('[data-er-enrich-out]').textContent,
          lines: [...el.querySelectorAll('.er-enrich-out .er-enrich-line:not(.err)')].map((x) => x.textContent),
          errs: [...el.querySelectorAll('.er-enrich-out .er-enrich-line.err')].map((x) => x.textContent)
        };
      };
      const names = ['8.8.8.8', '1.1.1.1', '9.9.9.9', '4.2.2.2', '7.7.7.7', '192.168.1.5', '198.51.100.24', '100.64.0.7', '224.0.0.1', '999.1.1.1', '2001:db8::1', 'fe80::1', 'example.com', 'partial.example.org', 'portal.example.test', 'foo.invalid', 'bad domain', 'ops@northwind.org', 'admin@reserved.example', 'Northwind Maritime Ltd', '529900T8BM49AURSDO55', 'Unknown Org', 'Jane Doe', 'CVE-2026-1234', 'd41d8cd98f00b204e9800998ecf8427e'];
      const out = {};
      names.forEach((n) => { out[n] = row(n); });
      return {
        run: r,
        progress: (document.getElementById('er-enrich-progress') || {}).textContent || '',
        barWidth: document.getElementById('er-enrich-prog-bar').style.width,
        status: (document.getElementById('er-enrich-status') || {}).textContent || '',
        applyDisabled: document.getElementById('er-enrich-apply').disabled,
        caseDisabled: document.getElementById('er-enrich-case').disabled,
        copyDisabled: document.getElementById('er-enrich-copy').disabled,
        state: window.huginEREnrichState(),
        rows: out,
        calls: window.__calls.slice(),
        maxInflight: window.__maxInflight
      };
    });
    const st = runResult.rows;
    const calls = runResult.calls.join('\n');
    const noReservedCalls = !/192\.168\.1\.5|198\.51\.100\.24|100\.64\.0\.7|224\.0\.0\.1|2001(:|%3A)db8|fe80|portal\.example\.test|foo\.invalid|reserved\.example|bad%20domain/.test(calls);
    const requiredCalls = calls.indexOf('https://ipwho.is/8.8.8.8') >= 0 && calls.indexOf('https://internetdb.shodan.io/8.8.8.8') >= 0 &&
      calls.indexOf('https://rdap.org/domain/example.com') >= 0 && calls.indexOf('dns.google/resolve?name=example.com&type=A') >= 0 &&
      calls.indexOf('dns.google/resolve?name=example.com&type=MX') >= 0 && calls.indexOf('dns.google/resolve?name=example.com&type=TXT') >= 0 &&
      calls.indexOf('dns.google/resolve?name=_dmarc.northwind.org&type=TXT') >= 0 && calls.indexOf('cloudflare-dns.com/dns-query?name=_dmarc.northwind.org&type=TXT') >= 0 &&
      calls.indexOf('api.gleif.org/api/v1/lei-records?filter') >= 0 && calls.indexOf('api.gleif.org/api/v1/lei-records/529900T8BM49AURSDO55') >= 0;
    const statusOk = runResult.run && runResult.run.count === 25 && runResult.run.counts.ok === 6 && runResult.run.counts.partial === 2 && runResult.run.counts.error === 3 && runResult.run.counts.local === 12 && runResult.run.counts.none === 2 &&
      runResult.progress === 'Done · 25 entities: 6 enriched, 2 partial, 12 local, 2 no data, 3 failed' && runResult.barWidth === '100%' &&
      runResult.state.done === true && runResult.state.busy === false && runResult.state.rows.length === 25 &&
      !runResult.applyDisabled && !runResult.caseDisabled && !runResult.copyDisabled && /Results ready/.test(runResult.status);
    step('completed run counts, progress and controls', statusOk, JSON.stringify({ run: runResult.run, progress: runResult.progress, bar: runResult.barWidth, status: runResult.status, buttons: [runResult.applyDisabled, runResult.caseDisabled, runResult.copyDisabled] }));
    step('service endpoints called with DoH fallback and no reserved lookups', requiredCalls && noReservedCalls && runResult.maxInflight <= 12, JSON.stringify({ requiredCalls, noReservedCalls, maxInflight: runResult.maxInflight, calls: runResult.calls.slice(0, 8) }));

    const rowOk = st['8.8.8.8'] && st['8.8.8.8'].tag === 'Enriched' && st['8.8.8.8'].cls.indexOf('ok') >= 0 &&
      /Geo\/ISP: Mountain View, California, United States \(US\) · AS15169 · Google LLC/.test(st['8.8.8.8'].out) &&
      /InternetDB: ports 53, 443 · hostnames dns.google · tags cloud/.test(st['8.8.8.8'].out) &&
      st['1.1.1.1'].tag === 'Enriched' && /Geo\/ISP: Sydney, Australia \(AU\) · AS13335 · Cloudflare/.test(st['1.1.1.1'].out) &&
      st['9.9.9.9'].tag === 'Partial' && st['9.9.9.9'].cls.indexOf('partial') >= 0 && /Geo\/ISP: Berkeley/.test(st['9.9.9.9'].out) && st['9.9.9.9'].errs.join(' ').indexOf('InternetDB failed (HTTP 500)') >= 0 &&
      st['4.2.2.2'].tag === 'No data' && st['4.2.2.2'].cls.indexOf('none') >= 0 && st['4.2.2.2'].out.indexOf('No public geo/InternetDB data found') >= 0 &&
      st['7.7.7.7'].tag === 'Failed' && st['7.7.7.7'].cls.indexOf('error') >= 0 && st['7.7.7.7'].errs.join(' ').indexOf('Geo lookup failed (HTTP 500)') >= 0 && st['7.7.7.7'].errs.join(' ').indexOf('InternetDB failed (HTTP 500)') >= 0;
    step('IP statuses and details (ok, partial, none, error)', rowOk, JSON.stringify({ a: st['8.8.8.8'], b: st['9.9.9.9'], c: st['4.2.2.2'], d: st['7.7.7.7'] }));

    const localOk = st['192.168.1.5'].tag === 'Local' && /Reserved\/private: RFC1918 192\.168/.test(st['192.168.1.5'].out) &&
      st['198.51.100.24'].tag === 'Local' && /Documentation TEST-NET-2/.test(st['198.51.100.24'].out) &&
      st['100.64.0.7'].tag === 'Local' && /Carrier-grade NAT/.test(st['100.64.0.7'].out) &&
      st['224.0.0.1'].tag === 'Local' && /Multicast\/reserved/.test(st['224.0.0.1'].out) &&
      st['2001:db8::1'].tag === 'Local' && /Documentation 2001:db8/.test(st['2001:db8::1'].out) &&
      st['fe80::1'].tag === 'Local' && /Link-local/.test(st['fe80::1'].out) &&
      st['999.1.1.1'].tag === 'Failed' && /Invalid IP address/.test(st['999.1.1.1'].out) &&
      st['portal.example.test'].tag === 'Local' && /Reserved\/fictional domain/.test(st['portal.example.test'].out) &&
      st['foo.invalid'].tag === 'Local' && /Reserved\/fictional domain/.test(st['foo.invalid'].out) &&
      st['bad domain'].tag === 'Failed' && /Invalid domain name/.test(st['bad domain'].out) &&
      st['admin@reserved.example'].tag === 'Local' && /Reserved\/fictional domain/.test(st['admin@reserved.example'].out);
    step('reserved/private/invalid entities stay local or fail cleanly', localOk, JSON.stringify({ p: st['192.168.1.5'], n: st['198.51.100.24'], c: st['100.64.0.7'], m: st['224.0.0.1'], v6: st['2001:db8::1'], inv: st['999.1.1.1'], dom: st['portal.example.test'], bad: st['bad domain'] }));

    const domainOk = st['example.com'].tag === 'Enriched' &&
      /RDAP: registrar RESERVED-Internet Assigned Numbers Authority · client transfer prohibited · created 1995-08-14/.test(st['example.com'].out) &&
      /Nameservers: a.iana-servers.net/.test(st['example.com'].out) && /DNS A: 93\.184\.216\.34/.test(st['example.com'].out) &&
      /MX: (10 )?mail\.example\.com/.test(st['example.com'].out) && /SPF: v=spf1 -all/.test(st['example.com'].out) &&
      st['partial.example.org'].tag === 'Partial' && /DNS A: 203\.0\.113\.10/.test(st['partial.example.org'].out) && st['partial.example.org'].errs.join(' ').indexOf('RDAP failed (HTTP 500)') >= 0;
    step('domain RDAP and DoH DNS results', domainOk, JSON.stringify({ ex: st['example.com'], par: st['partial.example.org'] }));

    const emailOrgOk = st['ops@northwind.org'].tag === 'Enriched' &&
      /Mailbox: role-style address \(ops\)/.test(st['ops@northwind.org'].out) && /MX: (10 )?mx\.northwind\.org/.test(st['ops@northwind.org'].out) &&
      /SPF: v=spf1 mx -all/.test(st['ops@northwind.org'].out) && /DMARC: v=DMARC1; p=reject/.test(st['ops@northwind.org'].out) &&
      st['Northwind Maritime Ltd'].tag === 'Enriched' && /LEI ABCDEF1234567890ABCD · Northwind Maritime Ltd/.test(st['Northwind Maritime Ltd'].out) && /Registry: jurisdiction NO · country NO · status ACTIVE/.test(st['Northwind Maritime Ltd'].out) &&
      st['529900T8BM49AURSDO55'].tag === 'Enriched' && /LEI 529900T8BM49AURSDO55/.test(st['529900T8BM49AURSDO55'].out) &&
      st['Unknown Org'].tag === 'No data' && /No GLEIF LEI match found/.test(st['Unknown Org'].out) &&
      st['Jane Doe'].tag === 'Local' && /Person name — no key-free lookup/.test(st['Jane Doe'].out) &&
      st['CVE-2026-1234'].tag === 'Local' && /CVE identifier/.test(st['CVE-2026-1234'].out) &&
      st['d41d8cd98f00b204e9800998ecf8427e'].tag === 'Local' && /MD5 hash/.test(st['d41d8cd98f00b204e9800998ecf8427e'].out);
    step('email MX/SPF/DMARC, GLEIF org and local-only hints', emailOrgOk, JSON.stringify({ em: st['ops@northwind.org'], org: st['Northwind Maritime Ltd'], lei: st['529900T8BM49AURSDO55'], unk: st['Unknown Org'], per: st['Jane Doe'], cve: st['CVE-2026-1234'], hash: st['d41d8cd98f00b204e9800998ecf8427e'] }));

    /* 7. Apply writes notes, replaces old enrichment lines, promotes types, idempotent. */
    const applied = await page.evaluate(() => {
      const r1 = window.huginEREnrichApply();
      const g1 = JSON.parse(localStorage.getItem('hugin_entity_graph_v1'));
      const r2 = window.huginEREnrichApply();
      const g2 = JSON.parse(localStorage.getItem('hugin_entity_graph_v1'));
      const pick = (g, name) => {
        const n = g.nodes.find((x) => x.name === name);
        return n ? { type: n.type, notes: n.notes || '', at: n.enrichedAt || '', count: (String(n.notes || '').match(/\[Enrichment/g) || []).length } : null;
      };
      return {
        r1, r2, status: (document.getElementById('er-enrich-status') || {}).textContent || '',
        ip: pick(g1, '8.8.8.8'), ip2: pick(g2, '8.8.8.8'), dom: pick(g1, 'example.com'), email: pick(g1, 'ops@northwind.org'), org: pick(g1, 'Northwind Maritime Ltd'), person: pick(g1, 'Jane Doe'),
        nodes: g1.nodes.length, stored: !!g1.nodes
      };
    });
    const today = new Date().toISOString().slice(0, 10);
    const ipNotes = applied.ip ? applied.ip.notes : '';
    step('apply writes notes, replaces stale line, promotes types and is idempotent', applied.r1.updated === 25 && applied.r2.updated === 25 && applied.nodes === 25 &&
      ipNotes.indexOf('Existing context line') >= 0 && ipNotes.indexOf('[Enrichment 2025-01-01]') < 0 && ipNotes.indexOf('[Enrichment ' + today + '] ip: Geo/ISP: Mountain View') >= 0 &&
      applied.ip.count === 1 && applied.ip2.count === 1 && applied.ip2.notes === applied.ip.notes && applied.ip.type === 'ip' &&
      applied.dom.type === 'domain' && /\[Enrichment .*\] domain: .*RDAP: registrar/.test(applied.dom.notes) &&
      applied.email.type === 'email' && /\[Enrichment .*\] email: Mailbox: role-style address/.test(applied.email.notes) &&
      applied.org.type === 'org' && /\[Enrichment .*\] org: LEI ABCDEF/.test(applied.org.notes) &&
      applied.person.type === 'person' && /\[Enrichment .*\] person: Person name/.test(applied.person.notes) &&
      !!applied.ip.at && /Wrote enrichment to 25 entity notes/.test(applied.status), JSON.stringify({ r1: applied.r1, r2: applied.r2, status: applied.status, ip: applied.ip, dom: applied.dom, email: applied.email }));

    /* 8. Save to case creates Enrichment inbox, evidence, custody; second save dedupes. */
    const saved = await page.evaluate(async () => {
      const r1 = await window.huginEREnrichSaveCase();
      const d1 = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
      const c1 = (d1.cases || []).find((c) => c.id === r1.caseId);
      const r2 = await window.huginEREnrichSaveCase();
      const d2 = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
      const c2 = (d2.cases || []).find((c) => c.id === r2.caseId);
      const fIp = (c1.findings || []).find((f) => f.value === '8.8.8.8');
      const fDom = (c1.findings || []).find((f) => f.value === 'example.com');
      const fEm = (c1.findings || []).find((f) => f.value === 'ops@northwind.org');
      const fOrg = (c1.findings || []).find((f) => f.value === 'Northwind Maritime Ltd');
      const fPer = (c1.findings || []).find((f) => f.value === 'Jane Doe');
      return {
        r1, r2, status: (document.getElementById('er-enrich-status') || {}).textContent || '',
        cases1: (d1.cases || []).length, cases2: (d2.cases || []).length,
        title: c1 && c1.title, tags: c1 && c1.tags, summary: c1 && c1.summary,
        findings1: c1 && c1.findings.length, findings2: c2 && c2.findings.length,
        custody: c1 && c1.custody.map((x) => ({ action: x.action, detail: x.detail || x.description || x.summary || '' })),
        fIp: fIp && { title: fIp.title, type: fIp.type, source: fIp.source, tags: fIp.tags, desc: fIp.description, ev: fIp.evidence },
        fDom: fDom && { type: fDom.type, title: fDom.title }, fEm: fEm && { type: fEm.type }, fOrg: fOrg && { type: fOrg.type }, fPer: fPer && { type: fPer.type },
        uniqueValues: new Set((c1.findings || []).map((f) => f.value)).size
      };
    });
    const custodyStr = JSON.stringify(saved.custody || []);
    const ev = saved.fIp && saved.fIp.ev && saved.fIp.ev[0];
    step('save to case creates Enrichment inbox with evidence, custody and dedupe', saved.r1.added === 25 && saved.r1.skipped === 0 && saved.r1.created === true && saved.r1.caseTitle === 'Enrichment inbox' &&
      saved.cases1 === 1 && saved.cases2 === 1 && saved.title === 'Enrichment inbox' && (saved.tags || []).indexOf('enrichment') >= 0 && /Graph entities enriched/.test(saved.summary) &&
      saved.findings1 === 25 && saved.uniqueValues === 25 && saved.findings2 === 25 && saved.r2.added === 0 && saved.r2.skipped === 25 && saved.r2.created === false && saved.r2.caseId === saved.r1.caseId &&
      saved.fIp && saved.fIp.title === 'Enrichment: 8.8.8.8' && saved.fIp.type === 'ip' && saved.fIp.source === 'Batch enrichment' && (saved.fIp.tags || []).indexOf('enrichment') >= 0 && /^Batch enrichment \(ip\):/.test(saved.fIp.desc) && /Geo\/ISP: Mountain View/.test(saved.fIp.desc) &&
      saved.fDom.type === 'domain' && saved.fEm.type === 'email' && saved.fOrg.type === 'other' && saved.fPer.type === 'other' &&
      ev && ev.kind === 'text' && /^[a-f0-9]{64}$/.test(ev.sha256) && ev.capturedAt && (ev.value || '').indexOf('8.8.8.8') >= 0 &&
      custodyStr.indexOf('Batch enrichment') >= 0 && (saved.custody || []).length >= 2 && /0 added to case · 25 skipped/.test(saved.status), JSON.stringify({ r1: saved.r1, r2: saved.r2, title: saved.title, tags: saved.tags, findings: [saved.findings1, saved.findings2], fIp: saved.fIp, ev, custody: saved.custody, status: saved.status }));

    /* 9. Copy report produces plain-text report and status. */
    const copied = await page.evaluate(async () => {
      try {
        Object.defineProperty(navigator, 'clipboard', { value: { writeText: function (t) { window.__copied = t; return Promise.resolve(); } }, configurable: true });
      } catch (e) {}
      const r = await window.huginEREnrichCopy();
      return { ok: r.ok, len: (r.text || '').length, text: r.text || '', copied: window.__copied === r.text, status: (document.getElementById('er-enrich-status') || {}).textContent || '' };
    });
    step('copy report generates plain-text report', copied.ok && copied.copied && /^Enrichment report \(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} UTC\)/.test(copied.text) &&
      copied.text.indexOf('8.8.8.8 [IP] — Enriched') >= 0 && copied.text.indexOf('Geo/ISP: Mountain View') >= 0 &&
      copied.text.indexOf('7.7.7.7 [IP] — Failed') >= 0 && copied.text.indexOf('! InternetDB failed (HTTP 500)') >= 0 &&
      copied.text.indexOf('192.168.1.5 [IP] — Local') >= 0 && copied.text.indexOf('Jane Doe [Person] — Local') >= 0 &&
      copied.text.indexOf('Northwind Maritime Ltd [Organisation] — Enriched') >= 0 && copied.text.indexOf('Unknown Org [Organisation] — No data') >= 0 &&
      /Report copied to clipboard/.test(copied.status), JSON.stringify({ ok: copied.ok, copied: copied.copied, len: copied.len, head: copied.text.slice(0, 300), status: copied.status }));

    /* 10. Back returns to selection view with persisted selection. */
    const backed = await page.evaluate(async () => {
      window.huginEREnrichBack();
      await new Promise((r) => setTimeout(r, 40));
      return {
        selectShown: !document.getElementById('er-enrich-select').hidden,
        resultsHidden: document.getElementById('er-enrich-results').hidden,
        runShown: !document.getElementById('er-enrich-run').hidden,
        applyHidden: document.getElementById('er-enrich-apply').hidden,
        caseHidden: document.getElementById('er-enrich-case').hidden,
        copyHidden: document.getElementById('er-enrich-copy').hidden,
        count: (document.getElementById('er-enrich-count') || {}).textContent || '',
        items: document.querySelectorAll('#er-enrich-list .er-enrich-item').length,
        open: document.getElementById('er-enrich-overlay').classList.contains('er-enrich-open'),
        status: (document.getElementById('er-enrich-status') || {}).textContent || ''
      };
    });
    step('new selection returns to checklist', backed.selectShown && backed.resultsHidden && backed.runShown && backed.applyHidden && backed.caseHidden && backed.copyHidden && backed.count === '25 of 25 selected' && backed.items === 25 && backed.open && /Choose entities/.test(backed.status), JSON.stringify(backed));
  } catch (e) {
    step('main flow', false, (e && e.stack) || String(e));
  }

  /* 11. Offline local-only, busy cancellation, light/dark theme and responsive layout. */
  try {
    const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx2.addInitScript(() => {
      try {
        localStorage.setItem('dork_engine_lang', 'en');
        localStorage.setItem('dork_engine_lang_manual', '1');
      } catch (e) {}
    });
    const p2 = await ctx2.newPage();
    const errs2 = [];
    p2.on('pageerror', (e) => errs2.push(String(e && e.message || e)));
    await p2.goto('file://' + FILE);
    await p2.waitForFunction(() => typeof window.huginEREnrichOpen === 'function' && typeof window.huginERAddNodes === 'function', null, { timeout: 20000 });
    await p2.addStyleTag({ content: '#od-bootscreen{display:none!important}' });
    await p2.waitForTimeout(200);
    await p2.evaluate(() => {
      window.huginERAddNodes([
        { type: 'ip', value: '8.8.8.8' },
        { type: 'domain', value: 'example.com' },
        { type: 'email', value: 'ops@northwind.org' },
        { type: 'org', value: 'Northwind Maritime Ltd' }
      ]);
      Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
      window.__offCalls = [];
      window.odFetch = async function (url) { window.__offCalls.push(url); throw new Error('offline should not fetch'); };
      window.huginEREnrichOpen();
    });
    const offRun = await p2.evaluate(async () => {
      const r = await window.huginEREnrichRun();
      const rows = [...document.querySelectorAll('#er-enrich-list-results .er-enrich-row')];
      return {
        r,
        calls: window.__offCalls.length,
        tags: rows.map((x) => x.querySelector('[data-er-enrich-tag]').textContent),
        out: rows.map((x) => x.querySelector('[data-er-enrich-out]').textContent),
        progress: (document.getElementById('er-enrich-progress') || {}).textContent || ''
      };
    });
    step('offline skips all network lookups and stays local', offRun.r && offRun.r.count === 4 && offRun.r.counts.local === 4 && offRun.calls === 0 &&
      offRun.tags.every((t) => t === 'Local') && offRun.out.every((t) => /Offline/.test(t)) && /Done · 4 entities: 0 enriched, 4 local/.test(offRun.progress), JSON.stringify(offRun));

    /* Light theme + selection/result rows + responsive */
    const themeDark = await p2.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      window.odThemeApply('dark');
      await wait(40);
      const row = document.querySelector('#er-enrich-list-results .er-enrich-row');
      const kicker = document.querySelector('.er-enrich-kicker');
      return { bodyLight: document.body.classList.contains('light-theme'), kicker: getComputedStyle(kicker).color, rowBg: getComputedStyle(row).backgroundColor };
    });
    const themeLight = await p2.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      window.odThemeApply('light');
      window.huginEREnrichBack();
      await wait(40);
      const item = document.querySelector('#er-enrich-list .er-enrich-item');
      const kicker = document.querySelector('.er-enrich-kicker');
      const status = document.getElementById('er-enrich-status');
      return { bodyLight: document.body.classList.contains('light-theme'), kicker: getComputedStyle(kicker).color, statusColor: getComputedStyle(status).color, itemBg: getComputedStyle(item).backgroundColor };
    });
    step('light and dark theme styles apply to modal', !themeDark.bodyLight && themeDark.kicker === 'rgb(34, 211, 238)' && themeDark.rowBg === 'rgba(148, 163, 184, 0.05)' &&
      themeLight.bodyLight && themeLight.kicker === 'rgb(14, 116, 144)' && themeLight.statusColor === 'rgb(14, 116, 144)' && themeLight.itemBg === 'rgb(247, 250, 252)', JSON.stringify({ themeDark, themeLight }));

    const responsive = [];
    for (const w of [320, 390, 640, 768, 1024, 1440]) {
      await p2.setViewportSize({ width: w, height: w <= 390 ? 700 : 820 });
      await p2.waitForTimeout(60);
      responsive.push(await p2.evaluate((w) => {
        const ov = document.getElementById('er-enrich-overlay');
        const box = ov.querySelector('.er-enrich-box');
        const actions = ov.querySelector('.er-enrich-actions');
        const hint = ov.querySelector('.er-enrich-hint');
        const r = box.getBoundingClientRect(), ar = actions.getBoundingClientRect();
        const btns = [...actions.querySelectorAll('button')].filter((b) => !b.hidden).map((b) => b.getBoundingClientRect());
        return {
          w,
          boxLeft: Math.round(r.left), boxRight: Math.round(r.right), boxTop: Math.round(r.top), boxBottom: Math.round(r.bottom),
          boxW: Math.round(r.width), boxH: Math.round(r.height),
          fitsX: r.left >= -1 && r.right <= w + 1,
          fitsY: r.top >= -1 && r.bottom <= innerHeight + 1,
          actionsFit: ar.left >= r.left - 1 && ar.right <= r.right + 1,
          btnInside: btns.every((b) => b.left >= r.left - 1 && b.right <= r.right + 1),
          hintDisplay: hint ? getComputedStyle(hint).display : '',
          overlayScrollX: ov.scrollWidth <= ov.clientWidth + 1,
          boxScrollX: box.scrollWidth <= box.clientWidth + 1
        };
      }, w));
    }
    const respOk = responsive.every((x) => x.fitsX && x.fitsY && x.actionsFit && x.btnInside && x.overlayScrollX && x.boxScrollX) &&
      responsive.find((x) => x.w === 390).hintDisplay === 'none' && responsive.find((x) => x.w === 1024).hintDisplay !== 'none' &&
      responsive.find((x) => x.w === 1440).boxW <= 780 && responsive.find((x) => x.w === 320).boxW <= 320;
    step('responsive layout fits 320-1440 without overflow', respOk, JSON.stringify(responsive));
    await p2.setViewportSize({ width: 1280, height: 900 });

    /* Busy close cancels cleanly */
    await p2.evaluate(() => {
      Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
      window.odThemeApply('dark');
      window.huginEREnrichClose();
      window.odFetch = function (url) { window.__slowCalls = (window.__slowCalls || 0) + 1; return new Promise((res) => setTimeout(() => res({ ok: true, status: 200, json: async () => ({ success: true, city: 'X', country: 'Y', country_code: 'US', connection: { asn: 1, isp: 'Z' } }) }), 350)); };
      window.huginEREnrichOpen();
      window.huginEREnrichSelectAll('all');
      window.__slowP = window.huginEREnrichRun();
    });
    await p2.waitForTimeout(50);
    const cancel = await p2.evaluate(async () => {
      const busyBefore = window.huginEREnrichState().busy;
      window.huginEREnrichClose();
      const r = await window.__slowP;
      await new Promise((x) => setTimeout(x, 450));
      return { busyBefore, r, busyAfter: window.huginEREnrichState().busy, open: document.getElementById('er-enrich-overlay').classList.contains('er-enrich-open') };
    });
    step('closing while busy cancels run cleanly', cancel.busyBefore === true && cancel.r === null && cancel.busyAfter === false && !cancel.open && errs2.length === 0, JSON.stringify({ cancel, errs2 }));
    await ctx2.close();
  } catch (e) {
    step('offline/responsive flow', false, (e && e.stack) || String(e));
  }

  await browser.close();

  /* 12. Version, changelog, README, features text/PDF and in-app docs consistency. */
  try {
    const html = fs.readFileSync(FILE, 'utf8');
    const srcShell = fs.readFileSync(path.join(__dirname, '..', 'src', 'shell.html'), 'utf8');
    const txt = fs.readFileSync(path.join(__dirname, '..', 'Hugin_features_EN.txt'), 'utf8');
    const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
    const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
    const hv = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'hugin-version.json'), 'utf8'));
    const changelog = fs.readFileSync(path.join(__dirname, '..', 'src', 'js', 'main', '26-odCaseRapport.js'), 'utf8');
    const mVer = ((html.match(/<meta name="version" content="([\d.]+)">/) || [])[1] || '');
    const versionParts = {
      meta: !!mVer,
      constV: !!mVer && html.indexOf("const HUGIN_VERSION = '" + mVer + "'") >= 0,
      embeddedVer: !!mVer && html.indexOf('"v":"' + mVer + '"') >= 0,
      shell: !!mVer && srcShell.indexOf('content="' + mVer + '"') >= 0,
      pkg: !!mVer && pkg.version === mVer + '.0',
      hv: !!mVer && hv.v === mVer
    };
    const changelogEntries = (changelog.match(/"v":"\d+\.\d+"/g) || []).length;
    const changelogOk = changelogEntries >= 3 && changelogEntries <= 10 && changelog.indexOf('"v":"' + mVer + '"') >= 0;
    const txtOk = /Complete feature list \(v[\d.]+\)/.test(txt) && /52\. Dork Variants\/Chips, Geo Draw\/Address Batch, Video OCR, Identity Extras, Graph Map\/Timeline, Case Extras, Agent Tools\/Modes, API Ops, Quick Tools and Dashboard Extras/.test(txt) && /51\. Geo Timeline, Graph Provenance, Profile Monitoring, RDAP\/DNS Diff and AI Report Drafts/.test(txt) && /50\. Dork Watch & Result Parser, TLS\/RPKI, Image Compare\/GPS, Custom Playbooks and Local RAG/.test(txt) && /49\. More Visible SYS\/\/ONLINE Banner Nodes/.test(txt) && /34\. Batch Enrichment of Graph Entities \(v9\.699\)/.test(txt) &&
      /Batch enrich button/.test(txt) && /Shodan InternetDB/.test(txt) && /RDAP/.test(txt) && /GLEIF/.test(txt) && /Offline mode/.test(txt) && /light and dark/.test(txt) &&
      fs.existsSync(path.join(__dirname, '..', 'Hugin_features_EN.pdf')) && fs.statSync(path.join(__dirname, '..', 'Hugin_features_EN.pdf')).size > 100000;
    const readmeOk = /\(v9\.699\)/.test(readme) && /\*\*Batch enrich\*\*/.test(readme) && /Shodan InternetDB/.test(readme) && /GLEIF/.test(readme);
    const docOk = /"id":\s*"enrich"/.test(html) && /Batch enrichment of graph entities/.test(html) && /Select graph entities and enrich them with key-free public lookups/.test(html) &&
      /Write to notes replaces previous \[Enrichment lines/.test(html);
    step('version 9.699, changelog, docs and PDF updated', Object.values(versionParts).every(Boolean) && changelogOk && txtOk && readmeOk && docOk, JSON.stringify({ versionParts, changelogOk, txtOk, readmeOk, docOk, pkg: pkg.version }));
  } catch (e) {
    step('version/docs check', false, String(e));
  }

  const failed = Object.entries(steps).filter(([, v]) => !v.ok);
  if (failed.length || pageErrors.length) {
    console.error('fail  Batch enrichment: ' + JSON.stringify({ failed, pageErrors: pageErrors.slice(0, 5) }, null, 1));
    process.exit(1);
  }
  console.log('ok    Batch enrichment of graph entities (' + Object.keys(steps).length + ' checks)');
})().catch((e) => { console.error(e); process.exit(1); });
