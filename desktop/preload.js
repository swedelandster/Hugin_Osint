'use strict';
const { contextBridge, ipcRenderer } = require('electron');

function argValue(name) {
  try {
    const prefix = '--' + name + '=';
    const argv = (typeof process !== 'undefined' && process.argv) || [];
    const hit = argv.find((a) => typeof a === 'string' && a.startsWith(prefix));
    return hit ? hit.slice(prefix.length) : '';
  } catch (e) { return ''; }
}

let helperToken = argValue('hugin-helper-token');
let bridgeToken = argValue('hugin-bridge-token');

/* Fallback for sandboxed renderers where process.argv is not populated. */
if (!helperToken || !bridgeToken) {
  try {
    const secrets = ipcRenderer.sendSync('hugin:get-secrets') || {};
    if (!helperToken) helperToken = String(secrets.helperToken || '');
    if (!bridgeToken) bridgeToken = String(secrets.bridgeToken || '');
  } catch (e) { }
}

contextBridge.exposeInMainWorld('huginDesktop', {
  platform: process.platform,
  helperToken: helperToken,
  bridgeToken: bridgeToken,
  onOpenBackup(cb) {
    if (typeof cb !== 'function') return;
    ipcRenderer.on('hugin-open-backup', (event, text) => { try { cb(text); } catch (e) { } });
  },
  notify(title, body) { return ipcRenderer.invoke('hugin:notify', title, body); },
  onOpenTool(cb) {
    if (typeof cb !== 'function') return;
    ipcRenderer.on('hugin-open-tool', (event, id) => { try { cb(String(id || '')); } catch (e) { } });
  },
  checkForUpdates() { return ipcRenderer.invoke('hugin:check-updates'); },
  applyUpdate(latest) { return ipcRenderer.invoke('hugin:apply-update', latest); },
  onUpdateAvailable(cb) {
    if (typeof cb !== 'function') return;
    ipcRenderer.on('hugin-update-available', (event, version) => { try { cb(version); } catch (e) { } });
  }
});
