        function odSprogAnvend(lang) {
            var sel = document.getElementById('languageSelect');
            if (sel) sel.value = lang;
            skiftSprog(lang);
        }
        function odDetectCountryLang() {
            try {
                if (odLsGet('dork_engine_lang_manual') === '1') return; /* manuelt valg vinder */
                /* 1) Browser-/OS-sprog: foerste kandidat blandt de 6 vinder (synkront, ingen blink-effekt) */
                var cands = [];
                try { cands = (navigator.languages && navigator.languages.length) ? navigator.languages.slice() : []; } catch (e) { }
                if (!cands.length) { try { if (navigator.language) cands = [navigator.language]; } catch (e) { } }
                for (var i = 0; i < cands.length; i++) {
                    var p = String(cands[i] || '').toLowerCase().split('-')[0];
                    if (['da', 'en', 'de', 'es', 'zh', 'ru'].indexOf(p) !== -1) {
                        var selSync = document.getElementById('languageSelect');
                        if (selSync && selSync.value !== p) odSprogAnvend(p);
                        return;
                    }
                }
                /* 2) Landekode som sekundaert signal (ipwho.is, 6 sek. timeout) */
                var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
                var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 6000) : null;
                var startSel = document.getElementById('languageSelect');
                var startLang = startSel ? startSel.value : '';
                fetch('https://ipwho.is/', ctrl ? { signal: ctrl.signal } : {})
                    .then(function (r) { return r.json(); })
                    .then(function (d) {
                        if (timer) clearTimeout(timer);
                        /* v9.110: landetjek maa aldrig override et manuelt valg eller en
                           aendring brugeren har lavet, mens fetchet var i flugt */
                        if (odLsGet('dork_engine_lang_manual') === '1') return;
                        var cc = (d && d.country_code) || '';
                        var target = OD_LANG_CC[cc] || 'en';
                        var sel = document.getElementById('languageSelect');
                        if (sel && sel.value !== target && sel.value === startLang) odSprogAnvend(target);
                    })
                    .catch(function () { if (timer) clearTimeout(timer); }); /* fejl = engelsk default */
            } catch (e) { /* offline/bloeget fetch = engelsk default */ }
        }

        /* ===== v9.22: SVG-ikonsystem =====
           Alle emoji i UI erstattes runtime med konsistente streg-ikoner (stroke=currentColor,
           arver tekstfarven i baade moerkt og lyst tema). Kort + TreeWalker + MutationObserver:
           aendrer tekst nogen sted i DOM'en (ogsaa dynamiske beskeder), opdateres ikonerne automatisk. */
        const OD_ICON_SVG = {
            '\u26a0': '<path d="M12 3 2.5 20h19z"/><path d="M12 9v5"/><circle cx="12" cy="17.2" r="0.5" fill="currentColor" stroke="none"/>',
            '\u2713': '<path d="M4 12.5l5 5L20 6.5"/>',
            '\u2705': '<path d="M4 12.5l5 5L20 6.5"/>',
            '\u2714': '<path d="M4 12.5l5 5L20 6.5"/>',
            '\u2715': '<path d="M5 5l14 14M19 5L5 19"/>',
            '\u274c': '<path d="M5 5l14 14M19 5L5 19"/>',
            '\u2795': '<path d="M12 4v16M4 12h16"/>',
            '\u2699': '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M4.4 4.4l2.1 2.1M17.5 17.5l2.1 2.1M2.5 12h3M18.5 12h3M4.4 19.6l2.1-2.1M17.5 6.5l2.1-2.1"/>',
            '\u2139': '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r="0.6" fill="currentColor" stroke="none"/>',
            '\u2600': '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
            '\u{1F319}': '<path d="M20 13.5A8 8 0 1 1 10.5 4 6.5 6.5 0 0 0 20 13.5z"/>',
            '\u{1F30D}': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
            '\u{1F310}': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
            '\u{1F50D}': '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
            '\u{1F50E}': '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
            '\u{1F517}': '<path d="M9.5 14.5l5-5"/><path d="M7 12l-2.8 2.8a4 4 0 0 0 5.6 5.6L12.5 17.6"/><path d="M17 12l2.8-2.8a4 4 0 0 0-5.6-5.6L11.5 6.4"/>',
            '\u{1F4CB}': '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.5V3h6v1.5"/><path d="M9 10h6M9 14h6M9 18h4"/>',
            '\u{1F4BE}': '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 4v5h8V4"/><rect x="8" y="13" width="8" height="7"/>',
            '\u{1F5D1}': '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/><path d="M10 11v5M14 11v5"/>',
            '\u{1F4CA}': '<path d="M5 20V10M10 20V4M15 20V13M20 20V8"/>',
            '\u{1F4C8}': '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
            '\u{1F967}': '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/>',
            '\u{1F916}': '<rect x="5" y="8" width="14" height="11" rx="2.5"/><circle cx="9.5" cy="13" r="0.7" fill="currentColor" stroke="none"/><circle cx="14.5" cy="13" r="0.7" fill="currentColor" stroke="none"/><path d="M12 8V4M9 4h6"/><path d="M9 16.5h6"/>',
            '\u{1F4E1}': '<path d="M12 21V9M8.5 9a4 4 0 0 1 7 0"/><path d="M6 6a7.5 7.5 0 0 1 12 0"/><circle cx="12" cy="21" r="0.9" fill="currentColor" stroke="none"/>',
            '\u{1F4D6}': '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M20 18v3H6.5A2.5 2.5 0 0 1 4 18.5"/>',
            '\u{1F4E5}': '<path d="M4 13l2.5-8h11L20 13v6H4z"/><path d="M4 13h5l1 2h4l1-2h5"/>',
            '': '<path d="M12 20V5M5 12l7-7 7 7"/>',
            '': '<path d="M12 4v15M5 12l7 7 7-7"/>',
            '\u{1F9EC}': '<path d="M7 3c0 4 10 5 10 9M7 12c0 4 10 5 10 9M17 3c0 4-10 5-10 9M17 12c0 4-10 5-10 9"/>',
            '\u{1F4CD}': '<path d="M12 21s-6.5-5.5-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.5 12 21 12 21z"/><circle cx="12" cy="10" r="2.2"/>',
            '\u{1F511}': '<circle cx="8" cy="14" r="4"/><path d="M11 11L20 2M17 5l3 3M14 8l2.5 2.5"/>',
            '\u{1F510}': '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>',
            '\u{1F5C2}': '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M7 6v14"/>',
            '\u{1F4C1}': '<path d="M3 7a2 2 0 0 1 2-2h4l2.5 3H19a2 2 0 0 1 2 2v9H3z"/>',
            '\u{1F4C2}': '<path d="M3 7a2 2 0 0 1 2-2h4l2.5 3H19a2 2 0 0 1 2 2v9H3z"/><path d="M6 12h14l-2 6H4z"/>',
            '\u{1F4E6}': '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
            '\u{1F5FA}': '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
            '\u{1F9ED}': '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
            '\u{1F4A1}': '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9V18h7v-4.1A6 6 0 0 0 12 3z"/>',
            '\u{1F576}': '<rect x="3" y="9" width="7" height="5" rx="2"/><rect x="14" y="9" width="7" height="5" rx="2"/><path d="M10 11h4M3 9l2-3.5h4l1 3.5M21 9l-2-3.5h-4l-1 3.5"/>',
            '\u26a1': '<path d="M13 2L5 13h5l-1 9 8-11h-5z"/>',
            '\u2696': '<path d="M12 4v16M8 20h8M5 8h14M5 8l-2.5 5a3 3 0 0 0 5 0zM19 8l2.5 5a3 3 0 0 1-5 0z"/>',
            '\u{1F3C6}': '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 5H5a3 3 0 0 0 3 4M16 5h3a3 3 0 0 1-3 4"/><path d="M12 13v3M9 20h6l-.7-3h-4.6z"/>',
            '\u2709': '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
            '\u{1F369}': '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/>',
            '\u{1F3DB}': '<path d="M3 10l9-6 9 6H3z"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
            '\u{1F4C5}': '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
            '\u{1F4CF}': '<rect x="2.5" y="9" width="19" height="6" rx="1"/><path d="M6.5 9v3M10.5 9v3M14.5 9v3M18.5 9v3"/>',
            '\u{1F4D0}': '<path d="M4 20L20 4v16z"/><path d="M9 15h6"/>',
            '\u{1F4DE}': '<path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2.5 2C9.5 19 5 14.5 3 6.5A2 2 0 0 1 5 4z"/>',
            '\u{1F504}': '<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 3v4h-4"/>',
            '\u{1F5A8}': '<path d="M7 8V4h10v4"/><rect x="4" y="8" width="16" height="8" rx="2"/><rect x="7" y="14" width="10" height="6"/>',
            '\u{1F5BC}': '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M3 17l5-5 4 4 3-3 6 6"/>',
            '\u{1F680}': '<path d="M12 2c3.5 2 5.5 5.5 5.5 9L12 15.5 6.5 11c0-3.5 2-7 5.5-9z"/><circle cx="12" cy="9" r="1.6"/><path d="M9 14l-2 5 3-1.5M15 14l2 5-3-1.5"/>',
            '\u{1F9EA}': '<path d="M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3"/><path d="M8 3h8M7.5 14h9"/>',
            '\u{1F3AF}': '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
            '\u{1F4F1}': '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
            '\u{1F4E4}': '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 20v-4h16v4"/>',
            '\u{1F4E5}': '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 20v-4h16v4"/>',
            '\u{1F552}': '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
            '\u2753': '<path d="M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4"/><circle cx="12" cy="17.5" r="0.6" fill="currentColor" stroke="none"/>',
            '\u{1F4E6}': '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
            '\u{1F512}': '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>',
            '\u{1F513}': '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 7.5-1.9"/>',
            '\u{1F194}': '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="8" cy="12" r="1.8"/><path d="M11.5 10h6M11.5 14h4"/>',
            '\u{1F3E6}': '<path d="M3 10l9-6 9 6H3z"/><path d="M5 10v8M9.7 10v8M14.3 10v8M19 10v8M3 20h18"/>',
            '\u{1F6E1}': '<path d="M12 3l7 3v5c0 4.5-3 7.8-7 10-4-2.2-7-5.5-7-10V6z"/>',
            '\u2716': '<path d="M5 5l14 14M19 5L5 19"/>',
            '\u{1F4CC}': '<path d="M16 9V4h1c.55 0 1-.45 1-1s-.45-1-1-1H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1V14H19v-2c-1.66 0-3-1.34-3-3z"/>',
            '\u{1F4C4}': '<path d="M6 2.5h8l4 4v13a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19.5z"/><path d="M14 2.5V7h4"/><path d="M9 12h6M9 15.5h6"/>',
            '\u270F': '<path d="M4 20l1-4L16.5 4.5a2 2 0 0 1 3 3L8 19z"/><path d="M14.5 6.5l3 3"/>',
            '\u{1F44D}': '<path d="M7 10.5h3.2L12 4a2 2 0 0 1 2 2v3h4.6a1.4 1.4 0 0 1 1.4 1.7l-1.3 6.8A2 2 0 0 1 16.7 19H7z"/><path d="M4 10.5h3V21H4z"/>',
            '\u{1F44E}': '<path d="M17 13.5h-3.2L12 20a2 2 0 0 1-2-2v-3H5.4a1.4 1.4 0 0 1-1.4-1.7l1.3-6.8A2 2 0 0 1 7.3 5H17z"/><path d="M20 13.5h-3V3h3z"/>',
            '\u{1F4F6}': '<path d="M5 19h-.01M10 19a1 1 0 0 0 0-5M15 19a1 1 0 0 0 0-10M20 19a1 1 0 0 0 0-15"/>',
            '\u{1F195}': '<path d="M12 4l2.2 5.8L20 12l-5.8 2.2L12 20l-2.2-5.8L4 12l5.8-2.2z"/>',
            '\u{1F9F9}': '<path d="M19 3l-6 6M13 9l-7.5 7.5a2.1 2.1 0 0 0 3 3L16 12M5 19l-2 2"/>',
            '\u{1F4DD}': '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
            '\u{1F527}': '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.8-.8-.8-2.8z"/>',
            '': '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M10 2h4M12 2v3"/>',
            '\u{1F578}': '<circle cx="12" cy="12" r="2"/><path d="M12 3v7M12 14v7M3 12h7M14 12h7M5.6 5.6l4.9 4.9M13.5 13.5l4.9 4.9M18.4 5.6l-4.9 4.9M10.5 13.5l-4.9 4.9"/>',
            '\u{1F575}': '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"/>',
            '\u{1F33E}': '<path d="M12 22V8M12 8c-2-1-3-3-3-5 2 1 3 3 3 5zM12 8c2-1 3-3 3-5-2 1-3 3-3 5zM12 13c-2-1-3-3-3-5 2 1 3 3 3 5zM12 13c2-1 3-3 3-5-2 1-3 3-3 5z"/>',
            '\u{1F3F7}': '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.5"/>',
            '\u{1F4E7}': '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
            '\u{1F52C}': '<path d="M7 21h10M12 21v-4"/><rect x="9" y="4" width="6" height="11" rx="1"/><path d="M12 15h-3"/>',
            '\u{1F50C}': '<path d="M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4"/>',
            '\u{1F39B}': '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
            '\u{1F570}': '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="13" r="4"/><path d="M12 11v2l1 1"/>',
            '\u{1F3AC}': '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 6l3-3M9 6l3-3M15 6l3-3M3 10h18"/>',
            '\u270D': '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
            '\u{1F6E0}': '<path d="M14.5 6.5a4 4 0 0 0-5.4 5L4 16.6 7.4 20l5.1-5.1a4 4 0 0 0 5-5.4l-2.7 2.7-2.4-2.4z"/>',
            '\u{1F9F0}': '<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M9 9V6h6v3M3 13.5h18"/>',
            '\u{1F558}': '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l-3.5 2"/>',
            '\u{1F554}': '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l-3.5 2"/>',
            '\u{1F40D}': '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9.5l3 2.5-3 2.5M12.5 15h4.5"/>',
            '': '<path d="m12 3 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3-5.8 3 1.1-6.5L2.6 9.8l6.5-.9z"/>',
            '\u{1F36A}': '<circle cx="12" cy="12" r="9"/><circle cx="9" cy="9.5" r="0.6" fill="currentColor" stroke="none"/><circle cx="14.5" cy="10" r="0.6" fill="currentColor" stroke="none"/><circle cx="10" cy="14.5" r="0.6" fill="currentColor" stroke="none"/><circle cx="15" cy="14" r="0.6" fill="currentColor" stroke="none"/>',
        };
        const OD_ICON_KEYS = Object.keys(OD_ICON_SVG).filter(function (k) { return k.length > 0; });
        const OD_ICON_RE = new RegExp('(?:' + OD_ICON_KEYS.join('|') + ')', 'g');
        const OD_ICON_TEST = new RegExp('(?:' + OD_ICON_KEYS.join('|') + ')');
        const OD_ICON_SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|SELECT|OPTION|NOSCRIPT|CANVAS|SVG|TITLE)$/;
        function odIconSvg(ch) {
            const p = OD_ICON_SVG[ch];
            if (!p) return null;
            return '<svg class="odicon" viewBox="0 0 24 24" width="1.05em" height="1.05em" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
        }
        function odIconReplaceTextNode(node) {
            const txt = node.nodeValue;
            if (!txt || !node.parentNode || !OD_ICON_TEST.test(txt)) return;
            const frag = document.createDocumentFragment();
            let last = 0, m;
            OD_ICON_RE.lastIndex = 0;
            while ((m = OD_ICON_RE.exec(txt)) !== null) {
                if (m.index > last) frag.appendChild(document.createTextNode(txt.slice(last, m.index)));
                const hold = document.createElement('span');
                hold.innerHTML = odIconSvg(m[0].replace('', ''));
                while (hold.firstChild) frag.appendChild(hold.firstChild);
                last = m.index + m[0].length;
            }
            if (last < txt.length) frag.appendChild(document.createTextNode(txt.slice(last)));
            node.parentNode.replaceChild(frag, node);
        }
        function odIconifyDom(root) {
            if (!root || !document.createTreeWalker) return;
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
                acceptNode: function (n) {
                    const p = n.parentNode;
                    if (!p || OD_ICON_SKIP.test(p.nodeName)) return NodeFilter.FILTER_REJECT;
                    return OD_ICON_TEST.test(n.nodeValue || '') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
                }
            });
            const nodes = [];
            while (walker.nextNode()) nodes.push(walker.currentNode);
            for (var i = 0; i < nodes.length; i++) odIconReplaceTextNode(nodes[i]);
        }
        let odIconTimer = null;
        const OD_ICON_MO = new MutationObserver(function () {
            if (odIconTimer) clearTimeout(odIconTimer);
            odIconTimer = setTimeout(function () { odIconifyDom(document.body); }, 120);
        });
        odIconifyDom(document.body);
        if (document.body) OD_ICON_MO.observe(document.body, { childList: true, subtree: true, characterData: true });

        /* v9.204: sorterer preset-kategoriernes optgroups alfabetisk efter det aktive sprogs labels */
        function odSortPresets(){
            const sel = document.getElementById('dork-preset-category');
            if (!sel) return;
            const groups = Array.prototype.slice.call(sel.querySelectorAll('optgroup'));
            groups.sort(function(a, b){
                const la = a.getAttribute('label') || '', lb = b.getAttribute('label') || '';
                return la.localeCompare(lb, undefined, { sensitivity: 'base', numeric: true });
            });
            groups.forEach(function(g){ sel.appendChild(g); });
        }
        window.odSortPresets = odSortPresets;

        /* ===== v9.323: Huskeliste / noter - flydende panel, gemmes lokalt ===== */
        (function () {
            var KEY = 'od-memo-v1';
            var st = { items: [], text: '', open: false, min: false, x: 0, y: 0, status: 'memo-status-idle' };
            var drag = null;
            function q(id) { return document.getElementById(id); }
            function dict() {
                var sel = q('languageSelect');
                var lg = sel ? sel.value : 'da';
                return (typeof translations !== 'undefined' && translations[lg]) || {};
            }
            function d(k, fb) { var v = dict()[k]; return v || fb || k; }
            function load() {
                try {
                    var j = JSON.parse(localStorage.getItem(KEY) || 'null');
                    if (j && typeof j === 'object') {
                        st.items = Array.isArray(j.items) ? j.items : [];
                        st.text = String(j.text || '');
                        st.open = false; st.min = false; /* v9.612: panel state is per session – never reopen after a reload */
                        st.x = Number(j.x) || 0; st.y = Number(j.y) || 0;
                    }
                } catch (e) { }
            }
            function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } }
            function status(k) { st.status = k; save(); var el = q('od-memo-status'); if (el) el.textContent = d(k); }
            function allText() {
                var lines = [];
                st.items.forEach(function (it) { lines.push((it.done ? '[x] ' : '[ ] ') + it.text); });
                if (st.text.trim()) lines.push(st.text.trim());
                return lines.join('\n');
            }
            function place() {
                var p = q('od-memo-panel');
                if (!p) return;
                p.style.left = (st.x || Math.max(8, window.innerWidth - 356)) + 'px';
                p.style.top = (st.y || 110) + 'px';
            }
            function render() {
                var p = q('od-memo-panel');
                if (!p) return;
                p.hidden = !st.open;
                p.classList.toggle('od-memo-min', st.min);
                var list = q('od-memo-list');
                if (list) {
                    list.innerHTML = '';
                    if (!st.items.length) {
                        var li0 = document.createElement('li');
                        li0.className = 'od-memo-empty'; li0.textContent = d('memo-empty');
                        list.appendChild(li0);
                    } else {
                        st.items.forEach(function (it, i) {
                            var li = document.createElement('li');
                            li.className = 'od-memo-item' + (it.done ? ' done' : '');
                            var cb = document.createElement('input');
                            cb.type = 'checkbox'; cb.checked = !!it.done;
                            cb.onchange = function () { st.items[i].done = cb.checked; save(); render(); };
                            var sp = document.createElement('span'); sp.textContent = it.text;
                            var rm = document.createElement('button');
                            rm.type = 'button'; rm.className = 'od-memo-del'; rm.textContent = '';
                            rm.title = d('memo-remove');
                            rm.onclick = function () { st.items.splice(i, 1); save(); render(); };
                            li.appendChild(cb); li.appendChild(sp); li.appendChild(rm);
                            list.appendChild(li);
                        });
                    }
                }
                var ta = q('od-memo-text');
                if (ta && ta.value !== st.text) ta.value = st.text;
                var add = q('od-memo-add');
                if (add) add.placeholder = d('memo-add-ph');
                var stt = q('od-memo-status');
                if (stt) stt.textContent = d(st.status);
                var btn = q('od-memo-btn');
                if (btn) {
                    var tip = d('memo-btn-tip');
                    btn.setAttribute('aria-label', tip);
                }
                place();
            }
            function activeCase() {
                try {
                    if (typeof window.huginCaseActiveId === 'function') {
                        var modern = window.huginCaseActiveId();
                        if (modern) return { modern: true, id: modern };
                    }
                    if (typeof odCaseFind === 'function' && typeof odLsGet === 'function') {
                        var c = odCaseFind(odLsGet('od-case-active'));
                        if (c) return { modern: false, id: c.id };
                    }
                } catch (e) { }
                return null;
            }
            window.odMemoRender = render;
            window.odMemoToggle = function () { st.open = !st.open; save(); render(); if (st.open) { var a = q('od-memo-add'); if (a) a.focus(); } };
            window.odMemoMin = function () { st.min = !st.min; save(); render(); };
            window.odMemoClose = function () { st.open = false; save(); render(); };
            window.odMemoText = function (el) { st.text = String(el ? el.value : ''); save(); };
            window.odMemoAdd = function () {
                var inp = q('od-memo-add');
                var v = inp ? inp.value.trim() : '';
                if (!v) return;
                st.items.push({ id: Date.now() + Math.random(), text: v.slice(0, 300), done: false });
                inp.value = ''; save(); render();
            };
            window.odMemoClear = function () {
                st.items = []; st.text = '';
                var ta = q('od-memo-text'); if (ta) ta.value = '';
                status('memo-cleared'); render();
            };
            window.odMemoToCase = function () {
                var txt = allText();
                if (!txt) { status('memo-empty-send'); return; }
                var c = activeCase();
                if (!c) { status('memo-no-case'); return; }
                var ok = false;
                try {
                    if (c.modern && typeof window.huginCaseCapture === 'function') {
                        ok = window.huginCaseCapture('Memo', txt.slice(0, 300), 'Huskeliste', '', true);
                    } else if (!c.modern && typeof odCaseLog === 'function') {
                        ok = odCaseLog('Memo', txt.slice(0, 300), 'Huskeliste');
                    }
                } catch (e) { }
                status(ok ? 'memo-sent' : 'memo-no-case');
            };
            window.odMemoSync = function () {
                var c = activeCase();
                if (!c) { status('memo-no-case'); return; }
                var ok = false;
                try {
                    if (c.modern && typeof window.huginCaseNoteAdd === 'function') {
                        ok = window.huginCaseNoteAdd(allText().slice(0, 5000));
                    } else if (!c.modern && typeof odCaseNoterGem === 'function') {
                        odCaseNoterGem(allText().slice(0, 8000)); ok = true;
                    }
                } catch (e) { }
                status(ok ? 'memo-synced' : 'memo-no-case');
            };
            document.addEventListener('keydown', function (e) {
                if (e.altKey && e.ctrlKey && !e.metaKey && !e.shiftKey && (e.key === 'n' || e.key === 'N')) {
                    e.preventDefault(); odMemoToggle(); return;
                }
                if (e.key === 'Escape' && st.open) {
                    var pal = q('od-palette');
                    if (!pal || pal.hidden) odMemoClose();
                }
            });
            (function () {
                function init() {
                    load(); render();
                    var head = q('od-memo-head');
                    if (head) {
                        head.addEventListener('mousedown', function (e) {
                            if (e.target && e.target.closest && e.target.closest('button')) return;
                            var p = q('od-memo-panel'); if (!p) return;
                            var r = p.getBoundingClientRect();
                            drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
                            e.preventDefault();
                        });
                        document.addEventListener('mousemove', function (e) {
                            if (!drag) return;
                            st.x = Math.max(4, Math.min(window.innerWidth - 60, e.clientX - drag.dx));
                            st.y = Math.max(4, Math.min(window.innerHeight - 60, e.clientY - drag.dy));
                            place();
                        });
                        document.addEventListener('mouseup', function () { if (drag) { drag = null; save(); } });
                    }
                }
                if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(init, 0); });
                else setTimeout(init, 0);
            })();
        })();

        function skiftSprog(lang, odManual) { lang = 'en'; /* v9.571: English only */
            odLsSet('dork_engine_lang', lang);
            try { if (typeof odCsSyncAll === 'function') odCsSyncAll(); } catch (e) { }
            /* v9.18: manuelt sprogvalg i dropdownen vinder altid over landekode-tjek */
            if (odManual) { try { odLsSet('dork_engine_lang_manual', '1'); } catch (e) { } }
            /* v8.26: hvert deltrin er fejlisoleret - en enkelt fejl kan aldrig stoppe sprogskiftet */
            function tryStep(name, fn){ try { fn(); } catch(e){ console.warn('skiftSprog(' + lang + '): ' + name + ' failed:', e); } }
            tryStep('updateProxyPreview', function(){ if (typeof updateProxyPreview === 'function') updateProxyPreview(); });
            tryStep('odCustomApiRender', function(){ if (typeof odCustomApiRender === 'function') odCustomApiRender(); });
            tryStep('odKeysApplyTexts', function(){ if (typeof odKeysApplyTexts === 'function') odKeysApplyTexts(); });
            tryStep('odTooltips', function(){ if (typeof window.odApplyTooltips === 'function') window.odApplyTooltips(lang); });
            tryStep('odFoldAllSync', function(){ if (typeof window.odFoldAllSync === 'function') window.odFoldAllSync(); });
            tryStep('rerenderUpdResults', function(){ if (typeof rerenderUpdResults === 'function') rerenderUpdResults(); });
            tryStep('odUiModeApply', function(){ if (typeof odUiModeApply === 'function' && typeof odUiModeGet === 'function') odUiModeApply(odUiModeGet(), { noStore: true }); });
            tryStep('updBadgeRender', function(){ if (typeof updBadgeRender === 'function') updBadgeRender(); });
            tryStep('renderDashboard', function(){ if (typeof renderDashboard === 'function') renderDashboard(); });
            tryStep('odDocNav', function(){ if (typeof odDocNav === 'function') odDocNav(); });
            tryStep('odLiveApplyLang', function(){ if (typeof window.odLiveApplyLang === 'function') window.odLiveApplyLang(); });
            tryStep('odCaseToolsRender', function(){ if (typeof window.odCaseToolsRender === 'function') window.odCaseToolsRender(); });
            tryStep('odChronoApplyLang', function(){ if (typeof window.odChronoApplyLang === 'function') window.odChronoApplyLang(); });
            tryStep('odCaseExtraApplyLang', function(){ if (typeof window.odCaseExtraApplyLang === 'function') window.odCaseExtraApplyLang(); });
            tryStep('odWatchApplyLang', function(){ if (typeof window.odWatchApplyLang === 'function') window.odWatchApplyLang(); });
            tryStep('odDocPanel', function(){ if (typeof odDocPanel === 'function') odDocPanel(); });
            tryStep('odGuideTip', function(){ if (typeof odGuideTip === 'function') odGuideTip(); }); /* v9.335: oversat tooltip paa quickguide-knappen */
            tryStep('odTitelOpdateret', function(){ if (typeof odTitelOpdateret === 'function') odTitelOpdateret(); });
            tryStep('odCaseRender', function(){ if (typeof odCaseRender === 'function') odCaseRender(); });
            tryStep('odRenderSessionList', function(){ if (typeof odRenderSessionList === 'function') odRenderSessionList(); });
            tryStep('odMemoRender', function(){ if (typeof odMemoRender === 'function') odMemoRender(); });
            tryStep('odSandboxSync', function(){ if (typeof odSandboxSync === 'function') odSandboxSync(); });
            tryStep('odLpSync', function(){ if (typeof odLpSync === 'function') odLpSync(); });
            tryStep('renderHistory', function(){ if (typeof renderHistory === 'function') renderHistory(); });
            tryStep('odAnonRerender', function(){ if (typeof odAnonRender === 'function') odAnonRender(); if (typeof odAnonTrackRender === 'function') odAnonTrackRender(); });
            /* v9.354: elementer med egne sprog-listeners (vaerktoejsgrupper, forbindelsesgraf,
               sagsstyring) blev aldrig oversat naar sproget blev sat programmatisk ved boot/fx
               landekode-tjek - kun ved manuelt valg i dropdownen. Nu kaldes de altid. */
            tryStep('odSocApply', function(){ if (typeof odSocApply === 'function') odSocApply(); });
            tryStep('huginERTranslate', function(){ if (typeof window.huginERTranslate === 'function') window.huginERTranslate(); });
            tryStep('huginCaseTranslate', function(){ if (typeof window.huginCaseTranslate === 'function') window.huginCaseTranslate(); });
            // Opdaterer html-taggets lang-attribut, så browseren kender det aktive sprog til datofelter m.m.
            document.documentElement.setAttribute('lang', lang);

            const dict = (typeof translations === 'object' && translations && translations['en']) || {}; /* English only */
            document.querySelectorAll('[data-key]').forEach(el => {
                // Spring kort-containere over: Leaflet har erstattet indholdet med sit eget DOM,
                // og innerText-overskrivning ville ellers ødelægge kortet ved sprogskift
                if (el.classList && el.classList.contains('leaflet-container')) return;
                const key = el.getAttribute('data-key');
                if (!dict[key]) return;
                /* v9.579: keep tab SVG icons – overwrite only the text label */
                const icon = el.querySelector(':scope > svg');
                if (icon) {
                    [...el.childNodes].forEach(n => { if (n.nodeType === 3) n.textContent = ' ' + dict[key]; });
                } else el.innerText = dict[key];
            });
            document.querySelectorAll('[data-placeholder-key]').forEach(el => {
                const key = el.getAttribute('data-placeholder-key');
                if (dict[key]) el.setAttribute('placeholder', dict[key]);
            });
            document.querySelectorAll('[data-group-key]').forEach(el => {
                const key = el.getAttribute('data-group-key');
                if (dict[key]) el.setAttribute('label', dict[key]);
            });
            /* v9.354: data-key-title blev brugt i markup men aldrig udfoert */
            document.querySelectorAll('[data-key-title]').forEach(el => {
                const key = el.getAttribute('data-key-title');
                if (dict[key]) el.setAttribute('title', dict[key]);
            });
            /* v9.576: custom dropdown labels must refresh after the option texts have been translated */
            tryStep('odCsSyncAll', function(){ if (typeof odCsSyncAll === 'function') odCsSyncAll(); });
            /* v9.204: kategorierne vises altid alfabetisk paa det aktive sprog */
            tryStep('odSortPresets', function(){ odSortPresets(); });
            tryStep('odPresetMetaUpdate', function(){ if(typeof window.odPresetMetaUpdate==='function') window.odPresetMetaUpdate(lang); });
            tryStep('odPresetFinderRender', function(){ if(typeof window.odPresetFinderRender==='function') window.odPresetFinderRender(); });
            tryStep('odEngBadgePaint', function(){ if(typeof window.odEngBadgePaint==='function') window.odEngBadgePaint(); });
            tryStep('odAgentTranslate', function(){ if(typeof window.odAgentTranslate==='function') window.odAgentTranslate(); });
            tryStep('odBootHudTranslate', function(){ if(typeof window.odBootHudTranslate==='function') window.odBootHudTranslate(); });
            tryStep('odAppLockRenderCfg', function(){ if(typeof window.odAppLockRenderCfg==='function') window.odAppLockRenderCfg(); });
            tryStep('odBackupRender', function(){ if(typeof window.odBackupRender==='function') window.odBackupRender(); });
            /* v9.207: versions-register-status foelger sproget (cache gen-anvendes uden nye kald) */
            tryStep('odVerReapply', function(){ var c = null; try { c = verRegValid(JSON.parse(odLsGet('od-ver-reg-cache') || 'null')); } catch (e2) {} if (c) verRegApply(c); });
            const output = document.getElementById('dork-output');
            if (!output.hasAttribute('data-active')) {
                output.innerText = dict["default-result"] || "Enter search criteria...";
            }
            updateEngineSelectionStatus();
            if (typeof rawApiItems !== 'undefined' && document.getElementById('api-filter-count')) renderFilteredResults();
            // Genberegn kort-størrelse efter sprogskift (tekster kan ændre layoutet)
            if (typeof gtMap !== 'undefined' && gtMap) setTimeout(() => gtMap.invalidateSize(), 100);
            if (typeof geoMapInstance !== 'undefined' && geoMapInstance) setTimeout(() => geoMapInstance.invalidateSize(), 100);
        }
         /* v9.500-fix: genopretter sundhedstjek-definitioner der forsvandt under refaktorering. */
const UPD_I18N = { en: {
                'ok-latest': 'OK – always loads the latest version', 'latest': 'latest: v', 'unknown': 'unknown', 'no-ver': 'could not fetch version info',
                'leaflet-upd': ' a newer version exists', 'file-uses': 'the file uses v', 'cosmetic': '(cosmetic – works fine)', 'ok-updated': 'OK – up to date',
                'all-upd': 'Everything is up to date', 'upd-avail': ' Update available: ',
                'open-tab': 'Check in new tab',
                'already-running': ' A check is already running – please wait',
                'issues': 'Issues found – see the rows below',
                'v968-warn': 'One or more optional API providers did not respond:',
                'upd-ai-det-name': "AI detectors (external)", 'upd-ai-df-name': "Deepfake scanners", 'upd-ai-live': "%d/%n live", 'upd-ai-down': "down: ", 'upd-ai-sub': "The AI tab buttons get green/red dots. No reply means blocked or offline (a no-cors ping cannot read the HTTP status).",
                'upd-badge-ok': 'Up to date', 'ver-updating': 'Updating…',
                'logo-upd': 'Updating logo and engines…',
                'phase-libs': 'libraries',
                'phase-map': 'map tiles',
                'phase-geo': 'geolocation',
                'phase-api': 'API endpoints',
                'prog-step': 'Checking – progress',
                'esri-name': 'Esri World Street Map (primary map layer)', 'ok-tiles': 'OK – tiles respond', 'no-reply': 'no response', 'used-by-both': 'used by both maps',
                'osm-name': 'OpenStreetMap (fallback tiles)', 'blocked-down': ' blocked/down', 'fallback-only': 'fallback only',
                'ipwho-name': 'ipwho.is (primary geolocation)', 'dns-name': 'dns.google (DNS lookups)', 'domain-ip': 'domain and IP lookups', 'dns-detail': 'A/AAAA/PTR lookups',
                'crt-name': 'CRT.sh (certificate transparency)', 'free-nokey': 'free, no key required', 'crt-unstable': 'crt.sh is often unstable – try again later', 'timeout': 'timeout/network',
                'wb-name': 'Wayback Machine CDX', 'wb-down': ' Internet Archive is down right now (HTTP 503)', 'wb-proxy': 'free – requires the proxy field in the API tab',
                'censys-name': 'Censys Platform API', 'shodan-name': 'Shodan API', 'ok-active': 'OK – active', 'pat': 'requires a Personal Access Token', 'apikey': 'requires an API key',
                'cors': 'cannot be tested from the browser (CORS block)', 'err-check': 'Check error: ', 'retry': ' – try again or check your internet connection.'
            } };
