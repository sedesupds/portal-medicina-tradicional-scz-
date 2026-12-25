import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Compass,
  ExternalLink,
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
import { SantaCruzMap } from './SantaCruzMap';

export function AtlasPage() {
  const { atlasRegions, herbarium } = useLivePortalData();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialParam = searchParams.get('region') as AtlasRegionId | null;
  const validInitial = atlasRegions.some((r) => r.id === initialParam)
    ? (initialParam as AtlasRegionId)
    : 'chiquitania';

  const [activeId, setActiveId] = useState<AtlasRegionId>(validInitial);
  const [tourPlaying, setTourPlaying] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [lightbox, setLightbox] = useState<AtlasPostcard | null>(null);

  const activeIndex = atlasRegions.findIndex((r) => r.id === activeId);
  const region = atlasRegions[activeIndex] ?? atlasRegions[0];
  const sensory = ATLAS_SENSORY[region.id] ?? ATLAS_SENSORY.chiquitania;

  const featuredPlants = region.featuredPlantIds
    .map((pid) => herbarium.find((p) => p.id === pid))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const selectRegion = (id: AtlasRegionId, pauseTour = false) => {
    setActiveId(id);
    setSearchParams({ region: id }, { replace: true });
    if (pauseTour) setTourPlaying(false);
  };

  const stepRegion = (delta: number) => {
    const nextIdx = (activeIndex + delta + atlasRegions.length) % atlasRegions.length;
    selectRegion(atlasRegions[nextIdx].id, true);
  };

  const toggleSound = () => {
    if (soundOn) {
      ambientSoundscape.stop();
      setSoundOn(false);
    } else {
      ambientSoundscape.start(activeId);
      setSoundOn(true);
    }
  };

  // Sincronizar paisaje sonoro al cambiar de territorio
  useEffect(() => {
    if (soundOn) ambientSoundscape.setRegion(activeId);
  }, [activeId, soundOn]);

  // Apagar audio suavemente al salir del Atlas
  useEffect(() => {
    return () => {
      ambientSoundscape.stop();
    };
  }, []);

  // Recorrido guiado automático (como un documental interactivo)
  useEffect(() => {
    if (!tourPlaying) return;
    const timer = window.setInterval(() => {
      setActiveId((prev) => {
        const idx = atlasRegions.findIndex((r) => r.id === prev);
        const next = atlasRegions[(idx + 1) % atlasRegions.length];
        return next.id;
      });
    }, 8500);
    return () => window.clearInterval(timer);
  }, [tourPlaying, atlasRegions]);

  // Teclado: flechas para viajar y Escape para cerrar postal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightbox(null);
        return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') {
        const nextIdx = (activeIndex + 1) % atlasRegions.length;
        setActiveId(atlasRegions[nextIdx].id);
        setTourPlaying(false);
      } else if (e.key === 'ArrowLeft') {
        const prevIdx = (activeIndex - 1 + atlasRegions.length) % atlasRegions.length;
        setActiveId(atlasRegions[prevIdx].id);
        setTourPlaying(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, atlasRegions]);

  return (
    <div className="aj-page">
      {/* 1. ESCENARIO CINEMATOGRÁFICO A SANGRE (Te transporta al territorio desde el primer segundo) */}
      <section className="aj-cinema" aria-label={`Destino actual: ${region.title}`}>
        {tourPlaying && (
          <div key={`prog-${region.id}`} className="aj-progress-bar" aria-hidden="true" />
        )}

        {/* Paisajes a pantalla completa con crossfade y Ken Burns suave */}
        <div className="aj-backdrop-stack" aria-hidden="true">
          {atlasRegions.map((item) => (
            <img
              key={item.id}
              src={item.heroImage}
              alt=""
              width={1344}
              height={756}
              loading={item.id === activeId || item.id === validInitial ? 'eager' : 'lazy'}
              decoding="async"
              className={`aj-backdrop-img${item.id === activeId ? ' is-active' : ''}`}
            />
          ))}
          <div className="aj-cinema-scrim" />
          <div className="aj-motes">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>

        {/* Barra superior de atmósfera: coordenadas + sonido ambiental opcional */}
        <div className="container aj-cinema-top">
          <span className="aj-coords-pill">
            <Compass size={13} aria-hidden="true" />
            <span>
              {region.index} / 04 · {sensory.coordinates}
            </span>
          </span>

          <button
            type="button"
            className={`aj-sound-btn${soundOn ? ' is-on' : ''}`}
            aria-pressed={soundOn}
            onClick={toggleSound}
          >
            {soundOn ? <Volume2 size={14} aria-hidden="true" /> : <VolumeX size={14} aria-hidden="true" />}
            <span>{soundOn ? `Sonido: ${sensory.soundLabel}` : 'Escuchar ambiente'}</span>
          </button>
        </div>

        {/* Titular inmersivo en Newsreader serif + controles de viaje */}
        <div className="container aj-cinema-content">
          <div key={region.id} className="aj-cinema-copy">
            <span className="aj-origin-eyebrow">
              <Sparkles size={13} aria-hidden="true" />
              {region.peoples} · Lengua {region.language}
            </span>
            <h1 className="aj-cinema-title">{region.title}</h1>
            <p className="aj-cinema-sub">{region.subtitle}</p>
          </div>

          <div className="aj-cinema-controls">
            <button
              type="button"
              className="aj-ctrl-circle"
              aria-label="Destino anterior"
              onClick={() => stepRegion(-1)}
            >
              <ArrowLeft size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={`aj-ctrl-play${tourPlaying ? ' is-playing' : ''}`}
              aria-pressed={tourPlaying}
              onClick={() => setTourPlaying((p) => !p)}
            >
              {tourPlaying ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
              <span>{tourPlaying ? 'Pausar viaje' : 'Iniciar viaje guiado'}</span>
            </button>
            <button
              type="button"
              className="aj-ctrl-circle"
              aria-label="Siguiente destino"
              onClick={() => stepRegion(1)}
            >
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* 2. DOCK DE DESTINOS (4 píldoras fotográficas para viajar de 1 toque + datos reales del clima) */}
      <div className="container aj-dock-wrap">
        <nav className="aj-route-dock" aria-label="Elegir destino del Atlas">
          {atlasRegions.map((item) => {
            const active = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                className={`aj-dest-card${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => selectRegion(item.id, true)}
              >
                <img src={item.heroImage} alt="" width={120} height={80} loading="lazy" />
                <div>
                  <span>{item.index}</span>
                  <strong>{item.shortName}</strong>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="aj-telemetry" aria-label="Condiciones del ecosistema">
          <div>
            <Mountain size={14} aria-hidden="true" />
            <span>
              <small>Altitud</small>
              <strong>{sensory.elevation}</strong>
            </span>
          </div>
          <div>
            <Thermometer size={14} aria-hidden="true" />
            <span>
              <small>Clima</small>
              <strong>{sensory.climate}</strong>
            </span>
          </div>
          <div>
            <Wind size={14} aria-hidden="true" />
            <span>
              <small>Aroma del monte</small>
              <strong>{sensory.aroma}</strong>
            </span>
          </div>
          <div>
            <Sparkles size={14} aria-hidden="true" />
            <span>
              <small>Época ideal</small>
              <strong>{sensory.bestSeason}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* 3. CAPÍTULO 01 — SENTIR EL LUGAR (Foto real cultural + relato sensorial inmersivo) */}
      <section className="aj-band aj-band-page" aria-labelledby="aj-ch1-title">
        <div className="container aj-chapter-split">
          <figure className="aj-culture-frame">
            <img
              src={sensory.cultureImage}
              alt={sensory.cultureAlt}
              width={960}
              height={760}
              loading="lazy"
              decoding="async"
            />
            <figcaption>{sensory.cultureLabel}</figcaption>
          </figure>

          <div className="aj-chapter-copy">
            <span className="v10-kicker">Capítulo 01 · Sentir el lugar</span>
            <h2 id="aj-ch1-title" className="v10-serif-h2">
              {sensory.chapterTitle}
            </h2>
            <p className="aj-prose">{sensory.sensoryParagraph}</p>
            <p className="aj-prose is-muted">{region.storyLead}</p>
            <blockquote className="aj-quote">{sensory.cultureQuote}</blockquote>
            <div className="aj-inline-actions">
              <a href="#aj-mapa-territorio" className="v10-btn-emerald">
                <MapPin size={15} aria-hidden="true" />
                <span>Ver en el mapa de Santa Cruz</span>
              </a>
              <button
                type="button"
                className="v10-btn-porcelain"
                onClick={() => stepRegion(1)}
              >
                <span>Siguiente destino</span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. CAPÍTULO 02 — POSTALES REALES DEL TERRITORIO (Tira deslizable con 1 pulgar en iPhone) */}
      <section className="aj-band aj-band-paper" aria-labelledby="aj-ch2-title">
        <div className="container">
          <div className="aj-section-head">
            <div>
              <span className="v10-kicker">Capítulo 02 · Postales reales</span>
              <h2 id="aj-ch2-title" className="v10-serif-h2">
                Miradas de <em>{region.shortName}</em>
              </h2>
            </div>
            <p className="aj-swipe-hint">Toca una postal para abrirla en grande</p>
          </div>

          <div className="aj-filmstrip">
            {sensory.postcards.map((card) => (
              <button
                key={`${region.id}-${card.place}`}
                type="button"
                className="aj-postcard"
                onClick={() => setLightbox(card)}
              >
                <div className="aj-postcard-media">
                  <img src={card.image} alt={card.alt} width={800} height={600} loading="lazy" />
                  <span className="aj-postcard-coords">{card.coords}</span>
                </div>
                <div className="aj-postcard-body">
                  <strong>{card.place}</strong>
                  <p>{card.caption}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 5. CAPÍTULO 03 — LA FARMACIA VIVA DEL MONTE (Grandes láminas botánicas) */}
      <section className="aj-band aj-band-page" aria-labelledby="aj-ch3-title">
        <div className="container">
          <div className="v10-split-head is-align-end">
            <div>
              <span className="v10-kicker">Capítulo 03 · Botánica ancestral</span>
              <h2 id="aj-ch3-title" className="v10-serif-h2">
                La farmacia viva de <em>{region.shortName}</em>
              </h2>
            </div>
            <Link
              to={`/herbario?region=${encodeURIComponent(region.herbariumFilter)}`}
              className="v10-inline-link"
            >
              <span>Ver todas en el Herbario</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <div className="aj-plants-row">
            {featuredPlants.map((plant, idx) => (
              <Link key={plant.id} to={`/herbario?planta=${plant.id}`} className="aj-plant-plate">
                <div className="aj-plant-media">
                  <img src={plant.imageUrl} alt={plant.commonName} width={720} height={540} loading="lazy" />
                  <span className="aj-plate-num">Fig. {String(idx + 1).padStart(2, '0')}</span>
                </div>
                <div className="aj-plant-body">
                  <span className="v10-kicker-sm">{plant.family}</span>
                  <h3>{plant.commonName}</h3>
                  <p className="aj-plant-sci">{plant.scientificName}</p>
                  <p className="aj-plant-use">{plant.traditionalUse}</p>
                  <span className="v10-card-link">
                    Abrir ficha completa <ChevronRight size={13} aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6. CAPÍTULO 04 — MAPA DE LAS 15 PROVINCIAS DE SANTA CRUZ + SALUD INTERCULTURAL */}
      <section id="aj-mapa-territorio" className="aj-band aj-band-paper" aria-labelledby="aj-ch4-title">
        <div className="container">
          <div className="aj-section-head">
            <div>
              <span className="v10-kicker">Capítulo 04 · Cartografía y salud</span>
              <h2 id="aj-ch4-title" className="v10-serif-h2">
                Donde el saber se une con <em>Santa Cruz</em>
              </h2>
            </div>
          </div>

          <div className="aj-map-grid">
            <div className="aj-map-col">
              <SantaCruzMap
                activeRegionId={activeId}
                onSelectRegion={(id) => selectRegion(id, true)}
                defaultView="vector"
              />
            </div>

            <aside className="aj-info-card">
              <span className="v10-kicker-sm">Articulación territorial · Ley N.º 459</span>
              <h3>{region.shortName} en la red pública</h3>
              <p className="aj-prose">{region.territoryDetail}</p>
              <p className="aj-prose">{region.knowledgeDetail}</p>
              <div className="aj-safci-box">
                <Leaf size={15} aria-hidden="true" />
                <span>{region.safciNote}</span>
              </div>
              <p className="aj-munis">
                <strong>Municipios:</strong> {region.municipalities.join(' · ')}
              </p>
              <a
                href={region.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="v10-inline-link"
              >
                <span>Fuente verificable: {region.sourceLabel}</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>

              <div className="aj-next-banner">
                <Link to="/contacto" className="v10-btn-emerald">
                  <MapPin size={15} aria-hidden="true" />
                  <span>Ubicar centros de salud</span>
                </Link>
                <button
                  type="button"
                  className="v10-btn-porcelain"
                  onClick={() => {
                    stepRegion(1);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  <span>Viajar al siguiente territorio</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Lightbox para ver postales reales en pantalla completa */}
      {lightbox && (
        <div
          className="aj-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.place}
          onClick={() => setLightbox(null)}
        >
          <div className="aj-lightbox-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="aj-lightbox-close"
              aria-label="Cerrar postal"
              onClick={() => setLightbox(null)}
            >
              <X size={18} />
            </button>
            <img src={lightbox.image} alt={lightbox.alt} />
            <div className="aj-lightbox-caption">
              <span>{lightbox.coords}</span>
              <h3>{lightbox.place}</h3>
              <p>{lightbox.caption}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
