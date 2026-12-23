(() => {
  'use strict';

  const STORAGE_KEY = 'portfoliolab.lang.preference';
  const VALID_LANGS = new Set(['es', 'en']);

  const DICT = {
    es: {
      'selector.language': 'Idioma',
      'selector.language.aria': 'Idioma de la interfaz',
      'selector.theme': 'Tema',
      'selector.theme.aria': 'Tema de apariencia',
      'theme.system': 'Sistema',
      'theme.light': 'Claro',
      'theme.dark': 'Oscuro',
    },
    en: {
      'selector.language': 'Language',
      'selector.language.aria': 'Interface language',
      'selector.theme': 'Theme',
      'selector.theme.aria': 'Appearance theme',
      'theme.system': 'System',
      'theme.light': 'Light',
      'theme.dark': 'Dark',
    },
  };

  const PHRASE_MAP = {
    // Shell & navigation
    'PortfolioLab — Laboratorio de ingeniería': 'PortfolioLab — Engineering Lab',
    'PortfolioLab — Atlas de arquitectura local': 'PortfolioLab — Local Architecture Atlas',
    'Saltar al contenido': 'Skip to content',
    'Saltar al explorador': 'Skip to explorer',
    'Navegación principal': 'Main navigation',
    'Preferencias de interfaz': 'Interface preferences',
    'Secciones': 'Sections',
    'Catálogo': 'Catalog',
    'Academia y laboratorio': 'Academy & Lab',
    'Ruta de estudio': 'Study path',
    'Mantenimiento': 'Maintenance',
    'Arquitectura de PortfolioLab': 'PortfolioLab Architecture',
    'Atlas de arquitectura': 'Architecture Atlas',
    'Arquitectura y módulos (Atlas local)': 'Architecture & modules (Local Atlas)',
    'Resumen del Atlas arquitectónico': 'Architecture Atlas summary',
    'Explorar en Atlas interactivo': 'Explore in Interactive Atlas',
    'Volver a PortfolioLab': 'Back to PortfolioLab',
    'Tema': 'Theme',
    'Idioma': 'Language',
    'Sistema': 'System',
    'Claro': 'Light',
    'Oscuro': 'Dark',

    // Main page (index.html & app.js)
    'Laboratorio de ingeniería': 'Engineering Lab',
    'Consulta cada proyecto, abre su arquitectura y revisa qué evidencia respalda su estado.': 'Inspect each project, open its architecture, and review the evidence supporting its status.',
    'Catálogo de proyectos': 'Project Catalog',
    'Buscar proyectos y conceptos': 'Search projects and concepts',
    'Ej. PostgreSQL, eventos, OCR': 'e.g. PostgreSQL, events, OCR',
    'Estado de referencias': 'Reference status',
    'Todos': 'All',
    'Todas': 'All',
    'Coinciden': 'Matching',
    'Distintas; distancia desconocida': 'Different; unknown distance',
    'Desconocida': 'Unknown',
    'Desconocido': 'Unknown',
    'Exploración de proyectos': 'Project explorer',
    'Lista de proyectos': 'Project list',
    'Predice un resultado, comprueba tu respuesta y explica por qué funciona.': 'Predict an outcome, check your answer, and explain why it works.',
    'Mantenimiento y recuperación': 'Maintenance & Recovery',
    'Abre la carpeta del proyecto en VS Code. Comprueba el intérprete del entorno virtual o la versión de Node, revisa el README y ejecuta una prueba focalizada con datos sintéticos. Verifica el estado antes de integrar cambios.': 'Open the project folder in VS Code. Verify the virtual environment interpreter or Node version, review the README, and run a focused test with synthetic data. Check status before integrating changes.',
    'Utiliza el procedimiento de respaldo de cada producto y ensaya la restauración en un destino nuevo. Para retomar con Codex, aporta el checkpoint, el diff y la comprobación pendiente.': 'Use each product’s backup procedure and test restoration into a fresh destination. To resume work, provide the checkpoint, diff, and pending check.',
    'Actualizar el catálogo y conservar un respaldo': 'Update the catalog and keep a backup',
    'Activa JavaScript para usar el catálogo offline.': 'Enable JavaScript to use the offline catalog.',
    'Catálogo no disponible. Consulta el README.': 'Catalog unavailable. See README.',
    'Edición local': 'Local edition',
    'Demo sintética': 'Synthetic demo',
    'Modo demo': 'Demo mode',
    'Catálogo actualizado': 'Catalog updated',
    'Datos ficticios para la demostración': 'Synthetic data for demonstration',
    'Índice original conservado': 'Original index preserved',
    'Sin información documentada.': 'No documented information.',
    'Seleccionar comandos': 'Select commands',
    'Comandos seleccionados. Usa Ctrl+C para copiarlos.': 'Commands selected. Use Ctrl+C to copy.',
    'Versión documentada': 'Documented version',
    'Desarrollo y limitaciones': 'Development & limitations',
    'Tecnologías y competencias': 'Technologies & skills',
    'Runtime': 'Runtime',
    'Rama local': 'Local branch',
    'Commit local': 'Local commit',
    'Referencia remota': 'Remote reference',
    'Commit remoto almacenado': 'Cached remote commit',
    'Comparación de referencias': 'Reference comparison',
    'Remoto consultado': 'Remote checked',
    'Sin evidencia de consulta.': 'No query evidence.',
    'Árbol de trabajo': 'Working tree',
    'Pruebas': 'Tests',
    'Comandos documentados. Sin resultados recopilados en esta actualización.': 'Documented commands. No results collected in this update.',
    'Estudiar este proyecto': 'Study this project',
    'Repositorio (requiere conexión)': 'Repository (requires connection)',
    'Revisión pendiente: verifica versión, comandos, referencias y explicación técnica contra las fuentes.': 'Review pending: verify version, commands, references, and technical explanation against sources.',
    'Qué estudiar y explicar': 'What to study and explain',
    'Instalación, ejecución y pruebas': 'Installation, execution & tests',
    'Desde la raíz del proyecto cuando decidas ejecutar los comandos.': 'From the project root when you decide to run commands.',
    'Instalación': 'Installation',
    'Ejecución': 'Execution',
    'Fuentes e historial local': 'Sources & local history',
    'Fuente permanente': 'Permanent source',
    'Huella: ausente': 'Digest: missing',
    'HEAD desconocido': 'Unknown HEAD',
    'Lectura inicial': 'Initial scan',
    'Sin coincidencias': 'No matches',
    'Ajusta la búsqueda o el filtro de referencias.': 'Adjust your search or reference filter.',
    'Cambia los términos o el filtro para volver al catálogo.': 'Change the search terms or filter to return to the catalog.',

    // Academy & optimization lab (academy.js, academy-core.js, optimization.js)
    'Todos los temas': 'All topics',
    'Ruta por proyecto': 'Project path',
    'Lección': 'Lesson',
    'consultadas': 'opened',
    'lecturas completadas': 'readings completed',
    'ejercicios comprobados': 'verified exercises',
    'conceptos difíciles': 'difficult concepts',
    'Continuar pendiente': 'Continue pending',
    'Completaste la lectura y el ejercicio de cada lección disponible.': 'You completed the reading and exercise for every available lesson.',
    'Exportar progreso JSON': 'Export progress JSON',
    'Elegir respaldo JSON': 'Choose JSON backup',
    'Reemplazar progreso por el respaldo': 'Replace progress from backup',
    'Elige un respaldo JSON de hasta 256 KiB.': 'Choose a JSON backup up to 256 KiB.',
    'Respaldo importado.': 'Backup imported.',
    'Respaldo inválido. Se conservó el progreso actual.': 'Invalid backup. Current progress was preserved.',
    'No se pudo leer el almacenamiento del navegador. Puedes importar un respaldo JSON.': 'Could not read browser storage. You can import a JSON backup.',
    'Progreso guardado localmente.': 'Progress saved locally.',
    'Respaldo exportado.': 'Backup exported.',
    'Consulta registrada.': 'Visit recorded.',
    'Intento registrado.': 'Attempt recorded.',
    'Progreso de la lección registrado.': 'Lesson progress saved.',
    'Antes de empezar': 'Before you begin',
    'Objetivos': 'Objectives',
    'Conceptos clave': 'Key concepts',
    'Arquitectura interactiva': 'Interactive architecture',
    'Guía técnica de PortfolioLab': 'PortfolioLab Technical Guide',
    'Comprueba tu predicción': 'Check your prediction',
    'Comprobar respuesta': 'Check answer',
    'Elige una respuesta.': 'Select an answer.',
    'Correcto. Explica tu razonamiento antes de abrir la solución.': 'Correct. Explain your reasoning before opening the solution.',
    'Aún no. Revisa el caso o pide una pista.': 'Not yet. Review the case or ask for a hint.',
    'Mostrar siguiente pista': 'Show next hint',
    'Solución y autoevaluación': 'Solution & self-assessment',
    'Progreso y notas': 'Progress & notes',
    'Lectura completada': 'Reading completed',
    'Concepto difícil': 'Difficult concept',
    'Confianza declarada': 'Self-rated confidence',
    'Sin declarar': 'Not rated',
    'Necesito apoyo': 'Need support',
    'Puedo resolver con apuntes': 'Can solve with notes',
    'Puedo explicarlo': 'Can explain it',
    'Notas personales': 'Personal notes',
    'Última actividad:': 'Last activity:',
    'Guardar progreso de la lección': 'Save lesson progress',
    'Lección genérica. No hay revisión de código vinculada.': 'Generic lesson. No linked code revision.',
    'Fuentes vinculadas requieren revisión.': 'Linked sources require review.',
    'El respaldo supera 256 KiB.': 'Backup exceeds 256 KiB.',
    'El respaldo no corresponde al esquema 1.': 'Backup does not match schema 1.',
    'El respaldo contiene un registro inválido.': 'Backup contains an invalid record.',
    'Identificador de lección inválido.': 'Invalid lesson identifier.',
    'Esquema de academia inválido.': 'Invalid academy schema.',
    'Identificador educativo inválido o repetido.': 'Invalid or duplicate educational identifier.',
    'Actividad educativa incompleta.': 'Incomplete educational activity.',
    'Laboratorio: una ventana con plazos': 'Lab: single window with deadlines',
    'Modelo sintético. Todos los casos están disponibles en el minuto 0 y se ejecutan sin interrupción. La selección exacta enumera 2ⁿ conjuntos y ordena cada uno por plazo. Empates: menos minutos, luego primer conjunto enumerado. La alternativa voraz agrega por impacto/minuto cuando el nuevo conjunto cabe.': 'Synthetic model. All cases are available at minute 0 and run without interruption. Exact selection enumerates 2ⁿ subsets and orders each by deadline. Ties: fewer minutes, then first subset enumerated. The greedy alternative adds by impact/minute when the subset fits.',
    'Capacidad en minutos': 'Capacity in minutes',
    'Una fila por caso: ID, duración, impacto, plazo': 'One row per case: ID, duration, impact, deadline',
    'Predice el impacto óptimo antes de simular': 'Predict optimal impact before simulating',
    'Comparar selección óptima y voraz': 'Compare optimal vs greedy selection',
    'Registra primero una predicción numérica.': 'Enter a numeric prediction first.',
    'Tu predicción coincide.': 'Your prediction matches.',
    'Revisa la combinación que produjo el máximo.': 'Review the combination that produced the maximum.',
    'Óptima': 'Optimal',
    'Voraz': 'Greedy',
    'La capacidad debe estar entre 1 y 120 minutos.': 'Capacity must be between 1 and 120 minutes.',
    'La entrada supera 1200 caracteres.': 'Input exceeds 1200 characters.',
    'Introduce entre 1 y 8 casos.': 'Enter between 1 and 8 cases.',

    // Atlas (atlas.html & atlas.js)
    'ARQUITECTURA INTERACTIVA LOCAL · ANÁLISIS ESTÁTICO SIN EXPOSICIÓN DE DATOS': 'LOCAL INTERACTIVE ARCHITECTURE · STATIC ANALYSIS WITHOUT DATA EXPOSURE',
    'Garantías de privacidad': 'Privacy guarantees',
    'Privacidad local garantizada:': 'Local privacy guaranteed:',
    'Sin código fuente': 'No source code',
    'Sin literales ni comentarios': 'No literals or comments',
    'Sin rutas absolutas': 'No absolute paths',
    'Sin ejecución de módulos': 'No module execution',
    '100% offline': '100% offline',
    'Proyectos del portafolio': 'Portfolio projects',
    'Explorador': 'Explorer',
    'Restablecer': 'Reset',
    'Buscar archivos y símbolos': 'Search files and symbols',
    'Ej. planning, controlador, views': 'e.g. planning, controller, views',
    'Tipo de elemento': 'Element type',
    'Nivel del árbol': 'Tree level',
    'Archivos y símbolos': 'Files and symbols',
    'Solo archivos y carpetas': 'Files and folders only',
    'Arquitectura': 'Architecture',
    'Vistas del atlas': 'Atlas views',
    'Arquitectura y capas': 'Architecture & layers',
    'Mapa de relaciones': 'Relation map',
    'Flujo': 'Flow',
    'Flujo estructural': 'Structural flow',
    'Secuencia': 'Sequence',
    'Secuencia de llamadas': 'Call sequence',
    'Bibliotecas': 'Libraries',
    'Bibliotecas y dependencias': 'Libraries & dependencies',
    'Relación': 'Relation',
    'Estructura': 'Structure',
    'Importaciones': 'Imports',
    'Llamadas candidatas': 'Candidate calls',
    'Herencia candidata': 'Candidate inheritance',
    'Dirección': 'Direction',
    'Ambas': 'Both',
    'Entrantes': 'Incoming',
    'Salientes': 'Outgoing',
    'ENTRANTES': 'INCOMING',
    'SALIENTES': 'OUTGOING',
    'Ficha técnica': 'Technical sheet',
    'Activa JavaScript para explorar el atlas arquitectónico offline.': 'Enable JavaScript to explore the offline architecture atlas.',
    'Atlas generado mediante análisis estático local (Python AST + analizador estructural JS/ESM). No contiene código fuente, credenciales, literales ni rutas absolutas.': 'Atlas generated via local static analysis (Python AST + JS/ESM structural parser). Contains no source code, credentials, literals, or absolute paths.',
    'Atlas no disponible. Ejecuta npm run refresh o python scripts/build-atlas.py.': 'Atlas unavailable. Run npm run refresh or python scripts/build-atlas.py.',
    'Edición local (6 proyectos)': 'Local edition (6 projects)',
    'Proyecto': 'Project',
    'Carpeta': 'Folder',
    'Archivo / módulo': 'File / module',
    'Clase': 'Class',
    'Clases': 'Classes',
    'Función': 'Function',
    'Método': 'Method',
    'Biblioteca': 'Library',
    'Módulos': 'Modules',
    'Funciones y métodos': 'Functions & methods',
    'Contiene': 'Contains',
    'Importa': 'Imports',
    'Llamada candidata': 'Candidate call',
    'Entrada, API e Interfaz': 'Entry, API & UI',
    'Dominio y Lógica Central': 'Core Domain & Logic',
    'Persistencia y Datos': 'Persistence & Data',
    'Configuración e Infraestructura': 'Configuration & Infrastructure',
    'Anterior': 'Previous',
    'Siguiente': 'Next',
    'Vista general del portafolio': 'Portfolio overview',
    'Resumen de proyectos del portafolio': 'Portfolio projects summary',
    'Se muestran 120 resultados. Acota la búsqueda.': 'Showing 120 results. Narrow your search.',
    'Selecciona un proyecto arriba para inspeccionar su arquitectura por capas, módulos clave, dependencias y diagramas de flujo.': 'Select a project above to inspect its layered architecture, key modules, dependencies, and flow diagrams.',
    'SELECCIONA UN PROYECTO PARA EXPLORAR SU ARQUITECTURA': 'SELECT A PROJECT TO EXPLORE ITS ARCHITECTURE',
    'Módulos analizados': 'Analyzed modules',
    'Bibliotecas usadas': 'Libraries used',
    'Entradas omitidas por privacidad': 'Entries omitted for privacy',
    'Diagrama de capas y flujo de dependencias': 'Layer diagram & dependency flow',
    'CAPAS FUNCIONALES DETECTADAS POR ANÁLISIS ESTÁTICO': 'FUNCTIONAL LAYERS DETECTED BY STATIC ANALYSIS',
    'Módulos centrales (mayor conectividad)': 'Core modules (highest connectivity)',
    'Puntos de entrada e interfaz': 'Entrypoints & UI',
    'Sin relaciones directas para esta selección y filtro.': 'No direct relations for this selection and filter.',
    'Importación estática': 'Static import',
    'Llamada o herencia candidata': 'Candidate call or inheritance',
    'Selecciona un archivo, clase, función o método con instrucciones para ver su flujo estructural.': 'Select a file, class, function, or method with statements to view its structural flow.',
    'Mapa sintáctico de bloques, condiciones, bucles y cierres sin exponer literales ni código.': 'Syntactic map of blocks, branches, loops, and exits without exposing literals or code.',
    'Flujo por bloques': 'Block flow',
    'Instrucción del bloque': 'Block statement',
    'Vista acotada por tamaño o profundidad.': 'View bounded by size or depth.',
    'Selecciona una función, método o archivo con sitios de llamada para ver su diagrama de secuencia.': 'Select a function, method, or file with call sites to view its sequence diagram.',
    'Orden estático de aparición de llamadas en el símbolo seleccionado.': 'Static call order within the selected symbol.',
    'Sin resolver': 'Unresolved',
    'Destino dinámico': 'Dynamic target',
    'Origen': 'Origin',
    'Sin bibliotecas detectadas en los módulos seleccionados.': 'No libraries detected in the selected modules.',
    'Selecciona un proyecto, módulo o símbolo en el árbol o en los diagramas para inspeccionar su ficha técnica.': 'Select a project, module, or symbol in the tree or diagrams to inspect its technical sheet.',
    'Tipo': 'Type',
    'Capa funcional': 'Functional layer',
    'Lenguaje': 'Language',
    'Ruta relativa': 'Relative path',
    'Módulo': 'Module',
    'Líneas': 'Lines',
    'Retorno anotado': 'Annotated return',
    'Herencia': 'Inheritance',
    'Tecnología': 'Technology',
    'Parámetros': 'Parameters',
    'Señales de control': 'Control signals',
  };

  const PATTERN_MAP = [
    [/^Mostrando (\d+) de (\d+) proyectos\.$/, 'Showing $1 of $2 projects.'],
    [/^(\d+) proyecto$/, '$1 project'],
    [/^(\d+) proyectos$/, '$1 projects'],
    [/^Revisión de la ficha:\s*sin referencia$/, 'Card review: no reference'],
    [/^Revisión de la ficha:\s*(.+)$/, 'Card review: $1'],
    [/^Tipo de fuente:\s*(.+)$/, 'Source type: $1'],
    [/^Estado actual desconocido\.\s*(.*)$/, 'Current state unknown. $1'],
    [/^Módulos centrales:\s*(.+)$/, 'Core modules: $1'],
    [/^(\d+) ejercicios comprobados$/, '$1 verified exercises'],
    [/^(\d+)\/(\d+) lecturas completadas$/, '$1/$2 readings completed'],
    [/^Tema:\s*(.+)$/, 'Topic: $1'],
    [/^Módulo:\s*(.+)$/, 'Module: $1'],
    [/^Proyecto (.+?):\s*(.+)$/, 'Project $1: $2'],
    [/^Módulo (.+?):\s*(.+)$/, 'Module $1: $2'],
    [/^Intentos incorrectos:\s*(\d+)$/, 'Incorrect attempts: $1'],
    [/^Fuentes vinculadas a la revisión (.+)\.$/, 'Sources linked to revision $1.'],
    [/^Impacto:\s*(\d+)\.\s*Tiempo utilizado:\s*(\d+) de (\d+) minutos\.$/, 'Impact: $1. Time used: $2 of $3 minutes.'],
    [/^Casos fuera de la selección:\s*ninguno$/, 'Excluded cases: none'],
    [/^Casos fuera de la selección:\s*(.+)$/, 'Excluded cases: $1'],
    [/^(\d+) de (\d+) conjuntos factibles\. Mostrar todos\.$/, '$1 of $2 feasible subsets. Show all.'],
    [/^(.+)\. Minutos (\d+) a (\d+)\. Plazo: (\d+)\.$/, '$1. Minutes $2 to $3. Deadline: $4.'],
    [/^Fila (\d+): usa ID único, duración y plazo 1–120 e impacto 0–999\.$/, 'Row $1: use unique ID, duration & deadline 1–120, and impact 0–999.'],
    [/^Página (\d+) de (\d+)$/, 'Page $1 of $2'],
    [/^(\d+) elementos visibles$/, '$1 visible elements'],
    [/^(\d+) módulo$/, '$1 module'],
    [/^(\d+) módulos$/, '$1 modules'],
    [/^(\d+) archivos$/, '$1 files'],
    [/^(\d+) módulos, (\d+) funciones$/, '$1 modules, $2 functions'],
    [/^(.+) \| (\d+) clases, (\d+) funciones$/, '$1 | $2 classes, $3 functions'],
    [/^Arquitectura por capas de (.+)$/, 'Layered architecture of $1'],
    [/^Relaciones directas de (.+)$/, 'Direct relations of $1'],
    [/^Entrada, API e Interfaz \((\d+)\)$/, 'Entry, API & UI ($1)'],
    [/^Dominio y Lógica Central \((\d+)\)$/, 'Core Domain & Logic ($1)'],
    [/^Persistencia y Datos \((\d+)\)$/, 'Persistence & Data ($1)'],
    [/^Configuración e Infraestructura \((\d+)\)$/, 'Configuration & Infrastructure ($1)'],
    [/^Importada desde \((\d+)\)$/, 'Imported from ($1)'],
    [/^APIs invocadas \((\d+)\)$/, 'Invoked APIs ($1)'],
    [/^Dependencias declaradas en manifiestos \((\d+)\)$/, 'Manifest-declared dependencies ($1)'],
    [/^Importaciones directas \((\d+)\)$/, 'Direct imports ($1)'],
    [/^Importaciones transitivas \((\d+)\)$/, 'Transitive imports ($1)'],
    [/^Referencias entrantes \((\d+)\)$/, 'Incoming references ($1)'],
    [/^Referencias salientes \((\d+)\)$/, 'Outgoing references ($1)'],
    [/^\(([^,]+), (\d+) conexiones\)$/, '($1, $2 connections)'],
    [/^\(Contiene (.*)\)$/, '(Contains $1)'],
    [/^\(Importa (.*)\)$/, '(Imports $1)'],
    [/^\(Llamada candidata (.*)\)$/, '(Candidate call $1)'],
    [/^\(Herencia candidata (.*)\)$/, '(Candidate inheritance $1)'],
    [/^(\d+) a (\d+)$/, '$1 to $2'],
  ];

  const originalText = new WeakMap();
  const originalAttrs = new WeakMap();
  const ATTRS = ['title', 'aria-label', 'placeholder'];
  let currentLang = 'es';
  let applying = false;
  let observer = null;

  function loadLang() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (VALID_LANGS.has(saved)) return saved;
    } catch { /* ignore */ }
    return 'es';
  }

  function saveLang(lang) {
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch { /* ignore */ }
  }

  function t(key, fallback) {
    const table = DICT[currentLang] || DICT.es;
    if (Object.prototype.hasOwnProperty.call(table, key)) return table[key];
    if (Object.prototype.hasOwnProperty.call(DICT.es, key)) return DICT.es[key];
    return fallback !== undefined ? fallback : key;
  }

  function translateText(raw, lang) {
    if (lang !== 'en' || !raw) return raw;
    const trimmed = raw.trim();
    if (!trimmed) return raw;
    let out = PHRASE_MAP[trimmed];
    if (!out) {
      for (const [re, repl] of PATTERN_MAP) {
        if (re.test(trimmed)) {
          out = trimmed.replace(re, repl);
          break;
        }
      }
    }
    if (!out) return raw;
    const lead = raw.match(/^\s*/)[0];
    const trail = raw.match(/\s*$/)[0];
    return lead + out + trail;
  }

  function translateAttrs(el, lang) {
    if (!(el instanceof Element)) return;
    let saved = originalAttrs.get(el);
    if (!saved) {
      saved = {};
      originalAttrs.set(el, saved);
    }
    for (const attr of ATTRS) {
      if (!el.hasAttribute(attr)) continue;
      if (saved[attr] === undefined) saved[attr] = el.getAttribute(attr);
      const next = lang === 'es' ? saved[attr] : translateText(saved[attr], lang);
      if (el.getAttribute(attr) !== next) el.setAttribute(attr, next);
    }
  }

  function applyExplicit(root) {
    if (!root || !root.querySelectorAll) return;
    for (const node of root.querySelectorAll('[data-i18n]')) {
      const val = t(node.getAttribute('data-i18n'));
      if (val && node.textContent !== val) node.textContent = val;
    }
    for (const node of root.querySelectorAll('[data-i18n-aria-label]')) {
      const val = t(node.getAttribute('data-i18n-aria-label'));
      if (val && node.getAttribute('aria-label') !== val) node.setAttribute('aria-label', val);
    }
  }

  function walk(root, lang) {
    if (!root) return;
    const skip = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE']);
    if (root instanceof Element && skip.has(root.tagName)) return;
    if (root instanceof Element) translateAttrs(root, lang);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        if (!skip.has(node.tagName)) translateAttrs(node, lang);
      } else if (node.nodeType === Node.TEXT_NODE) {
        const p = node.parentElement;
        if (p && !skip.has(p.tagName) && !p.hasAttribute('data-i18n') && !p.hasAttribute('data-i18n-ignore')) {
          if (!originalText.has(node)) originalText.set(node, node.nodeValue);
          const base = originalText.get(node);
          const next = lang === 'es' ? base : translateText(base, lang);
          if (node.nodeValue !== next) node.nodeValue = next;
        }
      }
      node = walker.nextNode();
    }
  }

  function applyLanguage(lang, persist = false) {
    const normalized = VALID_LANGS.has(lang) ? lang : 'es';
    currentLang = normalized;
    document.documentElement.lang = normalized;
    document.documentElement.dataset.lang = normalized;
    if (persist) saveLang(normalized);
    const select = document.getElementById('lang-select');
    if (select && select.value !== normalized) select.value = normalized;
    if (document.body) {
      applying = true;
      try {
        const titleEl = document.querySelector('title');
        if (titleEl) {
          if (!originalText.has(titleEl)) originalText.set(titleEl, titleEl.textContent);
          const base = originalText.get(titleEl);
          document.title = normalized === 'es' ? base : translateText(base, normalized);
        }
        applyExplicit(document);
        walk(document.body, normalized);
      } finally {
        if (observer) observer.takeRecords();
        applying = false;
      }
    }
    document.dispatchEvent(new CustomEvent('portfoliolab:langchange', { detail: { lang: normalized } }));
  }

  function startObserver() {
    if (observer || !document.body || typeof MutationObserver !== 'function') return;
    observer = new MutationObserver(mutations => {
      if (applying) return;
      applying = true;
      try {
        for (const m of mutations) {
          if (m.type === 'characterData') {
            const p = m.target.parentElement;
            if (p && !['SCRIPT', 'STYLE', 'CODE', 'PRE'].includes(p.tagName) && !p.hasAttribute('data-i18n')) {
              originalText.set(m.target, m.target.nodeValue);
              if (currentLang === 'en') {
                const next = translateText(m.target.nodeValue, 'en');
                if (m.target.nodeValue !== next) m.target.nodeValue = next;
              }
            }
          } else if (m.type === 'childList') {
            for (const added of m.addedNodes) {
              if (added.nodeType === Node.TEXT_NODE) {
                const p = added.parentElement;
                if (p && !['SCRIPT', 'STYLE', 'CODE', 'PRE'].includes(p.tagName) && !p.hasAttribute('data-i18n')) {
                  originalText.set(added, added.nodeValue);
                  if (currentLang === 'en') {
                    const next = translateText(added.nodeValue, 'en');
                    if (added.nodeValue !== next) added.nodeValue = next;
                  }
                }
              } else if (added.nodeType === Node.ELEMENT_NODE) {
                applyExplicit(added);
                if (currentLang === 'en') walk(added, 'en');
              }
            }
          }
        }
      } finally {
        if (observer) observer.takeRecords();
        applying = false;
      }
    });
    observer.observe(document.body, { childList: true, characterData: true, subtree: true });
  }

  currentLang = loadLang();
  document.documentElement.lang = currentLang;
  document.documentElement.dataset.lang = currentLang;

  globalThis.PortfolioLabI18n = {
    DICT,
    PHRASE_MAP,
    PATTERN_MAP,
    getLanguage: () => currentLang,
    setLanguage: lang => applyLanguage(lang, true),
    t,
    translateText: (text, lang) => translateText(text, lang ?? currentLang),
  };

  document.addEventListener('DOMContentLoaded', () => {
    const select = document.getElementById('lang-select');
    if (select) {
      select.value = currentLang;
      select.addEventListener('change', () => {
        if (!VALID_LANGS.has(select.value)) {
          select.value = currentLang;
          return;
        }
        applyLanguage(select.value, true);
      });
    }
    applyLanguage(currentLang, false);
    startObserver();
  });
})();
