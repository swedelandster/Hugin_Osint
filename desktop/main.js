/* Hugin OSINT desktop wrapper – Electron.
   Opens the bundled single-file app, supports .hugin backups and optional auto-update. */
'use strict';
const { app, BrowserWindow, Menu, dialog, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

let win = null;
let pendingBackup = null;

function appFile() {
  const bundled = path.join(__dirname, 'Hugin.html');
  return fs.existsSync(bundled) ? bundled : path.join(__dirname, '..', 'Hugin.html');
}

function deliverBackup(text) {
  if (win && win.webContents) win.webContents.send('hugin-open-backup', text);
  else pendingBackup = text;
}

function openBackupFile(file) {
  try {
    const text = fs.readFileSync(file, 'utf8');
    JSON.parse(text);
    deliverBackup(text);
  } catch (e) {
    dialog.showErrorBox('Hugin', 'Could not read the .hugin backup: ' + e.message);
  }
}

function fileFromArgv(argv) {
  return argv.slice(1).find((a) => /\.hugin$/i.test(a) && fs.existsSync(a)) || '';
}

function createWindow() {
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 1024, minHeight: 700,
    backgroundColor: '#02070c',
    title: 'Hugin OSINT',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  win.loadFile(appFile());
  win.webContents.on('did-finish-load', () => {
    if (pendingBackup) { win.webContents.send('hugin-open-backup', pendingBackup); pendingBackup = null; }
    const f = fileFromArgv(process.argv);
    if (f) openBackupFile(f);
  });
  win.on('closed', () => { win = null; });
  const menu = Menu.buildFromTemplate([
    { label: 'File', submenu: [
      { label: 'Open backup…', accelerator: 'CmdOrCtrl+O', click: () => {
        const files = dialog.showOpenDialogSync({ properties: ['openFile'], filters: [{ name: 'Hugin backup', extensions: ['hugin', 'json'] }] });
        if (files && files[0]) openBackupFile(files[0]);
      } },
      { type: 'separator' }, { role: 'quit' }
    ] },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'togglefullscreen' }] },
    { label: 'Help', submenu: [{ label: 'Hugin documentation', click: () => { if (win) win.webContents.executeJavaScript("try{aabnOmModal()}catch(e){}"); } }] }
  ]);
  Menu.setApplicationMenu(menu);
}

app.on('open-file', (event, file) => { event.preventDefault(); openBackupFile(file); });
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (event, argv) => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
    const f = fileFromArgv(argv); if (f) openBackupFile(f);
  });
  app.whenReady().then(() => {
    createWindow();
    // Optional auto-update: only when packaged and a provider is configured.
    if (app.isPackaged && process.env.HUGIN_UPDATE_URL) {
      try {
        const { autoUpdater } = require('electron-updater');
        autoUpdater.setFeedURL({ provider: 'generic', url: process.env.HUGIN_UPDATE_URL });
        autoUpdater.checkForUpdatesAndNotify().catch(() => {});
      } catch (e) { }
    }
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
