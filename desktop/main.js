/* Hugin OSINT desktop wrapper – Electron.
   Opens the bundled single-file app, supports .hugin backups and optional auto-update. */
'use strict';
const { app, BrowserWindow, Menu, Tray, Notification, nativeImage, dialog, ipcMain, shell } = require('electron');
const { pathToFileURL } = require('url');
const fs = require('fs');
const path = require('path');
const { HelperServer } = require('./helper-server');
const { BrowserBridge } = require('./browser-bridge');

let win = null;
let pendingBackup = null;
let helper = null;
let helperQuitHandled = false;
let browserBridge = null;
let tray = null;
let pendingTool = '';

function updatedAppFile() {
  try {
    const p = path.join(app.getPath('userData'), 'Hugin.html');
    return fs.existsSync(p) ? p : '';
  } catch (e) { return ''; }
}

function appFile() {
  const upd = updatedAppFile();
  if (upd) return upd;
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

/* --- Update check (v9.555): compare bundled version with GitHub hugin-version.json.
   Download + atomic replace only after explicit user confirmation. --- */
const UPDATE_JSON_URL = process.env.HUGIN_UPDATE_JSON_URL || 'https://raw.githubusercontent.com/swedelandster/Hugin_Osint/main/hugin-version.json';
const UPDATE_APP_URL = process.env.HUGIN_UPDATE_APP_URL || 'https://raw.githubusercontent.com/swedelandster/Hugin_Osint/main/Hugin.html';

function bundledVersion() {
  try {
    const text = fs.readFileSync(appFile(), 'utf8');
    const m = text.match(/HUGIN_VERSION\s*=\s*['"]([\d.]+)['"]/);
    return m ? m[1] : '';
  } catch (e) { return ''; }
}
function verParts(v) { return String(v || '').replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0); }
function verNewer(a, b) {
  const pa = verParts(a), pb = verParts(b);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  }
  return false;
}
function fetchText(url, redirects) {
  return new Promise((resolve, reject) => {
    const https = require('https');
    const http = require('http');
    const lib = url.startsWith('https:') ? https : http;
    const req = lib.get(url, { headers: { 'User-Agent': 'Hugin desktop update check' }, timeout: 20000 }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && (redirects == null ? 3 : redirects) > 0) {
        res.resume(); resolve(fetchText(res.headers.location, (redirects == null ? 3 : redirects) - 1)); return;
      }
      if (res.statusCode !== 200) { res.resume(); reject(new Error('HTTP ' + res.statusCode)); return; }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}
async function checkForUpdate() {
  const current = bundledVersion();
  const raw = await fetchText(UPDATE_JSON_URL);
  const j = JSON.parse(raw);
  const remoteVer = String(j.v || '').replace(/^v/, '');
  const url = String(j.url || UPDATE_APP_URL);
  if (!remoteVer || !/^https?:\/\//i.test(url)) throw new Error('Invalid update manifest');
  return { current, latest: remoteVer, url, available: verNewer(remoteVer, current) };
}
let updateBusy = false;
async function applyUpdate(info) {
  if (updateBusy) return { ok: false, error: 'Update already in progress' };
  updateBusy = true;
  let dest = '';
  try {
    /* Packaged builds run from a read-only asar, so updates live in userData. */
    dest = app.isPackaged ? path.join(app.getPath('userData'), 'Hugin.html') : path.join(__dirname, 'Hugin.html');
    const text = await fetchText(info.url);
    if (!/<(!doctype html|html)/i.test(text.slice(0, 4096))) throw new Error('Downloaded file is not HTML');
    const m = text.match(/HUGIN_VERSION\s*=\s*['"]([\d.]+)['"]/);
    if (!m || m[1] !== info.latest) throw new Error('Version mismatch in downloaded file');
    const tmp = dest + '.tmp';
    fs.writeFileSync(tmp, text, 'utf8');
    fs.renameSync(tmp, dest);
    return { ok: true, version: info.latest };
  } catch (e) {
    if (dest) { try { fs.unlinkSync(dest + '.tmp'); } catch (err) {} }
    return { ok: false, error: e.message };
  } finally { updateBusy = false; }
}
async function promptForUpdate(manual) {
  let info;
  try { info = await checkForUpdate(); }
  catch (e) {
    if (manual) dialog.showMessageBoxSync(win, { type: 'info', message: 'Could not check for updates', detail: e.message });
    return;
  }
  if (!info.available) {
    if (manual) dialog.showMessageBoxSync(win, { type: 'info', message: 'Hugin is up to date', detail: 'Bundled version: v' + (info.current || '?') });
    return;
  }
  if (win) win.webContents.send('hugin-update-available', info.latest);
  const choice = dialog.showMessageBoxSync(win, {
    type: 'info', buttons: ['Update now', 'Later'], defaultId: 0, cancelId: 1,
    message: 'A new version of Hugin is available',
    detail: 'v' + (info.current || '?') + ' → v' + info.latest + '\n\nUpdate now? The app will reload.'
  });
  if (choice !== 0) return;
  const res = await applyUpdate(info);
  if (!res.ok) {
    dialog.showErrorBox('Hugin update failed', res.error);
    return;
  }
  if (win) { if (app.isPackaged) win.loadFile(appFile()); else win.webContents.reload(); }
}
ipcMain.handle('hugin:notify', (event, title, body) => {
  try {
    if (!Notification.isSupported()) return false;
    const n = new Notification({ title: String(title || 'Hugin'), body: String(body || '') });
    n.on('click', showWindow);
    n.show();
    return true;
  } catch (e) { return false; }
});
ipcMain.handle('hugin:check-updates', async () => {
  try {
    const info = await checkForUpdate();
    if (info.available && win) win.webContents.send('hugin-update-available', info.latest);
    return { ok: true, ...info };
  } catch (e) { return { ok: false, error: e.message }; }
});
ipcMain.handle('hugin:apply-update', async (event, latest) => {
  try {
    const info = await checkForUpdate();
    if (!info.available || (latest && info.latest !== String(latest).replace(/^v/, ''))) return { ok: false, error: 'No matching update available' };
    const res = await applyUpdate(info);
    if (res.ok && win) { if (app.isPackaged) win.loadFile(appFile()); else win.webContents.reload(); }
    return res;
  } catch (e) { return { ok: false, error: e.message }; }
});

/* Sandboxed preloads cannot always read process.argv; hand the per-launch
   tokens over synchronously on request. */
ipcMain.on('hugin:get-secrets', (event) => {
  event.returnValue = {
    helperToken: (helper && helper.token) || '',
    bridgeToken: (browserBridge && browserBridge.token) || ''
  };
});

async function startHelperServer() {
  try {
    helper = new HelperServer({
      htmlPath: appFile(),
      userDataDir: app.getPath('userData'),
      enabled: process.env.HUGIN_NO_HELPER !== '1',
      port: Number(process.env.HUGIN_PORT || 8666),
      controlPort: Number(process.env.HUGIN_CTRL_PORT || 8667),
      python: process.env.HUGIN_PYTHON || null,
      log: (msg) => { if (process.env.HUGIN_DESKTOP_DEBUG) console.log(msg); }
    });
    const res = await helper.start();
    if (process.env.HUGIN_DESKTOP_DEBUG) console.log('Hugin helper server:', res);
    return res;
  } catch (e) {
    if (process.env.HUGIN_DESKTOP_DEBUG) console.log('Hugin helper server error:', e && e.message);
    return { ok: false, error: (e && e.message) || String(e) };
  }
}

/* Optional browser bridge for the AI agent (Playwright). Disabled by HUGIN_NO_BROWSER_BRIDGE=1. */
async function startBrowserBridge() {
  try {
    browserBridge = new BrowserBridge({ port: Number(process.env.HUGIN_BROWSER_PORT || 8668) });
    const res = await browserBridge.start();
    if (process.env.HUGIN_DESKTOP_DEBUG) console.log('Hugin browser bridge:', res);
    return res;
  } catch (e) {
    if (process.env.HUGIN_DESKTOP_DEBUG) console.log('Hugin browser bridge error:', e && e.message);
    browserBridge = null;
    return { ok: false, error: (e && e.message) || String(e) };
  }
}

/* Stop the helper server we started before Electron quits; reuse an external one untouched. */
app.on('before-quit', (event) => {
  if (browserBridge) { const b = browserBridge; browserBridge = null; b.stop().catch(() => {}); }
  if (helperQuitHandled) return;
  if (!helper || !helper.isStartedByUs()) { helperQuitHandled = true; return; }
  event.preventDefault();
  helperQuitHandled = true;
  helper.stop().catch(() => {}).then(() => { app.quit(); });
});
process.on('exit', () => { if (helper) { try { helper.killNow(); } catch (e) {} } });

function showWindow() {
  if (!win) { createWindow(); return; }
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

function trayImage() {
  const candidates = [
    path.join(__dirname, 'icon-192.png'), path.join(__dirname, '..', 'icon-192.png'),
    path.join(__dirname, 'icon-512.png'), path.join(__dirname, '..', 'icon-512.png')
  ];
  for (const c of candidates) {
    try { if (fs.existsSync(c)) return nativeImage.createFromPath(c).resize({ width: 22, height: 22 }); } catch (e) {}
  }
  return nativeImage.createEmpty();
}

function setupTray() {
  if (tray) return;
  try {
    tray = new Tray(trayImage());
    tray.setToolTip('Hugin OSINT');
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'Open Hugin', click: showWindow },
      { label: 'Restart helper server', click: async () => { try { if (helper) { await helper.stop(); await helper.start(); } } catch (e) {} } },
      { type: 'separator' },
      { label: 'Quit', click: () => app.quit() }
    ]));
    tray.on('click', showWindow);
  } catch (e) { tray = null; }
}

function toolFromArgv(argv) {
  const a = (argv || []).find((x) => typeof x === 'string' && /^hugin:\/\//i.test(x));
  if (!a) return '';
  const m = /[?&#]tool=([^&]+)/i.exec(a) || /^hugin:\/\/tool\/([^\/?#]+)/i.exec(a);
  try { return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return ''; }
}

function sendTool(id) {
  if (!id) return;
  if (!win) { pendingTool = id; return; }
  showWindow();
  try { win.webContents.send('hugin-open-tool', id); } catch (e) {}
}

function registerProtocol() {
  try {
    if (process.defaultApp && process.argv.length >= 2) app.setAsDefaultProtocolClient('hugin', process.execPath, [path.resolve(process.argv[1])]);
    else app.setAsDefaultProtocolClient('hugin');
  } catch (e) {}
}

function createWindow() {
  const helperToken = (helper && helper.token) || '';
  const bridgeToken = (browserBridge && browserBridge.token) || '';
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 1024, minHeight: 700,
    backgroundColor: '#02070c',
    title: 'Hugin OSINT',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      additionalArguments: ['--hugin-helper-token=' + helperToken, '--hugin-bridge-token=' + bridgeToken]
    }
  });
  const appFileUrl = pathToFileURL(appFile()).href;
  win.webContents.on('will-navigate', (event, url) => {
    const target = String(url || '');
    if (target.split('#')[0] === appFileUrl) return;
    event.preventDefault();
    if (/^https?:\/\//i.test(target)) { try { shell.openExternal(target); } catch (e) {} }
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    const target = String(url || '');
    if (/^https?:\/\//i.test(target)) { try { shell.openExternal(target); } catch (e) {} return { action: 'deny' }; }
    if (!target || target === 'about:blank' || target.startsWith('blob:') || target.split('#')[0] === appFileUrl) {
      return { action: 'allow', overrideBrowserWindowOptions: { webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } } };
    }
    return { action: 'deny' };
  });
  win.loadFile(appFile());
  win.webContents.on('did-finish-load', () => {
    if (pendingBackup) { win.webContents.send('hugin-open-backup', pendingBackup); pendingBackup = null; }
    if (pendingTool) { try { win.webContents.send('hugin-open-tool', pendingTool); } catch (e) {} pendingTool = ''; }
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
      { label: 'Start at login', type: 'checkbox', checked: (() => { try { return app.getLoginItemSettings().openAtLogin; } catch (e) { return false; } })(), click: (item) => { try { app.setLoginItemSettings({ openAtLogin: !!item.checked }); } catch (e) {} } },
      { type: 'separator' }, { role: 'quit' }
    ] },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'togglefullscreen' }] },
    { label: 'Help', submenu: [
      { label: 'Check for updates…', click: () => { promptForUpdate(true); try { const { autoUpdater } = require('electron-updater'); if (app.isPackaged) autoUpdater.checkForUpdates().catch(() => {}); } catch (e) { } } },
      { type: 'separator' },
      { label: 'Hugin documentation', click: () => { if (win) win.webContents.executeJavaScript("try{openAboutModal()}catch(e){}"); } }
    ] }
  ]);
  Menu.setApplicationMenu(menu);
}

app.on('open-file', (event, file) => { event.preventDefault(); openBackupFile(file); });
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (event, argv) => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
    const f = fileFromArgv(argv); if (f) openBackupFile(f);
    const t = toolFromArgv(argv); if (t) sendTool(t);
  });
  app.whenReady().then(async () => {
    await startHelperServer();
    if (process.env.HUGIN_NO_BROWSER_BRIDGE !== '1') await startBrowserBridge();
    pendingTool = toolFromArgv(process.argv) || pendingTool;
    registerProtocol();
    createWindow();
    setupTray();
    // Quiet update check a few seconds after boot; prompts only if newer exists.
    setTimeout(() => { promptForUpdate(false); }, 5000);
    // Auto-update of the desktop shell itself via electron-updater (GitHub releases).
    if (app.isPackaged) {
      try {
        const { autoUpdater } = require('electron-updater');
        autoUpdater.autoDownload = false;
        autoUpdater.on('update-available', (info) => {
          if (win) win.webContents.send('hugin-update-available', info && info.version);
          const choice = dialog.showMessageBoxSync(win, {
            type: 'info', buttons: ['Download update', 'Later'], defaultId: 0, cancelId: 1,
            message: 'A new Hugin desktop version is available',
            detail: 'v' + app.getVersion() + ' → v' + (info && info.version) + '\n\nDownload it now? You can install it when it is ready.'
          });
          if (choice === 0) autoUpdater.downloadUpdate().catch(() => {});
        });
        autoUpdater.on('update-downloaded', (info) => {
          const choice = dialog.showMessageBoxSync(win, {
            type: 'info', buttons: ['Restart and install', 'Later'], defaultId: 0, cancelId: 1,
            message: 'Hugin desktop v' + (info && info.version) + ' is ready',
            detail: 'Restart the app to install the update.'
          });
          if (choice === 0) autoUpdater.quitAndInstall();
        });
        autoUpdater.checkForUpdates().catch(() => {});
      } catch (e) { }
    }
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
