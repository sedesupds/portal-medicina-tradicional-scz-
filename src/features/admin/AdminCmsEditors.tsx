import { useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  EyeOff,
  Flower2,
  Globe2,
  HelpCircle,
  Hospital,
  ImagePlus,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { getSupabaseClient } from '../../lib/supabase';
import {
  DEFAULT_FAQS,
  DEFAULT_SITE_SETTINGS,
  refreshLivePortalStore,
  slugifySafe,
  uploadPortalImage,
  type FaqEntry,
  type LiveActivity,
  type LiveContentRow,
  type SiteSettings,
} from '../../lib/realtimeCms';
import {
  HERBARIUM_CATEGORY_LABELS,
  HERBARIUM_PLANTS,
  type HerbariumPlant,
} from '../../data/herbarium';
import { ATLAS_REGIONS, type AtlasRegion } from '../../data/atlas';
import { HEALTH_NETWORKS, type HealthNetworkRecord } from '../../data/healthNetworks';

function toMonthGrid(year: number, monthIdx: number): Array<Date | null> {
  const first = new Date(year, monthIdx, 1);
  const startDay = (first.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const cells: Array<Date | null> = [];
  for (let i = 0; i < startDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, monthIdx, d));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

function fmtIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function ImageUploadButton({
  folder,
  onUploaded,
  label = 'Subir foto real',
}: {
  folder: 'herbario' | 'actividades' | 'atlas' | 'portada' | 'general';
  onUploaded: (url: string) => void;
  label?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr('');
    setUploading(true);
    try {
      const { publicUrl } = await uploadPortalImage(file, folder);
      onUploaded(publicUrl);
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'No se pudo subir la imagen.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
      <label className="btn-secondary" style={{ cursor: uploading ? 'wait' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.84rem', padding: '0.42rem 0.78rem' }}>
        <ImagePlus size={15} />
        {uploading ? 'Subiendo...' : label}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFile}
          hidden
          disabled={uploading}
        />
      </label>
      {err && <span style={{ color: '#b91c1c', fontSize: '0.8rem' }}>{err}</span>}
    </div>
  );
}

/* =========================================================
 * 1. ACTIVIDADES Y CALENDARIO (CRUD + Edición + Foto Real)
 * ========================================================= */
export function AdminCalendarPanel({
  activities,
  onRefresh,
  notify,
}: {
  activities: LiveActivity[];
  onRefresh: () => void;
  notify: (msg: string, isErr?: boolean) => void;
}) {
  const [today] = useState(() => new Date());
  const [viewYear, setViewYear] = useState(() => today.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => today.getMonth());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [activityType, setActivityType] = useState('Feria / Jornada');
  const [activityDate, setActivityDate] = useState(fmtIsoDate(today));
  const [location, setLocation] = useState('Santa Cruz de la Sierra');
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [status, setStatus] = useState<'published' | 'draft' | 'archived'>('published');

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setActivityType('Feria / Jornada');
    setActivityDate(fmtIsoDate(new Date()));
    setLocation('Santa Cruz de la Sierra');
    setSummary('');
    setDescription('');
    setCoverUrl('');
    setVideoUrl('');
    setIsFeatured(false);
    setStatus('published');
  }

  function startEdit(a: LiveActivity) {
    setEditingId(a.id);
    setTitle(a.title);
    setActivityType(a.activity_type || 'Feria / Jornada');
    setActivityDate(a.activity_date || fmtIsoDate(today));
    setLocation(a.location || '');
    setSummary(a.summary || '');
    setDescription(a.description || '');
    setCoverUrl(a.cover_image_url || '');
    setVideoUrl(a.video_url || '');
    setIsFeatured(Boolean(a.is_featured));
    setStatus(a.status || 'published');
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || !title.trim()) return;
    setSaving(true);
    const payload = {
      title: title.trim(),
      activity_type: activityType.trim() || 'Actividad',
      activity_date: activityDate,
      location: location.trim() || 'Santa Cruz de la Sierra',
      summary: summary.trim() || null,
      description: description.trim() || summary.trim() || title.trim(),
      cover_image_url: coverUrl.trim() || null,
      video_url: videoUrl.trim() || null,
      is_featured: isFeatured,
      status,
    };
    const { error } = editingId
      ? await supabase.from('department_activities').update(payload).eq('id', editingId)
      : await supabase.from('department_activities').insert(payload);
    setSaving(false);
    if (error) return notify(error.message, true);
    notify(editingId ? 'Actividad actualizada en tiempo real.' : 'Actividad publicada en el calendario en tiempo real.');
    resetForm();
    onRefresh();
    void refreshLivePortalStore();
  }

  async function handleDelete(id: string) {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.from('department_activities').delete().eq('id', id);
    if (error) return notify(error.message, true);
    notify('Actividad eliminada.');
    if (editingId === id) resetForm();
    onRefresh();
    void refreshLivePortalStore();
  }

  const grid = useMemo(() => toMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const eventsByDay = useMemo(() => {
    const map = new Map<string, LiveActivity[]>();
    activities.forEach((a) => {
      const k = a.activity_date?.slice(0, 10) || '';
      if (!k) return;
      map.set(k, [...(map.get(k) || []), a]);
    });
    return map;
  }, [activities]);

  function moveMonth(delta: number) {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  }

  return (
    <div className="adm-grid-gap">
      <div className="adm-panel-card">
        <div className="adm-card-head">
          <div>
            <h3>{editingId ? 'Editar actividad del calendario' : 'Nueva actividad o evento en el calendario'}</h3>
            <p className="field-hint">Todo lo que guardes aquí aparece al instante en /comunidad y en la portada.</p>
          </div>
          {editingId && (
            <button type="button" className="btn-secondary" onClick={resetForm}>
              <X size={15} /> Cancelar edición
            </button>
          )}
        </div>

        <form onSubmit={handleSave} className="adm-form-grid">
          <div className="form-group">
            <label htmlFor="cal-title">Título del evento / actividad *</label>
            <input id="cal-title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej. Feria Departamental de Medicina Tradicional" />
          </div>
          <div className="form-group">
            <label htmlFor="cal-date">Fecha *</label>
            <input id="cal-date" type="date" required value={activityDate} onChange={(e) => setActivityDate(e.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="cal-type">Tipo de actividad</label>
            <select id="cal-type" value={activityType} onChange={(e) => setActivityType(e.target.value)}>
              <option value="Feria / Jornada">Feria / Jornada</option>
              <option value="Taller / Capacitación">Taller / Capacitación</option>
              <option value="Mesa técnica">Mesa técnica</option>
              <option value="Registro RUMETRAB">Registro RUMETRAB</option>
              <option value="Encuentro comunitario">Encuentro comunitario</option>
              <option value="Campaña de salud">Campaña de salud</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="cal-loc">Lugar / Red de Salud</label>
            <input id="cal-loc" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Municipio, plaza o centro de salud" />
          </div>
          <div className="form-group adm-col-span-2">
            <label htmlFor="cal-sum">Resumen breve</label>
            <input id="cal-sum" value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Una oración clara para la vista calendario" />
          </div>
          <div className="form-group adm-col-span-2">
            <label htmlFor="cal-desc">Descripción completa / horario / requisitos</label>
            <textarea id="cal-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Horarios, público objetivo, qué documentos llevar..." />
          </div>
          <div className="form-group">
            <label htmlFor="cal-cover">Foto de portada (URL o subida directa)</label>
            <input id="cal-cover" value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} placeholder="https://..." />
            <div style={{ marginTop: '0.45rem' }}>
              <ImageUploadButton folder="actividades" onUploaded={(u) => { setCoverUrl(u); notify('Foto subida al servidor.'); }} />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="cal-video">Video relacionado (opcional)</label>
            <input id="cal-video" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://youtube.com/..." />
            <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'center', marginTop: '0.6rem', flexWrap: 'wrap' }}>
              <select aria-label="Estado" value={status} onChange={(e) => setStatus(e.target.value as 'published' | 'draft' | 'archived')}>
                <option value="published">Publicado (visible en vivo)</option>
                <option value="draft">Borrador (oculto)</option>
                <option value="archived">Archivado</option>
              </select>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.86rem' }}>
                <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
                Destacar en portada
              </label>
            </div>
          </div>
          <div className="adm-col-span-2">
            <button type="submit" className="btn-primary" disabled={saving}>
              <Save size={16} />
              {saving ? 'Guardando...' : editingId ? 'Guardar cambios en vivo' : 'Publicar en calendario'}
            </button>
          </div>
        </form>
      </div>

      <div className="adm-panel-card">
        <div className="adm-card-head">
          <h3 style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
            <CalendarDays size={18} /> Calendario {MONTH_NAMES[viewMonth]} {viewYear}
          </h3>
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            <button type="button" className="btn-secondary" onClick={() => moveMonth(-1)} aria-label="Mes anterior"><ChevronLeft size={16} /></button>
            <button type="button" className="btn-secondary" onClick={() => { setViewYear(today.getFullYear()); setViewMonth(today.getMonth()); }}>Hoy</button>
            <button type="button" className="btn-secondary" onClick={() => moveMonth(1)} aria-label="Mes siguiente"><ChevronRight size={16} /></button>
          </div>
        </div>
        <div className="live-cal-grid">
          {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => (
            <div key={d} className="live-cal-head">{d}</div>
          ))}
          {grid.map((cell, idx) => {
            if (!cell) return <div key={`empty-${idx}`} className="live-cal-cell is-empty" />;
            const iso = fmtIsoDate(cell);
            const evs = eventsByDay.get(iso) || [];
            const isToday = iso === fmtIsoDate(today);
            return (
              <div
                key={iso}
                className={`live-cal-cell${isToday ? ' is-today' : ''}${evs.length ? ' has-event' : ''}`}
                onClick={() => {
                  if (!editingId) setActivityDate(iso);
                }}
              >
                <span className="live-cal-num">{cell.getDate()}</span>
                {evs.slice(0, 2).map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    className={`live-cal-chip${ev.status !== 'published' ? ' is-draft' : ''}`}
                    onClick={(e) => { e.stopPropagation(); startEdit(ev); }}
                    title={ev.title}
                  >
                    {ev.title}
                  </button>
                ))}
                {evs.length > 2 && <span className="live-cal-more">+{evs.length - 2} más</span>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="adm-panel-card">
        <h3>Listado de actividades ({activities.length})</h3>
        {!activities.length ? (
          <p className="field-hint">Aún no hay actividades cargadas. Crea la primera arriba y aparecerá al instante en el portal.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr><th>Fecha</th><th>Actividad</th><th>Lugar</th><th>Estado</th><th>Acciones</th></tr>
              </thead>
              <tbody>
                {activities.map((a) => (
                  <tr key={a.id}>
                    <td>{a.activity_date}</td>
                    <td><strong>{a.title}</strong><div className="field-hint">{a.activity_type}{a.is_featured ? ' · Destacada' : ''}</div></td>
                    <td>{a.location}</td>
                    <td><span className={`adm-badge ${a.status === 'published' ? 'is-ok' : 'is-muted'}`}>{a.status === 'published' ? 'Publicado' : a.status === 'draft' ? 'Borrador' : 'Archivado'}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <button type="button" className="btn-secondary" onClick={() => startEdit(a)}><Edit3 size={14} /> Editar</button>
                        <button type="button" className="btn-secondary" onClick={() => handleDelete(a.id)} aria-label="Eliminar"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================
 * 2. HERBARIO DIGITAL (Editar las 16 + Agregar nuevas + Foto real)
 * ========================================================= */
export function AdminHerbariumPanel({
  contentItems,
  onRefresh,
  notify,
}: {
  contentItems: LiveContentRow[];
  onRefresh: () => void;
  notify: (msg: string, isErr?: boolean) => void;
}) {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<HerbariumPlant | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draftHidden, setDraftHidden] = useState(false);

  const overridesBySlug = useMemo(() => {
    const m = new Map<string, LiveContentRow>();
    contentItems.filter((i) => i.type === 'plant' && i.slug).forEach((r) => m.set(r.slug!, r));
    return m;
  }, [contentItems]);

  const allPlants = useMemo(() => {
    const out: Array<{ plant: HerbariumPlant; row?: LiveContentRow; isCustom?: boolean }> = [];
    const consumed = new Set<string>();
    for (const base of HERBARIUM_PLANTS) {
      const slug = `plant:${base.id}`;
      const row = overridesBySlug.get(slug);
      if (row) {
        consumed.add(slug);
        const m = (row.metadata || {}) as Partial<HerbariumPlant>;
        out.push({
          row,
          plant: {
            ...base,
            commonName: row.title || base.commonName,
            scientificName: m.scientificName || base.scientificName,
            family: m.family || base.family,
            imageUrl: m.imageUrl || base.imageUrl,
            botanicalDescription: m.botanicalDescription || base.botanicalDescription,
            geographicDistribution: m.geographicDistribution || base.geographicDistribution,
            region: m.region || base.region,
            peoples: m.peoples || base.peoples,
            partUsed: m.partUsed || base.partUsed,
            preparation: m.preparation || base.preparation,
            traditionalUse: row.body || m.traditionalUse || base.traditionalUse,
            categories: Array.isArray(m.categories) ? m.categories : base.categories,
            scientificEvidence: m.scientificEvidence || base.scientificEvidence,
            clinicalEvidence: m.clinicalEvidence || base.clinicalEvidence,
            precautions: m.precautions || base.precautions,
            sourceTitle: m.sourceTitle || base.sourceTitle,
            sourceUrl: row.url || m.sourceUrl || base.sourceUrl,
          },
        });
      } else {
        out.push({ plant: base });
      }
    }
    for (const [slug, row] of overridesBySlug.entries()) {
      if (consumed.has(slug)) continue;
      const m = (row.metadata || {}) as Partial<HerbariumPlant>;
      out.push({
        row,
        isCustom: true,
        plant: {
          id: slug.replace(/^plant:/, ''),
          commonName: row.title,
          scientificName: m.scientificName || '',
          family: m.family || '',
          imageUrl: m.imageUrl || '/assets/images/flora/copaibo.webp',
          botanicalDescription: m.botanicalDescription || row.summary,
          geographicDistribution: m.geographicDistribution || 'Santa Cruz, Bolivia',
          region: m.region || 'Santa Cruz',
          peoples: m.peoples || '',
          partUsed: m.partUsed || '',
          preparation: m.preparation || '',
          traditionalUse: row.body || row.summary,
          categories: Array.isArray(m.categories) ? m.categories : ['respiratorio'],
          scientificEvidence: m.scientificEvidence || '',
          clinicalEvidence: m.clinicalEvidence || '',
          precautions: m.precautions || '',
          sourceTitle: m.sourceTitle || 'SEDES Santa Cruz',
          sourceUrl: row.url || '',
        },
      });
    }
    const q = search.trim().toLowerCase();
    return q
      ? out.filter((x) => `${x.plant.commonName} ${x.plant.scientificName} ${x.plant.region}`.toLowerCase().includes(q))
      : out;
  }, [overridesBySlug, search]);

  function openNew() {
    setIsNew(true);
    setDraftHidden(false);
    setEditing({
      id: `especie-${Date.now().toString(36)}`,
      commonName: '',
      scientificName: '',
      family: '',
      imageUrl: '/assets/images/flora/copaibo.webp',
      botanicalDescription: '',
      geographicDistribution: 'Santa Cruz, Bolivia',
      region: 'Bosque Chiquitano',
      peoples: '',
      partUsed: '',
      preparation: '',
      traditionalUse: '',
      categories: ['respiratorio'],
      scientificEvidence: '',
      clinicalEvidence: '',
      precautions: 'Consulte con personal de salud antes de usar en embarazo, lactancia o niños pequeños.',
      sourceTitle: 'Área de Medicina Tradicional · SEDES Santa Cruz',
      sourceUrl: '',
    });
  }

  function openEdit(plant: HerbariumPlant, row?: LiveContentRow) {
    setIsNew(false);
    setDraftHidden(row?.status === 'draft');
    setEditing({ ...plant });
  }

  async function savePlant(e: React.FormEvent) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || !editing || !editing.commonName.trim()) return;
    setSaving(true);
    const slug = `plant:${slugifySafe(editing.id) || `especie-${Date.now()}`}`;
    const existing = overridesBySlug.get(slug);
    const payload = {
      slug,
      title: editing.commonName.trim(),
      type: 'plant',
      summary: editing.botanicalDescription.slice(0, 240) || editing.scientificName,
      body: editing.traditionalUse,
      url: editing.sourceUrl || null,
      status: draftHidden ? 'draft' : 'published',
      sort_order: existing?.sort_order ?? 100,
      metadata: {
        scientificName: editing.scientificName,
        family: editing.family,
        imageUrl: editing.imageUrl,
        botanicalDescription: editing.botanicalDescription,
        geographicDistribution: editing.geographicDistribution,
        region: editing.region,
        peoples: editing.peoples,
        partUsed: editing.partUsed,
        preparation: editing.preparation,
        traditionalUse: editing.traditionalUse,
        categories: editing.categories,
        scientificEvidence: editing.scientificEvidence,
        clinicalEvidence: editing.clinicalEvidence,
        precautions: editing.precautions,
        sourceTitle: editing.sourceTitle,
        sourceUrl: editing.sourceUrl,
      },
    };
    const { error } = existing
      ? await supabase.from('content_items').update(payload).eq('id', existing.id)
      : await supabase.from('content_items').insert(payload);
    setSaving(false);
    if (error) return notify(error.message, true);
    notify(isNew ? 'Planta agregada al Herbario en tiempo real.' : 'Ficha del Herbario actualizada en tiempo real.');
    setEditing(null);
    onRefresh();
    void refreshLivePortalStore();
  }

  async function revertPlant(rowId: string) {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.from('content_items').delete().eq('id', rowId);
    if (error) return notify(error.message, true);
    notify('Ficha restaurada / eliminada.');
    onRefresh();
    void refreshLivePortalStore();
  }

  function toggleCategory(cat: string) {
    if (!editing) return;
    const has = editing.categories.includes(cat);
    setEditing({
      ...editing,
      categories: has ? editing.categories.filter((c) => c !== cat) : [...editing.categories, cat],
    });
  }

  return (
    <div className="adm-grid-gap">
      {editing && (
        <div className="adm-panel-card">
          <div className="adm-card-head">
            <h3>{isNew ? 'Agregar nueva planta al Herbario' : `Editar: ${editing.commonName}`}</h3>
            <button type="button" className="btn-secondary" onClick={() => setEditing(null)}><X size={15} /> Cerrar</button>
          </div>
          <form onSubmit={savePlant} className="adm-form-grid">
            <div className="form-group">
              <label>Nombre común *</label>
              <input required value={editing.commonName} onChange={(e) => setEditing({ ...editing, commonName: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Nombre científico</label>
              <input value={editing.scientificName} onChange={(e) => setEditing({ ...editing, scientificName: e.target.value })} placeholder="Ej. Copaifera langsdorffii Desf." />
            </div>
            <div className="form-group">
              <label>Familia botánica</label>
              <input value={editing.family} onChange={(e) => setEditing({ ...editing, family: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Región / Ecosistema</label>
              <input value={editing.region} onChange={(e) => setEditing({ ...editing, region: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Pueblos indígenas / comunidades</label>
              <input value={editing.peoples} onChange={(e) => setEditing({ ...editing, peoples: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Parte utilizada</label>
              <input value={editing.partUsed} onChange={(e) => setEditing({ ...editing, partUsed: e.target.value })} />
            </div>
            <div className="form-group adm-col-span-2">
              <label>Fotografía real de la planta (subir desde tu dispositivo o pegar URL)</label>
              <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <img src={editing.imageUrl} alt={editing.commonName} style={{ width: 96, height: 72, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border-subtle)' }} />
                <div style={{ flex: 1, minWidth: 220 }}>
                  <input value={editing.imageUrl} onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })} />
                  <div style={{ marginTop: '0.45rem' }}>
                    <ImageUploadButton folder="herbario" label="Subir foto real" onUploaded={(u) => { setEditing({ ...editing, imageUrl: u }); notify('Foto real subida.'); }} />
                  </div>
                </div>
              </div>
            </div>
            <div className="form-group adm-col-span-2">
              <label>Categorías de uso</label>
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                {Object.entries(HERBARIUM_CATEGORY_LABELS).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    className={`filter-chip${editing.categories.includes(k) ? ' is-active' : ''}`}
                    onClick={() => toggleCategory(k)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
            <div className="form-group adm-col-span-2">
              <label>Descripción botánica</label>
              <textarea rows={2} value={editing.botanicalDescription} onChange={(e) => setEditing({ ...editing, botanicalDescription: e.target.value })} />
            </div>
            <div className="form-group adm-col-span-2">
              <label>Uso tradicional</label>
              <textarea rows={2} value={editing.traditionalUse} onChange={(e) => setEditing({ ...editing, traditionalUse: e.target.value })} />
            </div>
            <div className="form-group adm-col-span-2">
              <label>Preparación</label>
              <textarea rows={2} value={editing.preparation} onChange={(e) => setEditing({ ...editing, preparation: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Evidencia científica / clínica</label>
              <textarea rows={2} value={editing.scientificEvidence} onChange={(e) => setEditing({ ...editing, scientificEvidence: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Precauciones</label>
              <textarea rows={2} value={editing.precautions} onChange={(e) => setEditing({ ...editing, precautions: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Fuente / Referencia</label>
              <input value={editing.sourceTitle} onChange={(e) => setEditing({ ...editing, sourceTitle: e.target.value })} />
            </div>
            <div className="form-group">
              <label>URL de la fuente</label>
              <input value={editing.sourceUrl} onChange={(e) => setEditing({ ...editing, sourceUrl: e.target.value })} />
            </div>
            <div className="adm-col-span-2" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.88rem' }}>
                <input type="checkbox" checked={draftHidden} onChange={(e) => setDraftHidden(e.target.checked)} />
                Ocultar temporalmente en el Herbario público
              </label>
              <button type="submit" className="btn-primary" disabled={saving}>
                <Save size={16} /> {saving ? 'Guardando...' : 'Guardar en vivo'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="adm-panel-card">
        <div className="adm-card-head">
          <div>
            <h3 style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <Flower2 size={18} /> Herbario Digital ({allPlants.length} especies)
            </h3>
            <p className="field-hint">Edita cualquiera de las 16 especies o agrega nuevas con foto real. Los cambios se reflejan al instante en /herbario.</p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <input
              placeholder="Buscar planta..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ maxWidth: 200 }}
            />
            <button type="button" className="btn-primary" onClick={openNew}><Plus size={16} /> Nueva especie</button>
          </div>
        </div>
        <div className="adm-herb-grid">
          {allPlants.map(({ plant, row, isCustom }) => (
            <article key={plant.id} className={`adm-herb-card${row?.status === 'draft' ? ' is-draft' : ''}`}>
              <img src={plant.imageUrl} alt={plant.commonName} loading="lazy" />
              <div className="adm-herb-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.35rem', alignItems: 'flex-start' }}>
                  <strong>{plant.commonName}</strong>
                  {row && <span className={`adm-badge ${row.status === 'draft' ? 'is-muted' : 'is-ok'}`}>{row.status === 'draft' ? 'Oculta' : isCustom ? 'Nueva' : 'Editada'}</span>}
                </div>
                <em className="field-hint">{plant.scientificName}</em>
                <span className="field-hint">{plant.region}</span>
                <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.5rem' }}>
                  <button type="button" className="btn-secondary" onClick={() => openEdit(plant, row)}><Edit3 size={14} /> Editar</button>
                  {row && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => revertPlant(row.id)}
                      title={isCustom ? 'Eliminar especie nueva' : 'Restaurar versión original'}
                    >
                      {isCustom ? <Trash2 size={14} /> : <RotateCcw size={14} />}
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

/* =========================================================
 * 3. PORTADA, ATLAS (4 REGIONES) Y FAQS EN TIEMPO REAL
 * ========================================================= */
export function AdminSiteAtlasFaqPanel({
  contentItems,
  siteSettings,
  onRefresh,
  notify,
}: {
  contentItems: LiveContentRow[];
  siteSettings: SiteSettings;
  onRefresh: () => void;
  notify: (msg: string, isErr?: boolean) => void;
}) {
  const [sub, setSub] = useState<'site' | 'atlas' | 'faqs'>('site');
  const [form, setForm] = useState<SiteSettings>(siteSettings);
  const [ribbonText, setRibbonText] = useState(siteSettings.ribbonPhrases.join('\n'));
  const [saving, setSaving] = useState(false);

  // Atlas editor state
  const [editingRegion, setEditingRegion] = useState<AtlasRegion | null>(null);

  // FAQ editor state
  const [editingFaq, setEditingFaq] = useState<FaqEntry | null>(null);

  async function saveSite(e: React.FormEvent) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;
    setSaving(true);
    const existing = contentItems.find((i) => i.type === 'page_config' && i.slug === 'site-settings');
    const ribbonPhrases = ribbonText.split('\n').map((s) => s.trim()).filter(Boolean);
    const payload = {
      slug: 'site-settings',
      title: 'Configuración en vivo — Área de Medicina Tradicional',
      type: 'page_config',
      summary: form.heroSubtitle.slice(0, 200),
      body: form.heroTitle,
      status: 'published',
      sort_order: 1,
      metadata: { ...form, ribbonPhrases: ribbonPhrases.length ? ribbonPhrases : DEFAULT_SITE_SETTINGS.ribbonPhrases },
    };
    const { error } = existing
      ? await supabase.from('content_items').update(payload).eq('id', existing.id)
      : await supabase.from('content_items').insert(payload);
    setSaving(false);
    if (error) return notify(error.message, true);
    notify('Portada, cintillo y datos de contacto actualizados en tiempo real.');
    onRefresh();
    void refreshLivePortalStore();
  }

  async function saveAtlas(e: React.FormEvent) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || !editingRegion) return;
    setSaving(true);
    const slug = `atlas:${editingRegion.id}`;
    const existing = contentItems.find((i) => i.type === 'section' && i.slug === slug);
    const payload = {
      slug,
      title: editingRegion.title,
      type: 'section',
      summary: editingRegion.subtitle,
      body: editingRegion.storyLead,
      status: 'published',
      sort_order: Number(editingRegion.index) || 1,
      metadata: {
        peoples: editingRegion.peoples,
        language: editingRegion.language,
        ecosystem: editingRegion.ecosystem,
        territoryDetail: editingRegion.territoryDetail,
        knowledgeDetail: editingRegion.knowledgeDetail,
        safciNote: editingRegion.safciNote,
        heroImage: editingRegion.heroImage,
        municipalities: editingRegion.municipalities,
      },
    };
    const { error } = existing
      ? await supabase.from('content_items').update(payload).eq('id', existing.id)
      : await supabase.from('content_items').insert(payload);
    setSaving(false);
    if (error) return notify(error.message, true);
    notify(`Región ${editingRegion.shortName} actualizada en tiempo real.`);
    setEditingRegion(null);
    onRefresh();
    void refreshLivePortalStore();
  }

  const allFaqs = useMemo(() => {
    const faqRows = contentItems.filter((i) => i.type === 'faq');
    const bySlug = new Map<string, LiveContentRow>();
    const custom: Array<{ faq: FaqEntry; row: LiveContentRow; isDefault?: boolean }> = [];
    faqRows.forEach((r) => {
      if (r.slug?.startsWith('default-faq-')) bySlug.set(r.slug, r);
      else custom.push({
        row: r,
        faq: {
          id: r.id,
          question: r.title,
          answer: r.body || r.summary,
          category: ((r.metadata || {}) as { category?: string }).category || 'General',
          sortOrder: r.sort_order,
          status: r.status,
        },
      });
    });
    const out: Array<{ faq: FaqEntry; row?: LiveContentRow; isDefault?: boolean }> = DEFAULT_FAQS.map((def) => {
      const ov = bySlug.get(def.id);
      if (!ov) return { faq: def, isDefault: true };
      return {
        isDefault: true,
        row: ov,
        faq: {
          id: def.id,
          question: ov.title || def.question,
          answer: ov.body || ov.summary || def.answer,
          category: ((ov.metadata || {}) as { category?: string }).category || def.category,
          sortOrder: ov.sort_order ?? def.sortOrder,
          status: ov.status,
          isOverride: true,
        },
      };
    });
    return [...out, ...custom];
  }, [contentItems]);

  async function saveFaq(e: React.FormEvent) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || !editingFaq || !editingFaq.question.trim()) return;
    setSaving(true);
    const isDefSlug = editingFaq.id.startsWith('default-faq-');
    const existing = isDefSlug
      ? contentItems.find((i) => i.type === 'faq' && i.slug === editingFaq.id)
      : contentItems.find((i) => i.type === 'faq' && i.id === editingFaq.id);
    const payload = {
      slug: isDefSlug ? editingFaq.id : existing?.slug || `faq-${Date.now().toString(36)}`,
      title: editingFaq.question.trim(),
      type: 'faq',
      summary: editingFaq.answer.trim().slice(0, 180),
      body: editingFaq.answer.trim(),
      status: editingFaq.status,
      sort_order: editingFaq.sortOrder || 100,
      metadata: { category: editingFaq.category.trim() || 'General' },
    };
    const { error } = existing
      ? await supabase.from('content_items').update(payload).eq('id', existing.id)
      : await supabase.from('content_items').insert(payload);
    setSaving(false);
    if (error) return notify(error.message, true);
    notify('Pregunta frecuente actualizada en tiempo real.');
    setEditingFaq(null);
    onRefresh();
    void refreshLivePortalStore();
  }

  async function deleteFaqRow(rowId: string) {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.from('content_items').delete().eq('id', rowId);
    if (error) return notify(error.message, true);
    notify('Pregunta eliminada / restaurada.');
    onRefresh();
    void refreshLivePortalStore();
  }

  return (
    <div className="adm-grid-gap">
      <div className="chip-row">
        <button type="button" className={`filter-chip${sub === 'site' ? ' is-active' : ''}`} onClick={() => setSub('site')}>
          <Sparkles size={14} /> Portada y Contacto
        </button>
        <button type="button" className={`filter-chip${sub === 'atlas' ? ' is-active' : ''}`} onClick={() => setSub('atlas')}>
          <Globe2 size={14} /> Atlas Territorial (4)
        </button>
        <button type="button" className={`filter-chip${sub === 'faqs' ? ' is-active' : ''}`} onClick={() => setSub('faqs')}>
          <HelpCircle size={14} /> Preguntas Frecuentes
        </button>
      </div>

      {sub === 'site' && (
        <form onSubmit={saveSite} className="adm-panel-card adm-form-grid">
          <div className="adm-col-span-2">
            <h3>Editar portada, banner y datos institucionales en tiempo real</h3>
            <p className="field-hint">Cualquier cambio se actualiza inmediatamente para todos los visitantes conectados.</p>
          </div>
          <div className="form-group adm-col-span-2">
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <input
                type="checkbox"
                checked={form.announcementEnabled}
                onChange={(e) => setForm({ ...form, announcementEnabled: e.target.checked })}
              />
              Activar franja de anuncio urgente en la parte superior del portal
            </label>
          </div>
          {form.announcementEnabled && (
            <>
              <div className="form-group">
                <label>Texto del anuncio en vivo</label>
                <input value={form.announcementText} onChange={(e) => setForm({ ...form, announcementText: e.target.value })} placeholder="Ej. Inscripciones RUMETRAB abiertas en Red Este este viernes." />
              </div>
              <div className="form-group">
                <label>Enlace del anuncio</label>
                <input value={form.announcementLink} onChange={(e) => setForm({ ...form, announcementLink: e.target.value })} placeholder="/comunidad" />
              </div>
            </>
          )}
          <div className="form-group adm-col-span-2">
            <label>Antetítulo (eyebrow)</label>
            <input value={form.heroEyebrow} onChange={(e) => setForm({ ...form, heroEyebrow: e.target.value })} />
          </div>
          <div className="form-group adm-col-span-2">
            <label>Título principal de portada</label>
            <input value={form.heroTitle} onChange={(e) => setForm({ ...form, heroTitle: e.target.value })} />
          </div>
          <div className="form-group adm-col-span-2">
            <label>Subtítulo de portada</label>
            <textarea rows={2} value={form.heroSubtitle} onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })} />
          </div>
          <div className="form-group adm-col-span-2">
            <label>Frases del cintillo cultural (una por línea)</label>
            <textarea rows={4} value={ribbonText} onChange={(e) => setRibbonText(e.target.value)} />
          </div>
          <div className="form-group">
            <label>KPI Provincias</label>
            <input value={form.kpiProvinces} onChange={(e) => setForm({ ...form, kpiProvinces: e.target.value })} />
          </div>
          <div className="form-group">
            <label>KPI Centros de salud</label>
            <input value={form.kpiCenters} onChange={(e) => setForm({ ...form, kpiCenters: e.target.value })} />
          </div>
          <div className="form-group">
            <label>KPI Especies del Herbario</label>
            <input value={form.kpiSpecies} onChange={(e) => setForm({ ...form, kpiSpecies: e.target.value })} />
          </div>
          <div className="form-group">
            <label>KPI Requisitos RUMETRAB</label>
            <input value={form.kpiRequirements} onChange={(e) => setForm({ ...form, kpiRequirements: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Horario institucional</label>
            <input value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Correo institucional</label>
            <input value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Teléfono / WhatsApp (opcional)</label>
            <input value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} placeholder="Ej. +591 ..." />
          </div>
          <div className="form-group">
            <label>Enlace de Google Maps</label>
            <input value={form.mapsUrl} onChange={(e) => setForm({ ...form, mapsUrl: e.target.value })} />
          </div>
          <div className="form-group adm-col-span-2">
            <label>Cita cultural de la sección «Nuestras raíces. Nuestra gente.»</label>
            <textarea rows={2} value={form.pullQuote} onChange={(e) => setForm({ ...form, pullQuote: e.target.value })} />
          </div>
          <div className="adm-col-span-2">
            <button type="submit" className="btn-primary" disabled={saving}>
              <Save size={16} /> {saving ? 'Guardando...' : 'Publicar cambios en tiempo real'}
            </button>
          </div>
        </form>
      )}

      {sub === 'atlas' && (
        <div className="adm-grid-gap">
          {editingRegion && (
            <form onSubmit={saveAtlas} className="adm-panel-card adm-form-grid">
              <div className="adm-col-span-2 adm-card-head">
                <h3>Editando Atlas: {editingRegion.shortName}</h3>
                <button type="button" className="btn-secondary" onClick={() => setEditingRegion(null)}><X size={15} /> Cerrar</button>
              </div>
              <div className="form-group">
                <label>Título</label>
                <input value={editingRegion.title} onChange={(e) => setEditingRegion({ ...editingRegion, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Subtítulo</label>
                <input value={editingRegion.subtitle} onChange={(e) => setEditingRegion({ ...editingRegion, subtitle: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Pueblos</label>
                <input value={editingRegion.peoples} onChange={(e) => setEditingRegion({ ...editingRegion, peoples: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Lenguas</label>
                <input value={editingRegion.language} onChange={(e) => setEditingRegion({ ...editingRegion, language: e.target.value })} />
              </div>
              <div className="form-group adm-col-span-2">
                <label>Foto de la región</label>
                <input value={editingRegion.heroImage} onChange={(e) => setEditingRegion({ ...editingRegion, heroImage: e.target.value })} />
                <div style={{ marginTop: '0.45rem' }}>
                  <ImageUploadButton folder="atlas" onUploaded={(u) => setEditingRegion({ ...editingRegion, heroImage: u })} />
                </div>
              </div>
              <div className="form-group adm-col-span-2">
                <label>Relato principal</label>
                <textarea rows={2} value={editingRegion.storyLead} onChange={(e) => setEditingRegion({ ...editingRegion, storyLead: e.target.value })} />
              </div>
              <div className="form-group adm-col-span-2">
                <label>Detalle territorial</label>
                <textarea rows={2} value={editingRegion.territoryDetail} onChange={(e) => setEditingRegion({ ...editingRegion, territoryDetail: e.target.value })} />
              </div>
              <div className="form-group adm-col-span-2">
                <label>Saberes ancestrales y normativa SAFCI</label>
                <textarea rows={2} value={editingRegion.knowledgeDetail} onChange={(e) => setEditingRegion({ ...editingRegion, knowledgeDetail: e.target.value })} />
              </div>
              <div className="adm-col-span-2">
                <button type="submit" className="btn-primary" disabled={saving}><Save size={16} /> Guardar región en vivo</button>
              </div>
            </form>
          )}
          <div className="adm-herb-grid">
            {ATLAS_REGIONS.map((reg) => {
              const ov = contentItems.find((i) => i.type === 'section' && i.slug === `atlas:${reg.id}`);
              const merged = ov ? { ...reg, title: ov.title, subtitle: ov.summary, storyLead: ov.body, ...((ov.metadata || {}) as Partial<AtlasRegion>) } : reg;
              return (
                <article key={reg.id} className="adm-herb-card">
                  <img src={merged.heroImage} alt={merged.shortName} />
                  <div className="adm-herb-body">
                    <strong>{merged.shortName}</strong>
                    <span className="field-hint">{merged.language}</span>
                    <button type="button" className="btn-secondary" style={{ marginTop: '0.5rem' }} onClick={() => setEditingRegion({ ...merged })}>
                      <Edit3 size={14} /> Editar región
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {sub === 'faqs' && (
        <div className="adm-grid-gap">
          {editingFaq && (
            <form onSubmit={saveFaq} className="adm-panel-card adm-form-grid">
              <div className="adm-col-span-2 adm-card-head">
                <h3>Editar pregunta frecuente</h3>
                <button type="button" className="btn-secondary" onClick={() => setEditingFaq(null)}><X size={15} /> Cerrar</button>
              </div>
              <div className="form-group adm-col-span-2">
                <label>Pregunta *</label>
                <input required value={editingFaq.question} onChange={(e) => setEditingFaq({ ...editingFaq, question: e.target.value })} />
              </div>
              <div className="form-group adm-col-span-2">
                <label>Respuesta *</label>
                <textarea rows={3} required value={editingFaq.answer} onChange={(e) => setEditingFaq({ ...editingFaq, answer: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Categoría</label>
                <input value={editingFaq.category} onChange={(e) => setEditingFaq({ ...editingFaq, category: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Estado</label>
                <select value={editingFaq.status} onChange={(e) => setEditingFaq({ ...editingFaq, status: e.target.value as 'published' | 'draft' })}>
                  <option value="published">Publicada</option>
                  <option value="draft">Oculta</option>
                </select>
              </div>
              <div className="adm-col-span-2">
                <button type="submit" className="btn-primary" disabled={saving}><Save size={16} /> Guardar FAQ en vivo</button>
              </div>
            </form>
          )}
          <div className="adm-panel-card">
            <div className="adm-card-head">
              <h3>Preguntas Frecuentes ({allFaqs.length})</h3>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setEditingFaq({ id: `new-${Date.now()}`, question: '', answer: '', category: 'RUMETRAB', sortOrder: 100, status: 'published' })}
              >
                <Plus size={16} /> Nueva pregunta
              </button>
            </div>
            <div className="adm-faq-list">
              {allFaqs.map(({ faq, row, isDefault }) => (
                <div key={faq.id} className="adm-faq-row">
                  <div>
                    <strong>{faq.question}</strong>
                    <p className="field-hint">{faq.answer}</p>
                    <span className={`adm-badge ${faq.status === 'published' ? 'is-ok' : 'is-muted'}`}>{faq.category} · {faq.status === 'published' ? 'Visible' : 'Oculta'}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.35rem', flexShrink: 0 }}>
                    <button type="button" className="btn-secondary" onClick={() => setEditingFaq({ ...faq })}><Edit3 size={14} /></button>
                    {row && (
                      <button type="button" className="btn-secondary" onClick={() => deleteFaqRow(row.id)} title={isDefault ? 'Restaurar original' : 'Eliminar'}>
                        {isDefault ? <RotateCcw size={14} /> : <Trash2 size={14} />}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================
 * 4. CENTROS Y REDES DE SALUD (65 CENTROS / 10 REDES)
 * ========================================================= */
export function AdminCentersPanel({
  centers,
  onRefresh,
  notify,
}: {
  centers: Array<Record<string, unknown>>;
  onRefresh: () => void;
  notify: (msg: string, isErr?: boolean) => void;
}) {
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  async function seedDefaults() {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    setSeeding(true);
    const rows = HEALTH_NETWORKS.map((n: HealthNetworkRecord, idx: number) => ({
      code: n.id,
      name: n.name,
      health_network: n.health_network,
      municipality: n.municipality,
      district: n.district,
      address: n.address,
      phone: n.phone,
      hours: n.hours,
      map_url: n.map_url,
      latitude: n.latitude,
      longitude: n.longitude,
      area_keywords: n.area_keywords,
      affiliated_centers: n.affiliated_centers,
      report_center: n.report_center,
      form101_instructions: n.form101_instructions,
      verification_status: 'verified',
      source_reference: n.source_reference || 'SEDES Santa Cruz',
      active: true,
      sort_order: (idx + 1) * 10,
    }));
    const { error } = await supabase.from('receiving_centers').insert(rows);
    setSeeding(false);
    if (error) return notify(error.message, true);
    notify('Las 10 redes y 65 centros fueron cargados a la base en vivo. Ahora puedes editar cualquiera.');
    onRefresh();
    void refreshLivePortalStore();
  }

  async function saveCenter(e: React.FormEvent) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || !editing) return;
    setSaving(true);
    const id = typeof editing.id === 'string' && !editing.id.startsWith('new-') ? editing.id : null;
    const payload = {
      name: String(editing.name || '').trim(),
      health_network: String(editing.health_network || '').trim(),
      municipality: String(editing.municipality || 'Santa Cruz de la Sierra').trim(),
      district: String(editing.district || '').trim(),
      address: String(editing.address || '').trim(),
      phone: String(editing.phone || '').trim(),
      hours: String(editing.hours || '08:00 a 14:00').trim(),
      map_url: String(editing.map_url || '').trim() || null,
      latitude: Number(editing.latitude || -17.7833),
      longitude: Number(editing.longitude || -63.1821),
      report_center: String(editing.report_center || editing.name || '').trim(),
      form101_instructions: String(editing.form101_instructions || '').trim(),
      active: Boolean(editing.active ?? true),
      verification_status: 'verified',
      source_reference: 'SEDES Santa Cruz',
    };
    const { error } = id
      ? await supabase.from('receiving_centers').update(payload).eq('id', id)
      : await supabase.from('receiving_centers').insert(payload);
    setSaving(false);
    if (error) return notify(error.message, true);
    notify('Centro / Red actualizado en tiempo real.');
    setEditing(null);
    onRefresh();
    void refreshLivePortalStore();
  }

  async function toggleActive(c: Record<string, unknown>) {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase
      .from('receiving_centers')
      .update({ active: !c.active })
      .eq('id', String(c.id));
    if (error) return notify(error.message, true);
    notify('Visibilidad actualizada en tiempo real.');
    onRefresh();
    void refreshLivePortalStore();
  }

  return (
    <div className="adm-grid-gap">
      {!centers.length && (
        <div className="adm-panel-card">
          <h3><Hospital size={18} /> Importar los 65 centros / 10 redes a Supabase en 1 clic</h3>
          <p className="field-hint">
            Actualmente el mapa usa el respaldo local porque la tabla <code>receiving_centers</code> está vacía.
            Al importarlos una sola vez podrás editar teléfonos, horarios, direcciones y nuevos centros en tiempo real.
          </p>
          <button type="button" className="btn-primary" onClick={seedDefaults} disabled={seeding} style={{ marginTop: '0.65rem' }}>
            <RefreshCw size={15} /> {seeding ? 'Importando...' : 'Importar 10 redes (65 centros) ahora'}
          </button>
        </div>
      )}

      {editing && (
        <form onSubmit={saveCenter} className="adm-panel-card adm-form-grid">
          <div className="adm-col-span-2 adm-card-head">
            <h3>{String(editing.id || '').startsWith('new-') ? 'Nuevo centro / red' : `Editar: ${String(editing.name || '')}`}</h3>
            <button type="button" className="btn-secondary" onClick={() => setEditing(null)}><X size={15} /> Cerrar</button>
          </div>
          <div className="form-group">
            <label>Nombre *</label>
            <input required value={String(editing.name || '')} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Red de Salud *</label>
            <input required value={String(editing.health_network || '')} onChange={(e) => setEditing({ ...editing, health_network: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Municipio</label>
            <input value={String(editing.municipality || '')} onChange={(e) => setEditing({ ...editing, municipality: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Teléfono</label>
            <input value={String(editing.phone || '')} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} />
          </div>
          <div className="form-group adm-col-span-2">
            <label>Dirección</label>
            <input value={String(editing.address || '')} onChange={(e) => setEditing({ ...editing, address: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Horario</label>
            <input value={String(editing.hours || '')} onChange={(e) => setEditing({ ...editing, hours: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Coordenadas (lat / lon)</label>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <input type="number" step="any" value={String(editing.latitude ?? -17.7833)} onChange={(e) => setEditing({ ...editing, latitude: e.target.value })} />
              <input type="number" step="any" value={String(editing.longitude ?? -63.1821)} onChange={(e) => setEditing({ ...editing, longitude: e.target.value })} />
            </div>
          </div>
          <div className="adm-col-span-2">
            <button type="submit" className="btn-primary" disabled={saving}><Save size={16} /> Guardar en vivo</button>
          </div>
        </form>
      )}

      {centers.length > 0 && (
        <div className="adm-panel-card">
          <div className="adm-card-head">
            <h3>Centros y Redes en vivo ({centers.length})</h3>
            <button type="button" className="btn-primary" onClick={() => setEditing({ id: `new-${Date.now()}`, name: '', health_network: '', municipality: 'Santa Cruz de la Sierra', address: '', phone: '', hours: '08:00 a 14:00', latitude: -17.7833, longitude: -63.1821, active: true })}>
              <Plus size={16} /> Nuevo centro
            </button>
          </div>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr><th>Nombre</th><th>Red</th><th>Municipio</th><th>Teléfono</th><th>Estado</th><th>Acciones</th></tr>
              </thead>
              <tbody>
                {centers.map((c) => (
                  <tr key={String(c.id)}>
                    <td><strong>{String(c.name)}</strong><div className="field-hint">{String(c.address || '')}</div></td>
                    <td>{String(c.health_network || '')}</td>
                    <td>{String(c.municipality || '')}</td>
                    <td>{String(c.phone || '—')}</td>
                    <td><span className={`adm-badge ${c.active ? 'is-ok' : 'is-muted'}`}>{c.active ? 'Activo' : 'Oculto'}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <button type="button" className="btn-secondary" onClick={() => setEditing({ ...c })}><Edit3 size={14} /></button>
                        <button type="button" className="btn-secondary" onClick={() => toggleActive(c)} title="Mostrar u ocultar">
                          {c.active ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
