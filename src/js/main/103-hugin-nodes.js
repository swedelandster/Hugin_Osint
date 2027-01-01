/* Hugin Nodes: complete node-graph canvas workspace.
   Everything is a node. No menus, no sidebars, no topbars.
   Changes propagate in realtime through connected nodes.
   Right-click to add node. Only loaded by Hugin_Nodes.html. */
(function () {
  'use strict';

  /* Dummy globals so shared shell.html inline scripts don't crash */
  window.translations = window.translations || {};
  window.HUGIN_VERSION = window.HUGIN_VERSION || '9.734';
  window.OD_CHANGELOG = window.OD_CHANGELOG || [];
  window.translations = window.translations || {};
  window.OD_TRANSLATIONS = window.OD_TRANSLATIONS || {};

  if (!document.body || document.body.getAttribute('data-hugin-nodes') === '1') return;
  document.body.setAttribute('data-hugin-nodes', '1');
  document.documentElement.classList.add('hugin-nodes');
  document.body.classList.add('hugin-nodes');

  /* ---------- Module metadata ---------- */
  var TABS = {
    'dashboard-tab': { key: 'dashboard', color: '#0ea5e9', group: 'Overview', title: 'Dashboard', sub: 'Overview of cases, findings and monitoring', icon: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>' },
    'generator-tab': { key: 'generator', color: '#0d9488', group: 'Discover', title: 'Dork Generator', sub: 'Build precise search queries across engines and presets', icon: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>' },
    'geo-tab': { key: 'geo', color: '#22c55e', group: 'Analysis', title: 'Geo Location', sub: 'Geocode, map and analyze places and routes', icon: '<path d="M12 21s7-5.3 7-11a7 7 0 1 0-14 0c0 5.7 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>' },
    'bc-net-tab': { key: 'network', color: '#2563eb', group: 'Analysis', title: 'Network', sub: 'DNS, IP, domains and infrastructure lookups', icon: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>' },
    'bc-img-tab': { key: 'images', color: '#f97316', group: 'Analysis', title: 'Images', sub: 'Verify images, metadata and reverse image search', icon: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.7"/><path d="M4 17l5-4 3.5 3 3-2.5L20 17"/>' },
    'bc-id-tab': { key: 'identity', color: '#ec4899', group: 'Analysis', title: 'Identity', sub: 'Usernames, emails and public profile discovery', icon: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.4-3.7 4.5-5.5 8-5.5s6.6 1.8 8 5.5"/>' },
    'er-map-tab': { key: 'graph', color: '#8b5cf6', group: 'Analysis', title: 'Graph', sub: 'Map entities and relationships across the investigation', icon: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="11" cy="18" r="2.5"/><path d="M8.2 6.3l7.3 1.3M7.2 8.2l2.8 7.6M16.6 10.1l-4.2 6"/>' },
    'case-tab': { key: 'cases', color: '#eab308', group: 'Workflow', title: 'Cases', sub: 'Manage investigations, evidence and collaboration', icon: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12h18"/>' },
    'ai-tab': { key: 'ai', color: '#6366f1', group: 'Workflow', title: 'AI Agent', sub: 'Plan and run tool-assisted analysis on your terms', icon: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z"/><path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9L18 15z"/>' },
    'api-tab': { key: 'api', color: '#64748b', group: 'System', title: 'API & Proxy', sub: 'Configure providers, keys and local helper services', icon: '<path d="M20 5l-5 5M14 4l6 6M4 20l6-6M9 11l-4 1.5L3.5 11 7 7.5 5.5 5.5 7 4l1.5 1.5L10 4l6 6-6 6-3.5-3.5"/>' },
    'user-tab': { key: 'pins', color: '#ef4444', group: 'System', title: 'My Pins', sub: 'Pinned modules and saved workspace layouts', icon: '<path d="M12 17v5M6 3h12l-1.5 5 2.5 4H5l2.5-4L6 3z"/>' },
    'tools-tab': { key: 'tools', color: '#65a30d', group: 'System', title: 'Quick Tools', sub: 'Local utilities for encoding, hashing and transforms', icon: '<path d="M14.7 6.3a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.7-7.7z"/><path d="M6 6l3 3M4 9l3-3"/>' },
    'chat-tab': { key: 'chat', color: '#0284c7', group: 'Workflow', title: 'Case Chat', sub: 'Post and read team messages on a case', icon: '<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1z"/><path d="M8 9h8M8 12.5h5"/>' },
    'http-tab': { key: 'http', color: '#0891b2', group: 'Workflow', title: 'HTTP Request', sub: 'Fetch a URL and pass the response downstream', icon: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>' },
    'delay-tab': { key: 'delay', color: '#d97706', group: 'Workflow', title: 'Delay', sub: 'Wait before passing input downstream', icon: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' },
    'batch-tab': { key: 'batch', color: '#0d9488', group: 'Workflow', title: 'Batch / Loop', sub: 'Run a subworkflow once per line or JSON array item', icon: '<path d="M4 6h16M4 12h16M4 18h10"/><circle cx="19" cy="18" r="2.5"/>' },
    'server-tab': { key: 'server', color: '#475569', group: 'System', title: 'Helper Server', sub: 'Start, stop and check the local helper server for sockets and installed tools', icon: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><circle cx="7" cy="7.5" r="1"/><circle cx="7" cy="16.5" r="1"/>' },
    'common-tab': { key: 'common', color: '#d97706', group: 'Workflow', title: 'Common Ground', sub: 'Compare cases and surface shared denominators across desktops', icon: '<circle cx="8" cy="12" r="4"/><circle cx="16" cy="12" r="4"/><path d="M12 4v16M4 12h16"/>' },
    'global-tab': { key: 'global', color: '#0284c7', group: 'Global', title: 'Global tool', sub: 'Run a global Hugin feature as a node', icon: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>' },
    'logic-if': { key: 'logic-if', color: '#0ea5e9', group: 'Logic', title: 'IF condition', sub: 'Route input down True or False branch', logic: true, icon: '<path d="M12 3v6M5 21v-4a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v4M12 9l-3-3M12 9l3-3"/>' },
    'logic-switch': { key: 'logic-switch', color: '#8b5cf6', group: 'Logic', title: 'Switch case', sub: 'Route input to a matching case branch', logic: true, icon: '<path d="M4 6h6l4 6-4 6H4M14 12h6M17 9l3 3-3 3"/>' },
    'logic-filter': { key: 'logic-filter', color: '#14b8a6', group: 'Logic', title: 'Filter', sub: 'Pass input only when the condition matches', logic: true, icon: '<path d="M4 5h16l-6 7v6l-4 2v-8z"/>' },
    'logic-merge': { key: 'logic-merge', color: '#f59e0b', group: 'Logic', title: 'Merge', sub: 'Combine multiple upstream inputs into one output', logic: true, icon: '<path d="M5 4v5a4 4 0 0 0 4 4h6a4 4 0 0 1 4 4v3M19 4v5a4 4 0 0 1-4 4H9a4 4 0 0 0-4 4v3"/>' },
    'transform-tab': { key: 'transform', color: '#0891b2', group: 'Logic', title: 'Transform', sub: 'Extract, split, join, dedupe or convert table data', transform: true, icon: '<path d="M4 7h6l2 5-2 5H4M14 7h6M14 12h6M14 17h6"/>' },
    'table-tab': { key: 'table', color: '#16a34a', group: 'Workflow', title: 'Table / Notebook', sub: 'Structured rows, notes and CSV / Markdown export', table: true, icon: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11M15 9v11M3 14h18"/>' },
    'subflow-tab': { key: 'subflow', color: '#7c3aed', group: 'Workflow', title: 'Subworkflow', sub: 'Reusable nested node network component', subflow: true, icon: '<rect x="3" y="4" width="18" height="16" rx="3"/><rect x="7" y="8" width="4" height="4" rx="1"/><rect x="13" y="12" width="4" height="4" rx="1"/><path d="M11 10h2v4h0"/>' }
  };
  var EXT_NODE_TABS = [];
  var TAB_ORDER = ['dashboard-tab', 'generator-tab', 'geo-tab', 'bc-net-tab', 'bc-img-tab', 'bc-id-tab', 'er-map-tab', 'case-tab', 'ai-tab', 'api-tab', 'user-tab', 'tools-tab'];
  var LOGIC_TABS = ['logic-if', 'logic-switch', 'logic-filter', 'logic-merge'];
  var TAB_ORDER = ['dashboard-tab', 'generator-tab', 'geo-tab', 'bc-net-tab', 'bc-img-tab', 'bc-id-tab', 'er-map-tab', 'case-tab', 'ai-tab', 'api-tab', 'user-tab', 'tools-tab'];

  var PRIMARY_INPUTS = {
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

  var SUGGESTIONS = {
    'dashboard-tab': ['generator-tab'],
    'generator-tab': ['case-tab'],
    'geo-tab': ['er-map-tab', 'case-tab'],
    'bc-net-tab': ['geo-tab', 'er-map-tab'],
    'bc-img-tab': ['er-map-tab', 'case-tab'],
    'bc-id-tab': ['er-map-tab', 'case-tab'],
    'er-map-tab': ['case-tab'],
    'case-tab': ['generator-tab'],
    'ai-tab': ['case-tab'],
    'api-tab': ['tools-tab'],
    'user-tab': ['dashboard-tab'],
    'tools-tab': ['case-tab']
  };

  var NODE_OPTIONS = {
    'dashboard-tab': ['Overview', 'Statistics', 'History', 'Search'],
    'generator-tab': ['Query', 'Engines', 'Presets', 'Operators', 'Anonymity'],
    'geo-tab': ['Lookup', 'Batch', 'Chrono', 'Map', 'Coords'],
    'bc-net-tab': ['Domains & DNS', 'IP & ASN', 'Threat', 'Posture', 'Vulnerabilities'],
    'bc-img-tab': ['Verify', 'Process', 'Documents', 'Archive'],
    'bc-id-tab': ['People', 'Social', 'Company', 'Crypto'],
    'er-map-tab': ['Graph', 'Extract', 'Pivot', 'Build'],
    'case-tab': ['Evidence', 'Timeline', 'Tasks', 'Report'],
    'ai-tab': ['Agent', 'RAG', 'Report', 'Rules'],
    'api-tab': ['Proxy', 'Keys', 'Log', 'Backups'],
    'user-tab': ['Pins'],
    'tools-tab': ['Text', 'Hashes', 'OSINT', 'Plugins', 'Capture'],
    'chat-tab': ['Message', 'Timeline', 'Transcript'],
    'http-tab': ['HTTP'],
    'delay-tab': ['Wait'],
    'server-tab': ['Start/Stop', 'Status', 'URL', 'Launcher'],
    'common-tab': ['Compare', 'Facts', 'Shared case'],
    'global-tab': ['Feature'],
    'logic-if': ['True', 'False'],
    'logic-switch': ['Case 1', 'Case 2', 'Case 3', 'Default'],
    'logic-filter': ['Pass'],
    'logic-merge': ['Merged'],
    'transform-tab': ['Output'],
    'table-tab': ['Table'],
    'subflow-tab': ['Flow']
  };

  var NODE_MENU_ICONS = {
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    moon: '<path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 12l9 5 9-5"/><path d="M3 16l9 5 9-5"/>',
    dots: '<circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.1a2.5 2.5 0 1 1 4.3 1.9c-.9.7-1.9 1.2-1.9 2.4"/><circle cx="12" cy="17.2" r=".9" fill="currentColor" stroke="none"/>',
    undo: '<path d="M9 7H4v5"/><path d="M4 12a8 8 0 1 1 2.4 5.7"/>',
    redo: '<path d="M15 7h5v5"/><path d="M20 12a8 8 0 1 0-2.4 5.7"/>',
    zoomout: '<path d="M5 12h14"/>',
    zoomin: '<path d="M12 5v14M5 12h14"/>',
    fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    arrange: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    play: '<path d="M8 5l11 7-11 7z" fill="currentColor" stroke="none"/>',
    reset: '<path d="M4 9V4h5"/><path d="M4 9a8 8 0 1 1 1.7 8.1"/>',
    sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    run: '<path d="M8 5l11 7-11 7z" fill="currentColor" stroke="none"/>',
    runfrom: '<path d="M5 5l7 7-7 7zM13 5l6 7-6 7z" fill="currentColor" stroke="none"/>',
    panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M14 4v16"/>',
    duplicate: '<rect x="8" y="8" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    copy: '<rect x="8" y="8" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    pin: '<path d="M12 17v5M6 3h12l-1.5 5 2.5 4H5l2.5-4L6 3z"/>',
    bypass: '<circle cx="12" cy="12" r="9"/><path d="M5.5 5.5l13 13"/>',
    star: '<path d="M12 3l2.7 5.7 6.3.9-4.6 4.5 1.1 6.2L12 17.5 6.5 20.3l1.1-6.2L3 9.6l6.3-.9z"/>',
    case: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>',
    send: '<path d="M4 12h15M13 6l6 6-6 6"/>',
    delete: '<path d="M5 7h14M10 11v6M14 11v6M7 7l1 13h8l1-13M9 7V4h6v3"/>',
    reverse: '<path d="M7 7h11l-3.5-3.5M17 17H6l3.5 3.5"/>',
    disconnect: '<path d="M6 6l12 12M18 6L6 18"/>',
    snap: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    restore: '<path d="M4 9V4h5"/><path d="M4 9a8 8 0 1 1 1.7 8.1"/>',
    export: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    import: '<path d="M12 16V5M7 10l5-5 5 5M5 20h14"/>',
    paste: '<rect x="7" y="4" width="10" height="16" rx="2"/><path d="M9 4a3 3 0 0 1 6 0"/>',
    memo: '<path d="M6 4h12v16H6zM9 8h6M9 12h6M9 16h4"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    inbox: '<path d="M4 5h16v14H4zM4 12h5l2 3h2l2-3h5"/>',
    fullscreen: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="8" r="1" fill="currentColor" stroke="none"/>',
    edit: '<path d="M4 20l4.5-1L19 8.5 15.5 5 5 15.5z"/>',
    recent: '<path d="M4 9V4h5"/><path d="M4 9a8 8 0 1 1 1.7 8.1"/>',
    tool: '<path d="M14.7 6.3a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.7-7.7z"/>',
    flow: '<circle cx="5" cy="12" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M7 12h5l3-5M12 12l3 5"/>',
    chevronDown: '<path d="M7 10l5 5 5-5"/>',
    chevronRight: '<path d="M10 7l5 5-5 5"/>',
    group: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 9h6M9 13h4"/>',
    bolt: '<path d="M13 2 5 14h6l-1 8 8-12h-6l1-8z"/>',
    lineage: '<circle cx="5" cy="12" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="19" cy="12" r="2"/><path d="M7 12h5V6h5M12 6v6M14 12h3"/>',
    output: '<path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/>',
    checkpoint: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    lockOpen: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 7-2.6"/>',
    comment: '<path d="M4 5h16v12H9l-5 4z"/>',
    share: '<circle cx="6" cy="12" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><path d="M8 11l8-4M8 13l8 4"/>',
    variant: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/><path d="M11 8h4v4"/>'
  };

  function nxMenuIcon(key) {
    var body = NODE_MENU_ICONS[key];
    if (!body) return '';
    return '<svg class="nx-menu-svg" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
  }

  function portKind(port) {
    var kind = String(port || '').split(':')[0];
    return kind === 'input' ? 'input' : 'output';
  }

  function portIndex(port) {
    var parts = String(port || '').split(':');
    var idx = parseInt(parts[1], 10);
    return isFinite(idx) && idx > 0 ? idx : 0;
  }

  function portKeyFor(kind, idx) {
    return idx > 0 ? kind + ':' + idx : kind;
  }

  function uniqueOptionLabels(list) {
    var seen = {};
    var out = [];
    (list || []).forEach(function (label) {
      var text = String(label == null ? '' : label).trim();
      if (!text) return;
      var key = text.toLowerCase().replace(/\s+/g, ' ');
      if (seen[key]) return;
      seen[key] = true;
      out.push(text);
    });
    return out;
  }

  function nodePortOptions(node) {
    if (!node) return ['Node'];
    if (node.data && node.data.tool) {
      return uniqueOptionLabels([String(node.data.toolTitle || nodeDisplayTitle(node) || 'Tool')]);
    }
    var list = NODE_OPTIONS[node.tab];
    if (list && list.length) return uniqueOptionLabels(list).slice(0, 6);
    var info = TABS[node.tab];
    return uniqueOptionLabels([info ? info.title : 'Node']);
  }

  function nodePortLabel(node, kind, port) {
    var opts = nodePortOptions(node);
    var idx = portIndex(port);
    return opts[idx] || opts[0] || (kind === 'output' ? 'Output' : 'Input');
  }

  function nodeHasMultipleOptions(node) {
    return nodePortOptions(node).length > 1;
  }

  function normalizeLoadedPort(port, fallbackKind, node) {
    var raw = String(port || '');
    var parts = raw.split(':');
    var kind = parts[0] === 'input' ? 'input' : (parts[0] === 'output' ? 'output' : fallbackKind);
    var idx = parseInt(parts[1], 10);
    if (!isFinite(idx) || idx < 0) idx = 0;
    if (node) {
      var opts = nodePortOptions(node);
      if (idx >= opts.length) idx = 0;
    }
    return portKeyFor(kind, idx);
  }

  var WORKFLOWS = [
    { name: 'Domain recon flow', tabs: ['bc-net-tab', 'geo-tab', 'er-map-tab', 'case-tab'] },
    { name: 'Find a person flow', tabs: ['generator-tab', 'bc-id-tab', 'bc-img-tab', 'geo-tab', 'case-tab'] },
    { name: 'Verify an image flow', tabs: ['bc-img-tab', 'er-map-tab', 'case-tab'] },
    { name: 'Dork to case flow', tabs: ['generator-tab', 'case-tab'] },
    { name: 'Quick tools to case flow', tabs: ['tools-tab', 'case-tab'] },
    { name: 'Build a court-ready case flow', tabs: ['case-tab', 'er-map-tab', 'common-tab'] },
    { name: 'Quick person lookup flow', tabs: ['generator-tab', 'bc-id-tab', 'bc-img-tab', 'geo-tab'] },
    { name: 'Geo verification flow', tabs: ['geo-tab', 'bc-img-tab', 'er-map-tab', 'case-tab'] },
    { name: 'Pattern review flow', tabs: ['generator-tab', 'case-tab', 'common-tab'] },
    { name: 'Watch & monitor flow', tabs: ['bc-net-tab', 'dashboard-tab', 'case-tab', 'common-tab'] }
  ];
  var SEARCH_SYNONYMS = {
    person: 'identity email social people profile username',
    people: 'identity email social profile username',
    domain: 'network dns rdap whois certificate web posture',
    dns: 'network domain certificate rdap',
    image: 'images photo picture verify exif metadata qr',
    photo: 'images picture verify exif',
    court: 'cases evidence binder exhibit timeline report custody',
    case: 'cases evidence findings report timeline',
    email: 'identity network email scan mailbox',
    phone: 'identity tools phone number sms',
    network: 'network dns ip asn shodan cidr traceroute',
    geo: 'geo location map coordinates weather chrono draw',
    dork: 'generator query search engine operator preset',
    graph: 'graph entity relation link pivot timeline',
    wallet: 'crypto bitcoin blockchain finance trace',
    company: 'identity company sanctions lei ownership',
    fact: 'facts periphery pattern observation',
    export: 'export workspace json backup download',
    login: 'team sign-in access preload profile'
  };

  function searchMatchesTokens(hay, tokens) {
    return tokens.every(function (tok) {
      if (hay.indexOf(tok) >= 0) return true;
      var syn = SEARCH_SYNONYMS[tok];
      if (!syn) return false;
      return syn.split(/\s+/).some(function (word) { return hay.indexOf(word) >= 0; });
    });
  }

  function searchScore(label, hay, tokens) {
    if (!tokens || !tokens.length) return 0;
    var labelText = String(label || '').toLowerCase();
    var hayText = String(hay || '').toLowerCase();
    var score = 0;
    for (var i = 0; i < tokens.length; i++) {
      var tok = tokens[i];
      if (!tok) continue;
      if (labelText === tok) score += 100;
      else if (labelText.indexOf(tok) === 0) score += 55;
      else if (labelText.indexOf(tok) > 0) score += 30;
      else if (hayText.indexOf(tok) >= 0) score += 12;
      else {
        var syn = SEARCH_SYNONYMS[tok];
        var synHit = syn && syn.split(/\s+/).some(function (w) { return labelText.indexOf(w) >= 0 || hayText.indexOf(w) >= 0; });
        if (synHit) score += 7;
        else return -1;
      }
    }
    if (labelText.length <= 24) score += 2;
    return score;
  }

  function loadRecentCommands() {
    try {
      var raw = localStorage.getItem(RECENT_CMD_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      recentCommandLabels = Array.isArray(arr) ? arr.filter(function (x) { return typeof x === 'string' && x; }).slice(0, 8) : [];
    } catch (e) { recentCommandLabels = []; }
  }

  function loadPinnedCommands() {
    try {
      var raw = localStorage.getItem(PINNED_CMD_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      pinnedCommandLabels = Array.isArray(arr) ? arr.filter(function (x) { return typeof x === 'string' && x; }).slice(0, 12) : [];
    } catch (e) { pinnedCommandLabels = []; }
  }

  function togglePinnedCommand(label) {
    var text = String(label || '').trim();
    if (!text) return;
    var idx = pinnedCommandLabels.indexOf(text);
    if (idx >= 0) {
      pinnedCommandLabels.splice(idx, 1);
      showToast('Unpinned command', 'info');
    } else {
      pinnedCommandLabels.unshift(text);
      if (pinnedCommandLabels.length > 12) pinnedCommandLabels.length = 12;
      showToast('Pinned command: ' + text, 'success');
    }
    try { localStorage.setItem(PINNED_CMD_KEY, JSON.stringify(pinnedCommandLabels)); } catch (e) {}
  }

  function rememberRecentCommand(label) {
    var text = String(label || '').trim();
    if (!text) return;
    recentCommandLabels = recentCommandLabels.filter(function (x) { return x !== text; });
    recentCommandLabels.unshift(text);
    if (recentCommandLabels.length > 8) recentCommandLabels.length = 8;
    try { localStorage.setItem(RECENT_CMD_KEY, JSON.stringify(recentCommandLabels)); } catch (e) {}
  }

  function paletteSectionFor(c) {
    var sub = String(c.sub || '');
    var label = String(c.label || '');
    if (c.section) return c.section;
    if (label.indexOf('Add suggested:') === 0 || label.indexOf('Run from selected node') === 0 || /^(Pin|Unpin) selected node/.test(label)) return 'Selected node';
    if (sub.indexOf('Module ·') === 0) return 'Add module';
    if (sub.indexOf('Node ·') === 0) return 'Nodes';
    if (sub.indexOf('Tool ·') === 0) return 'Tools';
    if (sub.indexOf('Workflow template') === 0) return 'Guided flows';
    if (sub.indexOf('Workspace profile') === 0 || sub.indexOf('Profile ·') === 0) return 'Profiles';
    if (sub.indexOf('Desktop ·') === 0) return 'Desktops';
    if (sub.indexOf('Case ·') === 0 || sub.indexOf('Cases') === 0) return 'Cases';
    if (sub.indexOf('Global tool ·') === 0) return 'Global tools';
    if (sub.indexOf('Facts card ·') === 0) return 'Facts & people';
    if (sub.indexOf('Action · appearance') === 0) return 'Appearance';
    return 'Actions';
  }

  var pipelineRunning = false;
  var debugSession = null;
  var debugBarEl = null;
  var snapToGrid = true;
  var gridSize = 20;
  var GRID_KEY = 'hugin_nodes_grid_v1';
  var minimapEnabled = true;
  var MINIMAP_KEY = 'hugin_nodes_minimap_v1';

  /* ---------- Node state ---------- */
  var nodes = [];
  var connections = [];
  var selectedNodeId = null;
  var nextNodeId = 1;
  var nextConnId = 1;

  /* ---------- DOM refs ---------- */
  var canvasWrap, canvas, connectionsSvg, inspector, inspectorContent, inspectorEmpty;
  var addBtn;
  var dragStart = { x: 0, y: 0, canvasX: 0, canvasY: 0 };
  var zoom = 1;
  var panX = 0;
  var panY = 0;
  var isPanning = false;
  var isDraggingNode = false;
  var dragNodeId = null;
  var hoveredPort = null;
  var drawingConnection = false;
  var drawFrom = null;
  var connRewireSuppressClick = false;
  var inspectorNodeId = null;
  var mountedTabEl = null;
  var mountedTabParent = null;
  var mountedTabNext = null;
  var contextMenuEl = null;
  var dragMoved = false;
  var suppressClick = false;
  var saveTimer = null;
  var GRAPH_KEY = 'hugin_nodes_graph_v1';
  var history = [];
  var historyIndex = -1;
  var historyRestoring = false;
  var minimapState = null;
  var commandPaletteEl = null;
  var nodeFinderEl = null;
  var lastFocusBeforeFinder = null;
  var textPromptEl = null;
  var lastFocusBeforePrompt = null;
  var textPromptCallback = null;
  var templateDialogEl = null;
  var lastFocusBeforeTemplateDialog = null;
  var customTemplates = [];
  var TEMPLATES_KEY = 'hugin_nodes_templates_v1';
  var checkpoints = [];
  var CHECKPOINTS_KEY = 'hugin_nodes_checkpoints_v1';
  var variants = [];
  var VARIANTS_KEY = 'hugin_nodes_variants_v1';
  var variantDialogEl = null;
  var lastFocusBeforeVariantDialog = null;
  var nodePresenceMap = {};
  var ownPresenceId = '';
  var nodesCollabChannel = null;
  var presenceTimerId = null;
  var presenceDebounce = null;
  var PRESENCE_KEY = 'hugin_nodes_presence_v1';
  var SHARED_KEY = 'hugin_nodes_shared_v1';
  var checkpointDialogEl = null;
  var lastFocusBeforeCheckpointDialog = null;
  var lineageNodeId = null;
  var lineagePanelEl = null;
  var focusFilter = null;
  var outputInspectorEl = null;
  var lastFocusBeforeOutputInspector = null;
  var workflowRunPanelEl = null;
  var lastFocusBeforeWorkflowRunPanel = null;
  var workflowRuns = [];
  var WORKFLOW_RUNS_KEY = 'hugin_nodes_workflow_runs_v1';
  var activeWorkflowRun = null;
  var lineageBusy = false;
  var stickyNotes = [];
  var STICKY_COLORS = ['#fef3c7', '#dbeafe', '#dcfce7', '#fce7f3'];
  var sandboxZones = [];
  var sandboxDrawMode = false;
  var sandboxDraftEl = null;
  var SANDBOX_ZONE_COLOR = '#f59e0b';
  var triggerIntervals = {};
  var triggerInputTimers = {};
  var schedulerState = {};
  var SCHEDULER_KEY = 'hugin_nodes_scheduler_v1';
  var BGSYNC_KEY = 'hugin_nodes_bgsync_v1';
  var schedulerMirrorTimer = null;
  var healthPanelEl = null;
  var lastFocusBeforeHealth = null;
  var dryRunPanelEl = null;
  var lastFocusBeforeDryRun = null;
  var dryRunResults = null;
  var triggerPanelEl = null;
  var lastFocusBeforeTriggerPanel = null;
  var subflows = [];
  var SUBFLOWS_KEY = 'hugin_nodes_subflows_v1';
  var subflowDialogEl = null;
  var lastFocusBeforeSubflowDialog = null;
  var checkpointCompareId = '';
  var checkpointDiffSelection = {};
  var workflowLocked = false;
  var graphSyncPanelEl = null;
  var graphSyncConflict = null;
  var graphSyncTimer = null;
  var graphSyncLastAt = '';
  var graphSyncBusy = false;
  var graphSyncState = { lastSyncAt: '', pendingLocalAt: '', endpoint: '', knownShares: [] };
  var graphSyncApplying = false;
  var graphSyncAutoTimer = null;
  var remoteGraphPresence = {};
  var privacy = { redact: false, maskEmails: true, maskPhones: true, maskIps: true, maskSecrets: true, customPatterns: [], encryptCheckpoints: false, passphrase: '' };
  var PRIVACY_KEY = 'hugin_nodes_privacy_v1';
  var GRAPH_SYNC_KEY = 'hugin_nodes_graph_sync_v1';
  var LOCK_QUEUE_KEY = 'hugin_nodes_lock_queue_v1';
  var BACKUPS_KEY = 'hugin_nodes_backups_v1';
  var backupPanelEl = null;
  var lastBackupAt = 0;
  var backupTimer = null;
  var globalSearchEl = null;
  var lastFocusBeforeGlobalSearch = null;
  var runTimelineEl = null;
  var lastFocusBeforeRunTimeline = null;
  var runTimelineSelectedId = '';
  var runTimelineCompareId = '';
  var extensions = [];
  var EXTENSIONS_KEY = 'hugin_nodes_extensions_v1';
  var EXT_RUNTIME_REGISTRY = {};
  var extensionManagerEl = null;
  var lastFocusBeforeExtensionManager = null;
  var groups = [];
  var GROUP_COLORS = ['#0ea5e9', '#8b5cf6', '#22c55e', '#f59e0b', '#14b8a6', '#ec4899'];
  var dragGuideX = null;
  var dragGuideY = null;
  var pipelineToken = 0;
  var multiSelected = {};
  var dragGroup = [];
  var nodeClipboard = null;
  var ignoreNextClick = false;
  var marqueeEl = null;
  var DESKTOPS_KEY = 'hugin_nodes_desktops_v1';
  var desktops = [];
  var activeDesktopId = null;
  var renamingDesktopId = null;
  var desktopMenuEl = null;
  var lastFocusBeforeDesktopMenu = null;
  var favDrag = null;
  var suppressFavClick = false;
  var SECTION_STATE_KEY = 'hugin_nodes_inspector_sections_v1';
  var inspectorSectionState = null;
  var keyboardConnectFrom = null;
  var helpOverlayEl = null;
  var nodeMenuEl = null;
  var lastFocusBeforeNodeMenu = null;
  var nodeMenuNodeId = null;
  var connMenuEl = null;
  var lastFocusBeforeConnMenu = null;
  var connMenuId = null;
  var groupMenuEl = null;
  var lastFocusBeforeGroupMenu = null;
  var groupMenuId = null;
  var nodesSnapEl = null;
  var lastFocusBeforeSnap = null;
  var nxTipEl = null;
  var nxTipTarget = null;
  var nxTipShowTimer = null;
  var nxTipHideTimer = null;
  var lastFocusBeforePalette = null;
  var lastFocusBeforeMenu = null;
  var lastFocusBeforeHelp = null;
  var liveRegionEl = null;
  var globalMenuEl = null;
  var lastFocusBeforeGlobal = null;
  var peripheryEl = null;
  var FACTS_POS_KEY = 'hugin_nodes_facts_pos_v1';
  var suppressFactsClick = false;
  var PERIPHERY_KEY = 'hugin_nodes_periphery_v1';
  var periphery = { facts: [], people: [], signals: {}, tab: 'facts', collapsed: null, monitorEnabled: true, factCategory: 'General' };
  var peripheryCaseTimer = null;
  var toolIndexCache = null;
  var commonSelected = null;
  var COMMON_KEY = 'hugin_nodes_common_v1';
  var favorites = [];
  var recentSpecs = [];
  var RECENT_KEY = 'hugin_nodes_recent_v1';
  var recentCommandLabels = [];
  var RECENT_CMD_KEY = 'hugin_nodes_cmd_recent_v1';
  var pinnedCommandLabels = [];
  var PINNED_CMD_KEY = 'hugin_nodes_cmd_pinned_v1';
  var PROFILE_COLORS = ['#0d9488', '#16a34a', '#d97706', '#2563eb', '#7c3aed', '#db2777', '#0284c7', '#65a30d'];
  var profileDockEl = null;
  var FAVORITES_KEY = 'hugin_nodes_favorites_v1';
  var profiles = [{ id: 'default', name: 'Default', favorites: [] }];
  var activeProfileId = 'default';
  var PROFILES_KEY = 'hugin_nodes_profiles_v1';
  var profileMenuEl = null;
  var lastFocusBeforeProfile = null;
  var renamingProfileId = null;
  var dragOriginalPositions = {};
  var touchDrag = null;
  var touchPan = null;
  var touchPinch = null;

  function selectedIds() {
    return Object.keys(multiSelected).filter(function (id) {
      return nodes.some(function (n) { return n.id === id; });
    });
  }

  function isNodeSelected(nodeId) {
    return nodeId === selectedNodeId || !!multiSelected[nodeId];
  }

  function setSingleSelection(nodeId) {
    multiSelected = {};
    selectedNodeId = nodeId || null;
    if (selectedNodeId) multiSelected[selectedNodeId] = true;
  }

  function setMultiSelection(ids, primaryId) {
    multiSelected = {};
    ids.forEach(function (id) { multiSelected[id] = true; });
    selectedNodeId = primaryId || ids[0] || null;
    if (selectedNodeId) multiSelected[selectedNodeId] = true;
  }

  function nodeDisplayTitle(node) {
    if (!node) return '';
    var info = TABS[node.tab] || { title: 'Node' };
    var custom = node.data && node.data.label && String(node.data.label).trim();
    if (custom) return String(custom).trim();
    if (node.data && node.data.toolTitle) return String(node.data.toolTitle);
    return info.title;
  }

  function nodeDisplaySub(node) {
    if (!node) return '';
    var info = TABS[node.tab] || { title: 'Node', sub: '' };
    if (isLogicNode(node)) {
      var summary = logicConditionLabel(node);
      if (node.data && node.data.lastRun && node.data.branch) {
        var branchLabel = node.tab === 'logic-if' ? (node.data.branch === 'output' ? 'True' : 'False') : (node.tab === 'logic-switch' ? nodePortLabel(node, 'output', node.data.branch) : (node.data.output ? 'Pass' : 'Blocked'));
        summary += ' · ' + branchLabel;
      }
      return summary || info.sub;
    }
    if (isTransformNode(node)) {
      var tcfg = sanitizeNodeTransform('transform-tab', node.data && node.data.transform) || defaultTransformConfig();
      var tdetail = tcfg.op === 'json-field' ? ' ' + tcfg.path : (tcfg.pattern ? ' /' + tcfg.pattern + '/' + tcfg.flags : '');
      return opLabelForTransform(tcfg.op) + tdetail;
    }
    if (isTableNode(node)) {
      var tt = sanitizeNodeTable(node.data && node.data.table);
      return 'Table · ' + tt.rows.length + ' row' + (tt.rows.length === 1 ? '' : 's') + ' × ' + tt.columns.length + ' cols · ' + String(tt.outputMode || 'csv').toUpperCase() + (tt.note ? ' · note' : '');
    }
    if (TABS[node.tab] && TABS[node.tab].extension) {
      var ext = extensions.filter(function (x) { return x.tab === node.tab; })[0];
      return ext ? (ext.packageName + ' v' + ext.packageVersion + ' · ' + (EXT_RUNTIME_REGISTRY[node.tab] ? 'runtime' : ext.kind)) : (info.sub || 'Extension');
    }
    if (isSubflowNode(node)) {
      var sf = subflows.filter(function (x) { return x.id === node.data.subflowId; })[0];
      return sf ? 'Subworkflow · ' + sf.name + ' · v' + sf.version + ' · ' + sf.nodes.length + ' nodes' : 'Subworkflow · missing component';
    }
    if (node.tab === 'http-tab') {
      var hinfo = sanitizeHttpConfig(node.data && node.data.http);
      var hhost = hinfo.url.replace(/^https?:\/\//i, '').split(/[\/?#]/)[0];
      return hinfo.method + (hhost ? ' · ' + hhost.slice(0, 30) : ' · no URL') + (node.data && node.data.httpStatus ? ' · ' + node.data.httpStatus : '');
    }
    if (node.tab === 'delay-tab') {
      return 'Wait ' + sanitizeDelaySeconds(node.data && node.data.delaySeconds) + 's before passing input';
    }
    if (node.tab === 'batch-tab') {
      var bcfg = sanitizeBatchConfig(node.data && node.data.batch);
      var bcomp = subflows.filter(function (x) { return x.id === bcfg.subflowId; })[0];
      return 'Batch · ' + bcfg.inputMode + ' → ' + (bcomp ? bcomp.name : 'no subworkflow') + ' · ' + bcfg.outputMode;
    }
    if (node.tab === 'chat-tab') {
      var chatInfo = resolveCaseChatCase(node);
      return 'Case chat · ' + (chatInfo && chatInfo.case ? String(chatInfo.case.title || chatInfo.case.id).slice(0, 46) : (noTeamsMode ? 'Teams off' : 'no case selected'));
    }
    if (node.data && node.data.toolTitle && node.tab !== 'global-tab') return info.title + ' · feature node';
    return info.sub;
  }

  function updateInspectorTitle() {
    if (!inspector) return;
    var title = inspector.querySelector('.nx-inspector-title');
    var eyebrow = inspector.querySelector('.nx-inspector-eyebrow');
    var sub = inspector.querySelector('.nx-inspector-hero-sub');
    var icon = inspector.querySelector('.nx-inspector-hero-icon');
    if (!title) return;
    var ids = selectedIds();
    var node = selectedNodeId ? nodes.find(function (n) { return n.id === selectedNodeId; }) : null;
    if (!node && ids.length) node = nodes.find(function (n) { return n.id === ids[0]; });
    if (ids.length === 1 && node) {
      var info = TABS[node.tab];
      var label = nodeDisplayTitle(node);
      title.textContent = label;
      if (eyebrow) eyebrow.textContent = (node.data && node.data.tool ? 'Feature' : 'Node') + ' · ' + info.group;
      if (sub) sub.textContent = (label !== info.title ? info.title + ' · ' : '') + nodeDisplaySub(node);
      if (icon) icon.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + info.icon + '</svg>';
      inspector.style.setProperty('--nx-insp-active', info.color || 'var(--nx-accent)');
    } else if (ids.length > 1) {
      title.textContent = ids.length + ' nodes selected';
      if (eyebrow) eyebrow.textContent = 'Selection';
      if (sub) sub.textContent = 'Group drag · Ctrl+C / Ctrl+D · Delete';
      if (icon) icon.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>';
      inspector.style.setProperty('--nx-insp-active', 'var(--nx-accent)');
    } else {
      title.textContent = 'No node selected';
      if (eyebrow) eyebrow.textContent = 'Node';
      if (sub) sub.textContent = 'Select a node to configure its module';
      if (icon) icon.innerHTML = '';
      inspector.style.removeProperty('--nx-insp-active');
    }
  }

  function announce(message) {
    if (!liveRegionEl) liveRegionEl = document.getElementById('nx-sr-live');
    if (!liveRegionEl) return;
    liveRegionEl.textContent = '';
    setTimeout(function () { liveRegionEl.textContent = message; }, 20);
  }

  function trapFocusIn(container, e) {
    if (e.key !== 'Tab') return false;
    var items = Array.prototype.slice.call(container.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])')).filter(function (el) {
      return el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
    });
    if (!items.length) return false;
    var first = items[0], last = items[items.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first || !container.contains(document.activeElement)) {
        e.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
    return true;
  }

  function focusCanvas() {
    if (!canvasWrap) return;
    try { canvasWrap.focus({ preventScroll: true }); } catch (e) {}
  }

  function buildDefaultGraph() {
    nodes = [];
    connections = [];
    groups = [];
    stickyNotes = [];
    sandboxZones = [];
    nextNodeId = 1;
    nextConnId = 1;
    setSingleSelection(null);
    /* Default start nodes: Dork Generator and Cases, blinking so new users
       immediately see where an investigation starts. */
    var narrow = typeof window !== 'undefined' && window.innerWidth <= 720;
    addNode('generator-tab', narrow ? 24 : 16, narrow ? 112 : 120, { isStart: true });
    addNode('case-tab', narrow ? 24 : 292, narrow ? 430 : 390, { isStart: true });
  }

  function buildGraphData() {
    return {
      v: 1,
      locked: !!workflowLocked,
      nodes: nodes.map(function (n) {
        return {
          id: n.id,
          tab: n.tab,
          x: n.x,
          y: n.y,
          isStart: !!n.isStart,
          data: {
            input: (n.data && n.data.input) || '',
            output: (n.data && n.data.output) || '',
            label: (n.data && n.data.label) || '',
            tool: (n.data && n.data.tool) || '',
            toolTitle: (n.data && n.data.toolTitle) || '',
            action: (n.data && n.data.action) || '',
            lastRun: (n.data && n.data.lastRun) || '',
            runs: sanitizeNodeRuns(n.data && n.data.runs),
            tags: sanitizeNodeTags(n.data && n.data.tags),
            note: sanitizeNodeNote(n.data && n.data.note),
            bypassed: !!(n.data && n.data.bypassed),
            trigger: sanitizeNodeTrigger(n.data && n.data.trigger),
            pinnedOutput: sanitizeNodePinned(n.data && n.data.pinnedOutput),
          comments: sanitizeNodeComments(n.data && n.data.comments),
          locked: !!(n.data && n.data.locked),
          lockedBy: sanitizeNodeLockedBy(n.data && n.data.lockedBy),
          logic: sanitizeNodeLogic(n.tab, n.data && n.data.logic),
          branch: sanitizeNodeBranch(n.data && n.data.branch),
          subflowId: sanitizeSubflowId(n.data && n.data.subflowId),
          subflowVersion: sanitizeSubflowVersion(n.data && n.data.subflowVersion),
          transform: sanitizeNodeTransform(n.tab, n.data && n.data.transform),
          outputMap: sanitizeOutputMap(n.data && n.data.outputMap),
          table: sanitizeNodeTable(n.data && n.data.table),
          sensitive: sanitizeSensitiveFlag(n.data && n.data.sensitive),
          sandboxPreview: (n.data && n.data.sandboxPreview) || '',
          sandboxBranch: (n.data && n.data.sandboxBranch) || '',
          sandboxDetail: (n.data && n.data.sandboxDetail) || '',
          sandboxLastAt: (n.data && n.data.sandboxLastAt) || '',
          http: sanitizeHttpConfig(n.data && n.data.http),
          delaySeconds: sanitizeDelaySeconds(n.data && n.data.delaySeconds),
          chatCaseId: (n.data && n.data.chatCaseId) || '',
          httpStatus: (n.data && n.data.httpStatus) ? Number(n.data.httpStatus) || 0 : 0,
          httpStatusText: (n.data && n.data.httpStatusText) || '',
          httpFetchedAt: (n.data && n.data.httpFetchedAt) || '',
          batch: sanitizeBatchConfig(n.data && n.data.batch),
          breakpoint: !!(n.data && n.data.breakpoint)
          }
        };
      }),
      connections: connections.map(function (c) {
        return { id: c.id, fromNode: c.fromNode, fromPort: c.fromPort, toNode: c.toNode, toPort: c.toPort, label: sanitizeConnLabel(c.label) };
      }),
      groups: groups.map(function (g) {
        return { id: g.id, name: g.name, color: g.color, collapsed: !!g.collapsed, locked: !!g.locked, nodeIds: (g.nodeIds || []).filter(function (id) { return nodes.some(function (n) { return n.id === id; }); }) };
      }),
      stickyNotes: stickyNotes.map(function (sn) { return { id: sn.id, text: sn.text, x: sn.x, y: sn.y, color: sn.color }; }),
      sandboxZones: sandboxZones.map(function (z) { return { id: z.id, name: z.name, x: z.x, y: z.y, w: z.w, h: z.h, color: z.color }; })
    };
  }

  function buildGraphPayload() {
    var payload = buildGraphData();
    payload.view = { panX: panX, panY: panY, zoom: zoom };
    return payload;
  }

  function saveDesktopsStore() {
    try {
      localStorage.setItem(DESKTOPS_KEY, JSON.stringify({ active: activeDesktopId, desktops: desktops }));
    } catch (e) {}
  }

  function saveGraph() {
    try {
      var payload = buildGraphPayload();
      localStorage.setItem(GRAPH_KEY, JSON.stringify(payload));
      if (activeDesktopId) {
        var active = desktops.find(function (d) { return d.id === activeDesktopId; });
        if (active) active.graph = payload;
      }
      var activeProfile = profiles.filter(function (p) { return p.id === activeProfileId; })[0];
      if (activeProfile) {
        activeProfile.graph = payload;
        saveProfiles();
      }
      saveDesktopsStore();
      if (!graphSyncApplying && typeof scheduleGraphSync === 'function') scheduleGraphSync();
    } catch (e) { /* storage may be unavailable in file contexts */ }
  }

  function initDesktops() {
    var restored = false;
    try {
      var raw = localStorage.getItem(DESKTOPS_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.desktops)) {
          var valid = parsed.desktops.filter(function (d) { return d && d.id; }).slice(0, 12).map(function (d) {
            return { id: String(d.id), name: String(d.name || 'Desktop'), graph: d.graph || null, profileId: String(d.profileId || '') };
          });
          if (valid.length) {
            desktops = valid;
            activeDesktopId = (parsed.active && valid.some(function (d) { return d.id === parsed.active; })) ? parsed.active : valid[0].id;
            var active = valid.find(function (d) { return d.id === activeDesktopId; });
            if (active && active.graph && applyGraphPayload(active.graph, true)) restored = true;
          }
        }
      }
    } catch (e) {}
    if (!restored) {
      var legacy = null;
      try { legacy = JSON.parse(localStorage.getItem(GRAPH_KEY) || 'null'); } catch (e) {}
      if (legacy && applyGraphPayload(legacy, true)) {
        desktops = [{ id: 'desk-1', name: 'Desktop 1', graph: legacy, profileId: '' }];
        activeDesktopId = 'desk-1';
      } else {
        buildDefaultGraph();
        desktops = [{ id: 'desk-1', name: 'Desktop 1', graph: buildGraphPayload(), profileId: '' }];
        activeDesktopId = 'desk-1';
      }
    }
    saveDesktopsStore();
  }

  function profileNameForDesktop(d) {
    var pid = d && d.profileId ? d.profileId : activeProfileId;
    var p = profiles.filter(function (x) { return x.id === pid; })[0];
    return p ? p.name : 'Complete';
  }

  function renderDesktopBar() {
    var tabs = document.querySelector('.nx-app .nx-desktop-tabs');
    if (!tabs) return;
    tabs.innerHTML = desktops.map(function (d, i) {
      var label = d.name || ('Desktop ' + (i + 1));
      if (renamingDesktopId === d.id) {
        return '<input type="text" class="nx-desktop-rename-input" data-desktop-rename-input="' + escHtml(d.id) + '" value="' + escHtml(label) + '" maxlength="40" aria-label="Rename desktop">';
      }
      return '<button type="button" class="nx-desktop-tab' + (d.id === activeDesktopId ? ' active' : '') +
        '" role="tab" aria-selected="' + (d.id === activeDesktopId ? 'true' : 'false') +
        '" tabindex="' + (d.id === activeDesktopId ? '0' : '-1') +
        '" data-desktop-id="' + escHtml(d.id) + '" title="' + escHtml(label + ' · ' + profileNameForDesktop(d) + ' dock · double-click to rename, right-click for more') + '">' + escHtml(label) + '</button>';
    }).join('');
    tabs.querySelectorAll('[data-desktop-id]').forEach(function (btn) {
      var did = btn.getAttribute('data-desktop-id');
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (renamingDesktopId) return;
        switchDesktop(did);
      });
      btn.addEventListener('dblclick', function (e) {
        e.preventDefault();
        e.stopPropagation();
        beginDesktopRename(did);
      });
      btn.addEventListener('contextmenu', function (e) {
        e.preventDefault();
        e.stopPropagation();
        showDesktopMenu(did, e.clientX, e.clientY);
      });
    });
    var renameInput = tabs.querySelector('[data-desktop-rename-input]');
    if (renameInput) {
      var done = false;
      var finish = function (commit) {
        if (done) return;
        done = true;
        var did = renameInput.getAttribute('data-desktop-rename-input');
        if (commit) commitDesktopRename(did, renameInput.value); else cancelDesktopRename();
      };
      renameInput.addEventListener('keydown', function (e) {
        e.stopPropagation();
        if (e.key === 'Enter') { e.preventDefault(); finish(true); }
        else if (e.key === 'Escape') { e.preventDefault(); finish(false); }
      });
      renameInput.addEventListener('blur', function () { finish(true); });
      renameInput.addEventListener('click', function (e) { e.stopPropagation(); });
      renameInput.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      setTimeout(function () { try { renameInput.focus(); renameInput.select(); } catch (e) {} }, 0);
    }
    var removeBtn = document.querySelector('.nx-app .nx-desktop-remove');
    if (removeBtn) {
      removeBtn.disabled = desktops.length <= 1;
      var title = desktops.length <= 1 ? 'At least one desktop is required' : 'Remove current desktop';
      removeBtn.title = title;
      removeBtn.setAttribute('aria-label', title);
    }
  }

  function beginDesktopRename(id) {
    if (!desktops.some(function (d) { return d.id === id; })) return;
    hideDesktopMenu();
    renamingDesktopId = id;
    renderDesktopBar();
  }

  function commitDesktopRename(id, value) {
    var d = desktops.filter(function (x) { return x.id === id; })[0];
    var name = String(value || '').trim().slice(0, 40);
    renamingDesktopId = null;
    if (d && name) {
      d.name = name;
      var p = profiles.filter(function (x) { return x.id === d.profileId; })[0];
      if (p) p.name = name;
      saveProfiles();
    }
    saveDesktopsStore();
    renderDesktopBar();
    renderFavorites();
    if (name) { showToast('Desktop / profile renamed: ' + name, 'success'); announce('Desktop renamed to ' + name); }
  }

  function cancelDesktopRename() {
    renamingDesktopId = null;
    renderDesktopBar();
  }

  function hideDesktopMenu() {
    if (desktopMenuEl && desktopMenuEl.parentNode) desktopMenuEl.parentNode.removeChild(desktopMenuEl);
    desktopMenuEl = null;
    var rf = lastFocusBeforeDesktopMenu;
    lastFocusBeforeDesktopMenu = null;
    if (rf && rf.focus && rf.isConnected) { try { rf.focus({ preventScroll: true }); } catch (e) {} }
  }

  function showDesktopMenu(id, x, y) {
    var d = desktops.filter(function (item) { return item.id === id; })[0];
    if (!d) return;
    hideDesktopMenu();
    lastFocusBeforeDesktopMenu = document.activeElement;
    desktopMenuEl = document.createElement('div');
    desktopMenuEl.className = 'nx-desktop-menu';
    desktopMenuEl.setAttribute('role', 'menu');
    desktopMenuEl.setAttribute('aria-label', 'Desktop actions');
    var label = d.name || 'Desktop';
    desktopMenuEl.innerHTML = '<div class="nx-desktop-menu-title">' + escHtml(label) + '</div>' +
      '<button type="button" class="nx-desktop-menu-item" role="menuitem" data-desktop-action="rename">Rename</button>' +
      '<button type="button" class="nx-desktop-menu-item" role="menuitem" data-desktop-action="duplicate">Duplicate desktop</button>' +
      '<button type="button" class="nx-desktop-menu-item" role="menuitem" data-desktop-action="left">Move left</button>' +
      '<button type="button" class="nx-desktop-menu-item" role="menuitem" data-desktop-action="right">Move right</button>' +
      (desktops.length > 1 ? '<button type="button" class="nx-desktop-menu-item danger" role="menuitem" data-desktop-action="remove">Remove desktop</button>' : '');
    document.body.appendChild(desktopMenuEl);
    var rect = desktopMenuEl.getBoundingClientRect();
    desktopMenuEl.style.left = Math.max(8, Math.min(x, window.innerWidth - rect.width - 8)) + 'px';
    desktopMenuEl.style.top = Math.max(8, Math.min(y, window.innerHeight - rect.height - 8)) + 'px';
    desktopMenuEl.addEventListener('click', function (e) {
      e.stopPropagation();
      var btn = e.target.closest('[data-desktop-action]');
      if (!btn) return;
      var action = btn.getAttribute('data-desktop-action');
      hideDesktopMenu();
      if (action === 'rename') beginDesktopRename(id);
      else if (action === 'duplicate') duplicateDesktop(id);
      else if (action === 'left') moveDesktop(id, -1);
      else if (action === 'right') moveDesktop(id, 1);
      else if (action === 'remove') removeDesktopById(id);
    });
    desktopMenuEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hideDesktopMenu(); return; }
      trapFocusIn(desktopMenuEl, e);
    });
    setTimeout(function () {
      var first = desktopMenuEl ? desktopMenuEl.querySelector('.nx-desktop-menu-item') : null;
      if (first) first.focus();
    }, 0);
  }

  function duplicateDesktop(id) {
    if (desktops.length >= 12) return;
    var idx = desktops.findIndex(function (d) { return d.id === id; });
    if (idx < 0) return;
    saveGraph();
    var source = desktops[idx];
    var graph = source.id === activeDesktopId ? buildGraphPayload() : source.graph;
    var copyGraph = graph ? JSON.parse(JSON.stringify(graph)) : buildGraphPayload();
    var srcProfile = profiles.filter(function (p) { return p.id === (source.profileId || activeProfileId); })[0];
    var newProfileId = 'prof_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5);
    var copyName = ((source.name || 'Desktop') + ' copy').slice(0, 40);
    if (profiles.length < 24 && srcProfile) {
      profiles.push({
        id: newProfileId,
        name: copyName,
        color: nextProfileColor(),
        favorites: (srcProfile.favorites || favorites).map(function (f) { return Object.assign({}, f); }),
        graph: JSON.parse(JSON.stringify(copyGraph))
      });
      activeProfileId = newProfileId;
      favorites = profiles[profiles.length - 1].favorites.map(function (f) { return Object.assign({}, f); });
      saveFavorites();
    } else {
      newProfileId = source.profileId || activeProfileId;
    }
    var newId = 'desk-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1000);
    var copy = { id: newId, name: copyName, graph: copyGraph, profileId: newProfileId };
    desktops.splice(idx + 1, 0, copy);
    hideContextMenu();
    hideCommandPalette();
    hideProfileMenu();
    setSingleSelection(null);
    closeInspector();
    activeDesktopId = newId;
    history = [];
    historyIndex = -1;
    if (!applyGraphPayload(copyGraph, true)) buildDefaultGraph();
    render();
    recordHistory();
    saveGraph();
    renderFavorites();
    renderDesktopBar();
    updateHistoryButtons();
    showToast('Duplicated desktop: ' + copy.name, 'success');
    announce('Duplicated desktop as ' + copy.name);
  }

  function moveDesktop(id, dir) {
    var idx = desktops.findIndex(function (d) { return d.id === id; });
    var nextIdx = idx + dir;
    if (idx < 0 || nextIdx < 0 || nextIdx >= desktops.length) return;
    saveGraph();
    var item = desktops.splice(idx, 1)[0];
    desktops.splice(nextIdx, 0, item);
    saveDesktopsStore();
    renderDesktopBar();
    var activeTab = document.querySelector('.nx-desktop-tab.active');
    if (activeTab) { try { activeTab.focus({ preventScroll: true }); } catch (e) {} }
    announce('Moved desktop ' + (item.name || 'Desktop'));
  }

  function removeDesktopById(id) {
    if (desktops.length <= 1) return;
    var idx = desktops.findIndex(function (d) { return d.id === id; });
    if (idx < 0) return;
    saveGraph();
    if (id !== activeDesktopId) {
      desktops.splice(idx, 1);
      saveDesktopsStore();
      renderDesktopBar();
      showToast('Desktop removed', 'info');
      return;
    }
    desktops.splice(idx, 1);
    var next = desktops[Math.max(0, idx - 1)] || desktops[0];
    activeDesktopId = next.id;
    hideContextMenu();
    hideCommandPalette();
    hideProfileMenu();
    setSingleSelection(null);
    closeInspector();
    history = [];
    historyIndex = -1;
    if (!next.graph || !applyGraphPayload(next.graph, true)) buildDefaultGraph();
    applyDesktopProfile(next);
    render();
    recordHistory();
    saveGraph();
    renderDesktopBar();
    updateHistoryButtons();
    var activeTab = document.querySelector('.nx-desktop-tab.active');
    if (activeTab) { try { activeTab.focus({ preventScroll: true }); } catch (e) {} }
    announce('Removed desktop. Now on ' + (next.name || 'Desktop'));
  }

  function setupDesktopBar() {
    var add = document.querySelector('.nx-app .nx-desktop-add');
    var remove = document.querySelector('.nx-app .nx-desktop-remove');
    var tabs = document.querySelector('.nx-app .nx-desktop-tabs');
    if (add) add.addEventListener('click', function (e) { e.stopPropagation(); addDesktop(); });
    if (remove) remove.addEventListener('click', function (e) { e.stopPropagation(); removeCurrentDesktop(); });
    if (tabs) tabs.addEventListener('keydown', function (e) {
      if (!/^(ArrowLeft|ArrowRight|Home|End)$/.test(e.key)) return;
      if (!desktops.length) return;
      e.preventDefault();
      var idx = desktops.findIndex(function (d) { return d.id === activeDesktopId; });
      if (e.key === 'ArrowLeft') idx = (idx - 1 + desktops.length) % desktops.length;
      else if (e.key === 'ArrowRight') idx = (idx + 1) % desktops.length;
      else if (e.key === 'Home') idx = 0;
      else if (e.key === 'End') idx = desktops.length - 1;
      var target = desktops[idx];
      if (target && target.id !== activeDesktopId) switchDesktop(target.id);
      var activeBtn = tabs.querySelector('.nx-desktop-tab.active');
      if (activeBtn) activeBtn.focus();
    });
    renderDesktopBar();
  }

  function addDesktop() {
    createNewNetwork();
  }

  function createNewNetwork() {
    saveGraph();
    var prev = profiles.filter(function (p) { return p.id === activeProfileId; })[0];
    if (prev) {
      prev.favorites = favorites.map(function (f) { return Object.assign({}, f); });
      prev.graph = JSON.parse(JSON.stringify(buildGraphPayload()));
      saveProfiles();
    }
    if (profiles.length >= 24 || desktops.length >= 12) { showToast('Workspace limit reached', 'warn'); return; }
    var maxN = 0;
    profiles.forEach(function (p) { var m = String(p.name || '').match(/^Network (\d+)/i); if (m) maxN = Math.max(maxN, parseInt(m[1], 10)); });
    var num = maxN + 1;
    var name = 'Network ' + num;
    var id = 'prof_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5);
    var nf = favorites.map(function (f) { return Object.assign({}, f); });
    profiles.push({ id: id, name: name, color: nextProfileColor(), favorites: nf, graph: null });
    activeProfileId = id;
    favorites = nf;
    saveFavorites();
    var deskId = 'desk-' + Date.now().toString(36) + '-' + num;
    desktops.push({ id: deskId, name: name, graph: null, profileId: id });
    activeDesktopId = deskId;
    hideContextMenu();
    hideCommandPalette();
    hideProfileMenu();
    hideDesktopMenu();
    setSingleSelection(null);
    closeInspector();
    history = [];
    historyIndex = -1;
    buildDefaultGraph();
    zoom = 1; panX = 0; panY = 0;
    render();
    recordHistory();
    saveGraph();
    renderFavorites();
    renderDesktopBar();
    updateHistoryButtons();
    var activeTab = document.querySelector('.nx-desktop-tab.active');
    if (activeTab) { try { activeTab.focus({ preventScroll: true }); } catch (e) {} }
    showToast('New node network created: ' + name, 'success');
    announce('New node network ' + name + ' created with a blank start graph');
  }

  function removeCurrentDesktop() {
    removeDesktopById(activeDesktopId);
  }

  function switchDesktop(id) {
    if (!id || id === activeDesktopId) return;
    var target = desktops.find(function (d) { return d.id === id; });
    if (!target) return;
    saveGraph();
    activeDesktopId = id;
    hideContextMenu();
    hideCommandPalette();
    hideProfileMenu();
    hideDesktopMenu();
    setSingleSelection(null);
    closeInspector();
    history = [];
    historyIndex = -1;
    if (!target.graph || !applyGraphPayload(target.graph, true)) buildDefaultGraph();
    applyDesktopProfile(target);
    render();
    recordHistory();
    saveGraph();
    renderDesktopBar();
    updateHistoryButtons();
    announce('Desktop: ' + (target.name || 'Desktop') + ' · ' + profileNameForDesktop(target) + ' dock');
  }

  function applyDesktopProfile(desk) {
    if (!desk) return;
    var wanted = desk.profileId;
    if (!wanted || !profiles.some(function (p) { return p.id === wanted; })) {
      desk.profileId = activeProfileId;
      saveDesktopsStore();
      return;
    }
    if (wanted === activeProfileId) return;
    var target = profiles.filter(function (p) { return p.id === wanted; })[0];
    if (!target) return;
    activeProfileId = target.id;
    favorites = target.favorites.map(function (f) { return Object.assign({}, f); });
    saveFavorites();
    renderFavorites();
  }

  function scheduleSave() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      saveTimer = null;
      recordHistory();
      saveGraph();
    }, 160);
  }

  function updateHistoryButtons() {
    var undoBtn = document.querySelector('.nx-app .nx-undo');
    var redoBtn = document.querySelector('.nx-app .nx-redo');
    var runBtn = document.querySelector('.nx-app .nx-run-workflow');
    var helpBtn = document.querySelector('.nx-app .nx-help');
    var globalBtn = document.querySelector('.nx-app .nx-global-btn');
    if (undoBtn) undoBtn.disabled = historyIndex <= 0;
    if (redoBtn) redoBtn.disabled = historyIndex >= history.length - 1;
  }

  function recordHistory() {
    if (historyRestoring) return;
    var snap = JSON.stringify(buildGraphData());
    if (historyIndex >= 0 && history[historyIndex] === snap) return;
    history = history.slice(0, historyIndex + 1);
    history.push(snap);
    if (history.length > 80) history.shift();
    historyIndex = history.length - 1;
    updateHistoryButtons();
  }

  function applyGraphPayload(parsed, applyView) {
    if (!parsed || !Array.isArray(parsed.nodes) || !parsed.nodes.length) return false;
    workflowLocked = !!parsed.locked;
    var loadedNodes = [];
    var maxNode = 0;
    parsed.nodes.forEach(function (n) {
      if (!n || !TABS[n.tab] || typeof n.x !== 'number' || typeof n.y !== 'number') return;
      var id = String(n.id || 'node-' + (maxNode + 1));
      var m = id.match(/(\d+)$/);
      if (m) maxNode = Math.max(maxNode, parseInt(m[1], 10));
      loadedNodes.push({
        id: id,
        tab: n.tab,
        x: n.x,
        y: n.y,
        isStart: !!n.isStart,
        inputs: [],
        outputs: [],
        data: {
          input: n.data && n.data.input != null ? n.data.input : '',
          output: n.data && n.data.output != null ? n.data.output : '',
          label: n.data && n.data.label != null ? n.data.label : '',
          tool: n.data && n.data.tool != null ? String(n.data.tool) : '',
          toolTitle: n.data && n.data.toolTitle != null ? String(n.data.toolTitle) : '',
          action: n.data && n.data.action != null ? String(n.data.action) : '',
          lastRun: n.data && n.data.lastRun != null ? n.data.lastRun : '',
          runs: sanitizeNodeRuns(n.data && n.data.runs),
          tags: sanitizeNodeTags(n.data && n.data.tags),
          note: sanitizeNodeNote(n.data && n.data.note),
          bypassed: !!(n.data && n.data.bypassed),
          trigger: sanitizeNodeTrigger(n.data && n.data.trigger),
          pinnedOutput: sanitizeNodePinned(n.data && n.data.pinnedOutput),
          comments: sanitizeNodeComments(n.data && n.data.comments),
          locked: !!(n.data && n.data.locked),
          lockedBy: sanitizeNodeLockedBy(n.data && n.data.lockedBy),
          logic: sanitizeNodeLogic(n.tab, n.data && n.data.logic),
          branch: sanitizeNodeBranch(n.data && n.data.branch),
          subflowId: sanitizeSubflowId(n.data && n.data.subflowId),
          subflowVersion: sanitizeSubflowVersion(n.data && n.data.subflowVersion),
          transform: sanitizeNodeTransform(n.tab, n.data && n.data.transform),
          outputMap: sanitizeOutputMap(n.data && n.data.outputMap),
          table: sanitizeNodeTable(n.data && n.data.table),
          sensitive: sanitizeSensitiveFlag(n.data && n.data.sensitive),
          sandboxPreview: n.data && n.data.sandboxPreview != null ? String(n.data.sandboxPreview).slice(0, 4000) : '',
          sandboxBranch: n.data && n.data.sandboxBranch != null ? String(n.data.sandboxBranch).slice(0, 80) : '',
          sandboxDetail: n.data && n.data.sandboxDetail != null ? String(n.data.sandboxDetail).slice(0, 240) : '',
          sandboxLastAt: n.data && n.data.sandboxLastAt != null ? String(n.data.sandboxLastAt).slice(0, 40) : '',
          http: sanitizeHttpConfig(n.data && n.data.http),
          delaySeconds: sanitizeDelaySeconds(n.data && n.data.delaySeconds),
          chatCaseId: n.data && n.data.chatCaseId != null ? String(n.data.chatCaseId).slice(0, 80) : '',
          httpStatus: n.data && n.data.httpStatus ? Number(n.data.httpStatus) || 0 : 0,
          httpStatusText: n.data && n.data.httpStatusText ? String(n.data.httpStatusText).slice(0, 120) : '',
          httpFetchedAt: n.data && n.data.httpFetchedAt ? String(n.data.httpFetchedAt).slice(0, 40) : '',
          batch: sanitizeBatchConfig(n.data && n.data.batch),
          breakpoint: !!(n.data && n.data.breakpoint)
        }
      });
    });
    if (!loadedNodes.length) return false;
    nodes = loadedNodes;
    var loadedConns = [];
    var maxConn = 0;
    (Array.isArray(parsed.connections) ? parsed.connections : []).forEach(function (c) {
      if (!c || !nodes.some(function (n) { return n.id === c.fromNode; }) || !nodes.some(function (n) { return n.id === c.toNode; })) return;
      var cid = String(c.id || 'conn-' + (maxConn + 1));
      var cm = cid.match(/(\d+)$/);
      if (cm) maxConn = Math.max(maxConn, parseInt(cm[1], 10));
      var fromNodeRef = nodes.find(function (n) { return n.id === c.fromNode; });
      var toNodeRef = nodes.find(function (n) { return n.id === c.toNode; });
      loadedConns.push({
        id: cid, fromNode: c.fromNode,
        fromPort: normalizeLoadedPort(c.fromPort, 'output', fromNodeRef),
        toNode: c.toNode,
        toPort: normalizeLoadedPort(c.toPort, 'input', toNodeRef),
        label: sanitizeConnLabel(c.label)
      });
    });
    connections = loadedConns;
    nextNodeId = maxNode + 1;
    nextConnId = maxConn + 1;
    groups = (Array.isArray(parsed.groups) ? parsed.groups : []).map(function (g) {
      if (!g || !g.id) return null;
      var ids = (Array.isArray(g.nodeIds) ? g.nodeIds : []).map(String).filter(function (id) { return nodes.some(function (n) { return n.id === id; }); });
      if (!ids.length) return null;
      return {
        id: String(g.id),
        name: String(g.name || 'Group').trim().slice(0, 60) || 'Group',
        color: /^#[0-9a-f]{6}$/i.test(String(g.color || '')) ? String(g.color) : GROUP_COLORS[0],
        collapsed: !!g.collapsed,
        locked: !!g.locked,
        nodeIds: ids
      };
    }).filter(Boolean);
    stickyNotes = (Array.isArray(parsed.stickyNotes) ? parsed.stickyNotes : []).map(sanitizeStickyNote).filter(Boolean);
    sandboxZones = (Array.isArray(parsed.sandboxZones) ? parsed.sandboxZones : []).map(sanitizeSandboxZone).filter(Boolean);
    focusFilter = null;
    closeLineageView();
    rebuildLinks();
    if (applyView && parsed.view && typeof parsed.view.zoom === 'number' && parsed.view.zoom >= 0.3 && parsed.view.zoom <= 2.5) {
      zoom = parsed.view.zoom;
      panX = Number(parsed.view.panX) || 0;
      panY = Number(parsed.view.panY) || 0;
    }
    return true;
  }

  function restoreGraph() {
    try {
      var raw = localStorage.getItem(GRAPH_KEY);
      if (!raw) return false;
      return applyGraphPayload(JSON.parse(raw), true);
    } catch (e) {
      return false;
    }
  }

  function restoreHistorySnapshot(snap) {
    try {
      var parsed = JSON.parse(snap);
      historyRestoring = true;
      unmountModuleTab();
      setSingleSelection(null);
      closeInspector();
      applyGraphPayload(parsed, false);
      render();
      scheduleSave();
    } catch (e) { /* ignore corrupt history */ }
    finally {
      historyRestoring = false;
    }
  }

  function undoGraph() {
    if (historyIndex <= 0) return;
    historyIndex -= 1;
    restoreHistorySnapshot(history[historyIndex]);
    updateHistoryButtons();
  }

  function redoGraph() {
    if (historyIndex >= history.length - 1) return;
    historyIndex += 1;
    restoreHistorySnapshot(history[historyIndex]);
    updateHistoryButtons();
  }

  function loadRecentSpecs() {
    try {
      var raw = localStorage.getItem(RECENT_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      recentSpecs = Array.isArray(arr) ? arr.filter(function (x) { return x && x.tab && TABS[x.tab]; }).slice(0, 8) : [];
    } catch (e) { recentSpecs = []; }
  }

  function rememberRecentSpec(spec) {
    if (!spec || !spec.tab || !TABS[spec.tab]) return;
    var item = { tab: spec.tab, card: spec.card || '', title: spec.title || TABS[spec.tab].title, group: spec.group || TABS[spec.tab].title };
    recentSpecs = recentSpecs.filter(function (x) { return !(x.tab === item.tab && (x.card || '') === (item.card || '')); });
    recentSpecs.unshift(item);
    if (recentSpecs.length > 8) recentSpecs.length = 8;
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(recentSpecs)); } catch (e) {}
  }

  function openFactsFocus(tab) {
    var which = tab === 'people' ? 'people' : 'facts';
    if (periphery.collapsed) { periphery.collapsed = false; savePeriphery(); }
    periphery.tab = which;
    savePeriphery();
    renderPeripheryCard();
    var inp = document.querySelector(which === 'people' ? '#nx-person-name' : '#nx-fact-input');
    if (inp) { try { inp.focus({ preventScroll: true }); } catch (e) {} }
    announce(which === 'people' ? 'Interesting people input focused' : 'Facts input focused');
  }

  function openCaseInWorkspace(caseId, title) {
    if (!caseId) return;
    try {
      if (typeof window.huginCaseSetActive === 'function') window.huginCaseSetActive(caseId, title);
      try { localStorage.setItem('od-case-active', caseId); } catch (e0) {}
      if (typeof window.odCaseActivate === 'function') { try { window.odCaseActivate(caseId); } catch (e1) {} }
    } catch (e) {}
    var existing = nodes.filter(function (n) { return n.tab === 'case-tab'; })[0];
    if (existing) centerNode(existing.id);
    else addModuleSmart('case-tab');
    updatePeripheryCaseChip();
    showToast('Active case: ' + (title || 'Case'), 'info');
    announce('Opened case ' + (title || ''));
  }

  function applyMode(mode, announceChange) {
    var simple = mode !== 'advanced';
    document.body.classList.toggle('nx-simple-mode', simple);
    document.body.classList.toggle('nx-advanced-mode', !simple);
    try { localStorage.setItem('hugin_nodes_mode_v1', simple ? 'simple' : 'advanced'); } catch (e) {}
    var btn = document.querySelector('.nx-mode-btn');
    if (btn) {
      var label = simple ? 'Switch to Advanced mode' : 'Switch to Simple mode';
      btn.title = label;
      btn.setAttribute('data-tip', label);
      btn.setAttribute('aria-label', label);
      btn.setAttribute('aria-pressed', String(!simple));
      btn.setAttribute('data-mode', simple ? 'simple' : 'advanced');
    }
    if (simple && inspector) {
      inspector.classList.remove('nx-inspector-advanced');
      var ab = inspector.querySelector('.nx-btn-advanced');
      if (ab) ab.textContent = 'Show advanced controls';
    }
    if (typeof updateSessionChip === 'function') { try { updateSessionChip(); } catch (e) {} }
    if (announceChange) {
      showToast(simple ? 'Simple mode' : 'Advanced mode', 'info');
      announce(simple ? 'Simple mode: fewer controls shown' : 'Advanced mode: all controls shown');
    }
  }

  function initMode() {
    var saved = 'simple';
    try { var raw = localStorage.getItem('hugin_nodes_mode_v1'); if (raw === 'advanced') saved = 'advanced'; } catch (e) {}
    applyMode(saved, false);
    var btn = document.querySelector('.nx-mode-btn');
    if (btn) btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var isSimple = document.body.classList.contains('nx-simple-mode');
      applyMode(isSimple ? 'advanced' : 'simple', true);
    });
  }

  function init() {
    canvasWrap = document.querySelector('.nx-canvas-wrap');
    canvas = document.querySelector('.nx-canvas');
    connectionsSvg = document.querySelector('.nx-connections');
    inspector = document.querySelector('.nx-inspector');
    inspectorContent = document.querySelector('.nx-inspector-content');
    inspectorEmpty = document.querySelector('.nx-inspector-empty');
    addBtn = document.querySelector('.nx-add-btn');
    if (canvas) {
      var guides = document.createElement('div');
      guides.className = 'nx-guides';
      guides.innerHTML = '<div class="nx-guide nx-guide-v"></div><div class="nx-guide nx-guide-h"></div>';
      canvas.appendChild(guides);
    }
    if (inspector) {
      inspector.classList.remove('hidden');
      document.body.classList.add('nx-inspector-open');
      document.body.classList.add('nx-inspector-collapsed');
      inspector.querySelectorAll(':scope > :not(.nx-inspector-handle)').forEach(function (el) {
        el.setAttribute('aria-hidden', 'true');
        try { el.inert = true; } catch (e) {}
      });
    }
    if (addBtn) {
      addBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (contextMenuEl) { hideContextMenu(); return; }
        var rect = addBtn.getBoundingClientRect();
        showContextMenu(rect.left, rect.bottom + 8, { anchorEl: addBtn, placeAtCenter: true });
      });
    }

    if (!canvasWrap || !canvas || !connectionsSvg || !inspector) return;

    loadExtensions();
    loadPrivacy();
    loadSchedulerState();
    loadGraphSyncState();
    initDesktops();

    renderCanvas();
    setupCanvasEvents();
    setupCanvasDropZone();
    setupInspectorEvents();
    setupContextMenu();
    setupViewControls();
    setupMinimap();
    setupDesktopBar();
    initMode();
    loadRecentSpecs();
    loadRecentCommands();
    loadPinnedCommands();
    loadCustomTemplates();
    loadCheckpoints();
    loadWorkflowRuns();
    loadVariants();
    loadSubflows();
    loadGridSettings();
    var gridBtn = document.querySelector('.nx-grid-toggle');
    if (gridBtn) gridBtn.addEventListener('click', function (e) { e.stopPropagation(); toggleSnapToGrid(); });
    setupKeyboard();
    initPeripheryCard();
    initFavorites();
    initFloatingCollab();
    render();
    recordHistory();
    initNodesSnapPop();
    initNodesTooltips();
    window.huginNodesOpenTour = openNodesTour;
    window.huginNodesOpenLogin = openPreloadLogin;
    window.huginNodesOpenDiagnostics = openNodesDiagnostics;
    window.huginNodesCloseTour = closeNodesTour;
    window.huginNodesToggleSandbox = toggleNodesSandbox;
    window.huginNodesDrawSandboxZone = function () { drawSandboxZoneMode(); };
    window.huginNodesSandboxZones = function () { return JSON.parse(JSON.stringify(sandboxZones)); };
    window.huginNodesToggleFoldAll = toggleInspectorFoldAll;
    window.huginNodesOpenServerGuide = function () { return openNodesServerGuide(); };
    window.huginNodesOpenPythonGuide = function () { return openNodesServerGuide('python'); };
    window.huginNodesIsSandboxOn = isNodesSandboxOn;
    syncNodesSandboxState();
    (function initInspectorFoldButton() {
      var header = inspector ? inspector.querySelector('.nx-inspector-header') : null;
      if (!header || header.querySelector('.nx-inspector-foldall')) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nx-inspector-foldall nx-inspector-collapse';
      btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M7 8l5-4 5 4M7 16l5 4 5-4"/></svg>';
      btn.addEventListener('click', function (e) { e.stopPropagation(); toggleInspectorFoldAll(); });
      var closeBtn = header.querySelector('.nx-inspector-close');
      if (closeBtn) header.insertBefore(btn, closeBtn); else header.appendChild(btn);
      syncInspectorFoldAllButton();
    })();
    if (inspectorContent) {
      inspectorContent.addEventListener('toggle', function () { syncInspectorFoldAllButton(); }, true);
    }
    initNodeCollabPresence();
    initPreload();
    checkMissedTriggers('reopen');
    startBackupScheduler();
    try {
      var restoredMsg = sessionStorage.getItem('hugin_nodes_restore_msg_v1');
      if (restoredMsg) { sessionStorage.removeItem('hugin_nodes_restore_msg_v1'); setTimeout(function () { showToast(restoredMsg, 'success'); }, 700); }
    } catch (eRm) {}
    if (location.hash === '#triggers') setTimeout(function () { openTriggerDashboard(); }, 500);
    if (graphSyncHasEndpoint()) {
      setTimeout(function () { if (graphSyncHasEndpoint()) syncGraphWithTeam(true); }, 1400);
      if (graphSyncAutoTimer) clearInterval(graphSyncAutoTimer);
      graphSyncAutoTimer = setInterval(function () {
        if (document.visibilityState === 'hidden') return;
        var c = collabSyncConf();
        if (!c.endpoint) return;
        if (c.auto || graphSyncState.pendingLocalAt) syncGraphWithTeam(true);
      }, 30000);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') checkMissedTriggers('resume');
    });
    window.addEventListener('focus', function () { checkMissedTriggers('focus'); });
    window.huginNodesBuildGraphSvg = function (scope) { return buildGraphExportSvg(scope || 'all'); };
    window.huginNodesExportTemplates = exportTemplatesJson;
    window.huginNodesOpenTemplateGallery = openTemplateDialog;
    window.huginNodesExportOnePreset = exportOnePreset;
    window.huginNodesExportOneSubflow = exportOneSubflow;
    window.huginNodesOpenCheckpoints = openCheckpointDialog;
    window.huginNodesCheckpointDiff = function (id) { var cp = checkpoints.filter(function (x) { return x.id === id; })[0]; return cp ? computeCheckpointDiff(cp) : null; };
    window.huginNodesOpenOutput = openOutputInspector;
    window.huginNodesOpenLineage = openLineageView;
    window.huginNodesOpenWorkflowPanel = openWorkflowRunPanel;
    window.huginNodesOpenPresets = openVariantDialog;
    window.huginNodesOpenHealth = openGraphHealthPanel;
    window.huginNodesOpenTriggers = openTriggerDashboard;
    window.huginNodesOpenRunTimeline = openRunTimelinePanel;
    window.huginNodesAutoLayout = autoLayout;
    window.huginNodesToggleSnapToGrid = toggleSnapToGrid;
    window.huginNodesCycleGridSize = cycleGridSize;
    window.huginNodesSetSnapToGrid = function (on) { snapToGrid = !!on; applyGridVisual(); saveGridSettings(); return snapToGrid; };
    window.huginNodesGetSnapToGrid = function () { return { snap: snapToGrid, size: gridSize, minimap: minimapEnabled }; };
    window.huginNodesToggleMinimap = toggleMinimap;
    window.huginNodesRewireConnection = rewireConnection;
    window.huginNodesSetConnectionLabel = function (connId, label) { var c = connections.find(function (x) { return x.id === connId; }); if (!c) return false; c.label = sanitizeConnLabel(label); render(); scheduleSave(); return true; };
    window.huginNodesIsolateChain = isolateChainFromNode;
    window.huginNodesToggleFocusIsolation = toggleFocusIsolation;
    window.huginNodesFocusState = function () { return focusFilter ? { label: focusFilter.label, hide: !!focusFilter.hide, count: Object.keys(focusFilter.ids || {}).length } : null; };
    window.huginNodesArmBackgroundSync = registerTriggerBackgroundSync;
    window.huginNodesCheckMissedTriggers = checkMissedTriggers;
    window.huginNodesSchedulerState = function () { return JSON.parse(JSON.stringify(schedulerState)); };
    window.huginNodesOpenSubflows = openSubflowDialog;
    window.huginNodesPackSubflow = packSelectionAsSubflow;
    window.huginNodesExpandSubflow = expandSubflowInstance;
    window.huginNodesOpenSubflowDesktop = openSubflowAsDesktop;
    window.huginNodesUpdateSubflow = updateSubflowFromSelection;
    window.huginNodesDryRun = dryRunWorkflow;
    window.huginNodesStartDebugRun = startDebugRun;
    window.huginNodesDebugStep = function () { resumeDebugRun(true); };
    window.huginNodesDebugContinue = function () { resumeDebugRun(false); };
    window.huginNodesDebugStop = cancelWorkflow;
    window.huginNodesDebugState = function () { return debugSession ? { paused: !!debugSession.paused, atNodeId: debugSession.atNodeId || '', reason: debugSession.reason || '', idx: debugSession.idx, total: debugSession.order.length } : null; };
    window.huginNodesToggleBreakpoint = toggleNodeBreakpoint;
    window.huginNodesRerunFrom = rerunFromNode;
    window.huginNodesOpenExtensions = openExtensionManager;
    window.huginNodesOpenGraphSync = openGraphSyncPanel;
    window.huginNodesSyncGraph = syncGraphWithTeam;
    window.huginNodesResolveGraphConflict = resolveGraphSyncConflict;
    window.huginNodesOpenGlobalSearch = openGlobalSearch;
    window.huginNodesOpenBackups = openBackupPanel;
    window.huginNodesCreateBackup = createLocalBackup;
    window.huginNodesRestoreBackup = restoreLocalBackup;
    window.huginNodesListBackups = listLocalBackups;
    window.huginNodesOpenPrivacy = openPrivacyPanel;
    window.huginNodesMaskText = maskSensitiveText;
    window.huginNodesEncrypt = encryptLocalObject;
    window.huginNodesDecrypt = decryptLocalObject;
    window.huginNodesApplyOutputMap = applyOutputMap;
    window.huginNodesEvaluateTransform = evaluateTransformNode;
    window.huginNodesIsViewer = isViewerRole;
    window.huginNodesIsWorkflowLocked = function () { return workflowLocked; };
    window.huginNodesSetWorkflowLocked = function (v) { if (v && isViewerRole()) return false; workflowLocked = !!v; render(); scheduleSave(); return true; };
    window.huginNodesAnalyzeHealth = analyzeGraphHealth;
    window.huginNodesShareSelection = shareSelectionWithTeam;
    window.huginNodesAddSticky = addStickyNoteSmart;
    window.huginNodesToggleLock = toggleNodeLock;
    if (periphery.monitorEnabled) setTimeout(scanAllNodeOutputs, 250);
  }

  /* ---------- Palette ---------- */
  function buildPalette() {} // Right-click menu instead

  function addNode(tabId, x, y, opts) {
    if (!graphWriteAllowed('add nodes')) return null;
    var info = TABS[tabId];
    if (!info) {
      console.error('No info for tab:', tabId);
      return null;
    }
    var node = {
      id: 'node-' + (nextNodeId++),
      tab: tabId,
      x: x,
      y: y,
      isStart: !!(opts && opts.isStart),
      inputs: [],
      outputs: [],
      data: {
        input: '', output: '', label: '',
        tool: opts && opts.tool ? String(opts.tool) : '',
        toolTitle: opts && opts.toolTitle ? String(opts.toolTitle) : '',
        action: opts && opts.action ? String(opts.action) : '',
        tags: [], note: '', bypassed: false, runs: [], trigger: { type: 'none', seconds: 30 }, pinnedOutput: '', comments: [], locked: false, lockedBy: '', logic: sanitizeNodeLogic(tabId, defaultLogicConfig(tabId)), branch: '', subflowId: '', subflowVersion: 0, transform: sanitizeNodeTransform(tabId, null), outputMap: '', table: sanitizeNodeTable(null), sensitive: false, http: sanitizeHttpConfig(null), delaySeconds: 1, chatCaseId: '', batch: sanitizeBatchConfig(null), breakpoint: false
      }
    };
    nodes.push(node);
    return node;
  }

  function findFreeSpot(baseX, baseY) {
    var offsets = [[0, 0], [300, 0], [-300, 0], [0, 300], [0, -300], [300, 300], [-300, 300], [300, -300], [-300, -300], [600, 0], [-600, 0], [0, 600], [0, -600]];
    var rect = canvasWrap ? canvasWrap.getBoundingClientRect() : { width: 1200, height: 800 };
    var inspW = inspector && !inspector.classList.contains('hidden') ? inspector.offsetWidth : 0;
    var visW = Math.max(280, rect.width - inspW);
    var worldLeft = (16 - panX) / zoom;
    var worldRight = (visW - 16 - panX) / zoom - 264;
    var worldTop = (72 - panY) / zoom;
    var worldBottom = (rect.height - 24 - panY) / zoom - 230;
    if (worldRight < worldLeft) worldRight = worldLeft;
    if (worldBottom < worldTop) worldBottom = worldTop;
    for (var i = 0; i < offsets.length; i++) {
      var x = Math.max(worldLeft, Math.min(worldRight, baseX + offsets[i][0]));
      var y = Math.max(worldTop, Math.min(worldBottom, baseY + offsets[i][1]));
      var overlaps = nodes.some(function (n) {
        var el = canvas && canvas.querySelector('.nx-node[data-node-id="' + n.id + '"]');
        var w = el ? el.offsetWidth : 264;
        var h = el ? el.offsetHeight : 230;
        return x < n.x + w + 20 && x + 264 + 20 > n.x && y < n.y + h + 20 && y + 230 + 20 > n.y;
      });
      if (!overlaps) return { x: x, y: y };
    }
    return { x: worldLeft, y: worldTop };
  }

  function createNodeAt(tabId, clientX, clientY) {
    var node = addNode(tabId, clientX, clientY);
    if (!node) return;
    rememberRecentSpec({ tab: tabId, title: TABS[tabId].title });
    setSingleSelection(node.id);
    render();
    openInspector(node.id, true);
    scheduleSave();
  }

  /* ---------- Sandbox zones: drawn rectangles where execution stays in sandbox preview ---------- */
  function sanitizeHttpConfig(raw) {
    var r = raw && typeof raw === 'object' ? raw : {};
    var method = String(r.method || 'GET').toUpperCase();
    if (['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].indexOf(method) < 0) method = 'GET';
    var timeout = Number(r.timeout);
    if (!isFinite(timeout)) timeout = 15;
    timeout = Math.max(1, Math.min(60, Math.round(timeout)));
    return {
      method: method,
      url: String(r.url == null ? '' : r.url).trim().slice(0, 2000),
      headers: String(r.headers == null ? '' : r.headers).slice(0, 4000),
      body: String(r.body == null ? '' : r.body).slice(0, 20000),
      timeout: timeout
    };
  }

  function sanitizeDelaySeconds(v) {
    var n = Number(v);
    if (!isFinite(n) || n <= 0) n = 1;
    return Math.max(0.1, Math.min(120, Math.round(n * 100) / 100));
  }

  function sanitizeConnLabel(v) {
    return v == null ? '' : String(v).replace(/\s+/g, ' ').trim().slice(0, 80);
  }

  function sanitizeBatchConfig(raw) {
    var base = { subflowId: '', inputMode: 'lines', outputMode: 'lines', maxRows: 200, stopOnError: false };
    if (!raw || typeof raw !== 'object') return base;
    return {
      subflowId: sanitizeSubflowId(raw.subflowId),
      inputMode: raw.inputMode === 'json' ? 'json' : 'lines',
      outputMode: raw.outputMode === 'json' ? 'json' : (raw.outputMode === 'concat' ? 'concat' : 'lines'),
      maxRows: Math.max(1, Math.min(1000, parseInt(raw.maxRows, 10) || 200)),
      stopOnError: !!raw.stopOnError
    };
  }

  function sanitizeSandboxZone(z) {
    if (!z || typeof z !== 'object') return null;
    var w = Math.max(60, Math.min(4000, Number(z.w) || 0));
    var h = Math.max(60, Math.min(3000, Number(z.h) || 0));
    if (!w || !h) return null;
    return {
      id: String(z.id || ('sbz_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5))),
      name: String(z.name || 'Sandbox zone').trim().slice(0, 60) || 'Sandbox zone',
      x: Number(z.x) || 0, y: Number(z.y) || 0, w: w, h: h,
      color: /^#[0-9a-f]{6}$/i.test(String(z.color || '')) ? String(z.color) : SANDBOX_ZONE_COLOR
    };
  }

  function nodeInsideZone(node, zone) {
    if (!node || !zone) return false;
    var cx = Number(node.x || 0) + 132;
    var cy = Number(node.y || 0) + 100;
    return cx >= zone.x && cx <= zone.x + zone.w && cy >= zone.y && cy <= zone.y + zone.h;
  }

  function sandboxZoneForNode(node) {
    if (!node || !sandboxZones.length) return null;
    for (var i = 0; i < sandboxZones.length; i++) if (nodeInsideZone(node, sandboxZones[i])) return sandboxZones[i];
    return null;
  }

  function isNodeInSandboxZone(node) { return !!sandboxZoneForNode(node); }

  function addSandboxZone(bounds, name) {
    var zone = sanitizeSandboxZone({
      id: 'sbz_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
      name: name || ('Sandbox ' + (sandboxZones.length + 1)),
      x: bounds.x, y: bounds.y, w: bounds.w, h: bounds.h, color: SANDBOX_ZONE_COLOR
    });
    if (!zone) return null;
    sandboxZones.push(zone);
    render();
    saveGraph();
    recordHistory();
    showToast('Sandbox zone created: ' + zone.name + ' · nodes inside run in sandbox preview only', 'success');
    announce('Sandbox zone ' + zone.name + ' created');
    return zone;
  }

  function removeSandboxZone(zoneId) {
    sandboxZones = sandboxZones.filter(function (z) { return z.id !== zoneId; });
    render();
    scheduleSave();
    showToast('Sandbox zone removed', 'info');
    announce('Sandbox zone removed');
  }

  function renameSandboxZone(zoneId) {
    var zone = sandboxZones.filter(function (z) { return z.id === zoneId; })[0];
    if (!zone) return;
    openTextPrompt('Rename sandbox zone', 'Zone name…', zone.name, function (value) {
      var label = String(value || '').trim().slice(0, 60);
      if (!label) return;
      zone.name = label;
      renderSandboxZones();
      scheduleSave();
      announce('Sandbox zone renamed to ' + label);
    });
  }

  function sandboxZoneAroundSelection() {
    if (!graphWriteAllowed('create sandbox zones')) return;
    var ids = selectedIds();
    if (!ids.length) { showToast('Select one or more nodes first', 'warn'); return; }
    var sel = nodes.filter(function (n) { return ids.indexOf(n.id) >= 0; });
    if (!sel.length) return;
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    sel.forEach(function (n) {
      var el = canvas ? canvas.querySelector('.nx-node[data-node-id="' + n.id + '"]') : null;
      var w = el ? el.offsetWidth : 264;
      var h = el ? el.offsetHeight : 190;
      minX = Math.min(minX, n.x); minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + w); maxY = Math.max(maxY, n.y + h);
    });
    var pad = 56;
    addSandboxZone({ x: minX - pad, y: minY - pad - 22, w: (maxX - minX) + pad * 2, h: (maxY - minY) + pad * 2 + 22 }, 'Sandbox ' + (sandboxZones.length + 1));
  }

  function cancelSandboxDrawMode() {
    sandboxDrawMode = false;
    if (sandboxDraftEl && sandboxDraftEl.parentNode) sandboxDraftEl.parentNode.removeChild(sandboxDraftEl);
    sandboxDraftEl = null;
    if (canvasWrap) canvasWrap.classList.remove('nx-sandbox-draw-mode');
    announce('Sandbox drawing cancelled');
  }

  function drawSandboxZoneMode(force) {
    if (!graphWriteAllowed('create sandbox zones')) return;
    var next = force === undefined ? !sandboxDrawMode : !!force;
    if (!next) { cancelSandboxDrawMode(); return; }
    hideContextMenu(); hideCommandPalette(); hideGlobalMenu(); hideNodeMenu();
    sandboxDrawMode = true;
    if (canvasWrap) canvasWrap.classList.add('nx-sandbox-draw-mode');
    showToast('Draw a sandbox rectangle on the desktop · release to create · Esc cancels', 'info');
    announce('Sandbox draw mode. Drag a rectangle on the desktop.');
  }

  function startSandboxDrawRect(e) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    if (!canvas) return;
    var start = worldPointFromClient(e.clientX, e.clientY);
    sandboxDraftEl = document.createElement('div');
    sandboxDraftEl.className = 'nx-sandbox-draft';
    canvas.appendChild(sandboxDraftEl);
    function move(ev) {
      if (!sandboxDraftEl) return;
      var cur = worldPointFromClient(ev.clientX, ev.clientY);
      var x = Math.min(start.x, cur.x), y = Math.min(start.y, cur.y);
      var w = Math.abs(cur.x - start.x), h = Math.abs(cur.y - start.y);
      sandboxDraftEl.style.left = x + 'px';
      sandboxDraftEl.style.top = y + 'px';
      sandboxDraftEl.style.width = w + 'px';
      sandboxDraftEl.style.height = h + 'px';
      sandboxDraftEl.dataset.x = String(x); sandboxDraftEl.dataset.y = String(y);
      sandboxDraftEl.dataset.w = String(w); sandboxDraftEl.dataset.h = String(h);
    }
    function up() {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
      var draft = sandboxDraftEl;
      sandboxDraftEl = null;
      if (draft && draft.parentNode) draft.parentNode.removeChild(draft);
      sandboxDrawMode = false;
      if (canvasWrap) canvasWrap.classList.remove('nx-sandbox-draw-mode');
      var x = Number(draft && draft.dataset.x), y = Number(draft && draft.dataset.y);
      var w = Number(draft && draft.dataset.w), h = Number(draft && draft.dataset.h);
      if (w >= 60 && h >= 60) {
        addSandboxZone({ x: x, y: y, w: w, h: h }, 'Sandbox ' + (sandboxZones.length + 1));
      } else {
        showToast('Sandbox zone too small — drag a larger rectangle', 'info');
        announce('Sandbox drawing cancelled');
      }
    }
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
    move(e);
  }

  function renderSandboxZones() {
    if (!canvas) return;
    canvas.querySelectorAll('.nx-sandbox-zone').forEach(function (el) { el.remove(); });
    sandboxZones.forEach(function (zone) {
      var el = document.createElement('div');
      el.className = 'nx-sandbox-zone';
      el.setAttribute('data-zone-id', zone.id);
      el.style.left = zone.x + 'px';
      el.style.top = zone.y + 'px';
      el.style.width = zone.w + 'px';
      el.style.height = zone.h + 'px';
      el.style.setProperty('--zone-color', zone.color || SANDBOX_ZONE_COLOR);
      var count = nodes.filter(function (n) { return nodeInsideZone(n, zone); }).length;
      el.innerHTML =
        '<div class="nx-sandbox-head" title="Drag to move · double-click name to rename">' +
          '<span class="nx-sandbox-dot" aria-hidden="true"></span>' +
          '<span class="nx-sandbox-name">' + escHtml(zone.name) + '</span>' +
          '<span class="nx-sandbox-meta">SANDBOX · ' + count + ' node' + (count === 1 ? '' : 's') + ' · preview only</span>' +
          '<button type="button" class="nx-sandbox-del" data-zone-delete="' + escHtml(zone.id) + '" title="Delete sandbox zone" aria-label="Delete sandbox zone">×</button>' +
        '</div>' +
        '<div class="nx-sandbox-watermark" aria-hidden="true">SANDBOX</div>';
      var head = el.querySelector('.nx-sandbox-head');
      var nameEl = el.querySelector('.nx-sandbox-name');
      if (nameEl) nameEl.addEventListener('dblclick', function (e) { e.stopPropagation(); renameSandboxZone(zone.id); });
      var del = el.querySelector('[data-zone-delete]');
      if (del) del.addEventListener('click', function (e) { e.stopPropagation(); removeSandboxZone(zone.id); });
      if (head) head.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (e.target.closest('button')) return;
        e.stopPropagation();
        e.preventDefault();
        var startX = e.clientX, startY = e.clientY, origX = zone.x, origY = zone.y, moved = false;
        function move(ev) {
          var dx = (ev.clientX - startX) / zoom, dy = (ev.clientY - startY) / zoom;
          if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;
          if (!moved) return;
          zone.x = origX + dx; zone.y = origY + dy;
          el.style.left = zone.x + 'px'; el.style.top = zone.y + 'px';
        }
        function up() {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          window.removeEventListener('pointercancel', up);
          if (moved) {
            renderNodes();
            renderConnections();
            scheduleSave();
            announce('Sandbox zone moved');
          }
        }
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', up);
      });
      canvas.insertBefore(el, canvas.firstChild);
    });
  }

  /* ---------- Canvas sticky notes ---------- */
  function addStickyNote(text, x, y) {
    var note = sanitizeStickyNote({ text: text, x: Number(x) || 0, y: Number(y) || 0, color: STICKY_COLORS[stickyNotes.length % STICKY_COLORS.length] });
    if (!note) return null;
    stickyNotes.push(note);
    renderStickyNotes();
    scheduleSave();
    return note;
  }

  function addStickyNoteSmart() {
    var rect = canvasWrap ? canvasWrap.getBoundingClientRect() : { width: 1200, height: 800 };
    var visW = visibleCanvasWidth(true);
    var baseX = (visW / 2 - panX) / zoom - 110;
    var baseY = (rect.height / 2 - panY) / zoom - 60;
    var note = addStickyNote('New note — double-click to edit', baseX, baseY);
    if (note) {
      showToast('Sticky note added', 'success');
      announce('Sticky note added');
    }
    return note;
  }

  function openStickyNotePrompt(noteId) {
    var note = stickyNotes.filter(function (n) { return n.id === noteId; })[0];
    if (!note) return;
    openTextPrompt('Edit sticky note', 'Write a finding, question or clue…', note.text, function (value) {
      var text = String(value || '').trim().slice(0, 1200);
      if (!text) { showToast('Sticky note text cannot be empty', 'warn'); return; }
      note.text = text;
      renderStickyNotes();
      scheduleSave();
      announce('Sticky note updated');
    });
  }

  function cycleStickyColor(noteId) {
    var note = stickyNotes.filter(function (n) { return n.id === noteId; })[0];
    if (!note) return;
    var idx = STICKY_COLORS.indexOf(note.color);
    note.color = STICKY_COLORS[(idx + 1 + STICKY_COLORS.length) % STICKY_COLORS.length];
    renderStickyNotes();
    scheduleSave();
  }

  function deleteStickyNote(noteId) {
    stickyNotes = stickyNotes.filter(function (n) { return n.id !== noteId; });
    renderStickyNotes();
    scheduleSave();
    showToast('Sticky note removed', 'info');
    announce('Sticky note removed');
  }

  function renderStickyNotes() {
    if (!canvas) return;
    canvas.querySelectorAll('.nx-sticky-note').forEach(function (el) { el.remove(); });
    stickyNotes.forEach(function (note) {
      var el = document.createElement('div');
      el.className = 'nx-sticky-note';
      el.setAttribute('data-sticky-id', note.id);
      el.style.left = note.x + 'px';
      el.style.top = note.y + 'px';
      el.style.background = note.color;
      el.innerHTML =
        '<div class="nx-sticky-head">' +
          '<button type="button" class="nx-sticky-btn" data-sticky-color title="Change note colour" aria-label="Change note colour">' + nxMenuIcon('edit') + '</button>' +
          '<button type="button" class="nx-sticky-btn" data-sticky-delete title="Delete note" aria-label="Delete note">' + nxMenuIcon('delete') + '</button>' +
        '</div>' +
        '<div class="nx-sticky-text" title="Double-click to edit">' + escHtml(note.text) + '</div>';
      el.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (e.target.closest('button')) return;
        e.stopPropagation();
        e.preventDefault();
        var startX = e.clientX, startY = e.clientY, origX = note.x, origY = note.y, moved = false;
        function move(ev) {
          var dx = (ev.clientX - startX) / zoom;
          var dy = (ev.clientY - startY) / zoom;
          if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;
          if (!moved) return;
          note.x = origX + dx;
          note.y = origY + dy;
          el.style.left = note.x + 'px';
          el.style.top = note.y + 'px';
        }
        function up() {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          window.removeEventListener('pointercancel', up);
          if (moved) { scheduleSave(); announce('Sticky note moved'); }
        }
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', up);
      });
      el.addEventListener('dblclick', function (e) {
        if (e.target.closest('button')) return;
        e.preventDefault();
        e.stopPropagation();
        openStickyNotePrompt(note.id);
      });
      el.addEventListener('contextmenu', function (e) {
        e.preventDefault();
        e.stopPropagation();
        openStickyNotePrompt(note.id);
      });
      var del = el.querySelector('[data-sticky-delete]');
      if (del) del.addEventListener('click', function (e) { e.stopPropagation(); deleteStickyNote(note.id); });
      var colorBtn = el.querySelector('[data-sticky-color]');
      if (colorBtn) colorBtn.addEventListener('click', function (e) { e.stopPropagation(); cycleStickyColor(note.id); });
      canvas.appendChild(el);
    });
  }

  /* ---------- Drag and drop content onto the canvas ---------- */
  function worldPointFromClient(clientX, clientY) {
    var rect = canvasWrap ? canvasWrap.getBoundingClientRect() : { left: 0, top: 0 };
    return { x: (clientX - rect.left - panX) / zoom, y: (clientY - rect.top - panY) / zoom };
  }

  function chooseDropTab(text) {
    var trimmed = String(text || '').trim();
    if (/^https?:\/\//i.test(trimmed)) return 'geo-tab';
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return 'bc-id-tab';
    if (/^\s*[\[{]/.test(trimmed)) return 'tools-tab';
    return 'tools-tab';
  }

  function addDroppedNode(text, x, y, labelHint) {
    var value = String(text || '').trim().slice(0, 8000);
    if (!value) return null;
    var tabId = chooseDropTab(value);
    var spot = findFreeSpot(x - 132, y - 100);
    var node = addNode(tabId, spot.x, spot.y);
    if (!node) return null;
    node.data.input = value;
    node.data.label = labelHint || 'Dropped content';
    setSingleSelection(node.id);
    render();
    applyNodeInputToModule(node);
    openInspector(node.id, true);
    scheduleSave();
    showToast('Dropped content added as ' + TABS[tabId].title + ' node', 'success');
    announce('Dropped content as node');
    return node;
  }

  function handleCanvasDrop(e) {
    if (!canvasWrap) return;
    e.preventDefault();
    canvasWrap.classList.remove('nx-drop-active');
    var pt = worldPointFromClient(e.clientX, e.clientY);
    var dt = e.dataTransfer;
    if (!dt) return;
    var files = dt.files && dt.files.length ? Array.prototype.slice.call(dt.files) : [];
    if (files.length) {
      var file = files[0];
      var name = file.name || 'Dropped file';
      var type = String(file.type || '');
      var ext = name.split('.').pop().toLowerCase();
      if (/^text\//.test(type) || /^(json|csv|txt|md|log|xml|html|htm)$/.test(ext)) {
        var reader = new FileReader();
        reader.onload = function () {
          var content = String(reader.result || '');
          if (ext === 'json') {
            try { content = JSON.stringify(JSON.parse(content), null, 2); } catch (e0) {}
          }
          addDroppedNode(content, pt.x, pt.y, name);
        };
        reader.onerror = function () { showToast('Could not read that file', 'error'); };
        reader.readAsText(file);
      } else {
        addStickyNote('Dropped file: ' + name + (file.size ? ' (' + Math.round(file.size / 1024) + ' KB)' : ''), pt.x, pt.y);
        scheduleSave();
        showToast('File added as sticky note', 'info');
      }
      return;
    }
    var text = '';
    try { text = dt.getData('text/plain') || dt.getData('text/uri-list') || ''; } catch (e1) {}
    if (!text.trim()) return;
    if (text.length > 600 || /\n/.test(text.trim())) {
      var note = addStickyNote(text.trim().slice(0, 1200), pt.x, pt.y);
      if (note) showToast('Text dropped as sticky note', 'info');
    } else {
      addDroppedNode(text, pt.x, pt.y, 'Dropped text');
    }
  }

  function setupCanvasDropZone() {
    if (!canvasWrap) return;
    canvasWrap.addEventListener('dragover', function (e) {
      if (e.target && e.target.closest && e.target.closest('input, textarea, select')) return;
      e.preventDefault();
      try { if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'; } catch (e0) {}
      canvasWrap.classList.add('nx-drop-active');
    });
    canvasWrap.addEventListener('dragleave', function (e) {
      if (e && e.relatedTarget && canvasWrap.contains(e.relatedTarget)) return;
      canvasWrap.classList.remove('nx-drop-active');
    });
    canvasWrap.addEventListener('drop', handleCanvasDrop);
  }

  /* ---------- Canvas render ---------- */
  function renderCanvas() {
    if (!canvas) return;
    if (canvasWrap) {
      canvasWrap.classList.toggle('nx-lod-mid', zoom < 0.58 || nodes.length > 140);
      canvasWrap.classList.toggle('nx-lod-low', zoom < 0.32 || nodes.length > 220);
    }
    var transform = 'translate(' + panX + 'px, ' + panY + 'px) scale(' + zoom + ')';
    canvas.style.transform = transform;
    canvas.style.webkitTransform = transform;
    var zoomLabel = document.querySelector('.nx-app .nx-zoom-label');
    if (zoomLabel) {
      var pct = Math.round(zoom * 100) + '%';
      if (zoomLabel.textContent !== pct) zoomLabel.textContent = pct;
      zoomLabel.setAttribute('aria-label', 'Zoom level ' + pct);
    }
    renderNodes();
    renderGroups();
    renderSandboxZones();
    renderStickyNotes();
    renderConnections();
    renderMinimap();
    scheduleConnectionRedraw();
  }

  var connRedrawRaf = 0;
  function scheduleConnectionRedraw() {
    if (typeof requestAnimationFrame !== 'function') { renderConnections(); return; }
    if (connRedrawRaf) cancelAnimationFrame(connRedrawRaf);
    connRedrawRaf = requestAnimationFrame(function () {
      connRedrawRaf = 0;
      renderConnections();
    });
  }

  function renderMinimap() {
    var svg = document.querySelector('.nx-app .nx-minimap-svg');
    if (!svg || !canvasWrap) return;
    if (!nodes.length) {
      svg.innerHTML = '';
      minimapState = null;
      return;
    }
    var mw = 180, mh = 120;
    var collapsed = document.body.classList.contains('nx-inspector-collapsed');
    var inspW = inspector && !inspector.classList.contains('hidden') && !collapsed ? inspector.offsetWidth : 0;
    var viewW = Math.max(1, canvasWrap.clientWidth - inspW);
    var viewH = Math.max(1, canvasWrap.clientHeight);
    var wx0 = -panX / zoom, wy0 = -panY / zoom;
    var wx1 = wx0 + viewW / zoom, wy1 = wy0 + viewH / zoom;
    var minX = wx0, minY = wy0, maxX = wx1, maxY = wy1;
    nodes.forEach(function (n) {
      var el = canvas ? canvas.querySelector('.nx-node[data-node-id="' + n.id + '"]') : null;
      var nw = el ? el.offsetWidth : 264;
      var nh = el ? el.offsetHeight : 230;
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + nw);
      maxY = Math.max(maxY, n.y + nh);
    });
    var pad = 120;
    minX -= pad; minY -= pad; maxX += pad; maxY += pad;
    var bw = Math.max(1, maxX - minX), bh = Math.max(1, maxY - minY);
    var scale = Math.min(mw / bw, mh / bh);
    var offX = (mw - bw * scale) / 2 - minX * scale;
    var offY = (mh - bh * scale) / 2 - minY * scale;
    minimapState = { scale: scale, offX: offX, offY: offY, viewW: viewW, viewH: viewH, w: mw, h: mh };
    var parts = '';
    if (nodes.length <= 160) connections.forEach(function (c) {
      var a = nodes.find(function (n) { return n.id === c.fromNode; });
      var b = nodes.find(function (n) { return n.id === c.toNode; });
      if (!a || !b || isNodeHiddenByGroup(a) || isNodeHiddenByGroup(b)) return;
      var ax = (a.x + 132) * scale + offX, ay = (a.y + 110) * scale + offY;
      var bx = (b.x + 132) * scale + offX, by = (b.y + 110) * scale + offY;
      parts += '<line class="nx-mini-conn" x1="' + ax.toFixed(1) + '" y1="' + ay.toFixed(1) + '" x2="' + bx.toFixed(1) + '" y2="' + by.toFixed(1) + '"/>';
    });
    nodes.forEach(function (n) {
      if (isNodeHiddenByGroup(n)) return;
      var el = canvas ? canvas.querySelector('.nx-node[data-node-id="' + n.id + '"]') : null;
      var nw = el ? el.offsetWidth : 264;
      var nh = el ? el.offsetHeight : 230;
      var nColor = (TABS[n.tab] && TABS[n.tab].color) || '';
      parts += '<rect class="nx-mini-node' + (isNodeSelected(n.id) ? ' selected' : '') + '" style="--node-color:' + nColor + '" x="' + (n.x * scale + offX).toFixed(1) + '" y="' + (n.y * scale + offY).toFixed(1) + '" width="' + (nw * scale).toFixed(1) + '" height="' + (nh * scale).toFixed(1) + '" rx="5"/>';
    });
    parts += '<rect class="nx-mini-viewport" x="' + (wx0 * scale + offX).toFixed(1) + '" y="' + (wy0 * scale + offY).toFixed(1) + '" width="' + ((wx1 - wx0) * scale).toFixed(1) + '" height="' + ((wy1 - wy0) * scale).toFixed(1) + '" rx="4"/>';
    svg.innerHTML = parts;
  }

  function loadGridSettings() {
    try {
      var raw = localStorage.getItem(GRID_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          snapToGrid = parsed.snap !== false;
          var gs = parseInt(parsed.size, 10);
          if ([10, 20, 40, 80].indexOf(gs) >= 0) gridSize = gs;
        }
      }
      minimapEnabled = localStorage.getItem(MINIMAP_KEY) !== '0';
    } catch (e) { snapToGrid = true; gridSize = 20; minimapEnabled = true; }
    applyGridVisual();
  }

  function saveGridSettings() {
    try { localStorage.setItem(GRID_KEY, JSON.stringify({ snap: !!snapToGrid, size: gridSize })); } catch (e) {}
    try { localStorage.setItem(MINIMAP_KEY, minimapEnabled ? '1' : '0'); } catch (e) {}
  }

  function applyGridVisual() {
    if (canvas) {
      canvas.classList.toggle('nx-grid-hidden', !snapToGrid);
      canvas.style.setProperty('--nx-grid-step', gridSize + 'px');
    }
    document.body.classList.toggle('nx-minimap-hidden', !minimapEnabled);
    var btn = document.querySelector('.nx-grid-toggle');
    if (btn) {
      btn.setAttribute('aria-pressed', snapToGrid ? 'true' : 'false');
      btn.classList.toggle('active', !!snapToGrid);
      var label = 'Snap to grid: ' + (snapToGrid ? 'On' : 'Off') + ' · ' + gridSize + ' px';
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
      btn.setAttribute('data-tip', label);
    }
  }

  function toggleSnapToGrid() {
    snapToGrid = !snapToGrid;
    applyGridVisual();
    saveGridSettings();
    showToast('Snap to grid ' + (snapToGrid ? 'ON · ' + gridSize + ' px' : 'OFF'), 'info');
    announce('Snap to grid ' + (snapToGrid ? 'on' : 'off'));
  }

  function cycleGridSize() {
    var sizes = [10, 20, 40, 80];
    gridSize = sizes[(sizes.indexOf(gridSize) + 1) % sizes.length];
    applyGridVisual();
    saveGridSettings();
    showToast('Grid size: ' + gridSize + ' px', 'info');
    announce('Grid size ' + gridSize + ' pixels');
  }

  function toggleMinimap() {
    minimapEnabled = !minimapEnabled;
    applyGridVisual();
    saveGridSettings();
    showToast('Minimap ' + (minimapEnabled ? 'shown' : 'hidden'), 'info');
    announce('Minimap ' + (minimapEnabled ? 'shown' : 'hidden'));
  }

  function snapCoord(v) {
    if (!snapToGrid) return v;
    return Math.round(v / gridSize) * gridSize;
  }

  function setupMinimap() {
    var map = document.querySelector('.nx-app .nx-minimap');
    if (!map) return;
    function panFromEvent(e) {
      if (!minimapState) return;
      var rect = map.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var px = (e.clientX - rect.left) / rect.width * minimapState.w;
      var py = (e.clientY - rect.top) / rect.height * minimapState.h;
      var worldX = (px - minimapState.offX) / minimapState.scale;
      var worldY = (py - minimapState.offY) / minimapState.scale;
      panX = minimapState.viewW / 2 - worldX * zoom;
      panY = minimapState.viewH / 2 - worldY * zoom;
      renderCanvas();
      scheduleSave();
    }
    map.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      panFromEvent(e);
      var move = function (ev) { panFromEvent(ev); };
      var up = function () {
        window.removeEventListener('mousemove', move);
        window.removeEventListener('mouseup', up);
      };
      window.addEventListener('mousemove', move);
      window.addEventListener('mouseup', up);
    });
  }

  function isNodeHiddenByGroup(node) {
    return !!(node && groups.some(function (g) { return g.collapsed && g.nodeIds && g.nodeIds.indexOf(node.id) >= 0; }));
  }

  function hideGroupMenu() {
    if (groupMenuEl && groupMenuEl.parentNode) groupMenuEl.parentNode.removeChild(groupMenuEl);
    groupMenuEl = null;
    groupMenuId = null;
    var rf = lastFocusBeforeGroupMenu;
    lastFocusBeforeGroupMenu = null;
    if (rf && rf.focus && rf.isConnected) { try { rf.focus({ preventScroll: true }); } catch (e) {} }
  }

  function showGroupMenu(groupId, clientX, clientY) {
    var group = groups.filter(function (g) { return g.id === groupId; })[0];
    if (!group) return;
    hideGroupMenu();
    groupMenuId = groupId;
    lastFocusBeforeGroupMenu = document.activeElement;
    groupMenuEl = document.createElement('div');
    groupMenuEl.className = 'nx-conn-menu nx-group-menu';
    groupMenuEl.setAttribute('role', 'menu');
    groupMenuEl.setAttribute('aria-label', 'Group actions');
    var items = [
      { action: 'rename', label: 'Rename group', sub: 'Edit the frame title', icon: 'edit' },
      { action: 'collapse', label: group.collapsed ? 'Expand group' : 'Collapse group', sub: 'Show or hide member nodes', icon: group.collapsed ? 'chevronDown' : 'chevronRight' },
      { action: group.locked ? 'unlock' : 'lock', label: group.locked ? 'Unlock group' : 'Lock group', sub: group.locked ? 'Allow moving and editing members' : 'Protect member nodes from move/edit/delete', icon: group.locked ? 'lockOpen' : 'lock' },
      { action: 'ungroup', label: 'Ungroup', sub: 'Remove frame, keep nodes', icon: 'panel' },
      { action: 'delete', label: 'Delete group & nodes', sub: 'Remove frame and member nodes', icon: 'delete', danger: true }
    ];
    groupMenuEl.innerHTML = '<div class="nx-conn-menu-title">' + escHtml(group.name || 'Group') + '</div>' +
      items.map(function (it) {
        return '<button type="button" class="nx-conn-menu-item' + (it.danger ? ' danger' : '') + '" role="menuitem" data-group-menu-action="' + it.action + '">' +
          '<span class="nx-conn-menu-ic" aria-hidden="true">' + nxMenuIcon(it.icon) + '</span>' +
          '<span class="nx-conn-menu-copy"><span class="nx-conn-menu-label">' + escHtml(it.label) + '</span>' +
          '<span class="nx-conn-menu-sub">' + escHtml(it.sub) + '</span></span></button>';
      }).join('');
    document.body.appendChild(groupMenuEl);
    var rect = groupMenuEl.getBoundingClientRect();
    groupMenuEl.style.left = Math.max(8, Math.min(clientX, window.innerWidth - rect.width - 8)) + 'px';
    groupMenuEl.style.top = Math.max(8, Math.min(clientY, window.innerHeight - rect.height - 8)) + 'px';
    groupMenuEl.addEventListener('click', function (e) {
      e.stopPropagation();
      var btn = e.target.closest('[data-group-menu-action]');
      if (!btn) return;
      var action = btn.getAttribute('data-group-menu-action');
      var id = groupMenuId;
      hideGroupMenu();
      if (!id) return;
      if (action === 'rename') renameGroup(id);
      else if (action === 'collapse') toggleGroupCollapsed(id);
      else if (action === 'lock' || action === 'unlock') toggleGroupLocked(id);
      else if (action === 'ungroup') ungroupGroup(id);
      else if (action === 'delete') deleteGroupAndNodes(id);
    });
    groupMenuEl.addEventListener('keydown', function (e) {
      var list = Array.prototype.slice.call(groupMenuEl.querySelectorAll('.nx-conn-menu-item'));
      var idx = list.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hideGroupMenu(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (list.length) (list[(idx + 1 + list.length) % list.length] || list[0]).focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (list.length) (list[(idx - 1 + list.length) % list.length] || list[0]).focus(); }
      else trapFocusIn(groupMenuEl, e);
    });
    setTimeout(function () { var first = groupMenuEl ? groupMenuEl.querySelector('.nx-conn-menu-item') : null; if (first) first.focus(); }, 0);
  }

  function toggleGroupLocked(groupId) {
    var group = groups.filter(function (g) { return g.id === groupId; })[0];
    if (!group) return;
    var next = !group.locked;
    if (next && !graphWriteAllowed('lock groups')) return;
    group.locked = next;
    if (next) {
      var existing = {};
      try { existing = JSON.parse(localStorage.getItem(LOCK_QUEUE_KEY) || '{}') || {}; } catch (e0) {}
      (group.nodeIds || []).forEach(function (id) {
        var n = nodes.find(function (x) { return x.id === id; });
        if (n && n.data) {
          n.data.locked = true;
          n.data.lockedBy = currentCollabName();
          existing[id] = { locked: true, lockedBy: currentCollabName(), at: Date.now(), by: currentCollabName() };
        }
      });
      try { localStorage.setItem(LOCK_QUEUE_KEY, JSON.stringify(existing)); } catch (e1) {}
    }
    render();
    scheduleSave();
    showToast('Group ' + (next ? 'locked' : 'unlocked'), 'info');
    announce('Group ' + (next ? 'locked' : 'unlocked'));
  }

  function renameGroup(groupId) {
    var group = groups.filter(function (g) { return g.id === groupId; })[0];
    if (!group) return;
    openTextPrompt('Rename group', 'Group name…', group.name || 'Group', function (value) {
      var label = String(value || '').trim().slice(0, 60);
      if (!label) return;
      group.name = label;
      render();
      scheduleSave();
      announce('Group renamed to ' + label);
    });
  }

  function toggleGroupCollapsed(groupId) {
    var group = groups.filter(function (g) { return g.id === groupId; })[0];
    if (!group) return;
    group.collapsed = !group.collapsed;
    render();
    scheduleSave();
    showToast(group.collapsed ? 'Group collapsed' : 'Group expanded', 'info');
    announce('Group ' + (group.collapsed ? 'collapsed' : 'expanded'));
  }

  function ungroupGroup(groupId) {
    if (!graphWriteAllowed('ungroup')) return;
    var grp = groups.filter(function (g) { return g.id === groupId; })[0];
    if (grp && grp.locked) { showToast('Group is locked — unlock it first', 'warn'); return; }
    groups = groups.filter(function (g) { return g.id !== groupId; });
    render();
    scheduleSave();
    showToast('Group removed; nodes kept', 'info');
    announce('Group ungrouped');
  }

  function removeNodesByIds(ids) {
    if (!ids || !ids.length) return;
    var idSet = {};
    var lockedSkipped = 0;
    ids.forEach(function (id) {
      var n = nodes.find(function (x) { return x.id === id; });
      if (n && n.data && n.data.locked) { lockedSkipped++; return; }
      idSet[id] = true;
    });
    if (!Object.keys(idSet).length) {
      if (lockedSkipped) showToast('Locked nodes were not deleted', 'warn');
      return;
    }
    if (lockedSkipped) showToast(lockedSkipped + ' locked node' + (lockedSkipped === 1 ? '' : 's') + ' kept', 'info');
    nodes = nodes.filter(function (n) { return !idSet[n.id]; });
    connections = connections.filter(function (c) { return !idSet[c.fromNode] && !idSet[c.toNode]; });
    groups.forEach(function (g) { g.nodeIds = (g.nodeIds || []).filter(function (id) { return !idSet[id] && nodes.some(function (n) { return n.id === id; }); }); });
    groups = groups.filter(function (g) { return g.nodeIds && g.nodeIds.length; });
    ids.forEach(function (id) { delete multiSelected[id]; });
    if (selectedNodeId && idSet[selectedNodeId]) {
      var remaining = selectedIds();
      if (remaining.length) {
        setMultiSelection(remaining, remaining[0]);
        renderNodes();
        updateInspectorTitle();
        openInspector(selectedNodeId);
      } else {
        deselectNode();
      }
    }
    rebuildLinks();
    render();
    scheduleSave();
  }

  function deleteGroupAndNodes(groupId) {
    if (!graphWriteAllowed('delete groups')) return;
    var group = groups.filter(function (g) { return g.id === groupId; })[0];
    if (group && group.locked) { showToast('Group is locked — unlock it first', 'warn'); return; }
    if (!group) return;
    var ids = (group.nodeIds || []).slice();
    groups = groups.filter(function (g) { return g.id !== groupId; });
    removeNodesByIds(ids);
    showToast('Group and nodes deleted', 'info');
    announce('Group and member nodes deleted');
  }

  function groupSelected() {
    var ids = selectedIds();
    if (ids.length < 2) { showToast('Select at least two nodes to group', 'warn'); return; }
    groups.forEach(function (g) { g.nodeIds = (g.nodeIds || []).filter(function (id) { return ids.indexOf(id) < 0; }); });
    groups = groups.filter(function (g) { return g.nodeIds && g.nodeIds.length; });
    var n = groups.length + 1;
    var name = 'Group ' + n;
    var existingNames = {};
    groups.forEach(function (g) { existingNames[g.name] = true; });
    while (existingNames[name]) { n++; name = 'Group ' + n; }
    var group = {
      id: 'grp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
      name: name,
      color: GROUP_COLORS[groups.length % GROUP_COLORS.length],
      collapsed: false,
      locked: false,
      nodeIds: ids.slice()
    };
    groups.push(group);
    render();
    recordHistory();
    saveGraph();
    showToast('Grouped ' + ids.length + ' nodes as ' + name, 'success');
    announce('Created group ' + name);
  }

  function ungroupSelected() {
    var ids = selectedIds();
    if (!ids.length) { showToast('Select a node first', 'warn'); return; }
    var changed = false;
    groups.forEach(function (g) {
      var before = (g.nodeIds || []).length;
      g.nodeIds = (g.nodeIds || []).filter(function (id) { return ids.indexOf(id) < 0; });
      if (g.nodeIds.length !== before) changed = true;
    });
    groups = groups.filter(function (g) { return g.nodeIds && g.nodeIds.length; });
    if (!changed) { showToast('No group for selected nodes', 'info'); return; }
    render();
    scheduleSave();
    showToast('Ungrouped selected nodes', 'info');
    announce('Removed selected nodes from groups');
  }

  function groupBounds(group) {
    var members = (group.nodeIds || []).map(function (id) { return nodes.find(function (n) { return n.id === id; }); }).filter(Boolean);
    if (!members.length) return null;
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    members.forEach(function (n) {
      var el = canvas ? canvas.querySelector('.nx-node[data-node-id="' + n.id + '"]') : null;
      var w = el && el.offsetWidth ? el.offsetWidth : 264;
      var h = el && el.offsetHeight ? el.offsetHeight : 174;
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + w);
      maxY = Math.max(maxY, n.y + h);
    });
    if (!isFinite(minX)) return null;
    if (group.collapsed) {
      return { left: minX - 28, top: minY - 64, width: 232, height: 34 };
    }
    return {
      left: minX - 28,
      top: minY - 68,
      width: Math.max(232, maxX - minX + 56),
      height: maxY - minY + 68 + 28
    };
  }

  function deleteGroupForSelected() {
    var ids = selectedIds();
    var g = groups.filter(function (gr) { return gr.nodeIds.some(function (id) { return ids.indexOf(id) >= 0; }); })[0];
    if (g) {
      deleteGroupAndNodes(g.id);
      return;
    }
    if (!ids.length) { showToast('Select a node or group first', 'warn'); return; }
    removeNodesByIds(ids);
    showToast('Deleted selected nodes', 'info');
  }

  function renderGroups() {
    if (!canvas) return;
    canvas.querySelectorAll('.nx-group-frame').forEach(function (el) { el.remove(); });
    groups.forEach(function (group) {
      var bounds = groupBounds(group);
      if (!bounds) return;
      var frame = document.createElement('div');
      frame.className = 'nx-group-frame' + (group.collapsed ? ' collapsed' : '') + (group.locked ? ' locked' : '');
      frame.setAttribute('data-group-id', group.id);
      frame.style.setProperty('--group-color', group.color || GROUP_COLORS[0]);
      frame.style.left = bounds.left + 'px';
      frame.style.top = bounds.top + 'px';
      frame.style.width = bounds.width + 'px';
      frame.style.height = bounds.height + 'px';
      var count = (group.nodeIds || []).filter(function (id) { return nodes.some(function (n) { return n.id === id; }); }).length;
      frame.innerHTML =
        '<div class="nx-group-header">' +
          '<span class="nx-group-dot" aria-hidden="true"></span>' +
          '<span class="nx-group-name" title="Double-click to rename">' + escHtml(group.name || 'Group') + '</span>' +
          '<span class="nx-group-count">' + count + ' node' + (count === 1 ? '' : 's') + (group.locked ? ' · locked' : '') + '</span>' +
          '<button type="button" class="nx-group-btn" data-group-collapse title="' + (group.collapsed ? 'Expand group' : 'Collapse group') + '" aria-label="' + (group.collapsed ? 'Expand group' : 'Collapse group') + '">' + nxMenuIcon(group.collapsed ? 'chevronRight' : 'chevronDown') + '</button>' +
          '<button type="button" class="nx-group-btn" data-group-menu title="Group actions" aria-label="Group actions">' + nxMenuIcon('dots') + '</button>' +
        '</div>';
      frame.addEventListener('contextmenu', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (e.target.closest('button')) return;
        showGroupMenu(group.id, e.clientX, e.clientY);
      });
      var collapseBtn = frame.querySelector('[data-group-collapse]');
      if (collapseBtn) collapseBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        toggleGroupCollapsed(group.id);
      });
      var menuBtn = frame.querySelector('[data-group-menu]');
      if (menuBtn) menuBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var r = menuBtn.getBoundingClientRect();
        showGroupMenu(group.id, r.left, r.bottom + 6);
      });
      var nameEl = frame.querySelector('.nx-group-name');
      if (nameEl) nameEl.addEventListener('dblclick', function (e) {
        e.preventDefault();
        e.stopPropagation();
        renameGroup(group.id);
      });
      frame.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (e.target.closest('button, input, textarea, select')) return;
        e.stopPropagation();
        if (group.locked) { showToast('Group is locked — unlock it from the group menu first', 'warn'); return; }
        if (!graphWriteAllowed('move groups')) return;
        var members = (group.nodeIds || []).map(function (id) { return nodes.find(function (n) { return n.id === id; }); }).filter(Boolean);
        var orig = {};
        members.forEach(function (n) { orig[n.id] = { x: n.x, y: n.y }; });
        var startX = e.clientX, startY = e.clientY;
        var moved = false;
        function move(ev) {
          var dx = (ev.clientX - startX) / zoom;
          var dy = (ev.clientY - startY) / zoom;
          if (Math.abs(ev.clientX - startX) > 4 || Math.abs(ev.clientY - startY) > 4) moved = true;
          if (!moved) return;
          members.forEach(function (n) { var o = orig[n.id]; if (o) { n.x = o.x + dx; n.y = o.y + dy; } });
          render();
        }
        function up() {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          window.removeEventListener('pointercancel', up);
          if (moved) {
            scheduleSave();
            showToast('Moved group: ' + group.name, 'info');
            announce('Moved group ' + group.name);
          }
        }
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', up);
      });
      canvas.appendChild(frame);
    });
  }

  function renderNodes() {
    if (!canvas) return;
    var existing = {};
    canvas.querySelectorAll('.nx-node').forEach(function (el) {
      existing[el.getAttribute('data-node-id')] = el;
    });
    var cullMode = nodes.length >= 80 && canvasWrap;
    var cullBounds = null;
    if (cullMode) {
      var cRect = canvasWrap.getBoundingClientRect();
      cullBounds = { left: (-panX) / zoom - 520, top: (-panY) / zoom - 520, right: (-panX + cRect.width) / zoom + 520, bottom: (-panY + cRect.height) / zoom + 520 };
    }
    nodes.forEach(function (node) {
      var el = existing[node.id];
      if (el && el.getAttribute('data-tab') !== node.tab) {
        el.remove();
        el = null;
      }
      if (!el) {
        el = createNodeElement(node);
        canvas.appendChild(el);
      } else {
        updateNodeElement(el, node);
      }
      el.style.left = node.x + 'px';
      el.style.top = node.y + 'px';
      el.classList.toggle('nx-group-hidden', isNodeHiddenByGroup(node));
      if (isNodeSelected(node.id)) el.classList.add('selected');
      else el.classList.remove('selected');
      var culled = false;
      if (cullMode && cullBounds && node.id !== selectedNodeId && node.id !== inspectorNodeId) {
        var nw = el.offsetWidth || 264, nh = el.offsetHeight || 230;
        culled = node.x + nw < cullBounds.left || node.x > cullBounds.right || node.y + nh < cullBounds.top || node.y > cullBounds.bottom;
      }
      el.classList.toggle('nx-culled', culled);
      el.style.display = culled ? 'none' : '';
    });
    Object.keys(existing).forEach(function (id) {
      if (!nodes.some(function (n) { return n.id === id; })) {
        existing[id].remove();
      }
    });
    applyFocusAndLineageClasses();
  }

  function createNodeElement(node) {
    var info = TABS[node.tab];
    var displayTitle = nodeDisplayTitle(node);
    var displaySub = nodeDisplaySub(node);
    var el = document.createElement('div');
    el.className = 'nx-node' + (node.isStart ? ' nx-node-start' : '') + (node.data && node.data.tool ? ' nx-node-feature' : '');
    el.setAttribute('data-node-id', node.id);
    el.setAttribute('data-tab', node.tab);
    if (node.data && node.data.tool) el.setAttribute('data-tool', node.data.tool);
    el.setAttribute('role', 'group');
    el.setAttribute('tabindex', '0');
    el.setAttribute('aria-label', displayTitle + ' node');
    el.style.setProperty('--nx-node-accent', info.color || 'var(--nx-accent)');
    var lifecycleMultiline = isTableNode(node) || node.tab === 'batch-tab';
    var inputFieldHtml = lifecycleMultiline
      ? '<textarea class="nx-node-input nx-node-input-multiline" id="nx-input-' + node.id + '" rows="2" placeholder="Pipeline input…" title="Pipeline input — also fills the module main field">' + escHtml((node.data && node.data.input) || '') + '</textarea>'
      : '<input type="text" class="nx-node-input" id="nx-input-' + node.id + '" placeholder="Pipeline input…" title="Pipeline input — also fills the module main field" value="' + escHtml((node.data && node.data.input) || '') + '">';
    el.innerHTML =
      '<div class="nx-node-header">' +
        '<button type="button" class="nx-node-delete" aria-label="Delete node" title="Delete node">×</button>' +
        '<div class="nx-node-start-badge">Start here</div>' +
        '<div class="nx-node-icon">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + info.icon + '</svg>' +
        '</div>' +
        '<div class="nx-node-meta">' +
          '<div class="nx-node-title">' + escHtml(displayTitle) + '</div>' +
          '<div class="nx-node-sub">' + escHtml(displaySub) + '</div>' +
        '</div>' +
        '<button type="button" class="nx-node-run" aria-label="Run module" title="Run module">▶</button>' +
        '<div class="nx-node-status" id="nx-status-' + node.id + '">' +
          '<div class="nx-node-status-dot" aria-hidden="true"></div>' +
          '<div class="nx-node-status-label">Idle</div>' +
        '</div>' +
      '</div>' +
      '<div class="nx-node-ports">' +
        '<div class="nx-port-stack nx-port-stack-in" role="group" aria-label="Input options">' +
          nodePortOptions(node).map(function (opt, i) {
            var key = portKeyFor('input', i);
            var cls = 'nx-port' + (i === 0 ? ' input' : ' nx-option-port nx-option-in');
            return '<button type="button" class="' + cls + '" id="' + portElId(key, node.id) + '" data-port="' + key + '" data-option-index="' + i + '" title="' + escHtml('Input · ' + opt + ' — drop a connection here') + '" aria-label="' + escHtml('Input port ' + opt + ' for ' + displayTitle) + '"></button>';
          }).join('') +
        '</div>' +
        '<div class="nx-port-stack nx-port-stack-out" role="group" aria-label="Output options">' +
          nodePortOptions(node).map(function (opt, i) {
            var key = portKeyFor('output', i);
            var cls = 'nx-port' + (i === 0 ? ' output' : ' nx-option-port nx-option-out');
            return '<button type="button" class="' + cls + '" id="' + portElId(key, node.id) + '" data-port="' + key + '" data-option-index="' + i + '" title="' + escHtml('Output · ' + opt + ' — drag to another node') + '" aria-label="' + escHtml('Output port ' + opt + ' for ' + displayTitle) + '"></button>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="nx-node-body" id="nx-body-' + node.id + '">' +
        '<div class="nx-node-tags" id="nx-tags-' + node.id + '" hidden></div>' +
        '<div class="nx-node-presence" id="nx-presence-' + node.id + '" hidden></div>' +
        inputFieldHtml +
        '<div class="nx-node-output-preview" id="nx-output-preview-' + node.id + '"></div>' +
        '<div class="nx-node-empty">No incoming connection</div>' +
      '</div>' +
      '</div>';
    setupNodeEvents(el, node.id);
    return el;
  }

  function updateNodeElement(el, node) {
    var inputVal = node.data && node.data.input != null ? String(node.data.input) : '';
    var inputEl = el.querySelector('.nx-node-input');
    if (inputEl && document.activeElement !== inputEl && inputEl.value !== inputVal) {
      inputEl.value = inputVal;
    }
    var isLocked = !!(node.data && node.data.locked);
    var readOnlyNode = isNodeReadOnly(node);
    if (inputEl) {
      inputEl.readOnly = readOnlyNode;
      inputEl.title = readOnlyNode ? (isViewerRole() ? 'Read-only Viewer role' : (workflowLocked ? 'Workflow is locked' : 'Node is locked — unlock from the inspector or node menu')) : 'Pipeline input — also fills the module main field';
    }
    var labelText = nodeDisplayTitle(node);
    var subEl = el.querySelector('.nx-node-sub');
    if (subEl) {
      var displaySub = nodeDisplaySub(node);
      if (subEl.textContent !== displaySub) subEl.textContent = displaySub;
    }
    el.querySelectorAll('.nx-port').forEach(function (portEl) {
      var key = portEl.getAttribute('data-port') || 'output';
      var kind = portKind(key);
      var connected = kind === 'output'
        ? node.outputs.some(function (o) { return o.port === key; })
        : node.inputs.some(function (i) { return i.port === key; });
      portEl.classList.toggle('connected', connected);
      var optLabel = nodePortLabel(node, kind, key);
      var labelTextPort = (kind === 'output' ? 'Output port ' : 'Input port ') + optLabel + ' for ' + labelText;
      portEl.setAttribute('aria-label', labelTextPort);
      portEl.setAttribute('title', (kind === 'output' ? 'Output · ' : 'Input · ') + optLabel + (kind === 'output' ? ' — drag to another node' : ' — drop a connection here'));
    });
    var emptyEl = el.querySelector('.nx-node-empty');
    if (emptyEl) emptyEl.style.display = node.inputs.length > 0 ? 'none' : '';
    var inSandboxZone = isNodeInSandboxZone(node);
    var preview = el.querySelector('.nx-node-output-preview');
    if (preview) {
      var outText = inSandboxZone && node.data && node.data.sandboxPreview != null ? String(node.data.sandboxPreview) : (node.data && node.data.output != null ? String(node.data.output) : '');
      if (outText) {
        var displayOut = privacyDisplay(outText, node);
        var textOut = (inSandboxZone ? 'Sandbox · ' : '') + displayOut;
        preview.style.display = 'block';
        preview.textContent = textOut.length > 180 ? textOut.slice(0, 180) + '…' : textOut;
      } else {
        preview.style.display = 'none';
        preview.textContent = '';
      }
      preview.classList.toggle('nx-preview-sandbox', inSandboxZone);
    }
    var tagsEl = el.querySelector('.nx-node-tags');
    if (tagsEl) {
      var nodeTags = sanitizeNodeTags(node.data && node.data.tags);
      var nodeNote = sanitizeNodeNote(node.data && node.data.note);
      var nodeComments = sanitizeNodeComments(node.data && node.data.comments);
      var locked = !!(node.data && node.data.locked);
      var trigInfo = sanitizeNodeTrigger(node.data && node.data.trigger);
      var isSensitive = sanitizeSensitiveFlag(node.data && node.data.sensitive);
      var hasBreakpoint = !!(node.data && node.data.breakpoint);
      if (nodeTags.length || nodeNote || nodeComments.length || locked || trigInfo.type !== 'none' || isSensitive || inSandboxZone || hasBreakpoint) {
        tagsEl.hidden = false;
        tagsEl.innerHTML = nodeTags.map(function (tag) { return '<span class="nx-node-tag">' + escHtml(tag) + '</span>'; }).join('') +
          (inSandboxZone ? '<span class="nx-node-sandbox-mark" title="Inside sandbox zone — runs in sandbox preview only; no live network or external actions" aria-label="Sandbox node">SANDBOX</span>' : '') +
          (hasBreakpoint ? '<span class="nx-node-breakpoint-mark" title="Breakpoint — workflow pauses before this node" aria-label="Breakpoint">● BP</span>' : '') +
          (isSensitive ? '<span class="nx-node-sensitive-mark" title="Sensitive node — role protected and redacted" aria-label="Sensitive node">' + nxMenuIcon('lockOpen') + '</span>' : '') +
          (nodeNote ? '<span class="nx-node-note-mark" title="' + escHtml(nodeNote) + '" aria-label="Node note">' + nxMenuIcon('edit') + '</span>' : '') +
          (trigInfo.type !== 'none' ? '<span class="nx-node-trigger-mark' + (trigInfo.paused ? ' paused' : '') + '" title="' + escHtml(triggerLabel(trigInfo)) + '" aria-label="Trigger">' + nxMenuIcon('bolt') + '</span>' : '') +
          (locked ? '<span class="nx-node-lock-mark" title="Locked' + (node.data.lockedBy ? ' by ' + escHtml(node.data.lockedBy) : '') + '" aria-label="Node locked">' + nxMenuIcon('lock') + '</span>' : '') +
          (nodeComments.length ? '<span class="nx-node-comment-mark" title="' + nodeComments.length + ' comment' + (nodeComments.length === 1 ? '' : 's') + '" aria-label="Node comments">' + nxMenuIcon('comment') + '<b>' + nodeComments.length + '</b></span>' : '');
      } else {
        tagsEl.hidden = true;
        tagsEl.innerHTML = '';
      }
    }
    var presenceEl = el.querySelector('.nx-node-presence');
    if (presenceEl) {
      var combinedPresence = Object.keys(nodePresenceMap).map(function (id) { return nodePresenceMap[id]; }).concat(Object.keys(remoteGraphPresence).map(function (id) { return remoteGraphPresence[id]; }));
      var seenPres = {};
      var activeRemote = combinedPresence.filter(function (p) {
        if (!p || p.nodeId !== node.id) return false;
        var key = p.id || p.name || '';
        if (seenPres[key]) return false;
        seenPres[key] = true; return true;
      });
      if (activeRemote.length) {
        presenceEl.hidden = false;
        presenceEl.innerHTML = activeRemote.slice(0, 4).map(function (p) {
          return '<span class="nx-collab-badge" style="--collab-color:' + escHtml(p.color || '#0ea5e9') + '" title="' + escHtml(p.name + ' is working here') + '">' + escHtml(String(p.name || '?').slice(0, 1).toUpperCase()) + '</span>';
        }).join('');
      } else {
        presenceEl.hidden = true;
        presenceEl.innerHTML = '';
      }
    }
    el.classList.toggle('nx-node-bypassed', isNodeBypassed(node));
    el.classList.toggle('nx-node-sandbox', inSandboxZone);
    el.classList.toggle('nx-node-locked', isLocked || isNodeInLockedGroup(node) || workflowLocked || isViewerRole());
    el.classList.toggle('nx-workflow-locked', workflowLocked);
    el.classList.toggle('nx-viewer-readonly', isViewerRole());
    el.classList.toggle('nx-node-commented', sanitizeNodeComments(node.data && node.data.comments).length > 0);
    el.classList.toggle('nx-node-breakpoint', !!(node.data && node.data.breakpoint));
    var titleEl = el.querySelector('.nx-node-title');
    if (titleEl && titleEl.textContent !== labelText) titleEl.textContent = labelText;
    var statusLabel = el.querySelector('.nx-node-status-label');
    if (statusLabel && !statusLabel.getAttribute('data-busy')) {
      if (node.data && node.data.lastRun && statusLabel.textContent === 'Idle') {
        statusLabel.textContent = 'Ran';
      }
    }
    el.setAttribute('aria-label', labelText + ' — ' + TABS[node.tab].title + (statusLabel ? ', ' + statusLabel.textContent : ''));
    var runBtn = el.querySelector('.nx-node-run');
    if (runBtn) runBtn.setAttribute('aria-label', 'Run ' + labelText);
  }

  function clearKeyboardConnect() {
    if (keyboardConnectFrom) {
      var prev = document.getElementById(portElId(keyboardConnectFrom.port, keyboardConnectFrom.nodeId));
      if (prev) prev.classList.remove('keyboard-source');
    }
    keyboardConnectFrom = null;
  }

  function handlePortKeyboard(port, nodeId, type) {
    if (keyboardConnectFrom && keyboardConnectFrom.nodeId !== nodeId) {
      var compatible = (portKind(keyboardConnectFrom.port) === 'output' && portKind(type) === 'input') ||
        (portKind(keyboardConnectFrom.port) === 'input' && portKind(type) === 'output');
      if (!compatible) {
        showConnectionError('Connect an output port to an input port');
        return;
      }
      var from = keyboardConnectFrom;
      clearKeyboardConnect();
      addConnection(from.nodeId, from.port, nodeId, type);
      return;
    }
    if (keyboardConnectFrom && keyboardConnectFrom.nodeId === nodeId && keyboardConnectFrom.port !== type) {
      showConnectionError('A node cannot connect to itself');
      return;
    }
    if (keyboardConnectFrom && keyboardConnectFrom.nodeId === nodeId && keyboardConnectFrom.port === type) {
      clearKeyboardConnect();
      announce('Connection cancelled');
      return;
    }
    clearKeyboardConnect();
    keyboardConnectFrom = { nodeId: nodeId, port: type };
    port.classList.add('keyboard-source');
    announce((portKind(type) === 'output' ? 'Output' : 'Input') + ' selected. Move to another node port and press Enter to connect, or Escape to cancel.');
  }

  function setupNodeEvents(el, nodeId) {
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node) return;

    var header = el.querySelector('.nx-node-header');
    var deleteBtn = el.querySelector('.nx-node-delete');
    var runBtn = el.querySelector('.nx-node-run');
    var inputEl = el.querySelector('.nx-node-input');

    if (inputEl) {
      inputEl.addEventListener('input', function () {
        if (!node.data) node.data = {};
        if (isNodeReadOnly(node)) { inputEl.value = node.data.input || ''; denyNodeReadOnly(node); return; }
        node.data.input = inputEl.value;
        applyNodeInputToModule(node);
        syncNode(nodeId);
        scheduleInputTrigger(nodeId);
        scheduleSave();
      });
      inputEl.addEventListener('mousedown', function (e) { e.stopPropagation(); });
    }

    el.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      if (e.target.closest('.nx-port')) return;
      if (e.target.closest('.nx-node-delete')) return;
      if (e.target.closest('.nx-node-run')) return;
      var lockedNode = nodes.find(function (n) { return n.id === nodeId; });
      if (lockedNode && isNodeReadOnly(lockedNode)) {
        e.preventDefault();
        e.stopPropagation();
        if (!isNodeSelected(nodeId)) selectNode(nodeId);
        denyNodeReadOnly(lockedNode);
        return;
      }
      if (e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        toggleNodeSelection(nodeId);
        return;
      }
      if (!isNodeSelected(nodeId)) {
        selectNode(nodeId);
      } else if (selectedNodeId !== nodeId) {
        selectedNodeId = nodeId;
        multiSelected[nodeId] = true;
        renderNodes();
        updateInspectorTitle();
        openInspector(nodeId);
      }
      startNodeDrag(el, nodeId, e.clientX, e.clientY);
    });

    el.addEventListener('click', function (e) {
      if (e.target.closest('.nx-port')) return;
      if (e.target.closest('.nx-node-delete')) return;
      if (e.target.closest('.nx-node-run')) return;
      e.stopPropagation();
      if (suppressClick || e.shiftKey) return;
      if (!isNodeSelected(nodeId)) selectNode(nodeId);
      else if (selectedNodeId !== nodeId) {
        selectedNodeId = nodeId;
        multiSelected[nodeId] = true;
        renderNodes();
        updateInspectorTitle();
        openInspector(nodeId);
      }
    });

    el.addEventListener('dblclick', function (e) {
      if (e.target.closest('.nx-port')) return;
      if (e.target.closest('.nx-node-delete')) return;
      if (e.target.closest('.nx-node-run')) return;
      e.stopPropagation();
      executeNode(nodeId);
    });

    el.addEventListener('contextmenu', function (e) {
      if (e.target.closest('.nx-port')) return;
      if (e.target.closest('.nx-node-delete')) return;
      if (e.target.closest('.nx-node-run')) return;
      e.preventDefault();
      e.stopPropagation();
      showNodeMenu(nodeId, e.clientX, e.clientY);
    });

    if (runBtn) {
      runBtn.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      runBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        e.preventDefault();
        executeNode(nodeId);
      });
    }

    deleteBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      e.preventDefault();
      deleteNode(nodeId);
    });

    el.addEventListener('keydown', function (e) {
      if (e.target !== el) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (e.shiftKey) toggleNodeSelection(nodeId);
        else selectNode(nodeId);
      }
    });

    el.querySelectorAll('.nx-port').forEach(function (port) {
      port.addEventListener('mousedown', function (e) {
        e.stopPropagation();
        e.preventDefault();
        clearKeyboardConnect();
        startConnection(port, nodeId, port.getAttribute('data-port'), e.clientX, e.clientY);
      });
      port.addEventListener('click', function (e) {
        e.stopPropagation();
        if (e.detail === 0) handlePortKeyboard(port, nodeId, port.getAttribute('data-port'));
      });
    });

    header.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      if (e.target.closest('.nx-port')) return;
      if (e.target.closest('.nx-node-delete')) return;
      e.stopPropagation();
      if (e.shiftKey) {
        e.preventDefault();
        toggleNodeSelection(nodeId);
        return;
      }
      if (!isNodeSelected(nodeId)) {
        selectNode(nodeId);
      } else if (selectedNodeId !== nodeId) {
        selectedNodeId = nodeId;
        multiSelected[nodeId] = true;
        renderNodes();
        updateInspectorTitle();
        openInspector(nodeId);
      }
      startNodeDrag(el, nodeId, e.clientX, e.clientY);
    });
  }

  function selectNode(nodeId) {
    setSingleSelection(nodeId);
    renderNodes();
    updateInspectorTitle();
    openInspector(nodeId);
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (node) {
      var info = TABS[node.tab];
      var label = node.data && node.data.label && String(node.data.label).trim() ? String(node.data.label).trim() : info.title;
      announce('Selected ' + label);
    }
  }

  function deselectNode() {
    setSingleSelection(null);
    renderNodes();
    updateInspectorTitle();
    closeInspector();
  }

  function toggleNodeSelection(nodeId) {
    var ids = selectedIds();
    var idx = ids.indexOf(nodeId);
    if (idx >= 0 && ids.length > 1) {
      ids.splice(idx, 1);
      setMultiSelection(ids, selectedNodeId === nodeId ? ids[0] : selectedNodeId);
    } else if (idx < 0) {
      ids.push(nodeId);
      setMultiSelection(ids, nodeId);
    } else {
      setMultiSelection([nodeId], nodeId);
    }
    renderNodes();
    updateInspectorTitle();
    if (selectedNodeId) openInspector(selectedNodeId);
    else closeInspector();
  }

  function escHtml(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function applyNodeInputToModule(node) {
    if (!node) return;
    var fieldId = PRIMARY_INPUTS[node.tab];
    if (!fieldId) return;
    var field = document.getElementById(fieldId);
    if (!field) return;
    var value = node.data && node.data.input != null ? String(node.data.input) : '';
    if (field.value === value) return;
    field.value = value;
    try { field.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
    try { field.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {}
  }

  function unmountModuleTab() {
    if (!mountedTabEl) return;
    if (mountedTabParent) {
      if (mountedTabNext && mountedTabNext.parentNode === mountedTabParent) {
        mountedTabParent.insertBefore(mountedTabEl, mountedTabNext);
      } else {
        mountedTabParent.appendChild(mountedTabEl);
      }
    }
    mountedTabEl = null;
    mountedTabParent = null;
    mountedTabNext = null;
  }

  function mountModuleTab(tabId, host) {
    unmountModuleTab();
    if (!host) return;
    var el = document.getElementById(tabId);
    if (!el) return;
    mountedTabEl = el;
    mountedTabParent = el.parentNode;
    mountedTabNext = el.nextSibling;
    host.appendChild(el);
  }

  function applySimpleModuleView(host, node) {
    if (!host) return;
    var tab = host.querySelector('.tab-content');
    if (!tab) return;
    var kids = Array.prototype.slice.call(tab.children);
    kids.forEach(function (c) { c.classList.remove('nx-simple-hidden'); });
    if (!document.body.classList.contains('nx-simple-mode')) return;
    var keep = null;
    if (node && node.data && node.data.tool) {
      var target = document.getElementById(node.data.tool);
      if (target) {
        var top = target;
        while (top && top.parentElement && top.parentElement !== tab) top = top.parentElement;
        if (top && top.parentElement === tab) keep = top;
      }
    }
    if (!keep) {
      kids.forEach(function (c) {
        if (keep) return;
        if (/(^|\s)card(\s|$)/.test(String(c.className || ''))) keep = c;
      });
    }
    if (!keep) {
      kids.forEach(function (c) {
        if (keep) return;
        if (c.className !== 'cy-banner' && c.id !== 'anon-search-note') keep = c;
      });
    }
    kids.forEach(function (c) {
      if (c !== keep) c.classList.add('nx-simple-hidden');
    });
  }

  function renderInspectorConnections(node) {
    if (!node) return;
    var host = document.getElementById('nx-conn-list-' + node.id);
    if (!host) return;
    var rows = '';
    node.inputs.forEach(function (inp) {
      var src = nodes.find(function (n) { return n.id === inp.from; });
      var conn = connections.find(function (c) { return c.toNode === node.id && c.fromNode === inp.from && c.toPort === inp.port; });
      var optSuffix = nodeHasMultipleOptions(node) ? ' · ' + nodePortLabel(node, 'input', inp.port) : '';
      rows += '<div class="nx-conn-item">' +
        '<span class="nx-conn-arrow">←</span>' +
        '<span class="nx-conn-name">' + (src ? nodeDisplayTitle(src) : 'Unknown') + optSuffix + '</span>' +
        (conn ? '<button type="button" class="nx-conn-remove" data-conn-id="' + escHtml(conn.id) + '" title="Disconnect" aria-label="Disconnect">×</button>' : '') +
        '</div>';
    });
    node.outputs.forEach(function (out) {
      var dst = nodes.find(function (n) { return n.id === out.to; });
      var conn = connections.find(function (c) { return c.fromNode === node.id && c.toNode === out.to && c.fromPort === out.port; });
      var optSuffix = nodeHasMultipleOptions(node) ? ' · ' + nodePortLabel(node, 'output', out.port) : '';
      rows += '<div class="nx-conn-item">' +
        '<span class="nx-conn-arrow">→</span>' +
        '<span class="nx-conn-name">' + (dst ? nodeDisplayTitle(dst) : 'Unknown') + optSuffix + '</span>' +
        (conn ? '<button type="button" class="nx-conn-remove" data-conn-id="' + escHtml(conn.id) + '" title="Disconnect" aria-label="Disconnect">×</button>' : '') +
        '</div>';
    });
    host.innerHTML = rows || '<div class="nx-conn-none">No connections yet</div>';
  }

  function refreshInspectorValues(node) {
    if (!node || inspectorNodeId !== node.id) return;
    var vIn = node.data && node.data.input != null ? node.data.input : '';
    var vOut = node.data && node.data.output != null ? node.data.output : '';
    var lbl = document.getElementById('nx-insp-label-' + node.id);
    var vLabel = node.data && node.data.label != null ? String(node.data.label) : '';
    if (lbl && document.activeElement !== lbl && lbl.value !== vLabel) lbl.value = vLabel;
    var inp = document.getElementById('nx-insp-input-' + node.id);
    if (inp && document.activeElement !== inp && inp.value !== vIn) inp.value = vIn;
    var out = document.getElementById('nx-insp-output-' + node.id);
    if (out && document.activeElement !== out && out.value !== vOut) out.value = vOut;
    var ci = document.getElementById('nx-count-in-' + node.id);
    if (ci) ci.textContent = String(node.inputs.length);
    var co = document.getElementById('nx-count-out-' + node.id);
    if (co) co.textContent = String(node.outputs.length);
    var hasOutput = node.data && node.data.output != null && String(node.data.output).trim() !== '';
    var copyBtn = document.getElementById('nx-btn-copy-' + node.id);
    var sendBtn = document.getElementById('nx-btn-sendcase-' + node.id);
    if (copyBtn) { copyBtn.disabled = !hasOutput; copyBtn.title = hasOutput ? 'Copy this node output' : 'Run the node to create output first'; }
    if (sendBtn) { sendBtn.disabled = !hasOutput; sendBtn.title = hasOutput ? 'Send this node output to the active case' : 'Run the node to create output first'; }
    var pinBtn = document.getElementById('nx-btn-pin-' + node.id);
    if (pinBtn) {
      var pinned = isNodePinned(node);
      pinBtn.textContent = pinned ? '★ Unpin from bar' : '☆ Pin to bar';
      pinBtn.title = pinned ? 'Remove this favorite icon from the bar' : 'Pin this node as an icon on the bar';
    }
    var bypassBtn = document.getElementById('nx-btn-bypass-' + node.id);
    if (bypassBtn) {
      bypassBtn.textContent = isNodeBypassed(node) ? 'Enable node' : 'Bypass node';
      bypassBtn.title = isNodeBypassed(node) ? 'Restore this node in workflow runs' : 'Skip this node in workflow runs (passthrough)';
    }
    var trigTypeEl = document.getElementById('nx-insp-trigger-type-' + node.id);
    if (trigTypeEl && document.activeElement !== trigTypeEl) {
      var trigVal = sanitizeNodeTrigger(node.data && node.data.trigger);
      trigTypeEl.value = trigVal.type;
      var trigSecEl = document.getElementById('nx-insp-trigger-sec-' + node.id);
      if (trigSecEl && document.activeElement !== trigSecEl) trigSecEl.value = String(trigVal.seconds);
      var trigPausedEl = document.getElementById('nx-insp-trigger-paused-' + node.id);
      if (trigPausedEl && document.activeElement !== trigPausedEl) trigPausedEl.checked = !!trigVal.paused;
      var trigHintEl = document.getElementById('nx-insp-trigger-hint-' + node.id);
      if (trigHintEl) trigHintEl.textContent = triggerLabel(trigVal);
    }
    renderInspectorConnections(node);
    if (typeof renderNodeRunHistory === 'function') renderNodeRunHistory(node);
  }

  function setInspectorCollapsed(collapsed) {
    document.body.classList.add('nx-inspector-open');
    document.body.classList.toggle('nx-inspector-collapsed', collapsed);
    if (typeof scheduleConnectionRedraw === 'function') scheduleConnectionRedraw();
    if (inspector) {
      inspector.removeAttribute('aria-hidden');
      inspector.querySelectorAll(':scope > :not(.nx-inspector-handle)').forEach(function (el) {
        el.setAttribute('aria-hidden', collapsed ? 'true' : 'false');
        try { el.inert = collapsed; } catch (e) {}
      });
    }
    var handle = inspector ? inspector.querySelector('.nx-inspector-handle') : null;
    if (handle) {
      var label = collapsed ? 'Expand inspector' : 'Collapse inspector';
      handle.setAttribute('aria-label', label);
      handle.setAttribute('title', label);
    }
  }

  function loadInspectorSectionState() {
    if (!inspectorSectionState) {
      try { inspectorSectionState = JSON.parse(localStorage.getItem(SECTION_STATE_KEY) || '{}') || {}; }
      catch (e) { inspectorSectionState = {}; }
    }
    return inspectorSectionState;
  }

  function sectionOpenAttr(key, defaultOpen) {
    var state = loadInspectorSectionState();
    if (state[key] === undefined) return defaultOpen === false ? '' : ' open';
    return state[key] ? ' open' : '';
  }

  function bindInspectorSections() {
    if (!inspectorContent) return;
    inspectorContent.querySelectorAll('details.nx-inspector-collapsible').forEach(function (det) {
      det.addEventListener('toggle', function () {
        var state = loadInspectorSectionState();
        state[det.getAttribute('data-section')] = det.open;
        try { localStorage.setItem(SECTION_STATE_KEY, JSON.stringify(state)); } catch (e) {}
      });
    });
  }

  function openInspector(nodeId, expand) {
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node || !inspector || !inspectorContent || !inspectorEmpty) return;
    if (typeof scheduleConnectionRedraw === 'function') scheduleConnectionRedraw();
    inspector.classList.remove('hidden');
    /* Touching/selecting a node must not slide the right bar out if it is collapsed.
       Only explicit open/create actions expand it; when already open it stays open. */
    if (expand === true || !document.body.classList.contains('nx-inspector-collapsed')) setInspectorCollapsed(false);
    inspectorEmpty.style.display = 'none';
    inspectorContent.style.display = 'block';
    if (inspectorNodeId === nodeId && inspectorContent.querySelector('#nx-module-host')) {
      updateInspectorTitle();
      refreshInspectorValues(node);
      renderNodeComments(node);
      if (inspector) inspector.classList.toggle('nx-inspector-locked', isNodeReadOnly(node));
      if (inspector) inspector.classList.toggle('nx-inspector-readonly', isNodeReadOnly(node));
      if (inspectorContent.querySelector('#nx-module-host') && isNodeReadOnly(node)) { try { inspectorContent.querySelector('#nx-module-host').inert = true; } catch (eI) {} }
      syncInspectorFoldAllButton();
      return;
    }
    inspectorNodeId = nodeId;
    unmountModuleTab();
    updateInspectorTitle();
    var info = TABS[node.tab];
    if (inspector && info.color) inspector.style.setProperty('--nx-insp-active', info.color);
    var inputVal = escHtml(node.data && node.data.input != null ? node.data.input : '');
    var outputVal = escHtml(node.data && node.data.output != null ? node.data.output : '');
    var isExtNode = !!(TABS[node.tab] && TABS[node.tab].extension);
    var functionsTitle = isLogicNode(node) ? 'Logic rule' : (isTransformNode(node) ? 'Transform operation' : (isTableNode(node) ? 'Table & notebook' : (isExtNode ? 'Extension node' : (isSubflowNode(node) ? 'Subworkflow component' : (node.tab === 'global-tab' ? 'Global feature' : (node.tab === 'common-tab' ? 'Common denominators' : (node.tab === 'chat-tab' ? 'Case chat thread' : (node.tab === 'server-tab' ? 'Local helper server' : (node.data && node.data.tool ? 'Tool controls' : 'Module functions')))))))));
    var executeLabel = isLogicNode(node) ? 'Evaluate condition' : (isTransformNode(node) ? 'Run transform' : (isTableNode(node) ? 'Build table output' : (isExtNode ? 'Run extension' : (isSubflowNode(node) ? 'Open subworkflow' : (node.tab === 'global-tab' ? 'Open feature' : (node.tab === 'common-tab' ? 'Refresh comparison' : (node.tab === 'chat-tab' ? 'Send input to case chat' : (node.tab === 'server-tab' ? 'Check server status' : 'Execute module'))))))));
    if (node.tab === 'http-tab') { functionsTitle = 'HTTP request'; executeLabel = 'Send HTTP request'; }
    if (node.tab === 'delay-tab') { functionsTitle = 'Delay'; executeLabel = 'Wait and pass through'; }
    if (node.tab === 'batch-tab') { functionsTitle = 'Batch / Loop'; executeLabel = 'Run batch through subworkflow'; }
    inspectorContent.innerHTML =
      '<details class="nx-inspector-section nx-inspector-collapsible" data-section="functions"' + sectionOpenAttr('functions') + '>' +
        '<summary class="nx-inspector-section-title">' + functionsTitle + '</summary>' +
        '<div class="nx-inspector-section-body">' +
          '<div class="nx-module-host" id="nx-module-host"></div>' +
        '</div>' +
      '</details>' +
      '<details class="nx-inspector-section nx-inspector-collapsible" data-section="connections"' + sectionOpenAttr('connections') + '>' +
        '<summary class="nx-inspector-section-title">Connections</summary>' +
        '<div class="nx-inspector-section-body">' +
          '<div class="nx-inspector-field" style="display:flex;gap:16px">' +
            '<div><label class="nx-inspector-field-label">Incoming</label>' +
            '<div id="nx-count-in-' + node.id + '" style="font-size:12px;color:var(--nx-muted)">' + node.inputs.length + '</div></div>' +
            '<div><label class="nx-inspector-field-label">Outgoing</label>' +
            '<div id="nx-count-out-' + node.id + '" style="font-size:12px;color:var(--nx-muted)">' + node.outputs.length + '</div></div>' +
          '</div>' +
          '<div class="nx-conn-list" id="nx-conn-list-' + node.id + '"></div>' +
        '</div>' +
      '</details>' +
      '<details class="nx-inspector-section nx-inspector-collapsible" data-section="meta"' + sectionOpenAttr('meta', false) + '>' +
        '<summary class="nx-inspector-section-title">Tags &amp; note</summary>' +
        '<div class="nx-inspector-section-body">' +
          '<div class="nx-inspector-field">' +
            '<label class="nx-inspector-field-label">Tags (comma separated)</label>' +
            '<input type="text" class="nx-inspector-field-input" id="nx-insp-tags-' + node.id + '" value="' + escHtml(sanitizeNodeTags(node.data && node.data.tags).join(', ')) + '" placeholder="verified, watch, court…"' + (node.data && node.data.locked ? ' readonly' : '') + '>' +
          '</div>' +
          '<div class="nx-inspector-field">' +
            '<label class="nx-inspector-field-label">Note</label>' +
            '<textarea class="nx-inspector-field-input" id="nx-insp-note-' + node.id + '" rows="3" placeholder="Private local note for this node…"' + (node.data && node.data.locked ? ' readonly' : '') + '>' + escHtml(sanitizeNodeNote(node.data && node.data.note)) + '</textarea>' +
          '</div>' +
          '<label class="nx-logic-check"><input type="checkbox" id="nx-insp-sensitive-' + node.id + '"' + (sanitizeSensitiveFlag(node.data && node.data.sensitive) ? ' checked' : '') + '> Sensitive node — require Owner/Editor role to run and redact in exports/shares</label>' +
        '</div>' +
      '</details>' +
      '<details class="nx-inspector-section nx-inspector-collapsible" data-section="runs"' + sectionOpenAttr('runs', false) + '>' +
        '<summary class="nx-inspector-section-title">Run history</summary>' +
        '<div class="nx-inspector-section-body">' +
          '<div class="nx-run-history" id="nx-run-history-' + node.id + '"></div>' +
        '</div>' +
      '</details>' +
      '<details class="nx-inspector-section nx-inspector-collapsible" data-section="trigger"' + sectionOpenAttr('trigger', false) + '>' +
        '<summary class="nx-inspector-section-title">Trigger &amp; automation</summary>' +
        '<div class="nx-inspector-section-body">' +
          '<div class="nx-inspector-field">' +
            '<label class="nx-inspector-field-label" for="nx-insp-trigger-type-' + node.id + '">Auto-run</label>' +
            '<select class="nx-inspector-field-input" id="nx-insp-trigger-type-' + node.id + '"' + (node.data && node.data.locked ? ' disabled' : '') + '>' +
              '<option value="none"' + (sanitizeNodeTrigger(node.data && node.data.trigger).type === 'none' ? ' selected' : '') + '>Manual only</option>' +
              '<option value="input"' + (sanitizeNodeTrigger(node.data && node.data.trigger).type === 'input' ? ' selected' : '') + '>When input changes</option>' +
              '<option value="complete"' + (sanitizeNodeTrigger(node.data && node.data.trigger).type === 'complete' ? ' selected' : '') + '>When upstream completes</option>' +
              '<option value="interval"' + (sanitizeNodeTrigger(node.data && node.data.trigger).type === 'interval' ? ' selected' : '') + '>On interval</option>' +
            '</select>' +
          '</div>' +
          '<div class="nx-inspector-field">' +
            '<label class="nx-inspector-field-label" for="nx-insp-trigger-sec-' + node.id + '">Interval (seconds)</label>' +
            '<input type="number" class="nx-inspector-field-input" id="nx-insp-trigger-sec-' + node.id + '" min="1" max="3600" step="1" value="' + sanitizeNodeTrigger(node.data && node.data.trigger).seconds + '"' + (node.data && node.data.locked ? ' disabled' : '') + '>' +
          '</div>' +
          '<label class="nx-logic-check"><input type="checkbox" id="nx-insp-trigger-paused-' + node.id + '"' + (sanitizeNodeTrigger(node.data && node.data.trigger).paused ? ' checked' : '') + (node.data && node.data.locked ? ' disabled' : '') + '> Pause this trigger</label>' +
          '<div class="nx-inspector-hint" id="nx-insp-trigger-hint-' + node.id + '">' + escHtml(triggerLabel(node.data && node.data.trigger)) + '</div>' +
        '</div>' +
      '</details>' +
      '<details class="nx-inspector-section nx-inspector-collapsible" data-section="collab"' + sectionOpenAttr('collab', false) + '>' +
        '<summary class="nx-inspector-section-title">Comments &amp; team</summary>' +
        '<div class="nx-inspector-section-body">' +
          '<div class="nx-inspector-field">' +
            '<label class="nx-inspector-field-label">Comments</label>' +
            '<div class="nx-comment-list" id="nx-comment-list-' + node.id + '"></div>' +
            '<div class="nx-comment-add-row">' +
              '<input type="text" class="nx-inspector-field-input" id="nx-comment-input-' + node.id + '" placeholder="Add a comment for your team…" maxlength="600">' +
              '<button type="button" class="nx-btn nx-btn-sm nx-btn-outline" id="nx-comment-add-' + node.id + '">Add</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</details>' +
      '<details class="nx-inspector-section nx-inspector-collapsible" data-section="actions"' + sectionOpenAttr('actions') + '>' +
        '<summary class="nx-inspector-section-title">Actions</summary>' +
        '<div class="nx-inspector-section-body">' +
          '<button class="nx-btn nx-btn-sm" id="nx-btn-execute-' + node.id + '">' + executeLabel + '</button>' +
          '<button class="nx-btn nx-btn-sm nx-btn-outline nx-btn-advanced" id="nx-btn-advanced-' + node.id + '" title="Reveal the full legacy module controls">Show advanced controls</button>' +
          '<button class="nx-btn nx-btn-sm nx-btn-outline" id="nx-btn-copy-' + node.id + '" disabled title="Run the node to create output first">Copy output</button>' +
          '<button class="nx-btn nx-btn-sm nx-btn-outline" id="nx-btn-runfrom-' + node.id + '" title="Re-run this node and every downstream node">Re-run node + downstream</button>' +
          '<button class="nx-btn nx-btn-sm nx-btn-outline" id="nx-btn-suggest-' + node.id + '">Add suggested: ' + (TABS[getSuggestedTab(node)] ? TABS[getSuggestedTab(node)].title : 'Node') + '</button>' +
          '<button class="nx-btn nx-btn-sm nx-btn-outline" id="nx-btn-interest-' + node.id + '" title="Label the person or value in this node as interesting">★ Mark interesting</button>' +
          '<button class="nx-btn nx-btn-sm nx-btn-outline" id="nx-btn-pin-' + node.id + '" title="Pin this node as an icon on the bar">☆ Pin to bar</button>' +
          '<button class="nx-btn nx-btn-sm nx-btn-outline" id="nx-btn-bypass-' + node.id + '" title="Skip or restore this node in workflow runs">' + (isNodeBypassed(node) ? 'Enable node' : 'Bypass node') + '</button>' +
          '<button class="nx-btn nx-btn-sm nx-btn-outline" id="nx-btn-breakpoint-' + node.id + '" title="Pause a workflow before this node runs" aria-pressed="' + (node.data && node.data.breakpoint ? 'true' : 'false') + '">' + (node.data && node.data.breakpoint ? 'Remove breakpoint' : 'Set breakpoint') + '</button>' +
          '<button class="nx-btn nx-btn-sm nx-btn-outline" id="nx-btn-lock-' + node.id + '" title="Lock this node against moving, editing or deleting">' + (node.data && node.data.locked ? 'Unlock node' : 'Lock node') + '</button>' +
          '<button class="nx-btn nx-btn-sm nx-btn-outline" id="nx-btn-inspect-output-' + node.id + '" title="Inspect output, JSON fields, compare and pin">Inspect output</button>' +
          '<button class="nx-btn nx-btn-sm nx-btn-outline" id="nx-btn-lineage-' + node.id + '" title="Show upstream and downstream lineage">Show lineage</button>' +
          '<button class="nx-btn nx-btn-sm nx-btn-outline" id="nx-btn-smart-' + node.id + '" title="Connect to a recommended next node">Smart connect</button>' +
          '<button class="nx-btn nx-btn-sm nx-btn-outline" id="nx-btn-variant-' + node.id + '" title="Save this node setup as a reusable preset">Save as preset</button>' +
          '<button class="nx-btn nx-btn-sm nx-btn-outline" id="nx-btn-share-' + node.id + '" title="Share this node or selected group with the team">Share selection</button>' +
          '<button class="nx-btn nx-btn-sm nx-btn-outline" id="nx-btn-duplicate-' + node.id + '">Duplicate node</button>' +
          '<button class="nx-btn nx-btn-sm nx-btn-outline" id="nx-btn-sendcase-' + node.id + '" disabled title="Run the node to create output first">Send to case</button>' +
          '<button class="nx-btn nx-btn-sm nx-btn-outline" id="nx-btn-delete-' + node.id + '">Delete node</button>' +
        '</div>' +
      '</details>' +
      '<details class="nx-inspector-section nx-inspector-collapsible nx-inspector-pipeline" data-section="pipeline"' + sectionOpenAttr('pipeline', false) + '>' +
        '<summary class="nx-inspector-section-title">Pipeline input &amp; output</summary>' +
        '<div class="nx-inspector-section-body">' +
          '<div class="nx-inspector-field">' +
            '<label class="nx-inspector-field-label">Label</label>' +
            '<input type="text" class="nx-inspector-field-input" id="nx-insp-label-' + node.id + '" value="' + escHtml(node.data && node.data.label ? node.data.label : '') + '" placeholder="' + escHtml(nodeDisplayTitle(node)) + '"' + (node.data && node.data.locked ? ' readonly' : '') + '>' +
          '</div>' +
          '<div class="nx-inspector-field">' +
            '<label class="nx-inspector-field-label">Pipeline input</label>' +
            (isTableNode(node) || node.tab === 'batch-tab'
              ? '<textarea class="nx-inspector-field-input" id="nx-insp-input-' + node.id + '" rows="2" placeholder="Pipeline input — CSV, JSON or newline rows…" title="Passed to the module and connected nodes"' + (node.data && node.data.locked ? ' readonly' : '') + '>' + inputVal + '</textarea>'
              : '<input type="text" class="nx-inspector-field-input" id="nx-insp-input-' + node.id + '" value="' + inputVal + '" placeholder="Pipeline input — also fills the module main field" title="Passed to the module and connected nodes"' + (node.data && node.data.locked ? ' readonly' : '') + '>') +
          '</div>' +
          '<div class="nx-inspector-field">' +
            '<label class="nx-inspector-field-label">Output</label>' +
            '<textarea class="nx-inspector-field-input" id="nx-insp-output-' + node.id + '" rows="4" placeholder="Set output to send to connected nodes…"' + (node.data && node.data.locked ? ' readonly' : '') + '>' + outputVal + '</textarea>' +
          '</div>' +
          '<div class="nx-inspector-field">' +
            '<label class="nx-inspector-field-label">Output mapping</label>' +
            '<input type="text" class="nx-inspector-field-input" id="nx-insp-outmap-' + node.id + '" value="' + escHtml(sanitizeOutputMap(node.data && node.data.outputMap)) + '" placeholder="Optional: $.field.path or /regex/ — sends only that part downstream" title="Applied to output before it flows to connected nodes" autocomplete="off">' +
          '</div>' +
        '</div>' +
      '</details>';
    bindInspectorSections();
    syncInspectorFoldAllButton();
    if (inspector) inspector.classList.toggle('nx-inspector-locked', isNodeReadOnly(node));
    if (inspector) inspector.classList.toggle('nx-inspector-readonly', isNodeReadOnly(node));
    renderInspectorConnections(node);
    renderNodeRunHistory(node);
    renderNodeComments(node);
    document.getElementById('nx-btn-execute-' + node.id).addEventListener('click', function (e) {
      e.stopPropagation();
      if (isSubflowNode(node)) { openSubflowGraphDialog(node.data && node.data.subflowId, node.id); return; }
      executeNode(nodeId);
    });
    var advBtn = document.getElementById('nx-btn-advanced-' + node.id);
    if (advBtn) advBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var advanced = inspector.classList.toggle('nx-inspector-advanced');
      advBtn.textContent = advanced ? 'Hide advanced controls' : 'Show advanced controls';
      announce(advanced ? 'Advanced controls shown' : 'Advanced controls hidden');
    });
    document.getElementById('nx-btn-copy-' + node.id).addEventListener('click', function (e) {
      e.stopPropagation();
      copyNodeOutput(nodeId);
    });
    document.getElementById('nx-btn-runfrom-' + node.id).addEventListener('click', function (e) {
      e.stopPropagation();
      rerunFromNode(nodeId);
    });
    document.getElementById('nx-btn-suggest-' + node.id).addEventListener('click', function (e) {
      e.stopPropagation();
      addSuggestedNode(nodeId);
    });
    document.getElementById('nx-btn-interest-' + node.id).addEventListener('click', function (e) {
      e.stopPropagation();
      markNodeInteresting(nodeId);
    });
    document.getElementById('nx-btn-pin-' + node.id).addEventListener('click', function (e) {
      e.stopPropagation();
      togglePinnedNode(nodeId);
    });
    var bypassBtn = document.getElementById('nx-btn-bypass-' + node.id);
    if (bypassBtn) bypassBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      toggleNodeBypass(nodeId);
    });
    var bpBtn = document.getElementById('nx-btn-breakpoint-' + node.id);
    if (bpBtn) bpBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      toggleNodeBreakpoint(nodeId);
    });
    var lockBtn = document.getElementById('nx-btn-lock-' + node.id);
    if (lockBtn) lockBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      toggleNodeLock(nodeId);
    });
    var inspectOutBtn = document.getElementById('nx-btn-inspect-output-' + node.id);
    if (inspectOutBtn) inspectOutBtn.addEventListener('click', function (e) { e.stopPropagation(); openOutputInspector(nodeId); });
    var lineageBtn = document.getElementById('nx-btn-lineage-' + node.id);
    if (lineageBtn) lineageBtn.addEventListener('click', function (e) { e.stopPropagation(); openLineageView(nodeId); });
    var smartBtn = document.getElementById('nx-btn-smart-' + node.id);
    if (smartBtn) smartBtn.addEventListener('click', function (e) { e.stopPropagation(); smartConnectNode(nodeId); });
    var variantBtn = document.getElementById('nx-btn-variant-' + node.id);
    if (variantBtn) variantBtn.addEventListener('click', function (e) { e.stopPropagation(); saveNodeVariantPrompt(nodeId); });
    var shareBtn = document.getElementById('nx-btn-share-' + node.id);
    if (shareBtn) shareBtn.addEventListener('click', function (e) { e.stopPropagation(); shareSelectionWithTeam(); });
    var trigType = document.getElementById('nx-insp-trigger-type-' + node.id);
    if (trigType) trigType.addEventListener('change', function () {
      if (!node.data) node.data = {};
      node.data.trigger = sanitizeNodeTrigger({ type: trigType.value, seconds: node.data.trigger && node.data.trigger.seconds, paused: node.data.trigger && node.data.trigger.paused });
      resetTriggerSchedule(node.id);
      var hint = document.getElementById('nx-insp-trigger-hint-' + node.id);
      if (hint) hint.textContent = triggerLabel(node.data.trigger);
      renderNodes();
      syncNodeTriggerTimers();
      scheduleSave();
      showToast('Trigger: ' + triggerLabel(node.data.trigger), 'info');
    });
    var trigSec = document.getElementById('nx-insp-trigger-sec-' + node.id);
    if (trigSec) trigSec.addEventListener('change', function () {
      if (!node.data) node.data = {};
      node.data.trigger = sanitizeNodeTrigger({ type: (node.data.trigger && node.data.trigger.type) || 'interval', seconds: trigSec.value, paused: node.data.trigger && node.data.trigger.paused });
      resetTriggerSchedule(node.id);
      trigSec.value = String(node.data.trigger.seconds);
      var hint = document.getElementById('nx-insp-trigger-hint-' + node.id);
      if (hint) hint.textContent = triggerLabel(node.data.trigger);
      syncNodeTriggerTimers();
      scheduleSave();
    });
    var trigPaused = document.getElementById('nx-insp-trigger-paused-' + node.id);
    if (trigPaused) trigPaused.addEventListener('change', function () {
      if (!node.data) node.data = {};
      node.data.trigger = sanitizeNodeTrigger({ type: (node.data.trigger && node.data.trigger.type) || 'none', seconds: node.data.trigger && node.data.trigger.seconds, paused: trigPaused.checked });
      resetTriggerSchedule(node.id);
      var hint = document.getElementById('nx-insp-trigger-hint-' + node.id);
      if (hint) hint.textContent = triggerLabel(node.data.trigger);
      renderNodes();
      syncNodeTriggerTimers();
      scheduleSave();
    });
    var commentAdd = document.getElementById('nx-comment-add-' + node.id);
    var commentInput = document.getElementById('nx-comment-input-' + node.id);
    if (commentAdd && commentInput) {
      var submitComment = function () {
        if (!addNodeComment(nodeId, commentInput.value)) { showToast('Comment was empty', 'warn'); return; }
        commentInput.value = '';
        renderNodeComments(node);
        showToast('Comment added', 'success');
      };
      commentAdd.addEventListener('click', function (e) { e.stopPropagation(); submitComment(); });
      commentInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); submitComment(); } });
    }
    var tagsField = document.getElementById('nx-insp-tags-' + node.id);
    if (tagsField) tagsField.addEventListener('input', function () {
      if (isNodeReadOnly(node)) { denyNodeReadOnly(node); return; }
      if (!node.data) node.data = {};
      node.data.tags = sanitizeNodeTags(String(tagsField.value || '').split(','));
      renderNodes();
      scheduleSave();
    });
    var sensitiveBox = document.getElementById('nx-insp-sensitive-' + node.id);
    if (sensitiveBox) sensitiveBox.addEventListener('change', function () {
      if (isNodeReadOnly(node)) { sensitiveBox.checked = !!(node.data && node.data.sensitive); denyNodeReadOnly(node); return; }
      if (!node.data) node.data = {};
      node.data.sensitive = !!sensitiveBox.checked;
      renderNodes();
      scheduleSave();
      showToast(node.data.sensitive ? 'Node marked sensitive' : 'Node no longer sensitive', 'info');
    });
    var noteField = document.getElementById('nx-insp-note-' + node.id);
    if (noteField) noteField.addEventListener('input', function () {
      if (isNodeReadOnly(node)) { denyNodeReadOnly(node); return; }
      if (!node.data) node.data = {};
      node.data.note = sanitizeNodeNote(noteField.value);
      renderNodes();
      scheduleSave();
    });
    document.getElementById('nx-btn-duplicate-' + node.id).addEventListener('click', function (e) {
      e.stopPropagation();
      duplicateNode(nodeId);
    });
    document.getElementById('nx-btn-sendcase-' + node.id).addEventListener('click', function (e) {
      e.stopPropagation();
      sendNodeToCase(nodeId);
    });
    document.getElementById('nx-btn-delete-' + node.id).addEventListener('click', function (e) {
      e.stopPropagation();
      e.preventDefault();
      deleteNode(nodeId);
    });
    var inspLabel = document.getElementById('nx-insp-label-' + node.id);
    if (inspLabel) {
      inspLabel.addEventListener('input', function () {
        if (isNodeReadOnly(node)) { denyNodeReadOnly(node); return; }
        if (!node.data) node.data = {};
        node.data.label = inspLabel.value;
        renderNodes();
        updateInspectorTitle();
        scheduleSave();
      });
    }
    var inspInput = document.getElementById('nx-insp-input-' + node.id);
    if (inspInput) {
      inspInput.addEventListener('input', function () {
        if (isNodeReadOnly(node)) { denyNodeReadOnly(node); return; }
        if (!node.data) node.data = {};
        node.data.input = inspInput.value;
        var nodeInputEl = document.getElementById('nx-input-' + node.id);
        if (nodeInputEl) nodeInputEl.value = inspInput.value;
        applyNodeInputToModule(node);
        syncNode(nodeId);
        scheduleInputTrigger(nodeId);
        scheduleSave();
      });
    }
    var inspOutput = document.getElementById('nx-insp-output-' + node.id);
    if (inspOutput) {
      inspOutput.addEventListener('input', function () {
        if (isNodeReadOnly(node)) { denyNodeReadOnly(node); return; }
        if (!node.data) node.data = {};
        node.data.output = inspOutput.value;
        syncNode(nodeId);
        refreshInspectorValues(node);
        scheduleMonitorNode(nodeId);
        scheduleSave();
      });
    }
    var inspOutMap = document.getElementById('nx-insp-outmap-' + node.id);
    if (inspOutMap) {
      inspOutMap.addEventListener('input', function () {
        if (isNodeReadOnly(node)) { denyNodeReadOnly(node); return; }
        if (!node.data) node.data = {};
        node.data.outputMap = sanitizeOutputMap(inspOutMap.value);
        syncNode(nodeId);
        scheduleSave();
      });
    }
    var host = document.getElementById('nx-module-host');
    if (host) {
      if (isNodeReadOnly(node)) { try { host.inert = true; } catch (eLock) {} }
      if (node.tab === 'global-tab') {
        var gAction = node.data && node.data.action ? String(node.data.action) : '';
        var gAvailable = gAction && typeof window[gAction] === 'function';
        host.innerHTML = '<div class="nx-global-node-panel">' +
          '<div class="nx-global-node-icon" aria-hidden="true">' + escHtml((node.data && node.data.toolTitle ? node.data.toolTitle : 'Global').slice(0, 1)) + '</div>' +
          '<div class="nx-global-node-copy"><strong>' + escHtml(nodeDisplayTitle(node)) + '</strong>' +
          '<span>' + (gAvailable ? 'Global Hugin feature · runs in this app without leaving the graph.' : 'This global feature is not available in the current build.') + '</span></div>' +
          '<button type="button" class="nx-btn nx-btn-sm" id="nx-btn-global-open-' + node.id + '"' + (gAvailable ? '' : ' disabled') + '>Open feature</button>' +
          '</div>';
        var gBtn = document.getElementById('nx-btn-global-open-' + node.id);
        if (gBtn) gBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          executeNode(node.id);
        });
        refreshInspectorValues(node);
      } else if (isLogicNode(node)) {
        renderLogicPanel(node, host);
        refreshInspectorValues(node);
      } else if (isTransformNode(node)) {
        renderTransformPanel(node, host);
        refreshInspectorValues(node);
      } else if (isTableNode(node)) {
        renderTablePanel(node, host);
        refreshInspectorValues(node);
      } else if (TABS[node.tab] && TABS[node.tab].extension) {
        renderExtensionPanel(node, host);
        refreshInspectorValues(node);
      } else if (isSubflowNode(node)) {
        renderSubflowPanel(node, host);
        refreshInspectorValues(node);
      } else if (node.tab === 'http-tab') {
        renderHttpPanel(node, host);
        refreshInspectorValues(node);
      } else if (node.tab === 'delay-tab') {
        renderDelayPanel(node, host);
        refreshInspectorValues(node);
      } else if (node.tab === 'batch-tab') {
        renderBatchPanel(node, host);
        refreshInspectorValues(node);
      } else if (node.tab === 'chat-tab') {
        renderCaseChatPanel(node, host);
        refreshInspectorValues(node);
      } else if (node.tab === 'common-tab') {
        renderCommonGroundPanel(node, host);
        refreshInspectorValues(node);
      } else if (node.tab === 'server-tab') {
        renderServerPanel(node, host);
        refreshInspectorValues(node);
      } else {
        mountModuleTab(node.tab, host);
        applySimpleModuleView(host, node);
        var syncFromModule = function (e) {
          var t = e.target;
          if (!t || !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
          if (t.type === 'checkbox' || t.type === 'radio' || t.type === 'file') return;
          var primaryId = PRIMARY_INPUTS[node.tab];
          if (primaryId && t.id !== primaryId) return;
          if (isNodeReadOnly(node)) { denyNodeReadOnly(node); return; }
          if (!node.data) node.data = {};
          node.data.input = t.value;
          scheduleInputTrigger(node.id);
          var nInput = document.getElementById('nx-input-' + node.id);
          if (nInput && nInput.value !== t.value) nInput.value = t.value;
          var iInput = document.getElementById('nx-insp-input-' + node.id);
          if (iInput && iInput.value !== t.value) iInput.value = t.value;
          syncNode(node.id);
          scheduleSave();
        };
        host.addEventListener('input', syncFromModule);
        host.addEventListener('change', syncFromModule);
        applyNodeInputToModule(node);
        if (node.data && node.data.tool) {
          (function (toolCardId, hostEl) {
            setTimeout(function () { revealToolCardInHost(toolCardId, hostEl, true); }, 70);
          })(node.data.tool, host);
        }
        refreshInspectorValues(node);
      }
    }
  }

  function closeInspector() {
    if (!inspector || !inspectorContent || !inspectorEmpty) return;
    unmountModuleTab();
    inspector.classList.remove('nx-inspector-locked');
    inspector.classList.remove('nx-inspector-readonly');
    inspectorNodeId = null;
    inspector.classList.remove('hidden');
    setInspectorCollapsed(true);
    updateInspectorTitle();
    inspectorContent.style.display = 'none';
    inspectorEmpty.style.display = 'flex';
  }

  function setupInspectorEvents() {
    if (!inspector) return;
    var closeBtn = inspector.querySelector('.nx-inspector-close');
    if (closeBtn) closeBtn.addEventListener('click', function () { deselectNode(); });
    var handle = inspector.querySelector('.nx-inspector-handle');
    if (handle) handle.addEventListener('click', function (e) {
      e.stopPropagation();
      var willCollapse = !document.body.classList.contains('nx-inspector-collapsed');
      setInspectorCollapsed(willCollapse);
      if (!willCollapse && selectedNodeId) openInspector(selectedNodeId, true);
    });
    inspectorContent.addEventListener('click', function (e) {
      var btn = e.target.closest('.nx-conn-remove');
      if (!btn) return;
      e.stopPropagation();
      deleteConnection(btn.getAttribute('data-conn-id'));
    });
  }

  /* ---------- Node drag + smart alignment guides ---------- */
  function nodeSize(node) {
    var el = canvas ? canvas.querySelector('.nx-node[data-node-id="' + node.id + '"]') : null;
    return { w: el ? el.offsetWidth : 264, h: el ? el.offsetHeight : 230 };
  }

  function updateGuideElements() {
    if (!canvas) return;
    var guides = canvas.querySelector('.nx-guides');
    if (!guides) return;
    var v = guides.querySelector('.nx-guide-v');
    var h = guides.querySelector('.nx-guide-h');
    if (v) {
      if (dragGuideX != null) {
        v.style.display = 'block';
        v.style.left = dragGuideX + 'px';
      } else {
        v.style.display = 'none';
      }
    }
    if (h) {
      if (dragGuideY != null) {
        h.style.display = 'block';
        h.style.top = dragGuideY + 'px';
      } else {
        h.style.display = 'none';
      }
    }
  }

  function clearAlignmentGuides() {
    dragGuideX = null;
    dragGuideY = null;
    updateGuideElements();
  }

  function applyAlignmentGuides(node) {
    var size = nodeSize(node);
    var threshold = 7 / zoom;
    var bestX = null, bestY = null;
    var bestDistX = threshold, bestDistY = threshold;
    nodes.forEach(function (other) {
      if (other.id === node.id) return;
      var os = nodeSize(other);
      var xPairs = [
        [node.x, other.x],
        [node.x + size.w / 2, other.x + os.w / 2],
        [node.x + size.w, other.x + os.w]
      ];
      xPairs.forEach(function (pair) {
        var d = Math.abs(pair[0] - pair[1]);
        if (d < bestDistX) {
          bestDistX = d;
          bestX = { delta: pair[1] - pair[0], line: pair[1] };
        }
      });
      var yPairs = [
        [node.y, other.y],
        [node.y + size.h / 2, other.y + os.h / 2],
        [node.y + size.h, other.y + os.h]
      ];
      yPairs.forEach(function (pair) {
        var d = Math.abs(pair[0] - pair[1]);
        if (d < bestDistY) {
          bestDistY = d;
          bestY = { delta: pair[1] - pair[0], line: pair[1] };
        }
      });
    });
    if (bestX) {
      node.x += bestX.delta;
      dragGuideX = bestX.line;
    } else {
      dragGuideX = null;
    }
    if (bestY) {
      node.y += bestY.delta;
      dragGuideY = bestY.line;
    } else {
      dragGuideY = null;
    }
    updateGuideElements();
  }

  function startNodeDrag(el, nodeId, clientX, clientY) {
    var dragNode = nodes.find(function (n) { return n.id === nodeId; });
    if (dragNode && isNodeReadOnly(dragNode)) {
      denyNodeReadOnly(dragNode);
      announce('Node is locked');
      return;
    }
    isDraggingNode = true;
    dragNodeId = nodeId;
    dragMoved = false;
    dragStart.x = clientX;
    dragStart.y = clientY;
    dragStart.canvasX = panX;
    dragStart.canvasY = panY;
    var ids = selectedIds();
    if (ids.indexOf(nodeId) < 0) ids = [nodeId];
    dragGroup = ids;
    dragOriginalPositions = {};
    dragGroup.forEach(function (id) {
      var n = nodes.find(function (item) { return item.id === id; });
      if (n) dragOriginalPositions[id] = { x: n.x, y: n.y };
    });
    clearBarDropHighlight();
    window.addEventListener('mousemove', onNodeDragMove);
    window.addEventListener('mouseup', onNodeDragEnd);
  }

  function onNodeDragMove(e) {
    if (!isDraggingNode || dragNodeId === null) return;
    updateBarDropHighlight(e.clientX, e.clientY, dragMoved || Math.abs(e.clientX - dragStart.x) > 5 || Math.abs(e.clientY - dragStart.y) > 5);
    var dx = e.clientX - dragStart.x;
    var dy = e.clientY - dragStart.y;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) dragMoved = true;
    var node = nodes.find(function (n) { return n.id === dragNodeId; });
    if (node) {
      if (dragGroup.length > 1) {
        dragGroup.forEach(function (id) {
          var n = nodes.find(function (item) { return item.id === id; });
          if (n) {
            n.x += dx / zoom;
            n.y += dy / zoom;
          }
        });
        dragStart.x = e.clientX;
        dragStart.y = e.clientY;
        clearAlignmentGuides();
        render();
        return;
      }
      node.x += dx / zoom;
      node.y += dy / zoom;
      dragStart.x = e.clientX;
      dragStart.y = e.clientY;
      if (e.altKey) clearAlignmentGuides();
      else applyAlignmentGuides(node);
      render();
      updateGuideElements();
    }
  }

  function onNodeDragEnd(e) {
    isDraggingNode = false;
    window.removeEventListener('mousemove', onNodeDragMove);
    window.removeEventListener('mouseup', onNodeDragEnd);
    clearBarDropHighlight();
    var droppedBar = dragMoved && dragNodeId ? barUnderPointer(e.clientX, e.clientY) : '';
    if (droppedBar) {
      var pinnedNodeId = dragNodeId;
      Object.keys(dragOriginalPositions).forEach(function (id) {
        var n = nodes.find(function (item) { return item.id === id; });
        if (n && dragOriginalPositions[id]) { n.x = dragOriginalPositions[id].x; n.y = dragOriginalPositions[id].y; }
      });
      dragOriginalPositions = {};
      clearAlignmentGuides();
      render();
      var pinned = pinNodeToBar(pinnedNodeId, droppedBar);
      if (pinned) {
        showToast('Pinned to ' + droppedBar + ' bar', 'success');
        announce('Node pinned as favorite icon on the ' + droppedBar + ' bar');
      } else {
        showToast('Already pinned to ' + droppedBar + ' bar', 'info');
      }
      suppressClick = true;
      setTimeout(function () { suppressClick = false; }, 0);
      dragNodeId = null;
      dragGroup = [];
      dragMoved = false;
      return;
    }
    dragOriginalPositions = {};
    var guideX = dragGuideX, guideY = dragGuideY;
    clearAlignmentGuides();
    if (dragMoved && dragNodeId) {
      if (dragGroup.length > 1) {
        if (snapToGrid && !(e && e.altKey)) {
          var primary = nodes.find(function (item) { return item.id === dragNodeId; });
          if (primary) {
            var snapDx = snapCoord(primary.x) - primary.x;
            var snapDy = snapCoord(primary.y) - primary.y;
            dragGroup.forEach(function (id) {
              var n = nodes.find(function (item) { return item.id === id; });
              if (n) { n.x += snapDx; n.y += snapDy; }
            });
            render();
          }
        }
      } else {
        var movedNode = nodes.find(function (n) { return n.id === dragNodeId; });
        if (movedNode && snapToGrid && !(e && e.altKey)) {
          if (guideX == null) movedNode.x = snapCoord(movedNode.x);
          if (guideY == null) movedNode.y = snapCoord(movedNode.y);
          render();
        }
      }
      suppressClick = true;
      scheduleSave();
      setTimeout(function () { suppressClick = false; }, 0);
    }
    dragNodeId = null;
    dragGroup = [];
    dragMoved = false;
  }

  function startMarqueeSelection(e) {
    var rect = canvasWrap.getBoundingClientRect();
    var startX = e.clientX - rect.left;
    var startY = e.clientY - rect.top;
    var curX = startX, curY = startY;
    marqueeEl = document.createElement('div');
    marqueeEl.className = 'nx-marquee';
    canvasWrap.appendChild(marqueeEl);
    function update() {
      if (!marqueeEl) return;
      var left = Math.min(startX, curX), top = Math.min(startY, curY);
      var w = Math.abs(curX - startX), h = Math.abs(curY - startY);
      marqueeEl.style.left = left + 'px';
      marqueeEl.style.top = top + 'px';
      marqueeEl.style.width = w + 'px';
      marqueeEl.style.height = h + 'px';
    }
    update();
    function move(ev) {
      curX = ev.clientX - rect.left;
      curY = ev.clientY - rect.top;
      update();
    }
    function up() {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
      var mRect = marqueeEl ? marqueeEl.getBoundingClientRect() : null;
      if (marqueeEl && marqueeEl.parentNode) marqueeEl.parentNode.removeChild(marqueeEl);
      marqueeEl = null;
      ignoreNextClick = true;
      setTimeout(function () { ignoreNextClick = false; }, 0);
      if (!mRect) return;
      var ids = [];
      nodes.forEach(function (n) {
        var el = canvas.querySelector('.nx-node[data-node-id="' + n.id + '"]');
        if (!el) return;
        var r = el.getBoundingClientRect();
        if (r.right >= mRect.left && r.left <= mRect.right && r.bottom >= mRect.top && r.top <= mRect.bottom) ids.push(n.id);
      });
      if (ids.length) {
        setMultiSelection(ids, ids[ids.length - 1]);
        renderNodes();
        updateInspectorTitle();
        openInspector(selectedNodeId);
      } else {
        deselectNode();
      }
    }
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  }

  /* ---------- Touch: drag nodes, pan and pinch-zoom ---------- */
  function touchDistance(a, b) {
    var dx = a.clientX - b.clientX, dy = a.clientY - b.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function onTouchStart(e) {
    if (e.touches.length === 2) {
      touchDrag = null;
      touchPan = null;
      var t1 = e.touches[0], t2 = e.touches[1];
      var rect = canvasWrap.getBoundingClientRect();
      var midX = (t1.clientX + t2.clientX) / 2 - rect.left;
      var midY = (t1.clientY + t2.clientY) / 2 - rect.top;
      touchPinch = {
        dist: Math.max(1, touchDistance(t1, t2)),
        zoom: zoom,
        worldX: (midX - panX) / zoom,
        worldY: (midY - panY) / zoom
      };
      e.preventDefault();
      return;
    }
    if (e.touches.length !== 1) return;
    var t = e.touches[0];
    var target = e.target;
    if (target.closest('.nx-inspector, .nx-top-bar, .nx-bottom-bar, .nx-bottom-left, .nx-desktop-bar, .nx-minimap, .nx-add-btn, .nx-facts-card, .nx-context-menu, .nx-cmd-overlay, .nx-help-overlay')) return;
    if (target.closest('input, textarea, select, button:not(.nx-port), .nx-node-delete')) return;
    if (target.closest('.nx-port')) return;
    var nodeEl = target.closest('.nx-node');
    if (nodeEl) {
      var nodeId = nodeEl.getAttribute('data-node-id');
      var ids = selectedIds();
      if (ids.indexOf(nodeId) < 0) {
        selectNode(nodeId);
        ids = [nodeId];
      }
      touchDrag = { nodeId: nodeId, group: ids.slice(), lastX: t.clientX, lastY: t.clientY, moved: false };
      e.preventDefault();
    } else {
      touchPan = { lastX: t.clientX, lastY: t.clientY };
      canvasWrap.classList.add('nx-panning');
      e.preventDefault();
    }
  }

  function onTouchMove(e) {
    if (touchPinch && e.touches.length === 2) {
      var t1 = e.touches[0], t2 = e.touches[1];
      var rect = canvasWrap.getBoundingClientRect();
      var midX = (t1.clientX + t2.clientX) / 2 - rect.left;
      var midY = (t1.clientY + t2.clientY) / 2 - rect.top;
      var dist = Math.max(1, touchDistance(t1, t2));
      zoom = Math.min(2.5, Math.max(0.3, touchPinch.zoom * (dist / touchPinch.dist)));
      panX = midX - touchPinch.worldX * zoom;
      panY = midY - touchPinch.worldY * zoom;
      renderCanvas();
      e.preventDefault();
      return;
    }
    if (touchDrag && e.touches.length === 1) {
      var t = e.touches[0];
      var dx = t.clientX - touchDrag.lastX;
      var dy = t.clientY - touchDrag.lastY;
      if (Math.abs(dx) > 0 || Math.abs(dy) > 0) touchDrag.moved = true;
      touchDrag.group.forEach(function (id) {
        var n = nodes.find(function (item) { return item.id === id; });
        if (n) { n.x += dx / zoom; n.y += dy / zoom; }
      });
      touchDrag.lastX = t.clientX;
      touchDrag.lastY = t.clientY;
      render();
      e.preventDefault();
      return;
    }
    if (touchPan && e.touches.length === 1) {
      var tp = e.touches[0];
      panX += tp.clientX - touchPan.lastX;
      panY += tp.clientY - touchPan.lastY;
      touchPan.lastX = tp.clientX;
      touchPan.lastY = tp.clientY;
      renderCanvas();
      e.preventDefault();
    }
  }

  function onTouchEnd(e) {
    if (touchPinch) {
      if (e.touches.length < 2) {
        touchPinch = null;
        scheduleSave();
      }
      return;
    }
    if (touchDrag) {
      if (touchDrag.moved) {
        var primary = nodes.find(function (n) { return n.id === touchDrag.nodeId; });
        if (primary && snapToGrid) {
          var snapDx = snapCoord(primary.x) - primary.x;
          var snapDy = snapCoord(primary.y) - primary.y;
          touchDrag.group.forEach(function (id) {
            var n = nodes.find(function (item) { return item.id === id; });
            if (n) { n.x += snapDx; n.y += snapDy; }
          });
          render();
        }
        suppressClick = true;
        setTimeout(function () { suppressClick = false; }, 0);
        scheduleSave();
      }
      touchDrag = null;
      return;
    }
    if (touchPan) {
      touchPan = null;
      canvasWrap.classList.remove('nx-panning');
      scheduleSave();
    }
  }

  /* ---------- Canvas pan ---------- */
  function setupCanvasEvents() {
    window.addEventListener('resize', function () { if (typeof scheduleConnectionRedraw === 'function') scheduleConnectionRedraw(); });
    connectionsSvg.addEventListener('click', function (e) {
      var hit = e.target.closest('.nx-connection-hit');
      if (!hit) return;
      e.stopPropagation();
      if (connRewireSuppressClick) { connRewireSuppressClick = false; return; }
      deleteConnection(hit.getAttribute('data-conn-id'));
    });
    connectionsSvg.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      var hit = e.target.closest('.nx-connection-hit');
      if (!hit) return;
      e.stopPropagation();
      e.preventDefault();
      var connId = hit.getAttribute('data-conn-id');
      var conn = connections.find(function (c) { return c.id === connId; });
      if (!conn) return;
      var srcCheck = nodes.find(function (n) { return n.id === conn.fromNode; });
      var dstCheck = nodes.find(function (n) { return n.id === conn.toNode; });
      if ((srcCheck && isNodeReadOnly(srcCheck)) || (dstCheck && isNodeReadOnly(dstCheck))) return;
      var startX = e.clientX, startY = e.clientY, started = false;
      function move(ev) {
        if (started) return;
        if (Math.abs(ev.clientX - startX) <= 5 && Math.abs(ev.clientY - startY) <= 5) return;
        started = true;
        connRewireSuppressClick = true;
        window.removeEventListener('mousemove', move);
        window.removeEventListener('mouseup', up);
        startConnection(conn.fromPort, conn.fromNode, portKind(conn.fromPort), ev.clientX, ev.clientY, { rewireConnId: connId });
      }
      function up() {
        window.removeEventListener('mousemove', move);
        window.removeEventListener('mouseup', up);
        if (!started) connRewireSuppressClick = false;
        else setTimeout(function () { connRewireSuppressClick = false; }, 80);
      }
      window.addEventListener('mousemove', move);
      window.addEventListener('mouseup', up);
    });
    connectionsSvg.addEventListener('contextmenu', function (e) {
      var hit = e.target.closest('.nx-connection-hit');
      if (!hit) return;
      e.preventDefault();
      e.stopPropagation();
      showConnectionMenu(hit.getAttribute('data-conn-id'), e.clientX, e.clientY);
    });
    canvasWrap.addEventListener('mousedown', function (e) {
      if (e.button !== 0 || !sandboxDrawMode) return;
      startSandboxDrawRect(e);
    }, true);
    canvasWrap.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      if (sandboxDrawMode) return;
      if (e.target.closest('.nx-node, .nx-port, .nx-group-frame, .nx-sticky-note, .nx-sandbox-zone, .nx-view-controls, .nx-hint, .nx-minimap, .nx-connection-hit, .nx-connection-label')) return;
      if (e.shiftKey) {
        e.preventDefault();
        startMarqueeSelection(e);
        return;
      }
      isPanning = true;
      dragStart.x = e.clientX;
      dragStart.y = e.clientY;
      dragStart.canvasX = panX;
      dragStart.canvasY = panY;
      canvasWrap.classList.add('nx-panning');
      window.addEventListener('mousemove', onCanvasPanMove);
      window.addEventListener('mouseup', onCanvasPanEnd);
    });
    canvasWrap.addEventListener('touchstart', onTouchStart, { passive: false });
    canvasWrap.addEventListener('touchmove', onTouchMove, { passive: false });
    canvasWrap.addEventListener('touchend', onTouchEnd, { passive: false });
    canvasWrap.addEventListener('touchcancel', onTouchEnd, { passive: false });
    canvasWrap.addEventListener('wheel', function (e) {
      e.preventDefault();
      var zoomSpeed = 0.001;
      var newZoom = Math.min(Math.max(zoom - e.deltaY * zoomSpeed, 0.3), 2.5);
      if (newZoom === zoom) return;
      var rect = canvasWrap.getBoundingClientRect();
      var mx = e.clientX - rect.left;
      var my = e.clientY - rect.top;
      var worldXBefore = (mx - panX) / zoom;
      var worldYBefore = (my - panY) / zoom;
      zoom = newZoom;
      panX = mx - worldXBefore * zoom;
      panY = my - worldYBefore * zoom;
      renderCanvas();
      scheduleSave();
    }, { passive: false });
  }

  function onCanvasPanMove(e) {
    if (!isPanning) return;
    panX = dragStart.canvasX + (e.clientX - dragStart.x);
    panY = dragStart.canvasY + (e.clientY - dragStart.y);
    renderCanvas();
  }

  function onCanvasPanEnd() {
    isPanning = false;
    canvasWrap.classList.remove('nx-panning');
    window.removeEventListener('mousemove', onCanvasPanMove);
    window.removeEventListener('mouseup', onCanvasPanEnd);
    scheduleSave();
  }

  /* ---------- Viewport controls ---------- */
  function setZoom(newZoom) {
    var rect = canvasWrap.getBoundingClientRect();
    var mx = rect.width / 2;
    var my = rect.height / 2;
    var worldXBefore = (mx - panX) / zoom;
    var worldYBefore = (my - panY) / zoom;
    zoom = newZoom;
    panX = mx - worldXBefore * zoom;
    panY = my - worldYBefore * zoom;
    renderCanvas();
  }

  function fitView() {
    if (!canvasWrap) return;
    if (!nodes.length) {
      resetView();
      return;
    }
    renderNodes();
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    nodes.forEach(function (n) {
      var el = canvas.querySelector('.nx-node[data-node-id="' + n.id + '"]');
      var w = el ? el.offsetWidth : 260;
      var h = el ? el.offsetHeight : 240;
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + w);
      maxY = Math.max(maxY, n.y + h);
    });
    var rect = canvasWrap.getBoundingClientRect();
    var visibleW = rect.width - (inspector && !inspector.classList.contains('hidden') ? inspector.offsetWidth : 0);
    var pad = 90;
    var bw = Math.max(1, maxX - minX);
    var bh = Math.max(1, maxY - minY);
    zoom = Math.min(1.25, Math.max(0.35, Math.min((visibleW - pad * 2) / bw, (rect.height - pad * 2) / bh)));
    panX = (visibleW - bw * zoom) / 2 - minX * zoom;
    panY = (rect.height - bh * zoom) / 2 - minY * zoom;
    renderCanvas();
    scheduleSave();
  }

  function resetView() {
    zoom = 1;
    panX = 0;
    panY = 0;
    renderCanvas();
    scheduleSave();
  }

  function autoLayout(mode) {
    if (!graphWriteAllowed('auto arrange nodes')) return;
    if (!nodes.length) return;
    if (mode === 'grid') {
      var cols = Math.max(1, Math.ceil(Math.sqrt(nodes.length)));
      nodes.forEach(function (n, i) {
        n.x = 40 + (i % cols) * 330;
        n.y = 90 + Math.floor(i / cols) * 280;
      });
      render();
      fitView();
      scheduleSave();
      showToast('Nodes arranged in a compact grid', 'info');
      announce('Nodes arranged in grid layout');
      return;
    }
    var outgoing = {}, indeg = {}, layer = {}, processed = {};
    nodes.forEach(function (n) { outgoing[n.id] = []; indeg[n.id] = 0; layer[n.id] = 0; });
    connections.forEach(function (c) {
      var src = portKind(c.fromPort) === 'output' ? c.fromNode : c.toNode;
      var dst = portKind(c.fromPort) === 'output' ? c.toNode : c.fromNode;
      if (!outgoing[src] || !outgoing[dst]) return;
      if (outgoing[src].indexOf(dst) < 0) {
        outgoing[src].push(dst);
        indeg[dst] += 1;
      }
    });
    var queue = nodes.filter(function (n) { return indeg[n.id] === 0; }).map(function (n) { return n.id; });
    while (queue.length) {
      var id = queue.shift();
      processed[id] = true;
      outgoing[id].forEach(function (to) {
        layer[to] = Math.max(layer[to] || 0, (layer[id] || 0) + 1);
        indeg[to] -= 1;
        if (indeg[to] === 0) queue.push(to);
      });
    }
    var maxLayer = 0;
    nodes.forEach(function (n) { if (processed[n.id]) maxLayer = Math.max(maxLayer, layer[n.id]); });
    nodes.forEach(function (n) { if (!processed[n.id]) layer[n.id] = maxLayer + 1; });
    var groups = {};
    nodes.forEach(function (n) {
      var key = layer[n.id] || 0;
      (groups[key] = groups[key] || []).push(n);
    });
    if (mode === 'radial') {
      var cx = 760, cy = 460;
      Object.keys(groups).sort(function (a, b) { return parseInt(a, 10) - parseInt(b, 10); }).forEach(function (key) {
        var ring = parseInt(key, 10) || 0;
        var col = groups[key];
        var radius = ring === 0 ? 0 : 180 + ring * 260;
        col.forEach(function (n, idx) {
          var angle = ring === 0 ? 0 : (Math.PI * 2 * idx / Math.max(1, col.length)) - Math.PI / 2;
          n.x = Math.round(cx + Math.cos(angle) * radius - 132);
          n.y = Math.round(cy + Math.sin(angle) * radius - 100);
        });
      });
      render();
      fitView();
      scheduleSave();
      showToast('Nodes arranged in a radial layout', 'info');
      announce('Nodes arranged in radial layout');
      return;
    }
    var xCursor = 40;
    Object.keys(groups).sort(function (a, b) { return parseInt(a, 10) - parseInt(b, 10); }).forEach(function (key) {
      var col = groups[key].sort(function (a, b) { return a.y - b.y || a.x - b.x; });
      var rowsPerCol = Math.min(3, Math.max(1, Math.ceil(Math.sqrt(col.length))));
      var subCols = Math.ceil(col.length / rowsPerCol);
      col.forEach(function (n, idx) {
        var subCol = Math.floor(idx / rowsPerCol);
        var row = idx % rowsPerCol;
        n.x = xCursor + subCol * 340;
        n.y = 90 + row * 290;
      });
      xCursor += subCols * 340 + 50;
    });
    render();
    fitView();
    scheduleSave();
    announce('Nodes arranged automatically');
  }

  function duplicateNode(nodeId) {
    if (!graphWriteAllowed('duplicate nodes')) return;
    var source = nodes.find(function (n) { return n.id === nodeId; });
    if (!source) return;
    var copy = addNode(source.tab, source.x + 40, source.y + 40);
    if (!copy) return;
    copy.data = {
      input: source.data && source.data.input != null ? source.data.input : '',
      output: source.data && source.data.output != null ? source.data.output : '',
      label: source.data && source.data.label != null ? source.data.label : '',
      tool: source.data && source.data.tool != null ? String(source.data.tool) : '',
      toolTitle: source.data && source.data.toolTitle != null ? String(source.data.toolTitle) : '',
      action: source.data && source.data.action != null ? String(source.data.action) : '',
      lastRun: source.data && source.data.lastRun != null ? source.data.lastRun : '',
      runs: JSON.parse(JSON.stringify(sanitizeNodeRuns(source.data && source.data.runs))),
      tags: sanitizeNodeTags(source.data && source.data.tags),
      note: sanitizeNodeNote(source.data && source.data.note),
      bypassed: !!(source.data && source.data.bypassed),
      trigger: sanitizeNodeTrigger(source.data && source.data.trigger),
      pinnedOutput: sanitizeNodePinned(source.data && source.data.pinnedOutput),
      comments: JSON.parse(JSON.stringify(sanitizeNodeComments(source.data && source.data.comments))),
      locked: false,
      lockedBy: '',
      logic: sanitizeNodeLogic(source.tab, source.data && source.data.logic),
      branch: sanitizeNodeBranch(source.data && source.data.branch),
      subflowId: sanitizeSubflowId(source.data && source.data.subflowId),
          subflowVersion: sanitizeSubflowVersion(source.data && source.data.subflowVersion),
          transform: sanitizeNodeTransform(source.tab, source.data && source.data.transform),
          outputMap: sanitizeOutputMap(source.data && source.data.outputMap),
          table: sanitizeNodeTable(source.data && source.data.table),
          sensitive: sanitizeSensitiveFlag(source.data && source.data.sensitive),
          http: sanitizeHttpConfig(source.data && source.data.http),
          delaySeconds: sanitizeDelaySeconds(source.data && source.data.delaySeconds),
          chatCaseId: source.data && source.data.chatCaseId ? String(source.data.chatCaseId) : '',
          httpStatus: source.data && source.data.httpStatus ? Number(source.data.httpStatus) || 0 : 0,
          httpStatusText: source.data && source.data.httpStatusText ? String(source.data.httpStatusText) : '',
          httpFetchedAt: source.data && source.data.httpFetchedAt ? String(source.data.httpFetchedAt) : '',
          batch: sanitizeBatchConfig(source.data && source.data.batch),
          breakpoint: !!(source.data && source.data.breakpoint)
    };
    setSingleSelection(copy.id);
    render();
    openInspector(copy.id, true);
    scheduleSave();
  }

  function resetGraph() {
    if (!graphWriteAllowed('reset the graph')) return;
    hideContextMenu();
    hideCommandPalette();
    focusFilter = null;
    closeLineageView();
    setSingleSelection(null);
    closeInspector();
    createLocalBackup('Before graph reset', true);
    try { localStorage.removeItem(GRAPH_KEY); } catch (e) {}
    buildDefaultGraph();
    zoom = 1;
    panX = 0;
    panY = 0;
    render();
    scheduleSave();
    showToast('Graph reset to start nodes', 'info');
    announce('Graph reset to start nodes');
  }

  function setupViewControls() {
    var zoomIn = document.querySelector('.nx-app .nx-zoom-in');
    var zoomOut = document.querySelector('.nx-app .nx-zoom-out');
    var fit = document.querySelector('.nx-app .nx-fit-view');
    var reset = document.querySelector('.nx-app .nx-reset-graph');
    var arrange = document.querySelector('.nx-app .nx-arrange');
    var undoBtn = document.querySelector('.nx-app .nx-undo');
    var redoBtn = document.querySelector('.nx-app .nx-redo');
    var runBtn = document.querySelector('.nx-app .nx-run-workflow');
    var helpBtn = document.querySelector('.nx-app .nx-help');
    var toolsBtn = document.querySelector('.nx-app .nx-tools-btn');
    var globalBtn = document.querySelector('.nx-app .nx-global-btn');
    if (zoomIn) zoomIn.addEventListener('click', function (e) { e.stopPropagation(); setZoom(Math.min(2.5, zoom * 1.18)); scheduleSave(); });
    if (zoomOut) zoomOut.addEventListener('click', function (e) { e.stopPropagation(); setZoom(Math.max(0.3, zoom / 1.18)); scheduleSave(); });
    if (fit) fit.addEventListener('click', function (e) { e.stopPropagation(); fitView(); });
    if (arrange) arrange.addEventListener('click', function (e) { e.stopPropagation(); autoLayout(); });
    if (undoBtn) undoBtn.addEventListener('click', function (e) { e.stopPropagation(); undoGraph(); });
    if (redoBtn) redoBtn.addEventListener('click', function (e) { e.stopPropagation(); redoGraph(); });
    if (runBtn) runBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (pipelineRunning) cancelWorkflow();
      else runWorkflow(null);
    });
    if (helpBtn) helpBtn.addEventListener('click', function (e) { e.stopPropagation(); openHelp(); });
    if (toolsBtn) toolsBtn.addEventListener('click', function (e) { e.stopPropagation(); openCommandPalette(); });
    if (globalBtn) globalBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (globalMenuEl) hideGlobalMenu();
      else openGlobalMenu();
    });
    if (reset) reset.addEventListener('click', function (e) {
      e.stopPropagation();
      resetGraph();
    });
    updateHistoryButtons();
    updateRunButton();
    var themeToggle = document.querySelector('.nx-app .nx-theme-toggle');
    function updateThemeToggle() {
      if (!themeToggle) return;
      var isLight = document.body.classList.contains('light-theme') || document.documentElement.classList.contains('light-theme');
      var label = isLight ? 'Switch to dark theme' : 'Switch to light theme';
      themeToggle.setAttribute('aria-label', label);
      themeToggle.setAttribute('title', label);
      themeToggle.setAttribute('data-tip', label);
      themeToggle.setAttribute('aria-pressed', String(!isLight));
      themeToggle.setAttribute('data-theme-state', isLight ? 'light' : 'dark');
    }
    var fsBtn = document.querySelector('.nx-app .nx-fullscreen-btn');
    function updateFullscreenToggle() {
      if (!fsBtn) return;
      var on = false;
      try { on = !!(window.odFullscreenIsActive && window.odFullscreenIsActive()); } catch (eFs) {}
      if (!on) on = document.body.classList.contains('od-fullscreen') || document.documentElement.classList.contains('od-fullscreen');
      var label = on ? 'Exit fullscreen (Esc)' : 'Enter fullscreen (Ctrl+Shift+F)';
      fsBtn.classList.toggle('active', on);
      fsBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      fsBtn.setAttribute('aria-label', label);
      fsBtn.setAttribute('title', label);
      fsBtn.setAttribute('data-tip', label);
    }
    if (fsBtn) {
      fsBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (typeof window.odFullscreenToggle === 'function') { try { window.odFullscreenToggle(); } catch (errFs) {} }
        else {
          var on = document.body.classList.toggle('od-fullscreen');
          document.documentElement.classList.toggle('od-fullscreen', on);
        }
        setTimeout(function () { updateFullscreenToggle(); updateSessionChip(); }, 80);
        setTimeout(function () { updateFullscreenToggle(); updateSessionChip(); }, 280);
      });
      updateFullscreenToggle();
      document.addEventListener('fullscreenchange', function () { updateFullscreenToggle(); updateSessionChip(); });
      document.addEventListener('webkitfullscreenchange', function () { updateFullscreenToggle(); updateSessionChip(); });
    }
    if (themeToggle) {
      themeToggle.addEventListener('click', function (e) {
        e.stopPropagation();
        if (typeof window.odThemeToggle === 'function') {
          try { window.odThemeToggle(); } catch (err) {}
        } else {
          var isLight = document.body.classList.contains('light-theme') || document.documentElement.classList.contains('light-theme');
          var nextLight = !isLight;
          document.body.classList.toggle('light-theme', nextLight);
          document.documentElement.classList.toggle('light-theme', nextLight);
          try { localStorage.setItem('hugin_theme_v2', nextLight ? 'light' : 'dark'); localStorage.setItem('dork_engine_theme', nextLight ? 'light' : 'dark'); } catch (err) {}
        }
        updateThemeToggle();
      });
      updateThemeToggle();
      if (window.MutationObserver) {
        var observer = new MutationObserver(function () { updateThemeToggle(); updateFullscreenToggle(); updateSessionChip(); });
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      }
    } else if (window.MutationObserver) {
      var fsObserver = new MutationObserver(updateFullscreenToggle);
      fsObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
      fsObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }
  }

  function setupKeyboard() {
    document.addEventListener('keydown', function (e) {
      var t = e.target;
      var tag = t && t.tagName ? t.tagName.toLowerCase() : '';
      var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || (t && t.isContentEditable);
      if (e.key === 'Escape') {
        if (sandboxDrawMode) { cancelSandboxDrawMode(); return; }
        if (graphSyncPanelEl) { closeGraphSyncPanel(); return; }
        if (extensionManagerEl) { closeExtensionManager(); return; }
        if (globalSearchEl) { closeGlobalSearch(); return; }
        if (backupPanelEl) { closeBackupPanel(); return; }
        if (runTimelineEl) { closeRunTimelinePanel(); return; }
        if (document.getElementById('nx-privacy-overlay')) { closePrivacyPanel(); return; }
        if (document.getElementById('nx-subflow-graph-overlay')) { closeSubflowGraphDialog(); return; }
        if (subflowDialogEl) { closeSubflowDialog(); return; }
        if (triggerPanelEl) { closeTriggerDashboard(); return; }
        if (dryRunPanelEl) { closeDryRunPanel(); return; }
        if (healthPanelEl) { closeGraphHealthPanel(); return; }
        if (variantDialogEl) { closeVariantDialog(); return; }
        if (checkpointDialogEl) { closeCheckpointDialog(); return; }
        if (lineagePanelEl) { closeLineageView(); return; }
        if (outputInspectorEl) { closeOutputInspector(); return; }
        if (workflowRunPanelEl) { closeWorkflowRunPanel(); return; }
        if (desktopMenuEl) { hideDesktopMenu(); return; }
        if (profileMenuEl) { hideProfileMenu(); return; }
        if (globalMenuEl) { hideGlobalMenu(); return; }
        if (helpOverlayEl) { hideHelp(); return; }
        if (nodeFinderEl) { hideNodeFinder(); return; }
        if (commandPaletteEl) { hideCommandPalette(); return; }
        if (contextMenuEl) { hideContextMenu(); return; }
        if (keyboardConnectFrom) { clearKeyboardConnect(); announce('Connection cancelled'); return; }
        if (pipelineRunning) { cancelWorkflow(); return; }
        if (!typing && selectedIds().length) deselectNode();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        if (typeof window.odPalClose === 'function') {
          try { window.odPalClose(); } catch (err) {}
        }
        openCommandPalette();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.altKey && (e.key === 'f' || e.key === 'F')) {
        e.preventDefault();
        openGlobalSearch();
        return;
      }
      if (typing) return;
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'f' || e.key === 'F')) {
        e.preventDefault();
        openNodeFinder();
        return;
      }
      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        if (typeof window.odShortcutsClose === 'function') {
          try { window.odShortcutsClose(); } catch (err) {}
        }
        openHelp();
        return;
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey && /^[1-9]$/.test(e.key)) {
        var deskIdx = parseInt(e.key, 10) - 1;
        if (desktops[deskIdx]) {
          e.preventDefault();
          switchDesktop(desktops[deskIdx].id);
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        undoGraph();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && ((e.key === 'y' || e.key === 'Y') || (e.shiftKey && (e.key === 'z' || e.key === 'Z')))) {
        e.preventDefault();
        redoGraph();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'c' || e.key === 'C')) {
        e.preventDefault();
        copySelection();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'v' || e.key === 'V')) {
        e.preventDefault();
        pasteSelection();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'd' || e.key === 'D') && selectedIds().length) {
        e.preventDefault();
        duplicateSelection();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'g' || e.key === 'G') && selectedIds().length >= 2) {
        e.preventDefault();
        groupSelected();
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIds().length) {
        e.preventDefault();
        deleteSelectedNodes();
        return;
      }
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') && selectedIds().length) {
        e.preventDefault();
        var nudge = e.shiftKey ? 1 : 10;
        var ndx = e.key === 'ArrowLeft' ? -nudge : e.key === 'ArrowRight' ? nudge : 0;
        var ndy = e.key === 'ArrowUp' ? -nudge : e.key === 'ArrowDown' ? nudge : 0;
        selectedIds().forEach(function (id) {
          var n = nodes.find(function (item) { return item.id === id; });
          if (n) { n.x += ndx; n.y += ndy; }
        });
        render();
        scheduleSave();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'Enter' && selectedNodeId) {
        e.preventDefault();
        runWorkflow(selectedNodeId);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && selectedNodeId) {
        e.preventDefault();
        executeNode(selectedNodeId);
        return;
      }
      if (e.key === 'f' || e.key === 'F') { fitView(); return; }
      if (e.key === 'r' || e.key === 'R') { resetView(); return; }
      if (e.key === 'a' || e.key === 'A') { autoLayout(); return; }
      if (e.key === '+' || e.key === '=') { setZoom(Math.min(2.5, zoom * 1.18)); scheduleSave(); return; }
      if (e.key === '-') { setZoom(Math.max(0.3, zoom / 1.18)); scheduleSave(); return; }
    });
  }

  /* ---------- Connections ---------- */
  function startConnection(port, nodeId, portType, clientX, clientY, options) {
    drawingConnection = true;
    drawFrom = { nodeId: nodeId, port: portType };
    var rewireConnId = options && options.rewireConnId ? String(options.rewireConnId) : '';
    hoveredPort = null;
    var rawTarget = null;
    render();
    window.addEventListener('mousemove', onDrawMove);
    window.addEventListener('mouseup', onDrawEnd);
    function clearConnectionTargets() {
      document.querySelectorAll('.nx-port.drop-target, .nx-port.invalid-target').forEach(function (p) {
        p.classList.remove('drop-target', 'invalid-target');
      });
      document.querySelectorAll('.nx-node.nx-conn-target, .nx-node.nx-invalid-target').forEach(function (n) {
        n.classList.remove('nx-conn-target', 'nx-invalid-target');
      });
    }
    function onDrawMove(ev) {
      hoveredPort = null;
      rawTarget = null;
      var rect = canvasWrap.getBoundingClientRect();
      var wx = (ev.clientX - rect.left - panX) / zoom;
      var wy = (ev.clientY - rect.top - panY) / zoom;
      drawConnectionLine(drawFrom.nodeId, drawFrom.port, wx, wy);
      /* Exact port hit first — any port type is captured so invalid drops can warn. */
      nodes.forEach(function (n) {
        if (rawTarget) return;
        var nodeElP = canvas ? canvas.querySelector('.nx-node[data-node-id="' + n.id + '"]') : null;
        if (!nodeElP) return;
        nodeElP.querySelectorAll('.nx-port').forEach(function (el) {
          if (rawTarget) return;
          var br = el.getBoundingClientRect();
          if (ev.clientX >= br.left && ev.clientX <= br.right &&
              ev.clientY >= br.top && ev.clientY <= br.bottom) {
            var targetPort = el.getAttribute('data-port') || 'input';
            var same = n.id === drawFrom.nodeId;
            var fromKind = portKind(drawFrom.port);
            var toKind = portKind(targetPort);
            var compatible = !same && ((fromKind === 'output' && toKind === 'input') || (fromKind === 'input' && toKind === 'output'));
            rawTarget = { nodeId: n.id, port: targetPort, compatible: compatible, sameNode: same, viaNode: false };
            if (compatible) hoveredPort = { nodeId: n.id, port: targetPort, type: targetPort };
          }
        });
      });
      /* Dropping on a node card itself connects to its opposite port. */
      if (!rawTarget) {
        nodes.forEach(function (n) {
          if (rawTarget) return;
          var nodeEl = canvas ? canvas.querySelector('.nx-node[data-node-id="' + n.id + '"]') : null;
          if (!nodeEl) return;
          var nr = nodeEl.getBoundingClientRect();
          if (ev.clientX >= nr.left && ev.clientX <= nr.right && ev.clientY >= nr.top && ev.clientY <= nr.bottom) {
            var sameNode = n.id === drawFrom.nodeId;
            var oppositeKind = portKind(drawFrom.port) === 'output' ? 'input' : 'output';
            var targetPort2 = oppositeKind;
            if (!sameNode) {
              var sourceNode = nodes.find(function (x) { return x.id === drawFrom.nodeId; });
              var sourceLabel = sourceNode ? nodePortLabel(sourceNode, portKind(drawFrom.port), drawFrom.port).toLowerCase() : '';
              var targetOpts = nodePortOptions(n);
              var matchIdx = -1;
              if (sourceLabel) {
                for (var oi = 0; oi < targetOpts.length; oi++) {
                  if (String(targetOpts[oi]).toLowerCase() === sourceLabel) { matchIdx = oi; break; }
                }
              }
              if (matchIdx > 0) targetPort2 = portKeyFor(oppositeKind, matchIdx);
            }
            rawTarget = { nodeId: n.id, port: targetPort2, compatible: !sameNode, sameNode: sameNode, viaNode: true };
            if (!sameNode) hoveredPort = { nodeId: n.id, port: targetPort2, type: targetPort2 };
          }
        });
      }
      clearConnectionTargets();
      if (rawTarget) {
        if (rawTarget.viaNode) {
          var nodeEl2 = canvas ? canvas.querySelector('.nx-node[data-node-id="' + rawTarget.nodeId + '"]') : null;
          if (nodeEl2) nodeEl2.classList.add(rawTarget.compatible ? 'nx-conn-target' : 'nx-invalid-target');
        }
        var targetEl = document.getElementById(portElId(rawTarget.port, rawTarget.nodeId));
        if (targetEl) targetEl.classList.add(rawTarget.compatible ? 'drop-target' : 'invalid-target');
      }
      render();
    }
    function onDrawEnd(ev) {
      window.removeEventListener('mousemove', onDrawMove);
      window.removeEventListener('mouseup', onDrawEnd);
      clearConnectionTargets();
      if (rawTarget) {
        if (rawTarget.sameNode) {
          showConnectionError('A node cannot connect to itself');
        } else if (!rawTarget.compatible) {
          showConnectionError('Connect an output port to an input port');
        } else if (rewireConnId) {
          rewireConnection(rewireConnId, drawFrom.nodeId, drawFrom.port, rawTarget.nodeId, rawTarget.port);
        } else {
          addConnection(drawFrom.nodeId, drawFrom.port, rawTarget.nodeId, rawTarget.port);
        }
      }
      drawingConnection = false;
      drawFrom = null;
      hoveredPort = null;
      rawTarget = null;
      render();
    }
  }

  function portElId(type, nodeId) {
    var kind = portKind(type);
    var idx = portIndex(type);
    return 'nx-port-' + (kind === 'output' ? 'out' : 'in') + '-' + nodeId + (idx > 0 ? '-' + idx : '');
  }

  function drawConnectionLine(fromNodeId, fromPort, toX, toY) {
    if (!connectionsSvg) return;
    var fromNode = nodes.find(function (n) { return n.id === fromNodeId; });
    if (!fromNode) return;
    var fromPortEl = document.getElementById(portElId(fromPort, fromNodeId));
    if (!fromPortEl) return;
    var br = fromPortEl.getBoundingClientRect();
    var cr = canvasWrap.getBoundingClientRect();
    var sx = (br.left + br.width / 2 - cr.left - panX) / zoom;
    var sy = (br.top + br.height / 2 - cr.top - panY) / zoom;
    var line = connectionsSvg.querySelector('.nx-connection-drawing');
    if (!line) {
      line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      line.setAttribute('class', 'nx-connection-drawing');
      connectionsSvg.appendChild(line);
    }
    line.setAttribute('d', 'M ' + sx + ' ' + sy + ' Q ' + (sx + 80) + ' ' + sy + ' ' + toX + ' ' + toY);
    var lineColor = (TABS[fromNode.tab] && TABS[fromNode.tab].color) || '#64748b';
    var targetColor = lineColor;
    if (hoveredPort && hoveredPort.nodeId) {
      var targetNode = nodes.find(function (n) { return n.id === hoveredPort.nodeId; });
      if (targetNode && TABS[targetNode.tab] && TABS[targetNode.tab].color) targetColor = TABS[targetNode.tab].color;
    }
    var drawGrad = connectionsSvg.querySelector('#nx-conn-draw-grad');
    if (!drawGrad) {
      var drawGradDefs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      drawGrad = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
      drawGrad.setAttribute('id', 'nx-conn-draw-grad');
      drawGrad.setAttribute('gradientUnits', 'userSpaceOnUse');
      var drawStopA = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
      drawStopA.setAttribute('offset', '0');
      var drawStopB = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
      drawStopB.setAttribute('offset', '1');
      drawGrad.appendChild(drawStopA);
      drawGrad.appendChild(drawStopB);
      drawGradDefs.appendChild(drawGrad);
      connectionsSvg.appendChild(drawGradDefs);
    }
    drawGrad.setAttribute('x1', String(sx));
    drawGrad.setAttribute('y1', String(sy));
    drawGrad.setAttribute('x2', String(toX));
    drawGrad.setAttribute('y2', String(toY));
    var drawStops = drawGrad.querySelectorAll('stop');
    if (drawStops[0]) drawStops[0].setAttribute('stop-color', lineColor);
    if (drawStops[1]) drawStops[1].setAttribute('stop-color', targetColor);
    line.style.stroke = 'url(#nx-conn-draw-grad)';
  }

  function renderConnections() {
    if (!connectionsSvg) return;
    connectionsSvg.innerHTML = '';
    var gradDefs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    connectionsSvg.appendChild(gradDefs);
    var gradSeq = 0;
    connections.forEach(function (conn) {
      var fromNode = nodes.find(function (n) { return n.id === conn.fromNode; });
      var toNode = nodes.find(function (n) { return n.id === conn.toNode; });
      if (!fromNode || !toNode) return;
      if (isNodeHiddenByGroup(fromNode) || isNodeHiddenByGroup(toNode)) return;
      var fromPortEl = document.getElementById(portElId(conn.fromPort, fromNode.id));
      var toPortEl = document.getElementById(portElId(conn.toPort, toNode.id));
      if (!fromPortEl || !toPortEl) return;
      var cr = canvasWrap.getBoundingClientRect();
      var fromRect = fromPortEl.getBoundingClientRect();
      var toRect = toPortEl.getBoundingClientRect();
      var sx = (fromRect.left + fromRect.width / 2 - cr.left - panX) / zoom;
      var sy = (fromRect.top + fromRect.height / 2 - cr.top - panY) / zoom;
      var tx = (toRect.left + toRect.width / 2 - cr.left - panX) / zoom;
      var ty = (toRect.top + toRect.height / 2 - cr.top - panY) / zoom;
      var cpOff = Math.max(55, Math.min(180, Math.abs(tx - sx) * 0.5));
      var cp1x = sx + cpOff, cp1y = sy;
      var cp2x = tx - cpOff, cp2y = ty;
      var d = 'M ' + sx + ' ' + sy + ' C ' + cp1x + ' ' + sy + ' ' + cp2x + ' ' + ty + ' ' + tx + ' ' + ty;
      var srcNode = portKind(conn.fromPort) === 'output' ? fromNode : toNode;
      var dstNode = portKind(conn.fromPort) === 'output' ? toNode : fromNode;
      var crossesSandbox = isNodeInSandboxZone(srcNode) !== isNodeInSandboxZone(dstNode);
      var fromColor = (TABS[fromNode.tab] && TABS[fromNode.tab].color) || '#64748b';
      var toColor = (TABS[toNode.tab] && TABS[toNode.tab].color) || fromColor;
      var outText = srcNode.data && srcNode.data.output != null ? String(srcNode.data.output).trim() : '';
      if (srcNode.data && isNodeInSandboxZone(srcNode) && srcNode.data.sandboxPreview != null) outText = String(srcNode.data.sandboxPreview).trim();
      var gradId = 'nx-conn-grad-' + gradSeq;
      gradSeq++;
      var grad = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
      grad.setAttribute('id', gradId);
      grad.setAttribute('gradientUnits', 'userSpaceOnUse');
      grad.setAttribute('x1', String(sx));
      grad.setAttribute('y1', String(sy));
      grad.setAttribute('x2', String(tx));
      grad.setAttribute('y2', String(ty));
      var stopFrom = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
      stopFrom.setAttribute('offset', '0');
      stopFrom.setAttribute('stop-color', fromColor);
      var stopTo = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
      stopTo.setAttribute('offset', '1');
      stopTo.setAttribute('stop-color', toColor);
      grad.appendChild(stopFrom);
      grad.appendChild(stopTo);
      gradDefs.appendChild(grad);
      var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('class', 'nx-connection connected' + (crossesSandbox ? ' nx-sandbox-boundary' : ''));
      path.setAttribute('data-conn-id', conn.id);
      path.setAttribute('d', d);
      path.style.stroke = 'url(#' + gradId + ')';
      path.style.setProperty('--nx-conn-color', fromColor);
      connectionsSvg.appendChild(path);
      var angle = Math.atan2(ty - sy, tx - sx);
      var arrowLen = 8;
      var arrowBack = 13;
      var ax = tx - arrowBack * Math.cos(angle);
      var ay = ty - arrowBack * Math.sin(angle);
      var arrow = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      arrow.setAttribute('class', 'nx-connection-arrow' + (crossesSandbox ? ' nx-sandbox-boundary' : ''));
      arrow.setAttribute('data-conn-id', conn.id);
      arrow.setAttribute('d', 'M ' + (ax - arrowLen * Math.cos(angle) + arrowLen/2 * Math.sin(angle)) + ' ' + (ay - arrowLen * Math.sin(angle) - arrowLen/2 * Math.cos(angle)) + ' L ' + ax + ' ' + ay + ' L ' + (ax - arrowLen * Math.cos(angle) - arrowLen/2 * Math.sin(angle)) + ' ' + (ay - arrowLen * Math.sin(angle) + arrowLen/2 * Math.cos(angle)) + ' Z');
      arrow.style.fill = toColor;
      arrow.style.setProperty('--nx-conn-color', toColor);
      connectionsSvg.appendChild(arrow);
      var edgeLabel = conn.label ? sanitizeConnLabel(conn.label) : (outText ? outText.replace(/\s+/g, ' ').slice(0, 30) : '');
      if (edgeLabel && nodes.length <= 120 && zoom >= 0.45) {
        var labelText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        labelText.setAttribute('class', 'nx-connection-label' + (conn.label ? ' custom' : ''));
        labelText.setAttribute('data-conn-id', conn.id);
        labelText.setAttribute('x', String((sx + tx) / 2));
        labelText.setAttribute('y', String((sy + ty) / 2 - 8));
        labelText.setAttribute('text-anchor', 'middle');
        labelText.textContent = edgeLabel + (outText && !conn.label && outText.length > 30 ? '…' : '');
        connectionsSvg.appendChild(labelText);
      }
      if (!(nodes.length > 120 || zoom < 0.45)) {
        var hit = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        hit.setAttribute('class', 'nx-connection-hit');
        hit.setAttribute('d', d);
        hit.setAttribute('data-conn-id', conn.id);
        var title = document.createElementNS('http://www.w3.org/2000/svg', 'title');
        title.textContent = (crossesSandbox ? 'Crosses sandbox boundary · ' : '') + (conn.label ? conn.label + ' · ' : '') + (outText ? 'Value: ' + outText.slice(0, 160) + (outText.length > 160 ? '…' : '') + ' click to disconnect' : 'Click to disconnect');
        hit.appendChild(title);
        connectionsSvg.appendChild(hit);
      }
    });
    if (drawingConnection && drawFrom) {
      drawConnectionLine(drawFrom.nodeId, drawFrom.port, 0, 0);
    }
    if (typeof applyFocusAndLineageClasses === 'function') applyFocusAndLineageClasses();
  }

  function rebuildLinks() {
    nodes.forEach(function (n) { n.inputs = []; n.outputs = []; });
    connections.forEach(function (c) {
      var fromNode = nodes.find(function (n) { return n.id === c.fromNode; });
      var toNode = nodes.find(function (n) { return n.id === c.toNode; });
      if (!fromNode || !toNode) return;
      if (portKind(c.fromPort) === 'output') {
        fromNode.outputs.push({ port: c.fromPort, to: c.toNode, toPort: c.toPort });
        toNode.inputs.push({ port: c.toPort, from: c.fromNode, fromPort: c.fromPort });
      } else {
        fromNode.inputs.push({ port: c.fromPort, to: c.toNode, fromPort: c.toPort });
        toNode.outputs.push({ port: c.toPort, from: c.fromNode, toPort: c.fromPort });
      }
    });
  }

  function wouldCreateCycle(fromNodeId, fromPort, toNodeId, toPort) {
    var src = portKind(fromPort) === 'output' ? fromNodeId : toNodeId;
    var dst = portKind(fromPort) === 'output' ? toNodeId : fromNodeId;
    if (src === dst) return true;
    var adjacency = {};
    connections.forEach(function (c) {
      var s = portKind(c.fromPort) === 'output' ? c.fromNode : c.toNode;
      var t = portKind(c.fromPort) === 'output' ? c.toNode : c.fromNode;
      (adjacency[s] = adjacency[s] || []).push(t);
    });
    var stack = [dst];
    var seen = {};
    while (stack.length) {
      var cur = stack.pop();
      if (cur === src) return true;
      if (seen[cur]) continue;
      seen[cur] = true;
      (adjacency[cur] || []).forEach(function (next) { stack.push(next); });
    }
    return false;
  }

  function showConnectionError(message) {
    announce(message);
    showToast(message, 'error');
  }

  function logicalConnectionEnds(c) {
    if (portKind(c.fromPort) === 'output') {
      return { src: c.fromNode, srcPort: c.fromPort, dst: c.toNode, dstPort: c.toPort };
    }
    return { src: c.toNode, srcPort: c.toPort, dst: c.fromNode, dstPort: c.fromPort };
  }

  function addConnection(fromNodeId, fromPort, toNodeId, toPort) {
    if (!graphWriteAllowed('connect nodes')) return;
    var fromCheck = nodes.find(function (n) { return n.id === fromNodeId; });
    var toCheck = nodes.find(function (n) { return n.id === toNodeId; });
    if ((fromCheck && isNodeReadOnly(fromCheck)) || (toCheck && isNodeReadOnly(toCheck))) { showToast('A locked node cannot be connected', 'warn'); return; }
    var next = logicalConnectionEnds({ fromNode: fromNodeId, fromPort: fromPort, toNode: toNodeId, toPort: toPort });
    if (next.src === next.dst) {
      showConnectionError('A node cannot connect to itself');
      return;
    }
    var exists = connections.some(function (c) {
      var ends = logicalConnectionEnds(c);
      return ends.src === next.src && ends.srcPort === next.srcPort && ends.dst === next.dst && ends.dstPort === next.dstPort;
    });
    if (exists) {
      showConnectionError('These nodes are already connected');
      return;
    }
    if (wouldCreateCycle(fromNodeId, fromPort, toNodeId, toPort)) {
      showConnectionError('Connection would create a loop');
      return;
    }
    connections.push({ id: 'conn-' + (nextConnId++), fromNode: fromNodeId, fromPort: fromPort, toNode: toNodeId, toPort: toPort, label: '' });
    rebuildLinks();
    render();
    scheduleSave();
    var connSrc = nodes.find(function (n) { return n.id === next.src; });
    var connDst = nodes.find(function (n) { return n.id === next.dst; });
    if (connSrc && connDst && isNodeInSandboxZone(connSrc) !== isNodeInSandboxZone(connDst)) {
      showToast('Connection crosses sandbox boundary — sandbox output stays inside the zone', 'info');
      announce('Connection crosses sandbox boundary');
    }
    announce('Connected nodes');
  }

  function rewireConnection(connId, aNodeId, aPort, bNodeId, bPort) {
    if (!graphWriteAllowed('rewire connections')) return false;
    var conn = connections.find(function (c) { return c.id === connId; });
    if (!conn) return false;
    var aOut = portKind(aPort) === 'output';
    var newFrom = aOut ? aNodeId : bNodeId;
    var newFromPort = aOut ? aPort : bPort;
    var newTo = aOut ? bNodeId : aNodeId;
    var newToPort = aOut ? bPort : aPort;
    var fromCheck = nodes.find(function (n) { return n.id === newFrom; });
    var toCheck = nodes.find(function (n) { return n.id === newTo; });
    if (!fromCheck || !toCheck) { showConnectionError('Select two existing nodes'); return false; }
    if (isNodeReadOnly(fromCheck) || isNodeReadOnly(toCheck)) { showToast('A locked node cannot be reconnected', 'warn'); return false; }
    if (newFrom === newTo) { showConnectionError('A node cannot connect to itself'); return false; }
    var original = connections;
    connections = connections.filter(function (c) { return c.id !== connId; });
    var duplicate = connections.some(function (c) {
      var e = logicalConnectionEnds(c);
      return e.src === newFrom && e.srcPort === newFromPort && e.dst === newTo && e.dstPort === newToPort;
    });
    var cycle = !duplicate && wouldCreateCycle(newFrom, newFromPort, newTo, newToPort);
    connections = original;
    if (duplicate) { showConnectionError('These nodes are already connected'); return false; }
    if (cycle) { showConnectionError('Connection would create a loop'); return false; }
    conn.fromNode = newFrom; conn.fromPort = newFromPort;
    conn.toNode = newTo; conn.toPort = newToPort;
    rebuildLinks();
    render();
    scheduleSave();
    showToast('Connection rewired', 'success');
    announce('Connection rewired');
    return true;
  }

  function deleteNode(nodeId) {
    if (!graphWriteAllowed('delete nodes')) return;
    var target = nodes.find(function (n) { return n.id === nodeId; });
    if (target && isNodeReadOnly(target)) {
      denyNodeReadOnly(target);
      announce('Node is locked');
      return;
    }
    var hadFocus = canvasWrap && canvasWrap.contains(document.activeElement);
    nodes = nodes.filter(function (n) { return n.id !== nodeId; });
    connections = connections.filter(function (c) { return c.fromNode !== nodeId && c.toNode !== nodeId; });
    groups.forEach(function (g) { g.nodeIds = (g.nodeIds || []).filter(function (id) { return id !== nodeId; }); });
    groups = groups.filter(function (g) { return g.nodeIds && g.nodeIds.length; });
    delete multiSelected[nodeId];
    rebuildLinks();
    if (selectedNodeId === nodeId) {
      var remaining = selectedIds();
      if (remaining.length) {
        setMultiSelection(remaining, remaining[0]);
        renderNodes();
        updateInspectorTitle();
        openInspector(selectedNodeId);
      } else {
        deselectNode();
      }
    }
    render();
    scheduleSave();
    if (hadFocus) focusCanvas();
  }

  function deleteSelectedNodes() {
    if (!graphWriteAllowed('delete nodes')) return;
    var ids = selectedIds();
    if (!ids.length) return;
    var hadFocus = canvasWrap && canvasWrap.contains(document.activeElement);
    var idSet = {};
    var lockedSkipped = 0;
    ids.forEach(function (id) {
      var n = nodes.find(function (x) { return x.id === id; });
      if (n && isNodeReadOnly(n)) { lockedSkipped++; return; }
      idSet[id] = true;
    });
    if (!Object.keys(idSet).length) { if (lockedSkipped) showToast('Locked nodes were not deleted', 'warn'); return; }
    if (lockedSkipped) showToast(lockedSkipped + ' locked/read-only node' + (lockedSkipped === 1 ? '' : 's') + ' kept', 'info');
    nodes = nodes.filter(function (n) { return !idSet[n.id]; });
    connections = connections.filter(function (c) { return !idSet[c.fromNode] && !idSet[c.toNode]; });
    groups.forEach(function (g) { g.nodeIds = (g.nodeIds || []).filter(function (id) { return !idSet[id]; }); });
    groups = groups.filter(function (g) { return g.nodeIds && g.nodeIds.length; });
    rebuildLinks();
    setSingleSelection(null);
    renderNodes();
    updateInspectorTitle();
    closeInspector();
    render();
    scheduleSave();
    if (hadFocus) focusCanvas();
  }

  function buildClipData(ids) {
    var idSet = {};
    ids.forEach(function (id) { idSet[id] = true; });
    return {
      nodes: nodes.filter(function (n) { return idSet[n.id]; }).map(function (n) {
        return {
          id: n.id,
          tab: n.tab,
          x: n.x,
          y: n.y,
          data: {
            input: n.data && n.data.input != null ? n.data.input : '',
            output: n.data && n.data.output != null ? n.data.output : '',
            label: n.data && n.data.label != null ? n.data.label : '',
            tool: n.data && n.data.tool != null ? String(n.data.tool) : '',
            toolTitle: n.data && n.data.toolTitle != null ? String(n.data.toolTitle) : '',
            action: n.data && n.data.action != null ? String(n.data.action) : '',
            lastRun: n.data && n.data.lastRun != null ? n.data.lastRun : '',
            runs: sanitizeNodeRuns(n.data && n.data.runs),
            tags: sanitizeNodeTags(n.data && n.data.tags),
            note: sanitizeNodeNote(n.data && n.data.note),
            bypassed: !!(n.data && n.data.bypassed),
            trigger: sanitizeNodeTrigger(n.data && n.data.trigger),
            pinnedOutput: sanitizeNodePinned(n.data && n.data.pinnedOutput),
          comments: sanitizeNodeComments(n.data && n.data.comments),
          locked: !!(n.data && n.data.locked),
          lockedBy: sanitizeNodeLockedBy(n.data && n.data.lockedBy),
          logic: sanitizeNodeLogic(n.tab, n.data && n.data.logic),
          branch: sanitizeNodeBranch(n.data && n.data.branch),
          subflowId: sanitizeSubflowId(n.data && n.data.subflowId),
          subflowVersion: sanitizeSubflowVersion(n.data && n.data.subflowVersion),
          transform: sanitizeNodeTransform(n.tab, n.data && n.data.transform),
          outputMap: sanitizeOutputMap(n.data && n.data.outputMap),
          table: sanitizeNodeTable(n.data && n.data.table),
          sensitive: sanitizeSensitiveFlag(n.data && n.data.sensitive),
          http: sanitizeHttpConfig(n.data && n.data.http),
          delaySeconds: sanitizeDelaySeconds(n.data && n.data.delaySeconds),
          chatCaseId: n.data && n.data.chatCaseId ? String(n.data.chatCaseId) : '',
          httpStatus: n.data && n.data.httpStatus ? Number(n.data.httpStatus) || 0 : 0,
          httpStatusText: n.data && n.data.httpStatusText ? String(n.data.httpStatusText) : '',
          httpFetchedAt: n.data && n.data.httpFetchedAt ? String(n.data.httpFetchedAt) : '',
          batch: sanitizeBatchConfig(n.data && n.data.batch),
          breakpoint: !!(n.data && n.data.breakpoint)
          }
        };
      }),
      connections: connections.filter(function (c) { return idSet[c.fromNode] && idSet[c.toNode]; }).map(function (c) {
        return { fromNode: c.fromNode, fromPort: c.fromPort, toNode: c.toNode, toPort: c.toPort, label: sanitizeConnLabel(c.label) };
      })
    };
  }

  function copySelection() {
    var ids = selectedIds();
    if (!ids.length) return;
    nodeClipboard = buildClipData(ids);
  }

  function pasteGraphData(data) {
    if (!graphWriteAllowed('paste nodes')) return;
    if (!data || !data.nodes || !data.nodes.length) return;
    var idMap = {};
    var newIds = [];
    data.nodes.forEach(function (cn) {
      var n = addNode(cn.tab, cn.x + 40, cn.y + 40);
      if (!n) return;
      n.data = {
        input: cn.data && cn.data.input != null ? cn.data.input : '',
        output: cn.data && cn.data.output != null ? cn.data.output : '',
        label: cn.data && cn.data.label != null ? cn.data.label : '',
        tool: cn.data && cn.data.tool != null ? String(cn.data.tool) : '',
        toolTitle: cn.data && cn.data.toolTitle != null ? String(cn.data.toolTitle) : '',
        action: cn.data && cn.data.action != null ? String(cn.data.action) : '',
        lastRun: cn.data && cn.data.lastRun != null ? cn.data.lastRun : '',
        runs: JSON.parse(JSON.stringify(sanitizeNodeRuns(cn.data && cn.data.runs))),
        tags: sanitizeNodeTags(cn.data && cn.data.tags),
        note: sanitizeNodeNote(cn.data && cn.data.note),
        bypassed: !!(cn.data && cn.data.bypassed),
        trigger: sanitizeNodeTrigger(cn.data && cn.data.trigger),
        pinnedOutput: sanitizeNodePinned(cn.data && cn.data.pinnedOutput),
        comments: JSON.parse(JSON.stringify(sanitizeNodeComments(cn.data && cn.data.comments))),
        locked: false,
        lockedBy: '',
        logic: sanitizeNodeLogic(cn.tab, cn.data && cn.data.logic),
        branch: sanitizeNodeBranch(cn.data && cn.data.branch),
        subflowId: sanitizeSubflowId(cn.data && cn.data.subflowId),
          subflowVersion: sanitizeSubflowVersion(cn.data && cn.data.subflowVersion),
          transform: sanitizeNodeTransform(cn.tab, cn.data && cn.data.transform),
          outputMap: sanitizeOutputMap(cn.data && cn.data.outputMap),
          table: sanitizeNodeTable(cn.data && cn.data.table),
          sensitive: sanitizeSensitiveFlag(cn.data && cn.data.sensitive),
          http: sanitizeHttpConfig(cn.data && cn.data.http),
          delaySeconds: sanitizeDelaySeconds(cn.data && cn.data.delaySeconds),
          chatCaseId: cn.data && cn.data.chatCaseId ? String(cn.data.chatCaseId) : '',
          httpStatus: cn.data && cn.data.httpStatus ? Number(cn.data.httpStatus) || 0 : 0,
          httpStatusText: cn.data && cn.data.httpStatusText ? String(cn.data.httpStatusText) : '',
          httpFetchedAt: cn.data && cn.data.httpFetchedAt ? String(cn.data.httpFetchedAt) : '',
          batch: sanitizeBatchConfig(cn.data && cn.data.batch),
          breakpoint: !!(cn.data && cn.data.breakpoint)
      };
      idMap[cn.id] = n.id;
      newIds.push(n.id);
    });
    if (!newIds.length) return;
    (data.connections || []).forEach(function (cc) {
      var fromId = idMap[cc.fromNode], toId = idMap[cc.toNode];
      if (!fromId || !toId) return;
      if (wouldCreateCycle(fromId, cc.fromPort, toId, cc.toPort)) return;
      connections.push({ id: 'conn-' + (nextConnId++), fromNode: fromId, fromPort: cc.fromPort, toNode: toId, toPort: cc.toPort, label: sanitizeConnLabel(cc.label) });
    });
    rebuildLinks();
    setMultiSelection(newIds, newIds[newIds.length - 1]);
    render();
    openInspector(selectedNodeId, true);
    scheduleSave();
  }

  function pasteSelection() {
    if (!nodeClipboard) return;
    pasteGraphData(nodeClipboard);
  }

  function duplicateSelection() {
    var ids = selectedIds();
    if (!ids.length) return;
    if (ids.length === 1) {
      duplicateNode(ids[0]);
      return;
    }
    pasteGraphData(buildClipData(ids));
  }

  function deleteConnection(connId) {
    if (!graphWriteAllowed('remove connections')) return;
    var conn = connections.find(function (c) { return c.id === connId; });
    if (!conn) return;
    connections = connections.filter(function (c) { return c.id !== connId; });
    rebuildLinks();
    var toNode = nodes.find(function (n) { return n.id === conn.toNode; });
    if (toNode) {
      var stillIncoming = connections.some(function (c) { return c.toNode === conn.toNode; });
      if (!stillIncoming && toNode.data) {
        toNode.data.input = '';
        var targetInput = document.getElementById('nx-input-' + toNode.id);
        if (targetInput) targetInput.value = '';
      }
    }
    render();
    scheduleSave();
    announce('Connection removed');
  }

  function updateSessionChip() {
    var el = document.getElementById('nx-session-chip');
    if (!el) return;
    var p = profiles.filter(function (x) { return x.id === activeProfileId; })[0];
    var count = nodes.length;
    var sel = selectedIds().length;
    var modeLabel = document.body.classList.contains('nx-simple-mode') ? 'Simple' : 'Advanced';
    var parts = [count + ' node' + (count === 1 ? '' : 's')];
    if (sel) parts.push(sel + ' selected');
    if (p && p.name !== modeLabel) parts.push(p.name);
    if (noTeamsMode) parts.push('No Teams');
    parts.push(modeLabel);
    if (workflowLocked) parts.push('Locked');
    if (isViewerRole()) parts.push('Viewer read-only');
    var text = parts.join(' · ');
    if (el.textContent !== text) el.textContent = text;
    var fsTab = document.getElementById('od-fs-status-tab');
    if (fsTab) {
      fsTab.textContent = p ? (p.name + ' · ' + count + ' node' + (count === 1 ? '' : 's') + (sel ? ' · ' + sel + ' selected' : '')) : text;
    }
  }

  function render() {
    updateSessionChip();
    syncNodeTriggerTimers();
    renderCanvas();
    schedulePresenceUpdate();
    if (selectedNodeId) {
      var node = nodes.find(function (n) { return n.id === selectedNodeId; });
      if (node) {
        if (!inspector || inspector.classList.contains('hidden') || inspectorNodeId !== node.id) {
          openInspector(node.id);
        } else {
          refreshInspectorValues(node);
        }
      }
    }
  }

  /* ---------- Node execution ---------- */
  function setNodeStatus(nodeId, state, label) {
    var statusEl = document.getElementById('nx-status-' + nodeId);
    if (!statusEl) return;
    statusEl.classList.toggle('running', state === 'running');
    statusEl.classList.toggle('complete', state === 'complete');
    statusEl.classList.toggle('error', state === 'error');
    statusEl.classList.toggle('needs-input', state === 'needs-input');
    var statusLabel = statusEl.querySelector('.nx-node-status-label');
    if (statusLabel) {
      statusLabel.textContent = label;
      statusLabel.setAttribute('data-busy', state === 'running' ? '1' : '');
    }
  }

  function showToast(message, kind) {
    var app = document.querySelector('.nx-app');
    if (!app) return;
    var wrap = app.querySelector('.nx-toast-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'nx-toast-wrap';
      wrap.setAttribute('role', 'status');
      wrap.setAttribute('aria-live', 'polite');
      app.appendChild(wrap);
    }
    var toast = document.createElement('div');
    toast.className = 'nx-toast' + (kind ? ' ' + kind : '');
    toast.textContent = message;
    wrap.appendChild(toast);
    setTimeout(function () { toast.classList.add('show'); }, 10);
    setTimeout(function () {
      toast.classList.remove('show');
      setTimeout(function () { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 220);
    }, 2600);
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    } catch (e) {}
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function copyNodeOutput(nodeId) {
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node || !node.data || node.data.output == null || String(node.data.output).trim() === '') {
      showToast('No output to copy yet', 'warn');
      announce('No output to copy yet');
      return;
    }
    var text = typeof node.data.output === 'string' ? node.data.output : JSON.stringify(node.data.output, null, 2);
    if (privacy.redact || (node.data && node.data.sensitive)) text = maskSensitiveText(text);
    copyText(text);
    showToast('Output copied', 'success');
    announce('Output copied');
  }

  function captureModuleOutput(node) {
    var tabEl = document.getElementById(node.tab);
    if (!tabEl) return '';
    var selectors = [
      'textarea[id*="out"]',
      'textarea[id*="result"]',
      'pre[id*="out"]',
      'pre[id*="result"]',
      '[id$="-output"]',
      '[id$="-result"]',
      '.result-box',
      '.od-output'
    ];
    for (var i = 0; i < selectors.length; i++) {
      var els = tabEl.querySelectorAll(selectors[i]);
      for (var j = 0; j < els.length; j++) {
        var el = els[j];
        if (el.closest('[hidden]') || el.style.display === 'none') continue;
        var raw = (typeof el.value === 'string' && el.value) ? el.value : (el.textContent || '');
        var text = raw.replace(/\s+$/, '');
        if (text && text.trim().length) return text.slice(0, 30000);
      }
    }
    return '';
  }

  var MODULE_RUNNERS = {
    'dashboard-tab': { selector: '#od-e360-run', fallbackSelector: '#od-ov-refresh', requiresInput: true, inputSel: 'od-e360-query', statusSel: '#od-e360-status', outputSel: '#od-e360-summary', maxWait: 12000 },
    'generator-tab': { fn: 'updateDork', sync: true, maxWait: 800 },
    'geo-tab': { selector: '#geo-tab button[onclick*="gtLookup"]', requiresInput: true, statusSel: '#gt-status', outputSel: '#gt-details', maxWait: 12000 },
    'bc-net-tab': { selector: '#bc-net-tab button[onclick*="odRdapLookup"]', requiresInput: true, outputSel: '#od-rdap-out', maxWait: 12000 },
    'bc-img-tab': { selector: '#bc-img-tab button[onclick*="checkAIImageUrl"]', requiresInput: true, outputSel: '#ai-img-result', maxWait: 12000 },
    'bc-id-tab': { selector: '#bc-id-tab button[onclick*="odBcOpen"]', requiresInput: true, sync: true, maxWait: 900 },
    'er-map-tab': { submit: '#er-node-form', requiresInput: true, inputSel: 'er-node-name', outputSel: '#er-details', sync: true, maxWait: 900 },
    'case-tab': { selector: '#case-tab button[onclick*="odCtxSetTarget"]', requiresInput: true, sync: true, maxWait: 800 },
    'ai-tab': { selector: '#ai-send', requiresInput: true, statusSel: '#ai-status', maxWait: 20000 },
    'api-tab': { selector: '#od-keytest-all', statusSel: '#od-keytest-status', maxWait: 15000 },
    'user-tab': { inputEvent: '#od-user-filter', event: 'input', outputSel: '#od-user-list', sync: true, maxWait: 600 },
    'tools-tab': { selector: '#tools-tab button[onclick*="runTool"]', outputSel: '#tool-output', sync: true, maxWait: 800 }
  };

  function setRunnerField(selector, value) {
    var field = selector && selector.charAt(0) === '#' ? document.querySelector(selector) : document.getElementById(selector);
    if (!field) return false;
    if (field.value === value) return true;
    field.value = value;
    try { field.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
    try { field.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {}
    return true;
  }

  function triggerModuleAction(node) {
    if (node.tab === 'server-tab') {
      if (typeof window.odHolehePing === 'function') {
        try { window.odHolehePing(); } catch (e) { return { acted: false, maxWait: 400, error: String(e && e.message || e) }; }
        return { acted: true, sync: false, maxWait: 4000, statusSel: '#nx-srv-status', fallback: false };
      }
      return { acted: false, maxWait: 400, error: 'Helper server controls are not ready' };
    }
    if (node.tab === 'chat-tab') {
      if (noTeamsMode) return { acted: false, maxWait: 400, error: 'Chats are off for this local session' };
      var chatInput = node.data && node.data.input != null ? String(node.data.input).trim() : '';
      if (chatInput) {
        var chatPosted = postCaseChatMessage(node, chatInput, true);
        return chatPosted ? { acted: true, sync: true, maxWait: 500, fallback: false } : { acted: false, maxWait: 400, error: 'No case available for chat' };
      }
      var chatCtx0 = resolveCaseChatCase(node);
      if (!chatCtx0 || !chatCtx0.case) return { acted: false, maxWait: 400, error: 'No case available for chat' };
      node.data.output = caseChatTranscript(chatCtx0.case);
      syncNode(node.id);
      var chatHost0 = document.getElementById('nx-module-host');
      if (chatHost0 && inspectorNodeId === node.id) renderCaseChatPanel(node, chatHost0);
      refreshInspectorValues(node);
      scheduleSave();
      return { acted: true, sync: true, maxWait: 500, fallback: false };
    }
    if (node.tab === 'common-tab') {
      var cg = computeCommonGround();
      node.data.output = cg.summaryText;
      renderCommonGroundPanel(node, document.getElementById('nx-module-host'));
      refreshInspectorValues(node);
      return { acted: true, sync: true, maxWait: 500, fallback: false };
    }
    if (node.tab === 'global-tab') {
      var gAction = node.data && node.data.action ? String(node.data.action) : '';
      if (gAction && typeof window[gAction] === 'function') {
        try {
          window[gAction]();
          return { acted: true, sync: true, maxWait: 700, fallback: false };
        } catch (e) {
          return { acted: false, maxWait: 400, error: String(e && e.message || e) };
        }
      }
      return { acted: false, maxWait: 400, error: 'Global feature is not available' };
    }
    var cfg = MODULE_RUNNERS[node.tab];
    if (!cfg) return { acted: false, maxWait: 400, fallback: true };
    var input = node.data && node.data.input != null ? String(node.data.input).trim() : '';
    var info = { acted: false, sync: !!cfg.sync, maxWait: cfg.maxWait || 4000, statusSel: cfg.statusSel || '', outputSel: cfg.outputSel || '' };
    if (cfg.requiresInput && !input) {
      if (cfg.fallbackSelector) {
        var fb = document.querySelector(cfg.fallbackSelector);
        if (fb && !fb.disabled) {
          try { fb.click(); info.acted = true; return info; }
          catch (e) { info.error = String(e && e.message || e); return info; }
        }
      }
      info.missingInput = true;
      info.maxWait = 400;
      return info;
    }
    try {
      if (cfg.inputSel && input) setRunnerField(cfg.inputSel, input);
      if (cfg.submit) {
        var form = document.querySelector(cfg.submit);
        if (form) {
          if (typeof form.requestSubmit === 'function') form.requestSubmit();
          else form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
          info.acted = true;
        }
      } else if (cfg.inputEvent) {
        var field = document.querySelector(cfg.inputEvent);
        if (field) {
          field.value = input;
          field.dispatchEvent(new Event(cfg.event || 'input', { bubbles: true }));
          info.acted = true;
        }
      } else if (cfg.selector) {
        var btn = document.querySelector(cfg.selector);
        if (btn && !btn.disabled) {
          btn.click();
          info.acted = true;
        }
      } else if (cfg.fn && typeof window[cfg.fn] === 'function') {
        window[cfg.fn]();
        info.acted = true;
      }
      if (!info.acted) info.error = 'The module action is not available right now';
    } catch (e) {
      info.error = String(e && e.message || e);
    }
    return info;
  }

  function moduleOutputValue(el) {
    if (!el) return '';
    return (typeof el.value === 'string' ? el.value : '') + '\n' + (el.textContent || '');
  }

  function waitForModuleAction(node, info) {
    return new Promise(function (resolve) {
      var start = Date.now();
      var minWait = info.acted ? 350 : 300;
      var maxWait = info.acted ? info.maxWait : 400;
      var statusEl = info.statusSel ? document.querySelector(info.statusSel) : null;
      var beforeStatus = statusEl ? statusEl.textContent : '';
      var outEl = info.outputSel ? document.querySelector(info.outputSel) : null;
      var beforeOut = moduleOutputValue(outEl);
      var sawBusy = false;
      var quiet = 0;
      function check() {
        var tab = document.getElementById(node.tab);
        var busy = !!(tab && tab.querySelector('[aria-busy="true"]'));
        var curStatus = statusEl ? statusEl.textContent : '';
        if (/Looking up|Working|Checking|Searching|Loading|Running/i.test(curStatus || '')) busy = true;
        if (busy) { sawBusy = true; quiet = 0; } else { quiet++; }
        var changed = (statusEl && curStatus !== beforeStatus) || (outEl && moduleOutputValue(outEl) !== beforeOut);
        var elapsed = Date.now() - start;
        if (info.acted) {
          if ((info.sync && !busy && elapsed >= minWait) || (changed && !busy && elapsed >= minWait) || (sawBusy && !busy && quiet >= 2) || elapsed >= maxWait) {
            resolve();
            return;
          }
        } else if (elapsed >= minWait) {
          resolve();
          return;
        }
        setTimeout(check, 120);
      }
      setTimeout(check, 100);
    });
  }

  function sanitizeNodeTags(arr) {
    if (!Array.isArray(arr)) return [];
    var seen = {};
    var out = [];
    arr.forEach(function (t) {
      var text = String(t == null ? '' : t).trim().slice(0, 24);
      if (!text) return;
      var key = text.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      out.push(text);
    });
    return out.slice(0, 8);
  }

  function sanitizeNodeNote(v) {
    return String(v == null ? '' : v).slice(0, 600);
  }

  function sanitizeNodeTrigger(t) {
    var type = t && ['input', 'complete', 'interval'].indexOf(t.type) >= 0 ? t.type : 'none';
    var sec = Math.max(1, Math.min(3600, parseInt(t && t.seconds, 10) || 30));
    return { type: type, seconds: sec, paused: !!(t && t.paused) };
  }

  function sanitizeNodePinned(v) {
    return v == null ? '' : String(v).slice(0, 4000);
  }

  function sanitizeNodeComments(arr) {
    if (!Array.isArray(arr)) return [];
    return arr.filter(function (c) { return c && String(c.text || '').trim(); }).slice(0, 30).map(function (c) {
      return {
        id: String(c.id || ('c_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5))),
        author: String(c.author || 'Local').slice(0, 60),
        text: String(c.text || '').slice(0, 600),
        at: String(c.at || new Date().toISOString()).slice(0, 40)
      };
    });
  }

  function sanitizeNodeLockedBy(v) {
    return v == null ? '' : String(v).slice(0, 60);
  }

  function defaultLogicConfig(tab) {
    if (tab === 'logic-if' || tab === 'logic-filter') return { op: 'contains', value: '', caseSensitive: false };
    if (tab === 'logic-switch') return { cases: ['', '', ''], caseSensitive: false };
    if (tab === 'logic-merge') return { mode: 'lines', separator: '\n' };
    return null;
  }

  function sanitizeNodeLogic(tab, raw) {
    var base = defaultLogicConfig(tab);
    if (!base) return null;
    if (!raw || typeof raw !== 'object') return base;
    if (base.op !== undefined) {
      var ops = ['contains', 'not-contains', 'equals', 'not-equals', 'starts-with', 'ends-with', 'regex', 'greater', 'less', 'exists', 'not-exists', 'empty', 'not-empty'];
      return {
        op: ops.indexOf(raw.op) >= 0 ? raw.op : base.op,
        value: raw.value == null ? '' : String(raw.value).slice(0, 1000),
        caseSensitive: !!raw.caseSensitive
      };
    }
    if (base.cases) {
      var cases = Array.isArray(raw.cases) ? raw.cases.slice(0, 3).map(function (c) { return String(c == null ? '' : c).slice(0, 300); }) : base.cases;
      while (cases.length < 3) cases.push('');
      return { cases: cases, caseSensitive: !!raw.caseSensitive };
    }
    if (base.mode) {
      var modes = ['lines', 'comma', 'space', 'json', 'unique', 'first', 'custom'];
      return {
        mode: modes.indexOf(raw.mode) >= 0 ? raw.mode : base.mode,
        separator: raw.separator == null ? '\n' : String(raw.separator).slice(0, 20)
      };
    }
    return base;
  }

  function sanitizeNodeBranch(v) {
    if (v == null) return '';
    var text = String(v);
    return /^(output|input)(:\d+)?$/.test(text) ? text : '';
  }

  function sanitizeSubflowId(v) {
    if (v == null) return '';
    return String(v).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60);
  }

  function sanitizeSubflowVersion(v) {
    var n = parseInt(v, 10);
    return isFinite(n) && n > 0 ? Math.min(9999, n) : 0;
  }

  function sanitizeOutputMap(v) {
    if (v == null) return '';
    return String(v).trim().slice(0, 300);
  }

  function defaultTransformConfig() {
    return { op: 'json-field', path: '$.field', pattern: '', flags: 'g', group: '0', delimiter: ',', hasHeader: true, template: '{{input}}', map: '', key: 'id', threshold: 0.85 };
  }

  function sanitizeNodeTransform(tab, raw) {
    if (tab && tab !== 'transform-tab') return null;
    var base = defaultTransformConfig();
    if (!raw || typeof raw !== 'object') return base;
    var ops = ['json-field', 'regex-extract', 'regex-replace', 'split', 'join', 'dedupe', 'csv-to-json', 'json-to-csv', 'lines-to-json', 'json-to-lines', 'template', 'yaml-to-json', 'json-to-yaml', 'xml-to-json', 'html-to-text', 'field-map', 'fuzzy-dedupe', 'join-keys'];
    var threshold = parseFloat(raw.threshold);
    if (!isFinite(threshold)) threshold = 0.85;
    return {
      op: ops.indexOf(raw.op) >= 0 ? raw.op : base.op,
      path: raw.path == null ? '$.field' : String(raw.path).slice(0, 300),
      pattern: raw.pattern == null ? '' : String(raw.pattern).slice(0, 500),
      flags: raw.flags == null ? 'g' : String(raw.flags).replace(/[^gimsuy]/g, '').slice(0, 8),
      group: raw.group == null ? '0' : String(raw.group).slice(0, 10),
      delimiter: raw.delimiter == null ? ',' : String(raw.delimiter).slice(0, 8),
      hasHeader: raw.hasHeader !== false,
      template: raw.template == null ? '{{input}}' : String(raw.template).slice(0, 1000),
      map: raw.map == null ? '' : String(raw.map).slice(0, 4000),
      key: raw.key == null ? 'id' : String(raw.key).slice(0, 120),
      threshold: Math.max(0, Math.min(1, threshold))
    };
  }

  function sanitizeNodeTable(raw) {
    var base = { columns: ['Column 1', 'Column 2'], rows: [['', '']], note: '', outputMode: 'csv', autoImport: true };
    if (!raw || typeof raw !== 'object') return base;
    var cols = Array.isArray(raw.columns) ? raw.columns.slice(0, 12).map(function (c, i) { return String(c == null ? ('Column ' + (i + 1)) : c).slice(0, 80); }) : base.columns.slice();
    if (!cols.length) cols = base.columns.slice();
    while (cols.length < 2) cols.push('Column ' + (cols.length + 1));
    var rows = Array.isArray(raw.rows) ? raw.rows.slice(0, 250).map(function (r) {
      var arr = Array.isArray(r) ? r : [r];
      var out = [];
      for (var i = 0; i < cols.length; i++) out.push(String(arr[i] == null ? '' : arr[i]).slice(0, 1000));
      return out;
    }) : base.rows;
    while (rows.length < 1) rows.push(cols.map(function () { return ''; }));
    var modes = ['json', 'csv', 'markdown', 'tsv'];
    return {
      columns: cols,
      rows: rows,
      note: raw.note == null ? '' : String(raw.note).slice(0, 4000),
      outputMode: modes.indexOf(raw.outputMode) >= 0 ? raw.outputMode : 'csv',
      autoImport: raw.autoImport !== false
    };
  }

  function sanitizeSensitiveFlag(v) { return !!v; }

  function isTransformNode(node) {
    return !!(node && (node.tab === 'transform-tab' || (TABS[node.tab] && TABS[node.tab].transform)));
  }

  function isTableNode(node) {
    return !!(node && (node.tab === 'table-tab' || (TABS[node.tab] && TABS[node.tab].table)));
  }

  function isLogicNode(node) {
    return !!(node && TABS[node.tab] && TABS[node.tab].logic);
  }

  function isSubflowNode(node) {
    return !!(node && node.tab === 'subflow-tab');
  }

  function logicConditionNeedsValue(op) {
    return ['contains', 'not-contains', 'equals', 'not-equals', 'starts-with', 'ends-with', 'regex', 'greater', 'less'].indexOf(op) >= 0;
  }

  function logicTest(value, op, compare, caseSensitive) {
    var v = String(value == null ? '' : value);
    var c = String(compare == null ? '' : compare);
    if (!caseSensitive) { v = v.toLowerCase(); c = c.toLowerCase(); }
    switch (op) {
      case 'contains': return v.indexOf(c) >= 0;
      case 'not-contains': return v.indexOf(c) < 0;
      case 'equals': return v === c;
      case 'not-equals': return v !== c;
      case 'starts-with': return v.indexOf(c) === 0;
      case 'ends-with': return c.length <= v.length && v.slice(v.length - c.length) === c;
      case 'regex': try { return new RegExp(compare || '', caseSensitive ? '' : 'i').test(String(value == null ? '' : value)); } catch (e) { return false; }
      case 'greater': return parseFloat(value) > parseFloat(compare);
      case 'less': return parseFloat(value) < parseFloat(compare);
      case 'exists': return v.trim() !== '';
      case 'not-exists': return v.trim() === '';
      case 'empty': return v.trim() === '';
      case 'not-empty': return v.trim() !== '';
      default: return false;
    }
  }

  function logicConditionLabel(node) {
    var cfg = sanitizeNodeLogic(node.tab, node.data && node.data.logic) || defaultLogicConfig(node.tab);
    if (!cfg) return '';
    if (node.tab === 'logic-if') {
      var opNames = { contains: 'contains', 'not-contains': 'does not contain', equals: 'equals', 'not-equals': 'not equals', 'starts-with': 'starts with', 'ends-with': 'ends with', regex: 'matches regex', greater: '>', less: '<', exists: 'exists', 'not-exists': 'does not exist', empty: 'is empty', 'not-empty': 'is not empty' };
      return 'IF ' + (opNames[cfg.op] || cfg.op) + (logicConditionNeedsValue(cfg.op) ? ' "' + cfg.value + '"' : '');
    }
    if (node.tab === 'logic-filter') {
      var fop = { contains: 'contains', 'not-contains': 'not contains', equals: 'equals', 'not-equals': 'not equals', 'starts-with': 'starts with', 'ends-with': 'ends with', regex: 'regex', greater: '>', less: '<', exists: 'exists', 'not-exists': 'missing', empty: 'empty', 'not-empty': 'not empty' };
      return 'Keep if ' + (fop[cfg.op] || cfg.op) + (logicConditionNeedsValue(cfg.op) ? ' "' + cfg.value + '"' : '');
    }
    if (node.tab === 'logic-switch') {
      var set = cfg.cases.filter(function (c) { return String(c).trim() !== ''; });
      return set.length ? 'Match ' + set.join(' / ') : 'Set case values';
    }
    if (node.tab === 'logic-merge') return 'Merge · ' + cfg.mode;
    return '';
  }

  function nodePortOutputValue(node, port) {
    if (!node || !node.data) return '';
    if (typeof isNodeInSandboxZone === 'function' && isNodeInSandboxZone(node) && node.data.sandboxPreview != null) {
      var sraw = String(node.data.sandboxPreview);
      var sout = node.data.outputMap ? applyOutputMap(sraw, node.data.outputMap) : sraw;
      var sbranch = node.data.sandboxBranch ? String(node.data.sandboxBranch) : '';
      if (sbranch) return (port || 'output') === sbranch ? sout : '';
      return sout;
    }
    var raw = node.data.output != null ? String(node.data.output) : '';
    var out = node.data.outputMap ? applyOutputMap(raw, node.data.outputMap) : raw;
    var branch = node.data.branch ? String(node.data.branch) : '';
    if (branch) return (port || 'output') === branch ? out : '';
    return out;
  }

  function logicInputValues(node, suppliedInputs) {
    if (Array.isArray(suppliedInputs)) {
      return suppliedInputs.filter(function (v) { return v != null && String(v) !== ''; }).map(function (v) { return String(v); });
    }
    var vals = [];
    (node.inputs || []).forEach(function (inp) {
      var src = nodes.find(function (n) { return n.id === inp.from; });
      if (!src || !src.data) return;
      var v = nodePortOutputValue(src, inp.fromPort || 'output');
      if (v !== '') vals.push(String(v));
    });
    var manual = node.data && node.data.input != null ? String(node.data.input) : '';
    if (manual !== '' && vals.indexOf(manual) < 0) vals.push(manual);
    return vals;
  }

  function mergeLogicValues(values, cfg) {
    var mode = cfg.mode || 'lines';
    if (mode === 'first') return values.length ? values[0] : '';
    if (mode === 'comma') return values.join(', ');
    if (mode === 'space') return values.join(' ');
    if (mode === 'json') { try { return JSON.stringify(values); } catch (e) { return values.join('\n'); } }
    if (mode === 'unique') {
      var seen = {}, uniq = [];
      values.forEach(function (v) { String(v).split(/\r?\n/).forEach(function (line) { if (!seen[line]) { seen[line] = true; uniq.push(line); } }); });
      return uniq.join('\n');
    }
    if (mode === 'custom') return values.join(String(cfg.separator == null ? '' : cfg.separator).replace(/\\n/g, '\n'));
    return values.join('\n');
  }

  function evaluateLogicNode(node, suppliedInputs, manualOverride, ignoreStoredManual) {
    if (!isLogicNode(node)) return { status: 'error', error: 'Not a logic node', label: 'Error', output: '', branch: '' };
    var cfg = sanitizeNodeLogic(node.tab, node.data && node.data.logic) || defaultLogicConfig(node.tab);
    var vals = logicInputValues(node, suppliedInputs);
    var manualVal = manualOverride != null ? String(manualOverride) : '';
    var storedVal = !ignoreStoredManual && node.data && node.data.input != null && String(node.data.input) !== '' ? String(node.data.input) : '';
    var value = manualVal !== '' ? manualVal : (storedVal !== '' ? storedVal : (vals[0] || ''));
    if (!vals.length && value === '') {
      return { status: 'needs-input', error: 'Pipeline input required', label: 'Needs input', output: '', branch: '' };
    }
    if (node.tab === 'logic-if') {
      var pass = logicTest(value, cfg.op, cfg.value, cfg.caseSensitive);
      return { status: 'complete', output: value, branch: pass ? 'output' : 'output:1', label: pass ? 'True' : 'False', detail: logicConditionLabel(node) };
    }
    if (node.tab === 'logic-filter') {
      var keep = logicTest(value, cfg.op, cfg.value, cfg.caseSensitive);
      return { status: 'complete', output: keep ? value : '', branch: 'output', label: keep ? 'Passed' : 'Filtered out', detail: logicConditionLabel(node) };
    }
    if (node.tab === 'logic-switch') {
      var hay = cfg.caseSensitive ? String(value).trim() : String(value).trim().toLowerCase();
      var matched = -1;
      for (var i = 0; i < 3; i++) {
        var c = String(cfg.cases[i] == null ? '' : cfg.cases[i]).trim();
        if (!c) continue;
        var needle = cfg.caseSensitive ? c : c.toLowerCase();
        if (hay === needle) { matched = i; break; }
      }
      var branch = matched >= 0 ? portKeyFor('output', matched) : 'output:3';
      return { status: 'complete', output: value, branch: branch, label: matched >= 0 ? 'Case ' + (matched + 1) : 'Default', detail: logicConditionLabel(node) };
    }
    if (node.tab === 'logic-merge') {
      var inputVals = suppliedInputs ? vals : logicInputValues(node);
      if (!inputVals.length) {
        return { status: 'needs-input', error: 'Pipeline input required', label: 'Needs input', output: '', branch: '' };
      }
      return { status: 'complete', output: mergeLogicValues(inputVals, cfg), branch: 'output', label: 'Merged ' + inputVals.length, detail: logicConditionLabel(node) };
    }
    return { status: 'error', error: 'Unsupported logic node', label: 'Error', output: '', branch: '' };
  }

  function renderLogicPanel(node, host) {
    if (!host || !node) return;
    var cfg = sanitizeNodeLogic(node.tab, node.data && node.data.logic) || defaultLogicConfig(node.tab);
    if (!node.data) node.data = {};
    if (!node.data.logic) node.data.logic = cfg;
    var id = node.id;
    var html = '<div class="nx-logic-panel" data-logic-tab="' + escHtml(node.tab) + '">';
    if (node.tab === 'logic-if' || node.tab === 'logic-filter') {
      var ops = [['contains', 'Contains'], ['not-contains', 'Does not contain'], ['equals', 'Equals'], ['not-equals', 'Does not equal'], ['starts-with', 'Starts with'], ['ends-with', 'Ends with'], ['regex', 'Matches regex'], ['greater', 'Greater than (number)'], ['less', 'Less than (number)'], ['exists', 'Exists / not empty'], ['not-exists', 'Does not exist'], ['empty', 'Is empty'], ['not-empty', 'Is not empty']];
      html += '<div class="nx-inspector-field"><label class="nx-inspector-field-label" for="nx-logic-op-' + id + '">Condition</label>' +
        '<select class="nx-inspector-field-input" id="nx-logic-op-' + id + '">' + ops.map(function (o) { return '<option value="' + o[0] + '"' + (cfg.op === o[0] ? ' selected' : '') + '>' + escHtml(o[1]) + '</option>'; }).join('') + '</select></div>' +
        '<div class="nx-inspector-field" id="nx-logic-value-field-' + id + '"><label class="nx-inspector-field-label" for="nx-logic-value-' + id + '">Compare value</label>' +
        '<input type="text" class="nx-inspector-field-input" id="nx-logic-value-' + id + '" value="' + escHtml(cfg.value) + '" placeholder="value to test against…" autocomplete="off"></div>' +
        '<label class="nx-logic-check"><input type="checkbox" id="nx-logic-case-' + id + '"' + (cfg.caseSensitive ? ' checked' : '') + '> Case sensitive</label>';
      if (node.tab === 'logic-if') {
        html += '<div class="nx-logic-note">True branch uses the <b>True</b> output port; False branch uses <b>False</b>. Downstream nodes only receive input from the chosen branch.</div>';
      } else {
        html += '<div class="nx-logic-note">Matching input continues through <b>Pass</b>; non-matching input is blocked and becomes empty.</div>';
      }
    } else if (node.tab === 'logic-switch') {
      html += '<div class="nx-inspector-field"><label class="nx-inspector-field-label">Case values</label>' +
        [0, 1, 2].map(function (i) {
          return '<input type="text" class="nx-inspector-field-input nx-logic-case-input" id="nx-logic-caseval-' + id + '-' + i + '" value="' + escHtml(cfg.cases[i] || '') + '" placeholder="Case ' + (i + 1) + ' value…" autocomplete="off">';
        }).join('') + '</div>' +
        '<label class="nx-logic-check"><input type="checkbox" id="nx-logic-case-' + id + '"' + (cfg.caseSensitive ? ' checked' : '') + '> Case sensitive</label>' +
        '<div class="nx-logic-note">Input is compared against each case. A match routes to Case 1, 2 or 3; no match routes to the <b>Default</b> port.</div>';
    } else if (node.tab === 'logic-merge') {
      var modes = [['lines', 'Separate lines'], ['comma', 'Comma separated'], ['space', 'Space separated'], ['json', 'JSON array'], ['unique', 'Unique lines'], ['first', 'First non-empty input'], ['custom', 'Custom separator']];
      html += '<div class="nx-inspector-field"><label class="nx-inspector-field-label" for="nx-logic-mode-' + id + '">Merge mode</label>' +
        '<select class="nx-inspector-field-input" id="nx-logic-mode-' + id + '">' + modes.map(function (m) { return '<option value="' + m[0] + '"' + (cfg.mode === m[0] ? ' selected' : '') + '>' + escHtml(m[1]) + '</option>'; }).join('') + '</select></div>' +
        '<div class="nx-inspector-field" id="nx-logic-sep-field-' + id + '"' + (cfg.mode === 'custom' ? '' : ' hidden') + '><label class="nx-inspector-field-label" for="nx-logic-sep-' + id + '">Custom separator</label>' +
        '<input type="text" class="nx-inspector-field-input" id="nx-logic-sep-' + id + '" value="' + escHtml(cfg.separator) + '" placeholder=", " autocomplete="off"></div>' +
        '<div class="nx-logic-note">Connects to every incoming node and combines their outputs. Manual pipeline input is used when nothing is connected.</div>';
    }
    html += '</div>';
    host.innerHTML = html;
    function saveLogic(nextCfg) {
      if (isNodeReadOnly(node)) { denyNodeReadOnly(node); return; }
      if (!node.data) node.data = {};
      node.data.logic = sanitizeNodeLogic(node.tab, nextCfg);
      var subEl = canvas ? canvas.querySelector('.nx-node[data-node-id="' + id + '"] .nx-node-sub') : null;
      if (subEl) subEl.textContent = nodeDisplaySub(node);
      scheduleSave();
    }
    if (node.tab === 'logic-if' || node.tab === 'logic-filter') {
      var opSel = host.querySelector('#nx-logic-op-' + id);
      var valInput = host.querySelector('#nx-logic-value-' + id);
      var caseBox = host.querySelector('#nx-logic-case-' + id);
      var valField = host.querySelector('#nx-logic-value-field-' + id);
      function onChange() {
        var cur = sanitizeNodeLogic(node.tab, node.data.logic);
        cur.op = opSel.value;
        cur.value = valInput.value;
        cur.caseSensitive = !!(caseBox && caseBox.checked);
        if (valField) valField.hidden = !logicConditionNeedsValue(cur.op);
        saveLogic(cur);
      }
      if (opSel) opSel.addEventListener('change', onChange);
      if (valInput) valInput.addEventListener('input', onChange);
      if (caseBox) caseBox.addEventListener('change', onChange);
      if (valField) valField.hidden = !logicConditionNeedsValue(cfg.op);
    } else if (node.tab === 'logic-switch') {
      var caseBox2 = host.querySelector('#nx-logic-case-' + id);
      function onChangeSwitch() {
        var cur = sanitizeNodeLogic(node.tab, node.data.logic);
        for (var i = 0; i < 3; i++) {
          var inp = host.querySelector('#nx-logic-caseval-' + id + '-' + i);
          cur.cases[i] = inp ? inp.value : '';
        }
        cur.caseSensitive = !!(caseBox2 && caseBox2.checked);
        saveLogic(cur);
      }
      [0, 1, 2].forEach(function (i) {
        var inp = host.querySelector('#nx-logic-caseval-' + id + '-' + i);
        if (inp) inp.addEventListener('input', onChangeSwitch);
      });
      if (caseBox2) caseBox2.addEventListener('change', onChangeSwitch);
    } else if (node.tab === 'logic-merge') {
      var modeSel = host.querySelector('#nx-logic-mode-' + id);
      var sepInput = host.querySelector('#nx-logic-sep-' + id);
      var sepField = host.querySelector('#nx-logic-sep-field-' + id);
      function onChangeMerge() {
        var cur = sanitizeNodeLogic(node.tab, node.data.logic);
        cur.mode = modeSel.value;
        cur.separator = sepInput ? sepInput.value : '\n';
        if (sepField) sepField.hidden = cur.mode !== 'custom';
        saveLogic(cur);
      }
      if (modeSel) modeSel.addEventListener('change', onChangeMerge);
      if (sepInput) sepInput.addEventListener('input', onChangeMerge);
    }
  }

  function currentCollabName() {
    try {
      if (typeof window.odCollabMe === 'function') {
        var me = window.odCollabMe();
        if (me && me.name) return String(me.name).slice(0, 60);
      }
    } catch (e) {}
    return 'Local';
  }

  function currentCollabRole() {
    try { if (typeof window.odCollabRole === 'function') return window.odCollabRole() || 'owner'; } catch (e) {}
    return 'owner';
  }

  function isViewerRole() { return currentCollabRole() === 'viewer'; }

  function graphWriteAllowed(actionLabel) {
    if (isViewerRole()) {
      showToast('Read-only: current collaboration role is Viewer' + (actionLabel ? ' — cannot ' + actionLabel : ''), 'warn');
      announce('Read-only Viewer role');
      return false;
    }
    if (workflowLocked) {
      showToast('Workflow is locked — unlock it before ' + (actionLabel || 'editing'), 'warn');
      announce('Workflow is locked');
      return false;
    }
    return true;
  }

  function isNodeInLockedGroup(node) {
    if (!node) return false;
    return groups.some(function (g) { return g.locked && g.nodeIds && g.nodeIds.indexOf(node.id) >= 0; });
  }

  function isNodeReadOnly(node) {
    if (!node) return false;
    if (workflowLocked) return true;
    if (isViewerRole()) return true;
    if (node.data && node.data.locked) return true;
    if (isNodeInLockedGroup(node)) return true;
    return false;
  }

  function denyNodeReadOnly(node) {
    if (isViewerRole()) { showToast('Read-only: current collaboration role is Viewer', 'warn'); return; }
    if (workflowLocked) { showToast('Workflow is locked — unlock it to edit', 'warn'); return; }
    if (node && isNodeInLockedGroup(node)) { showToast('Node is in a locked group — unlock the group first', 'warn'); return; }
    showToast('Node is locked — unlock it to move or edit', 'warn');
  }

  function canRunSensitiveNode(node) {
    var sensitive = !!(node && node.data && node.data.sensitive);
    if (!sensitive) return true;
    var role = currentCollabRole();
    if (role !== 'owner' && role !== 'editor') {
      showToast('Sensitive node requires Owner or Editor role (current role: ' + role + ')', 'warn');
      announce('Sensitive node requires a higher role');
      return false;
    }
    return true;
  }

  function isNodeLockedById(nodeId) {
    var n = nodes.find(function (x) { return x.id === nodeId; });
    return !!(n && n.data && n.data.locked);
  }

  function toggleNodeLock(nodeId) {
    if (!graphWriteAllowed('lock or unlock nodes')) return;
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node) return;
    if (!node.data) node.data = {};
    node.data.locked = !node.data.locked;
    node.data.lockedBy = node.data.locked ? currentCollabName() : '';
    try {
      var lq = JSON.parse(localStorage.getItem(LOCK_QUEUE_KEY) || '{}') || {};
      lq[node.id] = { locked: !!node.data.locked, lockedBy: node.data.lockedBy, at: Date.now(), by: currentCollabName() };
      localStorage.setItem(LOCK_QUEUE_KEY, JSON.stringify(lq));
    } catch (eLq) {}
    if (typeof scheduleGraphSync === 'function') scheduleGraphSync();
    renderNodes();
    if (inspectorNodeId === nodeId) {
      unmountModuleTab();
      inspectorNodeId = null;
      openInspector(nodeId, true);
    }
    scheduleSave();
    showToast(node.data.locked ? 'Node locked' : 'Node unlocked', 'info');
    announce('Node ' + (node.data.locked ? 'locked' : 'unlocked'));
  }

  function addNodeComment(nodeId, text) {
    var node = nodes.find(function (n) { return n.id === nodeId; });
    var clean = String(text || '').trim().slice(0, 600);
    if (!node || !clean) return false;
    if (!node.data) node.data = {};
    if (!Array.isArray(node.data.comments)) node.data.comments = [];
    node.data.comments = sanitizeNodeComments(node.data.comments);
    node.data.comments.push({
      id: 'c_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
      author: currentCollabName(),
      text: clean,
      at: new Date().toISOString()
    });
    node.data.comments = node.data.comments.slice(-30);
    renderNodes();
    refreshInspectorValues(node);
    scheduleSave();
    announce('Comment added to ' + nodeDisplayTitle(node));
    postNodeCollabEvent({ type: 'comment', nodeId: node.id, nodeTitle: nodeDisplayTitle(node), author: currentCollabName(), text: clean.slice(0, 120), at: Date.now() });
    scheduleGraphSync();
    return true;
  }

  function commentPrompt(nodeId) {
    openTextPrompt('Add node comment', 'Write a note for your team…', '', function (value) {
      if (!addNodeComment(nodeId, value)) showToast('Comment was empty', 'warn');
      else showToast('Comment added', 'success');
    });
  }

  function sanitizeStickyNote(n) {
    if (!n || typeof n !== 'object') return null;
    var text = String(n.text == null ? '' : n.text).trim().slice(0, 1200);
    if (!text) return null;
    return {
      id: String(n.id || ('note_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5))),
      text: text,
      x: Number(n.x) || 0,
      y: Number(n.y) || 0,
      color: /^#[0-9a-f]{6}$/i.test(String(n.color || '')) ? String(n.color) : STICKY_COLORS[0]
    };
  }

  function sanitizeNodeRuns(arr) {
    return Array.isArray(arr) ? arr.filter(function (x) { return x && x.status; }).slice(0, 6).map(function (x) {
      return {
        at: String(x.at || ''),
        status: String(x.status || ''),
        output: String(x.output || '').slice(0, 200),
        error: String(x.error || '').slice(0, 200),
        durationMs: Math.max(0, Number(x.durationMs) || 0)
      };
    }) : [];
  }

  function isNodeBypassed(node) {
    return !!(node && node.data && node.data.bypassed);
  }

  function toggleNodeBypass(nodeId) {
    if (!graphWriteAllowed('toggle bypass')) return;
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node) return;
    if (!node.data) node.data = {};
    node.data.bypassed = !node.data.bypassed;
    if (node.data.bypassed) {
      var statusEl = document.getElementById('nx-status-' + nodeId);
      var labelEl = statusEl ? statusEl.querySelector('.nx-node-status-label') : null;
      if (labelEl) labelEl.textContent = 'Bypassed';
    }
    renderNodes();
    refreshInspectorValues(node);
    scheduleSave();
    showToast(node.data.bypassed ? 'Node bypassed' : 'Node enabled', 'info');
    announce('Node ' + (node.data.bypassed ? 'bypassed' : 'enabled'));
  }

  function nodeLastRunStatus(node) {
    var runs = sanitizeNodeRuns(node && node.data && node.data.runs);
    return runs.length ? runs[0].status : '';
  }

  function triggerLabel(t) {
    t = sanitizeNodeTrigger(t);
    var base = 'Manual only';
    if (t.type === 'input') base = 'Auto-run on input change';
    else if (t.type === 'complete') base = 'Auto-run when upstream completes';
    else if (t.type === 'interval') base = 'Auto-run every ' + t.seconds + ' s';
    if (t.type !== 'none' && t.paused) base += ' (paused)';
    return base;
  }

  function clearNodeTriggerTimer(nodeId) {
    if (triggerIntervals[nodeId]) { clearInterval(triggerIntervals[nodeId].timer || triggerIntervals[nodeId]); delete triggerIntervals[nodeId]; }
    if (triggerInputTimers[nodeId]) { clearTimeout(triggerInputTimers[nodeId]); delete triggerInputTimers[nodeId]; }
  }

  function loadSchedulerState() {
    try {
      var raw = localStorage.getItem(SCHEDULER_KEY);
      schedulerState = raw ? JSON.parse(raw) : {};
      if (!schedulerState || typeof schedulerState !== 'object') schedulerState = {};
    } catch (e) { schedulerState = {}; }
  }

  function openSchedulerMirrorDB() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error('IndexedDB unavailable')); return; }
      var req = indexedDB.open('hugin_nodes_scheduler', 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains('state')) db.createObjectStore('state');
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('IndexedDB open failed')); };
    });
  }

  function mirrorSchedulerToBackground() {
    if (schedulerMirrorTimer) clearTimeout(schedulerMirrorTimer);
    schedulerMirrorTimer = setTimeout(function () {
      schedulerMirrorTimer = null;
      var active = [];
      var nextAt = Infinity;
      nodes.forEach(function (n) {
        var trig = sanitizeNodeTrigger(n.data && n.data.trigger);
        if (trig.type !== 'interval' || trig.paused || isNodeBypassed(n) || (n.data && n.data.locked)) return;
        var entry = schedulerState[n.id];
        var due = entry && entry.nextAt ? Number(entry.nextAt) : Date.now() + trig.seconds * 1000;
        if (due < nextAt) nextAt = due;
        active.push({ nodeId: n.id, title: nodeDisplayTitle(n), seconds: trig.seconds, nextAt: due });
      });
      var summary = { updatedAt: Date.now(), armed: isBackgroundSyncArmed(), nextAt: isFinite(nextAt) ? nextAt : 0, triggers: active.slice(0, 40), url: './Hugin_Nodes.html#triggers' };
      try {
        openSchedulerMirrorDB().then(function (db) {
          try {
            var tx = db.transaction('state', 'readwrite');
            tx.objectStore('state').put(summary, 'schedule');
            tx.oncomplete = function () { try { db.close(); } catch (e) {} };
          } catch (e) { try { db.close(); } catch (e2) {} }
        }).catch(function () {});
      } catch (e) {}
      try { if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ type: 'hugin-schedule', summary: summary }); } catch (e3) {}
    }, 300);
  }

  function saveSchedulerState() {
    try { localStorage.setItem(SCHEDULER_KEY, JSON.stringify(schedulerState)); } catch (e) {}
    mirrorSchedulerToBackground();
  }

  function isBackgroundSyncArmed() {
    try { return localStorage.getItem(BGSYNC_KEY) === '1'; } catch (e) { return false; }
  }

  function backgroundSyncStatusText() {
    var armed = isBackgroundSyncArmed();
    if (!('serviceWorker' in navigator)) return armed ? 'Armed · service worker unavailable on this origin' : 'Foreground + catch-up on reopen';
    if (!armed) return 'Foreground + catch-up on reopen';
    if (!('periodicSync' in (window.ServiceWorkerRegistration ? ServiceWorkerRegistration.prototype : {}))) return 'Armed · periodic background sync not supported in this browser';
    return 'Armed · PWA periodic background sync registered';
  }

  function registerTriggerBackgroundSync() {
    if (!('serviceWorker' in navigator)) { showToast('Service workers are unavailable on this origin; missed triggers are caught up when the app reopens', 'warn'); return Promise.resolve(false); }
    var p = Promise.resolve();
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try { p = Notification.requestPermission().catch(function () { return Notification.permission; }); } catch (e) { p = Promise.resolve(Notification.permission); }
    }
    return p.then(function () {
      return navigator.serviceWorker.ready;
    }).then(function (reg) {
      var tasks = [];
      if ('periodicSync' in reg) {
        try {
          tasks.push(reg.periodicSync.register('hugin-trigger-check', { minInterval: 60 * 1000 }).catch(function () {}));
        } catch (e1) {}
      }
      if ('sync' in reg) {
        try { tasks.push(reg.sync.register('hugin-trigger-sync').catch(function () {})); } catch (e2) {}
      }
      return Promise.all(tasks).then(function () {
        localStorage.setItem(BGSYNC_KEY, '1');
        try {
          if (navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ type: 'hugin-schedule', summary: { armed: true, updatedAt: Date.now(), url: './Hugin_Nodes.html#triggers' } });
        } catch (e3) {}
        mirrorSchedulerToBackground();
        showToast('Background trigger notifications armed where the browser supports PWA background sync; missed triggers always catch up on reopen', 'success');
        announce('Background trigger sync armed');
        if (triggerPanelEl) renderTriggerDashboard();
        return true;
      });
    }).catch(function () {
      showToast('Could not register background sync; foreground timers and reopen catch-up remain active', 'warn');
      return false;
    });
  }

  function runTriggerExecution(nodeId, reason, missedCount) {
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node) return Promise.resolve(false);
    if (isNodeInSandboxZone(node)) return Promise.resolve(false);
    var trig = sanitizeNodeTrigger(node.data && node.data.trigger);
    if (trig.type === 'none' || trig.paused || isNodeBypassed(node) || (node.data && node.data.locked)) return Promise.resolve(false);
    if (pipelineRunning || node._triggerBusy) return Promise.resolve(false);
    if (trig.type === 'interval') {
      var prev = schedulerState[nodeId] || {};
      schedulerState[nodeId] = {
        seconds: trig.seconds,
        nextAt: Date.now() + trig.seconds * 1000,
        lastFiredAt: Date.now(),
        lastReason: reason || 'timer',
        lastMissed: missedCount || 0
      };
      saveSchedulerState();
    }
    node._triggerBusy = true;
    if (reason === 'catch-up') {
      showToast('Catching up ' + (missedCount > 1 ? missedCount + ' missed runs of ' : 'missed run: ') + nodeDisplayTitle(node), 'info');
      announce('Catching up missed trigger for ' + nodeDisplayTitle(node));
    }
    return executeNode(nodeId).then(function (ok) { node._triggerBusy = false; if (triggerPanelEl) renderTriggerDashboard(); return ok; }, function () { node._triggerBusy = false; return false; });
  }

  function checkMissedTriggers(reason) {
    var now = Date.now();
    var queue = [];
    var changed = false;
    nodes.forEach(function (n) {
      var trig = sanitizeNodeTrigger(n.data && n.data.trigger);
      if (trig.type === 'interval') {
        if (trig.paused || isNodeBypassed(n) || (n.data && n.data.locked) || isNodeInSandboxZone(n)) {
          if (schedulerState[n.id]) { delete schedulerState[n.id]; changed = true; }
          return;
        }
        var e = schedulerState[n.id];
        if (!e || e.seconds !== trig.seconds) {
          schedulerState[n.id] = { seconds: trig.seconds, nextAt: now + trig.seconds * 1000, lastFiredAt: e && e.lastFiredAt || 0, lastReason: '', lastMissed: 0 };
          changed = true;
          return;
        }
        if (Number(e.nextAt) <= now) {
          var span = trig.seconds * 1000;
          var missed = Math.max(1, Math.floor((now - Number(e.nextAt)) / span) + 1);
          e.lastMissed = missed;
          e.lastReason = reason || 'catch-up';
          e.nextAt = now + span;
          changed = true;
          queue.push({ id: n.id, missed: missed });
        }
      }
    });
    Object.keys(schedulerState).forEach(function (id) {
      if (!nodes.some(function (n) { return n.id === id; })) { delete schedulerState[id]; changed = true; }
    });
    if (changed) saveSchedulerState();
    if (queue.length) {
      var idx = 0;
      var next = function () {
        if (idx >= queue.length) { if (triggerPanelEl) renderTriggerDashboard(); return; }
        var item = queue[idx++];
        runTriggerExecution(item.id, 'catch-up', item.missed).then(function () { setTimeout(next, 60); }, function () { setTimeout(next, 60); });
      };
      setTimeout(next, 650);
    }
  }

  function resetTriggerSchedule(nodeId) {
    if (schedulerState[nodeId]) { delete schedulerState[nodeId]; saveSchedulerState(); }
  }

  function syncNodeTriggerTimers() {
    var desired = {};
    nodes.forEach(function (n) {
      var trig = sanitizeNodeTrigger(n.data && n.data.trigger);
      if (trig.type === 'interval' && !trig.paused && !isNodeBypassed(n) && !(n.data && n.data.locked) && !isNodeInSandboxZone(n)) desired[n.id] = trig.seconds;
    });
    Object.keys(triggerIntervals).forEach(function (id) {
      var entry = triggerIntervals[id];
      if (!desired[id] || !entry || entry.seconds !== desired[id]) {
        clearInterval(entry && entry.timer ? entry.timer : entry);
        delete triggerIntervals[id];
      }
    });
    Object.keys(desired).forEach(function (nodeId) {
      if (!schedulerState[nodeId] || schedulerState[nodeId].seconds !== desired[nodeId]) {
        schedulerState[nodeId] = { seconds: desired[nodeId], nextAt: Date.now() + desired[nodeId] * 1000, lastFiredAt: schedulerState[nodeId] && schedulerState[nodeId].lastFiredAt || 0, lastReason: '', lastMissed: 0 };
        saveSchedulerState();
      }
      if (triggerIntervals[nodeId]) return;
      var timer = setInterval(function () {
        runTriggerExecution(nodeId, 'timer');
      }, desired[nodeId] * 1000);
      triggerIntervals[nodeId] = { timer: timer, seconds: desired[nodeId] };
    });
    nodes.forEach(function (n) {
      var trig = sanitizeNodeTrigger(n.data && n.data.trigger);
      if (trig.type === 'interval' && (trig.paused || isNodeBypassed(n) || (n.data && n.data.locked) || isNodeInSandboxZone(n)) && schedulerState[n.id]) {
        delete schedulerState[n.id];
        saveSchedulerState();
      }
    });
    if (triggerPanelEl) renderTriggerDashboard();
  }

  function scheduleInputTrigger(nodeId) {
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node || isNodeBypassed(node) || (node.data && node.data.locked) || isNodeInSandboxZone(node) || pipelineRunning) return;
    var trig = sanitizeNodeTrigger(node.data && node.data.trigger);
    if (trig.type !== 'input' || trig.paused) return;
    if (triggerInputTimers[nodeId]) clearTimeout(triggerInputTimers[nodeId]);
    triggerInputTimers[nodeId] = setTimeout(function () {
      triggerInputTimers[nodeId] = null;
      var n = nodes.find(function (x) { return x.id === nodeId; });
      if (!n || isNodeBypassed(n) || (n.data && n.data.locked) || pipelineRunning || n._triggerBusy) return;
      n._triggerBusy = true;
      executeNode(nodeId).then(function () { n._triggerBusy = false; }, function () { n._triggerBusy = false; });
    }, 700);
  }

  function notifyCompleteTriggers(sourceId) {
    if (!nodes.some(function (n) { return n.id === sourceId; })) return;
    connections.forEach(function (c) {
      var e = logicalConnectionEnds(c);
      if (e.src !== sourceId) return;
      var target = nodes.find(function (n) { return n.id === e.dst; });
      if (!target) return;
      if (isNodeInSandboxZone(target)) return;
      var trig = sanitizeNodeTrigger(target.data && target.data.trigger);
      if (trig.type !== 'complete' || trig.paused || isNodeBypassed(target) || (target.data && target.data.locked) || pipelineRunning) return;
      setTimeout(function () {
        var t = nodes.find(function (n) { return n.id === target.id; });
        if (!t || isNodeBypassed(t) || (t.data && t.data.locked) || pipelineRunning || t._triggerBusy) return;
        t._triggerBusy = true;
        executeNode(t.id).then(function () { t._triggerBusy = false; }, function () { t._triggerBusy = false; });
      }, 150);
    });
  }

  function retryFailedNodes() {
    if (pipelineRunning) { showToast('A workflow is already running', 'warn'); return; }
    var failed = nodes.filter(function (n) {
      var st = nodeLastRunStatus(n);
      return !isNodeBypassed(n) && (st === 'error' || st === 'needs-input');
    });
    if (!failed.length) { showToast('No failed nodes to retry', 'info'); announce('No failed nodes to retry'); return; }
    var idx = 0;
    function next() {
      if (idx >= failed.length) { showToast('Retried ' + failed.length + ' failed node' + (failed.length === 1 ? '' : 's'), 'success'); return; }
      var node = failed[idx++];
      executeNode(node.id).then(function () { setTimeout(next, 50); }, function () { setTimeout(next, 50); });
    }
    next();
  }

  function recordNodeRun(node, status, errorText, durationMs, outputOverride) {
    if (!node) return;
    if (!node.data) node.data = {};
    if (!Array.isArray(node.data.runs)) node.data.runs = [];
    var out = outputOverride != null ? String(outputOverride) : (node.data.output != null ? String(node.data.output) : '');
    if (privacy.redact || (node.data && node.data.sensitive)) { out = maskSensitiveText(out); errorText = maskSensitiveText(errorText || ''); }
    node.data.runs.unshift({
      at: new Date().toISOString(),
      status: String(status || 'complete'),
      output: out.slice(0, 200),
      error: String(errorText || '').slice(0, 200),
      durationMs: Math.max(0, Math.round(Number(durationMs) || 0))
    });
    if (node.data.runs.length > 6) node.data.runs.length = 6;
  }

  function renderNodeRunHistory(node) {
    if (!node) return;
    var host = document.getElementById('nx-run-history-' + node.id);
    if (!host) return;
    var runs = sanitizeNodeRuns(node.data && node.data.runs);
    if (!runs.length) {
      host.innerHTML = '<div class="nx-run-none">No runs yet. Double-click a node or press Run.</div>';
      return;
    }
    host.innerHTML = runs.map(function (r) {
      var status = r.status === 'complete' ? 'Complete' : (r.status === 'error' ? 'Error' : (r.status === 'needs-input' ? 'Needs input' : (r.status === 'bypassed' ? 'Bypassed' : (r.status === 'sandbox' ? 'Sandbox' : r.status))));
      var cls = r.status === 'complete' ? 'complete' : (r.status === 'error' ? 'error' : (r.status === 'bypassed' ? 'bypassed' : (r.status === 'sandbox' ? 'sandbox' : 'needs-input')));
      var time = r.at;
      try { if (r.at) time = new Date(r.at).toLocaleString(); } catch (e) {}
      var detail = privacyDisplay(r.error ? r.error : (r.output ? r.output : 'No output captured'), node);
      return '<div class="nx-run-item">' +
        '<span class="nx-run-badge ' + cls + '">' + escHtml(status) + '</span>' +
        '<div class="nx-run-copy"><span class="nx-run-time">' + escHtml(time) + (r.durationMs ? ' · ' + escHtml(String(r.durationMs)) + ' ms' : '') + '</span>' +
        '<span class="nx-run-detail">' + escHtml(detail) + '</span></div>' +
      '</div>';
    }).join('');
  }

  function primaryPipelineValue(node) {
    var val = '';
    (node && node.inputs || []).some(function (inp) {
      var src = nodes.find(function (n) { return n.id === inp.from; });
      if (!src) return false;
      var v = nodePortOutputValue(src, inp.fromPort || 'output');
      if (v !== '') { val = String(v); return true; }
      return false;
    });
    if (!val && node && node.data && node.data.input != null) val = String(node.data.input);
    return val;
  }

  function sandboxUpstreamValues(node) {
    var vals = [];
    (node.inputs || []).forEach(function (inp) {
      var src = nodes.find(function (n) { return n.id === inp.from; });
      if (!src) return;
      var v = nodePortOutputValue(src, inp.fromPort || 'output');
      if (v !== '' && vals.indexOf(String(v)) < 0) vals.push(String(v));
    });
    var manual = node.data && node.data.input != null ? String(node.data.input) : '';
    if (manual !== '' && vals.indexOf(manual) < 0) vals.push(manual);
    return vals;
  }

  function evaluateSandboxedNode(node) {
    var vals = sandboxUpstreamValues(node);
    var manual = node.data && node.data.input != null ? String(node.data.input) : '';
    var primary = vals.length ? vals[0] : manual;
    if (isLogicNode(node)) {
      var lr = evaluateLogicNode(node, vals, undefined, true);
      if (lr.status === 'needs-input') return { status: 'needs-input', output: '', branch: '', label: 'Needs input', detail: 'Sandbox preview needs pipeline input.' };
      if (lr.status === 'error') return { status: 'error', output: '', branch: '', label: 'Sandbox error', detail: lr.error || 'Logic error in sandbox preview.' };
      return { status: 'complete', output: lr.output || '', branch: lr.branch || '', label: 'Sandbox ' + (lr.label || 'logic'), detail: 'Sandbox logic preview — no live downstream side effects outside the zone.' };
    }
    if (isTransformNode(node)) {
      var tr = evaluateTransformNode(node, vals);
      if (tr.status === 'needs-input') return { status: 'needs-input', output: '', branch: '', label: 'Needs input', detail: tr.detail || 'Sandbox transform needs input.' };
      if (tr.status === 'error') return { status: 'error', output: '', branch: '', label: 'Sandbox error', detail: tr.detail || 'Transform error in sandbox preview.' };
      return { status: 'complete', output: tr.output || '', branch: '', label: 'Sandbox ' + (tr.label || 'transform'), detail: 'Sandbox transform preview — local only.' };
    }
    if (isTableNode(node)) {
      var tb = evaluateTableNode(node, vals, true);
      return { status: 'complete', output: tb.output || '', branch: '', label: 'Sandbox ' + (tb.label || 'table'), detail: 'Sandbox table preview — changes are not committed to live output.' };
    }
    if (node.tab === 'batch-tab') {
      return { status: 'complete', output: String(primary || ''), branch: '', label: 'Sandbox batch', detail: 'Sandbox: batch subworkflow is not executed live; preview only.' };
    }
    var runner = MODULE_RUNNERS[node.tab];
    if (runner && runner.requiresInput && !String(primary || '').trim()) {
      return { status: 'needs-input', output: '', branch: '', label: 'Needs input', detail: 'Sandbox module requires pipeline input; no live module was run.' };
    }
    var existingOut = node.data && node.data.output != null ? String(node.data.output) : '';
    var simOut = String(primary || existingOut || '');
    var detail = isSubflowNode(node) ? 'Sandbox: subworkflow not executed live; preview only.' : (TABS[node.tab] && TABS[node.tab].extension ? 'Sandbox: extension callback not executed live; preview only.' : 'Sandbox preview — module not executed; no network, helper-server or external requests were sent.');
    return { status: 'complete', output: simOut, branch: '', label: 'Sandbox', detail: detail };
  }

  function runNode(nodeId) {
    return new Promise(function (resolve) {
      var node = nodes.find(function (n) { return n.id === nodeId; });
      if (!node) { resolve(false); return; }
      if (!canRunSensitiveNode(node)) { resolve(false); return; }
      node._runToken = (node._runToken || 0) + 1;
      var token = node._runToken;
      var runStartedAt = Date.now();
      var runLabel = nodeDisplayTitle(node);
      if (isNodeBypassed(node)) {
        var passVal = node.data && node.data.input != null ? String(node.data.input) : '';
        if (!passVal && node.inputs.length) {
          var firstInp = node.inputs[0];
          var srcNode = nodes.find(function (n) { return n.id === firstInp.from; });
          if (srcNode && srcNode.data && srcNode.data.output != null) passVal = nodePortOutputValue(srcNode, firstInp.fromPort || 'output');
        }
        if (!node.data) node.data = {};
        node.data.output = passVal;
        node.data.branch = '';
        setNodeStatus(nodeId, 'idle', 'Bypassed');
        recordNodeRun(node, 'bypassed', 'Bypassed — passthrough', Date.now() - runStartedAt);
        syncNode(nodeId);
        notifyCompleteTriggers(nodeId);
        scheduleSave();
        resolve(true);
        return;
      }
      if (isNodeInSandboxZone(node)) {
        setNodeStatus(nodeId, 'running', 'Sandbox…');
        if (!pipelineRunning) announce('Sandbox run ' + runLabel);
        if (!node.data) node.data = {};
        node.data.sandboxPreview = '';
        node.data.sandboxBranch = '';
        var sbRes = evaluateSandboxedNode(node);
        if (sbRes.status === 'needs-input') {
          setNodeStatus(nodeId, 'needs-input', 'Needs input');
          recordNodeRun(node, 'sandbox', sbRes.detail || 'Sandbox input required', Date.now() - runStartedAt, '');
          if (!pipelineRunning) { showToast(runLabel + ' · sandbox needs pipeline input', 'warn'); announce(runLabel + ' sandbox needs input'); }
          if (inspectorNodeId === nodeId) refreshInspectorValues(node);
          scheduleSave();
          resolve(false);
          return;
        }
        if (sbRes.status === 'error') {
          setNodeStatus(nodeId, 'error', 'Sandbox error');
          recordNodeRun(node, 'sandbox', sbRes.detail || 'Sandbox error', Date.now() - runStartedAt, '');
          if (!pipelineRunning) showToast(runLabel + ' · ' + (sbRes.detail || 'Sandbox error'), 'error');
          if (inspectorNodeId === nodeId) refreshInspectorValues(node);
          scheduleSave();
          resolve(false);
          return;
        }
        node.data.sandboxPreview = sbRes.output != null ? String(sbRes.output) : '';
        node.data.sandboxBranch = sbRes.branch || '';
        node.data.sandboxDetail = sbRes.detail || '';
        node.data.sandboxLastAt = new Date().toISOString();
        setNodeStatus(nodeId, 'complete', 'Sandbox');
        recordNodeRun(node, 'sandbox', sbRes.detail || '', Date.now() - runStartedAt, node.data.sandboxPreview);
        if (!pipelineRunning) { showToast(runLabel + ' ran in sandbox preview — no live execution', 'info'); announce(runLabel + ' sandbox preview'); }
        if (inspectorNodeId === nodeId) refreshInspectorValues(node);
        renderNodes();
        syncNode(nodeId);
        scheduleSave();
        resolve(true);
        return;
      }
      if (node.tab === 'http-tab') {
        var httpCfg = sanitizeHttpConfig(node.data && node.data.http);
        var httpPrimary = primaryPipelineValue(node);
        var httpUrl = httpCfg.url || httpPrimary.trim();
        var httpBody = httpCfg.body;
        if (!httpBody && httpCfg.url && httpPrimary.trim() && httpCfg.method !== 'GET') httpBody = httpPrimary.trim();
        if (!/^https?:\/\//i.test(httpUrl)) {
          setNodeStatus(nodeId, 'error', 'Needs URL');
          recordNodeRun(node, 'error', 'Enter an http(s) URL', Date.now() - runStartedAt);
          if (!pipelineRunning) showToast(runLabel + ': enter an http(s) URL', 'warn');
          scheduleSave();
          resolve(false);
          return;
        }
        var httpHeaders = {};
        if (httpCfg.headers && httpCfg.headers.trim()) {
          try {
            var parsedHeaders = JSON.parse(httpCfg.headers);
            if (!parsedHeaders || typeof parsedHeaders !== 'object' || Array.isArray(parsedHeaders)) throw new Error('Headers must be a JSON object');
            Object.keys(parsedHeaders).forEach(function (k) { httpHeaders[k] = String(parsedHeaders[k]); });
          } catch (hErr) {
            setNodeStatus(nodeId, 'error', 'Bad headers');
            recordNodeRun(node, 'error', 'Headers JSON: ' + String(hErr && hErr.message || hErr), Date.now() - runStartedAt);
            if (!pipelineRunning) showToast(runLabel + ': invalid headers JSON', 'error');
            scheduleSave();
            resolve(false);
            return;
          }
        }
        if (typeof fetch !== 'function') {
          setNodeStatus(nodeId, 'error', 'No fetch');
          recordNodeRun(node, 'error', 'fetch is not available in this browser', Date.now() - runStartedAt);
          scheduleSave();
          resolve(false);
          return;
        }
        setNodeStatus(nodeId, 'running', 'Requesting…');
        if (!pipelineRunning) announce('HTTP ' + httpCfg.method + ' ' + runLabel);
        var httpController = typeof AbortController === 'function' ? new AbortController() : null;
        var httpTimedOut = false;
        var httpTimer = setTimeout(function () { httpTimedOut = true; if (httpController) { try { httpController.abort(); } catch (aErr) {} } }, httpCfg.timeout * 1000);
        var httpOpts = { method: httpCfg.method, headers: httpHeaders, cache: 'no-store', redirect: 'follow' };
        if (httpBody && httpCfg.method !== 'GET') httpOpts.body = httpBody;
        if (httpController) httpOpts.signal = httpController.signal;
        fetch(httpUrl, httpOpts).then(function (res) {
          return res.text().then(function (text) { return { res: res, text: text }; });
        }).then(function (out) {
          clearTimeout(httpTimer);
          if (node._runToken !== token) { resolve(false); return; }
          if (!node.data) node.data = {};
          node.data.http = sanitizeHttpConfig({ method: httpCfg.method, url: httpUrl, headers: httpCfg.headers, body: httpCfg.body, timeout: httpCfg.timeout });
          node.data.httpStatus = out.res.status;
          node.data.httpStatusText = out.res.statusText || '';
          node.data.httpFetchedAt = new Date().toISOString();
          node.data.lastRun = new Date().toISOString();
          node.data.output = String(out.text || '').slice(0, 200000);
          var httpOk = !!out.res.ok;
          setNodeStatus(nodeId, httpOk ? 'complete' : 'error', 'HTTP ' + out.res.status);
          recordNodeRun(node, httpOk ? 'complete' : 'error', httpOk ? '' : ('HTTP ' + out.res.status + (out.res.statusText ? ' ' + out.res.statusText : '')), Date.now() - runStartedAt);
          if (!pipelineRunning) {
            showToast(runLabel + ' · HTTP ' + out.res.status, httpOk ? 'success' : 'error');
            announce(runLabel + ' responded HTTP ' + out.res.status);
          }
          if (inspectorNodeId === nodeId) {
            var httpHost0 = document.getElementById('nx-module-host');
            if (httpHost0) renderHttpPanel(node, httpHost0);
            refreshInspectorValues(node);
          }
          renderNodes();
          syncNode(nodeId);
          if (httpOk) notifyCompleteTriggers(nodeId);
          scheduleSave();
          resolve(httpOk);
        }).catch(function (err) {
          clearTimeout(httpTimer);
          if (node._runToken !== token) { resolve(false); return; }
          var httpErrMsg = httpTimedOut ? ('Request timed out after ' + httpCfg.timeout + 's') : String(err && err.message || err || 'Request failed');
          setNodeStatus(nodeId, 'error', 'Request failed');
          recordNodeRun(node, 'error', httpErrMsg, Date.now() - runStartedAt);
          if (!pipelineRunning) showToast(runLabel + ': ' + httpErrMsg, 'error');
          if (inspectorNodeId === nodeId) {
            var httpHostErr = document.getElementById('nx-module-host');
            if (httpHostErr) renderHttpPanel(node, httpHostErr);
            refreshInspectorValues(node);
          }
          scheduleSave();
          resolve(false);
        });
        return;
      }
      if (node.tab === 'delay-tab') {
        var delaySecs = sanitizeDelaySeconds(node.data && node.data.delaySeconds);
        var delayPass = primaryPipelineValue(node);
        if (!delayPass && node.data && node.data.output != null) delayPass = String(node.data.output);
        setNodeStatus(nodeId, 'running', 'Waiting ' + delaySecs + 's…');
        if (!pipelineRunning) announce(runLabel + ' waiting ' + delaySecs + ' seconds');
        setTimeout(function () {
          if (node._runToken !== token) { resolve(false); return; }
          if (!node.data) node.data = {};
          node.data.lastRun = new Date().toISOString();
          node.data.output = String(delayPass == null ? '' : delayPass);
          if (node.data.output) monitorNodeSignal(node);
          setNodeStatus(nodeId, 'complete', 'Complete');
          recordNodeRun(node, 'complete', '', Date.now() - runStartedAt);
          if (!pipelineRunning) { showToast(runLabel + ' waited ' + delaySecs + 's', 'success'); announce(runLabel + ' complete after wait'); }
          if (inspectorNodeId === nodeId) {
            var delayHost0 = document.getElementById('nx-module-host');
            if (delayHost0) renderDelayPanel(node, delayHost0);
            refreshInspectorValues(node);
          }
          renderNodes();
          syncNode(nodeId);
          notifyCompleteTriggers(nodeId);
          scheduleSave();
          resolve(true);
        }, Math.max(100, Math.round(delaySecs * 1000)));
        return;
      }
      if (isLogicNode(node)) {
        setNodeStatus(nodeId, 'running', 'Evaluating…');
        if (!pipelineRunning) announce('Evaluating ' + runLabel);
        var logicRes = evaluateLogicNode(node);
        if (logicRes.status === 'needs-input') {
          setNodeStatus(nodeId, 'needs-input', 'Needs input');
          recordNodeRun(node, 'needs-input', 'Pipeline input required', Date.now() - runStartedAt);
          if (!pipelineRunning) { showToast(runLabel + ' needs pipeline input', 'warn'); announce(runLabel + ' needs input'); }
          if (inspectorNodeId === nodeId) refreshInspectorValues(node);
          scheduleSave();
          resolve(false);
          return;
        }
        if (!node.data) node.data = {};
        if (logicRes.status === 'error') {
          setNodeStatus(nodeId, 'error', 'Error');
          recordNodeRun(node, 'error', logicRes.error || 'Logic error', Date.now() - runStartedAt);
          if (!pipelineRunning) showToast(runLabel + ': ' + (logicRes.error || 'Logic error'), 'error');
          if (inspectorNodeId === nodeId) refreshInspectorValues(node);
          scheduleSave();
          resolve(false);
          return;
        }
        node.data.lastRun = new Date().toISOString();
        node.data.output = logicRes.output;
        node.data.branch = logicRes.branch;
        setNodeStatus(nodeId, 'complete', logicRes.label || 'Complete');
        recordNodeRun(node, 'complete', '', Date.now() - runStartedAt);
        if (!pipelineRunning) { showToast(runLabel + ' · ' + logicRes.label, 'success'); announce(runLabel + ' · ' + logicRes.label); }
        if (inspectorNodeId === nodeId) refreshInspectorValues(node);
        renderNodes();
        syncNode(nodeId);
        notifyCompleteTriggers(nodeId);
        scheduleSave();
        resolve(true);
        return;
      }
      if (isTransformNode(node)) {
        setNodeStatus(nodeId, 'running', 'Transforming…');
        var trRes = evaluateTransformNode(node);
        if (trRes.status === 'needs-input') {
          setNodeStatus(nodeId, 'needs-input', 'Needs input');
          recordNodeRun(node, 'needs-input', trRes.detail || 'Pipeline input required', Date.now() - runStartedAt);
          if (!pipelineRunning) { showToast(runLabel + ' needs pipeline input', 'warn'); announce(runLabel + ' needs input'); }
          if (inspectorNodeId === nodeId) refreshInspectorValues(node);
          scheduleSave();
          resolve(false);
          return;
        }
        if (!node.data) node.data = {};
        if (trRes.status === 'error') {
          setNodeStatus(nodeId, 'error', 'Error');
          recordNodeRun(node, 'error', trRes.detail || 'Transform error', Date.now() - runStartedAt);
          if (!pipelineRunning) showToast(runLabel + ': ' + (trRes.detail || 'Transform error'), 'error');
          if (inspectorNodeId === nodeId) refreshInspectorValues(node);
          scheduleSave();
          resolve(false);
          return;
        }
        node.data.lastRun = new Date().toISOString();
        node.data.output = trRes.output;
        node.data.branch = '';
        setNodeStatus(nodeId, 'complete', 'Complete');
        recordNodeRun(node, 'complete', '', Date.now() - runStartedAt);
        if (!pipelineRunning) { showToast(runLabel + ' · ' + trRes.label, 'success'); announce(runLabel + ' transformed'); }
        if (inspectorNodeId === nodeId) refreshInspectorValues(node);
        renderNodes();
        syncNode(nodeId);
        notifyCompleteTriggers(nodeId);
        scheduleSave();
        resolve(true);
        return;
      }
      if (isTableNode(node)) {
        setNodeStatus(nodeId, 'running', 'Building table…');
        var tbRes = evaluateTableNode(node);
        if (!node.data) node.data = {};
        node.data.lastRun = new Date().toISOString();
        node.data.output = tbRes.output;
        node.data.branch = '';
        setNodeStatus(nodeId, 'complete', tbRes.label);
        recordNodeRun(node, 'complete', '', Date.now() - runStartedAt);
        if (!pipelineRunning) { showToast(runLabel + ' · ' + tbRes.label, 'success'); announce(runLabel + ' built'); }
        if (inspectorNodeId === nodeId) { refreshInspectorValues(node); renderTablePanel(node, document.getElementById('nx-module-host')); }
        renderNodes();
        syncNode(nodeId);
        notifyCompleteTriggers(nodeId);
        scheduleSave();
        resolve(true);
        return;
      }
      if (TABS[node.tab] && TABS[node.tab].extension) {
        setNodeStatus(nodeId, 'running', 'Running extension…');
        var extVals = (node.inputs || []).map(function (inp) { var src = nodes.find(function (n) { return n.id === inp.from; }); return src ? nodePortOutputValue(src, inp.fromPort || 'output') : ''; }).filter(function (v) { return v !== ''; });
        Promise.resolve(evaluateExtensionNode(node, undefined)).then(function (er) {
          if (node._runToken !== token) { resolve(false); return; }
          if (!node.data) node.data = {};
          if (er.status === 'needs-input') {
            setNodeStatus(nodeId, 'needs-input', 'Needs input');
            recordNodeRun(node, 'needs-input', er.detail || 'Pipeline input required', Date.now() - runStartedAt);
            if (!pipelineRunning) showToast(runLabel + ' needs pipeline input', 'warn');
            if (inspectorNodeId === nodeId) refreshInspectorValues(node);
            scheduleSave(); resolve(false); return;
          }
          if (er.status === 'error') {
            setNodeStatus(nodeId, 'error', 'Error');
            recordNodeRun(node, 'error', er.detail || 'Extension error', Date.now() - runStartedAt);
            if (!pipelineRunning) showToast(runLabel + ': ' + (er.detail || 'Extension error'), 'error');
            if (inspectorNodeId === nodeId) refreshInspectorValues(node);
            scheduleSave(); resolve(false); return;
          }
          node.data.lastRun = new Date().toISOString();
          node.data.output = er.output != null ? String(er.output) : '';
          node.data.branch = '';
          setNodeStatus(nodeId, 'complete', 'Complete');
          recordNodeRun(node, 'complete', '', Date.now() - runStartedAt);
          if (!pipelineRunning) { showToast(runLabel + ' · ' + (er.label || 'Extension complete'), 'success'); announce(runLabel + ' complete'); }
          if (inspectorNodeId === nodeId) refreshInspectorValues(node);
          renderNodes();
          syncNode(nodeId);
          notifyCompleteTriggers(nodeId);
          scheduleSave();
          resolve(true);
        }, function (err) {
          setNodeStatus(nodeId, 'error', 'Error');
          recordNodeRun(node, 'error', String(err && err.message || err), Date.now() - runStartedAt);
          scheduleSave(); resolve(false);
        });
        return;
      }
      if (node.tab === 'batch-tab') {
        setNodeStatus(nodeId, 'running', 'Running batch…');
        if (!pipelineRunning) announce('Running batch ' + runLabel);
        runBatchNode(node).then(function (br) {
          if (node._runToken !== token) { resolve(false); return; }
          if (!node.data) node.data = {};
          if (br.needsInput) {
            setNodeStatus(nodeId, 'needs-input', 'Needs input');
            recordNodeRun(node, 'needs-input', br.error || 'Batch needs input', Date.now() - runStartedAt);
            if (!pipelineRunning) { showToast(runLabel + ' needs pipeline input', 'warn'); announce(runLabel + ' batch needs input'); }
            if (inspectorNodeId === nodeId) refreshInspectorValues(node);
            scheduleSave(); resolve(false); return;
          }
          if (!br.ok) {
            setNodeStatus(nodeId, 'error', 'Error');
            recordNodeRun(node, 'error', br.error || 'Batch failed', Date.now() - runStartedAt);
            if (!pipelineRunning) showToast(runLabel + ': ' + (br.error || 'Batch failed'), 'error');
            if (inspectorNodeId === nodeId) refreshInspectorValues(node);
            scheduleSave(); resolve(false); return;
          }
          node.data.lastRun = new Date().toISOString();
          node.data.output = br.output != null ? String(br.output) : '';
          node.data.branch = '';
          setNodeStatus(nodeId, 'complete', 'Complete');
          recordNodeRun(node, 'complete', '', Date.now() - runStartedAt);
          if (!pipelineRunning) { showToast(runLabel + ' · ' + br.label, 'success'); announce(runLabel + ' batch complete'); }
          if (inspectorNodeId === nodeId) refreshInspectorValues(node);
          renderNodes();
          syncNode(nodeId);
          notifyCompleteTriggers(nodeId);
          scheduleSave();
          resolve(true);
        }, function (err) {
          setNodeStatus(nodeId, 'error', 'Error');
          recordNodeRun(node, 'error', String(err && err.message || err), Date.now() - runStartedAt);
          scheduleSave(); resolve(false);
        });
        return;
      }
      if (isSubflowNode(node)) {
        setNodeStatus(nodeId, 'running', 'Running subworkflow…');
        if (!pipelineRunning) announce('Running subworkflow ' + runLabel);
        runSubflowInstance(node).then(function (sr) {
          if (node._runToken !== token) { resolve(false); return; }
          if (!node.data) node.data = {};
          if (!sr.ok) {
            setNodeStatus(nodeId, 'error', 'Error');
            recordNodeRun(node, 'error', sr.error || 'Subworkflow failed', Date.now() - runStartedAt);
            if (!pipelineRunning) showToast(runLabel + ': ' + (sr.error || 'Subworkflow failed'), 'error');
            if (inspectorNodeId === nodeId) refreshInspectorValues(node);
            scheduleSave();
            resolve(false);
            return;
          }
          node.data.lastRun = new Date().toISOString();
          node.data.output = sr.output || '';
          node.data.branch = '';
          setNodeStatus(nodeId, 'complete', 'Complete');
          recordNodeRun(node, 'complete', '', Date.now() - runStartedAt);
          if (!pipelineRunning) { showToast(runLabel + ' subworkflow complete', 'success'); announce(runLabel + ' subworkflow complete'); }
          if (inspectorNodeId === nodeId) refreshInspectorValues(node);
          renderNodes();
          syncNode(nodeId);
          notifyCompleteTriggers(nodeId);
          scheduleSave();
          resolve(true);
        }, function (err) {
          if (node._runToken !== token) { resolve(false); return; }
          setNodeStatus(nodeId, 'error', 'Error');
          recordNodeRun(node, 'error', String(err && err.message || err), Date.now() - runStartedAt);
          scheduleSave();
          resolve(false);
        });
        return;
      }
      setNodeStatus(nodeId, 'running', 'Running…');
      if (!pipelineRunning) announce('Running ' + runLabel);

      /* Push the node's pipeline input into the module's primary field */
      applyNodeInputToModule(node);

      /* Collect input from all connected upstream nodes */
      var inputs = {};
      node.inputs.forEach(function (inp) {
        var src = nodes.find(function (n) { return n.id === inp.from; });
        if (src && src.data && src.data.output !== undefined) {
          inputs[inp.port || 'input'] = nodePortOutputValue(src, inp.fromPort || 'output');
        }
      });
      if (node.data && node.data.input) {
        inputs.manual = node.data.input;
      }
      if (!node.data) node.data = {};
      node.data.inputs = inputs;

      /* Switch to the legacy tab and trigger the module's actual action when known */
      var li = document.querySelector('#tab-list > li[onclick*="' + node.tab + '"]');
      if (li && typeof window.odSwitchTab === 'function') {
        try { window.odSwitchTab(node.tab, li); } catch (e) {}
      }
      var actionInfo = triggerModuleAction(node);
      if (actionInfo.missingInput) {
        setNodeStatus(nodeId, 'needs-input', 'Needs input');
        recordNodeRun(node, 'needs-input', 'Pipeline input required', Date.now() - runStartedAt);
        if (!pipelineRunning) {
          showToast(runLabel + ' needs pipeline input', 'warn');
          announce(runLabel + ' needs input');
        }
        if (inspectorNodeId === nodeId) refreshInspectorValues(node);
        scheduleSave();
        resolve(false);
        return;
      }
      if (actionInfo.error) {
        setNodeStatus(nodeId, 'error', 'Error');
        if (!pipelineRunning) {
          showToast(runLabel + ': ' + actionInfo.error, 'error');
          announce(runLabel + ' error: ' + actionInfo.error);
        }
      } else {
        node.data.lastRun = new Date().toISOString();
      }
      waitForModuleAction(node, actionInfo).then(function () {
        if (node._runToken !== token) { resolve(false); return; }
        var captured = captureModuleOutput(node);
        if (captured) node.data.output = captured;
        if (node.data.output) monitorNodeSignal(node);
        if (!actionInfo.error) setNodeStatus(nodeId, 'complete', 'Complete');
        recordNodeRun(node, actionInfo.error ? 'error' : 'complete', actionInfo.error || '', Date.now() - runStartedAt);
        if (!pipelineRunning && !actionInfo.error) {
          showToast(runLabel + ' complete', 'success');
          announce(runLabel + ' complete');
        }
        if (inspectorNodeId === nodeId) refreshInspectorValues(node);
        syncNode(nodeId);
        if (!actionInfo.error) notifyCompleteTriggers(nodeId);
        scheduleSave();
        resolve(!actionInfo.error);
      });
    });
  }

  function executeNode(nodeId) {
    return runNode(nodeId);
  }

  function getSuggestedTab(node) {
    if (!node) return null;
    var candidates = SUGGESTIONS[node.tab] || [];
    var linkedTabs = {};
    (node.outputs || []).forEach(function (out) {
      var target = nodes.find(function (n) { return n.id === out.to; });
      if (target) linkedTabs[target.tab] = true;
    });
    for (var i = 0; i < candidates.length; i++) {
      if (candidates[i] !== node.tab && !linkedTabs[candidates[i]]) return candidates[i];
    }
    return candidates[0] || (TAB_ORDER.indexOf(node.tab) >= 0 ? TAB_ORDER[(TAB_ORDER.indexOf(node.tab) + 1) % TAB_ORDER.length] : null);
  }

  function addSuggestedNode(nodeId) {
    var source = nodes.find(function (n) { return n.id === nodeId; });
    if (!source) return;
    var tabId = getSuggestedTab(source);
    if (!tabId) return;
    var spot = findFreeSpot(source.x + 340, source.y);
    var created = addNode(tabId, spot.x, spot.y);
    if (!created) return;
    addConnection(source.id, 'output', created.id, 'input');
    setSingleSelection(created.id);
    render();
    openInspector(created.id, true);
    scheduleSave();
  }

  function topologicalOrder() {
    var outgoing = {}, indeg = {};
    nodes.forEach(function (n) { outgoing[n.id] = []; indeg[n.id] = 0; });
    connections.forEach(function (c) {
      var src = portKind(c.fromPort) === 'output' ? c.fromNode : c.toNode;
      var dst = portKind(c.fromPort) === 'output' ? c.toNode : c.fromNode;
      if (!outgoing[src] || !outgoing[dst]) return;
      if (outgoing[src].indexOf(dst) < 0) {
        outgoing[src].push(dst);
        indeg[dst] += 1;
      }
    });
    var queue = nodes.filter(function (n) { return indeg[n.id] === 0; }).map(function (n) { return n.id; });
    var order = [], seen = {};
    while (queue.length) {
      var id = queue.shift();
      if (seen[id]) continue;
      seen[id] = true;
      order.push(id);
      outgoing[id].forEach(function (to) {
        indeg[to] -= 1;
        if (indeg[to] === 0) queue.push(to);
      });
    }
    nodes.forEach(function (n) { if (!seen[n.id]) order.push(n.id); });
    return order;
  }

  function nodeInputSnapshot(node) {
    if (!node) return '';
    if (node.data && node.data.input != null && String(node.data.input) !== '') return String(node.data.input).slice(0, 1000);
    var vals = [];
    (node.inputs || []).forEach(function (inp) {
      var src = nodes.find(function (n) { return n.id === inp.from; });
      if (!src) return;
      var v = nodePortOutputValue(src, inp.fromPort || 'output');
      if (v !== '' && vals.indexOf(String(v)) < 0) vals.push(String(v));
    });
    return vals.join('\n').slice(0, 1000);
  }

  function nodeOutputSnapshot(node) {
    if (!node || !node.data) return '';
    var v = isNodeInSandboxZone(node) && node.data.sandboxPreview != null ? node.data.sandboxPreview : node.data.output;
    return v == null ? '' : String(v).slice(0, 1000);
  }

  function renderDebugBar() {
    if (!debugSession || !debugSession.paused) {
      if (debugBarEl && debugBarEl.parentNode) debugBarEl.parentNode.removeChild(debugBarEl);
      debugBarEl = null;
      return;
    }
    var ds = debugSession;
    var pausedNode = nodes.find(function (n) { return n.id === ds.atNodeId; });
    var reasonText = ds.reason === 'breakpoint' ? 'Breakpoint hit — paused before this node' : (ds.reason === 'step' ? 'Stepped — paused before next node' : 'Debug run ready — paused before first node');
    if (!debugBarEl) {
      debugBarEl = document.createElement('div');
      debugBarEl.className = 'nx-debug-bar';
      debugBarEl.setAttribute('role', 'status');
      debugBarEl.setAttribute('aria-live', 'polite');
      debugBarEl.innerHTML =
        '<span class="nx-debug-kicker">DEBUG</span>' +
        '<span class="nx-debug-copy"><strong class="nx-debug-node"></strong><small class="nx-debug-reason"></small></span>' +
        '<span class="nx-debug-actions">' +
          '<button type="button" class="nx-debug-btn primary" data-debug-step>Step</button>' +
          '<button type="button" class="nx-debug-btn" data-debug-continue>Continue</button>' +
          '<button type="button" class="nx-debug-btn danger" data-debug-stop>Stop</button>' +
        '</span>';
      document.body.appendChild(debugBarEl);
      debugBarEl.addEventListener('click', function (e) {
        e.stopPropagation();
        if (e.target.closest('[data-debug-step]')) resumeDebugRun(true);
        else if (e.target.closest('[data-debug-continue]')) resumeDebugRun(false);
        else if (e.target.closest('[data-debug-stop]')) cancelWorkflow();
      });
    }
    var titleEl = debugBarEl.querySelector('.nx-debug-node');
    var reasonEl = debugBarEl.querySelector('.nx-debug-reason');
    if (titleEl) titleEl.textContent = pausedNode ? nodeDisplayTitle(pausedNode) : 'Workflow';
    if (reasonEl) reasonEl.textContent = reasonText + ' · step ' + (ds.idx + 1) + ' of ' + ds.order.length + (pausedNode && pausedNode.data && pausedNode.data.breakpoint ? ' · breakpoint enabled' : '');
  }

  function pauseDebugRun(dbg, nodeId, reason) {
    dbg.paused = true;
    dbg.atNodeId = nodeId;
    dbg.reason = reason || 'breakpoint';
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (node) { setSingleSelection(nodeId); render(); }
    renderDebugBar();
    announce('Debug paused before ' + (node ? nodeDisplayTitle(node) : 'node') + ' — ' + (dbg.reason === 'breakpoint' ? 'breakpoint' : 'step'));
  }

  function resumeDebugRun(stepOnly) {
    var dbg = debugSession;
    if (!dbg || !dbg.paused || !pipelineRunning) return;
    var previous = dbg.atNodeId;
    dbg.paused = false;
    dbg.pauseNext = !!stepOnly;
    dbg.skipBreakpointAt = previous;
    dbg.atNodeId = '';
    dbg.reason = '';
    renderDebugBar();
    if (typeof dbg.resume === 'function') dbg.resume();
  }

  function startDebugRun(startNodeId) {
    if (pipelineRunning) { showToast('A workflow is already running', 'warn'); return false; }
    runWorkflow(startNodeId || null, { debug: true });
    return true;
  }

  function rerunFromNode(nodeId) {
    var id = nodeId || selectedNodeId || selectedIds()[0];
    var node = nodes.find(function (n) { return n.id === id; });
    if (!node) { showToast('Select a node first', 'warn'); return; }
    if (pipelineRunning) { showToast('A workflow is already running', 'warn'); return; }
    showToast('Re-running ' + nodeDisplayTitle(node) + ' and downstream', 'info');
    announce('Re-running node and downstream');
    runWorkflow(id);
  }

  function toggleNodeBreakpoint(nodeId) {
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node) return;
    if (!node.data) node.data = {};
    node.data.breakpoint = !node.data.breakpoint;
    renderNodes();
    if (inspectorNodeId === nodeId) refreshInspectorValues(node);
    scheduleSave();
    showToast(node.data.breakpoint ? 'Breakpoint set on ' + nodeDisplayTitle(node) : 'Breakpoint removed from ' + nodeDisplayTitle(node), 'info');
    announce(node.data.breakpoint ? 'Breakpoint enabled' : 'Breakpoint removed');
  }

  function runWorkflow(startNodeId, opts) {
    if (pipelineRunning) return;
    var order = topologicalOrder();
    if (startNodeId) {
      var reachable = {};
      var adjacency = {};
      connections.forEach(function (c) {
        var src = portKind(c.fromPort) === 'output' ? c.fromNode : c.toNode;
        var dst = portKind(c.fromPort) === 'output' ? c.toNode : c.fromNode;
        (adjacency[src] = adjacency[src] || []).push(dst);
      });
      var stack = [startNodeId];
      while (stack.length) {
        var cur = stack.pop();
        if (reachable[cur]) continue;
        reachable[cur] = true;
        (adjacency[cur] || []).forEach(function (next) { stack.push(next); });
      }
      order = order.filter(function (id) { return reachable[id]; });
    }
    if (!order.length) return;
    pipelineRunning = true;
    activeWorkflowRun = { order: order.slice(), startedAt: Date.now(), steps: [] };
    var myToken = ++pipelineToken;
    var dbg = {
      token: myToken, order: order.slice(), idx: 0, paused: false, atNodeId: '', reason: '',
      initialPause: !!(opts && opts.debug), pauseNext: false, skipBreakpointAt: '',
      startedAt: Date.now(), resume: null
    };
    debugSession = dbg;
    updateRunButton();
    renderDebugBar();
    announce((opts && opts.debug ? 'Debug run' : 'Running workflow') + ' with ' + order.length + ' node' + (order.length === 1 ? '' : 's'));
    function cleanupDebug() {
      if (debugSession === dbg) debugSession = null;
      renderDebugBar();
    }
    function step() {
      if (myToken !== pipelineToken) return;
      if (dbg.paused) return;
      if (dbg.idx >= order.length) {
        pipelineRunning = false;
        updateRunButton();
        var wfRun = activeWorkflowRun;
        activeWorkflowRun = null;
        cleanupDebug();
        recordWorkflowRun(wfRun ? wfRun.order : order, 'complete', wfRun ? wfRun.startedAt : Date.now(), wfRun ? wfRun.steps : []);
        announce('Workflow finished');
        render();
        scheduleSave();
        return;
      }
      var nodeId = order[dbg.idx];
      var stepNodeNow = nodes.find(function (n) { return n.id === nodeId; });
      if (dbg.pauseNext && dbg.skipBreakpointAt !== nodeId) {
        dbg.pauseNext = false;
        pauseDebugRun(dbg, nodeId, 'step');
        return;
      }
      if (dbg.initialPause) {
        dbg.initialPause = false;
        pauseDebugRun(dbg, nodeId, 'start');
        return;
      }
      if (stepNodeNow && stepNodeNow.data && stepNodeNow.data.breakpoint && dbg.skipBreakpointAt !== nodeId) {
        pauseDebugRun(dbg, nodeId, 'breakpoint');
        return;
      }
      if (dbg.skipBreakpointAt === nodeId) dbg.skipBreakpointAt = '';
      dbg.idx++;
      if (!nodes.some(function (n) { return n.id === nodeId; })) { step(); return; }
      var stepStart = Date.now();
      var stepOffset = activeWorkflowRun ? Math.max(0, stepStart - activeWorkflowRun.startedAt) : 0;
      var captureNode = nodes.find(function (n) { return n.id === nodeId; });
      var stepInputSnapshot = nodeInputSnapshot(captureNode);
      runNode(nodeId).then(function (ok) {
        if (myToken !== pipelineToken) return;
        var stepNode = nodes.find(function (n) { return n.id === nodeId; });
        var stepStatus = stepNode ? (nodeLastRunStatus(stepNode) || (ok === false ? 'error' : 'complete')) : (ok === false ? 'error' : 'complete');
        if (ok !== false && stepStatus === 'bypassed') stepStatus = 'bypassed';
        if (activeWorkflowRun) {
          activeWorkflowRun.steps.push({
            nodeId: nodeId, title: stepNode ? nodeDisplayTitle(stepNode) : nodeId, tab: stepNode ? stepNode.tab : '',
            startMs: stepOffset, durationMs: Math.max(0, Date.now() - stepStart), status: stepStatus,
            input: stepInputSnapshot,
            output: nodeOutputSnapshot(stepNode),
            error: stepNode && stepNode.data && Array.isArray(stepNode.data.runs) && stepNode.data.runs[0] ? String(stepNode.data.runs[0].error || '').slice(0, 200) : ''
          });
        }
        if (ok === false) {
          pipelineRunning = false;
          updateRunButton();
          var wfStopped = activeWorkflowRun;
          activeWorkflowRun = null;
          cleanupDebug();
          recordWorkflowRun(wfStopped ? wfStopped.order : order, 'stopped', wfStopped ? wfStopped.startedAt : Date.now(), wfStopped ? wfStopped.steps : []);
          showToast('Workflow stopped', 'warn');
          announce('Workflow stopped');
          render();
          scheduleSave();
          return;
        }
        setTimeout(step, 50);
      });
    }
    dbg.resume = step;
    step();
  }

  function updateRunButton() {
    var btn = document.querySelector('.nx-app .nx-run-workflow');
    if (!btn) return;
    if (pipelineRunning) {
      btn.classList.add('running');
      btn.setAttribute('aria-label', 'Stop running workflow');
      btn.title = 'Stop running workflow (Esc)';
      btn.setAttribute('data-tip', 'Stop running workflow (Esc)');
    } else {
      btn.classList.remove('running');
      btn.setAttribute('aria-label', 'Run whole workflow');
      btn.title = 'Run whole workflow (Ctrl+Shift+Enter from a node)';
      btn.setAttribute('data-tip', 'Run whole workflow (Ctrl+Shift+Enter from a node)');
    }
  }

  function cancelWorkflow() {
    if (!pipelineRunning) return;
    pipelineToken += 1;
    pipelineRunning = false;
    debugSession = null;
    renderDebugBar();
    updateRunButton();
    if (activeWorkflowRun) { recordWorkflowRun(activeWorkflowRun.order, 'cancelled', activeWorkflowRun.startedAt, activeWorkflowRun.steps || []); }
    announce('Workflow stopped');
    nodes.forEach(function (n) {
      var statusEl = document.getElementById('nx-status-' + n.id);
      if (statusEl && statusEl.classList.contains('running')) {
        n._runToken = (n._runToken || 0) + 1;
        setNodeStatus(n.id, 'idle', 'Idle');
      }
    });
    render();
    scheduleSave();
  }

  function addWorkflowTemplate(template) {
    if (!template || !template.tabs || !template.tabs.length) return;
    var prev = null, first = null;
    template.tabs.forEach(function (tabId) {
      if (!TABS[tabId]) return;
      var node = addNode(tabId, 40, 90);
      if (!node) return;
      if (!first) first = node;
      if (prev) {
        connections.push({ id: 'conn-' + (nextConnId++), fromNode: prev.id, fromPort: 'output', toNode: node.id, toPort: 'input' });
      }
      prev = node;
    });
    if (!first) return;
    rebuildLinks();
    setSingleSelection(first.id);
    render();
    openInspector(first.id, true);
    autoLayout();
    scheduleSave();
    showToast('Added workflow: ' + template.name, 'success');
    announce('Added workflow ' + template.name);
  }

  function buildWorkspacePayload() {
    saveGraph();
    var activeGraph = buildGraphPayload();
    var allDesktops = desktops.map(function (d) {
      return {
        id: d.id,
        name: d.name || 'Desktop',
        graph: d.id === activeDesktopId ? activeGraph : (d.graph || null)
      };
    });
    return {
      v: 2,
      kind: 'hugin-nodes-workspace',
      exportedAt: new Date().toISOString(),
      active: activeDesktopId,
      desktops: allDesktops,
      graph: activeGraph,
      periphery: {
        facts: periphery.facts,
        people: periphery.people,
        signals: periphery.signals,
        monitorEnabled: periphery.monitorEnabled,
        factCategory: periphery.factCategory || 'General'
      },
      favorites: favorites,
      profiles: profiles,
      activeProfileId: activeProfileId,
      subflows: subflows
    };
  }

  function applyWorkspaceImport(parsed) {
    var ok = false;
    if (parsed && Array.isArray(parsed.desktops)) {
      var loadedDesktops = parsed.desktops.filter(function (d) { return d && d.graph && Array.isArray(d.graph.nodes) && d.graph.nodes.length; }).slice(0, 12).map(function (d, i) {
        return { id: String(d.id || ('desk-' + (i + 1))), name: String(d.name || ('Desktop ' + (i + 1))), graph: d.graph, profileId: String(d.profileId || '') };
      });
      if (loadedDesktops.length) {
        desktops = loadedDesktops;
        activeDesktopId = (parsed.active && loadedDesktops.some(function (d) { return d.id === parsed.active; })) ? parsed.active : loadedDesktops[0].id;
        var active = loadedDesktops.filter(function (d) { return d.id === activeDesktopId; })[0];
        unmountModuleTab();
        setSingleSelection(null);
        closeInspector();
        if (active && applyGraphPayload(active.graph, true)) ok = true;
      }
    } else if (parsed && applyGraphPayload(parsed, true)) {
      desktops = [{ id: 'desk-1', name: 'Desktop 1', graph: buildGraphPayload() }];
      activeDesktopId = 'desk-1';
      ok = true;
    }
    if (!ok) return false;
    if (parsed && parsed.periphery && typeof parsed.periphery === 'object') {
      var p = parsed.periphery;
      if (Array.isArray(p.facts)) {
        periphery.facts = p.facts.filter(function (f) { return f && f.text; }).slice(0, 80).map(function (f) {
          return { id: String(f.id || ('fact_' + Math.random().toString(36).slice(2, 8))), text: String(f.text).slice(0, 600), category: String(f.category || 'General').slice(0, 40) || 'General', count: Math.max(1, parseInt(f.count, 10) || 1), auto: !!f.auto, createdAt: f.createdAt || new Date().toISOString(), updatedAt: f.updatedAt || f.createdAt || new Date().toISOString(), caseId: f.caseId || '' };
        });
      }
      if (Array.isArray(p.people)) {
        periphery.people = p.people.filter(function (x) { return x && x.name; }).slice(0, 80).map(function (x) {
          return { id: String(x.id || ('person_' + Math.random().toString(36).slice(2, 8))), name: String(x.name).slice(0, 140), note: String(x.note || '').slice(0, 300), source: String(x.source || ''), count: Math.max(1, parseInt(x.count, 10) || 1), sources: Array.isArray(x.sources) ? x.sources.slice(0, 50) : [], createdAt: x.createdAt || new Date().toISOString(), updatedAt: x.updatedAt || x.createdAt || new Date().toISOString(), caseId: x.caseId || '' };
        });
      }
      if (p.signals && typeof p.signals === 'object') periphery.signals = p.signals;
      if (typeof p.monitorEnabled === 'boolean') periphery.monitorEnabled = p.monitorEnabled;
      if (typeof p.factCategory === 'string' && p.factCategory) periphery.factCategory = p.factCategory.slice(0, 40);
      savePeriphery();
      renderPeripheryCard();
      updatePeripheryCaseChip();
    }
    if (parsed && Array.isArray(parsed.profiles) && parsed.profiles.length) {
      profiles = parsed.profiles.filter(function (p) { return p && p.id; }).slice(0, 24).map(function (p, idx) {
        return { id: String(p.id), name: String(p.name || 'Profile').slice(0, 60), color: String(p.color || PROFILE_COLORS[idx % PROFILE_COLORS.length]), favorites: sanitizeFavorites(p.favorites), graph: p.graph && Array.isArray(p.graph.nodes) && p.graph.nodes.length ? p.graph : null };
      });
      activeProfileId = (parsed.activeProfileId && profiles.some(function (p) { return p.id === parsed.activeProfileId; })) ? String(parsed.activeProfileId) : profiles[0].id;
      var ad = desktops.filter(function (d) { return d.id === activeDesktopId; })[0];
      if (ad && ad.profileId && profiles.some(function (p) { return p.id === ad.profileId; })) activeProfileId = ad.profileId;
      else if (ad) ad.profileId = activeProfileId;
      var activeProf = profiles.filter(function (p) { return p.id === activeProfileId; })[0];
      favorites = activeProf ? activeProf.favorites.map(function (f) { return Object.assign({}, f); }) : [];
      saveFavorites();
      renderFavorites();
      saveDesktopsStore();
    } else if (parsed && Array.isArray(parsed.favorites)) {
      favorites = sanitizeFavorites(parsed.favorites);
      if (!profiles.length) profiles = [{ id: 'default', name: 'Default', favorites: [] }];
      activeProfileId = profiles[0].id;
      saveFavorites();
      renderFavorites();
    }
    if (parsed && Array.isArray(parsed.subflows)) {
      subflows = parsed.subflows.map(cleanSubflowRaw).filter(Boolean).slice(0, 40);
      saveSubflows();
    }
    history = [];
    historyIndex = -1;
    render();
    recordHistory();
    saveGraph();
    renderDesktopBar();
    updateHistoryButtons();
    return true;
  }

  function importGraphFile() {
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.style.display = 'none';
    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      if (!file) { input.remove(); return; }
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var parsed = JSON.parse(reader.result);
          historyRestoring = true;
          var ok = applyWorkspaceImport(parsed);
          if (ok) {
            showToast('Workspace imported', 'success');
            announce('Workspace imported');
          } else {
            showToast('Could not import that graph file', 'error');
            announce('Could not import graph file');
          }
        } catch (e) {
          showToast('Could not read that JSON file', 'error');
        }
        finally {
          historyRestoring = false;
          input.remove();
        }
      };
      reader.readAsText(file);
    });
    document.body.appendChild(input);
    input.click();
  }

  /* ---------- Sync node data through connections (realtime, recursive) ---------- */
  function syncNode(nodeId, visited) {
    visited = visited || {};
    if (visited[nodeId]) return;
    visited[nodeId] = true;
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node) return;
    node.outputs.forEach(function (out) {
      var target = nodes.find(function (n) { return n.id === out.to; });
      if (!target) return;
      if (target.data && target.data.locked) return;
      if (isNodeInSandboxZone(node) && !isNodeInSandboxZone(target)) return;
      var value = nodePortOutputValue(node, out.port || 'output');
      var targetInput = target.inputs.find(function (inp) { return inp.from === nodeId && inp.fromPort === (out.port || 'output'); });
      if (targetInput) targetInput.value = value;
      if (!target.data) target.data = {};
      target.data.input = value;
      var nodeInputEl = document.getElementById('nx-input-' + target.id);
      if (nodeInputEl && nodeInputEl.value !== value) nodeInputEl.value = value;
      applyNodeInputToModule(target);
      if (inspectorNodeId === target.id) refreshInspectorValues(target);
      scheduleInputTrigger(target.id);
      syncNode(target.id, visited);
    });

    if (inspectorNodeId === nodeId) refreshInspectorValues(node);
    renderNodes();
    scheduleSave();
  }

  /* ---------- Send output to a case ---------- */
  function sendNodeToCase(nodeId) {
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node || !node.data || node.data.output == null || String(node.data.output).trim() === '') {
      showToast('No output to send yet', 'warn');
      announce('No output to send yet');
      return;
    }
    var out = node.data.output;
    var text = typeof out === 'string' ? out : JSON.stringify(out, null, 2);
    var sent = false;
    if (typeof window.odCaseSendLast === 'function') {
      try { window.odCaseSendLast(text); sent = true; } catch (e) {}
    }
    if (!sent) {
      showToast('Case handoff is unavailable', 'warn');
      announce('Case handoff is unavailable');
      return;
    }
    showToast('Output sent to active case', 'success');
    announce('Output sent to active case');
    var statusEl = document.getElementById('nx-status-' + nodeId);
    var statusLabel = statusEl ? statusEl.querySelector('.nx-node-status-label') : null;
    if (statusLabel) statusLabel.textContent = 'Sent to case';
    setTimeout(function () {
      if (statusLabel) statusLabel.textContent = 'Complete';
    }, 1200);
  }

  /* ---------- Render inspector ---------- */
  function renderInspector(nodeId) { openInspector(nodeId); }

  /* ---------- Palette events ---------- */
  function setupPaletteEvents() {}

  /* ---------- Smart command palette (Ctrl/Cmd+K) ---------- */
  function visibleCanvasWidth(assumeInspectorOpen) {
    var rect = canvasWrap.getBoundingClientRect();
    var collapsed = !assumeInspectorOpen && document.body.classList.contains('nx-inspector-collapsed');
    var inspW = inspector && !inspector.classList.contains('hidden') && !collapsed ? inspector.offsetWidth : 0;
    return Math.max(1, rect.width - inspW);
  }

  function addModuleSmart(tabId) {
    rememberRecentSpec({ tab: tabId, title: TABS[tabId] ? TABS[tabId].title : tabId });
    var rect = canvasWrap.getBoundingClientRect();
    var visW = visibleCanvasWidth(true);
    var baseX = (visW / 2 - panX) / zoom - 132;
    var baseY = (rect.height / 2 - panY) / zoom - 100;
    var spot = findFreeSpot(baseX, baseY);
    createNodeAt(tabId, spot.x, spot.y);
  }

  function centerNode(nodeId) {
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node) return;
    selectNode(nodeId);
    var rect = canvasWrap.getBoundingClientRect();
    var visW = visibleCanvasWidth(true);
    panX = visW / 2 - (node.x + 132) * zoom;
    panY = rect.height / 2 - (node.y + 110) * zoom;
    renderCanvas();
    scheduleSave();
  }

  function toggleNodesTheme() {
    if (typeof window.odThemeToggle === 'function') {
      try { window.odThemeToggle(); return; } catch (e) {}
    }
    var isLight = document.body.classList.contains('light-theme') || document.documentElement.classList.contains('light-theme');
    var nextLight = !isLight;
    document.body.classList.toggle('light-theme', nextLight);
    document.documentElement.classList.toggle('light-theme', nextLight);
    try {
      localStorage.setItem('hugin_theme_v2', nextLight ? 'light' : 'dark');
      localStorage.setItem('dork_engine_theme', nextLight ? 'light' : 'dark');
    } catch (e) {}
  }

  function exportGraph() {
    try {
      var blob = new Blob([JSON.stringify(redactWorkspacePayload(buildWorkspacePayload()), null, 2)], { type: 'application/octet-stream' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'hugin-nodes-workspace.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
      showToast('Workspace exported as JSON', 'success');
      announce('Workspace exported as JSON');
    } catch (e) {}
  }

  function serverPanelStatusText() {
    var orig = document.getElementById('od-srv-status');
    return orig ? orig.textContent : 'Not checked yet';
  }

  function refreshServerPanel(host) {
    if (!host) return;
    var box = host.querySelector('.nx-server-panel');
    if (!box) return;
    var origSt = document.getElementById('od-srv-status');
    var origDot = document.getElementById('od-srv-dot');
    var st = box.querySelector('#nx-srv-status');
    var dot = box.querySelector('#nx-srv-dot');
    if (st && origSt) st.textContent = origSt.textContent || 'Not checked yet';
    if (dot && origDot) {
      var on = origDot.classList.contains('on');
      dot.classList.toggle('on', on);
      dot.classList.toggle('off', !on);
    }
    var origTools = document.getElementById('od-srv-tools');
    var nTools = box.querySelector('#nx-srv-tools');
    if (origTools && nTools) nTools.innerHTML = origTools.innerHTML;
    var origMsg = document.getElementById('od-srv-msg');
    var nMsg = box.querySelector('#nx-srv-msg');
    if (origMsg && nMsg) nMsg.textContent = origMsg.textContent || '';
    var url = box.querySelector('#nx-srv-url');
    if (url && document.activeElement !== url && typeof window.odSrvGet === 'function') {
      try { var u = window.odSrvGet(); if (u && url.value !== u) url.value = u; } catch (e) {}
    }
  }

  function renderServerPanel(node, host) {
    if (!host) return;
    var url = 'http://127.0.0.1:8666';
    try { if (typeof window.odSrvGet === 'function') url = window.odSrvGet() || url; } catch (e) {}
    var status = serverPanelStatusText();
    var on = false;
    var origDot = document.getElementById('od-srv-dot');
    if (origDot) on = origDot.classList.contains('on');
    host.innerHTML = '<div class="nx-server-panel">' +
      '<div class="nx-server-status-row">' +
        '<span class="nx-server-dot' + (on ? ' on' : ' off') + '" id="nx-srv-dot" aria-hidden="true"></span>' +
        '<div class="nx-server-status-copy"><strong id="nx-srv-status" role="status" aria-live="polite">' + escHtml(status) + '</strong>' +
        '<span>The helper server is a separate local process on 127.0.0.1:8666 with control on 8667. The browser talks to its control port; it does not spawn raw sockets by itself.</span></div>' +
      '</div>' +
      '<div class="nx-server-actions">' +
        '<button type="button" class="nx-btn nx-btn-sm nx-server-toggle" id="nx-srv-toggle" data-holehe-toggle>▶ Start Server</button>' +
        '<button type="button" class="nx-btn nx-btn-sm nx-btn-outline" data-srv-check>Check status</button>' +
        '<button type="button" class="nx-btn nx-btn-sm nx-btn-outline" data-srv-restart>Restart helper server</button>' +
        '<button type="button" class="nx-btn nx-btn-sm nx-btn-outline" data-srv-copy>Copy start command</button>' +
        '<button type="button" class="nx-btn nx-btn-sm nx-btn-outline" data-srv-download>Download helper server</button>' +
        '<button type="button" class="nx-btn nx-btn-sm nx-btn-outline" data-srv-sh>Download .sh launcher</button>' +
        '<button type="button" class="nx-btn nx-btn-sm nx-btn-outline" data-srv-bat>Download .bat launcher</button>' +
        '<button type="button" class="nx-btn nx-btn-sm nx-btn-outline" data-srv-full>Open full server settings</button>' +
      '</div>' +
      '<div class="nx-server-field">' +
        '<label for="nx-srv-url">Helper server URL</label>' +
        '<div class="nx-server-url-row"><input type="text" id="nx-srv-url" value="' + escHtml(url) + '" autocomplete="off" spellcheck="false">' +
        '<button type="button" class="nx-btn nx-btn-sm nx-btn-outline" data-srv-url-save>Apply URL</button></div>' +
        '<span>Token, autostart and script update live in the full Helper Server tool card.</span>' +
      '</div>' +
      '<div class="nx-server-msg" id="nx-srv-msg" role="status" aria-live="polite"></div>' +
      '<div class="nx-server-caps" id="nx-srv-tools"></div>' +
      '<div class="nx-server-note">If this is a browser/file shell, start <strong>hugin-holehe-server.py</strong> once using Copy start command or a launcher; then Start/Stop works against the running manager. In the Electron desktop app the helper server starts and stops automatically.</div>' +
    '</div>';
    var box = host.querySelector('.nx-server-panel');
    var toggle = box.querySelector('#nx-srv-toggle');
    if (toggle) toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      if (typeof window.odHoleheToggleServer === 'function') {
        var res = null;
        try { res = window.odHoleheToggleServer(); } catch (err) {}
        if (res && typeof res.then === 'function') res.then(function () { refreshServerPanel(host); }, function () { refreshServerPanel(host); });
        setTimeout(function () { refreshServerPanel(host); }, 500);
      }
    });
    function wire(sel, fn, after) {
      var b = box.querySelector(sel);
      if (!b) return;
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        if (typeof fn === 'function') { try { fn(b); } catch (err) { showToast(String(err && err.message || err), 'error'); } }
        if (after) setTimeout(function () { refreshServerPanel(host); }, after);
      });
    }
    wire('[data-srv-check]', function () { if (typeof window.odHolehePing === 'function') { var r = window.odHolehePing(); if (r && r.then) r.then(function () { refreshServerPanel(host); }, function () { refreshServerPanel(host); }); } }, 600);
    wire('[data-srv-restart]', function (b) { if (typeof window.odSrvRestart === 'function') window.odSrvRestart(b); }, 700);
    wire('[data-srv-copy]', function () { if (typeof window.odSrvCopyStart === 'function') window.odSrvCopyStart(); });
    wire('[data-srv-download]', function () { if (typeof window.odHoleheGet === 'function') window.odHoleheGet(); });
    wire('[data-srv-sh]', function () { if (typeof window.odSrvDownloadLauncher === 'function') window.odSrvDownloadLauncher('sh'); });
    wire('[data-srv-bat]', function () { if (typeof window.odSrvDownloadLauncher === 'function') window.odSrvDownloadLauncher('bat'); });
    wire('[data-srv-full]', function () { openToolInNode('tools-tab', 'od-helpersrv-card'); });
    var urlSave = box.querySelector('[data-srv-url-save]');
    if (urlSave) urlSave.addEventListener('click', function (e) {
      e.stopPropagation();
      var inp = box.querySelector('#nx-srv-url');
      if (!inp) return;
      if (typeof window.odSrvSet === 'function') {
        try { window.odSrvSet(inp.value, 'nx-srv-url'); showToast('Helper server URL saved', 'success'); } catch (err) {}
      }
      refreshServerPanel(host);
    });
    refreshServerPanel(host);
    if (typeof window.odHolehePing === 'function') {
      setTimeout(function () {
        try {
          var r = window.odHolehePing();
          if (r && typeof r.then === 'function') r.then(function () { refreshServerPanel(host); }, function () { refreshServerPanel(host); });
        } catch (e) {}
      }, 80);
    }
  }

  function loadCommonSelection() {
    if (commonSelected) return commonSelected;
    try {
      var raw = localStorage.getItem(COMMON_KEY);
      commonSelected = raw ? (JSON.parse(raw) || {}) : {};
    } catch (e) { commonSelected = {}; }
    if (!commonSelected || typeof commonSelected !== 'object') commonSelected = {};
    return commonSelected;
  }

  function saveCommonSelection() {
    try { localStorage.setItem(COMMON_KEY, JSON.stringify(commonSelected || {})); } catch (e) {}
  }

  function getCaseListForCommon() {
    var out = [];
    try {
      var doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
      if (doc && Array.isArray(doc.cases)) {
        out = doc.cases.filter(function (c) { return c && c.id; }).map(function (c) {
          return {
            id: String(c.id),
            title: String(c.title || c.titleKey || 'Untitled case'),
            summary: String(c.summary || ''),
            tags: Array.isArray(c.tags) ? c.tags : [],
            findings: Array.isArray(c.findings) ? c.findings : [],
            notes: Array.isArray(c.notes) ? c.notes : [],
            links: Array.isArray(c.links) ? c.links : [],
            tasks: Array.isArray(c.tasks) ? c.tasks : [],
            status: String(c.status || 'open'),
            createdAt: c.createdAt || '',
            updatedAt: c.updatedAt || ''
          };
        });
        return out;
      }
    } catch (e) {}
    try {
      var legacy = JSON.parse(localStorage.getItem('od-cases') || '[]') || [];
      out = legacy.filter(function (c) { return c && c.id; }).map(function (c) {
        return { id: String(c.id), title: String(c.name || c.title || 'Untitled case'), summary: String(c.target || c.summary || ''), tags: [], findings: [], notes: [], links: [], tasks: [], status: 'open', createdAt: '', updatedAt: '' };
      });
    } catch (e2) {}
    return out;
  }

  function detectCaseDesktops(cases) {
    var map = {};
    cases.forEach(function (c) { map[c.id] = []; });
    try {
      var graphs = desktops.map(function (d) {
        return { name: d.name || 'Desktop', graph: d.id === activeDesktopId ? buildGraphData() : d.graph };
      });
      graphs.forEach(function (g) {
        if (!g.graph || !Array.isArray(g.graph.nodes)) return;
        g.graph.nodes.forEach(function (n) {
          if (!n || !n.data) return;
          var hay = [n.data.label, n.data.input, n.data.output, n.data.toolTitle].filter(Boolean).join(' ').toLowerCase();
          cases.forEach(function (c) {
            if (n.data.caseId === c.id || (n.tab === 'case-tab' && c.title && c.title.length > 2 && hay.indexOf(c.title.toLowerCase()) >= 0)) {
              if (map[c.id].indexOf(g.name) < 0) map[c.id].push(g.name);
            }
          });
        });
      });
    } catch (e) {}
    return map;
  }

  function caseCorpus(c) {
    var parts = [c.title, c.summary];
    (c.notes || []).forEach(function (n) { if (n && typeof n === 'object') parts.push(n.text || ''); else if (n) parts.push(String(n)); });
    (c.findings || []).forEach(function (f) {
      if (!f) return;
      parts.push(f.title || '', f.value || '', f.description || '', f.summary || '', f.source || '');
      (f.tags || []).forEach(function (t) { parts.push(t); });
    });
    (c.links || []).forEach(function (l) { if (l) parts.push(l.title || '', l.url || ''); });
    (c.tasks || []).forEach(function (t) { if (t) parts.push(t.title || t.text || ''); });
    (c.tags || []).forEach(function (t) { parts.push('#' + t); });
    return parts.filter(Boolean).join('\n');
  }

  function extractCaseIndicators(c) {
    var map = {};
    function add(kind, value) {
      var v = String(value || '').trim().replace(/[.,;:)\]]+$/g, '').toLowerCase();
      if (!v || v.length < 3 || v.length > 140) return;
      if (kind !== 'Tag' && kind !== 'Indicator' && v.length < 4) return;
      var key = kind.toLowerCase() + ':' + v;
      map[key] = { kind: kind, value: v };
    }
    (c.tags || []).forEach(function (t) { add('Tag', '#' + String(t).replace(/^#/, '')); });
    (c.findings || []).forEach(function (f) {
      if (!f) return;
      if (f.value) add('Indicator', f.value);
      (f.tags || []).forEach(function (t) { add('Tag', '#' + String(t).replace(/^#/, '')); });
    });
    var text = caseCorpus(c);
    (text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || []).forEach(function (v) { add('Email', v); });
    (text.match(/\b0x[a-fA-F0-9]{8,}\b/g) || []).forEach(function (v) { add('Wallet', v); });
    (text.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g) || []).forEach(function (v) { add('IP', v); });
    (text.match(/\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}\b/gi) || []).forEach(function (v) { add('Domain', v); });
    (text.match(/(^|\s)@[A-Za-z0-9_]{3,32}\b/g) || []).forEach(function (v) { add('Handle', v.trim()); });
    (text.match(/\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/g) || []).forEach(function (v) { add('IBAN', v); });
    var genericByValue = {};
    Object.keys(map).forEach(function (k) {
      var item = map[k];
      if (item.kind !== 'Indicator') return;
      var vk = item.value.toLowerCase();
      (genericByValue[vk] = genericByValue[vk] || []).push(k);
    });
    Object.keys(map).forEach(function (k) {
      var item = map[k];
      if (item.kind === 'Indicator') return;
      var lows = genericByValue[item.value.toLowerCase()];
      if (lows) lows.forEach(function (ik) { delete map[ik]; });
    });
    return Object.keys(map).map(function (k) { return map[k]; });
  }

  function renderHttpPanel(node, host) {
    if (!host) return;
    var id = node.id;
    var cfg = sanitizeHttpConfig(node.data && node.data.http);
    var lastStatus = node.data && node.data.httpStatus
      ? 'Last response: HTTP ' + node.data.httpStatus + (node.data.httpStatusText ? ' ' + node.data.httpStatusText : '')
      : 'No request sent yet.';
    host.innerHTML = '<div class="nx-http-panel">' +
      '<div class="nx-http-row">' +
        '<div class="nx-http-field nx-http-method-field"><label for="nx-http-method-' + id + '">Method</label>' +
          '<select id="nx-http-method-' + id + '">' + ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map(function (m) { return '<option value="' + m + '"' + (cfg.method === m ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></div>' +
        '<div class="nx-http-field nx-http-url-field"><label for="nx-http-url-' + id + '">URL</label>' +
          '<input id="nx-http-url-' + id + '" type="url" value="' + escHtml(cfg.url) + '" placeholder="https://api.example.com/data" spellcheck="false" autocomplete="off"></div>' +
      '</div>' +
      '<div class="nx-http-field"><label for="nx-http-headers-' + id + '">Headers (JSON)</label>' +
        '<textarea id="nx-http-headers-' + id + '" rows="2" placeholder="{&quot;Accept&quot;: &quot;application/json&quot;}" spellcheck="false">' + escHtml(cfg.headers) + '</textarea></div>' +
      '<div class="nx-http-field"><label for="nx-http-body-' + id + '">Request body</label>' +
        '<textarea id="nx-http-body-' + id + '" rows="2" placeholder="JSON or text body for POST / PUT / PATCH / DELETE" spellcheck="false">' + escHtml(cfg.body) + '</textarea></div>' +
      '<div class="nx-http-foot">' +
        '<div class="nx-http-field nx-http-timeout-field"><label for="nx-http-timeout-' + id + '">Timeout (s)</label>' +
          '<input id="nx-http-timeout-' + id + '" type="number" min="1" max="60" step="1" value="' + cfg.timeout + '"></div>' +
        '<button type="button" class="nx-btn nx-btn-sm" id="nx-http-send-' + id + '">Send request</button>' +
      '</div>' +
      '<div class="nx-http-statusline" id="nx-http-status-' + id + '" role="status" aria-live="polite">' + escHtml(lastStatus) + '</div>' +
      '<div class="nx-http-note">Runs only when you click Send request / Execute or run the workflow. Sandbox zones preview it without network access. Pipeline input is used as URL when URL is empty, or as request body for non-GET requests.</div>' +
    '</div>';
    var methodSel = host.querySelector('#nx-http-method-' + id);
    var urlIn = host.querySelector('#nx-http-url-' + id);
    var headersIn = host.querySelector('#nx-http-headers-' + id);
    var bodyIn = host.querySelector('#nx-http-body-' + id);
    var timeoutIn = host.querySelector('#nx-http-timeout-' + id);
    function syncHttpData() {
      if (!node.data) node.data = {};
      node.data.http = sanitizeHttpConfig({
        method: methodSel ? methodSel.value : cfg.method,
        url: urlIn ? urlIn.value : cfg.url,
        headers: headersIn ? headersIn.value : cfg.headers,
        body: bodyIn ? bodyIn.value : cfg.body,
        timeout: timeoutIn ? timeoutIn.value : cfg.timeout
      });
      scheduleSave();
    }
    [methodSel, urlIn, headersIn, bodyIn, timeoutIn].forEach(function (el) {
      if (!el) return;
      el.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      el.addEventListener('input', syncHttpData);
      el.addEventListener('change', function () { syncHttpData(); renderNodes(); });
    });
    var sendBtn = host.querySelector('#nx-http-send-' + id);
    if (sendBtn) sendBtn.addEventListener('click', function (e) { e.stopPropagation(); syncHttpData(); executeNode(node.id); });
  }

  function renderDelayPanel(node, host) {
    if (!host) return;
    var id = node.id;
    var secs = sanitizeDelaySeconds(node.data && node.data.delaySeconds);
    host.innerHTML = '<div class="nx-delay-panel">' +
      '<div class="nx-http-field nx-delay-field"><label for="nx-delay-sec-' + id + '">Wait before passing input downstream</label>' +
        '<div class="nx-delay-row"><input id="nx-delay-sec-' + id + '" type="number" min="0.1" max="120" step="0.5" value="' + secs + '"><span>seconds</span></div></div>' +
      '<div class="nx-http-note">Passes pipeline input or upstream output through unchanged after the wait. Useful for rate limits and timed chains. Inside a sandbox zone the wait is previewed without actually waiting.</div>' +
    '</div>';
    var inp = host.querySelector('#nx-delay-sec-' + id);
    if (inp) {
      inp.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      inp.addEventListener('input', function () {
        if (!node.data) node.data = {};
        node.data.delaySeconds = sanitizeDelaySeconds(inp.value);
        scheduleSave();
      });
      inp.addEventListener('change', function () {
        if (!node.data) node.data = {};
        node.data.delaySeconds = sanitizeDelaySeconds(inp.value);
        inp.value = String(node.data.delaySeconds);
        renderNodes();
        scheduleSave();
      });
    }
  }

  function renderBatchPanel(node, host) {
    if (!host || !node) return;
    var id = node.id;
    var cfg = sanitizeBatchConfig(node.data && node.data.batch);
    if (!cfg.subflowId && subflows.length === 1) cfg.subflowId = subflows[0].id;
    node.data.batch = cfg;
    var options = '<option value="">— choose a subworkflow —</option>' + subflows.map(function (sf) {
      return '<option value="' + escHtml(sf.id) + '"' + (cfg.subflowId === sf.id ? ' selected' : '') + '>' + escHtml(sf.name) + ' · v' + sf.version + ' · ' + sf.nodes.length + ' nodes</option>';
    }).join('');
    host.innerHTML = '<div class="nx-batch-panel">' +
      '<div class="nx-http-field"><label for="nx-batch-subflow-' + id + '">Subworkflow to run per item</label>' +
        '<select id="nx-batch-subflow-' + id + '">' + options + '</select></div>' +
      '<div class="nx-logic-row">' +
        '<div class="nx-http-field"><label for="nx-batch-inputmode-' + id + '">Input rows</label>' +
          '<select id="nx-batch-inputmode-' + id + '"><option value="lines"' + (cfg.inputMode === 'lines' ? ' selected' : '') + '>Lines</option><option value="json"' + (cfg.inputMode === 'json' ? ' selected' : '') + '>JSON array</option></select></div>' +
        '<div class="nx-http-field"><label for="nx-batch-outputmode-' + id + '">Output</label>' +
          '<select id="nx-batch-outputmode-' + id + '"><option value="lines"' + (cfg.outputMode === 'lines' ? ' selected' : '') + '>Lines</option><option value="json"' + (cfg.outputMode === 'json' ? ' selected' : '') + '>JSON array</option><option value="concat"' + (cfg.outputMode === 'concat' ? ' selected' : '') + '>Concatenated</option></select></div>' +
      '</div>' +
      '<div class="nx-logic-row">' +
        '<div class="nx-http-field"><label for="nx-batch-max-' + id + '">Max rows</label><input id="nx-batch-max-' + id + '" type="number" min="1" max="1000" value="' + cfg.maxRows + '"></div>' +
        '<label class="nx-logic-check"><input type="checkbox" id="nx-batch-stop-' + id + '"' + (cfg.stopOnError ? ' checked' : '') + '> Stop on first error</label>' +
      '</div>' +
      '<div class="nx-http-note">Each line (or JSON array item) is passed to the chosen subworkflow in order. The subworkflow output is collected into the batch output and forwarded downstream. ' + (subflows.length ? '' : 'Create a subworkflow first by selecting nodes and packing them.') + '</div>' +
    '</div>';
    function save() {
      if (!node.data) node.data = {};
      node.data.batch = sanitizeBatchConfig({
        subflowId: (host.querySelector('#nx-batch-subflow-' + id) || {}).value,
        inputMode: (host.querySelector('#nx-batch-inputmode-' + id) || {}).value,
        outputMode: (host.querySelector('#nx-batch-outputmode-' + id) || {}).value,
        maxRows: (host.querySelector('#nx-batch-max-' + id) || {}).value,
        stopOnError: !!(host.querySelector('#nx-batch-stop-' + id) || {}).checked
      });
      var sub = canvas ? canvas.querySelector('.nx-node[data-node-id="' + id + '"] .nx-node-sub') : null;
      if (sub) sub.textContent = nodeDisplaySub(node);
      scheduleSave();
    }
    ['nx-batch-subflow-', 'nx-batch-inputmode-', 'nx-batch-outputmode-', 'nx-batch-max-', 'nx-batch-stop-'].forEach(function (prefix) {
      var el = host.querySelector('#' + prefix + id);
      if (!el) return;
      el.addEventListener('change', function () { save(); renderNodes(); });
      if (el.type === 'number') el.addEventListener('input', save);
    });
  }

  function runBatchNode(node) {
    return new Promise(function (resolve) {
      if (!node) { resolve({ ok: false, error: 'Node not found' }); return; }
      var cfg = sanitizeBatchConfig(node.data && node.data.batch);
      var comp = subflows.filter(function (x) { return x.id === cfg.subflowId; })[0];
      if (!comp) { resolve({ ok: false, error: 'Pick a subworkflow component first' }); return; }
      var vals = logicInputValues(node);
      var manual = node.data && node.data.input != null ? String(node.data.input) : '';
      var input = manual !== '' ? manual : (vals[0] || '');
      if (!input.trim()) { resolve({ ok: false, needsInput: true, error: 'Batch / Loop requires pipeline input.' }); return; }
      var rows = [];
      if (cfg.inputMode === 'json') {
        var parsed = parseJsonLoose(input);
        if (!parsed.ok || !Array.isArray(parsed.value)) { resolve({ ok: false, error: 'Batch JSON input must be an array.' }); return; }
        rows = parsed.value.slice(0, cfg.maxRows).map(function (x) { return typeof x === 'object' ? JSON.stringify(x) : String(x == null ? '' : x); });
      } else {
        rows = input.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(function (x) { return x !== ''; }).slice(0, cfg.maxRows);
      }
      if (!rows.length) { resolve({ ok: false, needsInput: true, error: 'Batch input has no rows.' }); return; }
      var outputs = [];
      var index = 0;
      var errors = [];
      function next() {
        if (index >= rows.length) {
          var out = cfg.outputMode === 'json' ? JSON.stringify(outputs, null, 2) : (cfg.outputMode === 'concat' ? outputs.join('') : outputs.join('\n'));
          resolve({ ok: errors.length === 0 || !cfg.stopOnError, output: out, label: rows.length + ' row' + (rows.length === 1 ? '' : 's') + ' · ' + comp.name, errors: errors });
          return;
        }
        var rowIndex = index++;
        executeSubflowComponent(comp, rows[rowIndex], 0).then(function (res) {
          if (!res.ok) {
            errors.push({ index: rowIndex, error: res.error || 'Subworkflow failed' });
            if (cfg.stopOnError) {
              resolve({ ok: false, error: 'Row ' + (rowIndex + 1) + ': ' + (res.error || 'Subworkflow failed'), output: outputs.join('\n') });
              return;
            }
            outputs.push('');
          } else {
            outputs.push(res.output == null ? '' : String(res.output));
          }
          setTimeout(next, 15);
        });
      }
      next();
    });
  }

  /* ---------- Case Chat node: read and post case comments ---------- */
  function resolveCaseChatCase(node, caseIdOverride) {
    var doc = null;
    try {
      var parsed = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
      if (parsed && Array.isArray(parsed.cases)) doc = parsed;
    } catch (e) {}
    if (!doc) return { doc: null, case: null, cases: [] };
    var cases = doc.cases.filter(function (c) { return c && c.id; });
    var wanted = caseIdOverride ? String(caseIdOverride) : (node && node.data && node.data.chatCaseId ? String(node.data.chatCaseId) : '');
    if (!wanted) {
      var active = activeCaseInfo();
      if (active && active.id) wanted = String(active.id);
    }
    var c = cases.filter(function (x) { return String(x.id) === wanted; })[0] || cases[0] || null;
    if (c && node) {
      if (!node.data) node.data = {};
      node.data.chatCaseId = String(c.id);
    }
    return { doc: doc, case: c, cases: cases };
  }

  function caseChatTranscript(c) {
    if (!c) return '';
    var list = Array.isArray(c.comments) ? c.comments.slice() : [];
    list.sort(function (a, b) { return String(a && a.at || '').localeCompare(String(b && b.at || '')); });
    return list.map(function (cm) {
      if (!cm) return '';
      return '[' + String(cm.at || '') + '] ' + String(cm.authorName || 'Member') + ': ' + String(cm.text || '');
    }).filter(Boolean).join('\n');
  }

  function caseChatAddComment(doc, c, text) {
    if (!doc || !c) return null;
    var clean = String(text == null ? '' : text).trim().slice(0, 2000);
    if (!clean) return null;
    var now = new Date().toISOString();
    var comment = {
      id: 'c_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      at: now, updatedAt: now,
      authorId: 'nodes-local', authorName: currentCollabName(),
      text: clean, targetType: 'case', targetId: '', targetTitle: String(c.title || c.id),
      mentions: [], attachments: []
    };
    c.comments = Array.isArray(c.comments) ? c.comments : [];
    c.comments.push(comment);
    c.updatedAt = now;
    doc.updatedAt = now;
    if (!doc.version) doc.version = 2;
    try { localStorage.setItem('hugin_case_management_v1', JSON.stringify(doc)); } catch (e) {}
    try { if (typeof window.huginCaseReload === 'function') window.huginCaseReload(); } catch (e2) {}
    return comment;
  }

  function postCaseChatMessage(node, text, fromRun) {
    if (noTeamsMode) { showToast('Chats are off for this local session', 'warn'); return false; }
    var clean = String(text == null ? '' : text).trim().slice(0, 2000);
    if (!clean) { if (!fromRun) showToast('Write a chat message first', 'warn'); return false; }
    var ctx = resolveCaseChatCase(node);
    if (!ctx || !ctx.doc || !ctx.case) { showToast('No case available — create a case first', 'warn'); return false; }
    var comment = caseChatAddComment(ctx.doc, ctx.case, clean);
    if (!comment) return false;
    if (!node.data) node.data = {};
    node.data.input = '';
    node.data.output = caseChatTranscript(ctx.case);
    node.data.chatLastAt = comment.at;
    syncNode(node.id);
    var host = document.getElementById('nx-module-host');
    if (host && inspectorNodeId === node.id) renderCaseChatPanel(node, host);
    refreshInspectorValues(node);
    renderNodes();
    scheduleMonitorNode(node.id);
    scheduleSave();
    showToast('Message posted to case chat', 'success');
    announce('Chat message added to case ' + String(ctx.case.title || ctx.case.id));
    return true;
  }

  function renderCaseChatPanel(node, host) {
    if (!host) return;
    var id = node.id;
    if (noTeamsMode) {
      host.innerHTML = '<div class="nx-chat-panel">' +
        '<div class="nx-chat-off"><span aria-hidden="true">' + preloadIconSvg('lock') + '</span><div><strong>Chats are off for this session</strong><p>You chose to continue without Teams, so case chats, team comments and shared spaces are hidden. Reload Hugin Nodes to sign in to a shared team space.</p></div></div>' +
      '</div>';
      return;
    }
    var ctx = resolveCaseChatCase(node);
    var cases = ctx.cases || [];
    if (!ctx.case) {
      host.innerHTML = '<div class="nx-chat-panel">' +
        '<div class="nx-chat-off"><span aria-hidden="true">' + preloadIconSvg('users') + '</span><div><strong>No case selected for chat</strong><p>Create a case in the Cases module first, then return to this node to message the case team.</p></div></div>' +
      '</div>';
      return;
    }
    var c = ctx.case;
    var comments = Array.isArray(c.comments) ? c.comments.slice() : [];
    comments.sort(function (a, b) { return String(a && a.at || '').localeCompare(String(b && b.at || '')); });
    var options = cases.map(function (x) {
      return '<option value="' + escHtml(x.id) + '"' + (String(x.id) === String(c.id) ? ' selected' : '') + '>' + escHtml(String(x.title || x.id).slice(0, 60)) + '</option>';
    }).join('');
    var listHtml = comments.length ? comments.map(function (cm) {
      if (!cm) return '';
      var author = String(cm.authorName || 'Member');
      var initials = author.trim().slice(0, 2).toUpperCase() || '?';
      var when = '';
      try { when = new Date(cm.at).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) {}
      var targetLabel = cm.targetType === 'finding' && cm.targetTitle ? 'Finding: ' + String(cm.targetTitle).slice(0, 60) : '';
      return '<div class="nx-chat-msg">' +
        '<span class="nx-chat-av" aria-hidden="true">' + escHtml(initials) + '</span>' +
        '<div class="nx-chat-bubble"><div class="nx-chat-meta"><strong>' + escHtml(author) + '</strong>' +
          (targetLabel ? '<span class="nx-chat-target">' + escHtml(targetLabel) + '</span>' : '') +
          '<span class="nx-chat-time">' + escHtml(when) + '</span></div>' +
          '<div class="nx-chat-text">' + escHtml(cm.text || '') + '</div></div>' +
      '</div>';
    }).join('') : '<div class="nx-chat-empty">No messages on this case yet. Write the first update below.</div>';
    host.innerHTML = '<div class="nx-chat-panel" id="nx-chat-panel-' + id + '">' +
      '<div class="nx-chat-head">' +
        '<div class="nx-chat-case-row"><label for="nx-chat-case-' + id + '">Case</label>' +
          '<select id="nx-chat-case-' + id + '">' + options + '</select></div>' +
        '<span class="nx-chat-count">' + comments.length + ' message' + (comments.length === 1 ? '' : 's') + '</span>' +
      '</div>' +
      '<div class="nx-chat-list" id="nx-chat-list-' + id + '" role="log" aria-live="polite" aria-label="Case chat messages">' + listHtml + '</div>' +
      '<div class="nx-chat-compose">' +
        '<textarea id="nx-chat-input-' + id + '" rows="2" placeholder="Message the case team… (@Name to mention)" aria-label="Chat message"></textarea>' +
        '<div class="nx-chat-compose-foot"><span class="nx-chat-hint">Stored as case comments locally · Enter sends · Shift+Enter adds a line</span>' +
          '<button type="button" class="nx-btn nx-btn-sm" id="nx-chat-send-' + id + '">Send message</button></div>' +
      '</div>' +
      '<div class="nx-chat-note">Case chat posts to the selected case comment thread. Messages also appear in Teams &amp; Collaboration → Comments and sync with team case data.</div>' +
    '</div>';
    var sel = host.querySelector('#nx-chat-case-' + id);
    if (sel) sel.addEventListener('change', function () {
      if (!node.data) node.data = {};
      node.data.chatCaseId = sel.value;
      var nextCtx = resolveCaseChatCase(node);
      node.data.output = caseChatTranscript(nextCtx.case);
      syncNode(node.id);
      renderCaseChatPanel(node, host);
      refreshInspectorValues(node);
      scheduleSave();
    });
    var sendBtn = host.querySelector('#nx-chat-send-' + id);
    var input = host.querySelector('#nx-chat-input-' + id);
    function sendNow() {
      if (!input) return;
      if (postCaseChatMessage(node, input.value)) {
        input.value = '';
        try { input.focus(); } catch (e) {}
      }
    }
    if (sendBtn) sendBtn.addEventListener('click', function (e) { e.stopPropagation(); sendNow(); });
    if (input) {
      input.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendNow(); }
      });
    }
    var listEl = host.querySelector('#nx-chat-list-' + id);
    if (listEl) listEl.scrollTop = listEl.scrollHeight;
  }

  function computeCommonGround() {
    var cases = getCaseListForCommon();
    var selMap = loadCommonSelection();
    var selected = cases.filter(function (c) { return selMap[c.id] !== false; });
    var desktopMap = detectCaseDesktops(cases);
    var allMap = {};
    var perCase = [];
    selected.forEach(function (c) {
      var list = extractCaseIndicators(c);
      perCase.push({ id: c.id, title: c.title, total: list.length });
      list.forEach(function (ind) {
        var key = ind.kind.toLowerCase() + ':' + ind.value;
        if (!allMap[key]) allMap[key] = { kind: ind.kind, value: ind.value, caseCount: 0, cases: [] };
        if (allMap[key].cases.indexOf(c.id) < 0) {
          allMap[key].cases.push(c.id);
          allMap[key].caseCount++;
        }
      });
    });
    var shared = Object.keys(allMap).map(function (k) { return allMap[k]; }).filter(function (x) { return x.caseCount >= 2; });
    shared.sort(function (a, b) { return b.caseCount - a.caseCount || a.kind.localeCompare(b.kind) || a.value.localeCompare(b.value); });
    var sharedAll = shared.filter(function (x) { return x.caseCount === selected.length; });
    var lines = [];
    lines.push('Common Ground comparison');
    lines.push('Cases compared: ' + selected.length + ' — ' + selected.map(function (c) { return c.title; }).join(' + '));
    lines.push('Shared denominators: ' + shared.length + ' (in all ' + selected.length + ' cases: ' + sharedAll.length + ')');
    shared.slice(0, 25).forEach(function (d) { lines.push('- [' + d.kind + '] ' + d.value + ' (' + d.caseCount + '/' + selected.length + ' cases)'); });
    return {
      cases: cases,
      selected: selected,
      desktopMap: desktopMap,
      sharedAll: sharedAll,
      shared: shared,
      perCase: perCase,
      summaryText: lines.join('\n')
    };
  }

  function commonSelectionChanged() {
    saveCommonSelection();
    var node = nodes.find(function (n) { return n.id === selectedNodeId; });
    if (node && node.tab === 'common-tab') {
      var host = document.getElementById('nx-module-host');
      if (host) renderCommonGroundPanel(node, host);
      var cg = computeCommonGround();
      node.data.output = cg.summaryText;
      syncNode(node.id);
      refreshInspectorValues(node);
      scheduleSave();
    }
  }

  function commonGroundNote(cg) {
    return 'Shared denominators across ' + cg.selected.length + ' cases (' + cg.selected.map(function (c) { return c.title; }).join(' + ') + '):\n' +
      cg.shared.slice(0, 60).map(function (d) { return '- [' + d.kind + '] ' + d.value + ' (' + d.caseCount + '/' + cg.selected.length + ' cases)'; }).join('\n');
  }

  function renderCommonGroundPanel(node, host) {
    if (!host) return;
    var cg = computeCommonGround();
    var selMap = loadCommonSelection();
    var desktopCount = 0;
    var seenDesk = {};
    cg.cases.forEach(function (c) { (cg.desktopMap[c.id] || []).forEach(function (d) { if (!seenDesk[d]) { seenDesk[d] = true; desktopCount++; } }); });
    var html = '<div class="nx-common-panel">' +
      '<div class="nx-common-head"><div><strong>Compare cases</strong><span>Select cases from any desktop — shared indicators become common denominators.</span></div>' +
        '<div class="nx-common-stats"><span><b>' + cg.selected.length + '</b> selected</span><span><b>' + cg.sharedAll.length + '</b> in all</span><span><b>' + cg.shared.length + '</b> shared 2+</span>' + (desktopCount ? '<span><b>' + desktopCount + '</b> desktop' + (desktopCount === 1 ? '' : 's') + '</span>' : '') + '</div></div>';
    if (!cg.cases.length) {
      html += '<div class="nx-common-empty">No cases yet. Create cases in the Cases module, then return here to compare them across virtual desktops.</div>';
    } else {
      html += '<div class="nx-common-cases">';
      cg.cases.forEach(function (c) {
        var checked = selMap[c.id] !== false;
        var desks = cg.desktopMap[c.id] || [];
        html += '<label class="nx-common-case' + (checked ? ' checked' : '') + '">' +
          '<input type="checkbox" data-common-case="' + escHtml(c.id) + '"' + (checked ? ' checked' : '') + '>' +
          '<span class="nx-common-case-copy"><strong>' + escHtml(c.title) + '</strong>' +
          '<span>' + escHtml(c.status) + (c.tags && c.tags.length ? ' · ' + c.tags.slice(0, 4).map(function (t) { return '#' + escHtml(t); }).join(' ') : '') + '</span></span>' +
          '<span class="nx-common-desks">' + (desks.length ? desks.map(function (d) { return '<span>' + escHtml(d) + '</span>'; }).join('') : '<span class="none">No desktop link</span>') + '</span>' +
        '</label>';
      });
      html += '</div>';
      if (cg.selected.length < 2) {
        html += '<div class="nx-common-empty">Select at least two cases to find common denominators.</div>';
      } else {
        html += '<div class="nx-common-actions"><button type="button" class="nx-btn nx-btn-sm nx-btn-outline" data-common-refresh>Refresh</button>' +
          '<button type="button" class="nx-btn nx-btn-sm nx-btn-outline" data-common-facts>Add shared to Facts</button>' +
          '<button type="button" class="nx-btn nx-btn-sm nx-btn-outline" data-common-active>Send to active case</button>' +
          '<button type="button" class="nx-btn nx-btn-sm" data-common-case-create>Create shared case</button></div>';
        if (!cg.shared.length) {
          html += '<div class="nx-common-empty">No shared denominators found between the selected cases yet.</div>';
        } else {
          html += '<div class="nx-common-list-title">Common denominators <span>' + cg.shared.length + '</span></div><div class="nx-common-list">';
          cg.shared.slice(0, 80).forEach(function (d) {
            var titles = d.cases.map(function (id) { var c = cg.selected.filter(function (x) { return x.id === id; })[0]; return c ? c.title : id; }).slice(0, 4).join(', ');
            html += '<div class="nx-common-item' + (d.caseCount === cg.selected.length ? ' all' : '') + '">' +
              '<span class="nx-common-kind">' + escHtml(d.kind) + '</span>' +
              '<span class="nx-common-value">' + escHtml(d.value) + '</span>' +
              '<span class="nx-common-coverage">' + d.caseCount + '/' + cg.selected.length + '</span>' +
              '<span class="nx-common-in">' + escHtml(titles) + (d.cases.length > 4 ? ' +' + (d.cases.length - 4) : '') + '</span>' +
            '</div>';
          });
          html += '</div>';
        }
        if (cg.perCase.length) {
          html += '<div class="nx-common-percase">' + cg.perCase.map(function (p) {
            var sharedCount = cg.shared.filter(function (d) { return d.cases.indexOf(p.id) >= 0; }).length;
            var pct = p.total ? Math.round(sharedCount / p.total * 100) : 0;
            return '<div class="nx-common-percase-item"><span>' + escHtml(p.title) + '</span><span>' + sharedCount + '/' + p.total + ' shared</span><i><b style="width:' + pct + '%"></b></i></div>';
          }).join('') + '</div>';
        }
      }
    }
    html += '</div>';
    host.innerHTML = html;
    var caseBoxes = host.querySelectorAll('[data-common-case]');
    Array.prototype.forEach.call(caseBoxes, function (cb) {
      cb.addEventListener('change', function () {
        var map = loadCommonSelection();
        map[cb.getAttribute('data-common-case')] = cb.checked;
        commonSelectionChanged();
      });
    });
    var refreshBtn = host.querySelector('[data-common-refresh]');
    if (refreshBtn) refreshBtn.addEventListener('click', function () {
      var fresh = computeCommonGround();
      node.data.output = fresh.summaryText;
      renderCommonGroundPanel(node, host);
      syncNode(node.id);
      refreshInspectorValues(node);
      scheduleSave();
      showToast('Comparison refreshed', 'info');
    });
    var factsBtn = host.querySelector('[data-common-facts]');
    if (factsBtn) factsBtn.addEventListener('click', function () {
      var fresh = computeCommonGround();
      var count = 0;
      fresh.shared.slice(0, 20).forEach(function (d) {
        var text = 'Shared denominator: ' + d.value + ' — ' + d.caseCount + '/' + fresh.selected.length + ' cases';
        var norm = text.toLowerCase().replace(/\s+/g, ' ');
        if (periphery.facts.some(function (f) { return String(f.text || '').trim().toLowerCase().replace(/\s+/g, ' ') === norm; })) return;
        var cat = /email|domain|ip|handle|wallet|iban/i.test(d.kind) ? 'Identity' : (inferCategory(d.value + ' ' + d.kind) || 'Other');
        periphery.facts.unshift({ id: 'fact_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6), text: text, category: cat, count: Math.min(3, d.caseCount), auto: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), caseId: '' });
        count++;
      });
      if (!count) { showToast('No new shared denominators to add', 'info'); return; }
      if (periphery.facts.length > 80) periphery.facts.length = 80;
      savePeriphery();
      renderPeripheryCard();
      updatePeripheryCaseChip();
      showToast('Added ' + count + ' shared denominator' + (count === 1 ? '' : 's') + ' to Facts', 'success');
      announce('Added shared denominators to Facts');
    });
    var activeBtn = host.querySelector('[data-common-active]');
    if (activeBtn) activeBtn.addEventListener('click', function () {
      var fresh = computeCommonGround();
      var c = activeCaseInfo();
      if (!c) { showToast('Open or create a case first', 'warn'); return; }
      if (!fresh.shared.length) { showToast('No shared denominators to send', 'info'); return; }
      if (typeof window.huginCaseNoteAdd !== 'function') { showToast('Case module is not ready', 'error'); return; }
      var ok = false;
      try { ok = window.huginCaseNoteAdd(commonGroundNote(fresh)); } catch (e) {}
      if (!ok) { showToast('Could not add to active case', 'error'); return; }
      showToast('Shared denominators sent to ' + c.title, 'success');
      announce('Shared denominators sent to ' + c.title);
    });
    var createBtn = host.querySelector('[data-common-case-create]');
    if (createBtn) createBtn.addEventListener('click', function () {
      var fresh = computeCommonGround();
      if (!fresh.shared.length) { showToast('No shared denominators to create a case from', 'info'); return; }
      if (typeof window.huginCaseNew !== 'function') { showToast('Case module is not ready', 'error'); return; }
      var title = 'Shared denominators · ' + fresh.selected.map(function (c) { return c.title; }).join(' + ');
      if (title.length > 110) title = title.slice(0, 110);
      try {
        window.huginCaseNew();
        var newId = '';
        try { newId = window.huginCaseActiveId ? window.huginCaseActiveId() : ''; } catch (e0) {}
        if (newId && typeof window.huginCaseField === 'function') window.huginCaseField('title', title);
        if (newId && typeof window.huginCaseField === 'function') window.huginCaseField('summary', 'Shared denominators across ' + fresh.selected.length + ' cases: ' + fresh.selected.map(function (c) { return c.title; }).join(' + '));
        if (newId && typeof window.huginCaseTagsSave === 'function') window.huginCaseTagsSave(newId, 'shared,common-denominator');
        if (typeof window.huginCaseNoteAdd === 'function') window.huginCaseNoteAdd(commonGroundNote(fresh));
        showToast('Shared case created: ' + title, 'success');
        announce('Shared case created from common denominators');
      } catch (e) {
        showToast('Could not create shared case', 'error');
      }
    });
  }

  function toolTitleOf(card) {
    if (!card) return 'Tool';
    var el = card.querySelector('summary h3, summary > span:first-child, summary, h3, h4, .od-hub-title, strong');
    var title = el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
    if (!title) title = card.id || 'Tool';
    if (title.length > 90) title = title.slice(0, 90);
    return title;
  }

  function getToolIndex() {
    if (toolIndexCache) return toolIndexCache;
    var out = [];
    var seen = {};
    var seenCommand = {};
    TAB_ORDER.forEach(function (tabId) {
      var tabEl = document.getElementById(tabId);
      if (!tabEl) return;
      var cards = tabEl.querySelectorAll('details.card[id], .card[id]');
      Array.prototype.forEach.call(cards, function (el) {
        var id = el.id;
        if (!id || seen[id]) return;
        seen[id] = true;
        var title = toolTitleOf(el);
        if (!title || title.length < 2) return;
        var cmdKey = tabId + '|' + title.trim().toLowerCase().replace(/\s+/g, ' ');
        if (seenCommand[cmdKey]) return;
        seenCommand[cmdKey] = true;
        out.push({ tab: tabId, card: id, title: title, group: TABS[tabId].title });
      });
    });
    out.push({ tab: 'server-tab', card: 'server:control', title: 'Helper Server · Start/Stop & local tools', group: 'System' });
    out.push({ tab: 'common-tab', card: 'common:compare', title: 'Compare cases & common denominators', group: 'Workflow' });
    out.push({ tab: 'chat-tab', card: 'chat:case', title: 'Case Chat · team messages on a case', group: 'Workflow' });
    out.push({ tab: 'http-tab', card: 'http:request', title: 'HTTP Request · fetch a URL and pass response downstream', group: 'Workflow' });
    out.push({ tab: 'delay-tab', card: 'delay:wait', title: 'Delay · wait before passing input downstream', group: 'Workflow' });
    out.push({ tab: 'batch-tab', card: 'batch:loop', title: 'Batch / Loop · run a subworkflow per line or JSON item', group: 'Workflow' });
    globalToolItems().forEach(function (item) {
      out.push({ tab: 'global-tab', card: 'global:' + item.name, title: 'Global: ' + item.label, group: 'Global tools', action: item.name, icon: item.icon });
    });
    toolIndexCache = out;
    return out;
  }

  function isTeamsRelatedTool(tool) {
    if (!tool) return false;
    return tool.tab === 'chat-tab' || /\b(team|collab|chat)\b/i.test(String(tool.title || ''));
  }

  function revealToolCardInHost(cardId, host, flash) {
    var card = document.getElementById(cardId);
    if (!card || !host) return false;
    var p = card;
    while (p && p !== host) {
      if (p.tagName === 'DETAILS' && !p.open) p.open = true;
      p = p.parentElement;
    }
    try {
      var ap = card.closest ? card.closest('.od-api-panel') : null;
      if (ap && ap.hidden) {
        var apiTab = document.querySelector('#api-tab .od-subtab[data-od-api-tab="' + ap.getAttribute('data-od-api-panel') + '"]');
        if (apiTab) apiTab.click();
      }
    } catch (e1) {}
    try {
      if (typeof window.odHubShowCard === 'function') window.odHubShowCard(cardId);
    } catch (e2) {}
    try { card.scrollIntoView({ block: 'center' }); } catch (e3) { try { card.scrollIntoView(); } catch (e4) {} }
    if (flash) {
      card.classList.remove('nx-tool-highlight');
      void card.offsetWidth;
      card.classList.add('nx-tool-highlight');
      setTimeout(function () { card.classList.remove('nx-tool-highlight'); }, 1700);
    }
    return true;
  }

  function openToolInNode(tabId, cardId) {
    if (!TABS[tabId] || !cardId) return;
    var tool = getToolIndex().filter(function (t) { return t.tab === tabId && t.card === cardId; })[0];
    if (noTeamsMode && (tabId === 'chat-tab' || isTeamsRelatedTool(tool))) { showToast('Teams and chats are off for this local session', 'warn'); return; }
    rememberRecentSpec({ tab: tabId, card: cardId, title: (tool && tool.title) || cardId, group: (tool && tool.group) || TABS[tabId].title });
    var rect = canvasWrap.getBoundingClientRect();
    var visW = visibleCanvasWidth(true);
    var baseX = (visW / 2 - panX) / zoom - 132;
    var baseY = (rect.height / 2 - panY) / zoom - 100;
    var spot = findFreeSpot(baseX, baseY);
    var node = addNode(tabId, spot.x, spot.y, {
      tool: cardId,
      toolTitle: tool ? tool.title : cardId,
      action: tool && tool.action ? tool.action : ''
    });
    if (!node) return;
    setSingleSelection(node.id);
    render();
    openInspector(node.id, true);
    scheduleSave();
    showToast('Added ' + nodeDisplayTitle(node) + ' node', 'success');
    announce('Added ' + nodeDisplayTitle(node) + ' node');
    if (tool && tool.tab !== 'global-tab' && tool.tab !== 'common-tab' && tool.tab !== 'server-tab' && tool.tab !== 'chat-tab' && tool.tab !== 'http-tab' && tool.tab !== 'delay-tab' && tool.tab !== 'batch-tab') {
      setTimeout(function () { revealToolCardInHost(cardId, document.getElementById('nx-module-host'), true); }, 90);
    }
  }

  function getPaletteCommands() {
    var cmds = [];
    TAB_ORDER.forEach(function (tabId) {
      var info = TABS[tabId];
      cmds.push({
        label: 'Add ' + info.title,
        sub: 'Module · ' + info.group,
        icon: '+',
        run: function () { addModuleSmart(tabId); }
      });
    });
    LOGIC_TABS.forEach(function (tabId) {
      var linfo = TABS[tabId];
      cmds.push({
        label: 'Add logic node: ' + linfo.title,
        sub: 'Logic · ' + linfo.sub,
        icon: '◆',
        run: function () { addModuleSmart(tabId); }
      });
    });
    cmds.push({ label: 'Add transform node', sub: 'Transform · extract, regex, split/join, dedupe or convert', icon: '⇄', run: function () { addModuleSmart('transform-tab'); } });
    [['json-field', 'Extract JSON field'], ['regex-extract', 'Regex extract'], ['regex-replace', 'Regex replace'], ['csv-to-json', 'CSV to JSON'], ['json-to-csv', 'JSON to CSV'], ['split', 'Split to lines'], ['join', 'Join lines'], ['dedupe', 'Dedupe lines'], ['fuzzy-dedupe', 'Fuzzy dedupe'], ['field-map', 'Field rename / map'], ['join-keys', 'Join JSON arrays on key'], ['yaml-to-json', 'YAML to JSON'], ['json-to-yaml', 'JSON to YAML'], ['xml-to-json', 'XML to JSON'], ['html-to-text', 'HTML to text'], ['template', 'Text template']].forEach(function (pair) {
      cmds.push({ label: 'Add transform: ' + pair[1], sub: 'Transform · ' + pair[0], icon: '⇄', run: function () {
        var rect = canvasWrap.getBoundingClientRect();
        var visW = visibleCanvasWidth(true);
        var spot = findFreeSpot((visW / 2 - panX) / zoom - 132, (rect.height / 2 - panY) / zoom - 100);
        var n = addNode('transform-tab', spot.x, spot.y);
        if (!n) return;
        n.data.transform = sanitizeNodeTransform('transform-tab', Object.assign(defaultTransformConfig(), { op: pair[0] }));
        setSingleSelection(n.id); render(); openInspector(n.id, true); scheduleSave();
        showToast('Added transform node: ' + pair[1], 'success');
      } });
    });
    cmds.push({ label: 'Add table / notebook node', sub: 'Table · rows, notes and CSV / Markdown export', icon: '▦', run: function () { addModuleSmart('table-tab'); } });
    if (!noTeamsMode) cmds.push({ label: 'Add case chat node', sub: 'Chat · team messages on a case', icon: '▣', run: function () { addModuleSmart('chat-tab'); } });
    cmds.push({ label: 'Add HTTP request node', sub: 'HTTP · fetch a URL and pass the response downstream', icon: '⇄', run: function () { addModuleSmart('http-tab'); } });
    cmds.push({ label: 'Add delay node', sub: 'Workflow · wait before passing input downstream', icon: '◷', run: function () { addModuleSmart('delay-tab'); } });
    cmds.push({ label: 'Add batch / loop node', sub: 'Workflow · run a subworkflow once per line or JSON item', icon: '↻', run: function () { addModuleSmart('batch-tab'); } });
    EXT_NODE_TABS.forEach(function (tabId) {
      var edef = extensions.filter(function (x) { return x.tab === tabId; })[0];
      if (!edef) return;
      cmds.push({ label: 'Add extension node: ' + edef.title, sub: 'Extension · ' + edef.packageName + ' v' + edef.packageVersion, icon: '◆', run: function () { addModuleSmart(tabId); } });
    });
    cmds.push({ label: 'Manage extensions & node packages', sub: 'Extensions · import/export node packages and runtime API', icon: '▣', run: openExtensionManager });
    nodes.forEach(function (n) {
      var info = TABS[n.tab];
      cmds.push({
        label: 'Go to ' + nodeDisplayTitle(n),
        sub: 'Node · ' + n.id,
        icon: '◎',
        run: function () { centerNode(n.id); }
      });
    });
    if (selectedNodeId) {
      var selectedNode = nodes.find(function (n) { return n.id === selectedNodeId; });
      var suggestedTab = selectedNode ? getSuggestedTab(selectedNode) : null;
      if (suggestedTab && TABS[suggestedTab]) {
        cmds.push({ label: 'Add suggested: ' + TABS[suggestedTab].title, sub: 'Smart · auto-connect from selected node', icon: '✦', run: function () { addSuggestedNode(selectedNodeId); } });
      }
      cmds.push({ label: 'Run from selected node', sub: 'Workflow · re-run this node and downstream nodes in order', icon: '▶', run: function () { rerunFromNode(selectedNodeId); } });
      cmds.push({ label: 'Start debug run (step-through)', sub: 'Debug · pause before first node, step or continue through breakpoints', icon: '▷', run: function () { startDebugRun(selectedNodeId || null); } });
      cmds.push({ label: 'Toggle breakpoint on selected node', sub: 'Debug · pause workflow before this node runs', icon: '●', run: function () { toggleNodeBreakpoint(selectedNodeId); } });
      cmds.push({ label: isNodePinned(selectedNode) ? 'Unpin selected node from bar' : 'Pin selected node to bar', sub: 'Favorite · bar icon', icon: '☆', run: function () { togglePinnedNode(selectedNodeId); } });
    }
    if (pipelineRunning) {
      cmds.push({ label: 'Stop running workflow', sub: 'Workflow · cancel current run', icon: '■', run: cancelWorkflow });
    } else {
      cmds.push({ label: 'Run whole workflow', sub: 'Workflow · execute all nodes in dependency order', icon: '▶', run: function () { runWorkflow(null); } });
    }
    cmds.push({ label: 'Dry run whole workflow', sub: 'Sandbox · simulate without executing modules', icon: '▷', run: function () { dryRunWorkflow(null); } });
    if (selectedNodeId) {
      cmds.push({ label: 'Dry run from selected node', sub: 'Sandbox · simulate downstream chain', icon: '▷', run: function () { dryRunWorkflow(selectedNodeId); } });
    }
    cmds.push({ label: 'Add sticky note', sub: 'Canvas · movable note card', icon: '✎', run: addStickyNoteSmart });
    cmds.push({ label: sandboxDrawMode ? 'Cancel sandbox zone drawing' : 'Draw sandbox rectangle on desktop', sub: 'Sandbox · drag a rectangle where everything runs in sandbox preview', icon: '▣', run: function () { drawSandboxZoneMode(); } });
    if (selectedIds().length) cmds.push({ label: 'Create sandbox zone around selection', sub: 'Sandbox · rectangle around selected nodes', icon: '▣', run: sandboxZoneAroundSelection });
    if (sandboxZones.length) cmds.push({ label: 'Clear all sandbox zones', sub: 'Sandbox · remove zones, keep nodes', icon: '⌫', run: function () { sandboxZones = []; render(); scheduleSave(); showToast('Sandbox zones cleared', 'info'); } });
    cmds.push({ label: isNodesSandboxOn() ? 'Disable sandbox links' : 'Enable sandbox links', sub: 'Security · show URLs and confirm before opening external results', icon: '⛨', run: toggleNodesSandbox });
    cmds.push({ label: 'Open quick tour / getting started', sub: 'Help · guided introduction to profiles, canvas, inspector and cases', icon: '◎', run: function () { openNodesTour(0); } });
    cmds.push({ label: 'Team sign-in / switch user', sub: 'Account · sign in to a shared team space', icon: '◎', run: openPreloadLogin });
    cmds.push({ label: 'Expand / collapse inspector cards', sub: 'Inspector · open all cards or close all', icon: '⇕', run: toggleInspectorFoldAll });
    cmds.push({ label: 'Server setup guide', sub: 'Help · local helper server quick guide', icon: 'ℹ', run: function () { openNodesServerGuide(); } });
    cmds.push({ label: 'Python installation guide', sub: 'Help · jump to Python installation steps', icon: 'ℹ', run: function () { openNodesServerGuide('python'); } });
    cmds.push({ label: (document.body.classList.contains('od-fullscreen') || document.documentElement.classList.contains('od-fullscreen')) ? 'Exit fullscreen' : 'Enter fullscreen', sub: 'Workspace · Ctrl+Shift+F', icon: '⛶', run: function () { if (typeof window.odFullscreenToggle === 'function') window.odFullscreenToggle(); setTimeout(function () { var b = document.querySelector('.nx-fullscreen-btn'); if (b) b.classList.toggle('active', document.body.classList.contains('od-fullscreen')); updateSessionChip(); }, 150); } });
    cmds.push({ label: workflowLocked ? 'Unlock whole workflow' : 'Lock whole workflow (read-only)', sub: 'Protection · block add/edit/move/delete until unlocked', icon: 'lock', run: function () {
      if (workflowLocked) { workflowLocked = false; render(); scheduleSave(); showToast('Workflow unlocked', 'success'); announce('Workflow unlocked'); return; }
      if (isViewerRole()) { showToast('Read-only Viewer role cannot lock or unlock workflow', 'warn'); return; }
      workflowLocked = true; render(); saveGraph(); showToast('Workflow locked — editing and moving are blocked', 'success'); announce('Workflow locked'); focusCanvas(); } });
    if (stickyNotes.length) {
      cmds.push({ label: 'Clear all sticky notes', sub: 'Canvas · remove note cards', icon: '⌫', run: function () {
        stickyNotes = [];
        renderStickyNotes();
        scheduleSave();
        showToast('Sticky notes cleared', 'info');
      } });
    }
    getToolIndex().forEach(function (tool) {
      if (noTeamsMode && isTeamsRelatedTool(tool)) return;
      cmds.push({
        label: tool.title,
        sub: 'Tool · ' + tool.group,
        icon: '◆',
        run: function () { openToolInNode(tool.tab, tool.card); }
      });
    });
    WORKFLOWS.forEach(function (wf) {
      cmds.push({ label: 'Add template: ' + wf.name, sub: 'Workflow template · ' + wf.tabs.length + ' connected nodes', icon: '❖', run: function () { addWorkflowTemplate(wf); } });
    });
    customTemplates.forEach(function (tpl) {
      cmds.push({ label: 'Add custom template: ' + tpl.name, sub: 'Workflow template · Custom · ' + tpl.nodes.length + ' nodes', icon: '❖', run: function () { instantiateCustomTemplate(tpl); } });
    });
    cmds.push({ label: 'New node network', sub: 'Profile + virtual desktop · blank start graph', icon: '＋', run: createNewNetwork });
    cmds.push({ label: 'Save current network as profile', sub: 'Profile · stores graph, dock icons and colour', icon: '▤', run: openProfileMenu });
    cmds.push({ label: 'Add a fact to Facts', sub: 'Facts card · focus fact input', icon: '✦', run: function () { openFactsFocus('facts'); } });
    cmds.push({ label: 'Label an interesting person', sub: 'Facts card · People tab', icon: '★', run: function () { openFactsFocus('people'); } });
    cmds.push({ label: document.body.classList.contains('nx-simple-mode') ? 'Switch to Advanced mode' : 'Switch to Simple mode', sub: 'Mode · show more or fewer controls', icon: '◐', run: function () { applyMode(document.body.classList.contains('nx-simple-mode') ? 'advanced' : 'simple', true); } });
    if (!noTeamsMode && typeof window.odCollabToggle === 'function') {
      cmds.push({ label: 'Teams & Collaboration', sub: 'Global · open collaboration panel', icon: '◎', run: function () { try { window.odCollabToggle(); } catch (e) {} } });
    }
    getCaseListForCommon().slice(0, 12).forEach(function (c) {
      cmds.push({ label: 'Case: ' + c.title, sub: 'Open case in Cases node · ' + c.status, icon: '▣', run: function () { openCaseInWorkspace(c.id, c.title); } });
    });
    cmds.push({ label: 'Rename current desktop', sub: 'Desktop · double-click a tab or use this', icon: '✎', run: function () { beginDesktopRename(activeDesktopId); } });
    cmds.push({ label: 'Duplicate current desktop', sub: 'Desktop · copy graph to a new desktop', icon: '⧉', run: function () { duplicateDesktop(activeDesktopId); } });
    if (desktops.length > 1) {
      cmds.push({ label: 'Move current desktop left', sub: 'Desktop · reorder tabs', icon: '←', run: function () { moveDesktop(activeDesktopId, -1); } });
      cmds.push({ label: 'Move current desktop right', sub: 'Desktop · reorder tabs', icon: '→', run: function () { moveDesktop(activeDesktopId, 1); } });
      cmds.push({ label: 'Remove current desktop', sub: 'Desktop · delete workspace', icon: '⊟', run: removeCurrentDesktop });
    }
    desktops.forEach(function (d, i) {
      if (d.id === activeDesktopId) return;
      cmds.push({ label: 'Switch to ' + (d.name || ('Desktop ' + (i + 1))), sub: 'Desktop · Alt+' + (i + 1), icon: '▣', run: function () { switchDesktop(d.id); } });
    });
    if (favorites.length) cmds.push({ label: 'Clear favorite bar icons', sub: 'Favorite · remove all pinned icons', icon: '☆', run: function () { favorites = []; saveFavorites(); renderFavorites(); showToast('Favorite icons cleared', 'info'); } });
    profiles.forEach(function (p) {
      cmds.push({ label: 'Profile: ' + p.name, sub: 'Workspace profile · ' + p.favorites.length + ' pinned icon' + (p.favorites.length === 1 ? '' : 's'), icon: p.id === activeProfileId ? '◉' : '○', run: function () { switchProfile(p.id); } });
    });
    cmds.push({ label: 'Manage node network profiles', sub: 'Profiles · save/rename/open saved networks', icon: '▤', run: openProfileMenu });
    cmds.push({ label: 'Auto arrange nodes', sub: 'Layout · hierarchical dependency columns', icon: '▦', run: autoLayout });
    cmds.push({ label: 'Auto layout: radial', sub: 'Layout · concentric dependency rings', icon: '◎', run: function () { autoLayout('radial'); } });
    cmds.push({ label: 'Auto layout: compact grid', sub: 'Layout · dense square grid for large graphs', icon: '▦', run: function () { autoLayout('grid'); } });
    cmds.push({ label: 'Fit view', sub: 'Action', icon: '⛶', run: fitView });
    cmds.push({ label: 'Reset view', sub: 'Action', icon: '↺', run: resetView });
    var selIdsForBulk = selectedIds();
    if (selIdsForBulk.length) {
      cmds.push({ label: 'Run selected node' + (selIdsForBulk.length === 1 ? '' : 's'), sub: 'Selection · execute selected nodes in order', icon: '▶', run: runSelectedNodes });
      cmds.push({ label: 'Tag selected node' + (selIdsForBulk.length === 1 ? '' : 's'), sub: 'Selection · add comma-separated tags', icon: '◆', run: tagSelectedNodes });
      cmds.push({ label: 'Bypass / enable selected node' + (selIdsForBulk.length === 1 ? '' : 's'), sub: 'Selection · toggle passthrough', icon: '⊘', run: toggleBypassSelected });
    }
    if (selIdsForBulk.length >= 2) {
      cmds.push({ label: 'Align selected left', sub: 'Layout · align edges', icon: '▏', run: function () { alignSelected('left'); } });
      cmds.push({ label: 'Align selected right', sub: 'Layout · align edges', icon: '▕', run: function () { alignSelected('right'); } });
      cmds.push({ label: 'Align selected centers', sub: 'Layout · horizontal centers', icon: '▥', run: function () { alignSelected('center'); } });
      cmds.push({ label: 'Align selected top', sub: 'Layout · align edges', icon: '▔', run: function () { alignSelected('top'); } });
      cmds.push({ label: 'Align selected bottom', sub: 'Layout · align edges', icon: '▁', run: function () { alignSelected('bottom'); } });
      cmds.push({ label: 'Align selected middles', sub: 'Layout · vertical centers', icon: '▤', run: function () { alignSelected('middle'); } });
      cmds.push({ label: 'Group selected nodes', sub: 'Group · create a movable frame', icon: '▣', run: groupSelected });
      cmds.push({ label: 'Save selection as workflow template', sub: 'Template · reuse selected nodes + links', icon: '❖', run: saveSelectionTemplate });
    }
    if (selIdsForBulk.length >= 3) {
      cmds.push({ label: 'Distribute selected horizontally', sub: 'Layout · even spacing', icon: '↔', run: function () { distributeSelected('horizontal'); } });
      cmds.push({ label: 'Distribute selected vertically', sub: 'Layout · even spacing', icon: '↕', run: function () { distributeSelected('vertical'); } });
    }
    if (selIdsForBulk.length) {
      cmds.push({ label: 'Ungroup selected nodes', sub: 'Group · remove group frame', icon: '▢', run: ungroupSelected });
      cmds.push({ label: 'Delete group & selected nodes', sub: 'Group · remove frame and nodes', icon: '⌫', run: deleteGroupForSelected });
    }
    cmds.push({ label: 'Manage workflow templates', sub: 'Template · save, delete, export or import', icon: '❖', run: openTemplateDialog });
    cmds.push({ label: 'Retry failed nodes', sub: 'Workflow · rerun last failed nodes', icon: '↻', run: retryFailedNodes });
    cmds.push({ label: 'Show last workflow run', sub: 'Workflow · node order', icon: '≡', run: showLastWorkflowRun });
    cmds.push({ label: 'Open workflow run panel', sub: 'Workflow · run log, retry and history', icon: '≡', run: openWorkflowRunPanel });
    cmds.push({ label: 'Open run timeline / Gantt', sub: 'Timeline · step durations, waits and run comparison', icon: '▤', run: openRunTimelinePanel });
    if (!noTeamsMode) {
      cmds.push({ label: 'Sync graph with team', sub: 'Team sync · graph, comments, locks and presence', icon: '⇄', run: function () { syncGraphWithTeam(false); } });
      cmds.push({ label: 'Open team graph sync panel', sub: 'Team sync · endpoint status and conflict resolution', icon: '⇄', run: openGraphSyncPanel });
      if (graphSyncConflict) cmds.push({ label: 'Resolve graph sync conflict', sub: 'Team sync · keep local, use remote or merge', icon: '▲', run: openGraphSyncPanel });
    }
    cmds.push({ label: 'Global search', sub: 'Search · nodes, desktops, notes, comments, cases, checkpoints, templates, runs', icon: '⌕', run: openGlobalSearch });
    cmds.push({ label: 'Backup & restore', sub: 'Backup · rolling local snapshots and restore', icon: '▣', run: openBackupPanel });
    cmds.push({ label: 'Create backup now', sub: 'Backup · manual snapshot', icon: '▣', run: function () { createLocalBackup('Manual backup', false); } });
    if (listLocalBackups().length) cmds.push({ label: 'Restore latest backup', sub: 'Backup · previous workspace', icon: '↺', run: function () { var arr = listLocalBackups(); if (arr.length) restoreLocalBackup(arr[0].id); } });
    cmds.push({ label: 'Privacy, redaction & encryption', sub: 'Privacy · mask PII, encrypt checkpoints and backups', icon: 'lock', run: openPrivacyPanel });
    cmds.push({ label: 'Check graph health', sub: 'Lint · missing inputs, loops, stale outputs', icon: '◆', run: openGraphHealthPanel });
    cmds.push({ label: 'Open trigger dashboard', sub: 'Automation · active triggers and pause controls', icon: '⚡', run: openTriggerDashboard });
    cmds.push({ label: 'Save graph checkpoint', sub: 'Checkpoint · named local graph snapshot', icon: '◉', run: openCheckpointDialog });
    cmds.push({ label: 'Manage graph checkpoints', sub: 'Checkpoint · restore, compare, delete', icon: '◉', run: openCheckpointDialog });
    cmds.push({ label: 'Inspect selected node output', sub: 'Output · JSON fields, compare and pin', icon: '▤', run: openOutputInspector });
    if (focusFilter) cmds.push({ label: 'Clear focus filter', sub: 'Focus · show all nodes again', icon: '✕', run: clearFocusFilter });
    if (selIdsForBulk.length) {
      cmds.push({ label: 'Focus selected chain', sub: 'Focus · dim everything outside upstream + downstream', icon: '◎', run: function () { focusChainFromNode(selectedNodeId || selIdsForBulk[0]); } });
    cmds.push({ label: 'Isolate selected chain (hide others)', sub: 'Focus · temporarily hide everything outside this chain', icon: '◎', run: function () { isolateChainFromNode(selectedNodeId || selIdsForBulk[0]); } });
    cmds.push({ label: 'Toggle focus isolation (hide vs dim)', sub: 'Focus · switch between hiding and dimming other nodes', icon: '◐', run: toggleFocusIsolation });
    cmds.push({ label: 'Toggle snap to grid (' + (snapToGrid ? 'On' : 'Off') + ')', sub: 'Canvas · grid ' + gridSize + ' px', icon: '▦', run: toggleSnapToGrid });
    cmds.push({ label: 'Cycle grid size (' + gridSize + ' px)', sub: 'Canvas · 10 / 20 / 40 / 80 px snap grid', icon: '▦', run: cycleGridSize });
    cmds.push({ label: (minimapEnabled ? 'Hide minimap' : 'Show minimap'), sub: 'Canvas · overview map for large workflows', icon: '▣', run: toggleMinimap });
      cmds.push({ label: 'Show lineage for selected node', sub: 'Lineage · upstream → node → downstream', icon: '⇄', run: function () { openLineageView(selectedNodeId || selIdsForBulk[0]); } });
      cmds.push({ label: 'Smart connect from selected node', sub: 'Smart · connect recommended next node', icon: '⚡', run: function () { smartConnectNode(selectedNodeId || selIdsForBulk[0]); } });
    }
    cmds.push({ label: 'Focus by tag', sub: 'Focus · dim other nodes', icon: '◆', run: focusByTag });
    cmds.push({ label: 'Focus bypassed nodes', sub: 'Focus · dim other nodes', icon: '⊘', run: function () { focusByStatus('bypassed'); } });
    cmds.push({ label: 'Focus failed nodes', sub: 'Focus · dim other nodes', icon: '▲', run: function () { focusByStatus('failed'); } });
    cmds.push({ label: 'Focus complete nodes', sub: 'Focus · dim other nodes', icon: '✓', run: function () { focusByStatus('complete'); } });
    if (selectedIds().length) {
      cmds.push({ label: 'Pack selected nodes as subworkflow', sub: 'Subworkflow · reusable nested component', icon: '▣', run: packSelectionAsSubflow });
    }
    cmds.push({ label: 'Manage subworkflows', sub: 'Subworkflow · versioned reusable components', icon: '▣', run: openSubflowDialog });
    subflows.forEach(function (sf) {
      cmds.push({ label: 'Add subworkflow: ' + sf.name, sub: 'Subworkflow · v' + sf.version + ' · ' + sf.nodes.length + ' nodes', icon: '▣', run: function () {
        var rect = canvasWrap.getBoundingClientRect();
        var visW = visibleCanvasWidth(true);
        var spot = findFreeSpot((visW / 2 - panX) / zoom - 132, (rect.height / 2 - panY) / zoom - 100);
        var subNode = addNode('subflow-tab', spot.x, spot.y);
        if (!subNode) return;
        subNode.data.label = sf.name; subNode.data.subflowId = sf.id; subNode.data.subflowVersion = sf.version;
        setSingleSelection(subNode.id); render(); openInspector(subNode.id, true); scheduleSave();
        showToast('Added subworkflow node: ' + sf.name, 'success');
      } });
    });
    cmds.push({ label: 'Manage node presets', sub: 'Presets · reusable node setups', icon: '▣', run: openVariantDialog });
    variants.forEach(function (v) {
      cmds.push({ label: 'Add node preset: ' + v.name, sub: 'Preset · ' + (TABS[v.tab] ? TABS[v.tab].title : v.tab), icon: '▣', run: function () { applyNodeVariant(v); } });
    });
    if (selectedNodeId) {
      cmds.push({ label: 'Save selected node as preset', sub: 'Presets · stores module, input, tags and note', icon: '▣', run: function () { saveNodeVariantPrompt(selectedNodeId); } });
      if (!noTeamsMode) cmds.push({ label: 'Add comment to selected node', sub: 'Team · node comment', icon: '✎', run: function () { commentPrompt(selectedNodeId); } });
      cmds.push({ label: isNodeLockedById(selectedNodeId) ? 'Unlock selected node' : 'Lock selected node', sub: 'Team · protect from moving or editing', icon: '▣', run: function () { toggleNodeLock(selectedNodeId); } });
    }
    if (!noTeamsMode && selIdsForBulk.length) {
      cmds.push({ label: 'Share selection with team', sub: 'Collaboration · copy selected nodes + links JSON', icon: '⇪', run: shareSelectionWithTeam });
    }
    cmds.push({ label: 'Export graph as SVG', sub: 'Visual · vector network image', icon: '⇩', run: function () { exportGraphImage('svg', 'all'); } });
    cmds.push({ label: 'Export graph as PNG', sub: 'Visual · raster network image', icon: '⇩', run: function () { exportGraphImage('png', 'all'); } });
    if (selectedIds().length) {
      cmds.push({ label: 'Export selected nodes as SVG', sub: 'Visual · vector selection', icon: '⇩', run: function () { exportGraphImage('svg', 'selected'); } });
      cmds.push({ label: 'Export selected nodes as PNG', sub: 'Visual · raster selection', icon: '⇩', run: function () { exportGraphImage('png', 'selected'); } });
    }
    cmds.push({ label: 'Export workflow templates JSON', sub: 'Template · custom templates', icon: '⇩', run: exportTemplatesJson });
    cmds.push({ label: 'Import workflow templates JSON', sub: 'Template · load custom templates', icon: '⇧', run: importTemplatesFromPalette });
    if (selectedIds().length) {
      var selCount = selectedIds().length;
      cmds.push({ label: selCount > 1 ? 'Duplicate selected nodes' : 'Duplicate selected node', sub: 'Action · Ctrl+D', icon: '⧉', run: duplicateSelection });
      cmds.push({ label: selCount > 1 ? 'Copy selected nodes' : 'Copy selected node', sub: 'Action · Ctrl+C', icon: '⧉', run: copySelection });
    }
    if (nodeClipboard) {
      cmds.push({ label: 'Paste nodes', sub: 'Action · Ctrl+V', icon: '⧉', run: pasteSelection });
    }
    if (selectedIds().length) {
      cmds.push({ label: selectedIds().length > 1 ? 'Delete selected nodes' : 'Delete selected node', sub: 'Action · Delete / Backspace', icon: '⌫', run: deleteSelectedNodes });
    }
    cmds.push({ label: 'Undo', sub: 'Action · Ctrl+Z', icon: '↶', run: undoGraph });
    cmds.push({ label: 'Redo', sub: 'Action · Ctrl+Y', icon: '↷', run: redoGraph });
    cmds.push({
      label: document.body.classList.contains('nx-inspector-collapsed') ? 'Expand inspector' : 'Collapse inspector',
      sub: 'Action',
      icon: '▤',
      run: function () {
        var willCollapse = !document.body.classList.contains('nx-inspector-collapsed');
        setInspectorCollapsed(willCollapse);
        if (!willCollapse && selectedNodeId) openInspector(selectedNodeId, true);
      }
    });
    cmds.push({ label: 'Toggle dark mode', sub: 'Action · appearance', icon: '◐', run: toggleNodesTheme });
    cmds.push({ label: 'Export workspace as JSON', sub: 'Action · all desktops, graph and periphery', icon: '⇩', run: exportGraph });
    cmds.push({ label: 'Import workspace JSON', sub: 'Action · load desktops, graph and periphery', icon: '⇧', run: importGraphFile });
    globalToolItems().forEach(function (item) {
      cmds.push({ label: 'Run global tool: ' + item.label, sub: 'Global tool · ' + item.hint, icon: item.icon, run: function () { try { window[item.name](); } catch (e) {} } });
    });
    cmds.push({ label: 'Keyboard shortcuts & help', sub: 'Action · ?', icon: '?', run: openHelp });
    cmds.push({ label: 'Reset graph', sub: 'Action · start nodes', icon: '⌫', run: resetGraph });
    return cmds;
  }

  /* ---------- Original Hugin parity: sandbox links, inspectorfold, server guides ---------- */
  function isNodesSandboxOn() {
    try { return localStorage.getItem('od_sandbox') === '1'; } catch (e) { return false; }
  }

  function syncNodesSandboxState() {
    var on = isNodesSandboxOn();
    var t = document.getElementById('od-sandbox-toggle');
    if (t) {
      t.classList.toggle('on', on);
      t.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var st = document.getElementById('od-sandbox-state');
    if (st) st.textContent = on ? 'On' : 'Off';
    try { if (typeof odSandboxSync === 'function') odSandboxSync(); } catch (e) {}
  }

  function toggleNodesSandbox() {
    var next = !isNodesSandboxOn();
    try { localStorage.setItem('od_sandbox', next ? '1' : '0'); } catch (e) {}
    syncNodesSandboxState();
    showToast('Sandbox links ' + (next ? 'ON — external URLs are shown and confirmed before opening' : 'OFF — external results open directly'), next ? 'success' : 'info');
    announce('Sandbox links ' + (next ? 'on' : 'off'));
    return next;
  }

  function inspectorFoldDetails() {
    if (!inspectorContent) return [];
    return Array.prototype.slice.call(inspectorContent.querySelectorAll('details'));
  }

  function syncInspectorFoldAllButton() {
    var btn = document.querySelector('.nx-inspector-foldall');
    if (!btn) return;
    var dets = inspectorFoldDetails();
    var anyOpen = dets.some(function (d) { return d.open; });
    var label = anyOpen ? 'Collapse all inspector cards' : 'Expand all inspector cards';
    btn.disabled = !dets.length;
    btn.classList.toggle('all-open', anyOpen);
    btn.setAttribute('aria-pressed', anyOpen ? 'true' : 'false');
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
    btn.setAttribute('data-tip', label);
  }

  function toggleInspectorFoldAll() {
    var dets = inspectorFoldDetails();
    if (!dets.length) { showToast('No inspector cards to expand or collapse', 'info'); return false; }
    var anyOpen = dets.some(function (d) { return d.open; });
    dets.forEach(function (d) {
      if (anyOpen) d.removeAttribute('open');
      else d.setAttribute('open', '');
      d.open = !anyOpen;
      if (d.matches && d.matches('details.nx-inspector-collapsible')) {
        var sec = d.getAttribute('data-section');
        if (sec) {
          var state = loadInspectorSectionState();
          state[sec] = !anyOpen;
          try { localStorage.setItem(SECTION_STATE_KEY, JSON.stringify(state)); } catch (e) {}
        }
      }
    });
    syncInspectorFoldAllButton();
    showToast(anyOpen ? 'All inspector cards collapsed' : 'All inspector cards expanded', 'info');
    announce(anyOpen ? 'All inspector cards collapsed' : 'All inspector cards expanded');
    return true;
  }

  function openNodesServerGuide(anchor) {
    try {
      if (typeof odOpenServerGuide === 'function') { odOpenServerGuide(anchor); return true; }
    } catch (e) {}
    try {
      if (typeof window.odOpenServerGuide === 'function') { window.odOpenServerGuide(anchor); return true; }
    } catch (e2) {}
    showToast('Server setup guide is not available in this build', 'warn');
    return false;
  }

  function openNodesDiagnostics() {
    try {
      if (typeof window.openAboutModal === 'function') window.openAboutModal();
      setTimeout(function () {
        var d = document.getElementById('diag-section');
        if (d) d.open = true;
        if (d && d.scrollIntoView) { try { d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }
      }, 180);
      return true;
    } catch (e) {}
    showToast('System diagnostics are not available in this build', 'warn');
    return false;
  }

  function globalToolItems() {
    var defs = [
      { label: 'Paste & triage', hint: 'Ctrl+Shift+V', icon: '⌘', iconKey: 'paste', name: 'odTriageOpen', group: 'Capture & notes' },
      { label: 'Snapshot & restore', hint: 'Local backup', icon: '◉', iconKey: 'snap', name: 'odSnapToggle', group: 'Workspace' },
      { label: 'Memo / checklist', hint: 'Ctrl+Alt+N', icon: '☑', iconKey: 'memo', name: 'odMemoToggle', group: 'Capture & notes' },
      { label: 'Fullscreen', hint: 'Ctrl+Shift+F', icon: '⛶', iconKey: 'fullscreen', name: 'odFullscreenToggle', group: 'Workspace' },
      { label: 'Case inbox', hint: 'Updates & mentions', icon: '✉', iconKey: 'inbox', name: 'odCaseInboxToggle', group: 'Investigation' },
      { label: 'Send last result to active case', hint: 'Case handoff', icon: '⇢', iconKey: 'send', name: 'huginCaseSendLast', group: 'Investigation' },
      { label: 'Try a demo case', hint: 'Load the fictional Northwind Maritime demo investigation', icon: '▣', iconKey: 'case', name: 'huginCaseDemoLoad', group: 'Investigation' },
      { label: 'Teams & Collaboration', hint: 'Open team collaboration, comments and roles', icon: '◎', iconKey: 'lock', name: 'odCollabToggle', group: 'Investigation' },
      { label: 'Quick tour', hint: 'Guided introduction to profiles, nodes, inspector and cases', icon: '◎', iconKey: 'help', name: 'huginNodesOpenTour', group: 'Workspace' },
      { label: 'Team sign-in', hint: 'Sign in as a team user', icon: '◎', iconKey: 'lock', name: 'huginNodesOpenLogin', group: 'System & security' },
      { label: 'Expand / collapse inspector cards', hint: 'Open all inspector cards, or close all when any is open', icon: '⇕', iconKey: 'panel', name: 'huginNodesToggleFoldAll', group: 'Workspace' },
      { label: 'Draw sandbox zone', hint: 'Drag a rectangle on the desktop where nodes run in sandbox preview only', icon: '▣', iconKey: 'lock', name: 'huginNodesDrawSandboxZone', group: 'Workspace' },
      { label: 'Team Access & audit', hint: 'Teams, members, roles, audit chain and settings', icon: '◎', iconKey: 'lock', name: 'odTeamAuthToggle', group: 'System & security' },
      { label: 'Helper server start / stop', hint: 'Toggle the local helper server', icon: '▣', iconKey: 'tool', name: 'odHoleheToggleServer', group: 'System & security' },
      { label: 'App lock', hint: 'Lock local data', icon: '⛨', iconKey: 'lock', name: 'odAppLockRun', group: 'System & security' },
      { label: 'Toggle light / dark theme', hint: 'Switch the workspace appearance', icon: '◐', iconKey: 'theme', name: 'odThemeToggle', group: 'System & security' },
      { label: 'Sandbox links: ' + (isNodesSandboxOn() ? 'On' : 'Off'), hint: 'Show URLs and confirm before opening external results', icon: '⛨', iconKey: 'lock', name: 'huginNodesToggleSandbox', group: 'System & security' },
      { label: 'Server setup guide', hint: 'Quick guide for the local helper server (Windows, macOS, Linux)', icon: 'ℹ', iconKey: 'help', name: 'huginNodesOpenServerGuide', group: 'System & security' },
      { label: 'Python installation guide', hint: 'Open the guide at the Python installation steps', icon: 'ℹ', iconKey: 'help', name: 'huginNodesOpenPythonGuide', group: 'System & security' },
      { label: 'Updates & health check', hint: 'Library checks, service health and app version', icon: '↻', iconKey: 'recent', name: 'odOpenUpdateModule', group: 'System & security' },
      { label: 'System diagnostics', hint: 'Run local self-checks and copy diagnostics', icon: 'ℹ', iconKey: 'about', name: 'huginNodesOpenDiagnostics', group: 'System & security' },
      { label: 'Terms & EULA', hint: 'Read the end user licence agreement', icon: 'ℹ', iconKey: 'about', name: 'odEulaOpen', group: 'System & security' },
      { label: 'Keyboard shortcut overview', hint: 'Complete original keyboard shortcut list', icon: '⌨', iconKey: 'help', name: 'odShortcutsOpen', group: 'System & security' },
      { label: 'About & documentation', hint: 'App info, changelog and docs', icon: 'ℹ', iconKey: 'about', name: 'openAboutModal', group: 'System & security' }
    ];
    return defs.filter(function (d) { return typeof window[d.name] === 'function'; });
  }

  function globalSectionOrder() {
    return ['Capture & notes', 'Workspace', 'Investigation', 'System & security'];
  }

  function hideGlobalMenu() {
    if (globalMenuEl && globalMenuEl.parentNode) globalMenuEl.parentNode.removeChild(globalMenuEl);
    globalMenuEl = null;
    var btn = document.querySelector('.nx-app .nx-global-btn');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    var rf = lastFocusBeforeGlobal;
    lastFocusBeforeGlobal = null;
    if (rf && rf.focus && rf.isConnected) {
      try { rf.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function openGlobalMenu() {
    hideProfileMenu();
    hideContextMenu();
    hideCommandPalette();
    hideHelp();
    hideGlobalMenu();
    var btn = document.querySelector('.nx-app .nx-global-btn');
    if (!btn) return;
    lastFocusBeforeGlobal = document.activeElement;
    var items = globalToolItems();
    globalMenuEl = document.createElement('div');
    globalMenuEl.className = 'nx-global-menu';
    globalMenuEl.setAttribute('role', 'menu');
    globalMenuEl.setAttribute('aria-label', 'Global Hugin tools');
    var groupOrderGlobal = globalSectionOrder();
    var htmlGlobal = '<div class="nx-global-menu-title">Global Hugin tools</div>';
    groupOrderGlobal.forEach(function (groupName) {
      var groupItems = items.map(function (d, i) { return { d: d, i: i }; }).filter(function (x) { return (x.d.group || 'System & security') === groupName; });
      if (!groupItems.length) return;
      htmlGlobal += '<div class="nx-global-menu-section">' + escHtml(groupName) + '</div>';
      groupItems.forEach(function (x) {
        var d = x.d;
        htmlGlobal += '<button type="button" class="nx-global-item" role="menuitem" data-global-index="' + x.i + '">' +
          '<span class="nx-global-ic" aria-hidden="true">' + nxMenuIcon(d.iconKey) + '</span>' +
          '<span class="nx-global-copy"><span class="nx-global-label">' + escHtml(d.label) + '</span>' +
          '<span class="nx-global-hint">' + escHtml(d.hint) + '</span></span></button>';
      });
    });
    globalMenuEl.innerHTML = htmlGlobal;
    document.body.appendChild(globalMenuEl);
    var rect = btn.getBoundingClientRect();
    var menuRect = globalMenuEl.getBoundingClientRect();
    var left = Math.min(Math.max(8, rect.left), window.innerWidth - menuRect.width - 8);
    var top = rect.top - menuRect.height - 8;
    if (top < 8) top = Math.min(window.innerHeight - menuRect.height - 8, rect.bottom + 8);
    globalMenuEl.style.left = left + 'px';
    globalMenuEl.style.top = Math.max(8, top) + 'px';
    btn.setAttribute('aria-expanded', 'true');
    function runItem(i) {
      var item = items[i];
      if (!item) return;
      hideGlobalMenu();
      try { window[item.name](); } catch (e) {}
      announce(item.label + ' opened');
    }
    globalMenuEl.addEventListener('click', function (e) {
      var b = e.target.closest('.nx-global-item');
      if (!b) return;
      runItem(parseInt(b.getAttribute('data-global-index'), 10));
    });
    globalMenuEl.addEventListener('keydown', function (e) {
      var list = Array.prototype.slice.call(globalMenuEl.querySelectorAll('.nx-global-item'));
      var idx = list.indexOf(document.activeElement);
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        hideGlobalMenu();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        (list[(idx + 1 + list.length) % list.length] || list[0]).focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        (list[(idx - 1 + list.length) % list.length] || list[0]).focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        if (list[0]) list[0].focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        if (list[list.length - 1]) list[list.length - 1].focus();
      } else {
        trapFocusIn(globalMenuEl, e);
      }
    });
    setTimeout(function () {
      var first = globalMenuEl ? globalMenuEl.querySelector('.nx-global-item') : null;
      if (first) first.focus();
    }, 0);
  }

  function hideHelp() {
    if (!helpOverlayEl) return;
    document.querySelectorAll('.nx-help-overlay').forEach(function (el) { if (el.parentNode) el.parentNode.removeChild(el); });
    helpOverlayEl = null;
    var rf = lastFocusBeforeHelp;
    lastFocusBeforeHelp = null;
    if (rf && rf.focus && rf.isConnected) {
      try { rf.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function openHelp() {
    hideProfileMenu();
    hideContextMenu();
    hideCommandPalette();
    hideHelp();
    lastFocusBeforeHelp = document.activeElement;
    var rows = [
      ['Click + or right-click canvas', 'Open Add anything: add any of the 12 modules, a workflow template or search tools; use All/Modules/Tools/Flows chips and synonym search'],
      ['Click or drag a node', 'Select it without sliding out the right inspector; right-click for node actions; click the side handle to expand its controls'],
      ['Double-click node / ▶ / Ctrl+Enter', 'Run the selected module'],
      ['Pipeline input', 'Type in a node card or open Pipeline input & output in the inspector'],
      ['Shift+click / Shift+drag', 'Select multiple nodes or draw a selection box'],
      ['Drag node to top/bottom bar', 'Pin it as a favorite icon on that bar · right-click the icon to remove'],
      ['Profile button / Profiles', 'Save the current bar icons as a named profile (e.g. Dork) and switch between profiles'],
      ['Drag ports', 'Connect any option port to another port on any node; drop on a node card to connect to its opposite default port. Invalid, duplicate, self or loop connections show a red warning'],
      ['Enter on a focused port', 'Start or finish a keyboard connection'],
      ['Arrow keys', 'Move selected nodes 10 px (Shift = 1 px)'],
      ['Delete / Backspace', 'Delete selected nodes'],
      ['Ctrl+C / Ctrl+V', 'Copy and paste nodes with internal connections'],
      ['Ctrl+D', 'Duplicate selected node(s)'],
      ['Ctrl+F', 'Find a node on the current canvas by name, tag, note or output'],
      ['Ctrl+G', 'Group selected nodes into a movable, collapsible frame'],
      ['Tags, notes & bypass', 'Add tags/notes in the inspector; bypass a node from the inspector or its right-click menu'],
      ['Logic nodes', 'Add IF, Switch, Filter or Merge from Ctrl+K to branch, block or combine upstream values using output ports'],
      ['Dry run', 'Simulate the workflow without executing modules or making network calls; highlighted nodes show what would run'],
      ['Graph health', 'Lint the graph for missing inputs, loops, stale outputs, incomplete logic and missing subworkflows'],
      ['Checkpoints', 'Save, compare, selectively restore and export/import named graph snapshots'],
      ['Triggers', 'Auto-run a node on input change, upstream completion or interval; pause from the trigger dashboard'],
      ['Subworkflows', 'Pack selection into a versioned reusable node; run internal logic/transform steps, open its nested graph, open as desktop or expand into nodes'],
      ['Transform & output mapping', 'Transform nodes extract JSON fields, regex extract/replace, split/join, dedupe/fuzzy dedupe, field rename/map, join JSON arrays on key, parse YAML/XML, extract HTML text and convert CSV/JSON/table data; per-node Output mapping sends only a field or regex match downstream'],
      ['Batch / Loop node', 'Add Batch / Loop from Ctrl+K to run a subworkflow once per input line or JSON array item and collect the outputs as lines, JSON or concatenated text'],
      ['Step debugging & breakpoints', 'Start debug run (step-through) pauses before the first node; set a breakpoint on any node to pause workflows before it runs. Step, Continue or Stop from the debug bar, re-run a node and downstream, and compare input/output between runs in the timeline'],
      ['Table / notebook node', 'Edit rows and columns, import pipeline CSV/JSON, keep Markdown notes and export CSV or Markdown'],
      ['Global search (Ctrl+Alt+F)', 'Search nodes, other desktops, notes, comments, facts, people, cases, checkpoints, templates, presets, subflows, extensions and runs'],
      ['Run timeline / Gantt', 'See step durations, waits and input/output previews for each run, compare two runs including input/output differences and export run JSON'],
      ['Canvas grid, minimap & focus isolation', 'Toggle snap-to-grid from the toolbar or Ctrl+K, cycle grid size 10/20/40/80 px, show/hide the minimap, dim a chain or isolate it to temporarily hide unrelated nodes'],
      ['Edge labels & rewiring', 'Drag an existing connection to a new port to rewire it; right-click a connection to edit its edge label, reverse direction or disconnect'],
      ['Template gallery', 'Manage workflow templates opens a searchable gallery with node previews for custom templates and built-in guided flows, plus individual preset and subflow JSON export'],
      ['Team graph sync', 'Sync graph, comments, locks and presence via the helper server workspace or collaboration endpoint; resolve remote/local conflicts'],
      ['Roles, locks & sensitive nodes', 'Viewer role is read-only; lock whole workflow or groups; sensitive nodes require Owner/Editor role to run'],
      ['Privacy & redaction', 'Mask e-mails, phones, IPs, tokens and custom regexes in exports/shares/run history; encrypt checkpoints and backups with AES-GCM'],
      ['Backup & restore', 'Rolling local backups every few minutes and manual snapshots with restore from the backup panel'],
      ['Extensions & packages', 'Import/export JSON node packages and register runtime node types via window.HuginNodes.registerNodeType'],
      ['Large graphs & layouts', 'Level-of-detail rendering, off-screen culling and radial/grid/hierarchical auto layouts'],
      ['Triggers background', 'Interval triggers catch up missed runs on reopen and can arm PWA background sync notifications'],
      ['Quick tour', 'Global menu → Quick tour or Help → Quick tour walks through profiles, canvas, inspector, running nodes and cases'],
      ['All original Hugin features', 'Global tools menu and Ctrl+K expose every original Hugin topbar and footer feature: triage, snapshot, memo, inbox, demo case, collaboration, theme, team access & audit, helper server toggle, updates & health check, diagnostics, Terms & EULA, shortcut overview, guides and About'],
      ['Team member login', 'Free local workspace is the default; preload → Team member sign-in opens an exclusive team login page with member and team-code tabs and password visibility toggles'],
      ['Case Chat node', 'Add Case Chat from Ctrl+K → Add case chat node to read and post messages on a case comment thread'],
      ['HTTP Request node', 'Add HTTP Request from Ctrl+K for GET/POST/PUT/PATCH/DELETE with headers, body and timeout; sends only when executed and never inside a sandbox zone'],
      ['Delay node', 'Add Delay from Ctrl+K to wait 0.1–120 seconds before passing upstream input downstream'],
      ['Sandbox links', 'Global menu → Sandbox links: show external result URLs and require confirmation before opening'],
      ['Fold inspector cards', 'Inspector header button or global menu expands all cards, or collapses all when any is open'],
      ['Server setup & Python guides', 'Global menu → Server setup guide / Python installation guide opens the original quick guide'],
      ['Canvas notes & drop', 'Add movable sticky notes; drop text, URLs, JSON or text files onto the canvas'],
      ['Drag Facts header', 'Move the floating Facts card anywhere; click it to expand or collapse'],
      ['Ctrl+Z / Ctrl+Y', 'Undo / redo graph changes'],
      ['Tools button / Ctrl+K', 'Search the whole app: every tool, module, template, desktop action and global tool'],
      ['Ctrl+Shift+Enter', 'Run workflow from the selected node'],
      ['F / A / R / + / −', 'Fit view / auto arrange / reset view / zoom'],
      ['Alt+1 … Alt+9', 'Switch virtual desktop'],
      ['?', 'Open this help'],
      ['Esc', 'Close overlays, cancel connection or stop workflow']
    ];
    helpOverlayEl = document.createElement('div');
    helpOverlayEl.className = 'nx-help-overlay';
    helpOverlayEl.innerHTML =
      '<div class="nx-help-box" role="dialog" aria-modal="true" aria-labelledby="nx-help-title">' +
        '<div class="nx-help-head">' +
          '<div><div class="nx-help-eyebrow">Hugin Nodes</div><h2 id="nx-help-title">Keyboard shortcuts &amp; help</h2></div>' +
          '<div class="nx-help-head-actions"><button type="button" class="nx-help-tour-btn" data-help-tour>Quick tour</button><button type="button" class="nx-help-close" aria-label="Close help">×</button></div>' +
        '</div>' +
        '<div class="nx-help-search-wrap">' +
          '<span class="nx-help-search-ic" aria-hidden="true">⌕</span>' +
          '<input type="text" class="nx-help-search" placeholder="Search shortcuts and help…" aria-label="Search shortcuts and help" autocomplete="off">' +
          '<span class="nx-help-count" id="nx-help-count">' + rows.length + ' shortcuts</span>' +
        '</div>' +
        '<div class="nx-help-grid">' +
          rows.map(function (r) {
            return '<div class="nx-help-item" data-help-search="' + escHtml((r[0] + ' ' + r[1]).toLowerCase()) + '"><span class="nx-help-key">' + escHtml(r[0]) + '</span><span class="nx-help-desc">' + escHtml(r[1]) + '</span></div>';
          }).join('') +
        '</div>' +
        '<div class="nx-help-empty" hidden>No matching shortcuts</div>' +
        '<div class="nx-help-foot">Tip: use the Desktops bar at the top-left to keep separate graphs for different cases. Templates are available inside the + module library and the Ctrl+K command palette.</div>' +
      '</div>';
    document.body.appendChild(helpOverlayEl);
    helpOverlayEl.addEventListener('mousedown', function (e) {
      if (e.target === helpOverlayEl) hideHelp();
    });
    helpOverlayEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        hideHelp();
        return;
      }
      trapFocusIn(helpOverlayEl, e);
    });
    var closeBtn = helpOverlayEl.querySelector('.nx-help-close');
    if (closeBtn) closeBtn.addEventListener('click', hideHelp);
    var helpTourBtn = helpOverlayEl.querySelector('[data-help-tour]');
    if (helpTourBtn) helpTourBtn.addEventListener('click', function () { hideHelp(); openNodesTour(0); });
    var helpSearch = helpOverlayEl.querySelector('.nx-help-search');
    var helpCount = helpOverlayEl.querySelector('#nx-help-count');
    var helpEmpty = helpOverlayEl.querySelector('.nx-help-empty');
    if (helpSearch) {
      helpSearch.addEventListener('input', function () {
        var tokens = (helpSearch.value || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
        var visible = 0;
        helpOverlayEl.querySelectorAll('.nx-help-item').forEach(function (row) {
          var hay = row.getAttribute('data-help-search') || '';
          var match = !tokens.length || searchMatchesTokens(hay, tokens);
          row.style.display = match ? '' : 'none';
          if (match) visible++;
        });
        if (helpCount) helpCount.textContent = visible + ' of ' + rows.length + ' shortcuts';
        if (helpEmpty) helpEmpty.hidden = visible > 0;
      });
    }
    setTimeout(function () { if (closeBtn) closeBtn.focus(); }, 0);
  }

  function hideCommandPalette() {
    if (commandPaletteEl && commandPaletteEl.parentNode) commandPaletteEl.parentNode.removeChild(commandPaletteEl);
    commandPaletteEl = null;
    var rf = lastFocusBeforePalette;
    lastFocusBeforePalette = null;
    if (rf && rf.focus && rf.isConnected) {
      try { rf.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function cleanCustomTemplateRaw(t) {
    if (!t || typeof t !== 'object' || !Array.isArray(t.nodes) || !t.nodes.length) return null;
    var nodesOut = [], idMap = {}, maxId = 0;
    t.nodes.forEach(function (n, idx) {
      if (!n || !TABS[n.tab] || typeof n.x !== 'number' || typeof n.y !== 'number') return;
      var rawId = String(n.id || ('t-' + idx));
      var newId = 't-' + nodesOut.length;
      idMap[rawId] = newId;
      nodesOut.push({
        id: newId,
        tab: n.tab,
        x: n.x,
        y: n.y,
        data: {
          input: n.data && n.data.input != null ? String(n.data.input) : '',
          output: n.data && n.data.output != null ? String(n.data.output) : '',
          label: n.data && n.data.label != null ? String(n.data.label) : '',
          tool: n.data && n.data.tool != null ? String(n.data.tool) : '',
          toolTitle: n.data && n.data.toolTitle != null ? String(n.data.toolTitle) : '',
          action: n.data && n.data.action != null ? String(n.data.action) : '',
          lastRun: n.data && n.data.lastRun != null ? String(n.data.lastRun) : '',
          runs: sanitizeNodeRuns(n.data && n.data.runs),
          tags: sanitizeNodeTags(n.data && n.data.tags),
          note: sanitizeNodeNote(n.data && n.data.note),
          bypassed: !!(n.data && n.data.bypassed),
          trigger: sanitizeNodeTrigger(n.data && n.data.trigger),
          pinnedOutput: sanitizeNodePinned(n.data && n.data.pinnedOutput),
          comments: sanitizeNodeComments(n.data && n.data.comments),
          locked: !!(n.data && n.data.locked),
          lockedBy: sanitizeNodeLockedBy(n.data && n.data.lockedBy),
          logic: sanitizeNodeLogic(n.tab, n.data && n.data.logic),
          branch: sanitizeNodeBranch(n.data && n.data.branch),
          subflowId: sanitizeSubflowId(n.data && n.data.subflowId),
          subflowVersion: sanitizeSubflowVersion(n.data && n.data.subflowVersion),
          transform: sanitizeNodeTransform(n.tab, n.data && n.data.transform),
          outputMap: sanitizeOutputMap(n.data && n.data.outputMap),
          table: sanitizeNodeTable(n.data && n.data.table),
          sensitive: sanitizeSensitiveFlag(n.data && n.data.sensitive),
          batch: sanitizeBatchConfig(n.data && n.data.batch)
        }
      });
    });
    if (!nodesOut.length) return null;
    var conns = (Array.isArray(t.connections) ? t.connections : []).filter(function (c) {
      return c && idMap[c.fromNode] && idMap[c.toNode];
    }).map(function (c) {
      return {
        fromNode: idMap[c.fromNode], fromPort: normalizeLoadedPort(c.fromPort, 'output', null),
        toNode: idMap[c.toNode], toPort: normalizeLoadedPort(c.toPort, 'input', null)
      };
    });
    return {
      id: String(t.id || ('tpl_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5))),
      name: String(t.name || 'Template').trim().slice(0, 60) || 'Template',
      nodes: nodesOut,
      connections: conns
    };
  }

  function loadCustomTemplates() {
    try {
      var raw = localStorage.getItem(TEMPLATES_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      customTemplates = Array.isArray(arr) ? arr.map(cleanCustomTemplateRaw).filter(Boolean).slice(0, 40) : [];
    } catch (e) { customTemplates = []; }
  }

  function saveCustomTemplates() {
    try { localStorage.setItem(TEMPLATES_KEY, JSON.stringify(customTemplates)); } catch (e) {}
  }

  function selectedTemplateData() {
    var ids = selectedIds();
    if (!ids.length) return null;
    var source = buildClipData(ids);
    if (!source.nodes.length) return null;
    var minX = Math.min.apply(null, source.nodes.map(function (n) { return n.x; }));
    var minY = Math.min.apply(null, source.nodes.map(function (n) { return n.y; }));
    var idMap = {};
    var nodesOut = source.nodes.map(function (n, idx) {
      var nid = 't-' + idx;
      idMap[n.id] = nid;
      return {
        id: nid,
        tab: n.tab,
        x: n.x - minX,
        y: n.y - minY,
        data: JSON.parse(JSON.stringify(n.data || {}))
      };
    });
    var conns = (source.connections || []).map(function (c) {
      return { fromNode: idMap[c.fromNode], fromPort: c.fromPort, toNode: idMap[c.toNode], toPort: c.toPort, label: sanitizeConnLabel(c.label) };
    }).filter(function (c) { return c.fromNode && c.toNode; });
    return { nodes: nodesOut, connections: conns };
  }

  function instantiateCustomTemplate(tpl) {
    if (!tpl || !Array.isArray(tpl.nodes) || !tpl.nodes.length) return;
    var rect = canvasWrap.getBoundingClientRect();
    var visW = visibleCanvasWidth(true);
    var baseX = (visW / 2 - panX) / zoom - 180;
    var baseY = (rect.height / 2 - panY) / zoom - 120;
    var spot = findFreeSpot(baseX, baseY);
    var idMap = {};
    var newIds = [];
    var first = null;
    tpl.nodes.forEach(function (tn) {
      if (!TABS[tn.tab]) return;
      var node = addNode(tn.tab, spot.x + Number(tn.x || 0), spot.y + Number(tn.y || 0));
      if (!node) return;
      var d = tn.data || {};
      node.data = {
        input: d.input != null ? String(d.input) : '',
        output: d.output != null ? String(d.output) : '',
        label: d.label != null ? String(d.label) : '',
        tool: d.tool != null ? String(d.tool) : '',
        toolTitle: d.toolTitle != null ? String(d.toolTitle) : '',
        action: d.action != null ? String(d.action) : '',
        lastRun: d.lastRun != null ? String(d.lastRun) : '',
        runs: JSON.parse(JSON.stringify(sanitizeNodeRuns(d.runs))),
        tags: sanitizeNodeTags(d.tags),
        note: sanitizeNodeNote(d.note),
        bypassed: !!d.bypassed,
        trigger: sanitizeNodeTrigger(d.trigger),
        pinnedOutput: sanitizeNodePinned(d.pinnedOutput),
        comments: JSON.parse(JSON.stringify(sanitizeNodeComments(d.comments))),
        locked: false,
        lockedBy: '',
        logic: sanitizeNodeLogic(tn.tab, d.logic),
        branch: sanitizeNodeBranch(d.branch),
        subflowId: sanitizeSubflowId(d.subflowId),
          subflowVersion: sanitizeSubflowVersion(d.subflowVersion),
          transform: sanitizeNodeTransform(tn.tab, d && d.transform),
          outputMap: sanitizeOutputMap(d && d.outputMap),
          table: sanitizeNodeTable(d && d.table),
          sensitive: sanitizeSensitiveFlag(d && d.sensitive),
          batch: sanitizeBatchConfig(d && d.batch)
      };
      idMap[tn.id] = node.id;
      newIds.push(node.id);
      if (!first) first = node;
    });
    if (!newIds.length) return;
    (tpl.connections || []).forEach(function (cc) {
      var fromId = idMap[cc.fromNode], toId = idMap[cc.toNode];
      if (!fromId || !toId) return;
      if (wouldCreateCycle(fromId, cc.fromPort, toId, cc.toPort)) return;
      connections.push({ id: 'conn-' + (nextConnId++), fromNode: fromId, fromPort: cc.fromPort, toNode: toId, toPort: cc.toPort, label: sanitizeConnLabel(cc.label) });
    });
    setMultiSelection(newIds, first.id);
    render();
    openInspector(first.id, true);
    scheduleSave();
    showToast('Added template: ' + tpl.name + ' (' + newIds.length + ' nodes)', 'success');
    announce('Added workflow template ' + tpl.name);
  }

  function createCustomTemplateFromSelection(name) {
    var label = String(name || '').trim().slice(0, 60);
    if (!label) { showToast('Enter a template name', 'warn'); return null; }
    var data = selectedTemplateData();
    if (!data) { showToast('Select at least one node first', 'warn'); return null; }
    var tpl = {
      id: 'tpl_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
      name: label,
      nodes: data.nodes,
      connections: data.connections
    };
    var existing = customTemplates.filter(function (x) { return x.name.toLowerCase() === label.toLowerCase(); })[0];
    if (existing) {
      existing.nodes = tpl.nodes;
      existing.connections = tpl.connections;
      saveCustomTemplates();
      showToast('Updated workflow template: ' + label, 'success');
      return existing;
    }
    customTemplates.unshift(tpl);
    if (customTemplates.length > 40) customTemplates.length = 40;
    saveCustomTemplates();
    showToast('Saved workflow template: ' + label, 'success');
    announce('Saved custom workflow template ' + label);
    return tpl;
  }

  function deleteCustomTemplate(id) {
    customTemplates = customTemplates.filter(function (t) { return t.id !== id; });
    saveCustomTemplates();
    renderTemplateDialog();
    showToast('Custom template deleted', 'info');
  }

  function saveSelectionTemplate() {
    if (!selectedIds().length) { showToast('Select nodes on the canvas first', 'warn'); return; }
    openTemplateDialog();
    setTimeout(function () {
      var inp = templateDialogEl ? templateDialogEl.querySelector('#nx-template-name-input') : null;
      if (inp) { try { inp.focus(); inp.select(); } catch (e) {} }
    }, 0);
  }

  function workflowPreviewModel(wf) {
    var nodesOut = (wf.tabs || []).map(function (tab, i) {
      return { id: 'w' + i, tab: tab, x: i * 195, y: 0, data: {} };
    });
    var conns = [];
    for (var i = 0; i < nodesOut.length - 1; i++) conns.push({ fromNode: nodesOut[i].id, toNode: nodesOut[i + 1].id });
    return { nodes: nodesOut, connections: conns };
  }

  function templatePreviewModel(t, builtin) {
    if (builtin) return workflowPreviewModel(t);
    return { nodes: t.nodes || [], connections: t.connections || [] };
  }

  function templateChipsHtml(t, builtin) {
    var tabs = builtin ? (t.tabs || []) : (t.nodes || []).map(function (n) { return n.tab; });
    var seen = {};
    return tabs.filter(function (tab) { if (!tab || seen[tab]) return false; seen[tab] = true; return true; }).slice(0, 8).map(function (tab) {
      var info = TABS[tab] || { title: tab, color: '#0ea5e9' };
      return '<span class="nx-template-chip" style="--chip-color:' + escHtml(info.color || '#0ea5e9') + '">' + escHtml(info.title || tab) + '</span>';
    }).join('');
  }

  function renderTemplateDialog() {
    if (!templateDialogEl) return;
    var list = templateDialogEl.querySelector('#nx-template-list');
    var msg = templateDialogEl.querySelector('#nx-template-msg');
    var searchInput = templateDialogEl.querySelector('#nx-template-search');
    if (!list) return;
    var q = String((searchInput && searchInput.value) || '').trim().toLowerCase();
    var tokens = q.split(/\s+/).filter(Boolean);
    function matches(hay) { return !tokens.length || tokens.every(function (tok) { return hay.indexOf(tok) >= 0; }); }
    var customShown = customTemplates.filter(function (t) {
      var hay = (t.name + ' ' + (t.nodes || []).map(function (n) { return ((TABS[n.tab] && TABS[n.tab].title) || n.tab) + ' ' + (n.data && n.data.label ? n.data.label : ''); }).join(' ')).toLowerCase();
      return matches(hay);
    });
    var builtinShown = WORKFLOWS.map(function (wf, i) { return { wf: wf, index: i }; }).filter(function (x) {
      var hay = (x.wf.name + ' ' + (x.wf.tabs || []).map(function (tab) { return (TABS[tab] && TABS[tab].title) || tab; }).join(' ')).toLowerCase();
      return matches(hay);
    });
    if (!customShown.length && !builtinShown.length) {
      list.innerHTML = '<div class="nx-template-empty">No templates match "' + escHtml(q) + '". Try another module or template name.</div>';
      if (msg) msg.textContent = '0 templates';
      return;
    }
    var html = '';
    if (customShown.length) {
      html += '<div class="nx-template-section-title">Custom templates · ' + customShown.length + '</div><div class="nx-template-gallery">' + customShown.map(function (t) {
        var preview = templatePreviewModel(t, false);
        return '<div class="nx-template-row nx-template-card">' +
          '<button type="button" class="nx-template-item nx-template-card-main" data-template-insert="' + escHtml(t.id) + '" title="Insert template on canvas">' +
            '<span class="nx-template-preview">' + buildSubflowPreviewSvg(preview) + '</span>' +
            '<span class="nx-template-meta-wrap"><strong>' + escHtml(t.name) + '</strong>' +
            '<span>' + t.nodes.length + ' node' + (t.nodes.length === 1 ? '' : 's') + ' · ' + t.connections.length + ' link' + (t.connections.length === 1 ? '' : 's') + '</span>' +
            '<span class="nx-template-chips">' + templateChipsHtml(t, false) + '</span></span>' +
          '</button>' +
          '<button type="button" class="nx-template-del" data-template-delete="' + escHtml(t.id) + '" title="Delete template" aria-label="Delete template">' + nxMenuIcon('delete') + '</button>' +
        '</div>';
      }).join('') + '</div>';
    }
    if (builtinShown.length) {
      html += '<div class="nx-template-section-title">Guided flows · ' + builtinShown.length + '</div><div class="nx-template-gallery">' + builtinShown.map(function (x) {
        var wf = x.wf;
        var preview = templatePreviewModel(wf, true);
        return '<div class="nx-template-row nx-template-card">' +
          '<button type="button" class="nx-template-item nx-template-card-main" data-builtin-template-index="' + x.index + '" title="Insert guided flow on canvas">' +
            '<span class="nx-template-preview">' + buildSubflowPreviewSvg(preview) + '</span>' +
            '<span class="nx-template-meta-wrap"><strong>' + escHtml(wf.name) + '</strong>' +
            '<span>' + wf.tabs.length + ' nodes · connected guided flow</span>' +
            '<span class="nx-template-chips">' + templateChipsHtml(wf, true) + '</span></span>' +
          '</button>' +
        '</div>';
      }).join('') + '</div>';
    }
    list.innerHTML = html;
    if (msg) msg.textContent = customTemplates.length + ' custom · ' + WORKFLOWS.length + ' guided flows' + (q ? ' · showing ' + (customShown.length + builtinShown.length) : '');
  }

  function openTemplateDialog() {
    if (templateDialogEl) { renderTemplateDialog(); return; }
    lastFocusBeforeTemplateDialog = document.activeElement;
    templateDialogEl = document.createElement('div');
    templateDialogEl.className = 'nx-template-overlay';
    templateDialogEl.innerHTML =
      '<div class="nx-template-box" role="dialog" aria-modal="true" aria-label="Workflow templates">' +
        '<div class="nx-template-head"><div><div class="nx-template-eyebrow">Hugin Nodes</div><h3>Workflow templates</h3></div><button type="button" class="nx-template-close" aria-label="Close templates">×</button></div>' +
        '<div class="nx-template-save-row"><input type="text" id="nx-template-name-input" class="nx-template-input" placeholder="Template name, e.g. Person search chain…" maxlength="60" autocomplete="off" aria-label="Template name"><button type="button" class="nx-template-save" data-template-save>Save selected nodes</button></div>' +
        '<div class="nx-template-hint">Select nodes and links on the canvas first. Templates store node types, links, labels, tags and notes. Search or browse the gallery previews below.</div>' +
        '<div class="nx-template-search-row"><input type="text" id="nx-template-search" class="nx-template-input" placeholder="Search templates and modules…" autocomplete="off" aria-label="Search templates"></div>' +
        '<div id="nx-template-list" class="nx-template-list nx-template-gallery-list"></div>' +
        '<div class="nx-template-actions"><button type="button" class="nx-template-btn" data-template-export>Export JSON</button><button type="button" class="nx-template-btn" data-template-import>Import JSON</button><span id="nx-template-msg" class="nx-template-msg" role="status" aria-live="polite"></span></div>' +
        '<input type="file" id="nx-template-file" accept=".json,application/json" hidden>' +
      '</div>';
    document.body.appendChild(templateDialogEl);
    var nameInput = templateDialogEl.querySelector('#nx-template-name-input');
    var msg = templateDialogEl.querySelector('#nx-template-msg');
    templateDialogEl.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.target === templateDialogEl || e.target.closest('.nx-template-close')) { closeTemplateDialog(); return; }
      if (e.target.closest('[data-template-save]')) {
        var label = nameInput ? nameInput.value : '';
        var created = createCustomTemplateFromSelection(label);
        if (created) {
          if (nameInput) nameInput.value = '';
          if (msg) { msg.textContent = 'Saved: ' + created.name; msg.className = 'nx-template-msg ok'; }
          renderTemplateDialog();
        }
        return;
      }
      var ins = e.target.closest('[data-template-insert]');
      if (ins) {
        var tpl = customTemplates.filter(function (x) { return x.id === ins.getAttribute('data-template-insert'); })[0];
        closeTemplateDialog();
        if (tpl) instantiateCustomTemplate(tpl);
        return;
      }
      var builtin = e.target.closest('[data-builtin-template-index]');
      if (builtin) {
        var wf = WORKFLOWS[parseInt(builtin.getAttribute('data-builtin-template-index'), 10)];
        closeTemplateDialog();
        if (wf) addWorkflowTemplate(wf);
        return;
      }
      var del = e.target.closest('[data-template-delete]');
      if (del) { deleteCustomTemplate(del.getAttribute('data-template-delete')); return; }
      if (e.target.closest('[data-template-export]')) { exportTemplatesJson(); return; }
      if (e.target.closest('[data-template-import]')) { var fi = templateDialogEl.querySelector('#nx-template-file'); if (fi) fi.click(); return; }
    });
    var fileInput = templateDialogEl.querySelector('#nx-template-file');
    if (fileInput) fileInput.addEventListener('change', function () { importTemplatesFile(fileInput); });
    var searchInput = templateDialogEl.querySelector('#nx-template-search');
    if (searchInput) searchInput.addEventListener('input', function () { renderTemplateDialog(); });
    templateDialogEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeTemplateDialog(); return; }
      if (e.key === 'Enter' && e.target === nameInput) { e.preventDefault(); var b = templateDialogEl.querySelector('[data-template-save]'); if (b) b.click(); return; }
      trapFocusIn(templateDialogEl, e);
    });
    renderTemplateDialog();
    setTimeout(function () { if (templateDialogEl) { var c = templateDialogEl.querySelector('.nx-template-close'); if (c) c.focus(); } }, 0);
  }

  function closeTemplateDialog() {
    if (templateDialogEl && templateDialogEl.parentNode) templateDialogEl.parentNode.removeChild(templateDialogEl);
    templateDialogEl = null;
    var rf = lastFocusBeforeTemplateDialog;
    lastFocusBeforeTemplateDialog = null;
    if (rf && rf.focus && rf.isConnected) { try { rf.focus({ preventScroll: true }); } catch (e) {} }
  }

  function exportTemplatesJson() {
    try {
      var doc = { app: 'Hugin', version: 1, type: 'nodes-templates', created: new Date().toISOString(), templates: customTemplates };
      if (privacy.redact) doc = redactDeep(doc);
      var blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/octet-stream' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'hugin-node-templates-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 1000);
      showToast('Exported ' + customTemplates.length + ' workflow template' + (customTemplates.length === 1 ? '' : 's'), 'success');
    } catch (e) { showToast('Could not export templates', 'error'); }
  }

  function importTemplatesFile(input) {
    var f = input && input.files && input.files[0];
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var doc = JSON.parse(reader.result);
        var incoming = Array.isArray(doc) ? doc : (doc && Array.isArray(doc.templates) ? doc.templates : []);
        if (!incoming.length) throw new Error('empty');
        var count = 0;
        incoming.forEach(function (raw) {
          var clean = cleanCustomTemplateRaw(raw);
          if (!clean) return;
          clean.id = 'tpl_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5);
          var existing = customTemplates.filter(function (x) { return x.name.toLowerCase() === clean.name.toLowerCase(); })[0];
          if (existing) {
            existing.nodes = clean.nodes;
            existing.connections = clean.connections;
          } else {
            customTemplates.unshift(clean);
          }
          count++;
        });
        if (!count) throw new Error('invalid');
        customTemplates = customTemplates.slice(0, 40);
        saveCustomTemplates();
        renderTemplateDialog();
        showToast('Imported ' + count + ' workflow template' + (count === 1 ? '' : 's'), 'success');
        announce('Imported workflow templates');
      } catch (e) { showToast('Invalid template JSON', 'error'); }
      if (input) input.value = '';
    };
    reader.readAsText(f);
  }

  function importTemplatesFromPalette() {
    var input = document.getElementById('nx-template-file-global');
    if (!input) {
      input = document.createElement('input');
      input.type = 'file';
      input.id = 'nx-template-file-global';
      input.accept = '.json,application/json';
      input.hidden = true;
      input.style.display = 'none';
      input.addEventListener('change', function () { importTemplatesFile(input); });
      document.body.appendChild(input);
    }
    input.click();
  }

  function showLastWorkflowRun() {
    var data = null;
    try { data = JSON.parse(localStorage.getItem('hugin_nodes_last_workflow_v1') || 'null'); } catch (e) {}
    if (!data || !Array.isArray(data.order) || !data.order.length) {
      showToast('No workflow run recorded yet', 'info');
      return;
    }
    showToast('Last workflow: ' + data.order.join(' → '), 'info');
    announce('Last workflow order: ' + data.order.join(' → '));
  }

  function buildGraphExportSvg(scope) {
    var ids = null;
    if (scope && scope !== 'all') {
      var sel = selectedIds();
      if (sel.length) ids = {};
      if (ids) sel.forEach(function (id) { ids[id] = true; });
    }
    var renderNodesList = nodes.filter(function (n) { return !isNodeHiddenByGroup(n) && (!ids || ids[n.id]); });
    if (!renderNodesList.length) renderNodesList = nodes.slice();
    if (!renderNodesList.length) return '';
    var box = {};
    renderNodesList.forEach(function (n) {
      var el = canvas ? canvas.querySelector('.nx-node[data-node-id="' + n.id + '"]') : null;
      box[n.id] = { w: el && el.offsetWidth ? el.offsetWidth : 264, h: el && el.offsetHeight ? el.offsetHeight : 174 };
    });
    var minX = Math.min.apply(null, renderNodesList.map(function (n) { return n.x; }));
    var minY = Math.min.apply(null, renderNodesList.map(function (n) { return n.y; }));
    var maxX = Math.max.apply(null, renderNodesList.map(function (n) { return n.x + box[n.id].w; }));
    var maxY = Math.max.apply(null, renderNodesList.map(function (n) { return n.y + box[n.id].h; }));
    var pad = 70;
    var W = Math.max(420, Math.ceil(maxX - minX + pad * 2));
    var H = Math.max(280, Math.ceil(maxY - minY + pad * 2));
    var dark = !(document.body.classList.contains('light-theme') || document.documentElement.classList.contains('light-theme'));
    var bg = dark ? '#0b0f17' : '#eef2f8';
    var text = dark ? '#eef2f9' : '#121826';
    var muted = dark ? '#98a6bc' : '#5c6679';
    var surface = dark ? '#121926' : '#ffffff';
    var border = dark ? '#2b3b55' : '#d5deeb';
    var out = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">';
    out += '<defs>';
    var connGradCount = 0;
    var connDefs = [];
    connections.forEach(function (c) {
      if (ids && (!ids[c.fromNode] || !ids[c.toNode])) return;
      var from = nodes.find(function (n) { return n.id === c.fromNode; });
      var to = nodes.find(function (n) { return n.id === c.toNode; });
      if (!from || !to || !box[from.id] || !box[to.id]) return;
      var ends = logicalConnectionEnds(c);
      var src = nodes.find(function (n) { return n.id === ends.src; });
      var dst = nodes.find(function (n) { return n.id === ends.dst; });
      if (!src || !dst || !box[src.id] || !box[dst.id]) return;
      var c1 = (TABS[src.tab] && TABS[src.tab].color) || '#64748b';
      var c2 = (TABS[dst.tab] && TABS[dst.tab].color) || c1;
      var ax = src.x - minX + pad + box[src.id].w;
      var ay = src.y - minY + pad + box[src.id].h / 2;
      var bx = dst.x - minX + pad;
      var by = dst.y - minY + pad + box[dst.id].h / 2;
      if (src.x > dst.x) { ax = src.x - minX + pad; bx = dst.x - minX + pad + box[dst.id].w; }
      var gid = 'eg' + connGradCount++;
      connDefs.push({ id: gid, c1: c1, c2: c2, ax: ax, ay: ay, bx: bx, by: by });
      out += '<linearGradient id="' + gid + '" gradientUnits="userSpaceOnUse" x1="' + ax + '" y1="' + ay + '" x2="' + bx + '" y2="' + by + '"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient>';
    });
    out += '</defs>';
    out += '<rect width="100%" height="100%" fill="' + bg + '"/>';
    // connections
    connDefs.forEach(function (g) {
      var ax = g.ax, ay = g.ay, bx = g.bx, by = g.by;
      var cp = Math.max(50, Math.min(160, Math.abs(bx - ax) * 0.5));
      var d = 'M ' + ax + ' ' + ay + ' C ' + (ax + (bx >= ax ? cp : -cp)) + ' ' + ay + ' ' + (bx - (bx >= ax ? cp : -cp)) + ' ' + by + ' ' + bx + ' ' + by;
      out += '<path d="' + d + '" fill="none" stroke="url(#' + g.id + ')" stroke-width="2.4" stroke-linecap="round" opacity=".82"/>';
    });
    // groups frames maybe
    groups.forEach(function (g) {
      if (g.collapsed) return;
      var members = renderNodesList.filter(function (n) { return g.nodeIds.indexOf(n.id) >= 0; });
      if (members.length < 2) return;
      var gx1 = Math.min.apply(null, members.map(function (n) { return n.x; })) - minX + pad - 24;
      var gy1 = Math.min.apply(null, members.map(function (n) { return n.y; })) - minY + pad - 48;
      var gx2 = Math.max.apply(null, members.map(function (n) { return n.x + box[n.id].w; })) - minX + pad + 24;
      var gy2 = Math.max.apply(null, members.map(function (n) { return n.y + box[n.id].h; })) - minY + pad + 24;
      out += '<rect x="' + gx1 + '" y="' + gy1 + '" width="' + (gx2 - gx1) + '" height="' + (gy2 - gy1) + '" rx="18" fill="none" stroke="' + escHtml(g.color || '#0ea5e9') + '" stroke-width="1.6" stroke-dasharray="6 5" opacity=".75"/>';
      out += '<text x="' + (gx1 + 14) + '" y="' + (gy1 + 22) + '" fill="' + escHtml(g.color || '#0ea5e9') + '" font-family="Inter,Segoe UI,sans-serif" font-size="14" font-weight="700">' + escHtml(g.name || 'Group') + '</text>';
    });
    renderNodesList.forEach(function (n) {
      var info = TABS[n.tab] || { title: 'Node', color: '#64748b' };
      var x = n.x - minX + pad;
      var y = n.y - minY + pad;
      var w = box[n.id].w;
      var h = box[n.id].h;
      var accent = info.color || '#64748b';
      out += '<g opacity="' + (isNodeBypassed(n) ? '0.55' : '1') + '">';
      out += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="14" fill="' + surface + '" stroke="' + border + '"/>';
      out += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="6" rx="3" fill="' + accent + '"/>';
      out += '<text x="' + (x + 16) + '" y="' + (y + 38) + '" fill="' + text + '" font-family="Inter,Segoe UI,sans-serif" font-size="15" font-weight="700">' + escHtml(privacy.redact ? maskSensitiveText(nodeDisplayTitle(n)) : nodeDisplayTitle(n)) + '</text>';
      out += '<text x="' + (x + 16) + '" y="' + (y + 58) + '" fill="' + muted + '" font-family="Inter,Segoe UI,sans-serif" font-size="11">' + escHtml(nodeDisplaySub(n).slice(0, 44)) + '</text>';
      var tags = sanitizeNodeTags(n.data && n.data.tags);
      if (tags.length) {
        out += '<text x="' + (x + 16) + '" y="' + (y + 84) + '" fill="' + accent + '" font-family="Inter,Segoe UI,sans-serif" font-size="10" font-weight="700">' + escHtml(tags.slice(0, 4).map(function (t) { return '#' + t; }).join('  ')) + '</text>';
      }
      var outText = n.data && n.data.output != null ? String(n.data.output).trim() : '';
      if (outText) {
        var redactedOut = privacyDisplay(outText, n);
        out += '<text x="' + (x + 16) + '" y="' + (y + (tags.length ? 108 : 88)) + '" fill="' + muted + '" font-family="Inter,Segoe UI,sans-serif" font-size="10">' + escHtml(redactedOut.slice(0, 58)) + '</text>';
      }
      out += '</g>';
    });
    out += '</svg>';
    return out;
  }

  function exportGraphImage(format, scope) {
    var svg = buildGraphExportSvg(scope || 'all');
    if (!svg) { showToast('No nodes to export', 'warn'); return; }
    if (format === 'svg') {
      try {
        var blob = new Blob([svg], { type: 'image/svg+xml' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'hugin-nodes-graph-' + new Date().toISOString().slice(0, 10) + '.svg';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 1000);
        showToast('Exported graph as SVG', 'success');
      } catch (e) { showToast('Could not export SVG', 'error'); }
      return;
    }
    try {
      var img = new Image();
      var svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      var svgUrl = URL.createObjectURL(svgBlob);
      img.onload = function () {
        try {
          var dims = svg.match(/width="(\d+)" height="(\d+)"/);
          var W = dims ? parseInt(dims[1], 10) : img.width;
          var H = dims ? parseInt(dims[2], 10) : img.height;
          var scale = Math.min(2, Math.max(1, 2400 / Math.max(W, H)));
          var cv = document.createElement('canvas');
          cv.width = Math.round(W * scale);
          cv.height = Math.round(H * scale);
          var ctx = cv.getContext('2d');
          ctx.drawImage(img, 0, 0, cv.width, cv.height);
          cv.toBlob(function (blob) {
            if (!blob) { showToast('Could not render PNG', 'error'); return; }
            var url = URL.createObjectURL(blob);
            var a = document.createElement('a');
            a.href = url;
            a.download = 'hugin-nodes-graph-' + new Date().toISOString().slice(0, 10) + '.png';
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 1000);
            showToast('Exported graph as PNG', 'success');
          }, 'image/png');
        } catch (e) { showToast('Could not render PNG', 'error'); }
        setTimeout(function () { try { URL.revokeObjectURL(svgUrl); } catch (e) {} }, 1000);
      };
      img.onerror = function () { showToast('Could not render PNG', 'error'); };
      img.src = svgUrl;
    } catch (e) { showToast('Could not export PNG', 'error'); }
  }

  /* ---------- Subworkflows / reusable nested components ---------- */
  function componentNodeData(tab, d) {
    var clean = checkpointNodeData(tab, d);
    clean.output = '';
    clean.lastRun = '';
    clean.runs = [];
    clean.comments = [];
    clean.locked = false;
    clean.lockedBy = '';
    clean.pinnedOutput = '';
    clean.branch = '';
    return clean;
  }

  function cleanSubflowRaw(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.nodes)) return null;
    var nodesOut = [], idMap = {};
    raw.nodes.forEach(function (n, idx) {
      if (!n || !TABS[n.tab] || typeof n.x !== 'number' || typeof n.y !== 'number') return;
      var rawId = String(n.id || ('n' + (idx + 1)));
      var nid = 'n' + (nodesOut.length + 1);
      idMap[rawId] = nid;
      nodesOut.push({ id: nid, tab: n.tab, x: Number(n.x) || 0, y: Number(n.y) || 0, data: componentNodeData(n.tab, n.data) });
    });
    if (!nodesOut.length) return null;
    var conns = [];
    (Array.isArray(raw.connections) ? raw.connections : []).forEach(function (c, idx) {
      if (!c || !idMap[c.fromNode] || !idMap[c.toNode]) return;
      var fn = nodesOut.find(function (nn) { return nn.id === idMap[c.fromNode]; });
      var tn = nodesOut.find(function (nn) { return nn.id === idMap[c.toNode]; });
      conns.push({
        id: 'c' + (conns.length + 1),
        fromNode: idMap[c.fromNode],
        fromPort: normalizeLoadedPort(c.fromPort, 'output', fn),
        toNode: idMap[c.toNode],
        toPort: normalizeLoadedPort(c.toPort, 'input', tn)
      });
    });
    var groupsOut = [];
    (Array.isArray(raw.groups) ? raw.groups : []).forEach(function (g, idx) {
      if (!g) return;
      var ids = (Array.isArray(g.nodeIds) ? g.nodeIds : []).map(function (id) { return idMap[id]; }).filter(Boolean);
      if (!ids.length) return;
      groupsOut.push({
        id: 'g' + (groupsOut.length + 1),
        name: String(g.name || 'Group').trim().slice(0, 60) || 'Group',
        color: /^#[0-9a-f]{6}$/i.test(String(g.color || '')) ? g.color : GROUP_COLORS[0],
        collapsed: false,
        nodeIds: ids
      });
    });
    var id = sanitizeSubflowId(raw.id) || ('sf_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5));
    return {
      id: id,
      name: String(raw.name || 'Subworkflow').trim().slice(0, 60) || 'Subworkflow',
      version: Math.max(1, sanitizeSubflowVersion(raw.version) || 1),
      createdAt: String(raw.createdAt || new Date().toISOString()).slice(0, 40),
      updatedAt: String(raw.updatedAt || raw.createdAt || new Date().toISOString()).slice(0, 40),
      nodes: nodesOut,
      connections: conns,
      groups: groupsOut
    };
  }

  function loadSubflows() {
    try {
      var raw = localStorage.getItem(SUBFLOWS_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      subflows = Array.isArray(arr) ? arr.map(cleanSubflowRaw).filter(Boolean).slice(0, 40) : [];
    } catch (e) { subflows = []; }
  }

  function saveSubflows() {
    try { localStorage.setItem(SUBFLOWS_KEY, JSON.stringify(subflows.slice(0, 40))); } catch (e) {}
  }

  function buildComponentParts(ids) {
    if (!ids || !ids.length) return null;
    var clip = buildClipData(ids);
    if (!clip.nodes.length) return null;
    var minX = Math.min.apply(null, clip.nodes.map(function (n) { return n.x; }));
    var minY = Math.min.apply(null, clip.nodes.map(function (n) { return n.y; }));
    var idMap = {};
    var nodesOut = clip.nodes.map(function (n) {
      var nid = 'n' + (Object.keys(idMap).length + 1);
      idMap[n.id] = nid;
      return { id: nid, tab: n.tab, x: n.x - minX, y: n.y - minY, data: componentNodeData(n.tab, n.data) };
    });
    var conns = (clip.connections || []).map(function (c) {
      return { id: 'c' + 0, fromNode: idMap[c.fromNode], fromPort: c.fromPort, toNode: idMap[c.toNode], toPort: c.toPort, label: sanitizeConnLabel(c.label) };
    }).filter(function (c) { return c.fromNode && c.toNode; }).map(function (c, idx) { c.id = 'c' + (idx + 1); return c; });
    var idSet = {};
    ids.forEach(function (id) { idSet[id] = true; });
    var groupsOut = groups.filter(function (g) {
      return (g.nodeIds || []).some(function (id) { return idSet[id]; });
    }).map(function (g, idx) {
      return { id: 'g' + (idx + 1), name: g.name, color: g.color, collapsed: false, nodeIds: (g.nodeIds || []).map(function (id) { return idMap[id]; }).filter(Boolean) };
    }).filter(function (g) { return g.nodeIds.length; });
    return { nodes: nodesOut, connections: conns, groups: groupsOut };
  }

  function packSelectionAsSubflow() {
    if (!graphWriteAllowed('pack subworkflows')) return;
    var ids = selectedIds();
    if (!ids.length) { showToast('Select one or more nodes to pack as a subworkflow', 'warn'); return; }
    if (ids.some(function (id) { var n = nodes.find(function (x) { return x.id === id; }); return n && n.data && n.data.locked; })) {
      showToast('Unlock locked nodes before packing them as a subworkflow', 'warn');
      return;
    }
    openTextPrompt('Pack as subworkflow', 'Component name…', 'My subworkflow', function (value) {
      var name = String(value || '').trim().slice(0, 60);
      if (!name) { showToast('Enter a component name', 'warn'); return; }
      var current = ids.filter(function (id) { return nodes.some(function (n) { return n.id === id; }); });
      if (!current.length) { showToast('Selected nodes are no longer available', 'warn'); return; }
      var parts = buildComponentParts(current);
      if (!parts) return;
      var now = new Date().toISOString();
      var comp = cleanSubflowRaw({
        id: 'sf_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
        name: name, version: 1, createdAt: now, updatedAt: now,
        nodes: parts.nodes, connections: parts.connections, groups: parts.groups
      });
      if (!comp) return;
      subflows.unshift(comp);
      saveSubflows();
      var idSet = {};
      current.forEach(function (id) { idSet[id] = true; });
      var selected = nodes.filter(function (n) { return idSet[n.id]; });
      var minX = Math.min.apply(null, selected.map(function (n) { return n.x; }));
      var minY = Math.min.apply(null, selected.map(function (n) { return n.y; }));
      var incoming = [], outgoing = [];
      connections.forEach(function (c) {
        var e = logicalConnectionEnds(c);
        var sIn = !!idSet[e.src], dIn = !!idSet[e.dst];
        if (!sIn && dIn) incoming.push(e);
        else if (sIn && !dIn) outgoing.push(e);
      });
      nodes = nodes.filter(function (n) { return !idSet[n.id]; });
      groups.forEach(function (g) { g.nodeIds = (g.nodeIds || []).filter(function (id) { return !idSet[id]; }); });
      groups = groups.filter(function (g) { return g.nodeIds && g.nodeIds.length; });
      connections = connections.filter(function (c) {
        var e = logicalConnectionEnds(c);
        return !idSet[e.src] && !idSet[e.dst];
      });
      var subNode = addNode('subflow-tab', minX, minY);
      if (!subNode) return;
      subNode.data.label = comp.name;
      subNode.data.subflowId = comp.id;
      subNode.data.subflowVersion = comp.version;
      subNode.data.input = '';
      var seen = {};
      function addMappedConn(from, fromPort, to, toPort) {
        if (!nodes.some(function (n) { return n.id === from; }) || !nodes.some(function (n) { return n.id === to; })) return;
        var key = from + '|' + fromPort + '|' + to + '|' + toPort;
        if (seen[key]) return;
        seen[key] = true;
        connections.push({ id: 'conn-' + (nextConnId++), fromNode: from, fromPort: fromPort, toNode: to, toPort: toPort });
      }
      incoming.forEach(function (e) { addMappedConn(e.src, e.srcPort, subNode.id, 'input'); });
      outgoing.forEach(function (e) { addMappedConn(subNode.id, 'output', e.dst, e.dstPort); });
      setSingleSelection(subNode.id);
      render();
      openInspector(subNode.id, true);
      saveGraph();
      recordHistory();
      showToast('Packed ' + selected.length + ' node' + (selected.length === 1 ? '' : 's') + ' as subworkflow: ' + comp.name, 'success');
      announce('Packed selection as subworkflow ' + comp.name);
      if (subflowDialogEl) renderSubflowDialog();
    });
  }

  function updateSubflowFromSelection(subflowId) {
    if (!graphWriteAllowed('update subworkflows')) return;
    var comp = subflows.filter(function (x) { return x.id === subflowId; })[0];
    if (!comp) { showToast('Subworkflow component not found', 'error'); return; }
    var ids = selectedIds();
    if (!ids.length) { showToast('Select the nodes that should become the new component version', 'warn'); return; }
    var parts = buildComponentParts(ids);
    if (!parts) return;
    comp.nodes = parts.nodes;
    comp.connections = parts.connections;
    comp.groups = parts.groups;
    comp.version = Math.max(1, (comp.version || 1) + 1);
    comp.updatedAt = new Date().toISOString();
    saveSubflows();
    var instances = 0;
    function markInstancesInList(list) {
      var hits = 0;
      (list || []).forEach(function (n) {
        if (n && n.tab === 'subflow-tab' && n.data && n.data.subflowId === comp.id) {
          n.data.subflowVersion = comp.version;
          hits++;
        }
      });
      return hits;
    }
    instances += markInstancesInList(nodes);
    desktops.forEach(function (d) {
      if (d.id === activeDesktopId) return;
      if (d.graph && Array.isArray(d.graph.nodes)) instances += markInstancesInList(d.graph.nodes);
    });
    profiles.forEach(function (p) {
      if (p.id === activeProfileId) return;
      if (p.graph && Array.isArray(p.graph.nodes)) instances += markInstancesInList(p.graph.nodes);
    });
    saveDesktopsStore();
    saveProfiles();
    renderNodes();
    if (inspectorNodeId) {
      var inode = nodes.find(function (n) { return n.id === inspectorNodeId; });
      if (inode) refreshInspectorValues(inode);
    }
    syncNodeTriggerTimers();
    scheduleSave();
    showToast('Updated ' + comp.name + ' to v' + comp.version + ' · ' + instances + ' instance' + (instances === 1 ? '' : 's') + ' use it', 'success');
    announce('Subworkflow ' + comp.name + ' updated to version ' + comp.version);
    if (subflowDialogEl) renderSubflowDialog();
    return comp;
  }

  function openSubflowAsDesktop(subflowId) {
    var comp = subflows.filter(function (x) { return x.id === subflowId; })[0];
    if (!comp) { showToast('Subworkflow component not found', 'error'); return null; }
    saveGraph();
    var map = {};
    var idCounter = 1;
    var nodesOut = comp.nodes.map(function (cn) {
      var nid = 'node-' + (idCounter++);
      map[cn.id] = nid;
      return { id: nid, tab: cn.tab, x: Number(cn.x) || 0, y: Number(cn.y) || 0, isStart: false, data: checkpointNodeData(cn.tab, cn.data) };
    });
    var connsOut = comp.connections.map(function (c, idx) {
      return { id: 'conn-' + (idx + 1), fromNode: map[c.fromNode], fromPort: c.fromPort, toNode: map[c.toNode], toPort: c.toPort, label: sanitizeConnLabel(c.label) };
    }).filter(function (c) { return c.fromNode && c.toNode; });
    var groupsOut = (comp.groups || []).map(function (g, idx) {
      return { id: 'grp-' + (idx + 1), name: g.name, color: g.color, collapsed: false, nodeIds: (g.nodeIds || []).map(function (id) { return map[id]; }).filter(Boolean) };
    }).filter(function (g) { return g.nodeIds.length; });
    var graph = { v: 1, nodes: nodesOut, connections: connsOut, groups: groupsOut, stickyNotes: [], view: { panX: 0, panY: 0, zoom: 1 } };
    var deskId = 'desk_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5);
    desktops.push({ id: deskId, name: ('Subflow: ' + comp.name).slice(0, 38), graph: graph, profileId: activeProfileId });
    saveDesktopsStore();
    switchDesktop(deskId);
    showToast('Opened subworkflow as desktop: ' + comp.name, 'success');
    announce('Opened subworkflow ' + comp.name + ' as desktop');
    return deskId;
  }

  function expandSubflowInstance(nodeId) {
    if (!graphWriteAllowed('expand subworkflows')) return;
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node || !isSubflowNode(node)) return;
    var comp = subflows.filter(function (x) { return x.id === node.data.subflowId; })[0];
    if (!comp) { showToast('Subworkflow component not found', 'error'); return; }
    var baseX = node.x, baseY = node.y;
    var idMap = {};
    var newNodes = [];
    comp.nodes.forEach(function (cn) {
      var created = addNode(cn.tab, baseX + cn.x, baseY + cn.y);
      if (!created) return;
      idMap[cn.id] = created.id;
      created.data = checkpointNodeData(cn.tab, cn.data);
      newNodes.push(created);
    });
    if (!newNodes.length) { showToast('Subworkflow has no nodes to expand', 'warn'); return; }
    var internalIn = {}, internalOut = {};
    comp.connections.forEach(function (c) {
      if (!idMap[c.fromNode] || !idMap[c.toNode]) return;
      internalOut[c.fromNode] = true;
      internalIn[c.toNode] = true;
    });
    var entries = comp.nodes.filter(function (cn) { return !internalIn[cn.id]; }).map(function (cn) { return idMap[cn.id]; }).filter(Boolean);
    var exits = comp.nodes.filter(function (cn) { return !internalOut[cn.id]; }).map(function (cn) { return idMap[cn.id]; }).filter(Boolean);
    if (!entries.length) entries = [newNodes[0].id];
    if (!exits.length) exits = [newNodes[newNodes.length - 1].id];
    var incoming = [], outgoing = [];
    connections.forEach(function (c) {
      var e = logicalConnectionEnds(c);
      if (e.dst === node.id) incoming.push(e);
      else if (e.src === node.id) outgoing.push(e);
    });
    connections = connections.filter(function (c) { return c.fromNode !== node.id && c.toNode !== node.id; });
    nodes = nodes.filter(function (n) { return n.id !== node.id; });
    groups.forEach(function (g) { g.nodeIds = (g.nodeIds || []).filter(function (id) { return id !== node.id; }); });
    groups = groups.filter(function (g) { return g.nodeIds && g.nodeIds.length; });
    comp.connections.forEach(function (c) {
      if (!idMap[c.fromNode] || !idMap[c.toNode]) return;
      connections.push({ id: 'conn-' + (nextConnId++), fromNode: idMap[c.fromNode], fromPort: c.fromPort, toNode: idMap[c.toNode], toPort: c.toPort, label: sanitizeConnLabel(c.label) });
    });
    function connect(from, fromPort, to, toPort) {
      if (!nodes.some(function (n) { return n.id === from; }) || !nodes.some(function (n) { return n.id === to; })) return;
      var dup = connections.some(function (c) {
        var e = logicalConnectionEnds(c);
        return e.src === from && e.srcPort === fromPort && e.dst === to && e.dstPort === toPort;
      });
      if (dup) return;
      connections.push({ id: 'conn-' + (nextConnId++), fromNode: from, fromPort: fromPort, toNode: to, toPort: toPort });
    }
    incoming.forEach(function (e) {
      entries.forEach(function (entryId) { connect(e.src, e.srcPort, entryId, 'input'); });
    });
    outgoing.forEach(function (e) {
      exits.forEach(function (exitId) { connect(exitId, 'output', e.dst, e.dstPort); });
    });
    (comp.groups || []).forEach(function (g, idx) {
      var ids = (g.nodeIds || []).map(function (id) { return idMap[id]; }).filter(Boolean);
      if (!ids.length) return;
      groups.push({ id: 'grp-' + Date.now().toString(36) + '-' + (idx + 1), name: g.name, color: g.color, collapsed: false, nodeIds: ids });
    });
    rebuildLinks();
    var newIds = newNodes.map(function (n) { return n.id; });
    setMultiSelection(newIds, newIds[0]);
    render();
    openInspector(newIds[0], true);
    saveGraph();
    recordHistory();
    showToast('Expanded subworkflow ' + comp.name + ' into ' + newNodes.length + ' node' + (newNodes.length === 1 ? '' : 's'), 'success');
    announce('Expanded subworkflow into nodes');
  }

  function buildSubflowPreviewSvg(comp) {
    if (!comp || !comp.nodes || !comp.nodes.length) return '<svg viewBox="0 0 400 120"></svg>';
    var cardW = 170, cardH = 50, pad = 30;
    var maxX = 0, maxY = 0;
    comp.nodes.forEach(function (n) {
      maxX = Math.max(maxX, Number(n.x) + cardW);
      maxY = Math.max(maxY, Number(n.y) + cardH);
    });
    var W = Math.max(360, maxX + pad * 2), H = Math.max(150, maxY + pad * 2);
    var pos = {};
    comp.nodes.forEach(function (n) { pos[n.id] = { x: pad + Number(n.x), y: pad + Number(n.y) }; });
    var links = '';
    comp.connections.forEach(function (c) {
      var a = pos[c.fromNode], b = pos[c.toNode];
      if (!a || !b) return;
      var ax = a.x + cardW, ay = a.y + cardH / 2;
      var bx = b.x, by = b.y + cardH / 2;
      if (b.x < a.x) { ax = a.x; bx = b.x + cardW; }
      var cp = Math.max(40, Math.min(120, Math.abs(bx - ax) * 0.5));
      var d = 'M ' + ax.toFixed(1) + ' ' + ay.toFixed(1) + ' C ' + (ax + (bx >= ax ? cp : -cp)).toFixed(1) + ' ' + ay.toFixed(1) + ' ' + (bx - (bx >= ax ? cp : -cp)).toFixed(1) + ' ' + by.toFixed(1) + ' ' + bx.toFixed(1) + ' ' + by.toFixed(1);
      links += '<path d="' + d + '" fill="none" stroke="rgba(100,116,139,.65)" stroke-width="2" stroke-linecap="round"/>';
    });
    var cards = comp.nodes.map(function (n) {
      var p = pos[n.id];
      var info = TABS[n.tab] || { color: '#0ea5e9', title: 'Node', group: '' };
      var title = nodeDisplayTitle({ tab: n.tab, data: n.data });
      if (title.length > 23) title = title.slice(0, 22) + '…';
      return '<g transform="translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')">' +
        '<rect width="' + cardW + '" height="' + cardH + '" rx="10" fill="var(--nx-glass, #fff)" stroke="' + escHtml(info.color) + '" stroke-width="1.6"/>' +
        '<rect x="10" y="12" width="8" height="26" rx="3" fill="' + escHtml(info.color) + '"/>' +
        '<text x="26" y="23" font-size="11" font-weight="700" fill="var(--nx-text, #0f172a)" font-family="Inter, system-ui, sans-serif">' + escHtml(title) + '</text>' +
        '<text x="26" y="38" font-size="9" fill="var(--nx-muted, #64748b)" font-family="Inter, system-ui, sans-serif">' + escHtml((TABS[n.tab] && TABS[n.tab].title) || n.tab) + '</text>' +
      '</g>';
    }).join('');
    return '<svg viewBox="0 0 ' + W.toFixed(0) + ' ' + H.toFixed(0) + '" role="img" aria-label="Subworkflow graph preview" xmlns="http://www.w3.org/2000/svg">' + links + cards + '</svg>';
  }

  function closeSubflowGraphDialog() {
    var el = document.getElementById('nx-subflow-graph-overlay');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    var rf = lastFocusBeforeSubflowGraph; lastFocusBeforeSubflowGraph = null;
    if (rf && rf.focus && rf.isConnected) { try { rf.focus({ preventScroll: true }); } catch (e) {} }
  }
  var lastFocusBeforeSubflowGraph = null;

  function openSubflowGraphDialog(subflowId, instanceNodeId) {
    var comp = subflows.filter(function (x) { return x.id === subflowId; })[0];
    if (!comp) { showToast('Subworkflow component not found', 'error'); return; }
    closeSubflowGraphDialog();
    lastFocusBeforeSubflowGraph = document.activeElement;
    var el = document.createElement('div');
    el.id = 'nx-subflow-graph-overlay';
    el.className = 'nx-template-overlay nx-subflow-graph-overlay';
    var inst = instanceNodeId ? nodes.find(function (n) { return n.id === instanceNodeId; }) : null;
    el.innerHTML =
      '<div class="nx-template-box nx-subflow-box" role="dialog" aria-modal="true" aria-label="Subworkflow graph">' +
        '<div class="nx-template-head"><div><div class="nx-template-eyebrow">HUGIN NODES // SUBWORKFLOW</div><h3>' + escHtml(comp.name) + ' · v' + comp.version + '</h3></div><button type="button" class="nx-template-close" aria-label="Close subworkflow graph">×</button></div>' +
        '<div class="nx-subflow-meta"><span>' + comp.nodes.length + ' internal nodes</span><span>' + comp.connections.length + ' links</span><span>updated ' + escHtml(String(comp.updatedAt || '').slice(0, 10)) + '</span></div>' +
        '<div class="nx-subflow-preview">' + buildSubflowPreviewSvg(comp) + '</div>' +
        '<div class="nx-subflow-internal-list">' + comp.nodes.map(function (n) {
          return '<span class="nx-subflow-chip" style="--chip-color:' + escHtml((TABS[n.tab] && TABS[n.tab].color) || '#0ea5e9') + '">' + escHtml(nodeDisplayTitle({ tab: n.tab, data: n.data })) + '</span>';
        }).join('') + '</div>' +
        '<div class="nx-template-actions"><button type="button" class="nx-template-btn" data-subflow-graph-desktop>Open as desktop</button>' +
          (inst ? '<button type="button" class="nx-template-btn" data-subflow-graph-expand>Expand into canvas nodes</button>' : '') +
          '<button type="button" class="nx-template-btn" data-subflow-graph-manage>Manage components</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.target === el || e.target.closest('.nx-template-close')) { closeSubflowGraphDialog(); return; }
      if (e.target.closest('[data-subflow-graph-desktop]')) { closeSubflowGraphDialog(); openSubflowAsDesktop(subflowId); return; }
      if (e.target.closest('[data-subflow-graph-expand]') && instanceNodeId) { closeSubflowGraphDialog(); expandSubflowInstance(instanceNodeId); return; }
      if (e.target.closest('[data-subflow-graph-manage]')) { closeSubflowGraphDialog(); openSubflowDialog(); return; }
    });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeSubflowGraphDialog(); return; }
      trapFocusIn(el, e);
    });
    setTimeout(function () { var c = el.querySelector('.nx-template-close'); if (c) c.focus(); }, 0);
  }

  function renderSubflowPanel(node, host) {
    if (!host || !node) return;
    var comp = subflows.filter(function (x) { return x.id === node.data.subflowId; })[0];
    if (!comp) {
      host.innerHTML = '<div class="nx-subflow-missing"><strong>Missing subworkflow component</strong><span>This instance references a component that is not in the local subworkflow library.</span><button type="button" class="nx-btn nx-btn-sm nx-btn-outline" data-subflow-panel-manage>Open subworkflow manager</button></div>';
      var mb = host.querySelector('[data-subflow-panel-manage]');
      if (mb) mb.addEventListener('click', function (e) { e.stopPropagation(); openSubflowDialog(); });
      return;
    }
    host.innerHTML =
      '<div class="nx-subflow-panel">' +
        '<div class="nx-subflow-panel-head"><span class="nx-subflow-panel-badge" style="--sub-color:' + escHtml((TABS[node.tab] && TABS[node.tab].color) || '#7c3aed') + '">SUBFLOW</span>' +
        '<div><strong>' + escHtml(comp.name) + '</strong><span>v' + comp.version + ' · ' + comp.nodes.length + ' internal nodes · ' + comp.connections.length + ' links</span></div></div>' +
        '<div class="nx-subflow-mini">' + buildSubflowPreviewSvg(comp) + '</div>' +
        '<div class="nx-subflow-panel-actions">' +
          '<button type="button" class="nx-btn nx-btn-sm" data-subflow-panel-open>Open nested graph</button>' +
          '<button type="button" class="nx-btn nx-btn-sm nx-btn-outline" data-subflow-panel-desktop>Open as desktop</button>' +
          '<button type="button" class="nx-btn nx-btn-sm nx-btn-outline" data-subflow-panel-expand>Expand into nodes</button>' +
          '<button type="button" class="nx-btn nx-btn-sm nx-btn-outline" data-subflow-panel-update>Update component from selection</button>' +
        '</div>' +
        '<div class="nx-inspector-hint">Subworkflow nodes are reusable containers. Open the nested graph to inspect it, open it as a separate desktop to edit, or expand this instance into real canvas nodes to run its internal steps.</div>' +
      '</div>';
    var openBtn = host.querySelector('[data-subflow-panel-open]');
    if (openBtn) openBtn.addEventListener('click', function (e) { e.stopPropagation(); openSubflowGraphDialog(comp.id, node.id); });
    var deskBtn = host.querySelector('[data-subflow-panel-desktop]');
    if (deskBtn) deskBtn.addEventListener('click', function (e) { e.stopPropagation(); openSubflowAsDesktop(comp.id); });
    var expBtn = host.querySelector('[data-subflow-panel-expand]');
    if (expBtn) expBtn.addEventListener('click', function (e) { e.stopPropagation(); expandSubflowInstance(node.id); });
    var updBtn = host.querySelector('[data-subflow-panel-update]');
    if (updBtn) updBtn.addEventListener('click', function (e) { e.stopPropagation(); updateSubflowFromSelection(comp.id); });
  }

  function renderSubflowDialog() {
    if (!subflowDialogEl) return;
    var list = subflowDialogEl.querySelector('#nx-subflow-list');
    if (!list) return;
    if (!subflows.length) {
      list.innerHTML = '<div class="nx-template-empty">No subworkflows yet. Select nodes on the canvas and choose Pack selected nodes as subworkflow.</div>';
      return;
    }
    list.innerHTML = subflows.map(function (c) {
      return '<div class="nx-subflow-manager-row">' +
        '<div class="nx-subflow-manager-copy"><strong>' + escHtml(c.name) + ' <em>v' + c.version + '</em></strong>' +
        '<span>' + c.nodes.length + ' node' + (c.nodes.length === 1 ? '' : 's') + ' · ' + c.connections.length + ' link' + (c.connections.length === 1 ? '' : 's') + (c.groups.length ? ' · ' + c.groups.length + ' group' + (c.groups.length === 1 ? '' : 's') : '') + '</span></div>' +
        '<div class="nx-subflow-manager-actions">' +
          '<button type="button" class="nx-template-btn" data-subflow-use="' + escHtml(c.id) + '">Add instance</button>' +
          '<button type="button" class="nx-template-btn" data-subflow-preview="' + escHtml(c.id) + '">Open graph</button>' +
          '<button type="button" class="nx-template-btn" data-subflow-desktop="' + escHtml(c.id) + '">Desktop</button>' +
          '<button type="button" class="nx-template-btn" data-subflow-update="' + escHtml(c.id) + '">Update from selection</button>' +
          '<button type="button" class="nx-template-btn" data-subflow-export-one="' + escHtml(c.id) + '">Export</button>' +
          '<button type="button" class="nx-template-del" data-subflow-delete="' + escHtml(c.id) + '" title="Delete component" aria-label="Delete component">' + nxMenuIcon('delete') + '</button>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function exportOneSubflow(id) {
    var comp = subflows.filter(function (x) { return x.id === id; })[0];
    if (!comp) return;
    try {
      var doc = { app: 'Hugin', version: 1, type: 'nodes-subflows', subflows: [comp] };
      if (privacy.redact) doc = redactDeep(doc);
      var blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/octet-stream' });
      var url = URL.createObjectURL(blob); var a = document.createElement('a');
      a.href = url; a.download = 'hugin-subflow-' + String(comp.name || 'component').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e1) {} }, 1000);
      showToast('Exported subworkflow: ' + comp.name, 'success');
    } catch (e2) { showToast('Could not export subworkflow', 'error'); }
  }

  function closeSubflowDialog() {
    if (subflowDialogEl && subflowDialogEl.parentNode) subflowDialogEl.parentNode.removeChild(subflowDialogEl);
    subflowDialogEl = null;
    var rf = lastFocusBeforeSubflowDialog; lastFocusBeforeSubflowDialog = null;
    if (rf && rf.focus && rf.isConnected) { try { rf.focus({ preventScroll: true }); } catch (e) {} }
  }

  function openSubflowDialog() {
    if (subflowDialogEl) { renderSubflowDialog(); return; }
    lastFocusBeforeSubflowDialog = document.activeElement;
    subflowDialogEl = document.createElement('div');
    subflowDialogEl.className = 'nx-template-overlay nx-subflow-overlay';
    subflowDialogEl.innerHTML =
      '<div class="nx-template-box" role="dialog" aria-modal="true" aria-label="Subworkflows">' +
        '<div class="nx-template-head"><div><div class="nx-template-eyebrow">HUGIN NODES // COMPONENTS</div><h3>Subworkflows</h3></div><button type="button" class="nx-template-close" aria-label="Close subworkflows">×</button></div>' +
        '<div class="nx-template-hint">Package any selection as one reusable subworkflow node. Each component has a version; updating it raises the version and updates every instance reference. Open a component as a separate desktop to inspect or edit its internal graph.</div>' +
        '<div id="nx-subflow-list" class="nx-subflow-list"></div>' +
        '<div class="nx-template-actions"><button type="button" class="nx-template-btn" data-subflow-pack>Pack current selection</button><button type="button" class="nx-template-btn" data-subflow-export>Export JSON</button><button type="button" class="nx-template-btn" data-subflow-import>Import JSON</button><span id="nx-subflow-msg" class="nx-template-msg">' + subflows.length + ' component' + (subflows.length === 1 ? '' : 's') + '</span></div>' +
        '<input type="file" id="nx-subflow-file" accept=".json,application/json" hidden>' +
      '</div>';
    document.body.appendChild(subflowDialogEl);
    subflowDialogEl.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.target === subflowDialogEl || e.target.closest('.nx-template-close')) { closeSubflowDialog(); return; }
      if (e.target.closest('[data-subflow-pack]')) { closeSubflowDialog(); packSelectionAsSubflow(); return; }
      var use = e.target.closest('[data-subflow-use]');
      if (use) {
        var comp = subflows.filter(function (x) { return x.id === use.getAttribute('data-subflow-use'); })[0];
        closeSubflowDialog();
        if (comp) {
          var rect = canvasWrap.getBoundingClientRect();
          var visW = visibleCanvasWidth(true);
          var spot = findFreeSpot((visW / 2 - panX) / zoom - 132, (rect.height / 2 - panY) / zoom - 100);
          var subNode = addNode('subflow-tab', spot.x, spot.y);
          if (subNode) {
            subNode.data.label = comp.name;
            subNode.data.subflowId = comp.id;
            subNode.data.subflowVersion = comp.version;
            setSingleSelection(subNode.id);
            render();
            openInspector(subNode.id, true);
            scheduleSave();
            showToast('Added subworkflow node: ' + comp.name, 'success');
          }
        }
        return;
      }
      var preview = e.target.closest('[data-subflow-preview]');
      if (preview) { var pid = preview.getAttribute('data-subflow-preview'); closeSubflowDialog(); openSubflowGraphDialog(pid); return; }
      var desk = e.target.closest('[data-subflow-desktop]');
      if (desk) { var did = desk.getAttribute('data-subflow-desktop'); closeSubflowDialog(); openSubflowAsDesktop(did); return; }
      var upd = e.target.closest('[data-subflow-update]');
      if (upd) {
        var uid = upd.getAttribute('data-subflow-update');
        if (!selectedIds().length) { showToast('Select the nodes on the canvas first, then update the component', 'warn'); return; }
        updateSubflowFromSelection(uid);
        return;
      }
      var expOne = e.target.closest('[data-subflow-export-one]');
      if (expOne) { exportOneSubflow(expOne.getAttribute('data-subflow-export-one')); return; }
      var del = e.target.closest('[data-subflow-delete]');
      if (del) {
        var delId = del.getAttribute('data-subflow-delete');
        subflows = subflows.filter(function (x) { return x.id !== delId; });
        saveSubflows();
        renderSubflowDialog();
        renderNodes();
        if (inspectorNodeId) { var n = nodes.find(function (x) { return x.id === inspectorNodeId; }); if (n) openInspector(n.id, true); }
        showToast('Subworkflow component deleted', 'info');
        return;
      }
      if (e.target.closest('[data-subflow-export]')) {
        try {
          var subDoc = { app: 'Hugin', version: 1, type: 'nodes-subflows', subflows: subflows };
          if (privacy.redact) subDoc = redactDeep(subDoc);
          var blob = new Blob([JSON.stringify(subDoc, null, 2)], { type: 'application/octet-stream' });
          var url = URL.createObjectURL(blob); var a = document.createElement('a');
          a.href = url; a.download = 'hugin-node-subflows-' + new Date().toISOString().slice(0, 10) + '.json';
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e1) {} }, 1000);
          showToast('Exported ' + subflows.length + ' subworkflow' + (subflows.length === 1 ? '' : 's'), 'success');
        } catch (e2) { showToast('Could not export subworkflows', 'error'); }
        return;
      }
      if (e.target.closest('[data-subflow-import]')) { var fi = subflowDialogEl.querySelector('#nx-subflow-file'); if (fi) fi.click(); return; }
    });
    var fileInput = subflowDialogEl.querySelector('#nx-subflow-file');
    if (fileInput) fileInput.addEventListener('change', function () {
      var f = fileInput.files && fileInput.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var doc = JSON.parse(rd.result);
          var inc = Array.isArray(doc) ? doc : (doc && Array.isArray(doc.subflows) ? doc.subflows : []);
          var count = 0;
          inc.forEach(function (raw) {
            var c = cleanSubflowRaw(raw);
            if (!c) return;
            if (subflows.some(function (x) { return x.id === c.id; })) c.id = 'sf_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5);
            subflows.unshift(c); count++;
          });
          subflows = subflows.slice(0, 40);
          saveSubflows(); renderSubflowDialog();
          showToast('Imported ' + count + ' subworkflow' + (count === 1 ? '' : 's'), 'success');
        } catch (e3) { showToast('Invalid subworkflow JSON', 'error'); }
        fileInput.value = '';
      };
      rd.readAsText(f);
    });
    subflowDialogEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeSubflowDialog(); return; }
      trapFocusIn(subflowDialogEl, e);
    });
    renderSubflowDialog();
    setTimeout(function () { var c = subflowDialogEl ? subflowDialogEl.querySelector('.nx-template-close') : null; if (c) c.focus(); }, 0);
  }

  function executeSubflowComponent(comp, externalInput, depth) {
    return new Promise(function (resolve) {
      if (!comp || !Array.isArray(comp.nodes) || !comp.nodes.length) { resolve({ ok: false, output: '', error: 'Empty subworkflow component' }); return; }
      if ((depth || 0) > 4) { resolve({ ok: false, output: '', error: 'Subworkflow nesting is too deep' }); return; }
      var prefix = '__sf_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5) + '_' + (depth || 0) + '_';
      var tempNodes = comp.nodes.map(function (cn) {
        var temp = {
          id: prefix + cn.id, tab: cn.tab,
          x: 0, y: 0, isStart: false, inputs: [], outputs: [],
          data: checkpointNodeData(cn.tab, Object.assign({}, cn.data, { input: '' }))
        };
        if (!temp.data) temp.data = {};
        return temp;
      });
      var byCompId = {};
      comp.nodes.forEach(function (cn, idx) { byCompId[cn.id] = tempNodes[idx]; });
      var tempConns = (comp.connections || []).map(function (c) {
        return { id: c.id, fromNode: byCompId[c.fromNode], fromPort: c.fromPort, toNode: byCompId[c.toNode], toPort: c.toPort };
      }).filter(function (c) { return c.fromNode && c.toNode; });
      tempConns.forEach(function (c) {
        c.fromNode.outputs.push({ port: c.fromPort, to: c.toNode.id, toPort: c.toPort });
        c.toNode.inputs.push({ port: c.toPort, from: c.fromNode.id, fromPort: c.fromPort });
      });
      var hasIncoming = {}, hasOutgoing = {};
      tempConns.forEach(function (c) { hasIncoming[c.toNode.id] = true; hasOutgoing[c.fromNode.id] = true; });
      var entries = tempNodes.filter(function (n) { return !hasIncoming[n.id]; });
      var exits = tempNodes.filter(function (n) { return !hasOutgoing[n.id]; });
      if (!entries.length) entries = [tempNodes[0]];
      if (!exits.length) exits = [tempNodes[tempNodes.length - 1]];
      entries.forEach(function (n) {
        if (!n.data) n.data = {};
        n.data.input = externalInput == null ? '' : String(externalInput);
      });
      var indeg = {}, adj = {};
      tempNodes.forEach(function (n) { indeg[n.id] = 0; adj[n.id] = []; });
      tempConns.forEach(function (c) {
        adj[c.fromNode.id].push(c.toNode.id);
        indeg[c.toNode.id] += 1;
      });
      var queue = tempNodes.filter(function (n) { return indeg[n.id] === 0; }).map(function (n) { return n.id; });
      var order = [], seen = {};
      while (queue.length) {
        var id = queue.shift();
        if (seen[id]) continue;
        seen[id] = true;
        order.push(id);
        (adj[id] || []).forEach(function (to) { indeg[to] -= 1; if (indeg[to] === 0) queue.push(to); });
      }
      tempNodes.forEach(function (n) { if (!seen[n.id]) order.push(n.id); });
      var results = {};
      function portValue(srcNode, port) {
        var r = results[srcNode.id];
        if (!r) return '';
        var out = r.output != null ? String(r.output) : '';
        if (r.branch) return (port || 'output') === r.branch ? out : '';
        return out;
      }
      var idx = 0;
      function step() {
        if (idx >= order.length) {
          var exitVals = exits.map(function (n) { return results[n.id] ? String(results[n.id].output == null ? '' : results[n.id].output) : ''; }).filter(function (v) { return v !== ''; });
          resolve({ ok: true, output: exitVals.join('\n'), steps: results });
          return;
        }
        var curTempId = order[idx++];
        var tn = tempNodes.find(function (n) { return n.id === curTempId; });
        if (!tn) { step(); return; }
        var upstreamVals = [];
        var upstreamInputsPorts = [];
        (tn.inputs || []).forEach(function (inp) {
          var src = tempNodes.find(function (n) { return n.id === inp.from; });
          if (!src) return;
          var v = portValue(src, inp.fromPort || 'output');
          if (v !== '' && upstreamVals.indexOf(v) < 0) upstreamVals.push(v);
          upstreamInputsPorts.push({ port: inp.port || 'input', value: v });
        });
        var manual = tn.data && tn.data.input != null ? String(tn.data.input) : '';
        var primary = upstreamVals.length ? upstreamVals[0] : manual;
        var finish = function (res) {
          results[tn.id] = res;
          setTimeout(step, 20);
        };
        if (isNodeBypassed(tn)) {
          finish({ output: manual || primary, branch: '' });
          return;
        }
        if (isLogicNode(tn)) {
          var logicInputs = upstreamVals.length ? upstreamVals : (manual !== '' ? [manual] : []);
          var lr = evaluateLogicNode(tn, logicInputs, undefined, true);
          if (lr.status === 'needs-input') { finish({ output: '', branch: '', error: 'Needs input' }); return; }
          if (lr.status === 'error') { finish({ output: '', branch: '', error: lr.error || 'Logic error' }); return; }
          finish({ output: lr.output, branch: lr.branch || '' });
          return;
        }
        if (isTransformNode(tn)) {
          var tr = evaluateTransformNode(tn, upstreamVals.length ? upstreamVals : (manual !== '' ? [manual] : []));
          if (tr.status !== 'complete') { finish({ output: '', branch: '', error: tr.detail || 'Transform error' }); return; }
          finish({ output: tr.output, branch: '' });
          return;
        }
        if (isTableNode(tn)) {
          var tb = evaluateTableNode(tn, upstreamVals.length ? upstreamVals : (manual !== '' ? [manual] : []), true);
          finish({ output: tb.output || '', branch: '' });
          return;
        }
        if (isSubflowNode(tn)) {
          var nested = subflows.filter(function (x) { return x.id === tn.data.subflowId; })[0];
          if (!nested) { finish({ output: '', branch: '', error: 'Missing nested subworkflow' }); return; }
          executeSubflowComponent(nested, primary, (depth || 0) + 1).then(function (nr) {
            if (!nr.ok) { finish({ output: '', branch: '', error: nr.error || 'Nested subworkflow failed' }); return; }
            finish({ output: nr.output, branch: '' });
          });
          return;
        }
        /* Legacy module: run its real DOM controls sequentially in this tab. */
        if (!tn.data) tn.data = {};
        tn.data.input = primary;
        var inputsObj = {};
        upstreamInputsPorts.forEach(function (p) { inputsObj[p.port || 'input'] = p.value; });
        if (manual) inputsObj.manual = manual;
        tn.data.inputs = inputsObj;
        applyNodeInputToModule(tn);
        var li = document.querySelector('#tab-list > li[onclick*="' + tn.tab + '"]');
        if (li && typeof window.odSwitchTab === 'function') { try { window.odSwitchTab(tn.tab, li); } catch (e0) {} }
        var ai = triggerModuleAction(tn);
        if (ai.missingInput) { finish({ output: '', branch: '', error: 'Needs input' }); return; }
        if (ai.error) { finish({ output: '', branch: '', error: ai.error }); return; }
        waitForModuleAction(tn, ai).then(function () {
          var cap = captureModuleOutput(tn);
          var out = cap || (tn.data && tn.data.output != null ? String(tn.data.output) : primary);
          finish({ output: out, branch: '' });
        });
      }
      step();
    });
  }

  function runSubflowInstance(node) {
    var comp = subflows.filter(function (x) { return x.id === node.data.subflowId; })[0];
    if (!comp) return Promise.resolve({ ok: false, output: '', error: 'Subworkflow component not found' });
    var inputVal = node.data && node.data.input != null ? String(node.data.input) : '';
    if (!inputVal && node.inputs && node.inputs.length) {
      var first = node.inputs[0];
      var src = nodes.find(function (n) { return n.id === first.from; });
      if (src) inputVal = nodePortOutputValue(src, first.fromPort || 'output');
    }
    return executeSubflowComponent(comp, inputVal, 0);
  }

  /* ---------- Trigger dashboard ---------- */
  function toggleTriggerPaused(nodeId, forcePaused) {
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node) return;
    if (!node.data) node.data = {};
    var trig = sanitizeNodeTrigger(node.data.trigger);
    if (trig.type === 'none') { showToast('This node has no active trigger', 'info'); return; }
    trig.paused = forcePaused === undefined ? !trig.paused : !!forcePaused;
    node.data.trigger = trig;
    resetTriggerSchedule(nodeId);
    renderNodes();
    refreshInspectorValues(node);
    syncNodeTriggerTimers();
    scheduleSave();
    showToast('Trigger ' + (trig.paused ? 'paused' : 'resumed') + ' for ' + nodeDisplayTitle(node), 'info');
    announce('Trigger ' + (trig.paused ? 'paused' : 'resumed'));
    renderTriggerDashboard();
  }

  function setAllTriggersPaused(paused) {
    var count = 0;
    nodes.forEach(function (n) {
      var trig = sanitizeNodeTrigger(n.data && n.data.trigger);
      if (trig.type === 'none') return;
      trig.paused = !!paused;
      if (!n.data) n.data = {};
      n.data.trigger = trig;
      resetTriggerSchedule(n.id);
      count++;
    });
    if (!count) { showToast('No triggers configured', 'info'); return; }
    renderNodes();
    if (inspectorNodeId) { var n = nodes.find(function (x) { return x.id === inspectorNodeId; }); if (n) refreshInspectorValues(n); }
    syncNodeTriggerTimers();
    scheduleSave();
    showToast(count + ' trigger' + (count === 1 ? '' : 's') + (paused ? ' paused' : ' resumed'), 'info');
    announce('All triggers ' + (paused ? 'paused' : 'resumed'));
    renderTriggerDashboard();
  }

  function renderTriggerDashboard() {
    if (!triggerPanelEl) return;
    var body = triggerPanelEl.querySelector('#nx-trigger-body');
    var summary = triggerPanelEl.querySelector('#nx-trigger-summary');
    if (!body) return;
    var list = nodes.filter(function (n) { return sanitizeNodeTrigger(n.data && n.data.trigger).type !== 'none'; });
    var active = list.filter(function (n) { return !sanitizeNodeTrigger(n.data.trigger).paused; }).length;
    if (summary) summary.innerHTML = '<span>' + list.length + ' trigger' + (list.length === 1 ? '' : 's') + ' · ' + active + ' active · ' + (list.length - active) + ' paused</span><span class="nx-trigger-bg-status">' + escHtml(backgroundSyncStatusText()) + '</span>';
    if (!list.length) {
      body.innerHTML = '<div class="nx-template-empty">No triggers configured yet. Select a node and set Auto-run in the Trigger &amp; automation section.</div>';
      return;
    }
    body.innerHTML = list.map(function (n) {
      var trig = sanitizeNodeTrigger(n.data && n.data.trigger);
      var st = nodeLastRunStatus(n);
      var last = n.data && n.data.lastRun ? n.data.lastRun : '';
      try { if (last) last = new Date(last).toLocaleString(); } catch (e) {}
      var statusText = isNodeInSandboxZone(n) ? 'Sandboxed (preview only — live trigger paused)' : (trig.paused ? 'Paused' : 'Active');
      return '<div class="nx-trigger-row' + (trig.paused ? ' paused' : '') + '">' +
        '<span class="nx-trigger-dot" style="--node-color:' + escHtml((TABS[n.tab] && TABS[n.tab].color) || '#0ea5e9') + '"></span>' +
        '<div class="nx-trigger-copy"><strong>' + escHtml(nodeDisplayTitle(n)) + '</strong>' +
        '<span>' + escHtml(triggerLabel(trig)) + '</span>' +
        '<small>' + escHtml(statusText) + (last ? ' · last run ' + escHtml(last) : ' · never run') + (st ? ' · ' + escHtml(st) : '') + '</small></div>' +
        '<div class="nx-trigger-actions">' +
          '<button type="button" class="nx-template-btn" data-trigger-toggle="' + escHtml(n.id) + '">' + (trig.paused ? 'Resume' : 'Pause') + '</button>' +
          '<button type="button" class="nx-template-btn" data-trigger-run="' + escHtml(n.id) + '">Run now</button>' +
          '<button type="button" class="nx-template-btn" data-trigger-show="' + escHtml(n.id) + '">Show</button>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function closeTriggerDashboard() {
    if (triggerPanelEl && triggerPanelEl.parentNode) triggerPanelEl.parentNode.removeChild(triggerPanelEl);
    triggerPanelEl = null;
    var rf = lastFocusBeforeTriggerPanel; lastFocusBeforeTriggerPanel = null;
    if (rf && rf.focus && rf.isConnected) { try { rf.focus({ preventScroll: true }); } catch (e) {} }
  }

  function openTriggerDashboard() {
    if (triggerPanelEl) { renderTriggerDashboard(); return; }
    lastFocusBeforeTriggerPanel = document.activeElement;
    triggerPanelEl = document.createElement('div');
    triggerPanelEl.className = 'nx-template-overlay nx-trigger-overlay';
    triggerPanelEl.innerHTML =
      '<div class="nx-template-box" role="dialog" aria-modal="true" aria-label="Trigger dashboard">' +
        '<div class="nx-template-head"><div><div class="nx-template-eyebrow">HUGIN NODES // AUTOMATION</div><h3>Trigger dashboard</h3></div><button type="button" class="nx-template-close" aria-label="Close trigger dashboard">×</button></div>' +
        '<div class="nx-template-hint">Overview of every node set to auto-run on input change, upstream completion or interval. Pausing a trigger keeps its settings without running it.</div>' +
        '<div id="nx-trigger-summary" class="nx-trigger-summary"></div>' +
        '<div id="nx-trigger-body" class="nx-trigger-list"></div>' +
        '<div class="nx-template-actions"><button type="button" class="nx-template-btn" data-trigger-pause-all>Pause all</button><button type="button" class="nx-template-btn" data-trigger-resume-all>Resume all</button><button type="button" class="nx-template-btn" data-trigger-arm-bg>Arm background sync</button><span class="nx-template-msg">Timers + catch-up on reopen + PWA background notifications where supported</span></div>' +
      '</div>';
    document.body.appendChild(triggerPanelEl);
    triggerPanelEl.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.target === triggerPanelEl || e.target.closest('.nx-template-close')) { closeTriggerDashboard(); return; }
      if (e.target.closest('[data-trigger-pause-all]')) { setAllTriggersPaused(true); return; }
      if (e.target.closest('[data-trigger-resume-all]')) { setAllTriggersPaused(false); return; }
      if (e.target.closest('[data-trigger-arm-bg]')) { registerTriggerBackgroundSync(); return; }
      var toggle = e.target.closest('[data-trigger-toggle]');
      if (toggle) { toggleTriggerPaused(toggle.getAttribute('data-trigger-toggle')); return; }
      var run = e.target.closest('[data-trigger-run]');
      if (run) {
        var rid = run.getAttribute('data-trigger-run');
        executeNode(rid);
        setTimeout(renderTriggerDashboard, 1200);
        return;
      }
      var show = e.target.closest('[data-trigger-show]');
      if (show) {
        var id = show.getAttribute('data-trigger-show');
        closeTriggerDashboard();
        if (nodes.some(function (n) { return n.id === id; })) { setSingleSelection(id); render(); centerNode(id); openInspector(id, true); }
      }
    });
    triggerPanelEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeTriggerDashboard(); return; }
      trapFocusIn(triggerPanelEl, e);
    });
    renderTriggerDashboard();
    setTimeout(function () { var c = triggerPanelEl ? triggerPanelEl.querySelector('.nx-template-close') : null; if (c) c.focus(); }, 0);
  }

  /* ---------- Dry-run / sandbox preview ---------- */
  function dryRunOrder(startNodeId) {
    var order = topologicalOrder();
    if (startNodeId) {
      var reachable = {};
      var adjacency = {};
      connections.forEach(function (c) {
        var e = logicalConnectionEnds(c);
        (adjacency[e.src] = adjacency[e.src] || []).push(e.dst);
      });
      var stack = [startNodeId];
      while (stack.length) {
        var cur = stack.pop();
        if (reachable[cur]) continue;
        reachable[cur] = true;
        (adjacency[cur] || []).forEach(function (next) { stack.push(next); });
      }
      order = order.filter(function (id) { return reachable[id]; });
    }
    return order;
  }

  function clearDryRunClasses() {
    if (!canvas) return;
    canvas.querySelectorAll('.nx-node').forEach(function (el) {
      el.classList.remove('nx-dryrun-run', 'nx-dryrun-needs', 'nx-dryrun-bypass', 'nx-dryrun-logic', 'nx-dryrun-error');
    });
  }

  function applyDryRunClasses(items) {
    clearDryRunClasses();
    if (!canvas) return;
    (items || []).forEach(function (it) {
      var el = canvas.querySelector('.nx-node[data-node-id="' + it.nodeId + '"]');
      if (!el) return;
      if (it.status === 'needs-input') el.classList.add('nx-dryrun-needs');
      else if (it.status === 'bypassed') el.classList.add('nx-dryrun-bypass');
      else if (it.status === 'logic') el.classList.add('nx-dryrun-logic');
      else if (it.status === 'error') el.classList.add('nx-dryrun-error');
      else el.classList.add('nx-dryrun-run');
    });
  }

  function dryRunWorkflow(startNodeId) {
    var order = dryRunOrder(startNodeId);
    if (!order.length) { showToast('No nodes to dry run', 'info'); return null; }
    var simValues = {};
    var simBranches = {};
    var signed = 0;
    function simPortValue(srcNode, port) {
      if (!srcNode) return '';
      var val = simValues[srcNode.id] != null ? String(simValues[srcNode.id]) : '';
      var br = simBranches[srcNode.id] || '';
      if (br) return (port || 'output') === br ? val : '';
      return val;
    }
    var items = [];
    order.forEach(function (nodeId) {
      var node = nodes.find(function (n) { return n.id === nodeId; });
      if (!node) return;
      var upstreamValues = [];
      (node.inputs || []).forEach(function (inp) {
        var src = nodes.find(function (n) { return n.id === inp.from; });
        if (!src) return;
        var v = simPortValue(src, inp.fromPort || 'output');
        if (v !== '' && upstreamValues.indexOf(v) < 0) upstreamValues.push(v);
      });
      var manual = node.data && node.data.input != null ? String(node.data.input) : '';
      var primaryIn = upstreamValues.length ? upstreamValues[0] : (manual || '');
      var title = nodeDisplayTitle(node);
      var item = { nodeId: node.id, title: title, tab: node.tab, input: primaryIn, output: '', status: 'would-run', label: 'Would run', detail: '' };
      if (isNodeBypassed(node)) {
        var passVal = manual || primaryIn;
        item.status = 'bypassed'; item.label = 'Bypassed (passthrough)'; item.output = passVal; item.detail = 'Skipped; input passes straight through.';
        simValues[node.id] = passVal; simBranches[node.id] = '';
      } else if (isLogicNode(node)) {
        var logicInputsForDry = upstreamValues.length ? upstreamValues : (manual !== '' ? [manual] : []);
        var logicRes = evaluateLogicNode(node, logicInputsForDry, undefined, true);
        item.status = logicRes.status === 'needs-input' ? 'needs-input' : 'logic';
        item.label = logicRes.label || (logicRes.status === 'needs-input' ? 'Needs input' : 'Logic');
        item.output = logicRes.output != null ? String(logicRes.output) : '';
        item.detail = logicRes.detail || logicRes.error || '';
        if (logicRes.status === 'complete') { simValues[node.id] = item.output; simBranches[node.id] = logicRes.branch || ''; }
        else { simValues[node.id] = ''; simBranches[node.id] = ''; }
      } else if (isTransformNode(node)) {
        var trIn = upstreamValues.length ? upstreamValues : (manual !== '' ? [manual] : []);
        var trRes = evaluateTransformNode(node, trIn);
        item.status = trRes.status === 'needs-input' ? 'needs-input' : (trRes.status === 'error' ? 'error' : 'logic');
        item.label = trRes.label || 'Transform';
        item.output = trRes.output != null ? String(trRes.output) : '';
        item.detail = trRes.detail || '';
        simValues[node.id] = item.output; simBranches[node.id] = '';
      } else if (isTableNode(node)) {
        var tbIn = upstreamValues.length ? upstreamValues : (manual !== '' ? [manual] : []);
        var tbRes = evaluateTableNode(node, tbIn, true);
        item.status = tbRes.status === 'needs-input' ? 'needs-input' : 'logic';
        item.label = tbRes.label || 'Table';
        item.output = tbRes.output != null ? String(tbRes.output) : '';
        item.detail = tbRes.detail || '';
        simValues[node.id] = item.output; simBranches[node.id] = '';
      } else if (TABS[node.tab] && TABS[node.tab].extension) {
        var extDef = extensions.filter(function (x) { return x.tab === node.tab; })[0];
        item.status = 'would-run'; item.label = extDef ? 'Extension · ' + (EXT_RUNTIME_REGISTRY[node.tab] ? 'runtime' : extDef.kind) : 'Missing extension';
        item.output = manual || primaryIn;
        item.detail = 'Extension node from ' + (extDef ? extDef.packageName + ' v' + extDef.packageVersion : 'unknown package') + '.';
        simValues[node.id] = item.output; simBranches[node.id] = '';
      } else if (node.tab === 'http-tab') {
        var hdry = sanitizeHttpConfig(node.data && node.data.http);
        item.status = 'would-run';
        item.label = 'Would send HTTP ' + hdry.method;
        item.output = primaryIn;
        item.detail = 'Dry run does not send network requests' + (hdry.url ? ' · ' + hdry.url : ' · no URL set') + '.';
        simValues[node.id] = primaryIn; simBranches[node.id] = '';
      } else if (node.tab === 'delay-tab') {
        var ddry = sanitizeDelaySeconds(node.data && node.data.delaySeconds);
        item.status = 'would-run';
        item.label = 'Would wait ' + ddry + 's';
        item.output = primaryIn;
        item.detail = 'Delay is skipped in dry run.';
        simValues[node.id] = primaryIn; simBranches[node.id] = '';
      } else if (node.tab === 'batch-tab') {
        var bdry = sanitizeBatchConfig(node.data && node.data.batch);
        var bsf = subflows.filter(function (x) { return x.id === bdry.subflowId; })[0];
        item.status = bsf ? 'would-run' : 'error';
        item.label = bsf ? 'Would run batch through ' + bsf.name : 'Missing subworkflow';
        item.output = manual || primaryIn;
        item.detail = bsf ? 'Batch splits input (' + bdry.inputMode + ') and runs the subworkflow per item when executed live.' : 'Pick a subworkflow component in the Batch / Loop panel.';
        simValues[node.id] = item.output; simBranches[node.id] = '';
      } else if (isSubflowNode(node)) {
        var sf = subflows.filter(function (x) { return x.id === node.data.subflowId; })[0];
        item.status = 'would-run'; item.label = sf ? 'Would run subworkflow v' + sf.version : 'Missing subworkflow';
        if (!sf) { item.status = 'error'; item.detail = 'Component not found in local library.'; }
        item.output = manual || primaryIn;
        item.detail = 'Subworkflow node executes its ' + (sf ? sf.nodes.length : 0) + ' internal nodes in order when run. Expand or open as desktop to inspect steps.';
        simValues[node.id] = item.output; simBranches[node.id] = '';
      } else {
        var runner = MODULE_RUNNERS[node.tab];
        var needsInput = !!(runner && runner.requiresInput);
        if (needsInput && !primaryIn.trim()) {
          item.status = 'needs-input'; item.label = 'Needs input'; item.output = ''; item.detail = 'This module requires pipeline input or an upstream output.';
          simValues[node.id] = ''; simBranches[node.id] = '';
        } else {
          var existingOut = node.data && node.data.output != null ? String(node.data.output) : '';
          var simOut = existingOut || primaryIn;
          item.status = 'would-run'; item.label = node.tab === 'server-tab' ? 'Would check server' : (node.tab === 'global-tab' ? 'Would open feature' : (node.tab === 'common-tab' ? 'Would refresh comparison' : 'Would run module'));
          item.output = simOut;
          if (node.data && node.data.locked) item.detail = 'Node is locked; dry run does not change it.';
          else if (existingOut) item.detail = 'Uses last captured output for downstream preview.';
          else if (simOut) item.detail = 'Output unknown until live run; input is passed through for downstream preview.';
          simValues[node.id] = simOut; simBranches[node.id] = '';
        }
      }
      items.push(item);
      if (item.status !== 'needs-input' && item.status !== 'error') signed++;
    });
    dryRunResults = { at: new Date().toISOString(), startNodeId: startNodeId || '', order: order, items: items };
    openDryRunPanel();
    showToast('Dry run complete · ' + items.length + ' node' + (items.length === 1 ? '' : 's') + ' simulated, no modules executed', 'info');
    announce('Dry run complete for ' + items.length + ' nodes');
    return dryRunResults;
  }

  function closeDryRunPanel() {
    if (dryRunPanelEl && dryRunPanelEl.parentNode) dryRunPanelEl.parentNode.removeChild(dryRunPanelEl);
    dryRunPanelEl = null;
    clearDryRunClasses();
    var rf = lastFocusBeforeDryRun; lastFocusBeforeDryRun = null;
    if (rf && rf.focus && rf.isConnected) { try { rf.focus({ preventScroll: true }); } catch (e) {} }
  }

  function renderDryRunPanel() {
    if (!dryRunPanelEl || !dryRunResults) return;
    var body = dryRunPanelEl.querySelector('#nx-dryrun-body');
    if (!body) return;
    var items = dryRunResults.items || [];
    var needs = items.filter(function (i) { return i.status === 'needs-input'; }).length;
    var would = items.filter(function (i) { return i.status === 'would-run' || i.status === 'logic' || i.status === 'bypassed'; }).length;
    var summary = dryRunPanelEl.querySelector('#nx-dryrun-summary');
    if (summary) summary.textContent = items.length + ' nodes · ' + would + ' would run · ' + needs + ' need input';
    body.innerHTML = items.map(function (it, idx) {
      var cls = it.status === 'needs-input' ? 'warn' : (it.status === 'bypassed' ? 'bypass' : (it.status === 'logic' ? 'logic' : (it.status === 'error' ? 'error' : 'run')));
      var color = (TABS[it.tab] && TABS[it.tab].color) || '#0ea5e9';
      return '<div class="nx-dryrun-row ' + cls + '">' +
        '<span class="nx-dryrun-step">' + (idx + 1) + '</span>' +
        '<span class="nx-dryrun-dot" style="--dry-color:' + escHtml(color) + '"></span>' +
        '<div class="nx-dryrun-copy"><strong>' + escHtml(it.title) + '</strong>' +
        '<span class="nx-dryrun-badge ' + cls + '">' + escHtml(it.label) + '</span>' +
        (it.detail ? '<small>' + escHtml(it.detail) + '</small>' : '') +
        (it.input ? '<small class="nx-dryrun-preview">Input: ' + escHtml(it.input.length > 120 ? it.input.slice(0, 120) + '…' : it.input) + '</small>' : '') +
        (it.output ? '<small class="nx-dryrun-preview">Output: ' + escHtml(it.output.length > 120 ? it.output.slice(0, 120) + '…' : it.output) + '</small>' : '') +
        '</div>' +
        '<button type="button" class="nx-template-btn" data-dryrun-show="' + escHtml(it.nodeId) + '">Show</button>' +
      '</div>';
    }).join('');
    applyDryRunClasses(items);
  }

  function openDryRunPanel() {
    if (dryRunPanelEl) { renderDryRunPanel(); return; }
    lastFocusBeforeDryRun = document.activeElement;
    dryRunPanelEl = document.createElement('div');
    dryRunPanelEl.className = 'nx-template-overlay nx-dryrun-overlay';
    dryRunPanelEl.innerHTML =
      '<div class="nx-template-box" role="dialog" aria-modal="true" aria-label="Dry run preview">' +
        '<div class="nx-template-head"><div><div class="nx-template-eyebrow">HUGIN NODES // DRY RUN</div><h3>Sandbox preview</h3></div><button type="button" class="nx-template-close" aria-label="Close dry run">×</button></div>' +
        '<div class="nx-template-hint">Simulates the workflow without running modules, calling the network or changing saved node outputs. Logic nodes are evaluated and missing inputs are listed.</div>' +
        '<div id="nx-dryrun-summary" class="nx-dryrun-summary"></div>' +
        '<div id="nx-dryrun-body" class="nx-dryrun-list"></div>' +
        '<div class="nx-template-actions"><button type="button" class="nx-template-btn" data-dryrun-rerun>Re-run preview</button><button type="button" class="nx-template-btn primary-out" data-dryrun-live>Run live workflow</button><span class="nx-template-msg">No data leaves this device</span></div>' +
      '</div>';
    document.body.appendChild(dryRunPanelEl);
    dryRunPanelEl.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.target === dryRunPanelEl || e.target.closest('.nx-template-close')) { closeDryRunPanel(); return; }
      if (e.target.closest('[data-dryrun-rerun]')) {
        var start = dryRunResults ? dryRunResults.startNodeId : '';
        dryRunWorkflow(start || null);
        return;
      }
      if (e.target.closest('[data-dryrun-live]')) {
        var liveStart = dryRunResults ? dryRunResults.startNodeId : '';
        closeDryRunPanel();
        runWorkflow(liveStart || null);
        return;
      }
      var show = e.target.closest('[data-dryrun-show]');
      if (show) {
        var id = show.getAttribute('data-dryrun-show');
        closeDryRunPanel();
        if (nodes.some(function (n) { return n.id === id; })) { setSingleSelection(id); render(); centerNode(id); openInspector(id, true); }
      }
    });
    dryRunPanelEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeDryRunPanel(); return; }
      trapFocusIn(dryRunPanelEl, e);
    });
    renderDryRunPanel();
    setTimeout(function () { var c = dryRunPanelEl ? dryRunPanelEl.querySelector('.nx-template-close') : null; if (c) c.focus(); }, 0);
  }

  /* ---------- Team graph sync (helper server / collaboration workspace endpoint) ---------- */
  function loadGraphSyncState() {
    try {
      var raw = localStorage.getItem(GRAPH_SYNC_KEY);
      var st = raw ? JSON.parse(raw) : null;
      if (st && typeof st === 'object') {
        graphSyncState.lastSyncAt = String(st.lastSyncAt || '');
        graphSyncState.pendingLocalAt = String(st.pendingLocalAt || '');
        graphSyncState.endpoint = String(st.endpoint || '');
        graphSyncState.knownShares = Array.isArray(st.knownShares) ? st.knownShares.slice(-60).map(String) : [];
      }
    } catch (e) {}
    graphSyncLastAt = graphSyncState.lastSyncAt;
  }

  function saveGraphSyncState() {
    try { localStorage.setItem(GRAPH_SYNC_KEY, JSON.stringify(graphSyncState)); } catch (e) {}
    graphSyncLastAt = graphSyncState.lastSyncAt || '';
  }

  function collabSyncConf() {
    try { if (typeof window.odCollabSyncConfig === 'function') return window.odCollabSyncConfig() || {}; } catch (e) {}
    try {
      var raw = localStorage.getItem('hugin_collab_sync_v1');
      return raw ? JSON.parse(raw) : {};
    } catch (e2) { return {}; }
  }

  function graphSyncEndpointFor(cfg) {
    var ep = String(cfg && cfg.endpoint || '').trim();
    if (!ep) return '';
    if (/\/collab\/nodes\/?$/i.test(ep)) return ep;
    if (/\/collab\/workspace\/?$/i.test(ep)) return ep.replace(/\/collab\/workspace\/?$/i, '/collab/nodes');
    if (/\/workspace\/?$/i.test(ep)) return ep.replace(/\/workspace\/?$/i, '/nodes');
    return ep.replace(/\/+$/, '') + '/collab/nodes';
  }

  function graphSyncHeaders(cfg) {
    var headers = { 'Accept': 'application/json' };
    if (cfg && cfg.key) headers['Authorization'] = 'Bearer ' + String(cfg.key);
    try {
      var helperBase = (typeof window.odSrvGet === 'function' ? window.odSrvGet() : 'http://127.0.0.1:8666');
      var hb = new URL(helperBase);
      var ep = new URL(graphSyncEndpointFor(cfg), location.href);
      if (hb.host.toLowerCase() === ep.host.toLowerCase() && typeof window.odHelperToken === 'function') {
        var tok = window.odHelperToken();
        if (tok) headers['X-Hugin-Token'] = tok;
      }
    } catch (e) {}
    return headers;
  }

  function graphSyncHasEndpoint() { return !!graphSyncEndpointFor(collabSyncConf()); }

  function scheduleGraphSync() {
    if (noTeamsMode || graphSyncApplying) return;
    if (!graphSyncHasEndpoint()) return;
    if (!graphSyncState.pendingLocalAt) {
      graphSyncState.pendingLocalAt = new Date().toISOString();
      saveGraphSyncState();
    }
    if (graphSyncTimer) clearTimeout(graphSyncTimer);
    graphSyncTimer = setTimeout(function () {
      graphSyncTimer = null;
      syncGraphWithTeam(true);
    }, 1800);
  }

  function collectGraphSyncLocal() {
    var graph = buildGraphPayload();
    var comments = {};
    nodes.forEach(function (n) {
      var cs = sanitizeNodeComments(n.data && n.data.comments);
      if (cs.length) comments[n.id] = cs;
    });
    var locks = {};
    try {
      var lq = JSON.parse(localStorage.getItem(LOCK_QUEUE_KEY) || '{}') || {};
      Object.keys(lq).forEach(function (id) { if (lq[id]) locks[id] = lq[id]; });
    } catch (e) {}
    nodes.forEach(function (n) {
      if (n.data && n.data.locked && !locks[n.id]) locks[n.id] = { locked: true, lockedBy: n.data.lockedBy || currentCollabName(), at: Date.now(), by: currentCollabName() };
    });
    var shares = [];
    try {
      var arr = JSON.parse(localStorage.getItem(SHARED_KEY) || '[]');
      if (Array.isArray(arr)) shares = arr.slice(0, 12);
    } catch (e2) {}
    var presence = {};
    if (ownPresenceId) {
      var me = null;
      try { if (typeof window.odCollabMe === 'function') me = window.odCollabMe(); } catch (e3) {}
      presence[ownPresenceId] = {
        memberId: ownPresenceId,
        name: (me && me.name) || currentCollabName(),
        color: (me && me.color) || '#0ea5e9',
        nodeId: selectedNodeId || selectedIds()[0] || '',
        at: Date.now()
      };
    }
    return { graph: graph, comments: comments, locks: locks, shares: shares, presence: presence };
  }

  function mergeGraphCommentsFromRemote(remoteComments) {
    var added = 0;
    Object.keys(remoteComments || {}).forEach(function (nodeId) {
      var node = nodes.find(function (n) { return n.id === nodeId; });
      if (!node) return;
      if (!node.data) node.data = {};
      var local = sanitizeNodeComments(node.data.comments);
      var byId = {};
      local.forEach(function (c) { byId[c.id] = c; });
      (Array.isArray(remoteComments[nodeId]) ? remoteComments[nodeId] : []).forEach(function (rc) {
        var clean = sanitizeNodeComments([rc])[0];
        if (!clean) return;
        if (!byId[clean.id]) { local.push(clean); byId[clean.id] = clean; added++; }
        else if (String(clean.at || '') > String(byId[clean.id].at || '')) { byId[clean.id] = clean; }
      });
      node.data.comments = sanitizeNodeComments(Object.keys(byId).map(function (k) { return byId[k]; }));
    });
    if (added) {
      renderNodes();
      if (inspectorNodeId) { var inode = nodes.find(function (n) { return n.id === inspectorNodeId; }); if (inode) renderNodeComments(inode); }
      showToast('Merged ' + added + ' comment' + (added === 1 ? '' : 's') + ' from team', 'info');
    }
    return added;
  }

  function mergeGraphLocksFromRemote(remoteLocks) {
    var changed = 0;
    var lq = {};
    try { lq = JSON.parse(localStorage.getItem(LOCK_QUEUE_KEY) || '{}') || {}; } catch (e) {}
    Object.keys(remoteLocks || {}).forEach(function (nodeId) {
      var rl = remoteLocks[nodeId];
      if (!rl) return;
      var localTs = Number(lq[nodeId] && lq[nodeId].at) || 0;
      if (Number(rl.at || 0) <= localTs) return;
      var node = nodes.find(function (n) { return n.id === nodeId; });
      if (!node) return;
      if (!node.data) node.data = {};
      if (!!node.data.locked !== !!rl.locked || (rl.lockedBy && node.data.lockedBy !== rl.lockedBy)) {
        node.data.locked = !!rl.locked;
        node.data.lockedBy = rl.locked ? String(rl.lockedBy || 'Team member').slice(0, 60) : '';
        changed++;
      }
      if (rl.by && rl.by !== currentCollabName()) showToast((rl.locked ? 'Locked by ' : 'Unlocked by ') + rl.by + ' on ' + nodeDisplayTitle(node), 'info');
    });
    if (changed) {
      renderNodes();
      if (inspectorNodeId) { var inode = nodes.find(function (n) { return n.id === inspectorNodeId; }); if (inode) openInspector(inode.id, true); }
    }
    return changed;
  }

  function mergeGraphPresenceFromRemote(remotePresence) {
    var now = Date.now();
    var map = {};
    Object.keys(remotePresence || {}).forEach(function (k) {
      var p = remotePresence[k];
      if (!p || !p.memberId || p.memberId === ownPresenceId) return;
      if (Number(p.at || 0) && now - Number(p.at) > 30000) return;
      map[p.memberId] = {
        id: p.memberId, name: String(p.name || 'Team member').slice(0, 60),
        color: /^#[0-9a-f]{6}$/i.test(String(p.color || '')) ? p.color : '#0ea5e9',
        nodeId: String(p.nodeId || ''), at: Number(p.at) || now, remote: true
      };
    });
    remoteGraphPresence = map;
    renderNodes();
  }

  function mergeGraphSharesFromRemote(remoteShares) {
    if (!Array.isArray(remoteShares)) return;
    var known = {};
    (graphSyncState.knownShares || []).forEach(function (id) { known[id] = true; });
    var added = false;
    remoteShares.forEach(function (sh) {
      if (!sh || !sh.id) return;
      if (!known[sh.id]) {
        known[sh.id] = true;
        graphSyncState.knownShares.push(String(sh.id));
        added = true;
        if (sh.from && sh.from !== currentCollabName()) showToast(sh.from + ' shared ' + (sh.count || 0) + ' node' + (sh.count === 1 ? '' : 's') + ' with the team', 'info');
      }
    });
    if (added) { graphSyncState.knownShares = graphSyncState.knownShares.slice(-60); saveGraphSyncState(); }
  }

  function mergeGraphPayloads(localPayload, remoteGraph) {
    if (!remoteGraph || !Array.isArray(remoteGraph.nodes)) return localPayload;
    var nodeMap = {}, connMap = {}, groupMap = {}, stickyMap = {};
    (remoteGraph.nodes || []).forEach(function (n) { nodeMap[n.id] = JSON.parse(JSON.stringify(n)); });
    (localPayload.nodes || []).forEach(function (n) { nodeMap[n.id] = JSON.parse(JSON.stringify(n)); });
    function addConn(c) {
      if (!c || !nodeMap[c.fromNode] || !nodeMap[c.toNode]) return;
      var key = c.fromNode + '|' + c.fromPort + '|' + c.toNode + '|' + c.toPort;
      if (!connMap[key]) connMap[key] = { id: c.id || ('conn-' + Object.keys(connMap).length + 1), fromNode: c.fromNode, fromPort: c.fromPort, toNode: c.toNode, toPort: c.toPort };
    }
    (remoteGraph.connections || []).forEach(addConn);
    (localPayload.connections || []).forEach(addConn);
    (remoteGraph.groups || []).forEach(function (g) { if (g && g.id) groupMap[g.id] = g; });
    (localPayload.groups || []).forEach(function (g) { if (g && g.id) groupMap[g.id] = g; });
    (remoteGraph.stickyNotes || []).forEach(function (s) { if (s && s.id) stickyMap[s.id] = s; });
    (localPayload.stickyNotes || []).forEach(function (s) { if (s && s.id) stickyMap[s.id] = s; });
    var merged = {
      v: 1, locked: !!(localPayload.locked || remoteGraph.locked),
      nodes: Object.keys(nodeMap).map(function (k) { return nodeMap[k]; }),
      connections: Object.keys(connMap).map(function (k) { return connMap[k]; }),
      groups: Object.keys(groupMap).map(function (k) { return groupMap[k]; }),
      stickyNotes: Object.keys(stickyMap).map(function (k) { return stickyMap[k]; }),
      view: localPayload.view || remoteGraph.view || { panX: 0, panY: 0, zoom: 1 }
    };
    return merged;
  }

  function applyRemoteGraphToCanvas(remoteGraph, remoteUpdatedAt) {
    if (!remoteGraph || !Array.isArray(remoteGraph.nodes)) return false;
    graphSyncApplying = true;
    try {
      unmountModuleTab();
      setSingleSelection(null);
      closeInspector();
      if (!applyGraphPayload(JSON.parse(JSON.stringify(remoteGraph)), false)) return false;
      graphSyncState.pendingLocalAt = '';
      graphSyncState.lastSyncAt = remoteUpdatedAt || new Date().toISOString();
      saveGraphSyncState();
      history = [];
      historyIndex = -1;
      render();
      recordHistory();
      saveGraph();
      updateHistoryButtons();
      showToast('Graph updated from team sync', 'success');
      announce('Graph updated from team');
      return true;
    } finally {
      graphSyncApplying = false;
    }
  }

  function refreshGraphSyncPanel() {
    var el = graphSyncPanelEl;
    if (!el) return;
    var status = el.querySelector('#nx-gsync-status');
    var conflictBox = el.querySelector('#nx-gsync-conflict');
    if (status) {
      var cfg = collabSyncConf();
      var ep = graphSyncEndpointFor(cfg);
      status.innerHTML = '<div><span>Endpoint</span><strong>' + (ep ? escHtml(ep) : 'Not configured — open Teams &amp; Collaboration → Sync and connect the helper server workspace or custom endpoint') + '</strong></div>' +
        '<div><span>Last sync</span><strong>' + (graphSyncState.lastSyncAt ? escHtml((function () { try { return new Date(graphSyncState.lastSyncAt).toLocaleString(); } catch (e) { return graphSyncState.lastSyncAt; } })()) : 'Never') + '</strong></div>' +
        '<div><span>Local changes</span><strong>' + (graphSyncState.pendingLocalAt ? 'Pending sync' : 'Synced / clean') + '</strong></div>' +
        '<div><span>Role</span><strong>' + escHtml(currentCollabRole()) + (isViewerRole() ? ' (read-only graph)' : '') + '</strong></div>';
    }
    if (conflictBox) {
      if (graphSyncConflict) {
        conflictBox.hidden = false;
        conflictBox.innerHTML = '<strong>Graph conflict detected</strong><span>Remote graph updated ' + escHtml(graphSyncConflict.remoteUpdatedAt || '') + ' while you also had local changes. Choose how to resolve it.</span>' +
          '<div class="nx-template-actions"><button type="button" class="nx-template-btn" data-gsync-resolve="local">Keep local</button><button type="button" class="nx-template-btn" data-gsync-resolve="remote">Use remote</button><button type="button" class="nx-template-btn" data-gsync-resolve="merge">Merge both</button></div>';
      } else { conflictBox.hidden = true; conflictBox.innerHTML = ''; }
    }
  }

  function closeGraphSyncPanel() {
    if (graphSyncPanelEl && graphSyncPanelEl.parentNode) graphSyncPanelEl.parentNode.removeChild(graphSyncPanelEl);
    graphSyncPanelEl = null;
  }

  function openGraphSyncPanel() {
    if (noTeamsMode) { showToast('Teams is off for this session — reload to sign in to a team', 'info'); return; }
    if (graphSyncPanelEl) { refreshGraphSyncPanel(); return; }
    graphSyncPanelEl = document.createElement('div');
    graphSyncPanelEl.className = 'nx-template-overlay nx-graphsync-overlay';
    graphSyncPanelEl.innerHTML =
      '<div class="nx-template-box" role="dialog" aria-modal="true" aria-label="Team graph sync">' +
        '<div class="nx-template-head"><div><div class="nx-template-eyebrow">HUGIN NODES // TEAM SYNC</div><h3>Team graph sync</h3></div><button type="button" class="nx-template-close" aria-label="Close graph sync">×</button></div>' +
        '<div class="nx-template-hint">Syncs the node graph, comments, locks, presence and shared selections with the configured collaboration workspace endpoint or local helper server. Remote graph edits use conflict resolution instead of silently overwriting local work.</div>' +
        '<div id="nx-gsync-status" class="nx-gsync-status"></div>' +
        '<div id="nx-gsync-conflict" class="nx-gsync-conflict" hidden></div>' +
        '<div class="nx-template-actions"><button type="button" class="nx-template-btn" data-gsync-now>Sync graph now</button><button type="button" class="nx-template-btn" data-gsync-collab>Open Teams &amp; Collaboration</button><span class="nx-template-msg" id="nx-gsync-msg">AES envelope supported via collaboration passphrase</span></div>' +
      '</div>';
    document.body.appendChild(graphSyncPanelEl);
    graphSyncPanelEl.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.target === graphSyncPanelEl || e.target.closest('.nx-template-close')) { closeGraphSyncPanel(); return; }
      if (e.target.closest('[data-gsync-now]')) { syncGraphWithTeam(false).then(function (r) { refreshGraphSyncPanel(); if (r && r.ok) showToast('Graph synced with team', 'success'); }); return; }
      if (e.target.closest('[data-gsync-collab]')) { closeGraphSyncPanel(); try { if (typeof window.odCollabOpen === 'function') window.odCollabOpen(); else if (typeof window.odCollabToggle === 'function') window.odCollabToggle(); } catch (e0) {} return; }
      var resolveBtn = e.target.closest('[data-gsync-resolve]');
      if (resolveBtn) { resolveGraphSyncConflict(resolveBtn.getAttribute('data-gsync-resolve')); return; }
    });
    graphSyncPanelEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeGraphSyncPanel(); return; }
      trapFocusIn(graphSyncPanelEl, e);
    });
    refreshGraphSyncPanel();
    setTimeout(function () { var c = graphSyncPanelEl ? graphSyncPanelEl.querySelector('.nx-template-close') : null; if (c) c.focus(); }, 0);
  }

  function postGraphSyncPayload(ep, cfg, payload) {
    return fetch(ep, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, graphSyncHeaders(cfg)), body: JSON.stringify(payload), cache: 'no-store' }).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (json) {
        if (!res.ok) throw new Error((json && json.error) || ('POST HTTP ' + res.status));
        return json || {};
      });
    });
  }

  function syncGraphWithTeam(silent) {
    if (noTeamsMode) return Promise.resolve({ ok: false, error: 'Teams disabled in local mode' });
    if (graphSyncBusy) return Promise.resolve({ ok: false, error: 'Busy' });
    var cfg = collabSyncConf();
    var ep = graphSyncEndpointFor(cfg);
    if (!ep) {
      if (!silent) showToast('No team graph endpoint configured — open Teams & Collaboration → Sync and connect the local helper workspace or a custom endpoint', 'warn');
      return Promise.resolve({ ok: false, error: 'No endpoint' });
    }
    graphSyncBusy = true;
    var local = collectGraphSyncLocal();
    var hasLocalPending = !!graphSyncState.pendingLocalAt || !graphSyncState.lastSyncAt;
    var localUpdatedAt = graphSyncState.pendingLocalAt || new Date().toISOString();
    return fetch(ep, { method: 'GET', headers: graphSyncHeaders(cfg), cache: 'no-store' }).then(function (res) {
      if (res.status === 404) return {};
      if (!res.ok) throw new Error('GET HTTP ' + res.status);
      return res.json();
    }).then(function (remote) {
      remote = remote && typeof remote === 'object' ? remote : {};
      mergeGraphCommentsFromRemote(remote.comments);
      mergeGraphPresenceFromRemote(remote.presence);
      mergeGraphSharesFromRemote(remote.shares);
      var remoteUpdatedAt = String(remote.updatedAt || '');
      var remoteNewer = !!(remote.graph && remoteUpdatedAt && (!graphSyncState.lastSyncAt || remoteUpdatedAt > graphSyncState.lastSyncAt));
      var localChangedSince = !!graphSyncState.pendingLocalAt || !graphSyncState.lastSyncAt;
      if (remoteNewer && localChangedSince) {
        graphSyncConflict = { remoteGraph: remote.graph, remoteUpdatedAt: remoteUpdatedAt, remote: remote, local: local, localUpdatedAt: localUpdatedAt };
        mergeGraphLocksFromRemote(remote.locks);
        graphSyncBusy = false;
        refreshGraphSyncPanel();
        showToast('Graph sync conflict: remote graph changed while you had local edits', 'warn');
        announce('Graph sync conflict detected');
        return { ok: false, conflict: true };
      }
      if (remoteNewer && !localChangedSince) {
        mergeGraphLocksFromRemote(remote.locks);
        var applied = applyRemoteGraphToCanvas(remote.graph, remoteUpdatedAt);
        graphSyncBusy = false;
        refreshGraphSyncPanel();
        return { ok: true, appliedRemote: applied };
      }
      /* Push local graph + metadata */
      var payload = {
        workspaceId: 'hugin-local-workspace', by: currentCollabName(), updatedAt: localUpdatedAt, graphUpdatedAt: localUpdatedAt,
        graph: hasLocalPending || !remote.graph ? local.graph : null,
        comments: local.comments, locks: local.locks, shares: local.shares, presence: local.presence
      };
      return postGraphSyncPayload(ep, cfg, payload).then(function (merged) {
        mergeGraphCommentsFromRemote(merged.comments);
        mergeGraphLocksFromRemote(merged.locks);
        mergeGraphPresenceFromRemote(merged.presence);
        mergeGraphSharesFromRemote(merged.shares);
        graphSyncState.pendingLocalAt = '';
        graphSyncState.lastSyncAt = merged.updatedAt || localUpdatedAt;
        graphSyncState.endpoint = ep;
        saveGraphSyncState();
        try { localStorage.removeItem(LOCK_QUEUE_KEY); } catch (eL) {}
        graphSyncBusy = false;
        if (!silent) { showToast('Graph synced with team (' + nodes.length + ' nodes)', 'success'); announce('Graph synced with team'); }
        refreshGraphSyncPanel();
        return { ok: true, nodes: nodes.length, updatedAt: graphSyncState.lastSyncAt };
      });
    }).catch(function (err) {
      graphSyncBusy = false;
      var msg = String(err && err.message || err);
      if (!silent) showToast('Graph sync failed: ' + msg, 'error');
      refreshGraphSyncPanel();
      return { ok: false, error: msg };
    });
  }

  function resolveGraphSyncConflict(mode) {
    var conflict = graphSyncConflict;
    if (!conflict || !conflict.remote) { showToast('No graph sync conflict to resolve', 'info'); return; }
    if (mode === 'remote') {
      graphSyncConflict = null;
      mergeGraphCommentsFromRemote(conflict.remote.comments);
      mergeGraphLocksFromRemote(conflict.remote.locks);
      mergeGraphPresenceFromRemote(conflict.remote.presence);
      mergeGraphSharesFromRemote(conflict.remote.shares);
      applyRemoteGraphToCanvas(conflict.remoteGraph, conflict.remoteUpdatedAt);
      graphSyncState.pendingLocalAt = '';
      graphSyncState.lastSyncAt = conflict.remoteUpdatedAt;
      saveGraphSyncState();
      refreshGraphSyncPanel();
      showToast('Resolved conflict: remote graph applied', 'success');
      return;
    }
    var graphToSend = mode === 'merge' ? mergeGraphPayloads(conflict.local.graph, conflict.remoteGraph) : conflict.local.graph;
    var now = new Date().toISOString();
    var ep = graphSyncEndpointFor(collabSyncConf());
    var cfg = collabSyncConf();
    var payload = {
      workspaceId: 'hugin-local-workspace', by: currentCollabName(), updatedAt: now, graphUpdatedAt: now, graph: graphToSend,
      comments: conflict.local.comments, locks: conflict.local.locks, shares: conflict.local.shares, presence: conflict.local.presence
    };
    postGraphSyncPayload(ep, cfg, payload).then(function (merged) {
      graphSyncConflict = null;
      if (mode === 'merge') {
        graphSyncApplying = true;
        try {
          applyGraphPayload(JSON.parse(JSON.stringify(graphToSend)), false);
          render(); saveGraph();
        } finally { graphSyncApplying = false; }
      }
      mergeGraphCommentsFromRemote(merged.comments);
      mergeGraphLocksFromRemote(merged.locks);
      mergeGraphPresenceFromRemote(merged.presence);
      graphSyncState.pendingLocalAt = '';
      graphSyncState.lastSyncAt = merged.updatedAt || now;
      saveGraphSyncState();
      try { localStorage.removeItem(LOCK_QUEUE_KEY); } catch (eL) {}
      refreshGraphSyncPanel();
      showToast('Resolved conflict: ' + (mode === 'merge' ? 'merged both graphs' : 'kept local graph'), 'success');
      announce('Graph sync conflict resolved');
    }).catch(function (err) {
      showToast('Could not resolve conflict: ' + String(err && err.message || err), 'error');
    });
  }

  /* ---------- Extension API and local node packages ---------- */
  function defaultExtIcon() {
    return '<path d="M14.7 6.3a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.7-7.7z"/><path d="M6 6l3 3M4 9l3-3"/>';
  }

  function normalizeExtensionDef(raw, pkg) {
    if (!raw || typeof raw !== 'object') return null;
    var id = String(raw.id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
    if (!id) return null;
    var title = String(raw.title || raw.name || 'Custom node').trim().slice(0, 60) || 'Custom node';
    var kinds = ['template', 'constant', 'transform'];
    var kind = kinds.indexOf(raw.kind) >= 0 ? raw.kind : 'template';
    var cfg = raw.config && typeof raw.config === 'object' ? raw.config : {};
    var transform = raw.transform && typeof raw.transform === 'object' ? raw.transform : (cfg.transform && typeof cfg.transform === 'object' ? cfg.transform : null);
    return {
      id: id,
      tab: 'ext:' + id,
      title: title,
      sub: String(raw.sub || raw.description || ('Custom ' + kind + ' node')).slice(0, 140),
      color: /^#[0-9a-f]{6}$/i.test(String(raw.color || '')) ? raw.color : '#0ea5e9',
      group: 'Extensions',
      icon: String(raw.icon || '').slice(0, 600) || '',
      kind: kind,
      template: String(raw.template != null ? raw.template : (cfg.template != null ? cfg.template : '{{input}}')).slice(0, 1000),
      value: String(raw.value != null ? raw.value : (cfg.value != null ? cfg.value : '')).slice(0, 2000),
      transform: transform ? sanitizeNodeTransform('transform-tab', transform) : null,
      packageId: String(raw.packageId || (pkg && pkg.id) || 'local').slice(0, 40),
      packageName: String(raw.packageName || (pkg && pkg.name) || 'Local package').slice(0, 60),
      packageVersion: String(raw.packageVersion || (pkg && pkg.version) || '1.0.0').slice(0, 20),
      author: String(raw.author || (pkg && pkg.author) || 'Local').slice(0, 60)
    };
  }

  function registerExtensionTab(def) {
    if (!def || !def.id) return;
    var tabId = 'ext:' + def.id;
    var icon = def.icon && /^[MmZzLlHhVvCcSsQqTtAa0-9eE.,\-\s<>()"'=:]+$/.test(def.icon) && /^[a-zA-Z]/.test(def.icon.trim()) && def.icon.indexOf('<script') < 0 ? def.icon : defaultExtIcon();
    TABS[tabId] = {
      key: 'ext-' + def.id, color: def.color || '#0ea5e9', group: 'Extensions',
      title: def.title, sub: def.sub, extension: true, extId: def.id,
      icon: icon
    };
    NODE_OPTIONS[tabId] = ['Output'];
    if (EXT_NODE_TABS.indexOf(tabId) < 0) EXT_NODE_TABS.push(tabId);
  }

  function unregisterExtensionTab(id) {
    var tabId = 'ext:' + id;
    delete TABS[tabId];
    delete NODE_OPTIONS[tabId];
    EXT_NODE_TABS = EXT_NODE_TABS.filter(function (t) { return t !== tabId; });
    delete EXT_RUNTIME_REGISTRY[tabId];
  }

  function serializeExtensionDef(def) {
    return {
      id: def.id, title: def.title, sub: def.sub, color: def.color, icon: def.icon, kind: def.kind,
      template: def.template, value: def.value, transform: def.transform,
      packageId: def.packageId, packageName: def.packageName, packageVersion: def.packageVersion, author: def.author
    };
  }

  function loadExtensions() {
    try {
      var raw = localStorage.getItem(EXTENSIONS_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      extensions = Array.isArray(arr) ? arr.map(function (d) { return normalizeExtensionDef(d, null); }).filter(Boolean).slice(0, 60) : [];
    } catch (e) { extensions = []; }
    extensions.forEach(registerExtensionTab);
  }

  function saveExtensions() {
    try { localStorage.setItem(EXTENSIONS_KEY, JSON.stringify(extensions.map(serializeExtensionDef).slice(0, 60))); } catch (e) {}
  }

  function listExtensionPackages() {
    var map = {};
    extensions.forEach(function (d) {
      var pid = d.packageId || 'local';
      if (!map[pid]) map[pid] = { id: pid, name: d.packageName || 'Local package', version: d.packageVersion || '1.0.0', author: d.author || 'Local', nodes: [] };
      map[pid].nodes.push(serializeExtensionDef(d));
    });
    return Object.keys(map).map(function (k) { return map[k]; });
  }

  function importExtensionPackages(doc) {
    var packages = [];
    if (doc && Array.isArray(doc.packages)) packages = doc.packages;
    else if (doc && Array.isArray(doc.nodes)) packages = [doc];
    else if (doc && typeof doc === 'object' && doc.id && (doc.nodes || doc.title)) packages = [{ id: doc.id, name: doc.name || doc.id, version: doc.version || '1.0.0', author: doc.author || 'Local', nodes: Array.isArray(doc.nodes) ? doc.nodes : [doc] }];
    var installed = 0;
    packages.forEach(function (pkg) {
      if (!pkg || typeof pkg !== 'object') return;
      var nodes = Array.isArray(pkg.nodes) ? pkg.nodes : [];
      nodes.forEach(function (raw) {
        var def = normalizeExtensionDef(Object.assign({}, raw, {
          packageId: raw.packageId || pkg.id || 'imported',
          packageName: raw.packageName || pkg.name || 'Imported package',
          packageVersion: raw.packageVersion || pkg.version || '1.0.0',
          author: raw.author || pkg.author || 'Unknown'
        }), pkg);
        if (!def) return;
        var existingIdx = extensions.findIndex(function (x) { return x.id === def.id; });
        if (existingIdx >= 0) extensions[existingIdx] = def;
        else extensions.push(def);
        registerExtensionTab(def);
        installed++;
      });
    });
    extensions = extensions.slice(0, 60);
    saveExtensions();
    return installed;
  }

  function exportExtensionPackages() {
    return { app: 'Hugin Nodes Extension', version: 1, exportedAt: new Date().toISOString(), packages: listExtensionPackages() };
  }

  function registerNodeType(def) {
    if (!def || typeof def !== 'object') return null;
    var normalized = normalizeExtensionDef(def, null);
    if (!normalized) { showToast('Extension node needs an id and title', 'warn'); return null; }
    if (typeof def.run === 'function') EXT_RUNTIME_REGISTRY['ext:' + normalized.id] = def.run;
    var idx = extensions.findIndex(function (x) { return x.id === normalized.id; });
    if (idx >= 0) extensions[idx] = normalized; else extensions.push(normalized);
    registerExtensionTab(normalized);
    saveExtensions();
    if (extensionManagerEl) renderExtensionManager();
    return { id: normalized.id, tab: 'ext:' + normalized.id };
  }

  function unregisterNodeType(id) {
    var tabId = 'ext:' + id;
    var used = nodes.filter(function (n) { return n.tab === tabId; }).length;
    if (used) { showToast('Cannot remove extension while ' + used + ' node' + (used === 1 ? '' : 's') + ' on the canvas use it', 'warn'); return false; }
    extensions = extensions.filter(function (x) { return x.id !== id; });
    unregisterExtensionTab(id);
    saveExtensions();
    if (extensionManagerEl) renderExtensionManager();
    return true;
  }

  function evaluateExtensionNode(node, suppliedInputs) {
    var def = extensions.filter(function (x) { return x.tab === node.tab; })[0];
    var vals = logicInputValues(node, suppliedInputs);
    var manual = node.data && node.data.input != null ? String(node.data.input) : '';
    var input = suppliedInputs !== undefined ? (vals[0] || '') : (manual !== '' ? manual : (vals[0] || ''));
    var runtime = EXT_RUNTIME_REGISTRY[node.tab];
    if (typeof runtime === 'function') {
      try {
        var ctx = { nodeId: node.id, node: node, input: input, values: vals, jsonPath: extractJsonPathValue, transform: evaluateTransformNode };
        return Promise.resolve(runtime(input, ctx)).then(function (result) {
          var out = result && typeof result === 'object' && result.output !== undefined ? result.output : result;
          return { status: 'complete', output: out == null ? '' : (typeof out === 'object' ? JSON.stringify(out) : String(out)), label: 'Extension complete', detail: 'Runtime extension callback' };
        }).catch(function (err) { return { status: 'error', output: '', label: 'Error', detail: String(err && err.message || err) }; });
      } catch (err2) { return Promise.resolve({ status: 'error', output: '', label: 'Error', detail: String(err2 && err2.message || err2) }); }
    }
    if (!def) return Promise.resolve({ status: 'error', output: '', label: 'Error', detail: 'Extension definition not installed' });
    if (def.kind === 'constant') return Promise.resolve({ status: 'complete', output: def.value || '', label: 'Constant output', detail: def.packageName + ' v' + def.packageVersion });
    if (def.kind === 'template') return Promise.resolve({ status: 'complete', output: transformApplyTemplate(def.template || '{{input}}', input), label: 'Template output', detail: def.packageName + ' v' + def.packageVersion });
    if (def.kind === 'transform') {
      if (!input && vals.length === 0) return Promise.resolve({ status: 'needs-input', output: '', label: 'Needs input', detail: 'Extension transform node requires pipeline input.' });
      var fake = { tab: 'transform-tab', data: { transform: def.transform || defaultTransformConfig(), input: input } };
      var res = evaluateTransformNode(fake, [input]);
      res.detail = (res.detail ? res.detail + ' · ' : '') + def.packageName + ' v' + def.packageVersion;
      return Promise.resolve(res);
    }
    return Promise.resolve({ status: 'complete', output: input, label: 'Extension', detail: def.packageName });
  }

  function renderExtensionPanel(node, host) {
    if (!host || !node) return;
    var def = extensions.filter(function (x) { return x.tab === node.tab; })[0];
    if (!def) {
      host.innerHTML = '<div class="nx-subflow-missing"><strong>Missing extension node type</strong><span>Install the node package that provides ' + escHtml(node.tab) + '.</span><button type="button" class="nx-btn nx-btn-sm" data-ext-open-manager>Open extension manager</button></div>';
      return;
    }
    host.innerHTML = '<div class="nx-ext-panel">' +
      '<div class="nx-subflow-panel-head"><span class="nx-subflow-panel-badge" style="--sub-color:' + escHtml(def.color) + '">EXTENSION</span>' +
      '<div><strong>' + escHtml(def.title) + '</strong><span>' + escHtml(def.packageName + ' v' + def.packageVersion + ' · ' + def.author) + '</span></div></div>' +
      '<div class="nx-logic-note">' + escHtml(def.sub) + '</div>' +
      '<div class="nx-ext-kv"><span>Node id</span><code>' + escHtml(def.id) + '</code><span>Kind</span><strong>' + escHtml(EXT_RUNTIME_REGISTRY[node.tab] ? 'runtime callback' : def.kind) + '</strong></div>' +
      (def.kind === 'template' && !EXT_RUNTIME_REGISTRY[node.tab] ? '<div class="nx-inspector-field"><label class="nx-inspector-field-label">Template</label><code class="nx-ext-code">' + escHtml(def.template) + '</code></div>' : '') +
      (def.kind === 'constant' && !EXT_RUNTIME_REGISTRY[node.tab] ? '<div class="nx-inspector-field"><label class="nx-inspector-field-label">Constant value</label><input class="nx-inspector-field-input" readonly value="' + escHtml(def.value) + '"></div>' : '') +
      (def.transform && !EXT_RUNTIME_REGISTRY[node.tab] ? '<div class="nx-inspector-field"><label class="nx-inspector-field-label">Transform operation</label><code class="nx-ext-code">' + escHtml(opLabelForTransform(def.transform.op)) + (def.transform.op === 'json-field' ? ' · ' + def.transform.path : (def.transform.pattern ? ' · /' + def.transform.pattern + '/' + def.transform.flags : '')) + '</code></div>' : '') +
      '<div class="nx-template-actions"><button type="button" class="nx-template-btn" data-ext-open-manager>Manage extensions &amp; packages</button></div>' +
    '</div>';
  }

  function closeExtensionManager() {
    if (extensionManagerEl && extensionManagerEl.parentNode) extensionManagerEl.parentNode.removeChild(extensionManagerEl);
    extensionManagerEl = null;
    var rf = lastFocusBeforeExtensionManager; lastFocusBeforeExtensionManager = null;
    if (rf && rf.focus && rf.isConnected) { try { rf.focus({ preventScroll: true }); } catch (e) {} }
  }

  function renderExtensionManager() {
    if (!extensionManagerEl) return;
    var list = extensionManagerEl.querySelector('#nx-ext-list');
    if (!list) return;
    if (!extensions.length) { list.innerHTML = '<div class="nx-template-empty">No extension node types installed. Import a node package JSON or install the built-in example package.</div>'; return; }
    list.innerHTML = extensions.map(function (def) {
      var used = nodes.filter(function (n) { return n.tab === def.tab; }).length;
      return '<div class="nx-ext-row"><span class="nx-gs-dot" style="--gs-color:' + escHtml(def.color) + '"></span>' +
        '<div class="nx-ext-copy"><strong>' + escHtml(def.title) + ' <em>' + escHtml(def.packageName + ' v' + def.packageVersion) + '</em></strong>' +
        '<span>' + escHtml(def.sub) + '</span><small>' + escHtml(def.id) + ' · ' + escHtml(EXT_RUNTIME_REGISTRY[def.tab] ? 'runtime' : def.kind) + (used ? ' · ' + used + ' node(s) in use' : '') + '</small></div>' +
        '<div class="nx-ext-actions"><button type="button" class="nx-template-btn" data-ext-add="' + escHtml(def.tab) + '">Add node</button>' +
        '<button type="button" class="nx-template-del" data-ext-delete="' + escHtml(def.id) + '" title="Remove extension" aria-label="Remove extension">' + nxMenuIcon('delete') + '</button></div></div>';
    }).join('');
  }

  function installExampleExtension() {
    var pkg = {
      id: 'hugin-example-pack', name: 'Hugin Example Pack', version: '1.0.0', author: 'Hugin',
      nodes: [
        { id: 'ext-domain-from-url', title: 'Domain from URL', sub: 'Extract hostname from a URL using a regex transform', color: '#0ea5e9', kind: 'transform', transform: { op: 'regex-extract', pattern: 'https?://([^/]+)', flags: '', group: '1' } },
        { id: 'ext-json-email', title: 'Extract JSON email', sub: 'Read the email field from a JSON object', color: '#22c55e', kind: 'transform', transform: { op: 'json-field', path: '$.email' } },
        { id: 'ext-report-line', title: 'Report line', sub: 'Format input as a report line with a template', color: '#6366f1', kind: 'template', template: 'REPORT: {{input}} ({{input.length}} chars)' }
      ]
    };
    var n = importExtensionPackages({ packages: [pkg] });
    showToast('Installed example extension package (' + n + ' node types)', 'success');
    renderExtensionManager();
  }

  function openExtensionManager() {
    if (extensionManagerEl) { renderExtensionManager(); return; }
    lastFocusBeforeExtensionManager = document.activeElement;
    extensionManagerEl = document.createElement('div');
    extensionManagerEl.className = 'nx-template-overlay nx-ext-overlay';
    extensionManagerEl.innerHTML =
      '<div class="nx-template-box" role="dialog" aria-modal="true" aria-label="Extensions and node packages">' +
        '<div class="nx-template-head"><div><div class="nx-template-eyebrow">HUGIN NODES // EXTENSIONS</div><h3>Extensions &amp; node packages</h3></div><button type="button" class="nx-template-close" aria-label="Close extension manager">×</button></div>' +
        '<div class="nx-template-hint">Local declarative node packages plus a JavaScript API. Call <code>window.HuginNodes.registerNodeType({ id, title, run(input, ctx) })</code> for in-session runtime nodes or import a JSON package with template, constant and transform node types. Nothing is uploaded.</div>' +
        '<div id="nx-ext-list" class="nx-ext-list"></div>' +
        '<div class="nx-template-actions"><button type="button" class="nx-template-btn" data-ext-example>Install example pack</button><button type="button" class="nx-template-btn" data-ext-export>Export packages JSON</button><button type="button" class="nx-template-btn" data-ext-import>Import package JSON</button><input type="file" id="nx-ext-file" accept=".json,application/json" hidden><span id="nx-ext-msg" class="nx-template-msg">' + extensions.length + ' node type' + (extensions.length === 1 ? '' : 's') + ' · local only</span></div>' +
      '</div>';
    document.body.appendChild(extensionManagerEl);
    extensionManagerEl.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.target === extensionManagerEl || e.target.closest('.nx-template-close')) { closeExtensionManager(); return; }
      if (e.target.closest('[data-ext-example]')) { installExampleExtension(); return; }
      if (e.target.closest('[data-ext-export]')) {
        try {
          var doc = exportExtensionPackages();
          if (privacy.redact) doc = redactDeep(doc);
          var blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/octet-stream' });
          var url = URL.createObjectURL(blob); var a = document.createElement('a');
          a.href = url; a.download = 'hugin-node-extension-pack-' + new Date().toISOString().slice(0, 10) + '.json';
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e1) {} }, 1000);
          showToast('Extension packages exported', 'success');
        } catch (e2) { showToast('Could not export packages', 'error'); }
        return;
      }
      if (e.target.closest('[data-ext-import]')) { var fi = extensionManagerEl.querySelector('#nx-ext-file'); if (fi) fi.click(); return; }
      var add = e.target.closest('[data-ext-add]');
      if (add) {
        var tab = add.getAttribute('data-ext-add');
        closeExtensionManager();
        addModuleSmart(tab);
        return;
      }
      var del = e.target.closest('[data-ext-delete]');
      if (del) {
        if (unregisterNodeType(del.getAttribute('data-ext-delete'))) { renderExtensionManager(); showToast('Extension node type removed', 'info'); }
      }
    });
    var fileInput = extensionManagerEl.querySelector('#nx-ext-file');
    if (fileInput) fileInput.addEventListener('change', function () {
      var f = fileInput.files && fileInput.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var doc = JSON.parse(rd.result);
          var n = importExtensionPackages(doc);
          if (!n) { showToast('No valid extension nodes found', 'error'); }
          else { renderExtensionManager(); showToast('Imported ' + n + ' extension node type' + (n === 1 ? '' : 's'), 'success'); }
        } catch (er) { showToast('Invalid extension package JSON', 'error'); }
        fileInput.value = '';
      };
      rd.readAsText(f);
    });
    extensionManagerEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeExtensionManager(); return; }
      trapFocusIn(extensionManagerEl, e);
    });
    renderExtensionManager();
    setTimeout(function () { var c = extensionManagerEl ? extensionManagerEl.querySelector('.nx-template-close') : null; if (c) c.focus(); }, 0);
  }

  try {
    window.HuginNodes = window.HuginNodes || {};
    window.HuginNodes.registerNodeType = registerNodeType;
    window.HuginNodes.unregisterNodeType = unregisterNodeType;
    window.HuginNodes.listNodeTypes = function () { return extensions.map(serializeExtensionDef); };
    window.HuginNodes.exportPackages = exportExtensionPackages;
    window.HuginNodes.importPackages = importExtensionPackages;
    window.HuginNodes.openManager = openExtensionManager;
    window.HuginNodes.getContext = function () { return { nodes: nodes, connections: connections, addNode: addNode, render: render }; };
  } catch (eApi) {}

  /* ---------- Global search across nodes, desktops, cases, notes, templates ---------- */
  function closeGlobalSearch() {
    if (globalSearchEl && globalSearchEl.parentNode) globalSearchEl.parentNode.removeChild(globalSearchEl);
    globalSearchEl = null;
    var rf = lastFocusBeforeGlobalSearch; lastFocusBeforeGlobalSearch = null;
    if (rf && rf.focus && rf.isConnected) { try { rf.focus({ preventScroll: true }); } catch (e) {} }
  }

  function collectGlobalSearchResults(query, filter) {
    var tokens = String(query || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    var items = [];
    function add(type, group, title, sub, hay, action, color) {
      if (filter && filter !== 'all' && filter !== type) return;
      var h = String(hay || title || '').toLowerCase();
      if (!tokens.length) return;
      var score = 0;
      for (var i = 0; i < tokens.length; i++) {
        var idx = h.indexOf(tokens[i]);
        if (idx < 0) return;
        if (idx === 0) score += 1;
        else if (idx < 20) score += 2;
        else score += 4;
      }
      items.push({ type: type, group: group, title: title, sub: sub, score: score + (title.toLowerCase().indexOf(tokens[0]) === 0 ? -1 : 0), action: action, color: color || '#0ea5e9' });
    }
    /* current graph nodes */
    nodes.forEach(function (n) {
      var title = nodeDisplayTitle(n);
      var tags = sanitizeNodeTags(n.data && n.data.tags).join(' ');
      var comments = sanitizeNodeComments(n.data && n.data.comments).map(function (c) { return c.author + ' ' + c.text; }).join(' ');
      var note = sanitizeNodeNote(n.data && n.data.note);
      var inp = n.data && n.data.input != null ? String(n.data.input) : '';
      var out = n.data && n.data.output != null ? String(n.data.output) : '';
      var hay = [title, TABS[n.tab] ? TABS[n.tab].title : n.tab, tags, note, comments, inp, out].join(' ');
      add('nodes', 'Current graph', title, (TABS[n.tab] ? TABS[n.tab].title : n.tab) + (note ? ' · note' : '') + (tags ? ' · #' + tags.split(' ').join(' #') : ''), hay, function () {
        closeGlobalSearch();
        setSingleSelection(n.id); render(); centerNode(n.id); openInspector(n.id, true);
      }, (TABS[n.tab] && TABS[n.tab].color) || '#0ea5e9');
    });
    /* other desktops */
    saveGraph();
    desktops.forEach(function (d) {
      if (d.id === activeDesktopId || !d.graph || !Array.isArray(d.graph.nodes)) return;
      d.graph.nodes.forEach(function (n) {
        if (!TABS[n.tab]) return;
        var title = nodeDisplayTitle({ tab: n.tab, data: n.data || {}, tool: n.data && n.data.tool, toolTitle: n.data && n.data.toolTitle });
        var tags = sanitizeNodeTags(n.data && n.data.tags).join(' ');
        var note = sanitizeNodeNote(n.data && n.data.note);
        var hay = [title, d.name, TABS[n.tab].title, tags, note, n.data && n.data.input, n.data && n.data.output].join(' ');
        add('nodes', 'Desktop: ' + (d.name || 'Desktop'), title, (TABS[n.tab] ? TABS[n.tab].title : n.tab) + ' · ' + (d.name || 'Desktop'), hay, function () {
          closeGlobalSearch();
          switchDesktop(d.id);
          setTimeout(function () {
            if (nodes.some(function (x) { return x.id === n.id; })) { setSingleSelection(n.id); render(); centerNode(n.id); openInspector(n.id, true); }
          }, 380);
        }, (TABS[n.tab] && TABS[n.tab].color) || '#0ea5e9');
      });
    });
    /* checkpoints */
    checkpoints.forEach(function (cp) {
      var hay = [cp.name, cp.enc ? 'encrypted checkpoint' : ''];
      if (cp.graph && Array.isArray(cp.graph.nodes)) cp.graph.nodes.forEach(function (n) { hay.push(nodeDisplayTitle({ tab: n.tab, data: n.data || {} }), TABS[n.tab] ? TABS[n.tab].title : n.tab, sanitizeNodeNote(n.data && n.data.note)); });
      add('checkpoints', 'Checkpoints', cp.name, (cp.enc ? 'Encrypted' : ((cp.graph && cp.graph.nodes ? cp.graph.nodes.length : cp.nodeCount || 0) + ' nodes')), hay.join(' '), function () {
        closeGlobalSearch(); openCheckpointDialog();
      }, '#d97706');
    });
    /* subflows */
    subflows.forEach(function (sf) {
      var hay = [sf.name, 'subworkflow'].concat((sf.nodes || []).map(function (n) { return nodeDisplayTitle({ tab: n.tab, data: n.data || {} }) + ' ' + (TABS[n.tab] ? TABS[n.tab].title : n.tab); })).join(' ');
      add('templates', 'Subworkflows', sf.name, 'v' + sf.version + ' · ' + sf.nodes.length + ' nodes', hay, function () {
        closeGlobalSearch(); openSubflowGraphDialog(sf.id);
      }, '#7c3aed');
    });
    /* workflow templates */
    customTemplates.forEach(function (tpl) {
      var hay = [tpl.name, 'template'].concat((tpl.nodes || []).map(function (n) { return TABS[n.tab] ? TABS[n.tab].title : n.tab; })).join(' ');
      add('templates', 'Templates', tpl.name, 'Custom · ' + tpl.nodes.length + ' nodes', hay, function () {
        closeGlobalSearch(); instantiateCustomTemplate(tpl);
      }, '#0d9488');
    });
    /* presets */
    variants.forEach(function (v) {
      add('templates', 'Node presets', v.name, (TABS[v.tab] ? TABS[v.tab].title : v.tab) + ' · preset', [v.name, v.label, v.note, v.input, v.tags].join(' '), function () {
        closeGlobalSearch(); applyNodeVariant(v);
      }, '#0ea5e9');
    });
    /* periphery facts & people */
    (periphery.facts || []).forEach(function (f) {
      add('notes', 'Facts', f.text, f.category || 'Fact', [f.text, f.category].join(' '), function () {
        closeGlobalSearch(); openFactsFocus('facts');
      }, '#d97706');
    });
    (periphery.people || []).forEach(function (p) {
      add('notes', 'Interesting people', p.name, p.note || 'Person', [p.name, p.note].join(' '), function () {
        closeGlobalSearch(); openFactsFocus('people');
      }, '#ec4899');
    });
    /* cases */
    (typeof getCaseListForCommon === 'function' ? getCaseListForCommon() : []).forEach(function (c) {
      var hay = [c.title, c.summary, c.status, c.tags, c.notes].join(' ');
      add('cases', 'Cases', c.title, (c.status || 'case') + (c.tags ? ' · ' + c.tags : ''), hay, function () {
        closeGlobalSearch(); openCaseInWorkspace(c.id, c.title);
      }, '#eab308');
    });
    /* runs */
    workflowRuns.forEach(function (r) {
      var hay = r.at + ' ' + (r.order || []).join(' ');
      add('runs', 'Workflow runs', (r.order || []).join(' → ') || r.id, new Date(r.at).toLocaleString() + ' · ' + r.durationMs + ' ms', hay, function () {
        closeGlobalSearch(); runTimelineSelectedId = r.id; openRunTimelinePanel();
      }, '#64748b');
    });
    items.sort(function (a, b) { return a.score - b.score || a.title.localeCompare(b.title); });
    return items.slice(0, 120);
  }

  function openGlobalSearch(initialQuery) {
    closeGlobalSearch();
    lastFocusBeforeGlobalSearch = document.activeElement;
    globalSearchEl = document.createElement('div');
    globalSearchEl.className = 'nx-cmd-overlay nx-global-search-overlay';
    globalSearchEl.innerHTML =
      '<div class="nx-cmd-box nx-global-search-box" role="dialog" aria-modal="true" aria-label="Global search">' +
        '<div class="nx-cmd-head"><span class="nx-cmd-ic" aria-hidden="true">⌕</span><input type="text" class="nx-cmd-input nx-global-search-input" placeholder="Search nodes, desktops, notes, comments, cases, checkpoints, templates and runs…" aria-label="Global search" autocomplete="off"></div>' +
        '<div class="nx-gs-filters" role="group" aria-label="Global search categories">' +
          [['all', 'All'], ['nodes', 'Nodes'], ['cases', 'Cases'], ['notes', 'Notes & facts'], ['templates', 'Templates'], ['checkpoints', 'Checkpoints'], ['runs', 'Runs']].map(function (x) { return '<button type="button" class="nx-gs-filter' + (x[0] === 'all' ? ' active' : '') + '" data-gs-filter="' + x[0] + '">' + x[1] + '</button>'; }).join('') +
        '</div>' +
        '<div class="nx-cmd-list nx-gs-list" role="listbox"></div>' +
        '<div class="nx-gs-foot">Global local search · Ctrl+Alt+F · Enter opens result · Esc closes</div>' +
      '</div>';
    document.body.appendChild(globalSearchEl);
    var input = globalSearchEl.querySelector('.nx-global-search-input');
    var list = globalSearchEl.querySelector('.nx-gs-list');
    var filter = 'all';
    var shown = [];
    var active = 0;
    function render() {
      shown = collectGlobalSearchResults(input.value, filter);
      active = Math.max(0, Math.min(active, shown.length - 1));
      if (!input.value.trim()) {
        list.innerHTML = '<div class="nx-cmd-empty">Type to search across the current graph, other desktops, notes, comments, facts, people, cases, checkpoints, templates, subflows, presets and run history.</div>';
        return;
      }
      if (!shown.length) { list.innerHTML = '<div class="nx-cmd-empty">No matches for “' + escHtml(input.value.trim()) + '” — try another term or category.</div>'; return; }
      list.innerHTML = shown.map(function (it, i) {
        return '<button type="button" class="nx-cmd-item nx-gs-item' + (i === active ? ' active' : '') + '" data-gs-index="' + i + '" role="option">' +
          '<span class="nx-gs-dot" style="--gs-color:' + escHtml(it.color) + '"></span>' +
          '<span class="nx-cmd-copy"><span class="nx-cmd-label">' + escHtml(it.title) + '</span><span class="nx-cmd-sub">' + escHtml(it.group + ' · ' + it.sub) + '</span></span>' +
          '<span class="nx-gs-type">' + escHtml(it.type) + '</span></button>';
      }).join('');
      var activeEl = list.querySelector('.nx-cmd-item.active');
      if (activeEl && activeEl.scrollIntoView) activeEl.scrollIntoView({ block: 'nearest' });
    }
    function run(index) {
      var it = shown[index];
      if (it && it.action) it.action();
    }
    input.addEventListener('input', function () { active = 0; render(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(shown.length - 1, active + 1); render(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(0, active - 1); render(); }
      else if (e.key === 'Enter') { e.preventDefault(); run(active); }
    });
    globalSearchEl.querySelectorAll('.nx-gs-filter').forEach(function (btn) {
      btn.addEventListener('click', function () {
        filter = btn.getAttribute('data-gs-filter') || 'all';
        globalSearchEl.querySelectorAll('.nx-gs-filter').forEach(function (b) { b.classList.toggle('active', b === btn); });
        active = 0; render(); input.focus();
      });
    });
    list.addEventListener('click', function (e) {
      var item = e.target.closest('[data-gs-index]');
      if (!item) return;
      run(parseInt(item.getAttribute('data-gs-index'), 10));
    });
    globalSearchEl.addEventListener('mousedown', function (e) { if (e.target === globalSearchEl) closeGlobalSearch(); });
    globalSearchEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeGlobalSearch(); return; }
      trapFocusIn(globalSearchEl, e);
    });
    if (initialQuery) input.value = initialQuery;
    render();
    setTimeout(function () { input.focus(); try { input.select(); } catch (e) {} }, 0);
  }

  /* ---------- Rolling local backups and restore ---------- */
  var BACKUP_KEYS = [GRAPH_KEY, DESKTOPS_KEY, PROFILES_KEY, FAVORITES_KEY, PERIPHERY_KEY, TEMPLATES_KEY, CHECKPOINTS_KEY, SUBFLOWS_KEY, VARIANTS_KEY, WORKFLOW_RUNS_KEY, PRIVACY_KEY, COMMON_KEY, PINNED_CMD_KEY, RECENT_CMD_KEY];

  function listLocalBackups() {
    try {
      var arr = JSON.parse(localStorage.getItem(BACKUPS_KEY) || '[]');
      return Array.isArray(arr) ? arr.filter(function (b) { return b && b.id && b.data; }) : [];
    } catch (e) { return []; }
  }

  function pruneBackups(arr, max) {
    return arr.sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); }).slice(0, max || 6);
  }

  function createLocalBackup(name, silent) {
    try {
      saveGraph();
      var data = {};
      var bytes = 0;
      BACKUP_KEYS.forEach(function (k) {
        try {
          var v = localStorage.getItem(k);
          if (v != null) { data[k] = v; bytes += v.length; }
        } catch (e0) {}
      });
      if (!data[GRAPH_KEY]) { if (!silent) showToast('No graph data to back up yet', 'warn'); return null; }
      var backup = {
        id: 'bak_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
        name: String(name || 'Automatic backup').slice(0, 60),
        at: new Date().toISOString(),
        size: bytes,
        nodes: nodes.length,
        data: data
      };
      var arr = listLocalBackups();
      arr.unshift(backup);
      var maxKeep = 6;
      for (var attempt = 0; attempt < 8; attempt++) {
        arr = pruneBackups(arr, maxKeep);
        try {
          localStorage.setItem(BACKUPS_KEY, JSON.stringify(arr));
          lastBackupAt = Date.now();
          try { localStorage.setItem('hugin_nodes_last_backup_at', String(lastBackupAt)); } catch (eT) {}
          if (!silent) { showToast('Backup created: ' + backup.name, 'success'); announce('Local backup created'); }
          if (backupPanelEl) renderBackupPanel();
          return backup;
        } catch (quotaErr) {
          if (arr.length <= 1) { if (!silent) showToast('Local storage is full; could not save backup', 'error'); return null; }
          maxKeep = Math.max(1, arr.length - 1);
        }
      }
    } catch (e) { if (!silent) showToast('Could not create backup', 'error'); }
    return null;
  }

  function restoreLocalBackup(id) {
    var backup = listLocalBackups().filter(function (b) { return b.id === id; })[0];
    if (!backup) { showToast('Backup not found', 'error'); return false; }
    if (isViewerRole()) { showToast('Read-only Viewer role cannot restore backups', 'warn'); return false; }
    try {
      if (!backup.data[GRAPH_KEY]) throw new Error('empty');
      Object.keys(backup.data).forEach(function (k) {
        if (BACKUP_KEYS.indexOf(k) >= 0) localStorage.setItem(k, backup.data[k]);
      });
      try { sessionStorage.setItem('hugin_nodes_restore_msg_v1', 'Restored backup from ' + new Date(backup.at).toLocaleString()); } catch (e0) {}
      window.location.reload();
      return true;
    } catch (e) { showToast('Could not restore backup', 'error'); return false; }
  }

  function deleteLocalBackup(id) {
    var arr = listLocalBackups().filter(function (b) { return b.id !== id; });
    try { localStorage.setItem(BACKUPS_KEY, JSON.stringify(arr)); } catch (e) {}
    if (backupPanelEl) renderBackupPanel();
    showToast('Backup deleted', 'info');
  }

  function closeBackupPanel() {
    if (backupPanelEl && backupPanelEl.parentNode) backupPanelEl.parentNode.removeChild(backupPanelEl);
    backupPanelEl = null;
  }

  function renderBackupPanel() {
    if (!backupPanelEl) return;
    var list = backupPanelEl.querySelector('#nx-backup-list');
    if (!list) return;
    var backups = listLocalBackups();
    if (!backups.length) { list.innerHTML = '<div class="nx-template-empty">No local backups yet. Create one now or let rolling automatic backups run every few minutes.</div>'; return; }
    list.innerHTML = backups.map(function (b) {
      var t = b.at; try { t = new Date(b.at).toLocaleString(); } catch (e) {}
      return '<div class="nx-backup-row"><div class="nx-backup-copy"><strong>' + escHtml(b.name || 'Backup') + '</strong><span>' + escHtml(t) + ' · ' + (b.nodes || 0) + ' nodes · ' + Math.round((b.size || 0) / 1024) + ' KB</span></div>' +
        '<div class="nx-backup-actions"><button type="button" class="nx-template-btn" data-backup-restore="' + escHtml(b.id) + '">Restore</button><button type="button" class="nx-template-del" data-backup-delete="' + escHtml(b.id) + '" title="Delete backup" aria-label="Delete backup">' + nxMenuIcon('delete') + '</button></div></div>';
    }).join('');
  }

  function openBackupPanel() {
    if (backupPanelEl) { renderBackupPanel(); return; }
    backupPanelEl = document.createElement('div');
    backupPanelEl.className = 'nx-template-overlay nx-backup-overlay';
    backupPanelEl.innerHTML =
      '<div class="nx-template-box" role="dialog" aria-modal="true" aria-label="Backups and restore">' +
        '<div class="nx-template-head"><div><div class="nx-template-eyebrow">HUGIN NODES // BACKUP</div><h3>Backup &amp; restore</h3></div><button type="button" class="nx-template-close" aria-label="Close backups">×</button></div>' +
        '<div class="nx-template-hint">Rolling local backups snapshot the workspace, desktops, profiles, facts, templates, checkpoints, subflows, presets and run history in this browser. Automatic backups run periodically while the app is open and before destructive restores.</div>' +
        '<div class="nx-template-save-row"><input type="text" id="nx-backup-name" class="nx-template-input" placeholder="Backup label (optional)…" maxlength="60" autocomplete="off" aria-label="Backup label"><button type="button" class="nx-template-save" data-backup-create>Create backup now</button></div>' +
        '<div id="nx-backup-list" class="nx-backup-list"></div>' +
        '<div class="nx-template-actions"><button type="button" class="nx-template-btn" data-backup-restore-latest>Restore latest backup</button><span class="nx-template-msg" id="nx-backup-msg">Up to 6 rolling backups · local only</span></div>' +
      '</div>';
    document.body.appendChild(backupPanelEl);
    backupPanelEl.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.target === backupPanelEl || e.target.closest('.nx-template-close')) { closeBackupPanel(); return; }
      if (e.target.closest('[data-backup-create]')) {
        var ni = backupPanelEl.querySelector('#nx-backup-name');
        createLocalBackup(ni && ni.value.trim() || 'Manual backup', false);
        if (ni) ni.value = '';
        return;
      }
      if (e.target.closest('[data-backup-restore-latest]')) {
        var arr = listLocalBackups();
        if (!arr.length) { showToast('No backups to restore', 'info'); return; }
        restoreLocalBackup(arr[0].id);
        return;
      }
      var rs = e.target.closest('[data-backup-restore]');
      if (rs) { restoreLocalBackup(rs.getAttribute('data-backup-restore')); return; }
      var del = e.target.closest('[data-backup-delete]');
      if (del) { deleteLocalBackup(del.getAttribute('data-backup-delete')); return; }
    });
    backupPanelEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeBackupPanel(); return; }
      trapFocusIn(backupPanelEl, e);
    });
    renderBackupPanel();
    setTimeout(function () { var c = backupPanelEl ? backupPanelEl.querySelector('.nx-template-close') : null; if (c) c.focus(); }, 0);
  }

  function startBackupScheduler() {
    try { lastBackupAt = Number(localStorage.getItem('hugin_nodes_last_backup_at') || 0) || 0; } catch (e) { lastBackupAt = 0; }
    if (backupTimer) clearInterval(backupTimer);
    backupTimer = setInterval(function () {
      if (document.visibilityState === 'hidden') return;
      if (Date.now() - lastBackupAt >= 5 * 60 * 1000) createLocalBackup('Automatic backup', true);
    }, 60 * 1000);
    setTimeout(function () {
      if (Date.now() - lastBackupAt >= 5 * 60 * 1000) createLocalBackup('Automatic backup', true);
    }, 3000);
  }

  /* ---------- Privacy, redaction and local AES-GCM encryption ---------- */
  function loadPrivacy() {
    var defs = { redact: false, maskEmails: true, maskPhones: true, maskIps: true, maskSecrets: true, customPatterns: [], encryptCheckpoints: false, passphrase: '' };
    try {
      var raw = localStorage.getItem(PRIVACY_KEY);
      var p = raw ? JSON.parse(raw) : null;
      if (p && typeof p === 'object') {
        privacy.redact = !!p.redact;
        privacy.maskEmails = p.maskEmails !== false;
        privacy.maskPhones = p.maskPhones !== false;
        privacy.maskIps = p.maskIps !== false;
        privacy.maskSecrets = p.maskSecrets !== false;
        privacy.customPatterns = Array.isArray(p.customPatterns) ? p.customPatterns.slice(0, 12).map(function (x) { return String(x).slice(0, 300); }) : [];
        privacy.encryptCheckpoints = !!p.encryptCheckpoints;
      }
      var pass = '';
      try { pass = sessionStorage.getItem('hugin_nodes_privacy_pass_v1') || ''; } catch (e0) {}
      privacy.passphrase = pass || privacy.passphrase || '';
    } catch (e) { privacy = defs; }
  }

  function savePrivacy() {
    try {
      localStorage.setItem(PRIVACY_KEY, JSON.stringify({
        redact: !!privacy.redact, maskEmails: !!privacy.maskEmails, maskPhones: !!privacy.maskPhones,
        maskIps: !!privacy.maskIps, maskSecrets: !!privacy.maskSecrets,
        customPatterns: privacy.customPatterns || [], encryptCheckpoints: !!privacy.encryptCheckpoints
      }));
      if (privacy.passphrase) sessionStorage.setItem('hugin_nodes_privacy_pass_v1', privacy.passphrase);
      else sessionStorage.removeItem('hugin_nodes_privacy_pass_v1');
    } catch (e) {}
  }

  function maskSensitiveText(text) {
    var val = String(text == null ? '' : text);
    if (!privacy.redact) return val;
    if (privacy.maskEmails) val = val.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[redacted-email]');
    if (privacy.maskIps) val = val.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '[redacted-ip]');
    if (privacy.maskPhones) val = val.replace(/(?:\+?\d[\d\s().-]{7,}\d)/g, function (m) { return /\d{3,}/.test(m.replace(/\D/g, '')) && m.replace(/\D/g, '').length >= 8 ? '[redacted-phone]' : m; });
    if (privacy.maskSecrets) val = val.replace(/\b[A-Za-z0-9_\-]{24,}\b/g, '[redacted-secret]');
    (privacy.customPatterns || []).forEach(function (pat) {
      if (!pat) return;
      var src = String(pat); var flags = ''; var m = src.match(/^\/(.+)\/([gimsuy]*)$/);
      if (m) { src = m[1]; flags = m[2].replace('g', ''); }
      try { val = val.replace(new RegExp(src, flags), '[redacted]'); } catch (e) {}
    });
    return val;
  }

  function privacyDisplay(text, node) {
    if (privacy.redact || (node && node.data && node.data.sensitive)) return maskSensitiveText(text);
    return String(text == null ? '' : text);
  }

  function redactNodeDataForExport(d, force) {
    var out = JSON.parse(JSON.stringify(d || {}));
    var should = !!force || !!privacy.redact;
    if (!should) return out;
    ['input', 'output', 'note', 'pinnedOutput'].forEach(function (k) { if (out[k] != null) out[k] = maskSensitiveText(out[k]); });
    if (Array.isArray(out.comments)) out.comments.forEach(function (c) { if (c && c.text != null) c.text = maskSensitiveText(c.text); });
    if (out.table && out.table.note != null) out.table.note = maskSensitiveText(out.table.note);
    if (out.table && Array.isArray(out.table.rows)) out.table.rows = out.table.rows.map(function (r) { return (r || []).map(function (v) { return maskSensitiveText(v); }); });
    if (Array.isArray(out.runs)) out.runs.forEach(function (r) { if (r) { if (r.output != null) r.output = maskSensitiveText(r.output); if (r.error != null) r.error = maskSensitiveText(r.error); } });
    return out;
  }

  function redactGraphPayloadForExport(payload) {
    var out = JSON.parse(JSON.stringify(payload || {}));
    if (Array.isArray(out.nodes)) out.nodes.forEach(function (n) { if (n && n.data) n.data = redactNodeDataForExport(n.data, !!(n.data && n.data.sensitive)); });
    if (Array.isArray(out.stickyNotes)) out.stickyNotes.forEach(function (sn) { if (sn && sn.text != null) sn.text = maskSensitiveText(sn.text); });
    return out;
  }

  function redactDeep(obj) {
    if (!privacy.redact) return obj;
    if (typeof obj === 'string') return maskSensitiveText(obj);
    if (Array.isArray(obj)) return obj.map(redactDeep);
    if (obj && typeof obj === 'object') {
      var out = {};
      Object.keys(obj).forEach(function (k) { out[k] = redactDeep(obj[k]); });
      return out;
    }
    return obj;
  }

  function redactWorkspacePayload(payload) {
    var out = redactDeep(JSON.parse(JSON.stringify(payload || {})));
    function cleanGraph(g) { if (!g || typeof g !== 'object') return g; return redactGraphPayloadForExport(g); }
    if (out.graph) out.graph = cleanGraph(out.graph);
    if (Array.isArray(out.desktops)) out.desktops.forEach(function (d) { if (d && d.graph) d.graph = cleanGraph(d.graph); });
    if (Array.isArray(out.profiles)) out.profiles.forEach(function (p) { if (p && p.graph) p.graph = cleanGraph(p.graph); });
    return out;
  }

  function privacyJsonText(obj) {
    return JSON.stringify(redactDeep(obj), null, 2);
  }

  function base64FromBytes(bytes) {
    var arr = new Uint8Array(bytes), str = '';
    for (var i = 0; i < arr.length; i++) str += String.fromCharCode(arr[i]);
    return btoa(str);
  }
  function bytesFromBase64(str) {
    var bin = atob(str || ''), arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  }
  function localKeyFromPass(pass, salt, iter) {
    return crypto.subtle.importKey('raw', new TextEncoder().encode(String(pass)), 'PBKDF2', false, ['deriveKey']).then(function (base) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: iter || 120000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  function encryptLocalObject(obj, pass) {
    if (!(window.crypto && crypto.subtle)) return Promise.reject(new Error('WebCrypto unavailable'));
    if (!pass) return Promise.reject(new Error('Passphrase required'));
    var salt = crypto.getRandomValues(new Uint8Array(16));
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return localKeyFromPass(pass, salt, 120000).then(function (key) {
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(JSON.stringify(obj)));
    }).then(function (ct) {
      return { huginEncrypted: true, alg: 'AES-GCM', kdf: 'PBKDF2-SHA256', iter: 120000, salt: base64FromBytes(salt), iv: base64FromBytes(iv), data: base64FromBytes(ct), createdAt: new Date().toISOString() };
    });
  }
  function decryptLocalObject(env, pass) {
    if (!(window.crypto && crypto.subtle)) return Promise.reject(new Error('WebCrypto unavailable'));
    if (!env || !env.huginEncrypted || !env.salt || !env.iv || !env.data) return Promise.reject(new Error('Not an encrypted payload'));
    if (!pass) return Promise.reject(new Error('Passphrase required'));
    return localKeyFromPass(pass, bytesFromBase64(env.salt), Number(env.iter) || 120000).then(function (key) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytesFromBase64(env.iv) }, key, bytesFromBase64(env.data));
    }).then(function (pt) { return JSON.parse(new TextDecoder().decode(pt)); });
  }

  function closePrivacyPanel() {
    var el = document.getElementById('nx-privacy-overlay');
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  function openPrivacyPanel() {
    closePrivacyPanel();
    var el = document.createElement('div');
    el.id = 'nx-privacy-overlay';
    el.className = 'nx-template-overlay nx-privacy-overlay';
    el.innerHTML =
      '<div class="nx-template-box" role="dialog" aria-modal="true" aria-label="Privacy, redaction and encryption">' +
        '<div class="nx-template-head"><div><div class="nx-template-eyebrow">HUGIN NODES // PRIVACY</div><h3>Privacy, redaction &amp; encryption</h3></div><button type="button" class="nx-template-close" aria-label="Close privacy panel">×</button></div>' +
        '<div class="nx-template-hint">Redaction masks sensitive values in shares, exports, copies, output inspector and run history without changing the live data used by the workflow. Local encryption uses AES-256-GCM with PBKDF2-SHA-256 in this browser.</div>' +
        '<div class="nx-privacy-grid">' +
          '<label class="nx-logic-check"><input type="checkbox" id="nx-priv-redact"' + (privacy.redact ? ' checked' : '') + '> Enable redaction for exports, shares and run history</label>' +
          '<div class="nx-privacy-sub">' +
            '<label class="nx-logic-check"><input type="checkbox" id="nx-priv-email"' + (privacy.maskEmails ? ' checked' : '') + '> E-mails → [redacted-email]</label>' +
            '<label class="nx-logic-check"><input type="checkbox" id="nx-priv-phone"' + (privacy.maskPhones ? ' checked' : '') + '> Phone numbers → [redacted-phone]</label>' +
            '<label class="nx-logic-check"><input type="checkbox" id="nx-priv-ip"' + (privacy.maskIps ? ' checked' : '') + '> IPv4 addresses → [redacted-ip]</label>' +
            '<label class="nx-logic-check"><input type="checkbox" id="nx-priv-secret"' + (privacy.maskSecrets ? ' checked' : '') + '> Tokens / long keys → [redacted-secret]</label>' +
          '</div>' +
          '<div class="nx-inspector-field"><label class="nx-inspector-field-label" for="nx-priv-custom">Custom regex patterns (one per line, /pattern/flags supported)</label>' +
          '<textarea class="nx-inspector-field-input" id="nx-priv-custom" rows="3" placeholder="\\b\\d{6}-\\d{4}\\b&#10;/secret-[a-z0-9]+/gi">' + escHtml((privacy.customPatterns || []).join('\n')) + '</textarea></div>' +
          '<div class="nx-privacy-sep"></div>' +
          '<div class="nx-inspector-field"><label class="nx-inspector-field-label" for="nx-priv-pass">Local encryption passphrase (kept in this session memory only)</label>' +
          '<input type="password" class="nx-inspector-field-input" id="nx-priv-pass" value="' + escHtml(privacy.passphrase || '') + '" placeholder="Passphrase for encrypted checkpoints and backups" autocomplete="new-password"></div>' +
          '<label class="nx-logic-check"><input type="checkbox" id="nx-priv-enc-cp"' + (privacy.encryptCheckpoints ? ' checked' : '') + '> Encrypt new checkpoints at rest in localStorage (AES-GCM)</label>' +
          '<div class="nx-template-actions nx-privacy-actions">' +
            '<button type="button" class="nx-template-btn" data-priv-save>Save privacy settings</button>' +
            '<button type="button" class="nx-template-btn" data-priv-backup-export>Export encrypted backup</button>' +
            '<button type="button" class="nx-template-btn" data-priv-backup-import>Import encrypted backup</button>' +
            '<input type="file" id="nx-priv-backup-file" accept=".json,application/json" hidden>' +
          '</div>' +
          '<div class="nx-inspector-hint">Encrypted backup contains the workspace, notes, comments, checkpoints, profiles, subflows and workflow runs. Checkpoint encryption protects saved checkpoints at rest; notes and comments are masked in exports/shares when redaction is on and encrypted inside encrypted backups.</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(el);
    function applyFromUI() {
      privacy.redact = !!(el.querySelector('#nx-priv-redact') || {}).checked;
      privacy.maskEmails = !!(el.querySelector('#nx-priv-email') || {}).checked;
      privacy.maskPhones = !!(el.querySelector('#nx-priv-phone') || {}).checked;
      privacy.maskIps = !!(el.querySelector('#nx-priv-ip') || {}).checked;
      privacy.maskSecrets = !!(el.querySelector('#nx-priv-secret') || {}).checked;
      privacy.encryptCheckpoints = !!(el.querySelector('#nx-priv-enc-cp') || {}).checked;
      privacy.passphrase = String((el.querySelector('#nx-priv-pass') || {}).value || '');
      var custom = String((el.querySelector('#nx-priv-custom') || {}).value || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 12);
      privacy.customPatterns = custom;
      savePrivacy();
      render();
    }
    el.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.target === el || e.target.closest('.nx-template-close')) { closePrivacyPanel(); return; }
      if (e.target.closest('[data-priv-save]')) { applyFromUI(); showToast('Privacy settings saved', 'success'); return; }
      if (e.target.closest('[data-priv-backup-export]')) { applyFromUI(); exportEncryptedBackup(); return; }
      if (e.target.closest('[data-priv-backup-import]')) { applyFromUI(); var fi = el.querySelector('#nx-priv-backup-file'); if (fi) fi.click(); return; }
    });
    var fileInput = el.querySelector('#nx-priv-backup-file');
    if (fileInput) fileInput.addEventListener('change', function () {
      var f = fileInput.files && fileInput.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        var parsed = null;
        try { parsed = JSON.parse(rd.result); } catch (e) { showToast('Invalid backup JSON', 'error'); fileInput.value = ''; return; }
        if (!parsed || !parsed.huginEncrypted) { showToast('Not an encrypted Hugin backup', 'error'); fileInput.value = ''; return; }
        if (typeof parsed.type === 'string' && parsed.type !== 'nodes-encrypted-backup') { showToast('Not a Nodes encrypted backup', 'error'); fileInput.value = ''; return; }
        openTextPrompt('Decrypt backup', 'Passphrase', privacy.passphrase || '', function (pass) {
          if (!pass) return;
          decryptLocalObject(parsed, pass).then(function (payload) {
            privacy.passphrase = pass;
            savePrivacy();
            var ok = applyWorkspaceImport(payload.workspace || payload);
            if (payload.checkpoints && Array.isArray(payload.checkpoints)) {
              checkpoints = payload.checkpoints.filter(function (cp) { return cp && cp.id && (cp.graph || cp.enc); }).slice(0, 20);
              saveCheckpoints();
            }
            if (payload.subflows && Array.isArray(payload.subflows) && !(payload.workspace && payload.workspace.subflows)) {
              subflows = payload.subflows.map(cleanSubflowRaw).filter(Boolean).slice(0, 40);
              saveSubflows();
            }
            render();
            showToast(ok || payload.workspace ? 'Encrypted backup restored' : 'Backup decrypted but workspace could not be applied', ok || payload.workspace ? 'success' : 'warn');
            announce('Encrypted backup imported');
          }).catch(function () { showToast('Wrong passphrase or corrupted backup', 'error'); });
        });
        fileInput.value = '';
      };
      rd.readAsText(f);
    });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePrivacyPanel(); return; }
      trapFocusIn(el, e);
    });
    setTimeout(function () { var c = el.querySelector('.nx-template-close'); if (c) c.focus(); }, 0);
  }

  function exportEncryptedBackup() {
    var pass = privacy.passphrase;
    if (!pass) { showToast('Set an encryption passphrase in the privacy panel first', 'warn'); return; }
    var payload = {
      app: 'Hugin', type: 'nodes-encrypted-backup', version: 1,
      workspace: buildWorkspacePayload(),
      checkpoints: checkpoints,
      subflows: subflows
    };
    encryptLocalObject(payload, pass).then(function (env) {
      env.type = 'nodes-encrypted-backup';
      try {
        var blob = new Blob([JSON.stringify(env, null, 2)], { type: 'application/octet-stream' });
        var url = URL.createObjectURL(blob); var a = document.createElement('a');
        a.href = url; a.download = 'hugin-nodes-encrypted-backup-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 1000);
        showToast('Encrypted backup exported (AES-256-GCM)', 'success');
        announce('Encrypted backup exported');
      } catch (e2) { showToast('Could not save encrypted backup', 'error'); }
    }).catch(function (e3) { showToast('Encryption failed: ' + (e3 && e3.message || e3), 'error'); });
  }

  /* ---------- Output mapping, transform nodes and table / notebook node ---------- */
  function parseJsonLoose(text) {
    if (text == null) return { ok: false };
    var s = String(text).trim();
    if (!s) return { ok: false };
    try { return { ok: true, value: JSON.parse(s) }; } catch (e) {}
    return { ok: false };
  }

  function extractJsonPathValue(root, path) {
    var p = String(path == null ? '' : path).trim();
    if (!p || p === '$' || p === '.') return root;
    p = p.replace(/^\$/, '');
    var tokens = [];
    var re = /\[['"]?([^\]'"]+)['"]?\]|\.?([^\.\[\]]+)/g;
    var m;
    while ((m = re.exec(p))) {
      var tok = m[1] != null ? m[1] : m[2];
      if (tok == null || tok === '') continue;
      tokens.push(tok);
    }
    var cur = root;
    for (var i = 0; i < tokens.length; i++) {
      var key = tokens[i];
      if (cur == null) return undefined;
      if (Array.isArray(cur) && /^\d+$/.test(key)) cur = cur[parseInt(key, 10)];
      else if (typeof cur === 'object') cur = cur[key];
      else return undefined;
    }
    return cur;
  }

  function jsonSlotToString(v) {
    if (v == null) return '';
    if (typeof v === 'object') { try { return JSON.stringify(v); } catch (e) { return String(v); } }
    return String(v);
  }

  function applyOutputMap(raw, map) {
    var text = raw == null ? '' : String(raw);
    var rule = sanitizeOutputMap(map);
    if (!rule) return text;
    var rm = rule.match(/^\/(.+)\/([gimsuy]*)$/);
    if (rm) {
      try {
        var re = new RegExp(rm[1], rm[2].replace('g', ''));
        var hit = re.exec(text);
        return hit ? hit[0] : '';
      } catch (e) { return text; }
    }
    var parsed = parseJsonLoose(text);
    if (!parsed.ok) return '';
    var val = extractJsonPathValue(parsed.value, rule);
    return val === undefined ? '' : jsonSlotToString(val);
  }

  function opLabelForTransform(op) {
    var names = { 'json-field': 'JSON field', 'regex-extract': 'Regex extract', 'regex-replace': 'Regex replace', split: 'Split', join: 'Join', dedupe: 'Dedupe', 'csv-to-json': 'CSV → JSON', 'json-to-csv': 'JSON → CSV', 'lines-to-json': 'Lines → JSON', 'json-to-lines': 'JSON → Lines', template: 'Template', 'yaml-to-json': 'YAML → JSON', 'json-to-yaml': 'JSON → YAML', 'xml-to-json': 'XML → JSON', 'html-to-text': 'HTML → text', 'field-map': 'Field map', 'fuzzy-dedupe': 'Fuzzy dedupe', 'join-keys': 'Join on key' };
    return names[op] || op || 'Transform';
  }

  function parseCsvRows(text, delimiter, hasHeader) {
    var delim = String(delimiter == null || delimiter === '' ? ',' : delimiter);
    if (delim === '\\t') delim = '\t';
    if (delim === '\\n') delim = '\n';
    var raw = String(text == null ? '' : text).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    var rows = [], row = [], cell = '', inQuotes = false;
    for (var i = 0; i < raw.length; i++) {
      var ch = raw[i];
      if (inQuotes) {
        if (ch === '"') {
          if (raw[i + 1] === '"') { cell += '"'; i++; }
          else inQuotes = false;
        } else cell += ch;
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === delim) {
        row.push(cell); cell = '';
      } else if (ch === '\n') {
        row.push(cell); cell = '';
        if (row.length > 1 || row[0] !== '') rows.push(row);
        row = [];
      } else cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    if (!rows.length) return { columns: ['Column 1'], rows: [['']] };
    var maxCols = 1;
    rows.forEach(function (r) { if (r.length > maxCols) maxCols = r.length; });
    rows = rows.map(function (r) { var out = r.slice(); while (out.length < maxCols) out.push(''); return out; });
    var columns = [];
    var dataRows = rows;
    if (hasHeader !== false) {
      columns = rows[0].map(function (c, idx) { return String(c || '').trim() || ('Column ' + (idx + 1)); });
      dataRows = rows.slice(1);
    } else {
      for (var ci = 0; ci < maxCols; ci++) columns.push('Column ' + (ci + 1));
    }
    if (!dataRows.length) dataRows = [columns.map(function () { return ''; })];
    return { columns: columns, rows: dataRows };
  }

  function detectTableDelimiter(text) {
    var first = String(text || '').split(/\r?\n/)[0] || '';
    if (first.indexOf('\t') >= 0) return '\t';
    if (first.indexOf(';') >= 0 && first.indexOf(',') < 0) return ';';
    return ',';
  }

  function tableFromJsonValue(value) {
    var arr = Array.isArray(value) ? value : (value && typeof value === 'object' ? [value] : []);
    if (!arr.length) return null;
    var cols = [];
    arr.forEach(function (row) {
      if (row && typeof row === 'object' && !Array.isArray(row)) {
        Object.keys(row).forEach(function (k) { if (cols.indexOf(k) < 0) cols.push(k); });
      }
    });
    if (!cols.length) {
      var maxLen = 1;
      arr.forEach(function (r) { if (Array.isArray(r) && r.length > maxLen) maxLen = r.length; });
      for (var i = 0; i < maxLen; i++) cols.push('Column ' + (i + 1));
      return { columns: cols, rows: arr.map(function (r) { var a = Array.isArray(r) ? r : [r]; var out = []; for (var j = 0; j < maxLen; j++) out.push(a[j] == null ? '' : (typeof a[j] === 'object' ? JSON.stringify(a[j]) : String(a[j]))); return out; }) };
    }
    cols = cols.slice(0, 12);
    return {
      columns: cols,
      rows: arr.slice(0, 250).map(function (row) {
        return cols.map(function (c) { var v = row && typeof row === 'object' ? row[c] : ''; return v == null ? '' : (typeof v === 'object' ? JSON.stringify(v) : String(v)); });
      })
    };
  }

  function parseTableInput(text, delimiter, hasHeader) {
    var s = String(text == null ? '' : text).trim();
    if (!s) return null;
    var parsed = parseJsonLoose(s);
    if (parsed.ok) {
      var fromJson = tableFromJsonValue(parsed.value);
      if (fromJson) return fromJson;
    }
    return parseCsvRows(s, delimiter || detectTableDelimiter(s), hasHeader !== false);
  }

  function formatTableOutput(table, mode, includeNote) {
    var t = sanitizeNodeTable(table);
    var cols = t.columns;
    var rows = t.rows;
    var m = String(mode || t.outputMode || 'csv');
    if (m === 'json') {
      var objs = rows.map(function (r) { var o = {}; cols.forEach(function (c, i) { o[c] = r[i] == null ? '' : r[i]; }); return o; });
      return JSON.stringify(objs, null, 2);
    }
    if (m === 'markdown') {
      var escCell = function (v) { return String(v == null ? '' : v).replace(/\|/g, '\\|').replace(/\r?\n/g, ' '); };
      var lines = ['| ' + cols.map(escCell).join(' | ') + ' |', '| ' + cols.map(function () { return '---'; }).join(' | ') + ' |'];
      rows.forEach(function (r) { lines.push('| ' + cols.map(function (_, i) { return escCell(r[i]); }).join(' | ') + ' |'); });
      if (includeNote && t.note) lines.push('', t.note);
      return lines.join('\n');
    }
    var delim = m === 'tsv' ? '\t' : ',';
    var csvCell = function (v) {
      var s = String(v == null ? '' : v);
      if (s.indexOf(delim) >= 0 || s.indexOf('"') >= 0 || /[\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
      return s;
    };
    var out = [cols.map(csvCell).join(delim)];
    rows.forEach(function (r) { out.push(cols.map(function (_, i) { return csvCell(r[i]); }).join(delim)); });
    if (includeNote && t.note) out.push('', t.note);
    return out.join('\n');
  }

  function transformApplyTemplate(template, input) {
    var parsed = parseJsonLoose(input);
    return String(template || '{{input}}').replace(/\{\{\s*([^}]+)\s*\}\}/g, function (_, expr) {
      expr = String(expr).trim();
      if (expr === 'input') return input;
      if (expr === 'input.length') return String(input.length);
      if (expr === 'firstLine') return input.split(/\r?\n/)[0] || '';
      if (expr.indexOf('upper:') === 0) return String(input).toUpperCase();
      if (expr.indexOf('lower:') === 0) return String(input).toLowerCase();
      if (expr.indexOf('trim:') === 0) return String(input).trim();
      if (expr.indexOf('json:') === 0) {
        if (!parsed.ok) return '';
        var val = extractJsonPathValue(parsed.value, expr.slice(5));
        return val === undefined ? '' : jsonSlotToString(val);
      }
      return '{{' + expr + '}}';
    });
  }

  function yamlStripComment(line) {
    var out = '', quote = '';
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (quote) {
        out += ch;
        if (ch === quote && line[i - 1] !== '\\') quote = '';
      } else if (ch === '"' || ch === "'") {
        quote = ch; out += ch;
      } else if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) {
        break;
      } else out += ch;
    }
    return out.replace(/\s+$/, '');
  }

  function yamlSplitKeyValue(text) {
    var quote = '', depth = 0;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (quote) { if (ch === quote && text[i - 1] !== '\\') quote = ''; continue; }
      if (ch === '"' || ch === "'") { quote = ch; continue; }
      if (ch === '[' || ch === '{') depth++;
      else if (ch === ']' || ch === '}') depth--;
      else if (ch === ':' && depth === 0 && (i + 1 === text.length || /\s/.test(text[i + 1]))) {
        return { key: text.slice(0, i).trim().replace(/^["']|["']$/g, ''), rest: text.slice(i + 1).trim() };
      }
    }
    return null;
  }

  function parseYamlScalar(raw) {
    var s = String(raw == null ? '' : raw).trim();
    if (s === '') return '';
    if (s === 'null' || s === '~') return null;
    if (s === 'true') return true;
    if (s === 'false') return false;
    if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
    if (/^".*"$/.test(s)) { try { return JSON.parse(s); } catch (e) {} }
    if (/^'.*'$/.test(s)) return s.slice(1, -1).replace(/''/g, "'");
    if (/^\[.*\]$/.test(s)) {
      var inner = s.slice(1, -1).trim();
      if (!inner) return [];
      var parts = [], cur = '', q = '', dep = 0;
      for (var i = 0; i < inner.length; i++) {
        var ch = inner[i];
        if (q) { cur += ch; if (ch === q && inner[i - 1] !== '\\') q = ''; continue; }
        if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
        if (ch === '[' || ch === '{') dep++;
        if (ch === ']' || ch === '}') dep--;
        if (ch === ',' && dep === 0) { parts.push(cur.trim()); cur = ''; } else cur += ch;
      }
      if (cur.trim() !== '') parts.push(cur.trim());
      return parts.map(parseYamlScalar);
    }
    if (/^\{.*\}$/.test(s)) {
      var obj = {};
      var inside = s.slice(1, -1).trim();
      if (!inside) return obj;
      var chunks = [], c = '', qq = '', dd = 0;
      for (var j = 0; j < inside.length; j++) {
        var cc = inside[j];
        if (qq) { c += cc; if (cc === qq && inside[j - 1] !== '\\') qq = ''; continue; }
        if (cc === '"' || cc === "'") { qq = cc; c += cc; continue; }
        if (cc === '[' || cc === '{') dd++;
        if (cc === ']' || cc === '}') dd--;
        if (cc === ',' && dd === 0) { chunks.push(c.trim()); c = ''; } else c += cc;
      }
      if (c.trim() !== '') chunks.push(c.trim());
      chunks.forEach(function (chunk) {
        var kv = yamlSplitKeyValue(chunk);
        if (kv) obj[kv.key] = parseYamlScalar(kv.rest);
      });
      return obj;
    }
    return s;
  }

  function parseYamlDocument(text) {
    var rawLines = String(text == null ? '' : text).replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    var tokens = [];
    rawLines.forEach(function (line) {
      var clean = yamlStripComment(line);
      if (!clean.trim() || /^---$/.test(clean.trim()) || /^\.\.\.$/.test(clean.trim())) return;
      var m = clean.match(/^(\s*)(.*)$/);
      var indent = m[1].replace(/\t/g, '  ').length;
      tokens.push({ indent: indent, text: m[2].trim() });
    });
    if (!tokens.length) return null;
    function parseBlock(index, indent) {
      var first = tokens[index];
      if (!first) return { value: null, index: index };
      if (first.indent < indent) return { value: null, index: index };
      if (first.text === '-' || first.text.indexOf('- ') === 0) {
        var arr = [];
        while (index < tokens.length && tokens[index].indent === indent && (tokens[index].text === '-' || tokens[index].text.indexOf('- ') === 0)) {
          var rest = tokens[index].text.slice(1).trim();
          index++;
          if (rest === '') {
            if (index < tokens.length && tokens[index].indent > indent) {
              var child = parseBlock(index, tokens[index].indent);
              arr.push(child.value); index = child.index;
            } else arr.push('');
          } else {
            var kv = yamlSplitKeyValue(rest);
            if (kv) {
              var item = {};
              if (kv.rest === '') {
                if (index < tokens.length && tokens[index].indent > indent) {
                  var valChild = parseBlock(index, tokens[index].indent);
                  item[kv.key] = valChild.value; index = valChild.index;
                } else item[kv.key] = '';
              } else item[kv.key] = parseYamlScalar(kv.rest);
              while (index < tokens.length && tokens[index].indent > indent) {
                var subIndent = tokens[index].indent;
                if (tokens[index].text === '-' || tokens[index].text.indexOf('- ') === 0) break;
                var kv2 = yamlSplitKeyValue(tokens[index].text);
                if (!kv2) { index++; continue; }
                index++;
                if (kv2.rest === '') {
                  if (index < tokens.length && tokens[index].indent > subIndent) {
                    var vc2 = parseBlock(index, tokens[index].indent);
                    item[kv2.key] = vc2.value; index = vc2.index;
                  } else item[kv2.key] = '';
                } else item[kv2.key] = parseYamlScalar(kv2.rest);
              }
              arr.push(item);
            } else {
              arr.push(parseYamlScalar(rest));
            }
          }
        }
        return { value: arr, index: index };
      }
      var obj = {};
      while (index < tokens.length && tokens[index].indent === indent && tokens[index].text !== '-' && tokens[index].text.indexOf('- ') !== 0) {
        var kvObj = yamlSplitKeyValue(tokens[index].text);
        if (!kvObj) { index++; continue; }
        index++;
        if (kvObj.rest === '') {
          if (index < tokens.length && tokens[index].indent > indent) {
            var chObj = parseBlock(index, tokens[index].indent);
            obj[kvObj.key] = chObj.value; index = chObj.index;
          } else obj[kvObj.key] = '';
        } else obj[kvObj.key] = parseYamlScalar(kvObj.rest);
      }
      return { value: obj, index: index };
    }
    var parsed = parseBlock(0, tokens[0].indent);
    return parsed.value;
  }

  function yamlEmitScalar(v) {
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    var str = String(v);
    if (str === '' || /^[-?:,\[\]{}#&*!|>'"%@`]/.test(str) || /:\s|#\s|\n/.test(str) || /^(true|false|null|~|-?\d+(\.\d+)?)$/.test(str)) return JSON.stringify(str);
    return str;
  }

  function jsonToYamlText(value) {
    function emit(v, indent) {
      var pad = new Array(indent + 1).join(' ');
      if (Array.isArray(v)) {
        if (!v.length) return pad + '[]';
        return v.map(function (item) {
          if (item && typeof item === 'object' && !Array.isArray(item)) {
            var keys = Object.keys(item);
            if (!keys.length) return pad + '- {}';
            var lines = [];
            keys.forEach(function (k, i) {
              var child = item[k];
              if (child && typeof child === 'object') {
                if (i === 0) lines.push(pad + '- ' + k + ':');
                else lines.push(pad + '  ' + k + ':');
                lines.push(emit(child, indent + 4));
              } else {
                lines.push((i === 0 ? pad + '- ' : pad + '  ') + k + ': ' + yamlEmitScalar(child));
              }
            });
            return lines.join('\n');
          }
          if (Array.isArray(item)) {
            return pad + '-\n' + emit(item, indent + 2);
          }
          return pad + '- ' + yamlEmitScalar(item);
        }).join('\n');
      }
      if (v && typeof v === 'object') {
        var ks = Object.keys(v);
        if (!ks.length) return pad + '{}';
        return ks.map(function (k) {
          var child = v[k];
          if (child && typeof child === 'object') return pad + k + ':\n' + emit(child, indent + 2);
          return pad + k + ': ' + yamlEmitScalar(child);
        }).join('\n');
      }
      return pad + yamlEmitScalar(v);
    }
    return emit(value, 0);
  }

  function xmlElementToJson(el) {
    if (!el || el.nodeType !== 1) return '';
    var obj = {};
    var hasAttrs = false;
    if (el.attributes && el.attributes.length) {
      hasAttrs = true;
      for (var i = 0; i < el.attributes.length; i++) obj['@' + el.attributes[i].name] = el.attributes[i].value;
    }
    var children = [];
    for (var j = 0; j < el.childNodes.length; j++) if (el.childNodes[j].nodeType === 1) children.push(el.childNodes[j]);
    var text = '';
    for (var k = 0; k < el.childNodes.length; k++) if (el.childNodes[k].nodeType === 3) text += el.childNodes[k].nodeValue;
    text = text.replace(/\s+/g, ' ').trim();
    if (!children.length) {
      if (hasAttrs) { if (text) obj['#text'] = text; return obj; }
      return text;
    }
    children.forEach(function (ch) {
      var name = ch.nodeName || ch.tagName;
      var val = xmlElementToJson(ch);
      if (obj[name] !== undefined) {
        if (!Array.isArray(obj[name])) obj[name] = [obj[name]];
        obj[name].push(val);
      } else obj[name] = val;
    });
    if (text && hasAttrs) obj['#text'] = text;
    return obj;
  }

  function xmlToJsonValue(text) {
    if (typeof DOMParser === 'undefined') throw new Error('XML parser is not available in this environment.');
    var doc = new DOMParser().parseFromString(String(text || ''), 'application/xml');
    var err = doc.querySelector ? doc.querySelector('parsererror') : null;
    if (err) throw new Error('Input is not valid XML.');
    var root = doc.documentElement;
    if (!root) throw new Error('XML document has no root element.');
    var out = {};
    out[root.nodeName || root.tagName] = xmlElementToJson(root);
    return out;
  }

  function htmlToTextValue(text) {
    if (typeof DOMParser === 'undefined') return String(text || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    var doc = new DOMParser().parseFromString(String(text || ''), 'text/html');
    if (doc.querySelectorAll) doc.querySelectorAll('script,style,noscript,template').forEach(function (el) { el.remove(); });
    var body = doc.body;
    if (!body) return '';
    var blocks = [];
    if (doc.querySelectorAll) {
      var blockSel = 'h1,h2,h3,h4,h5,h6,p,li,tr,blockquote,pre';
      doc.querySelectorAll(blockSel).forEach(function (el) {
        if (el.parentElement && el.parentElement.closest && el.parentElement.closest(blockSel)) return;
        var t = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (t) blocks.push(t);
      });
    }
    var flat = blocks.join('\n').trim();
    return flat || (body.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function parseFieldMapConfig(text) {
    var map = {};
    String(text || '').split(/\r?\n/).forEach(function (line) {
      var clean = line.replace(/#.*$/, '').trim();
      if (!clean) return;
      var m = clean.match(/^(.+?)\s*(?:=>|=|:)\s*(.+)$/);
      if (!m) return;
      var from = m[1].trim().replace(/^["']|["']$/g, '');
      var to = m[2].trim().replace(/^["']|["']$/g, '');
      if (from && to) map[from] = to.slice(0, 120);
    });
    return map;
  }

  function applyFieldMapDeep(value, map) {
    if (Array.isArray(value)) return value.map(function (v) { return applyFieldMapDeep(v, map); });
    if (value && typeof value === 'object') {
      var out = {};
      Object.keys(value).forEach(function (k) {
        out[map[k] || k] = applyFieldMapDeep(value[k], map);
      });
      return out;
    }
    return value;
  }

  function fuzzyTokenSet(s) {
    var norm = String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').trim();
    if (norm.length < 2) return [norm];
    var grams = [];
    for (var i = 0; i < norm.length - 1; i++) grams.push(norm.slice(i, i + 2));
    return grams;
  }

  function fuzzySimilarity(a, b) {
    var na = String(a == null ? '' : a).toLowerCase().replace(/\s+/g, ' ').trim();
    var nb = String(b == null ? '' : b).toLowerCase().replace(/\s+/g, ' ').trim();
    if (na === nb) return 1;
    if (!na || !nb) return 0;
    var ga = fuzzyTokenSet(na), gb = fuzzyTokenSet(nb);
    if (!ga.length || !gb.length) return 0;
    var counts = {};
    ga.forEach(function (g) { counts[g] = (counts[g] || 0) + 1; });
    var inter = 0;
    gb.forEach(function (g) { if (counts[g] > 0) { inter++; counts[g]--; } });
    return (2 * inter) / (ga.length + gb.length);
  }

  function joinJsonByKey(left, right, keyName) {
    var key = String(keyName || 'id').trim();
    if (!Array.isArray(left) || !Array.isArray(right)) throw new Error('Join on key requires two JSON arrays.');
    var byKey = {};
    right.forEach(function (r) { if (r && typeof r === 'object') byKey[String(r[key])] = r; });
    return left.map(function (l) {
      if (!l || typeof l !== 'object') return l;
      var match = byKey[String(l[key])];
      return match ? Object.assign({}, l, match) : l;
    });
  }

  function evaluateTransformNode(node, suppliedInputs) {
    if (!isTransformNode(node)) return { status: 'error', output: '', label: 'Error', detail: 'Not a transform node' };
    var cfg = sanitizeNodeTransform('transform-tab', node.data && node.data.transform) || defaultTransformConfig();
    var vals = logicInputValues(node, suppliedInputs);
    var manual = node.data && node.data.input != null ? String(node.data.input) : '';
    var input = suppliedInputs !== undefined ? (vals[0] || '') : (manual !== '' ? manual : (vals[0] || ''));
    var secondInput = suppliedInputs !== undefined ? (vals[1] || '') : (vals[1] || '');
    if (vals.length === 0 && input === '') return { status: 'needs-input', output: '', label: 'Needs input', detail: 'Transform node requires pipeline input.' };
    try {
      var out = '';
      if (cfg.op === 'json-field') {
        var parsed = parseJsonLoose(input);
        if (!parsed.ok) return { status: 'error', output: '', label: 'Error', detail: 'Input is not valid JSON for JSON field extraction.' };
        var val = extractJsonPathValue(parsed.value, cfg.path);
        out = val === undefined ? '' : jsonSlotToString(val);
      } else if (cfg.op === 'regex-extract') {
        if (!cfg.pattern) return { status: 'error', output: '', label: 'Error', detail: 'Enter a regex pattern.' };
        var re = new RegExp(cfg.pattern, cfg.flags || 'g');
        var results = [];
        if ((cfg.flags || 'g').indexOf('g') >= 0) {
          var m, guard = 0;
          while ((m = re.exec(input)) && guard++ < 500) {
            var g = /^\d+$/.test(cfg.group) ? m[parseInt(cfg.group, 10)] : m.groups && m.groups[cfg.group];
            if (g != null) results.push(g);
            if (m[0] === '') re.lastIndex++;
          }
        } else {
          var single = re.exec(input);
          if (single) {
            var g2 = /^\d+$/.test(cfg.group) ? single[parseInt(cfg.group, 10)] : single.groups && single.groups[cfg.group];
            if (g2 != null) results.push(g2);
          }
        }
        out = results.join('\n');
      } else if (cfg.op === 'regex-replace') {
        if (!cfg.pattern) return { status: 'error', output: '', label: 'Error', detail: 'Enter a regex pattern.' };
        out = input.replace(new RegExp(cfg.pattern, cfg.flags || 'g'), cfg.template || '');
      } else if (cfg.op === 'split') {
        var delim = cfg.delimiter === '\\n' ? '\n' : cfg.delimiter;
        if (delim === '') delim = ',';
        out = input.split(delim === '\t' ? '\t' : delim).map(function (x) { return x.trim(); }).filter(function (x) { return x !== ''; }).join('\n');
      } else if (cfg.op === 'join') {
        var sep = cfg.delimiter === '\\n' ? '\n' : cfg.delimiter;
        out = input.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(function (x) { return x !== ''; }).join(sep === '\\t' ? '\t' : sep);
      } else if (cfg.op === 'dedupe') {
        var seen = {}, lines = [];
        input.split(/\r?\n/).forEach(function (line) { var k = line.trim(); if (!k || seen[k]) return; seen[k] = true; lines.push(line); });
        out = lines.join('\n');
      } else if (cfg.op === 'csv-to-json') {
        var tbl = parseCsvRows(input, cfg.delimiter, cfg.hasHeader);
        var objs = tbl.rows.map(function (r) { var o = {}; tbl.columns.forEach(function (c, i) { o[c] = r[i] == null ? '' : r[i]; }); return o; });
        out = JSON.stringify(objs, null, 2);
        return { status: 'complete', output: out, label: 'CSV → JSON', detail: objs.length + ' row(s)' };
      } else if (cfg.op === 'json-to-csv') {
        var pj = parseJsonLoose(input);
        if (!pj.ok) return { status: 'error', output: '', label: 'Error', detail: 'Input is not valid JSON.' };
        var t2 = tableFromJsonValue(pj.value);
        if (!t2) return { status: 'complete', output: '', label: 'JSON → CSV', detail: 'Empty input array' };
        out = formatTableOutput({ columns: t2.columns, rows: t2.rows, outputMode: cfg.delimiter === '\\t' ? 'tsv' : 'csv' }, cfg.delimiter === '\\t' ? 'tsv' : 'csv');
      } else if (cfg.op === 'lines-to-json') {
        out = JSON.stringify(input.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(function (x) { return x !== ''; }), null, 2);
      } else if (cfg.op === 'json-to-lines') {
        var pj2 = parseJsonLoose(input);
        if (!pj2.ok) return { status: 'error', output: '', label: 'Error', detail: 'Input is not valid JSON.' };
        var arr = Array.isArray(pj2.value) ? pj2.value : [pj2.value];
        out = arr.map(function (x) { return typeof x === 'object' ? JSON.stringify(x) : String(x); }).join('\n');
      } else if (cfg.op === 'template') {
        out = transformApplyTemplate(cfg.template, input);
      } else if (cfg.op === 'yaml-to-json') {
        var yv = parseYamlDocument(input);
        out = JSON.stringify(yv, null, 2);
      } else if (cfg.op === 'json-to-yaml') {
        var jy = parseJsonLoose(input);
        if (!jy.ok) return { status: 'error', output: '', label: 'Error', detail: 'Input is not valid JSON.' };
        out = jsonToYamlText(jy.value);
      } else if (cfg.op === 'xml-to-json') {
        out = JSON.stringify(xmlToJsonValue(input), null, 2);
      } else if (cfg.op === 'html-to-text') {
        out = htmlToTextValue(input);
      } else if (cfg.op === 'field-map') {
        var pfm = parseJsonLoose(input);
        if (!pfm.ok) return { status: 'error', output: '', label: 'Error', detail: 'Field map input must be valid JSON.' };
        var fmap = parseFieldMapConfig(cfg.map);
        if (!Object.keys(fmap).length) return { status: 'error', output: '', label: 'Error', detail: 'Add at least one mapping line like oldName=newName.' };
        out = JSON.stringify(applyFieldMapDeep(pfm.value, fmap), null, 2);
      } else if (cfg.op === 'fuzzy-dedupe') {
        var cutoff = Math.max(0, Math.min(1, Number(cfg.threshold)));
        if (!isFinite(cutoff)) cutoff = 0.85;
        var kept = [];
        input.split(/\r?\n/).forEach(function (line) {
          var t = line.trim();
          if (!t) return;
          for (var ki = 0; ki < kept.length; ki++) {
            if (fuzzySimilarity(t, kept[ki]) >= cutoff) return;
          }
          kept.push(line);
        });
        out = kept.join('\n');
      } else if (cfg.op === 'join-keys') {
        var pjLeft = parseJsonLoose(input);
        var leftArr = null, rightArr = null;
        if (pjLeft.ok && pjLeft.value && !Array.isArray(pjLeft.value) && Array.isArray(pjLeft.value.left) && Array.isArray(pjLeft.value.right)) {
          leftArr = pjLeft.value.left; rightArr = pjLeft.value.right;
        } else if (secondInput.trim() !== '') {
          if (!pjLeft.ok || !Array.isArray(pjLeft.value)) return { status: 'error', output: '', label: 'Error', detail: 'First join input must be a JSON array.' };
          var pjRight = parseJsonLoose(secondInput);
          if (!pjRight.ok || !Array.isArray(pjRight.value)) return { status: 'error', output: '', label: 'Error', detail: 'Second join input must be a JSON array.' };
          leftArr = pjLeft.value; rightArr = pjRight.value;
        } else {
          return { status: 'error', output: '', label: 'Error', detail: 'Join on key needs {left:[...], right:[...]} JSON or two upstream arrays.' };
        }
        out = JSON.stringify(joinJsonByKey(leftArr, rightArr, cfg.key), null, 2);
      }
      return { status: 'complete', output: out, label: opLabelForTransform(cfg.op), detail: 'Transformed ' + input.length + ' chars → ' + out.length + ' chars' };
    } catch (e) {
      return { status: 'error', output: '', label: 'Error', detail: String(e && e.message || e) };
    }
  }

  function evaluateTableNode(node, suppliedInputs, noMutate) {
    if (!isTableNode(node)) return { status: 'error', output: '', label: 'Error', detail: 'Not a table node' };
    var cfg = sanitizeNodeTable(node.data && node.data.table);
    var vals = logicInputValues(node, suppliedInputs);
    var manual = node.data && node.data.input != null ? String(node.data.input) : '';
    var input = suppliedInputs !== undefined ? (vals[0] || '') : (manual !== '' ? manual : (vals[0] || ''));
    var imported = 0;
    if (cfg.autoImport && input.trim() !== '') {
      try {
        var parsed = parseTableInput(input, detectTableDelimiter(input), true);
        if (parsed) {
          cfg.columns = parsed.columns.slice(0, 12);
          cfg.rows = parsed.rows.slice(0, 250);
          imported = cfg.rows.length;
        }
      } catch (e) {}
    }
    if (!noMutate && node.data) node.data.table = cfg;
    var out = formatTableOutput(cfg, cfg.outputMode, false);
    return {
      status: 'complete', output: out, label: cfg.rows.length + ' row' + (cfg.rows.length === 1 ? '' : 's') + ' · ' + String(cfg.outputMode || 'csv').toUpperCase(),
      detail: imported ? 'Imported ' + imported + ' row(s) from pipeline input.' : 'Using table data.'
    };
  }

  function renderTransformPanel(node, host) {
    if (!host || !node) return;
    var cfg = sanitizeNodeTransform('transform-tab', node.data && node.data.transform) || defaultTransformConfig();
    if (!node.data) node.data = {};
    if (!node.data.transform) node.data.transform = cfg;
    var id = node.id;
    var ops = [['json-field', 'Extract JSON field (path)'], ['regex-extract', 'Regex extract'], ['regex-replace', 'Regex replace'], ['split', 'Split to lines'], ['join', 'Join lines'], ['dedupe', 'Dedupe lines'], ['fuzzy-dedupe', 'Fuzzy dedupe lines'], ['csv-to-json', 'CSV / TSV → JSON'], ['json-to-csv', 'JSON → CSV / TSV'], ['lines-to-json', 'Lines → JSON array'], ['json-to-lines', 'JSON array → lines'], ['field-map', 'Field rename / map'], ['join-keys', 'Join JSON arrays on key'], ['yaml-to-json', 'YAML → JSON'], ['json-to-yaml', 'JSON → YAML'], ['xml-to-json', 'XML → JSON'], ['html-to-text', 'HTML → text'], ['template', 'Text template']];
    host.innerHTML = '<div class="nx-transform-panel">' +
      '<div class="nx-inspector-field"><label class="nx-inspector-field-label" for="nx-tr-op-' + id + '">Operation</label><select class="nx-inspector-field-input" id="nx-tr-op-' + id + '">' +
      ops.map(function (o) { return '<option value="' + o[0] + '"' + (cfg.op === o[0] ? ' selected' : '') + '>' + escHtml(o[1]) + '</option>'; }).join('') +
      '</select></div>' +
      '<div class="nx-inspector-field" id="nx-tr-path-field-' + id + '"><label class="nx-inspector-field-label" for="nx-tr-path-' + id + '">JSON path / field</label><input type="text" class="nx-inspector-field-input" id="nx-tr-path-' + id + '" value="' + escHtml(cfg.path) + '" placeholder="$.user.email or items[0].name" autocomplete="off"></div>' +
      '<div class="nx-inspector-field" id="nx-tr-pattern-field-' + id + '"><label class="nx-inspector-field-label" for="nx-tr-pattern-' + id + '">Regex pattern</label><input type="text" class="nx-inspector-field-input" id="nx-tr-pattern-' + id + '" value="' + escHtml(cfg.pattern) + '" placeholder="[\\\\w.]+@[\\\\w.]+" autocomplete="off"></div>' +
      '<div class="nx-logic-row">' +
        '<div class="nx-inspector-field" id="nx-tr-flags-field-' + id + '"><label class="nx-inspector-field-label" for="nx-tr-flags-' + id + '">Regex flags</label><input type="text" class="nx-inspector-field-input" id="nx-tr-flags-' + id + '" value="' + escHtml(cfg.flags) + '" placeholder="g" maxlength="8"></div>' +
        '<div class="nx-inspector-field" id="nx-tr-group-field-' + id + '"><label class="nx-inspector-field-label" for="nx-tr-group-' + id + '">Capture group</label><input type="text" class="nx-inspector-field-input" id="nx-tr-group-' + id + '" value="' + escHtml(cfg.group) + '" placeholder="0" maxlength="10"></div>' +
      '</div>' +
      '<div class="nx-logic-row">' +
        '<div class="nx-inspector-field" id="nx-tr-delim-field-' + id + '"><label class="nx-inspector-field-label" for="nx-tr-delim-' + id + '">Delimiter</label><input type="text" class="nx-inspector-field-input" id="nx-tr-delim-' + id + '" value="' + escHtml(cfg.delimiter) + '" placeholder="," maxlength="8"></div>' +
        '<label class="nx-logic-check" id="nx-tr-header-field-' + id + '"><input type="checkbox" id="nx-tr-header-' + id + '"' + (cfg.hasHeader ? ' checked' : '') + '> First row is header</label>' +
      '</div>' +
      '<div class="nx-inspector-field" id="nx-tr-template-field-' + id + '"><label class="nx-inspector-field-label" for="nx-tr-template-' + id + '">Template / replacement</label><input type="text" class="nx-inspector-field-input" id="nx-tr-template-' + id + '" value="' + escHtml(cfg.template) + '" placeholder="{{input}} · {{json:field}} · {{upper:input}}"></div>' +
      '<div class="nx-inspector-field" id="nx-tr-map-field-' + id + '"><label class="nx-inspector-field-label" for="nx-tr-map-' + id + '">Field mappings (one old=new per line)</label><textarea class="nx-inspector-field-input" id="nx-tr-map-' + id + '" rows="2" placeholder="email=contactEmail&#10;name=fullName">' + escHtml(cfg.map) + '</textarea></div>' +
      '<div class="nx-logic-row">' +
        '<div class="nx-inspector-field" id="nx-tr-key-field-' + id + '"><label class="nx-inspector-field-label" for="nx-tr-key-' + id + '">Join key field</label><input type="text" class="nx-inspector-field-input" id="nx-tr-key-' + id + '" value="' + escHtml(cfg.key) + '" placeholder="id" autocomplete="off"></div>' +
        '<div class="nx-inspector-field" id="nx-tr-threshold-field-' + id + '"><label class="nx-inspector-field-label" for="nx-tr-threshold-' + id + '">Fuzzy threshold (0–1)</label><input type="number" class="nx-inspector-field-input" id="nx-tr-threshold-' + id + '" value="' + escHtml(String(cfg.threshold)) + '" min="0" max="1" step="0.05"></div>' +
      '</div>' +
      '<div class="nx-logic-note" id="nx-tr-hint-' + id + '"></div>' +
    '</div>';
    var fields = {
      op: host.querySelector('#nx-tr-op-' + id), path: host.querySelector('#nx-tr-path-' + id),
      pattern: host.querySelector('#nx-tr-pattern-' + id), flags: host.querySelector('#nx-tr-flags-' + id),
      group: host.querySelector('#nx-tr-group-' + id), delimiter: host.querySelector('#nx-tr-delim-' + id),
      hasHeader: host.querySelector('#nx-tr-header-' + id), template: host.querySelector('#nx-tr-template-' + id),
      map: host.querySelector('#nx-tr-map-' + id), key: host.querySelector('#nx-tr-key-' + id), threshold: host.querySelector('#nx-tr-threshold-' + id),
      pathField: host.querySelector('#nx-tr-path-field-' + id), patternField: host.querySelector('#nx-tr-pattern-field-' + id),
      flagsField: host.querySelector('#nx-tr-flags-field-' + id), groupField: host.querySelector('#nx-tr-group-field-' + id),
      delimField: host.querySelector('#nx-tr-delim-field-' + id), headerField: host.querySelector('#nx-tr-header-field-' + id),
      templateField: host.querySelector('#nx-tr-template-field-' + id), mapField: host.querySelector('#nx-tr-map-field-' + id),
      keyField: host.querySelector('#nx-tr-key-field-' + id), thresholdField: host.querySelector('#nx-tr-threshold-field-' + id), hint: host.querySelector('#nx-tr-hint-' + id)
    };
    function updateVisibility() {
      var op = fields.op.value;
      var isJson = op === 'json-field';
      var isRegexEx = op === 'regex-extract';
      var isRegexRep = op === 'regex-replace';
      var isDelim = op === 'split' || op === 'join' || op === 'csv-to-json' || op === 'json-to-csv';
      if (fields.pathField) fields.pathField.hidden = !isJson;
      if (fields.patternField) fields.patternField.hidden = !(isRegexEx || isRegexRep);
      if (fields.flagsField) fields.flagsField.hidden = !(isRegexEx || isRegexRep);
      if (fields.groupField) fields.groupField.hidden = !isRegexEx;
      if (fields.delimField) fields.delimField.hidden = !isDelim;
      if (fields.headerField) fields.headerField.hidden = op !== 'csv-to-json';
      if (fields.templateField) fields.templateField.hidden = !(op === 'template' || isRegexRep);
      if (fields.mapField) fields.mapField.hidden = op !== 'field-map';
      if (fields.keyField) fields.keyField.hidden = op !== 'join-keys';
      if (fields.thresholdField) fields.thresholdField.hidden = op !== 'fuzzy-dedupe';
      if (fields.hint) {
        var hints = {
          'json-field': 'Parses JSON and outputs the value at the path. Nested values become compact JSON.',
          'regex-extract': 'Extracts matching text. Use flags g for all matches; each match is written on its own line.',
          'regex-replace': 'Replaces regex matches with the replacement text (supports $1 capture references).',
          split: 'Splits input by the delimiter into trimmed lines.',
          join: 'Joins input lines with the delimiter. Use \\n for a newline.',
          dedupe: 'Removes duplicate lines while preserving order.',
          'csv-to-json': 'Parses CSV/TSV text into a JSON array, using the first row as field names when enabled.',
          'json-to-csv': 'Converts a JSON array of objects or arrays to CSV/TSV.',
          'lines-to-json': 'Turns text lines into a JSON string array.',
          'json-to-lines': 'Turns a JSON array into newline-separated values.',
          template: 'Template tokens: {{input}}, {{input.length}}, {{firstLine}}, {{upper:input}}, {{lower:input}}, {{trim:input}}, {{json:path}}.',
          'yaml-to-json': 'Parses basic YAML mappings, nested blocks and lists into JSON. Supports scalars, quotes and inline arrays.',
          'json-to-yaml': 'Emits compact YAML from JSON data.',
          'xml-to-json': 'Parses XML into JSON. Attributes are prefixed with @ and repeated child elements become arrays.',
          'html-to-text': 'Extracts visible text from HTML and drops scripts, styles and templates.',
          'field-map': 'Renames JSON keys in objects and arrays. Use one old=new mapping per line; unmapped keys are kept.',
          'fuzzy-dedupe': 'Keeps the first line and drops later lines whose bigram similarity is at or above the threshold.',
          'join-keys': 'Merges two JSON arrays on a key. Pipe two arrays in, or feed {"left":[...],"right":[...]} as one JSON value.'
        };
        fields.hint.textContent = hints[op] || '';
      }
    }
    function collect() {
      if (isNodeReadOnly(node)) { denyNodeReadOnly(node); return; }
      var next = sanitizeNodeTransform('transform-tab', node.data.transform);
      next.op = fields.op.value;
      next.path = fields.path ? fields.path.value : '';
      next.pattern = fields.pattern ? fields.pattern.value : '';
      next.flags = fields.flags ? fields.flags.value : 'g';
      next.group = fields.group ? fields.group.value : '0';
      next.delimiter = fields.delimiter ? fields.delimiter.value : ',';
      next.hasHeader = !!(fields.hasHeader && fields.hasHeader.checked);
      next.template = fields.template ? fields.template.value : '';
      next.map = fields.map ? fields.map.value : '';
      next.key = fields.key ? fields.key.value : 'id';
      next.threshold = fields.threshold ? fields.threshold.value : 0.85;
      node.data.transform = sanitizeNodeTransform('transform-tab', next);
      var sub = canvas ? canvas.querySelector('.nx-node[data-node-id="' + id + '"] .nx-node-sub') : null;
      if (sub) sub.textContent = nodeDisplaySub(node);
      scheduleSave();
    }
    fields.op.addEventListener('change', function () { updateVisibility(); collect(); });
    ['path', 'pattern', 'flags', 'group', 'delimiter', 'template', 'map', 'key', 'threshold'].forEach(function (k) {
      if (fields[k]) fields[k].addEventListener('input', collect);
    });
    if (fields.hasHeader) fields.hasHeader.addEventListener('change', collect);
    updateVisibility();
  }

  function renderTablePanel(node, host) {
    if (!host || !node) return;
    if (!node.data) node.data = {};
    var t = sanitizeNodeTable(node.data.table);
    node.data.table = t;
    var id = node.id;
    host.innerHTML = '<div class="nx-table-panel">' +
      '<div class="nx-table-toolbar">' +
        '<select class="nx-inspector-field-input nx-table-mode" id="nx-table-mode-' + id + '" aria-label="Table output format">' +
          [['csv', 'Output CSV'], ['tsv', 'Output TSV'], ['json', 'Output JSON'], ['markdown', 'Output Markdown']].map(function (o) { return '<option value="' + o[0] + '"' + (t.outputMode === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') +
        '</select>' +
        '<button type="button" class="nx-btn nx-btn-sm nx-btn-outline" data-table-addrow>+ Row</button>' +
        '<button type="button" class="nx-btn nx-btn-sm nx-btn-outline" data-table-addcol>+ Column</button>' +
        '<button type="button" class="nx-btn nx-btn-sm nx-btn-outline" data-table-delcol>− Column</button>' +
      '</div>' +
      '<label class="nx-logic-check"><input type="checkbox" id="nx-table-auto-' + id + '"' + (t.autoImport ? ' checked' : '') + '> Import pipeline input as table rows on run</label>' +
      '<div class="nx-table-scroll"><table class="nx-table-grid"><thead><tr>' +
        t.columns.map(function (c, ci) { return '<th><input type="text" data-table-col="' + ci + '" value="' + escHtml(c) + '" aria-label="Column ' + (ci + 1) + '"></th>'; }).join('') +
        '<th class="nx-table-rowhead"></th></tr></thead><tbody>' +
        t.rows.map(function (r, ri) {
          return '<tr>' + t.columns.map(function (_, ci) { return '<td><input type="text" data-table-cell="' + ri + '-' + ci + '" value="' + escHtml(r[ci] == null ? '' : r[ci]) + '"></td>'; }).join('') +
            '<td class="nx-table-rowhead"><button type="button" class="nx-table-delrow" data-table-delrow="' + ri + '" title="Delete row" aria-label="Delete row">×</button></td></tr>';
        }).join('') +
      '</tbody></table></div>' +
      '<div class="nx-inspector-field"><label class="nx-inspector-field-label" for="nx-table-note-' + id + '">Notebook note (Markdown)</label><textarea class="nx-inspector-field-input" id="nx-table-note-' + id + '" rows="3" placeholder="Findings, assumptions, next steps…">' + escHtml(t.note) + '</textarea></div>' +
      '<div class="nx-table-actions">' +
        '<button type="button" class="nx-btn nx-btn-sm nx-btn-outline" data-table-load>Load from pipeline input</button>' +
        '<button type="button" class="nx-btn nx-btn-sm nx-btn-outline" data-table-export-csv>Export CSV</button>' +
        '<button type="button" class="nx-btn nx-btn-sm nx-btn-outline" data-table-export-md>Export Markdown</button>' +
        '<button type="button" class="nx-btn nx-btn-sm nx-btn-outline" data-table-clear>Clear rows</button>' +
      '</div>' +
      '<div class="nx-inspector-hint">' + t.rows.length + ' row' + (t.rows.length === 1 ? '' : 's') + ' × ' + t.columns.length + ' columns · output as ' + String(t.outputMode).toUpperCase() + '. Drop or pipe CSV/JSON into this node to import rows on run.</div>' +
    '</div>';
    function rerender() { renderTablePanel(node, host); }
    function saveTable() {
      if (isNodeReadOnly(node)) { denyNodeReadOnly(node); return; }
      node.data.table = sanitizeNodeTable(node.data.table);
      var sub = canvas ? canvas.querySelector('.nx-node[data-node-id="' + id + '"] .nx-node-sub') : null;
      if (sub) sub.textContent = nodeDisplaySub(node);
      scheduleSave();
    }
    var modeSel = host.querySelector('#nx-table-mode-' + id);
    if (modeSel) modeSel.addEventListener('change', function () { node.data.table.outputMode = modeSel.value; saveTable(); rerender(); });
    var autoBox = host.querySelector('#nx-table-auto-' + id);
    if (autoBox) autoBox.addEventListener('change', function () { node.data.table.autoImport = !!autoBox.checked; saveTable(); });
    host.querySelectorAll('[data-table-col]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var ci = parseInt(inp.getAttribute('data-table-col'), 10);
        node.data.table.columns[ci] = inp.value.slice(0, 80);
        saveTable();
      });
    });
    host.querySelectorAll('[data-table-cell]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var parts = String(inp.getAttribute('data-table-cell')).split('-');
        var ri = parseInt(parts[0], 10), ci = parseInt(parts[1], 10);
        if (!node.data.table.rows[ri]) return;
        node.data.table.rows[ri][ci] = inp.value.slice(0, 1000);
        saveTable();
      });
    });
    host.querySelectorAll('[data-table-delrow]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var ri = parseInt(btn.getAttribute('data-table-delrow'), 10);
        node.data.table.rows.splice(ri, 1);
        if (!node.data.table.rows.length) node.data.table.rows.push(node.data.table.columns.map(function () { return ''; }));
        saveTable(); rerender();
      });
    });
    var addRowBtn = host.querySelector('[data-table-addrow]');
    if (addRowBtn) addRowBtn.addEventListener('click', function () { node.data.table.rows.push(node.data.table.columns.map(function () { return ''; })); saveTable(); rerender(); });
    var addColBtn = host.querySelector('[data-table-addcol]');
    if (addColBtn) addColBtn.addEventListener('click', function () {
      if (node.data.table.columns.length >= 12) { showToast('Maximum 12 columns', 'warn'); return; }
      node.data.table.columns.push('Column ' + (node.data.table.columns.length + 1));
      node.data.table.rows.forEach(function (r) { r.push(''); });
      saveTable(); rerender();
    });
    var delColBtn = host.querySelector('[data-table-delcol]');
    if (delColBtn) delColBtn.addEventListener('click', function () {
      if (node.data.table.columns.length <= 2) { showToast('A table needs at least 2 columns', 'warn'); return; }
      node.data.table.columns.pop();
      node.data.table.rows.forEach(function (r) { r.pop(); });
      saveTable(); rerender();
    });
    var noteField = host.querySelector('#nx-table-note-' + id);
    if (noteField) noteField.addEventListener('input', function () { node.data.table.note = noteField.value.slice(0, 4000); saveTable(); });
    var loadBtn = host.querySelector('[data-table-load]');
    if (loadBtn) loadBtn.addEventListener('click', function () {
      var src = node.data.input != null ? String(node.data.input) : '';
      if (!src.trim()) {
        var linked = (node.inputs || []).map(function (inp) { var n = nodes.find(function (x) { return x.id === inp.from; }); return n && n.data ? nodePortOutputValue(n, inp.fromPort || 'output') : ''; }).filter(function (v) { return String(v).trim() !== ''; })[0] || '';
        src = linked;
      }
      if (!src.trim()) { showToast('No pipeline input to load from', 'warn'); return; }
      var parsed = parseTableInput(src, detectTableDelimiter(src), true);
      if (!parsed) { showToast('Could not parse input as a table', 'error'); return; }
      node.data.table.columns = parsed.columns.slice(0, 12);
      node.data.table.rows = parsed.rows.slice(0, 250);
      saveTable(); rerender();
      showToast('Loaded ' + node.data.table.rows.length + ' row(s) into table', 'success');
    });
    function downloadTable(text, filename) {
      try {
        var blob = new Blob([text], { type: 'application/octet-stream' });
        var url = URL.createObjectURL(blob); var a = document.createElement('a');
        a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 1000);
      } catch (e) { showToast('Could not export table', 'error'); }
    }
    var expCsv = host.querySelector('[data-table-export-csv]');
    if (expCsv) expCsv.addEventListener('click', function () { downloadTable(formatTableOutput(node.data.table, 'csv', false), 'hugin-table-' + new Date().toISOString().slice(0, 10) + '.csv'); showToast('Table exported as CSV', 'success'); });
    var expMd = host.querySelector('[data-table-export-md]');
    if (expMd) expMd.addEventListener('click', function () { downloadTable(formatTableOutput(node.data.table, 'markdown', true), 'hugin-notebook-' + new Date().toISOString().slice(0, 10) + '.md'); showToast('Notebook exported as Markdown', 'success'); });
    var clearBtn = host.querySelector('[data-table-clear]');
    if (clearBtn) clearBtn.addEventListener('click', function () {
      node.data.table.rows = [node.data.table.columns.map(function () { return ''; })];
      saveTable(); rerender();
    });
  }

  /* ---------- Graph health / lint ---------- */
  function analyzeGraphHealth() {
    var issues = [];
    var seenNodes = {};
    nodes.forEach(function (n) { seenNodes[n.id] = true; });
    var seenConn = {};
    connections.forEach(function (c) {
      var e = logicalConnectionEnds(c);
      if (!seenNodes[e.src] || !seenNodes[e.dst]) return;
      var key = e.src + '|' + e.srcPort + '|' + e.dst + '|' + e.dstPort;
      if (seenConn[key]) {
        issues.push({ severity: 'error', type: 'duplicate-link', nodeId: e.src, title: 'Duplicate connection', detail: 'Two links connect the same ports between ' + nodeDisplayTitle(nodes.find(function (n) { return n.id === e.src; })) + ' and ' + nodeDisplayTitle(nodes.find(function (n) { return n.id === e.dst; })) + '.' });
      }
      seenConn[key] = true;
    });
    /* cycle detection (Kahn) */
    var indeg = {}, outAdj = {};
    nodes.forEach(function (n) { indeg[n.id] = 0; outAdj[n.id] = []; });
    connections.forEach(function (c) {
      var e = logicalConnectionEnds(c);
      if (!seenNodes[e.src] || !seenNodes[e.dst]) return;
      outAdj[e.src].push(e.dst);
      indeg[e.dst] = (indeg[e.dst] || 0) + 1;
    });
    var queue = nodes.filter(function (n) { return indeg[n.id] === 0; }).map(function (n) { return n.id; });
    var visited = {};
    while (queue.length) {
      var cur = queue.shift();
      if (visited[cur]) continue;
      visited[cur] = true;
      (outAdj[cur] || []).forEach(function (to) {
        indeg[to] -= 1;
        if (indeg[to] === 0) queue.push(to);
      });
    }
    var cycleNodes = nodes.filter(function (n) { return !visited[n.id]; });
    if (cycleNodes.length) {
      issues.push({ severity: 'error', type: 'cycle', nodeId: cycleNodes[0].id, title: 'Workflow loop detected', detail: cycleNodes.length + ' node' + (cycleNodes.length === 1 ? '' : 's') + ' are part of a loop: ' + cycleNodes.map(nodeDisplayTitle).join(' → ') + '.' });
    }
    nodes.forEach(function (n) {
      var title = nodeDisplayTitle(n);
      var inCount = (n.inputs || []).length;
      var outCount = (n.outputs || []).length;
      if (nodes.length > 1 && !inCount && !outCount) {
        issues.push({ severity: 'warn', type: 'isolated', nodeId: n.id, title: 'Isolated node', detail: title + ' has no incoming or outgoing connections.' });
      }
      var lastStatus = nodeLastRunStatus(n);
      var runs = sanitizeNodeRuns(n.data && n.data.runs);
      if (lastStatus === 'error') {
        issues.push({ severity: 'error', type: 'last-run-error', nodeId: n.id, title: 'Last run failed', detail: title + ': ' + ((runs[0] && runs[0].error) || 'Unknown error') });
      } else if (lastStatus === 'needs-input') {
        issues.push({ severity: 'warn', type: 'last-run-needs-input', nodeId: n.id, title: 'Last run needed input', detail: title + ' has not received the pipeline input it requires.' });
      }
      if (isLogicNode(n)) {
        var cfg = sanitizeNodeLogic(n.tab, n.data && n.data.logic) || defaultLogicConfig(n.tab);
        if (logicConditionNeedsValue(cfg.op) && !String(cfg.value || '').trim()) {
          issues.push({ severity: 'warn', type: 'logic-config', nodeId: n.id, title: 'Logic rule is incomplete', detail: title + ' needs a compare value before it can route input.' });
        }
        if (n.tab === 'logic-switch' && !cfg.cases.some(function (c) { return String(c).trim() !== ''; })) {
          issues.push({ severity: 'warn', type: 'logic-config', nodeId: n.id, title: 'Switch has no case values', detail: title + ' will always route to Default until a case value is entered.' });
        }
      }
      if (isTransformNode(n)) {
        var tcfg = sanitizeNodeTransform('transform-tab', n.data && n.data.transform) || defaultTransformConfig();
        if (tcfg.op === 'json-field' && !String(tcfg.path || '').trim()) {
          issues.push({ severity: 'warn', type: 'transform-config', nodeId: n.id, title: 'Transform path is empty', detail: title + ' needs a JSON path such as $.field before it can extract data.' });
        }
        if ((tcfg.op === 'regex-extract' || tcfg.op === 'regex-replace') && !String(tcfg.pattern || '').trim()) {
          issues.push({ severity: 'warn', type: 'transform-config', nodeId: n.id, title: 'Transform regex is missing', detail: title + ' needs a regex pattern.' });
        }
        if (tcfg.op === 'template' && !String(tcfg.template || '').trim()) {
          issues.push({ severity: 'warn', type: 'transform-config', nodeId: n.id, title: 'Transform template is empty', detail: title + ' needs a template or constant value.' });
        }
      }
      if (isSubflowNode(n)) {
        var sf = subflows.filter(function (x) { return x.id === n.data.subflowId; })[0];
        if (!sf) {
          issues.push({ severity: 'error', type: 'subflow-missing', nodeId: n.id, title: 'Missing subworkflow', detail: title + ' references a component that is not in the local subworkflow library.' });
        } else if ((n.data.subflowVersion || 0) && Number(n.data.subflowVersion) !== Number(sf.version)) {
          issues.push({ severity: 'info', type: 'subflow-version', nodeId: n.id, title: 'Subworkflow has a newer version', detail: title + ' uses v' + n.data.subflowVersion + ' but v' + sf.version + ' is available. Expand or re-pack to update.' });
        }
      }
      var runner = MODULE_RUNNERS[n.tab];
      if (runner && runner.requiresInput) {
        var manual = n.data && n.data.input != null ? String(n.data.input).trim() : '';
        var fromUpstream = false;
        (n.inputs || []).forEach(function (inp) {
          var src = nodes.find(function (x) { return x.id === inp.from; });
          if (src && nodePortOutputValue(src, inp.fromPort || 'output').trim() !== '') fromUpstream = true;
        });
        if (!manual && !fromUpstream) {
          issues.push({ severity: 'warn', type: 'missing-input', nodeId: n.id, title: 'Missing required input', detail: title + ' needs pipeline input or an upstream node with output before it can run.' });
        }
      }
      if (n.data && n.data.output && (n.inputs || []).length) {
        var ownRun = n.data.lastRun ? Date.parse(n.data.lastRun) : 0;
        var newerUpstream = null;
        (n.inputs || []).forEach(function (inp) {
          var src = nodes.find(function (x) { return x.id === inp.from; });
          if (!src || !src.data || !src.data.lastRun) return;
          var t = Date.parse(src.data.lastRun);
          if (isFinite(t) && t > ownRun) newerUpstream = src;
        });
        if (newerUpstream) {
          issues.push({ severity: 'info', type: 'stale-output', nodeId: n.id, title: 'Output may be stale', detail: title + ' has an output older than upstream node ' + nodeDisplayTitle(newerUpstream) + '.' });
        }
      }
    });
    return issues;
  }

  function closeGraphHealthPanel() {
    if (healthPanelEl && healthPanelEl.parentNode) healthPanelEl.parentNode.removeChild(healthPanelEl);
    healthPanelEl = null;
    var rf = lastFocusBeforeHealth; lastFocusBeforeHealth = null;
    if (rf && rf.focus && rf.isConnected) { try { rf.focus({ preventScroll: true }); } catch (e) {} }
  }

  function renderGraphHealthPanel() {
    if (!healthPanelEl) return;
    var body = healthPanelEl.querySelector('#nx-health-body');
    var summary = healthPanelEl.querySelector('#nx-health-summary');
    if (!body) return;
    var issues = analyzeGraphHealth();
    var counts = { error: 0, warn: 0, info: 0 };
    issues.forEach(function (it) { counts[it.severity] = (counts[it.severity] || 0) + 1; });
    if (summary) {
      summary.innerHTML = '<span class="nx-health-pill error">' + counts.error + ' error' + (counts.error === 1 ? '' : 's') + '</span>' +
        '<span class="nx-health-pill warn">' + counts.warn + ' warning' + (counts.warn === 1 ? '' : 's') + '</span>' +
        '<span class="nx-health-pill info">' + counts.info + ' note' + (counts.info === 1 ? '' : 's') + '</span>';
    }
    if (!issues.length) {
      body.innerHTML = '<div class="nx-template-empty nx-health-clear">Graph looks healthy — no missing inputs, loops or stale outputs detected.</div>';
      return;
    }
    var order = { error: 0, warn: 1, info: 2 };
    issues.sort(function (a, b) { return (order[a.severity] || 9) - (order[b.severity] || 9); });
    body.innerHTML = issues.map(function (it) {
      var node = nodes.find(function (n) { return n.id === it.nodeId; });
      return '<div class="nx-health-row ' + it.severity + '">' +
        '<span class="nx-health-dot" aria-hidden="true"></span>' +
        '<div class="nx-health-copy"><strong>' + escHtml(it.title) + '</strong>' +
        '<span>' + escHtml(it.detail) + '</span>' +
        (node ? '<em>' + escHtml((TABS[node.tab] && TABS[node.tab].group) || 'Node') + ' · ' + escHtml(node.tab) + '</em>' : '') +
        '</div>' +
        (node ? '<button type="button" class="nx-template-btn" data-health-show="' + escHtml(it.nodeId) + '">Show node</button>' : '') +
      '</div>';
    }).join('');
  }

  function openGraphHealthPanel() {
    if (healthPanelEl) { renderGraphHealthPanel(); return; }
    lastFocusBeforeHealth = document.activeElement;
    healthPanelEl = document.createElement('div');
    healthPanelEl.className = 'nx-template-overlay nx-health-overlay';
    healthPanelEl.innerHTML =
      '<div class="nx-template-box" role="dialog" aria-modal="true" aria-label="Graph health">' +
        '<div class="nx-template-head"><div><div class="nx-template-eyebrow">HUGIN NODES // HEALTH</div><h3>Graph health &amp; lint</h3></div><button type="button" class="nx-template-close" aria-label="Close graph health">×</button></div>' +
        '<div id="nx-health-summary" class="nx-health-summary"></div>' +
        '<div id="nx-health-body" class="nx-health-list"></div>' +
        '<div class="nx-template-actions"><button type="button" class="nx-template-btn" data-health-refresh>Re-run check</button><button type="button" class="nx-template-btn" data-health-focus>Focus issue nodes</button><span class="nx-template-msg">Local checks · no data leaves this device</span></div>' +
      '</div>';
    document.body.appendChild(healthPanelEl);
    healthPanelEl.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.target === healthPanelEl || e.target.closest('.nx-template-close')) { closeGraphHealthPanel(); return; }
      if (e.target.closest('[data-health-refresh]')) { renderGraphHealthPanel(); showToast('Graph health re-checked', 'info'); return; }
      if (e.target.closest('[data-health-focus]')) {
        var issues = analyzeGraphHealth();
        var ids = {};
        issues.forEach(function (it) { if (it.nodeId) ids[it.nodeId] = true; });
        if (!Object.keys(ids).length) { showToast('No issue nodes to focus', 'info'); return; }
        closeGraphHealthPanel();
        setFocusFilter(ids, 'graph health issues');
        return;
      }
      var show = e.target.closest('[data-health-show]');
      if (show) {
        var id = show.getAttribute('data-health-show');
        closeGraphHealthPanel();
        if (nodes.some(function (n) { return n.id === id; })) {
          setSingleSelection(id);
          render();
          centerNode(id);
          openInspector(id, true);
        }
      }
    });
    healthPanelEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeGraphHealthPanel(); return; }
      trapFocusIn(healthPanelEl, e);
    });
    renderGraphHealthPanel();
    setTimeout(function () { var c = healthPanelEl ? healthPanelEl.querySelector('.nx-template-close') : null; if (c) c.focus(); }, 0);
  }

  /* ---------- Node presets / variants ---------- */
  function cleanVariantRaw(v) {
    if (!v || typeof v !== 'object' || !TABS[v.tab]) return null;
    var trig = sanitizeNodeTrigger(v.trigger);
    return {
      id: String(v.id || ('var_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5))),
      name: String(v.name || 'Node preset').trim().slice(0, 60) || 'Node preset',
      tab: v.tab,
      tool: v.tool != null ? String(v.tool) : '',
      toolTitle: v.toolTitle != null ? String(v.toolTitle) : '',
      action: v.action != null ? String(v.action) : '',
      label: v.label != null ? String(v.label) : '',
      input: v.input != null ? String(v.input).slice(0, 4000) : '',
      tags: sanitizeNodeTags(v.tags),
      note: sanitizeNodeNote(v.note),
      bypassed: !!v.bypassed,
      trigger: trig,
      logic: sanitizeNodeLogic(v.tab, v.logic),
      subflowId: sanitizeSubflowId(v.subflowId),
      subflowVersion: sanitizeSubflowVersion(v.subflowVersion),
          transform: sanitizeNodeTransform(v.tab, v && v.transform),
          outputMap: sanitizeOutputMap(v && v.outputMap),
          table: sanitizeNodeTable(v && v.table),
          sensitive: sanitizeSensitiveFlag(v && v.sensitive),
          batch: sanitizeBatchConfig(v && v.batch)
    };
  }

  function loadVariants() {
    try {
      var raw = localStorage.getItem(VARIANTS_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      variants = Array.isArray(arr) ? arr.map(cleanVariantRaw).filter(Boolean).slice(0, 40) : [];
    } catch (e) { variants = []; }
  }

  function saveVariants() {
    try { localStorage.setItem(VARIANTS_KEY, JSON.stringify(variants.slice(0, 40))); } catch (e) {}
  }

  function saveNodeVariantPrompt(nodeId) {
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node) return;
    var suggested = nodeDisplayTitle(node) + (node.data && node.data.label ? '' : ' preset');
    openTextPrompt('Save node preset', 'Preset name…', suggested, function (value) {
      var name = String(value || '').trim().slice(0, 60);
      if (!name) { showToast('Enter a preset name', 'warn'); return; }
      var d = node.data || {};
      var variant = cleanVariantRaw({
        name: name, tab: node.tab,
        tool: d.tool, toolTitle: d.toolTitle, action: d.action,
        label: d.label, input: d.input, tags: d.tags, note: d.note,
        bypassed: d.bypassed, trigger: d.trigger, logic: d.logic,
        subflowId: d.subflowId, subflowVersion: d.subflowVersion,
        transform: d.transform, outputMap: d.outputMap, table: d.table, sensitive: d.sensitive, batch: d.batch
      });
      if (!variant) return;
      variants.unshift(variant);
      variants = variants.slice(0, 40);
      saveVariants();
      showToast('Saved node preset: ' + variant.name, 'success');
      announce('Saved node preset ' + variant.name);
    });
  }

  function applyNodeVariant(variant) {
    if (!graphWriteAllowed('add node presets')) return;
    if (!variant || !TABS[variant.tab]) return;
    var rect = canvasWrap.getBoundingClientRect();
    var visW = visibleCanvasWidth(true);
    var baseX = (visW / 2 - panX) / zoom - 132;
    var baseY = (rect.height / 2 - panY) / zoom - 100;
    var spot = findFreeSpot(baseX, baseY);
    var node = addNode(variant.tab, spot.x, spot.y, { tool: variant.tool, toolTitle: variant.toolTitle, action: variant.action });
    if (!node) return;
    node.data = {
      input: variant.input, output: '', label: variant.label,
      tool: variant.tool, toolTitle: variant.toolTitle, action: variant.action,
      lastRun: '', runs: [], tags: sanitizeNodeTags(variant.tags), note: sanitizeNodeNote(variant.note),
      bypassed: !!variant.bypassed, trigger: sanitizeNodeTrigger(variant.trigger),
      pinnedOutput: '', comments: [], locked: false, lockedBy: '',
      logic: sanitizeNodeLogic(variant.tab, variant.logic),
      branch: '', subflowId: sanitizeSubflowId(variant.subflowId),
          subflowVersion: sanitizeSubflowVersion(variant.subflowVersion),
          transform: sanitizeNodeTransform(variant.tab, variant && variant.transform),
          outputMap: sanitizeOutputMap(variant && variant.outputMap),
          table: sanitizeNodeTable(variant && variant.table),
          sensitive: sanitizeSensitiveFlag(variant && variant.sensitive),
          batch: sanitizeBatchConfig(variant && variant.batch)
    };
    setSingleSelection(node.id);
    render();
    applyNodeInputToModule(node);
    openInspector(node.id, true);
    scheduleSave();
    showToast('Added node preset: ' + variant.name, 'success');
    announce('Added node preset ' + variant.name);
  }

  function renderVariantDialog() {
    if (!variantDialogEl) return;
    var list = variantDialogEl.querySelector('#nx-variant-list');
    if (!list) return;
    if (!variants.length) {
      list.innerHTML = '<div class="nx-template-empty">No node presets yet. Select a node and choose Save as preset, or use the node menu.</div>';
      return;
    }
    list.innerHTML = variants.map(function (v) {
      return '<div class="nx-template-row">' +
        '<button type="button" class="nx-template-item" data-variant-use="' + escHtml(v.id) + '" title="Add this preset to the canvas">' +
          '<span class="nx-template-dot" aria-hidden="true"></span>' +
          '<span class="nx-template-meta-wrap"><strong>' + escHtml(v.name) + '</strong>' +
          '<span>' + escHtml(TABS[v.tab] ? TABS[v.tab].title : v.tab) + (v.input ? ' · input preset' : '') + (v.tags.length ? ' · ' + escHtml(v.tags.join(', ')) : '') + '</span></span>' +
        '</button>' +
        '<button type="button" class="nx-template-del nx-template-export-one" data-variant-export-one="' + escHtml(v.id) + '" title="Export this preset" aria-label="Export this preset">⇩</button>' +
        '<button type="button" class="nx-template-del" data-variant-del="' + escHtml(v.id) + '" title="Delete preset" aria-label="Delete preset">' + nxMenuIcon('delete') + '</button>' +
      '</div>';
    }).join('');
  }

  function exportOnePreset(id) {
    var v = variants.filter(function (x) { return x.id === id; })[0];
    if (!v) return;
    try {
      var doc = { app: 'Hugin', version: 1, type: 'nodes-presets', presets: [v] };
      if (privacy.redact) doc = redactDeep(doc);
      var blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/octet-stream' });
      var url = URL.createObjectURL(blob); var a = document.createElement('a');
      a.href = url; a.download = 'hugin-node-preset-' + String(v.name || 'preset').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e1) {} }, 1000);
      showToast('Exported preset: ' + v.name, 'success');
    } catch (e2) { showToast('Could not export preset', 'error'); }
  }

  function openVariantDialog() {
    if (variantDialogEl) { renderVariantDialog(); return; }
    lastFocusBeforeVariantDialog = document.activeElement;
    variantDialogEl = document.createElement('div');
    variantDialogEl.className = 'nx-template-overlay nx-variant-overlay';
    variantDialogEl.innerHTML =
      '<div class="nx-template-box" role="dialog" aria-modal="true" aria-label="Node presets">' +
        '<div class="nx-template-head"><div><div class="nx-template-eyebrow">HUGIN NODES // PRESETS</div><h3>Node presets</h3></div><button type="button" class="nx-template-close" aria-label="Close node presets">×</button></div>' +
        '<div class="nx-template-hint">Reusable node setups with module, input, label, tags, note, trigger and bypass state. Presets are local and separate from profiles and cases.</div>' +
        '<div id="nx-variant-list" class="nx-template-list"></div>' +
        '<div class="nx-template-actions"><button type="button" class="nx-template-btn" data-variant-export>Export JSON</button><button type="button" class="nx-template-btn" data-variant-import>Import JSON</button><span id="nx-variant-msg" class="nx-template-msg">' + variants.length + ' preset' + (variants.length === 1 ? '' : 's') + '</span></div>' +
        '<input type="file" id="nx-variant-file" accept=".json,application/json" hidden>' +
      '</div>';
    document.body.appendChild(variantDialogEl);
    variantDialogEl.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.target === variantDialogEl || e.target.closest('.nx-template-close')) { closeVariantDialog(); return; }
      var use = e.target.closest('[data-variant-use]');
      if (use) {
        var v = variants.filter(function (x) { return x.id === use.getAttribute('data-variant-use'); })[0];
        closeVariantDialog();
        if (v) applyNodeVariant(v);
        return;
      }
      var expOne = e.target.closest('[data-variant-export-one]');
      if (expOne) { exportOnePreset(expOne.getAttribute('data-variant-export-one')); return; }
      var del = e.target.closest('[data-variant-del]');
      if (del) {
        variants = variants.filter(function (x) { return x.id !== del.getAttribute('data-variant-del'); });
        saveVariants(); renderVariantDialog();
        showToast('Node preset deleted', 'info');
        return;
      }
      if (e.target.closest('[data-variant-export]')) {
        try {
          var presetDoc = { app: 'Hugin', version: 1, type: 'nodes-presets', presets: variants };
          if (privacy.redact) presetDoc = redactDeep(presetDoc);
          var blob = new Blob([JSON.stringify(presetDoc, null, 2)], { type: 'application/octet-stream' });
          var url = URL.createObjectURL(blob); var a = document.createElement('a');
          a.href = url; a.download = 'hugin-node-presets-' + new Date().toISOString().slice(0, 10) + '.json';
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e1) {} }, 1000);
          showToast('Exported ' + variants.length + ' node presets', 'success');
        } catch (e2) { showToast('Could not export presets', 'error'); }
        return;
      }
      if (e.target.closest('[data-variant-import]')) { var fi = variantDialogEl.querySelector('#nx-variant-file'); if (fi) fi.click(); return; }
    });
    var fileInput = variantDialogEl.querySelector('#nx-variant-file');
    if (fileInput) fileInput.addEventListener('change', function () {
      var f = fileInput.files && fileInput.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var doc = JSON.parse(rd.result);
          var inc = Array.isArray(doc) ? doc : (doc && (Array.isArray(doc.presets) ? doc.presets : (Array.isArray(doc.variants) ? doc.variants : [])));
          var count = 0;
          inc.forEach(function (raw) {
            var v = cleanVariantRaw(raw);
            if (!v) return;
            v.id = 'var_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5);
            variants.unshift(v); count++;
          });
          variants = variants.slice(0, 40);
          saveVariants(); renderVariantDialog();
          showToast('Imported ' + count + ' node preset' + (count === 1 ? '' : 's'), 'success');
        } catch (e3) { showToast('Invalid preset JSON', 'error'); }
        fileInput.value = '';
      };
      rd.readAsText(f);
    });
    variantDialogEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeVariantDialog(); return; }
      trapFocusIn(variantDialogEl, e);
    });
    renderVariantDialog();
    setTimeout(function () { var c = variantDialogEl ? variantDialogEl.querySelector('.nx-template-close') : null; if (c) c.focus(); }, 0);
  }

  function closeVariantDialog() {
    if (variantDialogEl && variantDialogEl.parentNode) variantDialogEl.parentNode.removeChild(variantDialogEl);
    variantDialogEl = null;
    var rf = lastFocusBeforeVariantDialog; lastFocusBeforeVariantDialog = null;
    if (rf && rf.focus && rf.isConnected) { try { rf.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* ---------- Node comments display & graph-level collaboration ---------- */
  function renderNodeComments(node) {
    if (!node) return;
    var host = document.getElementById('nx-comment-list-' + node.id);
    if (!host) return;
    var comments = sanitizeNodeComments(node.data && node.data.comments);
    if (!comments.length) {
      host.innerHTML = '<div class="nx-comment-empty">No comments yet.</div>';
      return;
    }
    host.innerHTML = comments.slice().reverse().map(function (c) {
      var t = c.at;
      try { if (c.at) t = new Date(c.at).toLocaleString(); } catch (e) {}
      return '<div class="nx-comment-item"><div class="nx-comment-meta"><strong>' + escHtml(c.author) + '</strong><span>' + escHtml(t) + '</span>' +
        '<button type="button" class="nx-comment-del" data-comment-del="' + escHtml(c.id) + '" title="Delete comment" aria-label="Delete comment">×</button></div>' +
        '<div class="nx-comment-text">' + escHtml(c.text) + '</div></div>';
    }).join('');
    host.querySelectorAll('[data-comment-del]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var cid = btn.getAttribute('data-comment-del');
        if (!node.data) return;
        node.data.comments = sanitizeNodeComments(node.data.comments).filter(function (x) { return x.id !== cid; });
        renderNodeComments(node);
        renderNodes();
        refreshInspectorValues(node);
        scheduleSave();
      });
    });
  }

  function ensurePresenceId() {
    if (ownPresenceId) return ownPresenceId;
    try {
      var saved = sessionStorage.getItem('hugin_nodes_session_member_v1');
      if (saved) { ownPresenceId = saved; return ownPresenceId; }
    } catch (e) {}
    ownPresenceId = 'm_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    try { sessionStorage.setItem('hugin_nodes_session_member_v1', ownPresenceId); } catch (e1) {}
    return ownPresenceId;
  }

  function readNodePresence() {
    var map = {};
    try {
      var raw = localStorage.getItem(PRESENCE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          Object.keys(parsed).forEach(function (id) {
            var p = parsed[id];
            if (p && p.id && p.id !== ownPresenceId && Date.now() - Number(p.at || 0) < 20000) map[p.id] = p;
          });
        }
      }
    } catch (e) {}
    nodePresenceMap = map;
  }

  function writeNodePresence() {
    if (noTeamsMode) return;
    ensurePresenceId();
    var map = {};
    try {
      var raw = localStorage.getItem(PRESENCE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          Object.keys(parsed).forEach(function (id) {
            var p = parsed[id];
            if (p && p.id && p.id !== ownPresenceId && Date.now() - Number(p.at || 0) < 20000) map[id] = p;
          });
        }
      }
    } catch (e) {}
    var me = null;
    try { if (typeof window.odCollabMe === 'function') me = window.odCollabMe(); } catch (e1) {}
    var activeNodeId = selectedNodeId || selectedIds()[0] || '';
    map[ownPresenceId] = {
      id: ownPresenceId,
      name: (me && me.name) || currentCollabName(),
      color: (me && me.color) || '#0ea5e9',
      nodeId: activeNodeId,
      at: Date.now()
    };
    try { localStorage.setItem(PRESENCE_KEY, JSON.stringify(map)); } catch (e2) {}
    readNodePresence();
    renderNodes();
  }

  function schedulePresenceUpdate() {
    if (presenceDebounce) clearTimeout(presenceDebounce);
    presenceDebounce = setTimeout(function () {
      presenceDebounce = null;
      writeNodePresence();
    }, 260);
  }

  function postNodeCollabEvent(ev) {
    if (!ev) return;
    if (nodesCollabChannel) {
      try { nodesCollabChannel.postMessage(ev); } catch (e) {}
    }
  }

  function initNodeCollabPresence() {
    ensurePresenceId();
    readNodePresence();
    try {
      if (typeof BroadcastChannel === 'function') {
        nodesCollabChannel = new BroadcastChannel('hugin_nodes_collab_v1');
        nodesCollabChannel.onmessage = function (msg) {
          var data = msg && msg.data;
          if (!data) return;
          if (data.type === 'comment') {
            showToast((data.author || 'Team member') + ' commented on ' + (data.nodeTitle || 'a node') + ': ' + (data.text || ''), 'info');
            announce('Remote comment on ' + (data.nodeTitle || 'a node'));
          } else if (data.type === 'share') {
            showToast((data.from || 'Team member') + ' shared ' + (data.count || 0) + ' node' + (data.count === 1 ? '' : 's'), 'info');
          }
        };
      }
    } catch (e1) {}
    window.addEventListener('storage', function (e) {
      if (e && e.key === PRESENCE_KEY) {
        readNodePresence();
        renderNodes();
        if (inspectorNodeId) {
          var n = nodes.find(function (x) { return x.id === inspectorNodeId; });
          if (n) refreshInspectorValues(n);
        }
      }
    });
    window.addEventListener('beforeunload', function () {
      try {
        var raw = localStorage.getItem(PRESENCE_KEY);
        if (!raw) return;
        var parsed = JSON.parse(raw);
        if (parsed && parsed[ownPresenceId]) {
          delete parsed[ownPresenceId];
          localStorage.setItem(PRESENCE_KEY, JSON.stringify(parsed));
        }
      } catch (e2) {}
    });
    if (presenceTimerId) clearInterval(presenceTimerId);
    presenceTimerId = setInterval(function () {
      writeNodePresence();
    }, 5000);
    writeNodePresence();
  }

  function shareSelectionWithTeam() {
    if (noTeamsMode) { showToast('Teams is off for this session', 'warn'); return; }
    var ids = selectedIds();
    if (!ids.length) { showToast('Select a node or group first', 'warn'); return; }
    var clip = buildClipData(ids);
    clip.nodes.forEach(function (cn) {
      var src = nodes.find(function (n) { return n.id === cn.id; });
      cn.data = redactNodeDataForExport(cn.data, !!(src && src.data && src.data.sensitive));
    });
    var idSet = {};
    ids.forEach(function (id) { idSet[id] = true; });
    var sharedGroups = groups.filter(function (g) {
      return (g.nodeIds || []).some(function (id) { return idSet[id]; });
    }).map(function (g) {
      return { id: g.id, name: g.name, color: g.color, collapsed: false, nodeIds: (g.nodeIds || []).filter(function (id) { return idSet[id]; }) };
    }).filter(function (g) { return g.nodeIds.length; });
    var payload = {
      app: 'Hugin', type: 'nodes-share', version: 1,
      from: currentCollabName(), at: new Date().toISOString(),
      nodes: clip.nodes, connections: clip.connections, groups: sharedGroups
    };
    var text = JSON.stringify(payload, null, 2);
    try {
      var arr = JSON.parse(localStorage.getItem(SHARED_KEY) || '[]');
      if (!Array.isArray(arr)) arr = [];
      arr.unshift({ id: 'share_' + Date.now().toString(36), from: payload.from, at: payload.at, count: clip.nodes.length, payload: payload });
      localStorage.setItem(SHARED_KEY, JSON.stringify(arr.slice(0, 12)));
    } catch (e) {}
    copyText(text);
    postNodeCollabEvent({ type: 'share', from: currentCollabName(), count: clip.nodes.length, at: Date.now() });
    scheduleGraphSync();
    showToast('Copied ' + clip.nodes.length + ' node' + (clip.nodes.length === 1 ? '' : 's') + ' with links as a team share payload', 'success');
    announce('Shared selection JSON copied for the team');
  }

  function loadCheckpoints() {
    try {
      var raw = localStorage.getItem(CHECKPOINTS_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      checkpoints = Array.isArray(arr) ? arr.filter(function (cp) { return cp && cp.id && (cp.graph || cp.enc); }).slice(0, 20) : [];
    } catch (e) { checkpoints = []; }
  }

  function saveCheckpoints() {
    try { localStorage.setItem(CHECKPOINTS_KEY, JSON.stringify(checkpoints.slice(0, 20))); } catch (e) {}
  }

  function saveGraphCheckpoint(name) {
    var label = String(name || '').trim().slice(0, 60);
    if (!label) { showToast('Enter a checkpoint name', 'warn'); return null; }
    saveGraph();
    var graph = JSON.parse(JSON.stringify(buildGraphPayload()));
    var cp = {
      id: 'cp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
      name: label,
      at: new Date().toISOString(),
      nodeCount: graph.nodes ? graph.nodes.length : 0,
      connectionCount: graph.connections ? graph.connections.length : 0,
      encrypted: !!privacy.encryptCheckpoints
    };
    if (privacy.encryptCheckpoints) {
      if (!privacy.passphrase) { showToast('Set an encryption passphrase in Privacy & redaction before saving encrypted checkpoints', 'warn'); return null; }
      return encryptLocalObject(graph, privacy.passphrase).then(function (env) {
        cp.enc = env;
        cp.graph = null;
        checkpoints.unshift(cp);
        if (checkpoints.length > 20) checkpoints.length = 20;
        saveCheckpoints();
        return cp;
      }).catch(function () { showToast('Could not encrypt checkpoint', 'error'); return null; });
    }
    cp.graph = graph;
    checkpoints.unshift(cp);
    if (checkpoints.length > 20) checkpoints.length = 20;
    saveCheckpoints();
    return cp;
  }

  function ensureCheckpointDecrypted(cp, onReady) {
    if (!cp) return;
    if (cp.graph) { onReady(); return; }
    if (!cp.enc) { showToast('Checkpoint data is unavailable', 'error'); return; }
    openTextPrompt('Unlock encrypted checkpoint', 'Passphrase', privacy.passphrase || '', function (pass) {
      if (!pass) return;
      decryptLocalObject(cp.enc, pass).then(function (graph) {
        cp.graph = graph;
        privacy.passphrase = pass;
        savePrivacy();
        onReady();
      }).catch(function () { showToast('Wrong passphrase or corrupted checkpoint', 'error'); });
    });
  }

  function checkpointNodeData(tab, d) {
    d = d || {};
    return {
      input: d.input != null ? d.input : '',
      output: d.output != null ? d.output : '',
      label: d.label != null ? d.label : '',
      tool: d.tool != null ? String(d.tool) : '',
      toolTitle: d.toolTitle != null ? String(d.toolTitle) : '',
      action: d.action != null ? String(d.action) : '',
      lastRun: d.lastRun != null ? d.lastRun : '',
      runs: sanitizeNodeRuns(d.runs),
      tags: sanitizeNodeTags(d.tags),
      note: sanitizeNodeNote(d.note),
      bypassed: !!d.bypassed,
      trigger: sanitizeNodeTrigger(d.trigger),
      pinnedOutput: sanitizeNodePinned(d.pinnedOutput),
      comments: sanitizeNodeComments(d.comments),
      locked: !!d.locked,
      lockedBy: sanitizeNodeLockedBy(d.lockedBy),
      logic: sanitizeNodeLogic(tab, d.logic),
      branch: sanitizeNodeBranch(d.branch),
      subflowId: sanitizeSubflowId(d.subflowId),
      subflowVersion: sanitizeSubflowVersion(d.subflowVersion),
      transform: sanitizeNodeTransform(tab, d.transform),
      outputMap: sanitizeOutputMap(d.outputMap),
      table: sanitizeNodeTable(d.table),
      sensitive: sanitizeSensitiveFlag(d.sensitive),
      batch: sanitizeBatchConfig(d.batch),
      breakpoint: !!d.breakpoint
    };
  }

  function nodeDataDiffSignature(d) {
    d = d || {};
    return JSON.stringify({
      input: d.input != null ? String(d.input) : '',
      output: d.output != null ? String(d.output) : '',
      label: d.label != null ? String(d.label) : '',
      tool: d.tool || '', toolTitle: d.toolTitle || '', action: d.action || '',
      tags: sanitizeNodeTags(d.tags), note: sanitizeNodeNote(d.note),
      bypassed: !!d.bypassed, trigger: sanitizeNodeTrigger(d.trigger),
      pinnedOutput: sanitizeNodePinned(d.pinnedOutput),
      comments: sanitizeNodeComments(d.comments),
      locked: !!d.locked, lockedBy: sanitizeNodeLockedBy(d.lockedBy),
      logic: sanitizeNodeLogic(d.tab || '', d.logic),
      subflowId: sanitizeSubflowId(d.subflowId),
      subflowVersion: sanitizeSubflowVersion(d.subflowVersion),
      transform: sanitizeNodeTransform(d.tab || '', d.transform),
      outputMap: sanitizeOutputMap(d.outputMap),
      table: sanitizeNodeTable(d.table),
      sensitive: sanitizeSensitiveFlag(d.sensitive),
      batch: sanitizeBatchConfig(d.batch),
      breakpoint: !!d.breakpoint
    });
  }

  function computeCheckpointDiff(cp) {
    var oldGraph = (cp && cp.graph) || {};
    var oldNodes = Array.isArray(oldGraph.nodes) ? oldGraph.nodes : [];
    var oldConns = Array.isArray(oldGraph.connections) ? oldGraph.connections : [];
    var oldGroups = Array.isArray(oldGraph.groups) ? oldGraph.groups : [];
    var oldSticky = Array.isArray(oldGraph.stickyNotes) ? oldGraph.stickyNotes : [];
    var nowNodes = {}, nowConns = {}, nowGroups = {}, nowSticky = {};
    nodes.forEach(function (n) { nowNodes[n.id] = n; });
    connections.forEach(function (c) { nowConns[c.id] = c; });
    groups.forEach(function (g) { nowGroups[g.id] = g; });
    stickyNotes.forEach(function (sn) { nowSticky[sn.id] = sn; });
    var diff = {
      nodes: { missing: [], changed: [], moved: [], added: [], unchanged: 0 },
      connections: { missing: [], changed: [], added: [], unchanged: 0 },
      groups: { missing: [], changed: [], added: [], unchanged: 0 },
      sticky: { missing: [], changed: [], added: [], unchanged: 0 }
    };
    var oldNodeIds = {};
    oldNodes.forEach(function (old) {
      oldNodeIds[old.id] = true;
      var cur = nowNodes[old.id];
      if (!cur) { diff.nodes.missing.push(old); return; }
      var dataChanged = nodeDataDiffSignature(Object.assign({}, old.data, { tab: old.tab })) !== nodeDataDiffSignature(Object.assign({}, cur.data, { tab: cur.tab }));
      var moved = Number(old.x) !== Number(cur.x) || Number(old.y) !== Number(cur.y) || !!old.isStart !== !!cur.isStart || old.tab !== cur.tab;
      if (dataChanged) diff.nodes.changed.push({ old: old, now: cur });
      else if (moved) diff.nodes.moved.push({ old: old, now: cur });
      else diff.nodes.unchanged += 1;
    });
    nodes.forEach(function (n) { if (!oldNodeIds[n.id]) diff.nodes.added.push(n); });
    var oldConnIds = {};
    oldConns.forEach(function (old) {
      oldConnIds[old.id] = true;
      var cur = nowConns[old.id];
      if (!cur) { diff.connections.missing.push(old); return; }
      if (cur.fromNode !== old.fromNode || cur.fromPort !== old.fromPort || cur.toNode !== old.toNode || cur.toPort !== old.toPort) diff.connections.changed.push({ old: old, now: cur });
      else diff.connections.unchanged += 1;
    });
    connections.forEach(function (c) { if (!oldConnIds[c.id]) diff.connections.added.push(c); });
    function diffCollection(oldArr, nowMap) {
      var out = { missing: [], changed: [], added: [], unchanged: 0, oldIds: {} };
      oldArr.forEach(function (old) {
        out.oldIds[old.id] = true;
        var cur = nowMap[old.id];
        if (!cur) { out.missing.push(old); return; }
        var a = JSON.stringify(old), b = JSON.stringify({ id: cur.id, name: cur.name, color: cur.color, collapsed: !!cur.collapsed, nodeIds: cur.nodeIds, text: cur.text, x: cur.x, y: cur.y });
        if (old.name !== undefined) b = JSON.stringify({ id: cur.id, name: cur.name, color: cur.color, collapsed: !!cur.collapsed, nodeIds: cur.nodeIds });
        a = old.name !== undefined ? JSON.stringify({ id: old.id, name: old.name, color: old.color, collapsed: !!old.collapsed, nodeIds: old.nodeIds }) : JSON.stringify(old);
        if (a !== b) out.changed.push({ old: old, now: cur });
        else out.unchanged += 1;
      });
      Object.keys(nowMap).forEach(function (id) { if (!out.oldIds[id]) out.added.push(nowMap[id]); });
      return out;
    }
    var gd = diffCollection(oldGroups, nowGroups);
    diff.groups = { missing: gd.missing, changed: gd.changed, added: gd.added, unchanged: gd.unchanged };
    var sd = diffCollection(oldSticky, nowSticky);
    diff.sticky = { missing: sd.missing, changed: sd.changed, added: sd.added, unchanged: sd.unchanged };
    diff.restorableCount = diff.nodes.missing.length + diff.nodes.changed.length + diff.nodes.moved.length +
      diff.connections.missing.length + diff.connections.changed.length +
      diff.groups.missing.length + diff.groups.changed.length +
      diff.sticky.missing.length + diff.sticky.changed.length;
    diff.totalChanges = diff.restorableCount + diff.nodes.added.length + diff.connections.added.length + diff.groups.added.length + diff.sticky.added.length;
    return diff;
  }

  function diffCheckbox(type, id, label, detail, color) {
    var key = type + ':' + id;
    var checked = checkpointDiffSelection[key] !== false;
    return '<label class="nx-diff-item">' +
      '<input type="checkbox" data-diff-select="' + escHtml(key) + '"' + (checked ? ' checked' : '') + '>' +
      '<span class="nx-diff-dot" style="--diff-color:' + escHtml(color || '#0ea5e9') + '"></span>' +
      '<span class="nx-diff-copy"><strong>' + escHtml(label) + '</strong><small>' + escHtml(detail || '') + '</small></span>' +
    '</label>';
  }

  function renderCheckpointDiff() {
    if (!checkpointDialogEl) return;
    var host = checkpointDialogEl.querySelector('#nx-checkpoint-diff');
    if (!host) return;
    var cp = checkpoints.filter(function (x) { return x.id === checkpointCompareId; })[0];
    if (!cp || !cp.graph) { host.innerHTML = ''; host.hidden = true; return; }
    var diff = computeCheckpointDiff(cp);
    host.hidden = false;
    var html = '<div class="nx-diff-head"><div><div class="nx-template-eyebrow">COMPARE WITH CURRENT GRAPH</div><strong>' + escHtml(cp.name) + '</strong></div>' +
      '<div class="nx-diff-head-actions"><span class="nx-diff-count">' + diff.totalChanges + ' difference' + (diff.totalChanges === 1 ? '' : 's') + '</span><button type="button" class="nx-template-btn" data-diff-close>Close diff</button></div></div>';
    if (!diff.totalChanges) {
      html += '<div class="nx-template-empty">Checkpoint and current graph are identical.</div>';
      host.innerHTML = html; return;
    }
    html += '<div class="nx-diff-grid">';
    function section(title, cls, itemsHtml, counts) {
      return '<div class="nx-diff-section ' + cls + '"><div class="nx-diff-section-title">' + escHtml(title) + ' <span>' + counts + '</span></div>' + itemsHtml + '</div>';
    }
    var nodeHtml = '';
    diff.nodes.missing.forEach(function (old) {
      nodeHtml += diffCheckbox('node', old.id, nodeDisplayTitle({ tab: old.tab, data: old.data }) + ' · missing now', TABS[old.tab] ? TABS[old.tab].title : old.tab, (TABS[old.tab] && TABS[old.tab].color) || '#0ea5e9');
    });
    diff.nodes.changed.forEach(function (pair) {
      nodeHtml += diffCheckbox('node', pair.old.id, nodeDisplayTitle({ tab: pair.old.tab, data: pair.old.data }) + ' · changed', 'Restore checkpoint data for this node', (TABS[pair.old.tab] && TABS[pair.old.tab].color) || '#0ea5e9');
    });
    diff.nodes.moved.forEach(function (pair) {
      nodeHtml += diffCheckbox('node', pair.old.id, nodeDisplayTitle({ tab: pair.old.tab, data: pair.old.data }) + ' · moved', 'Restore position from checkpoint', (TABS[pair.old.tab] && TABS[pair.old.tab].color) || '#0ea5e9');
    });
    diff.nodes.added.forEach(function (n) {
      nodeHtml += '<div class="nx-diff-item readonly"><span class="nx-diff-dot added"></span><span class="nx-diff-copy"><strong>' + escHtml(nodeDisplayTitle(n)) + ' · added since checkpoint</strong><small>Only in current graph</small></span></div>';
    });
    if (nodeHtml || diff.nodes.unchanged) html += section('Nodes', 'nodes', nodeHtml || '<div class="nx-diff-none">No node differences</div>', diff.nodes.unchanged + ' unchanged');
    var connHtml = '';
    function connLabel(c) {
      var a = nodes.find(function (n) { return n.id === c.fromNode; }) || (cp.graph.nodes || []).find(function (n) { return n.id === c.fromNode; });
      var b = nodes.find(function (n) { return n.id === c.toNode; }) || (cp.graph.nodes || []).find(function (n) { return n.id === c.toNode; });
      return (a ? nodeDisplayTitle({ tab: a.tab, data: a.data }) : c.fromNode) + ' → ' + (b ? nodeDisplayTitle({ tab: b.tab, data: b.data }) : c.toNode);
    }
    diff.connections.missing.forEach(function (c) { connHtml += diffCheckbox('conn', c.id, connLabel(c) + ' · missing link', c.fromPort + ' → ' + c.toPort, '#64748b'); });
    diff.connections.changed.forEach(function (p) { connHtml += diffCheckbox('conn', p.old.id, connLabel(p.old) + ' · changed link', 'Restore endpoints', '#64748b'); });
    diff.connections.added.forEach(function (c) { connHtml += '<div class="nx-diff-item readonly"><span class="nx-diff-dot added"></span><span class="nx-diff-copy"><strong>' + escHtml(connLabel(c)) + ' · added since checkpoint</strong><small>Only in current graph</small></span></div>'; });
    if (connHtml || diff.connections.unchanged) html += section('Links', 'connections', connHtml || '<div class="nx-diff-none">No link differences</div>', diff.connections.unchanged + ' unchanged');
    var otherHtml = '';
    diff.groups.missing.forEach(function (g) { otherHtml += diffCheckbox('group', g.id, 'Group: ' + (g.name || 'Group') + ' · missing', (g.nodeIds || []).length + ' nodes', '#0ea5e9'); });
    diff.groups.changed.forEach(function (p) { otherHtml += diffCheckbox('group', p.old.id, 'Group: ' + (p.old.name || 'Group') + ' · changed', 'Restore group frame', '#0ea5e9'); });
    diff.sticky.missing.forEach(function (sn) { otherHtml += diffCheckbox('sticky', sn.id, 'Note: ' + String(sn.text || '').slice(0, 42) + ' · missing', 'Restore sticky note', '#eab308'); });
    diff.sticky.changed.forEach(function (p) { otherHtml += diffCheckbox('sticky', p.old.id, 'Note: ' + String(p.old.text || '').slice(0, 42) + ' · changed', 'Restore note text/position', '#eab308'); });
    if (otherHtml) html += section('Groups & notes', 'other', otherHtml, '');
    html += '</div>';
    html += '<div class="nx-template-actions nx-diff-actions"><button type="button" class="nx-template-btn nx-diff-restore" data-diff-restore>Restore selected from checkpoint</button><span class="nx-template-msg">Tick the parts you want to bring back; everything else stays as it is now.</span></div>';
    host.innerHTML = html;
  }

  function restoreCheckpointSelected() {
    if (!graphWriteAllowed('restore checkpoint parts')) return;
    var cp = checkpoints.filter(function (x) { return x.id === checkpointCompareId; })[0];
    if (!cp || !cp.graph) return;
    var oldGraph = cp.graph;
    var oldNodes = Array.isArray(oldGraph.nodes) ? oldGraph.nodes : [];
    var oldConns = Array.isArray(oldGraph.connections) ? oldGraph.connections : [];
    var oldGroups = Array.isArray(oldGraph.groups) ? oldGraph.groups : [];
    var oldSticky = Array.isArray(oldGraph.stickyNotes) ? oldGraph.stickyNotes : [];
    var diff = computeCheckpointDiff(cp);
    var restorable = {};
    diff.nodes.missing.concat(diff.nodes.moved.map(function (p) { return p.old; })).concat(diff.nodes.changed.map(function (p) { return p.old; })).forEach(function (n) { restorable['node:' + n.id] = true; });
    diff.connections.missing.concat(diff.connections.changed.map(function (p) { return p.old; })).forEach(function (c) { restorable['conn:' + c.id] = true; });
    diff.groups.missing.concat(diff.groups.changed.map(function (p) { return p.old; })).forEach(function (g) { restorable['group:' + g.id] = true; });
    diff.sticky.missing.concat(diff.sticky.changed.map(function (p) { return p.old; })).forEach(function (sn) { restorable['sticky:' + sn.id] = true; });
    function isSelected(type, id) {
      var key = type + ':' + id;
      return !!restorable[key] && checkpointDiffSelection[key] !== false;
    }
    var count = 0;
    var maxNode = 0, maxConn = 0;
    nodes.forEach(function (n) { var m = String(n.id).match(/(\d+)$/); if (m) maxNode = Math.max(maxNode, parseInt(m[1], 10)); });
    connections.forEach(function (c) { var m = String(c.id).match(/(\d+)$/); if (m) maxConn = Math.max(maxConn, parseInt(m[1], 10)); });
    oldNodes.forEach(function (old) {
      old.id = String(old.id);
    });
    oldNodes.forEach(function (old) {
      if (!isSelected('node', old.id)) return;
      if (!TABS[old.tab]) return;
      var existing = nodes.find(function (n) { return n.id === old.id; });
      var cleanData = checkpointNodeData(old.tab, old.data);
      if (existing) {
        existing.tab = old.tab;
        existing.x = Number(old.x) || 0;
        existing.y = Number(old.y) || 0;
        existing.isStart = !!old.isStart;
        existing.data = cleanData;
      } else {
        if (nodes.some(function (n) { return n.id === old.id; })) return;
        nodes.push({ id: old.id, tab: old.tab, x: Number(old.x) || 0, y: Number(old.y) || 0, isStart: !!old.isStart, inputs: [], outputs: [], data: cleanData });
        var m = old.id.match(/(\d+)$/);
        if (m) maxNode = Math.max(maxNode, parseInt(m[1], 10));
      }
      count++;
    });
    oldConns.forEach(function (old) {
      if (!isSelected('conn', old.id)) return;
      if (!nodes.some(function (n) { return n.id === old.fromNode; }) || !nodes.some(function (n) { return n.id === old.toNode; })) return;
      var fromNodeRef = nodes.find(function (n) { return n.id === old.fromNode; });
      var toNodeRef = nodes.find(function (n) { return n.id === old.toNode; });
      var ports = {
        fromPort: normalizeLoadedPort(old.fromPort, 'output', fromNodeRef),
        toPort: normalizeLoadedPort(old.toPort, 'input', toNodeRef)
      };
      var existing = connections.find(function (c) { return c.id === old.id; });
      if (existing) { existing.fromNode = old.fromNode; existing.fromPort = ports.fromPort; existing.toNode = old.toNode; existing.toPort = ports.toPort; }
      else {
        var dup = connections.some(function (c) {
          var e = logicalConnectionEnds(c);
          return e.src === old.fromNode && e.srcPort === ports.fromPort && e.dst === old.toNode && e.dstPort === ports.toPort;
        });
        if (dup) return;
        var cid = old.id && !connections.some(function (c) { return c.id === old.id; }) ? old.id : 'conn-' + (++maxConn + 1);
        connections.push({ id: cid, fromNode: old.fromNode, fromPort: ports.fromPort, toNode: old.toNode, toPort: ports.toPort });
      }
      count++;
    });
    oldGroups.forEach(function (g) {
      if (!isSelected('group', g.id)) return;
      var ids = (Array.isArray(g.nodeIds) ? g.nodeIds : []).filter(function (id) { return nodes.some(function (n) { return n.id === id; }); });
      if (!ids.length) return;
      var clean = { id: String(g.id), name: String(g.name || 'Group').slice(0, 60), color: /^#[0-9a-f]{6}$/i.test(String(g.color || '')) ? g.color : GROUP_COLORS[0], collapsed: !!g.collapsed, nodeIds: ids };
      var idx = groups.findIndex(function (x) { return x.id === g.id; });
      if (idx >= 0) groups[idx] = clean; else groups.push(clean);
      count++;
    });
    oldSticky.forEach(function (sn) {
      if (!isSelected('sticky', sn.id)) return;
      var clean = sanitizeStickyNote(sn);
      if (!clean) return;
      var idx = stickyNotes.findIndex(function (x) { return x.id === clean.id; });
      if (idx >= 0) stickyNotes[idx] = clean; else stickyNotes.push(clean);
      count++;
    });
    if (!count) { showToast('Nothing selected to restore', 'warn'); return; }
    nextNodeId = Math.max(nextNodeId, maxNode + 1);
    nextConnId = Math.max(nextConnId, maxConn + 1);
    rebuildLinks();
    setSingleSelection(null);
    closeInspector();
    render();
    saveGraph();
    recordHistory();
    showToast('Restored ' + count + ' selected item' + (count === 1 ? '' : 's') + ' from checkpoint', 'success');
    announce('Restored selected parts from checkpoint');
    checkpointDiffSelection = {};
    renderCheckpointDialog();
  }

  function checkpointDiffSummary(cp) {
    if (cp && cp.enc && !cp.graph) return 'Encrypted';
    var oldNodes = cp.graph.nodes || [];
    var oldConns = cp.graph.connections || [];
    var oldGroups = cp.graph.groups || [];
    var dn = nodes.length - oldNodes.length;
    var dc = connections.length - oldConns.length;
    var dg = groups.length - oldGroups.length;
    var parts = [];
    if (dn) parts.push((dn > 0 ? '+' : '') + dn + ' nodes');
    if (dc) parts.push((dc > 0 ? '+' : '') + dc + ' links');
    if (dg) parts.push((dg > 0 ? '+' : '') + dg + ' groups');
    return parts.length ? parts.join(' · ') + ' vs now' : 'Same size as now';
  }

  function restoreCheckpoint(id) {
    if (!graphWriteAllowed('restore checkpoints')) return;
    var cp = checkpoints.filter(function (x) { return x.id === id; })[0];
    if (!cp || !cp.graph) return;
    if (cp.graph.nodes && cp.graph.nodes.length) {
      applyGraphPayload(JSON.parse(JSON.stringify(cp.graph)), true);
    }
    setSingleSelection(null);
    closeInspector();
    history = [];
    historyIndex = -1;
    render();
    recordHistory();
    saveGraph();
    updateHistoryButtons();
    if (typeof syncStickyAndTriggerState === 'function') syncStickyAndTriggerState();
    showToast('Restored checkpoint: ' + cp.name, 'success');
    announce('Restored graph checkpoint ' + cp.name);
    checkpointDiffSelection = {};
    renderCheckpointDialog();
  }

  function deleteCheckpoint(id) {
    var role = currentCollabRole();
    if (role !== 'owner' && role !== 'editor') { showToast('Deleting checkpoints requires Owner or Editor role (current role: ' + role + ')', 'warn'); return; }
    checkpoints = checkpoints.filter(function (x) { return x.id !== id; });
    saveCheckpoints();
    renderCheckpointDialog();
    showToast('Checkpoint deleted', 'info');
  }

  function renderCheckpointDialog() {
    if (!checkpointDialogEl) return;
    var list = checkpointDialogEl.querySelector('#nx-checkpoint-list');
    var msg = checkpointDialogEl.querySelector('#nx-checkpoint-msg');
    if (!list) return;
    if (!checkpoints.length) {
      list.innerHTML = '<div class="nx-template-empty">No checkpoints yet. Type a name above and save the current graph.</div>';
    } else {
      list.innerHTML = checkpoints.map(function (cp) {
        var t = cp.at;
        try { if (cp.at) t = new Date(cp.at).toLocaleString(); } catch (e) {}
        var g = cp.graph || {};
        var countInfo = cp.enc && !cp.graph ? ((cp.nodeCount || 0) + ' nodes · ' + (cp.connectionCount || 0) + ' links · encrypted') : ((g.nodes || []).length + ' nodes · ' + (g.connections || []).length + ' links · ' + checkpointDiffSummary(cp));
        return '<div class="nx-template-row' + (checkpointCompareId === cp.id ? ' comparing' : '') + '">' +
          '<button type="button" class="nx-template-item" data-checkpoint-restore="' + escHtml(cp.id) + '" title="Restore this checkpoint">' +
            '<span class="nx-template-dot" aria-hidden="true"></span>' +
            '<span class="nx-template-meta-wrap"><strong>' + escHtml(cp.name) + '</strong>' +
            '<span>' + escHtml(t) + ' · ' + escHtml(countInfo) + '</span></span>' +
          '</button>' +
          '<button type="button" class="nx-template-del nx-checkpoint-compare" data-checkpoint-compare="' + escHtml(cp.id) + '" title="Compare with current graph" aria-label="Compare checkpoint with current graph">' + nxMenuIcon('lineage') + '</button>' +
          '<button type="button" class="nx-template-del" data-checkpoint-del="' + escHtml(cp.id) + '" title="Delete checkpoint" aria-label="Delete checkpoint">' + nxMenuIcon('delete') + '</button>' +
        '</div>';
      }).join('');
    }
    if (msg && !msg.textContent) msg.textContent = checkpoints.length + ' checkpoint' + (checkpoints.length === 1 ? '' : 's');
    renderCheckpointDiff();
  }

  function openCheckpointDialog() {
    if (checkpointDialogEl) { renderCheckpointDialog(); return; }
    lastFocusBeforeCheckpointDialog = document.activeElement;
    checkpointDialogEl = document.createElement('div');
    checkpointDialogEl.className = 'nx-template-overlay nx-checkpoint-overlay';
    checkpointDialogEl.innerHTML =
      '<div class="nx-template-box" role="dialog" aria-modal="true" aria-label="Graph checkpoints">' +
        '<div class="nx-template-head"><div><div class="nx-template-eyebrow">Hugin Nodes</div><h3>Graph checkpoints</h3></div><button type="button" class="nx-template-close" aria-label="Close checkpoints">×</button></div>' +
        '<div class="nx-template-save-row"><input type="text" id="nx-checkpoint-name-input" class="nx-template-input" placeholder="Checkpoint name, e.g. Before case merge…" maxlength="60" autocomplete="off" aria-label="Checkpoint name"><button type="button" class="nx-template-save" data-checkpoint-save>Save current graph</button></div>' +
        '<div class="nx-template-hint">Named local snapshots of the whole graph, separate from profiles and cases. Restore replaces the current canvas and keeps undo history for the restored state.</div>' +
        '<div id="nx-checkpoint-list" class="nx-template-list"></div>' +
        '<div id="nx-checkpoint-diff" class="nx-checkpoint-diff" hidden></div>' +
        '<div class="nx-template-actions"><button type="button" class="nx-template-btn" data-checkpoint-export>Export JSON</button><button type="button" class="nx-template-btn" data-checkpoint-import>Import JSON</button><span id="nx-checkpoint-msg" class="nx-template-msg" role="status" aria-live="polite"></span></div>' +
        '<input type="file" id="nx-checkpoint-file" accept=".json,application/json" hidden>' +
      '</div>';
    document.body.appendChild(checkpointDialogEl);
    var nameInput = checkpointDialogEl.querySelector('#nx-checkpoint-name-input');
    var msg = checkpointDialogEl.querySelector('#nx-checkpoint-msg');
    checkpointDialogEl.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.target === checkpointDialogEl || e.target.closest('.nx-template-close')) { closeCheckpointDialog(); return; }
      if (e.target.closest('[data-checkpoint-save]')) {
        var created = saveGraphCheckpoint(nameInput ? nameInput.value : '');
        Promise.resolve(created).then(function (cpSaved) {
          if (cpSaved) {
            if (nameInput) nameInput.value = '';
            if (msg) { msg.textContent = 'Saved: ' + cpSaved.name + (cpSaved.enc ? ' (encrypted)' : ''); msg.className = 'nx-template-msg ok'; }
            renderCheckpointDialog();
          }
        });
        return;
      }
      var compare = e.target.closest('[data-checkpoint-compare]');
      if (compare) {
        var cid = compare.getAttribute('data-checkpoint-compare');
        if (checkpointCompareId === cid) { checkpointCompareId = ''; checkpointDiffSelection = {}; renderCheckpointDialog(); return; }
        var ccp = checkpoints.filter(function (x) { return x.id === cid; })[0];
        ensureCheckpointDecrypted(ccp, function () {
          checkpointCompareId = cid;
          checkpointDiffSelection = {};
          renderCheckpointDialog();
        });
        return;
      }
      if (e.target.closest('[data-diff-close]')) { checkpointCompareId = ''; checkpointDiffSelection = {}; renderCheckpointDialog(); return; }
      if (e.target.closest('[data-diff-restore]')) { restoreCheckpointSelected(); return; }
      var restore = e.target.closest('[data-checkpoint-restore]');
      if (restore) {
        var rid = restore.getAttribute('data-checkpoint-restore');
        var rcp = checkpoints.filter(function (x) { return x.id === rid; })[0];
        ensureCheckpointDecrypted(rcp, function () { restoreCheckpoint(rid); });
        return;
      }
      var del = e.target.closest('[data-checkpoint-del]');
      if (del) {
        if (checkpointCompareId === del.getAttribute('data-checkpoint-del')) { checkpointCompareId = ''; checkpointDiffSelection = {}; }
        deleteCheckpoint(del.getAttribute('data-checkpoint-del')); return;
      }
      if (e.target.closest('[data-checkpoint-export]')) {
        try {
          var cpExport = checkpoints.map(function (cp) {
            if (cp.enc) return cp;
            var copy = JSON.parse(JSON.stringify(cp));
            if (copy.graph && privacy.redact) copy.graph = redactGraphPayloadForExport(copy.graph);
            return copy;
          });
          var blob = new Blob([JSON.stringify({ app: 'Hugin', version: 1, type: 'nodes-checkpoints', checkpoints: cpExport }, null, 2)], { type: 'application/octet-stream' });
          var url = URL.createObjectURL(blob); var a = document.createElement('a');
          a.href = url; a.download = 'hugin-node-checkpoints-' + new Date().toISOString().slice(0, 10) + '.json';
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 1000);
          showToast('Exported ' + checkpoints.length + ' checkpoints', 'success');
        } catch (e) { showToast('Could not export checkpoints', 'error'); }
        return;
      }
      if (e.target.closest('[data-checkpoint-import]')) { var fi = checkpointDialogEl.querySelector('#nx-checkpoint-file'); if (fi) fi.click(); return; }
    });
    checkpointDialogEl.addEventListener('change', function (e) {
      var cb = e.target.closest('[data-diff-select]');
      if (!cb) return;
      var key = cb.getAttribute('data-diff-select');
      if (cb.checked) delete checkpointDiffSelection[key];
      else checkpointDiffSelection[key] = false;
    });
    var fileInput = checkpointDialogEl.querySelector('#nx-checkpoint-file');
    if (fileInput) fileInput.addEventListener('change', function () {
      var f = fileInput.files && fileInput.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var doc = JSON.parse(rd.result);
          var inc = Array.isArray(doc) ? doc : (doc && Array.isArray(doc.checkpoints) ? doc.checkpoints : []);
          var count = 0;
          inc.forEach(function (cp) {
            if (!cp || (!(cp.graph && Array.isArray(cp.graph.nodes)) && !cp.enc)) return;
            cp.id = 'cp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5);
            cp.name = String(cp.name || 'Imported checkpoint').slice(0, 80);
            if (cp.enc) { cp.graph = null; cp.encrypted = true; }
            checkpoints.unshift(cp); count++;
          });
          checkpoints = checkpoints.slice(0, 20);
          saveCheckpoints(); renderCheckpointDialog();
          showToast('Imported ' + count + ' checkpoint' + (count === 1 ? '' : 's'), 'success');
        } catch (e) { showToast('Invalid checkpoint JSON', 'error'); }
        fileInput.value = '';
      };
      rd.readAsText(f);
    });
    checkpointDialogEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeCheckpointDialog(); return; }
      if (e.key === 'Enter' && e.target === nameInput) { e.preventDefault(); var b = checkpointDialogEl.querySelector('[data-checkpoint-save]'); if (b) b.click(); return; }
      trapFocusIn(checkpointDialogEl, e);
    });
    renderCheckpointDialog();
    setTimeout(function () { var c = checkpointDialogEl ? checkpointDialogEl.querySelector('.nx-template-close') : null; if (c) c.focus(); }, 0);
  }

  function closeCheckpointDialog() {
    if (checkpointDialogEl && checkpointDialogEl.parentNode) checkpointDialogEl.parentNode.removeChild(checkpointDialogEl);
    checkpointDialogEl = null;
    checkpointCompareId = '';
    checkpointDiffSelection = {};
    var rf = lastFocusBeforeCheckpointDialog; lastFocusBeforeCheckpointDialog = null;
    if (rf && rf.focus && rf.isConnected) { try { rf.focus({ preventScroll: true }); } catch (e) {} }
  }

  function lineageData(nodeId) {
    var focus = nodes.find(function (n) { return n.id === nodeId; });
    if (!focus) return null;
    var adjacency = {};
    var reverse = {};
    connections.forEach(function (c) {
      var e = logicalConnectionEnds(c);
      (adjacency[e.src] = adjacency[e.src] || []).push(e.dst);
      (reverse[e.dst] = reverse[e.dst] || []).push(e.src);
    });
    function walk(start, map) {
      var seen = {}, order = [], stack = (map[start] || []).slice();
      while (stack.length) {
        var cur = stack.shift();
        if (seen[cur] || cur === start) continue;
        seen[cur] = true;
        var n = nodes.find(function (x) { return x.id === cur; });
        if (n) order.push(n);
        (map[cur] || []).forEach(function (next) { if (!seen[next]) stack.push(next); });
      }
      return order;
    }
    return { focus: focus, upstream: walk(nodeId, reverse), downstream: walk(nodeId, adjacency) };
  }

  function applyLineageClasses(nodeId) {
    var lin = lineageData(nodeId);
    if (!lin) return;
    var upIds = {}, downIds = {};
    lin.upstream.forEach(function (n) { upIds[n.id] = true; });
    lin.downstream.forEach(function (n) { downIds[n.id] = true; });
    canvas.querySelectorAll('.nx-node').forEach(function (el) {
      el.classList.remove('nx-lineage-focus', 'nx-lineage-upstream', 'nx-lineage-downstream', 'nx-lineage-dim');
      var id = el.getAttribute('data-node-id');
      if (id === nodeId) el.classList.add('nx-lineage-focus');
      else if (upIds[id]) el.classList.add('nx-lineage-upstream');
      else if (downIds[id]) el.classList.add('nx-lineage-downstream');
      else el.classList.add('nx-lineage-dim');
    });
    var closure = {};
    closure[nodeId] = true;
    lin.upstream.forEach(function (n) { closure[n.id] = true; });
    lin.downstream.forEach(function (n) { closure[n.id] = true; });
    connectionsSvg.querySelectorAll('.nx-connection.connected, .nx-connection-arrow').forEach(function (el) {
      el.classList.remove('nx-lineage-link', 'nx-lineage-dimple');
      var cid = el.getAttribute('data-conn-id');
      var c = connections.filter(function (x) { return x.id === cid; })[0];
      if (!c) return;
      if (closure[c.fromNode] && closure[c.toNode]) el.classList.add('nx-lineage-link');
      else el.classList.add('nx-lineage-dimple');
    });
  }

  function clearLineageClasses() {
    if (!canvas) return;
    canvas.querySelectorAll('.nx-node').forEach(function (el) { el.classList.remove('nx-lineage-focus', 'nx-lineage-upstream', 'nx-lineage-downstream', 'nx-lineage-dim'); });
    if (connectionsSvg) connectionsSvg.querySelectorAll('.nx-lineage-link, .nx-lineage-dimple').forEach(function (el) { el.classList.remove('nx-lineage-link', 'nx-lineage-dimple'); });
  }

  function closeLineageView() {
    if (lineagePanelEl && lineagePanelEl.parentNode) lineagePanelEl.parentNode.removeChild(lineagePanelEl);
    lineagePanelEl = null;
    lineageNodeId = null;
    clearLineageClasses();
  }

  function openLineageView(nodeId) {
    var id = nodeId || selectedNodeId || selectedIds()[0];
    var node = nodes.find(function (n) { return n.id === id; });
    if (!node) { showToast('Select a node first', 'warn'); return; }
    closeLineageView();
    var lin = lineageData(id);
    if (!lin) return;
    lineageNodeId = id;
    lineagePanelEl = document.createElement('div');
    lineagePanelEl.className = 'nx-lineage-panel';
    lineagePanelEl.setAttribute('role', 'dialog');
    lineagePanelEl.setAttribute('aria-label', 'Data lineage');
    function rowHtml(n) {
      var out = n.data && n.data.output != null ? String(n.data.output).trim() : '';
      return '<div class="nx-lineage-row"><span class="nx-lineage-dot" style="--node-color:' + escHtml((TABS[n.tab] && TABS[n.tab].color) || '#0ea5e9') + '"></span><span class="nx-lineage-name">' + escHtml(nodeDisplayTitle(n)) + '</span><span class="nx-lineage-val">' + escHtml(out ? out.slice(0, 90) : 'no output yet') + '</span></div>';
    }
    lineagePanelEl.innerHTML =
      '<div class="nx-lineage-head"><div><div class="nx-lineage-kicker">DATA LINEAGE</div><strong>' + escHtml(nodeDisplayTitle(node)) + '</strong></div><button type="button" class="nx-lineage-close" aria-label="Close lineage" title="Close lineage">×</button></div>' +
      '<div class="nx-lineage-cols">' +
        '<div><div class="nx-lineage-col-title">Upstream (' + lin.upstream.length + ')</div>' + (lin.upstream.length ? lin.upstream.map(rowHtml).join('') : '<div class="nx-lineage-none">No upstream nodes</div>') + '</div>' +
        '<div><div class="nx-lineage-col-title">Downstream (' + lin.downstream.length + ')</div>' + (lin.downstream.length ? lin.downstream.map(rowHtml).join('') : '<div class="nx-lineage-none">No downstream nodes</div>') + '</div>' +
      '</div>' +
      '<div class="nx-lineage-actions"><button type="button" class="nx-template-btn" data-lineage-inspect>Inspect node output</button><button type="button" class="nx-template-btn" data-lineage-focus>Focus this chain</button></div>';
    document.body.appendChild(lineagePanelEl);
    lineagePanelEl.querySelector('.nx-lineage-close').addEventListener('click', closeLineageView);
    var inspectBtn = lineagePanelEl.querySelector('[data-lineage-inspect]');
    if (inspectBtn) inspectBtn.addEventListener('click', function () { openOutputInspector(id); });
    var focusBtn = lineagePanelEl.querySelector('[data-lineage-focus]');
    if (focusBtn) focusBtn.addEventListener('click', function () { focusChainFromNode(id); closeLineageView(); });
    lineagePanelEl.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeLineageView(); } });
    applyLineageClasses(id);
    announce('Showing data lineage for ' + nodeDisplayTitle(node) + ': ' + lin.upstream.length + ' upstream, ' + lin.downstream.length + ' downstream');
  }

  function setFocusFilter(ids, label, opts) {
    focusFilter = { ids: ids || {}, label: String(label || 'Focus'), hide: !!(opts && opts.hide) };
    document.body.classList.toggle('nx-focus-isolated', !!focusFilter.hide);
    render();
    var count = Object.keys(focusFilter.ids).filter(function (id) { return nodes.some(function (n) { return n.id === id; }); }).length;
    showToast('Focus: ' + focusFilter.label + ' · ' + count + ' node' + (count === 1 ? '' : 's'), 'info');
    announce('Focus mode: ' + focusFilter.label);
  }

  function clearFocusFilter() {
    if (!focusFilter) return;
    focusFilter = null;
    document.body.classList.remove('nx-focus-isolated');
    render();
    showToast('Focus cleared', 'info');
    announce('Focus filter cleared');
  }

  function applyFocusAndLineageClasses() {
    if (!canvas) return;
    document.body.classList.toggle('nx-focus-isolated', !!(focusFilter && focusFilter.hide));
    if (focusFilter) {
      canvas.querySelectorAll('.nx-node').forEach(function (el) {
        var id = el.getAttribute('data-node-id');
        el.classList.toggle('nx-dimmed', !focusFilter.ids[id]);
        el.classList.toggle('nx-focus-hit', !!focusFilter.ids[id]);
      });
      if (connectionsSvg) {
        connectionsSvg.querySelectorAll('.nx-connection.connected, .nx-connection-arrow, .nx-connection-label').forEach(function (el) {
          var cid = el.getAttribute('data-conn-id');
          var c = connections.filter(function (x) { return x.id === cid; })[0];
          var inFocus = c && focusFilter.ids[c.fromNode] && focusFilter.ids[c.toNode];
          el.classList.toggle('nx-focus-link', !!inFocus);
          el.classList.toggle('nx-dimmed', !inFocus);
        });
      }
    } else {
      canvas.querySelectorAll('.nx-node.nx-dimmed, .nx-node.nx-focus-hit').forEach(function (el) {
        el.classList.remove('nx-dimmed', 'nx-focus-hit');
      });
      if (connectionsSvg) {
        connectionsSvg.querySelectorAll('.nx-connection.nx-focus-link, .nx-connection.nx-dimmed, .nx-connection-arrow.nx-dimmed, .nx-connection-arrow.nx-focus-link, .nx-connection-label.nx-dimmed, .nx-connection-label.nx-focus-link').forEach(function (el) {
          el.classList.remove('nx-focus-link', 'nx-dimmed');
        });
      }
    }
    if (lineageNodeId) applyLineageClasses(lineageNodeId);
  }

  function focusChainFromNode(nodeId) {
    var id = nodeId || selectedNodeId || selectedIds()[0];
    var node = nodes.find(function (n) { return n.id === id; });
    if (!node) { showToast('Select a node first', 'warn'); return; }
    var lin = lineageData(id);
    if (!lin) return;
    var ids = {};
    ids[node.id] = true;
    lin.upstream.forEach(function (n) { ids[n.id] = true; });
    lin.downstream.forEach(function (n) { ids[n.id] = true; });
    setFocusFilter(ids, 'chain from ' + nodeDisplayTitle(node));
  }

  function isolateChainFromNode(nodeId) {
    var id = nodeId || selectedNodeId || selectedIds()[0];
    var node = nodes.find(function (n) { return n.id === id; });
    if (!node) { showToast('Select a node first', 'warn'); return; }
    var lin = lineageData(id);
    if (!lin) return;
    var ids = {};
    ids[node.id] = true;
    lin.upstream.forEach(function (n) { ids[n.id] = true; });
    lin.downstream.forEach(function (n) { ids[n.id] = true; });
    setFocusFilter(ids, 'isolated chain from ' + nodeDisplayTitle(node), { hide: true });
  }

  function toggleFocusIsolation() {
    if (!focusFilter) { isolateChainFromNode(selectedNodeId || selectedIds()[0]); return; }
    focusFilter.hide = !focusFilter.hide;
    document.body.classList.toggle('nx-focus-isolated', !!focusFilter.hide);
    render();
    showToast('Focus mode: ' + (focusFilter.hide ? 'other nodes hidden' : 'other nodes dimmed'), 'info');
    announce('Focus isolation ' + (focusFilter.hide ? 'on' : 'off'));
  }

  function focusByTag() {
    openTextPrompt('Focus by tag', 'verified, watch, court…', '', function (value) {
      var tag = String(value || '').trim().toLowerCase();
      if (!tag) return;
      var ids = {};
      nodes.forEach(function (n) {
        var tags = sanitizeNodeTags(n.data && n.data.tags).map(function (x) { return x.toLowerCase(); });
        if (tags.indexOf(tag) >= 0) ids[n.id] = true;
      });
      if (!Object.keys(ids).length) { showToast('No nodes tagged "' + tag + '"', 'info'); return; }
      setFocusFilter(ids, 'tag #' + tag);
    });
  }

  function focusByStatus(kind) {
    var ids = {};
    nodes.forEach(function (n) {
      if (kind === 'bypassed') { if (isNodeBypassed(n)) ids[n.id] = true; }
      else if (kind === 'failed') { var st = nodeLastRunStatus(n); if (st === 'error' || st === 'needs-input') ids[n.id] = true; }
      else if (kind === 'complete') { if (nodeLastRunStatus(n) === 'complete') ids[n.id] = true; }
    });
    if (!Object.keys(ids).length) { showToast('No ' + kind + ' nodes', 'info'); return; }
    setFocusFilter(ids, kind + ' nodes');
  }

  function smartConnectNode(nodeId) {
    if (!graphWriteAllowed('smart connect')) return;
    var id = nodeId || selectedNodeId || selectedIds()[0];
    var source = nodes.find(function (n) { return n.id === id; });
    if (!source) { showToast('Select a node first', 'warn'); return; }
    var candidates = SUGGESTIONS[source.tab] || [];
    if (!candidates.length) { showToast('No smart connection suggestion for this module', 'info'); return; }
    var existing = connections.map(function (c) { return logicalConnectionEnds(c); });
    var target = null;
    for (var i = 0; i < candidates.length; i++) {
      var candTab = candidates[i];
      var list = nodes.filter(function (n) { return n.id !== source.id && n.tab === candTab; });
      for (var j = 0; j < list.length; j++) {
        var already = existing.some(function (e) { return e.src === source.id && e.dst === list[j].id; });
        if (!already) { target = list[j]; break; }
      }
      if (target) break;
    }
    if (!target) {
      var anyTabNode = nodes.some(function (n) { return n.id !== source.id && candidates.indexOf(n.tab) >= 0; });
      if (anyTabNode) { showToast('Recommended next nodes are already connected', 'info'); announce('Smart connect: recommended targets already connected'); return; }
      addSuggestedNode(id);
      return;
    }
    addConnection(source.id, 'output', target.id, 'input');
    showToast('Smart connected ' + nodeDisplayTitle(source) + ' → ' + nodeDisplayTitle(target), 'success');
    announce('Smart connected ' + nodeDisplayTitle(source) + ' to ' + nodeDisplayTitle(target));
  }

  function flattenJsonFields(value, prefix, out, limit) {
    if (out.length >= limit) return;
    if (Array.isArray(value)) {
      value.slice(0, 12).forEach(function (v, i) {
        var path = (prefix || '$') + '[' + i + ']';
        if (v && typeof v === 'object') flattenJsonFields(v, path, out, limit);
        else out.push({ path: path, value: v });
      });
    } else if (value && typeof value === 'object') {
      Object.keys(value).slice(0, 20).forEach(function (k) {
        var path = (prefix ? prefix + '.' : '') + k;
        var v = value[k];
        if (v && typeof v === 'object') flattenJsonFields(v, path, out, limit);
        else out.push({ path: path, value: v });
      });
    } else {
      out.push({ path: prefix || '$', value: value });
    }
  }

  function closeOutputInspector() {
    if (outputInspectorEl && outputInspectorEl.parentNode) outputInspectorEl.parentNode.removeChild(outputInspectorEl);
    outputInspectorEl = null;
    var rf = lastFocusBeforeOutputInspector; lastFocusBeforeOutputInspector = null;
    if (rf && rf.focus && rf.isConnected) { try { rf.focus({ preventScroll: true }); } catch (e) {} }
  }

  function renderOutputInspectorBody(node) {
    if (!outputInspectorEl || !node) return;
    var raw = node.data && node.data.output != null ? String(node.data.output) : '';
    if (privacy.redact || (node.data && node.data.sensitive)) raw = maskSensitiveText(raw);
    var parsed = null, isJson = false;
    try { if (raw.trim()) { parsed = JSON.parse(raw); isJson = true; } } catch (e) {}
    var fields = [];
    if (isJson) flattenJsonFields(parsed, '', fields, 30);
    var runs = sanitizeNodeRuns(node.data && node.data.runs);
    var prev = runs.length >= 2 ? runs[1].output : '';
    var pinned = node.data && node.data.pinnedOutput != null ? String(node.data.pinnedOutput) : '';
    var comparePrev = runs.length >= 2 ? (prev === raw ? 'Same as previous run' : 'Changed since previous run (' + Math.max(0, raw.length - prev.length) + ' chars)') : 'No previous run to compare';
    var comparePinned = pinned ? (pinned === raw ? 'Same as pinned output' : 'Changed since pinned output') : 'No pinned output yet';
    var body = outputInspectorEl.querySelector('#nx-output-inspector-body');
    if (!body) return;
    var fieldHtml = fields.length ? '<div class="nx-out-fields"><div class="nx-out-title">Fields <span>' + fields.length + '</span></div>' + fields.slice(0, 30).map(function (f) {
      return '<div class="nx-out-field-row"><button type="button" class="nx-out-field-path" data-out-copy-path="' + escHtml(f.path) + '" title="Copy JSON path">' + escHtml(f.path) + '</button><span class="nx-out-field-val">' + escHtml(String(f.value)) + '</span><button type="button" class="nx-template-btn" data-out-copy-val="' + escHtml(JSON.stringify(f.value)) + '">Copy</button></div>';
    }).join('') + '</div>' : '';
    body.innerHTML =
      '<div class="nx-out-meta"><span>' + (isJson ? 'JSON · ' + (Array.isArray(parsed) ? 'array[' + parsed.length + ']' : typeof parsed) : 'Text') + '</span><span>' + raw.length + ' chars</span></div>' +
      '<div class="nx-out-compare"><span>' + escHtml(comparePrev) + '</span><span>' + escHtml(comparePinned) + '</span></div>' +
      '<pre class="nx-out-pre">' + escHtml(isJson ? JSON.stringify(parsed, null, 2) : (raw || 'No output yet — run the node first')) + '</pre>' +
      fieldHtml +
      '<div class="nx-template-actions nx-out-actions">' +
        '<button type="button" class="nx-template-btn" data-out-copy>Copy output</button>' +
        '<button type="button" class="nx-template-btn' + (pinned !== raw && raw ? ' primary-out' : '') + '" data-out-pin>' + (pinned === raw && raw ? 'Unpin output' : 'Pin current output') + '</button>' +
        '<span class="nx-template-msg">' + escHtml(raw ? 'Local output inspector' : 'Run node to create output') + '</span>' +
      '</div>';
  }

  function openOutputInspector(nodeId) {
    var id = nodeId || selectedNodeId || selectedIds()[0];
    var node = nodes.find(function (n) { return n.id === id; });
    if (!node) { showToast('Select a node first', 'warn'); return; }
    closeOutputInspector();
    lastFocusBeforeOutputInspector = document.activeElement;
    outputInspectorEl = document.createElement('div');
    outputInspectorEl.className = 'nx-template-overlay nx-output-overlay';
    outputInspectorEl.innerHTML =
      '<div class="nx-template-box" role="dialog" aria-modal="true" aria-label="Output inspector">' +
        '<div class="nx-template-head"><div><div class="nx-template-eyebrow">HUGIN NODES // OUTPUT</div><h3>Output inspector · ' + escHtml(nodeDisplayTitle(node)) + '</h3></div><button type="button" class="nx-template-close" aria-label="Close output inspector">×</button></div>' +
        '<div id="nx-output-inspector-body"></div>' +
      '</div>';
    document.body.appendChild(outputInspectorEl);
    outputInspectorEl.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.target === outputInspectorEl || e.target.closest('.nx-template-close')) { closeOutputInspector(); return; }
      var cp = e.target.closest('[data-out-copy]');
      if (cp) { var raw = node.data && node.data.output != null ? String(node.data.output) : ''; if (privacy.redact || (node.data && node.data.sensitive)) raw = maskSensitiveText(raw); copyText(raw); showToast('Copied node output', 'success'); return; }
      var pathBtn = e.target.closest('[data-out-copy-path]');
      if (pathBtn) { copyText(pathBtn.getAttribute('data-out-copy-path') || ''); showToast('Copied JSON path', 'success'); return; }
      var valBtn = e.target.closest('[data-out-copy-val]');
      if (valBtn) { var vcopy = valBtn.getAttribute('data-out-copy-val') || ''; if (privacy.redact || (node.data && node.data.sensitive)) vcopy = maskSensitiveText(vcopy); copyText(vcopy); showToast('Copied field value', 'success'); return; }
      var pinBtn = e.target.closest('[data-out-pin]');
      if (pinBtn) {
        if (!node.data) node.data = {};
        var rawNow = node.data.output != null ? String(node.data.output) : '';
        if (!rawNow) { showToast('Run the node first', 'warn'); return; }
        if (String(node.data.pinnedOutput || '') === rawNow) node.data.pinnedOutput = '';
        else node.data.pinnedOutput = rawNow;
        scheduleSave();
        refreshInspectorValues(node);
        renderOutputInspectorBody(node);
        showToast(node.data.pinnedOutput ? 'Output pinned for comparison' : 'Output unpinned', 'success');
        return;
      }
    });
    outputInspectorEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeOutputInspector(); return; }
      trapFocusIn(outputInspectorEl, e);
    });
    renderOutputInspectorBody(node);
    setTimeout(function () { var c = outputInspectorEl ? outputInspectorEl.querySelector('.nx-template-close') : null; if (c) c.focus(); }, 0);
  }

  function loadWorkflowRuns() {
    try {
      var raw = localStorage.getItem(WORKFLOW_RUNS_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      workflowRuns = Array.isArray(arr) ? arr.filter(function (r) { return r && r.at; }).slice(0, 12) : [];
    } catch (e) { workflowRuns = []; }
  }

  function recordWorkflowRun(order, status, startedAt, steps) {
    var totalMs = Math.max(0, Date.now() - (Number(startedAt) || Date.now()));
    var cleanSteps = Array.isArray(steps) ? steps.map(function (st) {
      return {
        nodeId: String(st.nodeId || ''), title: String(st.title || '').slice(0, 100), tab: String(st.tab || ''),
        startMs: Math.max(0, Number(st.startMs) || 0), durationMs: Math.max(0, Number(st.durationMs) || 0),
        status: String(st.status || 'complete'), error: String(st.error || '').slice(0, 200),
        input: String(st.input || '').slice(0, 1000), output: String(st.output || '').slice(0, 1000)
      };
    }).slice(0, 120) : [];
    if (cleanSteps.length) {
      var maxEnd = 0;
      cleanSteps.forEach(function (st) { maxEnd = Math.max(maxEnd, st.startMs + st.durationMs); });
      totalMs = Math.max(totalMs, maxEnd);
    }
    var run = {
      id: 'run_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
      at: new Date().toISOString(),
      status: String(status || 'complete'),
      durationMs: totalMs,
      order: (order || []).map(function (id) { var n = nodes.find(function (x) { return x.id === id; }); return n ? nodeDisplayTitle(n) : id; }),
      steps: cleanSteps
    };
    workflowRuns.unshift(run);
    if (workflowRuns.length > 12) workflowRuns.length = 12;
    try { localStorage.setItem(WORKFLOW_RUNS_KEY, JSON.stringify(workflowRuns)); } catch (e) {}
    try { localStorage.setItem('hugin_nodes_last_workflow_v1', JSON.stringify({ at: run.at, order: run.order })); } catch (e) {}
    activeWorkflowRun = null;
    if (runTimelineEl) renderRunTimelinePanel();
    if (workflowRunPanelEl) renderWorkflowRunPanel();
  }

  function normalizedTimelineSteps(run) {
    if (!run) return [];
    if (Array.isArray(run.steps) && run.steps.length) return run.steps;
    var order = Array.isArray(run.order) ? run.order : [];
    if (!order.length) return [];
    var total = Math.max(1, Number(run.durationMs) || order.length * 100);
    var each = total / order.length;
    return order.map(function (title, i) {
      return { nodeId: '', title: title, tab: '', startMs: Math.round(i * each), durationMs: Math.round(each), status: i === order.length - 1 ? (run.status || 'complete') : 'complete', error: '' };
    });
  }

  function closeRunTimelinePanel() {
    if (runTimelineEl && runTimelineEl.parentNode) runTimelineEl.parentNode.removeChild(runTimelineEl);
    runTimelineEl = null;
    var rf = lastFocusBeforeRunTimeline; lastFocusBeforeRunTimeline = null;
    if (rf && rf.focus && rf.isConnected) { try { rf.focus({ preventScroll: true }); } catch (e) {} }
  }

  function renderRunTimelinePanel() {
    if (!runTimelineEl) return;
    var body = runTimelineEl.querySelector('#nx-run-timeline-body');
    if (!body) return;
    if (!workflowRuns.length) {
      body.innerHTML = '<div class="nx-template-empty">No workflow runs yet. Run a workflow to record its timeline.</div>';
      return;
    }
    if (!runTimelineSelectedId || !workflowRuns.some(function (r) { return r.id === runTimelineSelectedId; })) runTimelineSelectedId = workflowRuns[0].id;
    var selected = workflowRuns.filter(function (r) { return r.id === runTimelineSelectedId; })[0] || workflowRuns[0];
    var compareRun = runTimelineCompareId && runTimelineCompareId !== selected.id ? workflowRuns.filter(function (r) { return r.id === runTimelineCompareId; })[0] : null;
    function fmtTime(iso) { try { return iso ? new Date(iso).toLocaleString() : ''; } catch (e) { return iso || ''; } }
    function fmtDur(ms) { ms = Number(ms) || 0; return ms >= 1000 ? (ms / 1000).toFixed(1) + ' s' : Math.round(ms) + ' ms'; }
    function statusLabel(st) { return st === 'complete' ? 'Complete' : (st === 'stopped' ? 'Stopped' : (st === 'cancelled' ? 'Cancelled' : (st === 'bypassed' ? 'Bypassed' : (st === 'error' ? 'Error' : (st === 'needs-input' ? 'Needs input' : st))))); }
    var listHtml = workflowRuns.map(function (r) {
      var active = r.id === selected.id;
      return '<button type="button" class="nx-tl-run-item' + (active ? ' active' : '') + '" data-tl-run="' + escHtml(r.id) + '">' +
        '<span class="nx-run-badge ' + (r.status === 'complete' ? 'complete' : (r.status === 'stopped' || r.status === 'cancelled' ? 'error' : 'needs-input')) + '">' + escHtml(statusLabel(r.status)) + '</span>' +
        '<span class="nx-tl-run-copy"><strong>' + escHtml(fmtTime(r.at)) + '</strong><small>' + fmtDur(r.durationMs) + ' · ' + ((r.order || []).length) + ' nodes</small></span>' +
      '</button>';
    }).join('');
    var steps = normalizedTimelineSteps(selected);
    var total = Math.max(1, Number(selected.durationMs) || 1, steps.reduce(function (m, st) { return Math.max(m, Number(st.startMs || 0) + Number(st.durationMs || 0)); }, 0));
    var axis = '<div class="nx-tl-axis"><span>0</span><span>' + escHtml(fmtDur(total * 0.25)) + '</span><span>' + escHtml(fmtDur(total * 0.5)) + '</span><span>' + escHtml(fmtDur(total * 0.75)) + '</span><span>' + escHtml(fmtDur(total)) + '</span></div>';
    var stepRows = steps.map(function (st, idx) {
      var color = (TABS[st.tab] && TABS[st.tab].color) || '#0ea5e9';
      var left = Math.min(100, Math.max(0, st.startMs / total * 100));
      var width = Math.min(100 - left, Math.max(1.5, st.durationMs / total * 100));
      var wait = idx > 0 ? st.startMs - (steps[idx - 1].startMs + steps[idx - 1].durationMs) : 0;
      var stepIo = '';
      if (st.input || st.output) {
        stepIo = '<div class="nx-tl-step-io">' +
          (st.input ? '<span title="' + escHtml(st.input) + '"><b>In</b> ' + escHtml(st.input.length > 80 ? st.input.slice(0, 80) + '…' : st.input) + '</span>' : '') +
          (st.output ? '<span title="' + escHtml(st.output) + '"><b>Out</b> ' + escHtml(st.output.length > 80 ? st.output.slice(0, 80) + '…' : st.output) + '</span>' : '') +
        '</div>';
      }
      return '<div class="nx-tl-step">' +
        '<div class="nx-tl-step-label"><span class="nx-tl-dot" style="--tl-color:' + escHtml(color) + '"></span><strong>' + escHtml(st.title) + '</strong>' +
        '<span class="nx-tl-status ' + escHtml(st.status || 'complete') + '">' + escHtml(statusLabel(st.status || 'complete')) + '</span></div>' +
        '<div class="nx-tl-step-meta">' + escHtml(fmtDur(st.durationMs)) + (st.startMs ? ' · starts +' + escHtml(fmtDur(st.startMs)) : '') + (wait > 25 ? ' · waited ' + escHtml(fmtDur(wait)) : '') + (st.error ? ' · ' + escHtml(st.error) : '') + '</div>' +
        stepIo +
        '<div class="nx-tl-bar-track"><div class="nx-tl-bar ' + escHtml(st.status || 'complete') + '" style="left:' + left.toFixed(2) + '%;width:' + width.toFixed(2) + '%;--tl-color:' + escHtml(color) + '" title="' + escHtml(st.title + ' · ' + fmtDur(st.durationMs)) + '"></div></div>' +
      '</div>';
    }).join('');
    var compareHtml = '';
    if (compareRun) {
      var cSteps = normalizedTimelineSteps(compareRun);
      var mapA = {}, mapB = {};
      steps.forEach(function (st) { mapA[st.nodeId || st.title] = st; });
      cSteps.forEach(function (st) { mapB[st.nodeId || st.title] = st; });
      var diffRows = '';
      Object.keys(mapA).concat(Object.keys(mapB).filter(function (k) { return !mapA[k]; })).forEach(function (k) {
        var a = mapA[k], b = mapB[k];
        var delta = a && b ? Number(a.durationMs) - Number(b.durationMs) : (a ? Number(a.durationMs) : -Number(b.durationMs));
        var name = (a || b).title || k;
        var ioChanged = !!(a && b && (String(a.input || '') !== String(b.input || '') || String(a.output || '') !== String(b.output || '')));
        if (a && b && Math.abs(delta) === 0 && a.status === b.status && !ioChanged) return;
        diffRows += '<div class="nx-tl-diff-row"><span>' + escHtml(name) + '</span><span>' + (a ? escHtml(fmtDur(a.durationMs)) : '—') + ' vs ' + (b ? escHtml(fmtDur(b.durationMs)) : '—') + '</span><strong class="' + (delta > 0 ? 'slower' : 'faster') + '">' + (delta > 0 ? '+' : '') + escHtml(fmtDur(Math.abs(delta))) + '</strong>' + (a && b && a.status !== b.status ? '<em>' + escHtml(statusLabel(a.status)) + ' / ' + escHtml(statusLabel(b.status)) + '</em>' : (a ? '<em>only in selected</em>' : '<em>only in compared</em>')) + '</div>';
        if (ioChanged) {
          diffRows += '<div class="nx-tl-io-diff">' +
            (String(a.input || '') !== String(b.input || '') ? '<div><b>Input selected</b><code>' + escHtml(String(a.input || '—').slice(0, 300)) + '</code><b>Input compared</b><code>' + escHtml(String(b.input || '—').slice(0, 300)) + '</code></div>' : '') +
            (String(a.output || '') !== String(b.output || '') ? '<div><b>Output selected</b><code>' + escHtml(String(a.output || '—').slice(0, 300)) + '</code><b>Output compared</b><code>' + escHtml(String(b.output || '—').slice(0, 300)) + '</code></div>' : '') +
          '</div>';
        }
      });
      var totalDelta = Number(selected.durationMs || 0) - Number(compareRun.durationMs || 0);
      compareHtml = '<div class="nx-tl-compare-box"><h4>Compare: ' + escHtml(fmtTime(selected.at)) + ' vs ' + escHtml(fmtTime(compareRun.at)) + '</h4>' +
        '<div class="nx-tl-compare-summary"><span>Duration delta: <strong class="' + (totalDelta > 0 ? 'slower' : 'faster') + '">' + (totalDelta > 0 ? '+' : '') + escHtml(fmtDur(Math.abs(totalDelta))) + '</strong></span><span>Status: ' + escHtml(statusLabel(selected.status)) + ' / ' + escHtml(statusLabel(compareRun.status)) + '</span></div>' +
        (diffRows || '<div class="nx-template-empty">Runs have identical step timing and status.</div>') + '</div>';
    }
    body.innerHTML = '<div class="nx-tl-layout"><div class="nx-tl-runs">' + listHtml + '</div>' +
      '<div class="nx-tl-detail"><div class="nx-tl-detail-head"><div><div class="nx-template-eyebrow">RUN TIMELINE</div><strong>' + escHtml(fmtTime(selected.at)) + '</strong></div>' +
      '<div class="nx-tl-detail-meta">' + escHtml(statusLabel(selected.status)) + ' · ' + escHtml(fmtDur(selected.durationMs)) + ' · ' + steps.length + ' steps</div></div>' +
      '<div class="nx-tl-gantt">' + axis + stepRows + '</div>' + compareHtml + '</div></div>';
    var sel = runTimelineEl.querySelector('#nx-tl-compare');
    if (sel) sel.value = runTimelineCompareId || '';
  }

  function openRunTimelinePanel() {
    if (runTimelineEl) { renderRunTimelinePanel(); return; }
    lastFocusBeforeRunTimeline = document.activeElement;
    runTimelineEl = document.createElement('div');
    runTimelineEl.className = 'nx-template-overlay nx-run-timeline-overlay';
    runTimelineEl.innerHTML =
      '<div class="nx-template-box nx-tl-box" role="dialog" aria-modal="true" aria-label="Workflow run timeline">' +
        '<div class="nx-template-head"><div><div class="nx-template-eyebrow">HUGIN NODES // TIMELINE</div><h3>Run timeline &amp; Gantt</h3></div><button type="button" class="nx-template-close" aria-label="Close run timeline">×</button></div>' +
        '<div class="nx-template-hint">Step timing and wait gaps for each workflow run. Select a run to inspect its Gantt bars and compare it with another run.</div>' +
        '<div class="nx-tl-toolbar"><label for="nx-tl-compare">Compare selected run with</label><select id="nx-tl-compare" class="nx-inspector-field-input"><option value="">— no comparison —</option>' + workflowRuns.map(function (r) { var dt = r.at; try { dt = new Date(r.at).toLocaleString(); } catch (e) {} return '<option value="' + escHtml(r.id) + '">' + escHtml(dt + ' · ' + r.durationMs + ' ms') + '</option>'; }).join('') + '</select></div>' +
        '<div id="nx-run-timeline-body" class="nx-tl-body"></div>' +
        '<div class="nx-template-actions"><button type="button" class="nx-template-btn" data-tl-export>Export runs JSON</button><span class="nx-template-msg">Local run history · up to 12 runs</span></div>' +
      '</div>';
    document.body.appendChild(runTimelineEl);
    runTimelineEl.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.target === runTimelineEl || e.target.closest('.nx-template-close')) { closeRunTimelinePanel(); return; }
      var runBtn = e.target.closest('[data-tl-run]');
      if (runBtn) {
        runTimelineSelectedId = runBtn.getAttribute('data-tl-run');
        if (runTimelineCompareId === runTimelineSelectedId) runTimelineCompareId = '';
        renderRunTimelinePanel();
        return;
      }
      if (e.target.closest('[data-tl-export]')) {
        try {
          var doc = { app: 'Hugin', type: 'nodes-workflow-runs', exported: new Date().toISOString(), runs: workflowRuns };
          var blob = new Blob([JSON.stringify(privacy.redact ? redactDeep(doc) : doc, null, 2)], { type: 'application/octet-stream' });
          var url = URL.createObjectURL(blob); var a = document.createElement('a');
          a.href = url; a.download = 'hugin-workflow-runs-' + new Date().toISOString().slice(0, 10) + '.json';
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e1) {} }, 1000);
          showToast('Workflow runs exported', 'success');
        } catch (e2) { showToast('Could not export runs', 'error'); }
      }
    });
    runTimelineEl.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'nx-tl-compare') { runTimelineCompareId = e.target.value; renderRunTimelinePanel(); }
    });
    runTimelineEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeRunTimelinePanel(); return; }
      trapFocusIn(runTimelineEl, e);
    });
    renderRunTimelinePanel();
    setTimeout(function () { var c = runTimelineEl ? runTimelineEl.querySelector('.nx-template-close') : null; if (c) c.focus(); }, 0);
  }

  function closeWorkflowRunPanel() {
    if (workflowRunPanelEl && workflowRunPanelEl.parentNode) workflowRunPanelEl.parentNode.removeChild(workflowRunPanelEl);
    workflowRunPanelEl = null;
    var rf = lastFocusBeforeWorkflowRunPanel; lastFocusBeforeWorkflowRunPanel = null;
    if (rf && rf.focus && rf.isConnected) { try { rf.focus({ preventScroll: true }); } catch (e) {} }
  }

  function renderWorkflowRunPanel() {
    if (!workflowRunPanelEl) return;
    var body = workflowRunPanelEl.querySelector('#nx-wfrun-body');
    if (!body) return;
    if (!workflowRuns.length) {
      body.innerHTML = '<div class="nx-template-empty">No workflow runs yet. Use ▶ Run or Ctrl+Shift+Enter from a node to execute the chain.</div>';
      return;
    }
    body.innerHTML = workflowRuns.map(function (r) {
      var t = r.at;
      try { if (r.at) t = new Date(r.at).toLocaleString(); } catch (e) {}
      var status = r.status === 'stopped' ? 'Stopped' : (r.status === 'cancelled' ? 'Cancelled' : 'Complete');
      var cls = r.status === 'complete' ? 'complete' : (r.status === 'stopped' ? 'error' : 'needs-input');
      return '<div class="nx-run-item nx-wfrun-item">' +
        '<span class="nx-run-badge ' + cls + '">' + escHtml(status) + '</span>' +
        '<div class="nx-run-copy"><span class="nx-run-time">' + escHtml(t) + ' · ' + escHtml(String(r.durationMs || 0)) + ' ms · ' + (r.order || []).length + ' nodes</span>' +
        '<span class="nx-run-detail">' + escHtml((r.order || []).join(' → ')) + '</span></div>' +
      '</div>';
    }).join('');
  }

  function openWorkflowRunPanel() {
    if (workflowRunPanelEl) { renderWorkflowRunPanel(); return; }
    lastFocusBeforeWorkflowRunPanel = document.activeElement;
    workflowRunPanelEl = document.createElement('div');
    workflowRunPanelEl.className = 'nx-template-overlay nx-wfrun-overlay';
    workflowRunPanelEl.innerHTML =
      '<div class="nx-template-box" role="dialog" aria-modal="true" aria-label="Workflow run panel">' +
        '<div class="nx-template-head"><div><div class="nx-template-eyebrow">HUGIN NODES // WORKFLOW</div><h3>Workflow run panel</h3></div><button type="button" class="nx-template-close" aria-label="Close workflow run panel">×</button></div>' +
        '<div id="nx-wfrun-body" class="nx-template-list"></div>' +
        '<div class="nx-template-actions"><button type="button" class="nx-template-btn" data-wfrun-run>▶ Run whole workflow</button><button type="button" class="nx-template-btn" data-wfrun-debug>▷ Start debug run</button><button type="button" class="nx-template-btn" data-wfrun-retry>Retry failed nodes</button><button type="button" class="nx-template-btn" data-wfrun-timeline>Timeline / Gantt</button><span class="nx-template-msg">' + (pipelineRunning ? 'Workflow running…' : 'Local run log · last 12 runs') + '</span></div>' +
      '</div>';
    document.body.appendChild(workflowRunPanelEl);
    workflowRunPanelEl.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.target === workflowRunPanelEl || e.target.closest('.nx-template-close')) { closeWorkflowRunPanel(); return; }
      if (e.target.closest('[data-wfrun-run]')) { closeWorkflowRunPanel(); runWorkflow(null); return; }
      if (e.target.closest('[data-wfrun-debug]')) { closeWorkflowRunPanel(); startDebugRun(selectedNodeId || null); return; }
      if (e.target.closest('[data-wfrun-retry]')) { closeWorkflowRunPanel(); retryFailedNodes(); return; }
      if (e.target.closest('[data-wfrun-timeline]')) { closeWorkflowRunPanel(); openRunTimelinePanel(); return; }
    });
    workflowRunPanelEl.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeWorkflowRunPanel(); return; } trapFocusIn(workflowRunPanelEl, e); });
    renderWorkflowRunPanel();
    setTimeout(function () { var c = workflowRunPanelEl ? workflowRunPanelEl.querySelector('.nx-template-close') : null; if (c) c.focus(); }, 0);
  }

  function closeTextPrompt() {
    if (textPromptEl && textPromptEl.parentNode) textPromptEl.parentNode.removeChild(textPromptEl);
    textPromptEl = null;
    textPromptCallback = null;
    var rf = lastFocusBeforePrompt;
    lastFocusBeforePrompt = null;
    if (rf && rf.focus && rf.isConnected) { try { rf.focus({ preventScroll: true }); } catch (e) {} }
  }

  function openTextPrompt(title, placeholder, initialValue, onSubmit) {
    closeTextPrompt();
    lastFocusBeforePrompt = document.activeElement;
    textPromptCallback = onSubmit;
    textPromptEl = document.createElement('div');
    textPromptEl.className = 'nx-prompt-overlay';
    textPromptEl.innerHTML =
      '<div class="nx-prompt-box" role="dialog" aria-modal="true" aria-label="' + escHtml(title) + '">' +
        '<div class="nx-prompt-title">' + escHtml(title) + '</div>' +
        '<input type="text" class="nx-prompt-input" placeholder="' + escHtml(placeholder || '') + '" value="' + escHtml(initialValue || '') + '" autocomplete="off">' +
        '<div class="nx-prompt-actions"><button type="button" class="nx-prompt-btn" data-prompt-cancel>Cancel</button><button type="button" class="nx-prompt-btn primary" data-prompt-ok>Apply</button></div>' +
      '</div>';
    document.body.appendChild(textPromptEl);
    var input = textPromptEl.querySelector('.nx-prompt-input');
    function submitPrompt() {
      var value = input ? input.value : '';
      var cb = textPromptCallback;
      closeTextPrompt();
      if (cb) cb(value);
    }
    textPromptEl.addEventListener('click', function (e) {
      if (e.target === textPromptEl || e.target.closest('[data-prompt-cancel]')) { closeTextPrompt(); return; }
      if (e.target.closest('[data-prompt-ok]')) submitPrompt();
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); submitPrompt(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeTextPrompt(); }
    });
    textPromptEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeTextPrompt(); return; }
      trapFocusIn(textPromptEl, e);
    });
    setTimeout(function () { if (input) { input.focus(); input.select(); } }, 0);
  }

  function alignSelected(mode) {
    var ids = selectedIds();
    if (ids.length < 2) { showToast('Select at least two nodes first', 'warn'); return; }
    var list = ids.map(function (id) {
      var n = nodes.find(function (x) { return x.id === id; });
      if (!n) return null;
      var el = canvas ? canvas.querySelector('.nx-node[data-node-id="' + id + '"]') : null;
      return { n: n, w: el ? el.offsetWidth : 264, h: el ? el.offsetHeight : 230 };
    }).filter(Boolean);
    if (list.length < 2) return;
    var minX = Math.min.apply(null, list.map(function (x) { return x.n.x; }));
    var maxX = Math.max.apply(null, list.map(function (x) { return x.n.x + x.w; }));
    var minY = Math.min.apply(null, list.map(function (x) { return x.n.y; }));
    var maxY = Math.max.apply(null, list.map(function (x) { return x.n.y + x.h; }));
    var midX = (minX + maxX) / 2;
    var midY = (minY + maxY) / 2;
    list.forEach(function (x) {
      if (mode === 'left') x.n.x = minX;
      else if (mode === 'right') x.n.x = maxX - x.w;
      else if (mode === 'center') x.n.x = Math.round(midX - x.w / 2);
      else if (mode === 'top') x.n.y = minY;
      else if (mode === 'bottom') x.n.y = maxY - x.h;
      else if (mode === 'middle') x.n.y = Math.round(midY - x.h / 2);
    });
    render();
    scheduleSave();
    showToast('Aligned selected nodes: ' + mode, 'info');
    announce('Aligned selected nodes ' + mode);
  }

  function distributeSelected(axis) {
    var ids = selectedIds();
    if (ids.length < 3) { showToast('Select at least three nodes first', 'warn'); return; }
    var list = ids.map(function (id) {
      var n = nodes.find(function (x) { return x.id === id; });
      if (!n) return null;
      var el = canvas ? canvas.querySelector('.nx-node[data-node-id="' + id + '"]') : null;
      return { n: n, w: el ? el.offsetWidth : 264, h: el ? el.offsetHeight : 230 };
    }).filter(Boolean);
    if (list.length < 3) return;
    var horiz = axis !== 'vertical';
    list.sort(function (a, b) { return horiz ? (a.n.x - b.n.x) : (a.n.y - b.n.y); });
    var first = horiz ? list[0].n.x + list[0].w / 2 : list[0].n.y + list[0].h / 2;
    var last = horiz ? list[list.length - 1].n.x + list[list.length - 1].w / 2 : list[list.length - 1].n.y + list[list.length - 1].h / 2;
    for (var i = 1; i < list.length - 1; i++) {
      var center = first + (last - first) * i / (list.length - 1);
      if (horiz) list[i].n.x = Math.round(center - list[i].w / 2);
      else list[i].n.y = Math.round(center - list[i].h / 2);
    }
    render();
    scheduleSave();
    showToast('Distributed selected nodes ' + (horiz ? 'horizontally' : 'vertically'), 'info');
    announce('Distributed selected nodes');
  }

  function runSelectedNodes() {
    var ids = selectedIds();
    if (!ids.length) { showToast('Select a node first', 'warn'); return; }
    var idx = 0;
    function next() {
      if (idx >= ids.length) { showToast('Ran ' + ids.length + ' selected node' + (ids.length === 1 ? '' : 's'), 'success'); return; }
      var id = ids[idx++];
      if (!nodes.some(function (n) { return n.id === id; })) { next(); return; }
      executeNode(id).then(function () { setTimeout(next, 50); }, function () { setTimeout(next, 50); });
    }
    next();
  }

  function toggleBypassSelected() {
    var ids = selectedIds();
    if (!ids.length) { showToast('Select a node first', 'warn'); return; }
    var allBypassed = ids.every(function (id) {
      var n = nodes.find(function (x) { return x.id === id; });
      return isNodeBypassed(n);
    });
    ids.forEach(function (id) {
      var n = nodes.find(function (x) { return x.id === id; });
      if (!n) return;
      if (!n.data) n.data = {};
      n.data.bypassed = !allBypassed;
    });
    renderNodes();
    var sel = selectedNodeId ? nodes.find(function (x) { return x.id === selectedNodeId; }) : null;
    if (sel) refreshInspectorValues(sel);
    scheduleSave();
    showToast(allBypassed ? 'Enabled selected nodes' : 'Bypassed selected nodes', 'info');
    announce(allBypassed ? 'Enabled selected nodes' : 'Bypassed selected nodes');
  }

  function tagSelectedNodes() {
    var ids = selectedIds();
    if (!ids.length) { showToast('Select a node first', 'warn'); return; }
    openTextPrompt('Tag selected nodes', 'verified, watch, court…', '', function (value) {
      var tags = sanitizeNodeTags(String(value || '').split(','));
      if (!tags.length) { showToast('Type at least one tag', 'warn'); return; }
      ids.forEach(function (id) {
        var n = nodes.find(function (x) { return x.id === id; });
        if (!n) return;
        if (!n.data) n.data = {};
        n.data.tags = sanitizeNodeTags((n.data.tags || []).concat(tags));
      });
      renderNodes();
      scheduleSave();
      showToast('Tagged ' + ids.length + ' node' + (ids.length === 1 ? '' : 's'), 'success');
      announce('Tagged selected nodes');
    });
  }

  function hideNodeFinder() {
    if (nodeFinderEl && nodeFinderEl.parentNode) nodeFinderEl.parentNode.removeChild(nodeFinderEl);
    nodeFinderEl = null;
    var rf = lastFocusBeforeFinder;
    lastFocusBeforeFinder = null;
    if (rf && rf.focus && rf.isConnected) {
      try { rf.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function openNodeFinder() {
    hideNodeFinder();
    hideContextMenu();
    hideNodeMenu();
    hideCommandPalette();
    lastFocusBeforeFinder = document.activeElement;
    nodeFinderEl = document.createElement('div');
    nodeFinderEl.className = 'nx-find-overlay';
    nodeFinderEl.innerHTML =
      '<div class="nx-find-box" role="dialog" aria-modal="true" aria-label="Find node on canvas">' +
        '<div class="nx-find-head">' +
          '<span class="nx-find-ic" aria-hidden="true">⌕</span>' +
          '<input class="nx-find-input" type="text" placeholder="Find a node on this canvas…" aria-label="Find a node on this canvas" autocomplete="off">' +
          '<span class="nx-find-count" id="nx-find-count"></span>' +
        '</div>' +
        '<div class="nx-find-list" role="listbox"></div>' +
        '<div class="nx-find-foot"><span><b>↑↓</b> navigate</span><span><b>Enter</b> center node</span><span><b>Esc</b> close</span></div>' +
      '</div>';
    document.body.appendChild(nodeFinderEl);
    var input = nodeFinderEl.querySelector('.nx-find-input');
    var list = nodeFinderEl.querySelector('.nx-find-list');
    var countEl = nodeFinderEl.querySelector('#nx-find-count');
    var shown = [];
    var active = 0;
    function renderFinderList() {
      var tokens = (input.value || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
      shown = nodes.map(function (n, i) {
        var info = TABS[n.tab] || { title: 'Node', group: '', color: 'var(--nx-accent)' };
        var label = nodeDisplayTitle(n);
        var tagText = n.data && Array.isArray(n.data.tags) ? n.data.tags.join(' ') : '';
        var noteText = n.data && n.data.note ? String(n.data.note) : '';
        var hay = [label, info.title, info.group, n.tab, n.id,
          (n.data && n.data.label) || '', (n.data && n.data.input) || '', (n.data && n.data.output) || '', (n.data && n.data.toolTitle) || '', tagText, noteText].join(' ').toLowerCase();
        var score = tokens.length ? searchScore(label, hay, tokens) : 0;
        return { node: n, index: i, info: info, score: score };
      }).filter(function (x) { return x.score >= 0; }).sort(function (a, b) {
        return b.score - a.score || a.index - b.index;
      });
      if (active >= shown.length) active = shown.length - 1;
      if (active < 0) active = 0;
      if (countEl) countEl.textContent = shown.length + ' / ' + nodes.length;
      if (!shown.length) {
        list.innerHTML = '<div class="nx-find-empty">No matching nodes on this canvas</div>';
        return;
      }
      list.innerHTML = shown.map(function (x, i) {
        var n = x.node;
        var label = nodeDisplayTitle(n);
        var sub = x.info.title + (n.data && n.data.tool ? ' · feature' : '') + ' · ' + x.info.group;
        return '<button type="button" class="nx-find-item' + (i === active ? ' active' : '') + '" data-find-index="' + i + '" role="option" aria-selected="' + (i === active ? 'true' : 'false') + '" style="--node-color:' + escHtml(x.info.color || 'var(--nx-accent)') + '">' +
          '<span class="nx-find-dot" aria-hidden="true"></span>' +
          '<span class="nx-find-copy"><span class="nx-find-name">' + escHtml(label) + '</span><span class="nx-find-sub">' + escHtml(sub) + '</span></span>' +
          '<span class="nx-find-id">' + escHtml(n.id) + '</span>' +
        '</button>';
      }).join('');
      var activeEl = list.querySelector('.nx-find-item.active');
      if (activeEl && activeEl.scrollIntoView) { try { activeEl.scrollIntoView({ block: 'nearest' }); } catch (e) {} }
    }
    function chooseFinder(i) {
      var item = shown[i];
      if (!item) return;
      hideNodeFinder();
      centerNode(item.node.id);
      announce('Centered node ' + nodeDisplayTitle(item.node));
    }
    input.addEventListener('input', function () { active = 0; renderFinderList(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        active = Math.min(shown.length - 1, active + 1);
        renderFinderList();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        active = Math.max(0, active - 1);
        renderFinderList();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        chooseFinder(active);
      }
    });
    list.addEventListener('click', function (e) {
      var item = e.target.closest('.nx-find-item');
      if (!item) return;
      chooseFinder(parseInt(item.getAttribute('data-find-index'), 10));
    });
    nodeFinderEl.addEventListener('mousedown', function (e) {
      if (e.target === nodeFinderEl) hideNodeFinder();
    });
    nodeFinderEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        hideNodeFinder();
        return;
      }
      trapFocusIn(nodeFinderEl, e);
    });
    renderFinderList();
    setTimeout(function () { if (input) { try { input.focus(); } catch (e) {} } }, 0);
  }

  function openCommandPalette() {
    hideProfileMenu();
    hideContextMenu();
    hideCommandPalette();
    lastFocusBeforePalette = document.activeElement;
    commandPaletteEl = document.createElement('div');
    commandPaletteEl.className = 'nx-cmd-overlay';
    commandPaletteEl.innerHTML =
      '<div class="nx-cmd-box" role="dialog" aria-modal="true" aria-label="Command palette">' +
        '<div class="nx-cmd-search-wrap">' +
          '<span class="nx-cmd-search-ic" aria-hidden="true">⌕</span>' +
          '<input type="text" class="nx-cmd-input" placeholder="Search modules, nodes and actions…" aria-label="Search commands">' +
        '</div>' +
        '<div class="nx-cmd-list" role="listbox"></div>' +
        '<div class="nx-cmd-foot"><span><b>↑↓</b> navigate</span><span><b>Enter</b> run</span><span><b>Esc</b> close</span></div>' +
      '</div>';
    document.body.appendChild(commandPaletteEl);
    var input = commandPaletteEl.querySelector('.nx-cmd-input');
    var list = commandPaletteEl.querySelector('.nx-cmd-list');
    var all = getPaletteCommands();
    var shown = [];
    var active = 0;
    var sectionOrder = ['Pinned', 'Recent', 'Selected node', 'Add module', 'Guided flows', 'Tools', 'Nodes', 'Profiles', 'Desktops', 'Cases', 'Facts & people', 'Global tools', 'Appearance', 'Actions'];
    function renderList() {
      var tokens = (input.value || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
      var byLabel = {};
      all.forEach(function (c) { if (!byLabel[c.label]) byLabel[c.label] = c; });
      var matched = all.map(function (c, idx) {
        var hay = (c.label + ' ' + c.sub).toLowerCase();
        if (!searchMatchesTokens(hay, tokens)) return null;
        return { c: c, idx: idx, score: searchScore(c.label, hay, tokens) };
      }).filter(Boolean).sort(function (a, b) {
        return b.score - a.score || a.idx - b.idx;
      }).map(function (x) { return x.c; });
      var pinned = pinnedCommandLabels.map(function (l) { return byLabel[l]; }).filter(function (c) {
        if (!c) return false;
        var hay = (c.label + ' ' + c.sub).toLowerCase();
        return !tokens.length || searchMatchesTokens(hay, tokens);
      });
      var pinnedSet = {};
      pinned.forEach(function (c) { pinnedSet[c.label] = true; });
      if (!tokens.length) {
        var recent = recentCommandLabels.map(function (l) { return byLabel[l]; }).filter(function (c) { return c && !pinnedSet[c.label]; });
        var recentSet = {};
        recent.forEach(function (c) { recentSet[c.label] = true; });
        var rest = matched.filter(function (c) { return !pinnedSet[c.label] && !recentSet[c.label]; });
        shown = pinned.map(function (c) { return Object.assign({}, c, { section: 'Pinned' }); })
          .concat(recent.map(function (c) { return Object.assign({}, c, { section: 'Recent' }); }))
          .concat(rest);
      } else {
        shown = pinned.map(function (c) { return Object.assign({}, c, { section: 'Pinned' }); })
          .concat(matched.filter(function (c) { return !pinnedSet[c.label]; }));
      }
      if (shown.length) {
        var buckets = {};
        shown.forEach(function (c, i) {
          var sec = paletteSectionFor(c);
          (buckets[sec] = buckets[sec] || []).push({ c: c, i: i });
        });
        var ordered = [];
        sectionOrder.forEach(function (sec) { if (buckets[sec]) ordered = ordered.concat(buckets[sec]); });
        Object.keys(buckets).forEach(function (sec) { if (sectionOrder.indexOf(sec) < 0) ordered = ordered.concat(buckets[sec]); });
        shown = ordered.map(function (x) { return Object.assign({}, x.c, { _section: paletteSectionFor(x.c) }); });
      }
      if (!shown.length) {
        list.innerHTML = '<div class="nx-cmd-empty">No matching commands — try module, tool, flow, case or action</div>';
        return;
      }
      if (active >= shown.length) active = shown.length - 1;
      if (active < 0) active = 0;
      var html = '';
      var lastSection = '';
      shown.forEach(function (c, i) {
        var sec = c._section || paletteSectionFor(c);
        if (sec !== lastSection) {
          html += '<div class="nx-cmd-section" role="presentation">' + escHtml(sec) + '</div>';
          lastSection = sec;
        }
        var isPinned = pinnedCommandLabels.indexOf(c.label) >= 0;
        html += '<div class="nx-cmd-row">' +
          '<button type="button" class="nx-cmd-item' + (i === active ? ' active' : '') + '" data-index="' + i + '" role="option">' +
            '<span class="nx-cmd-ic" aria-hidden="true">' + c.icon + '</span>' +
            '<span class="nx-cmd-copy"><span class="nx-cmd-label">' + escHtml(c.label) + '</span>' +
            '<span class="nx-cmd-sub">' + escHtml(c.sub) + '</span></span>' +
          '</button>' +
          '<button type="button" class="nx-cmd-pin' + (isPinned ? ' pinned' : '') + '" data-pin-index="' + i + '" title="' + (isPinned ? 'Unpin command' : 'Pin command to top') + '" aria-label="' + (isPinned ? 'Unpin command' : 'Pin command to top') + '" aria-pressed="' + (isPinned ? 'true' : 'false') + '">' + nxMenuIcon('star') + '</button>' +
        '</div>';
      });
      list.innerHTML = html;
      var activeEl = list.querySelector('.nx-cmd-item.active');
      if (activeEl && activeEl.scrollIntoView) activeEl.scrollIntoView({ block: 'nearest' });
    }
    function runIndex(i) {
      var cmd = shown[i];
      if (!cmd) return;
      rememberRecentCommand(cmd.label);
      hideCommandPalette();
      cmd.run();
    }
    input.addEventListener('input', function () { active = 0; renderList(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        active = Math.min(shown.length - 1, active + 1);
        renderList();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        active = Math.max(0, active - 1);
        renderList();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        runIndex(active);
      }
    });
    list.addEventListener('click', function (e) {
      var pinBtn = e.target.closest('.nx-cmd-pin');
      if (pinBtn) {
        e.preventDefault();
        e.stopPropagation();
        var pidx = parseInt(pinBtn.getAttribute('data-pin-index'), 10);
        var pcmd = shown[pidx];
        if (pcmd) togglePinnedCommand(pcmd.label);
        renderList();
        return;
      }
      var item = e.target.closest('.nx-cmd-item');
      if (!item) return;
      runIndex(parseInt(item.getAttribute('data-index'), 10));
    });
    commandPaletteEl.addEventListener('mousedown', function (e) {
      if (e.target === commandPaletteEl) hideCommandPalette();
    });
    commandPaletteEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        hideCommandPalette();
        return;
      }
      trapFocusIn(commandPaletteEl, e);
    });
    renderList();
    setTimeout(function () { input.focus(); }, 0);
  }

  /* ---------- Node right-click actions ---------- */
  function hideNodeMenu() {
    if (nodeMenuEl && nodeMenuEl.parentNode) nodeMenuEl.parentNode.removeChild(nodeMenuEl);
    nodeMenuEl = null;
    nodeMenuNodeId = null;
    var rf = lastFocusBeforeNodeMenu;
    lastFocusBeforeNodeMenu = null;
    if (rf && rf.focus && rf.isConnected) {
      try { rf.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function showNodeMenu(nodeId, clientX, clientY) {
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node) return;
    hideNodeMenu();
    hideContextMenu();
    hideGlobalMenu();
    hideProfileMenu();
    hideDesktopMenu();
    if (!isNodeSelected(nodeId) || selectedIds().length !== 1) {
      setSingleSelection(nodeId);
      renderNodes();
      updateInspectorTitle();
    }
    nodeMenuNodeId = nodeId;
    lastFocusBeforeNodeMenu = document.activeElement;
    var pinned = isNodePinned(node);
    var hasOutput = node.data && node.data.output != null && String(node.data.output).trim() !== '';
    var items = [
      { action: 'run', label: 'Run module', sub: 'Execute this node', icon: 'run' },
      { action: 'run-from', label: 'Run from here', sub: 'Run downstream chain', icon: 'runfrom' },
      { action: 'open', label: 'Open controls', sub: 'Expand the inspector for this node', icon: 'panel' },
      { action: 'duplicate', label: 'Duplicate node', sub: 'Copy on the canvas · Ctrl+D', icon: 'duplicate' },
      { action: 'copy', label: 'Copy node', sub: 'Copy to node clipboard · Ctrl+C', icon: 'copy' },
      { action: 'smart-connect', label: 'Smart connect', sub: 'Connect to recommended next node', icon: 'bolt' },
      { action: 'lineage', label: 'Show data lineage', sub: 'Upstream → node → downstream', icon: 'lineage' },
      { action: 'inspect-output', label: 'Inspect output', sub: 'JSON tree, fields, compare and pin', icon: 'output' },
      { action: node.data && node.data.locked ? 'unlock' : 'lock', label: node.data && node.data.locked ? 'Unlock node' : 'Lock node', sub: node.data && node.data.locked ? 'Allow moving and editing again' : 'Protect from moving, editing and deletion', icon: node.data && node.data.locked ? 'lockOpen' : 'lock' },
      { action: 'comment', label: 'Add comment', sub: 'Team note attached to this node', icon: 'comment' },
      { action: 'save-preset', label: 'Save as node preset', sub: 'Reuse this setup as a palette preset', icon: 'variant' },
      { action: pinned ? 'unpin' : 'pin', label: pinned ? 'Unpin from bar' : 'Pin to bar', sub: 'Favorite bar icon', icon: pinned ? 'star' : 'pin' },
      { action: isNodeBypassed(node) ? 'enable' : 'bypass', label: isNodeBypassed(node) ? 'Enable node' : 'Bypass node', sub: isNodeBypassed(node) ? 'Restore workflow execution' : 'Skip node with passthrough', icon: 'bypass' },
      { action: node.data && node.data.breakpoint ? 'breakpoint-off' : 'breakpoint-on', label: node.data && node.data.breakpoint ? 'Remove breakpoint' : 'Set breakpoint', sub: node.data && node.data.breakpoint ? 'Continue past this node automatically' : 'Pause workflow before this node', icon: 'bolt' },
      { action: 'case', label: 'Send output to case', sub: hasOutput ? 'Handoff to active case' : 'Run the node first', icon: 'send', disabled: !hasOutput },
      { action: 'delete', label: 'Delete node', sub: 'Remove this node and its wires', icon: 'delete', danger: true }
    ];
    if (isSubflowNode(node)) {
      items.splice(items.length - 1, 0,
        { action: 'subflow-open', label: 'Open subworkflow graph', sub: 'Inspect nested network and versions', icon: 'layers' },
        { action: 'subflow-desktop', label: 'Open as desktop', sub: 'Edit internal nodes in a separate desktop', icon: 'panel' },
        { action: 'subflow-expand', label: 'Expand into canvas nodes', sub: 'Replace this instance with its real nodes', icon: 'flow' }
      );
    }
    nodeMenuEl = document.createElement('div');
    nodeMenuEl.className = 'nx-node-menu';
    nodeMenuEl.setAttribute('role', 'menu');
    nodeMenuEl.setAttribute('aria-label', 'Node actions');
    nodeMenuEl.innerHTML = '<div class="nx-node-menu-title">' + escHtml(nodeDisplayTitle(node)) + '</div>' +
      items.map(function (it, i) {
        return '<button type="button" class="nx-node-menu-item' + (it.danger ? ' danger' : '') + '" role="menuitem" data-node-menu-action="' + it.action + '" data-node-menu-index="' + i + '"' + (it.disabled ? ' disabled' : '') + '>' +
          '<span class="nx-node-menu-ic" aria-hidden="true">' + nxMenuIcon(it.icon) + '</span>' +
          '<span class="nx-node-menu-copy"><span class="nx-node-menu-label">' + escHtml(it.label) + '</span>' +
          '<span class="nx-node-menu-sub">' + escHtml(it.sub) + '</span></span></button>';
      }).join('');
    document.body.appendChild(nodeMenuEl);
    var rect = nodeMenuEl.getBoundingClientRect();
    nodeMenuEl.style.left = Math.max(8, Math.min(clientX, window.innerWidth - rect.width - 8)) + 'px';
    nodeMenuEl.style.top = Math.max(8, Math.min(clientY, window.innerHeight - rect.height - 8)) + 'px';
    nodeMenuEl.addEventListener('click', function (e) {
      e.stopPropagation();
      var btn = e.target.closest('[data-node-menu-action]');
      if (!btn || btn.disabled) return;
      var action = btn.getAttribute('data-node-menu-action');
      var id = nodeMenuNodeId;
      hideNodeMenu();
      if (!id) return;
      if (action === 'run') executeNode(id);
      else if (action === 'run-from') runWorkflow(id);
      else if (action === 'open') openInspector(id, true);
      else if (action === 'duplicate') duplicateNode(id);
      else if (action === 'copy') copySelection();
      else if (action === 'smart-connect') smartConnectNode(id);
      else if (action === 'lineage') openLineageView(id);
      else if (action === 'inspect-output') openOutputInspector(id);
      else if (action === 'subflow-open') openSubflowGraphDialog(node.data && node.data.subflowId, id);
      else if (action === 'subflow-desktop') openSubflowAsDesktop(node.data && node.data.subflowId);
      else if (action === 'subflow-expand') expandSubflowInstance(id);
      else if (action === 'lock' || action === 'unlock') toggleNodeLock(id);
      else if (action === 'comment') { openInspector(id, true); commentPrompt(id); }
      else if (action === 'save-preset') saveNodeVariantPrompt(id);
      else if (action === 'pin' || action === 'unpin') togglePinnedNode(id);
      else if (action === 'bypass' || action === 'enable') toggleNodeBypass(id);
      else if (action === 'breakpoint-on' || action === 'breakpoint-off') toggleNodeBreakpoint(id);
      else if (action === 'case') sendNodeToCase(id);
      else if (action === 'delete') deleteNode(id);
    });
    nodeMenuEl.addEventListener('keydown', function (e) {
      var list = Array.prototype.slice.call(nodeMenuEl.querySelectorAll('.nx-node-menu-item:not(:disabled)'));
      var idx = list.indexOf(document.activeElement);
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        hideNodeMenu();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (list.length) (list[(idx + 1 + list.length) % list.length] || list[0]).focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (list.length) (list[(idx - 1 + list.length) % list.length] || list[0]).focus();
      } else if (e.key === 'Home' && list.length) {
        e.preventDefault();
        list[0].focus();
      } else if (e.key === 'End' && list.length) {
        e.preventDefault();
        list[list.length - 1].focus();
      } else {
        trapFocusIn(nodeMenuEl, e);
      }
    });
    setTimeout(function () {
      var first = nodeMenuEl ? nodeMenuEl.querySelector('.nx-node-menu-item:not(:disabled)') : null;
      if (first) { try { first.focus({ preventScroll: true }); } catch (e) {} }
    }, 0);
  }

  /* ---------- Connection right-click actions ---------- */
  function hideConnectionMenu() {
    if (connMenuEl && connMenuEl.parentNode) connMenuEl.parentNode.removeChild(connMenuEl);
    connMenuEl = null;
    connMenuId = null;
    var rf = lastFocusBeforeConnMenu;
    lastFocusBeforeConnMenu = null;
    if (rf && rf.focus && rf.isConnected) {
      try { rf.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function reverseConnection(connId) {
    var idx = connections.findIndex(function (c) { return c.id === connId; });
    if (idx < 0) return;
    var conn = connections[idx];
    var ends = logicalConnectionEnds(conn);
    var newFrom = ends.dst;
    var newTo = ends.src;
    var newFromPort = portKeyFor('output', portIndex(ends.dstPort));
    var newToPort = portKeyFor('input', portIndex(ends.srcPort));
    var next = { src: newFrom, srcPort: newFromPort, dst: newTo, dstPort: newToPort };
    var duplicate = connections.some(function (c) {
      if (c.id === connId) return false;
      var e = logicalConnectionEnds(c);
      return e.src === next.src && e.srcPort === next.srcPort && e.dst === next.dst && e.dstPort === next.dstPort;
    });
    if (duplicate) { showConnectionError('These nodes are already connected'); return; }
    var original = connections;
    connections = connections.filter(function (c) { return c.id !== connId; });
    var cycle = wouldCreateCycle(newFrom, newFromPort, newTo, newToPort);
    connections = original;
    if (cycle) { showConnectionError('Connection would create a loop'); return; }
    connections[idx] = { id: conn.id, fromNode: newFrom, fromPort: newFromPort, toNode: newTo, toPort: newToPort, label: sanitizeConnLabel(conn.label) };
    rebuildLinks();
    render();
    scheduleSave();
    showToast('Connection direction reversed', 'success');
    announce('Connection direction reversed');
  }

  function showConnectionMenu(connId, clientX, clientY) {
    var conn = connections.find(function (c) { return c.id === connId; });
    if (!conn) return;
    hideConnectionMenu();
    hideNodeMenu();
    hideContextMenu();
    hideGlobalMenu();
    hideProfileMenu();
    connMenuId = connId;
    lastFocusBeforeConnMenu = document.activeElement;
    var ends = logicalConnectionEnds(conn);
    var srcNode = nodes.find(function (n) { return n.id === ends.src; });
    var dstNode = nodes.find(function (n) { return n.id === ends.dst; });
    var title = (srcNode ? nodeDisplayTitle(srcNode) : 'Unknown') + ' → ' + (dstNode ? nodeDisplayTitle(dstNode) : 'Unknown');
    var items = [
      { action: 'label', label: 'Edit edge label', sub: conn.label ? 'Current: ' + conn.label : 'Show a short custom label on the wire', icon: 'edit' },
      { action: 'reverse', label: 'Reverse direction', sub: 'Swap source and target', icon: 'reverse' },
      { action: 'disconnect', label: 'Disconnect', sub: 'Remove this connection', icon: 'disconnect', danger: true }
    ];
    connMenuEl = document.createElement('div');
    connMenuEl.className = 'nx-conn-menu';
    connMenuEl.setAttribute('role', 'menu');
    connMenuEl.setAttribute('aria-label', 'Connection actions');
    connMenuEl.innerHTML = '<div class="nx-conn-menu-title">' + escHtml(title) + '</div>' +
      items.map(function (it) {
        return '<button type="button" class="nx-conn-menu-item' + (it.danger ? ' danger' : '') + '" role="menuitem" data-conn-menu-action="' + it.action + '">' +
          '<span class="nx-conn-menu-ic" aria-hidden="true">' + nxMenuIcon(it.icon) + '</span>' +
          '<span class="nx-conn-menu-copy"><span class="nx-conn-menu-label">' + escHtml(it.label) + '</span>' +
          '<span class="nx-conn-menu-sub">' + escHtml(it.sub) + '</span></span></button>';
      }).join('');
    document.body.appendChild(connMenuEl);
    var rect = connMenuEl.getBoundingClientRect();
    connMenuEl.style.left = Math.max(8, Math.min(clientX, window.innerWidth - rect.width - 8)) + 'px';
    connMenuEl.style.top = Math.max(8, Math.min(clientY, window.innerHeight - rect.height - 8)) + 'px';
    connMenuEl.addEventListener('click', function (e) {
      e.stopPropagation();
      var btn = e.target.closest('[data-conn-menu-action]');
      if (!btn) return;
      var action = btn.getAttribute('data-conn-menu-action');
      var id = connMenuId;
      hideConnectionMenu();
      if (!id) return;
      if (action === 'label') {
        var cc = connections.find(function (c) { return c.id === id; });
        if (cc) openTextPrompt('Edge label', 'Short label shown on the connection…', cc.label || '', function (val) {
          var c2 = connections.find(function (c) { return c.id === id; });
          if (!c2) return;
          c2.label = sanitizeConnLabel(val);
          render();
          scheduleSave();
          showToast(c2.label ? 'Edge label saved' : 'Edge label cleared', 'success');
        });
        return;
      }
      if (action === 'reverse') reverseConnection(id);
      else if (action === 'disconnect') deleteConnection(id);
    });
    connMenuEl.addEventListener('keydown', function (e) {
      var list = Array.prototype.slice.call(connMenuEl.querySelectorAll('.nx-conn-menu-item'));
      var idx = list.indexOf(document.activeElement);
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        hideConnectionMenu();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (list.length) (list[(idx + 1 + list.length) % list.length] || list[0]).focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (list.length) (list[(idx - 1 + list.length) % list.length] || list[0]).focus();
      } else {
        trapFocusIn(connMenuEl, e);
      }
    });
    setTimeout(function () {
      var first = connMenuEl ? connMenuEl.querySelector('.nx-conn-menu-item') : null;
      if (first) { try { first.focus({ preventScroll: true }); } catch (e) {} }
    }, 0);
  }

  /* ---------- Context menu: add any of the 12 modules ---------- */
  function hideContextMenu() {
    if (contextMenuEl && contextMenuEl.parentNode) contextMenuEl.parentNode.removeChild(contextMenuEl);
    contextMenuEl = null;
    var rf = lastFocusBeforeMenu;
    lastFocusBeforeMenu = null;
    if (rf && rf.focus && rf.isConnected) {
      try { rf.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function showContextMenu(clientX, clientY, opts) {
    hideNodeMenu();
    hideConnectionMenu();
    hideProfileMenu();
    hideContextMenu();
    opts = opts || {};
    lastFocusBeforeMenu = opts.anchorEl || document.activeElement;
    contextMenuEl = document.createElement('div');
    contextMenuEl.className = 'nx-context-menu';
    contextMenuEl.setAttribute('role', 'menu');
    contextMenuEl.setAttribute('aria-label', 'Add anything');
    var menuTools = getToolIndex().filter(function (t) { return !(noTeamsMode && isTeamsRelatedTool(t)); });
    var menuFilter = 'all';
    var html = '<div class="nx-context-menu-title">Add anything</div>' +
      '<input type="text" class="nx-context-menu-search" placeholder="Search modules, tools, actions, templates…" aria-label="Search modules, tools, actions and templates">' +
      '<div class="nx-context-menu-filters" role="group" aria-label="Filter add-anything results">' +
        [
          ['all', 'All', TAB_ORDER.length + menuTools.length + WORKFLOWS.length],
          ['modules', 'Modules', TAB_ORDER.length],
          ['tools', 'Tools', menuTools.length],
          ['flows', 'Flows', WORKFLOWS.length]
        ].map(function (x) {
          return '<button type="button" class="nx-context-menu-filter' + (x[0] === 'all' ? ' active' : '') + '" data-menu-filter="' + x[0] + '" aria-pressed="' + (x[0] === 'all' ? 'true' : 'false') + '">' + x[1] + ' <span>' + x[2] + '</span></button>';
        }).join('') +
      '</div>';
    if (recentSpecs.length) {
      html += '<div class="nx-context-menu-group-block nx-context-menu-recent-block" data-group="Recent">' +
        '<div class="nx-context-menu-group-title">Recent</div>';
      recentSpecs.forEach(function (spec, idx) {
        html += '<button type="button" class="nx-context-menu-recent" role="menuitem" data-recent-index="' + idx + '" data-search="' + escHtml((spec.title + ' ' + spec.group + ' recent').toLowerCase()) + '" title="Open recently used ' + escHtml(spec.title) + '">' +
          '<span class="nx-context-menu-ic nx-recent-ic" aria-hidden="true">' + nxMenuIcon('recent') + '</span>' +
          '<span class="nx-context-menu-copy"><span class="nx-context-menu-name">' + escHtml(spec.title) + '</span>' +
          '<span class="nx-context-menu-group">' + escHtml(spec.group || 'Recent') + '</span></span></button>';
      });
      html += '</div>';
    }
    var groupOrder = [
      { key: 'Overview', label: 'Start' },
      { key: 'Discover', label: 'Find' },
      { key: 'Analysis', label: 'Find & verify' },
      { key: 'Workflow', label: 'Connect & document' },
      { key: 'System', label: 'System' }
    ];
    groupOrder.forEach(function (g) {
      var group = g.key;
      var tabs = TAB_ORDER.filter(function (tabId) { return TABS[tabId].group === group; });
      if (!tabs.length) return;
      html += '<div class="nx-context-menu-group-block nx-context-menu-modules-block" data-group="' + escHtml(group) + '">' +
        '<div class="nx-context-menu-group-title">' + escHtml(g.label) + '</div>';
      tabs.forEach(function (tabId) {
        var info = TABS[tabId];
        html += '<button type="button" class="nx-context-menu-item" role="menuitem" data-tab-id="' + tabId + '" style="--node-color:' + (info.color || 'var(--nx-accent)') + '" data-search="' + escHtml((info.title + ' ' + info.group + ' ' + info.sub).toLowerCase()) + '">' +
          '<span class="nx-context-menu-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + info.icon + '</svg></span>' +
          '<span class="nx-context-menu-copy"><span class="nx-context-menu-name">' + info.title + '</span>' +
          '<span class="nx-context-menu-group">' + info.group + '</span></span></button>';
      });
      html += '</div>';
    });
    var tools = menuTools;
    if (tools.length) {
      html += '<div class="nx-context-menu-group-block nx-context-menu-tools-block" data-group="Tools" style="display:none">' +
        '<div class="nx-context-menu-group-title">Tools &amp; features</div>';
      tools.slice(0, 260).forEach(function (tool) {
        html += '<button type="button" class="nx-context-menu-tool" role="menuitem" data-tool-tab="' + tool.tab + '" data-tool-card="' + escHtml(tool.card) + '" data-search="' + escHtml((tool.title + ' ' + tool.group + ' ' + tool.card).toLowerCase()) + '" title="Open ' + escHtml(tool.title) + ' in a ' + escHtml(tool.group) + ' node">' +
          '<span class="nx-context-menu-ic nx-tool-ic" aria-hidden="true">' + nxMenuIcon('tool') + '</span>' +
          '<span class="nx-context-menu-copy"><span class="nx-context-menu-name">' + escHtml(tool.title) + '</span>' +
          '<span class="nx-context-menu-group">' + escHtml(tool.group) + '</span></span></button>';
      });
      html += '</div>';
    }
    html += '<div class="nx-context-menu-group-block nx-context-menu-flows-block" data-group="Templates">' +
      '<div class="nx-context-menu-group-title">Guided flows &amp; templates</div>';
    WORKFLOWS.forEach(function (wf, i) {
      var names = wf.tabs.map(function (tabId) { return TABS[tabId] ? TABS[tabId].title : tabId; }).join(' → ');
      html += '<button type="button" class="nx-context-menu-template" role="menuitem" data-template-index="' + i + '" data-search="' + escHtml((wf.name + ' template workflow ' + names).toLowerCase()) + '" title="' + escHtml(names) + '">' +
        '<span class="nx-context-menu-ic nx-template-ic" aria-hidden="true">' + nxMenuIcon('flow') + '</span>' +
        '<span class="nx-context-menu-copy"><span class="nx-context-menu-name">' + escHtml(wf.name) + '</span>' +
        '<span class="nx-context-menu-group">' + wf.tabs.length + ' connected nodes</span></span></button>';
    });
    customTemplates.forEach(function (tpl, ci) {
      html += '<button type="button" class="nx-context-menu-template nx-custom-template" role="menuitem" data-custom-template-index="' + ci + '" data-search="' + escHtml((tpl.name + ' custom template workflow ' + tpl.nodes.map(function (nn) { return TABS[nn.tab] ? TABS[nn.tab].title : nn.tab; }).join(' ')).toLowerCase()) + '" title="' + escHtml('Custom template · ' + tpl.nodes.length + ' nodes · ' + tpl.connections.length + ' links') + '">' +
        '<span class="nx-context-menu-ic nx-template-ic" aria-hidden="true">' + nxMenuIcon('flow') + '</span>' +
        '<span class="nx-context-menu-copy"><span class="nx-context-menu-name">' + escHtml(tpl.name) + '</span>' +
        '<span class="nx-context-menu-group">Custom · ' + tpl.nodes.length + ' node' + (tpl.nodes.length === 1 ? '' : 's') + '</span></span></button>';
    });
    html += '</div>';
    html += '<div class="nx-context-menu-empty" hidden>No matches — try dork, domain, image, person or case</div>';
    contextMenuEl.innerHTML = html;
    Array.prototype.forEach.call(contextMenuEl.querySelectorAll('.nx-context-menu-item, .nx-context-menu-template, .nx-context-menu-tool, .nx-context-menu-recent'), function (it, idx) {
      it.setAttribute('data-order', String(idx));
    });
    document.body.appendChild(contextMenuEl);
    var rect = contextMenuEl.getBoundingClientRect();
    var x, y;
    if (opts.anchorEl) {
      var ar = opts.anchorEl.getBoundingClientRect();
      x = ar.right - rect.width;
      y = ar.bottom + 8;
      if (y + rect.height > window.innerHeight - 10) y = Math.max(10, ar.top - rect.height - 8);
    } else {
      x = clientX;
      y = clientY;
    }
    contextMenuEl.style.left = Math.max(10, Math.min(x, window.innerWidth - rect.width - 10)) + 'px';
    contextMenuEl.style.top = Math.max(10, Math.min(y, window.innerHeight - rect.height - 10)) + 'px';
    var search = contextMenuEl.querySelector('.nx-context-menu-search');
    var empty = contextMenuEl.querySelector('.nx-context-menu-empty');
    var activeIndex = 0;
    function allItems() {
      return Array.prototype.slice.call(contextMenuEl.querySelectorAll('.nx-context-menu-item, .nx-context-menu-template, .nx-context-menu-tool, .nx-context-menu-recent'));
    }
    function visibleItems() {
      return allItems().filter(function (it) { return it.style.display !== 'none'; });
    }
    function paintActive() {
      var items = visibleItems();
      items.forEach(function (it, i) { it.classList.toggle('active', i === activeIndex); });
      if (items[activeIndex] && items[activeIndex].scrollIntoView) {
        try { items[activeIndex].scrollIntoView({ block: 'nearest' }); } catch (e) {}
      }
    }
    var filter = function () {
      var tokens = (search.value || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
      var visible = 0;
      var allowModules = menuFilter === 'all' || menuFilter === 'modules';
      var allowTools = menuFilter === 'tools' || (menuFilter === 'all' && tokens.length > 0);
      var allowFlows = menuFilter === 'all' || menuFilter === 'flows';
      var allowRecent = menuFilter === 'all' && !tokens.length;
      contextMenuEl.querySelectorAll('.nx-context-menu-group-block').forEach(function (block) {
        var isTools = block.classList.contains('nx-context-menu-tools-block');
        var isRecent = block.classList.contains('nx-context-menu-recent-block');
        var isModules = block.classList.contains('nx-context-menu-modules-block');
        var isFlows = block.classList.contains('nx-context-menu-flows-block');
        if (isTools && !allowTools) { block.style.display = 'none'; return; }
        if (isRecent && !allowRecent) { block.style.display = 'none'; return; }
        if (isModules && !allowModules) { block.style.display = 'none'; return; }
        if (isFlows && !allowFlows) { block.style.display = 'none'; return; }
        var any = false;
        var items = Array.prototype.slice.call(block.querySelectorAll('.nx-context-menu-item, .nx-context-menu-template, .nx-context-menu-tool, .nx-context-menu-recent'));
        var scored = items.map(function (item) {
          var hay = item.getAttribute('data-search') || '';
          var nameEl = item.querySelector('.nx-context-menu-name');
          var label = nameEl ? nameEl.textContent : item.textContent;
          var match = tokens.length ? searchMatchesTokens(hay, tokens) : true;
          return {
            item: item,
            match: match,
            score: tokens.length ? searchScore(label, hay, tokens) : 0,
            order: parseInt(item.getAttribute('data-order') || '0', 10)
          };
        });
        scored.sort(function (a, b) { return b.score - a.score || a.order - b.order; });
        scored.forEach(function (x) {
          x.item.style.display = x.match ? '' : 'none';
          if (x.match) { any = true; visible++; }
          block.appendChild(x.item);
        });
        block.style.display = any ? '' : 'none';
      });
      if (empty) empty.hidden = visible > 0;
      activeIndex = 0;
      paintActive();
    };
    contextMenuEl.querySelectorAll('[data-menu-filter]').forEach(function (chip) {
      chip.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        menuFilter = chip.getAttribute('data-menu-filter') || 'all';
        contextMenuEl.querySelectorAll('[data-menu-filter]').forEach(function (c) {
          var on = c === chip;
          c.classList.toggle('active', on);
          c.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        filter();
      });
    });
    filter();
    if (search) {
      search.addEventListener('input', filter);
      search.addEventListener('keydown', function (e) {
        var items = visibleItems();
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          activeIndex = Math.min(items.length - 1, activeIndex + 1);
          paintActive();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          activeIndex = Math.max(0, activeIndex - 1);
          paintActive();
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (items[activeIndex]) items[activeIndex].click();
        }
      });
    }
    contextMenuEl.addEventListener('mousemove', function (e) {
      var item = e.target.closest('.nx-context-menu-item, .nx-context-menu-template, .nx-context-menu-tool, .nx-context-menu-recent');
      if (!item) return;
      var items = visibleItems();
      var idx = items.indexOf(item);
      if (idx >= 0 && idx !== activeIndex) { activeIndex = idx; paintActive(); }
    });
    contextMenuEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        hideContextMenu();
        return;
      }
      trapFocusIn(contextMenuEl, e);
    });
    contextMenuEl.addEventListener('click', function (e) {
      var btn = e.target.closest('.nx-context-menu-item, .nx-context-menu-template, .nx-context-menu-tool, .nx-context-menu-recent');
      if (!btn) return;
      var tabId = btn.getAttribute('data-tab-id');
      var templateIndex = btn.getAttribute('data-template-index');
      var toolTab = btn.getAttribute('data-tool-tab');
      var toolCard = btn.getAttribute('data-tool-card');
      var recentIndex = btn.getAttribute('data-recent-index');
      var customTemplateIndex = btn.getAttribute('data-custom-template-index');
      hideContextMenu();
      if (customTemplateIndex != null) {
        var customTpl = customTemplates[parseInt(customTemplateIndex, 10)];
        if (customTpl) instantiateCustomTemplate(customTpl);
        return;
      }
      if (recentIndex != null) {
        var spec = recentSpecs[parseInt(recentIndex, 10)];
        if (spec) {
          if (spec.card) openToolInNode(spec.tab, spec.card);
          else addModuleSmart(spec.tab);
        }
        return;
      }
      if (toolTab && toolCard) {
        openToolInNode(toolTab, toolCard);
        return;
      }
      if (templateIndex != null) {
        addWorkflowTemplate(WORKFLOWS[parseInt(templateIndex, 10)]);
        return;
      }
      if (!tabId) return;
      if (opts.placeAtCenter) {
        addModuleSmart(tabId);
      } else {
        var cr = canvasWrap.getBoundingClientRect();
        var wx = (clientX - cr.left - panX) / zoom;
        var wy = (clientY - cr.top - panY) / zoom;
        createNodeAt(tabId, wx, wy);
      }
    });
    setTimeout(function () { if (search) search.focus(); }, 0);
  }

  function setupContextMenu() {
    canvasWrap.addEventListener('contextmenu', function (e) {
      if (e.target.closest('.nx-node, .nx-inspector, .nx-view-controls, .nx-hint')) return;
      e.preventDefault();
      showContextMenu(e.clientX, e.clientY);
    });
    canvasWrap.addEventListener('dblclick', function (e) {
      if (e.target.closest('.nx-node, .nx-inspector, .nx-view-controls, .nx-hint, .nx-connections')) return;
      e.preventDefault();
      showContextMenu(e.clientX, e.clientY);
    });
    document.addEventListener('mousedown', function (e) {
      if (contextMenuEl && !contextMenuEl.contains(e.target)) hideContextMenu();
      if (nodeMenuEl && !nodeMenuEl.contains(e.target)) hideNodeMenu();
      if (connMenuEl && !connMenuEl.contains(e.target)) hideConnectionMenu();
      if (groupMenuEl && !groupMenuEl.contains(e.target)) hideGroupMenu();
      if (globalMenuEl && !globalMenuEl.contains(e.target) && !e.target.closest('.nx-global-btn')) hideGlobalMenu();
      if (profileMenuEl && !profileMenuEl.contains(e.target) && !e.target.closest('.nx-profile-btn')) hideProfileMenu();
      if (desktopMenuEl && !desktopMenuEl.contains(e.target)) hideDesktopMenu();
    });
  }

  /* ---------- Background click deselect ---------- */
  document.addEventListener('click', function (e) {
    if (ignoreNextClick) { ignoreNextClick = false; return; }
    if (!e.target.closest('.nx-node') && !e.target.closest('.nx-inspector') && !e.target.closest('.nx-add-btn') &&
        !e.target.closest('.nx-context-menu') && !e.target.closest('.nx-node-menu') && !e.target.closest('.nx-conn-menu') && !e.target.closest('.nx-group-frame') && !e.target.closest('.nx-group-menu') && !e.target.closest('.nx-sandbox-zone') && !e.target.closest('.nx-prompt-overlay') && !e.target.closest('.nx-template-overlay') && !e.target.closest('.nx-lineage-panel') && !e.target.closest('.nx-sticky-note') && !e.target.closest('.nx-find-overlay') && !e.target.closest('.nx-cmd-overlay') && !e.target.closest('.nx-help-overlay') && !e.target.closest('.nx-global-menu') && !e.target.closest('.nx-profile-menu') && !e.target.closest('.nx-desktop-menu') && !e.target.closest('.nx-desktop-rename-input') && !e.target.closest('.nx-profile-dock') && !e.target.closest('.nx-collab-fab') && !e.target.closest('.nx-top-bar') && !e.target.closest('.nx-bottom-bar') && !e.target.closest('.nx-view-controls') && !e.target.closest('.nx-desktop-bar') && !e.target.closest('.nx-minimap') && !e.target.closest('.nx-hint') && !e.target.closest('.nx-facts-card') &&
        !e.target.closest('.nx-connections')) {
      deselectNode();
    }
  }, true);

  /* ---------- Floating Collaboration icon (independent of bars/zoom/desktops) ---------- */
  function initFloatingCollab() {
    var app = document.querySelector('.nx-app');
    if (!app || app.querySelector('.nx-collab-fab')) return;
    var POS_KEY = 'hugin_nodes_collab_pos_v1';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'nx-collab-fab';
    btn.setAttribute('aria-label', 'Teams & Collaboration');
    btn.setAttribute('title', 'Teams & Collaboration · drag to move');
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.5A4.5 4.5 0 0 1 20.5 19"/></svg><span class="nx-collab-fab-label">Teams</span>';
    app.appendChild(btn);

    function clampPos(x, y) {
      var w = btn.offsetWidth || 46;
      var h = btn.offsetHeight || 46;
      return {
        x: Math.max(8, Math.min(window.innerWidth - w - 8, Number(x) || 0)),
        y: Math.max(8, Math.min(window.innerHeight - h - 8, Number(y) || 0))
      };
    }

    var pos = null;
    try {
      var raw = localStorage.getItem(POS_KEY);
      if (raw) {
        var saved = JSON.parse(raw);
        if (saved && isFinite(saved.x) && isFinite(saved.y)) pos = { x: Number(saved.x), y: Number(saved.y) };
      }
    } catch (e) {}
    if (!pos) pos = { x: 16, y: 64 };
    pos = clampPos(pos.x, pos.y);
    function applyPos() {
      btn.style.left = pos.x + 'px';
      btn.style.top = pos.y + 'px';
    }
    applyPos();
    function savePos() {
      try { localStorage.setItem(POS_KEY, JSON.stringify({ x: Math.round(pos.x), y: Math.round(pos.y) })); } catch (e) {}
    }

    var suppressClick = false;
    var drag = null;
    function startDrag(clientX, clientY) {
      drag = { startX: clientX, startY: clientY, x: pos.x, y: pos.y, moved: false };
      btn.classList.add('dragging');
    }
    function moveDrag(clientX, clientY) {
      if (!drag) return;
      var dx = clientX - drag.startX;
      var dy = clientY - drag.startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) drag.moved = true;
      if (!drag.moved) return;
      pos = clampPos(drag.x + dx, drag.y + dy);
      applyPos();
    }
    function endDrag() {
      if (!drag) return;
      var moved = drag.moved;
      drag = null;
      btn.classList.remove('dragging');
      if (moved) {
        suppressClick = true;
        savePos();
        announce('Collaboration icon moved');
        setTimeout(function () { suppressClick = false; }, 60);
      }
    }
    btn.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      startDrag(e.clientX, e.clientY);
      function onMove(ev) { moveDrag(ev.clientX, ev.clientY); }
      function onUp() {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        endDrag();
      }
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });
    btn.addEventListener('touchstart', function (e) {
      if (!e.touches || e.touches.length !== 1) return;
      e.preventDefault();
      e.stopPropagation();
      var t = e.touches[0];
      startDrag(t.clientX, t.clientY);
      function onMove(ev) {
        if (!ev.touches || !ev.touches.length) return;
        ev.preventDefault();
        moveDrag(ev.touches[0].clientX, ev.touches[0].clientY);
      }
      function onEnd() {
        window.removeEventListener('touchmove', onMove);
        window.removeEventListener('touchend', onEnd);
        window.removeEventListener('touchcancel', onEnd);
        endDrag();
      }
      window.addEventListener('touchmove', onMove, { passive: false });
      window.addEventListener('touchend', onEnd);
      window.addEventListener('touchcancel', onEnd);
    }, { passive: false });

    var collabObserved = null;
    function syncCollabBtn() {
      var ov = document.getElementById('od-collab-overlay');
      var open = !!(ov && !ov.hidden);
      btn.setAttribute('aria-expanded', String(open));
      btn.classList.toggle('active', open);
      observeCollabOverlay();
    }
    function observeCollabOverlay() {
      var ov = document.getElementById('od-collab-overlay');
      if (!ov || ov === collabObserved || !window.MutationObserver) return;
      collabObserved = ov;
      var mo = new MutationObserver(syncCollabBtn);
      mo.observe(ov, { attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
    }
    btn.addEventListener('click', function (e) {
      if (suppressClick) { e.preventDefault(); e.stopPropagation(); return; }
      e.stopPropagation();
      if (typeof window.odCollabToggle === 'function') {
        try { window.odCollabToggle(); } catch (err) {}
        announce('Collaboration panel');
      } else {
        showToast('Collaboration is unavailable', 'warn');
      }
      setTimeout(syncCollabBtn, 60);
    });
    btn.addEventListener('dblclick', function (e) {
      e.preventDefault();
      e.stopPropagation();
      pos = clampPos(16, 64);
      applyPos();
      savePos();
      showToast('Collaboration icon reset to corner', 'info');
    });
    window.addEventListener('resize', function () {
      pos = clampPos(pos.x, pos.y);
      applyPos();
    });
    observeCollabOverlay();
    syncCollabBtn();
  }

  /* ---------- Favorite nodes on the bar ---------- */
  function nextProfileColor() {
    var used = profiles.map(function (p) { return p.color; }).filter(Boolean);
    for (var i = 0; i < PROFILE_COLORS.length; i++) if (used.indexOf(PROFILE_COLORS[i]) < 0) return PROFILE_COLORS[i];
    return PROFILE_COLORS[profiles.length % PROFILE_COLORS.length];
  }

  function buildProfileGraph(defs) {
    var nodesOut = [], conns = [];
    (defs || []).forEach(function (def, i) {
      var d = typeof def === 'string' ? { tab: def } : def;
      if (!d || !TABS[d.tab]) return;
      var tabIndex = nodesOut.length;
      nodesOut.push({
        id: 'node-' + (tabIndex + 1),
        tab: d.tab,
        x: 60 + (tabIndex % 3) * 340,
        y: 120 + Math.floor(tabIndex / 3) * 300,
        isStart: false,
        data: { input: '', output: '', label: d.label || '', tool: d.tool || '', toolTitle: d.toolTitle || '', action: d.action || '', lastRun: '', runs: [], tags: [], note: '', bypassed: false, trigger: { type: 'none', seconds: 30 }, pinnedOutput: '', comments: [], locked: false, lockedBy: '', logic: sanitizeNodeLogic(d.tab, null), branch: '', subflowId: '', subflowVersion: 0, transform: sanitizeNodeTransform(d.tab, null), outputMap: '', table: sanitizeNodeTable(null), sensitive: false }
      });
      if (tabIndex > 0) {
        conns.push({ id: 'conn-' + tabIndex, fromNode: 'node-' + tabIndex, fromPort: 'output', toNode: 'node-' + (tabIndex + 1), toPort: 'input' });
      }
    });
    return nodesOut.length ? { v: 1, nodes: nodesOut, connections: conns, view: { panX: 0, panY: 0, zoom: 1 } } : null;
  }

  function sanitizeFavorites(arr) {
    return Array.isArray(arr) ? arr.filter(function (f) { return f && f.tab && TABS[f.tab]; }).slice(0, 16).map(function (f) {
      return {
        key: String(f.key || (f.tab + '|' + (f.tool || '') + '|' + (f.action || '') + '|' + (f.label || '') + '|' + (f.title || ''))),
        tab: f.tab,
        tool: f.tool || '',
        toolTitle: f.toolTitle || '',
        action: f.action || '',
        label: f.label || '',
        title: f.title || TABS[f.tab].title,
        bar: f.bar === 'bottom' ? 'bottom' : 'top'
      };
    }) : [];
  }

  function loadFavorites() {
    profiles = [];
    activeProfileId = 'default';
    try {
      var rawProfiles = localStorage.getItem(PROFILES_KEY);
      if (rawProfiles) {
        var pd = JSON.parse(rawProfiles);
        if (pd && Array.isArray(pd.profiles)) {
          profiles = pd.profiles.filter(function (p) { return p && p.id; }).slice(0, 24).map(function (p, idx) {
            var pname = String(p.name || 'Profile').slice(0, 60);
            if (p.id === 'casework' && pname === 'Journalist & Casework') pname = 'Journalist workflow';
            return {
              id: String(p.id),
              name: pname,
              color: String(p.color || PROFILE_COLORS[idx % PROFILE_COLORS.length]),
              favorites: sanitizeFavorites(p.favorites),
              graph: p.graph && Array.isArray(p.graph.nodes) && p.graph.nodes.length ? p.graph : null
            };
          });
          activeProfileId = (pd.active && profiles.some(function (p) { return p.id === pd.active; })) ? String(pd.active) : (profiles[0] ? profiles[0].id : 'default');
        }
      }
    } catch (e) {}
    if (!profiles.length) {
      var legacy = [];
      try {
        var raw = localStorage.getItem(FAVORITES_KEY);
        if (raw) legacy = sanitizeFavorites(JSON.parse(raw));
      } catch (e2) {}
      if (legacy.length) {
        profiles = [{ id: 'default', name: 'My dock', color: PROFILE_COLORS[0], favorites: legacy, graph: null }];
      } else {
        var completeDefs = [
          { tab: 'dashboard-tab', title: TABS['dashboard-tab'].title, bar: 'top' },
          { tab: 'generator-tab', title: TABS['generator-tab'].title, bar: 'top' },
          { tab: 'case-tab', title: TABS['case-tab'].title, bar: 'top' },
          { tab: 'bc-net-tab', title: TABS['bc-net-tab'].title, bar: 'top' },
          { tab: 'er-map-tab', title: TABS['er-map-tab'].title, bar: 'top' },
          { tab: 'bc-id-tab', title: TABS['bc-id-tab'].title, bar: 'top' },
          { tab: 'geo-tab', title: TABS['geo-tab'].title, bar: 'top' },
          { tab: 'bc-img-tab', title: TABS['bc-img-tab'].title, bar: 'top' },
          { tab: 'ai-tab', title: TABS['ai-tab'].title, bar: 'top' },
          { tab: 'api-tab', title: TABS['api-tab'].title, bar: 'top' },
          { tab: 'user-tab', title: TABS['user-tab'].title, bar: 'top' },
          { tab: 'tools-tab', title: TABS['tools-tab'].title, bar: 'top' },
          { tab: 'common-tab', tool: 'common:compare', toolTitle: 'Compare cases & common denominators', title: 'Compare cases & common denominators', bar: 'top' },
          { tab: 'server-tab', title: 'Helper Server', bar: 'top' }
        ];
        var personalDefs = [
          { tab: 'generator-tab', title: TABS['generator-tab'].title, bar: 'top' },
          { tab: 'bc-id-tab', title: TABS['bc-id-tab'].title, bar: 'top' },
          { tab: 'bc-img-tab', title: TABS['bc-img-tab'].title, bar: 'top' },
          { tab: 'geo-tab', title: TABS['geo-tab'].title, bar: 'top' },
          { tab: 'bc-net-tab', title: TABS['bc-net-tab'].title, bar: 'top' },
          { tab: 'tools-tab', title: TABS['tools-tab'].title, bar: 'top' }
        ];
        var caseworkDefs = [
          { tab: 'dashboard-tab', title: TABS['dashboard-tab'].title, bar: 'top' },
          { tab: 'case-tab', title: TABS['case-tab'].title, bar: 'top' },
          { tab: 'bc-net-tab', title: TABS['bc-net-tab'].title, bar: 'top' },
          { tab: 'er-map-tab', title: TABS['er-map-tab'].title, bar: 'top' },
          { tab: 'common-tab', tool: 'common:compare', toolTitle: 'Compare cases & common denominators', title: 'Compare cases & common denominators', bar: 'top' },
          { tab: 'bc-img-tab', title: TABS['bc-img-tab'].title, bar: 'top' },
          { tab: 'bc-id-tab', title: TABS['bc-id-tab'].title, bar: 'top' },
          { tab: 'ai-tab', title: TABS['ai-tab'].title, bar: 'top' },
          { tab: 'tools-tab', title: TABS['tools-tab'].title, bar: 'top' }
        ];
        var simpleDefs = [
          { tab: 'generator-tab', title: TABS['generator-tab'].title, bar: 'top' },
          { tab: 'case-tab', title: TABS['case-tab'].title, bar: 'top' },
          { tab: 'bc-id-tab', title: TABS['bc-id-tab'].title, bar: 'top' },
          { tab: 'bc-img-tab', title: TABS['bc-img-tab'].title, bar: 'top' },
          { tab: 'geo-tab', title: TABS['geo-tab'].title, bar: 'top' },
          { tab: 'bc-net-tab', title: TABS['bc-net-tab'].title, bar: 'top' },
          { tab: 'common-tab', tool: 'common:compare', toolTitle: 'Compare cases & common denominators', title: 'Compare cases & common denominators', bar: 'top' }
        ];
        profiles = [
          { id: 'default', name: 'Simple', color: PROFILE_COLORS[0], favorites: sanitizeFavorites(simpleDefs), graph: null },
          { id: 'personal', name: 'Personal search', color: PROFILE_COLORS[1], favorites: sanitizeFavorites(personalDefs), graph: buildProfileGraph(['generator-tab', 'bc-id-tab', 'bc-img-tab', 'geo-tab']) },
          { id: 'casework', name: 'Journalist workflow', color: PROFILE_COLORS[2], favorites: sanitizeFavorites(caseworkDefs), graph: buildProfileGraph(['dashboard-tab', 'generator-tab', 'bc-net-tab', 'er-map-tab', 'case-tab', { tab: 'common-tab', tool: 'common:compare', toolTitle: 'Compare cases & common denominators' }]) },
          { id: 'complete', name: 'Complete', color: PROFILE_COLORS[3], favorites: sanitizeFavorites(completeDefs), graph: null }
        ];
      }
      activeProfileId = 'default';
    }
    var activeDesk = desktops.filter(function (d) { return d.id === activeDesktopId; })[0];
    if (activeDesk && activeDesk.profileId && profiles.some(function (p) { return p.id === activeDesk.profileId; })) {
      activeProfileId = activeDesk.profileId;
    } else if (activeDesk && !activeDesk.profileId) {
      activeDesk.profileId = activeProfileId;
    }
    var active = profiles.filter(function (p) { return p.id === activeProfileId; })[0] || profiles[0];
    activeProfileId = active.id;
    favorites = active.favorites.map(function (f) { return Object.assign({}, f); });
    saveFavorites();
    if (activeDesk) {
      activeDesk.profileId = activeProfileId;
      if (/^Desktop \d+$/.test(String(activeDesk.name || ''))) activeDesk.name = active.name;
      saveDesktopsStore();
    }
  }

  function saveProfiles() {
    try { localStorage.setItem(PROFILES_KEY, JSON.stringify({ active: activeProfileId, profiles: profiles })); } catch (e) {}
  }

  function saveFavorites() {
    try { localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites)); } catch (e) {}
    var active = profiles.filter(function (p) { return p.id === activeProfileId; })[0];
    if (active) active.favorites = favorites.map(function (f) { return Object.assign({}, f); });
    saveProfiles();
  }

  function renderProfileButton() {
    var btn = document.querySelector('.nx-profile-btn');
    if (!btn) return;
    var active = profiles.filter(function (p) { return p.id === activeProfileId; })[0];
    var name = active ? active.name : 'Default';
    btn.setAttribute('title', 'Workspace profiles · ' + name);
    btn.setAttribute('aria-label', 'Workspace profiles: ' + name);
  }

  function favoriteKeyForNode(node) {
    if (!node) return '';
    var d = node.data || {};
    return [node.tab, d.tool || '', d.action || '', d.label || '', nodeDisplayTitle(node)].join('|');
  }

  function isNodePinned(node) {
    if (!node) return false;
    var key = favoriteKeyForNode(node);
    return favorites.some(function (f) { return f.key === key; });
  }

  function renderFavorites() {
    var hosts = document.querySelectorAll('.nx-favorites');
    Array.prototype.forEach.call(hosts, function (host) {
      var bar = host.getAttribute('data-bar') === 'bottom' ? 'bottom' : 'top';
      host.innerHTML = favorites.map(function (f, i) {
        return { f: f, i: i };
      }).filter(function (x) {
        return (x.f.bar === 'bottom' ? 'bottom' : 'top') === bar;
      }).map(function (x) {
        var f = x.f;
        var info = TABS[f.tab] || { icon: '', color: 'var(--nx-accent)' };
        return '<button type="button" class="nx-fav-btn" data-fav-index="' + x.i + '" style="--fav-color:' + (info.color || 'var(--nx-accent)') + '" title="Open ' + escHtml(f.title) + ' · right-click to remove" aria-label="Open ' + escHtml(f.title) + '">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + info.icon + '</svg>' +
        '</button>';
      }).join('');
    });
    renderProfileButton();
    renderProfileDock();
  }

  function ensureProfileDock() {
    if (profileDockEl) return profileDockEl;
    var app = document.querySelector('.nx-app');
    if (!app) return null;
    profileDockEl = document.createElement('div');
    profileDockEl.className = 'nx-profile-dock';
    profileDockEl.setAttribute('role', 'group');
    profileDockEl.setAttribute('aria-label', 'Workspace profiles');
    app.appendChild(profileDockEl);
    profileDockEl.addEventListener('click', function (e) {
      e.stopPropagation();
      var newNet = e.target.closest('[data-new-network]');
      if (newNet) { e.stopPropagation(); createNewNetwork(); return; }
      var manage = e.target.closest('[data-profile-manage]');
      if (manage) { e.stopPropagation(); openProfileMenu(manage); return; }
      var btn = e.target.closest('[data-profile-dock-id]');
      if (!btn) return;
      switchProfile(btn.getAttribute('data-profile-dock-id'));
    });
    return profileDockEl;
  }

  function renderProfileDock() {
    var dock = ensureProfileDock();
    if (!dock) return;
    dock.innerHTML = profiles.map(function (p, i) {
      var color = p.color || PROFILE_COLORS[i % PROFILE_COLORS.length];
      var initial = String(p.name || 'P').trim().slice(0, 1).toUpperCase() || 'P';
      return '<button type="button" class="nx-profile-dock-btn' + (p.id === activeProfileId ? ' active' : '') + '" data-profile-dock-id="' + escHtml(p.id) + '" style="--profile-color:' + escHtml(color) + '" title="' + escHtml(p.name) + ' · saved node network profile" aria-label="Open profile ' + escHtml(p.name) + '" aria-pressed="' + (p.id === activeProfileId ? 'true' : 'false') + '"><span>' + escHtml(initial) + '</span></button>';
    }).join('') + '<button type="button" class="nx-profile-dock-new" data-new-network title="New node network" aria-label="New node network">＋</button><button type="button" class="nx-profile-dock-manage" data-profile-manage title="Manage profiles" aria-label="Manage profiles">▤</button>';
  }

  function pinNodeToBar(nodeId, bar) {
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node) return false;
    var targetBar = bar === 'bottom' ? 'bottom' : 'top';
    var key = favoriteKeyForNode(node);
    var existing = favorites.filter(function (f) { return f.key === key; })[0];
    if (existing) {
      if ((existing.bar || 'top') === targetBar) return false;
      existing.bar = targetBar;
      saveFavorites();
      renderFavorites();
      return true;
    }
    var d = node.data || {};
    favorites.push({
      key: key,
      tab: node.tab,
      tool: d.tool || '',
      toolTitle: d.toolTitle || '',
      action: d.action || '',
      label: d.label || '',
      title: nodeDisplayTitle(node),
      bar: targetBar
    });
    if (favorites.length > 16) favorites.shift();
    saveFavorites();
    renderFavorites();
    if (typeof refreshInspectorValues === 'function') {
      var n = nodes.find(function (item) { return item.id === selectedNodeId; });
      if (n) refreshInspectorValues(n);
    }
    return true;
  }

  function removeFavorite(index) {
    if (index < 0 || index >= favorites.length) return;
    favorites.splice(index, 1);
    saveFavorites();
    renderFavorites();
    var n = nodes.find(function (item) { return item.id === selectedNodeId; });
    if (n) refreshInspectorValues(n);
  }

  function togglePinnedNode(nodeId) {
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node) return;
    var key = favoriteKeyForNode(node);
    var idx = -1;
    favorites.forEach(function (f, i) { if (f.key === key) idx = i; });
    if (idx >= 0) {
      removeFavorite(idx);
      showToast('Removed from bar', 'info');
      announce('Favorite removed from bar');
    } else {
      pinNodeToBar(nodeId);
      showToast('Pinned to bar', 'success');
      announce('Node pinned as favorite icon on the bar');
    }
  }

  function openFavorite(fav) {
    if (!fav || !TABS[fav.tab]) return;
    var existing = nodes.filter(function (n) {
      if (n.tab !== fav.tab) return false;
      var d = n.data || {};
      if (fav.tool && d.tool !== fav.tool) return false;
      if (fav.action && d.action !== fav.action) return false;
      if (!fav.tool && !fav.action && d.tool) return false;
      if (fav.label && String(d.label || '') !== fav.label) return false;
      return true;
    })[0];
    if (existing) {
      centerNode(existing.id);
      announce('Focused favorite ' + fav.title);
      return;
    }
    var rect = canvasWrap.getBoundingClientRect();
    var visW = visibleCanvasWidth(true);
    var baseX = (visW / 2 - panX) / zoom - 132;
    var baseY = (rect.height / 2 - panY) / zoom - 100;
    var spot = findFreeSpot(baseX, baseY);
    var node = addNode(fav.tab, spot.x, spot.y, { tool: fav.tool, toolTitle: fav.toolTitle, action: fav.action });
    if (!node) return;
    if (!node.data) node.data = {};
    if (fav.label) node.data.label = fav.label;
    setSingleSelection(node.id);
    render();
    openInspector(node.id, true);
    scheduleSave();
    showToast('Added ' + nodeDisplayTitle(node) + ' node', 'success');
    announce('Added favorite ' + nodeDisplayTitle(node) + ' node');
  }

  function hideProfileMenu() {
    if (profileMenuEl && profileMenuEl.parentNode) profileMenuEl.parentNode.removeChild(profileMenuEl);
    profileMenuEl = null;
    renamingProfileId = null;
    var rf = lastFocusBeforeProfile;
    lastFocusBeforeProfile = null;
    if (rf && rf.focus && rf.isConnected) { try { rf.focus({ preventScroll: true }); } catch (e) {} }
  }

  function saveCurrentProfileState() {
    var cur = profiles.filter(function (p) { return p.id === activeProfileId; })[0];
    if (cur) {
      cur.favorites = favorites.map(function (f) { return Object.assign({}, f); });
      cur.graph = JSON.parse(JSON.stringify(buildGraphPayload()));
      saveProfiles();
    }
    var desk = desktops.filter(function (d) { return d.id === activeDesktopId; })[0];
    if (desk) { desk.profileId = activeProfileId; saveDesktopsStore(); }
  }

  function switchProfile(profileId) {
    var target = profiles.filter(function (p) { return p.id === profileId; })[0];
    if (!target) return;
    var existingDesk = desktops.filter(function (d) { return (d.profileId || '') === target.id; })[0];
    if (existingDesk) {
      if (existingDesk.id === activeDesktopId) {
        activeProfileId = target.id;
        favorites = target.favorites.map(function (f) { return Object.assign({}, f); });
        saveFavorites();
        renderFavorites();
        renderProfileButton();
        return;
      }
      var previous = profiles.filter(function (p) { return p.id === activeProfileId; })[0];
      if (previous) {
        previous.favorites = favorites.map(function (f) { return Object.assign({}, f); });
        previous.graph = JSON.parse(JSON.stringify(buildGraphPayload()));
        saveProfiles();
      }
      saveGraph();
      activeDesktopId = existingDesk.id;
      activeProfileId = target.id;
      favorites = target.favorites.map(function (f) { return Object.assign({}, f); });
      setSingleSelection(null);
      closeInspector();
      history = [];
      historyIndex = -1;
      if (!existingDesk.graph || !applyGraphPayload(existingDesk.graph, true)) {
        if (target.graph && Array.isArray(target.graph.nodes) && target.graph.nodes.length) applyGraphPayload(JSON.parse(JSON.stringify(target.graph)), true);
        else buildDefaultGraph();
      }
      saveFavorites();
      render();
      recordHistory();
      saveGraph();
      renderFavorites();
      renderDesktopBar();
      updateHistoryButtons();
      showToast('Opened profile: ' + target.name, 'success');
      announce('Opened node network profile ' + target.name);
      return;
    }
    saveCurrentProfileState();
    if (desktops.length >= 12) { showToast('Desktop limit reached (12)', 'warn'); return; }
    var graphAvailable = target.graph && Array.isArray(target.graph.nodes) && target.graph.nodes.length;
    var graphCopy = graphAvailable ? JSON.parse(JSON.stringify(target.graph)) : null;
    var deskId = 'desk-' + Date.now().toString(36) + '-' + Math.round(Math.random() * 1000);
    desktops.push({ id: deskId, name: target.name, graph: graphCopy, profileId: target.id });
    activeDesktopId = deskId;
    activeProfileId = target.id;
    favorites = target.favorites.map(function (f) { return Object.assign({}, f); });
    setSingleSelection(null);
    closeInspector();
    history = [];
    historyIndex = -1;
    if (graphCopy) {
      if (!applyGraphPayload(graphCopy, true)) buildDefaultGraph();
    } else {
      buildDefaultGraph();
      zoom = 1; panX = 0; panY = 0;
    }
    target.graph = JSON.parse(JSON.stringify(buildGraphPayload()));
    saveFavorites();
    render();
    recordHistory();
    saveGraph();
    renderFavorites();
    renderDesktopBar();
    updateHistoryButtons();
    var activeTab = document.querySelector('.nx-desktop-tab.active');
    if (activeTab) { try { activeTab.focus({ preventScroll: true }); } catch (e) {} }
    showToast('Opened profile: ' + target.name, 'success');
    announce('Opened node network profile ' + target.name);
  }

  function createProfileFromCurrent(name) {
    var label = String(name || '').trim();
    if (!label) { showToast('Type a profile name first', 'warn'); return; }
    if (label.length > 60) label = label.slice(0, 60);
    saveGraph();
    var graphSnap = JSON.parse(JSON.stringify(buildGraphPayload()));
    var existing = profiles.filter(function (p) { return p.name.toLowerCase() === label.toLowerCase(); })[0];
    if (existing) {
      existing.favorites = favorites.map(function (f) { return Object.assign({}, f); });
      existing.graph = graphSnap;
      existing.name = label;
      activeProfileId = existing.id;
      var ed = desktops.filter(function (d) { return d.id === activeDesktopId; })[0];
      if (ed) { ed.profileId = activeProfileId; ed.name = label; saveDesktopsStore(); }
      saveFavorites();
      renderFavorites();
      renderDesktopBar();
      showToast('Node network updated as profile: ' + existing.name, 'success');
      announce('Updated network profile ' + existing.name);
      return;
    }
    var id = 'prof_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    profiles.push({ id: id, name: label, color: nextProfileColor(), favorites: favorites.map(function (f) { return Object.assign({}, f); }), graph: graphSnap });
    activeProfileId = id;
    var nd = desktops.filter(function (d) { return d.id === activeDesktopId; })[0];
    if (nd) { nd.profileId = activeProfileId; nd.name = label; saveDesktopsStore(); }
    saveFavorites();
    renderFavorites();
    renderDesktopBar();
    showToast('Saved node network as profile: ' + label, 'success');
    announce('Saved node network as profile ' + label);
  }

  function commitProfileRename(profileId) {
    var inp = profileMenuEl ? profileMenuEl.querySelector('[data-profile-rename-input="' + profileId + '"]') : null;
    var profile = profiles.filter(function (p) { return p.id === profileId; })[0];
    if (!profile) return;
    var name = String(inp ? inp.value : '').trim().slice(0, 60);
    if (!name) {
      showToast('Dock name cannot be empty', 'warn');
      return;
    }
    profile.name = name;
    renamingProfileId = null;
    desktops.forEach(function (d) { if (d.profileId === profileId) d.name = name; });
    saveProfiles();
    saveDesktopsStore();
    renderProfileButton();
    renderFavorites();
    renderProfileMenu();
    renderDesktopBar();
    showToast('Dock renamed: ' + name, 'success');
    announce('Dock renamed to ' + name);
  }

  function duplicateProfile(profileId) {
    var src = profiles.filter(function (p) { return p.id === profileId; })[0];
    if (!src) return;
    if (profiles.length >= 24) { showToast('Profile limit reached (24)', 'warn'); return; }
    var base = String(src.name || 'Profile').trim().slice(0, 54) || 'Profile';
    var name = (base + ' copy').slice(0, 60);
    var n = 2;
    while (profiles.some(function (p) { return p.name.toLowerCase() === name.toLowerCase(); })) {
      name = (base + ' copy ' + n).slice(0, 60);
      n++;
    }
    var graph = src.graph && Array.isArray(src.graph.nodes) && src.graph.nodes.length
      ? JSON.parse(JSON.stringify(src.graph))
      : (src.id === activeProfileId ? JSON.parse(JSON.stringify(buildGraphPayload())) : null);
    var copy = {
      id: 'prof_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      name: name,
      color: nextProfileColor(),
      favorites: (src.favorites || []).map(function (f) { return Object.assign({}, f); }),
      graph: graph
    };
    profiles.push(copy);
    saveProfiles();
    renderProfileMenu();
    renderProfileDock();
    showToast('Duplicated profile: ' + copy.name, 'success');
    announce('Duplicated node network profile ' + copy.name);
  }

  function commitProfileColor(profileId, value) {
    var p = profiles.filter(function (x) { return x.id === profileId; })[0];
    if (!p) return;
    var color = String(value || '');
    if (!/^#[0-9a-f]{6}$/i.test(color)) return;
    p.color = color;
    saveProfiles();
    renderProfileDock();
    renderProfileMenu();
    showToast('Profile colour updated: ' + p.name, 'success');
    announce('Profile colour updated for ' + p.name);
  }

  function renderProfileMenu() {
    if (!profileMenuEl) return;
    var activeDesk = desktops.filter(function (d) { return d.id === activeDesktopId; })[0];
    profileMenuEl.innerHTML = '<div class="nx-profile-title">Node network profiles · ' + escHtml(activeDesk ? (activeDesk.name || 'Desktop') : 'Desktop') + '</div>' +
      '<div class="nx-profile-list">' +
        profiles.map(function (p) {
          var renaming = renamingProfileId === p.id;
          if (renaming) {
            return '<div class="nx-profile-row active nx-profile-row-renaming">' +
              '<input type="text" class="nx-profile-rename-input" data-profile-rename-input="' + escHtml(p.id) + '" value="' + escHtml(p.name) + '" maxlength="60" aria-label="Rename dock ' + escHtml(p.name) + '">' +
              '<button type="button" class="nx-profile-rename-save" data-profile-rename-save="' + escHtml(p.id) + '">Save</button>' +
              '<button type="button" class="nx-profile-del" data-profile-rename-cancel aria-label="Cancel rename" title="Cancel">' + nxMenuIcon('delete') + '</button>' +
            '</div>';
          }
          var pColor = p.color || PROFILE_COLORS[profiles.indexOf(p) % PROFILE_COLORS.length];
          var pNodes = p.graph && Array.isArray(p.graph.nodes) ? p.graph.nodes.length : 0;
          var pCount = pNodes ? pNodes : p.favorites.length;
          var pCountTitle = pNodes ? pNodes + ' nodes · ' + p.favorites.length + ' dock icons' : p.favorites.length + ' dock icons';
          return '<div class="nx-profile-row' + (p.id === activeProfileId ? ' active' : '') + '">' +
            '<label class="nx-profile-color-pick" style="--profile-color:' + escHtml(pColor) + '" title="Change profile colour" aria-label="Change colour for profile ' + escHtml(p.name) + '">' +
              '<span class="nx-profile-color" aria-hidden="true"></span>' +
              '<input type="color" class="nx-profile-color-input" data-profile-color="' + escHtml(p.id) + '" value="' + escHtml(pColor) + '" aria-label="Colour for profile ' + escHtml(p.name) + '">' +
            '</label>' +
            '<button type="button" class="nx-profile-item" data-profile-id="' + escHtml(p.id) + '">' +
              '<span class="nx-profile-check" aria-hidden="true">' + (p.id === activeProfileId ? '✓' : '') + '</span>' +
              '<span class="nx-profile-name">' + escHtml(p.name) + '</span>' +
              '<span class="nx-profile-count" title="' + escHtml(pCountTitle) + '">' + pCount + '</span>' +
            '</button>' +
            '<button type="button" class="nx-profile-rename" data-profile-rename="' + escHtml(p.id) + '" aria-label="Rename dock ' + escHtml(p.name) + '" title="Rename dock">' + nxMenuIcon('edit') + '</button>' +
            '<button type="button" class="nx-profile-rename nx-profile-duplicate" data-profile-duplicate="' + escHtml(p.id) + '" aria-label="Duplicate profile ' + escHtml(p.name) + '" title="Duplicate profile">' + nxMenuIcon('duplicate') + '</button>' +
            (profiles.length > 1 ? '<button type="button" class="nx-profile-del" data-profile-del="' + escHtml(p.id) + '" aria-label="Delete dock ' + escHtml(p.name) + '" title="Delete dock">' + nxMenuIcon('delete') + '</button>' : '') +
          '</div>';
        }).join('') +
      '</div>' +
      '<div class="nx-profile-form">' +
        '<input type="text" class="nx-profile-input" id="nx-profile-name-input" placeholder="Save network as profile, e.g. Dork…" maxlength="60" autocomplete="off" aria-label="Profile name">' +
        '<button type="button" class="nx-profile-save" data-profile-save>Save network</button>' +
      '</div>' +
      '<div class="nx-profile-actions"><button type="button" class="nx-profile-new-btn" data-profile-new-network>＋ New node network</button></div>' +
      '<div class="nx-profile-hint">Profiles save node networks, dock icons and colours only — cases and case data are stored separately and are never changed by saving, opening or deleting a profile. Click a coloured profile or open a new node network.</div>';
  }

  function openProfileMenu(anchorEl) {
    hideProfileMenu();
    hideGlobalMenu();
    hideContextMenu();
    hideCommandPalette();
    var btn = anchorEl || document.querySelector('.nx-profile-btn');
    if (!btn) return;
    lastFocusBeforeProfile = document.activeElement;
    profileMenuEl = document.createElement('div');
    profileMenuEl.className = 'nx-profile-menu';
    profileMenuEl.setAttribute('role', 'dialog');
    profileMenuEl.setAttribute('aria-label', 'Workspace profiles');
    document.body.appendChild(profileMenuEl);
    renderProfileMenu();
    var rect = btn.getBoundingClientRect();
    var mrect = profileMenuEl.getBoundingClientRect();
    var left = Math.min(Math.max(8, rect.right - mrect.width), window.innerWidth - mrect.width - 8);
    var top = rect.bottom + 8;
    if (top + mrect.height > window.innerHeight - 8) top = Math.max(8, rect.top - mrect.height - 8);
    profileMenuEl.style.left = left + 'px';
    profileMenuEl.style.top = Math.max(8, top) + 'px';
    var input = profileMenuEl.querySelector('#nx-profile-name-input');
    profileMenuEl.addEventListener('click', function (e) {
      e.stopPropagation();
      var renameBtn = e.target.closest('[data-profile-rename]');
      if (renameBtn) {
        renamingProfileId = renameBtn.getAttribute('data-profile-rename');
        renderProfileMenu();
        var rinp = profileMenuEl.querySelector('[data-profile-rename-input="' + renamingProfileId + '"]');
        if (rinp) { try { rinp.focus(); rinp.select(); } catch (e1) {} }
        return;
      }
      var renameSave = e.target.closest('[data-profile-rename-save]');
      if (renameSave) {
        commitProfileRename(renameSave.getAttribute('data-profile-rename-save'));
        return;
      }
      if (e.target.closest('[data-profile-rename-cancel]')) {
        renamingProfileId = null;
        renderProfileMenu();
        return;
      }
      var dup = e.target.closest('[data-profile-duplicate]');
      if (dup) {
        duplicateProfile(dup.getAttribute('data-profile-duplicate'));
        return;
      }
      var del = e.target.closest('[data-profile-del]');
      if (del) {
        var did = del.getAttribute('data-profile-del');
        if (profiles.length <= 1) return;
        var wasActiveProfile = activeProfileId === did;
        var removedActiveDesk = desktops.some(function (d) { return d.id === activeDesktopId && d.profileId === did; });
        desktops = desktops.filter(function (d) { return d.profileId !== did; });
        profiles = profiles.filter(function (p) { return p.id !== did; });
        if (!desktops.length) {
          var fd = profiles[0];
          var deskId = 'desk-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1000);
          desktops.push({ id: deskId, name: fd.name, graph: fd.graph ? JSON.parse(JSON.stringify(fd.graph)) : null, profileId: fd.id });
          activeDesktopId = deskId;
          activeProfileId = fd.id;
          favorites = fd.favorites.map(function (f) { return Object.assign({}, f); });
          setSingleSelection(null);
          closeInspector();
          history = [];
          historyIndex = -1;
          if (!applyGraphPayload(desktops[0].graph, true)) buildDefaultGraph();
          saveDesktopsStore();
          saveFavorites();
          render();
          recordHistory();
          saveGraph();
          updateHistoryButtons();
        } else if (removedActiveDesk || wasActiveProfile) {
          activeDesktopId = desktops[0].id;
          var np = profiles.filter(function (p) { return p.id === desktops[0].profileId; })[0] || profiles[0];
          activeProfileId = np.id;
          favorites = np.favorites.map(function (f) { return Object.assign({}, f); });
          setSingleSelection(null);
          closeInspector();
          history = [];
          historyIndex = -1;
          if (!applyGraphPayload(desktops[0].graph, true)) buildDefaultGraph();
          saveDesktopsStore();
          saveFavorites();
          render();
          recordHistory();
          saveGraph();
          updateHistoryButtons();
        } else {
          saveProfiles();
          saveDesktopsStore();
        }
        renderProfileMenu();
        renderFavorites();
        renderDesktopBar();
        showToast('Profile deleted', 'info');
        return;
      }
      var item = e.target.closest('[data-profile-id]');
      if (item) {
        switchProfile(item.getAttribute('data-profile-id'));
        hideProfileMenu();
        return;
      }
      if (e.target.closest('[data-profile-save]')) {
        var inp = profileMenuEl ? profileMenuEl.querySelector('#nx-profile-name-input') : null;
        createProfileFromCurrent(inp ? inp.value : '');
        hideProfileMenu();
      } else if (e.target.closest('[data-profile-new-network]')) {
        hideProfileMenu();
        createNewNetwork();
      }
    });
    profileMenuEl.addEventListener('change', function (e) {
      var colorInput = e.target.closest('[data-profile-color]');
      if (!colorInput) return;
      e.stopPropagation();
      commitProfileColor(colorInput.getAttribute('data-profile-color'), colorInput.value);
    });
    profileMenuEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (renamingProfileId) { renamingProfileId = null; renderProfileMenu(); return; }
        hideProfileMenu();
        return;
      }
      var rid = e.target && e.target.getAttribute ? e.target.getAttribute('data-profile-rename-input') : '';
      if (rid && e.key === 'Enter') {
        e.preventDefault();
        commitProfileRename(rid);
        return;
      }
      if (e.key === 'Enter' && e.target && e.target.id === 'nx-profile-name-input') {
        e.preventDefault();
        createProfileFromCurrent(e.target.value);
        hideProfileMenu();
        return;
      }
      trapFocusIn(profileMenuEl, e);
    });
    setTimeout(function () {
      var renameInput = profileMenuEl ? profileMenuEl.querySelector('[data-profile-rename-input]') : null;
      if (renameInput) { try { renameInput.focus(); renameInput.select(); } catch (e) {} }
      else if (input) input.focus();
    }, 0);
  }

  function clearFavDropHighlight() {
    document.querySelectorAll('.nx-top-bar.nx-fav-drop-target, .nx-bottom-bar.nx-fav-drop-target').forEach(function (el) {
      el.classList.remove('nx-fav-drop-target');
    });
  }

  function updateFavDropHighlight(x, y) {
    var target = barUnderPointer(x, y);
    document.querySelectorAll('.nx-top-bar, .nx-bottom-bar').forEach(function (bar) {
      var isTop = bar.classList.contains('nx-top-bar');
      bar.classList.toggle('nx-fav-drop-target', !!target && ((target === 'top') === isTop));
    });
  }

  function moveFavoriteToBar(index, targetBar, x) {
    var item = favorites[index];
    if (!item) return false;
    var container = document.querySelector('.nx-favorites[data-bar="' + targetBar + '"]');
    var beforeKey = null;
    if (container) {
      var buttons = Array.prototype.slice.call(container.querySelectorAll('.nx-fav-btn'));
      for (var i = 0; i < buttons.length; i++) {
        var idx = parseInt(buttons[i].getAttribute('data-fav-index'), 10);
        if (idx === index || !favorites[idx]) continue;
        var r = buttons[i].getBoundingClientRect();
        if (x < r.left + r.width / 2) { beforeKey = favorites[idx].key; break; }
      }
    }
    var sameBar = (item.bar === 'bottom' ? 'bottom' : 'top') === targetBar;
    var oldPos = index;
    favorites.splice(index, 1);
    item.bar = targetBar;
    var insertAt = favorites.length;
    if (beforeKey) {
      var bi = -1;
      for (var j = 0; j < favorites.length; j++) if (favorites[j].key === beforeKey) { bi = j; break; }
      if (bi >= 0) insertAt = bi;
    } else {
      var last = -1;
      for (var k = 0; k < favorites.length; k++) if ((favorites[k].bar === 'bottom' ? 'bottom' : 'top') === targetBar) last = k;
      insertAt = last + 1;
    }
    favorites.splice(insertAt, 0, item);
    saveFavorites();
    renderFavorites();
    if (!sameBar) {
      var n = nodes.find(function (x) { return x.id === selectedNodeId; });
      if (n) refreshInspectorValues(n);
    }
    showToast('Favorite moved on ' + targetBar + ' bar', 'success');
    announce('Favorite moved to ' + targetBar + ' bar');
    return oldPos !== insertAt || !sameBar;
  }

  function startFavoriteDrag(index, x, y) {
    var btn = document.querySelector('.nx-fav-btn[data-fav-index="' + index + '"]');
    favDrag = { index: index, startX: x, startY: y, moved: false, el: btn };
    function onMove(ev) {
      if (!favDrag) return;
      var dx = ev.clientX - favDrag.startX;
      var dy = ev.clientY - favDrag.startY;
      if (!favDrag.moved && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
        favDrag.moved = true;
        if (favDrag.el) favDrag.el.classList.add('nx-fav-dragging');
      }
      if (favDrag.moved) updateFavDropHighlight(ev.clientX, ev.clientY);
    }
    function onUp(ev) {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      var drag = favDrag;
      favDrag = null;
      clearFavDropHighlight();
      if (!drag) return;
      if (drag.el) drag.el.classList.remove('nx-fav-dragging');
      if (!drag.moved) return;
      suppressFavClick = true;
      setTimeout(function () { suppressFavClick = false; }, 90);
      var targetBar = barUnderPointer(ev.clientX, ev.clientY);
      if (targetBar) moveFavoriteToBar(drag.index, targetBar, ev.clientX);
      else {
        showToast('Drop a favorite on a bar to move it', 'warn');
        announce('Favorite move cancelled');
      }
    }
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }

  function initFavorites() {
    ensureProfileDock();
    loadFavorites();
    renderFavorites();
    var hosts = document.querySelectorAll('.nx-favorites');
    Array.prototype.forEach.call(hosts, function (host) {
      host.addEventListener('click', function (e) {
        var btn = e.target.closest('.nx-fav-btn');
        if (!btn) return;
        if (suppressFavClick) { e.preventDefault(); e.stopPropagation(); return; }
        e.stopPropagation();
        var idx = parseInt(btn.getAttribute('data-fav-index'), 10);
        if (favorites[idx]) openFavorite(favorites[idx]);
      });
      host.addEventListener('mousedown', function (e) {
        if (e.button !== 0) return;
        var btn = e.target.closest('.nx-fav-btn');
        if (!btn) return;
        e.preventDefault();
        e.stopPropagation();
        hideContextMenu();
        hideProfileMenu();
        hideDesktopMenu();
        var idx = parseInt(btn.getAttribute('data-fav-index'), 10);
        if (isFinite(idx) && idx >= 0) startFavoriteDrag(idx, e.clientX, e.clientY);
      });
      host.addEventListener('contextmenu', function (e) {
        var btn = e.target.closest('.nx-fav-btn');
        if (!btn) return;
        e.preventDefault();
        e.stopPropagation();
        var idx = parseInt(btn.getAttribute('data-fav-index'), 10);
        removeFavorite(idx);
        showToast('Favorite removed from bar', 'info');
        announce('Favorite removed from bar');
      });
    });
    var profBtn = document.querySelector('.nx-profile-btn');
    if (profBtn) profBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (profileMenuEl) hideProfileMenu(); else openProfileMenu();
    });
  }

  function barUnderPointer(x, y) {
    var top = document.querySelector('.nx-top-bar');
    var bottom = document.querySelector('.nx-bottom-bar');
    var tr = top ? top.getBoundingClientRect() : null;
    if (tr && x >= tr.left && x <= tr.right && y >= tr.top && y <= tr.bottom) return 'top';
    var br = bottom ? bottom.getBoundingClientRect() : null;
    if (br && x >= br.left && x <= br.right && y >= br.top && y <= br.bottom) return 'bottom';
    return '';
  }

  function isPointerOverBars(x, y) {
    return !!barUnderPointer(x, y);
  }

  function updateBarDropHighlight(x, y, active) {
    var bars = document.querySelectorAll('.nx-top-bar, .nx-bottom-bar');
    var over = active && isPointerOverBars(x, y);
    for (var i = 0; i < bars.length; i++) {
      var r = bars[i].getBoundingClientRect();
      var hit = over && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
      bars[i].classList.toggle('nx-drop-target', !!hit);
    }
  }

  function clearBarDropHighlight() {
    document.querySelectorAll('.nx-top-bar.nx-drop-target, .nx-bottom-bar.nx-drop-target').forEach(function (el) {
      el.classList.remove('nx-drop-target');
    });
  }

  /* ---------- Facts & interesting people (case periphery) ---------- */
  function loadPeriphery() {
    try {
      var raw = localStorage.getItem(PERIPHERY_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && typeof p === 'object') {
          if (Array.isArray(p.facts)) {
            periphery.facts = p.facts.filter(function (f) { return f && f.text; }).slice(0, 80).map(function (f) {
              return {
                id: String(f.id || ('fact_' + Math.random().toString(36).slice(2, 8))),
                text: String(f.text).slice(0, 600),
                category: String(f.category || 'General').slice(0, 40) || 'General',
                count: Math.max(1, parseInt(f.count, 10) || 1),
                auto: !!f.auto,
                createdAt: f.createdAt || new Date().toISOString(),
                updatedAt: f.updatedAt || f.createdAt || new Date().toISOString(),
                caseId: f.caseId || ''
              };
            });
          }
          if (Array.isArray(p.people)) {
            periphery.people = p.people.filter(function (x) { return x && x.name; }).slice(0, 80).map(function (x) {
              return {
                id: String(x.id || ('person_' + Math.random().toString(36).slice(2, 8))),
                name: String(x.name).slice(0, 140),
                note: String(x.note || '').slice(0, 300),
                source: String(x.source || ''),
                count: Math.max(1, parseInt(x.count, 10) || 1),
                sources: Array.isArray(x.sources) ? x.sources.slice(0, 50) : [],
                createdAt: x.createdAt || new Date().toISOString(),
                updatedAt: x.updatedAt || x.createdAt || new Date().toISOString(),
                caseId: x.caseId || ''
              };
            });
          }
          if (p.signals && typeof p.signals === 'object') periphery.signals = p.signals;
          periphery.tab = ['facts', 'people', 'patterns'].indexOf(p.tab) >= 0 ? p.tab : 'facts';
          if (typeof p.collapsed === 'boolean') periphery.collapsed = p.collapsed;
          if (typeof p.monitorEnabled === 'boolean') periphery.monitorEnabled = p.monitorEnabled;
          if (typeof p.factCategory === 'string' && p.factCategory) periphery.factCategory = p.factCategory.slice(0, 40);
        }
      }
    } catch (e) {}
    if (periphery.collapsed == null) periphery.collapsed = window.innerWidth <= 720 || document.body.classList.contains('nx-simple-mode');
  }

  function savePeriphery() {
    try {
      localStorage.setItem(PERIPHERY_KEY, JSON.stringify({ facts: periphery.facts, people: periphery.people, signals: periphery.signals, tab: periphery.tab, collapsed: periphery.collapsed, monitorEnabled: periphery.monitorEnabled, factCategory: periphery.factCategory || 'General' }));
    } catch (e) {}
  }

  function activeCaseInfo() {
    try {
      var id = '';
      if (typeof window.huginCaseActiveId === 'function') {
        try { id = window.huginCaseActiveId() || ''; } catch (e0) {}
      }
      if (!id) id = localStorage.getItem('od-case-active') || '';
      if (!id) return null;
      try {
        var doc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
        var c = (doc.cases || []).filter(function (x) { return x && x.id === id; })[0];
        if (c) return { id: c.id, title: String(c.title || c.titleKey || 'Untitled case') };
      } catch (e1) {}
      try {
        var legacy = JSON.parse(localStorage.getItem('od-cases') || '[]') || [];
        var lc = legacy.filter(function (x) { return x && x.id === id; })[0];
        if (lc) return { id: lc.id, title: String(lc.name || lc.title || 'Untitled case') };
      } catch (e2) {}
      return { id: id, title: 'Active case' };
    } catch (e) { return null; }
  }

  function peripheryWhen(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return ''; }
  }

  function peripheryPatterns() {
    var out = [];
    periphery.facts.forEach(function (f) { if ((f.count || 1) >= 3) out.push({ kind: 'fact', item: f }); });
    periphery.people.forEach(function (x) { if ((x.count || 1) >= 3) out.push({ kind: 'person', item: x }); });
    out.sort(function (a, b) { return (b.item.count || 1) - (a.item.count || 1) || String(b.item.updatedAt || '').localeCompare(String(a.item.updatedAt || '')); });
    return out;
  }

  function quickHash(text) {
    var str = String(text || ''), h = 0;
    for (var i = 0; i < str.length; i++) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }

  function inferCategory(text) {
    var t = String(text || '');
    if (/\b(transfer|transferred|payment|paid|transaction|tx|swift|iban|wire|deposit|withdraw|amount|funds)\b/i.test(t)) return 'Transfer';
    if (/\b(email|mail|call|phone|message|chat|telegram|whatsapp|signal|sms|communication)\b/i.test(t)) return 'Communication';
    if (/\b(address|city|country|location|gps|coordinates|lat|lon|visited|travel|flight)\b/i.test(t)) return 'Location';
    if (/\b(person|username|handle|profile|identity|passport|name|alias)\b/i.test(t)) return 'Identity';
    return 'Other';
  }

  function monitorNodeSignal(node) {
    if (!node || !periphery.monitorEnabled) return;
    var raw = node.data && node.data.output != null ? String(node.data.output).trim() : '';
    if (!raw) return;
    var resultKey = node.id + ':' + quickHash(raw.slice(0, 1200));
    var changed = false;
    var patternHit = false;
    var lowerRaw = raw.toLowerCase();

    periphery.people.forEach(function (p) {
      if (!p.name || p.name.length < 3) return;
      if (!Array.isArray(p.sources)) p.sources = [];
      if (lowerRaw.indexOf(p.name.toLowerCase()) < 0) return;
      if (p.sources.indexOf(resultKey) >= 0) return;
      p.sources.push(resultKey);
      if (p.sources.length > 50) p.sources.shift();
      p.count = Math.max(1, parseInt(p.count, 10) || 1) + 1;
      p.updatedAt = new Date().toISOString();
      changed = true;
      if (p.count >= 3) {
        patternHit = true;
        showToast('Monitoring pattern: ' + p.name + ' ×' + p.count, 'info');
        announce('Monitoring detected a pattern for ' + p.name + ', ' + p.count + ' times');
      }
    });

    var lines = raw.split(/\r?\n/).map(function (ln) { return ln.replace(/^[\s\-*•\d.)\]]+/, '').trim(); })
      .filter(function (ln) { return ln.length >= 6 && ln.length <= 240; });
    var seen = {};
    lines.slice(0, 25).forEach(function (line) {
      var norm = line.toLowerCase().replace(/\s+/g, ' ');
      if (seen[norm]) return;
      seen[norm] = true;
      var cat = inferCategory(line);
      var key = cat + '|' + norm;
      var sig = periphery.signals[key] || { text: line.slice(0, 240), category: cat, count: 0, sources: [] };
      if (!Array.isArray(sig.sources)) sig.sources = [];
      if (sig.sources.indexOf(resultKey) >= 0) return;
      sig.sources.push(resultKey);
      if (sig.sources.length > 50) sig.sources.shift();
      sig.count = (parseInt(sig.count, 10) || 0) + 1;
      sig.updatedAt = new Date().toISOString();
      periphery.signals[key] = sig;
      if (sig.count >= 3) {
        var existing = periphery.facts.filter(function (f) {
          return f.auto && String(f.category || 'General') === cat && String(f.text || '').trim().toLowerCase().replace(/\s+/g, ' ') === norm;
        })[0];
        if (existing) {
          existing.count = sig.count;
          existing.updatedAt = sig.updatedAt;
        } else {
          periphery.facts.unshift({
            id: 'fact_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
            text: sig.text,
            category: cat,
            count: sig.count,
            auto: true,
            createdAt: new Date().toISOString(),
            updatedAt: sig.updatedAt,
            caseId: ''
          });
          if (periphery.facts.length > 80) periphery.facts.length = 80;
        }
        patternHit = true;
      }
    });

    if (changed || patternHit) {
      savePeriphery();
      renderPeripheryCard();
      updatePeripheryCaseChip();
      if (patternHit) {
        showToast('Category monitoring flagged a repeated pattern', 'info');
        announce('Category monitoring flagged a repeated pattern');
      }
    }
  }

  function scheduleMonitorNode(nodeId) {
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node) return;
    if (node._monitorTimer) clearTimeout(node._monitorTimer);
    node._monitorTimer = setTimeout(function () {
      node._monitorTimer = null;
      monitorNodeSignal(node);
    }, 700);
  }

  function scanAllNodeOutputs() {
    if (!periphery.monitorEnabled) return;
    nodes.forEach(function (n) { monitorNodeSignal(n); });
  }

  function updatePeripheryCaseChip() {
    if (!peripheryEl) return;
    var c = activeCaseInfo();
    var titleEl = peripheryEl.querySelector('.nx-facts-title');
    if (titleEl) titleEl.textContent = c ? c.title : 'Facts';
    peripheryEl.setAttribute('aria-label', c ? 'Facts for case ' + c.title : 'Facts and interesting people');
    var chip = peripheryEl.querySelector('.nx-facts-case');
    if (chip) {
      chip.textContent = c ? 'Facts · active case' : 'No case yet';
      chip.title = c ? 'Active case: ' + c.title : 'No case yet — facts and interesting people stay in the periphery';
      chip.classList.toggle('has-case', !!c);
    }
    peripheryEl.querySelectorAll('.nx-facts-send').forEach(function (btn) {
      btn.disabled = !c;
      btn.title = c ? 'Add to active case: ' + c.title : 'Open or create a case first';
    });
  }

  function peripheryItemHtml(kind, item, activeCase) {
    var isPerson = kind === 'person';
    var count = Math.max(1, parseInt(item.count, 10) || 1);
    var isPattern = count >= 3;
    var category = isPerson ? 'Person' : (item.category || 'General');
    var meta = '<span>' + escHtml(peripheryWhen(item.updatedAt || item.createdAt)) + '</span>' +
      '<span class="nx-facts-cat">' + escHtml(category) + '</span>' +
      (item.auto ? '<span class="nx-facts-auto">Monitored</span>' : '') +
      (isPattern ? '<span class="nx-facts-pattern">Pattern ×' + count + '</span>' : (count > 1 ? '<span class="nx-facts-repeat">×' + count + '</span>' : '')) +
      (item.caseId ? '<span class="nx-facts-sent">In case</span>' : '');
    var body = isPerson
      ? '<div class="nx-facts-person"><span class="nx-facts-star" aria-hidden="true">★</span><strong class="nx-facts-text">' + escHtml(item.name) + '</strong></div>' +
        (item.note ? '<div class="nx-facts-note">' + escHtml(item.note) + '</div>' : '')
      : '<div class="nx-facts-text">' + escHtml(item.text) + '</div>';
    var sendAttr = isPerson ? ' data-person-send="' : ' data-fact-send="';
    var delAttr = isPerson ? ' data-person-del="' : ' data-fact-del="';
    var delLabel = isPerson ? 'Delete interesting person' : 'Delete fact';
    return '<div class="nx-facts-item' + (isPattern ? ' is-pattern' : '') + '" data-' + (isPerson ? 'person' : 'fact') + '-id="' + escHtml(item.id) + '">' +
      body +
      '<div class="nx-facts-meta">' + meta + '</div>' +
      '<div class="nx-facts-actions">' +
        '<button type="button" class="nx-facts-send"' + sendAttr + escHtml(item.id) + '"' + (activeCase ? '' : ' disabled') + ' title="' + escHtml(activeCase ? 'Add to active case: ' + activeCase.title : 'Open or create a case first') + '">→ Case</button>' +
        '<button type="button" class="nx-facts-del"' + delAttr + escHtml(item.id) + '" aria-label="' + delLabel + '" title="' + delLabel + '">×</button>' +
      '</div>' +
    '</div>';
  }

  function applyFactsCardPosition(left, top) {
    if (!peripheryEl) return;
    var w = peripheryEl.offsetWidth || 264;
    var h = peripheryEl.offsetHeight || 160;
    var x = Math.max(8, Math.min(window.innerWidth - w - 8, Number(left) || 0));
    var y = Math.max(8, Math.min(window.innerHeight - h - 8, Number(top) || 0));
    peripheryEl.style.left = x + 'px';
    peripheryEl.style.top = y + 'px';
    peripheryEl.style.right = 'auto';
    peripheryEl.style.bottom = 'auto';
  }

  function saveFactsCardPosition(left, top) {
    try { localStorage.setItem(FACTS_POS_KEY, JSON.stringify({ x: Math.round(left), y: Math.round(top) })); } catch (e) {}
  }

  function clampFactsCardPosition() {
    if (!peripheryEl || !peripheryEl.style.left) return;
    var r = peripheryEl.getBoundingClientRect();
    applyFactsCardPosition(r.left, r.top);
  }

  function renderPeripheryCard() {
    if (!peripheryEl) return;
    var c = activeCaseInfo();
    var facts = periphery.facts;
    var people = periphery.people;
    var patterns = peripheryPatterns();
    var tab = ['facts', 'people', 'patterns'].indexOf(periphery.tab) >= 0 ? periphery.tab : 'facts';
    var collapsed = !!periphery.collapsed;
    peripheryEl.classList.toggle('collapsed', collapsed);
    peripheryEl.setAttribute('aria-label', c ? 'Facts for case ' + c.title : 'Facts and interesting people');
    var html = '<div class="nx-facts-head">' +
      '<button type="button" class="nx-facts-toggle" data-facts-toggle aria-expanded="' + (collapsed ? 'false' : 'true') + '" title="' + (collapsed ? 'Expand facts card' : 'Collapse facts card') + ' · drag to move">' +
        '<span class="nx-facts-icon" aria-hidden="true">✦</span>' +
        '<span class="nx-facts-heading"><strong class="nx-facts-title">' + escHtml(c ? c.title : 'Facts') + '</strong><span class="nx-facts-case' + (c ? ' has-case' : '') + '" title="' + escHtml(c ? 'Active case: ' + c.title : 'No case yet — facts and interesting people stay in the periphery') + '">' + escHtml(c ? 'Facts · active case' : 'No case yet') + '</span></span>' +
        '<span class="nx-facts-chevron" aria-hidden="true">' + (collapsed ? '▸' : '▾') + '</span>' +
      '</button>' +
    '</div>';
    if (!collapsed) {
      html += '<div class="nx-facts-body">' +
        '<div class="nx-facts-tabs" role="tablist" aria-label="Periphery">' +
          '<button type="button" class="nx-facts-tab' + (tab === 'facts' ? ' active' : '') + '" role="tab" aria-selected="' + (tab === 'facts' ? 'true' : 'false') + '" data-facts-tab="facts">Facts <span class="nx-facts-count">' + facts.length + '</span></button>' +
          '<button type="button" class="nx-facts-tab' + (tab === 'people' ? ' active' : '') + '" role="tab" aria-selected="' + (tab === 'people' ? 'true' : 'false') + '" data-facts-tab="people">People <span class="nx-facts-count">' + people.length + '</span></button>' +
          '<button type="button" class="nx-facts-tab' + (tab === 'patterns' ? ' active' : '') + '" role="tab" aria-selected="' + (tab === 'patterns' ? 'true' : 'false') + '" data-facts-tab="patterns">Patterns <span class="nx-facts-count">' + patterns.length + '</span></button>' +
        '</div>';
      if (c) {
        var unsent = facts.filter(function (f) { return f.caseId !== c.id; }).length + people.filter(function (x) { return x.caseId !== c.id; }).length;
        if (unsent) html += '<div class="nx-facts-casebar"><span>' + unsent + ' item' + (unsent === 1 ? '' : 's') + ' outside case</span><button type="button" data-send-all-case title="Add every unsent periphery item to ' + escHtml(c.title) + '">Send all</button></div>';
      } else {
        html += '<div class="nx-facts-casebar"><span>Periphery until a case exists</span><button type="button" data-open-cases title="Add a Cases node to create or select a case">Open Cases</button></div>';
      }
      if (tab === 'facts') {
        html += '<div class="nx-facts-form">' +
          '<input type="text" class="nx-facts-input" id="nx-fact-input" placeholder="Capture a fact or observation…" aria-label="New fact" maxlength="600" autocomplete="off">' +
          '<div class="nx-facts-form-row">' +
            '<select class="nx-facts-select" id="nx-fact-category" aria-label="Fact category">' +
              ['General', 'Transfer', 'Communication', 'Location', 'Identity', 'Other'].map(function (cat) {
                return '<option value="' + cat + '"' + ((periphery.factCategory || 'General') === cat ? ' selected' : '') + '>' + cat + '</option>';
              }).join('') +
            '</select>' +
            '<button type="button" class="nx-facts-add" data-fact-add>Add</button>' +
          '</div>' +
        '</div>' +
        '<div class="nx-facts-list">';
        if (!facts.length) {
          html += '<div class="nx-facts-empty">No facts yet. Keep quick observations here — they stay in the periphery until a case is ready.</div>';
        } else {
          facts.forEach(function (f) { html += peripheryItemHtml('fact', f, c); });
        }
        html += '</div>';
      } else if (tab === 'people') {
        html += '<div class="nx-facts-form nx-facts-form-person">' +
          '<input type="text" class="nx-facts-input" id="nx-person-name" placeholder="Person, handle or username…" aria-label="Interesting person" maxlength="140" autocomplete="off">' +
          '<input type="text" class="nx-facts-input" id="nx-person-note" placeholder="Why interesting / source (optional)…" aria-label="Note or source" maxlength="300" autocomplete="off">' +
          '<button type="button" class="nx-facts-add" data-person-add>★ Label interesting</button>' +
        '</div>' +
        '<div class="nx-facts-list">';
        if (!people.length) {
          html += '<div class="nx-facts-empty">No interesting people yet. Label someone from a node with ★ Mark interesting, or add them here — no case needed.</div>';
        } else {
          people.forEach(function (x) { html += peripheryItemHtml('person', x, c); });
        }
        html += '</div>';
      } else {
        html += '<div class="nx-facts-monitor-row"><span class="nx-facts-monitor-dot' + (periphery.monitorEnabled ? ' on' : '') + '"></span><span>Category monitoring</span><button type="button" class="nx-facts-monitor-toggle" data-monitor-toggle aria-pressed="' + (periphery.monitorEnabled ? 'true' : 'false') + '">' + (periphery.monitorEnabled ? 'On' : 'Off') + '</button></div>' +
          '<div class="nx-facts-list">';
        if (!patterns.length) {
          html += '<div class="nx-facts-empty">No patterns yet. When the same fact or person appears 3 times, it is flagged here as a pattern — for example the same transfer from Thomas Jensen.</div>';
        } else {
          patterns.forEach(function (p) { html += peripheryItemHtml(p.kind, p.item, c); });
        }
        html += '</div>';
      }
      html += '</div>';
    }
    peripheryEl.innerHTML = html;
    clampFactsCardPosition();
  }

  function addPeripheryFact(text, category) {
    var value = String(text || '').trim();
    if (!value) return false;
    var cat = String(category || 'General').trim().slice(0, 40) || 'General';
    var norm = value.toLowerCase().replace(/\s+/g, ' ');
    var existing = periphery.facts.filter(function (f) {
      return String(f.category || 'General') === cat && String(f.text || '').trim().toLowerCase().replace(/\s+/g, ' ') === norm;
    })[0];
    periphery.factCategory = cat;
    if (existing) {
      existing.count = Math.max(1, parseInt(existing.count, 10) || 1) + 1;
      existing.updatedAt = new Date().toISOString();
      savePeriphery();
      renderPeripheryCard();
      if (existing.count >= 3) {
        showToast('Pattern detected: ' + existing.text.slice(0, 54) + ' ×' + existing.count, 'info');
        announce('Pattern detected for ' + existing.text + ', ' + existing.count + ' times');
      } else {
        showToast('Fact logged ×' + existing.count, 'success');
        announce('Fact count ' + existing.count);
      }
      return true;
    }
    periphery.facts.unshift({
      id: 'fact_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      text: value.slice(0, 600),
      category: cat,
      count: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      caseId: ''
    });
    if (periphery.facts.length > 80) periphery.facts.length = 80;
    periphery.tab = 'facts';
    savePeriphery();
    renderPeripheryCard();
    showToast('Fact saved to periphery', 'success');
    announce('Fact saved to periphery');
    return true;
  }

  function addInterestingPerson(name, note, opts) {
    var n = String(name || '').trim();
    if (!n) return false;
    var existing = periphery.people.filter(function (x) { return x.name.toLowerCase() === n.toLowerCase(); })[0];
    if (existing) {
      existing.count = Math.max(1, parseInt(existing.count, 10) || 1) + 1;
      existing.updatedAt = new Date().toISOString();
      if (note && String(note).trim()) existing.note = String(note).trim().slice(0, 300);
      periphery.tab = 'people';
      savePeriphery();
      renderPeripheryCard();
      if (existing.count >= 3) {
        showToast('Pattern detected: ' + existing.name + ' ×' + existing.count, 'info');
        announce('Pattern detected for ' + existing.name + ', ' + existing.count + ' times');
      } else {
        showToast('Already labeled interesting: ' + n + ' ×' + existing.count, 'info');
        announce(n + ' is labeled interesting, ' + existing.count + ' times');
      }
      return true;
    }
    periphery.people.unshift({
      id: 'person_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      name: n.slice(0, 140),
      note: String(note || '').trim().slice(0, 300),
      source: opts && opts.source ? String(opts.source) : '',
      count: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      caseId: ''
    });
    if (periphery.people.length > 80) periphery.people.length = 80;
    periphery.tab = 'people';
    savePeriphery();
    renderPeripheryCard();
    showToast('Labeled as interesting: ' + n, 'success');
    announce('Labeled ' + n + ' as interesting in the periphery');
    return true;
  }

  function markNodeInteresting(nodeId) {
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node) return;
    var customLabel = node.data && node.data.label && String(node.data.label).trim();
    var input = node.data && node.data.input != null ? String(node.data.input).trim() : '';
    var output = node.data && node.data.output != null ? String(node.data.output).trim() : '';
    var candidate = customLabel || input || (output ? output.split(/\r?\n/)[0].trim() : '');
    if (!candidate) {
      showToast('Add a name, label or search result to this node first', 'warn');
      announce('This node has nothing to label as interesting yet');
      return;
    }
    if (candidate.length > 140) candidate = candidate.slice(0, 140);
    var note = 'From ' + nodeDisplayTitle(node) + ' node';
    if (output && output !== candidate) {
      var snippet = output.split(/\r?\n/)[0].trim().slice(0, 120);
      if (snippet && snippet !== candidate) note += ' · ' + snippet;
    }
    if (periphery.collapsed) periphery.collapsed = false;
    addInterestingPerson(candidate, note, { source: 'node' });
    updatePeripheryCaseChip();
  }

  function peripheryCaseText(kind, item) {
    if (kind === 'fact') {
      var fc = Math.max(1, parseInt(item.count, 10) || 1);
      return (fc >= 3 ? 'Pattern [' + (item.category || 'General') + ' ×' + fc + ']: ' : 'Fact [' + (item.category || 'General') + ']: ') + item.text;
    }
    var pc = Math.max(1, parseInt(item.count, 10) || 1);
    return (pc >= 3 ? 'Pattern person ×' + pc + ': ' : 'Interesting person: ') + item.name + (item.note ? ' — ' + item.note : '');
  }

  function sendAllPeripheryToCase() {
    var c = activeCaseInfo();
    if (!c) {
      showToast('Open or create a case first', 'warn');
      return;
    }
    if (typeof window.huginCaseNoteAdd !== 'function') {
      showToast('Could not add to the active case', 'error');
      return;
    }
    var sent = 0;
    periphery.facts.forEach(function (f) {
      if (f.caseId === c.id) return;
      var ok = false;
      try { ok = window.huginCaseNoteAdd(peripheryCaseText('fact', f)); } catch (e) {}
      if (ok) { f.caseId = c.id; f.sentAt = new Date().toISOString(); sent++; }
    });
    periphery.people.forEach(function (x) {
      if (x.caseId === c.id) return;
      var ok = false;
      try { ok = window.huginCaseNoteAdd(peripheryCaseText('person', x)); } catch (e) {}
      if (ok) { x.caseId = c.id; x.sentAt = new Date().toISOString(); sent++; }
    });
    if (!sent) {
      showToast('Everything is already in the active case', 'info');
      return;
    }
    savePeriphery();
    renderPeripheryCard();
    updatePeripheryCaseChip();
    showToast('Sent ' + sent + ' periphery item' + (sent === 1 ? '' : 's') + ' to ' + c.title, 'success');
    announce('Sent ' + sent + ' periphery items to ' + c.title);
  }

  function sendPeripheryToCase(kind, id) {
    var c = activeCaseInfo();
    if (!c) {
      showToast('Open or create a case first', 'warn');
      announce('No active case yet');
      return;
    }
    var item = null;
    var text = '';
    if (kind === 'fact') {
      item = periphery.facts.filter(function (f) { return f.id === id; })[0];
      if (!item) return;
      text = peripheryCaseText('fact', item);
    } else {
      item = periphery.people.filter(function (x) { return x.id === id; })[0];
      if (!item) return;
      text = peripheryCaseText('person', item);
    }
    var ok = false;
    if (typeof window.huginCaseNoteAdd === 'function') {
      try { ok = window.huginCaseNoteAdd(text); } catch (e) {}
    }
    if (!ok) {
      showToast('Could not add to the active case', 'error');
      announce('Could not add to the active case');
      return;
    }
    item.caseId = c.id;
    item.sentAt = new Date().toISOString();
    savePeriphery();
    renderPeripheryCard();
    updatePeripheryCaseChip();
    showToast('Added to case: ' + c.title, 'success');
    announce('Added to case ' + c.title);
  }

  function initPeripheryCard() {
    var app = document.querySelector('.nx-app');
    if (!app || peripheryEl) return;
    loadPeriphery();
    peripheryEl = document.createElement('section');
    peripheryEl.className = 'nx-facts-card';
    peripheryEl.setAttribute('aria-label', 'Facts and interesting people');
    app.appendChild(peripheryEl);
    renderPeripheryCard();
    try {
      var rawPos = localStorage.getItem(FACTS_POS_KEY);
      if (rawPos) {
        var savedPos = JSON.parse(rawPos);
        if (savedPos && isFinite(savedPos.x) && isFinite(savedPos.y)) applyFactsCardPosition(savedPos.x, savedPos.y);
      }
    } catch (e) {}
    peripheryEl.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      var head = e.target.closest('.nx-facts-head');
      if (!head) return;
      if (e.target.closest('input, select, textarea')) return;
      var rect = peripheryEl.getBoundingClientRect();
      var drag = { startX: e.clientX, startY: e.clientY, left: rect.left, top: rect.top, moved: false };
      function onMove(ev) {
        if (!drag) return;
        var dx = ev.clientX - drag.startX;
        var dy = ev.clientY - drag.startY;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) drag.moved = true;
        if (!drag.moved) return;
        peripheryEl.classList.add('dragging');
        applyFactsCardPosition(drag.left + dx, drag.top + dy);
      }
      function onUp() {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        peripheryEl.classList.remove('dragging');
        if (drag && drag.moved) {
          suppressFactsClick = true;
          var finalRect = peripheryEl.getBoundingClientRect();
          saveFactsCardPosition(finalRect.left, finalRect.top);
          showToast('Facts card moved', 'info');
          announce('Facts card moved. Position saved.');
          setTimeout(function () { suppressFactsClick = false; }, 90);
        }
        drag = null;
      }
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });
    window.addEventListener('resize', clampFactsCardPosition);
    peripheryEl.addEventListener('click', function (e) {
      if (suppressFactsClick) {
        suppressFactsClick = false;
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      var t = e.target;
      var toggle = t.closest('[data-facts-toggle]');
      if (toggle) {
        e.stopPropagation();
        periphery.collapsed = !periphery.collapsed;
        savePeriphery();
        renderPeripheryCard();
        var newToggle = peripheryEl.querySelector('[data-facts-toggle]');
        if (newToggle) { try { newToggle.focus({ preventScroll: true }); } catch (err) {} }
        return;
      }
      var tabBtn = t.closest('[data-facts-tab]');
      if (tabBtn) {
        e.stopPropagation();
        var nextTab = tabBtn.getAttribute('data-facts-tab');
        periphery.tab = ['facts', 'people', 'patterns'].indexOf(nextTab) >= 0 ? nextTab : 'facts';
        savePeriphery();
        renderPeripheryCard();
        var input = peripheryEl.querySelector(periphery.tab === 'people' ? '#nx-person-name' : (periphery.tab === 'facts' ? '#nx-fact-input' : null));
        if (input) { try { input.focus({ preventScroll: true }); } catch (err) {} }
        return;
      }
      if (t.closest('[data-fact-add]')) {
        e.stopPropagation();
        var factInput = peripheryEl.querySelector('#nx-fact-input');
        var factCategory = peripheryEl.querySelector('#nx-fact-category');
        if (factInput) addPeripheryFact(factInput.value, factCategory ? factCategory.value : 'General');
        return;
      }
      if (t.closest('[data-person-add]')) {
        e.stopPropagation();
        var nameInput = peripheryEl.querySelector('#nx-person-name');
        var noteInput = peripheryEl.querySelector('#nx-person-note');
        if (nameInput) addInterestingPerson(nameInput.value, noteInput ? noteInput.value : '');
        return;
      }
      if (t.closest('[data-send-all-case]')) {
        e.stopPropagation();
        sendAllPeripheryToCase();
        return;
      }
      if (t.closest('[data-open-cases]')) {
        e.stopPropagation();
        addModuleSmart('case-tab');
        showToast('Cases node added — create or select a case', 'info');
        announce('Cases node added. Create or select a case to attach periphery items.');
        return;
      }
      if (t.closest('[data-monitor-toggle]')) {
        e.stopPropagation();
        periphery.monitorEnabled = !periphery.monitorEnabled;
        savePeriphery();
        renderPeripheryCard();
        showToast(periphery.monitorEnabled ? 'Category monitoring on' : 'Category monitoring paused', 'info');
        announce(periphery.monitorEnabled ? 'Category monitoring on' : 'Category monitoring paused');
        if (periphery.monitorEnabled) scanAllNodeOutputs();
        return;
      }
      var factSend = t.closest('[data-fact-send]');
      if (factSend) {
        e.stopPropagation();
        sendPeripheryToCase('fact', factSend.getAttribute('data-fact-send'));
        return;
      }
      var personSend = t.closest('[data-person-send]');
      if (personSend) {
        e.stopPropagation();
        sendPeripheryToCase('person', personSend.getAttribute('data-person-send'));
        return;
      }
      var factDel = t.closest('[data-fact-del]');
      if (factDel) {
        e.stopPropagation();
        var fid = factDel.getAttribute('data-fact-del');
        periphery.facts = periphery.facts.filter(function (f) { return f.id !== fid; });
        savePeriphery();
        renderPeripheryCard();
        announce('Fact removed');
        return;
      }
      var personDel = t.closest('[data-person-del]');
      if (personDel) {
        e.stopPropagation();
        var pid = personDel.getAttribute('data-person-del');
        periphery.people = periphery.people.filter(function (x) { return x.id !== pid; });
        savePeriphery();
        renderPeripheryCard();
        announce('Interesting person removed');
        return;
      }
    });
    peripheryEl.addEventListener('keydown', function (e) {
      var t = e.target;
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && t.closest && t.closest('.nx-facts-tab')) {
        e.preventDefault();
        var tabs = Array.prototype.slice.call(peripheryEl.querySelectorAll('.nx-facts-tab'));
        var idx = tabs.indexOf(t.closest('.nx-facts-tab'));
        var next = tabs[(idx + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
        if (next) next.click();
        return;
      }
      if (e.key !== 'Enter') return;
      if (t.id === 'nx-fact-input') {
        e.preventDefault();
        var factCategory = peripheryEl.querySelector('#nx-fact-category');
        addPeripheryFact(t.value, factCategory ? factCategory.value : 'General');
      } else if (t.id === 'nx-person-name' || t.id === 'nx-person-note') {
        e.preventDefault();
        var nameInput = peripheryEl.querySelector('#nx-person-name');
        var noteInput = peripheryEl.querySelector('#nx-person-note');
        if (nameInput) addInterestingPerson(nameInput.value, noteInput ? noteInput.value : '');
      }
    });
    peripheryCaseTimer = setInterval(function () {
      if (!document.hidden) updatePeripheryCaseChip();
    }, 1200);
    window.addEventListener('storage', updatePeripheryCaseChip);
  }

  /* ---------- Nodes tooltip bubble (above clipped bars/menus) ---------- */
  function ensureNodesTipEl() {
    if (nxTipEl && nxTipEl.parentNode) return nxTipEl;
    nxTipEl = document.createElement('div');
    nxTipEl.id = 'nx-tip';
    nxTipEl.className = 'nx-tip';
    nxTipEl.setAttribute('role', 'tooltip');
    nxTipEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(nxTipEl);
    return nxTipEl;
  }

  function nodesTipTextFor(el) {
    if (!el) return '';
    var text = el.getAttribute('data-tip') || el.getAttribute('title') || '';
    if (!text) {
      var tag = el.tagName ? el.tagName.toLowerCase() : '';
      var ownText = String(el.textContent || '').trim();
      var aria = el.getAttribute('aria-label') || '';
      if (aria && tag === 'button' && ownText.length <= 2) text = aria;
    }
    return String(text || '').trim();
  }

  function hideNodesTip() {
    if (nxTipShowTimer) { clearTimeout(nxTipShowTimer); nxTipShowTimer = null; }
    if (nxTipHideTimer) { clearTimeout(nxTipHideTimer); nxTipHideTimer = null; }
    if (nxTipEl) {
      nxTipEl.classList.remove('show');
      nxTipEl.setAttribute('aria-hidden', 'true');
    }
    nxTipTarget = null;
  }

  function showNodesTip(el) {
    var text = nodesTipTextFor(el);
    if (!text) return;
    if (el.hasAttribute('title')) {
      el.setAttribute('data-tip', text);
      el.classList.add('has-tip');
      el.removeAttribute('title');
    }
    var tip = ensureNodesTipEl();
    tip.textContent = text;
    tip.classList.add('show');
    tip.setAttribute('aria-hidden', 'false');
    var r = el.getBoundingClientRect();
    var tr = tip.getBoundingClientRect();
    var left = r.left + r.width / 2 - tr.width / 2;
    left = Math.max(8, Math.min(left, window.innerWidth - tr.width - 8));
    var below = r.top < tr.height + 26;
    var top = below ? r.bottom + 8 : r.top - tr.height - 8;
    top = Math.max(8, Math.min(top, window.innerHeight - tr.height - 8));
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
    tip.classList.toggle('below', below);
    nxTipTarget = el;
  }

  function scheduleNodesTip(el) {
    if (nxTipHideTimer) { clearTimeout(nxTipHideTimer); nxTipHideTimer = null; }
    if (nxTipTarget === el && nxTipEl && nxTipEl.classList.contains('show')) return;
    if (nxTipShowTimer) clearTimeout(nxTipShowTimer);
    nxTipShowTimer = setTimeout(function () {
      nxTipShowTimer = null;
      if (el && el.isConnected && document.contains(el)) showNodesTip(el);
    }, 120);
  }

  function scheduleHideNodesTip() {
    if (nxTipShowTimer) { clearTimeout(nxTipShowTimer); nxTipShowTimer = null; }
    if (nxTipHideTimer) clearTimeout(nxTipHideTimer);
    nxTipHideTimer = setTimeout(function () {
      nxTipHideTimer = null;
      hideNodesTip();
    }, 60);
  }

  function nodesTipTargetFrom(node) {
    if (!node || !node.closest) return null;
    var app = node.closest('.nx-app');
    if (!app) return null;
    var el = node.closest('[data-tip], [title], button[aria-label], [role="button"][aria-label], [role="menuitem"][aria-label]');
    if (!el || !app.contains(el)) return null;
    return nodesTipTextFor(el) ? el : null;
  }

  function initNodesTooltips() {
    ensureNodesTipEl();
    document.addEventListener('mouseover', function (e) {
      var el = nodesTipTargetFrom(e.target);
      if (!el) return;
      if (nxTipTarget && nxTipTarget !== el) hideNodesTip();
      scheduleNodesTip(el);
    });
    document.addEventListener('mouseout', function (e) {
      var el = nodesTipTargetFrom(e.target);
      if (!el || !nxTipTarget || el !== nxTipTarget) return;
      if (e.relatedTarget && el.contains(e.relatedTarget)) return;
      scheduleHideNodesTip();
    });
    document.addEventListener('focusin', function (e) {
      var el = nodesTipTargetFrom(e.target);
      if (el) { if (nxTipTarget && nxTipTarget !== el) hideNodesTip(); scheduleNodesTip(el); }
    });
    document.addEventListener('focusout', function (e) {
      var el = nodesTipTargetFrom(e.target);
      if (el && el === nxTipTarget) scheduleHideNodesTip();
    });
    document.addEventListener('mousedown', hideNodesTip, true);
    document.addEventListener('click', hideNodesTip, true);
    window.addEventListener('resize', hideNodesTip);
  }

  /* ---------- Compact Nodes snapshot popover ---------- */
  function hideNodesSnapPop() {
    if (nodesSnapEl && nodesSnapEl.parentNode) nodesSnapEl.parentNode.removeChild(nodesSnapEl);
    nodesSnapEl = null;
    var rf = lastFocusBeforeSnap;
    lastFocusBeforeSnap = null;
    if (rf && rf.focus && rf.isConnected) {
      try { rf.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function openNodesSnapPop(anchorEl) {
    hideNodesSnapPop();
    lastFocusBeforeSnap = document.activeElement;
    nodesSnapEl = document.createElement('div');
    nodesSnapEl.id = 'nx-snap-pop';
    nodesSnapEl.className = 'nx-snap-pop';
    nodesSnapEl.setAttribute('role', 'menu');
    nodesSnapEl.setAttribute('aria-label', 'Snapshot actions');
    nodesSnapEl.innerHTML =
      '<div class="nx-snap-pop-head"><span class="nx-snap-pop-title">Snapshot</span><span class="nx-snap-pop-note" title="API keys and secrets are not included">No secrets</span></div>' +
      '<div class="nx-snap-pop-grid">' +
        '<button type="button" data-nx-snap="save" role="menuitem" title="Save snapshot now" aria-label="Save snapshot now">' + nxMenuIcon('snap') + '</button>' +
        '<button type="button" data-nx-snap="restore" role="menuitem" title="Restore latest snapshot" aria-label="Restore latest snapshot">' + nxMenuIcon('restore') + '</button>' +
        '<button type="button" data-nx-snap="export" role="menuitem" title="Export snapshot (JSON)" aria-label="Export snapshot (JSON)">' + nxMenuIcon('export') + '</button>' +
        '<button type="button" data-nx-snap="import" role="menuitem" title="Import snapshot" aria-label="Import snapshot">' + nxMenuIcon('import') + '</button>' +
      '</div>';
    document.body.appendChild(nodesSnapEl);
    nodesSnapEl.addEventListener('click', function (e) {
      e.stopPropagation();
      var btn = e.target.closest('[data-nx-snap]');
      if (!btn) return;
      var action = btn.getAttribute('data-nx-snap');
      hideNodesSnapPop();
      if (action === 'save') {
        if (typeof window.odSnapSave === 'function') window.odSnapSave();
        else showToast('Snapshot save is unavailable', 'error');
      } else if (action === 'restore') {
        if (typeof window.odSnapRestore === 'function') window.odSnapRestore();
        else showToast('Snapshot restore is unavailable', 'error');
      } else if (action === 'export') {
        if (typeof window.odSnapExport === 'function') window.odSnapExport();
        else showToast('Snapshot export is unavailable', 'error');
      } else if (action === 'import') {
        var fileInput = document.getElementById('od-snap-file');
        if (fileInput) fileInput.click();
        else showToast('Snapshot import is unavailable', 'error');
      }
    });
    nodesSnapEl.addEventListener('keydown', function (e) {
      var list = Array.prototype.slice.call(nodesSnapEl.querySelectorAll('button'));
      var idx = list.indexOf(document.activeElement);
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        hideNodesSnapPop();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (list.length) (list[(idx + 1 + list.length) % list.length] || list[0]).focus();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (list.length) (list[(idx - 1 + list.length) % list.length] || list[0]).focus();
      } else if (e.key === 'Home' && list.length) {
        e.preventDefault();
        list[0].focus();
      } else if (e.key === 'End' && list.length) {
        e.preventDefault();
        list[list.length - 1].focus();
      } else {
        trapFocusIn(nodesSnapEl, e);
      }
    });
    var rect = nodesSnapEl.getBoundingClientRect();
    var anchorRect = anchorEl && anchorEl.getBoundingClientRect ? anchorEl.getBoundingClientRect() : null;
    if (!anchorRect || !anchorRect.width) {
      var gbtn = document.querySelector('.nx-global-btn');
      anchorRect = gbtn && gbtn.getBoundingClientRect ? gbtn.getBoundingClientRect() : null;
    }
    var left = Math.max(8, window.innerWidth - rect.width - 16);
    var top = 64;
    if (anchorRect && anchorRect.width) {
      left = Math.min(Math.max(8, anchorRect.right - rect.width), window.innerWidth - rect.width - 8);
      top = Math.max(8, Math.min(anchorRect.bottom + 8, window.innerHeight - rect.height - 8));
    }
    nodesSnapEl.style.left = left + 'px';
    nodesSnapEl.style.top = top + 'px';
    setTimeout(function () {
      if (nodesSnapEl) {
        var first = nodesSnapEl.querySelector('button');
        if (first) { try { first.focus({ preventScroll: true }); } catch (e) {} }
      }
    }, 0);
  }

  function toggleNodesSnapPop(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (nodesSnapEl) { hideNodesSnapPop(); return; }
    openNodesSnapPop();
  }

  function initNodesSnapPop() {
    if (window.__nxSnapPopWrapped) return;
    window.__nxSnapPopWrapped = true;
    window.odSnapToggle = function (ev) { toggleNodesSnapPop(ev); };
    document.addEventListener('mousedown', function (e) {
      if (nodesSnapEl && !nodesSnapEl.contains(e.target) && !e.target.closest('.nx-global-btn')) hideNodesSnapPop();
    });
  }

  /* ---------- Guided quick tour: how to get started in Nodes ---------- */
  var NODE_TOUR_STEPS = [
    {
      icon: 'flow',
      title: 'Welcome to Hugin Nodes',
      body: 'Every Hugin module is a node on one canvas. Connect them, run the chain, and keep findings in Cases and Facts.',
      bullets: [
        '12 legacy modules plus logic, transform, table and helper-server nodes',
        'Drag from any port to connect; invalid, duplicate or looped links show a clear warning',
        'Local-first: no account, no telemetry, external calls only when you choose'
      ],
      target: null
    },
    {
      icon: 'layers',
      title: 'Profiles are saved networks',
      body: 'Use the coloured profile dock to switch between saved node networks or create your own.',
      bullets: [
        'Simple, Personal search, Journalist workflow and Complete are ready to use',
        'Profiles store only the canvas, dock icons and colour',
        'Cases, evidence and findings stay separate and are never changed by profiles'
      ],
      target: '.nx-profile-dock'
    },
    {
      icon: 'plus',
      title: 'Add anything from one place',
      body: 'The + button opens the module library; Ctrl+K searches modules, tools, actions, templates and guided flows.',
      bullets: [
        'All 12 modules, feature-tool cards and global actions are nodes',
        'Drop text, URLs, JSON or text files straight onto the canvas',
        'Drag a node to the top or bottom bar to pin it as a favorite'
      ],
      target: '.nx-add-btn'
    },
    {
      icon: 'play',
      title: 'Connect and run the chain',
      body: 'Drag between ports to pass output downstream. Run one node with double-click or the whole workflow from the ▶ button.',
      bullets: [
        'Output updates propagate in realtime as connected nodes run',
        'Double-click a node or press Ctrl+Enter to run it; Ctrl+Shift+Enter runs downstream',
        'Dry run simulates without network calls; sandbox zones keep nodes in preview only'
      ],
      target: '.nx-run-workflow'
    },
    {
      icon: 'panel',
      title: 'Open the inspector when you need controls',
      body: 'Selecting a node does not slide out the inspector. Click the side handle to open full module controls, run history and notes.',
      bullets: [
        'Use the fold-all button in the inspector header to collapse or expand every card',
        'Set triggers, tags, locks, output mapping and sensitive flags per node',
        'Everything works in Simple mode; technical helper-server fields stay under advanced controls'
      ],
      target: '.nx-inspector-handle'
    },
    {
      icon: 'case',
      title: 'Keep facts, people and cases central',
      body: 'The floating Facts card and Teams dock follow you across desktops so observations never get lost.',
      bullets: [
        'Capture quick observations and mark interesting people before a case exists',
        'Send results from any node to the active case',
        'Teams & Collaboration floats as a draggable icon; Common Ground compares cases across desktops'
      ],
      target: '.nx-facts-card'
    },
    {
      icon: 'help',
      title: 'Find anything and revisit help',
      body: 'Use help and the global tools menu for shortcuts, fullscreen, sandbox links, guides and this tour.',
      bullets: [
        '? opens searchable shortcuts & help; Ctrl+K finds every action',
        'Ctrl+Shift+F toggles fullscreen; right-click nodes and connections for actions',
        'The global tools menu (⋯) also contains this quick tour'
      ],
      target: '.nx-help'
    }
  ];
  var tourOverlayEl = null;
  var tourStepIndex = 0;
  var tourLastFocus = null;
  var preloadTourRequested = false;

  function ensureTourOverlay() {
    if (tourOverlayEl && tourOverlayEl.parentNode) return tourOverlayEl;
    tourOverlayEl = document.createElement('div');
    tourOverlayEl.id = 'nx-tour';
    tourOverlayEl.className = 'nx-tour-overlay';
    tourOverlayEl.hidden = true;
    tourOverlayEl.innerHTML = '<div class="nx-tour-spot" aria-hidden="true"></div>' +
      '<div class="nx-tour-callout" role="dialog" aria-modal="false" aria-labelledby="nx-tour-title" tabindex="-1"></div>';
    document.body.appendChild(tourOverlayEl);
    tourOverlayEl.addEventListener('click', function (e) {
      if (e.target.closest('[data-tour-close]') || e.target.closest('[data-tour-skip]')) { closeNodesTour(); return; }
      if (e.target.closest('[data-tour-next]')) { nextNodesTourStep(); return; }
      if (e.target.closest('[data-tour-back]')) { prevNodesTourStep(); return; }
    });
    return tourOverlayEl;
  }

  function positionNodesTour() {
    if (!tourOverlayEl || tourOverlayEl.hidden) return;
    var step = NODE_TOUR_STEPS[tourStepIndex] || NODE_TOUR_STEPS[0];
    var spot = tourOverlayEl.querySelector('.nx-tour-spot');
    var callout = tourOverlayEl.querySelector('.nx-tour-callout');
    var target = null;
    if (step.target) { try { target = document.querySelector(step.target); } catch (e) {} }
    var vw = window.innerWidth, vh = window.innerHeight;
    var rect = null;
    if (target) {
      var r = target.getBoundingClientRect();
      if (r.width >= 4 && r.height >= 4 && r.right > 0 && r.bottom > 0 && r.left < vw && r.top < vh) rect = r;
    }
    if (rect && spot) {
      var pad = 6;
      var sx = Math.max(4, rect.left - pad), sy = Math.max(4, rect.top - pad);
      var sw = Math.min(vw - sx - 4, rect.width + pad * 2), sh = Math.min(vh - sy - 4, rect.height + pad * 2);
      spot.hidden = false;
      spot.style.left = sx + 'px';
      spot.style.top = sy + 'px';
      spot.style.width = sw + 'px';
      spot.style.height = sh + 'px';
    } else if (spot) {
      spot.hidden = true;
    }
    tourOverlayEl.classList.toggle('nx-tour-center', !rect);
    var cw = callout ? (callout.offsetWidth || 380) : 380;
    var ch = callout ? (callout.offsetHeight || 300) : 300;
    var left = null, top = null;
    if (rect) {
      var gap = 16;
      if (vw - rect.right - gap >= cw) left = rect.right + gap - 6;
      else if (rect.left - gap >= cw) left = rect.left - cw - gap + 6;
      else {
        left = rect.left + rect.width / 2 - cw / 2;
        top = rect.top > vh / 2 ? rect.top - ch - gap : rect.bottom + gap;
      }
      if (left == null) left = (vw - cw) / 2;
      if (top == null) top = rect.top + rect.height / 2 - ch / 2;
    } else {
      left = (vw - cw) / 2;
      top = (vh - ch) / 2;
    }
    left = Math.max(12, Math.min(vw - cw - 12, left));
    top = Math.max(12, Math.min(vh - ch - 12, top));
    if (callout) {
      callout.style.left = Math.round(left) + 'px';
      callout.style.top = Math.round(top) + 'px';
    }
  }

  function renderNodesTour() {
    if (!tourOverlayEl) return;
    var step = NODE_TOUR_STEPS[tourStepIndex] || NODE_TOUR_STEPS[0];
    var callout = tourOverlayEl.querySelector('.nx-tour-callout');
    if (!callout) return;
    var last = tourStepIndex >= NODE_TOUR_STEPS.length - 1;
    var dots = NODE_TOUR_STEPS.map(function (s, i) {
      return '<span class="nx-tour-dot' + (i === tourStepIndex ? ' on' : (i < tourStepIndex ? ' done' : '')) + '"></span>';
    }).join('');
    callout.innerHTML =
      '<div class="nx-tour-top">' +
        '<span class="nx-tour-ic" aria-hidden="true">' + preloadIconSvg(step.icon) + '</span>' +
        '<div class="nx-tour-head-copy">' +
          '<span class="nx-tour-kicker">QUICK TOUR · STEP ' + (tourStepIndex + 1) + ' OF ' + NODE_TOUR_STEPS.length + '</span>' +
          '<h3 id="nx-tour-title">' + escHtml(step.title) + '</h3>' +
        '</div>' +
        '<button type="button" class="nx-tour-close" data-tour-close aria-label="Close quick tour">×</button>' +
      '</div>' +
      '<p class="nx-tour-body">' + escHtml(step.body) + '</p>' +
      '<ul class="nx-tour-points">' + (noTeamsMode && tourStepIndex === 5 ? [
        'Capture quick observations and mark interesting people before a case exists',
        'Send results from any node to the active case',
        'Teams, chats and shared spaces are off in this local session — reload to sign in to a team'
      ] : step.bullets).map(function (b) { return '<li>' + escHtml(b) + '</li>'; }).join('') + '</ul>' +
      '<div class="nx-tour-foot">' +
        '<div class="nx-tour-progress" aria-hidden="true">' + dots + '</div>' +
        '<div class="nx-tour-actions">' +
          (tourStepIndex > 0 ? '<button type="button" class="nx-tour-btn" data-tour-back>Back</button>' : '<button type="button" class="nx-tour-btn" data-tour-skip>Skip tour</button>') +
          '<button type="button" class="nx-tour-btn nx-tour-btn-primary" data-tour-next>' + (last ? 'Finish' : 'Next') + '</button>' +
        '</div>' +
      '</div>';
    positionNodesTour();
    requestAnimationFrame(function () { if (tourOverlayEl && !tourOverlayEl.hidden) positionNodesTour(); });
    setTimeout(function () {
      if (!tourOverlayEl || tourOverlayEl.hidden) return;
      var targetBtn = callout.querySelector('[data-tour-next]') || callout;
      try { targetBtn.focus({ preventScroll: true }); } catch (e) {}
    }, 0);
  }

  function onNodesTourKey(e) {
    if (!tourOverlayEl || tourOverlayEl.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeNodesTour(); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); nextNodesTourStep(); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); prevNodesTourStep(); return; }
    if (e.key === 'Tab') {
      var callout = tourOverlayEl.querySelector('.nx-tour-callout');
      if (callout) trapFocusIn(callout, e);
    }
  }

  function onNodesTourResize() { positionNodesTour(); }

  function openNodesTour(startIndex) {
    hideContextMenu();
    hideCommandPalette();
    hideGlobalMenu();
    hideProfileMenu();
    if (typeof hideHelp === 'function') hideHelp();
    var el = ensureTourOverlay();
    tourLastFocus = document.activeElement;
    tourStepIndex = Math.max(0, Math.min(NODE_TOUR_STEPS.length - 1, Number(startIndex) || 0));
    el.hidden = false;
    renderNodesTour();
    document.addEventListener('keydown', onNodesTourKey, true);
    window.addEventListener('resize', onNodesTourResize);
    setTimeout(positionNodesTour, 60);
    announce('Quick tour opened');
  }

  function closeNodesTour() {
    if (!tourOverlayEl || tourOverlayEl.hidden) return;
    tourOverlayEl.hidden = true;
    document.removeEventListener('keydown', onNodesTourKey, true);
    window.removeEventListener('resize', onNodesTourResize);
    try { localStorage.setItem('hugin_nodes_tour_seen_v1', '1'); } catch (e) {}
    if (tourLastFocus && tourLastFocus.focus && tourLastFocus.isConnected) {
      try { tourLastFocus.focus({ preventScroll: true }); } catch (e2) {}
    } else {
      focusCanvas();
    }
    announce('Quick tour closed');
  }

  function nextNodesTourStep() {
    if (tourStepIndex >= NODE_TOUR_STEPS.length - 1) {
      closeNodesTour();
      showToast('Quick tour complete — press Ctrl+K to add anything', 'success');
      return;
    }
    tourStepIndex++;
    renderNodesTour();
  }

  function prevNodesTourStep() {
    if (tourStepIndex <= 0) return;
    tourStepIndex--;
    renderNodesTour();
  }

  /* ---------- Preload screen: team sign-in -> load profile ---------- */
  var PRELOAD_MEMBER_KEY = 'hugin_nodes_member_profiles_v1';
  var preloadEl = null;
  var preloadStep = 'profile';
  var preloadAuth = null;
  var preloadSelectedProfile = '';
  var preloadBusy = false;
  var preloadLoginMode = '';
  var noTeamsMode = false;

  function preloadTeamsInfo() {
    var st = null;
    try { if (typeof window.odTeamAuthState === 'function') st = window.odTeamAuthState(); } catch (e) {}
    var teams = st && Array.isArray(st.teams) ? st.teams : [];
    var required = false;
    if (teams.length) {
      try { required = typeof window.odTeamAuthIsLocked === 'function' ? !!window.odTeamAuthIsLocked() : true; } catch (e2) { required = true; }
    }
    return { teams: teams, required: required, signedIn: !!(st && st.signedIn) };
  }

  function loadMemberProfileMap() {
    try {
      var d = JSON.parse(localStorage.getItem(PRELOAD_MEMBER_KEY) || '{}');
      return d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    } catch (e) { return {}; }
  }

  function saveMemberProfileFor(memberId, profileId) {
    if (!memberId || !profileId) return;
    var map = loadMemberProfileMap();
    map[memberId] = profileId;
    try { localStorage.setItem(PRELOAD_MEMBER_KEY, JSON.stringify(map)); } catch (e) {}
  }

  var PRELOAD_ICON_PATHS = {
    shield: '<path d="M12 3l7 3v6c0 4.4-2.9 7.7-7 9-4.1-1.3-7-4.6-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
    flow: '<circle cx="5" cy="12" r="2.2"/><circle cx="19" cy="6" r="2.2"/><circle cx="19" cy="18" r="2.2"/><path d="M7.2 12h4.8l4.3-4.8M12 12l4.3 4.8"/>',
    nodes: '<circle cx="6" cy="6" r="2.2"/><circle cx="18" cy="6" r="2.2"/><circle cx="12" cy="18" r="2.2"/><path d="M8.2 6h7.6M7.2 7.9l3.7 8.2M16.8 7.9l-3.7 8.2"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 12l9 5 9-5"/><path d="M3 16l9 5 9-5"/>',
    case: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><path d="M3 12h18"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><path d="M12 14v2.5"/>',
    simple: '<circle cx="12" cy="12" r="8"/><path d="M12 12l3.6-3.6"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
    personal: '<circle cx="12" cy="8" r="3.4"/><path d="M5 20a7 7 0 0 1 14 0"/>',
    complete: '<rect x="4" y="4" width="7" height="7" rx="1.8"/><rect x="13" y="4" width="7" height="7" rx="1.8"/><rect x="4" y="13" width="7" height="7" rx="1.8"/><rect x="13" y="13" width="7" height="7" rx="1.8"/>',
    custom: '<path d="M12 4l2.4 5 5.6.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.6-.8z"/>',
    play: '<path d="M8 5l11 7-11 7z" fill="currentColor" stroke="none"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    check: '<path d="M5 12.5l4.3 4.3L19 7"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 5.2a3 3 0 0 1 0 5.6M17 14.2a6 6 0 0 1 4 5.8"/>',
    bolt: '<path d="M13 2 5 14h6l-1 8 8-12h-6l1-8z"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.1a2.5 2.5 0 1 1 4.3 1.9c-.9.7-1.9 1.2-1.9 2.4"/><circle cx="12" cy="17.2" r=".9" fill="currentColor" stroke="none"/>',
    eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    eyeOff: '<path d="M4 4l16 16M9.5 5.8A9.8 9.8 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.7 3.7M6.3 7.2A16.6 16.6 0 0 0 2.5 12s3.5 6.5 9.5 6.5c1.5 0 2.8-.4 4-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 4l3 3M14 6l2 2"/>'
  };

  function preloadIconSvg(key) {
    var body = PRELOAD_ICON_PATHS[key] || PRELOAD_ICON_PATHS.nodes;
    return '<svg class="nx-preload-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
  }

  function preloadPasswordFieldHtml(id, label, placeholder, autocomplete) {
    return '<div class="nx-preload-field"><label for="' + id + '">' + label + '</label>' +
      '<div class="nx-preload-pw nx-preload-input-wrap">' +
        '<span class="nx-preload-input-ic" aria-hidden="true">' + preloadIconSvg('lock') + '</span>' +
        '<input id="' + id + '" type="password" autocomplete="' + autocomplete + '" placeholder="' + placeholder + '">' +
        '<button type="button" class="nx-preload-eye" data-preload-eye aria-label="Show password" aria-pressed="false" title="Show password">' + preloadIconSvg('eye') + '</button>' +
      '</div></div>';
  }

  function preloadTextInputFieldHtml(id, label, placeholder, autocomplete, iconKey, opts) {
    opts = opts || {};
    var attrs = ' id="' + id + '" type="' + (opts.type || 'text') + '" autocomplete="' + autocomplete + '" placeholder="' + placeholder + '"';
    if (opts.maxLength) attrs += ' maxlength="' + opts.maxLength + '"';
    if (opts.className) attrs += ' class="' + opts.className + '"';
    if (opts.spellcheck === false) attrs += ' spellcheck="false"';
    if (opts.autocapitalize) attrs += ' autocapitalize="' + opts.autocapitalize + '"';
    return '<div class="nx-preload-field"><label for="' + id + '">' + label + '</label>' +
      '<div class="nx-preload-input-wrap"><span class="nx-preload-input-ic" aria-hidden="true">' + preloadIconSvg(iconKey || 'users') + '</span>' +
      '<input' + attrs + '></div></div>';
  }


  var PRELOAD_PROFILE_GUIDES = {
    default: { kind: 'simple', tagline: 'Focused start with the core tools and fewer controls.', badge: 'Start here' },
    personal: { kind: 'personal', tagline: 'Identity, image, geo and dork tools in one search flow.' },
    casework: { kind: 'case', tagline: 'Cases, network, maps and common ground for investigations.' },
    complete: { kind: 'complete', tagline: 'All 12 modules, common ground and the helper server.' }
  };

  function preloadProfileGuide(p) {
    var id = String(p && p.id || '');
    if (PRELOAD_PROFILE_GUIDES[id]) return PRELOAD_PROFILE_GUIDES[id];
    var name = String(p && p.name || '');
    if (/^simple$/i.test(name)) return PRELOAD_PROFILE_GUIDES.default;
    if (/personal/i.test(name)) return PRELOAD_PROFILE_GUIDES.personal;
    if (/journalist|casework/i.test(name)) return PRELOAD_PROFILE_GUIDES.casework;
    if (/^complete$/i.test(name)) return PRELOAD_PROFILE_GUIDES.complete;
    return { kind: 'custom', tagline: 'Custom saved node network.', badge: 'Custom' };
  }

  function preloadSelectionSummaryHtml() {
    var p = profiles.filter(function (x) { return x.id === preloadSelectedProfile; })[0];
    if (!p) return '<span class="nx-preload-selection-empty">No profile selected</span>';
    var guide = preloadProfileGuide(p);
    var color = p.color || PROFILE_COLORS[0];
    var g = p.graph && Array.isArray(p.graph.nodes) ? p.graph.nodes : null;
    var detail = g ? (g.length + ' node' + (g.length === 1 ? '' : 's')) : 'Start graph';
    return '<span class="nx-preload-selection-dot" aria-hidden="true" style="--profile-color:' + escHtml(color) + '"></span>' +
      '<span class="nx-preload-selection-copy">Ready to open <strong>' + escHtml(p.name) + '</strong>' +
      '<span>' + escHtml(guide.tagline) + ' · ' + escHtml(detail) + '</span></span>';
  }

  function preloadHeroGraphSvg() {
    return '<svg class="nx-preload-hero-graph" viewBox="0 0 440 260" aria-hidden="true" focusable="false">' +
      '<path class="hn-wire" d="M108 82 C154 82 162 126 200 126"/>' +
      '<path class="hn-wire" d="M108 176 C150 176 166 142 200 142"/>' +
      '<path class="hn-wire" d="M292 126 C328 126 326 90 352 90"/>' +
      '<path class="hn-wire" d="M292 142 C328 142 326 178 352 178"/>' +
      '<g class="hn-node"><rect x="34" y="56" width="76" height="50" rx="13"/><circle cx="50" cy="72" r="4"/><rect x="60" y="68" width="34" height="6" rx="3"/><rect x="46" y="86" width="48" height="5" rx="2.5"/></g>' +
      '<g class="hn-node hn-main"><rect x="200" y="104" width="92" height="60" rx="15"/><circle cx="218" cy="122" r="5"/><rect x="230" y="117" width="42" height="7" rx="3.5"/><rect x="214" y="138" width="62" height="5" rx="2.5"/><rect x="214" y="148" width="40" height="5" rx="2.5"/></g>' +
      '<g class="hn-node"><rect x="352" y="68" width="60" height="42" rx="12"/><circle cx="366" cy="82" r="4"/><rect x="376" y="78" width="22" height="6" rx="3"/></g>' +
      '<g class="hn-node"><rect x="352" y="154" width="60" height="42" rx="12"/><circle cx="366" cy="168" r="4"/><rect x="376" y="164" width="22" height="6" rx="3"/></g>' +
      '<circle class="hn-pulse" cx="199" cy="134" r="4.5"/>' +
    '</svg>';
  }

  function preloadHeroHtml(login) {
    var features = login ? [
      ['users', 'Local team sign-in', 'Credentials are verified on this device with a signed audit chain.'],
      ['shield', 'Role-aware workspace', 'Owner, editor and viewer roles decide what can be changed or run.'],
      ['layers', 'Your profile follows you', 'The node network you choose is remembered for your team member.'],
      ['lock', 'No cloud account', 'No telemetry and no external requests unless you explicitly start one.']
    ] : [
      ['nodes', 'Realtime node pipeline', 'Connect modules once — edits and output flow downstream as you work.'],
      ['layers', 'Saved workspace profiles', 'Start from a ready network, or save and switch to your own.'],
      ['case', 'Cases & Facts stay central', 'Profiles store only the canvas, dock and colour; case data is never changed.'],
      ['lock', 'Free local workspace', 'No account, no telemetry. Team sign-in is only needed for a shared team space.']
    ];
    var featuresHtml = '<div class="nx-preload-features" role="list">' + features.map(function (f) {
      return '<div class="nx-preload-feature" role="listitem">' +
        '<span class="nx-preload-feature-ic" aria-hidden="true">' + preloadIconSvg(f[0]) + '</span>' +
        '<div class="nx-preload-feature-copy"><strong>' + escHtml(f[1]) + '</strong><span>' + escHtml(f[2]) + '</span></div>' +
      '</div>';
    }).join('') + '</div>';
    var howHtml = login ? '' : '<div class="nx-preload-how" aria-label="How Hugin Nodes works">' +
      '<div class="nx-preload-how-step"><b>1</b><span><strong>Choose a profile</strong><small>Start from a ready network</small></span></div>' +
      '<div class="nx-preload-how-step"><b>2</b><span><strong>Connect nodes</strong><small>Every module is a node</small></span></div>' +
      '<div class="nx-preload-how-step"><b>3</b><span><strong>Run & keep findings</strong><small>Send results to Cases and Facts</small></span></div>' +
    '</div>';
    return '<section class="nx-preload-hero" aria-label="Hugin Nodes introduction">' +
      '<div class="nx-preload-hero-inner">' +
        '<div class="nx-preload-hero-brand">' +
          '<span class="nx-preload-hero-mark" aria-hidden="true">' + preloadIconSvg('flow') + '</span>' +
          '<div><span class="nx-preload-hero-name">Hugin Nodes</span><span class="nx-preload-hero-tag">Visual OSINT workspace</span></div>' +
        '</div>' +
        '<div class="nx-preload-hero-copy">' +
          '<span class="nx-preload-eyebrow">' + (login ? 'SHARED TEAM SPACE' : 'FREE LOCAL-FIRST OSINT WORKSPACE') + '</span>' +
          '<h2 class="nx-preload-headline">' + (login ? 'Your team workspace, unlocked locally.' : 'Turn an investigation into a connected network.') + '</h2>' +
          '<p class="nx-preload-lede">' + (login ? 'Sign in to your shared team space to unlock your role, audit chain and team profile. Local workspaces stay free and need no account.' : 'Hugin Nodes puts every Hugin module on one canvas. Connect tools as nodes, let results flow in realtime, and keep cases, facts and findings on your own device. Free for everyone — sign in only when you want to work in a shared team space.') + '</p>' +
        '</div>' +
        featuresHtml + howHtml +
        '<div class="nx-preload-hero-foot">' + (login
          ? '<span class="nx-preload-chip">Local verification</span><span class="nx-preload-chip">Signed audit chain</span><span class="nx-preload-chip">Role-aware access</span><span class="nx-preload-chip">No cloud account</span>'
          : '<span class="nx-preload-chip">Free for everyone</span><span class="nx-preload-chip">No telemetry</span><span class="nx-preload-chip">Team space optional</span><span class="nx-preload-chip">Ctrl+K finds every tool</span>') +
        '</div>' +
      '</div>' + preloadHeroGraphSvg() +
    '</section>';
  }

  function preloadShellHtml(step, panelHtml) {
    if (step === 'login') {
      return '<div class="nx-preload-card nx-preload-login-shell nx-preload-login-compact">' +
        '<section class="nx-preload-panel" aria-label="Team sign-in">' + panelHtml + '</section>' +
      '</div>';
    }
    if (step === 'launch') {
      return '<div class="nx-preload-card nx-preload-login-compact nx-preload-launch-shell">' +
        '<section class="nx-preload-panel" aria-label="Start Hugin Nodes">' + panelHtml + '</section>' +
      '</div>';
    }
    return '<div class="nx-preload-card">' +
      preloadHeroHtml(false) +
      '<section class="nx-preload-panel" aria-label="Start workspace">' + panelHtml + '</section>' +
    '</div>';
  }

  function preloadFullscreenButtonHtml() {
    return '<button type="button" class="nx-preload-fullscreen" data-preload-fullscreen aria-label="Enter fullscreen (Ctrl+Shift+F)" title="Enter fullscreen (Ctrl+Shift+F)">' +
      preloadIconSvg('fullscreen') + '<span>Fullscreen</span></button>';
  }

  function syncPreloadFullscreenButton() {
    if (!preloadEl) return;
    var btn = preloadEl.querySelector('[data-preload-fullscreen]');
    if (!btn) return;
    var on = false;
    try { if (typeof window.odFullscreenIsActive === 'function') on = !!window.odFullscreenIsActive(); } catch (e) {}
    if (!on) on = document.body.classList.contains('od-fullscreen') || document.documentElement.classList.contains('od-fullscreen');
    var label = on ? 'Exit fullscreen (Esc)' : 'Enter fullscreen (Ctrl+Shift+F)';
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
    var span = btn.querySelector('span');
    if (span) span.textContent = on ? 'Exit fullscreen' : 'Fullscreen';
  }

  function preloadPanelHeadHtml(title, sub) {
    return '<div class="nx-preload-panel-head">' +
      '<div class="nx-preload-brand">' +
        '<span class="nx-preload-shield" aria-hidden="true">' + preloadIconSvg('shield') + '</span>' +
        '<div><div class="nx-preload-kicker">HUGIN // PRELOAD</div>' +
        '<h1 id="nx-preload-title">' + escHtml(title) + '</h1>' +
        '<p class="nx-preload-sub">' + escHtml(sub) + '</p></div>' +
      '</div>' +
      preloadFullscreenButtonHtml() +
    '</div>';
  }

  function applyNoTeamsUi() {
    var on = !!noTeamsMode;
    document.documentElement.classList.toggle('nx-no-teams', on);
    if (document.body) document.body.classList.toggle('nx-no-teams', on);
    var fab = document.querySelector('.nx-collab-fab');
    if (fab) {
      fab.hidden = on;
      fab.setAttribute('aria-hidden', on ? 'true' : 'false');
      fab.style.display = on ? 'none' : '';
      fab.tabIndex = on ? -1 : 0;
    }
    if (on) {
      try { if (typeof window.odCollabClose === 'function') window.odCollabClose(); } catch (e) {}
    }
    if (typeof updateSessionChip === 'function') { try { updateSessionChip(); } catch (e2) {} }
  }


  function ensurePreloadEl() {
    if (preloadEl && preloadEl.parentNode) return preloadEl;
    preloadEl = document.createElement('div');
    preloadEl.id = 'nx-preload';
    preloadEl.className = 'nx-preload';
    preloadEl.setAttribute('role', 'dialog');
    preloadEl.setAttribute('aria-modal', 'true');
    preloadEl.setAttribute('aria-labelledby', 'nx-preload-title');
    document.body.appendChild(preloadEl);
    preloadEl.addEventListener('click', function (e) {
      if (e.target.closest('[data-preload-fullscreen]')) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof window.odFullscreenToggle === 'function') { try { window.odFullscreenToggle(); } catch (err) {} }
        else {
          var fsOn = document.documentElement.classList.toggle('od-fullscreen');
          document.body.classList.toggle('od-fullscreen', fsOn);
        }
        setTimeout(syncPreloadFullscreenButton, 80);
        setTimeout(syncPreloadFullscreenButton, 320);
        return;
      }
      if (e.target.closest('[data-preload-login]')) { submitPreloadLogin(); return; }
      var eyeBtn = e.target.closest('[data-preload-eye]');
      if (eyeBtn) {
        e.preventDefault();
        var pwWrap = eyeBtn.closest('.nx-preload-pw');
        var pwInput = pwWrap ? pwWrap.querySelector('input') : null;
        if (pwInput) {
          var nowShow = pwInput.type === 'password';
          pwInput.type = nowShow ? 'text' : 'password';
          eyeBtn.classList.toggle('on', nowShow);
          eyeBtn.setAttribute('aria-pressed', nowShow ? 'true' : 'false');
          eyeBtn.setAttribute('aria-label', nowShow ? 'Hide password' : 'Show password');
          eyeBtn.setAttribute('title', nowShow ? 'Hide password' : 'Show password');
          eyeBtn.innerHTML = preloadIconSvg(nowShow ? 'eyeOff' : 'eye');
        }
        return;
      }
      var loginModeBtn = e.target.closest('[data-preload-login-mode]');
      if (loginModeBtn) {
        preloadLoginMode = loginModeBtn.getAttribute('data-preload-login-mode') || 'member';
        renderPreload();
        return;
      }
      if (e.target.closest('[data-preload-go-login]')) {
        var loginTeams = preloadTeamsInfo().teams;
        preloadLoginMode = loginTeams.length ? (preloadLoginMode === 'join' ? 'join' : 'member') : 'join';
        preloadStep = 'login';
        renderPreload();
        return;
      }
      var profBtn = e.target.closest('[data-preload-profile]');
      if (profBtn) {
        selectPreloadProfile(profBtn.getAttribute('data-preload-profile') || '');
        return;
      }
      if (e.target.closest('[data-preload-load]')) {
        finishPreload(preloadSelectedProfile);
        return;
      }
      if (e.target.closest('[data-preload-tour]')) {
        preloadTourRequested = true;
        if (preloadSelectedProfile) finishPreload(preloadSelectedProfile);
        else { preloadTourRequested = false; setPreloadMsg('Choose a profile first, then open the quick tour.', 'err'); }
        return;
      }
    });
    preloadEl.addEventListener('dblclick', function (e) {
      var profBtn = e.target.closest('[data-preload-profile]');
      if (!profBtn) return;
      selectPreloadProfile(profBtn.getAttribute('data-preload-profile') || '');
      finishPreload(preloadSelectedProfile);
    });
    preloadEl.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'nx-preload-profile-search') filterPreloadProfiles(e.target.value);
    });
    preloadEl.addEventListener('keyup', function (e) {
      if (!e.target || e.target.type !== 'password') return;
      var caps = false;
      try { caps = !!(e.getModifierState && e.getModifierState('CapsLock')); } catch (err) {}
      var hint = preloadEl.querySelector('.nx-preload-caps');
      if (hint) hint.hidden = !caps;
    });
    document.addEventListener('fullscreenchange', syncPreloadFullscreenButton);
    document.addEventListener('webkitfullscreenchange', syncPreloadFullscreenButton);
    preloadEl.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'F' || e.key === 'f')) {
        e.preventDefault();
        if (typeof window.odFullscreenToggle === 'function') { try { window.odFullscreenToggle(); } catch (err) {} }
        setTimeout(syncPreloadFullscreenButton, 80);
        setTimeout(syncPreloadFullscreenButton, 320);
        return;
      }
      if (e.key === 'Enter' && preloadStep === 'login' && e.target && /^(INPUT|SELECT)$/.test(e.target.tagName)) {
        e.preventDefault();
        submitPreloadLogin();
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        var fsActive = false;
        try { if (typeof window.odFullscreenIsActive === 'function') fsActive = !!window.odFullscreenIsActive(); } catch (errFs) {}
        if (!fsActive) fsActive = document.body.classList.contains('od-fullscreen') || document.documentElement.classList.contains('od-fullscreen');
        if (fsActive) {
          if (typeof window.odFullscreenExit === 'function') { try { window.odFullscreenExit(); } catch (errFs2) {} }
          else { document.documentElement.classList.remove('od-fullscreen'); document.body.classList.remove('od-fullscreen'); }
          setTimeout(syncPreloadFullscreenButton, 80);
          setTimeout(syncPreloadFullscreenButton, 320);
        }
        return;
      }
      if (typeof trapFocusIn === 'function') trapFocusIn(preloadEl, e);
    });
    return preloadEl;
  }

  function selectPreloadProfile(profileId) {
    if (!preloadEl || !profileId) return;
    preloadSelectedProfile = profileId;
    preloadEl.querySelectorAll('.nx-preload-profile').forEach(function (b) {
      var on = b.getAttribute('data-preload-profile') === preloadSelectedProfile;
      b.classList.toggle('selected', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var selection = preloadEl.querySelector('#nx-preload-selection');
    if (selection) selection.innerHTML = preloadSelectionSummaryHtml();
  }

  function filterPreloadProfiles(query) {
    if (!preloadEl) return;
    var q = String(query || '').trim().toLowerCase();
    var buttons = Array.prototype.slice.call(preloadEl.querySelectorAll('.nx-preload-profile'));
    var visible = 0;
    buttons.forEach(function (b) {
      var hay = (b.getAttribute('data-profile-search') || '') + ' ' + (b.textContent || '').toLowerCase();
      var match = !q || hay.indexOf(q) >= 0;
      b.hidden = !match;
      if (match) visible++;
    });
    var empty = preloadEl.querySelector('.nx-preload-no-results');
    if (empty) empty.hidden = !(buttons.length && !visible);
    var countEl = preloadEl.querySelector('#nx-preload-count');
    if (countEl) countEl.textContent = q ? (visible + ' of ' + buttons.length + ' shown') : (buttons.length + ' saved');
    if (q && preloadSelectedProfile) {
      var sel = preloadEl.querySelector('.nx-preload-profile.selected');
      if (sel && sel.hidden) {
        var first = buttons.filter(function (b) { return !b.hidden; })[0];
        if (first) selectPreloadProfile(first.getAttribute('data-preload-profile') || '');
      }
    }
  }

  function preloadStepsHtml(active) {
    var labels = [['login', 'Team sign-in'], ['profile', 'Load profile'], ['workspace', 'Workspace']];
    var order = ['login', 'profile', 'workspace'];
    var idx = order.indexOf(active);
    return '<div class="nx-preload-steps" aria-hidden="true">' +
      labels.map(function (x, i) {
        var cls = i < idx ? 'done' : (i === idx ? 'on' : '');
        return '<span class="nx-preload-step ' + cls + '"><b>' + (i < idx ? '✓' : (i + 1)) + '</b>' + x[1] + '</span>';
      }).join('') +
    '</div>';
  }

  function preloadLoginModeHtml(teams, mode) {
    if (!teams.length) return '';
    return '<div class="nx-preload-auth-tabs" role="tablist" aria-label="Team sign-in method">' +
      '<button type="button" role="tab" class="nx-preload-auth-tab' + (mode === 'member' ? ' active' : '') + '" data-preload-login-mode="member" aria-selected="' + (mode === 'member' ? 'true' : 'false') + '">' +
        '<span class="nx-preload-auth-ic" aria-hidden="true">' + preloadIconSvg('users') + '</span>' +
        '<span class="nx-preload-auth-txt"><strong>Team member</strong><small>Sign in on this device</small></span>' +
      '</button>' +
      '<button type="button" role="tab" class="nx-preload-auth-tab' + (mode === 'join' ? ' active' : '') + '" data-preload-login-mode="join" aria-selected="' + (mode === 'join' ? 'true' : 'false') + '">' +
        '<span class="nx-preload-auth-ic" aria-hidden="true">' + preloadIconSvg('key') + '</span>' +
        '<span class="nx-preload-auth-txt"><strong>Join a team</strong><small>Use a team code</small></span>' +
      '</button>' +
    '</div>';
  }

  function preloadAuthTrustHtml() {
    return '<div class="nx-preload-auth-trust" aria-label="Security notes">' +
      '<span>' + preloadIconSvg('lock') + 'Local verification</span>' +
      '<span>' + preloadIconSvg('shield') + 'Signed audit chain</span>' +
      '<span>' + preloadIconSvg('users') + 'Role-aware access</span>' +
    '</div>';
  }

  function renderPreloadLogin(el) {
    var info = preloadTeamsInfo();
    var teams = info.teams;
    var mode = preloadLoginMode || (teams.length ? 'member' : 'join');
    if (mode === 'member' && !teams.length) mode = 'join';
    if (mode !== 'member' && mode !== 'join') mode = teams.length ? 'member' : 'join';
    preloadLoginMode = mode;
    el.setAttribute('data-step', 'login');
    el.setAttribute('data-login-mode', mode);
    if (mode === 'member' && teams.length) {
      var lastTeam = '';
      try { lastTeam = localStorage.getItem('hugin_auth_last_team_v1') || ''; } catch (e) {}
      var chosen = preloadEl.getAttribute('data-team') || lastTeam || (teams[0] && teams[0].id) || '';
      if (teams.every(function (t) { return t.id !== chosen; })) chosen = teams[0].id;
      el.setAttribute('data-team', chosen);
      el.innerHTML = preloadShellHtml('login',
        preloadPanelHeadHtml('Team sign-in', 'Sign in to your shared team space') +
        preloadLoginModeHtml(teams, 'member') +
        '<div class="nx-preload-login-form">' +
          '<div class="nx-preload-form">' +
            '<div class="nx-preload-field"><label for="nx-preload-team">Team</label>' +
              '<div class="nx-preload-input-wrap nx-preload-select-wrap"><span class="nx-preload-input-ic" aria-hidden="true">' + preloadIconSvg('users') + '</span>' +
              '<select id="nx-preload-team" autocomplete="off">' +
                teams.map(function (t) { return '<option value="' + escHtml(t.id) + '"' + (t.id === chosen ? ' selected' : '') + '>' + escHtml(t.name) + ' (' + escHtml(t.code) + ')</option>'; }).join('') +
              '</select></div></div>' +
            preloadPasswordFieldHtml('nx-preload-teampw', 'Team password', 'Team password', 'off') +
            '<div class="nx-preload-rule"><span>MEMBER CREDENTIALS</span></div>' +
            '<div class="nx-preload-row2">' +
              preloadTextInputFieldHtml('nx-preload-user', 'Username', 'username', 'username', 'users', { spellcheck: false, autocapitalize: 'none' }) +
              preloadPasswordFieldHtml('nx-preload-pass', 'User password', 'Password', 'current-password') +
            '</div>' +
            '<div class="nx-preload-caps" hidden role="status">Caps Lock is on</div>' +
            '<div class="nx-preload-actions nx-preload-actions-exclusive">' +
              '<button type="button" class="nx-preload-primary" data-preload-login>' + preloadIconSvg('arrow') + '<span>Sign in to team space</span></button>' +
            '</div>' +
            '<div class="nx-preload-msg" id="nx-preload-msg" role="status" aria-live="polite"></div>' +
          '</div>' +
          '<p class="nx-preload-login-foot">Shared team space only · local verification · no telemetry · <span>reload for free local mode</span></p>' +
        '</div>'
      );
      var teamSel = el.querySelector('#nx-preload-team');
      if (teamSel) {
        teamSel.addEventListener('change', function (e) {
          el.setAttribute('data-team', e.target.value || '');
          try { localStorage.setItem('hugin_auth_last_team_v1', e.target.value || ''); } catch (err) {}
        });
      }
      return;
    }
    el.innerHTML = preloadShellHtml('login',
      preloadPanelHeadHtml('Team sign-in', 'Join a shared team space with a team code') +
      preloadLoginModeHtml(teams, 'join') +
      '<div class="nx-preload-login-form">' +
        '<div class="nx-preload-form">' +
          '<div class="nx-preload-row2">' +
            preloadTextInputFieldHtml('nx-preload-join-code', 'Team code', 'e.g. AB12CD', 'off', 'key', { maxLength: 24, className: 'nx-preload-code-input', spellcheck: false, autocapitalize: 'characters' }) +
            preloadTextInputFieldHtml('nx-preload-join-name', 'Team name', 'Only needed if new here', 'organization', 'layers') +
          '</div>' +
          preloadPasswordFieldHtml('nx-preload-join-teampw', 'Team password', 'Team password', 'off') +
          '<div class="nx-preload-rule"><span>YOUR MEMBER ACCOUNT</span></div>' +
          preloadTextInputFieldHtml('nx-preload-join-display', 'Display name', 'Your name', 'name', 'users') +
          '<div class="nx-preload-row2">' +
            preloadTextInputFieldHtml('nx-preload-join-user', 'Username', 'username', 'username', 'users', { spellcheck: false, autocapitalize: 'none' }) +
            preloadPasswordFieldHtml('nx-preload-join-pass', 'User password', 'Min. 8 characters', 'new-password') +
          '</div>' +
          '<div class="nx-preload-caps" hidden role="status">Caps Lock is on</div>' +
          '<div class="nx-preload-actions nx-preload-actions-exclusive">' +
            '<button type="button" class="nx-preload-primary" data-preload-login>' + preloadIconSvg('arrow') + '<span>Join team &amp; sign in</span></button>' +
          '</div>' +
          '<div class="nx-preload-msg" id="nx-preload-msg" role="status" aria-live="polite"></div>' +
        '</div>' +
        '<p class="nx-preload-login-foot">Shared team space only · local verification · no telemetry · <span>reload for free local mode</span></p>' +
      '</div>'
    );
  }

  function renderPreloadProfile(el) {
    el.setAttribute('data-step', 'profile');
    var info = preloadTeamsInfo();
    var memberMap = loadMemberProfileMap();
    var lastId = preloadAuth && preloadAuth.memberId ? memberMap[preloadAuth.memberId] || '' : '';
    if (!preloadSelectedProfile || !profiles.some(function (p) { return p.id === preloadSelectedProfile; })) {
      if (lastId && profiles.some(function (p) { return p.id === lastId; })) preloadSelectedProfile = lastId;
      else if (profiles.some(function (p) { return p.id === activeProfileId; })) preloadSelectedProfile = activeProfileId;
      else if (profiles[0]) preloadSelectedProfile = profiles[0].id;
    }
    var authHtml = '';
    if (preloadAuth) {
      var initials = String(preloadAuth.accountName || '?').trim().slice(0, 2).toUpperCase();
      authHtml = '<div class="nx-preload-user">' +
        '<span class="nx-preload-user-av" style="--c:' + escHtml(preloadAuth.color || '#0d9488') + '">' + escHtml(initials) + '</span>' +
        '<div class="nx-preload-user-copy"><strong>' + escHtml(preloadAuth.accountName) + ' <span class="nx-preload-role">' + escHtml(preloadAuth.role) + '</span></strong>' +
        '<span>@' + escHtml(preloadAuth.username) + ' · ' + escHtml(preloadAuth.teamName) + '</span></div>' +
      '</div>';
    }
    el.innerHTML = preloadShellHtml('launch',
      preloadPanelHeadHtml('Hugin Nodes', '') +
      authHtml +
      '<div class="nx-preload-launch">' +
        '<button type="button" class="nx-preload-primary nx-preload-launch-open" data-preload-load>' + preloadIconSvg('arrow') + '<span>Go</span></button>' +
        '<button type="button" class="nx-preload-secondary nx-preload-launch-signin" data-preload-go-login>' + preloadIconSvg('users') + '<span>Login</span></button>' +
      '</div>'
    );
  }

  function openPreloadLogin() {
    noTeamsMode = false;
    preloadAuth = null;
    var loginInfo = preloadTeamsInfo();
    preloadLoginMode = loginInfo.teams.length ? 'member' : 'join';
    preloadStep = 'login';
    renderPreload();
  }

  function renderPreload() {
    var el = ensurePreloadEl();
    if (preloadStep === 'login') renderPreloadLogin(el);
    else renderPreloadProfile(el);
    el.hidden = false;
    document.body.classList.add('nx-preload-open');
    syncPreloadFullscreenButton();
    setTimeout(function () {
      if (!preloadEl || preloadEl.hidden) return;
      var target = preloadStep === 'login'
        ? (preloadEl.querySelector('#nx-preload-team') || preloadEl.querySelector('#nx-preload-join-code') || preloadEl.querySelector('.nx-preload-primary'))
        : preloadEl.querySelector('.nx-preload-profile.selected') || preloadEl.querySelector('.nx-preload-primary');
      if (target) { try { target.focus({ preventScroll: true }); } catch (e) {} }
    }, 0);
  }

  function setPreloadMsg(text, kind) {
    var msg = preloadEl ? preloadEl.querySelector('#nx-preload-msg') : null;
    if (!msg) return;
    msg.textContent = text || '';
    msg.className = 'nx-preload-msg' + (kind ? ' ' + kind : '');
  }

  function finishPreloadSignIn(res, fallback) {
    var acc = res && res.account ? res.account : {};
    var tm = res && res.team ? res.team : {};
    preloadAuth = {
      teamId: tm.id || (fallback && fallback.teamId) || '',
      teamName: tm.name || (fallback && fallback.teamName) || '',
      teamCode: tm.code || (fallback && fallback.teamCode) || '',
      accountName: acc.name || (fallback && fallback.displayName) || acc.username || 'Member',
      username: acc.username || (fallback && fallback.username) || '',
      role: acc.role || 'viewer',
      memberId: acc.memberId || '',
      color: acc.color || '#0d9488'
    };
    preloadBusy = false;
    preloadLoginMode = '';
    noTeamsMode = false;
    applyNoTeamsUi();
    var taOverlay = document.getElementById('od-teamauth-overlay');
    if (taOverlay) taOverlay.hidden = true;
    document.body.classList.remove('od-ta-locked');
    preloadSelectedProfile = '';
    preloadStep = 'profile';
    renderPreload();
    announce('Signed in as ' + preloadAuth.accountName + ' · choose a profile to load');
  }

  function submitPreloadLogin() {
    if (preloadBusy || !preloadEl) return;
    var joinMode = !!preloadEl.querySelector('#nx-preload-join-code');
    var btn = preloadEl.querySelector('[data-preload-login]');
    if (joinMode) {
      var codeEl = preloadEl.querySelector('#nx-preload-join-code');
      var joinNameEl = preloadEl.querySelector('#nx-preload-join-name');
      var joinTeamPwEl = preloadEl.querySelector('#nx-preload-join-teampw');
      var displayEl = preloadEl.querySelector('#nx-preload-join-display');
      var joinUserEl = preloadEl.querySelector('#nx-preload-join-user');
      var joinPassEl = preloadEl.querySelector('#nx-preload-join-pass');
      var code = codeEl ? codeEl.value.trim().toUpperCase() : '';
      var joinTeamName = joinNameEl ? joinNameEl.value.trim() : '';
      var joinTeamPw = joinTeamPwEl ? joinTeamPwEl.value : '';
      var displayName = displayEl ? displayEl.value.trim() : '';
      var joinUser = joinUserEl ? joinUserEl.value.trim() : '';
      var joinPass = joinPassEl ? joinPassEl.value : '';
      if (!code || !joinTeamPw || !displayName || !joinUser || !joinPass) {
        setPreloadMsg('Enter team code, team password, display name, username and user password.', 'err');
        return;
      }
      if (typeof window.odTeamAuthJoinTeam !== 'function') {
        setPreloadMsg('Team join is not available in this build.', 'err');
        return;
      }
      preloadBusy = true;
      if (btn) { btn.disabled = true; btn.textContent = 'Joining team…'; }
      setPreloadMsg('Checking team code and creating your local member account…', '');
      Promise.resolve(window.odTeamAuthJoinTeam({
        code: code, teamName: joinTeamName, teamPassword: joinTeamPw,
        name: displayName, username: joinUser, password: joinPass
      })).then(function (res) {
        finishPreloadSignIn(res, { teamName: joinTeamName, teamCode: code, displayName: displayName, username: joinUser });
      }).catch(function (err) {
        preloadBusy = false;
        if (btn) { btn.disabled = false; btn.textContent = 'Join team & sign in'; }
        setPreloadMsg((err && err.message) || 'Team join failed.', 'err');
      });
      return;
    }
    var teamSel = preloadEl.querySelector('#nx-preload-team');
    var teamPwEl = preloadEl.querySelector('#nx-preload-teampw');
    var userEl = preloadEl.querySelector('#nx-preload-user');
    var passEl = preloadEl.querySelector('#nx-preload-pass');
    var teamId = teamSel ? teamSel.value : '';
    var teamPw = teamPwEl ? teamPwEl.value : '';
    var user = userEl ? userEl.value : '';
    var pass = passEl ? passEl.value : '';
    if (!teamId || !teamPw || !user || !pass) {
      setPreloadMsg('Enter team password, username and user password.', 'err');
      return;
    }
    if (typeof window.odTeamAuthLogin !== 'function') {
      setPreloadMsg('Team login is not available in this build.', 'err');
      return;
    }
    preloadBusy = true;
    if (btn) { btn.disabled = true; btn.textContent = 'Signing in…'; }
    setPreloadMsg('Checking team password and deriving signing key…', '');
    Promise.resolve(window.odTeamAuthLogin(teamId, teamPw, user, pass)).then(function (res) {
      finishPreloadSignIn(res, { teamId: teamId, username: user });
    }).catch(function (err) {
      preloadBusy = false;
      if (btn) { btn.disabled = false; btn.textContent = 'Sign in'; }
      setPreloadMsg((err && err.message) || 'Sign-in failed.', 'err');
    });
  }

  function hidePreload() {
    if (preloadEl) preloadEl.hidden = true;
    document.body.classList.remove('nx-preload-open');
  }

  function finishPreload(profileId) {
    var target = profiles.filter(function (p) { return p.id === profileId; })[0];
    if (!target) { setPreloadMsg('Choose a profile first.', 'err'); return; }
    if (preloadAuth && preloadAuth.memberId) saveMemberProfileFor(preloadAuth.memberId, target.id);
    var taOverlayLocal = document.getElementById('od-teamauth-overlay');
    if (taOverlayLocal) taOverlayLocal.hidden = true;
    document.body.classList.remove('od-ta-locked');
    hidePreload();
    if (activeProfileId !== target.id) {
      switchProfile(target.id);
    } else {
      render();
      showToast('Loaded profile: ' + target.name + (noTeamsMode ? ' · Teams off' : ''), 'success');
      announce('Loaded node network profile ' + target.name + (noTeamsMode ? ' without Teams' : ''));
    }
    try { if (canvasWrap) setTimeout(function () { canvasWrap.focus({ preventScroll: true }); }, 30); } catch (e) {}
    if (preloadTourRequested) {
      preloadTourRequested = false;
      setTimeout(function () { openNodesTour(0); }, 260);
    }
  }

  function initPreload() {
    preloadAuth = null;
    preloadSelectedProfile = '';
    preloadBusy = false;
    preloadTourRequested = false;
    preloadLoginMode = '';
    noTeamsMode = false;
    applyNoTeamsUi();
    /* Free local workspace is the default; team member sign-in is optional from the profile screen. */
    preloadStep = 'profile';
    renderPreload();
  }

  /* ---------- Init ---------- */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
