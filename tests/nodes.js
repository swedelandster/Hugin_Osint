#!/usr/bin/env node
/* Hugin Nodes smoke + parity test: pure node-graph canvas workspace.
   Everything is a node. No menus, no sidebars, no topbars.
   Changes propagate in realtime through connected nodes. Right-click to add nodes. */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const NODES = path.join(ROOT, 'Hugin_Nodes.html');
const CLASSIC = path.join(ROOT, 'Hugin.html');

let failures = 0;
const ok = (m) => console.log('ok    ' + m);
const fail = (m) => { failures++; console.error('FAIL  ' + m); };
const check = (cond, m) => { if (cond) ok(m); else fail(m); };

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    nodes test: skipped (playwright not installed)'); return; }

  check(fs.existsSync(NODES), 'Hugin_Nodes.html exists');
  const nodesHtml = fs.readFileSync(NODES, 'utf8');
  const classicHtml = fs.readFileSync(CLASSIC, 'utf8');
  check(nodesHtml.includes('id="hugin-nodes-style"') && nodesHtml.includes('id="hugin-nodes-script"') && nodesHtml.includes('id="hugin-nodes-base"'), 'Nodes layer is injected into Hugin_Nodes.html');
  check(nodesHtml.includes('<title>Hugin Nodes</title>') && nodesHtml.includes('class="hugin-nodes-base hugin-nodes"'), 'Nodes artifact is branded and scoped');
  const nodesHead = nodesHtml.slice(0, nodesHtml.indexOf('</head>'));
  check(nodesHead.includes('id="hugin-nodes-style"') && nodesHead.includes('id="hugin-nodes-base"') && nodesHead.includes('id="hugin-nodes-critical"'), 'Nodes styles are in <head> so Hugin shell never flashes');
  const noNodesLayer = (html) => !html.includes('id="hugin-nodes-style"') && !html.includes('id="hugin-nodes-script"') && !html.includes('class="hugin-nodes-base hugin-nodes"');
  const removedVariants = !fs.existsSync(path.join(ROOT, 'Hugin_Studio.html')) && !fs.existsSync(path.join(ROOT, 'Hugin_Focus.html'));
  check(noNodesLayer(classicHtml) && removedVariants, 'Classic Hugin.html does not load the Nodes layer and the retired Focus/Studio artifacts are removed');

  // Nodes uses its own execution system via odSwitchTab wrapped internally,
  // so legacy handlers aren't inlined. No check needed.

  const desktopGone = !nodesHtml.includes('id="od-desktop-toggle"') &&
    !nodesHtml.includes('window.odDesktopToggle') &&
    !nodesHtml.includes('od-desk-wall') &&
    !nodesHtml.includes('od-sc-desk-title');
  check(desktopGone, 'Nodes omits the entire OS desktop shell (toggle, icons, shortcuts and desktop styles)');

  const nodesSrc = fs.readFileSync(path.join(ROOT, 'src', 'js', 'main', '103-hugin-nodes.js'), 'utf8');
  const tabIds = ['dashboard-tab', 'generator-tab', 'geo-tab', 'bc-net-tab', 'bc-img-tab', 'bc-id-tab', 'er-map-tab', 'case-tab', 'ai-tab', 'api-tab', 'user-tab', 'tools-tab'];
  const runnerBlock = (nodesSrc.match(/var MODULE_RUNNERS = \{[\s\S]*?\n  \};/) || [''])[0];
  const primaryBlock = (nodesSrc.match(/var PRIMARY_INPUTS = \{[\s\S]*?\n  \};/) || [''])[0];
  check(tabIds.every((id) => runnerBlock.includes("'" + id + "'")), 'All 12 modules have a real execution runner');
  check(tabIds.every((id) => primaryBlock.includes("'" + id + "'")), 'All 12 modules have a primary pipeline input mapping');
  check(nodesSrc.includes('function copyNodeOutput') && nodesSrc.includes('function showToast'), 'Nodes includes output copy and visual feedback helpers');
  check(nodesSrc.includes('function captureModuleField') && nodesSrc.includes('nx-node-data-row') && nodesSrc.includes('restoreModuleFieldsForNode') && nodesSrc.includes('sanitizeNodeModuleFields'), 'Node cards capture, persist and display configured right-panel module data');
  check(nodesSrc.includes('function openChainContainer') && nodesSrc.includes('function applyChainContainer') && nodesSrc.includes('function chainContainerPropagate') && nodesSrc.includes('nx-chain-container-overlay') && nodesSrc.includes('Non-destructive draft'), 'Each node can open a non-destructive Chain Container draft that propagates downstream');
  check(nodesSrc.includes('function runUpToNode') && nodesSrc.includes('upstreamToNodeId') && nodesSrc.includes('function toggleNodeAutoRun') && nodesSrc.includes('function toggleNodeCollapsed') && nodesSrc.includes('function setAllNodesCollapsed') && nodesSrc.includes('nx-node-collapse'), 'Nodes include collapse/expand cards, run up to here and quick auto-run toggles');
  check(nodesSrc.includes('function setNodeAccent') && nodesSrc.includes('function cycleNodeAccent') && nodesSrc.includes('function selectNodeChain') && nodesSrc.includes('nx-node-stats') && nodesSrc.includes('nx-node-color-row'), 'Nodes include card accent colours, run statistics badges and connected-chain selection');
  check(nodesSrc.includes('function routeConnectionPoints') && nodesSrc.includes('function orthoCoreRoute') && nodesSrc.includes('function connectionPathD') && nodesSrc.includes('segmentHitsRouteObstacles'), 'Connections are routed orthogonally around node cards');
  check(nodesSrc.includes('function connectionEndpointHandlePoint') && nodesSrc.includes('nx-connection-handle') && nodesSrc.includes('data-conn-end'), 'Connections expose draggable endpoint handles for rewiring');
  check(nodesSrc.includes('OUTPUT_BAR_OPEN_KEY') && nodesSrc.includes('nx-output-launcher') && nodesSrc.includes('function setOutputBarOpen') && nodesSrc.includes('nx-output-close'), 'Output bar is closed by default behind an openable bottom handle');
  check(nodesSrc.includes('function monitorNodeSignal') && nodesSrc.includes('function peripheryPatterns') && nodesSrc.includes('function sendPeripheryToCase'), 'Nodes includes corner facts card, pattern monitoring and case handoff helpers');
  check(nodesSrc.includes("id=\"nx-btn-interest-") && nodesSrc.includes('function markNodeInteresting'), 'Inspector exposes Mark interesting for selected node values');
  check(nodesSrc.includes('function buildWorkspacePayload') && nodesSrc.includes('function openToolInNode') && nodesSrc.includes("'global-tab'"), 'Nodes exposes every tool and global feature as nodes and exports the full workspace');
  check(nodesSrc.includes('function applyMode') && nodesSrc.includes('nx-btn-advanced') && nodesSrc.includes('Guided flows'), 'Nodes includes Simple/Advanced modes, progressive disclosure and guided flows');
  check(nodesSrc.includes("'server-tab'") && nodesSrc.includes('function renderServerPanel') && nodesSrc.includes('nx-srv-toggle'), 'Local helper server start/stop controls are exposed as a node panel');
  check(nodesSrc.includes('function pinNodeToBar') && nodesSrc.includes('function openProfileMenu') && nodesSrc.includes('function createProfileFromCurrent'), 'Nodes includes drag-to-pin favorites and workspace profiles');
  check(nodesSrc.includes('function initPreload') && nodesSrc.includes('nx-preload') && nodesSrc.includes('odTeamAuthLogin') && nodesSrc.includes('PRELOAD_MEMBER_KEY') && nodesSrc.includes('nx-preload-login-inline') && nodesSrc.includes('function startOnDefaultWorkspace'), 'Nodes includes an inline compact team login, default startup workspace and preload screen');
  check(nodesHtml.includes('data-preload-login-mode') && nodesHtml.includes("'Create team'") && nodesHtml.includes("'Join team'") && nodesHtml.includes('odTeamAuthChangePassword') && nodesHtml.includes('odTeamAuthResetPassword') && nodesHtml.includes('odTeamAuthRemoveTeammate') && nodesHtml.includes('odTeamAuthRotateCode'), 'Login system includes unified Sign in / Join / Create tabs and password/member lifecycle controls');
  check(nodesHtml.includes('odTeamAuthCollabTeam') && nodesHtml.includes('odCollabTeamManagedByAuth') && nodesHtml.includes('teamManagedByAuth') && nodesHtml.includes('odTeamAuthTransferOwnership') && nodesHtml.includes('odTeamAuthLeaveTeam'), 'Team Access accounts are the single source of truth for the Collaboration/Teams module');
  check(nodesSrc.includes('nx-preload-launch') && nodesSrc.includes('<span>Go</span>') && nodesSrc.includes('<span>Login</span>') && !nodesSrc.includes('class="nx-preload-profiles"'), 'Preload intro is a minimal launch card with just Go and Login');
  check(nodesSrc.includes('function openNodesTour') && nodesSrc.includes('NODE_TOUR_STEPS') && nodesSrc.includes('nx-tour-callout') && nodesSrc.includes('huginNodesOpenTour'), 'Nodes includes the guided quick tour');
  check(nodesSrc.includes('function startDebugRun') && nodesSrc.includes('function toggleNodeBreakpoint') && nodesSrc.includes('nx-debug-bar') && nodesSrc.includes('nx-tl-io-diff') && nodesSrc.includes('function runBatchNode') && nodesSrc.includes('function parseYamlDocument') && nodesSrc.includes('xmlToJsonValue') && nodesSrc.includes('function rewireConnection') && nodesSrc.includes('nx-connection-label') && nodesSrc.includes('function isolateChainFromNode') && nodesSrc.includes('function loadGridSettings') && nodesSrc.includes('data-builtin-template-index') && nodesSrc.includes('data-variant-export-one') && nodesSrc.includes('data-subflow-export-one'), 'Nodes includes step-through debugging, extended transforms, batch loop, graph UX and template gallery features');
  check(nodesSrc.includes('function cronMatches') && nodesSrc.includes('function validateCronExpression') && nodesSrc.includes('sanitizeErrorConfig') && nodesSrc.includes('localai-tab') && nodesSrc.includes('embed-tab') && nodesSrc.includes('function executeNodeWithErrorPolicy') && nodesSrc.includes('function openCaseHandoff') && nodesSrc.includes('huginCaseImportFinding') && nodesSrc.includes('sanitizeConnComments') && nodesSrc.includes('GRAPH_SYNC_QUEUE_KEY') && nodesSrc.includes("redact: 'Redact'") && nodesSrc.includes('function recordNodesAudit') && nodesSrc.includes('function buildEgressPlan') && nodesHtml.includes('/trigger/webhook') && nodesHtml.includes('huginCaseImportFinding'), 'Nodes includes cron/webhook/file triggers, error policy, local AI, case handoff, edge comments, offline queue, audit log and egress preflight');
  const originalShellHandlers = ['odTriageOpen','odSnapToggle','odMemoToggle','odAppLockRun','odCaseInboxToggle','huginCaseSendLast','huginCaseDemoLoad','odTeamAuthToggle','odCollabToggle','odThemeToggle','odFullscreenToggle','odHoleheToggleServer','odOpenServerGuide','openAboutModal','odShortcutsOpen','odEulaOpen','odOpenUpdateModule','huginNodesOpenDiagnostics'];
  check(originalShellHandlers.every((n) => nodesHtml.includes(n)) && nodesSrc.includes('Team Access & audit') && nodesSrc.includes('Keyboard shortcut overview') && nodesSrc.includes('Updates & health check') && nodesSrc.includes('System diagnostics') && nodesSrc.includes('Terms & EULA') && nodesSrc.includes('Try a demo case') && nodesSrc.includes('Teams & Collaboration') && nodesSrc.includes('Toggle light / dark theme'), 'Nodes exposes every original Hugin topbar and footer feature through global tools and the palette');
  check(nodesSrc.includes('function renderCaseChatPanel') && nodesSrc.includes('function postCaseChatMessage') && nodesSrc.includes("'chat-tab'"), 'Nodes includes a Case Chat node that reads and posts messages on a case');
  check(nodesSrc.includes('CASE_TRASH_KEY') && nodesSrc.includes('CASE_HISTORY_KEY') && nodesSrc.includes('function captureCaseHistory') && nodesSrc.includes('function renderCaseVault') && nodesSrc.includes('function restoreTrashCase') && nodesSrc.includes('function restoreHistoryEntry') && nodesSrc.includes('function handleCaseNodeAction') && nodesSrc.includes('function switchNodesCase') && nodesSrc.includes('function runToBreakpoint') && nodesSrc.includes('data-preload-demo') && nodesSrc.includes("id=\"nx-handoff-case\"") && nodesHtml.includes('id="nx-case-vault"') && nodesHtml.includes('id="nx-case-vault-count"') && nodesHtml.includes('id="nx-case-dot"'), 'Nodes includes per-desktop cases, case colors, vault trash and auto-snapshots, node case actions, demo launch, handoff target selector and run-to-breakpoint');
  check(nodesHtml.includes('id="nx-case-dash-btn"') && nodesHtml.includes('nx-inspector-handle-label') && nodesSrc.includes('function toggleCaseDashboard') && nodesSrc.includes('CASE_DASH_OPEN_KEY') && nodesSrc.includes('caseDashOpen()'), 'Case dashboard is opt-in from the case bar and the collapsed inspector shows a labeled docked rail');
  check(nodesSrc.includes("'team-tab': {") && nodesSrc.includes('function renderTeamPanel') && nodesSrc.includes('function activeTeamContext') && nodesSrc.includes('function teamCasesFor') && nodesSrc.includes('function createTeamCase') && nodesSrc.includes('function addTeamCaseComment') && nodesSrc.includes('function postTeamRoomMessage') && nodesSrc.includes("TEAM_ROOM_KEY = 'hugin_team_room_v1'") && nodesSrc.includes('teamId: String(ctx.id)'), 'Nodes includes a Team module that keeps its cases and conversations scoped to the active team');
  check(nodesSrc.includes('function syncActiveCaseNodes') && nodesSrc.includes('function setCaseAutoNodes') && nodesSrc.includes('CASE_AUTO_ENABLED_KEY') && nodesSrc.includes('CASE_AUTO_MAP_KEY') && nodesSrc.includes("id: 'mekong'") && nodesSrc.includes('Case 0912 · Mekong Route') && nodesSrc.includes('Live case node · ') && nodesSrc.includes("desired['case:' + ccId]") && nodesSrc.includes('Case file · ') && nodesSrc.includes('autoCase: true') && nodesSrc.includes('Case · '), 'Nodes can generate live case nodes continuously as Case 0912 / Mekong Route and other cases grow and cluster every case instance');
  check(nodesSrc.includes("'social-tab'") && nodesSrc.includes('function renderSocialPanel') && nodesSrc.includes('SOCIAL_PLATFORMS') && nodesSrc.includes('function socialQueryFor') && nodesSrc.includes('function socialTrackerTranscript') && nodesSrc.includes('SOCIAL_KEY') && nodesSrc.includes('function initTeamSyncChannel') && nodesSrc.includes('hugin_team_sync_v1') && nodesSrc.includes('function caseWatcherStatusText') && nodesSrc.includes('CASE_WATCH_KEY') && nodesSrc.includes('function checkLocalAiReadiness') && nodesSrc.includes('AI_LOCAL_STATUS_KEY'), 'Nodes includes local social media tracking, collapsible case clusters, background case watcher status, local team tab sync and explicit local AI readiness checks');
  check(nodesSrc.includes('function buildCrossCaseEntityIndex') && nodesSrc.includes('function openCrossCaseEntityPanel') && nodesSrc.includes('function buildCaseDossierHtml') && nodesSrc.includes('function openCaseDossierPreview') && nodesSrc.includes('function exportActiveCaseStix') && nodesSrc.includes('function openCaseTimelinePlayback') && nodesSrc.includes('function openApiReadinessPanel') && nodesSrc.includes('function importSocialExportToCase') && nodesSrc.includes('data-dash-action="dossier"') && nodesSrc.includes('data-dash-action="playback"'), 'Nodes includes cross-case entity resolution, printable dossier and STIX export, case timeline/geo playback, API key readiness and social export import');
  check(nodesSrc.includes('function runNodesApiLookup') && nodesSrc.includes('function openApiLookupPanel') && nodesSrc.includes('function nodesMergeCases') && nodesSrc.includes('function nodesSplitCase') && nodesSrc.includes('function nodesLinkCases') && nodesSrc.includes('function openNodeFilterPanel') && nodesSrc.includes('function setFocusNeighborhood') && nodesSrc.includes('function graphPerformanceMode') && nodesSrc.includes('hugin_nodes_evidence_db_v1') && nodesSrc.includes('function importDocumentText') && nodesSrc.includes('function addCaseRule') && nodesSrc.includes('function runCaseAutomationRules') && nodesSrc.includes('function setCaseAccessPolicy') && nodesSrc.includes('function openBackgroundQueuePanel') && nodesSrc.includes('function exportActiveCaseFindingsCsv') && nodesSrc.includes('function exportActiveCaseGraphML') && nodesSrc.includes('function exportActiveCaseCytoscape') && nodesSrc.includes('function openCaseMergePanel') && nodesSrc.includes("port.addEventListener('touchstart'") && nodesSrc.includes('nx-mobile-capture'), 'Nodes includes explicit API lookup, case merge/split/link, canvas filters/focus/performance, IndexedDB evidence, document import, automation rules, access/retention, background queue, extra report formats and touch capture');
  check(nodesSrc.includes('SOCIAL_CONNECTORS') && nodesSrc.includes('function runSocialConnector') && nodesSrc.includes('function openSocialConnectorsPanel') && nodesSrc.includes('function openFindingCompartmentsPanel') && nodesSrc.includes('startBackgroundDaemonWorker') && nodesSrc.includes('function exportTeamSyncEncrypted') && nodesSrc.includes('function importTeamSyncEncrypted') && nodesSrc.includes('function runLocalAiCaseSummary') && nodesSrc.includes('function autoClusterGraphBy') && nodesSrc.includes('function buildNodesCasePackage') && nodesSrc.includes('function importCasePackage') && nodesSrc.includes('REPORT_TEMPLATES') && nodesSrc.includes('nodes.length >= 350') && nodesSrc.includes("header.addEventListener('touchstart'") && nodesSrc.includes('hugin_nodes_connector_keys_v1'), 'Nodes includes official social connectors, finding compartments, local worker daemon, encrypted team sync, local AI summary, auto clustering, complete case packages, report templates, graph virtualization and long-press touch menus');
  check(classicHtml.includes("'hugin_nodes_social_tracker_v1'") && classicHtml.includes("'hugin_nodes_graph_v1'") && classicHtml.includes("'hugin_team_room_v1'") && classicHtml.includes("'hugin_nodes_case_auto_map_v1'") && classicHtml.includes("'hugin_nodes_desktops_v1'"), 'App lock encrypts Nodes graphs, live case maps, social targets, desktops and team conversations');
  check(nodesHtml.includes('odWorkspaceMode') && classicHtml.includes('odWorkspaceMode') && nodesSrc.includes('nx-preload-edition') && nodesSrc.includes('huginNodesOpenOriginal') && nodesSrc.includes('consumeWorkspaceModeHandoff') && nodesSrc.includes('hugin_workspace_mode_v1') && classicHtml.includes('hugin_mode_handoff_v1') && nodesHtml.includes('Hugin.html') && classicHtml.includes('Hugin_Nodes.html'), 'Original Hugin and Hugin Nodes share the local workspace-mode bridge, preloader interface choice and handoff pipeline');
  check(classicHtml.includes('od-send-to-nodes') && classicHtml.includes('od-case-nodes-btn') && classicHtml.includes('odSendOriginalToNodes') && classicHtml.includes('hugin_nodes_inbox_v1') && nodesSrc.includes('applyOriginalNodesHandoff') && nodesSrc.includes('consumeOriginalNodesHandoffs') && nodesSrc.includes('odPeekNodesHandoffs'), 'Original Hugin has Send to Nodes in the top bar and on tool outputs, routing to the matching Nodes module with input and result');
  check(nodesSrc.includes('DEMO_TOUR_STEPS') && nodesSrc.includes('function startDemoWorkspace') && nodesSrc.includes('function renderCaseDash') && nodesSrc.includes('function openCasePicker') && nodesSrc.includes('function openBatchCaseHandoff') && nodesSrc.includes('function saveWorkflowToCase') && nodesSrc.includes('function auditWorkflowRunToCase') && nodesSrc.includes('function shareDesktopCaseBinding') && nodesSrc.includes('maybeAutoSendNodeToCase') && nodesSrc.includes('data-preload-demo') && nodesHtml.includes('id="nx-case-dash"') && nodesHtml.includes('hugin_nodes_case_trash_v1') && nodesHtml.includes('hugin_nodes_case_history_v1') && nodesSrc.includes('CASE_TRASH_KEY, CASE_HISTORY_KEY'), 'Nodes includes guided demo workflow, case dashboard, quick case picker, vault search/diff/bulk actions, backup of cases, node case bindings, workflow snapshots/run audit, team-shared desktop bindings, batch handoff and encrypted vault keys');
  check(nodesSrc.includes('DEMO_SCENARIOS') && nodesSrc.includes('function openCaseTemplatePicker') && nodesSrc.includes('function openAutoApprovalQueue') && nodesSrc.includes('function openAutoGuardrailSettings') && nodesSrc.includes('function openTriggerDigest') && nodesSrc.includes('function vaultLockWithPassword') && nodesSrc.includes('function openDesktopBindingPanel') && nodesSrc.includes('function openCaseCustodyTimeline') && nodesSrc.includes('Case Vault · Trash') && nodesSrc.includes('Case workflows') && nodesSrc.includes('function renderCaseVault') && nodesHtml.includes('hugin_nodes_vault_lock_v1') && nodesSrc.includes('function dashboardAddNote') && nodesSrc.includes('function dashboardAddTask') && nodesSrc.includes('function dashboardAddFinding'), 'Nodes includes demo scenario picker, case templates, automation guardrails and approval queue, dashboard quick actions, workflow snapshots in Case Vault, separate vault lock, desktop binding conflicts, custody timeline, global vault search and trigger digest');
  check(nodesSrc.includes('function renderHttpPanel') && nodesSrc.includes('function renderDelayPanel') && nodesSrc.includes('function sanitizeHttpConfig') && nodesSrc.includes("'http-tab'") && nodesSrc.includes("'delay-tab'"), 'Nodes includes HTTP Request and Delay utility nodes with saved configuration');
  check(nodesSrc.includes('function preloadPasswordFieldHtml') && nodesSrc.includes('data-preload-eye') && !nodesSrc.includes('data-preload-cancel-login') && !nodesSrc.includes('data-preload-skip-login'), 'Team login page is exclusive and includes password visibility toggles');
  check(nodesSrc.includes('function uniqueOptionLabels') && nodesSrc.includes('seenCommand'), 'Nodes deduplicates identical node options and identical tool commands');
  check(nodesSrc.includes('function showNodeMenu') && nodesSrc.includes('data-menu-filter') && nodesSrc.includes('function duplicateProfile') && nodesSrc.includes('data-profile-color'), 'Nodes adds menu filters, node right-click actions and profile colour/duplicate controls');
  check(nodesSrc.includes('SEARCH_SYNONYMS') && nodesSrc.includes('function loadRecentCommands') && nodesSrc.includes('nx-cmd-section') && nodesSrc.includes('nx-help-search') && !nodesSrc.includes('recentSpecs') && !nodesSrc.includes('nx-context-menu-recent'), 'Nodes includes synonym search, recent commands, palette sections and searchable help without a right-click Recent section');
  check(nodesSrc.includes('function openNodesSnapPop') && nodesSrc.includes('nx-snap-pop'), 'Nodes replaces the large legacy snapshot popup with a compact field');
  check(nodesSrc.includes('function initNodesTooltips') && nodesSrc.includes("id = 'nx-tip'"), 'Nodes renders tooltips in a floating bubble so bars do not clip them');
  check(nodesSrc.includes('function showConnectionMenu') && nodesSrc.includes('function reverseConnection') && nodesSrc.includes('function recordNodeRun') && nodesSrc.includes('function openNodeFinder'), 'Nodes includes connection actions, run history and Ctrl+F node finder');
  check(nodesSrc.includes('function searchScore') && nodesSrc.includes("'Selected node'") && nodesSrc.includes('function globalSectionOrder'), 'Nodes includes ranked menu search, selected-node palette section and grouped global tools');
  check(nodesSrc.includes('function renderSandboxZones') && nodesSrc.includes('function isNodeInSandboxZone') && nodesSrc.includes('nx-sandbox-zone') && nodesSrc.includes('nx-sandbox-boundary'), 'Nodes includes drawn sandbox zones with preview-only execution and boundary guards');
  check(nodesSrc.includes('function toggleInspectorFoldAll') && nodesSrc.includes('nx-inspector-foldall') && nodesSrc.includes('function toggleNodesSandbox') && nodesSrc.includes('function openNodesServerGuide'), 'Nodes includes original Hugin parity features: sandbox links, inspector fold-all and server/Python guides');
  check(nodesSrc.includes('nx-fullscreen-btn') && nodesSrc.includes('odFullscreenToggle'), 'Nodes includes the fullscreen workspace mode toggle');
  check(nodesSrc.includes('function groupSelected') && nodesSrc.includes('function openTemplateDialog') && nodesSrc.includes('function buildGraphExportSvg') && nodesSrc.includes('function toggleNodeBypass') && nodesSrc.includes('function retryFailedNodes') && nodesSrc.includes('function togglePinnedCommand'), 'Nodes includes groups, custom templates, graph export, bypass, retry and pinned palette commands');

  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC' });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('file://' + NODES);
  await page.waitForTimeout(2800);
  await page.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await page.waitForTimeout(400);
  const preloadInfo = await page.evaluate(() => {
    const el = document.getElementById('nx-preload');
    if (!el) return null;
    return {
      visible: !el.hidden && getComputedStyle(el).display !== 'none',
      step: el.getAttribute('data-step'),
      title: (el.querySelector('#nx-preload-title') || {}).textContent || '',
      profiles: el.querySelectorAll('.nx-preload-profile').length,
      loadDisabled: el.querySelector('[data-preload-load]') ? el.querySelector('[data-preload-load]').disabled : true,
      launch: !!el.querySelector('.nx-preload-launch'),
      openLabel: (el.querySelector('[data-preload-load]') || {}).textContent || '',
      hero: !!el.querySelector('.nx-preload-hero'),
      loginOption: !!el.querySelector('[data-preload-go-login]'),
      tourButton: !!el.querySelector('[data-preload-tour-open]'),
      loginLabel: (el.querySelector('[data-preload-go-login]') || {}).textContent || '',
      editions: Array.from(el.querySelectorAll('[data-preload-edition]')).map((b) => b.getAttribute('data-preload-edition') + ':' + b.getAttribute('aria-checked')),
      editionHint: (el.querySelector('.nx-preload-edition-hint') || {}).textContent || '',
      fullscreen: !!el.querySelector('[data-preload-fullscreen]'),
      freeLocal: /Free local workspace/i.test(el.textContent || ''),
      card: (() => { const r = el.querySelector('.nx-preload-card').getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; })()
    };
  });
  check(preloadInfo && preloadInfo.visible && preloadInfo.step === 'profile' && preloadInfo.title === 'Hugin Nodes' && preloadInfo.launch && /^Go/i.test(preloadInfo.openLabel.trim()) && preloadInfo.profiles === 0 && !preloadInfo.hero && !preloadInfo.loadDisabled, 'Preload intro is a minimal launch card with Go and no profile block');
  await page.keyboard.press('Control+Shift+F');
  await page.waitForTimeout(250);
  const preloadFullscreenHidden = await page.evaluate(() => ({
    btn: !!document.querySelector('[data-preload-fullscreen]'),
    body: document.body.classList.contains('od-fullscreen'),
    html: document.documentElement.classList.contains('od-fullscreen')
  }));
  check(preloadInfo.loginOption && /Login/i.test(preloadInfo.loginLabel) && preloadInfo.tourButton && !preloadInfo.fullscreen && !preloadFullscreenHidden.btn && !preloadFullscreenHidden.body && !preloadFullscreenHidden.html && preloadInfo.card.w <= 520 && preloadInfo.card.h <= 400, 'Launch card stays ultra compact with Go, Login and Quick tour and no fullscreen until the workspace');
  await page.locator('[data-preload-tour-open]').click();
  await page.waitForTimeout(180);
  const preTour1 = await page.evaluate(() => {
    const o = document.getElementById('nx-preload-tour-overlay');
    return { overlay: !!o, title: o ? (o.querySelector('#nx-preload-tour-title') || {}).textContent || '' : '', kicker: o ? (o.querySelector('.nx-preload-tour-kicker') || {}).textContent || '' : '', dots: o ? o.querySelectorAll('.nx-preload-tour-dots span').length : 0, body: o ? (o.querySelector('.nx-preload-tour-body') || {}).textContent || '' : '', preload: !document.getElementById('nx-preload').hidden };
  });
  await page.locator('#nx-preload-tour-overlay [data-preload-tour-next]').click();
  await page.waitForTimeout(120);
  const preTour2 = await page.evaluate(() => {
    const o = document.getElementById('nx-preload-tour-overlay');
    return { title: o ? (o.querySelector('#nx-preload-tour-title') || {}).textContent || '' : '', step: o ? o.getAttribute('data-tour-index') : '' };
  });
  await page.locator('#nx-preload-tour-overlay [data-preload-tour-next]').click();
  await page.waitForTimeout(100);
  const preTour3 = await page.evaluate(() => (document.querySelector('#nx-preload-tour-overlay .nx-preload-tour-body') || {}).textContent || '');
  await page.locator('#nx-preload-tour-overlay [data-preload-tour-close]').click();
  await page.waitForTimeout(120);
  const preTourClosed = await page.evaluate(() => !document.getElementById('nx-preload-tour-overlay'));
  check(preTour1.overlay && preTour1.preload && /One canvas, every module/i.test(preTour1.title) && preTour1.kicker === 'QUICK TOUR · 1 OF 7' && preTour1.dots === 7 && preTour2.step === '1' && /Connect the pipeline/i.test(preTour2.title) && /Right bar/i.test(preTour3) && preTourClosed, 'Login/preload screen offers a seven-step quick tour covering canvas, right bar, bottom Run bar, right-click menus, cases and local start');
  check(preloadInfo.editions.length === 2 && preloadInfo.editions.includes('nodes:true') && preloadInfo.editions.includes('original:false') && /share your local cases, findings, evidence and pipeline/i.test(preloadInfo.editionHint), 'Preloader offers a Nodes or Original interface choice on the shared local pipeline');
  await page.locator('[data-preload-go-login]').click();
  await page.waitForTimeout(200);
  const joinOption = await page.evaluate(() => {
    const el = document.getElementById('nx-preload');
    return {
      step: el ? el.getAttribute('data-step') : '',
      mode: el ? el.getAttribute('data-login-mode') : '',
      code: !!el.querySelector('#nx-preload-join-code'),
      teamName: !!el.querySelector('#nx-preload-join-name'),
      display: !!el.querySelector('#nx-preload-join-display'),
      login: !!el.querySelector('[data-preload-login]'),
      tour: !!el.querySelector('[data-preload-tour-open]'),
      localEscape: el ? el.querySelectorAll('[data-preload-skip-login],[data-preload-cancel-login]').length : -1
    };
  });
  check(joinOption.step === 'login' && joinOption.mode === 'join' && joinOption.code && joinOption.teamName && joinOption.display && joinOption.login && joinOption.tour && joinOption.localEscape === 0, 'Team login page is exclusive to team login, offers the quick tour and opens the team-code join form without a local bypass');
  const joinEye = await page.evaluate(() => {
    const inp = document.getElementById('nx-preload-join-teampw');
    const wrap = inp ? inp.closest('.nx-preload-pw') : null;
    const btn = wrap ? wrap.querySelector('[data-preload-eye]') : null;
    if (!inp || !btn) return null;
    const before = inp.type;
    btn.click();
    return { before, after: inp.type, pressed: btn.getAttribute('aria-pressed') };
  });
  check(joinEye && joinEye.before === 'password' && joinEye.after === 'text' && joinEye.pressed === 'true', 'Preload login password field toggles visibility');
  await page.reload();
  await page.waitForTimeout(2500);
  await page.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await page.waitForTimeout(300);
  await page.locator('[data-preload-load]').click();
  await page.waitForTimeout(350);
  const preloadLoaded = await page.evaluate(() => ({ hidden: document.getElementById('nx-preload').hidden, nodes: document.querySelectorAll('.nx-node').length }));
  check(preloadLoaded.hidden && preloadLoaded.nodes === 2, 'Loading a profile from the preload screen enters the node workspace');

  const shell = await page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const rect = (s) => { const e = q(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
    return {
      nodesClasses: document.documentElement.classList.contains('hugin-nodes') && document.body.classList.contains('hugin-nodes'),
      canvasWrap: rect('.nx-canvas-wrap'),
      canvas: rect('.nx-canvas'),
      inspector: !!document.querySelector('.nx-inspector'),
      addBtn: !!q('.nx-add-btn'),
      connectionsSvg: !!q('.nx-connections'),
      topBar: q('.nx-top-bar') ? {
        tag: q('.nx-top-bar').tagName,
        rect: rect('.nx-top-bar'),
        blur: getComputedStyle(q('.nx-top-bar')).backdropFilter || getComputedStyle(q('.nx-top-bar')).webkitBackdropFilter,
        transform: getComputedStyle(q('.nx-top-bar')).transform,
        hasDesktop: !!q('.nx-top-bar .nx-desktop-bar'),
        hasAdd: !!q('.nx-top-bar .nx-add-btn'),
        hasTools: !!q('.nx-top-bar .nx-tools-btn'),
        hasGlobal: !!q('.nx-top-bar .nx-global-btn'),
        hasHelp: !!q('.nx-top-bar .nx-help')
      } : null,
      bottomBar: q('.nx-bottom-bar') ? {
        tag: q('.nx-bottom-bar').tagName,
        rect: rect('.nx-bottom-bar'),
        blur: getComputedStyle(q('.nx-bottom-bar')).backdropFilter || getComputedStyle(q('.nx-bottom-bar')).webkitBackdropFilter,
        transform: getComputedStyle(q('.nx-bottom-bar')).transform,
        hasControls: !!q('.nx-bottom-bar .nx-view-controls')
      } : null,
      barsInsideCanvas: !!(q('.nx-canvas') && q('.nx-canvas').contains(q('.nx-top-bar'))),
      docTitle: document.title,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    };
  });
  check(shell.nodesClasses, 'Nodes scope classes are applied to html/body');
  check(shell.canvasWrap && shell.canvasWrap.w > 0 && shell.canvasWrap.h > 0, 'Canvas fills the viewport');
  check(shell.canvas && shell.canvas.w > 0 && shell.canvas.h > 0, 'Canvas element is present');
  check(shell.inspector, 'Right-hand inspector element exists in DOM');
  check(shell.addBtn, 'Add node button is present');
  check(shell.connectionsSvg, 'Connections SVG overlay is present');
  check(shell.docTitle.includes('Hugin Nodes'), 'Document title is branded Hugin Nodes');
  check(shell.overflow <= 0, 'No horizontal overflow');
  const topOk = shell.topBar && shell.topBar.tag === 'HEADER' && shell.topBar.rect && shell.topBar.rect.y >= 0 && shell.topBar.rect.h > 30 && /blur/.test(shell.topBar.blur || '') && shell.topBar.transform === 'none' && shell.topBar.hasDesktop && shell.topBar.hasAdd && shell.topBar.hasTools && shell.topBar.hasGlobal && shell.topBar.hasHelp;
  const bottomOk = shell.bottomBar && shell.bottomBar.tag === 'FOOTER' && shell.bottomBar.rect && shell.bottomBar.rect.y + shell.bottomBar.rect.h <= 900 && /blur/.test(shell.bottomBar.blur || '') && shell.bottomBar.transform === 'none' && shell.bottomBar.hasControls;
  check(topOk && bottomOk && !shell.barsInsideCanvas, 'Semi-transparent header and footer bars stay fixed above canvas zoom and desktops');
  const outClosedDefault = await page.evaluate(() => ({
    state: window.huginNodesOutputState(),
    launcher: !!document.querySelector('#nx-output-launcher') && !document.querySelector('#nx-output-launcher').hidden,
    barHidden: document.querySelector('#nx-output-bar').hidden
  }));
  await page.locator('#nx-output-launcher').click();
  await page.waitForTimeout(180);
  const outOpened = await page.evaluate(() => ({ state: window.huginNodesOutputState(), launcherHidden: document.querySelector('#nx-output-launcher').hidden, barHidden: document.querySelector('#nx-output-bar').hidden }));
  await page.evaluate(() => {
    document.body.classList.add('od-fullscreen');
    document.documentElement.classList.add('od-fullscreen');
  });
  await page.waitForTimeout(300);
  const outFs = await page.evaluate(() => {
    const ob = document.getElementById('nx-output-bar');
    const bb = document.querySelector('.nx-bottom-bar');
    const or = ob.getBoundingClientRect(), br = bb.getBoundingClientRect();
    return { hidden: ob.hidden, display: getComputedStyle(ob).display, aboveBottomBar: or.bottom <= br.top + 1, overlap: or.bottom > br.top && or.top < br.bottom };
  });
  await page.evaluate(() => {
    document.body.classList.remove('od-fullscreen');
    document.documentElement.classList.remove('od-fullscreen');
  });
  await page.waitForTimeout(220);
  await page.locator('#nx-output-close').click();
  await page.waitForTimeout(180);
  const outClosedAgain = await page.evaluate(() => ({ state: window.huginNodesOutputState(), launcher: !document.querySelector('#nx-output-launcher').hidden, barHidden: document.querySelector('#nx-output-bar').hidden }));
  check(!outClosedDefault.state.open && outClosedDefault.state.hidden && outClosedDefault.launcher && outClosedDefault.barHidden && outOpened.state.open && !outOpened.state.hidden && !outOpened.barHidden && outOpened.launcherHidden && !outClosedAgain.state.open && outClosedAgain.barHidden && outClosedAgain.launcher, 'Output bar starts closed, opens from the bottom edge handle and closes again');
  check(outFs && !outFs.hidden && outFs.display !== 'none' && outFs.aboveBottomBar && !outFs.overlap, 'Output bar stays visible above the bottom bar in fullscreen mode');

  /* Simple mode is default; Advanced reveals full controls */
  const simpleMode = await page.evaluate(() => ({
    simple: document.body.classList.contains('nx-simple-mode'),
    advanced: document.body.classList.contains('nx-advanced-mode'),
    modeLabel: (document.querySelector('.nx-mode-btn') || {}).getAttribute ? document.querySelector('.nx-mode-btn').getAttribute('aria-label') : '',
    toolsHidden: getComputedStyle(document.querySelector('.nx-tools-btn')).display === 'none',
    minimapHidden: getComputedStyle(document.querySelector('.nx-minimap')).display === 'none',
    factsCollapsed: document.querySelector('.nx-facts-card').classList.contains('collapsed'),
    iconOnly: !!document.querySelector('.nx-mode-btn svg') && document.querySelector('.nx-mode-btn').textContent.trim() === ''
  }));
  check(simpleMode.simple && !simpleMode.advanced && simpleMode.modeLabel === 'Switch to Advanced mode' && simpleMode.toolsHidden && simpleMode.minimapHidden && simpleMode.factsCollapsed, 'Simple mode is default with reduced chrome');
  await page.locator('.nx-mode-btn').click();
  await page.waitForTimeout(180);
  const advancedMode = await page.evaluate(() => ({
    simple: document.body.classList.contains('nx-simple-mode'),
    advanced: document.body.classList.contains('nx-advanced-mode'),
    modeLabel: (document.querySelector('.nx-mode-btn') || {}).getAttribute ? document.querySelector('.nx-mode-btn').getAttribute('aria-label') : '',
    toolsVisible: getComputedStyle(document.querySelector('.nx-tools-btn')).display !== 'none',
    minimapVisible: getComputedStyle(document.querySelector('.nx-minimap')).display !== 'none'
  }));
  check(!advancedMode.simple && advancedMode.advanced && advancedMode.modeLabel === 'Switch to Simple mode' && advancedMode.toolsVisible && advancedMode.minimapVisible, 'Advanced mode restores every tool and control');
  if (await page.locator('.nx-facts-card:not([hidden])').count()) {
    await page.locator('.nx-facts-toggle').click();
    await page.waitForTimeout(120);
  }

  /* Theme toggle switches between light and dark and saves the choice */
  const themeResult = await page.evaluate(async () => {
    const btn = document.querySelector('.nx-app .nx-theme-toggle');
    if (!btn) return { ok: false };
    const wasLight = document.body.classList.contains('light-theme');
    btn.click();
    await new Promise((r) => setTimeout(r, 120));
    const dark = !document.body.classList.contains('light-theme') && !document.documentElement.classList.contains('light-theme');
    const darkLabel = btn.getAttribute('data-theme-state') || '';
    const savedDark = localStorage.getItem('hugin_theme_v2') === 'dark';
    btn.click();
    await new Promise((r) => setTimeout(r, 120));
    const backLight = document.body.classList.contains('light-theme') && document.documentElement.classList.contains('light-theme');
    return { ok: true, wasLight, dark, darkLabel, savedDark, backLight };
  });
  check(themeResult.ok && themeResult.wasLight && themeResult.dark && themeResult.darkLabel === 'dark' && themeResult.savedDark && themeResult.backLight, 'Theme toggle switches between light and dark mode');
  const themeBarPlace = await page.evaluate(() => ({
    inTop: !!document.querySelector('.nx-top-bar .nx-theme-toggle'),
    inBottom: !!document.querySelector('.nx-bottom-bar .nx-theme-toggle')
  }));
  check(themeBarPlace.inTop && !themeBarPlace.inBottom, 'Theme toggle lives in the top bar and is removed from the bottom bar');
  const barIcons = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('.nx-top-actions button, .nx-view-controls button'));
    return {
      count: btns.length,
      allSvg: btns.every((b) => !!b.querySelector('svg')),
      allIconOnly: btns.every((b) => b.textContent.trim() === ''),
      allLabelled: btns.every((b) => (b.getAttribute('aria-label') || '').length > 0)
    };
  });
  check(barIcons.count >= 10 && barIcons.allSvg && barIcons.allIconOnly && barIcons.allLabelled, 'Top and bottom menu bars are tightened to SVG icon-only buttons with accessible tooltips');
  const brandInfo = await page.evaluate(() => ({
    text: ((document.querySelector('.nx-top-brand') || {}).textContent || '').trim(),
    dot: !!document.querySelector('.nx-top-brand-dot')
  }));
  check(brandInfo.text === '' && brandInfo.dot, 'Top-left brand uses only the dot mark without brand text');

  /* Virtual desktops can be added and removed with +/− */
  const desktopResult = await page.evaluate(async () => {
    const before = document.querySelectorAll('.nx-desktop-tab').length;
    document.querySelector('.nx-desktop-add').click();
    await new Promise((r) => setTimeout(r, 250));
    const added = document.querySelectorAll('.nx-desktop-tab').length;
    const newNodes = document.querySelectorAll('.nx-node').length;
    document.querySelector('.nx-desktop-remove').click();
    await new Promise((r) => setTimeout(r, 250));
    const removed = document.querySelectorAll('.nx-desktop-tab').length;
    return { before, added, newNodes, removed };
  });
  check(desktopResult.before === 1 && desktopResult.added === 2 && desktopResult.removed === 1, 'Virtual desktops can be added and removed with + and −');
  check(desktopResult.newNodes === 2, 'A new virtual desktop starts with its own start nodes');

  /* Desktop context menu: rename, duplicate and remove */
  await page.locator('.nx-desktop-tab').first().click({ button: 'right' });
  await page.waitForTimeout(100);
  const desktopMenuShown = await page.locator('.nx-desktop-menu').count();
  await page.locator('[data-desktop-action="rename"]').click();
  await page.waitForTimeout(80);
  await page.locator('.nx-desktop-rename-input').fill('Dork Desk');
  await page.locator('.nx-desktop-rename-input').press('Enter');
  await page.waitForTimeout(150);
  const renamedDesktop = await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('hugin_nodes_desktops_v1') || '{}');
    return { label: (document.querySelector('.nx-desktop-tab.active') || {}).textContent || '', name: d.desktops && d.desktops[0] ? d.desktops[0].name : '' };
  });
  check(desktopMenuShown === 1 && renamedDesktop.label === 'Dork Desk' && renamedDesktop.name === 'Dork Desk', 'Virtual desktops can be renamed from their context menu');
  await page.locator('.nx-desktop-tab').first().click({ button: 'right' });
  await page.waitForTimeout(80);
  await page.locator('[data-desktop-action="duplicate"]').click();
  await page.waitForTimeout(250);
  const duplicatedDesktop = await page.evaluate(() => ({
    count: document.querySelectorAll('.nx-desktop-tab').length,
    active: (document.querySelector('.nx-desktop-tab.active') || {}).textContent || '',
    nodes: document.querySelectorAll('.nx-node').length
  }));
  check(duplicatedDesktop.count === 2 && /copy/i.test(duplicatedDesktop.active) && duplicatedDesktop.nodes === 2, 'Virtual desktops can be duplicated with their graph');
  await page.locator('.nx-desktop-remove').click();
  await page.waitForTimeout(250);
  const afterDupRemove = await page.evaluate(() => ({ count: document.querySelectorAll('.nx-desktop-tab').length, active: (document.querySelector('.nx-desktop-tab.active') || {}).textContent || '' }));
  check(afterDupRemove.count === 1 && afterDupRemove.active === 'Dork Desk', 'Duplicated desktop can be removed again');

  /* Default start nodes for Dorks and Cases are present and blink */
  const startNodes = await page.evaluate(() => {
    const list = Array.from(document.querySelectorAll('.nx-node-start'));
    const tabs = list.map((n) => n.getAttribute('data-tab')).sort();
    const anim = list[0] ? getComputedStyle(list[0]).animationName : '';
    return {
      count: list.length,
      tabs,
      badges: document.querySelectorAll('.nx-node-start .nx-node-start-badge').length,
      anim
    };
  });
  check(startNodes.count === 2 && startNodes.tabs.join(',') === 'case-tab,generator-tab', 'Default start nodes exist for Dorks and Cases');
  check(startNodes.badges === 0 && /nxStartBlink/.test(startNodes.anim), 'Start nodes still highlight subtly without Start here labels');

  const defaultFavs = await page.evaluate(() => Array.from(document.querySelectorAll('.nx-fav-btn')).map((b) => b.getAttribute('aria-label') || ''));
  const defaultFavCount = defaultFavs.length;
  check(defaultFavs.length >= 7 && defaultFavs.some((x) => /Dork Generator/.test(x)) && defaultFavs.some((x) => /Cases/.test(x)) && defaultFavs.some((x) => /common denominators/i.test(x)), 'Simple profile pins core search modules and Common Ground as bar icons');

  /* Tooltips on every start icon (favorite bar + profile dock) */
  const startIconTips = await page.evaluate(() => Array.from(document.querySelectorAll('.nx-fav-btn, .nx-profile-dock-btn')).map((b) => ({
    label: b.getAttribute('aria-label') || '',
    tip: b.getAttribute('data-tip') || b.getAttribute('title') || ''
  })));
  check(startIconTips.length >= 10 && startIconTips.every((x) => x.tip.length > 0), 'All start icons carry tooltip text');
  const favHoverBox = await page.locator('.nx-fav-btn').first().boundingBox();
  await page.mouse.move(favHoverBox.x + favHoverBox.width / 2, favHoverBox.y + favHoverBox.height / 2);
  await page.waitForTimeout(260);
  const favTip = await page.evaluate(() => {
    const t = document.getElementById('nx-tip');
    if (!t) return null;
    const r = t.getBoundingClientRect();
    return {
      shown: t.classList.contains('show') && getComputedStyle(t).visibility === 'visible',
      text: t.textContent || '',
      within: r.left >= 0 && r.top >= 0 && r.right <= window.innerWidth + 1 && r.bottom <= window.innerHeight + 1
    };
  });
  check(favTip && favTip.shown && /Dork Generator/.test(favTip.text) && favTip.within, 'Hovering a start icon shows a tooltip bubble above the clipped bar');
  await page.mouse.move(700, 420);
  await page.waitForTimeout(220);
  const favTipHidden = await page.evaluate(() => !document.getElementById('nx-tip').classList.contains('show'));
  check(favTipHidden, 'Start icon tooltip hides when the pointer leaves');

  /* Facts card stays hidden until a case exists, then appears in the corner */
  const factsNoCase = await page.evaluate(() => {
    const card = document.querySelector('.nx-facts-card');
    if (!card) return { hidden: true };
    const r = card.getBoundingClientRect();
    return { hidden: !!card.hidden || getComputedStyle(card).display === 'none' || r.width === 0, inDom: true };
  });
  check(factsNoCase.hidden, 'Facts card stays hidden before a case is created');
  await page.evaluate(() => { if (typeof window.huginCaseNew === 'function') window.huginCaseNew(); });
  await page.waitForTimeout(550);
  if (await page.evaluate(() => { const c = document.querySelector('.nx-facts-card'); return !!(c && c.classList.contains('collapsed')); })) {
    await page.locator('.nx-facts-toggle').click();
    await page.waitForTimeout(160);
  }
  const factsBase = await page.evaluate(() => {
    const card = document.querySelector('.nx-facts-card');
    if (!card) return { ok: false };
    const r = card.getBoundingClientRect();
    return {
      ok: !card.hidden && getComputedStyle(card).display !== 'none',
      collapsed: card.classList.contains('collapsed'),
      inCorner: r.right <= window.innerWidth + 1 && r.top >= 0 && r.left >= 0,
      title: card.querySelector('.nx-facts-title') ? card.querySelector('.nx-facts-title').textContent : '',
      chip: card.querySelector('.nx-facts-case') ? card.querySelector('.nx-facts-case').textContent : '',
      tabs: Array.from(card.querySelectorAll('.nx-facts-tab')).map((b) => b.textContent.trim())
    };
  });
  check(factsBase.ok && !factsBase.collapsed && factsBase.inCorner, 'Facts card appears in the corner once a case exists');
  check(/Facts · active case/i.test(factsBase.chip) && factsBase.title && factsBase.tabs.length === 3, 'Facts card follows the active case with facts, people and patterns tabs');

  /* Facts card floats and can be dragged to a saved position */
  const factsDragHead = await page.locator('.nx-facts-toggle').boundingBox();
  const factsBeforeDrag = await page.locator('.nx-facts-card').boundingBox();
  await page.mouse.move(factsDragHead.x + factsDragHead.width / 2, factsDragHead.y + factsDragHead.height / 2);
  await page.mouse.down();
  await page.mouse.move(factsDragHead.x + factsDragHead.width / 2 - 240, factsDragHead.y + factsDragHead.height / 2 + 160, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(250);
  const factsMoved = await page.evaluate(() => {
    const card = document.querySelector('.nx-facts-card');
    const r = card.getBoundingClientRect();
    let pos = null;
    try { pos = JSON.parse(localStorage.getItem('hugin_nodes_facts_pos_v1') || 'null'); } catch (e) {}
    return { left: Math.round(r.left), top: Math.round(r.top), pos, collapsed: card.classList.contains('collapsed') };
  });
  check(factsMoved.left < Math.round(factsBeforeDrag.x) - 100 && factsMoved.top > Math.round(factsBeforeDrag.y) + 60 && factsMoved.pos && Math.abs(factsMoved.pos.x - factsMoved.left) < 2 && !factsMoved.collapsed, 'Facts card floats and can be dragged to a saved position');
  await page.locator('.nx-facts-toggle').click();
  await page.waitForTimeout(180);
  const factsAfterDragClick = await page.evaluate(() => ({
    collapsed: document.querySelector('.nx-facts-card').classList.contains('collapsed'),
    left: Math.round(document.querySelector('.nx-facts-card').getBoundingClientRect().left)
  }));
  check(factsAfterDragClick.collapsed && Math.abs(factsAfterDragClick.left - factsMoved.left) < 3, 'Facts button still toggles after floating drag without jumping position');
  await page.locator('.nx-facts-toggle').click();
  await page.waitForTimeout(180);

  for (let i = 0; i < 3; i++) {
    await page.locator('#nx-fact-input').fill('Thomas Jensen transferred 5000 to account X');
    await page.locator('#nx-fact-category').selectOption('Transfer');
    await page.locator('[data-fact-add]').click();
    await page.waitForTimeout(140);
  }
  await page.locator('[data-facts-tab="people"]').click();
  await page.waitForTimeout(80);
  for (let i = 0; i < 3; i++) {
    await page.locator('#nx-person-name').fill('Thomas Jensen');
    await page.locator('#nx-person-note').fill('seen in transfer search');
    await page.locator('[data-person-add]').click();
    await page.waitForTimeout(120);
  }
  const factsResult = await page.evaluate(() => {
    const card = document.querySelector('.nx-facts-card');
    const stored = JSON.parse(localStorage.getItem('hugin_nodes_periphery_v1') || '{}');
    return {
      facts: (stored.facts || []).length,
      people: (stored.people || []).length,
      factCount: stored.facts && stored.facts[0] ? stored.facts[0].count : 0,
      personCount: stored.people && stored.people[0] ? stored.people[0].count : 0,
      factCategory: stored.facts && stored.facts[0] ? stored.facts[0].category : '',
      patternBadge: card.querySelector('.nx-facts-pattern') ? card.querySelector('.nx-facts-pattern').textContent : '',
      sendDisabled: card.querySelector('.nx-facts-send') ? card.querySelector('.nx-facts-send').disabled : false
    };
  });
  check(factsResult.facts === 1 && factsResult.factCount === 3 && factsResult.factCategory === 'Transfer', 'Facts card counts repeated facts per category');
  check(factsResult.people === 1 && factsResult.personCount === 3, 'Interesting people are labeled for the active case');
  check(/Pattern/.test(factsResult.patternBadge || '') && factsResult.sendDisabled === false, 'Repeated periphery entries become patterns that can be sent to the active case');
  await page.locator('[data-facts-tab="patterns"]').click();
  await page.waitForTimeout(100);
  const patternsTab = await page.evaluate(() => ({
    items: document.querySelectorAll('.nx-facts-card .nx-facts-item').length,
    monitor: document.querySelector('.nx-facts-monitor-toggle') ? document.querySelector('.nx-facts-monitor-toggle').textContent : ''
  }));
  check(patternsTab.items === 2 && patternsTab.monitor === 'On', 'Patterns tab lists detected facts and people with category monitoring on');

  /* Add button opens the module library; search and pick a module */
  const createResult = await page.evaluate(async () => {
    const btn = document.querySelector('.nx-add-btn');
    if (!btn) return { ok: false, reason: 'no add button' };
    btn.click();
    await new Promise((r) => setTimeout(r, 80));
    const menu = document.querySelector('.nx-context-menu');
    const search = menu && menu.querySelector('.nx-context-menu-search');
    const items = menu ? menu.querySelectorAll('.nx-context-menu-item').length : 0;
    const templates = menu ? menu.querySelectorAll('.nx-context-menu-template').length : 0;
    let filtered = 0;
    let geoMatch = false;
    if (search) {
      search.value = 'geo';
      search.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 30));
      filtered = Array.from(menu.querySelectorAll('.nx-context-menu-item')).filter((b) => b.style.display !== 'none').length;
      const geoItem = menu.querySelector('.nx-context-menu-item[data-tab-id="geo-tab"]');
      geoMatch = !!geoItem && geoItem.style.display !== 'none';
      search.value = 'generator';
      search.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 30));
    }
    const pick = menu && menu.querySelector('.nx-context-menu-item[data-tab-id="generator-tab"]');
    if (pick) pick.click();
    await new Promise((r) => setTimeout(r, 150));
    return { ok: true, menuShown: !!menu, items, templates, filtered, geoMatch, nodeCount: document.querySelectorAll('.nx-node').length };
  });
  check(createResult.ok && createResult.menuShown && createResult.items === 14, 'Add button opens the searchable 14-module library');
  check(createResult.templates >= 6 && createResult.filtered >= 1 && createResult.geoMatch, 'Add anything includes guided flows/templates and filters as you type');
  check(createResult.nodeCount === 3, 'Picking a module from the library creates a canvas node (' + createResult.nodeCount + ' total)');

  /* Collapse inspector after the explicit Add action before touching a node */
  await page.waitForTimeout(300);
  await page.evaluate(async () => {
    const handle = document.querySelector('.nx-inspector-handle');
    if (handle && !document.body.classList.contains('nx-inspector-collapsed')) {
      handle.click();
      await new Promise((r) => setTimeout(r, 650));
    }
  });

  /* Click node selects it and opens the inspector on the right */
  const selectResult = await page.evaluate(async () => {
    const node = document.querySelector('.nx-node');
    if (!node) return { ok: false, reason: 'no node' };
    node.click();
    await new Promise((r) => setTimeout(r, 350));
    return { ok: true, selected: node.classList.contains('selected'), collapsed: document.body.classList.contains('nx-inspector-collapsed') };
  });
  check(selectResult.ok && selectResult.selected && !selectResult.collapsed, 'Clicking a node selects it and opens the inspector on the right');

  const inspectorResult = await page.evaluate(() => {
    const inspector = document.querySelector('.nx-inspector');
    const empty = document.querySelector('.nx-inspector-empty');
    const content = document.querySelector('.nx-inspector-content');
    return {
      visible: !inspector.classList.contains('hidden'),
      expanded: !document.body.classList.contains('nx-inspector-collapsed'),
      emptyDisplay: empty ? window.getComputedStyle(empty).display : 'none',
      contentDisplay: content ? window.getComputedStyle(content).display : 'none',
      hasContent: content ? content.textContent.length > 0 : false,
      moduleMounted: !!document.querySelector('#nx-module-host #generator-tab')
    };
  });
  check(inspectorResult.visible && inspectorResult.expanded && inspectorResult.contentDisplay !== 'none' && inspectorResult.hasContent, 'Clicking a node opens the inspector with its content');
  check(inspectorResult.moduleMounted, 'Selected module exposes its full legacy controls in the inspector');
  const inspectorLayout = await page.evaluate(async () => {
    const insp = document.querySelector('.nx-inspector');
    const handle = document.querySelector('.nx-inspector-handle');
    const width = Math.round(insp.getBoundingClientRect().width);
    const handleSide = handle ? Math.round(handle.getBoundingClientRect().left + handle.getBoundingClientRect().width / 2) : 0;
    handle.click();
    await new Promise((r) => setTimeout(r, 650));
    const rectCollapsed = insp.getBoundingClientRect();
    const collapsed = document.body.classList.contains('nx-inspector-collapsed');
    const edgeVisible = Math.round(window.innerWidth - rectCollapsed.left);
    const handleVisible = handle.getBoundingClientRect().right > window.innerWidth - 80 && getComputedStyle(handle).visibility !== 'hidden';
    const movedAway = rectCollapsed.left >= window.innerWidth - 60;
    const railLabel = document.querySelector('.nx-inspector-handle-label');
    const railLabelVisible = !!railLabel && getComputedStyle(railLabel).display !== 'none' && /Inspector/i.test(railLabel.textContent || '');
    const railIconVisible = !!document.querySelector('.nx-inspector-handle-icon') && getComputedStyle(document.querySelector('.nx-inspector-handle-icon')).display !== 'none';
    handle.click();
    await new Promise((r) => setTimeout(r, 650));
    const reopened = !document.body.classList.contains('nx-inspector-collapsed') && document.querySelector('.nx-inspector').getBoundingClientRect().width > 700;
    const handleReturned = Math.round(handle.getBoundingClientRect().left) < Math.round(insp.getBoundingClientRect().left) + 40;
    return { width, handleSide, collapsed, edgeVisible, handleVisible, movedAway, railLabelVisible, railIconVisible, reopened, handleReturned };
  });
  check(inspectorLayout.width >= 800, 'Inspector is double width (' + inspectorLayout.width + 'px)');
  check(inspectorLayout.collapsed && inspectorLayout.edgeVisible >= 40 && inspectorLayout.movedAway && inspectorLayout.railLabelVisible && inspectorLayout.railIconVisible, 'Collapsed inspector stays visible as a labeled docked rail with icon and Inspector text');
  check(inspectorLayout.handleVisible && inspectorLayout.reopened && inspectorLayout.handleReturned, 'Collapse button sits on the side and toggles the inspector');

  /* Node right-click action menu */
  await page.locator('.nx-node').first().click({ button: 'right' });
  await page.waitForTimeout(150);
  const nodeMenuInfo = await page.evaluate(() => {
    const menu = document.querySelector('.nx-node-menu');
    const labels = menu ? Array.from(menu.querySelectorAll('.nx-node-menu-label')).map((e) => e.textContent || '') : [];
    return { shown: !!menu, labels };
  });
  check(nodeMenuInfo.shown && nodeMenuInfo.labels.indexOf('Run module') >= 0 && nodeMenuInfo.labels.indexOf('Duplicate node') >= 0 && nodeMenuInfo.labels.indexOf('Open controls') >= 0 && nodeMenuInfo.labels.indexOf('Delete node') >= 0, 'Right-clicking a node opens its action menu');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(120);
  check((await page.locator('.nx-node-menu').count()) === 0, 'Node action menu closes with Escape');

  /* Delete node via X button */
  await page.waitForTimeout(300);
  const deleteResult = await page.evaluate(() => {
    const btn = document.querySelector('.nx-node-delete');
    if (!btn) return { ok: false, reason: 'no delete button' };
    btn.click();
    return { ok: true, nodeCount: document.querySelectorAll('.nx-node').length };
  });
  check(deleteResult.ok && deleteResult.nodeCount === 2, 'Deleting a node via X button removes it from canvas');

  /* Data flow: create 2 nodes, set output on A */
  await page.waitForTimeout(300);
  const dataFlowResult = await page.evaluate(async () => {
    const createNode = () => {
      const btn = document.querySelector('.nx-add-btn');
      if (!btn) return false;
      btn.click();
      const item = document.querySelector('.nx-context-menu .nx-context-menu-item[data-tab-id="generator-tab"]');
      if (!item) return false;
      item.click();
      return true;
    };
    createNode();
    await new Promise(r => setTimeout(r, 300));
    createNode();
    await new Promise(r => setTimeout(r, 300));

    const allNodes = Array.from(document.querySelectorAll('.nx-node'));
    if (allNodes.length < 2) return { ok: false, reason: 'only ' + allNodes.length + ' node(s) created' };
    const nodeA = allNodes[0];
    const nodeB = allNodes[1];
    const nodeAId = nodeA.getAttribute('data-node-id');
    const nodeBId = nodeB.getAttribute('data-node-id');

    // Select node B first, then node A to force inspector refresh
    nodeB.click();
    await new Promise(r => setTimeout(r, 200));
    nodeA.click();
    await new Promise(r => setTimeout(r, 300));

    const outputArea = document.querySelector('#nx-insp-output-' + nodeAId);
    const outputFound = !!outputArea;
    if (outputArea) {
      outputArea.value = 'test-dork-query';
      outputArea.dispatchEvent(new Event('input', { bubbles: true }));
    }

    const connections = document.querySelectorAll('.nx-connection.connected');
    const copyBtn = document.querySelector('#nx-btn-copy-' + nodeAId);
    return {
      ok: true,
      nodeCount: allNodes.length,
      connectionCount: connections.length,
      outputFound: !!outputArea,
      outputSet: outputArea ? outputArea.value === 'test-dork-query' : false,
      copyDisabled: copyBtn ? copyBtn.disabled : true
    };
  });
  check(dataFlowResult.ok && dataFlowResult.nodeCount === 4, 'Created 2 nodes (' + dataFlowResult.nodeCount + ' total)');
  check(dataFlowResult.outputFound, 'Node A output field found in inspector');
  check(dataFlowResult.copyDisabled === false, 'Copy output action enables once a node has output');

  /* Collapse inspector so ports near the panel edge stay clickable */
  const inspectorOpenNow = await page.evaluate(() => !document.body.classList.contains('nx-inspector-collapsed'));
  if (inspectorOpenNow) {
    await page.locator('.nx-inspector-handle').click();
    await page.waitForTimeout(650);
  }
  /* Connect start nodes, verify realtime flow and disconnect from inspector */
  const outPort = await page.locator('.nx-node').nth(0).locator('.nx-port.output').boundingBox();
  const inPort = await page.locator('.nx-node').nth(1).locator('.nx-port.input').boundingBox();
  await page.mouse.move(outPort.x + outPort.width / 2, outPort.y + outPort.height / 2);
  await page.mouse.down();
  await page.mouse.move(inPort.x + inPort.width / 2, inPort.y + inPort.height / 2, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  const connMade = await page.locator('.nx-connection.connected').count();
  await page.locator('.nx-node').nth(0).locator('.nx-node-header').click();
  await page.waitForTimeout(350);
  if (await page.evaluate(() => document.body.classList.contains('nx-inspector-collapsed'))) {
    await page.locator('.nx-inspector-handle').click();
    await page.waitForTimeout(650);
  }
  const nodeAId2 = await page.locator('.nx-node').nth(0).getAttribute('data-node-id');
  await page.locator('details[data-section="pipeline"] > summary').click();
  await page.waitForTimeout(100);
  await page.locator('#nx-insp-output-' + nodeAId2).fill('realtime-check');
  await page.waitForTimeout(350);
  const downstreamValue = await page.locator('.nx-node').nth(1).locator('.nx-node-input').inputValue();
  check(connMade === 1, 'Dragging between ports creates a visible connection');
  const connGradient = await page.evaluate(() => {
    const path = document.querySelector('.nx-connection.connected');
    if (!path) return null;
    const nodes = Array.from(document.querySelectorAll('.nx-node'));
    const fromColor = nodes[0] ? nodes[0].style.getPropertyValue('--nx-node-accent') : '';
    const toColor = nodes[1] ? nodes[1].style.getPropertyValue('--nx-node-accent') : '';
    const stroke = path.style.stroke || '';
    const m = stroke.match(/url\(["']?#([^)"']+)/);
    const grad = m ? document.getElementById(m[1]) : null;
    const stops = grad ? Array.from(grad.querySelectorAll('stop')).map((s) => s.getAttribute('stop-color')) : [];
    const arrow = document.querySelector('.nx-connection-arrow');
    const probe = document.createElement('span');
    probe.style.color = toColor;
    document.body.appendChild(probe);
    const toRgb = getComputedStyle(probe).color;
    document.body.removeChild(probe);
    return { stroke, stops, arrow: arrow ? (arrow.style.fill || '') : '', units: grad ? grad.getAttribute('gradientUnits') : '', fromColor, toColor, toRgb };
  });
  check(connGradient && /^url\(["']?#nx-conn-grad-/.test(connGradient.stroke) && connGradient.units === 'userSpaceOnUse' && connGradient.stops.length === 2 && connGradient.stops[0] === connGradient.fromColor && connGradient.stops[1] === connGradient.toColor && connGradient.arrow === connGradient.toRgb, 'Connection gradients fade from source node colour to target node colour');
  check(downstreamValue === 'realtime-check', 'Output changes propagate to connected nodes in realtime');
  const outConnRemove = page.locator('.nx-conn-list .nx-conn-remove').first();
  const removeVisible = await outConnRemove.count();
  if (removeVisible) await outConnRemove.click();
  await page.waitForTimeout(250);
  const connAfterRemove = await page.locator('.nx-connection.connected').count();
  check(removeVisible > 0 && connAfterRemove === 0, 'Connections can be disconnected from the inspector');
  await page.locator('#nx-insp-input-' + nodeAId2).fill('example.com');
  await page.waitForTimeout(150);
  await page.locator('.nx-node').nth(0).locator('.nx-node-header').dblclick();
  await page.waitForTimeout(900);
  const runLabel = await page.locator('.nx-node').nth(0).locator('.nx-node-status-label').textContent();
  check(/Complete/.test(runLabel || ''), 'Double-clicking a node runs its module');
  const runHistoryInfo = await page.evaluate(async () => {
    const det = document.querySelector('details[data-section="runs"]');
    if (det && !det.open) {
      const sum = det.querySelector('summary');
      if (sum) sum.click();
      await new Promise((r) => setTimeout(r, 100));
    }
    const items = Array.from(document.querySelectorAll('.nx-run-history .nx-run-item'));
    return { found: !!det, count: items.length, text: items[0] ? items[0].textContent : '' };
  });
  check(runHistoryInfo.found && runHistoryInfo.count >= 1 && /Complete/i.test(runHistoryInfo.text) && /\d+ ms/.test(runHistoryInfo.text), 'Node inspector keeps a run history with duration for executed nodes');

  /* Right-click canvas opens the module picker with all 12 modules */
  const ctxResult = await page.evaluate(async () => {
    const wrap = document.querySelector('.nx-canvas-wrap');
    const before = document.querySelectorAll('.nx-node').length;
    wrap.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 200, clientY: 200 }));
    await new Promise(r => setTimeout(r, 100));
    const menu = document.querySelector('.nx-context-menu');
    const items = menu ? Array.from(menu.querySelectorAll('.nx-context-menu-item')) : [];
    const templates = menu ? menu.querySelectorAll('.nx-context-menu-template').length : 0;
    const recents = menu ? menu.querySelectorAll('.nx-context-menu-recent, .nx-context-menu-recent-block').length : 0;
    const filterChips = menu ? Array.from(menu.querySelectorAll('.nx-context-menu-filter')) : [];
    const toolsChip = menu ? menu.querySelector('[data-menu-filter="tools"]') : null;
    let toolsVisible = 0;
    let modulesVisibleWhenTools = 0;
    if (toolsChip) {
      toolsChip.click();
      await new Promise(r => setTimeout(r, 60));
      toolsVisible = Array.from(menu.querySelectorAll('.nx-context-menu-tool')).filter((b) => b.style.display !== 'none' && b.closest('.nx-context-menu-tools-block').style.display !== 'none').length;
      modulesVisibleWhenTools = Array.from(menu.querySelectorAll('.nx-context-menu-modules-block')).filter((b) => b.style.display !== 'none').length;
      const allChip = menu.querySelector('[data-menu-filter="all"]');
      if (allChip) allChip.click();
      await new Promise(r => setTimeout(r, 60));
    }
    let synonymHit = false;
    if (menu) {
      const s = menu.querySelector('.nx-context-menu-search');
      if (s) {
        s.value = 'person';
        s.dispatchEvent(new Event('input', { bubbles: true }));
        await new Promise(r => setTimeout(r, 60));
        const idItem = menu.querySelector('.nx-context-menu-item[data-tab-id="bc-id-tab"]');
        synonymHit = !!idItem && idItem.style.display !== 'none';
        s.value = '';
        s.dispatchEvent(new Event('input', { bubbles: true }));
        await new Promise(r => setTimeout(r, 60));
      }
    }
    const geo = items.find((b) => b.getAttribute('data-tab-id') === 'geo-tab');
    if (geo) geo.click();
    await new Promise(r => setTimeout(r, 200));
    return {
      menuShown: !!menu,
      itemCount: items.length,
      templates,
      recents,
      filterChips: filterChips.length,
      toolsVisible,
      modulesVisibleWhenTools,
      synonymHit,
      after: document.querySelectorAll('.nx-node').length,
      before
    };
  });
  check(ctxResult.menuShown && ctxResult.itemCount === 14, 'Right-click menu lists all 14 modules');
  check(ctxResult.templates >= 6, 'Right-click menu also lists guided flows and templates');
  check(ctxResult.recents === 0, 'Right-click Add anything no longer shows a Recent section');
  check(ctxResult.filterChips === 4 && ctxResult.toolsVisible >= 100 && ctxResult.modulesVisibleWhenTools === 0, 'Add anything filter chips switch between all, modules, tools and flows');
  check(ctxResult.synonymHit, 'Add anything synonym search finds Identity for a person query');
  check(ctxResult.after === ctxResult.before + 1, 'Picking a module from the right-click menu creates its node');

  /* Minimap, command palette, undo/redo, duplicate and auto arrange */
  const minimapInfo = await page.evaluate(() => ({
    exists: !!document.querySelector('.nx-minimap'),
    rects: document.querySelectorAll('.nx-minimap .nx-mini-node').length
  }));
  check(minimapInfo.exists && minimapInfo.rects > 0, 'Interactive minimap renders the graph');

  const beforePalette = await page.locator('.nx-node').count();
  await page.keyboard.press('Control+k');
  await page.waitForTimeout(200);
  const paletteItems = await page.locator('.nx-cmd-item').count();
  const paletteSections = await page.locator('.nx-cmd-section').count();
  const paletteSectionLabels = await page.locator('.nx-cmd-section').allTextContents();
  await page.locator('.nx-cmd-input').fill('geo');
  await page.locator('.nx-cmd-input').press('Enter');
  await page.waitForTimeout(350);
  const afterPalette = await page.locator('.nx-node').count();
  check(paletteItems > 12 && afterPalette === beforePalette + 1, 'Command palette searches and adds a module');
  check(paletteSections >= 4 && paletteSectionLabels.indexOf('Selected node') >= 0, 'Command palette groups commands into labelled sections and puts selected-node actions first');
  await page.keyboard.press('Control+k');
  await page.waitForTimeout(180);
  const recentPalette = await page.evaluate(() => {
    const sec = document.querySelector('.nx-cmd-section');
    const first = document.querySelector('.nx-cmd-item .nx-cmd-label');
    return { section: sec ? sec.textContent : '', first: first ? first.textContent : '' };
  });
  check(recentPalette.section === 'Recent' && /Geo/i.test(recentPalette.first || ''), 'Command palette remembers recently used commands');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(120);

  await page.keyboard.press('Control+z');
  await page.waitForTimeout(350);
  const afterUndo = await page.locator('.nx-node').count();
  await page.keyboard.press('Control+y');
  await page.waitForTimeout(350);
  const afterRedo = await page.locator('.nx-node').count();
  check(afterUndo === beforePalette && afterRedo === afterPalette, 'Undo and redo restore graph changes');

  await page.locator('.nx-node').nth(0).locator('.nx-node-header').click();
  await page.waitForTimeout(350);
  await page.keyboard.press('Control+d');
  await page.waitForTimeout(350);
  const afterDuplicate = await page.locator('.nx-node').count();
  check(afterDuplicate === afterRedo + 1, 'Ctrl+D duplicates the selected node');

  await page.locator('.nx-arrange').click();
  await page.waitForTimeout(450);
  const arranged = await page.evaluate(() => ({
    count: document.querySelectorAll('.nx-node').length,
    minimap: document.querySelectorAll('.nx-minimap .nx-mini-node').length
  }));
  check(arranged.count === afterDuplicate && arranged.minimap === arranged.count, 'Auto arrange tidies the graph and updates the minimap');

  /* Ctrl+F quick node finder */
  await page.keyboard.press('Control+f');
  await page.waitForTimeout(160);
  const finderInfo = await page.evaluate(() => ({
    open: !!document.querySelector('.nx-find-overlay'),
    items: document.querySelectorAll('.nx-find-item').length,
    count: (document.querySelector('#nx-find-count') || {}).textContent || ''
  }));
  check(finderInfo.open && finderInfo.items >= 2 && /\d+ \/ \d+/.test(finderInfo.count), 'Ctrl+F opens the in-canvas node finder');
  await page.locator('.nx-find-input').fill('generator');
  await page.waitForTimeout(100);
  await page.locator('.nx-find-input').press('Enter');
  await page.waitForTimeout(300);
  const finderChosen = await page.evaluate(() => ({
    openCount: document.querySelectorAll('.nx-find-overlay').length,
    selectedTab: (document.querySelector('.nx-node.selected') || {}).getAttribute ? document.querySelector('.nx-node.selected').getAttribute('data-tab') : ''
  }));
  check(finderChosen.openCount === 0 && finderChosen.selectedTab === 'generator-tab', 'Node finder centers and selects the matching node');
  await page.keyboard.press('Control+f');
  await page.waitForTimeout(120);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(120);
  check((await page.locator('.nx-find-overlay').count()) === 0, 'Ctrl+F node finder closes with Escape');

  /* Accessibility: help dialog, live region, keyboard focusable nodes/ports */
  const a11yBase = await page.evaluate(() => ({
    live: !!document.getElementById('nx-sr-live'),
    nodes: Array.from(document.querySelectorAll('.nx-node')).every((n) => n.getAttribute('role') === 'group' && n.getAttribute('tabindex') === '0' && !!n.getAttribute('aria-label')),
    ports: document.querySelectorAll('button.nx-port').length
  }));
  check(a11yBase.live && a11yBase.nodes && a11yBase.ports >= 4, 'Nodes, ports and live region are keyboard/screen-reader ready');
  await page.locator('.nx-help').click();
  await page.waitForTimeout(150);
  const helpOpened = await page.locator('.nx-help-overlay').count();
  const helpSearchResult = await page.evaluate(async () => {
    const inp = document.querySelector('.nx-help-search');
    const total = document.querySelectorAll('.nx-help-item').length;
    if (!inp) return { total, visible: -1, count: '' };
    inp.value = 'connection';
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));
    const visible = Array.from(document.querySelectorAll('.nx-help-item')).filter((x) => x.style.display !== 'none').length;
    const count = (document.querySelector('#nx-help-count') || {}).textContent || '';
    return { total, visible, count };
  });
  check(helpSearchResult.total >= 20 && helpSearchResult.visible >= 2 && helpSearchResult.visible < helpSearchResult.total && /of/.test(helpSearchResult.count), 'Help dialog searches and filters shortcuts');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  const helpClosed = await page.locator('.nx-help-overlay').count();
  check(helpOpened === 1 && helpClosed === 0, 'Help dialog opens from toolbar and closes with Escape');
  await page.locator('.nx-global-btn').click();
  await page.waitForTimeout(150);
  const globalItems = await page.locator('.nx-global-item').count();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  const globalClosed = await page.locator('.nx-global-menu').count();
  const globalLabels = await page.locator('.nx-global-label').allTextContents();
  await page.locator('.nx-global-btn').click();
  await page.waitForTimeout(140);
  const globalSections = await page.evaluate(() => Array.from(document.querySelectorAll('.nx-global-menu-section')).map((e) => e.textContent));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  check(globalItems >= 5 && globalClosed === 0 && !globalLabels.some((x) => /Collaboration/i.test(x)), 'Global Hugin tools menu exposes shell actions without Collaboration');
  check(globalSections.length >= 3 && globalSections.indexOf('Workspace') >= 0 && globalSections.indexOf('Investigation') >= 0 && globalSections.indexOf('System & security') >= 0, 'Global tools menu groups actions into logical sections');

  /* Compact snapshot field */
  await page.evaluate(() => window.odSnapToggle());
  await page.waitForTimeout(150);
  const snapPopInfo = await page.evaluate(() => {
    const el = document.getElementById('nx-snap-pop');
    const old = document.getElementById('od-snap-pop');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      shown: getComputedStyle(el).display !== 'none',
      width: Math.round(r.width),
      height: Math.round(r.height),
      buttons: el.querySelectorAll('[data-nx-snap]').length,
      oldVisible: old ? getComputedStyle(old).display !== 'none' : false,
      note: (el.querySelector('.nx-snap-pop-note') || {}).textContent || ''
    };
  });
  check(snapPopInfo && snapPopInfo.shown && snapPopInfo.width <= 220 && snapPopInfo.height <= 120 && snapPopInfo.buttons === 4 && !snapPopInfo.oldVisible && /No secrets/i.test(snapPopInfo.note), 'Snapshot opens as a much smaller compact field');
  await page.locator('[data-nx-snap="save"]').click();
  await page.waitForTimeout(120);
  const snapSaved = await page.evaluate(() => ({ stored: !!localStorage.getItem('od_snapshot_last'), closed: !document.getElementById('nx-snap-pop') }));
  check(snapSaved.stored && snapSaved.closed, 'Compact snapshot field saves the snapshot and closes');

  /* Floating, draggable Collaboration icon (not in a bar or menu) */
  const collabInit = await page.evaluate(() => {
    const btn = document.querySelector('.nx-collab-fab');
    if (!btn) return { ok: false };
    const r = btn.getBoundingClientRect();
    return {
      ok: true,
      inBar: !!document.querySelector('.nx-top-bar .nx-collab-fab, .nx-bottom-bar .nx-collab-fab, .nx-global-menu .nx-collab-fab'),
      left: Math.round(r.left),
      top: Math.round(r.top),
      label: btn.getAttribute('aria-label')
    };
  });
  const fabBox = await page.locator('.nx-collab-fab').boundingBox();
  await page.mouse.move(fabBox.x + fabBox.width / 2, fabBox.y + fabBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(fabBox.x + fabBox.width / 2 + 90, fabBox.y + fabBox.height / 2 - 60, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(160);
  const collabMoved = await page.evaluate(() => {
    const btn = document.querySelector('.nx-collab-fab');
    const r = btn ? btn.getBoundingClientRect() : null;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem('hugin_nodes_collab_pos_v1') || 'null'); } catch (e) {}
    return { left: r ? Math.round(r.left) : 0, top: r ? Math.round(r.top) : 0, saved: saved };
  });
  check(collabInit.ok && !collabInit.inBar && /Teams & Collaboration/.test(collabInit.label || '') && collabMoved.left !== collabInit.left && collabMoved.top !== collabInit.top && !!collabMoved.saved, 'Teams & Collaboration floats independently as a movable icon');
  await page.locator('.nx-collab-fab').click();
  await page.waitForTimeout(200);
  const collabOpen = await page.evaluate(() => {
    const ov = document.getElementById('od-collab-overlay');
    const btn = document.querySelector('.nx-collab-fab');
    const panel = document.getElementById('od-collab-panel');
    const section = panel ? panel.querySelector('.od-collab-section') : null;
    const stat = panel ? panel.querySelector('.od-collab-stat') : null;
    const tab = panel ? panel.querySelector('.od-collab-tab.active') : null;
    const pcs = panel ? getComputedStyle(panel) : null;
    return {
      open: !!(ov && !ov.hidden), expanded: btn ? btn.getAttribute('aria-expanded') : '',
      radius: pcs ? parseFloat(pcs.borderRadius) : 0,
      overflow: pcs ? pcs.overflowY : '',
      sectionRadius: section ? parseFloat(getComputedStyle(section).borderTopLeftRadius) : 0,
      statRadius: stat ? parseFloat(getComputedStyle(stat).borderTopLeftRadius) : 0,
      tabActive: !!(tab && getComputedStyle(tab).color)
    };
  });
  check(collabOpen.radius >= 20 && collabOpen.overflow === 'hidden' && collabOpen.sectionRadius >= 12 && collabOpen.statRadius >= 10 && collabOpen.tabActive, 'Collaboration module uses the modern Nodes glass UI with rounded cards and segmented tabs');
  await page.evaluate(() => { if (typeof window.odCollabClose === 'function') window.odCollabClose(); });
  await page.waitForTimeout(180);
  const collabClosed = await page.evaluate(() => {
    const ov = document.getElementById('od-collab-overlay');
    const btn = document.querySelector('.nx-collab-fab');
    return { hidden: !ov || ov.hidden, expanded: btn ? btn.getAttribute('aria-expanded') : '' };
  });
  check(collabOpen.open && collabOpen.expanded === 'true' && collabClosed.hidden && collabClosed.expanded === 'false', 'Collaboration floating icon opens and closes its panel');

  /* Whole-app tool finder: every legacy tool and global feature becomes a node */
  await page.locator('.nx-add-btn').click();
  await page.waitForTimeout(100);
  await page.locator('.nx-context-menu-search').fill('rdap');
  await page.waitForTimeout(100);
  const toolMatches = await page.evaluate(() => Array.from(document.querySelectorAll('.nx-context-menu-tool')).filter((b) => b.style.display !== 'none').map((b) => ({ card: b.getAttribute('data-tool-card'), title: (b.querySelector('.nx-context-menu-name') || {}).textContent || '' })));
  check(toolMatches.some((t) => t.card === 'od-rdap-card' && /RDAP/i.test(t.title)), 'Module library searches every tool card in the app');
  const beforeFeature = await page.locator('.nx-node').count();
  await page.locator('.nx-context-menu-tool[data-tool-card="od-rdap-card"]').first().click();
  await page.waitForTimeout(350);
  const featureNode = await page.evaluate(() => {
    const list = Array.from(document.querySelectorAll('.nx-node'));
    const n = list[list.length - 1];
    return {
      count: list.length,
      tool: n ? n.getAttribute('data-tool') : '',
      tab: n ? n.getAttribute('data-tab') : '',
      title: n ? (n.querySelector('.nx-node-title') || {}).textContent : '',
      inspector: (document.querySelector('.nx-inspector-title') || {}).textContent || '',
      visible: !!document.querySelector('#nx-module-host #od-rdap-card'),
      section: (document.querySelector('.nx-inspector-section-title') || {}).textContent || ''
    };
  });
  check(featureNode.count === beforeFeature + 1 && featureNode.tool === 'od-rdap-card' && featureNode.tab === 'bc-net-tab' && /RDAP/i.test(featureNode.title || ''), 'Selecting a tool creates a feature node for that exact tool');
  check(featureNode.visible && /RDAP/i.test(featureNode.inspector || '') && featureNode.section === 'Tool controls', 'Feature node opens and highlights its exact controls in the inspector');

  await page.locator('.nx-tools-btn').click();
  await page.waitForTimeout(150);
  const paletteAll = await page.locator('.nx-cmd-item').count();
  await page.locator('.nx-cmd-input').fill('global snapshot');
  await page.waitForTimeout(150);
  const paletteMatches = await page.locator('.nx-cmd-item').allTextContents();
  const beforeGlobal = await page.locator('.nx-node').count();
  await page.locator('.nx-cmd-input').press('Enter');
  await page.waitForTimeout(250);
  const globalNode = await page.evaluate(() => {
    const list = Array.from(document.querySelectorAll('.nx-node'));
    const n = list[list.length - 1];
    return {
      count: list.length,
      tab: n ? n.getAttribute('data-tab') : '',
      title: n ? (n.querySelector('.nx-node-title') || {}).textContent : '',
      panel: !!document.querySelector('.nx-global-node-panel'),
      openLabel: (document.querySelector('.nx-global-node-panel .nx-btn') || {}).textContent || ''
    };
  });
  check(paletteAll > 50 && paletteMatches.some((t) => /Global: Snapshot/i.test(t)), 'Tools button opens a command palette covering the whole app');
  check(globalNode.count === beforeGlobal + 1 && globalNode.tab === 'global-tab' && /Snapshot/i.test(globalNode.title || '') && globalNode.panel && /Open feature/.test(globalNode.openLabel || ''), 'Global app features can also be added as nodes');

  /* Local helper server start/stop node */
  await page.locator('.nx-add-btn').click();
  await page.waitForTimeout(100);
  await page.locator('.nx-context-menu-search').fill('helper server');
  await page.waitForTimeout(120);
  const beforeServer = await page.locator('.nx-node').count();
  await page.locator('.nx-context-menu-tool[data-tool-tab="server-tab"]').first().click();
  await page.waitForTimeout(350);
  const serverNode = await page.evaluate(() => {
    const list = Array.from(document.querySelectorAll('.nx-node'));
    const n = list[list.length - 1];
    const panel = document.querySelector('.nx-server-panel');
    const toggle = panel ? panel.querySelector('#nx-srv-toggle') : null;
    return {
      count: list.length,
      tab: n ? n.getAttribute('data-tab') : '',
      title: n ? (n.querySelector('.nx-node-title') || {}).textContent : '',
      panel: !!panel,
      toggle: toggle ? toggle.textContent.trim() : '',
      toggleHooks: toggle ? toggle.hasAttribute('data-holehe-toggle') : false,
      actions: panel ? panel.querySelectorAll('button').length : 0,
      note: panel ? (panel.querySelector('.nx-server-note') || {}).textContent || '' : ''
    };
  });
  check(serverNode.count === beforeServer + 1 && serverNode.tab === 'server-tab' && /Helper Server/i.test(serverNode.title || '') && serverNode.panel, 'Helper Server node opens the local start/stop server panel');
  check(/Start Server/.test(serverNode.toggle || '') && serverNode.toggleHooks && serverNode.actions >= 7 && /hugin-holehe-server\.py/.test(serverNode.note || ''), 'Helper Server panel exposes Start/Stop, status, restart, downloads and explains the separate local process');

  /* Common Ground node compares cases and builds shared denominators */
  await page.evaluate(() => {
    const now = new Date().toISOString();
    const mk = (id, title) => ({ id, title, status: 'open', priority: 'normal', summary: 'Shared domain shared.example.com', owner: '', folder: '', tags: ['fraud'], createdAt: now, updatedAt: now, notes: [{ id: 'n' + id, text: 'met @sharedhandle and shared.example.com', createdAt: now }], findings: [{ id: 'f' + id, title: 'Indicator', value: 'shared.example.com', description: 'shared', type: 'domain', source: 'test', tags: ['fraud'], createdAt: now }], links: [], custody: [], snapshots: [], tasks: [] });
    localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: [mk('case_alpha', 'Alpha case'), mk('case_beta', 'Beta case')] }));
    localStorage.removeItem('hugin_nodes_common_v1');
    if (typeof window.huginCaseReload === 'function') window.huginCaseReload();
  });
  const beforeCommon = await page.locator('.nx-node').count();
  await page.locator('.nx-tools-btn').click();
  await page.waitForTimeout(120);
  await page.locator('.nx-cmd-input').fill('common denominators');
  await page.waitForTimeout(120);
  await page.locator('.nx-cmd-input').press('Enter');
  await page.waitForTimeout(350);
  const commonResult = await page.evaluate(() => {
    const list = Array.from(document.querySelectorAll('.nx-node'));
    const n = list[list.length - 1];
    return {
      count: list.length,
      tab: n ? n.getAttribute('data-tab') : '',
      panel: !!document.querySelector('.nx-common-panel'),
      cases: document.querySelectorAll('.nx-common-case').length,
      shared: Array.from(document.querySelectorAll('.nx-common-value')).map((e) => e.textContent),
      stats: (document.querySelector('.nx-common-stats') || {}).innerText || ''
    };
  });
  check(commonResult.count === beforeCommon + 1 && commonResult.tab === 'common-tab' && commonResult.panel, 'Common Ground node opens the case comparison panel');
  check(commonResult.cases === 2 && commonResult.shared.some((v) => v === 'shared.example.com') && commonResult.shared.some((v) => v === '#fraud') && /2\s*selected/.test(commonResult.stats), 'Common Ground compares cases and surfaces shared denominators');
  await page.locator('[data-common-case-create]').click();
  await page.waitForTimeout(350);
  const sharedCase = await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
    const c = (d.cases || [])[0];
    return { count: (d.cases || []).length, title: c ? c.title : '', notes: c && c.notes ? c.notes.map((n) => n.text).join(' ') : '', tags: c ? c.tags || [] : [] };
  });
  check(sharedCase.count === 3 && /Shared denominators/i.test(sharedCase.title || '') && /shared\.example\.com/.test(sharedCase.notes) && sharedCase.tags.indexOf('shared') >= 0, 'Common Ground can create a shared case from the common denominators');
  await page.waitForTimeout(1300);
  const factsTitle = await page.evaluate(() => (document.querySelector('.nx-facts-title') || {}).textContent || '');
  check(factsTitle === sharedCase.title, 'Facts card heading takes the active case name');

  /* Drag-to-pin favorite icons and workspace profiles */
  await page.locator('.nx-reset-graph').click();
  await page.waitForTimeout(250);
  await page.locator('.nx-add-btn').click();
  await page.waitForTimeout(80);
  await page.locator('.nx-context-menu-item[data-tab-id="geo-tab"]').click();
  await page.waitForTimeout(250);
  const geoHeader = page.locator('.nx-node').last().locator('.nx-node-header');
  const geoBox = await geoHeader.boundingBox();
  const bottomBox = await page.locator('.nx-bottom-bar').boundingBox();
  const favBeforeDrag = await page.locator('.nx-favorites[data-bar="bottom"] .nx-fav-btn').count();
  await page.mouse.move(geoBox.x + geoBox.width / 2, geoBox.y + geoBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(bottomBox.x + bottomBox.width / 2, bottomBox.y + bottomBox.height / 2, { steps: 16 });
  await page.waitForTimeout(120);
  const dropHighlighted = await page.locator('.nx-bottom-bar').evaluate((el) => el.classList.contains('nx-drop-target'));
  await page.mouse.up();
  await page.waitForTimeout(300);
  const favResult = await page.evaluate(() => {
    const stored = JSON.parse(localStorage.getItem('hugin_nodes_favorites_v1') || '[]');
    return {
      bottomIcons: document.querySelectorAll('.nx-favorites[data-bar="bottom"] .nx-fav-btn').length,
      stored: stored.map((f) => ({ title: f.title, bar: f.bar }))
    };
  });
  check(dropHighlighted && favResult.bottomIcons === favBeforeDrag + 1 && favResult.stored.some((f) => f.title === 'Geo Location' && f.bar === 'bottom'), 'Dragging a node onto the bottom bar pins it as an icon there');

  await page.locator('.nx-profile-btn').click();
  await page.waitForTimeout(150);
  const profileMenuShown = await page.locator('.nx-profile-menu').count();
  await page.locator('#nx-profile-name-input').fill('Dork');
  await page.locator('[data-profile-save]').click();
  await page.waitForTimeout(200);
  const profileResult = await page.evaluate(() => {
    const pd = JSON.parse(localStorage.getItem('hugin_nodes_profiles_v1') || '{}');
    return { active: pd.active, profiles: (pd.profiles || []).map((p) => ({ id: p.id, name: p.name, count: (p.favorites || []).length })) };
  });
  check(profileMenuShown === 1 && profileResult.profiles.some((p) => p.name === 'Dork') && profileResult.profiles.some((p) => p.id === profileResult.active && p.name === 'Dork'), 'Workspace profiles save the current bar icons as a named profile');

  const dorkId = (profileResult.profiles.find((p) => p.name === 'Dork') || {}).id;
  await page.locator('.nx-profile-btn').click();
  await page.waitForTimeout(120);
  await page.locator('[data-profile-rename="' + dorkId + '"]').click();
  await page.waitForTimeout(80);
  await page.locator('[data-profile-rename-input="' + dorkId + '"]').fill('Dork Dock');
  await page.locator('[data-profile-rename-input="' + dorkId + '"]').press('Enter');
  await page.waitForTimeout(180);
  const renamedDock = await page.evaluate((id) => {
    const pd = JSON.parse(localStorage.getItem('hugin_nodes_profiles_v1') || '{}');
    const hit = (pd.profiles || []).find((p) => p.id === id);
    const btn = document.querySelector('.nx-profile-btn');
    return { name: hit ? hit.name : '', label: btn ? (btn.getAttribute('aria-label') || btn.getAttribute('data-tip') || '') : '' };
  }, dorkId);
  check(renamedDock.name === 'Dork Dock' && /Dork Dock/.test(renamedDock.label || ''), 'Dock profiles can be renamed from the dock menu');

  await page.locator('[data-profile-duplicate="' + dorkId + '"]').click();
  await page.waitForTimeout(180);
  const dupDock = await page.evaluate((id) => {
    const pd = JSON.parse(localStorage.getItem('hugin_nodes_profiles_v1') || '{}');
    const src = (pd.profiles || []).find((p) => p.id === id);
    const copy = (pd.profiles || []).find((p) => p.name === 'Dork Dock copy');
    return { srcColor: src ? src.color : '', copyColor: copy ? copy.color : '', copyIcons: copy ? (copy.favorites || []).length : -1, srcIcons: src ? (src.favorites || []).length : -1 };
  }, dorkId);
  check(!!dupDock.copyColor && dupDock.copyColor !== dupDock.srcColor && dupDock.copyIcons === dupDock.srcIcons, 'Profiles can be duplicated with their own colour and dock icons');
  const colorResult = await page.evaluate((id) => {
    const inp = document.querySelector('[data-profile-color="' + id + '"]');
    if (!inp) return null;
    inp.value = '#123456';
    inp.dispatchEvent(new Event('change', { bubbles: true }));
    const pd = JSON.parse(localStorage.getItem('hugin_nodes_profiles_v1') || '{}');
    const hit = (pd.profiles || []).find((p) => p.id === id);
    const dock = document.querySelector('.nx-profile-dock-btn[data-profile-dock-id="' + id + '"]');
    return { color: hit ? hit.color : '', dockColor: dock ? dock.style.getPropertyValue('--profile-color') : '' };
  }, dorkId);
  check(colorResult && colorResult.color === '#123456' && colorResult.dockColor === '#123456', 'Profile colour can be changed from the profile menu and updates the dock');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(120);

  await page.locator('.nx-favorites[data-bar="bottom"] .nx-fav-btn').first().click({ button: 'right' });
  await page.waitForTimeout(150);
  await page.locator('.nx-profile-btn').click();
  await page.waitForTimeout(100);
  await page.locator('.nx-profile-item[data-profile-id="default"]').click();
  await page.waitForTimeout(200);
  const switchedProfile = await page.evaluate(() => {
    const pd = JSON.parse(localStorage.getItem('hugin_nodes_profiles_v1') || '{}');
    const dork = (pd.profiles || []).find((p) => p.name === 'Dork Dock');
    return { active: pd.active, icons: document.querySelectorAll('.nx-fav-btn').length, dorkCount: dork ? dork.favorites.length : -1 };
  });
  check(switchedProfile.active === 'default' && switchedProfile.icons === defaultFavCount && switchedProfile.dorkCount === defaultFavCount - 1, 'Switching profiles restores that profile to the bar');

  const favTopBefore = await page.locator('.nx-favorites[data-bar="top"] .nx-fav-btn').count();
  const favBox = await page.locator('.nx-favorites[data-bar="top"] .nx-fav-btn').first().boundingBox();
  const bottomBarBox = await page.locator('.nx-bottom-bar').boundingBox();
  await page.mouse.move(favBox.x + favBox.width / 2, favBox.y + favBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(bottomBarBox.x + bottomBarBox.width / 2, bottomBarBox.y + bottomBarBox.height / 2, { steps: 14 });
  await page.waitForTimeout(100);
  const favMoveHighlight = await page.locator('.nx-bottom-bar').evaluate((el) => el.classList.contains('nx-fav-drop-target'));
  await page.mouse.up();
  await page.waitForTimeout(250);
  const favMoved = await page.evaluate(() => {
    const stored = JSON.parse(localStorage.getItem('hugin_nodes_favorites_v1') || '[]');
    return { top: document.querySelectorAll('.nx-favorites[data-bar="top"] .nx-fav-btn').length, bottom: document.querySelectorAll('.nx-favorites[data-bar="bottom"] .nx-fav-btn').length, bottomBars: stored.filter((f) => (f.bar || 'top') === 'bottom').length };
  });
  check(favMoveHighlight && favMoved.top === favTopBefore - 1 && favMoved.bottomBars >= 1, 'Favorite icons can be dragged between the top and bottom bars');

  /* Saved node networks as profiles + opening a new network */
  const beforeNetwork = await page.evaluate(() => {
    const ds = JSON.parse(localStorage.getItem('hugin_nodes_desktops_v1') || '{}');
    const pd = JSON.parse(localStorage.getItem('hugin_nodes_profiles_v1') || '{}');
    return { desktops: (ds.desktops || []).length, profiles: (pd.profiles || []).length };
  });
  await page.locator('.nx-profile-dock-new').click();
  await page.waitForTimeout(300);
  const newNetwork = await page.evaluate(() => {
    const ds = JSON.parse(localStorage.getItem('hugin_nodes_desktops_v1') || '{}');
    const pd = JSON.parse(localStorage.getItem('hugin_nodes_profiles_v1') || '{}');
    const activeProf = (pd.profiles || []).find((p) => p.id === pd.active);
    const activeDesk = (ds.desktops || []).find((d) => d.id === ds.active);
    return {
      desktops: (ds.desktops || []).length,
      profiles: (pd.profiles || []).length,
      activeName: activeProf ? activeProf.name : '',
      deskName: activeDesk ? activeDesk.name : '',
      profileId: activeDesk ? activeDesk.profileId : '',
      activeProfile: pd.active,
      startNodes: document.querySelectorAll('.nx-node-start').length,
      icons: document.querySelectorAll('.nx-fav-btn').length
    };
  });
  check(newNetwork.desktops === beforeNetwork.desktops + 1 && newNetwork.profiles === beforeNetwork.profiles + 1 && /^Network \d+/.test(newNetwork.activeName || '') && newNetwork.deskName === newNetwork.activeName && newNetwork.profileId === newNetwork.activeProfile && newNetwork.startNodes === 2 && newNetwork.icons === defaultFavCount, 'New node network creates its own profile, desktop, colour, dock and start graph');
  const newNetworkId = newNetwork.activeProfile;
  await page.locator('.nx-profile-dock-btn[data-profile-dock-id="default"]').click();
  await page.waitForTimeout(350);
  const defaultNetwork = await page.evaluate(() => ({
    activeProfile: JSON.parse(localStorage.getItem('hugin_nodes_profiles_v1') || '{}').active,
    icons: document.querySelectorAll('.nx-fav-btn').length
  }));
  check(defaultNetwork.activeProfile === 'default' && defaultNetwork.icons === defaultFavCount, 'Clicking a colored profile opens its saved node network and dock');
  await page.locator('.nx-profile-dock-btn[data-profile-dock-id="' + newNetworkId + '"]').click();
  await page.waitForTimeout(350);
  const reopenedNetwork = await page.evaluate(() => ({
    activeProfile: JSON.parse(localStorage.getItem('hugin_nodes_profiles_v1') || '{}').active,
    nodes: document.querySelectorAll('.nx-node').length
  }));
  check(reopenedNetwork.activeProfile === newNetworkId && reopenedNetwork.nodes === 2, 'A saved node network profile can be reopened from its coloured dock button');
  await page.locator('.nx-desktop-remove').click();
  await page.waitForTimeout(300);
  const closedNetwork = await page.evaluate(() => {
    const ds = JSON.parse(localStorage.getItem('hugin_nodes_desktops_v1') || '{}');
    const pd = JSON.parse(localStorage.getItem('hugin_nodes_profiles_v1') || '{}');
    const activeDesk = (ds.desktops || []).find((d) => d.id === ds.active);
    return { count: (ds.desktops || []).length, activeProfile: pd.active, profileId: activeDesk ? activeDesk.profileId : '' };
  });
  check(closedNetwork.count === beforeNetwork.desktops && closedNetwork.activeProfile === closedNetwork.profileId, 'Closing a node network desktop returns to another saved profile/network');

  /* Automatic category monitoring catches the same transfer in three node outputs */
  const monitoredLine = 'Thomas Jensen transferred 5000 USD to IBAN DE89 3704 0044 0532 0130 00';
  const monitorCount = await page.locator('.nx-node').count();
  if (monitorCount >= 3) {
    await page.evaluate(async (line) => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const list = Array.from(document.querySelectorAll('.nx-node')).slice(0, 3);
      for (const node of list) {
        const header = node.querySelector('.nx-node-header');
        if (header) header.click();
        await sleep(180);
        const id = node.getAttribute('data-node-id');
        const det = document.querySelector('details[data-section="pipeline"]');
        if (det && !det.open) { const sum = det.querySelector('summary'); if (sum) sum.click(); await sleep(60); }
        const ta = document.getElementById('nx-insp-output-' + id);
        if (ta) { ta.value = line; ta.dispatchEvent(new Event('input', { bubbles: true })); }
        await sleep(850);
      }
    }, monitoredLine);
  }
  const monitored = await page.evaluate((line) => {
    const stored = JSON.parse(localStorage.getItem('hugin_nodes_periphery_v1') || '{}');
    const hit = (stored.facts || []).filter((f) => f.auto && f.text === line)[0];
    return hit ? { count: hit.count, category: hit.category } : null;
  }, monitoredLine);
  check(monitored && monitored.count >= 3 && monitored.category === 'Transfer', 'Category monitoring automatically flags a repeated transfer as a pattern');

  /* Colored profile dock in the lower-left corner loads profile + node network */
  const profileDock = await page.evaluate(() => {
    const dock = document.querySelector('.nx-profile-dock');
    if (!dock) return { ok: false };
    const r = dock.getBoundingClientRect();
    const btns = Array.from(dock.querySelectorAll('.nx-profile-dock-btn'));
    return {
      ok: true,
      inCorner: r.left >= 0 && r.left < window.innerWidth / 2 && r.bottom > window.innerHeight / 2 && r.bottom <= window.innerHeight + 1,
      count: btns.length,
      colors: btns.map((b) => b.style.getPropertyValue('--profile-color')),
      labels: btns.map((b) => b.getAttribute('aria-label') || '')
    };
  });
  check(profileDock.ok && profileDock.inCorner && profileDock.count >= 4 && new Set(profileDock.colors).size >= 3, 'Profiles appear as colored dock buttons in the lower-left corner');
  await page.locator('.nx-profile-dock-btn[data-profile-dock-id="personal"]').click();
  await page.waitForTimeout(350);
  const personalProfile = await page.evaluate(() => {
    const pd = JSON.parse(localStorage.getItem('hugin_nodes_profiles_v1') || '{}');
    return {
      active: pd.active,
      nodes: document.querySelectorAll('.nx-node').length,
      tabs: Array.from(document.querySelectorAll('.nx-node')).map((n) => n.getAttribute('data-tab')),
      icons: document.querySelectorAll('.nx-fav-btn').length
    };
  });
  check(personalProfile.active === 'personal' && personalProfile.nodes >= 4 && personalProfile.tabs.indexOf('generator-tab') >= 0 && personalProfile.tabs.indexOf('bc-id-tab') >= 0 && personalProfile.icons === 6, 'Clicking the green profile loads its dock and its node network');
  await page.locator('.nx-profile-dock-btn[data-profile-dock-id="default"]').click();
  await page.waitForTimeout(350);
  const completeProfile = await page.evaluate(() => {
    const pd = JSON.parse(localStorage.getItem('hugin_nodes_profiles_v1') || '{}');
    return { active: pd.active, startNodes: document.querySelectorAll('.nx-node-start').length, icons: document.querySelectorAll('.nx-fav-btn').length };
  });
  check(completeProfile.active === 'default' && completeProfile.startNodes === 2 && completeProfile.icons === defaultFavCount, 'Clicking the Simple profile restores its dock and node network');

  /* Profiles and cases stay separate across profile operations */
  const casesStillSeparate = await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
    const pd = JSON.parse(localStorage.getItem('hugin_nodes_profiles_v1') || '{}');
    return { cases: (d.cases || []).length, profiles: (pd.profiles || []).map((p) => p.name), caseworkName: (pd.profiles || []).filter((p) => p.id === 'casework').map((p) => p.name)[0] || '' };
  });
  check(casesStillSeparate.cases >= 3 && casesStillSeparate.caseworkName === 'Journalist workflow' && !casesStillSeparate.profiles.some((n) => /Casework/i.test(n)), 'Profiles and cases are separate concepts and profile operations do not touch case data');

  /* Connections survive reload and are drawn immediately on update */
  const reloadContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC' });
  const reloadPage = await reloadContext.newPage();
  const reloadErrors = [];
  reloadPage.on('pageerror', (e) => reloadErrors.push(e.message));
  await reloadPage.goto('file://' + NODES);
  await reloadPage.waitForTimeout(2400);
  await reloadPage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await reloadPage.waitForTimeout(200);
  if (await reloadPage.locator('[data-preload-load]').count()) {
    await reloadPage.locator('[data-preload-load]').click();
    await reloadPage.waitForTimeout(300);
  }
  const multiPortInfo = await reloadPage.evaluate(() => {
    const nodes = Array.from(document.querySelectorAll('.nx-node'));
    const gen = nodes.find((n) => n.getAttribute('data-tab') === 'generator-tab');
    const cases = nodes.find((n) => n.getAttribute('data-tab') === 'case-tab');
    const genOut = gen ? Array.from(gen.querySelectorAll('.nx-port-stack-out .nx-port')) : [];
    const genIn = gen ? Array.from(gen.querySelectorAll('.nx-port-stack-in .nx-port')) : [];
    const caseOut = cases ? Array.from(cases.querySelectorAll('.nx-port-stack-out .nx-port')) : [];
    const labels = genOut.map((p) => p.getAttribute('aria-label') || '');
    const normLabels = labels.map((l) => l.toLowerCase().replace(/^output port\s+|\s+for\s+.*$/g, ''));
    return {
      genOut: genOut.length,
      genIn: genIn.length,
      caseOut: caseOut.length,
      labels,
      uniqueLabels: new Set(normLabels).size === normLabels.length,
      keys: genOut.map((p) => p.getAttribute('data-port'))
    };
  });
  check(multiPortInfo.genOut === 5 && multiPortInfo.genIn === 5 && multiPortInfo.caseOut === 4 && multiPortInfo.labels.some((l) => /Presets/.test(l)) && multiPortInfo.keys[1] === 'output:1' && multiPortInfo.uniqueLabels, 'Nodes with multiple options expose one unique connection hole per option on both sides');
  const dragConn = async (fromBox, toBox) => {
    await reloadPage.mouse.move(fromBox.x + fromBox.width / 2, fromBox.y + fromBox.height / 2);
    await reloadPage.mouse.down();
    await reloadPage.mouse.move(toBox.x + toBox.width / 2, toBox.y + toBox.height / 2, { steps: 10 });
    await reloadPage.mouse.up();
    await reloadPage.waitForTimeout(200);
  };
  const clearToasts = async () => reloadPage.evaluate(() => document.querySelectorAll('.nx-toast').forEach((t) => t.remove()));
  const lastToast = async () => reloadPage.evaluate(() => {
    const all = Array.from(document.querySelectorAll('.nx-toast'));
    const t = all[all.length - 1];
    return t ? { text: t.textContent || '', error: t.classList.contains('error') } : null;
  });
  const portBox = async (nodeIdx, key) => reloadPage.locator('.nx-node').nth(nodeIdx).locator('.nx-port[data-port="' + key + '"]').boundingBox();
  await dragConn(await portBox(0, 'output'), await portBox(1, 'input'));
  await reloadPage.waitForTimeout(350);

  /* Right-clicking a connection offers reverse and disconnect */
  async function openConnMenu() {
    await reloadPage.evaluate(() => {
      const hit = document.querySelector('.nx-connection-hit');
      if (hit) hit.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 300, clientY: 450 }));
    });
    await reloadPage.waitForTimeout(160);
  }
  await openConnMenu();
  const connMenuInfo = await reloadPage.evaluate(() => {
    const menu = document.querySelector('.nx-conn-menu');
    return { shown: !!menu, labels: menu ? Array.from(menu.querySelectorAll('.nx-conn-menu-label')).map((e) => e.textContent) : [] };
  });
  check(connMenuInfo.shown && connMenuInfo.labels.indexOf('Reverse direction') >= 0 && connMenuInfo.labels.indexOf('Disconnect') >= 0, 'Right-clicking a connection opens its action menu');
  await reloadPage.locator('[data-conn-menu-action="reverse"]').click();
  await reloadPage.waitForTimeout(350);
  const reversedConn = await reloadPage.evaluate(() => {
    const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}');
    const c = (g.connections || [])[0];
    return c ? { fromNode: c.fromNode, fromPort: c.fromPort, toNode: c.toNode, toPort: c.toPort } : null;
  });
  check(reversedConn && reversedConn.fromNode === 'node-2' && reversedConn.fromPort === 'output' && reversedConn.toNode === 'node-1' && reversedConn.toPort === 'input', 'Connection action menu can reverse a connection direction');
  await openConnMenu();
  await reloadPage.locator('[data-conn-menu-action="reverse"]').click();
  await reloadPage.waitForTimeout(350);
  const restoredConn = await reloadPage.evaluate(() => {
    const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}');
    const c = (g.connections || [])[0];
    return c ? { fromNode: c.fromNode, fromPort: c.fromPort, toNode: c.toNode, toPort: c.toPort } : null;
  });
  check(restoredConn && restoredConn.fromNode === 'node-1' && restoredConn.fromPort === 'output' && restoredConn.toNode === 'node-2' && restoredConn.toPort === 'input', 'Reversing a connection twice restores its original direction');

  /* Drag a connection endpoint handle to rewire one end without deleting the edge */
  const handleConnId = await reloadPage.locator('.nx-connection.connected').first().getAttribute('data-conn-id');
  await reloadPage.evaluate((id) => window.huginNodesSetConnectionLabel(id, 'keep label'), handleConnId);
  await reloadPage.waitForTimeout(220);
  const srcHandle = await reloadPage.locator('.nx-connection-handle[data-conn-end="from"]').first().boundingBox();
  const newSourcePort = await portBox(0, 'output:1');
  await reloadPage.mouse.move(srcHandle.x + srcHandle.width / 2, srcHandle.y + srcHandle.height / 2);
  await reloadPage.mouse.down();
  await reloadPage.mouse.move(newSourcePort.x + newSourcePort.width / 2, newSourcePort.y + newSourcePort.height / 2, { steps: 12 });
  await reloadPage.mouse.up();
  await reloadPage.waitForTimeout(420);
  const endpointRewire = await reloadPage.evaluate((id) => {
    const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}');
    const c = (g.connections || []).find((x) => x.id === id);
    return { count: document.querySelectorAll('.nx-connection.connected').length, conn: c ? { id: c.id, fromPort: c.fromPort, toNode: c.toNode, toPort: c.toPort, label: c.label } : null };
  }, handleConnId);
  check(endpointRewire.count === 1 && endpointRewire.conn && endpointRewire.conn.fromPort === 'output:1' && endpointRewire.conn.toNode === 'node-2' && endpointRewire.conn.toPort === 'input' && endpointRewire.conn.label === 'keep label', 'Dragging a connection endpoint handle rewires that end and keeps the same edge, label and other end');
  await reloadPage.evaluate((id) => { window.huginNodesRewireConnection(id, 'node-1', 'output', 'node-2', 'input'); window.huginNodesSetConnectionLabel(id, ''); }, handleConnId);
  await reloadPage.waitForTimeout(260);

  /* Invalid or duplicate connections show red warnings instead of silently doing nothing */
  await clearToasts();
  await dragConn(await portBox(0, 'output'), await portBox(1, 'input'));
  const dupToast = await lastToast();
  const dupCount = await reloadPage.locator('.nx-connection.connected').count();
  check(dupToast && dupToast.error && /already connected/i.test(dupToast.text) && dupCount === 1, 'Trying an existing connection shows a red warning');
  await clearToasts();
  await dragConn(await portBox(0, 'output'), await portBox(1, 'output'));
  const incompatToast = await lastToast();
  const incompatCount = await reloadPage.locator('.nx-connection.connected').count();
  check(incompatToast && incompatToast.error && /output port to an input port/i.test(incompatToast.text) && incompatCount === 1, 'Connecting two output ports shows a red warning');
  await clearToasts();
  await dragConn(await portBox(0, 'output'), await portBox(0, 'input'));
  const selfToast = await lastToast();
  const selfCount = await reloadPage.locator('.nx-connection.connected').count();
  check(selfToast && selfToast.error && /cannot connect to itself/i.test(selfToast.text) && selfCount === 1, 'Connecting a node to itself shows a red warning');

  /* Dropping on a node card connects to its opposite port */
  await reloadPage.evaluate(() => {
    const hit = document.querySelector('.nx-connection-hit');
    if (hit) hit.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
  await reloadPage.waitForTimeout(250);
  const disconnectedCount = await reloadPage.locator('.nx-connection.connected').count();
  const targetNodeBox = await reloadPage.locator('.nx-node').nth(1).boundingBox();
  await dragConn(await portBox(0, 'output'), targetNodeBox);
  const bodyConnectCount = await reloadPage.locator('.nx-connection.connected').count();
  check(disconnectedCount === 0 && bodyConnectCount === 1, 'Dropping a connection on another node card connects any node to any node');
  /* A second, option-specific edge between the same nodes is allowed */
  await dragConn(await portBox(0, 'output:1'), await portBox(1, 'input:1'));
  const optionEdgeCount = await reloadPage.locator('.nx-connection.connected').count();
  check(optionEdgeCount === 2, 'Separate option ports can carry separate edges between the same two nodes');
  await reloadPage.waitForTimeout(350);
  const beforeReloadConn = await reloadPage.locator('.nx-connection.connected').count();
  await reloadPage.evaluate(() => window.dispatchEvent(new Event('resize')));
  await reloadPage.waitForTimeout(300);
  const reloadedConn = await reloadPage.evaluate(() => {
    const svg = document.querySelector('.nx-connections');
    const conn = svg ? svg.querySelector('.nx-connection.connected') : null;
    return {
      count: svg ? svg.querySelectorAll('.nx-connection.connected').length : 0,
      overflow: svg ? getComputedStyle(svg).overflow : '',
      gradient: conn ? /url\(/.test(conn.style.stroke || '') : false,
      defs: svg ? svg.querySelectorAll('linearGradient').length : 0
    };
  });
  check(beforeReloadConn === 2 && reloadedConn.count === 2 && reloadedConn.gradient && reloadedConn.defs >= 2, 'Connections are redrawn immediately after graph updates');
  check(reloadedConn.overflow === 'visible', 'Connection SVG keeps wires drawn outside the viewport box');
  check(reloadErrors.length === 0, 'No uncaught reload page errors (' + reloadErrors.slice(0, 2).join(' | ') + ')');
  await reloadContext.close();

  /* Preload team sign-in flow loads the member's saved profile */
  const loginContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC' });
  const loginPage = await loginContext.newPage();
  const loginErrors = [];
  loginPage.on('pageerror', (e) => loginErrors.push(e.message));
  await loginPage.goto('file://' + NODES);
  await loginPage.waitForTimeout(2400);
  await loginPage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await loginPage.waitForTimeout(200);
  await loginPage.locator('[data-preload-load]').click();
  await loginPage.waitForTimeout(300);
  const createdTeam = await loginPage.evaluate(async () => {
    try {
      const res = await window.odTeamAuthCreateTeam({ teamName: 'Preload Unit', teamPassword: 'team-pass-123', name: 'Ada', username: 'ada', password: 'user-pass-123', requireLogin: true });
      return { ok: !!res && !!res.team, teamId: res && res.team ? res.team.id : '', code: res && res.team ? res.team.code || '' : '' };
    } catch (e) { return { ok: false, error: String(e && e.message || e) }; }
  });
  check(createdTeam.ok, 'Secure team can be created for preload login (' + (createdTeam.error || '') + ')');
  await loginPage.reload();
  await loginPage.waitForTimeout(2600);
  await loginPage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await loginPage.waitForTimeout(250);
  const defaultProfileStep = await loginPage.evaluate(() => {
    const el = document.getElementById('nx-preload');
    return {
      visible: !!el && !el.hidden && getComputedStyle(el).display !== 'none',
      step: el ? el.getAttribute('data-step') : '',
      title: el ? ((el.querySelector('#nx-preload-title') || {}).textContent || '') : '',
      profiles: el ? el.querySelectorAll('.nx-preload-profile').length : 0,
      loginOption: !!(el && el.querySelector('[data-preload-go-login]')),
      launch: !!(el && el.querySelector('.nx-preload-launch'))
    };
  });
  check(defaultProfileStep.visible && defaultProfileStep.step === 'profile' && defaultProfileStep.title === 'Hugin Nodes' && defaultProfileStep.launch && defaultProfileStep.profiles === 0 && defaultProfileStep.loginOption, 'Free local launch card is the default even when a secure team exists');
  await loginPage.locator('[data-preload-load]').click();
  await loginPage.waitForTimeout(350);
  const freeLocalLoad = await loginPage.evaluate(() => ({
    hidden: document.getElementById('nx-preload').hidden,
    locked: document.body.classList.contains('od-ta-locked'),
    taHidden: (document.getElementById('od-teamauth-overlay') || {}).hidden !== false,
    nodes: document.querySelectorAll('.nx-node').length,
    noTeams: document.body.classList.contains('nx-no-teams')
  }));
  check(freeLocalLoad.hidden && !freeLocalLoad.locked && freeLocalLoad.taHidden && freeLocalLoad.nodes === 2 && !freeLocalLoad.noTeams, 'Default free local profile loads without team sign-in even when a secure team exists');
  await loginPage.reload();
  await loginPage.waitForTimeout(2500);
  await loginPage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await loginPage.waitForTimeout(250);
  await loginPage.locator('[data-preload-go-login]').click();
  await loginPage.waitForTimeout(250);
  const loginStep = await loginPage.evaluate(() => {
    const el = document.getElementById('nx-preload');
    return {
      visible: !!el && !el.hidden && getComputedStyle(el).display !== 'none',
      step: el ? el.getAttribute('data-step') : '',
      mode: el ? el.getAttribute('data-login-mode') : '',
      teams: el ? el.querySelectorAll('#nx-preload-team option').length : 0,
      hasLogin: !!(el && el.querySelector('[data-preload-login]')),
      localEscape: el ? el.querySelectorAll('[data-preload-skip-login],[data-preload-cancel-login]').length : -1,
      eye: el ? el.querySelectorAll('.nx-preload-eye').length : 0
    };
  });
  check(loginStep.visible && loginStep.step === 'login' && loginStep.mode === 'sign' && loginStep.teams >= 1 && loginStep.hasLogin && loginStep.localEscape === 0 && loginStep.eye >= 1, 'Team sign-in is optional from the default launch card and opens a compact exclusive team login with password visibility');
  const inlineLogin = await loginPage.evaluate(() => {
    const el = document.getElementById('nx-preload');
    const card = el ? el.querySelector('.nx-preload-card') : null;
    const r = card ? card.getBoundingClientRect() : null;
    return { inline: !!(card && card.classList.contains('nx-preload-login-inline') && card.classList.contains('nx-preload-launch-shell')), w: r ? Math.round(r.width) : 0, h: r ? Math.round(r.height) : 0, title: (el && el.querySelector('#nx-preload-title') ? el.querySelector('#nx-preload-title').textContent : '') };
  });
  check(inlineLogin.inline && inlineLogin.w <= 430 && inlineLogin.h <= 460 && inlineLogin.title === 'Hugin Nodes', 'Team login is an inline compact form inside the same launch card');
  await loginPage.locator('#nx-preload-team').selectOption(createdTeam.teamId);
  await loginPage.locator('#nx-preload-user').fill('ada');
  await loginPage.locator('#nx-preload-pass').fill('user-pass-123');
  await loginPage.locator('[data-preload-login]').click();
  await loginPage.waitForSelector('#nx-preload[data-step="profile"]', { timeout: 20000 });
  const afterLogin = await loginPage.evaluate(() => {
    const el = document.getElementById('nx-preload');
    const ta = document.getElementById('od-teamauth-overlay');
    return {
      step: el ? el.getAttribute('data-step') : '',
      user: el && el.querySelector('.nx-preload-user-copy strong') ? el.querySelector('.nx-preload-user-copy strong').textContent : '',
      launch: !!(el && el.querySelector('.nx-preload-launch')),
      profiles: el ? el.querySelectorAll('.nx-preload-profile').length : 0,
      taHidden: ta ? ta.hidden : true
    };
  });
  check(afterLogin.step === 'profile' && /Ada/i.test(afterLogin.user) && afterLogin.launch && afterLogin.profiles === 0 && afterLogin.taHidden, 'Preload sign-in shows the signed-in member on the minimal launch card');
  await loginPage.locator('[data-preload-load]').click();
  await loginPage.waitForTimeout(400);
  const afterProfileLoad = await loginPage.evaluate(() => {
    const pd = JSON.parse(localStorage.getItem('hugin_nodes_profiles_v1') || '{}');
    const map = JSON.parse(localStorage.getItem('hugin_nodes_member_profiles_v1') || '{}');
    return { hidden: document.getElementById('nx-preload').hidden, active: pd.active, nodes: document.querySelectorAll('.nx-node').length, mapped: Object.keys(map).length };
  });
  check(afterProfileLoad.hidden && afterProfileLoad.nodes === 2 && afterProfileLoad.mapped >= 1, 'After sign-in Open workspace enters the node workspace and remembers the member profile');
  const authLifecycle = await loginPage.evaluate(async (teamId) => {
    const out = {};
    out.changed = await window.odTeamAuthChangePassword('user-pass-123', 'user-pass-456');
    const added = await window.odTeamAuthAddTeammate({ name: 'Bob', username: 'bob', password: 'bob-pass-123', role: 'viewer' });
    out.addedRole = added && added.role;
    out.reset = await window.odTeamAuthResetPassword(added.id, 'bob-pass-456');
    out.rotatedCode = await window.odTeamAuthRotateCode();
    out.removed = await window.odTeamAuthRemoveTeammate(added.id);
    out.after = await window.odTeamAuthState();
    await window.odTeamAuthLock('user');
    let oldFail = '';
    try { await window.odTeamAuthLogin(teamId, '', 'ada', 'user-pass-123'); } catch (e) { oldFail = e && e.message ? e.message : 'failed'; }
    const relog = await window.odTeamAuthLogin(teamId, '', 'ada', 'user-pass-456');
    out.oldFail = oldFail;
    out.relogRole = relog && relog.account ? relog.account.role : '';
    return out;
  }, createdTeam.teamId);
  check(authLifecycle.changed && authLifecycle.addedRole === 'viewer' && authLifecycle.reset && authLifecycle.rotatedCode && authLifecycle.rotatedCode.length === 8 && authLifecycle.removed && authLifecycle.after && authLifecycle.after.accounts.length === 1 && /Wrong user password/i.test(authLifecycle.oldFail) && authLifecycle.relogRole === 'owner', 'Login system supports password change, teammate reset/removal, team-code rotation and re-login with the new password');
  const collabLink = await loginPage.evaluate(async () => {
    const added = await window.odTeamAuthAddTeammate({ name: 'Carla', username: 'carla', password: 'carla-pass-123', role: 'viewer' });
    if (typeof window.odCollabPollCases === 'function') window.odCollabPollCases();
    const team = window.odCollabTeam();
    return { managed: typeof window.odCollabTeamManagedByAuth === 'function' && window.odCollabTeamManagedByAuth(), carlaId: added && added.memberId, ids: team.map((m) => m.id), roles: team.map((m) => m.role), count: team.length };
  });
  await loginPage.evaluate(() => window.odCollabOpen());
  await loginPage.waitForTimeout(260);
  await loginPage.locator('[data-collab-tab="team"]').click();
  await loginPage.waitForTimeout(220);
  const collabSource = await loginPage.evaluate(() => ({
    localRowHidden: (() => { const e = document.getElementById('od-collab-add-row-local'); return !!e && (e.hidden || getComputedStyle(e).display === 'none'); })(),
    authRowVisible: (() => { const e = document.getElementById('od-collab-auth-manage'); return !!e && !e.hidden && e.offsetParent !== null; })(),
    hint: (document.getElementById('od-collab-team-hint') || {}).textContent || ''
  }));
  const carlaRoleSel = loginPage.locator('.od-collab-member[data-member-id="' + collabLink.carlaId + '"] select');
  await carlaRoleSel.selectOption('editor');
  await loginPage.waitForTimeout(620);
  const collabRoleAfter = await loginPage.evaluate((memberId) => ({
    authRole: (window.odTeamAuthState().accounts.find((a) => a.username === 'carla') || {}).role || '',
    collabRole: (window.odCollabTeam().find((m) => m.id === memberId) || {}).role || ''
  }), collabLink.carlaId);
  await loginPage.locator('.od-collab-member[data-member-id="' + collabLink.carlaId + '"] [data-member-delete]').click();
  await loginPage.waitForTimeout(620);
  const collabRemoved = await loginPage.evaluate(() => ({
    accounts: window.odTeamAuthState().accounts.map((a) => a.username),
    collab: window.odCollabTeam().map((m) => m.id),
    managed: window.odCollabTeamManagedByAuth()
  }));
  await loginPage.evaluate(() => window.odCollabClose());
  await loginPage.waitForTimeout(150);
  check(collabLink.managed && collabLink.count === 2 && collabLink.roles.indexOf('viewer') >= 0 && collabSource.localRowHidden && collabSource.authRowVisible && /Team Access/i.test(collabSource.hint) && collabRoleAfter.authRole === 'editor' && collabRoleAfter.collabRole === 'editor' && collabRemoved.accounts.indexOf('carla') < 0 && collabRemoved.collab.length === 1 && collabRemoved.managed, 'Teams module uses Team Access accounts as the single source and role/remove changes update the secure team');
  check(loginErrors.length === 0, 'No uncaught login page errors (' + loginErrors.slice(0, 2).join(' | ') + ')');
  await loginContext.close();

  /* Preload Try demo opens the workspace with the demo case loaded */
  const demoContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC' });
  const demoPage = await demoContext.newPage();
  const demoErrors = [];
  demoPage.on('pageerror', (e) => demoErrors.push(e.message));
  await demoPage.goto('file://' + NODES);
  await demoPage.waitForTimeout(2400);
  await demoPage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await demoPage.waitForTimeout(200);
  const demoLaunchButton = await demoPage.evaluate(() => {
    const b = document.querySelector('[data-preload-demo]');
    return { exists: !!b, visible: !!(b && b.offsetParent !== null), label: b ? b.textContent.trim() : '' };
  });
  await demoPage.locator('[data-preload-demo]').click();
  await demoPage.waitForTimeout(420);
  const demoPicker = await demoPage.evaluate(() => ({
    open: !!document.getElementById('nx-demo-picker-overlay'),
    scenarios: document.querySelectorAll('[data-demo-scenario]').length,
    names: Array.from(document.querySelectorAll('.nx-demo-scenario strong')).map((x) => x.textContent),
    reset: !!document.querySelector('[data-demo-reset]')
  }));
  await demoPage.locator('[data-demo-scenario="phantom"]').click();
  await demoPage.waitForTimeout(2400);
  const demoLaunch = await demoPage.evaluate(() => ({
    preloadHidden: !!document.getElementById('nx-preload') && document.getElementById('nx-preload').hidden,
    pickerClosed: !document.getElementById('nx-demo-picker-overlay'),
    select: document.getElementById('nx-case-select') ? document.getElementById('nx-case-select').value : '',
    options: document.getElementById('nx-case-select') ? Array.from(document.getElementById('nx-case-select').options).map((o) => o.textContent) : [],
    quick: (document.querySelector('.nx-node-case-quick-name') || {}).textContent || '',
    demo: (JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).some((c) => c.id === 'case_demo_phantom'),
    nodes: document.querySelectorAll('.nx-node').length,
    transform: !!document.querySelector('.nx-node[data-tab="transform-tab"]'),
    connections: document.querySelectorAll('.nx-connection').length,
    tourOpen: !!(document.querySelector('#nx-tour') && !document.querySelector('#nx-tour').hidden),
    tourTitle: (document.querySelector('#nx-tour-title') || {}).textContent || '',
    dashHidden: !!(document.querySelector('#nx-case-dash') || {}).hidden,
    dashPressed: (document.querySelector('#nx-case-dash-btn') || {}).getAttribute ? document.querySelector('#nx-case-dash-btn').getAttribute('aria-pressed') : ''
  }));
  await demoPage.locator('#nx-case-dash-btn').click();
  await demoPage.waitForTimeout(180);
  const demoDashOpen = await demoPage.evaluate(() => ({
    hidden: !!(document.querySelector('#nx-case-dash') || {}).hidden,
    pressed: (document.querySelector('#nx-case-dash-btn') || {}).getAttribute ? document.querySelector('#nx-case-dash-btn').getAttribute('aria-pressed') : '',
    text: (document.querySelector('#nx-case-dash') || {}).innerText || ''
  }));
  check(demoLaunchButton.exists && demoLaunchButton.visible && /Try demo/i.test(demoLaunchButton.label) && demoPicker.open && demoPicker.scenarios === 4 && demoPicker.names.includes('Northwind Maritime') && demoPicker.names.includes('Phantom Logistics') && demoPicker.names.includes('Harbour Watch') && demoPicker.names.includes('Mekong Route') && demoPicker.reset && demoLaunch.preloadHidden && demoLaunch.pickerClosed && demoLaunch.select === 'case_demo_phantom' && demoLaunch.demo && demoLaunch.options.some((o) => /Phantom Logistics/.test(o)) && demoLaunch.quick === 'Demo case · Phantom Logistics' && demoLaunch.nodes === 3 && demoLaunch.transform && demoLaunch.connections === 2 && demoLaunch.tourOpen && demoLaunch.tourTitle === 'Demo case loaded' && demoLaunch.dashHidden && demoLaunch.dashPressed === 'false' && !demoDashOpen.hidden && demoDashOpen.pressed === 'true' && /Phantom Logistics/.test(demoDashOpen.text) && demoErrors.length === 0, 'Try demo opens a four-scenario picker and loads a fictional demo case, three-node workflow, tour and opt-in dashboard');

  /* Reset demo data and create a case from a template from the quick picker */
  await demoPage.locator('[data-tour-close]').click();
  await demoPage.waitForTimeout(150);
  await demoPage.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
  await demoPage.keyboard.press('Control+k');
  await demoPage.waitForTimeout(120);
  await demoPage.locator('.nx-cmd-input').fill('Choose guided demo scenario');
  await demoPage.locator('.nx-cmd-input').press('Enter');
  await demoPage.waitForTimeout(220);
  const demoPickerReopen = await demoPage.locator('[data-demo-reset]').count();
  await demoPage.locator('[data-demo-reset]').click();
  await demoPage.waitForTimeout(650);
  const demoReset = await demoPage.evaluate(() => ({
    demoCases: (JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).filter((c) => /^case_demo_/.test(c.id)).length,
    nodes: document.querySelectorAll('.nx-node').length,
    pickerClosed: !document.getElementById('nx-demo-picker-overlay')
  }));
  await demoPage.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
  await demoPage.keyboard.press('Control+Shift+O');
  await demoPage.waitForTimeout(200);
  await demoPage.locator('[data-case-picker-action="template"]').click();
  await demoPage.waitForTimeout(200);
  const templatePicker = await demoPage.evaluate(() => ({ open: !!document.getElementById('nx-case-template-overlay'), count: document.querySelectorAll('[data-case-template]').length, names: Array.from(document.querySelectorAll('.nx-case-template-card strong')).map((x) => x.textContent) }));
  await demoPage.locator('[data-case-template="phishing"]').click();
  await demoPage.waitForTimeout(600);
  const templateCase = await demoPage.evaluate(() => {
    const doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
    const cases = doc.cases || [];
    const c = cases.find((x) => x.title === 'Phishing / domain review') || cases[0] || {};
    return { total: cases.length, title: c.title, tags: c.tags || [], notes: (c.notes || []).map((n) => n.text).join(' '), active: localStorage.getItem('od-case-active'), closed: !document.getElementById('nx-case-template-overlay') };
  });
  check(demoPickerReopen === 1 && demoReset.demoCases === 0 && demoReset.nodes === 2 && demoReset.pickerClosed && templatePicker.open && templatePicker.count === 5 && templatePicker.names.includes('Phishing / domain review') && templateCase.total === 1 && templateCase.title === 'Phishing / domain review' && templateCase.tags.includes('phishing') && /Suspected domain/i.test(templateCase.notes) && templateCase.active && templateCase.closed, 'Demo data resets cleanly and New case from template creates structured cases from the quick picker');
  await demoContext.close();

  /* Preloader Original/Nodes switch shares active case, findings and evidence both ways */
  const bridgeContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC' });
  const bridgePage = await bridgeContext.newPage();
  const bridgeErrors = [];
  bridgePage.on('pageerror', (e) => bridgeErrors.push(e.message));
  await bridgePage.goto('file://' + NODES);
  await bridgePage.waitForTimeout(2400);
  await bridgePage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await bridgePage.waitForTimeout(250);
  const bridgeCases = await bridgePage.evaluate(() => {
    const now = new Date().toISOString();
    const mk = (id, title, finding) => ({
      id, title, status: 'open', priority: 'high', summary: 'Shared case created in Hugin Nodes', owner: 'Analyst', folder: 'Bridge', tags: ['bridge', 'shared'],
      createdAt: now, updatedAt: now,
      notes: [{ id: 'n_' + id, text: 'Shared note for ' + title, createdAt: now, addedAt: now }],
      links: [], tasks: [], comments: [], custody: [{ id: 'c_' + id, action: 'case.create', at: now }], snapshots: [],
      findings: [{
        id: 'f_' + id, title: finding, value: finding.toLowerCase().replace(/\s+/g, '-') + '.example', description: 'Created in Hugin Nodes pipeline', source: 'Hugin Nodes · bridge test',
        type: 'domain', confidence: 'high', status: 'verified', tags: ['nodes', 'bridge'], createdAt: now, addedAt: now,
        evidence: [{ id: 'ev_' + id, kind: 'text', title: 'Node evidence', value: 'raw evidence ' + finding, sha256: 'a'.repeat(64), size: 21, capturedAt: now }]
      }]
    });
    localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: [mk('case_bridge', 'Nodes Pipeline Case', 'Node Pipeline Finding'), mk('case_bridge2', 'Original Handoff Case', 'Classic Finding')], updatedAt: now }));
    localStorage.setItem('od-case-active', 'case_bridge');
    localStorage.setItem('hugin_invest_link_v1', JSON.stringify({ caseId: 'case_bridge' }));
    return { stored: Object.keys(localStorage) };
  });
  await bridgePage.locator('[data-preload-edition="original"]').click();
  await bridgePage.waitForTimeout(200);
  const bridgeOriginalPreset = await bridgePage.evaluate(() => ({
    stored: localStorage.getItem('hugin_workspace_mode_v1'),
    checked: Array.from(document.querySelectorAll('[data-preload-edition]')).map((b) => b.getAttribute('data-preload-edition') + ':' + b.getAttribute('aria-checked')),
    demoDisabled: document.querySelector('[data-preload-demo]').disabled
  }));
  await Promise.all([bridgePage.waitForNavigation({ waitUntil: 'load' }), bridgePage.locator('[data-preload-load]').click()]);
  await bridgePage.waitForTimeout(1300);
  await bridgePage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await bridgePage.waitForTimeout(300);
  const bridgeInClassic = await bridgePage.evaluate(() => {
    const c = typeof window.huginCaseActive === 'function' ? window.huginCaseActive() : null;
    const h = JSON.parse(localStorage.getItem('hugin_mode_handoff_v1') || 'null');
    return {
      file: location.pathname.split('/').pop(),
      mode: window.odWorkspaceMode && window.odWorkspaceMode.current(),
      switchBtn: !!document.getElementById('od-mode-switch-btn'),
      activeId: typeof window.huginCaseActiveId === 'function' ? window.huginCaseActiveId() : '',
      caseTitle: c ? c.title : '',
      finding: c && c.findings && c.findings[0] ? c.findings[0].title : '',
      evidence: c && c.findings && c.findings[0] && c.findings[0].evidence && c.findings[0].evidence[0] ? c.findings[0].evidence[0].sha256 : '',
      handoff: h && h.from === 'nodes' && h.to === 'original' && h.caseId === 'case_bridge'
    };
  });
  await bridgePage.evaluate(() => { if (typeof window.huginCaseSetActive === 'function') window.huginCaseSetActive('case_bridge2'); });
  await bridgePage.waitForTimeout(200);
  await Promise.all([bridgePage.waitForNavigation({ waitUntil: 'load' }), bridgePage.locator('#od-mode-switch-btn').click()]);
  await bridgePage.waitForTimeout(2400);
  await bridgePage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await bridgePage.waitForTimeout(300);
  const bridgeBackPreset = await bridgePage.evaluate(() => {
    const h = JSON.parse(localStorage.getItem('hugin_mode_handoff_v1') || 'null');
    return {
      file: location.pathname.split('/').pop(),
      stored: localStorage.getItem('hugin_workspace_mode_v1'),
      edition: Array.from(document.querySelectorAll('[data-preload-edition]')).map((b) => b.getAttribute('data-preload-edition') + ':' + b.getAttribute('aria-checked')),
      handoff: h && h.from === 'original' && h.to === 'nodes' && h.caseId === 'case_bridge2'
    };
  });
  await bridgePage.locator('[data-preload-load]').click();
  await bridgePage.waitForTimeout(750);
  const bridgeInNodes = await bridgePage.evaluate(() => {
    const doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
    const c = (doc.cases || []).find((x) => x.id === 'case_bridge2') || {};
    const desks = JSON.parse(localStorage.getItem('hugin_nodes_desktops_v1') || '{}').desktops || [];
    return {
      select: document.getElementById('nx-case-select').value,
      quick: (document.querySelector('.nx-node-case-quick-name') || {}).textContent || '',
      factsVisible: !document.querySelector('.nx-facts-card').hidden,
      deskCase: desks[0] ? desks[0].caseId : '',
      classicFinding: (c.findings && c.findings[0] ? c.findings[0].title : ''),
      openOriginalFn: typeof window.huginNodesOpenOriginal === 'function'
    };
  });
  check(bridgeOriginalPreset.stored === 'original' && bridgeOriginalPreset.checked.includes('original:true') && bridgeOriginalPreset.checked.includes('nodes:false') && bridgeOriginalPreset.demoDisabled && bridgeInClassic.file === 'Hugin.html' && bridgeInClassic.mode === 'original' && bridgeInClassic.switchBtn && bridgeInClassic.activeId === 'case_bridge' && bridgeInClassic.caseTitle === 'Nodes Pipeline Case' && bridgeInClassic.finding === 'Node Pipeline Finding' && bridgeInClassic.evidence === 'a'.repeat(64) && bridgeInClassic.handoff && bridgeBackPreset.file === 'Hugin_Nodes.html' && bridgeBackPreset.stored === 'nodes' && bridgeBackPreset.edition.includes('nodes:true') && bridgeBackPreset.handoff && bridgeInNodes.select === 'case_bridge2' && /Original Handoff Case/.test(bridgeInNodes.quick) && bridgeInNodes.factsVisible && bridgeInNodes.deskCase === 'case_bridge2' && bridgeInNodes.classicFinding === 'Classic Finding' && bridgeInNodes.openOriginalFn && bridgeErrors.length === 0, 'Preloader switches between Original and Nodes while sharing active case, findings, evidence and desktop binding across the whole pipeline');
  await bridgeContext.close();

  /* Send to Nodes from an Original tool output lands in the matching module node with input and result */
  const sendContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC' });
  const sendPage = await sendContext.newPage();
  const sendErrors = [];
  sendPage.on('pageerror', (e) => sendErrors.push(e.message));
  await sendPage.goto('file://' + CLASSIC);
  await sendPage.waitForTimeout(2600);
  await sendPage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
    const now = new Date().toISOString();
    localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: [{ id: 'case_send_nodes', title: 'Original to Nodes Case', status: 'open', priority: 'normal', createdAt: now, updatedAt: now, findings: [], notes: [], links: [], custody: [], snapshots: [], tasks: [], comments: [] }], updatedAt: now }));
    localStorage.setItem('od-case-active', 'case_send_nodes');
    localStorage.setItem('hugin_invest_link_v1', JSON.stringify({ caseId: 'case_send_nodes' }));
  });
  await sendPage.waitForTimeout(300);
  await sendPage.waitForSelector('#od-send-to-nodes', { timeout: 10000 }).catch(() => {});
  const classicSendUi = await sendPage.evaluate(() => {
    const b = document.getElementById('od-send-to-nodes');
    const r = b ? b.getBoundingClientRect() : null;
    return { exists: !!b, visible: !!(r && r.width > 0 && r.height > 0), label: b ? b.textContent.trim() : '', tip: b ? (b.getAttribute('title') || b.getAttribute('data-tip') || '') : '' };
  });
  await sendPage.evaluate(() => {
    const li = document.querySelector('.main-tabs li[onclick*="bc-net-tab"]');
    if (typeof window.odSwitchTab === 'function') window.odSwitchTab('bc-net-tab', li);
    const inp = document.getElementById('od-rdap-input');
    if (inp) { inp.value = 'example.com'; inp.dispatchEvent(new Event('input', { bubbles: true })); }
    const out = document.getElementById('od-rdap-out');
    if (out) out.textContent = 'Domain: example.com\nA 93.184.216.34\nRegistrar: Example Registrar';
  });
  await sendPage.waitForFunction(() => {
    const out = document.getElementById('od-rdap-out');
    const row = out ? out.previousElementSibling : null;
    const btn = row ? row.querySelector('.od-case-nodes-btn') : null;
    return !!(btn && (btn.getAttribute('title') || btn.getAttribute('data-tip')));
  }, { timeout: 6000 }).catch(() => {});
  const sendBtnInfo = await sendPage.evaluate(() => {
    const out = document.getElementById('od-rdap-out');
    const row = out ? out.previousElementSibling : null;
    const btn = row ? row.querySelector('.od-case-nodes-btn') : null;
    return { exists: !!btn, label: btn ? btn.textContent.trim() : '', tip: btn ? (btn.getAttribute('title') || btn.getAttribute('data-tip') || '') : '' };
  });
  if (sendBtnInfo.exists) {
    await Promise.all([
      sendPage.waitForNavigation({ waitUntil: 'load' }),
      sendPage.evaluate(() => {
        const out = document.getElementById('od-rdap-out');
        const row = out ? out.previousElementSibling : null;
        const btn = row ? row.querySelector('.od-case-nodes-btn') : null;
        if (btn) btn.click();
      })
    ]);
  }
  await sendPage.waitForTimeout(1200);
  await sendPage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await sendPage.waitForFunction(() => {
    const node = document.querySelector('.nx-node[data-tab="bc-net-tab"]');
    return !!(node && !document.body.classList.contains('nx-inspector-collapsed'));
  }, { timeout: 10000 }).catch(() => {});
  await sendPage.waitForFunction(() => {
    try {
      const d = JSON.parse(localStorage.getItem('hugin_nodes_desktops_v1') || '{}');
      const ds = d.desktops || [];
      const g = ds[0] && (ds[0].graph || ds[0].graphSnapshot) ? ds[0].graph : null;
      const n = (g && g.nodes || []).find((x) => x.tab === 'bc-net-tab');
      return !!(n && n.data && /Sent from Original Hugin/.test(n.data.note || ''));
    } catch (e) { return false; }
  }, { timeout: 6000 }).catch(() => {});
  const sendResult = await sendPage.evaluate(() => {
    const preload = document.getElementById('nx-preload');
    const node = document.querySelector('.nx-node[data-tab="bc-net-tab"]');
    const inp = node ? node.querySelector('.nx-node-input') : null;
    const out = node ? node.querySelector('.nx-node-output-preview') : null;
    const host = document.getElementById('nx-module-host');
    return {
      file: location.pathname.split('/').pop(),
      query: location.search,
      preloadHidden: !preload || preload.hidden,
      nodeFound: !!node,
      input: inp ? inp.value : '',
      output: out ? out.textContent : '',
      selected: !!(node && node.classList.contains('selected')),
      inspectorExpanded: !document.body.classList.contains('nx-inspector-collapsed'),
      inspectorTitle: (document.getElementById('nx-inspector-title') || {}).textContent || '',
      toolMounted: !!(host && host.querySelector('#od-rdap-card')),
      inboxEmpty: JSON.parse(localStorage.getItem('hugin_nodes_inbox_v1') || '[]').length === 0,
      caseActive: localStorage.getItem('od-case-active'),
      note: (() => { try { const d = JSON.parse(localStorage.getItem('hugin_nodes_desktops_v1') || '{}'); const ds = d.desktops || []; const g = ds[0] && (ds[0].graph || ds[0].graphSnapshot) ? ds[0].graph : null; const nodes = g && g.nodes ? g.nodes : []; const n = nodes.find((x) => x.tab === 'bc-net-tab'); return n && n.data ? n.data.note : ''; } catch (e) { return ''; } })()
    };
  });
  const sendUiOk = classicSendUi.exists && classicSendUi.visible && /Send to Nodes/i.test(classicSendUi.label) && /matching Hugin Nodes module/i.test(classicSendUi.tip) && sendBtnInfo.exists && /Send to Nodes/i.test(sendBtnInfo.label) && /matching Hugin Nodes module/i.test(sendBtnInfo.tip);
  const sendLoadedOk = sendResult.file === 'Hugin_Nodes.html' && /handoff=1/.test(sendResult.query) && sendResult.preloadHidden && sendResult.nodeFound && sendResult.input === 'example.com' && /93\.184\.216\.34/.test(sendResult.output) && sendResult.selected && sendResult.inspectorExpanded && /RDAP|WHOIS/i.test(sendResult.inspectorTitle) && sendResult.toolMounted && sendResult.inboxEmpty && sendResult.caseActive === 'case_send_nodes' && /Sent from Original Hugin/.test(sendResult.note) && sendErrors.length === 0;
  check(sendUiOk, 'Original exposes Send to Nodes in the top bar and on tool outputs');
  check(sendLoadedOk, 'Original Send to Nodes routes tool output to the matching module and exact tool card in Nodes with input, result and active case');
  if (!sendUiOk || !sendLoadedOk) console.error('SEND DEBUG ' + JSON.stringify({ classicSendUi, sendBtnInfo, sendResult, sendErrors }));
  await sendContext.close();

  /* Team module scopes team cases and conversations inside the active team */
  const teamContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC' });
  const teamPage = await teamContext.newPage();
  const teamErrors = [];
  teamPage.on('pageerror', (e) => teamErrors.push(e.message));
  await teamPage.goto('file://' + NODES);
  await teamPage.waitForTimeout(2400);
  await teamPage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
    const now = new Date().toISOString();
    localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: [{
      id: 'case_personal_team', title: 'Personal Case Should Stay Local', status: 'open', priority: 'normal', summary: 'Personal case', owner: 'Local', folder: '', tags: ['personal'], createdAt: now, updatedAt: now,
      findings: [], notes: [], links: [], custody: [], snapshots: [], tasks: [],
      comments: [{ id: 'pc1', at: now, authorName: 'Local', text: 'Personal secret comment', targetType: 'case', targetId: '', targetTitle: 'Personal Case Should Stay Local' }]
    }], updatedAt: now }));
    localStorage.setItem('od-case-active', 'case_personal_team');
    localStorage.setItem('hugin_invest_link_v1', JSON.stringify({ caseId: 'case_personal_team' }));
    localStorage.setItem('hugin_team_room_v1', JSON.stringify({ version: 1, teams: { team_other: [{ id: 'other_msg', at: now, teamId: 'team_other', authorName: 'Other', text: 'Other team secret', kind: 'team' }] } }));
  });
  await teamPage.waitForTimeout(250);
  await teamPage.locator('[data-preload-load]').click();
  await teamPage.waitForTimeout(500);
  await teamPage.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
  await teamPage.keyboard.press('Control+k');
  await teamPage.waitForTimeout(160);
  await teamPage.locator('.nx-cmd-input').fill('Add Team');
  await teamPage.waitForTimeout(120);
  await teamPage.locator('.nx-cmd-input').press('Enter');
  await teamPage.waitForTimeout(450);
  const teamOpened = await teamPage.evaluate(() => ({
    node: !!document.querySelector('.nx-node[data-tab="team-tab"]'),
    panel: !!document.querySelector('.nx-team-panel'),
    title: (document.getElementById('nx-inspector-title') || {}).textContent || '',
    tabs: Array.from(document.querySelectorAll('.nx-team-tab')).map((b) => b.getAttribute('data-team-tab')),
    localCaseVisible: /Personal Case Should Stay Local/.test((document.querySelector('.nx-team-panel') || {}).innerText || '')
  }));
  await teamPage.locator('#nx-team-new-case-' + await teamPage.locator('.nx-node.selected').first().getAttribute('data-node-id')).fill('Team Alpha Case');
  await teamPage.locator('[id^="nx-team-new-case-btn-"]').click();
  await teamPage.waitForTimeout(300);
  const teamCreated = await teamPage.evaluate(() => {
    const doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
    const list = doc.cases || [];
    const tc = list.find((c) => c.title === 'Team Alpha Case') || {};
    const panelText = (document.querySelector('.nx-team-panel') || {}).innerText || '';
    return { total: list.length, teamId: tc.teamId, teamName: tc.teamName, teamScope: tc.teamScope, active: localStorage.getItem('od-case-active'), teamCaseId: tc.id, panelHasTeamCase: /Team Alpha Case/.test(panelText), panelHasPersonal: /Personal Case Should Stay Local/.test(panelText) };
  });
  await teamPage.locator('[data-team-tab="chat"]').click();
  await teamPage.waitForTimeout(180);
  await teamPage.locator('[id^="nx-team-chat-input-"]').fill('Team-only conversation message');
  await teamPage.locator('[id^="nx-team-chat-send-"]').click();
  await teamPage.waitForTimeout(300);
  const teamChat = await teamPage.evaluate(() => {
    const rooms = JSON.parse(localStorage.getItem('hugin_team_room_v1') || '{}').teams || {};
    const localMsgs = rooms.collab_local || [];
    const panelText = (document.querySelector('.nx-team-panel') || {}).innerText || '';
    return { messages: localMsgs.length, msgText: localMsgs[0] ? localMsgs[0].text : '', teamId: localMsgs[0] ? localMsgs[0].teamId : '', panelHasMsg: /Team-only conversation message/.test(panelText), panelHasOther: /Other team secret/.test(panelText), panelHasPersonalComment: /Personal secret comment/.test(panelText) };
  });
  await teamPage.locator('[data-team-tab="members"]').click();
  await teamPage.waitForTimeout(160);
  const teamMembers = await teamPage.evaluate(() => ({
    members: document.querySelectorAll('.nx-team-member').length,
    text: (document.querySelector('.nx-team-members') || {}).innerText || '',
    authBtn: !!document.querySelector('[data-team-open-auth]')
  }));
  check(teamOpened.node && teamOpened.panel && teamOpened.title === 'Team' && teamOpened.tabs.includes('cases') && teamOpened.tabs.includes('chat') && teamOpened.tabs.includes('members') && !teamOpened.localCaseVisible && teamCreated.total === 2 && teamCreated.teamId === 'collab_local' && teamCreated.teamName === 'Local team workspace' && teamCreated.teamScope === 'team' && teamCreated.active === teamCreated.teamCaseId && teamCreated.panelHasTeamCase && !teamCreated.panelHasPersonal && teamChat.messages === 1 && teamChat.msgText === 'Team-only conversation message' && teamChat.teamId === 'collab_local' && teamChat.panelHasMsg && !teamChat.panelHasOther && !teamChat.panelHasPersonalComment && teamMembers.members >= 1 && /Local owner/i.test(teamMembers.text) && teamMembers.authBtn && teamErrors.length === 0, 'Team module creates and lists only team-scoped cases and keeps team chat separate from personal cases and other teams');
  await teamContext.close();

  /* Case 0912 Mekong Route demo: complete narco case content and live auto-generated nodes */
  const liveContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC' });
  const livePage = await liveContext.newPage();
  const liveErrors = [];
  livePage.on('pageerror', (e) => liveErrors.push(e.message));
  await livePage.goto('file://' + NODES);
  await livePage.waitForTimeout(2400);
  await livePage.evaluate(() => { const b = document.getElementById('od-bootscreen'); if (b) b.remove(); const e = document.getElementById('od-eula-overlay'); if (e) e.remove(); });
  await livePage.waitForTimeout(250);
  await livePage.locator('[data-preload-demo]').click();
  await livePage.waitForTimeout(350);
  await livePage.locator('[data-demo-scenario="mekong"]').click();
  await livePage.waitForTimeout(2200);
  await livePage.evaluate(() => { const t = document.querySelector('[data-tour-close]'); if (t) t.click(); });
  await livePage.waitForTimeout(450);
  const liveStarted = await livePage.evaluate(() => {
    const doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
    const c = (doc.cases || []).find((x) => x.id === 'case_demo_mekong') || {};
    const map = JSON.parse(localStorage.getItem('hugin_nodes_case_auto_map_v1') || '{}');
    const deskEntries = Object.values(map);
    const state = deskEntries[0] || {};
    const autoNodeIds = Object.values(state.nodes || {});
    const anchor = document.querySelector('.nx-node[data-tab="case-tab"]');
    return {
      title: c.title || '', findings: (c.findings || []).length, notes: (c.notes || []).length, tasks: (c.tasks || []).length, comments: (c.comments || []).length,
      wallet: (c.findings || []).some((f) => f.title === 'Payment wallet' && /0x7b2e9c41d8f3a6e0c5b1d9f4a7e2c8b6d3f0a1c9/.test(f.value || '')),
      ledger: (c.findings || []).some((f) => f.title === 'Ledger SHA-256' && /9a4d2f7c1e8b5a3d/.test(f.value || '')),
      sanctioned: (c.findings || []).some((f) => f.title === 'Sanctions match' && /Mekong Placement Ltd/.test(f.value || '')),
      autoEnabled: localStorage.getItem('hugin_nodes_case_auto_nodes_v1') === '1',
      autoCount: autoNodeIds.length,
      autoNodesExist: autoNodeIds.every((id) => !!document.querySelector('.nx-node[data-node-id="' + id + '"]')),
      walletNode: Array.from(document.querySelectorAll('.nx-node-title')).some((el) => /Payment wallet/i.test(el.textContent || '')),
      ledgerNode: Array.from(document.querySelectorAll('.nx-node-title')).some((el) => /Ledger SHA-256/i.test(el.textContent || '')),
      connections: document.querySelectorAll('.nx-connection.connected').length,
      anchorBound: !!anchor && (anchor.querySelector('.nx-node-bound-case') || {}).hidden === false,
      stickyNotes: document.querySelectorAll('.nx-sticky-note').length,
      autoBtn: !!document.querySelector('[data-case-quick-action="autograph"].active'),
      featureNodes: !!document.querySelector('.nx-node[data-tab="er-map-tab"]') && !!document.querySelector('.nx-node[data-tab="ai-tab"]') && !!document.querySelector('.nx-node[data-tab="table-tab"]') && !!document.querySelector('.nx-node[data-tab="chat-tab"]') && !!document.querySelector('.nx-node[data-tab="bc-img-tab"]'),
      caseFiles: document.querySelectorAll('.nx-node[data-tab="dashboard-tab"] .nx-node-title').length,
      caseFileLabel: (document.querySelector('.nx-node[data-tab="dashboard-tab"] .nx-node-title') || {}).textContent || '',
      puppyFarm: (c.findings || []).some((f) => f.title === 'Puppy farm broker portal' && /puppy-farm-broker/.test(f.value || '')),
      asiaRoute: (c.findings || []).some((f) => f.title === 'Human trafficking route · Asia' && /Mandalay/.test(f.value || '')),
      europeRoute: (c.findings || []).some((f) => f.title === 'Human trafficking route · Eastern Europe' && /Chișinău/.test(f.value || '')),
      traffickingAds: (c.findings || []).filter((f) => /Victim recruitment advert/.test(f.title || '')).length === 2,
      safehouses: (c.findings || []).filter((f) => /Safehouse/.test(f.title || '')).length === 2,
      forgedPermits: (c.findings || []).some((f) => f.title === 'Forged work permit supplier' && /eastern-star-staffing\.example/.test(f.value || '')),
      courierRoute: (c.findings || []).some((f) => f.title === 'Courier route · Bangkok to Europe' && /Bangkok/.test(f.value || '')),
      socialMedia: ['Facebook recruitment post', 'Instagram puppy farm advert', 'Telegram broker channel', 'TikTok courier video', 'WhatsApp transport group'].every((t) => (c.findings || []).some((f) => (f.title || '').indexOf(t) === 0)),
      groupFrames: document.querySelectorAll('.nx-group-frame').length,
      groupText: (document.querySelector('.nx-group-frame') || {}).textContent || '',
      watchMeta: (() => { try { return JSON.parse(localStorage.getItem('hugin_nodes_case_watch_v1') || '{}'); } catch (e) { return {}; } })()
    };
  });
  await livePage.evaluate(() => {
    const doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
    const c = (doc.cases || []).find((x) => x.id === 'case_demo_mekong');
    const now = new Date().toISOString();
    c.findings.push({ id: 'mekong_new_f', title: 'New courier bank account', value: 'AE990000111122223333444455', type: 'iban', description: 'Added later as the case grows.', source: 'Analyst update', confidence: 'medium', status: 'unverified', tags: ['iban', 'new'], evidence: [{ id: 'mekong_new_ev', kind: 'text', title: 'Capture', sha256: 'b'.repeat(64), size: 12, capturedAt: now, value: 'new evidence' }], createdAt: now, addedAt: now });
    c.updatedAt = now;
    localStorage.setItem('hugin_case_management_v1', JSON.stringify(doc));
    if (typeof window.huginCaseReload === 'function') window.huginCaseReload();
  });
  await livePage.waitForTimeout(900);
  const liveGrown = await livePage.evaluate(() => {
    const map = JSON.parse(localStorage.getItem('hugin_nodes_case_auto_map_v1') || '{}');
    const state = Object.values(map)[0] || {};
    const ids = Object.values(state.nodes || {});
    const titleEls = Array.from(document.querySelectorAll('.nx-node-title')).map((el) => el.textContent || '');
    const walletNodeId = (state.nodes || {})['f:case_demo_mekong:mekong_f_3'];
    const walletOut = (() => { try { return document.querySelector('.nx-node[data-node-id="' + walletNodeId + '"] .nx-node-output-preview').textContent || ''; } catch (e) { return ''; } })();
    const graph = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}');
    const walletNode = (graph.nodes || []).find((n) => n.id === walletNodeId) || {};
    const walletEvidence = String((walletNode.data || {}).output || '');
    return { autoCount: ids.length, grownNode: titleEls.some((x) => /New courier bank account/i.test(x)), walletOut, walletEvidence, connections: document.querySelectorAll('.nx-connection.connected').length };
  });
  await livePage.evaluate(() => {
    const doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
    const now = new Date().toISOString();
    doc.cases.push({
      id: 'case_demo_puppy', title: 'Case 0913 · Puppy Farm Route', status: 'open', priority: 'high',
      summary: 'Fictional puppy farm case added after launch.', owner: 'Demo analyst', folder: 'Trafficking', tags: ['demo', 'fictional', 'puppy-farm'],
      notes: [], links: [],
      findings: [{ id: 'puppy_f', title: 'Puppy farm broker portal', value: 'puppy-farm-broker.example', type: 'domain', description: 'Added to the second case instance.', source: 'Registry capture', confidence: 'high', status: 'verified', tags: ['puppy-farm'], evidence: [{ id: 'puppy_f_ev', kind: 'text', title: 'Capture', sha256: 'c'.repeat(64), size: 18, capturedAt: now, value: 'puppy farm broker' }], createdAt: now, addedAt: now }],
      custody: [{ id: 'puppy_cust', action: 'case.create', detail: 'Case 0913 · Puppy Farm Route', at: now }],
      snapshots: [], tasks: [], comments: [], createdAt: now, updatedAt: now
    });
    localStorage.setItem('hugin_case_management_v1', JSON.stringify(doc));
    if (typeof window.huginCaseReload === 'function') window.huginCaseReload();
  });
  await livePage.waitForTimeout(800);
  const liveCaseNodes = await livePage.evaluate(() => {
    const map = JSON.parse(localStorage.getItem('hugin_nodes_case_auto_map_v1') || '{}');
    const state = Object.values(map)[0] || {};
    return {
      autoCount: Object.keys(state.nodes || {}).length,
      labels: Array.from(document.querySelectorAll('.nx-node[data-tab="dashboard-tab"] .nx-node-title')).map((el) => el.textContent || ''),
      allTitles: Array.from(document.querySelectorAll('.nx-node-title')).map((el) => el.textContent || ''),
      connections: document.querySelectorAll('.nx-connection.connected').length,
      bound: Array.from(document.querySelectorAll('.nx-node[data-tab="dashboard-tab"] .nx-node-bound-label')).map((el) => el.textContent || ''),
      puppyFindingBound: Array.from(document.querySelectorAll('.nx-node-bound-label')).some((el) => /Puppy Farm Route/.test(el.textContent || '')),
      groupFrames: document.querySelectorAll('.nx-group-frame').length,
      groupTexts: Array.from(document.querySelectorAll('.nx-group-frame')).map((el) => el.textContent || '')
    };
  });
  check(liveStarted.title === 'Case 0912 · Mekong Route' && liveStarted.findings === 35 && liveStarted.notes === 3 && liveStarted.tasks === 9 && liveStarted.comments === 4 && liveStarted.wallet && liveStarted.ledger && liveStarted.sanctioned && liveStarted.puppyFarm && liveStarted.asiaRoute && liveStarted.europeRoute && liveStarted.traffickingAds && liveStarted.safehouses && liveStarted.forgedPermits && liveStarted.courierRoute && liveStarted.socialMedia && liveStarted.groupFrames >= 1 && /Case · Case 0912 · Mekong Route/.test(liveStarted.groupText) && liveStarted.watchMeta.watching === true && liveStarted.watchMeta.nodes === 40 && liveStarted.autoEnabled && liveStarted.autoCount === 40 && liveStarted.autoNodesExist && liveStarted.featureNodes && liveStarted.walletNode && liveStarted.ledgerNode && liveStarted.connections >= 40 && liveStarted.anchorBound && liveStarted.stickyNotes >= 1 && liveStarted.autoBtn && liveStarted.caseFiles === 1 && /Case file · Case 0912 · Mekong Route/.test(liveStarted.caseFileLabel) && liveGrown.autoCount === 41 && liveGrown.grownNode && liveGrown.connections >= 41 && /0x7b2e9c41d8f3a6e0c5b1d9f4a7e2c8b6d3f0a1c9/.test(liveGrown.walletOut) && /Evidence SHA-256/i.test(liveGrown.walletEvidence) && liveCaseNodes.autoCount === 44 && liveCaseNodes.labels.some((x) => /Case file · Case 0912 · Mekong Route/.test(x)) && liveCaseNodes.labels.some((x) => /Case file · Case 0913 · Puppy Farm Route/.test(x)) && liveCaseNodes.allTitles.some((x) => /Puppy farm broker portal/.test(x)) && liveCaseNodes.bound.some((x) => /Puppy Farm Route/.test(x)) && liveCaseNodes.puppyFindingBound && liveCaseNodes.connections >= 43 && liveCaseNodes.groupFrames >= 2 && liveCaseNodes.groupTexts.some((x) => /Case · Case 0913 · Puppy Farm Route/.test(x)) && liveErrors.length === 0, 'Mekong Route demo imports the full drug, human trafficking in Asia and Eastern Europe and puppy farm case with social media tracking, creates live finding nodes for every case instance, and continuously generates connected live nodes across app modules as the case grows');
  await livePage.evaluate(async () => {
    const btn = document.querySelector('.nx-add-btn');
    if (btn) btn.click();
    await new Promise((r) => setTimeout(r, 150));
    const pick = document.querySelector('.nx-context-menu-item[data-tab-id="social-tab"]');
    if (pick) pick.click();
    await new Promise((r) => setTimeout(r, 450));
  });
  const socialIds = await livePage.evaluate(() => ({
    target: (document.querySelector('[id^="nx-social-target-"]') || {}).id || '',
    platform: (document.querySelector('[id^="nx-social-platform-"]') || {}).id || '',
    keywords: (document.querySelector('[id^="nx-social-keywords-"]') || {}).id || '',
    add: (document.querySelector('[id^="nx-social-add-"]') || {}).id || '',
    title: (document.getElementById('nx-inspector-title') || {}).textContent || ''
  }));
  let socialResult = { ok: false };
  if (socialIds.target && socialIds.platform && socialIds.add) {
    await livePage.locator('#' + socialIds.target).fill('t.me/mekong-route-broker');
    await livePage.locator('#' + socialIds.platform).selectOption('telegram');
    if (socialIds.keywords) await livePage.locator('#' + socialIds.keywords).fill('trafficking, transport');
    await livePage.locator('#' + socialIds.add).click();
    await livePage.waitForTimeout(350);
    const added = await livePage.evaluate(() => {
      const doc = JSON.parse(localStorage.getItem('hugin_nodes_social_tracker_v1') || '{}');
      const t = (doc.targets || [])[0] || {};
      return { count: (doc.targets || []).length, query: window.huginNodesSocialQuery ? window.huginNodesSocialQuery(t) : '', rows: document.querySelectorAll('.nx-social-row').length, importBtn: !!document.querySelector('[data-social-import]') };
    });
    if (added.importBtn) {
      await livePage.locator('[data-social-import]').first().click();
      await livePage.waitForTimeout(1300);
    }
    const imported = await livePage.evaluate(() => {
      const doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
      const c = (doc.cases || []).find((x) => x.id === 'case_demo_mekong') || {};
      const st = JSON.parse(localStorage.getItem('hugin_nodes_social_tracker_v1') || '{}');
      return {
        status: ((st.targets || [])[0] || {}).status || '',
        finding: (c.findings || []).some((f) => /^Social tracking · Telegram/.test(f.title || '')),
        count: (c.findings || []).length,
        node: Array.from(document.querySelectorAll('.nx-node-title')).some((el) => /Social tracking · Telegram/.test(el.textContent || ''))
      };
    });
    socialResult = { ok: added.count === 1 && /site:t\.me/.test(added.query) && /"trafficking"/.test(added.query) && added.rows === 1 && imported.status === 'observed-imported' && imported.finding && imported.count === 37 && imported.node };
  }
  let socialExportResult = { ok: false };
  if (socialIds.target && socialResult.ok) {
    await livePage.locator('[id^="nx-social-platform-"]').selectOption('whatsapp');
    await livePage.locator('[id^="nx-social-export-text-"]').fill('New lead new-lead@example.org phone +40 555 019 999 wallet 0x1111222233334444555566667777888899990000 https://t.me/new-broker-channel coord 13.7500, 100.5100');
    await livePage.waitForTimeout(300);
    const detected = await livePage.evaluate(() => (document.querySelector('[id^="nx-social-export-count-"]') || {}).textContent || '');
    await livePage.locator('[id^="nx-social-export-import-"]').click();
    await livePage.waitForTimeout(1900);
    const exp = await livePage.evaluate(() => {
      const doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
      const c = (doc.cases || []).find((x) => x.id === 'case_demo_mekong') || {};
      const exports = (c.findings || []).filter((f) => /^Social export · WhatsApp/.test(f.title || ''));
      const titles = Array.from(document.querySelectorAll('.nx-node-title')).map((el) => el.textContent || '');
      return { findings: (c.findings || []).length, exports: exports.map((f) => ({ type: f.type, value: f.value })), node: titles.some((x) => /Social export · WhatsApp · email/.test(x)) };
    });
    const vals = exp.exports.map((x) => x.value);
    socialExportResult = { ok: /5 indicators detected/.test(detected) && exp.exports.length === 5 && vals.includes('new-lead@example.org') && vals.includes('+40 555 019 999') && vals.includes('0x1111222233334444555566667777888899990000') && vals.includes('https://t.me/new-broker-channel') && vals.includes('13.7500, 100.5100') && exp.exports.some((x) => x.type === 'email') && exp.exports.some((x) => x.type === 'phone') && exp.exports.some((x) => x.type === 'crypto') && exp.findings === 42 && exp.node };
  }
  check(socialIds.title === 'Social Tracker' && socialResult.ok && socialExportResult.ok, 'Social Tracker stores local platform targets, builds social queries, imports a verified observation and pasted export findings with evidence, and updates live case nodes without scraping');

  /* New Nodes case tools: cross-case entity resolution, dossier/STIX, timeline playback and API readiness */
  await livePage.evaluate(() => window.huginNodesOpenCrossCaseEntities());
  await livePage.waitForTimeout(220);
  const crossInfo = await livePage.evaluate(() => {
    const idx = window.huginNodesBuildCrossCaseEntityIndex();
    const overlay = document.getElementById('nx-cross-case-overlay');
    return { count: idx.length, puppy: idx.some((x) => x.value === 'puppy-farm-broker.example'), overlay: !!overlay, rows: overlay ? overlay.querySelectorAll('tbody tr').length : 0, text: overlay ? overlay.textContent : '' };
  });
  await livePage.locator('#nx-cross-case-overlay .nx-template-close').click();
  await livePage.waitForTimeout(160);
  const dossierInfo = await livePage.evaluate(() => {
    const html = window.huginNodesBuildCaseDossier();
    window.huginNodesOpenCaseDossierPreview();
    const overlay = document.getElementById('nx-dossier-overlay');
    return { htmlLen: html.length, title: html.includes('Case 0912 · Mekong Route'), findings: /Findings \(\d+\)/.test(html), sha: html.includes('Evidence SHA-256'), overlay: !!overlay, frame: !!(overlay && overlay.querySelector('#nx-dossier-frame')) };
  });
  const dossierPreview = await livePage.evaluate(() => { const f = document.getElementById('nx-dossier-frame'); return f ? String(f.getAttribute('srcdoc') || '').slice(0, 120) : ''; });
  await livePage.locator('#nx-dossier-overlay .nx-template-close').click();
  await livePage.waitForTimeout(160);
  const playbackInfo = await livePage.evaluate(() => {
    window.huginNodesOpenCaseTimelinePlayback();
    const overlay = document.getElementById('nx-playback-overlay');
    return { overlay: !!overlay, steps: overlay ? overlay.querySelectorAll('.nx-playback-step').length : 0, points: overlay ? overlay.querySelectorAll('[data-playback-point]').length : 0 };
  });
  await livePage.locator('#nx-playback-step').click();
  await livePage.waitForTimeout(150);
  const playbackStepped = await livePage.evaluate(() => ({ active: document.querySelectorAll('.nx-playback-step.active').length, now: (document.getElementById('nx-playback-now') || {}).textContent || '' }));
  await livePage.locator('#nx-playback-overlay .nx-template-close').click();
  await livePage.waitForTimeout(160);
  const apiInfo = await livePage.evaluate(() => {
    const st = window.huginNodesApiReadiness();
    window.huginNodesOpenApiReadiness();
    const overlay = document.getElementById('nx-api-readiness-overlay');
    return { total: st.total, overlay: !!overlay, rows: overlay ? overlay.querySelectorAll('tbody tr').length : 0 };
  });
  await livePage.locator('#nx-api-readiness-overlay .nx-template-close').click();
  await livePage.waitForTimeout(160);
  const stixInfo = await livePage.evaluate(() => {
    const originalClick = HTMLAnchorElement.prototype.click;
    let captured = null;
    HTMLAnchorElement.prototype.click = function () { captured = { href: this.href, download: this.download }; };
    const bundle = window.huginNodesExportCaseStix();
    HTMLAnchorElement.prototype.click = originalClick;
    return { ok: !!(bundle && bundle.type === 'bundle' && bundle.spec_version === '2.1' && Array.isArray(bundle.objects) && bundle.objects.length > 5), download: captured ? captured.download : '' };
  });
  check(crossInfo.count >= 1 && crossInfo.puppy && crossInfo.overlay && crossInfo.rows >= 1 && /puppy-farm-broker\.example/.test(crossInfo.text), 'Cross-case entity resolution finds shared indicators and opens the cross-case entity report');
  check(dossierInfo.htmlLen > 5000 && dossierInfo.title && dossierInfo.findings && dossierInfo.sha && dossierInfo.overlay && dossierInfo.frame && /China|Mekong|DOCTYPE/i.test(dossierPreview), 'Case dossier builds and previews a printable local report with findings, evidence hashes and custody');
  check(playbackInfo.overlay && playbackInfo.steps >= 30 && playbackInfo.points >= 2 && playbackStepped.active === 1 && /Event \d+ \/ \d+/.test(playbackStepped.now), 'Case timeline and route playback steps through local findings, notes and custody with a local coordinate preview');
  check(apiInfo.total >= 28 && apiInfo.overlay && apiInfo.rows >= 28 && stixInfo.ok && /\.json$/.test(stixInfo.download), 'API key readiness overview lists key slots and the active case exports a STIX 2.1 bundle');

  /* API lookup, filters/focus/performance, evidence IndexedDB, document import, rules, access, queue and reports */
  const apiLookupResult = await livePage.evaluate(async () => {
    const missing = await window.huginNodesRunApiLookup('brave', 'example.com');
    window.huginNodesOpenApiLookup();
    const overlay = !!document.getElementById('nx-api-lookup-overlay');
    const c = document.querySelector('#nx-api-lookup-overlay .nx-template-close');
    if (c) c.click();
    return { missing: missing && !missing.ok && /Missing API key/.test(missing.error || ''), overlay };
  });
  const filterPerfResult = await livePage.evaluate(() => {
    const before = document.querySelectorAll('.nx-node').length;
    window.huginNodesSetNodeFilter({ query: 'Payment wallet', caseId: 'case_demo_mekong' });
    const hidden = document.querySelectorAll('.nx-node.nx-filter-out').length;
    const visible = Array.from(document.querySelectorAll('.nx-node')).filter((el) => el.style.display !== 'none' && !el.classList.contains('nx-filter-out')).length;
    window.huginNodesClearNodeFilter();
    const after = document.querySelectorAll('.nx-node.nx-filter-out').length;
    const perfBefore = window.huginNodesTogglePerformanceMode();
    const perfClass = document.documentElement.classList.contains('nx-performance-mode');
    window.huginNodesTogglePerformanceMode();
    const rootId = (document.querySelector('.nx-node[data-tab="case-tab"]') || {}).getAttribute ? document.querySelector('.nx-node[data-tab="case-tab"]').getAttribute('data-node-id') : '';
    window.huginNodesSetFocusNeighborhood(rootId, 1);
    const dimmed = document.querySelectorAll('.nx-node.nx-focus-dim').length;
    window.huginNodesClearFocusNeighborhood();
    return { before, hidden, visible, after, perfBefore, perfClass, dimmed };
  });
  const evidenceResult = await livePage.evaluate(async () => {
    const file = new File(['local evidence payload'], 'evidence-test.txt', { type: 'text/plain' });
    const rec = await window.huginNodesEvidenceStore.storeFile(file, 'case_demo_mekong');
    const list = await window.huginNodesEvidenceStore.list();
    const attached = await window.huginNodesEvidenceStore.attach(rec);
    return { sha: rec.sha256 || '', listed: list.some((x) => x.id === rec.id), attached: !!(attached && attached.ok) };
  });
  await livePage.waitForTimeout(400);
  const docImportResult = await livePage.evaluate(async () => {
    const res = await window.huginNodesImportDocumentText('case_demo_mekong', 'test-export', 'Contact doc-lead@example.org phone +40 555 011 222 at 44.4268, 26.1025');
    return { ok: !!(res && res.ok), count: res ? res.count : 0 };
  });
  await livePage.waitForTimeout(500);
  const rulesResult = await livePage.evaluate(() => {
    const rule = window.huginNodesAddCaseRule({ name: 'Test email escalation', type: 'email', keyword: 'doc-lead', tag: 'rule-tagged', note: 'Rule note applied' });
    const count = window.huginNodesRunCaseRules('case_demo_mekong');
    const doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
    const c = (doc.cases || []).find((x) => x.id === 'case_demo_mekong') || {};
    const f = (c.findings || []).find((x) => /doc-lead@example\.org/.test(x.value || '')) || {};
    return { added: !!rule, count, tagged: Array.isArray(f.tags) && f.tags.indexOf('rule-tagged') >= 0, note: (c.notes || []).some((n) => /Rule note applied/.test(n.text || '')) };
  });
  await livePage.waitForTimeout(350);
  const accessResult = await livePage.evaluate(() => {
    const p = window.huginNodesSetCaseAccessPolicy('case_demo_mekong', { legalHold: true, redactViewer: true, retentionUntil: '2030-01-01' });
    window.huginNodesOpenCaseAccessPanel();
    const overlay = !!document.getElementById('nx-case-access-overlay');
    const close = document.querySelector('#nx-case-access-overlay .nx-template-close');
    if (close) close.click();
    return { legalHold: !!(p && p.legalHold), retention: p && p.retentionUntil, overlay };
  });
  const reportsResult = await livePage.evaluate(() => {
    const orig = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {};
    const csv = window.huginNodesBuildFindingsCsv('case_demo_mekong');
    const graphml = window.huginNodesBuildGraphML('case_demo_mekong');
    const cyto = window.huginNodesBuildCytoscape('case_demo_mekong');
    const tl = window.huginNodesBuildTimelineCsv('case_demo_mekong');
    const okCsv = window.huginNodesExportFindingsCsv();
    const okGraph = window.huginNodesExportGraphML();
    const okCyto = window.huginNodesExportCytoscape();
    const okTl = window.huginNodesExportTimelineCsv();
    HTMLAnchorElement.prototype.click = orig;
    const log = window.huginNodesExportLog();
    return { csv: /Title.*EvidenceSHA256/.test(csv) && /doc-lead@example\.org/.test(csv), graphml: /<graphml/.test(graphml) && /finding_/.test(graphml), cyto: !!(cyto.elements && cyto.elements.nodes.length > 5), tl: /At.*Kind.*Title/.test(tl), exports: okCsv && okGraph && okCyto && okTl, logged: ['findings_csv', 'graphml', 'cytoscape_json', 'timeline_csv'].every((t) => log.some((x) => x.type === t)) };
  });
  const bgQueueResult = await livePage.evaluate(async () => {
    const task = window.huginNodesEnqueueBackgroundTask('run-case-rules', { caseId: 'case_demo_mekong' });
    const processed = await window.huginNodesProcessBackgroundQueue({ silent: true });
    const q = JSON.parse(localStorage.getItem('hugin_nodes_bg_queue_v1') || '[]');
    const done = q.some((t) => t.id === task.id && t.status === 'done');
    window.huginNodesOpenBackgroundQueue();
    const overlay = !!document.getElementById('nx-bg-queue-overlay');
    const close = document.querySelector('#nx-bg-queue-overlay .nx-template-close');
    if (close) close.click();
    return { processed, done, overlay, mobileFab: !!document.getElementById('nx-mobile-capture') };
  });
  const advancedResult = await livePage.evaluate(async () => {
    const missingConn = await window.huginNodesRunSocialConnector('youtube', '', 'test');
    window.huginNodesOpenSocialConnectors();
    const connPanel = !!document.getElementById('nx-social-connectors-overlay');
    document.querySelector('#nx-social-connectors-overlay .nx-template-close')?.click();
    window.huginNodesOpenFindingCompartments();
    const compPanel = !!document.getElementById('nx-finding-compartments-overlay');
    const compBox = document.querySelector('#nx-finding-compartments-overlay [data-compartment-finding]');
    let compRestricted = false;
    if (compBox) {
      compBox.checked = true;
      document.querySelector('#nx-compartment-save')?.click();
      const dc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
      const cc = (dc.cases || []).find((x) => x.id === 'case_demo_mekong') || {};
      compRestricted = (cc.findings || []).some((f) => f.compartment === 'need-to-know');
    } else { document.querySelector('#nx-finding-compartments-overlay .nx-template-close')?.click(); }
    window.huginNodesStartBgDaemon();
    const daemon = window.huginNodesBgDaemonActive() && !!document.getElementById('nx-pwa-manifest');
    const syncEnv = await window.huginNodesExportTeamSync('syncpass123');
    const syncRes = await window.huginNodesImportTeamSync(syncEnv, 'syncpass123');
    window.huginNodesOpenLocalAiSummary();
    const aiPanel = !!document.getElementById('nx-ai-summary-overlay');
    document.querySelector('#nx-ai-summary-overlay .nx-template-close')?.click();
    window.huginNodesOpenTeamSync();
    const teamSyncPanel = !!document.getElementById('nx-team-sync-overlay');
    document.querySelector('#nx-team-sync-overlay .nx-template-close')?.click();
    const clusters = window.huginNodesAutoClusterGraph('module');
    const fin = window.huginNodesBuildCaseDossier('case_demo_mekong', 'financial');
    const gen = window.huginNodesBuildCaseDossier('case_demo_mekong');
    window.huginNodesOpenReportTemplates();
    const tplPanel = !!document.getElementById('nx-report-template-overlay');
    document.querySelector('#nx-report-template-overlay .nx-template-close')?.click();
    window.huginNodesOpenCasePackage();
    const pkgPanel = !!document.getElementById('nx-case-package-overlay');
    const orig = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {};
    const pkg = await window.huginNodesBuildCasePackage('case_demo_mekong');
    const encPkg = await window.huginNodesExportCasePackage('case_demo_mekong', 'package123');
    const imp = await window.huginNodesImportCasePackage(encPkg, 'package123');
    HTMLAnchorElement.prototype.click = orig;
    if (pkgPanel) document.querySelector('#nx-case-package-overlay .nx-template-close')?.click();
    return {
      connector: !!missingConn && !missingConn.ok && /Missing credential/.test(missingConn.error || '') && connPanel,
      compartments: compPanel && compRestricted,
      daemon, sync: !!(syncEnv && syncEnv.huginEncrypted && syncRes && syncRes.ok), aiPanel, teamSyncPanel,
      clusters: clusters >= 1, templates: /Financial tracing report/.test(fin) && /General case dossier/.test(gen) && tplPanel,
      pkg: !!(pkg && pkg.format === 'hugin-nodes-case-package') && !!(encPkg && encPkg.huginEncrypted) && !!(imp && imp.ok && /imported/.test(imp.title || '')) && imp.evidenceFiles >= 1
    };
  });
  check(advancedResult.connector && advancedResult.compartments && advancedResult.daemon && advancedResult.sync && advancedResult.aiPanel && advancedResult.teamSyncPanel && advancedResult.clusters && advancedResult.templates && advancedResult.pkg, 'Official connectors, finding compartments, local worker daemon, encrypted team sync, local AI panel, auto-clustering, report templates and complete case packages work together');
  const caseOpsResult = await livePage.evaluate(() => {
    const doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
    const now = new Date().toISOString();
    doc.cases.push({ id: 'case_op_a', title: 'Case Op A', status: 'open', priority: 'normal', summary: 'Ops test', owner: 'Test', folder: 'Test', tags: ['ops'], notes: [], links: [], findings: [{ id: 'op_f1', title: 'Op finding 1', value: 'op-one.example', type: 'domain', description: 'one', source: 'test', confidence: 'medium', status: 'verified', tags: ['op'], evidence: [], createdAt: now, addedAt: now }, { id: 'op_f2', title: 'Op finding 2', value: 'op-two.example', type: 'domain', description: 'two', source: 'test', confidence: 'medium', status: 'verified', tags: ['op'], evidence: [], createdAt: now, addedAt: now }], custody: [{ id: 'op_c1', action: 'case.create', detail: 'Case Op A', at: now }], snapshots: [], tasks: [], comments: [], createdAt: now, updatedAt: now });
    doc.cases.push({ id: 'case_op_b', title: 'Case Op B', status: 'open', priority: 'normal', summary: 'Ops target', owner: 'Test', folder: 'Test', tags: ['ops'], notes: [], links: [], findings: [], custody: [{ id: 'op_c2', action: 'case.create', detail: 'Case Op B', at: now }], snapshots: [], tasks: [], comments: [], createdAt: now, updatedAt: now });
    localStorage.setItem('hugin_case_management_v1', JSON.stringify(doc));
    if (window.huginCaseReload) window.huginCaseReload();
    const linked = window.huginNodesLinkCases('case_op_a', 'case_op_b', 'ops test link');
    const merged = window.huginNodesMergeCases('case_op_a', 'case_op_b');
    const split = window.huginNodesSplitCase('case_op_b', ['op_f1'], 'Case Op Split');
    const d2 = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
    const a = (d2.cases || []).find((c) => c.id === 'case_op_a') || {};
    const b = (d2.cases || []).find((c) => c.id === 'case_op_b') || {};
    return { linked, merged: !!(merged && merged.ok && merged.findings === 2), split: !!(split && split.ok && split.moved === 1), aStatus: a.status, aLinks: (a.linkedCases || []).length, bLinks: (b.linkedCases || []).length, splitCase: !!split && !!split.caseId };
  });
  check(apiLookupResult.missing && apiLookupResult.overlay, 'API lookup panel opens and reports missing keys locally before any explicit request');
  check(filterPerfResult.before > 10 && filterPerfResult.hidden > 5 && filterPerfResult.visible >= 1 && filterPerfResult.visible < filterPerfResult.before && filterPerfResult.after === 0 && filterPerfResult.perfClass && filterPerfResult.dimmed >= 1, 'Canvas node filter, focus neighbourhood and graph performance mode work on the live graph');
  check(evidenceResult.sha.length === 64 && evidenceResult.listed && evidenceResult.attached, 'Evidence archive hashes and stores a local file in IndexedDB and attaches it as case evidence');
  check(docImportResult.ok && docImportResult.count >= 3, 'Document import extracts indicators from text into findings and evidence');
  check(rulesResult.added && rulesResult.count >= 1 && rulesResult.tagged && rulesResult.note, 'Local automation rules tag findings and add notes');
  check(accessResult.legalHold && accessResult.retention === '2030-01-01' && accessResult.overlay, 'Case access policy stores legal hold, retention and viewer redaction');
  check(reportsResult.csv && reportsResult.graphml && reportsResult.cyto && reportsResult.tl && reportsResult.exports && reportsResult.logged, 'Findings CSV, GraphML, Cytoscape JSON and timeline CSV exports are generated and logged');
  check(bgQueueResult.processed >= 1 && bgQueueResult.done && bgQueueResult.overlay && bgQueueResult.mobileFab, 'Background queue processes local tasks, opens status panel and exposes mobile capture');
  check(caseOpsResult.linked && caseOpsResult.merged && caseOpsResult.split && caseOpsResult.aStatus === 'merged' && caseOpsResult.aLinks >= 1 && caseOpsResult.bLinks >= 1 && caseOpsResult.splitCase, 'Case merge, split and linked-case relationships update cases and links');
  await liveContext.close();

  /* Case Chat node reads and posts messages on a case */
  const chatContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC' });
  const chatPage = await chatContext.newPage();
  const chatErrors = [];
  chatPage.on('pageerror', (e) => chatErrors.push(e.message));
  await chatPage.goto('file://' + NODES);
  await chatPage.waitForTimeout(2400);
  await chatPage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
    const now = new Date().toISOString();
    localStorage.setItem('hugin_case_management_v1', JSON.stringify({
      version: 2,
      cases: [
        { id: 'case_a', title: 'Northwind Case', status: 'open', updatedAt: now, comments: [{ id: 'c0', at: '2026-01-01T10:00:00.000Z', authorName: 'Ada Owner', text: 'Initial case note' }] },
        { id: 'case_b', title: 'Other Case', status: 'open', updatedAt: now, comments: [] }
      ],
      updatedAt: now
    }));
    localStorage.setItem('od-case-active', 'case_a');
  });
  await chatPage.waitForTimeout(250);
  await chatPage.locator('[data-preload-load]').click();
  await chatPage.waitForTimeout(300);
  await chatPage.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
  await chatPage.keyboard.press('Control+k');
  await chatPage.waitForTimeout(130);
  await chatPage.locator('.nx-cmd-input').fill('Add case chat node');
  await chatPage.waitForTimeout(100);
  await chatPage.locator('.nx-cmd-input').press('Enter');
  await chatPage.waitForTimeout(380);
  const chatNodeId = await chatPage.locator('.nx-node[data-tab="chat-tab"]').first().getAttribute('data-node-id');
  if (await chatPage.evaluate(() => document.body.classList.contains('nx-inspector-collapsed'))) {
    await chatPage.locator('.nx-inspector-handle').click();
    await chatPage.waitForTimeout(220);
  }
  const chatInitial = await chatPage.evaluate((id) => ({
    node: document.querySelectorAll('.nx-node[data-tab="chat-tab"]').length,
    panel: !!document.querySelector('#nx-chat-panel-' + id),
    msgs: document.querySelectorAll('#nx-chat-list-' + id + ' .nx-chat-msg').length,
    first: (document.querySelector('#nx-chat-list-' + id + ' .nx-chat-text') || {}).textContent || '',
    selected: (document.querySelector('#nx-chat-case-' + id) || {}).value || '',
    cases: document.querySelectorAll('#nx-chat-case-' + id + ' option').length
  }), chatNodeId);
  check(chatInitial.node === 1 && chatInitial.panel && chatInitial.msgs === 1 && chatInitial.first === 'Initial case note' && chatInitial.selected === 'case_a' && chatInitial.cases === 2, 'Case Chat node opens a case, lists its comments and lets you choose the case');
  await chatPage.locator('#nx-chat-input-' + chatNodeId).fill('Checked the domain registration — match confirmed');
  await chatPage.locator('#nx-chat-send-' + chatNodeId).click();
  await chatPage.waitForTimeout(350);
  await chatPage.locator('#nx-chat-case-' + chatNodeId).selectOption('case_b');
  await chatPage.waitForTimeout(200);
  await chatPage.locator('#nx-chat-input-' + chatNodeId).fill('Second case message');
  await chatPage.locator('#nx-chat-input-' + chatNodeId).press('Enter');
  await chatPage.waitForTimeout(300);
  const chatPosted = await chatPage.evaluate((id) => {
    const doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
    const ca = (doc.cases || []).find((x) => x.id === 'case_a');
    const cb = (doc.cases || []).find((x) => x.id === 'case_b');
    const graph = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}');
    const node = (graph.nodes || []).find((x) => x.id === id);
    return {
      a: (ca && ca.comments ? ca.comments.length : 0),
      aLast: ca && ca.comments && ca.comments[ca.comments.length - 1] ? ca.comments[ca.comments.length - 1].text : '',
      b: (cb && cb.comments ? cb.comments.length : 0),
      bLast: cb && cb.comments && cb.comments[0] ? cb.comments[0].text : '',
      output: node && node.data ? node.data.output || '' : '',
      input: (document.getElementById('nx-chat-input-' + id) || {}).value
    };
  }, chatNodeId);
  check(chatPosted.a === 2 && /match confirmed/.test(chatPosted.aLast) && chatPosted.b === 1 && chatPosted.bLast === 'Second case message' && /Second case message/.test(chatPosted.output) && chatPosted.input === '', 'Case Chat node posts messages to the selected case comment thread and exports a transcript output');
  const caseSwitchInit = await chatPage.evaluate(() => {
    const sel = document.getElementById('nx-case-select');
    return { exists: !!sel, visible: !!(sel && sel.offsetParent !== null), options: sel ? Array.from(sel.options).map((o) => o.textContent) : [], value: sel ? sel.value : '' };
  });
  await chatPage.locator('#nx-case-select').selectOption('case_b');
  await chatPage.waitForTimeout(300);
  const caseSwitched = await chatPage.evaluate(() => ({
    select: document.getElementById('nx-case-select').value,
    stored: localStorage.getItem('od-case-active'),
    active: window.huginCaseActive() ? window.huginCaseActive().id : ''
  }));
  await chatPage.locator('#nx-case-select').selectOption('__demo__');
  await chatPage.waitForTimeout(1200);
  const caseDemo = await chatPage.evaluate(() => ({
    select: document.getElementById('nx-case-select').value,
    stored: localStorage.getItem('od-case-active'),
    options: Array.from(document.getElementById('nx-case-select').options).map((o) => o.textContent),
    demo: (JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).some((c) => c.id === 'case_demo_northwind'),
    label: (document.querySelector('.nx-case-bar .nx-case-select') || {}).getAttribute('aria-label') || ''
  }));
  check(caseSwitchInit.exists && caseSwitchInit.visible && caseSwitchInit.value === 'case_a' && caseSwitchInit.options.includes('Northwind Case') && caseSwitchInit.options.includes('Other Case') && caseSwitchInit.options.some((o) => /Load demo case/.test(o)) && caseSwitched.select === 'case_b' && caseSwitched.stored === 'case_b' && caseSwitched.active === 'case_b' && caseDemo.select === 'case_demo_northwind' && caseDemo.stored === 'case_demo_northwind' && caseDemo.demo && caseDemo.options.some((o) => /Northwind Maritime/.test(o)) && /Active case/i.test(caseDemo.label), 'Desktop bar can switch the active case directly and load the demo case');
  chatPage.once('dialog', (d) => d.accept());
  await chatPage.locator('#nx-case-delete').click();
  await chatPage.waitForTimeout(500);
  const caseDeleted = await chatPage.evaluate(() => ({
    demo: (JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).some((c) => c.id === 'case_demo_northwind'),
    select: document.getElementById('nx-case-select').value,
    stored: localStorage.getItem('od-case-active'),
    options: Array.from(document.getElementById('nx-case-select').options).map((o) => o.textContent)
  }));
  check(!caseDeleted.demo && caseDeleted.select === 'case_a' && caseDeleted.stored === 'case_a' && caseDeleted.options.includes('Northwind Case') && !caseDeleted.options.some((o) => /Northwind Maritime/.test(o)), 'Desktop case switcher deletes the active case after confirmation and selects the next case');

  /* Case per desktop: each desktop remembers its own active case */
  await chatPage.locator('.nx-desktop-add').click();
  await chatPage.waitForTimeout(450);
  const deskAdded = await chatPage.evaluate(() => ({
    tabs: document.querySelectorAll('.nx-desktop-tab').length,
    activeTab: (document.querySelector('.nx-desktop-tab.active') || {}).textContent || '',
    caseSel: document.getElementById('nx-case-select').value,
    stored: (JSON.parse(localStorage.getItem('hugin_nodes_desktops_v1') || '{}').desktops || []).map((d) => d.caseId)
  }));
  await chatPage.locator('.nx-desktop-tab').first().click();
  await chatPage.waitForTimeout(420);
  await chatPage.locator('#nx-case-select').selectOption('case_b');
  await chatPage.waitForTimeout(350);
  const deskFirstCaseB = await chatPage.evaluate(() => document.getElementById('nx-case-select').value);
  await chatPage.locator('.nx-desktop-tab').nth(1).click();
  await chatPage.waitForTimeout(420);
  const deskSecondCase = await chatPage.evaluate(() => ({
    select: document.getElementById('nx-case-select').value,
    stored: (JSON.parse(localStorage.getItem('hugin_nodes_desktops_v1') || '{}').desktops || []).map((d) => d.caseId)
  }));
  await chatPage.locator('.nx-desktop-tab').first().click();
  await chatPage.waitForTimeout(420);
  const deskFirstCaseBack = await chatPage.evaluate(() => document.getElementById('nx-case-select').value);
  check(deskAdded.tabs === 2 && deskAdded.caseSel === 'case_a' && deskAdded.stored.length === 2 && deskAdded.stored[1] === 'case_a' && deskFirstCaseB === 'case_b' && deskSecondCase.select === 'case_a' && deskSecondCase.stored[0] === 'case_b' && deskSecondCase.stored[1] === 'case_a' && deskFirstCaseBack === 'case_b', 'Each virtual desktop remembers and restores its own active case');
  await chatPage.locator('#nx-case-select').selectOption('case_a');
  await chatPage.waitForTimeout(320);

  const nodeCaseQuick = await chatPage.evaluate(() => {
    const card = document.querySelector('.nx-node[data-tab="case-tab"]');
    const name = card ? card.querySelector('.nx-node-case-quick-name') : null;
    const btn = card ? card.querySelector('.nx-node-case-quick-delete') : null;
    return { card: !!card, name: name ? name.textContent : '', btn: !!btn, visible: !!(btn && btn.offsetParent !== null), disabled: !!(btn && btn.disabled) };
  });
  chatPage.once('dialog', (d) => d.accept());
  await chatPage.locator('.nx-node[data-tab="case-tab"] .nx-node-case-quick-delete').click();
  await chatPage.waitForTimeout(500);
  const nodeCaseAfterCardDelete = await chatPage.evaluate(() => ({
    cases: (JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).map((c) => c.id),
    active: localStorage.getItem('od-case-active'),
    name: (document.querySelector('.nx-node[data-tab="case-tab"] .nx-node-case-quick-name') || {}).textContent || ''
  }));
  await chatPage.locator('.nx-node[data-tab="case-tab"] .nx-node-header').click({ button: 'right' });
  await chatPage.waitForTimeout(180);
  const nodeCaseMenu = await chatPage.evaluate(() => {
    const item = document.querySelector('.nx-node-menu-item[data-node-menu-action="case-delete"]');
    return { exists: !!item, label: item ? item.querySelector('.nx-node-menu-label').textContent : '', disabled: !!(item && item.disabled) };
  });
  chatPage.once('dialog', (d) => d.accept());
  await chatPage.locator('.nx-node-menu-item[data-node-menu-action="case-delete"]').click();
  await chatPage.waitForTimeout(500);
  const nodeCaseAfterMenuDelete = await chatPage.evaluate(() => {
    const card = document.querySelector('.nx-node[data-tab="case-tab"]');
    const btn = card ? card.querySelector('.nx-node-case-quick-delete') : null;
    return {
      cases: (JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).length,
      active: localStorage.getItem('od-case-active'),
      name: card ? card.querySelector('.nx-node-case-quick-name').textContent : '',
      disabled: !!(btn && btn.disabled)
    };
  });
  check(nodeCaseQuick.card && nodeCaseQuick.visible && !nodeCaseQuick.disabled && nodeCaseQuick.name === 'Northwind Case' && nodeCaseAfterCardDelete.cases.length === 1 && nodeCaseAfterCardDelete.cases[0] === 'case_b' && nodeCaseAfterCardDelete.active === 'case_b' && nodeCaseAfterCardDelete.name === 'Other Case' && nodeCaseMenu.exists && nodeCaseMenu.label === 'Delete active case' && !nodeCaseMenu.disabled && nodeCaseAfterMenuDelete.cases === 0 && !nodeCaseAfterMenuDelete.active && nodeCaseAfterMenuDelete.name === 'No active case' && nodeCaseAfterMenuDelete.disabled, 'Cases can be deleted directly from the Cases node card and node menu with confirmation');

  /* Cases node quick actions: new, rename, duplicate, trash undo and vault restore */
  const quickTrashBase = await chatPage.evaluate(() => JSON.parse(localStorage.getItem('hugin_nodes_case_trash_v1') || '[]').length);
  await chatPage.locator('.nx-node-case-quick-act[data-case-quick-action="new"]').click();
  await chatPage.waitForTimeout(500);
  const quickNew = await chatPage.evaluate(() => ({
    select: document.getElementById('nx-case-select').value,
    quick: (document.querySelector('.nx-node-case-quick-name') || {}).textContent || '',
    cases: (JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).length
  }));
  chatPage.once('dialog', (d) => d.accept('Field Case'));
  await chatPage.locator('.nx-node-case-quick-act[data-case-quick-action="rename"]').click();
  await chatPage.waitForTimeout(650);
  const quickRenamed = await chatPage.evaluate(() => ({
    quick: (document.querySelector('.nx-node-case-quick-name') || {}).textContent || '',
    titles: (JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).map((c) => c.title)
  }));
  chatPage.once('dialog', (d) => d.accept());
  await chatPage.locator('.nx-node-case-quick-act[data-case-quick-action="duplicate"]').click();
  await chatPage.waitForTimeout(850);
  const quickDup = await chatPage.evaluate(() => ({
    quick: (document.querySelector('.nx-node-case-quick-name') || {}).textContent || '',
    select: document.getElementById('nx-case-select').value,
    cases: (JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).map((c) => ({ id: c.id, title: c.title }))
  }));
  chatPage.once('dialog', (d) => d.accept());
  await chatPage.locator('.nx-node-case-quick-act[data-case-quick-action="delete"]').click();
  await chatPage.waitForTimeout(600);
  const quickDeleted = await chatPage.evaluate(() => ({
    trash: JSON.parse(localStorage.getItem('hugin_nodes_case_trash_v1') || '[]').length,
    undo: !!document.querySelector('.nx-toast-action'),
    cases: (JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).length
  }));
  if (quickDeleted.undo) await chatPage.locator('.nx-toast-action').last().click();
  await chatPage.waitForTimeout(700);
  const quickUndone = await chatPage.evaluate(() => ({
    trash: JSON.parse(localStorage.getItem('hugin_nodes_case_trash_v1') || '[]').length,
    cases: (JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).length,
    quick: (document.querySelector('.nx-node-case-quick-name') || {}).textContent || ''
  }));
  chatPage.once('dialog', (d) => d.accept());
  await chatPage.locator('.nx-node-case-quick-act[data-case-quick-action="delete"]').click();
  await chatPage.waitForTimeout(550);
  await chatPage.locator('#nx-case-vault').click();
  await chatPage.waitForTimeout(250);
  const vaultBeforeRestore = await chatPage.evaluate(() => ({
    open: !!document.getElementById('nx-case-vault-overlay'),
    trashRows: document.querySelectorAll('.nx-case-vault-row').length,
    tabs: Array.from(document.querySelectorAll('.nx-case-vault-tab')).map((t) => t.textContent.trim())
  }));
  await chatPage.locator('[data-vault-action="restore-trash"]').first().click();
  await chatPage.waitForTimeout(700);
  const vaultRestored = await chatPage.evaluate(() => ({
    open: !!document.getElementById('nx-case-vault-overlay'),
    trash: JSON.parse(localStorage.getItem('hugin_nodes_case_trash_v1') || '[]').length,
    cases: (JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).length,
    quick: (document.querySelector('.nx-node-case-quick-name') || {}).textContent || ''
  }));
  await chatPage.locator('#nx-case-vault').click();
  await chatPage.waitForTimeout(200);
  await chatPage.locator('[data-vault-tab="history"]').click();
  await chatPage.waitForTimeout(250);
  const vaultHistory = await chatPage.evaluate(() => ({
    rows: document.querySelectorAll('.nx-case-vault-row').length,
    hasRestore: !!document.querySelector('[data-vault-action="restore-history"]')
  }));
  await chatPage.locator('.nx-template-close[data-vault-action="close"]').click();
  await chatPage.waitForTimeout(150);
  check(quickNew.cases === 1 && quickNew.select !== '' && quickRenamed.quick === 'Field Case' && quickRenamed.titles.includes('Field Case') && quickDup.cases.length === 2 && /\(copy\)/.test(quickDup.quick) && quickDup.select === quickDup.cases.find((c) => /\(copy\)/.test(c.title)).id && quickDeleted.trash === quickTrashBase + 1 && quickDeleted.undo && quickDeleted.cases === 1 && quickUndone.trash === quickTrashBase && quickUndone.cases === 2 && /\(copy\)/.test(quickUndone.quick) && vaultBeforeRestore.open && vaultBeforeRestore.trashRows === quickTrashBase + 1 && vaultBeforeRestore.tabs.some((t) => /Auto-snapshots/.test(t)) && !vaultRestored.open && vaultRestored.trash === quickTrashBase && vaultRestored.cases === 2 && /\(copy\)/.test(vaultRestored.quick) && vaultHistory.rows > 0 && vaultHistory.hasRestore, 'Cases node quick actions create, rename and duplicate cases; deleted cases go to local trash with Undo and vault restore plus auto-snapshots');
  check(chatErrors.length === 0, 'No uncaught Case Chat errors (' + chatErrors.slice(0, 2).join(' | ') + ')');
  await chatContext.close();

  /* Expansion pack: dashboard, picker, vault search/diff/bulk, bindings, workflow save/audit, team binding, batch handoff */
  const expContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC' });
  const expPage = await expContext.newPage();
  const expErrors = [];
  expPage.on('pageerror', (e) => expErrors.push(e.message));
  await expPage.goto('file://' + NODES);
  await expPage.waitForTimeout(2400);
  await expPage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
    const now = new Date().toISOString();
    localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, updatedAt: now, cases: [{
      id: 'case_feature', title: 'Feature Case', status: 'open', priority: 'high', summary: 'Expansion test case', owner: 'Analyst', folder: 'QA', tags: ['feature', 'test'],
      createdAt: now, updatedAt: now, notes: [{ id: 'n1', text: 'Seed note', createdAt: now }],
      links: [], findings: [{ id: 'f1', title: 'Seed finding', value: 'seed.example.com', description: 'Seed', type: 'domain', source: 'seed', tags: [], createdAt: now, review: { requested: true } }],
      custody: [{ id: 'c1', action: 'case.create', at: now }, { id: 'c2', action: 'finding.add', at: now }],
      snapshots: [], tasks: [{ id: 't1', text: 'Review seed finding', done: false }], comments: []
    }] }));
    localStorage.setItem('od-case-active', 'case_feature');
    try { localStorage.removeItem('hugin_nodes_case_trash_v1'); localStorage.removeItem('hugin_nodes_case_history_v1'); } catch (er) {}
  });
  await expPage.waitForTimeout(200);
  await expPage.locator('[data-preload-load]').click();
  await expPage.waitForTimeout(1100);
  const expDashDefault = await expPage.evaluate(() => {
    const card = document.getElementById('nx-case-dash');
    const rect = card ? card.getBoundingClientRect() : null;
    return { hidden: !!(card && card.hidden), shown: !!(card && rect && rect.width > 0 && rect.height > 0 && getComputedStyle(card).display !== 'none') };
  });
  check(expDashDefault.hidden && !expDashDefault.shown, 'Case dashboard is hidden by default on the desktop');
  await expPage.locator('#nx-case-dash-btn').click();
  await expPage.waitForTimeout(180);
  const expDash = await expPage.evaluate(() => {
    const card = document.getElementById('nx-case-dash');
    const text = card ? card.innerText : '';
    const stats = card ? Array.from(card.querySelectorAll('.nx-case-dash-stats span')).map((x) => x.innerText.replace(/\s+/g, ' ').trim()) : [];
    const rect = card ? card.getBoundingClientRect() : null;
    return { shown: !!(card && rect && rect.width > 0 && rect.height > 0 && getComputedStyle(card).display !== 'none'), text, stats };
  });
  check(expDash.shown && /Feature Case/.test(expDash.text) && /OPEN · HIGH/i.test(expDash.text) && /Review pending: 1/i.test(expDash.text) && expDash.stats.some((x) => /^1\s*FINDINGS/i.test(x)) && expDash.stats.some((x) => /^2\s*CUSTODY/i.test(x)) && expDash.stats.some((x) => /^1\s*NOTES/i.test(x)) && expDash.stats.some((x) => /^1\s*OPEN TASKS/i.test(x)), 'Opening the opt-in case dashboard shows status, review pending, findings, custody, notes and open tasks');

  const clickDragNode = expPage.locator('.nx-node[data-tab="generator-tab"] .nx-node-header');
  const dragBox = await clickDragNode.boundingBox();
  const dragX0 = await expPage.evaluate(() => { const n = document.querySelector('.nx-node[data-tab="generator-tab"]'); return parseFloat(n.style.left) || 0; });
  await expPage.mouse.move(dragBox.x + dragBox.width / 2, dragBox.y + dragBox.height / 2);
  await expPage.mouse.down();
  await expPage.mouse.move(dragBox.x + dragBox.width / 2 + 46, dragBox.y + dragBox.height / 2 + 24, { steps: 10 });
  await expPage.mouse.up();
  await expPage.waitForTimeout(280);
  const dragNoInspector = await expPage.evaluate(() => {
    const n = document.querySelector('.nx-node[data-tab="generator-tab"]');
    return { left: parseFloat(n.style.left) || 0, collapsed: document.body.classList.contains('nx-inspector-collapsed'), selected: n.classList.contains('selected') };
  });
  await expPage.locator('.nx-node[data-tab="generator-tab"] .nx-node-header').click();
  await expPage.waitForTimeout(380);
  const clickOpensInspector = await expPage.evaluate(() => ({
    collapsed: document.body.classList.contains('nx-inspector-collapsed'),
    visible: !document.querySelector('.nx-inspector').classList.contains('hidden'),
    title: (document.getElementById('nx-inspector-title') || {}).textContent || ''
  }));
  check(dragNoInspector.left !== dragX0 && dragNoInspector.collapsed && dragNoInspector.selected && !clickOpensInspector.collapsed && clickOpensInspector.visible && /Dork Generator/i.test(clickOpensInspector.title), 'Dragging a node moves it without opening the inspector, while a plain click opens the inspector');

  const dashActions = await expPage.evaluate(() => Array.from(document.querySelectorAll('#nx-case-dash [data-dash-action]')).map((b) => b.getAttribute('data-dash-action')));
  await expPage.locator('#nx-case-dash [data-dash-action="timeline"]').click();
  await expPage.waitForTimeout(250);
  const timelineUi = await expPage.evaluate(() => ({ open: !!document.getElementById('nx-custody-timeline-overlay'), rows: document.querySelectorAll('.nx-custody-step').length, openCase: !!document.getElementById('nx-custody-open-case') }));
  await expPage.locator('#nx-custody-close').click();
  await expPage.waitForTimeout(150);
  expPage.once('dialog', (d) => d.accept('Dashboard note'));
  await expPage.locator('#nx-case-dash [data-dash-action="note"]').click();
  await expPage.waitForTimeout(450);
  expPage.once('dialog', (d) => d.accept('Dashboard task'));
  await expPage.locator('#nx-case-dash [data-dash-action="task"]').click();
  await expPage.waitForTimeout(450);
  const quickFindingAnswers = ['Dashboard finding', 'dash.example.com'];
  const quickFindingDialog = (d) => d.accept(quickFindingAnswers.shift() || '');
  expPage.on('dialog', quickFindingDialog);
  await expPage.locator('#nx-case-dash [data-dash-action="finding"]').click();
  await expPage.waitForTimeout(1100);
  expPage.removeListener('dialog', quickFindingDialog);
  const dashEdited = await expPage.evaluate(() => {
    const doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
    const c = (doc.cases || []).find((x) => x.id === 'case_feature') || {};
    return { notes: (c.notes || []).map((n) => n.text), tasks: (c.tasks || []).map((t) => t.text), finding: (c.findings || []).some((f) => f.title === 'Dashboard finding' && f.value === 'dash.example.com' && (f.tags || []).includes('dashboard')) };
  });
  check(dashActions.includes('note') && dashActions.includes('task') && dashActions.includes('finding') && dashActions.includes('timeline') && dashActions.includes('approvals') && dashActions.includes('digest') && timelineUi.open && timelineUi.rows >= 2 && timelineUi.openCase && dashEdited.notes.includes('Dashboard note') && dashEdited.tasks.includes('Dashboard task') && dashEdited.finding, 'Case dashboard adds notes, tasks and findings directly and opens the visual custody timeline');

  await expPage.keyboard.press('Control+Shift+O');
  await expPage.waitForTimeout(200);
  const pickerOpen = await expPage.evaluate(() => ({ open: !!document.getElementById('nx-case-picker'), items: document.querySelectorAll('.nx-case-picker-item').length, title: (document.querySelector('.nx-case-picker-item strong') || {}).textContent || '', actions: Array.from(document.querySelectorAll('.nx-case-picker-foot button')).map((b) => b.textContent) }));
  await expPage.locator('#nx-case-picker-input').fill('feature');
  await expPage.waitForTimeout(150);
  const pickerFiltered = await expPage.locator('.nx-case-picker-item').count();
  await expPage.locator('#nx-case-picker-input').press('Enter');
  await expPage.waitForTimeout(250);
  const pickerClosed = await expPage.evaluate(() => !document.getElementById('nx-case-picker') && localStorage.getItem('od-case-active'));
  check(pickerOpen.open && pickerOpen.items === 1 && /Feature Case/.test(pickerOpen.title) && pickerOpen.actions.some((x) => /New case/.test(x)) && pickerOpen.actions.some((x) => /Try demo/.test(x)) && pickerFiltered === 1 && pickerClosed === 'case_feature', 'Ctrl+Shift+O opens a searchable quick case picker with New case, Try demo and vault shortcuts');

  expPage.once('dialog', (d) => d.accept('Feature Renamed'));
  await expPage.locator('.nx-node-case-quick-act[data-case-quick-action="rename"]').click();
  await expPage.waitForTimeout(1000);
  await expPage.locator('#nx-case-vault').click();
  await expPage.waitForTimeout(220);
  await expPage.locator('[data-vault-tab="history"]').click();
  await expPage.waitForTimeout(220);
  const vaultSearch = await expPage.evaluate(() => ({ search: !!document.getElementById('nx-vault-search'), rows: document.querySelectorAll('.nx-case-vault-row').length, checks: document.querySelectorAll('.nx-vault-check').length }));
  await expPage.locator('#nx-vault-search').fill('does-not-exist');
  await expPage.waitForTimeout(180);
  const vaultSearchEmpty = await expPage.evaluate(() => (document.querySelector('.nx-case-vault-empty') || {}).textContent || '');
  await expPage.locator('#nx-vault-search').fill('');
  await expPage.waitForTimeout(180);
  const oldSnapshotRow = expPage.locator('.nx-case-vault-row').filter({ hasText: 'Feature Case' }).first();
  await oldSnapshotRow.locator('[data-vault-action="diff-history"]').click();
  await expPage.waitForTimeout(220);
  const vaultDiff = await expPage.evaluate(() => ({ panel: !!document.querySelector('.nx-case-vault-diff'), diffRows: document.querySelectorAll('.nx-case-diff-row').length, back: !!document.querySelector('[data-vault-action="diff-back"]'), confirm: !!document.querySelector('[data-vault-action="confirm-restore-history"]') }));
  await expPage.locator('[data-vault-action="diff-back"]').click();
  await expPage.waitForTimeout(150);
  await expPage.locator('.nx-template-close[data-vault-action="close"]').click();
  await expPage.waitForTimeout(120);
  check(vaultSearch.search && vaultSearch.rows >= 1 && vaultSearch.checks >= 1 && /No snapshots match/.test(vaultSearchEmpty) && vaultDiff.panel && vaultDiff.diffRows >= 1 && vaultDiff.back && vaultDiff.confirm, 'Case Vault searches snapshots, supports bulk selection and shows a field diff before restoring');

  expPage.once('dialog', (d) => d.accept());
  await expPage.locator('.nx-node-case-quick-act[data-case-quick-action="delete"]').click();
  await expPage.waitForTimeout(600);
  await expPage.locator('#nx-case-vault').click();
  await expPage.waitForTimeout(220);
  await expPage.locator('.nx-vault-check').first().click();
  await expPage.waitForTimeout(220);
  const vaultMulti = await expPage.evaluate(() => ({ checked: document.querySelectorAll('.nx-vault-check:checked').length, restoreSelected: !!document.querySelector('[data-vault-action="restore-selected"]'), deleteSelected: !!document.querySelector('[data-vault-action="delete-selected"]') }));
  await expPage.locator('[data-vault-action="restore-selected"]').click();
  await expPage.waitForTimeout(700);
  const vaultRestoredMulti = await expPage.evaluate(() => ({ open: !!document.getElementById('nx-case-vault-overlay'), cases: (JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).map((c) => c.title), trash: JSON.parse(localStorage.getItem('hugin_nodes_case_trash_v1') || '[]').length }));
  check(vaultMulti.checked === 1 && vaultMulti.restoreSelected && vaultMulti.deleteSelected && !vaultRestoredMulti.open && vaultRestoredMulti.cases.includes('Feature Renamed') && vaultRestoredMulti.trash === 0, 'Case Vault restores multiple selected trash entries');

  const expPalette = async (query) => {
    await expPage.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
    await expPage.keyboard.press('Control+k');
    await expPage.waitForTimeout(120);
    await expPage.locator('.nx-cmd-input').fill(query);
    await expPage.waitForTimeout(90);
    await expPage.locator('.nx-cmd-input').press('Enter');
    await expPage.waitForTimeout(280);
  };
  await expPalette('Add transform: Extract JSON field');
  const boundTr = await expPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  if (await expPage.evaluate(() => document.body.classList.contains('nx-inspector-collapsed'))) {
    await expPage.locator('.nx-inspector-handle').click();
    await expPage.waitForTimeout(280);
  }
  await expPage.evaluate((id) => { const el = document.getElementById('nx-insp-casebind-' + id); const d = el && el.closest('details'); if (d) d.open = true; }, boundTr);
  await expPage.waitForTimeout(120);
  await expPage.locator('#nx-insp-casebind-' + boundTr).selectOption('case_feature');
  await expPage.locator('#nx-insp-autocase-' + boundTr).check();
  await expPage.locator('#nx-tr-path-' + boundTr).fill('$.email');
  await expPage.locator('.nx-node[data-node-id="' + boundTr + '"] .nx-node-input').fill('{"email":"bound@example.com"}');
  await expPage.locator('#nx-btn-execute-' + boundTr).click();
  await expPage.waitForTimeout(900);
  const boundResult = await expPage.evaluate((id) => ({
    doc: JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}'),
    chip: (document.querySelector('.nx-node[data-node-id="' + id + '"] .nx-node-bound-case') || {}).innerText || ''
  }), boundTr);
  const boundFindings = (boundResult.doc.cases || []).find((c) => c.id === 'case_feature').findings || [];
  check(boundFindings.some((f) => f.value === 'bound@example.com' && (f.tags || []).includes('auto-case')) && /Feature Renamed/.test(boundResult.chip) && /auto-send/.test(boundResult.chip), 'Nodes can bind a target case and auto-send completed output into that case with evidence');

  await expPalette('Automation guardrail settings');
  await expPage.waitForTimeout(250);
  const guardPanel = await expPage.evaluate(() => ({ open: !!document.getElementById('nx-auto-guard-settings'), dedupe: !!document.getElementById('nx-guard-dedupe'), preview: !!document.getElementById('nx-guard-preview'), sensitive: !!document.getElementById('nx-guard-sensitive') }));
  await expPage.locator('#nx-guard-dedupe').fill('60');
  await expPage.locator('#nx-guard-max').fill('5');
  await expPage.locator('#nx-guard-preview').check();
  await expPage.locator('#nx-guard-save').click();
  await expPage.waitForTimeout(250);
  const guardSaved = await expPage.evaluate(() => JSON.parse(localStorage.getItem('hugin_nodes_auto_guardrails_v1') || '{}'));
  await expPage.locator('.nx-node[data-node-id="' + boundTr + '"] .nx-node-input').fill('{"email":"bound2@example.com"}');
  await expPage.locator('#nx-btn-execute-' + boundTr).click();
  await expPage.waitForTimeout(900);
  const queuedApproval = await expPage.evaluate(() => {
    const arr = JSON.parse(localStorage.getItem('hugin_nodes_auto_approvals_v1') || '[]');
    const doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
    const c = (doc.cases || []).find((x) => x.id === 'case_feature') || {};
    return { approvals: arr.length, sentYet: (c.findings || []).some((f) => f.value === 'bound2@example.com') };
  });
  await expPage.locator('#nx-case-dash [data-dash-action="approvals"]').click();
  await expPage.waitForTimeout(250);
  const approvalUi = await expPage.evaluate(() => ({ open: !!document.getElementById('nx-auto-approvals-overlay'), rows: document.querySelectorAll('.nx-approval-row').length, approve: !!document.querySelector('[data-approval-approve]') }));
  await expPage.locator('[data-approval-approve]').first().click();
  await expPage.waitForTimeout(1000);
  const approvedResult = await expPage.evaluate(() => {
    const doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
    const c = (doc.cases || []).find((x) => x.id === 'case_feature') || {};
    return { sent: (c.findings || []).some((f) => f.value === 'bound2@example.com' && (f.tags || []).includes('auto-case')), approvals: JSON.parse(localStorage.getItem('hugin_nodes_auto_approvals_v1') || '[]').length, overlayClosed: !document.getElementById('nx-auto-approvals-overlay') };
  });
  await expPage.locator('#nx-case-dash [data-dash-action="digest"]').click();
  await expPage.waitForTimeout(250);
  const digestUi = await expPage.evaluate(() => ({ open: !!document.getElementById('nx-trigger-digest-overlay'), rows: document.querySelectorAll('.nx-digest-row').length, unreadCleared: JSON.parse(localStorage.getItem('hugin_nodes_trigger_digest_v1') || '[]').every((e) => e.ack) }));
  await expPage.locator('[data-digest-close]').click();
  await expPage.waitForTimeout(120);
  check(guardPanel.open && guardPanel.dedupe && guardPanel.preview && guardPanel.sensitive && guardSaved.dedupeWindowSec === 60 && guardSaved.maxPerRun === 5 && guardSaved.previewAutoSend === true && queuedApproval.approvals === 1 && !queuedApproval.sentYet && approvalUi.open && approvalUi.rows === 1 && approvalUi.approve && approvedResult.sent && approvedResult.approvals === 0 && approvedResult.overlayClosed && digestUi.open && digestUi.rows >= 1 && digestUi.unreadCleared, 'Automation guardrails queue preview auto-sends for approval, and the trigger digest lists events and clears unread state');

  expPage.once('dialog', (d) => d.accept('Bound Flow'));
  await expPalette('Save workflow to active case');
  await expPage.waitForTimeout(1100);
  const workflowSaved = await expPage.evaluate(() => {
    const doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
    const c = (doc.cases || []).find((x) => x.id === 'case_feature') || {};
    const backup = window.huginNodesCreateBackup ? window.huginNodesCreateBackup('Case vault backup', true) : null;
    const latest = window.huginNodesListBackups ? window.huginNodesListBackups()[0] : null;
    return {
      workflows: (c.workflows || []).map((w) => w.name),
      finding: (c.findings || []).some((f) => /Workflow saved: Bound Flow/.test(f.title || '') && (f.tags || []).includes('workflow')),
      backupHasCases: !!(latest && latest.data && latest.data.hugin_case_management_v1),
      backupHasVault: !!(latest && latest.data && (latest.data.hugin_nodes_case_history_v1 || latest.data.hugin_nodes_case_trash_v1)),
      backupCreated: !!backup
    };
  });
  check(workflowSaved.workflows.includes('Bound Flow') && workflowSaved.finding && workflowSaved.backupCreated && workflowSaved.backupHasCases && workflowSaved.backupHasVault, 'Saving a workflow stores a full snapshot in the case with evidence and local backups include cases and the Case Vault');

  await expPage.locator('#nx-case-vault').click();
  await expPage.waitForTimeout(220);
  await expPage.locator('[data-vault-tab="workflows"]').click();
  await expPage.waitForTimeout(220);
  const wfVaultRows = await expPage.evaluate(() => ({ rows: document.querySelectorAll('.nx-case-vault-row').length, compare: !!document.querySelector('[data-vault-action="diff-workflow"]'), restore: !!document.querySelector('[data-vault-action="restore-workflow"]') }));
  await expPage.locator('[data-vault-action="diff-workflow"]').first().click();
  await expPage.waitForTimeout(220);
  const wfCompare = await expPage.evaluate(() => ({ panel: !!document.querySelector('.nx-case-vault-diff'), back: !!document.querySelector('[data-vault-action="workflow-diff-back"]'), restore: !!document.querySelector('[data-vault-action="restore-workflow"]') }));
  await expPage.locator('[data-vault-action="workflow-diff-back"]').click();
  await expPage.waitForTimeout(150);
  await expPage.locator('.nx-template-close[data-vault-action="close"]').click();
  await expPage.waitForTimeout(120);
  check(wfVaultRows.rows >= 1 && wfVaultRows.compare && wfVaultRows.restore && wfCompare.panel && wfCompare.back && wfCompare.restore, 'Case Vault lists saved workflow snapshots with compare and restore-to-canvas actions');

  await expPage.locator('.nx-node[data-node-id="' + boundTr + '"] .nx-node-header').click({ button: 'right' });
  await expPage.waitForTimeout(150);
  await expPage.keyboard.press('Escape');
  await expPage.locator('.nx-desktop-tab.active').click({ button: 'right' });
  await expPage.waitForTimeout(160);
  const desktopMenuExtra = await expPage.evaluate(() => ({
    share: !!document.querySelector('.nx-desktop-menu-item[data-desktop-action="share-desktop-case"]'),
    audit: !!document.querySelector('.nx-desktop-menu-item[data-desktop-action="toggle-case-audit"]'),
    save: !!document.querySelector('.nx-desktop-menu-item[data-desktop-action="save-workflow-case"]')
  }));
  await expPage.locator('.nx-desktop-menu-item[data-desktop-action="share-desktop-case"]').click();
  await expPage.waitForTimeout(250);
  const sharedBind = await expPage.evaluate(() => {
    const arr = JSON.parse(localStorage.getItem('hugin_nodes_desktop_case_shares_v1') || '[]');
    return { count: arr.length, payload: arr[0] ? arr[0].payload : null };
  });
  await expPage.locator('.nx-desktop-tab.active').click({ button: 'right' });
  await expPage.waitForTimeout(150);
  await expPage.locator('.nx-desktop-menu-item[data-desktop-action="toggle-case-audit"]').click();
  await expPage.waitForTimeout(200);
  const auditEnabled = await expPage.evaluate(() => localStorage.getItem('hugin_nodes_workflow_case_audit_v1'));
  await expPage.locator('.nx-node[data-node-id="' + boundTr + '"] .nx-node-header').click();
  await expPage.waitForTimeout(180);
  await expPage.keyboard.press('Control+Shift+Enter');
  await expPage.waitForTimeout(1400);
  const auditRun = await expPage.evaluate(() => {
    const doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
    const c = (doc.cases || []).find((x) => x.id === 'case_feature') || {};
    return { finding: (c.findings || []).some((f) => (f.tags || []).includes('run-audit')) };
  });
  check(desktopMenuExtra.share && desktopMenuExtra.audit && desktopMenuExtra.save && sharedBind.count >= 1 && sharedBind.payload && sharedBind.payload.type === 'nodes-desktop-case' && sharedBind.payload.caseId === 'case_feature' && auditEnabled === '1' && auditRun.finding, 'Desktop menu shares desktop case binding with the team and can log workflow runs into the active case');

  const conflictSetup = await expPage.evaluate(() => {
    const doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
    if (!doc.cases.some((c) => c.id === 'case_team')) {
      const now = new Date().toISOString();
      doc.cases.push({ id: 'case_team', title: 'Team Case', status: 'open', priority: 'normal', summary: '', owner: '', folder: '', tags: [], createdAt: now, updatedAt: now, notes: [], links: [], findings: [], custody: [], snapshots: [], tasks: [], comments: [] });
      localStorage.setItem('hugin_case_management_v1', JSON.stringify(doc));
    }
    if (typeof window.huginCaseReload === 'function') window.huginCaseReload();
    const desks = JSON.parse(localStorage.getItem('hugin_nodes_desktops_v1') || '{}');
    const activeDesk = desks.active;
    window.huginNodesApplyTeamShares([{ id: 'dc_team_conflict_test', from: 'Maya', count: 1, payload: { app: 'Hugin', type: 'nodes-desktop-case', version: 1, desktopId: activeDesk, desktopName: '', caseId: 'case_team', caseTitle: 'Team Case' } }]);
    return { activeDesk, conflicts: JSON.parse(localStorage.getItem('hugin_nodes_desktop_case_conflicts_v1') || '{}') };
  });
  await expPage.evaluate(() => window.huginNodesOpenDesktopBindings && window.huginNodesOpenDesktopBindings());
  await expPage.waitForTimeout(250);
  const conflictUi = await expPage.evaluate(() => ({ open: !!document.getElementById('nx-desktop-bindings-overlay'), keep: !!document.querySelector('[data-db-resolve="local"]'), useTeam: !!document.querySelector('[data-db-resolve="team"]'), history: document.querySelectorAll('.nx-vault-section-title').length }));
  await expPage.locator('[data-db-resolve="team"]').click();
  await expPage.waitForTimeout(550);
  const conflictResolved = await expPage.evaluate(([deskId]) => {
    const desks = JSON.parse(localStorage.getItem('hugin_nodes_desktops_v1') || '{}');
    const d = (desks.desktops || []).find((x) => x.id === deskId) || {};
    return { caseId: d.caseId, active: localStorage.getItem('od-case-active'), conflicts: Object.keys(JSON.parse(localStorage.getItem('hugin_nodes_desktop_case_conflicts_v1') || '{}')).length };
  }, [conflictSetup.activeDesk]);
  await expPage.locator('#nx-desktop-bindings-overlay [data-db-close]').first().click();
  await expPage.waitForTimeout(150);
  await expPage.locator('#nx-case-select').selectOption('case_feature');
  await expPage.waitForTimeout(320);
  check(!!conflictSetup.conflicts[conflictSetup.activeDesk] && conflictUi.open && conflictUi.keep && conflictUi.useTeam && conflictUi.history >= 3 && conflictResolved.caseId === 'case_team' && conflictResolved.active === 'case_team' && conflictResolved.conflicts === 0, 'Team desktop binding conflicts show local vs team case and resolve with Use team');

  await expPage.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
  await expPage.keyboard.press('Control+Alt+F');
  await expPage.waitForTimeout(200);
  await expPage.locator('.nx-global-search-input').fill('Bound Flow');
  await expPage.waitForTimeout(220);
  const globalWorkflow = await expPage.evaluate(() => ({ groups: Array.from(document.querySelectorAll('.nx-gs-item')).map((x) => x.innerText), filters: Array.from(document.querySelectorAll('.nx-gs-filter')).map((x) => x.textContent) }));
  await expPage.locator('.nx-global-search-input').fill('Feature Case');
  await expPage.waitForTimeout(220);
  const globalVault = await expPage.evaluate(() => Array.from(document.querySelectorAll('.nx-gs-item')).map((x) => x.innerText));
  await expPage.keyboard.press('Escape');
  await expPage.waitForTimeout(150);
  check(globalWorkflow.filters.includes('Vault') && globalWorkflow.filters.includes('Workflows') && globalWorkflow.groups.some((t) => /Case workflows/i.test(t) && /Bound Flow/i.test(t)) && globalVault.some((t) => /Case Vault/i.test(t) && /Feature Case/i.test(t)), 'Global search includes Case Vault trash/snapshots and saved workflow snapshots');

  await expPalette('Add transform: Extract JSON field');
  const batchTr2 = await expPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  if (await expPage.evaluate(() => document.body.classList.contains('nx-inspector-collapsed'))) {
    await expPage.locator('.nx-inspector-handle').click();
    await expPage.waitForTimeout(280);
  }
  await expPage.locator('#nx-tr-path-' + batchTr2).fill('$.email');
  await expPage.locator('.nx-node[data-node-id="' + batchTr2 + '"] .nx-node-input').fill('{"email":"batch2@example.com"}');
  await expPage.locator('#nx-btn-execute-' + batchTr2).click();
  await expPage.waitForTimeout(700);
  const beforeBatch = await expPage.evaluate(() => ((JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || []).find((c) => c.id === 'case_feature').findings || []).length);
  await expPage.locator('.nx-node[data-node-id="' + boundTr + '"] .nx-node-header').click();
  await expPage.locator('.nx-node[data-node-id="' + batchTr2 + '"] .nx-node-header').click({ modifiers: ['Shift'] });
  await expPage.waitForTimeout(180);
  await expPage.evaluate(([id1, id2]) => {
    const p1 = document.querySelector('.nx-node[data-node-id="' + id1 + '"] .nx-node-output-preview');
    const p2 = document.querySelector('.nx-node[data-node-id="' + id2 + '"] .nx-node-output-preview');
    const caseEl = document.querySelector('.nx-node[data-tab="case-tab"]');
    const dt = new DataTransfer();
    dt.setData('application/x-hugin-node-output', JSON.stringify({ nodeIds: [id1, id2] }));
    p1.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt }));
    caseEl.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
    caseEl.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
    p1.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true, dataTransfer: dt }));
  }, [boundTr, batchTr2]);
  await expPage.waitForTimeout(350);
  const batchUi = await expPage.evaluate(() => ({ overlay: !!document.getElementById('nx-batch-handoff-overlay'), rows: document.querySelectorAll('.nx-batch-handoff-row').length, target: !!document.getElementById('nx-batch-handoff-case') }));
  await expPage.locator('#nx-batch-handoff-send').click();
  await expPage.waitForTimeout(1600);
  const batchAfter = await expPage.evaluate(() => {
    const doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
    const c = (doc.cases || []).find((x) => x.id === 'case_feature') || {};
    const log = JSON.parse(localStorage.getItem('hugin_nodes_handoffs_v1') || '[]');
    return { findings: (c.findings || []).length, batchTags: (c.findings || []).filter((f) => (f.tags || []).includes('batch-handoff')).length, log: log.length, closed: !document.getElementById('nx-batch-handoff-overlay') };
  });
  check(batchUi.overlay && batchUi.rows === 2 && batchUi.target && batchAfter.findings >= beforeBatch + 2 && batchAfter.batchTags === 2 && batchAfter.closed && batchAfter.log >= 2, 'Dragging multiple node outputs onto the Cases node opens batch handoff and writes each finding with evidence');

  const vaultLockState = await expPage.evaluate(async () => {
    if (typeof window.huginNodesVaultLock !== 'function') return { missing: true };
    await window.huginNodesVaultLock('vault-pass-123');
    return { locked: window.huginNodesVaultLocked(), lockKey: !!localStorage.getItem('hugin_nodes_vault_lock_v1'), trashRaw: localStorage.getItem('hugin_nodes_case_trash_v1'), histRaw: localStorage.getItem('hugin_nodes_case_history_v1') };
  });
  await expPage.locator('#nx-case-vault').click();
  await expPage.waitForTimeout(260);
  const vaultLockUi = await expPage.evaluate(() => ({ overlay: !!document.getElementById('nx-case-vault-overlay'), passInput: !!document.getElementById('nx-vault-unlock-pass'), unlockBtn: !!document.getElementById('nx-vault-unlock-go'), tabs: document.querySelectorAll('.nx-case-vault-tab').length }));
  await expPage.locator('#nx-vault-unlock-pass').fill('vault-pass-123');
  await expPage.locator('#nx-vault-unlock-go').click();
  await expPage.waitForTimeout(1000);
  const vaultUnlocked = await expPage.evaluate(() => ({
    locked: window.huginNodesVaultLocked(), lockKey: !!localStorage.getItem('hugin_nodes_vault_lock_v1'),
    history: JSON.parse(localStorage.getItem('hugin_nodes_case_history_v1') || '[]').length,
    tabs: Array.from(document.querySelectorAll('.nx-case-vault-tab')).map((t) => t.textContent.trim()),
    autolock: !!document.getElementById('nx-vault-autolock'), lockBtn: !!document.querySelector('[data-vault-action="vault-lock"]')
  }));
  await expPage.locator('.nx-template-close[data-vault-action="close"]').click();
  await expPage.waitForTimeout(150);
  check(!vaultLockState.missing && vaultLockState.locked && vaultLockState.lockKey && vaultLockState.trashRaw === null && vaultLockState.histRaw === null && vaultLockUi.overlay && vaultLockUi.passInput && vaultLockUi.unlockBtn && vaultLockUi.tabs === 0 && !vaultUnlocked.locked && !vaultUnlocked.lockKey && vaultUnlocked.history > 0 && vaultUnlocked.tabs.some((t) => /Auto-snapshots/.test(t)) && vaultUnlocked.autolock && vaultUnlocked.lockBtn, 'Case Vault can be locked with its own passphrase and auto-lock, hiding encrypted trash and snapshots until unlocked');
  check(expErrors.length === 0, 'No uncaught expansion errors (' + expErrors.slice(0, 2).join(' | ') + ')');
  await expContext.close();

  /* HTTP Request and Delay utility nodes */
  const utilContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC' });
  const utilPage = await utilContext.newPage();
  const utilErrors = [];
  utilPage.on('pageerror', (e) => utilErrors.push(e.message));
  await utilPage.goto('file://' + NODES);
  await utilPage.waitForTimeout(2400);
  await utilPage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await utilPage.waitForTimeout(250);
  await utilPage.locator('[data-preload-load]').click();
  await utilPage.waitForTimeout(320);
  await utilPage.evaluate(() => {
    const realFetch = window.fetch.bind(window);
    window.fetch = function (url, opts) {
      if (String(url || '').indexOf('https://api.example.test/') === 0) {
        return Promise.resolve(new Response('{"ok":true,"value":42}', { status: 200, statusText: 'OK', headers: { 'Content-Type': 'application/json' } }));
      }
      return realFetch(url, opts);
    };
  });
  const utilPalette = async (q) => {
    await utilPage.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
    await utilPage.keyboard.press('Control+k');
    await utilPage.waitForTimeout(130);
    await utilPage.locator('.nx-cmd-input').fill(q);
    await utilPage.waitForTimeout(100);
    await utilPage.locator('.nx-cmd-input').press('Enter');
    await utilPage.waitForTimeout(350);
  };
  const openUtilInspector = async () => {
    if (await utilPage.evaluate(() => document.body.classList.contains('nx-inspector-collapsed'))) {
      await utilPage.locator('.nx-inspector-handle').click();
      await utilPage.waitForTimeout(220);
    }
  };
  await utilPalette('Add HTTP request node');
  await openUtilInspector();
  const httpNodeId = await utilPage.locator('.nx-node[data-tab="http-tab"]').first().getAttribute('data-node-id');
  const httpPanel = await utilPage.evaluate((id) => ({
    panel: !!document.querySelector('#nx-http-url-' + id),
    method: (document.querySelector('#nx-http-method-' + id) || {}).value || '',
    send: !!document.querySelector('#nx-http-send-' + id)
  }), httpNodeId);
  await utilPage.locator('#nx-http-url-' + httpNodeId).fill('https://api.example.test/data');
  await utilPage.locator('#nx-http-send-' + httpNodeId).click();
  await utilPage.waitForFunction((id) => {
    const label = document.querySelector('.nx-node[data-node-id="' + id + '"] .nx-node-status-label');
    const prev = document.querySelector('.nx-node[data-node-id="' + id + '"] .nx-node-output-preview');
    return !!(label && /HTTP 200/.test(label.textContent || '') && prev && /"value":42/.test(prev.textContent || ''));
  }, httpNodeId, { timeout: 6000 });
  await utilPage.waitForTimeout(300);
  const httpResult = await utilPage.evaluate((id) => {
    const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}');
    const n = (g.nodes || []).find((x) => x.id === id);
    const el = document.querySelector('.nx-node[data-node-id="' + id + '"]');
    return {
      output: n && n.data ? n.data.output || '' : '',
      status: n && n.data ? n.data.httpStatus : 0,
      savedUrl: n && n.data && n.data.http ? n.data.http.url : '',
      label: el ? ((el.querySelector('.nx-node-status-label') || {}).textContent || '') : '',
      runStatus: n && n.data && n.data.runs && n.data.runs[0] ? n.data.runs[0].status : ''
    };
  }, httpNodeId);
  check(httpPanel.panel && httpPanel.method === 'GET' && httpPanel.send, 'HTTP Request node opens a modern request panel with method, URL, headers, body and timeout');
  check(httpResult.output.indexOf('"value":42') >= 0 && httpResult.status === 200 && /HTTP 200/.test(httpResult.label) && httpResult.savedUrl === 'https://api.example.test/data' && httpResult.runStatus === 'complete', 'HTTP Request node sends the request on explicit execution and passes the response downstream');

  await utilPalette('Add delay node');
  await openUtilInspector();
  const delayNodeId = await utilPage.locator('.nx-node[data-tab="delay-tab"]').first().getAttribute('data-node-id');
  await utilPage.locator('#nx-delay-sec-' + delayNodeId).fill('0.15');
  await utilPage.locator('#nx-delay-sec-' + delayNodeId).blur();
  await utilPage.waitForTimeout(120);
  await utilPage.locator('.nx-node[data-node-id="' + delayNodeId + '"] .nx-node-input').fill('delayed-value');
  await utilPage.locator('.nx-node[data-node-id="' + delayNodeId + '"] .nx-node-run').click();
  await utilPage.waitForFunction((id) => {
    const el = document.querySelector('.nx-node[data-node-id="' + id + '"]');
    const label = el ? el.querySelector('.nx-node-status-label') : null;
    const prev = el ? el.querySelector('.nx-node-output-preview') : null;
    return !!(label && /Complete/.test(label.textContent || '') && prev && /delayed-value/.test(prev.textContent || ''));
  }, delayNodeId, { timeout: 6000 });
  await utilPage.waitForTimeout(250);
  const delayResult = await utilPage.evaluate((id) => {
    const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}');
    const n = (g.nodes || []).find((x) => x.id === id);
    const el = document.querySelector('.nx-node[data-node-id="' + id + '"]');
    return {
      output: n && n.data ? n.data.output || '' : '',
      seconds: n && n.data ? n.data.delaySeconds : 0,
      duration: n && n.data && n.data.runs && n.data.runs[0] ? Number(n.data.runs[0].durationMs || 0) : 0,
      status: n && n.data && n.data.runs && n.data.runs[0] ? n.data.runs[0].status : '',
      label: el ? ((el.querySelector('.nx-node-status-label') || {}).textContent || '') : ''
    };
  }, delayNodeId);
  check(delayResult.output === 'delayed-value' && delayResult.seconds === 0.15 && delayResult.duration >= 100 && delayResult.status === 'complete' && /Complete/.test(delayResult.label), 'Delay node waits before passing pipeline input downstream and saves its delay setting');
  check(utilErrors.length === 0, 'No uncaught HTTP or Delay node errors (' + utilErrors.slice(0, 2).join(' | ') + ')');
  await utilContext.close();

  /* Advanced node-system feature pack */
  const featContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC' });
  const featPage = await featContext.newPage();
  const featErrors = [];
  featPage.on('pageerror', (e) => featErrors.push(e.message));
  await featPage.goto('file://' + NODES);
  await featPage.waitForTimeout(2400);
  await featPage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await featPage.waitForTimeout(200);
  await featPage.locator('[data-preload-load]').click();
  await featPage.waitForTimeout(300);
  const paletteAction = async (query) => {
    await featPage.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
    await featPage.keyboard.press('Control+k');
    await featPage.waitForTimeout(160);
    await featPage.locator('.nx-cmd-input').fill(query);
    await featPage.waitForTimeout(100);
    await featPage.locator('.nx-cmd-input').press('Enter');
    await featPage.waitForTimeout(300);
  };

  /* Tags, note and search */
  const featNodeId = await featPage.locator('.nx-node').first().getAttribute('data-node-id');
  await featPage.locator('.nx-node').first().locator('.nx-node-header').click();
  await featPage.waitForTimeout(350);
  if (await featPage.evaluate(() => document.body.classList.contains('nx-inspector-collapsed'))) {
    await featPage.locator('.nx-inspector-handle').click();
    await featPage.waitForTimeout(650);
  }
  await featPage.locator('details[data-section="meta"] > summary').click();
  await featPage.waitForTimeout(100);
  await featPage.locator('#nx-insp-tags-' + featNodeId).fill('verified, watch');
  await featPage.locator('#nx-insp-note-' + featNodeId).fill('local investigation note');
  await featPage.waitForTimeout(200);
  const tagsInfo = await featPage.evaluate((id) => ({
    tags: Array.from(document.querySelectorAll('.nx-node[data-node-id="' + id + '"] .nx-node-tag')).map((e) => e.textContent),
    note: !!document.querySelector('.nx-node[data-node-id="' + id + '"] .nx-node-note-mark')
  }), featNodeId);
  check(tagsInfo.tags.length === 2 && tagsInfo.tags.indexOf('verified') >= 0 && tagsInfo.note, 'Nodes support visible tags and note markers');
  await featPage.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
  await featPage.keyboard.press('Control+f');
  await featPage.waitForTimeout(160);
  await featPage.locator('.nx-find-input').fill('verified');
  await featPage.waitForTimeout(120);
  const tagFinder = await featPage.evaluate(() => Array.from(document.querySelectorAll('.nx-find-item')).map((e) => (e.querySelector('.nx-find-name') || {}).textContent || ''));
  check(tagFinder.length >= 1, 'Ctrl+F node finder searches node tags and notes');
  await featPage.keyboard.press('Escape');
  await featPage.waitForTimeout(120);

  /* Bypass / passthrough toggle */
  await featPage.locator('#nx-btn-bypass-' + featNodeId).click();
  await featPage.waitForTimeout(200);
  const bypassOn = await featPage.evaluate((id) => !!document.querySelector('.nx-node[data-node-id="' + id + '"].nx-node-bypassed'), featNodeId);
  await featPage.locator('.nx-node[data-node-id="' + featNodeId + '"] .nx-node-header').dblclick();
  await featPage.waitForTimeout(900);
  const bypassRun = await featPage.evaluate((id) => ({
    status: (document.querySelector('.nx-node[data-node-id="' + id + '"] .nx-node-status-label') || {}).textContent || '',
    history: (document.querySelector('.nx-run-history .nx-run-item') || {}).textContent || ''
  }), featNodeId);
  check(bypassOn && /Bypassed/i.test(bypassRun.status) && /bypassed/i.test(bypassRun.history), 'Bypassing a node skips execution with passthrough and logs it');
  await featPage.locator('#nx-btn-bypass-' + featNodeId).click();
  await featPage.waitForTimeout(160);
  const bypassOff = await featPage.evaluate((id) => !document.querySelector('.nx-node[data-node-id="' + id + '"].nx-node-bypassed'), featNodeId);
  check(bypassOff, 'A bypassed node can be enabled again from the inspector');

  /* Add a third node, then bulk align/distribute/group */
  await featPage.locator('.nx-add-btn').click();
  await featPage.waitForTimeout(100);
  await featPage.locator('.nx-context-menu-item[data-tab-id="geo-tab"]').click();
  await featPage.waitForTimeout(300);
  await featPage.locator('.nx-node').nth(0).locator('.nx-node-header').click();
  await featPage.locator('.nx-node').nth(1).locator('.nx-node-header').click({ modifiers: ['Shift'] });
  await featPage.locator('.nx-node').nth(2).locator('.nx-node-header').click({ modifiers: ['Shift'] });
  await featPage.waitForTimeout(150);
  const multiSelected = await featPage.evaluate(() => document.querySelectorAll('.nx-node.selected').length);
  check(multiSelected === 3, 'Multi-select includes three nodes for bulk actions');
  await paletteAction('Distribute selected horizontally');
  const distInfo = await featPage.evaluate(() => Array.from(document.querySelectorAll('.nx-node.selected')).map((n) => parseFloat(n.style.left)).sort((a, b) => a - b));
  check(distInfo.length === 3 && Math.abs((distInfo[1] - distInfo[0]) - (distInfo[2] - distInfo[1])) <= 2, 'Distribute horizontally spaces selected nodes evenly');
  await paletteAction('Align selected top');
  const alignInfo = await featPage.evaluate(() => Array.from(document.querySelectorAll('.nx-node.selected')).map((n) => n.style.top));
  check(alignInfo.length === 3 && new Set(alignInfo).size === 1, 'Align selected top aligns node rows');

  /* Group frame: create, collapse, drag, rename */
  await paletteAction('Group selected nodes');
  const groupInfo = await featPage.evaluate(() => {
    const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}').groups || [];
    return { frames: document.querySelectorAll('.nx-group-frame').length, count: g.length, name: g[0] ? g[0].name : '', members: g[0] ? g[0].nodeIds.length : 0 };
  });
  check(groupInfo.frames === 1 && groupInfo.count === 1 && groupInfo.name === 'Group 1' && groupInfo.members === 3, 'Selected nodes can be grouped into a movable frame');
  await featPage.locator('[data-group-collapse]').click();
  await featPage.waitForTimeout(200);
  const collapsedInfo = await featPage.evaluate(() => ({
    hidden: document.querySelectorAll('.nx-node.nx-group-hidden').length,
    collapsed: !!document.querySelector('.nx-group-frame.collapsed')
  }));
  check(collapsedInfo.hidden === 3 && collapsedInfo.collapsed, 'Groups can collapse to hide their member nodes');
  await featPage.locator('[data-group-collapse]').click();
  await featPage.waitForTimeout(200);
  const expandedInfo = await featPage.evaluate(() => document.querySelectorAll('.nx-node.nx-group-hidden').length);
  check(expandedInfo === 0, 'Groups can expand to restore member nodes');
  const groupHeaderBox = await featPage.locator('.nx-group-header').boundingBox();
  const beforeDragPos = await featPage.evaluate(() => Array.from(document.querySelectorAll('.nx-node.selected')).map((n) => ({ x: parseFloat(n.style.left), y: parseFloat(n.style.top) })));
  await featPage.mouse.move(groupHeaderBox.x + groupHeaderBox.width / 2, groupHeaderBox.y + groupHeaderBox.height / 2);
  await featPage.mouse.down();
  await featPage.mouse.move(groupHeaderBox.x + groupHeaderBox.width / 2 - 90, groupHeaderBox.y + groupHeaderBox.height / 2 + 180, { steps: 10 });
  await featPage.mouse.up();
  await featPage.waitForTimeout(350);
  const afterDragPos = await featPage.evaluate(() => Array.from(document.querySelectorAll('.nx-node.selected')).map((n) => ({ x: parseFloat(n.style.left), y: parseFloat(n.style.top) })));
  check(beforeDragPos.length === 3 && afterDragPos.length === 3 && Math.abs((beforeDragPos[0].x - afterDragPos[0].x) - 90) <= 6 && Math.abs((afterDragPos[0].y - beforeDragPos[0].y) - 180) <= 6, 'Dragging a group moves all member nodes together');
  await featPage.locator('[data-group-menu]').click();
  await featPage.waitForTimeout(140);
  const groupMenuLabels = await featPage.evaluate(() => Array.from(document.querySelectorAll('.nx-group-menu .nx-conn-menu-label')).map((e) => e.textContent));
  check(groupMenuLabels.indexOf('Rename group') >= 0 && groupMenuLabels.indexOf('Ungroup') >= 0 && groupMenuLabels.indexOf('Delete group & nodes') >= 0, 'Group menu exposes rename, ungroup and delete');
  await featPage.locator('[data-group-menu-action="rename"]').click();
  await featPage.waitForTimeout(120);
  await featPage.locator('.nx-prompt-input').fill('Investigation Cluster');
  await featPage.locator('[data-prompt-ok]').click();
  await featPage.waitForTimeout(250);
  const groupRenamed = await featPage.evaluate(() => (document.querySelector('.nx-group-name') || {}).textContent || '');
  check(groupRenamed === 'Investigation Cluster', 'Groups can be renamed from their menu');

  /* Custom workflow template save + use + dialog import */
  await paletteAction('Save selection as template');
  await featPage.waitForTimeout(160);
  await featPage.locator('#nx-template-name-input').fill('Cluster Flow');
  await featPage.locator('[data-template-save]').click();
  await featPage.waitForTimeout(200);
  const templateSaved = await featPage.evaluate(() => JSON.parse(localStorage.getItem('hugin_nodes_templates_v1') || '[]'));
  check(templateSaved.length === 1 && templateSaved[0].name === 'Cluster Flow' && templateSaved[0].nodes.length === 3 && templateSaved[0].connections !== undefined, 'Selected nodes are saved as a reusable workflow template');
  await featPage.locator('.nx-template-close').click();
  await featPage.waitForTimeout(120);
  await featPage.locator('.nx-add-btn').click();
  await featPage.waitForTimeout(120);
  const customInMenu = await featPage.evaluate(() => Array.from(document.querySelectorAll('.nx-custom-template .nx-context-menu-name')).map((e) => e.textContent));
  check(customInMenu.indexOf('Cluster Flow') >= 0, 'Custom workflow templates appear in Add anything flows');
  await featPage.keyboard.press('Escape');
  await featPage.waitForTimeout(100);
  const beforeTplInsert = await featPage.locator('.nx-node').count();
  await paletteAction('Add custom template: Cluster Flow');
  const afterTplInsert = await featPage.locator('.nx-node').count();
  check(afterTplInsert === beforeTplInsert + 3, 'Custom workflow template inserts its nodes and links on the canvas');
  await paletteAction('Manage workflow templates');
  await featPage.waitForTimeout(120);
  const tempImportPath = '/tmp/opencode/hugin-import-template.json';
  fs.writeFileSync(tempImportPath, JSON.stringify({ app: 'Hugin', type: 'nodes-templates', templates: [{ name: 'Imported Flow', nodes: [{ id: 't-0', tab: 'geo-tab', x: 0, y: 0, data: {} }, { id: 't-1', tab: 'case-tab', x: 300, y: 0, data: {} }], connections: [{ fromNode: 't-0', fromPort: 'output', toNode: 't-1', toPort: 'input' }] }] }));
  await featPage.locator('#nx-template-file').setInputFiles(tempImportPath);
  await featPage.waitForTimeout(350);
  const templateImported = await featPage.evaluate(() => JSON.parse(localStorage.getItem('hugin_nodes_templates_v1') || '[]').map((t) => t.name));
  check(templateImported.indexOf('Imported Flow') >= 0 && templateImported.indexOf('Cluster Flow') >= 0, 'Workflow templates can be imported from JSON');
  await featPage.locator('.nx-template-close').click();
  await featPage.waitForTimeout(120);

  /* Pinned palette commands */
  await featPage.keyboard.press('Control+k');
  await featPage.waitForTimeout(160);
  const firstCmdLabel = await featPage.locator('.nx-cmd-item .nx-cmd-label').first().textContent();
  await featPage.locator('.nx-cmd-pin').first().click();
  await featPage.waitForTimeout(160);
  const pinnedInfo = await featPage.evaluate(() => ({
    pinned: JSON.parse(localStorage.getItem('hugin_nodes_cmd_pinned_v1') || '[]'),
    section: (document.querySelector('.nx-cmd-section') || {}).textContent || '',
    first: (document.querySelector('.nx-cmd-item .nx-cmd-label') || {}).textContent || ''
  }));
  check(pinnedInfo.pinned.indexOf(firstCmdLabel) >= 0 && pinnedInfo.section === 'Pinned' && pinnedInfo.first === firstCmdLabel, 'Command palette commands can be pinned to the top');
  await featPage.locator('.nx-cmd-pin').first().click();
  await featPage.waitForTimeout(120);
  await featPage.keyboard.press('Escape');
  await featPage.waitForTimeout(100);

  /* Graph SVG export helper and workflow/retry palette commands */
  const graphExportInfo = await featPage.evaluate(() => ({
    svg: window.huginNodesBuildGraphSvg ? window.huginNodesBuildGraphSvg() : '',
    exportFn: typeof window.huginNodesExportTemplates
  }));
  check(typeof graphExportInfo.svg === 'string' && graphExportInfo.svg.indexOf('<svg') >= 0 && /Generator/.test(graphExportInfo.svg) && /<rect/.test(graphExportInfo.svg) && graphExportInfo.exportFn === 'function', 'Graph can be exported as SVG/PNG and templates as JSON');
  await paletteAction('Retry failed nodes');
  await featPage.keyboard.press('Control+k');
  await featPage.waitForTimeout(140);
  await featPage.locator('.nx-cmd-input').fill('Show last workflow run');
  await featPage.waitForTimeout(100);
  const workflowCmd = await featPage.evaluate(() => (document.querySelector('.nx-cmd-item .nx-cmd-label') || {}).textContent || '');
  check(/Show last workflow run/.test(workflowCmd), 'Workflow retry and last-run commands are available in the palette');
  await featPage.keyboard.press('Escape');
  await featPage.waitForTimeout(100);

  /* Delete a group and its nodes from the group menu */
  await featPage.locator('[data-group-menu]').first().click();
  await featPage.waitForTimeout(120);
  await featPage.locator('[data-group-menu-action="delete"]').click();
  await featPage.waitForTimeout(300);
  const groupDeleted = await featPage.evaluate(() => ({
    frames: document.querySelectorAll('.nx-group-frame').length,
    groups: (JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}').groups || []).length
  }));
  check(groupDeleted.frames === 0 && groupDeleted.groups === 0, 'Deleting a group removes its frame and member nodes');
  check(featErrors.length === 0, 'No uncaught feature-pack page errors (' + featErrors.slice(0, 2).join(' | ') + ')');
  await featContext.close();

  /* Advanced node-system pack: checkpoints, lineage, triggers, sticky notes, focus, presets, output, workflow, collab */
  const advContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC', permissions: ['clipboard-read', 'clipboard-write'] });
  const advPage = await advContext.newPage();
  const advErrors = [];
  advPage.on('pageerror', (e) => advErrors.push(e.message));
  await advPage.goto('file://' + NODES);
  await advPage.waitForTimeout(2400);
  await advPage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await advPage.waitForTimeout(200);
  await advPage.locator('[data-preload-load]').click();
  await advPage.waitForTimeout(300);
  const advPalette = async (query) => {
    await advPage.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
    await advPage.keyboard.press('Control+k');
    await advPage.waitForTimeout(150);
    await advPage.locator('.nx-cmd-input').fill(query);
    await advPage.waitForTimeout(100);
    await advPage.locator('.nx-cmd-input').press('Enter');
    await advPage.waitForTimeout(260);
  };

  await advPalette('Add sticky note');
  const advStickyCount = await advPage.locator('.nx-sticky-note').count();
  await advPage.locator('.nx-sticky-note').first().dblclick();
  await advPage.waitForTimeout(130);
  await advPage.locator('.nx-prompt-input').fill('Evidence reminder');
  await advPage.locator('.nx-prompt-input').press('Enter');
  await advPage.waitForTimeout(200);
  const advStickyText = await advPage.locator('.nx-sticky-text').first().textContent();
  check(advStickyCount === 1 && advStickyText === 'Evidence reminder', 'Sticky notes can be added to the canvas and edited by double-click');
  const stickyBox = await advPage.locator('.nx-sticky-note').first().boundingBox();
  const stickyPosBefore = await advPage.locator('.nx-sticky-note').first().evaluate((el) => el.style.left + '|' + el.style.top);
  await advPage.mouse.move(stickyBox.x + 60, stickyBox.y + 50);
  await advPage.mouse.down();
  await advPage.mouse.move(stickyBox.x + 130, stickyBox.y + 100, { steps: 8 });
  await advPage.mouse.up();
  await advPage.waitForTimeout(300);
  const stickyPosAfter = await advPage.locator('.nx-sticky-note').first().evaluate((el) => el.style.left + '|' + el.style.top);
  check(stickyPosBefore !== stickyPosAfter, 'Sticky notes can be dragged freely on the canvas');

  await advPalette('Save graph checkpoint');
  await advPage.locator('#nx-checkpoint-name-input').fill('Before further edits');
  await advPage.locator('[data-checkpoint-save]').click();
  await advPage.waitForTimeout(220);
  const advCheckpointCount = await advPage.evaluate(() => {
    const list = document.querySelectorAll('#nx-checkpoint-list .nx-template-row').length;
    const saved = JSON.parse(localStorage.getItem('hugin_nodes_checkpoints_v1') || '[]');
    return { list, saved: saved.length, name: saved[0] ? saved[0].name : '', nodes: saved[0] && saved[0].graph ? saved[0].graph.nodes.length : 0 };
  });
  check(advCheckpointCount.list === 1 && advCheckpointCount.saved === 1 && advCheckpointCount.name === 'Before further edits' && advCheckpointCount.nodes === 2, 'Graph checkpoints save and list the whole node network');
  await advPage.locator('.nx-template-close').click();
  await advPage.waitForTimeout(120);

  const advNodeId = await advPage.locator('.nx-node').first().getAttribute('data-node-id');
  await advPage.locator('.nx-node').first().locator('.nx-node-header').click();
  await advPage.waitForTimeout(350);
  if (await advPage.evaluate(() => document.body.classList.contains('nx-inspector-collapsed'))) {
    await advPage.locator('.nx-inspector-handle').click();
    await advPage.waitForTimeout(300);
  }
  await advPage.evaluate(() => { document.querySelectorAll('.nx-inspector details').forEach((d) => { d.open = true; }); });
  await advPage.waitForTimeout(150);
  await advPage.locator('#nx-insp-trigger-type-' + advNodeId).selectOption('interval');
  await advPage.locator('#nx-insp-trigger-sec-' + advNodeId).fill('15');
  await advPage.locator('#nx-insp-trigger-sec-' + advNodeId).dispatchEvent('change');
  await advPage.waitForTimeout(400);
  const advTrigger = await advPage.evaluate(() => {
    const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}');
    const n = (g.nodes || [])[0];
    return n && n.data ? n.data.trigger : null;
  });
  check(advTrigger && advTrigger.type === 'interval' && advTrigger.seconds === 15, 'Nodes can store trigger automation settings');

  await advPage.locator('#nx-comment-input-' + advNodeId).fill('Team comment test');
  await advPage.locator('#nx-comment-add-' + advNodeId).click();
  await advPage.waitForTimeout(200);
  const advComment = await advPage.evaluate((id) => ({
    count: document.querySelectorAll('#nx-comment-list-' + id + ' .nx-comment-item').length,
    badge: !!document.querySelector('.nx-node[data-node-id="' + id + '"] .nx-node-comment-mark'),
    saved: ((JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}').nodes || [])[0] || {}).data ? true : false
  }), advNodeId);
  check(advComment.count === 1 && advComment.badge && advComment.saved, 'Nodes support team comments and show a comment badge');

  await advPage.locator('#nx-btn-lock-' + advNodeId).click();
  await advPage.waitForTimeout(250);
  const advLockBefore = await advPage.locator('.nx-node[data-node-id="' + advNodeId + '"]').evaluate((el) => el.style.left + '|' + el.style.top);
  const advLockBox = await advPage.locator('.nx-node[data-node-id="' + advNodeId + '"] .nx-node-header').boundingBox();
  await advPage.mouse.move(advLockBox.x + 60, advLockBox.y + 12);
  await advPage.mouse.down();
  await advPage.mouse.move(advLockBox.x + 160, advLockBox.y + 120, { steps: 8 });
  await advPage.mouse.up();
  await advPage.waitForTimeout(250);
  const advLockAfter = await advPage.locator('.nx-node[data-node-id="' + advNodeId + '"]').evaluate((el) => el.style.left + '|' + el.style.top);
  const advLocked = await advPage.locator('.nx-node[data-node-id="' + advNodeId + '"]').evaluate((el) => el.classList.contains('nx-node-locked'));
  check(advLocked && advLockBefore === advLockAfter, 'Locked nodes cannot be dragged');
  await advPage.locator('#nx-btn-lock-' + advNodeId).click();
  await advPage.waitForTimeout(220);
  await advPage.evaluate(() => { document.querySelectorAll('.nx-inspector details').forEach((d) => { d.open = true; }); });
  await advPage.waitForTimeout(120);

  await advPage.locator('#nx-btn-variant-' + advNodeId).click();
  await advPage.waitForTimeout(130);
  await advPage.locator('.nx-prompt-input').fill('First node preset');
  await advPage.locator('.nx-prompt-input').press('Enter');
  await advPage.waitForTimeout(220);
  const advVariants = await advPage.evaluate(() => JSON.parse(localStorage.getItem('hugin_nodes_variants_v1') || '[]'));
  check(advVariants.length === 1 && advVariants[0].name === 'First node preset' && advVariants[0].tab === 'generator-tab', 'Nodes can be saved as reusable presets');
  await advPalette('Manage node presets');
  const advPresetRows = await advPage.locator('#nx-variant-list .nx-template-row').count();
  const advNodesBeforePreset = await advPage.locator('.nx-node').count();
  await advPage.locator('[data-variant-use]').first().click();
  await advPage.waitForTimeout(300);
  const advNodesAfterPreset = await advPage.locator('.nx-node').count();
  check(advPresetRows === 1 && advNodesAfterPreset === advNodesBeforePreset + 1, 'Node presets can be inserted from the preset manager');

  await advPalette('Share selection with team');
  const advShared = await advPage.evaluate(() => JSON.parse(localStorage.getItem('hugin_nodes_shared_v1') || '[]'));
  check(advShared.length === 1 && advShared[0].count === 1 && advShared[0].payload.nodes.length === 1, 'Selected nodes can be shared as a team payload');

  await advPalette('Show lineage for selected node');
  const advLineagePanel = await advPage.locator('.nx-lineage-panel').count();
  const advLineageFocus = await advPage.locator('.nx-node.nx-lineage-focus').count();
  check(advLineagePanel === 1 && advLineageFocus === 1, 'Data lineage shows upstream and downstream for the selected node');
  await advPage.locator('.nx-lineage-close').click();
  await advPage.waitForTimeout(120);

  await advPalette('Inspect selected node output');
  const advOutputPanel = await advPage.locator('.nx-output-overlay').count();
  check(advOutputPanel === 1, 'Output inspector opens for the selected node');
  await advPage.locator('.nx-output-overlay .nx-template-close').click();
  await advPage.waitForTimeout(120);

  await advPalette('Open workflow run panel');
  const advRunPanel = await advPage.locator('.nx-wfrun-overlay').count();
  check(advRunPanel === 1, 'Workflow run panel opens with local run history');
  await advPage.locator('.nx-wfrun-overlay .nx-template-close').click();
  await advPage.waitForTimeout(120);

  await advPalette('Focus selected chain');
  const advFocusHit = await advPage.locator('.nx-node.nx-focus-hit').count();
  check(advFocusHit >= 1, 'Focus chain filters the canvas to upstream and downstream nodes');
  await advPalette('Clear focus filter');
  const advFocusAfter = await advPage.locator('.nx-node.nx-dimmed').count();
  check(advFocusAfter === 0, 'Focus filter can be cleared');

  const advNodeTotal = await advPage.locator('.nx-node').count();
  await advPage.evaluate(() => {
    const wrap = document.querySelector('.nx-canvas-wrap');
    const dt = new DataTransfer();
    dt.setData('text/plain', 'https://example.com/dropped');
    wrap.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, clientX: 700, clientY: 450, dataTransfer: dt }));
  });
  await advPage.waitForTimeout(350);
  const advDropped = await advPage.evaluate(() => Array.from(document.querySelectorAll('.nx-node')).some((e) => /Dropped/.test(e.textContent)));
  const advNodeTotalAfterDrop = await advPage.locator('.nx-node').count();
  check(advDropped && advNodeTotalAfterDrop === advNodeTotal + 1, 'Dropped text and URLs become connected-workflow-ready nodes');

  await advPalette('Manage graph checkpoints');
  await advPage.locator('[data-checkpoint-restore]').first().click();
  await advPage.waitForTimeout(350);
  const advRestored = await advPage.evaluate(() => ({
    nodes: document.querySelectorAll('.nx-node').length,
    sticky: document.querySelectorAll('.nx-sticky-note').length,
    text: (document.querySelector('.nx-sticky-text') || {}).textContent || ''
  }));
  check(advRestored.nodes === 2 && advRestored.sticky === 1 && advRestored.text === 'Evidence reminder', 'Restoring a graph checkpoint replaces the current network with the saved one');
  await advPage.locator('.nx-checkpoint-overlay .nx-template-close').click();
  await advPage.waitForTimeout(120);

  check(advErrors.length === 0, 'No uncaught advanced node-system errors (' + advErrors.slice(0, 2).join(' | ') + ')');
  await advContext.close();

  /* Logic, graph health, checkpoint diff, dry-run, trigger dashboard and subworkflows */
  const flowContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC' });
  const flowPage = await flowContext.newPage();
  const flowErrors = [];
  flowPage.on('pageerror', (e) => flowErrors.push(e.message));
  await flowPage.goto('file://' + NODES);
  await flowPage.waitForTimeout(2400);
  await flowPage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await flowPage.waitForTimeout(200);
  await flowPage.locator('[data-preload-load]').click();
  await flowPage.waitForTimeout(300);
  const flowPalette = async (query) => {
    await flowPage.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
    await flowPage.keyboard.press('Control+k');
    await flowPage.waitForTimeout(150);
    await flowPage.locator('.nx-cmd-input').fill(query);
    await flowPage.waitForTimeout(100);
    await flowPage.locator('.nx-cmd-input').press('Enter');
    await flowPage.waitForTimeout(280);
  };
  const graphNode = (id) => flowPage.evaluate((nid) => {
    const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}');
    const n = (g.nodes || []).find((x) => x.id === nid);
    return n && n.data ? n.data : null;
  }, id);

  /* IF logic node + branch routing */
  await flowPalette('Add logic node: IF condition');
  const ifId = await flowPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  await flowPage.locator('#nx-logic-op-' + ifId).selectOption('equals');
  await flowPage.locator('#nx-logic-value-' + ifId).fill('yes');
  await flowPage.locator('.nx-node[data-node-id="' + ifId + '"] .nx-node-input').fill('yes');
  await flowPage.locator('#nx-btn-execute-' + ifId).click();
  await flowPage.waitForTimeout(350);
  const ifTrue = await graphNode(ifId);
  const ifTrueStatus = await flowPage.locator('.nx-node[data-node-id="' + ifId + '"] .nx-node-status-label').textContent();
  await flowPage.locator('.nx-node[data-node-id="' + ifId + '"] .nx-node-input').fill('no');
  await flowPage.locator('#nx-btn-execute-' + ifId).click();
  await flowPage.waitForTimeout(350);
  const ifFalse = await graphNode(ifId);
  check(ifTrue && ifTrue.output === 'yes' && ifTrue.branch === 'output' && ifTrueStatus === 'True' && ifFalse && ifFalse.output === 'no' && ifFalse.branch === 'output:1', 'IF logic node routes input to True and False output branches');

  await flowPalette('Add Quick Tools');
  const toolTargetId = await flowPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  await flowPage.evaluate(() => { const f = document.querySelector('.nx-fit-view'); if (f) f.click(); });
  await flowPage.waitForTimeout(200);
  const ifOutBox = await flowPage.locator('.nx-node[data-node-id="' + ifId + '"] .nx-port.output').boundingBox();
  const targetInBox = await flowPage.locator('.nx-node[data-node-id="' + toolTargetId + '"] .nx-port.input').boundingBox();
  await flowPage.mouse.move(ifOutBox.x + ifOutBox.width / 2, ifOutBox.y + ifOutBox.height / 2);
  await flowPage.mouse.down();
  await flowPage.mouse.move(targetInBox.x + targetInBox.width / 2, targetInBox.y + targetInBox.height / 2, { steps: 12 });
  await flowPage.mouse.up();
  await flowPage.waitForTimeout(280);
  await flowPage.locator('.nx-node[data-node-id="' + ifId + '"] .nx-node-input').fill('yes');
  await flowPage.locator('.nx-node[data-node-id="' + ifId + '"] .nx-node-run').click();
  await flowPage.waitForTimeout(320);
  const branchTargetYes = await flowPage.locator('.nx-node[data-node-id="' + toolTargetId + '"] .nx-node-input').inputValue();
  await flowPage.locator('.nx-node[data-node-id="' + ifId + '"] .nx-node-input').fill('no');
  await flowPage.locator('.nx-node[data-node-id="' + ifId + '"] .nx-node-run').click();
  await flowPage.waitForTimeout(320);
  const branchTargetNo = await flowPage.locator('.nx-node[data-node-id="' + toolTargetId + '"] .nx-node-input').inputValue();
  check(branchTargetYes === 'yes' && branchTargetNo === '', 'IF branch output propagates only from the chosen output port to downstream nodes');

  /* Switch, Filter and Merge logic nodes */
  await flowPalette('Add logic node: Switch case');
  const switchId = await flowPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  await flowPage.locator('#nx-logic-caseval-' + switchId + '-0').fill('alpha');
  await flowPage.locator('.nx-node[data-node-id="' + switchId + '"] .nx-node-input').fill('alpha');
  await flowPage.locator('#nx-btn-execute-' + switchId).click();
  await flowPage.waitForTimeout(320);
  const swA = await graphNode(switchId);
  const swAStatus = await flowPage.locator('.nx-node[data-node-id="' + switchId + '"] .nx-node-status-label').textContent();
  await flowPage.locator('.nx-node[data-node-id="' + switchId + '"] .nx-node-input').fill('beta');
  await flowPage.locator('#nx-btn-execute-' + switchId).click();
  await flowPage.waitForTimeout(320);
  const swB = await graphNode(switchId);
  check(swA && swA.branch === 'output' && swAStatus === 'Case 1' && swB && swB.branch === 'output:3', 'Switch logic node routes matching cases and falls back to Default');
  await flowPalette('Add logic node: Filter');
  const filterId = await flowPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  await flowPage.locator('#nx-logic-op-' + filterId).selectOption('contains');
  await flowPage.locator('#nx-logic-value-' + filterId).fill('keep');
  await flowPage.locator('.nx-node[data-node-id="' + filterId + '"] .nx-node-input').fill('please keep this');
  await flowPage.locator('#nx-btn-execute-' + filterId).click();
  await flowPage.waitForTimeout(320);
  const filterPass = await graphNode(filterId);
  await flowPage.locator('.nx-node[data-node-id="' + filterId + '"] .nx-node-input').fill('drop this');
  await flowPage.locator('#nx-btn-execute-' + filterId).click();
  await flowPage.waitForTimeout(320);
  const filterBlock = await graphNode(filterId);
  check(filterPass && filterPass.output === 'please keep this' && filterBlock && filterBlock.output === '', 'Filter logic node passes matches and blocks non-matching input');
  await flowPalette('Add logic node: Merge');
  const mergeId = await flowPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  await flowPage.locator('#nx-logic-mode-' + mergeId).selectOption('comma');
  await flowPage.locator('.nx-node[data-node-id="' + mergeId + '"] .nx-node-input').fill('one');
  await flowPage.locator('#nx-btn-execute-' + mergeId).click();
  await flowPage.waitForTimeout(320);
  const mergeData = await graphNode(mergeId);
  check(mergeData && mergeData.output === 'one' && mergeData.logic && mergeData.logic.mode === 'comma', 'Merge logic node stores its merge mode and combines input');

  /* Graph health lint panel */
  await flowPalette('Add logic node: IF condition');
  const incompleteIfId = await flowPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  const healthIssues = await flowPage.evaluate(() => window.huginNodesAnalyzeHealth ? window.huginNodesAnalyzeHealth() : []);
  const logicIssueFound = healthIssues.some((it) => it.type === 'logic-config');
  await flowPalette('Check graph health');
  const healthPanel = await flowPage.locator('.nx-health-overlay').count();
  const healthRows = await flowPage.locator('.nx-health-row').count();
  const healthPills = await flowPage.locator('.nx-health-pill').count();
  check(healthPanel === 1 && healthRows >= 1 && healthPills === 3 && logicIssueFound, 'Graph health lints missing logic values and opens the health panel');
  await flowPage.locator('.nx-health-overlay .nx-template-close').click();
  await flowPage.waitForTimeout(100);
  void incompleteIfId;

  /* Dry-run sandbox */
  const beforeDryOutput = await graphNode(ifId);
  await flowPalette('Dry run whole workflow');
  const dryPanel = await flowPage.locator('.nx-dryrun-overlay').count();
  const dryRows = await flowPage.locator('.nx-dryrun-row').count();
  const dryHighlighted = await flowPage.locator('.nx-node.nx-dryrun-run, .nx-node.nx-dryrun-logic, .nx-node.nx-dryrun-needs, .nx-node.nx-dryrun-bypass').count();
  check(dryPanel === 1 && dryRows >= 4 && dryHighlighted >= 1, 'Dry run preview lists simulated steps and highlights canvas nodes without executing modules');
  await flowPage.locator('.nx-dryrun-overlay .nx-template-close').click();
  await flowPage.waitForTimeout(120);
  const afterDryOutput = await graphNode(ifId);
  check((beforeDryOutput || {}).output === (afterDryOutput || {}).output, 'Dry run does not mutate saved node outputs');

  /* Trigger dashboard pause/resume */
  await flowPage.locator('.nx-node[data-node-id="' + ifId + '"]').click();
  await flowPage.waitForTimeout(130);
  if (await flowPage.evaluate(() => document.body.classList.contains('nx-inspector-collapsed'))) {
    await flowPage.locator('.nx-inspector-handle').click();
    await flowPage.waitForTimeout(220);
  }
  await flowPage.evaluate(() => { document.querySelectorAll('.nx-inspector details').forEach((d) => { d.open = true; }); });
  await flowPage.waitForTimeout(120);
  await flowPage.locator('#nx-insp-trigger-type-' + ifId).selectOption('interval');
  await flowPage.waitForTimeout(250);
  await flowPalette('Open trigger dashboard');
  const triggerRows = await flowPage.locator('.nx-trigger-row').count();
  await flowPage.locator('.nx-trigger-row [data-trigger-toggle]').first().click();
  await flowPage.waitForTimeout(500);
  const triggerPaused = (await graphNode(ifId)).trigger.paused;
  await flowPage.locator('.nx-trigger-row [data-trigger-toggle]').first().click();
  await flowPage.waitForTimeout(500);
  const triggerResumed = !(await graphNode(ifId)).trigger.paused;
  check(triggerRows === 1 && triggerPaused === true && triggerResumed === true, 'Trigger dashboard lists active triggers and pauses or resumes them');
  await flowPage.locator('.nx-trigger-overlay .nx-template-close').click();
  await flowPage.waitForTimeout(120);

  /* Checkpoint diff and selective restore */
  await flowPage.locator('.nx-node[data-node-id="' + ifId + '"]').click();
  await flowPage.waitForTimeout(120);
  await flowPage.evaluate(() => { document.querySelectorAll('.nx-inspector details').forEach((d) => { d.open = true; }); });
  await flowPage.locator('#nx-insp-label-' + ifId).fill('Baseline Label');
  await flowPage.waitForTimeout(220);
  await flowPalette('Save graph checkpoint');
  await flowPage.locator('#nx-checkpoint-name-input').fill('Diff Checkpoint');
  await flowPage.locator('[data-checkpoint-save]').click();
  await flowPage.waitForTimeout(220);
  await flowPage.locator('.nx-checkpoint-overlay .nx-template-close').click();
  await flowPage.waitForTimeout(120);
  await flowPage.locator('.nx-node[data-node-id="' + ifId + '"]').click();
  await flowPage.waitForTimeout(120);
  await flowPage.evaluate(() => { document.querySelectorAll('.nx-inspector details').forEach((d) => { d.open = true; }); });
  await flowPage.locator('#nx-insp-label-' + ifId).fill('Modified Label');
  await flowPage.waitForTimeout(220);
  await flowPage.evaluate(() => window.huginNodesAddSticky());
  await flowPage.waitForTimeout(200);
  await flowPalette('Manage graph checkpoints');
  await flowPage.locator('[data-checkpoint-compare]').first().click();
  await flowPage.waitForTimeout(200);
  const diffVisible = await flowPage.locator('#nx-checkpoint-diff:not([hidden])').count();
  const diffBoxes = flowPage.locator('#nx-checkpoint-diff input[type="checkbox"]');
  const diffBoxCount = await diffBoxes.count();
  for (let i = 0; i < diffBoxCount; i++) await diffBoxes.nth(i).uncheck();
  await flowPage.locator('[data-diff-restore]').click();
  await flowPage.waitForTimeout(160);
  const afterNoneRestore = (await graphNode(ifId)).label;
  for (let i = 0; i < diffBoxCount; i++) await diffBoxes.nth(i).check();
  await flowPage.locator('[data-diff-restore]').click();
  await flowPage.waitForTimeout(320);
  const afterSelectiveRestore = (await graphNode(ifId)).label;
  const stickyAfterSelectiveRestore = await flowPage.locator('.nx-sticky-note').count();
  check(diffVisible === 1 && diffBoxCount >= 1 && afterNoneRestore === 'Modified Label' && afterSelectiveRestore === 'Baseline Label' && stickyAfterSelectiveRestore === 1, 'Checkpoint diff shows changes and restores only ticked parts');
  await flowPage.locator('.nx-checkpoint-overlay .nx-template-close').click();
  await flowPage.waitForTimeout(120);

  /* Subworkflows: pack, open graph, open desktop, update version and expand */
  await flowPage.evaluate(() => { const f = document.querySelector('.nx-fit-view'); if (f) f.click(); });
  await flowPage.waitForTimeout(180);
  await flowPage.evaluate(() => {
    const els = document.querySelectorAll('.nx-node');
    els[0].querySelector('.nx-node-header').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
  await flowPage.waitForTimeout(100);
  await flowPage.evaluate(() => {
    const els = document.querySelectorAll('.nx-node');
    els[1].querySelector('.nx-node-header').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0, shiftKey: true }));
  });
  await flowPage.waitForTimeout(150);
  const subNodesBefore = await flowPage.locator('.nx-node').count();
  await flowPalette('Pack selected nodes as subworkflow');
  await flowPage.waitForTimeout(130);
  await flowPage.locator('.nx-prompt-input').fill('Flow Component');
  await flowPage.locator('.nx-prompt-input').press('Enter');
  await flowPage.waitForTimeout(400);
  const subInfo = await flowPage.evaluate(() => {
    const list = JSON.parse(localStorage.getItem('hugin_nodes_subflows_v1') || '[]');
    return { count: list.length, id: list[0] ? list[0].id : '', name: list[0] ? list[0].name : '', version: list[0] ? list[0].version : 0, nodes: list[0] ? list[0].nodes.length : 0 };
  });
  const subNodesAfterPack = await flowPage.locator('.nx-node').count();
  const subNodePresent = await flowPage.locator('.nx-node[data-tab="subflow-tab"]').count();
  const subPanelVisible = await flowPage.locator('.nx-subflow-panel').count();
  check(subInfo.count === 1 && subInfo.name === 'Flow Component' && subInfo.version === 1 && subInfo.nodes === 2 && subNodesAfterPack === subNodesBefore - 1 && subNodePresent === 1 && subPanelVisible === 1, 'Selected nodes can be packed into a reusable subworkflow node');
  await flowPage.locator('[data-subflow-panel-open]').click();
  await flowPage.waitForTimeout(220);
  const subGraphOverlay = await flowPage.locator('#nx-subflow-graph-overlay').count();
  const subGraphChips = await flowPage.locator('#nx-subflow-graph-overlay .nx-subflow-chip').count();
  const subGraphSvg = await flowPage.locator('#nx-subflow-graph-overlay svg').count();
  check(subGraphOverlay === 1 && subGraphChips === 2 && subGraphSvg === 1, 'Subworkflow nested graph preview shows internal nodes and links');
  await flowPage.locator('#nx-subflow-graph-overlay .nx-template-close').click();
  await flowPage.waitForTimeout(120);
  const desksBefore = await flowPage.locator('.nx-desktop-tab').count();
  await flowPage.locator('[data-subflow-panel-desktop]').click();
  await flowPage.waitForTimeout(400);
  const desksAfter = await flowPage.locator('.nx-desktop-tab').count();
  const desktopSubNodes = await flowPage.locator('.nx-node').count();
  check(desksAfter === desksBefore + 1 && desktopSubNodes === 2, 'Subworkflow can be opened as its own virtual desktop');
  await flowPage.locator('.nx-desktop-tab').first().click();
  await flowPage.waitForTimeout(400);
  await flowPage.evaluate(() => { const f = document.querySelector('.nx-fit-view'); if (f) f.click(); });
  await flowPage.waitForTimeout(180);
  await flowPage.evaluate(() => {
    const el = document.querySelector('.nx-node[data-tab="subflow-tab"] .nx-node-header');
    if (el) el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
  await flowPage.waitForTimeout(150);
  if (!(await flowPage.locator('.nx-subflow-panel').count()) || await flowPage.evaluate(() => document.body.classList.contains('nx-inspector-collapsed'))) {
    await flowPage.locator('.nx-inspector-handle').click();
    await flowPage.waitForTimeout(250);
  }
  await flowPage.evaluate(() => {
    const els = document.querySelectorAll('.nx-node:not([data-tab="subflow-tab"]) .nx-node-header');
    if (els[0]) els[0].dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
  await flowPage.waitForTimeout(90);
  await flowPage.evaluate(() => {
    const els = document.querySelectorAll('.nx-node:not([data-tab="subflow-tab"]) .nx-node-header');
    if (els[1]) els[1].dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0, shiftKey: true }));
  });
  await flowPage.waitForTimeout(140);
  await flowPalette('Manage subworkflows');
  await flowPage.locator('[data-subflow-update="' + subInfo.id + '"]').click();
  await flowPage.waitForTimeout(300);
  const updatedSub = await flowPage.evaluate((id) => {
    const list = JSON.parse(localStorage.getItem('hugin_nodes_subflows_v1') || '[]');
    const c = list.find((x) => x.id === id);
    const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}');
    const inst = (g.nodes || []).find((n) => n.tab === 'subflow-tab');
    return { version: c ? c.version : 0, nodes: c ? c.nodes.length : 0, instVersion: inst && inst.data ? inst.data.subflowVersion : 0 };
  }, subInfo.id);
  check(updatedSub.version === 2 && updatedSub.nodes === 2 && updatedSub.instVersion === 2, 'Updating a subworkflow raises its version and updates instance references');
  await flowPage.locator('.nx-subflow-overlay .nx-template-close').click();
  await flowPage.waitForTimeout(120);
  await flowPage.evaluate(() => { const f = document.querySelector('.nx-fit-view'); if (f) f.click(); });
  await flowPage.waitForTimeout(160);
  await flowPage.evaluate(() => {
    const el = document.querySelector('.nx-node[data-tab="subflow-tab"] .nx-node-header');
    if (el) el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
  await flowPage.waitForTimeout(150);
  if (!(await flowPage.locator('.nx-subflow-panel').count()) || await flowPage.evaluate(() => document.body.classList.contains('nx-inspector-collapsed'))) {
    await flowPage.locator('.nx-inspector-handle').click();
    await flowPage.waitForTimeout(220);
  }
  const beforeExpand = await flowPage.locator('.nx-node').count();
  await flowPage.locator('[data-subflow-panel-expand]').click();
  await flowPage.waitForTimeout(350);
  const afterExpand = await flowPage.locator('.nx-node').count();
  const subNodesLeft = await flowPage.locator('.nx-node[data-tab="subflow-tab"]').count();
  check(afterExpand === beforeExpand - 1 + updatedSub.nodes && subNodesLeft === 0, 'Subworkflow instance can be expanded back into real canvas nodes');

  check(flowErrors.length === 0, 'No uncaught logic and subworkflow errors (' + flowErrors.slice(0, 2).join(' | ') + ')');
  await flowContext.close();

  /* Transform, table, global search, timeline, privacy, roles, backups, extensions, sync and subflow execution */
  const packContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC', permissions: ['clipboard-read', 'clipboard-write'] });
  const packPage = await packContext.newPage();
  const packErrors = [];
  packPage.on('pageerror', (e) => packErrors.push(e.message));
  const loadPackPage = async (page) => {
    await page.goto('file://' + NODES);
    await page.waitForTimeout(2350);
    await page.evaluate(() => {
      const b = document.getElementById('od-bootscreen'); if (b) b.remove();
      const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
    });
    await page.waitForTimeout(180);
    await page.locator('[data-preload-load]').click();
    await page.waitForTimeout(320);
  };
  const packPalette = async (page, query) => {
    await page.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
    await page.keyboard.press('Control+k');
    await page.waitForTimeout(130);
    await page.locator('.nx-cmd-input').fill(query);
    await page.waitForTimeout(95);
    await page.locator('.nx-cmd-input').press('Enter');
    await page.waitForTimeout(260);
  };
  await loadPackPage(packPage);

  /* Transform + output mapping + table */
  await packPalette(packPage, 'Add transform: Extract JSON field');
  const trNodeId = await packPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  await packPage.locator('#nx-tr-path-' + trNodeId).fill('$.user.email');
  await packPage.locator('.nx-node[data-node-id="' + trNodeId + '"] .nx-node-input').fill('{"user":{"email":"analyst@example.org"}}');
  await packPage.locator('#nx-btn-execute-' + trNodeId).click();
  await packPage.waitForTimeout(300);
  const trOut = await packPage.locator('.nx-node[data-node-id="' + trNodeId + '"] .nx-node-output-preview').textContent();
  const mapOut = await packPage.evaluate(() => window.huginNodesApplyOutputMap('{"a":{"b":"mapped"}}', '$.a.b'));
  check(trOut === 'analyst@example.org' && mapOut === 'mapped', 'Transform nodes extract JSON fields and output mapping sends only the selected field downstream');

  await packPalette(packPage, 'Add table / notebook node');
  const tableNodeId = await packPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  await packPage.locator('.nx-node[data-node-id="' + tableNodeId + '"] .nx-node-input').fill('name,age\nAlice,30\nBob,25');
  await packPage.locator('#nx-table-mode-' + tableNodeId).selectOption('json');
  await packPage.locator('#nx-btn-execute-' + tableNodeId).click();
  await packPage.waitForTimeout(320);
  const tableOut = await packPage.locator('.nx-node[data-node-id="' + tableNodeId + '"] .nx-node-output-preview').textContent();
  const tableJson = (() => { try { return JSON.parse(tableOut); } catch (e) { return null; } })();
  check(tableJson && tableJson.length === 2 && tableJson[0].name === 'Alice' && tableJson[1].age === '25', 'Table / notebook node imports CSV rows and outputs JSON');

  /* Global search */
  await packPage.evaluate(() => window.huginNodesOpenGlobalSearch('analyst@example.org'));
  await packPage.waitForTimeout(220);
  const gsCount = await packPage.locator('.nx-gs-item').count();
  check(gsCount >= 1, 'Global search finds values across nodes, notes and other local stores');
  await packPage.keyboard.press('Escape');
  await packPage.waitForTimeout(100);

  /* Encrypted checkpoint + privacy */
  await packPage.evaluate(() => window.huginNodesOpenPrivacy());
  await packPage.waitForTimeout(150);
  await packPage.locator('#nx-priv-redact').check();
  await packPage.locator('#nx-priv-pass').fill('test-passphrase');
  await packPage.locator('#nx-priv-enc-cp').check();
  await packPage.locator('[data-priv-save]').click();
  await packPage.waitForTimeout(120);
  const masked = await packPage.evaluate(() => window.huginNodesMaskText('Email a@b.com IP 1.2.3.4 phone +4512345678'));
  check(/\[redacted-email\]/.test(masked) && /\[redacted-ip\]/.test(masked) && /\[redacted-phone\]/.test(masked), 'Privacy redaction masks e-mails, IPs and phone numbers in exports and shares');
  await packPage.locator('.nx-privacy-overlay .nx-template-close').click();
  await packPage.waitForTimeout(100);
  const cryptoRound = await packPage.evaluate(async () => {
    const env = await window.huginNodesEncrypt({ hello: 'world' }, 'pw');
    const dec = await window.huginNodesDecrypt(env, 'pw');
    return { encrypted: !!env.huginEncrypted, value: dec.hello };
  });
  check(cryptoRound.encrypted && cryptoRound.value === 'world', 'Local AES-GCM encryption and decryption work');
  await packPalette(packPage, 'Save graph checkpoint');
  await packPage.locator('#nx-checkpoint-name-input').fill('Encrypted checkpoint');
  await packPage.locator('[data-checkpoint-save]').click();
  await packPage.waitForTimeout(550);
  const cpEncrypted = await packPage.evaluate(() => {
    const cps = JSON.parse(localStorage.getItem('hugin_nodes_checkpoints_v1') || '[]');
    return cps[0] ? { enc: !!cps[0].enc, graph: !!cps[0].graph, name: cps[0].name } : null;
  });
  check(cpEncrypted && cpEncrypted.enc && !cpEncrypted.graph && cpEncrypted.name === 'Encrypted checkpoint', 'Checkpoints can be encrypted at rest with AES-GCM');
  await packPage.locator('.nx-checkpoint-overlay .nx-template-close').click();
  await packPage.waitForTimeout(100);

  /* Roles, workflow lock and sensitive nodes */
  await packPage.evaluate((id) => {
    const el = document.querySelector('.nx-node[data-node-id="' + id + '"] .nx-node-header');
    if (el) el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  }, trNodeId);
  await packPage.waitForTimeout(140);
  if (await packPage.evaluate(() => document.body.classList.contains('nx-inspector-collapsed'))) {
    await packPage.locator('.nx-inspector-handle').click();
    await packPage.waitForTimeout(220);
  }
  await packPage.evaluate(() => { document.querySelectorAll('.nx-inspector details').forEach((d) => { d.open = true; }); });
  await packPage.waitForTimeout(100);
  await packPage.locator('#nx-insp-sensitive-' + trNodeId).check();
  await packPage.waitForTimeout(180);
  const roleInfo = await packPage.evaluate(() => {
    const orig = window.odCollabRole;
    window.odCollabRole = () => 'viewer';
    const viewer = window.huginNodesIsViewer();
    const addBlocked = window.HuginNodes.getContext().addNode('geo-tab', 0, 0) === null;
    const lockBlocked = window.huginNodesSetWorkflowLocked(true) === false;
    const runsBefore = (JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}').nodes || []).find((n) => n.id === window.__trId)?.data?.runs?.length || 0;
    window.odCollabRole = orig;
    return { viewer, addBlocked, lockBlocked };
  });
  check(roleInfo.viewer && roleInfo.addBlocked && roleInfo.lockBlocked, 'Viewer role blocks graph edits, locking and node creation');
  const wfLock = await packPage.evaluate(() => {
    window.huginNodesSetWorkflowLocked(true);
    const locked = window.huginNodesIsWorkflowLocked();
    const blocked = window.HuginNodes.getContext().addNode('geo-tab', 0, 0) === null;
    window.huginNodesSetWorkflowLocked(false);
    return { locked, blocked };
  });
  check(wfLock.locked && wfLock.blocked, 'Whole-workflow lock blocks adding and editing nodes');

  /* Backups */
  const backupInfo = await packPage.evaluate(() => {
    const before = window.huginNodesListBackups().length;
    const created = window.huginNodesCreateBackup('Test backup', true);
    return { before, after: window.huginNodesListBackups().length, ok: !!created };
  });
  check(backupInfo.ok && backupInfo.after === backupInfo.before + 1, 'Rolling local backups can be created and listed');
  await packPage.evaluate(() => window.huginNodesOpenBackups());
  await packPage.waitForTimeout(120);
  const backupRows = await packPage.locator('.nx-backup-row').count();
  check(backupRows >= 1, 'Backup panel lists local snapshots for restore');
  await packPage.locator('.nx-backup-overlay .nx-template-close').click();
  await packPage.waitForTimeout(100);

  /* Extensions */
  await packPage.evaluate(() => window.HuginNodes.openManager());
  await packPage.waitForTimeout(150);
  await packPage.locator('[data-ext-example]').click();
  await packPage.waitForTimeout(220);
  const extCount = await packPage.evaluate(() => window.HuginNodes.listNodeTypes().length);
  await packPage.locator('.nx-ext-overlay .nx-template-close').click();
  await packPage.waitForTimeout(100);
  await packPalette(packPage, 'Add extension node: Report line');
  const extNodeId = await packPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  await packPage.locator('.nx-node[data-node-id="' + extNodeId + '"] .nx-node-input').fill('abc');
  await packPage.locator('#nx-btn-execute-' + extNodeId).click();
  await packPage.waitForTimeout(300);
  const extOut = await packPage.locator('.nx-node[data-node-id="' + extNodeId + '"] .nx-node-output-preview').textContent();
  const runtimeRegistered = await packPage.evaluate(() => {
    window.HuginNodes.registerNodeType({ id: 'runtime-pack-node', title: 'Runtime Pack Node', kind: 'template', run: (input) => 'RT:' + input });
    return window.HuginNodes.listNodeTypes().some((n) => n.id === 'runtime-pack-node');
  });
  check(extCount >= 3 && extOut === 'REPORT: abc (3 chars)' && runtimeRegistered, 'Extension packages can be imported and runtime extension node types registered');

  /* Graph sync with mocked team endpoint + conflict resolution */
  const syncResult = await packPage.evaluate(async () => {
    const origCfg = window.odCollabSyncConfig;
    const origFetch = window.fetch;
    window.odCollabSyncConfig = () => ({ endpoint: 'http://127.0.0.1:8666/collab/workspace', key: '', passphrase: '', auto: false });
    let posts = 0;
    window.fetch = async (url, opt) => {
      if (String(url).includes('/collab/nodes')) {
        if ((opt && opt.method) === 'GET') return new Response(JSON.stringify({ ok: true, updatedAt: '2020-01-01T00:00:00.000Z', graph: null, comments: {}, locks: {}, shares: [], presence: {} }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        posts++;
        const body = JSON.parse(opt.body);
        return new Response(JSON.stringify({ ok: true, updatedAt: body.graphUpdatedAt, graph: body.graph, comments: body.comments, locks: body.locks, shares: body.shares, presence: body.presence }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      return origFetch(url, opt);
    };
    const res = await window.huginNodesSyncGraph(true);
    window.fetch = origFetch;
    window.odCollabSyncConfig = origCfg;
    return { res, posts };
  });
  check(syncResult.res && syncResult.res.ok && syncResult.posts >= 1, 'Graph layer syncs with the team workspace endpoint');

  /* Subflow execution (logic + transform inside component) */
  await packPage.evaluate(() => { const f = document.querySelector('.nx-fit-view'); if (f) f.click(); });
  await packPage.waitForTimeout(160);
  await packPalette(packPage, 'Add logic node: IF condition');
  const packIfId = await packPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  await packPage.locator('#nx-logic-op-' + packIfId).selectOption('equals');
  await packPage.locator('#nx-logic-value-' + packIfId).fill('yes');
  await packPage.locator('.nx-node[data-node-id="' + packIfId + '"] .nx-node-input').fill('yes');
  await packPalette(packPage, 'Add transform: Text template');
  const packTrId = await packPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  await packPage.locator('#nx-tr-template-' + packTrId).fill('{{upper:input}}');
  await packPage.evaluate(() => { const f = document.querySelector('.nx-fit-view'); if (f) f.click(); });
  await packPage.waitForTimeout(160);
  const po = await packPage.locator('.nx-node[data-node-id="' + packIfId + '"] .nx-port.output').boundingBox();
  const pi = await packPage.locator('.nx-node[data-node-id="' + packTrId + '"] .nx-port.input').boundingBox();
  await packPage.mouse.move(po.x + po.width / 2, po.y + po.height / 2);
  await packPage.mouse.down();
  await packPage.mouse.move(pi.x + pi.width / 2, pi.y + pi.height / 2, { steps: 10 });
  await packPage.mouse.up();
  await packPage.waitForTimeout(220);
  await packPage.evaluate((ids) => {
    const a = document.querySelector('.nx-node[data-node-id="' + ids[0] + '"] .nx-node-header');
    a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  }, [packIfId, packTrId]);
  await packPage.waitForTimeout(80);
  await packPage.evaluate((ids) => {
    const b = document.querySelector('.nx-node[data-node-id="' + ids[1] + '"] .nx-node-header');
    b.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0, shiftKey: true }));
  }, [packIfId, packTrId]);
  await packPage.waitForTimeout(130);
  await packPalette(packPage, 'Pack selected nodes as subworkflow');
  await packPage.waitForTimeout(110);
  await packPage.locator('.nx-prompt-input').fill('Exec Pack');
  await packPage.locator('.nx-prompt-input').press('Enter');
  await packPage.waitForTimeout(350);
  const execSubId = await packPage.locator('.nx-node[data-tab="subflow-tab"]').getAttribute('data-node-id');
  await packPage.locator('.nx-node[data-node-id="' + execSubId + '"] .nx-node-input').fill('yes');
  await packPage.locator('.nx-node[data-node-id="' + execSubId + '"] .nx-node-run').click();
  await packPage.waitForTimeout(900);
  const subRunOut = await packPage.locator('.nx-node[data-node-id="' + execSubId + '"] .nx-node-output-preview').textContent();
  check(subRunOut === 'YES', 'Subworkflow nodes execute internal logic and transform steps when run');

  /* Run timeline records step durations across two runs and compares them */
  await packPage.evaluate((id) => {
    const el = document.querySelector('.nx-node[data-node-id="' + id + '"] .nx-node-header');
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  }, execSubId);
  await packPage.waitForTimeout(120);
  await packPalette(packPage, 'Run from selected node');
  await packPage.waitForTimeout(950);
  await packPalette(packPage, 'Run from selected node');
  await packPage.waitForTimeout(950);
  const timelineRuns = await packPage.evaluate(() => JSON.parse(localStorage.getItem('hugin_nodes_workflow_runs_v1') || '[]').length);
  await packPalette(packPage, 'Open run timeline / Gantt');
  await packPage.waitForTimeout(200);
  const tlSteps = await packPage.locator('.nx-tl-step').count();
  const tlRuns = await packPage.locator('.nx-tl-run-item').count();
  const tlOptions = await packPage.locator('#nx-tl-compare option').count();
  let tlCompare = 0;
  if (tlOptions > 2) {
    await packPage.locator('#nx-tl-compare').selectOption({ index: 2 });
    await packPage.waitForTimeout(200);
    tlCompare = await packPage.locator('.nx-tl-compare-box').count();
  }
  check(timelineRuns >= 2 && tlSteps >= 1 && tlRuns >= 2 && tlOptions > 2 && tlCompare === 1, 'Run timeline records step timing and compares two workflow runs');
  await packPage.locator('.nx-tl-step-edit').first().click();
  await packPage.waitForTimeout(280);
  const rewindInfo = await packPage.evaluate(() => ({
    overlayClosed: !document.querySelector('.nx-run-timeline-overlay'),
    state: window.huginNodesRewindState(),
    output: window.huginNodesOutputState(),
    selected: document.querySelector('.nx-node.selected') ? document.querySelector('.nx-node.selected').getAttribute('data-node-id') : ''
  }));
  check(rewindInfo.overlayClosed && rewindInfo.state && rewindInfo.selected === rewindInfo.state.nodeId && rewindInfo.output.open && rewindInfo.output.rewind && rewindInfo.output.rerunVisible && /Re-run chain/i.test(rewindInfo.output.preview || ''), 'Timeline Rewind & edit jumps back to the step node with its previous result and a Re-run chain action');
  if (await packPage.locator('.nx-run-timeline-overlay').count()) {
    await packPage.locator('.nx-run-timeline-overlay .nx-template-close').click();
    await packPage.waitForTimeout(100);
  }

  /* Fresh default start on reopen keeps the previous trigger workspace in a backup checkpoint */
  await packPage.evaluate(() => window.huginNodesOpenPrivacy());
  await packPage.waitForTimeout(130);
  if (await packPage.locator('#nx-priv-enc-cp').isChecked()) await packPage.locator('#nx-priv-enc-cp').uncheck();
  await packPage.locator('[data-priv-save]').click();
  await packPage.waitForTimeout(120);
  await packPage.locator('.nx-privacy-overlay .nx-template-close').click();
  await packPage.waitForTimeout(100);
  await packPage.evaluate((id) => {
    const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}');
    const n = (g.nodes || []).find((x) => x.id === id);
    if (n) { n.data.trigger = { type: 'interval', seconds: 30, paused: false }; n.data.input = 'yes'; }
    localStorage.setItem('hugin_nodes_graph_v1', JSON.stringify(g));
    const d = JSON.parse(localStorage.getItem('hugin_nodes_desktops_v1') || '{}');
    if (d.desktops && d.desktops[0] && d.desktops[0].graph && Array.isArray(d.desktops[0].graph.nodes)) {
      const dn = d.desktops[0].graph.nodes.find((x) => x.id === id);
      if (dn) { dn.data.trigger = { type: 'interval', seconds: 30, paused: false }; dn.data.input = 'yes'; }
      localStorage.setItem('hugin_nodes_desktops_v1', JSON.stringify(d));
    }
    const p = JSON.parse(localStorage.getItem('hugin_nodes_profiles_v1') || '{}');
    if (p.profiles) p.profiles.forEach((pr) => { if (pr.graph && Array.isArray(pr.graph.nodes)) { const pn = pr.graph.nodes.find((x) => x.id === id); if (pn) { pn.data.trigger = { type: 'interval', seconds: 30, paused: false }; pn.data.input = 'yes'; } } });
    localStorage.setItem('hugin_nodes_profiles_v1', JSON.stringify(p));
    const sch = JSON.parse(localStorage.getItem('hugin_nodes_scheduler_v1') || '{}');
    sch[id] = { seconds: 30, nextAt: Date.now() - 70000, lastFiredAt: Date.now() - 90000, lastReason: 'timer', lastMissed: 0 };
    localStorage.setItem('hugin_nodes_scheduler_v1', JSON.stringify(sch));
  }, execSubId);
  await loadPackPage(packPage);
  await packPage.waitForTimeout(1750);
  const catchup = await packPage.evaluate((id) => {
    const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}');
    const n = (g.nodes || []).find((x) => x.id === id);
    const cps = JSON.parse(localStorage.getItem('hugin_nodes_checkpoints_v1') || '[]');
    const backup = cps.find((c) => c && c.graph && (c.graph.nodes || []).some((x) => x.id === id));
    const bn = backup ? backup.graph.nodes.find((x) => x.id === id) : null;
    return {
      freshNodes: (g.nodes || []).length,
      freshHasOld: !!n,
      backupHasTrigger: !!(bn && bn.data && bn.data.trigger && bn.data.trigger.type === 'interval'),
      namedFresh: cps.some((c) => /Before fresh start/i.test(c.name || ''))
    };
  }, execSubId);
  check(catchup.freshNodes === 2 && !catchup.freshHasOld && catchup.backupHasTrigger && catchup.namedFresh, 'Fresh default reopen resets the canvas and preserves the previous trigger workspace in a backup checkpoint');

  /* Identity node card mirrors the right-panel data and persists per node */
  await packPalette(packPage, 'Add Identity');
  await packPage.waitForTimeout(300);
  const idNodeId = await packPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  if (await packPage.locator('#nx-btn-advanced-' + idNodeId).count()) {
    await packPage.locator('#nx-btn-advanced-' + idNodeId).click();
    await packPage.waitForTimeout(180);
  }
  await packPage.locator('#od-bc-q-id').fill('Anna Jensen');
  await packPage.waitForTimeout(320);
  const idCard = await packPage.evaluate((id) => {
    const el = document.getElementById('nx-node-data-' + id);
    const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}');
    const n = (g.nodes || []).find((x) => x.id === id);
    return { text: el ? el.innerText : '', hidden: el ? el.hidden : true, fields: n && n.data && n.data.moduleFields ? n.data.moduleFields : {}, input: document.getElementById('nx-input-' + id) ? document.getElementById('nx-input-' + id).value : '' };
  }, idNodeId);
  const idField = idCard.fields['od-bc-q-id'];
  check(!idCard.hidden && /Anna Jensen/.test(idCard.text) && /Name, username or handle/i.test(idCard.text) && idCard.input === 'Anna Jensen' && idField && idField.value === 'Anna Jensen', 'Identity node card displays the exact name entered in the right panel and persists it on the node');

  /* Chain Container: non-destructive draft edits propagate down the chain */
  await packPalette(packPage, 'Add transform');
  const ccChildId = await packPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  await packPage.evaluate(() => { const f = document.querySelector('.nx-fit-view'); if (f) f.click(); });
  await packPage.waitForTimeout(320);
  const ccOut = await packPage.locator('.nx-node[data-node-id="' + idNodeId + '"] .nx-port.output').first().boundingBox();
  const ccIn = await packPage.locator('.nx-node[data-node-id="' + ccChildId + '"] .nx-port.input').first().boundingBox();
  if (ccOut && ccIn) {
    await packPage.mouse.move(ccOut.x + ccOut.width / 2, ccOut.y + ccOut.height / 2);
    await packPage.mouse.down();
    await packPage.mouse.move(ccIn.x + ccIn.width / 2, ccIn.y + ccIn.height / 2, { steps: 10 });
    await packPage.mouse.up();
    await packPage.waitForTimeout(320);
  }
  await packPage.evaluate((id) => {
    const h = document.querySelector('.nx-node[data-node-id="' + id + '"] .nx-node-header');
    if (h) h.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 520, clientY: 300 }));
  }, idNodeId);
  await packPage.waitForTimeout(220);
  const ccMenuEntry = await packPage.locator('[data-node-menu-action="container"]').count();
  if (ccMenuEntry) await packPage.locator('[data-node-menu-action="container"]').click();
  await packPage.waitForTimeout(320);
  const ccOpen = await packPage.evaluate(() => ({
    overlay: !!document.querySelector('.nx-chain-container-overlay'),
    cards: document.querySelectorAll('.nx-cc-card').length,
    state: window.huginNodesChainContainerState(),
    status: (document.querySelector('#nx-cc-status') || {}).textContent || '',
    applyDisabled: !!(document.querySelector('#nx-cc-apply') || {}).disabled
  }));
  await packPage.locator('.nx-cc-card[data-cc-node-id="' + idNodeId + '"] textarea[data-cc-field="output"]').fill('verified public record');
  await packPage.waitForTimeout(240);
  const ccProp = await packPage.evaluate(({ rootId, childId }) => {
    const childIn = document.querySelector('.nx-cc-card[data-cc-node-id="' + childId + '"] textarea[data-cc-field="input"]');
    const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}');
    const r = (g.nodes || []).find((n) => n.id === rootId);
    return { childInput: childIn ? childIn.value : '', liveOutput: r && r.data ? r.data.output : '', status: (document.querySelector('#nx-cc-status') || {}).textContent || '', dirty: !!(window.huginNodesChainContainerState() || {}).dirty };
  }, { rootId: idNodeId, childId: ccChildId });
  await packPage.locator('#nx-cc-discard').click();
  await packPage.waitForTimeout(240);
  const ccDiscard = await packPage.evaluate((id) => {
    const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}');
    const r = (g.nodes || []).find((n) => n.id === id);
    return { overlay: !!document.querySelector('.nx-chain-container-overlay'), liveOutput: r && r.data ? r.data.output : '' };
  }, idNodeId);
  await packPage.evaluate((id) => window.huginNodesOpenChainContainer(id), idNodeId);
  await packPage.waitForTimeout(260);
  await packPage.locator('.nx-cc-card[data-cc-node-id="' + idNodeId + '"] textarea[data-cc-field="output"]').fill('verified public record');
  await packPage.waitForTimeout(220);
  await packPage.locator('#nx-cc-apply').click();
  await packPage.waitForTimeout(520);
  const ccApplied = await packPage.evaluate(({ rootId, childId }) => {
    const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}');
    const r = (g.nodes || []).find((n) => n.id === rootId);
    const c = (g.nodes || []).find((n) => n.id === childId);
    return {
      overlay: !!document.querySelector('.nx-chain-container-overlay'),
      rootOut: r && r.data ? r.data.output : '',
      childIn: c && c.data ? c.data.input : '',
      checkpoint: JSON.parse(localStorage.getItem('hugin_nodes_checkpoints_v1') || '[]').some((x) => /Before chain container/i.test(x.name || ''))
    };
  }, { rootId: idNodeId, childId: ccChildId });
  await packPage.evaluate((id) => window.huginNodesOpenChainContainer(id), idNodeId);
  await packPage.waitForTimeout(240);
  await packPage.locator('.nx-cc-card[data-cc-node-id="' + idNodeId + '"] textarea[data-cc-field="output"]').fill('temporary draft');
  await packPage.waitForTimeout(180);
  await packPage.locator('#nx-cc-reset').click();
  await packPage.waitForTimeout(240);
  const ccReset = await packPage.evaluate(({ rootId }) => ({
    output: (document.querySelector('.nx-cc-card[data-cc-node-id="' + rootId + '"] textarea[data-cc-field="output"]') || {}).value || '',
    dirty: !!(window.huginNodesChainContainerState() || {}).dirty
  }), { rootId: idNodeId });
  await packPage.locator('#nx-cc-discard').click();
  await packPage.waitForTimeout(180);
  check(ccMenuEntry >= 1 && ccOpen.overlay && ccOpen.cards >= 2 && ccOpen.state && ccOpen.state.order[0] === idNodeId && ccOpen.state.order.indexOf(ccChildId) >= 0 && !ccOpen.state.dirty && ccOpen.applyDisabled && ccProp.childInput === 'verified public record' && ccProp.liveOutput !== 'verified public record' && ccProp.dirty && /Draft/i.test(ccProp.status) && !ccDiscard.overlay && ccDiscard.liveOutput === ccProp.liveOutput && !ccApplied.overlay && ccApplied.rootOut === 'verified public record' && ccApplied.childIn === 'verified public record' && ccApplied.checkpoint && ccReset.output === 'verified public record' && !ccReset.dirty, 'Chain Container edits a downstream draft non-destructively, propagates to child inputs, discards safely and applies with a checkpoint');

  /* Collapsible cards, auto-run on input and Run up to here */
  await packPage.evaluate((id) => { const b = document.querySelector('.nx-node[data-node-id="' + id + '"] .nx-node-collapse'); if (b) b.click(); }, idNodeId);
  await packPage.waitForTimeout(280);
  const collapsedOne = await packPage.evaluate((id) => {
    const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}');
    const n = (g.nodes || []).find((x) => x.id === id);
    const el = document.querySelector('.nx-node[data-node-id="' + id + '"]');
    return { cls: !!(el && el.classList.contains('nx-node-collapsed')), stored: !!(n && n.data && n.data.collapsed), body: el ? getComputedStyle(el.querySelector('.nx-node-body')).display : '' };
  }, idNodeId);
  await packPage.evaluate(() => window.huginNodesSetAllCollapsed(true));
  await packPage.waitForTimeout(260);
  const allCollapsed = await packPage.evaluate(() => ({ total: document.querySelectorAll('.nx-node').length, collapsed: document.querySelectorAll('.nx-node.nx-node-collapsed').length }));
  await packPage.evaluate(() => window.huginNodesSetAllCollapsed(false));
  await packPage.waitForTimeout(260);
  const allExpanded = await packPage.locator('.nx-node-collapsed').count();
  check(collapsedOne.cls && collapsedOne.stored && collapsedOne.body === 'none' && allCollapsed.total >= 2 && allCollapsed.collapsed === allCollapsed.total && allExpanded === 0, 'Node cards can collapse to compact headers individually and via Collapse all / Expand all');
  await packPage.evaluate((id) => window.huginNodesToggleAutoRun(id), idNodeId);
  await packPage.waitForTimeout(300);
  const autoOn = await packPage.evaluate((id) => { const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}'); const n = (g.nodes || []).find((x) => x.id === id); return n && n.data && n.data.trigger ? n.data.trigger.type : ''; }, idNodeId);
  await packPage.evaluate((id) => window.huginNodesToggleAutoRun(id), idNodeId);
  await packPage.waitForTimeout(300);
  const autoOff = await packPage.evaluate((id) => { const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}'); const n = (g.nodes || []).find((x) => x.id === id); return n && n.data && n.data.trigger ? n.data.trigger.type : ''; }, idNodeId);
  check(autoOn === 'input' && autoOff === 'none', 'Quick auto-run toggle enables and disables input-triggered execution');
  await packPage.evaluate((id) => { window.open = () => null; window.huginNodesRunUpTo(id); }, idNodeId);
  await packPage.waitForTimeout(1600);
  const runUpTo = await packPage.evaluate(({ rootId, childId }) => {
    const st = (id) => { const el = document.querySelector('.nx-node[data-node-id="' + id + '"] .nx-node-status-label'); return el ? el.textContent : ''; };
    return { root: st(rootId), child: st(childId) };
  }, { rootId: idNodeId, childId: ccChildId });
  check(runUpTo.root === 'Complete' && runUpTo.child !== 'Complete', 'Run up to here executes only the selected node and its upstream ancestors');
  const statsText = await packPage.locator('#nx-node-stats-' + idNodeId).innerText();
  check(/in · \d+ out/.test(statsText) && /Complete/.test(statsText) && /\d+ ms/.test(statsText), 'Node cards show compact connection counts and last-run statistics');
  await packPage.evaluate((id) => window.huginNodesSetNodeAccent(id, '#7c3aed'), idNodeId);
  await packPage.waitForTimeout(280);
  const accentInfo = await packPage.evaluate((id) => {
    const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}');
    const n = (g.nodes || []).find((x) => x.id === id);
    const el = document.querySelector('.nx-node[data-node-id="' + id + '"]');
    return { stored: n && n.data ? n.data.accent : '', css: el ? el.style.getPropertyValue('--nx-node-accent') : '' };
  }, idNodeId);
  await packPage.evaluate((id) => window.huginNodesCycleNodeAccent(id), idNodeId);
  await packPage.waitForTimeout(250);
  const accentCycled = await packPage.evaluate((id) => { const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}'); const n = (g.nodes || []).find((x) => x.id === id); return n && n.data ? n.data.accent : ''; }, idNodeId);
  check(accentInfo.stored === '#7c3aed' && accentInfo.css === '#7c3aed' && accentCycled && accentCycled !== '#7c3aed', 'Node card accent colour can be set and cycled, persisted in the graph');
  await packPage.evaluate((id) => window.huginNodesSelectChain(id, 'downstream'), idNodeId);
  await packPage.waitForTimeout(250);
  const chainSel = await packPage.evaluate(() => Array.from(document.querySelectorAll('.nx-node.selected')).map((e) => e.getAttribute('data-node-id')));
  check(chainSel.indexOf(idNodeId) >= 0 && chainSel.indexOf(ccChildId) >= 0 && chainSel.length >= 2, 'Connected-chain selection multi-selects selected node and downstream nodes');

  check(packErrors.length === 0, 'No uncaught pack feature errors (' + packErrors.slice(0, 2).join(' | ') + ')');
  await packContext.close();

  /* Original Hugin parity: sandbox zones/links, inspector fold-all, guide links and fullscreen */
  const parityContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC' });
  const parityPage = await parityContext.newPage();
  const parityErrors = [];
  parityPage.on('pageerror', (e) => parityErrors.push(e.message));
  await parityPage.goto('file://' + NODES);
  await parityPage.waitForTimeout(2350);
  await parityPage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await parityPage.waitForTimeout(180);
  await parityPage.locator('[data-preload-load]').click();
  await parityPage.waitForTimeout(350);
  const parityPalette = async (query) => {
    await parityPage.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
    await parityPage.keyboard.press('Control+k');
    await parityPage.waitForTimeout(130);
    await parityPage.locator('.nx-cmd-input').fill(query);
    await parityPage.waitForTimeout(95);
    await parityPage.locator('.nx-cmd-input').press('Enter');
    await parityPage.waitForTimeout(280);
  };

  const sandboxToggle = await parityPage.evaluate(() => {
    const hidden = () => document.getElementById('od-sandbox-toggle');
    const before = { on: window.huginNodesIsSandboxOn(), engine: window.odSandboxOn ? window.odSandboxOn() : null };
    window.huginNodesToggleSandbox();
    const on = {
      ls: localStorage.getItem('od_sandbox'),
      cls: !!(hidden() && hidden().classList.contains('on')),
      aria: hidden() ? hidden().getAttribute('aria-pressed') : '',
      state: (document.getElementById('od-sandbox-state') || {}).textContent || '',
      engine: window.odSandboxOn ? window.odSandboxOn() : null
    };
    window.huginNodesToggleSandbox();
    const off = {
      ls: localStorage.getItem('od_sandbox'),
      cls: !!(hidden() && hidden().classList.contains('on')),
      aria: hidden() ? hidden().getAttribute('aria-pressed') : '',
      state: (document.getElementById('od-sandbox-state') || {}).textContent || '',
      engine: window.odSandboxOn ? window.odSandboxOn() : null
    };
    return { before, on, off };
  });
  check(!sandboxToggle.before.on && sandboxToggle.on.ls === '1' && sandboxToggle.on.cls && sandboxToggle.on.aria === 'true' && sandboxToggle.on.state === 'On' && sandboxToggle.on.engine === true && sandboxToggle.off.ls !== '1' && !sandboxToggle.off.cls && sandboxToggle.off.aria === 'false' && sandboxToggle.off.engine === false, 'Nodes sandbox links toggle syncs the shared engine state, hidden toggle and labels');

  await parityPalette('Add transform: Extract JSON field');
  const parityNodeId = await parityPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  await parityPage.locator('.nx-node[data-node-id="' + parityNodeId + '"] .nx-node-input').fill('{"a":"b"}');
  const parityPath = parityPage.locator('#nx-tr-path-' + parityNodeId);
  if (await parityPath.count()) await parityPath.fill('$.a');
  if (await parityPage.evaluate(() => document.body.classList.contains('nx-inspector-collapsed'))) {
    await parityPage.locator('.nx-inspector-handle').click();
    await parityPage.waitForTimeout(220);
  }
  const foldBefore = await parityPage.evaluate(() => {
    const content = document.querySelector('.nx-inspector-content');
    const dets = content ? Array.from(content.querySelectorAll('details')) : [];
    return { btn: !!document.querySelector('.nx-inspector-foldall'), total: dets.length, open: dets.filter((d) => d.open).length };
  });
  await parityPage.locator('.nx-inspector-foldall').click();
  await parityPage.waitForTimeout(160);
  const foldClosed = await parityPage.evaluate(() => Array.from(document.querySelectorAll('.nx-inspector-content details')).filter((d) => d.open).length);
  await parityPage.locator('.nx-inspector-foldall').click();
  await parityPage.waitForTimeout(160);
  const foldOpened = await parityPage.evaluate(() => {
    const dets = Array.from(document.querySelectorAll('.nx-inspector-content details'));
    const btn = document.querySelector('.nx-inspector-foldall');
    return { open: dets.filter((d) => d.open).length, total: dets.length, label: btn ? btn.getAttribute('aria-label') : '' };
  });
  check(foldBefore.btn && foldBefore.total >= 1 && foldBefore.open >= 1 && foldClosed === 0 && foldOpened.open === foldOpened.total && /Collapse all/i.test(foldOpened.label), 'Inspector fold-all button collapses every card when any is open and expands all when none is open');

  await parityPalette('Create sandbox zone around selection');
  const zoneCreated = await parityPage.evaluate((id) => {
    const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}');
    const nodeEl = document.querySelector('.nx-node[data-node-id="' + id + '"]');
    const zoneEl = document.querySelector('.nx-sandbox-zone');
    return {
      zones: document.querySelectorAll('.nx-sandbox-zone').length,
      saved: Array.isArray(g.sandboxZones) ? g.sandboxZones.length : 0,
      nodeClass: !!(nodeEl && nodeEl.classList.contains('nx-node-sandbox')),
      mark: nodeEl ? nodeEl.querySelectorAll('.nx-node-sandbox-mark').length : 0,
      meta: zoneEl ? ((zoneEl.querySelector('.nx-sandbox-meta') || {}).textContent || '') : ''
    };
  }, parityNodeId);
  check(zoneCreated.zones === 1 && zoneCreated.saved === 1 && zoneCreated.nodeClass && zoneCreated.mark === 1 && /SANDBOX/i.test(zoneCreated.meta), 'Sandbox zone can be created around a selection, is saved and marks nodes inside it');

  await parityPage.locator('.nx-node[data-node-id="' + parityNodeId + '"] .nx-node-run').click();
  await parityPage.waitForTimeout(450);
  const zoneRun = await parityPage.evaluate((id) => {
    const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}');
    const n = (g.nodes || []).find((x) => x.id === id);
    const el = document.querySelector('.nx-node[data-node-id="' + id + '"]');
    return {
      preview: el ? ((el.querySelector('.nx-node-output-preview') || {}).textContent || '') : '',
      status: el ? ((el.querySelector('.nx-node-status-label') || {}).textContent || '') : '',
      sandboxPreview: n && n.data ? n.data.sandboxPreview : null,
      liveOutput: n && n.data ? (n.data.output || '') : 'x',
      runStatus: n && n.data && n.data.runs && n.data.runs[0] ? n.data.runs[0].status : ''
    };
  }, parityNodeId);
  check(/Sandbox/.test(zoneRun.status) && zoneRun.runStatus === 'sandbox' && zoneRun.sandboxPreview === 'b' && zoneRun.preview.indexOf('Sandbox') === 0 && zoneRun.liveOutput === '', 'Nodes inside a sandbox zone run in sandbox preview without writing live output');

  await parityPalette('Draw sandbox rectangle on desktop');
  const drawArmed = await parityPage.evaluate(() => !!document.querySelector('.nx-canvas-wrap.nx-sandbox-draw-mode'));
  const canvasBox = await parityPage.locator('.nx-canvas-wrap').boundingBox();
  await parityPage.mouse.move(canvasBox.x + 70, canvasBox.y + 280);
  await parityPage.mouse.down();
  await parityPage.mouse.move(canvasBox.x + 360, canvasBox.y + 520, { steps: 8 });
  await parityPage.mouse.up();
  await parityPage.waitForTimeout(320);
  const drewZone = await parityPage.evaluate(() => ({ dom: document.querySelectorAll('.nx-sandbox-zone').length, mode: !!document.querySelector('.nx-canvas-wrap.nx-sandbox-draw-mode') }));
  check(drawArmed && drewZone.dom === 2 && !drewZone.mode, 'Draw sandbox rectangle mode creates a new zone by dragging on the desktop');
  await parityPage.locator('.nx-sandbox-del').first().click();
  await parityPage.waitForTimeout(220);
  const zoneDeleted = await parityPage.locator('.nx-sandbox-zone').count();
  check(zoneDeleted === 1, 'Sandbox zone can be deleted from its header');

  const guideCalls = await parityPage.evaluate(() => {
    const calls = [];
    const original = window.odOpenServerGuide;
    window.odOpenServerGuide = function (anchor) { calls.push(anchor === undefined ? 'default' : anchor); };
    const first = window.huginNodesOpenServerGuide();
    const second = window.huginNodesOpenPythonGuide();
    window.odOpenServerGuide = original;
    return { calls, first, second };
  });
  check(guideCalls.first === true && guideCalls.second === true && guideCalls.calls.join(',') === 'default,python', 'Server setup and Python guide commands call the original guide with the Python anchor');

  const fsBefore = await parityPage.evaluate(() => ({ btn: !!document.querySelector('.nx-fullscreen-btn'), active: document.body.classList.contains('od-fullscreen') }));
  await parityPage.locator('.nx-fullscreen-btn').click();
  await parityPage.waitForTimeout(500);
  const fsOn = await parityPage.evaluate(() => {
    const statusbar = document.getElementById('od-fs-statusbar');
    const top = document.querySelector('.nx-top-bar').getBoundingClientRect();
    const bottom = document.querySelector('.nx-bottom-bar').getBoundingClientRect();
    const sr = statusbar ? statusbar.getBoundingClientRect() : null;
    return {
      body: document.body.classList.contains('od-fullscreen'),
      html: document.documentElement.classList.contains('od-fullscreen'),
      statusbar: !!statusbar && getComputedStyle(statusbar).display !== 'none',
      statusBottom: !!sr && sr.bottom <= window.innerHeight + 1 && sr.bottom >= window.innerHeight - 40,
      bottomAbove: !!(sr && bottom.bottom <= sr.top + 1),
      topInside: top.top >= 0 && top.left >= 0 && top.right <= window.innerWidth + 1,
      btnActive: !!document.querySelector('.nx-fullscreen-btn') && document.querySelector('.nx-fullscreen-btn').classList.contains('active'),
      hint: statusbar ? (statusbar.textContent || '') : ''
    };
  });
  check(fsBefore.btn && !fsBefore.active && fsOn.body && fsOn.html && fsOn.statusbar && fsOn.statusBottom && fsOn.bottomAbove && fsOn.topInside && fsOn.btnActive && /Exit fullscreen/i.test(fsOn.hint), 'Nodes toolbar button enters fullscreen with bars clear of the slim status bar');
  await parityPage.keyboard.press('Escape');
  await parityPage.waitForTimeout(450);
  const fsOff = await parityPage.evaluate(() => {
    const statusbar = document.getElementById('od-fs-statusbar');
    return {
      body: document.body.classList.contains('od-fullscreen'),
      hidden: !statusbar || getComputedStyle(statusbar).display === 'none',
      btnActive: !!(document.querySelector('.nx-fullscreen-btn') && document.querySelector('.nx-fullscreen-btn').classList.contains('active'))
    };
  });
  check(!fsOff.body && fsOff.hidden && !fsOff.btnActive, 'Esc exits Nodes fullscreen and hides the status bar');
  await parityPage.keyboard.press('Control+Shift+F');
  await parityPage.waitForTimeout(500);
  const fsShortcut = await parityPage.evaluate(() => ({ on: document.body.classList.contains('od-fullscreen'), finder: document.querySelectorAll('.nx-find-overlay').length }));
  await parityPage.keyboard.press('Escape');
  await parityPage.waitForTimeout(450);
  const fsShortcutOff = await parityPage.evaluate(() => document.body.classList.contains('od-fullscreen'));
  check(fsShortcut.on && fsShortcut.finder === 0 && !fsShortcutOff, 'Ctrl+Shift+F toggles fullscreen in Nodes without opening node finder');

  await parityPage.locator('.nx-help').click();
  await parityPage.waitForTimeout(150);
  const helpTourBtn = await parityPage.locator('[data-help-tour]').count();
  await parityPage.locator('[data-help-tour]').click();
  await parityPage.waitForTimeout(260);
  const tourFirst = await parityPage.evaluate(() => {
    const ov = document.getElementById('nx-tour');
    const c = ov ? ov.querySelector('.nx-tour-callout') : null;
    const r = c ? c.getBoundingClientRect() : null;
    return {
      open: !!ov && !ov.hidden,
      title: ov ? ((ov.querySelector('#nx-tour-title') || {}).textContent || '') : '',
      kicker: ov ? ((ov.querySelector('.nx-tour-kicker') || {}).textContent || '') : '',
      helpClosed: document.querySelectorAll('.nx-help-overlay').length === 0,
      within: !!r && r.left >= 0 && r.top >= 0 && r.right <= window.innerWidth + 1 && r.bottom <= window.innerHeight + 1
    };
  });
  await parityPage.locator('[data-tour-next]').click();
  await parityPage.waitForTimeout(200);
  const tourSecond = await parityPage.evaluate(() => {
    const ov = document.getElementById('nx-tour');
    const spot = ov ? ov.querySelector('.nx-tour-spot') : null;
    const sr = spot && !spot.hidden ? spot.getBoundingClientRect() : null;
    return {
      title: ov ? ((ov.querySelector('#nx-tour-title') || {}).textContent || '') : '',
      spot: !!sr && sr.width > 10 && sr.height > 10,
      dots: ov ? ov.querySelectorAll('.nx-tour-dot').length : 0
    };
  });
  await parityPage.keyboard.press('ArrowRight');
  await parityPage.waitForTimeout(180);
  const tourThird = await parityPage.evaluate(() => (document.querySelector('#nx-tour-title') || {}).textContent || '');
  await parityPage.keyboard.press('Escape');
  await parityPage.waitForTimeout(180);
  const tourClosed = await parityPage.evaluate(() => ({
    hidden: document.getElementById('nx-tour') ? document.getElementById('nx-tour').hidden : true,
    seen: localStorage.getItem('hugin_nodes_tour_seen_v1')
  }));
  check(helpTourBtn === 1 && tourFirst.open && /Welcome to Hugin Nodes/i.test(tourFirst.title) && /STEP 1 OF 7/i.test(tourFirst.kicker) && tourFirst.helpClosed && tourFirst.within && /Profiles are saved networks/i.test(tourSecond.title) && tourSecond.spot && tourSecond.dots === 7 && /Add anything/i.test(tourThird) && tourClosed.hidden && tourClosed.seen === '1', 'Quick tour walks through app areas with spotlight, arrow-key navigation and Escape close');
  const originalHandlers = await parityPage.evaluate(() => {
    const names = ['odTriageOpen','odSnapToggle','odMemoToggle','odAppLockRun','odCaseInboxToggle','huginCaseSendLast','huginCaseDemoLoad','odTeamAuthToggle','odCollabToggle','odThemeToggle','odFullscreenToggle','odHoleheToggleServer','odOpenServerGuide','openAboutModal','odShortcutsOpen','odEulaOpen','odOpenUpdateModule','huginNodesOpenDiagnostics'];
    return names.filter((n) => typeof window[n] !== 'function');
  });
  check(originalHandlers.length === 0, 'Every original Hugin topbar and footer feature handler is available in Nodes');
  await parityPage.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
  await parityPage.keyboard.press('Control+k');
  await parityPage.waitForTimeout(150);
  const parityPaletteLabels = await parityPage.locator('.nx-cmd-label').allTextContents();
  await parityPage.keyboard.press('Escape');
  await parityPage.waitForTimeout(100);
  const parityRequiredLabels = ['Try a demo case', 'Teams & Collaboration', 'Toggle light / dark theme', 'Team Access & audit', 'Helper server start / stop', 'Updates & health check', 'System diagnostics', 'Terms & EULA', 'Keyboard shortcut overview', 'About & documentation', 'Team sign-in'];
  check(parityRequiredLabels.every((label) => parityPaletteLabels.indexOf('Global: ' + label) >= 0), 'Command palette includes all original Hugin system features');
  await parityPage.evaluate(() => window.huginNodesOpenDiagnostics());
  await parityPage.waitForTimeout(380);
  const diagModal = await parityPage.evaluate(() => ({
    open: !!document.getElementById('od-om-modal') && document.getElementById('od-om-modal').classList.contains('od-open'),
    diag: !!document.getElementById('diag-section') && document.getElementById('diag-section').open
  }));
  await parityPage.keyboard.press('Escape');
  await parityPage.waitForTimeout(220);
  await parityPage.evaluate(() => window.odShortcutsOpen());
  await parityPage.waitForTimeout(220);
  const shortcutsOpen = await parityPage.evaluate(() => !!document.getElementById('od-shortcuts-modal') && !document.getElementById('od-shortcuts-modal').hidden);
  await parityPage.keyboard.press('Escape');
  await parityPage.waitForTimeout(220);
  const shortcutsClosed = await parityPage.evaluate(() => document.getElementById('od-shortcuts-modal') ? document.getElementById('od-shortcuts-modal').hidden : false);
  check(diagModal.open && diagModal.diag && shortcutsOpen && shortcutsClosed, 'Original About diagnostics and keyboard shortcut overview open and close from Nodes');
  check(parityErrors.length === 0, 'No uncaught parity feature errors (' + parityErrors.slice(0, 2).join(' | ') + ')');
  await parityContext.close();

  /* Workflow Pro pack: extended transforms, batch/loop, step debugging, timeline I/O diff, graph UX and template gallery */
  const proContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC' });
  const proPage = await proContext.newPage();
  const proErrors = [];
  proPage.on('pageerror', (e) => proErrors.push(e.message));
  await proPage.goto('file://' + NODES);
  await proPage.waitForTimeout(2350);
  await proPage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await proPage.waitForTimeout(180);
  await proPage.locator('[data-preload-load]').click();
  await proPage.waitForTimeout(320);
  const proPalette = async (query) => {
    await proPage.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
    await proPage.keyboard.press('Control+k');
    await proPage.waitForTimeout(130);
    await proPage.locator('.nx-cmd-input').fill(query);
    await proPage.waitForTimeout(95);
    await proPage.locator('.nx-cmd-input').press('Enter');
    await proPage.waitForTimeout(280);
  };

  const extendedTransforms = await proPage.evaluate(() => {
    const ev = (op, cfg, inputs) => window.huginNodesEvaluateTransform({ tab: 'transform-tab', data: { transform: Object.assign({ op }, cfg) } }, inputs);
    return {
      yaml: ev('yaml-to-json', {}, ['name: Ada\nskills:\n  - osint\n  - graph\nactive: true']),
      jsonYaml: ev('json-to-yaml', {}, ['{"name":"Ada","skills":["osint"]}']),
      xml: ev('xml-to-json', {}, ['<root><name>Ada</name><item id="1">A</item><item id="2">B</item></root>']),
      html: ev('html-to-text', {}, ['<html><body><h1>Hello</h1><p>World <b>now</b></p><script>x()</script></body></html>']),
      fieldMap: ev('field-map', { map: 'email=contact\nname=fullName' }, ['[{"email":"a@b.c","name":"Ada","age":3}]']),
      fuzzy: ev('fuzzy-dedupe', { threshold: 0.8 }, ['Northwind Maritime\nNorthwind Maritime Ltd\nOther']),
      join: ev('join-keys', { key: 'id' }, ['[{"id":1,"name":"A"},{"id":2,"name":"B"}]', '[{"id":2,"age":9}]']),
      regexReplace: ev('regex-replace', { pattern: 'a@b\\.c', template: 'redacted' }, ['mail a@b.c'])
    };
  });
  const yamlObj = (() => { try { return JSON.parse(extendedTransforms.yaml.output); } catch (e) { return null; } })();
  const xmlObj = (() => { try { return JSON.parse(extendedTransforms.xml.output); } catch (e) { return null; } })();
  const fieldMapArr = (() => { try { return JSON.parse(extendedTransforms.fieldMap.output); } catch (e) { return null; } })();
  const joinArr = (() => { try { return JSON.parse(extendedTransforms.join.output); } catch (e) { return null; } })();
  check(yamlObj && yamlObj.name === 'Ada' && Array.isArray(yamlObj.skills) && yamlObj.skills.length === 2 && /name: Ada/.test(extendedTransforms.jsonYaml.output) && xmlObj && xmlObj.root && xmlObj.root.name === 'Ada' && Array.isArray(xmlObj.root.item) && extendedTransforms.html.output === 'Hello\nWorld now' && fieldMapArr && fieldMapArr[0].contact === 'a@b.c' && fieldMapArr[0].fullName === 'Ada' && extendedTransforms.fuzzy.output === 'Northwind Maritime\nOther' && joinArr && joinArr[1].age === 9 && extendedTransforms.regexReplace.output === 'mail redacted', 'Extended transform operations parse YAML, XML, HTML, field maps, fuzzy dedupe, keyed joins and regex replace');

  /* Batch / Loop node runs a subworkflow once per input row */
  await proPalette('Add transform: Text template');
  const batchSubTr = await proPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  await proPage.locator('#nx-tr-template-' + batchSubTr).fill('[{{input}}]');
  await proPalette('Pack selected nodes as subworkflow');
  await proPage.locator('.nx-prompt-input').fill('Row Wrap');
  await proPage.locator('.nx-prompt-input').press('Enter');
  await proPage.waitForTimeout(380);
  await proPalette('Add batch / loop node');
  const batchNode = await proPage.locator('.nx-node[data-tab="batch-tab"]').first().getAttribute('data-node-id');
  await proPage.locator('#nx-batch-subflow-' + batchNode).selectOption({ index: 1 });
  await proPage.locator('.nx-node[data-node-id="' + batchNode + '"] .nx-node-input').fill('a\nb\nc');
  await proPage.locator('#nx-btn-execute-' + batchNode).click();
  await proPage.waitForTimeout(1200);
  const batchOut = await proPage.locator('.nx-node[data-node-id="' + batchNode + '"] .nx-node-output-preview').textContent();
  const batchToolRow = await proPage.evaluate(() => ({
    subflowExport: !!document.querySelector('[data-subflow-export-one]'),
    panel: !!document.querySelector('.nx-batch-panel'),
    stored: JSON.parse(localStorage.getItem('hugin_nodes_subflows_v1') || '[]').length
  }));
  check(batchOut === '[a]\n[b]\n[c]' && batchToolRow.stored >= 1, 'Batch / Loop node runs a subworkflow once per line and collects outputs');
  await proPage.evaluate(() => window.huginNodesOpenSubflows());
  await proPage.waitForTimeout(160);
  const subflowExportBtn = await proPage.locator('[data-subflow-export-one]').count();
  await proPage.locator('.nx-subflow-overlay .nx-template-close').click();
  await proPage.waitForTimeout(100);
  check(subflowExportBtn >= 1, 'Subworkflow manager can export individual components');

  /* Step-through debugging, breakpoints, re-run downstream and run input/output diff */
  await proPalette('Add transform: Text template');
  const dbgNode = await proPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  await proPage.locator('#nx-tr-template-' + dbgNode).fill('OK:{{input}}');
  await proPage.locator('.nx-node[data-node-id="' + dbgNode + '"] .nx-node-input').fill('one');
  await proPage.evaluate((id) => window.huginNodesToggleBreakpoint(id), dbgNode);
  await proPage.waitForTimeout(120);
  await proPalette('Run from selected node');
  await proPage.waitForTimeout(380);
  const debugPause = await proPage.evaluate(() => ({ state: window.huginNodesDebugState(), bar: !!document.querySelector('.nx-debug-bar'), hasStep: !!document.querySelector('[data-debug-step]'), hasContinue: !!document.querySelector('[data-debug-continue]') }));
  await proPage.locator('[data-debug-step]').click();
  await proPage.waitForTimeout(620);
  const debugStepOut = await proPage.locator('.nx-node[data-node-id="' + dbgNode + '"] .nx-node-output-preview').textContent();
  const debugDone = await proPage.evaluate(() => window.huginNodesDebugState());
  await proPage.locator('.nx-node[data-node-id="' + dbgNode + '"] .nx-node-input').fill('two');
  await proPage.evaluate((id) => { const h = document.querySelector('.nx-node[data-node-id="' + id + '"] .nx-node-header'); h.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }, dbgNode);
  await proPage.waitForTimeout(100);
  await proPalette('Run from selected node');
  await proPage.waitForTimeout(380);
  const debugPause2 = await proPage.evaluate(() => window.huginNodesDebugState());
  await proPage.locator('[data-debug-continue]').click();
  await proPage.waitForTimeout(620);
  const debugOutputs = await proPage.evaluate(() => JSON.parse(localStorage.getItem('hugin_nodes_workflow_runs_v1') || '[]').slice(0, 2).map((r) => r.steps && r.steps[0] ? { input: r.steps[0].input, output: r.steps[0].output } : null));
  await proPage.evaluate(() => window.huginNodesOpenRunTimeline());
  await proPage.waitForTimeout(200);
  await proPage.locator('#nx-tl-compare').selectOption({ index: 2 });
  await proPage.waitForTimeout(220);
  const ioDiffCount = await proPage.locator('.nx-tl-io-diff').count();
  const stepIoCount = await proPage.locator('.nx-tl-step-io').count();
  await proPage.locator('.nx-run-timeline-overlay .nx-template-close').click();
  await proPage.waitForTimeout(100);
  check(debugPause.bar && debugPause.hasStep && debugPause.hasContinue && debugPause.state && debugPause.state.paused && debugPause.state.reason === 'breakpoint' && !debugDone && debugStepOut === 'OK:one' && debugPause2 && debugPause2.reason === 'breakpoint' && debugOutputs.length >= 2 && debugOutputs[0].input === 'two' && debugOutputs[0].output === 'OK:two' && debugOutputs[1].input === 'one' && debugOutputs[1].output === 'OK:one' && ioDiffCount >= 1 && stepIoCount >= 1, 'Step-through debug pauses at breakpoints, steps one node, continues and compares input/output between runs');

  /* Grid/minimap controls, connection labels, rewiring and isolated focus */
  const gridState = await proPage.evaluate(() => {
    const before = window.huginNodesGetSnapToGrid();
    window.huginNodesCycleGridSize();
    const sized = window.huginNodesGetSnapToGrid();
    window.huginNodesToggleSnapToGrid();
    const off = window.huginNodesGetSnapToGrid();
    const classOff = document.querySelector('.nx-canvas').classList.contains('nx-grid-hidden');
    window.huginNodesToggleSnapToGrid();
    window.huginNodesSetSnapToGrid(true);
    return { before, sized, off, classOff, btn: !!document.querySelector('.nx-grid-toggle'), pressed: document.querySelector('.nx-grid-toggle').getAttribute('aria-pressed') };
  });
  check(gridState.before.snap && gridState.before.size === 20 && gridState.sized.size === 40 && !gridState.off.snap && gridState.classOff && gridState.btn && gridState.pressed === 'true', 'Snap to grid can be toggled and resized with a toolbar control and grid visual');

  await proPalette('Add transform: Text template');
  const thirdNode = await proPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  await proPage.evaluate(() => { const f = document.querySelector('.nx-fit-view'); if (f) f.click(); });
  await proPage.waitForTimeout(220);
  const nodeTabs = await proPage.evaluate(() => Array.from(document.querySelectorAll('.nx-node')).map((e) => ({ id: e.getAttribute('data-node-id'), tab: e.getAttribute('data-tab') })));
  const genNode = nodeTabs.find((n) => n.tab === 'generator-tab').id;
  const caseNode = nodeTabs.find((n) => n.tab === 'case-tab').id;
  const proPo = await proPage.locator('.nx-node[data-node-id="' + genNode + '"] .nx-port.output').first().boundingBox();
  const proPi = await proPage.locator('.nx-node[data-node-id="' + caseNode + '"] .nx-port.input').first().boundingBox();
  await proPage.mouse.move(proPo.x + proPo.width / 2, proPo.y + proPo.height / 2);
  await proPage.mouse.down();
  await proPage.mouse.move(proPi.x + proPi.width / 2, proPi.y + proPi.height / 2, { steps: 10 });
  await proPage.mouse.up();
  await proPage.waitForTimeout(240);
  const proConnId = await proPage.locator('.nx-connection.connected').first().getAttribute('data-conn-id');
  const labelSet = await proPage.evaluate((id) => window.huginNodesSetConnectionLabel(id, 'evidence flow'), proConnId);
  await proPage.waitForTimeout(150);
  const edgeLabel = await proPage.locator('.nx-connection-label.custom').textContent();
  const rewired = await proPage.evaluate(({ id, genNode, thirdNode }) => window.huginNodesRewireConnection(id, genNode, 'output', thirdNode, 'input'), { id: proConnId, genNode, thirdNode });
  await proPage.waitForTimeout(250);
  const rewireInfo = await proPage.evaluate((id) => {
    const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}');
    const c = (g.connections || []).find((x) => x.id === id);
    return c ? { toNode: c.toNode, label: c.label } : null;
  }, proConnId);
  await proPage.evaluate((id) => {
    const h = document.querySelector('.nx-node[data-node-id="' + id + '"] .nx-node-header');
    h.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  }, thirdNode);
  await proPage.waitForTimeout(120);
  await proPage.evaluate((id) => window.huginNodesIsolateChain(id), thirdNode);
  await proPage.waitForTimeout(230);
  const isolateState = await proPage.evaluate((thirdNode) => {
    const sel = document.querySelector('.nx-node[data-node-id="' + thirdNode + '"]');
    const dimmed = Array.from(document.querySelectorAll('.nx-node.nx-dimmed'));
    return { body: document.body.classList.contains('nx-focus-isolated'), state: window.huginNodesFocusState(), selectedVisible: sel ? getComputedStyle(sel).visibility !== 'hidden' : false, dimmedHidden: dimmed.length > 0 && dimmed.every((el) => getComputedStyle(el).visibility === 'hidden') };
  }, thirdNode);
  await proPalette('Clear focus filter');
  await proPage.waitForTimeout(160);
  check(labelSet && edgeLabel === 'evidence flow' && rewired && rewireInfo && rewireInfo.toNode === thirdNode && rewireInfo.label === 'evidence flow' && isolateState.body && isolateState.state && isolateState.state.hide && isolateState.selectedVisible && isolateState.dimmedHidden, 'Connections show editable labels, can be rewired to another node and focus isolation hides unrelated nodes');

  /* Template gallery previews, search, built-in insertion and per-item preset export */
  await proPage.evaluate(() => window.huginNodesOpenTemplateGallery());
  await proPage.waitForTimeout(200);
  const galleryAll = await proPage.evaluate(() => ({
    cards: document.querySelectorAll('.nx-template-card').length,
    previews: document.querySelectorAll('.nx-template-preview svg').length,
    search: !!document.querySelector('#nx-template-search')
  }));
  await proPage.locator('#nx-template-search').fill('domain recon');
  await proPage.waitForTimeout(150);
  const galleryFiltered = await proPage.evaluate(() => ({ cards: document.querySelectorAll('.nx-template-card').length, name: (document.querySelector('.nx-template-card strong') || {}).textContent || '' }));
  await proPage.locator('[data-builtin-template-index]').first().click();
  await proPage.waitForTimeout(350);
  const builtinAdded = await proPage.evaluate(() => document.querySelectorAll('.nx-node').length);
  await proPage.evaluate((id) => {
    const h = document.querySelector('.nx-node[data-node-id="' + id + '"] .nx-node-header');
    h.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  }, dbgNode);
  await proPage.waitForTimeout(100);
  await proPalette('Save selected node as preset');
  await proPage.locator('.nx-prompt-input').fill('Debug preset');
  await proPage.locator('.nx-prompt-input').press('Enter');
  await proPage.waitForTimeout(180);
  await proPalette('Manage node presets');
  await proPage.waitForTimeout(180);
  const presetExportBtn = await proPage.locator('[data-variant-export-one]').count();
  await proPage.locator('.nx-variant-overlay .nx-template-close').click();
  await proPage.waitForTimeout(100);
  check(galleryAll.cards >= 10 && galleryAll.previews === galleryAll.cards && galleryAll.search && galleryFiltered.cards === 1 && galleryFiltered.name === 'Domain recon flow' && builtinAdded >= 5 && presetExportBtn >= 1, 'Template gallery offers previews, search and built-in flow insertion, and node presets can be exported individually');
  check(proErrors.length === 0, 'No uncaught workflow pro pack errors (' + proErrors.slice(0, 2).join(' | ') + ')');
  await proContext.close();

  /* Governance & local-first pack: triggers, error policy, local AI, case handoff, collaboration and audit */
  const govContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC' });
  const govPage = await govContext.newPage();
  const govErrors = [];
  govPage.on('pageerror', (e) => govErrors.push(e.message));
  await govPage.goto('file://' + NODES);
  await govPage.waitForTimeout(2350);
  await govPage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await govPage.waitForTimeout(180);
  await govPage.locator('[data-preload-load]').click();
  await govPage.waitForTimeout(320);
  const govPalette = async (query) => {
    await govPage.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
    await govPage.keyboard.press('Control+k');
    await govPage.waitForTimeout(130);
    await govPage.locator('.nx-cmd-input').fill(query);
    await govPage.waitForTimeout(95);
    await govPage.locator('.nx-cmd-input').press('Enter');
    await govPage.waitForTimeout(280);
  };
  const govEnsureInspector = async () => {
    if (await govPage.evaluate(() => document.body.classList.contains('nx-inspector-collapsed'))) {
      await govPage.locator('.nx-inspector-handle').click();
      await govPage.waitForTimeout(220);
    }
    await govPage.evaluate(() => { document.querySelectorAll('.nx-inspector details').forEach((d) => { d.open = true; }); });
    await govPage.waitForTimeout(70);
  };
  const govSelectNode = async (id) => {
    await govPage.evaluate((nodeId) => {
      const h = document.querySelector('.nx-node[data-node-id="' + nodeId + '"] .nx-node-header');
      if (h) h.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    }, id);
    await govPage.waitForTimeout(130);
  };

  /* Cron, webhook and local file trigger configuration */
  await govPalette('Add transform: Text template');
  const trigNode = await govPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  await govPage.waitForTimeout(120);
  await govSelectNode(trigNode);
  await govEnsureInspector();
  await govPage.locator('#nx-insp-trigger-type-' + trigNode).selectOption('cron');
  await govPage.waitForTimeout(100);
  await govPage.locator('#nx-insp-trigger-cron-' + trigNode).fill('5 3 * * *');
  await govPage.locator('#nx-insp-trigger-cron-' + trigNode).dispatchEvent('change');
  await govPage.waitForTimeout(180);
  const cronUi = await govPage.evaluate((id) => ({
    trig: window.huginNodesTriggerFor(id),
    valid: window.huginNodesValidateCron('5 3 * * *'),
    bad: window.huginNodesValidateCron('bad'),
    match: window.huginNodesCronMatches('5 3 * * *', new Date(2026, 0, 1, 3, 5)),
    next: window.huginNodesNextCronRun('*/5 * * * *', new Date(2026, 0, 1, 3, 2)),
    hint: (document.getElementById('nx-insp-trigger-hint-' + id) || {}).textContent || ''
  }), trigNode);
  await govPage.locator('#nx-insp-trigger-type-' + trigNode).selectOption('webhook');
  await govPage.waitForTimeout(170);
  const webhookUrl = await govPage.evaluate((id) => ({
    trig: window.huginNodesTriggerFor(id),
    url: document.getElementById('nx-insp-trigger-webhook-' + id) ? document.getElementById('nx-insp-trigger-webhook-' + id).value : window.huginNodesWebhookUrl(id)
  }), trigNode);
  await govPage.locator('#nx-insp-trigger-type-' + trigNode).selectOption('file');
  await govPage.waitForTimeout(100);
  await govPage.evaluate(() => { window.showOpenFilePicker = undefined; });
  fs.writeFileSync('/tmp/opencode/hugin-watch-test.txt', 'watch payload');
  const [watchChooser] = await Promise.all([
    govPage.waitForEvent('filechooser'),
    govPage.locator('#nx-insp-trigger-pick-' + trigNode).click()
  ]);
  await watchChooser.setFiles('/tmp/opencode/hugin-watch-test.txt');
  await govPage.waitForTimeout(280);
  const fileUi = await govPage.evaluate((id) => ({ trig: window.huginNodesTriggerFor(id), shown: (document.getElementById('nx-insp-trigger-file-' + id) || {}).value || '', next: window.huginNodesTriggerNextRun(window.huginNodesTriggerFor(id)) }), trigNode);
  await govPage.locator('#nx-insp-trigger-change-' + trigNode).check();
  await govPage.waitForTimeout(100);
  const changeOnly = await govPage.evaluate((id) => window.huginNodesTriggerFor(id).onChangeOnly, trigNode);
  check(cronUi.valid && !cronUi.bad && cronUi.match && cronUi.next === '2026-01-01T03:05:00.000Z' && cronUi.trig.type === 'cron' && cronUi.trig.cron === '5 3 * * *' && /Next run/.test(cronUi.hint) && webhookUrl.trig.type === 'webhook' && /^wh_/.test(webhookUrl.trig.webhookToken || '') && /\/trigger\/webhook\?hook=/.test(webhookUrl.url) && fileUi.trig.type === 'file' && fileUi.trig.fileName === 'hugin-watch-test.txt' && fileUi.next.indexOf('Watching hugin-watch-test.txt') === 0 && changeOnly === true, 'Cron, local helper webhook and local file triggers are configured with next-run hints and change-only filtering');

  /* Error handling: retries, fallback and rate limit */
  await govPage.evaluate(() => {
    window.__flakyGov = 0;
    window.HuginNodes.registerNodeType({ id: 'flaky-gov', title: 'Flaky Gov Node', run: function (input) {
      window.__flakyGov++;
      if (window.__flakyGov === 1) throw new Error('transient failure');
      return 'RETRY:' + input;
    } });
  });
  await govPalette('Add extension node: Flaky Gov Node');
  const flakyNode = await govPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  await govPage.waitForTimeout(140);
  await govSelectNode(flakyNode);
  await govEnsureInspector();
  await govPage.locator('.nx-node[data-node-id="' + flakyNode + '"] .nx-node-input').fill('abc');
  await govPage.locator('#nx-insp-err-retries-' + flakyNode).fill('1');
  await govPage.locator('#nx-insp-err-delay-' + flakyNode).fill('25');
  await govPage.locator('#nx-insp-err-rate-' + flakyNode).fill('40');
  await govPage.waitForTimeout(100);
  await govSelectNode(flakyNode);
  await govPalette('Run from selected node');
  await govPage.waitForTimeout(1300);
  const retryResult = await govPage.evaluate((id) => ({
    attempts: window.__flakyGov,
    out: (document.querySelector('.nx-node[data-node-id="' + id + '"] .nx-node-output-preview') || {}).textContent || '',
    cfg: window.huginNodesGetErrorConfig(id)
  }), flakyNode);
  await govPalette('Add transform: Extract JSON field');
  const fallbackNode = await govPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  await govPage.waitForTimeout(140);
  await govSelectNode(fallbackNode);
  await govEnsureInspector();
  await govPage.locator('.nx-node[data-node-id="' + fallbackNode + '"] .nx-node-input').fill('not valid json');
  await govPage.locator('#nx-insp-err-policy-' + fallbackNode).selectOption('fallback');
  await govPage.locator('#nx-insp-err-fallback-' + fallbackNode).fill('FALLBACK');
  await govPage.waitForTimeout(100);
  await govSelectNode(fallbackNode);
  await govPalette('Run from selected node');
  await govPage.waitForTimeout(600);
  const fallbackResult = await govPage.evaluate((id) => ({
    out: (document.querySelector('.nx-node[data-node-id="' + id + '"] .nx-node-output-preview') || {}).textContent || '',
    cfg: window.huginNodesGetErrorConfig(id),
    status: (document.querySelector('.nx-node[data-node-id="' + id + '"] .nx-node-status-label') || {}).textContent || ''
  }), fallbackNode);
  check(retryResult.attempts === 2 && retryResult.out === 'RETRY:abc' && retryResult.cfg.retries === 1 && retryResult.cfg.rateLimitMs === 40 && fallbackResult.out === 'FALLBACK' && fallbackResult.cfg.policy === 'fallback' && /Fallback/i.test(fallbackResult.status), 'Error policy retries failed nodes, applies rate limit settings and falls back to configured output');

  /* Local AI and local embeddings nodes */
  await govPalette('Add local Ollama AI node');
  const localAiNode = await govPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  await govPage.waitForTimeout(140);
  await govSelectNode(localAiNode);
  await govEnsureInspector();
  const localAiPanel = await govPage.evaluate((id) => ({ panel: !!document.querySelector('.nx-localai-panel'), cfg: window.huginNodesGetLocalAiConfig(id) }), localAiNode);
  await govPage.locator('.nx-node[data-node-id="' + localAiNode + '"] .nx-node-input').fill('Hello local model');
  await govPage.evaluate(() => {
    window.fetch = async (url, opt) => {
      if (String(url).includes('/api/generate')) return new Response(JSON.stringify({ response: 'LOCAL:' + JSON.parse(opt.body).prompt }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      if (String(url).includes('/api/embeddings')) return new Response(JSON.stringify({ embedding: [0.1, 0.2, 0.3] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      return new Response('{}', { status: 404 });
    };
  });
  await govPage.locator('#nx-btn-execute-' + localAiNode).click();
  await govPage.waitForTimeout(480);
  const localAiOut = await govPage.locator('.nx-node[data-node-id="' + localAiNode + '"] .nx-node-output-preview').textContent();
  await govPalette('Add local embedding node');
  const embedNode = await govPage.locator('.nx-node.selected').first().getAttribute('data-node-id');
  await govPage.waitForTimeout(140);
  await govSelectNode(embedNode);
  await govEnsureInspector();
  await govPage.locator('.nx-node[data-node-id="' + embedNode + '"] .nx-node-input').fill('embed me');
  await govPage.locator('#nx-btn-execute-' + embedNode).click();
  await govPage.waitForTimeout(480);
  const embedOut = await govPage.locator('.nx-node[data-node-id="' + embedNode + '"] .nx-node-output-preview').textContent();
  check(localAiPanel.panel && localAiPanel.cfg.endpoint === 'http://127.0.0.1:11434' && localAiOut === 'LOCAL:Hello local model' && embedOut === '[0.1,0.2,0.3]', 'Local AI and local embedding nodes call localhost Ollama only on explicit run and return text or JSON embeddings');

  /* Case handoff preview, evidence hash, custody and case package export */
  await govSelectNode(fallbackNode);
  await govEnsureInspector();
  await govPage.locator('#nx-btn-sendcase-' + fallbackNode).click();
  await govPage.waitForTimeout(220);
  const handoffUi = await govPage.evaluate(() => ({
    open: !!document.querySelector('#nx-handoff-overlay'),
    preview: (document.querySelector('#nx-handoff-preview-text') || {}).textContent || '',
    target: (document.querySelector('.nx-handoff-target') || {}).textContent || '',
    send: !!document.querySelector('#nx-handoff-send'),
    exportBtn: !!document.querySelector('#nx-handoff-export'),
    targetSelect: !!document.querySelector('#nx-handoff-case'),
    targetOptions: Array.from(document.querySelectorAll('#nx-handoff-case option')).map((o) => o.value)
  }));
  const [pkgDownload] = await Promise.all([
    govPage.waitForEvent('download'),
    govPage.locator('#nx-handoff-export').click()
  ]);
  await govPage.locator('#nx-handoff-title').fill('Gov handoff evidence');
  await govPage.locator('#nx-handoff-tags').fill('nodes,evidence');
  await govPage.locator('#nx-handoff-case').selectOption('__new__');
  await govPage.locator('#nx-handoff-send').click();
  await govPage.waitForTimeout(900);
  const handoffSaved = await govPage.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
    const c = (d.cases || []).find((x) => (x.findings || []).some((f) => f.title === 'Gov handoff evidence'));
    const f = c ? c.findings.find((x) => x.title === 'Gov handoff evidence') : null;
    const log = JSON.parse(localStorage.getItem('hugin_nodes_handoffs_v1') || '[]');
    return {
      caseTitle: c ? c.title : '',
      finding: f ? { title: f.title, sha: f.evidence && f.evidence[0] ? f.evidence[0].sha256 : '', tags: f.tags } : null,
      custody: c ? (c.custody || []).length : 0,
      handoffLog: log.length,
      overlayClosed: !document.querySelector('#nx-handoff-overlay')
    };
  });
  check(handoffUi.open && handoffUi.preview === 'FALLBACK' && /Target case/i.test(handoffUi.target) && handoffUi.targetSelect && handoffUi.targetOptions.includes('__new__') && handoffUi.send && handoffUi.exportBtn && /hugin-case-package/.test(pkgDownload.suggestedFilename()) && handoffSaved.finding && handoffSaved.finding.title === 'Gov handoff evidence' && handoffSaved.caseTitle === 'Gov handoff evidence case' && /^[a-f0-9]{64}$/.test(handoffSaved.finding.sha) && handoffSaved.custody >= 2 && handoffSaved.handoffLog >= 1 && handoffSaved.overlayClosed, 'Case handoff picks an existing or new target case, previews before saving, hashes evidence with SHA-256, appends custody and exports a case package');

  /* Edge comments and offline sync queue visibility */
  const gpo = await govPage.locator('.nx-node[data-tab="generator-tab"] .nx-port.output').first().boundingBox();
  const gpi = await govPage.locator('.nx-node[data-tab="case-tab"] .nx-port.input').first().boundingBox();
  await govPage.mouse.move(gpo.x + gpo.width / 2, gpo.y + gpo.height / 2);
  await govPage.mouse.down();
  await govPage.mouse.move(gpi.x + gpi.width / 2, gpi.y + gpi.height / 2, { steps: 10 });
  await govPage.mouse.up();
  await govPage.waitForTimeout(240);
  const edgeConnId = await govPage.locator('.nx-connection.connected').first().getAttribute('data-conn-id');
  const edgeAdded = await govPage.evaluate((id) => window.huginNodesAddConnectionComment(id, 'edge review note'), edgeConnId);
  await govPage.waitForTimeout(260);
  const edgeLabelText = await govPage.locator('.nx-connection-label').first().textContent();
  const edgeSaved = await govPage.evaluate((id) => {
    const g = JSON.parse(localStorage.getItem('hugin_nodes_graph_v1') || '{}');
    const c = (g.connections || []).find((x) => x.id === id);
    return c && c.comments ? c.comments : [];
  }, edgeConnId);
  const queueResult = await govPage.evaluate(() => { window.huginNodesQueueGraphSync('offline test'); return window.huginNodesGraphSyncQueue(); });
  await govPage.evaluate(() => window.huginNodesOpenGraphSync());
  await govPage.waitForTimeout(180);
  const gsyncText = await govPage.locator('#nx-gsync-status').textContent();
  await govPage.locator('.nx-graphsync-overlay .nx-template-close').click();
  await govPage.waitForTimeout(90);
  check(edgeAdded && /💬1/.test(edgeLabelText) && edgeSaved.length === 1 && edgeSaved[0].text === 'edge review note' && queueResult.count >= 1 && /Offline \/ retry queue/i.test(gsyncText) && /pending/.test(gsyncText), 'Connections carry team comments and the graph sync panel shows a visible offline retry queue');

  /* Redaction transform, audit log, encrypted backup prompt and network egress preflight */
  const redactEval = await govPage.evaluate(() => window.huginNodesEvaluateTransform({ tab: 'transform-tab', data: { transform: { op: 'redact' } } }, ['mail a@b.com ip 1.2.3.4']));
  check(redactEval.status === 'complete' && /\[redacted-email\]/.test(redactEval.output) && /\[redacted-ip\]/.test(redactEval.output), 'Redact transform masks sensitive values before downstream export');
  await govPage.evaluate(() => window.huginNodesRecordAudit('gov_test_action', 'recorded audit detail'));
  await govPage.waitForTimeout(250);
  await govPage.evaluate(() => window.huginNodesOpenAuditLog());
  await govPage.waitForTimeout(200);
  await govPage.locator('[data-audit-verify]').click();
  await govPage.waitForTimeout(320);
  const auditUi = await govPage.evaluate(() => ({
    rows: document.querySelectorAll('#nx-audit-local .nx-audit-row').length,
    msg: (document.querySelector('#nx-audit-msg') || {}).textContent || '',
    detail: (document.querySelector('#nx-audit-local') || {}).textContent || ''
  }));
  await govPage.locator('.nx-audit-overlay .nx-template-close').click();
  await govPage.waitForTimeout(80);
  const egressPlan = await govPage.evaluate(() => {
    window.huginNodesOpenEgress(null);
    const p = window.huginNodesEgressPlan(null);
    return p;
  });
  await govPage.waitForTimeout(200);
  const egressUi = await govPage.evaluate(() => ({
    overlay: !!document.querySelector('#nx-egress-overlay'),
    rows: document.querySelectorAll('.nx-egress-row').length,
    external: document.querySelectorAll('.nx-egress-row.external').length,
    local: document.querySelectorAll('.nx-egress-row.local').length,
    summary: (document.querySelector('.nx-egress-summary') || {}).textContent || ''
  }));
  await govPage.locator('.nx-egress-overlay .nx-template-close').click();
  await govPage.waitForTimeout(80);
  await govPage.evaluate(() => window.huginNodesPromptEncryptedBackup());
  await govPage.waitForTimeout(180);
  const promptVisible = await govPage.locator('.nx-prompt-input').count();
  if (promptVisible) {
    await govPage.locator('.nx-prompt-input').fill('gov-passphrase');
    await govPage.locator('.nx-prompt-input').press('Enter');
    await govPage.waitForTimeout(800);
  }
  const auditAfterBackup = await govPage.evaluate(() => {
    const arr = JSON.parse(localStorage.getItem('hugin_nodes_audit_v1') || '[]');
    return { actions: arr.map((e) => e.action), last: arr.length ? arr[arr.length - 1] : null };
  });
  check(auditUi.rows >= 2 && /Chain valid/i.test(auditUi.msg) && /recorded audit detail/.test(auditUi.detail) && egressUi.overlay && egressUi.rows >= 3 && egressUi.external >= 1 && egressUi.local >= 2 && egressPlan.externalCount >= 1 && promptVisible >= 1 && auditAfterBackup.actions.indexOf('encrypted_backup') >= 0, 'Workspace audit log verifies the local hash chain, encrypted backup prompt records an audit entry and network egress preflight lists local/external destinations');
  check(govErrors.length === 0, 'No uncaught governance pack errors (' + govErrors.slice(0, 2).join(' | ') + ')');
  await govContext.close();

  /* Always start on the default workspace (profile + desktop) */
  const defaultContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC' });
  const defaultPage = await defaultContext.newPage();
  const defaultErrors = [];
  defaultPage.on('pageerror', (e) => defaultErrors.push(e.message));
  await defaultPage.goto('file://' + NODES);
  await defaultPage.waitForTimeout(2400);
  await defaultPage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await defaultPage.waitForTimeout(250);
  await defaultPage.locator('[data-preload-load]').click();
  await defaultPage.waitForTimeout(400);
  const defaultFavsCount = await defaultPage.locator('.nx-fav-btn').count();
  await defaultPage.keyboard.press('Control+k');
  await defaultPage.waitForTimeout(140);
  await defaultPage.locator('.nx-cmd-input').fill('Add transform');
  await defaultPage.waitForTimeout(120);
  await defaultPage.locator('.nx-cmd-input').press('Enter');
  await defaultPage.waitForTimeout(350);
  const editedDefaultNodes = await defaultPage.locator('.nx-node').count();
  await defaultPage.locator('.nx-profile-dock-btn[data-profile-dock-id="personal"]').click();
  await defaultPage.waitForTimeout(400);
  const switchedAway = await defaultPage.evaluate(() => {
    const pd = JSON.parse(localStorage.getItem('hugin_nodes_profiles_v1') || '{}');
    const ds = JSON.parse(localStorage.getItem('hugin_nodes_desktops_v1') || '{}');
    return { active: pd.active, deskProfile: ((ds.desktops || []).find((d) => d.id === ds.active) || {}).profileId || '' };
  });
  await defaultPage.reload();
  await defaultPage.waitForTimeout(2400);
  await defaultPage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await defaultPage.waitForTimeout(250);
  const preloadDefaultActive = await defaultPage.evaluate(() => {
    const pd = JSON.parse(localStorage.getItem('hugin_nodes_profiles_v1') || '{}');
    const ds = JSON.parse(localStorage.getItem('hugin_nodes_desktops_v1') || '{}');
    return { active: pd.active, deskProfile: ((ds.desktops || []).find((d) => d.id === ds.active) || {}).profileId || '' };
  });
  await defaultPage.locator('[data-preload-load]').click();
  await defaultPage.waitForTimeout(420);
  const afterDefaultReload = await defaultPage.evaluate(() => ({
    activeDock: (document.querySelector('.nx-profile-dock-btn.active') || {}).getAttribute ? document.querySelector('.nx-profile-dock-btn.active').getAttribute('data-profile-dock-id') : '',
    starts: document.querySelectorAll('.nx-node-start').length,
    nodes: document.querySelectorAll('.nx-node').length,
    icons: document.querySelectorAll('.nx-fav-btn').length,
    activeProfile: JSON.parse(localStorage.getItem('hugin_nodes_profiles_v1') || '{}').active,
    freshCheckpoint: JSON.parse(localStorage.getItem('hugin_nodes_checkpoints_v1') || '[]').some((c) => /Before fresh start/i.test(c.name || ''))
  }));
  check(editedDefaultNodes === 3 && switchedAway.active !== 'default' && switchedAway.deskProfile !== 'default' && preloadDefaultActive.active === 'default' && preloadDefaultActive.deskProfile === 'default' && afterDefaultReload.activeDock === 'default' && afterDefaultReload.activeProfile === 'default' && afterDefaultReload.starts === 2 && afterDefaultReload.nodes === 2 && afterDefaultReload.icons === defaultFavsCount && afterDefaultReload.freshCheckpoint && defaultErrors.length === 0, 'App always relaunches on the default profile and desktop and resets to a fresh start workspace with a backup checkpoint');
  await defaultContext.close();

  /* Mobile layout: controls stay inside the viewport and start nodes are visible */
  const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'UTC' });
  const mobilePage = await mobileContext.newPage();
  const mobileErrors = [];
  mobilePage.on('pageerror', (e) => mobileErrors.push(e.message));
  await mobilePage.goto('file://' + NODES);
  await mobilePage.waitForTimeout(2400);
  await mobilePage.evaluate(() => {
    const b = document.getElementById('od-bootscreen'); if (b) b.remove();
    const e = document.getElementById('od-eula-overlay'); if (e) e.remove();
  });
  await mobilePage.waitForTimeout(250);
  const mobilePreload = await mobilePage.evaluate(() => {
    const el = document.getElementById('nx-preload');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const card = el.querySelector('.nx-preload-card');
    const cr = card ? card.getBoundingClientRect() : null;
    return { visible: !el.hidden, within: r.left >= 0 && r.top >= 0 && r.right <= window.innerWidth + 1 && r.bottom <= window.innerHeight + 1, cardWithin: !!cr && cr.left >= 0 && cr.right <= window.innerWidth + 1 };
  });
  check(mobilePreload && mobilePreload.visible && mobilePreload.within && mobilePreload.cardWithin, 'Preload screen fits the mobile viewport');
  await mobilePage.locator('[data-preload-load]').click();
  await mobilePage.waitForTimeout(300);
  const mobile = await mobilePage.evaluate(() => {
    const within = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= window.innerWidth + 1 && r.bottom <= window.innerHeight + 1; };
    const nodes = Array.from(document.querySelectorAll('.nx-node'));
    return {
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      addVisible: within(document.querySelector('.nx-add-btn')),
      controlsVisible: within(document.querySelector('.nx-view-controls')),
      hintHidden: getComputedStyle(document.querySelector('.nx-hint')).display === 'none',
      factsCollapsed: document.querySelector('.nx-facts-card') ? document.querySelector('.nx-facts-card').classList.contains('collapsed') : false,
      factsHidden: (() => { const f = document.querySelector('.nx-facts-card'); if (!f) return true; const r = f.getBoundingClientRect(); return !!f.hidden || getComputedStyle(f).display === 'none' || r.width === 0; })(),
      topBarVisible: within(document.querySelector('.nx-top-bar')),
      bottomBarVisible: within(document.querySelector('.nx-bottom-bar')),
      startVisible: nodes.length === 2 && nodes.every((n) => { const r = n.getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth + 1 && r.top >= 0 && r.bottom <= window.innerHeight + 1; })
    };
  });
  check(mobile.overflow <= 0 && mobile.addVisible && mobile.controlsVisible, 'Mobile Nodes layout keeps add and view controls inside the viewport');
  check(mobile.hintHidden && mobile.startVisible && mobile.factsHidden && mobile.topBarVisible && mobile.bottomBarVisible, 'Mobile Nodes hides the long hint and absent case Facts card, keeps both bars in view and shows both start nodes');
  await mobilePage.locator('.nx-add-btn').click();
  await mobilePage.waitForTimeout(120);
  const mobilePicker = await mobilePage.evaluate(() => {
    const menu = document.querySelector('.nx-context-menu');
    if (!menu) return { ok: false };
    const r = menu.getBoundingClientRect();
    return { ok: r.left >= 0 && r.right <= window.innerWidth + 1 && r.top >= 0 && r.bottom <= window.innerHeight + 1, count: menu.querySelectorAll('.nx-context-menu-item').length };
  });
  check(mobilePicker.ok && mobilePicker.count === 14, 'Mobile module library fits the screen with all 14 modules');
  const mobileCapture = await mobilePage.evaluate(() => { const b = document.getElementById('nx-mobile-capture'); if (!b) return { ok: false }; const r = b.getBoundingClientRect(); return { ok: getComputedStyle(b).display !== 'none' && r.width > 20 && r.right <= window.innerWidth + 1 && r.bottom <= window.innerHeight + 1 }; });
  check(mobileCapture.ok, 'Mobile workspace shows a quick Capture button inside the viewport');
  check(mobileErrors.length === 0, 'No uncaught mobile page errors (' + mobileErrors.slice(0, 2).join(' | ') + ')');
  await mobileContext.close();

  /* No uncaught page errors */
  check(errors.length === 0, 'No uncaught page errors (' + errors.slice(0, 2).join(' | ') + ')');

  await context.close();
  await browser.close();

  if (failures) {
    console.error('\nnodes test: ' + failures + ' failure(s)');
    process.exit(1);
  }
  console.log('\nnodes test: all checks passed');
})().catch((e) => { console.error('FAIL  nodes test crashed: ' + (e && e.stack || e)); process.exit(1); });
