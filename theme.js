(() => {
  'use strict';

  const STORAGE_KEY = 'portfoliolab.theme.preference';
  const VALID = new Set(['system', 'light', 'dark']);
  const root = document.documentElement;
  const media = typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

  function loadPreference() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (VALID.has(saved)) return saved;
    } catch {
      // Storage may be unavailable under strict file:// settings.
    }
    return 'system';
  }

  function savePreference(value) {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // Keep session-only preference if storage is blocked.
    }
  }

  let preference = loadPreference();

  function applyTheme() {
    const resolved = preference === 'system'
      ? (media && media.matches ? 'dark' : 'light')
      : preference;
    root.dataset.theme = resolved;
    root.dataset.themePreference = preference;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', resolved === 'dark' ? '#101a16' : '#f4f7f6');
  }

  applyTheme();

  if (media) {
    const onChange = () => { if (preference === 'system') applyTheme(); };
    if (typeof media.addEventListener === 'function') media.addEventListener('change', onChange);
    else if (typeof media.addListener === 'function') media.addListener(onChange);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const select = document.getElementById('theme-select');
    if (!select) return;
    select.value = preference;
    select.addEventListener('change', () => {
      if (!VALID.has(select.value)) {
        select.value = preference;
        return;
      }
      preference = select.value;
      savePreference(preference);
      applyTheme();
    });
  });
})();
