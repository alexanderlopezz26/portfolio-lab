import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, symlink, rm, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { browserData, collect, safePath, sourceDigest } from '../scripts/catalog.mjs';

const sha = '1'.repeat(40);
const newer = '2'.repeat(40);
const approved = Object.fromEntries(['inventario', 'empaque', 'documentos', 'decisiones', 'vision', 'herramienta']
  .map((id, index) => [id, ['Proyecto-ejemplo-' + (index + 1), 'docs/arquitectura.html']]));
const roots = Object.fromEntries(Object.entries(approved).map(([id, [folder]]) => [id, folder]));
const editorial = Object.fromEntries(Object.keys(approved).map(id => [id, { baseline: sha, name: 'Ejemplo sintético' }]));

async function fixture(t) {
  const parent = await realpath(await mkdtemp(path.join(tmpdir(), 'portfolio-lab-')));
  t.after(() => rm(parent, { recursive: true, force: true }));
  const root = path.join(parent, roots.inventario);
  await mkdir(path.join(root, '.git'), { recursive: true });
  await writeFile(path.join(root, '.git', 'HEAD'), 'ref: refs/heads/main\n');
  await writeFile(path.join(root, '.git', 'packed-refs'), sha + ' refs/heads/main\n' + sha + ' refs/remotes/origin/main\n');
  await writeFile(path.join(root, 'README.md'), 'Documento sintético');
  await writeFile(path.join(root, '.env'), 'FUENTE_NO_AUTORIZADA');
  return { parent, root, options: { parent, roots, approved, editorial, now: '2026-01-01T00:00:00Z' } };
}

test('normaliza metadatos permitidos y conserva estados desconocidos', async t => {
  const { options } = await fixture(t);
  const catalog = await collect(options);
  assert.equal(catalog.projects.length, 6);
  const [project, missing] = catalog.projects;
  assert.deepEqual(project.git, { branch: 'main', commit: sha, cachedRef: 'refs/remotes/origin/main', cached: sha, relation: 'Coinciden' });
  assert.match(project.links[0].url, /^file:\/\//);
  assert.equal(project.sources.find(x => x.relative === 'PORTFOLIO_GUIDE.md').digest, null);
  assert.equal(missing.available, false);
  assert.equal(missing.git.commit, null);
  assert.doesNotMatch(JSON.stringify(catalog), /FUENTE_NO_AUTORIZADA|\.env/);
});

test('rechaza rutas, proyectos y archivos fuera de alcance', async t => {
  const { root, options } = await fixture(t);
  await assert.rejects(collect({ ...options, roots: { ...roots, inventario: '../privado' } }), /fuera/);
  await assert.rejects(collect({ ...options, roots: { ...roots, adicional: 'privado' } }), /lista/);
  await assert.rejects(safePath(root, '../README.md'), /ámbito/);
  await assert.rejects(collect({ ...options, approved: { ...approved, inventario: [roots.inventario, 'docs/arquitectura.html', '.env'] } }), /fuera/);
});

test('rechaza junctions fuera de alcance', async t => {
  const { parent, root, options } = await fixture(t);
  const outside = path.join(parent, 'fuera');
  await mkdir(outside);
  await writeFile(path.join(outside, 'REVIEW_HANDOFF.md'), 'FUENTE_NO_AUTORIZADA');
  try {
    await symlink(outside, path.join(root, 'docs'), process.platform === 'win32' ? 'junction' : 'dir');
  } catch (error) {
    if (error.code === 'EPERM' || error.code === 'EACCES') return t.skip('El entorno impide crear el enlace de prueba');
    throw error;
  }
  await assert.rejects(collect(options), /redirigido/);
});

test('detecta referencias y fuentes que cambian, mantiene historial y revisión pendiente', async t => {
  const { root, options } = await fixture(t);
  const original = await collect(options);
  const [first] = original.projects;
  assert.equal(first.needsReview, false);
  await writeFile(path.join(root, 'README.md'), 'Nueva documentación sintética');
  const changed = await collect({ ...options, previous: original, now: '2026-01-02T00:00:00Z' });
  assert.equal(changed.projects[0].needsReview, true);
  assert.deepEqual(changed.projects[0].history.at(-1).changes, ['README.md']);
  const repeat = await collect({ ...options, previous: changed });
  assert.equal(repeat.projects[0].history.length, 2);
  assert.equal(repeat.projects[0].needsReview, true);
  const reviewed = { ...editorial, inventario: { ...editorial.inventario, reviewedDigest: sourceDigest(repeat.projects[0].sources) } };
  assert.equal((await collect({ ...options, previous: repeat, editorial: reviewed })).projects[0].needsReview, false);
  await mkdir(path.join(root, '.git', 'refs', 'heads'), { recursive: true });
  await writeFile(path.join(root, '.git', 'refs', 'heads', 'main'), newer + '\n');
  const diverged = await collect({ ...options, previous: repeat, editorial: reviewed });
  assert.equal(diverged.projects[0].git.relation, 'Distintas; distancia desconocida');
  assert.deepEqual(diverged.projects[0].history.at(-1).changes, ['HEAD']);
});

test('serializa texto sin introducir etiquetas ejecutables', () => {
  assert.doesNotMatch(browserData({ text: '</script><script>alert(1)</script>' }), /</);
});

test('retirar un handoff temporal conserva su evento sin invalidar fuentes permanentes', async t => {
  const { root, options } = await fixture(t);
  await mkdir(path.join(root, 'docs'));
  const handoff = path.join(root, 'docs', 'REVIEW_HANDOFF.md');
  await writeFile(handoff, 'Coordinación temporal');
  const before = await collect(options);
  assert.equal(before.projects[0].sources.find(item => item.relative === 'docs/REVIEW_HANDOFF.md').kind, 'temporal');
  await rm(handoff);
  const after = await collect({ ...options, previous: before });
  assert.equal(after.projects[0].needsReview, false);
  assert.deepEqual(after.projects[0].history.at(-1).changes, ['docs/REVIEW_HANDOFF.md']);
  assert.equal(sourceDigest(before.projects[0].sources), sourceDigest(after.projects[0].sources));
});

test('los activos públicos no exponen rutas locales y _headers define HSTS y CSP', async () => {
  const root = path.resolve(import.meta.dirname, '..');
  const headers = await readFile(path.join(root, '_headers'), 'utf8');
  assert.match(headers, /Strict-Transport-Security:\s*max-age=31536000;\s*includeSubDomains;\s*preload/);
  assert.match(headers, /frame-ancestors 'none'/);
  assert.match(headers, /X-Frame-Options:\s*DENY/);
  assert.match(headers, /Permissions-Policy:/);

  for (const rel of ['demo/catalog.js', 'demo/atlas-summary.js']) {
    const content = await readFile(path.join(root, rel), 'utf8');
    assert.doesNotMatch(content, /[A-Za-z]:\\|file:\/\/\/|\/Users\/|AGENTS\.md|PORTFOLIO_GUIDE\.md/);
  }
  const pubCatalog = await readFile(path.join(root, 'demo/catalog.js'), 'utf8');
  for (const expectedName of ['DocOps QA', 'DecisionOps', 'InventoryOps', 'AutoPack', 'VisionLine Edge QA']) {
    assert.match(pubCatalog, new RegExp(expectedName));
  }
});
