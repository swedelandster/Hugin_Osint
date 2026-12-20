/* v9.722: Identity extras (crypto cluster, alias, person profile), graph map/timeline and case map/review/structured templates. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');

assert.ok(html.indexOf('id="od-crypto-card"') >= 0 && html.indexOf('odCryptoRun') >= 0 && html.indexOf('id="od-alias-card"') >= 0 && html.indexOf('id="od-person-card"') >= 0, 'identity extras cards/modules in build');
assert.ok(html.indexOf('id="od-gra-extra-card"') >= 0 && html.indexOf('odGraphGeoPlot') >= 0 && html.indexOf('odGraphTimelineStep') >= 0 && html.indexOf('__odGraphCutoff') >= 0, 'graph map/timeline card and hooks in build');
assert.ok(html.indexOf('id="od-case-map-card"') >= 0 && html.indexOf('id="od-case-review-card"') >= 0 && html.indexOf('id="od-case-fields-card"') >= 0 && html.indexOf('odCaseReviewSave') >= 0 && html.indexOf('odCaseStructuredNew') >= 0, 'case extras cards/modules in build');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9725: static checks (playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => {
      try {
        if (window !== window.top) return;
        const now = new Date().toISOString();
        const caseRec = {
          id: 'case_ext', title: 'Harbor Review Case', status: 'open', priority: 'high', owner: 'Analyst', summary: 'Harbor and warehouse review.', tags: ['harbor'],
          createdAt: '2026-05-01T07:00:00Z', updatedAt: '2026-05-06T09:00:00Z',
          notes: [{ id: 'n1', text: 'Contact analyst@example.com or +45 12 34 56 78; mention @miravoss and Northwind Maritime Ltd.', createdAt: '2026-05-04T12:00:00Z', addedAt: '2026-05-04T12:00:00Z' }],
          links: [{ title: 'Registry filing', url: 'https://registry.example/filing', createdAt: '2026-04-30T12:00:00Z' }],
          comments: [{ id: 'c1', authorName: 'Analyst', text: 'Check company filings for Northwind', at: '2026-05-05T08:00:00Z' }],
          custody: [{ seq: 1, ts: '2026-05-01T07:00:00Z', at: '2026-05-01T07:00:00Z', action: 'case.create', detail: 'Harbor Review Case' }],
          snapshots: [], tasks: [],
          findings: [
            { id: 'r1', title: 'Dock sighting', value: '55.6761, 12.5683', description: 'Seen at 55.6761, 12.5683 near harbor', source: 'Witness', confidence: 'high', status: 'unverified', tags: [], relations: [{ type: 'confirms', target: 'r2' }], evidence: [], createdAt: '2026-05-01T09:00:00Z', addedAt: '2026-05-01T09:00:00Z' },
            { id: 'r2', title: 'Warehouse record', value: 'Northwind Maritime ApS', description: 'Registered office at warehouse', latitude: 55.6810, longitude: 12.5750, type: 'org', source: 'Registry', confidence: 'medium', status: 'verified', tags: [], relations: [], evidence: [], createdAt: '2026-05-02T10:00:00Z', addedAt: '2026-05-02T10:00:00Z' },
            { id: 'r3', title: 'Unplaced lead', description: 'No coordinates here', source: '', confidence: 'medium', status: 'unverified', tags: [], relations: [], evidence: [], createdAt: '2026-05-03T11:00:00Z', addedAt: '2026-05-03T11:00:00Z' }
          ]
        };
        localStorage.setItem('hugin_eula_v1', JSON.stringify({ version: '1.0', acceptedAt: now }));
        localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: [caseRec] }));
        localStorage.setItem('od-case-active', 'case_ext');
        localStorage.setItem('hugin_invest_link_v1', JSON.stringify({ caseId: 'case_ext' }));
        localStorage.setItem('hugin_evidence_library_v1', JSON.stringify({ items: [{ id: 'ev1', title: 'Harbor docket', text: 'Mira Voss email mira@northwind.example phone +45 99 88 77 66', tool: 'CourtTool', capturedAt: '2026-05-06T09:00:00Z', caseId: 'case_ext', sha256: 'abc123' }] }));
        localStorage.setItem('hugin_entity_graph_v1', JSON.stringify({
          version: 1, updatedAt: now,
          nodes: [
            { id: 'n1', name: 'Alice', type: 'person', notes: 'Location: 55.6761, 12.5683', createdAt: '2024-03-01T00:00:00Z' },
            { id: 'n2', name: 'Bob', type: 'person', notes: '', latitude: 55.6810, longitude: 12.5750, createdAt: '2025-06-15T00:00:00Z' },
            { id: 'n3', name: 'acme.example', type: 'domain', notes: '', createdAt: '2026-02-01T00:00:00Z' },
            { id: 'n4', name: 'Evil Corp', type: 'org', notes: 'lat: 56.1629 lon: 10.2039', createdAt: '2026-07-10T00:00:00Z' }
          ],
          edges: [
            { id: 'e1', from: 'n1', to: 'n2', label: 'knows', createdAt: '2024-04-01T00:00:00Z' },
            { id: 'e2', from: 'n2', to: 'n3', label: 'owns', createdAt: '2025-08-01T00:00:00Z' },
            { id: 'e3', from: 'n3', to: 'n4', label: 'registered by', createdAt: '2026-08-01T00:00:00Z' }
          ]
        }));
        localStorage.removeItem('hugin_er_engine'); localStorage.removeItem('hugin_er_layout');
        ['hugin_proxy_pool_v1', 'hugin_request_log_v1', 'hugin_backup_schedule_v1', 'hugin_digest_history_v1', 'hugin_dash_widgets_v1', 'hugin_feed_filters_v1', 'hugin_agent_mode_v1', 'od_watchlist_v1', 'hugin_dork_recipes_v1', 'hugin_custom_playbooks_v1', 'hugin_playbooks_v1'].forEach((k) => localStorage.removeItem(k));
      } catch (e) {}
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
    await page.goto('file://' + FILE);
    await page.waitForFunction(() => typeof window.odCryptoRun === 'function' && typeof window.odAliasGenerate === 'function' && typeof window.odPersonProfileBuild === 'function' && typeof window.odGraphGeoPlot === 'function' && typeof window.odGraphTimelineStep === 'function' && typeof window.odCaseMapShow === 'function' && typeof window.odCaseReviewSave === 'function' && typeof window.odCaseStructuredNew === 'function', null, { timeout: 20000 });
    await page.evaluate(() => { const b = document.getElementById('od-bootscreen'); if (b) b.remove(); window.odAsk = async () => true; });
    await page.waitForTimeout(650);

    /* ================= 1. Identity extras ================= */
    const idn = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-key="tab-bc-id"]').click(); await wait(220);
      const card = $('od-crypto-card'); if (card) card.open = true;
      const realFetch = window.fetch.bind(window);
      window.__bcCalls = [];
      const btc1 = '1BoatSLRHtKNngkdXEeobR76b53LETtpyT', btc2 = '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa', eth1 = '0x0000000000000000000000000000000000000001';
      const btcData = {};
      btcData[btc1] = { address: { balance: 100000000, received: 200000000, spent: 100000000, transaction_count: 2 }, transactions: [{ hash: 'txshared' }, { hash: 'txonly1' }] };
      btcData[btc2] = { address: { balance: 0, received: 0, spent: 0, transaction_count: 1 }, transactions: ['txshared'] };
      const ethData = {};
      ethData[eth1] = { address: { balance: 5000000000000000000, received: 5000000000000000000, spent: 0, transaction_count: 1 }, transactions: [{ hash: '0xethhash' }] };
      window.fetch = async function (u, opts) {
        const url = String(u);
        if (url.indexOf('api.blockchair.com/bitcoin/dashboards/address/') >= 0) { window.__bcCalls.push(url); return { ok: true, status: 200, json: async () => ({ data: btcData }) }; }
        if (url.indexOf('api.blockchair.com/ethereum/dashboards/address/') >= 0) { window.__bcCalls.push(url); return { ok: true, status: 200, json: async () => ({ data: ethData }) }; }
        return realFetch(u, opts);
      };
      $('od-crypto-input').value = 'btc: ' + btc1 + '\n' + btc2 + '\n' + eth1;
      // wait: third line raw 0x is eth; second raw 1... is btc
      $('od-crypto-run').click(); await wait(350);
      const crypto = window.odCryptoState();
      const cryptoOut = $('od-crypto-out').textContent;
      const cryptoStatus = $('od-crypto-status').textContent;
      const cryptoCalls = window.__bcCalls.slice();
      // alias
      $('od-alias-name').value = 'Jörg Müller';
      $('od-alias-run').click(); await wait(150);
      const alias = window.odAliasState();
      const aliasOut = $('od-alias-out').textContent;
      const aliasStatus = $('od-alias-status').textContent;
      window.__copied = []; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__copied.push(String(t)); } }, configurable: true }); } catch (e) {}
      const cp = document.querySelector('#od-alias-out [data-alias-copy]'); if (cp) cp.click(); await wait(60);
      const aliasCopied = window.__copied.slice();
      const cyr = window.odAliasVariants('Иван Петров').map((v) => v.value);
      // person profile
      const pcard = $('od-person-card'); if (pcard) pcard.open = true;
      $('od-person-name').value = 'Mira Voss';
      $('od-person-input').value = '2024-03-01 Email: mira@northwind.example\nPhone: +45 99 88 77 66\nCompany: Northwind Maritime Ltd\nSource: https://registry.example/filing\n@miravoss';
      $('od-person-run').click(); await wait(200);
      const person = window.odPersonProfileState();
      const personOut = $('od-person-out').textContent;
      const personStatus = $('od-person-status').textContent;
      return {
        crypto: crypto ? { rows: crypto.rows.map((r) => ({ chain: r.chain, address: r.address, balance: r.balance, txCount: r.txCount, cluster: r.cluster, txs: r.txs.map((t) => t.hash) })), clusters: crypto.clusters.map((c) => ({ id: c.id, members: c.members.map((m) => m.address) })), links: crypto.links.map((l) => ({ hash: l.hash, a: l.a, b: l.b, chain: l.chain })), linksCount: crypto.linksCount, errors: crypto.errors } : null,
        cryptoOut: cryptoOut.slice(0, 900), cryptoStatus: cryptoStatus, cryptoCalls: cryptoCalls, btc1: btc1, btc2: btc2, eth1: eth1,
        parseBad: window.odCryptoParse('not-an-address').length,
        alias: alias ? { name: alias.name, variants: alias.variants, links: alias.links.map((l) => ({ label: l.label, url: l.url })) } : null,
        aliasOut: aliasOut.slice(0, 900), aliasStatus: aliasStatus, aliasCopied: aliasCopied, cyr: cyr,
        person: person ? { name: person.name, timeline: person.timeline.map((t) => ({ kind: t.kind, value: t.value, at: t.at, time: t.time, confidence: t.confidence, source: t.source, sources: t.sources })), counts: person.counts, confidence: person.confidence, caseId: person.caseId, caseTitle: person.caseTitle } : null,
        personOut: personOut.slice(0, 1200), personStatus: personStatus
      };
    });
    assert.ok(idn.crypto && idn.crypto.rows.length === 3 && idn.crypto.clusters.length === 2 && idn.crypto.linksCount === 1, 'crypto clusters/groups rows: ' + JSON.stringify(idn.crypto && { rows: idn.crypto.rows, clusters: idn.crypto.clusters, links: idn.crypto.links }) + ' errors=' + JSON.stringify(idn.crypto && idn.crypto.errors) + ' status=' + idn.cryptoStatus + ' calls=' + JSON.stringify(idn.cryptoCalls));
    const row1 = idn.crypto.rows.find((r) => r.address === idn.btc1), row2 = idn.crypto.rows.find((r) => r.address === idn.btc2), rowE = idn.crypto.rows.find((r) => r.address === idn.eth1);
    assert.ok(row1 && row2 && row1.cluster === row2.cluster && row1.cluster === 'C1' && row1.balance === 100000000 && row1.txCount === 2 && row1.txs.indexOf('txshared') >= 0, 'shared-transaction BTC addresses clustered: ' + JSON.stringify({ row1, row2 }));
    assert.ok(rowE && rowE.cluster === 'C2' && rowE.balance === 5e18 && rowE.txCount === 1 && rowE.txs.join(',') === '0xethhash', 'ETH address in its own cluster: ' + JSON.stringify(rowE));
    assert.ok(idn.crypto.links[0].hash === 'txshared' && idn.crypto.links[0].chain === 'btc', 'link stores shared tx/hash: ' + JSON.stringify(idn.crypto.links[0]));
    assert.ok(/3 addresses · 2 clusters · 1 shared-transaction link/.test(idn.cryptoStatus), 'crypto status: ' + idn.cryptoStatus);
    assert.ok(/1\.00000000 BTC/.test(idn.cryptoOut) && /5\.000000 ETH/.test(idn.cryptoOut) && /C1/.test(idn.cryptoOut) && /C2/.test(idn.cryptoOut) && /txshared/.test(idn.cryptoOut) && /linked by shared transaction hashes/.test(idn.cryptoOut) && /no shared transactions/.test(idn.cryptoOut), 'crypto UI shows balances/clusters/links');
    assert.ok(idn.cryptoCalls.length === 3 && idn.cryptoCalls.some((u) => /bitcoin\/dashboards\/address\/1Boat/.test(u)) && idn.cryptoCalls.some((u) => /ethereum\/dashboards\/address\/0x000/.test(u)), 'blockchair calls made per address/chain: ' + JSON.stringify(idn.cryptoCalls));
    assert.strictEqual(idn.parseBad, 0, 'invalid crypto input ignored');
    assert.ok(idn.alias && idn.alias.name === 'Jörg Müller' && idn.alias.variants.length >= 10, 'alias variants generated: ' + (idn.alias && idn.alias.variants.length));
    const av = Object.fromEntries(idn.alias.variants.map((v) => [v.value, v.kind]));
    for (const expected of ['Jörg Müller', 'jörg müller', 'JÖRG MÜLLER', 'Jorg Muller', 'Joerg Mueller', 'Müller Jörg', 'Mueller Joerg', 'J. Müller', 'Jörg-Müller', 'Jorg-Muller', 'J. M.']) assert.ok(av[expected], 'alias variant missing: ' + expected + ' in ' + JSON.stringify(Object.keys(av)));
    assert.ok(/original/.test(av['Jörg Müller']) && /transliterated/.test(av['Joerg Mueller']) && /diacritics removed/.test(av['Jorg Muller']) && /reversed/.test(av['Müller Jörg']) && /initials/.test(av['J. M.']) && /hyphenated/.test(av['Jörg-Müller']), 'alias variant kinds labeled: ' + JSON.stringify(av));
    assert.ok(idn.alias.links.some((l) => l.label === 'OpenSanctions' && l.url === 'https://www.opensanctions.org/search/?q=J%C3%B6rg%20M%C3%BCller') && idn.alias.links.some((l) => l.label === 'OFAC Sanctions List Search') && idn.alias.links.some((l) => /google\.com\/search\?q=/.test(l.url)), 'screening links built: ' + JSON.stringify(idn.alias.links));
    assert.ok(/Joerg Mueller/.test(idn.aliasOut) && /OpenSanctions/.test(idn.aliasOut) && /Generated \d+ name variants for "Jörg Müller"/.test(idn.aliasStatus), 'alias UI/status: ' + idn.aliasStatus);
    assert.ok(idn.aliasCopied.length === 1 && idn.aliasCopied[0] === 'Jörg Müller', 'alias copy button copies variant: ' + JSON.stringify(idn.aliasCopied));
    assert.ok(idn.cyr.indexOf('Ivan Petrov') >= 0 && idn.cyr.indexOf('ivan petrov') >= 0, 'Cyrillic transliteration variants include Ivan Petrov: ' + JSON.stringify(idn.cyr));
    assert.ok(idn.person && idn.person.name === 'Mira Voss' && idn.person.caseId === 'case_ext' && idn.person.caseTitle === 'Harbor Review Case', 'person profile uses active case: ' + JSON.stringify(idn.person && { caseId: idn.person.caseId }));
    assert.ok(idn.person.counts.email === 2 && idn.person.counts.phone === 2 && idn.person.counts.username === 1 && idn.person.counts.company >= 2 && idn.person.counts.source >= 3, 'person counts: ' + JSON.stringify(idn.person.counts));
    const tl = idn.person.timeline;
    const find = (kind, val) => tl.find((t) => t.kind === kind && t.value.toLowerCase() === val.toLowerCase());
    const pEmailA = find('email', 'analyst@example.com'), pEmailM = find('email', 'mira@northwind.example'), pPhone1 = find('phone', '+45 12 34 56 78'), pPhone2 = find('phone', '+45 99 88 77 66'), pUser = find('username', '@miravoss'), pComp1 = find('company', 'Northwind Maritime Ltd'), pComp2 = find('company', 'Northwind Maritime ApS'), pSrc = find('source', 'https://registry.example/filing');
    assert.ok(pEmailA && pEmailA.confidence === 'low' && pPhone1 && pPhone1.confidence === 'low' && pUser && pUser.confidence === 'low', 'note/pasted emails/phones/usernames with low confidence: ' + JSON.stringify({ pEmailA, pPhone1, pUser }));
    assert.ok(pEmailM && pEmailM.confidence === 'medium' && pEmailM.sources.indexOf('Evidence: CourtTool') >= 0 && pEmailM.sources.indexOf('Pasted text') >= 0 && pPhone2 && pPhone2.confidence === 'medium', 'evidence/pasted email deduped with highest confidence and both sources: ' + JSON.stringify(pEmailM));
    assert.ok(pComp1 && pComp2 && pComp2.confidence === 'medium' && pComp2.source === 'Registry', 'company findings and pasted text collected: ' + JSON.stringify({ pComp1, pComp2 }));
    assert.ok(pSrc && pSrc.confidence === 'medium' && pSrc.at === '2026-04-30T12:00:00Z', 'source with timestamp collected: ' + JSON.stringify(pSrc));
    const dated = tl.filter((t) => t.time > 0); for (let i = 1; i < dated.length; i++) assert.ok(dated[i - 1].time <= dated[i].time, 'timeline entries sorted chronologically');
    assert.ok(dated.length === tl.length || tl[tl.length - 1].time === 0, 'undated entries (if any) follow dated entries; all entries sorted');
    assert.ok(idn.person.confidence.high >= 1 && idn.person.confidence.medium >= 4 && idn.person.confidence.low >= 3, 'person confidence totals: ' + JSON.stringify(idn.person.confidence));
    assert.ok(/Profile timeline for Mira Voss: \d+ entries/.test(idn.personStatus) && /confidence high \d+ \/ medium \d+ \/ low \d+/.test(idn.personStatus), 'person status: ' + idn.personStatus);
    assert.ok(/Mira Voss/.test(idn.personOut) && /analyst@example\.com/.test(idn.personOut) && /@miravoss/.test(idn.personOut) && /Northwind Maritime/.test(idn.personOut) && /Harbor Review Case/.test(idn.personOut), 'person timeline UI rendered');
    console.log('ok    v9725: crypto multi-address clusters, alias/transliteration variants and person profile timeline');

    /* ================= 2. Graph map + timeline ================= */
    const gr = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-er-i18n="tab"]').click(); await wait(320);
      const card = $('od-gra-extra-card'); if (card) card.open = true; await wait(80);
      // map stub
      const layers = [];
      function mkLayer(kind, data) { return { kind: kind, data: data || {}, map: null, addTo: function (m) { this.map = m; layers.push(this); return this; }, bindPopup: function (h) { this.popup = h; return this; }, remove: function () { this.removed = true; const i = layers.indexOf(this); if (i >= 0) layers.splice(i, 1); } }; }
      let fakeMap = null;
      window.L = {
        map: function (el) { fakeMap = { el: el, layers: [], bounds: null, view: null, invalidateSize: function () { this.invalidated = true; }, fitBounds: function (c) { this.bounds = c; }, setView: function (c, z) { this.view = [c, z]; return this; }, removeLayer: function (l) { this.layers = this.layers.filter((x) => x !== l); } }; return fakeMap; },
        tileLayer: function () { return { addTo: function () { return this; } }; },
        polyline: function (c, o) { return mkLayer('polyline', { coords: c, opts: o }); },
        circleMarker: function (ll, o) { return mkLayer('marker', { latlng: ll, opts: o }); }
      };
      $('od-gra-map-plot').click(); await wait(350);
      const mapState = window._odGraphGeoLast;
      const mapOut = $('od-gra-map-out').textContent;
      const mapStatus = $('od-gra-map-status').textContent;
      const mapLayers = layers.map((l) => ({ kind: l.kind, popup: l.popup || '', coordsLen: l.data.coords ? l.data.coords.length : 0 }));
      const geo = window.odGraphGeoFeatures();
      $('od-gra-map-export').click(); await wait(60);
      const geoExported = window._odGraphGeoExport;
      $('od-gra-map-clear').click(); await wait(60);
      const mapCleared = { layers: layers.length, last: window._odGraphGeoLast, status: $('od-gra-map-status').textContent };

      // timeline
      const initial = { nodes: document.querySelectorAll('#er-graph .er-node').length, edges: document.querySelectorAll('#er-graph .er-edge-line').length };
      $('od-gra-tl-reset').click(); await wait(120);
      const reset0 = { nodes: document.querySelectorAll('#er-graph .er-node').length, edges: document.querySelectorAll('#er-graph .er-edge-line').length, cutoff: window.__odGraphCutoff, state: window.odGraphTimelineState() };
      $('od-gra-tl-step').click(); await wait(140);
      const s1 = { state: window.odGraphTimelineState(), nodes: document.querySelectorAll('#er-graph .er-node').length, edges: document.querySelectorAll('#er-graph .er-edge-line').length, status: $('od-gra-tl-status').textContent, svgText: $('er-graph').textContent };
      $('od-gra-tl-step').click(); await wait(120); $('od-gra-tl-step').click(); await wait(140);
      const s3 = { state: window.odGraphTimelineState(), nodes: document.querySelectorAll('#er-graph .er-node').length, edges: document.querySelectorAll('#er-graph .er-edge-line').length, status: $('od-gra-tl-status').textContent, svgText: $('er-graph').textContent };
      // range filter 2025-2026
      $('od-gra-tl-from').value = '2025-01-01'; $('od-gra-tl-to').value = '2026-12-31'; $('od-gra-tl-apply').click(); await wait(140);
      const ranged = window.odGraphTimelineState();
      $('od-gra-tl-step').click(); await wait(140);
      const rStep = { state: window.odGraphTimelineState(), nodes: document.querySelectorAll('#er-graph .er-node').length, edges: document.querySelectorAll('#er-graph .er-edge-line').length, status: $('od-gra-tl-status').textContent };
      // reset full and play
      $('od-gra-tl-from').value = ''; $('od-gra-tl-to').value = ''; $('od-gra-tl-apply').click(); await wait(120);
      $('od-gra-tl-speed').value = '300';
      $('od-gra-tl-play').click(); await wait(100);
      const playNow = { state: window.odGraphTimelineState(), label: $('od-gra-tl-play').textContent, nodes: document.querySelectorAll('#er-graph .er-node').length };
      await wait(700);
      $('od-gra-tl-play').click(); await wait(60);
      const playAfter = { state: window.odGraphTimelineState(), label: $('od-gra-tl-play').textContent, nodes: document.querySelectorAll('#er-graph .er-node').length, status: $('od-gra-tl-status').textContent };
      $('od-gra-tl-reset').click(); await wait(140);
      const final = { nodes: document.querySelectorAll('#er-graph .er-node').length, edges: document.querySelectorAll('#er-graph .er-edge-line').length, cutoff: window.__odGraphCutoff, state: window.odGraphTimelineState() };
      return {
        map: mapState ? { points: mapState.points.map((p) => ({ name: p.name, lat: p.lat, lon: p.lon, type: p.type })), edges: mapState.edges, features: mapState.geo.features.length } : null, mapOut: mapOut.slice(0, 500), mapStatus: mapStatus, mapLayers: mapLayers, mapBounds: fakeMap && fakeMap.bounds, geo: geo.features.length, geoExported: geoExported ? geoExported.features.length : null, mapCleared: mapCleared,
        initial: initial, reset0: { nodes: reset0.nodes, edges: reset0.edges, cutoff: reset0.cutoff, rangeLen: reset0.state.range.length, eventsLen: reset0.state.events.length },
        s1: { index: s1.state.index, cutoff: s1.state.cutoff, nodes: s1.nodes, edges: s1.edges, status: s1.status, svgText: s1.svgText.slice(0, 300) },
        s3: { index: s3.state.index, cutoff: s3.state.cutoff, nodes: s3.nodes, edges: s3.edges, status: s3.status, svgText: s3.svgText.slice(0, 300) },
        ranged: { rangeLen: ranged.range.length, rangeLabels: ranged.range.map((e) => e.label), rangeDates: ranged.range.map((e) => new Date(e.t).toISOString().slice(0, 10)) },
        rStep: { index: rStep.state.index, cutoff: rStep.state.cutoff, nodes: rStep.nodes, edges: rStep.edges, status: rStep.status },
        playNow: { playing: playNow.state.playing, index: playNow.state.index, cutoff: playNow.state.cutoff, label: playNow.label, nodes: playNow.nodes },
        playAfter: { playing: playAfter.state.playing, index: playAfter.state.index, cutoff: playAfter.state.cutoff, label: playAfter.label, nodes: playAfter.nodes, status: playAfter.status },
        final: { nodes: final.nodes, edges: final.edges, cutoff: final.cutoff, playing: final.state.playing, index: final.state.index, eventsLen: final.state.events.length }
      };
    });
    assert.ok(gr.map && gr.map.points.length === 3 && gr.map.edges === 1 && gr.map.features === 4, 'graph geo map plots 3 geocoded nodes and 1 relation: ' + JSON.stringify(gr.map) + ' status=' + gr.mapStatus + ' layers=' + JSON.stringify(gr.mapLayers) + ' errors=' + JSON.stringify(errors));
    assert.deepStrictEqual(gr.map.points.map((p) => p.name).sort(), ['Alice', 'Bob', 'Evil Corp'], 'geocoded nodes include notes/lat-lon coords only');
    const aliceP = gr.map.points.find((p) => p.name === 'Alice'); assert.ok(Math.abs(aliceP.lat - 55.6761) < 1e-6 && Math.abs(aliceP.lon - 12.5683) < 1e-6, 'notes coordinates parsed');
    assert.ok(gr.mapLayers.filter((l) => l.kind === 'marker').length === 3 && gr.mapLayers.filter((l) => l.kind === 'polyline').length === 1 && gr.mapLayers.filter((l) => l.kind === 'polyline')[0].coordsLen === 2, 'map renders 3 markers and relation polyline: ' + JSON.stringify(gr.mapLayers));
    assert.ok(gr.mapLayers.some((l) => /Alice/.test(l.popup) && /55\.676/.test(l.popup)) && gr.geoExported === 4 && gr.geo === 4, 'marker popups and GeoJSON export: ' + gr.geoExported);
    assert.ok(/Plotted 3 geocoded nodes and 1 relation line/.test(gr.mapStatus) && /Alice/.test(gr.mapOut) && /Evil Corp/.test(gr.mapOut), 'graph map status/out: ' + gr.mapStatus);
    assert.ok(gr.mapCleared.layers === 0 && gr.mapCleared.last === null && /cleared/i.test(gr.mapCleared.status), 'graph map clear removes layers');
    assert.deepStrictEqual({ nodes: gr.reset0.nodes, edges: gr.reset0.edges, rangeLen: gr.reset0.rangeLen, eventsLen: gr.reset0.eventsLen }, { nodes: 4, edges: 3, rangeLen: 7, eventsLen: 7 }, 'timeline reset shows full graph and builds 7 events: ' + JSON.stringify(gr.reset0));
    assert.strictEqual(gr.reset0.cutoff, undefined, 'reset clears cutoff');
    assert.deepStrictEqual({ index: gr.s1.index, nodes: gr.s1.nodes, edges: gr.s1.edges }, { index: 0, nodes: 1, edges: 0 }, 'first step shows only first node: ' + JSON.stringify(gr.s1));
    assert.ok(/Timeline: 1\/7 · 2024-03-01 · Entity added: Alice · 1 entities visible/.test(gr.s1.status) && /Alice/.test(gr.s1.svgText) && !/Bob/.test(gr.s1.svgText), 'step 1 status/SVG: ' + gr.s1.status);
    assert.deepStrictEqual({ index: gr.s3.index, nodes: gr.s3.nodes, edges: gr.s3.edges }, { index: 2, nodes: 2, edges: 1 }, 'third step shows Alice+Bob and one edge: ' + JSON.stringify(gr.s3));
    assert.ok(/Timeline: 3\/7 · 2025-06-15 · Entity added: Bob · 2 entities visible/.test(gr.s3.status) && /Alice/.test(gr.s3.svgText) && /Bob/.test(gr.s3.svgText) && !/acme\.example/.test(gr.s3.svgText), 'step 3 status/SVG: ' + gr.s3.status);
    assert.deepStrictEqual(gr.ranged.rangeDates, ['2025-06-15', '2025-08-01', '2026-02-01', '2026-07-10', '2026-08-01'], 'date range filters timeline events: ' + JSON.stringify(gr.ranged));
    assert.ok(gr.rStep.index === 0 && new Date(gr.rStep.cutoff).toISOString().slice(0, 10) === '2025-06-15' && gr.rStep.nodes === 2 && gr.rStep.edges === 1, 'range step applies cutoff at 2025-06-15: ' + JSON.stringify(gr.rStep));
    assert.ok(gr.playNow.playing === true && gr.playNow.index === 0 && gr.playNow.label === 'Pause' && gr.playNow.nodes === 1 && /2024-03-01/.test(gr.playNow.cutoff ? new Date(gr.playNow.cutoff).toISOString() : ''), 'play starts at first event: ' + JSON.stringify(gr.playNow));
    assert.ok(gr.playAfter.playing === false && gr.playAfter.label === 'Play' && gr.playAfter.index >= 2 && gr.playAfter.nodes >= 2, 'play advances through events: ' + JSON.stringify(gr.playAfter));
    assert.ok(gr.final.nodes === 4 && gr.final.edges === 3 && gr.final.cutoff === undefined && gr.final.playing === false && gr.final.index === 0, 'reset restores full graph: ' + JSON.stringify(gr.final));
    console.log('ok    v9725: graph geo layout plots nodes/relations on a map and timeline playback animates graph by date range');

    /* ================= 3. Case map, review workflow, structured templates ================= */
    const csx = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-case-tab]').click(); await wait(320);
      const getCases = () => JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || [];
      const getCase = (id) => getCases().find((c) => c.id === id) || {};
      // --- case map ---
      const mapCard = $('od-case-map-card'); if (mapCard) mapCard.open = true;
      const layers = [];
      function mkLayer(kind, data) { return { kind: kind, data: data || {}, addTo: function (m) { layers.push(this); return this; }, bindPopup: function (h) { this.popup = h; return this; }, remove: function () { const i = layers.indexOf(this); if (i >= 0) layers.splice(i, 1); } }; }
      let fakeMap = null;
      window.L = {
        map: function (el) { fakeMap = { el: el, bounds: null, setView: function (c, z) { this.view = [c, z]; return this; }, invalidateSize: function () {}, fitBounds: function (c) { this.bounds = c; } }; return fakeMap; },
        tileLayer: function () { return { addTo: function () { return this; } }; },
        polyline: function (c, o) { return mkLayer('polyline', { coords: c, opts: o }); },
        circleMarker: function (ll, o) { return mkLayer('marker', { latlng: ll, opts: o }); }
      };
      const options = Array.from($('od-cm-case').options).map((o) => ({ v: o.value, t: o.textContent }));
      $('od-cm-show').click(); await wait(300);
      const cm = window.odCaseMapState();
      const cmOut = $('od-cm-out').textContent;
      const cmStatus = $('od-cm-status').textContent;
      const cmLayers = layers.map((l) => ({ kind: l.kind, popup: l.popup || '', coordsLen: l.data.coords ? l.data.coords.length : 0 }));
      const cmGeo = window.odCaseMapGeoJSON();
      window.odCaseMapExport(); await wait(50);
      const cmGeoEx = window._odCaseMapGeoExport;
      $('od-cm-hide').click(); await wait(80);
      const cmHidden = { layers: layers.length, status: $('od-cm-status').textContent };
      // --- review workflow ---
      const revCard = $('od-case-review-card'); if (revCard) revCard.open = true;
      $('od-cr-reviewer').value = 'Dr. Hansen';
      let assignBtn = document.querySelector('#od-cr-list [data-cr-assign="r1"]'); if (assignBtn) assignBtn.click(); await wait(250);
      const afterAssignCase = getCase('case_ext');
      const f1a = (afterAssignCase.findings || []).find((f) => f.id === 'r1') || {};
      const assignStatus = $('od-cr-status').textContent;
      const assignList = $('od-cr-list').textContent;
      // reject without reason -> error
      let row = document.querySelector('#od-cr-list [data-cr-id="r3"]');
      row.querySelector('[data-cr-field="status"]').value = 'rejected';
      row.querySelector('[data-cr-field="reason"]').value = '';
      row.querySelector('[data-cr-save]').click(); await wait(160);
      const noReasonStatus = $('od-cr-status').textContent;
      const f3a = (getCase('case_ext').findings || []).find((f) => f.id === 'r3') || {};
      // review r1 rejected with reason
      row = document.querySelector('#od-cr-list [data-cr-id="r1"]');
      row.querySelector('[data-cr-field="status"]').value = 'rejected';
      row.querySelector('[data-cr-field="reason"]').value = 'Duplicate source';
      row.querySelector('[data-cr-field="note"]').value = 'Merged with r2';
      row.querySelector('[data-cr-save]').click(); await wait(260);
      const afterReviewCase = getCase('case_ext');
      const f1b = (afterReviewCase.findings || []).find((f) => f.id === 'r1') || {};
      const reviewStatus = $('od-cr-status').textContent;
      const reviewList = $('od-cr-list').textContent;
      const r1rowText = (document.querySelector('#od-cr-list [data-cr-id="r1"]') || {}).textContent || '';
      // verify with empty reviewer -> error
      $('od-cr-reviewer').value = '';
      let row2 = document.querySelector('#od-cr-list [data-cr-id="r2"]'); row2.querySelector('[data-cr-field="status"]').value = 'verified'; row2.querySelector('[data-cr-save]').click(); await wait(160);
      const noReviewerStatus = $('od-cr-status').textContent;
      const list = window.odCaseReviewList();
      // --- structured templates ---
      const fieldsCard = $('od-case-fields-card'); if (fieldsCard) fieldsCard.open = true;
      $('od-cf-type').value = 'company'; $('od-cf-type').dispatchEvent(new Event('change', { bubbles: true })); await wait(120);
      const companyFields = Array.from(document.querySelectorAll('#od-cf-form [data-cf-field]')).map((el) => el.getAttribute('data-cf-field'));
      const setF = (k, v) => { const el = document.querySelector('#od-cf-form [data-cf-field="' + k + '"]'); if (el) el.value = v; };
      setF('legalName', 'Northwind Maritime ApS'); setF('registration', 'DK-123456'); setF('jurisdiction', 'Denmark'); setF('owners', 'Mira Voss');
      $('od-cf-save').click(); await wait(260);
      const savedCase = getCase('case_ext');
      const cfStatus = $('od-cf-status').textContent;
      const cfSummary = $('od-cf-summary').textContent;
      const cfState1 = window.odCaseStructuredState();
      const afterStructCases = getCases().map((c) => ({ id: c.id, title: c.title, structured: c.structured || null }));
      // new incident case from template
      $('od-cf-type').value = 'incident'; $('od-cf-type').dispatchEvent(new Event('change', { bubbles: true })); await wait(100);
      $('od-cf-new').click(); await wait(320);
      const casesAfterNew = getCases();
      const newCase = casesAfterNew.find((c) => c.structured && c.structured.type === 'incident') || {};
      const incidentFields = Array.from(document.querySelectorAll('#od-cf-form [data-cf-field]')).map((el) => el.getAttribute('data-cf-field'));
      const newStatus = $('od-cf-status').textContent;
      const activeId = localStorage.getItem('od-case-active');
      const cmOptionsAfter = Array.from($('od-cm-case').options).map((o) => o.value);
      setF('incidentType', 'Unauthorized access'); setF('occurredAt', '2026-06-01T02:00'); setF('location', '55.6761, 12.5683'); setF('summary', 'Camera showed entry at the dock.');
      $('od-cf-save').click(); await wait(260);
      const newCaseSaved = getCase(newCase.id);
      return {
        cmOptions: options, cm: cm ? { caseId: cm.caseId, caseTitle: cm.caseTitle, points: cm.points.map((p) => ({ title: p.title, lat: p.lat, lon: p.lon, confidence: p.confidence })), relations: cm.relations.map((r) => ({ from: r.fromTitle, to: r.toTitle, label: r.label })), layers: cm.layers, scanned: cm.scanned } : null,
        cmOut: cmOut.slice(0, 700), cmStatus: cmStatus, cmLayers: cmLayers, cmGeo: { features: cmGeo.features.length, types: cmGeo.features.map((f) => f.geometry.type), props: cmGeo.features.map((f) => f.properties) }, cmGeoEx: cmGeoEx ? cmGeoEx.features.length : null, cmHidden: cmHidden,
        f1a: { status: f1a.status, review: f1a.review ? { assignedTo: f1a.review.assignedTo, assignedAt: f1a.review.assignedAt, reviewer: f1a.review.reviewer, history: f1a.review.history } : null }, assignStatus: assignStatus, assignList: assignList.slice(0, 500),
        noReasonStatus: noReasonStatus, f3Status: f3a.status,
        f1b: { status: f1b.status, rejectionReason: f1b.rejectionReason, reviewedBy: f1b.reviewedBy, review: f1b.review ? { reviewer: f1b.review.reviewer, status: f1b.review.status, rejectionReason: f1b.review.rejectionReason, note: f1b.review.note, history: f1b.review.history } : null },
        reviewStatus: reviewStatus, reviewList: reviewList.slice(0, 1500), r1rowText: r1rowText.slice(0, 700), noReviewerStatus: noReviewerStatus,
        revList: list.map((r) => ({ id: r.id, status: r.status, reviewer: r.reviewer, historyLen: r.history.length, rejectionReason: r.rejectionReason })),
        companyFields: companyFields, savedCase: { structured: savedCase.structured, tags: savedCase.tags }, cfStatus: cfStatus, cfSummary: cfSummary, cfState1: cfState1, afterStructCases: afterStructCases, activeIdAfterStruct: localStorage.getItem('od-case-active'),
        casesCount: casesAfterNew.length, newCase: { id: newCase.id, title: newCase.title, status: newCase.status, tags: newCase.tags, structured: newCase.structured }, incidentFields: incidentFields, newStatus: newStatus, activeId: activeId, cmOptionsAfter: cmOptionsAfter,
        newCaseSaved: { structured: newCaseSaved.structured, id: newCaseSaved.id }
      };
    });
    assert.ok(csx.cmOptions.some((o) => o.v === 'case_ext' && /Harbor Review Case/.test(o.t)), 'case map selector lists cases');
    assert.ok(csx.cm && csx.cm.caseId === 'case_ext' && csx.cm.points.length === 2 && csx.cm.relations.length === 1 && csx.cm.layers === 3 && csx.cm.scanned === 3, 'case map collects geocoded findings + relations: ' + JSON.stringify(csx.cm));
    assert.deepStrictEqual(csx.cm.points.map((p) => p.title).sort(), ['Dock sighting', 'Warehouse record'], 'only geocoded findings on map');
    assert.ok(csx.cm.relations[0] && csx.cm.relations[0].from === 'Dock sighting' && csx.cm.relations[0].to === 'Warehouse record' && csx.cm.relations[0].label === 'confirms', 'relation target resolved to geocoded finding: ' + JSON.stringify(csx.cm.relations));
    assert.ok(csx.cmLayers.filter((l) => l.kind === 'marker').length === 2 && csx.cmLayers.filter((l) => l.kind === 'polyline').length === 1 && csx.cmLayers.filter((l) => l.kind === 'polyline')[0].coordsLen === 2 && csx.cmLayers.some((l) => /Dock sighting/.test(l.popup) && /55\.676/.test(l.popup)), 'case map renders 2 markers + relation polyline with popups');
    assert.ok(/Case map: 2 geocoded findings and 1 relation line from Harbor Review Case \(3 findings scanned\)\./.test(csx.cmStatus), 'case map status: ' + csx.cmStatus);
    assert.ok(/Dock sighting/.test(csx.cmOut) && /Warehouse record/.test(csx.cmOut) && /confirms/.test(csx.cmOut), 'case map list/relations rendered');
    assert.strictEqual(csx.cmGeo.features, 3); assert.strictEqual(csx.cmGeoEx, 3);
    assert.ok(csx.cmGeo.types.filter((t) => t === 'Point').length === 2 && csx.cmGeo.types.filter((t) => t === 'LineString').length === 1 && csx.cmGeo.props.some((p) => p.label === 'confirms'), 'case map GeoJSON has 2 points + relation line');
    assert.ok(csx.cmHidden.layers === 0 && /hidden/i.test(csx.cmHidden.status), 'case map hide clears layers');
    assert.ok(csx.f1a.status === 'unverified' && csx.f1a.review && csx.f1a.review.assignedTo === 'Dr. Hansen' && csx.f1a.review.reviewer === 'Dr. Hansen' && csx.f1a.review.assignedAt && csx.f1a.review.history.length === 1 && csx.f1a.review.history[0].action === 'assigned' && csx.f1a.review.history[0].reviewer === 'Dr. Hansen', 'assign records reviewer/history: ' + JSON.stringify(csx.f1a));
    assert.ok(/Assigned "Dock sighting" to Dr\. Hansen for review/.test(csx.assignStatus) && /Reviewer: Dr\. Hansen/.test(csx.assignList) && /assigned for review/.test(csx.assignList), 'assign status/UI: ' + csx.assignStatus);
    assert.ok(/A rejection reason is required when rejecting a finding/.test(csx.noReasonStatus) && csx.f3Status === 'unverified', 'rejecting requires a rejection reason');
    assert.ok(csx.f1b.status === 'rejected' && csx.f1b.rejectionReason === 'Duplicate source' && csx.f1b.reviewedBy === 'Dr. Hansen' && csx.f1b.review && csx.f1b.review.status === 'rejected' && csx.f1b.review.rejectionReason === 'Duplicate source' && csx.f1b.review.note === 'Merged with r2' && csx.f1b.review.history.length === 2, 'review verdict persists status, rejection reason and history: ' + JSON.stringify(csx.f1b));
    const histLast = csx.f1b.review.history[1]; assert.ok(histLast.action === 'reviewed' && histLast.from === 'unverified' && histLast.to === 'rejected' && histLast.reviewer === 'Dr. Hansen' && histLast.rejectionReason === 'Duplicate source' && histLast.note === 'Merged with r2' && histLast.at, 'history entry stores from/to/reviewer/reason/note: ' + JSON.stringify(histLast));
    assert.ok(/Reviewed "Dock sighting": unverified → rejected · reason: Duplicate source by Dr\. Hansen\./.test(csx.reviewStatus), 'review status: ' + csx.reviewStatus);
    assert.ok(/rejected/.test(csx.r1rowText) && /Reviewer: Dr\. Hansen/.test(csx.r1rowText) && /Duplicate source/.test(csx.r1rowText) && /reviewed unverified → rejected/.test(csx.r1rowText) && /Merged with r2/.test(csx.r1rowText), 'review UI shows verdict, reason and history: ' + csx.r1rowText);
    assert.ok(/Enter a reviewer name first/.test(csx.noReviewerStatus), 'empty reviewer is rejected: ' + csx.noReviewerStatus);
    assert.ok(csx.revList.find((r) => r.id === 'r1').status === 'rejected' && csx.revList.find((r) => r.id === 'r1').historyLen === 2 && csx.revList.find((r) => r.id === 'r2').status === 'verified', 'review list reflects persisted findings');
    assert.deepStrictEqual(csx.companyFields, ['legalName', 'registration', 'jurisdiction', 'incorporated', 'owners', 'officers', 'addresses', 'notes'], 'company template has fixed fields: ' + JSON.stringify(csx.companyFields));
    assert.ok(csx.savedCase.structured && csx.savedCase.structured.type === 'company' && csx.savedCase.structured.fields.legalName === 'Northwind Maritime ApS' && csx.savedCase.structured.fields.registration === 'DK-123456' && csx.savedCase.structured.fields.jurisdiction === 'Denmark' && csx.savedCase.structured.fields.owners === 'Mira Voss' && csx.savedCase.tags.indexOf('company') >= 0, 'structured company fields saved: ' + JSON.stringify({ saved: csx.savedCase, after: csx.afterStructCases, status: csx.cfStatus, state: csx.cfState1, active: csx.activeIdAfterStruct }));
    assert.ok(/Saved Company structured fields to "Harbor Review Case" \(4 of 8 filled\)/.test(csx.cfStatus) && /Structured template Company on case Harbor Review Case · loaded saved fields/.test(csx.cfSummary), 'structured save status/summary: ' + csx.cfStatus + ' | ' + csx.cfSummary);
    assert.ok(csx.cfState1.structured && csx.cfState1.structured.type === 'company' && csx.cfState1.structured.fields.legalName === 'Northwind Maritime ApS', 'structured state readback');
    assert.ok(csx.newCase && csx.newCase.title === 'New incident case' && csx.newCase.status === 'open' && csx.newCase.tags.indexOf('incident') >= 0 && csx.newCase.structured.type === 'incident' && csx.newCase.structured.fields && Object.keys(csx.newCase.structured.fields).length === 0, 'new case created from incident template: ' + JSON.stringify(csx.newCase));
    assert.deepStrictEqual(csx.incidentFields, ['incidentType', 'occurredAt', 'location', 'affected', 'summary', 'indicators', 'actions'], 'incident template fields: ' + JSON.stringify(csx.incidentFields));
    assert.ok(csx.casesCount === 2 && csx.activeId === csx.newCase.id && csx.cmOptionsAfter.indexOf(csx.newCase.id) >= 0 && /Created new Incident case "New incident case" with 7 structured fields/.test(csx.newStatus), 'new structured case activated, listed and announced: ' + csx.newStatus);
    assert.ok(csx.newCaseSaved.structured && csx.newCaseSaved.structured.type === 'incident' && csx.newCaseSaved.structured.fields.incidentType === 'Unauthorized access' && csx.newCaseSaved.structured.fields.location === '55.6761, 12.5683' && csx.newCaseSaved.structured.fields.summary.indexOf('Camera showed') >= 0, 'new structured case fields saved: ' + JSON.stringify(csx.newCaseSaved));
    console.log('ok    v9725: case map, finding review workflow with rejection reason/history and structured case templates');

    assert.deepStrictEqual(errors, [], 'no page errors');
    console.log('ok    v9725: identity extras, graph map/timeline and case extras');
  } finally { await browser.close(); }
})().catch((e) => { console.error('fail  v9725: ' + (e && e.stack || e)); process.exit(1); });
