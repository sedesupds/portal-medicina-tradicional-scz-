export type PdfFieldType = 'text' | 'multiline' | 'checkbox' | 'signature' | 'photo';

/**
 * Coordenadas normalizadas en puntos PDF desde la esquina SUPERIOR IZQUIERDA (x, y).
 * Así el canvas HTML y la exportación en pdf-lib comparten exactamente el mismo origen lógico.
 */
export interface PdfTemplateField {
  id: string;
  label: string;
  type: PdfFieldType;
  page: number; // 1-indexed
  x: number;
  y: number; // desde arriba de la página (en puntos PDF)
  width: number;
  height: number;
  fontSize: number;
  required?: boolean;
  source?: 'acroform' | 'detected' | 'manual';
  placeholder?: string;
}

export interface PdfTemplateRecord {
  id?: string;
  templateCode: string;
  title: string;
  description?: string;
  documentId?: string | null;
  pageWidthPts: number;
  pageHeightPts: number;
  fields: PdfTemplateField[];
}

export interface FreeAnnotation {
  id: string;
  kind: 'text' | 'check' | 'cross' | 'signature';
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  fontSize: number;
  color: string;
  dataUrl?: string; // Para firma manuscrita PNG
}

export interface OfficialFormOption {
  id: string;
  templateCode: string;
  title: string;
  subtitle: string;
  pdfUrl: string;
  fallbackUrl?: string;
  fileSize?: number;
  documentId?: string | null;
  category?: string;
}

export const LOCAL_OFFICIAL_FORMS: OfficialFormOption[] = [
  {
    id: 'local-rumetrab-matriz',
    templateCode: 'PDF-USR-72679-DF8',
    title: 'Formulario de Registro RUMETRAB (Matriz)',
    subtitle: '3 páginas · 111 campos detectables automáticamente',
    pdfUrl: '/assets/pdfs/forms/rumetrab-matriz.pdf',
    fileSize: 3640777,
    category: 'Formularios oficiales',
  },
  {
    id: 'local-experiencia',
    templateCode: 'PDF-USR-80501-BKO',
    title: 'Formulario Experiencia y Tratamiento',
    subtitle: '2 páginas · 49 campos detectables automáticamente',
    pdfUrl: '/assets/pdfs/forms/experiencia-tratamiento.pdf',
    fileSize: 222144,
    category: 'Formularios oficiales',
  },
  {
    id: 'local-informe-mensual',
    templateCode: 'PDF-USR-59525-EI1',
    title: 'Informe Mensual de Medicina Tradicional',
    subtitle: '2 páginas · Formulario tabular (modo de escritura libre disponible)',
    pdfUrl: '/assets/pdfs/forms/informe-mensual.pdf',
    fileSize: 170643,
    category: 'Formularios oficiales',
  },
];
