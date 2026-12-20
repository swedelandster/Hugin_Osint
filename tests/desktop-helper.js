/* v9.686: desktop wrapper automatic helper server lifecycle.
   Tests the pure Node helper module (extraction, auto-start/stop, external reuse). */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const net = require('net');
const { extractServerSource, extractServerVersion, findPython, getJson, HelperServer } = require('../desktop/helper-server');
const FILE = path.join(__dirname, '..', 'Hugin.html');

function check(name, ok, detail) {
  if (!ok) { console.error('fail  ' + name + (detail ? ': ' + detail : '')); process.exit(1); }
  console.log('ok    ' + name);
}

function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.on('error', reject);
    s.listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => resolve(p));
    });
  });
}

(async () => {
  const src = extractServerSource(FILE);
  check('embedded helper server extraction', !!src && /VERSION = '5\.4'/.test(src), 'source length ' + src.length);
  check('embedded helper server version', extractServerVersion(src) === '5.4', extractServerVersion(src));

  const off = new HelperServer({ enabled: false, htmlPath: FILE, userDataDir: os.tmpdir() });
  const offRes = await off.start();
  check('disabled helper skips start', offRes.ok === false && offRes.skipped === true);

  const py = findPython();
  if (!py) {
    console.log('ok    desktop helper lifecycle: skipped (Python 3 not installed)');
    return;
  }

  let p1 = await freePort();
  let p2 = await freePort();
  while (p2 === p1) p2 = await freePort();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hugin-helper-test-'));
  const tmp2 = fs.mkdtempSync(path.join(os.tmpdir(), 'hugin-helper-test2-'));
  const helper = new HelperServer({ htmlPath: FILE, userDataDir: tmp, port: p1, controlPort: p2, python: py });
  try {
    const started = await helper.start();
    check('auto-start extracts script and starts helper', started.ok === true && started.started === true && started.version === '5.4' && helper.isStartedByUs(),
      JSON.stringify(started));
    const scriptPath = path.join(tmp, 'hugin-holehe-server.py');
    check('helper script written to user-data folder', fs.existsSync(scriptPath) && fs.readFileSync(scriptPath, 'utf8') === src);
    const status = await getJson('http://127.0.0.1:' + p1 + '/status', 1000, helper.token);
    check('worker responds with v5.4 + capabilities', !!status && status.ok === true && status.version === '5.4' && status.active_scan === true,
      JSON.stringify(status).slice(0, 200));
    const ctrl = await getJson('http://127.0.0.1:' + p2 + '/status', 1000, helper.token);
    check('control server reports worker running', !!ctrl && ctrl.ok === true && ctrl.worker === true);

    // A second wrapper instance reuses the running helper instead of starting another process.
    const helper2 = new HelperServer({ htmlPath: FILE, userDataDir: tmp2, port: p1, controlPort: p2, python: py, token: helper.token });
    const reused = await helper2.start();
    check('second instance detects existing helper', reused.ok === true && reused.external === true && !reused.started && !helper2.isStartedByUs(),
      JSON.stringify(reused).slice(0, 200));
    const stopOther = await helper2.stop();
    check('external helper is not stopped by second instance', stopOther.stopped === false);
    const stillUp = await getJson('http://127.0.0.1:' + p1 + '/status', 800, helper.token);
    check('external helper stays running', !!stillUp && stillUp.ok === true);

    const stop = await helper.stop();
    check('auto-stop ends helper', stop.ok === true && stop.stopped === true && !helper.isStartedByUs());
    await new Promise((r) => setTimeout(r, 350));
    const after = await getJson('http://127.0.0.1:' + p1 + '/status', 600, helper.token);
    check('worker no longer answers after stop', after === null || after.ok !== true, JSON.stringify(after));
  } finally {
    if (helper.isStartedByUs()) { try { await helper.stop(); } catch (e) {} }
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) {}
    try { fs.rmSync(tmp2, { recursive: true, force: true }); } catch (e) {}
  }
  console.log('ok    desktop wrapper automatic helper server: extract, start, reuse, stop');
})().catch((e) => { console.error(e); process.exit(1); });
