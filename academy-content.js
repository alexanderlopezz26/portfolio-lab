globalThis.PortfolioLessons = {
  schema: 1,
  routes: [
    { id: 'decisiones', title: 'Optimización y plazos', topic: 'Algoritmos', modules: [{ id: 'seleccion', title: 'Selección bajo restricciones', lessons: [{
      id: 'plazo-y-capacidad', title: 'Maximizar impacto con un plazo', prerequisites: ['Sumar enteros y leer una tabla'],
      objectives: ['Distinguir la función objetivo de la factibilidad', 'Construir un contraejemplo para la selección voraz'],
      concepts: ['Mochila 0/1', 'Orden por fecha límite', 'Enumeración exhaustiva', 'Oráculo'],
      explanation: 'El impacto total es lo que se maximiza. Capacidad y plazos restringen qué conjuntos pueden elegirse. En una ventana que empieza en cero, con todos los casos listos y sin interrupciones, ordenar por plazo creciente permite comprobar la factibilidad de un conjunto. Si un par consecutivo está invertido, intercambiarlo no empeora la máxima tardanza: el primero termina antes y el segundo tiene un plazo mayor.',
      example: 'Capacidad 6. A dura 4 y aporta 9. B y C duran 3 y aportan 6 cada uno. Los tres vencen en 6. La razón impacto/minuto favorece A, pero B y C juntos aportan 12.',
      activity: { prompt: '¿Qué conjunto maximiza el impacto?', options: ['A', 'B + C', 'A + B'], answer: 1,
        hints: ['Evalúa primero la factibilidad.', 'Suma las duraciones y los impactos de B y C.'],
        solution: 'B y C caben exactamente y logran 12. A sola logra 9 y cualquier pareja con A necesita 7 minutos.',
        rubric: 'Explica por qué una prioridad local puede impedir la mejor combinación y cuándo usarías un oráculo exhaustivo.' },
      lab: 'mochila-plazos', sources: ['PORTFOLIO_GUIDE.md', 'ARCHITECTURE.md']
    }] }] },
    { id: 'empaque', title: 'Automatización por estados', topic: 'Control', modules: [{ id: 'fsm', title: 'Eventos y guardas', lessons: [{
      id: 'temporizador-guardas', title: 'Una señal en el instante límite', prerequisites: ['Ordenar eventos en una línea temporal'],
      objectives: ['Predecir una transición cuando coinciden un sensor y un plazo', 'Proponer un caso de verificación basado en un modelo'],
      concepts: ['FSM', 'Guarda', 'Enclavamiento', 'Rebote', 'Tiempo discreto'],
      explanation: 'Una FSM separa el estado actual, las condiciones de transición y las salidas. El orden de evaluación importa cuando se cumplen dos guardas en el mismo tick. Un enclavamiento exige condiciones para activar una salida. Para un contacto con rebote, ensaya pulsos duplicados y especifica si necesitas un flanco, un nivel o una señal estable. Ensaya el límite exacto y sus vecinos; ticks enteros evitan ambigüedades por suma de fracciones binarias en el modelo didáctico.',
      example: 'Un controlador hipotético evalúa primero t ≥ 5 → Alarma y después sensor=true → Avance. La regla de prioridad forma parte de la especificación.',
      activity: { prompt: 'Si el sensor se activa en t=5, ¿qué ocurre en este modelo?', options: ['Avance', 'Alarma', 'Ambas transiciones'], answer: 1,
        hints: ['Compara con ≥, incluyendo la igualdad.', 'Aplica primero la guarda del temporizador.'],
        solution: 'Se activa Alarma. Un ensayo de frontera compara t=4, t=5 y t=6. Añade después un pulso duplicado y comprueba que el estado terminal no se reabra.',
        rubric: 'Dibuja Espera, Avance y Alarma y comprueba que cada entrada produce una sola salida permitida.' },
      sources: ['PORTFOLIO_GUIDE.md', 'ARCHITECTURE.md']
    }] }] },
    { id: 'vision', title: 'Visión y validación', topic: 'IA', modules: [{ id: 'metricas', title: 'Del píxel a la decisión', lessons: [{
      id: 'umbral-y-recall', title: 'Mover el umbral y medir el error', prerequisites: ['Leer una matriz pequeña y dividir enteros'],
      objectives: ['Calcular recall y precision', 'Separar calibración de evaluación'],
      concepts: ['RGB', 'Luminancia', 'Gradiente', 'Matriz de confusión', 'AUROC', 'Average precision'],
      explanation: 'Un píxel RGB reúne tres intensidades. Una luminancia ponderada resume su brillo; diferencias entre vecinos aproximan gradientes. Una característica por parche puede resumir gradientes o contraste local. Una puntuación y un umbral convierten evidencia continua en una decisión. Recall mide TP/(TP+FN) y precision TP/(TP+FP). AUROC estudia el orden relativo positivo-negativo; average precision resume precision al aumentar recall. Para medir generalización, congela el umbral con calibración y separa las piezas y sesiones antes de evaluar.',
      example: 'Positivos con puntuaciones 0.9 y 0.6; negativos con 0.7 y 0.2. Se alerta si score ≥ 0.6.',
      activity: { prompt: '¿Qué recall y precision obtienes?', options: ['Recall 1/2, precision 1', 'Recall 1, precision 2/3', 'Recall 2/3, precision 1'], answer: 1,
        hints: ['Cuenta los dos positivos que superan o igualan el umbral.', 'El negativo con 0.7 también activa una alerta.'],
        solution: 'TP=2, FP=1, FN=0 y TN=1. Recall=1 y precision=2/3. Subir a 0.8 reduce falsos positivos y pierde el positivo con 0.6.',
        rubric: 'Explica cómo se alteraría la aparente calidad si ajustaras el umbral mirando el conjunto final.' },
      sources: ['PORTFOLIO_GUIDE.md', 'ARCHITECTURE.md']
    }] }] }
  ]
};
