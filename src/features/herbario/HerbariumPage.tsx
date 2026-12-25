import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Droplets,
  ExternalLink,
  Flame,
  HeartPulse,
  Leaf,
  Search,
  Share2,
  ShieldAlert,
  Sparkles,
  Thermometer,
  Wind,
  X,
} from 'lucide-react';
import {
  HERBARIUM_CATEGORIES,
  HERBARIUM_CATEGORY_LABELS,
  mapHerbariumRegionToAtlasId,
  type HerbariumPlant,
} from '../../data/herbarium';
import { useLivePortalData } from '../../lib/realtimeCms';

function hasStrictCaution(plant: HerbariumPlant): boolean {
  const txt = plant.precautions.toUpperCase();
  return txt.includes('ADVERTENCIA') || txt.includes('PROHIBID');
}

function getCategoryIcon(id: string) {
  switch (id) {
    case 'respiratorio':
      return <Wind size={13} aria-hidden="true" />;
    case 'fiebre_banos':
      return <Thermometer size={13} aria-hidden="true" />;
    case 'digestivo':
      return <Droplets size={13} aria-hidden="true" />;
    case 'dolores_inflamaciones':
      return <HeartPulse size={13} aria-hidden="true" />;
    case 'dermatologico':
      return <Leaf size={13} aria-hidden="true" />;
    case 'limpieza_tradicional':
      return <Flame size={13} aria-hidden="true" />;
    default:
      return <Sparkles size={13} aria-hidden="true" />;
  }
}

export function HerbariumPage() {
  const { herbarium } = useLivePortalData();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState(
    () => searchParams.get('region') || 'Todas',
  );
  const [categoryFilter, setCategoryFilter] = useState('todas');
  const [onlyStrictCaution, setOnlyStrictCaution] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [selectedPlant, setSelectedPlant] = useState<HerbariumPlant | null>(() => {
    const pid = searchParams.get('planta');
    return pid ? herbarium.find((p) => p.id === pid) ?? null : null;
  });

  const regions = useMemo(
    () => ['Todas', ...Array.from(new Set(herbarium.map((p) => p.region)))],
    [herbarium],
  );

  const cautionCount = useMemo(
    () => herbarium.filter(hasStrictCaution).length,
    [herbarium],
  );

  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogTitleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selectedPlant && !dialog.open) {
      dialog.showModal();
    } else if (!selectedPlant && dialog.open) {
      dialog.close();
    }
  }, [selectedPlant]);

  const filteredPlants = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('es');
    return herbarium.filter((p) => {
      const matchRegion = regionFilter === 'Todas' || p.region === regionFilter;
      const matchCat = categoryFilter === 'todas' || p.categories.includes(categoryFilter);
      const matchCaution = !onlyStrictCaution || hasStrictCaution(p);
      const haystack =
        `${p.commonName} ${p.scientificName} ${p.family} ${p.peoples} ${p.traditionalUse} ${p.region}`.toLocaleLowerCase(
          'es',
        );
      const matchQuery = !q || haystack.includes(q);
      return matchRegion && matchCat && matchCaution && matchQuery;
    });
  }, [herbarium, query, regionFilter, categoryFilter, onlyStrictCaution]);

  const selectedIndex = useMemo(() => {
    if (!selectedPlant) return -1;
    const inFiltered = filteredPlants.findIndex((p) => p.id === selectedPlant.id);
    if (inFiltered !== -1) return inFiltered;
    return herbarium.findIndex((p) => p.id === selectedPlant.id);
  }, [selectedPlant, filteredPlants, herbarium]);

  const navList = filteredPlants.some((p) => p.id === selectedPlant?.id)
    ? filteredPlants
    : herbarium;

  const openPlant = useCallback(
    (plant: HerbariumPlant) => {
      setSelectedPlant(plant);
      setCopiedLink(false);
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('planta', plant.id);
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const stepPlant = useCallback(
    (delta: number) => {
      if (!selectedPlant || navList.length < 2) return;
      const idx = navList.findIndex((p) => p.id === selectedPlant.id);
      if (idx === -1) return;
      const next = navList[(idx + delta + navList.length) % navList.length];
      openPlant(next);
    },
    [selectedPlant, navList, openPlant],
  );

  const closePlant = () => {
    setSelectedPlant(null);
    setCopiedLink(false);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('planta');
        return next;
      },
      { replace: true },
    );
  };

  useEffect(() => {
    if (!selectedPlant) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') stepPlant(1);
      else if (e.key === 'ArrowLeft') stepPlant(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedPlant, stepPlant]);

  const clearFilters = () => {
    setQuery('');
    setRegionFilter('Todas');
    setCategoryFilter('todas');
    setOnlyStrictCaution(false);
    setSearchParams({}, { replace: true });
  };

  const copyPlantUrl = async () => {
    if (!selectedPlant) return;
    const url = `${window.location.origin}/herbario?planta=${encodeURIComponent(selectedPlant.id)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2600);
    } catch {
      setCopiedLink(false);
    }
  };

  return (
    <div className="herb-page">
      {/* Cabecera editorial tipo Gabinete Botánico de Museo */}
      <section className="herb-hero">
        <div className="container herb-hero-inner">
          <div>
            <span className="eyebrow">
              <Sparkles size={13} aria-hidden="true" style={{ display: 'inline', marginRight: 5 }} />
              Gabinete etnobotánico · {herbarium.length} especies verificadas
            </span>
            <h1 className="herb-title">
              Herbario <em>Digital</em> de Santa Cruz
            </h1>
            <p className="herb-lead">
              Láminas botánicas de referencia con fotografía real, preparación tradicional
              documentada, respaldo científico disponible y alertas claras de seguridad sanitaria.
            </p>
            <div className="v15-herb-stats">
              <span className="v15-herb-stat">
                <Leaf size={13} aria-hidden="true" />
                {herbarium.length} fichas ilustradas
              </span>
              <span className="v15-herb-stat">
                <Compass size={13} aria-hidden="true" />
                {regions.length - 1} ecorregiones
              </span>
              <span className="v15-herb-stat is-alert">
                <ShieldAlert size={13} aria-hidden="true" />
                {cautionCount} con advertencia especial
              </span>
            </div>
          </div>
          <Link to="/atlas" className="btn btn-secondary">
            <Compass size={16} aria-hidden="true" />
            <span>Expedición en el Atlas</span>
          </Link>
        </div>
      </section>

      {/* Barra limpia de filtros por síntoma / ecorregión / alerta */}
      <section className="herb-toolbar-wrap" aria-label="Filtros del herbario">
        <div className="container herb-toolbar">
          <div className="herb-search">
            <Search size={17} aria-hidden="true" className="herb-search-icon" />
            <label htmlFor="herb-search-input" className="sr-only">
              Buscar planta por nombre común, científico, pueblo o uso
            </label>
            <input
              id="herb-search-input"
              type="search"
              placeholder="Buscar copaibo, masiaré, fiebre, bésiro…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="herb-select-wrap">
            <label htmlFor="herb-region-select" className="sr-only">
              Filtrar por ecorregión
            </label>
            <select
              id="herb-region-select"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
            >
              {regions.map((r) => (
                <option key={r} value={r}>
                  {r === 'Todas' ? 'Todas las ecorregiones' : r}
                </option>
              ))}
            </select>
          </div>

          <p className="herb-count" aria-live="polite">
            Mostrando <strong>{filteredPlants.length}</strong> de {herbarium.length} especies
          </p>
        </div>

        <div className="container herb-cat-pills" role="group" aria-label="Filtrar por uso tradicional">
          {HERBARIUM_CATEGORIES.map((cat) => {
            const active = categoryFilter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                className={`herb-cat-pill v15-herb-cat-btn${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => setCategoryFilter(cat.id)}
              >
                {getCategoryIcon(cat.id)}
                <span>{cat.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            className={`herb-cat-pill v15-herb-cat-btn${onlyStrictCaution ? ' is-active' : ''}`}
            aria-pressed={onlyStrictCaution}
            onClick={() => setOnlyStrictCaution((p) => !p)}
          >
            <AlertTriangle size={13} aria-hidden="true" />
            <span>Advertencia sanitaria ({cautionCount})</span>
          </button>
        </div>
      </section>

      {/* Galería de láminas botánicas */}
      <section className="container herb-gallery-section">
        {filteredPlants.length === 0 ? (
          <div className="surface-card herb-empty">
            <h2>Ninguna especie coincide con tu búsqueda</h2>
            <p style={{ color: 'var(--ink-secondary)' }}>
              Prueba quitar algún filtro o buscar por nombre común (ej. cusi, copaibo, paico).
            </p>
            <button type="button" className="btn btn-primary" onClick={clearFilters}>
              Mostrar las {herbarium.length} especies
            </button>
          </div>
        ) : (
          <div className="herb-grid">
            {filteredPlants.map((plant, idx) => {
              const strict = hasStrictCaution(plant);
              return (
                <button
                  key={plant.id}
                  type="button"
                  className="botanical-plate"
                  onClick={() => openPlant(plant)}
                >
                  <div className="plate-media">
                    <img
                      src={plant.imageUrl}
                      alt={`${plant.commonName} (${plant.scientificName})`}
                      width={800}
                      height={600}
                      loading={idx < 6 ? 'eager' : 'lazy'}
                      decoding="async"
                    />
                    <span className="plate-index">{String(idx + 1).padStart(2, '0')}</span>
                    {strict && (
                      <span className="v15-safety-chip">
                        <AlertTriangle size={11} aria-hidden="true" />
                        Precaución
                      </span>
                    )}
                  </div>

                  <div className="plate-body">
                    <span className="plate-family">{plant.family}</span>
                    <h2 className="plate-title">
                      Fig. {String(idx + 1).padStart(2, '0')} · {plant.commonName}
                    </h2>
                    <p className="plate-scientific">{plant.scientificName}</p>
                    <div className="plate-tags">
                      {plant.categories.slice(0, 2).map((c) => (
                        <span key={c} className="plate-tag">
                          {HERBARIUM_CATEGORY_LABELS[c] ?? c}
                        </span>
                      ))}
                    </div>
                    <div className="plate-footer">
                      <span>{plant.region}</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Ficha botánica expandida en <dialog> nativo con navegación tipo folio */}
      <dialog
        ref={dialogRef}
        className="plate-dialog"
        aria-labelledby={dialogTitleId}
        onClose={closePlant}
        onClick={(e) => {
          if (e.target === dialogRef.current) closePlant();
        }}
      >
        {selectedPlant && (
          <div className="plate-dialog-grid">
            <div className="plate-dialog-photo">
              <img
                src={selectedPlant.imageUrl}
                alt={`${selectedPlant.commonName} — ${selectedPlant.scientificName}`}
                width={900}
                height={675}
              />
              <button
                type="button"
                className="plate-dialog-close"
                aria-label="Cerrar ficha botánica"
                onClick={closePlant}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="plate-dialog-content">
              <div className="v15-plate-folio-nav">
                <span className="v15-folio-counter">
                  Folio {String(selectedIndex + 1).padStart(2, '0')} /{' '}
                  {String(navList.length).padStart(2, '0')}
                </span>
                <div className="v15-folio-btns">
                  <button
                    type="button"
                    className="v15-folio-btn"
                    aria-label="Especie anterior"
                    onClick={() => stepPlant(-1)}
                  >
                    <ArrowLeft size={14} aria-hidden="true" />
                    <span>Anterior</span>
                  </button>
                  <button
                    type="button"
                    className="v15-folio-btn"
                    aria-label="Siguiente especie"
                    onClick={() => stepPlant(1)}
                  >
                    <span>Siguiente</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="plate-dialog-head">
                <span className="eyebrow">
                  {selectedPlant.family} · {selectedPlant.region}
                </span>
                <h2 id={dialogTitleId} className="plate-dialog-title">
                  {selectedPlant.commonName}
                </h2>
                <p className="plate-dialog-scientific">{selectedPlant.scientificName}</p>
              </div>

              <div className="plate-dialog-section">
                <h3>Uso tradicional documentado</h3>
                <p>{selectedPlant.traditionalUse}</p>
              </div>

              <div className="plate-dialog-cols">
                <div className="plate-dialog-section">
                  <h3>Parte usada</h3>
                  <p>{selectedPlant.partUsed}</p>
                </div>
                <div className="plate-dialog-section">
                  <h3>Pueblos y comunidades</h3>
                  <p>{selectedPlant.peoples}</p>
                </div>
              </div>

              <div className="plate-dialog-section">
                <h3>Preparación referencial</h3>
                <p>{selectedPlant.preparation}</p>
              </div>

              <div className="plate-dialog-section">
                <h3>Descripción botánica</h3>
                <p>{selectedPlant.botanicalDescription}</p>
              </div>

              {selectedPlant.scientificEvidence && (
                <div className="plate-dialog-section">
                  <h3>Evidencia fitoquímica y clínica</h3>
                  <p>{selectedPlant.scientificEvidence}</p>
                  {selectedPlant.clinicalEvidence && (
                    <p style={{ marginTop: '0.45rem', color: 'var(--ink-muted)' }}>
                      {selectedPlant.clinicalEvidence}
                    </p>
                  )}
                </div>
              )}

              <div className="plate-caution" role="note">
                <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Uso responsable y seguridad sanitaria</strong>
                  <p>{selectedPlant.precautions}</p>
                </div>
              </div>

              <div className="plate-dialog-actions">
                <Link
                  to={`/atlas?region=${mapHerbariumRegionToAtlasId(selectedPlant.region)}`}
                  className="btn btn-primary"
                  onClick={closePlant}
                >
                  <Compass size={16} aria-hidden="true" />
                  <span>Explorar su región en el Atlas</span>
                </Link>
                <button type="button" className="btn btn-secondary" onClick={copyPlantUrl}>
                  {copiedLink ? <Check size={14} aria-hidden="true" /> : <Share2 size={14} aria-hidden="true" />}
                  <span>{copiedLink ? 'Enlace copiado' : 'Compartir ficha'}</span>
                </button>
                {selectedPlant.sourceUrl && (
                  <a
                    href={selectedPlant.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary"
                  >
                    <span>Fuente oficial</span>
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
