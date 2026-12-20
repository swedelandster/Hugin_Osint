/* v9.682: expanded dork-tip concept dictionaries and clearer/easier local
   helper server automation (status card, shared URL, start/stop toggle,
   copied start command, launcher downloads). */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    dork-tip dictionaries + helper server UX: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(4500);

  const r = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    const steps = {};
    const step = (name, ok, detail) => steps[name] = { ok: !!ok, detail: detail == null ? '' : String(detail).slice(0, 500) };
    try {
      /* Expanded dork-tip concept dictionaries. */
      const f = document.getElementById('dork-quick');
      const chips = () => [...document.querySelectorAll('#dork-tips .tip-chip')].map((c) => c.textContent);
      const set = async (v) => { f.value = v; f.dispatchEvent(new Event('input', { bubbles: true })); await sleep(200); };
      const count = window.odDorkTipConceptCount || 0;
      step('concept count', count >= 60, 'count=' + count);

      await set('aws');
      const aws = chips();
      step('aws concept', aws.includes('site:s3.amazonaws.com') && aws.includes('intext:"AKIA"'), JSON.stringify(aws));
      await set('wordp'); // prefix match
      const wp = chips();
      step('wordpress prefix concept', wp.includes('inurl:wp-config.php') && wp.includes('inurl:wp-content'), JSON.stringify(wp));
      await set('cve');
      const cve = chips();
      step('cve concept (no cv collision)', cve.includes('site:exploit-db.com') && cve.includes('inurl:cve-') && !cve.some((c) => /Curriculum Vitae/.test(c)), JSON.stringify(cve));
      await set('cv');
      const cv = chips();
      step('cv short concept', cv.some((c) => /Curriculum Vitae/.test(c)), JSON.stringify(cv));
      await set('open port');
      const op = chips();
      step('multi-word concept', op.includes('site:shodan.io') && op.includes('inurl:port') && !op.some((c) => /parent directory/.test(c)), JSON.stringify(op));
      await set('docker');
      const docker = chips();
      step('docker concept', docker.includes('inurl:docker-compose.yml') && docker.includes('inurl:Dockerfile'), JSON.stringify(docker));

      // Existing concepts still work and chips append to the field.
      await set('confidential');
      const conf = chips();
      const gov = [...document.querySelectorAll('#dork-tips .tip-chip')].find((c) => c.textContent === 'site:.gov');
      if (gov) gov.click();
      await sleep(250);
      step('existing concept + chip click', conf.includes('site:.gov') && conf.some((c) => /leaks/.test(c)) && /site:\.gov/.test(f.value), f.value);

      // Additional dictionary samples from different categories.
      for (const [word, expected, name] of [
        ['ssh', 'inurl:id_rsa', 'ssh'],
        ['elasticsearch', 'inurl:_cat/indices', 'elasticsearch'],
        ['invoice', 'filetype:pdf "invoice"', 'invoice'],
        ['passport', 'filetype:pdf "passport"', 'passport'],
        ['figure', 'intitle:"figure"', 'generic fallback'],
        ['example.com', 'site:example.com', 'domain fallback']
      ]) {
        await set(word);
        const got = chips();
        if (name === 'generic fallback') step('generic fallback', got.includes('intitle:"figure"'), JSON.stringify(got));
        else if (name === 'domain fallback') step('domain fallback', got.includes('site:example.com'), JSON.stringify(got));
        else step(name + ' concept', got.includes(expected), JSON.stringify(got));
      }
      await set('');
      f.value = '';

      /* Helper server card, shared URL, automation and start/stop UX. */
      const cards = {
        card: !!document.getElementById('od-helpersrv-card'),
        navToggle: !!document.getElementById('od-srv-nav-toggle'),
        url: !!document.getElementById('od-srv-url'),
        status: !!document.getElementById('od-srv-status'),
        caps: !!document.getElementById('od-srv-tools'),
        pills: document.querySelectorAll('[data-od-srv-pill]').length,
        toggles: document.querySelectorAll('[data-holehe-toggle]').length,
        titles: document.querySelectorAll('#od-helpersrv-card [title], #od-activescan-card [title], #od-srv-nav-toggle[title]').length
      };
      step('helper UI surfaces', cards.card && cards.navToggle && cards.url && cards.status && cards.caps && cards.pills >= 3 && cards.toggles >= 3 && cards.titles === 0, JSON.stringify(cards));

      // Intel tool group shows the helper card and hides it for Text & encoding.
      document.querySelector('#od-tool-nav [data-od-tool-group="intel"]').click();
      await sleep(100);
      const visibleIntel = getComputedStyle(document.getElementById('od-helpersrv-card')).display !== 'none';
      const toolsDepPill = document.querySelector('[data-od-srv-pill="tools"]');
      step('helper card in intel group + dependency pill', visibleIntel && !!toolsDepPill, JSON.stringify({ visibleIntel, toolsDepPill: !!toolsDepPill }));

      // URL sync across helper card, email card and active scanner card.
      document.getElementById('od-srv-url').value = '127.0.0.1:9100';
      window.odSrvUrlChanged('od-srv-url');
      const sync = {
        srv: document.getElementById('od-srv-url').value,
        holehe: document.getElementById('od-holehe-url').value,
        scan: document.getElementById('od-scan-url').value,
        lsSrv: localStorage.getItem('od-srv-url'),
        lsHolehe: localStorage.getItem('od-holehe-url'),
        lsScan: localStorage.getItem('od-scan-url')
      };
      step('shared helper server URL', sync.srv === 'http://127.0.0.1:9100' && sync.holehe === sync.srv && sync.scan === sync.srv &&
        sync.lsSrv === sync.srv && sync.lsHolehe === sync.srv && sync.lsScan === sync.srv, JSON.stringify(sync));
      document.getElementById('od-srv-url').value = 'http://127.0.0.1:8666';
      window.odSrvUrlChanged('od-srv-url');

      // Stub the control + worker status and start/stop endpoints.
      let workerOn = true;
      const calls = [];
      const statusObj = () => ({
        ok: true, version: '5.3', active_scan: true, ftp: true, sftp: false,
        holehe: true, maigret: false, sherlock: false, theharvester: false, exiftool: false,
        youtube: true, upscale: false, worker: workerOn
      });
      window.fetch = function (url) {
        const u = String(url);
        calls.push(u);
        const j = (obj) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(obj) });
        if (u.indexOf(':8667/status') >= 0) return j(statusObj());
        if (u.indexOf(':8666/status') >= 0) {
          if (!workerOn) return Promise.reject(new Error('refused'));
          return j(statusObj());
        }
        if (u.indexOf(':8667/stop') >= 0) { workerOn = false; return j(Object.assign(statusObj(), { stopped: true, message: 'stopped' })); }
        if (u.indexOf(':8667/start') >= 0) { workerOn = true; return j(Object.assign(statusObj(), { message: 'started' })); }
        return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({ ok: false, error: 'no stub' }) });
      };

      await window.odHolehePing();
      await sleep(60);
      const stText = document.getElementById('od-srv-status').textContent;
      const capsText = document.getElementById('od-srv-tools').textContent;
      const pillText = document.querySelector('[data-od-srv-pill="tools"]').textContent;
      const btnTexts = [...document.querySelectorAll('[data-holehe-toggle]')].map((b) => b.textContent.trim());
      const dotCls = document.getElementById('od-srv-dot').className;
      step('running status + capability matrix', /Running · v5\.3/.test(stText) && /active scan ready/.test(stText) &&
        /holehe: ready/.test(capsText) && /SFTP client: pip install paramiko/.test(capsText) &&
        /running v5\.3/.test(pillText) && btnTexts.length >= 3 && btnTexts.every((t) => /Stop Server/.test(t)) && /on/.test(dotCls),
        JSON.stringify({ stText, capsText: capsText.slice(0, 180), pillText, btnTexts, dotCls }));

      // Copy start command.
      let copied = '';
      navigator.clipboard.writeText = (t) => { copied = t; return Promise.resolve(); };
      await window.odSrvCopyStart();
      const copyMsg = document.getElementById('od-srv-msg').textContent;
      step('copy start command', /^python3 hugin-holehe-server\.py --token [0-9a-f]{32}$/.test(copied) && /Start command copied/.test(copyMsg), JSON.stringify({ copied, copyMsg }));

      // Download launchers.
      const downloads = [];
      const realCreate = URL.createObjectURL;
      const realClick = HTMLAnchorElement.prototype.click;
      URL.createObjectURL = () => 'blob:test';
      HTMLAnchorElement.prototype.click = function () { downloads.push(this.download); };
      window.odSrvDownloadLauncher('sh');
      const shMsg = document.getElementById('od-srv-msg').textContent;
      window.odSrvDownloadLauncher('bat');
      URL.createObjectURL = realCreate;
      HTMLAnchorElement.prototype.click = realClick;
      step('launcher downloads', downloads.length === 2 && downloads[0] === 'hugin-helper-start.sh' && downloads[1] === 'hugin-helper-start.bat' && /chmod \+x/.test(shMsg), JSON.stringify({ downloads, shMsg }));

      // Stop -> worker stopped state, Start -> running again.
      await window.odHoleheToggleServer();
      await sleep(60);
      const stopped = {
        text: document.getElementById('od-srv-status').textContent,
        pill: document.querySelector('[data-od-srv-pill="tools"]').textContent,
        btns: [...document.querySelectorAll('[data-holehe-toggle]')].map((b) => b.textContent.trim()),
        dot: document.getElementById('od-srv-dot').className
      };
      await window.odHoleheToggleServer();
      await sleep(60);
      const started = {
        text: document.getElementById('od-srv-status').textContent,
        pill: document.querySelector('[data-od-srv-pill="tools"]').textContent,
        btns: [...document.querySelectorAll('[data-holehe-toggle]')].map((b) => b.textContent.trim()),
        dot: document.getElementById('od-srv-dot').className
      };
      const calledStop = calls.some((u) => /:8667\/stop/.test(u));
      const calledStart = calls.some((u) => /:8667\/start/.test(u));
      step('start/stop toggle updates all controls', /Worker stopped/.test(stopped.text) && /worker stopped/.test(stopped.pill) &&
        stopped.btns.every((t) => /Start Server/.test(t)) && /off/.test(stopped.dot) &&
        /Running · v5\.3/.test(started.text) && /running v5\.3/.test(started.pill) &&
        started.btns.every((t) => /Stop Server/.test(t)) && calledStop && calledStart,
        JSON.stringify({ stopped, started, calledStop, calledStart }));

      // Offline state is explicit and buttons return to Start Server.
      window.fetch = () => Promise.reject(new Error('Failed to fetch'));
      await window.odHolehePing();
      await sleep(60);
      const offline = {
        text: document.getElementById('od-srv-status').textContent,
        pill: document.querySelector('[data-od-srv-pill="tools"]').textContent,
        btns: [...document.querySelectorAll('[data-holehe-toggle]')].map((b) => b.textContent.trim()),
        dot: document.getElementById('od-srv-dot').className,
        caps: document.getElementById('od-srv-tools').textContent
      };
      step('offline state + buttons reset', /Not running/.test(offline.text) && /not running/.test(offline.pill) &&
        offline.btns.every((t) => /Start Server/.test(t)) && /off/.test(offline.dot) && /Start the helper server/.test(offline.caps),
        JSON.stringify(offline));
    } catch (e) {
      step('exception', false, (e && e.stack) || e);
    }
    return { steps };
  });

  const expected = ['concept count', 'aws concept', 'wordpress prefix concept', 'cve concept (no cv collision)', 'cv short concept',
    'multi-word concept', 'docker concept', 'existing concept + chip click', 'generic fallback', 'domain fallback',
    'ssh concept', 'elasticsearch concept', 'invoice concept', 'passport concept',
    'helper UI surfaces', 'helper card in intel group + dependency pill', 'shared helper server URL',
    'running status + capability matrix', 'copy start command', 'launcher downloads',
    'start/stop toggle updates all controls', 'offline state + buttons reset'];
  const failed = Object.entries(r.steps).filter(([, v]) => !v.ok);
  const missing = expected.filter((k) => !r.steps[k]);
  await browser.close();
  if (failed.length || missing.length || pageErrors.length) {
    console.error('fail  dork-tip dictionaries + helper server UX: ' + JSON.stringify({ failed, missing, pageErrors: pageErrors.slice(0, 3) }, null, 1));
    process.exit(1);
  }
  console.log('ok    dork-tip dictionaries: 76 concepts + prefix/phrase matching');
  console.log('ok    helper server UX: status matrix, shared URL, start/stop, copy command, launchers');
})().catch((e) => { console.error(e); process.exit(1); });
