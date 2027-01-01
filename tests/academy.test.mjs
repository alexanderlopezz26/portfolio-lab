import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../academy-content.js';
import '../academy-core.js';
import '../optimization.js';

const core = globalThis.PortfolioAcademy;
const { parse, solve } = globalThis.PortfolioOptimization;

test('valida lecciones, conserva IDs y rechaza duplicados', () => {
  const content = globalThis.PortfolioLessons;
  const lessons = core.validateContent(content);
  assert.equal(lessons.length, 6);
  for (const lesson of lessons) {
    assert.ok(Array.isArray(lesson.algorithmSteps) && lesson.algorithmSteps.length >= 3, `Faltan pasos de algoritmo en ${lesson.id}`);
    assert.ok(Array.isArray(lesson.solutionComparison) && lesson.solutionComparison.length >= 3, `Falta comparación de soluciones en ${lesson.id}`);
    assert.ok(lesson.realProjectMapping?.productPage && lesson.realProjectMapping?.files?.length >= 2, `Falta vínculo real en ${lesson.id}`);
  }
  const duplicate = structuredClone(content);
  duplicate.routes.push(duplicate.routes[0]);
  assert.throws(() => core.validateContent(duplicate), /repetido/);
});

test('conserva progreso por ID, separa lectura de práctica y valida JSON', () => {
  const date = '2026-11-30T00:00:00.000Z';
  const first = core.revise(core.empty(), 'plazo-y-capacidad', { opened: true, notes: '<script>texto</script>' }, date);
  assert.equal(first.lessons['plazo-y-capacidad'].checked, false);
  const second = core.revise(first, 'umbral-y-recall', { completed: true, incorrect: 1 }, date);
  assert.deepEqual(core.parseProgress(JSON.stringify(second)), second);
  assert.equal(second.lessons['plazo-y-capacidad'].notes, '<script>texto</script>');
  assert.throws(() => core.parseProgress('{"schema":1,"lessons":{"__proto__":{}}}'), /inválido/);
  assert.throws(() => core.parseProgress('{"schema":2,"lessons":{}}'), /esquema/);
  assert.throws(() => core.parseProgress('x'.repeat(core.maxBytes + 1)), /256/);
});

test('la vigencia educativa depende solo de fuentes vinculadas y revisión de código explícita', () => {
  const lesson = { id: 'plazo-y-capacidad' };
  const binding = { digests: { 'PORTFOLIO_GUIDE.md': 'x' }, revision: 'r1', code: false };
  const project = { education: { [lesson.id]: binding }, git: { commit: 'r2' }, sources: [{ relative: 'PORTFOLIO_GUIDE.md', digest: 'x' }] };
  assert.match(core.lessonEvidence(project, lesson), /r1/);
  assert.match(core.lessonEvidence({ ...project, sources: [] }, lesson), /requieren revisión/);
  assert.match(core.lessonEvidence({ ...project, education: { [lesson.id]: { ...binding, code: true } } }, lesson), /requieren revisión/);
});

test('contrasta el cálculo exacto con un oráculo de todos los órdenes factibles', () => {
  function oracle(remaining, capacity, time = 0, value = 0) {
    return Math.max(value, ...remaining.flatMap((item, index) => {
      const end = time + item.duration;
      return end <= Math.min(capacity, item.deadline)
        ? [oracle(remaining.filter((_, i) => i !== index), capacity, end, value + item.impact)] : [];
    }));
  }
  const fixture = 'A,4,9,6\nB,3,6,6\nC,3,6,6';
  const classic = solve(parse('6', fixture));
  assert.equal(classic.optimal.impact, 12);
  assert.equal(classic.greedy.impact, 9);
  assert.equal(classic.candidates.length, 8);
  for (let seed = 1; seed <= 30; seed++) {
    const rows = Array.from({ length: 5 }, (_, i) =>
      ['T' + i, 1 + ((seed + i * 3) % 6), (seed * (i + 2)) % 17, 1 + ((seed * 3 + i * 5) % 12)].join(','));
    const input = parse(String(4 + seed % 8), rows.join('\n'));
    const result = solve(input);
    assert.equal(result.optimal.impact, oracle(input.cases, input.capacity));
    assert.ok(result.optimal.feasible && result.optimal.impact >= result.greedy.impact);
  }
  for (const [capacity, rows] of [['0', fixture], ['6', 'A,1,1,1\nA,2,2,2'], ['6', 'A,1,Infinity,1'], ['6', 'A,1,1,0']]) {
    assert.throws(() => parse(capacity, rows));
  }
});
