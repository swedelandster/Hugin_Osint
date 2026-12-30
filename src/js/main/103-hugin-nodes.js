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
    'dashboard-tab': { key: 'dashboard', group: 'Overview', title: 'Dashboard', sub: 'Overview of cases, findings and monitoring', icon: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>' },
    'generator-tab': { key: 'generator', group: 'Discover', title: 'Dork Generator', sub: 'Build precise search queries across engines and presets', icon: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>' },
    'geo-tab': { key: 'geo', group: 'Analysis', title: 'Geo Location', sub: 'Geocode, map and analyze places and routes', icon: '<path d="M12 21s7-5.3 7-11a7 7 0 1 0-14 0c0 5.7 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>' },
    'bc-net-tab': { key: 'network', group: 'Analysis', title: 'Network', sub: 'DNS, IP, domains and infrastructure lookups', icon: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>' },
    'bc-img-tab': { key: 'images', group: 'Analysis', title: 'Images', sub: 'Verify images, metadata and reverse image search', icon: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.7"/><path d="M4 17l5-4 3.5 3 3-2.5L20 17"/>' },
    'bc-id-tab': { key: 'identity', group: 'Analysis', title: 'Identity', sub: 'Usernames, emails and public profile discovery', icon: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.4-3.7 4.5-5.5 8-5.5s6.6 1.8 8 5.5"/>' },
    'er-map-tab': { key: 'graph', group: 'Analysis', title: 'Graph', sub: 'Map entities and relationships across the investigation', icon: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="11" cy="18" r="2.5"/><path d="M8.2 6.3l7.3 1.3M7.2 8.2l2.8 7.6M16.6 10.1l-4.2 6"/>' },
    'case-tab': { key: 'cases', group: 'Workflow', title: 'Cases', sub: 'Manage investigations, evidence and collaboration', icon: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12h18"/>' },
    'ai-tab': { key: 'ai', group: 'Workflow', title: 'AI Agent', sub: 'Plan and run tool-assisted analysis on your terms', icon: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z"/><path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9L18 15z"/>' },
    'api-tab': { key: 'api', group: 'System', title: 'API & Proxy', sub: 'Configure providers, keys and local helper services', icon: '<path d="M20 5l-5 5M14 4l6 6M4 20l6-6M9 11l-4 1.5L3.5 11 7 7.5 5.5 5.5 7 4l1.5 1.5L10 4l6 6-6 6-3.5-3.5"/>' },
    'user-tab': { key: 'pins', group: 'System', title: 'My Pins', sub: 'Pinned modules and saved workspace layouts', icon: '<path d="M12 17v5M6 3h12l-1.5 5 2.5 4H5l2.5-4L6 3z"/>' },
    'tools-tab': { key: 'tools', group: 'System', title: 'Quick Tools', sub: 'Local utilities for encoding, hashing and transforms', icon: '<path d="M14.7 6.3a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.7-7.7z"/><path d="M6 6l3 3M4 9l3-3"/>' }
  };
  var TAB_ORDER = ['dashboard-tab', 'generator-tab', 'geo-tab', 'bc-net-tab', 'bc-img-tab', 'bc-id-tab', 'er-map-tab', 'case-tab', 'ai-tab', 'api-tab', 'user-tab', 'tools-tab'];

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
  var inspectorNodeId = null;
  var mountedTabEl = null;
  var mountedTabParent = null;
  var mountedTabNext = null;
  var contextMenuEl = null;

  function init() {
    canvasWrap = document.querySelector('.nx-canvas-wrap');
    canvas = document.querySelector('.nx-canvas');
    connectionsSvg = document.querySelector('.nx-connections');
    inspector = document.querySelector('.nx-inspector');
    inspectorContent = document.querySelector('.nx-inspector-content');
    inspectorEmpty = document.querySelector('.nx-inspector-empty');
    addBtn = document.querySelector('.nx-add-btn');
    if (addBtn) {
      addBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var rect = canvasWrap.getBoundingClientRect();
        var cx = (rect.width / 2 - panX) / zoom;
        var cy = (rect.height / 2 - panY) / zoom;
        createNodeAt('generator-tab', cx, cy);
      });
    } else {
      console.error('addBtn not found');
    }

    if (!canvasWrap || !canvas || !connectionsSvg || !inspector) return;

    /* Default start nodes: Dork Generator and Cases, blinking so new users
       immediately see where an investigation starts. */
    addNode('generator-tab', 110, 170, { isStart: true });
    addNode('case-tab', 450, 170, { isStart: true });

    renderCanvas();
    setupCanvasEvents();
    setupInspectorEvents();
    setupContextMenu();
    render();
  }

  /* ---------- Palette ---------- */
  function buildPalette() {} // Right-click menu instead

  function addNode(tabId, x, y, opts) {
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
      data: { input: '', output: '' }
    };
    nodes.push(node);
    return node;
  }

  function createNodeAt(tabId, clientX, clientY) {
    var node = addNode(tabId, clientX, clientY);
    if (!node) return;
    selectedNodeId = node.id;
    render();
    openInspector(node.id);
  }

  /* ---------- Canvas render ---------- */
  function renderCanvas() {
    if (!canvas) return;
    var transform = 'translate(' + panX + 'px, ' + panY + 'px) scale(' + zoom + ')';
    canvas.style.transform = transform;
    canvas.style.webkitTransform = transform;
    renderConnections();
    renderNodes();
  }

  function renderNodes() {
    if (!canvas) return;
    var existing = {};
    canvas.querySelectorAll('.nx-node').forEach(function (el) {
      existing[el.getAttribute('data-node-id')] = el;
    });
    nodes.forEach(function (node) {
      var el = existing[node.id];
      if (!el) {
        el = createNodeElement(node);
        canvas.appendChild(el);
      } else {
        updateNodeElement(el, node);
      }
      el.style.left = node.x + 'px';
      el.style.top = node.y + 'px';
      if (node.id === selectedNodeId) el.classList.add('selected');
      else el.classList.remove('selected');
    });
    Object.keys(existing).forEach(function (id) {
      if (!nodes.some(function (n) { return n.id === id; })) {
        existing[id].remove();
      }
    });
  }

  function createNodeElement(node) {
    var info = TABS[node.tab];
    var el = document.createElement('div');
    el.className = 'nx-node' + (node.isStart ? ' nx-node-start' : '');
    el.setAttribute('data-node-id', node.id);
    el.setAttribute('data-tab', node.tab);
    el.innerHTML =
      '<div class="nx-node-header">' +
        '<button type="button" class="nx-node-delete" aria-label="Delete node" title="Delete node">×</button>' +
        '<div class="nx-node-start-badge">Start here</div>' +
        '<div class="nx-node-icon">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + info.icon + '</svg>' +
        '</div>' +
        '<div class="nx-node-meta">' +
          '<div class="nx-node-title">' + info.title + '</div>' +
          '<div class="nx-node-sub">' + info.sub + '</div>' +
        '</div>' +
        '<div class="nx-node-status" id="nx-status-' + node.id + '">' +
          '<div class="nx-node-status-dot" aria-hidden="true"></div>' +
          '<div class="nx-node-status-label">Idle</div>' +
        '</div>' +
      '</div>' +
      '<div class="nx-node-ports">' +
        '<div class="nx-port input" id="nx-port-in-' + node.id + '" data-port="input"></div>' +
        '<div class="nx-port output" id="nx-port-out-' + node.id + '" data-port="output"></div>' +
      '</div>' +
      '<div class="nx-node-body" id="nx-body-' + node.id + '">' +
        '<input type="text" class="nx-node-input" id="nx-input-' + node.id + '" placeholder="Enter input…" value="' + (node.data && node.data.input || '') + '">' +
        '<div class="nx-node-empty">No inputs connected</div>' +
      '</div>' +
      '</div>';
    setupNodeEvents(el, node.id);
    return el;
  }

  function updateNodeElement(el, node) {
    var inputEl = el.querySelector('.nx-node-input');
    if (inputEl && inputEl.value !== (node.data && node.data.input || '')) {
      inputEl.value = node.data.input || '';
    }
  }

  function setupNodeEvents(el, nodeId) {
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node) return;

    var header = el.querySelector('.nx-node-header');
    var deleteBtn = el.querySelector('.nx-node-delete');
    var portIn = el.querySelector('.nx-port.input');
    var portOut = el.querySelector('.nx-port.output');
    var inputEl = el.querySelector('.nx-node-input');

    if (inputEl) {
      inputEl.addEventListener('input', function () {
        if (!node.data) node.data = {};
        node.data.input = inputEl.value;
        syncNode(nodeId);
      });
      inputEl.addEventListener('mousedown', function (e) { e.stopPropagation(); });
    }

    el.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      if (e.target.closest('.nx-port')) return;
      if (e.target.closest('.nx-node-delete')) return;
      selectNode(nodeId);
      startNodeDrag(el, nodeId, e.clientX, e.clientY);
    });

    el.addEventListener('click', function (e) {
      if (e.target.closest('.nx-port')) return;
      if (e.target.closest('.nx-node-delete')) return;
      e.stopPropagation();
      selectNode(nodeId);
      executeNode(nodeId);
    });

    deleteBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      e.preventDefault();
      deleteNode(nodeId);
    });

    [portIn, portOut].forEach(function (port) {
      if (!port) return;
      port.addEventListener('mousedown', function (e) {
        e.stopPropagation();
        e.preventDefault();
        startConnection(port, nodeId, port.getAttribute('data-port'), e.clientX, e.clientY);
      });
    });

    header.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      if (e.target.closest('.nx-port')) return;
      selectNode(nodeId);
      startNodeDrag(el, nodeId, e.clientX, e.clientY);
    });
  }

  function selectNode(nodeId) {
    selectedNodeId = nodeId;
    renderNodes();
    openInspector(nodeId);
  }

  function deselectNode() {
    selectedNodeId = null;
    renderNodes();
    closeInspector();
  }

  function escHtml(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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

  function refreshInspectorValues(node) {
    if (!node || inspectorNodeId !== node.id) return;
    var vIn = node.data && node.data.input != null ? node.data.input : '';
    var vOut = node.data && node.data.output != null ? node.data.output : '';
    var inp = document.getElementById('nx-insp-input-' + node.id);
    if (inp && document.activeElement !== inp && inp.value !== vIn) inp.value = vIn;
    var out = document.getElementById('nx-insp-output-' + node.id);
    if (out && document.activeElement !== out && out.value !== vOut) out.value = vOut;
    var ci = document.getElementById('nx-count-in-' + node.id);
    if (ci) ci.textContent = String(node.inputs.length);
    var co = document.getElementById('nx-count-out-' + node.id);
    if (co) co.textContent = String(node.outputs.length);
  }

  function openInspector(nodeId) {
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node || !inspector || !inspectorContent || !inspectorEmpty) return;
    inspector.classList.remove('hidden');
    inspectorEmpty.style.display = 'none';
    inspectorContent.style.display = 'block';
    if (inspectorNodeId === nodeId && inspectorContent.querySelector('#nx-module-host')) {
      refreshInspectorValues(node);
      return;
    }
    inspectorNodeId = nodeId;
    unmountModuleTab();
    var info = TABS[node.tab];
    var inputVal = escHtml(node.data && node.data.input != null ? node.data.input : '');
    var outputVal = escHtml(node.data && node.data.output != null ? node.data.output : '');
    inspectorContent.innerHTML =
      '<div class="nx-inspector-section">' +
        '<div class="nx-inspector-section-title">Module</div>' +
        '<div class="nx-inspector-field">' +
          '<label class="nx-inspector-field-label">Module</label>' +
          '<div style="font-weight:650;color:var(--nx-text)">' + info.title + '</div>' +
        '</div>' +
        '<div class="nx-inspector-field">' +
          '<label class="nx-inspector-field-label">Group</label>' +
          '<div style="font-size:12px;color:var(--nx-muted)">' + info.group + '</div>' +
        '</div>' +
        '<div class="nx-inspector-field">' +
          '<label class="nx-inspector-field-label">Position</label>' +
          '<div style="font-family:var(--st-mono);font-size:12px;color:var(--nx-muted)">x: ' + Math.round(node.x) + ', y: ' + Math.round(node.y) + '</div>' +
        '</div>' +
        '<div class="nx-inspector-field">' +
          '<label class="nx-inspector-field-label">Input</label>' +
          '<input type="text" class="nx-inspector-field-input" id="nx-insp-input-' + node.id + '" value="' + inputVal + '" placeholder="Enter input…">' +
        '</div>' +
      '</div>' +
      '<div class="nx-inspector-section">' +
        '<div class="nx-inspector-section-title">Output</div>' +
        '<div class="nx-inspector-field">' +
          '<label class="nx-inspector-field-label">Output</label>' +
          '<textarea class="nx-inspector-field-input" id="nx-insp-output-' + node.id + '" rows="4" placeholder="Set output to send to connected nodes…">' + outputVal + '</textarea>' +
        '</div>' +
      '</div>' +
      '<div class="nx-inspector-section">' +
        '<div class="nx-inspector-section-title">Module functions</div>' +
        '<div class="nx-module-host" id="nx-module-host"></div>' +
      '</div>' +
      '<div class="nx-inspector-section">' +
        '<div class="nx-inspector-section-title">Connections</div>' +
        '<div class="nx-inspector-field">' +
          '<label class="nx-inspector-field-label">Incoming</label>' +
          '<div id="nx-count-in-' + node.id + '" style="font-size:12px;color:var(--nx-muted)">' + node.inputs.length + '</div>' +
        '</div>' +
        '<div class="nx-inspector-field">' +
          '<label class="nx-inspector-field-label">Outgoing</label>' +
          '<div id="nx-count-out-' + node.id + '" style="font-size:12px;color:var(--nx-muted)">' + node.outputs.length + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="nx-inspector-section">' +
        '<div class="nx-inspector-section-title">Actions</div>' +
        '<button class="nx-btn nx-btn-sm" id="nx-btn-execute-' + node.id + '">Execute module</button>' +
        '<button class="nx-btn nx-btn-sm nx-btn-outline" id="nx-btn-sendcase-' + node.id + '">Send to case</button>' +
        '<button class="nx-btn nx-btn-sm nx-btn-outline" id="nx-btn-delete-' + node.id + '">Delete node</button>' +
      '</div>';
    document.getElementById('nx-btn-execute-' + node.id).addEventListener('click', function (e) {
      e.stopPropagation();
      executeNode(nodeId);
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
    var inspInput = document.getElementById('nx-insp-input-' + node.id);
    if (inspInput) {
      inspInput.addEventListener('input', function () {
        if (!node.data) node.data = {};
        node.data.input = inspInput.value;
        var nodeInputEl = document.getElementById('nx-input-' + node.id);
        if (nodeInputEl) nodeInputEl.value = inspInput.value;
        syncNode(nodeId);
      });
    }
    var inspOutput = document.getElementById('nx-insp-output-' + node.id);
    if (inspOutput) {
      inspOutput.addEventListener('input', function () {
        if (!node.data) node.data = {};
        node.data.output = inspOutput.value;
        syncNode(nodeId);
      });
    }
    var host = document.getElementById('nx-module-host');
    if (host) {
      mountModuleTab(node.tab, host);
      var syncFromModule = function (e) {
        var t = e.target;
        if (!t || !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
        if (t.type === 'checkbox' || t.type === 'radio' || t.type === 'file') return;
        if (!node.data) node.data = {};
        node.data.input = t.value;
        var nInput = document.getElementById('nx-input-' + node.id);
        if (nInput && nInput.value !== t.value) nInput.value = t.value;
        var iInput = document.getElementById('nx-insp-input-' + node.id);
        if (iInput && iInput.value !== t.value) iInput.value = t.value;
        syncNode(node.id);
      };
      host.addEventListener('input', syncFromModule);
      host.addEventListener('change', syncFromModule);
    }
  }

  function closeInspector() {
    if (!inspector || !inspectorContent || !inspectorEmpty) return;
    unmountModuleTab();
    inspectorNodeId = null;
    inspector.classList.add('hidden');
    inspectorContent.style.display = 'none';
    inspectorEmpty.style.display = 'flex';
  }

  function setupInspectorEvents() {
    if (!inspector) return;
    var closeBtn = inspector.querySelector('.nx-inspector-close');
    if (closeBtn) closeBtn.addEventListener('click', function () { deselectNode(); });
  }

  /* ---------- Node drag ---------- */
  function startNodeDrag(el, nodeId, clientX, clientY) {
    isDraggingNode = true;
    dragNodeId = nodeId;
    dragStart.x = clientX;
    dragStart.y = clientY;
    dragStart.canvasX = panX;
    dragStart.canvasY = panY;
    window.addEventListener('mousemove', onNodeDragMove);
    window.addEventListener('mouseup', onNodeDragEnd);
  }

  function onNodeDragMove(e) {
    if (!isDraggingNode || dragNodeId === null) return;
    var dx = e.clientX - dragStart.x;
    var dy = e.clientY - dragStart.y;
    var node = nodes.find(function (n) { return n.id === dragNodeId; });
    if (node) {
      node.x += dx / zoom;
      node.y += dy / zoom;
      dragStart.x = e.clientX;
      dragStart.y = e.clientY;
      render();
    }
  }

  function onNodeDragEnd() {
    isDraggingNode = false;
    dragNodeId = null;
    window.removeEventListener('mousemove', onNodeDragMove);
    window.removeEventListener('mouseup', onNodeDragEnd);
  }

  /* ---------- Canvas pan ---------- */
  function setupCanvasEvents() {
    canvasWrap.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      if (e.target.closest('.nx-node, .nx-port')) return;
      isPanning = true;
      dragStart.x = e.clientX;
      dragStart.y = e.clientY;
      dragStart.canvasX = panX;
      dragStart.canvasY = panY;
      canvasWrap.classList.add('nx-panning');
      window.addEventListener('mousemove', onCanvasPanMove);
      window.addEventListener('mouseup', onCanvasPanEnd);
    });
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

  /* ---------- Connections ---------- */
  function startConnection(port, nodeId, portType, clientX, clientY) {
    drawingConnection = true;
    drawFrom = { nodeId: nodeId, port: portType };
    hoveredPort = null;
    render();
    window.addEventListener('mousemove', onDrawMove);
    window.addEventListener('mouseup', onDrawEnd);
    function onDrawMove(ev) {
      hoveredPort = null;
      var rect = canvasWrap.getBoundingClientRect();
      var wx = (ev.clientX - rect.left - panX) / zoom;
      var wy = (ev.clientY - rect.top - panY) / zoom;
      drawConnectionLine(drawFrom.nodeId, drawFrom.port, wx, wy);
      nodes.forEach(function (n) {
        if (n.id === drawFrom.nodeId) return;
        var inEl = document.getElementById('nx-port-in-' + n.id);
        var outEl = document.getElementById('nx-port-out-' + n.id);
        [inEl, outEl].forEach(function (el) {
          if (!el) return;
          var br = el.getBoundingClientRect();
          if (ev.clientX >= br.left && ev.clientX <= br.right &&
              ev.clientY >= br.top && ev.clientY <= br.bottom) {
            hoveredPort = { nodeId: n.id, port: el.getAttribute('data-port'), type: el.getAttribute('data-port') };
          }
        });
      });
      render();
    }
    function onDrawEnd(ev) {
      window.removeEventListener('mousemove', onDrawMove);
      window.removeEventListener('mouseup', onDrawEnd);
      if (hoveredPort && hoveredPort.nodeId !== drawFrom.nodeId &&
          ((drawFrom.port === 'output' && hoveredPort.port === 'input') ||
           (drawFrom.port === 'input' && hoveredPort.port === 'output'))) {
        addConnection(drawFrom.nodeId, drawFrom.port, hoveredPort.nodeId, hoveredPort.port);
      }
      drawingConnection = false;
      drawFrom = null;
      hoveredPort = null;
      render();
    }
  }

  function portElId(type, nodeId) {
    return 'nx-port-' + (type === 'output' ? 'out' : 'in') + '-' + nodeId;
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
  }

  function renderConnections() {
    if (!connectionsSvg) return;
    connectionsSvg.innerHTML = '';
    connections.forEach(function (conn) {
      var fromNode = nodes.find(function (n) { return n.id === conn.fromNode; });
      var toNode = nodes.find(function (n) { return n.id === conn.toNode; });
      if (!fromNode || !toNode) return;
      var fromPortEl = document.getElementById(portElId(conn.fromPort, fromNode.id));
      var toPortEl = document.getElementById(portElId(conn.toPort, toNode.id));
      if (!fromPortEl || !toPortEl) return;
      var cr = canvasWrap.getBoundingClientRect();
      var sx = (fromPortEl.getBoundingClientRect().left + fromPortEl.offsetWidth / 2 - cr.left - panX) / zoom;
      var sy = (fromPortEl.getBoundingClientRect().top + fromPortEl.offsetHeight / 2 - cr.top - panY) / zoom;
      var tx = (toPortEl.getBoundingClientRect().left + toPortEl.offsetWidth / 2 - cr.left - panX) / zoom;
      var ty = (toPortEl.getBoundingClientRect().top + toPortEl.offsetHeight / 2 - cr.top - panY) / zoom;
      var cp1x = sx + 120, cp1y = sy;
      var cp2x = tx - 120, cp2y = ty;
      var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('class', 'nx-connection connected');
      path.setAttribute('d', 'M ' + sx + ' ' + sy + ' C ' + cp1x + ' ' + sy + ' ' + cp2x + ' ' + ty + ' ' + tx + ' ' + ty);
      connectionsSvg.appendChild(path);
      var angle = Math.atan2(ty - sy, tx - sx);
      var arrowSize = 6;
      var ax = tx - arrowSize * Math.cos(angle);
      var ay = ty - arrowSize * Math.sin(angle);
      var arrow = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      arrow.setAttribute('class', 'nx-connection-arrow');
      arrow.setAttribute('d', 'M ' + (ax - arrowSize/2) + ' ' + (ay - arrowSize/3) + ' L ' + ax + ' ' + ay + ' L ' + (ax - arrowSize/2) + ' ' + (ay + arrowSize/3) + ' Z');
      connectionsSvg.appendChild(arrow);
    });
    if (drawingConnection && drawFrom) {
      drawConnectionLine(drawFrom.nodeId, drawFrom.port, 0, 0);
    }
  }

  function addConnection(fromNodeId, fromPort, toNodeId, toPort) {
    var exists = connections.some(function (c) {
      return c.fromNode === fromNodeId && c.fromPort === fromPort &&
             c.toNode === toNodeId && c.toPort === toPort;
    });
    if (exists) return;
    connections.push({ id: 'conn-' + (nextConnId++), fromNode: fromNodeId, fromPort: fromPort, toNode: toNodeId, toPort: toPort });
    var fromNode = nodes.find(function (n) { return n.id === fromNodeId; });
    var toNode = nodes.find(function (n) { return n.id === toNodeId; });
    if (fromPort === 'output') {
      fromNode.outputs.push({ port: fromPort, to: toNodeId });
      toNode.inputs.push({ port: toPort, from: fromNodeId });
    } else {
      fromNode.inputs.push({ port: fromPort, to: toNodeId });
      toNode.outputs.push({ port: toPort, from: fromNodeId });
    }
    render();
  }

  function deleteNode(nodeId) {
    nodes = nodes.filter(function (n) { return n.id !== nodeId; });
    connections = connections.filter(function (c) { return c.fromNode !== nodeId && c.toNode !== nodeId; });
    if (selectedNodeId === nodeId) deselectNode();
    render();
  }

  function deleteConnection(connId) {
    var conn = connections.find(function (c) { return c.id === connId; });
    if (!conn) return;
    var fromNode = nodes.find(function (n) { return n.id === conn.fromNode; });
    var toNode = nodes.find(function (n) { return n.id === conn.toNode; });
    if (fromNode) {
      fromNode.outputs = fromNode.outputs.filter(function (o) { return o.to !== conn.toNode; });
      fromNode.inputs = fromNode.inputs.filter(function (i) { return i.to !== conn.toNode; });
    }
    if (toNode) {
      toNode.inputs = toNode.inputs.filter(function (i) { return i.from !== conn.fromNode; });
      toNode.outputs = toNode.outputs.filter(function (o) { return o.from !== conn.fromNode; });
    }
    connections = connections.filter(function (c) { return c.id !== connId; });
    render();
  }

  function render() {
    renderCanvas();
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
  function executeNode(nodeId) {
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node) return;
    var statusEl = document.getElementById('nx-status-' + nodeId);
    var statusDot = statusEl ? statusEl.querySelector('.nx-node-status-dot') : null;
    var statusLabel = statusEl ? statusEl.querySelector('.nx-node-status-label') : null;
    if (statusDot) statusDot.style.background = '#fbbf24';
    if (statusLabel) statusLabel.textContent = 'Running…';

    /* Collect input from all connected upstream nodes */
    var inputs = {};
    node.inputs.forEach(function (inp) {
      var src = nodes.find(function (n) { return n.id === inp.from; });
      if (src && src.data && src.data.output !== undefined) {
        inputs[inp.port || 'input'] = src.data.output;
      }
    });
    if (node.data && node.data.input) {
      inputs.manual = node.data.input;
    }
    node.data.inputs = inputs;
    node.data.lastRun = new Date().toISOString();

    /* Trigger legacy tab switch to execute the module */
    var li = document.querySelector('#tab-list > li[onclick*="' + node.tab + "']");
    if (li && typeof window.odSwitchTab === 'function') {
      li.click();
      setTimeout(function () {
        if (statusDot) statusDot.style.background = '#4ade80';
        if (statusLabel) statusLabel.textContent = 'Complete';
        if (inspectorNodeId === nodeId) refreshInspectorValues(node);
        syncNode(nodeId);
      }, 400);
    } else {
      setTimeout(function () {
        if (statusDot) statusDot.style.background = '#4ade80';
        if (statusLabel) statusLabel.textContent = 'Complete';
        if (inspectorNodeId === nodeId) refreshInspectorValues(node);
        syncNode(nodeId);
      }, 400);
    }
  }

  /* ---------- Sync node data through connections (realtime, recursive) ---------- */
  function syncNode(nodeId, visited) {
    visited = visited || {};
    if (visited[nodeId]) return;
    visited[nodeId] = true;
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node) return;
    var value = node.data && node.data.output != null ? node.data.output : '';

    node.outputs.forEach(function (out) {
      var target = nodes.find(function (n) { return n.id === out.to; });
      if (!target) return;
      var targetInput = target.inputs.find(function (inp) { return inp.from === nodeId; });
      if (targetInput) targetInput.value = value;
      if (!target.data) target.data = {};
      target.data.input = value;
      var nodeInputEl = document.getElementById('nx-input-' + target.id);
      if (nodeInputEl && nodeInputEl.value !== value) nodeInputEl.value = value;
      if (inspectorNodeId === target.id) refreshInspectorValues(target);
      syncNode(target.id, visited);
    });

    if (inspectorNodeId === nodeId) refreshInspectorValues(node);
    renderNodes();
  }

  /* ---------- Send output to a case ---------- */
  function sendNodeToCase(nodeId) {
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node || !node.data || node.data.output == null) return;
    var out = node.data.output;
    var text = typeof out === 'string' ? out : JSON.stringify(out, null, 2);
    if (typeof window.odCaseSendLast === 'function') {
      try { window.odCaseSendLast(text); } catch (e) { }
    }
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

  /* ---------- Context menu: add any of the 12 modules ---------- */
  function hideContextMenu() {
    if (contextMenuEl && contextMenuEl.parentNode) contextMenuEl.parentNode.removeChild(contextMenuEl);
    contextMenuEl = null;
  }

  function showContextMenu(clientX, clientY) {
    hideContextMenu();
    contextMenuEl = document.createElement('div');
    contextMenuEl.className = 'nx-context-menu';
    var html = '<div class="nx-context-menu-title">Add module</div>';
    TAB_ORDER.forEach(function (tabId) {
      var info = TABS[tabId];
      html += '<button type="button" class="nx-context-menu-item" data-tab-id="' + tabId + '">' +
        '<span class="nx-context-menu-name">' + info.title + '</span>' +
        '<span class="nx-context-menu-group">' + info.group + '</span></button>';
    });
    contextMenuEl.innerHTML = html;
    document.body.appendChild(contextMenuEl);
    var rect = contextMenuEl.getBoundingClientRect();
    var x = Math.min(clientX, window.innerWidth - rect.width - 10);
    var y = Math.min(clientY, window.innerHeight - rect.height - 10);
    contextMenuEl.style.left = Math.max(10, x) + 'px';
    contextMenuEl.style.top = Math.max(10, y) + 'px';
    contextMenuEl.addEventListener('click', function (e) {
      var btn = e.target.closest('.nx-context-menu-item');
      if (!btn) return;
      var tabId = btn.getAttribute('data-tab-id');
      var cr = canvasWrap.getBoundingClientRect();
      var wx = (clientX - cr.left - panX) / zoom;
      var wy = (clientY - cr.top - panY) / zoom;
      hideContextMenu();
      createNodeAt(tabId, wx, wy);
    });
  }

  function setupContextMenu() {
    canvasWrap.addEventListener('contextmenu', function (e) {
      if (e.target.closest('.nx-node, .nx-inspector')) return;
      e.preventDefault();
      showContextMenu(e.clientX, e.clientY);
    });
    document.addEventListener('mousedown', function (e) {
      if (contextMenuEl && !contextMenuEl.contains(e.target)) hideContextMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') hideContextMenu();
    });
  }

  /* ---------- Background click deselect ---------- */
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.nx-node') && !e.target.closest('.nx-inspector') && !e.target.closest('.nx-add-btn')) {
      deselectNode();
    }
  }, true);

  /* ---------- Init ---------- */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
