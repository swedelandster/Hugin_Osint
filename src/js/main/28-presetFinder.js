        /* v9.504: preset finder - soegning, risiko/motor-filtre, favoritter og senest brugte */
        (function () {
            'use strict';
            var PF_FAV = 'hugin_preset_favs_v1';
            var PF_REC = 'hugin_preset_recent_v1';
            var PF_MAX = 100;
            var shown = [];
            var PF_I18N = {
                da: { search: 'Søg i presets…', risk: 'Risiko', engine: 'Motor', low: 'Lav', medium: 'Medium', high: 'Høj', fav: 'Kun favoritter', recent: 'Senest brugt', empty: 'Ingen presets matcher.', hint: 'Søg ovenfor eller vælg fra kategorilisten nedenfor.', favOne: 'Tilføj til favoritter', unfav: 'Fjern fra favoritter' },
                en: { search: 'Search presets…', risk: 'Risk', engine: 'Engine', low: 'Low', medium: 'Medium', high: 'High', fav: 'Favorites only', recent: 'Recently used', empty: 'No presets match.', hint: 'Search above or pick from the category list below.', favOne: 'Add to favorites', unfav: 'Remove from favorites' },
                de: { search: 'Presets durchsuchen…', risk: 'Risiko', engine: 'Engine', low: 'Niedrig', medium: 'Mittel', high: 'Hoch', fav: 'Nur Favoriten', recent: 'Zuletzt verwendet', empty: 'Keine Presets gefunden.', hint: 'Oben suchen oder unten aus der Kategorieliste wählen.', favOne: 'Zu Favoriten hinzufügen', unfav: 'Aus Favoriten entfernen' },
                es: { search: 'Buscar presets…', risk: 'Riesgo', engine: 'Motor', low: 'Bajo', medium: 'Medio', high: 'Alto', fav: 'Solo favoritos', recent: 'Usados recientemente', empty: 'Ningún preset coincide.', hint: 'Busca arriba o elige en la lista de categorías.', favOne: 'Añadir a favoritos', unfav: 'Quitar de favoritos' },
                zh: { search: '搜索预设…', risk: '风险', engine: '引擎', low: '低', medium: '中', high: '高', fav: '仅收藏', recent: '最近使用', empty: '没有匹配的预设。', hint: '在上方搜索，或从下方类别列表中选择。', favOne: '加入收藏', unfav: '取消收藏' },
                ru: { search: 'Поиск пресетов…', risk: 'Риск', engine: 'Движок', low: 'Низкий', medium: 'Средний', high: 'Высокий', fav: 'Только избранное', recent: 'Недавние', empty: 'Нет подходящих пресетов.', hint: 'Ищите выше или выберите из списка категорий ниже.', favOne: 'Добавить в избранное', unfav: 'Удалить из избранного' }
            };
            function el(id) { return document.getElementById(id); }
            function lang() {
                var l = (el('languageSelect') || {}).value || '';
                if (l) return l;
                try { return odLsGet('dork_engine_lang') || 'da'; } catch (e) { return 'da'; }
            }
            function T() { return PF_I18N[lang()] || PF_I18N.en; }
            function lsGet(k, d) { try { var v = (typeof odLsGet === 'function') ? odLsGet(k) : localStorage.getItem(k); return v || d; } catch (e) { return d; } }
            function lsSet(k, v) { try { if (typeof odLsSet === 'function') odLsSet(k, v); else localStorage.setItem(k, v); } catch (e) { } }
            function arr(k) { try { var a = JSON.parse(lsGet(k, '[]')); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
            function save(k, a) { lsSet(k, JSON.stringify(a)); }
            function esc(v) { return (typeof window.odPmEsc === 'function') ? window.odPmEsc(v) : String(v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
            function all() {
                var sel = el('dork-preset-category'); if (!sel) return [];
                var out = [], groups = sel.querySelectorAll('optgroup');
                for (var i = 0; i < groups.length; i++) {
                    var g = groups[i], gk = g.getAttribute('data-group-key') || '', gl = (g.getAttribute('label') || '').trim();
                    var opts = g.querySelectorAll('option[value]:not([value=""])');
                    for (var j = 0; j < opts.length; j++) {
                        var o = opts[j];
                        var m = (typeof window.odPresetMetaFromOption === 'function') ? window.odPresetMetaFromOption(o) : { risk: 'medium', engine: 'Google' };
                        out.push({ value: o.value, label: (o.textContent || '').trim(), group: gl, gk: gk, risk: m.risk, engine: m.engine });
                    }
                }
                return out;
            }
            function renderEngineOptions() {
                var sel = el('od-pf-engine'); if (!sel) return;
                var cur = sel.value, set = {};
                all().forEach(function (it) { set[it.engine] = 1; });
                var engines = Object.keys(set).sort(function (a, b) { return a.localeCompare(b); });
                var html = '<option value="">' + esc(T().engine) + '</option>';
                engines.forEach(function (e) { html += '<option value="' + esc(e) + '">' + esc(e) + '</option>'; });
                sel.innerHTML = html;
                sel.value = cur || '';
            }
            function renderRiskOptions() {
                var sel = el('od-pf-risk'); if (!sel) return;
                var cur = sel.value;
                sel.innerHTML = '<option value="">' + esc(T().risk) + '</option>' +
                    '<option value="low">' + esc(T().low) + '</option>' +
                    '<option value="medium">' + esc(T().medium) + '</option>' +
                    '<option value="high">' + esc(T().high) + '</option>';
                sel.value = cur || '';
            }
            function renderRecents() {
                var box = el('od-pf-recent'); if (!box) return;
                var map = {}, rec = arr(PF_REC);
                all().forEach(function (it) { map[it.value] = it; });
                var html = '';
                rec.forEach(function (v) { var it = map[v]; if (it) html += '<button type="button" class="od-pf-chip" data-pf-val="' + esc(v) + '">' + esc(it.label) + '</button>'; });
                box.innerHTML = html ? '<span class="od-pf-chip-lbl">' + esc(T().recent) + '</span>' + html : '';
            }
            function render() {
                var box = el('od-pf-results'), empty = el('od-pf-empty');
                if (!box) return;
                var q = (el('od-pf-search').value || '').trim().toLowerCase();
                var risk = el('od-pf-risk').value || '';
                var engine = el('od-pf-engine').value || '';
                var favOnly = el('od-pf-fav').getAttribute('aria-pressed') === 'true';
                var fav = arr(PF_FAV), favSet = {};
                fav.forEach(function (v) { favSet[v] = 1; });
                var list = all().filter(function (it) {
                    if (risk && it.risk !== risk) return false;
                    if (engine && it.engine !== engine) return false;
                    if (favOnly && !favSet[it.value]) return false;
                    if (q && (it.label + ' ' + it.group + ' ' + it.value).toLowerCase().indexOf(q) < 0) return false;
                    return true;
                });
                if (!q && !risk && !engine && !favOnly) {
                    list = list.filter(function (it) { return favSet[it.value]; });
                    if (!list.length) { box.innerHTML = ''; shown = []; if (empty) { empty.hidden = false; empty.textContent = T().hint; } return; }
                }
                if (list.length > PF_MAX) list = list.slice(0, PF_MAX);
                shown = list;
                if (empty) { empty.hidden = list.length > 0; empty.textContent = T().empty; }
                if (!list.length) { box.innerHTML = ''; return; }
                var html = '';
                for (var k = 0; k < list.length; k++) {
                    var it = list[k], f = !!favSet[it.value];
                    html += '<button type="button" class="od-pf-item" role="option" data-pf-val="' + esc(it.value) + '">' +
                        '<span class="od-pf-star' + (f ? ' on' : '') + '" data-pf-fav="' + esc(it.value) + '" title="' + esc(f ? T().unfav : T().favOne) + '">' + (f ? '★' : '☆') + '</span>' +
                        '<span class="od-pf-label">' + esc(it.label) + '</span>' +
                        '<span class="od-pf-cat">' + esc(it.group) + '</span>' +
                        '<span class="od-pf-risk ' + it.risk + '">' + esc(T()[it.risk] || it.risk) + '</span>' +
                        '<span class="od-pf-engine">' + esc(it.engine) + '</span></button>';
                }
                box.innerHTML = html;
            }
            function remember(v) {
                var a = arr(PF_REC), i = a.indexOf(v);
                if (i >= 0) a.splice(i, 1);
                a.unshift(v); save(PF_REC, a.slice(0, 12));
            }
            function apply(v) {
                var sel = el('dork-preset-category'); if (!sel || !v) return;
                sel.value = v;
                sel.dispatchEvent(new Event('change', { bubbles: true }));
                remember(v); renderRecents(); render();
            }
            function toggleFav(v) {
                var a = arr(PF_FAV), i = a.indexOf(v);
                if (i >= 0) a.splice(i, 1); else a.unshift(v);
                save(PF_FAV, a); render();
            }
            function onClick(e) {
                var star = e.target && e.target.closest ? e.target.closest('[data-pf-fav]') : null;
                if (star) { e.preventDefault(); e.stopPropagation(); toggleFav(star.getAttribute('data-pf-fav')); return; }
                var item = e.target && e.target.closest ? e.target.closest('[data-pf-val]') : null;
                if (item) apply(item.getAttribute('data-pf-val'));
            }
            function syncLabels() {
                var s = el('od-pf-search'); if (s) s.placeholder = T().search;
                var b = el('od-pf-fav');
                if (b) { b.title = T().fav; b.setAttribute('aria-label', T().fav); }
            }
            function init() {
                if (!el('od-pf-search')) return;
                syncLabels(); renderRiskOptions(); renderEngineOptions(); renderRecents(); render();
                el('od-pf-search').addEventListener('input', render);
                el('od-pf-search').addEventListener('keydown', function (e) {
                    if (e.key === 'Enter' && shown.length) { e.preventDefault(); apply(shown[0].value); }
                    else if (e.key === 'Escape') { el('od-pf-search').value = ''; render(); }
                });
                el('od-pf-risk').addEventListener('change', render);
                el('od-pf-engine').addEventListener('change', render);
                el('od-pf-fav').addEventListener('click', function () {
                    var b = el('od-pf-fav'), on = b.getAttribute('aria-pressed') === 'true';
                    b.setAttribute('aria-pressed', on ? 'false' : 'true');
                    b.classList.toggle('on', !on);
                    render();
                });
                el('od-pf-results').addEventListener('click', onClick);
                el('od-pf-recent').addEventListener('click', onClick);
                var sel = el('dork-preset-category');
                if (sel) sel.addEventListener('change', function () { if (sel.value) { remember(sel.value); renderRecents(); } });
                window.odPresetFinderRender = function () { syncLabels(); renderRiskOptions(); renderEngineOptions(); renderRecents(); render(); };
                window.odPresetFinderRefresh = function () { try { renderEngineOptions(); renderRecents(); render(); } catch (e) { } };
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); });
            else setTimeout(init, 0);
        })();
