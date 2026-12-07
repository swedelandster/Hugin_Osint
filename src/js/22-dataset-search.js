/* v9.561: local dataset search with dork operators.
   Import CSV/JSON/text files, index them locally, search with AND/OR/NOT/filetype:/site:/after:/before:.
   Everything stays in the browser (IndexedDB); nothing is uploaded. */
(function () {
  'use strict';
  var DB_NAME = 'hugin_datasets_v1';
  var STORE = 'files';
  var MAX_FILES = 200, MAX_CHARS = 2000000;

  function lang() {
    var s = document.getElementById('languageSelect');
    return (s && s.value) || 'da';
  }
  var T = {
    da: { title: 'Datasæt-søgning', hint: 'Importér CSV/JSON/tekst lokalt og søg med dork-operatorer (AND/OR/NOT, filetype:, site:, after:/before:). Alt forbliver i browseren.', pick: 'Importér filer', search: 'Søg i datasæt', empty: 'Ingen datasæt importeret endnu.', files: 'filer', hits: 'træf', noHits: 'Ingen træf.', err: 'Kunne ikke læse filen.', tooBig: 'Filen er for stor (maks. ~2 MB tekst).', cleared: 'Datasæt ryddet.' },
    en: { title: 'Dataset search', hint: 'Import CSV/JSON/text locally and search with dork operators (AND/OR/NOT, filetype:, site:, after:/before:). Everything stays in the browser.', pick: 'Import files', search: 'Search datasets', empty: 'No datasets imported yet.', files: 'files', hits: 'hits', noHits: 'No hits.', err: 'Could not read the file.', tooBig: 'File too large (max ~2 MB of text).', cleared: 'Datasets cleared.' },
    de: { title: 'Datensatz-Suche', hint: 'CSV/JSON/Text lokal importieren und mit Dork-Operatoren suchen (AND/OR/NOT, filetype:, site:, after:/before:). Alles bleibt im Browser.', pick: 'Dateien importieren', search: 'Datensätze durchsuchen', empty: 'Noch keine Datensätze importiert.', files: 'Dateien', hits: 'Treffer', noHits: 'Keine Treffer.', err: 'Datei konnte nicht gelesen werden.', tooBig: 'Datei zu groß (max. ~2 MB Text).', cleared: 'Datensätze geleert.' },
    es: { title: 'Búsqueda en conjuntos', hint: 'Importa CSV/JSON/texto localmente y busca con operadores dork (AND/OR/NOT, filetype:, site:, after:/before:). Todo queda en el navegador.', pick: 'Importar archivos', search: 'Buscar en conjuntos', empty: 'Aún no hay conjuntos importados.', files: 'archivos', hits: 'aciertos', noHits: 'Sin aciertos.', err: 'No se pudo leer el archivo.', tooBig: 'Archivo demasiado grande (máx. ~2 MB de texto).', cleared: 'Conjuntos borrados.' },
    zh: { title: '数据集搜索', hint: '在本地导入 CSV/JSON/文本，并用 dork 运算符搜索（AND/OR/NOT、filetype:、site:、after:/before:）。全部保留在浏览器中。', pick: '导入文件', search: '搜索数据集', empty: '尚未导入数据集。', files: '个文件', hits: '命中', noHits: '无命中。', err: '无法读取文件。', tooBig: '文件过大（最多约 2 MB 文本）。', cleared: '数据集已清空。' },
    ru: { title: 'Поиск по датасетам', hint: 'Импортируйте CSV/JSON/текст локально и ищите операторами dork (AND/OR/NOT, filetype:, site:, after:/before:). Всё остаётся в браузере.', pick: 'Импорт файлов', search: 'Поиск по датасетам', empty: 'Датасеты ещё не импортированы.', files: 'файлов', hits: 'совпадений', noHits: 'Совпадений нет.', err: 'Не удалось прочитать файл.', tooBig: 'Файл слишком большой (макс. ~2 МБ текста).', cleared: 'Датасеты очищены.' }
  };
  function t(k) { var d = T[lang()] || T.en; return d[k] || k; }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function extOf(name) { var m = /\.([a-z0-9]+)$/i.exec(String(name || '')); return m ? m[1].toLowerCase() : ''; }

  function openDb() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error('IndexedDB unavailable')); return; }
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () { req.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true }); };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }
  function dbAll(db) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(STORE, 'readonly');
      var req = tx.objectStore(STORE).getAll();
      req.onsuccess = function () { resolve(req.result || []); };
      req.onerror = function () { reject(req.error); };
    });
  }
  function dbPut(db, rec) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(STORE, 'readwrite');
      var req = tx.objectStore(STORE).add(rec);
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }
  function dbClear(db) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(STORE, 'readwrite');
      var req = tx.objectStore(STORE).clear();
      tx.oncomplete = function () { resolve(); };
      tx.onerror = function () { reject(tx.error); };
      req.onerror = function () { reject(req.error); };
    });
  }

  /* Parse a dork-like query into a predicate over a record's text/filename/ext/date. */
  function compile(q) {
    var terms = [];       /* must-match substrings (lowercase) */
    var exclude = [];     /* must-not-match */
    var orGroups = [];    /* each: array of any-match substrings */
    var exts = [];        /* filetype: */
    var sites = [];       /* site: substring of source url/filename */
    var after = '', before = '';
    var tokens = String(q || '').match(/"[^"]+"|\S+/g) || [];
    tokens.forEach(function (tok) {
      var neg = tok.charAt(0) === '-';
      var body = neg ? tok.slice(1) : tok;
      var m;
      if ((m = /^filetype:([^\s]+)$/i.exec(body))) { if (neg) exclude.push(m[1].toLowerCase()); else exts.push(m[1].toLowerCase()); return; }
      if ((m = /^site:([^\s]+)$/i.exec(body))) { sites.push(m[1].toLowerCase()); return; }
      if ((m = /^after:(\d{4}-\d{2}-\d{2})$/i.exec(body))) { after = m[1]; return; }
      if ((m = /^before:(\d{4}-\d{2}-\d{2})$/i.exec(body))) { before = m[1]; return; }
      if (/^or$/i.test(body)) { orGroups.push([]); return; }
      var val = body.replace(/^"/, '').replace(/"$/, '').toLowerCase();
      if (!val || val === 'and') return;
      if (orGroups.length && !neg) orGroups[orGroups.length - 1].push(val);
      else if (neg) exclude.push(val);
      else terms.push(val);
    });
    return function (rec) {
      var hay = (rec.name + '\n' + rec.text).toLowerCase();
      var ext = extOf(rec.name);
      if (exts.length && exts.indexOf(ext) < 0) return false;
      if (sites.length && !sites.some(function (s) { return hay.indexOf(s) >= 0; })) return false;
      if (after && rec.mtime < after) return false;
      if (before && rec.mtime > before) return false;
      for (var i = 0; i < terms.length; i++) if (hay.indexOf(terms[i]) < 0) return false;
      for (var j = 0; j < exclude.length; j++) if (hay.indexOf(exclude[j]) >= 0) return false;
      for (var k = 0; k < orGroups.length; k++) {
        var g = orGroups[k];
        if (g.length && !g.some(function (v) { return hay.indexOf(v) >= 0; })) return false;
      }
      return true;
    };
  }

  function inject() {
    if (document.getElementById('od-dataset-search')) return;
    var host = document.getElementById('tools-tab') || document.querySelector('.workspace');
    if (!host) return;
    var box = document.createElement('div');
    box.className = 'card';
    box.id = 'od-dataset-search';
    box.style.marginTop = '18px';
    box.innerHTML =
      '<h3 data-ds="title"></h3>' +
      '<p style="font-size:12px;color:var(--text-muted);margin:4px 0 10px;" data-ds="hint"></p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
      '<label class="od-file-pick"><span data-ds="pick"></span><input type="file" id="od-ds-file" class="od-file-native" multiple accept=".csv,.json,.txt,.md,.log,.xml,.yml,.yaml,.tsv"/></label>' +
      '<input type="text" id="od-ds-q" placeholder="site:gov filetype:csv epstein OR uap -shock" style="flex:2;min-width:240px;"/>' +
      '<button type="button" class="btn btn-sm" id="od-ds-go" data-ds="search"></button>' +
      '<button type="button" class="btn btn-sm" id="od-ds-clear">×</button>' +
      '</div>' +
      '<div id="od-ds-status" style="font-size:12px;color:var(--text-muted);margin-top:8px;"></div>' +
      '<div id="od-ds-out" class="dork-tips" style="display:none;margin-top:8px;max-height:320px;overflow:auto;"></div>';
    host.appendChild(box);
    applyLang();
    bind(box);
    refreshCount(box);
  }
  function applyLang() {
    document.querySelectorAll('#od-dataset-search [data-ds]').forEach(function (e) {
      var k = e.getAttribute('data-ds');
      if (k === 'title' || k === 'hint' || k === 'pick' || k === 'search') e.textContent = t(k);
    });
  }
  function status(box, msg) { var el = box.querySelector('#od-ds-status'); if (el) el.textContent = msg || ''; }
  function refreshCount(box) {
    openDb().then(dbAll).then(function (rows) {
      status(box, rows.length ? (rows.length + ' ' + t('files')) : t('empty'));
    }).catch(function () { status(box, t('empty')); });
  }
  function bind(box) {
    var fileIn = box.querySelector('#od-ds-file');
    var qIn = box.querySelector('#od-ds-q');
    var go = box.querySelector('#od-ds-go');
    var clearBtn = box.querySelector('#od-ds-clear');
    fileIn.addEventListener('change', function () {
      var files = Array.prototype.slice.call(fileIn.files || []).slice(0, MAX_FILES);
      if (!files.length) return;
      openDb().then(function (db) {
        var chain = Promise.resolve();
        files.forEach(function (f) {
          chain = chain.then(function () {
            return f.text().then(function (text) {
              if (text.length > MAX_CHARS) { status(box, t('tooBig') + ' (' + f.name + ')'); return; }
              var mtime = new Date(f.lastModified || Date.now()).toISOString().slice(0, 10);
              return dbPut(db, { name: f.name, ext: extOf(f.name), text: text.slice(0, MAX_CHARS), mtime: mtime, size: f.size });
            }).catch(function () { status(box, t('err') + ' (' + f.name + ')'); });
          });
        });
        return chain.then(function () { refreshCount(box); });
      }).catch(function () { status(box, t('err')); });
      fileIn.value = '';
    });
    function run() {
      var q = qIn.value.trim();
      var pred = compile(q);
      openDb().then(dbAll).then(function (rows) {
        var hits = rows.filter(pred).slice(0, 100);
        var out = box.querySelector('#od-ds-out');
        out.style.display = 'block';
        if (!hits.length) { out.innerHTML = '<p>' + esc(t('noHits')) + '</p>'; }
        else out.innerHTML = hits.map(function (r) {
          var idx = r.text.toLowerCase().indexOf((q.split(/\s+/)[0] || '').toLowerCase());
          var snip = idx >= 0 ? r.text.slice(Math.max(0, idx - 80), idx + 140) : r.text.slice(0, 220);
          return '<div class="api-item"><strong>' + esc(r.name) + '</strong><p>' + esc(snip.replace(/\s+/g, ' ')) + '</p></div>';
        }).join('');
        status(box, hits.length + ' ' + t('hits'));
      }).catch(function () { status(box, t('err')); });
    }
    go.addEventListener('click', run);
    qIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') run(); });
    clearBtn.addEventListener('click', function () {
      openDb().then(dbClear).then(function () { refreshCount(box); status(box, t('cleared')); }).catch(function () {});
    });
  }

  /* Suggest presets from current case/selection (IOC pivot-lite). */
  function suggest() {
    var out = [];
    try {
      var sel = window.getSelection && String(window.getSelection() || '').trim();
      if (sel) out.push({ label: 'selection', value: sel.slice(0, 120) });
    } catch (e) {}
    return out;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(inject, 400); });
  else setTimeout(inject, 400);
  var ls = document.getElementById('languageSelect');
  if (ls) ls.addEventListener('change', applyLang);
  window.odDatasetSuggest = suggest;
})();
