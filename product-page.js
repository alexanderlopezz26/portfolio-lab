'use strict';

(() => {
  const catalog = globalThis.PORTFOLIO_CATALOG;
  const health = globalThis.PORTFOLIO_HEALTH;
  const atlasSummary = globalThis.PORTFOLIO_ATLAS_SUMMARY;
  const root = document.getElementById('product-root');
  if (!root || !catalog) return;

  const productId = document.body.dataset.productId;
  const project = catalog.projects.find(p => p.id === productId);
  if (!project) {
    root.textContent = 'Ficha técnica no encontrada.';
    return;
  }

  const repoHealth = health?.repositories?.find(r => r.id === productId) || null;
  const atlasInfo = atlasSummary?.projects?.[productId] || null;
  const levels = catalog.verificationLevels || {};

  const el = (parent, tag, text, className) => {
    const node = document.createElement(tag);
    if (text !== undefined && text !== null) node.textContent = String(text);
    if (className) node.className = className;
    if (parent) parent.append(node);
    return node;
  };

  const safeLink = (parent, label, url, className = '') => {
    const safe = typeof url === 'string' ? url.trim() : '';
    if (!safe || (/^[a-z][a-z0-9+.-]*:/i.test(safe) && !/^(https?|file):/i.test(safe))) {
      return el(parent, 'span', label, className);
    }
    const a = el(parent, 'a', label, className);
    a.href = safe;
    if (/^https?:/i.test(safe)) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    return a;
  };

  const formatBytes = bytes => {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
    if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + ' MB';
    if (bytes >= 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return bytes + ' B';
  };

  const formatDate = iso => {
    if (!iso) return 'Desconocida';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? iso : d.toISOString().slice(0, 10);
  };

  const formatAge = iso => {
    const ts = Date.parse(iso || '');
    if (!Number.isFinite(ts)) return '';
    const days = Math.max(0, Math.floor((Date.now() - ts) / 86400000));
    if (days === 0) return 'hoy';
    return days === 1 ? 'hace 1 día' : 'hace ' + days + ' días';
  };

  const computeFreshness = iso => {
    const ts = Date.parse(iso || '');
    if (!Number.isFinite(ts)) return { status: 'unknown', label: 'Fecha desconocida', ageDays: null };
    const ageDays = Math.max(0, Math.floor((Date.now() - ts) / 86400000));
    if (ageDays <= 7) return { status: 'fresh', label: 'Vigente', ageDays };
    if (ageDays <= 30) return { status: 'aging', label: 'Revisar pronto', ageDays };
    return { status: 'stale', label: 'Desactualizado', ageDays };
  };

  const publicationLabels = {
    published_verified: { label: 'Publicada y verificada', tone: 'success' },
    prerelease_verified: { label: 'Pre-release verificada', tone: 'info' },
    published_unverified_checksum: { label: 'Publicada (sin SHA-256 verificado)', tone: 'warning' },
    tag_only_no_binary: { label: 'Solo tag (sin binario)', tone: 'neutral' },
    asset_unreachable: { label: 'Descarga no accesible', tone: 'danger' },
    draft: { label: 'Borrador', tone: 'warning' }
  };

  const provenanceLabels = {
    verified: 'Atestación verificada',
    not_published: 'Sin atestación publicada aún',
    not_available: 'No aplica',
    unavailable: 'No consultable offline'
  };

  const sbomLabels = {
    attached_to_release: 'SBOM adjunto en release',
    available_in_main: 'CycloneDX 1.5 disponible en repositorio',
    not_published: 'Sin SBOM adjunto en esta release'
  };

  const resolveRel = rel => rel.startsWith('http') || rel.startsWith('../') ? rel : '../' + rel;

  root.replaceChildren();
  const liveAnnouncer = el(root, 'p', '', 'visually-hidden');
  liveAnnouncer.setAttribute('role', 'status');
  liveAnnouncer.setAttribute('aria-live', 'polite');

  // 1. Hero
  const hero = el(root, 'header', null, 'product-hero');
  const breadcrumb = el(hero, 'nav', null, 'breadcrumb');
  breadcrumb.setAttribute('aria-label', 'Ruta de navegación');
  safeLink(breadcrumb, 'Inicio PortfolioLab', '../index.html');
  el(breadcrumb, 'span', '/', 'breadcrumb-sep');
  el(breadcrumb, 'span', project.name);

  const badgeRow = el(hero, 'div', null, 'badge-row');
  el(badgeRow, 'span', 'Release publicada: ' + (repoHealth?.latestVerifiedReleaseTag || project.version), 'status-badge tone-success');
  if (repoHealth?.releaseSync?.state === 'commits_ahead') {
    const ahead = repoHealth.releaseSync.commitsAhead;
    el(badgeRow, 'span', 'main activo (' + (ahead ? '+' + ahead + ' commits sobre ' : 'adelantado a ') + repoHealth.releaseSync.latestTag + ')', 'status-badge tone-info');
  } else if (repoHealth?.releaseSync?.state === 'up_to_date') {
    el(badgeRow, 'span', 'main sincronizado con release', 'status-badge tone-success');
  }
  if (repoHealth?.ci?.conclusion === 'success') {
    const wf = repoHealth.ci.workflowName || 'CI';
    const label = /^ci$/i.test(wf.trim()) ? 'CI: verde' : (wf + ': verde');
    el(badgeRow, 'span', label, 'status-badge tone-success');
  }

  el(hero, 'h1', project.name);
  if (project.highlight) el(hero, 'p', project.highlight, 'project-highlight');
  el(hero, 'p', project.description, 'hero-lead');

  const ctaBar = el(hero, 'div', null, 'cta-bar');
  safeLink(ctaBar, 'Explorar en Atlas interactivo', '../atlas.html#project=' + encodeURIComponent(project.id), 'atlas-cta');
  safeLink(ctaBar, 'Repositorio en GitHub', project.remote, 'secondary-cta');
  if (project.downloadableSample) {
    const dl = el(ctaBar, 'a', project.downloadableSample.label, 'secondary-cta');
    dl.href = resolveRel(project.downloadableSample.file);
    dl.download = project.downloadableSample.file.split('/').pop();
  }

  // 2. Problem & Users
  const overviewSec = el(root, 'section', null, 'product-section');
  overviewSec.id = 'problema';
  el(overviewSec, 'h2', 'Problema, usuarios y alcance');
  const twoCol = el(overviewSec, 'div', null, 'two-col-grid');
  const probCard = el(twoCol, 'div', null, 'info-card');
  el(probCard, 'h3', 'Problema que resuelve');
  el(probCard, 'p', project.problem);
  const usersCard = el(twoCol, 'div', null, 'info-card');
  el(usersCard, 'h3', 'Usuarios objetivo');
  const ulUsers = el(usersCard, 'ul', null, 'clean-list');
  for (const u of (project.users || [])) el(ulUsers, 'li', u);

  // 3. Verifiable Capabilities Matrix (6 status tiers)
  const capSec = el(root, 'section', null, 'product-section');
  capSec.id = 'funciones';
  el(capSec, 'h2', 'Funciones y evidencia de verificación');
  el(capSec, 'p', 'Cada capacidad distingue explícitamente su nivel real de validación y cita su evidencia verificable en código, pruebas o empaquetado.', 'section-lead');

  const statusFilters = el(capSec, 'div', null, 'tag-filters');
  statusFilters.setAttribute('role', 'group');
  statusFilters.setAttribute('aria-label', 'Filtrar por nivel de verificación');
  let activeStatus = '';

  const matrixWrap = el(capSec, 'div', null, 'table-wrapper');
  matrixWrap.tabIndex = 0;
  matrixWrap.setAttribute('role', 'region');
  matrixWrap.setAttribute('aria-label', 'Matriz de capacidades y evidencia');

  const renderMatrix = () => {
    matrixWrap.replaceChildren();
    const items = (project.verificationMatrix || []).filter(item => !activeStatus || item.status === activeStatus);
    if (!items.length) {
      el(matrixWrap, 'p', 'No hay funcionalidades registradas en este estado para este producto.', 'muted-note');
      return;
    }
    const table = el(matrixWrap, 'table', null, 'data-table');
    table.style.setProperty('--label-1', '"Capacidad"');
    table.style.setProperty('--label-2', '"Estado de verificación"');
    table.style.setProperty('--label-3', '"Evidencia verificable"');
    const thead = el(table, 'thead');
    const headTr = el(thead, 'tr');
    for (const h of ['Capacidad', 'Estado de verificación', 'Evidencia verificable']) el(headTr, 'th', h);
    const tbody = el(table, 'tbody');
    for (const item of items) {
      const tr = el(tbody, 'tr');
      el(tr, 'th', item.name);
      const tdStatus = el(tr, 'td');
      const meta = levels[item.status] || { label: item.status, tone: 'neutral' };
      el(tdStatus, 'span', meta.label, 'status-badge tone-' + meta.tone);
      const tdEv = el(tr, 'td');
      el(tdEv, 'span', item.evidence);
      if (item.evidenceUrl) {
        const evWrap = el(tdEv, 'div', null, 'evidence-link-row');
        safeLink(evWrap, 'Ver evidencia en repositorio', item.evidenceUrl, 'evidence-link');
      }
    }
  };

  const allStatuses = [
    ['', 'Todos (' + (project.verificationMatrix?.length || 0) + ')'],
    ...Object.entries(levels).map(([key, val]) => {
      const count = (project.verificationMatrix || []).filter(i => i.status === key).length;
      return [key, val.label + ' (' + count + ')'];
    })
  ];
  for (const [key, label] of allStatuses) {
    const btn = el(statusFilters, 'button', label, 'tag-pill');
    btn.type = 'button';
    btn.setAttribute('aria-pressed', String(key === ''));
    btn.addEventListener('click', () => {
      activeStatus = key;
      for (const b of statusFilters.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === btn));
      renderMatrix();
    });
  }
  renderMatrix();

  // 4. Architecture & Interactive Flow SVG
  const archSec = el(root, 'section', null, 'product-section');
  archSec.id = 'arquitectura';
  el(archSec, 'h2', 'Arquitectura y tecnologías');
  if (project.architecture) {
    el(archSec, 'p', project.architecture.pattern, 'section-lead');
    const steps = project.architecture.flowSteps || [];
    if (steps.length) {
      const svgWrap = el(archSec, 'div', null, 'flow-diagram-wrap');
      const boxW = 162;
      const gap = 24;
      const totalW = steps.length * boxW + (steps.length - 1) * gap + 24;
      const svgNs = 'http://www.w3.org/2000/svg';
      const svgEl = document.createElementNS(svgNs, 'svg');
      svgEl.setAttribute('viewBox', '0 0 ' + totalW + ' 92');
      svgEl.setAttribute('role', 'img');
      svgEl.setAttribute('aria-label', 'Diagrama de flujo arquitectónico de ' + project.name);
      svgEl.classList.add('arch-flow-svg');
      steps.forEach((stepLabel, idx) => {
        const x = 12 + idx * (boxW + gap);
        const rect = document.createElementNS(svgNs, 'rect');
        rect.setAttribute('x', String(x));
        rect.setAttribute('y', '16');
        rect.setAttribute('width', String(boxW));
        rect.setAttribute('height', '58');
        rect.setAttribute('rx', '8');
        rect.setAttribute('class', 'flow-node');
        svgEl.append(rect);

        const num = document.createElementNS(svgNs, 'text');
        num.setAttribute('x', String(x + 12));
        num.setAttribute('y', '34');
        num.setAttribute('class', 'flow-step-num');
        num.textContent = '0' + (idx + 1);
        svgEl.append(num);

        const txt = document.createElementNS(svgNs, 'text');
        txt.setAttribute('x', String(x + 12));
        txt.setAttribute('y', '56');
        txt.setAttribute('class', 'flow-step-label');
        txt.textContent = stepLabel.length > 21 ? stepLabel.slice(0, 20) + '…' : stepLabel;
        svgEl.append(txt);

        if (idx < steps.length - 1) {
          const line = document.createElementNS(svgNs, 'line');
          line.setAttribute('x1', String(x + boxW + 2));
          line.setAttribute('y1', '45');
          line.setAttribute('x2', String(x + boxW + gap - 4));
          line.setAttribute('y2', '45');
          line.setAttribute('class', 'flow-arrow');
          svgEl.append(line);
        }
      });
      svgWrap.append(svgEl);
    }

    const archGrid = el(archSec, 'div', null, 'arch-spec-grid');
    for (const [heading, listItems] of [
      ['Componentes clave', project.architecture.components],
      ['Bases de datos y persistencia', project.architecture.databases],
      ['APIs y rutas', project.architecture.apis],
      ['Protocolos e integraciones', project.architecture.protocols]
    ]) {
      const card = el(archGrid, 'div', null, 'info-card');
      el(card, 'h3', heading);
      const ul = el(card, 'ul', null, 'clean-list');
      for (const it of (listItems || [])) el(ul, 'li', it);
    }
  }

  if (atlasInfo?.summary?.stats) {
    const stats = atlasInfo.summary.stats;
    const atlasBox = el(archSec, 'div', null, 'atlas-preview');
    const head = el(atlasBox, 'div', null, 'atlas-preview-head');
    el(head, 'h3', 'Métricas reales extraídas por análisis estático (Atlas AST/ESM)');
    safeLink(head, 'Abrir en Atlas interactivo', '../atlas.html#project=' + encodeURIComponent(project.id), 'atlas-cta');
    const metrics = el(atlasBox, 'div', null, 'atlas-metrics');
    for (const [val, lbl] of [
      [stats.files, 'Módulos'],
      [stats.classes, 'Clases'],
      [stats.functions + stats.methods, 'Funciones y métodos'],
      [stats.libraries, 'Bibliotecas']
    ]) {
      const card = el(metrics, 'div', null, 'atlas-metric');
      el(card, 'strong', String(val));
      el(card, 'span', lbl);
    }
    const keyMods = atlasInfo.summary.keyModules || [];
    if (keyMods.length) {
      const modWrap = el(atlasBox, 'div', null, 'table-wrapper');
      modWrap.tabIndex = 0;
      modWrap.setAttribute('role', 'region');
      modWrap.setAttribute('aria-label', 'Módulos centrales y responsabilidades de ' + project.name);
      const modTable = el(modWrap, 'table', null, 'data-table');
      modTable.style.setProperty('--label-1', '"Módulo"');
      modTable.style.setProperty('--label-2', '"Capa"');
      modTable.style.setProperty('--label-3', '"Responsabilidad"');
      modTable.style.setProperty('--label-4', '"Conexiones"');
      const mHead = el(el(modTable, 'thead'), 'tr');
      for (const h of ['Módulo', 'Capa', 'Responsabilidad', 'Conexiones']) el(mHead, 'th', h);
      const mBody = el(modTable, 'tbody');
      for (const mod of keyMods) {
        const mTr = el(mBody, 'tr');
        const mTh = el(mTr, 'th');
        safeLink(mTh, mod.path, '../atlas.html#project=' + encodeURIComponent(project.id) + '&node=' + encodeURIComponent(mod.id));
        el(mTr, 'td', mod.layer || 'Dominio');
        el(mTr, 'td', mod.responsibility || 'Módulo estructural verificado.');
        el(mTr, 'td', String(mod.connections ?? 0));
      }
    }
  }

  const techDl = el(archSec, 'dl', null, 'project-facts');
  el(techDl, 'dt', 'Tecnologías');
  el(techDl, 'dd', project.technology);
  el(techDl, 'dt', 'Runtime y distribución');
  el(techDl, 'dd', project.runtime);

  // 5. Captures + Guided Interactive Walkthrough
  const showSec = el(root, 'section', null, 'product-section');
  showSec.id = 'capturas';
  el(showSec, 'h2', 'Capturas verificadas y recorrido guiado');
  if (project.demoBadge) {
    el(showSec, 'span', project.demoBadge, 'status-badge tone-info');
  }
  el(showSec, 'p', 'Capturas reales obtenidas en navegador con datos sintéticos de demostración, organizadas por funcionalidad.', 'section-lead');

  // Native <dialog> lightbox
  const lightbox = el(document.body, 'dialog', null, 'screenshot-dialog');
  lightbox.setAttribute('aria-label', 'Vista ampliada de captura');
  const lbHead = el(lightbox, 'div', null, 'dialog-head');
  const lbTitle = el(lbHead, 'strong', '');
  const lbClose = el(lbHead, 'button', 'Cerrar', 'secondary-cta');
  lbClose.type = 'button';
  lbClose.addEventListener('click', () => lightbox.close());
  const lbImg = el(lightbox, 'img');
  lbImg.alt = '';
  const lbCap = el(lightbox, 'p', '', 'muted-note');
  lightbox.addEventListener('click', ev => { if (ev.target === lightbox) lightbox.close(); });

  const openLightbox = shot => {
    lbTitle.textContent = shot.feature;
    lbImg.src = resolveRel(shot.src);
    lbImg.alt = shot.alt;
    lbCap.textContent = shot.caption;
    if (typeof lightbox.showModal === 'function') lightbox.showModal();
  };

  if (project.walkthrough?.length && project.screenshots?.length) {
    const tourBox = el(showSec, 'div', null, 'walkthrough-player');
    let currentStep = 0;
    let timer = null;
    const tourTop = el(tourBox, 'div', null, 'walkthrough-head');
    el(tourTop, 'h3', 'Recorrido guiado paso a paso (sin instalar)');
    const tourControls = el(tourTop, 'div', null, 'walkthrough-controls');
    const prevBtn = el(tourControls, 'button', 'Anterior', 'tag-pill');
    prevBtn.type = 'button';
    const playBtn = el(tourControls, 'button', 'Reproducir recorrido', 'tag-pill');
    playBtn.type = 'button';
    const nextBtn = el(tourControls, 'button', 'Siguiente', 'tag-pill');
    nextBtn.type = 'button';

    const tourBody = el(tourBox, 'div', null, 'walkthrough-body');
    const tourImgWrap = el(tourBody, 'div', null, 'walkthrough-media');
    const tourImg = el(tourImgWrap, 'img');
    tourImg.loading = 'lazy';
    const tourInfo = el(tourBody, 'div', null, 'walkthrough-info');
    const tourStepBadge = el(tourInfo, 'span', '', 'status-badge tone-info');
    const tourStepTitle = el(tourInfo, 'h4', '');
    const tourStepDetail = el(tourInfo, 'p', '');
    const tourRoute = el(tourInfo, 'code', '', 'route-chip');
    const stepDots = el(tourInfo, 'div', null, 'walkthrough-steps');

    const renderStep = () => {
      const step = project.walkthrough[currentStep];
      const shot = project.screenshots[step.screenshotIndex] || project.screenshots[0];
      tourImg.src = resolveRel(shot.src);
      tourImg.alt = shot.alt;
      tourStepBadge.textContent = 'Paso ' + step.step + ' de ' + project.walkthrough.length;
      tourStepTitle.textContent = step.title;
      tourStepDetail.textContent = step.detail;
      tourRoute.textContent = 'Ruta verificada: ' + step.verifiedRoute;
      stepDots.replaceChildren();
      project.walkthrough.forEach((st, idx) => {
        const b = el(stepDots, 'button', String(st.step), 'step-dot');
        b.type = 'button';
        b.setAttribute('aria-pressed', String(idx === currentStep));
        b.addEventListener('click', () => { currentStep = idx; renderStep(); });
      });
    };

    const stopPlay = () => {
      if (timer) { clearInterval(timer); timer = null; }
      playBtn.textContent = 'Reproducir recorrido';
    };
    prevBtn.addEventListener('click', () => {
      stopPlay();
      currentStep = (currentStep - 1 + project.walkthrough.length) % project.walkthrough.length;
      renderStep();
    });
    nextBtn.addEventListener('click', () => {
      stopPlay();
      currentStep = (currentStep + 1) % project.walkthrough.length;
      renderStep();
    });
    playBtn.addEventListener('click', () => {
      if (timer) { stopPlay(); return; }
      playBtn.textContent = 'Pausar recorrido';
      timer = setInterval(() => {
        currentStep = (currentStep + 1) % project.walkthrough.length;
        renderStep();
      }, 3600);
    });
    renderStep();
  }

  const gallery = el(showSec, 'div', null, 'screenshot-grid');
  for (const shot of (project.screenshots || [])) {
    const fig = el(gallery, 'figure', null, 'screenshot-card');
    const imgBtn = el(fig, 'button', null, 'screenshot-trigger');
    imgBtn.type = 'button';
    imgBtn.setAttribute('aria-label', 'Ampliar captura: ' + shot.feature);
    const img = el(imgBtn, 'img');
    img.src = resolveRel(shot.src);
    img.alt = shot.alt;
    img.loading = 'lazy';
    imgBtn.addEventListener('click', () => openLightbox(shot));
    const cap = el(fig, 'figcaption');
    el(cap, 'strong', shot.feature);
    el(cap, 'p', shot.caption);
  }

  // 6. Demo & Downloadable Sample
  const demoSec = el(root, 'section', null, 'product-section');
  demoSec.id = 'demo';
  el(demoSec, 'h2', 'Cómo ejecutar una demostración y datos de ejemplo');
  el(demoSec, 'p', project.demoGuide);
  const cmdGrid = el(demoSec, 'div', null, 'cmd-grid');
  for (const [label, cmd] of [['Instalación', project.install], ['Ejecución local', project.run], ['Pruebas automatizadas', project.tests]]) {
    const box = el(cmdGrid, 'div', null, 'info-card');
    el(box, 'h3', label);
    const pre = el(box, 'pre', cmd);
    pre.tabIndex = 0;
    const copyBtn = el(box, 'button', 'Copiar comandos', 'tag-pill');
    copyBtn.type = 'button';
    copyBtn.addEventListener('click', async () => {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(cmd);
          copyBtn.textContent = 'Copiado';
          copyBtn.classList.add('is-copied');
          liveAnnouncer.textContent = 'Comandos copiados al portapapeles.';
          setTimeout(() => {
            copyBtn.textContent = 'Copiar comandos';
            copyBtn.classList.remove('is-copied');
          }, 1600);
          return;
        }
      } catch {}
    });
  }
  if (project.downloadableSample) {
    const sampleCard = el(demoSec, 'div', null, 'sample-download-card');
    const info = el(sampleCard, 'div');
    el(info, 'strong', project.downloadableSample.label);
    el(info, 'p', project.downloadableSample.description);
    const dl = el(sampleCard, 'a', 'Descargar ' + project.downloadableSample.format, 'atlas-cta');
    dl.href = resolveRel(project.downloadableSample.file);
    dl.download = project.downloadableSample.file.split('/').pop();
  }

  // 7. Health & Verifiable Releases
  const relSec = el(root, 'section', null, 'product-section');
  relSec.id = 'versiones';
  el(relSec, 'h2', 'Estado del repositorio y releases verificables');
  if (repoHealth) {
    const fresh = computeFreshness(health.verifiedAt);
    const metaStrip = el(relSec, 'div', null, 'freshness-banner tone-' + (fresh.status === 'fresh' ? 'success' : fresh.status === 'aging' ? 'warning' : 'danger'));
    el(metaStrip, 'strong', 'Última verificación estática: ' + formatDate(health.verifiedAt));
    el(metaStrip, 'span', fresh.label + (fresh.ageDays !== null ? ' (' + fresh.ageDays + ' días)' : ''));
    el(metaStrip, 'span', 'Rama principal: ' + repoHealth.defaultBranch + ' @ ' + (repoHealth.latestCommit?.shortSha || 'N/A'));
    el(metaStrip, 'span', 'Documentación: ' + (repoHealth.documentation?.score || 'N/A'));
    el(metaStrip, 'span', 'PRs abiertos: ' + repoHealth.openPullRequestsCount + ', Issues: ' + repoHealth.openIssuesCount);

    const relWrap = el(relSec, 'div', null, 'table-wrapper');
    relWrap.tabIndex = 0;
    relWrap.setAttribute('role', 'region');
    relWrap.setAttribute('aria-label', 'Releases verificadas de ' + project.name);
    const table = el(relWrap, 'table', null, 'data-table');
    table.style.setProperty('--label-1', '"Versión / Tag"');
    table.style.setProperty('--label-2', '"Commit del tag"');
    table.style.setProperty('--label-3', '"Fecha"');
    table.style.setProperty('--label-4', '"Estado de publicación"');
    table.style.setProperty('--label-5', '"Artefactos y SHA-256"');
    const thead = el(table, 'thead');
    const trHead = el(thead, 'tr');
    for (const h of ['Versión / Tag', 'Commit del tag', 'Fecha', 'Estado de publicación', 'Artefactos y SHA-256']) el(trHead, 'th', h);
    const tbody = el(table, 'tbody');
    for (const rel of (repoHealth.releases || [])) {
      const tr = el(tbody, 'tr');
      const th = el(tr, 'th');
      safeLink(th, rel.tag, rel.htmlUrl);
      el(tr, 'td', rel.tagShortSha || 'Sin resolver');
      el(tr, 'td', formatDate(rel.publishedAt));
      const tdPub = el(tr, 'td');
      const pInfo = publicationLabels[rel.publicationStatus] || { label: rel.publicationStatus, tone: 'neutral' };
      el(tdPub, 'span', pInfo.label, 'status-badge tone-' + pInfo.tone);
      const tdAssets = el(tr, 'td');
      const binaries = (rel.assets || []).filter(a => !a.isChecksumFile);
      if (!binaries.length) {
        el(tdAssets, 'span', 'Sin archivo binario adjunto.', 'muted-note');
      } else {
        for (const asset of binaries) {
          const block = el(tdAssets, 'div', null, 'asset-item');
          safeLink(block, asset.name + ' (' + formatBytes(asset.sizeBytes) + ')', asset.downloadUrl);
          el(block, 'span', asset.verifiedAccessible ? 'HTTP ' + asset.httpStatus + ' verificado' : 'No accesible', 'status-badge tone-' + (asset.verifiedAccessible ? 'success' : 'danger'));
          if (asset.sha256) el(block, 'code', 'SHA-256: ' + asset.sha256, 'sha-code');
        }
        el(tdAssets, 'div', 'Procedencia: ' + (provenanceLabels[rel.provenance?.status] || 'No publicada'), 'muted-note');
        const sbomRow = el(tdAssets, 'div', 'SBOM: ' + (sbomLabels[rel.sbom?.status] || 'Sin SBOM adjunto en esta release'), 'muted-note');
        if (rel.sbom?.status === 'available_in_main' && rel.sbom.fileName) {
          sbomRow.append(document.createTextNode(' '));
          const sbLink = el(sbomRow, 'a', 'Descargar SBOM', 'evidence-link');
          sbLink.href = resolveRel(rel.sbom.fileName);
          sbLink.download = 'sbom.cdx.json';
        }
      }
    }
  }

  // 8. Version comparison
  if (project.versionComparison?.length) {
    const cmpSec = el(root, 'section', null, 'product-section');
    cmpSec.id = 'comparacion';
    el(cmpSec, 'h2', 'Comparación de versiones');
    const wrap = el(cmpSec, 'div', null, 'table-wrapper');
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', 'Comparación de versiones de ' + project.name);
    const table = el(wrap, 'table', null, 'data-table');
    table.style.setProperty('--label-1', '"Versión"');
    table.style.setProperty('--label-2', '"Enfoque"');
    table.style.setProperty('--label-3', '"Cambios clave"');
    table.style.setProperty('--label-4', '"Distribución"');
    const thead = el(table, 'thead');
    const trh = el(thead, 'tr');
    for (const h of ['Versión', 'Enfoque', 'Cambios clave', 'Distribución']) el(trh, 'th', h);
    const tbody = el(table, 'tbody');
    for (const row of project.versionComparison) {
      const tr = el(tbody, 'tr');
      el(tr, 'th', row.version);
      el(tr, 'td', row.scope);
      el(tr, 'td', row.keyChanges);
      el(tr, 'td', row.distribution);
    }
  }

  // 9. Architecture Decision Records (ADRs)
  if (project.adrs?.length) {
    const adrSec = el(root, 'section', null, 'product-section');
    adrSec.id = 'adrs';
    el(adrSec, 'h2', 'Fichas de decisiones arquitectónicas (ADR)');
    const grid = el(adrSec, 'div', null, 'two-col-grid');
    for (const adr of project.adrs) {
      const card = el(grid, 'article', null, 'adr-card');
      el(card, 'span', adr.id, 'status-badge tone-neutral');
      el(card, 'h3', adr.title);
      const dl = el(card, 'dl', null, 'adr-dl');
      el(dl, 'dt', 'Decisión');
      el(dl, 'dd', adr.decision);
      el(dl, 'dt', 'Contexto');
      el(dl, 'dd', adr.context);
      el(dl, 'dt', 'Compromiso técnico');
      el(dl, 'dd', adr.tradeoff);
    }
  }

  // 10. Documentation & Known Limitations
  const docSec = el(root, 'section', null, 'product-section');
  docSec.id = 'documentacion';
  el(docSec, 'h2', 'Documentación y limitaciones conocidas');
  const docList = el(docSec, 'div', null, 'doc-link-row');
  for (const d of (project.docs || [])) safeLink(docList, d.label, d.url, 'tag-pill doc-pill');
  const limBox = el(docSec, 'div', null, 'limitation-callout');
  el(limBox, 'h3', 'Limitaciones conocidas y alcance honesto');
  el(limBox, 'p', project.limitations);

  // Sibling navigation
  const navSec = el(root, 'section', null, 'product-section');
  el(navSec, 'h2', 'Explorar otros productos del ecosistema');
  const sibGrid = el(navSec, 'div', null, 'sibling-grid');
  for (const other of catalog.projects) {
    if (other.id === project.id) continue;
    const card = safeLink(sibGrid, '', '../' + other.pageUrl, 'sibling-card');
    el(card, 'strong', other.name);
    el(card, 'span', other.highlight);
  }

  // Scrollspy for sidebar navigation (Krug's Trunk Test)
  const navLinks = [...document.querySelectorAll('aside nav a[href^="#"]')];
  if (navLinks.length && typeof IntersectionObserver === 'function') {
    const sections = navLinks.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    const setActive = id => {
      for (const a of navLinks) {
        if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      }
    };
    const spy = new IntersectionObserver(entries => {
      const visible = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible.length) setActive(visible[0].target.id);
    }, { rootMargin: '-15% 0px -65% 0px', threshold: 0 });
    sections.forEach(sec => spy.observe(sec));
  }
})();
