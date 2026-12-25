import rawNetworks from './healthNetworks.json';

export interface AffiliatedCenter {
  name: string;
  address: string;
  phone: string;
}

export interface HealthNetworkRecord {
  id: string;
  name: string;
  health_network: string;
  municipality: string;
  district: string;
  address: string;
  phone: string;
  hours: string;
  map_url: string;
  latitude: number;
  longitude: number;
  area_keywords: string[];
  report_center: string;
  form101_instructions: string;
  affiliated_centers: AffiliatedCenter[];
  verification_status: string;
  source_reference: string;
}

export type NetworkGroup = 'all' | 'central' | 'centro' | 'norte' | 'este' | 'sur' | 'provincias';

export const HEALTH_NETWORKS: HealthNetworkRecord[] = rawNetworks as HealthNetworkRecord[];

export const MUNICIPAL_CENTERS_TOTAL = HEALTH_NETWORKS.filter((n) =>
  ['cent-red-centro', 'cent-red-norte', 'cent-red-este', 'cent-red-sur'].includes(n.id),
).reduce((acc, n) => acc + n.affiliated_centers.length, 0);

export const NETWORK_FILTER_OPTIONS: { id: NetworkGroup; label: string }[] = [
  { id: 'all', label: 'Todas las redes (10)' },
  { id: 'central', label: 'SEDES / CCESD' },
  { id: 'centro', label: 'Red Centro (10)' },
  { id: 'norte', label: 'Red Norte (14)' },
  { id: 'este', label: 'Red Este (22)' },
  { id: 'sur', label: 'Red Sur (19)' },
  { id: 'provincias', label: 'Provincias (4)' },
];

export const SANTA_CRUZ_MUNICIPALITIES = [
  'Santa Cruz de la Sierra',
  'Cotoca',
  'La Guardia',
  'El Torno',
  'Warnes',
  'Montero',
  'Yapacaní',
  'Portachuelo',
  'Concepción',
  'San Antonio de Lomerío',
  'San Javier',
  'San Ignacio de Velasco',
  'San José de Chiquitos',
  'Roboré',
  'Pailón',
  'Puerto Suárez',
  'Puerto Quijarro',
  'San Matías',
  'Ascensión de Guarayos',
  'Urubichá',
  'El Puente',
  'Camiri',
  'Charagua Iyambae',
  'Cabezas',
  'Gutiérrez',
  'Lagunillas',
  'Cuevo',
  'Boyuibe',
  'Vallegrande',
  'Samaipata',
  'Mairana',
  'Comarapa',
  'Saipina',
];

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function getNetworkKind(record: HealthNetworkRecord): 'central' | 'urban' | 'provincial' {
  if (record.id === 'cent-1' || record.id === 'cent-2') return 'central';
  if (
    record.id === 'cent-red-centro' ||
    record.id === 'cent-red-norte' ||
    record.id === 'cent-red-este' ||
    record.id === 'cent-red-sur'
  ) {
    return 'urban';
  }
  return 'provincial';
}

export function matchesNetworkGroup(record: HealthNetworkRecord, group: NetworkGroup): boolean {
  if (group === 'all') return true;
  if (group === 'central') return record.id === 'cent-1' || record.id === 'cent-2';
  if (group === 'centro') return record.id === 'cent-red-centro';
  if (group === 'norte') return record.id === 'cent-red-norte';
  if (group === 'este') return record.id === 'cent-red-este';
  if (group === 'sur') return record.id === 'cent-red-sur';
  return getNetworkKind(record) === 'provincial';
}

export function matchesNetworkQuery(record: HealthNetworkRecord, rawQuery: string): boolean {
  const q = normalizeText(rawQuery);
  if (!q) return true;

  const hay = [
    record.name,
    record.health_network,
    record.municipality,
    record.district,
    record.address,
    ...record.area_keywords,
    ...record.affiliated_centers.flatMap((c) => [c.name, c.address, c.phone]),
  ]
    .map(normalizeText)
    .join(' ');

  return q.split(/\s+/).every((term) => hay.includes(term));
}
