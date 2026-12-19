/* v9.705: multiple My Tab workspaces with own pins, columns and view */
(function () {
  'use strict';
  var WS_KEY = 'hugin_user_ws_v1';
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function load() { try { var d = JSON.parse(lsGet(WS_KEY) || 'null'); if (d && Array.isArray(d.items)) return d; } catch (e) { } return { active: '', items: [] }; }
  function save(d) { lsSet(WS_KEY, JSON.stringify(d)); }
  function uid() { return 'ws_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function userData() { try { return window.odUserData ? window.odUserData() : { name: '', pins: [] }; } catch (e) { return { name: '', pins: [] }; } }
  function userSave(d) { if (window.odUserSave) window.odUserSave(d); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function applyCols(cols) {
    var list = document.getElementById('od-user-list'); if (!list) return;
    var n = Number(cols) || 1;
    list.classList.toggle('od-ws-grid', n > 1);
    list.classList.toggle('od-ws-cols-2', n === 2);
    list.classList.toggle('od-ws-cols-3', n === 3);
  }
  function sendHome() {
    try {
      var cur = userData();
      if (window.odUserByRef && window.odUserHomePut) {
        cur.pins.slice().sort(function (a, b) { return String(a.home || '').localeCompare(String(b.home || '')) || (typeof a.idx === 'number' ? a.idx : 999) - (typeof b.idx === 'number' ? b.idx : 999); }).forEach(function (p) { var card = window.odUserByRef(p.ref); if (!card) return; window.odUserHomePut(card, p); var b = card.querySelector('.od-pin-btn'); if (b) b.classList.remove('pinned'); });
      }
      userSave({ name: cur.name, pins: [] });
    } catch (e) { }
  }
  function render() {
    var sel = document.getElementById('od-user-ws-sel'); if (!sel) return;
    var d = load();
    sel.innerHTML = '<option value="">Workspaces…</option>' + d.items.map(function (w) { return '<option value="' + esc(w.id) + '"' + (w.id === d.active ? ' selected' : '') + '>' + esc(w.name || 'Workspace') + '</option>'; }).join('');
    var cur = d.items.filter(function (w) { return w.id === d.active; })[0];
    var name = document.getElementById('od-user-ws-name'); if (name && document.activeElement !== name) name.value = cur ? (cur.name || '') : '';
    var cols = document.getElementById('od-user-ws-cols'); if (cols && cur) cols.value = String(cur.cols || 1);
  }
  function applyWorkspace(id) {
    var d = load(); var w = d.items.filter(function (x) { return x.id === id; })[0];
    if (!w) { applyCols(1); return false; }
    sendHome();
    userSave({ name: w.name || '', pins: JSON.parse(JSON.stringify(w.pins || [])) });
    try { if (window.odUserRestore) window.odUserRestore(); if (window.odUserPinSync) window.odUserPinSync(); } catch (e) { }
    d.active = w.id; save(d);
    applyCols(w.cols);
    render();
    if (window.odToast) odToast('Workspace loaded: ' + (w.name || 'Workspace'), 'success');
    return true;
  }
  window.odWorkspaceApply = applyWorkspace;
  window.odWorkspaceList = function () { return load(); };
  window.odWorkspaceSave = function () {
    var d = load(), cur = userData();
    var nameInput = document.getElementById('od-user-ws-name');
    var cols = Number((document.getElementById('od-user-ws-cols') || {}).value) || 1;
    var w = d.items.filter(function (x) { return x.id === d.active; })[0];
    var name = (nameInput && nameInput.value.trim()) || (w && w.name) || cur.name || ('Workspace ' + (d.items.length + 1));
    var rec = { id: w ? w.id : uid(), name: name, pins: JSON.parse(JSON.stringify(cur.pins || [])), cols: cols, updatedAt: new Date().toISOString() };
    d.items = d.items.filter(function (x) { return x.id !== rec.id; }); d.items.push(rec); d.active = rec.id; save(d);
    userSave({ name: name, pins: JSON.parse(JSON.stringify(cur.pins || [])) });
    applyCols(cols); render();
    if (window.odToast) odToast('Workspace saved: ' + name, 'success');
    return rec;
  };
  window.odWorkspaceNew = function () {
    var d = load(), nameInput = document.getElementById('od-user-ws-name');
    var cur = d.items.filter(function (x) { return x.id === d.active; })[0];
    var typed = (nameInput && nameInput.value.trim()) || '';
    var name = (typed && (!cur || typed !== cur.name)) ? typed : ('Workspace ' + (d.items.length + 1));
    if (nameInput) nameInput.value = '';
    sendHome();
    userSave({ name: name, pins: [] });
    try { if (window.odUserRestore) window.odUserRestore(); if (window.odUserPinSync) window.odUserPinSync(); } catch (e) { }
    var rec = { id: uid(), name: name, pins: [], cols: 1, updatedAt: new Date().toISOString() };
    d.items.push(rec); d.active = rec.id; save(d); applyCols(1); render();
    if (window.odToast) odToast('New workspace: ' + name, 'success');
    return rec;
  };
  window.odWorkspaceDelete = function () {
    var d = load(); if (!d.active) return false;
    d.items = d.items.filter(function (x) { return x.id !== d.active; });
    d.active = d.items.length ? d.items[d.items.length - 1].id : '';
    save(d);
    if (d.active) applyWorkspace(d.active); else { applyCols(1); render(); }
    if (window.odToast) odToast('Workspace deleted', 'info');
    return true;
  };
  window.odWorkspaceColsChange = function () {
    var cols = Number((document.getElementById('od-user-ws-cols') || {}).value) || 1;
    applyCols(cols);
    var d = load(), w = d.items.filter(function (x) { return x.id === d.active; })[0];
    if (w) { w.cols = cols; w.updatedAt = new Date().toISOString(); save(d); if (window.odToast) odToast('Workspace columns: ' + cols, 'success'); }
  };
  function init() {
    var sel = document.getElementById('od-user-ws-sel');
    if (sel) sel.addEventListener('change', function () { if (sel.value) applyWorkspace(sel.value); });
    var d = load(), w = d.items.filter(function (x) { return x.id === d.active; })[0];
    if (w) applyCols(w.cols);
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
})();
