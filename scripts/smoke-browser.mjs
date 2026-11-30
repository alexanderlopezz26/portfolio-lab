import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const browser = process.argv[2];
if (!browser || !path.isAbsolute(browser)) throw new Error('Indica la ruta absoluta de un navegador Chromium instalado.');
const root = fileURLToPath(new URL('../', import.meta.url));
const staging = await mkdtemp(path.join(tmpdir(), 'portfolio-browser-'));
try {
  await mkdir(path.join(staging, 'demo'));
  for (const file of ['app.js', 'styles.css', 'demo/catalog.js']) {
    await copyFile(path.join(root, file), path.join(staging, file));
  }
  const template = await readFile(path.join(root, 'index.html'), 'utf8');
  await writeFile(path.join(staging, 'index.html'), template.replace('</head>', '<script defer src="check.js"></script></head>'));
  await writeFile(path.join(staging, 'check.js'), [
    "const search = document.querySelector('#search');",
    "const filter = document.querySelector('#filter');",
    "const title = () => document.querySelector('#project-title')?.textContent;",
    "const change = (input, value, type) => { input.value = value; input.dispatchEvent(new Event(type)); };",
    "const check = condition => { if (!condition) throw new Error('Comprobación fallida'); };",
    "check(title() === 'Estación didáctica');",
    "search.focus(); check(document.activeElement === search);",
    "change(search, 'evento', 'input'); check(title() === 'Estación didáctica');",
    "change(search, 'sin coincidencia', 'input'); check(title() === 'Sin coincidencias');",
    "change(search, '', 'input');",
    "change(filter, 'Coinciden', 'change'); check(title() === 'Sin coincidencias');",
    "change(filter, 'Desconocida', 'change'); check(title() === 'Estación didáctica');",
    "const button = document.querySelector('#projects button'); button.focus(); button.click();",
    "check(document.activeElement === button && button.getAttribute('aria-pressed') === 'true');",
    "check(document.querySelector('nav a[href=\"#estudio\"]') && document.querySelector('#estudio'));",
    "check(performance.getEntriesByType('resource').every(entry => entry.name.startsWith('file:')));",
    "document.body.dataset.smoke = 'ok';"
  ].join('\n'));
  const result = spawnSync(browser, [
    '--headless', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-first-run',
    '--no-default-browser-check', '--host-resolver-rules=MAP * ~NOTFOUND',
    '--user-data-dir=' + path.join(staging, 'profile'), '--dump-dom',
    pathToFileURL(path.join(staging, 'index.html')).href
  ], { encoding: 'utf8', timeout: 25000 });
  assert.ok(!result.error && result.status === 0 && result.stdout.includes('data-smoke="ok"'),
    'El navegador no confirmó búsqueda, filtro, foco y navegación en file://');
  console.log('Demo sintética: file://, búsqueda, filtro, foco, navegación y recursos locales verificados.');
} finally {
  await rm(staging, { recursive: true, force: true, maxRetries: 3 });
}
