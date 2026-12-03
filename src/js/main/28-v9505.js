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
                var out = { krypteret: true, at: Date.now(), keys: Object.keys(map), salt: env.salt, iv: env.iv, payload: env.payload };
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
            function showLock() {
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
                    toast(t.locked.replace('{n}', n), 'ok');
                    setTimeout(function () { location.reload(); }, 700);
                } catch (e) { toast(t.noData === 'x' ? t.fail : (e && e.message === 'empty' ? t.noData : t.fail), 'err'); }
            };
            function boot() { if (vault()) showLock(); }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
            else setTimeout(boot, 0);
        })();
