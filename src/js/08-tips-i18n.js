
        (function () {
            'use strict';
            /* Rækkefølge: [da, en, de, es, zh, ru] */
            const TIPS = {
                "mode-btn-tip": ["Skifter mellem Enkel søgning (ét domæne) og Batch-søgning (ét domæne pr. linje – der genereres én dork pr. domæne).", "Switches between Single search (one domain) and Batch search (one domain per line – one dork is generated per domain).", "Wechselt zwischen Einzelsuche (eine Domain) und Stapelsuche (eine Domain pro Zeile – pro Domain wird ein Dork erzeugt).", "Alterna entre búsqueda única (un dominio) y búsqueda por lotes (un dominio por línea – se genera un dork por dominio).", "在单个搜索（一个域名）和批量搜索（每行一个域名 – 每个域名生成一个 dork）之间切换。", "Переключает между одиночным поиском (один домен) и пакетным (один домен на строку – на каждый домен создаётся дорк)."],
                "user-pin-tip": ["Flyt modulet til Min fane – tryk igen for at sende det hjem.", "Move the module to My Tab – press again to send it home.", "Modul zu Meine Seite verschieben – nochmal drücken, um es zurückzuschicken.", "Mueve el módulo a Mi pestaña – pulsa otra vez para devolverlo a su sitio.", "将模块移至 我的标签页 – 再次点击即可放回原处。", "Перенести модуль на Мою вкладку – ещё раз, чтобы вернуть на место."],
                "btn-share": ["Laver et delbart link med dorken indlejret – modtageren åbner appen med samme dork.", "Creates a shareable link with the dork embedded – the recipient opens the app with the same dork.", "Erzeugt einen teilbaren Link mit eingebettetem Dork – der Empfänger öffnet die App mit demselben Dork.", "Crea un enlace compartible con el dork incrustado – el destinatario abre la app con el mismo dork.", "生成一个内嵌 dork 的分享链接——接收者打开应用时会看到同一条 dork。", "Создаёт ссылку с встроенным dorком – получатель откроет приложение с тем же дорком."],
                "sandbox": ["Når aktiv, vises alle URL’er i en bekræftelses-modal, før der åbnes – intet åbnes automatisk. Valget gemmes.", "When active, all URLs open in a confirmation modal first – nothing opens automatically. The choice is saved.", "Wenn aktiv, öffnen sich alle URLs zuerst in einem Bestätigungsdialog – nichts öffnet automatisch. Die Auswahl wird gespeichert.", "Cuando está activo, todas las URLs se abren primero en un modal de confirmación – nada se abre automáticamente. La opción se guarda.", "启用后,所有 URL 都会先在确认弹窗中显示——不会自动打开任何内容。该选择会被保存。", "Если включено, все URL сначала открываются в диалоге подтверждения – ничего не открывается автоматически. Выбор сохраняется."],
                "sess-hdr-load": ["Vælg en gemt session og indlæs den – felter, motorer og historik gendannes.", "Pick a saved session and load it – fields, engines and history are restored.", "Wähle eine gespeicherte Sitzung und lade sie – Felder, Motoren und Verlauf werden wiederhergestellt.", "Elige una sesión guardada y cárgala – se restauran campos, motores e historial.", "选择一个已保存的会话并加载——字段、引擎和历史记录都会恢复。", "Выберите сохранённую сессию и загрузите её – поля, движки и история будут восстановлены."],
                "sess-hdr-new": ["Opretter en ny tom session og gør den aktiv.", "Creates a new empty session and makes it active.", "Erstellt eine neue leere Sitzung und macht sie aktiv.", "Crea una nueva sesión vacía y la activa.", "新建一个空会话并将其设为当前会话。", "Создаёт новую пустую сессию и делает её активной."],
                "sess-hdr-save": ["Gemmer den nuværende session – alle felter, motorvalg og dork-historik.", "Saves the current session – all fields, engine choices and dork history.", "Speichert die aktuelle Sitzung – alle Felder, Motorwahl und Dork-Verlauf.", "Guarda la sesión actual – todos los campos, motores elegidos e historial de dorks.", "保存当前会话——所有字段、引擎选择和 dork 历史。", "Сохраняет текущую сессию – все поля, выбор движков и историю dorkов."],
                "qs-chips": ["Chips viser dine valg: søgemaskiner i kategorifarver, parametre i grønt – hover på en chip for at se den.", "Chips show your choices: engines in category colours, parameters in green – hover a chip to see it.", "Chips zeigen deine Auswahl: Suchmaschinen in Kategoriefarben, Parameter in Grün – fahre über einen Chip.", "Los chips muestran tus elecciones: buscadores en colores de categoría, parámetros en verde – pasa sobre un chip.", "Chips 显示你的选择:搜索引擎按类别着色,参数为绿色——悬停即可查看。", "Чипы показывают ваш выбор: поисковики в цветах категорий, параметры зелёным – наведите на чип."],
                "eng-xtweets": ["Alle tweets fra en X-bruger – skriv brugernavnet uden @ (from:-søgning).", "All tweets from an X user – type the username without @ (from: search).", "Alle Tweets eines X-Nutzers – Benutzername ohne @ eingeben (from:-Suche).", "Todos los tuits de un usuario de X – escribe el usuario sin @ (búsqueda from:).", "查询某 X 用户的全部推文——输入不带 @ 的用户名（from: 搜索）。", "Все твиты пользователя X — введите имя без @ (поиск from:)."],
                "eng-xmedia": ["Kun tweets med billeder/video fra en X-bruger (from: + filter:media).", "Only tweets with photos/video from an X user (from: + filter:media).", "Nur Tweets mit Bildern/Video von einem X-Nutzer (from: + filter:media).", "Solo tuits con fotos/vídeo de un usuario de X (from: + filter:media).", "仅显示某 X 用户带图片/视频的推文（from: + filter:media）。", "Только твиты с фото/видео от пользователя X (from: + filter:media)."],
                "eng-igtagged": ["Billeder hvor Instagram-brugeren er tagget af andre (kræver ofte login).", "Photos where the Instagram user is tagged by others (often requires login).", "Bilder, in denen der Instagram-Nutzer von anderen markiert ist (oft Login nötig).", "Fotos en las que otros etiquetan al usuario de Instagram (a menudo requiere iniciar sesión).", "其他人在 Instagram 上标记该用户的照片（通常需要登录）。", "Фото, где пользователя Instagram отметили другие (часто нужен вход)."],
                "eng-fbposts": ["Facebook-søgning i offentlige opslag i stedet for \"top\".", "Facebook search in public posts instead of \"top\".", "Facebook-Suche in öffentlichen Beiträgen statt \"top\".", "Búsqueda de Facebook en publicaciones públicas en lugar de \"top\".", "在 Facebook 公开帖子中搜索（而非“热门”结果）。", "Поиск Facebook по публичным записям вместо «top»."],
                "eng-liposts": ["LinkedIn-søgning i opslag og indhold i stedet for personer.", "LinkedIn search in posts and content instead of people.", "LinkedIn-Suche in Beiträgen und Inhalten statt Personen.", "Búsqueda de LinkedIn en publicaciones y contenido en lugar de personas.", "在 LinkedIn 的帖子和内容中搜索（而非仅搜索人物）。", "Поиск LinkedIn по записям и контенту вместо людей."],
                "eng-redditposts": ["Alle tråde en Reddit-bruger har postet – deres indsendelseshistorik.", "All threads a Reddit user has posted – their submission history.", "Alle Threads, die ein Reddit-Nutzer gepostet hat – seine Einsende-Historie.", "Todos los hilos que publicó un usuario de Reddit – su historial de envíos.", "某 Reddit 用户发布过的全部主题——其提交历史。", "Все темы, которые публиковал пользователь Reddit — история его постов."],
                "eng-redditcomments": ["Alle kommentarer en Reddit-bruger har skrevet.", "All comments a Reddit user has written.", "Alle Kommentare, die ein Reddit-Nutzer geschrieben hat.", "Todos los comentarios que escribió un usuario de Reddit.", "某 Reddit 用户写过的全部评论。", "Все комментарии, которые написал пользователь Reddit."],
                "eng-ghrepos": ["Alle offentlige repositories for GitHub-brugeren.", "All public repositories of the GitHub user.", "Alle öffentlichen Repositories des GitHub-Nutzers.", "Todos los repositorios públicos del usuario de GitHub.", "该 GitHub 用户的全部公开仓库。", "Все публичные репозитории пользователя GitHub."],
                "eng-ghgists": ["Brugerens offentlige gists – kodestumper, scripts og noter.", "The user's public gists – code snippets, scripts and notes.", "Die öffentlichen Gists des Nutzers – Code-Schnipsel, Skripte und Notizen.", "Los gists públicos del usuario – fragmentos de código, scripts y notas.", "该用户的公开 Gist——代码片段、脚本和笔记。", "Публичные гисты пользователя — фрагменты кода, скрипты и заметки."],
                "eng-ytvideos": ["Alle videoer på en YouTube-kanal.", "All videos on a YouTube channel.", "Alle Videos eines YouTube-Kanals.", "Todos los vídeos de un canal de YouTube.", "某 YouTube 频道的全部视频。", "Все видео на YouTube-канале."],
                "eng-twitchvideos": ["Twitch-kanalens tidligere streams og uploads (VODs).", "The Twitch channel's past streams and uploads (VODs).", "Frühere Streams und Uploads des Twitch-Kanals (VODs).", "Streams y subidas anteriores del canal de Twitch (VODs).", "该 Twitch 频道过去的直播录像和上传内容（VOD）。", "Прошлые стримы и загрузки Twitch-канала (VOD)."],
                "eng-tgchannel": ["Offentlig forhåndsvisning af en Telegram-kanals indlæg (t.me/s/…).", "Public preview of a Telegram channel's posts (t.me/s/…).", "Öffentliche Vorschau der Beiträge eines Telegram-Kanals (t.me/s/…).", "Vista previa pública de las publicaciones de un canal de Telegram (t.me/s/…).", "Telegram 频道帖子的公开预览（t.me/s/…）。", "Публичный предпросмотр постов Telegram-канала (t.me/s/…)."],
                "eng-sctracks": ["Alle uploads fra en SoundCloud-bruger.", "All uploads from a SoundCloud user.", "Alle Uploads eines SoundCloud-Nutzers.", "Todas las subidas de un usuario de SoundCloud.", "某 SoundCloud 用户的全部上传作品。", "Все загрузки пользователя SoundCloud."],
                "eng-xuser": [
                    "Profil-opslag på X – skriv brugernavnet uden @ og klik.",
                    "X profile lookup – type the username without @ and click.",
                    "X-Profilabfrage – Benutzername ohne @ eingeben und klicken.",
                    "Búsqueda de perfil en X – escribe el usuario sin @ y pulsa.",
                    "X（Twitter）资料查询——输入不带 @ 的用户名。",
                    "Поиск профиля в X — введите имя без @."
                ],
                "eng-instagram": [
                    "Instagram-profil – skriv brugernavnet og klik.",
                    "Instagram profile – type the username and click.",
                    "Instagram-Profil – Benutzername eingeben und klicken.",
                    "Perfil de Instagram – escribe el usuario y pulsa.",
                    "Instagram 资料查询——输入用户名。",
                    "Профиль Instagram — введите имя пользователя."
                ],
                "eng-facebook": [
                    "Facebook-søgning efter navn eller brugernavn.",
                    "Facebook search for a name or username.",
                    "Facebook-Suche nach Name oder Benutzername.",
                    "Búsqueda en Facebook por nombre o usuario.",
                    "Facebook 搜索——按姓名或用户名查找。",
                    "Поиск в Facebook по имени или нику."
                ],
                "eng-linkedin": [
                    "LinkedIn-personsøgning – skriv navnet.",
                    "LinkedIn people search – type the name.",
                    "LinkedIn-Personensuche – Namen eingeben.",
                    "Búsqueda de personas en LinkedIn – escribe el nombre.",
                    "LinkedIn 人员搜索——输入姓名。",
                    "Поиск людей в LinkedIn — введите имя."
                ],
                "eng-reddituser": [
                    "Reddit-profil – skriv brugernavnet (uden u/).",
                    "Reddit profile – type the username (without u/).",
                    "Reddit-Profil – Benutzername (ohne u/) eingeben.",
                    "Perfil de Reddit – escribe el usuario (sin u/).",
                    "Reddit 资料查询——输入用户名（不带 u/）。",
                    "Профиль Reddit — введите ник (без u/)."
                ],
                "eng-githubuser": [
                    "GitHub-profil – skriv brugernavnet.",
                    "GitHub profile – type the username.",
                    "GitHub-Profil – Benutzername eingeben.",
                    "Perfil de GitHub – escribe el usuario.",
                    "GitHub 资料页——输入用户名。",
                    "Профиль GitHub — введите имя пользователя."
                ],
                "eng-tiktok": [
                    "TikTok-profil – skriv brugernavnet (uden @).",
                    "TikTok profile – type the username (without @).",
                    "TikTok-Profil – Benutzername (ohne @) eingeben.",
                    "Perfil de TikTok – escribe el usuario (sin @).",
                    "TikTok 资料查询——输入用户名（不带 @）。",
                    "Профиль TikTok — введите ник (без @)."
                ],
                "eng-twitch": [
                    "Twitch-kanal – skriv kanalnavnet.",
                    "Twitch channel – type the channel name.",
                    "Twitch-Kanal – Kanalnamen eingeben.",
                    "Canal de Twitch – escribe el nombre del canal.",
                    "Twitch 频道查询——输入频道名。",
                    "Канал Twitch — введите название канала."
                ],
                "eng-telegram": [
                    "Telegram-profil – skriv brugernavnet eller kanalen (t.me/…).",
                    "Telegram profile – type the username or channel (t.me/…).",
                    "Telegram-Profil – Benutzername oder Kanal eingeben (t.me/…).",
                    "Perfil de Telegram – escribe el usuario o canal (t.me/…).",
                    "Telegram 资料查询——输入用户名或频道（t.me/…）。",
                    "Профиль Telegram — введите ник или канал (t.me/…)."
                ],
                "eng-steam": [
                    "Steam-profil – skriv vanity-navnet eller SteamID.",
                    "Steam profile – type the vanity name or SteamID.",
                    "Steam-Profil – Vanity-Namen oder SteamID eingeben.",
                    "Perfil de Steam – escribe el nombre vanity o SteamID.",
                    "Steam 资料查询——输入 vanity 名或 SteamID。",
                    "Профиль Steam — введите vanity-имя или SteamID."
                ],
                "eng-youtubeuser": [
                    "YouTube-kanal – skriv håndtaget (uden @).",
                    "YouTube channel – type the handle (without @).",
                    "YouTube-Kanal – Handle (ohne @) eingeben.",
                    "Canal de YouTube – escribe el identificador (sin @).",
                    "YouTube 频道查询——输入手柄（不带 @）。",
                    "Канал YouTube — введите хэндл (без @)."
                ],
                "eng-soundcloud": [
                    "SoundCloud-profil – skriv brugernavnet.",
                    "SoundCloud profile – type the username.",
                    "SoundCloud-Profil – Benutzername eingeben.",
                    "Perfil de SoundCloud – escribe el usuario.",
                    "SoundCloud 资料查询——输入用户名。",
                    "Профиль SoundCloud — введите ник."
                ],

                "eng-ahmia": [
                    "Ahmia – Tor-projects officielle søgemaskine for .onion-sider via clearnet. Virker i alle browsere – ingen Tor krævet.",
                    "Ahmia – the Tor Project’s official search engine for .onion sites via clearnet. Works in any browser – no Tor required.",
                    "Ahmia – die offizielle Suchmaschine des Tor-Projekts für .onion-Seiten über das Clearnet. Funktioniert in jedem Browser – ohne Tor.",
                    "Ahmia – el buscador oficial del Proyecto Tor para sitios .onion a través de clearnet. Funciona en cualquier navegador – sin Tor.",
                    "Ahmia——Tor 项目官方的 .onion 站点搜索引擎，走明网通道。任何浏览器均可使用——无需 Tor。",
                    "Ahmia — официальная поисковая система Tor Project для .onion-сайтов через клирнет. Работает в любом браузере — Tor не нужен."
                ],
                "eng-ahmiaonion": [
                    "Ahmias officielle .onion-adresse – kræver Tor Browser. Samme filtrerede index, men anonymiseret gennem Tor-netværket.",
                    "Ahmia’s official .onion address – requires Tor Browser. Same filtered index, but anonymised through the Tor network.",
                    "Ahmias offizielle .onion-Adresse – erfordert Tor Browser. Gleicher gefilterter Index, aber anonymisiert über das Tor-Netzwerk.",
                    "Dirección .onion oficial de Ahmia – requiere Tor Browser. Mismo índice filtrado, pero anonimizado a través de la red Tor.",
                    "Ahmia 官方 .onion 地址——需要 Tor 浏览器。同样的过滤索引，但通过 Tor 网络匿名访问。",
                    "Официальный .onion-адрес Ahmia — нужен Tor Browser. Тот же фильтрованный индекс, но анонимно через сеть Tor."
                ],
                "eng-onionsearchengine": [
                    "Onion Search Engine – clearnet-søgning i onion-sider. Åbner forsiden – søg derfra.",
                    "Onion Search Engine – clearnet search for onion sites. Opens the homepage – search from there.",
                    "Onion Search Engine – Clearnet-Suche nach Onion-Seiten. Öffnet die Startseite – suchen Sie von dort.",
                    "Onion Search Engine – búsqueda en clearnet de sitios onion. Abre la página principal – busque desde allí.",
                    "Onion Search Engine——在明网上搜索 onion 站点。打开首页——请在站内搜索。",
                    "Onion Search Engine — поиск onion-сайтов через клирнет. Открывает главную страницу — ищите оттуда."
                ],
                "eng-hiddenwiki": [
                    "The Hidden Wiki – kurateret darknet-directory med onion-links. Åbner forsiden.",
                    "The Hidden Wiki – curated darknet directory of onion links. Opens the homepage.",
                    "The Hidden Wiki – kuratiertes Darknet-Verzeichnis mit Onion-Links. Öffnet die Startseite.",
                    "The Hidden Wiki – directorio darknet curado con enlaces onion. Abre la página principal.",
                    "The Hidden Wiki——精选的暗网 onion 链接目录。打开首页。",
                    "The Hidden Wiki — курируемый даркнет-каталог с onion-ссылками. Открывает главную страницу."
                ],
                "eng-torproject": [
                    "Download Tor Browser fra Tor Project – kræves for at åbne .onion-adresser fra appen.",
                    "Download Tor Browser from the Tor Project – required to open .onion addresses from the app.",
                    "Laden Sie den Tor Browser vom Tor Project herunter – erforderlich, um .onion-Adressen aus der App zu öffnen.",
                    "Descarga Tor Browser del Proyecto Tor – necesario para abrir direcciones .onion desde la app.",
                    "从 Tor 项目下载 Tor 浏览器——在应用中打开 .onion 地址所必需。",
                    "Скачайте Tor Browser с сайта Tor Project — нужен для открытия .onion-адресов из приложения."
                ],

                "eng-startpage": [
                    "Googles resultater uden sporing – understøtter dork-syntaks som site:, filetype: m.m.",
                    "Google results without tracking – supports dork syntax like site:, filetype: and more.",
                    "Google-Ergebnisse ohne Tracking – unterstützt Dork-Syntax wie site:, filetype: und mehr.",
                    "Resultados de Google sin rastreo – admite sintaxis dork como site:, filetype: y más.",
                    "无追踪的 Google 结果——支持 site:、filetype: 等 dork 语法。",
                    "Результаты Google без отслеживания — поддерживает dork-синтаксис (site:, filetype:)."
                ],
                "eng-archivetoday": [
                    "Snapshot-arkiv af hjemmesider – ofte med versioner som Wayback mangler.",
                    "Snapshot archive of websites – often with versions Wayback does not have.",
                    "Snapshot-Archiv von Websites – oft mit Versionen, die Wayback nicht hat.",
                    "Archivo de instantáneas de webs – a menudo con versiones que Wayback no tiene.",
                    "网页快照存档——常有 Wayback 缺失的版本。",
                    "Архив снимков сайтов — часто есть версии, которых нет в Wayback."
                ],
                "eng-hibp": [
                    "Tjek om en e-mail/bruger er ramt af kendte datalæk – angiv e-mail som søgeord.",
                    "Check if an email/username appears in known data breaches – enter the email as keyword.",
                    "Prüft, ob eine E-Mail/ein Benutzer von bekannten Datenlecks betroffen ist – E-Mail als Suchwort eingeben.",
                    "Comprueba si un correo/usuario aparece en filtraciones conocidas – introduce el correo como palabra clave.",
                    "检查电邮/用户名是否出现在已知泄露中——将电邮作为搜索词。",
                    "Проверьте, есть ли e-mail/логин в известных утечках — введите e-mail как запрос."
                ],
                "eng-leakcheck": [
                    "Betalt søgning i lækkede credentials pr. e-mail/brugernavn (gratis grundtjek).",
                    "Paid search of leaked credentials by email/username (free basic check).",
                    "Bezahlte Suche nach geleakten Zugangsdaten per E-Mail/Benutzername (kostenloser Basis-Check).",
                    "Búsqueda de credenciales filtradas por correo/usuario (comprobación básica gratuita).",
                    "按电邮/用户名搜索泄露凭据（免费基础查询）。",
                    "Поиск утечших данных доступа по e-mail/логину (бесплатная базовая проверка)."
                ],
                "eng-xsearch": [
                    "Avanceret søgning på X/Twitter – prøv operatorer som from:, to: og ord.",
                    "Advanced search on X/Twitter – try operators like from:, to: and keywords.",
                    "Erweiterte Suche auf X/Twitter – testen Sie Operatoren wie from:, to: und Schlüsselwörter.",
                    "Búsqueda avanzada en X/Twitter – prueba operadores como from:, to: y palabras clave.",
                    "X/Twitter 高级搜索——可用 from:、to: 等运算符。",
                    "Расширенный поиск в X/Twitter — операторы from:, to: и ключевые слова."
                ],
                "eng-quake": [
                    "Kinesisk cyberspace-søgning (360) – stærk dækning i Asien-stillehavsområdet.",
                    "Chinese cyberspace search (360) – strong coverage in the Asia-Pacific region.",
                    "Chinesische Cyberspace-Suche (360) – starke Abdeckung im asiatisch-pazifischen Raum.",
                    "Búsqueda de ciberespacio china (360) – fuerte cobertura en Asia-Pacífico.",
                    "中国 360 网络空间搜索——亚太地区覆盖强。",
                    "Китайский поиск в киберпространстве (360) — сильное покрытие АТОР."
                ],
                "eng-sourcegraph": [
                    "Kodesøgning på tværs af millioner af repositories – bredere end grep.app.",
                    "Code search across millions of repositories – broader than grep.app.",
                    "Codesuche über Millionen Repositories – breiter als grep.app.",
                    "Búsqueda de código en millones de repositorios – más amplia que grep.app.",
                    "跨百万代码库的代码搜索——范围比 grep.app 更广。",
                    "Поиск по коду в миллионах репозиториев — шире, чем grep.app."
                ],
                "eng-viewdns": [
                    "Gratis DNS-værktøjer: reverse WHOIS, subdomæner, historik m.m.",
                    "Free DNS toolkit: reverse WHOIS, subdomains, history and more.",
                    "Kostenlose DNS-Tools: Reverse-WHOIS, Subdomains, Verlauf und mehr.",
                    "Herramientas DNS gratuitas: WHOIS inverso, subdominios, historial y más.",
                    "免费 DNS 工具：反向 WHOIS、子域、历史记录等。",
                    "Бесплатные DNS-инструменты: обратный WHOIS, субдомены, история."
                ],
                "eng-socialsearcher": [
                    "Realtidssøgning på tværs af sociale medier (Facebook, YouTube m.fl.).",
                    "Real-time search across social media (Facebook, YouTube and more).",
                    "Echtzeitsuche in sozialen Medien (Facebook, YouTube und mehr).",
                    "Búsqueda en tiempo real en redes sociales (Facebook, YouTube y más).",
                    "跨社交媒体（Facebook、YouTube 等）实时搜索。",
                    "Поиск в реальном времени по соцсетям (Facebook, YouTube)."
                ],
                "eng-truecaller": [
                    "Navne-opslag paa telefonnumre - angiv nummeret uden + (fx 45 20 12 34 56) som soegeord.",
                    "Name lookup for phone numbers - enter the number without + (e.g. 45 20 12 34 56) as query.",
                    "Namenssuche fuer Telefonnummern - Nummer ohne + eingeben (z.B. 45 20 12 34 56).",
                    "Busqueda de nombres por numero de telefono - introduce el numero sin + (ej. 45 20 12 34 56).",
                    "电话号码姓名查询 - 输入号码时不要加 +（例如 45 20 12 34 56）。",
                    "Поиск имён по номерам телефонов - вводите номер без + (например, 45 20 12 34 56).",
                ],
                "eng-marginalia": [
                    "Uafhængig small-web-søgemaskine – finder sider som Google begrave.",
                    "Independent small-web search engine – finds pages Google buries.",
                    "Unabhängige Small-Web-Suchmaschine – findet Seiten, die Google begräbt.",
                    "Buscador independiente del small web – encuentra páginas que Google sepulta.",
                    "独立小众网搜索引擎——找到被 Google 深埋的页面。",
                    "Независимый поиск по «малому вебу» — находит то, что Google забывает."
                ],
                "eng-gdelt": [
                    "Globalt nyheds- og event-arkiv – find hændelser og mediedækning via GDELT.",
                    "Global news and event archive – find incidents and media coverage via GDELT.",
                    "Globales Nachrichten- und Ereignisarchiv – Ereignisse und Medienberichte über GDELT.",
                    "Archivo global de noticias y eventos – encuentra incidentes y cobertura mediática vía GDELT.",
                    "全球新闻与事件档案——通过 GDELT 查找事件和媒体报道。",
                    "Глобальный архив новостей и событий — находите инциденты и освещение в СМИ через GDELT."
                ],
                "eng-arxiv": [
                    "Forskningsartikler og preprints inden for fysik, matematik, datalogi og mere.",
                    "Research papers and preprints in physics, maths, computer science and more.",
                    "Forschungsarbeiten und Preprints aus Physik, Mathematik, Informatik und mehr.",
                    "Artículos y preprints de física, matemáticas, informática y más.",
                    "物理、数学、计算机科学等领域的论文与预印本。",
                    "Статьи и препринты по физике, математике, информатике и другим наукам."
                ],
                "eng-semanticscholar": [
                    "Akademisk søgning med citationer og sammenhænge på tværs af millioner af artikler.",
                    "Academic search with citations and connections across millions of papers.",
                    "Akademische Suche mit Zitationen und Verknüpfungen über Millionen von Arbeiten.",
                    "Búsqueda académica con citas y conexiones entre millones de artículos.",
                    "跨数百万论文的学术搜索，含引用与关联。",
                    "Академический поиск с цитированиями и связями между миллионами работ."
                ],
                "eng-openalex": [
                    "Åbent indeks over forskere, institutioner og publikationer – god til at kortlægge et felt.",
                    "Open index of researchers, institutions and publications – good for mapping a field.",
                    "Offener Index von Forschern, Institutionen und Publikationen – gut zum Kartieren eines Feldes.",
                    "Índice abierto de investigadores, instituciones y publicaciones – útil para mapear un campo.",
                    "研究者、机构与出版物的开放索引——适合梳理一个领域。",
                    "Открытый индекс исследователей, организаций и публикаций — удобно для обзора области."
                ],
                "eng-pubmed": [
                    "Biomedicinske artikler fra PubMed med forfattere, tidsskrifter og kliniske studier.",
                    "Biomedical papers from PubMed with authors, journals and clinical trials.",
                    "Biomedizinische Arbeiten aus PubMed mit Autoren, Zeitschriften und Studien.",
                    "Artículos biomédicos de PubMed con autores, revistas y ensayos clínicos.",
                    "PubMed 生物医学论文，含作者、期刊与临床试验。",
                    "Биомедицинские статьи PubMed с авторами, журналами и клиническими исследованиями."
                ],
                "eng-tumblr": [
                    "Blogindlæg og medier på Tumblr – find brugernavne og emner.",
                    "Tumblr blog posts and media – find usernames and topics.",
                    "Tumblr-Blogposts und Medien – Benutzernamen und Themen finden.",
                    "Entradas y medios de Tumblr – encuentra usuarios y temas.",
                    "Tumblr 博客与媒体——查找用户名和话题。",
                    "Посты и медиа Tumblr — поиск имён пользователей и тем."
                ],
                "eng-flickr": [
                    "Offentlige billeder på Flickr med metadata, tags og geolokation.",
                    "Public Flickr photos with metadata, tags and geolocation.",
                    "Öffentliche Flickr-Fotos mit Metadaten, Tags und Geolokation.",
                    "Fotos públicas de Flickr con metadatos, etiquetas y geolocalización.",
                    "Flickr 公开照片，含元数据、标签和地理位置。",
                    "Публичные фото Flickr с метаданными, тегами и геолокацией."
                ],
                "eng-vimeo": [
                    "Videoer og profiler på Vimeo – søg efter uploadere og emner.",
                    "Videos and profiles on Vimeo – search uploaders and topics.",
                    "Videos und Profile auf Vimeo – Uploader und Themen suchen.",
                    "Vídeos y perfiles en Vimeo – busca subidores y temas.",
                    "Vimeo 视频与个人资料——搜索上传者和主题。",
                    "Видео и профили Vimeo — поиск авторов и тем."
                ],
                "eng-substack": [
                    "Nyhedsbreve og forfattere på Substack – find publikationer og indlæg.",
                    "Newsletters and writers on Substack – find publications and posts.",
                    "Newsletter und Autoren auf Substack – Publikationen und Beiträge finden.",
                    "Newsletters y autores en Substack – encuentra publicaciones y entradas.",
                    "Substack 上的 Newsletter 与作者——查找出版物和文章。",
                    "Рассылки и авторы Substack — поиск публикаций и постов."
                ],
                "eng-medium": [
                    "Blogindlæg og forfattere på Medium – god til tekniske og analytiske emner.",
                    "Blog posts and writers on Medium – good for technical and analytical topics.",
                    "Blogbeiträge und Autoren auf Medium – gut für technische und analytische Themen.",
                    "Entradas y autores en Medium – útil para temas técnicos y analíticos.",
                    "Medium 博客与作者——适合技术与分析话题。",
                    "Посты и авторы Medium — хорошо для технических и аналитических тем."
                ],
                "eng-quora": [
                    "Spørgsmål og svar på Quora – find diskussioner om personer, virksomheder og emner.",
                    "Questions and answers on Quora – find discussions about people, companies and topics.",
                    "Fragen und Antworten auf Quora – Diskussionen zu Personen, Firmen und Themen.",
                    "Preguntas y respuestas en Quora – encuentra debates sobre personas, empresas y temas.",
                    "Quora 问答——查找关于人物、公司和话题的讨论。",
                    "Вопросы и ответы Quora — обсуждения людей, компаний и тем."
                ],
                "eng-hackernews": [
                    "Hacker News via Algolia – søg i kommentarer og historik for tekniske emner.",
                    "Hacker News via Algolia – search comments and history for technical topics.",
                    "Hacker News über Algolia – Kommentare und Verlauf zu technischen Themen.",
                    "Hacker News vía Algolia – busca comentarios e historial sobre temas técnicos.",
                    "通过 Algolia 搜索 Hacker News 的评论与历史。",
                    "Hacker News через Algolia — поиск по комментариям и истории."
                ],
                "eng-companieshouse": [
                    "Det britiske selskabsregister – direktører, regnskaber og registrerede adresser.",
                    "The UK company register – directors, filings and registered addresses.",
                    "Britische Firmenregister – Direktoren, Jahresabschlüsse und Adressen.",
                    "Registro de sociedades británico – directores, cuentas y domicilios.",
                    "英国公司注册库——董事、申报文件与注册地址。",
                    "Британский реестр компаний — директора, отчётность и адреса."
                ],
                "eng-gleif": [
                    "GLEIF LEI-register – juridiske enheder, ejerskab og adresse på tværs af lande.",
                    "GLEIF LEI register – legal entities, ownership and addresses across countries.",
                    "GLEIF-LEI-Register – juristische Personen, Eigentum und Adressen länderübergreifend.",
                    "Registro LEI de GLEIF – entidades legales, propiedad y direcciones entre países.",
                    "GLEIF LEI 注册库——跨国的法人实体、所有权与地址。",
                    "Реестр LEI GLEIF — юридические лица, собственность и адреса по странам."
                ],
                "eng-opensecrets": [
                    "Penge i amerikansk politik – donorere, lobbyisme og kongresmedlemmers finansiering.",
                    "Money in US politics – donors, lobbying and members' funding.",
                    "Geld in der US-Politik – Spender, Lobbyismus und Finanzierung.",
                    "Dinero en la política estadounidense – donantes, cabildeo y financiación.",
                    "美国政治资金——捐赠者、游说与议员资金。",
                    "Деньги в политике США — доноры, лобби и финансирование."
                ],
                "eng-snusbase": [
                    "Breach-søgetjeneste (kræver konto) – slå e-mail, brugernavn og domæne op i læk.",
                    "Breach search service (account required) – look up email, username and domain leaks.",
                    "Breach-Suche (Konto nötig) – E-Mail, Benutzername und Domain in Leaks suchen.",
                    "Servicio de búsqueda de filtraciones (requiere cuenta) – busca correo, usuario y dominio.",
                    "数据泄露搜索服务（需账号）——查询邮箱、用户名和域名。",
                    "Поиск по утечкам (нужен аккаунт) — email, логин и домен."
                ],
                "eng-hybridanalysis": [
                    "Sandbox-analyser af malware – filhash, netværksindikatorer og rapporter.",
                    "Sandbox malware analysis – file hashes, network indicators and reports.",
                    "Sandbox-Malware-Analyse – Dateihashes, Netzwerkindikatoren und Berichte.",
                    "Análisis de malware en sandbox – hashes, indicadores de red e informes.",
                    "恶意软件沙箱分析——文件哈希、网络指标与报告。",
                    "Песочница для анализа вредоносов — хэши, сетевые индикаторы и отчёты."
                ],
                "eng-anyrun": [
                    "Interaktive malware-sandboxes og offentlige analyser – kræver konto til fuld adgang.",
                    "Interactive malware sandboxes and public analyses – account required for full access.",
                    "Interaktive Malware-Sandboxes und öffentliche Analysen – Vollzugriff nur mit Konto.",
                    "Sandboxes interactivos de malware y análisis públicos – se requiere cuenta para acceso completo.",
                    "交互式恶意软件沙箱与公开分析——完整访问需账号。",
                    "Интерактивные песочницы и публичные анализы — полный доступ по аккаунту."
                ],
                "eng-mxtoolbox": [
                    "DNS-, MX-, SPF- og blacklist-checks for et domæne – hurtig teknisk diagnosticering.",
                    "DNS, MX, SPF and blacklist checks for a domain – quick technical diagnostics.",
                    "DNS-, MX-, SPF- und Blacklist-Checks für eine Domain – schnelle Diagnose.",
                    "Comprobaciones DNS, MX, SPF y listas negras de un dominio – diagnóstico rápido.",
                    "域名的 DNS、MX、SPF 与黑名单检查——快速技术诊断。",
                    "Проверка DNS, MX, SPF и чёрных списков домена — быстрая диагностика."
                ],
                "eng-commoncrawl": [
                    "Common Crawl-indekset – find historiske kopier af en URL i åbne webarkiver.",
                    "The Common Crawl index – find historical copies of a URL in open web archives.",
                    "Common-Crawl-Index – historische Kopien einer URL in offenen Webarchiven.",
                    "Índice de Common Crawl – copias históricas de una URL en archivos abiertos.",
                    "Common Crawl 索引——在开放网页存档中查找 URL 的历史副本。",
                    "Индекс Common Crawl — исторические копии URL в открытых архивах."
                ],
                "eng-etherscan": [
                    "Ethereum-blokudforsker – adresser, transaktioner og kontraktinteraktioner.",
                    "Ethereum block explorer – addresses, transactions and contract interactions.",
                    "Ethereum-Block-Explorer – Adressen, Transaktionen und Vertragsinteraktionen.",
                    "Explorador de bloques Ethereum – direcciones, transacciones y contratos.",
                    "以太坊区块浏览器——地址、交易与合约交互。",
                    "Обозреватель Ethereum — адреса, транзакции и контракты."
                ],
                "eng-equasis": [
                    "Skibsregister med rederi, ejer, IMO-nummer og inspektionshistorik (kræver konto).",
                    "Ship register with operator, owner, IMO number and inspection history (account required).",
                    "Schiffsregister mit Reederei, Eigentümer, IMO-Nummer und Inspektionen (Konto nötig).",
                    "Registro de buques con operador, propietario, número IMO e inspecciones (requiere cuenta).",
                    "船舶登记——运营方、船东、IMO 号与检查记录（需账号）。",
                    "Реестр судов — оператор, владелец, номер IMO и проверки (нужен аккаунт)."
                ],
                "eng-kagi": [
                    "Betalt, annoncefri søgemaskine med egne indeks og kraftige operatorer.",
                    "Paid, ad-free search engine with its own index and powerful operators.",
                    "Bezahlte, werbefreie Suchmaschine mit eigenem Index und starken Operatoren.",
                    "Buscador de pago sin anuncios con índice propio y operadores potentes.",
                    "付费无广告搜索引擎，拥有自有索引和强大运算符。",
                    "Платный поиск без рекламы с собственным индексом и операторами."
                ],
                "eng-youcom": [
                    "AI-assisteret søgning og research – kombinerer webkilder i et svar.",
                    "AI-assisted search and research – combines web sources into an answer.",
                    "KI-gestützte Suche und Recherche – kombiniert Webquellen zu einer Antwort.",
                    "Búsqueda e investigación asistidas por IA – combina fuentes web en una respuesta.",
                    "AI 辅助搜索与研究——将网络来源整合为答案。",
                    "ИИ-поиск и исследование — объединяет веб-источники в ответ."
                ],
                "eng-swisscows": [
                    "Schweizisk privatlivssøgemaskine – ingen sporing eller søgehistorik.",
                    "Swiss privacy search engine – no tracking or search history.",
                    "Schweizer Datenschutz-Suchmaschine – kein Tracking, keine Historie.",
                    "Buscador suizo centrado en privacidad – sin rastreo ni historial.",
                    "瑞士隐私搜索引擎——无追踪、无搜索历史。",
                    "Швейцарский приватный поисковик — без отслеживания и истории."
                ],
                "eng-torch": [
                    "Stor ufiltreret Tor-søgemaskine – åbnes i Tor Browser via .onion.",
                    "Large unfiltered Tor search engine – open in Tor Browser via .onion.",
                    "Große ungefilterte Tor-Suchmaschine – im Tor Browser über .onion öffnen.",
                    "Gran buscador Tor sin filtros – ábrelo en Tor Browser vía .onion.",
                    "大型未过滤 Tor 搜索引擎——通过 .onion 在 Tor Browser 中打开。",
                    "Большой Tor-поисковик без фильтров — открывайте в Tor Browser через .onion."
                ],
                "eng-mojeek": [
                    "Uafhængig søgemaskine med egen crawler – ingen sporing.",
                    "Independent engine with its own crawler – no tracking.",
                    "Unabhängige Suchmaschine mit eigenem Crawler – kein Tracking.",
                    "Buscador independiente con su propio crawler – sin rastreo.",
                    "拥有独立爬虫的搜索引擎——无追踪。",
                    "Независимый поисковик с собственным краулером — без отслеживания."
                ],
                "eng-brave": [
                    "Privat søgemaskine med egen index – ingen profilering.",
                    "Private engine with its own index – no profiling.",
                    "Private Suchmaschine mit eigenem Index – keine Profilierung.",
                    "Buscador privado con su propio índice – sin perfiles.",
                    "拥有独立索引的隐私搜索引擎——无画像。",
                    "Приватный поисковик со своим индексом — без профилирования."
                ],
                "eng-ecosia": [
                    "Grøn søgemaskine – annoncenen plante træer.",
                    "Green search engine – its ads plant trees.",
                    "Grüne Suchmaschine – ihre Werbung pflanzt Bäume.",
                    "Buscador verde – sus anuncios plantan árboles.",
                    "环保搜索引擎——广告收入用于植树。",
                    "«Зелёный» поисковик — реклама сажает деревья."
                ],
                "eng-qwant": [
                    "EU-baseret privacy-søgemaskine (Frankrig) – ingen sporing.",
                    "EU-based privacy engine (France) – no tracking.",
                    "EU-basierte Privacy-Suchmaschine (Frankreich) – kein Tracking.",
                    "Buscador privado de la UE (Francia) – sin rastreo.",
                    "欧盟隐私搜索引擎（法国）——无追踪。",
                    "Европейский приватный поисковик (Франция) — без отслеживания."
                ],
                "eng-metager": [
                    "Tysk meta-søgemaskine – søger flere indekser anonymt. Kræver en betalt MetaGer-nøgle (tokens) – gratis adgang findes ikke.",
                    "German meta engine – queries several indexes anonymously. Requires a paid MetaGer key (tokens) – no free access.",
                    "Deutsche Meta-Suchmaschine – fragt mehrere Indizes anonym ab. Benötigt einen kostenpflichtigen MetaGer-Schlüssel (Tokens) – kein kostenloser Zugang.",
                    "Metabuscador alemán – consulta varios índices de forma anónima. Requiere una clave de MetaGer de pago (tokens) – sin acceso gratuito.",
                    "德国元搜索引擎——匿名查询多个索引。需要付费的 MetaGer 密钥（代币）——无免费访问。",
                    "Немецкий метапоисковик — анонимно опрашивает несколько индексов. Нужен платный ключ MetaGer (токены) — бесплатного доступа нет."
                ],
                "eng-searxng": [
                    "Åben aggregator – samler mange søgemaskiner uden sporing.",
                    "Open-source aggregator – combines many engines without tracking.",
                    "Open-Source-Aggregator – vereint viele Suchmaschinen ohne Tracking.",
                    "Agregador de código abierto – combina buscadores sin rastreo.",
                    "开源聚合器——无追踪地整合多个搜索引擎。",
                    "Открытый агрегатор — объединяет много поисковиков без отслеживания."
                ],
                "eng-ask": [
                    "Google Scholar - videnskabelige artikler, afhandlinger og kilder.",
                    "Google Scholar - scientific articles, theses and sources.",
                    "Google Scholar - wissenschaftliche Artikel, Arbeiten und Quellen.",
                    "Google Scholar - articulos cientificos, tesis y fuentes.",
                    "Google Scholar - 学术文章、论文和来源。",
                    "Google Scholar - научные статьи, диссертации и источники.",
                ],
                "eng-yahoo": [
                    "Klassisk søgemaskine – understøtter Google-lignende operatorer.",
                    "Classic engine – supports Google-style operators.",
                    "Klassische Suchmaschine – unterstützt Google-ähnliche Operatoren.",
                    "Buscador clásico – admite operadores estilo Google.",
                    "经典搜索引擎——支持类似 Google 的运算符。",
                    "Классический поисковик — поддерживает операторы в стиле Google."
                ],
                "eng-yahoojp": [
                    "Japansk søgemaskine – god til .jp-domæner og japansk indhold.",
                    "Japanese engine – strong for .jp domains and Japanese content.",
                    "Japanische Suchmaschine – stark bei .jp-Domänen und japanischen Inhalten.",
                    "Buscador japonés – fuerte en dominios .jp y contenido japonés.",
                    "日本搜索引擎——适合 .jp 域名和日文内容。",
                    "Японский поисковик — силён в .jp-доменах и японском контенте."
                ],
                "eng-seznam": [
                    "Tjekkisk søgemaskine – god til .cz-domæner og lokalt indhold.",
                    "Czech engine – good for .cz domains and local content.",
                    "Tschechische Suchmaschine – gut für .cz-Domänen und lokale Inhalte.",
                    "Buscador checo – bueno para dominios .cz y contenido local.",
                    "捷克搜索引擎——适合 .cz 域名和本地内容。",
                    "Чешский поисковик — хорош для .cz-доменов и локального контента."
                ],
                "eng-naver": [
                    "Koreansk søgemaskine – god til .kr-domæner og koreansk indhold.",
                    "Korean engine – good for .kr domains and Korean content.",
                    "Koreanische Suchmaschine – gut für .kr-Domänen und koreanische Inhalte.",
                    "Buscador coreano – bueno para dominios .kr y contenido coreano.",
                    "韩国搜索引擎——适合 .kr 域名和韩文内容。",
                    "Корейский поисковик — хорош для .kr-доменов и корейского контента."
                ],
                "eng-gitlab": [
                    "Kodesøgning i GitLab-repositories – en åben kilde ved siden af GitHub.",
                    "Code search across GitLab repos – an open source alongside GitHub.",
                    "Codesuche in GitLab-Repos – offene Quelle neben GitHub.",
                    "Búsqueda de código en repos GitLab – fuente abierta junto a GitHub.",
                    "在 GitLab 仓库中搜索代码——GitHub 之外的开放来源。",
                    "Поиск кода в репозиториях GitLab — открытый источник рядом с GitHub."
                ],
                "eng-searchcode": [
                    "Kildekodesøgning på tværs af 75+ milliarder kodelinjer.",
                    "Source-code search across 75+ billion lines of code.",
                    "Quelltextsuche über 75+ Milliarden Codezeilen.",
                    "Búsqueda de código fuente en más de 75 mil millones de líneas.",
                    "跨 750 亿行代码的源码搜索。",
                    "Поиск по исходникам — более 75 млрд строк кода."
                ],
                "eng-ripestat": [
                    "RIPEs netværksdata: IP, ASN, prefix og routing – gratis uden nøgle.",
                    "RIPE network data: IP, ASN, prefix and routing – free, no key.",
                    "RIPE-Netzwerkdaten: IP, ASN, Präfix und Routing – gratis ohne Schlüssel.",
                    "Datos de red de RIPE: IP, ASN, prefijo y enrutamiento – gratis sin clave.",
                    "RIPE 网络数据：IP、ASN、前缀和路由——免密钥。",
                    "Сетевые данные RIPE: IP, ASN, префиксы и маршрутизация — бесплатно, без ключа."
                ],
                "eng-ipinfo": [
                    "IP- og domæne-opslag med placering, ASN og hosting-info.",
                    "IP and domain lookups with location, ASN and hosting info.",
                    "IP- und Domain-Abfragen mit Standort, ASN und Hosting-Infos.",
                    "Consultas de IP y dominio con ubicación, ASN y datos de hosting.",
                    "IP 和域名查询：位置、ASN 和托管信息。",
                    "Запросы IP и доменов: геолокация, ASN и данные хостинга."
                ],
                "eng-securitytrails": [
                    "Historisk DNS og subdomæner – kræver gratis konto for detaljer.",
                    "Historical DNS and subdomains – free account needed for details.",
                    "Historisches DNS und Subdomänen – gratis Konto für Details nötig.",
                    "DNS histórico y subdominios – requiere cuenta gratis para detalles.",
                    "历史 DNS 和子域名——详情需免费账户。",
                    "Исторический DNS и поддомены — для деталей нужен бесплатный аккаунт."
                ],
                "eng-tineye": [
                    "Klassisk reverse image-søgning – indsæt billede-URL og find forekomster.",
                    "Classic reverse image search – paste an image URL and find occurrences.",
                    "Klassische Rückwärtssuche – Bild-URL einfügen und Vorkommen finden.",
                    "Búsqueda inversa clásica – pega una URL de imagen y encuentra apariciones.",
                    "经典反向图片搜索——粘贴图片 URL 查找出处。",
                    "Классический обратный поиск — вставьте URL картинки и найдите совпадения."
                ],
                "eng-googlelens": [
                    "Googles billedgenkendelse: objekter, tekst, steder og lignende billeder.",
                    "Google visual search: objects, text, places and similar images.",
                    "Googles Bildsuche: Objekte, Text, Orte und ähnliche Bilder.",
                    "Búsqueda visual de Google: objetos, texto, lugares e imágenes similares.",
                    "Google 视觉搜索：物体、文字、地点与相似图片。",
                    "Визуальный поиск Google: объекты, текст, места и похожие изображения."
                ],
                "eng-yandeximg": [
                    "Yandex er ofte stærkere end Google til reverse image – især ansigter.",
                    "Yandex often beats Google at reverse image search – especially faces.",
                    "Yandex schlägt Google oft bei der Rückwärtssuche – besonders Gesichter.",
                    "Yandex suele superar a Google en búsqueda inversa – sobre todo rostros.",
                    "Yandex 的反向图片搜索常胜过 Google——尤其是人脸。",
                    "Яндекс часто лучше Google в обратном поиске — особенно по лицам."
                ],
                "eng-bingvisual": [
                    "Bing billedsøgning med visuelle filtre og relaterede billeder.",
                    "Bing image search with visual filters and related images.",
                    "Bing-Bildersuche mit visuellen Filtern und verwandten Bildern.",
                    "Búsqueda de imágenes de Bing con filtros visuales e imágenes relacionadas.",
                    "Bing 图片搜索，带视觉过滤与相关图片。",
                    "Поиск картинок Bing с визуальными фильтрами и похожими изображениями."
                ],
                "eng-baiduimg": [
                    "Baidu billedsøgning – dækker kinesiske kilder, Google ikke finder.",
                    "Baidu image search – covers Chinese sources Google cannot reach.",
                    "Baidu-Bildersuche – deckt chinesische Quellen ab, die Google nicht findet.",
                    "Búsqueda de imágenes de Baidu – cubre fuentes chinas que Google no alcanza.",
                    "百度图片搜索——覆盖 Google 找不到的中文来源。",
                    "Поиск картинок Baidu — покрывает китайские источники, недоступные Google."
                ],
                "eng-imgops": [
                    "Meta-værktøj: sender en billede-URL til flere reverse image-tjenester på én gang.",
                    "Meta tool: sends an image URL to multiple reverse image services at once.",
                    "Meta-Tool: sendet eine Bild-URL an mehrere Rückwärtsdienste gleichzeitig.",
                    "Herramienta meta: envía una URL de imagen a varios servicios inversos a la vez.",
                    "元工具：把图片 URL 同时发给多个反向图搜服务。",
                    "Мета-инструмент: отправляет URL картинки сразу в несколько обратных сервисов."
                ],
                "eng-karmadecay": [
                    "Google-billedsoegning begrænset til Reddit (site:reddit.com) - find billeder og opslag. Erstatning for KarmaDecay (nede).",
                    "Google image search restricted to Reddit (site:reddit.com) - find images and posts. Replacement for the defunct KarmaDecay.",
                    "Google-Bildersuche eingeschraenkt auf Reddit (site:reddit.com) - Bilder und Beitraege finden. Ersatz fuer das eingestellte KarmaDecay.",
                    "Busqueda de imagenes de Google limitada a Reddit (site:reddit.com) - imagenes y publicaciones. Sustituye al cerrado KarmaDecay.",
                    "Google 图片搜索限定 Reddit（site:reddit.com）- 查找图片和帖子。替代已关闭的 KarmaDecay。",
                    "Поиск картинок Google по Reddit (site:reddit.com) - замена закрытого KarmaDecay.",
                ],
                "eng-pimeyes": [
                    "Ansigtssøgning: find offentligt tilgængelige billeder af en person (upload på siden).",
                    "Face search: find publicly available photos of a person (upload on site).",
                    "Gesichtssuche: finde öffentliche Fotos einer Person (Upload auf der Seite).",
                    "Búsqueda de rostros: fotos públicas de una persona (sube en el sitio).",
                    "人脸搜索：查找某人的公开照片（需在网站上上传）。",
                    "Поиск по лицу: найдите публичные фото человека (загрузка на сайте)."
                ],
                "eng-tgstat": [
                    "Statistik og søgning i Telegram-kanaler – følgere, aktivitet, indhold.",
                    "Telegram channel statistics and search – followers, activity, content.",
                    "Telegram-Kanal-Statistiken und Suche – Follower, Aktivität, Inhalte.",
                    "Estadísticas y búsqueda en canales de Telegram – seguidores, actividad, contenido.",
                    "Telegram 频道统计与搜索——关注者、活跃度、内容。",
                    "Статистика и поиск по каналам Telegram — подписчики, активность, контент."
                ],
                "eng-reddit": [
                    "Søgning i Reddit-posts og kommentarer – ofte ærlige OSINT-oplysninger.",
                    "Search Reddit posts and comments – often honest OSINT intel.",
                    "Suche in Reddit-Beiträgen und Kommentaren – oft ehrliche OSINT-Infos.",
                    "Búsqueda en publicaciones y comentarios de Reddit – OSINT sincero.",
                    "搜索 Reddit 帖子与评论——常有真实的 OSINT 情报。",
                    "Поиск по постам и комментариям Reddit — часто честные OSINT-данные."
                ],
                "eng-pulsedive": [
                    "Trusselsintelligens om IP'er, domæner og IOC'er – gratis niveau.",
                    "Threat intelligence on IPs, domains and IOCs – free tier.",
                    "Bedrohungsdaten zu IPs, Domänen und IOCs – Gratis-Stufe.",
                    "Inteligencia de amenazas sobre IPs, dominios e IOC – nivel gratis.",
                    "针对 IP、域名和 IOC 的威胁情报——免费层级。",
                    "Данные об угрозах по IP, доменам и IOC — бесплатный уровень."
                ],
                "eng-facecheck": [
                    "Ansigtssøgning i sociale medier og nyheder – upload foto på siden (betalings-værktøj).",
                    "Face search across social media and news – upload photo on site (paid tool).",
                    "Gesichtssuche in sozialen Medien und Nachrichten – Foto auf der Seite hochladen (Kostenpflichtig).",
                    "Búsqueda de rostros en redes sociales y noticias – sube la foto en el sitio (de pago).",
                    "在社交媒体与新闻中的人脸搜索——需在网站上传（付费）。",
                    "Поиск по лицу в соцсетях и новостях — загрузите фото на сайте (платный)."
                ],
                "eng-search4faces": [
                    "Ansigtssøgning i VK og OK – russisk fokus, gratis niveau.",
                    "Face search in VK and OK – Russian focus, free tier.",
                    "Gesichtssuche in VK und OK – russischer Fokus, Gratis-Stufe.",
                    "Búsqueda de rostros en VK y OK – enfoque ruso, nivel gratis.",
                    "在 VK 与 OK 中的人脸搜索——俄语区，免费层级。",
                    "Поиск по лицу в VK и OK — российский фокус, бесплатный уровень."
                ],
                "eng-telegramdirectory": [
                    "Lyzem - soegemaskine for offentlige Telegram-kanaler, grupper og stickers.",
                    "Lyzem - search engine for public Telegram channels, groups and stickers.",
                    "Lyzem - Suchmaschine fuer oeffentliche Telegram-Kanaele, Gruppen und Sticker.",
                    "Lyzem - buscador de canales publicos de Telegram, grupos y stickers.",
                    "Lyzem - 搜索公开的 Telegram 频道、群组和贴纸。",
                    "Lyzem - поиск по публичным каналам Telegram, группам и стикерам.",
                ],
                "eng-telemetr": [
                    "Telegram-kanal-katalog og -analyse (11M+ kanaler): statistik, vækst og fake-følgere-tjek – søg i kataloget på siden.",
                    "Telegram channel catalog and analytics (11M+ channels): statistics, growth and fake-follower checks – search the catalog on the site.",
                    "Telegram-Kanal-Katalog und -Analyse (11M+ Kanäle): Statistik, Wachstum und Fake-Follower-Prüfung – Suche im Katalog auf der Seite.",
                    "Catálogo y análisis de canales de Telegram (11M+): estadísticas, crecimiento y detección de seguidores falsos – busca en el catálogo del sitio.",
                    "Telegram 频道目录与分析（1100 万+ 频道）：统计、增长与虚假粉丝检测 – 在站内目录中搜索。",
                    "Каталог и аналитика Telegram-каналов (11 млн+): статистика, рост и проверка фолловеров-ботов – поиск в каталоге на сайте."
                ],
                
                "eng-vk": [
                    "Søgning i offentlige VK-profiler – populært i Rusland og Østeuropa.",
                    "Search public VK profiles – popular in Russia and Eastern Europe.",
                    "Suche in öffentlichen VK-Profilen – beliebt in Russland und Osteuropa.",
                    "Búsqueda en perfiles públicos de VK – popular en Rusia y Europa del Este.",
                    "搜索公开 VK 主页——在俄罗斯和东欧很流行。",
                    "Поиск по открытым профилям VK — популярен в России и Восточной Европе."
                ],
                "eng-wikipedia": [
                    "Artikelsøgning på tværs af alle sprog-versioner – baggrund om personer, steder og hændelser.",
                    "Article search across all language versions – background on people, places and events.",
                    "Artikelsuche in allen Sprachversionen – Hintergrund zu Personen, Orten und Ereignissen.",
                    "Búsqueda de artículos en todos los idiomas – contexto sobre personas, lugares y eventos.",
                    "跨所有语言版本搜索条目——人物、地点和事件的背景资料。",
                    "Поиск статей во всех языковых разделах — справка о людях, местах и событиях."
                ],
                "eng-wikidata": [
                    "Struktureret vidensbase om entiteter – ID'er, aliasser og relationer til OSINT.",
                    "Structured knowledge base about entities – IDs, aliases and relations for OSINT.",
                    "Strukturierte Wissensbasis zu Entitäten – IDs, Aliasse und Relationen für OSINT.",
                    "Base de conocimiento estructurada sobre entidades – ID, alias y relaciones para OSINT.",
                    "结构化知识库——实体 ID、别名与关系，适合 OSINT。",
                    "Структурированная база знаний о сущностях — ID, псевдонимы и связи для OSINT."
                ],
                "eng-unpaywall": [
                    "Skriv en DOI i søgefeltet, fx 10.1038/nature12373 – Unpaywall åbner en fri version af artiklen, hvis den findes.",
                    "Enter a DOI in the search field, e.g. 10.1038/nature12373 – Unpaywall opens a free version of the article if available.",
                    "Gib eine DOI im Suchfeld ein, z. B. 10.1038/nature12373 – Unpaywall öffnet eine freie Version des Artikels, falls vorhanden.",
                    "Escribe un DOI en el campo de búsqueda, p. ej. 10.1038/nature12373 – Unpaywall abre una versión gratuita del artículo si existe.",
                    "在搜索框中输入 DOI，例如 10.1038/nature12373 – 如有开放版本，Unpaywall 会打开该文章的免费版本。",
                    "Введите DOI в поле поиска, например 10.1038/nature12373 – Unpaywall откроет свободную версию статьи, если она есть."
                ],
                "eng-urlhaus": [
                    "abuse.ch-database over malware-URL's – aktive og historiske skadelige links.",
                    "abuse.ch database of malware URLs – active and historical malicious links.",
                    "abuse.ch-Datenbank mit Malware-URLs – aktive und historische schädliche Links.",
                    "Base de datos de URLs de malware de abuse.ch – enlaces maliciosos activos e históricos.",
                    "abuse.ch 恶意软件 URL 数据库——活跃与历史恶意链接。",
                    "База данных abuse.ch с malware-URL — активные и исторические вредоносные ссылки."
                ],
                "eng-threatfox": [
                    "Delte indikatorer for kompromis (IOC) fra abuse.ch – IP'er, domæner, hashes.",
                    "Shared indicators of compromise (IOC) from abuse.ch – IPs, domains, hashes.",
                    "Geteilte Indicators of Compromise (IOC) von abuse.ch – IPs, Domänen, Hashes.",
                    "Indicadores de compromiso (IOC) compartidos de abuse.ch – IP, dominios, hashes.",
                    "abuse.ch 共享的危害指标（IOC）——IP、域名、哈希。",
                    "Общие индикаторы компрометации (IOC) от abuse.ch — IP, домены, хэши."
                ],
                "eng-malwarebazaar": [
                    "Prøvedatabase for malware-signaturer og fil-hashes fra abuse.ch.",
                    "Sample database of malware signatures and file hashes from abuse.ch.",
                    "Beispieldatenbank für Malware-Signaturen und Datei-Hashes von abuse.ch.",
                    "Base de datos de muestras de firmas de malware y hashes de archivos de abuse.ch.",
                    "abuse.ch 恶意软件样本库——签名与文件哈希。",
                    "База образцов abuse.ch — сигнатуры вредоносных программ и хэши файлов."
                ],
                "eng-nominatim": [
                    "Adressse og stednavne-søgning på OpenStreetMap – koordinater, landmærker, bygninger.",
                    "Address and place-name search on OpenStreetMap – coordinates, landmarks, buildings.",
                    "Adress- und Ortsnamensuche auf OpenStreetMap – Koordinaten, Wahrzeichen, Gebäude.",
                    "Búsqueda de direcciones y topónimos en OpenStreetMap – coordenadas, lugares, edificios.",
                    "在 OpenStreetMap 上搜索地址与地名——坐标、地标、建筑。",
                    "Поиск адресов и топонимов в OpenStreetMap — координаты, ориентиры, здания."
                ],
                "eng-pinterest": [
                    "Billed- og produkt-søgning – inspiration, profiler og boards.",
                    "Image and product search – inspiration, profiles and boards.",
                    "Bild- und Produktsuche – Inspiration, Profile und Boards.",
                    "Búsqueda de imágenes y productos – inspiración, perfiles y tableros.",
                    "图片与商品搜索——灵感、主页与画板。",
                    "Поиск изображений и товаров — вдохновение, профили и доски."
                ],
                "eng-whatsmyname": [
                    "WhatsMyName – tjekker et brugernavn på 700+ platforme på én gang og viser fundne profiler.",
                    "WhatsMyName – checks a username across 700+ platforms at once and shows found profiles.",
                    "WhatsMyName – prüft einen Benutzernamen gleichzeitig auf über 700 Plattformen und zeigt gefundene Profile.",
                    "WhatsMyName – comprueba un nombre de usuario en más de 700 plataformas a la vez y muestra los perfiles encontrados.",
                    "WhatsMyName——一次性在 700+ 个平台上检查用户名，并显示找到的账号。",
                    "WhatsMyName — проверяет имя пользователя сразу на 700+ платформах и показывает найденные профили."
                ],
                "eng-exploitdb": [
                    "OffSecs Exploit-DB – exploits og PoC'er for kendte sårbarheder (CVE'er).",
                    "OffSec's Exploit-DB – exploits and PoCs for known vulnerabilities (CVEs).",
                    "OffSecs Exploit-DB – Exploits und PoCs für bekannte Schwachstellen (CVEs).",
                    "Exploit-DB de OffSec – exploits y PoC de vulnerabilidades conocidas (CVE).",
                    "OffSec 的 Exploit 数据库——已知漏洞（CVE）的利用代码和 PoC。",
                    "Exploit-DB от OffSec — эксплойты и PoC для известных уязвимостей (CVE)."
                ],
                "eng-ghwbuckets": [
                    "GrayHatWarfare – søgning i åbne S3-, Azure- og GCS-buckets efter filer og nøgleord.",
                    "GrayHatWarfare – search open S3, Azure and GCS buckets for files and keywords.",
                    "GrayHatWarfare – Suche in offenen S3-, Azure- und GCS-Buckets nach Dateien und Schlüsselwörtern.",
                    "GrayHatWarfare – busca en buckets abiertos de S3, Azure y GCS archivos y palabras clave.",
                    "GrayHatWarfare——在开放的 S3、Azure 和 GCS 存储桶中搜索文件和关键词。",
                    "GrayHatWarfare — поиск по открытым бакетам S3, Azure и GCS: файлы и ключевые слова."
                ],
                "eng-perplexity": [
                    "Perplexity – AI-søgemaskine, der besvarer spørgsmål med kilder og opsummeringer.",
                    "Perplexity – AI search engine that answers questions with sources and summaries.",
                    "Perplexity – KI-Suchmaschine, die Fragen mit Quellen und Zusammenfassungen beantwortet.",
                    "Perplexity – buscador con IA que responde preguntas con fuentes y resúmenes.",
                    "Perplexity——带来源和摘要回答问题的 AI 搜索引擎。",
                    "Perplexity — ИИ-поисковик, отвечающий на вопросы с источниками и краткими выводами."
                ],
                "eng-deepseek": [
                    "DeepSeek – AI-chat med gratis søgning: åbner chat.deepseek.com; sæt din forespørgsel ind i chatten (ingen query-URL endnu).",
                    "DeepSeek – AI chat with free search: opens chat.deepseek.com; paste your query into the chat (no query URL yet).",
                    "DeepSeek – KI-Chat mit kostenloser Suche: öffnet chat.deepseek.com; fügen Sie Ihre Anfrage in den Chat ein (noch keine Query-URL).",
                    "DeepSeek – chat de IA con búsqueda gratuita: abre chat.deepseek.com; pega tu consulta en el chat (aún sin URL de consulta).",
                    "DeepSeek – 提供免费搜索的 AI 聊天：打开 chat.deepseek.com，将查询粘贴到聊天中（暂无查询 URL）。",
                    "DeepSeek – ИИ-чат с бесплатным поиском: открывает chat.deepseek.com; вставьте запрос в чат (URL-параметра пока нет)."
                ],
                "eng-epieos": [
                    "Epieos – reverse-opslag på e-mail og telefonnummer: linkede konti, Google-profiler og tjenester.",
                    "Epieos – reverse lookup on email and phone number: linked accounts, Google profiles and services.",
                    "Epieos – Rückwärtssuche für E-Mail und Telefonnummer: verknüpfte Konten, Google-Profile und Dienste.",
                    "Epieos – búsqueda inversa de email y teléfono: cuentas vinculadas, perfiles de Google y servicios.",
                    "Epieos——邮箱与手机号反向查询：关联账号、Google 资料与服务。",
                    "Epieos — обратный поиск по e-mail и номеру телефона: связанные аккаунты, профили Google и сервисы."
                ],
                "eng-usersearch": [
                    "UserSearch – gratis brugernavn-søgning på sociale netværk, datingsider, gaming og fora.",
                    "UserSearch – free username search across social networks, dating sites, gaming and forums.",
                    "UserSearch – kostenlose Benutzernamensuche in sozialen Netzwerken, Dating-Seiten, Gaming und Foren.",
                    "UserSearch – búsqueda gratuita de nombre de usuario en redes sociales, citas, gaming y foros.",
                    "UserSearch——在社交网络、约会网站、游戏和论坛中免费搜索用户名。",
                    "UserSearch — бесплатный поиск имени пользователя в соцсетях, сайтах знакомств, играх и на форумах."
                ],
                "tab-gen": [
                    "Byg Google-dorks trinvist ud fra domæner, operatorer og færdige presets.",
                    "Build Google dorks step by step from domains, operators and ready-made presets.",
                    "Erstellen Sie Google-Dorks Schritt für Schritt aus Domänen, Operatoren und fertigen Presets.",
                    "Construya dorks de Google paso a paso con dominios, operadores y presets listos.",
                    "通过域名、运算符和预设逐步构建 Google dork。",
                    "Собирайте Google-дорки из доменов, операторов и готовых пресетов."
                ],
                "tab-api": [
                    "Angiv API-nøgler og CORS-proxy og kør derefter live-søgninger direkte fra browseren.",
                    "Enter API keys and a CORS proxy, then run live searches directly from the browser.",
                    "Geben Sie API-Schlüssel und einen CORS-Proxy ein und führen Sie Live-Suchen direkt im Browser aus.",
                    "Introduzca claves API y un proxy CORS, y ejecute búsquedas en vivo desde el navegador.",
                    "填写 API 密钥和 CORS 代理，然后直接在浏览器中执行实时搜索。",
                    "Введите API-ключи и CORS-прокси, затем выполняйте поиск прямо в браузере."
                ],
                "tab-dash": [
                    "Live-statistik: se antal resultater fra den seneste API-kørsel som diagram.",
                    "Live statistics: see the result count of the latest API run as a chart.",
                    "Live-Statistik: Anzahl der Ergebnisse des letzten API-Laufs als Diagramm.",
                    "Estadísticas en vivo: vea el número de resultados de la última ejecución de API.",
                    "实时统计：以图表查看最近一次 API 查询的结果数量。",
                    "Статистика в реальном времени: количество результатов последнего API-запроса в виде диаграммы."
                ],
                "tab-tools": [
                    "Hurtige værktøjer: kod/afkod URL og Base64, læs JWT og udtræk IP'er, e-mails og domæner.",
                    "Quick tools: encode/decode URL and Base64, read JWTs and extract IPs, emails and domains.",
                    "Schnellwerkzeuge: URL/Base64 kodieren/dekodieren, JWTs lesen, IPs, E-Mails und Domänen extrahieren.",
                    "Herramientas rápidas: codificar/decodificar URL y Base64, leer JWT y extraer IPs, correos y dominios.",
                    "快捷工具：URL/Base64 编解码、解析 JWT、提取 IP、邮箱和域名。",
                    "Быстрые инструменты: кодирование URL/Base64, разбор JWT, извлечение IP, почт и доменов."
                ],
                "theme": [
                    "Skifter mellem mørkt og lyst tema. Valget gemmes i browseren.",
                    "Switch between dark and light theme. Your choice is saved in the browser.",
                    "Wechselt zwischen dunklem und hellem Design. Die Auswahl wird im Browser gespeichert.",
                    "Cambia entre tema oscuro y claro. La elección se guarda en el navegador.",
                    "在深色和浅色主题之间切换，选择会保存在浏览器中。",
                    "Переключение тёмной и светлой темы. Выбор сохраняется в браузере."
                ],
                "lang": [
                    "Skifter værktøjets sprog – alle tekster, placeholders og tooltips opdateres med det samme.",
                    "Switches the tool language – all texts, placeholders and tooltips update instantly.",
                    "Wechselt die Sprache – alle Texte, Platzhalter und Tooltips werden sofort aktualisiert.",
                    "Cambia el idioma de la herramienta: textos, marcadores y tooltips se actualizan al instante.",
                    "切换工具语言——所有文本、占位符和提示都会立即更新。",
                    "Переключает язык — все тексты, плейсхолдеры и подсказки обновляются мгновенно."
                ],
                "top-logo": [
                    "Hugin:OSINT – alt-i-ét OSINT-værktøj i browseren.",
                    "Hugin:OSINT – an all-in-one OSINT toolkit in your browser.",
                    "Hugin:OSINT – ein All-in-One-OSINT-Werkzeug im Browser.",
                    "Hugin:OSINT – un conjunto de herramientas OSINT todo en uno en el navegador.",
                    "Hugin:OSINT – 浏览器中的一体化 OSINT 工具。",
                    "Hugin:OSINT – универсальный OSINT-инструмент в браузере."
                ],
                "top-case-send": [
                    "Send seneste fund til den aktive sag.",
                    "Send the latest finding to the active case.",
                    "Den letzten Fund an den aktiven Fall senden.",
                    "Envía el último hallazgo al caso activo.",
                    "将最近的发现发送到当前案件。",
                    "Отправить последнюю находку в активное дело."
                ],
                "top-snap": [
                    "Snapshot – gem, gendan eller eksportér hele arbejdsstatus som fil.",
                    "Snapshot – save, restore or export the entire working state as a file.",
                    "Snapshot – den gesamten Arbeitsstand als Datei speichern, wiederherstellen oder exportieren.",
                    "Instantánea: guarda, restaura o exporta todo el estado de trabajo como archivo.",
                    "快照 – 将整个工作状态保存、恢复或导出为文件。",
                    "Снимок – сохранить, восстановить или экспортировать всё состояние работы в файле."
                ],
                "top-memo": [
                    "Åbn huskelisten (Ctrl+Alt+N) – noter og tjekliste gemmes lokalt.",
                    "Open the notepad (Ctrl+Alt+N) – notes and checklist are saved locally.",
                    "Notizblock öffnen (Ctrl+Alt+N) – Notizen und Checkliste werden lokal gespeichert.",
                    "Abrir el bloc de notas (Ctrl+Alt+N): notas y lista se guardan localmente.",
                    "打开记事本（Ctrl+Alt+N）– 笔记和清单保存在本地。",
                    "Открыть блокнот (Ctrl+Alt+N) – заметки и список сохраняются локально."
                ],
                "top-about": [
                    "Om Hugin – dokumentation, changelog og opdateringer.",
                    "About Hugin – documentation, changelog and updates.",
                    "Über Hugin – Dokumentation, Changelog und Updates.",
                    "Acerca de Hugin: documentación, changelog y actualizaciones.",
                    "关于 Hugin – 文档、更新日志和更新。",
                    "О Hugin – документация, журнал изменений и обновления."
                ],
                "top-foldall": [
                    "Åbner eller lukker alle kategorier – dine værdier og indtastninger bevares.",
                    "Opens or closes all categories – your values and input are preserved.",
                    "Öffnet oder schließt alle Kategorien – Werte und Eingaben bleiben erhalten.",
                    "Abre o cierra todas las categorías: tus valores y entradas se conservan.",
                    "展开或折叠所有类别 – 你的数值和输入都会保留。",
                    "Открывает или закрывает все категории – ваши значения и ввод сохраняются."
                ],
                "tab-bc-net": [
                    "Netværks- og domæneværktøjer: DNS, WHOIS/RDAP, subdomæner, porter og forbindelser.",
                    "Network and domain tools: DNS, WHOIS/RDAP, subdomains, ports and connections.",
                    "Netzwerk- und Domain-Werkzeuge: DNS, WHOIS/RDAP, Subdomänen, Ports und Verbindungen.",
                    "Herramientas de red y dominio: DNS, WHOIS/RDAP, subdominios, puertos y conexiones.",
                    "网络与域名工具：DNS、WHOIS/RDAP、子域名、端口和连接。",
                    "Инструменты сети и домена: DNS, WHOIS/RDAP, поддомены, порты и соединения."
                ],
                "tab-bc-img": [
                    "Billedsøgning og metadata: reverse image search, EXIF, ansigts- og genkendelsesværktøjer.",
                    "Image search and metadata: reverse image search, EXIF, face and recognition tools.",
                    "Bildsuche und Metadaten: Reverse Image Search, EXIF, Gesichts- und Erkennungswerkzeuge.",
                    "Búsqueda de imágenes y metadatos: búsqueda inversa, EXIF, herramientas de rostros y reconocimiento.",
                    "图像搜索与元数据：反向图片搜索、EXIF、人脸与识别工具。",
                    "Поиск изображений и метаданные: обратный поиск, EXIF, инструменты лиц и распознавания."
                ],
                "tab-bc-id": [
                    "Identitets- og batchværktøjer: brugernavne, e-mail, telefon og kør flere opslag samlet.",
                    "Identity and batch tools: usernames, email, phone and run several lookups at once.",
                    "Identitäts- und Batch-Werkzeuge: Benutzernamen, E-Mail, Telefon und mehrere Abfragen auf einmal.",
                    "Herramientas de identidad y lote: usuarios, correo, teléfono y varias consultas a la vez.",
                    "身份与批量工具：用户名、邮箱、电话，并一次运行多个查询。",
                    "Инструменты личности и пакетной обработки: имена, e-mail, телефон и несколько запросов сразу."
                ],
                "tab-er-map": [
                    "Forbindelsesgraf: visualisér relationer mellem domæner, IP'er, e-mail og fund.",
                    "Connection graph: visualise relationships between domains, IPs, emails and findings.",
                    "Verbindungsgraph: Beziehungen zwischen Domänen, IPs, E-Mails und Funden visualisieren.",
                    "Grafo de conexiones: visualiza relaciones entre dominios, IP, correos y hallazgos.",
                    "连接图谱：可视化域名、IP、邮箱与发现之间的关系。",
                    "Граф связей: визуализация связей между доменами, IP, почтами и находками."
                ],
                "tab-case": [
                    "Sagsstyring: gem fund, noter og eksportér en samlet sag pr. undersøgelse.",
                    "Case management: save findings, notes and export a complete case per investigation.",
                    "Fallverwaltung: Funde, Notizen und einen vollständigen Fall pro Untersuchung exportieren.",
                    "Gestión de casos: guarda hallazgos, notas y exporta un caso completo por investigación.",
                    "案件管理：保存发现、笔记，并按调查导出完整案件。",
                    "Управление делами: сохраняйте находки, заметки и экспортируйте дело по расследованию."
                ],
                "tab-user": [
                    "Min Fane: saml de moduler, du bruger mest, på én personlig arbejdsflade.",
                    "My Tab: gather the modules you use most on one personal workspace.",
                    "Mein Tab: die meistgenutzten Module auf einer persönlichen Arbeitsfläche sammeln.",
                    "Mi pestaña: reúne los módulos que más usas en un espacio personal.",
                    "我的标签页：将最常用的模块集中到一个个人工作区。",
                    "Моя вкладка: соберите самые нужные модули на одном личном рабочем пространстве."
                ],
                "quick": [
                    "Almindeligt søgefelt: søg helt uden operatorer eller parametre – teksten bruges som fri søgning og vises direkte i dork-boksen. Tryk Enter for at eksekvere: bruger dine valgte søgemaskiner, eller Google hvis ingen er valgt.",
                    "Plain search box: search entirely without operators or parameters – the text is used as a free query and appears directly in the dork box. Press Enter to run it: uses your selected engines, or Google if none are selected.",
                    "Gewöhnliches Suchfeld: ganz ohne Operatoren suchen – der Text wird als freie Abfrage verwendet und erscheint direkt in der Dork-Box. Eingabetaste startet die Suche: mit den gewählten Suchmaschinen, sonst mit Google.",
                    "Campo de búsqueda normal: busque sin operadores ni parámetros – el texto se usa como consulta libre y aparece en la caja de dorks. Pulse Intro para ejecutar: usa los motores seleccionados, o Google si no hay ninguno.",
                    "普通搜索框：完全不带运算符或参数进行搜索——文本作为自由查询直接显示在 dork 框中。按 Enter 执行：使用已选搜索引擎，若未选择则使用 Google。",
                    "Обычная строка поиска: поиск без операторов и параметров — текст используется как свободный запрос и сразу отображается в поле дорка. Нажмите Enter для запуска: используются выбранные системы, иначе Google."
                ],
                "mode-single": [
                    "Kun ét mål: bygger én samlet dork ud fra dine kriterier.",
                    "One target only: builds a single combined dork from your criteria.",
                    "Nur ein Ziel: erstellt einen kombinierten Dork aus Ihren Kriterien.",
                    "Un solo objetivo: construye un único dork combinado con sus criterios.",
                    "单一目标：根据您的条件生成一条组合 dork。",
                    "Одна цель: собирает один объединённый дорк из ваших условий."
                ],
                "mode-batch": [
                    "Flere mål: skriv ét domæne pr. linje – der genereres én dork pr. domæne.",
                    "Multiple targets: one domain per line – one dork is generated per domain.",
                    "Mehrere Ziele: eine Domäne pro Zeile – pro Domäne wird ein Dork erzeugt.",
                    "Varios objetivos: un dominio por línea – se genera un dork por dominio.",
                    "多目标：每行一个域名——每个域名生成一条 dork。",
                    "Несколько целей: один домен на строку — по дорку на каждый домен."
                ],
                "dork-site": [
                    "Begrænser søgningen til dette ene domæne (site:-operatoren). Kun domænenavnet, ingen https://.",
                    "Restricts the search to this single domain (the site: operator). Domain name only, no https://.",
                    "Beschränkt die Suche auf diese eine Domäne (site:-Operator). Nur der Domänenname, kein https://.",
                    "Limita la búsqueda a este dominio (operador site:). Solo el nombre de dominio, sin https://.",
                    "将搜索限制在该域名（site: 运算符）。只填域名，不带 https://。",
                    "Ограничивает поиск этим доменом (оператор site:). Только имя домена, без https://."
                ],
                "dork-batch-sites": [
                    "Domæneliste til batch-tilstand – ét domæne pr. linje, uden www eller https://.",
                    "Domain list for batch mode – one domain per line, without www or https://.",
                    "Domänenliste für den Batch-Modus – eine Domäne pro Zeile, ohne www oder https://.",
                    "Lista de dominios para el modo por lotes: un dominio por línea, sin www ni https://.",
                    "批量模式的域名列表——每行一个域名，不含 www 或 https://。",
                    "Список доменов для пакетного режима — один домен на строку, без www и https://."
                ],
                "dork-exclude-site": [
                    "Udeluk resultater fra disse domæner. Flere værdier adskilles med komma eller mellemrum.",
                    "Exclude results from these domains. Separate multiple values with commas or spaces.",
                    "Ergebnisse dieser Domänen ausschließen. Mehrere Werte mit Komma oder Leerzeichen trennen.",
                    "Excluye resultados de estos dominios. Separe varios valores con comas o espacios.",
                    "排除来自这些域名的结果。多个值用逗号或空格分隔。",
                    "Исключить результаты с этих доменов. Несколько значений разделяйте запятыми или пробелами."
                ],
                "dork-exclude-inurl": [
                    "Udeluk resultater, hvor URL'en indeholder disse ord (f.eks. login eller register).",
                    "Exclude results whose URL contains these words (e.g. login or register).",
                    "Ergebnisse ausschließen, deren URL diese Wörter enthält (z. B. login oder register).",
                    "Excluye resultados cuya URL contenga estas palabras (p. ej. login o register).",
                    "排除 URL 中包含这些词的结果（例如 login 或 register）。",
                    "Исключить результаты, в URL которых есть эти слова (например, login или register)."
                ],
                "preset-additive": [
                    "Slå til for at lægge presets oven i hinanden i stedet for at overskrive de udfyldte felter.",
                    "Enable to stack presets on top of each other instead of overwriting the filled fields.",
                    "Aktivieren, um Presets zu kombinieren, statt die ausgefüllten Felder zu überschreiben.",
                    "Actívelo para apilar presets en lugar de sobrescribir los campos rellenados.",
                    "开启后预设会叠加组合，而不是覆盖已填写的字段。",
                    "Включите, чтобы накладывать пресеты друг на друга, а не перезаписывать поля."
                ],
                "dork-preset-category": [
                    "Færdige dork-skabeloner efter kategori – vælg én, så udfyldes operator-felterne automatisk.",
                    "Ready-made dork templates by category – pick one and the operator fields fill in automatically.",
                    "Fertige Dork-Vorlagen nach Kategorie – wählen Sie eine, die Operator-Felder füllen sich automatisch.",
                    "Plantillas de dorks por categoría: elija una y los campos de operadores se rellenan solos.",
                    "按类别提供现成的 dork 模板——选择一个，运算符字段会自动填好。",
                    "Готовые шаблоны дорков по категориям — выберите один, поля операторов заполнятся автоматически."
                ],
                "op-and": [
                    "Logisk OG: begge led på hver side af AND skal forekomme i resultatet.",
                    "Logical AND: both terms on either side of AND must appear in the result.",
                    "Logisches UND: beide Begriffe um AND müssen im Ergebnis vorkommen.",
                    "AND lógico: ambos términos a cada lado de AND deben aparecer en el resultado.",
                    "逻辑与：AND 两侧的词都必须出现在结果中。",
                    "Логическое И: оба условия вокруг AND должны быть в результате."
                ],
                "op-or": [
                    "Logisk ELLER: resultatet matcher mindst ét af leddene.",
                    "Logical OR: the result matches at least one of the terms.",
                    "Logisches ODER: das Ergebnis stimmt mit mindestens einem Begriff überein.",
                    "OR lógico: el resultado coincide con al menos uno de los términos.",
                    "逻辑或：结果只需匹配其中一个词。",
                    "Логическое ИЛИ: результат совпадает хотя бы с одним условием."
                ],
                "op-not": [
                    "Udelader resultater, der indeholder det efterfølgende ord eller led.",
                    "Excludes results containing the following word or term.",
                    "Schließt Ergebnisse aus, die das folgende Wort enthalten.",
                    "Excluye resultados que contengan la palabra siguiente.",
                    "排除包含后面词语的结果。",
                    "Исключает результаты, содержащие следующее слово."
                ],
                "op-wildcard": [
                    "Wildcard *: matcher et hvilket som helst ord eller tegnfølge.",
                    "Wildcard *: matches any single word or character sequence.",
                    "Platzhalter *: entspricht einem beliebigen Wort oder einer Zeichenfolge.",
                    "Comodín *: coincide con cualquier palabra o secuencia de caracteres.",
                    "通配符 *：匹配任意词或字符序列。",
                    "Подстановочный знак *: совпадает с любым словом или последовательностью символов."
                ],
                "op-around": [
                    "AROUND(3): ordene skal stå højst 3 ord fra hinanden (Google-only).",
                    "AROUND(3): the words must appear within 3 words of each other (Google only).",
                    "AROUND(3): die Wörter dürfen höchstens 3 Wörter voneinander entfernt stehen (nur Google).",
                    "AROUND(3): las palabras deben estar separadas por 3 palabras como máximo (solo Google).",
                    "AROUND(3)：两个词之间最多相隔 3 个词（仅限 Google）。",
                    "AROUND(3): слова должны стоять не дальше 3 слов друг от друга (только Google)."
                ],
                "op-group": [
                    "Gruppér OR-udtryk med parenteser, f.eks. (backup OR arkiv) password.",
                    "Group OR expressions with parentheses, e.g. (backup OR archive) password.",
                    "ODER-Ausdrücke mit Klammern gruppieren, z. B. (backup OR archiv) passwort.",
                    "Agrupar expresiones OR con paréntesis, p. ej. (backup OR archivo) password.",
                    "用括号分组 OR 表达式，例如 (backup OR archive) password。",
                    "Группируйте ИЛИ-выражения скобками, например (backup OR archive) password."
                ],
                "dork-filetype": [
                    "Begrænser søgningen til én bestemt filtype, f.eks. .pdf, .sql eller .env.",
                    "Restricts the search to one specific file type, e.g. .pdf, .sql or .env.",
                    "Beschränkt die Suche auf einen Dateityp, z. B. .pdf, .sql oder .env.",
                    "Limita la búsqueda a un tipo de archivo concreto, p. ej. .pdf, .sql o .env.",
                    "将搜索限定为一种文件类型，例如 .pdf、.sql 或 .env。",
                    "Ограничивает поиск одним типом файла, например .pdf, .sql или .env."
                ],
                "dork-inurl": [
                    "Finder sider, hvis URL indeholder disse ord. Wildcard * understøttes, f.eks. admin/*/backup.",
                    "Finds pages whose URL contains these words. Wildcard * is supported, e.g. admin/*/backup.",
                    "Findet Seiten, deren URL diese Wörter enthält. Wildcard * wird unterstützt, z. B. admin/*/backup.",
                    "Encuentra páginas cuya URL contenga estas palabras. Admite el comodín *, p. ej. admin/*/backup.",
                    "查找 URL 中包含这些词的页面。支持通配符 *，例如 admin/*/backup。",
                    "Ищет страницы, в URL которых есть эти слова. Поддерживается *, например admin/*/backup."
                ],
                "btn-inurl-pattern": [
                    "Indsætter et klarlagt URL-mønster i inurl-feltet – klik én gang pr. mønster.",
                    "Inserts a ready-made URL pattern into the inurl field – click once per pattern.",
                    "Fügt ein fertiges URL-Muster in das inurl-Feld ein – einmal pro Muster klicken.",
                    "Inserta un patrón de URL listo en el campo inurl: haga clic una vez por patrón.",
                    "向 inurl 字段插入现成的 URL 模式——每个模式点击一次。",
                    "Вставляет готовый шаблон URL в поле inurl — по одному клику на шаблон."
                ],
                "dork-intitle": [
                    "Finder sider, hvis titel indeholder ordet, f.eks. intitle:\"Index of /\".",
                    "Finds pages whose title contains the word, e.g. intitle:\"Index of /\".",
                    "Findet Seiten, deren Titel das Wort enthält, z. B. intitle:\"Index of /\".",
                    "Encuentra páginas cuyo título contenga la palabra, p. ej. intitle:\"Index of /\".",
                    "查找标题中包含该词的页面，例如 intitle:\"Index of /\"。",
                    "Ищет страницы, в заголовке которых есть слово, например intitle:\"Index of /\"."
                ],
                "dork-intext": [
                    "Finder sider, hvis brødtekst indeholder ordet – godt til nøgleord som DB_PASSWORD.",
                    "Finds pages whose body text contains the word – good for keywords like DB_PASSWORD.",
                    "Findet Seiten, deren Text das Wort enthält – gut für Schlüsselwörter wie DB_PASSWORD.",
                    "Encuentra páginas cuyo texto contenga la palabra: ideal para claves como DB_PASSWORD.",
                    "查找正文中包含该词的页面——适合 DB_PASSWORD 等关键词。",
                    "Ищет страницы, в тексте которых есть слово — хорошо для DB_PASSWORD и т.п."
                ],
                "dork-keywords": [
                    "Eksakte søgeord eller fraser. Brug citationstegn om fraser, f.eks. \"top secret\".",
                    "Exact keywords or phrases. Use quotes around phrases, e.g. \"top secret\".",
                    "Exakte Schlüsselwörter oder Phrasen. Phrasen in Anführungszeichen, z. B. \"top secret\".",
                    "Palabras o frases exactas. Use comillas para las frases, p. ej. \"top secret\".",
                    "精确关键词或短语。短语请加引号，例如 \"top secret\"。",
                    "Точные ключевые слова или фразы. Фразы — в кавычках, например \"top secret\"."
                ],
                "dork-inanchor": [
                    "Søger i ankerteksten – den klikbare tekst på links, der peger på siden.",
                    "Searches anchor text – the clickable text of links pointing to the page.",
                    "Durchsucht den Ankertext – den klickbaren Text von Links, die auf die Seite zeigen.",
                    "Busca en el texto ancla: el texto clickeable de los enlaces que apuntan a la página.",
                    "在指向该页面的链接文字（锚文本）中搜索。",
                    "Ищет в тексте ссылок — кликабельном тексте, указывающем на страницу."
                ],
                "dork-allintitle": [
                    "Alle efterfølgende ord søges kun i titler – operatoren skal stå først i dorken.",
                    "All following words are searched in titles only – the operator must come first in the dork.",
                    "Alle folgenden Wörter werden nur in Titeln gesucht – der Operator muss ganz vorne stehen.",
                    "Todas las palabras siguientes se buscan solo en títulos: el operador debe ir primero.",
                    "其后的所有词只在标题中搜索——该运算符必须位于 dork 最前面。",
                    "Все последующие слова ищутся только в заголовках — оператор должен стоять первым."
                ],
                "dork-allinurl": [
                    "Alle efterfølgende ord søges kun i URL'er – operatoren skal stå først i dorken.",
                    "All following words are searched in URLs only – the operator must come first in the dork.",
                    "Alle folgenden Wörter werden nur in URLs gesucht – der Operator muss ganz vorne stehen.",
                    "Todas las palabras siguientes se buscan solo en URLs: el operador debe ir primero.",
                    "其后的所有词只在 URL 中搜索——该运算符必须位于 dork 最前面。",
                    "Все последующие слова ищутся только в URL — оператор должен стоять первым."
                ],
                "dork-allintext": [
                    "Alle efterfølgende ord søges kun i brødteksten – operatoren skal stå først i dorken.",
                    "All following words are searched in body text only – the operator must come first in the dork.",
                    "Alle folgenden Wörter werden nur im Seitentext gesucht – der Operator muss ganz vorne stehen.",
                    "Todas las palabras siguientes se buscan solo en el texto: el operador debe ir primero.",
                    "其后的所有词只在正文中搜索——该运算符必须位于 dork 最前面。",
                    "Все последующие слова ищутся только в тексте страниц — оператор должен стоять первым."
                ],
                "dork-numrange": [
                    "Søger efter numre i et interval, f.eks. numrange:2019-2024 eller 1-100.",
                    "Searches for numbers within a range, e.g. numrange:2019-2024 or 1-100.",
                    "Sucht Zahlen in einem Bereich, z. B. numrange:2019-2024 oder 1-100.",
                    "Busca números en un rango, p. ej. numrange:2019-2024 o 1-100.",
                    "在数值范围内搜索，例如 numrange:2019-2024 或 1-100。",
                    "Ищет числа в диапазоне, например numrange:2019-2024 или 1-100."
                ],
                "dork-after": [
                    "Viser kun resultater, der er indexeret efter denne dato (ÅÅÅÅ-MM-DD).",
                    "Shows only results indexed after this date (YYYY-MM-DD).",
                    "Zeigt nur Ergebnisse, die nach diesem Datum indexiert wurden (JJJJ-MM-TT).",
                    "Muestra solo resultados indexados después de esta fecha (AAAA-MM-DD).",
                    "只显示此日期之后收录的结果（YYYY-MM-DD）。",
                    "Показывает только результаты, проиндексированные после этой даты (ГГГГ-ММ-ДД)."
                ],
                "dork-before": [
                    "Viser kun resultater, der er indexeret før denne dato (ÅÅÅÅ-MM-DD).",
                    "Shows only results indexed before this date (YYYY-MM-DD).",
                    "Zeigt nur Ergebnisse, die vor diesem Datum indexiert wurden (JJJJ-MM-TT).",
                    "Muestra solo resultados indexados antes de esta fecha (AAAA-MM-DD).",
                    "只显示此日期之前收录的结果（YYYY-MM-DD）。",
                    "Показывает только результаты, проиндексированные до этой даты (ГГГГ-ММ-ДД)."
                ],
                "dork-output": [
                    "Den færdige dork – opdateres live, mens du udfylder felterne. I batch-tilstand vises én dork pr. linje.",
                    "The finished dork – updates live as you fill in fields. In batch mode one dork is shown per line.",
                    "Der fertige Dork – aktualisiert sich live beim Ausfüllen. Im Batch-Modus ein Dork pro Zeile.",
                    "El dork terminado: se actualiza en vivo mientras rellena los campos. En modo por lotes, un dork por línea.",
                    "生成好的 dork——填写字段时实时更新。批量模式下每行一条。",
                    "Готовый дорк — обновляется в реальном времени. В пакетном режиме — по дорку на строку."
                ],
                "dork-health": [
                    "Kvalitetscheck: advarer om for lange dorks, ugyldige domæner, dato-fejl og allin-konflikter.",
                    "Quality check: warns about overly long dorks, invalid domains, date errors and allin conflicts.",
                    "Qualitätsprüfung: warnt vor zu langen Dorks, ungültigen Domänen, Datumsfehlern und allin-Konflikten.",
                    "Control de calidad: avisa sobre dorks demasiado largos, dominios inválidos, errores de fechas y conflictos allin.",
                    "质量检查：提示 dork 过长、域名无效、日期错误和 allin 冲突。",
                    "Проверка качества: предупреждения о слишком длинных дорках, неверных доменах, ошибках дат и конфликтах allin."
                ],
                "tool-defang": [
                    "Uskadeliggoer URL-er og IP-er (hxxp://, 1.2[.]2[.]3) saa de ikke kan klikkes eller scannes.",
                    "Defangs URLs and IPs (hxxp://, 1.2[.]2[.]3) so they cannot be clicked or scanned.",
                    "Entschaerft URLs und IPs (hxxp://, 1.2[.]2[.]3), damit sie nicht anklickbar oder scannbar sind.",
                    "Inutiliza URLs e IPs (hxxp://, 1.2[.]2[.]3) para que no se puedan pulsar ni escanear.",
                    "解除 URL 和 IP 的危害（hxxp://、1.2[.]2[.]3），使其无法被点击或扫描。",
                    "Обезвреживает URL и IP (hxxp://, 1.2[.]2[.]3), чтобы их нельзя было открыть или просканировать."
                ],
                "tool-refang": [
                    "Gendanner defangede URL-er/IP-er til det oprindelige klikbare format.",
                    "Restores defanged URLs/IPs back to their original clickable format.",
                    "Stellt entschaerfte URLs/IPs im urspruenglichen klickbaren Format wieder her.",
                    "Restaura URLs/IPs desactivadas a su formato original clicable.",
                    "将已解除危害的 URL/IP 恢复为原始可点击格式。",
                    "Восстанавливает обезвреженные URL/IP в исходный кликабельный формат."
                ],
                "tool-sortLines": [
                    "Sorterer linjerne alfabetisk og fjerner tomme linjer.",
                    "Sorts the lines alphabetically and removes empty lines.",
                    "Sortiert die Zeilen alphabetisch und entfernt leere Zeilen.",
                    "Ordena las lineas alfabeticamente y elimina las lineas vacias.",
                    "按字母顺序排序各行并删除空行。",
                    "Сортирует строки по алфавиту и удаляет пустые строки."
                ],
                "tool-dedupeLines": [
                    "Fjerner dubletlinjer og viser hvor mange der blev fjernet.",
                    "Removes duplicate lines and reports how many were removed.",
                    "Entfernt doppelte Zeilen und meldet, wie viele entfernt wurden.",
                    "Elimina lineas duplicadas e indica cuantas se eliminaron.",
                    "删除重复行并显示删除了多少行。",
                    "Удаляет повторяющиеся строки и сообщает, сколько было удалено."
                ],
                "tool-stats": [
                    "Taeller linjer, ord og tegn i input.",
                    "Counts lines, words and characters in the input.",
                    "Zaehlt Zeilen, Woerter und Zeichen in der Eingabe.",
                    "Cuenta lineas, palabras y caracteres de la entrada.",
                    "统计输入的行数、词数和字符数。",
                    "Подсчитывает строки, слова и символы во входных данных."
                ],
                "tool-jwtDecode": [
                    "Dekoder JWT-header og -payload til laesbar JSON.",
                    "Decodes the JWT header and payload into readable JSON.",
                    "Dekodiert JWT-Header und -Payload in lesbares JSON.",
                    "Decodifica la cabecera y la carga del JWT en JSON legible.",
                    "将 JWT 头部和负载解码为可读 JSON。",
                    "Декодирует заголовок и полезную нагрузку JWT в читаемый JSON."
                ],
                "tool-hexEncode": [
                    "Koder teksten til hex-bytes (f.eks. 48 65 6c 6c 6f).",
                    "Encodes the text as hex bytes (e.g. 48 65 6c 6c 6f).",
                    "Kodiert den Text als Hex-Bytes (z. B. 48 65 6c 6c 6f).",
                    "Codifica el texto en bytes hexadecimales (p. ej. 48 65 6c 6c 6f).",
                    "将文本编码为十六进制字节（如 48 65 6c 6c 6f）。",
                    "Кодирует текст в hex-байты (напр. 48 65 6c 6c 6f)."
                ],
                "tool-hexDecode": [
                    "Dekoder hex-byter tilbage til almindelig tekst.",
                    "Decodes hex bytes back into plain text.",
                    "Dekodiert Hex-Bytes zurueck in normalen Text.",
                    "Decodifica bytes hexadecimales de vuelta a texto normal.",
                    "将十六进制字节解码回普通文本。",
                    "Декодирует hex-байты обратно в обычный текст."
                ],
                "tool-htmlEncode": [
                    "Koder HTML-specialtegn (< > & og citationstegn) saa de kan vises sikkert.",
                    "Encodes HTML special characters (< > & and quote marks) so they display safely.",
                    "Kodiert HTML-Sonderzeichen (< > & und Anfuehrungszeichen), damit sie sicher angezeigt werden.",
                    "Codifica los caracteres especiales de HTML (< > & y comillas) para mostrarlos con seguridad.",
                    "编码 HTML 特殊字符（< > & 及引号），使其安全显示。",
                    "Кодирует спецсимволы HTML (< > & и кавычки) для безопасного отображения."
                ],
                "tool-htmlDecode": [
                    "Dekoder HTML-entities (&lt; &amp; m.fl.) tilbage til tegn.",
                    "Decodes HTML entities (&lt; &amp; etc.) back into characters.",
                    "Dekodiert HTML-Entities (&lt; &amp; usw.) zurueck in Zeichen.",
                    "Decodifica entidades HTML (&lt; &amp; etc.) de vuelta a caracteres.",
                    "将 HTML 实体（&lt; &amp; 等）解码回字符。",
                    "Декодирует HTML-сущности (&lt; &amp; и др.) обратно в символы."
                ],
                "tool-rot13": [
                    "Forskyder bogstaver 13 pladser i alfabetet – en klassisk let dekryptering af tekst.",
                    "Shifts letters 13 places in the alphabet – a classic light decryption of text.",
                    "Verschiebt Buchstaben um 13 Stellen im Alphabet – eine klassische leichte Entschluesselung.",
                    "Desplaza las letras 13 posiciones en el alfabeto: un clasico descifrado ligero de texto.",
                    "将字母在字母表中移位 13 位——经典的轻度「解密」。",
                    "Сдвигает буквы на 13 позиций в алфавите — классическая лёгкая «расшифровка» текста."
                ],
                "tool-punycode": [
                    "Oversaetter internationaliserede domaener (IDN) til punycode (xn--...) til DNS-opslag.",
                    "Converts internationalised domains (IDN) to punycode (xn--...) for DNS lookups.",
                    "Wandelt internationalisierte Domaenen (IDN) in Punycode (xn--...) fuer DNS-Abfragen um.",
                    "Convierte dominios internacionalizados (IDN) a punycode (xn--...) para consultas DNS.",
                    "将国际化域名（IDN）转换为 punycode（xn--…）以便 DNS 查询。",
                    "Преобразует интернационализированные домены (IDN) в punycode (xn--...) для DNS-запросов."
                ],
                "tool-extractIPs": [
                    "Finder alle IPv4-adresser i teksten.",
                    "Finds all IPv4 addresses in the text.",
                    "Findet alle IPv4-Adressen im Text.",
                    "Encuentra todas las direcciones IPv4 del texto.",
                    "查找文本中的所有 IPv4 地址。",
                    "Находит все IPv4-адреса в тексте."
                ],
                "tool-extractEmails": [
                    "Finder alle e-mailadresser i teksten.",
                    "Finds all email addresses in the text.",
                    "Findet alle E-Mail-Adressen im Text.",
                    "Encuentra todas las direcciones de correo del texto.",
                    "查找文本中的所有电子邮箱地址。",
                    "Находит все адреса электронной почты в тексте."
                ],
                "tool-extractSubdomains": [
                    "Finder alle (sub)domaener i teksten.",
                    "Finds all (sub)domains in the text.",
                    "Findet alle (Sub-)Domaenen im Text.",
                    "Encuentra todos los (sub)dominios del texto.",
                    "查找文本中的所有（子）域名。",
                    "Находит все (под)домены в тексте."
                ],
                "tool-extractURLs": [
                    "Finder alle URL-er i teksten.",
                    "Finds all URLs in the text.",
                    "Findet alle URLs im Text.",
                    "Encuentra todas las URLs del texto.",
                    "查找文本中的所有 URL。",
                    "Находит все URL в тексте."
                ],
                "tool-extractIPv6": [
                    "Finder alle IPv6-adresser i teksten.",
                    "Finds all IPv6 addresses in the text.",
                    "Findet alle IPv6-Adressen im Text.",
                    "Encuentra todas las direcciones IPv6 del texto.",
                    "查找文本中的所有 IPv6 地址。",
                    "Находит все IPv6-адреса в тексте."
                ],
                "tool-extractCIDRs": [
                    "Finder CIDR-netvaerk (f.eks. 10.0.0.0/8) i teksten.",
                    "Finds CIDR networks (e.g. 10.0.0.0/8) in the text.",
                    "Findet CIDR-Netzwerke (z. B. 10.0.0.0/8) im Text.",
                    "Encuentra redes CIDR (p. ej. 10.0.0.0/8) en el texto.",
                    "查找文本中的 CIDR 网络（如 10.0.0.0/8）。",
                    "Находит CIDR-сети (напр. 10.0.0.0/8) в тексте."
                ],
                "tool-extractMACs": [
                    "Finder alle MAC-adresser i teksten.",
                    "Finds all MAC addresses in the text.",
                    "Findet alle MAC-Adressen im Text.",
                    "Encuentra todas las direcciones MAC del texto.",
                    "查找文本中的所有 MAC 地址。",
                    "Находит все MAC-адреса в тексте."
                ],
                "tool-extractHashes": [
                    "Finder MD5-, SHA1- og SHA256-hashes i teksten.",
                    "Finds MD5, SHA1 and SHA256 hashes in the text.",
                    "Findet MD5-, SHA1- und SHA256-Hashes im Text.",
                    "Encuentra hashes MD5, SHA1 y SHA256 en el texto.",
                    "查找文本中的 MD5、SHA1 和 SHA256 哈希。",
                    "Находит хэши MD5, SHA1 и SHA256 в тексте."
                ],
                "tool-extractJWTs": [
                    "Finder alle JWT-tokens i teksten.",
                    "Finds all JWT tokens in the text.",
                    "Findet alle JWT-Tokens im Text.",
                    "Encuentra todos los tokens JWT del texto.",
                    "查找文本中的所有 JWT 令牌。",
                    "Находит все JWT-токены в тексте."
                ],
                "tool-extractAPIKeys": [
                    "Finder almindelige API-noegle-formater (Google, AWS, Slack m.fl.) i teksten.",
                    "Finds common API key formats (Google, AWS, Slack etc.) in the text.",
                    "Findet haeufige API-Schluessel-Formate (Google, AWS, Slack usw.) im Text.",
                    "Encuentra formatos comunes de claves API (Google, AWS, Slack etc.) en el texto.",
                    "查找文本中的常见 API 密钥格式（Google、AWS、Slack 等）。",
                    "Находит распространённые форматы API-ключей (Google, AWS, Slack и др.) в тексте."
                ],
                "tool-extractUUIDs": [
                    "Finder alle UUID-er/GUID-er i teksten.",
                    "Finds all UUIDs/GUIDs in the text.",
                    "Findet alle UUIDs/GUIDs im Text.",
                    "Encuentra todos los UUID/GUID del texto.",
                    "查找文本中的所有 UUID/GUID。",
                    "Находит все UUID/GUID в тексте."
                ],
                "tool-extractBase64": [
                    "Finder Base64-lignende strenge i teksten.",
                    "Finds Base64-looking strings in the text.",
                    "Findet Base64-aehnliche Zeichenketten im Text.",
                    "Encuentra cadenas parecidas a Base64 en el texto.",
                    "查找文本中类似 Base64 的字符串。",
                    "Находит в тексте строки, похожие на Base64."
                ],
                "tool-extractPaths": [
                    "Finder filstier (Unix og Windows) i teksten.",
                    "Finds file paths (Unix and Windows) in the text.",
                    "Findet Dateipfade (Unix und Windows) im Text.",
                    "Encuentra rutas de archivo (Unix y Windows) en el texto.",
                    "查找文本中的文件路径（Unix 和 Windows）。",
                    "Находит пути к файлам (Unix и Windows) в тексте."
                ],
                "tool-extractPhones": [
                    "Finder telefonnumre i teksten.",
                    "Finds phone numbers in the text.",
                    "Findet Telefonnummern im Text.",
                    "Encuentra numeros de telefono en el texto.",
                    "查找文本中的电话号码。",
                    "Находит номера телефонов в тексте."
                ],
                "tool-extractDates": [
                    "Finder datoer i almindelige formater i teksten.",
                    "Finds dates in common formats in the text.",
                    "Findet Datums in gaengigen Formaten im Text.",
                    "Encuentra fechas en formatos comunes en el texto.",
                    "查找文本中常见格式的日期。",
                    "Находит даты в распространённых форматах в тексте."
                ],
                "tool-extractIBANs": [
                    "Finder IBAN-numre i teksten.",
                    "Finds IBAN numbers in the text.",
                    "Findet IBAN-Nummern im Text.",
                    "Encuentra numeros IBAN en el texto.",
                    "查找文本中的 IBAN 号码。",
                    "Находит номера IBAN в тексте."
                ],
                "tool-extractBitcoin": [
                    "Finder Bitcoin-adresser i teksten.",
                    "Finds Bitcoin addresses in the text.",
                    "Findet Bitcoin-Adressen im Text.",
                    "Encuentra direcciones Bitcoin en el texto.",
                    "查找文本中的比特币地址。",
                    "Находит Bitcoin-адреса в тексте."
                ],
                "tool-extractOnion": [
                    "Finder .onion-adresser i teksten.",
                    "Finds .onion addresses in the text.",
                    "Findet .onion-Adressen im Text.",
                    "Encuentra direcciones .onion en el texto.",
                    "查找文本中的 .onion 地址。",
                    "Находит .onion-адреса в тексте."
                ],
                "tool-extractETH": [
                    "Finder Ethereum-adresser i teksten.",
                    "Finds Ethereum addresses in the text.",
                    "Findet Ethereum-Adressen im Text.",
                    "Encuentra direcciones Ethereum en el texto.",
                    "查找文本中的以太坊地址。",
                    "Находит Ethereum-адреса в тексте."
                ],
                "tool-extractCoords": [
                    "Finder GPS-koordinater (lat/lon og DMS) i teksten.",
                    "Finds GPS coordinates (lat/lon and DMS) in the text.",
                    "Findet GPS-Koordinaten (Lat/Lon und DMS) im Text.",
                    "Encuentra coordenadas GPS (lat/lon y DMS) en el texto.",
                    "查找文本中的 GPS 坐标（经纬度和 DMS）。",
                    "Находит GPS-координаты (lat/lon и DMS) в тексте."
                ],
                "tool-extractCVE": [
                    "Finder CVE-id-er (CVE-AAAA-NNNN) i teksten.",
                    "Finds CVE ids (CVE-YYYY-NNNN) in the text.",
                    "Findet CVE-IDs (CVE-JJJJ-NNNN) im Text.",
                    "Encuentra identificadores CVE (CVE-AAAA-NNNN) en el texto.",
                    "查找文本中的 CVE 编号（CVE-YYYY-NNNN）。",
                    "Находит идентификаторы CVE (CVE-ГГГГ-NNNN) в тексте."
                ],
                "tool-extractCustom": [
                    "Udtraekker efter din egen regex fra feltet ovenfor.",
                    "Extracts using your own regex from the field above.",
                    "Extrahiert nach Ihrer eigenen Regex aus dem Feld oben.",
                    "Extrae usando tu propia regex del campo de arriba.",
                    "使用上方字段中的自定义正则表达式提取。",
                    "Извлекает по вашей собственной регулярке из поля выше."
                ],
                "sess-title": [
                    "Viser navnet på den aktive session – klik for at vælge, oprette eller skifte session.",
                    "Shows the name of the active session – click to pick, create or switch session.",
                    "Zeigt den Namen der aktiven Sitzung – klicken, um eine Sitzung zu wählen, zu erstellen oder zu wechseln.",
                    "Muestra el nombre de la sesión activa – haz clic para elegir, crear o cambiar de sesión.",
                    "显示当前会话名称 – 点击可选择、新建或切换会话。",
                    "Показывает имя активной сессии – нажмите, чтобы выбрать, создать или переключить сессию."
                ],
                "btn-copy": [
                    "Kopierer dorken – eller alle batch-dorks – til udklipsholderen.",
                    "Copies the dork – or all batch dorks – to the clipboard.",
                    "Kopiert den Dork – oder alle Batch-Dorks – in die Zwischenablage.",
                    "Copia el dork (o todos los dorks del lote) al portapapeles.",
                    "将 dork（或全部批量 dork）复制到剪贴板。",
                    "Копирует дорк — или все пакетные дорки — в буфер обмена."
                ],
                "btn-curl": [
                    "Kopierer den første dork som en klar-til-kørsel cURL-kommando mod Google.",
                    "Copies the first dork as a ready-to-run cURL command against Google.",
                    "Kopiert den ersten Dork als sofort ausführbaren cURL-Befehl gegen Google.",
                    "Copia el primer dork como un comando cURL listo para ejecutar contra Google.",
                    "将第一条 dork 复制为可直接运行的 Google cURL 命令。",
                    "Копирует первый дорк как готовую cURL-команду для Google."
                ],
                "btn-export-txt": [
                    "Downloader dorken(e) som en almindelig tekstfil (.txt).",
                    "Downloads the dork(s) as a plain text file (.txt).",
                    "Lädt den/die Dork(s) als Textdatei (.txt) herunter.",
                    "Descarga los dorks como archivo de texto (.txt).",
                    "将 dork 下载为纯文本文件（.txt）。",
                    "Скачивает дорки как текстовый файл (.txt)."
                ],
                "btn-export-json": [
                    "Downloader dorken(e) som JSON – praktisk til scripts og automatisering.",
                    "Downloads the dork(s) as JSON – handy for scripts and automation.",
                    "Lädt den/die Dork(s) als JSON herunter – praktisch für Skripte.",
                    "Descarga los dorks como JSON: útil para scripts y automatización.",
                    "将 dork 下载为 JSON——便于脚本和自动化处理。",
                    "Скачивает дорки в JSON — удобно для скриптов и автоматизации."
                ],
                "btn-reset": [
                    "Rydder alle felter i dork-generatoren og starter forfra.",
                    "Clears every field in the dork generator and starts over.",
                    "Leert alle Felder des Dork-Generators und startet neu.",
                    "Limpia todos los campos del generador y empieza de cero.",
                    "清空 dork 生成器中的所有字段并重新开始。",
                    "Очищает все поля генератора дорков и начинает заново."
                ],
                "dork-history": [
                    "Dine seneste 15 dorks – gemmes lokalt i browseren. Vælg en for at vise den igen.",
                    "Your last 15 dorks – stored locally in the browser. Select one to show it again.",
                    "Ihre letzten 15 Dorks – lokal im Browser gespeichert. Wählen Sie einen zum Anzeigen.",
                    "Sus últimos 15 dorks: guardados en el navegador. Seleccione uno para mostrarlo.",
                    "最近 15 条 dork——保存在浏览器本地。选择一条即可重新显示。",
                    "Последние 15 дорков — хранятся в браузере. Выберите, чтобы показать снова."
                ],
                "btn-clear-history": [
                    "Sletter hele dork-historikken fra browserens lager.",
                    "Deletes the entire dork history from the browser storage.",
                    "Löscht den gesamten Dork-Verlauf aus dem Browserspeicher.",
                    "Borra todo el historial de dorks del almacenamiento del navegador.",
                    "从浏览器存储中删除全部 dork 历史。",
                    "Удаляет всю историю дорков из хранилища браузера."
                ],
                "lbl-engines": [
                    "Vælg hvilke søgemaskiner den genererede dork skal åbnes i – én eller flere.",
                    "Choose which search engines the generated dork opens in – one or more.",
                    "Wählen Sie, in welchen Suchmaschinen der Dork geöffnet wird – eine oder mehrere.",
                    "Elija en qué motores de búsqueda se abrirá el dork: uno o más.",
                    "选择要在哪些搜索引擎中打开生成的 dork——可选多个。",
                    "Выберите поисковые системы, в которых откроется дорк — одну или несколько."
                ],
                "btn-engine-all": [
                    "Marker alle søgemaskiner på listen.",
                    "Selects every search engine in the list.",
                    "Wählt alle Suchmaschinen der Liste aus.",
                    "Selecciona todos los motores de la lista.",
                    "选中列表中的所有搜索引擎。",
                    "Отмечает все поисковые системы в списке."
                ],
                "btn-engine-clear": [
                    "Afmarkér alle søgemaskiner og fjern links.",
                    "Deselects all search engines and removes the links.",
                    "Hebt die Auswahl aller Suchmaschinen auf und entfernt die Links.",
                    "Deselecciona todos los motores y elimina los enlaces.",
                    "取消所有搜索引擎的选择并移除链接。",
                    "Снимает выбор со всех поисковых систем и удаляет ссылки."
                ],
"warn-face": [
                    " GDPR: Ansigtssøgning på private personer uden samtykke kan være ulovlig i EU. Brug kun med lovligt formål – fx svindel-efterforskning, offentlige personer eller dit eget billede. Du selv er ansvarlig for brugen.",
                    " GDPR: Face search on private individuals without consent may be illegal in the EU. Use only for a lawful purpose – e.g. fraud investigation, public figures, or your own face. You are responsible for how you use it.",
                    " DSGVO: Gesichtssuche bei Privatpersonen ohne Einwilligung kann in der EU rechtswidrig sein. Nur mit rechtmäßigem Zweck nutzen – z. B. Betrugsuntersuchung, Personen der Öffentlichkeit oder das eigene Gesicht. Die Nutzung liegt in deiner Verantwortung.",
                    " RGPD: Buscar rostros de personas privadas sin consentimiento puede ser ilegal en la UE. Usa solo con fines legítimos: investigación de fraude, figuras públicas o tu propio rostro. El uso es tu responsabilidad.",
                    " GDPR：未经同意搜索私人的人脸在欧盟可能违法。仅用于合法目的——如欺诈调查、公众人物或你自己的照片。使用责任由你承担。",
                    " GDPR: поиск по лицу частных лиц без согласия может быть незаконен в ЕС. Используйте только в законных целях — расследование мошенничества, публичные лица или собственное фото. Ответственность несёте вы."
                ],
                "warn-tracking": [
                    " Din søgning – inkl. domæner og nøgleord – sendes direkte til hver valgt motor, som kan logge og profilere dig. Brug VPN eller Tor ved følsomme søgninger, og vælg kun de motorer, du reelt skal bruge.",
                    " Your query – including domains and keywords – goes directly to every selected engine, which may log and profile you. Use a VPN or Tor for sensitive searches, and select only the engines you actually need.",
                    " Deine Suche – inkl. Domänen und Schlüsselwörter – geht direkt an jede gewählte Maschine, die dich protokollieren und profilieren kann. Nutze VPN oder Tor bei sensiblen Suchen und wähle nur die Maschinen, die du wirklich brauchst.",
                    " Tu búsqueda – dominios y palabras clave incluidos – va directamente a cada motor elegido, que puede registrarte y perfilarte. Usa VPN o Tor en búsquedas sensibles y elige solo los motores que necesites.",
                    " 你的搜索（包括域名和关键词）会直接发送到每个选中的引擎，它们可能会记录并分析你。敏感搜索请使用 VPN 或 Tor，只选择真正需要的引擎。",
                    " Ваш запрос — включая домены и ключевые слова — уходит напрямую в каждый выбранный движок, который может вас логировать и профилировать. Для чувствительных поисков используйте VPN или Tor и выбирайте только нужные движки."
                ],
                                "btn-engine-search": [
                    "Åbner dorken i alle valgte søgemaskiner i nye faner. Tillad popups, hvis browseren spørger.",
                    "Opens the dork in every selected engine in new tabs. Allow popups if the browser asks.",
                    "Öffnet den Dork in allen gewählten Suchmaschinen in neuen Tabs. Pop-ups ggf. erlauben.",
                    "Abre el dork en todos los motores seleccionados en pestañas nuevas. Permita ventanas emergentes.",
                    "在新标签页中打开所选搜索引擎的 dork。如浏览器询问，请允许弹出窗口。",
                    "Открывает дорк во всех выбранных системах в новых вкладках. Разрешите всплывающие окна."
                ],
                "api-proxy": [
                    "Valgfri CORS-proxy (f.eks. https://corsproxy.io/?) så API-kald kan køre fra browseren. Efterlad tom for direkte kald.",
                    "Optional CORS proxy (e.g. https://corsproxy.io/?) so API calls can run from the browser. Leave empty for direct calls.",
                    "Optionaler CORS-Proxy (z. B. https://corsproxy.io/?), damit API-Aufrufe aus dem Browser funktionieren. Leer für direkte Aufrufe.",
                    "Proxy CORS opcional (p. ej. https://corsproxy.io/?) para ejecutar llamadas API desde el navegador. Vacío para llamadas directas.",
                    "可选的 CORS 代理（如 https://corsproxy.io/?），让 API 调用能从浏览器发出。留空则直接调用。",
                    "Необязательный CORS-прокси (например, https://corsproxy.io/?), чтобы API-вызовы работали из браузера. Пусто — прямые вызовы."
                ],
                "key-github": [
                    "Personlig adgangstoken fra GitHub – kræves til Code Search-API'et. Bliver kun brugt i denne session.",
                    "Personal access token from GitHub – required for the Code Search API. Used in this session only.",
                    "Persönliches Zugriffstoken von GitHub – für die Code-Suche-API nötig. Nur in dieser Sitzung verwendet.",
                    "Token de acceso personal de GitHub: necesario para la API de Code Search. Solo se usa en esta sesión.",
                    "GitHub 个人访问令牌——Code Search API 必需，仅本次会话中使用。",
                    "Персональный токен GitHub — нужен для Code Search API. Используется только в этой сессии."
                ],
                "key-shodan": [
                    "API-nøgle fra shodan.io – findes under 'Account' i din Shodan-profil. Bruges kun lokalt.",
                    "API key from shodan.io – found under 'Account' in your Shodan profile. Used locally only.",
                    "API-Schlüssel von shodan.io – unter 'Account' im Shodan-Profil. Wird nur lokal verwendet.",
                    "Clave API de shodan.io: en 'Account' de su perfil de Shodan. Solo uso local.",
                    "来自 shodan.io 的 API 密钥——在 Shodan 账户页获取，仅在本地使用。",
                    "API-ключ с shodan.io — в разделе 'Account' профиля. Используется только локально."
                ],
                "key-censys": [
                    "Censys API-hemmelighed i formatet 'ID:secret' – findes under 'API' på censys.io.",
                    "Censys API secret in 'ID:secret' format – found under 'API' on censys.io.",
                    "Censys-API-Geheimnis im Format 'ID:secret' – unter 'API' auf censys.io.",
                    "Secreto API de Censys con formato 'ID:secret': en 'API' de censys.io.",
                    "Censys API 密钥，格式为 'ID:secret'——在 censys.io 的 'API' 页获取。",
                    "Секрет Censys API в формате 'ID:secret' — в разделе 'API' на censys.io."
                ],
                "key-sectrails": [
                    "API-nøgle fra SecurityTrails – giver adgang til subdomæne-opslag.",
                    "API key from SecurityTrails – enables subdomain lookups.",
                    "API-Schlüssel von SecurityTrails – ermöglicht Subdomain-Abfragen.",
                    "Clave API de SecurityTrails: habilita búsquedas de subdominios.",
                    "SecurityTrails 的 API 密钥——用于子域名查询。",
                    "API-ключ SecurityTrails — для поиска поддоменов."
                ],
                "key-fofa": [
                    "FOFA-legitimation i formatet 'email|API-nøgle' fra din FOFA-konto.",
                    "FOFA credentials in 'email|API key' format from your FOFA account.",
                    "FOFA-Zugangsdaten im Format 'E-Mail|API-Schlüssel' aus Ihrem FOFA-Konto.",
                    "Credenciales FOFA con formato 'email|clave' de su cuenta FOFA.",
                    "FOFA 凭据，格式为 'email|API密钥'，来自您的 FOFA 账户。",
                    "Учётные данные FOCA в формате 'email|API-ключ' из вашего аккаунта FOFA."
                ],
                "key-zoomeye": [
                    "API-nøgle fra ZoomEye – giver adgang til deres enheds- og tjenestesøgning.",
                    "API key from ZoomEye – enables their device and service search.",
                    "API-Schlüssel von ZoomEye – für Geräte- und Dienstsuche.",
                    "Clave API de ZoomEye: habilita la búsqueda de dispositivos y servicios.",
                    "ZoomEye 的 API 密钥——用于设备和服务搜索。",
                    "API-ключ ZoomEye — для поиска устройств и сервисов."
                ],
                "key-leakix": [
                    "API-nøgle fra LeakIX – kræves til udvidede læk-søgninger.",
                    "API key from LeakIX – required for extended leak searches.",
                    "API-Schlüssel von LeakIX – für erweiterte Leak-Suchen erforderlich.",
                    "Clave API de LeakIX: necesaria para búsquedas de fugas ampliadas.",
                    "LeakIX 的 API 密钥——扩展泄露搜索所必需。",
                    "API-ключ LeakIX — нужен для расширенного поиска утечек."
                ],
                "key-virustotal": [
                    "API-nøgle fra VirusTotal – bruges til domæne-reputations-opslag.",
                    "API key from VirusTotal – used for domain reputation lookups.",
                    "API-Schlüssel von VirusTotal – für Domänen-Reputationsabfragen.",
                    "Clave API de VirusTotal: para consultas de reputación de dominios.",
                    "VirusTotal 的 API 密钥——用于域名信誉查询。",
                    "API-ключ VirusTotal — для проверки репутации доменов."
                ],
                "api-provider-select": [
                    "Vælger hvilken API der køres, når du trykker 'Udfør Live API Søgning'.",
                    "Chooses which API runs when you press 'Execute Live API Search'.",
                    "Bestimmt, welche API bei 'Suche ausführen' läuft.",
                    "Elige qué API se ejecuta al pulsar 'Ejecutar Búsqueda API'.",
                    "选择点击“执行实时 API 搜索”时运行的 API。",
                    "Выбирает, какой API выполняется при нажатии «Выполнить поиск API»."
                ],
                "btn-run-api": [
                    "Kører den genererede dork mod den valgte API og viser resultaterne live.",
                    "Runs the generated dork against the selected API and shows the results live.",
                    "Führt den Dork gegen die gewählte API aus und zeigt die Ergebnisse live.",
                    "Ejecuta el dork contra la API seleccionada y muestra los resultados en vivo.",
                    "针对所选 API 运行生成的 dork，并实时显示结果。",
                    "Выполняет дорк против выбранного API и показывает результаты в реальном времени."
                ],
                "api-filter-input": [
                    "Filtrér live-resultaterne: skriv et ord eller et gyldigt RegEx-udtryk.",
                    "Filter the live results: type a word or a valid regex.",
                    "Ergebnisse filtern: Wort oder gültigen RegEx eingeben.",
                    "Filtre los resultados: escriba una palabra o un RegEx válido.",
                    "筛选实时结果：输入一个词或合法的正则表达式。",
                    "Фильтрует результаты: введите слово или корректное регулярное выражение."
                ],
                "chart": [
                    "Donut-diagram over antallet af resultater fra den seneste API-kørsel.",
                    "Doughnut chart of the result count from the latest API run.",
                    "Ringdiagram mit der Anzahl der Ergebnisse des letzten API-Laufs.",
                    "Gráfico de dona con el número de resultados de la última ejecución.",
                    "显示最近一次 API 查询结果数量的环形图。",
                    "Круговая диаграмма с числом результатов последнего API-запроса."
                ],
                "tool-input": [
                    "Indsæt rå tekst, URL, Base64 eller en JWT her – værktøjerne til højre analyserer indholdet.",
                    "Paste raw text, a URL, Base64 or a JWT here – the tools on the right analyse the content.",
                    "Fügen Sie hier Rohtext, URL, Base64 oder JWT ein – die Werkzeuge rechts analysieren den Inhalt.",
                    "Pegue aquí texto, URL, Base64 o JWT: las herramientas de la derecha lo analizan.",
                    "在此粘贴原始文本、URL、Base64 或 JWT——右侧工具会分析内容。",
                    "Вставьте сюда текст, URL, Base64 или JWT — инструменты справа проанализируют содержимое."
                ],
                "tool-output": [
                    "Resultatet af det valgte værktøj vises her – skrivebeskyttet, men kan markeres og kopieres.",
                    "The result of the selected tool appears here – read-only, but selectable and copyable.",
                    "Das Ergebnis des gewählten Werkzeugs erscheint hier – schreibgeschützt, aber kopierbar.",
                    "El resultado de la herramienta elegida aparece aquí: solo lectura, pero se puede copiar.",
                    "所选工具的结果显示在此处——只读，但可选择和复制。",
                    "Результат выбранного инструмента появится здесь — только для чтения, но можно скопировать."
                ],
                "tool-tempmail": [
                    "Åbner 10minutemail.com i en ny fane – en midlertidig indbakke, der udløber efter 10 minutter. Ingen data fra appen sendes med.",
                    "Opens 10minutemail.com in a new tab – a temporary inbox that expires after 10 minutes. No app data is sent with it.",
                    "Öffnet 10minutemail.com in einem neuen Tab – ein temporäres Postfach, das nach 10 Minuten abläuft. Es werden keine App-Daten übermittelt.",
                    "Abre 10minutemail.com en una pestaña nueva: una bandeja temporal que caduca a los 10 minutos. No se envían datos de la app.",
                    "在新标签页打开 10minutemail.com——一个 10 分钟后过期的临时收件箱。不会随附任何应用数据。",
                    "Открывает 10minutemail.com в новой вкладке — временный почтовый ящик, который истекает через 10 минут. Данные приложения не передаются."
                ],
                "tool-urlEncode": [
                    "Koder teksten, så den kan bruges sikkert i en URL (mellemrum bliver %20 osv.).",
                    "Encodes the text so it can be used safely in a URL (spaces become %20 etc.).",
                    "Kodiert den Text URL-sicher (Leerzeichen werden zu %20 usw.).",
                    "Codifica el texto para usarlo en una URL (los espacios se vuelven %20, etc.).",
                    "对文本进行 URL 编码，使其可安全用于 URL（空格变为 %20 等）。",
                    "Кодирует текст для безопасного использования в URL (пробелы станут %20 и т.д.)."
                ],
                "tool-urlDecode": [
                    "Oversætter URL-kodet tekst tilbage til læsbar form.",
                    "Turns URL-encoded text back into readable form.",
                    "Wandelt URL-kodierten Text zurück in lesbarer Form.",
                    "Convierte texto codificado en URL de vuelta a forma legible.",
                    "将 URL 编码的文本还原为可读形式。",
                    "Преобразует URL-кодированный текст обратно в читаемый вид."
                ],
                "tool-base64Encode": [
                    "Koder teksten som Base64 – understøtter også æøå og andre Unicode-tegn.",
                    "Encodes the text as Base64 – supports æøå and other Unicode characters too.",
                    "Kodiert den Text als Base64 – auch mit äöü und anderen Unicode-Zeichen.",
                    "Codifica el texto como Base64: admite ñ, acentos y otros caracteres Unicode.",
                    "将文本编码为 Base64——支持 Unicode 字符（包括中文）。",
                    "Кодирует текст в Base64 — поддерживает Unicode-символы."
                ],
                "tool-base64Decode": [
                    "Dekoder Base64 tilbage til almindelig tekst.",
                    "Decodes Base64 back into plain text.",
                    "Dekodiert Base64 zurück in normalen Text.",
                    "Decodifica Base64 de vuelta a texto normal.",
                    "将 Base64 解码为普通文本。",
                    "Декодирует Base64 обратно в обычный текст."
                ],
                "tool-jwt": [
                    "Viser header og payload fra en JWT (xxx.yyy.zzz) i læsbar JSON – verificerer ikke signaturen.",
                    "Shows the header and payload of a JWT (xxx.yyy.zzz) as readable JSON – does not verify the signature.",
                    "Zeigt Header und Payload eines JWTs als lesbares JSON – die Signatur wird nicht geprüft.",
                    "Muestra el header y payload de un JWT como JSON legible: no verifica la firma.",
                    "以可读 JSON 显示 JWT 的头部和载荷——不验证签名。",
                    "Показывает заголовок и payload JWT в виде JSON — подпись не проверяется."
                ],
                "tool-ips": [
                    "Finder alle unikke IPv4-adresser i input-teksten og viser dem som liste.",
                    "Finds all unique IPv4 addresses in the input and lists them.",
                    "Findet alle eindeutigen IPv4-Adressen in der Eingabe und listet sie.",
                    "Encuentra todas las direcciones IPv4 únicas en la entrada y las lista.",
                    "查找输入中所有唯一的 IPv4 地址并列出。",
                    "Находит все уникальные IPv4-адреса во вводе и перечисляет их."
                ],
                "tool-emails": [
                    "Finder alle unikke e-mailadresser i input-teksten og viser dem som liste.",
                    "Finds all unique email addresses in the input and lists them.",
                    "Findet alle eindeutigen E-Mail-Adressen in der Eingabe und listet sie.",
                    "Encuentra todos los correos electrónicos únicos en la entrada.",
                    "查找输入中所有唯一的电子邮箱并列出。",
                    "Находит все уникальные email-адреса во вводе."
                ],
                "tool-subs": [
                    "Finder alle unikke domæner og subdomæner i input-teksten og viser dem som liste.",
                    "Finds all unique domains and subdomains in the input and lists them.",
                    "Findet alle eindeutigen Domänen und Subdomänen in der Eingabe.",
                    "Encuentra todos los dominios y subdominios únicos en la entrada.",
                    "查找输入中所有唯一的域名和子域名并列出。",
                    "Находит все уникальные домены и поддомены во вводе."
                ],
                "tool-urls": [
                    "Finder alle unikke http/https-URL'er i input-teksten.",
                    "Finds all unique http/https URLs in the input.",
                    "Findet alle eindeutigen http/https-URLs in der Eingabe.",
                    "Encuentra todas las URLs http/https únicas en la entrada.",
                    "查找输入中所有唯一的 http/https URL。",
                    "Находит все уникальные http/https-URL во вводе."
                ],
                "tool-ipv6": [
                    "Finder unikke IPv6-adresser og filtrerer MAC-adresser og klokkeslæt fra.",
                    "Finds unique IPv6 addresses and filters out MAC addresses and clock times.",
                    "Findet eindeutige IPv6-Adressen und filtert MAC-Adressen und Uhrzeiten aus.",
                    "Encuentra direcciones IPv6 únicas y descarta MAC y horas.",
                    "查找唯一的 IPv6 地址，并过滤掉 MAC 地址和时间。",
                    "Находит уникальные IPv6-адреса, отсеивая MAC-адреса и время."
                ],
                "tool-cidrs": [
                    "Finder alle unikke CIDR-netværksranges (f.eks. 192.168.1.0/24) i input-teksten.",
                    "Finds all unique CIDR network ranges (e.g. 192.168.1.0/24) in the input.",
                    "Findet alle eindeutigen CIDR-Netzwerkbereiche (z.B. 192.168.1.0/24) in der Eingabe.",
                    "Encuentra todos los rangos CIDR únicos (p. ej. 192.168.1.0/24) en la entrada.",
                    "查找输入中所有唯一的 CIDR 网段（如 192.168.1.0/24）。",
                    "Находит все уникальные CIDR-диапазоны (напр. 192.168.1.0/24) во вводе."
                ],
                "tool-mac": [
                    "Finder alle unikke MAC-adresser (med kolon eller bindestreg) i input-teksten.",
                    "Finds all unique MAC addresses (colon or hyphen notation) in the input.",
                    "Findet alle eindeutigen MAC-Adressen (mit Doppelpunkt oder Bindestrich).",
                    "Encuentra todas las direcciones MAC únicas (con dos puntos o guion).",
                    "查找输入中所有唯一的 MAC 地址（冒号或连字符格式）。",
                    "Находит все уникальные MAC-адреса (через двоеточие или дефис)."
                ],
                "tool-hashes": [
                    "Finder unikke hash-værdier: MD5 (32), SHA-1 (40), SHA-256 (64) og SHA-512 (128) hex-tegn.",
                    "Finds unique hash values: MD5 (32), SHA-1 (40), SHA-256 (64) and SHA-512 (128) hex chars.",
                    "Findet eindeutige Hash-Werte: MD5 (32), SHA-1 (40), SHA-256 (64) und SHA-512 (128) Hex-Zeichen.",
                    "Encuentra hashes únicos: MD5 (32), SHA-1 (40), SHA-256 (64) y SHA-512 (128) hex.",
                    "查找唯一的哈希值：MD5（32）、SHA-1（40）、SHA-256（64）和 SHA-512（128）位十六进制。",
                    "Находит уникальные хэши: MD5 (32), SHA-1 (40), SHA-256 (64) и SHA-512 (128) hex-символов."
                ],
                "tool-jwts": [
                    "Finder hele JWT-tokens (eyJ...) i input-teksten – brug JWT Decoder til at læse dem.",
                    "Finds full JWT tokens (eyJ...) in the input – use the JWT Decoder to read them.",
                    "Findet vollständige JWT-Tokens (eyJ...) – mit dem JWT-Decoder lesbar machen.",
                    "Encuentra tokens JWT completos (eyJ...) – usa el JWT Decoder para leerlos.",
                    "查找完整的 JWT 令牌（eyJ...）——用 JWT Decoder 解读。",
                    "Находит полные JWT-токены (eyJ...) — читайте их через JWT Decoder."
                ],
                "tool-keys": [
                    "Finder kendte API-nøgle-formater: AWS (AKIA/ASIA), Google (AIza), Slack (xox), GitHub (ghp), Stripe m.fl.",
                    "Finds known API key formats: AWS (AKIA/ASIA), Google (AIza), Slack (xox), GitHub (ghp), Stripe etc.",
                    "Findet bekannte API-Schlüsselformate: AWS (AKIA/ASIA), Google (AIza), Slack (xox), GitHub (ghp), Stripe u.a.",
                    "Encuentra formatos de claves API conocidos: AWS (AKIA/ASIA), Google (AIza), Slack (xox), GitHub (ghp), Stripe, etc.",
                    "查找常见 API 密钥格式：AWS（AKIA/ASIA）、Google（AIza）、Slack（xox）、GitHub（ghp）、Stripe 等。",
                    "Находит известные форматы API-ключей: AWS (AKIA/ASIA), Google (AIza), Slack (xox), GitHub (ghp), Stripe и др."
                ],
                "tool-uuids": [
                    "Finder alle unikke UUID'er/GUID'er (8-4-4-4-12 format) i input-teksten.",
                    "Finds all unique UUIDs/GUIDs (8-4-4-4-12 format) in the input.",
                    "Findet alle eindeutigen UUIDs/GUIDs (8-4-4-4-12-Format) in der Eingabe.",
                    "Encuentra todos los UUID/GUID únicos (formato 8-4-4-4-12) en la entrada.",
                    "查找输入中所有唯一的 UUID/GUID（8-4-4-4-12 格式）。",
                    "Находит все уникальные UUID/GUID (формат 8-4-4-4-12) во вводе."
                ],
                "tool-b64": [
                    "Finder kandidater for Base64-strenge (min. 24 tegn) – brug Base64 Decode til at afkode dem.",
                    "Finds Base64 string candidates (min. 24 chars) – use Base64 Decode to decode them.",
                    "Findet Base64-Kandidaten (mind. 24 Zeichen) – mit Base64 Decode dekodieren.",
                    "Encuentra cadenas Base64 candidatas (mín. 24 caracteres) – decodifícalas con Base64 Decode.",
                    "查找疑似 Base64 字符串（至少 24 个字符）——用 Base64 Decode 解码。",
                    "Находит кандидатов в Base64-строки (мин. 24 символа) — декодируйте через Base64 Decode."
                ],
                "tool-paths": [
                    "Finder filstier: Unix (/...), Windows (C:\\...) og home-stier (~/...).",
                    "Finds file paths: Unix (/...), Windows (C:\\...) and home paths (~/...).",
                    "Findet Dateipfade: Unix (/...), Windows (C:\\...) und Home-Pfade (~/...).",
                    "Encuentra rutas de archivos: Unix (/...), Windows (C:\\...) y rutas home (~/...).",
                    "查找文件路径：Unix（/...）、Windows（C:\\...）和 home 路径（~/...）。",
                    "Находит пути файлов: Unix (/...), Windows (C:\\...) и домашние пути (~/...)."
                ],
                "tool-phones": [
                    "Finder telefonnumre (8-cifret dansk format eller med landekode) og udelader datoer.",
                    "Finds phone numbers (8-digit Danish format or with country code) and skips dates.",
                    "Findet Telefonnummern (8-stelliges dänisches Format oder mit Landesvorwahl), Datum ausgenommen.",
                    "Encuentra números de teléfono (8 dígitos daneses o con prefijo) y descarta fechas.",
                    "查找电话号码（丹麦 8 位格式或含国家码），排除日期。",
                    "Находит номера телефонов (8-значный датский формат или с кодом страны), исключая даты."
                ],
                "tool-dates": [
                    "Finder datoer i formaterne YYYY-MM-DD, DD/MM/YYYY, DD.MM.YYYY og YYYY/MM/DD.",
                    "Finds dates in YYYY-MM-DD, DD/MM/YYYY, DD.MM.YYYY and YYYY/MM/DD formats.",
                    "Findet Datumsangaben in den Formaten JJJJ-MM-TT, TT/MM/JJJJ, TT.MM.JJJJ und JJJJ/MM/TT.",
                    "Encuentra fechas en los formatos AAAA-MM-DD, DD/MM/AAAA, DD.MM.AAAA y AAAA/MM/DD.",
                    "查找日期：YYYY-MM-DD、DD/MM/YYYY、DD.MM.YYYY 和 YYYY/MM/DD 格式。",
                    "Находит даты в форматах ГГГГ-ММ-ДД, ДД/ММ/ГГГГ, ДД.ММ.ГГГГ и ГГГГ/ММ/ДД."
                ],
                "tool-iban": [
                    "Finder alle unikke IBAN-numre (landekode + kontrolcifre + kontonummer) i input-teksten.",
                    "Finds all unique IBAN numbers (country code + check digits + account number) in the input.",
                    "Findet alle eindeutigen IBAN-Nummern (Ländercode + Prüfziffern + Kontonummer) in der Eingabe.",
                    "Encuentra todos los números IBAN únicos (código de país + dígitos de control + cuenta).",
                    "查找输入中所有唯一的 IBAN 账号（国家码 + 校验位 + 账号）。",
                    "Находит все уникальные номера IBAN (код страны + контрольные цифры + счёт)."
                ],
                "tool-btc": [
                    "Finder Bitcoin-adresser (bc1... SegWit samt ældre 1.../3... formater).",
                    "Finds Bitcoin addresses (bc1... SegWit as well as legacy 1.../3... formats).",
                    "Findet Bitcoin-Adressen (bc1... SegWit sowie ältere 1.../3...-Formate).",
                    "Encuentra direcciones Bitcoin (bc1... SegWit y formatos antiguos 1.../3...).",
                    "查找比特币地址（bc1... SegWit 以及旧版 1.../3... 格式）。",
                    "Находит Bitcoin-адреса (bc1... SegWit и старые форматы 1.../3...)."
                ],
                "tool-custom": [
                    "Kører din egen RegEx fra feltet ovenfor på input-teksten – med globalt flag og deduplikering.",
                    "Runs your own RegEx from the field above on the input – with global flag and deduplication.",
                    "Führt Ihre eigene RegEx aus dem Feld oben aus – mit globalem Flag und Deduplizierung.",
                    "Ejecuta tu propia RegEx del campo superior sobre la entrada – con flag global y sin duplicados.",
                    "用上方输入框中的自定义正则匹配文本——全局匹配并去重。",
                    "Запускает ваш RegEx из поля выше — глобально, с удалением дубликатов."
                ],
                "tool-customregex": [
                    "Skriv din egen RegEx her, f.eks. \\bVERSION_[0-9]+\\b. Tryk Enter eller knappen for at køre.",
                    "Type your own RegEx here, e.g. \\bVERSION_[0-9]+\\b. Press Enter or the button to run.",
                    "Geben Sie hier Ihre eigene RegEx ein, z.B. \\bVERSION_[0-9]+\\b. Enter oder Button zum Starten.",
                    "Escribe aquí tu propia RegEx, p. ej. \\bVERSION_[0-9]+\\b. Enter o el botón para ejecutar.",
                    "在此输入自定义正则，例如 \\bVERSION_[0-9]+\\b。按 Enter 或按钮运行。",
                    "Введите свой RegEx, напр. \\bVERSION_[0-9]+\\b. Enter или кнопка для запуска."
                ],
                "tab-geo-tip": [
                    "Geolokation af IP'er og domæner, fælles kort, batch-opslag, reverse DNS og CIDR-beregner.",
                    "Geolocate IPs and domains, shared map, batch lookups, reverse DNS and CIDR calculator.",
                    "Geolokation von IPs und Domänen, gemeinsame Karte, Batch-Suchen, Reverse DNS und CIDR-Rechner.",
                    "Geolocaliza IPs y dominios, mapa compartido, búsquedas por lotes, DNS inverso y calculadora CIDR.",
                    "对 IP 和域名进行地理定位，含共享地图、批量查询、反向 DNS 和 CIDR 计算器。",
                    "Геолокация IP и доменов, общая карта, пакетный поиск, обратный DNS и CIDR-калькулятор."
                ],
                "gt-tip-lookup": [
                    "Slår IP eller domæne op via en kæde af gratis tjenester (ip-api.com, ipwho.is, freeipapi.com, ipapi.co) med automatisk fallback – også hvis én er blokeret.",
                    "Looks up IP or domain via a chain of free services (ip-api.com, ipwho.is, freeipapi.com, ipapi.co) with automatic fallback – even if one is blocked.",
                    "Schlägt IP oder Domäne über eine Kette kostenloser Dienste (ip-api.com, ipwho.is, freeipapi.com, ipapi.co) mit automatischem Fallback nach – auch wenn einer blockiert ist.",
                    "Busca IP o dominio vía una cadena de servicios gratuitos (ip-api.com, ipwho.is, freeipapi.com, ipapi.co) con fallback automático – incluso si uno está bloqueado.",
                    "通过免费服务链（ip-api.com、ipwho.is、freeipapi.com、ipapi.co）查询 IP 或域名，自动回退——即使某个服务被屏蔽也能继续。",
                    "Ищет IP или домен через цепочку бесплатных сервисов (ip-api.com, ipwho.is, freeipapi.com, ipapi.co) с автоматическим переходом – даже если один заблокирован."
                ],
                "gt-tip-myip": [
                    "Finder din egen offentlige IPs cirka-placering og lægger den på kortet.",
                    "Finds your own public IP's approximate location and puts it on the map.",
                    "Findet den ungefähren Standort Ihrer eigenen öffentlichen IP und setzt ihn auf die Karte.",
                    "Encuentra la ubicación aproximada de tu IP pública y la pone en el mapa.",
                    "查询你自己公网 IP 的大致位置并标在地图上。",
                    "Находит приблизительное местоположение вашего публичного IP и отмечает на карте."
                ],
                "gt-tip-clear": [
                    "Fjerner alle markører og gemte resultater – kortet starter forfra.",
                    "Removes all markers and stored results – the map starts fresh.",
                    "Entfernt alle Marker und gespeicherten Ergebnisse – die Karte startet neu.",
                    "Elimina todos los marcadores y resultados guardados – el mapa vuelve a empezar.",
                    "移除所有标记和已保存的结果——地图重新开始。",
                    "Удаляет все метки и сохранённые результаты — карта начинается заново."
                ],
                "gt-tip-batch": [
                    "Slår alle IP'er/domæner op parallelt, viser resultatliste og sætter alle på kortet på én gang.",
                    "Looks up all IPs/domains in parallel, shows a result list and pins them all on the map at once.",
                    "Schlägt alle IPs/Domänen parallel nach, zeigt eine Ergebnisliste und setzt alle auf einmal auf die Karte.",
                    "Busca todas las IP/dominios en paralelo, muestra la lista y los fija todos en el mapa.",
                    "并行查询所有 IP/域名，显示结果列表并一次性全部标到地图上。",
                    "Ищет все IP/домены параллельно, показывает список и отмечает их все на карте сразу."
                ],
                "gt-tip-export": [
                    "Eksporterer alle gemte resultater (også fra batch) som CSV til regneark eller JSON til videre bearbejdning.",
                    "Exports all stored results (also from batch) as CSV for spreadsheets or JSON for further processing.",
                    "Exportiert alle gespeicherten Ergebnisse (auch aus Batch) als CSV für Tabellen oder JSON.",
                    "Exporta todos los resultados guardados (también por lotes) como CSV o JSON.",
                    "将所有已保存的结果（包括批量）导出为 CSV 或 JSON。",
                    "Экспортирует все сохранённые результаты (в т.ч. пакетные) в CSV или JSON."
                ],
                "gt-tip-revdns": [
                    "Finder hostname (PTR-record) bag en IP-adresse via Google DNS – nyttigt ved OSINT og log-analyse.",
                    "Finds the hostname (PTR record) behind an IP address via Google DNS – useful for OSINT and log analysis.",
                    "Findet den Hostnamen (PTR-Record) hinter einer IP über Google DNS – nützlich für OSINT und Log-Analyse.",
                    "Encuentra el hostname (registro PTR) de una IP vía Google DNS – útil para OSINT y análisis de logs.",
                    "通过 Google DNS 查询 IP 地址对应的主机名（PTR 记录）——适用于 OSINT 和日志分析。",
                    "Находит имя хоста (PTR-запись) за IP-адресом через Google DNS — полезно для OSINT и анализа логов."
                ],
                "gt-tip-cidr": [
                    "Beregner netværksadresse, subnetmaske, host-range og antal brugbare hosts for et CIDR-netværk – lokalt, uden netopslag.",
                    "Calculates network address, subnet mask, host range and usable host count for a CIDR network – locally, no lookups.",
                    "Berechnet Netzadresse, Subnetzmaske, Host-Bereich und nutzbare Hosts für ein CIDR-Netz – lokal, ohne Abfragen.",
                    "Calcula dirección de red, máscara, rango de hosts y hosts utilizables de una red CIDR – localmente.",
                    "为 CIDR 网段计算网络地址、子网掩码、主机范围和可用主机数——纯本地计算。",
                    "Вычисляет адрес сети, маску, диапазон хостов и их количество для CIDR — локально, без запросов."
                ],
                "gt-tip-dist": [
                    "Beregner great-circle-afstanden mellem to koordinater i km, miles og sømil.",
                    "Calculates the great-circle distance between two coordinates in km, miles and nautical miles.",
                    "Berechnet die Great-Circle-Distanz zwischen zwei Koordinaten in km, Meilen und Seemeilen.",
                    "Calcula la distancia ortodrómica entre dos coordenadas en km, millas y millas náuticas.",
                    "计算两坐标之间的大圆距离，单位为公里、英里和海里。",
                    "Вычисляет ортодромическое расстояние между координатами в км, милях и морских милях."
                ],
                "gt-tip-net": [
                    "Geolokation og kort kræver internetadgang: opslag går via ipwho.is og dns.google, og kortfliser hentes fra OpenStreetMap. Kør HTML-filen lokalt i din browser – uden netværksadgang (f.eks. i en sandbox eller offline preview) vises kortet ikke, men CIDR-beregner og afstands-beregning virker stadig.",
                    "Geolocation and the map require internet access: lookups go through ipwho.is and dns.google, and map tiles come from OpenStreetMap. Run the HTML file locally in your browser – without network access (e.g. in a sandbox or offline preview) the map won't show, but the CIDR calculator and distance tool still work.",
                    "Geolokation und Karte benötigen Internetzugang: Abfragen laufen über ipwho.is und dns.google, Kartenkacheln kommen von OpenStreetMap. Öffnen Sie die HTML-Datei lokal im Browser – ohne Netzwerk (z.B. in einer Sandbox) erscheint die Karte nicht, aber CIDR-Rechner und Abstandsrechner funktionieren weiterhin.",
                    "La geolocalización y el mapa requieren acceso a internet: las consultas van vía ipwho.is y dns.google, y las teselas del mapa provienen de OpenStreetMap. Abre el archivo HTML localmente en tu navegador – sin red (p. ej. en un sandbox) el mapa no aparece, pero la calculadora CIDR y la herramienta de distancia siguen funcionando.",
                    "地理定位和地图需要联网：查询通过 ipwho.is 和 dns.google 进行，地图瓦片来自 OpenStreetMap。请在浏览器中本地打开 HTML 文件——无网络时（如沙盒或离线预览）地图不会显示，但 CIDR 计算器和距离计算仍然可用。",
                    "Геолокация и карта требуют доступа в интернет: запросы идут через ipwho.is и dns.google, а плитки карты — с OpenStreetMap. Откройте HTML-файл локально в браузере — без сети (напр. в песочнице) карта не покажется, но CIDR-калькулятор и расчёт расстояния по-прежнему работают."
                ],
                "eng-google": [
                    "Verdens største søgemaskine – understøtter alle dork-operatorer bedst.",
                    "The world's largest search engine – supports all dork operators best.",
                    "Die größte Suchmaschine – unterstützt alle Dork-Operatoren am besten.",
                    "El mayor buscador del mundo: mejor soporte de operadores dork.",
                    "全球最大的搜索引擎——对 dork 运算符支持最完整。",
                    "Крупнейшая поисковая система — лучшая поддержка дорк-операторов."
                ],
                "eng-bing": [
                    "Microsofts søgemaskine – forstår de fleste dork-operatorer.",
                    "Microsoft's search engine – understands most dork operators.",
                    "Microsofts Suchmaschine – versteht die meisten Dork-Operatoren.",
                    "El buscador de Microsoft: entiende la mayoría de los operadores dork.",
                    "微软的搜索引擎——支持大多数 dork 运算符。",
                    "Поисковик Microsoft — понимает большинство дорк-операторов."
                ],
                "eng-duckduckgo": [
                    "Privatlivsvenlig søgemaskine uden sporing – understøtter grundlæggende operatorer.",
                    "Privacy-friendly search engine without tracking – supports basic operators.",
                    "Datenschutzfreundliche Suchmaschine ohne Tracking – unterstützt grundlegende Operatoren.",
                    "Buscador privado sin rastreo: admite operadores básicos.",
                    "注重隐私、不追踪的搜索引擎——支持基本运算符。",
                    "Приватная поисковая система без слежки — базовые операторы."
                ],
                "eng-yandex": [
                    "Russisk søgemaskine – ofte god til filer og østeuropæiske resultater.",
                    "Russian search engine – often strong for files and Eastern European results.",
                    "Russische Suchmaschine – oft stark bei Dateien und osteuropäischen Ergebnissen.",
                    "Buscador ruso: suele ser bueno para archivos y resultados de Europa del Este.",
                    "俄罗斯搜索引擎——常用于查找文件和东欧结果。",
                    "Российский поиск — часто хорош для файлов и восточноевропейских результатов."
                ],
                "eng-shodan": [
                    "Søgemaskine for internetconnectede enheder – site: konverteres automatisk til hostname:.",
                    "Search engine for internet-connected devices – site: is auto-converted to hostname:.",
                    "Suchmaschine für internetgebundene Geräte – site: wird zu hostname: konvertiert.",
                    "Buscador de dispositivos conectados: site: se convierte en hostname:.",
                    "联网设备搜索引擎——site: 会自动转换为 hostname:。",
                    "Поиск подключённых устройств — site: автоматически меняется на hostname:."
                ],
                "eng-censys": [
                    "Søger enheder og certifikater på tværs af internettet – site: konverteres til services.dns.domain:.",
                    "Searches devices and certificates across the internet – site: becomes services.dns.domain:.",
                    "Durchsucht Geräte und Zertifikate im Internet – site: wird zu services.dns.domain:.",
                    "Busca dispositivos y certificados en internet: site: se convierte en services.dns.domain:.",
                    "搜索互联网上的设备和证书——site: 会转换为 services.dns.domain:。",
                    "Ищет устройства и сертификаты — site: превращается в services.dns.domain:."
                ],
                "eng-github": [
                    "Søger i offentlig kildekode på GitHub – godt til lækkede secrets i kode.",
                    "Searches public source code on GitHub – good for leaked secrets in code.",
                    "Durchsucht öffentlichen Code auf GitHub – gut für geleakte Secrets.",
                    "Busca código público en GitHub: útil para secretos filtrados.",
                    "搜索 GitHub 上的公开源代码——适合查找代码中泄露的密钥。",
                    "Ищет в открытом коде GitHub — хорошо для утечек секретов."
                ],
                "eng-wayback": [
                    "Internets arkiv – viser historiske versioner og slettede sider.",
                    "The internet's archive – shows historical versions and deleted pages.",
                    "Das Archiv des Internets – historische Versionen und gelöschte Seiten.",
                    "El archivo de internet: versiones históricas y páginas eliminadas.",
                    "互联网档案馆——显示历史版本和已删除的页面。",
                    "Архив интернета — исторические версии и удалённые страницы."
                ],
                "eng-crtsh": [
                    "Gratis certificate transparency-log – viser alle SSL-certifikater og subdomæner for et domæne.",
                    "Free certificate transparency log – shows all SSL certificates and subdomains for a domain.",
                    "Kostenloses CT-Log – zeigt alle SSL-Zertifikate und Subdomänen einer Domäne.",
                    "Registro de transparencia gratuito: certificados SSL y subdominios de un dominio.",
                    "免费的证书透明度日志——显示域名的所有 SSL 证书和子域名。",
                    "Бесплатный CT-лог — все SSL-сертификаты и поддомены домена."
                ],
                "eng-binaryedge": [
                    "BGP.he.net (Hurricane Electric) - IP-, ASN- og ruteopslag. IP-adresse eller domaene som soegeord.",
                    "BGP.he.net (Hurricane Electric) - IP, ASN and route lookups. IP address or domain as query.",
                    "BGP.he.net (Hurricane Electric) - IP-, ASN- und Routingsuche. IP-Adresse oder Domain als Suchbegriff.",
                    "BGP.he.net (Hurricane Electric) - busqueda de IP, ASN y rutas. IP o dominio como consulta.",
                    "BGP.he.net（Hurricane Electric）- IP、ASN 和路由查询。支持 IP 地址或域名。",
                    "BGP.he.net (Hurricane Electric) - поиск по IP, ASN и маршрутам. IP-адрес или домен.",
                ],
                "eng-fofa": [
                    "Kinesisk aktiv-søgemaskine – forespørgslen sendes Base64-kodet (qbase64).",
                    "Chinese asset search engine – the query is sent Base64-encoded (qbase64).",
                    "Chinesische Asset-Suche – die Abfrage wird Base64-kodiert gesendet (qbase64).",
                    "Buscador chino de activos: la consulta se envía en Base64 (qbase64).",
                    "中国资产搜索引擎——查询会以 Base64 编码发送（qbase64）。",
                    "Китайский поиск активов — запрос отправляется в Base64 (qbase64)."
                ],
                "eng-zoomeye": [
                    "Kinesisk enheds- og tjenestesøgning, i stil med Shodan.",
                    "Chinese device and service search engine, similar to Shodan.",
                    "Chinesische Geräte- und Dienstsuche, ähnlich wie Shodan.",
                    "Buscador chino de dispositivos y servicios, similar a Shodan.",
                    "中国的设备与服务搜索引擎，类似 Shodan。",
                    "Китайский поиск устройств и сервисов, аналог Shodan."
                ],
                "eng-leakix": [
                    "Søgemaskine for lækkede tjenester, konfigurationer og sårbarheder.",
                    "Search engine for leaked services, configurations and vulnerabilities.",
                    "Suchmaschine für geleakte Dienste, Konfigurationen und Schwachstellen.",
                    "Buscador de servicios, configuraciones y vulnerabilidades filtradas.",
                    "搜索泄露服务、配置和漏洞的引擎。",
                    "Поиск утечек сервисов, конфигураций и уязвимостей."
                ],
                "eng-mailru": [
                    "Russisk søgemaskine – alternativ til Yandex for ru-sprogresultater.",
                    "Russian search engine – a Yandex alternative for Russian-language results.",
                    "Russische Suchmaschine – Yandex-Alternative für russischsprachige Ergebnisse.",
                    "Buscador ruso: alternativa a Yandex para resultados en ruso.",
                    "俄罗斯搜索引擎——俄语结果的 Yandex 替代品。",
                    "Российский поиск — альтернатива Yandex."
                ],
                "eng-rambler": [
                    "Russisk søgemaskine og portal – giver et andet billede af ru-webbet.",
                    "Russian search engine and portal – another view of the Russian web.",
                    "Russische Suchmaschine und Portal – ein anderer Blick auf das russische Web.",
                    "Buscador y portal ruso: otra vista de la web rusa.",
                    "俄罗斯搜索引擎和门户——俄语网络的另一个视角。",
                    "Российский поиск и портал — другой взгляд на рунет."
                ],
                "eng-baidu": [
                    "Kinas største søgemaskine – stærk til kinesiske resultater.",
                    "China's largest search engine – strong for Chinese-language results.",
                    "Chinas größte Suchmaschine – stark für chinesische Ergebnisse.",
                    "El mayor buscador de China: fuerte en resultados en chino.",
                    "中国最大的搜索引擎——中文结果最强。",
                    "Крупнейший поиск Китая — силён в китайских результатах."
                ],
                "eng-sogou": [
                    "Kinesisk søgemaskine ejet af Tencent – indexerer også WeChat-indhold.",
                    "Chinese search engine owned by Tencent – also indexes WeChat content.",
                    "Chinesische Suchmaschine von Tencent – indexiert auch WeChat-Inhalte.",
                    "Buscador chino de Tencent: también indexa contenido de WeChat.",
                    "腾讯旗下的中文搜索引擎——也索引微信内容。",
                    "Китайский поиск от Tencent — индексирует и WeChat."
                ],
                "eng-so360": [
                    "Søgemaskine fra 360/Qihoo – stor kinesisk alternativ kilde.",
                    "Search engine from 360/Qihoo – a major alternative Chinese source.",
                    "Suchmaschine von 360/Qihoo – große alternative chinesische Quelle.",
                    "Buscador de 360/Qihoo: gran fuente china alternativa.",
                    "360/奇虎旗下的搜索引擎——重要的中文替代来源。",
                    "Поиск от 360/Qihoo — крупный китайский альтернативный источник."
                ],
                "eng-shenma": [
                    "Mobil-søgemaskine fra Alibaba/UCWeb – kun tilgængelig via mobilweb.",
                    "Mobile search engine from Alibaba/UCWeb – accessible via the mobile web only.",
                    "Mobile Suchmaschine von Alibaba/UCWeb – nur über das mobile Web.",
                    "Buscador móvil de Alibaba/UCWeb: solo accesible vía web móvil.",
                    "阿里巴巴/UCWeb 的移动搜索引擎——仅限移动端网页。",
                    "Мобильный поиск Alibaba/UCWeb — только через мобильную сеть."
                ],
                "eng-netlas": [
                    "Internetinventar-database med DNS-, WHOIS- og responsdata.",
                    "Internet inventory database with DNS, WHOIS and response data.",
                    "Internet-Inventar-Datenbank mit DNS-, WHOIS- und Antwortdaten.",
                    "Base de datos de inventario de internet con DNS, WHOIS y datos de respuesta.",
                    "互联网资产数据库，含 DNS、WHOIS 和响应数据。",
                    "База инвентаря интернета: DNS, WHOIS и данные ответов."
                ],
                "eng-onyphe": [
                    "Søger eksponerede enheder og data fra automatiske internetscanninger.",
                    "Searches exposed devices and data from automated internet scans.",
                    "Durchsucht exponierte Geräte und Daten aus automatischen Internet-Scans.",
                    "Busca dispositivos expuestos y datos de escaneos automáticos de internet.",
                    "搜索自动互联网扫描发现的暴露设备和数据。",
                    "Ищет открытые устройства и данные из автоматических сканов."
                ],
                "eng-criminalip": [
                    "Trusselsintelligens for IP-adresser, porte og eksponerede enheder.",
                    "Threat intelligence for IP addresses, ports and exposed devices.",
                    "Threat-Intelligence für IP-Adressen, Ports und exponierte Geräte.",
                    "Inteligencia de amenazas para IP, puertos y dispositivos expuestos.",
                    "针对 IP 地址、端口和暴露设备的威胁情报。",
                    "Разведка по IP-адресам, портам и открытым устройствам."
                ],
                "eng-greynoise": [
                    "GreyNoise - IP-opslag: klassificerer scannetrafik og viser om IP-adressen er set i internetscanninger. IP som soegeord.",
                    "GreyNoise - IP lookup: classifies scan traffic and shows if the IP has been seen in internet scans. IP as query.",
                    "GreyNoise - IP-Suche: klassifiziert Scan-Traffic und zeigt, ob die IP in Internetscans auftauchte. IP als Suchbegriff.",
                    "GreyNoise - busqueda de IP: clasifica trafico de escaneo y muestra si la IP aparecio en escaneos. IP como consulta.",
                    "GreyNoise - IP 查询：分类扫描流量，显示该 IP 是否出现在互联网扫描中。以 IP 为关键字。",
                    "GreyNoise - поиск по IP: классифицирует сканирующий трафик и показывает, встречалась ли IP в интернет-сканах. IP как запрос.",
                ],
                "eng-urlscan": [
                    "Scanner og arkiverer URL'er – viser siden i en sikker sandbox.",
                    "Scans and archives URLs – renders the page in a secure sandbox.",
                    "Scannt und archiviert URLs – rendert die Seite in einer sicheren Sandbox.",
                    "Escanea y archiva URLs: renderiza la página en un sandbox seguro.",
                    "扫描并存档 URL——在安全沙箱中渲染页面。",
                    "Сканирует и архивирует URL — рендерит страницу в песочнице."
                ],
                "eng-intelx": [
                    "Søgemaskine for åbne data og leaks – pastes, dokumenter m.m.",
                    "Search engine for open data and leaks – pastes, documents and more.",
                    "Suchmaschine für offene Daten und Leaks – Pastes, Dokumente u. v. m.",
                    "Buscador de datos abiertos y fugas: pastes, documentos y más.",
                    "搜索公开数据和泄露——pastebin、文档等。",
                    "Поиск открытых данных и утечек — pastes, документы и др."
                ],
                "eng-fullhunt": [
                    "Søgemaskine for attack surface og eksponerede enheder på internettet.",
                    "Search engine for attack surface and internet-exposed devices.",
                    "Suchmaschine für Angriffsfläche und exponierte Internet-Geräte.",
                    "Buscador de superficie de ataque y dispositivos expuestos.",
                    "搜索攻击面和互联网暴露设备的引擎。",
                    "Поиск поверхности атаки и открытых устройств."
                ],
                "eng-publicwww": [
                    "Søger i kildekoden af millioner af hjemmesider – find scripts og snippets.",
                    "Searches the source code of millions of websites – find scripts and snippets.",
                    "Durchsucht den Quellcode Millionen von Websites – Skripte und Snippets finden.",
                    "Busca en el código fuente de millones de webs: scripts y fragmentos.",
                    "在数百万网站的源代码中搜索——查找脚本和代码片段。",
                    "Ищет в исходном коде миллионов сайтов — скрипты и сниппеты."
                ],
                "eng-grepapp": [
                    "Søger i offentlig kildekode på tværs af millioner af repositories.",
                    "Searches public source code across millions of repositories.",
                    "Durchsucht öffentlichen Code über Millionen Repositories.",
                    "Busca código público en millones de repositorios.",
                    "在数百万个代码仓库中搜索公开源代码。",
                    "Ищет открытый код в миллионах репозиториев."
                ],
                "eng-dnsdumpster": [
                    "DNS-kortlægning og subdomæne-oversigt – kræver manuel indtastning på siden.",
                    "DNS mapping and subdomain overview – requires manual entry on the site.",
                    "DNS-Kartierung und Subdomain-Übersicht – erfordert manuelle Eingabe.",
                    "Mapa DNS y subdominios: requiere entrada manual en el sitio.",
                    "DNS 映射和子域名总览——需在网站上手动输入。",
                    "Карта DNS и поддоменов — нужен ручной ввод на сайте."
                ],
                "eng-wigle": [
                    "Kortlægger trådløse netværk (Wi-Fi) globalt ud fra brugerdata.",
                    "Maps wireless (Wi-Fi) networks globally from user-submitted data.",
                    "Kartiert drahtlose Netzwerke (WLAN) global aus Nutzerdaten.",
                    "Mapea redes inalámbricas (Wi-Fi) globalmente con datos de usuarios.",
                    "基于用户数据绘制全球无线网络（Wi-Fi）地图。",
                    "Карта беспроводных (Wi-Fi) сетей мира по данным пользователей."
                ],
                "eng-hunter": [
                    "Finder offentlige e-mailadresser og mailservere (MX) for et domæne.",
                    "Finds public email addresses and mail servers (MX) for a domain.",
                    "Findet öffentliche E-Mail-Adressen und Mailserver (MX) einer Domäne.",
                    "Encuentra correos públicos y servidores de correo (MX) de un dominio.",
                    "查找域名的公开邮箱和邮件服务器（MX）。",
                    "Ищет открытые email-адреса и почтовые серверы (MX) домена."
                ],
                "eng-flightradar24": [
                    "Live flytracking: søg på en flyregistrering (fx OY-KBN) og se flyets produktionsdata, ejerhistorik og aktuelle position.",
                    "Live flight tracking: search an aircraft registration (e.g. G-EUUU) for fleet data, ownership history and the live position.",
                    "Live-Flugverfolgung: Suche nach einem Luftfahrzeugkennzeichen (z. B. D-AIBW) für Flottendaten, Eigentümerhistorie und Live-Position.",
                    "Seguimiento aéreo en vivo: busca una matrícula (p. ej. EC-ABC) para ver datos de la aeronave, historial de propietarios y posición actual.",
                    "实时航班追踪：输入航空器注册号（如 B-1234），查看机队数据、机主历史和实时位置。",
                    "Отслеживание самолётов в реальном времени: введите бортовой номер (напр., RA-96000) — данные о судне, история владельцев и текущая позиция."
                ],
                "eng-adsbexchange": [
                    "Ufiltreret ADS-B-tracking: militær-, privat- og politifly vises også. Søg med registrering og spring direkte til kortet.",
                    "Unfiltered ADS-B tracking: military, private and police aircraft included. Search by registration and jump straight to the live map.",
                    "Ungefilterte ADS-B-Verfolgung: auch Militär-, Privat- und Polizeiflugzeuge. Suche nach Kennzeichen und springe direkt zur Live-Karte.",
                    "Seguimiento ADS-B sin filtrar: incluye aviones militares, privados y de policía. Busca por matrícula y salta directo al mapa en vivo.",
                    "无过滤 ADS-B 追踪：包含军用、私人和警察飞机。按注册号搜索，直接跳转到实时地图。",
                    "ADS-B без фильтров: военные, частные и полицейские борта. Поиск по бортовому номеру с переходом на живую карту."
                ],
                "eng-flightaware": [
                    "Live flight tracking: søg med flyopkald/callsign (fx SAS123) eller registrering for rute, status og flyhistorik.",
                    "Live flight tracking: search by callsign (e.g. BAW117) or registration for route, status and flight history.",
                    "Live-Flugverfolgung: Suche nach Callsign (z. B. DLH400) oder Kennzeichen für Route, Status und Flughistorie.",
                    "Seguimiento de vuelos en vivo: busca por indicativo (p. ej. IBE123) o matrícula para ver la ruta, el estado y el historial.",
                    "实时航班追踪：输入航班呼号（如 CCA981）或注册号，查看航线、状态和飞行历史。",
                    "Отслеживание рейсов: поиск по позывному (напр., AFL100) или бортовому номеру — маршрут, статус и история рейсов."
                ],
                "eng-planespotters": [
                    "Flydatabase på registrering: type, ejerhistorik og fotos — god til at identificere et fly fra et billede.",
                    "Aircraft database by registration: type, ownership history and photos — useful for identifying a plane from a picture.",
                    "Flugzeugdatenbank nach Kennzeichen: Typ, Eigentümerhistorie und Fotos — gut zur Identifikation eines Flugzeugs anhand eines Bildes.",
                    "Base de datos de aeronaves por matrícula: tipo, historial de propietarios y fotos; útil para identificar un avión desde una imagen.",
                    "按注册号查询的航空器数据库：机型、机主历史和照片——适合通过图片识别飞机。",
                    "База самолётов по бортовому номеру: тип, история владельцев и фото — удобно для опознания самолёта по фотографии."
                ],
                "eng-jetphotos": [
                    "Fotosøgning på registrering: se flyet fra tidligere spot-fotos og verificér dets udseende eller maleri.",
                    "Photo search by registration: see the aircraft in earlier spotting photos and verify its look or livery.",
                    "Fotosuche nach Kennzeichen: sieh das Flugzeug auf früheren Spotter-Fotos und prüfe Aussehen oder Bemalung.",
                    "Búsqueda de fotos por matrícula: mira el avión en fotos anteriores de spotters y comprueba su aspecto o pintura.",
                    "按注册号搜索照片：查看航空器此前的爱好者摄影，核对外观或涂装。",
                    "Поиск фото по бортовому номеру: посмотрите самолёт на снимках споттеров и проверьте его вид или ливрею."
                ],
                "eng-marinetraffic": [
                    "Verdensomspændende AIS-skibstracking. Siden åbner — søg på skibsnavn, IMO eller MMSI i deres eget søgefelt.",
                    "Global AIS vessel tracking. The site opens — search by ship name, IMO or MMSI in their own search box.",
                    "Weltweite AIS-Schiffsverfolgung. Die Seite öffnet sich — suche in deren Suchfeld nach Schiffsnamen, IMO oder MMSI.",
                    "Seguimiento AIS de buques a nivel mundial. Se abre la página: busca por nombre, IMO o MMSI en su propio buscador.",
                    "全球 AIS 船舶追踪。打开网站后，在其搜索框中输入船名、IMO 或 MMSI。",
                    "Глобальное отслеживание судов по AIS. Откроется сайт — ищите по названию, IMO или MMSI в их собственном поиске."
                ],
                "eng-vesselfinder": [
                    "AIS-skibssøgning: skriv skibsnavn, IMO eller MMSI og se live-position, rute og skibsdetaljer.",
                    "AIS vessel search: type a ship name, IMO or MMSI and see the live position, route and vessel details.",
                    "AIS-Schiffssuche: gib Schiffsnamen, IMO oder MMSI ein und sieh Live-Position, Route und Schiffsdaten.",
                    "Búsqueda AIS de buques: escribe nombre, IMO o MMSI y verás la posición en vivo, la ruta y los detalles del buque.",
                    "AIS 船舶搜索：输入船名、IMO 或 MMSI，查看实时位置、航线和船舶详情。",
                    "Поиск судов по AIS: введите название, IMO или MMSI — живая позиция, маршрут и данные о судне."
                ],
                "eng-fleetmon": [
                    "Skibsdatabase med over 500.000 skibe: detaljer, AIS-positioner og havneankomster. Søg på siden.",
                    "Vessel database with 500,000+ ships: details, AIS positions and port calls. Search on the page.",
                    "Schiffsdatenbank mit über 500.000 Schiffen: Details, AIS-Positionen und Hafenaufläufe. Suche auf der Seite.",
                    "Base de datos con más de 500.000 buques: detalles, posiciones AIS y escalas en puerto. Busca en la página.",
                    "超过 50 万艘船舶的数据库：详情、AIS 位置和到港记录。在页面内搜索。",
                    "База из более чем 500 000 судов: детали, позиции AIS и заходы в порты. Поиск на странице."
                ],
                "eng-otx": [
                    "Trusselsplatform med community-pulser: søg en IP, et domæne eller en hash og se relaterede kampagner, malware og rapporter.",
                    "Threat intel platform with community pulses: search an IP, domain or hash to see related campaigns, malware and reports.",
                    "Threat-Intel-Plattform mit Community-Pulsen: Suche nach IP, Domäne oder Hash und sieh verwandte Kampagnen, Malware und Berichte.",
                    "Plataforma de inteligencia de amenazas con pulsos de la comunidad: busca una IP, dominio o hash para ver campañas, malware e informes relacionados.",
                    "威胁情报平台，包含社区脉搏：搜索 IP、域名或哈希，查看相关攻击活动、恶意软件和报告。",
                    "Платформа угроз с пульсами сообщества: введите IP, домен или хеш, чтобы увидеть связанные кампании, вредоносное ПО и отчёты."
                ],
                "eng-abuseipdb": [
                    "IP-omdømme: rapporteret ondsindet aktivitet, kategorier og konfidens-score for en IP-adresse.",
                    "IP reputation: reported malicious activity, categories and confidence score for an IP address.",
                    "IP-Reputation: gemeldete böswillige Aktivität, Kategorien und Konfidenzwert einer IP-Adresse.",
                    "Reputación de IP: actividad maliciosa reportada, categorías y puntuación de confianza de una dirección IP.",
                    "IP 信誉：查询某 IP 地址被举报的恶意活动、类别和置信度评分。",
                    "Репутация IP: вредоносная активность, категории и оценка уверенности по IP-адресу."
                ],
                "eng-maltiverse": [
                    "Søgning på tværs af trusselskilder: filer, URL'er, IP'er og domæner med trusselsetiketter og historik.",
                    "Search across threat sources: files, URLs, IPs and domains with threat classifications and history.",
                    "Suche über Bedrohungsquellen: Dateien, URLs, IPs und Domänen mit Bedrohungsklassifizierung und Historie.",
                    "Búsqueda en fuentes de amenazas: archivos, URL, IP y dominios con clasificaciones de amenazas e historial.",
                    "跨威胁源搜索：文件、URL、IP 和域名，附带威胁分类和历史记录。",
                    "Поиск по источникам угроз: файлы, URL, IP и домены с классификацией угроз и историей."
                ],
                "eng-tornodes": [
                    "Komplet liste over TOR-exitnoder (IP, router-navn og kontakt) — brug browserens find-funktion på siden.",
                    "Full list of TOR exit nodes (IP, router name and contact) — use the browser find function on the page.",
                    "Vollständige Liste der TOR-Exit-Nodes (IP, Router-Name und Kontakt) — nutze die Suchfunktion des Browsers auf der Seite.",
                    "Lista completa de nodos de salida TOR (IP, nombre del router y contacto): usa la función de búsqueda del navegador en la página.",
                    "完整的 TOR 出口节点列表（IP、路由器名称和联系方式）——在页面中使用浏览器的查找功能。",
                    "Полный список выходных узлов TOR (IP, имя роутера и контакт) — используйте поиск по странице в браузере."
                ],
                "eng-builtwith": [
                    "Teknologi-profil af et website: CMS, frameworks, analytics, hosting og trackere – med historik over hvad sitet har brugt før.",
                    "Technology profile of a website: CMS, frameworks, analytics, hosting and trackers – with history of what the site used before.",
                    "Technologieprofil einer Website: CMS, Frameworks, Analytics, Hosting und Tracker – mit Historie, was die Seite früher nutzte.",
                    "Perfil tecnológico de un sitio web: CMS, frameworks, analítica, hosting y rastreadores – con historial de lo que el sitio usó antes.",
                    "网站技术档案：CMS、框架、分析、托管和跟踪器，并包含该网站以往使用情况的历史记录。",
                    "Технологический профиль сайта: CMS, фреймворки, аналитика, хостинг и трекеры – с историей того, что сайт использовал раньше."
                ],
                "eng-wappalyzer": [
                    "Slår den teknologi op, et website er bygget med: CMS, frameworks, e-handelsplatforme og JavaScript-biblioteker.",
                    "Looks up the technology a website is built with: CMS, frameworks, e-commerce platforms and JavaScript libraries.",
                    "Ermittelt die Technologie, mit der eine Website gebaut ist: CMS, Frameworks, E-Commerce-Plattformen und JavaScript-Bibliotheken.",
                    "Consulta la tecnología con la que está construido un sitio: CMS, frameworks, plataformas de comercio electrónico y bibliotecas JavaScript.",
                    "查询网站所用的技术：CMS、框架、电子商务平台和 JavaScript 库。",
                    "Определяет технологии, на которых построен сайт: CMS, фреймворки, платформы электронной коммерции и библиотеки JavaScript."
                ],
                "eng-netcraft": [
                    "Netcrafts siterapport: hosting, netværk, SSL, sikkerhedsmekanismer og sidehistorik for et domæne.",
                    "Netcraft site report: hosting, network, SSL, security mechanisms and page history for a domain.",
                    "Netcraft-Site-Report: Hosting, Netzwerk, SSL, Sicherheitsmechanismen und Seitenhistorie einer Domain.",
                    "Informe de sitio de Netcraft: hosting, red, SSL, mecanismos de seguridad e historial de páginas de un dominio.",
                    "Netcraft 站点报告：域名的托管、网络、SSL、安全机制和页面历史。",
                    "Отчёт Netcraft о сайте: хостинг, сеть, SSL, механизмы безопасности и история страниц домена."
                ],
                "eng-ghunt": [
                    "GHunt er et kommandolinjeværktøj, der finder Google-kontooplysninger fra en e-mail – kræver egen opsætning med cookies. Knappen åbner projektsiden, søgefeltet bruges ikke.",
                    "GHunt is a command-line tool that finds Google account information from an email – requires your own setup with cookies. The button opens the project page; the query is not used.",
                    "GHunt ist ein Kommandozeilen-Tool, das Google-Kontoinformationen aus einer E-Mail findet – eigene Einrichtung mit Cookies nötig. Die Schaltfläche öffnet die Projektseite; die Suche wird nicht verwendet.",
                    "GHunt es una herramienta de línea de comandos que encuentra información de cuentas de Google desde un correo – requiere tu propia configuración con cookies. El botón abre la página del proyecto; la búsqueda no se utiliza.",
                    "GHunt 是一个命令行工具，可通过电子邮件查找 Google 账户信息 – 需要自行配置 Cookie。此按钮打开项目页面，搜索词不会被使用。",
                    "GHunt — консольный инструмент, находящий данные аккаунта Google по e-mail – требует собственной настройки с cookies. Кнопка открывает страницу проекта; запрос не используется."
                ],
                "eng-insecam": [
                    "Galleri af offentligt tilgængelige kameraer: vælg nyeste, bedømmelse, tidszone eller kameratype på siden. Søgefeltet bruges ikke.",
                    "Gallery of publicly accessible cameras: pick newest, rating, timezone or camera type on the page. The query is not used.",
                    "Galerie öffentlich zugänglicher Kameras: wähle auf der Seite neueste, Bewertung, Zeitzone oder Kameratyp. Die Suche wird nicht verwendet.",
                    "Galería de cámaras de acceso público: elige en la página las más recientes, valoración, zona horaria o tipo de cámara. La búsqueda no se utiliza.",
                    "全球公开可访问摄像头的图库——可在页面上按最新、评分、时区或摄像头类型浏览。搜索词不会被使用。",
                    "Галерея общедоступных камер: выбирайте на странице новые, по рейтингу, часовому поясу или типу камеры. Запрос не используется."
                ],
                "eng-bluesky": [
                    "Bluesky-søgning i offentlige opslag og profiler.",
                    "Bluesky search across public posts and profiles.",
                    "Bluesky-Suche in öffentlichen Beiträgen und Profilen.",
                    "Búsqueda en Bluesky en publicaciones y perfiles públicos.",
                    "在 Bluesky 的公开帖子和个人资料中搜索。",
                    "Поиск Bluesky по публичным постам и профилям."
                ],
                "eng-mastodon": [
                    "Mastodon-søgning på mastodon.social (offentlige opslag).",
                    "Mastodon search on mastodon.social (public posts).",
                    "Mastodon-Suche auf mastodon.social (öffentliche Beiträge).",
                    "Búsqueda en Mastodon en mastodon.social (publicaciones públicas).",
                    "在 mastodon.social 搜索 Mastodon（公开帖子）。",
                    "Поиск Mastodon на mastodon.social (публичные посты)."
                ],
                "eng-virustotal": [
                    "VirusTotal: domæne, IP eller hash – filer, relationer og detektioner.",
                    "VirusTotal: domain, IP or hash – files, relations and detections.",
                    "VirusTotal: Domain, IP oder Hash – Dateien, Beziehungen und Erkennungen.",
                    "VirusTotal: dominio, IP o hash: archivos, relaciones y detecciones.",
                    "VirusTotal：域名、IP 或哈希——文件、关联与检测结果。",
                    "VirusTotal: домен, IP или хеш — файлы, связи и детекции."
                ],
                "eng-opensanctions": [
                    "OpenSanctions: sanktionerede personer, virksomheder og PEP-lister.",
                    "OpenSanctions: sanctioned people, companies and PEP lists.",
                    "OpenSanctions: sanktionierte Personen, Firmen und PEP-Listen.",
                    "OpenSanctions: personas y empresas sancionadas y listas PEP.",
                    "OpenSanctions：受制裁个人、公司和 PEP 名单。",
                    "OpenSanctions: санкционные лица, компании и списки PEP."
                ],
                "eng-opencorporates": [
                    "OpenCorporates: virksomhedsregistre på tværs af lande.",
                    "OpenCorporates: company registries across countries.",
                    "OpenCorporates: Handelsregister aus vielen Ländern.",
                    "OpenCorporates: registros mercantiles de varios países.",
                    "OpenCorporates：各国公司注册信息。",
                    "OpenCorporates: реестры компаний разных стран."
                ],
                "eng-offshoreleaks": [
                    "ICIJ Offshore Leaks: lækkede offshore-strukturer og ejerskab.",
                    "ICIJ Offshore Leaks: leaked offshore structures and ownership.",
                    "ICIJ Offshore Leaks: geleakte Offshore-Strukturen und Eigentum.",
                    "ICIJ Offshore Leaks: estructuras offshore filtradas y propiedad.",
                    "ICIJ Offshore Leaks：泄露的离岸结构与所有权。",
                    "ICIJ Offshore Leaks: утечки об офшорных структурах и владельцах."
                ],
                "eng-courtlistener": [
                    "CourtListener: retsafgørelser og domstolsdokumenter (US).",
                    "CourtListener: court opinions and filings (US).",
                    "CourtListener: Gerichtsurteile und Akten (US).",
                    "CourtListener: sentencias y documentos judiciales (EE. UU.).",
                    "CourtListener：美国法院判决与诉讼文件。",
                    "CourtListener: судебные решения и документы (США)."
                ],
                "eng-edgar": [
                    "SEC EDGAR: børsnoterede selskabers indberetninger (10-K/10-Q m.fl.).",
                    "SEC EDGAR: public company filings (10-K/10-Q etc.).",
                    "SEC EDGAR: Pflichtveröffentlichungen börsennotierter Firmen (10-K/10-Q u. a.).",
                    "SEC EDGAR: presentaciones de empresas cotizadas (10-K/10-Q, etc.).",
                    "SEC EDGAR：上市公司申报文件（10-K/10-Q 等）。",
                    "SEC EDGAR: отчёты публичных компаний (10-K/10-Q и др.)."
                ],
                "eng-copernicus": [
                    "Copernicus Browser: Sentinel-satellitbilleder – åbner tjenesten; dorken bruges ikke.",
                    "Copernicus Browser: Sentinel satellite imagery – opens the service; the dork is not used.",
                    "Copernicus Browser: Sentinel-Satellitenbilder – öffnet den Dienst; der Dork wird nicht verwendet.",
                    "Copernicus Browser: imágenes Sentinel – abre el servicio; el dork no se usa.",
                    "Copernicus Browser：Sentinel 卫星影像——打开服务；不使用 dork。",
                    "Copernicus Browser: снимки Sentinel — открывает сервис; dork не используется."
                ],
                "eng-firms": [
                    "NASA FIRMS: aktive brand- og varmepunkter – åbner kortet; dorken bruges ikke.",
                    "NASA FIRMS: active fire and heat points – opens the map; the dork is not used.",
                    "NASA FIRMS: aktive Feuer- und Wärmepunkte – öffnet die Karte; der Dork wird nicht verwendet.",
                    "NASA FIRMS: focos de incendio y calor – abre el mapa; el dork no se usa.",
                    "NASA FIRMS：活跃火点与热异常——打开地图；不使用 dork。",
                    "NASA FIRMS: активные пожары и тепловые точки — открывает карту; dork не используется."
                ],
                "eng-overpass": [
                    "Overpass Turbo: OpenStreetMap-forespørgsler – åbner værktøjet; dorken bruges ikke.",
                    "Overpass Turbo: OpenStreetMap queries – opens the tool; the dork is not used.",
                    "Overpass Turbo: OpenStreetMap-Abfragen – öffnet das Tool; der Dork wird nicht verwendet.",
                    "Overpass Turbo: consultas de OpenStreetMap – abre la herramienta; el dork no se usa.",
                    "Overpass Turbo：OpenStreetMap 查询——打开工具；不使用 dork。",
                    "Overpass Turbo: запросы OpenStreetMap — открывает инструмент; dork не используется."
                ],
                "top-lock": [
                    "Lås appen: krypterer sagsdata, sessioner og historik i browseren. Adgangskoden kan ikke gendannes.",
                    "Lock the app: encrypts case data, sessions and history in the browser. The password cannot be recovered.",
                    "App sperren: verschlüsselt Falldaten, Sitzungen und Verlauf im Browser. Das Passwort kann nicht wiederhergestellt werden.",
                    "Bloquear la app: cifra los datos del caso, las sesiones y el historial en el navegador. La contraseña no se puede recuperar.",
                    "锁定应用：在浏览器中加密案件数据、会话和历史记录。密码无法找回。",
                    "Заблокировать приложение: шифрует данные дел, сессии и историю в браузере. Пароль не восстановить."
                ],
                "vp-tip-title": [
                "Visualping overvåger ændringer på websites. API-nøgle kræves. Direkte kald fra lokal fil blokeres af CORS – brug egen CORS-proxy under API & Proxy, som videresender Authorization-headeren.",
                "Visualping monitors website changes. An API key is required. Direct calls from a local file are blocked by CORS - use your own CORS proxy under API & Proxy that forwards the Authorization header.",
                "Visualping überwacht Website-Änderungen. Ein API-Schlüssel ist erforderlich. Direkte Aufrufe aus einer lokalen Datei werden durch CORS blockiert – unter API & Proxy einen eigenen CORS-Proxy verwenden, der den Authorization-Header weiterleitet.",
                "Visualping monitoriza cambios en sitios web. Requiere clave API. Las llamadas directas desde un archivo local son bloqueadas por CORS: usa tu propio proxy CORS en API & Proxy que reenvíe la cabecera Authorization.",
                "Visualping 用于监控网页变化，需要 API 密钥。从本地文件直接调用会被 CORS 阻止，请在「API 与代理」中使用自有 CORS 代理转发 Authorization 请求头。",
                "Visualping отслеживает изменения сайтов. Требуется API-ключ. Прямые запросы из локального файла блокируются CORS — используйте собственный CORS-прокси во вкладке API и прокси, передающий заголовок Authorization."
            ],
            "vp-tip-key": [
                "Opret nøglen i Visualping under Settings > Developer. Vælg Workspace-scope og Read-adgang til udlæsning, Write hvis du vil oprette overvågninger. Nøglen vises kun én gang og gemmes krypteret i nøglefilen. Du kan angive den her eller i Visualping-kortet under Netværk og domæne - felterne synkroniseres.",
                "Create the key in Visualping under Settings > Developer. Choose Workspace scope and Read access for lookups, Write if you want to create monitors. The key is shown once and is saved encrypted in the key file. Enter it here or in the Visualping card under Network and Domain - the fields stay in sync.",
                "Erstellen Sie den Schlüssel in Visualping unter Settings > Developer. Wählen Sie Workspace-Scope und Read-Zugriff für Abfragen, Write für das Erstellen von Monitoren. Der Schlüssel wird nur einmal angezeigt und verschlüsselt in der Schlüsseldatei gespeichert. Geben Sie ihn hier oder in der Visualping-Karte unter Netzwerk und Domain ein - die Felder bleiben synchron.",
                "Crea la clave en Visualping en Settings > Developer. Elige ámbito Workspace y acceso Read para consultas, Write si quieres crear monitorizaciones. La clave se muestra una sola vez y se guarda cifrada en el archivo de claves. Introdúcela aquí o en la tarjeta de Visualping en Red y dominio; los campos se sincronizan.",
                "请在 Visualping 的 Settings > Developer 中创建密钥。查询选 Workspace 范围和 Read 权限；要创建监控则选 Write。密钥只显示一次，并加密保存在密钥文件中。可在此处或「网络与域名」中的 Visualping 卡片输入，两处会自动同步。",
                "Создайте ключ в Visualping в разделе Settings > Developer. Выберите область Workspace и доступ Read для запросов, Write для создания мониторингов. Ключ показывается один раз и сохраняется в зашифрованном файле ключей. Введите его здесь или в карточке Visualping в разделе «Сеть и домен» — поля синхронизируются."
            ],
            "vp-tip-workspace": [
                "Workspace-ID fra Visualping. Kun nødvendig for business-konti eller når nøglen er begrænset til ét workspace.",
                "Workspace ID from Visualping. Only needed for business accounts or when the key is limited to one workspace.",
                "Workspace-ID aus Visualping. Nur für Business-Konten oder wenn der Schlüssel auf einen Workspace beschränkt ist nötig.",
                "ID de workspace de Visualping. Solo necesario en cuentas business o cuando la clave está limitada a un workspace.",
                "Visualping 的 Workspace ID。仅企业账户或密钥限定到单个 Workspace 时需要。",
                "ID рабочего пространства Visualping. Нужен только для бизнес-аккаунтов или когда ключ ограничен одним рабочим пространством."
            ],
            "vp-tip-input": [
                "Bruges forskelligt pr. handling: et domæne eller tekst filtrerer overvågninger, et tal er et job-ID til historik, og en http(s)-URL oprettes som ny overvågning.",
                "Used differently per action: a domain or text filters monitors, a number is a job ID for history, and an http(s) URL becomes a new monitor.",
                "Je nach Aktion unterschiedlich: eine Domain oder Text filtert Monitore, eine Zahl ist eine Job-ID für den Verlauf, und eine http(s)-URL wird als neuer Monitor erstellt.",
                "Se usa de forma distinta según la acción: un dominio o texto filtra monitorizaciones, un número es un ID de trabajo para el historial y una URL http(s) crea una monitorización nueva.",
                "不同操作用法不同：域名或文本用于过滤监控，数字是查询历史的任务 ID，http(s) URL 会创建为新的监控任务。",
                "Используется по-разному: домен или текст фильтрует мониторинги, число — это ID задания для истории, а http(s)-URL создаёт новый мониторинг."
            ],
            "vp-tip-test": [
                "Tjekker tokenet med /describe-user og viser bruger samt workspaces. Kræver kun Read-adgang.",
                "Checks the token with /describe-user and shows the user and workspaces. Requires only Read access.",
                "Prüft den Token mit /describe-user und zeigt Benutzer sowie Workspaces. Benötigt nur Read-Zugriff.",
                "Comprueba el token con /describe-user y muestra el usuario y los workspaces. Solo requiere acceso Read.",
                "通过 /describe-user 验证令牌并显示用户和 Workspace。只需 Read 权限。",
                "Проверяет токен через /describe-user и показывает пользователя и рабочие пространства. Нужен только доступ Read."
            ],
            "vp-tip-list": [
                "Henter op til 50 overvågninger. Skriv et domæne eller tekst i feltet for at filtrere. Kræver Read-adgang.",
                "Fetches up to 50 monitors. Type a domain or text in the field to filter. Requires Read access.",
                "Ruft bis zu 50 Monitore ab. Domain oder Text im Feld eingeben, um zu filtern. Benötigt Read-Zugriff.",
                "Obtiene hasta 50 monitorizaciones. Escribe un dominio o texto en el campo para filtrar. Requiere acceso Read.",
                "最多获取 50 个监控任务。在字段中输入域名或文本进行过滤。需要 Read 权限。",
                "Получает до 50 мониторингов. Введите домен или текст в поле для фильтрации. Нужен доступ Read."
            ],
            "vp-tip-history": [
                "Viser de seneste ændringer for et job. Skriv job-ID’et (tal) i feltet. Kræver Read-adgang.",
                "Shows the latest changes for a job. Enter the job ID (number) in the field. Requires Read access.",
                "Zeigt die letzten Änderungen eines Jobs. Die Job-ID (Zahl) im Feld eingeben. Benötigt Read-Zugriff.",
                "Muestra los últimos cambios de un trabajo. Introduce el ID del trabajo (número) en el campo. Requiere acceso Read.",
                "显示任务最近的变更。在字段中输入任务 ID（数字）。需要 Read 权限。",
                "Показывает последние изменения задания. Введите ID задания (число) в поле. Нужен доступ Read."
            ],
            "vp-tip-create": [
                "Opretter en ny overvågning for URL’en i feltet med daglig kontrol (1440 min.). Kræver Write-adgang og en CORS-proxy, der sender Authorization-headeren.",
                "Creates a new monitor for the URL in the field with daily checks (1440 min.). Requires Write access and a CORS proxy that sends the Authorization header.",
                "Erstellt einen neuen Monitor für die URL im Feld mit täglicher Prüfung (1440 Min.). Benötigt Write-Zugriff und einen CORS-Proxy, der den Authorization-Header sendet.",
                "Crea una monitorización nueva para la URL del campo con comprobación diaria (1440 min). Requiere acceso Write y un proxy CORS que envíe la cabecera Authorization.",
                "为字段中的 URL 创建新监控，每天检查一次（1440 分钟）。需要 Write 权限以及能发送 Authorization 请求头的 CORS 代理。",
                "Создаёт новый мониторинг для URL из поля с ежедневной проверкой (1440 мин.). Нужен доступ Write и CORS-прокси, передающий заголовок Authorization."
            ],
            "keys-persist-tip": [
                "ADVARSEL: Gemmer API-nøgler, proxy og egne API'er i klar tekst i browserens localStorage. Enhver med adgang til denne browserprofil – eller scripts på siden – kan læse dem. Brug kun på en privat, betroet maskine. For sikker opbevaring: brug den krypterede nøglefil i stedet. Klik igen for at slå fra.",
                "WARNING: Saves API keys, proxy and custom APIs in plain text in the browser's localStorage. Anyone with access to this browser profile – or scripts on the page – can read them. Only use on a private, trusted machine. For safe storage use the encrypted key file instead. Click again to turn off.",
                "WARNUNG: Speichert API-Schlüssel, Proxy und eigene APIs im Klartext im localStorage des Browsers. Jeder mit Zugriff auf dieses Browserprofil – oder Skripte auf der Seite – kann sie lesen. Nur auf einem privaten, vertrauenswürdigen Rechner verwenden. Für sichere Speicherung stattdessen die verschlüsselte Schlüsseldatei nutzen. Erneut klicken zum Ausschalten.",
                "ADVERTENCIA: Guarda las claves API, el proxy y las API propias en texto plano en el localStorage del navegador. Cualquier persona con acceso a este perfil del navegador – o scripts en la página – puede leerlos. Úsalo solo en un equipo privado y de confianza. Para un almacenamiento seguro usa el archivo de claves cifrado. Haz clic de nuevo para desactivar.",
                "警告：会将 API 密钥、代理地址和自定义 API 以明文保存在浏览器的 localStorage 中。任何能访问此浏览器配置文件的人或页面脚本都能读取。请仅在私密、可信的电脑上使用。如需安全存储，请改用加密密钥文件。再次点击可关闭。",
                "ВНИМАНИЕ: Сохраняет API-ключи, прокси и собственные API в открытом виде в localStorage браузера. Любой, имеющий доступ к этому профилю браузера, или скрипты на странице смогут их прочитать. Используйте только на приватном доверенном компьютере. Для безопасного хранения используйте зашифрованный файл ключей. Нажмите ещё раз, чтобы отключить."
            ]
            };

            const TIP_TARGETS = [
                ['[data-key="tab-gen"]', 'tab-gen'],
                ['[data-key="tab-api"]', 'tab-api'],
                ['[data-key="tab-dash"]', 'tab-dash'],
                ['[data-key="tab-tools"]', 'tab-tools'],
                ['[data-key="tab-bc-net"]', 'tab-bc-net'],
                ['[data-key="tab-bc-img"]', 'tab-bc-img'],
                ['[data-key="tab-bc-id"]', 'tab-bc-id'],
                ['[data-er-i18n="tab"]', 'tab-er-map'],
                ['[data-case-tab]', 'tab-case'],
                ['#tab-user-li', 'tab-user'],
                ['.warn-tri[data-warn="face"]', 'warn-face'],
                ['.warn-tri[data-warn="tracking"]', 'warn-tracking'],
                ['#topbar-logo-slot', 'top-logo'],
                ['#od-case-send-last', 'top-case-send'],
                ['#od-snap-btn', 'top-snap'],
                ['#od-memo-btn', 'top-memo'],
                ['#od-lock-btn', 'top-lock'],
                ['#om-open-btn', 'top-about'],
                /* #od-foldall-btn har sin egen åbn/luk-tekst og styres af odFoldAllSync() */
                ['#lang-tip-wrap', 'lang'],
                ['#dork-quick', 'quick'],
                ['span[data-key="mode-single"]', 'mode-single'],
                ['span[data-key="mode-batch"]', 'mode-batch'],
                ['#od-mode-btn', 'mode-btn-tip'],
                ['#dork-site', 'dork-site'],
                ['#dork-batch-sites', 'dork-batch-sites'],
                ['#dork-exclude-site', 'dork-exclude-site'],
                ['#dork-exclude-inurl', 'dork-exclude-inurl'],
                ['#preset-additive', 'preset-additive'],
                ['#dork-preset-category', 'dork-preset-category'],
                ['button[onclick="insertLogicalOp(\'AND\')"]', 'op-and'],
                ['button[onclick="insertLogicalOp(\'OR\')"]', 'op-or'],
                ['button[onclick="insertLogicalOp(\'-\')"]', 'op-not'],
                ['button[onclick="insertLogicalOp(\'*\')"]', 'op-wildcard'],
                ['button[onclick="insertLogicalOp(\'AROUND(3)\')"]', 'op-around'],
                ['button[onclick="insertLogicalOp(\'( )\')"]', 'op-group'],
                ['#dork-filetype', 'dork-filetype'],
                ['#dork-inurl', 'dork-inurl'],
                ['button[onclick^="insertInurlPattern"]', 'btn-inurl-pattern'],
                ['#dork-intitle', 'dork-intitle'],
                ['#dork-intext', 'dork-intext'],
                ['#dork-keywords', 'dork-keywords'],
                ['#dork-inanchor', 'dork-inanchor'],
                ['#dork-allintitle', 'dork-allintitle'],
                ['#dork-allinurl', 'dork-allinurl'],
                ['#dork-allintext', 'dork-allintext'],
                ['#dork-numrange', 'dork-numrange'],
                ['#dork-after', 'dork-after'],
                ['#dork-before', 'dork-before'],
                ['#dork-output', 'dork-output'],
                ['#dork-health', 'dork-health'],
                ['button[onclick="copyDork()"]', 'btn-copy'],
                ['button[onclick="copyCurl()"]', 'btn-curl'],
                ['button[onclick="delDorkLink()"]', 'btn-share'],
            ['.od-pin-btn', 'user-pin-tip'],
                ['button[onclick="exportToFile(\'txt\')"]', 'btn-export-txt'],
                ['button[onclick="exportToFile(\'json\')"]', 'btn-export-json'],
                ['button#od-sandbox-toggle', 'sandbox'],
                ['#od-quick-status', 'qs-chips'],
                ['button[onclick="exportToFile(\'txt\')"]', 'btn-export-txt'],
                ['button[onclick="exportToFile(\'json\')"]', 'btn-export-json'],
                ['button[onclick="resetForm()"]', 'btn-reset'],
                ['#dork-history', 'dork-history'],
                ['button[onclick="clearHistory()"]', 'btn-clear-history'],
                ['label[data-key="lbl-search-engines"]', 'lbl-engines'],
                ['button[onclick="selectAllEngines()"]', 'btn-engine-all'],
                ['button[onclick="clearEngineSelection()"]', 'btn-engine-clear'],
                ['button[onclick="searchSelectedEngines()"]', 'btn-engine-search'],
                ['#od-keys-persist-btn', 'keys-persist-tip'],
                ['#api-proxy-url', 'api-proxy'],
                ['#api-key-github', 'key-github'],
                ['#api-key-shodan', 'key-shodan'],
                ['#api-key-censys', 'key-censys'],
                ['#api-key-securitytrails', 'key-sectrails'],
                ['#api-key-fofa', 'key-fofa'],
                ['#api-key-zoomeye', 'key-zoomeye'],
                ['#api-key-leakix', 'key-leakix'],
                ['#api-key-virustotal', 'key-virustotal'],
                ['#api-provider-select', 'api-provider-select'],
                ['button[onclick="runAdvancedApiSearch()"]', 'btn-run-api'],
                ['#od-vp-card h3', 'vp-tip-title'],
                ['#api-key-visualping', 'vp-tip-key'],
                ['#od-vp-key-mirror', 'vp-tip-key'],
                ['#api-visualping-workspace', 'vp-tip-workspace'],
                ['#od-vp-input', 'vp-tip-input'],
                ['button[onclick="odVpRun(\'describe\')"]', 'vp-tip-test'],
                ['button[onclick="odVpRun(\'list\')"]', 'vp-tip-list'],
                ['button[onclick="odVpRun(\'history\')"]', 'vp-tip-history'],
                ['button[onclick="odVpRun(\'create\')"]', 'vp-tip-create'],
                ['#api-filter-input', 'api-filter-input'],
                ['.chart-wrapper', 'chart'],
                ['#tool-input', 'tool-input'],
                ['#tool-output', 'tool-output'],
                ['#od-tempmail-btn', 'tool-tempmail'],
                ['button[onclick="runTool(\'urlEncode\')"]', 'tool-urlEncode'],
                ['button[onclick="runTool(\'urlDecode\')"]', 'tool-urlDecode'],
                ['button[onclick="runTool(\'base64Encode\')"]', 'tool-base64Encode'],
                ['button[onclick="runTool(\'base64Decode\')"]', 'tool-base64Decode'],
                ['button[onclick="runTool(\'defang\')"]', 'tool-defang'],
                ['button[onclick="runTool(\'refang\')"]', 'tool-refang'],
                ['button[onclick="runTool(\'sortLines\')"]', 'tool-sortLines'],
                ['button[onclick="runTool(\'dedupeLines\')"]', 'tool-dedupeLines'],
                ['button[onclick="runTool(\'stats\')"]', 'tool-stats'],
                ['button[onclick="runTool(\'jwtDecode\')"]', 'tool-jwtDecode'],
                ['button[onclick="runTool(\'hexEncode\')"]', 'tool-hexEncode'],
                ['button[onclick="runTool(\'hexDecode\')"]', 'tool-hexDecode'],
                ['button[onclick="runTool(\'htmlEncode\')"]', 'tool-htmlEncode'],
                ['button[onclick="runTool(\'htmlDecode\')"]', 'tool-htmlDecode'],
                ['button[onclick="runTool(\'rot13\')"]', 'tool-rot13'],
                ['button[onclick="runTool(\'punycode\')"]', 'tool-punycode'],
                ['button[onclick="runTool(\'extractIPs\')"]', 'tool-extractIPs'],
                ['button[onclick="runTool(\'extractEmails\')"]', 'tool-extractEmails'],
                ['button[onclick="runTool(\'extractSubdomains\')"]', 'tool-extractSubdomains'],
                ['button[onclick="runTool(\'extractURLs\')"]', 'tool-extractURLs'],
                ['button[onclick="runTool(\'extractIPv6\')"]', 'tool-extractIPv6'],
                ['button[onclick="runTool(\'extractCIDRs\')"]', 'tool-extractCIDRs'],
                ['button[onclick="runTool(\'extractMACs\')"]', 'tool-extractMACs'],
                ['button[onclick="runTool(\'extractHashes\')"]', 'tool-extractHashes'],
                ['button[onclick="runTool(\'extractJWTs\')"]', 'tool-extractJWTs'],
                ['button[onclick="runTool(\'extractAPIKeys\')"]', 'tool-extractAPIKeys'],
                ['button[onclick="runTool(\'extractUUIDs\')"]', 'tool-extractUUIDs'],
                ['button[onclick="runTool(\'extractBase64\')"]', 'tool-extractBase64'],
                ['button[onclick="runTool(\'extractPaths\')"]', 'tool-extractPaths'],
                ['button[onclick="runTool(\'extractPhones\')"]', 'tool-extractPhones'],
                ['button[onclick="runTool(\'extractDates\')"]', 'tool-extractDates'],
                ['button[onclick="runTool(\'extractIBANs\')"]', 'tool-extractIBANs'],
                ['button[onclick="runTool(\'extractBitcoin\')"]', 'tool-extractBitcoin'],
                ['button[onclick="runTool(\'extractOnion\')"]', 'tool-extractOnion'],
                ['button[onclick="runTool(\'extractETH\')"]', 'tool-extractETH'],
                ['button[onclick="runTool(\'extractCoords\')"]', 'tool-extractCoords'],
                ['button[onclick="runTool(\'extractCVE\')"]', 'tool-extractCVE'],
                ['button[onclick="runTool(\'extractCustom\')"]', 'tool-extractCustom'],
                ['button[onclick="runTool(\'jwtDecode\')"]', 'tool-jwt'],
                ['button[onclick="runTool(\'extractIPs\')"]', 'tool-ips'],
                ['button[onclick="runTool(\'extractEmails\')"]', 'tool-emails'],
                ['button[onclick="runTool(\'extractSubdomains\')"]', 'tool-subs'],
                ['button[onclick="runTool(\'extractURLs\')"]', 'tool-urls'],
                ['button[onclick="runTool(\'extractIPv6\')"]', 'tool-ipv6'],
                ['button[onclick="runTool(\'extractCIDRs\')"]', 'tool-cidrs'],
                ['button[onclick="runTool(\'extractMACs\')"]', 'tool-mac'],
                ['button[onclick="runTool(\'extractHashes\')"]', 'tool-hashes'],
                ['button[onclick="runTool(\'extractJWTs\')"]', 'tool-jwts'],
                ['button[onclick="runTool(\'extractAPIKeys\')"]', 'tool-keys'],
                ['button[onclick="runTool(\'extractUUIDs\')"]', 'tool-uuids'],
                ['button[onclick="runTool(\'extractBase64\')"]', 'tool-b64'],
                ['button[onclick="runTool(\'extractPaths\')"]', 'tool-paths'],
                ['button[onclick="runTool(\'extractPhones\')"]', 'tool-phones'],
                ['button[onclick="runTool(\'extractDates\')"]', 'tool-dates'],
                ['button[onclick="runTool(\'extractIBANs\')"]', 'tool-iban'],
                ['button[onclick="runTool(\'extractBitcoin\')"]', 'tool-btc'],
                ['button[onclick="runTool(\'extractCustom\')"]', 'tool-custom'],
                ['#tool-custom-regex', 'tool-customregex'],
                ['li[onclick^="skiftFane(\'geo-tab\'"]', 'tab-geo-tip'],
                ['#gt-input', 'gt-tip-lookup'],
                ['button[onclick="gtLookup()"]', 'gt-tip-lookup'],
                ['button[onclick="gtMyIp()"]', 'gt-tip-myip'],
                ['button[onclick="gtClearMap()"]', 'gt-tip-clear'],
                ['button[onclick="gtBatch()"]', 'gt-tip-batch'],
                ['button[onclick="gtExport(\'csv\')"]', 'gt-tip-export'],
                ['button[onclick="gtExport(\'json\')"]', 'gt-tip-export'],
                ['#gt-revdns', 'gt-tip-revdns'],
                ['button[onclick="gtRevDns()"]', 'gt-tip-revdns'],
                ['#gt-cidr', 'gt-tip-cidr'],
                ['button[onclick="gtCidr()"]', 'gt-tip-cidr'],
                ['button[onclick="gtDistance()"]', 'gt-tip-dist'],
                ['#gt-map', 'gt-tip-net'],
                ['p[data-key="gt-net-note"]', 'gt-tip-net']
            ];

            const ENGINE_TIP_KEYS = {
                google: 'eng-google', bing: 'eng-bing', duckduckgo: 'eng-duckduckgo', yandex: 'eng-yandex',
                shodan: 'eng-shodan', censys: 'eng-censys', github: 'eng-github', wayback: 'eng-wayback',
                crtsh: 'eng-crtsh', binaryedge: 'eng-binaryedge', fofa: 'eng-fofa', zoomeye: 'eng-zoomeye',
                leakix: 'eng-leakix', mailru: 'eng-mailru', rambler: 'eng-rambler', baidu: 'eng-baidu',
                sogou: 'eng-sogou', so360: 'eng-so360', shenma: 'eng-shenma', netlas: 'eng-netlas',
                onyphe: 'eng-onyphe', criminalip: 'eng-criminalip', greynoise: 'eng-greynoise',
                urlscan: 'eng-urlscan', intelx: 'eng-intelx', fullhunt: 'eng-fullhunt',
                publicwww: 'eng-publicwww', grepapp: 'eng-grepapp', dnsdumpster: 'eng-dnsdumpster',
                wigle: 'eng-wigle', hunter: 'eng-hunter',
                startpage: 'eng-startpage', archivetoday: 'eng-archivetoday', hibp: 'eng-hibp', leakcheck: 'eng-leakcheck', xsearch: 'eng-xsearch', quake: 'eng-quake', sourcegraph: 'eng-sourcegraph', viewdns: 'eng-viewdns', socialsearcher: 'eng-socialsearcher', truecaller: 'eng-truecaller', marginalia: 'eng-marginalia', gdelt: 'eng-gdelt', arxiv: 'eng-arxiv', semanticscholar: 'eng-semanticscholar', openalex: 'eng-openalex', pubmed: 'eng-pubmed', tumblr: 'eng-tumblr', flickr: 'eng-flickr', vimeo: 'eng-vimeo', substack: 'eng-substack', medium: 'eng-medium', quora: 'eng-quora', hackernews: 'eng-hackernews', companieshouse: 'eng-companieshouse', gleif: 'eng-gleif', opensecrets: 'eng-opensecrets', snusbase: 'eng-snusbase', hybridanalysis: 'eng-hybridanalysis', anyrun: 'eng-anyrun', mxtoolbox: 'eng-mxtoolbox', commoncrawl: 'eng-commoncrawl', etherscan: 'eng-etherscan', equasis: 'eng-equasis', kagi: 'eng-kagi', youcom: 'eng-youcom', swisscows: 'eng-swisscows', torch: 'eng-torch',
                mojeek: 'eng-mojeek', brave: 'eng-brave', ecosia: 'eng-ecosia', qwant: 'eng-qwant', metager: 'eng-metager', searxng: 'eng-searxng', ask: 'eng-ask', yahoo: 'eng-yahoo', yahoojp: 'eng-yahoojp', seznam: 'eng-seznam', naver: 'eng-naver', gitlab: 'eng-gitlab', searchcode: 'eng-searchcode',
                ripestat: 'eng-ripestat', ipinfo: 'eng-ipinfo', securitytrails: 'eng-securitytrails',
tineye: 'eng-tineye', googlelens: 'eng-googlelens', yandeximg: 'eng-yandeximg', bingvisual: 'eng-bingvisual', baiduimg: 'eng-baiduimg', imgops: 'eng-imgops', karmadecay: 'eng-karmadecay', pimeyes: 'eng-pimeyes',
tgstat: 'eng-tgstat', reddit: 'eng-reddit', pulsedive: 'eng-pulsedive',
facecheck: 'eng-facecheck', search4faces: 'eng-search4faces',
                telegramdirectory: 'eng-telegramdirectory',
                telemetr: 'eng-telemetr',
                vk: 'eng-vk',
                wikipedia: 'eng-wikipedia',
                wikidata: 'eng-wikidata',
                unpaywall: 'eng-unpaywall',
                urlhaus: 'eng-urlhaus',
                threatfox: 'eng-threatfox',
                malwarebazaar: 'eng-malwarebazaar',
                nominatim: 'eng-nominatim',
                pinterest: 'eng-pinterest',
                whatsmyname: 'eng-whatsmyname',
                exploitdb: 'eng-exploitdb',
                ghwbuckets: 'eng-ghwbuckets',
                perplexity: 'eng-perplexity', deepseek: 'eng-deepseek',
                epieos: 'eng-epieos',
                usersearch: 'eng-usersearch', ahmia: 'eng-ahmia', ahmiaonion: 'eng-ahmiaonion', onionsearchengine: 'eng-onionsearchengine', hiddenwiki: 'eng-hiddenwiki', torproject: 'eng-torproject', xuser: 'eng-xuser', instagram: 'eng-instagram', facebook: 'eng-facebook', linkedin: 'eng-linkedin', reddituser: 'eng-reddituser', githubuser: 'eng-githubuser', tiktok: 'eng-tiktok', twitch: 'eng-twitch', telegram: 'eng-telegram', steam: 'eng-steam', youtubeuser: 'eng-youtubeuser', soundcloud: 'eng-soundcloud', xtweets: 'eng-xtweets', xmedia: 'eng-xmedia', igtagged: 'eng-igtagged', fbposts: 'eng-fbposts', liposts: 'eng-liposts', redditposts: 'eng-redditposts', redditcomments: 'eng-redditcomments', ghrepos: 'eng-ghrepos', ghgists: 'eng-ghgists', ytvideos: 'eng-ytvideos', twitchvideos: 'eng-twitchvideos', tgchannel: 'eng-tgchannel', sctracks: 'eng-sctracks',
                flightradar24: 'eng-flightradar24',
                adsbexchange: 'eng-adsbexchange',
                flightaware: 'eng-flightaware',
                planespotters: 'eng-planespotters',
                jetphotos: 'eng-jetphotos',
                marinetraffic: 'eng-marinetraffic',
                vesselfinder: 'eng-vesselfinder',
                fleetmon: 'eng-fleetmon',
                otx: 'eng-otx',
                abuseipdb: 'eng-abuseipdb',
                maltiverse: 'eng-maltiverse',
                tornodes: 'eng-tornodes',
                builtwith: 'eng-builtwith',
                wappalyzer: 'eng-wappalyzer',
                netcraft: 'eng-netcraft',
                ghunt: 'eng-ghunt',
                insecam: 'eng-insecam',
                bluesky: 'eng-bluesky', mastodon: 'eng-mastodon', virustotal: 'eng-virustotal',
                opensanctions: 'eng-opensanctions', opencorporates: 'eng-opencorporates',
                offshoreleaks: 'eng-offshoreleaks', courtlistener: 'eng-courtlistener', edgar: 'eng-edgar',
                copernicus: 'eng-copernicus', firms: 'eng-firms', overpass: 'eng-overpass'
            };

            const LANG_INDEX = { da: 0, en: 1, de: 2, es: 3, zh: 4, ru: 5 };
            /* v9.468: tastaturgenveje vises sammen med fanebeskrivelsen i den fælles tooltip-stil */
            const TAB_SHORTCUTS = {
                'tab-gen': 'Alt+1', 'tab-geo-tip': 'Alt+2', 'tab-tools': 'Alt+3', 'tab-api': 'Alt+4',
                'tab-dash': 'Alt+5', 'tab-er-map': 'Alt+6', 'tab-case': 'Alt+7', 'tab-user': 'Alt+8'
            };

            function applyTooltips(lang) {
                const idx = LANG_INDEX[lang] ?? 1;
                TIP_TARGETS.forEach(([sel, key]) => {
                    const tip = TIPS[key];
                    if (!tip) return;
                    const tipText = tip[idx] + (TAB_SHORTCUTS[key] ? '  ·  ' + TAB_SHORTCUTS[key] : '');
                    document.querySelectorAll(sel).forEach(el => {
                        if (el.classList && el.classList.contains('od-kbdchip')) {
                            /* v9.283: ::after er reserveret til Ctrl+Enter-chippen - tooltip laegges paa et tipzone-span, saa chippen bliver i flowet ved hover */
                            var z9 = el.querySelector('.od-tipzone');
                            if (!z9) { z9 = document.createElement('span'); z9.className = 'od-tipzone'; el.appendChild(z9); }
                            if (z9.getAttribute('data-tip') !== tipText) z9.setAttribute('data-tip', tipText);
                            el.classList.remove('has-tip');
                            el.removeAttribute('data-tip');
                            return;
                        }
                        if (el.getAttribute('data-tip') !== tipText) el.setAttribute('data-tip', tipText); /* v9.139: kun re-saet ved aendring - stopper mutato-lus */
                        el.classList.add('has-tip');
                    });
                });
                Object.entries(ENGINE_TIP_KEYS).forEach(([engine, key]) => {
                    const tip = TIPS[key];
                    if (!tip) return;
                    document.querySelectorAll('[data-engine="' + engine + '"]').forEach(el => {
                        if (el.getAttribute('data-tip') !== tip[idx]) el.setAttribute('data-tip', tip[idx]); /* v9.139: kun re-saet ved aendring - stopper mutato-lus */
                        el.classList.add('has-tip');
                    });
                });
            }

            /* Kør ved start og hver gang sproget skiftes */
            document.addEventListener('DOMContentLoaded', () => {
                applyTooltips(odLsGet('dork_engine_lang') || 'da');
            });
            /* v9.374: vend motor-tooltip nedad, når knappen er tæt på den gennemsigtige sticky-header */
            document.addEventListener('mouseover', function (e) {
                var t = e.target;
                var b = t && t.closest ? t.closest('.engine-btn.has-tip[data-tip]') : null;
                if (!b) return;
                var tb = document.querySelector('.topbar');
                var h = tb && tb.getBoundingClientRect ? tb.getBoundingClientRect().bottom : 145;
                b.classList.toggle('od-tip-down', b.getBoundingClientRect().top < h + 20);
            }, true);
            /* v9.91: bruger-fanen genindstter pin-knapper EFTER dette tidspunkt – giv adgang til tooltip-funktionen */
            window.odApplyTooltips = applyTooltips;
            /* Enkel søgning: skriver den frie tekst ind i søgeords-feltet, så al eksisterende logik virker */
            window.applyQuickSearch = function (value) {
                const kw = document.getElementById('dork-keywords');
                if (kw) {
                    kw.value = value;
                    updateDork();
                }
            };
            /* Enter i enkel søgning: eksekverer søgningen med de valgte søgemaskiner – eller Google som standard */
            window.handleQuickSearchKey = function (event) {
                if (event.key !== 'Enter') return;
                event.preventDefault();
                const output = document.getElementById('dork-output');
                const currentLang = document.getElementById('languageSelect').value;
                const dict = translations[currentLang] || translations['en'];
                const text = output ? output.textContent : '';
                if (!text || !output.hasAttribute('data-active')) {
                    odToast(dict['msg-gen-first'] || 'Generer venligst forespørgsler først.', 'warn');
                    return;
                }
                if (typeof selectedSearchEngines !== 'undefined' && selectedSearchEngines.size > 0) {
                    searchSelectedEngines();
                } else {
                    /* Standard-søgemaskine: Google – registreres også i Live Dashboard */
                    engineUsage['google'] = (engineUsage['google'] || 0) + 1;
                    updateDashboardChart('Google', 1);
                    searchEngine('google');
                }
            };
            const _origSkiftSprog = window.skiftSprog;
            window.skiftSprog = function (lang) {
                _origSkiftSprog(lang);
                applyTooltips(lang);
                if (typeof odRenderChangelog === 'function') odRenderChangelog();
                if (typeof window.odUpdRetranslate === 'function') window.odUpdRetranslate();
                if (typeof window.renderDashboard === 'function') window.renderDashboard();
            };
            applyTooltips(odLsGet('dork_engine_lang') || 'da');
            if (typeof odRenderChangelog === 'function') odRenderChangelog();
        })();
 