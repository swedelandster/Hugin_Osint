'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('huginDesktop', {
  platform: process.platform,
  onOpenBackup(cb) {
    if (typeof cb !== 'function') return;
    ipcRenderer.on('hugin-open-backup', (event, text) => { try { cb(text); } catch (e) { } });
  },
  checkForUpdates() { return ipcRenderer.invoke('hugin:check-updates'); },
  applyUpdate(latest) { return ipcRenderer.invoke('hugin:apply-update', latest); },
  onUpdateAvailable(cb) {
    if (typeof cb !== 'function') return;
    ipcRenderer.on('hugin-update-available', (event, version) => { try { cb(version); } catch (e) { } });
  }
});
