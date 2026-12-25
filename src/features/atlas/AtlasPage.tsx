import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Compass,
  ExternalLink,
  FilePenLine,
  Flower2,
  Leaf,
  MapPin,
  Mountain,
  Pause,
  Play,
  Sparkles,
  Thermometer,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import { type AtlasRegionId } from '../../data/atlas';
import { ATLAS_SENSORY, type AtlasPostcard } from '../../data/atlasExperience';
import { ambientSoundscape } from '../../lib/ambientAudio';
import { useLivePortalData } from '../../lib/realtimeCms';
import { AltitudeProfileChart } from './AltitudeProfileChart';
import { AtlasMiniLocator } from './AtlasMiniLocator';
import { HorizonRevealLens } from './HorizonRevealLens';
import { SantaCruzMap } from './SantaCruzMap';

interface LightboxState {
  regionId: AtlasRegionId;
  cards: AtlasPostcard[];
  index: number;
}

export function AtlasPage() {
  const { atlasRegions, herbarium } = useLivePortalData();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialParam = searchParams.get('region') as AtlasRegionId | null;

  const [activeId, setActiveId] = useState<AtlasRegionId>(() =>
    atlasRegions.some((r) => r.id === initialParam) ? (initialParam as AtlasRegionId) : 'guarayos',
  );
  const [dockVisible, setDockVisible] = useState(false);
  const [onMapSection, setOnMapSection] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [autoTour, setAutoTour] = useState(false);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const prologueRef = useRef<HTMLElement>(null);
  const horizonRefs = useRef<Record<string, HTMLElement | null>>({});
  const mapSectionRef = useRef<HTMLElement>(null);
  const scrollProgRef = useRef<HTMLDivElement>(null);

  const activeRegion = useMemo(
    () => atlasRegions.find((r) => r.id === activeId) ?? atlasRegions[0],
    [atlasRegions, activeId],
  );
  const activeSensory = ATLAS_SENSORY[activeRegion.id] ?? ATLAS_SENSORY.chiquitania;

  const jumpTo = useCallback(
    (target: AtlasRegionId | 'map' | 'prologue', stopTour = true) => {
      if (stopTour) setAutoTour(false);
      if (target === 'prologue') {
        prologueRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      if (target === 'map') {
        mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      setActiveId(target);
      setSearchParams({ region: target }, { replace: true });
      horizonRefs.current[target]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [setSearchParams],
  );

  // Si el usuario entra desde otro enlace con ?region=chiquitania, desplazarse suavemente allí
  useEffect(() => {
    if (!initialParam) return;
    if (!atlasRegions.some((r) => r.id === initialParam)) return;
    const t = window.setTimeout(() => {
      horizonRefs.current[initialParam]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 180);
    return () => window.clearTimeout(t);
    // Solo al cargar la ruta con query inicial
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sincronización en vivo del horizonte activo y visibilidad del dock flotante al hacer scroll
  useEffect(() => {
    const prologue = prologueRef.current;
    const mapEl = mapSectionRef.current;

    const dockObs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === prologue) {
            setDockVisible(!entry.isIntersecting);
          } else if (entry.target === mapEl) {
            setOnMapSection(entry.isIntersecting);
          }
        }
      },
      { threshold: 0.18 },
    );

    if (prologue) dockObs.observe(prologue);
    if (mapEl) dockObs.observe(mapEl);

    const regionObs = new IntersectionObserver(
      (entries) => {
        let best: { id: AtlasRegionId; ratio: number } | null = null;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const rid = entry.target.getAttribute('data-region-id') as AtlasRegionId | null;
          if (rid && (!best || entry.intersectionRatio > best.ratio)) {
            best = { id: rid, ratio: entry.intersectionRatio };
          }
        }
        if (best) setActiveId(best.id);
      },
      {
        rootMargin: '-32% 0px -32% 0px',
        threshold: [0.05, 0.25, 0.5, 0.75],
      },
    );

    for (const r of atlasRegions) {
      const el = horizonRefs.current[r.id];
      if (el) regionObs.observe(el);
    }

    return () => {
      dockObs.disconnect();
      regionObs.disconnect();
    };
  }, [atlasRegions]);

  // Fallback JS ligero de progreso de scroll y parallax para navegadores sin animation-timeline
  useEffect(() => {
    const supportsNative =
      typeof CSS !== 'undefined' &&
      CSS.supports('(animation-timeline: scroll()) and (animation-range: 0% 100%)');
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (supportsNative || reduced) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      if (scrollProgRef.current) {
        scrollProgRef.current.style.transform = `scaleX(${ratio})`;
      }
      // Sutil parallax en el fondo del prólogo
      const heroBg = prologueRef.current?.querySelector<HTMLElement>('.ajx-prologue-media');
      if (heroBg && window.scrollY < window.innerHeight * 1.4) {
        const shift = Math.min(80, window.scrollY * 0.14);
        heroBg.style.transform = `translate3d(0, ${shift}px, 0) scale(${1.02 + ratio * 0.18})`;
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    update();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Sincronizar paisaje sonoro ambiental automáticamente con el horizonte visible
  useEffect(() => {
    if (soundOn) ambientSoundscape.setRegion(activeId);
  }, [activeId, soundOn]);

  useEffect(() => {
    return () => {
      ambientSoundscape.stop();
    };
  }, []);

  const toggleSound = () => {
    if (soundOn) {
      ambientSoundscape.stop();
      setSoundOn(false);
    } else {
      ambientSoundscape.start(activeId);
      setSoundOn(true);
    }
  };

  // Expedición automática guiada: avanza al siguiente horizonte cada 11 s (se detiene si el usuario interactúa)
  useEffect(() => {
    if (!autoTour) return;
    const id = window.setInterval(() => {
      const idx = atlasRegions.findIndex((r) => r.id === activeId);
      const next = atlasRegions[(idx + 1) % atlasRegions.length];
      jumpTo(next.id, false);
    }, 11000);
    return () => window.clearInterval(id);
  }, [autoTour, activeId, atlasRegions, jumpTo]);

  // Detener auto-tour si el usuario desplaza manualmente la rueda o pantalla
  useEffect(() => {
    if (!autoTour) return;
    const cancel = () => setAutoTour(false);
    window.addEventListener('wheel', cancel, { passive: true, once: true });
    window.addEventListener('touchmove', cancel, { passive: true, once: true });
    return () => {
      window.removeEventListener('wheel', cancel);
      window.removeEventListener('touchmove', cancel);
    };
  }, [autoTour]);

  // Control nativo de <dialog> para visor ampliado de postales
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (lightbox && !dlg.open) {
      dlg.showModal();
    } else if (!lightbox && dlg.open) {
      dlg.close();
    }
  }, [lightbox]);

  // Flechas izquierda/derecha dentro del visor ampliado
  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setLightbox((prev) =>
          prev ? { ...prev, index: (prev.index + 1) % prev.cards.length } : null,
        );
      } else if (e.key === 'ArrowLeft') {
        setLightbox((prev) =>
          prev ? { ...prev, index: (prev.index - 1 + prev.cards.length) % prev.cards.length } : null,
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  const currentCard = lightbox ? lightbox.cards[lightbox.index] : null;

  return (
    <div className="ajx-page">
      {/* Barra de profundidad de la expedición (complementa la barra superior con pulso dorado) */}
      <div ref={scrollProgRef} className="ajx-exp-progress" aria-hidden="true" />

      {/* =================================================================
          PRÓLOGO — PORTADA CINEMATOGRÁFICA DE EXPEDICIÓN (100svh + parallax)
          ================================================================= */}
      <section
        id="aj-prologo"
        ref={prologueRef}
        className="ajx-prologue"
        aria-labelledby="ajx-prologue-title"
      >
        <div className="ajx-prologue-media" aria-hidden="true">
          <img
            src="/assets/images/editorial/atlas-chiquitania.webp"
            alt=""
            width={1600}
            height={900}
            loading="eager"
            fetchPriority="high"
            decoding="async"
          />
          <div className="ajx-prologue-sunbeam" />
          <div className="ajx-prologue-scrim" />
          <div className="ajx-motes">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>

        <div className="container ajx-prologue-inner">
          <div className="ajx-prologue-top">
            <span className="ajx-glass-pill">
              <Compass size={13} aria-hidden="true" />
              <span>Expedición Territorial · 370.621 km² · 15 provincias</span>
            </span>

            <button
              type="button"
              className={`ajx-glass-btn${soundOn ? ' is-lit' : ''}`}
              aria-label={soundOn ? 'Silenciar sonido ambiental' : 'Activar sonido ambiental'}
              onClick={toggleSound}
            >
              {soundOn ? <Volume2 size={14} aria-hidden="true" /> : <VolumeX size={14} aria-hidden="true" />}
              <span>{soundOn ? 'Sonido activo' : 'Escuchar el monte'}</span>
            </button>
          </div>

          <div className="ajx-prologue-copy">
            <span className="ajx-eyebrow">
              <Sparkles size={13} aria-hidden="true" />
              Área de Medicina Tradicional · SEDES Santa Cruz
            </span>
            <h1 id="ajx-prologue-title" className="ajx-prologue-title">
              Recorre la <em>medicina viva</em>
              <br />
              de Santa Cruz.
            </h1>
            <p className="ajx-prologue-lead">
              Un viaje continuo desde los palmerales húmedos de Guarayos hasta las quebradas de la
              Cordillera. Desliza para sentir cada paisaje, escuchar su atmósfera, comparar el
              territorio con su flora real y ubicar las 15 provincias en el mapa vivo.
            </p>

            <div className="ajx-prologue-actions">
              <button
                type="button"
                className="ajx-btn-gold"
                onClick={() => jumpTo('guarayos', true)}
              >
                <span>Comenzar la expedición</span>
                <ArrowDown size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="ajx-btn-glass"
                onClick={() => {
                  setAutoTour(true);
                  jumpTo('guarayos', false);
                }}
              >
                <Play size={15} aria-hidden="true" />
                <span>Viaje automático</span>
              </button>
              <button
                type="button"
                className="ajx-btn-text-light"
                onClick={() => jumpTo('map', true)}
              >
                <span>Ir al mapa (15 prov.)</span>
                <ChevronRight size={15} aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Perfil topográfico interactivo del gradiente cruceño (250 m → 1.950 m) */}
          <AltitudeProfileChart
            activeRegionId={activeId}
            onSelect={(id) => jumpTo(id, true)}
            variant="dark"
          />

          {/* 4 portales fotográficos para elegir por dónde empezar el recorrido */}
          <nav className="ajx-portal-strip" aria-label="Saltar a un horizonte de Santa Cruz">
            {atlasRegions.map((item) => {
              const s = ATLAS_SENSORY[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  className="ajx-portal-card"
                  onClick={() => jumpTo(item.id, true)}
                >
                  <img src={item.heroImage} alt="" width={160} height={110} loading="eager" />
                  <div>
                    <span className="ajx-portal-meta">
                      {item.index} · {s.elevation}
                    </span>
                    <strong>{item.shortName}</strong>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>
      </section>

      {/* =================================================================
          RIEL VERTICAL DE CAPÍTULOS Y ALTITUD (Escritorio derecho)
          ================================================================= */}
      <aside
        className={`ajx-chapter-rail${dockVisible ? ' is-visible' : ''}`}
        aria-label="Índice de la expedición"
      >
        {atlasRegions.map((item) => {
          const current = !onMapSection && activeId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`ajx-rail-dot${current ? ' is-active' : ''}`}
              aria-label={`Ir a ${item.shortName}`}
              onClick={() => jumpTo(item.id, true)}
            >
              <span className="ajx-rail-label">
                {item.index} · {item.shortName}
              </span>
              <i />
            </button>
          );
        })}
        <button
          type="button"
          className={`ajx-rail-dot${onMapSection ? ' is-active' : ''}`}
          aria-label="Ir al mapa de 15 provincias"
          onClick={() => jumpTo('map', true)}
        >
          <span className="ajx-rail-label">05 · Mapa 15 Prov.</span>
          <i />
        </button>
      </aside>

      {/* =================================================================
          HORIZONTES 01 → 04 · EXPEDICIÓN SCROLLYTELLING CONTINUA
          Cada territorio tiene su propio escenario sticky a pantalla completa
          con relatos de cristal esmerilado y lente interactivo "paisaje ↔ remedio",
          seguido de un puente luminoso en papel porcelana con postales y botánica.
          ================================================================= */}
      {atlasRegions.map((region) => {
        const sensory = ATLAS_SENSORY[region.id] ?? ATLAS_SENSORY.chiquitania;
        const featuredPlants = region.featuredPlantIds
          .map((pid) => herbarium.find((p) => p.id === pid))
          .filter((p): p is NonNullable<typeof p> => Boolean(p));

        return (
          <article
            key={region.id}
            id={`hz-${region.id}`}
            data-region-id={region.id}
            ref={(el) => {
              horizonRefs.current[region.id] = el;
            }}
            className="ajx-horizon"
            aria-labelledby={`hz-title-${region.id}`}
          >
            {/* FASE A: Escenario inmersivo sticky a sangre con historia y lente interactivo */}
            <div className="ajx-scrolly-track">
              <div className="ajx-sticky-stage" aria-hidden="true">
                <img
                  src={region.heroImage}
                  alt=""
                  width={1600}
                  height={900}
                  loading="lazy"
                  decoding="async"
                  className="ajx-stage-photo"
                />
                <div
                  className="ajx-stage-tint"
                  style={{ background: sensory.backdropTint }}
                />
                <div className="ajx-stage-scrim" />
                <span className="ajx-giant-num">{region.index}</span>
                <div className="ajx-motes">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
                <div className="ajx-stage-hud">
                  <span>
                    <Compass size={12} /> {sensory.coordinates}
                  </span>
                  <span>
                    <Mountain size={12} /> {sensory.elevation}
                  </span>
                </div>
              </div>

              <div className="container ajx-scrolly-beats">
                {/* Beat 1: Llegada al territorio */}
                <div className="ajx-beat ajx-beat-hero ajx-reveal">
                  <span className="ajx-eyebrow">
                    Horizonte {region.index} / 04 · {region.peoples}
                  </span>
                  <h2 id={`hz-title-${region.id}`} className="ajx-horizon-title">
                    {region.title}
                  </h2>
                  <p className="ajx-horizon-sub">{region.subtitle}</p>

                  <div className="ajx-beat-badges">
                    <div className="ajx-metric-glass">
                      <strong>{sensory.keyMetric.value}</strong>
                      <span>{sensory.keyMetric.label}</span>
                    </div>
                    <div className="ajx-telemetry-glass">
                      <span>
                        <Thermometer size={13} aria-hidden="true" />
                        {sensory.climate}
                      </span>
                      <span>
                        <Wind size={13} aria-hidden="true" />
                        Lengua {region.language}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Beat 2: Sentir el lugar (tarjeta esmerilada luminosa con retrato cultural real) */}
                <div className="ajx-beat ajx-beat-story ajx-reveal">
                  <div className="ajx-glass-panel">
                    <figure className="ajx-panel-photo">
                      <img
                        src={sensory.cultureImage}
                        alt={sensory.cultureAlt}
                        width={900}
                        height={720}
                        loading="lazy"
                        decoding="async"
                      />
                      <figcaption>{sensory.cultureLabel}</figcaption>
                    </figure>

                    <div className="ajx-panel-copy">
                      <span className="v10-kicker">Sentir el lugar · {sensory.bestSeason}</span>
                      <h3 className="v10-serif-h2">{sensory.chapterTitle}</h3>
                      <p className="ajx-prose">{sensory.sensoryParagraph}</p>
                      <p className="ajx-prose is-muted">{region.storyLead}</p>
                      <blockquote className="ajx-quote">{sensory.cultureQuote}</blockquote>

                      <div className="ajx-aroma-chip">
                        <Wind size={14} aria-hidden="true" />
                        <span>
                          <strong>Aroma del monte:</strong> {sensory.aroma}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Beat 3: Lente interactivo "Del paisaje al remedio" */}
                <div className="ajx-beat ajx-beat-lens ajx-reveal">
                  <div className="ajx-lens-wrap">
                    <div className="ajx-lens-head">
                      <span className="ajx-eyebrow">
                        <Sparkles size={13} aria-hidden="true" />
                        Experiencia interactiva · Desliza la lente
                      </span>
                      <h3>Del paisaje al remedio real</h3>
                    </div>
                    <HorizonRevealLens lens={sensory.revealLens} />
                  </div>
                </div>
              </div>
            </div>

            {/* FASE B: Puente luminoso en papel porcelana (Postales + Farmacia Viva + Salud Pública) */}
            <div className="ajx-paper-bridge">
              <div className="container ajx-bridge-stack">
                {/* Postales reales con visor nativo <dialog> */}
                <section className="ajx-bridge-block" aria-label={`Postales de ${region.shortName}`}>
                  <div className="ajx-section-head">
                    <div>
                      <span className="v10-kicker">Postales reales · {region.index}</span>
                      <h3 className="v10-serif-h2">
                        Miradas de <em>{region.shortName}</em>
                      </h3>
                    </div>
                    <p className="ajx-hint">Toca una postal para abrirla a pantalla completa</p>
                  </div>

                  <div className="ajx-filmstrip">
                    {sensory.postcards.map((card, cIdx) => (
                      <button
                        key={`${region.id}-${card.place}`}
                        type="button"
                        className="ajx-postcard"
                        onClick={() =>
                          setLightbox({ regionId: region.id, cards: sensory.postcards, index: cIdx })
                        }
                      >
                        <div className="ajx-postcard-media">
                          <img src={card.image} alt={card.alt} width={800} height={600} loading="lazy" />
                          <span className="ajx-postcard-coords">{card.coords}</span>
                        </div>
                        <div className="ajx-postcard-body">
                          <strong>{card.place}</strong>
                          <p>{card.caption}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>

                {/* La farmacia viva del monte (5 láminas alineadas en 1 fila escritorio / carrusel móvil) */}
                <section
                  className="ajx-bridge-block"
                  aria-label={`Plantas medicinales de ${region.shortName}`}
                >
                  <div className="v10-split-head is-align-end">
                    <div>
                      <span className="v10-kicker">Botánica ancestral</span>
                      <h3 className="v10-serif-h2">
                        La farmacia viva de <em>{region.shortName}</em>
                      </h3>
                    </div>
                    <Link
                      to={`/herbario?region=${encodeURIComponent(region.herbariumFilter)}`}
                      className="v10-inline-link"
                    >
                      <span>Ver todas en el Herbario</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>

                  <div className="ajx-plants-row">
                    {featuredPlants.map((plant, idx) => (
                      <Link
                        key={plant.id}
                        to={`/herbario?planta=${plant.id}`}
                        className="ajx-plant-plate"
                      >
                        <div className="ajx-plant-media">
                          <img
                            src={plant.imageUrl}
                            alt={plant.commonName}
                            width={720}
                            height={540}
                            loading="lazy"
                          />
                          <span className="ajx-plate-num">Fig. {String(idx + 1).padStart(2, '0')}</span>
                        </div>
                        <div className="ajx-plant-body">
                          <span className="v10-kicker-sm">{plant.family}</span>
                          <h4>{plant.commonName}</h4>
                          <p className="ajx-plant-sci">{plant.scientificName}</p>
                          <p className="ajx-plant-use">{plant.traditionalUse}</p>
                          <span className="v10-card-link">
                            Abrir ficha <ChevronRight size={13} aria-hidden="true" />
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>

                {/* Franja institucional limpia con municipios y puente al mapa real */}
                <div className="ajx-territory-bar">
                  <div className="ajx-territory-main">
                    <span className="ajx-safci-pill">
                      <Leaf size={14} aria-hidden="true" />
                      {region.safciNote}
                    </span>
                    <p className="ajx-munis">
                      <strong>Municipios:</strong> {region.municipalities.join(' · ')}
                    </p>
                  </div>
                  <div className="ajx-territory-actions">
                    <a
                      href={region.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="v10-inline-link"
                    >
                      <span>{region.sourceLabel}</span>
                      <ExternalLink size={13} aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      className="v10-btn-emerald"
                      onClick={() => {
                        setActiveId(region.id);
                        jumpTo('map', true);
                      }}
                    >
                      <MapPin size={14} aria-hidden="true" />
                      <span>Ubicar en el mapa</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </article>
        );
      })}

      {/* =================================================================
          CAPÍTULO 05 — SANTUARIO CARTOGRÁFICO DE SANTA CRUZ (15 PROVINCIAS)
          ================================================================= */}
      <section
        id="aj-mapa-territorio"
        ref={mapSectionRef}
        className="ajx-map-finale"
        aria-labelledby="ajx-map-title"
      >
        <div className="container">
          <div className="ajx-section-head">
            <div>
              <span className="v10-kicker">Capítulo 05 · Cartografía viva de Santa Cruz</span>
              <h2 id="ajx-map-title" className="v10-serif-h2">
                Explora las <em>15 provincias</em> y su red de salud
              </h2>
            </div>
            <p className="ajx-hint">
              Cambia entre las 15 provincias limpias y la vista satelital real
            </p>
          </div>

          <div className="ajx-map-grid">
            <div className="ajx-map-col">
              <SantaCruzMap
                activeRegionId={activeId}
                onSelectRegion={(id) => {
                  setActiveId(id);
                  setSearchParams({ region: id }, { replace: true });
                }}
                defaultView="vector"
              />
            </div>

            <aside className="ajx-finale-card">
              <span className="v10-kicker-sm">Territorio seleccionado · Ley N.º 459</span>
              <h3>{activeRegion.title}</h3>
              <p className="ajx-prose">{activeRegion.territoryDetail}</p>
              <p className="ajx-prose is-muted">{activeRegion.knowledgeDetail}</p>

              <div className="ajx-finale-stats">
                <div>
                  <strong>{activeSensory.elevation}</strong>
                  <span>Altitud</span>
                </div>
                <div>
                  <strong>{activeSensory.climate.split('·')[0].trim()}</strong>
                  <span>Clima</span>
                </div>
                <div>
                  <strong>{activeRegion.municipalities.length}</strong>
                  <span>Municipios clave</span>
                </div>
              </div>

              <div className="ajx-finale-links">
                <Link to="/contacto" className="v10-btn-emerald">
                  <MapPin size={15} aria-hidden="true" />
                  <span>Ubicar los 65 centros de salud</span>
                </Link>
                <Link to="/herbario" className="v10-btn-porcelain">
                  <Flower2 size={15} aria-hidden="true" />
                  <span>Herbario Digital (16 especies)</span>
                </Link>
                <Link to="/editor-pdf" className="v10-btn-porcelain">
                  <FilePenLine size={15} aria-hidden="true" />
                  <span>Llenar formularios oficiales</span>
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* =================================================================
          DOCK FLOTANTE DE EXPEDICIÓN (Mapa localizador + Audio + Auto-viaje)
          ================================================================= */}
      <nav
        className={`ajx-exp-dock${dockVisible ? ' is-visible' : ''}`}
        aria-label="Navegación rápida de la expedición"
      >
        <div className="ajx-dock-locator">
          <AtlasMiniLocator activeRegionId={activeId} onJump={(id) => jumpTo(id, true)} />
        </div>

        <div className="ajx-dock-tabs">
          {atlasRegions.map((item) => {
            const active = !onMapSection && activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`ajx-dock-pill${active ? ' is-active' : ''}`}
                onClick={() => jumpTo(item.id, true)}
              >
                <span>{item.index}</span>
                <strong>{item.shortName}</strong>
              </button>
            );
          })}
          <button
            type="button"
            className={`ajx-dock-pill${onMapSection ? ' is-active' : ''}`}
            onClick={() => jumpTo('map', true)}
          >
            <MapPin size={12} aria-hidden="true" />
            <strong>Mapa</strong>
          </button>
        </div>

        <div className="ajx-dock-controls">
          <button
            type="button"
            className={`ajx-dock-icon${autoTour ? ' is-lit' : ''}`}
            aria-label={autoTour ? 'Pausar viaje automático' : 'Iniciar viaje automático'}
            onClick={() => {
              if (autoTour) {
                setAutoTour(false);
              } else {
                setAutoTour(true);
                const idx = atlasRegions.findIndex((r) => r.id === activeId);
                const next = atlasRegions[(idx + 1) % atlasRegions.length];
                jumpTo(onMapSection ? 'guarayos' : next.id, false);
              }
            }}
          >
            {autoTour ? <Pause size={14} /> : <Play size={14} />}
          </button>
          <button
            type="button"
            className={`ajx-dock-icon${soundOn ? ' is-lit' : ''}`}
            aria-label={soundOn ? 'Silenciar paisaje sonoro' : 'Activar paisaje sonoro'}
            onClick={toggleSound}
          >
            {soundOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
          </button>
        </div>
      </nav>

      {/* =================================================================
          VISOR NATIVO <dialog> DE POSTALES (Esc + clic fuera + flechas)
          ================================================================= */}
      <dialog
        ref={dialogRef}
        className="ajx-dialog"
        aria-label={currentCard?.place ?? 'Postal del Atlas'}
        onCancel={(e) => {
          e.preventDefault();
          setLightbox(null);
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) setLightbox(null);
        }}
      >
        {lightbox && currentCard && (
          <div className="ajx-dialog-card">
            <button
              type="button"
              className="ajx-dialog-close"
              aria-label="Cerrar postal"
              onClick={() => setLightbox(null)}
            >
              <X size={18} />
            </button>

            <div className="ajx-dialog-media">
              <img src={currentCard.image} alt={currentCard.alt} />
              {lightbox.cards.length > 1 && (
                <>
                  <button
                    type="button"
                    className="ajx-dialog-nav is-prev"
                    aria-label="Postal anterior"
                    onClick={() =>
                      setLightbox((prev) =>
                        prev
                          ? { ...prev, index: (prev.index - 1 + prev.cards.length) % prev.cards.length }
                          : null,
                      )
                    }
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <button
                    type="button"
                    className="ajx-dialog-nav is-next"
                    aria-label="Siguiente postal"
                    onClick={() =>
                      setLightbox((prev) =>
                        prev ? { ...prev, index: (prev.index + 1) % prev.cards.length } : null,
                      )
                    }
                  >
                    <ArrowRight size={18} />
                  </button>
                </>
              )}
            </div>

            <div className="ajx-dialog-caption">
              <div className="ajx-dialog-meta">
                <span>{currentCard.coords}</span>
                <span>
                  {lightbox.index + 1} / {lightbox.cards.length}
                </span>
              </div>
              <h3>{currentCard.place}</h3>
              <p>{currentCard.caption}</p>
              {currentCard.credit && <small>{currentCard.credit}</small>}
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
