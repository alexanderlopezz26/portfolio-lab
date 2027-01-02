import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

function loadI18n() {
  const source = readFileSync(new URL('../i18n.js', import.meta.url), 'utf8');
  const ctx = {
    window: { localStorage: { getItem: () => null, setItem: () => {} } },
    document: {
      documentElement: { dataset: {} },
      addEventListener: () => {},
      dispatchEvent: () => {},
    },
    CustomEvent: function (name, opts) { return { type: name, detail: opts?.detail }; },
    globalThis: {},
  };
  ctx.globalThis = ctx;
  vm.runInNewContext(source, ctx);
  return ctx.PortfolioLabI18n;
}

test('i18n dictionary has exact ES/EN parity and non-empty values', () => {
  const { DICT, PHRASE_MAP, PATTERN_MAP } = loadI18n();
  const esKeys = Object.keys(DICT.es).sort();
  const enKeys = Object.keys(DICT.en).sort();
  assert.deepEqual(esKeys, enKeys);
  for (const key of esKeys) {
    assert.ok(String(DICT.es[key]).trim().length > 0, `Empty es value for ${key}`);
    assert.ok(String(DICT.en[key]).trim().length > 0, `Empty en value for ${key}`);
  }
  assert.ok(Object.keys(PHRASE_MAP).length >= 200);
  for (const [k, v] of Object.entries(PHRASE_MAP)) {
    assert.ok(k.trim().length > 0 && String(v).trim().length > 0);
  }
  assert.ok(Array.isArray(PATTERN_MAP) && PATTERN_MAP.length >= 35);
});

test('i18n translates main catalog, academy, lab, and Atlas dynamic patterns into English', () => {
  const { translateText } = loadI18n();
  const samples = [
    ['PortfolioLab — Laboratorio de ingeniería', 'PortfolioLab — Engineering Lab'],
    ['PortfolioLab — Atlas de arquitectura local', 'PortfolioLab — Local Architecture Atlas'],
    ['3 proyectos', '3 projects'],
    ['1 proyecto', '1 project'],
    ['Módulos centrales: app.js, i18n.js', 'Core modules: app.js, i18n.js'],
    ['Impacto: 12. Tiempo utilizado: 6 de 6 minutos.', 'Impact: 12. Time used: 6 of 6 minutes.'],
    ['4 de 8 conjuntos factibles. Mostrar todos.', '4 of 8 feasible subsets. Show all.'],
    ['Página 2 de 5', 'Page 2 of 5'],
    ['42 elementos visibles', '42 visible elements'],
    ['Entrada, API e Interfaz (6)', 'Entry, API & UI (6)'],
    ['Importada desde (9)', 'Imported from (9)'],
    ['Referencias salientes (4)', 'Outgoing references (4)'],
    ['DocOps QA — Ficha técnica | PortfolioLab', 'DocOps QA — Technical Sheet | PortfolioLab'],
    ['Release publicada: v0.9.0', 'Published release: v0.9.0'],
    ['main activo (+1 commits sobre v0.5.1)', 'active main (+1 commits ahead of v0.5.1)'],
    ['PortfolioLab CI: verde', 'PortfolioLab CI: passing'],
    ['hace 3 días', '3 days ago'],
    ['Optimización', 'Optimization'],
    ['Visión AOI', 'AOI Vision'],
  ];
  for (const [es, en] of samples) {
    assert.equal(translateText(es, 'en'), en);
  }
});

test('index.html exposes language/theme dropdowns, SVG icon, and strict CSP', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('id="lang-select"'));
  assert.ok(html.includes('<option value="es" data-i18n-ignore>Español</option>'));
  assert.ok(html.includes('<option value="en" data-i18n-ignore>English</option>'));
  assert.ok(html.includes('id="theme-select"'));
  assert.ok(html.includes('value="system"'));
  assert.ok(html.includes('value="light"'));
  assert.ok(html.includes('value="dark"'));
  assert.ok(html.includes('href="assets/portfoliolab-icon.svg"'));
  assert.ok(html.includes("default-src 'none'"));
  assert.ok(html.includes("script-src 'self' file:"));
  assert.ok(html.indexOf('src="theme.js"') < html.indexOf('href="styles.css"'));
});
