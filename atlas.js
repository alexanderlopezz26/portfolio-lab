'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const data = globalThis.PORTFOLIO_ATLAS;

  for (const anchor of document.querySelectorAll('[data-app]')) {
    anchor.href = anchor.dataset.app;
  }

  if (!data || !Array.isArray(data.systems) || !Array.isArray(data.nodes)) {
    $('canvasBody').textContent = 'Atlas no disponible. Ejecuta npm run refresh o python scripts/build-atlas.py.';
    return;
  }

  const badge = $('atlas-mode-badge');
  if (badge) {
    badge.textContent = data.mode === 'local'
      ? 'Edición local (' + data.systems.length + ' proyectos)'
      : (data.mode === 'public' ? 'Portafolio público (' + data.systems.length + ' proyectos)' : 'Demo sintética');
  }

  const byId = new Map(data.nodes.map(node => [node.id, node]));
  const children = new Map();
  const incoming = new Map();
  const outgoing = new Map();

  const types = {
    system: 'Proyecto',
    folder: 'Carpeta',
    file: 'Archivo / módulo',
    class: 'Clase',
    function: 'Función',
    method: 'Método',
    library: 'Biblioteca',
  };

  const relations = {
    contains: 'Contiene',
    import: 'Importa',
    call: 'Llamada candidata',
    inherit: 'Herencia candidata',
  };

  const panes = {
    architecture: 'Arquitectura y capas',
    map: 'Mapa de relaciones',
    flow: 'Flujo estructural',
    sequence: 'Secuencia de llamadas',
    libraries: 'Bibliotecas y dependencias',
    ecosystem: 'Ecosistema compartido y protocolos',
  };

  const layerLabels = {
    entry: 'Entrada, API e Interfaz',
    domain: 'Dominio y Lógica Central',
    data: 'Persistencia y Datos',
    infra: 'Configuración e Infraestructura',
  };

  const state = {
    system: null,
    selected: null,
    view: 'architecture',
    graphPage: 0,
    flowPage: 0,
  };

  function index(map, key, value) {
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(value);
  }

  const stripDiacritics = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const systemMap = new Map(data.systems.map(system => [system.id, system]));

  for (const node of data.nodes) {
    node._searchKey = stripDiacritics(node.name + ' ' + (node.path || '') + ' ' + (node.module || ''));
    index(children, node.parent, node);
  }
  for (const edge of data.edges) {
    index(incoming, edge.target, edge);
    index(outgoing, edge.origin, edge);
  }

  const from = id => outgoing.get(id) || [];
  const to = id => incoming.get(id) || [];
  const owned = id => children.get(id) || [];
  const systemOf = id => systemMap.get(id);
  const line = n => (n ? 'L' + n : '');
  const label = node => node.name + (node.line && node.kind !== 'file' ? ' (' + line(node.line) + ')' : '');

  function el(tag, value, className) {
    const item = document.createElement(tag);
    if (value != null) item.textContent = value;
    if (className) item.className = className;
    return item;
  }

  function btn(value, onClick, className) {
    const item = el('button', value, className);
    item.type = 'button';
    item.addEventListener('click', onClick);
    return item;
  }

  function heading(target, value) {
    target.append(el('h3', value));
  }

  function list(target, values, render = value => document.createTextNode(value), ordered = false) {
    const result = el(ordered ? 'ol' : 'ul', null, 'rows');
    for (const value of values) {
      const row = el('li');
      row.append(render(value));
      result.append(row);
    }
    target.append(result);
  }

  function facts(target, items) {
    const table = el('dl', null, 'facts');
    for (const [name, value] of items) {
      if (value) table.append(el('dt', name), el('dd', value));
    }
    target.append(table);
  }

  function jump(id, title) {
    const node = byId.get(id);
    if (!node) return el('span', title || id);
    return btn(title || label(node), () => pick(id, false, 'view-title'), 'jump');
  }

  function nearestFile(node) {
    return node.kind === 'file' ? node : byId.get(node.file);
  }

  function inFile(file) {
    const queue = [...owned(file.id)];
    for (let i = 0; i < queue.length; i++) queue.push(...owned(queue[i].id));
    return queue;
  }

  function directImports(node) {
    const initial = node.kind === 'file' ? [node, ...inFile(node)] : [node];
    return initial.flatMap(item => from(item.id).filter(edge => edge.kind === 'import'));
  }

  function importReach(node) {
    const first = new Set(directImports(node).map(edge => edge.target));
    const seen = new Set([node.id, ...first]);
    const queue = [...first];
    const indirect = [];
    for (let i = 0; i < queue.length; i++) {
      for (const edge of directImports(byId.get(queue[i]))) {
        if (seen.has(edge.target)) continue;
        seen.add(edge.target);
        queue.push(edge.target);
        indirect.push(edge.target);
      }
    }
    return { first: [...first], indirect };
  }

  function pick(id, keepView, focus) {
    const node = byId.get(id);
    if (!node) return;
    state.selected = id;
    if (node.system !== state.system) {
      $('search').value = '';
      $('kind').value = '';
    }
    state.system = node.system;
    state.graphPage = 0;
    state.flowPage = 0;
    if (!keepView) {
      if (node.kind === 'system') state.view = 'architecture';
      else if (state.view === 'libraries' || state.view === 'architecture') state.view = 'map';
    }
    render();
    if (focus === 'tree') {
      const item = [...$('tree').querySelectorAll('button')].find(b => b.dataset.node === id);
      if (item) item.focus({ preventScroll: true });
    } else if (focus && $(focus)) {
      $(focus).focus({ preventScroll: true });
    }
  }

  function reset() {
    Object.assign(state, { system: null, selected: null, view: 'architecture', graphPage: 0, flowPage: 0 });
    for (const id of ['search', 'kind', 'relation', 'direction']) $(id).value = '';
    $('level').value = 'symbols';
    render();
  }

  function svg(tag, values, content) {
    const item = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(values)) item.setAttribute(name, value);
    if (content != null) item.textContent = content;
    return item;
  }

  function figure(target, width, height, title, className = '') {
    const wrap = el('div', null, 'figure ' + className);
    const image = svg('svg', { viewBox: '0 0 ' + width + ' ' + height, width, height, role: 'group', 'aria-label': title });
    const defs = svg('defs', {});
    const tip = svg('marker', { id: 'arrow', orient: 'auto', markerWidth: 7, markerHeight: 7, refX: 6, refY: 3.5 });
    tip.append(svg('path', { d: 'M0 0 L7 3.5 L0 7 Z', fill: 'context-stroke' }));
    defs.append(tip);
    image.append(defs);
    wrap.append(image);
    target.append(wrap);
    return image;
  }

  function svgText(svgParent, x, y, value, small = false) {
    svgParent.append(svg('text', { x, y, class: small ? 'diagramMinor' : 'diagramText' }, value));
  }

  function shortened(value, limit = 28) {
    return value.length <= limit ? value : value.slice(0, limit - 1) + '…';
  }

  function diagramBox(parent, x, y, w, title, caption, id, center = false) {
    const tr = text => (globalThis.PortfolioLabI18n?.translateText ? globalThis.PortfolioLabI18n.translateText(text) : text);
    const tTitle = tr(title);
    const tCaption = tr(caption);
    const g = svg('g', { class: center ? 'center' : '' });
    g.append(svg('rect', { x, y, width: w, height: 48, rx: 7, class: 'nodeShape' }));
    svgText(g, x + 9, y + 19, shortened(tTitle, Math.floor(w / 7.5)));
    svgText(g, x + 9, y + 36, shortened(tCaption, Math.floor(w / 6.8)), true);
    g.append(svg('title', {}, tTitle + ' - ' + tCaption));
    if (id) {
      g.setAttribute('role', 'button');
      g.setAttribute('tabindex', '0');
      g.setAttribute('aria-label', tTitle + ' - ' + tCaption);
      const activate = () => pick(id, false, 'view-title');
      g.addEventListener('click', activate);
      g.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          activate();
        }
      });
    }
    parent.append(g);
  }

  function connector(parent, x1, y1, x2, y2, kind, arrow = true) {
    const attrs = { x1, y1, x2, y2, class: 'link ' + kind };
    if (arrow) attrs['marker-end'] = 'url(#arrow)';
    parent.append(svg('line', attrs));
  }

  function pager(target, page, count, size, change) {
    const pages = Math.ceil(count / size);
    if (pages <= 1) return;
    const bar = el('div', null, 'mapControls');
    const prev = btn('Anterior', () => change(page - 1));
    const next = btn('Siguiente', () => change(page + 1));
    prev.disabled = page === 0;
    next.disabled = page + 1 >= pages;
    bar.append(prev, el('p', 'Página ' + (page + 1) + ' de ' + pages, 'caption'), next);
    target.append(bar);
  }

  function renderSystems() {
    const region = $('systems');
    region.replaceChildren();
    for (const system of data.systems) {
      const langs = Object.entries(system.languages || {}).map(([k, v]) => v + ' ' + k).join(', ');
      const item = btn(system.name, () => {
        state.view = 'architecture';
        pick(system.node, true, 'view-title');
      });
      item.dataset.system = system.id;
      item.setAttribute('aria-pressed', String(system.id === state.system));
      const stats = system.summary?.stats;
      const meta = langs + (stats ? ' | ' + stats.classes + ' clases, ' + (stats.functions + stats.methods) + ' funciones' : '');
      item.append(el('small', meta));
      region.append(item);
    }
  }

  function treeButton(node) {
    const item = btn(label(node), () => pick(node.id, false, 'tree'), 'treeItem');
    item.dataset.node = node.id;
    item.title = node.path || node.name;
    if (node.id === state.selected) item.setAttribute('aria-current', 'true');
    return item;
  }

  function renderTree() {
    const search = stripDiacritics($('search').value.trim());
    const kind = $('kind').value;
    const level = $('level').value;
    const area = $('tree');
    area.replaceChildren();

    const active = new Set();
    for (let id = state.selected; id; id = byId.get(id)?.parent) active.add(id);

    const matches = data.nodes.filter(node =>
      (!state.system || node.system === state.system) &&
      (!kind || node.kind === kind) &&
      (level !== 'files' || !['class', 'function', 'method'].includes(node.kind)) &&
      (!search || node._searchKey.includes(search))
    );

    $('treeStatus').textContent = matches.length + ' elementos visibles';

    if (search || kind) {
      list(area, matches.slice(0, 120), treeButton);
      if (matches.length > 120) area.append(el('p', 'Se muestran 120 resultados. Acota la búsqueda.', 'caption'));
      return;
    }

    const included = new Set(matches.map(node => node.id));
    function branch(nodes, depth) {
      const ul = el('ul');
      for (const node of nodes.filter(item => included.has(item.id))) {
        const li = el('li');
        const descendants = owned(node.id).filter(item => included.has(item.id));
        if (descendants.length) {
          const group = el('details');
          group.open = active.has(node.id) || depth === 0;
          group.append(el('summary', node.name), treeButton(node));
          let mounted = false;
          const mount = () => {
            if (group.open && !mounted) {
              group.append(branch(descendants, depth + 1));
              mounted = true;
            }
          };
          group.addEventListener('toggle', mount);
          mount();
          li.append(group);
        } else {
          li.append(treeButton(node));
        }
        ul.append(li);
      }
      return ul;
    }
    area.append(branch(owned(null), 0));
  }

  function safeExternalLink(labelText, url, className = 'jump doc-link') {
    const safe = typeof url === 'string' ? url.trim() : '';
    if (!safe || (/^[a-z][a-z0-9+.-]*:/i.test(safe) && !/^(https?|file):/i.test(safe))) {
      return el('span', labelText);
    }
    const anchor = el('a', labelText, className);
    anchor.href = safe;
    if (/^https?:/i.test(safe)) {
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
    }
    return anchor;
  }

  function renderArchitecture(target) {
    const sys = state.system ? systemOf(state.system) : null;
    if (!sys) {
      target.append(el('p', 'Selecciona un proyecto arriba para inspeccionar su arquitectura por capas, módulos clave, dependencias y diagramas de flujo.', 'message'));
      const cols = Math.min(3, data.systems.length);
      const rows = Math.ceil(data.systems.length / cols);
      const width = 220 * cols + 30;
      const height = 84 * rows + 50;
      const image = figure(target, width, height, 'Resumen de proyectos del portafolio');
      svgText(image, 18, 28, 'SELECCIONA UN PROYECTO PARA EXPLORAR SU ARQUITECTURA', true);
      data.systems.forEach((system, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const s = system.summary?.stats;
        const caption = s ? s.files + ' módulos, ' + (s.functions + s.methods) + ' funciones' : system.files.length + ' archivos';
        diagramBox(image, 18 + col * 220, 46 + row * 74, 204, system.name, caption, system.node);
      });
      return;
    }

    if (sys.description) {
      target.append(el('p', sys.description, 'message'));
    }

    const navStrip = el('div', null, 'doc-nav-strip');
    if (sys.productPage) {
      navStrip.append(safeExternalLink('Abrir ficha técnica del producto', sys.productPage));
    }
    if (sys.docsUrl) {
      navStrip.append(safeExternalLink('Documentación ARCHITECTURE.md', sys.docsUrl));
    }
    if (sys.repoUrl) {
      navStrip.append(safeExternalLink('Repositorio en GitHub', sys.repoUrl));
    }
    if (navStrip.children.length) target.append(navStrip);

    const stats = sys.summary?.stats;
    if (stats) {
      const kpis = el('div', null, 'kpi-grid');
      for (const [val, lbl] of [
        [stats.files, 'Módulos analizados'],
        [stats.classes, 'Clases'],
        [stats.functions + stats.methods, 'Funciones y métodos'],
        [stats.libraries, 'Bibliotecas usadas'],
        [stats.omitted + stats.skipped, 'Entradas omitidas por privacidad'],
      ]) {
        const card = el('div', null, 'kpi-card');
        card.append(el('strong', String(val)), el('span', lbl));
        kpis.append(card);
      }
      target.append(kpis);
    }

    const metaGroups = [
      ['Bases de datos y almacenamiento', sys.databases],
      ['APIs y rutas verificadas', sys.apis],
      ['Protocolos e integraciones', sys.protocols],
      ['Herramientas y runtimes', sys.tools],
    ].filter(([, arr]) => Array.isArray(arr) && arr.length > 0);
    if (metaGroups.length) {
      heading(target, 'Componentes de infraestructura, APIs y protocolos');
      const infraGrid = el('div', null, 'infra-grid');
      for (const [title, items] of metaGroups) {
        const card = el('div', null, 'infra-card');
        card.append(el('h4', title));
        const chips = el('div', null, 'layer-chips');
        for (const item of items) {
          chips.append(el('span', item, 'meta-chip'));
        }
        card.append(chips);
        infraGrid.append(card);
      }
      target.append(infraGrid);
    }

    const layers = sys.summary?.layers || [];
    const flows = sys.summary?.layerFlows || [];
    if (layers.length) {
      heading(target, 'Diagrama de capas y flujo de dependencias');
      const boxW = 165;
      const gap = 28;
      const svgW = Math.max(540, layers.length * (boxW + gap) + 30);
      const svgH = 190;
      const image = figure(target, svgW, svgH, 'Arquitectura por capas de ' + sys.name);
      svgText(image, 18, 24, 'CAPAS FUNCIONALES DETECTADAS POR ANÁLISIS ESTÁTICO', true);

      const positions = new Map();
      layers.forEach((layer, idx) => {
        const x = 18 + idx * (boxW + gap);
        const y = 52;
        positions.set(layer.id, { x: x + boxW / 2, y: y + 48 });
        const firstMod = layer.modules[0]?.id || sys.node;
        diagramBox(image, x, y, boxW, layer.label, layer.count + (layer.count === 1 ? ' módulo' : ' módulos'), firstMod);
      });

      flows.slice(0, 6).forEach((fl, idx) => {
        const a = positions.get(fl.from);
        const b = positions.get(fl.to);
        if (!a || !b) return;
        const arcY = 122 + (idx % 3) * 20;
        const path = svg('path', {
          d: `M ${a.x} ${a.y} Q ${(a.x + b.x) / 2} ${arcY} ${b.x} ${b.y}`,
          class: 'link import',
          'marker-end': 'url(#arrow)',
        });
        image.append(path);
        svgText(image, (a.x + b.x) / 2 - 14, arcY - 2, fl.count + ' ref', true);
      });

      const grid = el('div', null, 'layer-grid');
      for (const layer of layers) {
        const card = el('div', null, 'layer-card');
        card.dataset.layer = layer.id;
        card.append(el('h4', layer.label + ' (' + layer.count + ')'));
        const chips = el('div', null, 'layer-chips');
        for (const mod of layer.modules) {
          chips.append(jump(mod.id, mod.name));
        }
        card.append(chips);
        grid.append(card);
      }
      target.append(grid);
    }

    const keyModules = sys.summary?.keyModules || [];
    if (keyModules.length) {
      heading(target, 'Módulos centrales (mayor conectividad)');
      list(target, keyModules, mod => {
        const row = el('span');
        row.append(
          jump(mod.id, mod.path),
          document.createTextNode(' (' + mod.layer + ', ' + mod.connections + ' conexiones)')
        );
        return row;
      });
    }

    const entrypoints = sys.summary?.entrypoints || [];
    if (entrypoints.length) {
      heading(target, 'Puntos de entrada e interfaz');
      const chips = el('div', null, 'layer-chips');
      for (const ep of entrypoints) {
        chips.append(jump(ep.id, ep.path));
      }
      target.append(chips);
    }
  }

  function renderMap(target, node) {
    if (!node) {
      renderArchitecture(target);
      return;
    }
    const kind = $('relation').value;
    const direction = $('direction').value;
    const edges = [
      ...(direction === 'out' ? [] : to(node.id).map(edge => ({ edge, other: edge.origin, dir: 'in' }))),
      ...(direction === 'in' ? [] : from(node.id).map(edge => ({ edge, other: edge.target, dir: 'out' }))),
    ].filter(item => !kind || item.edge.kind === kind);

    const neighbors = new Map();
    for (const item of edges) index(neighbors, item.dir + item.other, item);
    const groups = [...neighbors.values()];

    if (!groups.length) {
      target.append(el('p', 'Sin relaciones directas para esta selección y filtro.', 'message'));
      return;
    }

    const page = Math.min(state.graphPage, Math.ceil(groups.length / 12) - 1);
    const slice = groups.slice(page * 12, (page + 1) * 12);
    const left = slice.filter(group => group[0].dir === 'in');
    const right = slice.filter(group => group[0].dir === 'out');
    const height = Math.max(200, 64 * Math.max(left.length, right.length) + 64);

    const image = figure(target, 710, height, 'Relaciones directas de ' + node.name);
    const middle = Math.round(height / 2) - 24;
    svgText(image, 16, 24, 'ENTRANTES', true);
    svgText(image, 496, 24, 'SALIENTES', true);

    for (const [side, groupsHere] of [[true, left], [false, right]]) {
      for (const [number, group] of groupsHere.entries()) {
        const other = byId.get(group[0].other);
        const y = 42 + number * 64;
        const kinds = [...new Set(group.map(item => item.edge.kind))];
        kinds.forEach((rel, i) => {
          const offset = (i - (kinds.length - 1) / 2) * 5;
          if (side) connector(image, 224, y + 24 + offset, 274, middle + 24 + offset, rel);
          else connector(image, 436, middle + 24 + offset, 486, y + 24 + offset, rel);
        });
        diagramBox(image, side ? 14 : 488, y, 208, other.name, types[other.kind] || other.kind, other.id);
      }
    }

    diagramBox(image, 275, middle, 160, node.name, types[node.kind] || node.kind, null, true);

    const legend = el('div', null, 'legend');
    legend.append(
      el('span', 'Estructura', 'structure'),
      el('span', 'Importación estática'),
      el('span', 'Llamada o herencia candidata', 'inferred')
    );
    target.append(legend);
    pager(target, page, groups.length, 12, n => {
      state.graphPage = n;
      renderCanvas();
      $('view-title').focus();
    });
  }

  function renderFlow(target, node) {
    if (!node?.steps?.length) {
      target.append(el('p', 'Selecciona un archivo, clase, función o método con instrucciones para ver su flujo estructural.', 'message'));
      return;
    }
    target.append(el('p', 'Mapa sintáctico de bloques, condiciones, bucles y cierres sin exponer literales ni código.', 'caption'));
    const steps = node.steps;
    const start = state.flowPage * 10;
    const visible = steps.slice(start, start + 10);
    const image = figure(target, 540, 60 * visible.length + 24, 'Flujo por bloques', 'flowFigure');
    const active = new Map();

    for (const [i, step] of visible.entries()) {
      const depth = Math.min(7, step.depth);
      const x = 18 + depth * 24;
      const y = 12 + i * 60;
      const prev = active.get(step.depth - 1);
      if (prev) connector(image, prev.x + 6, prev.y + 48, x, y + 24, 'guide');
      else if (i && step.depth === visible[i - 1].depth) {
        connector(image, x + 11, y - 12, x + 11, y, 'guide', false);
      }
      active.set(step.depth, { x, y });
      diagramBox(
        image, x, y, 514 - x,
        line(step.line) + ' ' + step.label,
        [step.region, step.detail].filter(Boolean).join(' - ') || 'Instrucción del bloque'
      );
    }

    pager(target, state.flowPage, steps.length, 10, n => {
      state.flowPage = n;
      renderCanvas();
      $('view-title').focus();
    });
    if (node.flowLimited) target.append(el('p', 'Vista acotada por tamaño o profundidad.', 'caution'));
  }

  function renderSequence(target, node) {
    const events = node ? [
      ...from(node.id).filter(edge => edge.kind === 'call').map(edge => ({
        line: edge.line,
        id: edge.target,
        name: edge.api || byId.get(edge.target)?.name || 'llamada',
      })),
      ...(node.unresolved || []).filter(site => site.kind === 'call').map(site => ({ line: site.line, name: site.name })),
    ].sort((a, b) => a.line - b.line) : [];

    if (!events.length) {
      target.append(el('p', 'Selecciona una función, método o archivo con sitios de llamada para ver su diagrama de secuencia.', 'message'));
      return;
    }

    target.append(el('p', 'Orden estático de aparición de llamadas en el símbolo seleccionado.', 'caption'));
    const visible = events.slice(state.flowPage * 8, state.flowPage * 8 + 8);
    const actors = [...new Set(visible.map(event => event.id || 'unknown'))];
    const width = 152 * (actors.length + 1) + 30;
    const height = 124 + 42 * visible.length;
    const image = figure(target, width, height, 'Secuencia de llamadas', 'seqFigure');

    const columns = [node.id, ...actors];
    for (const [number, id] of columns.entries()) {
      const x = 15 + number * 152;
      const item = byId.get(id);
      diagramBox(
        image, x, 10, 138,
        item?.name || 'Sin resolver',
        number ? (item ? types[item.kind] : 'Destino dinámico') : 'Origen',
        number && item ? item.id : null
      );
      connector(image, x + 68, 58, x + 68, height - 10, 'guide', false);
    }

    for (const [number, event] of visible.entries()) {
      const x = 83 + (actors.indexOf(event.id || 'unknown') + 1) * 152;
      const y = 94 + number * 42;
      connector(image, 83, y, x, y, 'call');
      svgText(image, 89, y - 7, line(event.line) + ' ' + shortened(event.name, Math.floor((x - 100) / 6.3)), true);
    }

    pager(target, state.flowPage, events.length, 8, n => {
      state.flowPage = n;
      renderCanvas();
      $('view-title').focus();
    });
  }

  function renderLibraries(target, node) {
    const scopes = state.system ? [systemOf(state.system)] : data.systems;
    for (const system of scopes) {
      heading(target, system.name);
      const libs = owned(system.node).filter(item => item.kind === 'library').sort((a, b) => a.name.localeCompare(b.name, 'es'));
      if (!libs.length) {
        target.append(el('p', 'Sin bibliotecas detectadas en los módulos seleccionados.', 'caption'));
      }
      for (const lib of libs) {
        const detail = el('details');
        detail.open = node?.id === lib.id;
        detail.append(el('summary', lib.name + ' (' + lib.category + ', ' + (lib.ecosystem || 'Python') + ')'));
        const imports = to(lib.id).filter(edge => edge.kind === 'import');
        const calls = to(lib.id).filter(edge => edge.kind === 'call');
        if (imports.length) {
          detail.append(el('h4', 'Importada desde (' + imports.length + ')'));
          list(detail, imports.slice(0, 30), edge => {
            const origin = byId.get(edge.origin);
            const row = el('span');
            row.append(jump(edge.origin), document.createTextNode(' (' + (nearestFile(origin)?.path || '') + ' ' + line(edge.line) + ')'));
            return row;
          });
        }
        if (calls.length) {
          detail.append(el('h4', 'APIs invocadas (' + calls.length + ')'));
          list(detail, calls.slice(0, 30), edge => {
            const row = el('span');
            row.append(jump(edge.origin), document.createTextNode(' ' + [line(edge.line), edge.api].filter(Boolean).join(' ')));
            return row;
          });
        }
        target.append(detail);
      }
      if (system.dependencies?.length) {
        heading(target, 'Dependencias declaradas en manifiestos (' + system.dependencies.length + ')');
        list(target, system.dependencies, dep => document.createTextNode(dep.name + (dep.version ? ' ' + dep.version : '')));
      }
    }
  }

  function renderEcosystem(target) {
    const shared = data.sharedEcosystem;
    target.append(el('p', 'Mapa transversal de tecnologías, bases de datos y protocolos compartidos entre los productos del portafolio. Selecciona cualquier producto para abrir su arquitectura.', 'message'));
    if (!shared) {
      target.append(el('p', 'No hay metadatos de ecosistema compartido en este paquete.', 'caption'));
      return;
    }
    const sections = [
      ['Tecnologías y estándares compartidos', shared.technologies || []],
      ['Bases de datos y almacenamiento', shared.databases || []],
      ['Protocolos e integraciones', shared.protocols || []],
    ];
    for (const [title, entries] of sections) {
      if (!entries.length) continue;
      heading(target, title);
      const grid = el('div', null, 'shared-grid');
      for (const entry of entries) {
        const card = el('div', null, 'shared-card');
        const head = el('div', null, 'shared-card-head');
        head.append(el('strong', entry.name), el('span', entry.systems.length + ' ' + (entry.systems.length === 1 ? 'producto' : 'productos'), 'caption'));
        card.append(head);
        const chips = el('div', null, 'layer-chips');
        for (const sid of entry.systems) {
          const sys = systemOf(sid);
          if (!sys) continue;
          chips.append(btn(sys.name, () => {
            state.view = 'architecture';
            pick(sys.node, true, 'view-title');
          }, 'jump'));
        }
        card.append(chips);
        grid.append(card);
      }
      target.append(grid);
    }
  }

  function renderDetails(node) {
    const target = $('details');
    target.replaceChildren();
    if (!node) {
      target.append(el('p', 'Selecciona un proyecto, módulo o símbolo en el árbol o en los diagramas para inspeccionar su ficha técnica.', 'message'));
      return;
    }

    const sys = systemOf(node.system);
    heading(target, node.name);

    const rows = [
      ['Tipo', types[node.kind] || node.kind],
      ['Proyecto', sys?.name],
      ['Responsabilidad', node.responsibility],
      ['Capa funcional', node.layer ? layerLabels[node.layer] : ''],
      ['Lenguaje', node.language],
      ['Ruta relativa', node.path],
      ['Módulo', node.module],
      ['Líneas', node.line ? (node.end && node.end !== node.line ? node.line + ' a ' + node.end : String(node.line)) : ''],
      ['Retorno anotado', node.returns],
      ['Herencia', node.bases?.join(', ')],
      ['Tecnología', node.technology],
      ['Runtime', node.runtime],
    ];
    facts(target, rows);

    if (sys && (sys.productPage || sys.docsUrl || sys.repoUrl)) {
      heading(target, 'Documentación y producto');
      const linksWrap = el('div', null, 'layer-chips');
      if (sys.productPage) linksWrap.append(safeExternalLink('Ficha técnica', sys.productPage));
      if (sys.docsUrl) linksWrap.append(safeExternalLink('ARCHITECTURE.md', sys.docsUrl));
      if (sys.repoUrl && node.path) {
        linksWrap.append(safeExternalLink('Ver archivo en GitHub', sys.repoUrl + '/blob/main/' + node.path));
      } else if (sys.repoUrl) {
        linksWrap.append(safeExternalLink('Repositorio', sys.repoUrl));
      }
      target.append(linksWrap);
    }

    if (node.parameters?.length) {
      heading(target, 'Parámetros');
      list(target, node.parameters, p => document.createTextNode(
        p.name + (p.type ? ': ' + p.type : '') + (p.default ? ' (con valor por defecto)' : '')
      ));
    }

    if (node.hints?.length) {
      heading(target, 'Señales de control');
      list(target, node.hints);
    }

    if (node.kind === 'file') {
      const reach = importReach(node);
      if (reach.first.length) {
        heading(target, 'Importaciones directas (' + reach.first.length + ')');
        list(target, reach.first.slice(0, 30), id => jump(id));
      }
      if (reach.indirect.length) {
        heading(target, 'Importaciones transitivas (' + reach.indirect.length + ')');
        list(target, reach.indirect.slice(0, 30), id => jump(id));
      }
    }

    const ins = to(node.id).filter(edge => edge.kind !== 'contains');
    const outs = from(node.id).filter(edge => edge.kind !== 'contains');

    if (ins.length) {
      heading(target, 'Referencias entrantes (' + ins.length + ')');
      list(target, ins.slice(0, 30), edge => {
        const row = el('span');
        row.append(jump(edge.origin), document.createTextNode(' (' + relations[edge.kind] + ' ' + line(edge.line) + ')'));
        return row;
      });
    }

    if (outs.length) {
      heading(target, 'Referencias salientes (' + outs.length + ')');
      list(target, outs.slice(0, 30), edge => {
        const row = el('span');
        row.append(jump(edge.target), document.createTextNode(' (' + relations[edge.kind] + ' ' + line(edge.line) + ')'));
        return row;
      });
    }
  }

  function renderCanvas() {
    const node = byId.get(state.selected);
    $('view-title').textContent = panes[state.view] || 'Arquitectura';
    $('selection').textContent = node ? label(node) : 'Vista general del portafolio';
    $('graphControls').hidden = state.view !== 'map';

    for (const button of $('views').querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.view === state.view));
    }

    const body = $('canvasBody');
    body.replaceChildren();
    if (state.view === 'architecture') renderArchitecture(body);
    else if (state.view === 'map') renderMap(body, node);
    else if (state.view === 'flow') renderFlow(body, node);
    else if (state.view === 'sequence') renderSequence(body, node);
    else if (state.view === 'libraries') renderLibraries(body, node);
    else if (state.view === 'ecosystem') renderEcosystem(body);
  }

  function render() {
    renderSystems();
    renderTree();
    renderCanvas();
    renderDetails(byId.get(state.selected));
  }

  const kindSelect = $('kind');
  for (const [key, value] of Object.entries(types)) {
    const opt = el('option', value);
    opt.value = key;
    kindSelect.append(opt);
  }

  let searchDebounce = null;
  $('reset').addEventListener('click', reset);
  $('search').addEventListener('input', () => {
    if (searchDebounce) clearTimeout(searchDebounce);
    searchDebounce = setTimeout(renderTree, 120);
  });
  $('kind').addEventListener('change', renderTree);
  $('level').addEventListener('change', renderTree);
  $('relation').addEventListener('change', () => { state.graphPage = 0; renderCanvas(); });
  $('direction').addEventListener('change', () => { state.graphPage = 0; renderCanvas(); });

  for (const button of $('views').querySelectorAll('button')) {
    button.addEventListener('click', () => {
      state.view = button.dataset.view;
      state.graphPage = 0;
      state.flowPage = 0;
      renderCanvas();
    });
  }

  function applyHash() {
    const raw = location.hash.replace(/^#/, '');
    const params = new URLSearchParams(raw);
    const projectParam = params.get('project');
    const nodeParam = params.get('node');
    if (projectParam) {
      const targetSys = systemOf(projectParam);
      if (targetSys) {
        state.system = targetSys.id;
        if (nodeParam && byId.has(nodeParam) && byId.get(nodeParam).system === targetSys.id) {
          state.selected = nodeParam;
          state.view = 'map';
        } else {
          state.selected = targetSys.node;
          state.view = 'architecture';
        }
      }
    } else if (data.systems.length === 1) {
      state.system = data.systems[0].id;
      state.selected = data.systems[0].node;
      state.view = 'architecture';
    }
    render();
  }

  window.addEventListener('hashchange', applyHash);
  document.addEventListener('portfoliolab:langchange', () => render());
  applyHash();
})();
