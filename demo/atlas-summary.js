globalThis.PORTFOLIO_ATLAS_SUMMARY = {
  schema: 2,
  mode: 'public',
  privacy: { sourceCodeIncluded: false, literalsIncluded: false, absolutePathsIncluded: false, executionPerformed: false },
  projects: {
    documentos: {
      name: 'DocOps QA',
      languages: { Python: 24, JavaScript: 1 },
      manifests: 2,
      dependenciesCount: 9,
      summary: {
        stats: { files: 25, classes: 21, functions: 112, methods: 68, libraries: 9, skipped: 0, omitted: 0 },
        layers: [
          { id: 'entry', label: 'Entrada, API e Interfaz', count: 5 },
          { id: 'domain', label: 'Extracción OCR y Validación', count: 9 },
          { id: 'data', label: 'Modelos y Auditoría PostgreSQL', count: 11 }
        ],
        keyModules: [
          { path: 'documents/views.py' },
          { path: 'documents/services.py' },
          { path: 'documents/extraction.py' },
          { path: 'documents/domain.py' }
        ]
      }
    },
    decisiones: {
      name: 'DecisionOps',
      languages: { Python: 22, JavaScript: 3 },
      manifests: 2,
      dependenciesCount: 6,
      summary: {
        stats: { files: 25, classes: 18, functions: 98, methods: 54, libraries: 6, skipped: 0, omitted: 0 },
        layers: [
          { id: 'entry', label: 'Vistas, API REST y What-If', count: 5 },
          { id: 'domain', label: 'DP, Políticas SLA y Monte Carlo', count: 12 },
          { id: 'data', label: 'Persistencia y Colas de Trabajo', count: 8 }
        ],
        keyModules: [
          { path: 'operations/day_planning.py' },
          { path: 'operations/analytics.py' },
          { path: 'operations/decision.py' },
          { path: 'operations/views.py' }
        ]
      }
    },
    inventario: {
      name: 'InventoryOps',
      languages: { JavaScript: 12, SQL: 1 },
      manifests: 1,
      dependenciesCount: 0,
      summary: {
        stats: { files: 13, classes: 2, functions: 118, methods: 14, libraries: 0, skipped: 0, omitted: 0 },
        layers: [
          { id: 'entry', label: 'Servidor HTTP y Vistas SSR', count: 4 },
          { id: 'domain', label: 'Pronóstico Croston-SBA y OTB', count: 5 },
          { id: 'data', label: 'Libro Mayor SQLite y Respaldos', count: 4 }
        ],
        keyModules: [
          { path: 'app.mjs' },
          { path: 'inventory.mjs' },
          { path: 'planning.mjs' },
          { path: 'reports.mjs' }
        ]
      }
    },
    empaque: {
      name: 'AutoPack',
      languages: { Python: 19, JavaScript: 13 },
      manifests: 1,
      dependenciesCount: 7,
      summary: {
        stats: { files: 32, classes: 16, functions: 124, methods: 72, libraries: 7, skipped: 0, omitted: 0 },
        layers: [
          { id: 'entry', label: 'Servidor HMI y Gemelo Digital SVG', count: 14 },
          { id: 'domain', label: 'FSM, OEE, Calidad y Diagnóstico', count: 11 },
          { id: 'data', label: 'PostgreSQL, SQLite y MQTT TLS', count: 7 }
        ],
        keyModules: [
          { path: 'servidor_hmi.py' },
          { path: 'autopack/controlador.py' },
          { path: 'autopack/hmi.py' },
          { path: 'autopack/operations.py' }
        ]
      }
    },
    vision: {
      name: 'VisionLine Edge QA',
      languages: { Python: 21, JavaScript: 4 },
      manifests: 2,
      dependenciesCount: 8,
      summary: {
        stats: { files: 25, classes: 17, functions: 109, methods: 61, libraries: 8, skipped: 0, omitted: 0 },
        layers: [
          { id: 'entry', label: 'Estación HMI, API y Upload', count: 6 },
          { id: 'domain', label: 'Detector CV float32, ROI y Drift', count: 11 },
          { id: 'data', label: 'Inspecciones, Replays y HITL', count: 8 }
        ],
        keyModules: [
          { path: 'visionline/vision.py' },
          { path: 'visionline/station.py' },
          { path: 'visionline/plant_ops.py' },
          { path: 'visionline/views.py' }
        ]
      }
    }
  }
};
