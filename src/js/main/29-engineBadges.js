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
