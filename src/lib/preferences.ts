export type ColorSchemePref = 'system' | 'light' | 'dark';
export type TextScaleOption = 0.92 | 1 | 1.12;

const COLOR_SCHEME_KEY = 'sedes_color_scheme';
const TEXT_SCALE_KEY = 'sedes_text_scale';

export function readColorScheme(): ColorSchemePref {
  try {
    const val = localStorage.getItem(COLOR_SCHEME_KEY);
    if (val === 'light' || val === 'dark' || val === 'system') return val;
  } catch {
    // Almacenamiento bloqueado por el navegador; continuar con modo claro.
  }
  return 'light';
}

export function applyColorScheme(pref: ColorSchemePref, persist = true): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  const content = pref === 'system' ? 'light dark' : pref;
  if (meta) {
    meta.setAttribute('content', content);
  }
  if (persist) {
    try {
      if (pref === 'system') {
        localStorage.removeItem(COLOR_SCHEME_KEY);
      } else {
        localStorage.setItem(COLOR_SCHEME_KEY, pref);
      }
    } catch {
      // Ignorar si no se puede persistir en localStorage.
    }
  }
}

export function readTextScale(): TextScaleOption {
  try {
    const raw = Number(localStorage.getItem(TEXT_SCALE_KEY));
    if (raw === 0.92 || raw === 1 || raw === 1.12) return raw;
  } catch {
    // Sin acceso a localStorage.
  }
  return 1;
}

export function applyTextScale(scale: TextScaleOption, persist = true): void {
  document.documentElement.style.setProperty('--text-scale', String(scale));
  if (persist) {
    try {
      if (scale === 1) {
        localStorage.removeItem(TEXT_SCALE_KEY);
      } else {
        localStorage.setItem(TEXT_SCALE_KEY, String(scale));
      }
    } catch {
      // Ignorar error de almacenamiento.
    }
  }
}
