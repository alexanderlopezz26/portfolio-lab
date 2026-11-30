'use strict';
const catalog = globalThis.PORTFOLIO_CATALOG;
const byId = id => document.getElementById(id);
const normalize = value => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function add(parent, tag, text) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  parent.append(element);
  return element;
}

function link(parent, label, url) {
  const anchor = add(parent, 'a', label);
  anchor.href = url;
  return anchor;
}

function block(parent, label, text) {
  const panel = add(parent, 'details');
  add(panel, 'summary', label);
  add(panel, 'p', text || 'Sin información documentada.');
  return panel;
}

function commands(parent, label, text) {
  if (!text) return;
  add(parent, 'h4', label);
  const pre = add(parent, 'pre', text);
  pre.tabIndex = 0;
  const select = add(parent, 'button', 'Seleccionar comandos');
  select.type = 'button';
  select.addEventListener('click', () => {
    const range = document.createRange();
    range.selectNodeContents(pre);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    byId('status').textContent = 'Comandos seleccionados. Usa Ctrl+C para copiarlos.';
  });
}

function show(project) {
  const detail = byId('detail');
  detail.replaceChildren();
  add(detail, 'h3', project.name).id = 'project-title';
  add(detail, 'p', project.description);
  const facts = add(detail, 'dl');
  for (const [label, value] of [
    ['Versión documentada', project.version],
    ['Desarrollo y limitaciones', project.limitations],
    ['Tecnologías y competencias', project.technology],
    ['Runtime', project.runtime],
    ['HEAD local', project.git.commit ? (project.git.branch || 'HEAD separado') + ' · ' + project.git.commit : 'Desconocido'],
    ['Referencia remota almacenada', project.git.cached ? project.git.cachedRef + ' · ' + project.git.cached : 'Desconocida'],
    ['Comparación de referencias', project.git.relation],
    ['Remoto consultado', project.remoteEvidence || 'Sin evidencia de consulta.'],
    ['Árbol de trabajo', 'Estado actual desconocido. ' + (project.oldStatus || '')],
    ['Pruebas', project.testsEvidence || 'Comandos documentados. Sin resultados recopilados en esta actualización.']
  ]) {
    add(facts, 'dt', label);
    add(facts, 'dd', value || 'Desconocido');
  }
  for (const item of project.links) link(detail, item.label, item.url);
  if (globalThis.PortfolioLessons?.routes.some(route => route.id === project.id)) {
    link(detail, 'Estudiar este proyecto', '#academy').addEventListener('click', () => {
      document.dispatchEvent(new CustomEvent('portfolio-study', { detail: project.id }));
    });
  }
  if (project.remote && /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(project.remote)) {
    link(detail, 'Repositorio · requiere conexión', project.remote);
  }
  if (project.needsReview) add(detail, 'p', 'Revisión pendiente: verifica versión, comandos, referencias y explicación técnica contra las fuentes.');
  block(detail, 'Qué estudiar y explicar', project.study);
  const maintenance = block(detail, 'Instalación, ejecución y pruebas', 'Desde la raíz del proyecto cuando decidas ejecutar los comandos.');
  commands(maintenance, 'Instalación', project.install);
  commands(maintenance, 'Ejecución', project.run);
  commands(maintenance, 'Pruebas', project.tests);
  const evidence = block(detail, 'Fuentes e historial local', 'Revisión de la ficha: ' + (project.baseline || 'sin referencia'));
  const sources = add(evidence, 'ul');
  for (const source of project.sources) add(sources, 'li', source.relative + (source.kind ? ' · ' + source.kind : '') + (source.digest ? ' · SHA-256 ' + source.digest : ' · ausente'));
  const timeline = add(evidence, 'ol');
  for (const snapshot of project.history.toReversed()) {
    add(timeline, 'li', snapshot.date + ' · ' + (snapshot.commit || 'HEAD desconocido') + ' · ' + (snapshot.changes.join(', ') || 'Lectura inicial'));
  }
}

if (!catalog || catalog.schema !== 1) {
  byId('status').textContent = 'Catálogo no disponible. Consulta el README.';
} else {
  let selected;
  byId('edition').textContent = 'v' + catalog.version + ' · ' + (catalog.mode === 'local' ? 'Edición local' : 'Demo sintética');
  byId('snapshot').textContent = catalog.updated ? 'Catálogo actualizado · ' + new Date(catalog.updated).toLocaleString('es-MX') : 'Datos ficticios para la demostración';
  for (const anchor of document.querySelectorAll('[data-app]')) anchor.href = anchor.dataset.app;
  if (catalog.mode === 'local') link(byId('legacy'), 'Índice original conservado', '../../PORTFOLIO_INDEX/index.html');

  function render() {
    const query = normalize(byId('search').value.trim());
    const relation = byId('filter').value;
    const matches = catalog.projects.filter(project =>
      (!relation || project.git.relation === relation) &&
      query.split(/\s+/).every(word => normalize([project.name, project.version, project.description, project.technology, project.study, project.limitations].join(' ')).includes(word)));
    if (!matches.some(project => project.id === selected)) selected = matches[0]?.id;
    const list = byId('projects');
    list.replaceChildren();
    byId('status').textContent = matches.length + (matches.length === 1 ? ' proyecto' : ' proyectos');
    for (const project of matches) {
      const button = add(list, 'button', project.name);
      button.type = 'button';
      button.setAttribute('aria-pressed', String(project.id === selected));
      button.addEventListener('click', () => {
        selected = project.id;
        for (const item of list.children) item.setAttribute('aria-pressed', String(item === button));
        show(project);
      });
    }
    if (matches.length) show(matches.find(project => project.id === selected));
    else {
      byId('detail').replaceChildren();
      add(byId('detail'), 'h3', 'Sin coincidencias').id = 'project-title';
      add(byId('detail'), 'p', 'Cambia los términos o el filtro para volver al catálogo.');
    }
  }

  for (const project of catalog.projects.filter(project => project.id !== 'herramienta')) {
    add(byId('route'), 'li', project.name + ' · ' + project.study);
  }
  byId('search').addEventListener('input', render);
  byId('filter').addEventListener('change', render);
  render();
}
