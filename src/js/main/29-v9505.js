        /* v9.505: motor-badges - link-only og kraever konto/API-noegle */
        (function () {
            'use strict';
            var LINK_ONLY = ['dnsdumpster','leakcheck','pimeyes','facecheck','search4faces','libraryofleaks','namechk','telemetr','marinetraffic','fleetmon','torproject','ghunt','deepseek','epieos','usersearch','onionsearchengine','tor66','hiddenwiki','insecam','tornodes','copernicus','firms','overpass'];
            var AUTH = ['shodan','censys','securitytrails','fullhunt','netlas','onyphe','criminalip','intelx','dehashed','hunter','pimeyes','facecheck','search4faces','truecaller'];
            var T = {
                da:{link:'Bruger ikke din dork – åbner tjenesten',auth:'Kræver konto/API-nøgle for fuld brug'},
                en:{link:'Does not use your dork – opens the service',auth:'Requires an account/API key for full use'},
                de:{link:'Verwendet deinen Dork nicht – öffnet den Dienst',auth:'Vollständige Nutzung erfordert Konto/API-Schlüssel'},
                es:{link:'No usa tu dork: abre el servicio',auth:'Requiere cuenta/clave API para uso completo'},
                zh:{link:'不使用你的 dork——仅打开服务',auth:'完整使用需要账户/API 密钥'},
                ru:{link:'Не использует dork — открывает сервис',auth:'Для полного доступа нужен аккаунт/API-ключ'}
            };
            function lang(){ try{ var s=odLsGet('dork_engine_lang'); if(s) return s; }catch(e){} var e=document.getElementById('languageSelect'); return (e&&e.value)||'da'; }
            function dict(){ return T[lang()]||T.en; }
            function paint(){
                var d=dict();
                document.querySelectorAll('#search-engine-list .engine-btn[data-engine]').forEach(function(b){
                    var id=b.getAttribute('data-engine');
                    var old=b.querySelectorAll('.od-eng-badge'); old.forEach(function(x){x.remove();});
                    if(LINK_ONLY.indexOf(id)>=0){
                        var s=document.createElement('span'); s.className='od-eng-badge link'; s.textContent='↗'; s.title=d.link; b.appendChild(s);
                    } else if(AUTH.indexOf(id)>=0){
                        var a=document.createElement('span'); a.className='od-eng-badge auth'; a.textContent='🔑'; a.title=d.auth; b.appendChild(a);
                    }
                });
            }
            window.odEngBadgePaint=paint;
            if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(paint,0); });
            else setTimeout(paint,0);
        })();
        /* v9.505: app-laas - krypterer sagsdata i localStorage med adgangskode */
        (function () {
            'use strict';
            var KEY = 'hugin_app_lock_v1';
            var KEYS = ['od-cases', 'od-case-active', 'od-case-last', 'hugin_case_management_v1', 'hugin_entity_graph_v1', 'hugin-dash-v1', 'od_sessions_v2', 'od_snapshot_last', 'dork_engine_history', 'od-net-history', 'od-soc-last', 'hugin_er_engine', 'hugin_er_layout'];
            var T = {
                da: { title: 'Appen er låst', sub: 'Indtast adgangskoden for at låse sagsdata op.', pw: 'Adgangskode', unlock: 'Lås op', wrong: 'Forkert adgangskode – prøv igen.', warn: 'ADVARSEL: Adgangskoden kan ikke gendannes. Sagsdata, sessioner og historik krypteres og fjernes fra browseren, indtil du låser op. Fortsæt?', pw1: 'Vælg adgangskode til app-låsen (min. 8 tegn):', pw2: 'Gentag adgangskoden:', short: 'Adgangskoden skal være mindst 8 tegn.', mismatch: 'Adgangskoderne matcher ikke.', locked: 'Appen er låst – {n} datanøgler krypteret.', fail: 'Kunne ikke låse appen.', nowarn: 'Glemmer du adgangskoden, kan data ikke gendannes.', noData: 'Ingen sagsdata at låse endnu.' },
                en: { title: 'The app is locked', sub: 'Enter the password to unlock case data.', pw: 'Password', unlock: 'Unlock', wrong: 'Wrong password – try again.', warn: 'WARNING: The password cannot be recovered. Case data, sessions and history are encrypted and removed from the browser until you unlock. Continue?', pw1: 'Choose an app-lock password (min. 8 chars):', pw2: 'Repeat the password:', short: 'The password must be at least 8 characters.', mismatch: 'The passwords do not match.', locked: 'App locked – {n} data keys encrypted.', fail: 'Could not lock the app.', nowarn: 'If you forget the password, the data cannot be recovered.', noData: 'No case data to lock yet.' },
                de: { title: 'Die App ist gesperrt', sub: 'Passwort eingeben, um die Falldaten zu entsperren.', pw: 'Passwort', unlock: 'Entsperren', wrong: 'Falsches Passwort – erneut versuchen.', warn: 'WARNUNG: Das Passwort kann nicht wiederhergestellt werden. Falldaten, Sitzungen und Verlauf werden verschlüsselt und aus dem Browser entfernt, bis Sie entsperren. Fortfahren?', pw1: 'Passwort für die App-Sperre wählen (min. 8 Zeichen):', pw2: 'Passwort wiederholen:', short: 'Das Passwort muss mindestens 8 Zeichen haben.', mismatch: 'Die Passwörter stimmen nicht überein.', locked: 'App gesperrt – {n} Datenschlüssel verschlüsselt.', fail: 'App konnte nicht gesperrt werden.', nowarn: 'Bei vergessenem Passwort sind die Daten nicht wiederherstellbar.', noData: 'Noch keine Falldaten zum Sperren.' },
                es: { title: 'La app está bloqueada', sub: 'Introduce la contraseña para desbloquear los datos del caso.', pw: 'Contraseña', unlock: 'Desbloquear', wrong: 'Contraseña incorrecta: inténtalo de nuevo.', warn: 'ADVERTENCIA: La contraseña no se puede recuperar. Los datos del caso, las sesiones y el historial se cifran y se eliminan del navegador hasta que desbloquees. ¿Continuar?', pw1: 'Elige una contraseña para el bloqueo (mín. 8 caracteres):', pw2: 'Repite la contraseña:', short: 'La contraseña debe tener al menos 8 caracteres.', mismatch: 'Las contraseñas no coinciden.', locked: 'App bloqueada: {n} claves de datos cifradas.', fail: 'No se pudo bloquear la app.', nowarn: 'Si olvidas la contraseña, los datos no se pueden recuperar.', noData: 'Aún no hay datos de caso que bloquear.' },
                zh: { title: '应用已锁定', sub: '输入密码以解锁案件数据。', pw: '密码', unlock: '解锁', wrong: '密码错误——请重试。', warn: '警告：密码无法找回。案件数据、会话和历史记录将被加密并从浏览器中移除，直到你解锁。是否继续？', pw1: '设置应用锁密码（至少 8 个字符）：', pw2: '再次输入密码：', short: '密码至少需要 8 个字符。', mismatch: '两次密码不一致。', locked: '应用已锁定——已加密 {n} 个数据键。', fail: '无法锁定应用。', nowarn: '如果忘记密码，数据将无法恢复。', noData: '暂无可锁定的案件数据。' },
                ru: { title: 'Приложение заблокировано', sub: 'Введите пароль, чтобы разблокировать данные дел.', pw: 'Пароль', unlock: 'Разблокировать', wrong: 'Неверный пароль — попробуйте снова.', warn: 'ВНИМАНИЕ: пароль невозможно восстановить. Данные дел, сессии и история будут зашифрованы и удалены из браузера до разблокировки. Продолжить?', pw1: 'Задайте пароль блокировки (мин. 8 символов):', pw2: 'Повторите пароль:', short: 'Пароль должен содержать минимум 8 символов.', mismatch: 'Пароли не совпадают.', locked: 'Приложение заблокировано — зашифровано ключей: {n}.', fail: 'Не удалось заблокировать приложение.', nowarn: 'Если вы забудете пароль, данные не восстановить.', noData: 'Пока нет данных дел для блокировки.' }
            };
            function lang() { try { var s = odLsGet('dork_engine_lang'); if (s) return s; } catch (e) { } var e = document.getElementById('languageSelect'); return (e && e.value) || 'da'; }
            function d() { return T[lang()] || T.en; }
            var TA = {
                da: { tools:'Værktøjer', ask:'Spørg', auto:'Auto', approve:'Godkend', reject:'Afvis', approveAll:'Godkend alle', approveHint:'Agenten vil køre', idleLocked:'Låst efter inaktivitet' },
                en: { tools:'Tools', ask:'Ask', auto:'Auto', approve:'Approve', reject:'Reject', approveAll:'Approve all', approveHint:'The agent wants to run', idleLocked:'Locked after inactivity' },
                de: { tools:'Werkzeuge', ask:'Fragen', auto:'Auto', approve:'Genehmigen', reject:'Ablehnen', approveAll:'Alle genehmigen', approveHint:'Der Agent möchte ausführen', idleLocked:'Nach Inaktivität gesperrt' },
                es: { tools:'Herramientas', ask:'Preguntar', auto:'Auto', approve:'Aprobar', reject:'Rechazar', approveAll:'Aprobar todo', approveHint:'El agente quiere ejecutar', idleLocked:'Bloqueado por inactividad' },
                zh: { tools:'工具', ask:'询问', auto:'自动', approve:'批准', reject:'拒绝', approveAll:'全部批准', approveHint:'智能体想要运行', idleLocked:'因闲置而锁定' },
                ru: { tools:'Инструменты', ask:'Спрашивать', auto:'Авто', approve:'Разрешить', reject:'Отклонить', approveAll:'Разрешить все', approveHint:'Агент хочет выполнить', idleLocked:'Заблокировано после простоя' }
            };
            function ta() { return TA[lang()] || TA.en; }
            var pendingApproval = null;
            var PASS_KEY = 'hugin_app_lock_pass_session';
            var CFG_KEY = 'hugin_app_lock_cfg_v1';
            var idleTimer = null, activityBound = false, relocking = false;
            var TC = {
                da: { autoLock:'Auto-lås', off:'Fra', min:'min', lockHidden:'Lås når fanen forlades', rotate:'Skift adgangskode', oldPw:'Nuværende adgangskode', newPw:'Ny adgangskode (min. 8)', rotateBtn:'Skift', rotated:'Adgangskode skiftet.', rotateFail:'Kunne ikke skifte adgangskode.', clipClear:'Ryd udklipsholder efter 60 sek.' },
                en: { autoLock:'Auto-lock', off:'Off', min:'min', lockHidden:'Lock when the tab is hidden', rotate:'Change password', oldPw:'Current password', newPw:'New password (min. 8)', rotateBtn:'Change', rotated:'Password changed.', rotateFail:'Could not change the password.', clipClear:'Clear clipboard after 60 sec.' },
                de: { autoLock:'Automatisch sperren', off:'Aus', min:'Min.', lockHidden:'Sperren, wenn der Tab verborgen ist', rotate:'Passwort ändern', oldPw:'Aktuelles Passwort', newPw:'Neues Passwort (min. 8)', rotateBtn:'Ändern', rotated:'Passwort geändert.', rotateFail:'Passwort konnte nicht geändert werden.', clipClear:'Zwischenablage nach 60 Sek. leeren' },
                es: { autoLock:'Bloqueo automático', off:'Desactivado', min:'min', lockHidden:'Bloquear al ocultar la pestaña', rotate:'Cambiar contraseña', oldPw:'Contraseña actual', newPw:'Nueva contraseña (mín. 8)', rotateBtn:'Cambiar', rotated:'Contraseña cambiada.', rotateFail:'No se pudo cambiar la contraseña.', clipClear:'Borrar el portapapeles tras 60 s' },
                zh: { autoLock:'自动锁定', off:'关闭', min:'分钟', lockHidden:'隐藏标签页时锁定', rotate:'更改密码', oldPw:'当前密码', newPw:'新密码（至少 8 位）', rotateBtn:'更改', rotated:'密码已更改。', rotateFail:'无法更改密码。', clipClear:'60 秒后清空剪贴板' },
                ru: { autoLock:'Автоблокировка', off:'Выкл.', min:'мин', lockHidden:'Блокировать при скрытии вкладки', rotate:'Сменить пароль', oldPw:'Текущий пароль', newPw:'Новый пароль (мин. 8)', rotateBtn:'Сменить', rotated:'Пароль изменён.', rotateFail:'Не удалось сменить пароль.', clipClear:'Очищать буфер обмена через 60 с' }
            };
            function tc() { return TC[lang()] || TC.en; }
            function lockCfg() { try { var c = JSON.parse(localStorage.getItem(CFG_KEY) || '{}'); return { idle: c.idle == null ? 10 : Number(c.idle) || 0, hidden: c.hidden == null ? true : !!c.hidden }; } catch (e) { return { idle: 10, hidden: true }; } }
            function saveLockCfg(c) { try { localStorage.setItem(CFG_KEY, JSON.stringify(c)); } catch (e) { } }
            function sessionPass() { try { return sessionStorage.getItem(PASS_KEY) || ''; } catch (e) { return ''; } }
            function setSessionPass(p) { try { if (p) sessionStorage.setItem(PASS_KEY, p); else sessionStorage.removeItem(PASS_KEY); } catch (e) { } }
            function stopIdleTimer() { if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; } }
            function armIdle() {
                stopIdleTimer();
                var c = lockCfg();
                if (!c.idle || !sessionPass()) return;
                idleTimer = setTimeout(function () { relockNow(true); }, c.idle * 60000);
            }
            function bindActivity() {
                if (activityBound) return; activityBound = true;
                ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, armIdle, { passive: true, capture: true }); });
                document.addEventListener('visibilitychange', function () { if (document.hidden && lockCfg().hidden) relockNow(true); });
                window.addEventListener('pagehide', function () { if (sessionPass() && !relocking) { try { relockNow(false); } catch (e) { } } });
            }
            async function relockNow(showScreen) {
                if (relocking) return false;
                var pw = sessionPass(); if (!pw) return false;
                if (window.odAgentIsRunning && window.odAgentIsRunning()) { armIdle(); return false; }
                relocking = true;
                try {
                    await window.odAppLockLockWithPassword(pw);
                    setSessionPass(''); stopIdleTimer();
                    if (showScreen !== false) showLock('idle');
                    return true;
                } catch (e) { armIdle(); return false; }
                finally { relocking = false; }
            }
            window.odAppLockRelockNow = relockNow;
            function renderLockCfg() {
                var box = document.getElementById('od-applock-cfg'); if (!box) return;
                var c = lockCfg(), d = tc();
                var opts = [[0, d.off], [5, '5 ' + d.min], [10, '10 ' + d.min], [15, '15 ' + d.min], [30, '30 ' + d.min]].map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('');
                var rot = vault() ? '<div class="od-applock-rotate"><label>' + d.oldPw + ' <input type="password" id="od-rotate-old" autocomplete="current-password"/></label><label>' + d.newPw + ' <input type="password" id="od-rotate-new" autocomplete="new-password"/></label><button type="button" class="btn btn-secondary btn-sm" id="od-rotate-go">' + d.rotateBtn + '</button></div>' : '';
                box.innerHTML = '<label class="od-applock-lbl">' + d.autoLock + ' <select id="od-applock-idle">' + opts + '</select></label> <label class="od-applock-chk"><input type="checkbox" id="od-applock-hidden"> ' + d.lockHidden + '</label>' + rot + '<label class="od-applock-chk"><input type="checkbox" id="od-clip-clear"> ' + d.clipClear + '</label>';
                var sel = document.getElementById('od-applock-idle'); if (sel) sel.value = String(c.idle);
                var chk = document.getElementById('od-applock-hidden'); if (chk) chk.checked = !!c.hidden;
                if (sel) sel.addEventListener('change', function () { var cc = lockCfg(); cc.idle = Number(sel.value) || 0; saveLockCfg(cc); armIdle(); });
                if (chk) chk.addEventListener('change', function () { var cc = lockCfg(); cc.hidden = !!chk.checked; saveLockCfg(cc); });
                var clip = document.getElementById('od-clip-clear');
                if (clip) { try { clip.checked = localStorage.getItem('od_clip_clear') === '1'; } catch (e) { } clip.addEventListener('change', function () { try { localStorage.setItem('od_clip_clear', clip.checked ? '1' : '0'); } catch (e) { } }); }
                var rg = document.getElementById('od-rotate-go');
                if (rg) rg.addEventListener('click', async function () {
                    var op = document.getElementById('od-rotate-old').value, np = document.getElementById('od-rotate-new').value;
                    try { await window.odAppLockRotate(op, np); toast(d.rotated, 'success'); renderLockCfg(); }
                    catch (e) { toast(d.rotateFail, 'error'); }
                });
            }
            window.odAppLockRenderCfg = renderLockCfg;

            function toast(msg, type) { if (window.odToast) odToast(msg, type || 'info'); else window.alert(msg); }
            function vault() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
            window.odAppLockIsLocked = function () { return !!vault(); };
            window.odAppLockLockWithPassword = async function (pw) {
                var map = {}, n = 0;
                KEYS.forEach(function (k) { try { var v = localStorage.getItem(k); if (v != null) { map[k] = v; n++; } } catch (e) { } });
                if (!n) throw new Error('empty');
                var env = await odCryptEncryptState(map, pw);
                var chk = await odCryptDecryptState(env, pw);
                if (!chk || Object.keys(chk).length !== n) throw new Error('verify');
                var out = { v: 2, krypteret: true, at: Date.now(), alg: 'AES-GCM', kdf: env.kdf || 'PBKDF2-SHA-256', iter: env.iter || 150000, keys: Object.keys(map), salt: env.salt, iv: env.iv, payload: env.payload };
                localStorage.setItem(KEY, JSON.stringify(out));
                var rb = null; try { rb = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { }
                if (!rb || rb.payload !== out.payload) throw new Error('store');
                Object.keys(map).forEach(function (k) { try { localStorage.removeItem(k); } catch (e) { } });
                return n;
            };
            window.odAppLockUnlockWithPassword = async function (pw) {
                var v = vault(); if (!v) throw new Error('no-vault');
                var map = await odCryptDecryptState(v, pw);
                var keys = Object.keys(map || {});
                if (!keys.length) throw new Error('empty');
                keys.forEach(function (k) { localStorage.setItem(k, map[k]); });
                localStorage.removeItem(KEY);
                setSessionPass(pw);
                return keys.length;
            };
            function logoHtml() {
                var lg = document.getElementById('od-logo-img');
                if (!lg || !lg.cloneNode) return '';
                var c = lg.cloneNode(true);
                c.removeAttribute('id'); c.removeAttribute('tabindex'); c.setAttribute('aria-hidden', 'true');
                var map = {};
                c.querySelectorAll('[id]').forEach(function (n) { var o = n.id; map[o] = o + '-lock'; n.id = map[o]; });
                c.querySelectorAll('[clip-path],[fill],[stroke],[mask],[filter]').forEach(function (n) {
                    ['clip-path', 'fill', 'stroke', 'mask', 'filter'].forEach(function (a) {
                        var v = n.getAttribute(a);
                        if (v && v.indexOf('#') >= 0) n.setAttribute(a, v.replace(/#([\w-]+)/g, function (m, id) { return map[id] ? '#' + map[id] : m; }));
                    });
                });
                return '<span class="od-lock-logo">' + c.outerHTML + '</span>';
            }
            function showLock(reason) {
                if (document.getElementById('od-lock-screen')) return;
                var t = d();
                var w = document.createElement('div');
                w.id = 'od-lock-screen';
                w.className = 'od-lock';
                w.innerHTML = '<div class="od-lock-box">' + logoHtml() +
                    '<h2>' + t.title + '</h2><p>' + t.sub + '</p>' +
                    '<input type="password" id="od-lock-pw" autocomplete="current-password" placeholder="' + t.pw + '"/>' +
                    '<div class="od-lock-err" id="od-lock-err"></div>' +
                    '<button type="button" class="btn btn-primary" id="od-lock-go">' + t.unlock + '</button>' +
                    '<p class="od-lock-warn">' + t.nowarn + '</p></div>';
                document.body.appendChild(w);
                if (reason === 'idle') {
                    var note = document.createElement('p'); note.className = 'od-lock-note'; note.textContent = ta().idleLocked;
                    var boxEl = w.querySelector('.od-lock-box'); var inpEl = w.querySelector('input');
                    if (boxEl) boxEl.insertBefore(note, inpEl);
                }
                var pw = document.getElementById('od-lock-pw'), err = document.getElementById('od-lock-err'), go = document.getElementById('od-lock-go');
                function submit() {
                    err.textContent = ''; go.disabled = true;
                    window.odAppLockUnlockWithPassword(pw.value).then(function () { location.reload(); }).catch(function () {
                        err.textContent = t.wrong; go.disabled = false; pw.value = ''; pw.focus();
                    });
                }
                go.addEventListener('click', submit);
                pw.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
                setTimeout(function () { pw.focus(); }, 60);
            }
            window.odAppLockRotate = async function (oldPw, newPw) {
                var v = vault(); if (!v) throw new Error('no-vault');
                if (!newPw || String(newPw).length < 8) throw new Error('short');
                var map = await odCryptDecryptState(v, oldPw);
                if (!map || !Object.keys(map).length) throw new Error('empty');
                var env = await odCryptEncryptState(map, newPw);
                var chk = await odCryptDecryptState(env, newPw);
                if (!chk || Object.keys(chk).length !== Object.keys(map).length) throw new Error('verify');
                var out = { v: 2, krypteret: true, at: Date.now(), alg: 'AES-GCM', kdf: env.kdf || 'PBKDF2-SHA-256', iter: env.iter || 150000, keys: Object.keys(map), salt: env.salt, iv: env.iv, payload: env.payload };
                localStorage.setItem(KEY, JSON.stringify(out));
                if (sessionPass()) setSessionPass(newPw);
                return true;
            };
            window.odAppLockShow = showLock;
            window.odAppLockRun = async function () {
                var t = d();
                if (vault()) { showLock(); return; }
                if (!window.confirm(t.warn)) return;
                var p1 = window.prompt(t.pw1); if (!p1) return;
                if (p1.length < 8) { toast(t.short, 'err'); return; }
                var p2 = window.prompt(t.pw2); if (p1 !== p2) { toast(t.mismatch, 'err'); return; }
                try {
                    var n = await window.odAppLockLockWithPassword(p1);
                    setSessionPass('');
                    toast(t.locked.replace('{n}', n), 'ok');
                    setTimeout(function () { location.reload(); }, 700);
                } catch (e) { toast(t.noData === 'x' ? t.fail : (e && e.message === 'empty' ? t.noData : t.fail), 'err'); }
            };
            function boot() {
                renderLockCfg(); bindActivity();
                if (vault()) showLock();
                else if (sessionPass()) armIdle();
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
            else setTimeout(boot, 0);
        })();
        /* v9.507: AI-agent - OpenAI-kompatibelt vaerktoejskald mod appens funktioner */
        (function () {
            'use strict';
            var CFG_KEY = 'od_agent_cfg_v1';
            var PROVIDERS = {
                deepseek: { label: 'DeepSeek', base: 'https://api.deepseek.com', model: 'deepseek-chat', keyId: 'api-key-deepseek', needsKey: true, protocol: 'openai' },
                openai: { label: 'OpenAI', base: 'https://api.openai.com/v1', model: 'gpt-4o-mini', keyId: 'api-key-openai', needsKey: true, protocol: 'openai' },
                anthropic: { label: 'Anthropic', base: 'https://api.anthropic.com/v1', model: 'claude-sonnet-4-5', keyId: 'api-key-anthropic', needsKey: true, protocol: 'anthropic' },
                openrouter: { label: 'OpenRouter', base: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini', keyId: 'api-key-openrouter', needsKey: true, protocol: 'openai' },
                groq: { label: 'Groq', base: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile', keyId: 'api-key-groq', needsKey: true, protocol: 'openai' },
                ollama: { label: 'Ollama (local)', base: 'http://127.0.0.1:11434/v1', model: 'llama3.1', keyId: '', needsKey: false, protocol: 'openai' },
                custom: { label: 'Custom', base: 'http://127.0.0.1:11434/v1', model: 'llama3.1', keyId: '', needsKey: false, protocol: 'openai' }
            };
            var T = {
                da: { title: 'AI Agent', hint: 'Agenten kan bygge dorks, oprette sager, tilføje fund og noder, hente websider og køre planlagte opgaver.', provider: 'Udbyder', model: 'Model', endpoint: 'Endpoint', steps: 'Maks. trin', proxy: 'CORS-proxy', proxyWarn: 'Bruger proxy fra API-fanen – Authorization kan blive fjernet.', clear: 'Ryd samtale', send: 'Send', stop: 'Stop', placeholder: 'Skriv en opgave… fx “Byg en dork til PDF-filer på example.com og opret en sag.”', idle: 'Klar.', thinking: 'Tænker…', step: 'Trin', done: 'Færdig.', stopped: 'Stoppet.', error: 'Fejl', noKey: 'Mangler API-nøgle – åbn nøgleboksen under API & Proxy.', you: 'Dig', agent: 'Agent', tool: 'Værktøj', result: 'Resultat', maxSteps: 'Maks. antal trin er nået.' },
                en: { title: 'AI Agent', hint: 'The agent can build dorks, create cases, add findings and graph nodes, fetch web pages and run scheduled tasks.', provider: 'Provider', model: 'Model', endpoint: 'Endpoint', steps: 'Max steps', proxy: 'CORS proxy', proxyWarn: 'Uses the proxy from the API tab – Authorization headers may be stripped.', clear: 'Clear chat', send: 'Send', stop: 'Stop', placeholder: 'Describe a task… e.g. “Build a dork for PDFs on example.com and create a case.”', idle: 'Ready.', thinking: 'Thinking…', step: 'Step', done: 'Done.', stopped: 'Stopped.', error: 'Error', noKey: 'Missing API key – open the vault under API & Proxy.', you: 'You', agent: 'Agent', tool: 'Tool', result: 'Result', maxSteps: 'Maximum steps reached.' },
                de: { title: 'KI-Agent', hint: 'Der Agent kann Dorks bauen, Fälle erstellen, Funde und Graph-Knoten hinzufügen, Webseiten laden und geplante Aufgaben ausführen.', provider: 'Anbieter', model: 'Modell', endpoint: 'Endpoint', steps: 'Max. Schritte', proxy: 'CORS-Proxy', proxyWarn: 'Nutzt den Proxy aus dem API-Tab – Authorization-Header können entfernt werden.', clear: 'Chat leeren', send: 'Senden', stop: 'Stopp', placeholder: 'Aufgabe beschreiben… z. B. „Baue einen Dork für PDFs auf example.com und erstelle einen Fall.“', idle: 'Bereit.', thinking: 'Denkt…', step: 'Schritt', done: 'Fertig.', stopped: 'Gestoppt.', error: 'Fehler', noKey: 'API-Schlüssel fehlt – Tresor unter API & Proxy öffnen.', you: 'Du', agent: 'Agent', tool: 'Werkzeug', result: 'Ergebnis', maxSteps: 'Maximale Schrittzahl erreicht.' },
                es: { title: 'Agente IA', hint: 'El agente puede crear dorks, casos, hallazgos y nodos del grafo, cargar páginas web y ejecutar tareas programadas.', provider: 'Proveedor', model: 'Modelo', endpoint: 'Endpoint', steps: 'Pasos máx.', proxy: 'Proxy CORS', proxyWarn: 'Usa el proxy de la pestaña API: las cabeceras Authorization pueden eliminarse.', clear: 'Limpiar chat', send: 'Enviar', stop: 'Detener', placeholder: 'Describe una tarea… p. ej. «Crea un dork para PDF en example.com y abre un caso».', idle: 'Listo.', thinking: 'Pensando…', step: 'Paso', done: 'Hecho.', stopped: 'Detenido.', error: 'Error', noKey: 'Falta la clave API: abre la caja fuerte en API y proxy.', you: 'Tú', agent: 'Agente', tool: 'Herramienta', result: 'Resultado', maxSteps: 'Se alcanzó el máximo de pasos.' },
                zh: { title: 'AI 智能体', hint: '智能体可以构建 dork、创建案件、添加发现和关系图节点、抓取网页并运行计划任务。', provider: '提供方', model: '模型', endpoint: '端点', steps: '最大步数', proxy: 'CORS 代理', proxyWarn: '使用 API 标签页中的代理——Authorization 头可能被移除。', clear: '清空对话', send: '发送', stop: '停止', placeholder: '描述任务……例如“为 example.com 的 PDF 构建 dork 并创建案件”。', idle: '就绪。', thinking: '思考中……', step: '步骤', done: '完成。', stopped: '已停止。', error: '错误', noKey: '缺少 API 密钥——请在 API 与代理中打开保险库。', you: '你', agent: '智能体', tool: '工具', result: '结果', maxSteps: '已达到最大步数。' },
                ru: { title: 'AI-агент', hint: 'Агент умеет строить dork, создавать дела, добавлять находки и узлы графа, загружать веб-страницы и выполнять задачи по расписанию.', provider: 'Провайдер', model: 'Модель', endpoint: 'Endpoint', steps: 'Макс. шагов', proxy: 'CORS-прокси', proxyWarn: 'Использует прокси из вкладки API — заголовок Authorization может быть удалён.', clear: 'Очистить чат', send: 'Отправить', stop: 'Стоп', placeholder: 'Опишите задачу… например «Построй dork для PDF на example.com и создай дело».', idle: 'Готов.', thinking: 'Думает…', step: 'Шаг', done: 'Готово.', stopped: 'Остановлено.', error: 'Ошибка', noKey: 'Нет API-ключа — откройте хранилище в API и прокси.', you: 'Вы', agent: 'Агент', tool: 'Инструмент', result: 'Результат', maxSteps: 'Достигнут лимит шагов.' }
            };
            var conversation = [];
            var TA = {
                da: { tools:'Værktøjer', ask:'Spørg', auto:'Auto', approve:'Godkend', reject:'Afvis', approveAll:'Godkend alle', approveHint:'Agenten vil køre', idleLocked:'Låst efter inaktivitet' },
                en: { tools:'Tools', ask:'Ask', auto:'Auto', approve:'Approve', reject:'Reject', approveAll:'Approve all', approveHint:'The agent wants to run', idleLocked:'Locked after inactivity' },
                de: { tools:'Werkzeuge', ask:'Fragen', auto:'Auto', approve:'Genehmigen', reject:'Ablehnen', approveAll:'Alle genehmigen', approveHint:'Der Agent möchte ausführen', idleLocked:'Nach Inaktivität gesperrt' },
                es: { tools:'Herramientas', ask:'Preguntar', auto:'Auto', approve:'Aprobar', reject:'Rechazar', approveAll:'Aprobar todo', approveHint:'El agente quiere ejecutar', idleLocked:'Bloqueado por inactividad' },
                zh: { tools:'工具', ask:'询问', auto:'自动', approve:'批准', reject:'拒绝', approveAll:'全部批准', approveHint:'智能体想要运行', idleLocked:'因闲置而锁定' },
                ru: { tools:'Инструменты', ask:'Спрашивать', auto:'Авто', approve:'Разрешить', reject:'Отклонить', approveAll:'Разрешить все', approveHint:'Агент хочет выполнить', idleLocked:'Заблокировано после простоя' }
            };
            function ta() { return TA[lang()] || TA.en; }
            var pendingApproval = null;
            var running = false, abortCtl = null, userStopped = false;
            function el(id) { return document.getElementById(id); }
            function lang() { try { var s = odLsGet('dork_engine_lang'); if (s) return s; } catch (e) { } var e = el('languageSelect'); return (e && e.value) || 'da'; }
            function t() { return T[lang()] || T.en; }
            function esc(v) { if (typeof window.odEsc === 'function') return window.odEsc(String(v)); return String(v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
            function cfg() { try { var c = JSON.parse(odLsGet(CFG_KEY) || '{}'); return c && typeof c === 'object' ? c : {}; } catch (e) { return {}; } }
            function saveCfg(c) { try { odLsSet(CFG_KEY, JSON.stringify(c)); } catch (e) { } }
            function provider() { return (el('ai-provider') || {}).value || 'deepseek'; }
            function status(msg, cls) { var s = el('ai-status'); if (s) { s.textContent = msg || ''; s.className = 'ai-status' + (cls ? ' ' + cls : ''); } }
            function scroll() { var c = el('ai-chat'); if (c) c.scrollTop = c.scrollHeight; }
            function addMsg(role, text) {
                var chat = el('ai-chat'); if (!chat) return;
                var wrap = document.createElement('div'); wrap.className = 'ai-msg ' + role;
                var who = document.createElement('div'); who.className = 'ai-who'; who.textContent = role === 'user' ? t().you : t().agent;
                var body = document.createElement('div'); body.className = 'ai-bubble'; body.textContent = String(text == null ? '' : text);
                wrap.appendChild(who); wrap.appendChild(body); chat.appendChild(wrap); scroll();
            }
            function addTool(name, args) {
                var chat = el('ai-chat'); if (!chat) return;
                var d = document.createElement('div'); d.className = 'ai-tool';
                d.textContent = '→ ' + t().tool + ': ' + name + '  ' + JSON.stringify(args || {});
                chat.appendChild(d); scroll();
            }
            function addToolResult(res) {
                var chat = el('ai-chat'); if (!chat) return;
                var txt = JSON.stringify(res);
                if (txt.length > 900) txt = txt.slice(0, 900) + '…';
                var d = document.createElement('div'); d.className = 'ai-tool-res';
                d.textContent = '← ' + t().result + ': ' + txt;
                chat.appendChild(d); scroll();
            }
            function askApproval(fn, args, setAutoAll) {
                return new Promise(function (resolve) {
                    var chat = el('ai-chat'); if (!chat) { resolve(true); return; }
                    var tr = ta();
                    var card = document.createElement('div'); card.className = 'ai-approval';
                    var txt = document.createElement('div'); txt.className = 'ai-approval-txt';
                    txt.textContent = tr.approveHint + ': ' + fn + '  ' + JSON.stringify(args || {});
                    card.appendChild(txt);
                    var row = document.createElement('div'); row.className = 'ai-approval-actions';
                    function done(v, all) { pendingApproval = null; if (card.parentNode) card.parentNode.removeChild(card); if (all && setAutoAll) setAutoAll(); resolve(v); }
                    function mk(label, cls, val, all) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-sm ' + (cls || ''); b.textContent = label; b.onclick = function () { done(val, all); }; return b; }
                    row.appendChild(mk(tr.approve, 'btn-success', true, false));
                    row.appendChild(mk(tr.reject, 'btn-secondary', false, false));
                    row.appendChild(mk(tr.approveAll, 'btn-secondary', true, true));
                    card.appendChild(row);
                    chat.appendChild(card); scroll();
                    pendingApproval = function () { done(false, false); };
                });
            }
            function setBusy(b) {
                running = b;
                var send = el('ai-send'), stop = el('ai-stop');
                if (send) send.disabled = b;
                if (stop) stop.disabled = !b;
            }
            function applyLang() {
                var tr = t();
                var set = function (id, v) { var e = el(id); if (e) e.textContent = v; };
                set('ai-agent-title', tr.title); set('ai-agent-hint', tr.hint);
                set('ai-lbl-provider', tr.provider); set('ai-lbl-model', tr.model); set('ai-lbl-endpoint', tr.endpoint); set('ai-lbl-steps', tr.steps);
                set('ai-lbl-proxy', tr.proxy);
                var inp = el('ai-input'); if (inp) inp.placeholder = tr.placeholder;
                var clr = el('ai-clear'); if (clr) clr.textContent = tr.clear;
                var snd = el('ai-send'); if (snd) snd.textContent = tr.send;
                var stp = el('ai-stop'); if (stp) stp.textContent = tr.stop;
                var px = el('ai-proxy'); if (px) px.title = tr.proxyWarn;
                var apLbl = el('ai-lbl-approve'); if (apLbl) apLbl.textContent = ta().tools;
                var mtLbl = el('ai-lbl-maxtok'); if (mtLbl) mtLbl.textContent = tx().maxTokens;
                var bgLbl = el('ai-lbl-budget'); if (bgLbl) bgLbl.textContent = tx().budget;
                var axx = ax();
                set('ai-usage-reset', axx.resetUsage); set('ai-export-md', axx.exportMd); set('ai-export-json', axx.exportJson);
                set('ai-lbl-daily', axx.daily); set('ai-lbl-webhook', axx.webhook); set('ai-lbl-notify', axx.notify);
                set('ai-prompt-use', axx.usePrompt); set('ai-prompt-save', axx.savePrompt); set('ai-prompt-del', axx.delPrompt); promptsRender();
                set('ai-tasks-title', axx.tasks); set('ai-task-add', axx.add);
                var tn = el('ai-tasks-note'); if (tn) tn.textContent = axx.tasksNote;
                var tp = el('ai-task-prompt'); if (tp) tp.placeholder = axx.taskPrompt;
                renderUsage(); renderTasks();
                var apSel = el('ai-approve');
                if (apSel && apSel.options.length >= 2) { apSel.options[0].textContent = ta().ask; apSel.options[1].textContent = ta().auto; }
                if (!running) status(tr.idle);
            }
            window.odAgentTranslate = applyLang;
            function applyProviderDefaults(p) {
                var d = PROVIDERS[p] || PROVIDERS.deepseek;
                var m = el('ai-model'), e = el('ai-endpoint');
                if (m) m.value = d.model;
                if (e) e.value = d.base;
            }
            async function getKey(p) {
                var d = PROVIDERS[p] || {};
                if (!d.keyId) return '';
                var e = el(d.keyId), v = e ? String(e.value || '').trim() : '';
                if (!v && typeof odVaultEnabled === 'function' && odVaultEnabled() && typeof odVaultUnlock === 'function') {
                    try { await odVaultUnlock(); } catch (err) { }
                    e = el(d.keyId); v = e ? String(e.value || '').trim() : '';
                }
                return v;
            }
            function readDork() {
                var o = el('dork-output');
                return { text: o ? o.textContent : '', active: !!(o && o.hasAttribute('data-active')), queries: (typeof getActiveDorkQueries === 'function' && o) ? getActiveDorkQueries(o) : [] };
            }
            function readGraph() {
                try { var g = JSON.parse(odLsGet('hugin_entity_graph_v1') || '{}'); return { nodes: Array.isArray(g.nodes) ? g.nodes : [], edges: Array.isArray(g.edges) ? g.edges : [] }; } catch (e) { return { nodes: [], edges: [] }; }
            }
            function readCases() {
                var modern = [], legacy = [];
                try { modern = (JSON.parse(odLsGet('hugin_case_management_v1') || '{}').cases) || []; } catch (e) { }
                try { legacy = JSON.parse(odLsGet('od-cases') || '[]') || []; } catch (e) { }
                return { modern: modern, legacy: legacy };
            }
            function setField(id, v) {
                var e = el(id); if (!e) return false;
                if (e.tagName === 'SELECT') { var ok = Array.prototype.some.call(e.options, function (o) { return o.value === String(v); }); if (!ok) return false; }
                e.value = String(v == null ? '' : v);
                return true;
            }
            function buildDork(a) {
                a = a || {};
                if (a.reset && typeof resetForm === 'function') { try { resetForm(); } catch (e) { } }
                var map = { site: 'dork-site', inurl: 'dork-inurl', intitle: 'dork-intitle', intext: 'dork-intext', filetype: 'dork-filetype', keywords: 'dork-keywords', exclude_site: 'dork-exclude-site', exclude_words: 'dork-exclude-words', or: 'dork-or', inanchor: 'dork-inanchor', allintitle: 'dork-allintitle', allinurl: 'dork-allinurl', allintext: 'dork-allintext', numrange: 'dork-numrange', after: 'dork-after', before: 'dork-before' };
                Object.keys(map).forEach(function (k) { if (a[k] != null && a[k] !== '') setField(map[k], a[k]); });
                if (Array.isArray(a.batch_sites) && a.batch_sites.length) {
                    setField('dork-batch-sites', a.batch_sites.join('\n'));
                    if (typeof odSetMode === 'function') { try { odSetMode('batch'); } catch (e) { } }
                }
                if (typeof updateDork === 'function') { try { updateDork(); } catch (e) { } }
                if (typeof skiftFane === 'function') { try { skiftFane('generator-tab', document.querySelector('#tab-list li')); } catch (e) { } }
                return readDork();
            }
            async function fetchPage(url, maxChars) {
                if (!/^https?:\/\//i.test(String(url || ''))) throw new Error('invalid URL');
                var useP = !!(el('ai-proxy') && el('ai-proxy').checked);
                var target = proxyURL(url, useP);
                var ctrl = new AbortController(), tid = setTimeout(function () { try { ctrl.abort(); } catch (e) { } }, 20000);
                var r, raw;
                try { r = await fetch(target, { signal: ctrl.signal }); }
                catch (e) { clearTimeout(tid); throw new Error('fetch failed (CORS or network) – enable CORS proxy or use a proxy URL'); }
                clearTimeout(tid);
                if (!r.ok) throw new Error('HTTP ' + r.status);
                var ct = String(r.headers && r.headers.get('content-type') || '').toLowerCase();
                raw = await r.text();
                var max = Math.max(1000, Math.min(30000, Number(maxChars) || 12000));
                if (ct.indexOf('html') < 0) return { url: url, content_type: ct || 'text/plain', text: raw.slice(0, max), chars: raw.length };
                var doc = new DOMParser().parseFromString(raw, 'text/html');
                var title = (doc.querySelector('title') || {}).textContent || '';
                var meta = doc.querySelector('meta[name="description"]');
                var desc = meta ? (meta.getAttribute('content') || '') : '';
                doc.querySelectorAll('script,style,noscript,svg,iframe,object').forEach(function (n) { try { n.remove(); } catch (e) { } });
                var text = ((doc.body && (doc.body.innerText || doc.body.textContent)) || '').replace(/\u00a0/g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
                return { url: url, title: title.trim(), description: desc.trim(), text: text.slice(0, max) + (text.length > max ? '…' : ''), chars: text.length };
            }
            async function executeTool(name, a) {
                a = a || {};
                switch (name) {
                    case 'fetch_url': return await fetchPage(a.url, a.max_chars);
                    case 'build_dork': return buildDork(a);
                    case 'read_dork': return readDork();
                    case 'list_cases': {
                        var c = readCases();
                        return {
                            activeCase: (typeof huginCaseActiveId === 'function') ? huginCaseActiveId() : null,
                            modern: c.modern.slice(0, 40).map(function (x) { return { id: x.id, title: x.title || x.titleKey || '', status: x.status, priority: x.priority, findings: (x.findings || []).length }; }),
                            legacy: c.legacy.slice(0, 40).map(function (x) { return { id: x.id, name: x.navn, target: x.maal, log: (x.log || []).length }; })
                        };
                    }
                    case 'create_case': {
                        if (typeof huginCaseNew !== 'function') throw new Error('case API unavailable');
                        huginCaseNew();
                        if (typeof huginCaseField === 'function') {
                            if (a.title) huginCaseField('title', a.title);
                            if (a.status) huginCaseField('status', a.status);
                            if (a.priority) huginCaseField('priority', a.priority);
                            if (a.summary) huginCaseField('summary', a.summary);
                        }
                        return { ok: true, caseId: (typeof huginCaseActiveId === 'function') ? huginCaseActiveId() : null, title: a.title || '' };
                    }
                    case 'add_finding': {
                        if (typeof huginCaseCapture !== 'function') throw new Error('case API unavailable');
                        var term = a.title || a.term || 'Agent finding';
                        var detail = [a.description, a.detail].filter(Boolean).join(' — ');
                        var ok = huginCaseCapture('AI Agent', term, detail, a.url || '', true);
                        return { ok: !!ok, caseId: (typeof huginCaseActiveId === 'function') ? huginCaseActiveId() : null };
                    }
                    case 'add_case_note': {
                        if (typeof huginCaseNoteAdd !== 'function') throw new Error('case API unavailable');
                        return { ok: !!huginCaseNoteAdd(a.text || '') };
                    }
                    case 'graph_add_node': {
                        if (typeof window.huginERAddNode !== 'function') throw new Error('graph API unavailable');
                        setField('er-node-name', a.name || '');
                        setField('er-node-type', a.type || 'other');
                        setField('er-node-notes', a.notes || '');
                        window.huginERAddNode({ preventDefault: function () { } });
                        var g = readGraph();
                        var n = g.nodes.filter(function (x) { return String(x.name).toLowerCase() === String(a.name || '').toLowerCase(); })[0];
                        return { ok: !!n, node: n || null };
                    }
                    case 'graph_add_edge': {
                        if (typeof window.huginERAddEdge !== 'function') throw new Error('graph API unavailable');
                        var gg = readGraph();
                        function find(v) { return gg.nodes.filter(function (x) { return x.id === v || String(x.name).toLowerCase() === String(v || '').toLowerCase(); })[0]; }
                        var from = find(a.from), to = find(a.to);
                        if (!from || !to) throw new Error('node not found');
                        setField('er-from', from.id); setField('er-to', to.id); setField('er-relation', a.relation || 'related');
                        window.huginERAddEdge({ preventDefault: function () { } });
                        return { ok: true, from: from.name, to: to.name, relation: a.relation || 'related' };
                    }
                    case 'list_graph': {
                        var gr = readGraph();
                        return { nodes: gr.nodes.slice(0, 80), edges: gr.edges.slice(0, 120) };
                    }
                    case 'get_app_state': {
                        var active = document.querySelector('.tab-content.active');
                        var cs = readCases(), gr2 = readGraph();
                        return { activeTab: active ? active.id : '', dork: readDork(), cases: cs.modern.length + cs.legacy.length, graphNodes: gr2.nodes.length, graphEdges: gr2.edges.length };
                    }
                    case 'engine_urls': {
                        var ids = Array.isArray(a.engines) && a.engines.length ? a.engines : Array.from(document.querySelectorAll('#search-engine-list .engine-btn[data-engine]')).map(function (b) { return b.getAttribute('data-engine'); });
                        var out = {};
                        ids.forEach(function (id) { try { out[id] = (typeof buildEngineUrl === 'function') ? buildEngineUrl(id, a.query || '') : ''; } catch (e) { out[id] = ''; } });
                        return out;
                    }
                    case 'open_engine': {
                        var u = (typeof buildEngineUrl === 'function') ? buildEngineUrl(a.engine || 'google', a.query || '') : '';
                        if (!u) throw new Error('unknown engine');
                        try { window.open(u, '_blank', 'noopener'); } catch (e) { }
                        return { ok: true, url: u };
                    }
                    case 'global_search': {
                        var q = String(a.query || '').toLowerCase();
                        if (!q) return { results: [] };
                        var res = [];
                        var cs2 = readCases();
                        cs2.modern.forEach(function (x) { var hay = (x.title || '') + ' ' + (x.summary || '') + ' ' + (x.notes || []).map(function (n) { return n.text; }).join(' '); if (hay.toLowerCase().indexOf(q) >= 0) res.push({ type: 'case', id: x.id, title: x.title || x.id }); });
                        cs2.legacy.forEach(function (x) { var hay = (x.navn || '') + ' ' + (x.maal || '') + ' ' + (x.log || []).map(function (l) { return l.tekst; }).join(' '); if (hay.toLowerCase().indexOf(q) >= 0) res.push({ type: 'case', id: x.id, title: x.navn || x.id }); });
                        try { JSON.parse(odLsGet('dork_engine_history') || '[]').forEach(function (d) { if (String(d).toLowerCase().indexOf(q) >= 0) res.push({ type: 'dork', title: d }); }); } catch (e) { }
                        try { JSON.parse(odLsGet('od-net-history') || '[]').forEach(function (d) { if (String(d).toLowerCase().indexOf(q) >= 0) res.push({ type: 'network', title: String(d) }); }); } catch (e) { }
                        return { results: res.slice(0, 40) };
                    }
                    case 'web_search': {
                        var query = String(a.query || '').trim();
                        if (!query) return { results: [], note: 'empty query' };
                        var sources = Array.isArray(a.sources) && a.sources.length ? a.sources : ['brave', 'tavily', 'exa'];
                        var useP = !!(el('ai-proxy') && el('ai-proxy').checked);
                        var out = { results: [] };
                        async function callBrave(q) {
                            var k = String((el('api-key-brave') || {}).value || '').trim();
                            if (!k) return null;
                            var r = await fetch(proxyURL('https://api.search.brave.com/res/v1/web/search?q=' + encodeURIComponent(q), useP), { headers: { 'Accept': 'application/json', 'X-Subscription-Token': k } });
                            if (!r.ok) throw new Error('Brave HTTP ' + r.status);
                            var d = await r.json();
                            return ((d.web && d.web.results) || []).map(function (w) { return { source: 'brave', title: w.title || '', snippet: String(w.description || '').slice(0, 400), url: w.url || '' }; });
                        }
                        async function callTavily(q) {
                            var k = String((el('api-key-tavily') || {}).value || '').trim();
                            if (!k) return null;
                            var r = await fetch(proxyURL('https://api.tavily.com/search', useP), { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + k }, body: JSON.stringify({ query: q, max_results: 10, include_answer: true }) });
                            if (!r.ok) throw new Error('Tavily HTTP ' + r.status);
                            var d = await r.json();
                            var arr = [];
                            if (d.answer) arr.push({ source: 'tavily', title: 'answer', snippet: String(d.answer).slice(0, 600), url: '' });
                            (d.results || []).forEach(function (it) { arr.push({ source: 'tavily', title: it.title || '', snippet: String(it.content || '').slice(0, 400), url: it.url || '' }); });
                            return arr;
                        }
                        async function callExa(q) {
                            var k = String((el('api-key-exa') || {}).value || '').trim();
                            if (!k) return null;
                            var r = await fetch(proxyURL('https://api.exa.ai/search', useP), { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': k }, body: JSON.stringify({ query: q, numResults: 10, contents: { text: { maxCharacters: 1200 } } }) });
                            if (!r.ok) throw new Error('Exa HTTP ' + r.status);
                            var d = await r.json();
                            return (d.results || []).map(function (it) { return { source: 'exa', title: it.title || '', snippet: String(it.text || it.summary || '').slice(0, 400), url: it.url || '' }; });
                        }
                        var fns = { brave: callBrave, tavily: callTavily, exa: callExa };
                        var errors = [];
                        var settled = await Promise.allSettled(sources.filter(function (x) { return fns[x]; }).map(function (x) { return fns[x](query); }));
                        settled.forEach(function (r, i) {
                            if (r.status === 'fulfilled') { if (r.value) out.results = out.results.concat(r.value); }
                            else errors.push(sources[i] + ': ' + (r.reason && r.reason.message ? r.reason.message : r.reason));
                        });
                        if (errors.length) out.errors = errors;
                        if (!out.results.length && !errors.length) out.note = 'No API key configured for Brave/Tavily/Exa — add one under API & Proxy.';
                        return out;
                    }
                    default: throw new Error('unknown tool: ' + name);
                }
            }
            window.odAgentExecTool = executeTool;
            var TOOLS = [
                { type: 'function', function: { name: 'build_dork', description: 'Fill the dork generator form and return the generated dork. Use reset=true to clear fields first.', parameters: { type: 'object', properties: { site: { type: 'string' }, batch_sites: { type: 'array', items: { type: 'string' } }, inurl: { type: 'string' }, intitle: { type: 'string' }, intext: { type: 'string' }, filetype: { type: 'string' }, keywords: { type: 'string' }, exclude_site: { type: 'string' }, exclude_words: { type: 'string' }, or: { type: 'string' }, inanchor: { type: 'string' }, allintitle: { type: 'string' }, allinurl: { type: 'string' }, allintext: { type: 'string' }, numrange: { type: 'string' }, after: { type: 'string' }, before: { type: 'string' }, reset: { type: 'boolean' } }, additionalProperties: false } } },
                { type: 'function', function: { name: 'read_dork', description: 'Return the current generated dork and queries.', parameters: { type: 'object', properties: {}, additionalProperties: false } } },
                { type: 'function', function: { name: 'list_cases', description: 'List modern and legacy cases.', parameters: { type: 'object', properties: {}, additionalProperties: false } } },
                { type: 'function', function: { name: 'create_case', description: 'Create a new modern case and make it active.', parameters: { type: 'object', properties: { title: { type: 'string' }, status: { type: 'string', enum: ['open', 'paused', 'closed'] }, priority: { type: 'string', enum: ['low', 'normal', 'high', 'urgent'] }, summary: { type: 'string' } }, required: ['title'], additionalProperties: false } } },
                { type: 'function', function: { name: 'add_finding', description: 'Add a finding to the active case (creates a case if none is active).', parameters: { type: 'object', properties: { title: { type: 'string' }, description: { type: 'string' }, detail: { type: 'string' }, url: { type: 'string' } }, required: ['title'], additionalProperties: false } } },
                { type: 'function', function: { name: 'add_case_note', description: 'Add a note to the active case.', parameters: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'], additionalProperties: false } } },
                { type: 'function', function: { name: 'graph_add_node', description: 'Add an entity node to the relationship graph.', parameters: { type: 'object', properties: { name: { type: 'string' }, type: { type: 'string', enum: ['person', 'domain', 'ip', 'email', 'org', 'other'] }, notes: { type: 'string' } }, required: ['name'], additionalProperties: false } } },
                { type: 'function', function: { name: 'graph_add_edge', description: 'Connect two existing graph nodes.', parameters: { type: 'object', properties: { from: { type: 'string' }, to: { type: 'string' }, relation: { type: 'string' } }, required: ['from', 'to', 'relation'], additionalProperties: false } } },
                { type: 'function', function: { name: 'list_graph', description: 'List graph nodes and edges.', parameters: { type: 'object', properties: {}, additionalProperties: false } } },
                { type: 'function', function: { name: 'get_app_state', description: 'Return active tab, dork, case and graph counts.', parameters: { type: 'object', properties: {}, additionalProperties: false } } },
                { type: 'function', function: { name: 'engine_urls', description: 'Build engine search URLs for a query without opening them.', parameters: { type: 'object', properties: { query: { type: 'string' }, engines: { type: 'array', items: { type: 'string' } } }, required: ['query'], additionalProperties: false } } },
                { type: 'function', function: { name: 'open_engine', description: 'Open an engine search in a new tab.', parameters: { type: 'object', properties: { engine: { type: 'string' }, query: { type: 'string' } }, required: ['engine', 'query'], additionalProperties: false } } },
                { type: 'function', function: { name: 'fetch_url', description: 'Fetch a public web page and return its title, meta description and visible text (max 20k chars). CORS may require the CORS proxy option.', parameters: { type: 'object', properties: { url: { type: 'string' }, max_chars: { type: 'number' } }, required: ['url'], additionalProperties: false } } },
                { type: 'function', function: { name: 'web_search', description: 'Search the web via Brave/Tavily/Exa APIs (only sources with an API key configured under API & Proxy are used) and return titles/snippets/URLs.', parameters: { type: 'object', properties: { query: { type: 'string' }, sources: { type: 'array', items: { type: 'string', enum: ['brave', 'tavily', 'exa'] } } }, required: ['query'], additionalProperties: false } } },
                { type: 'function', function: { name: 'global_search', description: 'Search stored cases, dork history and network history.', parameters: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'], additionalProperties: false } } }
            ];
            var TX = {
                da: { retrying:'Prøver igen', maxTokens:'Maks. tokens', budget:'Token-budget', budgetHit:'Token-budget nået – stopper.', tokens:'tokens' },
                en: { retrying:'Retrying', maxTokens:'Max tokens', budget:'Token budget', budgetHit:'Token budget reached – stopping.', tokens:'tokens' },
                de: { retrying:'Erneuter Versuch', maxTokens:'Max. Tokens', budget:'Token-Budget', budgetHit:'Token-Budget erreicht – Abbruch.', tokens:'Tokens' },
                es: { retrying:'Reintentando', maxTokens:'Tokens máx.', budget:'Presupuesto de tokens', budgetHit:'Presupuesto de tokens alcanzado: deteniendo.', tokens:'tokens' },
                zh: { retrying:'重试中', maxTokens:'最大令牌数', budget:'令牌预算', budgetHit:'已达到令牌预算——停止。', tokens:'tokens' },
                ru: { retrying:'Повтор', maxTokens:'Макс. токенов', budget:'Бюджет токенов', budgetHit:'Бюджет токенов исчерпан — остановка.', tokens:'токенов' }
            };
            function tx() { return TX[lang()] || TX.en; }
            var AX = {
                da: { tasks:'Planlagte opgaver', taskPrompt:'Prompt der skal køre på skema…', taskEvery:'Interval', add:'Tilføj', runNow:'Kør nu', pause:'Pause', resume:'Aktivér', del:'Slet', next:'Næste', now:'nu', tasksNote:'Kører kun, mens appen er åben. Opgaver deler samtalen med dig.', noTasks:'Ingen planlagte opgaver.', usage:'{t} tokens · {r} kørsler · ~${c}', resetUsage:'Nulstil forbrug', exportMd:'Eksportér .md', exportJson:'Eksportér .json', scheduled:'Planlagt opgave', chatEmpty:'Samtalen er tom.', taskAdded:'Opgave tilføjet.', daily:'Dagligt token-loft', webhook:'Opgave-webhook', notify:'Notificér når en opgave er færdig', prompts:'Prompts…', usePrompt:'Brug', savePrompt:'Gem prompt', delPrompt:'Slet', noPrompts:'Ingen gemte prompts.', promptSaved:'Prompt gemt.', dailyHit:'Dagligt token-loft nået – stopper.', taskDone:'Opgave færdig', today:'i dag' },
                en: { tasks:'Scheduled tasks', taskPrompt:'Prompt to run on a schedule…', taskEvery:'Interval', add:'Add', runNow:'Run now', pause:'Pause', resume:'Enable', del:'Delete', next:'Next', now:'now', tasksNote:'Runs only while the app is open. Tasks share this conversation.', noTasks:'No scheduled tasks.', usage:'{t} tokens · {r} runs · ~${c}', resetUsage:'Reset usage', exportMd:'Export .md', exportJson:'Export .json', scheduled:'Scheduled task', chatEmpty:'The conversation is empty.', taskAdded:'Task added.', daily:'Daily token cap', webhook:'Task webhook', notify:'Notify when a task completes', prompts:'Prompts…', usePrompt:'Use', savePrompt:'Save prompt', delPrompt:'Delete', noPrompts:'No saved prompts.', promptSaved:'Prompt saved.', dailyHit:'Daily token cap reached – stopping.', taskDone:'Task complete', today:'today' },
                de: { tasks:'Geplante Aufgaben', taskPrompt:'Prompt für den Zeitplan…', taskEvery:'Intervall', add:'Hinzufügen', runNow:'Jetzt ausführen', pause:'Pause', resume:'Aktivieren', del:'Löschen', next:'Nächste', now:'jetzt', tasksNote:'Läuft nur, solange die App offen ist. Aufgaben teilen sich diesen Chat.', noTasks:'Keine geplanten Aufgaben.', usage:'{t} Tokens · {r} Läufe · ~${c}', resetUsage:'Verbrauch zurücksetzen', exportMd:'.md exportieren', exportJson:'.json exportieren', scheduled:'Geplante Aufgabe', chatEmpty:'Der Chat ist leer.', taskAdded:'Aufgabe hinzugefügt.', daily:'Tägliches Token-Limit', webhook:'Aufgaben-Webhook', notify:'Benachrichtigen, wenn eine Aufgabe fertig ist', prompts:'Prompts…', usePrompt:'Verwenden', savePrompt:'Prompt speichern', delPrompt:'Löschen', noPrompts:'Keine gespeicherten Prompts.', promptSaved:'Prompt gespeichert.', dailyHit:'Tägliches Token-Limit erreicht – Abbruch.', taskDone:'Aufgabe fertig', today:'heute' },
                es: { tasks:'Tareas programadas', taskPrompt:'Prompt para ejecutar según un horario…', taskEvery:'Intervalo', add:'Añadir', runNow:'Ejecutar ahora', pause:'Pausar', resume:'Activar', del:'Eliminar', next:'Siguiente', now:'ahora', tasksNote:'Solo se ejecuta mientras la app está abierta. Las tareas comparten esta conversación.', noTasks:'No hay tareas programadas.', usage:'{t} tokens · {r} ejecuciones · ~${c}', resetUsage:'Restablecer consumo', exportMd:'Exportar .md', exportJson:'Exportar .json', scheduled:'Tarea programada', chatEmpty:'La conversación está vacía.', taskAdded:'Tarea añadida.', daily:'Límite diario de tokens', webhook:'Webhook de tareas', notify:'Notificar al completar una tarea', prompts:'Prompts…', usePrompt:'Usar', savePrompt:'Guardar prompt', delPrompt:'Eliminar', noPrompts:'No hay prompts guardados.', promptSaved:'Prompt guardado.', dailyHit:'Límite diario de tokens alcanzado: deteniendo.', taskDone:'Tarea completada', today:'hoy' },
                zh: { tasks:'计划任务', taskPrompt:'按计划运行的提示词…', taskEvery:'间隔', add:'添加', runNow:'立即运行', pause:'暂停', resume:'启用', del:'删除', next:'下次', now:'现在', tasksNote:'仅在应用打开时运行。任务共享此对话。', noTasks:'没有计划任务。', usage:'{t} 个令牌 · {r} 次运行 · ~${c}', resetUsage:'重置用量', exportMd:'导出 .md', exportJson:'导出 .json', scheduled:'计划任务', chatEmpty:'对话为空。', taskAdded:'任务已添加。', daily:'每日令牌上限', webhook:'任务 Webhook', notify:'任务完成时通知', prompts:'提示词…', usePrompt:'使用', savePrompt:'保存提示词', delPrompt:'删除', noPrompts:'没有保存的提示词。', promptSaved:'提示词已保存。', dailyHit:'已达到每日令牌上限——停止。', taskDone:'任务完成', today:'今天' },
                ru: { tasks:'Запланированные задачи', taskPrompt:'Промпт по расписанию…', taskEvery:'Интервал', add:'Добавить', runNow:'Запустить', pause:'Пауза', resume:'Включить', del:'Удалить', next:'Далее', now:'сейчас', tasksNote:'Работает только при открытом приложении. Задачи используют этот чат.', noTasks:'Нет запланированных задач.', usage:'{t} токенов · {r} запусков · ~${c}', resetUsage:'Сбросить расход', exportMd:'Экспорт .md', exportJson:'Экспорт .json', scheduled:'Запланированная задача', chatEmpty:'Чат пуст.', taskAdded:'Задача добавлена.', daily:'Дневной лимит токенов', webhook:'Webhook задач', notify:'Уведомлять о завершении задачи', prompts:'Промпты…', usePrompt:'Использовать', savePrompt:'Сохранить промпт', delPrompt:'Удалить', noPrompts:'Нет сохранённых промптов.', promptSaved:'Промпт сохранён.', dailyHit:'Дневной лимит токенов достигнут — остановка.', taskDone:'Задача выполнена', today:'сегодня' }
            };
            function ax() { return AX[lang()] || AX.en; }
            var CHAT_KEY = 'od_agent_chat_v1';
            function saveChat() {
                try {
                    var list = conversation.filter(function (m) { return m && m.role !== 'system'; }).slice(-60).map(function (m) {
                        var c = { role: m.role, content: m.content };
                        if (typeof c.content === 'string' && c.content.length > 4000) c.content = c.content.slice(0, 4000) + '…';
                        if (m.tool_calls) c.tool_calls = m.tool_calls.map(function (t) { return { id: t.id, type: t.type, function: { name: t.function && t.function.name, arguments: String((t.function && t.function.arguments) || '').slice(0, 2000) } }; });
                        if (m.tool_call_id) c.tool_call_id = m.tool_call_id;
                        return c;
                    });
                    odLsSet(CHAT_KEY, JSON.stringify(list));
                } catch (e) { }
            }
            function loadChat() {
                try { var a = JSON.parse(odLsGet(CHAT_KEY) || '[]'); if (Array.isArray(a) && a.length) conversation = [{ role: 'system', content: systemPrompt() }].concat(a); } catch (e) { }
            }
            function renderHistory() {
                if (!el('ai-chat')) return;
                conversation.forEach(function (m) {
                    if (!m || m.role === 'system') return;
                    if (m.role === 'user') addMsg('user', m.content || '');
                    else if (m.role === 'assistant') {
                        if (m.content) addMsg('assistant', m.content);
                        (m.tool_calls || []).forEach(function (c) { var args = {}; try { args = JSON.parse((c.function && c.function.arguments) || '{}'); } catch (e) { } addTool(c.function && c.function.name || '?', args); });
                    } else if (m.role === 'tool') { var res = {}; try { res = JSON.parse(m.content || '{}'); } catch (e) { res = m.content; } addToolResult(res); }
                });
            }
            function usageParts(msg) {
                var u = (msg && msg._usage) || {};
                var pin = u.prompt_tokens != null ? u.prompt_tokens : u.input_tokens;
                var pout = u.completion_tokens != null ? u.completion_tokens : u.output_tokens;
                if (pin == null && pout == null && u.total_tokens != null) { pin = Math.ceil(Number(u.total_tokens) * 0.7); pout = Math.max(0, Number(u.total_tokens) - pin); }
                if (pin == null && pout == null) {
                    var est = Math.max(1, Math.ceil(JSON.stringify(msg || {}).length / 4));
                    pin = Math.ceil(est * 0.7); pout = Math.max(0, est - pin);
                }
                pin = Number(pin) || 0; pout = Number(pout) || 0;
                return { in: pin, out: pout, total: pin + pout };
            }
            function systemPrompt() {
                return 'You are Hugin Agent, an OSINT assistant embedded in the Hugin app. Use the provided tools to build dorks, manage cases, add findings, and edit the entity graph. Prefer tools over describing actions. Never invent tool results. Be concise. When a task is done, summarize what changed.';
            }
            function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
            function mkHttpError(status, txt, retryAfter) {
                var e = new Error('HTTP ' + status + (txt ? ' – ' + txt.slice(0, 200) : ''));
                e.status = status; e.retryable = (status === 429 || status >= 500);
                if (retryAfter) e.retryAfter = retryAfter;
                return e;
            }
            function proxyURL(url, useProxy) {
                var proxy = '';
                try { proxy = ((el('api-proxy-url') || {}).value || '').trim(); } catch (e) { }
                return (useProxy && proxy) ? proxy + encodeURIComponent(url) : url;
            }
            async function withRetry(fn, label) {
                var delays = [1000, 2500, 5000];
                for (var attempt = 0; ; attempt++) {
                    try { return await fn(); }
                    catch (e) {
                        var retryable = !userStopped && e && (e.retryable || e.name === 'AbortError');
                        if (!retryable || attempt >= delays.length) throw e;
                        var wait = e.retryAfter ? Number(e.retryAfter) * 1000 : delays[attempt];
                        status((tx().retrying || 'Retrying') + ' · ' + label + ' (' + (attempt + 1) + '/' + delays.length + ')', 'warn');
                        await sleep(wait);
                    }
                }
            }
            async function fetchSSE(url, headers, body) {
                abortCtl = new AbortController();
                var tid = setTimeout(function () { try { abortCtl.abort(); } catch (e) { } }, 120000);
                try {
                    var res = await fetch(url, { method: 'POST', headers: headers, signal: abortCtl.signal, body: JSON.stringify(body) });
                    if (!res.ok) { var txt = ''; try { txt = await res.text(); } catch (e) { } throw mkHttpError(res.status, txt, res.headers && res.headers.get('retry-after')); }
                    return { res: res, done: function () { clearTimeout(tid); abortCtl = null; } };
                } catch (e) { clearTimeout(tid); abortCtl = null; throw e; }
            }
            async function readSSE(res, onData) {
                if (!res.body || !res.body.getReader) return;
                var reader = res.body.getReader(); var dec = new TextDecoder(); var buf = '';
                while (true) {
                    var r = await reader.read(); if (r.done) break;
                    buf += dec.decode(r.value, { stream: true });
                    var parts = buf.split('\n'); buf = parts.pop();
                    for (var i = 0; i < parts.length; i++) {
                        var line = parts[i].trim();
                        if (!line || line.indexOf('data:') !== 0) continue;
                        var data = line.slice(5).trim();
                        if (data === '[DONE]') return;
                        var obj = null; try { obj = JSON.parse(data); } catch (e) { continue; }
                        onData(obj);
                    }
                }
            }
            function normalizeOpenAI(data, onText) {
                if (data && data.error) throw new Error(data.error.message || 'provider error');
                var msg = data && data.choices && data.choices[0] && data.choices[0].message;
                if (!msg) throw new Error('empty model response');
                if (msg.content && onText) onText(msg.content);
                msg._usage = data.usage || null;
                return msg;
            }
            async function callOpenAI(base, model, key, messages, useProxy, opts) {
                opts = opts || {};
                var url = proxyURL(String(base || '').replace(/\/+$/, '') + '/chat/completions', useProxy);
                var headers = { 'Content-Type': 'application/json' };
                if (key) headers['Authorization'] = 'Bearer ' + key;
                var body = { model: model, messages: messages, tools: TOOLS, tool_choice: 'auto', temperature: 0.2, max_tokens: opts.maxTokens || 1200, stream: true };
                var out = await withRetry(function () { return fetchSSE(url, headers, body); }, 'openai');
                var ct = ((out.res.headers && out.res.headers.get('content-type')) || '').toLowerCase();
                try {
                    if (!out.res.body || ct.indexOf('application/json') >= 0) return normalizeOpenAI(await out.res.json(), opts.onText);
                    var content = '', calls = [], usage = null;
                    await readSSE(out.res, function (data) {
                        if (data.usage) usage = data.usage;
                        var ch = data.choices && data.choices[0]; if (!ch) return;
                        var d = ch.delta || {};
                        if (d.content) { content += d.content; if (opts.onText) opts.onText(content); }
                        if (d.tool_calls) d.tool_calls.forEach(function (tc) {
                            var idx = tc.index || 0;
                            if (!calls[idx]) calls[idx] = { id: '', type: 'function', function: { name: '', arguments: '' } };
                            if (tc.id) calls[idx].id = tc.id;
                            if (tc.function) { if (tc.function.name) calls[idx].function.name += tc.function.name; if (tc.function.arguments) calls[idx].function.arguments += tc.function.arguments; }
                        });
                    });
                    var msg = { role: 'assistant', content: content || null };
                    var clean = calls.filter(Boolean).map(function (c) { if (!c.id) c.id = 'call_' + Math.random().toString(36).slice(2); return c; });
                    if (clean.length) msg.tool_calls = clean;
                    msg._usage = usage;
                    return msg;
                } finally { out.done(); }
            }
            function anthropicMessages(messages) {
                var system = '', out = [], pending = [];
                function flush() { if (pending.length) { out.push({ role: 'user', content: pending.slice() }); pending = []; } }
                messages.forEach(function (m) {
                    if (!m) return;
                    if (m.role === 'system') { system += (system ? '\n\n' : '') + String(m.content || ''); return; }
                    if (m.role === 'tool') { pending.push({ type: 'tool_result', tool_use_id: m.tool_call_id, content: String(m.content == null ? '' : m.content) }); return; }
                    flush();
                    if (m.role === 'assistant') {
                        var blocks = [];
                        if (m.content) blocks.push({ type: 'text', text: String(m.content) });
                        (m.tool_calls || []).forEach(function (c) {
                            var input = {};
                            try { input = JSON.parse((c.function && c.function.arguments) || '{}'); } catch (e) { input = {}; }
                            blocks.push({ type: 'tool_use', id: c.id, name: c.function && c.function.name, input: input });
                        });
                        out.push({ role: 'assistant', content: blocks.length ? blocks : String(m.content || '') });
                    } else {
                        out.push({ role: 'user', content: String(m.content == null ? '' : m.content) });
                    }
                });
                flush();
                return { system: system, messages: out };
            }
            function normalizeAnthropic(data, onText) {
                if (data && data.error) throw new Error(data.error.message || 'provider error');
                var blocks = (data && data.content) || [];
                var text = blocks.filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('\n');
                if (text && onText) onText(text);
                var calls = blocks.filter(function (b) { return b.type === 'tool_use'; }).map(function (b) { return { id: b.id, type: 'function', function: { name: b.name, arguments: JSON.stringify(b.input || {}) } }; });
                return { role: 'assistant', content: text || null, tool_calls: calls.length ? calls : undefined, _usage: data && data.usage || null };
            }
            async function callAnthropic(base, model, key, messages, useProxy, opts) {
                opts = opts || {};
                var url = proxyURL(String(base || '').replace(/\/+$/, '') + '/messages', useProxy);
                var headers = { 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' };
                var conv = anthropicMessages(messages);
                var tools = TOOLS.map(function (t) { return { name: t.function.name, description: t.function.description, input_schema: t.function.parameters }; });
                var body = { model: model, max_tokens: opts.maxTokens || 1200, messages: conv.messages, tools: tools, stream: true };
                if (conv.system) body.system = conv.system;
                var out = await withRetry(function () { return fetchSSE(url, headers, body); }, 'anthropic');
                var ct = ((out.res.headers && out.res.headers.get('content-type')) || '').toLowerCase();
                try {
                    if (!out.res.body || ct.indexOf('application/json') >= 0) return normalizeAnthropic(await out.res.json(), opts.onText);
                    var blocks = {}, order = [], text = '', usage = null;
                    await readSSE(out.res, function (ev) {
                        if (!ev || !ev.type) return;
                        if (ev.type === 'content_block_start') {
                            var b = ev.content_block || {};
                            blocks[ev.index] = { type: b.type, text: b.text || '', id: b.id || '', name: b.name || '', json: '' };
                            order.push(ev.index);
                            if (b.type === 'text' && b.text) { text += b.text; if (opts.onText) opts.onText(text); }
                        } else if (ev.type === 'content_block_delta') {
                            var blk = blocks[ev.index]; if (!blk) return;
                            var d = ev.delta || {};
                            if (d.type === 'text_delta') { blk.text += d.text || ''; text += d.text || ''; if (opts.onText) opts.onText(text); }
                            else if (d.type === 'input_json_delta') { blk.json += d.partial_json || ''; }
                        } else if (ev.type === 'message_delta') { if (ev.usage) usage = ev.usage; }
                        else if (ev.type === 'message_start' && ev.message && ev.message.usage) { usage = ev.message.usage; }
                    });
                    var calls = [];
                    order.forEach(function (i) {
                        var blk = blocks[i]; if (!blk || blk.type !== 'tool_use') return;
                        var input = {}; try { input = JSON.parse(blk.json || '{}'); } catch (e) { input = {}; }
                        calls.push({ id: blk.id || ('call_' + Math.random().toString(36).slice(2)), type: 'function', function: { name: blk.name, arguments: JSON.stringify(input) } });
                    });
                    return { role: 'assistant', content: text || null, tool_calls: calls.length ? calls : undefined, _usage: usage };
                } finally { out.done(); }
            }
            async function callLLM(p, base, model, key, messages, useProxy, opts) {
                var d = PROVIDERS[p] || PROVIDERS.deepseek;
                if (d.protocol === 'anthropic') return callAnthropic(base, model, key, messages, useProxy, opts);
                return callOpenAI(base, model, key, messages, useProxy, opts);
            }
            async function send(forcedText) {
                if (running) return;
                userStopped = false;
                var inp = el('ai-input'); var text = forcedText ? String(forcedText).trim() : (inp ? inp.value.trim() : '');
                if (!text) return;
                addMsg('user', text); if (inp && !forcedText) inp.value = '';
                if (!conversation.length) conversation.push({ role: 'system', content: systemPrompt() });
                conversation.push({ role: 'user', content: text }); saveChat();
                setBusy(true);
                var p = provider();
                var base = (el('ai-endpoint') || {}).value || (PROVIDERS[p] || {}).base || '';
                var model = (el('ai-model') || {}).value || (PROVIDERS[p] || {}).model || '';
                var maxSteps = Math.max(1, Math.min(12, parseInt((el('ai-steps') || {}).value, 10) || 6));
                var useProxy = !!(el('ai-proxy') && el('ai-proxy').checked);
                var approveMode = (el('ai-approve') || {}).value || 'ask';
                var maxTokens = Math.max(64, Math.min(8000, parseInt((el('ai-maxtok') || {}).value, 10) || 1200));
                var budget = Math.max(500, parseInt((el('ai-budget') || {}).value, 10) || 20000);
                var tokensUsed = 0;
                var dailyCap = Math.max(0, parseInt((el('ai-daily') || {}).value, 10) || 0);
                var dayStart = usageLoad().dayTokens;
                if (dailyCap && dayStart >= dailyCap) { status(ax().dailyHit, 'warn'); setBusy(false); return; }
                var runIn = 0, runOut = 0;
                var limitMsg = '';
                var autoAll = false;
                var tr = t();
                try {
                    var key = await getKey(p);
                    var _pd = PROVIDERS[p] || {};
                    if (_pd.needsKey && !key) throw new Error(tr.noKey);
                    for (var step = 0; step < maxSteps; step++) {
                        status(tr.thinking + ' · ' + tr.step + ' ' + (step + 1) + '/' + maxSteps);
                        var live = null;
                        function onText(txt) {
                            if (!live) {
                                live = document.createElement('div'); live.className = 'ai-msg assistant';
                                var who = document.createElement('div'); who.className = 'ai-who'; who.textContent = t().agent;
                                var bub = document.createElement('div'); bub.className = 'ai-bubble';
                                live.appendChild(who); live.appendChild(bub);
                                var chatEl = el('ai-chat'); if (chatEl) chatEl.appendChild(live);
                            }
                            var bb = live.querySelector('.ai-bubble'); if (bb) bb.textContent = txt;
                            scroll();
                        }
                        var msg = await callLLM(p, base, model, key, conversation, useProxy, { onText: onText, maxTokens: maxTokens });
                        var up = usageParts(msg); tokensUsed += up.total; runIn += up.in; runOut += up.out; try { delete msg._usage; } catch (e) { }
                        if (msg.content) { if (live) { var lb = live.querySelector('.ai-bubble'); if (lb) lb.textContent = msg.content; live = null; } else addMsg('assistant', msg.content); }
                        else if (live) { if (live.parentNode) live.parentNode.removeChild(live); live = null; }
                        conversation.push(msg); saveChat();
                        var calls = msg.tool_calls || [];
                        if (dailyCap && (dayStart + tokensUsed) >= dailyCap) { limitMsg = ax().dailyHit; break; }
                        if (tokensUsed >= budget) { limitMsg = tx().budgetHit; break; }
                        if (!calls.length) break;
                        for (var i = 0; i < calls.length; i++) {
                            var c = calls[i];
                            var fn = (c.function && c.function.name) || 'unknown';
                            var args = {};
                            try { args = JSON.parse((c.function && c.function.arguments) || '{}'); } catch (e) { args = {}; }
                            addTool(fn, args);
                            var approved = true;
                            if (approveMode === 'ask' && !autoAll) approved = await askApproval(fn, args, function () { autoAll = true; });
                            var result;
                            if (!approved) result = { error: 'rejected by user' };
                            else { try { result = await executeTool(fn, args); } catch (e) { result = { error: String(e.message || e) }; } }
                            addToolResult(result);
                            conversation.push({ role: 'tool', tool_call_id: c.id, content: JSON.stringify(result) }); saveChat();
                            if (!running) break;
                        }
                        if (step === maxSteps - 1) limitMsg = tr.maxSteps;
                    }
                    if (runIn || runOut) recordUsage(runIn, runOut, model);
                    if (!running) status(tr.stopped);
                    else if (limitMsg) status(limitMsg, 'warn');
                    else status(tr.done + ' · ' + tokensUsed + ' ' + tx().tokens);
                } catch (e) {
                    var m = String(e && e.message || e);
                    if (e && e.name === 'AbortError') { addMsg('assistant', tr.stopped); status(tr.stopped, 'warn'); }
                    else { addMsg('assistant', tr.error + ': ' + m); status(tr.error, 'err'); }
                } finally { setBusy(false); }
            }
            function stop() { running = false; userStopped = true; if (pendingApproval) { try { pendingApproval(); } catch (e) { } pendingApproval = null; } if (abortCtl) { try { abortCtl.abort(); } catch (e) { } } setBusy(false); status(t().stopped, 'warn'); }
            function clear() {
                conversation = []; try { localStorage.removeItem(CHAT_KEY); } catch (e) { }
                var c = el('ai-chat'); if (c) c.innerHTML = '';
                status(t().cleared || t().idle);
            }
            var TASK_KEY = 'od_agent_tasks_v1', USAGE_KEY = 'od_agent_usage_v1';
            var agentTasks = [];
            function escA(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]; }); }
            function tasksLoad() { try { var a = JSON.parse(localStorage.getItem(TASK_KEY) || '[]'); agentTasks = Array.isArray(a) ? a : []; } catch (e) { agentTasks = []; } }
            function tasksSave() { try { localStorage.setItem(TASK_KEY, JSON.stringify(agentTasks)); } catch (e) { } }
            function fmtN(n) { return Number(n || 0).toLocaleString(); }
            function usageLoad() { try { var o = JSON.parse(localStorage.getItem(USAGE_KEY) || '{}') || {}; var today = new Date().toISOString().slice(0, 10); var day = o.day === today ? today : today; var dt = o.day === today ? (Number(o.dayTokens) || 0) : 0; return { in: Number(o.in) || 0, out: Number(o.out) || 0, total: Number(o.total) || 0, runs: Number(o.runs) || 0, cost: Number(o.cost) || 0, day: day, dayTokens: dt }; } catch (e) { return { in:0, out:0, total:0, runs:0, cost:0, day:new Date().toISOString().slice(0,10), dayTokens:0 }; } }
            function usageSave(u) { try { localStorage.setItem(USAGE_KEY, JSON.stringify(u)); } catch (e) { } }
            function priceFor(model) {
                var m = String(model || '').toLowerCase();
                var table = [
                    ['gpt-4o-mini', 0.15, 0.60], ['gpt-4o', 2.5, 10], ['o1', 15, 60], ['o3', 10, 40],
                    ['claude-3-5-haiku', 0.8, 4], ['claude-3-5-sonnet', 3, 15], ['claude-3-opus', 15, 75], ['claude', 3, 15],
                    ['gemini-1.5-flash', 0.075, 0.30], ['gemini-1.5-pro', 1.25, 5], ['gemini', 0.5, 1.5],
                    ['deepseek', 0.27, 1.10], ['llama', 0, 0], ['mixtral', 0.24, 0.24], ['qwen', 0.2, 0.6]
                ];
                for (var i = 0; i < table.length; i++) if (m.indexOf(table[i][0]) >= 0) return { in: table[i][1], out: table[i][2] };
                return { in: 0, out: 0 };
            }
            function recordUsage(pin, pout, model) {
                if (!pin && !pout) return;
                var u = usageLoad(); var today = new Date().toISOString().slice(0, 10);
                u.in += pin; u.out += pout; u.total += pin + pout; u.runs += 1;
                if (u.day !== today) { u.day = today; u.dayTokens = 0; }
                u.dayTokens += pin + pout;
                var pr = priceFor(model); u.cost += (pin / 1e6) * pr.in + (pout / 1e6) * pr.out;
                usageSave(u); renderUsage();
            }
            function renderUsage() {
                var e = el('ai-usage'); if (!e) return;
                var u = usageLoad();
                var costTxt = (u.cost > 0 && u.cost < 0.0001) ? u.cost.toFixed(6) : u.cost.toFixed(4);
                var cap = Math.max(0, parseInt((el('ai-daily') || {}).value, 10) || 0);
                e.textContent = ax().usage.replace('{t}', fmtN(u.total)).replace('{r}', u.runs).replace('{c}', costTxt) + (cap ? ' · ' + ax().today + ' ' + fmtN(u.dayTokens) + '/' + fmtN(cap) : '');
            }
            function renderTasks() {
                var box = el('ai-task-list'); if (!box) return;
                if (!agentTasks.length) { box.innerHTML = '<div class="ai-task-meta">' + escA(ax().noTasks) + '</div>'; return; }
                box.innerHTML = agentTasks.map(function (t) {
                    var left = Math.max(0, Math.round((t.nextAt - Date.now()) / 60000));
                    var every = t.every >= 1440 ? Math.round(t.every / 1440) + 'd' : t.every >= 60 ? Math.round(t.every / 60) + 'h' : t.every + 'min';
                    var next = t.enabled ? (ax().next + ' ' + (left <= 0 ? ax().now : left + ' min')) : ax().pause;
                    return '<div class="ai-task ' + (t.enabled ? '' : 'off') + '"><div class="ai-task-txt" title="' + escA(t.prompt) + '">' + escA(t.prompt) + '</div><div class="ai-task-meta">' + every + ' · ' + escA(next) + '</div><div class="ai-task-actions"><button type="button" data-task-act="run" data-id="' + escA(t.id) + '" title="' + escA(ax().runNow) + '">▶</button><button type="button" data-task-act="toggle" data-id="' + escA(t.id) + '" title="' + escA(t.enabled ? ax().pause : ax().resume) + '">' + (t.enabled ? '⏸' : '▶︎') + '</button><button type="button" data-task-act="del" data-id="' + escA(t.id) + '" title="' + escA(ax().del) + '">✕</button></div></div>';
                }).join('');
            }
            function addTask() {
                var p = el('ai-task-prompt'), sel = el('ai-task-every');
                var prompt = p ? p.value.trim() : '';
                if (!prompt) return;
                var every = Math.max(5, Number(sel && sel.value) || 60);
                agentTasks.push({ id: 't' + Date.now().toString(36), prompt: prompt, every: every, enabled: true, nextAt: Date.now() + every * 60000, lastRun: null });
                if (p) p.value = '';
                tasksSave(); renderTasks(); status(ax().taskAdded, 'ok');
            }
            function runTask(t) {
                if (running || !t) return;
                t.lastRun = Date.now(); t.nextAt = Date.now() + t.every * 60000; tasksSave(); renderTasks();
                status(ax().scheduled + ' · ' + t.prompt.slice(0, 48), 'warn');
                var p = send('⏱ ' + t.prompt);
                if (p && p.then) p.then(function () { taskNotify(t); });
            }
            function checkTasks() {
                if (running || document.hidden) return;
                var now = Date.now();
                var due = agentTasks.filter(function (t) { return t && t.enabled && t.nextAt <= now; }).sort(function (a, b) { return a.nextAt - b.nextAt; });
                if (due.length) runTask(due[0]);
            }
            function downloadText(name, text, type) {
                try {
                    var a = document.createElement('a');
                    a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain' }));
                    a.download = name; a.click();
                    setTimeout(function () { try { URL.revokeObjectURL(a.href); } catch (e) { } }, 2000);
                } catch (e) { }
            }
            function exportChat(fmt) {
                var msgs = conversation.filter(function (m) { return m && m.role !== 'system'; });
                if (!msgs.length) { status(ax().chatEmpty, 'warn'); return; }
                var stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
                if (fmt === 'json') {
                    var data = msgs.map(function (m) { return { role: m.role, content: m.content, tool_calls: m.tool_calls || undefined, tool_call_id: m.tool_call_id }; });
                    downloadText('hugin-agent-' + stamp + '.json', JSON.stringify({ app: 'Hugin AI Agent', exportedAt: new Date().toISOString(), messages: data }, null, 2), 'application/json');
                    return;
                }
                var lines = ['# Hugin AI Agent', '', 'Exported: ' + new Date().toISOString(), ''];
                msgs.forEach(function (m) {
                    if (m.role === 'user') lines.push('## You', '', String(m.content || ''), '');
                    else if (m.role === 'assistant') {
                        lines.push('## Agent', '', String(m.content || ''), '');
                        (m.tool_calls || []).forEach(function (c) { lines.push('- Tool: `' + ((c.function && c.function.name) || '?') + '` `' + String((c.function && c.function.arguments) || '') + '`'); });
                        if ((m.tool_calls || []).length) lines.push('');
                    } else if (m.role === 'tool') {
                        lines.push('### Tool result', '', '```json', String(m.content || '').slice(0, 8000), '```', '');
                    }
                });
                downloadText('hugin-agent-' + stamp + '.md', lines.join('\n'), 'text/markdown');
            }
            var PROMPT_KEY = 'od_agent_prompts_v1';
            function promptsLoad() { try { var a = JSON.parse(localStorage.getItem(PROMPT_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
            function promptsSave(a) { try { localStorage.setItem(PROMPT_KEY, JSON.stringify(a.slice(0, 40))); } catch (e) { } }
            function promptsRender() {
                var sel = el('ai-prompt-select'); if (!sel) return;
                var list = promptsLoad();
                sel.innerHTML = '<option value="">' + escA(ax().prompts) + '</option>' + list.map(function (p) { return '<option value="' + escA(p.id) + '">' + escA(p.title || p.text) + '</option>'; }).join('');
            }
            function promptSave() {
                var inp = el('ai-input'); var text = inp ? inp.value.trim() : ''; if (!text) return;
                var list = promptsLoad(); list.unshift({ id: 'p' + Date.now().toString(36), title: text.replace(/\s+/g, ' ').slice(0, 60), text: text });
                promptsSave(list); promptsRender(); status(ax().promptSaved, 'ok');
            }
            function promptUse() {
                var sel = el('ai-prompt-select'); if (!sel || !sel.value) return;
                var p = promptsLoad().find(function (x) { return x.id === sel.value; }); if (!p) return;
                var inp = el('ai-input'); if (inp) { inp.value = p.text; inp.focus(); }
            }
            function promptDelete() {
                var sel = el('ai-prompt-select'); if (!sel || !sel.value) return;
                promptsSave(promptsLoad().filter(function (x) { return x.id !== sel.value; })); promptsRender();
            }
            function taskNotify(t) {
                var notify = !!(el('ai-notify') && el('ai-notify').checked);
                var hook = ((el('ai-webhook') || {}).value || '').trim();
                if (notify && 'Notification' in window && Notification.permission === 'granted') { try { new Notification('Hugin – ' + ax().taskDone, { body: t.prompt.slice(0, 120) }); } catch (e) { } }
                if (hook) { try { fetch(hook, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ app: 'Hugin', task: t.prompt, at: new Date().toISOString() }) }).catch(function () { }); } catch (e) { } }
            }
            function init() {
                if (!el('ai-chat')) return;
                var c = cfg();
                var prov = el('ai-provider');
                if (prov) {
                    prov.value = c.provider || 'deepseek';
                    prov.addEventListener('change', function () { applyProviderDefaults(prov.value); saveSettings(); });
                }
                if (el('ai-model')) el('ai-model').value = c.model || (PROVIDERS[prov ? prov.value : 'deepseek'] || {}).model || '';
                if (el('ai-endpoint')) el('ai-endpoint').value = c.base || (PROVIDERS[prov ? prov.value : 'deepseek'] || {}).base || '';
                if (el('ai-steps')) el('ai-steps').value = c.steps || 6;
                if (el('ai-maxtok')) el('ai-maxtok').value = c.maxtok || 1200;
                if (el('ai-budget')) el('ai-budget').value = c.budget || 20000;
                if (el('ai-daily')) el('ai-daily').value = c.daily || 0;
                if (el('ai-webhook')) el('ai-webhook').value = c.webhook || '';
                if (el('ai-proxy')) el('ai-proxy').checked = !!c.proxy;
                if (el('ai-notify')) el('ai-notify').checked = !!c.notify;
                if (el('ai-approve')) el('ai-approve').value = c.approve || 'ask';
                ['ai-model', 'ai-endpoint', 'ai-steps', 'ai-maxtok', 'ai-budget', 'ai-daily', 'ai-webhook', 'ai-proxy', 'ai-notify', 'ai-approve'].forEach(function (id) { var e = el(id); if (e) e.addEventListener('change', saveSettings); });
                if (el('ai-notify')) el('ai-notify').addEventListener('change', function () { if (el('ai-notify').checked && 'Notification' in window && Notification.permission === 'default') { try { Notification.requestPermission(); } catch (e) { } } });
                promptsRender();
                loadChat(); renderHistory();
                tasksLoad(); renderUsage(); renderTasks();
                if (el('ai-send')) el('ai-send').addEventListener('click', function () { send(); });
                if (el('ai-stop')) el('ai-stop').addEventListener('click', stop);
                if (el('ai-clear')) el('ai-clear').addEventListener('click', clear);
                if (el('ai-export-md')) el('ai-export-md').addEventListener('click', function () { exportChat('md'); });
                if (el('ai-export-json')) el('ai-export-json').addEventListener('click', function () { exportChat('json'); });
                if (el('ai-usage-reset')) el('ai-usage-reset').addEventListener('click', function () { usageSave({ in:0, out:0, total:0, runs:0, cost:0, day:new Date().toISOString().slice(0,10), dayTokens:0 }); renderUsage(); });
                if (el('ai-prompt-use')) el('ai-prompt-use').addEventListener('click', promptUse);
                if (el('ai-prompt-save')) el('ai-prompt-save').addEventListener('click', promptSave);
                if (el('ai-prompt-del')) el('ai-prompt-del').addEventListener('click', promptDelete);
                if (el('ai-task-add')) el('ai-task-add').addEventListener('click', addTask);
                var tl = el('ai-task-list');
                if (tl) tl.addEventListener('click', function (e) {
                    var b = e.target.closest('[data-task-act]'); if (!b) return;
                    var id = b.getAttribute('data-id');
                    var t = agentTasks.find(function (x) { return x.id === id; }); if (!t) return;
                    var act = b.getAttribute('data-task-act');
                    if (act === 'run') runTask(t);
                    else if (act === 'toggle') { t.enabled = !t.enabled; if (t.enabled) t.nextAt = Date.now() + t.every * 60000; tasksSave(); renderTasks(); }
                    else if (act === 'del') { agentTasks = agentTasks.filter(function (x) { return x.id !== id; }); tasksSave(); renderTasks(); }
                });
                setInterval(checkTasks, 30000);
                setTimeout(checkTasks, 8000);
                var inp = el('ai-input');
                if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } });
                applyLang(); setBusy(false);
            }
            function saveSettings() {
                saveCfg({ provider: provider(), model: (el('ai-model') || {}).value || '', base: (el('ai-endpoint') || {}).value || '', steps: parseInt((el('ai-steps') || {}).value, 10) || 6, daily: parseInt((el('ai-daily') || {}).value, 10) || 0, webhook: ((el('ai-webhook') || {}).value || '').trim(), notify: !!(el('ai-notify') && el('ai-notify').checked), maxtok: parseInt((el('ai-maxtok') || {}).value, 10) || 1200, budget: parseInt((el('ai-budget') || {}).value, 10) || 20000, proxy: !!(el('ai-proxy') && el('ai-proxy').checked), approve: (el('ai-approve') || {}).value || 'ask' });
            }
            window.odAgentIsRunning = function () { return !!running; };
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); });
            else setTimeout(init, 0);
        })();
