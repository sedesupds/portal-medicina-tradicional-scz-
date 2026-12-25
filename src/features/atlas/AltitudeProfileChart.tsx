import type { AtlasRegionId } from '../../data/atlas';
import { ATLAS_SENSORY } from '../../data/atlasExperience';

interface AltitudeProfileChartProps {
  activeRegionId: AtlasRegionId;
  onSelect: (id: AtlasRegionId) => void;
  variant?: 'dark' | 'light';
}

const NODES: Array<{
  id: AtlasRegionId;
  label: string;
  x: number;
  y: number;
  altLabel: string;
}> = [
  { id: 'guarayos', label: 'Guarayos', x: 95, y: 122, altLabel: '250 m' },
  { id: 'chiquitania', label: 'Chiquitania', x: 265, y: 100, altLabel: '380 m' },
  { id: 'ayoreo', label: 'Chaco Norte', x: 435, y: 112, altLabel: '295 m' },
  { id: 'guarani', label: 'Cordillera', x: 605, y: 40, altLabel: '810–1.950 m' },
];

const CURVE =
  'M 0,132 C 42,130 62,124 95,122 C 155,118 205,104 265,100 C 330,96 378,118 435,112 C 505,106 545,58 605,40 C 645,28 675,26 700,24';
const AREA = `${CURVE} L 700,152 L 0,152 Z`;

/**
 * Perfil topográfico interactivo del gradiente altitudinal de Santa Cruz
 * (250 m en los palmerales de Guarayos hasta 1.950 m en Cordillera).
 * 100 % SVG ligero y accesible: clic o teclado para viajar a cada ecosistema.
 */
export function AltitudeProfileChart({
  activeRegionId,
  onSelect,
  variant = 'dark',
}: AltitudeProfileChartProps) {
  const isLight = variant === 'light';
  const gradId = isLight ? 'scz-alt-fill-light' : 'scz-alt-fill-dark';
  const strokeMain = isLight ? '#007a3d' : '#f6d57f';

  return (
    <div
      className={`v15-alt-chart${isLight ? ' is-light' : ' is-dark'}`}
      role="group"
      aria-label="Perfil topográfico de Santa Cruz por ecosistema"
    >
      <div className="v15-alt-head">
        <span>Gradiente altitudinal · Santa Cruz (250 → 1.950 m s.n.m.)</span>
        <span className="v15-alt-hint">Toca un punto para explorar</span>
      </div>

      <svg viewBox="0 0 700 156" className="v15-alt-svg" aria-hidden="false">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeMain} stopOpacity={isLight ? 0.24 : 0.34} />
            <stop offset="100%" stopColor={strokeMain} stopOpacity={0.0} />
          </linearGradient>
        </defs>

        {/* Líneas guía sutiles de elevación */}
        <line x1="0" y1="40" x2="700" y2="40" className="v15-alt-grid" />
        <line x1="0" y1="88" x2="700" y2="88" className="v15-alt-grid" />
        <line x1="0" y1="128" x2="700" y2="128" className="v15-alt-grid" />

        {/* Silueta del relieve cruceño */}
        <path d={AREA} fill={`url(#${gradId})`} />
        <path d={CURVE} fill="none" stroke={strokeMain} strokeWidth="2.5" strokeLinecap="round" />

        {NODES.map((node) => {
          const active = node.id === activeRegionId;
          const climate = ATLAS_SENSORY[node.id].climate.split('·')[1]?.trim() ?? '';
          return (
            <g
              key={node.id}
              className={`v15-alt-node${active ? ' is-active' : ''}`}
              role="button"
              tabIndex={0}
              aria-label={`${node.label}: ${node.altLabel}, ${climate}`}
              aria-pressed={active}
              onClick={() => onSelect(node.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(node.id);
                }
              }}
            >
              <line x1={node.x} y1={node.y} x2={node.x} y2={148} className="v15-alt-drop" />
              {active && <circle cx={node.x} cy={node.y} r="13" className="v15-alt-pulse" />}
              <circle cx={node.x} cy={node.y} r={active ? 6.5 : 4.8} className="v15-alt-dot" />
              <text x={node.x} y={Math.max(15, node.y - 14)} textAnchor="middle" className="v15-alt-label">
                {node.label}
              </text>
              <text x={node.x} y={150} textAnchor="middle" className="v15-alt-elev">
                {node.altLabel}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
