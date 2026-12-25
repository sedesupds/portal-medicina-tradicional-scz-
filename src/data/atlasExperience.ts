import type { AtlasRegionId } from './atlas';

export interface AtlasPostcard {
  image: string;
  alt: string;
  place: string;
  caption: string;
  coords: string;
  credit?: string;
}

export interface AtlasRevealLens {
  beforeImage: string;
  beforeAlt: string;
  beforeLabel: string;
  afterImage: string;
  afterAlt: string;
  afterLabel: string;
  caption: string;
  botanicalNote: string;
}

export interface AtlasSensoryProfile {
  coordinates: string;
  elevation: string;
  altitudeMeters: number;
  climate: string;
  aroma: string;
  soundLabel: string;
  bestSeason: string;
  paletteAccent: string;
  backdropTint: string;
  keyMetric: {
    value: string;
    label: string;
  };
  chapterTitle: string;
  sensoryParagraph: string;
  cultureImage: string;
  cultureAlt: string;
  cultureLabel: string;
  cultureQuote: string;
  revealLens: AtlasRevealLens;
  postcards: AtlasPostcard[];
}

/**
 * Capas sensoriales, lentes interactivos y postales verificadas para la
 * Expedición Documental Scrollytelling v14 del Área de Medicina Tradicional
 * — SEDES Santa Cruz.
 */
export const ATLAS_SENSORY: Record<AtlasRegionId, AtlasSensoryProfile> = {
  guarayos: {
    coordinates: '15°53′S · 63°11′O',
    elevation: '250 m s.n.m.',
    altitudeMeters: 250,
    climate: 'Húmedo amazónico · 26 °C',
    aroma: 'Palmera de cusi tibia, tierra mojada y hoja verde',
    soundLabel: 'Brisa húmeda y río calmo',
    bestSeason: 'Todo el año · niebla al alba',
    paletteAccent: '#2e855c',
    backdropTint: 'rgba(11, 56, 35, 0.42)',
    keyMetric: {
      value: 'R.M. 0070',
      label: 'Adecuación cultural de partería comunitaria',
    },
    chapterTitle: 'Amanece sobre el palmeral',
    sensoryParagraph:
      'En el norte cruceño el aire es espeso y dulce al amanecer. Antes de que el sol atraviese la neblina de los ríos, el monte ya huele a hojas húmedas, corteza fresca y aceite tibio de cusi recién prensado. Allí, las parteras guarayas cuidan la vida al ritmo paciente del agua y de la memoria oral.',
    cultureImage: '/assets/images/cultura/guarayos-paisaje-real.webp',
    cultureAlt: 'Paisaje real de la provincia Guarayos en el norte de Santa Cruz',
    cultureLabel: 'Provincia Guarayos · Amazonía Sur · CC BY-SA 2.0',
    cultureQuote:
      '«El monte nos da el aceite, la sombra y el respeto con el que recibimos cada nueva vida.»',
    revealLens: {
      beforeImage: '/assets/images/cultura/guarayos-paisaje-real.webp',
      beforeAlt: 'Vista amplia de los humedales y bosque húmedo en Guarayos',
      beforeLabel: 'El territorio',
      afterImage: '/assets/images/flora/cusi.webp',
      afterAlt: 'Palmera y racimo real de cusi en el trópico de Santa Cruz',
      afterLabel: 'Medicina viva · Cusi',
      caption: 'Desliza la lente para acercarte del humedal guarayu al fruto real del cusi.',
      botanicalNote: 'Attalea speciosa · aceite tradicional de cuidado y nutrición',
    },
    postcards: [
      {
        image: '/assets/images/cultura/guarayos-paisaje-real.webp',
        alt: 'Arrozales y bosque húmedo en Guarayos, Santa Cruz',
        place: 'Llanuras de Guarayos',
        caption: 'Humedales, arrozales y monte alto en el norte del departamento.',
        coords: '15°53′S · 63°11′O',
        credit: 'CIAT / Neil Palmer · CC BY-SA 2.0',
      },
      {
        image: '/assets/images/flora/cusi.webp',
        alt: 'Palmera de cusi con racimos de frutos en el trópico cruceño',
        place: 'Palmeral de Cusi',
        caption: 'Del coco del cusi se extrae el aceite tradicional usado en cuidado y nutrición.',
        coords: '15°38′S · 62°57′O',
        credit: 'Archivo Herbario SEDES SCZ',
      },
      {
        image: '/assets/images/editorial/patuju-scz.webp',
        alt: 'Flor real de patujú en Santa Cruz',
        place: 'Flora del Trópico',
        caption: 'Colores intensos de la selva baja cruceña · Patujú (Heliconia rostrata).',
        coords: '16°10′S · 63°02′O',
        credit: 'Jhulis · CC BY-SA 4.0',
      },
    ],
  },
  chiquitania: {
    coordinates: '16°22′S · 60°57′O',
    elevation: '380 m s.n.m.',
    altitudeMeters: 380,
    climate: 'Bosque seco tropical · 25 °C',
    aroma: 'Resina de copaibo, madera misional y lluvia sobre tierra roja',
    soundLabel: 'Viento del bosque seco',
    bestSeason: 'May–Sep · floración de tajibo',
    paletteAccent: '#c4962c',
    backdropTint: 'rgba(18, 42, 26, 0.38)',
    keyMetric: {
      value: '193 especies',
      label: 'Útiles documentadas · >68 % con uso terapéutico',
    },
    chapterTitle: 'La luz ámbar de las misiones y el monte',
    sensoryParagraph:
      'Cuando baja el sol en la Chiquitania, las fachadas de San José y Concepción se tiñen de oro mientras el bosque seco exhala perfume de corteza, resina y hojas aromáticas. Entre serranías de arenisca y caminos de tierra roja viven 193 especies medicinales documentadas por generaciones en lengua bésiro.',
    cultureImage: '/assets/images/cultura/chiquitano-pareja-real.webp',
    cultureAlt: 'Pareja de la Nación Chiquitana (Monkoxi) con vestimenta tradicional',
    cultureLabel: 'Nación Chiquitana (Monkoxi) · Bésiro · CC BY-SA 4.0',
    cultureQuote:
      '«Más del 68 % de la flora nativa del bosque seco chiquitano guarda un uso terapéutico transmitido en familia.»',
    revealLens: {
      beforeImage: '/assets/images/editorial/chiquitano-canvas.webp',
      beforeAlt: 'Templo misional de San José de Chiquitos bajo luz dorada',
      beforeLabel: 'Misión y bosque seco',
      afterImage: '/assets/images/flora/copaibo.webp',
      afterAlt: 'Tronco real de copaibo chiquitano con óleo-resina medicinal',
      afterLabel: 'Medicina viva · Copaibo',
      caption: 'Desliza la lente para pasar del patrimonio misional al árbol de copaibo chiquitano.',
      botanicalNote: 'Copaifera langsdorffii · óleo-resina cosechada sin talar el árbol',
    },
    postcards: [
      {
        image: '/assets/images/editorial/chiquitano-canvas.webp',
        alt: 'Templo misional de San José de Chiquitos, Santa Cruz',
        place: 'San José de Chiquitos',
        caption: 'Arquitectura misional de piedra y madera rodeada por serranías chiquitanas.',
        coords: '17°50′S · 60°44′O',
        credit: 'AriomPardo · CC BY-SA 4.0',
      },
      {
        image: '/assets/images/editorial/robore-rio.webp',
        alt: 'Vista aérea del río Aguas Calientes en Roboré, Santa Cruz',
        place: 'Río Aguas Calientes · Roboré',
        caption: 'Aguas termales cristalinas abrazadas por el dosel del bosque seco chiquitano.',
        coords: '18°20′S · 59°45′O',
        credit: 'Ruditaly · CC BY-SA 4.0',
      },
      {
        image: '/assets/images/cultura/chiquitano-tejido-real.webp',
        alt: 'Manos tejiendo un bakubichox tradicional de palma en Santa Cruz',
        place: 'Tejido Bakubichox',
        caption: 'Oficio vivo en fibra de palma que une arte, memoria y cuidado comunitario.',
        coords: '16°15′S · 62°02′O',
        credit: 'Eliana Peña Chore · CC BY-SA 4.0',
      },
      {
        image: '/assets/images/editorial/hero-atmosphere.webp',
        alt: 'Tajibo amarillo florecido en Santa Cruz de la Sierra',
        place: 'Floración de Tajibo',
        caption: 'Anuncio dorado de la primavera cruceña entre el bosque seco y la ciudad.',
        coords: '17°47′S · 63°10′O',
        credit: 'Alhen · CC BY-SA 4.0',
      },
    ],
  },
  ayoreo: {
    coordinates: '17°51′S · 60°44′O',
    elevation: '295 m s.n.m.',
    altitudeMeters: 295,
    climate: 'Cálido chaqueño · 27 °C',
    aroma: 'Tierra seca encendida, fibra vegetal y madera tallada',
    soundLabel: 'Brisa abierta del monte seco',
    bestSeason: 'Abr–Ago · tardes despejadas',
    paletteAccent: '#3c7f6f',
    backdropTint: 'rgba(14, 42, 38, 0.44)',
    keyMetric: {
      value: 'APCOB 2023',
      label: 'Protocolos interculturales en lengua zamuco',
    },
    chapterTitle: 'Cielo inmenso del Chaco y el Corredor Este',
    sensoryParagraph:
      'Más allá de los toborochis y del polvo fino del camino al este, el Chaco Norte enseña resiliencia. El pueblo ayoreo lee el monte seco como un libro abierto: cada espina, cada fibra y cada raíz tiene estación, nombre y cuidado propio en lengua zamuco.',
    cultureImage: '/assets/images/cultura/ayoreo-artesania-real.webp',
    cultureAlt: 'Artesanías reales de madera tallada del pueblo Ayoreo en Santa Cruz',
    cultureLabel: 'Pueblo Ayoreo · Lengua Zamuco · CC BY 4.0',
    cultureQuote:
      '«El monte seco parece quieto al mediodía, pero para quien lo conoce está lleno de agua oculta, medicina y memoria.»',
    revealLens: {
      beforeImage: '/assets/images/editorial/robore-rio.webp',
      beforeAlt: 'Corredor verde del este cruceño desde el aire',
      beforeLabel: 'Corredor Este',
      afterImage: '/assets/images/flora/isiga.webp',
      afterAlt: 'Frutos y rama real de isiga en el oriente cruceño',
      afterLabel: 'Resina · Isiga',
      caption: 'Desliza la lente del paisaje del este a la resina aromática de la isiga.',
      botanicalNote: 'Protium heptaphyllum · resina tradicional de vaporización y alivio',
    },
    postcards: [
      {
        image: '/assets/images/cultura/ayoreo-artesania-real.webp',
        alt: 'Tallas tradicionales de madera ayorea',
        place: 'Tallado y Fibras Ayoreas',
        caption: 'Expresión cultural del monte seco elaborada por manos maestras del pueblo Ayoreo.',
        coords: '17°48′S · 62°43′O',
        credit: 'Julitatwa · CC BY 4.0',
      },
      {
        image: '/assets/images/editorial/robore-rio.webp',
        alt: 'Río en el corredor este de Santa Cruz',
        place: 'Corredor Este · Chiquitos',
        caption: 'Ruta natural hacia San José, Roboré y las tierras bajas del Pantanal.',
        coords: '18°20′S · 59°45′O',
        credit: 'Ruditaly · CC BY-SA 4.0',
      },
      {
        image: '/assets/images/flora/isiga.webp',
        alt: 'Rama y frutos reales de isiga (Protium heptaphyllum)',
        place: 'Isiga · Resina nativa',
        caption: 'Resina aromática emblemática de las tierras bajas y transición chaco-chiquitana.',
        coords: '18°05′S · 59°55′O',
        credit: 'João Medeiros · CC BY 2.0',
      },
    ],
  },
  guarani: {
    coordinates: '19°47′S · 63°12′O',
    elevation: '810–1.950 m s.n.m.',
    altitudeMeters: 1380,
    climate: 'Templado de serranía · 21 °C',
    aroma: 'Matico fresco, niebla de quebrada y hierba de monte alto',
    soundLabel: 'Aire de serranía y quebrada',
    bestSeason: 'May–Oct · mañanas claras',
    paletteAccent: '#6d8f52',
    backdropTint: 'rgba(14, 44, 24, 0.42)',
    keyMetric: {
      value: 'Art. 4 · Ley 459',
      label: 'Reconocimiento oficial a los Ipaye y Teko Kavi',
    },
    chapterTitle: 'Donde la quebrada se vuelve equilibrio',
    sensoryParagraph:
      'Al subir hacia Cordillera y los Valles Cruceños el aire se vuelve fresco y nítido. Entre neblina de quebrada, arenisca y cañones suaves vive el principio guaraní del Teko Kavi — la vida buena — donde curar nunca separa el cuerpo de la comunidad ni del territorio.',
    cultureImage: '/assets/images/cultura/chiquitano-tejido-real.webp',
    cultureAlt: 'Manos trabajando fibras tradicionales en comunidades cruceñas',
    cultureLabel: 'Oficio vivo · Fibras y saberes de Santa Cruz · CC BY-SA 4.0',
    cultureQuote:
      '«La salud es armonía entre el cuerpo, la palabra, la comunidad y la tierra que nos sostiene.»',
    revealLens: {
      beforeImage: '/assets/images/editorial/herbario-canvas.webp',
      beforeAlt: 'Bosque de transición y serranía en el departamento de Santa Cruz',
      beforeLabel: 'Serranía y quebrada',
      afterImage: '/assets/images/flora/matico-manzanilla-eucalipto.webp',
      afterAlt: 'Hojas reales de matico (Piper aduncum)',
      afterLabel: 'Medicina viva · Matico',
      caption: 'Desliza la lente de la quebrada templada a la hoja aromática del matico.',
      botanicalNote: 'Piper aduncum · esencia tradicional de valles y serranías cruceñas',
    },
    postcards: [
      {
        image: '/assets/images/editorial/herbario-canvas.webp',
        alt: 'Bosque de transición y serranía en el departamento de Santa Cruz',
        place: 'Serranías y Quebradas',
        caption: 'Bosques de transición entre los valles mesotérmicos y el Chaco cruceño.',
        coords: '18°29′S · 64°06′O',
        credit: 'Sam Beebe · CC BY 2.0',
      },
      {
        image: '/assets/images/flora/matico-manzanilla-eucalipto.webp',
        alt: 'Hojas reales de matico (Piper aduncum)',
        place: 'Matico de Quebrada',
        caption: 'Planta aromática esencial en las preparaciones tradicionales de los valles.',
        coords: '18°11′S · 63°52′O',
        credit: 'Krzysztof Ziarnek, Kenraiz · CC BY-SA 4.0',
      },
      {
        image: '/assets/images/flora/una-de-gato.webp',
        alt: 'Ejemplar real de uña de gato (Uncaria tomentosa)',
        place: 'Flora de Altura y Monte',
        caption: 'Especie documentada con respaldo científico y guía responsable de uso.',
        coords: '19°10′S · 63°30′O',
        credit: 'Kristi Denby / Centro Takiwasi · CC BY-SA 4.0',
      },
    ],
  },
};
