/* v9.731: Secure Team Access - user + team login, signed audit chain, role sync and lock-screen gate. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');
assert.ok(html.indexOf('id="od-teamauth-btn"') >= 0 || html.indexOf('odTeamAuthCreateTeam') >= 0, 'secure team module in build');
assert.ok(html.indexOf('odTeamAuthOnEvent') >= 0 && html.indexOf('od-ta-lock-card') >= 0, 'audit bridge and light UI styles in build');
assert.ok(html.indexOf('function odTeamAuthVerifyAudit') >= 0 || html.indexOf('odTeamAuthVerifyAudit') >= 0, 'audit verification exposed');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9732: static checks (playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => { try { localStorage.setItem('hugin_eula_v1', JSON.stringify({ version: '1.0', acceptedAt: new Date().toISOString() })); } catch (e) {} });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto('file://' + FILE); await page.waitForTimeout(1400);
    const out = await page.evaluate(async () => {
      const res = {};
      await window.odTeamAuthCreateTeam({ teamName: 'Unit Alpha', teamPassword: 'TeamPass123!', name: 'Alice Owner', username: 'alice', password: 'AlicePass123!' });
      res.owner = window.odTeamAuthState();
      res.meOwner = window.odCollabMe();
      await window.odTeamAuthAddTeammate({ name: 'Bob Editor', username: 'bob', password: 'BobPass123!', role: 'editor' });
      res.teamId = window.odTeamAuthState().team.id;
      await window.odTeamAuthLogin(res.teamId, 'TeamPass123!', 'bob', 'BobPass123!');
      res.bob = window.odTeamAuthState(); res.meBob = window.odCollabMe();
      window.odCollabLogEvent('assigned task "Review ledger" to Alice Owner', window.odCollabMe());
      await new Promise(r => setTimeout(r, 250));
      res.verify = await window.odTeamAuthVerifyAudit(res.teamId);
      const team = window.odCollabTeam(); const alice = team.find(m => m.name === 'Alice Owner');
      res.switchBlocked = window.odCollabSetActive(alice.id) === false;
      const db = JSON.parse(localStorage.getItem('hugin_auth_audit_v1')); db.teams[res.teamId][0].detail = 'TAMPERED'; localStorage.setItem('hugin_auth_audit_v1', JSON.stringify(db));
      res.tamper = await window.odTeamAuthVerifyAudit(res.teamId);
      return res;
    });
    assert.deepStrictEqual(errors, [], 'no page errors: ' + errors.join('; '));
    assert.ok(out.owner.signedIn && out.owner.account.role === 'owner' && out.meOwner && out.meOwner.role === 'owner', 'owner team + account created and mapped to collab');
    assert.ok(out.bob.signedIn && out.bob.account.username === 'bob' && out.meBob && out.meBob.role === 'editor', 'user login decrypts key and maps editor in collab');
    assert.ok(out.verify.ok && out.verify.count >= 5 && out.verify.signed >= 5 && out.verify.unsigned === 0, 'signed audit chain verifies: ' + JSON.stringify(out.verify));
    assert.ok(out.switchBlocked, 'free active-user switch blocked while secure login active');
    assert.ok(!out.tamper.ok && out.tamper.brokenAt === 1, 'tampered audit entry is detected');
    console.log('ok    v9732: secure team login, signed audit chain and lock guards');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
