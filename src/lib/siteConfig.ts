export interface NavItem {
  label: string;
  to: string;
}

export const SITE_INFO = {
  shortTitle: 'Área de Medicina Tradicional',
  subtitle: 'SEDES Santa Cruz',
  fullName: 'Área de Medicina Tradicional – SEDES Santa Cruz',
  parentInstitution:
    'Área de Medicina Tradicional · Servicio Departamental de Salud (SEDES) Santa Cruz, Bolivia.',
  ministryNote:
    'En articulación normativa con la Dirección General de Medicina Tradicional del Ministerio de Salud y Deportes.',
  hours: 'Lunes a viernes, 08:00 a 14:00',
  mapsUrl: 'https://maps.app.goo.gl/orN4U3Cqf5JsAW5Z8?g_st=ic',
  contactEmail: 'sedesupds@gmail.com',
} as const;

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { label: 'Inicio', to: '/' },
  { label: 'Atlas', to: '/atlas' },
  { label: 'Herbario', to: '/herbario' },
  { label: 'RUMETRAB', to: '/rumetrab' },
  { label: 'Biblioteca', to: '/biblioteca' },
  { label: 'Editor PDF', to: '/editor-pdf' },
  { label: 'Comunidad', to: '/comunidad' },
  { label: 'Contacto', to: '/contacto' },
];

export const VERIFIABLE_SOURCES = [
  {
    label: 'Ministerio de Salud y Deportes (minsalud.gob.bo)',
    href: 'https://www.minsalud.gob.bo/',
  },
  {
    label: 'Repositorio Dirección General de Medicina Tradicional',
    href: 'https://www.minsalud.gob.bo/component/jdownloads/category/35-direccion-de-medicina-tradicional?Itemid=465',
  },
  {
    label: 'Portal CCESD – SEDES Santa Cruz',
    href: 'https://ccesd.sedescz.gob.bo/',
  },
  {
    label: 'Ley N.º 459 de Medicina Tradicional Ancestral Boliviana (PDF)',
    href: 'https://www.minsalud.gob.bo/images/Documentacion/normativa/ley-459-edicin-596nec.pdf',
  },
  {
    label: 'Decreto Supremo N.º 2436 (Lexivox)',
    href: 'https://www.lexivox.org/norms/BO-DS-N2436.html',
  },
] as const;
