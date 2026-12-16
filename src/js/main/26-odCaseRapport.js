        function odCaseRapport(){
            var c = odCaseFind(odLsGet('od-case-active'));
            if (!c) { if (typeof odToast === 'function') odToast(odCaseI18N('case-none', 'Ingen opsætning valgt – opret eller aktivér en opsætning ovenfor.'), 'warn'); return; }
            var L = [];
            L.push('# Hugin-rapport: ' + (c.navn || '-'));
            L.push('');
            L.push('- **' + odCaseI18N('case-target', 'Mål') + ':** ' + (c.maal || '-'));
            L.push('- **Dato:** ' + new Date().toLocaleString());
            L.push('');
            L.push('## ' + odCaseI18N('case-notes', 'Noter'));
            L.push(c.noter ? String(c.noter) : '-');
            L.push('');
            L.push('## ' + odCaseI18N('case-log', 'Hændelseslog') + ' (' + (c.log || []).length + ')');
            (c.log || []).forEach(function(e){ L.push('- [' + new Date(e.ts || Date.now()).toLocaleString() + '] **' + (e.kilde || '') + '** ' + (e.tekst || '') + ((e.detalje) ? ' – ' + e.detalje : '')); });
            if (!(c.log || []).length) L.push('- ' + odCaseI18N('case-log-empty', 'Ingen hændelser logget endnu.'));
            var dl = document.createElement('a');
            dl.href = URL.createObjectURL(new Blob([L.join('\n')], { type: 'text/markdown' }));
            dl.download = 'hugin-rapport-' + String(c.navn || 'opsaetning').replace(/[^\wæøåÆØÅ-]+/g, '-') + '-' + new Date().toISOString().slice(0, 10) + '.md';
            document.body.appendChild(dl); dl.click(); dl.remove();
            if (typeof odToast === 'function') odToast(odCaseI18N('case-report-done', 'Rapport downloadet (Markdown)'), 'ok');
        }
        window.odCaseRapport = odCaseRapport;
        /* ===== v9.175: fuld backup & gendan af ALLE localStorage-data ===== */
        function odFullBackup(){
            var data = {};
            try { for (var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); data[k] = localStorage.getItem(k); } } catch(e){}
            var dl = document.createElement('a');
            dl.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'hugin', ver: '9.175', ts: new Date().toISOString(), data: data }, null, 2)], { type: 'application/json' }));
            dl.download = 'hugin-fuld-backup-' + new Date().toISOString().slice(0, 10) + '.json';
            document.body.appendChild(dl); dl.click(); dl.remove();
            if (typeof odToast === 'function') odToast(odUserDict('bak-full-ok') || 'Fuld backup downloadet (alle data i én JSON-fil)', 'ok');
        }
        function odFullRestore(inp){
            var f = inp && inp.files && inp.files[0];
            if (!f) return;
            var fr = new FileReader();
            fr.onload = function(){
                try {
                    var j = JSON.parse(String(fr.result || ''));
                    if (!j || j.app !== 'hugin' || !j.data) throw new Error('bad');
                    Object.keys(j.data).forEach(function(k){ try { localStorage.setItem(k, j.data[k]); } catch(eE){} });
                    if (typeof odToast === 'function') odToast(odUserDict('bak-restore-ok') || 'Alt er gendat – appen genindlæses…', 'ok');
                    setTimeout(function(){ location.reload(); }, 1400);
                } catch(e){ if (typeof odToast === 'function') odToast(odUserDict('bak-restore-err') || 'Ikke en gyldig Hugin-backup-fil', 'err'); }
                try { inp.value = ''; } catch(eC){}
            };
            fr.readAsText(f);
        }
        window.odFullBackup = odFullBackup; window.odFullRestore = odFullRestore;
        /* ===== v9.175: Global soegning i Dashboard ===== */
        /* v9.354: klik-handleren blev foer bygget som en inline JS-streng med JSON.stringify,
           hvilket sprængte det dobbelt-quotede onclick-attribut og gjorde ALLE soegeresultater
           doede. Nu bruges data-attribut + delegeret listener. */
        var OD_GS_ACTIONS = {};
        var OD_GS_SEQ = 0;
        function odGsRow(cat, txt, sub, fn){
            var id = 'g' + (++OD_GS_SEQ);
            OD_GS_ACTIONS[id] = fn;
            return '<div class="od-soc-res"><a href="#" data-gs-act="' + id + '">' + esc(txt) + '</a><span>' + esc(cat) + ((sub)? ' · ' + esc(sub): '') + '</span></div>';
        }
        function odGlobalSearch(){
            var out = document.getElementById('od-gs-out'); if (!out) return;
            var qEl = document.getElementById('od-gs-q');
            var q = ((qEl && qEl.value) || '').trim().toLowerCase();
            var T = function(k, d){ return odUserDict(k) || d; };
            OD_GS_ACTIONS = {};
            if (!out.__gsBound) {
                out.__gsBound = true;
                out.addEventListener('click', function(e){
                    var a = e.target && e.target.closest ? e.target.closest('[data-gs-act]') : null;
                    if (!a) return;
                    e.preventDefault();
                    var fn = OD_GS_ACTIONS[a.getAttribute('data-gs-act')];
                    if (typeof fn === 'function') { try { fn(); } catch(err) { if (window.odToast) odToast(String(err.message || err), 'err'); } }
                });
            }
            if (!q) { out.innerHTML = '<p style="font-size:12.5px;color:var(--text-muted);">' + esc(T('gs-hint', 'Søger i alle opsætninger, sessioner, dork-historik og netværks-historik.')) + '</p>'; return; }
            var hits = [];
            try { odCases().forEach(function(c){
                var hay = [c.navn, c.maal, c.noter, (c.log || []).map(function(e){ return (e.kilde || '') + ' ' + (e.tekst || '') + ' ' + (e.detalje || ''); }).join(' ')].join(' ').toLowerCase();
                if (hay.indexOf(q) !== -1) hits.push(odGsRow(T('gs-cases', 'Opsætning'), (c.navn || '?') + ((c.maal) ? ' – ' + c.maal : ''), (c.maal || ''), function(){ odCaseAktiver(c.id || ''); }));
            }); } catch(e){}
            try { (JSON.parse(odLsGet('dork_engine_history') || '[]') || []).forEach(function(h){
                if (String(h).toLowerCase().indexOf(q) !== -1) hits.push(odGsRow(T('gs-hist', 'Dork-historik'), String(h), '', function(){ odGsUseDork(String(h)); }));
            }); } catch(e){}
            try { (JSON.parse(odLsGet('od-net-history') || '[]') || []).forEach(function(nn){
                if (String(nn).toLowerCase().indexOf(q) !== -1) hits.push(odGsRow(T('gs-net', 'Netværk'), String(nn), '', function(){ odGsUseNet(String(nn)); }));
            }); } catch(e){}
            if (!hits.length) { out.innerHTML = '<p style="font-size:12.5px;color:var(--text-muted);">' + esc(T('gs-nores', 'Ingen treffere – prøv et andet ord.')) + '</p>'; return; }
            out.innerHTML = hits.join('');
        }
        function odGsUseDork(d){ var o = document.getElementById('dork-output'); if (o) { o.textContent = d; o.setAttribute('data-active', 'true'); o.hidden = false; try { o.dispatchEvent(new Event('input', { bubbles: true })); } catch(e){} } if (typeof skiftFane === 'function') { try { skiftFane('generator-tab', document.querySelector('#tab-list li')); } catch(e){} } if (typeof odToast === 'function') odToast(odCaseI18N('fav-applied', 'Dork lagt i søgefeltet'), 'ok'); }
        function odGsUseNet(nn){ var o = document.getElementById('od-net-input'); if (o) { o.value = nn; try { o.dispatchEvent(new Event('input', { bubbles: true })); } catch(e){} } }
        window.odGlobalSearch = odGlobalSearch;
        window.odGsUseDork = odGsUseDork; window.odGsUseNet = odGsUseNet;

          window.EXTRA = EXTRA;
          var L = ['en']; /* English only */
          Object.keys(EXTRA).forEach(function(k){
            if (translations.en && !Object.prototype.hasOwnProperty.call(translations.en, k)) {
              var v = EXTRA[k];
              translations.en[k] = (typeof v === 'string') ? v : (v && v.en);
            }
          });
        /* v9.363: nye OSINT-presets – oversættelser for alle sprog */
        var OD_PRESET_I18N = {
            "opt-githubactions": "GitHub Actions workflows",
            "opt-ansiblevault": "Ansible Vault files",
            "opt-helmvalues": "Helm values.yaml with secrets",
            "opt-cloudformation": "AWS CloudFormation templates",
            "opt-bearer": "Bearer tokens in headers",
            "opt-xapikey": "X-API-KEY headers",
            "opt-openapijson": "Raw OpenAPI spec",
            "opt-asmx": "SOAP .asmx services",
            "opt-openaikey": "OpenAI API keys",
            "opt-anthropickey": "Anthropic API keys",
            "opt-slackwebhook": "Slack incoming webhooks",
            "opt-discordwebhook": "Discord webhooks",
            "opt-telegramtoken": "Telegram bot tokens",
            "opt-pypitoken": "PyPI upload tokens",
            "opt-digitalocean": "DigitalOcean API tokens",
            "opt-redis": "Redis consoles",
            "opt-couchdb": "CouchDB Fauxton",
            "opt-influxdb": "InfluxDB dashboards",
            "opt-rabbitmq": "RabbitMQ Management",
            "opt-buildkite": "Buildkite dashboards",
            "opt-concourse": "Concourse CI",
            "opt-jira": "Jira login",
            "opt-nexus": "Sonatype Nexus",
            "opt-portainer": "Portainer container console",
            "opt-shodan": "Shodan host lookups",
            "opt-censys": "Censys searches",
            "opt-urlscan": "URLScan.io results",
            "opt-apachestatus": "Apache server-status",
            "opt-dkim": "DKIM keys (v=DKIM1)",
            "opt-actuator": "Spring Actuator /env",
            "opt-dockerapi": "Docker API (containers/json)",
            "opt-djangodebug": "Django DEBUG=True",
            "opt-jenkinsscript": "Jenkins script console",
            "opt-opencorporates": "OpenCorporates",
            "opt-opensanctions": "OpenSanctions",
            "opt-bluesky": "Bluesky profiles",
            "opt-threads": "Threads profiles",
            "opt-orcid": "ORCID researcher profiles",
            "opt-arxiv": "arXiv preprints",
            "opt-wayback": "Wayback Machine"
        };
        Object.keys(OD_PRESET_I18N).forEach(function(k){
          if (translations.en && typeof OD_PRESET_I18N[k] === 'string') translations.en[k] = OD_PRESET_I18N[k];
        });
        /* v9.364: anden batch OSINT-presets – oversættelser */
        var OD_PRESET_I18N2 = {
            "opt-tech-wappalyzer": "Wappalyzer technology lookup",
            "opt-tech-builtwith": "BuiltWith technology lookup",
            "opt-tech-netcraft": "Netcraft site reports",
            "opt-ti-otx": "AlienVault OTX",
            "opt-ti-urlhaus": "URLhaus malware URLs",
            "opt-ti-malwarebazaar": "MalwareBazaar samples",
            "opt-ti-threatfox": "ThreatFox IOCs",
            "opt-ti-misp": "MISP threat intel",
            "opt-username-whatsmyname": "Username: WhatsMyName",
            "opt-username-namechk": "Username: Namechk",
            "opt-username-sherlock": "Username: Sherlock",
            "opt-username-blackbird": "Username: Blackbird",
            "opt-breach-hibp": "Have I Been Pwned",
            "opt-breach-dehashed": "DeHashed leak search",
            "opt-breach-intelx": "Intelligence X",
            "opt-breach-leakcheck": "LeakCheck",
            "opt-breach-snusbase": "Snusbase",
            "opt-breach-breachdirectory": "BreachDirectory",
            "opt-dark-ahmia": "Ahmia onion search",
            "opt-dark-torch": "Torch onion search",
            "opt-soc-vk": "VK profiles",
            "opt-soc-weibo": "Weibo profiles",
            "opt-soc-truth": "Truth Social profiles",
            "opt-soc-gab": "Gab profiles",
            "opt-soc-parler": "Parler profiles",
            "opt-soc-pinterest": "Pinterest profiles",
            "opt-soc-youtube": "YouTube channels",
            "opt-soc-twitch": "Twitch channels",
            "opt-soc-snapchat": "Snapchat profiles",
            "opt-chat-whatsapp": "WhatsApp links",
            "opt-chat-signal": "Signal group links",
            "opt-chat-matrix": "Matrix links",
            "opt-chat-element": "Element clients",
            "opt-mail-hunter": "Hunter.io domain search",
            "opt-mail-emailrep": "EmailRep reputation",
            "opt-mail-epieos": "Epieos email lookup",
            "opt-mail-ghunt": "GHunt (Google account)",
            "opt-mail-holehe": "Holehe (email accounts)",
            "opt-crypto-etherscan": "Etherscan addresses",
            "opt-crypto-bscscan": "BscScan addresses",
            "opt-crypto-blockchaincom": "Blockchain.com explorer",
            "opt-crypto-solscan": "Solscan addresses",
            "opt-crypto-mempool": "mempool.space",
            "opt-crypto-bitcoinabuse": "Bitcoin Abuse reports",
            "opt-trans-flightradar": "Flightradar24",
            "opt-trans-marinetraffic": "MarineTraffic",
            "opt-trans-vesselfinder": "VesselFinder",
            "opt-trans-opensky": "OpenSky Network",
            "opt-trans-adsb": "ADS-B Exchange",
            "opt-trans-shipspotting": "ShipSpotting",
            "opt-legal-gleif": "GLEIF LEI lookup",
            "opt-legal-ofac": "OFAC sanctions search",
            "opt-legal-eusanctions": "EU Sanctions Map",
            "opt-legal-interpol": "Interpol Red Notices",
            "opt-legal-courtlistener": "CourtListener",
            "opt-legal-eurlex": "EUR-Lex",
            "opt-legal-case-law": "FindLaw Case Law",
            "opt-legal-pacer": "PACER court records",
            "opt-dns-securitytrails": "SecurityTrails",
            "opt-dns-dnsdumpster": "DNSDumpster",
            "opt-dns-viewdns": "ViewDNS tools",
            "opt-dns-hackertarget": "HackerTarget lookups",
            "opt-dns-ripestat": "RIPEstat",
            "opt-dns-bgp-he": "BGP.he.net",
            "opt-db-mongodb-atlas": "MongoDB Atlas",
            "opt-db-couchbase": "Couchbase consoles",
            "opt-db-neo4j": "Neo4j Browser",
            "opt-cloud-r2": "Cloudflare R2 storage",
            "opt-cloud-do-spaces": "DigitalOcean Spaces",
            "opt-cloud-b2": "Backblaze B2",
            "opt-cloud-oss": "Alibaba OSS buckets",
            "opt-cloud-heroku": "Heroku config with keys",
            "opt-sec-cloudflare": "Cloudflare API tokens",
            "opt-sec-dockerhub": "Docker Hub PAT (dckr_pat_)",
            "opt-sec-hf": "Hugging Face tokens (hf_)",
            "opt-sec-twilio": "Twilio auth tokens",
            "opt-sec-mailgun": "Mailgun API keys",
            "opt-sec-mailchimp": "Mailchimp API keys",
            "opt-sec-square": "Square access tokens",
            "opt-iot-dahua": "Dahua cameras",
            "opt-iot-hikvision": "Hikvision cameras",
            "opt-iot-nvr": "NVR recorders",
            "opt-iot-blueiris": "Blue Iris surveillance",
            "opt-vuln-gitconfig": "Exposed .git/config",
            "opt-vuln-heapdump": "Spring /actuator/heapdump",
            "opt-vuln-k8sapi": "Kubernetes API (:6443)",
            "opt-vuln-redisinfo": "Redis INFO output",
            "opt-login-rancher": "Rancher dashboards",
            "opt-login-guacamole": "Apache Guacamole",
            "opt-login-vault": "HashiCorp Vault UI",
            "opt-ecom-shopifyjson": "Shopify products.json",
            "opt-ecom-wooapi": "WooCommerce REST API",
            "opt-ecom-magentoapi": "Magento REST API",
            "opt-wc-insecam": "Insecam directory",
            "opt-wc-earthcam": "EarthCam",
            "opt-wc-skyline": "SkylineWebcams",
            "opt-wc-windy": "Windy webcams",
            "opt-ds-datagov": "Data.gov datasets",
            "opt-ds-europa": "EU Open Data Portal",
            "opt-he-clinicaltrials": "ClinicalTrials.gov",
            "opt-he-pubmed": "PubMed",
            "opt-he-fda": "FDA approvals",
            "opt-prop-zillow": "Zillow listings",
            "opt-prop-rightmove": "Rightmove listings",
            "opt-prop-idealista": "Idealista listings",
            "opt-prop-boligsiden": "Boligsiden listings",
            "opt-prop-finn": "Finn.no listings",
            "opt-ph-truecaller": "Truecaller",
            "opt-ph-numlookup": "NumLookup",
            "opt-ph-freecarrier": "FreeCarrierLookup",
            "opt-per-researchgate": "ResearchGate profiles",
            "opt-per-scholar": "Google Scholar profiles",
            "opt-per-whitepages": "Whitepages",
            "opt-per-truepeoplesearch": "TruePeopleSearch",
            "opt-ar-commoncrawl": "Common Crawl index",
            "opt-ar-archive-today": "archive.today",
            "opt-ac-semanticscholar": "Semantic Scholar",
            "opt-ac-ssrn": "SSRN preprints",
            "opt-med-soundcloud": "SoundCloud",
            "opt-med-bandcamp": "Bandcamp",
            "opt-med-vimeo": "Vimeo",
            "opt-code-sourcegraph": "Sourcegraph code",
            "opt-code-grepapp": "grep.app code search",
            "opt-code-huggingface": "Hugging Face models",
            "opt-paste-pasteee": "paste.ee",
            "opt-paste-dpaste": "dpaste",
            "opt-paste-0x0": "0x0.st",
            "opt-geo-mapillary": "Mapillary imagery",
            "opt-geo-kartaview": "KartaView imagery",
            "opt-geo-overpass-turbo": "Overpass Turbo",
            "opt-geo-wikimapia": "Wikimapia",
            "opt-files-htpasswd": "Exposed .htpasswd",
            "opt-files-awscredentials": "AWS credentials files",
            "opt-dirlisting": "Directory listings (\"parent directory\")",
            "opt-accesslog": "Web server access.log",
            "opt-errorlog": "Web server error.log",
            "opt-robotstxt": "robots.txt (disclosed paths)",
            "opt-sitemapxml": "sitemap.xml",
            "opt-securitytxt": "security.txt / .well-known",
            "opt-installphp": "Exposed install/setup files",
            "opt-wpuploads": "WordPress wp-content/uploads",
            "opt-htaccess": "Exposed .htaccess files",
            "opt-usersql": "User/SQL dumps (users.sql)",
            "opt-usercsv": "CSV with usernames/emails",
            "opt-sqlmysql": "MySQL error messages (Warning: mysql_)",
            "opt-sqlodbc": "ODBC/MSSQL error messages",
            "opt-sqlpg": "PostgreSQL error messages",
            "opt-phperrors": "PHP fatal/warning errors",
            "opt-api-graphql-introspection": "GraphQL introspection",
            "opt-mil-nato-doc": "NATO RESTRICTED documents",
            "opt-wb-openleaks": "OpenLeaks",
            "opt-webshell": "Suspicious webshell files (defensive)",
            "opt-c99shell": "C99/R57/WSO shell footprints",
            "opt-uploadshell": "Uploads with executable scripts",
            "opt-vulninstall": "Old install/setup scripts",
            "opt-vulnphpmyadmin": "Exposed phpMyAdmin/setup",
            "opt-vulnconfig": "Web.config / app.config exposure",
            "opt-userlog": "Log files with usernames/passwords",
            "opt-passwdfile": "Exposed passwd/shadow files",
            "opt-webconfigcred": "web.config with credentials"
        };
        Object.keys(OD_PRESET_I18N2).forEach(function(k){
          if (translations.en && typeof OD_PRESET_I18N2[k] === 'string') translations.en[k] = OD_PRESET_I18N2[k];
        });
        /* v9.477: Diagnostics-oversættelser */
        var OD_DIAG_I18N = {"tab-diag":"Diagnostics","diag-title":"System diagnostics","diag-sub":"Runs automatic checks of presets, translations, counters, dependencies, tooltips and runtime errors. Everything runs locally.","diag-run":"Run diagnostics","diag-copy":"Copy report","diag-copied":"Report copied","diag-empty":"No report yet – run the diagnostics.","diag-report":"HUGIN DIAGNOSTICS","diag-time":"Run","diag-status-ok":"OK","diag-status-warn":"WARNING","diag-status-fail":"FAIL","diag-sec-presets":"Presets","diag-sec-i18n":"Translations","diag-sec-dom":"Counters & DOM","diag-sec-deps":"Dependencies & offline","diag-sec-runtime":"Runtime errors","diag-sec-tooltip":"Tooltip contrast","diag-check-handlers":"Preset options ↔ switch handlers","diag-check-dupes":"Duplicate presets","diag-check-i18n-presets":"Preset translations","diag-check-i18n-ui":"UI translations","diag-check-counts":"Badge and DOM counters","diag-check-ext":"No external load resources","diag-check-libs":"Inlined JS libraries","diag-check-fonts":"Inlined fonts","diag-check-errors":"JavaScript errors","diag-check-tooltip":"Top-bar tooltips","diag-check-core":"Core functions","diag-check-storage":"localStorage","diag-ok":"Everything looks good.","diag-missing":"Missing: ","diag-extra":"Handler without option: ","diag-dupes":"Duplicates: ","diag-partial":"Missing in some languages (falls back): ","diag-bad":"Mismatch: ","diag-too-many":"… and {n} more","diag-ext-bad":"External load resources: ","diag-libs-bad":"Missing: ","diag-tooltip-bad":"Old tooltip background found: ","diag-core-bad":"Missing: ","diag-errors-bad":"Recorded errors: ","diag-dict-fail":"Could not read the translations object.","diag-badge-split":"od-preset-count: split spans missing","diag-legacy-selftest":"Run setup self-test"};
        Object.keys(OD_DIAG_I18N).forEach(function(k){
          if (translations.en && !Object.prototype.hasOwnProperty.call(translations.en,k) && typeof OD_DIAG_I18N[k] === 'string') translations.en[k] = OD_DIAG_I18N[k];
        });
        var OD_VAULT_I18N = {"vault-off":"Vault: off","vault-locked":"Vault: locked","vault-open":"Vault: open","vault-pw":"Choose a vault password (min. 8 characters):","vault-pw2":"Repeat the password:","vault-unlock-pw":"Vault password:","vault-short":"The password must be at least 8 characters","vault-mismatch":"The passwords do not match","vault-wrong":"Wrong password","vault-enabled":"Encrypted vault enabled","vault-unlocked":"Vault unlocked","vault-locked-msg":"Vault locked","vault-disabled":"Vault disabled","vault-disable-confirm":"Disable the encrypted vault? The keys will be removed from this browser.","vault-empty":"No vault found","vault-active":"Encrypted vault active","vault-auto-lock":"Auto-lock","vault-disable":"Disable","vault-storage-fail":"Could not save the vault (storage?)","vault-enable-warn":"WARNING: The password CANNOT be recovered. If you forget it, your API keys and signing key are lost forever. Take a backup right after enabling the vault. Continue?","vault-backup-offer":"Take an encrypted backup of the vault now? It can be restored on another machine with the same password.","vault-backup":"Backup","vault-restore":"Restore backup","vault-backup-saved":"Encrypted backup saved – store it safely","vault-backup-overwrite":"A vault already exists in this browser. Replace it with the backup?","vault-backup-restored":"Backup restored – the vault is open","vault-backup-badfile":"The file is not a Hugin vault backup"};
        Object.keys(OD_VAULT_I18N).forEach(function(k){
          if (translations.en && !Object.prototype.hasOwnProperty.call(translations.en,k) && typeof OD_VAULT_I18N[k] === 'string') translations.en[k] = OD_VAULT_I18N[k];
        });
        /* v9.290: ens rettelser af generiske labels – produktnavne og filformater bevares */
        var OD_LABEL_FIX = {
        "grp-api":"API & Endpoints",
        "grp-cicd":"CI/CD & Source Control",
        "grp-cloud":"Cloud & DevOps",
        "grp-chrono":"Chronolocation & Verification",
        "grp-sanc":"Sanctions & Financial Crime",
        "grp-tender":"Tenders & Public Procurement",
        "grp-meta":"Document Metadata & Image Traces",
        "grp-db":"Database & CMS",
        "grp-login":"Login & Administration",
        "grp-recon":"Recon & Threat Intelligence",
        "grp-secrets":"Secrets & Credentials",
        "opt-admin":"Admin Panels",
        "opt-clientsecret":"OAuth client secrets",
        "opt-dbconn":"Database Connection Strings",
        "opt-sqldump":"SQL Database Dumps",
        "opt-legal-beneficial":"Beneficial ownership",
        "opt-vuln-error":"Fatal errors / stack traces",
        "opt-vuln-xxe":"XXE (DOCTYPE in XML)",
        "opt-s3":"AWS S3 Buckets",
        "opt-azureblob":"Azure Blob Storage",
        "opt-gcsbucket":"Google Cloud Storage",
        "opt-grafana":"Grafana Dashboard",
        "opt-k8sdash":"Kubernetes Dashboard",
        "opt-kibana":"Kibana Interface",
        "opt-swagger":"Swagger / OpenAPI UI",
        "opt-graphql":"GraphQL Endpoints",
        "opt-postman":"Postman Collections",
        "opt-jenkinslogs":"Jenkins Build Logs",
        "opt-k8s":"Kubernetes / Docker Secrets",
        "opt-mqtt":"MQTT Broker / IoT Message Queues",
        "opt-vt":"VirusTotal Domain API",
        "opt-tfstate":"Terraform State (.tfstate)",
        "opt-gitlab":"Self-hosted GitLab",
        "opt-oci":"Oracle Cloud configs",
        "opt-ac-preprint":"Preprints",
        "opt-ha":"Home Assistant / Smart Home Hubs"
        };
        window.OD_LABEL_FIX = OD_LABEL_FIX;
          Object.keys(OD_LABEL_FIX).forEach(function(k){
            ['da','en','de','es','zh','ru'].forEach(function(l){
              if (translations[l] && OD_LABEL_FIX[k][l]) translations[l][k] = OD_LABEL_FIX[k][l];
            });
          });

        })();

        /* ===== CHANGELOG (v8.18) ===== */
        const OD_CHANGELOG = { "en": [
    {"v":"9.693","date":"2026-12-16","t":"UI/UX optimization pass: compact top bar with a single-row scrollable tab strip and slim status banner, per-tab tool filter with Expand all / Collapse all and default-open primary tool, clearer button hierarchy with Copy/Export dropdown menus and one primary action per card, readable typography and larger click targets (inputs, checkboxes, pin buttons), less repeated chrome with one heading per tab and dashboard KPI/statistics first, plus guided empty states for My Pins, AI Agent starter prompts with real toggle switches, Connection Graph guidance and Case Management empty-state cleanup."},
    {"v":"9.692","date":"2026-12-15","t":"Documentation: the in-app Documentation tab now includes a dedicated Collaboration & local helper section (all five panel tabs, roles, per-case access, field-level merge conflicts, version history, E2E encrypted sync, invites, presence, comments/mentions/attachments, notifications, task assignees and My tasks, reports, audit filters/CSV/JSON, offline dirty queue, leave/transfer/delete team and helper server v5.4 /collab endpoints), and the overview lists a matching Collaboration & local helper card. Hugin_features_EN.txt and README are updated for v9.692 and Hugin_features_EN.pdf has been regenerated in English from the updated feature list."},
    {"v":"9.691","date":"2026-12-15","t":"Complete collaboration suite and helper server v5.4: built-in realtime workspace and presence endpoints (/collab/workspace, /collab/presence, optional encrypted envelopes, collab capability); field-level case merge with conflict list (Keep mine / Keep remote / Merge values) and per-case version history with restore; E2E encrypted workspace sync (AES-GCM + PBKDF2 passphrase), invite link/code generation and join flow; remote presence and soft editing lock via the helper server; collaboration notifications (mentions, reports and assigned tasks use odToast and optional browser notifications); team-member task assignee suggestions plus My tasks in Overview; reports, tombstones, shared plugins and My Tab resources in workspace sync/export/import; comment attachments, edit and delete; activity audit member filter with CSV and JSON export; Leave team and owner Transfer ownership; offline dirty queue with pending-sync indicators, auto retry and online sync."},
    {"v":"9.690","date":"2026-12-15","t":"Collaboration Team tab: every other member row now has an explicit Report button (any role) and workspace owners also get a red Delete member button. Reporting opens a reason prompt, stores the report locally under hugin_collab_reports_v1, logs it in the activity feed and shows an Open reports counter in Overview. Owners see all reports and can Resolve report (green) or Delete report; other members see their own reports. Deleting the team also clears member reports."},
    {"v":"9.689","date":"2026-12-15","t":"Collaboration Team tab now has a Delete team action: owner-only with a danger confirmation, it resets the workspace to just the current owner, removes other members and roles, clears per-case access settings, reads, tombstones, presence and workspace sync configuration, and starts a fresh activity log. Cases, comments and findings stay in Case Management."},
    {"v":"9.688","date":"2026-12-15","t":"The Collaboration panel is now split into five focused tabs - Overview (summary stats, identity, live presence), Team, Case, Comments (with unread badge) and Sync & log - with sticky tab navigation, arrow-key switching, remembered last tab and automatic Comments opening when unread comments exist. The Assign to active case button is green like the other positive actions. All approval buttons are green: AI Agent Approve and Approve all now share the green success style, and desktop confirm/OK dialog buttons are green (danger confirmations stay red)."},
    {"v":"9.687","date":"2026-12-15","t":"Collaboration follow-ups: comments with @mentions on cases and findings, mention highlighting and an unread comment badge on the top-bar icon with per-member read state; per-case access roles (No access/Viewer/Editor/Owner) with a restriction toggle managed by workspace owners or case owners while workspace viewers stay read-only, plus single-case export with team context; live presence showing each online member tab, case and editing status plus a soft editing warning when another tab edits the active case. Comments and access settings travel with cases through live tabs, workspace endpoint sync and .hugin-collab.json export/import."},
    {"v":"9.686","date":"2026-12-15","t":"Desktop wrapper automation: the Electron app now extracts the embedded local helper server (v5.3) from Hugin.html into its user-data folder, detects Python 3 (including common macOS/Windows locations and the HUGIN_PYTHON override), starts the helper automatically on launch and stops it when the app quits. An already running helper is reused without being stopped; HUGIN_NO_HELPER=1 disables the automatic helper and HUGIN_DESKTOP_DEBUG=1 logs its lifecycle. helper-server.js is included in packaged desktop builds."},
    {"v":"9.685","date":"2026-12-15","t":"Collaboration profile photos: each active member can upload a profile photo in the Collaboration panel. The image is cropped and resized locally to a 128x128 JPEG avatar (max 8 MB input, stored on the team member) and shown in the identity card, team list and activity log; Remove photo returns to coloured initials. Photos sync with the team across tabs, workspace endpoint sync and .hugin-collab.json export/import."},
    {"v":"9.684","date":"2026-12-15","t":"The Collaboration button in the top bar now sits directly before the Hugin OS (desktop mode) button and uses the same hover/focus tooltip style as the other top-bar buttons."},
    {"v":"9.683","date":"2026-12-15","t":"Collaboration: a top-bar team icon opens the Collaboration panel with team members and Owner/Editor/Viewer roles, an active user per tab, read-only enforcement for Viewers, active-case owner assignment, live cross-tab case/team sync and an activity log. For different machines, connect a JSON workspace endpoint (GET returns the workspace, POST saves it; optional bearer key, newer updatedAt wins, deletions tracked with tombstones) or export/import the workspace as .hugin-collab.json. Owners manage roles and members; editors edit cases; viewers can browse, export and sync but cannot modify cases."},
    {"v":"9.682","date":"2026-12-15","t":"Dork tips now ship with 76 concept dictionaries (cloud/code, web/databases, secrets/vulnerabilities, identity, finance/business/government, network/IoT and travel/transport) with cleaner prefix and phrase matching so short terms such as cv and cve do not collide. The local helper server dependency is clearer and easier to automate: a Local helper server card shows live status and a capability matrix, shares one server URL with the email and active scanner cards, adds dependency pills and Start/Stop Server toggles, copies the start command and downloads .sh/.bat launchers. Helper server v5.3 adds --port, --control-port, --status, --version and --quiet plus HUGIN_PORT/HUGIN_CTRL_PORT, a working control /stop (the watchdog no longer restarts after a manual stop) and /start recovery."},
    {"v":"9.681","date":"2026-12-15","t":"Active network scanning and plugins: Network & domain now includes an Active network scanner (local helper server v5.2) with TCP port scanning, banner grabbing and an FTP/SFTP browser, and a new Plugins tool group lets you add custom search engines to the engine wall and custom lookup tools that open URLs or fetch responses with templated URLs, headers and bodies. Plugins are stored locally and can be exported or imported as JSON. The downloadable helper server now exposes /net_ports, /net_banner, /net_ftp and /net_sftp on 127.0.0.1:8666 (SFTP needs pip install paramiko)."},
    {"v":"9.680","date":"2026-12-15","t":"Dork tips: typing ftp now suggests inurl:/ftp/, intitle:\"index of\" ftp and ftp:// so open FTP indexes are one click away."},
    {"v":"9.679","date":"2026-12-15","t":"Dork tips now follow every input while you type. Keyword concepts match on a prefix (typing conf already suggests the confidential operators), and any word gets generic refinements such as intitle:\"word\", intext:\"word\" and inurl:word - plus site:domain and \"@domain\" when the word looks like a domain."},
    {"v":"9.678","date":"2026-12-15","t":"Dork tips are now keyword-driven: type a concept such as confidential, leaks, password, camera, backup or github in the dork field and matching operators are suggested below it (site:.gov, site:.mil, inurl:leaks, filetype:pdf ...). Click a chip to append it to the dork. The existing filetype-family and allintitle/allinurl hints are unchanged."},
    {"v":"9.677","date":"2026-12-14","t":"Hugin OS 0.16: the three corner widgets now do something when you click them. Time opens the Win7 calendar again, Cases jumps to Case management, and Windows opens a virtual-desktops overview where you can switch desktop, move the active window or add a new desktop. Clicking a widget no longer starts a desktop selection."},
    {"v":"9.676","date":"2026-12-14","t":"Hugin OS 0.15: virtual desktops and Explorer. The dock has a pager - add up to six desktops, switch with a click or Ctrl+Alt+Left/Right, and right-click a pager button to move the active window there or remove the desktop. \"Computer (Explorer)\" in the Start search opens a window listing the desktop categories, shortcuts and Recycle Bin with live search, sorting and recent apps. The window stack is also pruned when folder windows close, so paging and the switcher stay accurate. Hovering a dock icon now shows a Win7-style preview of the app with its open function windows and blocks - click an entry to jump to it - and the dock tooltip steps aside while the preview is open."},
    {"v":"9.675","date":"2026-12-14","t":"Hugin OS 0.14: categories can now be nested. Drag one category icon onto another to put it inside, open the parent and click the nested category - the window has breadcrumbs and a Back button. Deleting a parent returns its nested categories to the desktop, and the stored data is guarded against loops and duplicates."},
    {"v":"9.674","date":"2026-12-14","t":"Hugin OS 0.13: fix - context menus opened at the dock (such as the + add-app menu) were drawn behind the dock. The menu layer now sits above the dock and the windows, but still below the Start menu and dialogs."},
    {"v":"9.673","date":"2026-12-14","t":"Hugin OS 0.12: personalization and window extras. Choose your own wallpaper image (stored locally), set an accent colour, switch on high contrast or reduced motion, and save the whole look as a named theme (Midnight, Aurora, Frost and Ember are built in). The window system menu (Alt+Space) can keep a window always on top or set its opacity, and the lock screen can be protected with an optional 4-8 digit PIN."},
    {"v":"9.672","date":"2026-12-14","t":"Hugin OS 0.11: more Start and window tools. The Start menu shows recent apps, its search also finds OS commands (lock, reload, show desktop, cascade/tile windows, widgets, wallpaper, dock appearance...), and the Start menu has a Reload Hugin action. You can pick which desktop widgets are shown, arrange all windows with Cascade or Tile from the desktop menu, and press Win+L to lock the screen."},
    {"v":"9.671","date":"2026-12-14","t":"Hugin OS 0.10: the dock is now adjustable. Right-click it and choose Dock appearance to set the icon size from 40 to 72 px and switch the macOS-style hover magnification on or off - icons grow smoothly towards the pointer. Both settings are stored with the rest of the dock configuration."},
    {"v":"9.670","date":"2026-12-14","t":"Hugin OS 0.9: windows opened from the dock (and every other desktop window) now use 50% glass transparency for the frame, title bar and body, so the wallpaper shows through. Icon tiles, labels and the Windows 7 module content keep their own opaque surfaces, so nothing becomes harder to read. The dock can now be customised directly: every dock icon shows a small x on hover to remove it, and the + button is always available to add an app back."},
    {"v":"9.669","date":"2026-12-14","t":"Hugin OS 0.8: the Recycle Bin can now be dragged around the desktop like the other icons, and it remembers where you put it (stored locally). Dropping shortcuts and windows on it still works exactly as before."},
    {"v":"9.668","date":"2026-12-14","t":"Hugin OS 0.7: the three desktop widgets in the top-right corner (time, cases, windows) now match the glassy icon style - layered specular highlights, a top sheen, inner depth, stronger blur and a coloured hover glow. Each widget has its own accent: cyan for the clock, amber for cases and green for windows."},
    {"v":"9.667","date":"2026-12-14","t":"Hugin OS 0.6: all OS icons are glossier - dock, Start menu, taskbar, window titles, block tiles, desktop shortcuts, categories, Recycle Bin and window switcher now share a glass finish with layered highlights, depth shadows, stronger symbol contrast and a hover glow. Motion is disabled under prefers-reduced-motion."},
    {"v":"9.666","date":"2026-12-14","t":"Hugin OS 0.5: the top-right corner of the desktop is now minimal - only the Exit desktop button remains. The window switcher is still on Alt+` (and in the Start menu), and the notification centre is still available from the Start menu; their corner icons are removed. Nothing else changes."},
    {"v":"9.665","date":"2026-12-14","t":"Hugin OS 0.4: the wallpaper now fits the screen by default, so the HUGIN OSINT wordmark is never cropped (Fill, Stretch, Center and Tile are still available, along with the 50% transparency). The dock is cleaned up: the Windows-style Start orb, the Wi-Fi and speaker icons and the clock/calendar are removed, so it only holds your apps, running-window buttons and Show desktop. The Start menu is still available with Ctrl+Esc or the Windows key (lock screen, About, dock settings and exit included), and dock buttons no longer start a dock drag by accident."},
    {"v":"9.664","date":"2026-12-13","t":"Hugin OS 0.3: the wallpaper now follows your settings. Right-click the desktop and choose Personalize wallpaper to switch between fill (crop), fit, stretch, center and tile, set the transparency (50% by default) or hide the wallpaper entirely. Changes preview live, are remembered in this browser, and the background re-adapts automatically whenever the window or screen size changes. The About view now lists the OS version and the app version separately, and version lines in the update panel and the boot loader read e.g. 9.664 / OS 0.3."},
    {"v":"9.663","date":"2026-12-13","t":"Hugin OS 0.2: the desktop now uses the Hugin OSINT key art as its wallpaper - the raven, globe and network artwork with the wordmark, embedded in the file as WebP so Hugin stays self-contained. The artwork scales to any screen with cover cropping and the old translucent brand text is hidden because the artwork carries the wordmark."},
    {"v":"9.662","date":"2026-12-13","t":"Hugin OS 0.1: the desktop shell now has its own version number and behaves more like a real OS. Alt+F4, Alt+Space and the Windows-key shortcuts manage windows, the taskbar button minimizes the focused app, snapped windows hide their resize grips and inactive title bars are dimmed. Windows reopen with their position, size, snap and minimized state after leaving the desktop or reloading. The tray gained network status and a volume flyout, the Start menu can lock the screen, and the desktop supports rubber-band multi-select, group dragging, Ctrl+A, Delete, arrow-key navigation, auto arrange, align to grid, sort, F2 rename and Properties for shortcuts."},
    {"v":"9.661","date":"2026-12-13","t":"The desktop dock is now a real taskbar: a Start orb with a Start menu (Ctrl+Esc), live search across every app and function, buttons for running and minimized windows, a Show desktop strip, and a clock in the tray that opens a Win7 calendar. Everything is keyboard accessible."},
    {"v":"9.660","date":"2026-12-13","t":"The desktop is now a complete OS skin, not a frame around the dark Hugin theme: everything inside a Win7 window is restyled as a native Windows 7 application with light Aero surfaces, Segoe UI, glass-blue card headers, classic 3px buttons, white inputs with blue focus rings, and light tables, scrollbars and log panels. The dock, window frames and dialogs keep their glass look."},
    {"v":"9.659","date":"2026-12-13","t":"Desktop mode now feels like an OS: Aero Snap (drag a window to the left/right edge for a split screen, to the top to maximize, double-click the title bar to restore), a window switcher on Alt+` or the task button, a notification centre that keeps every toast with an unread badge, and translucent desktop widgets for time, cases and open windows."},
    {"v":"9.658","date":"2026-12-13","t":"Documentation: the README and the in-app feature list now describe the optional Windows 7-style desktop mode, its dock, shortcuts, categories and Win7 dialogs."},
    {"v":"9.657","date":"2026-12-13","t":"Modules that call a native browser alert, confirm or prompt now get a Win7-styled dialog inside the desktop instead: OK/Cancel with a red danger variant, password fields, Enter to accept and Esc to cancel, so the OS look is never broken by grey browser boxes."},
    {"v":"9.656","date":"2026-12-13","t":"Dock customisation: drag dock icons to reorder them, right-click to remove an app and use + to add it back, and drag the whole dock to any screen edge (bottom, top, left or right) where it snaps in place and is remembered."},
        {"v":"9.655","date":"2026-12-13","t":"Right-click the desktop to create a category (folder). Drag shortcuts or function icons into it to group them; categories are saved locally, can be renamed, dragged and sent to the Recycle Bin, which returns their shortcuts to the desktop."},
        {"v":"9.654","date":"2026-12-13","t":"Desktop shortcuts now open their function with a single click instead of a double-click; dragging still moves them and the Recycle Bin still removes them."},
        {"v":"9.653","date":"2026-12-13","t":"The desktop-mode button tooltip now reads Hugin OS style."},
        {"v":"9.652","date":"2026-12-13","t":"The desktop-mode button in the top bar, left of About, now shows the tooltip Hugin OS."},
    
        {"v":"9.651","date":"2026-12-12","t":"Drag individual function icons from a category window onto the desktop to keep them as shortcuts (saved locally, movable, double-click to open). A permanent Recycle Bin restores a shortcut or a whole window to its original place in the category."},
    {"v":"9.650","date":"2026-12-12","t":"Sub-category icons in the desktop windows now each have their own colour from a 16-colour palette, so every tool is visually distinct; the module window that opens keeps the same accent colour."},
    {"v":"9.649","date":"2026-12-12","t":"Desktop shell icons now show what each block actually does: 88 blocks get 88 distinct symbols (camera for screenshot archive, fingerprint for hashes, flask for the OSINT lab, database for dataset search, and so on). Labels lose their count badges."}
  
  ]
};
