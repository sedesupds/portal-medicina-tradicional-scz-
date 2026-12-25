import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ExternalLink,
  Newspaper,
  Play,
  PlayCircle,
  Search,
  X,
} from 'lucide-react';
import { getSupabaseClient } from '../../lib/supabase';
import { subscribeRealtimeTable, useLivePortalData } from '../../lib/realtimeCms';
import { isSupabaseConfigured } from '../../lib/env';

interface VideoRow {
  id: string;
  title: string;
  description: string | null;
  video_url: string;
  platform: string | null;
  published_date: string | null;
  category: string | null;
  source_institution: string | null;
}

interface NewsSourceRow {
  id: string;
  name: string;
  institution: string;
  source_kind: string;
  feed_url: string;
  category_default: string | null;
}

interface ActivityRow {
  id: string;
  title: string;
  activity_type: string | null;
  summary: string | null;
  activity_date: string | null;
  location: string | null;
  cover_image_url: string | null;
}

interface NoticeRow {
  id: string;
  title: string;
  type: string;
  summary: string | null;
  url: string | null;
  created_at: string;
}

const FALLBACK_VIDEOS: VideoRow[] = [
  {
    id: 'v-1',
    title: 'Tutorial del Cuaderno N.º 1',
    description: 'Guía práctica de llenado del Cuaderno N.º 1 para prestadores de medicina tradicional.',
    video_url: 'https://youtu.be/mSmXeB-4xyM',
    platform: 'YouTube',
    published_date: '2026-11-10',
    category: 'Capacitación',
    source_institution: 'SEDES Santa Cruz',
  },
  {
    id: 'v-2',
    title: 'Tutorial del Formulario 101 e Informe Mensual',
    description: 'Explicación paso a paso para consolidar reportes mensuales estadísticos sin datos nominales.',
    video_url: 'https://youtu.be/cPZTG-kzuQw',
    platform: 'YouTube',
    published_date: '2026-11-10',
    category: 'Informes mensuales',
    source_institution: 'SEDES Santa Cruz',
  },
  {
    id: 'v-3',
    title: 'Tutorial del Cuaderno N.º 2 para parteros y parteras',
    description: 'Registro intercultural y acompañamiento respetado en la red de salud cruceña.',
    video_url: 'https://youtu.be/78xRbKHeEU8',
    platform: 'YouTube',
    published_date: '2026-11-10',
    category: 'Partería tradicional',
    source_institution: 'SEDES Santa Cruz',
  },
];

const FALLBACK_SOURCES: NewsSourceRow[] = [
  {
    id: 'ns-1',
    name: 'Ministerio de Salud y Deportes – Medicina Tradicional',
    institution: 'Ministerio de Salud y Deportes de Bolivia',
    source_kind: 'Comunicado oficial',
    feed_url: 'https://www.minsalud.gob.bo/component/jdownloads/category/35-direccion-de-medicina-tradicional?Itemid=465',
    category_default: 'Políticas de salud y RUMETRAB',
  },
  {
    id: 'ns-2',
    name: 'SciELO Bolivia – Ecología y Etnobotánica',
    institution: 'SciELO Bolivia / UAGRM',
    source_kind: 'Publicación científica',
    feed_url: 'https://www.scielo.org.bo/scielo.php?script=sci_serial&pid=1605-2528',
    category_default: 'Investigaciones científicas',
  },
  {
    id: 'ns-3',
    name: 'OPS / OMS Bolivia – Salud Intercultural',
    institution: 'Organización Panamericana de la Salud',
    source_kind: 'Noticia externa',
    feed_url: 'https://www.paho.org/es/bolivia',
    category_default: 'Salud intercultural',
  },
  {
    id: 'ns-4',
    name: 'SEDES Santa Cruz – Área de Medicina Tradicional',
    institution: 'SEDES Santa Cruz',
    source_kind: 'Noticia institucional',
    feed_url: 'https://sedes.santacruz.gob.bo/medicina-tradicional',
    category_default: 'Actividades institucionales',
  },
];

// Preguntas frecuentes cargadas en vivo desde Supabase Realtime (respaldo faqs.json)

function extractYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      return parsed.pathname.replace(/^\//, '').split('/')[0] || null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      return parsed.searchParams.get('v') || parsed.pathname.split('/embed/')[1]?.split('/')[0] || null;
    }
  } catch {
    return null;
  }
  return null;
}

function dedupeVideos(rows: VideoRow[]): VideoRow[] {
  const seen = new Set<string>();
  const out: VideoRow[] = [];
  for (const r of rows) {
    const key = (r.video_url || r.title).trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(r);
  }
  return out;
}

export default function ComunidadPage() {
  const { faqs: liveFaqs } = useLivePortalData();
  const [videos, setVideos] = useState<VideoRow[]>(FALLBACK_VIDEOS);
  const [sources, setSources] = useState<NewsSourceRow[]>(FALLBACK_SOURCES);
  const [activities, setActivities] = useState<ActivityRow[]>([]);
  const [notices, setNotices] = useState<NoticeRow[]>([]);
  const [faqCategory, setFaqCategory] = useState<string>('Todas');
  const [faqQuery, setFaqQuery] = useState('');
  const [playingVideo, setPlayingVideo] = useState<VideoRow | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;
    let cancelled = false;

    const loadAll = () => {
      Promise.all([
        supabase
          .from('educational_videos')
          .select('id,title,description,video_url,platform,published_date,category,source_institution')
          .eq('status', 'published')
          .order('published_date', { ascending: false })
          .limit(24),
        supabase
          .from('news_sources')
          .select('id,name,institution,source_kind,feed_url,category_default')
          .eq('active', true)
          .limit(20),
        supabase
          .from('department_activities')
          .select('id,title,activity_type,summary,activity_date,location,cover_image_url')
          .eq('status', 'published')
          .order('activity_date', { ascending: true })
          .limit(20),
        supabase
          .from('content_items')
          .select('id,title,type,summary,url,created_at')
          .eq('status', 'published')
          .in('type', ['notice', 'news', 'banner', 'event'])
          .order('created_at', { ascending: false })
          .limit(12),
      ]).then(([vRes, sRes, aRes, nRes]) => {
        if (cancelled) return;
        if (vRes.data && vRes.data.length > 0) {
          const clean = dedupeVideos(vRes.data as VideoRow[]);
          if (clean.length > 0) setVideos(clean);
        }
        if (sRes.data && sRes.data.length > 0) {
          setSources(sRes.data as NewsSourceRow[]);
        }
        if (aRes.data) setActivities(aRes.data as ActivityRow[]);
        if (nRes.data) setNotices(nRes.data as NoticeRow[]);
      });
    };

    loadAll();
    const unsubs = [
      subscribeRealtimeTable('educational_videos', loadAll),
      subscribeRealtimeTable('news_sources', loadAll),
      subscribeRealtimeTable('department_activities', loadAll),
      subscribeRealtimeTable('content_items', loadAll),
    ];

    return () => {
      cancelled = true;
      unsubs.forEach((fn) => fn());
    };
  }, []);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (playingVideo) {
      if (!d.open) d.showModal();
    } else if (d.open) {
      d.close();
    }
  }, [playingVideo]);

  const activeFaqs = useMemo(
    () =>
      liveFaqs.map((f) => ({
        id: f.id,
        q: f.question,
        a: f.answer,
        category: f.category,
        ref: f.ref || '',
      })),
    [liveFaqs],
  );

  const faqCategories = useMemo(
    () => ['Todas', ...Array.from(new Set(activeFaqs.map((f) => f.category)))],
    [activeFaqs],
  );

  const visibleFaqs = useMemo(() => {
    const q = faqQuery.trim().toLocaleLowerCase('es');
    return activeFaqs.filter((f) => {
      const mCat = faqCategory === 'Todas' || f.category === faqCategory;
      const mQ =
        !q ||
        `${f.q} ${f.a} ${f.category} ${f.ref}`.toLocaleLowerCase('es').includes(q);
      return mCat && mQ;
    });
  }, [activeFaqs, faqCategory, faqQuery]);

  const [featuredVideo, ...otherVideos] = videos;
  const featuredYtId = featuredVideo ? extractYouTubeId(featuredVideo.video_url) : null;
  const modalYtId = playingVideo ? extractYouTubeId(playingVideo.video_url) : null;

  return (
    <div className="com-page">
      {/* 1. CABECERA LUMINOSA */}
      <section className="com-hero">
        <div className="container com-hero-inner">
          <span className="eyebrow">Comunidad y Educación Intercultural</span>
          <h1 className="ap-section-title">
            Saberes que dialogan <span>con la salud cruceña.</span>
          </h1>
          <p className="ap-section-sub">
            Tutoriales audiovisuales oficiales, fuentes institucionales verificables y respuestas
            claras sobre RUMETRAB, informes mensuales y normativa vigente.
          </p>
          <nav className="v16-jump-pills" aria-label="Ir a una sección de Comunidad">
            <a href="#videos-title" className="v16-jump-pill">Videoteca ({videos.length})</a>
            <a href="#fuentes-title" className="v16-jump-pill">Fuentes oficiales</a>
            <a href="#faq-title" className="v16-jump-pill">Preguntas frecuentes ({activeFaqs.length})</a>
          </nav>
        </div>
      </section>

      {/* 2. VIDEOTECA EDUCATIVA */}
      <section className="container section-block" aria-labelledby="videos-title">
        <div className="editorial-head">
          <div>
            <span className="eyebrow">Videoteca Oficial</span>
            <h2 id="videos-title" className="editorial-title">
              Tutoriales y capacitación
            </h2>
          </div>
          <span className="contact-count-label">{videos.length} tutoriales disponibles</span>
        </div>

        {featuredVideo && (
          <article className="com-featured-card">
            <button
              type="button"
              className="com-featured-media"
              onClick={() => setPlayingVideo(featuredVideo)}
              aria-label={`Reproducir ${featuredVideo.title}`}
            >
              {featuredYtId ? (
                <img
                  src={`https://i.ytimg.com/vi/${featuredYtId}/hqdefault.jpg`}
                  alt={featuredVideo.title}
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <img
                  src="/assets/images/editorial/hero-botanical.webp"
                  alt={featuredVideo.title}
                  loading="lazy"
                  decoding="async"
                />
              )}
              <span className="com-play-badge" aria-hidden="true">
                <Play size={22} fill="currentColor" />
              </span>
            </button>

            <div className="com-featured-body">
              <span className="plate-tag">
                {featuredVideo.category || 'Capacitación'} · {featuredVideo.platform || 'YouTube'}
              </span>
              <h3>{featuredVideo.title}</h3>
              <p>
                {featuredVideo.description &&
                featuredVideo.description.trim().toLowerCase() !==
                  featuredVideo.title.trim().toLowerCase()
                  ? featuredVideo.description
                  : 'Material audiovisual oficial del Área de Medicina Tradicional – SEDES Santa Cruz.'}
              </p>
              <div className="com-featured-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setPlayingVideo(featuredVideo)}
                >
                  <PlayCircle size={16} aria-hidden="true" />
                  <span>Reproducir aquí</span>
                </button>
                <a
                  href={featuredVideo.video_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                >
                  <span>Abrir en YouTube</span>
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              </div>
            </div>
          </article>
        )}

        {otherVideos.length > 0 && (
          <div className="com-videos-grid">
            {otherVideos.map((vid) => {
              const yt = extractYouTubeId(vid.video_url);
              return (
                <article key={vid.id} className="com-video-card">
                  <button
                    type="button"
                    className="com-video-thumb"
                    onClick={() => setPlayingVideo(vid)}
                    aria-label={`Reproducir ${vid.title}`}
                  >
                    {yt ? (
                      <img
                        src={`https://i.ytimg.com/vi/${yt}/hqdefault.jpg`}
                        alt={vid.title}
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <img
                        src="/assets/images/editorial/atlas-chiquitania.webp"
                        alt={vid.title}
                        loading="lazy"
                        decoding="async"
                      />
                    )}
                    <span className="com-play-sm" aria-hidden="true">
                      <Play size={16} fill="currentColor" />
                    </span>
                  </button>
                  <div className="com-video-body">
                    <span className="com-video-meta">
                      {vid.category || 'Tutorial'} · {vid.published_date || 'Oficial'}
                    </span>
                    <h3>{vid.title}</h3>
                    <div className="com-video-actions">
                      <button
                        type="button"
                        className="map-mini-btn"
                        onClick={() => setPlayingVideo(vid)}
                      >
                        <Play size={12} aria-hidden="true" />
                        <span>Reproducir</span>
                      </button>
                      <a
                        href={vid.video_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="map-mini-btn"
                      >
                        <span>YouTube</span>
                        <ExternalLink size={11} aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 2B. ACTIVIDADES Y AVISOS DINÁMICOS DEL ÁREA (desde Supabase) */}
      {(activities.length > 0 || notices.length > 0) && (
        <section className="container section-block" aria-labelledby="actividades-title">
          {activities.length > 0 && (
            <div style={{ marginBottom: notices.length > 0 ? 'var(--space-6)' : 0 }}>
              <div className="editorial-head">
                <div>
                  <span className="eyebrow">Gestión en territorio</span>
                  <h2 id="actividades-title" className="editorial-title">
                    Actividades del Área
                  </h2>
                </div>
              </div>
              <div className="com-videos-grid">
                {activities.map((act) => (
                  <article key={act.id} className="com-video-card">
                    {act.cover_image_url && (
                      <div className="com-video-thumb">
                        <img
                          src={act.cover_image_url}
                          alt={act.title}
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                    )}
                    <div className="com-video-body">
                      <span className="com-video-meta">
                        {act.activity_type || 'Actividad'} · {act.activity_date || 'SEDES SCZ'}
                        {act.location ? ` · ${act.location}` : ''}
                      </span>
                      <h3>{act.title}</h3>
                      {act.summary && (
                        <p style={{ margin: 0, fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)' }}>
                          {act.summary}
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {notices.length > 0 && (
            <div>
              <div className="editorial-head">
                <div>
                  <span className="eyebrow">Publicaciones recientes</span>
                  <h2 id={activities.length > 0 ? 'avisos-title' : 'actividades-title'} className="editorial-title">
                    Avisos y comunicados
                  </h2>
                </div>
              </div>
              <div className="com-sources-grid">
                {notices.map((n) => (
                  <article key={n.id} className="com-source-card">
                    <span className="plate-tag">{n.type}</span>
                    <h3>{n.title}</h3>
                    {n.summary && <p>{n.summary}</p>}
                    {n.url && (
                      <a
                        href={n.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ap-species-more"
                      >
                        Ver enlace <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    )}
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 3. FUENTES OFICIALES Y ACTUALIZACIONES */}
      <section className="ap-band ap-band-subtle" aria-labelledby="fuentes-title">
        <div className="container">
          <div className="editorial-head">
            <div>
              <span className="eyebrow">Fuentes Verificables</span>
              <h2 id="fuentes-title" className="editorial-title">
                Comunicados y publicaciones
              </h2>
            </div>
          </div>

          <div className="com-sources-grid">
            {sources.map((src) => (
              <a
                key={src.id}
                href={src.feed_url}
                target="_blank"
                rel="noopener noreferrer"
                className="com-source-card"
              >
                <div className="com-source-top">
                  <span className="plate-tag">{src.source_kind}</span>
                  <Newspaper size={15} aria-hidden="true" style={{ color: 'var(--brand-accent)' }} />
                </div>
                <h3>{src.name}</h3>
                <p>{src.category_default || src.institution}</p>
                <span className="ap-species-more">
                  Visitar fuente <ExternalLink size={12} aria-hidden="true" />
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* 4. PREGUNTAS FRECUENTES (ACORDEÓN NATIVO <details>) */}
      <section className="container section-block" aria-labelledby="faq-title">
        <div className="com-faq-layout">
          <div className="com-faq-head">
            <span className="eyebrow">Orientación Normativa</span>
            <h2 id="faq-title" className="editorial-title">
              Preguntas frecuentes
            </h2>
            <p className="ap-section-sub">
              Respuestas verificadas según la Ley N.º 459, el D.S. N.º 2436 y la normativa del
              Ministerio de Salud y Deportes.
            </p>
            <div className="v16-faq-search">
              <Search size={15} aria-hidden="true" />
              <label htmlFor="com-faq-search" className="sr-only">
                Buscar en preguntas frecuentes
              </label>
              <input
                id="com-faq-search"
                type="search"
                placeholder="Buscar costo, partera, informe, Ley 459…"
                value={faqQuery}
                onChange={(e) => setFaqQuery(e.target.value)}
              />
            </div>
            <div className="chip-row" role="group" aria-label="Filtrar preguntas por categoría">
              {faqCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`filter-chip${faqCategory === cat ? ' is-active' : ''}`}
                  aria-pressed={faqCategory === cat}
                  onClick={() => setFaqCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="com-faq-list">
            {visibleFaqs.length === 0 ? (
              <div className="surface-card herb-empty">
                <p style={{ color: 'var(--ink-secondary)', margin: 0 }}>
                  Ninguna pregunta coincide con tu búsqueda.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setFaqQuery('');
                    setFaqCategory('Todas');
                  }}
                >
                  Ver todas las preguntas
                </button>
              </div>
            ) : (
              visibleFaqs.map((item, idx) => (
                <details key={item.id} className="com-faq-item" open={idx === 0}>
                  <summary>
                    <div>
                      <span className="com-faq-cat">{item.category}</span>
                      <strong>{item.q}</strong>
                    </div>
                    <ChevronDown size={18} aria-hidden="true" className="com-faq-chev" />
                  </summary>
                  <div className="com-faq-body">
                    <p>{item.a}</p>
                    <small>Base legal: {item.ref}</small>
                  </div>
                </details>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Reproductor seguro en <dialog> con youtube-nocookie.com */}
      <dialog
        ref={dialogRef}
        className="app-dialog com-video-dialog"
        aria-label={playingVideo?.title || 'Reproductor de video educativo'}
        onCancel={() => setPlayingVideo(null)}
        onClick={(e) => {
          if (e.target === dialogRef.current) setPlayingVideo(null);
        }}
      >
        <div className="app-dialog-header">
          <div>
            <span className="eyebrow">{playingVideo?.category || 'Video educativo'}</span>
            <h2 style={{ fontSize: 'var(--text-lg)' }}>{playingVideo?.title}</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Cerrar reproductor"
            onClick={() => setPlayingVideo(null)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="app-dialog-body">
          {playingVideo && modalYtId ? (
            <div className="com-iframe-wrap">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${modalYtId}?rel=0`}
                title={playingVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
              />
            </div>
          ) : (
            <p style={{ color: 'var(--ink-secondary)' }}>
              Este enlace se abre directamente en la plataforma externa.
            </p>
          )}
          {playingVideo && (
            <a
              href={playingVideo.video_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
              style={{ justifySelf: 'start' }}
            >
              <span>Abrir en YouTube</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          )}
        </div>
      </dialog>
    </div>
  );
}
