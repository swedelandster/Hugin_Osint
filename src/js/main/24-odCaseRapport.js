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
          var L = ['da','en','de','es','zh','ru'];
          Object.keys(EXTRA).forEach(function(k){
            L.forEach(function(l){
              if (translations[l] && !Object.prototype.hasOwnProperty.call(translations[l], k) && EXTRA[k][l]) {
                translations[l][k] = EXTRA[k][l];
              }
            });
          });
        /* v9.363: nye OSINT-presets – oversættelser for alle sprog */
        var OD_PRESET_I18N = {
            "opt-githubactions": {da:"GitHub Actions-workflows", en:"GitHub Actions workflows", de:"GitHub-Actions-Workflows", es:"Flujos de GitHub Actions", zh:"GitHub Actions 工作流", ru:"Workflows GitHub Actions"},
            "opt-ansiblevault": {da:"Ansible Vault-filer", en:"Ansible Vault files", de:"Ansible-Vault-Dateien", es:"Archivos Ansible Vault", zh:"Ansible Vault 文件", ru:"Файлы Ansible Vault"},
            "opt-helmvalues": {da:"Helm values.yaml med hemmeligheder", en:"Helm values.yaml with secrets", de:"Helm values.yaml mit Secrets", es:"Helm values.yaml con secretos", zh:"含机密的 Helm values.yaml", ru:"Helm values.yaml с секретами"},
            "opt-cloudformation": {da:"AWS CloudFormation-skabeloner", en:"AWS CloudFormation templates", de:"AWS-CloudFormation-Vorlagen", es:"Plantillas de AWS CloudFormation", zh:"AWS CloudFormation 模板", ru:"Шаблоны AWS CloudFormation"},
            "opt-bearer": {da:"Bearer-tokens i headers", en:"Bearer tokens in headers", de:"Bearer-Tokens in Headern", es:"Tokens Bearer en cabeceras", zh:"请求头中的 Bearer 令牌", ru:"Bearer-токены в заголовках"},
            "opt-xapikey": {da:"X-API-KEY-headere", en:"X-API-KEY headers", de:"X-API-KEY-Header", es:"Cabeceras X-API-KEY", zh:"X-API-KEY 请求头", ru:"Заголовки X-API-KEY"},
            "opt-openapijson": {da:"Rå OpenAPI-specifikation", en:"Raw OpenAPI spec", de:"Rohe OpenAPI-Spezifikation", es:"Especificación OpenAPI sin formato", zh:"原始 OpenAPI 规范", ru:"Исходная спецификация OpenAPI"},
            "opt-asmx": {da:"SOAP .asmx-tjenester", en:"SOAP .asmx services", de:"SOAP-.asmx-Dienste", es:"Servicios SOAP .asmx", zh:"SOAP .asmx 服务", ru:"SOAP-службы .asmx"},
            "opt-openaikey": {da:"OpenAI API-nøgler", en:"OpenAI API keys", de:"OpenAI-API-Schlüssel", es:"Claves API de OpenAI", zh:"OpenAI API 密钥", ru:"API-ключи OpenAI"},
            "opt-anthropickey": {da:"Anthropic API-nøgler", en:"Anthropic API keys", de:"Anthropic-API-Schlüssel", es:"Claves API de Anthropic", zh:"Anthropic API 密钥", ru:"API-ключи Anthropic"},
            "opt-slackwebhook": {da:"Slack incoming webhooks", en:"Slack incoming webhooks", de:"Slack-Incoming-Webhooks", es:"Webhooks entrantes de Slack", zh:"Slack 传入 Webhook", ru:"Входящие вебхуки Slack"},
            "opt-discordwebhook": {da:"Discord-webhooks", en:"Discord webhooks", de:"Discord-Webhooks", es:"Webhooks de Discord", zh:"Discord Webhook", ru:"Вебхуки Discord"},
            "opt-telegramtoken": {da:"Telegram bot-tokens", en:"Telegram bot tokens", de:"Telegram-Bot-Tokens", es:"Tokens de bots de Telegram", zh:"Telegram 机器人令牌", ru:"Токены Telegram-ботов"},
            "opt-pypitoken": {da:"PyPI upload-tokens", en:"PyPI upload tokens", de:"PyPI-Upload-Tokens", es:"Tokens de subida de PyPI", zh:"PyPI 上传令牌", ru:"Токены загрузки PyPI"},
            "opt-digitalocean": {da:"DigitalOcean API-tokens", en:"DigitalOcean API tokens", de:"DigitalOcean-API-Tokens", es:"Tokens API de DigitalOcean", zh:"DigitalOcean API 令牌", ru:"API-токены DigitalOcean"},
            "opt-redis": {da:"Redis-konsoller", en:"Redis consoles", de:"Redis-Konsolen", es:"Consolas Redis", zh:"Redis 控制台", ru:"Консоли Redis"},
            "opt-couchdb": {da:"CouchDB Fauxton", en:"CouchDB Fauxton", de:"CouchDB-Fauxton", es:"CouchDB Fauxton", zh:"CouchDB Fauxton", ru:"CouchDB Fauxton"},
            "opt-influxdb": {da:"InfluxDB-dashboards", en:"InfluxDB dashboards", de:"InfluxDB-Dashboards", es:"Paneles de InfluxDB", zh:"InfluxDB 仪表盘", ru:"Панели InfluxDB"},
            "opt-rabbitmq": {da:"RabbitMQ Management", en:"RabbitMQ Management", de:"RabbitMQ-Management", es:"RabbitMQ Management", zh:"RabbitMQ 管理界面", ru:"RabbitMQ Management"},
            "opt-buildkite": {da:"Buildkite-dashboards", en:"Buildkite dashboards", de:"Buildkite-Dashboards", es:"Paneles de Buildkite", zh:"Buildkite 仪表盘", ru:"Панели Buildkite"},
            "opt-concourse": {da:"Concourse CI", en:"Concourse CI", de:"Concourse CI", es:"Concourse CI", zh:"Concourse CI", ru:"Concourse CI"},
            "opt-jira": {da:"Jira-login", en:"Jira login", de:"Jira-Anmeldung", es:"Inicio de sesión de Jira", zh:"Jira 登录", ru:"Вход в Jira"},
            "opt-nexus": {da:"Sonatype Nexus", en:"Sonatype Nexus", de:"Sonatype Nexus", es:"Sonatype Nexus", zh:"Sonatype Nexus", ru:"Sonatype Nexus"},
            "opt-portainer": {da:"Portainer-containerkonsol", en:"Portainer container console", de:"Portainer-Konsole", es:"Consola de contenedores Portainer", zh:"Portainer 容器控制台", ru:"Консоль контейнеров Portainer"},
            "opt-shodan": {da:"Shodan-hostopslag", en:"Shodan host lookups", de:"Shodan-Host-Abfragen", es:"Consultas de host en Shodan", zh:"Shodan 主机查询", ru:"Поиск хостов Shodan"},
            "opt-censys": {da:"Censys-søgninger", en:"Censys searches", de:"Censys-Suchen", es:"Búsquedas en Censys", zh:"Censys 搜索", ru:"Поиск Censys"},
            "opt-urlscan": {da:"URLScan.io-resultater", en:"URLScan.io results", de:"URLScan.io-Ergebnisse", es:"Resultados de URLScan.io", zh:"URLScan.io 结果", ru:"Результаты URLScan.io"},
            "opt-apachestatus": {da:"Apache server-status", en:"Apache server-status", de:"Apache server-status", es:"Apache server-status", zh:"Apache server-status", ru:"Apache server-status"},
            "opt-dkim": {da:"DKIM-nøgler (v=DKIM1)", en:"DKIM keys (v=DKIM1)", de:"DKIM-Schlüssel (v=DKIM1)", es:"Claves DKIM (v=DKIM1)", zh:"DKIM 密钥（v=DKIM1）", ru:"Ключи DKIM (v=DKIM1)"},
            "opt-actuator": {da:"Spring Actuator /env", en:"Spring Actuator /env", de:"Spring Actuator /env", es:"Spring Actuator /env", zh:"Spring Actuator /env", ru:"Spring Actuator /env"},
            "opt-dockerapi": {da:"Docker API (containers/json)", en:"Docker API (containers/json)", de:"Docker-API (containers/json)", es:"API de Docker (containers/json)", zh:"Docker API（containers/json）", ru:"Docker API (containers/json)"},
            "opt-djangodebug": {da:"Django DEBUG=True", en:"Django DEBUG=True", de:"Django DEBUG=True", es:"Django DEBUG=True", zh:"Django DEBUG=True", ru:"Django DEBUG=True"},
            "opt-jenkinsscript": {da:"Jenkins script-konsol", en:"Jenkins script console", de:"Jenkins-Script-Konsole", es:"Consola de scripts de Jenkins", zh:"Jenkins 脚本控制台", ru:"Консоль скриптов Jenkins"},
            "opt-opencorporates": {da:"OpenCorporates", en:"OpenCorporates", de:"OpenCorporates", es:"OpenCorporates", zh:"OpenCorporates", ru:"OpenCorporates"},
            "opt-opensanctions": {da:"OpenSanctions", en:"OpenSanctions", de:"OpenSanctions", es:"OpenSanctions", zh:"OpenSanctions", ru:"OpenSanctions"},
            "opt-bluesky": {da:"Bluesky-profiler", en:"Bluesky profiles", de:"Bluesky-Profile", es:"Perfiles de Bluesky", zh:"Bluesky 个人主页", ru:"Профили Bluesky"},
            "opt-threads": {da:"Threads-profiler", en:"Threads profiles", de:"Threads-Profile", es:"Perfiles de Threads", zh:"Threads 个人主页", ru:"Профили Threads"},
            "opt-orcid": {da:"ORCID-forskerprofiler", en:"ORCID researcher profiles", de:"ORCID-Forscherprofile", es:"Perfiles de investigadores ORCID", zh:"ORCID 研究人员主页", ru:"Профили исследователей ORCID"},
            "opt-arxiv": {da:"arXiv-preprints", en:"arXiv preprints", de:"arXiv-Preprints", es:"Preprints de arXiv", zh:"arXiv 预印本", ru:"Препринты arXiv"},
            "opt-wayback": {da:"Wayback Machine", en:"Wayback Machine", de:"Wayback Machine", es:"Wayback Machine", zh:"Wayback Machine", ru:"Wayback Machine"}
        };
        Object.keys(OD_PRESET_I18N).forEach(function(k){
          L.forEach(function(l){ if (translations[l] && OD_PRESET_I18N[k][l]) translations[l][k] = OD_PRESET_I18N[k][l]; });
        });
        /* v9.364: anden batch OSINT-presets – oversættelser */
        var OD_PRESET_I18N2 = {
            "opt-tech-wappalyzer": {da:"Wappalyzer-teknologisøgning", en:"Wappalyzer technology lookup", de:"Wappalyzer technology lookup", es:"Wappalyzer technology lookup", zh:"Wappalyzer technology lookup", ru:"Wappalyzer technology lookup"},
            "opt-tech-builtwith": {da:"BuiltWith-teknologisøgning", en:"BuiltWith technology lookup", de:"BuiltWith technology lookup", es:"BuiltWith technology lookup", zh:"BuiltWith technology lookup", ru:"BuiltWith technology lookup"},
            "opt-tech-netcraft": {da:"Netcraft-site-rapporter", en:"Netcraft site reports", de:"Netcraft site reports", es:"Netcraft site reports", zh:"Netcraft site reports", ru:"Netcraft site reports"},
            "opt-ti-otx": {da:"AlienVault OTX", en:"AlienVault OTX", de:"AlienVault OTX", es:"AlienVault OTX", zh:"AlienVault OTX", ru:"AlienVault OTX"},
            "opt-ti-urlhaus": {da:"URLhaus-malware-URL’er", en:"URLhaus malware URLs", de:"URLhaus malware URLs", es:"URLhaus malware URLs", zh:"URLhaus malware URLs", ru:"URLhaus malware URLs"},
            "opt-ti-malwarebazaar": {da:"MalwareBazaar-prøver", en:"MalwareBazaar samples", de:"MalwareBazaar samples", es:"MalwareBazaar samples", zh:"MalwareBazaar samples", ru:"MalwareBazaar samples"},
            "opt-ti-threatfox": {da:"ThreatFox-IOC’er", en:"ThreatFox IOCs", de:"ThreatFox IOCs", es:"ThreatFox IOCs", zh:"ThreatFox IOCs", ru:"ThreatFox IOCs"},
            "opt-ti-misp": {da:"MISP-threat-intel", en:"MISP threat intel", de:"MISP threat intel", es:"MISP threat intel", zh:"MISP threat intel", ru:"MISP threat intel"},
            "opt-username-whatsmyname": {da:"Brugernavn: WhatsMyName", en:"Username: WhatsMyName", de:"Username: WhatsMyName", es:"Username: WhatsMyName", zh:"Username: WhatsMyName", ru:"Username: WhatsMyName"},
            "opt-username-namechk": {da:"Brugernavn: Namechk", en:"Username: Namechk", de:"Username: Namechk", es:"Username: Namechk", zh:"Username: Namechk", ru:"Username: Namechk"},
            "opt-username-sherlock": {da:"Brugernavn: Sherlock", en:"Username: Sherlock", de:"Username: Sherlock", es:"Username: Sherlock", zh:"Username: Sherlock", ru:"Username: Sherlock"},
            "opt-username-blackbird": {da:"Brugernavn: Blackbird", en:"Username: Blackbird", de:"Username: Blackbird", es:"Username: Blackbird", zh:"Username: Blackbird", ru:"Username: Blackbird"},
            "opt-breach-hibp": {da:"Have I Been Pwned", en:"Have I Been Pwned", de:"Have I Been Pwned", es:"Have I Been Pwned", zh:"Have I Been Pwned", ru:"Have I Been Pwned"},
            "opt-breach-dehashed": {da:"DeHashed-læksøgning", en:"DeHashed leak search", de:"DeHashed leak search", es:"DeHashed leak search", zh:"DeHashed leak search", ru:"DeHashed leak search"},
            "opt-breach-intelx": {da:"Intelligence X", en:"Intelligence X", de:"Intelligence X", es:"Intelligence X", zh:"Intelligence X", ru:"Intelligence X"},
            "opt-breach-leakcheck": {da:"LeakCheck", en:"LeakCheck", de:"LeakCheck", es:"LeakCheck", zh:"LeakCheck", ru:"LeakCheck"},
            "opt-breach-snusbase": {da:"Snusbase", en:"Snusbase", de:"Snusbase", es:"Snusbase", zh:"Snusbase", ru:"Snusbase"},
            "opt-breach-breachdirectory": {da:"BreachDirectory", en:"BreachDirectory", de:"BreachDirectory", es:"BreachDirectory", zh:"BreachDirectory", ru:"BreachDirectory"},
            "opt-dark-ahmia": {da:"Ahmia-onionsøgning", en:"Ahmia onion search", de:"Ahmia onion search", es:"Ahmia onion search", zh:"Ahmia onion search", ru:"Ahmia onion search"},
            "opt-dark-torch": {da:"Torch-onionsøgning", en:"Torch onion search", de:"Torch onion search", es:"Torch onion search", zh:"Torch onion search", ru:"Torch onion search"},
            "opt-soc-vk": {da:"VK-profiler", en:"VK profiles", de:"VK profiles", es:"VK profiles", zh:"VK profiles", ru:"VK profiles"},
            "opt-soc-weibo": {da:"Weibo-profiler", en:"Weibo profiles", de:"Weibo profiles", es:"Weibo profiles", zh:"Weibo profiles", ru:"Weibo profiles"},
            "opt-soc-truth": {da:"Truth Social-profiler", en:"Truth Social profiles", de:"Truth Social profiles", es:"Truth Social profiles", zh:"Truth Social profiles", ru:"Truth Social profiles"},
            "opt-soc-gab": {da:"Gab-profiler", en:"Gab profiles", de:"Gab profiles", es:"Gab profiles", zh:"Gab profiles", ru:"Gab profiles"},
            "opt-soc-parler": {da:"Parler-profiler", en:"Parler profiles", de:"Parler profiles", es:"Parler profiles", zh:"Parler profiles", ru:"Parler profiles"},
            "opt-soc-pinterest": {da:"Pinterest-profiler", en:"Pinterest profiles", de:"Pinterest profiles", es:"Pinterest profiles", zh:"Pinterest profiles", ru:"Pinterest profiles"},
            "opt-soc-youtube": {da:"YouTube-kanaler", en:"YouTube channels", de:"YouTube channels", es:"YouTube channels", zh:"YouTube channels", ru:"YouTube channels"},
            "opt-soc-twitch": {da:"Twitch-kanaler", en:"Twitch channels", de:"Twitch channels", es:"Twitch channels", zh:"Twitch channels", ru:"Twitch channels"},
            "opt-soc-snapchat": {da:"Snapchat-profiler", en:"Snapchat profiles", de:"Snapchat profiles", es:"Snapchat profiles", zh:"Snapchat profiles", ru:"Snapchat profiles"},
            "opt-chat-whatsapp": {da:"WhatsApp-links", en:"WhatsApp links", de:"WhatsApp links", es:"WhatsApp links", zh:"WhatsApp links", ru:"WhatsApp links"},
            "opt-chat-signal": {da:"Signal-gruppelinks", en:"Signal group links", de:"Signal group links", es:"Signal group links", zh:"Signal group links", ru:"Signal group links"},
            "opt-chat-matrix": {da:"Matrix-links", en:"Matrix links", de:"Matrix links", es:"Matrix links", zh:"Matrix links", ru:"Matrix links"},
            "opt-chat-element": {da:"Element-klienter", en:"Element clients", de:"Element clients", es:"Element clients", zh:"Element clients", ru:"Element clients"},
            "opt-mail-hunter": {da:"Hunter.io-domænesøgning", en:"Hunter.io domain search", de:"Hunter.io domain search", es:"Hunter.io domain search", zh:"Hunter.io domain search", ru:"Hunter.io domain search"},
            "opt-mail-emailrep": {da:"EmailRep-reputation", en:"EmailRep reputation", de:"EmailRep reputation", es:"EmailRep reputation", zh:"EmailRep reputation", ru:"EmailRep reputation"},
            "opt-mail-epieos": {da:"Epieos-e-mailsøgning", en:"Epieos email lookup", de:"Epieos email lookup", es:"Epieos email lookup", zh:"Epieos email lookup", ru:"Epieos email lookup"},
            "opt-mail-ghunt": {da:"GHunt (Google-konto)", en:"GHunt (Google account)", de:"GHunt (Google account)", es:"GHunt (Google account)", zh:"GHunt (Google account)", ru:"GHunt (Google account)"},
            "opt-mail-holehe": {da:"Holehe (e-mailkonti)", en:"Holehe (email accounts)", de:"Holehe (email accounts)", es:"Holehe (email accounts)", zh:"Holehe (email accounts)", ru:"Holehe (email accounts)"},
            "opt-crypto-etherscan": {da:"Etherscan-adresser", en:"Etherscan addresses", de:"Etherscan addresses", es:"Etherscan addresses", zh:"Etherscan addresses", ru:"Etherscan addresses"},
            "opt-crypto-bscscan": {da:"BscScan-adresser", en:"BscScan addresses", de:"BscScan addresses", es:"BscScan addresses", zh:"BscScan addresses", ru:"BscScan addresses"},
            "opt-crypto-blockchaincom": {da:"Blockchain.com-explorer", en:"Blockchain.com explorer", de:"Blockchain.com explorer", es:"Blockchain.com explorer", zh:"Blockchain.com explorer", ru:"Blockchain.com explorer"},
            "opt-crypto-solscan": {da:"Solscan-adresser", en:"Solscan addresses", de:"Solscan addresses", es:"Solscan addresses", zh:"Solscan addresses", ru:"Solscan addresses"},
            "opt-crypto-mempool": {da:"mempool.space", en:"mempool.space", de:"mempool.space", es:"mempool.space", zh:"mempool.space", ru:"mempool.space"},
            "opt-crypto-bitcoinabuse": {da:"Bitcoin Abuse-rapporter", en:"Bitcoin Abuse reports", de:"Bitcoin Abuse reports", es:"Bitcoin Abuse reports", zh:"Bitcoin Abuse reports", ru:"Bitcoin Abuse reports"},
            "opt-trans-flightradar": {da:"Flightradar24", en:"Flightradar24", de:"Flightradar24", es:"Flightradar24", zh:"Flightradar24", ru:"Flightradar24"},
            "opt-trans-marinetraffic": {da:"MarineTraffic", en:"MarineTraffic", de:"MarineTraffic", es:"MarineTraffic", zh:"MarineTraffic", ru:"MarineTraffic"},
            "opt-trans-vesselfinder": {da:"VesselFinder", en:"VesselFinder", de:"VesselFinder", es:"VesselFinder", zh:"VesselFinder", ru:"VesselFinder"},
            "opt-trans-opensky": {da:"OpenSky Network", en:"OpenSky Network", de:"OpenSky Network", es:"OpenSky Network", zh:"OpenSky Network", ru:"OpenSky Network"},
            "opt-trans-adsb": {da:"ADS-B Exchange", en:"ADS-B Exchange", de:"ADS-B Exchange", es:"ADS-B Exchange", zh:"ADS-B Exchange", ru:"ADS-B Exchange"},
            "opt-trans-shipspotting": {da:"ShipSpotting", en:"ShipSpotting", de:"ShipSpotting", es:"ShipSpotting", zh:"ShipSpotting", ru:"ShipSpotting"},
            "opt-legal-gleif": {da:"GLEIF LEI-opslag", en:"GLEIF LEI lookup", de:"GLEIF LEI lookup", es:"GLEIF LEI lookup", zh:"GLEIF LEI lookup", ru:"GLEIF LEI lookup"},
            "opt-legal-ofac": {da:"OFAC-sanctionssøgning", en:"OFAC sanctions search", de:"OFAC sanctions search", es:"OFAC sanctions search", zh:"OFAC sanctions search", ru:"OFAC sanctions search"},
            "opt-legal-eusanctions": {da:"EU Sanctions Map", en:"EU Sanctions Map", de:"EU Sanctions Map", es:"EU Sanctions Map", zh:"EU Sanctions Map", ru:"EU Sanctions Map"},
            "opt-legal-interpol": {da:"Interpol Red Notices", en:"Interpol Red Notices", de:"Interpol Red Notices", es:"Interpol Red Notices", zh:"Interpol Red Notices", ru:"Interpol Red Notices"},
            "opt-legal-courtlistener": {da:"CourtListener", en:"CourtListener", de:"CourtListener", es:"CourtListener", zh:"CourtListener", ru:"CourtListener"},
            "opt-legal-eurlex": {da:"EUR-Lex", en:"EUR-Lex", de:"EUR-Lex", es:"EUR-Lex", zh:"EUR-Lex", ru:"EUR-Lex"},
            "opt-legal-case-law": {da:"FindLaw Case Law", en:"FindLaw Case Law", de:"FindLaw Case Law", es:"FindLaw Case Law", zh:"FindLaw Case Law", ru:"FindLaw Case Law"},
            "opt-legal-pacer": {da:"PACER-domstolsdokumenter", en:"PACER court records", de:"PACER court records", es:"PACER court records", zh:"PACER court records", ru:"PACER court records"},
            "opt-dns-securitytrails": {da:"SecurityTrails", en:"SecurityTrails", de:"SecurityTrails", es:"SecurityTrails", zh:"SecurityTrails", ru:"SecurityTrails"},
            "opt-dns-dnsdumpster": {da:"DNSDumpster", en:"DNSDumpster", de:"DNSDumpster", es:"DNSDumpster", zh:"DNSDumpster", ru:"DNSDumpster"},
            "opt-dns-viewdns": {da:"ViewDNS-værktøjer", en:"ViewDNS tools", de:"ViewDNS tools", es:"ViewDNS tools", zh:"ViewDNS tools", ru:"ViewDNS tools"},
            "opt-dns-hackertarget": {da:"HackerTarget-opslag", en:"HackerTarget lookups", de:"HackerTarget lookups", es:"HackerTarget lookups", zh:"HackerTarget lookups", ru:"HackerTarget lookups"},
            "opt-dns-ripestat": {da:"RIPEstat", en:"RIPEstat", de:"RIPEstat", es:"RIPEstat", zh:"RIPEstat", ru:"RIPEstat"},
            "opt-dns-bgp-he": {da:"BGP.he.net", en:"BGP.he.net", de:"BGP.he.net", es:"BGP.he.net", zh:"BGP.he.net", ru:"BGP.he.net"},
            "opt-db-mongodb-atlas": {da:"MongoDB Atlas", en:"MongoDB Atlas", de:"MongoDB Atlas", es:"MongoDB Atlas", zh:"MongoDB Atlas", ru:"MongoDB Atlas"},
            "opt-db-couchbase": {da:"Couchbase-konsoller", en:"Couchbase consoles", de:"Couchbase consoles", es:"Couchbase consoles", zh:"Couchbase consoles", ru:"Couchbase consoles"},
            "opt-db-neo4j": {da:"Neo4j Browser", en:"Neo4j Browser", de:"Neo4j Browser", es:"Neo4j Browser", zh:"Neo4j Browser", ru:"Neo4j Browser"},
            "opt-cloud-r2": {da:"Cloudflare R2-lagring", en:"Cloudflare R2 storage", de:"Cloudflare R2 storage", es:"Cloudflare R2 storage", zh:"Cloudflare R2 storage", ru:"Cloudflare R2 storage"},
            "opt-cloud-do-spaces": {da:"DigitalOcean Spaces", en:"DigitalOcean Spaces", de:"DigitalOcean Spaces", es:"DigitalOcean Spaces", zh:"DigitalOcean Spaces", ru:"DigitalOcean Spaces"},
            "opt-cloud-b2": {da:"Backblaze B2", en:"Backblaze B2", de:"Backblaze B2", es:"Backblaze B2", zh:"Backblaze B2", ru:"Backblaze B2"},
            "opt-cloud-oss": {da:"Alibaba OSS-buckets", en:"Alibaba OSS buckets", de:"Alibaba OSS buckets", es:"Alibaba OSS buckets", zh:"Alibaba OSS buckets", ru:"Alibaba OSS buckets"},
            "opt-cloud-heroku": {da:"Heroku-config med nøgler", en:"Heroku config with keys", de:"Heroku config with keys", es:"Heroku config with keys", zh:"Heroku config with keys", ru:"Heroku config with keys"},
            "opt-sec-cloudflare": {da:"Cloudflare API-tokens", en:"Cloudflare API tokens", de:"Cloudflare API tokens", es:"Cloudflare API tokens", zh:"Cloudflare API tokens", ru:"Cloudflare API tokens"},
            "opt-sec-dockerhub": {da:"Docker Hub PAT (dckr_pat_)", en:"Docker Hub PAT (dckr_pat_)", de:"Docker Hub PAT (dckr_pat_)", es:"Docker Hub PAT (dckr_pat_)", zh:"Docker Hub PAT (dckr_pat_)", ru:"Docker Hub PAT (dckr_pat_)"},
            "opt-sec-hf": {da:"Hugging Face-tokens (hf_)", en:"Hugging Face tokens (hf_)", de:"Hugging Face tokens (hf_)", es:"Hugging Face tokens (hf_)", zh:"Hugging Face tokens (hf_)", ru:"Hugging Face tokens (hf_)"},
            "opt-sec-twilio": {da:"Twilio auth-tokens", en:"Twilio auth tokens", de:"Twilio auth tokens", es:"Twilio auth tokens", zh:"Twilio auth tokens", ru:"Twilio auth tokens"},
            "opt-sec-mailgun": {da:"Mailgun API-nøgler", en:"Mailgun API keys", de:"Mailgun API keys", es:"Mailgun API keys", zh:"Mailgun API keys", ru:"Mailgun API keys"},
            "opt-sec-mailchimp": {da:"Mailchimp API-nøgler", en:"Mailchimp API keys", de:"Mailchimp API keys", es:"Mailchimp API keys", zh:"Mailchimp API keys", ru:"Mailchimp API keys"},
            "opt-sec-square": {da:"Square access-tokens", en:"Square access tokens", de:"Square access tokens", es:"Square access tokens", zh:"Square access tokens", ru:"Square access tokens"},
            "opt-iot-dahua": {da:"Dahua-kameraer", en:"Dahua cameras", de:"Dahua cameras", es:"Dahua cameras", zh:"Dahua cameras", ru:"Dahua cameras"},
            "opt-iot-hikvision": {da:"Hikvision-kameraer", en:"Hikvision cameras", de:"Hikvision cameras", es:"Hikvision cameras", zh:"Hikvision cameras", ru:"Hikvision cameras"},
            "opt-iot-nvr": {da:"NVR-optagere", en:"NVR recorders", de:"NVR recorders", es:"NVR recorders", zh:"NVR recorders", ru:"NVR recorders"},
            "opt-iot-blueiris": {da:"Blue Iris-overvågning", en:"Blue Iris surveillance", de:"Blue Iris surveillance", es:"Blue Iris surveillance", zh:"Blue Iris surveillance", ru:"Blue Iris surveillance"},
            "opt-vuln-gitconfig": {da:"Eksponeret .git/config", en:"Exposed .git/config", de:"Exposed .git/config", es:"Exposed .git/config", zh:"Exposed .git/config", ru:"Exposed .git/config"},
            "opt-vuln-heapdump": {da:"Spring /actuator/heapdump", en:"Spring /actuator/heapdump", de:"Spring /actuator/heapdump", es:"Spring /actuator/heapdump", zh:"Spring /actuator/heapdump", ru:"Spring /actuator/heapdump"},
            "opt-vuln-k8sapi": {da:"Kubernetes API (:6443)", en:"Kubernetes API (:6443)", de:"Kubernetes API (:6443)", es:"Kubernetes API (:6443)", zh:"Kubernetes API (:6443)", ru:"Kubernetes API (:6443)"},
            "opt-vuln-redisinfo": {da:"Redis INFO-output", en:"Redis INFO output", de:"Redis INFO output", es:"Redis INFO output", zh:"Redis INFO output", ru:"Redis INFO output"},
            "opt-login-rancher": {da:"Rancher-dashboards", en:"Rancher dashboards", de:"Rancher dashboards", es:"Rancher dashboards", zh:"Rancher dashboards", ru:"Rancher dashboards"},
            "opt-login-guacamole": {da:"Apache Guacamole", en:"Apache Guacamole", de:"Apache Guacamole", es:"Apache Guacamole", zh:"Apache Guacamole", ru:"Apache Guacamole"},
            "opt-login-vault": {da:"HashiCorp Vault UI", en:"HashiCorp Vault UI", de:"HashiCorp Vault UI", es:"HashiCorp Vault UI", zh:"HashiCorp Vault UI", ru:"HashiCorp Vault UI"},
            "opt-ecom-shopifyjson": {da:"Shopify products.json", en:"Shopify products.json", de:"Shopify products.json", es:"Shopify products.json", zh:"Shopify products.json", ru:"Shopify products.json"},
            "opt-ecom-wooapi": {da:"WooCommerce REST-API", en:"WooCommerce REST API", de:"WooCommerce REST API", es:"WooCommerce REST API", zh:"WooCommerce REST API", ru:"WooCommerce REST API"},
            "opt-ecom-magentoapi": {da:"Magento REST-API", en:"Magento REST API", de:"Magento REST API", es:"Magento REST API", zh:"Magento REST API", ru:"Magento REST API"},
            "opt-wc-insecam": {da:"Insecam-katalog", en:"Insecam directory", de:"Insecam directory", es:"Insecam directory", zh:"Insecam directory", ru:"Insecam directory"},
            "opt-wc-earthcam": {da:"EarthCam", en:"EarthCam", de:"EarthCam", es:"EarthCam", zh:"EarthCam", ru:"EarthCam"},
            "opt-wc-skyline": {da:"SkylineWebcams", en:"SkylineWebcams", de:"SkylineWebcams", es:"SkylineWebcams", zh:"SkylineWebcams", ru:"SkylineWebcams"},
            "opt-wc-windy": {da:"Windy-webcams", en:"Windy webcams", de:"Windy webcams", es:"Windy webcams", zh:"Windy webcams", ru:"Windy webcams"},
            "opt-ds-datagov": {da:"Data.gov-datasæt", en:"Data.gov datasets", de:"Data.gov datasets", es:"Data.gov datasets", zh:"Data.gov datasets", ru:"Data.gov datasets"},
            "opt-ds-europa": {da:"EU Open Data Portal", en:"EU Open Data Portal", de:"EU Open Data Portal", es:"EU Open Data Portal", zh:"EU Open Data Portal", ru:"EU Open Data Portal"},
            "opt-he-clinicaltrials": {da:"ClinicalTrials.gov", en:"ClinicalTrials.gov", de:"ClinicalTrials.gov", es:"ClinicalTrials.gov", zh:"ClinicalTrials.gov", ru:"ClinicalTrials.gov"},
            "opt-he-pubmed": {da:"PubMed", en:"PubMed", de:"PubMed", es:"PubMed", zh:"PubMed", ru:"PubMed"},
            "opt-he-fda": {da:"FDA-godkendelser", en:"FDA approvals", de:"FDA approvals", es:"FDA approvals", zh:"FDA approvals", ru:"FDA approvals"},
            "opt-prop-zillow": {da:"Zillow-opslag", en:"Zillow listings", de:"Zillow listings", es:"Zillow listings", zh:"Zillow listings", ru:"Zillow listings"},
            "opt-prop-rightmove": {da:"Rightmove-opslag", en:"Rightmove listings", de:"Rightmove listings", es:"Rightmove listings", zh:"Rightmove listings", ru:"Rightmove listings"},
            "opt-prop-idealista": {da:"Idealista-opslag", en:"Idealista listings", de:"Idealista listings", es:"Idealista listings", zh:"Idealista listings", ru:"Idealista listings"},
            "opt-prop-boligsiden": {da:"Boligsiden-opslag", en:"Boligsiden listings", de:"Boligsiden listings", es:"Boligsiden listings", zh:"Boligsiden listings", ru:"Boligsiden listings"},
            "opt-prop-finn": {da:"Finn.no-opslag", en:"Finn.no listings", de:"Finn.no listings", es:"Finn.no listings", zh:"Finn.no listings", ru:"Finn.no listings"},
            "opt-ph-truecaller": {da:"Truecaller", en:"Truecaller", de:"Truecaller", es:"Truecaller", zh:"Truecaller", ru:"Truecaller"},
            "opt-ph-numlookup": {da:"NumLookup", en:"NumLookup", de:"NumLookup", es:"NumLookup", zh:"NumLookup", ru:"NumLookup"},
            "opt-ph-freecarrier": {da:"FreeCarrierLookup", en:"FreeCarrierLookup", de:"FreeCarrierLookup", es:"FreeCarrierLookup", zh:"FreeCarrierLookup", ru:"FreeCarrierLookup"},
            "opt-per-researchgate": {da:"ResearchGate-profiler", en:"ResearchGate profiles", de:"ResearchGate profiles", es:"ResearchGate profiles", zh:"ResearchGate profiles", ru:"ResearchGate profiles"},
            "opt-per-scholar": {da:"Google Scholar-profiler", en:"Google Scholar profiles", de:"Google Scholar profiles", es:"Google Scholar profiles", zh:"Google Scholar profiles", ru:"Google Scholar profiles"},
            "opt-per-whitepages": {da:"Whitepages", en:"Whitepages", de:"Whitepages", es:"Whitepages", zh:"Whitepages", ru:"Whitepages"},
            "opt-per-truepeoplesearch": {da:"TruePeopleSearch", en:"TruePeopleSearch", de:"TruePeopleSearch", es:"TruePeopleSearch", zh:"TruePeopleSearch", ru:"TruePeopleSearch"},
            "opt-ar-commoncrawl": {da:"Common Crawl-indeks", en:"Common Crawl index", de:"Common Crawl index", es:"Common Crawl index", zh:"Common Crawl index", ru:"Common Crawl index"},
            "opt-ar-archive-today": {da:"archive.today", en:"archive.today", de:"archive.today", es:"archive.today", zh:"archive.today", ru:"archive.today"},
            "opt-ac-semanticscholar": {da:"Semantic Scholar", en:"Semantic Scholar", de:"Semantic Scholar", es:"Semantic Scholar", zh:"Semantic Scholar", ru:"Semantic Scholar"},
            "opt-ac-ssrn": {da:"SSRN-preprints", en:"SSRN preprints", de:"SSRN preprints", es:"SSRN preprints", zh:"SSRN preprints", ru:"SSRN preprints"},
            "opt-med-soundcloud": {da:"SoundCloud", en:"SoundCloud", de:"SoundCloud", es:"SoundCloud", zh:"SoundCloud", ru:"SoundCloud"},
            "opt-med-bandcamp": {da:"Bandcamp", en:"Bandcamp", de:"Bandcamp", es:"Bandcamp", zh:"Bandcamp", ru:"Bandcamp"},
            "opt-med-vimeo": {da:"Vimeo", en:"Vimeo", de:"Vimeo", es:"Vimeo", zh:"Vimeo", ru:"Vimeo"},
            "opt-code-sourcegraph": {da:"Sourcegraph-kode", en:"Sourcegraph code", de:"Sourcegraph code", es:"Sourcegraph code", zh:"Sourcegraph code", ru:"Sourcegraph code"},
            "opt-code-grepapp": {da:"grep.app-kodesøgning", en:"grep.app code search", de:"grep.app code search", es:"grep.app code search", zh:"grep.app code search", ru:"grep.app code search"},
            "opt-code-huggingface": {da:"Hugging Face-modeller", en:"Hugging Face models", de:"Hugging Face models", es:"Hugging Face models", zh:"Hugging Face models", ru:"Hugging Face models"},
            "opt-paste-pasteee": {da:"paste.ee", en:"paste.ee", de:"paste.ee", es:"paste.ee", zh:"paste.ee", ru:"paste.ee"},
            "opt-paste-dpaste": {da:"dpaste", en:"dpaste", de:"dpaste", es:"dpaste", zh:"dpaste", ru:"dpaste"},
            "opt-paste-0x0": {da:"0x0.st", en:"0x0.st", de:"0x0.st", es:"0x0.st", zh:"0x0.st", ru:"0x0.st"},
            "opt-geo-mapillary": {da:"Mapillary-billeder", en:"Mapillary imagery", de:"Mapillary imagery", es:"Mapillary imagery", zh:"Mapillary imagery", ru:"Mapillary imagery"},
            "opt-geo-kartaview": {da:"KartaView-billeder", en:"KartaView imagery", de:"KartaView imagery", es:"KartaView imagery", zh:"KartaView imagery", ru:"KartaView imagery"},
            "opt-geo-overpass-turbo": {da:"Overpass Turbo", en:"Overpass Turbo", de:"Overpass Turbo", es:"Overpass Turbo", zh:"Overpass Turbo", ru:"Overpass Turbo"},
            "opt-geo-wikimapia": {da:"Wikimapia", en:"Wikimapia", de:"Wikimapia", es:"Wikimapia", zh:"Wikimapia", ru:"Wikimapia"},
            "opt-files-htpasswd": {da:"Eksponerede .htpasswd", en:"Exposed .htpasswd", de:"Exposed .htpasswd", es:"Exposed .htpasswd", zh:"Exposed .htpasswd", ru:"Exposed .htpasswd"},
            "opt-files-awscredentials": {da:"AWS-credentials-filer", en:"AWS credentials files", de:"AWS credentials files", es:"AWS credentials files", zh:"AWS credentials files", ru:"AWS credentials files"},
            "opt-dirlisting": {da:"Mappe-lister (\"parent directory\")", en:"Directory listings (\"parent directory\")", de:"Verzeichnislisten (\"parent directory\")", es:"Listados de directorios (\"parent directory\")", zh:"目录列表（\"parent directory\"）", ru:"Листинги каталогов (\"parent directory\")"},
            "opt-accesslog": {da:"Webserver access.log", en:"Web server access.log", de:"Webserver access.log", es:"access.log del servidor web", zh:"Web 服务器 access.log", ru:"access.log веб-сервера"},
            "opt-errorlog": {da:"Webserver error.log", en:"Web server error.log", de:"Webserver error.log", es:"error.log del servidor web", zh:"Web 服务器 error.log", ru:"error.log веб-сервера"},
            "opt-robotstxt": {da:"robots.txt (afslørede stier)", en:"robots.txt (disclosed paths)", de:"robots.txt (offengelegte Pfade)", es:"robots.txt (rutas reveladas)", zh:"robots.txt（暴露的路径）", ru:"robots.txt (раскрытые пути)"},
            "opt-sitemapxml": {da:"sitemap.xml", en:"sitemap.xml", de:"sitemap.xml", es:"sitemap.xml", zh:"sitemap.xml", ru:"sitemap.xml"},
            "opt-securitytxt": {da:"security.txt / .well-known", en:"security.txt / .well-known", de:"security.txt / .well-known", es:"security.txt / .well-known", zh:"security.txt / .well-known", ru:"security.txt / .well-known"},
            "opt-installphp": {da:"Eksponerede install/setup-filer", en:"Exposed install/setup files", de:"Exponierte Install/Setup-Dateien", es:"Archivos install/setup expuestos", zh:"暴露的安装/设置文件", ru:"Открытые файлы install/setup"},
            "opt-wpuploads": {da:"WordPress wp-content/uploads", en:"WordPress wp-content/uploads", de:"WordPress wp-content/uploads", es:"WordPress wp-content/uploads", zh:"WordPress wp-content/uploads", ru:"WordPress wp-content/uploads"},
            "opt-htaccess": {da:"Eksponerede .htaccess-filer", en:"Exposed .htaccess files", de:"Exponierte .htaccess-Dateien", es:"Archivos .htaccess expuestos", zh:"暴露的 .htaccess 文件", ru:"Открытые файлы .htaccess"},
            "opt-usersql": {da:"Bruger/SQL-dumps (users.sql)", en:"User/SQL dumps (users.sql)", de:"Benutzer/SQL-Dumps (users.sql)", es:"Volcados de usuarios/SQL (users.sql)", zh:"用户/SQL 转储（users.sql）", ru:"Дампы пользователей/SQL (users.sql)"},
            "opt-usercsv": {da:"CSV med brugernavne/e-mails", en:"CSV with usernames/emails", de:"CSV mit Benutzernamen/E-Mails", es:"CSV con usuarios/correos", zh:"包含用户名/邮箱的 CSV", ru:"CSV с именами пользователей/email"},
            "opt-sqlmysql": {da:"MySQL-fejlbeskeder (Warning: mysql_)", en:"MySQL error messages (Warning: mysql_)", de:"MySQL-Fehlermeldungen (Warning: mysql_)", es:"Errores MySQL (Warning: mysql_)", zh:"MySQL 错误信息（Warning: mysql_）", ru:"Ошибки MySQL (Warning: mysql_)"},
            "opt-sqlodbc": {da:"ODBC/MSSQL-fejlbeskeder", en:"ODBC/MSSQL error messages", de:"ODBC/MSSQL-Fehlermeldungen", es:"Errores ODBC/MSSQL", zh:"ODBC/MSSQL 错误信息", ru:"Ошибки ODBC/MSSQL"},
            "opt-sqlpg": {da:"PostgreSQL-fejlbeskeder", en:"PostgreSQL error messages", de:"PostgreSQL-Fehlermeldungen", es:"Errores PostgreSQL", zh:"PostgreSQL 错误信息", ru:"Ошибки PostgreSQL"},
            "opt-phperrors": {da:"PHP fatal/warning-fejl", en:"PHP fatal/warning errors", de:"PHP Fatal/Warning-Fehler", es:"Errores PHP fatal/warning", zh:"PHP 致命/警告错误", ru:"Фатальные/предупреждающие ошибки PHP"},
            "opt-api-graphql-introspection": {da:"GraphQL introspection", en:"GraphQL introspection", de:"GraphQL introspection", es:"GraphQL introspection", zh:"GraphQL introspection", ru:"GraphQL introspection"},
            "opt-mil-nato-doc": {da:"NATO RESTRICTED-dokumenter", en:"NATO RESTRICTED documents", de:"NATO RESTRICTED documents", es:"NATO RESTRICTED documents", zh:"NATO RESTRICTED documents", ru:"NATO RESTRICTED documents"},
            "opt-wb-openleaks": {da:"OpenLeaks", en:"OpenLeaks", de:"OpenLeaks", es:"OpenLeaks", zh:"OpenLeaks", ru:"OpenLeaks"},
            "opt-webshell": {da:"Mistænkelige webshell-filer (defensiv)", en:"Suspicious webshell files (defensive)", de:"Verdächtige Webshell-Dateien (defensiv)", es:"Archivos webshell sospechosos (defensivo)", zh:"可疑 webshell 文件（防御性）", ru:"Подозрительные файлы webshell (оборонительно)"},
            "opt-c99shell": {da:"C99/R57/WSO shell-fodspor", en:"C99/R57/WSO shell footprints", de:"C99/R57/WSO-Shell-Spuren", es:"Huellas de shells C99/R57/WSO", zh:"C99/R57/WSO shell 痕迹", ru:"Следы shell C99/R57/WSO"},
            "opt-uploadshell": {da:"Uploads med eksekverbare scripts", en:"Uploads with executable scripts", de:"Uploads mit ausführbaren Skripten", es:"Subidas con scripts ejecutables", zh:"含可执行脚本的上传目录", ru:"Загрузки с исполняемыми скриптами"},
            "opt-vulninstall": {da:"Gamle install/setup-scripts", en:"Old install/setup scripts", de:"Alte Install/Setup-Skripte", es:"Scripts antiguos de install/setup", zh:"旧的安装/设置脚本", ru:"Старые скрипты install/setup"},
            "opt-vulnphpmyadmin": {da:"Eksponeret phpMyAdmin/setup", en:"Exposed phpMyAdmin/setup", de:"Exponiertes phpMyAdmin/setup", es:"phpMyAdmin/setup expuesto", zh:"暴露的 phpMyAdmin/setup", ru:"Открытый phpMyAdmin/setup"},
            "opt-vulnconfig": {da:"Web.config / app.config eksponering", en:"Web.config / app.config exposure", de:"Web.config / app.config-Exponierung", es:"Exposición de Web.config / app.config", zh:"Web.config / app.config 暴露", ru:"Раскрытие Web.config / app.config"},
            "opt-userlog": {da:"Logfiler med usernames/passwords", en:"Log files with usernames/passwords", de:"Logdateien mit Benutzernamen/Passwörtern", es:"Logs con usuarios/contraseñas", zh:"包含用户名/密码的日志文件", ru:"Логи с именами пользователей/паролями"},
            "opt-passwdfile": {da:"Eksponerede passwd/shadow-filer", en:"Exposed passwd/shadow files", de:"Exponierte passwd/shadow-Dateien", es:"Archivos passwd/shadow expuestos", zh:"暴露的 passwd/shadow 文件", ru:"Открытые файлы passwd/shadow"},
            "opt-webconfigcred": {da:"web.config med credentials", en:"web.config with credentials", de:"web.config mit Zugangsdaten", es:"web.config con credenciales", zh:"含凭据的 web.config", ru:"web.config с учётными данными"}
        };
        Object.keys(OD_PRESET_I18N2).forEach(function(k){
          L.forEach(function(l){ if (translations[l] && OD_PRESET_I18N2[k][l]) translations[l][k] = OD_PRESET_I18N2[k][l]; });
        });
        /* v9.477: Diagnostics-oversættelser */
        var OD_DIAG_I18N = {"tab-diag":{"da":"Diagnostics","en":"Diagnostics","de":"Diagnose","es":"Diagnóstico","zh":"诊断","ru":"Диагностика"},"diag-title":{"da":"Systemdiagnostik","en":"System diagnostics","de":"Systemdiagnose","es":"Diagnóstico del sistema","zh":"系统诊断","ru":"Системная диагностика"},"diag-sub":{"da":"Kører automatiske kontroller af presets, oversættelser, tællere, afhængigheder, tooltips og runtime-fejl. Alt kører lokalt.","en":"Runs automatic checks of presets, translations, counters, dependencies, tooltips and runtime errors. Everything runs locally.","de":"Führt automatische Prüfungen von Presets, Übersetzungen, Zählern, Abhängigkeiten, Tooltips und Laufzeitfehlern aus. Alles läuft lokal.","es":"Ejecuta comprobaciones automáticas de presets, traducciones, contadores, dependencias, tooltips y errores de ejecución. Todo se ejecuta localmente.","zh":"自动检查预设、翻译、计数器、依赖项、提示框和运行时错误。全部在本地运行。","ru":"Автоматически проверяет пресеты, переводы, счётчики, зависимости, подсказки и ошибки выполнения. Всё работает локально."},"diag-run":{"da":"Kør diagnostik","en":"Run diagnostics","de":"Diagnose ausführen","es":"Ejecutar diagnóstico","zh":"运行诊断","ru":"Запустить диагностику"},"diag-copy":{"da":"Kopiér rapport","en":"Copy report","de":"Bericht kopieren","es":"Copiar informe","zh":"复制报告","ru":"Копировать отчёт"},"diag-copied":{"da":"Rapport kopieret","en":"Report copied","de":"Bericht kopiert","es":"Informe copiado","zh":"报告已复制","ru":"Отчёт скопирован"},"diag-empty":{"da":"Ingen rapport endnu – kør diagnostikken.","en":"No report yet – run the diagnostics.","de":"Noch kein Bericht – Diagnose ausführen.","es":"Aún no hay informe: ejecuta el diagnóstico.","zh":"尚无报告——请运行诊断。","ru":"Отчёта пока нет — запустите диагностику."},"diag-report":{"da":"HUGIN DIAGNOSTIK","en":"HUGIN DIAGNOSTICS","de":"HUGIN-DIAGNOSE","es":"DIAGNÓSTICO DE HUGIN","zh":"HUGIN 诊断","ru":"ДИАГНОСТИКА HUGIN"},"diag-time":{"da":"Kørt","en":"Run","de":"Ausgeführt","es":"Ejecutado","zh":"运行时间","ru":"Запущено"},"diag-status-ok":{"da":"OK","en":"OK","de":"OK","es":"OK","zh":"OK","ru":"OK"},"diag-status-warn":{"da":"ADVARSEL","en":"WARNING","de":"WARNUNG","es":"AVISO","zh":"警告","ru":"ВНИМАНИЕ"},"diag-status-fail":{"da":"FEJL","en":"FAIL","de":"FEHLER","es":"ERROR","zh":"错误","ru":"ОШИБКА"},"diag-sec-presets":{"da":"Presets","en":"Presets","de":"Presets","es":"Presets","zh":"预设","ru":"Пресеты"},"diag-sec-i18n":{"da":"Oversættelser","en":"Translations","de":"Übersetzungen","es":"Traducciones","zh":"翻译","ru":"Переводы"},"diag-sec-dom":{"da":"Tællere & DOM","en":"Counters & DOM","de":"Zähler & DOM","es":"Contadores y DOM","zh":"计数器与 DOM","ru":"Счётчики и DOM"},"diag-sec-deps":{"da":"Afhængigheder & offline","en":"Dependencies & offline","de":"Abhängigkeiten & Offline","es":"Dependencias y offline","zh":"依赖与离线","ru":"Зависимости и офлайн"},"diag-sec-runtime":{"da":"Runtime-fejl","en":"Runtime errors","de":"Laufzeitfehler","es":"Errores de ejecución","zh":"运行时错误","ru":"Ошибки выполнения"},"diag-sec-tooltip":{"da":"Tooltip-kontrast","en":"Tooltip contrast","de":"Tooltip-Kontrast","es":"Contraste de tooltips","zh":"提示框对比度","ru":"Контраст подсказок"},"diag-check-handlers":{"da":"Preset-optioner ↔ switch-handlere","en":"Preset options ↔ switch handlers","de":"Preset-Optionen ↔ Switch-Handler","es":"Opciones de preset ↔ manejadores switch","zh":"预设选项 ↔ switch 处理器","ru":"Опции пресетов ↔ обработчики switch"},"diag-check-dupes":{"da":"Dubletter i presets","en":"Duplicate presets","de":"Doppelte Presets","es":"Presets duplicados","zh":"重复预设","ru":"Дубликаты пресетов"},"diag-check-i18n-presets":{"da":"Preset-oversættelser","en":"Preset translations","de":"Preset-Übersetzungen","es":"Traducciones de presets","zh":"预设翻译","ru":"Переводы пресетов"},"diag-check-i18n-ui":{"da":"UI-oversættelser","en":"UI translations","de":"UI-Übersetzungen","es":"Traducciones de UI","zh":"界面翻译","ru":"Переводы интерфейса"},"diag-check-counts":{"da":"Badge- og DOM-tællere","en":"Badge and DOM counters","de":"Badge- und DOM-Zähler","es":"Contadores de insignia y DOM","zh":"徽章与 DOM 计数器","ru":"Счётчики бейджа и DOM"},"diag-check-ext":{"da":"Ingen eksterne load-ressourcer","en":"No external load resources","de":"Keine externen Lade-Ressourcen","es":"Sin recursos externos de carga","zh":"无外部加载资源","ru":"Нет внешних ресурсов загрузки"},"diag-check-libs":{"da":"Inlinede JS-biblioteker","en":"Inlined JS libraries","de":"Eingebettete JS-Bibliotheken","es":"Bibliotecas JS incrustadas","zh":"内嵌 JS 库","ru":"Встроенные JS-библиотеки"},"diag-check-fonts":{"da":"Inlinede fonte","en":"Inlined fonts","de":"Eingebettete Schriften","es":"Fuentes incrustadas","zh":"内嵌字体","ru":"Встроенные шрифты"},"diag-check-errors":{"da":"JavaScript-fejl","en":"JavaScript errors","de":"JavaScript-Fehler","es":"Errores de JavaScript","zh":"JavaScript 错误","ru":"Ошибки JavaScript"},"diag-check-tooltip":{"da":"Topbar-tooltips","en":"Top-bar tooltips","de":"Topbar-Tooltips","es":"Tooltips de la barra superior","zh":"顶栏提示框","ru":"Подсказки верхней панели"},"diag-check-core":{"da":"Kernfunktioner","en":"Core functions","de":"Kernfunktionen","es":"Funciones principales","zh":"核心函数","ru":"Ключевые функции"},"diag-check-storage":{"da":"localStorage","en":"localStorage","de":"localStorage","es":"localStorage","zh":"localStorage","ru":"localStorage"},"diag-ok":{"da":"Alt ser godt ud.","en":"Everything looks good.","de":"Alles sieht gut aus.","es":"Todo parece correcto.","zh":"一切正常。","ru":"Всё в порядке."},"diag-missing":{"da":"Mangler: ","en":"Missing: ","de":"Fehlt: ","es":"Falta: ","zh":"缺少：","ru":"Отсутствует: "},"diag-extra":{"da":"Handler uden option: ","en":"Handler without option: ","de":"Handler ohne Option: ","es":"Manejador sin opción: ","zh":"无对应选项的处理器：","ru":"Обработчик без опции: "},"diag-dupes":{"da":"Dubletter: ","en":"Duplicates: ","de":"Duplikate: ","es":"Duplicados: ","zh":"重复：","ru":"Дубликаты: "},"diag-partial":{"da":"Mangler i nogle sprog (falder tilbage): ","en":"Missing in some languages (falls back): ","de":"In einigen Sprachen fehlend (Fallback): ","es":"Falta en algunos idiomas (usa respaldo): ","zh":"部分语言缺失（会回退）：","ru":"Отсутствует в некоторых языках (fallback): "},"diag-bad":{"da":"Uoverensstemmelse: ","en":"Mismatch: ","de":"Abweichung: ","es":"Discrepancia: ","zh":"不一致：","ru":"Несоответствие: "},"diag-too-many":{"da":"… og {n} mere","en":"… and {n} more","de":"… und {n} weitere","es":"… y {n} más","zh":"…以及另外 {n} 个","ru":"… и ещё {n}"},"diag-ext-bad":{"da":"Eksterne load-ressourcer: ","en":"External load resources: ","de":"Externe Lade-Ressourcen: ","es":"Recursos externos de carga: ","zh":"外部加载资源：","ru":"Внешние ресурсы загрузки: "},"diag-libs-bad":{"da":"Mangler: ","en":"Missing: ","de":"Fehlt: ","es":"Falta: ","zh":"缺少：","ru":"Отсутствует: "},"diag-tooltip-bad":{"da":"Gammel tooltip-baggrund fundet: ","en":"Old tooltip background found: ","de":"Alter Tooltip-Hintergrund gefunden: ","es":"Fondo antiguo de tooltip encontrado: ","zh":"发现旧提示框背景：","ru":"Найден старый фон подсказки: "},"diag-core-bad":{"da":"Mangler: ","en":"Missing: ","de":"Fehlt: ","es":"Falta: ","zh":"缺少：","ru":"Отсутствует: "},"diag-errors-bad":{"da":"Registrerede fejl: ","en":"Recorded errors: ","de":"Registrierte Fehler: ","es":"Errores registrados: ","zh":"已记录错误：","ru":"Зарегистрированные ошибки: "},"diag-dict-fail":{"da":"translations-objektet kunne ikke læses.","en":"Could not read the translations object.","de":"Das Übersetzungsobjekt konnte nicht gelesen werden.","es":"No se pudo leer el objeto de traducciones.","zh":"无法读取翻译对象。","ru":"Не удалось прочитать объект переводов."},"diag-badge-split":{"da":"od-preset-count: split-spans mangler","en":"od-preset-count: split spans missing","de":"od-preset-count: Split-Spans fehlen","es":"od-preset-count: faltan spans divididos","zh":"od-preset-count：缺少分段 span","ru":"od-preset-count: отсутствуют раздельные span"},"diag-legacy-selftest":{"da":"Kør Opsætning-selvtest","en":"Run setup self-test","de":"Einrichtungs-Selbsttest ausführen","es":"Ejecutar autoprueba de configuración","zh":"运行设置自检","ru":"Запустить самопроверку настройки"}};
        Object.keys(OD_DIAG_I18N).forEach(function(k){
          L.forEach(function(l){ if (translations[l] && !Object.prototype.hasOwnProperty.call(translations[l],k) && OD_DIAG_I18N[k][l]) translations[l][k] = OD_DIAG_I18N[k][l]; });
        });
        var OD_VAULT_I18N = {"vault-off":{"da":"Nøgleboks: fra","en":"Vault: off","de":"Vault: aus","es":"Vault: off","zh":"保险库：关闭","ru":"Хранилище: выкл"},"vault-locked":{"da":"Nøgleboks: låst","en":"Vault: locked","de":"Vault: gesperrt","es":"Vault: bloqueado","zh":"保险库：已锁定","ru":"Хранилище: заблокировано"},"vault-open":{"da":"Nøgleboks: åben","en":"Vault: open","de":"Vault: offen","es":"Vault: abierto","zh":"保险库：已解锁","ru":"Хранилище: открыто"},"vault-pw":{"da":"Vælg adgangskode til nøgleboksen (min. 8 tegn):","en":"Choose a vault password (min. 8 characters):","de":"Vault-Passwort wählen (min. 8 Zeichen):","es":"Elige una contraseña para el vault (mín. 8 caracteres):","zh":"设置保险库密码（至少 8 个字符）：","ru":"Выберите пароль хранилища (мин. 8 символов):"},"vault-pw2":{"da":"Gentag adgangskoden:","en":"Repeat the password:","de":"Passwort wiederholen:","es":"Repite la contraseña:","zh":"再次输入密码：","ru":"Повторите пароль:"},"vault-unlock-pw":{"da":"Adgangskode til nøgleboksen:","en":"Vault password:","de":"Vault-Passwort:","es":"Contraseña del vault:","zh":"保险库密码：","ru":"Пароль хранилища:"},"vault-short":{"da":"Adgangskoden skal være mindst 8 tegn","en":"The password must be at least 8 characters","de":"Das Passwort muss mindestens 8 Zeichen haben","es":"La contraseña debe tener al menos 8 caracteres","zh":"密码至少需要 8 个字符","ru":"Пароль должен содержать не менее 8 символов"},"vault-mismatch":{"da":"Adgangskoderne matcher ikke","en":"The passwords do not match","de":"Die Passwörter stimmen nicht überein","es":"Las contraseñas no coinciden","zh":"两次输入的密码不一致","ru":"Пароли не совпадают"},"vault-wrong":{"da":"Forkert adgangskode","en":"Wrong password","de":"Falsches Passwort","es":"Contraseña incorrecta","zh":"密码错误","ru":"Неверный пароль"},"vault-enabled":{"da":"Krypteret nøgleboks aktiveret","en":"Encrypted vault enabled","de":"Verschlüsselter Vault aktiviert","es":"Vault cifrado activado","zh":"加密保险库已启用","ru":"Зашифрованное хранилище включено"},"vault-unlocked":{"da":"Nøgleboks åbnet","en":"Vault unlocked","de":"Vault entsperrt","es":"Vault desbloqueado","zh":"保险库已解锁","ru":"Хранилище разблокировано"},"vault-locked-msg":{"da":"Nøgleboks låst","en":"Vault locked","de":"Vault gesperrt","es":"Vault bloqueado","zh":"保险库已锁定","ru":"Хранилище заблокировано"},"vault-disabled":{"da":"Nøgleboks slået fra","en":"Vault disabled","de":"Vault deaktiviert","es":"Vault desactivado","zh":"保险库已关闭","ru":"Хранилище отключено"},"vault-disable-confirm":{"da":"Slå krypteret nøgleboks fra? Nøglerne fjernes fra browseren.","en":"Disable the encrypted vault? The keys will be removed from this browser.","de":"Verschlüsselten Vault deaktivieren? Die Schlüssel werden aus diesem Browser entfernt.","es":"¿Desactivar el vault cifrado? Las claves se eliminarán de este navegador.","zh":"关闭加密保险库？密钥将从浏览器中移除。","ru":"Отключить зашифрованное хранилище? Ключи будут удалены из этого браузера."},"vault-empty":{"da":"Ingen vault fundet","en":"No vault found","de":"Kein Vault gefunden","es":"No se encontró ningún vault","zh":"未找到保险库","ru":"Хранилище не найдено"},"vault-active":{"da":"Krypteret nøgleboks aktiv","en":"Encrypted vault active","de":"Verschlüsselter Vault aktiv","es":"Vault cifrado activo","zh":"加密保险库已启用","ru":"Зашифрованное хранилище активно"},"vault-auto-lock":{"da":"Auto-lås","en":"Auto-lock","de":"Auto-Lock","es":"Bloqueo automático","zh":"自动锁定","ru":"Автоблокировка"},"vault-disable":{"da":"Slå fra","en":"Disable","de":"Deaktivieren","es":"Desactivar","zh":"关闭","ru":"Отключить"},"vault-storage-fail":{"da":"Kunne ikke gemme nøgleboksen (plads?)","en":"Could not save the vault (storage?)","de":"Vault konnte nicht gespeichert werden (Speicher?)","es":"No se pudo guardar el vault (¿espacio?)","zh":"无法保存保险库（空间不足？）","ru":"Не удалось сохранить хранилище (место?)"},"vault-enable-warn":{"da":"ADVARSEL: Adgangskoden kan IKKE gendannes. Glemmer du den, er API-nøgler og signaturnøgle tabt for altid. Tag en backup, lige efter nøgleboksen er aktiveret. Fortsæt?","en":"WARNING: The password CANNOT be recovered. If you forget it, your API keys and signing key are lost forever. Take a backup right after enabling the vault. Continue?","de":"WARNUNG: Das Passwort kann NICHT wiederhergestellt werden. Wenn Sie es vergessen, sind API-Schlüssel und Signaturschlüssel für immer verloren. Erstellen Sie direkt nach der Aktivierung ein Backup. Fortfahren?","es":"AVISO: La contraseña NO se puede recuperar. Si la olvidas, tus claves API y de firma se perderán para siempre. Haz una copia justo después de activar el vault. ¿Continuar?","zh":"警告：密码无法恢复。一旦忘记，API 密钥和签名密钥将永久丢失。请在启用保险库后立即备份。继续？","ru":"ВНИМАНИЕ: Пароль НЕВОЗМОЖНО восстановить. Если вы его забудете, API-ключи и ключ подписи будут потеряны навсегда. Сделайте резервную копию сразу после включения хранилища. Продолжить?"},"vault-backup-offer":{"da":"Tag en krypteret backup af nøgleboksen nu? Den kan gendannes på en anden maskine med samme adgangskode.","en":"Take an encrypted backup of the vault now? It can be restored on another machine with the same password.","de":"Jetzt ein verschlüsseltes Backup des Vaults erstellen? Es kann mit demselben Passwort auf einem anderen Rechner wiederhergestellt werden.","es":"¿Crear ahora una copia cifrada del vault? Puede restaurarse en otra máquina con la misma contraseña.","zh":"现在创建保险库的加密备份吗？可在另一台机器上用相同密码恢复。","ru":"Создать зашифрованную резервную копию хранилища сейчас? Её можно восстановить на другой машине с тем же паролем."},"vault-backup":{"da":"Backup","en":"Backup","de":"Backup","es":"Copia","zh":"备份","ru":"Копия"},"vault-restore":{"da":"Gendan backup","en":"Restore backup","de":"Backup wiederherstellen","es":"Restaurar copia","zh":"恢复备份","ru":"Восстановить копию"},"vault-backup-saved":{"da":"Krypteret backup gemt – opbevar den sikkert","en":"Encrypted backup saved – store it safely","de":"Verschlüsseltes Backup gespeichert – sicher aufbewahren","es":"Copia cifrada guardada: guárdala en lugar seguro","zh":"加密备份已保存——请妥善保管","ru":"Зашифрованная копия сохранена — храните её в безопасности"},"vault-backup-overwrite":{"da":"Der findes allerede en nøgleboks i denne browser. Erstat den med backuppen?","en":"A vault already exists in this browser. Replace it with the backup?","de":"In diesem Browser existiert bereits ein Vault. Durch das Backup ersetzen?","es":"Ya existe un vault en este navegador. ¿Reemplazarlo con la copia?","zh":"此浏览器中已有保险库。用备份替换它吗？","ru":"В этом браузере уже есть хранилище. Заменить его копией?"},"vault-backup-restored":{"da":"Backup gendannet – nøgleboksen er åben","en":"Backup restored – the vault is open","de":"Backup wiederhergestellt – der Vault ist offen","es":"Copia restaurada: el vault está abierto","zh":"备份已恢复——保险库已打开","ru":"Копия восстановлена — хранилище открыто"},"vault-backup-badfile":{"da":"Filen er ikke en Hugin-nøgleboks-backup","en":"The file is not a Hugin vault backup","de":"Die Datei ist kein Hugin-Vault-Backup","es":"El archivo no es una copia del vault de Hugin","zh":"该文件不是 Hugin 保险库备份","ru":"Файл не является резервной копией хранилища Hugin"}};
        Object.keys(OD_VAULT_I18N).forEach(function(k){
          L.forEach(function(l){ if (translations[l] && !Object.prototype.hasOwnProperty.call(translations[l],k) && OD_VAULT_I18N[k][l]) translations[l][k] = OD_VAULT_I18N[k][l]; });
        });
        /* v9.290: ens rettelser af generiske labels – produktnavne og filformater bevares */
        var OD_LABEL_FIX = {
        "grp-api":{"da": "API & endpoints", "en": "API & Endpoints", "de": "API & Endpunkte", "es": "API y endpoints", "zh": "API 与端点", "ru": "API и эндпоинты"},
        "grp-cicd":{"da": "CI/CD & kildekontrol", "en": "CI/CD & Source Control", "de": "CI/CD & Versionskontrolle", "es": "CI/CD y control de versiones", "zh": "CI/CD 与源代码管理", "ru": "CI/CD и контроль версий"},
        "grp-cloud":{"da": "Cloud & DevOps", "en": "Cloud & DevOps", "de": "Cloud & DevOps", "es": "Nube y DevOps", "zh": "云服务与 DevOps", "ru": "Облака и DevOps"},
        "grp-db":{"da": "Database & CMS", "en": "Database & CMS", "de": "Datenbank & CMS", "es": "Base de datos y CMS", "zh": "数据库与 CMS", "ru": "Базы данных и CMS"},
        "grp-login":{"da": "Login & administration", "en": "Login & Administration", "de": "Anmeldung & Administration", "es": "Inicio de sesión y administración", "zh": "登录与管理", "ru": "Вход и администрирование"},
        "grp-recon":{"da": "Recon & trusselintelligens", "en": "Recon & Threat Intelligence", "de": "Aufklärung & Bedrohungsanalyse", "es": "Reconocimiento e inteligencia de amenazas", "zh": "侦察与威胁情报", "ru": "Разведка и анализ угроз"},
        "grp-secrets":{"da": "Secrets & legitimationsoplysninger", "en": "Secrets & Credentials", "de": "Secrets & Zugangsdaten", "es": "Secretos y credenciales", "zh": "机密与凭据", "ru": "Секреты и учётные данные"},
        "opt-admin":{"da": "Adminpaneler", "en": "Admin Panels", "de": "Admin-Panels", "es": "Paneles de administración", "zh": "管理面板", "ru": "Панели администрирования"},
        "opt-clientsecret":{"da": "OAuth-klienthemmeligheder", "en": "OAuth client secrets", "de": "OAuth-Client-Secrets", "es": "Secretos de cliente OAuth", "zh": "OAuth 客户端密钥", "ru": "Клиентские секреты OAuth"},
        "opt-dbconn":{"da": "Database-forbindelsesstrenger", "en": "Database Connection Strings", "de": "Datenbank-Verbindungszeichenfolgen", "es": "Cadenas de conexión a bases de datos", "zh": "数据库连接字符串", "ru": "Строки подключения к базам данных"},
        "opt-sqldump":{"da": "SQL-database-dumps", "en": "SQL Database Dumps", "de": "SQL-Datenbank-Dumps", "es": "Volcados de bases de datos SQL", "zh": "SQL 数据库转储", "ru": "Дампы баз данных SQL"},
        "opt-legal-beneficial":{"da": "Reelt ejerskab", "en": "Beneficial ownership", "de": "Wirtschaftlich Berechtigte", "es": "Beneficiario efectivo", "zh": "受益所有权", "ru": "Бенефициарное владение"},
        "opt-vuln-error":{"da": "Kritiske fejl / stack traces", "en": "Fatal errors / stack traces", "de": "Schwerwiegende Fehler / Stack Traces", "es": "Errores fatales / trazas de pila", "zh": "致命错误 / 堆栈跟踪", "ru": "Критические ошибки / трассировки стека"},
        "opt-vuln-xxe":{"da": "XXE (DOCTYPE i XML)", "en": "XXE (DOCTYPE in XML)", "de": "XXE (DOCTYPE in XML)", "es": "XXE (DOCTYPE en XML)", "zh": "XXE（XML 中的 DOCTYPE）", "ru": "XXE (DOCTYPE в XML)"},
        "opt-s3":{"da": "AWS S3-buckets", "en": "AWS S3 Buckets", "de": "AWS S3-Buckets", "es": "Buckets de AWS S3", "zh": "AWS S3 存储桶", "ru": "Ведра AWS S3"},
        "opt-azureblob":{"da": "Azure Blob-lagring", "en": "Azure Blob Storage", "de": "Azure Blob-Speicher", "es": "Almacenamiento Blob de Azure", "zh": "Azure Blob 存储", "ru": "Хранилище BLOB Azure"},
        "opt-gcsbucket":{"da": "Google Cloud-lagring", "en": "Google Cloud Storage", "de": "Google Cloud-Speicher", "es": "Almacenamiento en Google Cloud", "zh": "Google Cloud 存储", "ru": "Хранилище Google Cloud"},
        "opt-grafana":{"da": "Grafana-dashboard", "en": "Grafana Dashboard", "de": "Grafana-Dashboard", "es": "Panel de Grafana", "zh": "Grafana 仪表盘", "ru": "Панель Grafana"},
        "opt-k8sdash":{"da": "Kubernetes-dashboard", "en": "Kubernetes Dashboard", "de": "Kubernetes-Dashboard", "es": "Panel de Kubernetes", "zh": "Kubernetes 仪表盘", "ru": "Панель Kubernetes"},
        "opt-kibana":{"da": "Kibana-grænseflade", "en": "Kibana Interface", "de": "Kibana-Oberfläche", "es": "Interfaz de Kibana", "zh": "Kibana 界面", "ru": "Интерфейс Kibana"},
        "opt-swagger":{"da": "Swagger / OpenAPI-brugerflade", "en": "Swagger / OpenAPI UI", "de": "Swagger / OpenAPI-Oberfläche", "es": "Interfaz de Swagger / OpenAPI", "zh": "Swagger / OpenAPI 界面", "ru": "Swagger / интерфейс OpenAPI"},
        "opt-graphql":{"da": "GraphQL-endpoints", "en": "GraphQL Endpoints", "de": "GraphQL-Endpunkte", "es": "Endpoints de GraphQL", "zh": "GraphQL 端点", "ru": "GraphQL-эндпоинты"},
        "opt-postman":{"da": "Postman-samlinger", "en": "Postman Collections", "de": "Postman-Sammlungen", "es": "Colecciones de Postman", "zh": "Postman 集合", "ru": "Коллекции Postman"},
        "opt-jenkinslogs":{"da": "Jenkins-byggelogs", "en": "Jenkins Build Logs", "de": "Jenkins-Build-Logs", "es": "Registros de compilación de Jenkins", "zh": "Jenkins 构建日志", "ru": "Журналы сборок Jenkins"},
        "opt-k8s":{"da": "Kubernetes / Docker-hemligheder", "en": "Kubernetes / Docker Secrets", "de": "Kubernetes / Docker-Secrets", "es": "Secretos de Kubernetes / Docker", "zh": "Kubernetes / Docker 机密", "ru": "Секреты Kubernetes / Docker"},
        "opt-mqtt":{"da": "MQTT-broker / IoT-beskedkøer", "en": "MQTT Broker / IoT Message Queues", "de": "MQTT-Broker / IoT-Nachrichtenwarteschlangen", "es": "Broker MQTT / colas de mensajes IoT", "zh": "MQTT 代理 / IoT 消息队列", "ru": "Брокер MQTT / очереди сообщений IoT"},
        "opt-vt":{"da": "VirusTotal-domæne-API", "en": "VirusTotal Domain API", "de": "VirusTotal-Domain-API", "es": "API de dominios de VirusTotal", "zh": "VirusTotal 域名 API", "ru": "API доменов VirusTotal"},
        "opt-tfstate":{"da": "Terraform-tilstand (.tfstate)", "en": "Terraform State (.tfstate)", "de": "Terraform-Status (.tfstate)", "es": "Estado de Terraform (.tfstate)", "zh": "Terraform 状态（.tfstate）", "ru": "Состояние Terraform (.tfstate)"},
        "opt-gitlab":{"da": "Selvhostet GitLab", "en": "Self-hosted GitLab", "de": "Selbst gehostetes GitLab", "es": "GitLab autoalojado", "zh": "自托管 GitLab", "ru": "Самостоятельно размещённый GitLab"},
        "opt-oci":{"da": "Oracle Cloud-konfigurationer", "en": "Oracle Cloud configs", "de": "Oracle-Cloud-Konfigurationen", "es": "Configuraciones de Oracle Cloud", "zh": "Oracle Cloud 配置", "ru": "Конфигурации Oracle Cloud"},
        "opt-ac-preprint":{"da": "Preprints", "en": "Preprints", "de": "Preprints", "es": "Preprints", "zh": "预印本", "ru": "Препринты"},
        "opt-ha":{"da": "Home Assistant / smart-home-hubs", "en": "Home Assistant / Smart Home Hubs", "de": "Home Assistant / Smart-Home-Hubs", "es": "Home Assistant / centros de hogar inteligente", "zh": "Home Assistant / 智能家居中心", "ru": "Home Assistant / хабы умного дома"}
        };
        window.OD_LABEL_FIX = OD_LABEL_FIX;
          Object.keys(OD_LABEL_FIX).forEach(function(k){
            ['da','en','de','es','zh','ru'].forEach(function(l){
              if (translations[l] && OD_LABEL_FIX[k][l]) translations[l][k] = OD_LABEL_FIX[k][l];
            });
          });

        })();

        /* ===== CHANGELOG (v8.18) ===== */
        const OD_CHANGELOG = {
  "da": [
    {
      "v": "9.498",
      "date": "2026-12-03",
      "t": "Tilføjede 19 nye dork-presets: mappe-lister, access/error logs, robots/sitemap/security.txt, install-filer, wp-uploads, htaccess, bruger-SQL/CSV, MySQL/ODBC/PostgreSQL/PHP-fejl og Apache/Nginx/IIS-default/server-info. Tilføjede også defensiv GHDB-paritet: webshell-fodspor, upload/install/phpMyAdmin/config-eksponeringer, log/passwd/web.config credentials. Alle tekster på 6 sprog."
    },
    {
      "v": "9.497",
      "date": "2026-12-03",
      "t": "Nøgleboksen viser nu en tydelig advarsel om, at adgangskoden ikke kan gendannes, før den aktiveres, og tilbyder straks en krypteret backup. Backup kan eksporteres som fil og gendannes på en anden maskine med samme adgangskode; forkert kode eller ugyldig fil afvises uden at ødelægge den eksisterende nøgleboks. Alle tekster på 6 sprog."
    },
    {
      "v": "9.496",
      "date": "2026-12-03",
      "t": "Appen er opdelt i vedligeholdelige kildemoduler i src/ (12 CSS-filer, 21 JS-moduler, hovedappen i 26 navngivne dele, vendor-biblioteker separat) med en build-pipeline: npm run build samler Hugin.html byte-identisk, npm run sync trækker den ud igen, og npm test fejler hvis kilder og fil driver fra hinanden. Hugin.html er fortsat én portabel fil der kan åbnes direkte."
    }
  ],
  "en": [
    {
      "v": "9.498",
      "date": "2026-12-03",
      "t": "Added 19 new dork presets: directory listings, access/error logs, robots/sitemap/security.txt, install files, wp-uploads, htaccess, user SQL/CSV, MySQL/ODBC/PostgreSQL/PHP errors, and Apache/Nginx/IIS default/server-info. Also added defensive GHDB parity: webshell footprints, upload/install/phpMyAdmin/config exposures, log/passwd/web.config credentials. All texts in 6 languages."
    },
    {
      "v": "9.497",
      "date": "2026-12-03",
      "t": "The vault now shows a clear warning that the password cannot be recovered before enabling, and immediately offers an encrypted backup. The backup can be exported as a file and restored on another machine with the same password; a wrong password or invalid file is rejected without damaging the existing vault. All texts in 6 languages."
    },
    {
      "v": "9.496",
      "date": "2026-12-03",
      "t": "The app is split into maintainable source modules in src/ (12 CSS files, 21 JS modules, the main app in 26 named parts, vendor libraries separate) with a build pipeline: npm run build reassembles Hugin.html byte-identically, npm run sync extracts it again, and npm test fails if sources and file drift apart. Hugin.html remains one portable file that opens directly."
    }
  ],
  "de": [
    {
      "v": "9.498",
      "date": "2026-12-03",
      "t": "19 neue Dork-Presets hinzugefügt: Verzeichnislisten, Access/Error-Logs, robots/sitemap/security.txt, Install-Dateien, wp-uploads, htaccess, Benutzer-SQL/CSV, MySQL/ODBC/PostgreSQL/PHP-Fehler und Apache/Nginx/IIS-Standardseiten/server-info. Außerdem defensive GHDB-Parität: Webshell-Spuren, Upload/Install/phpMyAdmin/Config-Exponierungen, Log/passwd/web.config-Zugangsdaten. Alle Texte in 6 Sprachen."
    },
    {
      "v": "9.497",
      "date": "2026-12-03",
      "t": "Der Vault zeigt vor der Aktivierung eine deutliche Warnung, dass das Passwort nicht wiederhergestellt werden kann, und bietet sofort ein verschlüsseltes Backup an. Das Backup kann als Datei exportiert und mit demselben Passwort auf einem anderen Rechner wiederhergestellt werden; falsches Passwort oder ungültige Datei werden abgelehnt, ohne den bestehenden Vault zu beschädigen. Alle Texte in 6 Sprachen."
    },
    {
      "v": "9.496",
      "date": "2026-12-03",
      "t": "Die App ist in wartbare Quellmodule in src/ aufgeteilt (12 CSS-Dateien, 21 JS-Module, die Haupt-App in 26 benannte Teile, Vendor-Bibliotheken separat) mit einer Build-Pipeline: npm run build setzt Hugin.html byte-identisch zusammen, npm run sync extrahiert sie wieder, und npm test schlägt fehl, wenn Quellen und Datei auseinanderlaufen. Hugin.html bleibt eine portable Datei, die sich direkt öffnen lässt."
    }
  ],
  "es": [
    {
      "v": "9.498",
      "date": "2026-12-03",
      "t": "Se añadieron 19 nuevos presets de dorks: listados de directorios, logs access/error, robots/sitemap/security.txt, archivos install, wp-uploads, htaccess, SQL/CSV de usuarios, errores MySQL/ODBC/PostgreSQL/PHP y páginas predeterminadas/server-info de Apache/Nginx/IIS. También se añadió paridad defensiva GHDB: huellas de webshell, exposiciones upload/install/phpMyAdmin/config, credenciales en logs/passwd/web.config. Todos los textos en 6 idiomas."
    },
    {
      "v": "9.497",
      "date": "2026-12-03",
      "t": "El vault ahora muestra un aviso claro de que la contraseña no se puede recuperar antes de activarse, y ofrece de inmediato una copia cifrada. La copia puede exportarse como archivo y restaurarse en otra máquina con la misma contraseña; una contraseña incorrecta o un archivo inválido se rechazan sin dañar el vault existente. Todos los textos en 6 idiomas."
    },
    {
      "v": "9.496",
      "date": "2026-12-03",
      "t": "La aplicación se divide en módulos fuente mantenibles en src/ (12 archivos CSS, 21 módulos JS, la aplicación principal en 26 partes con nombre, bibliotecas vendor separadas) con una canalización de build: npm run build reensambla Hugin.html de forma idéntica byte a byte, npm run sync lo extrae de nuevo, y npm test falla si las fuentes y el archivo divergen. Hugin.html sigue siendo un único archivo portable que se abre directamente."
    }
  ],
  "zh": [
    {
      "v": "9.498",
      "date": "2026-12-03",
      "t": "新增 19 个 dork 预设：目录列表、access/error 日志、robots/sitemap/security.txt、安装文件、wp-uploads、htaccess、用户 SQL/CSV、MySQL/ODBC/PostgreSQL/PHP 错误，以及 Apache/Nginx/IIS 默认页面/server-info。还增加了防御性 GHDB 覆盖：webshell 痕迹、上传/安装/phpMyAdmin/配置暴露、日志/passwd/web.config 凭据。全部文本支持 6 种语言。"
    },
    {
      "v": "9.497",
      "date": "2026-12-03",
      "t": "保险库启用前现在会明确警告密码无法恢复，并立即提供加密备份。备份可导出为文件，并在另一台机器上用相同密码恢复；错误密码或无效文件会被拒绝，且不会损坏现有保险库。全部文本支持 6 种语言。"
    },
    {
      "v": "9.496",
      "date": "2026-12-03",
      "t": "应用已拆分为 src/ 中可维护的源码模块（12 个 CSS 文件、21 个 JS 模块、主应用拆为 26 个命名部分、vendor 库独立），并配有构建流水线：npm run build 逐字节一致地重组 Hugin.html，npm run sync 重新提取，npm test 在源码与文件不一致时失败。Hugin.html 仍是可直接打开的单一便携文件。"
    }
  ],
  "ru": [
    {
      "v": "9.498",
      "date": "2026-12-03",
      "t": "Добавлено 19 новых пресетов dork: листинги каталогов, access/error логи, robots/sitemap/security.txt, файлы install, wp-uploads, htaccess, пользовательские SQL/CSV, ошибки MySQL/ODBC/PostgreSQL/PHP и страницы по умолчанию/server-info Apache/Nginx/IIS. Также добавлен оборонительный паритет GHDB: следы webshell, раскрытия upload/install/phpMyAdmin/config, учётные данные в log/passwd/web.config. Все тексты на 6 языках."
    },
    {
      "v": "9.497",
      "date": "2026-12-03",
      "t": "Хранилище теперь перед включением показывает чёткое предупреждение о невозможности восстановления пароля и сразу предлагает зашифрованную резервную копию. Копию можно экспортировать в файл и восстановить на другой машине с тем же паролем; неверный пароль или некорректный файл отклоняются без повреждения существующего хранилища. Все тексты на 6 языках."
    },
    {
      "v": "9.496",
      "date": "2026-12-03",
      "t": "Приложение разделено на поддерживаемые исходные модули в src/ (12 CSS-файлов, 21 JS-модуль, основное приложение на 26 именованных частей, vendor-библиотеки отдельно) с конвейером сборки: npm run build собирает Hugin.html байт-в-байт, npm run sync извлекает его обратно, а npm test завершается ошибкой при расхождении источников и файла. Hugin.html остаётся одним портативным файлом, который открывается напрямую."
    }
  ]
};
        const OD_CL_DETAIL = {};
        function odClCol(str){
            /* v8.45: [c:#hex]tekst[/c] -> farvet prik + farvet tekst (advarsels-skalaens farver) */
            return String(str).replace(/\[c:(#[0-9a-fA-F]{6})\]([\s\S]*?)\[\/c\]/g, function(_, hex, txt){
                return '<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle;"><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:' + hex + ';"></i><b style="color:' + hex + ';">' + txt + '</b></span>';
            });
        }
        function odRenderChangelog(){
            var sel = document.getElementById('languageSelect');
            var lang = (sel && OD_CHANGELOG[sel.value]) ? sel.value : 'da';
            var list = OD_CHANGELOG[lang] || OD_CHANGELOG.da;
            var dict = (sel && translations[sel.value]) || translations.da || {};
            var box = document.getElementById('od-changelog');
            if (!box) return;
            var vnum = function (v) { var m = /v?(\d+)\.(\d+)/.exec(String(v || '')); return m ? (parseInt(m[1], 10) * 100 + parseInt(m[2], 10)) : 0; }; /* v9.206: 'v'-præfiks er nu valgfrit - både '9.205' og 'v9.164' tolkes korrekt */
            /* v9.218: preview i changelog-listen - foerste 10 ord + '…mere'; den fulde tekst staar i detaljen (Klik for detaljer) */
            var odClCut = function (t) {
                var tt = String(t || '').trim().replace(/\s+/g, ' ');
                var w = tt.split(' ');
                if (w.length <= 10) return odClCol(tt);
                return odClCol(w.slice(0, 10).join(' ').replace(/[,.;:…]\s*$/, '')) + ' <span style="font-style:normal;">…' + (dict['chlog-more'] || 'mere') + '</span>';
            };
            var item = function (e) {
                var det = (typeof OD_CL_DETAIL !== 'undefined' && OD_CL_DETAIL[e.v]) || {};
                var bullets = det[lang] || det.da || det.en || [];
                var bl = bullets.length ? '<ul style="margin:6px 0 0 0;padding-left:18px;font-size:12.5px;color:var(--text-muted);">' + bullets.map(function (b) { return '<li style="margin:2px 0;">' + odClCol(b) + '</li>'; }).join('') + '</ul>' : '';
                return '<div class="od-cl-item" style="padding:10px 0 10px 14px;border-bottom:1px solid rgba(148,163,184,.18);border-left:3px solid #4ade80;">'
                    + '<b style="color:#4ade80;">' + e.v + '</b> <span style="color:var(--text-muted);font-size:11px;">' + odClCut(e.t) + '</span>'
                    + '<span class="od-cl-arrow" title="Klik for detaljer" style="float:right;color:var(--text-muted);font-size:14px;padding:1px 10px;margin:-2px -10px;cursor:pointer;user-select:none;">&#9656;</span>'
                    + '<div class="od-cl-detail" style="display:none;"><div style="font-size:13px;margin-top:2px;">' + odClCol(e.t) + '</div>' + bl + '</div></div>';
            };
            /* v9.107: listen viser udelukkende de 10 nyeste opdateringer; aeldre versioner samles i arkivet */
            var sorted = list.slice().sort(function (a, b) { return vnum(b.v) - vnum(a.v); });
            var recent = sorted.slice(0, 10), arch = sorted.slice(10);
            var html = recent.map(item).join('');
            if (arch.length) {
                html += '<div class="od-cl-archhead" id="od-cl-archhead" style="padding:10px 0 8px 14px;cursor:pointer;color:var(--text-muted);font-size:12.5px;border-bottom:1px solid rgba(148,163,184,.18);" role="button" tabindex="0">&#9656; ' + (dict['chlog-archive'] || 'Arkiv') + ' (' + arch.length + ')</div>'
                    + '<div id="od-cl-archbox" style="display:none;">' + arch.map(item).join('') + '</div>';
            }
            box.innerHTML = html;
            box.querySelectorAll('.od-cl-arrow').forEach(function (arw) {
                arw.onclick = function (ev) {
                    if (ev) ev.stopPropagation();
                    var it = arw.closest('.od-cl-item');
                    if (!it) return;
                    var d = it.querySelector('.od-cl-detail');
                    var vis = d.style.display === 'none' || !d.style.display;
                    d.style.display = vis ? 'block' : 'none';
                    arw.innerHTML = vis ? '&#9662;' : '&#9656;';
                };
            });
            var head = document.getElementById('od-cl-archhead');
            if (head) {
                var flip = function () {
                    var b = document.getElementById('od-cl-archbox');
                    var vis = b.style.display === 'none' || !b.style.display;
                    b.style.display = vis ? 'block' : 'none';
                    head.innerHTML = (vis ? '&#9662; ' : '&#9656; ') + (dict['chlog-archive'] || 'Arkiv') + ' (' + arch.length + ')';
                };
                head.onclick = flip;
                head.onkeydown = function (ev) { if (ev && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); flip(); } };
            }
        }
        /* ===== v9.19: sprog-auto-detektion ved opstart =====
           1) Browser-/OS-sprog matchet mod de 6 understoettede sprog (da/en/de/es/zh/ru) -> bruges med det samme
           2) Ingen af de 6 i browseren -> landekode via ipwho.is som sekundaert signal (lande med et af de 6 sprog)
           3) Ingen match / fejl / offline -> engelsk (sidste default). Manuelt valg vinder altid. */
        var OD_LANG_CC = { DK: 'da', DE: 'de', AT: 'de', CH: 'de', LI: 'de', ES: 'es', MX: 'es', AR: 'es', CL: 'es', CO: 'es', PE: 'es', RU: 'ru', BY: 'ru', KZ: 'ru', CN: 'zh', TW: 'zh', HK: 'zh', SG: 'zh' };
