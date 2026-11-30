import { readFile, writeFile, rename, rm, realpath } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { browserData, collect, safePath } from './catalog.mjs';

const app = await realpath(fileURLToPath(new URL('../', import.meta.url)));
const local = await safePath(app, 'local', true);
if (!local) throw new Error('Falta el directorio local aprobado. Consulta el README.');

async function readJson(name, optional = false) {
  const file = await safePath(local, name);
  if (!file && optional) return undefined;
  if (!file) throw new Error('Falta ' + name);
  return JSON.parse(await readFile(file, 'utf8'));
}

async function writeAtomic(name, content) {
  await safePath(local, name);
  const target = path.join(local, name);
  const temporary = path.join(local, randomUUID() + '.tmp');
  try {
    await writeFile(temporary, content, { flag: 'wx' });
    await rename(temporary, target);
  } finally {
    await rm(temporary, { force: true });
  }
}

const config = await readJson('config.json');
const approved = await readJson('approved.json');
const editorial = await readJson('editorial.json');
const previous = await readJson('catalog.json', true);
const template = await readFile(path.join(app, 'index.html'), 'utf8');
const catalog = await collect({ parent: path.dirname(app), roots: config.roots, approved, editorial, previous, now: new Date().toISOString() });
await writeAtomic('catalog.json', JSON.stringify(catalog, null, 2) + '\n');
await writeAtomic('catalog.js', browserData(catalog));
await writeAtomic('index.html', template.replace('demo/catalog.js', 'catalog.js')
  .replaceAll(/src="([^"]+)" data-runtime/g, 'src="../$1" data-runtime')
  .replaceAll('data-app="', 'data-app="../').replace('data-guide="', 'data-guide="../')
  .replace('href="styles.css"', 'href="../styles.css"').replace('src="app.js"', 'src="../app.js"'));
console.log('Catálogo actualizado: ' + catalog.projects.length + ' proyectos. Abre local/index.html.');
