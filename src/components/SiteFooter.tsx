import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Camera, Clock, Lock, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { PRIMARY_NAV_ITEMS, SITE_INFO, VERIFIABLE_SOURCES } from '../lib/siteConfig';
import { getBoliviaOfficeStatus } from '../lib/officeStatus';
import { useLivePortalData } from '../lib/realtimeCms';
import { REAL_PHOTO_CREDITS } from '../data/imageCredits';

interface SiteFooterProps {
  onOpenPrivacy: () => void;
}

function splitLastWord(text: string): { head: string; tail: string } {
  const parts = text.trim().split(/\s+/);
  if (parts.length <= 1) return { head: '', tail: text };
  const tail = parts.pop() ?? '';
  return { head: parts.join(' '), tail };
}

export function SiteFooter({ onOpenPrivacy }: SiteFooterProps) {
  const { siteSettings } = useLivePortalData();
  const officeStatus = useMemo(() => getBoliviaOfficeStatus(), []);
  const [showCredits, setShowCredits] = useState(false);

  return (
    <footer className="site-footer">
      <div className="container">
        {/* Cabecera editorial del pie: tipografía pura, sin logos */}
        <div className="footer-masthead">
          <div className="footer-masthead-copy">
            <span className="footer-eyebrow">Servicio público gratuito · SEDES Santa Cruz, Bolivia</span>
            <p className="footer-wordmark">
              Área de Medicina Tradicional <em>SEDES Santa Cruz</em>
            </p>
          </div>
          <Link to="/contacto" className="footer-cta-pill">
            <span>Enviar consulta</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        {/* Cuadrícula equilibrada de 4 columnas */}
        <div className="footer-grid">
          <div className="footer-col">
            <h2 className="footer-heading">Institución</h2>
            <p className="footer-copy">{SITE_INFO.parentInstitution}</p>
            <p className="footer-copy">{SITE_INFO.ministryNote}</p>
          </div>

          <div className="footer-col">
            <h2 className="footer-heading">Explorar portal</h2>
            <ul className="footer-list">
              {PRIMARY_NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <Link to={item.to}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h2 className="footer-heading">Fuentes oficiales</h2>
            <ul className="footer-list">
              {VERIFIABLE_SOURCES.map((src) => {
                const { head, tail } = splitLastWord(src.label);
                return (
                  <li key={src.href}>
                    <a href={src.href} target="_blank" rel="noopener noreferrer">
                      {head ? `${head} ` : ''}
                      <span className="footer-nowrap">
                        {tail}
                        <ArrowUpRight size={13} aria-hidden="true" className="footer-ext-icon" />
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="footer-col">
            <h2 className="footer-heading">Atención</h2>
            <ul className="footer-list footer-contact-list">
              <li>
                <span
                  className={`office-status-pill${officeStatus.isOpen ? ' is-open' : ''}`}
                  title={officeStatus.detail}
                >
                  <span className="office-status-dot" aria-hidden="true" />
                  <span>{officeStatus.label}</span>
                </span>
              </li>
              <li>
                <Clock size={14} aria-hidden="true" />
                <span>{siteSettings.hours}</span>
              </li>
              <li>
                <Phone size={14} aria-hidden="true" />
                <span>{siteSettings.contactPhone || '(591-3) 33636606 · Línea 168'}</span>
              </li>
              <li>
                <MapPin size={14} aria-hidden="true" />
                <a
                  href={siteSettings.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-nowrap"
                >
                  Cómo llegar
                  <ArrowUpRight size={13} aria-hidden="true" className="footer-ext-icon" />
                </a>
              </li>
              <li>
                <Mail size={14} aria-hidden="true" />
                <Link to="/contacto">{siteSettings.contactEmail}</Link>
              </li>
            </ul>
          </div>
        </div>

        {showCredits && (
          <div className="footer-credits-drawer" aria-label="Créditos fotográficos Creative Commons">
            <p className="footer-credits-title">Fotografías reales de flora, patrimonio y pueblos de Santa Cruz (Wikimedia Commons)</p>
            <ul className="footer-credits-list">
              {REAL_PHOTO_CREDITS.map((c) => (
                <li key={c.assetPath}>
                  <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer">
                    {c.label}
                  </a>{' '}
                  — {c.author} ({c.license})
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Colofón legal + créditos + privacidad + acceso privado aislado */}
        <div className="footer-bottom">
          <span>
            CPE Art. 42 · Ley N.º 459 · D.S. N.º 2436 · Orientación y formularios 100 % gratuitos
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem' }}>
            <button
              type="button"
              className="admin-footer-link"
              aria-expanded={showCredits}
              onClick={() => setShowCredits((v) => !v)}
            >
              <Camera size={13} aria-hidden="true" />
              <span>Créditos fotográficos</span>
            </button>
            <button type="button" className="admin-footer-link" onClick={onOpenPrivacy}>
              <ShieldCheck size={13} aria-hidden="true" />
              <span>Privacidad y datos</span>
            </button>
            <Link to="/admin" className="admin-footer-link">
              <Lock size={13} aria-hidden="true" />
              <span>Acceso institucional</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
