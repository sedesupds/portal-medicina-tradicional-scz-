import { useMemo } from 'react';
import type { AtlasRegionId } from '../../data/atlas';
import geoData from '../../data/santaCruzGeo.json';

interface GeoProvince {
  name: string;
  regionId: AtlasRegionId;
  center: [number, number];
  ring: Array<[number, number]>;
}

interface AtlasMiniLocatorProps {
  activeRegionId: AtlasRegionId;
  onJump: (id: AtlasRegionId) => void;
}

const MIN_LON = -65.15;
const MAX_LON = -57.15;
const MIN_LAT = -20.75;
const MAX_LAT = -13.2;
const COS_LAT = Math.cos((-17 * Math.PI) / 180);
const W = 120;
const H = 116;
const PAD = 6;
const WORLD_W = (MAX_LON - MIN_LON) * COS_LAT;
const WORLD_H = MAX_LAT - MIN_LAT;
const SCALE = Math.min((W - PAD * 2) / WORLD_W, (H - PAD * 2) / WORLD_H);
const OX = (W - WORLD_W * SCALE) / 2;
const OY = (H - WORLD_H * SCALE) / 2;

function proj(lon: number, lat: number): [number, number] {
  return [
    Number((OX + (lon - MIN_LON) * COS_LAT * SCALE).toFixed(1)),
    Number((OY + (MAX_LAT - lat) * SCALE).toFixed(1)),
  ];
}

function ringD(ring: Array<[number, number]>) {
  if (!ring.length) return '';
  return (
    ring
      .map(([lon, lat], idx) => {
        const [x, y] = proj(lon, lat);
        return `${idx === 0 ? 'M' : 'L'}${x},${y}`;
      })
      .join(' ') + ' Z'
  );
}

const BEACONS: Record<AtlasRegionId, [number, number]> = {
  guarayos: [-63.15, -15.45],
  chiquitania: [-60.95, -16.15],
  ayoreo: [-60.35, -17.95],
  guarani: [-63.25, -19.25],
};

/**
 * Silueta minimalista EXCLUSIVA de Santa Cruz (cero etiqueta "BOLIVIA")
 * que acompaña el dock flotante y marca con luz dorada dónde está el usuario.
 */
export function AtlasMiniLocator({ activeRegionId, onJump }: AtlasMiniLocatorProps) {
  const { outline, provinces } = useMemo(() => {
    const provs = (geoData.provinces as GeoProvince[]).map((p) => ({
      name: p.name,
      regionId: p.regionId,
      d: ringD(p.ring),
    }));
    return {
      outline: ringD(geoData.outline as Array<[number, number]>),
      provinces: provs,
    };
  }, []);

  const [bx, by] = proj(BEACONS[activeRegionId][0], BEACONS[activeRegionId][1]);

  return (
    <div className="ajx-mini-map" aria-label="Ubicación actual en Santa Cruz">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Mapa localizador de Santa Cruz">
        <path d={outline} fill="rgba(255,255,255,0.08)" stroke="none" />
        {provinces.map((p) => {
          const isCurrent = p.regionId === activeRegionId;
          return (
            <path
              key={p.name}
              d={p.d}
              fill={isCurrent ? '#f6d57f' : 'rgba(255,255,255,0.2)'}
              fillOpacity={isCurrent ? 0.88 : 0.45}
              stroke="rgba(12,28,19,0.5)"
              strokeWidth={0.5}
              className="ajx-mini-prov"
              onClick={() => onJump(p.regionId)}
            />
          );
        })}
        <circle cx={bx} cy={by} r={7.5} fill="rgba(246,213,127,0.3)" className="ajx-beacon-ring" />
        <circle cx={bx} cy={by} r={3.2} fill="#ffffff" stroke="#0a3c23" strokeWidth={1.2} />
      </svg>
    </div>
  );
}
