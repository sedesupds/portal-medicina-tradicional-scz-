import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ExternalLink,
  Newspaper,
  Play,
  PlayCircle,
  Search,
  Sparkles,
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
    name: 'Área de Medicina Tradicional – SEDES Santa Cruz',
    institution: 'SEDES Santa Cruz',
    source_kind: 'Noticia institucional',
    feed_url: 'https://sedes.santacruz.gob.bo/medicina-tradicional',
    category_default: 'Actividades institucionales',
  },
];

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
  const [activeVideoIdx, setActiveVideoIdx] = useState(0);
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

  const currentVideo = videos[activeVideoIdx] ?? videos[0];
  const currentYtId = currentVideo ? extractYouTubeId(currentVideo.video_url) : null;
  const modalYtId = playingVideo ? extractYouTubeId(playingVideo.video_url) : null;

  return (
    <div className="ed17-page">
      {/* 1. Hero a sangre con fotografía real del río Aguas Calientes en Roboré */}
      <section className="ed17-hero" aria-labelledby="com-hero-title">
        <img
          src="/assets/images/editorial/robore-rio.webp"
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
              Comunidad y Formación Intercultural
            </span>
            <h1 id="com-hero-title" className="ed17-title">
              Saberes que dialogan
              <br />
              con la <em>salud cruceña.</em>
            </h1>
            <p className="ed17-lead">
              Sala audiovisual de capacitación oficial, fuentes institucionales verificables y
              respuestas rápidas sobre RUMETRAB, informes mensuales y normativa vigente.
            </p>
          </div>
          <div className="ed17-hero-metrics">
            <div className="ed17-metric-pill">
              <strong>{videos.length}</strong>
              <span>Tutoriales</span>
            </div>
            <div className="ed17-metric-pill">
              <strong>{sources.length}</strong>
              <span>Fuentes</span>
            </div>
            <div className="ed17-metric-pill">
              <strong>{activeFaqs.length}</strong>
              <span>Preguntas</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Sala de Proyección Cinematográfica (Selector + Pantalla widescreen) */}
      <section className="container" aria-labelledby="videos-title">
        <h2 id="videos-title" className="sr-only">
          Videoteca Oficial
        </h2>
        {currentVideo && (
          <div className="ed17-screening">
            <button
              type="button"
              className="ed17-screen-stage"
              aria-label={`Reproducir ${currentVideo.title}`}
              onClick={() => setPlayingVideo(currentVideo)}
            >
              <img
                src={
                  currentYtId
                    ? `https://i.ytimg.com/vi/${currentYtId}/hqdefault.jpg`
                    : '/assets/images/editorial/hero-botanical.webp'
                }
                alt={currentVideo.title}
                loading="eager"
                decoding="async"
              />
              <div className="ed17-screen-scrim" aria-hidden="true" />
              <span className="ed17-screen-play" aria-hidden="true">
                <Play size={26} fill="currentColor" />
              </span>
              <div className="ed17-screen-caption">
                <span>
                  {currentVideo.category || 'Capacitación'} · {currentVideo.platform || 'YouTube'}
                </span>
                <h3>{currentVideo.title}</h3>
              </div>
            </button>

            <div className="ed17-playlist">
              <div className="ed17-playlist-head">
                <span>Lista de capacitación</span>
                <span>
                  0{activeVideoIdx + 1} / 0{videos.length}
                </span>
              </div>

              {videos.map((vid, idx) => {
                const yt = extractYouTubeId(vid.video_url);
                const active = idx === activeVideoIdx;
                return (
                  <button
                    key={vid.id}
                    type="button"
                    className={`ed17-playlist-item${active ? ' is-active' : ''}`}
                    onClick={() => setActiveVideoIdx(idx)}
                  >
                    <img
                      src={
                        yt
                          ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`
                          : '/assets/images/editorial/atlas-chiquitania.webp'
                      }
                      alt=""
                      loading="lazy"
                    />
                    <div>
                      <strong>{vid.title}</strong>
                      <small>{vid.category || 'Tutorial oficial'}</small>
                    </div>
                  </button>
                );
              })}

              <div className="ed17-screen-cta-row">
                <button
                  type="button"
                  className="v15-btn-gold"
                  onClick={() => setPlayingVideo(currentVideo)}
                >
                  <PlayCircle size={15} aria-hidden="true" />
                  <span>Ver tutorial ahora</span>
                </button>
                <a
                  href={currentVideo.video_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ajx-btn-glass"
                  style={{ textDecoration: 'none' }}
                >
                  <span>YouTube</span>
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Actividades o avisos dinámicos si existen en Supabase */}
      {(activities.length > 0 || notices.length > 0) && (
        <section className="container ed17-band" aria-labelledby="actividades-title">
          {activities.length > 0 && (
            <div style={{ marginBottom: notices.length > 0 ? 'var(--space-6)' : 0 }}>
              <span className="v10-kicker">Gestión en territorio</span>
              <h2 id="actividades-title" className="v10-serif-h2">
                Actividades del <em>Área</em>
              </h2>
              <div className="com-videos-grid">
                {activities.map((act) => (
                  <article key={act.id} className="com-video-card">
                    {act.cover_image_url && (
                      <div className="com-video-thumb">
                        <img src={act.cover_image_url} alt={act.title} loading="lazy" />
                      </div>
                    )}
                    <div className="com-video-body">
                      <span className="com-video-meta">
                        {act.activity_type || 'Actividad'} · {act.activity_date || 'SEDES SCZ'}
                      </span>
                      <h3>{act.title}</h3>
                      {act.summary && <p>{act.summary}</p>}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 3. Fuentes verificables */}
      <section className="ed17-band ed17-band-paper" aria-labelledby="fuentes-title">
        <div className="container">
          <div className="v10-section-head">
            <span className="v10-kicker">Fuentes verificables</span>
            <h2 id="fuentes-title" className="v10-serif-h2">
              Comunicados y <em>publicaciones</em>
            </h2>
          </div>

          <div className="com-sources-grid">
            {sources.map((src) => (
              <a
                key={src.id}
                href={src.feed_url}
                target="_blank"
                rel="noopener noreferrer"
                className="com-source-card v16-gold-card"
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

      {/* 4. Preguntas frecuentes editoriales con búsqueda instantánea */}
      <section className="container ed17-band" aria-labelledby="faq-title">
        <div className="com-faq-layout">
          <div className="com-faq-head">
            <span className="v10-kicker">Orientación normativa</span>
            <h2 id="faq-title" className="v10-serif-h2">
              Preguntas <em>frecuentes</em>
            </h2>
            <p className="ap-section-sub">
              Respuestas claras basadas en la Ley N.º 459, el D.S. N.º 2436 y la normativa del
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
