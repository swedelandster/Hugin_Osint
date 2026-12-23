/* ===== v9.681: plugin/extension system - custom engines and tools without editing Hugin.html ===== */
(function () {
  'use strict';
  var STORE = 'hugin_plugins_v1';
  var MAX_PLUGINS = 50;
  var MAX_JSON = 200 * 1024;
  var plugins = [];
  /* v9.697: extensions to the snippet API - events, storage and auto-cleanup */
  var codeEvents = {};
  function emitCodeEvent(name, detail) {
    var key = String(name || '');
    var hs = codeEvents[key];
    if (!hs || !hs.length) return;
    hs.slice().forEach(function (h) { try { h.fn(detail); } catch (e) { try { console.warn('[plugin event ' + key + ']', e); } catch (e2) {} } });
  }
  window.odPluginEmit = emitCodeEvent;
  function pluginStoreKey(id, key) { return 'hugin_plugin_data_v1:' + id + ':' + String(key == null ? '' : key); }
  function pluginStoreClear(id) { try { var pre = pluginStoreKey(id, ''); for (var i = localStorage.length - 1; i >= 0; i--) { var k = localStorage.key(i); if (k && k.indexOf(pre) === 0) localStorage.removeItem(k); } } catch (e) {} }

  function $(id) { return document.getElementById(id); }
  function isObj(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
  function cleanStr(v, max) { return String(v == null ? '' : v).trim().slice(0, max); }
  function val(id) { var e = $(id); return e ? String(e.value == null ? '' : e.value).trim() : ''; }
  function status(id, msg) { var e = $(id); if (e) e.textContent = msg || ''; }
  function toast(m, k) { if (typeof window.odToast === 'function') { try { window.odToast(m, k || 'success'); } catch (e) {} } }
  function findPlugin(id) {
    for (var i = 0; i < plugins.length; i++) if (plugins[i].id === id) return plugins[i];
    return null;
  }
  function makeId() {
    var id;
    do { id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
    while (findPlugin(id));
    return id;
  }

  function validateHeaders(raw) {
    if (raw == null || raw === '') return { ok: true, value: {} };
    if (typeof raw === 'string') {
      if (!raw.trim()) return { ok: true, value: {} };
      try { raw = JSON.parse(raw); } catch (e) { return { ok: false, error: 'Headers must be a valid JSON object' }; }
    }
    if (!isObj(raw)) return { ok: false, error: 'Headers must be a JSON object' };
    var keys = Object.keys(raw);
    if (keys.length > 20) return { ok: false, error: 'Too many headers (max 20)' };
    var out = {};
    for (var i = 0; i < keys.length; i++) {
      var k = String(keys[i] || '').trim(), v = String(raw[keys[i]] == null ? '' : raw[keys[i]]);
      if (!/^[A-Za-z0-9-]+$/.test(k)) return { ok: false, error: 'Invalid header name: ' + k };
      if (/[\r\n]/.test(v) || v.length > 500) return { ok: false, error: 'Invalid value for header ' + k };
      out[k] = v;
    }
    return { ok: true, value: out };
  }

  function validateTemplate(url, requirePlaceholder) {
    var u = cleanStr(url, 2000);
    if (!u) return { ok: false, error: 'URL template is required' };
    if (!/^https?:\/\//i.test(u)) return { ok: false, error: 'URL template must start with http:// or https://' };
    if (/[\r\n\s]/.test(u)) return { ok: false, error: 'URL template must not contain spaces or line breaks' };
    if (requirePlaceholder && !/\{(query|query_raw|query_encoded|input|input_raw|input_encoded|input_json|domain)\}/i.test(u)) {
      return { ok: false, error: 'URL template needs a placeholder such as {query} or {input}' };
    }
    try {
      var test = u.replace(/\{[a-z_]+\}/gi, 'test');
      var parsed = new URL(test);
      if (!/^https?:$/.test(parsed.protocol)) throw new Error('protocol');
    } catch (e) { return { ok: false, error: 'URL template is not a valid http(s) URL' }; }
    return { ok: true, value: u };
  }

  var CODE_TARGETS = ['all', 'generator-tab', 'geo-tab', 'bc-net-tab', 'bc-img-tab', 'bc-id-tab', 'er-map-tab', 'case-tab', 'ai-tab', 'api-tab', 'user-tab', 'tools-tab', 'dashboard-tab'];
  var CODE_TRIGGERS = ['open', 'load', 'manual'];
  function validatePlugin(obj) {
    if (!isObj(obj)) return { ok: false, error: 'Plugin must be a JSON object' };
    var type = String(obj.type || '').toLowerCase();
    if (type !== 'engine' && type !== 'tool' && type !== 'code') return { ok: false, error: 'Plugin type must be "engine", "tool" or "code"' };
    var name = cleanStr(obj.name, 80);
    if (!name) return { ok: false, error: 'Plugin name is required' };
    var id = obj.id ? String(obj.id).trim().toLowerCase() : '';
    if (!id) id = makeId();
    if (!/^[a-z0-9][a-z0-9_-]{1,39}$/.test(id)) return { ok: false, error: 'Plugin id must be 2-40 characters: lowercase letters, digits, - or _' };
    if (type === 'code') {
      var target = String(obj.target || obj.module || 'all');
      if (CODE_TARGETS.indexOf(target) === -1) return { ok: false, error: 'Unknown target module: ' + target };
      var trigger = String(obj.trigger || 'open').toLowerCase();
      if (CODE_TRIGGERS.indexOf(trigger) === -1) return { ok: false, error: 'Trigger must be "open", "load" or "manual"' };
      var code = typeof obj.code === 'string' ? obj.code : '';
      var css = typeof obj.css === 'string' ? obj.css : '';
      if (!code.trim() && !css.trim()) return { ok: false, error: 'Add some JavaScript or CSS code' };
      if (code.length > 20000) return { ok: false, error: 'Code is too long (max 20 KB)' };
      if (css.length > 10000) return { ok: false, error: 'CSS is too long (max 10 KB)' };
      return { ok: true, plugin: { id: id, type: 'code', name: name, description: cleanStr(obj.description || obj.desc, 300), url: '', enabled: obj.enabled !== false, target: target, trigger: trigger, code: code, css: css } };
    }
    var tpl = validateTemplate(obj.url, type === 'engine');
    if (!tpl.ok) return tpl;
    var p = { id: id, type: type, name: name, description: cleanStr(obj.description || obj.desc, 300), url: tpl.value, enabled: obj.enabled !== false };
    if (type === 'tool') {
      var action = String(obj.action || 'open').toLowerCase();
      if (action !== 'open' && action !== 'fetch') return { ok: false, error: 'Tool action must be "open" or "fetch"' };
      var method = String(obj.method || 'GET').toUpperCase();
      if (['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].indexOf(method) === -1) return { ok: false, error: 'Tool method must be GET, POST, PUT, PATCH or DELETE' };
      p.action = action;
      p.method = action === 'open' ? 'GET' : method;
      p.inputLabel = cleanStr(obj.inputLabel || obj.input || '', 80);
      var h = validateHeaders(obj.headers);
      if (!h.ok) return h;
      p.headers = h.value;
      p.body = cleanStr(obj.body, 4000);
    }
    return { ok: true, plugin: p };
  }

  function replaceTpl(tpl, rawValue) {
    var value = String(rawValue == null ? '' : rawValue);
    var enc = encodeURIComponent(value);
    var domain = '';
    try {
      if (typeof window.domainFromDork === 'function') domain = window.domainFromDork(value) || '';
      if (!domain) {
        var m = value.match(/(?:https?:\/\/)?([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+)/i);
        domain = m ? m[1] : '';
      }
    } catch (e) { domain = ''; }
    var domEnc = encodeURIComponent(domain);
    var jsonEsc = JSON.stringify(value).slice(1, -1);
    return String(tpl || '')
      .replace(/\{query_encoded\}/gi, enc)
      .replace(/\{query\}/gi, enc)
      .replace(/\{input_encoded\}/gi, enc)
      .replace(/\{input\}/gi, enc)
      .replace(/\{query_raw\}/gi, value)
      .replace(/\{input_raw\}/gi, value)
      .replace(/\{input_json\}/gi, jsonEsc)
      .replace(/\{domain\}/gi, domEnc);
  }

  function pluginEngineUrl(engineId, query) {
    var eid = String(engineId || '');
    if (eid.indexOf('plg_') !== 0) return '';
    var p = findPlugin(eid.slice(4));
    if (!p || p.type !== 'engine' || p.enabled === false) return '';
    var url = replaceTpl(p.url, query);
    return /^https?:\/\//i.test(url) ? url : '';
  }

  function pluginEngineLabels() {
    var out = {};
    plugins.forEach(function (p) { if (p.type === 'engine' && p.enabled !== false) out['plg_' + p.id] = p.name; });
    return out;
  }

  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(plugins)); return true; }
    catch (e) { return false; }
  }

  function load() {
    plugins = [];
    try {
      var raw = localStorage.getItem(STORE);
      var arr = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(arr)) arr = [];
      arr.slice(0, MAX_PLUGINS).forEach(function (p) {
        var r = validatePlugin(p);
        if (r.ok) plugins.push(r.plugin);
      });
    } catch (e) { plugins = []; }
  }

  function renderEnginePlugins() {
    var list = $('search-engine-list');
    if (!list) return;
    if (list.getAttribute('data-od-grouped') !== '1') { setTimeout(renderEnginePlugins, 30); return; }
    var selectedBefore = {};
    list.querySelectorAll('.engine-btn[data-engine^="plg_"]').forEach(function (b) {
      if (b.classList.contains('selected') || b.getAttribute('aria-pressed') === 'true') selectedBefore[b.getAttribute('data-engine')] = true;
    });
    try {
      if (typeof selectedSearchEngines !== 'undefined' && selectedSearchEngines && typeof selectedSearchEngines.forEach === 'function') {
        var enabled = {};
        plugins.forEach(function (p) { if (p.type === 'engine' && p.enabled !== false) enabled['plg_' + p.id] = 1; });
        Array.from(selectedSearchEngines).forEach(function (eid) {
          if (eid.indexOf('plg_') === 0 && !enabled[eid]) selectedSearchEngines.delete(eid);
        });
      }
    } catch (e) {}
    list.querySelectorAll('.od-eng-cat[data-od-cat="plugins"]').forEach(function (g) { g.remove(); });
    list.querySelectorAll('.engine-btn[data-engine^="plg_"]').forEach(function (b) { b.remove(); });
    var engines = plugins.filter(function (p) { return p.type === 'engine' && p.enabled !== false; });
    if (engines.length) {
      var d = document.createElement('details');
      d.className = 'od-eng-cat od-eng-cat-plugins';
      d.setAttribute('data-od-cat', 'plugins');
      d.style.setProperty('--cat', '#f472b6');
      d.open = true;
      var sm = document.createElement('summary');
      sm.innerHTML = '<i class="od-eng-dot"></i><span class="od-eng-lbl">Plugins</span><span class="od-eng-n">' + engines.length + '</span>';
      var grid = document.createElement('div');
      grid.className = 'od-eng-grid';
      engines.forEach(function (p) {
        var eid = 'plg_' + p.id;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'engine-btn cat-plugins';
        b.setAttribute('data-engine', eid);
        b.setAttribute('aria-pressed', 'false');
        var icon = document.createElement('span');
        icon.className = 'eng-ic';
        icon.setAttribute('aria-hidden', 'true');
        icon.style.display = 'inline-block';
        icon.textContent = p.icon || '◆';
        var label = document.createElement('span');
        label.textContent = p.name;
        b.appendChild(icon);
        b.appendChild(label);
        if (selectedBefore[eid]) { b.classList.add('selected'); b.setAttribute('aria-pressed', 'true'); }
        b.addEventListener('click', function () {
          var fn = window.toggleEngine || (typeof toggleEngine === 'function' ? toggleEngine : null);
          if (typeof fn === 'function') fn(eid, b);
        });
        grid.appendChild(b);
      });
      d.appendChild(sm);
      d.appendChild(grid);
      list.appendChild(d);
    }
    try { if (typeof window.odEngSyncGroups === 'function') window.odEngSyncGroups(); } catch (e) {}
    try { if (typeof window.updateEngineSelectionStatus === 'function') window.updateEngineSelectionStatus(); } catch (e) {}
  }

  function renderInstalled() {
    var box = $('od-plugin-installed');
    if (!box) return;
    box.innerHTML = '';
    if (!plugins.length) {
      var empty = document.createElement('p');
      empty.className = 'small-muted';
      empty.textContent = 'No plugins installed yet.';
      box.appendChild(empty);
      return;
    }
    plugins.forEach(function (p) {
      var row = document.createElement('div');
      row.className = 'od-plugin-row';
      row.setAttribute('data-plugin-id', p.id);
      var head = document.createElement('div');
      head.className = 'od-plugin-row-head';
      var nm = document.createElement('strong'); nm.textContent = p.name;
      var badge = document.createElement('span');
      badge.className = 'od-plugin-badge' + (p.type === 'tool' ? ' tool' : '') + (p.enabled === false ? ' off' : '');
      badge.textContent = (p.type === 'engine' ? 'Engine' : 'Tool') + (p.enabled === false ? ' · disabled' : '');
      var idc = document.createElement('code'); idc.textContent = p.id;
      head.appendChild(nm); head.appendChild(badge); head.appendChild(idc);
      row.appendChild(head);
      if (p.description) {
        var desc = document.createElement('div');
        desc.className = 'od-plugin-row-desc';
        desc.textContent = p.description;
        row.appendChild(desc);
      }
      var code = document.createElement('code'); code.textContent = p.url; row.appendChild(code);
      var act = document.createElement('div');
      act.className = 'od-plugin-row-actions';
      var tg = document.createElement('button');
      tg.type = 'button'; tg.className = 'btn btn-secondary btn-sm';
      tg.setAttribute('data-plugin-toggle', p.id);
      tg.textContent = p.enabled === false ? 'Enable' : 'Disable';
      tg.addEventListener('click', function () { togglePlugin(p.id); });
      var del = document.createElement('button');
      del.type = 'button'; del.className = 'btn btn-secondary btn-sm';
      del.setAttribute('data-plugin-delete', p.id);
      del.textContent = 'Delete';
      del.addEventListener('click', function () { deletePlugin(p.id); });
      act.appendChild(tg); act.appendChild(del);
      row.appendChild(act);
      box.appendChild(row);
    });
  }

  function renderTools() {
    var box = $('od-plugin-tools');
    if (!box) return;
    box.innerHTML = '';
    var tools = plugins.filter(function (p) { return p.type === 'tool' && p.enabled !== false; });
    if (!tools.length) {
      var empty = document.createElement('p');
      empty.className = 'small-muted';
      empty.textContent = 'No custom tools yet.';
      box.appendChild(empty);
      return;
    }
    tools.forEach(function (p) {
      var row = document.createElement('div');
      row.className = 'od-plugin-tool-row';
      row.setAttribute('data-plugin-tool-row', p.id);
      var h = document.createElement('h5'); h.textContent = p.name;
      row.appendChild(h);
      if (p.description) {
        var desc = document.createElement('div');
        desc.className = 'od-plugin-row-desc';
        desc.textContent = p.description;
        row.appendChild(desc);
      }
      var wrap = document.createElement('div');
      wrap.className = 'od-plugin-tool-input';
      var inpId = 'od-plugin-tool-in-' + p.id;
      var lab = document.createElement('label');
      lab.setAttribute('for', inpId);
      lab.textContent = p.inputLabel || 'Input';
      lab.style.margin = '0';
      var inp = document.createElement('input');
      inp.type = 'text';
      inp.id = inpId;
      inp.placeholder = p.inputLabel || 'Enter input…';
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'btn btn-success btn-sm';
      btn.setAttribute('data-plugin-run', p.id);
      btn.textContent = 'Run ' + p.name;
      btn.addEventListener('click', function () { runTool(p.id); });
      wrap.appendChild(lab); wrap.appendChild(inp); wrap.appendChild(btn);
      row.appendChild(wrap);
      var out = document.createElement('pre');
      out.className = 'od-plugin-output';
      out.id = 'od-plugin-tool-out-' + p.id;
      out.hidden = true;
      row.appendChild(out);
      box.appendChild(row);
    });
  }

  function renderCode() {
    var box = $('od-plugin-code-list');
    if (!box) return;
    box.innerHTML = '';
    var codes = plugins.filter(function (p) { return p.type === 'code'; });
    if (!codes.length) {
      var empty = document.createElement('p');
      empty.className = 'small-muted';
      empty.textContent = 'No code snippets yet.';
      box.appendChild(empty);
      return;
    }
    codes.forEach(function (p) {
      var row = document.createElement('div');
      row.className = 'od-plugin-code-row';
      row.setAttribute('data-plugin-code-row', p.id);
      var head = document.createElement('div');
      head.className = 'od-plugin-row-head';
      var nm = document.createElement('strong'); nm.textContent = p.name;
      var badge = document.createElement('span');
      badge.className = 'od-plugin-badge code' + (p.enabled === false ? ' off' : '');
      badge.textContent = (p.target === 'all' ? 'All modules' : p.target) + ' · ' + p.trigger + (p.enabled === false ? ' · disabled' : '');
      head.appendChild(nm); head.appendChild(badge);
      row.appendChild(head);
      if (p.description) {
        var desc = document.createElement('div');
        desc.className = 'od-plugin-row-desc';
        desc.textContent = p.description;
        row.appendChild(desc);
      }
      if (p.code && p.code.trim()) {
        var pre = document.createElement('pre');
        pre.className = 'od-plugin-code-preview';
        pre.textContent = p.code.length > 260 ? p.code.slice(0, 260) + '…' : p.code;
        row.appendChild(pre);
      }
      if (p.css && p.css.trim()) {
        var preC = document.createElement('pre');
        preC.className = 'od-plugin-code-preview';
        preC.textContent = p.css.length > 160 ? p.css.slice(0, 160) + '…' : p.css;
        row.appendChild(preC);
      }
      var err = $('od-plugin-code-err-' + p.id);
      var act = document.createElement('div');
      act.className = 'od-plugin-row-actions';
      var run = document.createElement('button');
      run.type = 'button'; run.className = 'btn btn-secondary btn-sm';
      run.setAttribute('data-plugin-code-run', p.id);
      run.textContent = 'Run now';
      run.disabled = p.enabled === false;
      run.addEventListener('click', function () { runCode(findPlugin(p.id), true); });
      var tg = document.createElement('button');
      tg.type = 'button'; tg.className = 'btn btn-secondary btn-sm';
      tg.setAttribute('data-plugin-toggle', p.id);
      tg.textContent = p.enabled === false ? 'Enable' : 'Disable';
      tg.addEventListener('click', function () { togglePlugin(p.id); });
      var del = document.createElement('button');
      del.type = 'button'; del.className = 'btn btn-secondary btn-sm';
      del.setAttribute('data-plugin-delete', p.id);
      del.textContent = 'Delete';
      del.addEventListener('click', function () { deletePlugin(p.id); });
      act.appendChild(run); act.appendChild(tg); act.appendChild(del);
      row.appendChild(act);
      if (err) { var e2 = document.createElement('div'); e2.className = 'od-plugin-code-error'; e2.id = 'od-plugin-code-err-' + p.id; e2.textContent = err.textContent; row.appendChild(e2); }
      box.appendChild(row);
    });
  }

  var codeRuntime = {};
  function cleanupCode(id) {
    var rt = codeRuntime[id];
    if (!rt) return;
    try { rt.cleanups.forEach(function (fn) { try { fn(); } catch (e) {} }); } catch (e) {}
    try { (rt.timers || []).forEach(function (t) { try { clearInterval(t); clearTimeout(t); } catch (e) {} }); } catch (e) {}
    try { (rt.extraStyles || []).forEach(function (st) { try { if (st && st.parentNode) st.parentNode.removeChild(st); } catch (e) {} }); } catch (e) {}
    try {
      (rt.listeners || []).forEach(function (l) {
        var arr = codeEvents[l.key] || [];
        for (var i = arr.length - 1; i >= 0; i--) if (arr[i].fn === l.fn) arr.splice(i, 1);
      });
    } catch (e) {}
    try { if (rt.styleEl && rt.styleEl.parentNode) rt.styleEl.parentNode.removeChild(rt.styleEl); } catch (e) {}
    delete codeRuntime[id];
  }
  function cleanupAllCode() {
    Object.keys(codeRuntime).forEach(cleanupCode);
  }
  function moduleEl(p) {
    return p.target === 'all' ? document.body : document.getElementById(p.target);
  }
  function isModuleOpen(p) {
    if (p.target === 'all') return true;
    var el = document.getElementById(p.target);
    return !!(el && (el.classList.contains('active') || el.classList.contains('od-tab-active')));
  }
  function setCodeError(id, msg) {
    var el = $('od-plugin-code-err-' + id);
    if (!el) {
      var row = document.querySelector('[data-plugin-code-row="' + id + '"]');
      if (row) { el = document.createElement('div'); el.className = 'od-plugin-code-error'; el.id = 'od-plugin-code-err-' + id; row.appendChild(el); }
    }
    if (el) el.textContent = msg || '';
  }
  function runCode(p, manual) {
    if (!p || p.type !== 'code' || p.enabled === false) return { ok: false, error: 'disabled' };
    if (!manual && p.trigger === 'manual') return { ok: false, error: 'manual' };
    cleanupCode(p.id);
    var rt = { cleanups: [], styleEl: null, timers: [], extraStyles: [], listeners: [] };
    codeRuntime[p.id] = rt;
    var target = p.target === 'all' ? document.body : document.getElementById(p.target);
    if (p.target !== 'all' && !target) { setCodeError(p.id, 'Target module not found: ' + p.target); return { ok: false, error: 'module not found' }; }
    if (p.css && p.css.trim()) {
      var st = document.createElement('style');
      st.setAttribute('data-od-plugin-css', p.id);
      st.textContent = p.css;
      document.head.appendChild(st);
      rt.styleEl = st;
    }
    if (p.code && p.code.trim()) {
      var api = {
        id: p.id,
        name: p.name,
        target: p.target,
        module: target,
        query: function (sel) { return target ? target.querySelector(sel) : null; },
        queryAll: function (sel) { return target ? Array.prototype.slice.call(target.querySelectorAll(sel)) : []; },
        onCleanup: function (fn) { if (typeof fn === 'function') rt.cleanups.push(fn); },
        toast: function (msg, level) { toast(String(msg), level || 'info'); },
        log: function () { try { console.log.apply(console, ['[plugin ' + p.id + ']'].concat(Array.prototype.slice.call(arguments))); } catch (e) {} },
        storage: {
          get: function (k, fb) { try { var v = localStorage.getItem(pluginStoreKey(p.id, k)); return v == null ? fb : JSON.parse(v); } catch (e) { return fb; } },
          set: function (k, v) { try { localStorage.setItem(pluginStoreKey(p.id, k), JSON.stringify(v)); return true; } catch (e) { return false; } },
          remove: function (k) { try { localStorage.removeItem(pluginStoreKey(p.id, k)); } catch (e) {} },
          keys: function () { var out = []; try { var pre = pluginStoreKey(p.id, ''); for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(pre) === 0) out.push(k.slice(pre.length)); } } catch (e) {} return out; }
        },
        on: function (evt, fn) {
          if (typeof fn !== 'function') return;
          var key = String(evt || ''); if (!key) return;
          (codeEvents[key] = codeEvents[key] || []).push({ id: p.id, fn: fn });
          rt.listeners.push({ key: key, fn: fn });
        },
        off: function (evt, fn) {
          var key = String(evt || ''); var arr = codeEvents[key] || [];
          for (var i = arr.length - 1; i >= 0; i--) if (arr[i].id === p.id && (!fn || arr[i].fn === fn)) arr.splice(i, 1);
        },
        emit: function (evt, detail) { emitCodeEvent(evt, detail); },
        interval: function (fn, ms) { var id = setInterval(fn, Math.max(50, Number(ms) || 1000)); rt.timers.push(id); return id; },
        timeout: function (fn, ms) { var id = setTimeout(fn, Math.max(0, Number(ms) || 0)); rt.timers.push(id); return id; },
        addStyle: function (css) { if (!css) return null; var st = document.createElement('style'); st.textContent = String(css); document.head.appendChild(st); rt.extraStyles.push(st); return st; },
        copy: function (text) {
          var v = String(text == null ? '' : text);
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(function () { toast('Copied', 'success'); }, function () { toast('Copy failed', 'warn'); });
            else toast('Clipboard unavailable', 'warn');
          } catch (e) { toast('Copy failed', 'warn'); }
        },
        download: function (name, content, mime) {
          try {
            var blob = new Blob([String(content == null ? '' : content)], { type: mime || 'text/plain' });
            var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = String(name || 'plugin-export.txt');
            document.body.appendChild(a); a.click();
            setTimeout(function () { try { URL.revokeObjectURL(a.href); a.remove(); } catch (e) {} }, 600);
          } catch (e) { toast('Download failed', 'warn'); }
        }
      };
      try {
        var fn = new Function('api', p.code);
        fn(api);
        setCodeError(p.id, '');
      } catch (e) {
        var msg = 'Error: ' + ((e && e.message) || e);
        setCodeError(p.id, msg);
        toast('Plugin "' + p.name + '": ' + msg, 'error');
        return { ok: false, error: msg };
      }
    }
    return { ok: true };
  }
  function applyCodeForActiveTab() {
    plugins.forEach(function (p) {
      if (p.type !== 'code' || p.enabled === false) return;
      if (p.trigger === 'manual') return;
      if (p.trigger === 'load') return; /* handled on init only */
      if (p.target === 'all' || isModuleOpen(p)) {
        if (!codeRuntime[p.id]) runCode(p);
      }
    });
  }
  var codeTabBound = false;
  function bindCodeTabWatcher() {
    if (codeTabBound) return;
    codeTabBound = true;
    var ws = document.querySelector('main.workspace');
    if (ws && window.MutationObserver) {
      new MutationObserver(function () { applyCodeForActiveTab(); }).observe(ws, { subtree: true, attributes: true, attributeFilter: ['class'] });
    }
    var list = document.getElementById('tab-list');
    if (list) list.addEventListener('click', function () { setTimeout(applyCodeForActiveTab, 30); });
  }
  function applyCodeOnLoad() {
    bindCodeTabWatcher();
    plugins.forEach(function (p) {
      if (p.type !== 'code' || p.enabled === false) return;
      if (p.trigger === 'load' || p.target === 'all') runCode(p);
      else if (p.trigger === 'open' && isModuleOpen(p)) runCode(p);
    });
  }

  /* v9.697: snippet library - ready-to-use examples of the new API extensions */
  var EXAMPLES = [
    { id: 'ex_sticky_headers', type: 'code', name: 'Sticky card headers', description: 'Keeps a card header visible while scrolling inside the card.', target: 'all', trigger: 'open', css: 'details.card > summary{position:sticky;top:0;z-index:5;background:var(--card,#fff);border-radius:10px 10px 0 0}' },
    { id: 'ex_autofocus_dork', type: 'code', name: 'Auto-focus the dork field', description: 'Puts the cursor in the keyword field when the generator opens.', target: 'generator-tab', trigger: 'open', code: "var el=api.query('#dork-keywords'); if(el) el.focus();" },
    { id: 'ex_remember_dork', type: 'code', name: 'Remember the last dork keywords', description: 'Restores the last keyword text and keeps it saved locally.', target: 'generator-tab', trigger: 'open', code: "var el=api.query('#dork-keywords');\nif(el){\n  el.value=api.storage.get('last','');\n  var h=function(){ api.storage.set('last',el.value); };\n  el.addEventListener('input',h);\n  api.onCleanup(function(){ el.removeEventListener('input',h); });\n}" },
    { id: 'ex_tab_toast', type: 'code', name: 'Tab-switch toast', description: 'Shows a small toast with the module name when you switch tabs.', target: 'all', trigger: 'load', code: "api.on('tab-change',function(e){ api.toast('Tab: '+e.tab); });" },
    { id: 'ex_compact_output', type: 'code', name: 'Compact result text', description: 'Slightly smaller monospace text in result boxes.', target: 'all', trigger: 'open', css: '#dork-output,#gt-details,#gt-batch-out,#od-tsdec-out{font-size:11.5px}' }
  ];
  function renderExamples() {
    var box = $('od-plugin-examples');
    if (!box) return;
    box.innerHTML = '';
    EXAMPLES.forEach(function (ex, i) {
      var row = document.createElement('div');
      row.className = 'od-plugin-example';
      var info = document.createElement('div');
      info.className = 'od-plugin-example-info';
      var nm = document.createElement('strong'); nm.textContent = ex.name;
      var ds = document.createElement('span'); ds.className = 'small-muted'; ds.textContent = ex.description;
      info.appendChild(nm); info.appendChild(ds);
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'btn btn-secondary btn-sm'; btn.textContent = 'Add';
      btn.addEventListener('click', function () { addExample(i); });
      row.appendChild(info); row.appendChild(btn);
      box.appendChild(row);
    });
  }
  function addExample(i) {
    var ex = EXAMPLES[i];
    if (!ex) return;
    if (findPlugin(ex.id)) { toast('Snippet already added', 'info'); return; }
    var res = validatePlugin(ex);
    if (!res.ok) { toast('Could not add snippet: ' + res.error, 'error'); return; }
    plugins.push(res.plugin);
    if (!commit('Added snippet "' + res.plugin.name + '"')) { plugins.pop(); return; }
    if (res.plugin.type === 'code') {
      if (res.plugin.trigger === 'load' || res.plugin.target === 'all') runCode(res.plugin, true);
      else applyCodeForActiveTab();
    }
  }
  window.odPluginAddExample = addExample;

  function renderAll() {
    renderInstalled();
    renderTools();
    renderCode();
    renderEnginePlugins();
    renderExamples();
  }

  function runTool(id) {
    var p = findPlugin(id);
    if (!p || p.type !== 'tool' || p.enabled === false) return;
    var inp = $('od-plugin-tool-in-' + id);
    var out = $('od-plugin-tool-out-' + id);
    var value = inp ? String(inp.value || '').trim() : '';
    if (!value) {
      if (out) { out.hidden = false; out.textContent = 'Enter a value first.'; }
      if (inp) inp.focus();
      return;
    }
    var url = replaceTpl(p.url, value);
    if (!/^https?:\/\//i.test(url)) {
      if (out) { out.hidden = false; out.textContent = 'Invalid plugin URL.'; }
      return;
    }
    if (p.action !== 'fetch') {
      try { window.open(url, '_blank', 'noopener,noreferrer'); } catch (e) {}
      if (out) { out.hidden = false; out.textContent = 'Opened: ' + url; }
      return;
    }
    var headers = {};
    try {
      Object.keys(p.headers || {}).forEach(function (k) { headers[k] = replaceTpl(String(p.headers[k]), value); });
    } catch (e) {}
    var method = String(p.method || 'GET').toUpperCase();
    var opts = { method: method, headers: headers };
    if (method !== 'GET' && method !== 'HEAD' && p.body) opts.body = replaceTpl(p.body, value);
    if (out) { out.hidden = false; out.textContent = 'Fetching ' + url + ' …'; }
    var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
    if (ctrl) opts.signal = ctrl.signal;
    var timer = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 25000) : null;
    Promise.resolve().then(function () { return fetch(url, opts); }).then(function (res) {
      return res.text().then(function (txt) { return { res: res, txt: txt }; });
    }).then(function (o) {
      var body = o.txt || '';
      var shown = body;
      try { shown = JSON.stringify(JSON.parse(body), null, 2); } catch (e) {}
      if (shown.length > 30000) shown = shown.slice(0, 30000) + '\n… (truncated)';
      if (out) out.textContent = 'HTTP ' + o.res.status + (o.res.statusText ? ' ' + o.res.statusText : '') + '\n' + shown;
      if (typeof window.odCaseLog === 'function') { try { window.odCaseLog('Plugin', p.name + ': ' + value, url); } catch (e) {} }
    }).catch(function (err) {
      if (out) out.textContent = 'Fetch failed: ' + ((err && err.message) || err) + '\nThe endpoint must allow browser requests (CORS), or switch the plugin action to "open".';
    }).finally(function () { if (timer) clearTimeout(timer); });
  }

  function typeChanged() {
    var type = val('od-plugin-type') || 'engine';
    document.querySelectorAll('#od-plugins-card .od-plugin-tool-only').forEach(function (el) {
      el.hidden = type !== 'tool';
    });
    document.querySelectorAll('#od-plugins-card .od-plugin-code-only').forEach(function (el) {
      el.hidden = type !== 'code';
    });
    var urlGrp = $('od-plugin-url') && $('od-plugin-url').closest('.form-group');
    if (urlGrp) urlGrp.style.display = type === 'code' ? 'none' : '';
    var url = $('od-plugin-url');
    if (url) url.placeholder = type === 'engine' ? 'https://example.com/search?q={query}' : 'https://api.example.com/lookup?q={input}';
  }

  function commit(msg, level) {
    if (!save()) {
      var err = 'Could not save plugins (localStorage is full or blocked).';
      status('od-plugin-form-status', err);
      status('od-plugin-status', err);
      return false;
    }
    renderAll();
    if (msg) {
      status('od-plugin-form-status', msg);
      status('od-plugin-status', msg);
      toast(msg, level || 'success');
    }
    return true;
  }

  function addFromForm() {
    var type = val('od-plugin-type') || 'engine';
    var obj = { type: type, name: val('od-plugin-name'), description: val('od-plugin-desc'), url: val('od-plugin-url') };
    if (type === 'tool') {
      obj.action = val('od-plugin-action') || 'open';
      obj.method = val('od-plugin-method') || 'GET';
      obj.inputLabel = val('od-plugin-input-label');
      var hRaw = val('od-plugin-headers');
      if (hRaw) {
        try { obj.headers = JSON.parse(hRaw); }
        catch (e) {
          var herr = 'Headers must be valid JSON';
          status('od-plugin-form-status', herr);
          status('od-plugin-status', herr);
          return;
        }
      }
      obj.body = val('od-plugin-body');
    }
    if (type === 'code') {
      obj.target = val('od-plugin-target') || 'all';
      obj.trigger = val('od-plugin-trigger') || 'open';
      obj.code = val('od-plugin-code');
      obj.css = val('od-plugin-css');
      obj.enabled = true;
    }
    var res = validatePlugin(obj);
    if (!res.ok) {
      var err = 'Error: ' + res.error;
      status('od-plugin-form-status', err);
      status('od-plugin-status', err);
      return;
    }
    if (plugins.length >= MAX_PLUGINS && !findPlugin(res.plugin.id)) {
      var full = 'Too many plugins (max ' + MAX_PLUGINS + ')';
      status('od-plugin-form-status', full);
      status('od-plugin-status', full);
      return;
    }
    plugins.push(res.plugin);
    if (commit('Added plugin "' + res.plugin.name + '"')) {
      ['od-plugin-name', 'od-plugin-desc', 'od-plugin-url', 'od-plugin-input-label', 'od-plugin-headers', 'od-plugin-body', 'od-plugin-code', 'od-plugin-css'].forEach(function (id) {
        var e = $(id); if (e) e.value = '';
      });
      if (res.plugin.type === 'code') {
        if (res.plugin.trigger === 'load' || (res.plugin.target === 'all' && res.plugin.trigger !== 'manual')) runCode(res.plugin, true);
        else applyCodeForActiveTab();
      }
    }
  }

  function importJsonText(text) {
    try {
      text = String(text == null ? '' : text).trim();
      if (!text) return { ok: false, error: 'No JSON entered' };
      if (text.length > MAX_JSON) return { ok: false, error: 'JSON is too large (max 200 KB)' };
      var data = JSON.parse(text);
      var arr = [];
      if (Array.isArray(data)) arr = data;
      else if (isObj(data) && Array.isArray(data.plugins)) arr = data.plugins;
      else arr = [data];
      if (!arr.length) return { ok: false, error: 'No plugins found in the JSON' };
      if (arr.length > MAX_PLUGINS) return { ok: false, error: 'Too many plugins (max ' + MAX_PLUGINS + ')' };
      var pending = {}, order = [];
      for (var i = 0; i < arr.length; i++) {
        var r = validatePlugin(arr[i]);
        if (!r.ok) return { ok: false, error: 'Plugin ' + (i + 1) + ': ' + r.error };
        if (pending[r.plugin.id]) return { ok: false, error: 'Duplicate plugin id: ' + r.plugin.id };
        /* Imported code snippets start disabled until the user enables them. */
        if (r.plugin.type === 'code' && !findPlugin(r.plugin.id)) r.plugin.enabled = false;
        pending[r.plugin.id] = r.plugin;
        order.push(r.plugin.id);
      }
      var newCount = plugins.filter(function (p) { return !pending[p.id]; }).length + order.length;
      if (newCount > MAX_PLUGINS) return { ok: false, error: 'Too many plugins (max ' + MAX_PLUGINS + ')' };
      /* Imported code/CSS runs with page privileges, so require an explicit trust decision by name. */
      var risky = order.map(function (id) { return pending[id]; }).filter(function (p) { return (p.code && String(p.code).trim()) || (p.css && String(p.css).trim()); });
      if (risky.length) {
        var names = risky.map(function (p) { return '"' + p.name + '"'; }).join(', ');
        var trust = window.confirm('Import ' + risky.length + ' plugin' + (risky.length === 1 ? '' : 's') + ' with code or CSS: ' + names + '\n\nImported plugin code runs with the same privileges as this page. Only continue if you trust the source.');
        if (!trust) return { ok: false, error: 'Import cancelled: plugin code was not confirmed' };
      }
      var added = 0, updated = 0;
      order.forEach(function (id) {
        var idx = -1;
        for (var j = 0; j < plugins.length; j++) if (plugins[j].id === id) { idx = j; break; }
        if (idx >= 0) { plugins[idx] = pending[id]; updated++; }
        else { plugins.push(pending[id]); added++; }
      });
      if (!save()) return { ok: false, error: 'Could not save plugins (localStorage is full or blocked)' };
      renderAll();
      cleanupAllCode();
      applyCodeOnLoad();
      var msg = 'Imported ' + order.length + ' plugin' + (order.length === 1 ? '' : 's') + (updated ? ' (' + updated + ' updated)' : '');
      status('od-plugin-status', msg);
      status('od-plugin-form-status', msg);
      toast(msg, 'success');
      return { ok: true, added: added, updated: updated, plugins: plugins.slice() };
    } catch (e) {
      var err = 'Invalid JSON: ' + ((e && e.message) || e);
      status('od-plugin-status', err);
      return { ok: false, error: err };
    }
  }

  function importFromText() {
    var ta = $('od-plugin-import-text');
    var text = ta ? String(ta.value || '') : '';
    return importJsonText(text);
  }

  function importFile(input) {
    var f = input && input.files && input.files[0];
    if (!f) return;
    if (f.size > MAX_JSON) {
      status('od-plugin-status', 'File is too large (max 200 KB)');
      input.value = '';
      return;
    }
    if (typeof f.text === 'function') {
      f.text().then(function (txt) {
        var ta = $('od-plugin-import-text'); if (ta) ta.value = txt;
        importJsonText(txt);
        input.value = '';
      }).catch(function () { status('od-plugin-status', 'Could not read the file'); input.value = ''; });
    } else {
      var rd = new FileReader();
      rd.onload = function () {
        var txt = String(rd.result || '');
        var ta = $('od-plugin-import-text'); if (ta) ta.value = txt;
        importJsonText(txt);
        input.value = '';
      };
      rd.onerror = function () { status('od-plugin-status', 'Could not read the file'); input.value = ''; };
      rd.readAsText(f);
    }
  }

  function exportJson() {
    return JSON.stringify({ format: 'hugin-plugins', version: 1, plugins: plugins }, null, 2);
  }

  function exportPlugins() {
    try {
      var blob = new Blob([exportJson()], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'hugin-plugins.json';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { try { URL.revokeObjectURL(a.href); } catch (e) {} a.remove(); }, 600);
      var msg = 'Exported ' + plugins.length + ' plugin' + (plugins.length === 1 ? '' : 's');
      status('od-plugin-status', msg);
      toast(msg, 'success');
    } catch (e) {
      status('od-plugin-status', 'Export failed: ' + ((e && e.message) || e));
    }
  }

  function togglePlugin(id) {
    var p = findPlugin(id);
    if (!p) return false;
    p.enabled = p.enabled === false;
    if (p.type === 'code') {
      if (p.enabled === false) cleanupCode(p.id);
      else if (p.trigger === 'load' || p.target === 'all' || isModuleOpen(p)) runCode(p, true);
    }
    commit(p.name + (p.enabled === false ? ' disabled' : ' enabled'));
    return true;
  }

  function deletePlugin(id) {
    var idx = -1;
    for (var i = 0; i < plugins.length; i++) if (plugins[i].id === id) { idx = i; break; }
    if (idx < 0) return false;
    var name = plugins[idx].name;
    if (plugins[idx].type === 'code') cleanupCode(id);
    pluginStoreClear(id);
    plugins.splice(idx, 1);
    commit('Deleted plugin "' + name + '"');
    return true;
  }

  function getPlugins() { return plugins.map(function (p) { return JSON.parse(JSON.stringify(p)); }); }

  window.odPluginEngineUrl = pluginEngineUrl;
  window.odPluginEngineLabels = pluginEngineLabels;
  window.odPluginTypeChanged = typeChanged;
  window.odPluginAddFromForm = addFromForm;
  window.odPluginImportJson = importJsonText;
  window.odPluginImportText = importFromText;
  window.odPluginImportFile = importFile;
  window.odPluginExportJson = exportJson;
  window.odPluginExport = exportPlugins;
  window.odPluginToggle = togglePlugin;
  window.odPluginDelete = deletePlugin;
  window.odPluginRunTool = runTool;
  window.odPluginRunCode = runCode;
  window.odPluginGet = getPlugins;

  window.addEventListener('hugin-plugins-sync', function () {
    cleanupAllCode();
    load();
    renderAll();
    applyCodeOnLoad();
  });
  function init() {
    load();
    typeChanged();
    renderAll();
    setTimeout(applyCodeOnLoad, 0);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); });
  else setTimeout(init, 0);
})();
