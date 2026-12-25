import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  FilePenLine,
  FileText,
  Image as ImageIcon,
  Mountain,
  Pause,
  Play,
  PlayCircle,
  ShieldCheck,
  Thermometer,
} from 'lucide-react';
import { ATLAS_SENSORY } from '../data/atlasExperience';
import { useLivePortalData } from '../lib/realtimeCms';
import { AltitudeProfileChart } from '../features/atlas/AltitudeProfileChart';
import { SantaCruzMap } from '../features/atlas/SantaCruzMap';
import { NetworksPreviewWidget } from '../components/NetworksPreviewWidget';

const FEATURED_PLANT_IDS = ['pl-1', 'pl-12', 'pl-9'];

const HERO_STORIES = [
  {
    id: 'robore',
    image: '/assets/images/editorial/robore-rio.webp',
    alt: 'Vista aérea del río Aguas Calientes rodeado de bosque chiquitano en Roboré, Santa Cruz',
    badgeTitle: 'Bosque Chiquitano · Roboré',
    badgeSub: 'Río Aguas Calientes',
    caption: 'Roboré, Santa Cruz · Fotografía real CC BY-SA 4.0',
  },
  {
    id: 'copaibo',
    image: '/assets/images/flora/copaibo.webp',
    alt: 'Árbol real de copaibo (Copaifera langsdorffii) con extracción tradicional de aceite',
    badgeTitle: 'Copaibo · Flora nativa',
    badgeSub: '16 especies verificadas',
    caption: 'Copaifera langsdorffii · Fotografía de campo',
  },
  {
    id: 'mision',
    image: '/assets/images/editorial/chiquitano-canvas.webp',
    alt: 'Templo misional de San José de Chiquitos en Santa Cruz, Bolivia',
    badgeTitle: 'San José de Chiquitos',
    badgeSub: 'Patrimonio vivo cruceño',
    caption: 'Misiones Jesuíticas · Fotografía real CC BY-SA 4.0',
  },
] as const;

const CULTURAL_PEOPLES = [
  {
    id: 'chiquitania',
    nation: 'Nación Chiquitana (Monkoxi)',
    language: 'Bésiro',
    quote: 'Música, corteza y bosque seco: más del 68 % de su flora nativa tiene uso terapéutico.',
    image: '/assets/images/cultura/chiquitano-pareja-real.webp',
    alt: 'Pareja de la cultura Monkoxi Chiquitana con vestimenta tradicional en Santa Cruz',
    offset: false,
  },
  {
    id: 'guarayos',
    nation: 'Pueblo Guarayo',
    language: 'Guarayu',
    quote: 'Entre palmeras de cusi, arrozales y ríos calmos vive el saber de los aceites y la partería.',
    image: '/assets/images/cultura/guarayos-paisaje-real.webp',
    alt: 'Paisaje real de la provincia Guarayos en el norte de Santa Cruz, Bolivia',
    offset: true,
  },
  {
    id: 'ayoreo',
    nation: 'Pueblo Ayoreo',
    language: 'Zamuco',
    quote: 'Conocimiento resiliente de raíces, fibras, madera y plantas del Chaco Septentrional.',
    image: '/assets/images/cultura/ayoreo-artesania-real.webp',
    alt: 'Artesanías reales de madera tallada del pueblo Ayoreo en Santa Cruz, Bolivia',
    offset: false,
  },
  {
    id: 'guarani',
    nation: 'Tejido Ancestral Bakubichox',
    language: 'Arte Textil',
    quote: 'Cestería y sopladores en palma: transmisión viva de oficios y cuidado comunitario.',
    image: '/assets/images/cultura/chiquitano-tejido-real.webp',
    alt: 'Manos tejiendo un bakubichox o soplador tradicional de palma en Santa Cruz',
    offset: true,
  },
] as const;

const LEGAL_PILLARS = [
  {
    num: '01',
    title: 'Art. 42 · CPE',
    body: 'Promoción y garantía estatal de la medicina tradicional ancestral e interculturalidad.',
  },
  {
    num: '02',
    title: 'Ley N.º 459',
    body: 'Marco legal de la Medicina Tradicional Ancestral Boliviana, registro y referencia oportuna.',
  },
  {
    num: '03',
    title: 'D.S. 2436',
    body: 'Reglamento técnico de registro único RUMETRAB, consultorios y herboristerías.',
  },
  {
    num: '04',
    title: 'R.M. 0070',
    body: 'Guía oficial de articulación intercultural con los establecimientos de primer nivel.',
  },
] as const;

export function HomePage() {
  const { siteSettings, atlasRegions, herbarium, activities } = useLivePortalData();
  const [heroIdx, setHeroIdx] = useState(0);
  const [heroPlaying, setHeroPlaying] = useState(true);
  const [activeRegionId, setActiveRegionId] = useState(atlasRegions[1]?.id || 'chiquitania');
  const activeRegion = atlasRegions.find((r) => r.id === activeRegionId) ?? atlasRegions[0];

  useEffect(() => {
    if (!heroPlaying) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % HERO_STORIES.length);
    }, 6400);
    return () => window.clearInterval(id);
  }, [heroPlaying]);

  const currentStory = HERO_STORIES[heroIdx];

  const featuredPlants = FEATURED_PLANT_IDS.map((id) =>
    herbarium.find((p) => p.id === id),
  ).filter((p): p is NonNullable<typeof p> => Boolean(p));

  const upcomingActivities = activities
    .filter((a) => a.status === 'published')
    .slice(0, 3);

  const tickerItems = siteSettings.ribbonPhrases.length
    ? siteSettings.ribbonPhrases
    : [
        'Monkox · Chiquitania',
        'Guarayu · Amazonía Sur',
        'Ayoreo · Chaco',
        'Guaraní · Cordillera',
        'Ley N.º 459 · Saber Vivo',
      ];

  return (
    <div className="v10-home">
      {siteSettings.announcementEnabled && siteSettings.announcementText && (
        <div className="live-top-banner" role="status">
          <div className="container live-top-banner-inner">
            <span>{siteSettings.announcementText}</span>
            <Link to={siteSettings.announcementLink || '/comunidad'}>Ver detalles →</Link>
          </div>
        </div>
      )}

      {/* 1. HERO EDITORIAL MUSEO (Tajibo amarillo real + Roboré vertical + medallón Patujú sin solapar) */}
      <section className="v10-hero" aria-labelledby="hero-headline">
        <div className="v10-hero-bg" aria-hidden="true" />
        <div className="container v10-hero-container">
          <div className="v10-hero-grid">
            <div className="v10-hero-copy">
              <p className="v10-eyebrow-pill">
                <i className="v10-live-dot" aria-hidden="true" />
                <span>Área de Medicina Tradicional · SEDES Santa Cruz</span>
              </p>

              <h1 id="hero-headline" className="v10-hero-title">
                Saberes ancestrales.
                <span className="v10-hero-italic-line">
                  <em className="v10-gradient-serif">Salud viva</em> para Santa Cruz.
                </span>
              </h1>

              <p className="v10-hero-lead">
                Portal institucional del <strong>Área de Medicina Tradicional</strong> del SEDES
                Santa Cruz. Explora el Atlas interactivo de las 15 provincias, Herbario Digital con
                fotografías reales, trámites RUMETRAB y Editor PDF oficial — 100 % gratuito.
              </p>

              <div className="v10-hero-actions">
                <Link to="/atlas" className="v10-btn-emerald">
                  <span>Explorar el Atlas</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <Link to="/rumetrab" className="v10-btn-porcelain">
                  <span>Requisitos RUMETRAB</span>
                  <ChevronRight size={16} aria-hidden="true" />
                </Link>
              </div>

              <div className="v10-hero-meta" aria-label="Garantías institucionales">
                <span>
                  <ShieldCheck size={14} aria-hidden="true" />
                  Ley N.º 459 · D.S. 2436
                </span>
                <span>
                  <Check size={14} aria-hidden="true" />
                  Sin registro ni cobros
                </span>
              </div>
            </div>

            <div className="v10-hero-stage-wrap">
              {/* Medallón circular real de Patujú en la esquina superior izquierda (nunca tapa la etiqueta inferior) */}
              <div className="v10-patuju-medallion" aria-hidden="true">
                <img
                  src="/assets/images/editorial/patuju-scz.webp"
                  alt=""
                  width={220}
                  height={220}
                  loading="eager"
                  decoding="async"
                />
              </div>

              <figure className="v10-hero-frame">
                <div className="v10-hero-media">
                  {HERO_STORIES.map((story, idx) => (
                    <img
                      key={story.id}
                      src={story.image}
                      alt={idx === heroIdx ? story.alt : ''}
                      width={960}
                      height={1120}
                      fetchPriority={idx === 0 ? 'high' : 'auto'}
                      loading={idx === 0 ? 'eager' : 'lazy'}
                      decoding="async"
                      className={`v10-hero-slide${idx === heroIdx ? ' is-active' : ''}`}
                    />
                  ))}

                  <div className="v10-media-caption-bar">
                    <div>
                      <strong>{currentStory.badgeTitle}</strong>
                      <span>{currentStory.badgeSub}</span>
                    </div>
                    <div className="v10-story-dots" role="group" aria-label="Historias de portada">
                      {HERO_STORIES.map((story, idx) => (
                        <button
                          key={story.id}
                          type="button"
                          className={`v10-story-dot${idx === heroIdx ? ' is-active' : ''}`}
                          aria-label={`Mostrar ${story.badgeTitle}`}
                          aria-pressed={idx === heroIdx}
                          onClick={() => {
                            setHeroIdx(idx);
                            setHeroPlaying(false);
                          }}
                        />
                      ))}
                      <button
                        type="button"
                        className="v10-story-toggle"
                        aria-label={heroPlaying ? 'Pausar galería' : 'Reanudar galería'}
                        onClick={() => setHeroPlaying((p) => !p)}
                      >
                        {heroPlaying ? <Pause size={11} /> : <Play size={11} />}
                      </button>
                    </div>
                  </div>
                </div>
                <figcaption className="v10-frame-credit">
                  <span>{currentStory.caption}</span>
                  <span>{siteSettings.hours}</span>
                </figcaption>
              </figure>
            </div>
          </div>

          {/* Barra KPI flotante de porcelana */}
          <div className="v10-kpi-bar" aria-label="Indicadores del portal">
            <div className="v10-kpi-cell">
              <strong>{siteSettings.kpiProvinces}</strong>
              <span>Provincias reales</span>
            </div>
            <div className="v10-kpi-cell">
              <strong>{siteSettings.kpiCenters}</strong>
              <span>Centros en red</span>
            </div>
            <div className="v10-kpi-cell">
              <strong>{herbarium.length}</strong>
              <span>Especies botánicas</span>
            </div>
            <div className="v10-kpi-cell">
              <strong>{siteSettings.kpiRequirements}</strong>
              <span>Guías RUMETRAB</span>
            </div>
            <div className="v10-kpi-cell is-gold">
              <strong>0 Bs.</strong>
              <span>Acceso gratuito</span>
            </div>
          </div>
        </div>
      </section>

      {/* Cinta editorial translúcida salvia/marfil (NO franja verde sólida) */}
      <div className="v10-ribbon" aria-hidden="true">
        <div className="v10-ribbon-track">
          {[...tickerItems, ...tickerItems].map((item, idx) => (
            <span key={`${item}-${idx}`} className="v10-ribbon-item">
              <i className="v10-ribbon-star">✦</i>
              <span>{item}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Agenda en vivo (si el administrador publicó actividades próximas) */}
      {upcomingActivities.length > 0 && (
        <section className="v10-band v10-band-page" aria-labelledby="home-agenda-title">
          <div className="container">
            <div className="v10-split-head">
              <div>
                <p className="v10-kicker">Agenda en vivo</p>
                <h2 id="home-agenda-title" className="v10-serif-h2">
                  Próximas <em>actividades</em>
                </h2>
              </div>
              <Link to="/comunidad" className="v10-inline-link">
                <span>Ver calendario completo</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <div className="v10-agenda-grid">
              {upcomingActivities.map((act) => (
                <article key={act.id} className="v10-agenda-card">
                  {act.cover_image_url && (
                    <img src={act.cover_image_url} alt={act.title} loading="lazy" />
                  )}
                  <div className="v10-agenda-body">
                    <span className="v10-kicker-sm">
                      {act.activity_date} · {act.activity_type}
                    </span>
                    <h3>{act.title}</h3>
                    <p>{act.summary || act.location}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 2. SPREAD DE REVISTA: ATLAS INTERACTIVO REAL DE 15 PROVINCIAS */}
      <section className="v10-band v10-band-paper" aria-labelledby="atlas-spread-title">
        <div className="container">
          <div className="v10-atlas-spread">
            <div className="v10-atlas-map-card">
              <div className="v10-atlas-map-meta">
                <span>CARTOGRAFÍA DEPARTAMENTAL · GEOBOLIVIA</span>
                <strong>370.621 km²</strong>
              </div>
              <SantaCruzMap
                activeRegionId={activeRegionId}
                onSelectRegion={(id) => setActiveRegionId(id)}
              />
            </div>

            <div className="v10-atlas-copy">
              <p className="v10-kicker">Atlas y territorio vivo</p>
              <h2 id="atlas-spread-title" className="v10-serif-h2 is-large">
                Quince provincias.
                <br />
                <em>Cuatro horizontes.</em>
              </h2>
              <p className="v10-body-lead">
                Explora el mapa real de Santa Cruz: toca cualquier provincia para cambiar de
                ecosistema, hacer zoom y conocer sus pueblos originarios, lenguas y plantas clave.
              </p>

              <div className="v10-region-pills" role="tablist" aria-label="Elegir macro-región">
                {atlasRegions.map((region) => {
                  const active = region.id === activeRegionId;
                  return (
                    <button
                      key={region.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      className={`v10-region-pill${active ? ' is-active' : ''}`}
                      onClick={() => setActiveRegionId(region.id)}
                    >
                      {region.shortName}
                    </button>
                  );
                })}
              </div>

              <div className="v10-region-note" aria-live="polite">
                <span className="v10-kicker-sm">
                  {activeRegion.index} · {activeRegion.language}
                </span>
                <h3>{activeRegion.title}</h3>
                <p>{activeRegion.subtitle}</p>
              </div>

              <Link to={`/atlas?region=${activeRegion.id}`} className="v10-btn-emerald">
                <span>Abrir Atlas Interactivo</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. GALERÍA DE MUSEO: «Nuestras raíces. Nuestra gente.» sobre San José de Chiquitos real */}
      <section className="v10-band v10-band-mission" aria-labelledby="voces-title">
        <div className="v10-mission-veil" aria-hidden="true" />
        <div className="container v10-relative">
          <div className="v10-section-head">
            <p className="v10-kicker">Galería de museo · Cultura y memoria viva</p>
            <h2 id="voces-title" className="v10-serif-h2">
              Nuestras raíces. <em>Nuestra gente.</em>
            </h2>
            <p className="v10-body-lead">
              Detrás de cada planta medicinal hay familias, lenguas originarias, música y manos que
              cuidan la vida en los cuatro horizontes de Santa Cruz.
            </p>
          </div>

          <div className="v10-voices-grid">
            {CULTURAL_PEOPLES.map((person) => (
              <Link
                key={person.id}
                to={`/atlas?region=${person.id}`}
                className={`v10-voice-card${person.offset ? ' is-offset' : ''}`}
              >
                <div className="v10-voice-media">
                  <img
                    src={person.image}
                    alt={person.alt}
                    width={960}
                    height={1120}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="v10-voice-lang">{person.language}</span>
                </div>
                <div className="v10-voice-body">
                  <h3>{person.nation}</h3>
                  <p>{person.quote}</p>
                  <span className="v10-card-link">
                    Recorrer territorio <ChevronRight size={13} aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>

          <figure className="v10-quote-block">
            <blockquote>«{siteSettings.pullQuote}»</blockquote>
            <figcaption>
              <cite>{siteSettings.pullQuoteCite}</cite>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* 4. TEATRO PANORÁMICO: «Cuatro ecosistemas. Una identidad.» */}
      <section className="v10-band v10-band-page" aria-labelledby="ecosistemas-title">
        <div className="container">
          <div className="v10-split-head is-align-end">
            <div>
              <p className="v10-kicker">Diversidad territorial</p>
              <h2 id="ecosistemas-title" className="v10-serif-h2">
                Cuatro ecosistemas. <em>Una identidad.</em>
              </h2>
            </div>

            <div className="v10-segmented" role="tablist" aria-label="Seleccionar ecosistema">
              {atlasRegions.map((region) => {
                const isActive = region.id === activeRegion.id;
                return (
                  <button
                    key={region.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`v10-seg-btn${isActive ? ' is-active' : ''}`}
                    onClick={() => setActiveRegionId(region.id)}
                  >
                    {region.shortName}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="v15-home-alt-wrap">
            <AltitudeProfileChart
              activeRegionId={activeRegion.id}
              onSelect={(id) => setActiveRegionId(id)}
              variant="light"
            />
          </div>

          <div className="v10-theater" role="tabpanel">
            {atlasRegions.map((region) => (
              <img
                key={region.id}
                src={region.heroImage}
                alt={region.heroAlt}
                width={1344}
                height={756}
                loading="lazy"
                decoding="async"
                className={`v10-theater-img${region.id === activeRegion.id ? ' is-active' : ''}`}
              />
            ))}
            <div className="v10-theater-scrim" aria-hidden="true" />
            <div className="v10-theater-caption">
              <div>
                <span className="v10-theater-kicker">
                  {activeRegion.index} · {activeRegion.language}
                </span>
                <h3>{activeRegion.shortName}</h3>
                <p>{activeRegion.subtitle}</p>
                <div className="v15-theater-meta">
                  <span>
                    <Mountain size={12} aria-hidden="true" />
                    {ATLAS_SENSORY[activeRegion.id].elevation}
                  </span>
                  <span>
                    <Thermometer size={12} aria-hidden="true" />
                    {ATLAS_SENSORY[activeRegion.id].climate}
                  </span>
                </div>
              </div>
              <Link to={`/atlas?region=${activeRegion.id}`} className="v15-btn-gold">
                <span>Iniciar expedición inmersiva</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. HERRAMIENTAS OFICIALES TÁCTILES + MAPA INTERACTIVO DE 65 CENTROS */}
      <section className="v10-band v10-band-paper" aria-labelledby="tools-title">
        <div className="container">
          <div className="v10-section-head">
            <p className="v10-kicker">Gestión y servicios digitales</p>
            <h2 id="tools-title" className="v10-serif-h2">
              Herramientas oficiales <em>al servicio de la red.</em>
            </h2>
          </div>

          <div className="v10-tools-top">
            {/* Editor PDF Oficial */}
            <Link to="/editor-pdf" className="v10-tool-card v10-pdf-card">
              <div className="v10-tool-head">
                <span className="v10-kicker-sm">Trámite digital gratuito</span>
                <span className="v10-icon-chip" aria-hidden="true">
                  <FilePenLine size={16} />
                </span>
              </div>
              <h3>Editor PDF Oficial</h3>
              <p>
                Completa en línea el formulario único RUMETRAB, marca casillas vectoriales, agrega
                tu fotografía o firma manuscrita y descarga listo para presentar en tinta azul.
              </p>

              <div className="v10-pdf-stage" aria-hidden="true">
                <div className="v10-pdf-sheet is-back" />
                <div className="v10-pdf-sheet is-front">
                  <div className="v10-pdf-sheet-head">
                    <span>FORMULARIO RUMETRAB · SEDES</span>
                    <b>111 campos</b>
                  </div>
                  <div className="v10-pdf-sheet-grid">
                    <div className="v10-pdf-lines">
                      <i className="w-85 is-ink" />
                      <i className="w-60 is-ink" />
                      <i className="w-92" />
                      <i className="w-50" />
                    </div>
                    <div className="v10-pdf-photo">
                      <ImageIcon size={15} />
                      <span>FOTO</span>
                    </div>
                  </div>
                  <div className="v10-pdf-checks">
                    <span>
                      <b className="is-ok">✓</b> Médico/a Tradicional
                    </span>
                    <span>
                      <b className="is-ok">✓</b> Partera/o
                    </span>
                  </div>
                </div>
              </div>

              <span className="v10-btn-emerald is-compact">
                <span>Llenar formulario</span>
                <ArrowRight size={15} aria-hidden="true" />
              </span>
            </Link>

            {/* 65 Centros con widget cartográfico interactivo real */}
            <div className="v10-tool-card v10-net-card">
              <div className="v10-tool-head">
                <span className="v10-kicker-sm">Red departamental · Interactiva</span>
                <span className="v10-live-chip">
                  <i /> 10 redes
                </span>
              </div>
              <h3>65 Centros de primer nivel</h3>
              <p>
                Mapa real con calles, relieve y satélite: busca tu barrio, activa GPS{' '}
                <strong>Cerca de mí</strong> o abre la ruta directa en Google Maps.
              </p>
              <NetworksPreviewWidget />
            </div>
          </div>

          <div className="v10-tools-trio">
            <Link to="/rumetrab" className="v10-mini-tool">
              <div className="v10-tool-head">
                <span className="v10-icon-chip" aria-hidden="true">
                  <FileText size={16} />
                </span>
                <span className="v10-chip-gold">Checklist</span>
              </div>
              <h3>Requisitos RUMETRAB</h3>
              <ul className="v10-check-list" aria-hidden="true">
                <li>
                  <Check size={12} /> Cédula de identidad vigente
                </li>
                <li>
                  <Check size={12} /> Aval comunitario u organización
                </li>
                <li>
                  <Check size={12} /> Formulario oficial gratuito
                </li>
              </ul>
              <span className="v10-card-link">
                Revisar requisitos <ChevronRight size={13} aria-hidden="true" />
              </span>
            </Link>

            <Link to="/biblioteca" className="v10-mini-tool">
              <div className="v10-tool-head">
                <span className="v10-chip-gold">Ley N.º 459</span>
                <span className="v10-icon-chip" aria-hidden="true">
                  <BookOpen size={16} />
                </span>
              </div>
              <h3>Biblioteca Normativa</h3>
              <p>
                Compendio de leyes, decretos supremos y resoluciones ministeriales vigentes con
                búsqueda instantánea y vista previa segura.
              </p>
              <span className="v10-card-link">
                Abrir Biblioteca <ChevronRight size={13} aria-hidden="true" />
              </span>
            </Link>

            <Link to="/comunidad" className="v10-mini-tool v10-video-tool">
              <div className="v10-video-thumb" aria-hidden="true">
                <img
                  src="https://i.ytimg.com/vi/mSmXeB-4xyM/hqdefault.jpg"
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
                <span className="v10-video-play">
                  <Play size={14} fill="currentColor" />
                </span>
              </div>
              <div className="v10-tool-head">
                <span className="v10-kicker-sm">
                  <PlayCircle size={12} aria-hidden="true" /> Tutoriales y agenda
                </span>
              </div>
              <h3>Comunidad y Videoteca</h3>
              <p>Capacitaciones oficiales, actividades del Área y preguntas frecuentes.</p>
              <span className="v10-card-link">
                Entrar a Comunidad <ChevronRight size={13} aria-hidden="true" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* 6. SALA BOTÁNICA (Museo Herbario: Fig. 01–03 con fotos reales verificadas) */}
      <section className="v10-band v10-band-herbarium" aria-labelledby="herbario-preview-title">
        <div className="v10-herbarium-veil" aria-hidden="true" />
        <div className="container v10-relative">
          <div className="v10-split-head is-align-end">
            <div>
              <p className="v10-kicker">Sala botánica</p>
              <h2 id="herbario-preview-title" className="v10-serif-h2">
                Herbario <em>Digital</em>
              </h2>
            </div>
            <Link to="/herbario" className="v10-inline-link">
              <span>Explorar las {herbarium.length} especies</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <div className="v10-fig-grid">
            {featuredPlants.map((plant, idx) => (
              <Link
                key={plant.id}
                to={`/herbario?planta=${plant.id}`}
                className="v10-fig-card"
              >
                <div className="v10-fig-media">
                  <img
                    src={plant.imageUrl}
                    alt={`${plant.commonName} (${plant.scientificName})`}
                    width={800}
                    height={600}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="v10-fig-body">
                  <span className="v10-kicker-sm">{plant.family}</span>
                  <h3>
                    Fig. {String(idx + 1).padStart(2, '0')} · {plant.commonName}
                  </h3>
                  <p className="v10-fig-sci">{plant.scientificName}</p>
                  <span className="v10-card-link">
                    Ver ficha científica <ChevronRight size={13} aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. SANTUARIO LUMINOSO DEL MARCO LEGAL (SIN rectángulos verdes oscuros sólidos) */}
      <section className="v10-band v10-band-legal" aria-labelledby="respaldo-title">
        <div className="v10-legal-veil" aria-hidden="true" />
        <div className="container v10-relative">
          <div className="v10-section-head">
            <p className="v10-kicker">Respaldo normativo del Estado</p>
            <h2 id="respaldo-title" className="v10-serif-h2">
              Marco Legal de la <em>Medicina Tradicional</em>
            </h2>
          </div>

          <div className="v10-legal-layout">
            <div className="v10-legal-grid">
              {LEGAL_PILLARS.map((pillar) => (
                <article key={pillar.num} className="v10-legal-card">
                  <span className="v10-legal-num">{pillar.num}</span>
                  <h3>{pillar.title}</h3>
                  <p>{pillar.body}</p>
                  <Link to="/biblioteca" className="v10-card-link">
                    Leer norma <ChevronRight size={13} aria-hidden="true" />
                  </Link>
                </article>
              ))}
            </div>

            {/* Tarjeta luminosa de porcelana/salvia con línea fina dorada — reemplaza el rectángulo verde sólido */}
            <aside className="v10-sanctuary-cta">
              <div className="v10-sanctuary-pattern" aria-hidden="true" />
              <div className="v10-sanctuary-inner">
                <span className="v10-kicker-sm">Atención institucional gratuita</span>
                <h3>
                  ¿Necesitas <em>orientación oficial?</em>
                </h3>
                <p>
                  Nuestro equipo técnico brinda acompañamiento gratuito para registros RUMETRAB,
                  consultas normativas y articulación con las redes de salud.
                </p>
                <div className="v10-sanctuary-meta">
                  <i className="v10-live-dot" aria-hidden="true" />
                  <span>{siteSettings.hours}</span>
                </div>
                <div className="v10-sanctuary-actions">
                  <Link to="/contacto" className="v10-btn-emerald">
                    <span>Enviar consulta</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                  <Link to="/editor-pdf" className="v10-btn-porcelain">
                    Llenar formulario PDF
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
