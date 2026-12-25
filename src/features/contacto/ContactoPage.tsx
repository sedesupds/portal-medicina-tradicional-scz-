import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  MUNICIPAL_CENTERS_TOTAL,
  NETWORK_FILTER_OPTIONS,
  SANTA_CRUZ_MUNICIPALITIES,
  getNetworkKind,
  matchesNetworkGroup,
  matchesNetworkQuery,
  normalizeText,
  type NetworkGroup,
} from '../../data/healthNetworks';
import { PUBLIC_ENV, isSupabaseConfigured } from '../../lib/env';
import { useLivePortalData } from '../../lib/realtimeCms';
import { getBoliviaOfficeStatus } from '../../lib/officeStatus';
import { HealthNetworksMap } from './HealthNetworksMap';

const INQUIRY_TOPICS = [
  'Trámite y requisitos RUMETRAB',
  'Entrega de informe mensual / Form. 101',
  'Apertura de herboristería o consultorio',
  'Problema con formulario o Editor PDF',
  'Consulta institucional general',
] as const;

const SENSITIVE_HINT_REGEX =
  /\b(historia\s+cl[ií]nica|diagn[oó]stico\s+m[eé]dico|vih|sida|c[aá]ncer|embarazo\s+de\s+riesgo|receta\s+m[eé]dica|c\.?i\.?\s*\d{5,10})\b/i;

interface SubmitResponse {
  ok?: boolean;
  inquiry_id?: string | null;
  db_saved?: boolean;
  email_sent?: boolean;
  email_status?: string;
  resend_message_id?: string | null;
  recipient?: string;
  email_error?: string | null;
  error?: string;
  message?: string;
}

export default function ContactoPage() {
  const { healthNetworks, siteSettings } = useLivePortalData();
  const [searchParams] = useSearchParams();
  const [group, setGroup] = useState<NetworkGroup>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(() => searchParams.get('red') || 'cent-1');

  // Formulario ciudadano (conectado a Edge Function submit-inquiry)
  const formLoadedAtRef = useRef<number>(0);
  useEffect(() => {
    formLoadedAtRef.current = Date.now();
  }, []);
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [municipality, setMunicipality] = useState('Santa Cruz de la Sierra');
  const [subject, setSubject] = useState<string>(INQUIRY_TOPICS[0]);
  const [message, setMessage] = useState('');
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitResult, setSubmitResult] = useState<SubmitResponse | null>(null);

  const filteredNetworks = useMemo(
    () =>
      healthNetworks.filter(
        (n) => matchesNetworkGroup(n, group) && matchesNetworkQuery(n, query),
      ),
    [healthNetworks, group, query],
  );

  const activeNetwork = useMemo(() => {
    const inFiltered = filteredNetworks.find((n) => n.id === selectedId);
    if (inFiltered) return inFiltered;
    return filteredNetworks[0] ?? healthNetworks[0];
  }, [filteredNetworks, healthNetworks, selectedId]);

  const matchingAffiliatedCount = useMemo(() => {
    const q = normalizeText(query);
    if (!q) return activeNetwork.affiliated_centers.length;
    return activeNetwork.affiliated_centers.filter((c) =>
      normalizeText(`${c.name} ${c.address} ${c.phone}`).includes(q),
    ).length;
  }, [activeNetwork, query]);

  const hasSensitiveHint = SENSITIVE_HINT_REGEX.test(message);

  const handleInquirySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitResult(null);

    const name = senderName.trim();
    const email = senderEmail.trim().toLowerCase();
    const muni = municipality.trim() || 'Santa Cruz de la Sierra';
    const topic = subject.trim() || 'Consulta institucional general';
    const body = message.trim();

    if (name.length < 2 || name.length > 140) {
      setSubmitError('Indica tu nombre completo (entre 2 y 140 caracteres).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setSubmitError('Ingresa un correo electrónico válido para poder responderte.');
      return;
    }
    if (body.length < 10 || body.length > 2500) {
      setSubmitError('Describe tu consulta en entre 10 y 2500 caracteres.');
      return;
    }
    if (!privacyConsent) {
      setSubmitError(
        'Debes confirmar la cláusula de privacidad y que no incluyes datos clínicos ni C.I.',
      );
      return;
    }
    if (hasSensitiveHint) {
      setSubmitError(
        'Por seguridad y privacidad, retira diagnósticos médicos, historias clínicas o números de C.I. antes de enviar.',
      );
      return;
    }
    if (!isSupabaseConfigured || !PUBLIC_ENV.supabaseUrl || !PUBLIC_ENV.supabaseAnonKey) {
      setSubmitError(
        'El servicio de consultas no está configurado en este entorno local. Escríbenos a ' +
          siteSettings.contactEmail +
          '.',
      );
      return;
    }

    const elapsedMs = Math.max(0, Date.now() - formLoadedAtRef.current);
    setSubmitting(true);
    try {
      const endpoint = `${PUBLIC_ENV.supabaseUrl.replace(/\/$/, '')}/functions/v1/submit-inquiry`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          apikey: PUBLIC_ENV.supabaseAnonKey,
          authorization: `Bearer ${PUBLIC_ENV.supabaseAnonKey}`,
        },
        body: JSON.stringify({
          sender_name: name,
          sender_email: email,
          municipality: muni,
          subject: topic,
          message: body,
          privacy_consent: true,
          website_honeypot: honeypot,
          elapsed_ms: elapsedMs,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as SubmitResponse;
      if (!res.ok || data.ok === false) {
        throw new Error(
          data.error || data.message || `No se pudo registrar la consulta (HTTP ${res.status}).`,
        );
      }

      setSubmitResult(data);
      setMessage('');
      setPrivacyConsent(false);
      formLoadedAtRef.current = Date.now();
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al enviar tu consulta. Intenta nuevamente.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const normalizedQ = normalizeText(query);
  const officeStatus = useMemo(() => getBoliviaOfficeStatus(), []);

  return (
    <div className="container section-block contact-page">
      {/* 1. CABECERA EDITORIAL */}
      <header className="contact-hero">
        <span className="eyebrow">Atención Ciudadana · SEDES Santa Cruz</span>
        <h1 className="editorial-title">
          Consultas, ubicación y <em>redes de salud</em>
        </h1>
        <p className="section-lead">
          Ubica la sede central del Área de Medicina Tradicional, busca tu centro de salud dentro de
          las {MUNICIPAL_CENTERS_TOTAL} unidades municipales de primer nivel o envía una consulta
          administrativa directamente al equipo del SEDES Santa Cruz.
        </p>

        <div className="contact-facts-grid" aria-label="Datos rápidos de contacto institucional">
          <div className="contact-fact-card">
            <Clock size={18} aria-hidden="true" />
            <div>
              <span>Horario de oficina</span>
              <strong>{siteSettings.hours}</strong>
              <span
                className={`office-status-pill${officeStatus.isOpen ? ' is-open' : ''}`}
                title={officeStatus.detail}
                style={{ marginTop: 4 }}
              >
                <span className="office-status-dot" aria-hidden="true" />
                <span>{officeStatus.label}</span>
              </span>
            </div>
          </div>
          <div className="contact-fact-card">
            <Phone size={18} aria-hidden="true" />
            <div>
              <span>Teléfono / Emergencias</span>
              <strong>(591-3) 33636606 · Línea 168</strong>
            </div>
          </div>
          <div className="contact-fact-card">
            <Mail size={18} aria-hidden="true" />
            <div>
              <span>Correo institucional</span>
              <strong>
                <a href={`mailto:${siteSettings.contactEmail}`}>{siteSettings.contactEmail}</a>
              </strong>
            </div>
          </div>
          <div className="contact-fact-card">
            <MapPin size={18} aria-hidden="true" />
            <div>
              <span>Sede central</span>
              <strong>Av. Omar Chávez Ortiz Esq. Pozo</strong>
            </div>
          </div>
        </div>
      </header>

      {/* 2. MAPA INTERACTIVO + DETALLE DE LA RED ACTIVA */}
      <section className="contact-map-layout" aria-label="Mapa y detalle de red seleccionada">
        <HealthNetworksMap
          networks={filteredNetworks.length > 0 ? filteredNetworks : healthNetworks}
          selectedId={activeNetwork.id}
          onSelect={(id) => setSelectedId(id)}
        />

        <aside className="surface-card contact-detail-panel" aria-live="polite">
          <div className="contact-detail-head">
            <span className="plate-tag" data-kind={getNetworkKind(activeNetwork)}>
              {getNetworkKind(activeNetwork) === 'central'
                ? 'Sede institucional'
                : getNetworkKind(activeNetwork) === 'urban'
                  ? `Red urbana · ${activeNetwork.affiliated_centers.length} centros`
                  : 'Red provincial'}
            </span>
            <h2>{activeNetwork.name}</h2>
            <p className="contact-detail-sub">{activeNetwork.district}</p>
          </div>

          <dl className="contact-meta-list">
            <div>
              <dt>Municipio</dt>
              <dd>{activeNetwork.municipality}</dd>
            </div>
            <div>
              <dt>Dirección / cobertura</dt>
              <dd>{activeNetwork.address}</dd>
            </div>
            <div>
              <dt>Teléfono</dt>
              <dd>{activeNetwork.phone}</dd>
            </div>
            <div>
              <dt>Horario</dt>
              <dd>{activeNetwork.hours}</dd>
            </div>
            <div>
              <dt>Coordenadas GPS</dt>
              <dd className="mono-label">
                {activeNetwork.latitude.toFixed(4)}, {activeNetwork.longitude.toFixed(4)}
              </dd>
            </div>
          </dl>

          <div className="status-banner" data-tone="info">
            <Building2 size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              <strong>Entrega de informes mensuales:</strong> {activeNetwork.report_center}
            </span>
          </div>

          <div className="contact-detail-actions">
            <a
              href={activeNetwork.map_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
            >
              <span>Cómo llegar (Google Maps)</span>
              <ExternalLink size={15} aria-hidden="true" />
            </a>
          </div>

          <div className="contact-affiliated-box">
            <div className="contact-affiliated-head">
              <h3>
                Establecimientos incluidos ({matchingAffiliatedCount}/
                {activeNetwork.affiliated_centers.length})
              </h3>
            </div>
            <ul className="contact-affiliated-list">
              {activeNetwork.affiliated_centers.map((center) => {
                const isMatch =
                  Boolean(normalizedQ) &&
                  normalizeText(`${center.name} ${center.address} ${center.phone}`).includes(
                    normalizedQ,
                  );
                return (
                  <li key={`${activeNetwork.id}-${center.name}`} className={isMatch ? 'is-match' : undefined}>
                    <div className="contact-center-row">
                      <div>
                        <strong>{center.name}</strong>
                        <span>{center.address}</span>
                        <small>{center.phone}</small>
                      </div>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${center.name} ${center.address} ${activeNetwork.municipality} Santa Cruz Bolivia`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="contact-center-route"
                        aria-label={`Cómo llegar a ${center.name}`}
                      >
                        <span>Ir</span>
                        <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="contact-source-note">Fuente: {activeNetwork.source_reference}</p>
          </div>
        </aside>
      </section>

      {/* 3. DIRECTORIO BUSCABLE DE REDES Y 65 CENTROS */}
      <section className="contact-directory" aria-labelledby="directorio-title">
        <div className="editorial-head">
          <div>
            <span className="eyebrow">Directorio Oficial</span>
            <h2 id="directorio-title" className="editorial-title">
              Redes y <em>{MUNICIPAL_CENTERS_TOTAL} centros</em> de primer nivel
            </h2>
          </div>
          <p className="contact-count-label">
            Mostrando <strong>{filteredNetworks.length}</strong> de {healthNetworks.length} redes
          </p>
        </div>

        <div className="contact-filter-bar">
          <div className="contact-search-wrap">
            <Search size={17} aria-hidden="true" className="contact-search-icon" />
            <label htmlFor="network-search" className="sr-only">
              Buscar barrio, UV, distrito, centro de salud o municipio
            </label>
            <input
              id="network-search"
              type="search"
              className="input contact-search-input"
              placeholder="Ej.: Plan 3000, Lazareto, UV 30, DM 8, Camiri, Samaipata…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="chip-row" role="group" aria-label="Filtrar por red de salud">
            {NETWORK_FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`filter-chip${group === opt.id ? ' is-active' : ''}`}
                aria-pressed={group === opt.id}
                onClick={() => setGroup(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {filteredNetworks.length === 0 ? (
          <div className="surface-card" style={{ textAlign: 'center', padding: '2rem' }}>
            <p style={{ color: 'var(--ink-secondary)' }}>
              No encontramos redes ni centros que coincidan con «{query}». Prueba con otro barrio,
              número de distrito o municipio.
            </p>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ marginTop: '0.8rem' }}
              onClick={() => {
                setQuery('');
                setGroup('all');
              }}
            >
              Mostrar todas las redes
            </button>
          </div>
        ) : (
          <div className="contact-networks-grid">
            {filteredNetworks.map((net) => {
              const isSelected = net.id === activeNetwork.id;
              return (
                <button
                  key={net.id}
                  type="button"
                  className={`network-card${isSelected ? ' is-selected' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSelectedId(net.id);
                    document
                      .querySelector('.contact-map-layout')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                  }}
                >
                  <div className="network-card-top">
                    <span className="plate-tag">
                      {getNetworkKind(net) === 'central'
                        ? 'Institucional'
                        : getNetworkKind(net) === 'urban'
                          ? `${net.affiliated_centers.length} centros`
                          : 'Provincial'}
                    </span>
                    <span className="mono-label">{net.municipality.split('/')[0].trim()}</span>
                  </div>
                  <h3>{net.health_network}</h3>
                  <p>{net.district}</p>
                </button>
              );
            })}
          </div>
        )}

        <p className="contact-legal-reminder">
          <ShieldCheck size={15} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            La cercanía geográfica sirve para ubicar el establecimiento más próximo ante una
            referencia urgente (Art. 9 inc. 10, Ley N.º 459). Para entrega de informes mensuales y
            Formulario 101 rige la Red de Salud asignada por el SEDES Santa Cruz.
          </span>
        </p>
      </section>

      {/* 4. FORMULARIO REAL CONECTADO A SUPABASE EDGE FUNCTION */}
      <section className="contact-form-section" aria-labelledby="consulta-form-title">
        <div className="contact-form-intro">
          <span className="eyebrow">Canal Oficial Digital</span>
          <h2 id="consulta-form-title" className="editorial-title">
            Envía tu <em>consulta</em> administrativa
          </h2>
          <p className="section-lead">
            Tu mensaje se registra de forma segura en la base de datos institucional y se notifica
            al correo oficial <strong>{siteSettings.contactEmail}</strong>. Te responderemos al correo
            que indiques.
          </p>
          <div className="surface-card contact-privacy-box">
            <strong>Protección de datos y privacidad</strong>
            <ul>
              <li>No incluyas historias clínicas ni diagnósticos confidenciales de pacientes.</li>
              <li>No envíes números de Cédula de Identidad ni fotografías de documentos aquí.</li>
              <li>Este canal es solo para orientación sobre trámites, normativa y uso del portal.</li>
            </ul>
          </div>
        </div>

        <form className="surface-card contact-form" onSubmit={handleInquirySubmit} noValidate>
          {/* Campo trampa invisible antispam */}
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="inq-website">Sitio web (dejar en blanco)</label>
            <input
              id="inq-website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          <div className="contact-form-row">
            <div className="field">
              <label htmlFor="inq-name">Nombre completo *</label>
              <input
                id="inq-name"
                type="text"
                className="input"
                autoComplete="name"
                maxLength={140}
                required
                placeholder="Ej.: María Fernández"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="inq-email">Correo electrónico *</label>
              <input
                id="inq-email"
                type="email"
                className="input"
                autoComplete="email"
                maxLength={254}
                required
                placeholder="nombre@correo.com"
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="contact-form-row">
            <div className="field">
              <label htmlFor="inq-muni">Municipio / Red</label>
              <input
                id="inq-muni"
                type="text"
                list="scz-municipios-list"
                className="input"
                maxLength={120}
                value={municipality}
                onChange={(e) => setMunicipality(e.target.value)}
              />
              <datalist id="scz-municipios-list">
                {SANTA_CRUZ_MUNICIPALITIES.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </div>

            <div className="field">
              <label htmlFor="inq-subject">Asunto *</label>
              <select
                id="inq-subject"
                className="input"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              >
                {INQUIRY_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
              <label htmlFor="inq-message">Mensaje *</label>
              <span className="mono-label" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                {message.length}/2500
              </span>
            </div>
            <textarea
              id="inq-message"
              className="input"
              rows={5}
              maxLength={2500}
              required
              placeholder="Cuéntanos tu consulta administrativa (mínimo 10 caracteres, sin datos clínicos ni C.I.)…"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>

          {hasSensitiveHint && (
            <div className="status-banner" data-tone="warning" role="alert">
              <AlertCircle size={17} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                Detectamos posibles datos clínicos o un número de C.I. en tu texto. Por favor
                retíralos antes de enviar.
              </span>
            </div>
          )}

          <label className="contact-consent">
            <input
              type="checkbox"
              checked={privacyConsent}
              onChange={(e) => setPrivacyConsent(e.target.checked)}
            />
            <span>
              Confirmo que esta consulta es administrativa, que no incluyo historias clínicas ni
              números de C.I., y acepto que el SEDES Santa Cruz utilice mi correo solo para
              responderme.
            </span>
          </label>

          {submitError && (
            <div className="status-banner" data-tone="danger" role="alert">
              <AlertCircle size={17} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{submitError}</span>
            </div>
          )}

          {submitResult && (
            <div
              className="status-banner"
              data-tone={submitResult.email_sent ? 'success' : 'warning'}
              role="status"
            >
              <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>
                  {submitResult.email_sent
                    ? 'Consulta registrada y enviada al correo institucional'
                    : 'Consulta registrada en la base de datos institucional'}
                </strong>
                <p style={{ fontSize: 'var(--text-xs)', marginTop: '0.2rem' }}>
                  {submitResult.message}
                  {submitResult.inquiry_id ? ` · Folio: ${submitResult.inquiry_id}` : ''}
                </p>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Send size={15} aria-hidden="true" />
              <span>{submitting ? 'Enviando consulta…' : 'Enviar consulta segura'}</span>
            </button>
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
              También atendemos por correo en {siteSettings.contactEmail}
            </span>
          </div>
        </form>
      </section>
    </div>
  );
}
