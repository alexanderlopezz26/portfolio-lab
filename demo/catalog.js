globalThis.PORTFOLIO_CATALOG = {
  schema: 1,
  version: '0.5.2',
  mode: 'public',
  updated: '2027-01-02T00:19:33Z',
  verificationLevels: {
    implemented: { label: 'Implementado', tone: 'neutral', summary: 'Código integrado en repositorio con contrato definido.' },
    automated: { label: 'Automatizado en CI', tone: 'info', summary: 'Cubierto por pruebas automatizadas y CI reproducible.' },
    manual: { label: 'Probado manualmente', tone: 'accent', summary: 'Inspeccionado en flujos reales de interfaz y navegador.' },
    real_service: { label: 'Probado con servicio real', tone: 'service', summary: 'Verificado contra servicios reales (PostgreSQL 18, servidor HTTP o API GitHub en CI).' },
    hardware: { label: 'Probado con hardware', tone: 'hardware', summary: 'Validado con firmware/dispositivos físicos o banco de referencia documentado.' },
    production_ready: { label: 'Preparado para producción', tone: 'success', summary: 'Endurecido con seguridad, empaquetado portable/web y CI en verde.' },
    experimental: { label: 'Experimental', tone: 'warning', summary: 'Adaptador opcional o capacidad sujeta a validación adicional en campo.' }
  },
  projects: [
    {
      id: 'documentos',
      slug: 'docops-qa',
      pageUrl: 'products/docops-qa.html',
      repo: 'alexanderlopezz26/docops-qa',
      name: 'DocOps QA',
      version: 'v0.9.1',
      highlight: 'Conciliación 2/3 vías / OCR calibrado + CFDI 4.0 + SoD',
      tags: ['python', 'django', 'ocr'],
      problem: 'Equipos de compras y cuentas por pagar pierden horas revisando manualmente órdenes de compra, facturas PDF y comprobantes de recepción donde un simple empate de totales oculta faltantes de unidades, errores de SKU o documentos sin respaldo.',
      users: ['Analistas de compras y abastecimiento', 'Revisores independientes de cuentas por pagar (SoD)', 'Equipos de operaciones e integración ERP'],
      description: 'Plataforma empresarial local-first construida con Django y PostgreSQL 18 que extrae, calibra, concilia (2 y 3 vías) y audita documentos de compras (OC, facturas, GRN, notas de crédito y XML CFDI 4.0) con revisión humana por bounding boxes, segregación de funciones y exportación nativa a Excel/ERP.',
      technology: 'Python 3.12–3.15, Django 6.1, PostgreSQL 18, Tesseract OCR, pypdfium2, Waitress, WhiteNoise, Docker.',
      study: 'Revisa el motor de conciliación 2/3 vías (documents/reconciliation.py), la calibración por campo sin umbral global arbitrario, el aislamiento del worker OCR (512 MiB / 35 s) y la segregación de funciones (403 SoD).',
      limitations: 'Los PDFs se limitan a 8 MiB y 8 páginas por archivo. El validador SAT CFDI 4.0 realiza verificación estructural, aritmética y de catálogos Anexo 20 con protección XXE, pero no certifica validez fiscal ni sustituye timbrado/consulta ante PAC o SAT. RapidOCR es un adaptador opcional.',
      runtime: 'Python 3.12–3.15 / Docker / Windows x64 portable.',
      remote: 'https://github.com/alexanderlopezz26/docops-qa',
      git: { branch: 'main', commit: null, cachedRef: 'origin/main', cached: null, relation: 'Coinciden' },
      remoteEvidence: 'Repositorio público con CI en verde (SQLite + PostgreSQL 18 + Ruff + Bandit SAST) y release portable verificada v0.9.0.',
      oldStatus: 'Publicado en GitHub con suite automatizada.',
      testsEvidence: 'pytest (conciliación, SoD, CFDI 4.0, cola persistente, integraciones HTTP) + Django check + Ruff + Bandit SAST + smoke portable.',
      install: 'pip install --only-binary=:all: -r requirements.txt',
      run: 'python manage.py migrate && python manage.py runserver 127.0.0.1:8000',
      tests: 'python manage.py check && pytest -q',
      demoBadge: 'Demo local/web con datos sintéticos B2B',
      demoGuide: 'Ejecuta el servidor local (o DocOps.exe del ZIP portable), abre /setup/ y pulsa "Cargar dataset demo empresarial" o usa los botones 1-clic de muestras B2B (OC EN/ES, discrepancia HITL) para recorrer extracción, conciliación 3 vías, centro de excepciones SoD y exportación .xlsx.',
      verificationMatrix: [
        { name: 'Conciliación 2 y 3 vías (PO <-> GRN <-> Factura) con 8 clases de discrepancias', status: 'real_service', evidence: 'documents/reconciliation.py ejecutado contra PostgreSQL 18 real en CI.', evidenceUrl: 'https://github.com/alexanderlopezz26/docops-qa/blob/main/documents/reconciliation.py' },
        { name: 'Centro de excepciones con concurrencia optimista (409) y Segregación de Funciones (403 SoD)', status: 'automated', evidence: 'documents/services.py + pruebas de roles preparación vs aprobación en CI.', evidenceUrl: 'https://github.com/alexanderlopezz26/docops-qa/blob/main/documents/services.py' },
        { name: 'Calibración empírica por campo, políticas de riesgo y reporte ECE', status: 'automated', evidence: 'documents/calibration.py + vista /analytics/ validada en CI.', evidenceUrl: 'https://github.com/alexanderlopezz26/docops-qa/blob/main/documents/calibration.py' },
        { name: 'Validador aislado SAT CFDI 4.0 XML con protección XXE y cruce XML vs PDF', status: 'automated', evidence: 'documents/fiscal_mx.py + pruebas XXE y aritméticas (sin consulta PAC/SAT).', evidenceUrl: 'https://github.com/alexanderlopezz26/docops-qa/blob/main/documents/fiscal_mx.py' },
        { name: 'Conectores REST, Webhook HMAC-SHA256, ERPNext, Odoo y exportación OOXML .xlsx', status: 'real_service', evidence: 'Integraciones HTTP probadas contra servidor local real con dry-run e idempotencia.', evidenceUrl: 'https://github.com/alexanderlopezz26/docops-qa/blob/main/documents/integrations.py' },
        { name: 'Revisión visual por bounding boxes, asistente /setup/ y tema claro/oscuro responsive', status: 'manual', evidence: 'Verificado visualmente con Playwright en 360px–1440px (overflowX === 0).', evidenceUrl: 'https://github.com/alexanderlopezz26/docops-qa/blob/main/README.md' },
        { name: 'Empaquetado portable Windows x64 (DocOps.exe + DPAPI) y despliegue HTTPS endurecido', status: 'production_ready', evidence: 'Release v0.9.0 con ZIP + SHA-256 verificado, Bandit SAST y DOCOPS_HTTPS_ONLY=1.', evidenceUrl: 'https://github.com/alexanderlopezz26/docops-qa/releases/tag/v0.9.0' },
        { name: 'Adaptador OCR alternativo RapidOCR', status: 'experimental', evidence: 'Adaptador opcional desacoplado; motor principal verificado es PDFium + Tesseract.', evidenceUrl: 'https://github.com/alexanderlopezz26/docops-qa/blob/main/documents/extraction.py' }
      ],
      architecture: {
        pattern: 'Monolito modular Django local-first con worker subproceso acotado y cola persistente en PostgreSQL 18',
        components: ['UI Bilingüe ES/EN + Revisión BBox', 'Worker OCR Subproceso (512 MiB / 35 s)', 'Validador CFDI 4.0 XXE-safe', 'Motor de Calibración y Riesgo', 'Motor de Conciliación 2/3 vías', 'Centro de Excepciones (SoD)', 'Adaptadores ERP / Excel .xlsx'],
        databases: ['PostgreSQL 18 (locks, auditoría y ProcessingJob)', 'SQLite (pruebas locales)'],
        apis: ['/api/v1/documents/', '/reconciliation/', '/exceptions/', '/vendors/', '/integrations/', '/analytics/', '/documents/exports/xlsx/'],
        protocols: ['HTTP/REST + CSRF', 'Webhook HMAC-SHA256', 'SAT CFDI 4.0 XML', 'OOXML (.xlsx)'],
        flowSteps: ['PDF / XML CFDI', 'Worker OCR (512 MiB)', 'Calibración por campo', 'Conciliación 2/3 vías', 'Excepciones SoD', 'ERP / .xlsx']
      },
      screenshots: [
        { feature: 'Cola documental y muestras 1-clic', src: 'assets/screenshots/docops-queue.webp', alt: 'Vista principal de cola documental de DocOps QA con carga PDF y muestras 1-clic', caption: 'Recepción de órdenes de compra, métricas KPI y carga instantánea de muestras B2B.', theme: 'light' },
        { feature: 'Plantillas de extracción y campos', src: 'assets/screenshots/docops-templates.webp', alt: 'Configuración de plantillas OCR y reglas de validación en DocOps QA', caption: 'Definición de plantillas multi-documento, idiomas OCR y reglas por campo.', theme: 'light' },
        { feature: 'Exportaciones auditables', src: 'assets/screenshots/docops-exports.webp', alt: 'Pantalla de exportaciones auditables CSV, JSON y Excel en DocOps QA', caption: 'Salida trazable hacia CSV, JSON y libros Excel .xlsx protegidos contra fórmulas.', theme: 'light' }
      ],
      walkthrough: [
        { step: 1, title: 'Ingesta segura y clasificación', detail: 'Recibe PDFs (<= 8 MiB, <= 8 páginas) o XML CFDI 4.0; aísla el renderizado PDFium y OCR Tesseract en subprocesos acotados.', screenshotIndex: 0, verifiedRoute: '/api/v1/documents/' },
        { step: 2, title: 'Calibración por campo y riesgo', detail: 'Evalúa confianza calibrada por campo y tipo documental para decidir entre aprobación automática, revisión humana o rechazo.', screenshotIndex: 1, verifiedRoute: '/analytics/' },
        { step: 3, title: 'Conciliación 2/3 vías y excepciones SoD', detail: 'Cruza partidas de OC, recepción y factura detectando 8 clases de discrepancias; impide que el editor apruebe sus propios cambios (403 SoD).', screenshotIndex: 1, verifiedRoute: '/reconciliation/' },
        { step: 4, title: 'Exportación Excel y conectores ERP', detail: 'Genera libros .xlsx nativos sin dependencias externas o dispara webhooks firmados HMAC-SHA256 con vista previa dry-run.', screenshotIndex: 2, verifiedRoute: '/integrations/' }
      ],
      downloadableSample: {
        label: 'Descargar ejemplo de conciliación 3 vías (JSON)',
        file: 'demo/samples/docops-sample-po.json',
        format: 'JSON',
        description: 'Caso sintético donde los totales coinciden (858.40 USD) pero la recepción física tiene 36/40 unidades.'
      },
      versionComparison: [
        { version: 'v0.7.1', scope: 'OCR aislado + revisión BBox + ES/EN', keyChanges: 'Extracción PDFium/Tesseract, revisión bidireccional, portable Windows x64.', distribution: 'ZIP verificado (40.3 MB)' },
        { version: 'v0.8.0', scope: 'Seguridad web + muestras 1-clic + UI premium', keyChanges: 'DOCOPS_HTTPS_ONLY=1, modo demo no-staff, rate limiting 429, control segmentado de tema.', distribution: 'ZIP verificado (40.3 MB)' },
        { version: 'v0.9.0', scope: 'Inteligencia documental de compras empresarial', keyChanges: 'Conciliación 2/3 vías, Centro de Excepciones SoD, CFDI 4.0 XML aislado + cruce PDF, calibración empírica + Reliability Diagram, cola persistente y conectores ERP/.xlsx.', distribution: 'ZIP portable verificado + SHA-256' }
      ],
      adrs: [
        { id: 'ADR-DOC-01', title: 'Aislamiento del worker OCR por subproceso acotado', decision: 'Ejecutar PDFium y Tesseract en subprocesos con techo de 512 MiB y 35 s.', context: 'PDFs malformados o imágenes corruptas pueden agotar memoria o bloquear el servidor web.', tradeoff: 'Añade latencia de arranque de subproceso a cambio de estabilidad y recuperación segura de la cola.' },
        { id: 'ADR-DOC-02', title: 'Nunca conciliar documentos únicamente por totales', decision: 'Validar partida a partida (SKU mapeado, cantidad recibida, precio unitario y tolerancias jerárquicas).', context: 'Dos errores opuestos o entregas parciales pueden sumar el mismo total que la orden original.', tradeoff: 'Requiere mapeo de SKUs por proveedor, pero elimina falsos conciliados financieros.' }
      ],
      docs: [
        { label: 'README (ES)', url: 'https://github.com/alexanderlopezz26/docops-qa/blob/main/README.md' },
        { label: 'README (EN)', url: 'https://github.com/alexanderlopezz26/docops-qa/blob/main/README.en.md' },
        { label: 'ARCHITECTURE.md', url: 'https://github.com/alexanderlopezz26/docops-qa/blob/main/ARCHITECTURE.md' },
        { label: 'CHANGELOG.md', url: 'https://github.com/alexanderlopezz26/docops-qa/blob/main/CHANGELOG.md' },
        { label: 'Enterprise Procurement Guide', url: 'https://github.com/alexanderlopezz26/docops-qa/blob/main/docs/enterprise-procurement-guide.md' },
        { label: 'SECURITY.md', url: 'https://github.com/alexanderlopezz26/docops-qa/blob/main/SECURITY.md' }
      ],
      sources: [],
      links: [
        { label: 'Ficha técnica completa', url: 'products/docops-qa.html' },
        { label: 'Repositorio GitHub', url: 'https://github.com/alexanderlopezz26/docops-qa' }
      ],
      history: []
    },
    {
      id: 'decisiones',
      slug: 'decisionops',
      pageUrl: 'products/decisionops.html',
      repo: 'alexanderlopezz26/decisionops',
      name: 'DecisionOps',
      version: 'v0.6.1',
      highlight: 'Planificación multi-recurso / DP + B&B 0.24 ms p95 + Calibración',
      tags: ['python', 'django', 'optimizacion'],
      problem: 'Coordinadores de operaciones (ITSM, servicio en campo, backoffice) priorizan colas con reglas rígidas como FIFO o peso estático que incumplen SLAs, saturan especialistas y no miden el riesgo real de ausencias o sobrecarga.',
      users: ['Coordinadores de operaciones y service desk', 'Ingenieros de planificación de capacidad', 'Líderes de calidad y cumplimiento de SLA'],
      description: 'Plataforma local-first de planificación operativa y Decision Intelligence en Django + PostgreSQL 18 que compara políticas (FIFO, Weighted, SLA-Aware), resuelve asignación multi-recurso con restricciones duras/blandas, ejecuta replanificación multi-ventana exacta Branch-and-Bound, simula escenarios What-If y calibra incertidumbre con backtesting cronológico.',
      technology: 'Python 3.13–3.15, Django, PostgreSQL 18 / SQLite, Programación Dinámica, Branch-and-Bound, Monte Carlo, Docker.',
      study: 'Analiza day_plans_for_capacities() (sensibilidad -20%..+20% en un pase DP), el solver multi-recurso en operations/resource_planner.py, Branch-and-Bound multi-ventana (0.24 ms p95 en 12x4) y el backtesting walk-forward sin fuga futura.',
      limitations: 'Los resultados de UCI ServiceNow (752 abiertos) usan plazos SLA imputados por prioridades ITIL y denominador pequeño, por lo que son evidencia reproducible de benchmark y no una promesa comercial general. El adaptador OR-Tools CP-SAT es opcional. Las escrituras hacia conectores externos están bloqueadas por defecto.',
      runtime: 'Python 3.13–3.15 / Docker / Windows x64 portable.',
      remote: 'https://github.com/alexanderlopezz26/decisionops',
      git: { branch: 'main', commit: null, cachedRef: 'origin/main', cached: null, relation: 'Coinciden' },
      remoteEvidence: 'Repositorio público con CI en verde sobre PostgreSQL 18, cobertura >= 80% y release portable v0.6.0.',
      oldStatus: 'Publicado en GitHub con benchmarks reproducibles.',
      testsEvidence: 'pytest --cov=operations --cov-fail-under=80 + benchmark_solvers + calibrate_uncertainty + Ruff + Bandit SAST.',
      install: 'pip install --only-binary=:all: -r requirements.txt',
      run: 'python manage.py migrate && python manage.py runserver 127.0.0.1:8000',
      tests: 'pytest --ds=config.test_sqlite -q',
      demoBadge: 'Demo local/web con backlog sintético y What-If',
      demoGuide: 'Inicia DecisionOps (o DecisionOps.exe), usa el acceso Operador Demo (DECISIONOPS_DEMO_MODE=1) o carga el backlog CSV incluido en /imports/load-sample/, ejecuta una comparación de políticas en /simulations/ y explora el slider What-If y el Centro de Decisiones (/decision-center/).',
      verificationMatrix: [
        { name: 'Solver determinista multi-recurso (hard_violations = 0) y detección de ciclos DAG', status: 'automated', evidence: 'operations/resource_planner.py + benchmark large_200x12 (seed 42: 89 vs 58 FIFO).', evidenceUrl: 'https://github.com/alexanderlopezz26/decisionops/blob/main/operations/resource_planner.py' },
        { name: 'Replanificación multi-ventana exacta Branch-and-Bound (0.24 ms p95 en 12x4)', status: 'automated', evidence: 'operations/multi_window.py verificado 100% óptimo contra oráculo de fuerza bruta.', evidenceUrl: 'https://github.com/alexanderlopezz26/decisionops/blob/main/operations/multi_window.py' },
        { name: 'Calibración cronológica walk-forward sin fuga futura (Pinball P90, Brier SLA, IC Wilson)', status: 'automated', evidence: 'operations/calibration.py + evaluación reproducible sobre 970 casos UCI (58.7–61.8% menos Pinball P90).', evidenceUrl: 'https://github.com/alexanderlopezz26/decisionops/blob/main/operations/calibration.py' },
        { name: 'Persistencia transaccional, concurrencia y conectores HMAC sobre PostgreSQL 18 real', status: 'real_service', evidence: 'Suite CI ejecutada sobre servicio real PostgreSQL 18 con cobertura >= 80%.', evidenceUrl: 'https://github.com/alexanderlopezz26/decisionops/blob/main/.github/workflows/ci.yml' },
        { name: 'Centro de Decisiones, slider What-If en vivo y contraste WCAG AA oscuro/claro', status: 'manual', evidence: 'Auditado visualmente con Playwright en 360px–1440px (overflowX === 0).', evidenceUrl: 'https://github.com/alexanderlopezz26/decisionops/blob/main/README.md' },
        { name: 'Portable Windows x64 con recuperación de arranque en frío PostgreSQL 18.7', status: 'production_ready', evidence: 'Release v0.6.0 verificada con recuperación cold-start PG18.7 y suite multi-recurso.', evidenceUrl: 'https://github.com/alexanderlopezz26/decisionops/releases/tag/v0.6.0' },
        { name: 'Adaptador opcional Google OR-Tools CP-SAT', status: 'experimental', evidence: 'operations/cpsat_adapter.py disponible como backend opcional cuando OR-Tools está instalado.', evidenceUrl: 'https://github.com/alexanderlopezz26/decisionops/blob/main/docs/SOLVER_COMPARISON.md' }
      ],
      architecture: {
        pattern: 'Plataforma analítica y operativa Django con motores deterministas desacoplados y auditoría transaccional en PostgreSQL 18',
        components: ['Decision Center & API /api/v1/', 'Motor DP / Multi-Ventana B&B', 'Planificador Multi-Recurso (Restricciones Duras/Blandas)', 'Scenario Lab & Stress Monte Carlo', 'Calibración Walk-Forward', 'Conectores CSV/XLSX/Webhooks HMAC'],
        databases: ['PostgreSQL 18.7+ (transacciones, locks y auditoría)', 'SQLite (pruebas offline)'],
        apis: ['/api/v1/cases/', '/api/v1/imports/', '/api/v1/simulations/', '/api/v1/resource-plan/', '/api/v1/scenario-lab/', '/api/v1/calibration/', '/api/v1/connectors/{id}/webhook/'],
        protocols: ['HTTP/REST + CSRF', 'Webhook HMAC-SHA256', 'CSV / Excel (.xlsx)', 'ServiceNow / Jira REST'],
        flowSteps: ['Ingesta CSV / Webhook', 'Recursos y Turnos', 'Comparación de Solvers', 'Escenarios What-If', 'Aprobación de Cola', 'Auditoría Real vs Plan']
      },
      screenshots: [
        { feature: 'Comparación de políticas y simulaciones', src: 'assets/screenshots/decisionops-simulations.webp', alt: 'Vista de simulaciones de DecisionOps para comparar FIFO, Weighted y SLA-Aware', caption: 'Congelamiento de snapshots de backlog para comparar políticas sobre capacidad y horizonte.', theme: 'dark' },
        { feature: 'Importación CSV y validación de esquema', src: 'assets/screenshots/decisionops-imports.webp', alt: 'Pantalla de importación de backlog en DecisionOps', caption: 'Carga idempotente de backlogs con detección de rechazos y mapeo reutilizable.', theme: 'dark' },
        { feature: 'Tablero operativo principal', src: 'assets/screenshots/decisionops-home.webp', alt: 'Tablero operativo principal de DecisionOps', caption: 'Supervisión de backlog, colas de trabajo y estado del sistema.', theme: 'dark' }
      ],
      walkthrough: [
        { step: 1, title: 'Importa o carga un backlog realista', detail: 'Sube un CSV/XLSX con mapeo de columnas o usa el botón de muestra en 1 clic sin modificar datos externos.', screenshotIndex: 1, verifiedRoute: '/imports/' },
        { step: 2, title: 'Congela un snapshot y compara políticas', detail: 'Evalúa FIFO, Weighted y SLA-Aware junto con selección exacta 0/1 en un horizonte configurable.', screenshotIndex: 0, verifiedRoute: '/simulations/' },
        { step: 3, title: 'Ejecuta sensibilidad What-If y recursos', detail: 'Simula ausencias, cambios de turno o variaciones de capacidad (-20%..+20%) manteniendo cero violaciones duras.', screenshotIndex: 0, verifiedRoute: '/decision-center/' },
        { step: 4, title: 'Publica la cola y audita resultados reales', detail: 'Registra incumplimientos, motivos de brecha y alimenta el backtesting cronológico sin mezcla con benchmarks.', screenshotIndex: 2, verifiedRoute: '/api/v1/calibration/' }
      ],
      downloadableSample: {
        label: 'Descargar backlog CSV compatible con DecisionOps (8 casos)',
        file: 'demo/samples/decisionops-backlog.csv',
        format: 'CSV',
        description: 'Archivo CSV de 7 columnas (incluyendo status) listo para importar en DecisionOps.'
      },
      versionComparison: [
        { version: 'v0.4.1', scope: 'Políticas SLA + DP 0/1 + ES/EN', keyChanges: 'Simulador comparativo, evaluación UCI ServiceNow, portable Windows x64.', distribution: 'ZIP verificado (28.4 MB)' },
        { version: 'v0.5.0', scope: 'What-If en vivo + modo demo + UI navy', keyChanges: 'Slider What-If, acceso demo, rate limiting 429, contraste WCAG AA y cero overflow móvil.', distribution: 'ZIP verificado (28.4 MB)' },
        { version: 'v0.6.0', scope: 'Plataforma multi-recurso y escenarios', keyChanges: 'Planificador multi-recurso, Branch-and-Bound multi-ventana, Scenario Lab, calibración walk-forward, conectores HMAC/XLSX y recuperación PG18.7.', distribution: 'ZIP portable verificado + SHA-256' }
      ],
      adrs: [
        { id: 'ADR-DEC-01', title: 'Separar estrictamente restricciones duras y preferencias blandas', decision: 'Garantizar hard_violations = 0 generando siempre un plan parcial válido con diagnóstico explícito de conflictos.', context: 'Un solver que falla por completo ante una sola restricción imposible deja al coordinador sin plan operable.', tradeoff: 'Exige clasificar cada regla del dominio, pero hace el plan confiable y explicable.' },
        { id: 'ADR-DEC-02', title: 'Evaluación walk-forward cronológica sin fuga futura', decision: 'Calibrar distribuciones solo con casos cerrados antes del punto de corte y separar real_operations de dataset_benchmark.', context: 'Entrenar con datos futuros infla artificialmente la cobertura P90 y engaña sobre el riesgo SLA.', tradeoff: 'Requiere historial mínimo para calibrar, evitando métricas engañosas.' }
      ],
      docs: [
        { label: 'README (ES)', url: 'https://github.com/alexanderlopezz26/decisionops/blob/main/README.md' },
        { label: 'README (EN)', url: 'https://github.com/alexanderlopezz26/decisionops/blob/main/README.en.md' },
        { label: 'ARCHITECTURE.md', url: 'https://github.com/alexanderlopezz26/decisionops/blob/main/ARCHITECTURE.md' },
        { label: 'SOLVER_COMPARISON.md', url: 'https://github.com/alexanderlopezz26/decisionops/blob/main/docs/SOLVER_COMPARISON.md' },
        { label: 'UNCERTAINTY_CALIBRATION.md', url: 'https://github.com/alexanderlopezz26/decisionops/blob/main/docs/UNCERTAINTY_CALIBRATION.md' },
        { label: 'SECURITY.md', url: 'https://github.com/alexanderlopezz26/decisionops/blob/main/SECURITY.md' }
      ],
      sources: [],
      links: [
        { label: 'Ficha técnica completa', url: 'products/decisionops.html' },
        { label: 'Repositorio GitHub', url: 'https://github.com/alexanderlopezz26/decisionops' }
      ],
      history: []
    },
    {
      id: 'inventario',
      slug: 'inventoryops',
      pageUrl: 'products/inventoryops.html',
      repo: 'alexanderlopezz26/InventoryOps',
      name: 'InventoryOps',
      version: 'v2.1.1',
      highlight: '0 deps npm / Libro inmutable SQLite + FEFO + Croston-SBA',
      tags: ['nodejs', 'optimizacion'],
      problem: 'Pequeños almacenes y operaciones de distribución usan hojas de cálculo que pierden trazabilidad de lotes/caducidades, corrompen saldos por ediciones directas y compran sin considerar MOQ, variabilidad del proveedor ni demanda intermitente.',
      users: ['Encargados de almacén y picking', 'Compradores y planeadores de abastecimiento', 'Administradores de operaciones en sitio'],
      description: 'Aplicación local-first de gestión operativa de inventarios, almacén físico, trazabilidad por lotes/series (FEFO/FIFO), escaneo HID GTIN/GS1-128, pronóstico de demanda intermitente (Croston-SBA/MA28/SES) y optimización de compras multi-restricción construida con Node.js 24 LTS y node:sqlite nativo con cero dependencias npm.',
      technology: 'Node.js 24 LTS (ESM puro, 0 deps npm), node:sqlite WAL v2, SVG nativo, Gzip dinámico, Docker.',
      study: 'Explora el libro mayor inmutable con tabla materializada stock_current (trigger AFTER INSERT), trazabilidad FEFO en traceability.mjs, evaluación cronológica en forecasting.mjs y el optimizador multi-restricción en optimization.mjs.',
      limitations: 'Persistencia orientada a nodo único o volumen persistente SQLite WAL (ver docs/SQLITE_CONCURRENCY_AND_SCALING.md para límites de concurrencia). El parser GTIN/GS1-128 es local básico sin certificación oficial GS1. La lectura por cámara (BarcodeDetector) es progresiva y opcional.',
      runtime: 'Node.js 24 LTS / Docker / Windows x64 portable.',
      remote: 'https://github.com/alexanderlopezz26/InventoryOps',
      git: { branch: 'main', commit: null, cachedRef: 'origin/main', cached: null, relation: 'Coinciden' },
      remoteEvidence: 'Repositorio público con CI Node 24 en verde (44 pruebas automatizadas) y release portable v2.1.0.',
      oldStatus: 'Publicado en GitHub con 0 dependencias externas.',
      testsEvidence: 'node --test (43 pruebas: libro inmutable, FEFO, GS1-128, pronóstico, optimizador, respaldos SHA-256, concurrencia).',
      install: 'Sin dependencias externas (solo Node.js 24 LTS)',
      run: 'npm start',
      tests: 'npm test',
      demoBadge: 'Demo local SQLite con catálogo sintético precargable',
      demoGuide: 'Ejecuta npm start (o InventoryOps.exe del ZIP portable), abre http://127.0.0.1:4310 y activa la precarga del catálogo operativo de ejemplo (o el acceso demo con INVENTORYOPS_DEMO_MODE=1) para probar movimientos FEFO, gráficos SVG por SKU, pronóstico y simulador.',
      verificationMatrix: [
        { name: 'Libro mayor inmutable SQLite WAL v2 con stock_current O(1) y transacciones BEGIN IMMEDIATE', status: 'real_service', evidence: 'inventory.mjs verificado sobre motor SQLite WAL real bajo contención concurrente en CI.', evidenceUrl: 'https://github.com/alexanderlopezz26/InventoryOps/blob/main/inventory.mjs' },
        { name: 'Trazabilidad de lotes, números de serie, asignación FEFO/FIFO y alertas de caducidad', status: 'automated', evidence: 'traceability.mjs + sub-libros lot_ledger y serial_events verificados en CI.', evidenceUrl: 'https://github.com/alexanderlopezz26/InventoryOps/blob/main/traceability.mjs' },
        { name: 'Parser local GTIN-8/12/13/14 y GS1-128 para lectores HID de teclado', status: 'automated', evidence: 'barcode.mjs + endpoint /api/v1/parse-barcode (parser local sin certificación GS1).', evidenceUrl: 'https://github.com/alexanderlopezz26/InventoryOps/blob/main/barcode.mjs' },
        { name: 'Pronóstico cronológico (Naive, Seasonal 7d, MA28, Croston-SBA, SES) y simulador diario', status: 'automated', evidence: 'forecasting.mjs + simulator.mjs + estudio cronológico UCI Online Retail.', evidenceUrl: 'https://github.com/alexanderlopezz26/InventoryOps/blob/main/forecasting.mjs' },
        { name: 'Optimizador multi-restricción (MOQ, presupuesto, capacidad) con bandeja de aprobación explícita', status: 'automated', evidence: 'optimization.mjs (nunca dispara órdenes automáticas sin aprobación).', evidenceUrl: 'https://github.com/alexanderlopezz26/InventoryOps/blob/main/optimization.mjs' },
        { name: 'Centro de control SSR ES/EN, gráfico interactivo por SKU y tema segmentado responsive', status: 'manual', evidence: 'Auditado visualmente con Playwright en 360px–1440px claro/oscuro.', evidenceUrl: 'https://github.com/alexanderlopezz26/InventoryOps/blob/main/README.md' },
        { name: 'Cero dependencias npm, respaldos SHA-256 verificables y portable Windows x64', status: 'production_ready', evidence: 'Release v2.1.0 con Node 24 embebido, WebView2 launcher y CI verde.', evidenceUrl: 'https://github.com/alexanderlopezz26/InventoryOps/releases/tag/v2.1.0' },
        { name: 'Escaneo por cámara de navegador (BarcodeDetector API)', status: 'experimental', evidence: 'Mejora progresiva desactivada por defecto (INVENTORYOPS_ALLOW_CAMERA=1).', evidenceUrl: 'https://github.com/alexanderlopezz26/InventoryOps/blob/main/README.md' }
      ],
      architecture: {
        pattern: 'Servidor HTTP nativo Node.js 24 ESM + SSR HTML sin dependencias externas sobre libro mayor inmutable SQLite WAL',
        components: ['Servidor HTTP, Auth scrypt & API /api/v1/', 'Libro Mayor Inmutable + Trazabilidad FEFO/Serial', 'Almacén Físico, Picking y Parser GTIN/GS1-128', 'Scorecards de Proveedores y Abastecimiento', 'Pronóstico Croston-SBA + Optimizador + Simulador', 'Integraciones Desacopladas (CSV, Excel XML, ERP, POS)'],
        databases: ['SQLite WAL v2 (node:sqlite nativo)', 'Respaldos verificados con SHA-256'],
        apis: ['/api/v1/lookup', '/api/v1/parse-barcode', '/api/v1/products', '/api/v1/stock', '/api/v1/lots', '/api/v1/expiring', '/api/v1/movements', '/api/v1/orders', '/api/v1/suppliers'],
        protocols: ['HTTP/REST JSON + CSRF', 'GTIN / GS1-128 HID', 'CSV / SpreadsheetML (.xls)', 'Odoo / ERPNext / POS Adapters'],
        flowSteps: ['Escaneo HID / CSV', 'Libro Inmutable WAL', 'Stock O(1) y FEFO', 'Pronóstico ADI/CV2', 'Bandeja Reposición', 'Respaldo SHA-256']
      },
      screenshots: [
        { feature: 'Centro de control y demanda interactiva', src: 'assets/screenshots/inventoryops-dashboard.webp', alt: 'Panel principal de InventoryOps con KPIs, gráfico SVG por SKU y actividad reciente', caption: 'KPIs operativos, gráfico SVG interactivo de demanda diaria y libro de movimientos.', theme: 'dark' },
        { feature: 'Análisis ABC y riesgo de inventario', src: 'assets/screenshots/inventoryops-analysis.webp', alt: 'Pantalla de análisis ABC y pronóstico en InventoryOps', caption: 'Clasificación ABC, cobertura y alertas de quiebre o sobrestock.', theme: 'dark' },
        { feature: 'Planificación y reposición de compras', src: 'assets/screenshots/inventoryops-planning.webp', alt: 'Pantalla de planificación de compras en InventoryOps', caption: 'Proyección de escenarios y presupuesto bajo restricciones de compra.', theme: 'dark' }
      ],
      walkthrough: [
        { step: 1, title: 'Registra movimientos con integridad contable', detail: 'Cada entrada, salida o transferencia queda en ledger/lot_ledger; ningún saldo puede sobrescribirse manualmente.', screenshotIndex: 0, verifiedRoute: '/api/v1/movements' },
        { step: 2, title: 'Supervisa demanda por SKU y alertas', detail: 'Cambia de producto en el gráfico SVG sin recargar la página y detecta lotes próximos a vencer.', screenshotIndex: 0, verifiedRoute: '/api/v1/expiring' },
        { step: 3, title: 'Evalúa modelos de pronóstico sin fuga temporal', detail: 'Compara Naive, MA28, Croston-SBA y SES según comportamiento ADI/CV2 y variabilidad de plazo del proveedor.', screenshotIndex: 1, verifiedRoute: '/pronostico' },
        { step: 4, title: 'Optimiza compras y aprueba explícitamente', detail: 'Revisa recomendaciones con MOQ, múltiplos y presupuesto antes de autorizar cualquier orden de compra.', screenshotIndex: 2, verifiedRoute: '/reposicion' }
      ],
      downloadableSample: {
        label: 'Descargar lote de movimientos con lotes FEFO (CSV)',
        file: 'demo/samples/inventoryops-movements.csv',
        format: 'CSV',
        description: 'Movimientos sintéticos de entrada y despacho con códigos de lote y fechas de caducidad.'
      },
      versionComparison: [
        { version: 'v1.6.1', scope: 'Libro inmutable + ABC + ES/EN', keyChanges: 'Node 24 cero dependencias, respaldos SHA-256, portable Windows x64.', distribution: 'ZIP verificado (35.0 MB)' },
        { version: 'v1.7.0', scope: 'Stock O(1) + gráfico SKU + modo demo', keyChanges: 'Tabla materializada stock_current, gzip+ETag, selector SKU SVG y UI segmentada.', distribution: 'ZIP verificado (35.0 MB)' },
        { version: 'v2.1.0', scope: 'Trazabilidad FEFO, SSCC-18, Centro de Alertas y abastecimiento', keyChanges: 'Lotes/series FEFO, picking, conteos cíclicos, parser GTIN/GS1-128/SSCC-18, centro /alertas, scorecards de proveedores, simulador y conectores con retry transaccional.', distribution: 'ZIP portable verificado + SHA-256' }
      ],
      adrs: [
        { id: 'ADR-INV-01', title: 'Cero dependencias npm usando Node.js 24 y node:sqlite nativo', decision: 'Implementar servidor HTTP, scrypt, SQLite WAL, SVG y Excel XML exclusivamente con módulos estándar de Node 24.', context: 'Las cadenas de suministro npm añaden vulnerabilidades frecuentes y rompen builds portables offline.', tradeoff: 'Exige diseñar utilidades propias bien probadas, logrando superficie de ataque mínima y arranque instantáneo.' },
        { id: 'ADR-INV-02', title: 'Tabla materializada stock_current mantenida por trigger SQLite', decision: 'Mantener saldos vigentes en O(1) mediante trigger AFTER INSERT sobre el libro mayor inmutable.', context: 'Recalcular SUM(qty) sobre todo el historial degrada el rendimiento a medida que crecen los movimientos.', tradeoff: 'Conserva auditoría inmutable completa sin sacrificar velocidad de consulta en pantalla.' }
      ],
      docs: [
        { label: 'README (ES)', url: 'https://github.com/alexanderlopezz26/InventoryOps/blob/main/README.md' },
        { label: 'README (EN)', url: 'https://github.com/alexanderlopezz26/InventoryOps/blob/main/README.en.md' },
        { label: 'ARCHITECTURE.md', url: 'https://github.com/alexanderlopezz26/InventoryOps/blob/main/ARCHITECTURE.md' },
        { label: 'SQLITE_CONCURRENCY_AND_SCALING.md', url: 'https://github.com/alexanderlopezz26/InventoryOps/blob/main/docs/SQLITE_CONCURRENCY_AND_SCALING.md' },
        { label: 'DEMAND_UNCERTAINTY.md', url: 'https://github.com/alexanderlopezz26/InventoryOps/blob/main/docs/DEMAND_UNCERTAINTY.md' },
        { label: 'SECURITY.md', url: 'https://github.com/alexanderlopezz26/InventoryOps/blob/main/SECURITY.md' }
      ],
      sources: [],
      links: [
        { label: 'Ficha técnica completa', url: 'products/inventoryops.html' },
        { label: 'Repositorio GitHub', url: 'https://github.com/alexanderlopezz26/InventoryOps' }
      ],
      history: []
    },
    {
      id: 'empaque',
      slug: 'autopack',
      pageUrl: 'products/autopack.html',
      repo: 'alexanderlopezz26/autopack',
      name: 'AutoPack',
      version: 'v1.2.1',
      highlight: 'Virtual Commissioning (13 escenarios) / Gemelo 3D + PackML + OEE',
      tags: ['python', 'scada'],
      problem: 'Validar lógica de control industrial, enclavamientos de sensores, tiempos de ciclo OEE y diagnóstico de fallos directamente sobre maquinaria física es costoso, lento y riesgoso para operadores y equipos.',
      users: ['Ingenieros de automatización y puesta en marcha (commissioning)', 'Operadores HMI/SCADA y mantenimiento', 'Ingenieros de calidad y trazabilidad industrial'],
      description: 'Plataforma local de ingeniería industrial y virtual commissioning para una celda automatizada de emplayado y clasificación de cajas: máquina de estados discreta (16 estados de secuencia + 6 terminales) con mapeo ISA-TR88/PackML, Gemelo Digital 3D sincronizado 1:1 con mapa GPIO ESP32, 13 escenarios deterministas de commissioning, OEE real, inspección visual OpenCV/TensorFlow CPU y adaptadores OPC UA / MQTT TLS.',
      technology: 'Python 3.14, HTML5/Canvas2D 3D/JS modular, OpenCV, TensorFlow CPU (Keras H5), SQLite, PostgreSQL 18, OPC UA, MQTT TLS.',
      study: 'Revisa los enclavamientos de la FSM en autopack/controlador.py, el mapeo PackML en autopack/packml.py, los 13 escenarios reproducibles en autopack/commissioning.py y la sincronización 1:1 del Gemelo 3D en hmi/digital-twin-3d.js.',
      limitations: 'La operación física sobre actuadores reales requiere compuerta de seguridad externa (el software no sustituye relés de seguridad hardware IEC 61508). En modo web/cloud opera como Gemelo Digital y consola SCADA sin puerto serie físico. Los indicadores MTBF/MTTR no inventan vida útil remanente (RUL).',
      runtime: 'Python 3.14 / Docker / Windows x64 portable.',
      remote: 'https://github.com/alexanderlopezz26/autopack',
      git: { branch: 'main', commit: null, cachedRef: 'origin/main', cached: null, relation: 'Coinciden' },
      remoteEvidence: 'Repositorio público con CI en verde (PostgreSQL 18 + Ruff + Bandit SAST + portable smoke test) y release v1.2.0.',
      oldStatus: 'Publicado en GitHub con suite de virtual commissioning.',
      testsEvidence: 'pytest (controlador FSM, PackML, 13 escenarios commissioning, OEE, VisionLine bridge, HMI, PostgreSQL) + Ruff + Bandit + node --check.',
      install: 'pip install --only-binary=:all: -r requirements-core.txt',
      run: 'python servidor_hmi.py --puerto 8876',
      tests: 'pytest tests -q',
      demoBadge: 'Demo simulada (Gemelo Digital 3D y Virtual Commissioning)',
      demoGuide: 'Ejecuta servidor_hmi.py (o AutoPack.exe), abre http://127.0.0.1:8876 y pulsa "Iniciar ciclo" o "Simular CSV" para observar las 6 etapas en vivo sobre el Gemelo Digital 3D, o carga demo/samples/autopack-centering-deadline.json en Diagnóstico para reproducir el timeout exacto en 64.100 s.',
      verificationMatrix: [
        { name: 'Controlador FSM discreto (16+6 estados) y mapeo estándar ISA-TR88.00.02 / PackML', status: 'automated', evidence: 'autopack/controlador.py + autopack/packml.py verificados por pytest.', evidenceUrl: 'https://github.com/alexanderlopezz26/autopack/blob/main/autopack/packml.py' },
        { name: 'Suite de Virtual Commissioning con 13 escenarios deterministas y huella SHA-256', status: 'automated', evidence: 'autopack/commissioning.py con resultados repetibles y auditoría de fidelidad del gemelo.', evidenceUrl: 'https://github.com/alexanderlopezz26/autopack/blob/main/autopack/commissioning.py' },
        { name: 'Cálculo real de OEE (Disponibilidad, Rendimiento, Calidad) y Pareto de paros/mantenimiento', status: 'automated', evidence: 'autopack/production_oee.py + autopack/maintenance.py (sin datos inventados).', evidenceUrl: 'https://github.com/alexanderlopezz26/autopack/blob/main/autopack/production_oee.py' },
        { name: 'Trazabilidad de calidad, retenciones y reinspección sobre PostgreSQL 18 real en CI', status: 'real_service', evidence: 'autopack/operations.py probado contra servicio real PostgreSQL 18 en GitHub Actions.', evidenceUrl: 'https://github.com/alexanderlopezz26/autopack/blob/main/.github/workflows/checks.yml' },
        { name: 'Contrato desacoplado de 8 pasos AutoPack <-> VisionLine Edge', status: 'automated', evidence: 'autopack/visionline_bridge.py probado en simulación autónoma y contrato HTTP.', evidenceUrl: 'https://github.com/alexanderlopezz26/autopack/blob/main/autopack/visionline_bridge.py' },
        { name: 'Firmware de referencia ESP32 + mapa de pines GPIO (IR1..IR7, SP, MB, ME, AL, HN, S1, ST)', status: 'hardware', evidence: 'firmware/CODIGO_BANDA_NUEVO.ino + emulador de banco MQTT TLS (bench_emulator).', evidenceUrl: 'https://github.com/alexanderlopezz26/autopack/blob/main/firmware/README.md' },
        { name: 'Gemelo Digital 3D en Canvas2D + consola HMI bilingüe claro/oscuro', status: 'manual', evidence: 'Verificado visualmente con Playwright en 360px–1440px sin dependencias CDN.', evidenceUrl: 'https://github.com/alexanderlopezz26/autopack/blob/main/hmi/digital-twin-3d.js' },
        { name: 'Portable Windows x64 (.NET 10 Tray + CPython 3.14.11) + Túnel Cloudflare PIN solo lectura', status: 'production_ready', evidence: 'Release v1.2.0 con ZIP verificado, expiración de sesión remota y self-test automatizado en CI.', evidenceUrl: 'https://github.com/alexanderlopezz26/autopack/releases/tag/v1.2.0' },
        { name: 'Inspección por webcam en vivo bajo iluminación no controlada', status: 'experimental', evidence: 'Dependiente de iluminación y calibración física; evaluación offline documentada en docs/vision-evaluation.md.', evidenceUrl: 'https://github.com/alexanderlopezz26/autopack/blob/main/docs/vision-evaluation.md' }
      ],
      architecture: {
        pattern: 'Servidor HTTP HMI local desacoplado de controlador FSM determinista con gemelo 3D y adaptadores IT/OT opcionales',
        components: ['HMI Web Responsive + Gemelo Digital 3D Canvas2D', 'Controlador Discreto (16+6 FSM) + PackML', 'Virtual Commissioning (13 escenarios)', 'OEE Real y Mantenimiento MTBF/MTTR', 'Inspección Visual OpenCV/Keras + Bridge VisionLine', 'Adaptadores OPC UA (RO) y MQTT TLS / ESP32'],
        databases: ['SQLite (diagnóstico local y CSV)', 'PostgreSQL 18 (órdenes y no conformidades opcional)'],
        apis: ['/api/estado', '/api/simular', '/api/commissioning', '/api/oee', '/api/maintenance', '/api/visionline', '/architecture'],
        protocols: ['HTTP/REST HMI', 'ISA-TR88 / PackML', 'OPC UA Read-Only Mirror', 'MQTT TLS (ESP32)', 'Cloudflare Quick Tunnel + PIN'],
        flowSteps: ['Sensores IR/SP o Replay', 'Controlador FSM + PackML', 'Gemelo 3D y HMI', 'Visión / VisionLine Bridge', 'OEE y Mantenimiento', 'PostgreSQL / OPC UA / MQTT']
      },
      screenshots: [
        { feature: 'HMI web, Gemelo Digital 3D y mapa GPIO ESP32', src: 'assets/screenshots/autopack-hmi-twin.webp', alt: 'Consola HMI de AutoPack en modo claro mostrando el Gemelo Digital 3D y pines ESP32', caption: 'Ensamble 3D interactivo sincronizado 1:1 con sensores IR1–IR7, actuadores y telemetría OEE.', theme: 'light' },
        { feature: 'Consola SCADA en modo oscuro de planta', src: 'assets/screenshots/autopack-hmi-dark.webp', alt: 'Consola HMI de AutoPack en modo oscuro para operación industrial', caption: 'Modo oscuro calibrado para cuartos de control con recorrido guiado de 6 etapas.', theme: 'dark' }
      ],
      walkthrough: [
        { step: 1, title: 'Controla el ciclo desde la HMI o CSV', detail: 'Inicia un ciclo interactivo o simula un lote CSV observando la transición en vivo de cada sensor y actuador.', screenshotIndex: 0, verifiedRoute: '/api/estado' },
        { step: 2, title: 'Inspecciona el Gemelo Digital 3D y banco ESP32', detail: 'Rota la celda en 3D con 4 presets de cámara y contrasta cada pin GPIO de CODIGO_BANDA_NUEVO.ino.', screenshotIndex: 0, verifiedRoute: '/' },
        { step: 3, title: 'Ejecuta Virtual Commissioning y replay determinista', detail: 'Corre los 13 escenarios estandarizados o reproduce una secuencia JSON exacta hasta el milisegundo del fallo.', screenshotIndex: 1, verifiedRoute: '/api/commissioning' },
        { step: 4, title: 'Analiza OEE real, paros y trazabilidad de calidad', detail: 'Filtra OEE por turno o lote, revisa Pareto de paros y gestiona retenciones/reinspecciones con PostgreSQL opcional.', screenshotIndex: 1, verifiedRoute: '/api/oee' }
      ],
      downloadableSample: {
        label: 'Descargar secuencia JSON de replay (stage_timeout 64.1 s)',
        file: 'demo/samples/autopack-centering-deadline.json',
        format: 'JSON',
        description: 'Secuencia sintética oficial para reproducir paso a paso un timeout en CENTRADO entre 64.099 s y 64.100 s.'
      },
      versionComparison: [
        { version: 'v1.0.1', scope: 'FSM 16+6 + HMI ES/EN + PostgreSQL calidad', keyChanges: 'Controlador discreto, replay JSON, comparación pareada de recetas y portable Windows x64.', distribution: 'ZIP verificado (529.7 MB)' },
        { version: 'v1.1.0', scope: 'Gemelo Digital 3D + OEE en vivo + UI premium', keyChanges: 'Ensamble 3D Canvas2D con mapa GPIO ESP32, telemetría OEE y control segmentado de tema.', distribution: 'ZIP verificado (529.7 MB)' },
        { version: 'v1.2.0', scope: 'Virtual Commissioning + PackML + Twin Fidelity + VisionLine bridge', keyChanges: '13 escenarios deterministas, ISA-TR88 PackML, invariantes de colisión y HUD del Gemelo 3D, contrato fail-safe AutoPack-VisionLine, OEE ISO 22400 y túnel endurecido.', distribution: 'ZIP portable verificado + SHA-256' }
      ],
      adrs: [
        { id: 'ADR-AP-01', title: 'Gemelo Digital 3D en Canvas2D puro sin dependencias WebGL/CDN', decision: 'Renderizar la proyección 3D isométrica/orbital en Canvas2D vanilla bajo CSP estricta.', context: 'Los entornos industriales offline no admiten CDNs ni librerías pesadas difíciles de auditar en paquetes portables.', tradeoff: 'Geometría simplificada frente a motores 3D pesados, pero carga instantánea, cero vulnerabilidades externas y 100% offline.' },
        { id: 'ADR-AP-02', title: 'Aislamiento estricto entre operación en vivo y replay diagnóstico', decision: 'Instanciar controladores y sensores frescos al ejecutar replays o comparaciones pareadas de recetas.', context: 'Ejecutar simulaciones sobre el controlador activo contaminaría el estado de la celda y los contadores OEE reales.', tradeoff: 'Duplica estado en memoria durante el diagnóstico, garantizando cero interferencia con la operación.' }
      ],
      docs: [
        { label: 'README (ES)', url: 'https://github.com/alexanderlopezz26/autopack/blob/main/README.md' },
        { label: 'README (EN)', url: 'https://github.com/alexanderlopezz26/autopack/blob/main/README.en.md' },
        { label: 'ARCHITECTURE.md', url: 'https://github.com/alexanderlopezz26/autopack/blob/main/ARCHITECTURE.md' },
        { label: 'virtual-commissioning.md', url: 'https://github.com/alexanderlopezz26/autopack/blob/main/docs/virtual-commissioning.md' },
        { label: 'vision-evaluation.md', url: 'https://github.com/alexanderlopezz26/autopack/blob/main/docs/vision-evaluation.md' },
        { label: 'SECURITY.md', url: 'https://github.com/alexanderlopezz26/autopack/blob/main/SECURITY.md' }
      ],
      sources: [],
      links: [
        { label: 'Ficha técnica completa', url: 'products/autopack.html' },
        { label: 'Repositorio GitHub', url: 'https://github.com/alexanderlopezz26/autopack' }
      ],
      history: []
    },
    {
      id: 'vision',
      slug: 'visionline-edge-qa',
      pageUrl: 'products/visionline-edge-qa.html',
      repo: 'alexanderlopezz26/Visionline-edge',
      name: 'VisionLine Edge QA',
      version: 'v0.10.1',
      highlight: 'Detector CPU v1/v2 (~1.39 ms/frame) / Plant & Dataset Studio + OPC 40100-1',
      tags: ['python', 'django', 'vision'],
      problem: 'Las líneas de manufactura necesitan inspección visual AOI determinista en CPU con trazabilidad auditable, control de deriva y revisión humana sin depender de GPUs costosas ni exponer imágenes de planta a la nube.',
      users: ['Operadores de estación AOI en línea', 'Ingenieros de visión y puesta en marcha de recetas', 'Equipos de calidad y control OT'],
      description: 'Estación local de inspección visual industrial en Django + PostgreSQL 18 con detector de anomalías en CPU (v1/v2 fotométrico + gradiente float32 entrenado solo con piezas normales), Estudio de Planta y Cámaras, Estudio de Datasets con bloqueo de fugas SHA-256/dHash, gobernanza de modelos con rollback en 1 clic, analítica de calidad/drift (PSI) e integración OPC 40100-1 / MQTT en dry-run seguro.',
      technology: 'Python 3.14–3.15, Django, NumPy, Pillow, PostgreSQL 18 / SQLite, Waitress, WhiteNoise, Docker.',
      study: 'Examina el detector float32 en visionline/vision.py, la prevención de fugas SHA-256/dHash en visionline/dataset_studio.py, las puertas de despliegue en model_governance.py y el contrato OPC 40100-1 en industrial_io.py.',
      limitations: 'El detector CPU asume piezas alineadas e iluminación controlada. El benchmark MVTec AD bottle (AUROC 0.9444, 83 imágenes, CC BY-NC-SA 4.0) es estrictamente académico no comercial. Los adaptadores USB UVC, RTSP y GigE GenICam registran explícitamente su estado de hardware no comisionado y las salidas PLC operan en dry-run por defecto.',
      runtime: 'Python 3.14–3.15 / Docker / Windows x64 portable.',
      remote: 'https://github.com/alexanderlopezz26/Visionline-edge',
      git: { branch: 'main', commit: null, cachedRef: 'origin/main', cached: null, relation: 'Coinciden' },
      remoteEvidence: 'Repositorio público con CI en verde (PostgreSQL 18 + Playwright Chromium E2E + Ruff + Bandit SAST) y release v0.10.0.',
      oldStatus: 'Publicado en GitHub con validación E2E y WCAG.',
      testsEvidence: 'pytest --cov=visionline + Playwright E2E + test_ui_accessibility (WCAG AA) + run_validation + Ruff + Bandit SAST.',
      install: 'pip install --only-binary=:all: -r requirements.txt',
      run: 'python manage.py migrate && python manage.py runserver 127.0.0.1:8000',
      tests: 'pytest -q',
      demoBadge: 'Demo local/sandbox con replays sintéticos y OT dry-run',
      demoGuide: 'Ejecuta VisionLine en modo SQLite zero-config (VISIONLINE_DB_ENGINE=sqlite) o abre VisionLine.exe, entra a la estación (/) para lanzar un replay o subir una imagen PNG/JPEG sin EXIF y observar el mapa de calor 16x16, luego explora /plant/, /datasets/ y /operations/.',
      verificationMatrix: [
        { name: 'Detector de anomalías en CPU v1/v2 (float32, caché ROI, fail-closed en corruptas)', status: 'automated', evidence: 'visionline/vision.py + benchmark MVTec AD bottle (AUROC 0.9444, 18.60 ms p95).', evidenceUrl: 'https://github.com/alexanderlopezz26/Visionline-edge/blob/main/visionline/vision.py' },
        { name: 'Validación multicondición con bloqueo de fugas SHA-256 + dHash entre splits', status: 'automated', evidence: 'visionline/validation_program.py + manage.py run_validation.', evidenceUrl: 'https://github.com/alexanderlopezz26/Visionline-edge/blob/main/visionline/validation_program.py' },
        { name: 'Gobernanza de modelos con compuertas (F1/Recall/FPR/FNR) y rollback en 1 clic', status: 'real_service', evidence: 'visionline/model_governance.py verificado contra PostgreSQL 18 real y Playwright E2E en CI.', evidenceUrl: 'https://github.com/alexanderlopezz26/Visionline-edge/blob/main/.github/workflows/ci.yml' },
        { name: 'Loopback OPC 40100-1 (Machine Vision) y MQTT con cola offline y auditoría dry-run', status: 'automated', evidence: 'visionline/industrial_io.py probado en loopback local sin actuar sobre PLC físico.', evidenceUrl: 'https://github.com/alexanderlopezz26/Visionline-edge/blob/main/visionline/industrial_io.py' },
        { name: 'Estación HMI, heatmap 16x16, contraste WCAG 2.2 AA y navegación responsive', status: 'manual', evidence: 'Playwright Chromium E2E + test_ui_accessibility.py + auditoría visual 360px–1440px.', evidenceUrl: 'https://github.com/alexanderlopezz26/Visionline-edge/blob/main/tests/test_ui_accessibility.py' },
        { name: 'Portable Windows x64 (VisionLine.exe) + subida EXIF-free con rate limiting 429', status: 'production_ready', evidence: 'Release v0.10.0 verificada + CI completo sobre PostgreSQL 18.', evidenceUrl: 'https://github.com/alexanderlopezz26/Visionline-edge/releases/tag/v0.10.0' },
        { name: 'Adaptadores de cámara física USB UVC, RTSP y GigE Vision / GenICam', status: 'implemented', evidence: 'visionline/camera_adapters.py con sonda y verificación óptica; hardware físico no comisionado en laboratorio.', evidenceUrl: 'https://github.com/alexanderlopezz26/Visionline-edge/blob/main/docs/industrial-validation.md' }
      ],
      architecture: {
        pattern: 'Estación edge Django con motor de inferencia determinista NumPy/Pillow, gobernanza de recetas y capa OT dry-run',
        components: ['Estación HMI + Heatmap 16x16 Canvas', 'Detector Anomalías CPU v1/v2 + ROIs', 'Plant & Camera Commissioning Studio', 'Dataset Studio (SHA-256/dHash + ZIP)', 'Model Governance & Drift (PSI)', 'Industrial IO (OPC 40100-1 / MQTT)'],
        databases: ['PostgreSQL 18 (inspecciones, modelos, datasets y auditoría)', 'SQLite (zero-config local)'],
        apis: ['/api/v1/inspections/', '/api/v1/station/status/', '/api/v1/plant/profiles/', '/api/v1/plant/recipes/', '/api/v1/datasets/', '/api/v1/industrial/status/', '/api/v1/operations/summary/'],
        protocols: ['HTTP/REST + CSRF', 'OPC 40100-1 (Machine Vision)', 'MQTT con cola offline', 'UVC / RTSP / GigE Adapters (simulado/dry-run)'],
        flowSteps: ['Captura / Upload EXIF-free', 'Máscaras ROI + Detector CPU', 'Decisión y Heatmap 16x16', 'Entrega OT (dry-run/ACK)', 'Revisión HITL y Drift PSI', 'Dataset & Gobernanza']
      },
      screenshots: [
        { feature: 'Estación AOI y mapa de calor', src: 'assets/screenshots/visionline-station.webp', alt: 'Estación de inspección visual VisionLine Edge QA con control de replay y evidencia', caption: 'Control de estación, subida directa sin EXIF, decisión de máquina y trazabilidad de entregas.', theme: 'light' },
        { feature: 'Estudio de planta, cámaras y recetas ROI', src: 'assets/screenshots/visionline-plant.webp', alt: 'Estudio de planta y recetas de VisionLine Edge QA', caption: 'Jerarquía Planta -> Línea -> Estación, perfiles de cámara y gobernanza de modelos.', theme: 'light' },
        { feature: 'Historial de replays y auditoría', src: 'assets/screenshots/visionline-replays.webp', alt: 'Historial de replays de inspección en VisionLine Edge QA', caption: 'Consulta reproducible de lotes ejecutados con exportación CSV/JSONL.', theme: 'light' }
      ],
      walkthrough: [
        { step: 1, title: 'Ejecuta un replay o sube una imagen de prueba', detail: 'Limpia metadatos EXIF al vuelo, evalúa el detector en CPU y despliega el mapa de calor 16x16.', screenshotIndex: 0, verifiedRoute: '/' },
        { step: 2, title: 'Configura planta, zonas ROI y compuertas', detail: 'Define regiones normalizadas [0..1], verifica calidad óptica y exige métricas mínimas antes de activar un modelo.', screenshotIndex: 1, verifiedRoute: '/plant/' },
        { step: 3, title: 'Curación de datasets sin fugas', detail: 'Bloquea duplicados exactos y cercanos (SHA-256 + dHash) entre particiones y requiere aprobación de ingeniería.', screenshotIndex: 1, verifiedRoute: '/datasets/' },
        { step: 4, title: 'Supervisa turnos, Pareto y deriva (PSI)', detail: 'Revisa historial de replays, excepciones HITL y comandos OT en modo dry-run auditado.', screenshotIndex: 2, verifiedRoute: '/operations/' }
      ],
      downloadableSample: {
        label: 'Descargar manifiesto de inspección y ROIs (JSON)',
        file: 'demo/samples/visionline-inspection-manifest.json',
        format: 'JSON',
        description: 'Ejemplo reproducible con zonas ROI normalizadas, umbral congelado (0.60) y puntuaciones de piezas.'
      },
      versionComparison: [
        { version: 'v0.7.1', scope: 'Detector CPU + MVTec AD + HITL + ES/EN', keyChanges: 'Estación AOI, replay determinista, benchmark reproducible y portable Windows x64.', distribution: 'ZIP verificado (44.9 MB)' },
        { version: 'v0.8.0', scope: 'Upload EXIF-free + rate limit + WCAG AA', keyChanges: 'Subida directa PNG/JPEG, guía 3 pasos, control segmentado de tema y pruebas matemáticas de contraste.', distribution: 'ZIP verificado (44.9 MB)' },
        { version: 'v0.10.0', scope: 'Plataforma configurable de visión industrial', keyChanges: 'Detector v2 + estrés focus/exposure, descubrimiento de dispositivos, anotador visual de datasets, gobernanza con rollback, PSI y self-test OPC 40100-1.', distribution: 'ZIP portable verificado + SHA-256' }
      ],
      adrs: [
        { id: 'ADR-VL-01', title: 'Entrenamiento solo con piezas normales y umbral congelado', decision: 'Calibrar el modelo v1/v2 exclusivamente sobre piezas conformes y congelar el umbral antes de evaluar test.', context: 'En planta los defectos nuevos son impredecibles y ajustar el umbral mirando test sobreestima el rendimiento.', tradeoff: 'Sensible a cambios bruscos de iluminación (mitigado por monitor PSI), pero detecta defectos inéditos sin ejemplos previos.' },
        { id: 'ADR-VL-02', title: 'Salidas OT en dry-run por defecto con auditoría de ACK', decision: 'Ejecutar comandos OPC 40100-1 y PLC en dry-run salvo habilitación explícita, trazando cada reintento.', context: 'Un error de configuración en software de inspección no debe accionar rechazadores neumáticos inesperadamente.', tradeoff: 'Exige paso explícito de comisionado antes de línea real, eliminando actuaciones accidentales.' }
      ],
      docs: [
        { label: 'README (ES)', url: 'https://github.com/alexanderlopezz26/Visionline-edge/blob/main/README.md' },
        { label: 'README (EN)', url: 'https://github.com/alexanderlopezz26/Visionline-edge/blob/main/README.en.md' },
        { label: 'ARCHITECTURE.md', url: 'https://github.com/alexanderlopezz26/Visionline-edge/blob/main/ARCHITECTURE.md' },
        { label: 'industrial-platform.md', url: 'https://github.com/alexanderlopezz26/Visionline-edge/blob/main/docs/industrial-platform.md' },
        { label: 'industrial-validation.md', url: 'https://github.com/alexanderlopezz26/Visionline-edge/blob/main/docs/industrial-validation.md' },
        { label: 'SECURITY.md', url: 'https://github.com/alexanderlopezz26/Visionline-edge/blob/main/SECURITY.md' }
      ],
      sources: [],
      links: [
        { label: 'Ficha técnica completa', url: 'products/visionline-edge-qa.html' },
        { label: 'Repositorio GitHub', url: 'https://github.com/alexanderlopezz26/Visionline-edge' }
      ],
      history: []
    },
    {
      id: 'portfoliolab',
      slug: 'portfoliolab',
      pageUrl: 'products/portfoliolab.html',
      repo: 'alexanderlopezz26/portfolio-lab',
      name: 'PortfolioLab',
      version: 'v0.5.2',
      highlight: 'Hub 100% offline / Health Center + Atlas AST + Academia interactiva',
      tags: ['nodejs', 'python'],
      problem: 'Los portafolios técnicos tradicionales son listas estáticas de enlaces sin evidencia verificable de salud CI, integridad de releases, arquitectura real ni laboratorios reproducibles para evaluar las decisiones de ingeniería.',
      users: ['Reclutadores técnicos y líderes de ingeniería', 'Evaluadores de arquitectura y seguridad', 'Estudiantes y desarrolladores que exploran los algoritmos del ecosistema'],
      description: 'Hub de ingeniería y centro de inteligencia del ecosistema de 6 proyectos, 100% estático, zero-dependency y completamente funcional offline (file://, GitHub Pages y ZIP portable). Reúne páginas técnicas independientes por producto, Project Health Center alimentado por manifiestos generados en GitHub Actions, registro verificable de releases con SHA-256, Atlas de Arquitectura generado por análisis estático AST/ESM, Academia con simuladores interactivos y lanzador Windows en PowerShell 7.',
      technology: 'HTML5, CSS3 semántico, Vanilla JavaScript (0 deps), Python 3 AST, Node.js 24 LTS scripts, PowerShell 7.',
      study: 'Revisa el analizador estático sin ejecución en scripts/build-atlas.py (que omite literales, comentarios y secretos), el recolector de salud y verificación HTTP de releases en scripts/collect-ecosystem-health.mjs, y la validación CSP/privacidad en tests/.',
      limitations: 'La telemetría de GitHub se actualiza mediante GitHub Actions (programado semanalmente o bajo demanda) y se almacena como manifiesto estático para funcionar offline sin exponer tokens; la UI siempre muestra la fecha exacta y alerta si el manifiesto envejece. El lanzador PowerShell (ABRIR-PORTAFOLIO.cmd) está diseñado para Windows con PowerShell 7.',
      runtime: 'Navegador moderno 100% offline / GitHub Pages / Windows x64 portable.',
      remote: 'https://github.com/alexanderlopezz26/portfolio-lab',
      git: { branch: 'main', commit: null, cachedRef: 'origin/main', cached: null, relation: 'Coinciden' },
      remoteEvidence: 'Publicado en vivo en GitHub Pages (HTTPS enforced) con CI en verde, SBOM CycloneDX 1.5, atestación SLSA y release v0.5.1.',
      oldStatus: 'Publicado en GitHub Pages y Releases.',
      testsEvidence: 'node --test (catálogo, privacidad, salud, releases, Atlas AST, Academia, i18n) + smoke-browser Edge desktop/mobile + PowerShell launcher test.',
      install: 'Sin dependencias externas (Node.js 24 LTS + Python 3.11+ solo para scripts de regeneración)',
      run: 'Abre index.html en tu navegador o ejecuta ABRIR-PORTAFOLIO.cmd',
      tests: 'npm test && node scripts/smoke-browser.mjs <ruta-msedge> desktop',
      demoBadge: 'Sitio estático 100% offline y live en GitHub Pages',
      demoGuide: 'No requiere instalación: navega directamente desde index.html (en GitHub Pages o descomprimiendo PortfolioLab-portable-x64.zip), explora las 6 fichas técnicas en products/, el Atlas interactivo en atlas.html, el Project Health Center, los checksums de releases y los laboratorios de Academia.',
      verificationMatrix: [
        { name: 'Catálogo de 6 productos y 6 páginas técnicas independientes 100% offline', status: 'automated', evidence: 'index.html + products/*.html + demo/catalog.js verificados por tests/ecosystem.test.mjs.', evidenceUrl: 'https://github.com/alexanderlopezz26/portfolio-lab/blob/main/tests/ecosystem.test.mjs' },
        { name: 'Project Health Center, SBOM CycloneDX 1.5 y verificación HTTP real de releases/SHA-256', status: 'real_service', evidence: 'scripts/collect-ecosystem-health.mjs verificado contra GitHub REST API y descargas HTTP reales.', evidenceUrl: 'https://github.com/alexanderlopezz26/portfolio-lab/blob/main/scripts/collect-ecosystem-health.mjs' },
        { name: 'Atlas de Arquitectura AST/ESM multi-proyecto con garantías de privacidad y ecosistema compartido', status: 'automated', evidence: 'scripts/build-atlas.py + tests/atlas.test.mjs verificando 0 fugas de literales, secretos o rutas.', evidenceUrl: 'https://github.com/alexanderlopezz26/portfolio-lab/blob/main/scripts/build-atlas.py' },
        { name: 'Academia con 6 rutas, 3 simuladores reproducibles y respaldo/importación JSON v1', status: 'automated', evidence: 'academy*.js + optimization.js contrastado contra oráculo exhaustivo en tests/academy.test.mjs.', evidenceUrl: 'https://github.com/alexanderlopezz26/portfolio-lab/blob/main/tests/academy.test.mjs' },
        { name: 'Lanzador interactivo Windows (PowerShell 7) con detección de runtimes y puertos', status: 'automated', evidence: 'scripts/portfolio.ps1 + scripts/test-launcher.ps1 validado en CI windows-latest.', evidenceUrl: 'https://github.com/alexanderlopezz26/portfolio-lab/blob/main/scripts/test-launcher.ps1' },
        { name: 'UI editorial responsive (360px–1440px), bilingüe ES/EN y revelado circular de tema', status: 'manual', evidence: 'Smoke Edge headless desktop/mobile + auditoría visual Playwright claro y oscuro.', evidenceUrl: 'https://github.com/alexanderlopezz26/portfolio-lab/blob/main/scripts/smoke-browser.mjs' },
        { name: 'Publicación en GitHub Pages + paquete portable ZIP con guard anti-artefactos internos', status: 'production_ready', evidence: 'deploy-pages.yml + crear_portable_windows.ps1 + release v0.5.1 con SBOM CycloneDX y atestación SLSA verificada.', evidenceUrl: 'https://github.com/alexanderlopezz26/portfolio-lab/releases/tag/v0.5.1' }
      ],
      architecture: {
        pattern: 'Aplicación estática multipágina zero-dependency con manifiestos precompilados por scripts Node 24 y Python AST',
        components: ['Hub Editorial (index.html + app.js)', '6 Páginas Técnicas Independientes (products/*.html)', 'Project Health Center & Releases Registry', 'Architecture Atlas AST/ESM (atlas.html + atlas.js)', 'Academia Interactiva y Simuladores (academy*.js)', 'Lanzador PowerShell 7 y Empaquetado Portable'],
        databases: ['Manifiestos estáticos JSON/JS (demo/*.js, demo/*.json)', 'localStorage del navegador con respaldo JSON'],
        apis: ['Zero runtime APIs (CSP connect-src \'none\')', 'GitHub REST API solo en CI (update-ecosystem-health.yml)'],
        protocols: ['file:// Offline First', 'HTTPS + CSP estricta + HSTS (_headers)', 'Sitemap XML & Open Graph'],
        flowSteps: ['6 Repositorios GitHub', 'CI Collector + Python AST', 'Manifiestos Estáticos', 'Hub + 6 Páginas + Atlas', 'Academia Offline', 'GitHub Pages / Portable ZIP']
      },
      screenshots: [
        { feature: 'Hub editorial y catálogo offline', src: 'assets/screenshots/portfoliolab-hub.webp', alt: 'Vista principal del hub editorial de PortfolioLab con catálogo y controles de apariencia', caption: 'Exploración de productos con filtros por stack, control segmentado de tema y navegación accesible.', theme: 'light' },
        { feature: 'Atlas de arquitectura interactivo', src: 'assets/screenshots/portfoliolab-atlas.webp', alt: 'Atlas de arquitectura interactivo de PortfolioLab mostrando capas y dependencias', caption: 'Visualización SVG por capas, relaciones, flujo, secuencia y tecnologías compartidas sin exponer código.', theme: 'light' }
      ],
      walkthrough: [
        { step: 1, title: 'Compara los 6 productos desde el Hub', detail: 'Filtra por dominio o stack, revisa métricas verificadas y salta a cualquier ficha técnica independiente.', screenshotIndex: 0, verifiedRoute: 'index.html' },
        { step: 2, title: 'Audita salud CI y releases verificables', detail: 'Comprueba último commit, estado de CI, documentación 6/6, SHA-256 reales y frescura del manifiesto estático.', screenshotIndex: 0, verifiedRoute: 'index.html#salud' },
        { step: 3, title: 'Explora el Atlas de Arquitectura AST/ESM', detail: 'Inspecciona módulos, responsabilidades, dependencias, APIs, bases de datos y tecnologías compartidas.', screenshotIndex: 1, verifiedRoute: 'atlas.html' },
        { step: 4, title: 'Practica algoritmos en la Academia offline', detail: 'Resuelve ejercicios reproducibles vinculados al código real y exporta/importa tu progreso en JSON.', screenshotIndex: 0, verifiedRoute: 'index.html#academy' }
      ],
      downloadableSample: {
        label: 'Descargar respaldo de progreso de Academia (JSON v1)',
        file: 'demo/samples/portfoliolab-academy-progress.json',
        format: 'JSON',
        description: 'Archivo de progreso válido esquema v1 que puedes importar directamente en la sección Academia.'
      },
      versionComparison: [
        { version: 'v0.3.1', scope: 'Hub offline + Atlas local + ES/EN', keyChanges: 'Internacionalización ES/EN, Atlas AST/ESM, licencia MIT, guard portable y workflow de release.', distribution: 'ZIP verificado (94.1 KB)' },
        { version: 'v0.4.0', scope: 'Búsqueda 10x + Ctrl+K + copia 1-clic', keyChanges: 'Índices _searchKey precomputados, debounce 120 ms, copia al portapapeles y limpieza editorial.', distribution: 'ZIP verificado (94.8 KB)' },
        { version: 'v0.5.1', scope: 'Engineering Intelligence Hub completo + SBOM y SLSA', keyChanges: '6 páginas técnicas con 7 niveles de evidencia enlazada, Project Health Center, Releases verificables con SHA-256/SBOM/SLSA, Atlas público de 6 productos, video offline y Academia ampliada.', distribution: 'ZIP portable verificado + CycloneDX SBOM + SLSA attestation' }
      ],
      adrs: [
        { id: 'ADR-PL-01', title: 'Cero llamadas a la API de GitHub desde el navegador (connect-src none)', decision: 'Recolectar metadatos de repositorios y releases desde GitHub Actions en un manifiesto estático con marca temporal.', context: 'Consultar la API de GitHub desde el navegador falla offline, sufre límites de tasa (60 req/h) y tienta a exponer tokens.', tradeoff: 'Los datos reflejan la última ejecución de CI en lugar de tiempo real al segundo, mitigado mostrando fecha y estado de antigüedad explícito.' },
        { id: 'ADR-PL-02', title: 'Análisis estático AST/ESM sin importar ni ejecutar repositorios', decision: 'Extraer grafos arquitectónicos parseando sintaxis y descartando literales, comentarios y patrones de secretos.', context: 'Importar proyectos externos en tiempo de build exige sus runtimes y arriesga ejecutar código o filtrar credenciales.', tradeoff: 'Algunas llamadas dinámicas quedan sin resolver, pero la seguridad y reproducibilidad offline son absolutas.' }
      ],
      docs: [
        { label: 'README (ES)', url: 'https://github.com/alexanderlopezz26/portfolio-lab/blob/main/README.md' },
        { label: 'README (EN)', url: 'https://github.com/alexanderlopezz26/portfolio-lab/blob/main/README.en.md' },
        { label: 'ARCHITECTURE.md', url: 'https://github.com/alexanderlopezz26/portfolio-lab/blob/main/ARCHITECTURE.md' },
        { label: 'CHANGELOG.md', url: 'https://github.com/alexanderlopezz26/portfolio-lab/blob/main/CHANGELOG.md' },
        { label: 'launching-projects.md', url: 'https://github.com/alexanderlopezz26/portfolio-lab/blob/main/docs/launching-projects.md' },
        { label: 'SECURITY.md', url: 'https://github.com/alexanderlopezz26/portfolio-lab/blob/main/SECURITY.md' }
      ],
      sources: [],
      links: [
        { label: 'Ficha técnica completa', url: 'products/portfoliolab.html' },
        { label: 'Repositorio GitHub', url: 'https://github.com/alexanderlopezz26/portfolio-lab' }
      ],
      history: []
    }
  ]
};
