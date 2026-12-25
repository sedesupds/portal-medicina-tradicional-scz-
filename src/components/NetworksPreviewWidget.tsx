import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, MapPin, Phone, Search, X } from 'lucide-react';
import { useLivePortalData } from '../lib/realtimeCms';
import { HealthNetworksMap } from '../features/contacto/HealthNetworksMap';
import { normalizeText } from '../data/healthNetworks';

const QUICK_TABS = [
  { id: 'cent-red-centro', label: 'Centro', count: '10' },
  { id: 'cent-red-norte', label: 'Norte', count: '14' },
  { id: 'cent-red-este', label: 'Este', count: '22' },
  { id: 'cent-red-sur', label: 'Sur', count: '19' },
  { id: 'cent-1', label: 'SEDES', count: 'Central' },
] as const;

export function NetworksPreviewWidget() {
  const { healthNetworks } = useLivePortalData();
  const [selectedId, setSelectedId] = useState<string>('cent-1');
  const [query, setQuery] = useState('');

  const matchingCenterHits = useMemo(() => {
    const q = normalizeText(query);
    if (!q) return [];
    const hits: Array<{ networkId: string; networkLabel: string; centerName: string; address: string; phone: string }> = [];
    for (const net of healthNetworks) {
      for (const c of net.affiliated_centers) {
        const hay = normalizeText(`${c.name} ${c.address} ${c.phone} ${net.municipality} ${net.health_network}`);
        if (hay.includes(q)) {
          hits.push({
            networkId: net.id,
            networkLabel: net.health_network,
            centerName: c.name,
            address: c.address,
            phone: c.phone,
          });
        }
      }
      if (hits.length >= 6) break;
    }
    return hits.slice(0, 6);
  }, [healthNetworks, query]);

  const activeRecord =
    healthNetworks.find((n) => n.id === selectedId) ?? healthNetworks[0];

  return (
    <div className="net-widget net-widget-real" role="region" aria-label="Buscador y mapa real de centros y redes de salud">
      {/* Buscador real entre los 65 centros municipales y provinciales */}
      <div className="scz-map-search-wrap">
        <div className="scz-map-search">
          <Search size={14} aria-hidden="true" />
          <label htmlFor="home-center-search" className="sr-only">
            Buscar centro de salud, barrio o municipio
          </label>
          <input
            id="home-center-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Busca tu barrio o centro (ej. Plan 3000, Lazareto, Santa Rosita, Warnes…)"
          />
          {query && (
            <button
              type="button"
              className="scz-search-clear"
              aria-label="Limpiar búsqueda"
              onClick={() => setQuery('')}
            >
              <X size={13} />
            </button>
          )}
        </div>

        {matchingCenterHits.length > 0 && (
          <ul className="scz-search-results" role="listbox" aria-label="Centros encontrados">
            {matchingCenterHits.map((hit, idx) => (
              <li key={`${hit.networkId}-${hit.centerName}-${idx}`}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(hit.networkId);
                    setQuery('');
                  }}
                >
                  <strong>{hit.centerName}</strong>
                  <span>{hit.address} · {hit.networkLabel}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Mapa real interactivo Leaflet (Calles / Relieve / Satélite + GPS Cerca de mí) */}
      <HealthNetworksMap
        networks={healthNetworks}
        selectedId={selectedId}
        onSelect={setSelectedId}
        compact
      />

      {/* Acceso rápido por red */}
      <div className="net-widget-pills" role="group" aria-label="Saltar a red de salud">
        {QUICK_TABS.map((tab) => {
          const active = tab.id === selectedId;
          return (
            <button
              key={tab.id}
              type="button"
              className={`net-pill${active ? ' is-active' : ''}`}
              aria-pressed={active}
              onClick={() => setSelectedId(tab.id)}
            >
              <span>{tab.label}</span>
              <strong>{tab.count}</strong>
            </button>
          );
        })}
      </div>

      {/* Ficha práctica con botón Cómo llegar directo */}
      {activeRecord && (
        <div className="net-readout" aria-live="polite">
          <div className="net-readout-main">
            <span className="net-readout-kicker">
              <MapPin size={12} aria-hidden="true" />
              {activeRecord.municipality} · {activeRecord.affiliated_centers.length}{' '}
              {activeRecord.affiliated_centers.length === 1 ? 'sede' : 'establecimientos'}
            </span>
            <strong className="net-readout-title">{activeRecord.health_network}</strong>
            <p className="net-readout-addr">{activeRecord.address}</p>
            {activeRecord.phone && (
              <span className="net-readout-phone">
                <Phone size={11} aria-hidden="true" />
                {activeRecord.phone.split('·')[0].trim()}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
            <a
              href={activeRecord.map_url}
              target="_blank"
              rel="noopener noreferrer"
              className="net-readout-link is-emerald"
            >
              <span>Cómo llegar</span>
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
            <Link to={`/contacto?red=${activeRecord.id}`} className="net-readout-link">
              <span>Ver {activeRecord.affiliated_centers.length} centros</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
