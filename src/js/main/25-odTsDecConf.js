        function odTsDecConf(base, src){ var c=base; if(src==='explicit') c+=18; if(src==='text') c-=10; return Math.max(10, Math.min(99,c)); }
        function odTsDecAdd(out, seen, item){
            if(!item || !odTsDecValid(item.date)) return;
            var ms=item.date.getTime();
            var key=item.type+'|'+ms+'|'+(item.value||'');
            if(seen[key]) return; seen[key]=1;
            out.push({type:item.type, confidence:odTsDecConf(item.confidence||60,item.source), value:String(item.value||''), iso:odTsDecIso(item.date), local:odTsDecLocal(item.date), ms:ms, note:item.note||''});
        }
        function odTsDecB64UrlToBytes(s){
            try {
                s=String(s||'').replace(/-/g,'+').replace(/_/g,'/');
                while(s.length%4) s+='=';
                var bin=atob(s);
                var arr=[]; for(var i=0;i<bin.length;i++) arr.push(bin.charCodeAt(i));
                return arr;
            } catch(e){ return null; }
        }
        function odTsDecGoogleEi(raw){
            var m=String(raw||'').match(/[?&]ei=([A-Za-z0-9_-]+)/) || String(raw||'').match(/\bei=([A-Za-z0-9_-]{8,})\b/);
            if(!m) return null;
            var bytes=odTsDecB64UrlToBytes(m[1]); if(!bytes || bytes.length<4) return null;
            var secs=((bytes[0]<<24)|(bytes[1]<<16)|(bytes[2]<<8)|bytes[3])>>>0;
            var d=new Date(secs*1000);
            if(!odTsDecValid(d)) return null;
            return {type:'Google ei', date:d, value:m[1], confidence:88, note:'Første 4 bytes af base64url-dekodet ei-parameter'};
        }
        function odTsDecFromNum(n, source, raw){
            var out=[]; if(!isFinite(n)) return out;
            var abs=Math.abs(n);
            var push=function(type,ms,conf,note){ var d=new Date(ms); if(odTsDecValid(d)) out.push({type:type,date:d,value:raw!=null?raw:String(n),confidence:conf,source:source,note:note||''}); };
            if(Number.isInteger(n) && abs>=1e16 && abs<1e20){ push('Unix nanosekunder', n/1e6, 62, 'Heltal tolket som ns siden Unix-epoch'); }
            if(Number.isInteger(n) && abs>=1e14 && abs<1e17){ push('Unix mikrosekunder', n/1e3, 72, 'Heltal tolket som µs siden Unix-epoch'); }
            if(Number.isInteger(n) && abs>=1e11 && abs<1e14){ push('Unix millisekunder', n, 82, 'Heltal tolket som ms siden Unix-epoch'); }
            if(Number.isInteger(n) && abs>=1e9 && abs<1e11){ push('Unix sekunder', n*1000, 92, 'Heltal tolket som sekunder siden Unix-epoch'); }
            // Twitter/Discord Snowflake
            if(Number.isInteger(n) && abs>=4194304){
                var sfMs;
                try { sfMs = Number((BigInt(String(raw!=null?raw:n)) >> 22n) + 1420070400000n); } catch(e){ sfMs = Math.floor(n/4194304)+1420070400000; }
                var sf=new Date(sfMs);
                if(odTsDecValid(sf)) out.push({type:'Twitter/Discord Snowflake', date:sf, value:raw!=null?raw:String(n), confidence:78, source:source, note:'(id >> 22) + 1420070400000 ms'});
            }
            // Chrome/WebKit microseconds since 1601-01-01
            if(Number.isInteger(n) && abs>=1e16 && abs<2e17){
                var chromeMs=(n/1000)-11644473600000;
                var cd=new Date(chromeMs);
                if(odTsDecValid(cd)) out.push({type:'Chrome/WebKit', date:cd, value:raw!=null?raw:String(n), confidence:68, source:source, note:'Mikrosekunder siden 1601-01-01'});
            }
            // Windows FILETIME: 100ns since 1601-01-01
            if(Number.isInteger(n) && abs>=1e17){
                try {
                    var ftMs=Number((BigInt(String(raw!=null?raw:n))/10000n)-11644473600000n);
                    var fd=new Date(ftMs);
                    if(odTsDecValid(fd)) out.push({type:'Windows FILETIME', date:fd, value:raw!=null?raw:String(n), confidence:58, source:source, note:'100-nanosekund-intervaller siden 1601-01-01'});
                } catch(e){}
            }
            return out;
        }
        function odTsDecParseDateString(s){
            var v=String(s||'').trim(); if(!v) return null;
            // ISO-ish / RFC-like
            var d=new Date(v);
            if(odTsDecValid(d)) return d;
            // YYYYMMDDHHmmss (Wayback)
            var m=v.match(/\b(20\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\b/);
            if(m){ d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+m[6])); if(odTsDecValid(d)) return {date:d, note:'Wayback/kompakt YYYYMMDDHHmmss (UTC)'}; }
            return null;
        }
        function odTsDecCollect(input){
            var text=String(input||'').trim();
            var out=[], seen={};
            if(!text) return out;
            // explicit numeric input
            if(/^[+-]?\d{10,20}(?:\.\d+)?$/.test(text)){
                var n=Number(text);
                odTsDecFromNum(n,'explicit',text).forEach(function(it){ odTsDecAdd(out,seen,it); });
            }
            // explicit date
            var pd=odTsDecParseDateString(text);
            if(pd && pd.date) odTsDecAdd(out,seen,{type:'Datoformat',date:pd.date,value:text,confidence:95,source:'explicit',note:pd.note||'Fortolket dato'});
            else if(pd) odTsDecAdd(out,seen,{type:'Datoformat',date:pd,value:text,confidence:92,source:'explicit',note:'Fortolket dato'});

            // Google ei
            var ei=odTsDecGoogleEi(text);
            if(ei){ ei.source='text'; odTsDecAdd(out,seen,ei); }

            // URL params and common fields
            var paramRe=/[?&/#;](?:t|ts|timestamp|time|date|created_at|updated_at|published_at|posted_at|since|until|before|after)=([^&#\s]+)/ig, pm;
            while((pm=paramRe.exec(text))){
                var pv=decodeURIComponent(pm[1]||'');
                if(/^[+-]?\d{10,20}$/.test(pv)) odTsDecFromNum(Number(pv),'text',pv).forEach(function(it){ it.note=(it.note?it.note+' · ':'')+'URL/parameter'; odTsDecAdd(out,seen,it); });
                var pvd=odTsDecParseDateString(pv); if(pvd && pvd.date) odTsDecAdd(out,seen,{type:'Dato i parameter',date:pvd.date,value:pv,confidence:84,source:'text'});
                else if(pvd) odTsDecAdd(out,seen,{type:'Dato i parameter',date:pvd,value:pv,confidence:84,source:'text'});
            }

            // Wayback URL timestamps
            var wbRe=/web\.archive\.org\/web\/(\d{14})\//ig, wm;
            while((wm=wbRe.exec(text))){
                var wd=odTsDecParseDateString(wm[1]);
                if(wd && wd.date) odTsDecAdd(out,seen,{type:'Wayback',date:wd.date,value:wm[1],confidence:96,source:'text',note:'UTC fra Wayback URL'});
            }

            // Tweet/Discord/status IDs in URLs or raw
            var idRe=/status\/(\d{13,20})|discord(?:app)?\.com\/channels\/\d+\/\d+\/(\d{13,20})|\b(\d{17,20})\b/g, im;
            while((im=idRe.exec(text))){
                var idv=im[1]||im[2]||im[3]; if(!idv) continue;
                // avoid plain unix seconds being treated as snowflake too aggressively
                if(idv.length>=17) odTsDecFromNum(Number(idv),'text',idv).forEach(function(it){ if(it.type.indexOf('Snowflake')>-1||it.type.indexOf('Unix')>-1) odTsDecAdd(out,seen,it); });
            }

            // Generic numeric tokens in text
            var numRe=/\b[+-]?\d{10,20}\b/g, nm;
            while((nm=numRe.exec(text))){
                var nv=nm[0];
                if(/^1[3-9]\d{8,12}$/.test(nv) || nv.length===10 || nv.length===13 || nv.length===16 || nv.length===19){
                    odTsDecFromNum(Number(nv),'text',nv).forEach(function(it){ odTsDecAdd(out,seen,it); });
                }
            }

            // ISO/RFC date strings in text
            var dateRe=/\b\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?\b|\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),?\s+\d{1,2}\s+[A-Za-z]{3}\s+\d{4}\s+\d{2}:\d{2}:\d{2}(?:\s+[+-]\d{4}| GMT)?\b/g, dm;
            while((dm=dateRe.exec(text))){
                var dv=dm[0]; var dd=new Date(dv);
                if(odTsDecValid(dd)) odTsDecAdd(out,seen,{type:'Datoformat',date:dd,value:dv,confidence:90,source:'text',note:'Fundet i tekst'});
            }

            out.sort(function(a,b){ return b.confidence-a.confidence || a.ms-b.ms || a.type.localeCompare(b.type); });
            return out;
        }
        function odTsDecRender(rows){
            var host=document.getElementById('od-tsdec-out'); if(!host) return;
            OD_TSDEC_LAST = rows || [];
            if(!rows || !rows.length){ host.innerHTML='<div class="small-muted">Ingen tydelige tidsstempler fundet.</div>'; return; }
            var h='<table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr>'+
                '<th style="text-align:left;padding:6px 8px;border-bottom:1px solid var(--border,#334155)">Type</th>'+
                '<th style="text-align:left;padding:6px 8px;border-bottom:1px solid var(--border,#334155)">Værdi</th>'+
                '<th style="text-align:left;padding:6px 8px;border-bottom:1px solid var(--border,#334155)">UTC</th>'+
                '<th style="text-align:left;padding:6px 8px;border-bottom:1px solid var(--border,#334155)">Lokal</th>'+
                '<th style="text-align:left;padding:6px 8px;border-bottom:1px solid var(--border,#334155)">Tillid</th></tr></thead><tbody>';
            rows.forEach(function(r){
                var confColor=r.confidence>=85?'#4ade80':r.confidence>=70?'#facc15':'#fb7185';
                h+='<tr>'+
                   '<td style="padding:6px 8px;border-bottom:1px solid rgba(148,163,184,.15);vertical-align:top"><b>'+odTsDecEsc(r.type)+'</b>'+(r.note?'<div style="color:var(--text-muted);font-size:11px">'+odTsDecEsc(r.note)+'</div>':'')+'</td>'+
                   '<td style="padding:6px 8px;border-bottom:1px solid rgba(148,163,184,.15);vertical-align:top;font-family:var(--mono,monospace);word-break:break-all">'+odTsDecEsc(r.value)+'</td>'+
                   '<td style="padding:6px 8px;border-bottom:1px solid rgba(148,163,184,.15);vertical-align:top;white-space:nowrap">'+odTsDecEsc(r.iso)+'</td>'+
                   '<td style="padding:6px 8px;border-bottom:1px solid rgba(148,163,184,.15);vertical-align:top;white-space:nowrap">'+odTsDecEsc(r.local)+'</td>'+
                   '<td style="padding:6px 8px;border-bottom:1px solid rgba(148,163,184,.15);vertical-align:top"><span style="color:'+confColor+';font-weight:700">'+r.confidence+'%</span></td>'+
                   '</tr>';
            });
            h+='</tbody></table>';
            host.innerHTML=h;
        }
        function odTsDecRun(){
            var inp=document.getElementById('od-tsdec-input');
            var v=inp?inp.value.trim():'';
            if(!v){ odTsDecStatus('Indtast et tidsstempel, ID, URL eller tekst.', true); odTsDecRender([]); return; }
            var rows=odTsDecCollect(v);
            odTsDecRender(rows);
            odTsDecStatus(rows.length ? ('Fandt '+rows.length+' mulige tidsstempler.') : 'Ingen tydelige tidsstempler fundet.', !rows.length);
            try { if(typeof odCaseLog==='function' && rows.length) odCaseLog('Timestamp decoder', rows[0].type+': '+rows[0].iso, rows[0].value); } catch(e){}
        }
        function odTsDecNow(){
            var now=Math.floor(Date.now()/1000);
            var inp=document.getElementById('od-tsdec-input'); if(inp) inp.value=String(now);
            odTsDecRun();
        }
        function odTsDecClear(){
            var inp=document.getElementById('od-tsdec-input'); if(inp) inp.value='';
            OD_TSDEC_LAST=[]; odTsDecRender([]); odTsDecStatus('Ryddet.');
        }
        function odTsDecCopy(){
            if(!OD_TSDEC_LAST.length){ odTsDecStatus('Intet resultat at kopiere.', true); return; }
            var txt=OD_TSDEC_LAST.map(function(r){ return [r.type,r.value,r.iso,r.local,r.confidence+'%'].join('\t'); }).join('\n');
            if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).then(function(){ odTsDecStatus('Resultat kopieret.'); }, function(){ odTsDecStatus('Kunne ikke kopiere.', true); }); }
            else { odTsDecStatus('Udklipsholder ikke tilgængelig.', true); }
        }
        function odTsDecExportCsv(){
            if(!OD_TSDEC_LAST.length){ odTsDecStatus('Intet resultat at eksportere.', true); return; }
            var esc=function(s){ s=String(s==null?'':s); return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s; };
            var csv='type,value,utc,local,confidence,note\n'+OD_TSDEC_LAST.map(function(r){ return [r.type,r.value,r.iso,r.local,r.confidence+'%',r.note].map(esc).join(','); }).join('\n');
            var blob=new Blob([csv],{type:'text/csv;charset=utf-8'});
            var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='hugin-timestamps.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(a.href); }, 1000);
            odTsDecStatus('CSV eksporteret.');
        }

        /* ===== v9.83: kopier resultat-felt ===== */
        function copyToolOutput() {
            const t = document.getElementById('tool-output').value || '';
            if (!t) return;
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(t).catch(() => { document.getElementById('tool-output').select(); document.execCommand('copy'); });
            } else {
                document.getElementById('tool-output').select();
                document.execCommand('copy');
            }
        }
        function analyzeURL() {
            const out=document.getElementById('url-analyzer-output'), raw=document.getElementById('url-analyzer-input').value.trim();
            try {
                const u=new URL(raw);
                const params={}; u.searchParams.forEach((v,k)=>{(params[k] ||= []).push(v);});
                out.textContent=JSON.stringify({protocol:u.protocol,hostname:u.hostname,port:u.port||'(default)',pathname:u.pathname,query:params,fragment:u.hash||'',origin:u.origin},null,2);
            } catch(e){out.textContent='Invalid URL. Include http:// or https://';}
        }

        const translations = { en: {
                "opt-wb-nuremberg-imt": "Nuremberg IMT trial records",
                "opt-wb-nuremberg-iwt": "Nuremberg follow-up trials (NMT)",
                "opt-wb-nuremberg-loc": "Nuremberg documents (Library of Congress)",
                "opt-wb-ushmm": "USHMM collections",
                "opt-wb-wiener": "Wiener Holocaust Library",
                "opt-wb-bundesarchiv": "German Federal Archives",
                "opt-gov-kremlin": "Kremlin",
                "opt-gov-rus-mod": "Russian Ministry of Defence",
                "opt-gov-ukr-president": "President of Ukraine",
                "opt-gov-ukr-mod": "Ukrainian Ministry of Defence",
                "opt-news-meduza": "Meduza",
                "opt-news-novaya-europe": "Novaya Gazeta Europe",
                "opt-gov-israel": "Government of Israel",
                "opt-news-wafa": "WAFA (Palestinian news agency)",
                "opt-ngo-btselem": "B'Tselem",
                "opt-ngo-yeshdin": "Yesh Din",
                "opt-un-ocha-opt": "UN OCHA occupied Palestinian territory",
                "opt-gov-pchrgaza": "Palestinian Centre for Human Rights",
                "opt-gov-china": "Government of China",
                "opt-news-globaltimes": "Global Times",
                "opt-ngo-china-digital-times": "China Digital Times",
                "opt-media-rfa": "Radio Free Asia",
                "opt-ngo-hrichina": "Human Rights in China",
                "opt-gov-whitehouse": "The White House",
                "opt-gov-congress": "US Congress",
                "opt-gov-supremecourt": "US Supreme Court",
                "opt-ngo-aclu": "ACLU",
                "opt-ngo-brennan": "Brennan Center",
                "opt-think-cato": "Cato Institute",
                "opt-think-marshall": "George C. Marshall Foundation",
                "opt-gov-india": "Government of India",
                "opt-media-article14": "Article 14 (India)",
                "opt-media-altnews": "Alt News",
                "opt-media-thewire": "The Wire (India)",
                "opt-media-bianet": "Bianet (Turkey)",
                "opt-ngo-stockholm-cf": "Stockholm Center for Freedom",
                "opt-wb-factcheck-google": "Google Fact Check Explorer",
                "opt-wb-politifact": "PolitiFact",
                "opt-wb-fullfact": "Full Fact",
                "opt-wb-snopes": "Snopes",
                "opt-wb-factcheckorg": "FactCheck.org",
                "opt-wb-afp-factcheck": "AFP Fact Check",
                "opt-wb-mediawise": "MediaWise",
                "opt-wb-offshoreleaks": "ICIJ Offshore Leaks",
                "opt-wb-opensecrets2": "OpenSecrets",
                "opt-wb-littlesis": "LittleSis",
                "opt-wb-nonprofit": "ProPublica Nonprofit Explorer",
                "opt-wb-aiddata": "AidData",
                "opt-wb-followthemoney": "Follow the Money",
                "opt-wb-investigative-dashboard": "Investigative Dashboard",
                "opt-wb-aleph": "Aleph (OCCRP)",
                "opt-social-fb-marketplace": "Facebook Marketplace",
                "opt-social-reddit-comments": "Reddit comments",
                "opt-social-linkedin-posts": "LinkedIn posts",
                "opt-social-instagram-tags": "Instagram tags",
                "opt-breach-hashesorg": "Hashes.org",
                "opt-breach-crackstation": "CrackStation",
                "opt-recon-serper": "Serper (Google SERP)",
                "opt-tender-ungm": "UNGM (UN procurement)",
                "opt-he-ictrp": "WHO ICTRP trials",
                "opt-he-euctr": "EU Clinical Trials Register",
                "opt-legal-dpma": "DPMA (Germany patents)",
                "opt-legal-jplatpat": "J-PlatPat (Japan)",
                "opt-legal-cipo": "CIPO (Canada)",
                "opt-legal-ukipo": "UK IPO",
                "opt-company-asic": "ASIC (Australia)",
                "opt-company-nz": "NZ Companies Office",
                "opt-company-cipc": "CIPC (South Africa)",
                "opt-company-mca": "MCA (India)",
                "opt-company-acra": "ACRA (Singapore)",
                "opt-company-houjin": "National Tax Agency (Japan)",
                "opt-company-irs990": "IRS 990 / ProPublica nonprofits",
                "opt-env-echa": "ECHA chemicals",
                "opt-env-globalforest": "Global Forest Watch",
                "opt-env-copernicus-ems": "Copernicus EMS",
                "opt-legal-nigeria": "Nigeria (LawPavilion / courts)",
                "opt-legal-ghana": "Ghana Legal",
                "opt-legal-uganda": "ULII (Uganda)",
                "opt-legal-hongkong": "Hong Kong e-Legislation",
                "opt-legal-singapore": "Singapore Law Watch",
                "opt-legal-brazil": "Brazil (STF)",
                "opt-legal-mexico": "Mexico (SCJN)",
                "opt-legal-pakistan": "Pakistan (Supreme Court)",
                "opt-legal-poland": "Poland (NSA)",
                "opt-legal-ireland": "Ireland (Courts)",
                "opt-legal-japan": "Japan (Courts)",
                "opt-legal-korea": "South Korea (Supreme Court)",
                "opt-legal-malaysia": "Malaysia (eJudgment)",
                "opt-legal-philippines": "Philippines (Judiciary)",
                "opt-legal-indonesia": "Indonesia (Mahkamah Agung)",
                "opt-legal-turkey": "Türkiye (Resmî Gazete)",
                "opt-legal-israel": "Israel (Court decisions)",
                "trustCopy": "Copy", "exportCsv": "CSV", "exportJson": "JSON", "outCopied": "Result copied", "trustCopied": "Fingerprint copied",
                "api-opt-serper": "Serper (Google) API", "api-opt-youcom-api": "You.com Search API", "api-opt-kagi-api": "Kagi Search API",
                "opt-file-log-files": "Log files (ext:log)",
                "opt-file-backdoors": "Backdoor & shell indicators",
                "opt-web-open-redirect": "Open redirect parameters",
                "opt-web-struts": "Apache Struts files",
                "opt-api-endpoints-pattern": "API endpoint patterns (v1/v2/rest)",
                "opt-recon-subdomains-pattern": "Subdomains (site:*.domain)",
                "opt-recon-subsubdomains-pattern": "Sub-subdomains (site:*.*.domain)",
                "opt-office-text-files": "Plain text files (ext:txt)",
                "opt-wb-bug-bounty": "Bug bounty programs",
                "opt-wb-responsible-disclosure": "Responsible disclosure",
                "opt-wb-vrp": "Vulnerability reward programs (VRP)",
                "opt-wb-bugcrowd": "Bugcrowd programs",
                "btn-crosscheck": "Check in cases", "btn-claimcheck": "Claim check", "memo-close": "Close",
                "opt-hudoc": "HUDOC (ECtHR)",
                "opt-icc-legal-tools": "ICC Legal Tools",
                "opt-worldlii": "WorldLII",
                "opt-justia": "Justia",
                "opt-cornell-lii": "Cornell LII",
                "opt-find-case-law": "Find Case Law (UK)",
                "opt-kenya-law": "Kenya Law",
                "opt-nzlii": "NZLII (New Zealand)",
                "opt-indian-kanoon": "Indian Kanoon",
                "opt-uk-gazette": "The Gazette (UK)",
                "opt-euipo": "EUIPO trademarks",
                "opt-uspto-tsdr": "USPTO TSDR",
                "opt-wipo-brand": "WIPO Global Brand Database",
                "opt-airwars": "Airwars",
                "opt-geoconfirmed": "GeoConfirmed",
                "opt-citeam": "Conflict Intelligence Team",
                "opt-oryx": "Oryx",
                "opt-warspotting": "Warspotting",
                "opt-gtd": "Global Terrorism Database",
                "opt-deepstate": "DeepState Map (Ukraine)",
                "opt-nasa-worldview": "NASA Worldview",
                "opt-usgs-earthexplorer": "USGS EarthExplorer",
                "opt-hdx": "HDX (humanitarian data)",
                "opt-reliefweb": "ReliefWeb",
                "opt-gdacs": "GDACS disasters",
                "opt-unosat": "UNOSAT",
                "opt-emsc": "EMSC earthquakes",
                "opt-smithsonian-gvp": "Smithsonian Global Volcanism",
                "opt-epa-echo": "EPA ECHO",
                "opt-noaa": "NOAA",
                "opt-usgs-water": "USGS Water Data",
                "opt-ooni": "OONI",
                "opt-ioda": "IODA",
                "opt-cloudflare-radar": "Cloudflare Radar",
                "opt-netblocks": "NetBlocks",
                "opt-ripe-stat": "RIPE Stat",
                "opt-cellmapper": "CellMapper",
                "opt-opencellid": "OpenCellID",
                "opt-antennasearch": "AntennaSearch",
                "opt-hathitrust": "HathiTrust",
                "opt-loc": "Library of Congress",
                "opt-us-archives": "US National Archives Catalog",
                "opt-uk-archives": "UK National Archives",
                "opt-papers-past": "Papers Past",
                "opt-anno": "ANNO (Austrian newspapers)",
                "opt-old-bailey": "Old Bailey Online",
                "opt-rigsarkivet": "Danish National Archives",
                "opt-statstidende": "Danish Official Gazette",
                "opt-elephind": "Elephind",
                "opt-yad-vashem": "Yad Vashem",
                "opt-arolsen": "Arolsen Archives",
                "opt-usc-shoah": "USC Shoah Foundation",
                "opt-ehri": "EHRI",
                "opt-pubpeer": "PubPeer",
                "opt-doaj": "DOAJ",
                "opt-scielo": "SciELO",
                "opt-redalyc": "Redalyc",
                "opt-persee": "Persée",
                "opt-cairn": "Cairn.info",
                "opt-openaire": "OpenAIRE",
                "opt-opencitations": "OpenCitations",
                "opt-muckrock": "MuckRock",
                "opt-documentcloud": "DocumentCloud",
                "opt-nsarchive": "National Security Archive",
                "opt-c4ads": "C4ADS",
                "opt-conflict-armament": "Conflict Armament Research",
                "opt-tokyo-mou": "Tokyo MoU",
                "opt-itu-mars": "ITU MARS (maritime mobile)",
                "opt-aviation-herald": "Aviation Herald",
                "opt-airfleets": "Airfleets",
                "opt-unlocode": "UN/LOCODE port codes",
                "opt-openfda": "openFDA",
                "opt-rxnav": "RxNav",
                "opt-mhra": "MHRA",
                "opt-health-canada": "Health Canada",
                "opt-panoramax": "Panoramax",
                "opt-mapwarper": "MapWarper",
                "opt-old-maps-online": "Old Maps Online",
                "opt-david-rumsey": "David Rumsey Map Collection",
                "opt-openaerialmap": "OpenAerialMap",
                "opt-what3words": "What3Words",
                "opt-saucenao": "SauceNAO",
                "opt-lenso": "Lenso.ai",
                "opt-weverify": "WeVerify",
                "opt-forensically": "Forensically",
                "opt-metadata2go": "Metadata2Go",
                "opt-walletexplorer": "WalletExplorer",
                "opt-arkham": "Arkham Intelligence",
                "opt-hm-land-registry": "HM Land Registry",
                "opt-tinglysning": "Danish Land Registry",
                "opt-legal-canlii": "Courts (CanLII, Canada)",
                "opt-legal-austlii": "AustLII (Australia)",
                "opt-legal-ecourts-india": "eCourts (India)",
                "opt-legal-saflii": "SAFLII (Southern Africa)",
                "opt-legal-espacenet": "Espacenet (EPO patents)",
                "opt-legal-wipo": "WIPO PATENTSCOPE",
                "opt-legal-lens": "Lens.org (patents & scholarship)",
                "opt-conf-acled": "ACLED armed-conflict data",
                "opt-conf-ucdp": "UCDP conflict events",
                "opt-conf-liveuamap": "Liveuamap",
                "opt-conf-isw": "Institute for the Study of War",
                "opt-env-copernicus": "Copernicus Browser",
                "opt-env-sentinel-hub": "Sentinel Hub",
                "opt-env-nasa-firms": "NASA FIRMS fires",
                "opt-infra-peeringdb": "PeeringDB",
                "opt-infra-ripe-atlas": "RIPE Atlas",
                "opt-infra-submarine-cable": "Submarine Cable Map",
                "opt-infra-openinframap": "OpenInfraMap",
                "opt-ar-trove": "Trove (Australia)",
                "opt-ar-europeana": "Europeana",
                "opt-ar-delpher": "Delpher (Netherlands)",
                "opt-ar-dpla": "DPLA (United States)",
                "opt-wb-ddos": "Distributed Denial of Secrets",
                "opt-wb-cryptome": "Cryptome",
                "opt-wb-wikileaks": "WikiLeaks",
                "opt-wb-freedomhouse": "Freedom House",
                "opt-wb-rsf": "Reporters Without Borders (RSF)",
                "opt-wb-gijn": "GIJN investigation guides",
                "opt-ac-core": "CORE (open research)",
                "opt-ac-dimensions": "Dimensions",
                "opt-phone-fraudrecord": "Fraud Record (phone scams)",
                "opt-geo-geonames": "GeoNames place names",
                "opt-trans-imo": "IMO ship number", "opt-trans-portstate": "Port state control (Paris MoU)", "opt-trans-faa": "FAA aircraft registry", "opt-trans-asn": "Aviation Safety Network",
                "opt-wb-retractionwatch": "Retraction Watch", "opt-ar-chronicling": "Chronicling America (US newspapers)", "opt-ar-gallica": "Gallica (Bibliothèque nationale de France)",
                "opt-legal-bailii": "BAILII (UK judgments)", "opt-legal-recap": "RECAP / CourtListener documents",
                "memo-title": " To-do / notes",
                "memo-btn-tip": "Open the notepad (Ctrl+Alt+N)",
                "memo-pal": "To-do / notes",
                "memo-min": "–",
                "memo-close": "",
                "memo-remove": "Remove item",
                "memo-add": "+ Add",
                "memo-add-ph": "Add an item …",
                "memo-empty": "No items yet.",
                "memo-notes-label": "Notes",
                "memo-notes-ph": "Write your notes …",
                "memo-to-case": " To case",
                "memo-sync-case": "↔ Sync with case notes",
                "memo-clear": " Clear",
                "memo-hint": "Saved locally in the browser. Nothing is sent automatically.",
                "memo-status-idle": "Ready for notes.",
                "memo-empty-send": "Write something first.",
                "memo-no-case": "Create a case first before sending notes to it.",
                "memo-sent": "Sent to the case.",
                "memo-synced": "Synced with the case notes.",
                "memo-cleared": "The notepad was cleared.",
                "memo-drag-tip": "Drag the header to move",
                "cat-gen": "General search",
                "topbar-sessions-tip": " Sessions – save working state, parameters and notes",
                "case-send-last": " Send latest finding to active case", "case-graph": " To graph",
                "case-send": " To case", "case-nothing": "Nothing to send", "case-sent": "Sent to case",
                "cat-cyber": "Cyberspace & attack surface",
                "cat-code": "Code & archives",
                "cat-osint": "Leaked data & OSINT",
                "cat-dns": "DNS, email & network",
                "cat-reg": "Regional",
                "cat-img": "Images & reverse search", "cat-tor": "Tor & darknet", "cat-social": "Profiles & social media", "cat-track": "Transport & live tracking", "cat-threat": "Threat Intel & IP reputation", "cat-tech": "Web tech & surveillance",
                "cat-all": "All / reset",
                "cat-filter-hint": "Click a category to filter – click again to show all.",
                "case-diag-prefix": "Setup: ",
                "gt-map-offline-html": "Offline mode: the map library could not be loaded.<br>The map requires internet – geodata and text results still work.",
                "gt-offline-status": "Offline: the map cannot be shown without internet.",
                "gt-tiles-fallback": "Esri tiles failed – automatically switched to the OpenStreetMap layer.",
                "gt-need-input": "Enter an IP address or domain first.",
                "gt-looking": "Looking up…",
                "gt-done": "Done – IP geolocation is an approximate position, not an exact address.",
                "gt-err": "Error: ",
                "gt-finding-ip": "Finding your public IP…",
                "gt-done-you": "Done – this is the approximate position of your public IP.",
                "gt-batch-need": "Enter at least one IP or domain.",
                "gt-batch-look": "Looking up {n} targets…",
                "gt-batch-done": "{n}/{m} looked up. Results can be exported as CSV/JSON.",
                "gt-no-results": "No results to export.",
                "gt-exported": "Exported {n} rows.",
                "gt-cleared": "Map and results cleared.",
                "gt-map-offline": "The map cannot be shown without internet.",
                "gt-revdns-need": "Enter an IP address.",
                "gt-revdns-looking": "Looking up PTR record…",
                "gt-revdns-none": "No PTR record found for {r}.",
                "gt-net-network": "Network:   ",
                "gt-net-mask": "Subnet mask: ",
                "gt-net-first": "First host: ",
                "gt-net-last": "Last host:  ",
                "gt-net-broadcast": "Broadcast:  ",
                "gt-net-hosts": "Usable hosts: ",
                "gt-net-wildcard": "Wildcard mask: ",
                "gt-dist": "Distance (great-circle):",
                "gt-dist-nm": " nautical miles",
                "gt-compass-e": "E",
                "gt-compass-w": "W",
                "gt-dark": "Dark map layer enabled (Esri Dark Gray).",
                "gt-light": "Light map layer enabled again (Esri World Street Map).",
                "gt-osm": "OpenStreetMap layer enabled (tiles from OSM France).",
                "gt-osm-fallback": "OpenStreetMap tiles failed – automatically switched back to the Esri map.",
                "gt-esri": "Esri World Street Map enabled again.",
                "gt-osm-back": "Light OpenStreetMap layer enabled again.",
                "gt-radius-need": "Fill in a centre (IP, domain or lat,lon).",
                "gt-radius-bad": "Enter a valid radius in km.",
                "gt-radius-looking": "Looking up centre…",
                "gt-center-fail": "Could not determine centre coordinates.",
                "gt-rad-center": "Centre: ",
                "gt-rad-radius": "Radius: ",
                "gt-rad-none": "No stored results yet – look up targets (single or batch), then draw the radius again.",
                "gt-rad-outside": "None of the {n} stored results lie within the radius.",
                "gt-rad-inside": "Within the radius ({n} of {m}):",
                "gt-radius-drawn": "Radius drawn.",
                "gt-route-need": "Look up at least two targets (batch or single) before drawing the route.",
                "gt-route-total": "Total great-circle distance: ",
                "gt-dist-miles": " miles / ",
                "gt-route-drawn": "Route drawn – {n} km in total.",
                "logo-reset-confirm": "Reset everything? All fields, engine selections, history and filters will be cleared.",
                "geo-heading": "IP Geolocation & ASN Map",
                "geo-label": "IP address or domain",
                "geo-placeholder": "8.8.8.8 or example.com",
                "geo-locate": "Locate",
                "geo-help": "Looks up public IP geolocation and ASN information.",
                "geo-map-empty": "Map will appear after lookup",
                "dns-heading": "DNS & RDAP Lookup",
                "dns-label": "Domain or IP address",
                "dns-records": "DNS Records",
                "rdap-button": "WHOIS / RDAP",
                "hash-heading": "Hash Generator",
                "hash-label": "Text to hash",
                "url-heading": "URL Analyzer",
                "url-label": "URL to analyze",
                "analyze-button": "Analyze URL",
                "tgrp-intel": "OSINT lookups",
                "tool-need-input": "Enter a value first.",
                "tool-bad-input": "The input does not look valid for this tool.",
                "tool-loading": "Looking up…",
                "tool-error": "Lookup failed: ",
                "tool-none": "No data found.",
                "ipintel-heading": "IP Intelligence",
                "ipintel-label": "IP address",
                "ipintel-ph": "8.8.8.8",
                "ipintel-btn": "Look up IP",
                "ipintel-hint": "Ports, hostnames, CPEs and known vulnerabilities via Shodan InternetDB plus geo/ASN via ipwho.is – free and key-free.",
                "cve-heading": "CVE Lookup",
                "cve-label": "CVE ID",
                "cve-ph": "CVE-2021-44228",
                "cve-btn": "Look up CVE",
                "cve-hint": "Description, CVSS score, CWE and references from MITRE CVE Services – free and key-free.",
                "ct-heading": "Certificate Transparency",
                "ct-label": "Domain",
                "ct-ph": "example.com",
                "ct-btn": "Find subdomains",
                "ct-hint": "Reads public certificate logs via crt.sh and lists unique subdomains – free and key-free.",
                "ct-count": "Found {n} unique hostnames:",
                "ct-more": "… and {n} more (not shown)", "ct-fallback": "crt.sh did not answer – used Cert Spotter instead.",
                "asn-heading": "ASN & BGP routing",
                "asn-label": "IP address or AS number",
                "asn-ph": "8.8.8.8 or AS15169",
                "asn-btn": "Look up routing",
                "asn-hint": "Announced prefix, ASN, holder and neighbour networks via RIPEstat – free and key-free.",
                "lei-heading": "LEI / company lookup",
                "lei-label": "Company name or LEI",
                "lei-ph": "Apple Inc. or HWUPKR0MPOU8FGXBT394",
                "lei-btn": "Look up company",
                "lei-hint": "Legal entities and LEI codes from GLEIF – status, jurisdiction, address and registration number, free and key-free.",
                "lei-count": "Found {n} LEI records (showing {m}):", "tm-heading": "Global Hack Map – lite", "tm-hint": "Live threat picture from open sources: ransomware claims on the world map, CISA KEV, critical CVEs with EPSS and malicious packages – free and key-free.", "tm-window": "Time window", "tm-window-7": "7 days", "tm-window-30": "30 days", "tm-window-90": "90 days", "tm-run": "Load threat map", "tm-clear": "Clear", "tm-loading": "Fetching threat data…", "tm-done": "Done", "tm-partial": "Could not fetch: ", "tm-partial-hint": "try again or check the CORS proxy.", "tm-ransom": "Ransomware claims", "tm-days": "days", "tm-countries": "countries", "tm-groups": "Groups", "tm-map": "Map", "tm-total": "total", "tm-new": "new", "tm-ransom-use": "ransomware", "tm-cve": "Critical CVEs", "tm-packages": "Malicious packages", "tm-unknown-country": "Unknown", "tm-sector": "Sector", "tm-country-filter": "Country", "tm-all": "All", "tm-latest": "Latest claims", "osv-heading": "Package vulnerabilities (OSV)", "osv-hint": "Look up a package and version in the OSV database (GitHub Advisory, PyPA, RustSec and more) – shows vulnerabilities and fixed versions, free and key-free.", "osv-label": "Package and version", "osv-ph": "npm:lodash@4.17.20 or PyPI:requests@2.31.0", "osv-btn": "Look up package", "osv-more": "… and {n} more (not shown)", "rdap-heading": "RDAP / WHOIS lookup", "rdap-hint": "Fetches registration data for domains and IP addresses via RDAP (the modern WHOIS) – registrar, status, nameservers and dates, free and key-free.", "rdap-label": "Domain or IP address", "rdap-ph": "example.com or 8.8.8.8", "rdap-btn": "Look up",

                "ph-domain-list": "example.com (one domain per line)", 
                "ph-exclude": "e.g. github.com, stackoverflow.com", 
                "ph-exclude-url": "e.g. login, register", 
                "ph-inurl": "e.g. admin, api", 
                "ph-intitle": "e.g. Index of /", 
                "ph-intext": "e.g. documentation", 
                "ph-keywords": "e.g. \"confidential\"", 
                "ph-proxy": "CORS Proxy URL (e.g. https://corsproxy.io/? or leave empty)",
                "api-err-http": "→ HTTP {s} – check API key, rate limit or CORS proxy", "proxy-preview-none": "No proxy – requests are sent directly (CORS may block some APIs)", "proxy-preview-used": "Requests are sent via: {url}",
                "quick-title": "Dork Field & Search", "ph-quick": "Search or build your dork – e.g. type OSINT and press Enter (Google by default)…", "dash-await": "Awaiting search – run a live API search or search with selected engines", "sbx-label": "Sandbox: show URLs and confirm before opening", "sbx-on": "On", "sbx-off": "Off", "sbx-title": "Sandbox preview – nothing opened yet", "sbx-hint": "Review the search URLs below and open them deliberately. Browsers cannot run Google/Bing pages isolated – so Sandbox requires your confirmation before anything opens.", "sbx-open": "Open now", "sbx-open-all": "Open all", "sbx-copy": "Copy all links", "sbx-copied": "Copied!", "sbx-close": "Close", "sbx-status": "Sandbox: {n} URLs ready – confirm in the preview window", "dash-runs": "Runs", "dash-results": "Results", "dash-last": "Latest run", "dash-engines": "Search engines", "dash-engines-used": "Engines used",

                "tab-gen": "Dork Generator", "ui-mode-basic": "Basic", "ui-mode-adv": "Advanced", "ui-mode-title": "Switch between Basic and Advanced view", "basic-banner-title": "Basic view", "basic-banner-body": "Shows only the core flow: search, pick presets/engines, generate and save to case. Switch to Advanced for all tools.",
                "tab-ai": "AI Agent","tab-bc-net": "Network & domain","tab-bc-img": "Images & metadata","tab-bc-id": "Identity & batch", "tab-api": "API & Proxy Setup", "tab-dash": "Live Dashboard",    "ov-ai-btn": "See changelog →", "changelog-title": " Changelog", "changelog-sub": "What is new in Hugin – newest version first.", "anon-track-title": "Who logs and tracks you when you search?", "anon-track-isp": "Your internet provider", "anon-track-isp-desc": "can see and log that your IP visits the search services (traffic and DNS lookups)", "anon-track-browser": "Your browser", "anon-track-browser-desc": "sends cookies and a fingerprint to the services – they can link your searches across visits", "anon-track-vpn": "VPN/proxy provider", "anon-track-vpn-desc": "sees your real IP and can log it – check the provider’s no-log policy", "anon-track-engines": "Selected services ({n})", "anon-track-low": "low tracking", "anon-track-mid": "medium tracking", "anon-track-high": "high tracking", "anon-track-nosel": "No engines selected yet – pick engines to see their tracking level.", "anon-track-unknown": "unknown", "anon-title": " Anonymity before searching", "anon-sub": "Searches are sent straight from your browser – the selected services see your IP and your query and can log them. Check your status here before you search.", "anon-check-btn": "Check my status now", "anon-tor-link": "Get Tor Browser ↗", "anon-checking": "Checking your connection…", "anon-err": "Could not retrieve your status – check your internet connection.", "anon-ip": "Your IP", "anon-loc": "Location", "anon-isp": "Provider", "anon-proxy": "Anonymity", "anon-proxy-yes": "VPN/proxy detected: YES", "anon-proxy-no": "VPN/proxy detected: no – services see your real IP", "anon-proxy-unknown": "VPN/proxy: unknown (detection unavailable)", "anon-hint-vpn": "A VPN/proxy was detected – services see the proxy’s IP, not your own. Note: VPN logs may still exist at the provider.", "anon-hint-direct": "No VPN/proxy detected – services see your real IP and provider. Use a system-level VPN or Tor Browser for anonymity.", "anon-badge-vpn": "VPN ", "anon-badge-direct": "Direct IP", "anon-badge-unknown": "?", "anon-note": "Logged connection: your search was sent to {eng} from your IP {ip} ({loc} · {isp}) – each service can log your IP and your query.", "anon-note-nostatus": "Your search was sent to {eng} – each service can log your IP and your query. Check your status in the Anonymity panel above.", "anon-mode-lbl": " Anonymous mode", "anon-searx-lbl": "Search via SearX instance:", "anon-searx-off": "No, direct (tracking-free engines only)", "anon-mode-warn": " Anonymous mode: no VPN/proxy detected – services still see your real IP. Use Tor Browser or a VPN for full anonymity.", "anon-mode-on": " Anonymous mode on – tracking-free engines only", "anon-mode-off": "Anonymous mode off – all engines are back", "anon-mode-none": " Anonymous mode: pick a tracking-free engine (e.g. DuckDuckGo) or a SearX instance", "anon-mode-desc": "Anonymous mode only allows tracking-free engines (DuckDuckGo, Brave, Startpage etc.). If you pick a SearX instance, the search goes through the instance, so the engine sees its IP, not yours. Full anonymity still requires Tor Browser or a system-level VPN.", "anon-note-sbx": "Sandbox: nothing has been sent yet – the URLs only open once you confirm them.", "tab-changelog": " Changelog",    "tab-tools": "Quick Tools", "tab-update": "Updates","tab-doc": " Documentation", "doc-title": "Hugin Documentation", "doc-guide": "Server setup", "doc-guide-file": "Quickguide file", "doc-guide-title": "Open server setup / quick guide", "doc-guide-open-title": "Open the quick guide file directly", "doc-sub": "All features and parameters – click a category on the left to see every parameter with an explanation. The search box filters the shown category.", "doc-search-ph": "Search parameters…",  "upd-title": " Updates & Health Check", "upd-hint": "Automatically checks whether libraries, map tiles, geolocation services and API endpoints are up and up to date. The check runs automatically at every app startup; press Run check now for a manual check.", "upd-run": "Run check now", "upd-checking": "Checking…", "i18n-name": "Language data (6 languages)", "i18n-ok": "OK – all dictionaries complete", "i18n-bad": " Missing or empty values", "i18n-detail": "{n} dictionaries · {k} keys",
                "anon-fix-title": "What can you do to prevent it?",
                "anon-fix-isp": "→ Use a VPN or Tor Browser and enable DNS-over-HTTPS (DoH) in your browser – then your provider cannot see what you look up.",
                "anon-fix-browser": "→ Block third-party cookies, search in a private window and do not stay logged into Google/Microsoft profiles while searching.",
                "anon-fix-vpn": "→ Choose a no-logs VPN with a kill switch and an independent audit report.",
                "anon-fix-low": "Green engines (low tracking) track the least – a good default.",
                "anon-fix-mid": "Yellow engines often require an account: use a throw-away e-mail and VPN, and avoid your primary profile.",
                "anon-fix-high": "Red engines log and profile you: use VPN/Tor, stay logged out – or pick Startpage/SearXNG instead.",
                "anon-fix-box-title": "Do it now",
                "anon-fix-box": "Pick green engines · Block third-party cookies in your browser · Enable DNS-over-HTTPS · Use VPN or Tor Browser for sensitive queries · Enable Sandbox so nothing opens without your confirmation",
                "search-type": "Search Mode", "mode-single": "Single Search", "mode-batch": "Batch Search", "target-params": "Target Parameters",
                "lbl-domain": "Domain (site:)", "ph-domain": "e.g. example.com", "lbl-domain-list": "Domain List",
                "lbl-exclude": "Exclude Domain (-site:)", "lbl-exclude-url": "Exclude in URL (-inurl:)",
                "presets-cat": "Category Presets", "opt-select-preset": "Select category preset...","opt-chrono-sun": "Sun position & shadows", "opt-chrono-weather": "Weather archives", "opt-chrono-tide": "Tide tables", "opt-chrono-moon": "Moon phases", "opt-chrono-exif": "EXIF GPS coordinates", "opt-chrono-c2pa": "C2PA / Content Credentials", "opt-chrono-suncalc": "SunCalc calculations", "opt-chrono-verify": "Bellingcat verification", "opt-sanc-ofac": "OFAC SDN lists", "opt-sanc-opensanctions": "OpenSanctions", "opt-sanc-offshore": "Offshore Leaks", "opt-sanc-pep": "PEP / politically exposed", "opt-sanc-beneficial": "Beneficial owners", "opt-sanc-shell": "Shell companies", "opt-sanc-edgar": "SEC EDGAR 10-K", "opt-tender-ted": "TED (EU tenders)", "opt-tender-udbud": "Udbud.dk", "opt-tender-sam": "SAM.gov", "opt-tender-contract": "Contract awards", "opt-tender-rfp": "Requests for proposal", "opt-tender-award": "Award notices", "opt-meta-pdf": "PDF metadata", "opt-meta-xmp": "XMP metadata", "opt-meta-gps": "GPS in documents", "opt-meta-camera": "Camera & descriptions", "opt-meta-exif": "EXIF in JSON", "opt-meta-c2pa": "Content Credentials (C2PA)", 
                "lbl-preset-add": "Add to current dork (combine presets)", "btn-preset-reset": "Reset all presets",
                "grp-cloud": "Cloud & DevOps", "grp-api": "API & Endpoints", "grp-secrets": "Secrets & Credentials", "grp-db": "Database & CMS", "grp-cicd": "CI/CD & Source Control", "grp-login": "Login & Administration", "grp-files": "Exposed Files & Backups", "grp-office": "Office & Documents", "grp-iot": "IoT & Cameras / Devices", "grp-recon": "Recon & Threat Intelligence",
                "grp-social": "Social media & profiles", "grp-mail": "E-mail & identities", "grp-geo": "Geodata & maps", "grp-finance": "Finance & documents", "grp-edu": "Education & academic", "grp-media": "Media, music & video", "grp-mil": "Military & Geopolitics", "grp-transport": "Transport & Ships/Aviation", "grp-plate": "License plates & vehicles", "sub-plate-country": "Country lookups", "opt-plate-uk": "UK DVLA vehicle lookup", "opt-plate-us": "US DMV / DPPA lookup", "opt-plate-de": "German Zentralruf lookup", "opt-plate-es": "Spanish DGT lookup", "opt-plate-cn": "Chinese 交管12123 lookup", "opt-plate-ru": "Russian ГИБДД / Госуслуги lookup", "opt-plate-format": "International plate formats", "opt-plate-codes": "Country codes on plates", "opt-plate-bellingcat": "Bellingcat plate maps", "opt-plate-dk": "Danish plate lookup", "opt-plate-eucaris": "EUCARIS / EU registers", "opt-plate-decoder": "Plate decoder APIs", "opt-plate-diplomatic": "Diplomatic & special plates", "opt-plate-gallery": "Plate galleries & photos", "grp-crypto": "Crypto & Blockchain", "grp-dark": "Darknet & Leak Forums", "grp-webcams": "Webcams & surveillance", "grp-persons": "People & background", "grp-phone": "Phone & numbers", "grp-property": "Property & deeds", "grp-datasets": "Public datasets", "grp-infra": "Environment & infrastructure", "grp-academic": "Research & science", "grp-religion": "Religion & organisations", "grp-health": "Health data", "grp-archives": "Archives & Usenet", "opt-wc-index": "Open webcam directories", "opt-wc-live": "Live view panels", "opt-wc-ipcam": "IP camera panels", "opt-wc-netcam": "Axis/Netcam viewers", "opt-per-cv": "CVs (PDF)", "opt-per-resume": "Resume files (PDF)", "opt-per-faculty": "Faculty CVs", "opt-per-court": "Court records", "opt-per-dir": "Employee lists (Excel)", "opt-ph-xlsx": "Phone lists (Excel)", "opt-ph-sms": "SMS gateways", "opt-ph-ivr": "IVR/phone systems", "opt-ph-dir": "Online phone directories", "opt-ph-fax": "Fax numbers in PDFs", "opt-prop-assess": "Property assessments", "opt-prop-deed": "Property deeds (PDF)", "opt-prop-plan": "Site plans", "opt-prop-reg": "Land registries", "opt-prop-sale": "Real estate listings (PDF)", "opt-ds-census": "Census data (CSV)", "opt-ds-budget": "Public budgets", "opt-ds-tender": "Tender documents", "opt-ds-stats": "Statistics files (CSV)", "opt-inf-eia": "Environmental impact assessments", "opt-inf-permit": "Building permits", "opt-inf-scada": "SCADA panels", "opt-inf-water": "Wastewater reports", "opt-ac-paper": "Research articles", "opt-ac-preprint": "Preprints", "opt-ac-dataset": "Research datasets (CSV)", "opt-ac-poster": "Conference posters", "opt-rl-member": "Membership lists (Excel)", "opt-rl-news": "Parish newsletters", "opt-rl-register": "Parish registers", "opt-rl-foundation": "Foundation documents", "opt-ds-datagouv": "data.gouv.fr (France)", "opt-ds-commoncrawl": "Common Crawl index", "opt-ds-wayback-cdx": "Wayback CDX search", "opt-ds-wikidata-sparql": "Wikidata SPARQL", "opt-ds-dbpedia": "DBpedia", "opt-ar-archive-advanced": "Internet Archive – advanced search", "opt-ar-commoncrawl-index": "Common Crawl index search", "opt-ar-wayback-cdx": "Wayback CDX API", "opt-legal-curia": "Curia (EU Court of Justice)", "opt-legal-companieshouse-uk": "Companies House (UK)", "opt-legal-opencorporates-search": "OpenCorporates search (companies)", "opt-he-europepmc": "Europe PMC", "opt-he-semanticscholar-api": "Semantic Scholar API", "opt-he-clinicaltrials-api": "ClinicalTrials.gov API", "opt-vuln-nvd-search": "NVD search (NIST)", "opt-vuln-cisa-kev": "CISA KEV catalog", "opt-vuln-gh-advisory": "GitHub Advisory Database", "opt-sanc-ofac-search": "OFAC sanctions search (SDN)", "opt-sanc-eu-consolidated": "EU Consolidated sanctions", "opt-sanc-gleif-lei": "GLEIF LEI lookup", "opt-ac-europepmc-api": "Europe PMC API (EBI)", "opt-ac-openalex-api": "OpenAlex API", "opt-ac-crossref-api": "Crossref API (DOI)", "opt-rl-synagogue": "Synagogue memberships", "opt-rl-mosque": "Mosque/center directories", "opt-rl-temple-roster": "Temple/sangha rosters", "opt-rl-worship-songs": "Worship song collections", "opt-wb-bellingcat": "Bellingcat investigations", "opt-wb-propublica": "ProPublica articles", "opt-wb-accessnow": "Access Now guides", "opt-wb-cpj": "CPJ press freedom", "opt-ecom-squareup": "Square checkouts", "opt-ecom-woocommerce-json": "WooCommerce orders (API)", "opt-ecom-prestashop-orders": "PrestaShop orders", "opt-ecom-bigcommerce": "BigCommerce stores", "opt-office-meeting-minutes": "Meeting minutes", "opt-office-contracts": "Contracts & agreements", "opt-office-presentations": "Presentations (PPTX)", "opt-office-spreadsheets": "Spreadsheets (XLSX)", "opt-fin-balance": "Balance sheets (PDF)", "opt-fin-audit-reports": "Audit reports", "opt-fin-loan": "Loan agreements", "opt-fin-insurance": "Insurance policies", "opt-wc-port": "Port webcams", "opt-wc-beach": "Beach webcams", "opt-wc-mountain": "Mountain webcams", "opt-wc-street": "Street webcams", "opt-ph-validator": "Phone validation", "opt-ph-opencnam": "OpenCNAM lookup", "opt-ph-callername": "CallerName lookup", "opt-ph-lookout": "Phone lists (PDF)", "opt-chrono-moon-illumination": "Moon illumination", "opt-chrono-stars": "Star charts", "opt-chrono-solar-eclipse": "Solar eclipses", "opt-chrono-geolocation-exif": "EXIF GPS coordinates", "opt-tender-usa-spending": "USAspending.gov", "opt-tender-eu-opendata": "EU Open Data (tenders)", "opt-tender-govuk-contracts": "UK Contracts Finder", "opt-tender-aus-tenders": "AusTender (AU)", "opt-edu-conference-proceedings": "Conference proceedings", "opt-edu-course-materials": "Course materials", "opt-edu-lecture-notes": "Lecture notes", "opt-edu-thesis-index": "Dissertations", "opt-mil-janes": "Jane's (defence)", "opt-mil-nato-standard": "NATO STANAG documents", "opt-mil-satellite-imagery": "Satellite imagery analysis", "opt-mil-logistics": "Military logistics", "opt-ds-data-gov-uk": "data.gov.uk", "opt-ds-census-us": "US Census Bureau", "opt-ds-worldbank-data": "World Bank DataBank", "opt-ds-owid": "Our World in Data", "opt-inf-seismic": "Seismic stations", "opt-inf-weather-stations": "Weather stations (CSV)", "opt-inf-river-gauges": "River gauges", "opt-inf-ocean-buoys": "Ocean buoys", "opt-he-medline": "MEDLINE (NLM)", "opt-he-ema-eudra": "EMA / Eudra medicines", "opt-he-healthdata-gov": "HealthData.gov", "opt-he-ecdc": "ECDC outbreaks", "opt-cloud-aliyun-oss": "Alibaba Cloud OSS", "opt-cloud-oracle": "Oracle Cloud (OCI)", "opt-api-swagger-editor": "Swagger Editor", "opt-api-openapi-ui": "OpenAPI / ReDoc UI", "opt-sec-google-api": "Google API keys", "opt-sec-aws-session": "AWS session tokens", "opt-db-oracle-listener": "Oracle Listener", "opt-db-wp-rest": "WordPress REST user list", "opt-ecom-paypal": "PayPal checkout", "opt-ecom-stripe-checkout": "Stripe Checkout", "opt-cicd-gitlab-runner": "GitLab Runners", "opt-cicd-codebuild": "AWS CodeBuild", "opt-login-ipmi-supermicro": "Supermicro IPMI", "opt-login-ssh-banner": "SSH banners", "opt-files-tarbak": "Tar backups", "opt-files-gitconfig-export": ".git/config (remote)", "opt-office-excel-formulas": "Excel formulas", "opt-office-csv-invoices": "CSV invoices", "opt-rec-censys-hosts": "Censys hosts", "opt-rec-shodan-ssl": "Shodan SSL certificates", "opt-iot-chromecast": "Chromecast devices", "opt-iot-tesla": "Tesla vehicles", "opt-soc-discord-profiles": "Discord profiles", "opt-soc-steam-profiles": "Steam profiles", "opt-mail-proton": "Proton addresses", "opt-mail-disposable": "Disposable mail services", "opt-geo-openstreetmap-notes": "OSM notes", "opt-geo-google-mymaps": "Google My Maps", "opt-fin-annualreports": "Annual reports", "opt-fin-prospectus": "Prospectuses", "opt-edu-syllabus": "Course syllabi", "opt-edu-repository": "University repositories", "opt-med-iptv-playlists": "IPTV playlists (.m3u)", "opt-med-podcasts": "Podcasts (MP3)", "opt-mil-uas": "UAS documents", "opt-mil-bases-overseas": "Overseas bases", "opt-trans-lighthouses": "Lighthouses & lights", "opt-trans-railway": "Railway stations", "opt-plate-se": "Sweden (Transport Agency)", "opt-plate-nl": "Netherlands (RDW)", "opt-crypto-ton": "TON blockchain", "opt-crypto-tron": "Tron blockchain", "opt-dark-dread": "Dread forums (onion)", "opt-dark-hud": "Onion mirrors (dark.fail)", "opt-wb-icj": "ICIJ projects", "opt-wb-occrp": "OCCRP investigations", "opt-wc-weather": "Weather webcams", "opt-wc-traffic": "Traffic cameras", "opt-per-linkedin-people": "LinkedIn profiles", "opt-per-whitepages-reverse": "Reverse phone lookup", "opt-ph-whatsapp-check": "WhatsApp numbers (wa.me)", "opt-ph-skype": "Skype profiles", "opt-prop-redfin": "Redfin (USA)", "opt-prop-seeking-alpha": "Seeking Alpha properties", "opt-ds-worldbank": "World Bank Open Data", "opt-ds-opendata-dk": "Open Data DK", "opt-inf-waterquality": "Water quality (CSV)", "opt-inf-emissions": "Emissions inventories", "opt-ac-patents-scholar": "Google Scholar patents", "opt-ac-doi-missing": "DOI articles (PDF)", "opt-rl-churchregisters": "Church register archives", "opt-rl-charity": "Charity annual reports", "opt-he-cdc": "CDC data", "opt-he-who": "WHO outbreak reports", "opt-ar-internetarchive-books": "Internet Archive books", "opt-ar-newspapers": "Historic newspapers", "opt-vuln-cve-search": "CVE lookup (cve.org)", "opt-vuln-nvd": "NVD vulnerabilities", "opt-code-gitlab-raw": "GitLab raw files", "opt-code-sourcehut": "SourceHut code", "opt-paste-ideone": "Ideone pastes", "opt-paste-tryitonline": "Try It Online pastes", "opt-dns-bgp-tools": "BGP.tools", "opt-dns-whois-rdap": "WHOIS / RDAP lookups", "opt-legal-courtlistener2": "CourtListener opinions", "opt-legal-fca": "FCA register (UK)", "opt-chat-discord-servers": "Discord server lists", "opt-chat-mumble": "Mumble servers", "opt-chrono-moonphase": "Moon phase calculator", "opt-chrono-shadow-analysis": "Shadow analysis (PDF)", "opt-sanc-un-sc": "UN Security Council sanctions", "opt-sanc-fincen": "FinCEN advisories", "opt-tender-contracts-finder": "Contract award notices", "opt-tender-bidnet": "BidNet (USA)", "opt-meta-jpeg-comment": "JPEG comments", "opt-meta-png-text": "PNG text chunks", "opt-he-trial": "Clinical trials", "opt-he-dicom": "DICOM images", "opt-he-protocol": "Treatment protocols", "opt-he-animal": "Animal study reports", "opt-ar-listserv": "LISTSERV archives", "opt-ar-usenet": "Usenet archives", "opt-ar-ftp": "Open FTP indexes", "opt-ar-gopher": "Gopher/text archives", "opt-soc-li": "LinkedIn profiles", "opt-soc-fb": "Facebook profiles", "opt-soc-x": "X (Twitter) posts", "opt-soc-ig": "Instagram posts", "opt-soc-forum": "Forum threads", "opt-mail-csv": "E-mail lists in CSV files (@gmail)", "opt-mail-vcf": "vCard contacts (.vcf)", "opt-mail-eml": "E-mail archives (.eml)", "opt-mail-xlsx": "Address lists in Excel (any domain)", "opt-geo-kml": "Google Earth files (KML)", "opt-geo-kmz": "Packaged KML archives", "opt-geo-gpx": "GPS routes and tracks", "opt-geo-geojson": "Map data in GeoJSON", "opt-fin-invoice": "Invoices (PDF)", "opt-fin-salary": "Payroll and budget sheets", "opt-fin-bank": "Account statements (PDF)", "opt-fin-cv": "CVs for finance roles (CFO / accountant)", "opt-edu-site": "University documents (.edu)", "opt-edu-theses": "Theses and dissertations", "opt-edu-lecture": "Lecture slides", "opt-edu-pipermail": "Public mailing lists", "opt-med-music": "Freely available music (MP3)", "opt-med-index": "Open directories – movies (mp4 in body)", "opt-med-sub": "Subtitles (SRT/VTT)", "opt-med-torrent": "Torrent sites and files", "net-title": " IP & Network – quick pivot", "net-hint": "Enter a domain or an IP and click an action – the query is built automatically and runs in the selected provider.", "net-ph": "example.com or 8.8.8.8", "net-crtsh": "crt.sh subdomains", "net-shodan": "Shodan host", "net-censys": "Censys host", "net-wayback": "Wayback", "net-geo": " Geo lookup", "net-revdns": "Reverse DNS", "net-no-input": "Enter a domain or an IP.", "net-allfree": " Run all free", "net-rdap": " RDAP/WHOIS", "net-cidr": " CIDR expansion", "net-hist": "Recent:", "net-hist-clear": "Clear history", "net-cidr-err": "Invalid CIDR – use /24 to /32 (e.g. 192.168.1.0/24).", "net-cidr-hint": "Click an IP to put it in the field above.", "tab-om": "ℹ About", "tab-foldall": " Close/Open all", "tab-foldall-tip": "Opens or closes every category – your values and entries are kept.",
                "tab-foldall-close": "Closes all open sections – your values and entries are kept.", "om-sub": "Your local, 100% client-side dork generator – everything happens in your browser.", "om-stats": " App in numbers", "om-donut": " App content", "om-s-engines": "Search engines", "om-s-presets": "Presets", "om-s-cats": "Preset categories", "om-s-langs": "Languages", "om-s-api": "API providers", "om-s-mods": "Panels & modules", "om-s-tools": "Tool actions", 
            "footer-om": "Documentation",
            "dash-imp-title": " Import & Comparison",
            "dash-imp-hint": "Export your dashboard as JSON and import one or more files here – then you can compare the current session with previous datasets (searches, results, engine usage).",
            "dash-imp-export": " Export dashboard (JSON)",
            "dash-imp-import": " Import for comparison",
            "dash-cmp-select-ph": "Select dataset…",
            "dash-cmp-btn": " Compare",
            "dash-cmp-clear": " Clear",
            "dash-cmp-empty": "Import a dashboard JSON first (e.g. a previous export) and the comparison will appear here.",
            "cmp-invalid": "The file does not contain valid dashboard data.",
            "cmp-current": "Current",
            "cmp-delta": "Change",
            "cmp-searches": "Searches (count)",
            "cmp-results": "Results (total)",
            "cmp-engines": "Unique engines",
            "cmp-top": "Top engine",
            "cmp-period": "Time range",
            "wb-ok-proxy": "OK via proxy",
            "wb-reach": " Reachable (CDX sends no CORS headers - full status requires the proxy field in the API tab)",
            "api-reach": " Reachable (the API sends no CORS headers - status can only be read via the proxy field in the API tab)",
            "opt-env": "Hidden .env / Configs", "opt-rl-vatican": "Vatican Archive (ASV)", "opt-rl-missionary": "Missionary archives", "opt-fin-swift": "SWIFT MT103", "opt-fin-audit": "Audit reports", "opt-edu-transcripts": "Transcripts (PDF)", "opt-edu-diplomas": "Diplomas (PDF)", "opt-edu-student-records": "Student records (xlsx)", "opt-ac-openalex": "OpenAlex", "opt-ac-zenodo": "Zenodo", "opt-ac-osf": "OSF", "opt-ac-biorxiv": "bioRxiv", "opt-ac-figshare": "Figshare", "opt-he-ema": "EMA", "opt-he-dailymed": "DailyMed", "opt-ds-uk": "data.gov.uk", "opt-ds-fr": "data.gouv.fr", "opt-ds-de": "GovData.de", "opt-tender-uk": "UK Contracts Finder", "opt-tender-canada": "Canada Buyandsell", "opt-sanc-uk-ofsi": "OFSI Consolidated List (UK)", "opt-sanc-swiss": "SECO Sanctions (CH)", "opt-legal-sweden": "Bolagsverket (SE)", "opt-legal-finland": "PRH (FI)", "opt-legal-france": "Infogreffe (FR)", "opt-legal-spain": "Registradores (ES)", "opt-sec-groq": "Groq API keys", "opt-sec-openrouter": "OpenRouter keys", "opt-sec-replicate": "Replicate tokens", "opt-sec-perplexity": "Perplexity keys", "opt-sec-ed25519": "SSH keys: id_ed25519", "opt-per-spokeo": "Spokeo", "opt-per-fastpeoplesearch": "FastPeopleSearch", "opt-per-radaris": "Radaris", "opt-prop-realtor": "Realtor.com", "opt-prop-trulia": "Trulia", "opt-chat-zulip": "Zulip", "opt-chat-guilded": "Guilded", "opt-meta-docx-props": "Office document properties", "opt-meta-pdf-attach": "PDF attachments", "opt-inf-oilgas": "Oil and gas permits", "opt-inf-mining": "Mining permits", "opt-wb-hushline": "Hushline", "opt-legal-secedgar": "SEC EDGAR", "opt-legal-bronnoysund": "Brønnøysundregistrene", "opt-legal-kvk": "KVK (Netherlands)", "opt-legal-handelsregister": "Handelsregister (Germany)", "opt-legal-icij": "ICIJ Offshore Leaks", "opt-legal-openownership": "OpenOwnership", "opt-legal-opensecrets": "OpenSecrets", "opt-legal-littlesis": "LittleSis", "opt-legal-propublica": "ProPublica Nonprofit Explorer", "opt-legal-unicourt": "UniCourt", "opt-legal-uspto": "USPTO Patents", "opt-rec-fofa": "FOFA", "opt-rec-zoomeye": "ZoomEye", "opt-rec-greynoise": "GreyNoise", "opt-rec-abuseipdb": "AbuseIPDB", "opt-rec-netlas": "Netlas", "opt-rec-anyrun": "ANY.RUN", "opt-rec-hybridanalysis": "Hybrid Analysis", "opt-code-publicwww": "PublicWWW", "opt-paste-privatebin": "PrivateBin", "opt-paste-termbin": "Termbin", "opt-arch-archiveph": "archive.ph", "opt-arch-memento": "Memento Time Travel", "opt-meta-tineye": "TinEye", "opt-meta-fotoforensics": "FotoForensics", "opt-meta-invid": "InVID", "opt-meta-pimeyes": "PimEyes", "opt-per-gravatar": "Gravatar", "opt-per-maigret": "Maigret", "opt-per-phoneinfoga": "PhoneInfoga", "opt-soc-tumblr": "Tumblr", "opt-soc-flickr": "Flickr", "opt-soc-strava": "Strava", "opt-soc-crunchbase": "Crunchbase", "opt-soc-hackerone": "HackerOne", "opt-trans-flightaware": "FlightAware", "opt-trans-equasis": "Equasis", "opt-prop-uklandregistry": "UK Land Registry", "opt-gitcredentials": "Git Credentials (.git-credentials)", "opt-dockerconfig": "Docker config.json (auths)", "opt-pypirc": ".pypirc (PyPI token)", "opt-supabase": "Supabase service_role", "opt-vaulttoken": "HashiCorp Vault token (hvs.)", "opt-datadog": "Datadog API key", "opt-vercel": "Vercel project (.vercel)", "opt-netlify": "Netlify auth token", "opt-appsettings": "appsettings.json (ConnectionStrings)", "opt-wasabi": "Wasabi Object Storage", "opt-scaleway": "Scaleway Object Storage", "opt-linode": "Linode Object Storage", "opt-sqlite": "SQLite database", "opt-mdb": "Access database (.mdb)", "opt-msg": "Outlook mail (.msg)", "opt-olm": "Outlook archive (.olm)", "opt-parquet": "Parquet dataset", "opt-pptx": "PowerPoint (.pptx)", "opt-odt": "OpenDocument (.odt)", "opt-epub": "E-book (.epub)", "opt-minio": "MinIO console", "opt-truenas": "TrueNAS", "opt-opnsense": "OPNsense", "opt-fortigate": "FortiGate", "opt-mikrotik": "MikroTik", "opt-webmin": "Webmin", "opt-ilo": "HPE iLO", "opt-idrac": "Dell iDRAC", "opt-nextcloud": "Nextcloud", "opt-mattermost": "Mattermost", "opt-rocketchat": "Rocket.Chat", "opt-zammad": "Zammad", "opt-odoo": "Odoo", "opt-prestashop": "PrestaShop", "opt-wazuh": "Wazuh", "opt-prometheus": "Prometheus", "opt-n8n": "n8n", "opt-modbus": "Modbus", "opt-s7": "Siemens S7", "opt-bacnet": "BACnet", "opt-nostr": "Nostr (npub1)", "opt-keybase": "Keybase", "opt-substack": "Substack", "opt-medium": "Medium", "opt-hackernews": "Hacker News", "opt-stackoverflow": "Stack Overflow users", "opt-git": "Public .git Directory", "opt-s3": "AWS S3 Buckets", "opt-k8s": "Kubernetes / Docker Secrets", "opt-tfstate": "Terraform State (.tfstate)", "opt-dockercompose": "Docker Compose (.yml)", "opt-dsstore": ".DS_Store directories", "opt-jenkinsdash": "Jenkins dashboards", "opt-graphiql": "GraphiQL consoles", "opt-apidocs": "Open API docs", "opt-awskeys": "AWS keys in plaintext", "opt-slacktok": "Slack tokens (xoxb-)", "opt-sshkey": "OpenSSH private keys", "opt-adminpanel": "Admin panels", "opt-bakfiles": ".bak backup files", "opt-dirlisting": "Directory listings (\"parent directory\")", "opt-accesslog": "Web server access.log", "opt-errorlog": "Web server error.log", "opt-robotstxt": "robots.txt (disclosed paths)", "opt-sitemapxml": "sitemap.xml", "opt-securitytxt": "security.txt / .well-known", "opt-installphp": "Exposed install/setup files", "opt-wpuploads": "WordPress wp-content/uploads", "opt-htaccess": "Exposed .htaccess files", "opt-usersql": "User/SQL dumps (users.sql)", "opt-usercsv": "CSV with usernames/emails", "opt-mil-doc": "Military .mil documents", "opt-mil-kml": "Bases in KML/KMZ layers", "opt-mil-drone": "Drone/UAV specifications", "opt-mil-crisis": "Crisis management plans", "opt-mil-bio": "Officer biographies (.mil)", "opt-mil-proc": "Defence procurement / tenders", "opt-ais": "AIS vessel data", "opt-shipdocs": "Ship registrations", "opt-flightplans": "Flight plans & NOTAM", "opt-cargomanifest": "Cargo manifests", "opt-livetracking": "Live tracking panels", "opt-portdocs": "Port & cargo documents", "opt-seedphrase": "Seed phrases in plaintext", "opt-walletdat": "wallet.dat files", "opt-exchkeys": "Exchange API keys", "opt-ledgerbackup": "Ledger backups", "opt-ethkeys": "Ethereum private keys", "opt-miningconf": "Mining configs", "opt-dbdump": "Leaked database dumps", "opt-combolist": "Combo lists", "opt-credsdump": "Credential dumps", "opt-breachforum": "Breach forum threads", "opt-pastemirror": "Paste mirrors", "opt-onionmirror": "Onion mirrors", "opt-azureblob": "Azure Blob Storage", "opt-gcsbucket": "Google Cloud Storage", "opt-k8sdash": "Kubernetes Dashboard", "opt-firebase": "Firebase configurations", "opt-clientsecret": "OAuth client secrets", "opt-elastic": "Elasticsearch clusters", "opt-solradmin": "Solr admin", "opt-circleci": "CircleCI configs", "opt-teamcity": "TeamCity logins", "opt-pfsense": "pfSense firewalls", "opt-esxi": "VMware ESXi", "opt-rdpweb": "RDP Web (remote desktop)", "opt-tomcatmgr": "Tomcat Manager", "opt-bashhistory": "Bash histories", "opt-mboxdump": "Mail archives (.mbox)", "opt-netdiagram": "Network diagrams", "opt-ptreport": "Penetration test reports", "opt-orgchart": "Organizational charts", "sub-img": "Images & RAW formats", "opt-img-jpg": "JPG (.jpg / .jpeg)", "opt-img-png": "PNG (.png)", "opt-img-gif": "GIF (.gif)", "opt-img-webp": "WEBP (.webp)", "opt-img-svg": "SVG (vector)", "opt-img-bmp": "BMP (.bmp)", "opt-img-tiff": "TIFF (.tif / .tiff)", "opt-img-psd": "PSD (Photoshop)", "opt-img-heic": "HEIC (iPhone)", "opt-img-avif": "AVIF (.avif)", "opt-img-raw": "RAW (.raw)", "opt-img-dng": "DNG (Adobe RAW)", "opt-img-cr2": "CR2 (Canon RAW)", "opt-img-nef": "NEF (Nikon RAW)", "opt-img-arw": "ARW (Sony RAW)", "opt-img-orf": "ORF (Olympus RAW)", "opt-img-rw2": "RW2 (Panasonic RAW)", "opt-img-raf": "RAF (Fuji RAW)", "sub-vid": "Video formats", "opt-vid-mp4": "MP4 (.mp4 / .m4v)", "opt-vid-avi": "AVI (.avi)", "opt-vid-mkv": "MKV (Matroska)", "opt-vid-mov": "MOV (QuickTime)", "opt-vid-wmv": "WMV (Windows Media)", "opt-vid-flv": "FLV (Flash video)", "opt-vid-webm": "WEBM (.webm)", "opt-vid-m4v": "M4V (iTunes)", "opt-vid-mpg": "MPG (.mpg / .mpeg)", "opt-vid-m2ts": "M2TS (Blu-ray)", "opt-vid-ts": "TS (transport stream)", "opt-vid-vob": "VOB (DVD)", "opt-vid-asf": "ASF (.asf / .wma)", "opt-vid-divx": "DIVX (.divx)", "opt-vid-3gp": "3GP (mobile/Android)", "opt-vid-3g2": "3G2 (mobile)", "opt-vid-hevc": "HEVC/H.265 (.hevc/.h265)", "opt-vid-h264": "H.264 (.h264/.264)", "opt-vid-mjpeg": "MJPEG / Motion JPEG (.mjpeg)", "sub-vidraw": "Camera RAW & pro video", "opt-vidraw-r3d": "R3D (RED camera)", "opt-vidraw-braw": "BRAW (Blackmagic)", "opt-vidraw-mxf": "MXF (broadcast)", "opt-vidraw-prores": "ProRes (.mov)", "opt-vidraw-proresraw": "ProRes RAW (iPhone Pro / .mov)", "opt-vidraw-cinemadng": "CinemaDNG", "opt-vidraw-avchd": "AVCHD (.mts)", "opt-vidraw-xavc": "XAVC (Sony)", "opt-vidraw-dnxhd": "DNxHD (Avid)", "opt-vidraw-gpr": "GPR (GoPro RAW)", "opt-vidraw-dv": "DV (miniDV footage)", "opt-vidraw-m2v": "M2V (MPEG-2 stream)",
                "opt-swagger": "Swagger / OpenAPI UI", "opt-graphql": "GraphQL Endpoints", "opt-postman": "Postman Collections", "opt-wellknown": ".well-known directories",
                "opt-rsa": "Private keys: RSA (.pem / .key)", "opt-apikey": "Hardcoded API keys", "opt-dbconn": "Database Connection Strings", "opt-jwt": "JWT Tokens (eyJhbGci...)", "opt-keepass": "KeePass databases (.kdbx)", "opt-vpn": "OpenVPN Profiles (.ovpn)",
                "opt-phpmyadmin": "phpMyAdmin", "opt-adminer": "Adminer DB Panel", "opt-wpconfig": "WordPress wp-config.php.bak", "opt-drupalsettings": "Drupal settings.local.php",
                "opt-jenkinslogs": "Jenkins Build Logs", "opt-travis": "Travis CI (.travis.yml)", "opt-gitlabci": "GitLab CI (.gitlab-ci.yml)",
                "opt-admin": "Admin Panels", "opt-grafana": "Grafana Dashboard", "opt-kibana": "Kibana Interface", "opt-cpanel": "cPanel / Webmail Portals",
                "opt-dir": "Open directories (Index of /)", "opt-logs": "Public Log Files (.log)", "opt-sqldump": "SQL Database Dumps", "opt-archives": "Backup archives (.zip / .tar.gz)",
                "opt-confidential": "Confidential PDF Documents", "opt-financial": "Payroll & Budget Spreadsheets (.xlsx / .csv)", "opt-worddocs": "Sensitive Word Documents (.docx)",
                "opt-webcam": "Open Webcams / Live Streams", "opt-ipcamera": "IP Camera Interface (Axis, Hikvision)", "opt-router": "Routers & Firewalls", "opt-ha": "Home Assistant / Smart Home Hubs", "opt-mqtt": "MQTT Broker / IoT Message Queues", "opt-nas": "NAS Devices (QNAP, Synology)", "opt-printer": "Network Printers & Printservers",
                "opt-phpinfo": "phpinfo() Exposure", "opt-sqlext": "SQL Error Messages", "opt-sqlmysql": "MySQL error messages (Warning: mysql_)", "opt-sqlodbc": "ODBC/MSSQL error messages", "opt-sqlpg": "PostgreSQL error messages", "opt-phperrors": "PHP fatal/warning errors", "opt-owa": "Outlook Web Access (OWA)", "opt-confluence": "Confluence / Atlassian", "opt-gitlab": "Self-hosted GitLab", "opt-pastebin": "Pastebin Leaks", "opt-pcap": "Network Captures (.pcap)", "opt-p12": "Client Certificates (.p12 / .pfx)", "opt-idrsa": "SSH keys: id_rsa in listings", "opt-emaillist": "E-mail lists in Excel files (@gmail)", "opt-cv": "CVs – general (pdf, curriculum vitae)", "opt-opendir": "Open directories – media (movies / music)",
                "adv-operators": "Advanced Operators", "lbl-quick-ops": "Quick Logical Operators",
                "btn-op-wildcard": "Wildcard (*)", "btn-op-around": "AROUND(3)", "btn-op-group": "Group ( )",
                "lbl-inanchor": "Words in anchor text (inanchor:)", "ph-inanchor": "e.g. click here, download",
                "lbl-numrange": "Number range (numrange:)", "ph-numrange": "e.g. 2019-2024 or 1-100",
                "lbl-after": "After date (after:)", "ph-after": "YYYY-MM-DD",
                "lbl-exclwords": "Negative keyword (-term)", "ph-exclwords": "e.g. test, demo, template", "exclwords-hint": "Multiple values separated by comma or space – each value becomes one term with a minus in front (e.g. -demo). Applies to the whole dork, unlike -intext:.", "lbl-imgsize": "Image size (imgsize:)", "ph-imgsize": "e.g. large, medium, 12mp", "lbl-license": "Usage licence (license:)", "lic-none": "(none)", "lic-reuse": "Reuse allowed", "lic-reusemod": "Reuse + modification", "lic-noncomm": "Non-commercial", "lic-noncommmod": "Non-commercial + modification", "gp-title": "Google parameters", "gp-num": "100 results per page (num=100)", "gp-safe": "SafeSearch off (safe=off)", "gp-sort": "Sort by date", "gp-hint": "Added to Google links only (engine wall, launch links and sandbox) – the dork text itself is unchanged.",
                "lbl-before": "Before date (before:)", "ph-before": "YYYY-MM-DD",
                "inurl-hint": "Tip: the wildcard (*) works in inurl and matches any part of the URL – e.g. \"admin/*/backup\" finds backup directories under any admin path.",
                "exclude-hint": "Separate multiple values with commas or spaces – one separate -site: term is generated per value.", "exclude-hint-url": "Separate multiple values with commas or spaces – one separate -inurl: term is generated per value.",
                "lbl-allin": "Allin operators (must come first in the dork)", "lbl-allintitle": "allintitle:", "lbl-allinurl": "allinurl:", "lbl-allintext": "allintext:",
                "ph-allintitle": "e.g. index of", "ph-allinurl": "e.g. admin backup", "ph-allintext": "e.g. DB_PASSWORD",
                "allin-hint": "Note: an allin operator must come first, and all following keywords are then treated as title/URL/text terms. Use only one at a time.",
                "warn-allin": "Warning: use only one allin operator at a time – only the first one is applied",
                "warn-dates": "Warning: 'After date' is later than 'Before date'",
                "warn-length": "Warning: the dork is very long and may be truncated by Google",
                "warn-domain": "Warning: invalid domain format",
                "lbl-filetype": "File Type (filetype:)", "all-files": "All filetypes", "lbl-inurl": "Words in URL (inurl:)",
                "lbl-intitle": "Words in Title (intitle:)", "lbl-intext": "Words in page text (intext:)", "lbl-keywords": "Exact Keywords / Phrase", "lbl-result": "Generated Dork String",
                "default-result": "Enter search criteria or select a preset above...", "status-waiting": "Status: Awaiting input", "status-precise": "Status: Targeted and precise", "status-batch": "Status: Batch mode active", "sess-title": " Sessions", "sess-new": " New session", "sess-del": " Delete", "sess-load": "Pick a session…", "sess-dup-new": "A session with this name already exists – create a new one anyway?", "sess-dup-save": "A session with this name already exists – save anyway?", "sess-del-confirm": "Delete the session “{n}”? Fields, history and notes are not cleared – only the session in the list.", "ph-engine-search": "Search engines (e.g. google, shodan, cve)…", "eng-search-clear": "Clear search filter", "eng-search-none": "No engines match “{q}”", "lp-title": " Your Dork (live)", "lp-empty": "No dork yet – type in the search field or pick parameters and it appears here instantly.", "lp-copy": " Copy", "qs-no-params": "No parameters selected", "qs-subdom": "*.subdomains", "sess-hint": "Create or pick a session – everything saves automatically while you work.", "sess-new-reload": "Do you want to start a new session?", "sess-notes-ph": "Investigation notes (saved automatically in the session)…", "sess-prompt": "Session name:", "sess-auto": "Auto-saved", "sess-resumed": "Resumed", "sess-link": "Share link active – pick a session to resume auto-saving", "sess-none": "No active session.", "sess-load-btn": " Load", "sess-save": " Save", "sess-export": " Export to saved session","sess-crypt": " Encrypt the session","sess-crypt-pw": "Password for encryption:","sess-crypt-pw-ph": "Password","sess-crypt-wrong": "Wrong password – the session was not opened.","sess-crypt-locked": " Encrypted session – requires a password","sess-crypt-info": "Encrypted sessions are sealed – they never become the active auto-save session, and auto-snapshots skip them. Otherwise the app would unknowingly save your decrypted dork unencrypted on top. When you open an encrypted session its content is loaded into the form, but further work is not saved back into it automatically.\n\n Backup: sessions live in the browser\u2019s localStorage \u2013 cleaning tools like CCleaner can delete them. Encryption protects against reading, not deletion \u2013 make backups with \u201CExport setup\u201D (encrypted sessions stay encrypted in the file; the password is never included).","bak-btn": " Storage box","bak-none": "Pick a backup folder \u2013 all sessions are written automatically to hugin-sessioner-backup.json there. Encrypted sessions stay encrypted in the file.","bak-title": "Storage box: ","bak-last": "last backup","bak-on": "Backup active","bak-needs": "The storage box needs to be re-approved after a restart \u2013 click the  button and pick the folder again","bak-unsupported": "The storage box requires Chrome or Edge (File System Access) \u2013 use manual setup export instead","imp-btn":" Restore","imp-title":"Restore sessions from a hugin-sessioner-backup.json file (from the storage box or copied from another machine). Sessions whose names already exist are skipped – existing and active sessions are untouched.","imp-ok":"sessions restored from backup","imp-skip":"skipped (already exist)","imp-invalid":"Not a valid HUGIN backup file – expected hugin-sessioner-backup.json","lbl-subdomains": "Include all subdomains (site:*.domain)", "lbl-or": "OR alternatives (comma-separated)", "or-hint": "Plain terms are quoted automatically: \"a\" OR \"b\". Terms containing : (e.g. filetype:pdf) stay unquoted – so you can OR-combine operators and file types.", "lbl-exclude-intitle": "Exclude in title (-intitle:)", "lbl-exclude-intext": "Exclude in text (-intext:)", "lbl-exclude-filetype": "Exclude file type (-filetype:)", "ph-or": "password, passwd or filetype:pdf, filetype:docx", "ph-exclude-intitle": "e.g. login, index of", "ph-exclude-intext": "e.g. disclaimer, footer", "ph-exclude-filetype": "e.g. html, php",
                "btn-copy": "Copy Dork(s)", "btn-curl": "Copy as cURL", "btn-export-txt": "Export (.txt)", "btn-export-json": "Export (.json)",
                "btn-reset": "Reset All", "lbl-history": "Session History:", "opt-hist-default": "Previously generated dorks...",
                "btn-clear-history": "Clear history",
                "lbl-search-engines": "Search engines – select one or more:", "btn-engine-all": "Select all", "eng-cat-none": "Category…", "btn-engine-cat-all": "Select all", "btn-engine-clear": "Clear selection", "btn-engine-search": "Search selected", "engine-launched": "search engines opened – use the links below if popups are blocked", "engine-pick-first": "Select at least one search engine.", "api-title": "Advanced API & Proxy Setup",
                "api-opt-github": "GitHub Code Search API", "api-opt-shodan": "Shodan Host Search API", "api-opt-censys": "Censys Platform Search API", "api-opt-sectrails": "SecurityTrails Subdomains API", "api-opt-wayback": "Wayback Machine CDX API", "opt-crtsh": "CRT.sh SSL Transparency (Free)", "api-opt-fofa-direct": "FOFA – direct in browser", "api-opt-zoomeye-direct": "ZoomEye – direct in browser", "api-opt-leakix-direct": "LeakIX – direct in browser", "opt-vt": "VirusTotal Domain API",
                "btn-run-api": "Execute Live API Search", "regex-title": "RegEx / Filter", "ph-filter": "Filter results...", "filter-count": "Showing {shown} of {total} results", "filter-matches": "{matches} match the filter", "filter-empty": "No results match the filter.", "dash-title": "Live Results Dashboard & Statistics","dash-kpi-runs":"Runs","dash-kpi-total":"Total results","dash-kpi-avg":"Avg / run","dash-kpi-best":"Best run","dash-kpi-latest":"Latest run","dash-type-bar":" Bars","dash-type-line":" Timeline","dash-type-pie":" Distribution","dash-export-csv":" CSV","dash-export-json":" JSON","dash-reset":" Reset","dash-reset-confirm":"Reset all dashboard statistics?","dash-empty-cta":" Run your first search","dash-ago-now":"just now","dash-ago-min":"{n} min ago","dash-ago-hour":"{n} h ago","dash-ago-day":"{n} d ago","dash-engine-title":" Search engine usage","dash-top-title":" Top 5 searches","dash-top-empty":"No searches yet",
                "no-results": "No live results fetched yet...", "tools-io": "Text Input / Output",
                "lbl-tool-input": "Input Text / URL / Base64 / JWT / Raw Data:", "ph-tool-input": "Enter string or lines of raw text here...",
                "lbl-tool-output": "Result:", "ph-tool-output": "Result shown here...", "tools-modules": "Encoder / Decoder / JWT Modules",
                "extractor-title": "Extractor Tool (RegEx Extractor)", "btn-extract-ips": " Extract IPs", "btn-extract-emails": " Extract Emails", "btn-extract-subs": " Extract Subdomains",
                "msg-no-ips": "No IP addresses found.", "msg-no-emails": "No email addresses found.", "msg-no-subs": "No subdomains or domains found.", "msg-invalid-jwt": "Invalid JWT format.", "msg-error": "Error: ",
                "btn-extract-urls": " Extract URLs", "btn-extract-ipv6": " Extract IPv6", "btn-extract-cidrs": " Extract CIDR ranges", "btn-extract-mac": " Extract MAC addresses", "btn-extract-hashes": "#⃣ Extract Hash values", "btn-extract-jwts": " Extract JWT tokens", "btn-extract-keys": " Extract API keys", "btn-extract-uuids": " Extract UUIDs", "btn-extract-b64": " Extract Base64 strings", "btn-extract-paths": " Extract file paths", "btn-extract-phones": " Extract phone numbers", "btn-extract-dates": " Extract dates", "btn-extract-iban": " Extract IBAN numbers", "btn-extract-btc": "₿ Extract Bitcoin addresses", "btn-extract-custom": " Run custom RegEx", "lbl-custom-regex": "Custom RegEx (extractor):", "ph-custom-regex": "e.g. \\bVERSION_[0-9]+\\b", "msg-no-match": "No matches found.","btn-fav": " Save dork","fav-title": " Favorite dorks","fav-empty": "No favorites yet – generate a dork and press  Save dork.","fav-saved": " Dork saved as favorite","fav-exists": "This favorite already exists.","fav-applied": "Favorite placed in the search field","fav-deleted": "Favorite deleted","fav-click-hint": "Click to reuse the dork","msg-share-first": "Generate or pick a dork first – then you can save or share it.","msg-link-copied": " Link copied! The dork is embedded in the link.","msg-cfg-imported": " Setup imported","msg-cfg-import-fail": " Import failed","chlog-more": "more", "chlog-archive": "Archive: older versions","user-clear": " Clear tab","user-clear-confirm": "Click again to empty the tab","user-cleared": " Tab emptied – modules sent home","ph-user-preset": "Name of tab set…","user-preset-save": " Save set","user-preset-del": " Delete set","user-preset-del-confirm": "Click again to delete","user-preset-saved": " Tab set saved","user-preset-loaded": " Tab set loaded","user-preset-deleted": " Tab set deleted","user-preset-none": "– Tab sets –","user-preset-need-name": " Give the set a name or pick a saved one","user-preset-empty-tab": " Pin some modules first","tab-user": " My Tab", "user-banner": "My Pins", "user-name-tip": "Custom tab name – empty the title field to remove the name so the tab follows the app language again","user-sub": "Gather the modules you need for the task: press  in a module header to move it here, press again to send it home.", "tab-case": " Personal setup", "case-title": " Personal setup", "case-sub": "Create one setup per target (domain, person or username). While a setup is active, dork searches, API calls, tool results, geo lookups and AI analyses are logged automatically, so everything about the target is gathered in one place.", "case-create": " Create setup", "case-active": " Active", "case-activate": "Make active", "case-notes": "Notes", "case-log": "Event log", "case-log-empty": "No events logged yet – generate a search, run a tool or look up a target while the setup is active.", "case-export": "Export setup (JSON)", "case-clear-log": "Clear log", "case-log-filter": "Filter by source:", "case-log-all": "All sources", "case-none": "No setup selected – create or activate a setup above.", "case-target": "Target", "case-confirm-del": "Delete the setup {r} and its log?", "case-err-name": "Enter a setup name.", "case-err-tab": "Tab not found: ", "case-err-switch": "Tab could not be switched: ", "case-diag-cover": "Setup: field is covered by ", "case-diag-lock": "name field locked", "case-diag-lock2": "target field locked", "case-diag-nosec": "section missing", "case-diag-nofield": "fields missing", "case-diag-outside": "section outside main", "case-diag-focus": "Setup: focus was stolen by <X>. Click directly in the field and type at once.", "case-diag-invis": "Setup: text color nearly matches the background - possibly invisible", "case-diag-typed": "Setup: input works - text registered", "case-dialog-btn": " Dialog", "case-prompt-name": "Setup name (entered in the browser dialog):", "case-prompt-target": "Target - domain/person/username (may be empty):", "case-selftest-btn": " Self-test", "case-st-fields": "Fields found: {r}", "case-st-lock": "Name field locked (disabled/readOnly): {r}", "case-st-lockyes": "YES - PROBLEM", "case-st-focus": "Focus can be set in the field: {r}", "case-st-stolen": "NO - stolen by <{r}>", "case-st-cover": "Field is topmost at the click point: {r}", "case-st-covered": "NO - covered by <{r}>", "case-st-color": "Text color: {r} | Background: {r2}", "case-st-event": "Input event reaches the page: {r}", "case-st-eventno": "NO - PROBLEM", "case-st-cases": "Saved setups: {r}", "case-st-none": " - none yet", "case-st-err": "error: {r}", "case-st-yes": "YES", "case-st-no": "no", "case-selftest-done": "Self-test done - the result now stays in the Setup card", "case-none-yet": "No setups yet - press  Create setup or  Dialog to create the first one.", "ph-case-name": "Setup name…", "ph-case-target": "Target: domain/person/username…", "case-load": " Load setup", "case-del-btn": " Delete setup", "case-del-all": " Delete all", "case-del-all-confirm": " Click again: delete ALL", "case-del-all-done": " All setups deleted", "case-del-all-none": "There are no saved setups to delete", "case-del-again": " Click again", "case-del-done": " Setup deleted", "case-del-need-pick": "Pick a setup in the dropdown list first", "case-save": " Create setup", "ph-case-pick": "Pick a setup…","user-empty": "No modules picked yet – press  at the top of a module in any tab.",
                "dash-export-md": " Markdown", "dash-period-lbl": "Period:", "dash-period-all": "All", "dash-period-30": "30 days", "dash-period-7": "7 days", "dash-period-today": "Today", "dash-cat-heading": "Distribution by category", "dash-cat-gen": "General", "dash-cat-cyber": "Cyber", "dash-cat-code": "Code", "dash-cat-osint": "OSINT", "dash-cat-dns": "DNS", "dash-cat-reg": "Registries", "dash-cat-img": "Images", "dash-cat-tor": "Tor/Darknet", "dash-cat-social": "Social", "dash-recent-title": " Recent searches", "dash-recent-hint": "Click a search to put it back into the dork field", 
                "btn-defang": " Defang URLs", "btn-refang": " Refang URLs", "btn-tool-sort": "↕ Sort lines", "btn-tool-dedupe": " Remove duplicates", "btn-tool-stats": " Statistics", "btn-tool-copy": " Copy result", "rep-heading": " Threat reputation", "rep-desc": "Check whether a domain, IP or URL is already known as malicious. Opens free external services in a new tab – the lookup is automatically logged in the active case.", "rep-label": "Target (domain, IP or URL):", "rep-ph": "e.g. example.com, 8.8.8.8, https://… or a SHA-256 hash", "rep-btn-vt": "VirusTotal", "rep-btn-xf": "IBM X-Force", "rep-btn-ti": "Defender TI", "rep-btn-sh": "SecurityHeaders", "rep-btn-us": "urlscan.io", "rep-btn-deps": "deps.dev", "rep-copied": "Copied to clipboard – paste into {t}", "rep-empty": "Enter a domain, IP or URL first", "rep-log": "Threat reputation", "ts-heading": " Unix Timestamp", "ts-lbl": "Unix time (seconds) or date (YYYY-MM-DD HH:MM:SS):", "ts-to-date": "→ Date/Time (UTC + local)", "ts-to-epoch": "→ Unix", "ts-now": " Now → Unix", "tsdec-heading": "OSINT Timestamp Decoder", "tsdec-desc": "Decode hidden timestamps from URLs, Snowflake IDs, Unix/Chrome/WebKit/FILETIME values, and pasted text. Everything runs locally in the browser – nothing is sent.", "tsdec-lbl": "Timestamp, URL, ID, or text", "tsdec-ph": "Paste e.g. 1765707600, a tweet URL/ID, Discord Snowflake, Google ei=..., Chrome/WebKit time, or a whole text containing timestamps", "tsdec-run": "Decode", "tsdec-now": "Now", "tsdec-clear": "Clear", "tsdec-copy": "Copy result", "tsdec-csv": "Export CSV", "btn-extract-onion": " Extract .onion addresses", "btn-extract-eth": "Ξ Extract ETH addresses", "btn-extract-coords": " Extract coordinates", "btn-extract-cve": " Extract CVE numbers", "st-chars": "Characters", "st-chars-ns": "without spaces", "st-words": "Words", "st-lines": "Lines", "st-uniq": "unique",  "lbl-yes": "Yes", "lbl-no": "No",    "ai-img-url-label": "Or image URL (uses the CORS proxy from the API & Proxy tab)", "ai-img-url-ph": "https://example.com/image.jpg", "ai-img-url-btn": "Analyse from URL",                         "ai-img-heading": " AI image analysis (C2PA / EXIF / metadata)", "ai-img-desc": "Checks the image metadata locally: C2PA Content Credentials, EXIF and known AI signatures – nothing is uploaded.", "ai-img-verdict-ai": "Metadata indicates AI generation / editing", "ai-img-verdict-noexif": "No EXIF or XMP – typical of AI images and screenshots", "ai-img-verdict-clean": "Full metadata – nothing indicating AI", "ai-img-type": "File type:", "ai-img-size": "Size:", "ai-img-exif": "EXIF:", "ai-img-c2pa": "C2PA/JUMBF:", "ai-img-kw": "Found signatures:", "ai-img-note": "Metadata-based indicator – not proof. Nothing is uploaded.", "ai-ext": "External AI detectors (opens the service – paste the text manually):",
                "tab-geo": "Geo Location", "geo-sec-lookup": " IP / Domain Geolocation", "gt-input-label": "IP address or domain", "gt-ph": "8.8.8.8 or example.com", "gt-lookup-btn": "Locate", "gt-dark-btn": "Dark map layer", "gt-click-hint": "Click the map to get coordinates and the nearest address…", "geo-sec-radius": " Radius / Proximity", "gt-rad-label": "Center (IP, domain or lat,lon)", "gt-rad-ph": "e.g. 8.8.8.8 or 55.6761,12.5683", "gt-rad-km": "Radius (km)", "gt-rad-btn": "Draw radius", "geo-sec-route": "Route overview (batch)", "gt-route-btn": "Draw route", "gt-route-hint": "Connects every lookup on the map and shows the great-circle distance per leg and in total.", "gt-myip-btn": " My own IP", "geo-sec-map": " Shared Map", "gt-map-empty": "The map fills up automatically as you look up locations.","gt-offline-map-note": "Offline view: IPs are shown as points on a simplified latitude/longitude grid because map tiles could not be loaded.", "gt-clear-map": "Clear map & results", "geo-sec-batch": " Batch Geolocation (one IP / domain per line)", "gt-batch-ph": "8.8.8.8\n1.1.1.1\nexample.com", "gt-batch-btn": "Locate all", "gt-export-csv": "Export CSV", "gt-export-json": "Export JSON", "geo-sec-revdns": " Reverse DNS (PTR)", "gt-revdns-label": "IP address", "gt-revdns-ph": "e.g. 8.8.8.8", "gt-revdns-btn": "Look up PTR", "geo-sec-cidr": " CIDR calculator", "gt-cidr-label": "Network (CIDR)", "gt-cidr-ph": "e.g. 192.168.1.0/24", "gt-cidr-btn": "Calculate", "geo-sec-dist": " Distance between coordinates", "gt-dist-a": "Point A (lat,lon)", "gt-dist-b": "Point B (lat,lon)", "gt-ph-latlon": "lat,lon", "gt-dist-btn": "Calculate distance", "geo-sec-overpass": " Overpass / OSM query", "gt-overpass-hint": "Run OpenStreetMap queries via the Overpass API. Enter a place/search term, pick a template, or paste your own Overpass query. Results can be opened in Overpass Turbo.", "gt-overpass-q-lbl": "Search/place", "gt-overpass-q-ph": "e.g. Copenhagen, Berlin, 55.6761,12.5683", "gt-overpass-tpl-lbl": "Template", "gt-overpass-tpl-pub": "Pubs/bars (amenity=pub/bar)", "gt-overpass-tpl-cafe": "Cafes (amenity=cafe)", "gt-overpass-tpl-restaurant": "Restaurants", "gt-overpass-tpl-police": "Police", "gt-overpass-tpl-hospital": "Hospitals", "gt-overpass-tpl-cctv": "Surveillance/CCTV", "gt-overpass-tpl-hotel": "Hotels", "gt-overpass-tpl-airport": "Airports", "gt-overpass-tpl-pharmacy": "Pharmacies (amenity=pharmacy)", "gt-overpass-tpl-school": "Schools (amenity=school)", "gt-overpass-tpl-university": "Universities (amenity=university)", "gt-overpass-tpl-bank": "Banks (amenity=bank)", "gt-overpass-tpl-fuel": "Fuel stations (amenity=fuel)", "gt-overpass-tpl-supermarket": "Supermarkets (amenity=supermarket)", "gt-overpass-tpl-railway": "Train stations (railway=station)", "gt-overpass-tpl-bus": "Bus stops (highway=bus_stop)", "gt-overpass-tpl-library": "Libraries (amenity=library)", "gt-overpass-tpl-museum": "Museums (tourism=museum)", "gt-overpass-tpl-worship": "Places of worship (amenity=place_of_worship)", "gt-overpass-tpl-fire": "Fire stations (amenity=fire_station)", "gt-overpass-query-lbl": "Overpass query (optional)", "gt-overpass-query-ph": "[out:json][timeout:25];\\nnwr[amenity=pub]({{bbox}});\\nout center 40;", "gt-overpass-run": "Run query", "gt-overpass-build": "Build query", "gt-overpass-open": "Open in Overpass Turbo", "gt-overpass-running": "Running Overpass query…", "gt-overpass-found": "Results: ", "gt-overpass-ok": "Done. Open in Overpass Turbo for map view/editing.", "gt-overpass-err": "Overpass error: ", "gt-overpass-err-help": "Check internet/CORS/proxy. You can also open the query directly in Overpass Turbo.", "gt-overpass-more": "more results not shown", "gt-overpass-export-csv": "Export CSV", "gt-overpass-export-json": "Export GeoJSON", "gt-overpass-export-empty": "No results to export – run a query first.", "gt-overpass-export-done": "Exported {n} results.", "gt-status": "Enter an IP or a domain – or use the batch field for several at once.", "gt-net-note": "Note: The map and geolocation require internet access (ipwho.is / freeipapi.com / ip-api.com / ipapi.co, dns.google, OpenStreetMap tiles). Open the HTML file locally in your browser – in a preview/sandbox without network a simplified coordinate grid with IP markers is shown. If one service is blocked, the next is tried automatically.",
                "msg-copied": "Copied!", "msg-curl-copied": "cURL copied!", "msg-gen-first": "Please generate queries first.", "msg-fetching": "Fetching data via", "msg-executed": "Query executed for",
                "proxy-public-lbl": "Allow free third-party CORS proxies (allorigins / corsproxy.io / codetabs) if your own proxy and direct calls fail. Warning: your search terms are then sent to a third party.",
                "custom-api-title": "Custom APIs",
                "custom-api-hint": "Add your own API endpoint. Use {query}, {domain} or {key} as placeholders in the URL - or add a key with a header. Saved in the encrypted key file.",
                "ph-custom-api-name": "API name",
                "ph-custom-api-url": "https://…/?q={query}",
                "ph-custom-api-key": "API key (optional)",
                "custom-api-auth-none": "No header",
                "custom-api-auth-bearer": "Authorization: Bearer",
                "custom-api-auth-xapikey": "x-api-key",
                "custom-api-auth-apikey": "APIKEY",
                "custom-api-add": "Add API",
                "custom-api-empty": "No custom APIs added yet.",
                "custom-api-remove": "Remove",
                "custom-api-opt": "Custom: {name}",
                "custom-api-added": "{name} added",
                "custom-api-removed": "{name} removed",
                "custom-api-need": "Enter both a name and an http(s) URL.",
                "custom-api-badurl": "The URL must start with http:// or https://.",
                "custom-api-imported": "{n} custom APIs restored",
                "custom-api-missing": "The API no longer exists.",
                "vp-title": "Website changes - Visualping",
                "vp-login-link": "Log in to Visualping to create an API key",
                "vp-key-lbl": "Visualping API key",
                "vp-hint": "Requires a Visualping API key. Direct calls from a local file are blocked by CORS – use your own CORS proxy under API & Proxy that forwards the Authorization header.",
                "vp-workspace-lbl": "Workspace ID (optional, business)",
                "ph-vp-workspace": "e.g. 137389",
                "ph-vp-input": "URL or job ID",
                "vp-btn-test": "Test key",
                "vp-btn-list": "List monitors",
                "vp-btn-history": "Job history",
                "vp-btn-create": "Create monitor",
                "vp-nokey": "Enter the Visualping API key in the key field.",
                "vp-cors": "CORS/network error – use your own CORS proxy that forwards the Authorization header.",
                "vp-http": "Visualping HTTP {s}",
                "vp-badjson": "Visualping did not return valid JSON.",
                "vp-need-id": "Enter a job ID (number).",
                "vp-need-url": "Enter a valid http(s) URL.",
                "vp-user": "User",
                "vp-workspace": "Workspace",
                "vp-active": "active",
                "vp-paused": "paused",
                "vp-created": "Monitor created: {id}",
                "vp-ok": "Visualping: {n} results",
                "vp-noresults": "No results from Visualping.",
                "storage-full": "Could not save – browser storage is full. Export your data and clean up.",
                "doc-py-file": "Python installation",
                "doc-py-title": "Open the Python installation guide",
                "inv-notes-lbl": " Investigation package notes",
                "inv-notes-ph": "Short notes included in the investigation package…",
                "file-pick": " Choose file",
                "grp-chrono":"Chronolocation & verification","grp-meta":"Document metadata & image traces","grp-sanc":"Sanctions & financial crime","grp-tender":"Tenders & public procurement",
            } };
        /* ===== i18n-sikkerhedsnet (v8.24): udfylder kendte huller ===== */
        (function(){
          var EXTRA = {"od-pal-ph":"Search all functions…","od-pal-empty":"No functions match","od-pal-hint":"↑↓ select · Enter run · Esc close · Ctrl+K open","om-pal-doc":"About Hugin – Documentation","om-pal-name":"About Hugin","user-profile-export":" Export profile","user-profile-import":" Import profile","user-profile-exp-ok":" Profile exported","user-profile-imp-ok":" Profile imported","user-profile-imp-err":" Not a valid profile file","user-profile-empty":" Nothing to export yet","om-open":"ℹ","tips-show":"","api-err-timeout":" Timeout (20 sec.) – the API or proxy did not respond. Check your connection or try another proxy.","proxy-preview-warn":"Public proxy providers can read all traffic, and they rarely forward Authorization/APIKEY/x-apikey headers, so key-based APIs (Shodan, Censys, SecurityTrails, VirusTotal, GitHub) often fail through a proxy. Consider using your own proxy.","btn-share":" Share link","api-opt-fofa":"FOFA API","api-opt-zoomeye":"ZoomEye API","api-opt-leakix":"LeakIX API","dash-export-report":" Report","upd-cfg-export":" Export setup","upd-cfg-import":" Import setup","keys-exp-btn":" Export keys","keys-imp-btn":" Import keys","keys-exp-title":"Save all API keys + proxy AES-GCM encrypted in a file – written to the storage box folder if chosen, otherwise downloaded. No localStorage.","keys-imp-title":"Load an encrypted key file – asks for the password and fills the fields.","keys-pw":"Password for the key file (min. 4 chars):","keys-pw2":"Password for the key file:","keys-short":"The password must be at least 4 characters","keys-ok":"Keys saved encrypted","keys-err":"Encryption error","keys-invalid":"Not a valid key file","keys-wrong":"Wrong password or corrupt file","keys-imp-ok":"keys imported","keys-persist-off":"Save in browser","keys-persist-on":"Browser storage: ON","keys-persist-on-msg":"Browser storage ON – keys are saved unencrypted in this browser","keys-persist-off-msg":"Browser storage off – keys reset on refresh","keys-persist-confirm":"WARNING: Keys and proxy are saved in plain text in the browser's localStorage. Anyone with access to this profile – or scripts on the page – can read them. Only use on a private, trusted machine. Continue?","key-eye-show":"Show key","key-eye-hide":"Hide key","api-opt-deepseek":"DeepSeek AI analysis","ds-nokey":"Missing DeepSeek API key (platform.deepseek.com)","ds-thinking":" DeepSeek is thinking like an OSINT analyst…","ds-net":"Network error against api.deepseek.com – check the key, or set a POST-capable CORS proxy in the proxy field","ds-parse":"DeepSeek replied in an unexpected format – try again","msg-no-shodan":"Missing Shodan API key","msg-no-censys":"Missing Censys API key","msg-no-sectrails":"Missing SecurityTrails API key","msg-no-github":"Missing GitHub API key","msg-no-vt":"Missing VirusTotal API key","cat-social":"Profiles & social media","tab-doc":" Documentation","doc-title":"Hugin Documentation","doc-sub":"All features and parameters – click a category on the left to see every parameter with an explanation. The search box filters the shown category.","doc-search-ph":"Search parameters…","api-opt-googlecse": "Google Custom Search API", "api-opt-brave": "Brave Search API", "api-opt-tavily": "Tavily Search API", "api-opt-exa": "Exa Search API", "api-opt-hunter": "Hunter.io Domain Search", "api-opt-hibp": "Have I Been Pwned (domain breaches)", "api-opt-dehashed": "DeHashed Leak Search", "api-opt-urlscan": "URLScan.io Search", "api-opt-greynoise": "GreyNoise Community (IP)", "api-opt-ipinfo": "ipinfo.io (IP/domain)", "api-opt-ripestat": "RIPEstat Whois (free, no key)", "msg-no-gcse": "Missing Google API key or CX id", "msg-no-brave": "Missing Brave Search API key", "msg-no-tavily": "Missing Tavily API key", "msg-no-exa": "Missing Exa API key", "msg-no-hunter": "Missing Hunter.io API key", "msg-no-hibp": "Missing Have I Been Pwned key", "msg-no-dehashed": "Missing DeHashed login (email|key)", "msg-no-urlscan": "Missing URLScan.io API key", "moved-to-min": "Moved to My Tab", "msg-no-greynoise": "GreyNoise needs a plain IP address as the query", "gs-title":" Global search","gs-hint":"Searches all setups, sessions, dork history and network history – click a result to open it.","gs-ph":"Search everything saved…","gs-btn":" Search","gs-nores":"No matches – try another word.","gs-cases":"Setup","gs-sessions":"Session","gs-hist":"Dork history","gs-net":"Network","case-report":" Report (Markdown)","case-report-done":" Report downloaded (Markdown)","ext-invest-linked":"Investigation context linked","ext-invest-exported":"Investigation package exported","ext-invest-imported":"Investigation package imported – reloading…","ext-invest-import-fail":"Could not import package","ext-case-save-fail":"Could not save to case","ext-graph-added":"Added to relationship graph","ext-graph-add-fail":"Could not add to graph","er-ip-panel-missing":"IP panel missing","er-ip-done":"IP analysis complete (","er-ip-none":"No public IP addresses","er-node-deleted":"Entity deleted","er-no-nodes-delete":"No entities to delete","er-del-all-confirm":"Confirm again: delete the entire relationship graph?","er-all-deleted":"All entities deleted","er-pick-one":"Select at least one entity","er-no-export":"No entities to export","bak-full":" Full backup","bak-restore":" Restore all","bak-full-ok":" Full backup downloaded – all data in one JSON file","bak-restore-ok":" Everything restored – the app reloads…","bak-restore-err":" Not a valid Hugin backup file","ai-ela-title":" ELA – Error Level Analysis (local)","ai-ela-mean":"Average error level","ai-ela-pct":"Pixels above threshold","ai-ela-note":"Brighter areas deviate from the JPEG compression and can point to editing (cut-and-paste, AI-generated inserts). Even backgrounds, sky and skin give low values; text, sharp edges and noise light up naturally. ELA is a clue, never proof on its own.","ai-df-heading":" Deepfake video & audio","ai-df-desc":"Check whether a video or audio file is AI-generated or manipulated. The file is uploaded manually at each service – SynthID Detector and OpenAI Verify read cryptographic watermarks, while Deepware, Sensity and InVID/WeVerify use heuristics and journalistic verification.","ai-df-ext":"External deepfake scanners:"
,
"ai-exif-title":" EXIF metadata (100% local)",
"ai-exif-none":"No EXIF data found – normal for pure AI images, screenshots and social media that strip metadata.",
"ai-c2pa-title":" C2PA manifest check (local)",
"ai-c2pa-found":"C2PA/Content Credentials manifest found in the file – the image carries a digital provenance attestation. Verify the manifest fully at the Content Credentials button above.",
"ai-c2pa-none":"No C2PA manifest found – that is normal (most genuine camera photos have none), but tools like Photoshop/Firefly add one on AI edits.",
"ai-freq-title":" Frequency analysis (spectrum, local)",
"ai-freq-note":"Spatial frequency spectrum (log magnitude, DC-centered): regular grid patterns or an overly uniform spectrum can indicate GAN/diffusion generation; real photos have a messier spectrum. A pattern-spotting aid – not proof.",
"ai-phash-title":" Perceptual hash (pHash, local)",
"ai-phash-note":"The pHash fingerprint barely changes under scaling, compression and cropping. Save it and compare against other images: Hamming distance ≤ 10 likely means the same base image.",
"ai-rev-heading":" Reverse image search",
"ai-rev-desc":"Fill in the image URL field above and the buttons open the service with the URL ready; if the field is empty, the service's front page opens (upload the image there manually).",
"ai-cl-heading":" Manual artefact checklist",
"ai-cl-desc":"Classic AI-image giveaways. Tick the signs you can see in the image – they count into the combined AI score.",
"ai-cl-1":"Hands and fingers: too many/few, melted or impossible joints",
"ai-cl-2":"Text in the image: slurred, mangled or meaningless letters",
"ai-cl-3":"Shadows and lighting: shadows do not match the light direction",
"ai-cl-4":"Reflections: missing or wrong in eyes, glasses, water, mirrors",
"ai-cl-5":"Skin, hair and texture: unnaturally smooth, dull or plastic-like",
"ai-cl-6":"Background: strange shapes, repetitive patterns or blurred zones",
"ai-cl-7":"Objects merging into edges or surfaces",
"ai-cl-8":"Physically impossible geometry: perspective and proportions cannot add up",
"ai-score-heading":" Combined AI score",
"ai-score-desc":"Combines ELA metrics, EXIF/C2PA presence, AI keywords in metadata and your checklist ticks. An estimate – not proof.",
"ai-score-low":"Low – few signs of AI manipulation",
"ai-score-med":"Medium – mixed signals, look closer at the ELA zones",
"ai-score-high":"High – many signals point to AI generation/manipulation",
"ai-batch-heading":" Batch analysis of multiple images",
"ai-batch-desc":"Select several images at once – each file runs locally through the metadata check, quick-ELA and pHash, and the result is collected in a table. Nothing is uploaded.",
"up-heading":" Image upscaling (local AI / canvas fallback)",
"up-desc":"Enlarges images locally. Tries local AI upscaling via the Hugin server first; if unavailable, it falls back to simple canvas upscaling in the browser. Nothing is sent to external services.",
"up-2x":"2×",
"up-4x":"4×",
"up-auto":"Auto (AI → fallback)",
"up-ai":"Local AI only",
"up-canvas":"Canvas only",
"up-run":"Upscale",
"up-clear":"Clear",
"up-no-file":"Select an image first.",
"up-working":"Upscaling…",
"up-ai-ok":"AI upscaling completed locally.",
"up-ai-missing":"Local AI upscaler unavailable – using canvas fallback.",
"up-canvas-ok":"Canvas upscaling completed (simple, no AI detail recovery).",
"up-err":"Upscaling failed.",
"ai-bc-name":"File",
"ai-bc-verdict":"Verdict",
"ai-bc-ela":"ELA (mean / % over)",
"ai-bc-phash":"pHash"
,
"ai-reg-label":"AI registry URL (optional JSON with current services):",
"ai-reg-ph":"https://your-site/hugin-ai-registry.json",
"ai-reg-btn":" Fetch/refresh registry",
"ai-reg-ok":" %d services fetched and saved locally – the buttons are updated",
"ai-reg-err":" Could not fetch or parse the registry – expected format: {\"ai\":[{\"n\":\"Name\",\"u\":\"https://…\"}],\"deepfake\":[…]} – the built-in services are used",
"opt-stripe":"Stripe keys (sk_live_)",
"opt-gsacct":"Google Service Account keys (JSON)",
"opt-npmrc":"NPM tokens (.npmrc)",
"opt-filezilla":"FileZilla recent servers (XML)",
"opt-ppk":"PuTTY keys (.ppk)",
"opt-railsyml":"Rails database.yml secrets",
"opt-cisco":"Cisco configs (enable secret)",
"opt-wpaconf":"WiFi wpa_supplicant (psk=)",
"opt-zonefile":"DNS zone files (IN SOA)",
"opt-magento":"Magento local.xml",
"opt-nagios":"Nagios status pages",
"opt-pghba":"PostgreSQL pg_hba.conf",
"opt-assetreg":"IT asset registers (xlsx)",
"opt-isoaudit":"ISO 27001 audit reports",
"opt-geo-shp":"GIS shapefiles (.shp)",
"opt-ecom-cust":"Customer lists (CSV)",
"opt-ecom-order":"Order confirmations (PDF)",
"opt-ecom-booking":"Booking sheets (xlsx)",
"opt-ecom-shpat":"Shopify tokens (shpat_)",
"opt-wb-securedrop":"SecureDrop instances",
"opt-wb-globaleaks":"GlobaLeaks instances",
"opt-wb-presskit":"Press kit folders",
"grp-ecom":"E-commerce & customers",
"grp-whistle":"Whistleblowing & journalism"
,
"opt-kubeconfig":"Kubeconfig files",
"opt-sonarqube":"SonarQube",
"opt-apachedefault":"Apache default page",
"opt-nginxdefault":"Nginx default page",
"opt-iisdefault":"IIS Windows Server default page",
"opt-serverinfo":"Apache server-info/status",

"opt-sentrydsn":"Sentry DSN in configs",
"opt-oci":"Oracle Cloud configs",
"opt-wsdl":"WSDL services",
"opt-swaggerjson":"Raw Swagger JSON",
"opt-har":"HAR files (tokens)",
"opt-gitlabtok":"GitLab tokens (glpat-)",
"opt-githubtok":"GitHub tokens (ghp_)",
"opt-sendgrid":"SendGrid keys (SG.)",
"opt-netrc":".netrc logins",
"opt-mongodburi":"MongoDB connection strings",
"opt-mycnf":"MySQL my.cnf (password)",
"opt-joomla":"Joomla configuration.php",
"opt-woocsv":"WooCommerce customer exports",
"opt-drone":"Drone CI (.drone.yml)",
"opt-argocd":"Argo CD",
"opt-bamboo":"Atlassian Bamboo",
"opt-keycloak":"Keycloak admin",
"opt-zabbix":"Zabbix",
"opt-proxmox":"Proxmox VE",
"opt-unifi":"UniFi controllers",
"opt-publishsettings":"Azure .publishsettings (password)",
"opt-swp":"Vim swap files (.swp)",
"opt-xlsxpass":"Passwords in spreadsheets",
"opt-pptconf":"Confidential presentations",
"opt-empdir":"Employee directories",
"opt-secpolicy":"Password policies",
"opt-vcenter":"VMware vCenter",
"opt-ipmi":"IPMI/BMC consoles",
"opt-supervisor":"Supervisord status",
"opt-soc-tt":"TikTok profiles",
"opt-soc-tg":"Telegram channels (t.me)",
"opt-mail-pst":"Outlook archives (.pst)",
"opt-mail-nsf":"Lotus Notes (.nsf)",
"opt-geo-dwg":"CAD drawings (.dwg)",
"opt-geo-gpkg":"GeoPackage (.gpkg)",
"opt-fin-tax":"Tax returns",
"opt-fin-board":"Board packs",
"opt-edu-exam":"Exam papers (answers)",
"opt-edu-grant":"Grant proposals",
"opt-aud-flac":"FLAC (lossless audio)",
"opt-aud-wav":"WAV audio",
"opt-aud-ogg":"OGG audio (.ogg/opus)",
"opt-mil-fouo":"FOUO documents",
"opt-mil-freq":"Frequency / call sign lists",
"opt-trans-crew":"Crew lists",
"opt-trans-route":"Route plans",
"opt-elecwallet":"Electrum wallet files",
"opt-metamask":"MetaMask vaults (mnemonic)",
"opt-stealerlogs":"Infostealer logs",
"opt-ransomblog":"Ransomware victim blogs",
"opt-wb-pgp":"Editorial PGP keys",
"opt-wb-foia":"FOIA / public records portals",
"sub-aud":"Audio"
,
"ver-reg-ph":"https://dit-sted/hugin-version.json",
"ver-reg-btn":" Check for new Hugin",
"ver-get-btn":" Get latest Hugin",
"ver-new-avail":"new version %v available!",
"ver-logo-badge":"New version available",
"ver-up-to-date":"you have the latest version",
"ver-reg-no-url":"enter a register URL (https://…) – e.g. JSON with {\"v\":\"9.208\",\"url\":\"https://…/hugin.html\"}",
"ver-reg-err":"could not fetch or parse the register",
"ver-checking":"Checking GitHub…",
"ver-dl-btn":"Get latest Hugin",
"ver-open-btn":"📂 Open file",
"ver-dl-wait":"Downloading file…",
"ver-dl-ok":"Download started – save the file as %f",
"ver-dl-err":"Could not download the file from GitHub",
"grp-vuln":"Vulnerabilities & CVE/PoC",
"grp-code":"Code hosting & gists",
"grp-paste":"Paste & temporary text",
"grp-dns":"Domains, DNS & certificates",
"opt-vuln-sqli":"SQL injection (id= / UNION)",
"opt-vuln-lfi":"Local file inclusion (../)",
"opt-vuln-rfi":"Remote file inclusion (http://)",
"opt-vuln-exploitdb":"Exploit-DB (CVE references)",
"opt-vuln-cve":"CVE & PoC on GitHub",
"opt-vuln-phpinfo":"phpinfo.php pages",
"opt-vuln-error":"Fatal errors / stack traces",
"opt-vuln-xxe":"XXE (DOCTYPE in XML)",
"opt-code-github-raw":"Raw GitHub files with secrets",
"opt-code-gist":"GitHub gists with passwords",
"opt-code-bitbucket":"Bitbucket repos with secrets",
"opt-code-gitlab-snippet":"GitLab snippets with tokens",
"opt-code-env-repo":".env files in repos",
"opt-code-hardcoded":"Hardcoded keys in code",
"opt-paste-pastebin":"Pastebin with passwords",
"opt-paste-hastebin":"Hastebin with API keys",
"opt-paste-rentry":"Rentry with tokens",
"opt-paste-justpaste":"JustPaste.it with passwords",
"opt-paste-ghostbin":"Ghostbin with secrets",
"opt-dns-crtsh-subs":"Certificate transparency (subdomains)",
"opt-dns-spf":"SPF records (v=spf1)",
"opt-dns-dmarc":"DMARC records (v=DMARC1)",
"opt-dns-cname":"CNAME records",
"opt-dns-asn":"ASN/BGP routing info",
"opt-dns-zonetransfer":"Zone transfer attempts (AXFR)"
,
"grp-legal":"Company registries & legal",
"grp-chat":"Messaging platforms",
"opt-legal-cvr":"CVR / company register",
"opt-legal-companieshouse":"Companies House (UK)",
"opt-legal-sec":"SEC EDGAR (10-K/10-Q)",
"opt-legal-annual":"Annual reports (PDF)",
"opt-legal-patent":"Patents (Google Patents)",
"opt-legal-beneficial":"Beneficial ownership",
"opt-chat-telegram":"Telegram (t.me)",
"opt-chat-discord":"Discord invites",
"opt-chat-slack":"Public Slack channels",
"opt-chat-teams":"Teams meeting links",
"opt-chat-reddit":"Reddit profiles",
"opt-chat-mastodon":"Mastodon profiles"
};
        /* ===== v9.175: Markdown-rapport pr. opsaetning ===== */
