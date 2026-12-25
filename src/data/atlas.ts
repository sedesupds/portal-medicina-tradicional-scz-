export type AtlasRegionId = 'guarayos' | 'chiquitania' | 'ayoreo' | 'guarani';

export interface AtlasCity {
  name: string;
  lon: number;
  lat: number;
  isCapital?: boolean;
  labelDx?: number;
  labelDy?: number;
  anchor?: 'start' | 'middle' | 'end';
}

export interface AtlasRegion {
  id: AtlasRegionId;
  index: string;
  shortName: string;
  title: string;
  subtitle: string;
  language: string;
  peoples: string;
  ecosystem: string;
  atmosphereHex: string;
  accentHex: string;
  tintRgb: string;
  heroImage: string;
  heroAlt: string;
  storyLead: string;
  territoryDetail: string;
  knowledgeDetail: string;
  safciNote: string;
  sourceLabel: string;
  sourceUrl: string;
  municipalities: string[];
  featuredPlantIds: string[];
  herbariumFilter: string;
  cities: AtlasCity[];
  /** Polígono aproximado de macro-ecorregión en coordenadas reales [lon, lat] */
  polygon: Array<[number, number]>;
  labelPos: [number, number];
}

// Contorno geográfico simplificado del Departamento de Santa Cruz (Bolivia) en [lon, lat] reales
export const SANTA_CRUZ_OUTLINE: Array<[number, number]> = [
  [-64.55, -16.10], // Noroeste (límite Beni/Cochabamba, río Ichilo/Mamoré)
  [-63.55, -15.65],
  [-62.75, -14.85], // Guarayos norte
  [-61.75, -14.10],
  [-61.00, -13.55], // Extremo NE - Parque Noel Kempff Mercado (río Iténez)
  [-60.25, -14.10],
  [-60.15, -15.20], // Frontera Brasil (Mato Grosso)
  [-59.35, -16.25],
  [-58.40, -16.30],
  [-58.20, -17.30], // San Matías / Pantanal norte
  [-57.48, -18.95], // Corumbá / Puerto Suárez (Pantanal)
  [-57.88, -19.55],
  [-58.17, -20.17], // Hito Tripartito Bolivia–Brasil–Paraguay
  [-59.65, -19.72], // Frontera Paraguay
  [-61.60, -19.35],
  [-62.28, -20.42], // Extremo SE Chaco / Cordillera
  [-63.35, -20.48], // Boyuibe / límite Chuquisaca
  [-63.82, -19.45],
  [-64.28, -18.85], // Valles cruceños (límite Chuquisaca)
  [-64.72, -18.12], // Extremo oeste (límite Cochabamba)
  [-64.45, -17.35],
  [-64.55, -16.10],
];

export const ATLAS_REGIONS: AtlasRegion[] = [
  {
    id: 'guarayos',
    index: '01',
    shortName: 'Guarayos',
    title: 'Bosque Húmedo de Guarayos y Amazonía Sur',
    subtitle: 'Aceites de palmera, resinas del monte alto y partería comunitaria',
    language: 'Guarayu · Mojeño · Yuracaré',
    peoples: 'Pueblos Guarayo, Mojeño y Yuracaré',
    ecosystem: 'Bosque húmedo amazónico y llanura de inundación',
    atmosphereHex: '#0b4428',
    accentHex: '#007a3d',
    tintRgb: '0, 122, 61',
    heroImage: '/assets/images/editorial/atlas-guarayos.webp',
    heroAlt: 'Bosque húmedo de Guarayos al amanecer con palmeras y neblina sobre el río',
    storyLead:
      'Entre ríos calmos y palmeras altas de cusi y motacú, la sabiduría guarayu resguarda aceites medicinales, óleorresinas cicatrizantes y el cuidado ancestral del parto.',
    territoryDetail:
      'Abarca el norte del departamento, articulando las Redes de Salud Guarayos y Obispo Santistevan. La humedad del bosque favorece especies ricas en resinas y aceites vegetales de cosecha sostenible.',
    knowledgeDetail:
      'La transmisión oral de abuelas y parteras tradicionales se integra con los protocolos de adecuación cultural intercultural (R.M. N.º 0070/2024) y el registro en RUMETRAB.',
    safciNote: 'Articulación con Redes Guarayos y Obispo Santistevan · Partería R.M. 0070/2024',
    sourceLabel: 'ONU / UNDEF — Nunca nos fuimos',
    sourceUrl:
      'https://www.un.org/democracyfund/sites/default/files/bol-10-403_libro_nunca_nos_fuimos_0.pdf',
    municipalities: ['Ascensión de Guarayos', 'Urubichá', 'El Puente', 'Yapacaní'],
    featuredPlantIds: ['pl-9', 'pl-1', 'pl-14', 'pl-10'],
    herbariumFilter: 'Chiquitania y Guarayos',
    cities: [
      { name: 'Urubichá', lon: -62.95, lat: -15.63, labelDx: 8, labelDy: -6, anchor: 'start' },
      {
        name: 'Ascensión de Guarayos',
        lon: -63.19,
        lat: -15.89,
        labelDx: 8,
        labelDy: 10,
        anchor: 'start',
      },
      { name: 'Yapacaní', lon: -63.88, lat: -17.40, labelDx: -8, labelDy: -5, anchor: 'end' },
    ],
    polygon: [
      [-64.55, -16.10],
      [-63.55, -15.65],
      [-62.75, -14.85],
      [-61.75, -14.10],
      [-61.55, -15.20],
      [-62.35, -16.15],
      [-62.95, -16.85],
      [-64.15, -17.45],
      [-64.45, -17.35],
    ],
    labelPos: [-63.15, -15.30],
  },
  {
    id: 'chiquitania',
    index: '02',
    shortName: 'Chiquitania',
    title: 'Bosque Seco Chiquitano y Cerrado',
    subtitle: 'El corazón etnobotánico del territorio Monkoxi',
    language: 'Bésiro',
    peoples: 'Nación Chiquitana (Monkoxi)',
    ecosystem: 'Bosque seco chiquitano, cerrado y serranías de arenisca',
    atmosphereHex: '#0a3d23',
    accentHex: '#007a3d',
    tintRgb: '0, 122, 61',
    heroImage: '/assets/images/editorial/atlas-chiquitania.webp',
    heroAlt: 'Bosque seco chiquitano al atardecer con serranías y arquitectura misional distante',
    storyLead:
      'En Lomerío, San Ignacio y Concepción, el bosque seco concentra una de las mayores riquezas medicinales documentadas del país: 193 especies nativas útiles, más del 68 % con uso terapéutico.',
    territoryDetail:
      'Extensión central y oriental de Santa Cruz hasta el Pantanal. Sus ciclos marcados de lluvia y sequía producen cortezas, bálsamos y raíces con fuerte identidad aromática y cultural.',
    knowledgeDetail:
      'Documentada en investigaciones del Museo de Historia Natural Noel Kempff Mercado (UAGRM, 2022) y fortalecida en lengua bésiro mediante el diálogo comunitario SAFCI.',
    safciNote: 'Articulación con Redes Provinciales Chiquitania Norte y Sur · Ley N.º 459',
    sourceLabel: 'Museo Noel Kempff Mercado (UAGRM, 2022)',
    sourceUrl: 'https://www.scielo.org.bo/scielo.php?script=sci_arttext&pid=S1605-25282022000200057',
    municipalities: [
      'San Ignacio de Velasco',
      'Concepción',
      'Lomerío',
      'San Javier',
      'San José de Chiquitos',
      'Roboré',
    ],
    featuredPlantIds: ['pl-12', 'pl-1', 'pl-2', 'pl-3', 'pl-4'],
    herbariumFilter: 'Bosque Seco Chiquitano y Cerrado',
    cities: [
      { name: 'Concepción', lon: -62.03, lat: -16.13, labelDx: -8, labelDy: -6, anchor: 'end' },
      { name: 'San Ignacio', lon: -60.96, lat: -16.37, labelDx: 8, labelDy: -6, anchor: 'start' },
      { name: 'San Matías', lon: -58.40, lat: -16.37, labelDx: -8, labelDy: -6, anchor: 'end' },
    ],
    polygon: [
      [-61.75, -14.10],
      [-61.00, -13.55],
      [-60.25, -14.10],
      [-60.15, -15.20],
      [-59.35, -16.25],
      [-58.40, -16.30],
      [-58.20, -17.30],
      [-57.48, -18.95],
      [-58.60, -18.80],
      [-60.10, -18.45],
      [-61.85, -17.85],
      [-62.35, -16.15],
      [-61.55, -15.20],
    ],
    labelPos: [-60.35, -16.55],
  },
  {
    id: 'ayoreo',
    index: '03',
    shortName: 'Chaco Norte',
    title: 'Chaco Septentrional y Corredor Este',
    subtitle: 'Etnobotánica resiliente del pueblo Ayoreo',
    language: 'Ayoreo (familia zamuco)',
    peoples: 'Pueblo Ayoreo',
    ecosystem: 'Bosque xerofítico chaqueño, toborochis y bromeliáceas nativas',
    atmosphereHex: '#0a3d35',
    accentHex: '#0f766e',
    tintRgb: '15, 118, 110',
    heroImage: '/assets/images/editorial/atlas-chaco.webp',
    heroAlt: 'Chaco Norte de Santa Cruz al atardecer con toborochis y bromelias garabatá',
    storyLead:
      'Bajo cielos amplios de ámbar y tierra rojiza, el pueblo ayoreo conoce cada raíz, fibra y hoja del monte seco — saberes que hoy dialogan con la salud pública con pleno respeto cultural.',
    territoryDetail:
      'Franja de transición entre Santa Cruz de la Sierra, Pailón, San José de Chiquitos, Roboré y el Pantanal, incluyendo comunidades urbanas vinculadas a la capital cruceña.',
    knowledgeDetail:
      'Los protocolos interculturales promueven la atención respetuosa de la lengua zamuco y la valorización ética de plantas emblemáticas como el caré/paico y el garabatá.',
    safciNote: 'Protocolos Interculturales SAFCI · APCOB / SEDES Santa Cruz',
    sourceLabel: 'APCOB (2023) — Territorios indígenas',
    sourceUrl: 'https://apcob.org.bo/wp-content/uploads/2023/03/Territorios-ind%C3%ADgenas-en-la-ciudad.pdf',
    municipalities: ['Pailón', 'Cuatro Cañadas', 'San José de Chiquitos', 'Roboré', 'Puerto Suárez', 'Santa Cruz de la Sierra'],
    featuredPlantIds: ['pl-7', 'pl-11', 'pl-13', 'pl-15'],
    herbariumFilter: 'Tierras Bajas y Valles Cruceños',
    cities: [
      {
        name: 'Santa Cruz de la Sierra',
        lon: -63.18,
        lat: -17.78,
        isCapital: true,
        labelDx: -10,
        labelDy: -8,
        anchor: 'end',
      },
      { name: 'Pailón', lon: -62.72, lat: -17.66, labelDx: 6, labelDy: -8, anchor: 'start' },
      { name: 'San José', lon: -60.74, lat: -17.85, labelDx: 0, labelDy: -8, anchor: 'middle' },
      { name: 'Roboré', lon: -59.76, lat: -18.33, labelDx: 6, labelDy: 12, anchor: 'start' },
      { name: 'Puerto Suárez', lon: -57.80, lat: -18.97, labelDx: -8, labelDy: -6, anchor: 'end' },
    ],
    polygon: [
      [-62.95, -16.85],
      [-62.35, -16.15],
      [-61.85, -17.85],
      [-60.10, -18.45],
      [-58.60, -18.80],
      [-57.48, -18.95],
      [-57.88, -19.55],
      [-58.17, -20.17],
      [-59.65, -19.72],
      [-61.60, -19.35],
      [-62.28, -18.95],
      [-63.05, -18.10],
    ],
    labelPos: [-60.95, -19.00],
  },
  {
    id: 'guarani',
    index: '04',
    shortName: 'Cordillera',
    title: 'Cordillera, Chaco Cruceño y Valles',
    subtitle: 'Teko Kavi (Vida Buena) y la sabiduría de los Ipaye',
    language: 'Guaraní',
    peoples: 'Nación Guaraní y comunidades de los Valles Cruceños',
    ecosystem: 'Serranías subandinas, quebradas de arenisca y valles templados',
    atmosphereHex: '#0a4427',
    accentHex: '#16a34a',
    tintRgb: '22, 163, 74',
    heroImage: '/assets/images/editorial/atlas-cordillera.webp',
    heroAlt: 'Serranías de la Cordillera y valles cruceños con neblina matinal y río sinuoso',
    storyLead:
      'En las serranías de Charagua Iyambae y Camiri, la salud se entiende como equilibrio entre cuerpo, espíritu y comunidad: el Teko Kavi y el Ivi Maraei reconocidos por la Ley N.º 459.',
    territoryDetail:
      'Suroeste del departamento, desde los Valles Cruceños hasta las estribaciones chaqueñas de Cordillera, integrando redes municipales y la Autonomía Indígena Guaraní Charagua Iyambae.',
    knowledgeDetail:
      'El Artículo 4 de la Ley N.º 459 reconoce expresamente la autoridad terapéutica y espiritual de los Ipaye y protege los conocimientos colectivos de sus plantas ribereñas y de serranía.',
    safciNote: 'Red de Salud Cordillera · Reconocimiento Ipaye (Art. 4, Ley N.º 459)',
    sourceLabel: 'Ley N.º 459, Art. 4 (Lexivox)',
    sourceUrl: 'https://www.lexivox.org/norms/BO-L-N459.html',
    municipalities: ['Charagua Iyambae', 'Camiri', 'Cabezas', 'Gutiérrez', 'Lagunillas', 'Cuevo', 'Boyuibe', 'Vallegrande'],
    featuredPlantIds: ['pl-8', 'pl-7', 'pl-5', 'pl-16'],
    herbariumFilter: 'Tierras Bajas y Valles Cruceños',
    cities: [
      { name: 'Vallegrande', lon: -64.11, lat: -18.49, labelDx: -6, labelDy: -8, anchor: 'end' },
      { name: 'Charagua', lon: -63.20, lat: -19.79, labelDx: 8, labelDy: 4, anchor: 'start' },
      { name: 'Camiri', lon: -63.52, lat: -20.04, labelDx: -8, labelDy: 10, anchor: 'end' },
    ],
    polygon: [
      [-64.72, -18.12],
      [-64.15, -17.45],
      [-63.05, -18.10],
      [-62.28, -18.95],
      [-61.60, -19.35],
      [-62.28, -20.42],
      [-63.35, -20.48],
      [-63.82, -19.45],
      [-64.28, -18.85],
    ],
    labelPos: [-63.45, -18.95],
  },
];
