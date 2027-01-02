/* Shared workspace-mode bridge: keeps Original Hugin (Hugin.html) and the Hugin Nodes
   canvas (Hugin_Nodes.html) on the same local data pipeline. Cases, findings, evidence,
   facts handoff, entity graph, auth and settings live in shared localStorage keys; this
   module synchronises the active case and adds a handoff record when switching modes. */
(function () {
  'use strict';

  var MODE_KEY = 'hugin_workspace_mode_v1';
  var HANDOFF_KEY = 'hugin_mode_handoff_v1';
  var INBOX_KEY = 'hugin_nodes_inbox_v1';
  var HANDOFF_MAX_AGE_MS = 30 * 60 * 1000;
  var PRIMARY_INPUT_IDS = {
    'dashboard-tab': 'od-e360-query',
    'generator-tab': 'dork-quick',
    'geo-tab': 'gt-input',
    'bc-net-tab': 'od-rdap-input',
    'bc-img-tab': 'ai-img-url',
    'bc-id-tab': 'od-bc-q-id',
    'er-map-tab': 'er-node-name',
    'case-tab': 'od-ctx-target',
    'ai-tab': 'ai-input',
    'api-tab': 'api-proxy-url',
    'user-tab': 'od-user-filter',
    'tools-tab': 'tool-input'
  };

  function lsGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  function lsSet(key, value) {
    try { localStorage.setItem(key, value); return true; } catch (e) { return false; }
  }

  function fileName() {
    try { return String(location.pathname || '').split('/').pop() || ''; } catch (e) { return ''; }
  }

  function currentMode() {
    if (document.documentElement && document.documentElement.classList.contains('hugin-nodes')) return 'nodes';
    if (document.body && document.body.classList.contains('hugin-nodes')) return 'nodes';
    return /nodes/i.test(fileName()) ? 'nodes' : 'original';
  }

  function storedMode() {
    return lsGet(MODE_KEY) === 'original' ? 'original' : 'nodes';
  }

  function setStoredMode(mode) {
    var next = mode === 'original' ? 'original' : 'nodes';
    lsSet(MODE_KEY, next);
    return next;
  }

  function targetFile(mode) {
    return mode === 'original' ? 'Hugin.html' : 'Hugin_Nodes.html';
  }

  function readActiveCase() {
    var id = '';
    var link = null;
    try { link = JSON.parse(lsGet('hugin_invest_link_v1') || 'null'); } catch (e0) { link = null; }
    try { if (typeof window.huginCaseActiveId === 'function') id = window.huginCaseActiveId() || ''; } catch (e1) {}
    if (!id && link && link.caseId) id = String(link.caseId);
    if (!id) id = lsGet('od-case-active') || '';
    var title = '';
    if (id) {
      try {
        var doc = JSON.parse(lsGet('hugin_case_management_v1') || '{}');
        var list = Array.isArray(doc.cases) ? doc.cases : [];
        var found = list.filter(function (c) { return c && String(c.id) === String(id); })[0];
        if (found) title = String(found.title || '');
      } catch (e2) {}
    }
    return { id: id ? String(id) : '', title: title };
  }

  function syncContext() {
    var active = readActiveCase();
    if (active.id) {
      lsSet('od-case-active', active.id);
      try {
        var link = JSON.parse(lsGet('hugin_invest_link_v1') || '{}') || {};
        link.caseId = active.id;
        lsSet('hugin_invest_link_v1', JSON.stringify(link));
      } catch (e0) {}
    }
    return active;
  }

  function writeHandoff(from, to, active) {
    var payload = {
      app: 'Hugin',
      type: 'workspace-mode-handoff',
      version: 1,
      from: from,
      to: to,
      at: new Date().toISOString(),
      caseId: active && active.id ? active.id : '',
      caseTitle: active && active.title ? active.title : ''
    };
    lsSet(HANDOFF_KEY, JSON.stringify(payload));
    return payload;
  }

  function readHandoff() {
    var raw = lsGet(HANDOFF_KEY);
    if (!raw) return null;
    try {
      var h = JSON.parse(raw);
      if (!h || !h.at) return null;
      var age = Date.now() - new Date(h.at).getTime();
      if (!isFinite(age) || age < 0 || age > HANDOFF_MAX_AGE_MS) return null;
      return h;
    } catch (e) { return null; }
  }

  function readInbox() {
    try {
      var arr = JSON.parse(lsGet(INBOX_KEY) || '[]');
      return Array.isArray(arr) ? arr.filter(function (x) { return x && typeof x === 'object'; }) : [];
    } catch (e) { return []; }
  }

  function writeInbox(items) {
    lsSet(INBOX_KEY, JSON.stringify((items || []).slice(-20)));
  }

  function peekNodesHandoffs() {
    return readInbox();
  }

  function consumeNodesHandoffs() {
    var items = readInbox();
    if (items.length) writeInbox([]);
    return items;
  }

  function queueNodesHandoff(item) {
    var arr = readInbox();
    arr.push(item);
    writeInbox(arr);
    return item;
  }

  function activeOriginalTab() {
    var tab = document.querySelector('.tab-content.active');
    return tab && tab.id ? tab : null;
  }

  function originalModuleInput(tabId) {
    var id = PRIMARY_INPUT_IDS[tabId];
    if (!id) return '';
    var el = document.getElementById(id);
    return el && typeof el.value === 'string' ? el.value : '';
  }

  function originalCurrentOutput(tabEl) {
    if (tabEl) {
      try {
        var candidates = Array.prototype.slice.call(tabEl.querySelectorAll('pre[id$="-out"], pre#gt-details, div[id$="-out"]'));
        for (var i = candidates.length - 1; i >= 0; i--) {
          var el = candidates[i];
          if (el.hidden || el.offsetParent === null) continue;
          var text = String(el.textContent || '').trim();
          if (text) return text.slice(0, 40000);
        }
      } catch (e0) {}
    }
    try {
      var last = window.huginCaseLast || JSON.parse(lsGet('od-case-last') || 'null');
      if (last && (last.detail || last.text)) return String(last.detail || last.text).slice(0, 40000);
    } catch (e1) {}
    return '';
  }

  function closestToolInfo(el, tabEl) {
    if (!el || !el.closest) return { tool: '', toolTitle: '' };
    var node = el;
    while (node && node !== tabEl && node !== document.body) {
      if (node.id && (node.classList.contains('card') || node.tagName === 'DETAILS' || node.hasAttribute('data-od-tool-group'))) {
        var head = node.querySelector('h3, summary');
        return { tool: node.id, toolTitle: String(head ? head.textContent : node.id).replace(/\s+/g, ' ').trim().slice(0, 120) };
      }
      node = node.parentElement;
    }
    return { tool: '', toolTitle: '' };
  }

  function originalModuleTitle(tabEl, tabId) {
    try {
      var li = document.querySelector('.main-tabs li.active');
      if (li && tabEl && li.getAttribute('onclick') && li.getAttribute('onclick').indexOf(tabId) >= 0) {
        return String(li.textContent || '').replace(/\s+/g, ' ').trim();
      }
      var map = {
        'dashboard-tab': 'Dashboard', 'generator-tab': 'Dork Generator', 'geo-tab': 'Geo Location',
        'bc-net-tab': 'Network', 'bc-img-tab': 'Images', 'bc-id-tab': 'Identity', 'er-map-tab': 'Graph',
        'case-tab': 'Cases', 'ai-tab': 'AI Agent', 'api-tab': 'API & Proxy', 'user-tab': 'My Pins', 'tools-tab': 'Quick Tools'
      };
      return map[tabId] || tabId || 'Module';
    } catch (e) { return tabId || 'Module'; }
  }

  function buildOriginalHandoff(opts) {
    opts = opts || {};
    var element = opts.element || null;
    var tabEl = element && element.closest ? element.closest('.tab-content') : null;
    if (!tabEl) tabEl = activeOriginalTab();
    var tabId = String(opts.tabId || (tabEl && tabEl.id) || 'generator-tab');
    if (!PRIMARY_INPUT_IDS[tabId]) tabId = 'generator-tab';
    var moduleTitle = String(opts.moduleTitle || originalModuleTitle(tabEl, tabId));
    var info = closestToolInfo(element, tabEl);
    var tool = String(opts.tool || info.tool || '');
    var toolTitle = String(opts.toolTitle || info.toolTitle || '');
    var input = typeof opts.input === 'string' ? opts.input : originalModuleInput(tabId);
    var output = String(opts.text == null ? originalCurrentOutput(tabEl) : opts.text).trim();
    if (!input && tabId === 'generator-tab' && output) input = output.slice(0, 2000);
    var active = readActiveCase();
    var label = toolTitle || moduleTitle;
    return {
      id: 'nxh_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      app: 'Hugin',
      type: 'nodes-handoff',
      version: 1,
      from: 'original',
      to: 'nodes',
      at: new Date().toISOString(),
      autoOpen: opts.autoOpen !== false,
      module: tabId,
      moduleTitle: moduleTitle,
      tool: tool,
      toolTitle: toolTitle,
      input: String(input || '').slice(0, 200000),
      output: output.slice(0, 200000),
      label: label,
      note: 'Sent from Original Hugin · ' + label,
      caseId: active.id,
      caseTitle: active.title
    };
  }

  function sendOriginalToNodes(opts) {
    opts = opts || {};
    var item = buildOriginalHandoff(opts);
    queueNodesHandoff(item);
    var active = syncContext();
    setStoredMode('nodes');
    writeHandoff('original', 'nodes', active && active.id ? active : { id: item.caseId, title: item.caseTitle });
    if (opts.navigate === false) return item;
    var file = targetFile('nodes');
    try { window.location.href = file + '?handoff=1'; } catch (eNav) { try { window.location.assign(file + '?handoff=1'); } catch (eNav2) {} }
    return item;
  }

  function switchTo(mode) {
    var target = mode === 'original' ? 'original' : 'nodes';
    var from = currentMode();
    try {
      window.dispatchEvent(new CustomEvent('hugin:mode-handoff', { detail: { from: from, to: target } }));
    } catch (eEvt) {}
    var active = syncContext();
    setStoredMode(target);
    writeHandoff(from, target, active);
    var file = targetFile(target);
    if (fileName() === file) return { ok: true, same: true, file: file, caseId: active.id };
    try { window.location.href = file; } catch (eNav) { try { window.location.assign(file); } catch (eNav2) {} }
    return { ok: true, same: false, file: file, caseId: active.id };
  }

  window.odWorkspaceMode = {
    current: currentMode,
    stored: storedMode,
    setStored: setStoredMode,
    targetFile: targetFile,
    readActiveCase: readActiveCase,
    syncContext: syncContext,
    readHandoff: readHandoff,
    writeHandoff: writeHandoff,
    switchTo: switchTo,
    peekNodesHandoffs: peekNodesHandoffs,
    consumeNodesHandoffs: consumeNodesHandoffs,
    queueNodesHandoff: queueNodesHandoff,
    buildOriginalHandoff: buildOriginalHandoff,
    sendOriginalToNodes: sendOriginalToNodes
  };
  window.odWorkspaceModeSwitch = function (mode) { return switchTo(mode); };
  window.odSendOriginalToNodes = sendOriginalToNodes;
  window.odPeekNodesHandoffs = peekNodesHandoffs;
  window.odConsumeNodesHandoffs = consumeNodesHandoffs;

  function addClassicSwitchButton() {
    if (currentMode() !== 'original') return;
    if (document.getElementById('od-mode-switch-btn')) return;
    var controls = document.querySelector('.topbar-controls');
    if (!controls) return;
    if (!document.getElementById('od-mode-bridge-css')) {
      var style = document.createElement('style');
      style.id = 'od-mode-bridge-css';
      style.textContent = '#od-send-to-nodes{display:inline-flex;align-items:center;gap:7px;padding:6px 10px!important;border:1px solid rgba(34,211,238,.42)!important;border-radius:8px!important;background:rgba(34,211,238,.08)!important;color:#e6fbff!important;font-size:12px!important;font-weight:700!important;white-space:nowrap;}#od-send-to-nodes:hover{background:rgba(34,211,238,.18)!important;border-color:rgba(34,211,238,.75)!important;}#od-send-to-nodes .od-ui-ic{width:15px;height:15px;display:block;}#od-mode-switch-btn{width:42px;}#od-send-to-nodes.od-sending{opacity:.7;}@media (max-width:1050px){#od-send-to-nodes .od-send-label{display:none;}}';
      (document.head || document.documentElement).appendChild(style);
    }
    if (!document.getElementById('od-send-to-nodes')) {
      var sendBtn = document.createElement('button');
      sendBtn.type = 'button';
      sendBtn.id = 'od-send-to-nodes';
      sendBtn.className = 'transparent-control od-send-to-nodes-btn';
      sendBtn.setAttribute('aria-label', 'Send to Hugin Nodes');
      sendBtn.setAttribute('title', 'Send current module and result to the matching Hugin Nodes module');
      sendBtn.setAttribute('data-tip', 'Send to Nodes – opens the matching module with your input and result');
      sendBtn.innerHTML = '<svg class="od-ui-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="2"/><circle cx="18" cy="7" r="2"/><circle cx="12" cy="18" r="2"/><path d="M7.7 7.2l2.8 8.2M16.3 8.3l-2.8 7.1M8 6.5l8 .5"/></svg><span class="od-send-label">Send to Nodes</span>';
      sendBtn.addEventListener('click', function () { sendOriginalToNodes({ autoOpen: true }); });
      var anchor = document.getElementById('od-mode-switch-btn') || document.getElementById('od-fullscreen-btn');
      if (anchor && anchor.parentNode === controls) controls.insertBefore(sendBtn, anchor);
      else controls.appendChild(sendBtn);
    }
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'od-mode-switch-btn';
    btn.className = 'transparent-control od-mode-switch-btn';
    btn.setAttribute('aria-label', 'Switch to Hugin Nodes workspace');
    btn.setAttribute('title', 'Switch to Hugin Nodes workspace');
    btn.setAttribute('data-tip', 'Hugin Nodes – same cases, findings, evidence and pipeline');
    btn.innerHTML = '<svg class="od-ui-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="2"/><circle cx="18" cy="7" r="2"/><circle cx="12" cy="18" r="2"/><path d="M7.7 7.2l2.8 8.2M16.3 8.3l-2.8 7.1M8 6.5l8 .5"/></svg>';
    btn.addEventListener('click', function () { switchTo('nodes'); });
    var fs = document.getElementById('od-fullscreen-btn');
    if (fs && fs.parentNode === controls) controls.insertBefore(btn, fs);
    else controls.appendChild(btn);
  }

  function announceIncomingHandoff() {
    var h = readHandoff();
    if (!h || currentMode() !== h.to || h.from === h.to) return;
    var title = h.caseTitle || '';
    if (h.from === 'nodes' && currentMode() === 'original') {
      var msg = 'Carried over from Hugin Nodes' + (title ? ' · active case: ' + title : ' · shared case/evidence pipeline');
      if (typeof window.odToast === 'function') { try { window.odToast(msg, 'info'); } catch (e0) {} }
      try {
        if (typeof window.huginCaseReload === 'function') window.huginCaseReload();
      } catch (e1) {}
    } else if (h.from === 'original' && currentMode() === 'nodes') {
      try {
        if (window.__huginNodesShowToast) window.__huginNodesShowToast('Carried over from Original Hugin' + (title ? ' · active case: ' + title : ' · shared case/evidence pipeline'), 'info');
      } catch (e2) {}
    }
  }

  function boot() {
    addClassicSwitchButton();
    announceIncomingHandoff();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* If Original and Nodes are open in two tabs, keep their case views in sync live. */
  window.addEventListener('storage', function (ev) {
    if (!ev || !ev.key) return;
    if (ev.key === 'hugin_case_management_v1' || ev.key === 'od-case-active' || ev.key === 'hugin_invest_link_v1') {
      if (currentMode() === 'original' && typeof window.huginCaseReload === 'function') {
        try { window.huginCaseReload(); } catch (e0) {}
      }
    }
  });
})();
