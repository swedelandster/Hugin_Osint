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
                da: { title: 'AI Agent', hint: 'Agenten kan bygge dorks, oprette sager, tilføje fund og noder i grafen.', provider: 'Udbyder', model: 'Model', endpoint: 'Endpoint', steps: 'Maks. trin', proxy: 'CORS-proxy', proxyWarn: 'Bruger proxy fra API-fanen – Authorization kan blive fjernet.', clear: 'Ryd samtale', send: 'Send', stop: 'Stop', placeholder: 'Skriv en opgave… fx “Byg en dork til PDF-filer på example.com og opret en sag.”', idle: 'Klar.', thinking: 'Tænker…', step: 'Trin', done: 'Færdig.', stopped: 'Stoppet.', error: 'Fejl', noKey: 'Mangler API-nøgle – åbn nøgleboksen under API & Proxy.', you: 'Dig', agent: 'Agent', tool: 'Værktøj', result: 'Resultat', maxSteps: 'Maks. antal trin er nået.' },
                en: { title: 'AI Agent', hint: 'The agent can build dorks, create cases, add findings and graph nodes.', provider: 'Provider', model: 'Model', endpoint: 'Endpoint', steps: 'Max steps', proxy: 'CORS proxy', proxyWarn: 'Uses the proxy from the API tab – Authorization headers may be stripped.', clear: 'Clear chat', send: 'Send', stop: 'Stop', placeholder: 'Describe a task… e.g. “Build a dork for PDFs on example.com and create a case.”', idle: 'Ready.', thinking: 'Thinking…', step: 'Step', done: 'Done.', stopped: 'Stopped.', error: 'Error', noKey: 'Missing API key – open the vault under API & Proxy.', you: 'You', agent: 'Agent', tool: 'Tool', result: 'Result', maxSteps: 'Maximum steps reached.' },
                de: { title: 'KI-Agent', hint: 'Der Agent kann Dorks bauen, Fälle erstellen sowie Funde und Graph-Knoten hinzufügen.', provider: 'Anbieter', model: 'Modell', endpoint: 'Endpoint', steps: 'Max. Schritte', proxy: 'CORS-Proxy', proxyWarn: 'Nutzt den Proxy aus dem API-Tab – Authorization-Header können entfernt werden.', clear: 'Chat leeren', send: 'Senden', stop: 'Stopp', placeholder: 'Aufgabe beschreiben… z. B. „Baue einen Dork für PDFs auf example.com und erstelle einen Fall.“', idle: 'Bereit.', thinking: 'Denkt…', step: 'Schritt', done: 'Fertig.', stopped: 'Gestoppt.', error: 'Fehler', noKey: 'API-Schlüssel fehlt – Tresor unter API & Proxy öffnen.', you: 'Du', agent: 'Agent', tool: 'Werkzeug', result: 'Ergebnis', maxSteps: 'Maximale Schrittzahl erreicht.' },
                es: { title: 'Agente IA', hint: 'El agente puede crear dorks, casos, hallazgos y nodos del grafo.', provider: 'Proveedor', model: 'Modelo', endpoint: 'Endpoint', steps: 'Pasos máx.', proxy: 'Proxy CORS', proxyWarn: 'Usa el proxy de la pestaña API: las cabeceras Authorization pueden eliminarse.', clear: 'Limpiar chat', send: 'Enviar', stop: 'Detener', placeholder: 'Describe una tarea… p. ej. «Crea un dork para PDF en example.com y abre un caso».', idle: 'Listo.', thinking: 'Pensando…', step: 'Paso', done: 'Hecho.', stopped: 'Detenido.', error: 'Error', noKey: 'Falta la clave API: abre la caja fuerte en API y proxy.', you: 'Tú', agent: 'Agente', tool: 'Herramienta', result: 'Resultado', maxSteps: 'Se alcanzó el máximo de pasos.' },
                zh: { title: 'AI 智能体', hint: '智能体可以构建 dork、创建案件、添加发现和关系图节点。', provider: '提供方', model: '模型', endpoint: '端点', steps: '最大步数', proxy: 'CORS 代理', proxyWarn: '使用 API 标签页中的代理——Authorization 头可能被移除。', clear: '清空对话', send: '发送', stop: '停止', placeholder: '描述任务……例如“为 example.com 的 PDF 构建 dork 并创建案件”。', idle: '就绪。', thinking: '思考中……', step: '步骤', done: '完成。', stopped: '已停止。', error: '错误', noKey: '缺少 API 密钥——请在 API 与代理中打开保险库。', you: '你', agent: '智能体', tool: '工具', result: '结果', maxSteps: '已达到最大步数。' },
                ru: { title: 'AI-агент', hint: 'Агент умеет строить dork, создавать дела, добавлять находки и узлы графа.', provider: 'Провайдер', model: 'Модель', endpoint: 'Endpoint', steps: 'Макс. шагов', proxy: 'CORS-прокси', proxyWarn: 'Использует прокси из вкладки API — заголовок Authorization может быть удалён.', clear: 'Очистить чат', send: 'Отправить', stop: 'Стоп', placeholder: 'Опишите задачу… например «Построй dork для PDF на example.com и создай дело».', idle: 'Готов.', thinking: 'Думает…', step: 'Шаг', done: 'Готово.', stopped: 'Остановлено.', error: 'Ошибка', noKey: 'Нет API-ключа — откройте хранилище в API и прокси.', you: 'Вы', agent: 'Агент', tool: 'Инструмент', result: 'Результат', maxSteps: 'Достигнут лимит шагов.' }
            };
            var conversation = [];
            var running = false, abortCtl = null;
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
            function executeTool(name, a) {
                a = a || {};
                switch (name) {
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
                { type: 'function', function: { name: 'global_search', description: 'Search stored cases, dork history and network history.', parameters: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'], additionalProperties: false } } }
            ];
            function systemPrompt() {
                return 'You are Hugin Agent, an OSINT assistant embedded in the Hugin app. Use the provided tools to build dorks, manage cases, add findings, and edit the entity graph. Prefer tools over describing actions. Never invent tool results. Be concise. When a task is done, summarize what changed.';
            }
            function postJSON(url, headers, body) {
                abortCtl = new AbortController();
                var tid = setTimeout(function () { try { abortCtl.abort(); } catch (e) { } }, 90000);
                return fetch(url, { method: 'POST', headers: headers, signal: abortCtl.signal, body: JSON.stringify(body) }).then(function (res) {
                    if (!res.ok) return res.text().catch(function () { return ''; }).then(function (txt) { throw new Error('HTTP ' + res.status + (txt ? ' – ' + txt.slice(0, 200) : '')); });
                    return res.json();
                }).finally(function () { clearTimeout(tid); abortCtl = null; });
            }
            function proxyURL(url, useProxy) {
                var proxy = '';
                try { proxy = ((el('api-proxy-url') || {}).value || '').trim(); } catch (e) { }
                return (useProxy && proxy) ? proxy + encodeURIComponent(url) : url;
            }
            async function callOpenAI(base, model, key, messages, useProxy) {
                var url = proxyURL(String(base || '').replace(/\/+$/, '') + '/chat/completions', useProxy);
                var headers = { 'Content-Type': 'application/json' };
                if (key) headers['Authorization'] = 'Bearer ' + key;
                var data = await postJSON(url, headers, { model: model, messages: messages, tools: TOOLS, tool_choice: 'auto', temperature: 0.2 });
                if (data && data.error) throw new Error(data.error.message || 'provider error');
                var msg = data && data.choices && data.choices[0] && data.choices[0].message;
                if (!msg) throw new Error('empty model response');
                return msg;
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
            async function callAnthropic(base, model, key, messages, useProxy) {
                var url = proxyURL(String(base || '').replace(/\/+$/, '') + '/messages', useProxy);
                var headers = { 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' };
                var conv = anthropicMessages(messages);
                var tools = TOOLS.map(function (t) { return { name: t.function.name, description: t.function.description, input_schema: t.function.parameters }; });
                var body = { model: model, max_tokens: 1200, messages: conv.messages, tools: tools };
                if (conv.system) body.system = conv.system;
                var data = await postJSON(url, headers, body);
                if (data && data.error) throw new Error(data.error.message || 'provider error');
                var blocks = (data && data.content) || [];
                var text = blocks.filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('\n');
                var calls = blocks.filter(function (b) { return b.type === 'tool_use'; }).map(function (b) { return { id: b.id, type: 'function', function: { name: b.name, arguments: JSON.stringify(b.input || {}) } }; });
                return { role: 'assistant', content: text || null, tool_calls: calls.length ? calls : undefined };
            }
            async function callLLM(p, base, model, key, messages, useProxy) {
                var d = PROVIDERS[p] || PROVIDERS.deepseek;
                if (d.protocol === 'anthropic') return callAnthropic(base, model, key, messages, useProxy);
                return callOpenAI(base, model, key, messages, useProxy);
            }
            async function send() {
                if (running) return;
                var inp = el('ai-input'); var text = inp ? inp.value.trim() : '';
                if (!text) return;
                addMsg('user', text); if (inp) inp.value = '';
                if (!conversation.length) conversation.push({ role: 'system', content: systemPrompt() });
                conversation.push({ role: 'user', content: text });
                setBusy(true);
                var p = provider();
                var base = (el('ai-endpoint') || {}).value || (PROVIDERS[p] || {}).base || '';
                var model = (el('ai-model') || {}).value || (PROVIDERS[p] || {}).model || '';
                var maxSteps = Math.max(1, Math.min(12, parseInt((el('ai-steps') || {}).value, 10) || 6));
                var useProxy = !!(el('ai-proxy') && el('ai-proxy').checked);
                var tr = t();
                try {
                    var key = await getKey(p);
                    var _pd = PROVIDERS[p] || {};
                    if (_pd.needsKey && !key) throw new Error(tr.noKey);
                    for (var step = 0; step < maxSteps; step++) {
                        status(tr.thinking + ' · ' + tr.step + ' ' + (step + 1) + '/' + maxSteps);
                        var msg = await callLLM(p, base, model, key, conversation, useProxy);
                        conversation.push(msg);
                        if (msg.content) addMsg('assistant', msg.content);
                        var calls = msg.tool_calls || [];
                        if (!calls.length) break;
                        for (var i = 0; i < calls.length; i++) {
                            var c = calls[i];
                            var fn = (c.function && c.function.name) || 'unknown';
                            var args = {};
                            try { args = JSON.parse((c.function && c.function.arguments) || '{}'); } catch (e) { args = {}; }
                            addTool(fn, args);
                            var result;
                            try { result = executeTool(fn, args); } catch (e) { result = { error: String(e.message || e) }; }
                            addToolResult(result);
                            conversation.push({ role: 'tool', tool_call_id: c.id, content: JSON.stringify(result) });
                        }
                        if (step === maxSteps - 1) status(tr.maxSteps, 'warn');
                    }
                    if (!running) status(tr.stopped); else status(tr.done);
                } catch (e) {
                    var m = String(e && e.message || e);
                    if (e && e.name === 'AbortError') { addMsg('assistant', tr.stopped); status(tr.stopped, 'warn'); }
                    else { addMsg('assistant', tr.error + ': ' + m); status(tr.error, 'err'); }
                } finally { setBusy(false); }
            }
            function stop() { running = false; if (abortCtl) { try { abortCtl.abort(); } catch (e) { } } setBusy(false); status(t().stopped, 'warn'); }
            function clear() {
                conversation = []; var c = el('ai-chat'); if (c) c.innerHTML = '';
                status(t().cleared || t().idle);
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
                if (el('ai-proxy')) el('ai-proxy').checked = !!c.proxy;
                ['ai-model', 'ai-endpoint', 'ai-steps', 'ai-proxy'].forEach(function (id) { var e = el(id); if (e) e.addEventListener('change', saveSettings); });
                if (el('ai-send')) el('ai-send').addEventListener('click', send);
                if (el('ai-stop')) el('ai-stop').addEventListener('click', stop);
                if (el('ai-clear')) el('ai-clear').addEventListener('click', clear);
                var inp = el('ai-input');
                if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } });
                applyLang(); setBusy(false);
            }
            function saveSettings() {
                saveCfg({ provider: provider(), model: (el('ai-model') || {}).value || '', base: (el('ai-endpoint') || {}).value || '', steps: parseInt((el('ai-steps') || {}).value, 10) || 6, proxy: !!(el('ai-proxy') && el('ai-proxy').checked) });
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); });
            else setTimeout(init, 0);
        })();
