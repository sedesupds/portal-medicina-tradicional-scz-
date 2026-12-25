import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Leaf,
  MapPin,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';
import { type AtlasRegionId } from '../../data/atlas';
import { useLivePortalData } from '../../lib/realtimeCms';
import { SantaCruzMap } from './SantaCruzMap';

type StoryTab = 'territorio' | 'saberes' | 'plantas';

export function AtlasPage() {
  const { atlasRegions, herbarium } = useLivePortalData();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialParam = searchParams.get('region') as AtlasRegionId | null;
  const validInitial = atlasRegions.some((r) => r.id === initialParam)
    ? (initialParam as AtlasRegionId)
    : 'chiquitania';

  const [activeId, setActiveId] = useState<AtlasRegionId>(validInitial);
  const [storyTab, setStoryTab] = useState<StoryTab>('territorio');
  const [tourPlaying, setTourPlaying] = useState(false);

  const activeIndex = atlasRegions.findIndex((r) => r.id === activeId);
  const region = atlasRegions[activeIndex] ?? atlasRegions[0];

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

  useEffect(() => {
    if (!tourPlaying) return;
    const timer = window.setInterval(() => {
      setActiveId((prev) => {
        const idx = atlasRegions.findIndex((r) => r.id === prev);
        const next = atlasRegions[(idx + 1) % atlasRegions.length];
        return next.id;
      });
    }, 7500);
    return () => window.clearInterval(timer);
  }, [tourPlaying, atlasRegions]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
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
    <div className="atlas-lum-page">
      {/* 1. Cabecera editorial luminosa — 100% coherente con Inicio, Herbario, Biblioteca y Contacto */}
      <section className="page-intro atlas-lum-intro">
        <div className="container">
          <div className="atlas-lum-topbar">
            <div>
              <span className="eyebrow">
                <Sparkles size={13} aria-hidden="true" style={{ display: 'inline', marginRight: 6 }} />
                Atlas Bio-Cultural · 15 provincias reales
              </span>
              <h1 className="page-title" style={{ marginTop: '0.35rem' }}>
                Territorios y saberes de <em>Santa Cruz</em>
              </h1>
              <p className="section-lead" style={{ maxWidth: '46rem' }}>
                Busca tu provincia o municipio, explora el relieve real y satélite o recorre las
                cuatro macro-regiones bio-culturales vinculadas a sus redes de salud y plantas medicinales.
              </p>
            </div>

            <div className="atlas-lum-controls">
              <button
                type="button"
                className="atlas-lum-tour"
                aria-pressed={tourPlaying}
                onClick={() => setTourPlaying((prev) => !prev)}
              >
                {tourPlaying ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
                <span>{tourPlaying ? 'Pausar' : 'Recorrer'}</span>
              </button>
              <button
                type="button"
                className="atlas-lum-arrow"
                aria-label="Región anterior"
                onClick={() => stepRegion(-1)}
              >
                <ArrowLeft size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="atlas-lum-arrow"
                aria-label="Siguiente región"
                onClick={() => stepRegion(1)}
              >
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>

          <nav className="atlas-lum-tabs" aria-label="Seleccionar territorio del Atlas">
            {atlasRegions.map((item) => {
              const active = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`atlas-lum-tab${active ? ' is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => selectRegion(item.id, true)}
                >
                  <span className="atlas-lum-tab-idx">{item.index}</span>
                  <span>{item.shortName}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </section>

      {/* 2. Escenario principal luminoso: Mapa ciudadano real + Ficha editorial del territorio */}
      <section className="section-block atlas-lum-body">
        <div className="container">
          <div className="atlas-lum-grid">
            {/* Mapa ciudadano real con búsqueda de municipios y toggle Relieve/Satélite/Calles/15 Prov */}
            <div className="atlas-lum-map-col">
              <SantaCruzMap
                activeRegionId={activeId}
                onSelectRegion={(id) => selectRegion(id, true)}
                defaultView="vector"
              />
            </div>

            {/* Tarjeta editorial del territorio + fotografía panorámica enmarcada */}
            <article key={region.id} className="atlas-lum-story">
              <div className="atlas-lum-banner">
                <img
                  src={region.heroImage}
                  alt={region.heroAlt}
                  width={1344}
                  height={756}
                  loading="eager"
                  decoding="async"
                />
                <div className="atlas-lum-banner-scrim" aria-hidden="true" />
                <div className="atlas-lum-banner-copy">
                  <span className="v10-theater-kicker">
                    {region.index} / 04 · {region.peoples}
                  </span>
                  <h2>{region.title}</h2>
                  <p>{region.subtitle}</p>
                </div>
              </div>

              <div className="atlas-lum-story-inner">
                <p className="atlas-lum-lead">{region.storyLead}</p>

                <div className="atlas-lum-story-tabs" role="tablist" aria-label="Capas del territorio">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={storyTab === 'territorio'}
                    className={`atlas-lum-subtab${storyTab === 'territorio' ? ' is-active' : ''}`}
                    onClick={() => setStoryTab('territorio')}
                  >
                    Territorio y lengua
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={storyTab === 'saberes'}
                    className={`atlas-lum-subtab${storyTab === 'saberes' ? ' is-active' : ''}`}
                    onClick={() => setStoryTab('saberes')}
                  >
                    Saberes y Ley 459
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={storyTab === 'plantas'}
                    className={`atlas-lum-subtab${storyTab === 'plantas' ? ' is-active' : ''}`}
                    onClick={() => setStoryTab('plantas')}
                  >
                    Plantas clave ({featuredPlants.length})
                  </button>
                </div>

                <div className="atlas-lum-panel" role="tabpanel">
                  {storyTab === 'territorio' && (
                    <div className="atlas-lum-panel-stack">
                      <p>{region.territoryDetail}</p>
                      <dl className="atlas-lum-facts">
                        <div>
                          <dt>Lengua originaria</dt>
                          <dd>{region.language}</dd>
                        </div>
                        <div>
                          <dt>Ecosistema</dt>
                          <dd>{region.ecosystem}</dd>
                        </div>
                        <div className="atlas-fact-wide">
                          <dt>
                            <MapPin size={13} aria-hidden="true" style={{ display: 'inline', marginRight: 4 }} />
                            Municipios de articulación
                          </dt>
                          <dd>{region.municipalities.join(' · ')}</dd>
                        </div>
                      </dl>
                    </div>
                  )}

                  {storyTab === 'saberes' && (
                    <div className="atlas-lum-panel-stack">
                      <p>{region.knowledgeDetail}</p>
                      <p className="atlas-lum-safci">{region.safciNote}</p>
                      <a
                        href={region.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="v10-inline-link"
                      >
                        <span>Fuente: {region.sourceLabel}</span>
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    </div>
                  )}

                  {storyTab === 'plantas' && (
                    <div className="atlas-plants-grid">
                      {featuredPlants.map((plant) => (
                        <Link
                          key={plant.id}
                          to={`/herbario?planta=${plant.id}`}
                          className="atlas-lum-plant"
                        >
                          <img
                            src={plant.imageUrl}
                            alt={plant.commonName}
                            width={96}
                            height={72}
                            loading="lazy"
                          />
                          <div>
                            <strong>{plant.commonName}</strong>
                            <span>{plant.scientificName}</span>
                          </div>
                          <ArrowRight size={15} aria-hidden="true" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <div className="atlas-lum-footer">
                  <Link
                    to={`/herbario?region=${encodeURIComponent(region.herbariumFilter)}`}
                    className="v10-btn-emerald"
                  >
                    <Leaf size={16} aria-hidden="true" />
                    <span>Ver plantas de {region.shortName}</span>
                  </Link>
                  <Link to="/contacto" className="v10-btn-porcelain">
                    <span>Ubicar centros de salud</span>
                  </Link>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}
