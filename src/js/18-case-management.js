
/* HUGIN Case Management – isolated local case store – i18n: alle 6 sprog */
(function(){
 'use strict';
 const KEY='hugin_case_management_v1';
 const $=id=>document.getElementById(id);
 const state={cases:[],selected:null};
 /* v9.590: undo/redo – snapshots of the case list around every save */
 const undoStack=[], redoStack=[]; let lastSnap=null;
 /* v9.598: case templates and folder/tag filters */
 var CASE_TEMPLATES = {
   blank: {},
   investigation: { title: 'New investigation', priority: 'normal', tags: ['investigation'], note: 'Scope:\nSources to check:\nNext steps:' },
   breach: { title: 'Data breach response', priority: 'high', tags: ['breach'], note: 'Affected systems:\nIndicators:\nNotification requirements:' },
   due: { title: 'Due diligence', priority: 'normal', tags: ['due-diligence'], note: 'Entity:\nOwnership:\nRed flags:' },
   person: { title: 'Person of interest', priority: 'normal', tags: ['person'], note: 'Identity:\nAccounts:\nAssociates:' }
 };
 var hcTagFilter = '';
 function snap(){ return JSON.stringify(state.cases); }
 function persist(){ try{ localStorage.setItem(KEY,JSON.stringify({version:2,cases:state.cases,updatedAt:stamp()})); }catch(e){ notify(tr('storageFail'),'warn'); } }
 function restoreSnap(json){ try{ state.cases=JSON.parse(json)||[]; }catch(e){ state.cases=[]; } if(!state.cases.some(c=>c.id===state.selected)) state.selected=state.cases[0]?state.cases[0].id:null; if(state.selected) syncActive(state.selected); persist(); render(); }
 window.huginCaseUndo=function(){ if(!undoStack.length)return; const prev=undoStack.pop(); redoStack.push(snap()); lastSnap=prev; restoreSnap(prev); };
 window.huginCaseRedo=function(){ if(!redoStack.length)return; const next=redoStack.pop(); undoStack.push(snap()); lastSnap=next; restoreSnap(next); };
 const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const stamp=()=>new Date().toISOString();
 const I18N={ en:{kickerCase:'HUGIN // INVESTIGATION WORKSPACE',navTab:' Cases',headTitle:'Case Management',headSub:'Keep investigations, findings, notes, sources and next steps together in one case workspace.',statCases:'Cases',statOpen:'Active',statClosed:'Closed',btnExportAll:'Export cases',btnImport:'Import',invContext:'Investigation context',btnInvestLink:'Link active session + graph',btnInvestUnlink:'Remove link',btnInvestExport:'Investigation package',btnInvestImport:'Import package',investTitle:'Session + cases + graph + dashboard',listTitle:'Investigations',btnNew:'＋ New case',searchPh:'Search cases…',privacy:'Privacy: cases are stored only locally in this browser. Export a JSON backup regularly if you want to move or archive your cases.',autoCapture:'Send searches to active case',capToastOn:'Searches are now saved to the active case',capToastOff:'Automatic saving is off',capCaseTitle:'Search findings',capKicker:'Search',newCaseTitle:'New investigation',statusActive:'Active',statusPaused:'Paused',statusClosed:'Closed',noMatch:'No cases match the search.',emptyList:'No cases yet. Create a case to begin.',welcomeTitle:'Your investigation archive',welcomeText:'Create a case to collect purpose, status, notes, links and documented findings. Data is stored locally in the browser.',welcomeTextSelect:'Pick a case or create a new one to collect purpose, status, notes, links and findings.',btnCreate:'＋ Create case',welcomeBtnFirst:'Create first case',createdLbl:'Created',updatedLbl:'Last changed',btnExportCase:'Export case',btnDeleteCase:'Delete case',lblTitle:'Case title',lblStatus:'Status',lblPriority:'Priority',lblOwner:'Owner / analyst',ownerPh:'Name or initials',lblSummary:'Purpose and summary',summaryPh:'What is being investigated, and what is the working hypothesis?',prioLow:'Low',prioNormal:'Normal',prioHigh:'High',prioUrgent:'Critical',secNotes:'Notes and work log',cntNotes:'{n} entries',notePh:'Add an observation, decision or next step…',btnAddNote:'Add note',secSources:'Sources and links',cntLinks:'{n} links',srcTitlePh:'Source name / description',btnAddSource:'Add source',secFindings:'Findings and observations',cntFindings:'{n} findings',findingTitlePh:'Short title of the finding',findingDescPh:'Describe the finding, source and confidence level…',btnAddFinding:'Record finding',entryCreated:'Created',entryAdded:'Added to case',entryUpdated:'Updated',noEntries:'No entries yet.',entryFallback:'Entry',delEntryTip:'Delete entry',delEntryConfirm:'Delete this entry?',delCaseConfirm:'Delete the case "{r}" and all its notes, links and findings?',invalidUrl:'Enter a valid http/https address.',imported:'Cases imported.',importFailed:'Import failed. The file is not a valid HUGIN case export.',storageFail:'Local storage failed. Export your cases.',btnDemo:'Try a demo case'} };
 const lang=()=>{const el=$('languageSelect');const v=el?String(el.value||'en').slice(0,2):'en';return I18N[v]?v:'en';};
 const tr=k=>(I18N.en&&I18N.en[k])||k;
 const trN=(k,n)=>tr(k).replace('{n}',n);
 const trC=(k,n)=>{if(n===1){var k1=k+'One';var d=(I18N.en&&I18N.en[k1])||'';if(d)return d.replace('{n}',n);}return trN(k,n);};
const I18N_EXT = {"findingType":{"da":"Type","en":"Type","de":"Typ","es":"Tipo","zh":"类型","ru":"Тип"},"findingValue":{"da":"Værdi","en":"Value","de":"Wert","es":"Valor","zh":"值","ru":"Значение"},"findingSource":{"da":"Kilde","en":"Source","de":"Quelle","es":"Fuente","zh":"来源","ru":"Источник"},"findingConfidence":{"da":"Konfidens","en":"Confidence","de":"Konfidenz","es":"Confianza","zh":"置信度","ru":"Достоверность"},"findingStatus":{"da":"Status","en":"Status","de":"Status","es":"Estado","zh":"状态","ru":"Статус"},"findingTags":{"da":"Nøgleord","en":"Tags","de":"Tags","es":"Etiquetas","zh":"标签","ru":"Теги"},"findingRelTo":{"da":"Relater til","en":"Relate to","de":"Verknüpfen mit","es":"Relacionar con","zh":"关联到","ru":"Связать с"},"findingRelType":{"da":"Relations-type","en":"Relation type","de":"Beziehungstyp","es":"Tipo de relación","zh":"关系类型","ru":"Тип связи"},"findingDesc":{"da":"Beskrivelse","en":"Description","de":"Beschreibung","es":"Descripción","zh":"描述","ru":"Описание"},"findingFile":{"da":"Vedhæft fil (hash + evt. indlejret)","en":"Attach file (hash + optional embedding)","de":"Datei anhängen (Hash + optional eingebettet)","es":"Adjuntar archivo (hash + incrustación opcional)","zh":"附加文件（哈希 + 可选内嵌）","ru":"Прикрепить файл (хеш + опционально встроить)"},"findingValuePh":{"da":"fx IP, domæne, e-mail, wallet…","en":"e.g. IP, domain, email, wallet…","de":"z. B. IP, Domain, E-Mail, Wallet…","es":"p. ej. IP, dominio, correo, wallet…","zh":"例如 IP、域名、邮箱、钱包…","ru":"например IP, домен, e-mail, кошелёк…"},"findingSourcePh":{"da":"Kilde-URL eller beskrivelse","en":"Source URL or description","de":"Quell-URL oder Beschreibung","es":"URL de fuente o descripción","zh":"来源 URL 或描述","ru":"URL источника или описание"},"findingTagsPh":{"da":"fx malware, dk, verified","en":"e.g. malware, dk, verified","de":"z. B. malware, dk, verified","es":"p. ej. malware, dk, verified","zh":"例如 malware、dk、verified","ru":"например malware, dk, verified"},"relNone":{"da":"– ingen –","en":"– none –","de":"– keine –","es":"– ninguna –","zh":"– 无 –","ru":"– нет –"},"type_person":{"da":"Person","en":"Person","de":"Person","es":"Persona","zh":"人物","ru":"Лицо"},"type_domain":{"da":"Domæne","en":"Domain","de":"Domain","es":"Dominio","zh":"域名","ru":"Домен"},"type_ip":{"da":"IP-adresse","en":"IP address","de":"IP-Adresse","es":"Dirección IP","zh":"IP 地址","ru":"IP-адрес"},"type_email":{"da":"E-mail","en":"Email","de":"E-Mail","es":"Correo","zh":"邮箱","ru":"E-mail"},"type_phone":{"da":"Telefon","en":"Phone","de":"Telefon","es":"Teléfono","zh":"电话","ru":"Телефон"},"type_crypto":{"da":"Krypto","en":"Crypto","de":"Krypto","es":"Cripto","zh":"加密货币","ru":"Крипто"},"type_hash":{"da":"Hash","en":"Hash","de":"Hash","es":"Hash","zh":"哈希","ru":"Хеш"},"type_document":{"da":"Dokument","en":"Document","de":"Dokument","es":"Documento","zh":"文档","ru":"Документ"},"type_search":{"da":"Søgning","en":"Search","de":"Suche","es":"Búsqueda","zh":"搜索","ru":"Поиск"},"type_other":{"da":"Andet","en":"Other","de":"Sonstiges","es":"Otro","zh":"其他","ru":"Другое"},"conf_low":{"da":"Lav","en":"Low","de":"Niedrig","es":"Baja","zh":"低","ru":"Низкая"},"conf_medium":{"da":"Middel","en":"Medium","de":"Mittel","es":"Media","zh":"中","ru":"Средняя"},"conf_high":{"da":"Høj","en":"High","de":"Hoch","es":"Alta","zh":"高","ru":"Высокая"},"status_unverified":{"da":"Uverificeret","en":"Unverified","de":"Unbestätigt","es":"Sin verificar","zh":"未验证","ru":"Не проверено"},"status_verified":{"da":"Verificeret","en":"Verified","de":"Bestätigt","es":"Verificado","zh":"已验证","ru":"Подтверждено"},"status_rejected":{"da":"Afvist","en":"Rejected","de":"Verworfen","es":"Rechazado","zh":"已拒绝","ru":"Отклонено"},"rel_related":{"da":"relateret","en":"related","de":"verwandt","es":"relacionado","zh":"相关","ru":"связано"},"rel_confirms":{"da":"bekræfter","en":"confirms","de":"bestätigt","es":"confirma","zh":"证实","ru":"подтверждает"},"rel_contradicts":{"da":"modsiger","en":"contradicts","de":"widerspricht","es":"contradice","zh":"矛盾","ru":"противоречит"},"rel_derived":{"da":"afledt af","en":"derived from","de":"abgeleitet von","es":"derivado de","zh":"源自","ru":"производное от"},"secCustody":{"da":"Kæde af varetægt","en":"Chain of custody","de":"Beweiskette","es":"Cadena de custodia","zh":"证据链","ru":"Цепочка хранения"},"cntCustody":{"da":"{n} poster","en":"{n} entries","de":"{n} Einträge","es":"{n} entradas","zh":"{n} 条记录","ru":"{n} записей"},"btnVerifyChain":{"da":"Verificér kæde","en":"Verify chain","de":"Kette prüfen","es":"Verificar cadena","zh":"验证证据链","ru":"Проверить цепочку"},"btnSnapshot":{"da":"Tag øjebliksbillede","en":"Take snapshot","de":"Snapshot erstellen","es":"Tomar instantánea","zh":"创建快照","ru":"Сделать снимок"},"btnVerifyFile":{"da":"Verificér fil","en":"Verify file","de":"Datei prüfen","es":"Verificar archivo","zh":"验证文件","ru":"Проверить файл"},"btnVerify":{"da":"Verificér","en":"Verify","de":"Prüfen","es":"Verificar","zh":"验证","ru":"Проверить"},"btnRelate":{"da":"Relatér","en":"Relate","de":"Verknüpfen","es":"Relacionar","zh":"关联","ru":"Связать"},"secSnapshots":{"da":"Øjebliksbilleder","en":"Snapshots","de":"Snapshots","es":"Instantáneas","zh":"快照","ru":"Снимки"},"cntSnapshots":{"da":"{n} øjebliksbilleder","en":"{n} snapshots","de":"{n} Snapshots","es":"{n} instantáneas","zh":"{n} 个快照","ru":"{n} снимков"},"noSnapshots":{"da":"Ingen øjebliksbilleder endnu.","en":"No snapshots yet.","de":"Noch keine Snapshots.","es":"Aún no hay instantáneas.","zh":"尚无快照。","ru":"Снимков пока нет."},"noCustody":{"da":"Ingen kæde endnu.","en":"No chain yet.","de":"Noch keine Kette.","es":"Aún no hay cadena.","zh":"尚无证据链。","ru":"Цепочки пока нет."},"evText":{"da":"Fundets indhold","en":"Finding content","de":"Inhalt des Fundes","es":"Contenido del hallazgo","zh":"发现内容","ru":"Содержимое находки"},"evFile":{"da":"Vedhæftet fil","en":"Attached file","de":"Angehängte Datei","es":"Archivo adjunto","zh":"附件","ru":"Вложенный файл"},"evSnapshot":{"da":"Øjebliksbillede","en":"Snapshot","de":"Snapshot","es":"Instantánea","zh":"快照","ru":"Снимок"},"evAdd":{"da":"Bevis","en":"Evidence","de":"Beleg","es":"Evidencia","zh":"证据","ru":"Доказательство"},"findingAdded":{"da":"Fund tilføjet og hashet","en":"Finding added and hashed","de":"Fund hinzugefügt und gehasht","es":"Hallazgo añadido y hasheado","zh":"发现已添加并计算哈希","ru":"Находка добавлена и захеширована"},"fileTooBig":{"da":"Filen er for stor (maks. 512 KB indlejres)","en":"File too large (max 512 KB embedded)","de":"Datei zu groß (max. 512 KB eingebettet)","es":"Archivo demasiado grande (máx. 512 KB incrustados)","zh":"文件过大（最多内嵌 512 KB）","ru":"Файл слишком велик (встроить можно до 512 КБ)"},"fileHashOnly":{"da":"Filen er for stor – kun SHA-256 gemmes","en":"File too large – only SHA-256 is stored","de":"Datei zu groß – nur SHA-256 wird gespeichert","es":"Archivo demasiado grande: solo se guarda SHA-256","zh":"文件过大——仅保存 SHA-256","ru":"Файл слишком велик — сохраняется только SHA-256"},"cryptoFail":{"da":"SHA-256 er ikke tilgængelig i denne browser","en":"SHA-256 is not available in this browser","de":"SHA-256 ist in diesem Browser nicht verfügbar","es":"SHA-256 no está disponible en este navegador","zh":"此浏览器不支持 SHA-256","ru":"SHA-256 недоступен в этом браузере"},"hashOk":{"da":"Hash matcher","en":"Hash matches","de":"Hash stimmt","es":"El hash coincide","zh":"哈希匹配","ru":"Хеш совпадает"},"hashFail":{"da":"Hash matcher IKKE","en":"Hash does NOT match","de":"Hash stimmt NICHT","es":"El hash NO coincide","zh":"哈希不匹配","ru":"Хеш НЕ совпадает"},"snapshotSaved":{"da":"Øjebliksbillede gemt","en":"Snapshot saved","de":"Snapshot gespeichert","es":"Instantánea guardada","zh":"快照已保存","ru":"Снимок сохранён"},"chainOk":{"da":"Kæden er intakt ({n} poster)","en":"Chain is intact ({n} entries)","de":"Kette ist intakt ({n} Einträge)","es":"La cadena está intacta ({n} entradas)","zh":"证据链完整（{n} 条记录）","ru":"Цепочка цела ({n} записей)"},"chainFail":{"da":"Kæden er brudt ved post {n}","en":"Chain is broken at entry {n}","de":"Kette ist bei Eintrag {n} gebrochen","es":"La cadena está rota en la entrada {n}","zh":"证据链在第 {n} 条记录处断裂","ru":"Цепочка нарушена на записи {n}"},"sigOk":{"da":"Signatur og hash er gyldige","en":"Signature and hash are valid","de":"Signatur und Hash sind gültig","es":"Firma y hash son válidos","zh":"签名与哈希有效","ru":"Подпись и хеш действительны"},"sigFail":{"da":"Signatur eller hash er ugyldig","en":"Signature or hash is invalid","de":"Signatur oder Hash ist ungültig","es":"Firma o hash no válidos","zh":"签名或哈希无效","ru":"Подпись или хеш недействительны"},"unsignedImport":{"da":"Filen er usigneret. Importér alligevel?","en":"The file is unsigned. Import anyway?","de":"Die Datei ist unsigniert. Trotzdem importieren?","es":"El archivo no está firmado. ¿Importar igualmente?","zh":"文件未签名。仍要导入吗？","ru":"Файл не подписан. Всё равно импортировать?"},"unsignedFile":{"da":"Filen er usigneret","en":"The file is unsigned","de":"Die Datei ist unsigniert","es":"El archivo no está firmado","zh":"文件未签名","ru":"Файл не подписан"},"exportedSigned":{"da":"Signeret eksport gemt","en":"Signed export saved","de":"Signierter Export gespeichert","es":"Exportación firmada guardada","zh":"已保存签名导出","ru":"Подписанный экспорт сохранён"},"signFail":{"da":"Signering fejlede – eksport uden signatur","en":"Signing failed – export without signature","de":"Signierung fehlgeschlagen – Export ohne Signatur","es":"Firma fallida: exportación sin firma","zh":"签名失败——导出未签名","ru":"Подписание не удалось — экспорт без подписи"},"verifyWithFile":{"da":"Vælg den originale fil for at verificere","en":"Choose the original file to verify","de":"Originaldatei zum Prüfen wählen","es":"Elige el archivo original para verificar","zh":"选择原始文件进行验证","ru":"Выберите исходный файл для проверки"},"secIntegrity":{"da":"Integritet","en":"Integrity","de":"Integrität","es":"Integridad","zh":"完整性","ru":"Целостность"},"trustKey":{"da":"Betroet signaturnøgle","en":"Trusted signing key","de":"Vertrauenswürdiger Signaturschlüssel","es":"Clave de firma de confianza","zh":"受信任的签名密钥","ru":"Доверенный ключ подписи"},"trustNone":{"da":"ikke fastgjort","en":"not pinned","de":"nicht gepinnt","es":"sin fijar","zh":"未固定","ru":"не закреплён"},"trustPin":{"da":"Fastgør nøgle","en":"Pin key","de":"Schlüssel pinnen","es":"Fijar clave","zh":"固定密钥","ru":"Закрепить ключ"},"trustClear":{"da":"Ryd fastgørelse","en":"Clear pin","de":"Pin löschen","es":"Quitar fijación","zh":"清除固定","ru":"Снять закрепление"},"trustPinned":{"da":"Nøgle fastgjort","en":"Key pinned","de":"Schlüssel gepinnt","es":"Clave fijada","zh":"密钥已固定","ru":"Ключ закреплён"},"trustMatch":{"da":"signeret med betroet nøgle","en":"signed with trusted key","de":"mit vertrauenswürdigem Schlüssel signiert","es":"firmado con clave de confianza","zh":"已用受信任密钥签名","ru":"подписано доверенным ключом"},"trustNotPinned":{"da":"nøglen er ikke pinnet","en":"the key is not pinned","de":"der Schlüssel ist nicht gepinnt","es":"la clave no está fijada","zh":"密钥未固定","ru":"ключ не закреплён"},"trustMismatch":{"da":"ADVARSEL: signeret med en ANDEN nøgle end den fastgjorte","en":"WARNING: signed with a DIFFERENT key than the pinned one","de":"WARNUNG: mit einem ANDEREN Schlüssel als dem gepinnten signiert","es":"AVISO: firmado con una clave DISTINTA de la fijada","zh":"警告：签名密钥与已固定密钥不同","ru":"ВНИМАНИЕ: подписано ДРУГИМ ключом, отличным от закреплённого"},"trustMismatchImport":{"da":"Filen er signeret med en anden nøgle end den fastgjorte. Importér alligevel?","en":"The file is signed with a different key than the pinned one. Import anyway?","de":"Die Datei ist mit einem anderen Schlüssel als dem gepinnten signiert. Trotzdem importieren?","es":"El archivo está firmado con una clave distinta de la fijada. ¿Importar igualmente?","zh":"文件签名密钥与已固定密钥不同。仍要导入吗？","ru":"Файл подписан другим ключом, отличным от закреплённого. Всё равно импортировать?"},"trustCleared":{"da":"Fastgørelse fjernet","en":"Pin cleared","de":"Pin entfernt","es":"Fijación eliminada","zh":"已清除固定","ru":"Закрепление снято"},"extTime":{"da":"Ekstern tid","en":"External time","de":"Externe Zeit","es":"Hora externa","zh":"外部时间","ru":"Внешнее время"},"extTimeFetch":{"da":"Hent ekstern tid","en":"Fetch external time","de":"Externe Zeit abrufen","es":"Obtener hora externa","zh":"获取外部时间","ru":"Получить внешнее время"},"extTimeNone":{"da":"ingen attestation endnu","en":"no attestation yet","de":"noch keine Bestätigung","es":"aún sin atestación","zh":"尚无证明","ru":"аттестации пока нет"},"extTimeOk":{"da":"Ekstern tid hentet","en":"External time fetched","de":"Externe Zeit abgerufen","es":"Hora externa obtenida","zh":"已获取外部时间","ru":"Внешнее время получено"},"extTimeFail":{"da":"Kunne ikke hente ekstern tid (offline/CORS)","en":"Could not fetch external time (offline/CORS)","de":"Externe Zeit konnte nicht abgerufen werden (offline/CORS)","es":"No se pudo obtener la hora externa (offline/CORS)","zh":"无法获取外部时间（离线/CORS）","ru":"Не удалось получить внешнее время (офлайн/CORS)"},"extTimeCustomPh":{"da":"Valgfri JSON-tid-URL","en":"Optional JSON time URL","de":"Optionale JSON-Zeit-URL","es":"URL opcional de hora JSON","zh":"可选 JSON 时间 URL","ru":"Необязательный URL JSON-времени"},"secStandard":{"da":"Standardeksport","en":"Standard export","de":"Standardexport","es":"Exportación estándar","zh":"标准导出","ru":"Стандартный экспорт"},"expStix":{"da":"STIX 2.1","en":"STIX 2.1","de":"STIX 2.1","es":"STIX 2.1","zh":"STIX 2.1","ru":"STIX 2.1"},"expMisp":{"da":"MISP JSON","en":"MISP JSON","de":"MISP JSON","es":"MISP JSON","zh":"MISP JSON","ru":"MISP JSON"},"expGraphml":{"da":"GraphML","en":"GraphML","de":"GraphML","es":"GraphML","zh":"GraphML","ru":"GraphML"},"expCsv":{"da":"CSV","en":"CSV","de":"CSV","es":"CSV","zh":"CSV","ru":"CSV"},"expDone":{"da":"Eksport gemt","en":"Export saved","de":"Export gespeichert","es":"Exportación guardada","zh":"导出已保存","ru":"Экспорт сохранён"},"expManifest":{"da":"SHA-256-manifest","en":"SHA-256 manifest","de":"SHA-256-Manifest","es":"Manifiesto SHA-256","zh":"SHA-256 清单","ru":"Манифест SHA-256"},"vaultLockedSign":{"da":"Nøgleboksen er låst – eksport uden signatur","en":"Vault is locked – export without signature","de":"Vault ist gesperrt – Export ohne Signatur","es":"Vault bloqueado: exportación sin firma","zh":"保险库已锁定——导出未签名","ru":"Хранилище заблокировано — экспорт без подписи"},"findingTitle":{"da":"Fundtitel","en":"Finding title","de":"Fundtitel","es":"Título del hallazgo","zh":"发现标题","ru":"Заголовок находки"},"caseFileKicker":{"da":"SAGSARKIV //","en":"CASE FILE //","de":"FALLAKTE //","es":"EXPEDIENTE //","zh":"案件档案 //","ru":"КАРТОЧКА ДЕЛА //"},"act_case_create":{"da":"Sag oprettet","en":"Case created","de":"Fall erstellt","es":"Caso creado","zh":"案件已创建","ru":"Дело создано"},"act_case_create_auto":{"da":"Sag oprettet automatisk","en":"Case created automatically","de":"Fall automatisch erstellt","es":"Caso creado automáticamente","zh":"案件自动创建","ru":"Дело создано автоматически"},"act_case_status":{"da":"Status ændret","en":"Status changed","de":"Status geändert","es":"Estado cambiado","zh":"状态已更改","ru":"Статус изменён"},"act_case_priority":{"da":"Prioritet ændret","en":"Priority changed","de":"Priorität geändert","es":"Prioridad cambiada","zh":"优先级已更改","ru":"Приоритет изменён"},"act_finding_add":{"da":"Fund tilføjet","en":"Finding added","de":"Fund hinzugefügt","es":"Hallazgo añadido","zh":"发现已添加","ru":"Находка добавлена"},"act_finding_auto_add":{"da":"Søgningsfund tilføjet","en":"Search finding added","de":"Suchfund hinzugefügt","es":"Hallazgo de búsqueda añadido","zh":"搜索发现已添加","ru":"Находка поиска добавлена"},"act_finding_auto_update":{"da":"Søgningsfund opdateret","en":"Search finding updated","de":"Suchfund aktualisiert","es":"Hallazgo de búsqueda actualizado","zh":"搜索发现已更新","ru":"Находка поиска обновлена"},"act_finding_remove":{"da":"Fund slettet","en":"Finding removed","de":"Fund entfernt","es":"Hallazgo eliminado","zh":"发现已删除","ru":"Находка удалена"},"act_note_add":{"da":"Note tilføjet","en":"Note added","de":"Notiz hinzugefügt","es":"Nota añadida","zh":"笔记已添加","ru":"Заметка добавлена"},"act_note_remove":{"da":"Note slettet","en":"Note removed","de":"Notiz entfernt","es":"Nota eliminada","zh":"笔记已删除","ru":"Заметка удалена"},"act_link_add":{"da":"Kilde tilføjet","en":"Source added","de":"Quelle hinzugefügt","es":"Fuente añadida","zh":"来源已添加","ru":"Источник добавлен"},"act_link_remove":{"da":"Kilde slettet","en":"Source removed","de":"Quelle entfernt","es":"Fuente eliminada","zh":"来源已删除","ru":"Источник удалён"},"act_evidence_add":{"da":"Bevis tilføjet","en":"Evidence added","de":"Beleg hinzugefügt","es":"Evidencia añadida","zh":"证据已添加","ru":"Доказательство добавлено"},"act_relation_add":{"da":"Relation tilføjet","en":"Relation added","de":"Beziehung hinzugefügt","es":"Relación añadida","zh":"关系已添加","ru":"Связь добавлена"},"act_snapshot":{"da":"Øjebliksbillede taget","en":"Snapshot taken","de":"Snapshot erstellt","es":"Instantánea tomada","zh":"已创建快照","ru":"Снимок создан"},"act_case_export":{"da":"Sag eksporteret","en":"Case exported","de":"Fall exportiert","es":"Caso exportado","zh":"案件已导出","ru":"Дело экспортировано"},"act_case_import":{"da":"Sag importeret","en":"Case imported","de":"Fall importiert","es":"Caso importado","zh":"案件已导入","ru":"Дело импортировано"},"act_time_external":{"da":"Ekstern tid hentet","en":"External time fetched","de":"Externe Zeit abgerufen","es":"Hora externa obtenida","zh":"已获取外部时间","ru":"Внешнее время получено"},"act_other":{"da":"Handling","en":"Action","de":"Aktion","es":"Acción","zh":"操作","ru":"Действие"},"cntNotesOne":{"da":"1 post","en":"1 entry","de":"1 Eintrag","es":"1 entrada","zh":"1 条记录","ru":"1 запись"},"cntLinksOne":{"da":"1 link","en":"1 link","de":"1 Link","es":"1 enlace","zh":"1 个链接","ru":"1 ссылка"},"cntFindingsOne":{"da":"1 fund","en":"1 finding","de":"1 Fund","es":"1 hallazgo","zh":"1 条发现","ru":"1 находка"},"cntCustodyOne":{"da":"1 post","en":"1 entry","de":"1 Eintrag","es":"1 entrada","zh":"1 条记录","ru":"1 запись"},"cntSnapshotsOne":{"da":"1 øjebliksbillede","en":"1 snapshot","de":"1 Snapshot","es":"1 instantánea","zh":"1 个快照","ru":"1 снимок"},"impStandard":{"da":"Importér standard","en":"Import standard","de":"Standard importieren","es":"Importar estándar","zh":"导入标准格式","ru":"Импорт стандарта"},"expPdf":{"da":"PDF-rapport","en":"PDF report","de":"PDF-Bericht","es":"Informe PDF","zh":"PDF 报告","ru":"PDF-отчёт"},"trustExport":{"da":"Eksportér nøgle","en":"Export key","de":"Schlüssel exportieren","es":"Exportar clave","zh":"导出密钥","ru":"Экспорт ключа"},"trustImport":{"da":"Registrér nøgle","en":"Register key","de":"Schlüssel registrieren","es":"Registrar clave","zh":"注册密钥","ru":"Зарегистрировать ключ"},"trustRemoveExternal":{"da":"Fjern ekstern","en":"Remove external","de":"Externen entfernen","es":"Quitar externa","zh":"移除外部","ru":"Удалить внешний"},"trustExported":{"da":"Signaturnøgle eksporteret","en":"Signing key exported","de":"Signaturschlüssel exportiert","es":"Clave de firma exportada","zh":"签名密钥已导出","ru":"Ключ подписи экспортирован"},"trustRegistered":{"da":"Ekstern nøgle registreret","en":"External key registered","de":"Externer Schlüssel registriert","es":"Clave externa registrada","zh":"外部密钥已注册","ru":"Внешний ключ зарегистрирован"},"trustImportFail":{"da":"Kunne ikke registrere nøglen (format eller signatur)","en":"Could not register the key (format or signature)","de":"Schlüssel konnte nicht registriert werden (Format oder Signatur)","es":"No se pudo registrar la clave (formato o firma)","zh":"无法注册密钥（格式或签名）","ru":"Не удалось зарегистрировать ключ (формат или подпись)"},"trustLabelPrompt":{"da":"Navn til denne nøgle (fx modtager eller kollega):","en":"Label for this key (e.g. recipient or colleague):","de":"Bezeichnung für diesen Schlüssel (z. B. Empfänger):","es":"Nombre para esta clave (p. ej. destinatario):","zh":"此密钥的名称（例如收件人或同事）：","ru":"Название ключа (например, получатель):"},"trustPickRemove":{"da":"Nummer på den eksterne nøgle, du vil fjerne:","en":"Number of the external key to remove:","de":"Nummer des zu entfernenden externen Schlüssels:","es":"Número de la clave externa a eliminar:","zh":"要移除的外部密钥编号：","ru":"Номер внешнего ключа для удаления:"},"trustNoneExternal":{"da":"Ingen eksterne nøgler registreret","en":"No external keys registered","de":"Keine externen Schlüssel registriert","es":"No hay claves externas registradas","zh":"未注册外部密钥","ru":"Внешние ключи не зарегистрированы"},"trustExternal":{"da":"eksterne nøgler","en":"external keys","de":"externe Schlüssel","es":"claves externas","zh":"外部密钥","ru":"внешние ключи"},"extTimeExportFile":{"da":"Gem tidsattestation","en":"Save time attestation","de":"Zeitbestätigung speichern","es":"Guardar atestación","zh":"保存时间证明","ru":"Сохранить аттестацию"},"extTimeImportFile":{"da":"Indlæs tidsattestation","en":"Load time attestation","de":"Zeitbestätigung laden","es":"Cargar atestación","zh":"加载时间证明","ru":"Загрузить аттестацию"},"extTimeImported":{"da":"importeret","en":"imported","de":"importiert","es":"importada","zh":"已导入","ru":"импортировано"},"extTimeVerified":{"da":"signatur bekræftet","en":"signature verified","de":"Signatur bestätigt","es":"firma verificada","zh":"签名已验证","ru":"подпись подтверждена"},"extTimeVerifyFail":{"da":"Tidsattestationen kunne ikke bekræftes","en":"The time attestation could not be verified","de":"Die Zeitbestätigung konnte nicht bestätigt werden","es":"No se pudo verificar la atestación","zh":"无法验证时间证明","ru":"Не удалось подтвердить аттестацию"},"extTimeManual":{"da":"Registrér manuelt","en":"Record manually","de":"Manuell erfassen","es":"Registrar manualmente","zh":"手动记录","ru":"Записать вручную"},"extTimeManualSource":{"da":"Kilde (fx TSA-kvittering, brev, systemur):","en":"Source (e.g. TSA receipt, letter, system clock):","de":"Quelle (z. B. TSA-Quittung, Brief, Systemuhr):","es":"Fuente (p. ej. recibo TSA, carta, reloj del sistema):","zh":"来源（例如 TSA 回执、信件、系统时钟）：","ru":"Источник (например, квитанция TSA, письмо, системные часы):"},"extTimeManualTs":{"da":"Tidspunkt (ISO 8601, fx 2026-12-03T10:00:00Z):","en":"Timestamp (ISO 8601, e.g. 2026-12-03T10:00:00Z):","de":"Zeitpunkt (ISO 8601, z. B. 2026-12-03T10:00:00Z):","es":"Marca de tiempo (ISO 8601, p. ej. 2026-12-03T10:00:00Z):","zh":"时间戳（ISO 8601，例如 2026-12-03T10:00:00Z）：","ru":"Метка времени (ISO 8601, например 2026-12-03T10:00:00Z):"},"extTimeManualNeed":{"da":"Angiv en kilde for den manuelle attestation","en":"Enter a source for the manual attestation","de":"Geben Sie eine Quelle für die manuelle Bestätigung an","es":"Indica una fuente para la atestación manual","zh":"请为手动证明输入来源","ru":"Укажите источник для ручной аттестации"},"extTimeManualBadTs":{"da":"Tidspunktet er ikke en gyldig ISO 8601-dato","en":"The timestamp is not a valid ISO 8601 date","de":"Der Zeitpunkt ist kein gültiges ISO-8601-Datum","es":"La marca de tiempo no es una fecha ISO 8601 válida","zh":"时间戳不是有效的 ISO 8601 日期","ru":"Метка времени не является корректной датой ISO 8601"},"trustCopy":{"da":"Kopiér","en":"Copy","de":"Kopieren","es":"Copiar","zh":"复制","ru":"Копировать"},"trustCopied":{"da":"Fingeraftryk kopieret","en":"Fingerprint copied","de":"Fingerabdruck kopiert","es":"Huella copiada","zh":"指纹已复制","ru":"Отпечаток скопирован"},"outCopied":{"da":"Resultat kopieret","en":"Result copied","de":"Ergebnis kopiert","es":"Resultado copiado","zh":"结果已复制","ru":"Результат скопирован"},"exportCsv":{"da":"CSV","en":"CSV","de":"CSV","es":"CSV","zh":"CSV","ru":"CSV"},"exportJson":{"da":"JSON","en":"JSON","de":"JSON","es":"JSON","zh":"JSON","ru":"JSON"},"exportDone":{"da":"Eksporteret","en":"Exported","de":"Exportiert","es":"Exportado","zh":"已导出","ru":"Экспортировано"},"sendAll":{"da":"Send alle resultater","en":"Send all results","de":"Alle Ergebnisse senden","es":"Enviar todos los resultados","zh":"发送全部结果","ru":"Отправить все результаты"},"sendAllDone":{"da":"{n} resultater sendt til sag","en":"{n} results sent to case","de":"{n} Ergebnisse an den Fall gesendet","es":"{n} resultados enviados al caso","zh":"已将 {n} 条结果发送到案件","ru":"{n} результатов отправлено в дело"},"secGovernance":{"da":"Styring & GDPR","en":"Governance & GDPR","de":"Steuerung & DSGVO","es":"Gobernanza y RGPD","zh":"治理与 GDPR","ru":"Управление и GDPR"},"actorNone":{"da":"ingen aktør","en":"no actor","de":"kein Akteur","es":"sin actor","zh":"无操作者","ru":"нет оператора"},"actorPh":{"da":"Aktør (navn/initialer)","en":"Actor (name/initials)","de":"Akteur (Name/Kürzel)","es":"Actor (nombre/iniciales)","zh":"操作者（姓名/首字母）","ru":"Оператор (имя/инициалы)"},"actorSave":{"da":"Gem aktør","en":"Save actor","de":"Akteur speichern","es":"Guardar actor","zh":"保存操作者","ru":"Сохранить оператора"},"actorSaved":{"da":"Aktør gemt","en":"Actor saved","de":"Akteur gespeichert","es":"Actor guardado","zh":"操作者已保存","ru":"Оператор сохранён"},"days":{"da":"dage","en":"days","de":"Tage","es":"días","zh":"天","ru":"дней"},"retentionOffLbl":{"da":"Ingen retention","en":"No retention","de":"Keine Aufbewahrung","es":"Sin retención","zh":"无保留期","ru":"Без хранения"},"retentionSet":{"da":"Retention sat til {n} dage","en":"Retention set to {n} days","de":"Aufbewahrung auf {n} Tage gesetzt","es":"Retención fijada en {n} días","zh":"保留期设为 {n} 天","ru":"Срок хранения: {n} дней"},"retentionOff":{"da":"Retention slået fra","en":"Retention disabled","de":"Aufbewahrung deaktiviert","es":"Retención desactivada","zh":"保留期已关闭","ru":"Хранение отключено"},"retentionExpired":{"da":"retention udløbet","en":"retention expired","de":"Aufbewahrung abgelaufen","es":"retención vencida","zh":"保留期已过","ru":"срок хранения истёк"},"retentionNone":{"da":"Ingen sager har overskredet retention","en":"No cases exceed retention","de":"Keine Fälle überschreiten die Aufbewahrung","es":"Ningún caso supera la retención","zh":"没有案件超过保留期","ru":"Нет дел с истёкшим сроком"},"retentionPurgeConfirm":{"da":"Udrens {n} sag(er) der har overskredet retention? Dette kan ikke fortrydes.","en":"Purge {n} case(s) past retention? This cannot be undone.","de":"{n} Fall/Fälle nach Ablauf der Aufbewahrung endgültig löschen? Nicht rückgängig zu machen.","es":"¿Purgar {n} caso(s) que superan la retención? No se puede deshacer.","zh":"清除 {n} 个超过保留期的案件？此操作无法撤销。","ru":"Удалить {n} дел с истёкшим сроком? Это нельзя отменить."},"retentionPurged":{"da":"{n} sag(er) udrenset","en":"{n} case(s) purged","de":"{n} Fall/Fälle gelöscht","es":"{n} caso(s) purgado(s)","zh":"已清除 {n} 个案件","ru":"Удалено дел: {n}"},"btnAnonymize":{"da":"Anonymisér sag","en":"Anonymize case","de":"Fall anonymisieren","es":"Anonimizar caso","zh":"匿名化案件","ru":"Анонимизировать дело"},"btnPurge":{"da":"Udrens sag","en":"Purge case","de":"Fall löschen","es":"Purgar caso","zh":"清除案件","ru":"Удалить дело"},"btnRetentionPurge":{"da":"Udrens udløbne","en":"Purge expired","de":"Abgelaufene löschen","es":"Purgar vencidos","zh":"清除过期","ru":"Удалить истёкшие"},"anonConfirm":{"da":"Anonymisér sagen? Persondata i noter, fund og kilder fjernes. Kæden bevares. Dette kan ikke fortrydes.","en":"Anonymize the case? Personal data in notes, findings and sources is removed. The chain is kept. This cannot be undone.","de":"Fall anonymisieren? Personenbezogene Daten in Notizen, Funden und Quellen werden entfernt. Die Kette bleibt erhalten. Nicht rückgängig zu machen.","es":"¿Anonimizar el caso? Se eliminan los datos personales de notas, hallazgos y fuentes. La cadena se conserva. No se puede deshacer.","zh":"匿名化案件？笔记、发现和来源中的个人数据将被移除。证据链保留。此操作无法撤销。","ru":"Анонимизировать дело? Персональные данные в заметках, находках и источниках будут удалены. Цепочка сохраняется. Это нельзя отменить."},"anonDone":{"da":"Sag anonymiseret","en":"Case anonymized","de":"Fall anonymisiert","es":"Caso anonimizado","zh":"案件已匿名化","ru":"Дело анонимизировано"},"anonBadge":{"da":"anonymiseret","en":"anonymized","de":"anonymisiert","es":"anonimizado","zh":"已匿名化","ru":"анонимизировано"},"redacted":{"da":"fjernet","en":"redacted","de":"entfernt","es":"redactado","zh":"已移除","ru":"удалено"},"purgeConfirm":{"da":"Udrens sagen permanent? Alle data slettes. Dette kan ikke fortrydes.","en":"Permanently purge the case? All data is deleted. This cannot be undone.","de":"Fall endgültig löschen? Alle Daten werden gelöscht. Nicht rückgängig zu machen.","es":"¿Purgar el caso permanentemente? Se eliminan todos los datos. No se puede deshacer.","zh":"永久清除案件？所有数据将被删除。此操作无法撤销。","ru":"Безвозвратно удалить дело? Все данные будут удалены. Это нельзя отменить."},"purgeDone":{"da":"Sag udrenset","en":"Case purged","de":"Fall gelöscht","es":"Caso purgado","zh":"案件已清除","ru":"Дело удалено"},"act_case_anonymize":{"da":"Sag anonymiseret","en":"Case anonymized","de":"Fall anonymisiert","es":"Caso anonimizado","zh":"案件已匿名化","ru":"Дело анонимизировано"}};
  Object.keys(I18N_EXT).forEach(function(k){ if(I18N.en&&I18N_EXT[k]&&I18N_EXT[k].en) I18N.en[k]=I18N_EXT[k].en; });

  /* v9.478: bevisintegritet – SHA-256, kæde, snapshots og signeret eksport */
  const SIGNK='hugin_evidence_signing_v1';
  const MAX_EMBED=512*1024;
  function canon(v){
    if(v===null||typeof v!=='object')return JSON.stringify(v);
    if(Array.isArray(v))return '['+v.map(canon).join(',')+']';
    var ks=Object.keys(v).filter(function(k){return v[k]!==undefined;}).sort();
    return '{'+ks.map(function(k){return JSON.stringify(k)+':'+canon(v[k]);}).join(',')+'}';
  }
  async function sha256Hex(data){
    if(!(window.crypto&&window.crypto.subtle))throw new Error('crypto-unavailable');
    var buf;
    if(typeof data==='string')buf=new TextEncoder().encode(data);
    else if(data instanceof ArrayBuffer)buf=data;
    else buf=new Uint8Array(data);
    var dig=await crypto.subtle.digest('SHA-256',buf);
    return Array.prototype.map.call(new Uint8Array(dig),function(b){return ('0'+b.toString(16)).slice(-2);}).join('');
  }
  function toB64(buf){var a=new Uint8Array(buf),s='';for(var i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s);}
  function fromB64(v){var b=atob(v),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a;}
  function readAsDataURL(file){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(r.result);};r.onerror=rej;r.readAsDataURL(file);});}
  async function getSignKey(){
    if(window.odVaultEnabled&&window.odVaultEnabled()){
      var vk=window.odVaultGetSigningKey?window.odVaultGetSigningKey():null;
      if(!vk||!vk.privateJwk)throw new Error('vault-locked');
      var vp=await crypto.subtle.importKey('jwk',vk.privateJwk,{name:'ECDSA',namedCurve:'P-256'},true,['sign']);
      return {priv:vp,pub:vk.publicJwk};
    }
    var raw=null;try{raw=localStorage.getItem(SIGNK);}catch(e){}
    if(raw){try{var j=JSON.parse(raw);var p=await crypto.subtle.importKey('jwk',j.privateJwk,{name:'ECDSA',namedCurve:'P-256'},true,['sign']);return {priv:p,pub:j.publicJwk};}catch(e){}}
    var kp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
    var privJ=await crypto.subtle.exportKey('jwk',kp.privateKey);
    var pubJ=await crypto.subtle.exportKey('jwk',kp.publicKey);
    if(window.odVaultEnabled&&window.odVaultEnabled()&&window.odVaultSetSigningKey){window.odVaultSetSigningKey({privateJwk:privJ,publicJwk:pubJ,createdAt:stamp()});}
    else{try{localStorage.setItem(SIGNK,JSON.stringify({privateJwk:privJ,publicJwk:pubJ,createdAt:stamp()}));}catch(e){}}
    return {priv:kp.privateKey,pub:pubJ};
  }
  async function signPayload(payload){
    var data=canon(payload);var k=await getSignKey();
    var sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},k.priv,new TextEncoder().encode(data));
    return {algorithm:'ECDSA-P256-SHA256',payloadSha256:await sha256Hex(data),signature:toB64(sig),publicKey:k.pub,keyId:await sha256Hex(canon(k.pub)),signedAt:stamp()};
  }
  async function verifyPayload(payload,integrity){
    try{
      var pub=await crypto.subtle.importKey('jwk',integrity.publicKey,{name:'ECDSA',namedCurve:'P-256'},true,['verify']);
      var data=canon(payload),hash=await sha256Hex(data),keyId=await sha256Hex(canon(integrity.publicKey));
      var ok=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},pub,fromB64(integrity.signature),new TextEncoder().encode(data));
      return {ok:ok,hashOk:hash===integrity.payloadSha256,hash:hash,keyId:keyId};
    }catch(e){return {ok:false,hashOk:false,error:String(e)};}
  }
  function buildPayload(d){
    if(d.file&&d.sha256)return {file:d.file,sha256:d.sha256,exportedAt:d.exportedAt};
    if(Array.isArray(d.cases))return {app:d.app,version:d.version,exportedAt:d.exportedAt,cases:d.cases};
    return {app:d.app,version:d.version,exportedAt:d.exportedAt,case:d.case};
  }
  /* v9.501: audit-aktør – hvem udfører handlingen (sagsansvarlig eller global aktør) */
  const ACTORK='hugin_actor_v1';
  function getActor(){try{return String(localStorage.getItem(ACTORK)||'').trim();}catch(e){return '';}}
  function actorFor(c){return String((c&&c.owner)||getActor()||'').trim().slice(0,100);}
  async function custodyAdd(c,action,detail){
    c.custody=Array.isArray(c.custody)?c.custody:[];
    var prev=c.custody.length?c.custody[c.custody.length-1].hash:'GENESIS';
    var actor=actorFor(c);
    var body={seq:c.custody.length+1,ts:stamp(),action:String(action||''),detail:String(detail||'').slice(0,500),prevHash:prev};
    if(actor)body.actor=actor;
    var hash=await sha256Hex(canon(body));
    c.custody.push(Object.assign({},body,{hash:hash,at:body.ts}));
    return hash;
  }
  async function custodyVerify(c){
    var arr=Array.isArray(c&&c.custody)?c.custody:[],prev='GENESIS';
    for(var i=0;i<arr.length;i++){
      var e=arr[i];
      if(e.seq!==i+1||e.prevHash!==prev)return {ok:false,at:i+1,count:arr.length};
      var body={seq:e.seq,ts:e.ts,action:e.action,detail:e.detail,prevHash:e.prevHash};
      if(e.actor)body.actor=e.actor;
      if(await sha256Hex(canon(body))!==e.hash)return {ok:false,at:i+1,count:arr.length};
      prev=e.hash;
    }
    return {ok:true,count:arr.length};
  }
  function snapshotCase(c){
    var o=JSON.parse(JSON.stringify(c));delete o.custody;delete o.snapshots;
    (o.findings||[]).forEach(function(f){(f.evidence||[]).forEach(function(e){delete e.dataUrl;});});
    return o;
  }

  /* v9.479: betroet nøgle, ekstern tid og standardeksport */
  const TRUSTK='hugin_case_trusted_key_v1';
  const EXTTRUSTK='hugin_case_external_trust_v1';
  function trustedKey(){try{var t=JSON.parse(localStorage.getItem(TRUSTK)||'null');return (t&&t.fingerprint)?t:null;}catch(e){return null;}}
  function externalTrust(){try{var a=JSON.parse(localStorage.getItem(EXTTRUSTK)||'[]');return Array.isArray(a)?a.filter(function(x){return x&&x.fingerprint;}):[];}catch(e){return [];}}
  function saveExternalTrust(a){try{localStorage.setItem(EXTTRUSTK,JSON.stringify(a.slice(0,100)));}catch(e){}}
  function trustStatus(keyId){
    if(!keyId)return {state:'none'};
    var t=trustedKey();
    if(t)return {state:(t.fingerprint===keyId)?'match':'mismatch',pinned:t.fingerprint,actual:keyId,scope:'local'};
    var ext=externalTrust().filter(function(x){return x.fingerprint===keyId;});
    if(ext.length)return {state:'match',pinned:keyId,actual:keyId,scope:'external',label:ext[0].label||''};
    return {state:'none',actual:keyId};
  }
  function trustFingerprintHtml(){
    var t=trustedKey();
    if(t)return '<code class="hc-fp" title="'+esc(t.fingerprint)+'">'+esc(t.fingerprint)+'</code>';
    var ext=externalTrust();
    if(ext.length)return '<span class="hc-tag">'+esc(tr('trustExternal'))+' '+ext.length+'</span>';
    return esc(tr('trustNone'));
  }
  window.huginCopyText=function(txt){try{navigator.clipboard.writeText(txt);}catch(e){}notify(tr('trustCopied'),'success');};
  function lastTimeAtt(c){var a=(c&&c.timeAttestations)||[];return a.length?a[0]:null;}
  function timeAttHtml(c){
    var a=lastTimeAtt(c);
    if(!a)return esc(tr('extTimeNone'));
    var src=a.sourceLabel||a.source||'';
    var flags=[];
    if(a.imported)flags.push(tr('extTimeImported'));
    if(a.verifiedAt)flags.push(tr('extTimeVerified'));
    if(a.origin&&a.origin!=='network')flags.push(a.origin);
    return '<code>'+esc(a.ts)+'</code> <small>'+esc(src)+(flags.length?' · '+esc(flags.join(' · ')):'')+'</small>';
  }
  window.huginTrustPin=async function(){
    try{var k=await getSignKey();var fp=await sha256Hex(canon(k.pub));localStorage.setItem(TRUSTK,JSON.stringify({publicKey:k.pub,fingerprint:fp,pinnedAt:stamp()}));render();notify(tr('trustPinned')+' '+fp.slice(0,16)+'…','success');}
    catch(e){notify(e&&e.message==='vault-locked'?tr('vaultLockedSign'):tr('cryptoFail'),'error');}
  };
  window.huginTrustClear=function(){try{localStorage.removeItem(TRUSTK);}catch(e){}render();notify(tr('trustCleared'),'success');};
  window.huginTrustStatus=function(id){return trustStatus(id);};
  window.huginExternalTrustList=function(){return externalTrust();};
  window.huginTrustExport=async function(){
    try{
      var k=await getSignKey();
      var fp=await sha256Hex(canon(k.pub));
      var payload={type:'hugin-signing-key',version:1,fingerprint:fp,publicKey:k.pub,exportedAt:stamp()};
      var integrity=await signPayload(payload);
      downloadText(JSON.stringify(Object.assign({},payload,{integrity:integrity}),null,2),'hugin-signing-key.json','application/json');
      notify(tr('trustExported')+' '+fp.slice(0,16)+'…','success');
    }catch(e){notify(e&&e.message==='vault-locked'?tr('vaultLockedSign'):tr('cryptoFail'),'error');}
  };
  window.huginTrustImport=async function(e){
    var f=e.target.files&&e.target.files[0]; e.target.value='';
    if(!f)return;
    try{
      var d=JSON.parse(await f.text());
      if(!d||!d.fingerprint||!d.publicKey)throw new Error('format');
      if(d.integrity){
        var r=await verifyPayload({type:d.type,version:d.version,fingerprint:d.fingerprint,publicKey:d.publicKey,exportedAt:d.exportedAt},d.integrity);
        if(!r.ok||!r.hashOk)throw new Error('signature');
      }
      var fp=await sha256Hex(canon(d.publicKey));
      if(fp!==d.fingerprint)throw new Error('fingerprint');
      var label=window.odAskPrompt?await window.odAskPrompt(tr('trustLabelPrompt'), d.label||'', {title:'Trust key label'}):window.prompt(tr('trustLabelPrompt'), d.label||'') ;
      if(label===null)return;
      var list=externalTrust().filter(function(x){return x.fingerprint!==fp;});
      list.unshift({fingerprint:fp,publicKey:d.publicKey,label:String(label||'').slice(0,80),addedAt:stamp()});
      saveExternalTrust(list);
      render();
      notify(tr('trustRegistered')+' '+fp.slice(0,16)+'…','success');
    }catch(err){notify(tr('trustImportFail'),'error');}
  };
  window.huginTrustRemoveExternal=async function(){
    var ext=externalTrust();
    if(!ext.length){notify(tr('trustNoneExternal'),'warn');return;}
    window._odTrustPick=ext;
    var idx=-1;
    try{ idx=Number(window.odAskPrompt?await window.odAskPrompt(tr('trustPickRemove'),'1',{title:'Remove trusted key'}):window.prompt(tr('trustPickRemove'),'1')); }catch(e){}
    if(!idx||idx<1||idx>ext.length)return;
    ext.splice(idx-1,1);
    saveExternalTrust(ext);
    render();
    notify(tr('trustCleared'),'success');
  };
  function externalTrustList(){
    var ext=externalTrust();
    if(!ext.length)return '';
    return '<div class="hc-int-list">'+ext.map(function(x,i){
      return '<div class="hc-int-item"><span class="hc-int-idx">'+(i+1)+'</span><div class="hc-int-main"><code class="hc-fp" title="'+esc(x.fingerprint)+'">'+esc(x.fingerprint)+'</code><div class="hc-int-meta"><small>'+esc(x.label||'')+' · '+esc(date(x.addedAt))+'</small><button type="button" class="hc-mini" onclick="huginCopyText(\''+esc(x.fingerprint)+'\')">'+esc(tr('trustCopy'))+'</button></div></div></div>';
    }).join('')+'</div>';
  }

  function timeSourceLabel(url){
    if(/worldtimeapi/.test(url))return 'worldtimeapi.org';
    if(/timeapi\.io/.test(url))return 'timeapi.io';
    if(/time\.google/.test(url))return 'time.google.com';
    return url.replace(/^https?:\/\//,'').split('/')[0];
  }
  window.huginTimeAttestationManual=async function(){
    var c=current(); if(!c)return;
    var src=window.odAskPrompt?await window.odAskPrompt(tr('extTimeManualSource'),'',{title:'Time attestation – source'}):window.prompt(tr('extTimeManualSource'),'');
    if(src===null)return;
    src=String(src||'').trim();
    if(!src){notify(tr('extTimeManualNeed'),'warn');return;}
    var ts=window.odAskPrompt?await window.odAskPrompt(tr('extTimeManualTs'),new Date().toISOString(),{title:'Time attestation – timestamp'}):window.prompt(tr('extTimeManualTs'),new Date().toISOString());
    if(ts===null)return;
    ts=String(ts||'').trim();
    if(!ts||isNaN(Date.parse(ts))){notify(tr('extTimeManualBadTs'),'warn');return;}
    try{
      var body=canon({source:src,ts:ts,recordedAt:stamp(),caseId:c.id});
      var h=await sha256Hex(body);
      var att={id:'time_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),
        source:src,sourceLabel:src,ts:new Date(ts).toISOString(),capturedAt:stamp(),
        responseSha256:h,origin:'manual',manual:true};
      c.timeAttestations=c.timeAttestations||[];
      c.timeAttestations.unshift(att);
      if(c.timeAttestations.length>20)c.timeAttestations.length=20;
      c.updatedAt=stamp();
      await custodyAdd(c,'time.external','manual · '+src+' · '+ts);
      save(); render();
      notify(tr('extTimeOk')+' · '+ts,'success');
    }catch(e){notify(tr('cryptoFail'),'error');}
  };
  window.huginTimeAttestationFile=async function(){
    var c=current(); if(!c)return;
    if(!(c.timeAttestations||[]).length){notify(tr('extTimeNone'),'warn');return;}
    try{
      var payload={type:'hugin-time-attestation',version:1,caseId:c.id,requestedAt:stamp(),localTime:new Date().toISOString(),attestations:(c.timeAttestations||[]).slice(0,1)};
      var integrity=await signPayload(payload);
      downloadText(JSON.stringify(Object.assign({},payload,{integrity:integrity}),null,2),'hugin-tid-'+c.id+'.json','application/json');
      notify(tr('expDone')+' · '+tr('extTime'),'success');
    }catch(e){notify(e&&e.message==='vault-locked'?tr('vaultLockedSign'):tr('cryptoFail'),'error');}
  };
  window.huginTimeAttestationImport=async function(e){
    var f=e.target.files&&e.target.files[0]; e.target.value='';
    if(!f)return;
    var c=current(); if(!c)return;
    try{
      var d=JSON.parse(await f.text());
      if(!d||d.type!=='hugin-time-attestation')throw new Error('format');
      if(!d.integrity||!d.attestations||!d.attestations.length)throw new Error('incomplete');
      var r=await verifyPayload({type:d.type,version:d.version,caseId:d.caseId,requestedAt:d.requestedAt,localTime:d.localTime,attestations:d.attestations},d.integrity);
      if(!r.ok||!r.hashOk)throw new Error('signature');
      var st=trustStatus(r.keyId);
      if(st.state==='mismatch'&&!(window.odAsk?await window.odAsk(tr('trustMismatchImport'),{danger:true,title:'Trust mismatch'}):window.confirm(tr('trustMismatchImport'))))return;
      var a=d.attestations[0];
      c.timeAttestations=c.timeAttestations||[];
      var same=c.timeAttestations.filter(function(x){return x&&(x.id===a.id||(x.ts===a.ts&&x.source===a.source&&x.responseSha256===a.responseSha256));});
      if(same.length){
        same[0].verifiedAt=stamp();
        same[0].verifiedBy=r.keyId;
        same[0].imported=true;
        a=same[0];
        if(same.length>1){ c.timeAttestations=c.timeAttestations.filter(function(x){return !(x&&x.id===a.id&&x!==a);}); }
      } else {
        a.verifiedAt=stamp();
        a.verifiedBy=r.keyId;
        a.imported=true;
        c.timeAttestations.unshift(a);
        if(c.timeAttestations.length>20)c.timeAttestations.length=20;
      }
      c.updatedAt=stamp();
      await custodyAdd(c,'time.external','file · '+(a.ts||'')+' · '+String(a.responseSha256||'').slice(0,12));
      save(); render();
      notify(tr('extTimeVerified')+' · '+(a.ts||''),'success');
    }catch(err){notify(tr('extTimeVerifyFail'),'error');}
  };
  window.huginExternalTime=async function(){
    var c=current();if(!c)return;
    var custom=($('hc-time-url')&&$('hc-time-url').value||'').trim();
    var sources=[];
    if(custom)sources.push({url:custom,parse:function(j){return j.utc_datetime||j.datetime||j.dateTime||j.currentDateTime||j.time||j.utc||j.now;}});
    sources.push({url:'https://worldtimeapi.org/api/timezone/Etc/UTC',parse:function(j){return j.utc_datetime||j.datetime;}});
    sources.push({url:'https://timeapi.io/api/Time/current/zone?timeZone=UTC',parse:function(j){return j.dateTime||j.currentDateTime;}});
    for(var i=0;i<sources.length;i++){
      try{
        var ctrl=typeof AbortController!=='undefined'?new AbortController():null;
        var timer=ctrl?setTimeout(function(){ctrl.abort();},6000):null;
        var r=await fetch(sources[i].url,{cache:'no-store',signal:ctrl?ctrl.signal:undefined});
        if(timer)clearTimeout(timer);
        if(!r.ok)continue;
        var txt=await r.text();var j={};try{j=JSON.parse(txt);}catch(e){}
        var ts=String(sources[i].parse(j)||'').trim();if(!ts)continue;
        var h=await sha256Hex(txt);
        var att={id:'time_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),source:sources[i].url,sourceLabel:timeSourceLabel(sources[i].url),ts:ts,capturedAt:stamp(),responseSha256:h,localDeltaMs:Date.now()-(Date.parse(ts)||Date.now()),origin:'network'};
        c.timeAttestations=c.timeAttestations||[];c.timeAttestations.unshift(att);if(c.timeAttestations.length>20)c.timeAttestations.length=20;
        c.updatedAt=stamp();await custodyAdd(c,'time.external',sources[i].url+' · '+ts+' · '+h.slice(0,12));
        save();render();notify(tr('extTimeOk')+' · '+ts,'success');return;
      }catch(e){}
    }
    notify(tr('extTimeFail'),'warn');
  };
  function downloadText(text,name,mime){var blob=new Blob([text],{type:mime||'application/octet-stream'});var u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u);},1500);}
  async function downloadWithManifest(text,name,mime){
    var h=await sha256Hex(text);downloadText(text,name,mime);
    var exp=stamp();
    try{var integ=await signPayload({file:name,sha256:h,exportedAt:exp});downloadText(JSON.stringify({file:name,sha256:h,exportedAt:exp,integrity:integ},null,2),name+'.manifest.json','application/json');}
    catch(e){downloadText(h+'  '+name+'\n',name+'.sha256','text/plain');}
    notify(tr('expDone')+' · '+tr('expManifest')+' '+h.slice(0,16)+'…','success');
  }
  function uuid4(){try{return crypto.randomUUID();}catch(e){var b=crypto.getRandomValues(new Uint8Array(16));b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;var s='';for(var i=0;i<16;i++)s+=(i===4||i===6||i===8||i===10?'-':'')+('0'+b[i].toString(16)).slice(-2);return s;}}
  function stixEsc(v){return String(v==null?'':v).replace(/\\/g,'\\\\').replace(/'/g,"\\'");}
  function confScore(v){return v==='high'?85:(v==='low'?25:50);}
  function stixPattern(f){
    var v=String(f.value||'').trim();if(!v)return '';
    if(f.type==='domain')return "[domain-name:value = '"+stixEsc(v)+"']";
    if(f.type==='ip')return (v.indexOf(':')>=0?"[ipv6-addr:value = '":"[ipv4-addr:value = '")+stixEsc(v)+"']";
    if(f.type==='email')return "[email-addr:value = '"+stixEsc(v)+"']";
    if(f.type==='hash'&&/^[a-f0-9]{64}$/i.test(v))return "[file:hashes.'SHA-256' = '"+stixEsc(v.toLowerCase())+"']";
    return '';
  }
  function stixBundle(c){
    var now=stamp(),objs=[],refs=[];
    var identity={type:'identity',spec_version:'2.1',id:'identity--'+uuid4(),created:now,modified:now,name:'Hugin OSINT',identity_class:'system'};
    objs.push(identity);
    (c.findings||[]).forEach(function(f){
      var base={spec_version:'2.1',created:f.createdAt||now,modified:f.updatedAt||f.createdAt||now,name:f.title||'',description:[f.description,f.value,f.source].filter(Boolean).join('\n'),labels:(f.tags||[]).slice(0,20),confidence:confScore(f.confidence)};
      if(f.url)base.external_references=[{source_name:'source',url:f.url}];
      var pat=stixPattern(f);
      if(pat){var ind=Object.assign({type:'indicator',id:'indicator--'+uuid4(),pattern:pat,pattern_type:'stix',valid_from:f.createdAt||now},base);objs.push(ind);refs.push(ind.id);}
      else{var note={type:'note',spec_version:'2.1',id:'note--'+uuid4(),created:base.created,modified:base.modified,content:[f.title,f.value,f.description,f.source].filter(Boolean).join('\n')};objs.push(note);refs.push(note.id);}
    });
    objs.push({type:'report',spec_version:'2.1',id:'report--'+uuid4(),created:now,modified:now,name:c.title,published:now,report_types:['threat-report'],object_refs:refs.length?refs:[identity.id],description:c.summary||''});
    return {type:'bundle',id:'bundle--'+uuid4(),objects:objs};
  }
  function mispType(f){var t=f.type;if(t==='domain')return 'domain';if(t==='ip')return 'ip-dst';if(t==='email')return 'email-src';if(t==='hash')return 'sha256';if(t==='phone')return 'phone-number';if(t==='crypto')return 'btc';return 'text';}
  function mispEvent(c){
    var attrs=(c.findings||[]).map(function(f){return {uuid:uuid4(),timestamp:String(Math.floor((Date.parse(f.createdAt||stamp())||Date.now())/1000)),type:mispType(f),category:(f.type==='domain'||f.type==='ip')?'Network activity':'Other',value:f.value||f.title||'',to_ids:false,comment:[f.title,f.description,f.source].filter(Boolean).join(' | ').slice(0,500)};});
    return {Event:{info:c.title,date:(c.createdAt||stamp()).slice(0,10),uuid:uuid4(),distribution:'0',threat_level_id:'4',analysis:'0',published:false,Attribute:attrs,Object:[]}};
  }
  function xmlEsc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c];});}
  function graphml(c){
    var lines=['<?xml version="1.0" encoding="UTF-8"?>','<graphml xmlns="http://graphml.graphdrawing.org/xmlns">','<key id="label" for="node" attr.name="label" attr.type="string"/>','<key id="kind" for="node" attr.name="kind" attr.type="string"/>','<graph id="G" edgedefault="directed">'];
    var cid='case_'+c.id;lines.push('<node id="'+xmlEsc(cid)+'"><data key="label">'+xmlEsc(c.title)+'</data><data key="kind">case</data></node>');
    (c.findings||[]).forEach(function(f){lines.push('<node id="'+xmlEsc(f.id)+'"><data key="label">'+xmlEsc(f.title||f.value||'')+'</data><data key="kind">'+xmlEsc(f.type||'other')+'</data></node>');lines.push('<edge source="'+xmlEsc(cid)+'" target="'+xmlEsc(f.id)+'"><data key="label">contains</data></edge>');});
    (c.findings||[]).forEach(function(f){(f.relations||[]).forEach(function(r){lines.push('<edge source="'+xmlEsc(f.id)+'" target="'+xmlEsc(r.to)+'"><data key="label">'+xmlEsc(r.type||'related')+'</data></edge>');});});
    lines.push('</graph>','</graphml>');return lines.join('\n');
  }
  function csvEsc(v){v=String(v==null?'':v);if(/^[=+\-@]/.test(v))v="'"+v;return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}
  function caseCsv(c){
    var head=['case_id','case_title','finding_id','type','title','value','source','confidence','status','tags','relations','evidence_sha256','created_at'];
    var rows=[head.join(',')];
    (c.findings||[]).forEach(function(f){
      var rel=(f.relations||[]).map(function(r){return (r.type||'related')+':'+r.to;}).join(';');
      var ev=(f.evidence||[]).map(function(e){return e.sha256||'';}).filter(Boolean).join(';');
      rows.push([c.id,c.title,f.id,f.type||'',f.title||'',f.value||'',f.source||f.url||'',f.confidence||'',f.status||'',(f.tags||[]).join(';'),rel,ev,f.createdAt||''].map(csvEsc).join(','));
    });
    return rows.join('\n')+'\n';
  }
  window.huginCaseExportStix=async function(){var c=current();if(!c)return;await downloadWithManifest(JSON.stringify(stixBundle(c),null,2),'hugin-'+c.id+'.stix.json','application/json');};
  window.huginCaseExportMisp=async function(){var c=current();if(!c)return;await downloadWithManifest(JSON.stringify(mispEvent(c),null,2),'hugin-'+c.id+'.misp.json','application/json');};
  window.huginCaseExportGraphml=async function(){var c=current();if(!c)return;await downloadWithManifest(graphml(c),'hugin-'+c.id+'.graphml','application/xml');};
  window.huginCaseExportCsv=async function(){var c=current();if(!c)return;await downloadWithManifest(caseCsv(c),'hugin-'+c.id+'.csv','text/csv');};

  /* v9.492: import af standardformater + PDF-rapport med hash-manifest */
  function impFinding(c, f, srcLabel){
    var now=stamp();
    f.id=f.id||('entry_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5));
    f.type=f.type||'other'; f.confidence=f.confidence||'medium'; f.status=f.status||'unverified';
    f.tags=f.tags||[]; f.relations=f.relations||[]; f.evidence=f.evidence||[];
    f.createdAt=f.createdAt||now; f.addedAt=f.addedAt||f.createdAt;
    f.importedFrom=srcLabel;
    if((c.findings||[]).some(function(x){return x.id===f.id;})) f.id=f.id+'_'+Math.random().toString(36).slice(2,6);
    c.findings=c.findings||[]; c.findings.unshift(f);
    return f;
  }
  function parseStixBundle(d, c){
    var objs=(d&&d.objects)||[], n=0, map={};
    objs.forEach(function(o){
      var title='', value='', type='other';
      if(o.type==='indicator'&&o.pattern){
        var m=/\[([a-z0-9-]+):value\s*=\s*'([^']+)'\]/i.exec(o.pattern);
        var mh=/hashes\.'SHA-256'\s*=\s*'([a-f0-9]{64})'/i.exec(o.pattern);
        if(mh){ type='hash'; value=mh[1]; }
        else if(m){ var k=m[1].toLowerCase(); value=m[2]; type=(k==='domain-name')?'domain':(k.indexOf('ipv')===0?'ip':(k==='email-addr'?'email':'other')); }
        title=o.name||value||'STIX indicator';
      } else if(o.type==='note'&&o.content){
        title=String(o.content).split('\n')[0].slice(0,160);
        value='';
      } else return;
      var f=impFinding(c,{title:title,value:value,description:o.description||'',type:type,
        confidence:(o.confidence>=70?'high':(o.confidence&&o.confidence<40?'low':'medium')),
        source:(o.external_references&&o.external_references[0]&&o.external_references[0].url)||'',
        url:(o.external_references&&o.external_references[0]&&o.external_references[0].url)||'',
        tags:(o.labels||[]).slice(0,20), createdAt:o.created||undefined}, 'STIX 2.1');
      map[o.id]=f.id; n++;
    });
    return n;
  }
  function parseMispEvent(d, c){
    var ev=(d&&d.Event)||d||{};
    var attrs=ev.Attribute||(ev.Object||[]).reduce(function(a,o){return a.concat(o.Attribute||[]);},[]);
    var map={'domain':'domain','hostname':'domain','ip-dst':'ip','ip-src':'ip','email-src':'email','email-dst':'email','sha256':'hash','md5':'hash','phone-number':'phone','btc':'crypto'};
    var n=0;
    attrs.forEach(function(a){
      if(!a||!a.value)return;
      impFinding(c,{title:(a.comment||a.value).slice(0,160),value:a.value,description:a.comment||'',
        type:map[a.type]||'other',source:a.comment&&/^https?:/.test(a.comment)?a.comment:'',
        tags:ev.info?[ev.info]:[], createdAt:a.timestamp?new Date(Number(a.timestamp)*1000).toISOString():undefined},'MISP');
      n++;
    });
    return n;
  }
  function parseGraphml(text, c){
    var doc=null;
    try{doc=new DOMParser().parseFromString(text,'application/xml');}catch(e){return 0;}
    if(!doc||doc.querySelector('parsererror'))return 0;
    var nodes={}, n=0;
    Array.prototype.forEach.call(doc.querySelectorAll('node'),function(el){
      var id=el.getAttribute('id'); var label='', kind='other';
      Array.prototype.forEach.call(el.querySelectorAll('data'),function(d){
        var k=d.getAttribute('key'), v=(d.textContent||'').trim();
        if(k==='label')label=v; else if(k==='kind')kind=v;
      });
      if(kind==='case'||!label)return;
      var f=impFinding(c,{title:label,value:'',description:'',type:kind||'other',tags:[]},'GraphML');
      nodes[id]=f.id; n++;
    });
    Array.prototype.forEach.call(doc.querySelectorAll('edge'),function(el){
      var src=nodes[el.getAttribute('source')], dst=nodes[el.getAttribute('target')];
      if(!src||!dst)return;
      var label='related';
      Array.prototype.forEach.call(el.querySelectorAll('data'),function(d){ if(d.getAttribute('key')==='label')label=(d.textContent||'').trim()||'related'; });
      var f=(c.findings||[]).find(function(x){return x.id===src;});
      if(f&&['related','confirms','contradicts','derived'].indexOf(label)>=0){ f.relations=f.relations||[]; f.relations.push({to:dst,type:label}); }
    });
    return n;
  }
  function parseCsvFindings(text, c){
    var lines=text.split(/\r?\n/).filter(function(l){return l.trim();});
    if(lines.length<2)return 0;
    function cells(line){var out=[],cur='',q=false;for(var i=0;i<line.length;i++){var ch=line[i];if(q){if(ch==='"'){if(line[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=ch;}else if(ch==='"'){q=true;}else if(ch===','){out.push(cur);cur='';}else cur+=ch;}out.push(cur);return out;}
    var head=cells(lines[0]).map(function(h){return h.trim().toLowerCase();});
    var idx=function(k){return head.indexOf(k);};
    var n=0;
    for(var i=1;i<lines.length;i++){
      var row=cells(lines[i]); if(!row.length)continue;
      var get=function(k){var j=idx(k);return j>=0?(row[j]||'').trim():'';};
      var title=get('title')||get('value')||get('finding_id');
      if(!title)continue;
      impFinding(c,{title:title,value:get('value'),description:'',type:get('type')||'other',
        confidence:get('confidence')||'medium',status:get('status')||'unverified',
        source:get('source'),url:/^https?:\/\//i.test(get('source'))?get('source'):'',
        tags:get('tags')?get('tags').split(';').filter(Boolean):[],
        createdAt:get('created_at')||undefined},'CSV');
      n++;
    }
    return n;
  }
  window.huginCaseImportStandard=async function(e){
    var f=e.target.files&&e.target.files[0]; e.target.value='';
    if(!f)return;
    var c=current(); if(!c){ notify(tr('importFailed'),'error'); return; }
    var text=await f.text(), n=0, kind='';
    try{
      if(/^\s*[{[]/.test(text)){
        var d=JSON.parse(text);
        if(d&&d.type==='bundle'){ kind='STIX 2.1'; n=parseStixBundle(d,c); }
        else if(d&&(d.Event||d.Attribute)){ kind='MISP'; n=parseMispEvent(d,c); }
        else if(d&&(d.cases||d.case)){ e.target.files=null; return window.huginCaseImport({target:{files:[f],value:''}}); }
        else { notify(tr('importFailed'),'error'); return; }
      } else if(/<graphml/i.test(text)){ kind='GraphML'; n=parseGraphml(text,c); }
      else if(/^[^;]*case_id|^case_id|finding_id/i.test(text.split(/\r?\n/)[0])){ kind='CSV'; n=parseCsvFindings(text,c); }
      else { notify(tr('importFailed'),'error'); return; }
      if(!n){ notify(tr('importFailed'),'error'); return; }
      c.updatedAt=stamp();
      try{ await custodyAdd(c,'case.import',kind+' · '+n); }catch(err){}
      save(); render();
      notify(tr('imported')+' · '+kind+' · '+n,'success');
    }catch(err){ notify(tr('importFailed'),'error'); }
  };

  function manifestRows(c){
    var rows=[];
    (c.findings||[]).forEach(function(f){
      (f.evidence||[]).forEach(function(ev){ rows.push([f.title||'',ev.kind||'',ev.title||'',ev.sha256||'',ev.size||'',ev.capturedAt||'']); });
    });
    return rows;
  }
  function reportHtml(c){
    var lang=(function(){var el=document.getElementById('languageSelect');return (el&&el.value)||'en';})();
    var t=function(k){return tr(k);};
    var rows=(c.findings||[]).map(function(f){
      return '<tr><td>'+esc(t('type_'+(f.type||'other')))+'</td><td><strong>'+esc(f.title||'')+'</strong>'
        +(f.value?'<br><code>'+esc(f.value)+'</code>':'')
        +(f.description?'<br><span class="dim">'+esc(f.description)+'</span>':'')
        +'</td><td>'+esc(f.source||f.url||'')+'</td><td>'+esc(t('conf_'+(f.confidence||'medium')))+'</td>'
        +'<td>'+esc(t('status_'+(f.status||'unverified')))+'</td><td>'+esc((f.tags||[]).join(', '))+'</td>'
        +'<td>'+esc(date(f.createdAt))+'</td></tr>';
    }).join('');
    var man=manifestRows(c).map(function(r){
      return '<tr><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td><td>'+esc(r[2])+'</td><td class="mono">'+esc(r[3])+'</td><td>'+esc(String(r[4]))+'</td><td>'+esc(date(r[5]))+'</td></tr>';
    }).join('');
    var cust=(c.custody||[]).map(function(e){
      return '<tr><td>'+esc(e.seq)+'</td><td>'+esc(date(e.ts))+'</td><td>'+esc(actLabel(e.action))+'</td><td>'+esc(e.detail||'')+'</td><td class="mono">'+esc(e.hash||'')+'</td></tr>';
    }).join('');
    var snaps=(c.snapshots||[]).map(function(sn){
      return '<tr><td>'+esc(date(sn.createdAt))+'</td><td class="mono">'+esc(sn.sha256||'')+'</td><td>'+esc(String(sn.size||0))+'</td></tr>';
    }).join('');
    return '<!DOCTYPE html><html lang="'+esc(lang)+'"><head><meta charset="utf-8"><title>'+esc(caseTitle(c))+'</title><style>'
      +'body{font:12px/1.55 -apple-system,Segoe UI,sans-serif;color:#14203a;margin:28px}h1{font-size:20px;margin:0 0 4px}'
      +'h2{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#0b5f78;margin:22px 0 6px;border-bottom:1px solid #c8d4e4;padding-bottom:4px}'
      +'.meta{color:#4a5b73;font-size:11px}.dim{color:#4a5b73}.mono{font-family:ui-monospace,Consolas,monospace;font-size:9.5px;word-break:break-all}'
      +'table{width:100%;border-collapse:collapse;font-size:10.5px}th,td{border:1px solid #d5dfec;padding:4px 6px;text-align:left;vertical-align:top}'
      +'th{background:#eef3f9;font-size:9.5px;text-transform:uppercase;letter-spacing:.05em}code{font-family:ui-monospace,Consolas,monospace;font-size:10.5px}'
      +'.warn{background:#fff8e6;border:1px solid #e6c866;padding:8px 10px;font-size:10.5px;margin-top:14px}'
      +'@media print{body{margin:12mm}h2{page-break-after:avoid}tr{page-break-inside:avoid}}'
      +'</style></head><body>'
      +'<h1>'+esc(caseTitle(c))+'</h1>'
      +'<div class="meta">'+esc(t('createdLbl'))+' '+esc(date(c.createdAt))+' · '+esc(t('updatedLbl'))+' '+esc(date(c.updatedAt))+' · '+esc(c.id)+'</div>'
      +(c.summary?'<p>'+esc(c.summary)+'</p>':'')
      +'<h2>'+esc(t('secFindings'))+' ('+((c.findings||[]).length)+')</h2>'
      +'<table><tr><th>'+esc(t('findingType'))+'</th><th>'+esc(t('findingTitle'))+'</th><th>'+esc(t('findingSource'))+'</th><th>'+esc(t('findingConfidence'))+'</th><th>'+esc(t('findingStatus'))+'</th><th>'+esc(t('findingTags'))+'</th><th>'+esc(t('entryCreated'))+'</th></tr>'+rows+'</table>'
      +'<h2>'+esc(t('expManifest'))+'</h2>'
      +'<table><tr><th>'+esc(t('findingTitle'))+'</th><th>'+esc(t('evAdd'))+'</th><th>&nbsp;</th><th>SHA-256</th><th>&nbsp;</th><th>'+esc(t('entryCreated'))+'</th></tr>'+man+'</table>'
      +'<h2>'+esc(t('secCustody'))+' ('+((c.custody||[]).length)+')</h2>'
      +'<table><tr><th>#</th><th>'+esc(t('entryCreated'))+'</th><th>'+esc(t('act_other'))+'</th><th>&nbsp;</th><th>SHA-256</th></tr>'+cust+'</table>'
      +'<h2>'+esc(t('secSnapshots'))+' ('+((c.snapshots||[]).length)+')</h2>'
      +'<table><tr><th>'+esc(t('entryCreated'))+'</th><th>SHA-256</th><th>Bytes</th></tr>'+snaps+'</table>'
      +'<div class="warn">'+esc(t('sigOk'))+': SHA-256-værdierne ovenfor er beregnet på det gemte indhold. Verificér dem mod '.replace('{v}','')+'Hugin → '+esc(t('secIntegrity'))+' → '+esc(t('btnVerifyChain'))+'.</div>'
      +'</body></html>';
  }
  /* v9.593: read-only diff between two cases or two snapshots. */
  function caseEntries(c){
    var out=[];
    (c.findings||[]).forEach(function(f){ out.push('Finding: '+(f.title||f.value||'')+' | '+(f.source||f.url||'')); });
    (c.notes||[]).forEach(function(n){ out.push('Note: '+(n.text||'')); });
    (c.links||[]).forEach(function(l){ out.push('Link: '+(l.title||'')+' '+(l.url||'')); });
    (c.custody||[]).forEach(function(e){ out.push('Custody #'+e.seq+': '+(e.action||'')+' '+(e.detail||'')); });
    (c.snapshots||[]).forEach(function(s){ out.push('Snapshot: '+(s.sha256||s.id||'')); });
    return out;
  }
  function diffLines(a,b){
    var left={}, adds=[], dels=[];
    a.forEach(function(x){ left[x]=(left[x]||0)+1; });
    b.forEach(function(x){ if(left[x]) left[x]--; else adds.push({k:'add',t:x}); });
    a.forEach(function(x){ if(left[x]){ left[x]--; dels.push({k:'del',t:x}); } });
    return {rows:adds.concat(dels), same:a.length-dels.length};
  }
  function diffModal(){
    var over=document.getElementById('hc-diff-overlay');
    if(over){ over.remove(); return; }
    over=document.createElement('div'); over.id='hc-diff-overlay'; over.className='er-del-overlay open';
    over.addEventListener('click',function(e){ if(e.target===over) over.remove(); });
    var cases=state.cases;
    var opts=cases.map(function(c){ return '<option value="'+esc(c.id)+'">'+esc(caseTitle(c))+'</option>'; }).join('');
    over.innerHTML='<div class="er-del-box"><h3>Compare cases</h3><p>Read-only diff of findings, notes, links, custody and snapshots.</p>'
      +'<div class="od-ct-row"><label>A <select id="hc-diff-a">'+opts+'</select></label><label>B <select id="hc-diff-b">'+opts+'</select></label><button type="button" class="btn btn-primary btn-sm" id="hc-diff-run">Compare</button></div>'
      +'<div id="hc-diff-out" class="hc-diff-out"></div></div>';
    document.body.appendChild(over);
    var selA=over.querySelector('#hc-diff-a'), selB=over.querySelector('#hc-diff-b');
    if(cases.length>1) selB.value=cases[1].id;
    over.querySelector('#hc-diff-run').addEventListener('click',function(){
      var a=cases.find(function(c){return c.id===selA.value}), b=cases.find(function(c){return c.id===selB.value});
      var out=over.querySelector('#hc-diff-out');
      if(!a||!b){ out.textContent='Pick two cases.'; return; }
      var d=diffLines(caseEntries(a),caseEntries(b));
      out.innerHTML='<div class="hc-diff-sum">'+d.rows.filter(function(r){return r.k==='add';}).length+' only in B · '+d.rows.filter(function(r){return r.k==='del';}).length+' only in A · '+d.same+' shared</div>'
        +(d.rows.length?d.rows.map(function(r){ return '<div class="hc-diff-row '+r.k+'"><b>'+(r.k==='add'?'+':'−')+'</b> '+esc(r.t)+'</div>'; }).join(''):'<div class="hc-diff-row">No differences.</div>');
    });
  }
  window.huginCaseDiff=diffModal;
  /* v9.597: find findings/notes/links that appear in more than one case. */
  function normKey(v){ return String(v||'').toLowerCase().replace(/\s+/g,' ').trim(); }
  function dupModal(){
    var over=document.getElementById('hc-dup-overlay');
    if(over){ over.remove(); return; }
    over=document.createElement('div'); over.id='hc-dup-overlay'; over.className='er-del-overlay open';
    over.addEventListener('click',function(e){ if(e.target===over) over.remove(); });
    var groups={};
    function add(kind,key,label,cid){
      if(!key)return;
      var k=kind+'|'+key;
      groups[k]=groups[k]||{kind:kind,label:label,ids:{}};
      groups[k].ids[cid]=1;
    }
    state.cases.forEach(function(c){
      (c.findings||[]).forEach(function(f){ add('Finding',normKey(f.value||f.title),f.title||f.value||'',c.id); });
      (c.notes||[]).forEach(function(n){ add('Note',normKey(n.text).slice(0,160),String(n.text||'').slice(0,100),c.id); });
      (c.links||[]).forEach(function(l){ add('Link',normKey(l.url),l.url||'',c.id); });
    });
    var rows=Object.keys(groups).map(function(k){return groups[k];}).filter(function(g){return Object.keys(g.ids).length>1;}).sort(function(a,b){return Object.keys(b.ids).length-Object.keys(a.ids).length;});
    var titles={}; state.cases.forEach(function(c){titles[c.id]=caseTitle(c);});
    over.innerHTML='<div class="er-del-box"><h3>Duplicate entries across cases</h3><p>Read-only. The same value appears in more than one case.</p>'
      +(rows.length?rows.slice(0,200).map(function(g){
        return '<div class="hc-dup-row"><span class="hc-dup-kind">'+esc(g.kind)+'</span><strong>'+esc(g.label)+'</strong><div class="hc-dup-cases">'+Object.keys(g.ids).map(function(id){return '<button type="button" class="hc-mini" data-dup-open="'+esc(id)+'">'+esc(titles[id]||id)+'</button>';}).join('')+'</div></div>';
      }).join(''):'<div class="hc-diff-row">No duplicates found.</div>')
      +'</div>';
    document.body.appendChild(over);
    over.querySelectorAll('[data-dup-open]').forEach(function(btn){ btn.addEventListener('click',function(){ var id=btn.getAttribute('data-dup-open'); if(window.huginCaseSetActive)window.huginCaseSetActive(id); over.remove(); }); });
  }
  window.huginCaseDuplicates=dupModal;
  /* v9.593: print-friendly view of the existing report. */
  window.huginCasePrintReport=function(){
    var c=current(); if(!c)return;
    var w=window.open('','_blank');
    if(!w){ notify('Popup blocked','error'); return; }
    w.document.write(reportHtml(c)); w.document.close();
    setTimeout(function(){ try{ w.focus(); w.print(); }catch(e){} },400);
  };
  window.huginCasePdfReport=async function(){
    var c=current(); if(!c)return;
    var html=reportHtml(c);
    var frame=document.createElement('iframe');
    frame.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;';
    document.body.appendChild(frame);
    try{
      await custodyAdd(c,'case.export','pdf'); save(); render();
    }catch(e){}
    frame.onload=function(){
      try{ frame.contentWindow.focus(); frame.contentWindow.print(); }catch(e){}
      setTimeout(function(){ try{frame.remove();}catch(e){} }, 60000);
    };
    frame.srcdoc=html;
    notify(tr('expDone')+' · PDF','success');
  };
 function normEntry(x,caseTs){
    if(!x||typeof x!=='object')return x;
    const ts=x.createdAt||x.addedAt||caseTs||stamp();
    if(!x.createdAt)x.createdAt=ts;
    if(!x.addedAt)x.addedAt=x.createdAt||ts;
    if(x.updatedAt===undefined&&x.captureTs&&x.captureTs!==Date.parse(x.createdAt))x.updatedAt=new Date(x.captureTs).toISOString();
    if(!Array.isArray(x.tags))x.tags=[];
    if(!Array.isArray(x.relations))x.relations=[];
    if(!Array.isArray(x.evidence))x.evidence=[];
    if(!x.type)x.type='other';
    if(!x.confidence)x.confidence='medium';
    if(!x.status)x.status='unverified';
    x.evidence.forEach(function(e){if(!e.id)e.id='ev_'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);if(!e.capturedAt)e.capturedAt=x.createdAt;});
    return x;
  }
  function normCase(c){
    if(!c||typeof c!=='object')return c;
    const ts=c.createdAt||c.updatedAt||stamp();
    ['notes','links','findings'].forEach(k=>{if(Array.isArray(c[k]))c[k]=c[k].map(x=>normEntry(x,ts));});
    if(!Array.isArray(c.custody))c.custody=[];
    if(!Array.isArray(c.snapshots))c.snapshots=[];
    if(!Array.isArray(c.timeAttestations))c.timeAttestations=[];
    if(!Array.isArray(c.tags))c.tags=[];
    if(typeof c.folder!=='string')c.folder='';
    return c;
  }
  function load(){try{const d=JSON.parse(localStorage.getItem(KEY)||'{}');state.cases=Array.isArray(d.cases)?d.cases.filter(x=>x&&x.id&&x.title).map(normCase):[];}catch(e){state.cases=[];}lastSnap=snap();let id=linkLoad().caseId;if(!id){try{id=localStorage.getItem('od-case-active');}catch(e){}}if(id&&state.cases.some(x=>x.id===id)){state.selected=id;syncActive(id);}}
 function caseUndoKey(e){const tag=(e.target&&e.target.tagName)||'';if(/^(INPUT|TEXTAREA|SELECT)$/.test(tag))return;if((e.ctrlKey||e.metaKey)&&!e.altKey&&String(e.key).toLowerCase()==='z'){e.preventDefault();if(e.shiftKey)window.huginCaseRedo();else window.huginCaseUndo();}}
 document.addEventListener('keydown',caseUndoKey);
 function save(){ const cur=snap(); if(lastSnap!==null && cur!==lastSnap){ undoStack.push(lastSnap); if(undoStack.length>50) undoStack.shift(); redoStack.length=0; } lastSnap=cur; persist(); }
 const LINKK='hugin_invest_link_v1';
 const CAPK='hugin_case_capture_v1';
 function linkLoad(){try{const d=JSON.parse(localStorage.getItem(LINKK)||'{}');return d&&typeof d==='object'?d:{};}catch(e){return{};}}
 function linkSave(d){d.updatedAt=stamp();try{localStorage.setItem(LINKK,JSON.stringify(d));}catch(e){}}
 function capOn(){try{return localStorage.getItem(CAPK)!=='0';}catch(e){return true;}}
 function capSet(on){try{localStorage.setItem(CAPK,on?'1':'0');}catch(e){}}
 function syncActive(id){try{localStorage.setItem('od-case-active',id);}catch(e){}const L=linkLoad();if(L.caseId!==id){L.caseId=id;linkSave(L);}}
 function SaveSoon(){try{save();}catch(e){}}
 function notify(m,t){if(window.odToast)window.odToast(m,t||'success');else if(t==='error')alert(m);}
 function caseTitle(c){return (c&&c.titleKey)?tr(c.titleKey):((c&&c.title)||'');}
 function current(){return state.cases.find(x=>x.id===state.selected)||null;}
 function date(v){try{return new Date(v).toLocaleString();}catch(e){return '';}}
 window.huginCaseNew=function(tplName){const tpl=CASE_TEMPLATES[tplName]||{};const now=stamp();const c={id:'case_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7),title:tpl.title||tr('newCaseTitle'),titleKey:tpl.title?undefined:'newCaseTitle',status:'open',priority:tpl.priority||'normal',summary:'',owner:'',folder:'',tags:(tpl.tags||[]).slice(),createdAt:now,updatedAt:now,notes:tpl.note?[{id:'entry_'+Date.now().toString(36),text:tpl.note,createdAt:now,addedAt:now}]:[],links:[],findings:[],custody:[],snapshots:[],timeAttestations:[]};state.cases.unshift(c);state.selected=c.id;syncActive(c.id);save();custodyAdd(c,'case.create',c.title).catch(function(){}).then(function(){save();render();});render();const t=$('hc-title');if(t){t.focus();t.select();}};
 window.huginCaseTemplateNew=function(sel){ if(sel&&sel.value) window.huginCaseNew(sel.value); if(sel) sel.value=''; };
 window.huginCaseTagFilter=function(v){ hcTagFilter=String(v||''); render(); };
 window.huginCaseTagsSave=function(id,val){ const c=state.cases.find(x=>x.id===id); if(!c)return; c.tags=String(val||'').split(',').map(t=>t.trim()).filter(Boolean); c.updatedAt=stamp(); save(); render(); };
 window.huginCaseFolderSave=function(id,val){ const c=state.cases.find(x=>x.id===id); if(!c)return; c.folder=String(val||'').trim(); c.updatedAt=stamp(); save(); render(); };
 window.huginCaseRender=render;
 function render(){const list=$('hc-list'),work=$('hc-workspace');if(!list||!work)return;const q=String($('hc-search')?.value||'').toLowerCase().trim();const cases=state.cases.filter(c=>(caseTitle(c)+' '+(c.summary||'')+' '+(c.owner||'')+' '+(c.folder||'')+' '+(c.tags||[]).join(' ')).toLowerCase().includes(q)).filter(c=>!hcTagFilter||(c.tags||[]).indexOf(hcTagFilter)>=0);$('hc-count').textContent=state.cases.length;$('hc-open').textContent=state.cases.filter(c=>c.status==='open').length;$('hc-closed').textContent=state.cases.filter(c=>c.status==='closed').length;var tf=$('hc-tag-filter');if(tf){var tags={};state.cases.forEach(x=>(x.tags||[]).forEach(g=>tags[g]=1));var cur=tf.value;tf.innerHTML='<option value="">All tags</option>'+Object.keys(tags).sort().map(g=>'<option value="'+esc(g)+'"'+(g===cur?' selected':'')+'>#'+esc(g)+'</option>').join('');}
 list.innerHTML=cases.length?cases.map(c=>'<button type="button" class="hc-case-item hc-prio-'+(['low','normal','high','urgent'].indexOf(c.priority)>=0?c.priority:'low')+(c.id===state.selected?' active':'')+'" data-hc-id="'+esc(c.id)+'"><strong>'+esc(caseTitle(c))+'</strong><div class="hc-case-meta"><span class="hc-status '+(c.status==='closed'?'closed':c.status==='paused'?'paused':'')+'">'+(c.status==='closed'?tr('statusClosed'):c.status==='paused'?tr('statusPaused'):tr('statusActive'))+'</span><span>'+esc(date(c.updatedAt))+'</span></div>'+(typeof window.odCollabCasePending==='function'&&window.odCollabCasePending(c.id)?'<span class="hc-sync-pending">Pending sync</span>':'')+((c.folder||(c.tags||[]).length)?'<div class="hc-case-tags">'+(c.folder?'<span class="hc-tag">'+esc(c.folder)+'</span>':'')+(c.tags||[]).map(t=>'<span class="hc-tag">#'+esc(t)+'</span>').join('')+'</div>':'')+'</button>').join(''):'<div class="hc-empty-small">'+(state.cases.length?tr('noMatch'):tr('emptyList'))+'</div>';
 list.querySelectorAll('[data-hc-id]').forEach(b=>b.addEventListener('click',()=>{state.selected=b.dataset.hcId;syncActive(state.selected);render();}));const c=current();if(!c){work.innerHTML='<div class="hc-welcome"><div class="hc-welcome-icon">⌕</div><h3>'+esc(tr('welcomeTitle'))+'</h3><p>'+esc(tr('welcomeTextSelect'))+'</p><div class="hc-welcome-actions"><button class="btn btn-success" type="button" onclick="huginCaseNew()">'+esc(tr('btnCreate'))+'</button><button class="btn btn-secondary" type="button" onclick="huginCaseDemoLoad()" title="Loads a fictional seeded investigation. Existing cases are kept.">'+esc(tr('btnDemo'))+'</button></div></div>';return;}
 work.innerHTML=`<div class="hc-editor-head"><div><div class="hc-kicker">${esc(tr('caseFileKicker'))} ${esc(c.id.slice(-8).toUpperCase())}</div><h3>${esc(caseTitle(c))}</h3><small>${esc(tr('createdLbl'))} ${esc(date(c.createdAt))} · ${esc(tr('updatedLbl'))} ${esc(date(c.updatedAt))}</small></div><div class="hc-editor-actions"><button class="btn btn-secondary btn-sm" type="button" onclick="huginCaseExportOne()">${esc(tr('btnExportCase'))}</button><button class="btn btn-secondary btn-sm" type="button" onclick="huginCaseSnapshot()">${esc(tr('btnSnapshot'))}</button><button class="btn btn-secondary btn-sm" type="button" onclick="document.getElementById('hc-verify-file').click()">${esc(tr('btnVerifyFile'))}</button><input id="hc-verify-file" type="file" accept="application/json,.json" hidden onchange="huginCaseVerifyFile(event)"><button class="btn btn-danger btn-sm" type="button" onclick="huginCaseDelete()">${esc(tr('btnDeleteCase'))}</button></div></div>
 <div class="hc-form-grid"><div class="hc-field full"><label for="hc-title">${esc(tr('lblTitle'))}</label><input id="hc-title" maxlength="160" value="${esc(caseTitle(c))}" oninput="huginCaseField('title',this.value)"></div><div class="hc-field"><label for="hc-status">${esc(tr('lblStatus'))}</label><select id="hc-status" onchange="huginCaseField('status',this.value)"><option value="open" ${c.status==='open'?'selected':''}>${esc(tr('statusActive'))}</option><option value="paused" ${c.status==='paused'?'selected':''}>${esc(tr('statusPaused'))}</option><option value="closed" ${c.status==='closed'?'selected':''}>${esc(tr('statusClosed'))}</option></select></div><div class="hc-field"><label for="hc-priority">${esc(tr('lblPriority'))}</label><select id="hc-priority" class="hc-prio hc-prio-${['low','normal','high','urgent'].indexOf(c.priority)>=0?c.priority:'low'}" onchange="huginCaseField('priority',this.value);this.className='hc-prio hc-prio-'+this.value"><option value="low" ${c.priority==='low'?'selected':''}>${esc(tr('prioLow'))}</option><option value="normal" ${c.priority==='normal'?'selected':''}>${esc(tr('prioNormal'))}</option><option value="high" ${c.priority==='high'?'selected':''}>${esc(tr('prioHigh'))}</option><option value="urgent" ${c.priority==='urgent'?'selected':''}>${esc(tr('prioUrgent'))}</option></select></div><div class="hc-field"><label for="hc-owner">${esc(tr('lblOwner'))}</label><input id="hc-owner" maxlength="100" value="${esc(c.owner||'')}" oninput="huginCaseField('owner',this.value)" placeholder="${esc(tr('ownerPh'))}"></div><div class="hc-field"><label for="hc-folder">Folder</label><input id="hc-folder" maxlength="80" value="${esc(c.folder||'')}" onchange="huginCaseFolderSave('${esc(c.id)}',this.value)" placeholder="e.g. Clients / 2026"></div><div class="hc-field"><label for="hc-tags">Tags (comma separated)</label><input id="hc-tags" maxlength="200" value="${esc((c.tags||[]).join(', '))}" onchange="huginCaseTagsSave('${esc(c.id)}',this.value)" placeholder="breach, urgent, review"></div><div class="hc-field full"><label for="hc-summary">${esc(tr('lblSummary'))}</label><textarea id="hc-summary" maxlength="5000" oninput="huginCaseField('summary',this.value)" placeholder="${esc(tr('summaryPh'))}">${esc(c.summary||'')}</textarea></div></div>
 <div class="hc-section-title"><h4>${esc(tr('secNotes'))}</h4><span class="hc-priority">${esc(trC('cntNotes',(c.notes||[]).length))}</span></div><div class="hc-add-row"><textarea id="hc-note-text" rows="2" maxlength="5000" placeholder="${esc(tr('notePh'))}"></textarea><button class="btn btn-primary btn-sm" type="button" onclick="huginCaseAdd('notes')">${esc(tr('btnAddNote'))}</button></div><div id="hc-notes">${entries(c.notes,'note')}</div>
 <div class="hc-section-title"><h4>${esc(tr('secSources'))}</h4><span class="hc-priority">${esc(trC('cntLinks',(c.links||[]).length))}</span></div><div class="hc-add-row"><input id="hc-link-title" maxlength="160" placeholder="${esc(tr('srcTitlePh'))}"><input id="hc-link-url" type="url" placeholder="https://…"><button class="btn btn-secondary btn-sm" type="button" onclick="huginCaseAdd('links')">${esc(tr('btnAddSource'))}</button></div><div id="hc-links">${entries(c.links,'link')}</div>
 <div class="hc-section-title"><h4>${esc(tr('secFindings'))}</h4><span class="hc-priority">${esc(trC('cntFindings',(c.findings||[]).length))}</span></div><div class="hc-add-row hc-finding-form"><div class="hc-field"><label>${esc(tr('findingType'))}</label><select id="hc-finding-type">${typeOptions()}</select></div><div class="hc-field"><label>${esc(tr('findingTitle'))}</label><input id="hc-finding-title" maxlength="180" placeholder="${esc(tr('findingTitlePh'))}"></div><div class="hc-field"><label>${esc(tr('findingValue'))}</label><input id="hc-finding-value" maxlength="300" placeholder="${esc(tr('findingValuePh'))}"></div><div class="hc-field"><label>${esc(tr('findingSource'))}</label><input id="hc-finding-source" maxlength="400" placeholder="${esc(tr('findingSourcePh'))}"></div><div class="hc-field"><label>${esc(tr('findingConfidence'))}</label><select id="hc-finding-confidence">${confOptions()}</select></div><div class="hc-field"><label>${esc(tr('findingStatus'))}</label><select id="hc-finding-status">${statusOptions()}</select></div><div class="hc-field"><label>${esc(tr('findingTags'))}</label><input id="hc-finding-tags" maxlength="200" placeholder="${esc(tr('findingTagsPh'))}"></div><div class="hc-field"><label>${esc(tr('findingRelTo'))}</label><select id="hc-finding-rel-to">${relOptions(c)}</select></div><div class="hc-field"><label>${esc(tr('findingRelType'))}</label><select id="hc-finding-rel-type">${relTypeOptions()}</select></div><div class="hc-field full"><label>${esc(tr('findingDesc'))}</label><textarea id="hc-finding-desc" rows="2" maxlength="3000" placeholder="${esc(tr('findingDescPh'))}"></textarea></div><div class="hc-field full"><label>${esc(tr('findingFile'))}</label><label class="od-file-pick hc-file-pick"><span id="hc-finding-file-label">Choose file</span><input type="file" id="hc-finding-file" class="od-file-native" onchange="huginFindingFilePick(this)"></label></div><button class="btn btn-secondary btn-sm" type="button" onclick="huginFindingAdd()">${esc(tr('btnAddFinding'))}</button></div><div id="hc-findings">${findingEntries(c)}</div><div class="hc-section-title"><h4>${esc(tr('secCustody'))}</h4><span class="hc-priority">${esc(trC('cntCustody',(c.custody||[]).length))}</span></div><div class="hc-add-row"><button class="btn btn-secondary btn-sm" type="button" onclick="huginCustodyVerifyUI()">${esc(tr('btnVerifyChain'))}</button></div><div id="hc-custody">${custodyEntries(c)}</div>${governancePanel(c)}<div class="hc-section-title"><h4>${esc(tr('secSnapshots'))}</h4><span class="hc-priority">${esc(trC('cntSnapshots',(c.snapshots||[]).length))}</span></div><div id="hc-snapshots">${snapshotEntries(c)}</div><div class="hc-section-title"><h4>${esc(tr('secIntegrity'))}</h4></div><div class="hc-integrity"><div class="hc-int-row"><strong>${esc(tr('trustKey'))}:</strong> <span class="hc-int-val">${trustFingerprintHtml()}</span></div><div class="hc-int-row hc-int-sub hc-int-actions"><button type="button" class="hc-mini" onclick="huginTrustPin()">${esc(tr('trustPin'))}</button> <button type="button" class="hc-mini" onclick="huginTrustClear()">${esc(tr('trustClear'))}</button> <button type="button" class="hc-mini" onclick="huginTrustExport()">${esc(tr('trustExport'))}</button> <button type="button" class="hc-mini" onclick="document.getElementById('hc-trust-import').click()">${esc(tr('trustImport'))}</button> <button type="button" class="hc-mini" onclick="huginTrustRemoveExternal()">${esc(tr('trustRemoveExternal'))}</button><input id="hc-trust-import" type="file" accept=".json,application/json" hidden onchange="huginTrustImport(event)"></div>${externalTrustList()}<div class="hc-int-row"><strong>${esc(tr('extTime'))}:</strong> <span class="hc-int-val">${timeAttHtml(c)}</span></div><div class="hc-int-row hc-int-sub"><input id="hc-time-url" placeholder="${esc(tr('extTimeCustomPh'))}"><button type="button" class="hc-mini" onclick="huginExternalTime()">${esc(tr('extTimeFetch'))}</button> <button type="button" class="hc-mini" onclick="huginTimeAttestationFile()">${esc(tr('extTimeExportFile'))}</button> <button type="button" class="hc-mini" onclick="huginTimeAttestationManual()">${esc(tr('extTimeManual'))}</button> <button type="button" class="hc-mini" onclick="document.getElementById('hc-time-import').click()">${esc(tr('extTimeImportFile'))}</button><input id="hc-time-import" type="file" accept=".json,application/json" hidden onchange="huginTimeAttestationImport(event)"></div><div class="hc-int-row hc-std-export"><strong>${esc(tr('secStandard'))}:</strong> <button type="button" class="hc-mini" onclick="huginCaseExportStix()">${esc(tr('expStix'))}</button> <button type="button" class="hc-mini" onclick="huginCaseExportMisp()">${esc(tr('expMisp'))}</button> <button type="button" class="hc-mini" onclick="huginCaseExportGraphml()">${esc(tr('expGraphml'))}</button> <button type="button" class="hc-mini" onclick="huginCaseExportCsv()">${esc(tr('expCsv'))}</button> <button type="button" class="hc-mini" onclick="document.getElementById('hc-std-import').click()">${esc(tr('impStandard'))}</button> <button type="button" class="hc-mini" onclick="huginCasePdfReport()">${esc(tr('expPdf'))}</button><input id="hc-std-import" type="file" accept=".json,.csv,.graphml,.xml,application/json,text/csv" hidden onchange="huginCaseImportStandard(event)"></div></div>`;
 }
  function typeOptions(){return [['person','type_person'],['domain','type_domain'],['ip','type_ip'],['email','type_email'],['phone','type_phone'],['crypto','type_crypto'],['hash','type_hash'],['document','type_document'],['search','type_search'],['other','type_other']].map(function(p){return '<option value="'+p[0]+'">'+esc(tr(p[1]))+'</option>';}).join('');}
  function confOptions(){return [['low','conf_low'],['medium','conf_medium'],['high','conf_high']].map(function(p){return '<option value="'+p[0]+'"'+(p[0]==='medium'?' selected':'')+'>'+esc(tr(p[1]))+'</option>';}).join('');}
  function statusOptions(){return [['unverified','status_unverified'],['verified','status_verified'],['rejected','status_rejected']].map(function(p){return '<option value="'+p[0]+'">'+esc(tr(p[1]))+'</option>';}).join('');}
  function relTypeOptions(){return [['related','rel_related'],['confirms','rel_confirms'],['contradicts','rel_contradicts'],['derived','rel_derived']].map(function(p){return '<option value="'+p[0]+'">'+esc(tr(p[1]))+'</option>';}).join('');}
  function relOptions(c){var fs=c.findings||[];return '<option value="">'+esc(tr('relNone'))+'</option>'+fs.map(function(f){return '<option value="'+esc(f.id)+'">'+esc((f.title||tr('entryFallback')).slice(0,70))+'</option>';}).join('');}
  function findingEntries(c){
    var fs=(c.findings||[]).slice().reverse();
    if(!fs.length)return '<div class="hc-empty-small">'+esc(tr('noEntries'))+'</div>';
    return fs.map(function(f){
      var type=f.type||'other',conf=f.confidence||'medium',st=f.status||'unverified';
      var badges='<span class="hc-badge">'+esc(tr('type_'+type))+'</span><span class="hc-badge hc-b-'+esc(conf)+'">'+esc(tr('conf_'+conf))+'</span><span class="hc-badge hc-s-'+esc(st)+'">'+esc(tr('status_'+st))+'</span>';
      var tags=(f.tags||[]).map(function(t){return '<span class="hc-tag">#'+esc(t)+'</span>';}).join(' ');
      var rels=(f.relations||[]).map(function(r){var t=(c.findings||[]).find(function(x){return x.id===r.to;});return '<span class="hc-rel">↳ '+esc(t?t.title:r.to)+' <em>('+esc(tr('rel_'+(r.type||'related')))+')</em></span>';}).join(' ');
      var evs=(f.evidence||[]).map(function(e){var evt=e.kind==='text'?'':(e.title||(e.kind==='snapshot'?tr('evSnapshot'):''));return '<div class="hc-ev"><span class="hc-ev-kind">'+esc(tr(e.kind==='file'?'evFile':e.kind==='snapshot'?'evSnapshot':'evText'))+'</span><code>'+esc((e.sha256||'').slice(0,16))+'…</code><small>'+esc(evt)+' · '+esc(date(e.capturedAt))+'</small><button type="button" class="hc-mini" onclick="huginEvidenceVerify(\''+esc(f.id)+'\',\''+esc(e.id)+'\')">'+esc(tr('btnVerify'))+'</button></div>';}).join('');
      var others=(c.findings||[]).filter(function(x){return x.id!==f.id;});
      var relAdd=others.length?'<div class="hc-rel-add"><select id="hc-rel-'+esc(f.id)+'">'+others.map(function(x){return '<option value="'+esc(x.id)+'">'+esc(x.title||tr('entryFallback'))+'</option>';}).join('')+'</select><button type="button" class="hc-mini" onclick="huginFindingRelate(\''+esc(f.id)+'\')">'+esc(tr('btnRelate'))+'</button></div>':'';
      return '<div class="hc-entry hc-finding"><div class="hc-entry-row"><strong>'+esc(f.title||tr('entryFallback'))+'</strong><button type="button" title="'+esc(tr('delEntryTip'))+'" onclick="huginCaseRemove(\'findings\',\''+esc(f.id)+'\')"></button></div><div class="hc-badges">'+badges+'</div>'+(f.value?'<p class="hc-value"><code>'+esc(f.value)+'</code></p>':'')+(f.url?'<a href="'+odCaseSafeHref(f.url)+'" target="_blank" rel="noopener noreferrer">'+esc(f.url)+'</a>':'')+(f.source&&f.source!==f.url?'<p class="hc-src">'+esc(tr('findingSource'))+': '+esc(f.source)+'</p>':'')+(f.description?'<p>'+esc(f.description)+'</p>':'')+(tags?'<div class="hc-tags">'+tags+'</div>':'')+(rels?'<div class="hc-rels">'+rels+'</div>':'')+'<div class="hc-ev-list">'+evs+'<button type="button" class="hc-mini" onclick="huginEvidenceAttach(\''+esc(f.id)+'\')">+ '+esc(tr('evAdd'))+'</button></div>'+relAdd+entryTs(f)+'</div>';
    }).join('');
  }
  function actLabel(a){
    var map={'case.create':'act_case_create','case.create.auto':'act_case_create_auto','case.status':'act_case_status','case.priority':'act_case_priority','finding.add':'act_finding_add','finding.auto.add':'act_finding_auto_add','finding.auto.update':'act_finding_auto_update','findings.remove':'act_finding_remove','notes.remove':'act_note_remove','links.remove':'act_link_remove','note.add':'act_note_add','link.add':'act_link_add','evidence.add':'act_evidence_add','relation.add':'act_relation_add','snapshot':'act_snapshot','case.export':'act_case_export','case.import':'act_case_import','time.external':'act_time_external','case.anonymize':'act_case_anonymize'};
    var k=map[a]||'act_other';
    var d=(I18N.en&&I18N.en[k])||'';
    return d||a;
  }
  function custodyEntries(c){
    var arr=(c.custody||[]).slice().reverse();
    if(!arr.length)return '<div class="hc-empty-small">'+esc(tr('noCustody'))+'</div>';
    return arr.map(function(e){return '<div class="hc-custody-row"><span class="hc-custody-seq">#'+esc(e.seq)+'</span><span class="hc-custody-act">'+esc(actLabel(e.action))+'</span>'+(e.actor?'<span class="hc-custody-actor">'+esc(e.actor)+'</span>':'')+'<small>'+esc(date(e.ts))+' · '+esc(e.detail||'')+'</small><code>'+esc((e.hash||'').slice(0,20))+'…</code></div>';}).join('');
  }
  function snapshotEntries(c){
    var arr=(c.snapshots||[]).slice().reverse();
    if(!arr.length)return '<div class="hc-empty-small">'+esc(tr('noSnapshots'))+'</div>';
    return arr.map(function(s){return '<div class="hc-snapshot-row"><span>'+esc(date(s.createdAt))+'</span><code>'+esc((s.sha256||'').slice(0,20))+'…</code><small>'+esc(String(s.size||0))+' B</small><button type="button" class="hc-mini" onclick="huginSnapshotVerify(\''+esc(s.id)+'\')">'+esc(tr('btnVerify'))+'</button></div>';}).join('');
  }
  /* v9.501: audit-aktør + GDPR-panel */
  function governancePanel(c){
    var rd=retentionDays();
    var expired=retentionExpired(c);
    var actor=actorFor(c);
    return '<div class="hc-int-row"><strong>'+esc(tr('secGovernance'))+':</strong> <span class="hc-int-val"><code>'+esc(actor||tr('actorNone'))+'</code>'+(c.anonymizedAt?' <span class="hc-tag">'+esc(tr('anonBadge'))+'</span>':'')+(expired?' <span class="hc-tag hc-tag-warn">'+esc(tr('retentionExpired'))+'</span>':'')+'</span></div>'
      +'<div class="hc-int-row hc-int-sub">'
      +'<input id="hc-actor" maxlength="100" placeholder="'+esc(tr('actorPh'))+'" value="'+esc(getActor())+'">'
      +'<button type="button" class="hc-mini" onclick="huginActorSet(document.getElementById(\'hc-actor\').value)">'+esc(tr('actorSave'))+'</button>'
      +'<select id="hc-retention" onchange="huginRetentionSet(this.value)">'
      +'<option value="0"'+(rd===0?' selected':'')+'>'+esc(tr('retentionOffLbl'))+'</option>'
      +'<option value="30"'+(rd===30?' selected':'')+'>30 '+esc(tr('days'))+'</option>'
      +'<option value="90"'+(rd===90?' selected':'')+'>90 '+esc(tr('days'))+'</option>'
      +'<option value="180"'+(rd===180?' selected':'')+'>180 '+esc(tr('days'))+'</option>'
      +'<option value="365"'+(rd===365?' selected':'')+'>365 '+esc(tr('days'))+'</option>'
      +'</select>'
      +'<button type="button" class="hc-mini" onclick="huginCaseAnonymize()">'+esc(tr('btnAnonymize'))+'</button>'
      +'<button type="button" class="hc-mini" onclick="huginCasePurge(\''+esc(c.id)+'\')">'+esc(tr('btnPurge'))+'</button>'
      +'<button type="button" class="hc-mini" onclick="huginRetentionPurge()">'+esc(tr('btnRetentionPurge'))+'</button>'
      +'</div>';
  }
 function entryTs(x){
    const parts=[];
    const created=x.createdAt||x.addedAt;
    if(created)parts.push(esc(tr('entryCreated'))+': '+esc(date(created)));
    if(x.addedAt&&x.addedAt!==x.createdAt)parts.push(esc(tr('entryAdded'))+': '+esc(date(x.addedAt)));
    if(x.updatedAt&&x.updatedAt!==x.createdAt&&x.updatedAt!==x.addedAt)parts.push(esc(tr('entryUpdated'))+': '+esc(date(x.updatedAt)));
    return parts.length?'<small class="hc-entry-ts">'+parts.join(' · ')+'</small>':'';
  }
  function odCaseSafeHref(value){try{var u=new URL(String(value||''),window.location.href);return (u.protocol==='http:'||u.protocol==='https:')?esc(u.href):'#';}catch(e){return '#';}}
  function entries(arr,type){if(!arr||!arr.length)return '<div class="hc-empty-small">'+esc(tr('noEntries'))+'</div>';return arr.slice().reverse().map(x=>'<div class="hc-entry"><div class="hc-entry-row"><strong>'+esc(x.title||x.text||tr('entryFallback'))+'</strong><button type="button" title="'+esc(tr('delEntryTip'))+'" onclick="huginCaseRemove(\''+type+'\',\''+esc(x.id)+'\')"></button></div>'+(x.url?'<a href="'+odCaseSafeHref(x.url)+'" target="_blank" rel="noopener noreferrer">'+esc(x.url)+'</a>':'')+(x.text?'<p>'+esc(x.text)+'</p>':'')+(x.description?'<p>'+esc(x.description)+'</p>':'')+entryTs(x)+'</div>').join('');}
 window.huginCaseField=function(k,v){const c=current();if(!c)return;c[k]=v;if(k==='title')delete c.titleKey;c.updatedAt=stamp();if(k==='status'||k==='priority'){save();custodyAdd(c,'case.'+k,String(v)).then(function(){save();}).catch(function(){});}else{SaveSoon();}const head=$('hc-list');if(head){const active=head.querySelector('.active strong');if(active&&k==='title')active.textContent=v;}};
 window.huginCaseAdd=async function(type){
   if(type==='findings')return window.huginFindingAdd();
   const c=current();if(!c)return;const now=stamp();let x={id:'entry_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),createdAt:now,addedAt:now};
   if(type==='notes'){x.text=$('hc-note-text').value.trim();if(!x.text)return;$('hc-note-text').value='';}
   else if(type==='links'){x.title=$('hc-link-title').value.trim();x.url=$('hc-link-url').value.trim();if(!x.url)return;try{const u=new URL(x.url);if(!['http:','https:'].includes(u.protocol))throw 0;}catch(e){notify(tr('invalidUrl'),'warn');return;}$('hc-link-title').value='';$('hc-link-url').value='';}
   else return;
   c[type]=c[type]||[];c[type].push(x);c.updatedAt=now;
   try{await custodyAdd(c,type==='notes'?'note.add':'link.add',(x.title||x.text||'').slice(0,120));}catch(e){}
   save();render();
 };
 window.huginCaseRemove=async function(type,id){const c=current();if(!c||!(window.odAsk?await window.odAsk(tr('delEntryConfirm'),{danger:true,title:'Delete entry'}):confirm(tr('delEntryConfirm'))))return;c[type]=(c[type]||[]).filter(x=>x.id!==id);c.updatedAt=stamp();try{await custodyAdd(c,type+'.remove',id);}catch(e){}save();render();};

 /* v9.698 fix: custom English file picker for case findings (no native localized control). */
 window.huginFindingFilePick=function(inp){
   var lbl=$('hc-finding-file-label');if(!lbl)return;
   var f=inp&&inp.files&&inp.files[0];
   lbl.textContent=f?f.name:'Choose file';
   lbl.title=f?f.name:'';
 };
 window.huginFindingAdd=async function(){
   const c=current();if(!c)return;
   const v=function(id){const el=$(id);return el?String(el.value||'').trim():'';};
   const title=v('hc-finding-title'),desc=v('hc-finding-desc'),value=v('hc-finding-value'),source=v('hc-finding-source');
   if(!title&&!desc&&!value){notify(tr('entryFallback'),'warn');return;}
   const type=v('hc-finding-type')||'other',conf=v('hc-finding-confidence')||'medium',st=v('hc-finding-status')||'unverified';
   const tags=v('hc-finding-tags').split(',').map(function(t){return t.trim();}).filter(Boolean);
   const relTo=v('hc-finding-rel-to'),relType=v('hc-finding-rel-type')||'related';
   const now=stamp();
   const f={id:'entry_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),title:title||(value||desc).slice(0,120),description:desc,value:value,source:source,url:/^https?:\/\//i.test(source)?source:'',type:type,confidence:conf,status:st,tags:tags,relations:relTo?[{to:relTo,type:relType}]:[],evidence:[],createdAt:now,addedAt:now};
   try{
     const payload=canon({title:f.title,description:f.description,value:f.value,source:f.source,type:f.type,confidence:f.confidence});
     const h=await sha256Hex(payload);
     f.evidence.push({id:'ev_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),kind:'text',title:tr('evText'),sha256:h,size:payload.length,capturedAt:now,value:payload});
     const fi=$('hc-finding-file');
     if(fi&&fi.files&&fi.files[0]){
       const file=fi.files[0];const fh=await sha256Hex(await file.arrayBuffer());
       const ev={id:'ev_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),kind:'file',title:file.name,sha256:fh,size:file.size,mime:file.type||'application/octet-stream',capturedAt:now};
       if(file.size<=MAX_EMBED)ev.dataUrl=await readAsDataURL(file);else notify(tr('fileHashOnly'),'warn');
       f.evidence.push(ev);
     }
     c.findings=c.findings||[];c.findings.unshift(f);c.updatedAt=now;
     await custodyAdd(c,'finding.add',(f.title+' · '+f.evidence[0].sha256.slice(0,12)).slice(0,200));
     save();render();notify(tr('findingAdded'),'success');
     ['hc-finding-title','hc-finding-desc','hc-finding-value','hc-finding-source','hc-finding-tags'].forEach(function(id){const el=$(id);if(el)el.value='';});
     const ff=$('hc-finding-file');if(ff){ff.value='';if(window.huginFindingFilePick)window.huginFindingFilePick(ff);}
   }catch(e){notify(tr('cryptoFail'),'error');}
 };

 window.huginEvidenceAttach=function(fid){
   const c=current();if(!c)return;const f=(c.findings||[]).find(function(x){return x.id===fid;});if(!f)return;
   const inp=document.createElement('input');inp.type='file';
   inp.onchange=async function(){
     const file=inp.files&&inp.files[0];if(!file)return;
     try{
       const now=stamp();const fh=await sha256Hex(await file.arrayBuffer());
       const ev={id:'ev_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),kind:'file',title:file.name,sha256:fh,size:file.size,mime:file.type||'application/octet-stream',capturedAt:now};
       if(file.size<=MAX_EMBED)ev.dataUrl=await readAsDataURL(file);else notify(tr('fileHashOnly'),'warn');
       f.evidence=f.evidence||[];f.evidence.push(ev);f.updatedAt=now;c.updatedAt=now;
       await custodyAdd(c,'evidence.add',file.name+' · '+fh.slice(0,12));save();render();
     }catch(e){notify(tr('cryptoFail'),'error');}
   };
   inp.click();
 };

 window.huginEvidenceVerify=async function(fid,eid){
   const c=current();if(!c)return;const f=(c.findings||[]).find(function(x){return x.id===fid;});if(!f)return;const e=(f.evidence||[]).find(function(x){return x.id===eid;});if(!e)return;
   try{
     if(e.kind==='file'&&!e.dataUrl){
       notify(tr('verifyWithFile'),'warn');
       const inp=document.createElement('input');inp.type='file';
       inp.onchange=async function(){const file=inp.files&&inp.files[0];if(!file)return;const h=await sha256Hex(await file.arrayBuffer());notify((h===e.sha256?tr('hashOk'):tr('hashFail'))+' '+(e.sha256||'').slice(0,16)+'…',h===e.sha256?'success':'error');};
       inp.click();return;
     }
     let data;
     if(e.kind==='file'&&e.dataUrl){const r=await fetch(e.dataUrl);data=new Uint8Array(await r.arrayBuffer());}
     else data=String(e.value||'');
     const h=await sha256Hex(data);
     notify((h===e.sha256?tr('hashOk'):tr('hashFail'))+' '+(e.sha256||'').slice(0,16)+'…',h===e.sha256?'success':'error');
   }catch(err){notify(tr('cryptoFail'),'error');}
 };

 window.huginFindingRelate=async function(fid){
   const c=current();if(!c)return;const f=(c.findings||[]).find(function(x){return x.id===fid;});if(!f)return;
   const sel=$('hc-rel-'+fid);if(!sel||!sel.value)return;
   f.relations=f.relations||[];
   if(f.relations.some(function(r){return r.to===sel.value;}))return;
   f.relations.push({to:sel.value,type:'related'});f.updatedAt=stamp();c.updatedAt=stamp();
   try{await custodyAdd(c,'relation.add',fid+' → '+sel.value);}catch(e){}
   save();render();
 };

 window.huginCaseAttachEvidence=async function(item){
   if(!item||!item.sha256)return false;
   var id=linkLoad().caseId;if(!id){try{id=localStorage.getItem('od-case-active');}catch(e){}}
   var c=state.cases.find(function(x){return x.id===id;})||current()||state.cases.find(function(x){return x.status==='open';})||state.cases[0];
   var nowIso=stamp();
   if(!c){
     c={id:'case_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7),title:tr('capCaseTitle')||'Evidence case',status:'open',priority:'normal',summary:'',owner:'',createdAt:nowIso,updatedAt:nowIso,notes:[],links:[],findings:[],custody:[],snapshots:[],timeAttestations:[]};
     state.cases.unshift(c);
     try{await custodyAdd(c,'case.create.auto',c.title);}catch(e){}
   }
   state.selected=c.id;syncActive(c.id);
   c.findings=c.findings||[];
   if(c.findings.some(function(f){return (f.evidence||[]).some(function(e){return e.sha256===item.sha256;});})){notify('Evidence already attached to case','warn');return false;}
   var text=String(item.text==null?'':item.text);
   var f={id:'entry_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),title:('Evidence: '+(item.title||item.tool||'tool')).slice(0,180),description:text.slice(0,3000),value:'',url:String(item.url||'').slice(0,900),source:String(item.tool||'evidence-library').slice(0,60),type:'other',confidence:'medium',status:'unverified',tags:['evidence'],relations:[],evidence:[{id:'ev_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),kind:'text',title:String(item.title||'Evidence').slice(0,120),sha256:item.sha256,size:Number(item.size||text.length),capturedAt:item.capturedAt||nowIso,value:text.slice(0,20000)}],createdAt:nowIso,addedAt:nowIso};
   c.findings.unshift(f);if(c.findings.length>250)c.findings.length=250;c.updatedAt=nowIso;
   try{await custodyAdd(c,'evidence.add',(f.title+' · '+item.sha256.slice(0,12)).slice(0,200));}catch(e){}
   save();if($('case-tab')&&$('case-tab').classList.contains('active'))render();
   return true;
 };
 window.huginCaseSnapshot=async function(){
   const c=current();if(!c)return;
   try{
     const data={case:snapshotCase(c),createdAt:stamp()};
     const text=canon(data);const h=await sha256Hex(text);
     c.snapshots=c.snapshots||[];
     c.snapshots.unshift({id:'snap_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),createdAt:data.createdAt,sha256:h,size:text.length,data:data});
     if(c.snapshots.length>20)c.snapshots.length=20;
     c.updatedAt=stamp();await custodyAdd(c,'snapshot',h.slice(0,16));save();render();notify(tr('snapshotSaved')+' '+h.slice(0,16)+'…','success');
   }catch(e){notify(tr('cryptoFail'),'error');}
 };

 window.huginSnapshotVerify=async function(id){
   const c=current();if(!c)return;const s=(c.snapshots||[]).find(function(x){return x.id===id;});if(!s)return;
   try{const h=await sha256Hex(canon(s.data));const ok=h===s.sha256;notify((ok?tr('hashOk'):tr('hashFail'))+' '+(s.sha256||'').slice(0,16)+'…',ok?'success':'error');}catch(e){notify(tr('cryptoFail'),'error');}
 };

 window.huginCustodyVerify=function(c){return custodyVerify(c||current());};
window.huginCustodyVerifyUI=async function(){
   const c=current();if(!c)return;
   try{const r=await custodyVerify(c);notify(r.ok?tr('chainOk').replace('{n}',r.count):tr('chainFail').replace('{n}',r.at),r.ok?'success':'error');}catch(e){notify(tr('cryptoFail'),'error');}
 };

 window.huginCaseVerifyFile=async function(e){
   const f=e.target.files&&e.target.files[0];if(!f)return;
   try{
     const d=JSON.parse(await f.text());
     if(!d.integrity){notify(tr('unsignedFile'),'warn');return;}
     const r=await verifyPayload(buildPayload(d),d.integrity);
     if(d.file&&d.sha256){
       const mts=trustStatus(r.keyId);
       notify(r.ok&&r.hashOk?(mts.state==='match'?tr('sigOk')+' · '+tr('trustMatch'):(mts.state==='mismatch'?tr('trustMismatch'):tr('sigOk')+' · '+tr('trustNotPinned'))):tr('sigFail'),r.ok&&r.hashOk&&mts.state!=='mismatch'?'success':'error');
       e.target.value='';return;
     }
     if(!r.ok||!r.hashOk){notify(tr('sigFail'),'error');e.target.value='';return;}
     const cs=Array.isArray(d.cases)?d.cases:(d.case?[d.case]:[]);
     for(const c of cs){if((c.custody||[]).length){const cr=await custodyVerify(c);if(!cr.ok){notify(tr('chainFail').replace('{n}',cr.at),'error');e.target.value='';return;}}}
     const ts=trustStatus(r.keyId);
     notify(ts.state==='match'?tr('sigOk')+' · '+tr('trustMatch'):(ts.state==='mismatch'?tr('trustMismatch'):tr('sigOk')+' · '+tr('trustNotPinned')),ts.state==='mismatch'?'error':'success');
   }catch(err){notify(tr('sigFail'),'error');}
   e.target.value='';
 };
 window.huginCaseDuplicate=async function(){
   const c=current(); if(!c) return;
   const msg='Duplicate "'+(c.title||c.id)+'" as a new case? Evidence and the custody chain are not copied.';
   const ok=window.odAsk?await window.odAsk(msg,{title:'Duplicate case'}):confirm(msg);
   if(!ok) return;
   const copy=JSON.parse(JSON.stringify(c));
   copy.id='case_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7);
   copy.title=(c.title||'Case')+' (copy)';
   delete copy.titleKey;
   copy.createdAt=stamp(); copy.updatedAt=stamp();
   copy.custody=[];
   state.cases.unshift(copy);
   state.selected=copy.id;
   save(); render();
   if(typeof notify==='function') notify('Case duplicated','success');
 };
 window.huginCaseDelete=async function(){const c=current();if(!c||!(window.odAsk?await window.odAsk(tr('delCaseConfirm').replace('{r}',c.title),{danger:true,title:'Delete case'}):confirm(tr('delCaseConfirm').replace('{r}',c.title))))return;state.cases=state.cases.filter(x=>x.id!==c.id);state.selected=state.cases[0]?.id||null;save();render();};
 function download(data,name){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1200);}
 window.huginCaseExport=async function(){
   const payload={app:'HUGIN Case Management',version:2,exportedAt:stamp(),cases:state.cases};
   try{const integrity=await signPayload(payload);download(Object.assign({},payload,{integrity}),'hugin-sager.json');notify(tr('exportedSigned'),'success');}
   catch(e){download(payload,'hugin-sager.json');notify(e&&e.message==='vault-locked'?tr('vaultLockedSign'):tr('signFail'),'warn');}
 };
 window.huginCaseExportOne=async function(){
   const c=current();if(!c)return;
   try{await custodyAdd(c,'case.export','signed');}catch(e){}
   save();render();
   const payload={app:'HUGIN Case',version:2,exportedAt:stamp(),case:c};
   try{const integrity=await signPayload(payload);download(Object.assign({},payload,{integrity}),'hugin-sag-'+c.id+'.json');notify(tr('exportedSigned'),'success');}
   catch(e){download(payload,'hugin-sag-'+c.id+'.json');notify(e&&e.message==='vault-locked'?tr('vaultLockedSign'):tr('signFail'),'warn');}
 };
 window.huginCaseImport=async function(e){
   const f=e.target.files&&e.target.files[0];if(!f)return;
   try{
     const d=JSON.parse(await f.text());
     let unsigned=false;
     if(d.integrity){const r=await verifyPayload(buildPayload(d),d.integrity);if(!r.ok||!r.hashOk){notify(tr('sigFail'),'error');e.target.value='';return;}
       const ts=trustStatus(r.keyId);if(ts.state==='mismatch'&&!(window.odAsk?await window.odAsk(tr('trustMismatchImport'),{danger:true,title:'Trust mismatch'}):confirm(tr('trustMismatchImport')))){e.target.value='';return;}}
     else unsigned=true;
     if(unsigned&&!(window.odAsk?await window.odAsk(tr('unsignedImport'),{danger:true,title:'Unsigned case file'}):confirm(tr('unsignedImport')))){e.target.value='';return;}
     const incoming=Array.isArray(d.cases)?d.cases:(d.case?[d.case]:null);
     if(!incoming||incoming.some(c=>!c||!c.id||!c.title))throw Error('format');
     incoming.forEach(normCase);
     for(const c of incoming){if((c.custody||[]).length){const cr=await custodyVerify(c);if(!cr.ok){notify(tr('chainFail').replace('{n}',cr.at),'error');e.target.value='';return;}}}
     const map=new Map(state.cases.map(c=>[c.id,c]));incoming.forEach(c=>map.set(c.id,c));
     state.cases=[...map.values()].sort((a,b)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||'')));
     state.selected=incoming[0]?.id||state.cases[0]?.id||null;
     for(const c of incoming){try{await custodyAdd(c,'case.import',unsigned?'unsigned':'signed');}catch(e){}}
     save();render();notify(tr('imported'),'success');
   }catch(err){notify(tr('importFailed'),'error');}
   e.target.value='';
 };
 const tt=(k,f)=>{try{return (window.odCaseI18N?window.odCaseI18N(k,f):f)||f;}catch(e){return f;}};
 function translateStatic(){document.querySelectorAll('[data-hc-i18n]').forEach(el=>{const k=el.getAttribute('data-hc-i18n');if(I18N.en[k]){const svg=el.querySelector(':scope > svg');if(svg){[...el.childNodes].forEach(n=>{if(n.nodeType===3)n.textContent=' '+tr(k);});}else el.textContent=tr(k);}});document.querySelectorAll('[data-hc-i18n-placeholder]').forEach(el=>{el.placeholder=tr(el.getAttribute('data-hc-i18n-placeholder'));});document.querySelectorAll('[data-hc-i18n-title]').forEach(el=>{const k=el.getAttribute('data-hc-i18n-title');if(I18N.en[k])el.title=tr(k);});document.querySelectorAll('[data-case-title-key]').forEach(el=>{const k=el.getAttribute('data-case-title-key');if(k)el.setAttribute('aria-label',tt(k,k));});document.querySelectorAll('[data-case-capture]').forEach(el=>{el.title=tt('case-send',' Til sag');});}
 function onLangChange(){const keep={};['hc-note-text','hc-link-title','hc-link-url','hc-finding-title','hc-finding-desc','hc-finding-value','hc-finding-source','hc-finding-tags'].forEach(id=>{const el=$(id);if(el&&el.value)keep[id]=el.value;});translateStatic();render();Object.keys(keep).forEach(id=>{const el=$(id);if(el&&keep[id])el.value=keep[id];});}
 window.huginCaseTranslate = onLangChange;
 window.huginCaseSendLast=function(){
   let last=window.huginCaseLast;
   if(!last){try{last=JSON.parse(localStorage.getItem('od-case-last')||'null');}catch(e){}}
   if(!last||(!last.tekst&&!last.detalje)){notify(tt('case-nothing','Intet at sende'),'warn');return false;}
   const ok=window.huginCaseCapture(last.kilde||tr('capKicker'),last.tekst||'',last.detalje||'','',true);
   notify(tt('case-sent','Sendt til sag'),'success');return ok;
 };
 window.huginCaseSendGeo=function(){
   const out=$('gt-batch-out'), txt=out?String(out.textContent||'').trim():'';
   if(!txt){notify(tt('case-nothing','Intet at sende'),'warn');return false;}
   window.huginCaseCapture('Geo',txt.split('\n')[0].slice(0,200),txt.slice(0,900),'',true);
   notify(tt('case-sent','Sendt til sag'),'success');return true;
 };
 window.huginCaseSendAll=function(){
   const skip={'gt-batch-out':1,'up-out':1};
   let n=0;
   document.querySelectorAll('pre[id$="-out"], pre#gt-details, div[id$="-out"]').forEach(function(o){
     if(skip[o.id])return;
     const txt=String(o.textContent||'').trim();if(!txt)return;
     const card=o.closest('.card'),head=card?card.querySelector('h3, summary'):null;
     const src=((head?head.textContent:o.id)||'Tool').replace(/\s+/g,' ').trim().slice(0,60);
     try{if(window.huginCaseCapture(src,txt.split('\n')[0].slice(0,200),txt.slice(0,9000),'',true))n++;}catch(e){}
   });
   notify(tt('sendAllDone','{n} resultater sendt til sag').replace('{n}',n),n?'success':'warn');
   return n;
 };
  window.huginCaseActiveId=function(){const id=linkLoad().caseId;if(id&&state.cases.some(x=>x.id===id))return id;const c=current();return c?c.id:null;};
  window.huginCaseActive=function(){const id=linkLoad().caseId;const c=state.cases.find(x=>x.id===id)||current();return c||null;};
  window.huginCaseAddShot=function(shot){
    let id=linkLoad().caseId;let c=state.cases.find(x=>x.id===id)||current()||state.cases[0];
    if(!c){notify('Create a case first','warn');return false;}
    state.selected=c.id;syncActive(c.id);c.findings=c.findings||[];
    const nowIso=stamp();const embed=(shot.dataUrl&&shot.dataUrl.length<512*1024)?shot.dataUrl:'';
    const f={id:'entry_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),title:String(shot.name||'Screenshot').slice(0,180),description:String(shot.note||'').slice(0,3000),url:String(shot.sourceUrl||'').slice(0,900),source:'screenshot-archive',type:'image',confidence:'low',status:'unverified',tags:['screenshot'],relations:[],evidence:[{id:'ev_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),kind:'file',title:String(shot.name||'screenshot'),sha256:shot.sha256||'',size:shot.size||0,capturedAt:shot.capturedAt||nowIso,value:embed}],createdAt:nowIso,addedAt:nowIso};
    c.findings.unshift(f);if(c.findings.length>250)c.findings.length=250;c.updatedAt=stamp();
    custodyAdd(c,'finding.add',(f.title+' · '+String(shot.sha256||'').slice(0,12)).slice(0,200)).then(function(){save();if($('case-tab')&&$('case-tab').classList.contains('active'))render();}).catch(function(){save();});
    save();if($('case-tab')&&$('case-tab').classList.contains('active'))render();
    notify('Screenshot added to case','success');return true;
  };
 window.huginCaseNoteAdd=function(text){const c=current();if(!c)return false;const v=String(text||'').trim();if(!v)return false;const now=stamp();c.notes=c.notes||[];c.notes.push({id:'entry_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),text:v.slice(0,5000),createdAt:now,addedAt:now});c.updatedAt=now;save();render();return true;};
 window.huginCaseSetActive=function(id,title){if(!id)return;syncActive(id);if(title){const L=linkLoad();L.sessionName=String(title).slice(0,120);linkSave(L);}if(state.selected!==id){state.selected=id;if($('case-tab')&&$('case-tab').classList.contains('active'))render();}};
 window.huginCaseCapture=function(kilde,term,detail,url,force){
   if(!capOn()&&force!==true)return false;
   const src=String(kilde||tr('capKicker')).slice(0,60), q=String(term||'').slice(0,200), det=String(detail||'').slice(0,900), u=String(url||'').slice(0,900);
   if(!src&&!q&&!det&&!u)return false;
   let id=linkLoad().caseId;if(!id){try{id=localStorage.getItem('od-case-active');}catch(e){}}
   let c=state.cases.find(x=>x.id===id)||current()||state.cases.find(x=>x.status==='open')||state.cases[0];
   if(!c){c={id:'case_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7),title:tr('capCaseTitle'),titleKey:'capCaseTitle',status:'open',priority:'normal',summary:'',owner:'',createdAt:stamp(),updatedAt:stamp(),notes:[],links:[],findings:[],custody:[],snapshots:[],timeAttestations:[]};state.cases.unshift(c);save();custodyAdd(c,'case.create.auto',c.title).then(function(){save();}).catch(function(){});}
   state.selected=c.id;syncActive(c.id);
   c.findings=c.findings||[];
   const key=src+'|'+q, now=Date.now();
   const desc=(q||src)+(det&&det!==q?'\n'+det:'')+(u?'\n'+u:'');
   const dup=c.findings.find(f=>f.captureKey===key&&now-(f.captureTs||0)<60000);
   const nowIso=stamp();
   function addEvidence(f,text,isUpdate){
     sha256Hex(text).then(function(h){
       f.evidence=[{id:'ev_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),kind:'text',title:tr('evText'),sha256:h,size:text.length,capturedAt:nowIso,value:text}];
       return custodyAdd(c,isUpdate?'finding.auto.update':'finding.auto.add',(f.title+' · '+h.slice(0,12)).slice(0,200));
     }).then(function(){save();if($('case-tab')&&$('case-tab').classList.contains('active'))render();}).catch(function(){save();if($('case-tab')&&$('case-tab').classList.contains('active'))render();});
   }
   if(dup){const changed=dup.description!==desc.slice(0,3000)||(u&&dup.url!==u);dup.description=desc.slice(0,3000);dup.url=u||dup.url||'';dup.captureTs=now;if(!dup.createdAt)dup.createdAt=nowIso;if(!dup.addedAt)dup.addedAt=dup.createdAt;if(changed){dup.updatedAt=nowIso;addEvidence(dup,desc.slice(0,3000),true);}}
   else{const f={id:'entry_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),title:(src+' → '+(q||det)).slice(0,180),description:desc.slice(0,3000),url:u,source:src,type:'search',confidence:'low',status:'unverified',tags:['auto'],relations:[],evidence:[],captureKey:key,captureTs:now,createdAt:nowIso,addedAt:nowIso};c.findings.unshift(f);addEvidence(f,desc.slice(0,3000),false);}
   if(c.findings.length>250)c.findings.length=250;
   c.updatedAt=stamp();save();if($('case-tab')&&$('case-tab').classList.contains('active'))render();
   return true;
 };
 window.huginCaseCaptureToggle=function(on){capSet(!!on);notify(tr(on?'capToastOn':'capToastOff'),'success');};
 document.addEventListener('click',function(ev){
   try{const b=ev.target&&ev.target.closest&&ev.target.closest('[data-case-capture]');if(!b)return;
   ev.preventDefault();
   window.huginCaseCapture(b.getAttribute('data-case-src')||'',b.getAttribute('data-case-q')||'',b.getAttribute('data-case-title')||'',b.getAttribute('data-case-url')||'',true);
   }catch(e){}
 });
  /* v9.501: GDPR – retention, anonymisering og udrensning */
  const RETK='hugin_retention_days_v1';
  function retentionDays(){try{var n=Number(localStorage.getItem(RETK)||0);return (n>0&&n<=3650)?n:0;}catch(e){return 0;}}
  window.huginActorGet=function(){return getActor();};
  window.huginActorSet=function(v){try{localStorage.setItem(ACTORK,String(v||'').trim().slice(0,100));}catch(e){}notify(tr('actorSaved'),'success');};
  window.huginRetentionSet=function(v){var n=Math.max(0,Math.min(3650,Number(v)||0));try{localStorage.setItem(RETK,String(n));}catch(e){}notify(tr(n?'retentionSet':'retentionOff').replace('{n}',n),'success');};
  window.huginRetentionDays=retentionDays;
  window.huginCaseReload=function(){load();render();};
  function retentionExpired(c){var d=retentionDays();if(!d)return false;var t=Date.parse(c.updatedAt||c.createdAt||0);if(!t)return false;return (Date.now()-t)>d*86400000;}
  window.huginRetentionList=function(){return state.cases.filter(retentionExpired).map(function(c){return {id:c.id,title:caseTitle(c),updatedAt:c.updatedAt};});};
  window.huginCaseAnonymize=async function(id){
    var c=state.cases.find(function(x){return x.id===id;})||current();if(!c)return;
    if(!(window.odAsk?await window.odAsk(tr('anonConfirm'),{danger:true,title:'Anonymise case'}):window.confirm(tr('anonConfirm'))))return;
    c.owner='';c.summary='';
    (c.notes||[]).forEach(function(n){n.text='['+tr('redacted')+']';n.title='';});
    (c.links||[]).forEach(function(l){l.title='';l.url='';});
    (c.findings||[]).forEach(function(f){
      f.title='['+tr('redacted')+']';f.description='';f.value='';f.source='';f.url='';f.tags=[];
      (f.evidence||[]).forEach(function(e){delete e.dataUrl;delete e.value;});
    });
    (c.snapshots||[]).forEach(function(s){delete s.data;delete s.dataUrl;});
    c.anonymizedAt=stamp();c.updatedAt=stamp();
    try{await custodyAdd(c,'case.anonymize',tr('redacted'));}catch(e){}
    save();render();notify(tr('anonDone'),'success');
  };
  window.huginCasePurge=async function(id){
    var c=state.cases.find(function(x){return x.id===id;});if(!c)return;
    if(!(window.odAsk?await window.odAsk(tr('purgeConfirm'),{danger:true,title:'Purge case'}):window.confirm(tr('purgeConfirm'))))return;
    state.cases=state.cases.filter(function(x){return x.id!==id;});
    if(state.selected===id)state.selected=state.cases[0]?state.cases[0].id:null;
    save();render();notify(tr('purgeDone'),'success');
  };
  window.huginRetentionPurge=async function(){
    var list=window.huginRetentionList();
    if(!list.length){notify(tr('retentionNone'),'warn');return;}
    if(!(window.odAsk?await window.odAsk(tr('retentionPurgeConfirm').replace('{n}',list.length),{danger:true,title:'Retention purge'}):window.confirm(tr('retentionPurgeConfirm').replace('{n}',list.length))))return;
    for(var i=0;i<list.length;i++){await window.huginCasePurge(list[i].id);}
    notify(tr('retentionPurged').replace('{n}',list.length),'success');
  };

  /* v9.698: Paste & Triage import + fictional demo case. */
  window.huginCaseImportIndicators=async function(items,opts){
    opts=opts||{};
    var list=(Array.isArray(items)?items:[]).map(function(it){
      var value=String(it&&(it.value!=null?it.value:it.name)||'').trim();
      if(!value)return null;
      return {type:String(it&&it.type||'other').toLowerCase(),value:value.slice(0,300),title:String(it&&it.title||'').slice(0,180),summary:String(it&&it.summary||'').slice(0,1200)};
    }).filter(Boolean);
    if(!list.length)return {added:0,skipped:0,caseId:null,caseTitle:'',created:false};
    var id=linkLoad().caseId;
    var c=state.cases.find(function(x){return x.id===id;})||current()||state.cases.find(function(x){return x.status==='open';})||state.cases[0];
    var created=false;
    if(!c){
      var now0=stamp();
      c={id:'case_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7),title:opts.title||'Triage inbox',status:'open',priority:'normal',summary:opts.caseSummary||'Indicators imported from Paste & Triage.',owner:'',folder:'',tags:[opts.tag||'triage'],createdAt:now0,updatedAt:now0,notes:[],links:[],findings:[],custody:[],snapshots:[],timeAttestations:[]};
      state.cases.unshift(c);created=true;
      try{await custodyAdd(c,'case.create',c.title);}catch(e){}
    }
    state.selected=c.id;syncActive(c.id);
    c.findings=Array.isArray(c.findings)?c.findings:[];
    var mapType=function(t){return t==='domain'||t==='url'?'domain':t==='ip'?'ip':t==='email'?'email':t==='hash'?'hash':(t==='btc'||t==='eth')?'crypto':'other';};
    var labels={url:'URL',domain:'Domain',ip:'IP address',email:'Email',hash:'Hash',cve:'CVE',btc:'Bitcoin address',eth:'Ethereum address'};
    var have={};c.findings.forEach(function(f){var v=String(f.value||'').trim().toLowerCase();if(v)have[v]=1;});
    var added=0,skipped=0,now=stamp();
    for(var i=0;i<list.length;i++){
      var it=list[i],k=it.value.toLowerCase();
      if(have[k]){skipped++;continue;}
      have[k]=1;
      var ftype=mapType(it.type),label=labels[it.type]||it.type;
      var title=it.title||(label+': '+it.value).slice(0,180);
      var desc=it.summary||opts.description||'Imported from Paste & Triage.';
      var source=opts.source||'Paste & Triage';
      var tag=opts.tag||'triage';
      var payload=canon({title:title,description:desc,value:it.value,source:source,type:ftype,confidence:'medium'});
      var h='';try{h=await sha256Hex(payload);}catch(e){}
      var f={id:'entry_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),title:title,description:desc,value:it.value,source:source,url:/^https?:\/\//i.test(it.value)?it.value:'',type:ftype,confidence:'medium',status:'unverified',tags:[tag],relations:[],evidence:h?[{id:'ev_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),kind:'text',title:'Triage import',sha256:h,size:payload.length,capturedAt:now,value:payload}]:[],createdAt:now,addedAt:now};
      c.findings.unshift(f);added++;
    }
    if(c.findings.length>250)c.findings.length=250;
    c.updatedAt=stamp();
    if(added){try{await custodyAdd(c,'finding.add',(opts.source||'Paste & Triage')+' · '+added+' indicator'+(added===1?'':'s'));}catch(e){}}
    save();render();
    try{if(window.odCaseToolsRender&&$('case-tab')&&$('case-tab').classList.contains('active'))window.odCaseToolsRender();}catch(e){}
    notify(added+' indicator'+(added===1?'':'s')+' added to '+caseTitle(c)+(skipped?' · '+skipped+' duplicate'+(skipped===1?'':'s')+' skipped':''),added?'success':'warn');
    return {added:added,skipped:skipped,caseId:c.id,caseTitle:caseTitle(c),created:created};
  };
  function demoFocusTab(){
    try{
      var tab=$('case-tab'),li=document.querySelector('#tab-list li[data-case-tab]');
      if(li&&tab&&!tab.classList.contains('active'))li.click();
    }catch(e){}
  }
  window.huginCaseDemoLoad=async function(){
    var id='case_demo_northwind';
    var existing=state.cases.find(function(x){return x.id===id;});
    if(existing){
      state.selected=id;syncActive(id);render();demoFocusTab();
      try{if(window.odCaseToolsRender)window.odCaseToolsRender();}catch(e){}
      notify('Demo case selected','success');
      return existing;
    }
    if(window.__huginDemoLoading)return null;
    window.__huginDemoLoading=true;
    try{
      var now=Date.now();
      function ago(days,hours){return new Date(now-days*86400000-(hours||0)*3600000).toISOString();}
      var t0=ago(2,3),t1=ago(1,5),t2=ago(0,2),nowIso=stamp();
      var c={id:id,title:'Demo case · Northwind Maritime',status:'open',priority:'high',summary:'Fictional demo investigation for trying Case Management, evidence hashing and the custody chain. All names, domains, IPs and hashes are reserved examples.',owner:'Demo analyst',folder:'Demo',tags:['demo','fictional','maritime'],createdAt:t0,updatedAt:nowIso,notes:[
        {id:'demo_note_1',text:'Scope: fictional demo investigation. Nothing here refers to a real person, company or system.',createdAt:t0,addedAt:t0},
        {id:'demo_note_2',text:'Pivot: check the lookalike portal domain, contact email and staging IP. The demo snapshot can be verified from the Snapshots section.',createdAt:t1,addedAt:t1}
      ],links:[
        {id:'demo_link_1',title:'Northwind Maritime portal (fictional)',url:'https://portal-northwind.example',createdAt:t1,addedAt:t1},
        {id:'demo_link_2',title:'Demo advisory note (fictional)',url:'https://northwind.example/advisory',createdAt:t2,addedAt:t2}
      ],findings:[],custody:[],snapshots:[],timeAttestations:[]};
      var artifact='Northwind Maritime demo artifact';
      var artifactHash=await sha256Hex(artifact);
      var base=[
        {id:'demo_f_domain',title:'Lookalike portal domain',value:'portal-northwind.example',description:'Fictional lookalike domain mimicking the demo maritime portal. Seeded for triage practice.',source:'Demo seed · registry excerpt',url:'https://portal-northwind.example',type:'domain',confidence:'high',status:'verified',tags:['demo','domain','phishing'],createdAt:t1},
        {id:'demo_f_ip',title:'Staging host IP',value:'198.51.100.24',description:'Reserved documentation IP used as a fictional hosting indicator.',source:'Demo seed · passive DNS',url:'',type:'ip',confidence:'medium',status:'unverified',tags:['demo','infrastructure'],createdAt:t1},
        {id:'demo_f_email',title:'Contact email',value:'ops@northwind.example',description:'Fictional contact address seen in the demo portal footer.',source:'Demo seed · portal footer',url:'',type:'email',confidence:'medium',status:'unverified',tags:['demo','contact'],createdAt:t1},
        {id:'demo_f_hash',title:'Demo artifact SHA-256',value:artifactHash,description:'SHA-256 of the fictional demo artifact used to demonstrate evidence verification.',source:'Demo seed · artifact',url:'',type:'hash',confidence:'high',status:'verified',tags:['demo','hash'],createdAt:t1}
      ];
      for(var i=0;i<base.length;i++){
        var f=base[i];f.relations=i>0?[{to:'demo_f_domain',type:'related'}]:[];f.addedAt=f.createdAt;
        var payload=canon({title:f.title,description:f.description,value:f.value,source:f.source,type:f.type,confidence:f.confidence});
        var h=await sha256Hex(payload);
        f.evidence=[{id:'demo_ev_'+f.id,kind:'text',title:'Demo text capture',sha256:h,size:payload.length,capturedAt:f.createdAt,value:payload}];
        c.findings.push(f);
      }
      try{await custodyAdd(c,'case.create',c.title);}catch(e){}
      for(var j=0;j<c.findings.length;j++){
        var ff=c.findings[j];
        try{await custodyAdd(c,'finding.add',(ff.title+' · '+String(ff.evidence[0].sha256||'').slice(0,12)).slice(0,200));}catch(e){}
      }
      var snapAt=stamp();
      var snapData={case:snapshotCase(c),createdAt:snapAt};
      var snapText=canon(snapData);
      var snapHash=await sha256Hex(snapText);
      c.snapshots.push({id:'demo_snap_1',createdAt:snapAt,sha256:snapHash,size:snapText.length,data:snapData});
      try{await custodyAdd(c,'snapshot',snapHash.slice(0,16));}catch(e){}
      c.updatedAt=stamp();
      state.cases.unshift(c);state.selected=c.id;syncActive(c.id);save();render();demoFocusTab();
      try{if(window.odCaseToolsRender)window.odCaseToolsRender();}catch(e){}
      notify('Demo case loaded — fictional data only. Existing cases are kept.','success');
      return c;
    } finally { window.__huginDemoLoading=false; }
  };
  function init(){const cb=$('hc-auto-capture');if(cb)cb.checked=capOn();load();translateStatic();render();const sel=$('languageSelect');if(sel)sel.addEventListener('change',onLangChange);const tab=$('case-tab');if(tab&&window.MutationObserver)new MutationObserver(()=>{if(tab.classList.contains('active'))render();}).observe(tab,{attributes:true,attributeFilter:['class']});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

/* SYS//ONLINE -> OFFLINE on connectivity change */
(function(){
  function odSetNetState(){
    var on = navigator.onLine !== false;
    document.body.classList.toggle('offline', !on);
    document.querySelectorAll('.cy-net-state').forEach(function(el){
      el.textContent = on ? 'ONLINE' : 'OFFLINE';
      el.classList.toggle('is-offline', !on);
    });
  }
  window.addEventListener('online', odSetNetState);
  window.addEventListener('offline', odSetNetState);
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', odSetNetState);
  else odSetNetState();
})();
