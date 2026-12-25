import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  CheckSquare,
  Download,
  Eye,
  FilePenLine,
  Printer,
  ShieldCheck,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import {
  REQUIREMENT_FAMILIES,
  SUPABASE_REQUIREMENTS_SNAPSHOT,
  classifyRequirementFamily,
  cleanReqTitle,
  extractReqCode,
  type OfficialRequirementDoc,
  type RequirementFamily,
} from '../../data/officialRequirements';
import { getSupabaseClient } from '../../lib/supabase';
import { subscribeRealtimeTable } from '../../lib/realtimeCms';
import { LOCAL_OFFICIAL_FORMS } from '../pdf/types';

interface RawSupabaseDoc {
  id: string;
  title: string;
  category: string;
  public_url: string | null;
  file_size: number;
  form_template_code: string | null;
  is_editable_form: boolean;
}

const CHECKLIST_ITEMS = [
  'Fotocopia de Cédula de Identidad vigente (anverso y reverso).',
  'Formulario oficial de Registro RUMETRAB llenado con tinta azul o desde el Editor PDF.',
  'Fotografías tamaño carnet fondo rojo o azul (según tu guía de especialidad).',
  'Aval o respaldo de organización, comunidad, autoridad indígena originaria o comité local.',
  'Experiencia verificable y reseña de saberes, plantas o prácticas ejercidas.',
  'Documentación adicional indicada en la guía PDF oficial de tu especialidad (03 → 14).',
];

function formatMb(bytes: number): string {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function RumetrabPage() {
  const [checked, setChecked] = useState<Record<number, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('sedes_rumetrab_check_v3') || '{}');
    } catch {
      return {};
    }
  });
  const [requisitos, setRequisitos] = useState<OfficialRequirementDoc[]>(
    SUPABASE_REQUIREMENTS_SNAPSHOT,
  );
  const [familyFilter, setFamilyFilter] = useState<'todas' | RequirementFamily>('todas');
  const [selectedId, setSelectedId] = useState<string>(SUPABASE_REQUIREMENTS_SNAPSHOT[7].id); // 10 Partera o Partero
  const [previewDoc, setPreviewDoc] = useState<OfficialRequirementDoc | null>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const previewTitleId = useId();

  useEffect(() => {
    try {
      localStorage.setItem('sedes_rumetrab_check_v3', JSON.stringify(checked));
    } catch {
      // Sin almacenamiento disponible
    }
  }, [checked]);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (previewDoc && !d.open) d.showModal();
    else if (!previewDoc && d.open) d.close();
  }, [previewDoc]);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    let active = true;
    const loadReqs = () => {
      supabase
        .from('documents')
        .select('id,title,category,public_url,file_size,form_template_code,is_editable_form')
        .eq('status', 'published')
        .eq('category', 'REQUISITOS')
        .order('title', { ascending: true })
        .then(({ data }) => {
          if (!active || !data || data.length === 0) return;
          const mapped: OfficialRequirementDoc[] = (data as RawSupabaseDoc[])
            .filter((d) => Boolean(d.public_url))
            .map((d, idx) => {
              const cls = classifyRequirementFamily(d.title);
              return {
                id: d.id,
                code: extractReqCode(d.title, idx),
                title: d.title,
                shortTitle: cleanReqTitle(d.title),
                family: cls.family,
                familyLabel: cls.familyLabel,
                category: d.category,
                public_url: d.public_url as string,
                file_size: d.file_size,
                form_template_code: d.form_template_code,
                is_editable_form: d.is_editable_form,
              };
            });
          if (mapped.length > 0) setRequisitos(mapped);
        });
    };
    loadReqs();
    const unsub = subscribeRealtimeTable('documents', loadReqs);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const visibleReqs = useMemo(
    () =>
      familyFilter === 'todas'
        ? requisitos
        : requisitos.filter((r) => r.family === familyFilter),
    [requisitos, familyFilter],
  );

  const spotlight = useMemo(
    () =>
      visibleReqs.find((r) => r.id === selectedId) ??
      visibleReqs[0] ??
      requisitos[0],
    [visibleReqs, requisitos, selectedId],
  );

  const doneCount = Object.values(checked).filter(Boolean).length;
  const pct = Math.round((doneCount / CHECKLIST_ITEMS.length) * 100);
  const allReady = doneCount === CHECKLIST_ITEMS.length;

  return (
    <div className="ed17-page">
      {/* 1. Hero a sangre con fotografía real de oficio cruceño */}
      <section className="ed17-hero" aria-labelledby="rum-hero-title">
        <img
          src="/assets/images/cultura/chiquitano-tejido-real.webp"
          alt=""
          width={1400}
          height={800}
          className="ed17-hero-bg"
          loading="eager"
          decoding="async"
        />
        <div className="ed17-hero-scrim" aria-hidden="true" />
        <div className="container ed17-hero-inner">
          <div className="ed17-hero-copy">
            <span className="ed17-eyebrow">
              <Sparkles size={13} aria-hidden="true" />
              Trámite oficial gratuito · Ley N.º 459 y D.S. N.º 2436
            </span>
            <h1 id="rum-hero-title" className="ed17-title">
              Tu registro <em>RUMETRAB</em>,
              <br />
              paso a paso.
            </h1>
            <p className="ed17-lead">
              Accede directamente a las 12 guías oficiales de tu repositorio institucional (del 03
              Amawt&apos;a al 14 Registro en el Libro del SEDES), previsualízalas sin salir de la
              página y prepara tu carpeta gratis.
            </p>
          </div>

          <div className="ed17-hero-metrics" aria-label="Resumen RUMETRAB">
            <div className="ed17-metric-pill">
              <strong>{requisitos.length}</strong>
              <span>Guías oficiales</span>
            </div>
            <div className="ed17-metric-pill">
              <strong>{LOCAL_OFFICIAL_FORMS.length}</strong>
              <span>Formularios PDF</span>
            </div>
            <div className="ed17-metric-pill">
              <strong>0 Bs.</strong>
              <span>Sin cobros</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Barra flotante de 3 pasos */}
      <div className="container">
        <nav className="ed17-journey-rail" aria-label="Ruta del trámite RUMETRAB">
          <a href="#rum-especialidades" className="ed17-step-card">
            <span className="ed17-step-num">01</span>
            <div>
              <strong>Elige tu especialidad</strong>
              <span>Abre la guía exacta (03 → 14) según tu saber y categoría.</span>
            </div>
          </a>
          <a href="#rum-checklist" className="ed17-step-card">
            <span className="ed17-step-num">02</span>
            <div>
              <strong>Marca tu carpeta</strong>
              <span>Revisa los 6 requisitos clave e imprime tu lista de control.</span>
            </div>
          </a>
          <Link to="/editor-pdf?form=PDF-USR-72679-DF8" className="ed17-step-card">
            <span className="ed17-step-num">03</span>
            <div>
              <strong>Llena y descarga el PDF</strong>
              <span>Completa el formulario RUMETRAB con foto y firma en tinta azul.</span>
            </div>
          </Link>
        </nav>
      </div>

      {/* 3. Estudio interactivo de las 12 Guías Reales de Supabase */}
      <section id="rum-especialidades" className="ed17-band" aria-labelledby="rum-spec-title">
        <div className="container">
          <div className="v10-split-head is-align-end">
            <div>
              <span className="v10-kicker">Guías oficiales del repositorio · 03 → 14</span>
              <h2 id="rum-spec-title" className="v10-serif-h2">
                Elige tu <em>especialidad</em>
              </h2>
            </div>
            <span className="herb-count">
              Mostrando <strong>{visibleReqs.length}</strong> de {requisitos.length} guías reales
            </span>
          </div>

          <div className="herb-cat-pills" role="group" aria-label="Filtrar especialidades" style={{ paddingInline: 0 }}>
            {REQUIREMENT_FAMILIES.map((fam) => {
              const active = familyFilter === fam.id;
              return (
                <button
                  key={fam.id}
                  type="button"
                  className={`herb-cat-pill${active ? ' is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => setFamilyFilter(fam.id)}
                >
                  {fam.label}
                </button>
              );
            })}
          </div>

          {/* Spotlight destacado de la guía seleccionada */}
          {spotlight && (
            <div className="ed17-spec-spotlight" aria-live="polite">
              <div className="ed17-spot-main">
                <div className="ed17-spot-top">
                  <span className="ed17-spot-code">GUÍA OFICIAL {spotlight.code}</span>
                  <span className="doc-size-badge" data-heavy={spotlight.file_size > 3_500_000}>
                    {spotlight.familyLabel} · {formatMb(spotlight.file_size)}
                  </span>
                </div>
                <h3>{spotlight.shortTitle}</h3>
                <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: 'var(--text-sm)' }}>
                  Documento oficial vigente: <strong>{spotlight.title}</strong>. Puedes leer los
                  requisitos directamente aquí antes de descargar o pasar al Editor PDF.
                </p>
                <div className="ed17-spot-actions">
                  <button
                    type="button"
                    className="v10-btn-emerald"
                    onClick={() => setPreviewDoc(spotlight)}
                  >
                    <Eye size={16} aria-hidden="true" />
                    <span>Ver requisitos aquí</span>
                  </button>
                  <a
                    href={spotlight.public_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="v10-btn-porcelain"
                  >
                    <Download size={15} aria-hidden="true" />
                    <span>Descargar PDF ({formatMb(spotlight.file_size)})</span>
                  </a>
                </div>
              </div>

              <aside className="ed17-spot-side">
                <div>
                  <span className="v10-kicker-sm">
                    <ShieldCheck size={13} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 4 }} />
                    Siguiente paso recomendado
                  </span>
                  <strong style={{ display: 'block', marginTop: '0.35rem' }}>
                    Prepara tu formulario oficial
                  </strong>
                  <p style={{ marginTop: '0.35rem' }}>
                    Usa el Editor PDF gratuito para llenar el Formulario de Registro RUMETRAB
                    (Matriz) respetando los espacios y añadiendo tu foto y firma.
                  </p>
                </div>
                <Link to="/editor-pdf?form=PDF-USR-72679-DF8" className="v10-btn-emerald">
                  <FilePenLine size={15} aria-hidden="true" />
                  <span>Abrir Editor PDF</span>
                </Link>
              </aside>
            </div>
          )}

          {/* Rejilla táctil de las 12 especialidades reales */}
          <div className="ed17-req-grid">
            {visibleReqs.map((doc) => {
              const active = spotlight?.id === doc.id;
              return (
                <button
                  key={doc.id}
                  type="button"
                  className={`ed17-req-tile${active ? ' is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => setSelectedId(doc.id)}
                >
                  <div className="ed17-req-tile-head">
                    <span>GUÍA {doc.code}</span>
                    <span>{formatMb(doc.file_size)}</span>
                  </div>
                  <strong>{doc.shortTitle}</strong>
                  <small>{doc.familyLabel}</small>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Lista de control imprimible + 3 Formularios Editables */}
      <section id="rum-checklist" className="ed17-band ed17-band-paper">
        <div className="container rum-grid">
          <div className="surface-card rum-card v16-gold-card">
            <div className="rum-card-head">
              <div>
                <span className="eyebrow">Paso 02 · Carpeta completa</span>
                <h2 style={{ fontSize: 'var(--text-xl)', marginTop: '0.2rem' }}>
                  Lista de control ({doneCount}/{CHECKLIST_ITEMS.length})
                </h2>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }} className="no-print">
                {doneCount > 0 && (
                  <button type="button" className="btn btn-ghost" onClick={() => setChecked({})}>
                    Limpiar
                  </button>
                )}
                <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
                  <Printer size={15} aria-hidden="true" />
                  <span>Imprimir</span>
                </button>
              </div>
            </div>

            <div className="progress-track" aria-hidden="true">
              <div className="progress-fill" style={{ width: `${pct}%` }} />
            </div>

            {allReady && (
              <div className="v16-ready-banner" role="status">
                <Award size={18} aria-hidden="true" />
                <span>¡Tu carpeta está lista para presentar en SEDES Santa Cruz o tu red de salud!</span>
              </div>
            )}

            <ul className="checklist-list">
              {CHECKLIST_ITEMS.map((item, idx) => {
                const isDone = Boolean(checked[idx]);
                return (
                  <li key={item}>
                    <button
                      type="button"
                      className={`checklist-row${isDone ? ' is-done' : ''}`}
                      aria-pressed={isDone}
                      onClick={() => setChecked((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                    >
                      {isDone ? (
                        <CheckSquare size={20} aria-hidden="true" className="chk-icon" />
                      ) : (
                        <Square size={20} aria-hidden="true" className="chk-icon" />
                      )}
                      <span>{item}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="surface-card rum-card v16-gold-card">
            <span className="eyebrow">Paso 03 · Formularios oficiales</span>
            <h2 style={{ fontSize: 'var(--text-xl)' }}>Llena en línea y descarga listo</h2>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-secondary)' }}>
              Todos los formularios abren con sus campos exactos, opción de fotografía o firma en
              tinta azul y descarga directa.
            </p>
            <div className="rum-forms-list">
              {LOCAL_OFFICIAL_FORMS.map((form) => (
                <Link
                  key={form.templateCode}
                  to={`/editor-pdf?form=${form.templateCode}`}
                  className="rum-form-link"
                >
                  <FilePenLine
                    size={18}
                    aria-hidden="true"
                    style={{ color: 'var(--brand-primary)', flexShrink: 0 }}
                  />
                  <div>
                    <strong>{form.title}</strong>
                    <span>{form.subtitle}</span>
                  </div>
                </Link>
              ))}
            </div>
            <div className="v16-free-note">
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>Todo el proceso y la descarga de formularios son 100 % gratuitos.</span>
            </div>
          </div>
        </div>
      </section>

      {/* Visor nativo <dialog> de la guía PDF oficial */}
      <dialog
        ref={dialogRef}
        className="plate-dialog"
        style={{ width: 'min(96dvw, 68rem)' }}
        aria-labelledby={previewTitleId}
        onClose={() => setPreviewDoc(null)}
        onClick={(e) => {
          if (e.target === dialogRef.current) setPreviewDoc(null);
        }}
      >
        {previewDoc && (
          <div>
            <div className="app-dialog-header">
              <div>
                <span className="eyebrow">
                  GUÍA {previewDoc.code} · {previewDoc.familyLabel}
                </span>
                <h2 id={previewTitleId} style={{ fontSize: 'var(--text-lg)' }}>
                  {previewDoc.title}
                </h2>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                <a
                  href={previewDoc.public_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                >
                  <Download size={15} aria-hidden="true" />
                  <span>Abrir / Descargar</span>
                </a>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Cerrar vista previa"
                  onClick={() => setPreviewDoc(null)}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
            <iframe
              src={previewDoc.public_url}
              title={previewDoc.title}
              sandbox="allow-scripts allow-same-origin"
              style={{ width: '100%', height: '74dvh', border: 0, background: '#e5e5e5' }}
            />
          </div>
        )}
      </dialog>
    </div>
  );
}
