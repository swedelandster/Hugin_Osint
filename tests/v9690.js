/* v9.690: Collaboration Team tab has explicit Delete member (owner-only) and
   Report member actions with owner review/resolve/delete and report stats. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    collaboration delete/report member: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(4500);

  const r = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    const steps = {};
    const step = (name, ok, detail) => steps[name] = { ok: !!ok, detail: detail == null ? '' : String(detail).slice(0, 800) };
    const RKEY = 'hugin_collab_reports_v1';
    const storedReports = () => JSON.parse(localStorage.getItem(RKEY) || '[]');
    try {
      document.getElementById('od-collab-btn').click();
      await sleep(120);
      const owner = window.odCollabMe();
      const alice = window.odCollabAddMember('Alice', 'editor');
      const bob = window.odCollabAddMember('Bob', 'viewer');
      await sleep(80);
      document.querySelector('#od-collab-tabs [data-collab-tab="team"]').click();
      await sleep(100);

      /* Owner sees Delete + Report for other members, nothing for self. */
      const selfRow = document.querySelector('#od-collab-team-list [data-member-id="' + owner.id + '"]');
      const aliceRow = document.querySelector('#od-collab-team-list [data-member-id="' + alice.id + '"]');
      const ownerActions = {
        selfDelete: !!selfRow.querySelector('[data-member-delete]'),
        selfReport: !!selfRow.querySelector('[data-member-report]'),
        aliceDelete: !!aliceRow.querySelector('[data-member-delete="' + alice.id + '"]'),
        aliceDeleteDanger: aliceRow.querySelector('[data-member-delete="' + alice.id + '"]').classList.contains('btn-danger'),
        aliceReport: !!aliceRow.querySelector('[data-member-report="' + alice.id + '"]')
      };
      step('member actions for owner', !ownerActions.selfDelete && !ownerActions.selfReport && ownerActions.aliceDelete &&
        ownerActions.aliceDeleteDanger && ownerActions.aliceReport, JSON.stringify(ownerActions));

      /* Editor/viewer can report but cannot see Delete member buttons. */
      window.odCollabSetActive(alice.id);
      await sleep(100);
      const aliceDeleteCount = document.querySelectorAll('#od-collab-team-list [data-member-delete]').length;
      const aliceReportTargets = [...document.querySelectorAll('#od-collab-team-list [data-member-report]')].map((b) => b.getAttribute('data-member-report'));
      const nonOwnerRemove = window.odCollabRemoveMember(bob.id) === false;
      step('non-owner cannot delete members, can report', aliceDeleteCount === 0 && aliceReportTargets.indexOf(owner.id) >= 0 &&
        aliceReportTargets.indexOf(bob.id) >= 0 && aliceReportTargets.indexOf(alice.id) < 0 && nonOwnerRemove &&
        window.odCollabTeam().length === 3,
        JSON.stringify({ aliceDeleteCount, aliceReportTargets, nonOwnerRemove }));

      /* Owner report flow: cancel, empty reason, valid reason via UI, resolve, delete. */
      window.odCollabSetActive(owner.id);
      await sleep(100);
      let promptAnswer = null;
      let promptMsg = '';
      window.odAskPrompt = async function (msg) { promptMsg = msg; return promptAnswer; };
      const cancelReport = await window.odCollabReportMember(alice.id);
      promptAnswer = '   ';
      const emptyReport = await window.odCollabReportMember(alice.id);
      const noReportsYet = cancelReport === false && emptyReport === false && storedReports().length === 0;
      promptAnswer = 'Repeated spam in comments';
      document.querySelector('#od-collab-team-list [data-member-report="' + alice.id + '"]').click();
      await sleep(120);
      const reps1 = window.odCollabReports();
      const rep1 = reps1[0] || null;
      const wrapVisible = !document.getElementById('od-collab-reports-wrap').hidden;
      const reportText = document.getElementById('od-collab-reports').textContent;
      const reportOk = noReportsYet && reps1.length === 1 && /Alice/.test(promptMsg) && !!rep1 &&
        rep1.reporterId === owner.id && rep1.targetId === alice.id && rep1.targetName === 'Alice' &&
        rep1.reason === 'Repeated spam in comments' && rep1.status === 'open' &&
        wrapVisible && /Report: Alice/.test(reportText) && /Repeated spam in comments/.test(reportText) &&
        /Resolve report/.test(reportText) && /Delete report/.test(reportText) &&
        document.getElementById('od-collab-stat-reports').textContent === '1' &&
        storedReports().length === 1 &&
        window.odCollabEvents().some((e) => /reported Alice: Repeated spam in comments/.test(e.text));
      step('report member + prompt validation', reportOk,
        JSON.stringify({ noReportsYet, reps1, wrapVisible, reportText: reportText.slice(0, 200), stat: document.getElementById('od-collab-stat-reports').textContent }));

      // Resolve the report (green button), then delete it.
      const resolveBtn = [...document.querySelectorAll('#od-collab-reports button')].find((b) => /Resolve report/.test(b.textContent));
      if (resolveBtn) resolveBtn.click();
      await sleep(100);
      const resolved = window.odCollabReports()[0] || {};
      const resolvedText = document.getElementById('od-collab-reports').textContent;
      const resolveOk = resolved.status === 'resolved' && resolved.resolvedBy === owner.name &&
        /Resolved/.test(resolvedText) && !/Resolve report/.test(resolvedText) &&
        document.getElementById('od-collab-stat-reports').textContent === '0' &&
        window.odCollabEvents().some((e) => /resolved report about Alice/.test(e.text));
      const delReportBtn = [...document.querySelectorAll('#od-collab-reports button')].find((b) => /Delete report/.test(b.textContent));
      if (delReportBtn) delReportBtn.click();
      await sleep(100);
      const deleteReportOk = window.odCollabReports().length === 0 && storedReports().length === 0 &&
        document.getElementById('od-collab-reports-wrap').hidden === true;
      step('resolve + delete report', resolveOk && deleteReportOk, JSON.stringify({ resolved, resolvedText: resolvedText.slice(0, 180), deleteReportOk }));

      /* Non-owner reports are visible only to their author (and to owners); owner can resolve. */
      window.odCollabSetActive(alice.id);
      await sleep(80);
      promptAnswer = 'Owner is unresponsive';
      document.querySelector('#od-collab-team-list [data-member-report="' + owner.id + '"]').click();
      await sleep(120);
      const aliceReports = window.odCollabReports();
      const aliceReportView = document.getElementById('od-collab-reports').textContent;
      const aliceViewOk = aliceReports.length === 1 && aliceReports[0].reporterId === alice.id &&
        aliceReports[0].targetId === owner.id && aliceReports[0].reason === 'Owner is unresponsive' &&
        /Report:/.test(aliceReportView) && /Owner is unresponsive/.test(aliceReportView) &&
        !/Resolve report/.test(aliceReportView) && /Delete report/.test(aliceReportView);
      window.odCollabSetActive(owner.id);
      await sleep(100);
      const ownerReportView = document.getElementById('od-collab-reports').textContent;
      const ownerSeesAll = /Owner is unresponsive/.test(ownerReportView) && /Resolve report/.test(ownerReportView) &&
        document.getElementById('od-collab-stat-reports').textContent === '1';
      step('non-owner report visibility + owner review', aliceViewOk && ownerSeesAll,
        JSON.stringify({ aliceReports, aliceReportView: aliceReportView.slice(0, 180), ownerReportView: ownerReportView.slice(0, 180), ownerSeesAll }));

      /* Explicit Delete member button removes Bob; reports are cleared when Delete team runs. */
      const bobDelete = document.querySelector('#od-collab-team-list [data-member-delete="' + bob.id + '"]');
      if (bobDelete) bobDelete.click();
      await sleep(100);
      const bobGone = window.odCollabTeam().length === 2 && !window.odCollabTeam().some((m) => m.id === bob.id);
      window.odAsk = async function () { return true; };
      const delTeam = await window.odCollabDeleteTeam();
      await sleep(180);
      const reportsCleared = delTeam === true && window.odCollabReports().length === 0 && !localStorage.getItem(RKEY) &&
        window.odCollabTeam().length === 1;
      step('delete member button + delete team clears reports', bobGone && reportsCleared,
        JSON.stringify({ bobGone, team: window.odCollabTeam().map((m) => m.name), delTeam, reportsCleared }));
    } catch (e) {
      step('exception', false, (e && e.stack) || e);
    }
    return { steps };
  });

  const expected = ['member actions for owner', 'non-owner cannot delete members, can report', 'report member + prompt validation',
    'resolve + delete report', 'non-owner report visibility + owner review', 'delete member button + delete team clears reports'];
  const failed = Object.entries(r.steps).filter(([, v]) => !v.ok);
  const missing = expected.filter((k) => !r.steps[k]);
  await browser.close();
  if (failed.length || missing.length || pageErrors.length) {
    console.error('fail  collaboration delete/report member: ' + JSON.stringify({ failed, missing, pageErrors: pageErrors.slice(0, 3) }, null, 1));
    process.exit(1);
  }
  console.log('ok    collaboration: Delete member (owner) + Report member with owner resolve/delete and report count');
})().catch((e) => { console.error(e); process.exit(1); });
