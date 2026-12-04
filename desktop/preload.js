'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('huginDesktop', {
  platform: process.platform,
  onOpenBackup(cb) {
    if (typeof cb !== 'function') return;
    ipcRenderer.on('hugin-open-backup', (event, text) => { try { cb(text); } catch (e) { } });
  }
});
