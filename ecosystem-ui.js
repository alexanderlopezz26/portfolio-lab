'use strict';

(() => {
  const catalog = globalThis.PORTFOLIO_CATALOG;
  const health = globalThis.PORTFOLIO_HEALTH;
  if (!catalog) return;

  const byId = id => document.getElementById(id);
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

  const publicationMeta = {
    published_verified: { label: 'Publicada y verificada', tone: 'success' },
    prerelease_verified: { label: 'Pre-release verificada', tone: 'info' },
    published_unverified_checksum: { label: 'Publicada sin SHA-256', tone: 'warning' },
    tag_only_no_binary: { label: 'Solo tag (sin binario)', tone: 'neutral' },
    asset_unreachable: { label: 'Descarga no accesible', tone: 'danger' },
    draft: { label: 'Borrador', tone: 'warning' }
  };

  const provenanceMeta = {
    verified: 'Atestación verificada',
    not_published: 'Sin atestación publicada aún',
    not_available: 'No aplica',
    unavailable: 'No consultable offline'
  };

  const sbomMeta = {
    attached_to_release: 'SBOM adjunto en release',
    available_in_main: 'CycloneDX 1.5 disponible en repositorio',
    not_published: 'Sin SBOM adjunto aún'
  };

  // 1. Six-product overview strip inside #ecosistema-grid (if present)
  const ecoGrid = byId('ecosystem-overview');
  if (ecoGrid && Array.isArray(catalog.projects)) {
    ecoGrid.replaceChildren();
    for (const proj of catalog.projects) {
      const repoInfo = health?.repositories?.find(r => r.id === proj.id);
      const card = el(ecoGrid, 'article', null, 'product-overview-card');
      const head = el(card, 'div', null, 'product-overview-head');
      el(head, 'h3', proj.name);
      el(head, 'span', repoInfo?.latestVerifiedReleaseTag || proj.version, 'status-badge tone-success');
      el(card, 'p', proj.highlight || proj.description, 'muted-note');
      const foot = el(card, 'div', null, 'product-overview-actions');
      if (proj.pageUrl) safeLink(foot, 'Ficha técnica', proj.pageUrl, 'atlas-cta');
      safeLink(foot, 'Atlas', 'atlas.html#project=' + encodeURIComponent(proj.id), 'secondary-cta');
    }
  }

  // 2. Project Health Center (#health-center-root)
  const healthRoot = byId('health-center-root');
  if (healthRoot) {
    healthRoot.replaceChildren();
    if (!health || !Array.isArray(health.repositories)) {
      el(healthRoot, 'p', 'Manifiesto de salud no disponible en esta edición.', 'muted-note');
    } else {
      const fresh = computeFreshness(health.verifiedAt);
      const tone = fresh.status === 'fresh' ? 'success' : fresh.status === 'aging' ? 'warning' : 'danger';
      const banner = el(healthRoot, 'div', null, 'freshness-banner tone-' + tone);
      el(banner, 'strong', 'Última verificación: ' + formatDate(health.verifiedAt));
      el(banner, 'span', 'Estado de vigencia: ' + fresh.label + (fresh.ageDays !== null ? ' (' + fresh.ageDays + ' días)' : ''));
      el(banner, 'span', 'Fuente: manifiesto estático generado por GitHub Actions (100% offline, sin tokens en cliente)');

      const healthActions = el(healthRoot, 'div', null, 'health-actions');
      const dlManifest = el(healthActions, 'a', 'Descargar manifiesto JSON offline', 'secondary-cta');
      dlManifest.href = 'demo/ecosystem-health.json';
      dlManifest.download = 'ecosystem-health.json';
      const dlSbom = el(healthActions, 'a', 'Descargar SBOM CycloneDX 1.5 (PortfolioLab)', 'secondary-cta');
      dlSbom.href = 'demo/sbom.cdx.json';
      dlSbom.download = 'portfoliolab.sbom.cdx.json';

      if (fresh.status === 'stale') {
        el(healthRoot, 'p', 'Aviso: este manifiesto supera los 30 días sin actualizarse. Ejecuta el workflow de GitHub Actions o scripts/collect-ecosystem-health.mjs para refrescarlo.', 'stale-warning');
      }

      const wrap = el(healthRoot, 'div', null, 'table-wrapper');
      wrap.tabIndex = 0;
      wrap.setAttribute('role', 'region');
      wrap.setAttribute('aria-label', 'Panel de salud verificable de los 6 repositorios');
      const table = el(wrap, 'table', null, 'data-table');
      table.style.setProperty('--label-1', '"Producto"');
      table.style.setProperty('--label-2', '"Rama y último commit"');
      table.style.setProperty('--label-3', '"Estado de CI"');
      table.style.setProperty('--label-4', '"PRs / Issues"');
      table.style.setProperty('--label-5', '"Release vs main"');
      table.style.setProperty('--label-6', '"Documentación"');
      table.style.setProperty('--label-7', '"Tags"');

      const thead = el(table, 'thead');
      const trh = el(thead, 'tr');
      for (const h of ['Producto', 'Rama y último commit', 'Estado de CI', 'PRs / Issues', 'Release vs main', 'Documentación', 'Tags']) {
        el(trh, 'th', h);
      }
      const tbody = el(table, 'tbody');
      for (const repo of health.repositories) {
        const proj = catalog.projects.find(p => p.id === repo.id);
        const tr = el(tbody, 'tr');
        const th = el(tr, 'th');
        if (proj?.pageUrl) safeLink(th, repo.name, proj.pageUrl);
        else el(th, 'span', repo.name);

        const tdCommit = el(tr, 'td');
        el(tdCommit, 'code', repo.defaultBranch + ' @ ' + (repo.latestCommit?.shortSha || 'N/A'));
        const commitDate = repo.latestCommit?.date || repo.pushedAt;
        const commitAge = formatAge(commitDate);
        el(tdCommit, 'div', formatDate(commitDate) + (commitAge ? ' (' + commitAge + ')' : ''), 'muted-note');

        const tdCi = el(tr, 'td');
        if (repo.ci) {
          const ciTone = repo.ci.conclusion === 'success' ? 'success' : (repo.ci.conclusion === 'failure' ? 'danger' : 'warning');
          const ciLabel = repo.ci.conclusion === 'success' ? 'Verde' : (repo.ci.conclusion || repo.ci.status);
          const ciText = /^ci$/i.test((repo.ci.workflowName || '').trim()) ? ('CI: ' + ciLabel) : (repo.ci.workflowName + ': ' + ciLabel);
          el(tdCi, 'span', ciText, 'status-badge tone-' + ciTone);
          const ciMeta = el(tdCi, 'div', null, 'muted-note');
          if (repo.ci.headShortSha && repo.ci.htmlUrl) {
            safeLink(ciMeta, 'SHA ' + repo.ci.headShortSha, repo.ci.htmlUrl, 'evidence-link');
            const ciAge = formatAge(repo.ci.updatedAt);
            if (ciAge) ciMeta.append(document.createTextNode(' (' + ciAge + ')'));
          }
          if (!repo.ci.matchesHead) el(tdCi, 'div', 'CI en commit anterior', 'muted-note');
        } else {
          el(tdCi, 'span', 'Sin ejecuciones', 'status-badge tone-neutral');
        }

        el(tr, 'td', repo.openPullRequestsCount + ' PRs / ' + repo.openIssuesCount + ' issues');

        const tdSync = el(tr, 'td');
        if (repo.releaseSync?.state === 'up_to_date') {
          el(tdSync, 'span', repo.releaseSync.latestTag + ' (al día)', 'status-badge tone-success');
        } else if (repo.releaseSync?.state === 'commits_ahead') {
          el(tdSync, 'span', repo.releaseSync.latestTag + ' (+' + (repo.releaseSync.commitsAhead ?? '?') + ' en main)', 'status-badge tone-info');
        } else {
          el(tdSync, 'span', 'Sin binario publicado', 'status-badge tone-neutral');
        }

        const tdDocs = el(tr, 'td');
        el(tdDocs, 'span', repo.documentation?.score || '0/6', 'status-badge tone-' + (repo.documentation?.missing?.length === 0 ? 'success' : 'warning'));

        el(tr, 'td', String(repo.tagsCount ?? 0));
      }
    }
  }

  // 3. Verifiable Releases Registry (#releases-root)
  const relRoot = byId('releases-root');
  if (relRoot && health && Array.isArray(health.repositories)) {
    relRoot.replaceChildren();
    let activeRepoId = '';
    const filterBar = el(relRoot, 'div', null, 'tag-filters');
    filterBar.setAttribute('role', 'group');
    filterBar.setAttribute('aria-label', 'Filtrar releases por producto');
    const relList = el(relRoot, 'div', null, 'release-grid');

    const renderReleases = () => {
      relList.replaceChildren();
      const repos = health.repositories.filter(r => !activeRepoId || r.id === activeRepoId);
      for (const repo of repos) {
        const latestRel = repo.releases?.[0];
        if (!latestRel) continue;
        const proj = catalog.projects.find(p => p.id === repo.id);
        for (const rel of repo.releases.slice(0, activeRepoId ? 4 : 1)) {
          const card = el(relList, 'article', null, 'release-card');
          const top = el(card, 'div', null, 'release-card-head');
          const titleWrap = el(top, 'div');
          el(titleWrap, 'h3', repo.name + ' ' + rel.tag);
          const relAge = formatAge(rel.publishedAt);
          el(titleWrap, 'span', 'Tag commit: ' + (rel.tagShortSha || 'N/A') + ' | Fecha: ' + formatDate(rel.publishedAt) + (relAge ? ' (' + relAge + ')' : ''), 'muted-note');
          const pub = publicationMeta[rel.publicationStatus] || { label: rel.publicationStatus, tone: 'neutral' };
          el(top, 'span', pub.label, 'status-badge tone-' + pub.tone);

          el(card, 'p', 'Compatibilidad: ' + (rel.compatibility || 'Multiplataforma'), 'muted-note');
          if (!rel.matchesHead && repo.latestCommit?.shortSha) {
            el(card, 'p', 'Aviso de versión: la rama main (' + repo.latestCommit.shortSha + ') tiene cambios más recientes que este tag.', 'muted-note');
          }

          const binaries = (rel.assets || []).filter(a => !a.isChecksumFile);
          if (!binaries.length) {
            el(card, 'p', 'Esta etiqueta no adjunta un paquete binario descargable.', 'muted-note');
          } else {
            for (const asset of binaries) {
              const box = el(card, 'div', null, 'asset-item');
              const row = el(box, 'div', null, 'asset-row');
              safeLink(row, asset.name + ' (' + formatBytes(asset.sizeBytes) + ')', asset.downloadUrl);
              el(row, 'span', asset.verifiedAccessible ? 'HTTP ' + asset.httpStatus + ' verificado' : 'No accesible', 'status-badge tone-' + (asset.verifiedAccessible ? 'success' : 'danger'));
              if (asset.sha256) {
                const shaRow = el(box, 'div', null, 'sha-row');
                el(shaRow, 'code', 'SHA-256: ' + asset.sha256, 'sha-code');
                const copyBtn = el(shaRow, 'button', 'Copiar SHA-256', 'tag-pill');
                copyBtn.type = 'button';
                copyBtn.addEventListener('click', async () => {
                  try {
                    if (navigator.clipboard?.writeText) {
                      await navigator.clipboard.writeText(asset.sha256);
                      copyBtn.textContent = 'SHA-256 copiado';
                      copyBtn.classList.add('is-copied');
                      const statusEl = byId('status');
                      if (statusEl) statusEl.textContent = 'SHA-256 copiado al portapapeles.';
                      setTimeout(() => {
                        copyBtn.textContent = 'Copiar SHA-256';
                        copyBtn.classList.remove('is-copied');
                      }, 1600);
                    }
                  } catch {}
                });
              }
            }
          }
          el(card, 'p', 'Procedencia y atestación: ' + (provenanceMeta[rel.provenance?.status] || 'No publicada'), 'muted-note');
          const sbomLine = el(card, 'p', 'SBOM: ' + (sbomMeta[rel.sbom?.status] || 'Sin SBOM adjunto aún'), 'muted-note');
          if (rel.sbom?.status === 'available_in_main' && rel.sbom.fileName) {
            sbomLine.append(document.createTextNode(' '));
            const sbLink = el(sbomLine, 'a', 'Ver sbom.cdx.json', 'evidence-link');
            sbLink.href = rel.sbom.fileName;
            sbLink.download = 'portfoliolab.sbom.cdx.json';
          }
          if (rel.notesExcerpt) {
            const det = el(card, 'details');
            el(det, 'summary', 'Notas de versión');
            el(det, 'p', rel.notesExcerpt);
          }
          const foot = el(card, 'div', null, 'release-card-foot');
          safeLink(foot, 'Ver release en GitHub', rel.htmlUrl, 'secondary-cta');
          if (proj?.pageUrl) safeLink(foot, 'Historial completo en ficha técnica', proj.pageUrl + '#versiones', 'secondary-cta');
        }
      }
    };

    const opts = [['', 'Última release de cada producto'], ...health.repositories.map(r => [r.id, r.name])];
    for (const [id, label] of opts) {
      const btn = el(filterBar, 'button', label, 'tag-pill');
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(id === ''));
      btn.addEventListener('click', () => {
        activeRepoId = id;
        for (const b of filterBar.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === btn));
        renderReleases();
      });
    }
    renderReleases();
  }

  // 4. Showcase, Real Captures Lightbox & Downloadable Demo Samples (#showcase-root)
  const showcaseRoot = byId('showcase-root');
  if (showcaseRoot && Array.isArray(catalog.projects)) {
    showcaseRoot.replaceChildren();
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

    const openShot = (projName, shot) => {
      lbTitle.textContent = projName + ' — ' + shot.feature;
      lbImg.src = shot.src;
      lbImg.alt = shot.alt;
      lbCap.textContent = shot.caption;
      if (typeof lightbox.showModal === 'function') lightbox.showModal();
    };

    // Real recorded offline walkthrough video
    const videoCard = el(showcaseRoot, 'div', null, 'demo-video-card');
    const videoText = el(videoCard, 'div', null, 'demo-video-info');
    el(videoText, 'span', 'Video real grabado en navegador (100% offline)', 'status-badge tone-info');
    el(videoText, 'h3', 'Recorrido rápido del ecosistema PortfolioLab');
    el(videoText, 'p', 'Demostración real sin edición artificial: recorre el Hub de 6 productos, Project Health Center, Releases verificables, ficha técnica independiente de DocOps QA y la vista de Ecosistema compartido del Atlas AST.', 'muted-note');
    const videoEl = el(videoCard, 'video', null, 'demo-video-player');
    videoEl.controls = true;
    videoEl.preload = 'metadata';
    videoEl.poster = 'assets/screenshots/portfoliolab-hub.webp';
    videoEl.setAttribute('aria-label', 'Video de demostración offline de PortfolioLab');
    const srcEl = el(videoEl, 'source');
    srcEl.src = 'assets/demo-walkthrough.webm';
    srcEl.type = 'video/webm';

    let selectedShowcaseProj = '';
    const showFilters = el(showcaseRoot, 'div', null, 'tag-filters');
    showFilters.setAttribute('role', 'group');
    showFilters.setAttribute('aria-label', 'Filtrar capturas por producto');
    const gallery = el(showcaseRoot, 'div', null, 'screenshot-grid');

    const renderGallery = () => {
      gallery.replaceChildren();
      const projects = catalog.projects.filter(p => !selectedShowcaseProj || p.id === selectedShowcaseProj);
      for (const proj of projects) {
        const shots = selectedShowcaseProj ? (proj.screenshots || []) : (proj.screenshots || []).slice(0, 1);
        for (const shot of shots) {
          const fig = el(gallery, 'figure', null, 'screenshot-card');
          const trigger = el(fig, 'button', null, 'screenshot-trigger');
          trigger.type = 'button';
          trigger.setAttribute('aria-label', 'Ampliar captura de ' + proj.name + ': ' + shot.feature);
          const img = el(trigger, 'img');
          img.src = shot.src;
          img.alt = shot.alt;
          img.loading = 'lazy';
          trigger.addEventListener('click', () => openShot(proj.name, shot));
          const cap = el(fig, 'figcaption');
          const capBadges = el(cap, 'div', null, 'badge-row');
          el(capBadges, 'span', proj.name, 'status-badge tone-neutral');
          if (proj.demoBadge) el(capBadges, 'span', proj.demoBadge, 'status-badge tone-info');
          el(cap, 'strong', shot.feature);
          el(cap, 'p', shot.caption);
          if (proj.pageUrl) safeLink(cap, 'Ver recorrido paso a paso y ADR', proj.pageUrl + '#capturas');
        }
      }
    };

    for (const [id, label] of [['', 'Los 6 productos'], ...catalog.projects.map(p => [p.id, p.name])]) {
      const btn = el(showFilters, 'button', label, 'tag-pill');
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(id === ''));
      btn.addEventListener('click', () => {
        selectedShowcaseProj = id;
        for (const b of showFilters.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === btn));
        renderGallery();
      });
    }
    renderGallery();

    // Downloadable Demo Datasets
    el(showcaseRoot, 'h3', 'Ejemplos y datos de demostración descargables (100% sintéticos)', 'subsection-title');
    const samplesGrid = el(showcaseRoot, 'div', null, 'samples-grid');
    for (const proj of catalog.projects) {
      if (!proj.downloadableSample) continue;
      const card = el(samplesGrid, 'div', null, 'info-card sample-mini-card');
      const top = el(card, 'div', null, 'product-overview-head');
      el(top, 'strong', proj.name);
      el(top, 'span', proj.downloadableSample.format, 'status-badge tone-info');
      el(card, 'p', proj.downloadableSample.description, 'muted-note');
      const dl = el(card, 'a', proj.downloadableSample.label, 'secondary-cta');
      dl.href = proj.downloadableSample.file;
      dl.download = proj.downloadableSample.file.split('/').pop();
    }
  }

  // Scrollspy on main Hub sidebar (Krug's Trunk Test)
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
