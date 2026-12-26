export type RequirementFamily = 'guias' | 'atencion' | 'plantas' | 'registro';

export interface OfficialRequirementDoc {
  id: string;
  code: string;
  title: string;
  shortTitle: string;
  family: RequirementFamily;
  familyLabel: string;
  category: string;
  public_url: string;
  file_size: number;
  form_template_code: string | null;
  is_editable_form: boolean;
}

export const REQUIREMENT_FAMILIES: Array<{ id: 'todas' | RequirementFamily; label: string }> = [
  { id: 'todas', label: 'Todas las especialidades' },
  { id: 'atencion', label: 'Salud y partería' },
  { id: 'guias', label: 'Guías y sabios' },
  { id: 'plantas', label: 'Plantas y naturismo' },
  { id: 'registro', label: 'Registro oficial' },
];

/**
 * Respaldo sincronizado directamente desde `public.documents` (Supabase, proyecto
 * cjwwiaaoqoworxflddbe) para que las 12 guías oficiales (03 → 14) siempre se muestren
 * de inmediato y se actualicen automáticamente vía Realtime cuando Supabase está activo.
 */
export const SUPABASE_REQUIREMENTS_SNAPSHOT: OfficialRequirementDoc[] = [
  {
    id: 'a43c8636-72df-4dd3-8f29-fd7fed37dae9',
    code: '03',
    title: "03 Registro de Amawt'a",
    shortTitle: "Amawt'a",
    family: 'guias',
    familyLabel: 'Guías y sabios',
    category: 'REQUISITOS',
    public_url:
      'https://cjwwiaaoqoworxflddbe.supabase.co/storage/v1/object/public/portal-documents/oficiales/v1/1794495048884_932uxt_03_Registro_de_Amawt_a.pdf',
    file_size: 5432178,
    form_template_code: 'PDF-USR-48884-Q2X',
    is_editable_form: false,
  },
  {
    id: 'aefb3d14-b508-40f3-b6f0-522538ebbddd',
    code: '04',
    title: '04 Registro de Guías Espirituales',
    shortTitle: 'Guías Espirituales',
    family: 'guias',
    familyLabel: 'Guías y sabios',
    category: 'REQUISITOS',
    public_url:
      'https://cjwwiaaoqoworxflddbe.supabase.co/storage/v1/object/public/portal-documents/oficiales/v1/1794494998263_e5nbml_04_Registro_de_Gui_as_Espirituales.pdf',
    file_size: 5737206,
    form_template_code: 'PDF-USR-98263-0TO',
    is_editable_form: false,
  },
  {
    id: 'a319103f-a23b-432e-8f90-7e66b3243670',
    code: '05',
    title: "05 Registro de Yatiri - Ch'amakani - Aysiri - Chaman",
    shortTitle: "Yatiri · Ch'amakani · Aysiri · Chamán",
    family: 'guias',
    familyLabel: 'Guías y sabios',
    category: 'REQUISITOS',
    public_url:
      'https://cjwwiaaoqoworxflddbe.supabase.co/storage/v1/object/public/portal-documents/oficiales/v1/1794495005234_ykevtd_05_Registro_de_Yatiri_-_Ch_amakani_-_Aysiri_-_Chaman.pdf',
    file_size: 5859173,
    form_template_code: 'PDF-USR-05234-S5K',
    is_editable_form: false,
  },
  {
    id: '41bf50b8-30e8-414f-b83c-13b903592fd5',
    code: '06',
    title: '06 Registro de Médicas y Médicos Tradicionales Ancestrales',
    shortTitle: 'Médicas y Médicos Tradicionales',
    family: 'atencion',
    familyLabel: 'Salud y partería',
    category: 'REQUISITOS',
    public_url:
      'https://cjwwiaaoqoworxflddbe.supabase.co/storage/v1/object/public/portal-documents/oficiales/v1/1794495034420_6du887_06_Registro_de_Me_dicas_y_Me_dicos_Tradicionales_Ancestrales.pdf',
    file_size: 5656645,
    form_template_code: 'PDF-USR-34420-3A9',
    is_editable_form: false,
  },
  {
    id: '136348d1-1172-4fe6-8ecc-d9b996ff2f8d',
    code: '07',
    title: '07 Registro de Milluri',
    shortTitle: 'Milluri',
    family: 'guias',
    familyLabel: 'Guías y sabios',
    category: 'REQUISITOS',
    public_url:
      'https://cjwwiaaoqoworxflddbe.supabase.co/storage/v1/object/public/portal-documents/oficiales/v1/1794495043962_qmdyx9_07_Registro_de_Milluri.pdf',
    file_size: 5398590,
    form_template_code: 'PDF-USR-43962-0U8',
    is_editable_form: false,
  },
  {
    id: '02319fa9-d278-4eb1-9081-038b2f6373f4',
    code: '08',
    title: "08 Registro de Q'apachaquera - Chiflera",
    shortTitle: "Q'apachaquera · Chiflera",
    family: 'plantas',
    familyLabel: 'Plantas y naturismo',
    category: 'REQUISITOS',
    public_url:
      'https://cjwwiaaoqoworxflddbe.supabase.co/storage/v1/object/public/portal-documents/oficiales/v1/1794495019678_1d8ywr_08_Registro_de_Q_apachaquera_-_Chiflera.pdf',
    file_size: 5604612,
    form_template_code: 'PDF-USR-19678-CV0',
    is_editable_form: false,
  },
  {
    id: 'd6c14a6f-9818-494d-9960-0d67bea5c955',
    code: '09',
    title: '09 Registro de Qulliri - Jampiri - Ipaye - Qhakori - Qhakojhuna - Mulliri - Curanderos',
    shortTitle: 'Qulliri · Jampiri · Ipaye · Curanderos',
    family: 'atencion',
    familyLabel: 'Salud y partería',
    category: 'REQUISITOS',
    public_url:
      'https://cjwwiaaoqoworxflddbe.supabase.co/storage/v1/object/public/portal-documents/oficiales/v1/1794495039367_loid6i_09_Registro_de_Qulliri_-_Jampiri_-_Ipaye_-_Qhakori_-_Qhakojhuna_-_Mulliri_-_Curanderos.pdf',
    file_size: 5955879,
    form_template_code: 'PDF-USR-39367-54X',
    is_editable_form: false,
  },
  {
    id: '198afe33-29e7-4bdd-8393-68a5c9227a09',
    code: '10',
    title: '10 Registro de Partera o Partero Tradicional',
    shortTitle: 'Partera o Partero Tradicional',
    family: 'atencion',
    familyLabel: 'Salud y partería',
    category: 'REQUISITOS',
    public_url:
      'https://cjwwiaaoqoworxflddbe.supabase.co/storage/v1/object/public/portal-documents/oficiales/v1/1794495029207_boze25_10_Registro_de_Partera_o_Partero_Tradicional.pdf',
    file_size: 6038030,
    form_template_code: 'PDF-USR-29207-L2L',
    is_editable_form: false,
  },
  {
    id: 'c13a65b1-5ec3-48d5-8efd-44adf476fbef',
    code: '11',
    title: '11 Registro de Hierbera/o - Herbolaria/o y Matera/o',
    shortTitle: 'Hierbera/o · Herbolaria/o · Matera/o',
    family: 'plantas',
    familyLabel: 'Plantas y naturismo',
    category: 'REQUISITOS',
    public_url:
      'https://cjwwiaaoqoworxflddbe.supabase.co/storage/v1/object/public/portal-documents/oficiales/v1/1794495053497_5ouu05_11_Registro_de_Hierbera-o__Herbolaria-o_y_Matera-o.pdf',
    file_size: 5754439,
    form_template_code: 'PDF-USR-53497-K5A',
    is_editable_form: false,
  },
  {
    id: 'bec84339-28af-442a-b2f9-630eb80fa7da',
    code: '12',
    title: '12 Registro de Naturista',
    shortTitle: 'Naturista',
    family: 'plantas',
    familyLabel: 'Plantas y naturismo',
    category: 'REQUISITOS',
    public_url:
      'https://cjwwiaaoqoworxflddbe.supabase.co/storage/v1/object/public/portal-documents/oficiales/v1/1794495024597_tj8f7f_12_Registro_de_Naturista.pdf',
    file_size: 5096810,
    form_template_code: 'PDF-USR-24597-YMR',
    is_editable_form: false,
  },
  {
    id: '82cb428f-d1f7-4b4e-9f4f-3b1beac56097',
    code: '13',
    title: '13 RUMETRAB',
    shortTitle: 'Guía General RUMETRAB',
    family: 'registro',
    familyLabel: 'Registro oficial',
    category: 'REQUISITOS',
    public_url:
      'https://cjwwiaaoqoworxflddbe.supabase.co/storage/v1/object/public/portal-documents/oficiales/v1/1794495011290_bd6sps_13_RUMETRAB.pdf',
    file_size: 5192625,
    form_template_code: 'PDF-USR-11290-SM7',
    is_editable_form: false,
  },
  {
    id: '15becf66-b9bf-4064-9ec7-59f892a7b43d',
    code: '14',
    title: '14 Registro en el Libro del SEDES',
    shortTitle: 'Registro en el Libro del SEDES',
    family: 'registro',
    familyLabel: 'Registro oficial',
    category: 'REQUISITOS',
    public_url:
      'https://cjwwiaaoqoworxflddbe.supabase.co/storage/v1/object/public/portal-documents/oficiales/v1/1794494974380_dru8si_14_Registro_en_el_Libro_del_SEDES.pdf',
    file_size: 4629147,
    form_template_code: null,
    is_editable_form: false,
  },
];

export function classifyRequirementFamily(title: string): {
  family: RequirementFamily;
  familyLabel: string;
} {
  const t = title.toLowerCase();
  if (t.includes('partera') || t.includes('médic') || t.includes('medic') || t.includes('qulliri') || t.includes('ipaye')) {
    return { family: 'atencion', familyLabel: 'Salud y partería' };
  }
  if (t.includes('hierb') || t.includes('natur') || t.includes('chiflera')) {
    return { family: 'plantas', familyLabel: 'Plantas y naturismo' };
  }
  if (t.includes('rumetrab') || t.includes('libro')) {
    return { family: 'registro', familyLabel: 'Registro oficial' };
  }
  return { family: 'guias', familyLabel: 'Guías y sabios' };
}

export function extractReqCode(title: string, fallbackIdx: number): string {
  const m = title.match(/^(\d{2})\b/);
  return m ? m[1] : String(fallbackIdx + 3).padStart(2, '0');
}

export function cleanReqTitle(title: string): string {
  return title.replace(/^\d{2}\s+Registro\s+de\s+/i, '').replace(/^\d{2}\s+/, '').trim();
}
