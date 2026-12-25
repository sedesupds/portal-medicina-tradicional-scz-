import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckSquare,
  Download,
  FilePenLine,
  FileText,
  Printer,
  Square,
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
  'Documentación adicional específica según categoría (revisa tu PDF de requisitos abajo).',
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
  const [requisitos, setRequisitos] = useState<DocItem[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(true);

  useEffect(() => {
    try {
      localStorage.setItem('sedes_rumetrab_check_v3', JSON.stringify(checked));
    } catch {
      // Sin almacenamiento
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

  return (
    <div className="module-page">
      <section className="page-intro">
        <div className="container page-intro-inner">
          <span className="eyebrow">Trámites gratuitos · Ley N.º 459 y D.S. N.º 2436</span>
          <h1 className="page-title">Requisitos y Registro <em>RUMETRAB</em></h1>
          <p className="section-lead">
            Revisa tu hoja de control imprimible, abre el formulario oficial en el Editor PDF y
            descarga la guía específica de tu especialidad.
          </p>
        </div>
      </section>

      <section className="section-block">
        <div className="container rum-grid">
          {/* Hoja de control interactiva imprimible con @media print */}
          <div className="surface-card rum-card">
            <div className="rum-card-head">
              <div>
                <span className="eyebrow">Paso 1 · Preparación</span>
                <h2 style={{ fontSize: 'var(--text-xl)', marginTop: '0.2rem' }}>
                  Lista de control ({doneCount}/{CHECKLIST_ITEMS.length})
                </h2>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }} className="no-print">
                {doneCount > 0 && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setChecked({})}
                  >
                    Limpiar
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => window.print()}
                >
                  <Printer size={15} aria-hidden="true" />
                  <span>Imprimir</span>
                </button>
              </div>
            </div>

            <div className="progress-track" aria-hidden="true">
              <div className="progress-fill" style={{ width: `${pct}%` }} />
            </div>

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
          <div className="surface-card rum-card">
            <span className="eyebrow">Paso 2 · Formularios oficiales</span>
            <h2 style={{ fontSize: 'var(--text-xl)' }}>Llena en línea y descarga listo</h2>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-secondary)' }}>
              Todos los formularios abren con sus campos exactos y opción de firma digital en tinta
              azul.
            </p>
            <div className="rum-forms-list">
              {LOCAL_OFFICIAL_FORMS.map((form) => (
                <Link
                  key={form.templateCode}
                  to={`/editor-pdf?form=${form.templateCode}`}
                  className="rum-form-link"
                >
                  <FilePenLine size={18} aria-hidden="true" style={{ color: 'var(--brand-primary)', flexShrink: 0 }} />
                  <div>
                    <strong>{form.title}</strong>
                    <span>{form.subtitle}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section-block foundation-band">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">Paso 3 · Guías por categoría</span>
            <h2 className="section-title">Requisitos oficiales en PDF ({requisitos.length})</h2>
            <p className="section-lead">
              Documentos publicados directamente en el repositorio oficial del SEDES Santa Cruz.
            </p>
          </div>

          {loadingDocs ? (
            <p style={{ color: 'var(--ink-secondary)' }}>Cargando guías oficiales…</p>
          ) : requisitos.length === 0 ? (
            <div className="surface-card">
              <p style={{ color: 'var(--ink-secondary)' }}>
                Conecta tus variables de Supabase (<code>.env.local</code>) para mostrar las 12
                guías oficiales publicadas en la nube.
              </p>
            </div>
          ) : (
            <div className="docs-grid">
              {requisitos.map((doc) => (
                <article key={doc.id} className="surface-card doc-card">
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
