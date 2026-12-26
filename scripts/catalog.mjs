import { createHash } from 'node:crypto';
import { lstat, readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ids = ['inventario', 'empaque', 'documentos', 'decisiones', 'vision', 'herramienta'];
const approvedDocuments = /^(?:(?:docs\/|examples\/board\/)?[a-z][a-z0-9_-]*\.html|package\.json|requirements(?:-[a-z]+)?\.(?:txt|lock)|[A-Z][A-Z0-9_]*\.md|skills\/[a-z-]+\/SKILL\.md)$/;

export async function safePath(root, relative, directory = false) {
  const parts = relative.split('/');
  if (parts.some(part => !part || part === '.' || part === '..' || /[\\:]/.test(part))) {
    throw new Error('Ruta relativa fuera del ámbito aprobado');
  }
  let current = root;
  for (const [index, part] of parts.entries()) {
    current = path.join(current, part);
    let metadata;
    try {
      metadata = await lstat(current);
    } catch (error) {
      if (error.code === 'ENOENT') return null;
      throw error;
    }
    if (metadata.isSymbolicLink() || await realpath(current) !== current) {
      throw new Error('Se rechazó un enlace o un directorio redirigido');
    }
    const needsDirectory = index < parts.length - 1 || directory;
    if (needsDirectory ? !metadata.isDirectory() : !metadata.isFile()) return null;
  }
  return current;
}

async function boundedRead(root, relative) {
  const file = await safePath(root, relative);
  if (!file) return null;
  if ((await lstat(file)).size > 4 * 1024 * 1024) throw new Error('Fuente aprobada excede 4 MiB');
  return readFile(file, 'utf8');
}

const oid = value => /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(value ?? '') ? value : null;
const sourceKind = relative => {
  if (['docs/REVIEW_HANDOFF.md', 'CONTINUE_NEXT_SESSION.md'].includes(relative)) return 'temporal';
  if (/^(?:package\.json|requirements)/.test(relative)) return 'manifiesto';
  if (/(?:EVALUATION|SPRINT|EXPERIMENT)/i.test(relative)) return 'evidencia';
  return 'permanente';
};

async function gitSnapshot(root) {
  const head = (await boundedRead(root, '.git/HEAD'))?.trim();
  const branch = /^ref: refs\/heads\/([a-zA-Z0-9_-]+(?:[/.][a-zA-Z0-9_-]+)*)$/.exec(head ?? '')?.[1] ?? null;
  const cachedRef = 'refs/remotes/origin/main';
  const packed = (await boundedRead(root, '.git/packed-refs'))?.split(/\r?\n/) ?? [];
  async function readRef(ref) {
    const loose = await boundedRead(root, '.git/' + ref);
    if (loose !== null) return oid(loose.trim());
    const line = packed.find(entry => entry.split(' ')[1] === ref);
    return oid(line?.split(' ')[0]);
  }
  const commit = branch ? await readRef('refs/heads/' + branch) : oid(head);
  const cached = await readRef(cachedRef);
  return { branch, commit, cachedRef, cached, relation: commit && cached ? (commit === cached ? 'Coinciden' : 'Distintas; distancia desconocida') : 'Desconocida' };
}

export async function collect({ parent, roots, approved, editorial, previous, now }) {
  const anchor = await realpath(parent);
  if ([roots, approved, editorial].some(set => Object.keys(set).length !== ids.length || ids.some(id => !Object.hasOwn(set, id)))) {
    throw new Error('El conjunto de proyectos debe coincidir con la lista aprobada');
  }
  for (const id of ids) {
    const [folder, architecture, ...extra] = approved[id];
    if (!/^[a-zA-Z0-9_-][a-zA-Z0-9 _-]*$/.test(folder) || folder.endsWith(' ') ||
        !architecture.endsWith('.html') || [architecture, ...extra].some(file => !approvedDocuments.test(file)) ||
        typeof roots[id] !== 'string' || path.resolve(anchor, roots[id]) !== path.join(anchor, folder)) {
      throw new Error('Ruta fuera de la lista aprobada: ' + id);
    }
  }
  const projects = [];
  for (const id of ids) {
    const [folder, architecture, ...extra] = approved[id];
    const root = await safePath(anchor, folder, true);
    const old = previous?.projects.find(project => project.id === id);
    const sources = [];
    const links = [];
    let git = { branch: null, commit: null, cached: null, cachedRef: 'refs/remotes/origin/main', relation: 'Desconocida' };
    if (root) {
      git = await gitSnapshot(root);
      for (const relative of ['README.md', 'PORTFOLIO_GUIDE.md', 'CONTINUE_NEXT_SESSION.md', 'docs/REVIEW_HANDOFF.md', architecture, ...extra]) {
        const content = await boundedRead(root, relative);
        sources.push({ relative, kind: sourceKind(relative), digest: content === null ? null : createHash('sha256').update(content).digest('hex') });
        if (content !== null && ['README.md', 'PORTFOLIO_GUIDE.md', architecture].includes(relative)) {
          links.push({ label: relative === architecture ? 'Arquitectura interactiva' : relative, url: pathToFileURL(path.join(root, relative)).href });
        }
      }
    }
    const content = editorial[id];
    const changes = old ? sources.filter(source => old.sources.find(item => item.relative === source.relative)?.digest !== source.digest).map(item => item.relative) : [];
    if (old && git.commit !== old.git.commit) changes.push('HEAD');
    if (old && git.cached !== old.git.cached) changes.push('origin/main local');
    if (old && Boolean(root) !== old.available) changes.push('Disponibilidad del directorio');
    const history = old?.history ?? [];
    const needsReview = !root || !git.commit || git.commit !== content.baseline ||
      (content.reviewedDigest ? content.reviewedDigest !== sourceDigest(sources) : Boolean(old?.needsReview ||
        changes.some(change => sources.some(source => source.relative === change && source.kind !== 'temporal'))));
    projects.push({ ...content, id, available: Boolean(root), git, sources, links, needsReview,
      history: !old || changes.length ? [...history, { date: now, commit: git.commit, cached: git.cached, changes }] : history });
  }
  return { schema: 1, version: '0.2.0', mode: 'local', updated: now, projects };
}

export function sourceDigest(sources) {
  const relevant = sources.filter(source => sourceKind(source.relative) !== 'temporal')
    .map(({ relative, digest }) => ({ relative, digest }));
  return createHash('sha256').update(JSON.stringify(relevant)).digest('hex');
}

export function browserData(catalog) {
  return 'globalThis.PORTFOLIO_CATALOG = ' + JSON.stringify(catalog)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029') + ';\n';
}
