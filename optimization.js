(() => {
  'use strict';
  const integer = value => /^\d{1,4}$/.test(value) ? Number(value) : NaN;

  function parse(capacityText, lines) {
    const capacity = integer(String(capacityText));
    if (!(capacity >= 1 && capacity <= 120)) throw new Error('La capacidad debe estar entre 1 y 120 minutos.');
    if (lines.length > 1200) throw new Error('La entrada supera 1200 caracteres.');
    const rows = lines.trim().split(/\r?\n/).filter(line => line.trim());
    if (rows.length < 1 || rows.length > 8) throw new Error('Introduce entre 1 y 8 casos.');
    const ids = new Set();
    const cases = rows.map((line, index) => {
      const parts = line.split(',').map(part => part.trim());
      const [id, duration, impact, deadline] = [parts[0], ...parts.slice(1).map(integer)];
      if (parts.length !== 4 || !/^[A-Za-z0-9_-]{1,12}$/.test(id) || ids.has(id) ||
          !(duration >= 1 && duration <= 120 && impact >= 0 && impact <= 999 && deadline >= 1 && deadline <= 120)) {
        throw new Error('Fila ' + (index + 1) + ': usa ID único, duración y plazo 1–120 e impacto 0–999.');
      }
      ids.add(id);
      return { id, duration, impact, deadline };
    });
    return { capacity, cases };
  }

  function schedule(cases, capacity) {
    let time = 0;
    let impact = 0;
    const slots = [...cases].sort((a, b) => a.deadline - b.deadline || a.id.localeCompare(b.id, 'en', { sensitivity: 'variant' }))
      .map(item => {
        const slot = { ...item, start: time, end: time + item.duration };
        time = slot.end;
        impact += item.impact;
        return slot;
      });
    return { time, impact, slots, feasible: time <= capacity && slots.every(slot => slot.end <= slot.deadline) };
  }

  function solve({ capacity, cases }) {
    const candidates = [];
    let optimal = schedule([], capacity);
    for (let mask = 0; mask < 2 ** cases.length; mask++) {
      const candidate = schedule(cases.filter((_, index) => mask & (1 << index)), capacity);
      candidates.push(candidate);
      if (candidate.feasible && (candidate.impact > optimal.impact ||
          (candidate.impact === optimal.impact && candidate.time < optimal.time))) optimal = candidate;
    }
    const choices = [...cases].sort((a, b) => b.impact * a.duration - a.impact * b.duration || a.deadline - b.deadline);
    let greedy = schedule([], capacity);
    for (const item of choices) {
      const candidate = schedule([...greedy.slots, item], capacity);
      if (candidate.feasible && item.impact > 0) greedy = candidate;
    }
    return { optimal, greedy, candidates };
  }

  globalThis.PortfolioOptimization = { parse, solve };
})();
