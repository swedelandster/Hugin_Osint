        function odPresetPacks(){ try{ var a=JSON.parse(odLsGet(OD_PRESET_PACK_KEY)||'[]'); return Array.isArray(a)?a:[]; }catch(e){ return []; } }
        function odPresetPacksSave(a){ try{ odLsSet(OD_PRESET_PACK_KEY, JSON.stringify(a.slice(0,200))); }catch(e){} }
        function odPresetCollect(){
            var sel=document.getElementById('dork-preset-category'); if(!sel) return [];
            var groups=[];
            Array.prototype.forEach.call(sel.querySelectorAll('optgroup'),function(g){
                var opts=[];
                Array.prototype.forEach.call(g.querySelectorAll('option[value]:not([value=""])'),function(o){
                    var _m=(typeof window.odPresetMetaFromOption==='function')?window.odPresetMetaFromOption(o):null;
                    opts.push({value:o.getAttribute('value'),label:o.textContent.trim(),key:o.getAttribute('data-key')||'',risk:_m?_m.risk:'',engine:_m?_m.engine:''});
                });
                if(opts.length) groups.push({label:g.getAttribute('label')||'',key:g.getAttribute('data-group-key')||'',options:opts});
            });
            return groups;
        }
        function odPresetPackExport(){
            var groups=odPresetCollect();
            var n=groups.reduce(function(s,g){return s+g.options.length;},0);
            if(!n){ if(typeof odToast==='function') odToast(odPresetPackT('packEmpty'),'err'); return; }
            var pack={type:'hugin-preset-pack',version:1,exportedAt:new Date().toISOString(),categories:groups};
            var blob=new Blob([JSON.stringify(pack,null,2)],{type:'application/json'});
            var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='hugin-presets.json';
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function(){URL.revokeObjectURL(a.href);},3000);
            if(typeof odToast==='function') odToast(odPresetPackT('packExported').replace('{n}',n),'ok');
        }
        function odPresetApplyFields(fields){
            if(!fields||typeof fields!=='object') return;
            Object.keys(fields).forEach(function(fid){
                var el=document.getElementById(fid); if(!el) return;
                var val=String(fields[fid]==null?'':fields[fid]);
                if(el.type==='checkbox') el.checked=!!fields[fid];
                else if(el.tagName==='SELECT'){ var ok=Array.prototype.some.call(el.options,function(o){return o.value===val;}); if(ok) el.value=val; }
                else el.value=val;
            });
        }
        function odPresetPackImportFile(input){
            var f=input.files&&input.files[0]; if(!f) return;
            var reader=new FileReader();
            reader.onload=function(){
                try{
                    var pack=JSON.parse(reader.result);
                    if(!pack||pack.type!=='hugin-preset-pack'||!Array.isArray(pack.categories)) throw new Error('format');
                    var sel=document.getElementById('dork-preset-category'); if(!sel) throw new Error('no-select');
                    var existing={}; Array.prototype.forEach.call(sel.querySelectorAll('option[value]:not([value=""])'),function(o){existing[o.getAttribute('value')]=1;});
                    var packs=odPresetPacks(), added=0;
                    pack.categories.forEach(function(cat){
                        if(!cat||!Array.isArray(cat.options)) return;
                        var grp=null;
                        Array.prototype.forEach.call(sel.querySelectorAll('optgroup'),function(g){ if((g.getAttribute('data-group-key')||g.getAttribute('label'))===(cat.key||cat.label)) grp=g; });
                        if(!grp){ grp=document.createElement('optgroup'); grp.setAttribute('label',cat.label||cat.key||'Import'); if(cat.key) grp.setAttribute('data-group-key',cat.key); sel.appendChild(grp); }
                        cat.options.forEach(function(o){
                            if(!o||!o.value) return;
                            var val='pack_'+String(o.value).replace(/[^\w-]/g,'_');
                            if(existing[val]) return;
                            var opt=document.createElement('option'); opt.setAttribute('value',val); opt.textContent=o.label||o.value; if(o.risk) opt.setAttribute('data-risk',o.risk); if(o.engine) opt.setAttribute('data-engine',o.engine);
                            grp.appendChild(opt); existing[val]=1; added++;
                            packs.push({value:val,label:o.label||o.value,fields:o.fields||null,risk:o.risk||'',engine:o.engine||''});
                        });
                    });
                    odPresetPacksSave(packs);
                    try{ odPresetCountUpdate(); }catch(e){}
                    try{ if(typeof window.odPresetFinderRefresh==='function') window.odPresetFinderRefresh(); }catch(e){}
                    if(typeof odToast==='function') odToast(odPresetPackT('packImported').replace('{n}',added),'ok');
                }catch(e){ if(typeof odToast==='function') odToast(odPresetPackT('packBadFile'),'err'); }
                input.value='';
            };
            reader.readAsText(f);
        }
        function odPresetPackT(k){
            var lang=(document.getElementById('languageSelect')||{}).value||'da';
            var D=window.OD_PRESET_PACK_I18N||{};
            return (D[k]&&(D[k][lang]||D[k].da))||k;
        }
        /* hook: anvend importerede pakke-presets via felter */
        (function(){
            var orig=window.handleCategoryPreset;
            if(typeof orig!=='function') return;
            window.handleCategoryPreset=function(sel){
                var val=sel&&sel.value;
                if(val&&val.indexOf('pack_')===0){
                    var packs=odPresetPacks();
                    var p=packs.find(function(x){return x.value===val;});
                    if(p&&p.fields){ odPresetApplyFields(p.fields); if(typeof updateDork==='function') updateDork(); return; }
                }
                return orig(sel);
            };
        })();
        window.odPresetPackExport=odPresetPackExport;
        window.odPresetPackImportFile=odPresetPackImportFile;
        window.odPresetCollect=odPresetCollect;
        window.OD_PRESET_PACK_I18N = {
            packEmpty:{da:'Ingen presets at eksportere',en:'No presets to export',de:'Keine Presets zum Exportieren',es:'No hay presets para exportar',zh:'没有可导出的预设',ru:'Нет пресетов для экспорта'},
            packExported:{da:'{n} presets eksporteret',en:'{n} presets exported',de:'{n} Presets exportiert',es:'{n} presets exportados',zh:'已导出 {n} 个预设',ru:'Экспортировано пресетов: {n}'},
            packImported:{da:'{n} presets importeret',en:'{n} presets imported',de:'{n} Presets importiert',es:'{n} presets importados',zh:'已导入 {n} 个预设',ru:'Импортировано пресетов: {n}'},
            packBadFile:{da:'Ikke en gyldig preset-pakke',en:'Not a valid preset pack',de:'Kein gültiges Preset-Paket',es:'No es un paquete de presets válido',zh:'不是有效的预设包',ru:'Недействительный пакет пресетов'},
            packExport:{da:'Eksportér presets',en:'Export presets',de:'Presets exportieren',es:'Exportar presets',zh:'导出预设',ru:'Экспорт пресетов'},
            packImport:{da:'Importér pakke',en:'Import pack',de:'Paket importieren',es:'Importar paquete',zh:'导入包',ru:'Импорт пакета'}
        };
        function odPresetPackUI(){
            var sel=document.getElementById('dork-preset-category'); if(!sel) return;
            var card=sel.closest('details.card'); if(!card) return;
            if(card.querySelector('.od-preset-pack-row')) return;
            var row=document.createElement('div');
            row.className='od-preset-pack-row';
            row.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center;';
            var lang=(document.getElementById('languageSelect')||{}).value||'da';
            var t=function(k){var D=window.OD_PRESET_PACK_I18N;return (D[k]&&(D[k][lang]||D[k].da))||k;};
            row.innerHTML='<button type="button" class="btn btn-secondary btn-sm" onclick="odPresetPackExport()">'+t('packExport')+'</button>'
                +'<button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById(\'od-preset-pack-file\').click()">'+t('packImport')+'</button>'
                +'<input type="file" id="od-preset-pack-file" accept=".json,application/json" hidden onchange="odPresetPackImportFile(this)">';
            var form=card.querySelector('.form-group');
            if(form) form.appendChild(row); else card.appendChild(row);
        }
        if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',function(){setTimeout(odPresetPackUI,300);});
        else setTimeout(odPresetPackUI,300);
        function resetForm() {
            document.querySelectorAll('#generator-tab input[type="text"], #generator-tab input[type="date"], #generator-tab textarea:not(#session-notes)').forEach(i => i.value = '');
            document.querySelectorAll('#generator-tab select').forEach(s => s.selectedIndex = 0);
            const subChk = document.getElementById('dork-subdomains'); if (subChk) subChk.checked = false;
            ['od-gp-num','od-gp-safe','od-gp-sort'].forEach(function(id){ var c = document.getElementById(id); if (c) c.checked = false; });
            /* Nulstil også til enkelt-søgning og ryd batch-feltets tilstand */
            odSetMode('single');
            const additive = document.getElementById('preset-additive');
            if (additive) additive.checked = false;
            updateDork();
        }

        /* Logo-klik = fuld nulstilling: formular, historik, motorvalg, kategori-filter, kort og API-boks */
        function resetAllParameters() {
            const currentLang = document.getElementById('languageSelect') ? document.getElementById('languageSelect').value : 'da';
            const dict = translations[currentLang] || translations['en'];
            if (!confirm(dict['logo-reset-confirm'] || 'Nulstil alt? Alle felter, motorvalg og filtre ryddes.')) return;
            resetForm();
            if (typeof clearHistory === 'function') clearHistory();
            clearEngineSelection();
            /* Kategori-filter tilbage til default: ALLE motorer vises */
            document.querySelectorAll('#engine-legend .lg-item').forEach(i => i.classList.remove('active'));
            document.querySelectorAll('#search-engine-list .engine-btn').forEach(b => b.classList.remove('cat-hide'));
            if (typeof gtClearMap === 'function') gtClearMap();
            /* Dokumentations-fanen tilbage til default (foerste sektion + ryddet soegning) */
            if (typeof OD_DOC !== 'undefined' && OD_DOC.length && typeof odDocNav === 'function') {
                try {
                    odDocActive = OD_DOC[0].id;
                    var odDs = document.getElementById('od-doc-search');
                    if (odDs) odDs.value = '';
                    odDocNav();
                    odDocPanel();
                } catch (e) { console.warn('doc-reset:', e); }
            }
            const apiBox = document.getElementById('api-results-container');
            if (apiBox) { apiBox.style.display = 'none'; apiBox.innerHTML = ''; }
            rawApiItems = [];
            apiNoticeMsg = '';
            skiftFane('generator-tab', document.querySelector('.main-tabs li'));
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        function addToHistory(dorkStr) {
            if (!historyList.includes(dorkStr)) {
                historyList.unshift(dorkStr);
                if (historyList.length > 15) historyList.pop();
                renderHistory();
                try { odLsSet('dork_engine_history', JSON.stringify(historyList)); } catch (e) { }
            }
        }

        function renderHistory() {
            const sel = document.getElementById('dork-history');
            if (!sel) return;
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations['en'];
            sel.innerHTML = `<option value="" data-key="opt-hist-default">${dict["opt-hist-default"]}</option>`;
            historyList.forEach(item => {
                const opt = document.createElement('option');
                opt.value = item;
                opt.innerText = item;
                sel.appendChild(opt);
            });
            odHistRefresh();
        }

        /* ===== v9.28: custom Session Historik-dropdown (native select-popup ligger bag indhold paa Linux) ===== */
        function odHistBtnLabel(txt) {
            const bl = document.getElementById('od-hist-btn-txt');
            if (bl) bl.textContent = (txt && txt.length > 70) ? txt.slice(0, 67) + '...' : (txt || '');
        }
        function odHistRefresh() {
            const sel = document.getElementById('dork-history');
            if (!sel) return;
            const o = sel.options[sel.selectedIndex] || sel.options[0];
            odHistBtnLabel(o ? o.text : '');
            odHistRender();
        }
        function odHistRender() {
            const pop = document.getElementById('od-hist-pop');
            const sel = document.getElementById('dork-history');
            if (!pop || !sel) return;
            const selTxt = sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text : '';
            while (pop.firstChild) pop.removeChild(pop.firstChild);
            if (sel.options.length <= 1) {
                const em = document.createElement('div');
                em.className = 'od-hist-empty';
                em.textContent = sel.options[0] ? sel.options[0].text : '';
                pop.appendChild(em);
                return;
            }
            Array.from(sel.options).forEach(function (opt) {
                if (!opt.value) return;
                const it = document.createElement('div');
                it.className = 'od-hist-item' + (opt.text === selTxt ? ' od-hist-active' : '');
                it.textContent = opt.value;
                it.title = opt.value;
                it.addEventListener('click', function () {
                    const s2 = document.getElementById('dork-history');
                    s2.value = opt.value;
                    loadHistoryItem(s2);
                    odHistBtnLabel(opt.value);
                    odCloseHistPop();
                });
                pop.appendChild(it);
            });
        }
        function odCloseHistPop() {
            const p = document.getElementById('od-hist-pop');
            if (p) p.style.display = 'none';
        }
        function odToggleHistPop(ev) {
            if (ev) ev.stopPropagation();
            let pop = document.getElementById('od-hist-pop');
            const btn = document.getElementById('od-hist-btn');
            if (!btn) return;
            /* v9.48 fix: #od-hist-pop blev aldrig oprettet - popoveren kunne derfor aldrig aabne. Lazy-create her. */
            if (!pop) {
                pop = document.createElement('div');
                pop.id = 'od-hist-pop';
                pop.className = 'od-hist-pop';
                document.body.appendChild(pop);
            }
            if (pop.style.display === 'block') { pop.style.display = 'none'; return; }
            odHistRender();
            if (pop.parentElement !== document.body) document.body.appendChild(pop);
            const r = btn.getBoundingClientRect();
            pop.style.display = 'block';
            pop.style.width = Math.max(r.width, 240) + 'px';
            pop.style.left = Math.min(r.left, window.innerWidth - 260) + 'px';
            odPopPlace(pop, r); /* v9.71 */
        }
        document.addEventListener('click', function (ev) {
            const pop = document.getElementById('od-hist-pop');
            const btn = document.getElementById('od-hist-btn');
            if (!pop || pop.style.display !== 'block') return;
            if (btn && btn.contains(ev.target)) return;
            if (pop.contains(ev.target)) return;
            odCloseHistPop();
        });
        document.addEventListener('keydown', function (ev) {
            if (ev.key === 'Escape') odCloseHistPop();
        });
        window.addEventListener('resize', odCloseHistPop);

        /* ===== v9.29: alle resterende native selects -> egen dropdown ===== */
        const OD_CS_IDS = ['languageSelect', 'dork-preset-category', 'dork-filetype', 'api-provider-select', 'dash-compare-select'];
        let odCsCurrent = null;

        /* v9.362: én farve pr. kategori i preset-listen */
        const OD_CS_CAT_COLORS = ['#22d3ee', '#a78bfa', '#34d399', '#fbbf24', '#f87171', '#60a5fa', '#f472b6', '#fb923c', '#4ade80', '#2dd4bf', '#c084fc', '#facc15'];
        function odCsSel(id) { return document.getElementById(id); }
        function odCsBtn(id) { return document.getElementById('od-cs-btn-' + id); }
        function odCsLabelOf(sel) {
            const o = sel.options[sel.selectedIndex] || sel.options[0];
            return o ? o.text : '';
        }
        var OD_FLAG_SVG = {
            da: {vb:'0 0 37 28', body:'<rect width="37" height="28" fill="#C8102E"/><rect x="12" width="5" height="28" fill="#fff"/><rect y="11.5" width="37" height="5" fill="#fff"/>'},
            en: {vb:'0 0 60 30', body:'<rect width="60" height="30" fill="#012169"/><path d="M0 0L60 30M60 0L0 30" stroke="#fff" stroke-width="6"/><path d="M0 0L60 30M60 0L0 30" stroke="#C8102E" stroke-width="2"/><path d="M30 0v30M0 15h60" stroke="#fff" stroke-width="10"/><path d="M30 0v30M0 15h60" stroke="#C8102E" stroke-width="6"/>'},
            de: {vb:'0 0 5 3', body:'<rect width="5" height="1" fill="#000"/><rect y="1" width="5" height="1" fill="#DD0000"/><rect y="2" width="5" height="1" fill="#FFCE00"/>'},
            es: {vb:'0 0 3 2', body:'<rect width="3" height="2" fill="#AA151B"/><rect y="0.5" width="3" height="1" fill="#F1BF00"/>'},
            zh: {vb:'0 0 30 20', body:'<rect width="30" height="20" fill="#DE2910"/><polygon fill="#FFDE00" points="5.00,2.00 5.73,3.99 7.85,4.07 6.19,5.39 6.76,7.43 5.00,6.25 3.24,7.43 3.81,5.39 2.15,4.07 4.27,3.99"/><polygon fill="#FFDE00" points="10.00,1.00 10.24,1.68 10.95,1.69 10.38,2.12 10.59,2.81 10.00,2.40 9.41,2.81 9.62,2.12 9.05,1.69 9.76,1.68"/><polygon fill="#FFDE00" points="11.50,3.00 11.74,3.68 12.45,3.69 11.88,4.12 12.09,4.81 11.50,4.40 10.91,4.81 11.12,4.12 10.55,3.69 11.26,3.68"/><polygon fill="#FFDE00" points="11.50,5.50 11.74,6.18 12.45,6.19 11.88,6.62 12.09,7.31 11.50,6.90 10.91,7.31 11.12,6.62 10.55,6.19 11.26,6.18"/><polygon fill="#FFDE00" points="10.00,7.00 10.24,7.68 10.95,7.69 10.38,8.12 10.59,8.81 10.00,8.40 9.41,8.81 9.62,8.12 9.05,7.69 9.76,7.68"/>'},
            ru: {vb:'0 0 9 6', body:'<rect width="9" height="2" fill="#fff"/><rect y="2" width="9" height="2" fill="#0039A6"/><rect y="4" width="9" height="2" fill="#D52B1E"/>'}
        };
        function odFlagSvg(code) {
            var f = OD_FLAG_SVG[code] || OD_FLAG_SVG.da;
            return '<svg class="od-flag-ic" viewBox="' + f.vb + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + f.body + '</svg>';
        }
        function odCsSyncAll() {
            OD_CS_IDS.forEach(function (id) {
                const sel = odCsSel(id), btn = odCsBtn(id);
                if (sel && btn) {
                    const tx = btn.querySelector('.od-cs-txt');
                    if (tx) {
                        if (id === 'languageSelect') { tx.innerHTML = odFlagSvg(sel.value); btn.setAttribute('aria-label', odCsLabelOf(sel)); btn.removeAttribute('title'); }
                        else tx.textContent = odCsLabelOf(sel);
                    }
                }
            });
        }
        function odCsClose() {
            const p = document.getElementById('od-cs-pop');
            if (p) p.style.display = 'none';
            odCsCurrent = null;
        }
        function odCsRender() {
            const sel = odCsSel(odCsCurrent);
            const pop = document.getElementById('od-cs-pop');
            if (!sel || !pop) return;
            while (pop.firstChild) pop.removeChild(pop.firstChild);
            /* v9.71: soegefelt i toppen af lister med mange valg (presets, API-udbydere) */
            if (sel.options && sel.options.length > 20) {
                const sr = document.createElement('input');
                sr.type = 'search';
                sr.className = 'od-cs-search';
                sr.placeholder = '';
                sr.setAttribute('autocomplete', 'off');
                sr.addEventListener('input', function () {
                    const q = (sr.value || '').trim().toLowerCase();
                    if (window.__odCsCollapsible && odCsCurrent === 'dork-preset-category') {
                        /* v9.187/9.190: accordion-mode med subkategorier: rekursivt soegefilter */
                        function fb(body) {
                            if (!body) return 0;
                            let hits = 0;
                            Array.prototype.forEach.call(body.children, function (it) {
                                const cl = it.className || '';
                                if (cl.indexOf('od-cs-collapsible') > -1) {
                                    const n = fb(it.nextElementSibling);
                                    if (!q) { odCsCollapseGroup(it, false); it.style.display = ''; }
                                    else { it.style.display = n ? '' : 'none'; odCsCollapseGroup(it, n > 0); }
                                    if (n) hits++;
                                } else if (cl.indexOf('od-cs-sub-body') > -1 || cl.indexOf('od-cs-group-body') > -1) {
                                    /* v9.190 rettelse: en body-beholder styres allerede via sin tilhorende header og maa ikke faa display sat som et almindeligt item */
                                } else {
                                    const hit = !q || (it.textContent || '').toLowerCase().indexOf(q) > -1;
                                    it.style.display = hit ? '' : 'none';
                                    if (hit) hits++;
                                }
                            });
                            return hits;
                        }
                        Array.prototype.forEach.call(pop.children, function (ch2) {
                            if (ch2 === sr) return;
                            if ((ch2.className || '').indexOf('od-cs-group') === 0 && (ch2.className || '').indexOf('od-cs-group-body') === -1) {
                                const body = ch2.nextElementSibling;
                                const hits = (body && (body.className || '').indexOf('od-cs-group-body') === 0) ? fb(body) : 0;
                                if (!q) { odCsCollapseGroup(ch2, false); ch2.style.display = ''; return; }
                                ch2.style.display = hits ? '' : 'none';
                                odCsCollapseGroup(ch2, hits > 0);
                            }
                        });
                        return;
                    }
                    let lastGroup = null, lastGroupCount = 0;
                    Array.prototype.forEach.call(pop.children, function (ch2) {
                        if (ch2 === sr) return;
                        if ((ch2.className || '').indexOf('od-cs-group') === 0) {
                            lastGroup = ch2; lastGroupCount = 0; ch2.style.display = 'none'; return;
                        }
                        const hit = !q || (ch2.textContent || '').toLowerCase().indexOf(q) > -1;
                        ch2.style.display = hit ? '' : 'none';
                        if (hit && lastGroup) lastGroupCount++;
                        if (lastGroup) lastGroup.style.display = lastGroupCount ? '' : 'none';
                    });
                });
                sr.addEventListener('keydown', function (e2) { if (e2.key === 'Escape') { sr.value = ''; sr.dispatchEvent(new Event('input')); e2.stopPropagation(); } });
                sr.addEventListener('click', function (e2) { e2.stopPropagation(); });
                pop.appendChild(sr);
            }
            const selTxt = sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text : '';
            function addItem(opt, target) {
                const tgt = target || pop;
                const it = document.createElement('div');
                it.className = 'od-cs-item' + (opt.text === selTxt ? ' od-cs-active' : '');
                if (odCsCurrent === 'languageSelect') { it.innerHTML = odFlagSvg(opt.value); it.classList.add('od-cs-flagitem'); }
                else it.textContent = opt.text || opt.value; /* v9.71: fald tilbage til value, saa raekken aldrig staar blank */
                it.title = opt.text || opt.value;
                it.addEventListener('click', function () {
                    const s2 = odCsSel(odCsCurrent);
                    s2.value = opt.value;
                    try { s2.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) { if (typeof s2.onchange === 'function') s2.onchange.call(s2, { target: s2 }); }
                    odCsSyncAll();
                    odCsClose();
                });
                tgt.appendChild(it);
            }
            /* v9.187: preset-listen viser KUN kategorier; klik folderr gruppen ud (accordion) */
            window.__odCsCollapsible = (odCsCurrent === 'dork-preset-category');
            window.odCsCollapseGroup = function (g, open) {
                const body = g.nextElementSibling;
                g.classList.toggle('od-cs-open', !!open);
                if (body) body.style.display = open ? '' : 'none';
            };
            let odCsGi = 0;
            Array.from(sel.children).forEach(function (ch) {
                if (ch.tagName === 'OPTGROUP') {
                    const g = document.createElement('div');
                    if (window.__odCsCollapsible) {
                        g.className = 'od-cs-group od-cs-collapsible';
                        g.style.setProperty('--cat', OD_CS_CAT_COLORS[odCsGi++ % OD_CS_CAT_COLORS.length]);
                        g.innerHTML = '<span class="od-cs-chev">&#9656;</span> ' + (ch.label || '') + '<span class="od-cs-count">' + ch.children.length + '</span>';
                        g.title = ch.label || '';
                        g.addEventListener('click', function (e2) {
                            e2.stopPropagation();
                            odCsCollapseGroup(g, !g.classList.contains('od-cs-open'));
                        });
                        pop.appendChild(g);
                        const gb = document.createElement('div');
                        gb.className = 'od-cs-group-body';
                        gb.style.display = 'none';
                        pop.appendChild(gb);
                        /* v9.190: optioner med data-sub faar en sammenklappelig subkategori-header (fx Billeder & RAW) */
                        var subKey = null, subHdr = null, subBody = null;
                        Array.from(ch.children).forEach(function (o) {
                            var sk = (o.getAttribute ? o.getAttribute('data-sub') : null);
                            if (sk) {
                                if (sk !== subKey) {
                                    subKey = sk; subHdr = null; subBody = null;
                                    subHdr = document.createElement('div');
                                    subHdr.className = 'od-cs-collapsible od-cs-subgroup';
                                    var lbl = sk;
                                    try { var L0 = document.getElementById('languageSelect').value; lbl = (translations[L0] && translations[L0]['sub-' + sk]) || (translations['da'] && translations['da']['sub-' + sk]) || sk; } catch (e3) {}
                                    subHdr.innerHTML = '<span class="od-cs-chev">&#9656;</span> ' + lbl;
                                    subHdr.addEventListener('click', function (e2) { e2.stopPropagation(); odCsCollapseGroup(subHdr, !subHdr.classList.contains('od-cs-open')); });
                                    gb.appendChild(subHdr);
                                    subBody = document.createElement('div');
                                    subBody.className = 'od-cs-sub-body';
                                    subBody.style.display = 'none';
                                    gb.appendChild(subBody);
                                }
                                addItem(o, subBody);
                            } else {
                                addItem(o, gb);
                            }
                        });
                    } else {
                        g.className = 'od-cs-group';
                        g.textContent = ch.label || '';
                        pop.appendChild(g);
                        Array.from(ch.children).forEach(function (o) { addItem(o); });
                    }
                } else if (ch.tagName === 'OPTION') {
                    addItem(ch);
                }
            });
        }
