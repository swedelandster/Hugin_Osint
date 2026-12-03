        function skiftSprog(lang, odManual) {
            odLsSet('dork_engine_lang', lang);
            try { if (typeof odCsSyncAll === 'function') odCsSyncAll(); } catch (e) { }
            /* v9.18: manuelt sprogvalg i dropdownen vinder altid over landekode-tjek */
            if (odManual) { try { odLsSet('dork_engine_lang_manual', '1'); } catch (e) { } }
            /* v8.26: hvert deltrin er fejlisoleret - en enkelt fejl kan aldrig stoppe sprogskiftet */
            function tryStep(name, fn){ try { fn(); } catch(e){ console.warn('skiftSprog(' + lang + '): ' + name + ' fejlede:', e); } }
            tryStep('updateProxyPreview', function(){ if (typeof updateProxyPreview === 'function') updateProxyPreview(); });
            tryStep('odCustomApiRender', function(){ if (typeof odCustomApiRender === 'function') odCustomApiRender(); });
            tryStep('odKeysApplyTexts', function(){ if (typeof odKeysApplyTexts === 'function') odKeysApplyTexts(); });
            tryStep('odTooltips', function(){ if (typeof window.odApplyTooltips === 'function') window.odApplyTooltips(lang); });
            tryStep('odFoldAllSync', function(){ if (typeof window.odFoldAllSync === 'function') window.odFoldAllSync(); });
            tryStep('rerenderUpdResults', function(){ if (typeof rerenderUpdResults === 'function') rerenderUpdResults(); });
            tryStep('updBadgeRender', function(){ if (typeof updBadgeRender === 'function') updBadgeRender(); });
            tryStep('renderDashboard', function(){ if (typeof renderDashboard === 'function') renderDashboard(); });
            tryStep('odDocNav', function(){ if (typeof odDocNav === 'function') odDocNav(); });
            tryStep('odDocPanel', function(){ if (typeof odDocPanel === 'function') odDocPanel(); });
            tryStep('odGuideTip', function(){ if (typeof odGuideTip === 'function') odGuideTip(); }); /* v9.335: oversat tooltip paa quickguide-knappen */
            tryStep('odTitelOpdateret', function(){ if (typeof odTitelOpdateret === 'function') odTitelOpdateret(); });
            tryStep('odCaseRender', function(){ if (typeof odCaseRender === 'function') odCaseRender(); });
            tryStep('odRenderSessionList', function(){ if (typeof odRenderSessionList === 'function') odRenderSessionList(); });
            tryStep('odMemoRender', function(){ if (typeof odMemoRender === 'function') odMemoRender(); });
            tryStep('odSandboxSync', function(){ if (typeof odSandboxSync === 'function') odSandboxSync(); });
            tryStep('odLpSync', function(){ if (typeof odLpSync === 'function') odLpSync(); });
            tryStep('renderHistory', function(){ if (typeof renderHistory === 'function') renderHistory(); });
            tryStep('odAnonRerender', function(){ if (typeof odAnonRender === 'function') odAnonRender(); if (typeof odAnonTrackRender === 'function') odAnonTrackRender(); });
            /* v9.354: elementer med egne sprog-listeners (vaerktoejsgrupper, forbindelsesgraf,
               sagsstyring) blev aldrig oversat naar sproget blev sat programmatisk ved boot/fx
               landekode-tjek - kun ved manuelt valg i dropdownen. Nu kaldes de altid. */
            tryStep('odSocApply', function(){ if (typeof odSocApply === 'function') odSocApply(); });
            tryStep('huginERTranslate', function(){ if (typeof window.huginERTranslate === 'function') window.huginERTranslate(); });
            tryStep('huginCaseTranslate', function(){ if (typeof window.huginCaseTranslate === 'function') window.huginCaseTranslate(); });
            // Opdaterer html-taggets lang-attribut, så browseren kender det aktive sprog til datofelter m.m.
            document.documentElement.setAttribute('lang', lang);

            const dict = Object.assign({}, (typeof translations['en'] === 'object' && translations['en']) || {}, (typeof translations['da'] === 'object' && translations['da']) || {}, (typeof translations[lang] === 'object' && translations[lang]) || {}); /* fallback-kaede (v8.24): sprog -> dansk -> engelsk */
            document.querySelectorAll('[data-key]').forEach(el => {
                // Spring kort-containere over: Leaflet har erstattet indholdet med sit eget DOM,
                // og innerText-overskrivning ville ellers ødelægge kortet ved sprogskift
                if (el.classList && el.classList.contains('leaflet-container')) return;
                const key = el.getAttribute('data-key');
                if (dict[key]) el.innerText = dict[key];
            });
            document.querySelectorAll('[data-placeholder-key]').forEach(el => {
                const key = el.getAttribute('data-placeholder-key');
                if (dict[key]) el.setAttribute('placeholder', dict[key]);
            });
            document.querySelectorAll('[data-group-key]').forEach(el => {
                const key = el.getAttribute('data-group-key');
                if (dict[key]) el.setAttribute('label', dict[key]);
            });
            /* v9.354: data-key-title blev brugt i markup men aldrig udfoert */
            document.querySelectorAll('[data-key-title]').forEach(el => {
                const key = el.getAttribute('data-key-title');
                if (dict[key]) el.setAttribute('title', dict[key]);
            });
            /* v9.204: kategorierne vises altid alfabetisk paa det aktive sprog */
            tryStep('odSortPresets', function(){ odSortPresets(); });
            /* v9.207: versions-register-status foelger sproget (cache gen-anvendes uden nye kald) */
            tryStep('odVerReapply', function(){ var c = null; try { c = verRegValid(JSON.parse(odLsGet('od-ver-reg-cache') || 'null')); } catch (e2) {} if (c) verRegApply(c); });
            const output = document.getElementById('dork-output');
            if (!output.hasAttribute('data-active')) {
                output.innerText = dict["default-result"] || "Indtast søgekriterier...";
            }
            updateEngineSelectionStatus();
            if (typeof rawApiItems !== 'undefined' && document.getElementById('api-filter-count')) renderFilteredResults();
            // Genberegn kort-størrelse efter sprogskift (tekster kan ændre layoutet)
            if (typeof gtMap !== 'undefined' && gtMap) setTimeout(() => gtMap.invalidateSize(), 100);
            if (typeof geoMapInstance !== 'undefined' && geoMapInstance) setTimeout(() => geoMapInstance.invalidateSize(), 100);
        }
 