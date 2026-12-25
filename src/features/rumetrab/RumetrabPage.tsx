import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  CheckSquare,
  Download,
  ExternalLink,
  FilePenLine,
  FileText,
  Leaf,
  Printer,
  ShieldCheck,
  Sparkles,
  Square,
  Users,
} from 'lucide-react';
import { getSupabaseClient } from '../../lib/supabase';
import { subscribeRealtimeTable } from '../../lib/realtimeCms';
import { LOCAL_OFFICIAL_FORMS } from '../pdf/types';

interface DocItem {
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
  'Fotografías tamaño carnet fondo rojo o azul (según categoría vigente).',
  'Aval o respaldo de organización, comunidad, autoridad indígena originaria o comité local.',
  'Experiencia verificable y reseña de saberes, plantas o prácticas ejercidas.',
  'Documentación adicional específica según categoría (revisa la guía normativa abajo).',
];

const CATEGORIES_GUIDE = [
  {
    id: 'medico',
    label: 'Médico/a Tradicional',
    icon: Leaf,
    summary:
      'Quienes diagnostican y tratan mediante saberes ancestrales, plantas medicinales y prácticas transmitidas por generaciones en su comunidad.',
    highlight: 'Ley N.º 459, Art. 4 · Atención respetuosa e intercultural en la red pública.',
  },
  {
    id: 'partera',
    label: 'Partera / Partero',
    icon: Users,
    summary:
      'Acompañan el embarazo, parto y posparto con conocimiento ancestral, articulando referencia oportuna con establecimientos de salud.',
    highlight: 'R.M. N.º 0070/2024 · Adecuación cultural intercultural del parto.',
  },
  {
    id: 'naturista',
    label: 'Naturista',
    icon: Sparkles,
    summary:
      'Especialistas en preparados, baños, infusiones y terapias naturales basadas en flora medicinal y recursos biológicos nativos.',
    highlight: 'D.S. N.º 2436 · Registro y trazabilidad de consultorios y herboristerías.',
  },
  {
    id: 'guia',
    label: 'Guía espiritual / Ipaye',
    icon: ShieldCheck,
    summary:
      'Autoridades terapéuticas y espirituales reconocidas por sus naciones indígena originario campesinas para el equilibrio integral.',
    highlight: 'Ley N.º 459 · Reconocimiento y protección del saber colectivo.',
  },
] as const;

const LOCAL_FALLBACK_COMPENDIUM = {
  title: 'Compendio Técnico: Marco Normativo (CPE, Ley N.º 459, D.S. N.º 2436 y RUMETRAB)',
  url: '/assets/pdfs/ficha_normativa_ley459_ds2436_rumetrab.pdf',
  size: '140 KB',
};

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
  const [activeCatId, setActiveCatId] = useState<string>('medico');
  const [requisitos, setRequisitos] = useState<DocItem[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(true);

  useEffect(() => {
    try {
      localStorage.setItem('sedes_rumetrab_check_v3', JSON.stringify(checked));
    } catch {
      // Sin almacenamiento disponible
    }
  }, [checked]);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoadingDocs(false);
      return;
    }
    let active = true;
    const loadReqs = () => {
      supabase
        .from('documents')
        .select('id,title,category,public_url,file_size,form_template_code,is_editable_form')
        .eq('status', 'published')
        .eq('category', 'REQUISITOS')
        .order('title', { ascending: true })
        .then(({ data }) => {
          if (active && data) setRequisitos(data as DocItem[]);
          if (active) setLoadingDocs(false);
        });
    };
    loadReqs();
    const unsub = subscribeRealtimeTable('documents', loadReqs);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const doneCount = Object.values(checked).filter(Boolean).length;
  const pct = Math.round((doneCount / CHECKLIST_ITEMS.length) * 100);
  const allReady = doneCount === CHECKLIST_ITEMS.length;
  const activeCat = CATEGORIES_GUIDE.find((c) => c.id === activeCatId) ?? CATEGORIES_GUIDE[0];

  return (
    <div className="module-page">
      <section className="page-intro">
        <div className="container page-intro-inner">
          <span className="eyebrow">Trámites gratuitos · Ley N.º 459 y D.S. N.º 2436</span>
          <h1 className="page-title">
            Requisitos y Registro <em>RUMETRAB</em>
          </h1>
          <p className="section-lead">
            Revisa tu hoja de control imprimible, elige tu categoría, llena el formulario oficial
            desde el Editor PDF y descarga tus documentos de respaldo — sin cobros ni intermediarios.
          </p>
        </div>
      </section>

      {/* Selector rápido de las 4 categorías reconocidas */}
      <section className="container v16-rum-guide-wrap" aria-label="Categorías de registro RUMETRAB">
        <div className="v16-cat-tabs" role="tablist" aria-label="Elegir especialidad">
          {CATEGORIES_GUIDE.map((cat) => {
            const Icon = cat.icon;
            const active = cat.id === activeCatId;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`v16-cat-tab${active ? ' is-active' : ''}`}
                onClick={() => setActiveCatId(cat.id)}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        <div className="v16-cat-panel" role="tabpanel">
          <div>
            <span className="v10-kicker-sm">Orientación por categoría</span>
            <h2>{activeCat.label}</h2>
            <p>{activeCat.summary}</p>
            <div className="v16-cat-highlight">
              <ShieldCheck size={14} aria-hidden="true" />
              <span>{activeCat.highlight}</span>
            </div>
          </div>
          <Link to="/editor-pdf?form=PDF-USR-72679-DF8" className="v10-btn-emerald">
            <FilePenLine size={16} aria-hidden="true" />
            <span>Llenar formulario RUMETRAB</span>
          </Link>
        </div>
      </section>

      <section className="section-block">
        <div className="container rum-grid">
          {/* Hoja de control interactiva imprimible con @media print */}
          <div className="surface-card rum-card v16-gold-card">
            <div className="rum-card-head">
              <div>
                <span className="eyebrow">Paso 01 · Preparación</span>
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
                <span>¡Tu carpeta está lista! Solo imprime tu formulario y preséntalo en tu red o en SEDES Santa Cruz.</span>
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

          {/* Acceso directo a formularios editables */}
          <div className="surface-card rum-card v16-gold-card">
            <span className="eyebrow">Paso 02 · Formularios oficiales</span>
            <h2 style={{ fontSize: 'var(--text-xl)' }}>Llena en línea y descarga listo</h2>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-secondary)' }}>
              Todos los formularios abren con sus campos exactos, opción de fotografía o firma en
              tinta azul y descarga directa en PDF.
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

      <section className="section-block foundation-band">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">Paso 03 · Guías y respaldo</span>
            <h2 className="section-title">
              Requisitos oficiales en PDF{' '}
              {requisitos.length > 0 ? `(${requisitos.length})` : ''}
            </h2>
            <p className="section-lead">
              Descarga la normativa de respaldo y las guías oficiales publicadas por el SEDES Santa
              Cruz y el Ministerio de Salud y Deportes.
            </p>
          </div>

          {loadingDocs ? (
            <p style={{ color: 'var(--ink-secondary)' }}>Cargando guías oficiales…</p>
          ) : requisitos.length === 0 ? (
            <div className="docs-grid">
              <article className="surface-card doc-card v16-gold-card">
                <div className="doc-card-top">
                  <FileText size={20} aria-hidden="true" style={{ color: 'var(--brand-primary)' }} />
                  <span className="doc-size-badge">{LOCAL_FALLBACK_COMPENDIUM.size}</span>
                </div>
                <h3>{LOCAL_FALLBACK_COMPENDIUM.title}</h3>
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-secondary)', margin: 0 }}>
                  Documento listo para consulta y descarga directa con el resumen legal de RUMETRAB.
                </p>
                <div className="doc-card-actions">
                  <a
                    href={LOCAL_FALLBACK_COMPENDIUM.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary"
                  >
                    <Download size={15} aria-hidden="true" />
                    <span>Descargar PDF</span>
                  </a>
                </div>
              </article>

              <article className="surface-card doc-card v16-gold-card">
                <div className="doc-card-top">
                  <ShieldCheck size={20} aria-hidden="true" style={{ color: 'var(--brand-primary)' }} />
                  <span className="plate-tag">Oficial</span>
                </div>
                <h3>Guías y comunicados del Ministerio de Salud y Deportes</h3>
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-secondary)', margin: 0 }}>
                  Consulta el repositorio nacional de la Dirección General de Medicina Tradicional.
                </p>
                <div className="doc-card-actions">
                  <a
                    href="https://www.minsalud.gob.bo/component/jdownloads/category/35-direccion-de-medicina-tradicional?Itemid=465"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary"
                  >
                    <span>Abrir repositorio</span>
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                  <Link to="/contacto" className="btn btn-ghost">
                    <span>Pedir orientación</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            </div>
          ) : (
            <div className="docs-grid">
              {requisitos.map((doc) => (
                <article key={doc.id} className="surface-card doc-card v16-gold-card">
                  <div className="doc-card-top">
                    <FileText size={20} aria-hidden="true" style={{ color: 'var(--brand-primary)' }} />
                    {doc.file_size > 0 && (
                      <span className="doc-size-badge" data-heavy={doc.file_size > 3_500_000}>
                        {formatMb(doc.file_size)}
                      </span>
                    )}
                  </div>
                  <h3>{doc.title}</h3>
                  <div className="doc-card-actions">
                    {doc.public_url && (
                      <a
                        href={doc.public_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary"
                      >
                        <Download size={15} aria-hidden="true" />
                        <span>Descargar PDF</span>
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
