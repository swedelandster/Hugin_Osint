/* v9.733: Mega OSINT batch - 10 feature groups, light theme, local-first. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');

const CARDS = [
  ['od-trace-card', 'Trace engine'],
  ['od-fin-card', 'Financial tracing'],
  ['od-bind-card', 'Evidence binder'],
  ['od-comms-card', 'Communications import'],
  ['od-gov-card', 'Team governance'],
  ['od-ga-card', 'Geo area search'],
  ['od-cap-card', 'Quick capture'],
  ['od-auto-card', 'Local automation'],
  ['od-sem-card', 'Semantic search'],
  ['od-lf-card', 'Local files']
];
CARDS.forEach(([id, label]) => {
  assert.ok(html.indexOf(id) >= 0, id + ' in build');
  assert.ok(html.indexOf(label) >= 0, label + ' present in build');
});
assert.ok(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').indexOf('hugin-v9.734') >= 0, 'service worker cache v9.734');
assert.ok(html.indexOf('share_target') >= 0 || fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8').indexOf('share_target') >= 0, 'PWA share target');
assert.ok(html.indexOf('"id":"v9733"') >= 0, 'v9.733 in-app documentation entry');
assert.ok(fs.readFileSync(path.join(ROOT, 'Hugin_features_EN.txt'), 'utf8').indexOf('Complete feature list (v9.734)') >= 0, 'feature list v9.734');
assert.ok(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8').indexOf('"version": "9.734.0"') >= 0, 'package version 9.734.0');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9734: static checks (playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
    await ctx.addInitScript(() => { try { localStorage.setItem('hugin_eula_v1', JSON.stringify({ version: '1.0', acceptedAt: new Date().toISOString() })); } catch (e) {} });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto('file://' + FILE);
    await page.waitForTimeout(1300);

    const cards = await page.evaluate(ids => ids.map(id => [id, !!document.getElementById(id)]), CARDS.map(x => x[0]));
    assert.ok(cards.every(x => x[1]), 'all v9.733 cards rendered: ' + JSON.stringify(cards));

    const out = await page.evaluate(async () => {
      const R = {};
      if (window.huginCaseDemoLoad) window.huginCaseDemoLoad();
      await new Promise(r => setTimeout(r, 400));
      const M = window.odMega;
      R.core = !!(M && M.sha256Hex && M.addCard && M.signPayload && M.verifySigned);

      // 1 Trace engine
      const t = await window.odTraceRun('0x7b2e9c41d8f3a6e0c5b1d9f4a7e2c8b6d3f0a1c9');
      R.traceSteps = t.steps.length;
      R.traceFingerprint = String(t.fingerprint || t.sha256 || '').length >= 60;
      R.traceCase = (await window.odTraceSendCase(t)).added;
      R.traceGraph = window.odTraceSendGraph(t).nodes;
      R.traceMap = typeof window.odTraceShowMap === 'function';

      // 2 Financial tracing
      const f = window.odFinanceImport(window.odFinanceExample, 'Mekong Placement Ltd');
      R.finTx = f.transactions.length;
      R.finFlags = f.flags.length;
      R.finCase = (await window.odFinanceSendCase()).added;
      R.finGraph = window.odFinanceSendGraph().nodes;

      // 3 Evidence binder + redaction + signature verify
      const b = await window.odBinderBuild();
      R.bindExhibits = b.payload.exhibits.length;
      R.bindRoot = b.payload.merkleRoot.length === 64;
      R.bindSig = !!(b.signature && b.signature.sig && b.signature.sig.length > 20);
      document.getElementById('od-bind-red-ex').value = 'A-1';
      document.getElementById('od-bind-red-note').value = 'Witness identity';
      document.getElementById('od-bind-red-add').click();
      await new Promise(r => setTimeout(r, 450));
      R.bindVerify = (await window.odBinderVerify()).ok;
      R.bindRedactions = window.odBinderState().payload.redactions.length;
      R.bindHtml = window.odBinderHtml().indexOf('Merkle') >= 0;

      // 4 Communications import
      const c = await window.odCommsImport(window.odCommsExample, 'auto', 'wallet, tomorrow, transfer, delete, cash');
      R.commsMsgs = c.messages.length;
      R.commsEntities = c.entities.wallets.length + c.entities.ibans.length + c.entities.emails.length;
      R.commsKw = c.keywordHits.length;
      R.commsCase = (await window.odCommsToCase()).added;
      R.commsGraph = window.odCommsToGraph().nodes;

      // 5 Geo area search + layers + watch
      await window.huginCaseImportIndicators([
        { type: 'other', value: 'Bangkok depot', title: 'Bangkok depot', summary: 'Depot location\nlat: 13.7563 lon: 100.5018' },
        { type: 'other', value: 'Yangon depot', title: 'Yangon depot', summary: 'Depot location\nlat: 16.8661 lon: 96.1951' }
      ], { source: 'test', tag: 'geo', title: 'Geo case', description: 'geo', caseSummary: 'geo' });
      R.geoLayer = window.odGeoLayerImport('<gpx><trkpt lat="13.75" lon="100.50"><name>P1</name></trkpt></gpx>', 'Test GPX').count;
      document.getElementById('od-ga-center').value = '13.7563, 100.5018';
      document.getElementById('od-ga-radius').value = '25';
      document.getElementById('od-ga-poly').value = '';
      R.geoMatches = (await window.odGeoAreaSearch({})).matches.length;
      await window.odGeoWatchSave();
      R.geoWatch = (await window.odGeoWatchCheck()).matches.length;
      R.geoExport = typeof window.odGeoAreaExport === 'function';

      // 6 Quick capture + share target
      R.capReceived = window.odCaptureReceive({ url: 'https://portal-mekong.example/login', title: 'Mekong portal', text: 'Shipment ledger' }).title;
      R.capCase = (await window.odCaptureAdd({ url: 'https://portal-mekong.example/login', title: 'Mekong portal', text: 'Shipment ledger' })).added;
      R.capBookmarklet = window.odCaptureBookmarklet().indexOf('javascript:') === 0;

      // 7 Local automation
      const a = await window.odAutomationRun('manual');
      R.autoMatched = a.matched;
      R.autoActions = a.actions;

      // 8 Semantic local search / ask
      const s = await window.odSemanticAsk('Where is Mekong Placement Ltd and the wallet?', { useOllama: false });
      R.semCites = s.citations.length;
      R.semAnswer = s.answer.length > 20;

      // 9 Team Access level 2
      await window.odTeamAuthCreateTeam({ teamName: 'Unit Alpha', teamPassword: 'TeamPass123!', name: 'Alice Owner', username: 'alice', password: 'AlicePass123!' });
      await window.odTeamAuthAddTeammate({ name: 'Bob Editor', username: 'bob', password: 'BobPass123!', role: 'editor' });
      const st = window.odTeamAuthState(), teamId = st.team.id, caseId = M.activeCaseId();
      const alice = st.accounts.find(x => x.username === 'alice');
      window.odGovernanceSetCompartment(caseId, [alice.id]);
      R.compOwner = window.odGovernanceCanAccess(caseId);
      await window.odTeamAuthLogin(teamId, 'TeamPass123!', 'bob', 'BobPass123!');
      R.compOther = window.odGovernanceCanAccess(caseId);
      await window.odTeamAuthLogin(teamId, 'TeamPass123!', 'alice', 'AlicePass123!');
      const ap = window.odGovernanceRequestApproval({ title: 'Export binder', type: 'export', caseId: caseId });
      R.apprStatus = window.odGovernanceDecide(ap.id, 'approved').status;
      const ho = await window.odHandoverExport([caseId], 'test');
      R.hoVerify = (await window.odHandoverVerify(ho)).ok;
      const bad = JSON.parse(JSON.stringify(ho)); bad.payload.cases[0].title = 'TAMPERED';
      R.hoTamper = (await window.odHandoverVerify(bad)).ok;
      R.hoImport = (await window.odHandoverImport(ho)).ok;
      R.pkFlag = typeof window.odPasskeyAvailable === 'function';

      // 10 Desktop helper extensions (folder hash/diff, mail/DB inspection, bulk OCR)
      const f1 = new File(['hello world\n0x7b2e9c41d8f3a6e0c5b1d9f4a7e2c8b6d3f0a1c9\nops@mekong-placement.example'], 'notes.txt', { type: 'text/plain' });
      const h1 = await window.odLocalFilesHash([f1]);
      R.hashRoot = h1.cur.root.length === 64;
      const f2 = new File(['\u0000SQLite format 3\u0000' + 'x'.repeat(100) + ' contact ops@mekong-placement.example +66 2 123 4567 https://portal-mekong.example/'], 'contacts.sqlite');
      const ins = await window.odLocalFilesInspect([f2]);
      R.inspectKind = ins.files[0].kind;
      R.inspectEntities = ins.files[0].entities.emails.length;
      R.inspectCase = (await window.odLocalFilesInspectAddToCase()).added;
      const ocr = await window.odLocalFilesOcr([]);
      R.ocrHandled = ocr.ok === false;
      return R;
    });
    console.log(JSON.stringify(out, null, 2));

    assert.ok(out.core, 'shared odMega core');
    assert.ok(out.traceSteps >= 3 && out.traceFingerprint && out.traceCase > 0 && out.traceGraph > 0 && out.traceMap, 'trace engine');
    assert.ok(out.finTx >= 3 && out.finFlags > 0 && out.finCase > 0 && out.finGraph > 0, 'financial tracing');
    assert.ok(out.bindExhibits > 0 && out.bindRoot && out.bindSig && out.bindVerify && out.bindRedactions === 1 && out.bindHtml, 'evidence binder');
    assert.ok(out.commsMsgs > 0 && out.commsEntities > 0 && out.commsKw > 0 && out.commsCase > 0 && out.commsGraph > 0, 'communications import');
    assert.ok(out.geoLayer === 1 && out.geoMatches > 0 && out.geoWatch > 0 && out.geoExport, 'geo area search');
    assert.ok(out.capReceived === 'Mekong portal' && out.capCase > 0 && out.capBookmarklet, 'quick capture');
    assert.ok(out.autoMatched > 0 && out.autoActions > 0, 'local automation');
    assert.ok(out.semCites > 0 && out.semAnswer, 'semantic search');
    assert.ok(out.compOwner && !out.compOther && out.apprStatus === 'approved' && out.hoVerify && !out.hoTamper && out.hoImport && out.pkFlag, 'team access level 2');
    assert.ok(out.hashRoot && out.inspectKind === 'sqlite' && out.inspectEntities > 0 && out.inspectCase > 0 && out.ocrHandled, 'local files');
    assert.deepStrictEqual(errors, [], 'no page errors: ' + errors.join('; '));
    const theme = await page.evaluate(() => ({
      light: document.body.classList.contains('light-theme'),
      bg: getComputedStyle(document.body).backgroundImage,
      color: getComputedStyle(document.body).color
    }));
    const textRgb = (theme.color.match(/\d+/g) || [255]).map(Number);
    assert.ok(theme.light && theme.bg.indexOf('gradient') >= 0 && textRgb[0] < 80, 'light theme: ' + JSON.stringify(theme));
    console.log('ok    v9734: 10 feature groups, signed binder, compartment + handover, light theme');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
