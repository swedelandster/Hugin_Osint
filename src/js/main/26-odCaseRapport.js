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
        "grp-chrono":{"da": "Chronolocation & verifikation", "en": "Chronolocation & Verification", "de": "Chronolokation & Verifikation", "es": "Cronolocalización y verificación", "zh": "时间定位与验证", "ru": "Хронолокация и верификация"},
        "grp-sanc":{"da": "Sanktioner & finansiel kriminalitet", "en": "Sanctions & Financial Crime", "de": "Sanktionen & Finanzkriminalität", "es": "Sanciones y delitos financieros", "zh": "制裁与金融犯罪", "ru": "Санкции и финансовые преступления"},
        "grp-tender":{"da": "Udbud & offentlige indkøb", "en": "Tenders & Public Procurement", "de": "Ausschreibungen & öffentliche Beschaffung", "es": "Licitaciones y contratación pública", "zh": "招标与公共采购", "ru": "Тендеры и госзакупки"},
        "grp-meta":{"da": "Dokumentmetadata & billedspor", "en": "Document Metadata & Image Traces", "de": "Dokumentmetadaten & Bildspuren", "es": "Metadatos de documentos y rastros de imagen", "zh": "文档元数据与图像痕迹", "ru": "Метаданные документов и следы изображений"},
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
    {"v":"9.570","date":"2026-12-07","t":"Preset-ticker glattet og farvekodet: ruller nu trinløst uden spring ved loop-grænsen, hvert nyt preset vises i sin kategoris farve (samme farver som preset-listen), og bredden følger visningen – fuld bredde i Basis, smallere felt i Avanceret."},
    {"v":"9.569","date":"2026-12-07","t":"Preset-ticker gjort roligere og bredere: ruller nu over 60 sekunder i stedet for 26 og er udvidet til 340px, så flere nye presets er synlige ad gangen."},
    {"v":"9.568","date":"2026-12-07","t":"Presets-ticker: en lille rullende liste til venstre for kategori/tælle-badgen i ‘Presets Efter Kategori’ viser nyligt tilføjede presets (data.gouv.fr, Common Crawl, Curia, Europe PMC, NVD m.fl.). ‘Nulstil alle presets’ bliver rød, mens et preset/filter er aktivt."},
    {"v":"9.567","date":"2026-12-07","t":"Presets: 23 seriøse internationale presets tilføjet (849 → 872) – data.gouv.fr, Common Crawl/Wayback CDX, Wikidata/DBpedia, Curia, Europe PMC, NVD/CISA KEV/GitHub Advisory, OFAC/EU-sanktioner og Crossref/OpenAlex."},
    {"v":"9.566","date":"2026-12-07","t":"Logo endnu større (96px): Basis/Avanceret-knappen er flyttet til et overlay-chip nede i logoets højre hjørne, så logoet fylder hele højden."},
    {"v":"9.565","date":"2026-12-07","t":"Logo forstørret: ravn-logoet vises nu i 72px højde (mod tidligere 44px), så det er tydeligt synligt i topbaren. Basis/Avanceret-knappen bliver stående under logoet."},
    {"v":"9.564","date":"2026-12-07","t":"Logo: nyt ravn-logo (cyber-hud, blå/sølv) erstatter det gamle indbyggede globus-logo i topbaren; billedet er indlejret som data-URI og vises i samme højde som før."},
    {"v":"9.563","date":"2026-12-07","t":"‘Nulstil alle presets’ rydder nu også de dork-felter, presets har fyldt (filetype/inurl/intitle m.fl.) ved additive kombinationer – manuelt indtastede søgeord og domæne bevares, så man ikke længere behøver ‘Nulstil alt’ for at starte forfra med presets."},
    {"v":"9.562","date":"2026-12-07","t":"Hurtige Værktøjer: ‘Lokale værktøjer’ er slået sammen med ‘OSINT-opslag’ til én indgang – theHarvester/exiftool/Wayback/Batch står nu side om side med IP-, CVE-, CT-, ASN- og LEI-opslagene. Ingen funktioner fjernet; dokumentationen opdateret."},
    {"v":"9.561","date":"2026-12-07","t":"Alt-i-én-batch: Leaflet er nu indbygget (ingen CDN), Content-Security-Policy i app + service worker, Chart.js indlæses kun ved Dashboard-åbning, ny datasæt-søgning med dork-operatorer over importerede filer (lokal IndexedDB), mobil-baselines og desktop-opdateringstest."},
    {"v":"9.560","date":"2026-12-07","t":"API-søgemaskiner: Tavily og Exa tilføjet som ægte API-kilder (nøglefelter i API & Proxy + provider i live-søgning), plus nyt AI-agentværktøj web_search, der bruger Brave/Tavily/Exa efter dine egne nøgler og udelader kilder uden nøgle."},
    {"v":"9.559","date":"2026-12-07","t":"Presets: 56 nye presets tilføjet til de mindste kategorier (793 → 849) – bl.a. flere .gov-kilder (Census, USAspending, HealthData), flere lande i nummerplader/udbud og flere login-/IoT-overflader."},
    {"v":"9.558","date":"2026-12-07","t":"Om-modal: modalens indholdsvindue stables nu over sidefoderen, så den gennemsigtige footer ikke længere skinner igennem ved bunden af Dokumentation."},
    {"v":"9.557","date":"2026-12-07","t":"Om-modal: fjernet dobbelte indvendige titler i Opdateringer, Systemdiagnostik, Dokumentation og Changelog – indholdet åbner nu direkte under overskriften uden et ekstra klik."},
    {"v":"9.556","date":"2026-12-07","t":"Om-modal: Systemdiagnostik åbner nu automatisk sammen med Om og kører med det samme – ét klik i stedet for to."},
    {"v":"9.555","date":"2026-12-07","t":"Desktop-opdatering: Electron-appen (≈ Hugin.html) tjekker nu selv GitHub ved start (og via Hjælp → Søg efter opdateringer). Findes der en nyere version, vises den eksisterende ‘Ny version tilgængelig’-badge og en bekræftelsesdialog; først efter ‘Opdater nu’ hentes filen og udskiftes atomisk, hvorefter appen genindlæses. Web/PWA-udgaven er upåvirket."},
    {"v":"9.554","date":"2026-12-07","t":"Ny Basis/Avanceret-visning under logoet: Basis viser kun kerneflowet (Dork Generator + Sagsstyring) og lukker åbne blokke ved skift, mens Avanceret viser alle værktøjer. Knappen markerer aktiv tilstand tydeligt, husker valget og følger sproget. Presets har nu ‘Nulstil alle presets’, som bliver rød når et preset/filter er aktivt."},
    {"v":"9.553","date":"2026-12-06","t":"Fjernet den lille 'Anonymitet før søgning'-bjælke i dork-generatoren (den fulde anonymitetssektion nederst i fanen er bevaret). Forrige forsøg blev overskrevet af en synkronisering – nu er ændringen verificeret i den byggede fil."},
    {"v":"9.552","date":"2026-12-06","t":"Fjernet den lille 'Anonymitet før søgning'-bjælke i dork-generatoren; den fulde anonymitetssektion nederst på siden er bevaret."}
  ],
  "en": [
    {"v":"9.570","date":"2026-12-07","t":"Preset ticker smoothed and colour-coded: now scrolls seamlessly with no jump at the loop point, each new preset shows in its category colour (same colours as the preset list), and the width follows the view – full width in Basic, narrower field in Advanced."},
    {"v":"9.569","date":"2026-12-07","t":"Preset ticker made calmer and wider: now scrolls over 60 seconds instead of 26 and widened to 340px, so more new presets are visible at once."},
    {"v":"9.568","date":"2026-12-07","t":"Preset ticker: a small scrolling list just left of the category/count badge in ‘Presets by Category’ shows recently added presets (data.gouv.fr, Common Crawl, Curia, Europe PMC, NVD, etc.). ‘Reset all presets’ turns red while a preset/filter is active."},
    {"v":"9.567","date":"2026-12-07","t":"Presets: 23 serious international presets added (849 → 872) – data.gouv.fr, Common Crawl/Wayback CDX, Wikidata/DBpedia, Curia, Europe PMC, NVD/CISA KEV/GitHub Advisory, OFAC/EU sanctions and Crossref/OpenAlex."},
    {"v":"9.566","date":"2026-12-07","t":"Logo even larger (96px): the Basic/Advanced button moved to an overlay chip in the logo's bottom-right corner, so the logo uses the full height."},
    {"v":"9.565","date":"2026-12-07","t":"Logo enlarged: the raven logo now renders at 72px tall (was 44px), making it clearly visible in the top bar. The Basic/Advanced button stays below the logo."},
    {"v":"9.564","date":"2026-12-07","t":"Logo: new raven logo (cyber HUD, blue/silver) replaces the old built-in globe logo in the top bar; the image is embedded as a data URI and shown at the same height as before."},
    {"v":"9.563","date":"2026-12-07","t":"‘Reset all presets’ now also clears the dork fields presets filled (filetype/inurl/intitle etc.) in additive combinations – manually typed keywords and domain are kept, so ‘Reset all’ is no longer needed to start over with presets."},
    {"v":"9.562","date":"2026-12-07","t":"Quick Tools: ‘Local tools’ merged into ‘OSINT lookups’ as a single entry – theHarvester/exiftool/Wayback/Batch now sit alongside the IP, CVE, CT, ASN and LEI lookups. Nothing removed; documentation updated."},
    {"v":"9.561","date":"2026-12-07","t":"All-in-one batch: Leaflet is now bundled (no CDN), Content-Security-Policy in app + service worker, Chart.js loads only when Dashboard opens, new dataset search with dork operators over imported files (local IndexedDB), mobile baselines and a desktop-update test."},
    {"v":"9.560","date":"2026-12-07","t":"API search engines: Tavily and Exa added as real API sources (key fields under API & Proxy + provider in live search), plus a new AI-agent web_search tool that uses Brave/Tavily/Exa with your own keys and skips keyless sources."},
    {"v":"9.559","date":"2026-12-07","t":"Presets: 56 new presets added to the smallest categories (793 → 849) – including more .gov sources (Census, USAspending, HealthData), more countries in plates/tenders and more login/IoT surfaces."},
    {"v":"9.558","date":"2026-12-07","t":"About modal: the modal content panel now stacks above the page footer, so the transparent footer no longer shows through at the bottom of Documentation."},
    {"v":"9.557","date":"2026-12-07","t":"About modal: removed duplicate inner titles in Updates, System diagnostics, Documentation and Changelog – content now opens directly under the heading without an extra click."},
    {"v":"9.556","date":"2026-12-07","t":"About modal: System diagnostics now opens automatically with About and runs immediately – one click instead of two."},
    {"v":"9.555","date":"2026-12-07","t":"Desktop update: the Electron app (bundled Hugin.html) now checks GitHub itself at startup (and via Help → Check for updates). If a newer version exists, the existing ‘New version available’ badge and a confirmation dialog appear; only after ‘Update now’ is the file downloaded and atomically replaced, then the app reloads. The web/PWA edition is unaffected."},
    {"v":"9.554","date":"2026-12-07","t":"New Basic/Advanced view under the logo: Basic shows only the core flow (Dork Generator + Case Management) and closes open sections when switching, while Advanced shows all tools. The control clearly marks the active state, remembers the choice and follows the language. Presets now has ‘Reset all presets’, which turns red when a preset/filter is active."},
    {"v":"9.553","date":"2026-12-06","t":"Removed the small 'Anonymity before searching' bar in the dork generator (the full anonymity section at the bottom of the tab is kept). The previous attempt was overwritten by a sync – the change is now verified in the built file."},
    {"v":"9.552","date":"2026-12-06","t":"Removed the small 'Anonymity before searching' bar in the dork generator; the full anonymity section at the bottom of the page is kept."}
  ],
  "de": [
    {"v":"9.570","date":"2026-12-07","t":"Preset-Ticker geglättet und farbcodiert: scrollt jetzt nahtlos ohne Sprung an der Schleifengrenze, jedes neue Preset erscheint in der Farbe seiner Kategorie (dieselben Farben wie die Preset-Liste), und die Breite folgt der Ansicht – volle Breite in Basis, schmaleres Feld in Erweitert."},
    {"v":"9.569","date":"2026-12-07","t":"Preset-Ticker ruhiger und breiter gemacht: scrollt jetzt über 60 Sekunden statt 26 und auf 340 px verbreitert, sodass mehr neue Presets gleichzeitig sichtbar sind."},
    {"v":"9.568","date":"2026-12-07","t":"Preset-Ticker: Eine kleine scrollende Liste links neben der Kategorie-/Zähl-Badge bei „Presets nach Kategorie“ zeigt kürzlich ergänzte Presets (data.gouv.fr, Common Crawl, Curia, Europe PMC, NVD usw.). „Alle Presets zurücksetzen“ wird rot, solange ein Preset/Filter aktiv ist."},
    {"v":"9.567","date":"2026-12-07","t":"Presets: 23 seriöse internationale Presets ergänzt (849 → 872) – data.gouv.fr, Common Crawl/Wayback CDX, Wikidata/DBpedia, Curia, Europe PMC, NVD/CISA KEV/GitHub Advisory, OFAC/EU-Sanktionen und Crossref/OpenAlex."},
    {"v":"9.566","date":"2026-12-07","t":"Logo noch größer (96 px): Die Schaltfläche Basis/Erweitert liegt jetzt als Overlay-Chip in der unteren rechten Ecke des Logos, sodass das Logo die volle Höhe nutzt."},
    {"v":"9.565","date":"2026-12-07","t":"Logo vergrößert: Das Raben-Logo wird jetzt mit 72 px Höhe angezeigt (vorher 44 px) und ist in der oberen Leiste clearly sichtbar. Die Schaltfläche Basis/Erweitert bleibt unter dem Logo."},
    {"v":"9.564","date":"2026-12-07","t":"Logo: Neues Raben-Logo (Cyber-HUD, Blau/Silber) ersetzt das alte eingebaute Globus-Logo in der oberen Leiste; das Bild ist als Data-URI eingebettet und wird in gleicher Höhe wie zuvor gezeigt."},
    {"v":"9.563","date":"2026-12-07","t":"„Alle Presets zurücksetzen“ löscht jetzt auch die von Presets gefüllten Dork-Felder (filetype/inurl/intitle usw.) bei additiven Kombinationen – manuell eingegebene Suchwörter und Domain bleiben erhalten, sodass „Alles zurücksetzen“ zum Neustart mit Presets nicht mehr nötig ist."},
    {"v":"9.562","date":"2026-12-07","t":"Schnellwerkzeuge: „Lokale Werkzeuge“ mit „OSINT-Abfragen“ zu einem Eintrag zusammengeführt – theHarvester/exiftool/Wayback/Batch stehen jetzt neben den IP-, CVE-, CT-, ASN- und LEI-Abfragen. Nichts entfernt; Dokumentation aktualisiert."},
    {"v":"9.561","date":"2026-12-07","t":"Alles-in-einem-Paket: Leaflet ist jetzt eingebettet (kein CDN), Content-Security-Policy in App + Service Worker, Chart.js lädt erst beim Öffnen des Dashboards, neue Datensatz-Suche mit Dork-Operatoren über importierte Dateien (lokales IndexedDB), mobile Baselines und ein Desktop-Update-Test."},
    {"v":"9.560","date":"2026-12-07","t":"API-Suchmaschinen: Tavily und Exa als echte API-Quellen ergänzt (Schlüsselfelder unter API & Proxy + Provider in der Live-Suche), plus neues KI-Agent-Werkzeug web_search, das Brave/Tavily/Exa mit deinen eigenen Schlüsseln nutzt und Quellen ohne Schlüssel auslässt."},
    {"v":"9.559","date":"2026-12-07","t":"Presets: 56 neue Presets zu den kleinsten Kategorien ergänzt (793 → 849) – u. a. weitere .gov-Quellen (Census, USAspending, HealthData), weitere Länder bei Kennzeichen/Ausschreibungen und neue Login-/IoT-Oberflächen."},
    {"v":"9.558","date":"2026-12-07","t":"Info-Modal: Das Inhaltsfeld des Modals liegt jetzt über der Seitenfußzeile, sodass die transparente Fußzeile am unteren Ende der Dokumentation nicht mehr durchscheint."},
    {"v":"9.557","date":"2026-12-07","t":"Info-Modal: doppelte Innentitel in Aktualisierungen, Systemdiagnose, Dokumentation und Änderungsprotokoll entfernt – der Inhalt öffnet jetzt direkt unter der Überschrift ohne einen zusätzlichen Klick."},
    {"v":"9.556","date":"2026-12-07","t":"Info-Modal: Die Systemdiagnose öffnet jetzt automatisch mit Info und läuft sofort – ein Klick statt zwei."},
    {"v":"9.555","date":"2026-12-07","t":"Desktop-Update: Die Electron-App (gebündeltes Hugin.html) prüft jetzt beim Start selbst GitHub (und über Hilfe → Nach Updates suchen). Gibt es eine neuere Version, erscheinen das vorhandene Badge „Neue Version verfügbar“ und ein Bestätigungsdialog; erst nach „Jetzt aktualisieren“ wird die Datei heruntergeladen und atomar ersetzt, danach lädt die App neu. Die Web-/PWA-Version ist nicht betroffen."},
    {"v":"9.554","date":"2026-12-07","t":"Neue Ansicht Basis/Erweitert unter dem Logo: Basis zeigt nur den Kernablauf (Dork-Generator + Fallverwaltung) und schließt beim Umschalten offene Blöcke, während Erweitert alle Werkzeuge zeigt. Die Steuerung markiert den aktiven Zustand klar, merkt sich die Wahl und folgt der Sprache. Presets hat jetzt „Alle Presets zurücksetzen“, rot wenn ein Preset/Filter aktiv ist."},
    {"v":"9.553","date":"2026-12-06","t":"Kleine Leiste „Anonymität vor der Suche“ im Dork-Generator entfernt (der vollständige Anonymitätsbereich unten im Tab bleibt). Der vorherige Versuch wurde von einer Synchronisierung überschrieben – die Änderung ist jetzt in der gebauten Datei verifiziert."},
    {"v":"9.552","date":"2026-12-06","t":"Kleine Leiste „Anonymität vor der Suche“ im Dork-Generator entfernt; der vollständige Anonymitätsbereich unten auf der Seite bleibt erhalten."}
  ],
  "es": [
    {"v":"9.570","date":"2026-12-07","t":"Ticker de presets suavizado y codificado por colores: ahora se desplaza sin saltos en el punto de bucle, cada preset nuevo se muestra en el color de su categoría (los mismos colores que la lista de presets) y el ancho sigue la vista: ancho completo en Básico, campo más estrecho en Avanzado."},
    {"v":"9.569","date":"2026-12-07","t":"Ticker de presets más tranquilo y ancho: ahora se desplaza en 60 segundos en vez de 26 y se amplió a 340 px, para que se vean más presets nuevos a la vez."},
    {"v":"9.568","date":"2026-12-07","t":"Ticker de presets: una pequeña lista deslizante a la izquierda de la insignia de categoría/conteo en «Presets por categoría» muestra los presets añadidos recientemente (data.gouv.fr, Common Crawl, Curia, Europe PMC, NVD, etc.). «Restablecer todos los presets» se pone rojo mientras hay un preset/filtro activo."},
    {"v":"9.567","date":"2026-12-07","t":"Presets: 23 presets internacionales serios añadidos (849 → 872): data.gouv.fr, Common Crawl/Wayback CDX, Wikidata/DBpedia, Curia, Europe PMC, NVD/CISA KEV/GitHub Advisory, sanciones OFAC/UE y Crossref/OpenAlex."},
    {"v":"9.566","date":"2026-12-07","t":"Logotipo aún más grande (96 px): el botón Básico/Avanzado se movió a un chip superpuesto en la esquina inferior derecha del logotipo, para que el logo ocupe toda la altura."},
    {"v":"9.565","date":"2026-12-07","t":"Logotipo ampliado: el logo del cuervo ahora se muestra a 72 px de alto (antes 44 px), bien visible en la barra superior. El botón Básico/Avanzado permanece bajo el logotipo."},
    {"v":"9.564","date":"2026-12-07","t":"Logotipo: nuevo logo del cuervo (HUD cibernético, azul/plata) reemplaza al antiguo globo integrado en la barra superior; la imagen está incrustada como data URI y se muestra a la misma altura que antes."},
    {"v":"9.563","date":"2026-12-07","t":"«Restablecer todos los presets» ahora también borra los campos dork rellenados por presets (filetype/inurl/intitle, etc.) en combinaciones aditivas: las palabras clave y el dominio escritos manualmente se conservan, por lo que ya no hace falta «Restablecer todo» para empezar con los presets."},
    {"v":"9.562","date":"2026-12-07","t":"Herramientas rápidas: «Herramientas locales» fusionado con «Consultas OSINT» en una sola entrada: theHarvester/exiftool/Wayback/Batch ahora están junto a las consultas de IP, CVE, CT, ASN y LEI. Nada eliminado; documentación actualizada."},
    {"v":"9.561","date":"2026-12-07","t":"Paquete todo en uno: Leaflet ahora está empaquetado (sin CDN), Content-Security-Policy en la app + service worker, Chart.js se carga solo al abrir el Panel, nueva búsqueda en conjuntos con operadores dork sobre archivos importados (IndexedDB local), líneas base móviles y prueba de actualización de escritorio."},
    {"v":"9.560","date":"2026-12-07","t":"Motores de búsqueda API: Tavily y Exa añadidos como fuentes API reales (campos de clave en API y proxy + proveedor en la búsqueda en vivo), más una nueva herramienta web_search del agente que usa Brave/Tavily/Exa con tus claves y omite fuentes sin clave."},
    {"v":"9.559","date":"2026-12-07","t":"Presets: 56 nuevos presets añadidos a las categorías más pequeñas (793 → 849), incluidas más fuentes .gov (Census, USAspending, HealthData), más países en matrículas/licitaciones y nuevas superficies de acceso/IoT."},
    {"v":"9.558","date":"2026-12-07","t":"Modal Acerca de: el panel de contenido ahora se apila sobre el pie de página, para que el pie transparente ya no se transparente en la parte inferior de Documentación."},
    {"v":"9.557","date":"2026-12-07","t":"Modal Acerca de: eliminados los títulos internos duplicados en Actualizaciones, Diagnóstico del sistema, Documentación y Registro de cambios; el contenido ahora se abre directamente bajo el encabezado sin un clic extra."},
    {"v":"9.556","date":"2026-12-07","t":"Modal Acerca de: el diagnóstico del sistema ahora se abre automáticamente con Acerca de y se ejecuta al instante: un clic en vez de dos."},
    {"v":"9.555","date":"2026-12-07","t":"Actualización de escritorio: la app Electron (Hugin.html empaquetado) ahora consulta GitHub al iniciar (y desde Ayuda → Buscar actualizaciones). Si hay una versión más nueva, aparecen el distintivo existente «Nueva versión disponible» y un diálogo de confirmación; solo tras «Actualizar ahora» se descarga el archivo y se reemplaza atómicamente, y la app se recarga. La edición web/PWA no se ve afectada."},
    {"v":"9.554","date":"2026-12-07","t":"Nueva vista Básico/Avanzado bajo el logo: Básico muestra solo el flujo principal (Generador de dorks + Gestión de casos) y cierra los bloques abiertos al cambiar, mientras Avanzado muestra todas las herramientas. El control marca claramente el estado activo, recuerda la elección y sigue el idioma. Presets ahora tiene «Restablecer todos los presets», que se pone rojo cuando hay un preset/filtro activo."},
    {"v":"9.553","date":"2026-12-06","t":"Eliminada la pequeña barra «Anonimato antes de buscar» del generador de dorks (se conserva la sección completa de anonimato al final de la pestaña). El intento anterior fue sobrescrito por una sincronización; ahora el cambio está verificado en el archivo compilado."},
    {"v":"9.552","date":"2026-12-06","t":"Eliminada la pequeña barra «Anonimato antes de buscar» del generador de dorks; se conserva la sección completa de anonimato al final de la página."}
  ],
  "zh": [
    {"v":"9.570","date":"2026-12-07","t":"预设跑马灯已平滑并按类别着色：现在无缝滚动、循环点无跳跃，每个新预设以其类别颜色显示（与预设列表相同），宽度随视图变化——基础视图全宽、高级视图较窄。"},
    {"v":"9.569","date":"2026-12-07","t":"预设跑马灯更平缓、更宽：现以 60 秒周期滚动（原 26 秒），宽度扩大到 340px，可同时看到更多新预设。"},
    {"v":"9.568","date":"2026-12-07","t":"预设跑马灯：“按类别预设”中类别/计数徽章左侧的小型滚动列表会显示最近新增的预设（data.gouv.fr、Common Crawl、Curia、Europe PMC、NVD 等）。有预设/筛选处于激活状态时，“重置所有预设”会变红。"},
    {"v":"9.567","date":"2026-12-07","t":"预设：新增 23 个严肃的国际预设（849 → 872）——data.gouv.fr、Common Crawl/Wayback CDX、Wikidata/DBpedia、Curia、Europe PMC、NVD/CISA KEV/GitHub Advisory、OFAC/欧盟制裁与 Crossref/OpenAlex。"},
    {"v":"9.566","date":"2026-12-07","t":"Logo 更大（96px）：基础/高级按钮移至 Logo 右下角的叠加层，使 Logo 占满全部高度。"},
    {"v":"9.565","date":"2026-12-07","t":"Logo 放大：乌鸦 Logo 现在以 72px 高度显示（之前为 44px），在顶栏中清晰可见。基础/高级按钮仍位于 Logo 下方。"},
    {"v":"9.564","date":"2026-12-07","t":"Logo：新的乌鸦 Logo（赛博 HUD，蓝/银）替换了顶栏中旧的内置地球仪 Logo；图像以 data URI 形式嵌入，显示高度与之前相同。"},
    {"v":"9.563","date":"2026-12-07","t":"“重置所有预设”现在还会清除预设填充的 dork 字段（叠加组合时的 filetype/inurl/intitle 等）——手动输入的关键词和域名会保留，因此不再需要“全部重置”即可从预设重新开始。"},
    {"v":"9.562","date":"2026-12-07","t":"快速工具：“本地工具”已与“OSINT 查询”合并为一个入口——theHarvester/exiftool/Wayback/Batch 现在与 IP、CVE、CT、ASN 和 LEI 查询并列。未删除任何功能；文档已更新。"},
    {"v":"9.561","date":"2026-12-07","t":"全合一批次：Leaflet 现已内置（无 CDN）、应用与 Service Worker 均有 Content-Security-Policy、Chart.js 仅在打开仪表盘时加载、新增用 dork 运算符搜索已导入文件的数据集搜索（本地 IndexedDB）、移动端基线与桌面更新测试。"},
    {"v":"9.560","date":"2026-12-07","t":"API 搜索引擎：新增 Tavily 与 Exa 为真实 API 来源（API 与代理中的密钥字段 + 实时搜索提供方），并新增 AI 智能体工具 web_search，使用你自己的 Brave/Tavily/Exa 密钥并跳过无密钥的来源。"},
    {"v":"9.559","date":"2026-12-07","t":"预设：向最小的类别新增 56 个预设（793 → 849）——包括更多 .gov 来源（人口普查、USAspending、HealthData）、车牌/招标的更多国家以及新的登录/IoT 界面。"},
    {"v":"9.558","date":"2026-12-07","t":"关于弹窗：弹窗内容面板现在叠放在页脚之上，透明页脚不再从“文档”底部透出。"},
    {"v":"9.557","date":"2026-12-07","t":"关于弹窗：移除了更新、系统诊断、文档与变更日志中重复的内部标题——内容现在直接在标题下展开，无需额外点击。"},
    {"v":"9.556","date":"2026-12-07","t":"关于弹窗：系统诊断现在会随“关于”自动展开并立即运行——一次点击即可，无需两次。"},
    {"v":"9.555","date":"2026-12-07","t":"桌面更新：Electron 应用（内置的 Hugin.html）现在会在启动时自行检查 GitHub（也可通过“帮助 → 检查更新”）。如有新版本，会显示现有的“新版本可用”徽章与确认对话框；只在点击“立即更新”后才下载文件并原子替换，随后应用重新加载。Web/PWA 版本不受影响。"},
    {"v":"9.554","date":"2026-12-07","t":"徽标下新增基础/高级视图：基础仅显示核心流程（Dork 生成器 + 案件管理），切换时会关闭已展开的区块；高级显示所有工具。控件清楚标示当前状态、记住选择并跟随语言。预设新增“重置所有预设”，当有预设/筛选激活时会变红。"},
    {"v":"9.553","date":"2026-12-06","t":"已移除 dork 生成器中的“搜索前匿名”小栏（保留标签页底部的完整匿名设置）。上次修改被同步覆盖；现在已在构建文件中验证。"},
    {"v":"9.552","date":"2026-12-06","t":"已移除 dork 生成器中的“搜索前匿名”小栏；页面底部的完整匿名设置保留。"}
  ],
  "ru": [
    {"v":"9.570","date":"2026-12-07","t":"Лента пресетов сглажена и раскрашена по категориям: теперь прокручивается бесшовно без скачка на границе цикла, каждый новый пресет отображается цветом своей категории (те же цвета, что в списке пресетов), а ширина следует режиму — полная в базовом, уже в расширенном."},
    {"v":"9.569","date":"2026-12-07","t":"Лента пресетов стала спокойнее и шире: теперь прокручивается за 60 секунд вместо 26 и расширена до 340 px, чтобы было видно больше новых пресетов одновременно."},
    {"v":"9.568","date":"2026-12-07","t":"Лента пресетов: небольшой прокручивающийся список слева от бейджа категорий/количества в разделе «Пресеты по категориям» показывает недавно добавленные пресеты (data.gouv.fr, Common Crawl, Curia, Europe PMC, NVD и др.). Кнопка «Сбросить все пресеты» краснеет, пока активен пресет/фильтр."},
    {"v":"9.567","date":"2026-12-07","t":"Пресеты: добавлено 23 серьёзных международных пресета (849 → 872) — data.gouv.fr, Common Crawl/Wayback CDX, Wikidata/DBpedia, Curia, Europe PMC, NVD/CISA KEV/GitHub Advisory, санкции OFAC/ЕС и Crossref/OpenAlex."},
    {"v":"9.566","date":"2026-12-07","t":"Логотип ещё крупнее (96 px): кнопка «Базовый/Расширенный» перенесена в накладной чип в правом нижнем углу логотипа, чтобы логотип занимал всю высоту."},
    {"v":"9.565","date":"2026-12-07","t":"Логотип увеличен: логотип ворона теперь отображается высотой 72 px (было 44 px) и хорошо виден в верхней панели. Кнопка «Базовый/Расширенный» остаётся под логотипом."},
    {"v":"9.564","date":"2026-12-07","t":"Логотип: новый логотип ворона (кибер-HUD, синий/серебро) заменяет прежний встроенный глобус в верхней панели; изображение встроено как data URI и показывается на той же высоте, что и раньше."},
    {"v":"9.563","date":"2026-12-07","t":"«Сбросить все пресеты» теперь также очищает поля dork, заполненные пресетами (filetype/inurl/intitle и т.д.) при аддитивных комбинациях — вручную введенные ключевые слова и домен сохраняются, поэтому «Сбросить всё» больше не требуется, чтобы начать с пресетов заново."},
    {"v":"9.562","date":"2026-12-07","t":"Быстрые инструменты: «Локальные инструменты» объединены с «OSINT-запросами» в одну запись — theHarvester/exiftool/Wayback/Batch теперь рядом с запросами IP, CVE, CT, ASN и LEI. Ничего не удалено; документация обновлена."},
    {"v":"9.561","date":"2026-12-07","t":"Комплексный пакет: Leaflet теперь встроен (без CDN), Content-Security-Policy в приложении и сервис-воркере, Chart.js загружается только при открытии панели мониторинга, новый поиск по датасетам операторами dork по импортированным файлам (локальный IndexedDB), мобильные базовые снимки и тест обновления рабочего стола."},
    {"v":"9.560","date":"2026-12-07","t":"API-поисковики: Tavily и Exa добавлены как настоящие API-источники (поля ключей в API и прокси + провайдер в живом поиске), а также новый инструмент ИИ-агента web_search, который использует Brave/Tavily/Exa с вашими ключами и пропускает источники без ключей."},
    {"v":"9.559","date":"2026-12-07","t":"Пресеты: 56 новых пресетов добавлено в самые маленькие категории (793 → 849) — включая больше источников .gov (Census, USAspending, HealthData), больше стран в номерах/тендерах и новые поверхности входа/IoT."},
    {"v":"9.558","date":"2026-12-07","t":"Модальное окно «О приложении»: панель содержимого теперь находится над подвалом страницы, поэтому прозрачный подвал больше не просвечивает внизу раздела «Документация»."},
    {"v":"9.557","date":"2026-12-07","t":"Модальное окно «О приложении»: удалены дублирующиеся внутренние заголовки в разделах «Обновления», «Системная диагностика», «Документация» и «Журнал изменений» — содержимое теперь открывается сразу под заголовком без лишнего щелчка."},
    {"v":"9.556","date":"2026-12-07","t":"Модальное окно «О приложении»: системная диагностика теперь открывается автоматически вместе с «О приложении» и сразу запускается — один щелчок вместо двух."},
    {"v":"9.555","date":"2026-12-07","t":"Обновление рабочего стола: приложение Electron (встроенный Hugin.html) теперь само проверяет GitHub при запуске (и через Справка → Проверить обновления). Если доступна новая версия, появляется существующий бейдж «Доступна новая версия» и диалог подтверждения; только после «Обновить сейчас» файл скачивается и атомарно заменяется, после чего приложение перезагружается. Веб/PWA-версия не затронута."},
    {"v":"9.554","date":"2026-12-07","t":"Новый вид Базовый/Расширенный под логотипом: Базовый показывает только основной поток (Генератор dork + Управление делами) и закрывает открытые блоки при переключении, а Расширенный — все инструменты. Переключатель ясно показывает активное состояние, запоминает выбор и следует языку. В пресетах появилась кнопка «Сбросить все пресеты», она краснеет при активном пресете/фильтре."},
    {"v":"9.553","date":"2026-12-06","t":"Убрана небольшая панель «Анонимность перед поиском» в генераторе дорков (полный раздел анонимности внизу вкладки сохранён). Предыдущая попытка была перезаписана синхронизацией — теперь изменение проверено в собранном файле."},
    {"v":"9.552","date":"2026-12-06","t":"Убрана небольшая панель «Анонимность перед поиском» в генераторе дорков; полный раздел анонимности внизу страницы сохранён."}
  ]
};
