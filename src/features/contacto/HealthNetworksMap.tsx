import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, ExternalLink, MapPin } from 'lucide-react';
import { getNetworkKind, type HealthNetworkRecord } from '../../data/healthNetworks';
import { SITE_INFO } from '../../lib/siteConfig';

interface HealthNetworksMapProps {
  networks: HealthNetworkRecord[];
  selectedId: string;
  onSelect: (id: string) => void;
  compact?: boolean;
  onGpsResult?: (nearestId: string, distanceKm: number) => void;
}

type TileLayerKey = 'street' | 'topo' | 'satellite';

const TILE_LAYERS: Record<TileLayerKey, { url: string; attribution: string; label: string }> = {
  street: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    label: 'Calles',
  },
  topo: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
    label: 'Relieve',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri Satélite',
    label: 'Satélite',
  },
};

const DEFAULT_CENTER: [number, number] = [-17.788, -63.172];
const DEFAULT_ZOOM = 12;

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function buildMarkerIcon(record: HealthNetworkRecord, isSelected: boolean) {
  const kind = getNetworkKind(record);
  const badge =
    record.id === 'cent-1'
      ? 'S'
      : record.id === 'cent-2'
        ? '168'
        : kind === 'urban'
          ? String(record.affiliated_centers.length)
          : String(record.affiliated_centers.length);

  return L.divIcon({
    className: 'scz-leaflet-pin-wrap',
    html: `<span class="scz-leaflet-pin is-${kind}${isSelected ? ' is-selected' : ''}">${badge}</span>`,
    iconSize: [isSelected ? 40 : 32, isSelected ? 40 : 32],
    iconAnchor: [isSelected ? 20 : 16, isSelected ? 20 : 16],
    popupAnchor: [0, -18],
  });
}

export function HealthNetworksMap({
  networks,
  selectedId,
  onSelect,
  compact = false,
  onGpsResult,
}: HealthNetworksMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseLayerRef = useRef<L.TileLayer | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const userDotRef = useRef<L.CircleMarker | null>(null);
  const onSelectRef = useRef(onSelect);
  const [tileIssue, setTileIssue] = useState(false);
  const [layer, setLayer] = useState<TileLayerKey>('street');
  const [gpsStatus, setGpsStatus] = useState<string>('');

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Inicializar mapa Leaflet una sola vez
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      scrollWheelZoom: false,
      zoomControl: false,
    });
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const tile = L.tileLayer(TILE_LAYERS.street.url, {
      attribution: TILE_LAYERS.street.attribution,
      maxZoom: 19,
    });

    let errCount = 0;
    tile.on('tileerror', () => {
      errCount += 1;
      if (errCount >= 4) setTileIssue(true);
    });
    tile.on('tileload', () => setTileIssue(false));
    tile.addTo(map);
    baseLayerRef.current = tile;

    const markersMap = markersRef.current;
    mapRef.current = map;

    const obs = new ResizeObserver(() => map.invalidateSize());
    obs.observe(el);

    return () => {
      obs.disconnect();
      map.remove();
      mapRef.current = null;
      baseLayerRef.current = null;
      userDotRef.current = null;
      markersMap.clear();
    };
  }, []);

  // Cambiar capa (Calles / Relieve / Satélite)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (baseLayerRef.current) map.removeLayer(baseLayerRef.current);
    const next = L.tileLayer(TILE_LAYERS[layer].url, {
      attribution: TILE_LAYERS[layer].attribution,
      maxZoom: 19,
    }).addTo(map);
    next.bringToBack();
    baseLayerRef.current = next;
  }, [layer]);

  // Actualizar pines (tooltips limpios en hover; SIN popup gigante que tape las calles)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const currentMarkers = markersRef.current;
    currentMarkers.forEach((m) => m.remove());
    currentMarkers.clear();

    for (const record of networks) {
      const isSelected = record.id === selectedId;
      const marker = L.marker([record.latitude, record.longitude], {
        icon: buildMarkerIcon(record, isSelected),
        title: record.name,
        zIndexOffset: isSelected ? 500 : 0,
      })
        .bindTooltip(
          `<strong>${record.health_network}</strong><br/><span>${record.affiliated_centers.length} ${record.affiliated_centers.length === 1 ? 'sede' : 'centros'}</span>`,
          { direction: 'top', offset: [0, -16], className: 'scz-real-tooltip' },
        )
        .on('click', () => onSelectRef.current(record.id))
        .addTo(map);
      currentMarkers.set(record.id, marker);
    }
  }, [networks, selectedId]);

  // Enfocar suavemente la red seleccionada
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const selected = networks.find((n) => n.id === selectedId);
    if (!selected) return;

    const kind = getNetworkKind(selected);
    const targetZoom = kind === 'provincial' ? 8 : compact ? 11 : 12;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    map.setView([selected.latitude, selected.longitude], targetZoom, {
      animate: !prefersReduced,
      duration: prefersReduced ? 0 : 0.45,
    });
  }, [selectedId, networks, compact]);

  const handleFitAll = () => {
    const map = mapRef.current;
    if (!map || networks.length === 0) return;
    const bounds = L.latLngBounds(networks.map((n) => [n.latitude, n.longitude] as [number, number]));
    map.fitBounds(bounds, { padding: [32, 32], maxZoom: 13 });
  };

  const handleFocusCity = () => {
    const map = mapRef.current;
    if (!map) return;
    map.setView(DEFAULT_CENTER, DEFAULT_ZOOM, { animate: true });
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Tu navegador no admite GPS');
      return;
    }
    setGpsStatus('Buscando ubicación…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const map = mapRef.current;
        if (map) {
          if (userDotRef.current) userDotRef.current.remove();
          userDotRef.current = L.circleMarker([latitude, longitude], {
            radius: 8,
            fillColor: '#2563eb',
            color: '#ffffff',
            weight: 3,
            fillOpacity: 1,
          })
            .bindTooltip('Tu ubicación', { direction: 'top' })
            .addTo(map);
        }
        let best = networks[0];
        let bestDist = Infinity;
        for (const rec of networks) {
          const d = haversineKm(latitude, longitude, rec.latitude, rec.longitude);
          if (d < bestDist) {
            bestDist = d;
            best = rec;
          }
        }
        if (best) {
          onSelectRef.current(best.id);
          onGpsResult?.(best.id, bestDist);
          setGpsStatus(`Más cercana: ${best.health_network} (~${bestDist.toFixed(1)} km)`);
        }
      },
      () => {
        setGpsStatus('Activa el permiso de ubicación para encontrar la red más cercana');
      },
      { timeout: 8000 },
    );
  };

  return (
    <div className={`contact-map-card${compact ? ' is-compact' : ''}`}>
      <div className="contact-map-toolbar">
        <div className="scz-layer-switch" role="group" aria-label="Estilo del mapa">
          {(['street', 'topo', 'satellite'] as TileLayerKey[]).map((key) => (
            <button
              key={key}
              type="button"
              className={`scz-layer-btn${layer === key ? ' is-active' : ''}`}
              aria-pressed={layer === key}
              onClick={() => setLayer(key)}
            >
              {TILE_LAYERS[key].label}
            </button>
          ))}
        </div>

        <div className="contact-map-btns">
          <button type="button" className="map-mini-btn is-gps" onClick={handleLocateMe}>
            <Crosshair size={13} aria-hidden="true" />
            <span>Cerca de mí</span>
          </button>
          <button type="button" className="map-mini-btn" onClick={handleFocusCity}>
            SCZ
          </button>
          <button type="button" className="map-mini-btn" onClick={handleFitAll}>
            Todo
          </button>
        </div>
      </div>

      {gpsStatus && (
        <div className="map-gps-banner" role="status">
          <MapPin size={12} aria-hidden="true" />
          <span>{gpsStatus}</span>
        </div>
      )}

      <div className={`contact-map-stage${layer === 'street' ? ' is-soft-osm' : ''}`}>
        <div
          ref={containerRef}
          className={compact ? 'contact-leaflet-canvas is-compact' : 'contact-leaflet-canvas'}
          aria-label="Mapa real de calles, relieve y satélite con las redes y centros de salud de Santa Cruz"
        />
        {tileIssue && (
          <div className="contact-map-fallback" role="status">
            <p>
              No se pudieron cargar los mosaicos del mapa en este momento. Puedes abrir la ubicación
              directamente en Google Maps.
            </p>
            <a
              href={SITE_INFO.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
            >
              <span>Abrir en Google Maps</span>
              <ExternalLink size={15} aria-hidden="true" />
            </a>
          </div>
        )}
      </div>

      <div className="contact-map-legend" aria-label="Leyenda del mapa">
        <span>
          <i className="legend-dot is-central" aria-hidden="true" /> SEDES / Línea 168
        </span>
        <span>
          <i className="legend-dot is-urban" aria-hidden="true" /> Red Urbana (centros)
        </span>
        <span>
          <i className="legend-dot is-provincial" aria-hidden="true" /> Red Provincial
        </span>
      </div>
    </div>
  );
}
