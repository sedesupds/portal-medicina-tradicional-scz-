import rawPlants from './herbarium.json';

export interface HerbariumPlant {
  id: string;
  commonName: string;
  scientificName: string;
  family: string;
  imageUrl: string;
  botanicalDescription: string;
  geographicDistribution: string;
  region: string;
  peoples: string;
  partUsed: string;
  preparation: string;
  traditionalUse: string;
  categories: string[];
  scientificEvidence: string;
  clinicalEvidence: string;
  precautions: string;
  sourceTitle: string;
  sourceUrl: string;
}

export const HERBARIUM_PLANTS: HerbariumPlant[] = rawPlants as HerbariumPlant[];

export const HERBARIUM_CATEGORY_LABELS: Record<string, string> = {
  fiebre_banos: 'Fiebre y baños',
  respiratorio: 'Respiratorio',
  digestivo: 'Digestivo',
  dolores_inflamaciones: 'Dolor e inflamación',
  dermatologico: 'Piel y cuidado',
  limpieza_tradicional: 'Limpieza tradicional',
};

export const HERBARIUM_REGIONS = [
  'Todas',
  ...Array.from(new Set(HERBARIUM_PLANTS.map((p) => p.region))),
];

export const HERBARIUM_CATEGORIES = [
  { id: 'todas', label: 'Todos los usos' },
  ...Object.entries(HERBARIUM_CATEGORY_LABELS).map(([id, label]) => ({ id, label })),
];

export function mapHerbariumRegionToAtlasId(region: string): 'guarayos' | 'chiquitania' | 'ayoreo' | 'guarani' {
  const lower = region.toLowerCase();
  if (lower.includes('guarayos')) return 'guarayos';
  if (lower.includes('chiquitano') || lower.includes('cerrado')) return 'chiquitania';
  if (lower.includes('guía oficial') || lower.includes('msyd')) return 'guarani';
  return 'ayoreo';
}
