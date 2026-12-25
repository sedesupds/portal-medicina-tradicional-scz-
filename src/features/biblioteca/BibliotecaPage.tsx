import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, ExternalLink, Eye, FilePenLine, FileText, Search, X } from 'lucide-react';
import { getSupabaseClient } from '../../lib/supabase';
import { subscribeRealtimeTable } from '../../lib/realtimeCms';
import { VERIFIABLE_SOURCES } from '../../lib/siteConfig';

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

const LOCAL_FALLBACK_DOCS: LibraryDoc[] = [
  {
    id: 'local-norm-003',
    title: 'Compendio Técnico: Marco Normativo (CPE, Ley N.º 459, D.S. N.º 2436 y RUMETRAB)',
    category: 'Normativa y legislación',
    description:
      'Síntesis documental verificada de las disposiciones constitucionales, legales y reglamentarias vigentes.',
    public_url: '/assets/pdfs/ficha_normativa_ley459_ds2436_rumetrab.pdf',
    file_size: 143037,
    is_editable_form: false,
    form_template_code: null,
  },
];

function formatSize(bytes: number): string {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function BibliotecaPage() {
  const [docs, setDocs] = useState<LibraryDoc[]>(LOCAL_FALLBACK_DOCS);
  const [categories, setCategories] = useState<string[]>(['Todas']);
  const [activeCat, setActiveCat] = useState('Todas');
  const [query, setQuery] = useState('');
  const [previewDoc, setPreviewDoc] = useState<LibraryDoc | null>(null);
  const [loading, setLoading] = useState(true);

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
    if (!supabase) {
      setLoading(false);
      return;
    }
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
        if (!active) return;
        const mergedDocs = [
          ...LOCAL_FALLBACK_DOCS,
          ...((docRes.data as LibraryDoc[]) || []),
        ];
        setDocs(mergedDocs);
        const cats = new Set<string>(['Todas']);
        (catRes.data || []).forEach((c: { name: string }) => {
          if (mergedDocs.some((d) => d.category === c.name)) cats.add(c.name);
        });
        mergedDocs.forEach((d) => cats.add(d.category));
        setCategories(Array.from(cats));
        setLoading(false);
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

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('es');
    return docs.filter((d) => {
      const mCat = activeCat === 'Todas' || d.category === activeCat;
      const mQ =
        !q ||
        `${d.title} ${d.description || ''} ${d.category}`.toLocaleLowerCase('es').includes(q);
      return mCat && mQ;
    });
  }, [docs, activeCat, query]);

  return (
    <div className="module-page">
      <section className="page-intro">
        <div className="container page-intro-inner">
          <span className="eyebrow">Repositorio oficial · Normativa y documentos</span>
          <h1 className="page-title">Biblioteca <em>Documental</em></h1>
          <p className="section-lead">
            Acceso directo a la normativa boliviana, guías de requisitos RUMETRAB y formularios
            editables publicados por el SEDES Santa Cruz.
          </p>
        </div>
      </section>

      <section className="herb-toolbar-wrap">
        <div className="container herb-toolbar">
          <div className="herb-search">
            <Search size={17} aria-hidden="true" className="herb-search-icon" />
            <label htmlFor="bib-search" className="sr-only">
              Buscar documentos en la biblioteca
            </label>
            <input
              id="bib-search"
              type="search"
              placeholder="Buscar Ley 459, partera, RUMETRAB, informe…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <p className="herb-count" aria-live="polite">
            {loading ? 'Sincronizando…' : `Mostrando ${filtered.length} de ${docs.length} documentos`}
          </p>
        </div>

        <div className="container herb-cat-pills" role="group" aria-label="Carpetas de documentos">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`herb-cat-pill${activeCat === cat ? ' is-active' : ''}`}
              aria-pressed={activeCat === cat}
              onClick={() => setActiveCat(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      <section className="container section-block">
        <div className="docs-grid">
          {filtered.map((doc) => (
            <article key={doc.id} className="surface-card doc-card">
              <div className="doc-card-top">
                <span className="plate-tag">{doc.category}</span>
                {doc.file_size > 0 && (
                  <span className="doc-size-badge" data-heavy={doc.file_size > 3_500_000}>
                    {formatSize(doc.file_size)}
                  </span>
                )}
              </div>
              <h3>
                <FileText
                  size={16}
                  aria-hidden="true"
                  style={{ display: 'inline', marginRight: 6, verticalAlign: '-2px', color: 'var(--brand-primary)' }}
                />
                {doc.title}
              </h3>
              {doc.description && (
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-secondary)' }}>
                  {doc.description}
                </p>
              )}
              <div className="doc-card-actions">
                {doc.is_editable_form && doc.form_template_code && (
                  <Link
                    to={`/editor-pdf?form=${doc.form_template_code}`}
                    className="btn btn-primary"
                  >
                    <FilePenLine size={15} aria-hidden="true" />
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
                      <Eye size={15} aria-hidden="true" />
                      <span>Ver</span>
                    </button>
                    <a
                      href={doc.public_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-ghost"
                    >
                      <Download size={15} aria-hidden="true" />
                      <span>Descargar</span>
                    </a>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>

        <div className="surface-card" style={{ marginTop: 'var(--space-7)', display: 'grid', gap: 'var(--space-3)' }}>
          <span className="eyebrow">Enlaces externos oficiales</span>
          <h2 style={{ fontSize: 'var(--text-xl)' }}>Marco legal verificable</h2>
          <ul className="footer-list" style={{ color: 'var(--ink-primary)' }}>
            {VERIFIABLE_SOURCES.map((s) => (
              <li key={s.href}>
                <a href={s.href} target="_blank" rel="noopener noreferrer">
                  {s.label}{' '}
                  <ExternalLink size={13} aria-hidden="true" style={{ display: 'inline', verticalAlign: 'middle' }} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Vista previa segura con iframe sandbox */}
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
              <div style={{ display: 'flex', gap: '0.5rem' }}>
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
