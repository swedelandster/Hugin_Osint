/* v9.687: collaboration follow-ups - case/finding comments with @mentions and
   unread badge, per-case access roles + single-case export, live presence and
   soft editing status. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    collaboration comments/access/presence: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(4500);

  const r = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    const steps = {};
    const step = (name, ok, detail) => steps[name] = { ok: !!ok, detail: detail == null ? '' : String(detail).slice(0, 700) };
    const CK = 'hugin_case_management_v1';
    const rawCases = () => JSON.parse(localStorage.getItem(CK) || '{}').cases || [];
    const activeRaw = () => {
      const id = (window.huginCaseActive() || {}).id;
      return rawCases().find((c) => c.id === id) || null;
    };
    try {
      /* Open panel, add Alice (editor) and Bob (viewer), create a case + finding. */
      document.getElementById('od-collab-btn').click();
      await sleep(100);
      const owner = window.odCollabMe();
      const alice = window.odCollabAddMember('Alice', 'editor');
      const bob = window.odCollabAddMember('Bob', 'viewer');
      await sleep(60);
      await window.huginCaseNew();
      window.huginCaseField('title', 'Collab Core');
      await sleep(80);
      document.getElementById('hc-finding-title').value = 'Exposed DB';
      document.getElementById('hc-finding-type').value = 'ip';
      document.getElementById('hc-finding-value').value = '10.0.0.1';
      document.getElementById('hc-finding-desc').value = 'port 5432';
      await window.huginFindingAdd();
      await sleep(100);
      const finding = ((window.huginCaseActive() || {}).findings || [])[0] || null;
      const surfaces = {
        presenceList: !!document.getElementById('od-collab-presence-list'),
        restrict: !!document.getElementById('od-collab-restrict'),
        caseMembers: !!document.getElementById('od-collab-case-members'),
        caseExport: !!document.getElementById('od-collab-case-export'),
        commentTarget: !!document.getElementById('od-collab-comment-target'),
        commentText: !!document.getElementById('od-collab-comment-text'),
        commentAdd: !!document.getElementById('od-collab-comment-add'),
        commentList: !!document.getElementById('od-collab-comment-list')
      };
      step('new collaboration surfaces', !!finding && Object.keys(surfaces).every((k) => surfaces[k]) && !document.querySelector('#od-collab-panel [title]'),
        JSON.stringify({ finding: finding && finding.title, surfaces }));
      // Reopen the panel so it renders the newly created active case.
      window.odCollabClose();
      window.odCollabOpen();
      await sleep(120);

      /* Add a comment on the case with @Alice mention via the panel UI. */
      document.getElementById('od-collab-comment-target').value = 'case:';
      document.getElementById('od-collab-comment-text').value = 'Please review this case @Alice';
      document.getElementById('od-collab-comment-add').click();
      await sleep(120);
      const afterCaseComment = activeRaw();
      const cCase = (afterCaseComment.comments || [])[0] || null;
      const listText1 = document.getElementById('od-collab-comment-list').textContent;
      const mentionSpan = document.querySelector('#od-collab-comment-list .od-collab-mention');
      step('case comment + mention',
        !!cCase && cCase.targetType === 'case' && cCase.text.indexOf('@Alice') >= 0 &&
        Array.isArray(cCase.mentions) && cCase.mentions.indexOf(alice.id) >= 0 &&
        document.getElementById('od-collab-comment-text').value === '' &&
        /Please review this case/.test(listText1) && !!mentionSpan && mentionSpan.textContent === '@Alice' &&
        window.odCollabEvents().some((e) => /commented on case/.test(e.text)),
        JSON.stringify({ comment: cCase, listText1, mention: mentionSpan && mentionSpan.textContent }));

      /* Add a comment on the finding with @Bob mention via target selector. */
      const targetValue = 'finding:' + (finding && finding.id);
      const tsel = document.getElementById('od-collab-comment-target');
      tsel.value = targetValue;
      document.getElementById('od-collab-comment-text').value = 'Finding note for @Bob';
      document.getElementById('od-collab-comment-add').click();
      await sleep(120);
      const afterFindingComment = activeRaw();
      const comments2 = afterFindingComment.comments || [];
      const cFinding = comments2[comments2.length - 1] || null;
      const listText2 = document.getElementById('od-collab-comment-list').textContent;
      step('finding comment + mention',
        comments2.length === 2 && !!cFinding && cFinding.targetType === 'finding' &&
        cFinding.targetId === finding.id && /Exposed DB/.test(cFinding.targetTitle) &&
        Array.isArray(cFinding.mentions) && cFinding.mentions.indexOf(bob.id) >= 0 &&
        /Finding: Exposed DB/.test(listText2) && /Finding note for @Bob/.test(listText2),
        JSON.stringify({ cFinding, listText2: listText2.slice(0, 200) }));

      /* Viewer Bob can read but cannot write comments. */
      window.odCollabSetActive(bob.id);
      await sleep(80);
      const bobComment = window.odCollabAddComment('Bob should not write', 'case', '');
      await sleep(60);
      const bobCount = (activeRaw().comments || []).length;
      const bobStatus = document.getElementById('od-collab-comment-status').textContent;
      const bobTargetDisabled = document.getElementById('od-collab-comment-target').disabled && document.getElementById('od-collab-comment-text').disabled;
      step('viewer read-only comments', bobComment === false && bobCount === 2 && /cannot write comments/.test(bobStatus) && bobTargetDisabled,
        JSON.stringify({ bobComment, bobCount, bobStatus, bobTargetDisabled }));

      /* Alice comments mentioning the owner; closing panel + switching to owner shows unread badge. */
      window.odCollabSetActive(alice.id);
      await sleep(80);
      const c3 = window.odCollabAddComment('@' + owner.name + ' please check my note', 'case', '');
      await sleep(100);
      window.odCollabClose();
      window.odCollabSetActive(owner.id);
      await sleep(100);
      const badgeUnread = {
        hidden: document.getElementById('od-collab-badge').hidden,
        text: document.getElementById('od-collab-badge').textContent,
        cls: document.getElementById('od-collab-badge').className,
        count: window.odCollabUnreadComments()
      };
      const unreadOk = !!c3 && badgeUnread.hidden === false && badgeUnread.text === '1' &&
        /unread/.test(badgeUnread.cls) && badgeUnread.count === 1;
      // Opening the panel renders comments and marks them read for the active user.
      document.getElementById('od-collab-btn').click();
      await sleep(150);
      const badgeAfterOpen = {
        hidden: document.getElementById('od-collab-badge').hidden,
        text: document.getElementById('od-collab-badge').textContent,
        cls: document.getElementById('od-collab-badge').className,
        count: window.odCollabUnreadComments()
      };
      const mentionCard = document.querySelector('#od-collab-comment-list .od-collab-comment.is-mention');
      const mentionSpan2 = mentionCard ? mentionCard.querySelector('.od-collab-mention') : null;
      const unreadAfterOk = badgeAfterOpen.count === 0 && !/unread/.test(badgeAfterOpen.cls) &&
        !!mentionCard && /Mentions you/.test(mentionCard.textContent) &&
        !!mentionSpan2 && mentionSpan2.textContent === '@' + owner.name &&
        /@Alice/.test(document.getElementById('od-collab-comment-list').textContent);
      step('mentions, unread badge and mark-read', unreadOk && unreadAfterOk,
        JSON.stringify({ unreadOk, badgeUnread, unreadAfterOk, badgeAfterOpen, mentionCard: mentionCard && mentionCard.textContent.slice(0, 140) }));

      /* Live presence + soft editing lock from a simulated peer tab. */
      const activeCaseId = activeRaw().id;
      const pres = JSON.parse(localStorage.getItem('hugin_collab_presence_v1') || '{}');
      pres['t_peer'] = {
        memberId: alice.id, at: Date.now(), caseId: activeCaseId, caseTitle: 'Collab Core',
        view: 'Case Management', editingCaseId: activeCaseId
      };
      const presRaw = JSON.stringify(pres);
      localStorage.setItem('hugin_collab_presence_v1', presRaw);
      window.dispatchEvent(new StorageEvent('storage', { key: 'hugin_collab_presence_v1', newValue: presRaw }));
      await sleep(140);
      const presenceText = document.getElementById('od-collab-presence-list').textContent;
      const lockText = document.getElementById('od-collab-case-lock').textContent;
      const online = window.odCollabOnlineIds();
      const peerPresenceOk = /Alice/.test(presenceText) && /Case: Collab Core/.test(presenceText) &&
        /Editing: this case/.test(presenceText) && /Tab: Case Management/.test(presenceText) &&
        /Editing now: Alice/.test(lockText) && online.indexOf(alice.id) >= 0;
      // Own edit marks the active tab as editing this case.
      window.huginCaseField('summary', 'presence test');
      await sleep(420);
      const ownPresence = Object.keys(window.odCollabPresence()).map((k) => window.odCollabPresence()[k])
        .some((p) => p.memberId === owner.id && p.editingCaseId === activeCaseId);
      const summarySaved = (activeRaw().summary || '') === 'presence test';
      // Remove the simulated peer again.
      const pres2 = JSON.parse(localStorage.getItem('hugin_collab_presence_v1') || '{}');
      delete pres2['t_peer'];
      const presRaw2 = JSON.stringify(pres2);
      localStorage.setItem('hugin_collab_presence_v1', presRaw2);
      window.dispatchEvent(new StorageEvent('storage', { key: 'hugin_collab_presence_v1', newValue: presRaw2 }));
      await sleep(120);
      const lockCleared = document.getElementById('od-collab-case-lock').textContent === '';
      step('presence and editing lock',
        peerPresenceOk && ownPresence && summarySaved && lockCleared,
        JSON.stringify({ presenceText: presenceText.slice(0, 200), lockText, ownPresence, summarySaved, lockCleared, online }));

      /* Case-specific access: restrict, block non-listed editor, grant editor, viewer cap, case owner. */
      const restrictEl = document.getElementById('od-collab-restrict');
      const initialRestrict = { disabled: restrictEl.disabled, checked: restrictEl.checked, rows: document.querySelectorAll('#od-collab-case-members .od-collab-case-member').length };
      restrictEl.checked = true;
      restrictEl.dispatchEvent(new Event('change', { bubbles: true }));
      await sleep(150);
      const restrictedRaw = activeRaw();
      const restrictSaved = restrictedRaw.collab && restrictedRaw.collab.restricted === true;
      window.odCollabSetActive(alice.id);
      await sleep(100);
      const aliceCut = {
        role: window.odCollabCaseRole(),
        canEdit: window.odCollabCanEditCase(),
        info: document.getElementById('od-collab-case-info').textContent,
        commentMsg: document.getElementById('od-collab-comment-case').textContent
      };
      const beforeBlocked = activeRaw().summary;
      const blockedEdit = window.huginCaseField('summary', 'blocked by restriction');
      await sleep(80);
      const blockedComment = window.odCollabAddComment('should be blocked', 'case', '');
      await sleep(60);
      const afterBlocked = activeRaw();
      const blockOk = window.odCollabSetCaseRestricted(false) === false;
      const blockOk2 = window.odCollabSetCaseMemberRole(bob.id, 'owner') === false;
      const restrictedBlocked = aliceCut.role === 'none' && aliceCut.canEdit === false &&
        /your case role: none/.test(aliceCut.info) && /not on the access list/.test(aliceCut.commentMsg) &&
        blockedEdit === false && (afterBlocked.summary || '') === (beforeBlocked || '') &&
        blockedComment === false && (afterBlocked.comments || []).length === 3 && blockOk && blockOk2;

      /* Owner grants Alice case editor; Alice can edit but cannot manage case access. */
      window.odCollabSetActive(owner.id);
      await sleep(80);
      const grantEditor = window.odCollabSetCaseMemberRole(alice.id, 'editor') === true;
      const setBobViewer = window.odCollabSetCaseMemberRole(bob.id, 'viewer') === true;
      window.odCollabSetActive(alice.id);
      await sleep(80);
      const aliceEditor = { role: window.odCollabCaseRole(), canEdit: window.odCollabCanEditCase() };
      window.huginCaseField('summary', 'alice allowed');
      await sleep(100);
      const aliceSummary = activeRaw().summary;
      const cannotManage = window.odCollabSetCaseRestricted(false) === false && activeRaw().collab.restricted === true;
      const restrictedEditorOk = grantEditor && setBobViewer && aliceEditor.role === 'editor' && aliceEditor.canEdit === true &&
        aliceSummary === 'alice allowed' && cannotManage;

      /* Owner changes Alice to case viewer -> edits blocked. */
      window.odCollabSetActive(owner.id);
      await sleep(80);
      window.odCollabSetCaseMemberRole(alice.id, 'viewer');
      window.odCollabSetActive(alice.id);
      await sleep(80);
      const aliceViewerRole = window.odCollabCaseRole();
      const aliceViewerEdit = window.huginCaseField('summary', 'viewer blocked');
      await sleep(80);
      const viewerBlockedOk = aliceViewerRole === 'viewer' && aliceViewerEdit === false && activeRaw().summary === 'alice allowed';

      /* Workspace viewer Bob stays read-only even if listed as case owner. */
      window.odCollabSetActive(owner.id);
      await sleep(80);
      window.odCollabSetCaseMemberRole(bob.id, 'owner');
      window.odCollabSetActive(bob.id);
      await sleep(80);
      const bobRole = window.odCollabCaseRole();
      const bobEdit = window.huginCaseField('summary', 'bob blocked');
      await sleep(60);
      const bobCapOk = bobRole === 'viewer' && bobEdit === false && activeRaw().summary === 'alice allowed';

      /* Case owner (workspace editor Alice) can manage access and open the case again. */
      window.odCollabSetActive(owner.id);
      await sleep(80);
      window.odCollabSetCaseMemberRole(alice.id, 'owner');
      window.odCollabSetActive(alice.id);
      await sleep(80);
      const aliceOwnerRole = window.odCollabCaseRole();
      const aliceCanManage = window.odCollabCanManageCase();
      const aliceChangesAccess = window.odCollabSetCaseRestricted(false) === true && activeRaw().collab.restricted === false;
      window.odCollabSetActive(owner.id);
      await sleep(80);
      step('per-case access roles',
        initialRestrict.disabled === false && initialRestrict.checked === false && initialRestrict.rows === 3 && restrictSaved &&
        restrictedBlocked && restrictedEditorOk && viewerBlockedOk && bobCapOk &&
        aliceOwnerRole === 'owner' && aliceCanManage === true && aliceChangesAccess,
        JSON.stringify({ initialRestrict, restrictSaved, aliceCut, blockedEdit, blockedComment, blockOk, blockOk2, grantEditor, setBobViewer, aliceEditor, aliceSummary, cannotManage, aliceViewerRole, aliceViewerEdit, bobRole, bobEdit, aliceOwnerRole, aliceCanManage, aliceChangesAccess }));

      /* Single-case export with team context. */
      const caseExp = JSON.parse(window.odCollabExportCaseJson());
      const downloads = [];
      const realCreate = URL.createObjectURL;
      const realClick = HTMLAnchorElement.prototype.click;
      URL.createObjectURL = () => 'blob:test';
      HTMLAnchorElement.prototype.click = function () { downloads.push(this.download); };
      document.getElementById('od-collab-case-export').click();
      URL.createObjectURL = realCreate;
      HTMLAnchorElement.prototype.click = realClick;
      step('single-case export with team',
        caseExp.app === 'Hugin Collab Workspace' && caseExp.scope === 'case' && caseExp.cases.length === 1 &&
        caseExp.cases[0].id === activeCaseId && caseExp.team.some((m) => m.id === alice.id) && caseExp.team.some((m) => m.id === bob.id) &&
        downloads.length === 1 && new RegExp('^hugin-case-' + activeCaseId + '.*\\.hugin-collab\\.json$').test(downloads[0]) &&
        /Case exported with team context/.test(document.getElementById('od-collab-case-status').textContent),
        JSON.stringify({ scope: caseExp.scope, cases: caseExp.cases.length, team: caseExp.team.length, downloads, status: document.getElementById('od-collab-case-status').textContent }));
    } catch (e) {
      step('exception', false, (e && e.stack) || e);
    }
    return { steps };
  });

  const expected = ['new collaboration surfaces', 'case comment + mention', 'finding comment + mention', 'viewer read-only comments',
    'mentions, unread badge and mark-read', 'presence and editing lock', 'per-case access roles', 'single-case export with team'];
  const failed = Object.entries(r.steps).filter(([, v]) => !v.ok);
  const missing = expected.filter((k) => !r.steps[k]);
  await browser.close();
  if (failed.length || missing.length || pageErrors.length) {
    console.error('fail  collaboration follow-ups: ' + JSON.stringify({ failed, missing, pageErrors: pageErrors.slice(0, 3) }, null, 1));
    process.exit(1);
  }
  console.log('ok    collaboration: case/finding comments + @mentions/unread badge, per-case access roles + case export, presence/editing lock');
})().catch((e) => { console.error(e); process.exit(1); });
