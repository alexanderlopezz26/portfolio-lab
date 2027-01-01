import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const browser = process.argv[2];
const viewport = process.argv[3] ?? 'desktop';
if (!browser || !path.isAbsolute(browser)) throw new Error('Indica la ruta absoluta de un navegador Chromium instalado.');
if (!['desktop', 'mobile'].includes(viewport)) throw new Error('El viewport debe ser desktop o mobile.');
const windowSize = viewport === 'mobile' ? '390,844' : '1440,1000';
const root = fileURLToPath(new URL('../', import.meta.url));
const staging = await mkdtemp(path.join(tmpdir(), 'portfolio-browser-'));
try {
  await mkdir(path.join(staging, 'demo', 'samples'), { recursive: true });
  await mkdir(path.join(staging, 'assets', 'screenshots'), { recursive: true });
  await mkdir(path.join(staging, 'products'), { recursive: true });
  for (const file of [
    'app.js', 'ecosystem-ui.js', 'product-page.js', 'theme.js', 'i18n.js', 'styles.css',
    'assets/portfoliolab-icon.svg',
    'assets/demo-walkthrough.webm',
    'assets/screenshots/docops-queue.webp',
    'assets/screenshots/decisionops-simulations.webp',
    'assets/screenshots/inventoryops-dashboard.webp',
    'assets/screenshots/autopack-hmi-twin.webp',
    'assets/screenshots/visionline-station.webp',
    'assets/screenshots/portfoliolab-hub.webp',
    'demo/catalog.js', 'demo/ecosystem-health.js', 'demo/atlas-summary.js',
    'academy-content.js', 'academy-core.js', 'academy.js', 'optimization.js',
    'products/docops-qa.html'
  ]) {
    await copyFile(path.join(root, file), path.join(staging, file));
  }
  const template = await readFile(path.join(root, 'index.html'), 'utf8');
  await writeFile(path.join(staging, 'index.html'), template.replace('</head>', '<script defer src="check.js"></script></head>'));
  await writeFile(path.join(staging, 'check.js'), [
    "(async () => {",
    "const search = document.querySelector('#search');",
    "const filter = document.querySelector('#filter');",
    "const title = () => document.querySelector('#project-title')?.textContent;",
    "const change = (input, value, type) => { input.value = value; input.dispatchEvent(new Event(type)); };",
    "const check = condition => { if (!condition) throw new Error('Comprobación fallida'); };",
    "check(matchMedia('(max-width: 900px)').matches === " + String(viewport === 'mobile') + ");",
    "check(getComputedStyle(document.body).display === '" + (viewport === 'mobile' ? 'block' : 'grid') + "');",
    "check(getComputedStyle(document.querySelector('.workspace')).display === '" + (viewport === 'mobile' ? 'block' : 'grid') + "');",
    "check([...document.querySelectorAll('aside nav a')].every(link => link.getBoundingClientRect().height >= 44));",
    "check([...document.querySelectorAll('#projects button')].every(item => item.getBoundingClientRect().height >= 44));",
    "check([...document.querySelectorAll('summary')].every(item => item.getBoundingClientRect().height >= 44));",
    "const wait = ms => new Promise(r => setTimeout(r, ms));",
    "check(title() === 'DocOps QA');",
    "check(!document.body.innerText.includes('·'), 'La UI no debe concatenar metadatos con punto medio.');",
    "check(Boolean(document.querySelector('#edition-mode')?.textContent));",
    "check(document.querySelectorAll('.progress-metric').length === 4);",
    "search.focus(); check(document.activeElement === search);",
    "change(search, 'OCR', 'input'); await wait(160); check(title() === 'DocOps QA');",
    "change(search, 'sin coincidencia', 'input'); await wait(160); check(title() === 'Sin coincidencias');",
    "change(search, '', 'input'); await wait(160);",
    "change(filter, 'Coinciden', 'change'); check(title() === 'DocOps QA');",
    "change(filter, 'Desconocida', 'change'); check(title() === 'Sin coincidencias');",
    "change(filter, '', 'change');",
    "const button = document.querySelector('#projects button'); button.focus(); button.click();",
    "check(document.activeElement === button && button.getAttribute('aria-pressed') === 'true');",
    "check(document.querySelector('nav a[href=\"#estudio\"]') && document.querySelector('#estudio'));",
    "const click = label => [...document.querySelectorAll('#academy button')].find(button => button.textContent === label).click();",
    "const feedback = () => document.querySelector('#academy-feedback').textContent;",
    "const state = () => document.querySelector('#academy-progress').textContent;",
    "check(document.querySelectorAll('#projects button').length === 6);",
    "check(document.querySelectorAll('#health-center-root tbody tr').length === 6);",
    "check(document.querySelectorAll('#releases-root .release-card').length === 6);",
    "check(document.querySelectorAll('#showcase-root .screenshot-card').length === 6);",
    "if (location.hash === '#reopened') {",
    "  check(state().includes('1 ejercicios comprobados') && state().includes('1/6 lecturas completadas'));",
    "  check(document.querySelector('#lesson textarea[maxlength=\"4000\"]').value === 'Nota sintética');",
    "  document.body.dataset.smoke = 'ok'; return;",
    "}",
    "change(document.querySelector('#academy-route'), 'vision', 'change'); check(document.querySelector('#lesson h3').textContent.includes('umbral'));",
    "change(document.querySelector('#academy-route'), 'decisiones', 'change');",
    "document.querySelector('input[name=academy-answer][value=\"0\"]').click(); click('Comprobar respuesta'); check(feedback().includes('Aún no'));",
    "click('Mostrar siguiente pista'); check(document.querySelector('#lesson ol li').textContent.includes('factibilidad'));",
    "document.querySelector('input[name=academy-answer][value=\"1\"]').click(); click('Comprobar respuesta'); check(feedback().includes('Correcto'));",
    "check(document.querySelector('#lesson a').href.endsWith('README.md'));",
    "document.querySelector('#lesson details').open = true; check(document.querySelector('#lesson details p').textContent.includes('logran 12'));",
    "click('Comparar selección óptima y voraz'); check(document.querySelector('#lab-result').textContent === '');",
    "document.querySelector('#lab-prediction').value = '12'; click('Comparar selección óptima y voraz');",
    "check(document.querySelector('#lab-result').textContent.includes('Impacto: 12') && document.querySelector('#lab-result').textContent.includes('Impacto: 9'));",
    "document.querySelector('#lesson input[type=checkbox]').checked = true;",
    "document.querySelector('#lesson textarea[maxlength=\"4000\"]').value = 'Nota sintética'; click('Guardar progreso de la lección');",
    "let exported; URL.createObjectURL = blob => { exported = blob; return 'blob:synthetic'; }; URL.revokeObjectURL = () => {};",
    "const anchorClick = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (!this.download) anchorClick.call(this); };",
    "click('Exportar progreso JSON'); check(exported instanceof Blob); const original = await exported.text();",
    "const restore = async text => {",
    "  const transfer = new DataTransfer(); transfer.items.add(new File([text], 'fixture.json', {type:'application/json'}));",
    "  document.querySelector('#academy input[type=file]').files = transfer.files;",
    "  click('Reemplazar progreso por el respaldo');",
    "  await new Promise(resolve => { const observer = new MutationObserver(() => { observer.disconnect(); resolve(); }); observer.observe(document.querySelector('#academy-status'),{childList:true}); });",
    "};",
    "await restore('{'); check(state().includes('1 ejercicios comprobados'));",
    "await restore('{\"schema\":1,\"lessons\":{}}'); check(state().includes('0 ejercicios comprobados'));",
    "await restore(original); check(state().includes('1 ejercicios comprobados'));",
    "check(document.querySelector('#lang-select') && document.querySelector('#theme-select'));",
    "change(document.querySelector('#theme-select'), 'dark', 'change'); check(document.documentElement.dataset.theme === 'dark');",
    "change(document.querySelector('#theme-select'), 'light', 'change'); check(document.documentElement.dataset.theme === 'light');",
    "change(document.querySelector('#theme-select'), 'system', 'change');",
    "change(document.querySelector('#lang-select'), 'en', 'change'); check(document.documentElement.lang === 'en' && document.querySelector('h1').textContent === 'Engineering Lab');",
    "change(document.querySelector('#lang-select'), 'es', 'change'); check(document.documentElement.lang === 'es' && document.querySelector('h1').textContent === 'Laboratorio de ingeniería');",
    "check(performance.getEntriesByType('resource').every(entry => entry.name.startsWith('file:')));",
    "location.hash = '#reopened'; location.reload();",
    "})().catch(error => { document.body.dataset.smoke = error.message; });"
  ].join('\n'));
  const result = spawnSync(browser, [
    '--headless', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-first-run',
    '--no-default-browser-check', '--host-resolver-rules=MAP * ~NOTFOUND',
    '--window-size=' + windowSize,
    '--user-data-dir=' + path.join(staging, 'profile'), '--virtual-time-budget=7000', '--dump-dom',
    pathToFileURL(path.join(staging, 'index.html')).href
  ], { encoding: 'utf8', timeout: 25000 });
  assert.ok(!result.error && result.status === 0 && result.stdout.includes('data-smoke="ok"'),
    'El navegador no confirmó el recorrido de academia en file://: ' + (result.stdout?.match(/data-smoke="([^"]+)"/)?.[1] ?? 'sin marcador'));
  console.log('Demo sintética (' + viewport + '): navegación, objetivos táctiles, catálogo, academia, laboratorio y respaldo verificados.');
} finally {
  await rm(staging, { recursive: true, force: true, maxRetries: 3 });
}
