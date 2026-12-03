
/* HUGIN Entity Relationship Mapping – self-contained module */
(function(){
  'use strict';
  const STORE='hugin_entity_graph_v1';
  const I18N={
    da:{kicker:'INTELLIGENSGRAF',kickerBanner:'HUGIN // ENHEDSINTELLIGENS',tab:' Forbindelsesgraf',heading:'Kortlægning af enhedsforbindelser',intro:'Saml personer, domæner, IP-adresser, e-mails og organisationer i ét visuelt netværk. Opret forbindelser, og undersøg hvordan enheder hænger sammen.',entities:'Enheder',relations:'Relationer',graphTitle:'Forbindelsesdiagram',graphHint:'Vælg en node for at se detaljer. Diagrammet opdateres automatisk.',search:'Filtrér enheder…',export:'Eksportér JSON',import:'Importér',emptyTitle:'Dit netværk er klar',emptyText:'Opret din første enhed i panelet til højre for at begynde.',person:'Person',domain:'Domæne',org:'Organisation',other:'Andet',addEntity:'＋ Tilføj enhed',entityName:'Navn / værdi',entityType:'Enhedstype',notes:'Noter / kilde',createEntity:'Opret enhed',connectEntities:'↔ Forbind enheder',from:'Fra enhed',relation:'Relation',to:'Til enhed',createRelation:'Opret relation',selectedEntity:'Valgt enhed',delete:'Slet',selectHint:'Klik på en enhed i diagrammet for at se dens oplysninger.',privacy:'Dine data gemmes lokalt i denne browser på denne enhed. Eksportér JSON for at tage undersøgelsen med eller lave en sikkerhedskopi.',none:'Ingen',created:'Enhed oprettet',connected:'Relation oprettet',duplicate:'Enheden findes allerede',needTwo:'Opret mindst to enheder først',chooseDifferent:'Vælg to forskellige enheder',confirmDelete:'Vil du slette denne enhed og dens relationer?',emptyGraph:'Ingen enheder matcher filteret',typePerson:'Person',typeDomain:'Domæne',typeIp:'IP-adresse',typeEmail:'E-mail',typeOrg:'Organisation',typeOther:'Andet',linked:'Forbundne enheder',createdAt:'Oprettet',noNotes:'Ingen noter',noLinks:'Ingen forbindelser',importOk:'Undersøgelsen er importeret',importErr:'Filen kunne ikke importeres. Kontrollér JSON-formatet.',storageFull:'Lokal lagring er fuld eller blokeret. Eksportér din graf.',exportName:'hugin-forbindelsesgraf.json',phName:'fx example.com',phNotes:'Hvor stammer oplysningen fra?',phRelation:'fx ejer, hoster, bruger',deleteMulti:'Slet flere',deleteAll:'Slet alle',delSelTitle:'Slet den valgte enhed',delMultiTitle:'Vælg flere enheder at slette',delAllTitle:'Slet alle enheder og relationer',engSvgTitle:"Indbygget SVG-graf",cypherTitle:"Download Cypher til Neo4j Browser",graphDbBtn:"Graf-DB",graphDbTitle:"Graf-database: Neo4j / Memgraph, Cypher, GraphML",analyzeIpBtn:"Analyser IP",analyzeIpTitle:"Find og analyser IP-adresser i grafen (geo/ISP)",engineAria:"Graf-motor",graphAria:"Interaktivt forbindelsesdiagram",engineCyToast:"Graf-motor: Cytoscape.js",engineSvgToast:"Graf-motor: SVG",layoutLbl:"Layout",cyFallback:"Cytoscape.js kunne ikke indlæses. Skifter til SVG.",deletedOne:"Enhed slettet",nothingToDelete:"Ingen enheder at slette",confirmDeleteAll:"Slet ALLE {n} enheder og {m} relationer? Dette kan ikke fortrydes.",confirmAgainAll:"Bekræft igen: slet hele forbindelsesgrafen?",allDeleted:"Alle enheder slettet",pickOne:"Vælg mindst én enhed",confirmDeleteMulti:"Slet {n} enhed(er) og deres relationer?",deletedCount:"{n} enhed(er) slettet",selectedCount:"{n} valgt",nothingToExport:"Ingen enheder at eksportere",nothingToSend:"Ingen enheder at sende",delMultiHint:"Markér de enheder, der skal slettes. Tilhørende relationer fjernes automatisk.",selectAll:"Vælg alle",deselectAll:"Fravælg alle",deleteSelected:"Slet valgte",cancel:"Annuller",ipTitle:"IP-analyse i grafen",ipIntro:"Scanner enheder for IPv4/IPv6 (type «IP-adresse» eller IP i navn/noter). Offentlige IP’er opslås via samme geo-kilder som Geo-fanen. Resultater kan skrives ind i enhedens noter.",ipApplyBtn:"Skriv til noter",ipToGeoBtn:"Send til Geo-fanen",close:"Luk",ipPanelMissing:"IP-panel mangler",noIpTag:"Ingen IP",noIpHint:"Opret enheder med type «IP-adresse», eller skriv en IP i navn/noter.",scanning:"Scanner",ipRefs:"IP-reference(r)…",privLabel:"Privat",errLabel:"Fejl",pubLabel:"Offentlig",privSummary:"Privat/reserveret — {k} (intet eksternt geo-opslag).",lookupFailed:"Opslag fejlede: ",geoUnavailable:"Geo-modul (gtResolve) ikke tilgængeligt — kun lokal klassifikation: ",sourceLbl:"kilde",cachedLbl:"(cache)",ipDone:"IP-analyse færdig ({n})",noPublicIps:"Ingen offentlige IP’er",notesUpdated:"Noter opdateret ({n})",neoTitle:"Graf-database",neoIntro:"Synkroniser HUGIN-enhedsgrafen med Neo4j eller Memgraph (HTTP/Cypher), eller eksportér standardformater til Gephi/yEd m.fl. Credentials gemmes kun i denne browser.",lblEngine:"Motor",lblUser:"Bruger",lblPass:"Adgangskode",lblDb:"Database (Neo4j 4+ / Memgraph: typisk neo4j eller memgraph)",clearLbl:"Ryd eksisterende :HuginEntity før push",stTesting:"Tester forbindelse…",stConnOk:"Forbindelse OK",stErr:"Fejl: ",nodesLbl:"noder",relLbl:"relationer",stLastSync:"Seneste synk: ",stPushing:"Pusher ",stClearing:"Rydder gamle :HuginEntity …",stPushDone:"Push fuldført: ",stPushed:"Graf pushet til graf-DB",stPushFail:"Push fejlede: ",stPulling:"Henter HuginEntity-noder fra Neo4j…",stNoNodes:"Ingen :HuginEntity-noder fundet",stPullOk:"Pull OK: ",stPulled:"Graf hentet fra graf-DB",stPullFail:"Pull fejlede: ",legendIp:"IP",legendEmail:"E-mail"},
    en:{kicker:'INTELLIGENCE GRAPH',kickerBanner:'HUGIN // ENTITY INTELLIGENCE',tab:' Relationship Graph',heading:'Entity Relationship Mapping',intro:'Bring people, domains, IP addresses, emails and organisations into one visual network. Create links and explore how entities relate.',entities:'Entities',relations:'Relations',graphTitle:'Relationship graph',graphHint:'Select a node to view details. The graph updates automatically.',search:'Filter entities…',export:'Export JSON',import:'Import',emptyTitle:'Your graph is ready',emptyText:'Create your first entity in the panel on the right to begin.',person:'Person',domain:'Domain',org:'Organisation',other:'Other',addEntity:'＋ Add entity',entityName:'Name / value',entityType:'Entity type',notes:'Notes / source',createEntity:'Create entity',connectEntities:'↔ Connect entities',from:'From entity',relation:'Relationship',to:'To entity',createRelation:'Create relationship',selectedEntity:'Selected entity',delete:'Delete',selectHint:'Select a node in the graph to view its details.',privacy:'Your data is stored locally in this browser on this device. Export JSON to carry the investigation with you or create a backup.',none:'None',created:'Entity created',connected:'Relationship created',duplicate:'This entity already exists',needTwo:'Create at least two entities first',chooseDifferent:'Choose two different entities',confirmDelete:'Delete this entity and its relationships?',emptyGraph:'No entities match this filter',typePerson:'Person',typeDomain:'Domain',typeIp:'IP address',typeEmail:'Email',typeOrg:'Organisation',typeOther:'Other',linked:'Connected entities',createdAt:'Created',noNotes:'No notes',noLinks:'No connections',importOk:'Investigation imported',importErr:'Could not import file. Check the JSON format.',storageFull:'Local storage is full or blocked. Export your graph.',exportName:'hugin-relationship-graph.json',phName:'e.g. example.com',phNotes:'Where does this information come from?',phRelation:'e.g. owns, hosts, uses',deleteMulti:'Delete several',deleteAll:'Delete all',delSelTitle:'Delete the selected entity',delMultiTitle:'Select several entities to delete',delAllTitle:'Delete all entities and relationships',engSvgTitle:"Built-in SVG graph",cypherTitle:"Download Cypher for Neo4j Browser",graphDbBtn:"Graph DB",graphDbTitle:"Graph database: Neo4j / Memgraph, Cypher, GraphML",analyzeIpBtn:"Analyze IPs",analyzeIpTitle:"Find and analyze IP addresses in the graph (geo/ISP)",engineAria:"Graph engine",graphAria:"Interactive relationship diagram",engineCyToast:"Graph engine: Cytoscape.js",engineSvgToast:"Graph engine: SVG",layoutLbl:"Layout",cyFallback:"Cytoscape.js could not be loaded. Switching to SVG.",deletedOne:"Entity deleted",nothingToDelete:"No entities to delete",confirmDeleteAll:"Delete ALL {n} entities and {m} relationships? This cannot be undone.",confirmAgainAll:"Confirm again: delete the entire relationship graph?",allDeleted:"All entities deleted",pickOne:"Select at least one entity",confirmDeleteMulti:"Delete {n} entit(ies) and their relationships?",deletedCount:"{n} entit(ies) deleted",selectedCount:"{n} selected",nothingToExport:"No entities to export",nothingToSend:"No entities to send",delMultiHint:"Check the entities to delete. Their relationships are removed automatically.",selectAll:"Select all",deselectAll:"Deselect all",deleteSelected:"Delete selected",cancel:"Cancel",ipTitle:"IP analysis in the graph",ipIntro:"Scans entities for IPv4/IPv6 (type “IP address” or an IP in name/notes). Public IPs are looked up via the same geo sources as the Geo tab. Results can be written into the entity notes.",ipApplyBtn:"Write to notes",ipToGeoBtn:"Send to Geo tab",close:"Close",ipPanelMissing:"IP panel missing",noIpTag:"No IP",noIpHint:"Create entities of type “IP address”, or put an IP in the name/notes.",scanning:"Scanning",ipRefs:"IP reference(s)…",privLabel:"Private",errLabel:"Error",pubLabel:"Public",privSummary:"Private/reserved — {k} (no external geo lookup).",lookupFailed:"Lookup failed: ",geoUnavailable:"Geo module (gtResolve) unavailable — local classification only: ",sourceLbl:"source",cachedLbl:"(cached)",ipDone:"IP analysis done ({n})",noPublicIps:"No public IPs",notesUpdated:"Notes updated ({n})",neoTitle:"Graph database",neoIntro:"Sync the HUGIN entity graph with Neo4j or Memgraph (HTTP/Cypher), or export standard formats for Gephi/yEd etc. Credentials are stored only in this browser.",lblEngine:"Engine",lblUser:"User",lblPass:"Password",lblDb:"Database (Neo4j 4+ / Memgraph: typically neo4j or memgraph)",clearLbl:"Clear existing :HuginEntity before push",stTesting:"Testing connection…",stConnOk:"Connection OK",stErr:"Error: ",nodesLbl:"nodes",relLbl:"relationships",stLastSync:"Last sync: ",stPushing:"Pushing ",stClearing:"Clearing old :HuginEntity …",stPushDone:"Push complete: ",stPushed:"Graph pushed to graph DB",stPushFail:"Push failed: ",stPulling:"Fetching HuginEntity nodes from Neo4j…",stNoNodes:"No :HuginEntity nodes found",stPullOk:"Pull OK: ",stPulled:"Graph pulled from graph DB",stPullFail:"Pull failed: ",legendIp:"IP",legendEmail:"Email"},
    de:{kicker:'INTELLIGENZGRAPH',kickerBanner:'HUGIN // OBJEKTINTELLIGENZ',tab:' Beziehungsgraph',heading:'Zuordnung von Entitätsbeziehungen',intro:'Personen, Domains, IP-Adressen, E-Mails und Organisationen in einem visuellen Netzwerk verbinden.',entities:'Entitäten',relations:'Beziehungen',graphTitle:'Beziehungsdiagramm',graphHint:'Knoten auswählen, um Details anzuzeigen.',search:'Entitäten filtern…',export:'JSON exportieren',import:'Importieren',emptyTitle:'Dein Netzwerk ist bereit',emptyText:'Erstelle rechts deine erste Entität.',person:'Person',domain:'Domain',org:'Organisation',other:'Sonstiges',addEntity:'＋ Entität hinzufügen',entityName:'Name / Wert',entityType:'Entitätstyp',notes:'Notizen / Quelle',createEntity:'Entität erstellen',connectEntities:'↔ Entitäten verbinden',from:'Von Entität',relation:'Beziehung',to:'Zu Entität',createRelation:'Beziehung erstellen',selectedEntity:'Ausgewählte Entität',delete:'Löschen',selectHint:'Knoten auswählen, um Details anzuzeigen.',privacy:'Daten werden lokal in diesem Browser gespeichert. JSON exportieren, um die Untersuchung zu sichern.',none:'Keine',created:'Entität erstellt',connected:'Beziehung erstellt',duplicate:'Entität existiert bereits',needTwo:'Zuerst mindestens zwei Entitäten erstellen',chooseDifferent:'Zwei unterschiedliche Entitäten wählen',confirmDelete:'Entität und Beziehungen löschen?',emptyGraph:'Keine passenden Entitäten',typePerson:'Person',typeDomain:'Domain',typeIp:'IP-Adresse',typeEmail:'E-Mail',typeOrg:'Organisation',typeOther:'Sonstiges',linked:'Verbundene Entitäten',createdAt:'Erstellt',noNotes:'Keine Notizen',noLinks:'Keine Verbindungen',importOk:'Untersuchung importiert',importErr:'Import fehlgeschlagen. JSON prüfen.',storageFull:'Der lokale Speicher ist voll oder blockiert. Exportieren Sie Ihren Graphen.',exportName:'hugin-beziehungsgraph.json',phName:'z. B. example.com',phNotes:'Woher stammt diese Information?',phRelation:'z. B. besitzt, hostet, nutzt',deleteMulti:'Mehrere löschen',deleteAll:'Alle löschen',delSelTitle:'Ausgewählte Entität löschen',delMultiTitle:'Mehrere Entitäten zum Löschen wählen',delAllTitle:'Alle Entitäten und Beziehungen löschen',engSvgTitle:"Eingebauter SVG-Graph",cypherTitle:"Cypher für den Neo4j-Browser herunterladen",graphDbBtn:"Graf-DB",graphDbTitle:"Graf-Datenbank: Neo4j / Memgraph, Cypher, GraphML",analyzeIpBtn:"IPs analysieren",analyzeIpTitle:"IP-Adressen im Graphen finden und analysieren (Geo/ISP)",engineAria:"Graph-Engine",graphAria:"Interaktives Beziehungsdiagramm",engineCyToast:"Graph-Engine: Cytoscape.js",engineSvgToast:"Graph-Engine: SVG",layoutLbl:"Layout",cyFallback:"Cytoscape.js konnte nicht geladen werden. Wechsel zu SVG.",deletedOne:"Entität gelöscht",nothingToDelete:"Keine Entitäten zu löschen",confirmDeleteAll:"ALLE {n} Entitäten und {m} Beziehungen löschen? Dies kann nicht rückgängig gemacht werden.",confirmAgainAll:"Erneut bestätigen: den gesamten Beziehungsgraph löschen?",allDeleted:"Alle Entitäten gelöscht",pickOne:"Mindestens eine Entität wählen",confirmDeleteMulti:"{n} Entität(en) und ihre Beziehungen löschen?",deletedCount:"{n} Entität(en) gelöscht",selectedCount:"{n} ausgewählt",nothingToExport:"Keine Entitäten zu exportieren",nothingToSend:"Keine Entitäten zu senden",delMultiHint:"Markiere die zu löschenden Entitäten. Zugehörige Beziehungen werden automatisch entfernt.",selectAll:"Alle auswählen",deselectAll:"Auswahl aufheben",deleteSelected:"Ausgewählte löschen",cancel:"Abbrechen",ipTitle:"IP-Analyse im Graphen",ipIntro:"Durchsucht Entitäten nach IPv4/IPv6 (Typ „IP-Adresse“ oder IP in Name/Notizen). Öffentliche IPs werden über dieselben Geo-Quellen wie im Geo-Tab nachgeschlagen. Ergebnisse lassen sich in die Entitätsnotizen schreiben.",ipApplyBtn:"In Notizen schreiben",ipToGeoBtn:"Zum Geo-Tab senden",close:"Schließen",ipPanelMissing:"IP-Panel fehlt",noIpTag:"Keine IP",noIpHint:"Erstelle Entitäten vom Typ „IP-Adresse“, oder schreibe eine IP in Name/Notizen.",scanning:"Scanne",ipRefs:"IP-Referenz(en)…",privLabel:"Privat",errLabel:"Fehler",pubLabel:"Öffentlich",privSummary:"Privat/reserviert — {k} (keine externe Geo-Abfrage).",lookupFailed:"Abfrage fehlgeschlagen: ",geoUnavailable:"Geo-Modul (gtResolve) nicht verfügbar — nur lokale Klassifikation: ",sourceLbl:"Quelle",cachedLbl:"(Cache)",ipDone:"IP-Analyse fertig ({n})",noPublicIps:"Keine öffentlichen IPs",notesUpdated:"Notizen aktualisiert ({n})",neoTitle:"Graf-Datenbank",neoIntro:"Synchronisiere den HUGIN-Entitätsgraphen mit Neo4j oder Memgraph (HTTP/Cypher) oder exportiere Standardformate für Gephi/yEd usw. Zugangsdaten werden nur in diesem Browser gespeichert.",lblEngine:"Engine",lblUser:"Benutzer",lblPass:"Passwort",lblDb:"Datenbank (Neo4j 4+ / Memgraph: typischerweise neo4j oder memgraph)",clearLbl:"Bestehende :HuginEntity vor dem Push löschen",stTesting:"Verbindung wird getestet…",stConnOk:"Verbindung OK",stErr:"Fehler: ",nodesLbl:"Knoten",relLbl:"Beziehungen",stLastSync:"Letzte Synchronisierung: ",stPushing:"Pushe ",stClearing:"Alte :HuginEntity werden gelöscht …",stPushDone:"Push abgeschlossen: ",stPushed:"Graph an Graf-DB übertragen",stPushFail:"Push fehlgeschlagen: ",stPulling:"HuginEntity-Knoten werden von Neo4j geladen…",stNoNodes:"Keine :HuginEntity-Knoten gefunden",stPullOk:"Pull OK: ",stPulled:"Graph aus der Graf-DB geladen",stPullFail:"Pull fehlgeschlagen: ",legendIp:"IP",legendEmail:"E-Mail"},
    es:{kicker:'GRAFO DE INTELIGENCIA',kickerBanner:'HUGIN // INTELIGENCIA DE ENTIDADES',tab:' Grafo de relaciones',heading:'Mapeo de relaciones entre entidades',intro:'Reúne personas, dominios, direcciones IP, correos y organizaciones en una red visual.',entities:'Entidades',relations:'Relaciones',graphTitle:'Diagrama de relaciones',graphHint:'Selecciona un nodo para ver sus detalles.',search:'Filtrar entidades…',export:'Exportar JSON',import:'Importar',emptyTitle:'Tu red está lista',emptyText:'Crea tu primera entidad en el panel derecho.',person:'Persona',domain:'Dominio',org:'Organización',other:'Otro',addEntity:'＋ Añadir entidad',entityName:'Nombre / valor',entityType:'Tipo de entidad',notes:'Notas / fuente',createEntity:'Crear entidad',connectEntities:'↔ Conectar entidades',from:'Desde entidad',relation:'Relación',to:'A entidad',createRelation:'Crear relación',selectedEntity:'Entidad seleccionada',delete:'Eliminar',selectHint:'Selecciona un nodo para ver sus detalles.',privacy:'Los datos se guardan localmente en este navegador. Exporta JSON para guardar la investigación.',none:'Ninguno',created:'Entidad creada',connected:'Relación creada',duplicate:'La entidad ya existe',needTwo:'Crea al menos dos entidades primero',chooseDifferent:'Elige dos entidades diferentes',confirmDelete:'¿Eliminar esta entidad y sus relaciones?',emptyGraph:'No hay entidades coincidentes',typePerson:'Persona',typeDomain:'Dominio',typeIp:'Dirección IP',typeEmail:'Correo',typeOrg:'Organización',typeOther:'Otro',linked:'Entidades conectadas',createdAt:'Creado',noNotes:'Sin notas',noLinks:'Sin conexiones',importOk:'Investigación importada',importErr:'No se pudo importar el archivo.',storageFull:'El almacenamiento local está lleno o bloqueado. Exporta tu grafo.',exportName:'hugin-grafo-relaciones.json',phName:'p. ej. example.com',phNotes:'¿De dónde procede esta información?',phRelation:'p. ej. posee, aloja, usa',deleteMulti:'Eliminar varios',deleteAll:'Eliminar todo',delSelTitle:'Eliminar la entidad seleccionada',delMultiTitle:'Selecciona varias entidades para eliminar',delAllTitle:'Eliminar todas las entidades y relaciones',engSvgTitle:"Grafo SVG integrado",cypherTitle:"Descargar Cypher para Neo4j Browser",graphDbBtn:"BD de grafos",graphDbTitle:"Base de datos de grafos: Neo4j / Memgraph, Cypher, GraphML",analyzeIpBtn:"Analizar IPs",analyzeIpTitle:"Buscar y analizar direcciones IP en el grafo (geo/ISP)",engineAria:"Motor del grafo",graphAria:"Diagrama de relaciones interactivo",engineCyToast:"Motor del grafo: Cytoscape.js",engineSvgToast:"Motor del grafo: SVG",layoutLbl:"Diseño",cyFallback:"No se pudo cargar Cytoscape.js. Cambiando a SVG.",deletedOne:"Entidad eliminada",nothingToDelete:"No hay entidades que eliminar",confirmDeleteAll:"¿Eliminar TODAS las {n} entidades y {m} relaciones? Esto no se puede deshacer.",confirmAgainAll:"Confirma de nuevo: ¿eliminar todo el grafo de relaciones?",allDeleted:"Todas las entidades eliminadas",pickOne:"Selecciona al menos una entidad",confirmDeleteMulti:"¿Eliminar {n} entidad(es) y sus relaciones?",deletedCount:"{n} entidad(es) eliminadas",selectedCount:"{n} seleccionados",nothingToExport:"No hay entidades que exportar",nothingToSend:"No hay entidades que enviar",delMultiHint:"Marca las entidades a eliminar. Sus relaciones se eliminan automáticamente.",selectAll:"Seleccionar todo",deselectAll:"Deseleccionar todo",deleteSelected:"Eliminar seleccionadas",cancel:"Cancelar",ipTitle:"Análisis de IP en el grafo",ipIntro:"Escanea entidades en busca de IPv4/IPv6 (tipo «dirección IP» o una IP en nombre/notas). Las IPs públicas se consultan con las mismas fuentes de geo que la pestaña Geo. Los resultados pueden escribirse en las notas de la entidad.",ipApplyBtn:"Escribir en notas",ipToGeoBtn:"Enviar a la pestaña Geo",close:"Cerrar",ipPanelMissing:"Falta el panel de IP",noIpTag:"Sin IP",noIpHint:"Crea entidades de tipo «dirección IP» o escribe una IP en nombre/notas.",scanning:"Escaneando",ipRefs:"referencia(s) de IP…",privLabel:"Privada",errLabel:"Error",pubLabel:"Pública",privSummary:"Privada/reservada — {k} (sin consulta geo externa).",lookupFailed:"Error en la consulta: ",geoUnavailable:"Módulo geo (gtResolve) no disponible — solo clasificación local: ",sourceLbl:"fuente",cachedLbl:"(caché)",ipDone:"Análisis de IP completado ({n})",noPublicIps:"No hay IPs públicas",notesUpdated:"Notas actualizadas ({n})",neoTitle:"Base de datos de grafos",neoIntro:"Sincroniza el grafo de entidades de HUGIN con Neo4j o Memgraph (HTTP/Cypher), o exporta formatos estándar para Gephi/yEd, etc. Las credenciales se guardan solo en este navegador.",lblEngine:"Motor",lblUser:"Usuario",lblPass:"Contraseña",lblDb:"Base de datos (Neo4j 4+ / Memgraph: normalmente neo4j o memgraph)",clearLbl:"Borrar :HuginEntity existentes antes de subir",stTesting:"Probando conexión…",stConnOk:"Conexión OK",stErr:"Error: ",nodesLbl:"nodos",relLbl:"relaciones",stLastSync:"Última sincronización: ",stPushing:"Subiendo ",stClearing:"Borrando :HuginEntity antiguas …",stPushDone:"Subida completada: ",stPushed:"Grafo enviado a la base de datos",stPushFail:"Error al subir: ",stPulling:"Obteniendo nodos HuginEntity de Neo4j…",stNoNodes:"No se encontraron nodos :HuginEntity",stPullOk:"Pull OK: ",stPulled:"Grafo obtenido de la base de datos",stPullFail:"Error al obtener: ",legendIp:"IP",legendEmail:"Correo"},
    zh:{kicker:'情报图谱',kickerBanner:'HUGIN // 实体情报',tab:' 关系图谱',heading:'实体关系映射',intro:'将人物、域名、IP 地址、电子邮件和组织汇集到一个可视化网络中。',entities:'实体',relations:'关系',graphTitle:'关系图',graphHint:'选择节点以查看详细信息。',search:'筛选实体…',export:'导出 JSON',import:'导入',emptyTitle:'网络已就绪',emptyText:'请在右侧面板创建第一个实体。',person:'人物',domain:'域名',org:'组织',other:'其他',addEntity:'＋ 添加实体',entityName:'名称 / 值',entityType:'实体类型',notes:'备注 / 来源',createEntity:'创建实体',connectEntities:'↔ 连接实体',from:'起始实体',relation:'关系',to:'目标实体',createRelation:'创建关系',selectedEntity:'已选实体',delete:'删除',selectHint:'选择图中的节点以查看详情。',privacy:'数据保存在此设备的浏览器本地。导出 JSON 可备份调查。',none:'无',created:'实体已创建',connected:'关系已创建',duplicate:'实体已存在',needTwo:'请先创建至少两个实体',chooseDifferent:'请选择两个不同的实体',confirmDelete:'删除此实体及其关系？',emptyGraph:'没有匹配的实体',typePerson:'人物',typeDomain:'域名',typeIp:'IP 地址',typeEmail:'电子邮件',typeOrg:'组织',typeOther:'其他',linked:'关联实体',createdAt:'创建时间',noNotes:'无备注',noLinks:'无关联',importOk:'调查已导入',importErr:'无法导入文件，请检查 JSON 格式。',storageFull:'本地存储已满或被阻止。请导出你的图谱。',exportName:'hugin-relationship-graph.json',phName:'例如 example.com',phNotes:'这些信息从何而来？',phRelation:'例如 拥有、托管、使用',deleteMulti:'删除多个',deleteAll:'全部删除',delSelTitle:'删除所选实体',delMultiTitle:'选择多个要删除的实体',delAllTitle:'删除所有实体及关系',engSvgTitle:"内置 SVG 图",cypherTitle:"下载 Cypher 到 Neo4j Browser",graphDbBtn:"图数据库",graphDbTitle:"图数据库：Neo4j / Memgraph、Cypher、GraphML",analyzeIpBtn:"分析 IP",analyzeIpTitle:"查找并分析图中的 IP 地址（geo/ISP）",engineAria:"图形引擎",graphAria:"交互式关系图",engineCyToast:"图形引擎：Cytoscape.js",engineSvgToast:"图形引擎：SVG",layoutLbl:"布局",cyFallback:"无法加载 Cytoscape.js，切换到 SVG。",deletedOne:"实体已删除",nothingToDelete:"没有可删除的实体",confirmDeleteAll:"删除全部 {n} 个实体和 {m} 条关系？此操作无法撤销。",confirmAgainAll:"请再次确认：删除整个关系图谱？",allDeleted:"所有实体已删除",pickOne:"请至少选择一个实体",confirmDeleteMulti:"删除 {n} 个实体及其关系？",deletedCount:"已删除 {n} 个实体",selectedCount:"已选 {n} 个",nothingToExport:"没有可导出的实体",nothingToSend:"没有可发送的实体",delMultiHint:"勾选要删除的实体，相关关系将自动移除。",selectAll:"全选",deselectAll:"取消全选",deleteSelected:"删除所选",cancel:"取消",ipTitle:"图中的 IP 分析",ipIntro:"扫描实体中的 IPv4/IPv6（类型为“IP 地址”，或名称/备注中包含 IP）。公网 IP 使用与 Geo 标签页相同的地理源查询。结果可写入实体备注。",ipApplyBtn:"写入备注",ipToGeoBtn:"发送到 Geo 标签页",close:"关闭",ipPanelMissing:"IP 面板缺失",noIpTag:"无 IP",noIpHint:"创建类型为“IP 地址”的实体，或在名称/备注中填写 IP。",scanning:"正在扫描",ipRefs:"个 IP 引用…",privLabel:"私有",errLabel:"错误",pubLabel:"公网",privSummary:"私有/保留 — {k}（不进行外部地理查询）。",lookupFailed:"查询失败：",geoUnavailable:"Geo 模块（gtResolve）不可用 — 仅本地分类：",sourceLbl:"来源",cachedLbl:"（缓存）",ipDone:"IP 分析完成（{n}）",noPublicIps:"没有公网 IP",notesUpdated:"备注已更新（{n}）",neoTitle:"图数据库",neoIntro:"将 HUGIN 实体图谱与 Neo4j 或 Memgraph（HTTP/Cypher）同步，或导出为 Gephi/yEd 等标准格式。凭据仅保存在此浏览器中。",lblEngine:"引擎",lblUser:"用户",lblPass:"密码",lblDb:"数据库（Neo4j 4+ / Memgraph：通常为 neo4j 或 memgraph）",clearLbl:"推送前清除已有的 :HuginEntity",stTesting:"正在测试连接…",stConnOk:"连接正常",stErr:"错误：",nodesLbl:"节点",relLbl:"关系",stLastSync:"上次同步：",stPushing:"正在推送 ",stClearing:"正在清除旧的 :HuginEntity …",stPushDone:"推送完成：",stPushed:"图谱已推送到图数据库",stPushFail:"推送失败：",stPulling:"正在从 Neo4j 获取 HuginEntity 节点…",stNoNodes:"未找到 :HuginEntity 节点",stPullOk:"拉取成功：",stPulled:"图谱已从图数据库拉取",stPullFail:"拉取失败：",legendIp:"IP",legendEmail:"电子邮件"},
    ru:{kicker:'ГРАФ СВЕДЕНИЙ',kickerBanner:'HUGIN // СВЕДЕНИЯ ОБ ОБЪЕКТАХ',tab:' Граф связей',heading:'Картирование связей между сущностями',intro:'Объединяйте людей, домены, IP-адреса, электронную почту и организации в единую визуальную сеть.',entities:'Объекты',relations:'Связи',graphTitle:'Граф связей',graphHint:'Выберите узел, чтобы увидеть подробности.',search:'Фильтр объектов…',export:'Экспорт JSON',import:'Импорт',emptyTitle:'Граф готов',emptyText:'Создайте первый объект на панели справа.',person:'Человек',domain:'Домен',org:'Организация',other:'Другое',addEntity:'＋ Добавить объект',entityName:'Имя / значение',entityType:'Тип объекта',notes:'Заметки / источник',createEntity:'Создать объект',connectEntities:'↔ Связать объекты',from:'От объекта',relation:'Связь',to:'К объекту',createRelation:'Создать связь',selectedEntity:'Выбранный объект',delete:'Удалить',selectHint:'Выберите узел на графе для просмотра сведений.',privacy:'Данные хранятся локально в браузере. Экспортируйте JSON для резервной копии.',none:'Нет',created:'Объект создан',connected:'Связь создана',duplicate:'Объект уже существует',needTwo:'Сначала создайте минимум два объекта',chooseDifferent:'Выберите два разных объекта',confirmDelete:'Удалить объект и его связи?',emptyGraph:'Нет подходящих объектов',typePerson:'Человек',typeDomain:'Домен',typeIp:'IP-адрес',typeEmail:'Электронная почта',typeOrg:'Организация',typeOther:'Другое',linked:'Связанные объекты',createdAt:'Создано',noNotes:'Нет заметок',noLinks:'Нет связей',importOk:'Расследование импортировано',importErr:'Не удалось импортировать JSON.',storageFull:'Локальное хранилище переполнено или заблокировано. Экспортируйте граф.',exportName:'hugin-relationship-graph.json',phName:'напр. example.com',phNotes:'Откуда эта информация?',phRelation:'напр. владеет, хостит, использует',deleteMulti:'Удалить несколько',deleteAll:'Удалить все',delSelTitle:'Удалить выбранный объект',delMultiTitle:'Выберите несколько объектов для удаления',delAllTitle:'Удалить все объекты и связи',engSvgTitle:"Встроенный SVG-граф",cypherTitle:"Скачать Cypher для Neo4j Browser",graphDbBtn:"Граф-БД",graphDbTitle:"База данных графа: Neo4j / Memgraph, Cypher, GraphML",analyzeIpBtn:"Анализ IP",analyzeIpTitle:"Найти и проанализировать IP-адреса в графе (geo/ISP)",engineAria:"Движок графа",graphAria:"Интерактивный граф связей",engineCyToast:"Движок графа: Cytoscape.js",engineSvgToast:"Движок графа: SVG",layoutLbl:"Макет",cyFallback:"Не удалось загрузить Cytoscape.js. Переключение на SVG.",deletedOne:"Объект удалён",nothingToDelete:"Нет объектов для удаления",confirmDeleteAll:"Удалить ВСЕ объекты ({n}) и связи ({m})? Отменить будет нельзя.",confirmAgainAll:"Подтвердите ещё раз: удалить весь граф связей?",allDeleted:"Все объекты удалены",pickOne:"Выберите хотя бы один объект",confirmDeleteMulti:"Удалить объекты ({n}) и их связи?",deletedCount:"Удалено объектов: {n}",selectedCount:"Выбрано: {n}",nothingToExport:"Нет объектов для экспорта",nothingToSend:"Нет объектов для отправки",delMultiHint:"Отметьте объекты для удаления. Их связи будут удалены автоматически.",selectAll:"Выбрать все",deselectAll:"Снять выбор",deleteSelected:"Удалить выбранные",cancel:"Отмена",ipTitle:"Анализ IP в графе",ipIntro:"Сканирует объекты на IPv4/IPv6 (тип «IP-адрес» или IP в имени/заметках). Публичные IP ищутся через те же гео-источники, что и во вкладке Geo. Результаты можно записать в заметки объекта.",ipApplyBtn:"Записать в заметки",ipToGeoBtn:"Отправить на вкладку Geo",close:"Закрыть",ipPanelMissing:"IP-панель отсутствует",noIpTag:"Нет IP",noIpHint:"Создайте объекты типа «IP-адрес» или укажите IP в имени/заметках.",scanning:"Сканирование",ipRefs:"ссылок на IP…",privLabel:"Приватный",errLabel:"Ошибка",pubLabel:"Публичный",privSummary:"Приватный/зарезервированный — {k} (без внешнего гео-запроса).",lookupFailed:"Ошибка запроса: ",geoUnavailable:"Гео-модуль (gtResolve) недоступен — только локальная классификация: ",sourceLbl:"источник",cachedLbl:"(кэш)",ipDone:"Анализ IP завершён ({n})",noPublicIps:"Нет публичных IP",notesUpdated:"Заметки обновлены ({n})",neoTitle:"База данных графа",neoIntro:"Синхронизируйте граф объектов HUGIN с Neo4j или Memgraph (HTTP/Cypher) или экспортируйте стандартные форматы для Gephi/yEd и др. Учётные данные хранятся только в этом браузере.",lblEngine:"Движок",lblUser:"Пользователь",lblPass:"Пароль",lblDb:"База данных (Neo4j 4+ / Memgraph: обычно neo4j или memgraph)",clearLbl:"Очистить существующие :HuginEntity перед отправкой",stTesting:"Проверка соединения…",stConnOk:"Соединение установлено",stErr:"Ошибка: ",nodesLbl:"узлов",relLbl:"связей",stLastSync:"Последняя синхронизация: ",stPushing:"Отправка ",stClearing:"Очистка старых :HuginEntity …",stPushDone:"Отправка завершена: ",stPushed:"Граф отправлен в базу",stPushFail:"Ошибка отправки: ",stPulling:"Получение узлов HuginEntity из Neo4j…",stNoNodes:"Узлы :HuginEntity не найдены",stPullOk:"Получение выполнено: ",stPulled:"Граф получен из базы",stPullFail:"Ошибка получения: ",legendIp:"IP",legendEmail:"Эл. почта"},
  };
  const state={nodes:[],edges:[],selected:null};
  const $=id=>document.getElementById(id);
  const lang=()=>{const el=$('languageSelect');const v=el?String(el.value||'da').slice(0,2):'da';return I18N[v]?v:'da'};
  const tr=k=>I18N[lang()][k]||I18N.da[k]||k;
  function load(){try{const d=JSON.parse(localStorage.getItem(STORE)||'{}');if(Array.isArray(d.nodes)&&Array.isArray(d.edges)){state.nodes=d.nodes.filter(n=>n&&n.id&&n.name);state.edges=d.edges.filter(e=>e&&state.nodes.some(n=>n.id===e.from)&&state.nodes.some(n=>n.id===e.to));}}catch(e){state.nodes=[];state.edges=[];}}
  function save(){try{localStorage.setItem(STORE,JSON.stringify({version:1,nodes:state.nodes,edges:state.edges,updatedAt:new Date().toISOString()}));}catch(e){if(window.odToast)odToast(tr('storageFull'),'warn');}}
  var esc = window.odEsc || function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  function typeName(t){return tr(({person:'typePerson',domain:'typeDomain',ip:'typeIp',email:'typeEmail',org:'typeOrg',other:'typeOther'})[t]||'typeOther');}
  function updateSelects(){['er-from','er-to'].forEach(id=>{const el=$(id);if(!el)return;const old=el.value;el.innerHTML='';state.nodes.forEach(n=>{const o=document.createElement('option');o.value=n.id;o.textContent=n.name;el.appendChild(o);});if(state.nodes.some(n=>n.id===old))el.value=old;});const disabled=state.nodes.length<2;const form=$('er-edge-form');if(form)form.querySelector('button').disabled=disabled;}
  function details(){const box=$('er-details'),del=$('er-delete-node');if(!box)return;const n=state.nodes.find(x=>x.id===state.selected);if(!n){box.innerHTML='<p class="muted">'+esc(tr('selectHint'))+'</p>';if(del)del.disabled=true;return;}if(del)del.disabled=false;const links=state.edges.filter(e=>e.from===n.id||e.to===n.id).map(e=>{const other=state.nodes.find(x=>x.id===(e.from===n.id?e.to:e.from));return other?{other,label:e.label}:null;}).filter(Boolean);const typeOpts=['person','domain','ip','email','org','other'];const typeSel='<select id="er-detail-type" style="width:100%;margin-top:4px;border-color:'+erTypeColor(n.type)+';box-shadow:0 0 0 1px '+erTypeColor(n.type)+'">'+typeOpts.map(function(t){return '<option value="'+t+'"'+(t===n.type?' selected':'')+'>'+esc(typeName(t))+'</option>'}).join('')+'</select>';box.innerHTML='<div class="er-detail-row"><small>'+esc(tr('entityType'))+'</small>'+typeSel+'</div><div class="er-detail-row"><small>'+esc(tr('entityName'))+'</small><strong>'+esc(n.name)+'</strong></div><div class="er-detail-row"><small>'+esc(tr('notes'))+'</small><p>'+esc(n.notes||tr('noNotes'))+'</p></div><div class="er-detail-row"><small>'+esc(tr('createdAt'))+'</small><p>'+esc(new Date(n.createdAt||Date.now()).toLocaleString())+'</p></div><div class="er-detail-row"><small>'+esc(tr('linked'))+'</small><div class="er-linked">'+(links.length?links.map(x=>'<button type="button" data-er-jump="'+esc(x.other.id)+'">↔ '+esc(x.label)+' · '+esc(x.other.name)+'</button>').join(''):'<p>'+esc(tr('noLinks'))+'</p>')+'</div></div>';
    box.querySelectorAll('[data-er-jump]').forEach(b=>b.addEventListener('click',()=>{state.selected=b.getAttribute('data-er-jump');render();}));var ts=box.querySelector('#er-detail-type');if(ts)ts.addEventListener('change',function(){var node=state.nodes.find(function(x){return x.id===state.selected});if(!node)return;node.type=ts.value;save();render();if(window.odToast)odToast(typeName(node.type),'success');});}
  function renderSvg(){const graph=$('er-graph');if(!graph)return;const filter=String($('er-search')?.value||'').trim().toLowerCase();const nodes=state.nodes.filter(n=>!filter||(n.name+' '+n.type+' '+(n.notes||'')).toLowerCase().includes(filter));$('er-node-count').textContent=state.nodes.length;$('er-edge-count').textContent=state.edges.length;updateSelects();details();if(!nodes.length){graph.innerHTML='<div class="er-empty"><div class="er-empty-icon">◎</div><strong>'+esc(state.nodes.length?tr('emptyGraph'):tr('emptyTitle'))+'</strong><span>'+esc(state.nodes.length?'':tr('emptyText'))+'</span></div>';return;}
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 900 560');svg.setAttribute('role','img');svg.setAttribute('aria-label',tr('graphTitle'));const cx=450,cy=270,rx=Math.min(330,130+nodes.length*15),ry=Math.min(205,95+nodes.length*9),pos={};nodes.forEach((n,i)=>{const a=-Math.PI/2+(2*Math.PI*i/nodes.length);pos[n.id]={x:cx+Math.cos(a)*rx,y:cy+Math.sin(a)*ry};});
    state.edges.filter(e=>pos[e.from]&&pos[e.to]).forEach(e=>{const a=pos[e.from],b=pos[e.to],line=document.createElementNS(ns,'line');line.setAttribute('x1',a.x);line.setAttribute('y1',a.y);line.setAttribute('x2',b.x);line.setAttribute('y2',b.y);line.setAttribute('class','er-edge-line');svg.appendChild(line);const tx=document.createElementNS(ns,'text');tx.setAttribute('x',(a.x+b.x)/2);tx.setAttribute('y',(a.y+b.y)/2-7);tx.setAttribute('class','er-edge-label');tx.setAttribute('text-anchor','middle');tx.textContent=e.label;svg.appendChild(tx);});
    nodes.forEach(n=>{const p=pos[n.id],g=document.createElementNS(ns,'g');g.setAttribute('class','er-node'+(state.selected===n.id?' selected':''));g.setAttribute('transform','translate('+p.x+' '+p.y+')');g.setAttribute('tabindex','0');g.setAttribute('role','button');g.setAttribute('aria-label',n.name+' '+typeName(n.type));const c=document.createElementNS(ns,'circle');c.setAttribute('r','25');var _tc={person:'#a78bfa',domain:'#22d3ee',ip:'#4ade80',email:'#fbbf24',org:'#f472b6',other:'#94a3b8'};c.setAttribute('class','er-type-'+(n.type||'other'));c.setAttribute('fill',_tc[n.type]||_tc.other);g.appendChild(c);const t=document.createElementNS(ns,'text');t.setAttribute('y','43');t.textContent=n.name.length>25?n.name.slice(0,23)+'…':n.name;g.appendChild(t);const sub=document.createElementNS(ns,'text');sub.setAttribute('y','-34');sub.setAttribute('class','er-node-type');sub.textContent=typeName(n.type);g.appendChild(sub);g.addEventListener('click',()=>{state.selected=n.id;render();});g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();state.selected=n.id;render();}});svg.appendChild(g);});graph.innerHTML='';graph.appendChild(svg);}

  /* ===== v9.231 dual engine: SVG + Cytoscape (v9.262: fcose + degree + animations) ===== */
  var erEngine=(function(){try{return localStorage.getItem('hugin_er_engine')||'svg'}catch(e){return'svg'}})();
  var erLayoutName=(function(){try{return localStorage.getItem('hugin_er_layout')||'auto'}catch(e){return'auto'}})();
  var cyInst=null;
  function erSyncEngineButtons(){var s=$('er-eng-svg'),c=$('er-eng-cy');if(s)s.classList.toggle('er-eng-active',erEngine==='svg');if(c)c.classList.toggle('er-eng-active',erEngine==='cy')}
  function destroyCy(){try{if(cyInst)cyInst.destroy()}catch(e){}cyInst=null;var g=$('er-graph');if(g)g.classList.remove('er-cy-on')}
  var ER_TYPE_COLOR={person:'#a78bfa',domain:'#22d3ee',ip:'#4ade80',email:'#fbbf24',org:'#f472b6',other:'#94a3b8'};
  function erTypeColor(t){return ER_TYPE_COLOR[t]||ER_TYPE_COLOR.other;}
  function erResolveLayoutName(){
    if(erLayoutName&&erLayoutName!=='auto')return erLayoutName;
    try{if(typeof cytoscape!=='undefined'&&cytoscape('layout','fcose'))return'fcose'}catch(e){}
    return'cose';
  }
  function erLayoutOpts(animate){
    var name=erResolveLayoutName();
    var base={name:name,animate:!!animate,animationDuration:animate?420:0,fit:true,padding:48};
    if(name==='fcose'){
      base.quality='default';
      base.randomize=!animate;
      base.nodeRepulsion=function(){return 4500};
      base.idealEdgeLength=function(){return 78};
      base.edgeElasticity=function(){return 0.45};
      base.numIter=1800;
      base.packComponents=true;
    }else if(name==='circle'){
      base.avoidOverlap=true;
      base.spacingFactor=1.15;
    }else{
      base.nodeRepulsion=4500;
      base.idealEdgeLength=70;
      base.edgeElasticity=100;
      base.nestingFactor=1.2;
      base.gravity=0.25;
      base.numIter=1200;
      base.initialTemp=1000;
      base.coolingFactor=0.95;
      base.minTemp=1.0;
    }
    return base;
  }
  function huginCyStyle(){
    var C = ER_TYPE_COLOR;
    return [
      {selector:'node', style:{
        'label':'data(label)',
        'text-valign':'bottom',
        'text-halign':'center',
        'text-margin-y':10,
        'font-size':12,
        'font-weight':700,
        'color':'#f8fafc',
        'text-outline-width':3,
        'text-outline-color':'#020617',
        'background-color':'data(color)',
        'background-opacity':1,
        'background-fill':'solid',
        'width':'mapData(degree, 0, 12, 36, 64)',
        'height':'mapData(degree, 0, 12, 36, 64)',
        'border-width':5,
        'border-color':'data(color)',
        'border-opacity':1,
        'underlay-color':'data(color)',
        'underlay-padding':6,
        'underlay-opacity':0.35,
        'underlay-shape':'ellipse',
        'min-zoomed-font-size':7,
        'z-index':10
      }},
      {selector:'node[type="person"]', style:{'background-color':C.person,'border-color':C.person,'underlay-color':C.person}},
      {selector:'node[type="domain"]', style:{'background-color':C.domain,'border-color':C.domain,'underlay-color':C.domain}},
      {selector:'node[type="ip"]', style:{'background-color':C.ip,'border-color':C.ip,'underlay-color':C.ip}},
      {selector:'node[type="email"]', style:{'background-color':C.email,'border-color':C.email,'underlay-color':C.email}},
      {selector:'node[type="org"]', style:{'background-color':C.org,'border-color':C.org,'underlay-color':C.org}},
      {selector:'node[type="other"]', style:{'background-color':C.other,'border-color':C.other,'underlay-color':C.other}},
      {selector:'node:selected', style:{
        'border-color':'#fbbf24',
        'border-width':7,
        'underlay-color':'#fbbf24',
        'underlay-opacity':0.45,
        'z-index':999
      }},
      {selector:'edge', style:{
        'label':'data(label)',
        'font-size':10,
        'color':'#cbd5e1',
        'text-outline-width':2,
        'text-outline-color':'#020617',
        'curve-style':'bezier',
        'control-point-step-size':40,
        'target-arrow-shape':'triangle',
        'target-arrow-color':'#64748b',
        'line-color':'#64748b',
        'width':2,
        'text-rotation':'autorotate',
        'text-margin-y':-6,
        'min-zoomed-font-size':7
      }},
      {selector:'.dim', style:{'opacity':0.18}},
      {selector:'.hi', style:{'opacity':1,'z-index':998}},
      {selector:'node.hi', style:{'border-color':'#fbbf24','border-width':7}},
      {selector:'edge.hi', style:{'line-color':'#22d3ee','target-arrow-color':'#22d3ee','width':3}}
    ];
  }
  function highlightCy(id){if(!cyInst)return;cyInst.elements().addClass('dim').removeClass('hi');erApplyDegrees(cyInst);if(!id){cyInst.elements().removeClass('dim');return;}var n=cyInst.getElementById(id);if(!n||n.empty())return;n.closedNeighborhood().removeClass('dim').addClass('hi');n.addClass('hi');n.closedNeighborhood('node').forEach(function(node){var col=erTypeColor(node.data('type'));node.style({'background-color':col,'border-color':'#fbbf24','border-width':6});});}
  function erApplyDegrees(cy){if(!cy)return;cy.batch(function(){cy.nodes().forEach(function(n){var tp=String(n.data('type')||'other').toLowerCase();if(!ER_TYPE_COLOR[tp])tp='other';var col=erTypeColor(tp);n.data({degree:n.degree(),type:tp,color:col});try{n.removeStyle()}catch(e){}n.style({'background-color':col,'border-color':col,'underlay-color':col,'background-opacity':1,'border-opacity':1,'underlay-opacity':0.35,'border-width':5});});});}
  function erPulseNode(id){
    if(!cyInst||!id)return;
    var n=cyInst.getElementById(id);
    if(!n||n.empty())return;
    try{
      var col=erTypeColor(n.data('type'));
      n.style({'background-color':col,'border-color':'#ffffff','border-width':8});
      setTimeout(function(){erApplyDegrees(cyInst);highlightCy(state.selected||null)},400);
    }catch(e){try{erApplyDegrees(cyInst)}catch(e2){}}
  }
  function renderCy(){
    var graph=$('er-graph');if(!graph)return;
    var filter=String($('er-search')&&$('er-search').value||'').trim().toLowerCase();
    var nodes=state.nodes.filter(function(n){return !filter||(n.name+' '+n.type+' '+(n.notes||'')).toLowerCase().indexOf(filter)!==-1});
    var idSet={};nodes.forEach(function(n){idSet[n.id]=1});
    var edges=state.edges.filter(function(e){return idSet[e.from]&&idSet[e.to]});
    $('er-node-count').textContent=state.nodes.length;$('er-edge-count').textContent=state.edges.length;updateSelects();details();
    if(typeof cytoscape==='undefined'){destroyCy();graph.innerHTML='<div class="cy-fallback">Cytoscape.js kunne ikke indlæses. Skifter til SVG.</div>';erEngine='svg';try{localStorage.setItem('hugin_er_engine','svg')}catch(e){}erSyncEngineButtons();setTimeout(function(){renderSvg()},300);return}
    if(!nodes.length){destroyCy();graph.innerHTML='<div class="er-empty"><div class="er-empty-icon">◎</div><strong>'+esc(state.nodes.length?tr('emptyGraph'):tr('emptyTitle'))+'</strong><span>'+esc(state.nodes.length?'':tr('emptyText'))+'</span></div>';return}
    var elements=nodes.map(function(n){var tp=n.type||'other';return{data:{id:n.id,label:n.name,type:tp,color:erTypeColor(tp),notes:n.notes||'',degree:0}}}).concat(edges.map(function(e){return{data:{id:e.id,source:e.from,target:e.to,label:e.label||''}}}));
    graph.classList.add('er-cy-on');
    // Altid genopbyg Cytoscape-instans så typefarver ikke kan "sætte sig fast" fra gamle bypass/styles
    var hadCy = !!cyInst;
    destroyCy();
    graph.innerHTML='';
    graph.classList.add('er-cy-on');
    cyInst=cytoscape({
      container:graph,
      elements:elements,
      style:huginCyStyle(),
      layout:{name:'preset'},
      wheelSensitivity:0.22,
      minZoom:0.12,
      maxZoom:4,
      boxSelectionEnabled:true,
      pixelRatio:'auto'
    });
    erApplyDegrees(cyInst);
    cyInst.layout(erLayoutOpts(hadCy)).one('layoutstop',function(){
      erApplyDegrees(cyInst);
      highlightCy(state.selected||null);
    }).run();
    cyInst.on('tap','node',function(evt){state.selected=evt.target.id();details();highlightCy(state.selected)});
    cyInst.on('tap',function(evt){if(evt.target===cyInst){state.selected=null;details();highlightCy(null)}});
    cyInst.on('dbltap','node',function(evt){
      try{
        cyInst.animate({fit:{eles:evt.target.closedNeighborhood(),padding:56},duration:360,easing:'ease-out'});
      }catch(e){}
    });
    // Sikkerhedsnet: farver igen efter kort delay (efter layout/animation)
    setTimeout(function(){ if(cyInst){ erApplyDegrees(cyInst); highlightCy(state.selected||null);} }, 500);
  }
  function render(){erSyncEngineButtons();if(erEngine==='cy'){try{renderCy()}catch(e){console.warn(e);erEngine='svg';try{localStorage.setItem('hugin_er_engine','svg')}catch(e2){}destroyCy();renderSvg()}}else{destroyCy();renderSvg()}}
  window.huginERSetEngine=function(mode){erEngine=mode==='cy'?'cy':'svg';try{localStorage.setItem('hugin_er_engine',erEngine)}catch(e){}destroyCy();render();if(window.odToast)odToast(erEngine==='cy'?'Graf-motor: Cytoscape.js':'Graf-motor: SVG','success')};
  window.huginERSetLayout=function(name){
    var allowed={auto:1,fcose:1,cose:1,circle:1};
    erLayoutName=allowed[name]?name:'auto';
    try{localStorage.setItem('hugin_er_layout',erLayoutName)}catch(e){}
    if(cyInst&&erEngine==='cy'){erApplyDegrees(cyInst);cyInst.layout(erLayoutOpts(true)).run()}
    if(window.odToast)odToast('Layout: '+erResolveLayoutName(),'success');
  };
  window.huginERRender=render;

  /* ===== IP analysis in graph (v9.267) ===== */
  var erIPLastResults=[];
  function erIsIPv4(s){
    var m=String(s||'').trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if(!m)return false;
    for(var i=1;i<=4;i++){var n=+m[i];if(n>255)return false;}
    return true;
  }
  function erIsIPv6(s){
    var t=String(s||'').trim();
    if(t.indexOf(':')===-1)return false;
    // rough but practical
    return /^[0-9a-fA-F:]+$/.test(t) && t.split(':').length>=3;
  }
  function erIsIP(s){return erIsIPv4(s)||erIsIPv6(s)}
  function erExtractIPs(text){
    var out=[], seen={};
    String(text||'').replace(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g,function(m){
      if(erIsIPv4(m)&&!seen[m]){seen[m]=1;out.push(m)}
      return m;
    });
    String(text||'').replace(/\b(?:[0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}\b/g,function(m){
      if(erIsIPv6(m)&&!seen[m]){seen[m]=1;out.push(m)}
      return m;
    });
    return out;
  }
  function erIPPrivateInfo(ip){
    if(erIsIPv4(ip)){
      var p=ip.split('.').map(Number);
      if(p[0]===10) return {priv:true,kind:'RFC1918 10.0.0.0/8'};
      if(p[0]===172&&p[1]>=16&&p[1]<=31) return {priv:true,kind:'RFC1918 172.16.0.0/12'};
      if(p[0]===192&&p[1]===168) return {priv:true,kind:'RFC1918 192.168.0.0/16'};
      if(p[0]===127) return {priv:true,kind:'Loopback'};
      if(p[0]===169&&p[1]===254) return {priv:true,kind:'Link-local'};
      if(p[0]===0) return {priv:true,kind:'Unspecified'};
      if(p[0]>=224) return {priv:true,kind:'Multicast/reserved'};
    }
    if(erIsIPv6(ip)){
      var low=ip.toLowerCase();
      if(low==='::1') return {priv:true,kind:'Loopback'};
      if(low.indexOf('fc')===0||low.indexOf('fd')===0) return {priv:true,kind:'ULA'};
      if(low.indexOf('fe80:')===0) return {priv:true,kind:'Link-local'};
    }
    return {priv:false,kind:'public'};
  }
  function erCollectGraphIPs(){
    var items=[], seen={};
    state.nodes.forEach(function(n){
      var candidates=[];
      if(n.type==='ip'||erIsIP(n.name)) candidates.push(String(n.name).trim());
      erExtractIPs(n.name+' '+(n.notes||'')).forEach(function(ip){candidates.push(ip)});
      candidates.forEach(function(ip){
        if(!erIsIP(ip)||seen[ip+'|'+n.id])return;
        seen[ip+'|'+n.id]=1;
        items.push({nodeId:n.id,nodeName:n.name,nodeType:n.type||'other',ip:ip,priv:erIPPrivateInfo(ip)});
      });
    });
    return items;
  }
  function erIPClose(){var o=$('er-ip-overlay');if(o)o.classList.remove('er-ip-open')}
  window.huginERIPClose=erIPClose;
  window.huginERAnalyzeIPs=async function(){
    var items=erCollectGraphIPs();
    var box=$('er-ip-results');
    var overlay=$('er-ip-overlay');
    var applyBtn=$('er-ip-apply');
    if(!overlay||!box){if(window.odToast)odToast(odCaseI18N('er-ip-panel-missing', 'IP-panel mangler'),'error');return}
    erIPLastResults=[];
    if(applyBtn)applyBtn.disabled=true;
    if(!items.length){
      box.innerHTML='<div class="er-ip-row"><span class="tag warn">Ingen IP</span><div class="meta">Opret enheder med type «IP-adresse», eller skriv en IP i navn/noter.</div></div>';
      overlay.classList.add('er-ip-open');
      return;
    }
    box.innerHTML='<div class="er-ip-row"><span class="tag ok">Scanner</span> '+items.length+' IP-reference(r)…</div>';
    overlay.classList.add('er-ip-open');
    var html=[];
    for(var i=0;i<items.length;i++){
      var it=items[i];
      var row={nodeId:it.nodeId,nodeName:it.nodeName,ip:it.ip,priv:it.priv,geo:null,error:null};
      if(it.priv.priv){
        row.summary='Privat/reserveret — '+it.priv.kind+' (intet eksternt geo-opslag).';
      } else if(typeof gtResolve==='function'){
        try{
          var data=await gtResolve(it.ip);
          row.geo=data;
          var loc=[data.city,data.region,data.country].filter(Boolean).join(', ');
          var isp=(data.connection&& (data.connection.isp||data.connection.org))||data.org||data.isp||'';
          row.summary=(data.ip||it.ip)+(loc?' · '+loc:'')+(isp?' · '+isp:'')+(data.latitude!=null?' · '+data.latitude+', '+data.longitude:'')+(data.source?' · kilde: '+data.source:'')+(data.cached?' (cache)':'');
        }catch(e){
          row.error=e.message||String(e);
          row.summary='Opslag fejlede: '+row.error;
        }
      } else {
        row.summary='Geo-modul (gtResolve) ikke tilgængeligt — kun lokal klassifikation: '+it.priv.kind;
      }
      erIPLastResults.push(row);
      var tag=it.priv.priv?'priv':(row.error?'err':'ok');
      var tagTxt=it.priv.priv?'Privat':(row.error?'Fejl':'Offentlig');
      html.push(
        '<div class="er-ip-row">'
        +'<div><span class="tag '+tag+'">'+tagTxt+'</span> <strong>'+esc(it.ip)+'</strong>'
        +' <span style="color:#94a3b8;font-size:12px">← '+esc(it.nodeName)+' ('+esc(typeName(it.nodeType))+')</span></div>'
        +'<div class="meta">'+esc(row.summary||'')+'</div></div>'
      );
      box.innerHTML=html.join('')||'';
    }
    if(applyBtn)applyBtn.disabled=!erIPLastResults.some(function(r){return r.geo||r.priv.priv});
    if(window.odToast)odToast(odCaseI18N('er-ip-done', 'IP-analyse færdig (')+items.length+')','success');
  };
  window.huginERIPApplyNotes=function(){
    if(!erIPLastResults.length)return;
    var nMap={};
    state.nodes.forEach(function(n){nMap[n.id]=n});
    var updated=0;
    erIPLastResults.forEach(function(r){
      var n=nMap[r.nodeId]; if(!n)return;
      var line='[IP-analyse] '+r.ip+' — '+(r.summary||'');
      var notes=String(n.notes||'');
      if(notes.indexOf('[IP-analyse] '+r.ip)!==-1){
        // replace existing analysis line for this IP
        notes=notes.replace(new RegExp('(?:^|\\n)\\[IP-analyse\\] '+r.ip.replace(/\./g,'\\.')+'[^\\n]*', 'g'),'').trim();
      }
      n.notes=(notes?notes+'\n':'')+line;
      // promote type to ip if pure IP name
      if(erIsIP(n.name)) n.type='ip';
      updated++;
    });
    save(); render();
    if(window.odToast)odToast('Noter opdateret ('+updated+')','success');
  };
  window.huginERIPToGeo=function(){
    var ips=[];
    var seen={};
    erIPLastResults.forEach(function(r){if(r.ip&&!r.priv.priv&&!seen[r.ip]){seen[r.ip]=1;ips.push(r.ip)}});
    if(!ips.length){
      // fallback collect
      erCollectGraphIPs().forEach(function(it){if(!it.priv.priv&&!seen[it.ip]){seen[it.ip]=1;ips.push(it.ip)}});
    }
    if(!ips.length){if(window.odToast)odToast(odCaseI18N('er-ip-none', 'Ingen offentlige IP’er'),'warn');return}
    var batch=document.getElementById('gt-batch');
    var input=document.getElementById('gt-input');
    if(batch) batch.value=ips.join('\n');
    if(input) input.value=ips[0];
    var btn=document.querySelector('[onclick*="geo-tab"]');
    if(typeof skiftFane==='function'&&btn) skiftFane('geo-tab',btn);
    setTimeout(function(){if(typeof gtBatch==='function'&&ips.length>1)gtBatch(); else if(typeof gtLookup==='function')gtLookup();},200);
    erIPClose();
  };
  document.addEventListener('keydown',function(e){if(e.key==='Escape'){erIPClose();if(window.huginERDeleteMultiClose)huginERDeleteMultiClose();}});

  window.huginERAddNode=function(e){e.preventDefault();const name=$('er-node-name').value.trim();if(!name)return;if(state.nodes.some(n=>n.name.toLowerCase()===name.toLowerCase())){window.odToast?odToast(tr('duplicate'),'warn'):alert(tr('duplicate'));return;}const n={id:'er_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7),name,type:$('er-node-type').value,notes:$('er-node-notes').value.trim(),createdAt:new Date().toISOString()};state.nodes.push(n);state.selected=n.id;save();var keepType=n.type;$('er-node-form').reset();if($('er-node-type'))$('er-node-type').value=keepType;render();if(erEngine==='cy'){setTimeout(function(){erPulseNode(n.id)},480)}window.odToast&&odToast(tr('created'),'success');};
  window.huginERAddEdge=function(e){e.preventDefault();const from=$('er-from').value,to=$('er-to').value,label=$('er-relation').value.trim();if(!from||!to||!label)return;if(from===to){window.odToast&&odToast(tr('chooseDifferent'),'warn');return;}if(state.edges.some(x=>x.from===from&&x.to===to&&x.label.toLowerCase()===label.toLowerCase())){window.odToast&&odToast(tr('duplicate'),'warn');return;}state.edges.push({id:'rel_'+Date.now().toString(36),from,to,label,createdAt:new Date().toISOString()});state.selected=from;save();$('er-relation').value='';render();window.odToast&&odToast(tr('connected'),'success');};
  window.huginERDeleteSelected=function(){if(!state.selected)return;if(!confirm(tr('confirmDelete')||'Slet denne enhed?'))return;const id=state.selected;state.nodes=state.nodes.filter(n=>n.id!==id);state.edges=state.edges.filter(e=>e.from!==id&&e.to!==id);state.selected=null;save();render();if(window.odToast)odToast(odCaseI18N('er-node-deleted', 'Enhed slettet'),'success');};

  window.huginERDeleteAll=function(){
    if(!state.nodes.length){if(window.odToast)odToast(odCaseI18N('er-no-nodes-delete', 'Ingen enheder at slette'),'warn');return;}
    var msg='Slet ALLE '+state.nodes.length+' enheder og '+state.edges.length+' relationer? Dette kan ikke fortrydes.';
    if(!confirm(msg))return;
    if(!confirm(odCaseI18N('er-del-all-confirm', 'Bekræft igen: slet hele forbindelsesgrafen?')))return;
    state.nodes=[];state.edges=[];state.selected=null;save();render();
    if(window.odToast)odToast(odCaseI18N('er-all-deleted', 'Alle enheder slettet'),'success');
  };

  window.huginERDeleteMultiClose=function(){
    var o=$('er-del-overlay');if(o)o.classList.remove('open');
  };
  window.huginERDeleteMultiSelectAll=function(on){
    document.querySelectorAll('#er-del-list input[type=checkbox]').forEach(function(cb){cb.checked=!!on});
    huginERDeleteMultiUpdateCount();
  };
  window.huginERDeleteMultiUpdateCount=function(){
    var n=document.querySelectorAll('#er-del-list input[type=checkbox]:checked').length;
    var el=$('er-del-count');if(el)el.textContent=n+' valgt';
  };
  window.huginERDeleteMultiOpen=function(){
    var list=$('er-del-list'), overlay=$('er-del-overlay');
    if(!list||!overlay)return;
    if(!state.nodes.length){if(window.odToast)odToast(odCaseI18N('er-no-nodes-delete', 'Ingen enheder at slette'),'warn');return;}
    var C=typeof ER_TYPE_COLOR!=='undefined'?ER_TYPE_COLOR:{person:'#a78bfa',domain:'#22d3ee',ip:'#4ade80',email:'#fbbf24',org:'#f472b6',other:'#94a3b8'};
    list.innerHTML=state.nodes.map(function(n){
      var col=C[n.type]||C.other;
      var checked=state.selected===n.id?' checked':'';
      return '<label class="er-del-item"><input type="checkbox" value="'+esc(n.id)+'"'+checked+' onchange="huginERDeleteMultiUpdateCount()"/><span class="dot" style="background:'+col+'"></span><span>'+esc(n.name)+'</span><span class="meta">'+esc(typeName(n.type))+'</span></label>';
    }).join('');
    huginERDeleteMultiUpdateCount();
    overlay.classList.add('open');
  };
  window.huginERDeleteMultiConfirm=function(){
    var ids=[];
    document.querySelectorAll('#er-del-list input[type=checkbox]:checked').forEach(function(cb){ids.push(cb.value)});
    if(!ids.length){if(window.odToast)odToast(odCaseI18N('er-pick-one', 'Vælg mindst én enhed'),'warn');return;}
    if(!confirm('Slet '+ids.length+' enhed(er) og deres relationer?'))return;
    var set={};ids.forEach(function(id){set[id]=1});
    state.nodes=state.nodes.filter(function(n){return !set[n.id]});
    state.edges=state.edges.filter(function(e){return !set[e.from]&&!set[e.to]});
    if(state.selected&&set[state.selected])state.selected=null;
    save();render();
    huginERDeleteMultiClose();
    if(window.odToast)odToast(ids.length+' enhed(er) slettet','success');
  };

  window.huginERExport=function(){const data={app:'HUGIN Entity Relationship Mapping',version:1,exportedAt:new Date().toISOString(),nodes:state.nodes,edges:state.edges};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=tr('exportName');document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500);};

  /* ===== Neo4j integration (v9.264) ===== */
  const ER_NEO_KEY='hugin_neo4j_cfg_v1';
  const ER_NEO_LABEL={person:'Person',domain:'Domain',ip:'IP',email:'Email',org:'Organization',other:'Entity'};
  function erNeoEsc(s){return String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"\\'");}
  function erNeoRelType(label){
    var t=String(label||'RELATED_TO').toUpperCase().replace(/[^A-Z0-9_]+/g,'_').replace(/^_+|_+$/g,'');
    if(!t||/^[0-9]/.test(t)) t='R_'+t;
    return t||'RELATED_TO';
  }
  function erNeoCypher(opts){
    opts=opts||{};
    var clear=!!opts.clear;
    var lines=[];
    lines.push('// HUGIN Entity Graph → Neo4j');
    lines.push('// Generated '+new Date().toISOString());
    lines.push('// Nodes: '+state.nodes.length+'  Rels: '+state.edges.length);
    if(clear){
      lines.push('// OPTIONAL: clear previous HUGIN entities (uncomment if desired)');
      lines.push('// MATCH (n:HuginEntity) DETACH DELETE n;');
    }
    state.nodes.forEach(function(n){
      var lab=ER_NEO_LABEL[n.type]||'Entity';
      var props="{huginId:'"+erNeoEsc(n.id)+"', name:'"+erNeoEsc(n.name)+"', type:'"+erNeoEsc(n.type||'other')+"'";
      if(n.notes) props+=", notes:'"+erNeoEsc(n.notes)+"'";
      if(n.createdAt) props+=", createdAt:'"+erNeoEsc(n.createdAt)+"'";
      props+="}";
      lines.push("MERGE (n:HuginEntity:"+lab+" {huginId:'"+erNeoEsc(n.id)+"'}) SET n += "+props+";");
    });
    state.edges.forEach(function(e){
      var rt=erNeoRelType(e.label);
      lines.push(
        "MATCH (a:HuginEntity {huginId:'"+erNeoEsc(e.from)+"'}), (b:HuginEntity {huginId:'"+erNeoEsc(e.to)+"'}) "+
        "MERGE (a)-[r:"+rt+" {huginId:'"+erNeoEsc(e.id)+"'}]->(b) "+
        "SET r.label='"+erNeoEsc(e.label||'')+"'"+(e.createdAt?", r.createdAt='"+erNeoEsc(e.createdAt)+"'":"")+";"
      );
    });
    return lines.join('\n');
  }
  function erNeoDownload(filename, content, mime){
    var blob=new Blob([content],{type:mime||'text/plain'});
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;
    document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},1500);
  }
  window.huginERExportCypher=function(){
    if(!state.nodes.length){if(window.odToast)odToast(odCaseI18N('er-no-export', 'Ingen enheder at eksportere'),'warn');return;}
    erNeoDownload('hugin-graph.cypher', erNeoCypher({clear:true}), 'text/plain');
    if(window.odToast)odToast('Cypher downloadet','success');
  };
  function erXmlEsc(s){
    return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  window.huginERExportGraphML=function(){
    if(!state.nodes.length){if(window.odToast)odToast(odCaseI18N('er-no-export', 'Ingen enheder at eksportere'),'warn');return;}
    var lines=[];
    lines.push('<?xml version="1.0" encoding="UTF-8"?>');
    lines.push('<graphml xmlns="http://graphml.graphdrawing.org/xmlns"');
    lines.push('  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"');
    lines.push('  xsi:schemaLocation="http://graphml.graphdrawing.org/xmlns http://graphml.graphdrawing.org/xmlns/1.0/graphml.xsd">');
    lines.push(' <key id="label" for="node" attr.name="label" attr.type="string"/>');
    lines.push(' <key id="type" for="node" attr.name="type" attr.type="string"/>');
    lines.push(' <key id="notes" for="node" attr.name="notes" attr.type="string"/>');
    lines.push(' <key id="rel" for="edge" attr.name="label" attr.type="string"/>');
    lines.push(' <graph id="HUGIN" edgedefault="directed">');
    state.nodes.forEach(function(n){
      lines.push(' <node id="'+erXmlEsc(n.id)+'">');
      lines.push(' <data key="label">'+erXmlEsc(n.name)+'</data>');
      lines.push(' <data key="type">'+erXmlEsc(n.type||'other')+'</data>');
      lines.push(' <data key="notes">'+erXmlEsc(n.notes||'')+'</data>');
      lines.push(' </node>');
    });
    state.edges.forEach(function(e){
      lines.push(' <edge id="'+erXmlEsc(e.id)+'" source="'+erXmlEsc(e.from)+'" target="'+erXmlEsc(e.to)+'">');
      lines.push(' <data key="rel">'+erXmlEsc(e.label||'')+'</data>');
      lines.push(' </edge>');
    });
    lines.push(' </graph>');
    lines.push('</graphml>');
    erNeoDownload('hugin-graph.graphml', lines.join('\n'), 'application/graphml+xml');
    if(window.odToast)odToast('GraphML downloadet','success');
  };
  function erNeoLoadCfg(){
    try{return JSON.parse(localStorage.getItem(ER_NEO_KEY)||'{}')}catch(e){return {}}
  }
  function erNeoSaveCfg(){
    var cfg={
      engine:($('er-neo-engine')&&$('er-neo-engine').value)||'neo4j',
      url:($('er-neo-url')&&$('er-neo-url').value||'').trim(),
      user:($('er-neo-user')&&$('er-neo-user').value||'').trim(),
      pass:($('er-neo-pass')&&$('er-neo-pass').value||''),
      db:($('er-neo-db')&&$('er-neo-db').value||'').trim(),
      clear:!!($('er-neo-clear')&&$('er-neo-clear').checked)
    };
    try{localStorage.setItem(ER_NEO_KEY,JSON.stringify(cfg))}catch(e){}
    return cfg;
  }
  window.huginERNeo4jEngineChange=function(){
    var eng=$('er-neo-engine')&&$('er-neo-engine').value;
    var url=$('er-neo-url');
    if(!url)return;
    if(eng==='memgraph' && (!url.value || url.value.indexOf('7474')!==-1)){
      url.value='http://localhost:7444';
      if($('er-neo-db'))$('er-neo-db').value='memgraph';
      if($('er-neo-user'))$('er-neo-user').value='';
    }
    if(eng==='neo4j' && (!url.value || url.value.indexOf('7444')!==-1)){
      url.value='http://localhost:7474';
      if($('er-neo-db'))$('er-neo-db').value='neo4j';
      if($('er-neo-user'))$('er-neo-user').value='neo4j';
    }
  };
  function erNeoStatus(msg, kind){
    var el=$('er-neo-status'); if(!el)return;
    el.className='er-neo-status'+(kind?' '+kind:'');
    el.textContent=msg||'';
  }
  window.huginERNeo4jOpen=function(){
    var o=$('er-neo-overlay'); if(!o)return;
    var cfg=erNeoLoadCfg();
    if($('er-neo-engine')) $('er-neo-engine').value=cfg.engine||'neo4j';
    if($('er-neo-url')) $('er-neo-url').value=cfg.url||'http://localhost:7474';
    if($('er-neo-user')) $('er-neo-user').value=cfg.user!=null?cfg.user:'neo4j';
    if($('er-neo-pass')) $('er-neo-pass').value=cfg.pass||'';
    if($('er-neo-db')) $('er-neo-db').value=cfg.db||'neo4j';
    if($('er-neo-clear')) $('er-neo-clear').checked=!!cfg.clear;
    var last='';
    try{ last=localStorage.getItem('hugin_neo_last_sync')||''; }catch(e){}
    erNeoStatus(last?tr('stLastSync')+last:'','');
    o.classList.add('er-neo-open');
  };
  window.huginERNeo4jClose=function(){
    var o=$('er-neo-overlay'); if(o) o.classList.remove('er-neo-open');
  };
  function erNeoAuthHeader(cfg){
    return 'Basic '+btoa(unescape(encodeURIComponent((cfg.user||'neo4j')+':'+(cfg.pass||''))));
  }
  function erNeoTxUrl(cfg){
    var base=(cfg.url||'http://localhost:7474').replace(/\/$/,'');
    var db=(cfg.db||'neo4j').trim()||'neo4j';
    // Neo4j 4+/5 transactional endpoint
    return base+'/db/'+encodeURIComponent(db)+'/tx/commit';
  }
  async function erNeoRun(statements){
    var cfg=erNeoSaveCfg();
    if(!cfg.url) throw new Error('Angiv Neo4j HTTP URL');
    var body={statements:(statements||[]).map(function(s){
      return typeof s==='string'?{statement:s}:{statement:s.statement,parameters:s.parameters||{}};
    })};
    var res=await fetch(erNeoTxUrl(cfg),{
      method:'POST',
      headers:{
        'Content-Type':'application/json',
        'Accept':'application/json',
        'Authorization':erNeoAuthHeader(cfg)
      },
      body:JSON.stringify(body)
    });
    var data=null;
    try{data=await res.json()}catch(e){}
    if(!res.ok){
      var msg=(data&&data.errors&&data.errors[0]&&data.errors[0].message)||('HTTP '+res.status);
      throw new Error(msg);
    }
    if(data&&data.errors&&data.errors.length){
      throw new Error(data.errors[0].message||'Neo4j error');
    }
    return data;
  }
  window.huginERNeo4jTest=async function(){
    erNeoStatus(tr('stTesting'),'');
    try{
      var data=await erNeoRun(['RETURN 1 AS ok']);
      erNeoStatus(tr('stConnOk'),'ok');
      if(window.odToast)odToast('Neo4j: '+tr('stConnOk'),'success');
      return data;
    }catch(e){
      erNeoStatus(tr('stErr')+e.message,'err');
      if(window.odToast)odToast('Neo4j: '+e.message,'error');
    }
  };
  window.huginERNeo4jPush=async function(){
    if(!state.nodes.length){erNeoStatus('Ingen enheder at sende','err');return;}
    erNeoStatus(tr('stPushing')+state.nodes.length+' '+tr('nodesLbl')+' + '+state.edges.length+' '+tr('relLbl')+'…','');
    try{
      var cfg0=erNeoSaveCfg();
      if(cfg0.clear){
        erNeoStatus(tr('stClearing'),'');
        await erNeoRun(['MATCH (n:HuginEntity) DETACH DELETE n']);
      }
      // Parameterized batches for safety & size
      var stmts=[];
      state.nodes.forEach(function(n){
        var lab=ER_NEO_LABEL[n.type]||'Entity';
        stmts.push({
          statement:
            'MERGE (n:HuginEntity:'+lab+' {huginId:$id}) '+
            'SET n.name=$name, n.type=$type, n.notes=$notes, n.createdAt=$createdAt, n.updatedAt=datetime()',
          parameters:{id:n.id,name:n.name,type:n.type||'other',notes:n.notes||null,createdAt:n.createdAt||null}
        });
      });
      state.edges.forEach(function(e){
        var rt=erNeoRelType(e.label);
        stmts.push({
          statement:
            'MATCH (a:HuginEntity {huginId:$from}), (b:HuginEntity {huginId:$to}) '+
            'MERGE (a)-[r:'+rt+' {huginId:$id}]->(b) '+
            'SET r.label=$label, r.createdAt=$createdAt',
          parameters:{from:e.from,to:e.to,id:e.id,label:e.label||'',createdAt:e.createdAt||null}
        });
      });
      // chunk to avoid huge payloads
      var chunk=50;
      for(var i=0;i<stmts.length;i+=chunk){
        await erNeoRun(stmts.slice(i,i+chunk));
        erNeoStatus('Push… '+Math.min(i+chunk,stmts.length)+'/'+stmts.length,'');
      }
      var syncMsg='Push '+new Date().toLocaleString()+' · '+state.nodes.length+' noder / '+state.edges.length+' rel';
      try{localStorage.setItem('hugin_neo_last_sync',syncMsg)}catch(e){}
      erNeoStatus(tr('stPushDone')+state.nodes.length+' '+tr('nodesLbl')+', '+state.edges.length+' '+tr('relLbl'),'ok');
      if(window.odToast)odToast('Graf pushet til graf-DB','success');
    }catch(e){
      erNeoStatus(tr('stPushFail')+e.message,'err');
      if(window.odToast)odToast('Neo4j push: '+e.message,'error');
    }
  };
  window.huginERNeo4jPull=async function(){
    erNeoStatus(tr('stPulling'),'');
    try{
      var data=await erNeoRun([
        {statement:'MATCH (n:HuginEntity) RETURN n.huginId AS id, n.name AS name, n.type AS type, n.notes AS notes, n.createdAt AS createdAt'},
        {statement:'MATCH (a:HuginEntity)-[r]->(b:HuginEntity) RETURN r.huginId AS id, a.huginId AS from, b.huginId AS to, coalesce(r.label, type(r)) AS label, r.createdAt AS createdAt'}
      ]);
      var results=(data&&data.results)||[];
      var nodeRows=(results[0]&&results[0].data)||[];
      var edgeRows=(results[1]&&results[1].data)||[];
      var nodes=nodeRows.map(function(row){
        var r=row.row||[];
        return {id:r[0]||('er_neo_'+Math.random().toString(36).slice(2,8)), name:r[1]||'(unnamed)', type:r[2]||'other', notes:r[3]||'', createdAt:r[4]||new Date().toISOString()};
      }).filter(function(n){return n.name;});
      var idset={}; nodes.forEach(function(n){idset[n.id]=1});
      var edges=edgeRows.map(function(row){
        var r=row.row||[];
        return {id:r[0]||('rel_neo_'+Math.random().toString(36).slice(2,8)), from:r[1], to:r[2], label:r[3]||'RELATED_TO', createdAt:r[4]||new Date().toISOString()};
      }).filter(function(e){return e.from&&e.to&&idset[e.from]&&idset[e.to]});
      if(!nodes.length){erNeoStatus(tr('stNoNodes'),'err');return;}
      state.nodes=nodes; state.edges=edges; state.selected=null; save(); render();
      var syncMsg='Pull '+new Date().toLocaleString()+' · '+nodes.length+' noder / '+edges.length+' rel';
      try{localStorage.setItem('hugin_neo_last_sync',syncMsg)}catch(e){}
      erNeoStatus(tr('stPullOk')+nodes.length+' '+tr('nodesLbl')+', '+edges.length+' '+tr('relLbl'),'ok');
      if(window.odToast)odToast('Graf hentet fra graf-DB','success');
    }catch(e){
      erNeoStatus(tr('stPullFail')+e.message,'err');
      if(window.odToast)odToast('Neo4j pull: '+e.message,'error');
    }
  };
  document.addEventListener('keydown',function(e){if(e.key==='Escape')huginERNeo4jClose()});

  window.huginERImportClick=function(){$('er-import-file')?.click();};
  window.huginERImport=function(e){const f=e.target.files&&e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!Array.isArray(d.nodes)||!Array.isArray(d.edges))throw Error('invalid');const ids=new Set(d.nodes.map(n=>n.id));if(d.nodes.some(n=>!n.id||!n.name)||d.edges.some(x=>!x.id||!ids.has(x.from)||!ids.has(x.to)||!x.label))throw Error('invalid');state.nodes=d.nodes;state.edges=d.edges;state.selected=null;save();render();window.odToast&&odToast(tr('importOk'),'success');}catch(err){window.odToast?odToast(tr('importErr'),'error'):alert(tr('importErr'));}e.target.value='';};r.readAsText(f);};
  function translate(){document.querySelectorAll('[data-er-i18n]').forEach(el=>{const k=el.getAttribute('data-er-i18n');if(I18N[lang()][k])el.textContent=tr(k);});document.querySelectorAll('[data-er-i18n-placeholder]').forEach(el=>{el.placeholder=tr(el.getAttribute('data-er-i18n-placeholder'));});document.querySelectorAll('[data-er-i18n-title]').forEach(el=>{const k=el.getAttribute('data-er-i18n-title');if(I18N[lang()][k])el.title=tr(k);});document.querySelectorAll('[data-er-i18n-aria]').forEach(el=>{const k=el.getAttribute('data-er-i18n-aria');if(I18N[lang()][k])el.setAttribute('aria-label',tr(k));});const sel=$('er-node-type');if(sel){[...sel.options].forEach(o=>o.textContent=typeName(o.value));}render();}
  window.huginERTranslate = translate;
  function init(){load();translate();const l=$('languageSelect');if(l)l.addEventListener('change',translate);const tab=$('er-map-tab');if(tab){new MutationObserver(()=>{if(tab.classList.contains('active'))render();}).observe(tab,{attributes:true,attributeFilter:['class']});}}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
