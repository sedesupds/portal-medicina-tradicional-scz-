import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { AtlasRegionId } from '../../data/atlas';
import geoData from '../../data/santaCruzGeo.json';
import { PROVINCE_DIRECTORY } from '../../data/provinceDirectory';

interface GeoProvince {
  name: string;
  regionId: AtlasRegionId;
  center: [number, number];
  ring: Array<[number, number]>;
}

interface SantaCruzRealMapProps {
  activeRegionId: AtlasRegionId;
  selectedProvince: string | null;
  onSelectProvince: (provinceName: string, regionId: AtlasRegionId) => void;
}

type BaseLayerId = 'topo' | 'satellite' | 'street';

const BASE_LAYERS: Record<BaseLayerId, { url: string; attribution: string; label: string }> = {
  topo: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Relieve / Topo',
    label: 'Relieve',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Satélite',
    label: 'Satélite',
  },
  street: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap',
    label: 'Calles',
  },
};

const REGION_COLORS: Record<AtlasRegionId, string> = {
  guarayos: '#2e855c',
  chiquitania: '#007a3d',
  ayoreo: '#3c7f6f',
  guarani: '#6d8f52',
};

const PROVINCES = geoData.provinces as GeoProvince[];
const SCZ_OUTLINE_LATLNGS = (geoData.outline as Array<[number, number]>).map(
  ([lon, lat]) => [lat, lon] as [number, number],
);
const SCZ_BOUNDS = L.latLngBounds(SCZ_OUTLINE_LATLNGS);
// Límite estricto alrededor del Departamento de Santa Cruz para que no se pierda hacia otros países
const MAX_PAN_BOUNDS = L.latLngBounds(
  [-21.0, -65.4],
  [-12.9, -57.0],
);

export function SantaCruzRealMap({
  activeRegionId,
  selectedProvince,
  onSelectProvince,
}: SantaCruzRealMapProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseLayerRef = useRef<L.TileLayer | null>(null);
  const polysRef = useRef<Map<string, L.Polygon>>(new Map());
  const onSelectRef = useRef(onSelectProvince);
  const [layer, setLayer] = useState<BaseLayerId>('topo');

  useEffect(() => {
    onSelectRef.current = onSelectProvince;
  }, [onSelectProvince]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [-17.2, -61.3],
      zoom: 5,
      minZoom: 5,
      maxZoom: 16,
      maxBounds: MAX_PAN_BOUNDS,
      maxBoundsViscosity: 0.95,
      scrollWheelZoom: false,
      zoomControl: false,
    });
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const tile = L.tileLayer(BASE_LAYERS.topo.url, {
      attribution: BASE_LAYERS.topo.attribution,
      maxZoom: 17,
    }).addTo(map);
    baseLayerRef.current = tile;

    // Polígonos reales de las 15 provincias (GeoBolivia)
    const polyMap = polysRef.current;
    for (const prov of PROVINCES) {
      const latlngs = prov.ring.map(([lon, lat]) => [lat, lon] as [number, number]);
      const color = REGION_COLORS[prov.regionId];
      const info = PROVINCE_DIRECTORY[prov.name];
      const poly = L.polygon(latlngs, {
        color: '#0a3c23',
        weight: 1.2,
        fillColor: color,
        fillOpacity: prov.regionId === activeRegionId ? 0.36 : 0.1,
      })
        .bindTooltip(
          `<strong>Prov. ${prov.name}</strong>${info ? `<br/>Capital: ${info.capital}` : ''}`,
          { sticky: true, className: 'scz-real-tooltip' },
        )
        .on('click', () => onSelectRef.current(prov.name, prov.regionId))
        .addTo(map);
      polyMap.set(prov.name, poly);
    }

    // Capital departamental
    L.circleMarker([-17.783, -63.182], {
      radius: 7,
      fillColor: '#c4962c',
      color: '#ffffff',
      weight: 2.2,
      fillOpacity: 1,
    })
      .bindTooltip('Santa Cruz de la Sierra (Capital)', { direction: 'top' })
      .addTo(map);

    // Encuadre exacto de todo el departamento de Santa Cruz (funciona igual en iPhone, iPad y PC)
    const frameDept = () => {
      map.invalidateSize();
      map.fitBounds(SCZ_BOUNDS, { padding: [10, 10] });
    };
    frameDept();
    const rafId = requestAnimationFrame(frameDept);

    mapRef.current = map;
    const obs = new ResizeObserver(() => {
      map.invalidateSize();
    });
    obs.observe(el);

    return () => {
      cancelAnimationFrame(rafId);
      obs.disconnect();
      map.remove();
      mapRef.current = null;
      baseLayerRef.current = null;
      polyMap.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cambiar capa base (Relieve / Satélite / Calles)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (baseLayerRef.current) map.removeLayer(baseLayerRef.current);
    baseLayerRef.current = L.tileLayer(BASE_LAYERS[layer].url, {
      attribution: BASE_LAYERS[layer].attribution,
      maxZoom: 17,
    }).addTo(map);
    baseLayerRef.current.bringToBack();
  }, [layer]);

  // Actualizar estilos y enfocar provincia/región seleccionada
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    polysRef.current.forEach((poly, name) => {
      const prov = PROVINCES.find((p) => p.name === name);
      if (!prov) return;
      const isProv = selectedProvince === name;
      const isReg = prov.regionId === activeRegionId;
      poly.setStyle({
        color: isProv ? '#c4962c' : isReg ? '#ffffff' : 'rgba(10,60,35,0.55)',
        weight: isProv ? 3 : isReg ? 1.8 : 1,
        fillColor: REGION_COLORS[prov.regionId],
        fillOpacity:
          layer === 'satellite'
            ? isProv
              ? 0.34
              : isReg
                ? 0.2
                : 0.05
            : isProv
              ? 0.48
              : isReg
                ? 0.28
                : 0.08,
      });
      if (isProv) poly.bringToFront();
    });

    if (selectedProvince) {
      const poly = polysRef.current.get(selectedProvince);
      if (poly) map.fitBounds(poly.getBounds(), { padding: [24, 24], maxZoom: 10, animate: true });
    }
  }, [activeRegionId, selectedProvince, layer]);

  const handleReset = () => {
    const map = mapRef.current;
    if (!map) return;
    map.fitBounds(SCZ_BOUNDS, { padding: [14, 14], animate: true });
  };

  return (
    <div className="scz-real-wrap">
      <div className="scz-real-toolbar">
        <div className="scz-layer-switch" role="group" aria-label="Cambiar capa del mapa">
          {(['topo', 'satellite', 'street'] as BaseLayerId[]).map((id) => (
            <button
              key={id}
              type="button"
              className={`scz-layer-btn${layer === id ? ' is-active' : ''}`}
              aria-pressed={layer === id}
              onClick={() => setLayer(id)}
            >
              {BASE_LAYERS[id].label}
            </button>
          ))}
        </div>
        <button type="button" className="scz-layer-btn" onClick={handleReset}>
          Ver todo SCZ
        </button>
      </div>
      <div
        ref={wrapRef}
        className="scz-real-canvas"
        aria-label="Mapa real de Santa Cruz con relieve, satélite y las 15 provincias"
      />
    </div>
  );
}
