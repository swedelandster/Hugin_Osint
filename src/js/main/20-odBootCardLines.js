        function odBootCardLines(pct, allDone) {
            let firstOpen = -1;
            if (!allDone) {
                for (let i = 0; i < OD_BOOT_PHASES.length; i++) {
                    if (pct < OD_BOOT_PHASES[i].p) { firstOpen = i; break; }
                }
            }
            let lines = '';
            for (let j = 0; j < OD_BOOT_PHASES.length; j++) {
                let st = 'done';
                if (j === firstOpen) st = 'active';
                else if (firstOpen !== -1 && j > firstOpen) st = 'pending';
                const ic = st === 'done'
                    ? '<span class="obc-ic obc-ic-done"></span>'
                    : st === 'active'
                        ? '<span class="obc-ic"><span class="obc-spin"></span></span>'
                        : '<span class="obc-ic obc-ic-pend">·</span>';
                lines += '<div class="obc-line obc-' + st + '" style="animation-delay:' + (j * 0.07) + 's">' + ic +
                    '<span class="obc-name">' + esc(updT(OD_BOOT_PHASES[j].k)) + '</span>' +
                    '<span class="obc-comps">' + esc(OD_BOOT_PHASES[j].c) + '</span></div>';
            }
            return lines;
        }
        /* v9.70: hop-fix - foer blev HELE overlayet gendannet ved hvert fremdrifts-signal
           (siden v9.67 hvert 400 ms i API-fasen), saa fase-linjerne genkoredes deres
           slide-in-animation og spinneren genstartede konstant. Nu gendannes kun ved
           FASE-skift; ellers rettes bare bjaelkebredde og procenttal i ro. */
        var odBcPhaseKey = null;
        function odBootCardUpdate(pct) {
            if (pct >= 100) {
                var _s = document.getElementById('od-bootscreen');
                if (_s) {
                    var _fg = _s.querySelector('.od-bs-ring-fg');
                    if (_fg) { var _C = parseFloat(_fg.getAttribute('stroke-dasharray')) || 552.92; _fg.style.strokeDashoffset = '0'; }
                    var _rp = _s.querySelector('.od-bs-ring-pct'); if (_rp) _rp.innerHTML = '100<small>%</small>';
                    var _fill = _s.querySelector('.obc-fill'); if (_fill) _fill.style.width = '100%';
                    var _p = _s.querySelector('.obc-pct'); if (_p) _p.textContent = '100%';
                }
                try { if (window.odRingApply) window.odRingApply(100); } catch (e) {}
                return;
            }
            const body = odBootCardEl();
            const screen = document.getElementById('od-bootscreen');
            const clamped = Math.max(0, Math.min(100, pct));
            if (screen) {
                screen.classList.remove('obc-fade', 'od-ok', 'od-warn', 'od-bad');
                screen.classList.add('obc-on', 'od-loading');
                odBootOverlayOn = true; window.odBootOverlayOn = true;
                if (!odBootShownAt) { odBootShownAt = Date.now(); window.odBootShownAt = odBootShownAt; }
            }
            if (screen) {
                const fg = screen.querySelector('.od-bs-ring-fg');
                if (fg) {
                    const C = parseFloat(fg.getAttribute('stroke-dasharray')) || 552.92;
                    fg.style.strokeDashoffset = String(C - C * clamped / 100);
                }
                const rp = screen.querySelector('.od-bs-ring-pct');
                if (rp) rp.innerHTML = clamped + '<small>%</small>';
                try { if (window.odRingApply) window.odRingApply(clamped); } catch (e) {}
                const fill = screen.querySelector('.obc-fill');
                if (fill) fill.style.width = clamped + '%';
                const pctEl = screen.querySelector('.obc-pct');
                if (pctEl) pctEl.textContent = clamped + '%';
                const clock = screen.querySelector('.obc-clock');
                if (clock) {
                    const d = new Date();
                    clock.textContent = 'SYS ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0');
                }
                const badge = screen.querySelector('.od-bs-badge-txt');
                if (badge) badge.textContent = 'SCANNING';
            }
            let firstOpen = -1;
            for (let i = 0; i < OD_BOOT_PHASES.length; i++) {
                if (clamped < OD_BOOT_PHASES[i].p) { firstOpen = i; break; }
            }
            const key = 'p' + firstOpen;
            if (key !== odBcPhaseKey) {
                odBcPhaseKey = key;
                body.innerHTML = odBootCardLines(clamped, false);
            }
        }
        /* v9.115: luk overlayet uanset tjekkets tilstand - kaldes fra 2-sekunders-deadlinen ved opstart */
        function odBootForceClose() {
            const screen = document.getElementById('od-bootscreen');
            if (!screen || !odBootOverlayOn) return;
            const minShow = 2600;
            const left = minShow - (Date.now() - (odBootShownAt || Date.now()));
            if (left > 0) { if (!odBootClosePending) { odBootClosePending = true; window.odBootClosePending = true; setTimeout(function(){ odBootClosePending = false; window.odBootClosePending = false; odBootForceClose(); }, left); } return; }
            const box = screen.querySelector('.od-bs-box');
            screen.classList.add('obc-fade');
            setTimeout(function () {
                screen.classList.remove('obc-on', 'obc-fade');
                if (box) { box.onclick = null; box.style.cursor = ''; }
                const body = screen.querySelector('.od-bs-body');
                if (body) body.innerHTML = '';
                odBootOverlayOn = false; window.odBootOverlayOn = false;
            }, 520);
        }
        window.odBootForceClose = odBootForceClose;
        /* v9.486: vis preloaderen straks ved opstart, så cirklen og Om-knappen faktisk ses */
        (function(){
            function showBoot(){
                try{
                    if (!odBootOverlayOn) {
                        odBootOverlayOn = true;
                        if (typeof odBootCardUpdate === 'function') odBootCardUpdate(0);
                        else { odBootCardEl(); var s = document.getElementById('od-bootscreen'); if (s) s.classList.add('obc-on','od-loading'); }
                        setTimeout(function(){ if (odBootOverlayOn) { try { odBootForceClose(); } catch(e) {} } }, 15000);
                    }
                }catch(e){}
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showBoot, {once:true});
            else showBoot();
        })();
        function odBootCardFinish(okState, cls, msg, extraHtml) {
            if (!odBootOverlayOn) return;
            const body = odBootCardEl();
            const screen = document.getElementById('od-bootscreen');
            if (screen) {
                const ok = cls === 'obc-ok', warn = cls === 'obc-warn';
                screen.classList.remove('od-loading', 'od-ok', 'od-warn', 'od-bad');
                screen.classList.add(ok ? 'od-ok' : (warn ? 'od-warn' : 'od-bad'));
                const verEl = screen.querySelector('.od-bs-ver');
                if (verEl) verEl.innerHTML = '<span class="obc-dim">' + esc(ok ? 'VERIFIED' : (warn ? 'WARNING' : 'FAILED')) + '</span> <span class="od-bs-dot">·</span> <strong>v' + esc(String(HUGIN_VERSION || '')) + '</strong>';
                const badge = screen.querySelector('.od-bs-badge-txt');
                if (badge) badge.textContent = ok ? 'ACCESS GRANTED' : (warn ? 'CHECK WARNINGS' : 'ACCESS DENIED');
                try { if (window.odRingApply) window.odRingApply(ok || warn ? 100 : 0, true); if (window.odRingLock) window.odRingLock(true); } catch (e) {}
                const fg = screen.querySelector('.od-bs-ring-fg');
                if (fg) fg.style.strokeDashoffset = '0';
                const rp = screen.querySelector('.od-bs-ring-pct');
                if (rp) rp.innerHTML = '100<small>%</small>';
                const label = screen.querySelector('.od-core-label');
                if (label) label.textContent = ok ? 'VERIFIED' : (warn ? 'WARNING' : 'FAILED');
                const sub = screen.querySelector('.od-core-sub');
                if (sub) sub.textContent = ok ? 'ALL SYSTEMS NOMINAL' : (warn ? 'REVIEW REQUIRED' : 'CHECK FAILED');
                const fill = screen.querySelector('.obc-fill');
                if (fill) fill.style.width = '100%';
                const pctEl = screen.querySelector('.obc-pct');
                if (pctEl) pctEl.textContent = '100%';
                const foot = screen.querySelector('.obc-foot-label');
                if (foot) foot.textContent = ok ? 'COMPLETE' : (warn ? 'COMPLETE WITH WARNINGS' : 'COMPLETE WITH ERRORS');
            }
            const icon = cls === 'obc-ok'
                ? '<svg class="obc-checksvg" viewBox="0 0 52 52" width="46" height="46" aria-hidden="true"><circle class="obc-c1" cx="26" cy="26" r="23" fill="none" stroke="currentColor" stroke-width="2.5"/><path class="obc-p1" d="M15 27l8 8 15-16" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
                : cls === 'obc-warn'
                    ? '<svg class="obc-checksvg" viewBox="0 0 52 52" width="46" height="46" aria-hidden="true"><path class="obc-c1" d="M26 9L47 45H5z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><path class="obc-p1" d="M26 22v9" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><circle cx="26" cy="38" r="2" fill="currentColor"/></svg>'
                    : '<svg class="obc-checksvg" viewBox="0 0 52 52" width="46" height="46" aria-hidden="true"><circle class="obc-c1" cx="26" cy="26" r="23" fill="none" stroke="currentColor" stroke-width="2.5"/><path class="obc-p1" d="M17 17l18 18" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><path class="obc-p2" d="M35 17L17 35" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/></svg>';
            body.innerHTML =
                '<div class="obc-check ' + cls + '">' + icon + '</div>' +
                '<div class="obc-verdict ' + cls + '">' + esc(msg) + '</div>' +
                (extraHtml ? '<div class="od-bs-problems">' + extraHtml + '</div>' : '') +
                odBootCardLines(100, true) +
                '<div class="od-bs-hint">' + esc((typeof updT === 'function' ? updT('upd-title') : '')) + ' <span aria-hidden="true">↗</span></div>';
            const box = screen ? screen.querySelector('.od-bs-box') : null;
            if (box) {
                box.style.cursor = 'pointer';
                box.title = (typeof updT === 'function') ? updT('upd-title') : '';
                box.onclick = function () { if (typeof odOpenUpdateModule === 'function') odOpenUpdateModule(); };
            }
            /* v9.115: ingen 3,8s-venten - 2-sekunders-deadlinen fra opstart lukker overlayet */
            odBcPhaseKey = null; /* v9.70: klar til naeste boot */
        }

        /* Progress-bar: opdaterer fyld og trin-tekst (pct 0-100) */
        function updProgress(pct) {
            const bar = document.getElementById('upd-progress');
            const wrap = document.getElementById('upd-progress-wrap');
            const txt = document.getElementById('upd-progress-txt');
            if (bar) bar.style.width = pct + '%';
            if (wrap) wrap.style.display = pct >= 100 ? 'none' : 'block';
            if (txt) {
                if (pct >= 100) { txt.style.display = 'none'; txt.textContent = ''; }
                else { txt.style.display = 'block'; txt.textContent = updT('prog-step') + ' ' + pct + '%'; }
            }
            /* v9.472: HUD-kernen, footer og ur opdateres uafhaengigt af fase */
            const clamped = Math.max(0, Math.min(100, pct));
            const hud = document.getElementById('od-bootscreen');
            if (hud) {
                const fg = hud.querySelector('.od-bs-ring-fg');
                if (fg) { const C = parseFloat(fg.getAttribute('stroke-dasharray')) || 552.92; fg.style.strokeDashoffset = String(C - C * clamped / 100); }
                const rp = hud.querySelector('.od-bs-ring-pct');
                if (rp) rp.innerHTML = clamped + '<small>%</small>';
                try { if (window.odRingApply) window.odRingApply(clamped); } catch (e) {}
                const fill = hud.querySelector('.obc-fill');
                if (fill) fill.style.width = clamped + '%';
                const pctEl = hud.querySelector('.obc-pct');
                if (pctEl) pctEl.textContent = clamped + '%';
                const clock = hud.querySelector('.obc-clock');
                if (clock) { const d = new Date(); clock.textContent = 'SYS ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0'); }
            }
            /* v9.50: boot-overlay opdateres - den gamle topbar-bootlog er fjernet fra soegesiden */
            if (pct < 100) odBootCardUpdate(pct);
            /* v9.07: logo-pillen viser logo+maskiner-status og fase live */
            const pill = document.getElementById('od-upd-pill');
            const ptxt = document.getElementById('od-upd-pill-txt');
            if (pill) {
                if (pct >= 100) {
                    pill.style.opacity = '0';
                    setTimeout(function () { pill.style.display = 'none'; }, 500);
                } else {
                    pill.style.display = 'flex';
                    pill.style.opacity = '1';
                    if (ptxt) {
                        const ph = pct >= 80 ? 'phase-api' : pct >= 60 ? 'phase-geo' : pct >= 40 ? 'phase-map' : 'phase-libs';
                        ptxt.textContent = updT('logo-upd') + ' ' + updT(ph) + ' · ' + pct + '%';
                    }
                }
            }
        }
        /* v9.50: boot faerdig - dom vises kun i overlay-boksen; topbar-bootlog er fjernet */
        /* v9.69: liste over tjenester med reelle fejl - vises i boot-overlayet under dommen,
           sá dommen aldrig star alene med en reference til tekst der ikke findes der */
        function updProblemList() {
            const out = [];
            if (!updLast) return out;
            if (!updLast.esri) out.push('Esri-fliser');
            if (updLast.ipwho !== 200 && updLast.ipwho !== 0) out.push('ipwho.is');
            if (updLast.dns !== 200 && updLast.dns !== 0) out.push('dns.google');
            if (updLast.wb && updLast.wb.via === 'proxy' && updLast.wb.status !== 200 && updLast.wb.status !== 0) out.push('Wayback Machine');
            if (updLast.censys && updLast.censys.via !== 'nocors' && [401, 403, 200, 0].indexOf(updLast.censys.status) === -1) out.push('Censys');
            if (updLast.shodan && updLast.shodan.via !== 'nocors' && [401, 403, 200, 0].indexOf(updLast.shodan.status) === -1) out.push('Shodan');
            (updLast.v968 || []).forEach(function (a, ix) {
                const meta = OD_V968_APIS[ix];
                if (!meta || !a) return;
                const st = a.status;
                if (!(st >= 200 && st < 500) && st !== 0) out.push(meta.n);
            });
            return out;
        }
        window.updProblemList = updProblemList;
        function odBootFinish(okState) {
            let cls = 'obc-ok', msg = '' + updT('all-upd') + ' · ' + odClock();
            if (updSummary) { cls = 'obc-warn'; msg = '' + updSummary; }
            else if (!okState) { cls = 'obc-bad'; msg = '' + updT('issues'); }
            let extra = '';
            if (cls !== 'obc-ok') {
                const probs = updProblemList();
                if (probs.length) extra = probs.map(function (n) { return '<div>• ' + esc(n) + '</div>'; }).join('');
            }
            try {
                var _scr = document.getElementById('od-bootscreen');
                if (_scr) _scr.classList.remove('od-loading');
                if (window.odRingApply) window.odRingApply(cls === 'obc-bad' ? 0 : 100, true);
                if (window.odRingLock) window.odRingLock(true);
            } catch (e) {}
            odBootCardFinish(okState, cls, msg, extra);
            /* v9.77: opdater statuslinjen under logoet */
            odVerCls = (cls === 'obc-warn') ? 'warn' : ((cls === 'obc-bad') ? 'bad' : 'ok');
            odLogoVerRender();
        }
        /* v9.77: versions- og opdateringsstatus under logoet - altid synlig, genbruger opdateringstjekkets domme */
        var odVerCls = null; /* null = boot/optjek i gang, ellers 'ok' | 'warn' | 'bad' */
        function odVerMsg() {
            if (odVerCls === 'warn') return (typeof updSummary !== 'undefined' && updSummary) ? updSummary : updT('issues');
            if (odVerCls === 'bad') return updT('issues');
            return updT('all-upd') + ' · ' + (typeof odClock === 'function' ? odClock() : '');
        }
        var odLogoTagline = false, odLogoTagTimer = null;
        function odLogoVerRender() {
            var wrap = document.getElementById('od-logo-ver');
            var txt = document.getElementById('od-logo-ver-txt');
            if (!wrap || !txt) return;
            var ver = (typeof HUGIN_VERSION !== 'undefined') ? ('v' + HUGIN_VERSION) : '';
            if (odVerCls) {
                /* v9.355: versions- og opdateringstidspunkt vises i 10 sek. efter tjekket, derefter "OSINT Engine" */
                if (!odLogoTagline && !odLogoTagTimer) {
                    odLogoTagTimer = setTimeout(function () { odLogoTagline = true; odLogoVerRender(); }, 10000);
                }
                wrap.title = odVerMsg();
                if (odLogoTagline) {
                    txt.textContent = 'OSINT Engine - Made in Denmark';
                    wrap.className = 'od-logo-ver od-ver-' + odVerCls + ' od-ver-tag';
                } else {
                    txt.textContent = ver + ' · ' + odVerMsg();
                    wrap.className = 'od-logo-ver od-ver-' + odVerCls;
                }
            } else if (typeof updIsRunning !== 'undefined' && updIsRunning) {
                txt.textContent = ver + ' · ' + updT('ver-updating');
                wrap.className = 'od-logo-ver od-ver-busy';
                wrap.title = updT('ver-updating');
            } else {
                /* v9.354: intet automatisk tjek ved boot -> vis kun version, ikke en evig "Opdaterer..." */
                txt.textContent = ver;
                wrap.className = 'od-logo-ver od-ver-idle';
                wrap.title = updT('upd-title');
            }
        }
        window.odLogoVerRender = odLogoVerRender;

        async function kørOpdateringstjek(fromButton) {
            const box = document.getElementById('upd-results');
            const verEl = document.getElementById('upd-version');
            if (verEl) verEl.textContent = 'Hugin v' + HUGIN_VERSION;
            if (updIsRunning) {
                /* Giv synlig feedback i stedet for at ignorere klikket stille */
                const msgEl = document.getElementById('upd-running-msg');
                if (fromButton && box) {
                    box.insertAdjacentHTML('afterbegin',
                        '<p id="upd-running-msg" style="color:var(--text-muted);">' + esc(updT('already-running')) + '</p>');
                    setTimeout(() => { const m = document.getElementById('upd-running-msg'); if (m && m.remove) m.remove(); }, 2500);
                }
                return;
            }
            updIsRunning = true;
            odBootOverlayOn = !fromButton; window.odBootOverlayOn = odBootOverlayOn;
            try { if (window.odRingLock) window.odRingLock(false); } catch (e) {}
            if (typeof updBadgeSet === 'function') updBadgeSet('run');
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations['en'];
            const startMsg = (dict['upd-checking'] || 'Tjekker…') + ' ' + odClock();
            box.innerHTML = '<p style="color:var(--text-muted);">' + esc(startMsg) + '</p>';
            updProgress(0);
            try {
                updSummary = '';
                updBad = false;
                const rows = await kørAlleTjek(!fromButton); /* v9.79: boot = kortere timeout i API-fasen */
                box.innerHTML = updVerdictHtml() + rows.join('');
                if (typeof updBadgeSet === 'function') updBadgeSet(!updSummary && !updBad ? 'ok' : (updSummary ? 'warn' : 'bad'));
            } catch (e) {
                box.innerHTML = '<p style="color:#ef4444;">' + esc(updT('err-check') + e.message + updT('retry')) + '</p>';
                if (typeof updBadgeSet === 'function') updBadgeSet('bad');
            }
            updProgress(100);
            odBootFinish(!updSummary && !updBad);
            updIsRunning = false;
        }

        /* Cache af seneste tjek-resultater, så sprogskift kan gengive uden nye kald */
        let updLast = null;

        async function checkWayback(ms) { /* v9.79: ms = timeout i ms */
            /* CDX sender ingen CORS-headers (testet nov. 2026): browseren kan ikke aflæse status direkte.
               Med proxyfelt udfyldt testes gennem proxyn (som Wayback-søgningen selv bruger);
               ellers no-cors-ping: fetch lykkes hvis serveren er opnåelig, fejler hvis nede/blokeret. */
            var pu = document.getElementById('api-proxy-url');
            var proxyUrl = pu ? pu.value.trim() : '';
            var target = 'https://web.archive.org/cdx/search/cdx?url=example.com&output=json&limit=1';
            if (proxyUrl) {
                return { via: 'proxy', status: await fetchStatus(proxyUrl + encodeURIComponent(target), undefined, ms) };
            }
            var tms = ms || 12000;
            var ctrl = new AbortController();
            var tid = setTimeout(function () { ctrl.abort(); }, tms); /* v9.79: timeout paa no-cors-pingen */
            try {
                await fetch(target, { mode: 'no-cors', signal: ctrl.signal });
                return { via: 'direct', status: 200 };
            } catch (e) {
                return { via: 'direct', status: 0 };
            } finally {
                clearTimeout(tid);
            }
        }

async function checkApiSmart(url, opts, ms) { /* v9.79: ms = timeout i ms (standard via fetchStatus) */
            /* Generisk API-test: 1) via proxyfelt hvis udfyldt, 2) direkte (laesbar hvis API-et sender CORS-headers),
               3) no-cors-ping hvis CORS blokerer: fetch lykkes hvis serveren er opnaaelig (status kan ikke aflaes).
               Censys sender ingen CORS-headers og POST+application/json udløser preflight, som fejler;
               i no-cors er application/json ikke tilladt, saa body sendes som text/plain. */
            var pu = document.getElementById('api-proxy-url');
            var proxyUrl = pu ? pu.value.trim() : '';
            if (proxyUrl) {
                return { via: 'proxy', status: await fetchStatus(proxyUrl + encodeURIComponent(url), opts, ms) };
            }
            var direct = await fetchStatus(url, opts, ms);
            if (direct !== 0) return { via: 'direct', status: direct };
            var tms = ms || 12000;
            var ctrl = new AbortController();
            var tid = setTimeout(function () { ctrl.abort(); }, tms); /* v9.79: no-cors-pingen havde INGEN timeout - crt.sh kunne haelnge i 40 sek. */
            try {
                var o = Object.assign({}, opts || {});
                o.mode = 'no-cors';
                o.signal = ctrl.signal;
                if (o.headers && o.headers['Content-Type'] === 'application/json') {
                    o.headers = Object.assign({}, o.headers, { 'Content-Type': 'text/plain' });
                }
                await fetch(url, o);
                return { via: 'nocors', status: 200 };
            } catch (e2) {
                return { via: 'nocors', status: 0 };
            } finally {
                clearTimeout(tid);
            }
        }

                /* v9.68: de 9 nye API-udbydere - sundhedstjek-URL + raekkenavn (egennavne, ingen i18n noedvendig).
                   fri = sand: endpoint er gratis og svarer uden noegle. */
                const OD_V968_APIS = [
                    { k: 'gcse',    n: 'Google Custom Search API', u: 'https://www.googleapis.com/customsearch/v1?key=test&cx=test&q=test', fri: false },
                    { k: 'brave',   n: 'Brave Search API', u: 'https://api.search.brave.com/res/v1/web/search?q=test', fri: false },
                    { k: 'hunter',  n: 'Hunter.io API', u: 'https://api.hunter.io/v2/domain-search?domain=example.com&api_key=test', fri: false },
                    { k: 'hibp',    n: 'Have I Been Pwned API', u: 'https://haveibeenpwned.com/api/v3/breaches', fri: false },
                    { k: 'dh',      n: 'DeHashed API', u: 'https://api.dehashed.com/search?query=test', fri: false },
                    { k: 'urlscan', n: 'URLScan.io API', u: 'https://urlscan.io/api/v1/search/?q=domain:example.com', fri: true },
                    { k: 'gn',      n: 'GreyNoise Community API', u: 'https://api.greynoise.io/v3/community/8.8.8.8', fri: false },
                    { k: 'ipinfo',  n: 'ipinfo.io API', u: 'https://ipinfo.io/8.8.8.8/json', fri: true },
                    { k: 'ripe',    n: 'RIPEstat / RDAP Whois', u: 'https://stat.ripe.net/data/whois/data.json?resource=8.8.8.8', fri: true }
                ];
                /* v9.87: RIPEstats whois-endpoint er pt. intermitterende ustabil (tilfaeldige
                   timeouts og 500-fejl hos RIPE selv). Eet fejlslaet kald taelles ikke som nede:
                   status 0 (timeout/CORS) eller 5xx giver eet ekstra forsog, foer raekken markeres rød. */
                async function checkApiRetry(url, ms) {
                    var r1 = await checkApiSmart(url, null, ms);
                    if (r1.status !== 0 && r1.status < 500) return r1;
                    var r2 = await checkApiSmart(url, null, ms);
                    return (r2.status !== 0 && r2.status < 500) ? r2 : r1;
                }
                window.checkApiRetry = checkApiRetry;
                async function kørAlleTjek(isBoot) { /* v9.79: isBoot sand ved opstart -> kortere API-timeout */
            /* v9.58-fix: updProgress kaldes nu FOER hvert trin, saa overlayets spinner
               staar paa den fase der reelt koerer. Foer stod "geolokation" aktiv i hele
               API-tjekket (op til 20 sek. pga. crt.sh-timeout), fordi signalet kom bagefter. */
            /* Biblioteker via jsDelivr */
            const [chartVer, leafletVer] = await Promise.all([jsdelivrVersion('chart.js'), jsdelivrVersion('leaflet')]);
            updProgress(40); /* 1/4 færdig: biblioteker -> kortfliser vises nu som aktiv */

            /* Kortfliser */
            const [esri, osm] = await Promise.all([
                checkImage('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/3/4/3'),
                checkImage('https://tile.openstreetmap.org/3/4/3.png')
            ]);
            updProgress(60); /* 2/4 færdig: kortfliser -> geolokation vises nu som aktiv */

            /* Geolokationstjenester */
            const [ipwho, dns] = await Promise.all([
                fetchStatus('https://ipwho.is/'),
                fetchStatus('https://dns.google/resolve?name=example.com&type=A')
            ]);
            updProgress(80); /* 3/4 færdig: geolokation -> API-endpoints vises nu som aktiv */

            /* API-endpoints: 401/403 = aktiv men kræver nøgle; 0 = CORS-blokering i browseren */
            /* v9.67: fremdrifts-kryb - bjaelken bevaeger sig synligt gennem hele API-fasen
               (crt.sh kan haelnge i op til 40 sek. med CORS-ping), saa den ikke ligner et stall */
            const apiStart = Date.now();
            const apiCreep = setInterval(function () {
                const sek = (Date.now() - apiStart) / 1000;
                updProgress(80 + Math.min(14, Math.floor(sek * 0.8)));
            }, 400);
            const apiMs = isBoot ? 5000 : 12000; /* v9.79: opstartstjek maa ikke lagge pga. langsomme endpoints */
            let apiRes;
            try {
                apiRes = await Promise.all([
                    checkApiSmart('https://crt.sh/?q=example.com&output=json', null, apiMs),
                    checkWayback(apiMs),
                    checkApiSmart('https://api.platform.censys.io/v3/global/search/query', { method: 'POST', headers: { 'Authorization': 'Bearer hugin-test', 'Content-Type': 'application/json' }, body: '{"query":"host.names: example.com","page_size":1}' }),
                    checkApiSmart('https://api.shodan.io/shodan/host/search?key=test&query=hostname:example.com'),
                    OD_V968_APIS.map(function (a) { return a.k === 'ripe' ? checkApiRetry(a.u, apiMs) : checkApiSmart(a.u, null, apiMs); })
                ].reduce(function (flat, x) { return flat.concat(x); }, []));
            } finally {
                clearInterval(apiCreep);
            }
            const [crt, wb, censys, shodan] = [apiRes[0], apiRes[1], apiRes[2], apiRes[3]];
            const v968 = apiRes.slice(4);
            updProgress(95); /* 4/4 færdig: API-endpoints - bjaelken naesten fuld mens resultatet bygges */

            /* v9.202: eksterne AI-tjenester pinges (no-cors, som Wayback) - status saettes paa knapperne i AI-fanen */
            const aiSvcRes = await Promise.all(aiSvcAll().map(function (sv) { return aiSvcPing(sv.u, isBoot ? 5000 : 10000); }));
            updLast = { chartVer, leafletVer, esri, osm, ipwho, dns, crt, wb, censys, shodan, v968: v968, ai: aiSvcRes };
            return buildUpdRows(updLast);
        }

        /* Bygger rækkerne ud fra cachede statusser – kaldes igen ved sprogskift (updT følger sproget) */
