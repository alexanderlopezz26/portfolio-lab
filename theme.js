(() => {
  'use strict';

  const STORAGE_KEY = 'portfoliolab.theme.preference';
  const VALID = new Set(['system', 'light', 'dark']);
  const INDEX_MAP = { system: 0, light: 1, dark: 2 };
  const root = document.documentElement;
  const media = typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;
  const reducedMotion = typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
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

  function effectiveMode(pref) {
    return pref === 'system' ? (media && media.matches ? 'dark' : 'light') : pref;
  }

  function applyTheme() {
    const resolved = effectiveMode(preference);
    root.dataset.theme = resolved;
    root.dataset.themePreference = preference;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', resolved === 'dark' ? '#101a16' : '#f4f7f6');
    const metaScheme = document.querySelector('meta[name="color-scheme"]');
    if (metaScheme) metaScheme.setAttribute('content', preference === 'system' ? 'light dark' : preference);
    const select = document.getElementById('theme-select');
    if (select && select.value !== preference) select.value = preference;
    document.querySelectorAll('.theme-segmented').forEach(group => {
      group.dataset.activeIndex = String(INDEX_MAP[preference] ?? 0);
    });
    document.querySelectorAll('button[data-theme-option]').forEach(btn => {
      btn.setAttribute('aria-pressed', btn.dataset.themeOption === preference ? 'true' : 'false');
    });
  }

  function setPreferenceWithReveal(next, originEvent, originEl) {
    if (!VALID.has(next)) return;
    const prevEff = effectiveMode(preference);
    const nextEff = effectiveMode(next);
    preference = next;
    savePreference(preference);

    const canTransition =
      prevEff !== nextEff &&
      (originEvent || originEl) &&
      typeof document.startViewTransition === 'function' &&
      !(reducedMotion && reducedMotion.matches);

    if (canTransition) {
      let x = window.innerWidth / 2;
      let y = 36;
      if (originEvent && typeof originEvent.clientX === 'number' && originEvent.detail > 0) {
        x = originEvent.clientX;
        y = originEvent.clientY;
      } else if (originEl && typeof originEl.getBoundingClientRect === 'function') {
        const r = originEl.getBoundingClientRect();
        x = r.left + r.width / 2;
        y = r.top + r.height / 2;
      }
      const endRadius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      root.classList.add('theme-transitioning');
      try {
        const vt = document.startViewTransition(() => applyTheme());
        vt.ready.then(() => {
          document.documentElement.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`] },
            { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
          );
        }).catch(() => {});
        vt.finished.finally(() => root.classList.remove('theme-transitioning'));
      } catch {
        root.classList.remove('theme-transitioning');
        applyTheme();
      }
    } else {
      applyTheme();
    }
  }

  applyTheme();

  if (media) {
    const onChange = () => { if (preference === 'system') applyTheme(); };
    if (typeof media.addEventListener === 'function') media.addEventListener('change', onChange);
    else if (typeof media.addListener === 'function') media.addListener(onChange);
  }

  window.addEventListener('storage', ev => {
    if (ev.key === STORAGE_KEY && VALID.has(ev.newValue)) {
      preference = ev.newValue;
      applyTheme();
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    applyTheme();
    const select = document.getElementById('theme-select');
    if (select) {
      select.value = preference;
      select.addEventListener('change', () => {
        if (!VALID.has(select.value)) {
          select.value = preference;
          return;
        }
        setPreferenceWithReveal(select.value, null, null);
      });
    }
    document.querySelectorAll('button[data-theme-option]').forEach(btn => {
      btn.addEventListener('click', ev => setPreferenceWithReveal(btn.dataset.themeOption, ev, btn));
    });
  });
})();
