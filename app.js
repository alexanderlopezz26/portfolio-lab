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
  const safe = typeof url === 'string' ? url.trim() : '';
  if (!safe || (/^[a-z][a-z0-9+.-]*:/i.test(safe) && !/^(https?|file):/i.test(safe))) {
    return add(parent, 'span', label);
  }
  const anchor = add(parent, 'a', label);
  anchor.href = safe;
  if (/^https?:/i.test(safe)) {
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
  }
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
  const copyBtn = add(parent, 'button', 'Copiar comandos');
  copyBtn.type = 'button';
  copyBtn.addEventListener('click', async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        copyBtn.textContent = 'Copiado ✓';
        copyBtn.classList.add('is-copied');
        byId('status').textContent = 'Comandos copiados al portapapeles.';
        setTimeout(() => {
          copyBtn.textContent = 'Copiar comandos';
          copyBtn.classList.remove('is-copied');
        }, 1800);
        return;
      }
    } catch {}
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
  const titleRow = add(detail, 'div');
  titleRow.className = 'detail-title-row';
  add(titleRow, 'h3', project.name).id = 'project-title';
  if (project.pageUrl) {
    const pageCta = link(titleRow, 'Abrir ficha técnica independiente', project.pageUrl);
    pageCta.className = 'atlas-cta';
  }
  if (project.highlight) {
    const badge = add(detail, 'p', project.highlight);
    badge.className = 'project-highlight';
  }
  if (project.problem) {
    const prob = add(detail, 'p', project.problem);
    prob.className = 'project-problem';
  }
  add(detail, 'p', project.description);
  if (Array.isArray(project.verificationMatrix) && project.verificationMatrix.length) {
    const levels = catalog.verificationLevels || {};
    const counts = new Map();
    for (const item of project.verificationMatrix) {
      counts.set(item.status, (counts.get(item.status) || 0) + 1);
    }
    const strip = add(detail, 'div');
    strip.className = 'verification-strip';
    strip.setAttribute('aria-label', 'Resumen de niveles de verificación');
    for (const [statusKey, count] of counts.entries()) {
      const meta = levels[statusKey] || { label: statusKey, tone: 'neutral' };
      const pill = add(strip, 'span', meta.label + ': ' + count);
      pill.className = 'status-badge tone-' + meta.tone;
    }
  }
  const facts = add(detail, 'dl');
  facts.className = 'project-facts';
  const rows = catalog.mode === 'public'
    ? [
        ['Release publicada', project.version],
        ['Tecnologías y competencias', project.technology],
        ['Runtime', project.runtime],
        ['Alcance y límites', project.limitations],
        ['CI y pruebas', project.testsEvidence || 'Suite automatizada en GitHub Actions.'],
        ['Estado público', project.remoteEvidence || 'Repositorio público verificado.']
      ]
    : [
        ['Versión documentada', project.version],
        ['Desarrollo y limitaciones', project.limitations],
        ['Tecnologías y competencias', project.technology],
        ['Runtime', project.runtime],
        ['Rama local', project.git.branch || 'Desconocida'],
        ['Commit local', project.git.commit || 'Desconocido'],
        ['Referencia remota', project.git.cachedRef || 'Desconocida'],
        ['Commit remoto almacenado', project.git.cached || 'Desconocido'],
        ['Comparación de referencias', project.git.relation],
        ['Remoto consultado', project.remoteEvidence || 'Sin evidencia de consulta.'],
        ['Árbol de trabajo', 'Estado actual desconocido. ' + (project.oldStatus || '')],
        ['Pruebas', project.testsEvidence || 'Comandos documentados. Sin resultados recopilados en esta actualización.']
      ];
  for (const [label, value] of rows) {
    add(facts, 'dt', label);
    add(facts, 'dd', value || 'Desconocido');
  }
  for (const item of project.links) link(detail, item.label, item.url);
  if (project.downloadableSample) {
    const dl = link(detail, project.downloadableSample.label, project.downloadableSample.file);
    dl.download = project.downloadableSample.file.split('/').pop();
  }
  const atlasInfo = globalThis.PORTFOLIO_ATLAS_SUMMARY?.projects?.[project.id];
  if (atlasInfo?.summary) {
    const box = add(detail, 'section');
    box.className = 'atlas-preview';
    box.setAttribute('aria-label', 'Resumen del Atlas arquitectónico');
    const head = add(box, 'div');
    head.className = 'atlas-preview-head';
    add(head, 'h4', 'Arquitectura y módulos (Atlas local)');
    const cta = link(head, 'Explorar en Atlas interactivo', 'atlas.html#project=' + encodeURIComponent(project.id));
    cta.className = 'atlas-cta';
    const stats = atlasInfo.summary.stats;
    if (stats) {
      const metrics = add(box, 'div');
      metrics.className = 'atlas-metrics';
      for (const [val, lbl] of [
        [stats.files, 'Módulos'],
        [stats.classes, 'Clases'],
        [stats.functions + stats.methods, 'Funciones y métodos'],
        [stats.libraries, 'Bibliotecas'],
      ]) {
        const card = add(metrics, 'div');
        card.className = 'atlas-metric';
        add(card, 'strong', String(val));
        add(card, 'span', lbl);
      }
    }
    const layers = atlasInfo.summary.layers || [];
    if (layers.length) {
      const listEl = add(box, 'div');
      listEl.className = 'atlas-layers';
      for (const layer of layers) {
        const pill = add(listEl, 'span', layer.label + ' (' + layer.count + ')');
        pill.className = 'atlas-layer-pill';
      }
    }
    const keyMods = atlasInfo.summary.keyModules || [];
    if (keyMods.length) {
      add(box, 'p', 'Módulos centrales: ' + keyMods.slice(0, 4).map(m => m.path).join(', ')).className = 'atlas-key-mods';
    }
  }
  if (globalThis.PortfolioLessons?.routes.some(route => route.id === project.id)) {
    link(detail, 'Estudiar este proyecto', '#academy').addEventListener('click', () => {
      document.dispatchEvent(new CustomEvent('portfolio-study', { detail: project.id }));
    });
  }
  if (project.remote && /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(project.remote)) {
    link(detail, 'Repositorio (requiere conexión)', project.remote);
  }
  if (project.needsReview) add(detail, 'p', 'Revisión pendiente: verifica versión, comandos, referencias y explicación técnica contra las fuentes.');
  block(detail, 'Qué estudiar y explicar', project.study);
  const maintenance = block(detail, 'Instalación, ejecución y pruebas', 'Desde la raíz del proyecto cuando decidas ejecutar los comandos.');
  commands(maintenance, 'Instalación', project.install);
  commands(maintenance, 'Ejecución', project.run);
  commands(maintenance, 'Pruebas', project.tests);
  const evidence = block(detail, 'Fuentes e historial local', 'Revisión de la ficha: ' + (project.baseline || 'sin referencia'));
  const sources = add(evidence, 'ul');
  sources.className = 'project-sources';
  for (const source of project.sources) {
    const item = add(sources, 'li');
    item.className = 'source-item';
    add(item, 'strong', source.relative);
    add(item, 'span', source.kind ? 'Tipo de fuente: ' + source.kind : 'Fuente permanente');
    add(item, 'code', source.digest ? 'SHA-256: ' + source.digest : 'Huella: ausente');
  }
  const timeline = add(evidence, 'ol');
  timeline.className = 'project-history';
  for (const snapshot of project.history.toReversed()) {
    const item = add(timeline, 'li');
    const date = add(item, 'time', snapshot.date);
    date.dateTime = snapshot.date;
    add(item, 'code', snapshot.commit || 'HEAD desconocido');
    add(item, 'p', snapshot.changes.join(', ') || 'Lectura inicial');
  }
}

if (!catalog || catalog.schema !== 1) {
  byId('status').textContent = 'Catálogo no disponible. Consulta el README.';
} else {
  let selected;
  let activeTag = '';
  byId('edition').textContent = 'v' + catalog.version;
  byId('edition-mode').textContent = catalog.mode === 'local'
    ? 'Edición local'
    : (catalog.mode === 'public' ? 'Portafolio público' : 'Demo sintética');
  if (catalog.updated) {
    byId('snapshot').textContent = catalog.mode === 'public' ? 'Portafolio verificado, ' : 'Catálogo actualizado ';
    const updated = add(byId('snapshot'), 'time', new Date(catalog.updated).toLocaleDateString('es-MX'));
    updated.dateTime = catalog.updated;
  } else {
    byId('snapshot').textContent = 'Catálogo técnico del portafolio';
  }
  for (const anchor of document.querySelectorAll('[data-app]')) anchor.href = anchor.dataset.app;
  if (catalog.mode === 'local') link(byId('legacy'), 'Índice original conservado', '../../PORTFOLIO_INDEX/index.html');

  for (const project of catalog.projects) {
    project._searchKey = normalize([project.name, project.version, project.highlight || '', project.description, project.technology, project.study, project.limitations, ...(project.tags || [])].join(' '));
  }

  function render() {
    const query = normalize(byId('search').value.trim());
    const relation = byId('filter').value;
    const words = query ? query.split(/\s+/) : [];
    const matches = catalog.projects.filter(project =>
      (!relation || project.git.relation === relation) &&
      (!activeTag || (Array.isArray(project.tags) && project.tags.includes(activeTag))) &&
      words.every(word => project._searchKey.includes(word)));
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
      const resetBtn = add(byId('detail'), 'button', 'Restablecer filtros');
      resetBtn.type = 'button';
      resetBtn.className = 'tag-pill';
      resetBtn.addEventListener('click', () => {
        byId('search').value = '';
        byId('filter').value = '';
        activeTag = '';
        for (const btn of document.querySelectorAll('#tag-filters button[data-tag]')) {
          btn.setAttribute('aria-pressed', String((btn.dataset.tag || '') === ''));
        }
        render();
        byId('search').focus();
      });
    }
  }

  const tagContainer = byId('tag-filters');
  if (tagContainer) {
    tagContainer.addEventListener('click', event => {
      const pill = event.target.closest('button[data-tag]');
      if (!pill) return;
      activeTag = pill.dataset.tag || '';
      for (const btn of tagContainer.querySelectorAll('button[data-tag]')) {
        btn.setAttribute('aria-pressed', String(btn === pill));
      }
      render();
    });
  }

  for (const project of catalog.projects.filter(project => project.id !== 'herramienta')) {
    const item = add(byId('route'), 'li');
    add(item, 'strong', project.name);
    add(item, 'p', project.study);
  }
  const updateNavigation = () => {
    const current = location.hash || '#catalogo';
    for (const anchor of document.querySelectorAll('aside nav a[href^="#"]')) {
      if (anchor.hash === current) anchor.setAttribute('aria-current', 'location');
      else anchor.removeAttribute('aria-current');
    }
  };
  window.addEventListener('hashchange', updateNavigation);
  updateNavigation();
  byId('search').addEventListener('input', render);
  byId('filter').addEventListener('change', render);
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      const input = byId('search');
      if (input) { input.focus(); input.select(); }
    }
  });
  render();
}
