import type { AtlasRegionId } from './atlas';

export interface ProvinceInfo {
  name: string;
  regionId: AtlasRegionId;
  capital: string;
  municipalities: string[];
  ecosystem: string;
  peoples: string;
  networkId: string;
  networkLabel: string;
}

/**
 * Directorio de las 15 provincias reales del Departamento de Santa Cruz
 * con capital, municipios principales y vinculación directa a su red de salud.
 */
export const PROVINCE_DIRECTORY: Record<string, ProvinceInfo> = {
  'Andrés Ibáñez': {
    name: 'Andrés Ibáñez',
    regionId: 'ayoreo',
    capital: 'Santa Cruz de la Sierra',
    municipalities: ['Santa Cruz de la Sierra', 'Cotoca', 'La Guardia', 'El Torno', 'Porongo'],
    ecosystem: 'Llanura metropolitana, río Piraí y pie de monte amboriano',
    peoples: 'Guaraní · Chiquitano · Ayoreo · Población intercultural urbana',
    networkId: 'cent-1',
    networkLabel: 'Sede SEDES y 4 redes urbanas (65 centros)',
  },
  Warnes: {
    name: 'Warnes',
    regionId: 'ayoreo',
    capital: 'Warnes',
    municipalities: ['Warnes', 'Okinawa Uno'],
    ecosystem: 'Llanura aluvial del Norte Integrado',
    peoples: 'Intercultural · Descendientes cruceños y migrantes',
    networkId: 'cent-red-norte-valles',
    networkLabel: 'Red Norte Integrado',
  },
  'Obispo Santistevan': {
    name: 'Obispo Santistevan',
    regionId: 'guarayos',
    capital: 'Montero',
    municipalities: ['Montero', 'General Saavedra', 'Mineros', 'Fernández Alonso', 'San Pedro'],
    ecosystem: 'Llanura agrícola y sabanas húmedas',
    peoples: 'Intercultural · Guarayo · Chiquitano',
    networkId: 'cent-red-norte-valles',
    networkLabel: 'Red Norte Integrado (Montero)',
  },
  Sara: {
    name: 'Sara',
    regionId: 'guarayos',
    capital: 'Portachuelo',
    municipalities: ['Portachuelo', 'Santa Rosa del Sara', 'Colpa Bélgica'],
    ecosystem: 'Sabanas y bosques de transición',
    peoples: 'Intercultural · Saberes criollos y amazónicos',
    networkId: 'cent-red-norte-valles',
    networkLabel: 'Red Norte Integrado',
  },
  Ichilo: {
    name: 'Ichilo',
    regionId: 'guarayos',
    capital: 'Buena Vista',
    municipalities: ['Buena Vista', 'San Carlos', 'Yapacaní', 'San Juan de Yapacaní'],
    ecosystem: 'Pie de monte amazónico y Parque Nacional Amboró',
    peoples: 'Intercultural · Yuracaré-Mojeño · Comunidades del Amboró',
    networkId: 'cent-red-norte-valles',
    networkLabel: 'Red Norte Integrado',
  },
  Guarayos: {
    name: 'Guarayos',
    regionId: 'guarayos',
    capital: 'Ascensión de Guarayos',
    municipalities: ['Ascensión de Guarayos', 'Urubichá', 'El Puente'],
    ecosystem: 'Amazonía sur, palmerales de cusi y ríos húmedos',
    peoples: 'Pueblo Guarayo (Guarayu)',
    networkId: 'cent-red-guarayos',
    networkLabel: 'Red de Salud Guarayos',
  },
  'Ñuflo de Chávez': {
    name: 'Ñuflo de Chávez',
    regionId: 'chiquitania',
    capital: 'Concepción',
    municipalities: [
      'Concepción',
      'San Javier',
      'San Ramón',
      'San Julián',
      'San Antonio de Lomerío',
      'Cuatro Cañadas',
    ],
    ecosystem: 'Bosque Seco Chiquitano y serranías de Lomerío',
    peoples: 'Nación Chiquitana (Monkoxi · Bésiro)',
    networkId: 'cent-red-chiquitania',
    networkLabel: 'Red de Salud Ñuflo de Chávez / Chiquitania',
  },
  Velasco: {
    name: 'Velasco',
    regionId: 'chiquitania',
    capital: 'San Ignacio de Velasco',
    municipalities: ['San Ignacio de Velasco', 'San Miguel de Velasco', 'San Rafael'],
    ecosystem: 'Bosque Seco Chiquitano, Cerrado y P.N. Noel Kempff Mercado',
    peoples: 'Nación Chiquitana (Bésiro)',
    networkId: 'cent-red-chiquitania',
    networkLabel: 'Red de Salud Velasco / Chiquitania',
  },
  'Ángel Sandoval': {
    name: 'Ángel Sandoval',
    regionId: 'chiquitania',
    capital: 'San Matías',
    municipalities: ['San Matías'],
    ecosystem: 'Pantanal boliviano, lagunas y sabanas inundables',
    peoples: 'Chiquitano · Comunidades del Pantanal',
    networkId: 'cent-red-chiquitania',
    networkLabel: 'Red Chiquitania / Pantanal',
  },
  Chiquitos: {
    name: 'Chiquitos',
    regionId: 'ayoreo',
    capital: 'San José de Chiquitos',
    municipalities: ['San José de Chiquitos', 'Pailón', 'Roboré'],
    ecosystem: 'Serranías de arenisca, aguas termales y corredor bioceánico',
    peoples: 'Chiquitano · Ayoreo',
    networkId: 'cent-red-chiquitania',
    networkLabel: 'Red de Salud Chiquitos',
  },
  'Germán Busch': {
    name: 'Germán Busch',
    regionId: 'ayoreo',
    capital: 'Puerto Suárez',
    municipalities: ['Puerto Suárez', 'Puerto Quijarro', 'Carmen Rivero Tórrez'],
    ecosystem: 'Pantanal Sur, Otuquis y frontera fluvial',
    peoples: 'Ayoreo · Chiquitano · Comunidades fronterizas',
    networkId: 'cent-red-chiquitania',
    networkLabel: 'Corredor Este / Pantanal',
  },
  Cordillera: {
    name: 'Cordillera',
    regionId: 'guarani',
    capital: 'Lagunillas',
    municipalities: ['Camiri', 'Charagua Iyambae', 'Cabezas', 'Gutiérrez', 'Lagunillas', 'Cuevo', 'Boyuibe'],
    ecosystem: 'Chaco boliviano, P.N. Kaa-Iya y serranía del Aguaragüe',
    peoples: 'Nación Guaraní · Ayoreo',
    networkId: 'cent-red-cordillera',
    networkLabel: 'Red de Salud Cordillera (Camiri)',
  },
  Florida: {
    name: 'Florida',
    regionId: 'guarani',
    capital: 'Samaipata',
    municipalities: ['Samaipata', 'Mairana', 'Pampa Grande', 'Quirusillas'],
    ecosystem: 'Valles mesotérmicos cruceños y bosque nublado',
    peoples: 'Comunidades vallegrandinas e interculturales',
    networkId: 'cent-red-norte-valles',
    networkLabel: 'Red Valles Cruceños',
  },
  Vallegrande: {
    name: 'Vallegrande',
    regionId: 'guarani',
    capital: 'Vallegrande',
    municipalities: ['Vallegrande', 'Trigal', 'Moro Moro', 'Postrervalle', 'Pucará'],
    ecosystem: 'Valles altos y serranías subandinas',
    peoples: 'Comunidades de los valles cruceños',
    networkId: 'cent-red-norte-valles',
    networkLabel: 'Red Valles Cruceños (Vallegrande)',
  },
  'Manuel María Caballero': {
    name: 'Manuel María Caballero',
    regionId: 'guarani',
    capital: 'Comarapa',
    municipalities: ['Comarapa', 'Saipina'],
    ecosystem: 'Valles secos y bosque de pinos/helechos',
    peoples: 'Comunidades de valles cruceños e interculturales',
    networkId: 'cent-red-norte-valles',
    networkLabel: 'Red Valles Cruceños',
  },
};

export const PROVINCE_LIST: ProvinceInfo[] = Object.values(PROVINCE_DIRECTORY);
