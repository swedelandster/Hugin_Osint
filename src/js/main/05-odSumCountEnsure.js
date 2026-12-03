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
          odSumCountEnsure('od-dork-eng-count','#dork-gen-card > summary',function(){ var n=document.querySelectorAll('#search-engine-list .engine-btn').length; return n||144; });
          try{ odPresetCountUpdate(); }catch(e){}
          odSumCountEnsure('od-preset-count','#dork-preset-category',function(){ var sel=document.getElementById('dork-preset-category'); if(!sel) return '39/554'; var c=sel.querySelectorAll('optgroup').length,sub=sel.querySelectorAll('option[value]:not([value=""])').length; return c+'/'+sub; });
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
            [/quick-title|dork|søg|search/, 'search'],
            [/anon|privat|trussel|threat|sikker|secur/, 'shield'],
            [/fav|star/, 'star'],
            [/graf|forbindelse|connect/, 'graph'],
            [/dashboard|live|statistik|stat|forbrug|top 5/, 'bars'],
            [/sag|case|import/, 'folder'],
            [/geo|kort|map|rute|route|radius|overpass|lokation|koordinat|coord|afstand|distance|nærhed/, 'map'],
            [/image|billed|foto|exif|img|c2pa|artefakt|artifact/, 'image'],
            [/hist|session|cron|seneste|tid\b|time/, 'clock'],
            [/target|mål|param/, 'target'],
            [/preset|kategori|categor|list/, 'list'],
            [/operator|avanc|code|regex/, 'code'],
            [/link|hurtig/, 'link'],
            [/mail|smtp|burner/, 'mail'],
            [/user|bruger|ident|profil|social|sociale|username|bc-id/, 'user'],
            [/dns|rdap|domæn|domain|url|http|ssl|whois|netværk|network|cidr|\bip\b|vpn|proxy|api/, 'globe'],
            [/tool|værktøj|modul|module|tekst|kodning/, 'tool'],
            [/dok|doc|changelog|guide|server|installation|python/, 'doc'],
            [/timestamp|tsdec|unix|epoch|snowflake/, 'clock'],
            [/update|opdater|health|sundhed|status|visualping|monitor|overvåg/, 'refresh']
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
        function odBlkTitleIcons(){
            document.querySelectorAll('summary > h3 > svg.od-blk-ic').forEach(function (n) { n.remove(); });
            document.querySelectorAll('details.card > summary, .card > h3, .card h3:first-child').forEach(function (el) {
                if (el.tagName === 'H3' && el.closest('summary')) return;
                if (el.querySelector(':scope > .od-blk-ic, :scope > svg')) return;
                var txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
                var svg = '<svg class="od-blk-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + OD_BLK_IC[odBlkIconName(el, txt)] + '</svg>';
                var pin = el.querySelector(':scope > .od-pin-btn');
                if (pin) pin.insertAdjacentHTML('afterend', svg);
                else el.insertAdjacentHTML('afterbegin', svg);
            });
        }
        (function odBlkInit(){
            var tmr = null;
            var run = function(){ try { odBlkTitleIcons(); } catch (e) { console.warn('blok-ikoner:', e); } };
            run();
            window.addEventListener('load', run);
            try {
                new MutationObserver(function(){ clearTimeout(tmr); tmr = setTimeout(run, 60); })
                    .observe(document.body, { childList: true, subtree: true });
            } catch (e) {}
        })();




        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', odSumCountsRefresh); else odSumCountsRefresh();
        window.addEventListener('load', function(){ try{ odSumCountsRefresh(); }catch(e){} });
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
                /* v9.185: nye presets (Militaer & Geopolitik + udvidelser) */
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
                /* v9.189: udfyldte huller i eksisterende kategorier */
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
                /* v9.190: billedformater (subkategori i Medier) */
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
                case 'fin-cv': setPresetField('dork-filetype','pdf'); setPresetField('dork-intext','curriculum vitae'); setPresetField('dork-keywords','CFO OR accountant OR controller'); break; /* v9.72: maalrettet finans-CV */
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
                /* v9.203: nye presets - secrets, infrastruktur, recon, geo, e-handel, whistleblowing */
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
                /* v9.205: 54 nye presets over alle 22 kategorier */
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
                /* v9.332: Nummerplader & køretøjer – dorks til reference/opslag, ikke ejerdata */
                case 'plate-format': setPresetField('dork-keywords','site:europlates.eu OR site:worldlicenseplates.com OR site:globallicenseplates.com'); setPresetField('dork-intext','license plate format'); break;
                case 'plate-codes': setPresetField('dork-keywords','"international registration letter" OR "vehicle registration code"'); break;
                case 'plate-bellingcat': setPresetField('dork-keywords','site:bellingcat.com "license plate" OR site:bellingcat.gitbook.io "license plate"'); break;
                /* v9.333: Underkategori "Landeopslag" – officielle køretøjsdata, ikke ejeropslag */
                case 'plate-dk': setPresetField('dork-keywords','"nummerplade opslag" OR "Motorregistret" "synshistorik"'); break;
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
                case 'legal-cvr': setPresetField('dork-site','cvr.dk'); setPresetField('dork-intext','CVR-nummer'); break;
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

            }
            updateDork();
        }

        /* ===== v9.501: PRESET-PAKKER – eksport/import af presets som JSON ===== */
        var OD_PRESET_PACK_KEY = 'hugin_preset_packs_v1';
        function odPresetPacks(){ try{ var a=JSON.parse(odLsGet(OD_PRESET_PACK_KEY)||'[]'); return Array.isArray(a)?a:[]; }catch(e){ return []; } }
        function odPresetPacksSave(a){ try{ odLsSet(OD_PRESET_PACK_KEY, JSON.stringify(a.slice(0,200))); }catch(e){} }
        function odPresetCollect(){
            var sel=document.getElementById('dork-preset-category'); if(!sel) return [];
            var groups=[];
            Array.prototype.forEach.call(sel.querySelectorAll('optgroup'),function(g){
                var opts=[];
                Array.prototype.forEach.call(g.querySelectorAll('option[value]:not([value=""])'),function(o){
                    opts.push({value:o.getAttribute('value'),label:o.textContent.trim(),key:o.getAttribute('data-key')||''});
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
                            var opt=document.createElement('option'); opt.setAttribute('value',val); opt.textContent=o.label||o.value;
                            grp.appendChild(opt); existing[val]=1; added++;
                            packs.push({value:val,label:o.label||o.value,fields:o.fields||null});
                        });
                    });
                    odPresetPacksSave(packs);
                    try{ odPresetCountUpdate(); }catch(e){}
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
