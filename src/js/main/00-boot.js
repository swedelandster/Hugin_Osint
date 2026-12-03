
        let currentMode = 'single';
        let historyList = [];
        let rawApiItems = [];
        let osintChartInstance = null;

        function esc(value) {
            return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
        }
        window.odEsc = esc;
        /* v9.354: sikker indsaettelse af en vaerdi i en inline JS-streng inde i et HTML-attribut.
           esc() alene er IKKE nok: &#39; dekodes til ' af HTML-parseren, FOER JS-parseren ser strengen. */
        function jsAttr(value) {
            var s = String(value == null ? '' : value)
                .replace(/\\/g, '\\\\')
                .replace(/'/g, "\\'")
                .replace(/"/g, '\\"')
                .replace(/\r/g, '\\r')
                .replace(/\n/g, '\\n')
                .replace(/</g, '\\x3c');
            return esc(s);
        }
        window.odJsAttr = jsAttr;
        function odSafeHref(value) {
            const raw = String(value ?? '').trim();
            if (!raw) return '#';
            try {
                const url = new URL(raw, window.location.href);
                if (url.protocol === 'http:' || url.protocol === 'https:') return esc(url.href);
            } catch (e) { }
            return '#';
        }
        window.odSafeHref = odSafeHref;

        /* v9.131: sikker localStorage-adgang - privat browsing/Safari kan kaste ved direkte adgang */
        function odLsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
        /* v9.354: returnerer false naar lageret er fuldt, saa kaldere kan advare i stedet for at tabe data lydloest */
        function odLsSet(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
        function odLsDel(k) { try { window.localStorage.removeItem(k); } catch (e) { } }

        /* ===== v9.86: app-eget toast-system (erstatter native alert-bokse) ===== */
        function odToast(msg, type) {
            var wrap = document.getElementById('od-toast-wrap');
            if (!wrap) { wrap = document.createElement('div'); wrap.id = 'od-toast-wrap'; wrap.className = 'od-toast-wrap'; document.body.appendChild(wrap); }
            while (wrap.children.length >= 4) { wrap.removeChild(wrap.firstChild); }
            var t = document.createElement('div');
            t.className = 'od-toast ' + (type || 'info');
            t.textContent = String(msg == null ? '' : msg);
            wrap.appendChild(t);
            try { requestAnimationFrame(function () { t.classList.add('od-toast-in'); }); } catch (e) { t.classList.add('od-toast-in'); }
            setTimeout(function () {
                t.classList.remove('od-toast-in');
                setTimeout(function () { try { t.remove(); } catch (e) {} }, 300);
            }, 3400);
        }
        window.odToast = odToast;
        function odDict() {
            var l = document.getElementById('languageSelect');
            return translations[(l && l.value) || 'en'] || translations.en || {};
        }
        window.odDict = odDict;

        /* ===== v9.86: favorit-dorks ===== */
        var OD_FAV_KEY = 'opendork-favoritter-v1';
        function favLoad() { try { var a = JSON.parse(odLsGet(OD_FAV_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
        function favSave(a) { try { odLsSet(OD_FAV_KEY, JSON.stringify(a.slice(0, 50))); } catch (e) {} }
        function favAddFromOutput() {
            var d = odDict();
            var out = document.getElementById('dork-output');
            var dork = (out && out.getAttribute('data-active') === 'true') ? out.textContent.trim() : '';
            if (!dork) { odToast(d['msg-share-first'] || 'Gener\u00e9r f\u00f8rst en dork.', 'warn'); return; }
            var favs = favLoad();
            var first = dork.split('\n')[0].trim();
            if (favs.some(function (f) { return f.q === first; })) { odToast(d['fav-exists'] || 'Favoritten findes allerede.', 'warn'); return; }
            favs.unshift({ q: first, ts: new Date().toISOString() });
            favSave(favs);
            favRender();
            odToast(d['fav-saved'] || 'Favorit gemt', 'ok');
        }
        function favApply(q) {
            var inp = document.getElementById('dork-quick');
            if (inp && q) { inp.value = q; try { inp.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {} }
            odToast(odDict()['fav-applied'] || 'Favorit lagt i s\u00f8gefeltet', 'ok');
        }
        var favDelArmed = null, favDelTimer = null;
        function favDel(i) {
            var btns = document.querySelectorAll('#fav-list .fav-del');
            if (favDelArmed !== i) {
                if (favDelTimer) { clearTimeout(favDelTimer); favDelTimer = null; }
                if (favDelArmed !== null && btns[favDelArmed]) { btns[favDelArmed].classList.remove('armed'); }
                favDelArmed = i;
                if (btns[i]) { btns[i].classList.add('armed'); }
                favDelTimer = setTimeout(function () {
                    favDelArmed = null; favDelTimer = null;
                    var bs = document.querySelectorAll('#fav-list .fav-del');
                    if (bs[i]) { bs[i].classList.remove('armed'); }
                }, 3000);
                return;
            }
            var favs = favLoad();
            if (i >= 0 && i < favs.length) { favs.splice(i, 1); favSave(favs); }
            favDelArmed = null;
            if (favDelTimer) { clearTimeout(favDelTimer); favDelTimer = null; }
            favRender();
            odToast(odDict()['fav-deleted'] || 'Favorit slettet', 'info');
        }
        function favRender() {
            var box = document.getElementById('fav-list');
            if (!box) return;
            var d = odDict();
            var favs = favLoad();
            if (!favs.length) { box.innerHTML = '<div style="font-size:12.5px;color:var(--text-muted,#94a3b8);">' + (d['fav-empty'] || '') + '</div>'; return; }
            box.innerHTML = favs.map(function (f, i) {
                var q = String(f.q || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
                var txt = q.length > 90 ? q.slice(0, 90) + '\u2026' : q;
                return '<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid rgba(148,163,184,.15);">'
                    + '<span class="fav-q" style="flex:1;cursor:pointer;font-size:12.5px;word-break:break-word;" data-fav-i="' + i + '" title="' + (d['fav-click-hint'] || '') + '">' + txt + '</span>'
                    + '<button type="button" class="fav-del" data-fav-del="' + i + '" style="background:none;border:none;cursor:pointer;color:var(--text-muted,#94a3b8);font-size:13px;padding:2px 4px;">\u2716</button>'
                    + '</div>';
            }).join('');
            box.querySelectorAll('.fav-q').forEach(function (el) {
                el.onclick = function () { var i = parseInt(el.getAttribute('data-fav-i'), 10); var favs = favLoad(); if (favs[i]) { favApply(favs[i].q); } };
            });
            box.querySelectorAll('.fav-del').forEach(function (el) {
                el.onclick = function () { favDel(parseInt(el.getAttribute('data-fav-del'), 10)); };
 });
 }
 /* ===== v9.89-9.92: Bruger-fane – saml egne moduler med =====
 v9.92: pins gemmes som STABILE REFERENCER (card-id / overskriftens data-key) – ikke DOM-positioner.
 v1-lager (positions-uid'er) var skraevt: appen indsætter dynamisk indhold ved opstart, så indeks forskøv sig
           og gendannelse kunne flytte de forkerte moduler ind i fanen. Nyt lager (v2) starter tomt. */
        var OD_USER_KEY = 'opendork-usertab-v2';
        var odUserClearTmr = null;
        function odUserData() {
            try { var d = JSON.parse(odLsGet(OD_USER_KEY) || 'null'); if (d && Array.isArray(d.pins)) return d; } catch (e) {}
            return { name: '', pins: [] };
        }
        function odUserSave(d) { try { odLsSet(OD_USER_KEY, JSON.stringify(d)); } catch (e) {} }
        function odUserDict(key) {
            var lang = (document.getElementById('languageSelect') && document.getElementById('languageSelect').value) || 'da';
            try { if (typeof translations !== 'undefined' && translations[lang] && translations[lang][key]) return translations[lang][key]; } catch (e) {}
            return '';
        }
        /* v9.109: default-titlen ("Min fane" m.fl.) maa aldrig gemmes som et rigtigt navn */
        function odUserIsDefaultName(t) {
            var v = String(t == null ? '' : t).replace(/^/, '').trim();
            if (!v) return true;
            try {
                for (var lg in translations) {
                    var dv = translations[lg] && translations[lg]['tab-user'];
                    if (dv) { dv = String(dv).replace(/^/, '').trim(); if (v === dv) return true; }
                }
            } catch (e) { }
            return v === 'Min fane';
        }
        function odUserEmpty() {
            var list = document.getElementById('od-user-list');
            return !list || !list.children.length;
        }
        /* stabil reference: card-id eller overskriftens data-key (uafhængig af DOM-ordre) */
        function odUserRef(card) {
            if (!card) return null;
            if (card.id) return 'id:' + card.id;
            var head = card.querySelector('h3, summary');
            var k = null;
            if (head) {
                k = head.getAttribute('data-key');
                if (!k) { var inner = head.querySelector('[data-key]'); if (inner) k = inner.getAttribute('data-key'); }
            }
            return k ? 'key:' + k : null;
        }
        function odUserCards() {
            var out = [];
            document.querySelectorAll('main.workspace section.tab-content .card, main.workspace details.om-subsection > .card').forEach(function (card) {
                if (card.id === 'od-user-card' || card.id === 'od-case-card') return; /* v9.144: Sag er et fast arbejdsomraade, ikke et parameter-modul */
                var anc = (card.parentNode && card.parentNode.closest) ? card.parentNode.closest('.card') : null;
                if (anc && anc.id !== 'od-user-card') return; /* kun topniveau-kort (+ pinnede kort i user-listet) */
                if (!card.querySelector('h3, summary')) return;
                out.push(card);
            });
            return out;
        }
        function odUserByRef(ref) {
            if (!ref) return null;
            var cards = odUserCards();
            for (var i = 0; i < cards.length; i++) { if (odUserRef(cards[i]) === ref) return cards[i]; }
            return null;
        }
        /* v9.98: hjem = den faktiske forælder ved pin-tid (fx details.om-subsection med id), ikke bare sektionen */
        function odUserHome(card) {
            var n = card && card.parentNode;
            while (n && n.nodeType === 1 && n !== document.body) {
                if (n.id) return n.id;
                if (n.tagName === 'SECTION') return null;
                n = n.parentNode;
            }
            return null;
        }
        function odUserHomePut(card, p) {
            if (p && p.ref) odUserGhostDel(p.ref);
            /* hjem-sendelse: oprindeligt indeks først, derefter nabo-reference, ellers append */
            var home = (p.home && document.getElementById(p.home)) || document.querySelector('main.workspace');
            if (!home) return;
            var placed = false;
            if (typeof p.idx === 'number' && p.idx >= 0) {
                var sib = Array.prototype.slice.call(home.children).filter(function (x) { return x.nodeType === 1; });
                var ref = sib[p.idx] || null;
                if (ref && ref !== card) { home.insertBefore(card, ref); placed = true; }
                else if (!ref) { home.appendChild(card); placed = true; }
            }
            if (!placed) {
                var before = p.before ? odUserByRef(p.before) : null;
                if (before && before !== card && before.parentNode === home) home.insertBefore(card, before);
                else home.appendChild(card);
            }
        }
        /* v9.125: flyttet-ghost paa originalpladsen mens modulet er i Min-fanen */
        function odUserGhostDel(ref) {
            document.querySelectorAll('.od-moved-ghost').forEach(function (g) {
                if (!ref || g.getAttribute('data-od-ghost') === ref) g.remove();
            });
        }
        function odUserGhostAdd(card) {
            var ref = odUserRef(card);
            if (!ref || !card.parentNode) return;
            odUserGhostDel(ref);
            var g = document.createElement('div');
            g.className = 'od-moved-ghost';
            g.setAttribute('data-od-ghost', ref);
            var head = card.querySelector('h3, summary');
            var nm = head ? (head.textContent || '').replace(/^\s*\s*/, '').trim() : '';
            g.textContent = '' + (odUserDict('moved-to-min') || 'Flyttet til Min-fane') + (nm ? ': ' + nm : '');
            card.parentNode.insertBefore(g, card);
        }
        /* v9.97: FLIP-animation – kortet glider til sin nye plads i stedet for at hoppe */
        function odUserFlipSnap(card) {
            try {
                if (!card || !card.getBoundingClientRect) return function () {};
                var first = card.getBoundingClientRect();
                return function () {
                    var last = card.getBoundingClientRect();
                    var dx = first.left - last.left, dy = first.top - last.top;
                    if (!dx && !dy) return;
                    card.classList.add('od-flipping');
                    card.style.transition = 'none';
                    card.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
                    requestAnimationFrame(function () {
                        requestAnimationFrame(function () {
                            card.style.transition = 'transform .3s cubic-bezier(.22,.61,.36,1)';
                            card.style.transform = '';
                            setTimeout(function () { card.style.transition = ''; card.classList.remove('od-flipping'); }, 360);
                        });
                    });
                };
            } catch (e) { return function () {}; }
        }
        function odUserToggle(card, btn) {
            var d = odUserData();
            var ref = odUserRef(card);
            var flip = odUserFlipSnap(card);
            if (!ref) return;
            var pos = d.pins.findIndex(function (p) { return p.ref === ref; });
            if (pos >= 0) {
                var p = d.pins[pos];
                d.pins.splice(pos, 1);
                odUserSave(d);
                odUserGhostDel(ref);
                var home = (p.home && document.getElementById(p.home)) || document.querySelector('main.workspace');
                if (home && home !== card) odUserHomePut(card, p);
                if (btn) btn.classList.remove('pinned');
                flip();
            } else {
                var nxt = card.nextElementSibling;
                var nxtCard = (nxt && nxt.classList && nxt.classList.contains('card')) ? nxt : null;
                var idxEl = null;
                if (card.parentNode) {
                    var sib = Array.prototype.slice.call(card.parentNode.children).filter(function (x) { return x.nodeType === 1; });
                    idxEl = sib.indexOf(card);
                }
                d.pins.push({ ref: ref, home: odUserHome(card), before: nxtCard ? odUserRef(nxtCard) : null, idx: idxEl });
                odUserSave(d);
                odUserGhostAdd(card);
                var list = document.getElementById('od-user-list');
                if (list) list.appendChild(card);
                if (btn) btn.classList.add('pinned');
                flip();
            }
            var emp = document.getElementById('od-user-empty');
            if (emp) emp.style.display = odUserEmpty() ? 'block' : 'none';
        }
        function odUserPinSync() {
            var d = odUserData();
            d.pins.forEach(function (p) {
                var card = odUserByRef(p.ref);
                if (!card) return;
                var btn = card.querySelector('.od-pin-btn');
                if (btn) btn.classList.add('pinned');
            });
        }
        function odUserAddPinButtons() {
            odUserCards().forEach(function (card) {
                var head = card.querySelector('h3, summary');
                if (!head || head.querySelector('.od-pin-btn')) return;
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'od-pin-btn';
                btn.innerHTML = '<svg class="od-pin-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M16 9V4h1c.55 0 1-.45 1-1s-.45-1-1-1H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1V14H19v-2c-1.66 0-3-1.34-3-3z"/></svg>';
                btn.setAttribute('aria-label', 'pin');
                btn.addEventListener('click', function (e) {
                    e.preventDefault(); e.stopPropagation();
                    odUserToggle(card, btn);
                });
                head.insertBefore(btn, head.childNodes[0] || null);
            });
        }
        function odUserRestore() {
            var d = odUserData();
            var list = document.getElementById('od-user-list');
            if (!list) return;
            d.pins.forEach(function (p) {
                var card = odUserByRef(p.ref);
                if (card && card.parentNode !== list) {
                    var flip = odUserFlipSnap(card);
                    odUserGhostAdd(card);
                    list.appendChild(card);
                    flip();
                }
            });
            list.querySelectorAll('.od-pin-btn').forEach(function (b) { b.classList.add('pinned'); });
            var t = document.getElementById('od-user-title');
            var nm = odUserIsDefaultName((d.name || '').trim()) ? '' : (d.name || '').trim();
            odUserSetIconText(t, nm ? '' + nm : '');
            var emp = document.getElementById('od-user-empty');
            if (emp) emp.style.display = odUserEmpty() ? 'block' : 'none';
        }
        /*  Ryd-knap: to-trins (v9.85-konvention) */
        function odUserClear(btn) {
            if (!btn) return;
            if (!btn.classList.contains('armed')) {
                btn.classList.add('armed');
                btn.textContent = odUserDict('user-clear-confirm') || 'Klik igen for at tømme fane';
                clearTimeout(odUserClearTmr);
                odUserClearTmr = setTimeout(function () {
                    btn.classList.remove('armed');
                    btn.textContent = odUserDict('user-clear') || 'Ryd fane';
                }, 4000);
                return;
            }
            clearTimeout(odUserClearTmr);
            btn.classList.remove('armed');
            btn.textContent = odUserDict('user-clear') || 'Ryd fane';
            var d = odUserData();
            d.pins.slice().sort(function (a, b) {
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
            /* sikkerhedspas: ingen kort må blive hængende i Min fane */
            var list = document.getElementById('od-user-list');
            var ws = document.querySelector('main.workspace');
            if (ws) {
                Array.prototype.slice.call(list.children).forEach(function (c) {
                    if (c.nodeType === 1) { ws.appendChild(c); }
                });
            }
            odUserSave({ name: d.name, pins: [] });
            var emp = document.getElementById('od-user-empty');
            if (emp) emp.style.display = odUserEmpty() ? 'block' : 'none';
            if (typeof odToast === 'function') odToast(odUserDict('user-cleared') || 'Fanen er tømt – modulerne er sendt hjem', 'ok');
        }
        /* v9.95: Fane-sæt – gemte modulkombinationer til Min fane */
        var OD_USER_PRESETS = 'opendork-usertab-presets-v1';
        var odUserPresetDelTmr = null;
        function odUserPresets() {
            try { var p = JSON.parse(odLsGet(OD_USER_PRESETS) || 'null'); if (p && Array.isArray(p.sets)) return p; } catch (e) {}
            return { sets: [] };
        }
        function odUserPresetsSave(p) { try { odLsSet(OD_USER_PRESETS, JSON.stringify(p)); } catch (e) {} }
        function odUserPresetRender() {
            var sel = document.getElementById('od-user-preset-sel'); if (!sel) return;
            var keep = sel.value;
            var p = odUserPresets();
            sel.innerHTML = '';
            var o0 = document.createElement('option');
            o0.value = ''; o0.textContent = odUserDict('user-preset-none') || '– Fane-sæt –';
            sel.appendChild(o0);
            p.sets.forEach(function (st) {
                var o = document.createElement('option');
                o.value = st.name; o.textContent = st.name + ' (' + st.pins.length + ')';
                sel.appendChild(o);
            });
            if (keep && p.sets.some(function (st) { return st.name === keep; })) sel.value = keep;
            else sel.value = '';
        }
