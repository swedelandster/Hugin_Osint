        /* v9.509: synlig fuld backup & gendannelse */
        (function () {
            'use strict';
            var T = {
                da: { title: 'Fuld backup & gendannelse', backup: 'Download fuld backup', restore: 'Gendan backup', hint: 'Backup indeholder alle data i browseren. Du kan vælge kryptering ved download. Gendannelse overskriver alle nuværende data.', warn: 'Gendannelse overskriver alle nuværende data. Fortsæt?', empty: 'Backup-funktionen er ikke tilgængelig.' },
                en: { title: 'Full backup & restore', backup: 'Download full backup', restore: 'Restore backup', hint: 'The backup contains all browser data. You can choose encryption when downloading. Restoring overwrites all current data.', warn: 'Restoring overwrites all current data. Continue?', empty: 'Backup function is not available.' },
                de: { title: 'Vollständige Sicherung & Wiederherstellung', backup: 'Vollständige Sicherung herunterladen', restore: 'Sicherung wiederherstellen', hint: 'Die Sicherung enthält alle Browserdaten. Beim Herunterladen kann Verschlüsselung gewählt werden. Wiederherstellen überschreibt alle aktuellen Daten.', warn: 'Wiederherstellen überschreibt alle aktuellen Daten. Fortfahren?', empty: 'Sicherungsfunktion nicht verfügbar.' },
                es: { title: 'Copia completa y restauración', backup: 'Descargar copia completa', restore: 'Restaurar copia', hint: 'La copia contiene todos los datos del navegador. Puedes elegir cifrado al descargar. Restaurar sobrescribe todos los datos actuales.', warn: 'Restaurar sobrescribe todos los datos actuales. ¿Continuar?', empty: 'La función de copia no está disponible.' },
                zh: { title: '完整备份与恢复', backup: '下载完整备份', restore: '恢复备份', hint: '备份包含浏览器中的所有数据。下载时可选择加密。恢复将覆盖所有当前数据。', warn: '恢复将覆盖所有当前数据。是否继续？', empty: '备份功能不可用。' },
                ru: { title: 'Полная резервная копия и восстановление', backup: 'Скачать полную копию', restore: 'Восстановить копию', hint: 'Копия содержит все данные браузера. При скачивании можно выбрать шифрование. Восстановление перезапишет все текущие данные.', warn: 'Восстановление перезапишет все текущие данные. Продолжить?', empty: 'Функция резервного копирования недоступна.' }
            };
            function lang() { try { var s = odLsGet('dork_engine_lang'); if (s) return s; } catch (e) { } var e = document.getElementById('languageSelect'); return (e && e.value) || 'da'; }
            function t() { return T[lang()] || T.en; }
            function render() {
                var box = document.getElementById('od-backup-ui'); if (!box) return;
                var d = t();
                box.innerHTML = '<h4>' + d.title + '</h4>' +
                    '<div class="od-backup-row"><button type="button" class="btn btn-sm btn-secondary" id="od-bak-full">' + d.backup + '</button>' +
                    '<button type="button" class="btn btn-sm btn-secondary" id="od-bak-restore">' + d.restore + '</button>' +
                    '<input type="file" id="od-bak-file" accept=".json,application/json" hidden></div>' +
                    '<p class="od-backup-hint">' + d.hint + '</p>';
                var full = document.getElementById('od-bak-full');
                if (full) full.addEventListener('click', function () {
                    if (typeof window.odFullBackup === 'function') window.odFullBackup();
                    else if (window.odToast) odToast(d.empty, 'err');
                });
                var btn = document.getElementById('od-bak-restore');
                var file = document.getElementById('od-bak-file');
                if (btn && file) btn.addEventListener('click', function () {
                    if (!window.confirm(d.warn)) return;
                    file.click();
                });
                if (file) file.addEventListener('change', function () {
                    if (typeof window.odFullRestore === 'function') window.odFullRestore(this);
                });
            }
            window.odBackupRender = render;
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(render, 0); });
            else setTimeout(render, 0);
        })();
