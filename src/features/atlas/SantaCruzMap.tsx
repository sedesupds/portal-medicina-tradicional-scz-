import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Layers, Map as MapIcon, Maximize2, Minimize2, Search, X } from 'lucide-react';
import { ATLAS_REGIONS, type AtlasRegionId } from '../../data/atlas';
import { PROVINCE_DIRECTORY, PROVINCE_LIST } from '../../data/provinceDirectory';
import geoData from '../../data/santaCruzGeo.json';
import { SantaCruzRealMap } from './SantaCruzRealMap';

interface GeoProvince {
  name: string;
  regionId: AtlasRegionId;
  center: [number, number];
  ring: Array<[number, number]>;
}

interface SantaCruzMapProps {
  activeRegionId: AtlasRegionId;
  onSelectRegion: (id: AtlasRegionId) => void;
  defaultView?: 'real' | 'vector';
}

const MIN_LON = -65.25;
const MAX_LON = -57.05;
const MIN_LAT = -20.85;
const MAX_LAT = -13.1;
const COS_LAT = Math.cos((-17 * Math.PI) / 180);

const BASE_W = 580;
const BASE_H = 560;
const PAD = 30;

const WORLD_W = (MAX_LON - MIN_LON) * COS_LAT;
const WORLD_H = MAX_LAT - MIN_LAT;
const SCALE = Math.min((BASE_W - PAD * 2) / WORLD_W, (BASE_H - PAD * 2) / WORLD_H);
const OFFSET_X = (BASE_W - WORLD_W * SCALE) / 2;
const OFFSET_Y = (BASE_H - WORLD_H * SCALE) / 2;
const PX_PER_KM = (SCALE * COS_LAT) / (111.32 * COS_LAT);

function project(lon: number, lat: number): [number, number] {
  const x = OFFSET_X + (lon - MIN_LON) * COS_LAT * SCALE;
  const y = OFFSET_Y + (MAX_LAT - lat) * SCALE;
  return [Number(x.toFixed(1)), Number(y.toFixed(1))];
}

function ringToPath(ring: Array<[number, number]>): string {
  if (!ring.length) return '';
  return (
    ring
      .map(([lon, lat], idx) => {
        const [x, y] = project(lon, lat);
        return `${idx === 0 ? 'M' : 'L'}${x},${y}`;
      })
      .join(' ') + ' Z'
  );
}

const PROVINCES = geoData.provinces as GeoProvince[];
const FULL_VIEW: [number, number, number, number] = [0, 0, BASE_W, BASE_H];

const REGION_COLORS: Record<AtlasRegionId, string> = {
  guarayos: '#2e855c',
  chiquitania: '#007a3d',
  ayoreo: '#3c7f6f',
  guarani: '#6d8f52',
};

const REGION_SHORT: Record<AtlasRegionId, string> = {
  guarayos: 'Guarayos y Amazonía Sur',
  chiquitania: 'Chiquitania y Cerrado',
  ayoreo: 'Chaco Norte · Corredor Este',
  guarani: 'Cordillera y Valles',
};

function normalize(val: string) {
  return val
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function computeRegionViewBox(regionId: AtlasRegionId): [number, number, number, number] {
  const pts = PROVINCES.filter((p) => p.regionId === regionId).flatMap((p) =>
    p.ring.map(([lon, lat]) => project(lon, lat)),
  );
  if (!pts.length) return FULL_VIEW;
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity;
  for (const [x, y] of pts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const pad = 42;
  minX -= pad;
  maxX += pad;
  minY -= pad;
  maxY += pad;
  let w = maxX - minX;
  let h = maxY - minY;
  const targetRatio = BASE_W / BASE_H;
  if (w / h > targetRatio) {
    const targetH = w / targetRatio;
    minY -= (targetH - h) / 2;
    h = targetH;
  } else {
    const targetW = h * targetRatio;
    minX -= (targetW - w) / 2;
    w = targetW;
  }
  return [minX, minY, Math.max(w, 160), Math.max(h, 155)];
}

export function SantaCruzMap({
  activeRegionId,
  onSelectRegion,
  defaultView = 'vector',
}: SantaCruzMapProps) {
  const [mapMode, setMapMode] = useState<'real' | 'vector'>(defaultView);
  const [hoveredProv, setHoveredProv] = useState<GeoProvince | null>(null);
  const [selectedProvName, setSelectedProvName] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [zoomed, setZoomed] = useState(false);
  const [vb, setVb] = useState<[number, number, number, number]>(FULL_VIEW);
  const vbRef = useRef<[number, number, number, number]>(FULL_VIEW);

  const activeRegion = ATLAS_REGIONS.find((r) => r.id === activeRegionId) ?? ATLAS_REGIONS[0];
  const outlinePath = useMemo(() => ringToPath(geoData.outline as Array<[number, number]>), []);
  const provincePaths = useMemo(
    () => PROVINCES.map((p) => ({ ...p, d: ringToPath(p.ring) })),
    [],
  );

  // Resultados de búsqueda de provincias y municipios reales
  const searchResults = useMemo(() => {
    const q = normalize(search);
    if (!q) return [];
    return PROVINCE_LIST.filter((info) => {
      const hay = normalize(
        `${info.name} ${info.capital} ${info.municipalities.join(' ')} ${info.peoples}`,
      );
      return hay.includes(q);
    }).slice(0, 5);
  }, [search]);

  useEffect(() => {
    if (mapMode !== 'vector') return;
    const target = zoomed ? computeRegionViewBox(activeRegionId) : FULL_VIEW;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const start = vbRef.current;
    const t0 = performance.now();
    const dur = reduced ? 0 : 480;
    let raf = 0;

    const tick = (now: number) => {
      const progress = dur === 0 ? 1 : Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next: [number, number, number, number] = [
        start[0] + (target[0] - start[0]) * eased,
        start[1] + (target[1] - start[1]) * eased,
        start[2] + (target[2] - start[2]) * eased,
        start[3] + (target[3] - start[3]) * eased,
      ];
      vbRef.current = next;
      setVb(next);
      if (progress < 1) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [zoomed, activeRegionId, mapMode]);

  const handleSelectProvince = (name: string, regionId: AtlasRegionId) => {
    setSelectedProvName(name);
    onSelectRegion(regionId);
    setSearch('');
  };

  const selectedInfo =
    (selectedProvName && PROVINCE_DIRECTORY[selectedProvName]) ||
    (hoveredProv && PROVINCE_DIRECTORY[hoveredProv.name]) ||
    null;

  const zoomFactor = BASE_W / vb[2];
  const scaleKm = zoomed ? 100 : 200;
  const scaleBarPx = Math.min(170, Math.round(scaleKm * PX_PER_KM * zoomFactor));

  return (
    <div className="scz-map-shell scz-map-pro scz-map-v11">
      {/* Cabecera utilitaria con cambio Mapa real <-> Cartografía */}
      <div className="scz-map-head">
        <div>
          <span className="scz-map-eyebrow">15 provincias · {activeRegion.shortName}</span>
          <strong className="scz-map-region-name">
            {selectedProvName ? `Prov. ${selectedProvName}` : 'Departamento de Santa Cruz'}
          </strong>
        </div>

        <div className="scz-mode-group" role="group" aria-label="Tipo de mapa">
          <button
            type="button"
            className={`scz-mode-btn${mapMode === 'vector' ? ' is-active' : ''}`}
            aria-pressed={mapMode === 'vector'}
            onClick={() => setMapMode('vector')}
          >
            <MapIcon size={13} aria-hidden="true" />
            <span>15 Prov.</span>
          </button>
          <button
            type="button"
            className={`scz-mode-btn${mapMode === 'real' ? ' is-active' : ''}`}
            aria-pressed={mapMode === 'real'}
            onClick={() => setMapMode('real')}
          >
            <Layers size={13} aria-hidden="true" />
            <span>Satélite</span>
          </button>
        </div>
      </div>

      {/* Selector directo 1-toque ideal para celular */}
      <div className="scz-map-picker-mobile">
        <label htmlFor="scz-prov-select">Elegir provincia rápidamente</label>
        <select
          id="scz-prov-select"
          value={selectedProvName ?? ''}
          onChange={(e) => {
            const name = e.target.value;
            if (!name) {
              setSelectedProvName(null);
              return;
            }
            const info = PROVINCE_DIRECTORY[name];
            if (info) handleSelectProvince(info.name, info.regionId);
          }}
        >
          <option value="">Todas las 15 provincias de Santa Cruz</option>
          {PROVINCE_LIST.map((info) => (
            <option key={info.name} value={info.name}>
              {info.name} — Capital: {info.capital}
            </option>
          ))}
        </select>
      </div>

      {/* Buscador real de provincias y municipios */}
      <div className="scz-map-search-wrap">
        <div className="scz-map-search">
          <Search size={14} aria-hidden="true" />
          <label htmlFor="scz-muni-search" className="sr-only">
            Buscar provincia o municipio de Santa Cruz
          </label>
          <input
            id="scz-muni-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="O busca tu municipio (Roboré, Camiri, Montero…)"
          />
          {search && (
            <button
              type="button"
              className="scz-search-clear"
              aria-label="Limpiar búsqueda"
              onClick={() => setSearch('')}
            >
              <X size={13} />
            </button>
          )}
        </div>

        {searchResults.length > 0 && (
          <ul className="scz-search-results" role="listbox" aria-label="Resultados de municipios">
            {searchResults.map((item) => (
              <li key={item.name}>
                <button
                  type="button"
                  onClick={() => handleSelectProvince(item.name, item.regionId)}
                >
                  <strong>Prov. {item.name}</strong>
                  <span>
                    {item.capital} · {item.municipalities.slice(0, 3).join(', ')}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Lienzo principal: Mapa real Leaflet (Relieve/Satélite/Calles) OR Vectorial 15 provincias */}
      {mapMode === 'real' ? (
        <SantaCruzRealMap
          activeRegionId={activeRegionId}
          selectedProvince={selectedProvName}
          onSelectProvince={handleSelectProvince}
        />
      ) : (
        <div className="scz-map-canvas">
          <button
            type="button"
            className="scz-zoom-float"
            aria-pressed={zoomed}
            onClick={() => setZoomed((p) => !p)}
          >
            {zoomed ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            <span>{zoomed ? 'Todo SCZ' : 'Enfocar región'}</span>
          </button>

          <svg
            viewBox={`${vb[0].toFixed(1)} ${vb[1].toFixed(1)} ${vb[2].toFixed(1)} ${vb[3].toFixed(1)}`}
            className="scz-map-svg"
            role="group"
            aria-label="Mapa vectorial interactivo de las 15 provincias de Santa Cruz"
          >
            <rect x={vb[0]} y={vb[1]} width={vb[2]} height={vb[3]} fill="#f4f7f2" />
            <path d={outlinePath} fill="#ffffff" stroke="none" aria-hidden="true" />
            {provincePaths.map((prov) => {
              const isSelected = selectedProvName === prov.name;
              const isActiveRegion = prov.regionId === activeRegionId;
              const isHovered = hoveredProv?.name === prov.name;
              return (
                <g
                  key={prov.name}
                  className="scz-prov-group"
                  role="button"
                  tabIndex={0}
                  aria-label={`Provincia ${prov.name}`}
                  onMouseEnter={() => setHoveredProv(prov)}
                  onMouseLeave={() => setHoveredProv((c) => (c?.name === prov.name ? null : c))}
                  onClick={() => handleSelectProvince(prov.name, prov.regionId)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectProvince(prov.name, prov.regionId);
                    }
                  }}
                >
                  <path
                    d={prov.d}
                    fill={REGION_COLORS[prov.regionId]}
                    fillOpacity={isSelected ? 0.92 : isHovered ? 0.86 : isActiveRegion ? 0.68 : 0.16}
                    stroke={isSelected || isHovered ? '#c4962c' : isActiveRegion ? '#ffffff' : 'rgba(10,60,35,0.28)'}
                    strokeWidth={(isSelected ? 2.6 : isHovered ? 2.1 : 1) / Math.sqrt(zoomFactor)}
                    strokeLinejoin="round"
                  />
                </g>
              );
            })}
            <path
              d={outlinePath}
              fill="none"
              stroke="#0a3c23"
              strokeWidth={1.3 / Math.sqrt(zoomFactor)}
              pointerEvents="none"
            />
            {PROVINCES.map((p) => {
              const [px, py] = project(p.center[0], p.center[1]);
              const shortLabel = p.name
                .replace('Manuel María Caballero', 'M. M. Caballero')
                .replace('Obispo Santistevan', 'O. Santistevan')
                .replace('Ñuflo de Chávez', 'Ñ. de Chávez')
                .replace('Ángel Sandoval', 'Á. Sandoval')
                .replace('Andrés Ibáñez', 'A. Ibáñez')
                .replace('Germán Busch', 'G. Busch');
              return (
                <text
                  key={`t-${p.name}`}
                  x={px}
                  y={py}
                  textAnchor="middle"
                  pointerEvents="none"
                  fontSize={(p.regionId === activeRegionId ? 8.2 : 6.8) / Math.sqrt(zoomFactor)}
                  fontWeight={p.regionId === activeRegionId ? 700 : 600}
                  fill={p.regionId === activeRegionId || selectedProvName === p.name ? '#ffffff' : '#1b3626'}
                >
                  {shortLabel}
                </text>
              );
            })}
          </svg>

          <div className="scz-map-hud">
            <span>{hoveredProv ? `Prov. ${hoveredProv.name}` : 'Toca cualquier provincia para ver sus municipios'}</span>
            <div className="scz-hud-scale">
              <div className="scz-scale-bar" style={{ width: `${scaleBarPx}px` }} />
              <div className="scz-scale-labels">
                <span>0</span>
                <span>{scaleKm} km</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tarjeta práctica de la provincia seleccionada (con enlaces reales a salud y flora) */}
      {selectedInfo ? (
        <div className="scz-prov-card" aria-live="polite">
          <div className="scz-prov-card-main">
            <span className="scz-map-eyebrow">
              {REGION_SHORT[selectedInfo.regionId]} · Capital: {selectedInfo.capital}
            </span>
            <strong>Provincia {selectedInfo.name}</strong>
            <p>
              <strong>Municipios:</strong> {selectedInfo.municipalities.join(', ')}
            </p>
            <p>
              <strong>Red de salud:</strong> {selectedInfo.networkLabel}
            </p>
          </div>
          <div className="scz-prov-card-actions">
            <Link to={`/contacto?red=${selectedInfo.networkId}`} className="scz-prov-link is-primary">
              <span>Ver red de salud</span>
              <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
            <button
              type="button"
              className="scz-prov-link"
              onClick={() => setSelectedProvName(null)}
            >
              Ver todo
            </button>
          </div>
        </div>
      ) : (
        <div className="scz-legend" role="group" aria-label="Leyenda de regiones">
          {ATLAS_REGIONS.map((r) => (
            <button
              key={r.id}
              type="button"
              className={`scz-legend-item${r.id === activeRegionId ? ' is-active' : ''}`}
              onClick={() => onSelectRegion(r.id)}
            >
              <span className="scz-hud-dot" style={{ background: REGION_COLORS[r.id] }} />
              <span>{r.shortName}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
