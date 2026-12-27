        function resetOutputState(healthBox, resultBox) {
            resultBox.removeAttribute('data-active');
            resultBox.hidden = true;
            setHealthTooltip(healthBox, []);
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations['en'];
            healthBox.innerText = dict["status-waiting"] || "Status: Awaiting input";
            /* v9.49: clear the inline colour so .od-waiting's red pulse shows */
            healthBox.style.color = "";
            healthBox.classList.add("od-waiting");
            resultBox.innerText = dict["default-result"] || "Enter search criteria...";
        }

        function setPresetField(id, value) {
            const field = document.getElementById(id);
            const additive = document.getElementById('preset-additive').checked;
            const current = field.value.trim();
            if (additive && current) {
                const tokens = current.split(/\s+/);
                if (!tokens.includes(value)) field.value = `${current} ${value}`;
            } else {
                field.value = value;
            }
        }

        var OD_PRESET_SEEN_KEY = 'od-preset-count-seen-v1';
        function odPresetBadgeRender(cats, subs){
          var b=document.getElementById('od-preset-count'); if(!b) return;
          b.innerHTML='<span class="od-pc-cats">'+cats+'</span><span class="od-pc-sep">/</span><span class="od-pc-presets">'+subs+'</span>';
          b.classList.add('od-pc-split');
          b.setAttribute('aria-label', cats+' / '+subs);
          var seen=0; try{ seen=parseInt(odLsGet(OD_PRESET_SEEN_KEY)||'0',10)||0; }catch(e){}
          b.classList.toggle('od-pc-new', subs>seen);
        }

        /* v9.568: ticker just left of the count badge – lists recently added presets. */
        var OD_PC_RECENT = ['ds-datagouv','ds-commoncrawl','ds-wayback-cdx','ds-wikidata-sparql','ds-dbpedia','ar-archive-advanced','ar-commoncrawl-index','ar-wayback-cdx','legal-curia','legal-companieshouse-uk','legal-opencorporates-search','he-europepmc','he-semanticscholar-api','he-clinicaltrials-api','vuln-nvd-search','vuln-cisa-kev','vuln-gh-advisory','sanc-ofac-search','sanc-eu-consolidated','sanc-gleif-lei','ac-europepmc-api','ac-openalex-api','ac-crossref-api','sec-google-api','sec-aws-session','cloud-aliyun-oss','cloud-oracle','api-swagger-editor','api-openapi-ui','db-oracle-listener','db-wp-rest','ecom-paypal','ecom-stripe-checkout','cicd-gitlab-runner','cicd-codebuild','login-ipmi-supermicro','login-ssh-banner','files-tarbak','files-gitconfig-export','office-excel-formulas','office-csv-invoices','fin-balance','fin-audit-reports','fin-loan','fin-insurance','wc-port','wc-beach','wc-mountain','wc-street','ph-validator','ph-opencnam','ph-callername','ph-lookout','chrono-moon-illumination','chrono-stars','chrono-solar-eclipse','chrono-geolocation-exif','tender-usa-spending','tender-eu-opendata','tender-govuk-contracts','tender-aus-tenders','edu-conference-proceedings','edu-course-materials','edu-lecture-notes','edu-thesis-index','mil-janes','mil-nato-standard','mil-satellite-imagery','mil-logistics','ds-data-gov-uk','ds-census-us','ds-worldbank-data','ds-owid','inf-seismic','inf-weather-stations','inf-river-gauges','inf-ocean-buoys','ac-patents-scholar','ac-doi-missing','rl-churchregisters','rl-charity','he-cdc','he-who','ar-internetarchive-books','ar-newspapers','wb-bellingcat','wb-propublica','wb-accessnow','wb-cpj','meta-jpeg-comment','meta-png-text'];
        window.odPresetIsRecent = function (v) { return OD_PC_RECENT.indexOf(v) >= 0; };
        var OD_PRESET_CAT_COLORS = {
            'grp-cloud':'#22d3ee','grp-api':'#a78bfa','grp-secrets':'#34d399','grp-db':'#fbbf24','grp-ecom':'#f87171','grp-cicd':'#60a5fa',
            'grp-login':'#f472b6','grp-files':'#fb923c','grp-office':'#4ade80','grp-recon':'#2dd4bf','grp-iot':'#c084fc','grp-social':'#facc15',
            'grp-mail':'#22d3ee','grp-geo':'#a78bfa','grp-finance':'#34d399','grp-edu':'#fbbf24','grp-media':'#f87171','grp-mil':'#60a5fa',
            'grp-transport':'#f472b6','grp-plate':'#fb923c','grp-crypto':'#4ade80','grp-dark':'#2dd4bf','grp-whistle':'#c084fc','grp-webcams':'#facc15',
            'grp-persons':'#22d3ee','grp-phone':'#a78bfa','grp-property':'#34d399','grp-datasets':'#fbbf24','grp-infra':'#f87171','grp-academic':'#60a5fa',
            'grp-religion':'#f472b6','grp-health':'#fb923c','grp-archives':'#4ade80','grp-vuln':'#2dd4bf','grp-code':'#c084fc','grp-paste':'#facc15',
            'grp-dns':'#22d3ee','grp-legal':'#a78bfa','grp-chat':'#34d399','grp-chrono':'#fbbf24','grp-sanc':'#f87171','grp-tender':'#60a5fa','grp-meta':'#f472b6','grp-patents':'#c084fc','grp-parliament':'#38bdf8','grp-supply':'#4ade80'
        };
        window.odPresetCatColor = function (gk) { return OD_PRESET_CAT_COLORS[gk] || ''; };
        function odPresetTickerInit(){
          var track=document.getElementById('od-pc-ticker-track'); if(!track || track.getAttribute('data-od-pc-ticker-bound')==='1') return;
          track.setAttribute('data-od-pc-ticker-bound','1');
          var sel=document.getElementById('dork-preset-category'); if(!sel) return;
          var byValue={}; sel.querySelectorAll('option[value]:not([value=""])').forEach(function(o){ byValue[o.value]=o; });
          /* v9.570 fix: stable data-group-key -> color map (same 12-color palette as the
             preset list). Optgroup order changes with language sorting, so DOM index is
             NOT used – the key keeps each category's color in every language. */
          var catColorsByKey=OD_PRESET_CAT_COLORS;
          var catColorFor=function(o){
            var g=o && o.parentElement && o.parentElement.tagName==='OPTGROUP' ? o.parentElement : null;
            if(!g) return '';
            return catColorsByKey[g.getAttribute('data-group-key')||''] || '';
          };
          var items=OD_PC_RECENT.filter(function(v){ return !!byValue[v]; }).slice(0,24).map(function(v){
            var o=byValue[v];
            var k=o.getAttribute('data-key')||'';
            var lbl=((typeof translations==='object'&&translations&&translations.en&&translations.en[k])||o.textContent||v).trim();
            var col=catColorFor(o);
            var style=col ? ' class="od-pc-tick-cat" style="--cat:'+col+'"' : '';
            return '<span'+style+'><span class="od-pc-tick-new">NEW</span> '+lbl+'</span>';
          });
          if(!items.length){ var t=document.getElementById('od-pc-ticker'); if(t) t.style.display='none'; return; }
          /* Two identical copies side by side; the rAF loop wraps by exactly one
             sequence width, so copy 2 lands pixel-identically where copy 1 started.
             The transform is reset to 0 at the wrap frame with no transition, which
             is invisible because both copies are identical. */
          var seq=items.join('');
          track.innerHTML=seq+seq;
          var seqWidth=0, x=0, lastTs=0, seqEl=null;
          var SPEED=42; /* px per second */
          function measure(){
            if(!seqEl || !seqEl.parentNode){
              seqEl=document.createElement('span');
              seqEl.style.cssText='position:absolute;left:-99999px;top:0;visibility:hidden;white-space:nowrap;pointer-events:none;';
              seqEl.innerHTML=seq;
              document.body.appendChild(seqEl);
            }
            /* Copy 1's width = distance from track start to copy 2 start. */
            var kids=track.children;
            if(kids.length>1){
              var a=kids[0].getBoundingClientRect(), b=kids[kids.length/2].getBoundingClientRect();
              seqWidth=Math.round(b.left-a.left);
            } else {
              seqWidth=seqEl.scrollWidth || track.scrollWidth || 0;
            }
            if(seqWidth>0 && x>=seqWidth) x=x%seqWidth;
          }
          var rafId=0;
          function frame(ts){
            rafId=0;
            if(document.hidden) return;
            if(!lastTs) lastTs=ts;
            var dt=(ts-lastTs)/1000; lastTs=ts;
            if(dt>0 && dt<1 && seqWidth>0){
              x+=SPEED*dt;
              if(x>=seqWidth) x-=seqWidth;
              track.style.transform='translate3d('+(-x)+'px,0,0)';
            }
            rafId=requestAnimationFrame(frame);
          }
          function tickerStart(){
            if(rafId || document.hidden) return;
            lastTs=0;
            rafId=requestAnimationFrame(function(ts){ lastTs=ts; rafId=requestAnimationFrame(frame); });
          }
          function tickerStop(){
            if(rafId){ cancelAnimationFrame(rafId); rafId=0; }
          }
          measure();
          tickerStart();
          document.addEventListener('visibilitychange', function(){
            if(document.hidden) tickerStop();
            else { measure(); tickerStart(); }
          });
          var resizeTmr=null;
          window.addEventListener('resize', function(){ clearTimeout(resizeTmr); resizeTmr=setTimeout(measure,120); });
          var mo=null;
          try{
            mo=new MutationObserver(function(){ measure(); });
            mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-ui-mode']});
            if(document.body) mo.observe(document.body,{attributes:true,attributeFilter:['data-ui-mode']});
          }catch(e){}
        }
        window.odPresetTickerInit = odPresetTickerInit;
        function odPresetSeenMark(){
          var sel=document.getElementById('dork-preset-category'); if(!sel) return;
          var subs=sel.querySelectorAll('option[value]:not([value=""])').length;
          try{ odLsSet(OD_PRESET_SEEN_KEY, String(subs)); }catch(e){}
          var b=document.getElementById('od-preset-count'); if(b) b.classList.remove('od-pc-new');
        }
        function odPresetBadgeInit(){
          var sel=document.getElementById('dork-preset-category'); if(!sel || sel.getAttribute('data-od-pc-bound')==='1') return;
          sel.setAttribute('data-od-pc-bound','1');
          var card=sel.closest('details.card');
          if(card) card.addEventListener('toggle', function(){ if(card.open) odPresetSeenMark(); });
          sel.addEventListener('change', odPresetSeenMark);
          sel.addEventListener('focus', odPresetSeenMark);
          if(card && card.open) odPresetSeenMark();
          try{ odPresetTickerInit(); }catch(e){}
        }
        function odPresetCountUpdate(){
          var sel=document.getElementById('dork-preset-category'); if(!sel) return;
          var cats=sel.querySelectorAll('optgroup').length;
          var subs=sel.querySelectorAll('option[value]:not([value=""])').length;
          odPresetBadgeRender(cats,subs);
          odPresetBadgeInit();
        }
        function odSumCountEnsure(id, hostSel, getN){
          var b=document.getElementById(id);
          var host=hostSel ? document.querySelector(hostSel) : (b?b.parentElement:null);
          if(host && host.id !== id && host.tagName !== 'SUMMARY' && host.tagName !== 'H3') {
            var h2 = host.closest('details.card');
            if (h2) host = h2.querySelector('summary') || host;
          }
          if(!host) return;
          if(!b){ b=document.createElement('span'); b.className='od-sum-count'; b.id=id; }
          if(b.parentElement !== host) host.appendChild(b);
          if(host.tagName==='SUMMARY'||host.tagName==='H3'){ host.style.display='flex'; host.style.alignItems='center'; host.style.gap='8px'; if(host.tagName==='SUMMARY') host.style.justifyContent='flex-start'; }
          var n=getN();
          if(n!==null && n!==undefined && n!==''){
            if(id==='od-preset-count'){ var pp=String(n).split('/'); odPresetBadgeRender(pp[0],pp[1]); }
            else b.textContent=n;
          }
          b.style.display='inline-flex';
        }
        function odSumCountsRefresh(){
          try{ if(typeof odBcRender==='function') odBcRender(); }catch(e){}
          odSumCountEnsure('od-dork-eng-count','#dork-gen-card > summary',function(){ var n=document.querySelectorAll('#search-engine-list .engine-btn').length; var sx=document.querySelectorAll('#od-searx-instance option[value^="https://"]').length; return (n+sx)||155; });
          try{ odPresetCountUpdate(); }catch(e){}
          odSumCountEnsure('od-preset-count','#dork-preset-category',function(){ var sel=document.getElementById('dork-preset-category'); if(!sel) return '43/793'; var c=sel.querySelectorAll('optgroup').length,sub=sel.querySelectorAll('option[value]:not([value=""])').length; return c+'/'+sub; });
          var pcard=document.getElementById('dork-preset-category'); if(pcard){ var ps=pcard.closest('details.card'); if(ps){ var ph=ps.querySelector('summary'); var pb=document.getElementById('od-preset-count'); if(ph&&pb&&pb.parentElement!==ph) ph.appendChild(pb); } }
          odSumCountEnsure('gt-overpass-count','#geo-card-overpass > summary',function(){ var os=document.getElementById('gt-overpass-tpl'); return os?os.querySelectorAll('option').length:8; });
          odSumCountEnsure('gt-map-layer-count',null,function(){ var n=0; if(document.getElementById('gt-esri-btn')) n++; if(document.getElementById('gt-osm-btn')) n++; return n||2; });
          var mh=document.querySelector('[data-key="geo-sec-map"]'); if(mh){ var mcard=mh.closest('h3')||mh.parentElement; var mb=document.getElementById('gt-map-layer-count'); if(mcard&&mb&&mb.parentElement!==mcard){ mcard.style.display='flex'; mcard.style.alignItems='center'; mcard.style.gap='8px'; mcard.appendChild(mb); } }
        }
        window.odSumCountsRefresh = odSumCountsRefresh;

        var OD_BLK_IC = {
            search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
            shield:'<path d="M12 3l7 3v5c0 5-3 7.5-7 10-4-2.5-7-5-7-10V6z"/>',
            star:'<path d="M12 3.5l2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.8-5.4 2.8 1-6L3.3 9.9l6-.9z"/>',
            graph:'<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M8 7.5l3 8.5M16 7.5l-3 8.5M8.5 6h7"/>',
            bars:'<path d="M5 20V12M12 20V4M19 20v-6"/>',
            folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
            map:'<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
            image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="M21 16l-5.5-5.5L5 21"/>',
            clock:'<circle cx="12" cy="12" r="8"/><path d="M12 8v5l3 2"/>',
            target:'<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
            list:'<path d="M4 6h16M4 12h16M4 18h10"/>',
            code:'<path d="M8 7l-4 5 4 5M16 7l4 5-4 5M13 6l-2 12"/>',
            link:'<path d="M10 13a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.7 1.7"/><path d="M14 11a4 4 0 0 0-5.7 0l-3 3a4 4 0 1 0 5.7 5.7l1.7-1.7"/>',
            mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M4 7l8 6 8-6"/>',
            user:'<circle cx="12" cy="8" r="3.5"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>',
            globe:'<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.2 2.2 3.5 5 3.5 8s-1.3 5.8-3.5 8c-2.2-2.2-3.5-5-3.5-8s1.3-5.8 3.5-8z"/>',
            tool:'<path d="M14 7l3 3-7 7H7v-3z"/><path d="M16 5l3 3"/>',
            doc:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>',
            refresh:'<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/>',
            box:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12h8M12 8v8"/>',
            pin:'<path d="M12 21s6-5.4 6-11a6 6 0 1 0-12 0c0 5.6 6 11 6 11z"/><circle cx="12" cy="10" r="2.5"/>',
            batch:'<rect x="4" y="5" width="3" height="3" rx=".5"/><rect x="4" y="10.5" width="3" height="3" rx=".5"/><rect x="4" y="16" width="3" height="3" rx=".5"/><path d="M10 6.5h10M10 12h10M10 17.5h10"/>',
            revdns:'<path d="M20 12H8M12 7l-5 5 5 5"/><rect x="16" y="5" width="4" height="14" rx="1"/>',
            cidr:'<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-2h12v2"/>',
            ruler:'<circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="6" r="2.5"/><path d="M7.5 16.3L16.5 7.7" stroke-dasharray="2 2.5"/>',
            radius:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><path d="M12 12L19 8"/>',
            route:'<circle cx="6" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><path d="M8 6h6a3 3 0 0 1 0 6h-4a3 3 0 0 0 0 6h4"/>',
            layers:'<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
            clockpin:'<circle cx="10" cy="13" r="6"/><path d="M10 10v3l2 1.5"/><path d="M18 2.5c1.4 0 2.5 1.1 2.5 2.5 0 2-2.5 4.5-2.5 4.5s-2.5-2.5-2.5-4.5c0-1.4 1.1-2.5 2.5-2.5z"/>'
        };
        var OD_BLK_RULES = [
            [/geo-sec-lookup/, 'pin'],
            [/geo-sec-batch/, 'batch'],
            [/geo-sec-revdns/, 'revdns'],
            [/geo-sec-cidr/, 'cidr'],
            [/geo-sec-dist/, 'ruler'],
            [/geo-sec-radius/, 'radius'],
            [/geo-sec-route/, 'route'],
            [/geo-sec-overpass/, 'layers'],
            [/geo-sec-map/, 'map'],
            [/bc-geo-title/, 'clockpin'],
            [/quick-title|dork|search/, 'search'],
            [/anon|privacy|threat|secure|secur/, 'shield'],
            [/fav|star/, 'star'],
            [/graph|connect/, 'graph'],
            [/dashboard|live|stats|statistics|usage|top 5/, 'bars'],
            [/case|import/, 'folder'],
            [/geo|map|route|radius|overpass|location|coord|distance|proximity/, 'map'],
            [/image|photo|exif|img|c2pa|artifact/, 'image'],
            [/hist|session|cron|recent|time/, 'clock'],
            [/target|param/, 'target'],
            [/preset|category|categor|list/, 'list'],
            [/operator|advanced|adv|code|regex/, 'code'],
            [/link|quick/, 'link'],
            [/mail|smtp|burner/, 'mail'],
            [/user|ident|profile|social|username|bc-id/, 'user'],
            [/dns|rdap|domain|url|http|ssl|whois|network|cidr|\bip\b|vpn|proxy|api/, 'globe'],
            [/tool|module|text|coding/, 'tool'],
            [/doc|changelog|guide|server|installation|python/, 'doc'],
            [/timestamp|tsdec|unix|epoch|snowflake/, 'clock'],
            [/update|health|status|visualping|monitor|watch/, 'refresh']
        ];
        function odBlkIconName(el, txt){
            var k = el.getAttribute('data-key') || el.getAttribute('data-soc-key') || '';
            var sp = el.querySelector('[data-key],[data-soc-key]');
            if (!k && sp) k = sp.getAttribute('data-key') || sp.getAttribute('data-soc-key') || '';
            var kk = k.toLowerCase(), t = (kk + ' ' + txt).toLowerCase();
            for (var i = 0; i < OD_BLK_RULES.length; i++) {
                if (kk && OD_BLK_RULES[i][0].test(kk)) return OD_BLK_RULES[i][1];
            }
            for (var j = 0; j < OD_BLK_RULES.length; j++) {
                if (OD_BLK_RULES[j][0].test(t)) return OD_BLK_RULES[j][1];
            }
            return 'box';
        }
        var OD_BLK_DECOR = /^[\s]*[✦✧★☆✚➕＋↔⇄⏱☑✪❖◆●▪⚡✱✲✳✴✵✶✷✸✹✺✻✼❉❊❋✽✾✿❀❁❂❃❄❅❆❇❈⌚⏰⏳]+[\s]*/;
        function odBlkOneIcon(el){
            var node = null;
            for (var c = el.firstChild; c; c = c.nextSibling){
                if (c.nodeType === 1 && c.classList && (c.classList.contains('od-pin-btn') || c.classList.contains('od-blk-ic'))) continue;
                node = c; break;
            }
            if (!node) return;
            if (node.nodeType === 3){ node.nodeValue = node.nodeValue.replace(OD_BLK_DECOR, ''); return; }
            if (node.nodeType !== 1) return;
            while (node.firstChild && node.firstChild.nodeType === 1 && node.firstChild.classList && node.firstChild.classList.contains('odicon')) node.removeChild(node.firstChild);
            var ft = node.firstChild;
            if (ft && ft.nodeType === 3) ft.nodeValue = ft.nodeValue.replace(OD_BLK_DECOR, '');
        }
        function odBlkTitleIcons(){
            document.querySelectorAll('summary > h3 > svg.od-blk-ic').forEach(function (n) { n.remove(); });
            document.querySelectorAll('details.card > summary, .card > h3, .card h3:first-child').forEach(function (el) {
                if (el.tagName === 'H3' && el.closest('summary')) return;
                var blk = el.querySelector(':scope > svg.od-blk-ic');
                if (!blk && !el.querySelector(':scope > svg')) {
                    var txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
                    var svg = '<svg class="od-blk-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + OD_BLK_IC[odBlkIconName(el, txt)] + '</svg>';
                    var pin = el.querySelector(':scope > .od-pin-btn');
                    if (pin) pin.insertAdjacentHTML('afterend', svg);
                    else el.insertAdjacentHTML('afterbegin', svg);
                    blk = el.querySelector(':scope > svg.od-blk-ic');
                }
                if (blk) odBlkOneIcon(el);
            });
        }
        (function odBlkInit(){
            var tmr = null;
            var run = function(){ try { odBlkTitleIcons(); } catch (e) { console.warn('block icons:', e); } };
            run();
            window.addEventListener('load', run);
            try {
                new MutationObserver(function(){ clearTimeout(tmr); tmr = setTimeout(run, 60); })
                    .observe(document.body, { childList: true, subtree: true });
            } catch (e) {}
        })();




        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', odSumCountsRefresh); else odSumCountsRefresh();
        window.addEventListener('load', function(){ try{ odSumCountsRefresh(); }catch(e){} });
        /* v9.503: preset metadata - risk + recommended engine */
        var OD_PM_I18N = { en:{risk:'Risk',engine:'Recommended engine',low:'Low',medium:'Medium',high:'High',verified:'Verified',dead:'Dead engine',unverified:'Not verified'} };
        var OD_PM_RISK_HIGH = {'grp-secrets':1,'grp-db':1,'grp-login':1,'grp-files':1,'grp-crypto':1,'grp-dark':1,'grp-persons':1,'grp-phone':1,'grp-health':1};
        var OD_PM_RISK_LOW = {'grp-office':1,'grp-archives':1,'grp-vuln':1,'grp-code':1,'grp-paste':1,'grp-dns':1,'grp-legal':1,'grp-mil':1,'grp-whistle':1,'grp-media':1,'grp-edu':1,'grp-academic':1,'grp-datasets':1,'grp-religion':1,'grp-geo':1,'grp-property':1,'grp-tender':1,'grp-chrono':1,'grp-meta':1,'grp-sanc':1};
        var OD_PM_ENGINE = {'grp-secrets':'GitHub','grp-files':'PublicWWW','grp-cloud':'PublicWWW','grp-code':'GitHub','grp-vuln':'Exploit-DB','grp-db':'Google','grp-login':'Shodan','grp-recon':'Shodan','grp-iot':'Shodan','grp-social':'X (Twitter)','grp-mail':'Hunter.io','grp-dns':'CRT.sh','grp-dark':'Ahmia','grp-media':'Google Lens','grp-academic':'Google Scholar','grp-sanc':'OpenSanctions','grp-legal':'OpenCorporates','grp-phone':'Truecaller'};
        function odPmEsc(v){ return (typeof esc==='function') ? esc(String(v)) : String(v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
        function odPresetMetaFromOption(opt){
            if(!opt) return null;
            var grp=''; var g=opt.parentElement; if(g&&g.tagName==='OPTGROUP') grp=g.getAttribute('data-group-key')||'';
            var risk=opt.getAttribute('data-risk') || (OD_PM_RISK_HIGH[grp]?'high':(OD_PM_RISK_LOW[grp]?'low':'medium'));
            var engine=opt.getAttribute('data-engine') || OD_PM_ENGINE[grp] || 'Google';
            return {risk:risk,engine:engine,group:grp};
        }
        window.odPresetMetaFromOption = odPresetMetaFromOption;
        function odPresetResetStateSync(){
            var sel=document.getElementById('dork-preset-category');
            var add=document.getElementById('preset-additive');
            var s=document.getElementById('od-pf-search');
            var r=document.getElementById('od-pf-risk');
            var e=document.getElementById('od-pf-engine');
            var fav=document.getElementById('od-pf-fav');
            var active = !!((sel && sel.value) || (add && add.checked) || (s && s.value && s.value.trim()) || (r && r.value) || (e && e.value) || (fav && fav.getAttribute('aria-pressed') === 'true'));
            var btn=document.getElementById('od-preset-reset-btn');
            if(btn){ btn.classList.toggle('od-preset-reset-active', active); }
        }
        window.odPresetResetStateSync = odPresetResetStateSync;
        function odPresetMetaUpdate(forcedLang){
            var sel=document.getElementById('dork-preset-category'), box=document.getElementById('od-preset-meta');
            if(!sel||!box) { odPresetResetStateSync(); return; }
            var opt=sel.options[sel.selectedIndex];
            if(!opt||!opt.value){ box.innerHTML=''; odPresetResetStateSync(); return; }
            var _stored=(typeof odLsGet==='function')?odLsGet('dork_engine_lang'):'';
            var lang=forcedLang||_stored||(document.getElementById('languageSelect')||{}).value||'en';
            var t=OD_PM_I18N[lang]||OD_PM_I18N.en;
            var m=odPresetMetaFromOption(opt);
            var html='<span class="od-pm-lbl">'+odPmEsc(t.risk)+':</span><span class="od-pm-chip '+m.risk+'">'+odPmEsc(t[m.risk])+'</span>'+
                '<span class="od-pm-sep">·</span><span class="od-pm-lbl">'+odPmEsc(t.engine)+':</span><span class="od-pm-eng">'+odPmEsc(m.engine)+'</span>';
            var h=(typeof window.odPresetHealth==='function')?window.odPresetHealth(opt.value,m.engine):null;
            if(h){
                var txt=h.state==='dead'?t.dead:(h.state==='ok'&&h.checkedAt?t.verified+' '+h.checkedAt.slice(0,10):(h.state==='ok'?t.verified:t.unverified));
                html+='<span class="od-pm-sep">·</span><span class="od-pm-health '+h.state+'">'+odPmEsc(txt)+'</span>';
            }
            box.innerHTML=html;
            odPresetResetStateSync();
        }
        window.odPresetMetaUpdate = odPresetMetaUpdate;
        function odPresetResetAll() {
            try {
                var sel = document.getElementById('dork-preset-category');
                if (sel) { sel.value = ''; sel.selectedIndex = 0; }
                var add = document.getElementById('preset-additive'); if (add) add.checked = false;
                var s = document.getElementById('od-pf-search'); if (s) { s.value = ''; s.dispatchEvent(new Event('input', {bubbles:true})); }
                var r = document.getElementById('od-pf-risk'); if (r) r.value = '';
                var e = document.getElementById('od-pf-engine'); if (e) e.value = '';
                var fav = document.getElementById('od-pf-fav'); if (fav) { fav.classList.remove('active'); fav.setAttribute('aria-pressed','false'); }
                var res = document.getElementById('od-pf-results'); if (res) res.innerHTML = '';
                var empty = document.getElementById('od-pf-empty'); if (empty) { empty.hidden = true; empty.textContent = ''; }
                var recent = document.getElementById('od-pf-recent'); if (recent) recent.innerHTML = '';
                var meta = document.getElementById('od-preset-meta'); if (meta) meta.innerHTML = '';
                /* Clear the dork fields the presets filled (additive chains), keep free-typed text/keywords. */
                ['dork-filetype','dork-inurl','dork-intitle','dork-intext','dork-inanchor','dork-numrange','dork-after','dork-before','dork-allintitle','dork-allinurl','dork-allintext','dork-exclude-intitle','dork-exclude-intext','dork-exclude-filetype','dork-exclude-words','dork-imgsize'].forEach(function(id){
                    var el=document.getElementById(id); if(el) el.value='';
                });
                var lic=document.getElementById('dork-license'); if(lic) lic.selectedIndex=0;
                if (typeof odPresetMetaUpdate === 'function') odPresetMetaUpdate();
                if (typeof updateDork === 'function') updateDork();
                // refresh preset finder internal state if present
                if (typeof window.odPresetFinderReset === 'function') window.odPresetFinderReset();
                else if (typeof window.odPresetFinderRender === 'function') window.odPresetFinderRender();
                if (typeof odPresetResetStateSync === 'function') odPresetResetStateSync();
            } catch (err) { console.warn('odPresetResetAll failed', err); }
        }
        window.odPresetResetAll = odPresetResetAll;
        document.addEventListener('DOMContentLoaded', function(){
            var add = document.getElementById('preset-additive');
            if (add) add.addEventListener('change', odPresetResetStateSync);
            var sel = document.getElementById('dork-preset-category');
            if (sel) sel.addEventListener('change', odPresetResetStateSync);
            odPresetResetStateSync();
        });

        function handleCategoryPreset(selectElement) {
            const val = selectElement.value;
            if (!val) return;
            const additive = document.getElementById('preset-additive').checked;

            if (!additive) {
                if (currentMode !== 'single') odSetMode('single');

                document.getElementById('dork-filetype').value = '';
                document.getElementById('dork-inurl').value = '';
                document.getElementById('dork-intitle').value = '';
                document.getElementById('dork-intext').value = '';
                document.getElementById('dork-keywords').value = '';
                document.getElementById('dork-inanchor').value = '';
                document.getElementById('dork-numrange').value = '';
                document.getElementById('dork-after').value = '';
                document.getElementById('dork-before').value = '';
                document.getElementById('dork-allintitle').value = '';
                document.getElementById('dork-allinurl').value = '';
                document.getElementById('dork-allintext').value = '';
                document.getElementById('dork-exclude-intitle').value = '';
                document.getElementById('dork-exclude-intext').value = '';
                document.getElementById('dork-exclude-filetype').value = '';
                const ewPre = document.getElementById('dork-exclude-words'); if (ewPre) ewPre.value = '';
                const isPre = document.getElementById('dork-imgsize'); if (isPre) isPre.value = '';
                const liPre = document.getElementById('dork-license'); if (liPre) liPre.selectedIndex = 0;
                document.getElementById('dork-or').value = '';
                document.getElementById('dork-site').value = '';
                const subPre = document.getElementById('dork-subdomains'); if (subPre) subPre.checked = false;
            }

            switch(val) {
                case 'env': setPresetField('dork-filetype','env'); setPresetField('dork-inurl','.env'); break;
                case 'git': setPresetField('dork-inurl','/.git'); setPresetField('dork-intitle','Index of /.git'); break;
                case 's3': setPresetField('dork-inurl','s3.amazonaws.com'); break;
                case 'k8s': setPresetField('dork-intext','apiVersion: v1 secret'); break;
                case 'tfstate': setPresetField('dork-filetype','json'); setPresetField('dork-inurl','terraform.tfstate'); break;
                case 'dockercompose': setPresetField('dork-filetype','yml'); setPresetField('dork-inurl','docker-compose'); break;
                case 'swagger': setPresetField('dork-inurl','swagger-ui.html'); setPresetField('dork-intitle','Swagger UI'); break;
                case 'graphql': setPresetField('dork-inurl','/graphql'); break;
                case 'postman': setPresetField('dork-filetype','json'); setPresetField('dork-intext','postman_collection'); break;
                case 'wellknown': setPresetField('dork-inurl','/.well-known/'); break;
                case 'rsa': setPresetField('dork-filetype','pem'); setPresetField('dork-intext','BEGIN RSA PRIVATE KEY'); break;
                case 'apikey': setPresetField('dork-intext','api_key'); break;
                case 'dbconn': setPresetField('dork-intext','Server=myServerAddress;Database='); break;
                case 'jwt': setPresetField('dork-intext','eyJhbGciOi'); break;
                case 'keepass': setPresetField('dork-filetype','kdbx'); break;
                case 'vpn': setPresetField('dork-filetype','ovpn'); break;
                case 'phpmyadmin': setPresetField('dork-inurl','phpmyadmin'); break;
                case 'adminer': setPresetField('dork-inurl','adminer.php'); break;
                case 'wpconfig': setPresetField('dork-inurl','wp-config.php.bak'); break;
                case 'drupalsettings': setPresetField('dork-inurl','settings.local.php'); break;
                case 'jenkinslogs': setPresetField('dork-inurl','/job/'); setPresetField('dork-intitle','Dashboard [Jenkins]'); break;
                case 'travis': setPresetField('dork-filetype','yml'); setPresetField('dork-inurl','.travis.yml'); break;
                case 'gitlabci': setPresetField('dork-filetype','yml'); setPresetField('dork-inurl','.gitlab-ci.yml'); break;
                case 'admin': setPresetField('dork-inurl','admin'); break;
                case 'grafana': setPresetField('dork-intitle','Grafana'); break;
                case 'kibana': setPresetField('dork-intitle','Kibana'); break;
                case 'cpanel': setPresetField('dork-inurl','cpanel'); break;
                case 'dir': setPresetField('dork-intitle','Index of /'); break;
                case 'logs': setPresetField('dork-filetype','log'); break;
                case 'sqldump': setPresetField('dork-filetype','sql'); setPresetField('dork-intext','INSERT INTO'); break;
                case 'archives': setPresetField('dork-filetype','zip'); setPresetField('dork-inurl','backup'); break;
                case 'confidential': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','confidential'); break;
                case 'financial': setPresetField('dork-filetype','xlsx'); setPresetField('dork-intext','payroll OR budget'); break;
                case 'worddocs': setPresetField('dork-filetype','docx'); break;
                case 'webcam': setPresetField('dork-intitle','Live View / -cam'); setPresetField('dork-inurl','view/index.shtml'); break;
                case 'ipcamera': setPresetField('dork-intitle','Axis Camera'); setPresetField('dork-inurl','axis-cgi'); break;
                case 'router': setPresetField('dork-intitle','Login - Router'); setPresetField('dork-inurl','level1.html'); break;
                case 'homeassistant': setPresetField('dork-intitle','Home Assistant'); setPresetField('dork-inurl',':8123'); break;
                case 'mqtt': setPresetField('dork-intext','mqtt'); setPresetField('dork-filetype','conf'); break;
                case 'nas': setPresetField('dork-intitle','QNAP / Synology'); setPresetField('dork-inurl','webman'); break;
                case 'printer': setPresetField('dork-intitle','Printer Status / HP LaserJet'); break;
                case 'phpinfo': setPresetField('dork-inurl','phpinfo.php'); break;
                case 'sqlext': setPresetField('dork-intext','You have an error in your SQL syntax'); break;
                case 'owa': setPresetField('dork-intitle','Outlook Web App'); break;
                case 'confluence': setPresetField('dork-inurl','/confluence'); break;
                case 'gitlab': setPresetField('dork-intitle','GitLab'); break;
                case 'pastebin': setPresetField('dork-keywords','site:pastebin.com'); setPresetField('dork-intext','password'); break;
                case 'pcap': setPresetField('dork-filetype','pcap'); break;
                case 'p12': setPresetField('dork-filetype','p12'); break;
                case 'idrsa': setPresetField('dork-intitle','Index of'); setPresetField('dork-keywords','id_rsa'); break;
                case 'emaillist': setPresetField('dork-filetype','xlsx'); setPresetField('dork-intext','@gmail.com'); break;
                case 'cv': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','curriculum vitae'); break;
                /* v9.185: new presets (Military & Geopolitics + expansions) */
                case 'mil-doc': setPresetField('dork-site','.mil'); setPresetField('dork-filetype','pdf'); break;
                case 'mil-kml': setPresetField('dork-filetype','kml'); setPresetField('dork-intext','base'); break;
                case 'mil-drone': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','UAV specifications'); break;
                case 'mil-crisis': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','crisis management plan'); break;
                case 'mil-bio': setPresetField('dork-site','.mil'); setPresetField('dork-intitle','biography'); break;
                case 'mil-proc': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','tender OR "contract award"'); break;
                case 'awskeys': setPresetField('dork-intext','aws_access_key_id'); break;
                case 'slacktok': setPresetField('dork-intext','xoxb-'); break;
                case 'sshkey': setPresetField('dork-intext','BEGIN OPENSSH PRIVATE KEY'); break;
                case 'graphiql': setPresetField('dork-inurl','/graphiql'); break;
                case 'apidocs': setPresetField('dork-inurl','/api'); setPresetField('dork-intitle','API Documentation'); break;
                case 'dsstore': setPresetField('dork-inurl','.DS_Store'); break;
                case 'jenkinsdash': setPresetField('dork-intitle','Dashboard [Jenkins]'); break;
                case 'adminpanel': setPresetField('dork-intitle','admin panel'); break;
                case 'bakfiles': setPresetField('dork-inurl','.bak'); break;
                /* v9.186: Transport, Krypto, Darknet */
                case 'ais': setPresetField('dork-intitle','AIS'); setPresetField('dork-intext','vessel'); break;
                case 'shipdocs': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','vessel particulars'); break;
                case 'flightplans': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','flight plan'); break;
                case 'cargomanifest': setPresetField('dork-intitle','Index of'); setPresetField('dork-intext','manifest'); break;
                case 'livetracking': setPresetField('dork-intitle','live tracking'); break;
                case 'portdocs': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','port call'); break;
                case 'seedphrase': setPresetField('dork-filetype','txt'); setPresetField('dork-intext','seed phrase'); break;
                case 'walletdat': setPresetField('dork-intitle','Index of'); setPresetField('dork-keywords','wallet.dat'); break;
                case 'exchkeys': setPresetField('dork-intext','api_key'); setPresetField('dork-keywords','binance'); break;
                case 'ledgerbackup': setPresetField('dork-filetype','json'); setPresetField('dork-intext','ledger'); break;
                case 'ethkeys': setPresetField('dork-intext','PRIVATE KEY'); setPresetField('dork-keywords','ethereum'); break;
                case 'miningconf': setPresetField('dork-filetype','conf'); setPresetField('dork-intext','stratum'); break;
                case 'dbdump': setPresetField('dork-intitle','Index of'); setPresetField('dork-keywords','dump.sql'); break;
                case 'combolist': setPresetField('dork-inurl','combo'); setPresetField('dork-filetype','txt'); break;
                case 'credsdump': setPresetField('dork-filetype','txt'); setPresetField('dork-intext','email:password'); break;
                case 'breachforum': setPresetField('dork-inurl','/forum/'); setPresetField('dork-intext','leaked database'); break;
                case 'pastemirror': setPresetField('dork-inurl','/paste'); setPresetField('dork-intext','password'); break;
                case 'onionmirror': setPresetField('dork-keywords','onion'); setPresetField('dork-intext','mirror'); break;
                /* v9.189: filled gaps in existing categories */
                case 'azureblob': setPresetField('dork-inurl','blob.core.windows.net'); break;
                case 'gcsbucket': setPresetField('dork-inurl','storage.googleapis.com'); break;
                case 'k8sdash': setPresetField('dork-intitle','Kubernetes Dashboard'); break;
                case 'firebase': setPresetField('dork-intext','firebase'); setPresetField('dork-keywords','apiKey'); break;
                case 'clientsecret': setPresetField('dork-intext','client_secret'); break;
                case 'elastic': setPresetField('dork-intitle','Elasticsearch'); break;
                case 'solradmin': setPresetField('dork-intitle','Solr Admin'); break;
                case 'circleci': setPresetField('dork-inurl','.circleci/config.yml'); break;
                case 'teamcity': setPresetField('dork-inurl','teamcity'); setPresetField('dork-intitle','Log in'); break;
                case 'pfsense': setPresetField('dork-intitle','pfSense'); break;
                case 'esxi': setPresetField('dork-intitle','VMware ESXi'); break;
                case 'rdpweb': setPresetField('dork-inurl','tsweb'); setPresetField('dork-intitle','Remote Desktop'); break;
                case 'tomcatmgr': setPresetField('dork-inurl','/manager/html'); setPresetField('dork-intitle','Tomcat'); break;
                case 'bashhistory': setPresetField('dork-inurl','.bash_history'); break;
                case 'mboxdump': setPresetField('dork-filetype','mbox'); break;
                case 'netdiagram': setPresetField('dork-filetype','vsd'); setPresetField('dork-intext','network'); break;
                case 'ptreport': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','penetration test report'); break;
                case 'orgchart': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','organizational chart'); break;
                /* v9.190: image formats (subcategory in Media) */
                case 'img-jpg': setPresetField('dork-filetype','jpg'); break;
                case 'img-png': setPresetField('dork-filetype','png'); break;
                case 'img-gif': setPresetField('dork-filetype','gif'); break;
                case 'img-webp': setPresetField('dork-filetype','webp'); break;
                case 'img-svg': setPresetField('dork-filetype','svg'); break;
                case 'img-bmp': setPresetField('dork-filetype','bmp'); break;
                case 'img-tiff': setPresetField('dork-filetype','tiff'); break;
                case 'img-psd': setPresetField('dork-filetype','psd'); break;
                case 'img-heic': setPresetField('dork-filetype','heic'); break;
                case 'img-avif': setPresetField('dork-filetype','avif'); break;
                case 'img-raw': setPresetField('dork-filetype','raw'); break;
                case 'img-dng': setPresetField('dork-filetype','dng'); break;
                case 'img-cr2': setPresetField('dork-filetype','cr2'); break;
                case 'img-nef': setPresetField('dork-filetype','nef'); break;
                case 'img-arw': setPresetField('dork-filetype','arw'); break;
                case 'img-orf': setPresetField('dork-filetype','orf'); break;
                case 'img-rw2': setPresetField('dork-filetype','rw2'); break;
                case 'img-raf': setPresetField('dork-filetype','raf'); break;
                case 'vid-mp4': setPresetField('dork-filetype','mp4'); break;
                case 'vid-avi': setPresetField('dork-filetype','avi'); break;
                case 'vid-mkv': setPresetField('dork-filetype','mkv'); break;
                case 'vid-mov': setPresetField('dork-filetype','mov'); break;
                case 'vid-wmv': setPresetField('dork-filetype','wmv'); break;
                case 'vid-flv': setPresetField('dork-filetype','flv'); break;
                case 'vid-webm': setPresetField('dork-filetype','webm'); break;
                case 'vid-m4v': setPresetField('dork-filetype','m4v'); break;
                case 'vid-mpg': setPresetField('dork-filetype','mpg'); break;
                case 'vid-m2ts': setPresetField('dork-filetype','m2ts'); break;
                case 'vid-ts': setPresetField('dork-filetype','ts'); break;
                case 'vid-vob': setPresetField('dork-filetype','vob'); break;
                case 'vid-asf': setPresetField('dork-filetype','asf'); break;
                case 'vid-divx': setPresetField('dork-filetype','divx'); break;
                case 'vid-3gp': setPresetField('dork-filetype','3gp'); break;
                case 'vid-3g2': setPresetField('dork-filetype','3g2'); break;
                case 'vid-hevc': setPresetField('dork-filetype','hevc'); break;
                case 'vid-h264': setPresetField('dork-filetype','h264'); break;
                case 'vid-mjpeg': setPresetField('dork-filetype','mjpeg'); break;
                case 'vidraw-r3d': setPresetField('dork-filetype','r3d'); break;
                case 'vidraw-proresraw': setPresetField('dork-intext','ProRes RAW'); setPresetField('dork-filetype','mov'); break;
                case 'vidraw-braw': setPresetField('dork-filetype','braw'); break;
                case 'vidraw-mxf': setPresetField('dork-filetype','mxf'); break;
                case 'vidraw-prores': setPresetField('dork-filetype','mov'); setPresetField('dork-intext','prores'); break;
                case 'vidraw-cinemadng': setPresetField('dork-filetype','dng'); setPresetField('dork-intext','cinemadng'); break;
                case 'vidraw-avchd': setPresetField('dork-filetype','mts'); break;
                case 'vidraw-xavc': setPresetField('dork-filetype','mp4'); setPresetField('dork-intext','xavc'); break;
                case 'vidraw-dnxhd': setPresetField('dork-filetype','mxf'); setPresetField('dork-intext','dnxhd'); break;
                case 'vidraw-gpr': setPresetField('dork-filetype','gpr'); break;
                case 'vidraw-dv': setPresetField('dork-filetype','dv'); break;
                case 'vidraw-m2v': setPresetField('dork-filetype','m2v'); break;
                case 'opendir': setPresetField('dork-intitle','Index of'); setPresetField('dork-keywords','mp4 OR mp3'); break;
                                case 'soc-li': setPresetField('dork-site','linkedin.com'); setPresetField('dork-inurl','/in/'); break;
                case 'soc-fb': setPresetField('dork-site','facebook.com'); setPresetField('dork-inurl','/people/'); break;
                case 'soc-x': setPresetField('dork-site','x.com'); break;
                case 'soc-x-adv': setPresetField('dork-site','x.com'); setPresetField('dork-keywords','from: since: until: filter:links'); break;
                case 'soc-spotify': setPresetField('dork-site','open.spotify.com'); break;
                case 'soc-letterboxd': setPresetField('dork-site','letterboxd.com'); break;
                case 'soc-goodreads': setPresetField('dork-site','goodreads.com'); break;
                case 'soc-behance': setPresetField('dork-site','behance.net'); break;
                case 'soc-dribbble': setPresetField('dork-site','dribbble.com'); break;
                case 'soc-deviantart': setPresetField('dork-site','deviantart.com'); break;
                case 'soc-patreon': setPresetField('dork-site','patreon.com'); break;
                case 'soc-kofi': setPresetField('dork-site','ko-fi.com'); break;
                case 'soc-kaggle': setPresetField('dork-site','kaggle.com'); break;
                case 'soc-leetcode': setPresetField('dork-site','leetcode.com'); break;
                case 'soc-chess': setPresetField('dork-site','chess.com'); break;
                case 'soc-rumble': setPresetField('dork-site','rumble.com'); break;
                case 'soc-odysee': setPresetField('dork-site','odysee.com'); break;
                case 'soc-alltrails': setPresetField('dork-site','alltrails.com'); break;
                case 'soc-venmo': setPresetField('dork-site','venmo.com'); break;
                case 'soc-ig': setPresetField('dork-site','instagram.com'); break;
                case 'soc-forum': setPresetField('dork-intitle','forum'); setPresetField('dork-inurl','viewtopic.php'); break;
                case 'mail-csv': setPresetField('dork-filetype','csv'); setPresetField('dork-intext','@gmail.com'); break;
                case 'mail-vcf': setPresetField('dork-filetype','vcf'); setPresetField('dork-intext','BEGIN:VCARD'); break;
                case 'mail-eml': setPresetField('dork-filetype','eml'); break;
                case 'mail-xlsx': setPresetField('dork-filetype','xlsx'); setPresetField('dork-intext','@'); break;
                case 'geo-kml': setPresetField('dork-filetype','kml'); break;
                case 'geo-kmz': setPresetField('dork-filetype','kmz'); break;
                case 'geo-gpx': setPresetField('dork-filetype','gpx'); break;
                case 'geo-geojson': setPresetField('dork-filetype','geojson'); break;
                case 'fin-invoice': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','invoice'); break;
                case 'fin-salary': setPresetField('dork-filetype','xlsx'); setPresetField('dork-intext','salary'); break;
                case 'fin-bank': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','account statement'); break;
                case 'fin-cv': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','curriculum vitae'); setPresetField('dork-keywords','CFO OR accountant OR controller'); break; /* v9.72: targeted finance CV */
                case 'edu-site': setPresetField('dork-site','edu'); setPresetField('dork-filetype','pdf'); break;
                case 'edu-theses': setPresetField('dork-filetype','pdf'); setPresetField('dork-intitle','thesis'); break;
                case 'edu-lecture': setPresetField('dork-filetype','ppt'); setPresetField('dork-intitle','lecture'); break;
                case 'edu-pipermail': setPresetField('dork-inurl','pipermail'); break;
                case 'med-music': setPresetField('dork-filetype','mp3'); break;
                case 'med-index': setPresetField('dork-intitle','index of'); setPresetField('dork-intext','mp4'); break;
                case 'med-sub': setPresetField('dork-filetype','srt'); break;
                case 'med-torrent': setPresetField('dork-intitle','torrent'); setPresetField('dork-inurl','torrent'); break;
                case 'crtsh': document.getElementById('api-provider-select').value = 'crtsh'; setPresetField('dork-site','crt.sh'); setPresetField('dork-keywords','certificate transparency'); break;
                case 'virustotal': document.getElementById('api-provider-select').value = 'virustotal'; setPresetField('dork-site','virustotal.com'); setPresetField('dork-keywords','domain report'); break;
                /* v9.203: new presets - secrets, infrastructure, recon, geo, e-commerce, whistleblowing */
                case 'stripe': setPresetField('dork-intext','sk_live_'); break;
                case 'gsacct': setPresetField('dork-filetype','json'); setPresetField('dork-intext','client_email'); setPresetField('dork-keywords','private_key'); break;
                case 'npmrc': setPresetField('dork-inurl','.npmrc'); setPresetField('dork-intext','_authToken'); break;
                case 'filezilla': setPresetField('dork-filetype','xml'); setPresetField('dork-intext','RecentServers'); setPresetField('dork-keywords','FileZilla'); break;
                case 'ppk': setPresetField('dork-filetype','ppk'); setPresetField('dork-intext','PuTTY-User-Key'); break;
                case 'railsyml': setPresetField('dork-filetype','yml'); setPresetField('dork-intext','password'); setPresetField('dork-keywords','database'); break;
                case 'cisco': setPresetField('dork-inurl','.cfg'); setPresetField('dork-intext','enable secret'); break;
                case 'wpaconf': setPresetField('dork-filetype','conf'); setPresetField('dork-intext','psk='); break;
                case 'zonefile': setPresetField('dork-filetype','txt'); setPresetField('dork-intext',' IN SOA '); break;
                case 'magento': setPresetField('dork-inurl','app/etc/local.xml'); setPresetField('dork-keywords','Magento'); break;
                case 'nagios': setPresetField('dork-inurl','nagios'); setPresetField('dork-intitle','status'); break;
                case 'pghba': setPresetField('dork-inurl','pg_hba.conf'); break;
                case 'assetreg': setPresetField('dork-filetype','xlsx'); setPresetField('dork-intext','asset register'); break;
                case 'isoaudit': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','ISO 27001'); setPresetField('dork-keywords','audit'); break;
                case 'geo-shp': setPresetField('dork-filetype','shp'); break;
                case 'ecom-cust': setPresetField('dork-filetype','csv'); setPresetField('dork-intext','customer'); setPresetField('dork-keywords','@'); break;
                case 'ecom-order': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','order confirmation'); break;
                case 'ecom-booking': setPresetField('dork-filetype','xlsx'); setPresetField('dork-intext','booking'); setPresetField('dork-keywords','reservation'); break;
                case 'ecom-shpat': setPresetField('dork-intext','shpat_'); break;
                case 'wb-securedrop': setPresetField('dork-intitle','SecureDrop'); setPresetField('dork-intext','Source'); break;
                case 'wb-globaleaks': setPresetField('dork-intitle','GlobaLeaks'); break;
                case 'wb-presskit': setPresetField('dork-intitle','Index of'); setPresetField('dork-keywords','press kit'); break;
                /* v9.205: 54 new presets across all 22 categories */
                case 'kubeconfig': setPresetField('dork-intext','client-certificate-data'); setPresetField('dork-keywords','kubeconfig'); break;
                case 'sonarqube': setPresetField('dork-intitle','SonarQube'); break;
                case 'sentrydsn': setPresetField('dork-intext','SENTRY_DSN'); break;
                case 'oci': setPresetField('dork-intext','private_key_path'); setPresetField('dork-keywords','tenancy'); break;
                case 'wsdl': setPresetField('dork-filetype','wsdl'); break;
                case 'swaggerjson': setPresetField('dork-filetype','json'); setPresetField('dork-intext','swagger'); setPresetField('dork-keywords','basePath'); break;
                case 'har': setPresetField('dork-filetype','har'); setPresetField('dork-intext','Authorization'); break;
                case 'gitlabtok': setPresetField('dork-intext','glpat-'); break;
                case 'githubtok': setPresetField('dork-intext','ghp_'); break;
                case 'sendgrid': setPresetField('dork-intext','SG.'); break;
                case 'netrc': setPresetField('dork-inurl','.netrc'); setPresetField('dork-intext','password'); break;
                case 'mongodburi': setPresetField('dork-intext','mongodb+srv://'); break;
                case 'mycnf': setPresetField('dork-filetype','cnf'); setPresetField('dork-intext','password'); setPresetField('dork-keywords','mysql'); break;
                case 'joomla': setPresetField('dork-inurl','configuration.php'); setPresetField('dork-intext','public $secret'); setPresetField('dork-keywords','Joomla'); break;
                case 'woocsv': setPresetField('dork-filetype','csv'); setPresetField('dork-intext','billing_first_name'); setPresetField('dork-keywords','@'); break;
                case 'drone': setPresetField('dork-inurl','.drone.yml'); break;
                case 'argocd': setPresetField('dork-intitle','Argo CD'); break;
                case 'bamboo': setPresetField('dork-intitle','Bamboo'); break;
                case 'keycloak': setPresetField('dork-intitle','Keycloak'); setPresetField('dork-inurl','admin'); break;
                case 'zabbix': setPresetField('dork-intitle','Zabbix'); break;
                case 'proxmox': setPresetField('dork-intitle','Proxmox'); break;
                case 'unifi': setPresetField('dork-intitle','UniFi'); break;
                case 'publishsettings': setPresetField('dork-filetype','publishsettings'); break;
                case 'swp': setPresetField('dork-inurl','.swp'); break;
                case 'xlsxpass': setPresetField('dork-filetype','xlsx'); setPresetField('dork-intext','password'); break;
                case 'pptconf': setPresetField('dork-filetype','pptx'); setPresetField('dork-intext','confidential'); break;
                case 'empdir': setPresetField('dork-filetype','xlsx'); setPresetField('dork-intext','employee directory'); break;
                case 'secpolicy': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','password policy'); break;
                case 'vcenter': setPresetField('dork-intitle','vCenter'); break;
                case 'ipmi': setPresetField('dork-intitle','IPMI'); break;
                case 'supervisor': setPresetField('dork-inurl','supervisord'); setPresetField('dork-intitle','status'); break;
                case 'soc-tt': setPresetField('dork-site','tiktok.com'); break;
                case 'soc-tg': setPresetField('dork-site','t.me'); break;
                case 'mail-pst': setPresetField('dork-filetype','pst'); break;
                case 'mail-nsf': setPresetField('dork-filetype','nsf'); break;
                case 'geo-dwg': setPresetField('dork-filetype','dwg'); break;
                case 'geo-gpkg': setPresetField('dork-filetype','gpkg'); break;
                case 'fin-tax': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','tax return'); break;
                case 'fin-board': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','board pack'); break;
                case 'edu-exam': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','final exam'); setPresetField('dork-keywords','answers'); break;
                case 'edu-grant': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','grant proposal'); break;
                case 'aud-flac': setPresetField('dork-filetype','flac'); break;
                case 'aud-wav': setPresetField('dork-filetype','wav'); break;
                case 'aud-ogg': setPresetField('dork-filetype','ogg'); break;
                case 'mil-fouo': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','FOR OFFICIAL USE ONLY'); break;
                case 'mil-freq': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','frequency list'); break;
                case 'trans-crew': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','crew list'); break;
                case 'trans-route': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','route plan'); break;
                /* v9.332: License plates & vehicles – dorks for reference/lookup, not owner data */
                case 'plate-format': setPresetField('dork-keywords','site:europlates.eu OR site:worldlicenseplates.com OR site:globallicenseplates.com'); setPresetField('dork-intext','license plate format'); break;
                case 'plate-codes': setPresetField('dork-keywords','"international registration letter" OR "vehicle registration code"'); break;
                case 'plate-bellingcat': setPresetField('dork-keywords','site:bellingcat.com "license plate" OR site:bellingcat.gitbook.io "license plate"'); break;
                /* v9.333: subcategory "country lookups" – official vehicle data, not owner lookups */
                case 'plate-dk': setPresetField('dork-keywords','"license plate lookup" OR "motor registry" "inspection history"'); break;
                case 'plate-uk': setPresetField('dork-keywords','site:vehicleenquiry.service.gov.uk OR site:gov.uk "get vehicle information from DVLA"'); setPresetField('dork-intext','registration number'); break;
                case 'plate-us': setPresetField('dork-keywords','site:dmv.gov "vehicle information" OR site:dmv.ny.gov/records/drivers-privacy-protection-act-dppa'); setPresetField('dork-intext','DPPA'); break;
                case 'plate-de': setPresetField('dork-keywords','site:zentralruf.de "Kennzeichen" OR site:kba.de "Fahrzeugregisterauskunft"'); setPresetField('dork-intext','Halterauskunft'); break;
                case 'plate-es': setPresetField('dork-keywords','site:sede.dgt.gob.es "informe de un vehículo" OR site:sede.dgt.gob.es "distintivo ambiental"'); setPresetField('dork-intext','matrícula'); break;
                case 'plate-cn': setPresetField('dork-keywords','site:gov.cn "交管12123" "机动车信息查询" OR site:gat.gov.cn "机动车信息查询"'); setPresetField('dork-intext','交管12123'); break;
                case 'plate-ru': setPresetField('dork-keywords','site:gosuslugi.ru "выписка из реестра транспортных средств" OR "Госуслуги" "ГИБДД" "проверка автомобиля"'); setPresetField('dork-intext','VIN'); break;
                case 'plate-eucaris': setPresetField('dork-keywords','site:eucaris.net "vehicle registration" OR site:eucaris-reg.info "vehicle data"'); setPresetField('dork-intext','EUCARIS'); break;
                case 'plate-decoder': setPresetField('dork-keywords','"license plate decoder API" OR "number plate recognition API"'); break;
                case 'plate-diplomatic': setPresetField('dork-keywords','"diplomatic plates" code OR "military plate" identification'); break;
                case 'plate-gallery': setPresetField('dork-keywords','"license plate gallery" OR "number plates of the world"'); break;
                case 'elecwallet': setPresetField('dork-keywords','electrum wallet'); break;
                case 'metamask': setPresetField('dork-filetype','json'); setPresetField('dork-intext','mnemonic'); break;
                case 'stealerlogs': setPresetField('dork-filetype','txt'); setPresetField('dork-intext','discord.com'); setPresetField('dork-keywords','password'); break;
                case 'ransomblog': setPresetField('dork-keywords','ransomware'); setPresetField('dork-intext','victims'); break;
                case 'wb-pgp': setPresetField('dork-intext','BEGIN PGP PUBLIC KEY BLOCK'); setPresetField('dork-keywords','journalist'); break;
                case 'wb-foia': setPresetField('dork-inurl','foia'); setPresetField('dork-intitle','request'); break;
                case 'wc-index': setPresetField('dork-intitle','Index of'); setPresetField('dork-keywords','webcam'); break;
                case 'wc-live': setPresetField('dork-intitle','live view'); break;
                case 'wc-ipcam': setPresetField('dork-intitle','IP Camera'); break;
                case 'wc-netcam': setPresetField('dork-inurl','/view/index.shtml'); break;
                case 'per-cv': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','curriculum vitae'); break;
                case 'per-resume': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','resume'); break;
                case 'per-faculty': setPresetField('dork-filetype','pdf'); setPresetField('dork-intitle','faculty'); break;
                case 'per-court': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','court records'); break;
                case 'per-dir': setPresetField('dork-filetype','xlsx'); setPresetField('dork-intext','employee list'); break;
                case 'ph-xlsx': setPresetField('dork-filetype','xlsx'); setPresetField('dork-intext','phone number'); break;
                case 'ph-sms': setPresetField('dork-intitle','SMS gateway'); break;
                case 'ph-ivr': setPresetField('dork-intitle','IVR'); break;
                case 'ph-dir': setPresetField('dork-intitle','phone directory'); break;
                case 'ph-fax': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','fax number'); break;
                case 'prop-assess': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','property assessment'); break;
                case 'prop-deed': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','property deed'); break;
                case 'prop-plan': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','site plan'); break;
                case 'prop-reg': setPresetField('dork-intitle','land registry'); break;
                case 'prop-sale': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','real estate listing'); break;
                case 'ds-census': setPresetField('dork-filetype','csv'); setPresetField('dork-intext','census'); break;
                case 'ds-budget': setPresetField('dork-filetype','xlsx'); setPresetField('dork-intext','budget'); break;
                case 'ds-tender': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','tender'); break;
                case 'ds-stats': setPresetField('dork-filetype','csv'); setPresetField('dork-intext','statistics'); break;
                case 'inf-eia': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','environmental impact assessment'); break;
                case 'inf-permit': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','building permit'); break;
                case 'inf-scada': setPresetField('dork-intitle','SCADA'); break;
                case 'inf-water': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','wastewater'); break;
                case 'ac-paper': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','research article'); break;
                case 'ac-preprint': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','preprint'); break;
                case 'ac-dataset': setPresetField('dork-filetype','csv'); setPresetField('dork-intext','dataset'); break;
                case 'ac-poster': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','conference poster'); break;
                case 'rl-member': setPresetField('dork-filetype','xlsx'); setPresetField('dork-intext','membership list'); break;
                case 'rl-news': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','parish newsletter'); break;
                case 'rl-register': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','parish register'); break;
                case 'rl-foundation': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','foundation'); break;
                case 'he-trial': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','clinical trial'); break;
                case 'he-dicom': setPresetField('dork-filetype','dcm'); break;
                case 'he-protocol': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','treatment protocol'); break;
                case 'he-animal': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','animal study'); break;
                case 'ar-listserv': setPresetField('dork-inurl','/listserv/'); break;
                case 'ar-usenet': setPresetField('dork-keywords','usenet archive'); break;
                case 'ar-ftp': setPresetField('dork-intitle','Index of'); setPresetField('dork-inurl','/ftp/'); break;
                case 'ar-gopher': setPresetField('dork-keywords','gopher'); setPresetField('dork-filetype','txt'); break;
                case 'vuln-sqli': setPresetField('dork-inurl','id='); setPresetField('dork-intext','SQL syntax'); break;
                case 'vuln-lfi': setPresetField('dork-inurl','../'); break;
                case 'vuln-rfi': setPresetField('dork-inurl','?url=http://'); break;
                case 'vuln-exploitdb': setPresetField('dork-site','exploit-db.com'); setPresetField('dork-intext','CVE-'); break;
                case 'vuln-cve': setPresetField('dork-site','github.com'); setPresetField('dork-keywords','CVE- exploit'); break;
                case 'vuln-phpinfo': setPresetField('dork-inurl','phpinfo.php'); break;
                case 'vuln-error': setPresetField('dork-intext','Fatal error'); setPresetField('dork-intext','on line'); break;
                case 'vuln-xxe': setPresetField('dork-filetype','xml'); setPresetField('dork-intext','<!DOCTYPE'); break;
                case 'code-github-raw': setPresetField('dork-site','github.com'); setPresetField('dork-intext','api_key'); break;
                case 'code-gist': setPresetField('dork-site','gist.github.com'); setPresetField('dork-intext','password'); break;
                case 'code-bitbucket': setPresetField('dork-site','bitbucket.org'); setPresetField('dork-intext','secret'); break;
                case 'code-gitlab-snippet': setPresetField('dork-site','gitlab.com'); setPresetField('dork-inurl','/-/snippets/'); setPresetField('dork-intext','token'); break;
                case 'code-env-repo': setPresetField('dork-site','github.com'); setPresetField('dork-inurl','.env'); setPresetField('dork-intext','DB_PASSWORD'); break;
                case 'code-hardcoded': setPresetField('dork-site','github.com'); setPresetField('dork-intext','AKIA'); break;
                case 'paste-pastebin': setPresetField('dork-site','pastebin.com'); setPresetField('dork-intext','password'); break;
                case 'paste-hastebin': setPresetField('dork-site','hastebin.com'); setPresetField('dork-intext','api_key'); break;
                case 'paste-rentry': setPresetField('dork-site','rentry.co'); setPresetField('dork-intext','token'); break;
                case 'paste-justpaste': setPresetField('dork-site','justpaste.it'); setPresetField('dork-intext','password'); break;
                case 'paste-ghostbin': setPresetField('dork-site','ghostbin.com'); setPresetField('dork-intext','secret'); break;
                case 'dns-crtsh-subs': setPresetField('dork-site','crt.sh'); setPresetField('dork-keywords','certificate transparency subdomains'); break;
                case 'dns-spf': setPresetField('dork-intext','v=spf1'); break;
                case 'dns-dmarc': setPresetField('dork-intext','v=DMARC1'); break;
                case 'dns-cname': setPresetField('dork-intext','CNAME'); break;
                case 'dns-asn': setPresetField('dork-keywords','ASN BGP routing'); break;
                case 'dns-zonetransfer': setPresetField('dork-keywords','AXFR "zone transfer"'); break;
                case 'legal-cvr': setPresetField('dork-site','cvr.dk'); setPresetField('dork-intext','CVR'); break;
                case 'legal-companieshouse': setPresetField('dork-site','find-and-update.company-information.service.gov.uk'); setPresetField('dork-intext','company number'); break;
                case 'legal-sec': setPresetField('dork-site','sec.gov'); setPresetField('dork-inurl','/Archives/edgar'); setPresetField('dork-intext','10-K'); break;
                case 'legal-annual': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','annual report'); break;
                case 'legal-patent': setPresetField('dork-site','patents.google.com'); setPresetField('dork-intext','patent'); break;
                case 'legal-beneficial': setPresetField('dork-intext','beneficial owner'); break;
                case 'chat-telegram': setPresetField('dork-site','t.me'); setPresetField('dork-inurl','/s/'); break;
                case 'chat-discord': setPresetField('dork-site','discord.gg'); break;
                case 'chat-slack': setPresetField('dork-site','slack.com'); setPresetField('dork-intext','slack.com/archives'); break;
                case 'chat-teams': setPresetField('dork-site','teams.microsoft.com'); setPresetField('dork-inurl','/l/meetup-join'); break;
                case 'chat-reddit': setPresetField('dork-site','reddit.com'); setPresetField('dork-inurl','/user/'); break;
                case 'chat-mastodon': setPresetField('dork-site','mastodon.social'); setPresetField('dork-inurl','/@'); break;
                case 'githubactions': setPresetField('dork-inurl','.github/workflows'); setPresetField('dork-intext','secrets.'); break;
                case 'ansiblevault': setPresetField('dork-filetype','yml'); setPresetField('dork-intext','ANSIBLE_VAULT'); break;
                case 'helmvalues': setPresetField('dork-inurl','values.yaml'); setPresetField('dork-intext','password'); break;
                case 'cloudformation': setPresetField('dork-intext','AWSTemplateFormatVersion'); break;
                case 'bearer': setPresetField('dork-intext','Authorization: Bearer'); break;
                case 'xapikey': setPresetField('dork-intext','X-API-KEY'); break;
                case 'openapijson': setPresetField('dork-inurl','openapi.json'); break;
                case 'asmx': setPresetField('dork-inurl','.asmx'); break;
                case 'openaikey': setPresetField('dork-intext','sk-proj-'); break;
                case 'anthropickey': setPresetField('dork-intext','sk-ant-'); break;
                case 'slackwebhook': setPresetField('dork-inurl','hooks.slack.com/services'); break;
                case 'discordwebhook': setPresetField('dork-site','discord.com'); setPresetField('dork-inurl','/api/webhooks'); break;
                case 'telegramtoken': setPresetField('dork-intext','api.telegram.org/bot'); break;
                case 'pypitoken': setPresetField('dork-intext','pypi-AgEIcHlwaS5vcmc'); break;
                case 'digitalocean': setPresetField('dork-intext','dop_v1_'); break;
                case 'redis': setPresetField('dork-intitle','Redis'); setPresetField('dork-inurl','redis'); break;
                case 'couchdb': setPresetField('dork-intitle','CouchDB'); setPresetField('dork-inurl','_utils'); break;
                case 'influxdb': setPresetField('dork-intitle','InfluxDB'); break;
                case 'rabbitmq': setPresetField('dork-intitle','RabbitMQ Management'); break;
                case 'buildkite': setPresetField('dork-intitle','Buildkite'); break;
                case 'concourse': setPresetField('dork-intitle','Concourse'); break;
                case 'jira': setPresetField('dork-intitle','Log in - Jira'); break;
                case 'nexus': setPresetField('dork-intitle','Nexus Repository Manager'); break;
                case 'portainer': setPresetField('dork-intitle','Portainer'); break;
                case 'shodan': setPresetField('dork-site','shodan.io'); setPresetField('dork-keywords','hostname'); break;
                case 'censys': setPresetField('dork-site','search.censys.io'); break;
                case 'urlscan': setPresetField('dork-site','urlscan.io'); break;
                case 'apachestatus': setPresetField('dork-inurl','server-status'); setPresetField('dork-intitle','Apache Server Status'); break;
                case 'dkim': setPresetField('dork-intext','v=DKIM1'); break;
                case 'actuator': setPresetField('dork-inurl','/actuator/env'); break;
                case 'dockerapi': setPresetField('dork-inurl','containers/json'); break;
                case 'djangodebug': setPresetField('dork-intext','DEBUG = True'); break;
                case 'jenkinsscript': setPresetField('dork-inurl','/script'); setPresetField('dork-intitle','Jenkins'); break;
                case 'opencorporates': setPresetField('dork-site','opencorporates.com'); break;
                case 'opensanctions': setPresetField('dork-site','opensanctions.org'); break;
                case 'bluesky': setPresetField('dork-site','bsky.app'); break;
                case 'threads': setPresetField('dork-site','threads.net'); break;
                case 'orcid': setPresetField('dork-site','orcid.org'); break;
                case 'arxiv': setPresetField('dork-site','arxiv.org'); break;
                case 'wayback': setPresetField('dork-site','web.archive.org'); break;
                case 'tech-wappalyzer': setPresetField('dork-site','wappalyzer.com'); break;
                case 'tech-builtwith': setPresetField('dork-site','builtwith.com'); break;
                case 'tech-netcraft': setPresetField('dork-site','netcraft.com'); break;
                case 'ti-otx': setPresetField('dork-site','otx.alienvault.com'); break;
                case 'ti-urlhaus': setPresetField('dork-site','urlhaus.abuse.ch'); break;
                case 'ti-malwarebazaar': setPresetField('dork-site','bazaar.abuse.ch'); break;
                case 'ti-threatfox': setPresetField('dork-site','threatfox.abuse.ch'); break;
                case 'ti-misp': setPresetField('dork-site','misp-project.org'); break;
                case 'username-whatsmyname': setPresetField('dork-site','whatsmyname.app'); break;
                case 'username-namechk': setPresetField('dork-site','namechk.com'); break;
                case 'username-sherlock': setPresetField('dork-site','github.com'); setPresetField('dork-keywords','sherlock username'); break;
                case 'username-blackbird': setPresetField('dork-site','github.com'); setPresetField('dork-keywords','blackbird osint'); break;
                case 'breach-hibp': setPresetField('dork-site','haveibeenpwned.com'); break;
                case 'breach-dehashed': setPresetField('dork-site','dehashed.com'); break;
                case 'breach-intelx': setPresetField('dork-site','intelx.io'); break;
                case 'breach-leakcheck': setPresetField('dork-site','leakcheck.io'); break;
                case 'breach-snusbase': setPresetField('dork-site','snusbase.com'); break;
                case 'breach-breachdirectory': setPresetField('dork-site','breachdirectory.org'); break;
                case 'dark-ahmia': setPresetField('dork-site','ahmia.fi'); break;
                case 'dark-torch': setPresetField('dork-keywords','torch onion search'); break;
                case 'soc-vk': setPresetField('dork-site','vk.com'); break;
                case 'soc-weibo': setPresetField('dork-site','weibo.com'); break;
                case 'soc-truth': setPresetField('dork-site','truthsocial.com'); break;
                case 'soc-gab': setPresetField('dork-site','gab.com'); break;
                case 'soc-parler': setPresetField('dork-site','parler.com'); break;
                case 'soc-pinterest': setPresetField('dork-site','pinterest.com'); break;
                case 'soc-youtube': setPresetField('dork-site','youtube.com'); setPresetField('dork-inurl','/@'); break;
                case 'soc-twitch': setPresetField('dork-site','twitch.tv'); break;
                case 'soc-snapchat': setPresetField('dork-site','snapchat.com'); break;
                case 'chat-whatsapp': setPresetField('dork-site','wa.me'); break;
                case 'chat-signal': setPresetField('dork-site','signal.group'); break;
                case 'chat-matrix': setPresetField('dork-site','matrix.to'); break;
                case 'chat-element': setPresetField('dork-site','element.io'); break;
                case 'mail-hunter': setPresetField('dork-site','hunter.io'); break;
                case 'mail-emailrep': setPresetField('dork-site','emailrep.io'); break;
                case 'mail-epieos': setPresetField('dork-site','epieos.com'); break;
                case 'mail-ghunt': setPresetField('dork-site','github.com'); setPresetField('dork-keywords','ghunt osint'); break;
                case 'mail-holehe': setPresetField('dork-site','github.com'); setPresetField('dork-keywords','holehe osint'); break;
                case 'crypto-etherscan': setPresetField('dork-site','etherscan.io'); break;
                case 'crypto-bscscan': setPresetField('dork-site','bscscan.com'); break;
                case 'crypto-blockchaincom': setPresetField('dork-site','blockchain.com'); break;
                case 'crypto-solscan': setPresetField('dork-site','solscan.io'); break;
                case 'crypto-mempool': setPresetField('dork-site','mempool.space'); break;
                case 'crypto-bitcoinabuse': setPresetField('dork-site','bitcoinabuse.com'); break;
                case 'trans-flightradar': setPresetField('dork-site','flightradar24.com'); break;
                case 'trans-marinetraffic': setPresetField('dork-site','marinetraffic.com'); break;
                case 'trans-vesselfinder': setPresetField('dork-site','vesselfinder.com'); break;
                case 'trans-opensky': setPresetField('dork-site','opensky-network.org'); break;
                case 'trans-adsb': setPresetField('dork-site','adsbexchange.com'); break;
                case 'trans-shipspotting': setPresetField('dork-site','shipspotting.com'); break;
                case 'legal-gleif': setPresetField('dork-site','gleif.org'); break;
                case 'legal-ofac': setPresetField('dork-site','sanctionssearch.ofac.treas.gov'); break;
                case 'legal-eusanctions': setPresetField('dork-site','sanctionsmap.eu'); break;
                case 'legal-interpol': setPresetField('dork-site','interpol.int'); setPresetField('dork-keywords','Red Notice'); break;
                case 'legal-courtlistener': setPresetField('dork-site','courtlistener.com'); break;
                case 'legal-eurlex': setPresetField('dork-site','eur-lex.europa.eu'); break;
                case 'legal-case-law': setPresetField('dork-site','caselaw.findlaw.com'); break;
                case 'legal-pacer': setPresetField('dork-site','pacer.uscourts.gov'); break;
                case 'dns-securitytrails': setPresetField('dork-site','securitytrails.com'); break;
                case 'dns-dnsdumpster': setPresetField('dork-site','dnsdumpster.com'); break;
                case 'dns-viewdns': setPresetField('dork-site','viewdns.info'); break;
                case 'dns-hackertarget': setPresetField('dork-site','hackertarget.com'); break;
                case 'dns-ripestat': setPresetField('dork-site','stat.ripe.net'); break;
                case 'dns-bgp-he': setPresetField('dork-site','bgp.he.net'); break;
                case 'db-mongodb-atlas': setPresetField('dork-intitle','MongoDB Atlas'); break;
                case 'db-couchbase': setPresetField('dork-intitle','Couchbase'); break;
                case 'db-neo4j': setPresetField('dork-intitle','Neo4j Browser'); break;
                case 'cloud-r2': setPresetField('dork-inurl','r2.cloudflarestorage.com'); break;
                case 'cloud-do-spaces': setPresetField('dork-inurl','digitaloceanspaces.com'); break;
                case 'cloud-b2': setPresetField('dork-inurl','backblazeb2.com'); break;
                case 'cloud-oss': setPresetField('dork-inurl','aliyuncs.com'); break;
                case 'cloud-heroku': setPresetField('dork-intext','HEROKU_API_KEY'); break;
                case 'sec-cloudflare': setPresetField('dork-intext','CLOUDFLARE_API_TOKEN'); break;
                case 'sec-dockerhub': setPresetField('dork-intext','dckr_pat_'); break;
                case 'sec-hf': setPresetField('dork-intext','hf_'); break;
                case 'sec-twilio': setPresetField('dork-intext','TWILIO_AUTH_TOKEN'); break;
                case 'sec-mailgun': setPresetField('dork-intext','MAILGUN_API_KEY'); break;
                case 'sec-mailchimp': setPresetField('dork-intext','MAILCHIMP_API_KEY'); break;
                case 'sec-square': setPresetField('dork-intext','sq0atp-'); break;
                case 'iot-dahua': setPresetField('dork-intitle','Dahua'); break;
                case 'iot-hikvision': setPresetField('dork-intitle','Hikvision'); break;
                case 'iot-nvr': setPresetField('dork-intitle','Network Video Recorder'); break;
                case 'iot-blueiris': setPresetField('dork-intitle','Blue Iris'); break;
                case 'vuln-gitconfig': setPresetField('dork-inurl','.git/config'); setPresetField('dork-intext','[core]'); break;
                case 'vuln-heapdump': setPresetField('dork-inurl','/actuator/heapdump'); break;
                case 'vuln-k8sapi': setPresetField('dork-inurl',':6443'); break;
                case 'vuln-redisinfo': setPresetField('dork-intext','redis_version'); break;
                case 'login-rancher': setPresetField('dork-intitle','Rancher'); break;
                case 'login-guacamole': setPresetField('dork-intitle','Guacamole'); break;
                case 'login-vault': setPresetField('dork-inurl','/ui/vault'); break;
                case 'ecom-shopifyjson': setPresetField('dork-inurl','products.json'); break;
                case 'ecom-wooapi': setPresetField('dork-inurl','/wp-json/wc/'); break;
                case 'ecom-magentoapi': setPresetField('dork-inurl','/rest/V1/'); break;
                case 'wc-insecam': setPresetField('dork-site','insecam.org'); break;
                case 'wc-earthcam': setPresetField('dork-site','earthcam.com'); break;
                case 'wc-skyline': setPresetField('dork-site','skylinewebcams.com'); break;
                case 'wc-windy': setPresetField('dork-site','windy.com'); setPresetField('dork-keywords','webcam'); break;
                case 'ds-datagov': setPresetField('dork-site','data.gov'); break;
                case 'ds-europa': setPresetField('dork-site','data.europa.eu'); break;
                case 'he-clinicaltrials': setPresetField('dork-site','clinicaltrials.gov'); break;
                case 'he-pubmed': setPresetField('dork-site','pubmed.ncbi.nlm.nih.gov'); break;
                case 'he-fda': setPresetField('dork-site','fda.gov'); setPresetField('dork-keywords','drug approval'); break;
                case 'prop-zillow': setPresetField('dork-site','zillow.com'); break;
                case 'prop-rightmove': setPresetField('dork-site','rightmove.co.uk'); break;
                case 'prop-idealista': setPresetField('dork-site','idealista.com'); break;
                case 'prop-boligsiden': setPresetField('dork-site','boligsiden.dk'); break;
                case 'prop-finn': setPresetField('dork-site','finn.no'); break;
                case 'ph-truecaller': setPresetField('dork-site','truecaller.com'); break;
                case 'ph-numlookup': setPresetField('dork-site','numlookup.com'); break;
                case 'ph-freecarrier': setPresetField('dork-site','freecarrierlookup.com'); break;
                case 'per-researchgate': setPresetField('dork-site','researchgate.net'); break;
                case 'per-scholar': setPresetField('dork-site','scholar.google.com'); break;
                case 'per-whitepages': setPresetField('dork-site','whitepages.com'); break;
                case 'per-truepeoplesearch': setPresetField('dork-site','truepeoplesearch.com'); break;
                case 'ar-commoncrawl': setPresetField('dork-site','commoncrawl.org'); break;
                case 'ar-archive-today': setPresetField('dork-site','archive.ph'); break;
                case 'ac-semanticscholar': setPresetField('dork-site','semanticscholar.org'); break;
                case 'ac-ssrn': setPresetField('dork-site','ssrn.com'); break;
                case 'med-soundcloud': setPresetField('dork-site','soundcloud.com'); break;
                case 'med-bandcamp': setPresetField('dork-site','bandcamp.com'); break;
                case 'med-vimeo': setPresetField('dork-site','vimeo.com'); break;
                case 'code-sourcegraph': setPresetField('dork-site','sourcegraph.com'); break;
                case 'code-grepapp': setPresetField('dork-site','grep.app'); break;
                case 'code-huggingface': setPresetField('dork-site','huggingface.co'); break;
                case 'paste-pasteee': setPresetField('dork-site','paste.ee'); break;
                case 'paste-dpaste': setPresetField('dork-site','dpaste.org'); break;
                case 'paste-0x0': setPresetField('dork-site','0x0.st'); break;
                case 'geo-mapillary': setPresetField('dork-site','mapillary.com'); break;
                case 'geo-kartaview': setPresetField('dork-site','kartaview.org'); break;
                case 'geo-overpass-turbo': setPresetField('dork-site','overpass-turbo.eu'); break;
                case 'geo-wikimapia': setPresetField('dork-site','wikimapia.org'); break;
                case 'files-htpasswd': setPresetField('dork-inurl','.htpasswd'); break;
                case 'files-awscredentials': setPresetField('dork-inurl','.aws/credentials'); break;
                case 'dirlisting': setPresetField('dork-intitle','index of'); setPresetField('dork-intext','"parent directory"'); break;
                case 'accesslog': setPresetField('dork-intitle','index of'); setPresetField('dork-inurl','access.log'); break;
                case 'errorlog': setPresetField('dork-intitle','index of'); setPresetField('dork-inurl','error.log'); break;
                case 'robotstxt': setPresetField('dork-inurl','robots.txt'); setPresetField('dork-intext','Disallow:'); break;
                case 'sitemapxml': setPresetField('dork-inurl','sitemap.xml'); setPresetField('dork-filetype','xml'); break;
                case 'securitytxt': setPresetField('dork-inurl','security.txt'); setPresetField('dork-intext','Contact:'); break;
                case 'installphp': setPresetField('dork-inurl','install.php OR setup.php'); setPresetField('dork-intitle','install OR setup'); break;
                case 'wpuploads': setPresetField('dork-inurl','/wp-content/uploads/'); setPresetField('dork-intitle','index of'); break;
                case 'htaccess': setPresetField('dork-intitle','index of'); setPresetField('dork-inurl','.htaccess'); break;
                case 'usersql': setPresetField('dork-filetype','sql'); setPresetField('dork-intext','username'); setPresetField('dork-inurl','users'); break;
                case 'usercsv': setPresetField('dork-filetype','csv'); setPresetField('dork-intext','username,email OR email,password'); break;
                case 'sqlmysql': setPresetField('dork-intext','"Warning: mysql_connect()" OR "Warning: mysql_fetch"'); break;
                case 'sqlodbc': setPresetField('dork-intext','"Microsoft OLE DB Provider for SQL Server" OR "ODBC SQL Server Driver"'); break;
                case 'sqlpg': setPresetField('dork-intext','"PostgreSQL query failed" OR "pg_query()"'); break;
                case 'phperrors': setPresetField('dork-intext','"PHP Fatal error" OR "PHP Warning" OR "PHP Parse error"'); break;
                case 'webshell': setPresetField('dork-intitle','index of'); setPresetField('dork-intext','c99 OR r57 OR wso'); setPresetField('dork-filetype','php'); break;
                case 'c99shell': setPresetField('dork-intext','"c99shell" OR "r57shell" OR "WSO "'); break;
                case 'uploadshell': setPresetField('dork-inurl','/uploads/'); setPresetField('dork-filetype','php'); setPresetField('dork-intitle','index of'); break;
                case 'vulninstall': setPresetField('dork-inurl','install.php OR setup.php OR install/index.php'); break;
                case 'vulnphpmyadmin': setPresetField('dork-inurl','/phpmyadmin/setup/ OR /pma/setup/'); break;
                case 'vulnconfig': setPresetField('dork-filetype','config'); setPresetField('dork-intext','connectionString OR "appSettings"'); break;
                case 'userlog': setPresetField('dork-filetype','log'); setPresetField('dork-intext','username password OR "login failed"'); break;
                case 'passwdfile': setPresetField('dork-intitle','index of'); setPresetField('dork-intext','root:x:0:0: OR "passwd"'); break;
                case 'webconfigcred': setPresetField('dork-filetype','config'); setPresetField('dork-intext','password= OR "connectionString"'); break;
                case 'apachedefault': setPresetField('dork-intitle','"Apache2 Ubuntu Default Page" OR "Apache2 Debian Default Page"'); break;
                case 'nginxdefault': setPresetField('dork-intitle','"Welcome to nginx!"'); break;
                case 'iisdefault': setPresetField('dork-intitle','"IIS Windows Server"'); break;
                case 'serverinfo': setPresetField('dork-inurl','/server-info OR /server-status'); setPresetField('dork-intitle','Apache'); break;
                case 'api-graphql-introspection': setPresetField('dork-intext','__schema'); break;
                case 'mil-nato-doc': setPresetField('dork-intext','NATO RESTRICTED'); break;
                case 'wb-openleaks': setPresetField('dork-site','openleaks.org'); break;                case 'chrono-sun': setPresetField('dork-intitle','sun position'); setPresetField('dork-filetype','pdf'); break;
                case 'chrono-weather': setPresetField('dork-intext','weather archive'); setPresetField('dork-filetype','csv'); break;
                case 'chrono-tide': setPresetField('dork-intext','tide table'); setPresetField('dork-filetype','pdf'); break;
                case 'chrono-moon': setPresetField('dork-intext','moon phase'); setPresetField('dork-filetype','pdf'); break;
                case 'chrono-exif': setPresetField('dork-intext','GPSLatitude'); setPresetField('dork-filetype','txt'); break;
                case 'chrono-c2pa': setPresetField('dork-intext','c2pa'); setPresetField('dork-filetype','json'); break;
                case 'chrono-suncalc': setPresetField('dork-intext','suncalc'); break;
                case 'chrono-verify': setPresetField('dork-intext','Bellingcat'); setPresetField('dork-filetype','pdf'); break;
                case 'sanc-ofac': setPresetField('dork-intext','Specially Designated Nationals'); break;
                case 'sanc-opensanctions': setPresetField('dork-intext','OpenSanctions'); break;
                case 'sanc-offshore': setPresetField('dork-intext','Offshore Leaks'); break;
                case 'sanc-pep': setPresetField('dork-intext','politically exposed'); setPresetField('dork-filetype','pdf'); break;
                case 'sanc-beneficial': setPresetField('dork-intext','beneficial owner'); setPresetField('dork-filetype','pdf'); break;
                case 'sanc-shell': setPresetField('dork-intext','shell company'); setPresetField('dork-filetype','pdf'); break;
                case 'sanc-edgar': setPresetField('dork-intext','10-K'); setPresetField('dork-filetype','pdf'); break;
                case 'tender-ted': setPresetField('dork-inurl','ted.europa.eu'); break;
                case 'tender-udbud': setPresetField('dork-inurl','udbud.dk'); break;
                case 'tender-sam': setPresetField('dork-inurl','sam.gov'); break;
                case 'tender-contract': setPresetField('dork-intext','contract award'); setPresetField('dork-filetype','pdf'); break;
                case 'tender-rfp': setPresetField('dork-intext','request for proposal'); setPresetField('dork-filetype','pdf'); break;
                case 'tender-award': setPresetField('dork-intitle','award notice'); setPresetField('dork-filetype','pdf'); break;
                case 'meta-pdf': setPresetField('dork-intext','CreationDate'); setPresetField('dork-filetype','pdf'); break;
                case 'meta-xmp': setPresetField('dork-intext','photoshop:City'); setPresetField('dork-filetype','xml'); break;
                case 'meta-gps': setPresetField('dork-intext','GPSLongitude'); setPresetField('dork-filetype','txt'); break;
                case 'meta-camera': setPresetField('dork-intext','ImageDescription'); setPresetField('dork-filetype','xml'); break;
                case 'meta-exif': setPresetField('dork-intext','exif'); setPresetField('dork-filetype','json'); break;
                case 'meta-c2pa': setPresetField('dork-intext','Content Credentials'); setPresetField('dork-filetype','json'); break;
                case 'legal-secedgar': setPresetField('dork-site','sec.gov'); setPresetField('dork-inurl','edgar'); break;
                case 'legal-bronnoysund': setPresetField('dork-site','brreg.no'); break;
                case 'legal-kvk': setPresetField('dork-site','kvk.nl'); break;
                case 'legal-handelsregister': setPresetField('dork-site','handelsregister.de'); break;
                case 'legal-icij': setPresetField('dork-site','offshoreleaks.icij.org'); break;
                case 'legal-openownership': setPresetField('dork-site','openownership.org'); break;
                case 'legal-opensecrets': setPresetField('dork-site','opensecrets.org'); break;
                case 'legal-littlesis': setPresetField('dork-site','littlesis.org'); break;
                case 'legal-propublica': setPresetField('dork-site','projects.propublica.org'); break;
                case 'legal-unicourt': setPresetField('dork-site','unicourt.com'); break;
                case 'legal-uspto': setPresetField('dork-site','ppubs.uspto.gov'); break;
                case 'rec-fofa': setPresetField('dork-site','fofa.info'); break;
                case 'rec-zoomeye': setPresetField('dork-site','zoomeye.org'); break;
                case 'rec-greynoise': setPresetField('dork-site','viz.greynoise.io'); break;
                case 'rec-abuseipdb': setPresetField('dork-site','abuseipdb.com'); break;
                case 'rec-netlas': setPresetField('dork-site','netlas.io'); break;
                case 'rec-anyrun': setPresetField('dork-site','app.any.run'); break;
                case 'rec-hybridanalysis': setPresetField('dork-site','hybrid-analysis.com'); break;
                case 'code-publicwww': setPresetField('dork-site','publicwww.com'); break;
                case 'paste-privatebin': setPresetField('dork-intitle','PrivateBin'); break;
                case 'paste-termbin': setPresetField('dork-site','termbin.com'); break;
                case 'arch-archiveph': setPresetField('dork-site','archive.ph'); break;
                case 'arch-memento': setPresetField('dork-site','mementoweb.org'); break;
                case 'meta-tineye': setPresetField('dork-site','tineye.com'); break;
                case 'meta-fotoforensics': setPresetField('dork-site','fotoforensics.com'); break;
                case 'meta-invid': setPresetField('dork-site','invid-project.eu'); break;
                case 'meta-pimeyes': setPresetField('dork-site','pimeyes.com'); break;
                case 'per-gravatar': setPresetField('dork-site','gravatar.com'); break;
                case 'per-maigret': setPresetField('dork-site','github.com'); setPresetField('dork-keywords','maigret osint'); break;
                case 'per-phoneinfoga': setPresetField('dork-site','github.com'); setPresetField('dork-keywords','phoneinfoga'); break;
                case 'soc-tumblr': setPresetField('dork-site','tumblr.com'); break;
                case 'soc-flickr': setPresetField('dork-site','flickr.com'); break;
                case 'soc-strava': setPresetField('dork-site','strava.com'); break;
                case 'soc-crunchbase': setPresetField('dork-site','crunchbase.com'); break;
                case 'soc-hackerone': setPresetField('dork-site','hackerone.com'); break;
                case 'trans-flightaware': setPresetField('dork-site','flightaware.com'); break;
                case 'trans-equasis': setPresetField('dork-site','equasis.org'); break;
                case 'prop-uklandregistry': setPresetField('dork-site','search-property-information.service.gov.uk'); break;
                case 'gitcredentials': setPresetField('dork-inurl','.git-credentials'); setPresetField('dork-intext','https://'); break;
                case 'dockerconfig': setPresetField('dork-inurl','.docker/config.json'); setPresetField('dork-intext','auths'); break;
                case 'pypirc': setPresetField('dork-inurl','.pypirc'); setPresetField('dork-intext','pypi-'); break;
                case 'supabase': setPresetField('dork-intext','service_role'); setPresetField('dork-keywords','supabase'); break;
                case 'vaulttoken': setPresetField('dork-intext','hvs.'); break;
                case 'datadog': setPresetField('dork-intext','datadog_api_key'); break;
                case 'vercel': setPresetField('dork-inurl','.vercel'); break;
                case 'netlify': setPresetField('dork-intext','NETLIFY_AUTH_TOKEN'); break;
                case 'appsettings': setPresetField('dork-filetype','json'); setPresetField('dork-intext','ConnectionStrings'); break;
                case 'wasabi': setPresetField('dork-inurl','wasabisys.com'); break;
                case 'scaleway': setPresetField('dork-inurl','scw.cloud'); break;
                case 'linode': setPresetField('dork-inurl','linodeobjects.com'); break;
                case 'sqlite': setPresetField('dork-filetype','sqlite'); break;
                case 'mdb': setPresetField('dork-filetype','mdb'); break;
                case 'msg': setPresetField('dork-filetype','msg'); break;
                case 'olm': setPresetField('dork-filetype','olm'); break;
                case 'parquet': setPresetField('dork-filetype','parquet'); break;
                case 'pptx': setPresetField('dork-filetype','pptx'); break;
                case 'odt': setPresetField('dork-filetype','odt'); break;
                case 'epub': setPresetField('dork-filetype','epub'); break;
                case 'minio': setPresetField('dork-intitle','MinIO'); break;
                case 'truenas': setPresetField('dork-intitle','TrueNAS'); break;
                case 'opnsense': setPresetField('dork-intitle','OPNsense'); break;
                case 'fortigate': setPresetField('dork-intitle','FortiGate'); break;
                case 'mikrotik': setPresetField('dork-intitle','MikroTik'); break;
                case 'webmin': setPresetField('dork-intitle','Webmin'); break;
                case 'ilo': setPresetField('dork-intitle','iLO'); break;
                case 'idrac': setPresetField('dork-intitle','iDRAC'); break;
                case 'nextcloud': setPresetField('dork-intitle','Nextcloud'); break;
                case 'mattermost': setPresetField('dork-intitle','Mattermost'); break;
                case 'rocketchat': setPresetField('dork-intitle','Rocket.Chat'); break;
                case 'zammad': setPresetField('dork-intitle','Zammad'); break;
                case 'odoo': setPresetField('dork-intitle','Odoo'); break;
                case 'prestashop': setPresetField('dork-intitle','PrestaShop'); break;
                case 'wazuh': setPresetField('dork-intitle','Wazuh'); break;
                case 'prometheus': setPresetField('dork-intitle','Prometheus'); break;
                case 'n8n': setPresetField('dork-intitle','n8n'); break;
                case 'modbus': setPresetField('dork-intext','modbus'); break;
                case 's7': setPresetField('dork-intext','S7-1200'); break;
                case 'bacnet': setPresetField('dork-intext','bacnet'); break;
                case 'nostr': setPresetField('dork-intext','npub1'); break;
                case 'keybase': setPresetField('dork-site','keybase.io'); break;
                case 'substack': setPresetField('dork-site','substack.com'); break;
                case 'medium': setPresetField('dork-site','medium.com'); break;
                case 'hackernews': setPresetField('dork-site','news.ycombinator.com'); break;
                case 'stackoverflow': setPresetField('dork-site','stackoverflow.com'); setPresetField('dork-inurl','/users/'); break;

                case 'cloud-aliyun-oss': setPresetField('dork-inurl','aliyuncs.com'); break;
                case 'cloud-oracle': setPresetField('dork-intext','oci'); setPresetField('dork-keywords','oracle cloud'); break;
                case 'api-swagger-editor': setPresetField('dork-intitle','Swagger Editor'); break;
                case 'api-openapi-ui': setPresetField('dork-intitle','redoc'); break;
                case 'sec-google-api': setPresetField('dork-intext','AIzaSy'); break;
                case 'sec-aws-session': setPresetField('dork-intext','aws_session_token'); break;
                case 'db-oracle-listener': setPresetField('dork-intitle','Oracle Net Listener'); break;
                case 'db-wp-rest': setPresetField('dork-inurl','/wp-json/wp/v2/users'); break;
                case 'ecom-paypal': setPresetField('dork-intext','paypal'); setPresetField('dork-keywords','checkout'); break;
                case 'ecom-stripe-checkout': setPresetField('dork-intext','checkout.stripe.com'); break;
                case 'cicd-gitlab-runner': setPresetField('dork-inurl','/runners'); setPresetField('dork-intitle','GitLab'); break;
                case 'cicd-codebuild': setPresetField('dork-intitle','AWS CodeBuild'); break;
                case 'login-ipmi-supermicro': setPresetField('dork-intitle','Supermicro'); break;
                case 'login-ssh-banner': setPresetField('dork-intext','SSH-'); setPresetField('dork-keywords','port 22'); break;
                case 'files-tarbak': setPresetField('dork-filetype','tar'); setPresetField('dork-intext','backup'); break;
                case 'files-gitconfig-export': setPresetField('dork-inurl','.git/config'); setPresetField('dork-intext','[remote'); break;
                case 'office-excel-formulas': setPresetField('dork-filetype','xlsx'); setPresetField('dork-intext','=SUM('); break;
                case 'office-csv-invoices': setPresetField('dork-filetype','csv'); setPresetField('dork-intext','invoice'); break;
                case 'rec-censys-hosts': setPresetField('dork-site','search.censys.io'); setPresetField('dork-keywords','hosts'); break;
                case 'rec-shodan-ssl': setPresetField('dork-site','shodan.io'); setPresetField('dork-keywords','ssl.cert'); break;
                case 'iot-chromecast': setPresetField('dork-intitle','Chromecast'); break;
                case 'iot-tesla': setPresetField('dork-intitle','Tesla'); setPresetField('dork-keywords','owner'); break;
                case 'soc-discord-profiles': setPresetField('dork-site','discord.com'); setPresetField('dork-inurl','/users/'); break;
                case 'soc-steam-profiles': setPresetField('dork-site','steamcommunity.com'); setPresetField('dork-inurl','/id/'); break;
                case 'mail-proton': setPresetField('dork-site','proton.me'); setPresetField('dork-keywords','address'); break;
                case 'mail-disposable': setPresetField('dork-keywords','disposable email'); setPresetField('dork-intext','temp mail'); break;
                case 'geo-openstreetmap-notes': setPresetField('dork-site','openstreetmap.org'); setPresetField('dork-intext','note'); break;
                case 'geo-google-mymaps': setPresetField('dork-site','google.com'); setPresetField('dork-inurl','/maps/d/'); break;
                case 'fin-annualreports': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','annual report'); break;
                case 'fin-prospectus': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','prospectus'); break;
                case 'edu-syllabus': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','syllabus'); break;
                case 'edu-repository': setPresetField('dork-site','repository'); setPresetField('dork-filetype','pdf'); break;
                case 'med-iptv-playlists': setPresetField('dork-filetype','m3u'); break;
                case 'med-podcasts': setPresetField('dork-filetype','mp3'); setPresetField('dork-intext','podcast'); break;
                case 'mil-uas': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','UAS'); break;
                case 'mil-bases-overseas': setPresetField('dork-site','.mil'); setPresetField('dork-intext','overseas base'); break;
                case 'trans-lighthouses': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','lighthouse'); break;
                case 'trans-railway': setPresetField('dork-filetype','csv'); setPresetField('dork-intext','railway station'); break;
                case 'plate-se': setPresetField('dork-keywords','site:transportstyrelsen.se "fordon" OR "biluppgift"'); setPresetField('dork-intext','registreringsnummer'); break;
                case 'plate-nl': setPresetField('dork-keywords','site:rdw.nl "kenteken" OR "voertuiggegevens"'); setPresetField('dork-intext','kenteken'); break;
                case 'crypto-ton': setPresetField('dork-site','tonviewer.com'); break;
                case 'crypto-tron': setPresetField('dork-site','tronscan.org'); break;
                case 'dark-dread': setPresetField('dork-inurl','dread'); setPresetField('dork-keywords','"Dread" forum'); break;
                case 'dark-hud': setPresetField('dork-site','dark.fail'); setPresetField('dork-keywords','onion'); break;
                case 'wb-icj': setPresetField('dork-site','icij.org'); break;
                case 'wb-occrp': setPresetField('dork-site','occrp.org'); break;
                case 'wc-weather': setPresetField('dork-intext','weather webcam'); break;
                case 'wc-traffic': setPresetField('dork-intext','traffic camera'); break;
                case 'per-linkedin-people': setPresetField('dork-site','linkedin.com'); setPresetField('dork-inurl','/in/'); break;
                case 'per-whitepages-reverse': setPresetField('dork-intext','reverse phone lookup'); break;
                case 'ph-whatsapp-check': setPresetField('dork-site','wa.me'); break;
                case 'ph-skype': setPresetField('dork-site','skype.com'); setPresetField('dork-inurl','/profile/'); break;
                case 'prop-redfin': setPresetField('dork-site','redfin.com'); break;
                case 'prop-seeking-alpha': setPresetField('dork-site','seekingalpha.com'); setPresetField('dork-intext','property'); break;
                case 'ds-worldbank': setPresetField('dork-site','data.worldbank.org'); break;
                case 'ds-opendata-dk': setPresetField('dork-site','opendata.dk'); break;
                case 'inf-waterquality': setPresetField('dork-filetype','csv'); setPresetField('dork-intext','water quality'); break;
                case 'inf-emissions': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','emissions inventory'); break;
                case 'ac-patents-scholar': setPresetField('dork-site','scholar.google.com'); setPresetField('dork-keywords','patent'); break;
                case 'ac-doi-missing': setPresetField('dork-keywords','doi:10.'); setPresetField('dork-filetype','pdf'); break;
                case 'rl-churchregisters': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','kirkebog OR church register'); break;
                case 'rl-charity': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','charity annual report'); break;
                case 'he-cdc': setPresetField('dork-site','cdc.gov'); break;
                case 'he-who': setPresetField('dork-site','who.int'); setPresetField('dork-keywords','outbreak'); break;
                case 'ar-internetarchive-books': setPresetField('dork-site','archive.org'); setPresetField('dork-intext','full text'); break;
                case 'ar-newspapers': setPresetField('dork-site','newspapers.com'); break;
                case 'vuln-cve-search': setPresetField('dork-keywords','CVE-2024'); setPresetField('dork-site','cve.org'); break;
                case 'vuln-nvd': setPresetField('dork-site','nvd.nist.gov'); setPresetField('dork-keywords','vulnerability'); break;
                case 'code-gitlab-raw': setPresetField('dork-site','gitlab.com'); setPresetField('dork-intext','BEGIN'); break;
                case 'code-sourcehut': setPresetField('dork-site','git.sr.ht'); break;
                case 'code-github-email': setPresetField('dork-site','github.com'); setPresetField('dork-intext','"author"'); setPresetField('dork-keywords','"@"'); break;
                case 'paste-ideone': setPresetField('dork-site','ideone.com'); break;
                case 'paste-tryitonline': setPresetField('dork-site','tryitonline.com'); break;
                case 'dns-bgp-tools': setPresetField('dork-site','bgp.tools'); break;
                case 'dns-whois-rdap': setPresetField('dork-keywords','WHOIS RDAP domain'); break;
                case 'legal-courtlistener2': setPresetField('dork-site','courtlistener.com'); setPresetField('dork-intext','opinion'); break;
                case 'legal-fca': setPresetField('dork-site','fca.org.uk'); setPresetField('dork-keywords','register'); break;
                case 'chat-discord-servers': setPresetField('dork-site','disboard.org'); break;
                case 'chat-mumble': setPresetField('dork-site','mumble.info'); break;
                case 'chrono-moonphase': setPresetField('dork-intext','moon phase calculator'); break;
                case 'chrono-shadow-analysis': setPresetField('dork-intext','shadow angle'); setPresetField('dork-filetype','pdf'); break;
                case 'sanc-un-sc': setPresetField('dork-site','scsanctions.un.org'); break;
                case 'sanc-fincen': setPresetField('dork-site','fincen.gov'); setPresetField('dork-keywords','advisory'); break;
                case 'tender-contracts-finder': setPresetField('dork-intext','contract award notice'); setPresetField('dork-filetype','pdf'); break;
                case 'tender-bidnet': setPresetField('dork-site','bidnet.com'); break;
                case 'meta-jpeg-comment': setPresetField('dork-intext','JPEG comment'); break;
                case 'meta-png-text': setPresetField('dork-intext','tEXt chunk'); break;
                case 'rl-vatican': setPresetField('dork-site','asv.vatican.va'); break;
                case 'rl-missionary': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','missionary archive'); break;
                case 'fin-swift': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','MT103'); break;
                case 'fin-audit': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','auditor\'s report'); break;
                case 'edu-transcripts': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','official transcript'); break;
                case 'edu-diplomas': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','diploma'); break;
                case 'edu-student-records': setPresetField('dork-filetype','xlsx'); setPresetField('dork-intext','student id'); break;
                case 'ac-openalex': setPresetField('dork-site','openalex.org'); break;
                case 'ac-zenodo': setPresetField('dork-site','zenodo.org'); break;
                case 'ac-osf': setPresetField('dork-site','osf.io'); break;
                case 'ac-biorxiv': setPresetField('dork-site','biorxiv.org'); break;
                case 'ac-figshare': setPresetField('dork-site','figshare.com'); break;
                case 'he-ema': setPresetField('dork-site','ema.europa.eu'); break;
                case 'he-dailymed': setPresetField('dork-site','dailymed.nlm.nih.gov'); break;
                case 'ds-uk': setPresetField('dork-site','data.gov.uk'); break;
                case 'ds-fr': setPresetField('dork-site','data.gouv.fr'); break;
                case 'ds-de': setPresetField('dork-site','govdata.de'); break;
                case 'tender-uk': setPresetField('dork-site','contractsfinder.service.gov.uk'); break;
                case 'tender-canada': setPresetField('dork-site','canadabuys.canada.ca'); break;
                case 'sanc-uk-ofsi': setPresetField('dork-site','gov.uk'); setPresetField('dork-intext','OFSI consolidated list'); break;
                case 'sanc-swiss': setPresetField('dork-site','seco.admin.ch'); break;
                case 'legal-sweden': setPresetField('dork-site','bolagsverket.se'); break;
                case 'legal-finland': setPresetField('dork-site','prh.fi'); break;
                case 'legal-france': setPresetField('dork-site','infogreffe.fr'); break;
                case 'legal-spain': setPresetField('dork-site','registradores.org'); break;
                case 'sec-groq': setPresetField('dork-intext','gsk_'); break;
                case 'sec-openrouter': setPresetField('dork-intext','sk-or-'); break;
                case 'sec-replicate': setPresetField('dork-intext','r8_'); break;
                case 'sec-perplexity': setPresetField('dork-intext','pplx-'); break;
                case 'sec-ed25519': setPresetField('dork-inurl','id_ed25519'); break;
                case 'per-spokeo': setPresetField('dork-site','spokeo.com'); break;
                case 'per-fastpeoplesearch': setPresetField('dork-site','fastpeoplesearch.com'); break;
                case 'per-radaris': setPresetField('dork-site','radaris.com'); break;
                case 'prop-realtor': setPresetField('dork-site','realtor.com'); break;
                case 'prop-trulia': setPresetField('dork-site','trulia.com'); break;
                case 'chat-zulip': setPresetField('dork-intitle','Zulip'); break;
                case 'chat-guilded': setPresetField('dork-site','guilded.gg'); break;
                case 'meta-docx-props': setPresetField('dork-filetype','docx'); setPresetField('dork-intext','dc:creator'); break;
                case 'meta-pdf-attach': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','/EmbeddedFile'); break;
                case 'inf-oilgas': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','oil and gas permit'); break;
                case 'inf-mining': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','mining permit'); break;
                case 'wb-hushline': setPresetField('dork-site','hushline.app'); break;
                case 'rl-synagogue': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','synagogue membership OR bar mitzvah'); break;
                case 'rl-mosque': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','mosque directory OR islamic center'); break;
                case 'rl-temple-roster': setPresetField('dork-filetype','xlsx'); setPresetField('dork-intext','temple roster OR sangha'); break;
                case 'rl-worship-songs': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','worship songs OR hymn'); break;
                case 'wb-bellingcat': setPresetField('dork-site','bellingcat.com'); break;
                case 'wb-propublica': setPresetField('dork-site','propublica.org'); break;
                case 'wb-accessnow': setPresetField('dork-site','accessnow.org'); setPresetField('dork-keywords','digital security'); break;
                case 'wb-cpj': setPresetField('dork-site','cpj.org'); break;
                case 'ecom-squareup': setPresetField('dork-intext','squareup.com'); setPresetField('dork-keywords','checkout'); break;
                case 'ecom-woocommerce-json': setPresetField('dork-inurl','/wp-json/wc/v3/orders'); break;
                case 'ecom-prestashop-orders': setPresetField('dork-intext','prestashop'); setPresetField('dork-keywords','order'); break;
                case 'ecom-bigcommerce': setPresetField('dork-intext','bigcommerce'); setPresetField('dork-keywords','store'); break;
                case 'office-meeting-minutes': setPresetField('dork-filetype','docx'); setPresetField('dork-intext','meeting minutes'); break;
                case 'office-contracts': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','service agreement OR contract'); break;
                case 'office-presentations': setPresetField('dork-filetype','pptx'); setPresetField('dork-intext','presentation'); break;
                case 'office-spreadsheets': setPresetField('dork-filetype','xlsx'); setPresetField('dork-intext','spreadsheet'); break;
                case 'fin-balance': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','balance sheet'); break;
                case 'fin-audit-reports': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','audit report'); break;
                case 'fin-loan': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','loan agreement'); break;
                case 'fin-insurance': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','insurance policy'); break;
                case 'wc-port': setPresetField('dork-intext','port webcam'); break;
                case 'wc-beach': setPresetField('dork-intext','beach webcam'); break;
                case 'wc-mountain': setPresetField('dork-intext','mountain webcam'); break;
                case 'wc-street': setPresetField('dork-intext','street webcam'); break;
                case 'ph-validator': setPresetField('dork-site','phonevalidation.com'); break;
                case 'ph-opencnam': setPresetField('dork-site','twilio.com'); setPresetField('dork-inurl','lookup'); break;
                case 'ph-callername': setPresetField('dork-site','callername.com'); break;
                case 'ph-lookout': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','phone list'); break;
                case 'chrono-moon-illumination': setPresetField('dork-intext','moon illumination'); break;
                case 'chrono-stars': setPresetField('dork-intext','star chart'); setPresetField('dork-filetype','pdf'); break;
                case 'chrono-solar-eclipse': setPresetField('dork-intext','solar eclipse path'); break;
                case 'chrono-geolocation-exif': setPresetField('dork-intext','GPSCoordinates'); break;
                case 'tender-usa-spending': setPresetField('dork-site','usaspending.gov'); break;
                case 'tender-eu-opendata': setPresetField('dork-site','data.europa.eu'); setPresetField('dork-keywords','tender'); break;
                case 'tender-govuk-contracts': setPresetField('dork-site','matchmaking.contracts.gov.uk'); break;
                case 'tender-aus-tenders': setPresetField('dork-site','tenders.gov.au'); break;
                case 'edu-conference-proceedings': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','conference proceedings'); break;
                case 'edu-course-materials': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','course materials'); break;
                case 'edu-lecture-notes': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','lecture notes'); break;
                case 'edu-thesis-index': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','dissertation'); break;
                case 'mil-janes': setPresetField('dork-site','janes.com'); break;
                case 'mil-nato-standard': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','STANAG'); break;
                case 'mil-satellite-imagery': setPresetField('dork-intext','satellite imagery analysis'); break;
                case 'mil-logistics': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','military logistics'); break;
                case 'ds-data-gov-uk': setPresetField('dork-site','data.gov.uk'); break;
                case 'ds-census-us': setPresetField('dork-site','census.gov'); break;
                case 'ds-worldbank-data': setPresetField('dork-site','databank.worldbank.org'); break;
                case 'ds-owid': setPresetField('dork-site','ourworldindata.org'); break;
                case 'inf-seismic': setPresetField('dork-intext','seismic station'); break;
                case 'inf-weather-stations': setPresetField('dork-intext','weather station'); setPresetField('dork-filetype','csv'); break;
                case 'inf-river-gauges': setPresetField('dork-intext','river gauge'); break;
                case 'inf-ocean-buoys': setPresetField('dork-intext','ocean buoy'); break;
                case 'he-medline': setPresetField('dork-site','nlm.nih.gov'); setPresetField('dork-keywords','medline'); break;
                case 'he-ema-eudra': setPresetField('dork-site','ema.europa.eu'); setPresetField('dork-keywords','eudra'); break;
                case 'he-healthdata-gov': setPresetField('dork-site','healthdata.gov'); break;
                case 'he-ecdc': setPresetField('dork-site','ecdc.europa.eu'); break;
                case 'ds-datagouv': setPresetField('dork-site','data.gouv.fr'); setPresetField('dork-filetype','csv'); break;
                case 'ds-commoncrawl': setPresetField('dork-site','commoncrawl.org'); break;
                case 'ds-wayback-cdx': setPresetField('dork-site','web.archive.org'); setPresetField('dork-inurl','/web/'); break;
                case 'ds-wikidata-sparql': setPresetField('dork-site','query.wikidata.org'); break;
                case 'ds-dbpedia': setPresetField('dork-site','dbpedia.org'); break;
                case 'ar-archive-advanced': setPresetField('dork-site','archive.org/advancedsearch.php'); break;
                case 'ar-commoncrawl-index': setPresetField('dork-site','index.commoncrawl.org'); break;
                case 'ar-wayback-cdx': setPresetField('dork-site','web.archive.org/cdx'); break;
                case 'legal-curia': setPresetField('dork-site','curia.europa.eu'); break;
                case 'legal-bailii': setPresetField('dork-site','bailii.org'); break;
                case 'legal-recap': setPresetField('dork-site','courtlistener.com'); setPresetField('dork-inurl','recap'); break;
                case 'trans-imo': setPresetField('dork-intext','IMO number'); break;
                case 'trans-portstate': setPresetField('dork-site','parismou.org'); break;
                case 'trans-faa': setPresetField('dork-site','registry.faa.gov'); break;
                case 'trans-asn': setPresetField('dork-site','asn.flightsafety.org'); break;
                case 'wb-retractionwatch': setPresetField('dork-site','retractionwatch.com'); break;
                case 'ar-chronicling': setPresetField('dork-site','chroniclingamerica.loc.gov'); break;
                case 'ar-gallica': setPresetField('dork-site','gallica.bnf.fr'); break;
                case 'legal-canlii': setPresetField('dork-site','canlii.org'); break;
                case 'legal-austlii': setPresetField('dork-site','austlii.edu.au'); break;
                case 'legal-ecourts-india': setPresetField('dork-site','ecourts.gov.in'); break;
                case 'legal-saflii': setPresetField('dork-site','saflii.org'); break;
                case 'legal-espacenet': setPresetField('dork-site','worldwide.espacenet.com'); break;
                case 'legal-wipo': setPresetField('dork-site','patentscope.wipo.int'); break;
                case 'legal-lens': setPresetField('dork-site','lens.org'); break;
                case 'conf-acled': setPresetField('dork-site','acleddata.com'); break;
                case 'conf-ucdp': setPresetField('dork-site','ucdp.uu.se'); break;
                case 'conf-liveuamap': setPresetField('dork-site','liveuamap.com'); break;
                case 'conf-isw': setPresetField('dork-site','understandingwar.org'); break;
                case 'env-copernicus': setPresetField('dork-site','browser.dataspace.copernicus.eu'); break;
                case 'env-sentinel-hub': setPresetField('dork-site','apps.sentinel-hub.com'); break;
                case 'env-nasa-firms': setPresetField('dork-site','firms.modaps.eosdis.nasa.gov'); break;
                case 'infra-peeringdb': setPresetField('dork-site','peeringdb.com'); break;
                case 'infra-ripe-atlas': setPresetField('dork-site','atlas.ripe.net'); break;
                case 'infra-submarine-cable': setPresetField('dork-site','submarinecablemap.com'); break;
                case 'infra-openinframap': setPresetField('dork-site','openinframap.org'); break;
                case 'ar-trove': setPresetField('dork-site','trove.nla.gov.au'); break;
                case 'ar-europeana': setPresetField('dork-site','europeana.eu'); break;
                case 'ar-delpher': setPresetField('dork-site','delpher.nl'); break;
                case 'ar-dpla': setPresetField('dork-site','dp.la'); break;
                case 'wb-ddos': setPresetField('dork-site','ddosecrets.com'); break;
                case 'wb-cryptome': setPresetField('dork-site','cryptome.org'); break;
                case 'wb-wikileaks': setPresetField('dork-site','wikileaks.org'); break;
                case 'wb-freedomhouse': setPresetField('dork-site','freedomhouse.org'); break;
                case 'wb-rsf': setPresetField('dork-site','rsf.org'); break;
                case 'wb-gijn': setPresetField('dork-site','gijn.org'); break;
                case 'ac-core': setPresetField('dork-site','core.ac.uk'); break;
                case 'ac-dimensions': setPresetField('dork-site','app.dimensions.ai'); break;
                case 'phone-fraudrecord': setPresetField('dork-site','fraudrecord.com'); break;
                case 'geo-geonames': setPresetField('dork-site','geonames.org'); break;
                case 'wb-nuremberg-imt': setPresetField('dork-site','avalon.law.yale.edu'); break;
                case 'wb-nuremberg-iwt': setPresetField('dork-site','nuremberg.law.harvard.edu'); break;
                case 'wb-nuremberg-loc': setPresetField('dork-site','loc.gov'); break;
                case 'wb-ushmm': setPresetField('dork-site','collections.ushmm.org'); break;
                case 'wb-wiener': setPresetField('dork-site','wienerlibrary.co.uk'); break;
                case 'wb-bundesarchiv': setPresetField('dork-site','bundesarchiv.de'); break;
                case 'gov-kremlin': setPresetField('dork-site','kremlin.ru'); break;
                case 'gov-rus-mod': setPresetField('dork-site','mil.ru'); break;
                case 'gov-ukr-president': setPresetField('dork-site','president.gov.ua'); break;
                case 'gov-ukr-mod': setPresetField('dork-site','mil.gov.ua'); break;
                case 'news-meduza': setPresetField('dork-site','meduza.io'); break;
                case 'news-novaya-europe': setPresetField('dork-site','novayagazeta.eu'); break;
                case 'gov-israel': setPresetField('dork-site','gov.il'); break;
                case 'news-wafa': setPresetField('dork-site','wafa.ps'); break;
                case 'ngo-btselem': setPresetField('dork-site','btselem.org'); break;
                case 'ngo-yeshdin': setPresetField('dork-site','yeshdin.org.il'); break;
                case 'un-ocha-opt': setPresetField('dork-site','ochaopt.org'); break;
                case 'gov-pchrgaza': setPresetField('dork-site','pchrgaza.org'); break;
                case 'gov-china': setPresetField('dork-site','gov.cn'); break;
                case 'news-globaltimes': setPresetField('dork-site','globaltimes.cn'); break;
                case 'ngo-china-digital-times': setPresetField('dork-site','chinadigitaltimes.net'); break;
                case 'media-rfa': setPresetField('dork-site','rfa.org'); break;
                case 'ngo-hrichina': setPresetField('dork-site','hrichina.org'); break;
                case 'gov-whitehouse': setPresetField('dork-site','whitehouse.gov'); break;
                case 'gov-congress': setPresetField('dork-site','congress.gov'); break;
                case 'gov-supremecourt': setPresetField('dork-site','supremecourt.gov'); break;
                case 'ngo-aclu': setPresetField('dork-site','aclu.org'); break;
                case 'ngo-brennan': setPresetField('dork-site','brennancenter.org'); break;
                case 'think-cato': setPresetField('dork-site','cato.org'); break;
                case 'think-marshall': setPresetField('dork-site','marshallfoundation.org'); break;
                case 'gov-india': setPresetField('dork-site','india.gov.in'); break;
                case 'media-article14': setPresetField('dork-site','article-14.com'); break;
                case 'media-altnews': setPresetField('dork-site','altnews.in'); break;
                case 'media-thewire': setPresetField('dork-site','thewire.in'); break;
                case 'media-bianet': setPresetField('dork-site','bianet.org'); break;
                case 'ngo-stockholm-cf': setPresetField('dork-site','stockholmcf.org'); break;
                case 'wb-factcheck-google': setPresetField('dork-site','toolbox.google.com/factcheck/explorer'); break;
                case 'wb-politifact': setPresetField('dork-site','politifact.com'); break;
                case 'wb-fullfact': setPresetField('dork-site','fullfact.org'); break;
                case 'wb-snopes': setPresetField('dork-site','snopes.com'); break;
                case 'wb-factcheckorg': setPresetField('dork-site','factcheck.org'); break;
                case 'wb-afp-factcheck': setPresetField('dork-site','factcheck.afp.com'); break;
                case 'wb-mediawise': setPresetField('dork-site','poynter.org/mediawise'); break;
                case 'wb-offshoreleaks': setPresetField('dork-site','offshoreleaks.icij.org'); break;
                case 'wb-opensecrets2': setPresetField('dork-site','opensecrets.org'); break;
                case 'wb-littlesis': setPresetField('dork-site','littlesis.org'); break;
                case 'wb-nonprofit': setPresetField('dork-site','projects.propublica.org/nonprofits'); break;
                case 'wb-aiddata': setPresetField('dork-site','aiddata.org'); break;
                case 'wb-followthemoney': setPresetField('dork-site','followthemoney.org'); break;
                case 'wb-investigative-dashboard': setPresetField('dork-site','investigativedashboard.org'); break;
                case 'wb-aleph': setPresetField('dork-site','aleph.occrp.org'); break;
                case 'social-fb-marketplace': setPresetField('dork-site','facebook.com/marketplace'); break;
                case 'social-reddit-comments': setPresetField('dork-site','reddit.com'); break;
                case 'social-linkedin-posts': setPresetField('dork-site','linkedin.com/posts'); break;
                case 'social-instagram-tags': setPresetField('dork-site','instagram.com/explore/tags'); break;
                case 'breach-hashesorg': setPresetField('dork-site','hashes.com'); break;
                case 'breach-crackstation': setPresetField('dork-site','crackstation.net'); break;
                case 'recon-serper': setPresetField('dork-site','google.serper.dev'); break;
                case 'tender-ungm': setPresetField('dork-site','ungm.org'); break;
                case 'he-ictrp': setPresetField('dork-site','trialsearch.who.int'); break;
                case 'he-euctr': setPresetField('dork-site','clinicaltrialsregister.eu'); break;
                case 'legal-dpma': setPresetField('dork-site','dpma.de'); break;
                case 'legal-jplatpat': setPresetField('dork-site','j-platpat.inpit.go.jp'); break;
                case 'legal-cipo': setPresetField('dork-site','ised-isde.canada.ca'); break;
                case 'legal-ukipo': setPresetField('dork-site','ipo.gov.uk'); break;
                case 'company-asic': setPresetField('dork-site','asic.gov.au'); break;
                case 'company-nz': setPresetField('dork-site','companiesoffice.govt.nz'); break;
                case 'company-cipc': setPresetField('dork-site','cipc.co.za'); break;
                case 'company-mca': setPresetField('dork-site','mca.gov.in'); break;
                case 'company-acra': setPresetField('dork-site','acra.gov.sg'); break;
                case 'company-houjin': setPresetField('dork-site','houjin-bangou.nta.go.jp'); break;
                case 'company-irs990': setPresetField('dork-site','projects.propublica.org/nonprofits'); break;
                case 'env-echa': setPresetField('dork-site','echa.europa.eu'); break;
                case 'env-globalforest': setPresetField('dork-site','globalforestwatch.org'); break;
                case 'env-copernicus-ems': setPresetField('dork-site','emergency.copernicus.eu'); break;
                case 'legal-nigeria': setPresetField('dork-site','lawpavilion.com'); break;
                case 'legal-ghana': setPresetField('dork-site','ghanalegal.com'); break;
                case 'legal-uganda': setPresetField('dork-site','ulii.org'); break;
                case 'legal-hongkong': setPresetField('dork-site','elegislation.gov.hk'); break;
                case 'legal-singapore': setPresetField('dork-site','sal.org.sg'); break;
                case 'legal-brazil': setPresetField('dork-site','stf.jus.br'); break;
                case 'legal-mexico': setPresetField('dork-site','scjn.gob.mx'); break;
                case 'legal-pakistan': setPresetField('dork-site','supremecourt.gov.pk'); break;
                case 'legal-poland': setPresetField('dork-site','orzeczenia.nsa.gov.pl'); break;
                case 'legal-ireland': setPresetField('dork-site','courts.ie'); break;
                case 'legal-japan': setPresetField('dork-site','courts.go.jp'); break;
                case 'legal-korea': setPresetField('dork-site','scourt.go.kr'); break;
                case 'legal-malaysia': setPresetField('dork-site','ejudgment.kehakiman.gov.my'); break;
                case 'legal-philippines': setPresetField('dork-site','judiciary.gov.ph'); break;
                case 'legal-indonesia': setPresetField('dork-site','mahkamahagung.go.id'); break;
                case 'legal-turkey': setPresetField('dork-site','resmigazete.gov.tr'); break;
                case 'legal-israel': setPresetField('dork-site','court.gov.il'); break;
                case 'file-log-files': setPresetField('dork-filetype','log'); break;
                case 'file-backdoors': setPresetField('dork-or','inurl:shell, inurl:backdoor, inurl:wso, inurl:cmd'); break;
                case 'web-open-redirect': setPresetField('dork-or','inurl:redirect, inurl:redir, inurl:return, inurl:url='); break;
                case 'web-struts': setPresetField('dork-inurl','.action'); break;
                case 'api-endpoints-pattern': setPresetField('dork-inurl','api'); break;
                case 'recon-subdomains-pattern': setPresetField('dork-site','example.com'); { var sd = document.getElementById('dork-subdomains'); if (sd) sd.checked = true; } break;
                case 'recon-subsubdomains-pattern': setPresetField('dork-site','*.*.example.com'); break;
                case 'office-text-files': setPresetField('dork-filetype','txt'); break;
                case 'wb-bug-bounty': setPresetField('dork-intext','bug bounty'); break;
                case 'wb-responsible-disclosure': setPresetField('dork-intext','responsible disclosure'); break;
                case 'wb-vrp': setPresetField('dork-intext','vulnerability reward program'); break;
                case 'wb-bugcrowd': setPresetField('dork-intext','powered by bugcrowd'); break;
                case 'hudoc': setPresetField('dork-site','hudoc.echr.coe.int'); break;
                case 'icc-legal-tools': setPresetField('dork-site','legal-tools.org'); break;
                case 'worldlii': setPresetField('dork-site','worldlii.org'); break;
                case 'justia': setPresetField('dork-site','justia.com'); break;
                case 'cornell-lii': setPresetField('dork-site','law.cornell.edu'); break;
                case 'find-case-law': setPresetField('dork-site','caselaw.nationalarchives.gov.uk'); break;
                case 'kenya-law': setPresetField('dork-site','kenyalaw.org'); break;
                case 'nzlii': setPresetField('dork-site','nzlii.org'); break;
                case 'indian-kanoon': setPresetField('dork-site','indiankanoon.org'); break;
                case 'uk-gazette': setPresetField('dork-site','thegazette.co.uk'); break;
                case 'euipo': setPresetField('dork-site','euipo.europa.eu'); break;
                case 'uspto-tsdr': setPresetField('dork-site','tsdr.uspto.gov'); break;
                case 'wipo-brand': setPresetField('dork-site','branddb.wipo.int'); break;
                case 'airwars': setPresetField('dork-site','airwars.org'); break;
                case 'geoconfirmed': setPresetField('dork-site','geoconfirmed.org'); break;
                case 'citeam': setPresetField('dork-site','citeam.org'); break;
                case 'oryx': setPresetField('dork-site','oryxspioenkop.com'); break;
                case 'warspotting': setPresetField('dork-site','ukr.warspotting.net'); break;
                case 'gtd': setPresetField('dork-site','start.umd.edu/gtd'); break;
                case 'deepstate': setPresetField('dork-site','deepstatemap.live'); break;
                case 'nasa-worldview': setPresetField('dork-site','worldview.earthdata.nasa.gov'); break;
                case 'usgs-earthexplorer': setPresetField('dork-site','earthexplorer.usgs.gov'); break;
                case 'hdx': setPresetField('dork-site','data.humdata.org'); break;
                case 'reliefweb': setPresetField('dork-site','reliefweb.int'); break;
                case 'gdacs': setPresetField('dork-site','gdacs.org'); break;
                case 'unosat': setPresetField('dork-site','unitar.org/unosat'); break;
                case 'emsc': setPresetField('dork-site','emsc-csem.org'); break;
                case 'smithsonian-gvp': setPresetField('dork-site','volcano.si.edu'); break;
                case 'epa-echo': setPresetField('dork-site','echo.epa.gov'); break;
                case 'noaa': setPresetField('dork-site','noaa.gov'); break;
                case 'usgs-water': setPresetField('dork-site','waterdata.usgs.gov'); break;
                case 'ooni': setPresetField('dork-site','ooni.org'); break;
                case 'ioda': setPresetField('dork-site','ioda.inetintel.cc.gatech.edu'); break;
                case 'cloudflare-radar': setPresetField('dork-site','radar.cloudflare.com'); break;
                case 'netblocks': setPresetField('dork-site','netblocks.org'); break;
                case 'ripe-stat': setPresetField('dork-site','stat.ripe.net'); break;
                case 'cellmapper': setPresetField('dork-site','cellmapper.net'); break;
                case 'opencellid': setPresetField('dork-site','opencellid.org'); break;
                case 'antennasearch': setPresetField('dork-site','antennasearch.com'); break;
                case 'hathitrust': setPresetField('dork-site','babel.hathitrust.org'); break;
                case 'loc': setPresetField('dork-site','loc.gov'); break;
                case 'us-archives': setPresetField('dork-site','catalog.archives.gov'); break;
                case 'uk-archives': setPresetField('dork-site','discovery.nationalarchives.gov.uk'); break;
                case 'papers-past': setPresetField('dork-site','paperspast.natlib.govt.nz'); break;
                case 'anno': setPresetField('dork-site','anno.onb.ac.at'); break;
                case 'old-bailey': setPresetField('dork-site','oldbaileyonline.org'); break;
                case 'rigsarkivet': setPresetField('dork-site','rigsarkivet.dk'); break;
                case 'statstidende': setPresetField('dork-site','statstidende.dk'); break;
                case 'elephind': setPresetField('dork-site','elephind.com'); break;
                case 'yad-vashem': setPresetField('dork-site','yadvashem.org'); break;
                case 'arolsen': setPresetField('dork-site','arolsen-archives.org'); break;
                case 'usc-shoah': setPresetField('dork-site','sfi.usc.edu'); break;
                case 'ehri': setPresetField('dork-site','ehri-project.eu'); break;
                case 'pubpeer': setPresetField('dork-site','pubpeer.com'); break;
                case 'doaj': setPresetField('dork-site','doaj.org'); break;
                case 'scielo': setPresetField('dork-site','scielo.org'); break;
                case 'redalyc': setPresetField('dork-site','redalyc.org'); break;
                case 'persee': setPresetField('dork-site','persee.fr'); break;
                case 'cairn': setPresetField('dork-site','cairn.info'); break;
                case 'openaire': setPresetField('dork-site','openaire.eu'); break;
                case 'opencitations': setPresetField('dork-site','opencitations.net'); break;
                case 'muckrock': setPresetField('dork-site','muckrock.com'); break;
                case 'documentcloud': setPresetField('dork-site','documentcloud.org'); break;
                case 'nsarchive': setPresetField('dork-site','nsarchive.gwu.edu'); break;
                case 'c4ads': setPresetField('dork-site','c4ads.org'); break;
                case 'conflict-armament': setPresetField('dork-site','conflictarm.com'); break;
                case 'tokyo-mou': setPresetField('dork-site','tokyo-mou.org'); break;
                case 'itu-mars': setPresetField('dork-site','itu.int'); break;
                case 'aviation-herald': setPresetField('dork-site','avherald.com'); break;
                case 'airfleets': setPresetField('dork-site','airfleets.net'); break;
                case 'unlocode': setPresetField('dork-site','unece.org/unlocode'); break;
                case 'openfda': setPresetField('dork-site','open.fda.gov'); break;
                case 'rxnav': setPresetField('dork-site','mor.nlm.nih.gov'); break;
                case 'mhra': setPresetField('dork-site','gov.uk/mhra'); break;
                case 'health-canada': setPresetField('dork-site','canada.ca/health-canada'); break;
                case 'panoramax': setPresetField('dork-site','panoramax.fr'); break;
                case 'mapwarper': setPresetField('dork-site','mapwarper.net'); break;
                case 'old-maps-online': setPresetField('dork-site','oldmapsonline.org'); break;
                case 'david-rumsey': setPresetField('dork-site','davidrumsey.com'); break;
                case 'openaerialmap': setPresetField('dork-site','openaerialmap.org'); break;
                case 'what3words': setPresetField('dork-site','what3words.com'); break;
                case 'saucenao': setPresetField('dork-site','saucenao.com'); break;
                case 'lenso': setPresetField('dork-site','lenso.ai'); break;
                case 'weverify': setPresetField('dork-site','weverify.eu'); break;
                case 'forensically': setPresetField('dork-site','29a.ch/photo-forensics'); break;
                case 'metadata2go': setPresetField('dork-site','metadata2go.com'); break;
                case 'walletexplorer': setPresetField('dork-site','walletexplorer.com'); break;
                case 'arkham': setPresetField('dork-site','arkhamintelligence.com'); break;
                case 'hm-land-registry': setPresetField('dork-site','landregistry.data.gov.uk'); break;
                case 'tinglysning': setPresetField('dork-site','tinglysning.dk'); break;
                case 'legal-companieshouse-uk': setPresetField('dork-site','find-and-update.company-information.service.gov.uk'); break;
                case 'legal-opencorporates-search': setPresetField('dork-site','opencorporates.com/companies'); break;
                case 'he-europepmc': setPresetField('dork-site','europepmc.org'); break;
                case 'he-semanticscholar-api': setPresetField('dork-site','api.semanticscholar.org'); break;
                case 'he-clinicaltrials-api': setPresetField('dork-site','clinicaltrials.gov/api'); break;
                case 'vuln-nvd-search': setPresetField('dork-site','nvd.nist.gov'); setPresetField('dork-keywords','CVE-'); break;
                case 'vuln-cisa-kev': setPresetField('dork-site','cisa.gov/known-exploited-vulnerabilities'); break;
                case 'vuln-gh-advisory': setPresetField('dork-site','github.com/advisories'); break;
                case 'sanc-ofac-search': setPresetField('dork-site','sanctionssearch.ofac.treas.gov'); break;
                case 'sanc-eu-consolidated': setPresetField('dork-site','data.europa.eu'); setPresetField('dork-keywords','consolidated sanctions'); break;
                case 'sanc-gleif-lei': setPresetField('dork-site','search.gleif.org'); setPresetField('dork-keywords','LEI'); break;
                case 'ac-europepmc-api': setPresetField('dork-site','www.ebi.ac.uk/europepmc'); break;
                case 'ac-openalex-api': setPresetField('dork-site','api.openalex.org'); break;
                case 'ac-crossref-api': setPresetField('dork-site','api.crossref.org'); break;
                /* v9.624: patents & IP */
                case 'patent-google': setPresetField('dork-site','patents.google.com'); break;
                case 'patent-uspto': setPresetField('dork-site','ppubs.uspto.gov'); break;
                case 'patent-epo': setPresetField('dork-site','worldwide.espacenet.com'); break;
                case 'patent-wipo': setPresetField('dork-site','patentscope.wipo.int'); break;
                case 'patent-lens': setPresetField('dork-site','lens.org'); break;
                case 'patent-fpo': setPresetField('dork-site','freepatentsonline.com'); break;
                case 'patent-claims': setPresetField('dork-intext','"What is claimed is"'); break;
                case 'patent-pdf': setPresetField('dork-keywords','patent'); setPresetField('dork-filetype','pdf'); break;
                case 'patent-assignee': setPresetField('dork-intext','Assignee'); break;
                case 'patent-trademark-us': setPresetField('dork-site','tmsearch.uspto.gov'); break;
                case 'patent-trademark-eu': setPresetField('dork-site','euipo.europa.eu'); break;
                case 'patent-copyright': setPresetField('dork-site','copyright.gov'); break;
                case 'patent-dmca': setPresetField('dork-site','lumendatabase.org'); break;
                case 'patent-infringement': setPresetField('dork-keywords','"patent infringement"'); setPresetField('dork-filetype','pdf'); break;
                /* v9.624: parliaments & politics */
                case 'pol-hansard': setPresetField('dork-site','hansard.parliament.uk'); break;
                case 'pol-uk-parliament': setPresetField('dork-site','parliament.uk'); break;
                case 'pol-us-congress': setPresetField('dork-site','congress.gov'); break;
                case 'pol-us-govinfo': setPresetField('dork-site','govinfo.gov'); break;
                case 'pol-eu-parliament': setPresetField('dork-site','europarl.europa.eu'); break;
                case 'pol-oireachtas': setPresetField('dork-site','oireachtas.ie'); break;
                case 'pol-bundestag': setPresetField('dork-site','bundestag.de'); break;
                case 'pol-assemblee': setPresetField('dork-site','assemblee-nationale.fr'); break;
                case 'pol-congreso': setPresetField('dork-site','congreso.es'); break;
                case 'pol-folketing': setPresetField('dork-site','ft.dk'); break;
                case 'pol-storting': setPresetField('dork-site','stortinget.no'); break;
                case 'pol-riksdag': setPresetField('dork-site','riksdagen.se'); break;
                case 'pol-australia': setPresetField('dork-site','aph.gov.au'); break;
                case 'pol-canada': setPresetField('dork-site','ourcommons.ca'); break;
                case 'pol-lobby': setPresetField('dork-keywords','"lobby register"'); break;
                case 'pol-pecuniary': setPresetField('dork-keywords','"register of interests" OR "pecuniary interests"'); break;
                /* v9.624: supply chain & packages */
                case 'supply-npm': setPresetField('dork-site','npmjs.com'); break;
                case 'supply-pypi': setPresetField('dork-site','pypi.org'); break;
                case 'supply-crates': setPresetField('dork-site','crates.io'); break;
                case 'supply-maven': setPresetField('dork-site','search.maven.org'); break;
                case 'supply-nuget': setPresetField('dork-site','nuget.org'); break;
                case 'supply-rubygems': setPresetField('dork-site','rubygems.org'); break;
                case 'supply-packagist': setPresetField('dork-site','packagist.org'); break;
                case 'supply-go': setPresetField('dork-site','pkg.go.dev'); break;
                case 'supply-osv': setPresetField('dork-site','osv.dev'); break;
                case 'supply-sbom': setPresetField('dork-keywords','"bom.json" OR "spdx"'); break;
                // v9.734: one new preset per category
                case 'cloud-npmrc': setPresetField('dork-inurl','.npmrc'); setPresetField('dork-intext','_authToken'); break;
                case 'api-openapi-security': setPresetField('dork-intext','securitySchemes'); setPresetField('dork-inurl','openapi.json'); break;
                case 'sec-password-config': setPresetField('dork-intext','password ='); setPresetField('dork-filetype','config'); break;
                case 'db-mongo-export': setPresetField('dork-intext','$oid'); setPresetField('dork-filetype','json'); break;
                case 'ecom-magento-admin': setPresetField('dork-inurl','/admin'); setPresetField('dork-intext','Magento'); break;
                case 'cicd-circleci': setPresetField('dork-inurl','.circleci/config.yml'); setPresetField('dork-filetype','yml'); break;
                case 'login-vpn-portal': setPresetField('dork-intitle','VPN Login'); setPresetField('dork-inurl','vpn'); break;
                case 'bak-sql-gz': setPresetField('dork-filetype','gz'); setPresetField('dork-inurl','.sql.gz'); break;
                case 'doc-xlsx-budget': setPresetField('dork-filetype','xlsx'); setPresetField('dork-intitle','budget confidential'); break;
                case 'recon-censys-host': setPresetField('dork-site','search.censys.io'); setPresetField('dork-inurl','/hosts/'); break;
                case 'iot-rtsp': setPresetField('dork-intext','rtsp://'); setPresetField('dork-inurl','view.shtml'); break;
                case 'soc-mastodon-profile': setPresetField('dork-inurl','/@'); setPresetField('dork-intext','Mastodon'); break;
                case 'email-pgp-keyserver': setPresetField('dork-site','keys.openpgp.org'); setPresetField('dork-inurl','/search?q='); break;
                case 'geo-osm-user': setPresetField('dork-site','www.openstreetmap.org'); setPresetField('dork-inurl','/user/'); break;
                case 'fin-sec-10k': setPresetField('dork-site','www.sec.gov'); setPresetField('dork-intext','10-K Annual Report'); break;
                case 'edu-thesis-pdf': setPresetField('dork-filetype','pdf'); setPresetField('dork-intitle','thesis'); setPresetField('dork-inurl','.edu'); break;
                case 'media-srt-subtitles': setPresetField('dork-filetype','srt'); setPresetField('dork-intext','00:00:01,000'); break;
                case 'mil-defense-contract': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','defense contract award'); break;
                case 'trans-ais-vessel': setPresetField('dork-intext','AIS vessel position'); setPresetField('dork-inurl','vessel'); break;
                case 'veh-vin-decoder': setPresetField('dork-intitle','VIN decoder'); setPresetField('dork-intext','vehicle identification number'); break;
                case 'crypto-btc-explorer': setPresetField('dork-site','www.blockchain.com'); setPresetField('dork-inurl','/explorer/addresses/btc/'); break;
                case 'dark-onion-directory': setPresetField('dork-intext','onion service directory'); setPresetField('dork-inurl','onion'); break;
                case 'whistle-securedrop': setPresetField('dork-intext','SecureDrop'); setPresetField('dork-intitle','SecureDrop'); break;
                case 'cam-traffic-feed': setPresetField('dork-intitle','traffic camera live'); setPresetField('dork-inurl','traffic'); break;
                case 'people-obituary-records': setPresetField('dork-intitle','obituary'); setPresetField('dork-intext','survived by'); break;
                case 'phone-paste-mentions': setPresetField('dork-site','pastebin.com'); setPresetField('dork-intext','+1'); break;
                case 'prop-tax-records': setPresetField('dork-intitle','property tax record'); setPresetField('dork-filetype','pdf'); break;
                case 'data-gov-portals': setPresetField('dork-intext','open data portal'); setPresetField('dork-inurl','dataset'); break;
                case 'infra-scada-status': setPresetField('dork-intitle','SCADA system status'); setPresetField('dork-intext','operational status'); break;
                case 'sci-dataset-doi': setPresetField('dork-site','doi.org'); setPresetField('dork-intext','dataset'); break;
                case 'org-charity-filings': setPresetField('dork-intitle','charity registration'); setPresetField('dork-intext','annual filing'); break;
                case 'health-clinical-trial': setPresetField('dork-site','clinicaltrials.gov'); setPresetField('dork-inurl','/study/'); break;
                case 'arch-warc-index': setPresetField('dork-filetype','warc'); setPresetField('dork-intitle','index of'); break;
                case 'vuln-nvd-cve-detail': setPresetField('dork-site','nvd.nist.gov'); setPresetField('dork-inurl','/vuln/detail/CVE-'); break;
                case 'code-github-secrets': setPresetField('dork-site','github.com'); setPresetField('dork-intext','AKIA'); setPresetField('dork-inurl','blob'); break;
                case 'paste-rentry-public': setPresetField('dork-site','rentry.co'); setPresetField('dork-intext','public paste'); break;
                case 'dns-ct-lookup': setPresetField('dork-site','crt.sh'); setPresetField('dork-inurl','/?q='); break;
                case 'corp-opencorporates-officer': setPresetField('dork-site','opencorporates.com'); setPresetField('dork-inurl','/officers/'); break;
                case 'msg-telegram-channel': setPresetField('dork-site','t.me'); setPresetField('dork-inurl','s/'); break;
                case 'chrono-weather-report': setPresetField('dork-intitle','historical weather report'); setPresetField('dork-intext','weather observations'); break;
                case 'sanctions-eu-list': setPresetField('dork-site','data.europa.eu'); setPresetField('dork-intext','sanctions list'); break;
                case 'court-docket-pdf': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','court docket case number'); break;
                case 'tender-gov-notice': setPresetField('dork-intitle','tender notice'); setPresetField('dork-intext','submission deadline'); break;
                case 'meta-pdf-author': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','/Author'); break;
                case 'ip-patent-pdf': setPresetField('dork-site','patents.google.com'); setPresetField('dork-inurl','/patent/'); break;
                case 'pol-lobby-register': setPresetField('dork-intitle','lobby register'); setPresetField('dork-filetype','pdf'); break;
                case 'supply-lockfile-registry': setPresetField('dork-inurl','package-lock.json'); setPresetField('dork-intext','registry.npmjs.org'); break;

                case 'supply-lockfile': setPresetField('dork-keywords','"package-lock.json"'); break;
                case 'supply-requirements': setPresetField('dork-keywords','"requirements.txt"'); break;
                case 'supply-dockerfile': setPresetField('dork-intext','FROM'); setPresetField('dork-keywords','Dockerfile'); break;
                case 'supply-dependabot': setPresetField('dork-keywords','dependabot.yml'); break;
                case 'supply-ghsa': setPresetField('dork-site','github.com/advisories'); break;
                case 'supply-slsa': setPresetField('dork-keywords','"SLSA provenance"'); break;
                /* v9.624: expansions to existing categories */
                case 'ac-nasa-ads': setPresetField('dork-site','ui.adsabs.harvard.edu'); break;
                case 'ac-pmc': setPresetField('dork-site','pmc.ncbi.nlm.nih.gov'); break;
                case 'ac-datacite': setPresetField('dork-site','api.datacite.org'); break;
                case 'ac-software-heritage': setPresetField('dork-site','softwareheritage.org'); break;
                case 'ac-retraction-watch': setPresetField('dork-site','retractionwatch.com'); break;
                case 'he-vaers': setPresetField('dork-site','vaers.hhs.gov'); break;
                case 'he-faers': setPresetField('dork-site','fda.gov'); setPresetField('dork-keywords','"adverse event"'); break;
                case 'he-gho': setPresetField('dork-site','who.int/data/gho'); break;
                case 'he-nice': setPresetField('dork-site','nice.org.uk'); break;
                case 'he-tga': setPresetField('dork-site','tga.gov.au'); break;
                case 'env-eea': setPresetField('dork-site','eea.europa.eu'); break;
                case 'env-unep': setPresetField('dork-site','unep.org'); break;
                case 'env-wri': setPresetField('dork-site','wri.org'); break;
                case 'env-ipcc': setPresetField('dork-site','ipcc.ch'); break;
                case 'env-ramsar': setPresetField('dork-site','ramsar.org'); break;
                case 'trans-icao': setPresetField('dork-site','icao.int'); break;
                case 'trans-iata': setPresetField('dork-site','iata.org'); break;
                case 'trans-gisis': setPresetField('dork-site','gisis.imo.org'); break;
                case 'trans-mpa': setPresetField('dork-site','mpa.gov.sg'); break;
                case 'trans-uscg': setPresetField('dork-site','cgmix.uscg.mil'); break;
                case 'sanc-uk-psc': setPresetField('dork-site','find-and-update.company-information.service.gov.uk'); setPresetField('dork-keywords','"persons with significant control"'); break;
                case 'sanc-sec-13f': setPresetField('dork-site','sec.gov'); setPresetField('dork-keywords','13F'); break;
                case 'sanc-sec-proxy': setPresetField('dork-site','sec.gov'); setPresetField('dork-keywords','"DEF 14A"'); break;
                case 'sanc-annualreports': setPresetField('dork-site','annualreports.com'); break;
                /* v9.626: whistleblowing, journalist safety, verification & disinformation */
                case 'wb-rcfp': setPresetField('dork-site','rcfp.org'); break;
                case 'wb-fpf': setPresetField('dork-site','pressfreedomfoundation.org'); break;
                case 'wb-uspressfreedom': setPresetField('dork-site','pressfreedomtracker.us'); break;
                case 'wb-rorypeck': setPresetField('dork-site','rorypecktrust.org'); break;
                case 'wb-acos': setPresetField('dork-site','acosalliance.org'); break;
                case 'wb-dartcenter': setPresetField('dork-site','dartcenter.org'); break;
                case 'wb-whistleblower-aid': setPresetField('dork-site','whistlebloweraid.org'); break;
                case 'wb-gap': setPresetField('dork-site','whistleblower.org'); break;
                case 'wb-pogo': setPresetField('dork-site','pogo.org'); break;
                case 'wb-nwc': setPresetField('dork-site','whistleblowers.org'); break;
                case 'wb-sec-whistleblower': setPresetField('dork-site','sec.gov/whistleblower'); break;
                case 'wb-irs-whistleblower': setPresetField('dork-site','irs.gov/whistleblower'); break;
                case 'wb-forensic-architecture': setPresetField('dork-site','forensic-architecture.org'); break;
                case 'wb-citizen-evidence': setPresetField('dork-site','citizenevidence.org'); break;
                case 'wb-accountability-project': setPresetField('dork-site','publicaccountability.org'); break;
                case 'wb-offshorealert': setPresetField('dork-site','offshorealert.com'); break;
                case 'wb-theintercept': setPresetField('dork-site','theintercept.com'); break;
                case 'wb-reveal': setPresetField('dork-site','revealnews.org'); break;
                case 'wb-hrw': setPresetField('dork-site','hrw.org'); break;
                case 'wb-amnesty': setPresetField('dork-site','amnesty.org'); break;
                case 'wb-transparency-intl': setPresetField('dork-site','transparency.org'); break;
                case 'wb-eu-disinfo': setPresetField('dork-site','disinfo.eu'); break;
                case 'wb-dfrlab': setPresetField('dork-site','dfrlab.org'); break;
                case 'wb-openmeasures': setPresetField('dork-site','openmeasures.io'); break;
                case 'wb-mediacloud': setPresetField('dork-site','mediacloud.org'); break;
                case 'wb-africacheck': setPresetField('dork-site','africacheck.org'); break;
                case 'wb-chequeado': setPresetField('dork-site','chequeado.com'); break;
                case 'wb-maldita': setPresetField('dork-site','maldita.es'); break;
                case 'wb-correctiv': setPresetField('dork-site','correctiv.org'); break;
                case 'wb-verification-handbook': setPresetField('dork-site','verificationhandbook.com'); break;
                /* v9.626: sanctions, debarment, procurement & corporate registries */
                case 'sanc-canada': setPresetField('dork-site','international.gc.ca'); setPresetField('dork-keywords','sanctions'); break;
                case 'sanc-australia': setPresetField('dork-site','dfat.gov.au'); setPresetField('dork-keywords','sanctions'); break;
                case 'sanc-france': setPresetField('dork-site','tresor.economie.gouv.fr'); setPresetField('dork-keywords','sanctions'); break;
                case 'sanc-worldbank-debarment': setPresetField('dork-site','worldbank.org'); setPresetField('dork-keywords','debarment'); break;
                case 'sanc-adb-debarment': setPresetField('dork-site','adb.org'); setPresetField('dork-keywords','debarment'); break;
                case 'sanc-afdb-debarment': setPresetField('dork-site','afdb.org'); setPresetField('dork-keywords','debarment'); break;
                case 'tender-worldbank': setPresetField('dork-site','worldbank.org'); setPresetField('dork-keywords','procurement'); break;
                case 'tender-adb': setPresetField('dork-site','adb.org'); setPresetField('dork-keywords','procurement'); break;
                case 'tender-afdb': setPresetField('dork-site','afdb.org'); setPresetField('dork-keywords','procurement'); break;
                case 'tender-prozorro': setPresetField('dork-site','prozorro.gov.ua'); break;
                case 'tender-opencontracting': setPresetField('dork-site','opencontracting.org'); break;
                case 'tender-eu-funding': setPresetField('dork-site','ec.europa.eu/info/funding-tenders'); break;
                case 'tender-uk-find': setPresetField('dork-site','find-tender.service.gov.uk'); break;
                case 'legal-zefix': setPresetField('dork-site','zefix.ch'); break;
                case 'legal-austria-firmenbuch': setPresetField('dork-site','justizonline.gv.at'); setPresetField('dork-keywords','Firmenbuch'); break;
                case 'legal-ireland-cro': setPresetField('dork-site','cro.ie'); break;
                case 'legal-poland-krs': setPresetField('dork-site','ekrs.ms.gov.pl'); break;
                case 'legal-czech-justice': setPresetField('dork-site','justice.cz'); break;
                case 'legal-brazil-cnpj': setPresetField('dork-site','solucoes.receita.fazenda.gov.br'); setPresetField('dork-keywords','CNPJ'); break;
                case 'legal-canada-corporations': setPresetField('dork-site','ised-isde.canada.ca'); setPresetField('dork-keywords','corporation'); break;
                /* v9.626: parliaments, research & archives */
                case 'pol-theyworkforyou': setPresetField('dork-site','theyworkforyou.com'); break;
                case 'pol-govtrack': setPresetField('dork-site','govtrack.us'); break;
                case 'pol-votesmart': setPresetField('dork-site','votesmart.org'); break;
                case 'pol-openstates': setPresetField('dork-site','openstates.org'); break;
                case 'pol-ipu-parline': setPresetField('dork-site','data.ipu.org'); break;
                case 'ac-base': setPresetField('dork-site','base-search.net'); break;
                case 'ac-scilit': setPresetField('dork-site','scilit.com'); break;
                case 'ar-openlibrary': setPresetField('dork-site','openlibrary.org'); break;
                case 'ar-gutenberg': setPresetField('dork-site','gutenberg.org'); break;
                case 'ar-tvnews': setPresetField('dork-site','archive.org/details/tv'); break;
                case 'ar-scholar': setPresetField('dork-site','scholar.archive.org'); break;
                case 'legal-sec-litigation': setPresetField('dork-site','sec.gov'); setPresetField('dork-inurl','/litigation'); setPresetField('dork-keywords','"Litigation Release"'); break;
                case 'legal-eu-transparency': setPresetField('dork-site','ec.europa.eu'); setPresetField('dork-inurl','transparencyregister'); setPresetField('dork-keywords','organisation'); break;
                case 'legal-us-lda': setPresetField('dork-site','lda.gov'); setPresetField('dork-keywords','lobbying'); break;
                case 'legal-uk-charity': setPresetField('dork-site','register-of-charities.charitycommission.gov.uk'); break;
                case 'legal-icc-cpi': setPresetField('dork-site','icc-cpi.int'); setPresetField('dork-intext','Situation in'); break;
                case 'legal-un-docs': setPresetField('dork-site','undocs.org'); setPresetField('dork-intext','S/RES'); break;
                case 'legal-fcpa': setPresetField('dork-site','justice.gov'); setPresetField('dork-intext','Foreign Corrupt Practices Act'); break;
                case 'sanc-fincen-files': setPresetField('dork-site','icij.org'); setPresetField('dork-intext','FinCEN Files'); break;
                case 'sanc-pandora-papers': setPresetField('dork-site','icij.org'); setPresetField('dork-intext','Pandora Papers'); break;
                case 'sanc-us-entity-list': setPresetField('dork-site','bis.gov'); setPresetField('dork-intext','Entity List'); break;
                case 'sanc-fatf-typologies': setPresetField('dork-site','fatf-gafi.org'); setPresetField('dork-intext','typologies'); break;
                case 'tender-ted-awards': setPresetField('dork-site','ted.europa.eu'); setPresetField('dork-intext','award notice'); break;
                case 'tender-nato': setPresetField('dork-site','nato.int'); setPresetField('dork-intext','Invitation for International Bidding'); break;
                case 'ar-cia-readingroom': setPresetField('dork-site','cia.gov'); setPresetField('dork-inurl','readingroom'); break;
                case 'ar-fbi-vault': setPresetField('dork-site','vault.fbi.gov'); break;
                case 'ds-eurostat': setPresetField('dork-site','ec.europa.eu'); setPresetField('dork-inurl','eurostat'); break;
                case 'ds-un-comtrade': setPresetField('dork-site','comtrade.un.org'); break;
                case 'per-professional-license': setPresetField('dork-intext','professional license lookup'); break;
                case 'he-open-payments': setPresetField('dork-site','openpaymentsdata.cms.gov'); break;
                case 'he-fda-warning-letters': setPresetField('dork-site','fda.gov'); setPresetField('dork-intext','warning letter'); break;
                case 'login-consul': setPresetField('dork-intitle','Consul by HashiCorp'); break;
                case 'login-nomad': setPresetField('dork-intitle','Nomad'); break;
                case 'login-metabase': setPresetField('dork-intitle','Metabase'); break;
                case 'login-superset': setPresetField('dork-intitle','Superset'); break;
                case 'login-airflow': setPresetField('dork-intitle','Airflow'); break;
                case 'login-jupyter': setPresetField('dork-intitle','Jupyter Notebook'); break;
                case 'login-openwebui': setPresetField('dork-intitle','Open WebUI'); break;
                case 'login-ollama': setPresetField('dork-inurl','11434'); break;
                case 'login-gitea': setPresetField('dork-intitle','Gitea'); break;
                case 'login-harbor': setPresetField('dork-intitle','Harbor'); break;
                case 'login-jaeger': setPresetField('dork-intitle','Jaeger UI'); break;
                case 'login-kafka-ui': setPresetField('dork-intitle','Kafka UI'); break;
                case 'login-pgadmin': setPresetField('dork-intitle','pgAdmin'); break;
                case 'login-mongo-express': setPresetField('dork-intitle','Mongo Express'); break;
                case 'vuln-docker-registry': setPresetField('dork-inurl','/v2/_catalog'); break;
                case 'vuln-etcd-keys': setPresetField('dork-inurl',':2379/v2/keys'); break;
                case 'vuln-prometheus-targets': setPresetField('dork-intitle','Prometheus'); setPresetField('dork-inurl','/targets'); break;
                case 'vuln-alertmanager': setPresetField('dork-intitle','Alertmanager'); break;
                case 'vuln-kubelet-pods': setPresetField('dork-inurl',':10250/pods'); break;
                case 'vuln-node-exporter': setPresetField('dork-inurl',':9100/metrics'); break;
                case 'vuln-grafana-snapshot': setPresetField('dork-inurl','/dashboard/snapshot/'); break;
                case 'vuln-aws-metadata': setPresetField('dork-intext','169.254.169.254'); break;
                case 'off-court-opinions': setPresetField('dork-site','courtlistener.com'); break;
                case 'off-doj-cases': setPresetField('dork-site','justice.gov'); setPresetField('dork-intext','indictment'); break;
                case 'off-bop-inmates': setPresetField('dork-site','bop.gov'); setPresetField('dork-intext','inmate'); break;
                case 'off-convictions': setPresetField('dork-filetype','pdf'); setPresetField('dork-keywords','(convicted OR sentenced OR "found guilty")'); break;
                case 'off-indictments': setPresetField('dork-filetype','pdf'); setPresetField('dork-keywords','(indictment OR "criminal complaint")'); break;
                case 'off-plea-agreements': setPresetField('dork-filetype','pdf'); setPresetField('dork-keywords','("plea agreement" OR "plea deal")'); break;
                case 'off-fbi-wanted': setPresetField('dork-site','fbi.gov'); setPresetField('dork-inurl','/wanted/'); break;
                case 'off-us-marshals': setPresetField('dork-site','usmarshals.gov'); setPresetField('dork-intext','most wanted'); break;
                case 'off-interpol-red': setPresetField('dork-site','interpol.int'); setPresetField('dork-intext','red notice'); break;
                case 'off-us-nsopw': setPresetField('dork-site','nsopw.gov'); break;
                case 'off-us-al': setPresetField('dork-site','communitynotification.com'); break;
                case 'off-us-ak': setPresetField('dork-site','dps.alaska.gov'); break;
                case 'off-us-az': setPresetField('dork-site','azdps.gov'); break;
                case 'off-us-ar': setPresetField('dork-site','ark.org'); break;
                case 'off-us-ca': setPresetField('dork-site','meganslaw.ca.gov'); break;
                case 'off-us-co': setPresetField('dork-site','colorado.gov'); break;
                case 'off-us-ct': setPresetField('dork-site','communitynotification.com'); break;
                case 'off-us-de': setPresetField('dork-site','sexoffender.dsp.delaware.gov'); break;
                case 'off-us-dc': setPresetField('dork-site','sexoffender.dc.gov'); break;
                case 'off-us-fl': setPresetField('dork-site','offender.fdle.state.fl.us'); break;
                case 'off-us-ga': setPresetField('dork-site','state.sor.gbi.ga.gov'); break;
                case 'off-us-hi': setPresetField('dork-site','sexoffenders.ehawaii.gov'); break;
                case 'off-us-id': setPresetField('dork-site','apps.isp.idaho.gov'); break;
                case 'off-us-il': setPresetField('dork-site','isp.illinois.gov'); break;
                case 'off-us-in': setPresetField('dork-site','icrimewatch.net'); break;
                case 'off-us-ia': setPresetField('dork-site','iowasexoffender.gov'); break;
                case 'off-us-ks': setPresetField('dork-site','kansas.gov'); break;
                case 'off-us-ky': setPresetField('dork-site','kspsor.state.ky.us'); break;
                case 'off-us-la': setPresetField('dork-site','icrimewatch.net'); break;
                case 'off-us-me': setPresetField('dork-site','sor.informe.org'); break;
                case 'off-us-md': setPresetField('dork-site','dpscs.maryland.gov'); break;
                case 'off-us-ma': setPresetField('dork-site','mass.gov'); break;
                case 'off-us-mi': setPresetField('dork-site','mspsor.com'); break;
                case 'off-us-mn': setPresetField('dork-site','por.state.mn.us'); break;
                case 'off-us-mn-doc': setPresetField('dork-site','coms.doc.state.mn.us'); break;
                case 'off-us-ms': setPresetField('dork-site','state.sor.dps.ms.gov'); break;
                case 'off-us-mo': setPresetField('dork-site','mshp.dps.missouri.gov'); break;
                case 'off-us-mt': setPresetField('dork-site','app.doj.mt.gov'); break;
                case 'off-us-ne': setPresetField('dork-site','sor.nebraska.gov'); break;
                case 'off-us-nv': setPresetField('dork-site','sexoffenders.nv.gov'); break;
                case 'off-us-nh': setPresetField('dork-site','business.nh.gov'); break;
                case 'off-us-nj': setPresetField('dork-site','njsp.njoag.gov'); break;
                case 'off-us-nm': setPresetField('dork-site','communitynotification.com'); break;
                case 'off-us-ny': setPresetField('dork-site','sor.criminaljustice.ny.gov'); break;
                case 'off-us-nc': setPresetField('dork-site','sexoffender.ncsbi.gov'); break;
                case 'off-us-nd': setPresetField('dork-site','sexoffender.nd.gov'); break;
                case 'off-us-oh': setPresetField('dork-site','communitynotification.com'); break;
                case 'off-us-ok': setPresetField('dork-site','sors.doc.ok.gov'); break;
                case 'off-us-or': setPresetField('dork-site','oregon.gov'); break;
                case 'off-us-pa': setPresetField('dork-site','pameganslaw.state.pa.us'); break;
                case 'off-us-ri': setPresetField('dork-site','sheriffalerts.com'); break;
                case 'off-us-sc': setPresetField('dork-site','scor.sled.sc.gov'); break;
                case 'off-us-sd': setPresetField('dork-site','sor.sd.gov'); break;
                case 'off-us-tn': setPresetField('dork-site','tn.gov'); break;
                case 'off-us-tx': setPresetField('dork-site','publicsite.dps.texas.gov'); break;
                case 'off-us-ut': setPresetField('dork-site','communitynotification.com'); break;
                case 'off-us-vt': setPresetField('dork-site','vcic.vermont.gov'); break;
                case 'off-us-va': setPresetField('dork-site','vspsor.com'); break;
                case 'off-us-wa': setPresetField('dork-site','icrimewatch.net'); break;
                case 'off-us-wv': setPresetField('dork-site','apps.wv.gov'); break;
                case 'off-us-wi': setPresetField('dork-site','appsdoc.wi.gov'); break;
                case 'off-us-wy': setPresetField('dork-site','communitynotification.com'); break;
                case 'off-us-as': setPresetField('dork-site','americansamoa.nsopw.gov'); break;
                case 'off-us-gu': setPresetField('dork-site','sor.guamcourts.gov'); break;
                case 'off-us-mp': setPresetField('dork-site','cnmi.nsopw.gov'); break;
                case 'off-us-pr': setPresetField('dork-site','sor.cjis.pr.gov'); break;
                case 'off-us-vi': setPresetField('dork-site','usvi.nsopw.gov'); break;
                case 'off-us-pacer': setPresetField('dork-site','pacer.uscourts.gov'); break;
                case 'off-us-ice': setPresetField('dork-site','locator.ice.gov'); break;
                case 'off-us-namus': setPresetField('dork-site','namus.nij.ojp.gov'); break;
                case 'off-intl-eu-wanted': setPresetField('dork-site','eumostwanted.eu'); break;
                case 'off-uk-police-wanted': setPresetField('dork-site','police.uk'); break;
                /* technical traces: cloud, CI/CD, MLOps and databases */
                case 'cloud-pulumi': setPresetField('dork-intext','pulumiConfig'); break;
                case 'ml-mlflow': setPresetField('dork-intitle','MLflow'); break;
                case 'ml-ray': setPresetField('dork-intitle','Ray Dashboard'); break;
                case 'db-clickhouse': setPresetField('dork-intitle','ClickHouse'); break;
                case 'cicd-artifactory': setPresetField('dork-intitle','Artifactory'); break;
                case 'cicd-woodpecker': setPresetField('dork-inurl','.woodpecker.yml'); break;
                case 'cicd-gocd': setPresetField('dork-intitle','GoCD'); break;
                case 'cicd-azuredevops': setPresetField('dork-inurl','azure-pipelines.yml'); break;
            }
            updateDork();
            odPresetMetaUpdate();
        }

        /* ===== v9.501: PRESET PACKS – export/import of presets as JSON ===== */
        var OD_PRESET_PACK_KEY = 'hugin_preset_packs_v1';

if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(odPresetMetaUpdate, 0); }); else setTimeout(odPresetMetaUpdate, 0);
