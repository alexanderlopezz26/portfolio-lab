(() => {
  'use strict';
  const id = /^[a-z][a-z0-9-]{0,79}$/;
  const maxBytes = 256 * 1024;
  const maxCount = 1000000;
  const validNumber = value => Number.isSafeInteger(value) && value >= 0 && value <= maxCount;
  const empty = () => ({ schema: 1, lessons: {} });

  function parseProgress(text) {
    if (new TextEncoder().encode(text).length > maxBytes) throw new Error('El respaldo supera 256 KiB.');
    const data = JSON.parse(text);
    if (data?.schema !== 1 || !data.lessons || typeof data.lessons !== 'object' || Array.isArray(data.lessons)) {
      throw new Error('El respaldo no corresponde al esquema 1.');
    }
    const lessons = {};
    for (const [key, record] of Object.entries(data.lessons)) {
      if (!id.test(key) || !record || !['opened', 'completed', 'checked', 'difficult'].every(field => typeof record[field] === 'boolean') ||
          !validNumber(record.incorrect) || !Number.isInteger(record.confidence) || record.confidence < 0 || record.confidence > 3 ||
          typeof record.notes !== 'string' || record.notes.length > 4000 ||
          typeof record.reviewed !== 'string' || !Number.isFinite(Date.parse(record.reviewed))) {
        throw new Error('El respaldo contiene un registro inválido.');
      }
      const { opened, completed, checked, difficult, incorrect, confidence, notes, reviewed } = record;
      lessons[key] = { opened, completed, checked, difficult, incorrect, confidence, notes, reviewed };
    }
    return { schema: 1, lessons };
  }

  function revise(progress, key, changes, now = new Date().toISOString()) {
    if (!id.test(key)) throw new Error('Identificador de lección inválido.');
    const prior = (Object.hasOwn(progress.lessons, key) ? progress.lessons[key] : null) ?? {
      opened: false, completed: false, checked: false, difficult: false, incorrect: 0, confidence: 0, notes: '', reviewed: now
    };
    const record = { ...prior, ...changes, reviewed: now };
    return parseProgress(JSON.stringify({ schema: 1, lessons: { ...progress.lessons, [key]: record } }));
  }

  function validateContent(content) {
    if (content?.schema !== 1 || !Array.isArray(content.routes)) throw new Error('Esquema de academia inválido.');
    const seen = new Set();
    const lessons = [];
    const register = entry => {
      if (typeof entry.id !== 'string' || !id.test(entry.id) || seen.has(entry.id)) throw new Error('Identificador educativo inválido o repetido.');
      seen.add(entry.id);
    };
    for (const route of content.routes) {
      register(route);
      for (const module of route.modules) {
        register(module);
        for (const lesson of module.lessons) {
          register(lesson);
          const { activity } = lesson;
          if (!activity || !Number.isInteger(activity.answer) || activity.answer < 0 ||
              activity.answer >= activity.options.length || !activity.hints.length) throw new Error('Actividad educativa incompleta.');
          lessons.push({ ...lesson, route: route.id, topic: route.topic, module: module.title });
        }
      }
    }
    return lessons;
  }

  function lessonEvidence(project, lesson) {
    const binding = project?.education?.[lesson.id];
    if (!binding) return 'Lección genérica. No hay revisión de código vinculada.';
    const sources = project.sources ?? [];
    const changed = Object.entries(binding.digests).some(([path, digest]) =>
      sources.find(item => item.relative === path)?.digest !== digest);
    if (changed || (binding.code && binding.revision !== project.git.commit)) return 'Fuentes vinculadas requieren revisión.';
    return 'Fuentes vinculadas a la revisión ' + binding.revision + '.';
  }

  globalThis.PortfolioAcademy = { empty, parseProgress, revise, validateContent, lessonEvidence, maxBytes };
})();
