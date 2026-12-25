import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import type { FreeAnnotation, PdfFieldType, PdfTemplateField } from './types';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;

let cachedFontBytes: ArrayBuffer | null = null;

async function loadLiberationSansBytes(): Promise<ArrayBuffer> {
  if (cachedFontBytes) return cachedFontBytes;
  const res = await fetch('/assets/fonts/LiberationSans-Regular.ttf');
  if (!res.ok) throw new Error('No se pudo cargar la fuente tipográfica LiberationSans.');
  cachedFontBytes = await res.arrayBuffer();
  return cachedFontBytes;
}

function humanizeFieldName(raw: string, fallbackIndex: number): string {
  const cleaned = raw
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\b(tx|chk|btn|field|fld)\b/gi, '')
    .trim();
  if (!cleaned) return `Campo ${fallbackIndex}`;
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return rgb(0, 0.22, 0.66);
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return rgb(r, g, b);
}

export async function openPdfDocument(pdfBytes: Uint8Array) {
  return pdfjsLib.getDocument({ data: pdfBytes.slice(0), verbosity: 0 }).promise;
}

export async function renderPdfPageToCanvas(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  canvas: HTMLCanvasElement,
  scale: number,
): Promise<{ widthPts: number; heightPts: number }> {
  const page = await pdfDoc.getPage(pageNumber);
  const baseVp = page.getViewport({ scale: 1 });
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const renderVp = page.getViewport({ scale: scale * dpr });
  const cssVp = page.getViewport({ scale });

  canvas.width = Math.round(renderVp.width);
  canvas.height = Math.round(renderVp.height);
  canvas.style.width = `${cssVp.width}px`;
  canvas.style.height = `${cssVp.height}px`;

  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: renderVp, canvas }).promise;
  }

  return { widthPts: baseVp.width, heightPts: baseVp.height };
}

/**
 * Lee TODOS los campos AcroForm reales usando pdf.js (resiliente incluso con PDFs
 * cuyo diccionario AcroForm hace fallar a pdf-lib, como experiencia-tratamiento.pdf).
 */
export async function extractAcroFormFields(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
): Promise<PdfTemplateField[]> {
  const fields: PdfTemplateField[] = [];
  let counter = 1;

  for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const vp = page.getViewport({ scale: 1 });
    const pageH = vp.height;
    const annots = await page.getAnnotations();

    for (const a of annots) {
      if (a.subtype !== 'Widget' || !Array.isArray(a.rect) || a.rect.length < 4) continue;
      const [x1, y1, x2, y2] = a.rect;
      const x = Math.min(x1, x2);
      const yBottom = Math.min(y1, y2);
      const width = Math.max(8, Math.abs(x2 - x1));
      const height = Math.max(8, Math.abs(y2 - y1));
      const y = pageH - (yBottom + height);

      const rawFieldLabel = String(a.alternativeText || a.fieldName || '');
      const isCheck =
        Boolean(a.checkBox || a.radioButton) || (a.fieldType === 'Btn' && width <= 30 && height <= 30);
      const isPhoto =
        !isCheck &&
        a.fieldType === 'Btn' &&
        /foto|photo|imagen|image|croquis|anexo|mapa/i.test(rawFieldLabel);
      const isSig =
        !isCheck &&
        !isPhoto &&
        (/firma|signature/i.test(rawFieldLabel) || (a.fieldType === 'Btn' && width > 55));
      const isMulti = !isCheck && !isPhoto && !isSig && (Boolean(a.multiLine) || height >= 28);

      const type: PdfFieldType = isCheck
        ? 'checkbox'
        : isPhoto
          ? 'photo'
          : isSig
            ? 'signature'
            : isMulti
              ? 'multiline'
              : 'text';

      const baseFont = isCheck ? Math.min(12, Math.max(8, height * 0.72)) : Math.min(11, Math.max(8.5, Math.min(height * 0.62, 10.5)));

      fields.push({
        id: `af-p${pageNum}-${counter}-${String(a.id || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 6)}`,
        label: humanizeFieldName(String(a.alternativeText || a.fieldName || ''), counter),
        type,
        page: pageNum,
        x: Number(x.toFixed(1)),
        y: Number(y.toFixed(1)),
        width: Number(width.toFixed(1)),
        height: Number(height.toFixed(1)),
        fontSize: Number(baseFont.toFixed(1)),
        source: 'acroform',
      });
      counter++;
    }
  }

  return fields;
}

/**
 * Autodetección inteligente para PDFs planos (sin AcroForm), como Informe Mensual:
 * detecta guiones bajos (____), líneas punteadas (....), casillas [ ] / ☐ y líneas horizontales
 * vectoriales para sugerir campos listos para ajustar visualmente en /admin.
 */
export async function autoDetectFlatPdfFields(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
): Promise<PdfTemplateField[]> {
  const fields: PdfTemplateField[] = [];
  let counter = 1;

  for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const vp = page.getViewport({ scale: 1 });
    const pageH = vp.height;
    const textContent = await page.getTextContent();

    for (const rawItem of textContent.items) {
      if (!('str' in rawItem)) continue;
      const str = rawItem.str || '';
      if (!str.trim()) continue;
      const [, , , sy, tx, ty] = rawItem.transform;
      const h = Math.max(11, Math.abs(sy) || rawItem.height || 12);
      const w = Math.max(18, rawItem.width || str.length * h * 0.5);
      const yTop = pageH - ty - h;

      // Detectar casillas textuales: [ ], ☐, □, ( )
      if (/^(\[\s*\]|\(\s*\)|[☐□▢])$/.test(str.trim())) {
        fields.push({
          id: `det-chk-p${pageNum}-${counter}`,
          label: `Casilla ${counter}`,
          type: 'checkbox',
          page: pageNum,
          x: Number(tx.toFixed(1)),
          y: Number(yTop.toFixed(1)),
          width: 14,
          height: 14,
          fontSize: 10,
          source: 'detected',
        });
        counter++;
        continue;
      }

      // Detectar líneas de escritura: ____ o .....
      const runMatch = str.match(/_{4,}|\.{5,}/);
      if (runMatch) {
        const prefix = str.slice(0, runMatch.index || 0).replace(/[:\s]+$/, '').trim();
        const fracStart = (runMatch.index || 0) / Math.max(1, str.length);
        const fracLen = runMatch[0].length / Math.max(1, str.length);
        const fieldX = tx + w * fracStart;
        const fieldW = Math.max(48, w * fracLen);
        fields.push({
          id: `det-tx-p${pageNum}-${counter}`,
          label: prefix ? humanizeFieldName(prefix, counter) : `Línea de texto ${counter}`,
          type: 'text',
          page: pageNum,
          x: Number(fieldX.toFixed(1)),
          y: Number((yTop - 1).toFixed(1)),
          width: Number(fieldW.toFixed(1)),
          height: Number(Math.max(14, h + 3).toFixed(1)),
          fontSize: 9.5,
          source: 'detected',
        });
        counter++;
      }
    }
  }

  return fields;
}

function wrapTextToWidth(
  text: string,
  maxWidth: number,
  font: { widthOfTextAtSize: (t: string, s: number) => number },
  fontSize: number,
): string[] {
  const safeMax = Math.max(18, maxWidth);
  const paragraphs = String(text || '').replace(/\r\n/g, '\n').split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) {
      lines.push('');
      continue;
    }
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= safeMax || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

/**
 * Dibuja un visto bueno (✓) o una equis (X) vectorial perfecta en pdf-lib,
 * sin depender de que la fuente TTF contenga símbolos especiales.
 */
function drawVectorMark(
  page: ReturnType<PDFDocument['getPage']>,
  mark: '✓' | 'X',
  x: number,
  yBottom: number,
  width: number,
  height: number,
  color: ReturnType<typeof rgb>,
) {
  const size = Math.min(width, height) * 0.68;
  const cx = x + width / 2;
  const cy = yBottom + height / 2;
  const half = size / 2;
  const thickness = Math.max(1.2, size * 0.14);

  if (mark === '✓') {
    page.drawLine({
      start: { x: cx - half * 0.85, y: cy - half * 0.05 },
      end: { x: cx - half * 0.15, y: cy - half * 0.68 },
      thickness,
      color,
    });
    page.drawLine({
      start: { x: cx - half * 0.15, y: cy - half * 0.68 },
      end: { x: cx + half * 0.9, y: cy + half * 0.72 },
      thickness,
      color,
    });
  } else {
    page.drawLine({
      start: { x: cx - half * 0.75, y: cy - half * 0.75 },
      end: { x: cx + half * 0.75, y: cy + half * 0.75 },
      thickness,
      color,
    });
    page.drawLine({
      start: { x: cx - half * 0.75, y: cy + half * 0.75 },
      end: { x: cx + half * 0.75, y: cy - half * 0.75 },
      thickness,
      color,
    });
  }
}

export async function exportFilledPdf(params: {
  originalBytes: Uint8Array;
  fields: PdfTemplateField[];
  values: Record<string, string>;
  freeAnnotations: FreeAnnotation[];
  inkHex?: string;
  signatureDataUrl?: string | null;
}): Promise<Uint8Array> {
  const { originalBytes, fields, values, freeAnnotations, inkHex = '#0038A8', signatureDataUrl } = params;
  const pdfDoc = await PDFDocument.load(originalBytes.slice(0), { ignoreEncryption: true });
  pdfDoc.registerFontkit(fontkit);

  const fontBytes = await loadLiberationSansBytes();
  const font = await pdfDoc.embedFont(fontBytes, { subset: true });
  const color = hexToRgb(inkHex);
  const pages = pdfDoc.getPages();

  let sigImage: Awaited<ReturnType<PDFDocument['embedPng']>> | null = null;
  if (signatureDataUrl && signatureDataUrl.startsWith('data:image/png;base64,')) {
    try {
      const b64 = signatureDataUrl.split(',')[1];
      const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      sigImage = await pdfDoc.embedPng(bin);
    } catch {
      sigImage = null;
    }
  }

  // 1. Estampar campos de plantilla / AcroForm con precisión exacta
  for (const field of fields) {
    const page = pages[field.page - 1];
    if (!page) continue;
    const pageH = page.getHeight();
    const val = values[field.id] ?? '';
    const yBottom = pageH - field.y - field.height;

    if (field.type === 'signature') {
      if (sigImage) {
        page.drawImage(sigImage, {
          x: field.x + 2,
          y: yBottom + 2,
          width: Math.max(20, field.width - 4),
          height: Math.max(12, field.height - 4),
        });
      }
      continue;
    }

    if (field.type === 'photo') {
      if (val.startsWith('data:image/')) {
        try {
          const [header, b64] = val.split(',');
          const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
          const embedded = header.includes('image/png')
            ? await pdfDoc.embedPng(bin)
            : await pdfDoc.embedJpg(bin);
          const pad = 2;
          const boxW = Math.max(10, field.width - pad * 2);
          const boxH = Math.max(10, field.height - pad * 2);
          const imgRatio = embedded.width / Math.max(1, embedded.height);
          const boxRatio = boxW / Math.max(1, boxH);
          const drawW = imgRatio > boxRatio ? boxW : boxH * imgRatio;
          const drawH = imgRatio > boxRatio ? boxW / imgRatio : boxH;
          page.drawImage(embedded, {
            x: field.x + pad + (boxW - drawW) / 2,
            y: yBottom + pad + (boxH - drawH) / 2,
            width: drawW,
            height: drawH,
          });
        } catch {
          // Si la imagen no se pudo decodificar, omitir sin romper la exportación del resto del PDF
        }
      }
      continue;
    }

    if (!val.trim()) continue;

    if (field.type === 'checkbox') {
      drawVectorMark(page, val === 'X' ? 'X' : '✓', field.x, yBottom, field.width, field.height, color);
      continue;
    }

    const fontSize = Math.max(6.5, field.fontSize || 9.5);
    const padX = 2.5;
    if (field.type === 'multiline') {
      const wrapped = wrapTextToWidth(val, field.width - padX * 2, font, fontSize);
      const lineH = fontSize * 1.24;
      let cursorY = pageH - field.y - fontSize - 2;
      for (const line of wrapped) {
        if (cursorY < yBottom - 1) break;
        page.drawText(line, { x: field.x + padX, y: cursorY, size: fontSize, font, color });
        cursorY -= lineH;
      }
    } else {
      const cleanLine = val.replace(/\s*\n\s*/g, ' ').trim();
      const textY = yBottom + Math.max(2, (field.height - fontSize * 0.85) / 2);
      page.drawText(cleanLine, { x: field.x + padX, y: textY, size: fontSize, font, color });
    }
  }

  // 2. Estampar anotaciones libres (texto movible, ✓, X, firmas extra)
  for (const ann of freeAnnotations) {
    const page = pages[ann.page - 1];
    if (!page) continue;
    const pageH = page.getHeight();
    const yBottom = pageH - ann.y - ann.height;
    const annColor = hexToRgb(ann.color || inkHex);

    if (ann.kind === 'check' || ann.kind === 'cross') {
      drawVectorMark(
        page,
        ann.kind === 'check' ? '✓' : 'X',
        ann.x,
        yBottom,
        ann.width,
        ann.height,
        annColor,
      );
    } else if (ann.kind === 'signature' && ann.dataUrl?.startsWith('data:image/png;base64,')) {
      const b64 = ann.dataUrl.split(',')[1];
      const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const img = await pdfDoc.embedPng(bin);
      page.drawImage(img, {
        x: ann.x,
        y: yBottom,
        width: ann.width,
        height: ann.height,
      });
    } else if (ann.kind === 'text' && ann.text.trim()) {
      const fontSize = Math.max(7, ann.fontSize || 10);
      const wrapped = wrapTextToWidth(ann.text, ann.width - 4, font, fontSize);
      const lineH = fontSize * 1.24;
      let cursorY = pageH - ann.y - fontSize - 1;
      for (const line of wrapped) {
        if (cursorY < yBottom - 4) break;
        page.drawText(line, { x: ann.x + 2, y: cursorY, size: fontSize, font, color: annColor });
        cursorY -= lineH;
      }
    }
  }

  return pdfDoc.save();
}
