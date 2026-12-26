import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Download,
  ExternalLink,
  Eye,
  FilePenLine,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  SUPABASE_REQUIREMENTS_SNAPSHOT,
  extractReqCode,
} from '../../data/officialRequirements';
import { getSupabaseClient } from '../../lib/supabase';
import { subscribeRealtimeTable } from '../../lib/realtimeCms';
import { VERIFIABLE_SOURCES } from '../../lib/siteConfig';
import { LOCAL_OFFICIAL_FORMS } from '../pdf/types';

interface LibraryDoc {
  id: string;
  title: string;
  category: string;
  description: string | null;
  public_url: string | null;
  file_size: number;
  is_editable_form: boolean;
  form_template_code: string | null;
}

const KEY_DOCS: LibraryDoc[] = [
  {
    id: 'local-norm-003',
    title: 'Compendio Técnico: Marco Normativo (CPE, Ley N.º 459 y D.S. 2436)',
    category: 'Normativa y legislación',
    description: 'Síntesis verificada de disposiciones legales y reglamentarias vigentes.',
    public_url: '/assets/pdfs/ficha_normativa_ley459_ds2436_rumetrab.pdf',
    file_size: 143037,
    is_editable_form: false,
    form_template_code: null,
  },
  ...LOCAL_OFFICIAL_FORMS.map((f) => ({
    id: f.id,
    title: f.title,
    category: f.category || 'Formularios oficiales',
    description: f.subtitle,
    public_url: f.pdfUrl,
    file_size: f.fileSize || 0,
    is_editable_form: true,
    form_template_code: f.templateCode,
  })),
];

const INITIAL_ALL_DOCS: LibraryDoc[] = [
  ...KEY_DOCS,
  ...SUPABASE_REQUIREMENTS_SNAPSHOT.map((r) => ({
    id: r.id,
    title: r.title,
    category: r.category,
    description: `Guía oficial de requisitos · ${r.familyLabel}`,
    public_url: r.public_url,
    file_size: r.file_size,
    is_editable_form: false,
    form_template_code: r.form_template_code,
  })),
];

function formatSize(bytes: number): string {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function BibliotecaPage() {
  const [docs, setDocs] = useState<LibraryDoc[]>(INITIAL_ALL_DOCS);
  const [categories, setCategories] = useState<string[]>(() => [
    'Todas',
    ...Array.from(new Set(INITIAL_ALL_DOCS.map((d) => d.category))),
  ]);
  const [activeCat, setActiveCat] = useState('Todas');
  const [query, setQuery] = useState('');
  const [previewDoc, setPreviewDoc] = useState<LibraryDoc | null>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (previewDoc && !dialog.open) dialog.showModal();
    else if (!previewDoc && dialog.open) dialog.close();
  }, [previewDoc]);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    let active = true;
    const loadLibrary = () => {
      Promise.all([
        supabase
          .from('document_categories')
          .select('name,sort_order,active')
          .eq('active', true)
          .order('sort_order'),
        supabase
          .from('documents')
          .select('id,title,category,description,public_url,file_size,is_editable_form,form_template_code')
          .eq('status', 'published')
          .order('category')
          .order('title'),
      ]).then(([catRes, docRes]) => {
        if (!active || !docRes.data || docRes.data.length === 0) return;
        const remoteDocs = (docRes.data as LibraryDoc[]) || [];
        const remoteCodes = new Set(remoteDocs.map((d) => d.form_template_code).filter(Boolean));
        const mergedDocs = [
          ...KEY_DOCS.filter(
            (d) => !d.form_template_code || !remoteCodes.has(d.form_template_code),
          ),
          ...remoteDocs,
        ];
        setDocs(mergedDocs);
        const cats = new Set<string>(['Todas']);
        (catRes.data || []).forEach((c: { name: string }) => {
          if (mergedDocs.some((d) => d.category === c.name)) cats.add(c.name);
        });
        mergedDocs.forEach((d) => cats.add(d.category));
        setCategories(Array.from(cats));
      });
    };
    loadLibrary();
    const unsubDocs = subscribeRealtimeTable('documents', loadLibrary);
    const unsubCats = subscribeRealtimeTable('document_categories', loadLibrary);
    return () => {
      active = false;
      unsubDocs();
      unsubCats();
    };
  }, []);

  const archiveDocs = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('es');
    return docs.filter((d) => {
      const mCat = activeCat === 'Todas' || d.category === activeCat;
      const mQ =
        !q ||
        `${d.title} ${d.description || ''} ${d.category}`.toLocaleLowerCase('es').includes(q);
      return mCat && mQ;
    });
  }, [docs, activeCat, query]);

  const countByCategory = (cat: string) =>
    cat === 'Todas' ? docs.length : docs.filter((d) => d.category === cat).length;

  return (
    <div className="ed17-page">
      {/* 1. Hero a sangre con San José de Chiquitos real */}
      <section className="ed17-hero" aria-labelledby="bib-hero-title">
        <img
          src="/assets/images/editorial/chiquitano-canvas.webp"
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
              Sala de lectura oficial · SEDES Santa Cruz
            </span>
            <h1 id="bib-hero-title" className="ed17-title">
              Biblioteca <em>Normativa</em>
              <br />y Archivo Oficial.
            </h1>
            <p className="ed17-lead">
              Los formularios editables, el compendio de la Ley N.º 459 y las 12 guías de
              requisitos reunidos en un archivo limpio y listo para leer o descargar.
            </p>
          </div>
          <div className="ed17-hero-metrics" aria-label="Resumen Biblioteca">
            <div className="ed17-metric-pill">
              <strong>{docs.length}</strong>
              <span>Documentos</span>
            </div>
            <div className="ed17-metric-pill">
              <strong>{LOCAL_OFFICIAL_FORMS.length}</strong>
              <span>Editables PDF</span>
            </div>
            <div className="ed17-metric-pill">
              <strong>{VERIFIABLE_SOURCES.length}</strong>
              <span>Fuentes legales</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Estantería flotante de cubiertas táctiles (los 4 documentos esenciales) */}
      <div className="container">
        <div className="ed17-shelf-grid" aria-label="Documentos clave">
          {KEY_DOCS.map((doc, idx) => (
            <article
              key={doc.id}
              className={`ed17-book-cover${idx === 0 ? ' is-gold' : ''}`}
            >
              <div>
                <div className="ed17-book-meta">
                  <span>{idx === 0 ? 'Normativa' : `Formulario 0${idx}`}</span>
                  <span>{formatSize(doc.file_size)}</span>
                </div>
                <h3>{doc.title}</h3>
                {doc.description && <p>{doc.description}</p>}
              </div>

              <div className="ed17-book-actions">
                {doc.is_editable_form && doc.form_template_code && (
                  <Link
                    to={`/editor-pdf?form=${doc.form_template_code}`}
                    className="btn btn-primary"
                  >
                    <FilePenLine size={14} aria-hidden="true" />
                    <span>Llenar</span>
                  </Link>
                )}
                {doc.public_url && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setPreviewDoc(doc)}
                  >
                    <Eye size={14} aria-hidden="true" />
                    <span>Leer</span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* 3. Índice editorial buscable de todo el repositorio */}
      <section className="ed17-band" aria-labelledby="bib-archive-title">
        <div className="container">
          <div className="v10-split-head is-align-end" style={{ marginBottom: '1rem' }}>
            <div>
              <span className="v10-kicker">Archivo completo · Sincronizado con Supabase</span>
              <h2 id="bib-archive-title" className="v10-serif-h2">
                Índice de <em>documentos</em>
              </h2>
            </div>
            <p className="herb-count" aria-live="polite">
              Mostrando <strong>{archiveDocs.length}</strong> de {docs.length}
            </p>
          </div>

          <div className="herb-toolbar" style={{ paddingInline: 0, marginBottom: '0.85rem' }}>
            <div className="herb-search">
              <Search size={17} aria-hidden="true" className="herb-search-icon" />
              <label htmlFor="bib-search" className="sr-only">
                Buscar documentos en la biblioteca
              </label>
              <input
                id="bib-search"
                type="search"
                placeholder="Buscar Amawt'a, partera, Ley 459, informe…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="herb-cat-pills" role="group" aria-label="Carpetas de documentos" style={{ paddingInline: 0 }}>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`herb-cat-pill${activeCat === cat ? ' is-active' : ''}`}
                  aria-pressed={activeCat === cat}
                  onClick={() => setActiveCat(cat)}
                >
                  {cat} ({countByCategory(cat)})
                </button>
              ))}
            </div>
          </div>

          {archiveDocs.length === 0 ? (
            <div className="surface-card herb-empty">
              <h2>No encontramos documentos con esa búsqueda</h2>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setQuery('');
                  setActiveCat('Todas');
                }}
              >
                Ver todo el archivo
              </button>
            </div>
          ) : (
            <div className="ed17-archive-list">
              {archiveDocs.map((doc, idx) => (
                <article key={doc.id} className="ed17-archive-row">
                  <div className="ed17-archive-code" aria-hidden="true">
                    {extractReqCode(doc.title, idx)}
                  </div>
                  <div className="ed17-archive-info">
                    <h3>{doc.title}</h3>
                    <p>
                      {doc.category}
                      {doc.file_size > 0 ? ` · ${formatSize(doc.file_size)}` : ''}
                    </p>
                  </div>
                  <div className="ed17-archive-actions">
                    {doc.is_editable_form && doc.form_template_code && doc.category !== 'REQUISITOS' && (
                      <Link
                        to={`/editor-pdf?form=${doc.form_template_code}`}
                        className="btn btn-primary"
                      >
                        <FilePenLine size={14} aria-hidden="true" />
                        <span>Llenar</span>
                      </Link>
                    )}
                    {doc.public_url && (
                      <>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => setPreviewDoc(doc)}
                        >
                          <Eye size={14} aria-hidden="true" />
                          <span>Ver</span>
                        </button>
                        <a
                          href={doc.public_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-ghost"
                        >
                          <Download size={14} aria-hidden="true" />
                          <span>PDF</span>
                        </a>
                      </>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* 4. Marco legal verificable */}
          <div className="v16-sources-block">
            <div className="section-header" style={{ marginBottom: '1.2rem' }}>
              <span className="eyebrow">Enlaces externos oficiales</span>
              <h2 className="section-title">Marco legal verificable</h2>
            </div>
            <div className="v16-sources-grid">
              {VERIFIABLE_SOURCES.map((s) => (
                <a
                  key={s.href}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="v16-source-card"
                >
                  <span className="v16-source-icon" aria-hidden="true">
                    <BookOpen size={17} />
                  </span>
                  <div>
                    <strong>{s.label}</strong>
                    <span>Abrir fuente oficial</span>
                  </div>
                  <ExternalLink size={15} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Vista previa segura en <dialog> */}
      <dialog
        ref={dialogRef}
        className="plate-dialog"
        style={{ width: 'min(96dvw, 68rem)' }}
        aria-labelledby={titleId}
        onClose={() => setPreviewDoc(null)}
        onClick={(e) => {
          if (e.target === dialogRef.current) setPreviewDoc(null);
        }}
      >
        {previewDoc && previewDoc.public_url && (
          <div>
            <div className="app-dialog-header">
              <div>
                <span className="eyebrow">{previewDoc.category}</span>
                <h2 id={titleId} style={{ fontSize: 'var(--text-lg)' }}>
                  {previewDoc.title}
                </h2>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {previewDoc.is_editable_form && previewDoc.form_template_code && (
                  <Link
                    to={`/editor-pdf?form=${previewDoc.form_template_code}`}
                    className="btn btn-primary"
                    onClick={() => setPreviewDoc(null)}
                  >
                    <FilePenLine size={15} aria-hidden="true" />
                    <span>Llenar en Editor</span>
                  </Link>
                )}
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
