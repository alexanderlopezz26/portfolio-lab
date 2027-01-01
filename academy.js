(() => {
  'use strict';
  const core = globalThis.PortfolioAcademy;
  const lessons = core.validateContent(globalThis.PortfolioLessons);
  const routes = globalThis.PortfolioLessons.routes;
  const catalog = globalThis.PORTFOLIO_CATALOG;
  const root = document.getElementById('academy');
  const storageKey = 'portfolio-lab-progress-v1-' + (catalog?.mode || 'demo');
  let progress = core.empty();
  const node = (parent, tag, text) => {
    const item = document.createElement(tag);
    if (text !== undefined) item.textContent = text;
    parent.append(item);
    return item;
  };
  const button = (parent, text, action) => {
    const control = node(parent, 'button', text);
    control.type = 'button';
    control.addEventListener('click', action);
    return control;
  };
  const field = (parent, title, tag) => node(node(parent, 'label', title), tag);
  const list = (parent, items) => {
    const container = node(parent, 'ul');
    for (const item of items) node(container, 'li', item);
  };
  const status = node(root, 'p');
  status.id = 'academy-status';
  status.setAttribute('role', 'status');
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) progress = core.parseProgress(saved);
  } catch {
    status.textContent = 'No se pudo leer el almacenamiento del navegador. Puedes importar un respaldo JSON.';
  }

  function save(next, message) {
    progress = next;
    try {
      const serialized = JSON.stringify(progress);
      localStorage.setItem(storageKey, serialized);
      if (localStorage.getItem(storageKey) !== serialized) throw new Error('Escritura no confirmada');
      status.textContent = message;
    } catch {
      status.textContent = message + ' El navegador no confirmó el guardado. Exporta el JSON antes de cerrar.';
    }
  }

  const filters = node(root, 'div');
  filters.className = 'filters';
  const topic = field(filters, 'Tema', 'select');
  const route = field(filters, 'Ruta por proyecto', 'select');
  const chooser = field(filters, 'Lección', 'select');
  topic.id = 'academy-topic';
  route.id = 'academy-route';
  chooser.id = 'academy-lesson';
  const options = (select, values) => select.replaceChildren(...values.map(([value, label]) => new Option(label, value)));
  options(topic, [['', 'Todos los temas'], ...[...new Set(routes.map(item => item.topic))].map(value => [value, value])]);
  const actions = node(root, 'p');
  actions.className = 'academy-actions';
  const summary = node(root, 'p');
  summary.id = 'academy-progress';
  const pane = node(root, 'article');
  pane.id = 'lesson';
  const summaryProgress = () => {
    const records = lessons.map(item => progress.lessons[item.id]);
    summary.replaceChildren();
    summary.className = 'progress-summary';
    const metrics = [
      ['consultadas', records.filter(item => item?.opened).length],
      ['lecturas completadas', records.filter(item => item?.completed).length + '/' + lessons.length],
      ['ejercicios comprobados', records.filter(item => item?.checked).length],
      ['conceptos difíciles', records.filter(item => item?.difficult).length]
    ];
    for (const [label, value] of metrics) {
      const metric = node(summary, 'p');
      metric.className = 'progress-metric';
      node(metric, 'strong', String(value));
      node(metric, 'span', ' ' + label);
    }
  };
  button(actions, 'Continuar pendiente', () => {
    const pending = lessons.find(item => {
      const record = progress.lessons[item.id];
      return record?.opened && (!record.checked || !record.completed);
    }) ?? lessons.find(item => !progress.lessons[item.id]?.completed || !progress.lessons[item.id]?.checked);
    if (pending) selectLesson(pending.route, pending.id);
    else status.textContent = 'Completaste la lectura y el ejercicio de cada lección disponible.';
  });
  button(actions, 'Exportar progreso JSON', () => {
    const data = JSON.stringify(progress, null, 2);
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'portfolio-lab.progress.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  const file = field(actions, 'Elegir respaldo JSON', 'input');
  file.type = 'file';
  file.accept = '.json,application/json';
  button(actions, 'Reemplazar progreso por el respaldo', async () => {
    const selected = file.files[0];
    if (!selected || selected.size > core.maxBytes) {
      status.textContent = 'Elige un respaldo JSON de hasta 256 KiB.';
      return;
    }
    try {
      save(core.parseProgress(await selected.text()), 'Respaldo importado.');
      file.value = '';
      render(false);
    } catch {
      status.textContent = 'Respaldo inválido. Se conservó el progreso actual.';
    }
  });

  function selectLesson(routeId, lessonId) {
    topic.value = '';
    populateRoutes(routeId);
    populateLessons(lessonId);
    render(true);
    pane.querySelector('h3')?.focus();
  }

  function populateRoutes(selected = route.value) {
    const available = routes.filter(item => !topic.value || item.topic === topic.value);
    options(route, available.map(item => {
      const project = catalog?.mode === 'local' && catalog.projects.find(entry => entry.id === item.id);
      return [item.id, project ? 'Proyecto ' + project.name + ': ' + item.title : item.title];
    }));
    if (available.some(item => item.id === selected)) route.value = selected;
  }

  function populateLessons(selected = '') {
    const available = lessons.filter(item => item.route === route.value);
    options(chooser, available.map(item => [item.id, 'Módulo ' + item.module + ': ' + item.title]));
    if (available.some(item => item.id === selected)) chooser.value = selected;
  }

  function render(open) {
    const lesson = lessons.find(item => item.id === chooser.value);
    pane.replaceChildren();
    if (!lesson) return;
    const heading = node(pane, 'h3', lesson.title);
    heading.tabIndex = -1;
    const project = catalog?.projects.find(item => item.id === lesson.route);
    const update = (changes, message) => {
      try {
        save(core.revise(progress, lesson.id, { opened: true, ...changes }), message);
        summaryProgress();
      } catch (error) {
        status.textContent = error.message;
      }
    };
    if (open && !progress.lessons[lesson.id]?.opened) update({ opened: true }, 'Consulta registrada.');
    const record = progress.lessons[lesson.id];
    summaryProgress();
    node(pane, 'p', 'Tema: ' + lesson.topic);
    node(pane, 'p', 'Módulo: ' + lesson.module);
    node(pane, 'p', core.lessonEvidence(project, lesson));
    node(pane, 'h4', 'Antes de empezar');
    list(pane, lesson.prerequisites);
    node(pane, 'h4', 'Objetivos');
    list(pane, lesson.objectives);
    node(pane, 'h4', 'Conceptos clave');
    list(pane, lesson.concepts);
    node(pane, 'p', lesson.explanation);
    if (Array.isArray(lesson.algorithmSteps) && lesson.algorithmSteps.length) {
      node(pane, 'h4', 'Algoritmo paso a paso');
      list(pane, lesson.algorithmSteps);
    }
    if (Array.isArray(lesson.solutionComparison) && lesson.solutionComparison.length) {
      const cmpBox = node(pane, 'div');
      cmpBox.className = 'academy-comparison';
      node(cmpBox, 'h4', 'Comparación de soluciones y compromisos');
      const wrap = node(cmpBox, 'div');
      wrap.className = 'table-wrapper';
      wrap.tabIndex = 0;
      wrap.setAttribute('role', 'region');
      wrap.setAttribute('aria-label', 'Comparación de soluciones algorítmicas');
      const table = node(wrap, 'table');
      table.className = 'data-table';
      table.style.setProperty('--label-1', '"Enfoque"');
      table.style.setProperty('--label-2', '"Complejidad"');
      table.style.setProperty('--label-3', '"Fortaleza"');
      table.style.setProperty('--label-4', '"Modo de fallo"');
      const thead = node(table, 'thead');
      const trh = node(thead, 'tr');
      for (const h of ['Enfoque', 'Complejidad', 'Fortaleza', 'Modo de fallo']) node(trh, 'th', h);
      const tbody = node(table, 'tbody');
      for (const row of lesson.solutionComparison) {
        const tr = node(tbody, 'tr');
        node(tr, 'th', row.approach);
        node(tr, 'td', row.complexity);
        node(tr, 'td', row.strength);
        node(tr, 'td', row.failureMode);
      }
    }
    node(pane, 'p', lesson.example);
    const references = node(pane, 'p');
    const guide = node(references, 'a', 'Guía técnica de PortfolioLab');
    guide.href = root.dataset.guide;
    if (lesson.realProjectMapping) {
      const map = lesson.realProjectMapping;
      if (map.productPage) {
        const pLink = node(references, 'a', 'Ficha técnica del producto real');
        pLink.href = map.productPage;
      }
      if (map.atlasProject) {
        const aLink = node(references, 'a', 'Explorar módulos en Atlas');
        aLink.href = 'atlas.html#project=' + encodeURIComponent(map.atlasProject);
      }
      const mapNote = node(pane, 'p', 'Conexión con código real (' + map.files.join(', ') + '): ' + map.note);
      mapNote.className = 'muted-note';
    }
    for (const reference of project?.links ?? []) {
      if (!lesson.sources.includes(reference.label) && reference.label !== 'Arquitectura interactiva') continue;
      const link = node(references, 'a', reference.label);
      link.href = reference.url;
    }
    node(pane, 'h4', 'Comprueba tu predicción');
    const question = node(pane, 'fieldset');
    node(question, 'legend', lesson.activity.prompt);
    const radios = lesson.activity.options.map((answer, index) => {
      const label = node(question, 'label');
      const radio = node(label, 'input');
      radio.type = 'radio';
      radio.name = 'academy-answer';
      radio.value = index;
      node(label, 'span', answer);
      return radio;
    });
    const feedback = node(pane, 'p');
    feedback.id = 'academy-feedback';
    feedback.setAttribute('role', 'status');
    button(pane, 'Comprobar respuesta', () => {
      const choice = radios.find(item => item.checked);
      if (!choice) {
        feedback.textContent = 'Elige una respuesta.';
        return;
      }
      const correct = Number(choice.value) === lesson.activity.answer;
      feedback.textContent = correct ? 'Correcto. Explica tu razonamiento antes de abrir la solución.' : 'Aún no. Revisa el caso o pide una pista.';
      update(correct ? { checked: true } : { incorrect: Math.min((progress.lessons[lesson.id]?.incorrect ?? 0) + 1, 1000000) }, 'Intento registrado.');
    });
    const hints = node(pane, 'ol');
    let nextHint = 0;
    const revealHint = button(pane, 'Mostrar siguiente pista', () => {
      node(hints, 'li', lesson.activity.hints[nextHint++]);
      revealHint.disabled = nextHint === lesson.activity.hints.length;
    });
    const solution = node(pane, 'details');
    node(solution, 'summary', 'Solución y autoevaluación');
    node(solution, 'p', lesson.activity.solution);
    node(solution, 'p', lesson.activity.rubric);
    if (lesson.lab === 'mochila-plazos') mountLab(pane);
    else if (lesson.lab === 'umbral-confusion') mountThresholdLab(pane);
    else if (lesson.lab === 'demanda-sba') mountDemandLab(pane);
    const annotations = node(pane, 'details');
    node(annotations, 'summary', 'Progreso y notas');
    const completed = field(annotations, 'Lectura completada', 'input');
    completed.type = 'checkbox';
    completed.checked = record?.completed ?? false;
    const difficult = field(annotations, 'Concepto difícil', 'input');
    difficult.type = 'checkbox';
    difficult.checked = record?.difficult ?? false;
    const confidence = field(annotations, 'Confianza declarada', 'select');
    options(confidence, [['0', 'Sin declarar'], ['1', 'Necesito apoyo'], ['2', 'Puedo resolver con apuntes'], ['3', 'Puedo explicarlo']]);
    confidence.value = record?.confidence ?? 0;
    const notes = field(annotations, 'Notas personales', 'textarea');
    notes.maxLength = 4000;
    notes.value = record?.notes ?? '';
    if (record) {
      const reviewed = node(annotations, 'p', 'Última actividad: ');
      const reviewedAt = node(reviewed, 'time', record.reviewed);
      reviewedAt.dateTime = record.reviewed;
      node(annotations, 'p', 'Intentos incorrectos: ' + record.incorrect);
    }
    button(annotations, 'Guardar progreso de la lección', () => {
      update({ opened: true, completed: completed.checked, difficult: difficult.checked, confidence: Number(confidence.value), notes: notes.value }, 'Progreso de la lección registrado.');
    });
  }

  function mountLab(parent) {
    const panel = node(parent, 'section');
    panel.id = 'optimization-lab';
    node(panel, 'h4', 'Laboratorio: una ventana con plazos');
    node(panel, 'p', 'Modelo sintético. Todos los casos están disponibles en el minuto 0 y se ejecutan sin interrupción. La selección exacta enumera 2ⁿ conjuntos y ordena cada uno por plazo. Empates: menos minutos, luego primer conjunto enumerado. La alternativa voraz agrega por impacto/minuto cuando el nuevo conjunto cabe.');
    const capacity = field(panel, 'Capacidad en minutos', 'input');
    capacity.id = 'lab-capacity';
    capacity.value = '6';
    capacity.inputMode = 'numeric';
    capacity.maxLength = 4;
    const rows = field(panel, 'Una fila por caso: ID, duración, impacto, plazo', 'textarea');
    rows.id = 'lab-rows';
    rows.maxLength = 1200;
    rows.rows = 4;
    rows.value = 'A,4,9,6\nB,3,6,6\nC,3,6,6';
    const prediction = field(panel, 'Predice el impacto óptimo antes de simular', 'input');
    prediction.id = 'lab-prediction';
    prediction.inputMode = 'numeric';
    prediction.maxLength = 4;
    const result = node(panel, 'div');
    result.id = 'lab-result';
    const announce = node(panel, 'p');
    announce.setAttribute('role', 'status');
    for (const control of [rows, capacity, prediction]) control.addEventListener('input', () => {
      result.replaceChildren();
      announce.textContent = '';
    });
    button(panel, 'Comparar selección óptima y voraz', () => {
      result.replaceChildren();
      try {
        if (!/^\d{1,4}$/.test(prediction.value)) throw new Error('Registra primero una predicción numérica.');
        const input = globalThis.PortfolioOptimization.parse(capacity.value, rows.value);
        const { optimal, greedy, candidates } = globalThis.PortfolioOptimization.solve(input);
        announce.textContent = Number(prediction.value) === optimal.impact ? 'Tu predicción coincide.' : 'Revisa la combinación que produjo el máximo.';
        for (const [label, choice] of [['Óptima', optimal], ['Voraz', greedy]]) {
          const used = new Set(choice.slots.map(item => item.id));
          node(result, 'h5', label);
          node(result, 'p', 'Impacto: ' + choice.impact + '. Tiempo utilizado: ' + choice.time + ' de ' + input.capacity + ' minutos.');
          list(result, [...choice.slots.map(slot => slot.id + '. Minutos ' + slot.start + ' a ' + slot.end + '. Plazo: ' + slot.deadline + '.'),
            'Casos fuera de la selección: ' + (input.cases.filter(item => !used.has(item.id)).map(item => item.id).join(', ') || 'ninguno')]);
        }
        const feasible = candidates.filter(candidate => candidate.feasible);
        const details = node(result, 'details');
        node(details, 'summary', feasible.length + ' de ' + candidates.length + ' conjuntos factibles. Mostrar todos.');
        list(details, candidates.map(candidate => (candidate.slots.map(slot => slot.id).join(' + ') || 'Vacío') +
          '. Tiempo: ' + candidate.time + ' min. Impacto: ' + candidate.impact + '. Estado: ' +
          (candidate.feasible ? 'factible' : [candidate.time > input.capacity ? 'excede capacidad' : '',
            ...candidate.slots.filter(slot => slot.end > slot.deadline).map(slot => slot.id + ' vence antes de terminar')].filter(Boolean).join('; '))));
      } catch (error) {
        announce.textContent = error.message;
      }
    });
  }

  function mountThresholdLab(parent) {
    const panel = node(parent, 'section');
    panel.className = 'academy-lab-card';
    node(panel, 'h4', 'Laboratorio reproducible: umbral y matriz de confusión');
    node(panel, 'p', 'Ajusta el umbral congelado sobre puntuaciones sintéticas (formato: score,clase donde 1=defecto y 0=normal) y observa el impacto real en Recall, Precision, F1 y Falsos Positivos.');
    const threshold = field(panel, 'Umbral operativo (0.00 a 1.00)', 'input');
    threshold.type = 'number';
    threshold.step = '0.05';
    threshold.min = '0';
    threshold.max = '1';
    threshold.value = '0.60';
    const dataInput = field(panel, 'Muestras (score,etiqueta)', 'textarea');
    dataInput.rows = 4;
    dataInput.maxLength = 800;
    dataInput.value = '0.91,1\n0.64,1\n0.68,0\n0.22,0\n0.78,1\n0.35,0';
    const out = node(panel, 'div');
    const calc = () => {
      out.replaceChildren();
      const th = Number(threshold.value);
      if (!Number.isFinite(th) || th < 0 || th > 1) {
        node(out, 'p', 'Introduce un umbral válido entre 0 y 1.');
        return;
      }
      let tp = 0, fp = 0, fn = 0, tn = 0;
      const lines = dataInput.value.trim().split(/\r?\n/).filter(Boolean);
      for (const raw of lines) {
        const [sStr, yStr] = raw.split(',').map(v => v.trim());
        const score = Number(sStr);
        const y = Number(yStr);
        if (!Number.isFinite(score) || (y !== 0 && y !== 1)) {
          node(out, 'p', 'Formato inválido en fila: ' + raw + '. Usa score,0 o score,1.');
          return;
        }
        const pred = score >= th ? 1 : 0;
        if (pred === 1 && y === 1) tp++;
        else if (pred === 1 && y === 0) fp++;
        else if (pred === 0 && y === 1) fn++;
        else tn++;
      }
      const precision = tp + fp ? tp / (tp + fp) : 0;
      const recall = tp + fn ? tp / (tp + fn) : 0;
      const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
      const fpr = fp + tn ? fp / (fp + tn) : 0;
      node(out, 'p', 'TP=' + tp + ', FP=' + fp + ', FN=' + fn + ', TN=' + tn + ' | Recall: ' + (recall * 100).toFixed(1) + '%, Precision: ' + (precision * 100).toFixed(1) + '%, F1: ' + (f1 * 100).toFixed(1) + '%, FPR: ' + (fpr * 100).toFixed(1) + '%.');
    };
    button(panel, 'Evaluar umbral', calc);
    calc();
  }

  function mountDemandLab(parent) {
    const panel = node(parent, 'section');
    panel.className = 'academy-lab-card';
    node(panel, 'h4', 'Laboratorio reproducible: comparador Croston-SBA vs Promedio móvil');
    node(panel, 'p', 'Introduce una serie diaria de demanda intermitente separada por comas y compara Naive, Promedio móvil y Croston-SBA con factor de suavizado alfa.');
    const seriesInput = field(panel, 'Serie de demanda diaria (valores enteros >= 0)', 'input');
    seriesInput.value = '0, 0, 12, 0, 0, 0, 10, 0, 0, 14, 0, 0';
    const alphaInput = field(panel, 'Factor alfa (0.05 a 0.50)', 'input');
    alphaInput.type = 'number';
    alphaInput.step = '0.05';
    alphaInput.min = '0.05';
    alphaInput.max = '0.50';
    alphaInput.value = '0.20';
    const out = node(panel, 'div');
    const calc = () => {
      out.replaceChildren();
      const nums = seriesInput.value.split(',').map(v => Number(v.trim()));
      const alpha = Number(alphaInput.value);
      if (!nums.length || nums.some(n => !Number.isFinite(n) || n < 0) || !Number.isFinite(alpha) || alpha <= 0 || alpha > 1) {
        node(out, 'p', 'Revisa que todos los valores sean números >= 0 y alfa esté entre 0.05 y 0.50.');
        return;
      }
      const naive = nums[nums.length - 1];
      const ma = nums.reduce((a, b) => a + b, 0) / nums.length;
      const nonZero = nums.filter(n => n > 0);
      if (!nonZero.length) {
        node(out, 'p', 'Serie sin demanda positiva: todos los métodos pronostican 0.');
        return;
      }
      let z = nonZero[0];
      let p = Math.max(1, nums.length / nonZero.length);
      let q = 0;
      let started = false;
      for (const d of nums) {
        q++;
        if (d > 0) {
          if (!started) { z = d; started = true; }
          else {
            z = z + alpha * (d - z);
            p = p + alpha * (q - p);
          }
          q = 0;
        }
      }
      const croston = z / p;
      const sba = (1 - alpha / 2) * croston;
      const adi = nums.length / nonZero.length;
      node(out, 'p', 'ADI: ' + adi.toFixed(2) + ' días/pedido | Naive: ' + naive.toFixed(2) + ' | Promedio móvil: ' + ma.toFixed(2) + '/día | Croston clásico: ' + croston.toFixed(2) + '/día | Croston-SBA: ' + sba.toFixed(2) + '/día.');
    };
    button(panel, 'Comparar pronósticos', calc);
    calc();
  }

  topic.addEventListener('change', () => { populateRoutes(); populateLessons(); render(true); });
  route.addEventListener('change', () => { populateLessons(); render(true); });
  chooser.addEventListener('change', () => render(true));
  document.addEventListener('portfolio-study', event => selectLesson(event.detail));
  populateRoutes();
  populateLessons();
  render(false);
})();
