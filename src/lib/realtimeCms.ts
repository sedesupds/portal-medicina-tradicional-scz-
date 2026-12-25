import { useSyncExternalStore } from 'react';
import { getSupabaseClient } from './supabase';
import { SITE_INFO } from './siteConfig';
import { HERBARIUM_PLANTS, type HerbariumPlant } from '../data/herbarium';
import { ATLAS_REGIONS, type AtlasRegion } from '../data/atlas';
import { HEALTH_NETWORKS, type HealthNetworkRecord } from '../data/healthNetworks';
import rawFaqs from '../data/faqs.json';

export interface FaqEntry {
  id: string;
  question: string;
  answer: string;
  category: string;
  ref?: string;
  sortOrder: number;
  status: 'published' | 'draft';
  isOverride?: boolean;
}

export interface SiteSettings {
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  announcementEnabled: boolean;
  announcementText: string;
  announcementLink: string;
  ribbonPhrases: string[];
  kpiProvinces: string;
  kpiCenters: string;
  kpiSpecies: string;
  kpiRequirements: string;
  hours: string;
  contactEmail: string;
  contactPhone: string;
  mapsUrl: string;
  pullQuote: string;
  pullQuoteCite: string;
}

export interface LiveActivity {
  id: string;
  title: string;
  activity_type: string;
  summary: string | null;
  description: string;
  activity_date: string;
  location: string;
  cover_image_url: string | null;
  video_url: string | null;
  is_featured: boolean;
  status: 'draft' | 'published' | 'archived';
}

export interface LiveContentRow {
  id: string;
  slug: string | null;
  title: string;
  type: string;
  summary: string;
  body: string;
  url: string | null;
  status: 'draft' | 'published';
  sort_order: number;
  metadata: Record<string, unknown> | null;
  updated_at?: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  heroEyebrow: 'Área de Medicina Tradicional · SEDES Santa Cruz',
  heroTitle: 'Medicina Tradicional con rigor institucional.',
  heroSubtitle:
    'Portal oficial del Área de Medicina Tradicional. Formularios RUMETRAB editables, atlas de los cuatro ecosistemas cruceños, herbario con evidencia científica y red de 65 centros.',
  announcementEnabled: false,
  announcementText: '',
  announcementLink: '/comunidad',
  ribbonPhrases: [
    'Monkox · Chiquitania',
    'Guarayu · Amazonía Sur',
    'Ayoreo · Monte Chaqueño',
    'Guaraní · Cordillera',
    'Ley N.º 459 · D.S. 2436',
    'RUMETRAB · Gratuito',
    'R.M. 0070/2024 · Interculturalidad',
  ],
  kpiProvinces: '15',
  kpiCenters: '65',
  kpiSpecies: '16',
  kpiRequirements: '12',
  hours: SITE_INFO.hours,
  contactEmail: SITE_INFO.contactEmail,
  contactPhone: '',
  mapsUrl: SITE_INFO.mapsUrl,
  pullQuote:
    'La medicina tradicional no es un archivo del pasado: es cuidado vivo que se transmite en la lengua de cada pueblo y se articula con la salud pública cruceña.',
  pullQuoteCite: 'Área de Medicina Tradicional · SEDES Santa Cruz · Ley N.º 459',
};

export const DEFAULT_FAQS: FaqEntry[] = (
  rawFaqs as Array<{ id?: string; sort_order?: number; category?: string; q: string; a: string; ref?: string }>
).map((f, idx) => ({
  id: f.id ? `default-${f.id}` : `default-faq-${idx + 1}`,
  question: f.q,
  answer: f.a,
  category: f.category || 'General',
  ref: f.ref || '',
  sortOrder: (f.sort_order ?? idx + 1) * 10,
  status: 'published',
}));

export type RealtimeConnState = 'disabled' | 'connecting' | 'live' | 'reconnecting';

interface LiveStoreSnapshot {
  version: number;
  connState: RealtimeConnState;
  lastSyncedAt: string | null;
  siteSettings: SiteSettings;
  siteSettingsRowId: string | null;
  contentItems: LiveContentRow[];
  herbarium: HerbariumPlant[];
  faqs: FaqEntry[];
  atlasRegions: AtlasRegion[];
  activities: LiveActivity[];
  healthNetworks: HealthNetworkRecord[];
  receivingCenterRows: number;
}

const listeners = new Set<() => void>();
let started = false;
let refetchTimer: ReturnType<typeof setTimeout> | null = null;
let channelRef: ReturnType<NonNullable<ReturnType<typeof getSupabaseClient>>['channel']> | null = null;

let snapshot: LiveStoreSnapshot = {
  version: 0,
  connState: getSupabaseClient() ? 'connecting' : 'disabled',
  lastSyncedAt: null,
  siteSettings: DEFAULT_SITE_SETTINGS,
  siteSettingsRowId: null,
  contentItems: [],
  herbarium: HERBARIUM_PLANTS,
  faqs: DEFAULT_FAQS,
  atlasRegions: ATLAS_REGIONS,
  activities: [],
  healthNetworks: HEALTH_NETWORKS,
  receivingCenterRows: 0,
};

function emit() {
  snapshot = { ...snapshot, version: snapshot.version + 1 };
  listeners.forEach((cb) => cb());
}

function mergeSiteSettings(items: LiveContentRow[]): {
  settings: SiteSettings;
  rowId: string | null;
} {
  const row = items.find((i) => i.type === 'page_config' && i.slug === 'site-settings');
  if (!row || !row.metadata) return { settings: DEFAULT_SITE_SETTINGS, rowId: null };
  const m = row.metadata;
  const ribbon = Array.isArray(m.ribbonPhrases)
    ? m.ribbonPhrases.map(String).filter(Boolean)
    : DEFAULT_SITE_SETTINGS.ribbonPhrases;
  return {
    rowId: row.id,
    settings: {
      heroEyebrow: typeof m.heroEyebrow === 'string' && m.heroEyebrow ? m.heroEyebrow : DEFAULT_SITE_SETTINGS.heroEyebrow,
      heroTitle: typeof m.heroTitle === 'string' && m.heroTitle ? m.heroTitle : DEFAULT_SITE_SETTINGS.heroTitle,
      heroSubtitle: typeof m.heroSubtitle === 'string' && m.heroSubtitle ? m.heroSubtitle : DEFAULT_SITE_SETTINGS.heroSubtitle,
      announcementEnabled: Boolean(m.announcementEnabled),
      announcementText: typeof m.announcementText === 'string' ? m.announcementText : '',
      announcementLink: typeof m.announcementLink === 'string' && m.announcementLink ? m.announcementLink : '/comunidad',
      ribbonPhrases: ribbon.length ? ribbon : DEFAULT_SITE_SETTINGS.ribbonPhrases,
      kpiProvinces: typeof m.kpiProvinces === 'string' && m.kpiProvinces ? m.kpiProvinces : DEFAULT_SITE_SETTINGS.kpiProvinces,
      kpiCenters: typeof m.kpiCenters === 'string' && m.kpiCenters ? m.kpiCenters : DEFAULT_SITE_SETTINGS.kpiCenters,
      kpiSpecies: typeof m.kpiSpecies === 'string' && m.kpiSpecies ? m.kpiSpecies : DEFAULT_SITE_SETTINGS.kpiSpecies,
      kpiRequirements: typeof m.kpiRequirements === 'string' && m.kpiRequirements ? m.kpiRequirements : DEFAULT_SITE_SETTINGS.kpiRequirements,
      hours: typeof m.hours === 'string' && m.hours ? m.hours : DEFAULT_SITE_SETTINGS.hours,
      contactEmail: typeof m.contactEmail === 'string' && m.contactEmail ? m.contactEmail : DEFAULT_SITE_SETTINGS.contactEmail,
      contactPhone: typeof m.contactPhone === 'string' ? m.contactPhone : '',
      mapsUrl: typeof m.mapsUrl === 'string' && m.mapsUrl ? m.mapsUrl : DEFAULT_SITE_SETTINGS.mapsUrl,
      pullQuote: typeof m.pullQuote === 'string' && m.pullQuote ? m.pullQuote : DEFAULT_SITE_SETTINGS.pullQuote,
      pullQuoteCite: typeof m.pullQuoteCite === 'string' && m.pullQuoteCite ? m.pullQuoteCite : DEFAULT_SITE_SETTINGS.pullQuoteCite,
    },
  };
}

function mergeHerbarium(items: LiveContentRow[]): HerbariumPlant[] {
  const overrides = items.filter((i) => i.type === 'plant');
  if (!overrides.length) return HERBARIUM_PLANTS;

  const bySlug = new Map<string, LiveContentRow>();
  overrides.forEach((row) => {
    if (row.slug) bySlug.set(row.slug, row);
  });

  const merged: HerbariumPlant[] = [];
  for (const base of HERBARIUM_PLANTS) {
    const slug = `plant:${base.id}`;
    const ov = bySlug.get(slug);
    if (!ov) {
      merged.push(base);
      continue;
    }
    bySlug.delete(slug);
    if (ov.status === 'draft') continue;
    const m = (ov.metadata || {}) as Partial<HerbariumPlant>;
    merged.push({
      ...base,
      commonName: ov.title || base.commonName,
      scientificName: typeof m.scientificName === 'string' ? m.scientificName : base.scientificName,
      family: typeof m.family === 'string' ? m.family : base.family,
      imageUrl: typeof m.imageUrl === 'string' && m.imageUrl ? m.imageUrl : base.imageUrl,
      botanicalDescription: typeof m.botanicalDescription === 'string' ? m.botanicalDescription : base.botanicalDescription,
      geographicDistribution: typeof m.geographicDistribution === 'string' ? m.geographicDistribution : base.geographicDistribution,
      region: typeof m.region === 'string' ? m.region : base.region,
      peoples: typeof m.peoples === 'string' ? m.peoples : base.peoples,
      partUsed: typeof m.partUsed === 'string' ? m.partUsed : base.partUsed,
      preparation: typeof m.preparation === 'string' ? m.preparation : base.preparation,
      traditionalUse: ov.body || (typeof m.traditionalUse === 'string' ? m.traditionalUse : base.traditionalUse),
      categories: Array.isArray(m.categories) ? m.categories.map(String) : base.categories,
      scientificEvidence: typeof m.scientificEvidence === 'string' ? m.scientificEvidence : base.scientificEvidence,
      clinicalEvidence: typeof m.clinicalEvidence === 'string' ? m.clinicalEvidence : base.clinicalEvidence,
      precautions: typeof m.precautions === 'string' ? m.precautions : base.precautions,
      sourceTitle: typeof m.sourceTitle === 'string' ? m.sourceTitle : base.sourceTitle,
      sourceUrl: ov.url || (typeof m.sourceUrl === 'string' ? m.sourceUrl : base.sourceUrl),
    });
  }

  for (const ov of bySlug.values()) {
    if (ov.status === 'draft') continue;
    const m = (ov.metadata || {}) as Partial<HerbariumPlant>;
    merged.push({
      id: (ov.slug || ov.id).replace(/^plant:/, ''),
      commonName: ov.title,
      scientificName: typeof m.scientificName === 'string' ? m.scientificName : '',
      family: typeof m.family === 'string' ? m.family : '',
      imageUrl: typeof m.imageUrl === 'string' && m.imageUrl ? m.imageUrl : '/assets/images/flora/copaibo.webp',
      botanicalDescription: typeof m.botanicalDescription === 'string' ? m.botanicalDescription : ov.summary,
      geographicDistribution: typeof m.geographicDistribution === 'string' ? m.geographicDistribution : 'Santa Cruz, Bolivia',
      region: typeof m.region === 'string' ? m.region : 'Santa Cruz',
      peoples: typeof m.peoples === 'string' ? m.peoples : '',
      partUsed: typeof m.partUsed === 'string' ? m.partUsed : '',
      preparation: typeof m.preparation === 'string' ? m.preparation : '',
      traditionalUse: ov.body || ov.summary,
      categories: Array.isArray(m.categories) ? m.categories.map(String) : ['respiratorio'],
      scientificEvidence: typeof m.scientificEvidence === 'string' ? m.scientificEvidence : '',
      clinicalEvidence: typeof m.clinicalEvidence === 'string' ? m.clinicalEvidence : '',
      precautions: typeof m.precautions === 'string' ? m.precautions : 'Consulte con personal de salud antes de usar en embarazo, lactancia o niños pequeños.',
      sourceTitle: typeof m.sourceTitle === 'string' ? m.sourceTitle : 'Área de Medicina Tradicional · SEDES Santa Cruz',
      sourceUrl: ov.url || '',
    });
  }

  return merged;
}

function mergeFaqs(items: LiveContentRow[]): FaqEntry[] {
  const faqRows = items.filter((i) => i.type === 'faq');
  if (!faqRows.length) return DEFAULT_FAQS;

  const bySlug = new Map<string, LiveContentRow>();
  const custom: FaqEntry[] = [];
  for (const row of faqRows) {
    if (row.slug && row.slug.startsWith('default-faq-')) {
      bySlug.set(row.slug, row);
    } else if (row.status === 'published') {
      const m = (row.metadata || {}) as { category?: string };
      custom.push({
        id: row.id,
        question: row.title,
        answer: row.body || row.summary,
        category: m.category || 'General',
        sortOrder: row.sort_order,
        status: row.status,
      });
    }
  }

  const out: FaqEntry[] = [];
  for (const def of DEFAULT_FAQS) {
    const ov = bySlug.get(def.id);
    if (!ov) {
      out.push(def);
    } else if (ov.status === 'published') {
      const m = (ov.metadata || {}) as { category?: string };
      out.push({
        id: ov.id,
        question: ov.title || def.question,
        answer: ov.body || ov.summary || def.answer,
        category: m.category || def.category,
        sortOrder: ov.sort_order ?? def.sortOrder,
        status: 'published',
        isOverride: true,
      });
    }
  }
  return [...out, ...custom].sort((a, b) => a.sortOrder - b.sortOrder);
}

function mergeAtlas(items: LiveContentRow[]): AtlasRegion[] {
  const rows = items.filter((i) => i.type === 'section' && i.slug?.startsWith('atlas:'));
  if (!rows.length) return ATLAS_REGIONS;
  const byId = new Map<string, LiveContentRow>();
  rows.forEach((r) => {
    if (r.slug) byId.set(r.slug.replace('atlas:', ''), r);
  });
  return ATLAS_REGIONS.map((region) => {
    const ov = byId.get(region.id);
    if (!ov) return region;
    const m = (ov.metadata || {}) as Partial<AtlasRegion>;
    return {
      ...region,
      title: ov.title || region.title,
      subtitle: ov.summary || region.subtitle,
      storyLead: ov.body || region.storyLead,
      peoples: typeof m.peoples === 'string' && m.peoples ? m.peoples : region.peoples,
      language: typeof m.language === 'string' && m.language ? m.language : region.language,
      ecosystem: typeof m.ecosystem === 'string' && m.ecosystem ? m.ecosystem : region.ecosystem,
      territoryDetail: typeof m.territoryDetail === 'string' && m.territoryDetail ? m.territoryDetail : region.territoryDetail,
      knowledgeDetail: typeof m.knowledgeDetail === 'string' && m.knowledgeDetail ? m.knowledgeDetail : region.knowledgeDetail,
      safciNote: typeof m.safciNote === 'string' && m.safciNote ? m.safciNote : region.safciNote,
      heroImage: typeof m.heroImage === 'string' && m.heroImage ? m.heroImage : region.heroImage,
      municipalities: Array.isArray(m.municipalities) ? m.municipalities.map(String) : region.municipalities,
    };
  });
}

export async function refreshLivePortalStore(): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const [itemsRes, actsRes, centersRes] = await Promise.all([
    supabase
      .from('content_items')
      .select('id,slug,title,type,summary,body,url,status,sort_order,metadata,updated_at')
      .order('sort_order', { ascending: true }),
    supabase
      .from('department_activities')
      .select('id,title,activity_type,summary,description,activity_date,location,cover_image_url,video_url,is_featured,status')
      .eq('status', 'published')
      .order('activity_date', { ascending: true }),
    supabase
      .from('receiving_centers')
      .select('id,name,health_network,municipality,district,address,phone,hours,map_url,latitude,longitude,area_keywords,report_center,form101_instructions,affiliated_centers,verification_status,source_reference,active,sort_order')
      .eq('active', true)
      .order('sort_order', { ascending: true }),
  ]);

  const items = (!itemsRes.error && Array.isArray(itemsRes.data) ? itemsRes.data : []) as LiveContentRow[];
  const acts = (!actsRes.error && Array.isArray(actsRes.data) ? actsRes.data : []) as LiveActivity[];
  const centersRaw = (!centersRes.error && Array.isArray(centersRes.data) ? centersRes.data : []) as Array<Record<string, unknown>>;

  const { settings, rowId } = mergeSiteSettings(items);
  const mappedCenters: HealthNetworkRecord[] = centersRaw.length
    ? centersRaw.map((c) => ({
        id: String(c.id),
        name: String(c.name || ''),
        health_network: String(c.health_network || ''),
        municipality: String(c.municipality || 'Santa Cruz'),
        district: String(c.district || ''),
        address: String(c.address || ''),
        phone: String(c.phone || ''),
        hours: String(c.hours || ''),
        map_url: String(c.map_url || ''),
        latitude: Number(c.latitude ?? -17.7833),
        longitude: Number(c.longitude ?? -63.1821),
        area_keywords: Array.isArray(c.area_keywords) ? c.area_keywords.map(String) : [],
        report_center: String(c.report_center || ''),
        form101_instructions: String(c.form101_instructions || ''),
        affiliated_centers: Array.isArray(c.affiliated_centers)
          ? (c.affiliated_centers as HealthNetworkRecord['affiliated_centers'])
          : [],
        verification_status: String(c.verification_status || 'verified'),
        source_reference: String(c.source_reference || 'SEDES Santa Cruz'),
      }))
    : HEALTH_NETWORKS;

  snapshot = {
    ...snapshot,
    lastSyncedAt: new Date().toISOString(),
    contentItems: items,
    siteSettings: settings,
    siteSettingsRowId: rowId,
    herbarium: mergeHerbarium(items),
    faqs: mergeFaqs(items),
    atlasRegions: mergeAtlas(items),
    activities: acts,
    healthNetworks: mappedCenters,
    receivingCenterRows: centersRaw.length,
  };
  emit();
}

function scheduleRefetch() {
  if (refetchTimer) clearTimeout(refetchTimer);
  refetchTimer = setTimeout(() => {
    void refreshLivePortalStore();
  }, 180);
}

function ensureStarted() {
  if (started) return;
  started = true;
  const supabase = getSupabaseClient();
  if (!supabase) return;

  void refreshLivePortalStore();

  channelRef = supabase
    .channel('portal-live-cms')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'content_items' }, scheduleRefetch)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'department_activities' }, scheduleRefetch)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'educational_videos' }, scheduleRefetch)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'documents' }, scheduleRefetch)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'document_categories' }, scheduleRefetch)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'news_sources' }, scheduleRefetch)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'receiving_centers' }, scheduleRefetch)
    .subscribe((status) => {
      const next: RealtimeConnState =
        status === 'SUBSCRIBED' ? 'live' : status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' ? 'reconnecting' : 'connecting';
      if (snapshot.connState !== next) {
        snapshot = { ...snapshot, connState: next };
        emit();
      }
    });
}

export function subscribeRealtimeTable(table: string, onChange: () => void): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) return () => {};
  const ch = supabase
    .channel(`rt-${table}-${Math.random().toString(36).slice(2, 8)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table }, onChange)
    .subscribe();
  return () => {
    void supabase.removeChannel(ch);
  };
}

export function useLivePortalData(): LiveStoreSnapshot {
  return useSyncExternalStore(
    (onStoreChange) => {
      ensureStarted();
      listeners.add(onStoreChange);
      return () => {
        listeners.delete(onStoreChange);
      };
    },
    () => snapshot,
    () => snapshot,
  );
}

export function cleanupRealtimeChannel() {
  const supabase = getSupabaseClient();
  if (supabase && channelRef) {
    void supabase.removeChannel(channelRef);
    channelRef = null;
    started = false;
  }
}

export function slugifySafe(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

/**
 * Sube una imagen real (JPG/PNG/WebP) al bucket público existente `portal-documents`.
 */
export async function uploadPortalImage(
  file: File,
  folder: 'herbario' | 'actividades' | 'atlas' | 'portada' | 'general',
): Promise<{ publicUrl: string; path: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase no está configurado.');
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new Error('Solo se permiten imágenes JPG, PNG o WebP.');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('La imagen supera los 12 MB.');
  }
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const base = slugifySafe(file.name.replace(/\.[^.]+$/, '')) || 'foto';
  const path = `media/${folder}/${Date.now()}-${base}.${ext}`;
  const { error } = await supabase.storage.from('portal-documents').upload(path, file, {
    contentType: file.type,
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw new Error(error.message);
  const { data } = supabase.storage.from('portal-documents').getPublicUrl(path);
  return { publicUrl: data.publicUrl, path };
}
