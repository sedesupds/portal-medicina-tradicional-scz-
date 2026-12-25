import { useState, type FormEvent } from 'react';
import {
  Archive,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Mail,
  Plus,
  RotateCcw,
  Save,
  Send,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { getSupabaseClient } from '../../lib/supabase';
import { HEALTH_NETWORKS } from '../../data/healthNetworks';

export interface AdminDocRow {
  id: string;
  title: string;
  category: string;
  description?: string | null;
  status: string;
  file_size: number;
  is_editable_form: boolean;
  form_template_code: string | null;
  public_url: string | null;
  storage_path: string | null;
}

export interface AdminInquiryRow {
  id: string;
  sender_name: string;
  sender_email: string;
  municipality: string;
  topic: string;
  message: string;
  status: string;
  admin_notes: string | null;
  created_at: string;
}

export interface AdminActivityRow {
  id: string;
  title: string;
  activity_type: string | null;
  summary: string | null;
  activity_date: string | null;
  location: string | null;
  status: string;
}

export interface AdminVideoRow {
  id: string;
  title: string;
  description?: string | null;
  video_url: string;
  category: string | null;
  published_date: string | null;
  status: string;
}

export interface AdminNoticeRow {
  id: string;
  title: string;
  type: string;
  summary: string | null;
  url: string | null;
  status: string;
}

export interface AdminSourceRow {
  id: string;
  name: string;
  institution: string;
  source_kind: string;
  feed_url: string;
  active: boolean;
}

export interface AdminProfileRow {
  id: string;
  email: string;
  role: string;
  active: boolean;
  created_at: string;
}

export interface AdminLogRow {
  id: number;
  action: string;
  entity: string;
  entity_id: string | null;
  created_at: string;
}

const DOC_CATEGORIES = [
  'REQUISITOS',
  'FORMULARIOS',
  'NORMATIVA',
  'INSTRUCTIVOS',
  'INVESTIGACION',
  'GUIAS',
  'OTROS',
];

function slugifyFile(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

/* ==========================================================================
   1. DOCUMENTOS (Subir PDF a portal-documents, publicar, archivar, papelera)
   ========================================================================== */
export function AdminDocumentsPanel({
  docs,
  userId,
  onChanged,
}: {
  docs: AdminDocRow[];
  userId: string;
  onChanged: () => void;
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('REQUISITOS');
  const [description, setDescription] = useState('');
  const [isEditable, setIsEditable] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'published' | 'archived' | 'trash'>('all');
  const [editingDoc, setEditingDoc] = useState<AdminDocRow | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('REQUISITOS');
  const [editDescription, setEditDescription] = useState('');
  const [editIsEditable, setEditIsEditable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'danger'; text: string } | null>(null);

  const visibleDocs =
    filterStatus === 'all' ? docs : docs.filter((d) => d.status === filterStatus);

  const startEditDoc = (doc: AdminDocRow) => {
    setEditingDoc(doc);
    setEditTitle(doc.title);
    setEditCategory(doc.category);
    setEditDescription(doc.description || '');
    setEditIsEditable(Boolean(doc.is_editable_form));
  };

  const saveEditDoc = async (e: FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || !editingDoc || !editTitle.trim()) return;
    setBusy(true);
    const { error } = await supabase
      .from('documents')
      .update({
        title: editTitle.trim(),
        category: editCategory,
        description: editDescription.trim() || null,
        is_editable_form: editIsEditable,
        updated_by: userId,
      })
      .eq('id', editingDoc.id);
    setBusy(false);
    if (error) {
      setMsg({ tone: 'danger', text: error.message });
    } else {
      setEditingDoc(null);
      setMsg({ tone: 'ok', text: 'Documento actualizado en tiempo real.' });
      onChanged();
    }
  };

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const supabase = getSupabaseClient();
    if (!supabase || !file) {
      setMsg({ tone: 'danger', text: 'Selecciona un archivo PDF válido.' });
      return;
    }
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setMsg({ tone: 'danger', text: 'Solo se permiten archivos en formato PDF.' });
      return;
    }

    setBusy(true);
    try {
      const path = `${category.toLowerCase()}/${Date.now()}-${slugifyFile(file.name)}`;
      const up = await supabase.storage
        .from('portal-documents')
        .upload(path, file, { upsert: false, contentType: 'application/pdf', cacheControl: '3600' });
      if (up.error) throw new Error(up.error.message);

      const publicUrl = supabase.storage.from('portal-documents').getPublicUrl(path).data.publicUrl;
      const { error: dbErr } = await supabase.from('documents').insert({
        title: title.trim(),
        category,
        description: description.trim() || null,
        storage_path: path,
        public_url: publicUrl,
        original_filename: file.name,
        mime_type: 'application/pdf',
        file_size: file.size,
        status: 'published',
        upload_verified: true,
        is_editable_form: isEditable,
        created_by: userId,
        updated_by: userId,
      });
      if (dbErr) {
        await supabase.storage.from('portal-documents').remove([path]);
        throw new Error(dbErr.message);
      }

      setTitle('');
      setDescription('');
      setIsEditable(false);
      setFile(null);
      setMsg({ tone: 'ok', text: 'Documento PDF subido y publicado en tiempo real.' });
      onChanged();
    } catch (err) {
      setMsg({
        tone: 'danger',
        text: err instanceof Error ? err.message : 'No se pudo subir el documento.',
      });
    } finally {
      setBusy(false);
    }
  };

  const setDocStatus = async (doc: AdminDocRow, nextStatus: 'published' | 'archived' | 'trash') => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    setMsg(null);
    const patch: Record<string, unknown> = { status: nextStatus, updated_by: userId };
    if (nextStatus === 'trash') {
      patch.deleted_at = new Date().toISOString();
      patch.deleted_by = userId;
    } else if (nextStatus === 'archived') {
      patch.archived_at = new Date().toISOString();
    } else {
      patch.deleted_at = null;
      patch.archived_at = null;
    }
    const { error } = await supabase.from('documents').update(patch).eq('id', doc.id);
    if (error) {
      setMsg({ tone: 'danger', text: error.message });
    } else {
      setMsg({ tone: 'ok', text: `Estado actualizado a "${nextStatus}" para ${doc.title}.` });
      onChanged();
    }
  };

  return (
    <div style={{ display: 'grid', gap: 'var(--space-5)' }}>
      <form className="surface-card" style={{ display: 'grid', gap: 'var(--space-4)' }} onSubmit={handleUpload}>
        <div>
          <span className="eyebrow">Subir nuevo documento</span>
          <h2 style={{ fontSize: 'var(--text-lg)', marginTop: 2 }}>Publicar PDF en la Biblioteca o RUMETRAB</h2>
        </div>

        <div className="contact-form-row">
          <div className="field">
            <label htmlFor="adm-doc-title">Título del documento</label>
            <input
              id="adm-doc-title"
              className="input"
              required
              placeholder="Ej: Requisitos Naturistas 2026"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="adm-doc-cat">Carpeta / categoría</label>
            <select
              id="adm-doc-cat"
              className="input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {DOC_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="contact-form-row">
          <div className="field">
            <label htmlFor="adm-doc-file">Archivo PDF</label>
            <input
              id="adm-doc-file"
              type="file"
              accept="application/pdf,.pdf"
              className="input"
              required
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>
          <div className="field">
            <label htmlFor="adm-doc-desc">Descripción corta (opcional)</label>
            <input
              id="adm-doc-desc"
              className="input"
              placeholder="Breve referencia o normativa"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>

        <label className="contact-consent">
          <input
            type="checkbox"
            checked={isEditable}
            onChange={(e) => setIsEditable(e.target.checked)}
          />
          <span>Marcar como formulario editable (disponible luego en el Estudio de Plantillas PDF).</span>
        </label>

        {msg && (
          <div className="status-banner" data-tone={msg.tone === 'danger' ? 'danger' : undefined} role="status">
            <span>{msg.text}</span>
          </div>
        )}

        <div>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            <Upload size={15} aria-hidden="true" />
            <span>{busy ? 'Subiendo PDF…' : 'Subir y publicar'}</span>
          </button>
        </div>
      </form>

      {editingDoc && (
        <form className="surface-card" style={{ display: 'grid', gap: 'var(--space-3)' }} onSubmit={saveEditDoc}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
            <h3 style={{ margin: 0, fontSize: 'var(--text-base)' }}>Editar documento: {editingDoc.title}</h3>
            <button type="button" className="map-mini-btn" onClick={() => setEditingDoc(null)}>
              <X size={13} aria-hidden="true" /> Cerrar
            </button>
          </div>
          <div className="contact-form-row">
            <div className="field">
              <label htmlFor="adm-edit-doc-title">Título</label>
              <input id="adm-edit-doc-title" className="input" required value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="adm-edit-doc-cat">Categoría</label>
              <select id="adm-edit-doc-cat" className="input" value={editCategory} onChange={(e) => setEditCategory(e.target.value)}>
                {DOC_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="adm-edit-doc-desc">Descripción</label>
            <input id="adm-edit-doc-desc" className="input" value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
          </div>
          <label className="contact-consent">
            <input type="checkbox" checked={editIsEditable} onChange={(e) => setEditIsEditable(e.target.checked)} />
            <span>Marcar como formulario editable (Estudio PDF)</span>
          </label>
          <div>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              <Save size={14} aria-hidden="true" />
              <span>{busy ? 'Guardando…' : 'Guardar cambios en vivo'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="surface-card" style={{ display: 'grid', gap: 'var(--space-3)', overflowX: 'auto' }}>
        <div className="chip-row" role="group" aria-label="Filtrar documentos por estado">
          {(
            [
              ['all', `Todos (${docs.length})`],
              ['published', `Publicados (${docs.filter((d) => d.status === 'published').length})`],
              ['archived', `Archivados (${docs.filter((d) => d.status === 'archived').length})`],
              ['trash', `Papelera (${docs.filter((d) => d.status === 'trash').length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`filter-chip${filterStatus === id ? ' is-active' : ''}`}
              aria-pressed={filterStatus === id}
              onClick={() => setFilterStatus(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <table className="admin-table">
          <thead>
            <tr>
              <th>Título</th>
              <th>Carpeta</th>
              <th>Estado</th>
              <th>Tamaño</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {visibleDocs.map((d) => (
              <tr key={d.id}>
                <td>
                  <strong>{d.title}</strong>
                  {d.is_editable_form && (
                    <span className="plate-tag" style={{ marginInlineStart: 6 }}>
                      Editable
                    </span>
                  )}
                </td>
                <td>{d.category}</td>
                <td>
                  <span className="plate-tag">{d.status}</span>
                </td>
                <td className="mono-label">
                  {d.file_size > 1_048_576
                    ? `${(d.file_size / 1_048_576).toFixed(1)} MB`
                    : `${Math.round((d.file_size || 0) / 1024)} KB`}
                </td>
                <td>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                    <button
                      type="button"
                      className="map-mini-btn"
                      onClick={() => startEditDoc(d)}
                      title="Editar metadatos"
                    >
                      <Edit3 size={12} aria-hidden="true" />
                    </button>
                    {d.public_url && (
                      <a
                        href={d.public_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="map-mini-btn"
                        title="Abrir PDF"
                      >
                        <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    )}
                    {d.status !== 'published' && (
                      <button
                        type="button"
                        className="map-mini-btn"
                        onClick={() => void setDocStatus(d, 'published')}
                        title="Publicar / Restaurar"
                      >
                        <RotateCcw size={12} aria-hidden="true" />
                      </button>
                    )}
                    {d.status === 'published' && (
                      <button
                        type="button"
                        className="map-mini-btn"
                        onClick={() => void setDocStatus(d, 'archived')}
                        title="Archivar"
                      >
                        <Archive size={12} aria-hidden="true" />
                      </button>
                    )}
                    {d.status !== 'trash' && (
                      <button
                        type="button"
                        className="map-mini-btn"
                        onClick={() => void setDocStatus(d, 'trash')}
                        title="Mover a papelera"
                      >
                        <Trash2 size={12} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ==========================================================================
   2. CONTENIDO DINÁMICO (Actividades del Área, Videos y Avisos / Comunicados)
   ========================================================================== */
export function AdminContentPanel({
  activities,
  videos,
  notices,
  userId,
  onChanged,
}: {
  activities: AdminActivityRow[];
  videos: AdminVideoRow[];
  notices: AdminNoticeRow[];
  userId: string;
  onChanged: () => void;
}) {
  const [sub, setSub] = useState<'activities' | 'videos' | 'notices'>('activities');
  const [msg, setMsg] = useState<{ tone: 'ok' | 'danger'; text: string } | null>(null);

  const [actTitle, setActTitle] = useState('');
  const [actDate, setActDate] = useState('');
  const [actLoc, setActLoc] = useState('');
  const [actSummary, setActSummary] = useState('');

  const [vidEditId, setVidEditId] = useState<string | null>(null);
  const [vidTitle, setVidTitle] = useState('');
  const [vidDesc, setVidDesc] = useState('');
  const [vidUrl, setVidUrl] = useState('');
  const [vidCat, setVidCat] = useState('Capacitación');

  const [notEditId, setNotEditId] = useState<string | null>(null);
  const [notTitle, setNotTitle] = useState('');
  const [notType, setNotType] = useState<'notice' | 'news' | 'banner' | 'event'>('notice');
  const [notSummary, setNotSummary] = useState('');
  const [notBody, setNotBody] = useState('');
  const [notUrl, setNotUrl] = useState('');

  const addActivity = async (e: FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;
    setMsg(null);
    const { error } = await supabase.from('department_activities').insert({
      title: actTitle.trim(),
      activity_type: 'Actividad institucional',
      summary: actSummary.trim() || null,
      description: actSummary.trim() || actTitle.trim(),
      activity_date: actDate || new Date().toISOString().slice(0, 10),
      location: actLoc.trim() || 'Santa Cruz de la Sierra',
      status: 'published',
      created_by: userId,
      updated_by: userId,
    });
    if (error) setMsg({ tone: 'danger', text: error.message });
    else {
      setActTitle('');
      setActDate('');
      setActLoc('');
      setActSummary('');
      setMsg({ tone: 'ok', text: 'Actividad publicada en tiempo real en /comunidad.' });
      onChanged();
    }
  };

  const saveVideo = async (e: FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;
    setMsg(null);
    const payload = {
      title: vidTitle.trim(),
      description: vidDesc.trim() || 'Video tutorial del Área de Medicina Tradicional – SEDES Santa Cruz.',
      video_url: vidUrl.trim(),
      platform: 'YouTube',
      category: vidCat.trim() || 'Capacitación',
      source_institution: 'Área de Medicina Tradicional – SEDES Santa Cruz',
      status: 'published',
    };
    const { error } = vidEditId
      ? await supabase.from('educational_videos').update(payload).eq('id', vidEditId)
      : await supabase.from('educational_videos').insert({ ...payload, published_date: new Date().toISOString().slice(0, 10) });
    if (error) setMsg({ tone: 'danger', text: error.message });
    else {
      setVidEditId(null);
      setVidTitle('');
      setVidDesc('');
      setVidUrl('');
      setMsg({ tone: 'ok', text: vidEditId ? 'Video actualizado en tiempo real.' : 'Video tutorial publicado en tiempo real.' });
      onChanged();
    }
  };

  const saveNotice = async (e: FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;
    setMsg(null);
    const payload = {
      title: notTitle.trim(),
      type: notType,
      summary: notSummary.trim() || notTitle.trim(),
      body: notBody.trim() || notSummary.trim() || notTitle.trim(),
      url: notUrl.trim() || null,
      status: 'published',
      updated_by: userId,
    };
    const { error } = notEditId
      ? await supabase.from('content_items').update(payload).eq('id', notEditId)
      : await supabase.from('content_items').insert({
          ...payload,
          slug: `${slugifyFile(notTitle)}-${Date.now().toString(36)}`,
          created_by: userId,
        });
    if (error) setMsg({ tone: 'danger', text: error.message });
    else {
      setNotEditId(null);
      setNotTitle('');
      setNotSummary('');
      setNotBody('');
      setNotUrl('');
      setMsg({ tone: 'ok', text: notEditId ? 'Aviso actualizado en tiempo real.' : 'Aviso publicado en tiempo real.' });
      onChanged();
    }
  };

  const removeRow = async (table: 'department_activities' | 'educational_videos' | 'content_items', id: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) setMsg({ tone: 'danger', text: error.message });
    else {
      setMsg({ tone: 'ok', text: 'Registro eliminado en tiempo real.' });
      onChanged();
    }
  };

  const NOTICE_TYPE_LABELS: Record<string, string> = {
    notice: 'Comunicado',
    news: 'Noticia',
    banner: 'Aviso destacado',
    event: 'Convocatoria',
  };

  return (
    <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
      <div className="chip-row" role="group" aria-label="Tipo de contenido dinámico">
        <button type="button" className={`filter-chip${sub === 'activities' ? ' is-active' : ''}`} onClick={() => setSub('activities')}>
          Actividades ({activities.length})
        </button>
        <button type="button" className={`filter-chip${sub === 'videos' ? ' is-active' : ''}`} onClick={() => setSub('videos')}>
          Videos tutoriales ({videos.length})
        </button>
        <button type="button" className={`filter-chip${sub === 'notices' ? ' is-active' : ''}`} onClick={() => setSub('notices')}>
          Avisos y comunicados ({notices.length})
        </button>
      </div>

      {msg && (
        <div className="status-banner" data-tone={msg.tone === 'danger' ? 'danger' : undefined} role="status">
          <span>{msg.text}</span>
        </div>
      )}

      {sub === 'activities' && (
        <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
          <form className="surface-card" style={{ display: 'grid', gap: 'var(--space-3)' }} onSubmit={addActivity}>
            <h2 style={{ fontSize: 'var(--text-lg)' }}>Publicación rápida de actividad (usa Calendario para fotos y edición completa)</h2>
            <div className="contact-form-row">
              <div className="field">
                <label htmlFor="act-title">Título</label>
                <input id="act-title" className="input" required value={actTitle} onChange={(e) => setActTitle(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="act-date">Fecha</label>
                <input id="act-date" type="date" className="input" value={actDate} onChange={(e) => setActDate(e.target.value)} />
              </div>
            </div>
            <div className="contact-form-row">
              <div className="field">
                <label htmlFor="act-loc">Lugar / municipio</label>
                <input id="act-loc" className="input" placeholder="Ej: San Ignacio de Velasco" value={actLoc} onChange={(e) => setActLoc(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="act-sum">Resumen</label>
                <input id="act-sum" className="input" value={actSummary} onChange={(e) => setActSummary(e.target.value)} />
              </div>
            </div>
            <div>
              <button type="submit" className="btn btn-primary">
                <Plus size={15} aria-hidden="true" />
                <span>Publicar actividad</span>
              </button>
            </div>
          </form>

          <div className="surface-card" style={{ display: 'grid', gap: '0.6rem' }}>
            {activities.length === 0 ? (
              <p style={{ color: 'var(--ink-muted)', margin: 0 }}>Aún no hay actividades publicadas.</p>
            ) : (
              activities.map((a) => (
                <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.55rem' }}>
                  <div>
                    <strong>{a.title}</strong>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
                      {a.activity_date || 'Sin fecha'} · {a.location || 'Santa Cruz'}
                    </div>
                  </div>
                  <button type="button" className="map-mini-btn" onClick={() => void removeRow('department_activities', a.id)}>
                    <Trash2 size={13} aria-hidden="true" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {sub === 'videos' && (
        <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
          <form className="surface-card" style={{ display: 'grid', gap: 'var(--space-3)' }} onSubmit={saveVideo}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
              <h2 style={{ fontSize: 'var(--text-lg)', margin: 0 }}>{vidEditId ? 'Editar video tutorial' : 'Agregar video tutorial (YouTube)'}</h2>
              {vidEditId && (
                <button type="button" className="map-mini-btn" onClick={() => { setVidEditId(null); setVidTitle(''); setVidDesc(''); setVidUrl(''); }}>
                  <X size={13} aria-hidden="true" /> Cancelar
                </button>
              )}
            </div>
            <div className="contact-form-row">
              <div className="field">
                <label htmlFor="vid-title">Título del video</label>
                <input id="vid-title" className="input" required value={vidTitle} onChange={(e) => setVidTitle(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="vid-url">Enlace de YouTube</label>
                <input id="vid-url" type="url" className="input" required placeholder="https://youtu.be/..." value={vidUrl} onChange={(e) => setVidUrl(e.target.value)} />
              </div>
            </div>
            <div className="contact-form-row">
              <div className="field">
                <label htmlFor="vid-cat">Categoría</label>
                <input id="vid-cat" className="input" value={vidCat} onChange={(e) => setVidCat(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="vid-desc">Descripción breve</label>
                <input id="vid-desc" className="input" placeholder="¿Qué aprenderá el usuario en este video?" value={vidDesc} onChange={(e) => setVidDesc(e.target.value)} />
              </div>
            </div>
            <div>
              <button type="submit" className="btn btn-primary">
                {vidEditId ? <Save size={15} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
                <span>{vidEditId ? 'Guardar cambios' : 'Publicar video'}</span>
              </button>
            </div>
          </form>

          <div className="surface-card" style={{ display: 'grid', gap: '0.6rem' }}>
            {videos.map((v) => (
              <div key={v.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.55rem' }}>
                <div>
                  <strong>{v.title}</strong>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
                    {v.category || 'Tutorial'} · {v.video_url}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.35rem' }}>
                  <button
                    type="button"
                    className="map-mini-btn"
                    title="Editar video"
                    onClick={() => {
                      setVidEditId(v.id);
                      setVidTitle(v.title);
                      setVidUrl(v.video_url);
                      setVidCat(v.category || 'Capacitación');
                      setVidDesc(v.description || '');
                    }}
                  >
                    <Edit3 size={13} aria-hidden="true" />
                  </button>
                  <button type="button" className="map-mini-btn" onClick={() => void removeRow('educational_videos', v.id)}>
                    <Trash2 size={13} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {sub === 'notices' && (
        <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
          <form className="surface-card" style={{ display: 'grid', gap: 'var(--space-3)' }} onSubmit={saveNotice}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
              <h2 style={{ fontSize: 'var(--text-lg)', margin: 0 }}>{notEditId ? 'Editar aviso o comunicado' : 'Publicar aviso o comunicado'}</h2>
              {notEditId && (
                <button type="button" className="map-mini-btn" onClick={() => { setNotEditId(null); setNotTitle(''); setNotSummary(''); setNotBody(''); setNotUrl(''); }}>
                  <X size={13} aria-hidden="true" /> Cancelar
                </button>
              )}
            </div>
            <div className="contact-form-row">
              <div className="field">
                <label htmlFor="not-title">Título</label>
                <input id="not-title" className="input" required value={notTitle} onChange={(e) => setNotTitle(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="not-type">Tipo</label>
                <select id="not-type" className="input" value={notType} onChange={(e) => setNotType(e.target.value as 'notice' | 'news' | 'banner' | 'event')}>
                  <option value="notice">Comunicado</option>
                  <option value="event">Convocatoria</option>
                  <option value="news">Noticia</option>
                  <option value="banner">Aviso destacado</option>
                </select>
              </div>
            </div>
            <div className="contact-form-row">
              <div className="field">
                <label htmlFor="not-sum">Resumen</label>
                <input id="not-sum" className="input" value={notSummary} onChange={(e) => setNotSummary(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="not-url">Enlace externo (opcional)</label>
                <input id="not-url" type="url" className="input" placeholder="https://..." value={notUrl} onChange={(e) => setNotUrl(e.target.value)} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="not-body">Detalle completo (opcional)</label>
              <textarea id="not-body" rows={2} className="input" value={notBody} onChange={(e) => setNotBody(e.target.value)} />
            </div>
            <div>
              <button type="submit" className="btn btn-primary">
                {notEditId ? <Save size={15} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
                <span>{notEditId ? 'Guardar cambios' : 'Publicar aviso'}</span>
              </button>
            </div>
          </form>

          <div className="surface-card" style={{ display: 'grid', gap: '0.6rem' }}>
            {notices.length === 0 ? (
              <p style={{ color: 'var(--ink-muted)', margin: 0 }}>Sin avisos publicados todavía.</p>
            ) : (
              notices.map((n) => (
                <div key={n.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.55rem' }}>
                  <div>
                    <strong>{n.title}</strong>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>{NOTICE_TYPE_LABELS[n.type] || n.type}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    <button
                      type="button"
                      className="map-mini-btn"
                      title="Editar aviso"
                      onClick={() => {
                        setNotEditId(n.id);
                        setNotTitle(n.title);
                        setNotType((['notice', 'news', 'banner', 'event'].includes(n.type) ? n.type : 'notice') as 'notice' | 'news' | 'banner' | 'event');
                        setNotSummary(n.summary || '');
                        setNotBody(n.summary || '');
                        setNotUrl(n.url || '');
                      }}
                    >
                      <Edit3 size={13} aria-hidden="true" />
                    </button>
                    <button type="button" className="map-mini-btn" onClick={() => void removeRow('content_items', n.id)}>
                      <Trash2 size={13} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   3. CONSULTAS CIUDADANAS (Filtro, estado, notas y respuesta via email-manager)
   ========================================================================== */
export function AdminInquiriesPanel({
  inquiries,
  onChanged,
}: {
  inquiries: AdminInquiryRow[];
  onChanged: () => void;
}) {
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'danger'; text: string } | null>(null);

  const updateStatus = async (id: string, status: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    setBusyId(id);
    const { error } = await supabase.from('public_inquiries').update({ status }).eq('id', id);
    setBusyId(null);
    if (error) setMsg({ tone: 'danger', text: error.message });
    else {
      setMsg({ tone: 'ok', text: `Consulta marcada como "${status}".` });
      onChanged();
    }
  };

  const sendReply = async (inq: AdminInquiryRow) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    if (replyText.trim().length < 10) {
      setMsg({ tone: 'danger', text: 'La respuesta debe tener al menos 10 caracteres.' });
      return;
    }
    setBusyId(inq.id);
    setMsg(null);
    const { data, error } = await supabase.functions.invoke('email-manager', {
      body: {
        action: 'send_reply',
        inquiry_id: inq.id,
        reply_body: replyText.trim(),
        subject: `Re: ${inq.topic} — Área de Medicina Tradicional SEDES Santa Cruz`,
      },
    });
    setBusyId(null);
    if (error || (data && (data as { error?: string }).error)) {
      setMsg({
        tone: 'danger',
        text: (data as { error?: string })?.error || error?.message || 'No se pudo enviar la respuesta.',
      });
    } else {
      setReplyingId(null);
      setReplyText('');
      setMsg({ tone: 'ok', text: `Respuesta enviada a ${inq.sender_email}.` });
      onChanged();
    }
  };

  return (
    <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
      {msg && (
        <div className="status-banner" data-tone={msg.tone === 'danger' ? 'danger' : undefined} role="status">
          <span>{msg.text}</span>
        </div>
      )}

      {inquiries.length === 0 ? (
        <div className="surface-card">
          <p style={{ color: 'var(--ink-secondary)', margin: 0 }}>Sin consultas registradas.</p>
        </div>
      ) : (
        inquiries.map((inq) => (
          <article key={inq.id} className="surface-card" style={{ display: 'grid', gap: '0.6rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.5rem' }}>
              <strong>{inq.topic}</strong>
              <span className="plate-tag">{inq.status}</span>
            </div>
            <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--ink-secondary)' }}>
              {inq.message}
            </p>
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
              {inq.sender_name} ({inq.sender_email}) · {inq.municipality} ·{' '}
              {new Date(inq.created_at).toLocaleDateString('es-BO')}
            </span>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setReplyingId(replyingId === inq.id ? null : inq.id);
                  setReplyText('');
                }}
              >
                <Mail size={14} aria-hidden="true" />
                <span>Responder</span>
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={busyId === inq.id}
                onClick={() => void updateStatus(inq.id, 'answered')}
              >
                <CheckCircle2 size={14} aria-hidden="true" />
                <span>Marcar respondida</span>
              </button>
              <a
                href={`mailto:${encodeURIComponent(inq.sender_email)}?subject=${encodeURIComponent(`Re: ${inq.topic}`)}`}
                className="btn btn-ghost"
              >
                Abrir correo
              </a>
            </div>

            {replyingId === inq.id && (
              <div style={{ display: 'grid', gap: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
                <textarea
                  rows={4}
                  className="input"
                  placeholder="Escribe la respuesta oficial del Área de Medicina Tradicional..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                />
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={busyId === inq.id}
                    onClick={() => void sendReply(inq)}
                  >
                    <Send size={14} aria-hidden="true" />
                    <span>{busyId === inq.id ? 'Enviando…' : 'Enviar respuesta oficial'}</span>
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={() => setReplyingId(null)}>
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </article>
        ))
      )}
    </div>
  );
}

/* ==========================================================================
   4. FUENTES Y DIRECTORIO (news_sources + resumen 10 redes / 65 centros)
   ========================================================================== */
export function AdminSourcesPanel({
  sources,
  onChanged,
}: {
  sources: AdminSourceRow[];
  onChanged: () => void;
}) {
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [institution, setInstitution] = useState('');
  const [kind, setKind] = useState('Comunicado oficial');
  const [feedUrl, setFeedUrl] = useState('');
  const [msg, setMsg] = useState<{ tone: 'ok' | 'danger'; text: string } | null>(null);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;
    setMsg(null);
    const payload = {
      name: name.trim(),
      institution: institution.trim(),
      source_kind: kind,
      feed_url: feedUrl.trim(),
    };
    const { error } = editId
      ? await supabase.from('news_sources').update(payload).eq('id', editId)
      : await supabase.from('news_sources').insert({ ...payload, active: true });
    if (error) setMsg({ tone: 'danger', text: error.message });
    else {
      setEditId(null);
      setName('');
      setInstitution('');
      setFeedUrl('');
      setMsg({ tone: 'ok', text: editId ? 'Fuente actualizada en tiempo real.' : 'Fuente agregada en tiempo real a /comunidad.' });
      onChanged();
    }
  };

  const toggleActive = async (s: AdminSourceRow) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.from('news_sources').update({ active: !s.active }).eq('id', s.id);
    onChanged();
  };

  const deleteSource = async (id: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.from('news_sources').delete().eq('id', id);
    if (error) setMsg({ tone: 'danger', text: error.message });
    else {
      setMsg({ tone: 'ok', text: 'Fuente eliminada.' });
      onChanged();
    }
  };

  return (
    <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
      <form className="surface-card" style={{ display: 'grid', gap: 'var(--space-3)' }} onSubmit={handleSave}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: 'var(--text-lg)', margin: 0 }}>{editId ? 'Editar fuente verificable' : 'Nueva fuente verificable de noticias'}</h2>
          {editId && (
            <button type="button" className="map-mini-btn" onClick={() => { setEditId(null); setName(''); setInstitution(''); setFeedUrl(''); }}>
              <X size={13} aria-hidden="true" /> Cancelar
            </button>
          )}
        </div>
        <div className="contact-form-row">
          <div className="field">
            <label htmlFor="src-name">Nombre visible</label>
            <input id="src-name" className="input" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="src-inst">Institución</label>
            <input id="src-inst" className="input" required value={institution} onChange={(e) => setInstitution(e.target.value)} />
          </div>
        </div>
        <div className="contact-form-row">
          <div className="field">
            <label htmlFor="src-url">URL oficial</label>
            <input id="src-url" type="url" className="input" required placeholder="https://..." value={feedUrl} onChange={(e) => setFeedUrl(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="src-kind">Tipo</label>
            <select id="src-kind" className="input" value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="Comunicado oficial">Comunicado oficial</option>
              <option value="Publicación científica">Publicación científica</option>
              <option value="Noticia institucional">Noticia institucional</option>
              <option value="Noticia externa">Noticia externa</option>
            </select>
          </div>
        </div>
        {msg && (
          <div className="status-banner" data-tone={msg.tone === 'danger' ? 'danger' : undefined} role="status">
            <span>{msg.text}</span>
          </div>
        )}
        <div>
          <button type="submit" className="btn btn-primary">
            {editId ? <Save size={15} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
            <span>{editId ? 'Guardar cambios' : 'Agregar fuente'}</span>
          </button>
        </div>
      </form>

      <div className="surface-card" style={{ display: 'grid', gap: '0.6rem' }}>
        <h3 style={{ fontSize: 'var(--text-base)' }}>Fuentes registradas ({sources.length})</h3>
        {sources.map((s) => (
          <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.55rem' }}>
            <div>
              <strong>{s.name}</strong>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>{s.source_kind} · {s.institution}</div>
            </div>
            <div style={{ display: 'flex', gap: '0.35rem' }}>
              <button
                type="button"
                className="map-mini-btn"
                title="Editar fuente"
                onClick={() => {
                  setEditId(s.id);
                  setName(s.name);
                  setInstitution(s.institution);
                  setKind(s.source_kind);
                  setFeedUrl(s.feed_url);
                }}
              >
                <Edit3 size={13} aria-hidden="true" />
              </button>
              <button type="button" className="map-mini-btn" onClick={() => void toggleActive(s)}>
                {s.active ? 'Activa' : 'Pausada'}
              </button>
              <button type="button" className="map-mini-btn" onClick={() => void deleteSource(s.id)} title="Eliminar fuente">
                <Trash2 size={13} aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="surface-card" style={{ display: 'grid', gap: '0.4rem' }}>
        <span className="eyebrow">Directorio de Redes</span>
        <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--ink-secondary)' }}>
          Ahora puedes administrar las <strong>{HEALTH_NETWORKS.length} redes y sus centros</strong> en vivo desde la pestaña <strong>Centros</strong>.
        </p>
      </div>
    </div>
  );
}

/* ==========================================================================
   5. USUARIOS Y ROLES (profiles + invite-user solo superadmin)
   ========================================================================== */
export function AdminUsersPanel({
  profiles,
  currentRole,
  onChanged,
}: {
  profiles: AdminProfileRow[];
  currentRole: string;
  onChanged: () => void;
}) {
  const isSuper = ['superadmin', 'superadministrador'].includes(currentRole.toLowerCase());
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('editor');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'danger'; text: string } | null>(null);

  const handleInvite = async (e: FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;
    setBusy(true);
    setMsg(null);
    const { data, error } = await supabase.functions.invoke('invite-user', {
      body: { email: inviteEmail.trim().toLowerCase(), role: inviteRole },
    });
    setBusy(false);
    if (error || (data && (data as { error?: string }).error)) {
      setMsg({
        tone: 'danger',
        text: (data as { error?: string })?.error || error?.message || 'No se pudo invitar al usuario.',
      });
    } else {
      setInviteEmail('');
      setMsg({ tone: 'ok', text: (data as { message?: string })?.message || 'Invitación enviada.' });
      onChanged();
    }
  };

  return (
    <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
      {isSuper && (
        <form className="surface-card" style={{ display: 'grid', gap: 'var(--space-3)' }} onSubmit={handleInvite}>
          <h2 style={{ fontSize: 'var(--text-lg)' }}>Invitar miembro del equipo</h2>
          <div className="contact-form-row">
            <div className="field">
              <label htmlFor="inv-email">Correo institucional</label>
              <input id="inv-email" type="email" className="input" required value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="inv-role">Rol asignado</label>
              <select id="inv-role" className="input" value={inviteRole} onChange={(e) => setInviteRole(e.target.value)}>
                <option value="editor">Editor</option>
                <option value="admin">Administrador</option>
                <option value="viewer">Solo lectura</option>
                <option value="superadmin">Superadministrador</option>
              </select>
            </div>
          </div>
          {msg && (
            <div className="status-banner" data-tone={msg.tone === 'danger' ? 'danger' : undefined} role="status">
              <span>{msg.text}</span>
            </div>
          )}
          <div>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              <UserPlus size={15} aria-hidden="true" />
              <span>{busy ? 'Enviando…' : 'Enviar invitación'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="surface-card" style={{ overflowX: 'auto' }}>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Correo</th>
              <th>Rol</th>
              <th>Estado</th>
              <th>Alta</th>
            </tr>
          </thead>
          <tbody>
            {profiles.map((p) => (
              <tr key={p.id}>
                <td><strong>{p.email}</strong></td>
                <td><span className="plate-tag">{p.role}</span></td>
                <td>{p.active ? 'Activo' : 'Inactivo'}</td>
                <td className="mono-label">{new Date(p.created_at).toLocaleDateString('es-BO')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ==========================================================================
   6. AUDITORÍA (activity_log)
   ========================================================================== */
export function AdminAuditPanel({ logs }: { logs: AdminLogRow[] }) {
  return (
    <div className="surface-card" style={{ overflowX: 'auto' }}>
      {logs.length === 0 ? (
        <p style={{ color: 'var(--ink-secondary)', margin: 0 }}>
          No hay eventos registrados todavía en <code>activity_log</code>.
        </p>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Acción</th>
              <th>Entidad</th>
              <th>ID</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="mono-label">{new Date(l.created_at).toLocaleString('es-BO')}</td>
                <td><strong>{l.action}</strong></td>
                <td>{l.entity}</td>
                <td className="mono-label">{l.entity_id || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
