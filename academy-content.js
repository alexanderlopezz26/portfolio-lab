globalThis.PortfolioLessons = {
  schema: 1,
  routes: [
    {
      id: 'decisiones',
      title: 'Optimización y plazos',
      topic: 'Algoritmos',
      modules: [{
        id: 'seleccion',
        title: 'Selección bajo restricciones',
        lessons: [{
          id: 'plazo-y-capacidad',
          title: 'Maximizar impacto con un plazo',
          prerequisites: ['Sumar enteros y leer una tabla'],
          objectives: ['Distinguir la función objetivo de la factibilidad', 'Construir un contraejemplo para la selección voraz'],
          concepts: ['Mochila 0/1', 'Orden por fecha límite (EDD)', 'Enumeración exhaustiva', 'Oráculo', 'Branch-and-Bound'],
          explanation: 'El impacto total es lo que se maximiza. Capacidad y plazos restringen qué conjuntos pueden elegirse. En una ventana que empieza en cero, con todos los casos listos y sin interrupciones, ordenar por plazo creciente permite comprobar la factibilidad de un conjunto. Si un par consecutivo está invertido, intercambiarlo no empeora la máxima tardanza: el primero termina antes y el segundo tiene un plazo mayor.',
          algorithmSteps: [
            '1. Filtrar o generar conjuntos candidatos dentro de la capacidad total C.',
            '2. Ordenar cada conjunto por fecha límite creciente (Earliest Due Date, EDD).',
            '3. Simular tiempos acumulados t_i = t_{i-1} + duración_i y verificar t_i <= plazo_i para todos.',
            '4. Conservar el conjunto factible de mayor impacto (desempate por menor tiempo usado).'
          ],
          solutionComparison: [
            { approach: 'Voraz por impacto/minuto', complexity: 'O(n log n)', strength: 'Rápida e intuitiva', failureMode: 'Falla cuando un elemento grande bloquea dos elementos medianos con mayor suma (A=9 vs B+C=12).' },
            { approach: 'Programación Dinámica 0/1', complexity: 'O(n * C)', strength: 'Óptima en un solo pase para capacidades enteras', failureMode: 'Crece con la capacidad C si no se discretiza el tiempo.' },
            { approach: 'Branch-and-Bound (multi-ventana)', complexity: 'Exponencial acotado (0.24 ms p95 en 12x4)', strength: 'Óptima exacta con podas de cota superior', failureMode: 'Requiere cota bien calibrada para instancias muy grandes.' }
          ],
          realProjectMapping: {
            productPage: 'products/decisionops.html',
            atlasProject: 'decisiones',
            files: ['operations/day_planning.py', 'operations/multi_window.py', 'operations/resource_planner.py'],
            note: 'En DecisionOps, day_plans_for_capacities() evalúa sensibilidad -20%..+20% en un solo pase DP y multi_window.py usa Branch-and-Bound verificado contra oráculo.'
          },
          example: 'Capacidad 6. A dura 4 y aporta 9. B y C duran 3 y aportan 6 cada uno. Los tres vencen en 6. La razón impacto/minuto favorece A, pero B y C juntos aportan 12.',
          activity: {
            prompt: '¿Qué conjunto maximiza el impacto?',
            options: ['A', 'B + C', 'A + B'],
            answer: 1,
            hints: ['Evalúa primero la factibilidad.', 'Suma las duraciones y los impactos de B y C.'],
            solution: 'B y C caben exactamente y logran 12. A sola logra 9 y cualquier pareja con A necesita 7 minutos.',
            rubric: 'Explica por qué una prioridad local puede impedir la mejor combinación y cuándo usarías un oráculo exhaustivo.'
          },
          lab: 'mochila-plazos',
          sources: ['PORTFOLIO_GUIDE.md', 'ARCHITECTURE.md']
        }]
      }]
    },
    {
      id: 'empaque',
      title: 'Automatización por estados',
      topic: 'Control',
      modules: [{
        id: 'fsm',
        title: 'Eventos y guardas',
        lessons: [{
          id: 'temporizador-guardas',
          title: 'Una señal en el instante límite',
          prerequisites: ['Ordenar eventos en una línea temporal'],
          objectives: ['Predecir una transición cuando coinciden un sensor y un plazo', 'Proponer un caso de verificación basado en un modelo'],
          concepts: ['FSM', 'Guarda', 'Enclavamiento', 'Rebote', 'Tiempo discreto', 'PackML'],
          explanation: 'Una FSM separa el estado actual, las condiciones de transición y las salidas. El orden de evaluación importa cuando se cumplen dos guardas en el mismo tick. Un enclavamiento exige condiciones para activar una salida. Para un contacto con rebote, ensaya pulsos duplicados y especifica si necesitas un flanco, un nivel o una señal estable. Ensaya el límite exacto y sus vecinos; ticks enteros evitan ambigüedades por suma de fracciones binarias en el modelo didáctico.',
          algorithmSteps: [
            '1. Leer snapshot inmutable de entradas (sensores IR1..IR7, presión SP y reloj monotónico).',
            '2. Evaluar guardas de seguridad y temporizadores (paro de emergencia, timeout) antes que avances normales.',
            '3. Aplicar una única transición determinista por tick y registrar el motivo exacto.',
            '4. Actualizar salidas de actuadores solo si todos los enclavamientos permanecen satisfechos.'
          ],
          solutionComparison: [
            { approach: 'Polling con sleep sin orden fijo', complexity: 'O(1) por ciclo', strength: 'Fácil de prototipar', failureMode: 'Condiciones de carrera y timeouts no deterministas en frontera.' },
            { approach: 'FSM discreta con prioridad de guardas', complexity: 'O(G) guardas por tick', strength: '100% reproducible en replay JSON y Virtual Commissioning', failureMode: 'Requiere especificar explícitamente el orden de prioridad de cada guarda.' },
            { approach: 'Mapeo ISA-TR88 / PackML', complexity: 'Capa estándar sobre FSM', strength: 'Interoperabilidad industrial y diagnóstico uniforme de paros', failureMode: 'Añade estados de transición intermedios que deben documentarse.' }
          ],
          realProjectMapping: {
            productPage: 'products/autopack.html',
            atlasProject: 'empaque',
            files: ['autopack/controlador.py', 'autopack/packml.py', 'autopack/commissioning.py'],
            note: 'En AutoPack, Controlador implementa 16 estados de secuencia + 6 terminales y centering-deadline.json verifica el límite exacto entre 64.099 s y 64.100 s.'
          },
          example: 'Un controlador hipotético evalúa primero t ≥ 5 → Alarma y después sensor=true → Avance. La regla de prioridad forma parte de la especificación.',
          activity: {
            prompt: 'Si el sensor se activa en t=5, ¿qué ocurre en este modelo?',
            options: ['Avance', 'Alarma', 'Ambas transiciones'],
            answer: 1,
            hints: ['Compara con ≥, incluyendo la igualdad.', 'Aplica primero la guarda del temporizador.'],
            solution: 'Se activa Alarma. Un ensayo de frontera compara t=4, t=5 y t=6. Añade después un pulso duplicado y comprueba que el estado terminal no se reabra.',
            rubric: 'Dibuja Espera, Avance y Alarma y comprueba que cada entrada produce una sola salida permitida.'
          },
          sources: ['PORTFOLIO_GUIDE.md', 'ARCHITECTURE.md']
        }]
      }]
    },
    {
      id: 'vision',
      title: 'Visión y validación',
      topic: 'IA',
      modules: [{
        id: 'metricas',
        title: 'Del píxel a la decisión',
        lessons: [{
          id: 'umbral-y-recall',
          title: 'Mover el umbral y medir el error',
          prerequisites: ['Leer una matriz pequeña y dividir enteros'],
          objectives: ['Calcular recall y precision', 'Separar calibración de evaluación'],
          concepts: ['RGB', 'Luminancia', 'Gradiente', 'Matriz de confusión', 'AUROC', 'Average precision'],
          explanation: 'Un píxel RGB reúne tres intensidades. Una luminancia ponderada resume su brillo; diferencias entre vecinos aproximan gradientes. Una característica por parche puede resumir gradientes o contraste local. Una puntuación y un umbral convierten evidencia continua en una decisión. Recall mide TP/(TP+FN) y precision TP/(TP+FP). AUROC estudia el orden relativo positivo-negativo; average precision resume precision al aumentar recall. Para medir generalización, congela el umbral con calibración y separa las piezas y sesiones antes de evaluar.',
          algorithmSteps: [
            '1. Separar estrictamente train, calibration y test verificando cero duplicados (SHA-256 + dHash).',
            '2. Calcular puntuaciones de anomalía continuas usando solo estadísticas aprendidas en piezas normales.',
            '3. Congelar el umbral operativo en calibration según la tasa máxima tolerable de falsos rechazos.',
            '4. Evaluar en test una sola vez reportando TP, FP, FN, TN, Recall, Precision, F1 y FPR.'
          ],
          solutionComparison: [
            { approach: 'Umbral ajustado sobre test', complexity: 'O(N)', strength: 'Produce métricas visualmente altas', failureMode: 'Fuga de datos (data leakage): sobreestima el rendimiento real en línea.' },
            { approach: 'Umbral congelado solo con normales', complexity: 'O(N log N)', strength: 'Detecta defectos inéditos sin ejemplos negativos previos', failureMode: 'Sensible a cambios bruscos de iluminación si no se monitorea deriva (PSI).' },
            { approach: 'Detector multiescala v2 + compuertas', complexity: 'O(P * H * W) float32 (~1.39 ms)', strength: 'Equilibra anomalías locales y globales con rollback seguro', failureMode: 'Asume piezas alineadas dentro de los ROIs normalizados.' }
          ],
          realProjectMapping: {
            productPage: 'products/visionline-edge-qa.html',
            atlasProject: 'vision',
            files: ['visionline/vision.py', 'visionline/validation_program.py', 'visionline/model_governance.py'],
            note: 'En VisionLine Edge QA, validation_program.py bloquea fugas SHA-256 + dHash y congela el umbral antes de auditar las compuertas F1/Recall/FPR.'
          },
          example: 'Positivos con puntuaciones 0.9 y 0.6; negativos con 0.7 y 0.2. Se alerta si score ≥ 0.6.',
          activity: {
            prompt: '¿Qué recall y precision obtienes?',
            options: ['Recall 1/2, precision 1', 'Recall 1, precision 2/3', 'Recall 2/3, precision 1'],
            answer: 1,
            hints: ['Cuenta los dos positivos que superan o igualan el umbral.', 'El negativo con 0.7 también activa una alerta.'],
            solution: 'TP=2, FP=1, FN=0 y TN=1. Recall=1 y precision=2/3. Subir a 0.8 reduce falsos positivos y pierde el positivo con 0.6.',
            rubric: 'Explica cómo se alteraría la aparente calidad si ajustaras el umbral mirando el conjunto final.'
          },
          lab: 'umbral-confusion',
          sources: ['PORTFOLIO_GUIDE.md', 'ARCHITECTURE.md']
        }]
      }]
    },
    {
      id: 'inventario',
      title: 'Demanda intermitente y trazabilidad',
      topic: 'Operaciones',
      modules: [{
        id: 'abastecimiento',
        title: 'Pronóstico Croston-SBA y FEFO',
        lessons: [{
          id: 'demanda-intermitente-sba',
          title: 'Por qué falla el promedio móvil en demanda intermitente',
          prerequisites: ['Calcular promedios simples y leer series diarias'],
          objectives: ['Distinguir demanda suave de demanda intermitente (ADI/CV2)', 'Aplicar la corrección Syntetos-Boylan (SBA) y explicar su sesgo reducido'],
          concepts: ['Croston-SBA', 'ADI y CV2', 'Promedio móvil MA28', 'Libro inmutable', 'Asignación FEFO'],
          explanation: 'En repuestos industriales o SKUs de baja rotación, la mayoría de los días registran demanda cero seguidos de pedidos esporádicos. Un promedio móvil simple oscila bruscamente cuando un pedido entra o sale de la ventana. Croston separa el tamaño promedio de los pedidos no nulos (z) del intervalo promedio entre pedidos (p), y la corrección Syntetos-Boylan (SBA) multiplica z/p por (1 - alfa/2) para reducir el sesgo positivo de Croston clásico.',
          algorithmSteps: [
            '1. Separar la serie en períodos con demanda d_t > 0 y contar intervalos q desde el último pedido.',
            '2. Actualizar suavizado exponencial de tamaño z_t = z_{t-1} + alfa*(d_t - z_{t-1}) e intervalo p_t = p_{t-1} + alfa*(q - p_{t-1}) solo cuando d_t > 0.',
            '3. Calcular la tasa esperada SBA = (1 - alfa/2) * (z_t / p_t).',
            '4. Evaluar cronológicamente (walk-forward) contra Naive y MA28 sin usar observaciones futuras.'
          ],
          solutionComparison: [
            { approach: 'Naive (último día)', complexity: 'O(1)', strength: 'Referencia mínima sin parámetros', failureMode: 'Pronostica 0 casi siempre en series intermitentes, generando quiebres.' },
            { approach: 'Promedio móvil (MA28)', complexity: 'O(W)', strength: 'Estable en demanda constante (smooth)', failureMode: 'Efecto acantilado cuando un pedido grande abandona la ventana de 28 días.' },
            { approach: 'Croston-SBA', complexity: 'O(n)', strength: 'Modela tamaño e intervalo por separado con corrección de sesgo', failureMode: 'No captura estacionalidad semanal marcada si la demanda es frecuente.' }
          ],
          realProjectMapping: {
            productPage: 'products/inventoryops.html',
            atlasProject: 'inventario',
            files: ['forecasting.mjs', 'inventory.mjs', 'traceability.mjs'],
            note: 'En InventoryOps, forecasting.mjs clasifica cada SKU por ADI/CV2 y compara Naive, Seasonal 7d, MA28, Croston-SBA y SES de forma estrictamente cronológica.'
          },
          example: 'Un repuesto tiene demanda diaria [0, 0, 12, 0, 0, 0, 12, 0] (intervalo promedio p=4, tamaño z=12). Con alfa=0.2, Croston clásico da 12/4 = 3.0/día y SBA corrige a 3.0 * (1 - 0.1) = 2.7/día.',
          activity: {
            prompt: 'Con tamaño promedio z=10, intervalo promedio p=5 y alfa=0.2, ¿qué tasa diaria entrega Croston-SBA?',
            options: ['2.0 unidades/día', '1.8 unidades/día', '0.4 unidades/día'],
            answer: 1,
            hints: ['Calcula primero z / p = 10 / 5.', 'Aplica el factor de corrección SBA: (1 - alfa / 2) = 0.9.'],
            solution: 'z/p = 2.0 y el factor SBA es (1 - 0.2/2) = 0.9, resultando 1.8 unidades/día (reduciendo el sesgo al alza de Croston clásico).',
            rubric: 'Explica cuándo elegirías Croston-SBA frente a Seasonal Naive y por qué la evaluación debe ser cronológica.'
          },
          lab: 'demanda-sba',
          sources: ['ARCHITECTURE.md']
        }]
      }]
    },
    {
      id: 'documentos',
      title: 'Conciliación documental y confianza calibrada',
      topic: 'Calidad',
      modules: [{
        id: 'conciliacion',
        title: 'Reglas 3 vías y Segregación de Funciones',
        lessons: [{
          id: 'conciliacion-calibracion-ocr',
          title: 'Por qué empatar totales no basta en compras',
          prerequisites: ['Leer partidas de órdenes de compra y facturas'],
          objectives: ['Identificar por qué una conciliación solo por total oculta faltantes', 'Comprender la calibración por campo y la segregación de funciones (SoD)'],
          concepts: ['Conciliación 3 vías', 'Tolerancias jerárquicas', 'Calibración ECE', 'Segregación de funciones (SoD)', 'Concurrencia optimista'],
          explanation: 'Comparar solo el importe total entre una orden de compra y una factura puede aprobar pagos por mercancía nunca recibida o por dos errores de precio que se cancelan mutuamente. La conciliación de 3 vías cruza cada línea contra el comprobante de recepción (GRN) respetando tolerancias jerárquicas (campo > tipo documental > proveedor > empresa). Además, un umbral OCR global único trata igual un campo informativo que el importe total: calibrar confianza por campo y exigir un revisor independiente (SoD) cierra el ciclo de control interno.',
          algorithmSteps: [
            '1. Normalizar SKUs del proveedor contra el catálogo interno (Vendor.sku_mappings).',
            '2. Contrastar cantidad facturada <= cantidad recibida (GRN) y precio unitario contra la OC dentro de tolerancia.',
            '3. Clasificar cualquier desviación en una de las 8 clases de discrepancias y abrir ticket de excepción.',
            '4. Exigir aprobación de un usuario distinto al preparador/editor (HTTP 403 si coinciden) verificando revision optimista (HTTP 409).'
          ],
          solutionComparison: [
            { approach: 'Empate únicamente por total', complexity: 'O(1)', strength: 'Implementación trivial', failureMode: 'Aprueba facturas con entregas parciales o errores compensados entre líneas.' },
            { approach: 'Conciliación 3 vías línea por línea + SoD', complexity: 'O(L_po * L_inv)', strength: 'Detecta faltantes, precios y duplicados con trazabilidad auditable', failureMode: 'Requiere mantener mapeo de SKUs y tolerancias por proveedor.' },
            { approach: 'Umbral OCR global fijo (ej. 0.85)', complexity: 'O(1)', strength: 'Regla única fácil de configurar', failureMode: 'Sub-revisa importes críticos o sobre-revisa campos secundarios no calibrados.' }
          ],
          realProjectMapping: {
            productPage: 'products/docops-qa.html',
            atlasProject: 'documentos',
            files: ['documents/reconciliation.py', 'documents/calibration.py', 'documents/services.py'],
            note: 'En DocOps QA, reconciliation.py nunca marca dos documentos como conciliados solo por totales y services.py aplica SoD (403) y bloqueo optimista (409).'
          },
          example: 'OC pide 40 rodamientos a 12.50 USD (500 USD). El almacén recibe 36 (GRN) pero el proveedor factura 40 por 500 USD. El total coincide, pero 3 vías bloquea el pago por 4 unidades faltantes.',
          activity: {
            prompt: 'Si una factura coincide exactamente con el total de la OC pero el GRN registra 36 de 40 unidades recibidas, ¿qué debe hacer el motor?',
            options: ['Auto-aprobar porque el total coincide', 'Crear discrepancia de cantidad y enviar a revisión con SoD', 'Corregir el GRN automáticamente a 40'],
            answer: 1,
            hints: ['Verifica si la mercancía recibida respalda la cantidad facturada.', 'Nunca alteres el registro físico de recepción sin verificación humana independiente.'],
            solution: 'Debe abrir una discrepancia de cantidad recibida vs facturada y enviarla a revisión independiente (SoD) antes de autorizar cualquier pago.',
            rubric: 'Explica dos riesgos concretos de conciliar solo por totales y qué aporta la segregación de funciones.'
          },
          sources: ['ARCHITECTURE.md']
        }]
      }]
    },
    {
      id: 'portfoliolab',
      title: 'Análisis estático y manifiestos offline',
      topic: 'Arquitectura',
      modules: [{
        id: 'estatico',
        title: 'Grafos AST privados y telemetría segura',
        lessons: [{
          id: 'analisis-estatico-offline',
          title: 'Extraer arquitectura sin ejecutar código ni filtrar secretos',
          prerequisites: ['Comprender módulos Python/JS y conceptos básicos de CSP'],
          objectives: ['Explicar por qué el análisis AST evita ejecución arbitraria', 'Contrastar manifiestos estáticos generados en CI frente a llamadas API desde el navegador'],
          concepts: ['Python AST', 'CSP connect-src none', 'Manifiesto estático', 'Detección de antigüedad', 'Privacidad por diseño'],
          explanation: 'Inspeccionar repositorios importando sus módulos en tiempo de build requiere instalar todas sus dependencias y ejecuta código de nivel superior. Usar el módulo estándar ast de Python permite recorrer clases, funciones, imports y llamadas sin ejecutar una sola línea, omitiendo literales de cadena, comentarios, docstrings y archivos con patrones de credenciales. Del mismo modo, recolectar salud de repositorios desde GitHub Actions en un manifiesto JSON estático mantiene CSP connect-src none, funciona 100% offline y evita exponer tokens en el navegador.',
          algorithmSteps: [
            '1. Descubrir archivos permitidos rechazando enlaces simbólicos, carpetas privadas y patrones de secretos.',
            '2. Parsear sintaxis (ast.parse en Python y tokenizer sin literales en JS/ESM) sin importar ni ejecutar código.',
            '3. Emitir únicamente metadatos estructurales (nodos, capas, dependencias y rutas relativas).',
            '4. Recolectar telemetría remota solo en CI y mostrar fecha y estado de antigüedad explícito en la UI.'
          ],
          solutionComparison: [
            { approach: 'Fetch en vivo a GitHub API desde el navegador', complexity: 'Latencia de red por visita', strength: 'Siempre inmediato mientras haya internet y cuota', failureMode: 'Falla offline, choca con límite de 60 req/h sin token y rompe CSP estricta.' },
            { approach: 'Manifiesto estático generado en GitHub Actions', complexity: 'O(1) lectura local instantánea', strength: '100% offline, cero tokens en cliente, verificable con SHA-256 y CI', failureMode: 'Puede envejecer si no corre el workflow; se mitiga mostrando alerta de antigüedad.' },
            { approach: 'Introspección en runtime (import + inspect)', complexity: 'Depende del proyecto', strength: 'Resuelve atributos dinámicos', failureMode: 'Ejecuta código arbitrario y exige entornos completos de cada proyecto.' }
          ],
          realProjectMapping: {
            productPage: 'products/portfoliolab.html',
            atlasProject: 'portfoliolab',
            files: ['scripts/build-atlas.py', 'scripts/collect-ecosystem-health.mjs', 'tests/atlas.test.mjs'],
            note: 'En PortfolioLab, tests/atlas.test.mjs valida con fixtures sintéticos que ningún docstring, comentario, literal, ruta absoluta ni secreto aparezca en el Atlas generado.'
          },
          example: 'Un archivo contiene API_KEY = "sk-proj-..." y un comentario confidencial. El analizador AST descarta el archivo completo antes de parsearlo y registra solo el contador de omitidos.',
          activity: {
            prompt: '¿Por qué PortfolioLab genera el manifiesto de salud desde GitHub Actions en lugar de consultar api.github.com desde el navegador?',
            options: ['Porque JavaScript no soporta fetch()', 'Para funcionar 100% offline, no exponer tokens y mantener CSP connect-src none', 'Para evitar actualizar los datos nunca más'],
            answer: 1,
            hints: ['Considera qué pasa al abrir index.html desde un ZIP portable sin internet.', 'Recuerda las restricciones de tokens y rate-limit en cliente.'],
            solution: 'El manifiesto estático garantiza operación 100% offline, elimina tokens en el cliente, conserva CSP connect-src none y muestra explícitamente la fecha y antigüedad de la verificación.',
            rubric: 'Describe cómo mitigar el riesgo de mostrar datos obsoletos al usar un manifiesto estático.'
          },
          sources: ['ARCHITECTURE.md']
        }]
      }]
    }
  ]
};
