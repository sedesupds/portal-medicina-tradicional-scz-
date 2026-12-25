import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Compass,
  ExternalLink,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  HERBARIUM_CATEGORIES,
  HERBARIUM_CATEGORY_LABELS,
  mapHerbariumRegionToAtlasId,
  type HerbariumPlant,
} from '../../data/herbarium';
import { useLivePortalData } from '../../lib/realtimeCms';

export function HerbariumPage() {
  const { herbarium } = useLivePortalData();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState(
    () => searchParams.get('region') || 'Todas',
  );
  const [categoryFilter, setCategoryFilter] = useState('todas');
  const [selectedPlant, setSelectedPlant] = useState<HerbariumPlant | null>(() => {
    const pid = searchParams.get('planta');
    return pid ? herbarium.find((p) => p.id === pid) ?? null : null;
  });

  const regions = useMemo(
    () => ['Todas', ...Array.from(new Set(herbarium.map((p) => p.region)))],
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
      const haystack =
        `${p.commonName} ${p.scientificName} ${p.family} ${p.peoples} ${p.traditionalUse} ${p.region}`.toLocaleLowerCase(
          'es',
        );
      const matchQuery = !q || haystack.includes(q);
      return matchRegion && matchCat && matchQuery;
    });
  }, [herbarium, query, regionFilter, categoryFilter]);

  const openPlant = (plant: HerbariumPlant) => {
    setSelectedPlant(plant);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('planta', plant.id);
        return next;
      },
      { replace: true },
    );
  };

  const closePlant = () => {
    setSelectedPlant(null);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('planta');
        return next;
      },
      { replace: true },
    );
  };

  const clearFilters = () => {
    setQuery('');
    setRegionFilter('Todas');
    setCategoryFilter('todas');
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="herb-page">
      {/* Cabecera editorial tipo Jardín Botánico */}
      <section className="herb-hero">
        <div className="container herb-hero-inner">
          <div>
            <span className="eyebrow">
              <Sparkles size={13} aria-hidden="true" style={{ display: 'inline', marginRight: 5 }} />
              Colección etnobotánica · {herbarium.length} especies documentadas
            </span>
            <h1 className="herb-title">
              Herbario <em>Digital</em> de Santa Cruz
            </h1>
            <p className="herb-lead">
              Láminas botánicas de referencia con nombres originarios, preparación tradicional
              documentada, respaldo científico disponible y precauciones de uso responsable.
            </p>
          </div>
          <Link to="/atlas" className="btn btn-secondary">
            <Compass size={16} aria-hidden="true" />
            <span>Ver en el Atlas</span>
          </Link>
        </div>
      </section>

      {/* Barra limpia de filtros y contador exacto */}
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
                className={`herb-cat-pill${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => setCategoryFilter(cat.id)}
              >
                {cat.label}
              </button>
            );
          })}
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
            {filteredPlants.map((plant, idx) => (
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
            ))}
          </div>
        )}
      </section>

      {/* Ficha botánica expandida en <dialog> nativo */}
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
