        window.odBootHudTranslate = odBootHudTranslate;
        function odBootCardEl() {
            let screen = document.getElementById('od-bootscreen');
            if (!screen) {
                screen = document.createElement('div');
                screen.id = 'od-bootscreen';
                screen.className = 'od-bootscreen';
                document.body.appendChild(screen);
            }
            const globeSvg = '<svg viewBox="0 0 500 500" fill="none"><defs><radialGradient id="odgGlow" cx="50%" cy="45%" r="50%"><stop offset="0%" stop-color="rgba(34,211,238,.18)"/><stop offset="70%" stop-color="rgba(34,211,238,.05)"/><stop offset="100%" stop-color="rgba(34,211,238,0)"/></radialGradient></defs><circle cx="250" cy="250" r="235" fill="url(#odgGlow)"/><circle class="g-ring" cx="250" cy="250" r="210"/><circle class="g-ring" cx="250" cy="250" r="170" style="stroke:rgba(34,211,238,.12)"/><g class="g-spin"><ellipse class="g-grid" cx="250" cy="250" rx="210" ry="70"/><ellipse class="g-grid" cx="250" cy="250" rx="210" ry="120"/><ellipse class="g-grid" cx="250" cy="250" rx="210" ry="170"/><ellipse class="g-grid" cx="250" cy="250" rx="70" ry="210"/><ellipse class="g-grid" cx="250" cy="250" rx="120" ry="210"/><ellipse class="g-grid" cx="250" cy="250" rx="170" ry="210"/><line class="g-grid" x1="40" y1="250" x2="460" y2="250"/><line class="g-grid" x1="250" y1="40" x2="250" y2="460"/></g><g class="g-spin-rev"><path class="g-net" d="M95 210 C150 170, 210 165, 250 190 S350 235, 405 205"/><path class="g-net" d="M110 290 C165 325, 220 330, 265 305 S360 270, 400 295"/><path class="g-net2" d="M250 60 C300 110, 330 170, 320 250 S285 390, 250 440"/><path class="g-net2" d="M250 60 C200 110, 170 170, 180 250 S215 390, 250 440"/><path class="g-net" d="M130 150 C190 190, 310 190, 370 150"/><path class="g-net2" d="M130 350 C190 310, 310 310, 370 350"/><circle class="g-node" cx="95" cy="210" r="3.5"/><circle class="g-node c" cx="250" cy="190" r="3.5"/><circle class="g-node" cx="405" cy="205" r="3.5"/><circle class="g-node c" cx="110" cy="290" r="3.5"/><circle class="g-node" cx="265" cy="305" r="3.5"/><circle class="g-node c" cx="400" cy="295" r="3.5"/><circle class="g-node" cx="250" cy="60" r="3.5"/><circle class="g-node c" cx="320" cy="250" r="3.5"/><circle class="g-node" cx="250" cy="440" r="3.5"/><circle class="g-pulse" cx="250" cy="190" r="8"/><circle class="g-pulse" cx="320" cy="250" r="8" style="animation-delay:1s"/><circle class="g-pulse" cx="265" cy="305" r="8" style="animation-delay:1.8s"/></g></svg>';
            let globe = screen.querySelector('.od-bs-globe');
            if (!globe) {
                globe = document.createElement('div');
                globe.className = 'od-bs-globe';
                globe.setAttribute('aria-hidden', 'true');
                globe.innerHTML = globeSvg;
                screen.appendChild(globe);
            }
            let bgGlobe = document.getElementById('od-bg-globe');
            if (!bgGlobe) {
                bgGlobe = document.createElement('div');
                bgGlobe.id = 'od-bg-globe';
                bgGlobe.className = 'od-bg-globe';
                bgGlobe.setAttribute('aria-hidden', 'true');
                bgGlobe.innerHTML = globeSvg.replace(/odgGlow/g, 'odgGlowBg');
                document.body.appendChild(bgGlobe);
            }
            let box = screen.querySelector('.od-bs-box');
            if (!box) {
                box = document.createElement('div');
                box.className = 'od-bs-box';
                screen.appendChild(box);
            }
            let deco = box.querySelector('.od-bs-deco');
            if (!deco) {
                deco = document.createElement('div');
                deco.className = 'od-bs-deco';
                deco.setAttribute('aria-hidden', 'true');
                deco.innerHTML = '<span class="od-hud-corner tl"></span><span class="od-hud-corner tr"></span><span class="od-hud-corner bl"></span><span class="od-hud-corner br"></span>' +
                    '<div class="od-hud-rail left"></div><div class="od-hud-rail right"></div>' +
                    '<span class="od-hud-vlabel left">SIGINT</span><span class="od-hud-vlabel right">TRACE</span>' +
                    '<div class="od-hud-scan"></div>';
                box.insertBefore(deco, box.firstChild);
            }
            let brand = box.querySelector('.od-bs-brand');
            if (!brand) {
                brand = document.createElement('div');
                brand.className = 'od-bs-brand';
                const _lg = document.getElementById('od-logo-img');
                let src = '';
                if (_lg) {
                    src = _lg.getAttribute('data-src') || _lg.src || '';
                    if (!src && _lg.querySelector) {
                        const im = _lg.querySelector('image');
                        if (im) src = im.getAttribute('href') || im.getAttributeNS('http://www.w3.org/1999/xlink', 'href') || '';
                    }
                }
                let logoHtml = '';
                if (_lg && _lg.cloneNode) {
                    const clone = _lg.cloneNode(true);
                    const idMap = {};
                    clone.removeAttribute('id');
                    clone.removeAttribute('tabindex');
                    clone.setAttribute('aria-hidden', 'true');
                    clone.setAttribute('class', 'od-bs-logo-svg');
                    clone.querySelectorAll('[id]').forEach(function (n) { const old = n.id; idMap[old] = old + '-boot'; n.id = idMap[old]; });
                    clone.querySelectorAll('[clip-path],[fill],[stroke],[mask],[filter]').forEach(function (n) {
                        ['clip-path', 'fill', 'stroke', 'mask', 'filter'].forEach(function (attr) {
                            const v = n.getAttribute(attr);
                            if (v && v.indexOf('#') >= 0) n.setAttribute(attr, v.replace(/#([\w-]+)/g, function (m, id) { return idMap[id] ? '#' + idMap[id] : m; }));
                        });
                    });
                    logoHtml = '<span class="od-bs-logo">' + clone.outerHTML + '</span>';
                } else if (src) {
                    logoHtml = '<img src="' + src + '" alt="Hugin">';
                }
                if (src) { try { box.style.setProperty('--od-boot-logo', 'url("' + src + '")'); } catch (e) {} }
                brand.innerHTML = logoHtml +
                    '<div class="od-bs-meta">' + esc(odHudText().brand) + '</div>' +
                    '<div class="od-bs-ver"><span class="obc-dim">' + esc((typeof updT === 'function' ? updT('ver-updating') : odHudText().coreSub)) + '</span> <span class="od-bs-dot">·</span> <strong>v' + esc(String(HUGIN_VERSION || '')) + '</strong></div>' +
                    '<div class="od-bs-badge-wrap"><div class="od-bs-badge"><i></i><span class="od-bs-badge-txt">' + esc(odHudText().scanning) + '</span></div></div>';
                box.appendChild(brand);

                let ticks = '';
                for (let t = 0; t < 36; t++) {
                    const a = (t * 10) * Math.PI / 180;
                    const r1 = 94, r2 = (t % 3 === 0) ? 86 : 90;
                    ticks += '<line x1="' + (110 + Math.cos(a) * r1).toFixed(1) + '" y1="' + (110 + Math.sin(a) * r1).toFixed(1) + '" x2="' + (110 + Math.cos(a) * r2).toFixed(1) + '" y2="' + (110 + Math.sin(a) * r2).toFixed(1) + '" opacity="' + (t % 3 === 0 ? '.55' : '.22') + '"/>';
                }
                const stage = document.createElement('div');
                stage.className = 'od-bs-stage';
                stage.innerHTML =
                    '<div class="od-bs-core" aria-hidden="true">' +
                    '<svg class="od-core-svg" viewBox="0 0 220 220" fill="none">' +
                    '<defs><linearGradient id="odbsRingGrad" gradientUnits="userSpaceOnUse" x1="110" y1="22" x2="110" y2="198">' +
                    '<stop id="odbsRingStop0" offset="0" stop-color="#ff3b5c"/>' +
                    '<stop id="odbsRingStop1" offset="1" stop-color="#ff3b5c"/>' +
                    '</linearGradient></defs>' +
                    '<circle class="od-core-dash" cx="110" cy="110" r="104"/>' +
                    '<circle class="od-core-dash rev" cx="110" cy="110" r="99"/>' +
                    '<circle class="od-core-ring-bg" cx="110" cy="110" r="88"/>' +
                    '<circle class="od-bs-ring-fg" cx="110" cy="110" r="88" stroke="url(#odbsRingGrad)" stroke-dasharray="552.92" stroke-dashoffset="552.92" transform="rotate(-90 110 110)"/>' +
                    '<g class="od-core-cross"><line x1="18" y1="110" x2="202" y2="110"/><line x1="110" y1="18" x2="110" y2="202"/></g>' +
                    '<g class="od-core-ticks">' + ticks + '</g>' +
                    '<g class="od-core-sweep"><line x1="110" y1="22" x2="110" y2="84" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity=".55"/></g>' +
                    '</svg>' +
                    '<div class="od-core-grid"></div>' +
                    '<div class="od-core-orbit o1"><i></i><i></i><i></i></div>' +
                    '<div class="od-core-orbit o2"><i></i><i></i></div>' +
                    '<div class="od-core-scan"></div>' +
                    '<div class="od-bs-ring"><span class="od-bs-ring-pct">0<small>%</small></span><span class="od-core-label">' + esc(odHudText().coreLabel) + '</span><span class="od-core-sub">' + esc(odHudText().coreSub) + '</span></div>' +
                    '</div>' +
                    '<div class="od-bs-body"></div>';
                box.appendChild(stage);

                const footer = document.createElement('div');
                footer.className = 'od-bs-footer';
                footer.innerHTML =
                    '<div class="obc-bar"><div class="obc-fill" style="width:0%"></div></div>' +
                    '<div class="obc-foot"><span class="obc-foot-label">' + esc((typeof updT === 'function' ? updT('prog-step') : 'CHECKING')) + '</span>' +
                    '<span class="obc-hud-right"><span class="obc-clock"></span><span class="obc-pct">0%</span><span class="obc-cursor">●</span></span></div>';
                box.appendChild(footer);
            }
            let body = box.querySelector('.od-bs-body');
            if (!body) {
                body = document.createElement('div');
                body.className = 'od-bs-body';
                const stageEl = box.querySelector('.od-bs-stage');
                (stageEl || box).appendChild(body);
            }
            return body;
        }        window.odBootCardEl = odBootCardEl;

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
        /* v9.70: jump fix - before, the WHOLE overlay was rebuilt on every progress signal
           (every 400 ms in the API phase since v9.67), so the phase lines re-ran their
           slide-in animation and the spinner restarted constantly. Now it is rebuilt only on
           PHASE changes; otherwise just the bar width and percentage are corrected in place. */
        var odBcPhaseKey = null;
        /* v9.697: smooth, visual progress - ring, bar and percentage animate towards the next
           milestone instead of jumping (0 -> 40 -> 60 ...). Pure visual interpolation. */
        var odPctAnim = { shown: 0, target: 0, raf: 0, last: 0, start: 0 };
        function odPctPaint(v) {
            var screen = document.getElementById('od-bootscreen');
            if (!screen) return;
            var fg = screen.querySelector('.od-bs-ring-fg');
            if (fg) { var C = parseFloat(fg.getAttribute('stroke-dasharray')) || 552.92; fg.style.strokeDashoffset = String(C - C * v / 100); }
            var rp = screen.querySelector('.od-bs-ring-pct');
            if (rp) rp.innerHTML = Math.round(v) + '<small>%</small>';
            try { if (window.odRingApply) window.odRingApply(v); } catch (e) {}
            var fill = screen.querySelector('.obc-fill');
            if (fill) fill.style.width = v + '%';
            var pctEl = screen.querySelector('.obc-pct');
            if (pctEl) pctEl.textContent = Math.round(v) + '%';
        }
        function odPctStop() { if (odPctAnim.raf) cancelAnimationFrame(odPctAnim.raf); odPctAnim.raf = 0; odPctAnim.last = 0; }
        function odPctReset() { odPctStop(); odPctAnim.shown = 0; odPctAnim.target = 0; odPctAnim.start = 0; }
        function odPctTick(ts) {
            var a = odPctAnim;
            a.raf = 0;
            if (!odBootOverlayOn || window.odRingLocked) return; /* closed/finished: stop */
            if (!a.start) a.start = ts;
            var dt = a.last ? Math.min(120, ts - a.last) : 16;
            a.last = ts;
            /* Visual floor: creeps towards 96% over time so the ring is always moving,
               even while a real check waits for an answer. Real milestones win. */
            var floor = 96 * (1 - Math.exp(-(ts - a.start) / 1300));
            var goal = Math.max(a.target, floor);
            var diff = goal - a.shown;
            if (diff > 0.01) a.shown += diff * Math.min(1, dt / 200);
            odPctPaint(a.shown);
            if (document.getElementById('od-bootscreen') && a.shown < 99.5) a.raf = requestAnimationFrame(odPctTick);
        }
        function odPctGo(pct) {
            var a = odPctAnim;
            pct = Math.max(0, Math.min(100, Number(pct) || 0));
            if (pct > a.target) a.target = pct;
            if (!a.raf) { a.last = 0; a.raf = requestAnimationFrame(odPctTick); }
        }
        function odBootCardUpdate(pct) {
            if (pct <= 0) odPctReset();
            /* v9.539: a button-triggered update check must not reopen the boot overlay */
            if (!odBootOverlayOn) return;
            if (pct >= 100) {
                odPctStop(); odPctAnim.shown = 100; odPctAnim.target = 100;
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
                odPctGo(clamped);
                const clock = screen.querySelector('.obc-clock');
                if (clock) {
                    const d = new Date();
                    clock.textContent = 'SYS ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0');
                }
                const metaEl = screen.querySelector('.od-bs-meta'); if (metaEl) metaEl.textContent = odHudText().brand;
                const labEl = screen.querySelector('.od-core-label'); if (labEl) labEl.textContent = odHudText().coreLabel;
                const subEl = screen.querySelector('.od-core-sub'); if (subEl) subEl.textContent = odHudText().coreSub;
                const badge = screen.querySelector('.od-bs-badge-txt');
                if (badge) badge.textContent = odHudText().scanning;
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
        /* v9.115: close the overlay regardless of the check state - called from the 2-second deadline at startup */
        function odBootForceClose() {
            const screen = document.getElementById('od-bootscreen');
            if (!screen || !odBootOverlayOn) return;
            const minShow = 2600;
            const left = minShow - (Date.now() - (odBootShownAt || Date.now()));
            if (left > 0) { if (!odBootClosePending) { odBootClosePending = true; window.odBootClosePending = true; setTimeout(function(){ odBootClosePending = false; window.odBootClosePending = false; odBootForceClose(); }, left); } return; }
            const box = screen.querySelector('.od-bs-box');
            odPctStop();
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
        /* v9.730: replay the real preloader after the EULA is accepted, without reloading the app. */
        window.odBootReplay = function () {
            try {
                const screen = document.getElementById('od-bootscreen');
                if (!screen) return;
                odBootOverlayOn = true; window.odBootOverlayOn = true;
                odBootShownAt = Date.now(); window.odBootShownAt = odBootShownAt;
                odBootClosePending = false; window.odBootClosePending = false;
                odBcPhaseKey = null;
                screen.classList.remove('obc-fade', 'od-ok', 'od-warn', 'od-bad');
                const box = screen.querySelector('.od-bs-box');
                if (box) { box.onclick = null; box.style.cursor = ''; }
                if (window.odRingLock) window.odRingLock(false);
                odBootCardUpdate(0);
                setTimeout(function () { try { odBootCardUpdate(100); odBootForceClose(); } catch (e) {} }, 1600);
            } catch (e) {}
        };
        /* v9.486: show the preloader immediately at startup so the circle and About button are actually seen */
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
                if (verEl) verEl.innerHTML = '<span class="obc-dim">' + esc(ok ? odHudText().verified : (warn ? odHudText().warning : odHudText().failed)) + '</span> <span class="od-bs-dot">·</span> <strong>v' + esc(String(HUGIN_VERSION || '')) + (typeof HUGIN_OS_VERSION !== 'undefined' ? ' / OS v' + esc(String(HUGIN_OS_VERSION)) : '') + '</strong>';
                const badge = screen.querySelector('.od-bs-badge-txt');
                if (badge) badge.textContent = ok ? odHudText().granted : (warn ? odHudText().checkWarnings : odHudText().denied);
                odPctStop();
                try { if (window.odRingApply) window.odRingApply(ok || warn ? 100 : 0, true); if (window.odRingLock) window.odRingLock(true); } catch (e) {}
                const fg = screen.querySelector('.od-bs-ring-fg');
                if (fg) fg.style.strokeDashoffset = '0';
                const rp = screen.querySelector('.od-bs-ring-pct');
                if (rp) rp.innerHTML = '100<small>%</small>';
                const label = screen.querySelector('.od-core-label');
                if (label) label.textContent = ok ? odHudText().verified : (warn ? odHudText().warning : odHudText().failed);
                const sub = screen.querySelector('.od-core-sub');
                if (sub) sub.textContent = ok ? odHudText().nominal : (warn ? odHudText().review : odHudText().checkFailed);
                const fill = screen.querySelector('.obc-fill');
                if (fill) fill.style.width = '100%';
                const pctEl = screen.querySelector('.obc-pct');
                if (pctEl) pctEl.textContent = '100%';
                const foot = screen.querySelector('.obc-foot-label');
                if (foot) foot.textContent = ok ? odHudText().complete : (warn ? odHudText().completeWarn : odHudText().completeErr);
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
            /* v9.115: no 3.8s wait - the 2-second deadline from startup closes the overlay */
            odBcPhaseKey = null; /* v9.70: ready for the next boot */
        }

        /* Progress bar: updates fill and step text (pct 0-100) */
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
            /* v9.472: HUD core, footer and clock update independently of phase */
            const clamped = Math.max(0, Math.min(100, pct));
            const hud = document.getElementById('od-bootscreen');
            if (hud) {
                odPctGo(clamped);
                const clock = hud.querySelector('.obc-clock');
                if (clock) { const d = new Date(); clock.textContent = 'SYS ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0'); }
            }
            /* v9.50: boot overlay updated - the old topbar boot log has been removed from the search page */
            if (pct < 100) odBootCardUpdate(pct);
            /* v9.07: the logo pill shows logo+engine status and phase live */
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
        /* v9.50: boot finished - verdict shown only in the overlay box; topbar boot log removed */
        /* v9.69: list of services with real errors - shown in the boot overlay under the verdict,
           so the verdict is never alone with a reference to text that is not there */
        function updProblemList() {
            const out = [];
            if (!updLast) return out;
            if (!updLast.esri) out.push('Esri tiles');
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
            /* v9.77: update the status line under the logo */
            odVerCls = (cls === 'obc-warn') ? 'warn' : ((cls === 'obc-bad') ? 'bad' : 'ok');
            odLogoVerRender();
        }
        /* v9.77: version and update status under the logo - always visible, reuses the update check verdicts */
        var odVerCls = null; /* null = boot/check in progress, otherwise 'ok' | 'warn' | 'bad' */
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
                /* v9.355: version and update time are shown for 10 sec. after the check, then "local-first investigation workbench" */
                if (!odLogoTagline && !odLogoTagTimer) {
                    odLogoTagTimer = setTimeout(function () { odLogoTagline = true; odLogoVerRender(); }, 10000);
                }
                wrap.title = odVerMsg();
                if (odLogoTagline) {
                    txt.textContent = 'local-first investigation workbench - Made in Denmark';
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
                /* v9.354: no automatic check at boot -> show only the version, not an endless "Updating..." */
                txt.textContent = ver;
                wrap.className = 'od-logo-ver od-ver-idle';
                wrap.title = updT('upd-title');
            }
        }
