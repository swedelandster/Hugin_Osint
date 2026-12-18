        function odUserPresetRender() {
            var sel = document.getElementById('od-user-preset-sel'); if (!sel) return;
            var keep = sel.value;
            var p = odUserPresets();
            sel.innerHTML = '';
            var o0 = document.createElement('option');
            o0.value = ''; o0.textContent = odUserDict('user-preset-none') || '– Tab set –';
            sel.appendChild(o0);
            p.sets.forEach(function (st) {
                var o = document.createElement('option');
                o.value = st.name; o.textContent = st.name + ' (' + st.pins.length + ')';
                sel.appendChild(o);
            });
            if (keep && p.sets.some(function (st) { return st.name === keep; })) sel.value = keep;
            else sel.value = '';
        }
        function odUserPresetSaveNow() {
            var inp = document.getElementById('od-user-preset-name');
            var sel = document.getElementById('od-user-preset-sel');
            var name = (inp && inp.value.trim()) || (sel && sel.value) || '';
            if (!name) { if (typeof odToast === 'function') odToast(odUserDict('user-preset-need-name') || ' Give the set a name or choose a saved one', 'err'); return; }
            var d = odUserData();
            if (!d.pins.length) { if (typeof odToast === 'function') odToast(odUserDict('user-preset-empty-tab') || ' Pin some modules first', 'err'); return; }
            var p = odUserPresets();
            var copy = JSON.parse(JSON.stringify(d.pins));
            var found = null;
            for (var i = 0; i < p.sets.length; i++) { if (p.sets[i].name === name) { found = p.sets[i]; break; } }
            if (found) found.pins = copy;
            else p.sets.push({ name: name, pins: copy });
            odUserPresetsSave(p);
            odUserPresetRender();
            if (inp) inp.value = '';
            if (sel) sel.value = name;
            var dn = odUserData(); dn.name = name; odUserSave(dn);
            odUserTitleSync();
            if (typeof odToast === 'function') odToast(odUserDict('user-preset-saved') || 'Tab set saved', 'ok');
        }
        function odUserPresetLoad() {
            var sel = document.getElementById('od-user-preset-sel');
            if (!sel || !sel.value) return;
            var p = odUserPresets();
            var st = null;
            for (var i = 0; i < p.sets.length; i++) { if (p.sets[i].name === sel.value) { st = p.sets[i]; break; } }
            if (!st) return;
            /* send nuværende moduler hjem (som Ryd-knap) */
            var d = odUserData();
            d.pins.slice().sort(function (a, b) {
                return String(a.home || '').localeCompare(String(b.home || '')) || (typeof a.idx === 'number' ? a.idx : 999) - (typeof b.idx === 'number' ? b.idx : 999);
            }).forEach(function (pp) {
                var card = odUserByRef(pp.ref); if (!card) return;
                var flip = odUserFlipSnap(card);
                odUserHomePut(card, pp);
                var b = card.querySelector('.od-pin-btn'); if (b) b.classList.remove('pinned');
                flip();
            });
            odUserSave({ name: st.name, pins: JSON.parse(JSON.stringify(st.pins)) });
            odUserRestore();
            try { odUserAddPinButtons(); odUserPinSync(); } catch (e) {}
            odUserTitleSync();
            if (typeof odToast === 'function') odToast(odUserDict('user-preset-loaded') || 'Tab set loaded', 'ok');
        }
        /* v9.120: Eksport/import af Min-profilen som JSON-fil (navn + pins + alle gemte saet) */
        function odUserProfileExport() {
            var d = odUserData();
            var p = odUserPresets();
            if (!d.pins.length && !p.sets.length) { if (typeof odToast === 'function') odToast(odUserDict('user-profile-empty') || ' Intet at eksportere endnu', 'err'); return; }
            var data = { v: 1, app: 'hugin', navn: (d.name || ''), pins: d.pins, sets: p.sets };
            var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            var a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'hugin-fane-profil.json';
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
            if (typeof odToast === 'function') odToast(odUserDict('user-profile-exp-ok') || ' Profil eksporteret', 'ok');
        }
        window.odUserProfileExport = odUserProfileExport;
        function odUserProfileImportFile(input) {
            var f = input.files && input.files[0];
            if (!f) return;
            var reader = new FileReader();
            reader.onload = function () {
                try {
                    var data = JSON.parse(reader.result);
                    var setsOk = !data.sets || (Array.isArray(data.sets) && data.sets.every(function (st) { return st && typeof st.name === 'string' && Array.isArray(st.pins); }));
                    var pinsOk = !data.pins || (Array.isArray(data.pins) && data.pins.every(function (p) { return p && typeof p.ref !== 'undefined'; }));
                    if (!setsOk || !pinsOk) throw new Error('bad profile');
                    /* gemte saet flettes ind (importeret vinder ved samme navn) */
                    if (data.sets && data.sets.length) {
                        var p = odUserPresets();
                        data.sets.forEach(function (st) {
                            var found = null;
                            for (var i = 0; i < p.sets.length; i++) { if (p.sets[i].name === st.name) { found = p.sets[i]; break; } }
                            if (found) found.pins = st.pins; else p.sets.push({ name: st.name, pins: st.pins });
                        });
                        odUserPresetsSave(p);
                    }
                    /* aktiv fane: nuvaerende moduler sendes foerst hjem (som saet-indlaesning), derefter anvendes profilens navn+pins */
                    var cur = odUserData();
                    cur.pins.slice().sort(function (a, b) {
                        return String(a.home || '').localeCompare(String(b.home || '')) || (typeof a.idx === 'number' ? a.idx : 999) - (typeof b.idx === 'number' ? b.idx : 999);
                    }).forEach(function (pp) {
                        var card = odUserByRef(pp.ref); if (!card) return;
                        var flip = odUserFlipSnap(card);
                        odUserHomePut(card, pp);
                        var b = card.querySelector('.od-pin-btn'); if (b) b.classList.remove('pinned');
                        flip();
                    });
                    var nyPins = Array.isArray(data.pins) ? data.pins : [];
                    odUserSave({ name: (typeof data.navn === 'string' ? data.navn : ''), pins: nyPins });
                    odUserRestore();
                    try { odUserAddPinButtons(); odUserPinSync(); } catch (e) {}
                    odUserPresetRender();
                    odUserTitleSync();
                    var emp = document.getElementById('od-user-empty');
                    if (emp) emp.style.display = odUserEmpty() ? 'block' : 'none';
                    if (typeof odToast === 'function') odToast(odUserDict('user-profile-imp-ok') || ' Profil importeret', 'ok');
                } catch (e) {
                    if (typeof odToast === 'function') odToast(odUserDict('user-profile-imp-err') || 'Not a valid profile file', 'err');
                }
                input.value = '';
            };
            reader.readAsText(f);
        }
        window.odUserProfileImportFile = odUserProfileImportFile;
        /* v9.96: fanens titel foelger saettets navn med det samme (nav-linje + titel-span) */
        var odUserTitleTmr = null;
        function odUserPinIconHtml() {
            return '<svg class="odicon od-pin-ic" viewBox="0 0 24 24" width="1.05em" height="1.05em" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 9V4h1c.55 0 1-.45 1-1s-.45-1-1-1H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1V14H19v-2c-1.66 0-3-1.34-3-3z"/></svg>';
        }
        function odUserEsc(t) {
            var d2 = document.createElement('div');
            d2.textContent = String(t == null ? '' : t);
            return d2.innerHTML;
        }
        function odUserSetIconText(el, str) {
            if (!el) return;
            var t = String(str == null ? '' : str);
            var html = t.indexOf('') === 0
                ? odUserPinIconHtml() + odUserEsc(t.replace(/^\s*/, ''))
                : odUserEsc(t);
            if (el.innerHTML !== html) el.innerHTML = html;
        }
        function odUserTitleSync() {
            var d = odUserData();
            var name = (d.name || '').trim();
            if (odUserIsDefaultName(name)) name = '';
            /* v9.112: fane og titel er sprogneutrale - kun pin-symbolet, medmindre der er et eget navn */
            var t = document.getElementById('od-user-title');
            /* v9.693: the personal tab always has a readable label ("My Pins") instead of a bare pin icon */
            odUserSetIconText(t, ' ' + (name || 'My Pins'));
            var li = document.querySelector('#tab-user-li');
            odUserSetIconText(li, ' ' + (name || 'My Pins'));
            /* tooltip: egen navn = hvordan det fjernes; ellers hvad symbolet betyder (paa aktuelt sprog) */
            var tip = name ? (odUserDict('user-name-tip') || 'Custom tab name – clear the field to remove the name') : (odUserDict('tab-user') || 'My Pins');
            if (t) t.setAttribute('title', tip);
            /* v9.160: native title-tooltip på -fanen fjernet - den åbner et OS-tooltipvindue
               der kan 'låse' hover på fanerækken, så ⇕ (åbn/luk alt) ikke registreres bagefter */
            if (li) { li.removeAttribute('title'); li.setAttribute('aria-label', name || 'My Pins'); }
        }
        function odUserPresetDel(btn) {
            if (!btn) return;
            var sel = document.getElementById('od-user-preset-sel');
            if (!sel || !sel.value) { if (typeof odToast === 'function') odToast(odUserDict('user-preset-need-name') || ' Choose a saved set first', 'err'); return; }
            if (!btn.classList.contains('armed')) {
                btn.classList.add('armed');
                btn.textContent = odUserDict('user-preset-del-confirm') || 'Klik igen for at slette';
                clearTimeout(odUserPresetDelTmr);
                odUserPresetDelTmr = setTimeout(function () {
                    btn.classList.remove('armed');
                    btn.textContent = odUserDict('user-preset-del') || 'Delete set';
                }, 4000);
                return;
            }
            clearTimeout(odUserPresetDelTmr);
            btn.classList.remove('armed');
            btn.textContent = odUserDict('user-preset-del') || 'Delete set';
            var p = odUserPresets();
            var name = sel.value;
            p.sets = p.sets.filter(function (st) { return st.name !== name; });
            odUserPresetsSave(p);
            odUserPresetRender();
            /* v9.119: "Slet saet" sender alle pinnede moduler hjem til deres oprindelige pladser (samme logik som Roed fane) og rydder fane-navnet til pin-symbolet */
            var dd = odUserData();
            dd.pins.slice().sort(function (a, b) {
                return String(a.home || '').localeCompare(String(b.home || '')) || (typeof a.idx === 'number' ? a.idx : 999) - (typeof b.idx === 'number' ? b.idx : 999);
            }).forEach(function (p) {
                var card = odUserByRef(p.ref);
                if (!card) return;
                var flip = odUserFlipSnap(card);
                odUserHomePut(card, p);
                var b = card.querySelector('.od-pin-btn');
                if (b) b.classList.remove('pinned');
                flip();
            });
            /* sikkerhedspas: ingen kort maa blive haengende i Min fane */
            var dlist = document.getElementById('od-user-list');
            var ws = document.querySelector('main.workspace');
            if (ws && dlist) {
                Array.prototype.slice.call(dlist.children).forEach(function (c) {
                    if (c.nodeType === 1) { ws.appendChild(c); }
                });
            }
            odUserSave({ name: '', pins: [] });
            var tEl = document.getElementById('od-user-title');
            if (tEl) odUserSetIconText(tEl, '');
            odUserTitleSync();
            var empEl = document.getElementById('od-user-empty');
            if (empEl) empEl.style.display = odUserEmpty() ? 'block' : 'none';
            if (typeof odToast === 'function') odToast(odUserDict('user-preset-deleted') || 'Tab set deleted', 'ok');
        }
        var odUserPinTmr = null;
        function odUserWatch() {
            if (typeof MutationObserver === 'undefined') return;
            var mo = new MutationObserver(function () {
                clearTimeout(odUserPinTmr);
                odUserPinTmr = setTimeout(function () {
                    try { odUserAddPinButtons(); odUserPinSync(); odUserPresetRender(); odUserTitleSync(); if (window.odApplyTooltips) window.odApplyTooltips(odLsGet('dork_engine_lang') || 'en'); } catch (e) {}
                }, 120);
            });
            mo.observe(document.body, { childList: true, subtree: true });
        }
        function odUserInit() {
            try {
                odUserAddPinButtons();
                odUserPinSync();
                if (window.odApplyTooltips) { try { window.odApplyTooltips(odLsGet('dork_engine_lang') || 'en'); } catch (e2) {} }
                /* v9.116: ren boot - gemt fane-navn og pinnede moduler genoprettes IKKE ved start; lagret ryddes saa alt starter default. Gemte fane-saet (dropdown) bevares og kan loades manuelt. */
                try { odLsDel(OD_USER_KEY); } catch (e) {}
                odUserWatch();
                var t = document.getElementById('od-user-title');
                if (t) {
                    var saveName = function () {
                        var d = odUserData();
                        d.name = odUserIsDefaultName(t.textContent.trim()) ? '' : t.textContent.trim();
                        odUserSave(d);
                        odUserTitleSync(); /* v9.117: fanen opdateres med det samme ved blur-gem */
                    };
                    t.addEventListener('blur', saveName);
                    t.addEventListener('input', function () {
                        clearTimeout(odUserTitleTmr);
                        odUserTitleTmr = setTimeout(function () {
                            var d2 = odUserData(); d2.name = odUserIsDefaultName(t.textContent.trim()) ? '' : t.textContent.trim(); odUserSave(d2);
                            odUserTitleSync();
                        }, 200);
                    });
                    t.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); t.blur(); } });
                }
                var clr = document.getElementById('od-user-clear');
                if (clr) clr.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); odUserClear(clr); });
                odUserPresetRender();
                var selP = document.getElementById('od-user-preset-sel');
                if (selP) selP.addEventListener('change', function (e) { e.preventDefault(); odUserPresetLoad(); });
                var saveP = document.getElementById('od-user-preset-save');
                if (saveP) saveP.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); odUserPresetSaveNow(); });
                var delP = document.getElementById('od-user-preset-del');
                if (delP) delP.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); odUserPresetDel(delP); });
                var nameP = document.getElementById('od-user-preset-name');
                if (nameP) nameP.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); odUserPresetSaveNow(); } });
            } catch (e) { try { console.warn('odUserInit: ' + e.message); } catch (e2) {} }
        }
        window.odUserInit = odUserInit; window.odUserToggle = odUserToggle; window.odUserData = odUserData; window.odUserSave = odUserSave; window.odUserAddPinButtons = odUserAddPinButtons; window.odUserPinSync = odUserPinSync; window.odUserClear = odUserClear; window.odUserCards = odUserCards; window.odUserRef = odUserRef; window.odUserPresetRender = odUserPresetRender; window.odUserPresetSaveNow = odUserPresetSaveNow; window.odUserPresetLoad = odUserPresetLoad; window.odUserPresetDel = odUserPresetDel;
        /* ===== v9.154: ALLE kategorier/kort lukket pr. default (foldbare) + husk åbne kort ===== */
        (function () {
            var OD_FOLD_KEY = 'od-fold-open-v1';
            var OD_DORK_SEED_KEY = 'od-fold-dork-seeded-v1';
            function odFoldRefs() {
                try { return JSON.parse(localStorage.getItem(OD_FOLD_KEY) || '[]'); } catch (e) { return []; }
            }
            function odFoldSave(refs) {
                try { localStorage.setItem(OD_FOLD_KEY, JSON.stringify(refs)); } catch (e) {}
            }
            function odFoldRef(det) {
                try { return odUserRef(det); } catch (e) { return null; }
            }
            function odFoldTrack(det) {
                det.addEventListener('toggle', function () {
                    var ref = odFoldRef(det);
                    if (!ref) return;
                    var refs = odFoldRefs(), i = refs.indexOf(ref);
                    if (det.open && i < 0) { refs.push(ref); odFoldSave(refs); }
                    else if (!det.open && i >= 0) { refs.splice(i, 1); odFoldSave(refs); }
                });
            }
            function odFoldCard(card) {
                if (card.tagName !== 'DIV' || !card.classList.contains('card')) return null;
                if (card.id === 'od-user-card' || card.id === 'od-case-card') return null;
                if (card.closest('#case-tab, #er-map-tab')) return null; /* v9.209: sagspanelerne er app-UI, ikke foldbare info-kort - huginCaseRender() overskriver #hc-workspace, og uden denne linje slettes summary'en og browseren viser sin indbyggede kontrol ('Detaljer' i dansk Chrome). v9.210: ER-fanens kort er ligeledes app-UI - fold flyttede deres h3-titler ind i en summary-raekke, hvilket forskød titlerne i forhold til kortkasserne */
                /* v9.315: Dork-kortet er nu selv et details.card - ingen div-konvertering */
                var head = card.querySelector('h2, h3, summary, label[data-key]');
                if (!head) return null;
                var det = document.createElement('details');
                det.className = card.className;
                if (card.id) det.id = card.id;
                if (card.getAttribute('style')) det.setAttribute('style', card.getAttribute('style'));
                for (var ai = 0; ai < card.attributes.length; ai++) { var at = card.attributes[ai]; if (at.name.indexOf('data-') === 0) det.setAttribute(at.name, at.value); }
                var sum = document.createElement('summary');
                sum.style.cursor = 'pointer';
                if (head.tagName === 'SUMMARY') {
                    det.appendChild(head);
                } else {
                    sum.appendChild(head);
                    det.appendChild(sum);
                }
                card.parentNode.replaceChild(det, card);
                while (card.firstChild) det.appendChild(card.firstChild);
                odFoldTrack(det);
                return det;
            }
            function odFoldInit() {
                document.querySelectorAll('main.workspace section.tab-content div.card').forEach(function (card) {
                    odFoldCard(card);
                });
                document.querySelectorAll('main.workspace details.card, details.om-subsection').forEach(function (det) {
                    det.removeAttribute('open');
                    odFoldTrack(det);
                });
                /* v9.316: Dork-kortet var tidligere et altid åbent div.card. Saet det én gang i
                   listen over aabne kort; derefter bestemmer brugerens egen fold. */
                var seeded = false;
                try { seeded = localStorage.getItem(OD_DORK_SEED_KEY) === '1'; } catch (e) {}
                if (!seeded) {
                    var dork = document.getElementById('dork-gen-card');
                    var dref = dork ? odFoldRef(dork) : null;
                    if (dref) {
                        var seedRefs = odFoldRefs();
                        if (seedRefs.indexOf(dref) < 0) { seedRefs.push(dref); odFoldSave(seedRefs); }
                    }
                    try { localStorage.setItem(OD_DORK_SEED_KEY, '1'); } catch (e) {}
                }
                /* v9.357: alle moduler er lukkede ved opstart - gemte åbne moduler gendannes ikke */
                var open = [];
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(odFoldInit, 0); });
            else setTimeout(odFoldInit, 0);
        })();

        /* v9.346: Radius og Rute er et par - kun ét af de to kort kan vaere aabent */
        (function () {
            function odGeoPairGuard() {
                var a = document.getElementById('geo-card-radius'), b = document.getElementById('geo-card-route');
                if (!a || !b || a.tagName !== 'DETAILS' || b.tagName !== 'DETAILS') return;
                [[a, b], [b, a]].forEach(function (p) {
                    p[0].addEventListener('toggle', function () {
                        if (p[0].open && p[1].open) p[1].open = false;
                    });
                });
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(odGeoPairGuard, 1); });
            else setTimeout(odGeoPairGuard, 1);
        })();

        /* v9.400: Domænetjek og Visualping foldes kun af deres egen overskrift */
        (function () {
            function odNetFoldGuard() {
                var a = document.getElementById('od-net-card'), b = document.getElementById('od-vp-card');
                if (!a || !b || a.tagName !== 'DETAILS' || b.tagName !== 'DETAILS') return;
                [[a, b], [b, a]].forEach(function (pair) {
                    var self = pair[0], other = pair[1];
                    var sum = self.querySelector('summary');
                    if (!sum) return;
                    sum.addEventListener('click', function (e) {
                        if (e.target.closest && e.target.closest('.od-pin-btn')) return;
                        var keep = other.open;
                        setTimeout(function () { if (other.open !== keep) other.open = keep; }, 0);
                    }, true);
                });
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(odNetFoldGuard, 2); });
            else setTimeout(odNetFoldGuard, 2);
        })();

        /* ===== v9.155: hover-glimpse - "forstoerret tooltip" med glimt af indholdet i sammenlagte kort ===== */
        (function () {
            /* v9.177: glimt er kun til enheder med mus - paa touchskærme giver hover usynlige fejlklik */
            var canHover = !window.matchMedia || window.matchMedia('(hover: hover)').matches;
            if (!canHover) return;
            var tip = null, cur = null;
            function odGlimpseHide() {
                if (tip) { tip.remove(); tip = null; }
                cur = null;
            }
            function odGlimpseShow(sum) {
                var det = sum.parentElement;
                if (!det || det.tagName !== 'DETAILS' || !det.classList.contains('card') || det.open) return;
                /* klon indholdet som glimt: uden summary, uden tunge elementer, uden dublet-id'er */
                var inner = det.cloneNode(true);
                var s = inner.querySelector('summary'); if (s) s.remove();
                inner.removeAttribute('id'); inner.removeAttribute('class'); inner.removeAttribute('style');
                inner.setAttribute('open', ''); /* v9.156: klonen ER et details - uden open skjules indholdet og der kommer kun en 'detaljer'-knapperesten */
                inner.querySelectorAll('[id]').forEach(function (n) { n.removeAttribute('id'); });
                inner.querySelectorAll('script, iframe, canvas, video, audio, .od-moved-ghost').forEach(function (n) { n.remove(); });
                inner.querySelectorAll('[style]').forEach(function (n) { n.removeAttribute('style'); });
                var hasStuff = (inner.textContent || '').trim().length > 0 || inner.querySelector('img, button, input, select, textarea, svg');
                if (!hasStuff) return;
                tip = document.createElement('div');
                tip.className = 'od-glimpse';
                var wrap = document.createElement('div');
                wrap.className = 'od-glimpse-inner';
                wrap.appendChild(inner);
                tip.appendChild(wrap);
                document.body.appendChild(tip);
                /* placering: under overskriften, holdes inden for viewporten */
                var r = sum.getBoundingClientRect();
                var w = tip.offsetWidth, h = tip.offsetHeight;
                var left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
                var top = r.bottom + 7;
                if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 7);
                tip.style.left = left + 'px';
                tip.style.top = top + 'px';
                if (top < r.top) tip.classList.add('od-up'); /* v9.156: boblen staar over overskriften - halen peger ned */
                requestAnimationFrame(function () { if (tip) tip.classList.add('od-on'); });
            }
            document.addEventListener('mouseover', function (e) {
                var t = e.target;
                var sum = (t && t.closest) ? t.closest('summary') : null;
                if (sum && sum.parentElement && sum.parentElement.classList.contains('card') && !sum.parentElement.open && sum.closest('main.workspace')) {
                    if (cur === sum) return;
                    odGlimpseHide();
                    cur = sum;
                    odGlimpseShow(sum);
                } else if (cur && !(sum && cur === sum)) {
                    odGlimpseHide();
                }
            }, true);
            document.addEventListener('mouseout', function (e) {
                if (!cur) return;
                var to = e.relatedTarget;
                if (!to || !cur.contains(to)) odGlimpseHide();
            }, true);
            window.addEventListener('scroll', odGlimpseHide, true);
            document.addEventListener('click', odGlimpseHide, true);
            document.addEventListener('keydown', function (e) { if (e.key === 'Escape') odGlimpseHide(); }, true);

        /* ===== v9.241: CTRL+K KOMMANDOPALET (alle funktioner via tastatur) ===== */
        var odPalItems = [], odPalSel = 0;
        var odPalPulseEl = null, odPalPulseTimer = null;

        /* v9.697: filter pinned modules in My Pins */
        (function(){
            var defaultText = null;
            window.odUserFilter = function(q){
                var list = document.getElementById('od-user-list');
                if (!list) return;
                var emp = document.getElementById('od-user-empty');
                if (emp && defaultText === null) defaultText = emp.textContent;
                q = String(q || '').toLowerCase().trim();
                var shown = 0;
                Array.prototype.forEach.call(list.children, function(c){
                    if (c.nodeType !== 1) return;
                    var hit = !q || (c.textContent || '').toLowerCase().indexOf(q) >= 0;
                    c.style.display = hit ? '' : 'none';
                    if (hit) shown++;
                });
                if (!emp) return;
                if (q) { emp.style.display = shown ? 'none' : 'block'; emp.textContent = 'No pinned modules match this filter.'; }
                else { emp.textContent = defaultText || ''; emp.style.display = (typeof odUserEmpty === 'function' && odUserEmpty()) ? 'block' : 'none'; }
            };
        })();
