import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Monitor, Moon, QrCode, SlidersHorizontal, Sun, Type } from 'lucide-react';
import { PRIMARY_NAV_ITEMS, SITE_INFO } from '../lib/siteConfig';
import {
  applyColorScheme,
  applyTextScale,
  readColorScheme,
  readTextScale,
  type ColorSchemePref,
  type TextScaleOption,
} from '../lib/preferences';

interface SiteHeaderProps {
  onOpenQr: () => void;
}

export function SiteHeader({ onOpenQr }: SiteHeaderProps) {
  const { pathname } = useLocation();
  const headerRef = useRef<HTMLElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const prefsRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const prefsId = useId();

  const [scheme, setScheme] = useState<ColorSchemePref>(() => readColorScheme());
  const [textScale, setTextScale] = useState<TextScaleOption>(() => readTextScale());

  // Aplicar preferencias guardadas y escuchar cambios desde otras pestañas
  useEffect(() => {
    applyColorScheme(readColorScheme(), false);
    applyTextScale(readTextScale(), false);

    const onStorage = (ev: StorageEvent) => {
      if (ev.key === 'sedes_color_scheme') {
        const next = readColorScheme();
        setScheme(next);
        applyColorScheme(next, false);
      } else if (ev.key === 'sedes_text_scale') {
        const nextScale = readTextScale();
        setTextScale(nextScale);
        applyTextScale(nextScale, false);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Medir dinámicamente si los enlaces caben en una fila (sin breakpoint rígido)
  useEffect(() => {
    const header = headerRef.current;
    const inner = innerRef.current;
    const menu = menuRef.current;
    if (!header || !inner || !menu) return;

    let lastHeaderWidth = 0;

    const updateLayout = (forceMeasure = false) => {
      const currentWidth = header.clientWidth;
      const isCurrentlyWide = header.classList.contains('is-wide');
      if (!forceMeasure && !isCurrentlyWide && currentWidth <= lastHeaderWidth) {
        return;
      }
      lastHeaderWidth = currentWidth;

      const wasOpen = (() => {
        try {
          return menu.matches(':popover-open');
        } catch {
          return false;
        }
      })();

      header.classList.add('is-measuring');
      header.classList.add('is-wide');
      const fitsInline = inner.scrollWidth <= inner.clientWidth + 1;

      if (fitsInline) {
        menu.removeAttribute('popover');
      } else {
        header.classList.remove('is-wide');
        menu.setAttribute('popover', 'auto');
        if (wasOpen && typeof menu.showPopover === 'function') {
          try {
            menu.showPopover();
          } catch {
            // Navegador sin popover nativo o ya abierto
          }
        }
      }

      requestAnimationFrame(() => {
        header.classList.remove('is-measuring');
      });
    };

    updateLayout(true);
    const observer = new ResizeObserver(() => updateLayout(false));
    observer.observe(header);
    observer.observe(menu);

    document.fonts?.ready?.then(() => updateLayout(true));

    return () => observer.disconnect();
  }, []);

  // Fallback de ocultamiento al bajar para navegadores sin container scroll-state
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    if (typeof CSS !== 'undefined' && CSS.supports?.('container-type', 'scroll-state')) {
      return;
    }

    let lastY = window.scrollY;
    const onScroll = () => {
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const y = Math.max(0, Math.min(window.scrollY, maxScroll));
      if (y === lastY) return;
      header.classList.toggle('is-hidden', y > lastY && y > header.offsetHeight + 16);
      lastY = y;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const closeMenuIfPopover = () => {
    const menu = menuRef.current;
    if (menu && menu.hasAttribute('popover') && typeof menu.hidePopover === 'function') {
      try {
        menu.hidePopover();
      } catch {
        // Ignorar si ya estaba cerrado
      }
    }
  };

  const handleSchemeChange = (next: ColorSchemePref) => {
    setScheme(next);
    applyColorScheme(next, true);
  };

  const handleScaleChange = (next: TextScaleOption) => {
    setTextScale(next);
    applyTextScale(next, true);
  };

  const handleOpenQrFromPrefs = () => {
    const prefs = prefsRef.current;
    if (prefs && typeof prefs.hidePopover === 'function') {
      try {
        prefs.hidePopover();
      } catch {
        // Ignorar si ya estaba cerrado
      }
    }
    onOpenQr();
  };

  return (
    <header ref={headerRef} className="site-header">
      <div ref={innerRef} className="container header-inner">
        <Link to="/" className="brand-lockup" aria-label={SITE_INFO.fullName}>
          <span className="brand-mark-bar" aria-hidden="true" />
          <span className="brand-text">
            <span className="brand-title">{SITE_INFO.shortTitle}</span>
            <span className="brand-subtitle">{SITE_INFO.subtitle}</span>
          </span>
        </Link>

        <nav className="site-nav" aria-label="Navegación principal">
          <button
            type="button"
            className="icon-btn menu-button"
            {...({ popovertarget: menuId, popovertargetaction: 'toggle' } as Record<string, string>)}
            aria-controls={menuId}
            aria-label="Abrir menú de navegación"
          >
            <Menu size={18} aria-hidden="true" />
            <span className="menu-label">Menú</span>
          </button>

          <ul
            ref={menuRef}
            id={menuId}
            className="site-menu"
            {...({ popover: 'auto' } as Record<string, string>)}
          >
            {PRIMARY_NAV_ITEMS.map((item) => {
              const isCurrent =
                item.to === '/' ? pathname === '/' : pathname.startsWith(item.to);
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    aria-current={isCurrent ? 'page' : undefined}
                    onClick={closeMenuIfPopover}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="icon-btn prefs-trigger"
            {...({ popovertarget: prefsId, popovertargetaction: 'toggle' } as Record<string, string>)}
            aria-controls={prefsId}
            aria-label="Abrir preferencias de lectura, tema y código QR"
            title="Preferencias y accesibilidad"
          >
            <SlidersHorizontal size={18} aria-hidden="true" />
          </button>

          <div
            ref={prefsRef}
            id={prefsId}
            className="prefs-popover"
            {...({ popover: 'auto' } as Record<string, string>)}
            role="region"
            aria-label="Preferencias de visualización"
          >
            <div className="prefs-section">
              <span className="prefs-label">Tema visual</span>
              <div className="segmented-group" role="group" aria-label="Seleccionar tema">
                <button
                  type="button"
                  className="segmented-btn"
                  aria-pressed={scheme === 'light'}
                  onClick={() => handleSchemeChange('light')}
                >
                  <Sun size={14} aria-hidden="true" />
                  <span>Claro</span>
                </button>
                <button
                  type="button"
                  className="segmented-btn"
                  aria-pressed={scheme === 'system'}
                  onClick={() => handleSchemeChange('system')}
                >
                  <Monitor size={14} aria-hidden="true" />
                  <span>Auto</span>
                </button>
                <button
                  type="button"
                  className="segmented-btn"
                  aria-pressed={scheme === 'dark'}
                  onClick={() => handleSchemeChange('dark')}
                >
                  <Moon size={14} aria-hidden="true" />
                  <span>Oscuro</span>
                </button>
              </div>
            </div>

            <div className="prefs-section">
              <span className="prefs-label">
                <Type size={12} aria-hidden="true" style={{ display: 'inline', marginRight: 4 }} />
                Tamaño de texto
              </span>
              <div className="font-scale-row" role="group" aria-label="Ajustar tamaño de letra">
                <button
                  type="button"
                  className="segmented-btn"
                  style={{ border: '1px solid var(--border-subtle)' }}
                  aria-pressed={textScale === 0.92}
                  onClick={() => handleScaleChange(0.92)}
                >
                  A-
                </button>
                <button
                  type="button"
                  className="segmented-btn"
                  style={{ border: '1px solid var(--border-subtle)' }}
                  aria-pressed={textScale === 1}
                  onClick={() => handleScaleChange(1)}
                >
                  Normal
                </button>
                <button
                  type="button"
                  className="segmented-btn"
                  style={{ border: '1px solid var(--border-subtle)' }}
                  aria-pressed={textScale === 1.12}
                  onClick={() => handleScaleChange(1.12)}
                >
                  A+
                </button>
              </div>
            </div>

            <button type="button" className="btn btn-secondary" onClick={handleOpenQrFromPrefs}>
              <QrCode size={16} aria-hidden="true" />
              <span>Código QR del portal</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
