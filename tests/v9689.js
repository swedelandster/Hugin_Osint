/* v9.689: Collaboration Team tab can delete the whole team workspace
   (owner-only, confirmation, resets team/roles/access/presence/activity/sync, keeps cases). */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    collaboration delete team: skipped (playwright not installed)'); return; }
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
    const CK = 'hugin_case_management_v1';
    const rawCases = () => JSON.parse(localStorage.getItem(CK) || '{}').cases || [];
    try {
      /* Setup: open panel, add members, create a restricted case with a comment, sync settings. */
      document.getElementById('od-collab-btn').click();
      await sleep(120);
      const owner = window.odCollabMe();
      const alice = window.odCollabAddMember('Alice', 'editor');
      const bob = window.odCollabAddMember('Bob', 'viewer');
      await sleep(80);
      await window.huginCaseNew();
      window.huginCaseField('title', 'Team Case');
      await sleep(80);
      window.huginCaseField('summary', 'keep this case');
      window.odCollabSetCaseRestricted(true);
      window.odCollabSetCaseMemberRole(alice.id, 'editor');
      window.odCollabAddComment('@Alice please check this case', 'case', '');
      await sleep(100);
      // sync config
      document.getElementById('od-collab-endpoint').value = 'https://sync.example.test/team';
      document.getElementById('od-collab-endpoint').dispatchEvent(new Event('change', { bubbles: true }));
      document.getElementById('od-collab-key').value = 'team-key';
      document.getElementById('od-collab-key').dispatchEvent(new Event('change', { bubbles: true }));
      const autoEl = document.getElementById('od-collab-autosync');
      autoEl.checked = true; autoEl.dispatchEvent(new Event('change', { bubbles: true }));
      // switch to Team tab
      document.querySelector('#od-collab-tabs [data-collab-tab="team"]').click();
      await sleep(80);
      const delBtn = document.getElementById('od-collab-team-delete');
      const delHint = document.getElementById('od-collab-team-delete-hint');
      step('delete team control present', !!delBtn && /Delete team/.test(delBtn.textContent) && delBtn.classList.contains('btn-danger') &&
        !delBtn.disabled && /Deletes the team roster/.test(delHint.textContent),
        JSON.stringify({ hasBtn: !!delBtn, cls: delBtn && delBtn.className, disabled: delBtn && delBtn.disabled, hint: delHint && delHint.textContent }));

      /* Non-owner cannot delete (button disabled + function rejected). */
      window.odCollabSetActive(alice.id);
      await sleep(100);
      const nonOwnerDisabled = document.getElementById('od-collab-team-delete').disabled === true &&
        /Only a workspace owner/.test(document.getElementById('od-collab-team-delete-hint').textContent);
      const nonOwnerCall = await window.odCollabDeleteTeam();
      const stillThree = window.odCollabTeam().length === 3 && !!rawCases().find((c) => c.title === 'Team Case' && c.collab && c.collab.restricted === true);
      step('only workspace owner can delete team', nonOwnerDisabled && nonOwnerCall === false && stillThree,
        JSON.stringify({ nonOwnerDisabled, nonOwnerCall, team: window.odCollabTeam().length }));

      /* Back to owner: cancel keeps everything; confirm resets the workspace but keeps the case. */
      window.odCollabSetActive(owner.id);
      await sleep(100);
      let captured = null;
      let answer = false;
      window.odAsk = async function (message, opts) { captured = { message, opts }; return answer; };
      document.getElementById('od-collab-team-delete').click();
      await sleep(100);
      const cancelOk = !!captured && captured.opts && captured.opts.danger === true && captured.opts.title === 'Delete team' &&
        captured.opts.okLabel === 'Delete team' && window.odCollabTeam().length === 3 &&
        !!rawCases().find((c) => c.title === 'Team Case' && c.collab && c.collab.members && c.collab.members[alice.id] === 'editor') &&
        window.odCollabSyncConfig().endpoint === 'https://sync.example.test/team';

      const oldId = owner.id;
      captured = null;
      answer = true;
      document.getElementById('od-collab-team-delete').click();
      await sleep(250);
      const teamAfter = window.odCollabTeam();
      const meAfter = window.odCollabMe();
      const casesAfter = rawCases();
      const keptCase = casesAfter.find((c) => c.id === ((window.huginCaseActive() || {}).id));
      const evAfter = JSON.parse(localStorage.getItem('hugin_collab_events_v1') || '[]');
      const cfgAfter = window.odCollabSyncConfig();
      const presenceAfter = window.odCollabPresence();
      const presenceIds = Object.keys(presenceAfter).map((k) => presenceAfter[k].memberId);
      const panelState = {
        rows: document.querySelectorAll('#od-collab-team-list .od-collab-member').length,
        teamStat: document.getElementById('od-collab-stat-team').textContent,
        teamTabBadge: document.getElementById('od-collab-tab-team-n').textContent,
        endpoint: document.getElementById('od-collab-endpoint').value,
        key: document.getElementById('od-collab-key').value,
        auto: document.getElementById('od-collab-autosync').checked,
        activity: document.getElementById('od-collab-activity').textContent,
        deleteDisabled: document.getElementById('od-collab-team-delete').disabled,
        caseInfo: document.getElementById('od-collab-case-info').textContent
      };
      const confirmOk = !!captured && captured.opts && captured.opts.danger === true && captured.opts.title === 'Delete team' &&
        teamAfter.length === 1 && teamAfter[0].id === oldId && teamAfter[0].role === 'owner' &&
        meAfter && meAfter.id === oldId && meAfter.role === 'owner' &&
        !!keptCase && keptCase.title === 'Team Case' && keptCase.summary === 'keep this case' &&
        !Object.prototype.hasOwnProperty.call(keptCase, 'collab') &&
        Array.isArray(keptCase.comments) && keptCase.comments.length === 1 &&
        !localStorage.getItem('hugin_collab_reads_v1') && !localStorage.getItem('hugin_collab_tombstones_v1') &&
        evAfter.length === 1 && /deleted the team workspace and started a fresh workspace/.test(evAfter[0].text) &&
        cfgAfter.endpoint === '' && cfgAfter.key === '' && cfgAfter.auto === false &&
        presenceIds.length === 1 && presenceIds[0] === oldId &&
        window.odCollabOnlineIds().length === 1 &&
        panelState.rows === 1 && panelState.teamStat === '1' && panelState.teamTabBadge === '1' &&
        panelState.endpoint === '' && panelState.key === '' && panelState.auto === false &&
        /deleted the team workspace/.test(panelState.activity) && panelState.deleteDisabled === false &&
        /your case role: owner/.test(panelState.caseInfo) &&
        window.odCollabCanEditCase() === true && window.odCollabCaseMeta().restricted === false;
      step('delete team resets workspace and keeps cases', cancelOk && confirmOk,
        JSON.stringify({ cancelOk, confirmOk, teamAfter, keptCase: keptCase && { title: keptCase.title, summary: keptCase.summary, collab: keptCase.collab, comments: (keptCase.comments || []).length }, evAfter: evAfter.map((e) => e.text), cfgAfter, presenceIds, panelState }));

      /* Fresh workspace accepts new members again. */
      const newMember = window.odCollabAddMember('New Analyst', 'editor');
      await sleep(80);
      step('fresh workspace after delete', !!newMember && window.odCollabTeam().length === 2 &&
        document.querySelectorAll('#od-collab-team-list .od-collab-member').length === 2,
        JSON.stringify({ newMember: newMember && newMember.name, team: window.odCollabTeam().map((m) => m.name) }));
    } catch (e) {
      step('exception', false, (e && e.stack) || e);
    }
    return { steps };
  });

  const expected = ['delete team control present', 'only workspace owner can delete team',
    'delete team resets workspace and keeps cases', 'fresh workspace after delete'];
  const failed = Object.entries(r.steps).filter(([, v]) => !v.ok);
  const missing = expected.filter((k) => !r.steps[k]);
  await browser.close();
  if (failed.length || missing.length || pageErrors.length) {
    console.error('fail  collaboration delete team: ' + JSON.stringify({ failed, missing, pageErrors: pageErrors.slice(0, 3) }, null, 1));
    process.exit(1);
  }
  console.log('ok    collaboration: delete team (owner-only, confirmed, resets roster/access/presence/activity/sync, keeps cases)');
})().catch((e) => { console.error(e); process.exit(1); });
