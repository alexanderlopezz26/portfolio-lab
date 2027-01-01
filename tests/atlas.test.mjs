import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const script = path.join(root, 'scripts', 'build-atlas.py');

function runPython(args) {
  for (const [cmd, prefix] of [['python', ['-I', '-B']], ['py', ['-3', '-I', '-B']]]) {
    const res = spawnSync(cmd, [...prefix, ...args], { encoding: 'utf8' });
    if (!res.error) return res;
  }
  throw new Error('Python 3.11+ no disponible para ejecutar pruebas del Atlas.');
}

test('atlas.html mantiene CSP estricta, selector de tema/idioma y las 6 vistas interactivas', async () => {
  const html = await readFile(path.join(root, 'atlas.html'), 'utf8');
  assert.ok(html.includes("default-src 'none'"));
  assert.ok(html.includes("connect-src 'none'"));
  assert.ok(html.includes('id="lang-select"'));
  assert.ok(html.includes('id="theme-select"'));
  for (const view of ['architecture', 'map', 'flow', 'sequence', 'libraries', 'ecosystem']) {
    assert.ok(html.includes(`data-view="${view}"`), `Falta la vista ${view}`);
  }
  const pubAtlasRaw = await readFile(path.join(root, 'demo/atlas-data.js'), 'utf8');
  const pubAtlas = JSON.parse(pubAtlasRaw.slice(pubAtlasRaw.indexOf('{'), pubAtlasRaw.lastIndexOf('}') + 1));
  assert.equal(pubAtlas.mode, 'public');
  assert.equal(pubAtlas.systems.length, 6);
  assert.ok(pubAtlas.sharedEcosystem?.technologies?.length >= 5);
  assert.ok(pubAtlas.sharedEcosystem?.databases?.length >= 2);
  assert.ok(pubAtlas.sharedEcosystem?.protocols?.length >= 4);
});

test('build-atlas.py analiza Python y JS/ESM sin exponer literales, comentarios, secretos ni rutas absolutas', async () => {
  const workspace = await mkdtemp(path.join(tmpdir(), 'portfoliolab-atlas-test-'));
  try {
    const appDir = path.join(workspace, 'PortfolioLab');
    const localDir = path.join(appDir, 'local');
    const projDir = path.join(workspace, 'ProyectoMixto');
    await mkdir(localDir, { recursive: true });
    await mkdir(path.join(projDir, 'dominio'), { recursive: true });
    await mkdir(path.join(projDir, 'web'), { recursive: true });

    await writeFile(path.join(localDir, 'config.json'), JSON.stringify({ roots: { mixto: 'ProyectoMixto' } }));
    await writeFile(path.join(localDir, 'approved.json'), JSON.stringify({ mixto: ['ProyectoMixto', 'docs/arch.html'] }));
    await writeFile(
      path.join(localDir, 'editorial.json'),
      JSON.stringify({ mixto: { name: 'Proyecto Mixto', description: 'Prueba sintética', technology: 'Python y JS', runtime: 'Local' } })
    );

    await writeFile(
      path.join(projDir, 'dominio', 'motor.py'),
      [
        '"""DOCSTRING_SECRETO_NO_DEBE_APARECER"""',
        'import json',
        'class Calculador:',
        '    def evaluar(self, monto: int) -> int:',
        '        # COMENTARIO_CONFIDENCIAL_NO_EXPONER',
        '        etiqueta = "LITERAL_PRIVADO_12345"',
        '        if monto > 0:',
        '            return monto',
        '        raise ValueError("MENSAJE_INTERNO")',
      ].join('\n')
    );

    await writeFile(
      path.join(projDir, 'web', 'app.mjs'),
      [
        "import { readFile } from 'node:fs/promises';",
        '// COMENTARIO_JS_PRIVADO',
        'export function iniciarVista(entrada) {',
        '  const secreto = "LITERAL_JS_OCULTO";',
        '  if (entrada) { return readFile(entrada); }',
        '}',
      ].join('\n')
    );

    // Archivos que deben omitirse por nombre o por patrón de secreto
    await writeFile(path.join(projDir, 'credentials.py'), 'VALUE = 1\n');
    await writeFile(
      path.join(projDir, 'dominio', 'con_clave.py'),
      'API_KEY = "sk-proj-1234567890abcdefghijklmnop"\n'
    );

    const outJs = path.join(localDir, 'atlas-data.js');
    const res = runPython([script, '--mode', 'local', '--app-root', appDir, '--output', outJs]);
    assert.equal(res.status, 0, res.stderr || res.stdout);

    const raw = await readFile(outJs, 'utf8');
    const summaryRaw = await readFile(path.join(localDir, 'atlas-summary.js'), 'utf8');

    // Garantías de privacidad
    for (const forbidden of [
      'DOCSTRING_SECRETO_NO_DEBE_APARECER',
      'COMENTARIO_CONFIDENCIAL_NO_EXPONER',
      'LITERAL_PRIVADO_12345',
      'MENSAJE_INTERNO',
      'COMENTARIO_JS_PRIVADO',
      'LITERAL_JS_OCULTO',
      'sk-proj-1234567890abcdefghijklmnop',
      'credentials.py',
      'con_clave.py',
      workspace.replaceAll('\\', '/'),
      workspace,
    ]) {
      assert.ok(!raw.includes(forbidden), `Se filtró contenido prohibido: ${forbidden}`);
      assert.ok(!summaryRaw.includes(forbidden), `Se filtró contenido prohibido en resumen: ${forbidden}`);
    }

    const payload = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
    assert.equal(payload.systems.length, 1);
    const sys = payload.systems[0];
    assert.equal(sys.summary.stats.files, 2);
    assert.equal(sys.summary.stats.classes, 1);
    assert.ok(sys.summary.stats.skipped >= 1, 'Debe registrar archivo con clave como omitido');
    assert.ok(payload.nodes.some(n => n.kind === 'class' && n.name === 'Calculador'));
    assert.ok(payload.nodes.some(n => n.kind === 'method' && n.name === 'evaluar'));
    assert.ok(payload.nodes.some(n => n.kind === 'function' && n.name === 'iniciarVista'));
    assert.ok(payload.nodes.some(n => n.kind === 'library' && n.name === 'node:fs'));
  } finally {
    await rm(workspace, { recursive: true, force: true });
  }
});
