import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eraser,
  Eye,
  EyeOff,
  ImagePlus,
  MousePointer2,
  PenTool,
  Smartphone,
  Sparkles,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import type * as pdfjsLib from 'pdfjs-dist';
import { getSupabaseClient } from '../../lib/supabase';
import {
  autoDetectFlatPdfFields,
  exportFilledPdf,
  extractAcroFormFields,
  openPdfDocument,
  renderPdfPageToCanvas,
} from './pdfEngine';
import {
  LOCAL_OFFICIAL_FORMS,
  type FreeAnnotation,
  type OfficialFormOption,
  type PdfTemplateField,
} from './types';
import { SignaturePadDialog } from './SignaturePadDialog';

type EditorMode = 'fill' | 'free' | 'easy';
type FreeTool = 'select' | 'text' | 'check' | 'cross';

export function PdfEditorPage() {
  const [searchParams] = useSearchParams();
  const initialFormCode = searchParams.get('form');

  const [forms, setForms] = useState<OfficialFormOption[]>(LOCAL_OFFICIAL_FORMS);
  const [activeFormKey, setActiveFormKey] = useState<string>(() => {
    if (initialFormCode) {
      const hit = LOCAL_OFFICIAL_FORMS.find((f) => f.templateCode === initialFormCode);
      if (hit) return hit.templateCode;
    }
    return LOCAL_OFFICIAL_FORMS[0].templateCode;
  });

  const [customFileName, setCustomFileName] = useState<string>('');
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(1);
  const [pageNum, setPageNum] = useState(1);
  const [pageSize, setPageSize] = useState({ widthPts: 612, heightPts: 792 });
  const [zoomMode, setZoomMode] = useState<string>('fit');
  const [scale, setScale] = useState(1);

  const [fields, setFields] = useState<PdfTemplateField[]>([]);
  const [fieldSourceLabel, setFieldSourceLabel] = useState<string>('');
  const [values, setValues] = useState<Record<string, string>>({});
  const [freeAnnotations, setFreeAnnotations] = useState<FreeAnnotation[]>([]);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [inkHex, setInkHex] = useState<string>('#0038A8');
  const [showGuides, setShowGuides] = useState(true);
  const [mode, setMode] = useState<EditorMode>('fill');
  const [freeTool, setFreeTool] = useState<FreeTool>('text');
  const [sigOpen, setSigOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageWrapRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((curr) => (curr === msg ? '' : curr)), 3200);
  };

  // Cargar lista de formularios oficiales desde Supabase (respaldo local instantáneo)
  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    let active = true;
    supabase
      .from('documents')
      .select('id,title,form_template_code,public_url,file_size,category,status,is_editable_form')
      .eq('status', 'published')
      .eq('is_editable_form', true)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!active || error || !data?.length) return;
        const officialDocs = data.filter(
          (d) =>
            d.category === 'Formularios oficiales' &&
            d.form_template_code &&
            d.public_url,
        );
        if (!officialDocs.length) return;
        const mapped: OfficialFormOption[] = officialDocs.map((d) => {
          const localMatch = LOCAL_OFFICIAL_FORMS.find((l) => l.templateCode === d.form_template_code);
          return {
            id: d.id,
            templateCode: d.form_template_code!,
            title: d.title,
            subtitle: localMatch?.subtitle || 'Formulario oficial publicado',
            pdfUrl: localMatch?.pdfUrl || d.public_url!,
            fallbackUrl: d.public_url!,
            fileSize: Number(d.file_size || 0),
            documentId: d.id,
            category: d.category,
          };
        });
        // Mantener los 3 formularios locales si alguno faltase en Supabase
        const seen = new Set(mapped.map((m) => m.templateCode));
        for (const loc of LOCAL_OFFICIAL_FORMS) {
          if (!seen.has(loc.templateCode)) mapped.push(loc);
        }
        setForms(mapped);
      });
    return () => {
      active = false;
    };
  }, []);

  // Restaurar borrador guardado (solo valores livianos, nunca PDFs binarios)
  const draftKey = customFileName
    ? `sedes_pdf_draft_custom_${customFileName}`
    : `sedes_pdf_draft_${activeFormKey}`;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { values?: Record<string, string>; free?: FreeAnnotation[] };
        setValues(parsed.values ?? {});
        setFreeAnnotations(parsed.free ?? []);
      } else {
        setValues({});
        setFreeAnnotations([]);
      }
    } catch {
      setValues({});
      setFreeAnnotations([]);
    }
  }, [draftKey]);

  // Autoguardado con debounce de 500ms (solo texto, sin fotos pesadas)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const textOnly: Record<string, string> = {};
        for (const [k, v] of Object.entries(values)) {
          if (!v.startsWith('data:image/')) textOnly[k] = v;
        }
        const safeFree = freeAnnotations.filter((a) => a.kind !== 'signature');
        localStorage.setItem(draftKey, JSON.stringify({ values: textOnly, free: safeFree }));
      } catch {
        // Ignorar si almacenamiento está restringido
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [draftKey, values, freeAnnotations]);

  // Cargar PDF activo + buscar plantilla en Supabase → AcroForm real → autodetección plana
  useEffect(() => {
    if (customFileName) return;
    const option = forms.find((f) => f.templateCode === activeFormKey) ?? forms[0];
    if (!option) return;

    let cancelled = false;
    setLoading(true);
    setErrorMsg('');

    (async () => {
      try {
        let resp = await fetch(option.pdfUrl);
        if (!resp.ok && option.fallbackUrl) {
          resp = await fetch(option.fallbackUrl);
        }
        if (!resp.ok) throw new Error('No se pudo descargar el PDF oficial.');
        const bytes = new Uint8Array(await resp.arrayBuffer());
        const doc = await openPdfDocument(bytes);
        if (cancelled) return;

        setPdfBytes(bytes);
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setPageNum(1);

        // 1. Buscar plantilla calibrada publicada en Supabase pdf_templates
        const supabase = getSupabaseClient();
        let loadedFields: PdfTemplateField[] | null = null;
        if (supabase) {
          const { data: tpl } = await supabase
            .from('pdf_templates')
            .select('fields_schema,active')
            .eq('template_code', option.templateCode)
            .eq('active', true)
            .maybeSingle();
          if (tpl && Array.isArray(tpl.fields_schema) && tpl.fields_schema.length > 0) {
            loadedFields = tpl.fields_schema as PdfTemplateField[];
            setFieldSourceLabel('Plantilla oficial calibrada');
          }
        }

        // 2. Leer campos AcroForm reales vía pdf.js (incluso en PDFs no estándar)
        if (!loadedFields) {
          const acro = await extractAcroFormFields(doc);
          if (acro.length > 0) {
            loadedFields = acro;
            setFieldSourceLabel(`${acro.length} campos detectados del PDF oficial`);
          }
        }

        // 3. Autodetección básica de líneas/casillas si el PDF es plano
        if (!loadedFields) {
          const detected = await autoDetectFlatPdfFields(doc);
          loadedFields = detected;
          setFieldSourceLabel(
            detected.length > 0
              ? `${detected.length} espacios sugeridos (puedes usar también Escribir libre)`
              : 'PDF plano sin campos interactivos: usa «Escribir libre» o calíbralo en /admin',
          );
          if (detected.length === 0) {
            setMode('free');
          }
        }

        if (!cancelled) {
          setFields(loadedFields);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Error al abrir el formulario PDF.');
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeFormKey, forms, customFileName]);

  // Calcular escala real (Ajustar al ancho del contenedor o porcentaje fijo)
  useEffect(() => {
    const computeScale = () => {
      if (zoomMode !== 'fit') {
        setScale(Number(zoomMode) || 1);
        return;
      }
      const avail = Math.max(280, (stageWrapRef.current?.clientWidth || 720) - 32);
      const next = Math.max(0.45, Math.min(1.45, avail / (pageSize.widthPts || 612)));
      setScale(Number(next.toFixed(3)));
    };
    computeScale();
    const obs = new ResizeObserver(computeScale);
    if (stageWrapRef.current) obs.observe(stageWrapRef.current);
    return () => obs.disconnect();
  }, [zoomMode, pageSize.widthPts]);

  // Renderizar página activa en el canvas (incluye `loading` para pintar apenas se monta <canvas>)
  useEffect(() => {
    if (loading || !pdfDoc || !canvasRef.current || mode === 'easy') return;
    let cancelled = false;
    renderPdfPageToCanvas(pdfDoc, pageNum, canvasRef.current, scale).then((size) => {
      if (!cancelled) setPageSize(size);
    });
    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pageNum, scale, mode, loading]);

  const pickPhotoForField = (fieldId: string) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg,image/webp';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const objUrl = URL.createObjectURL(file);
        const img = new Image();
        await new Promise<void>((res, rej) => {
          img.onload = () => res();
          img.onerror = () => rej(new Error('No se pudo leer la imagen.'));
          img.src = objUrl;
        });
        const maxSide = 900;
        const ratio = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * ratio));
        canvas.height = Math.max(1, Math.round(img.height * ratio));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        }
        URL.revokeObjectURL(objUrl);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
        setValues((prev) => ({ ...prev, [fieldId]: dataUrl }));
        showToast('Imagen añadida al espacio del formulario.');
      } catch {
        setErrorMsg('No se pudo cargar la imagen. Usa un archivo JPG o PNG válido.');
      }
    };
    input.click();
  };

  const pageFields = useMemo(
    () => fields.filter((f) => f.page === pageNum),
    [fields, pageNum],
  );
  const pageAnnotations = useMemo(
    () => freeAnnotations.filter((a) => a.page === pageNum),
    [freeAnnotations, pageNum],
  );

  const handleUploadCustomPdf = async (file: File | undefined) => {
    if (!file) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const doc = await openPdfDocument(bytes);
      const acro = await extractAcroFormFields(doc);
      const detected = acro.length ? acro : await autoDetectFlatPdfFields(doc);
      setCustomFileName(file.name);
      setPdfBytes(bytes);
      setPdfDoc(doc);
      setNumPages(doc.numPages);
      setPageNum(1);
      setFields(detected);
      setFieldSourceLabel(
        acro.length
          ? `${acro.length} campos detectados en tu PDF`
          : detected.length
            ? `${detected.length} espacios sugeridos en tu PDF`
            : 'PDF propio listo para modo «Escribir libre»',
      );
      setMode(detected.length ? 'fill' : 'free');
      showToast(`PDF «${file.name}» cargado en tu navegador.`);
    } catch {
      setErrorMsg('No se pudo leer este archivo. Asegúrate de elegir un PDF válido.');
    } finally {
      setLoading(false);
    }
  };

  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (mode !== 'free' || freeTool === 'select') return;
    if (e.target !== e.currentTarget) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPts = (e.clientX - rect.left) / scale;
    const yPts = (e.clientY - rect.top) / scale;

    if (freeTool === 'check' || freeTool === 'cross') {
      const ann: FreeAnnotation = {
        id: `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind: freeTool,
        page: pageNum,
        x: Math.max(4, xPts - 9),
        y: Math.max(4, yPts - 9),
        width: 18,
        height: 18,
        text: '',
        fontSize: 12,
        color: inkHex,
      };
      setFreeAnnotations((prev) => [...prev, ann]);
    } else {
      const ann: FreeAnnotation = {
        id: `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind: 'text',
        page: pageNum,
        x: Math.max(6, Math.min(pageSize.widthPts - 140, xPts - 8)),
        y: Math.max(6, yPts - 9),
        width: 165,
        height: 28,
        text: '',
        fontSize: 10,
        color: inkHex,
      };
      setFreeAnnotations((prev) => [...prev, ann]);
    }
  };

  const startDrag = (e: React.PointerEvent, ann: FreeAnnotation) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      id: ann.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: ann.x,
      origY: ann.y,
    };
  };

  const moveDrag = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = (e.clientX - d.startClientX) / scale;
    const dy = (e.clientY - d.startClientY) / scale;
    setFreeAnnotations((prev) =>
      prev.map((a) =>
        a.id === d.id
          ? {
              ...a,
              x: Math.max(0, Math.min(pageSize.widthPts - a.width, d.origX + dx)),
              y: Math.max(0, Math.min(pageSize.heightPts - a.height, d.origY + dy)),
            }
          : a,
      ),
    );
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const handleApplySignature = (pngDataUrl: string) => {
    setSignatureDataUrl(pngDataUrl);
    const hasSigField = fields.some((f) => f.type === 'signature');
    if (!hasSigField) {
      setFreeAnnotations((prev) => [
        ...prev,
        {
          id: `sig-${Date.now()}`,
          kind: 'signature',
          page: pageNum,
          x: Math.max(20, pageSize.widthPts / 2 - 75),
          y: Math.max(40, pageSize.heightPts - 140),
          width: 150,
          height: 55,
          text: '',
          fontSize: 10,
          color: inkHex,
          dataUrl: pngDataUrl,
        },
      ]);
      showToast('Firma agregada en esta página. Puedes arrastrarla donde corresponda.');
    } else {
      showToast('Firma lista. Se incrustará en el espacio oficial de firma.');
    }
  };

  const handleDownloadPdf = async () => {
    if (!pdfBytes) return;
    setExporting(true);
    try {
      const outBytes = await exportFilledPdf({
        originalBytes: pdfBytes,
        fields,
        values,
        freeAnnotations,
        inkHex,
        signatureDataUrl,
      });
      const blob = new Blob([outBytes.slice()], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const baseName = customFileName
        ? customFileName.replace(/\.pdf$/i, '')
        : activeFormKey.toLowerCase();
      a.download = `${baseName}-llenado.pdf`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast('PDF generado con fuente idéntica y descargado correctamente.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo exportar el PDF. Inténtalo nuevamente.',
      );
    } finally {
      setExporting(false);
    }
  };

  const toggleCheckboxVal = (fieldId: string) => {
    setValues((prev) => {
      const curr = prev[fieldId] ?? '';
      const next = curr === '' ? '✓' : curr === '✓' ? 'X' : '';
      return { ...prev, [fieldId]: next };
    });
  };

  const resetDraft = () => {
    setValues({});
    setFreeAnnotations([]);
    setSignatureDataUrl(null);
    try {
      localStorage.removeItem(draftKey);
    } catch {
      // Sin almacenamiento
    }
    showToast('Borrador limpiado.');
  };

  const activeFormTitle =
    customFileName || forms.find((f) => f.templateCode === activeFormKey)?.title || 'Formulario';

  const filledCount = Object.values(values).filter((v) => v.trim().length > 0).length + freeAnnotations.length;

  return (
    <div className="pdf-page">
      <section className="page-intro">
        <div className="container page-intro-inner">
          <span className="eyebrow">
            <Sparkles size={13} aria-hidden="true" style={{ display: 'inline', marginRight: 5 }} />
            Editor PDF Oficial · 100 % en tu navegador
          </span>
          <h1 className="page-title">Llena formularios PDF con <em>precisión</em></h1>
          <p className="section-lead">
            Escribe directamente sobre los espacios reales del formulario, usa el{' '}
            <strong>Llenado fácil</strong> en celular o anota cualquier PDF propio. Tus datos no se
            envían a servidores externos.
          </p>
        </div>
      </section>

      <div className="container pdf-workspace">
        {/* Selección de formulario + subir PDF propio */}
        <div className="pdf-selector-bar">
          <div className="pdf-form-pills" role="group" aria-label="Formularios oficiales disponibles">
            {forms.map((form) => {
              const active = !customFileName && activeFormKey === form.templateCode;
              return (
                <button
                  key={form.templateCode}
                  type="button"
                  className={`pdf-form-pill${active ? ' is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => {
                    setCustomFileName('');
                    setActiveFormKey(form.templateCode);
                  }}
                >
                  <strong>{form.title}</strong>
                  <span>{form.subtitle}</span>
                </button>
              );
            })}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            className="sr-only"
            onChange={(e) => handleUploadCustomPdf(e.target.files?.[0])}
          />
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={16} aria-hidden="true" />
            <span>Abrir otro PDF</span>
          </button>
        </div>

        {/* Selector claro de los 3 modos */}
        <div className="pdf-modes-bar" role="tablist" aria-label="Modo de edición">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'fill'}
            className={`pdf-mode-tab${mode === 'fill' ? ' is-active' : ''}`}
            onClick={() => setMode('fill')}
          >
            <Type size={16} aria-hidden="true" />
            <span>Llenar formulario ({fields.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'free'}
            className={`pdf-mode-tab${mode === 'free' ? ' is-active' : ''}`}
            onClick={() => setMode('free')}
          >
            <MousePointer2 size={16} aria-hidden="true" />
            <span>Escribir libre</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'easy'}
            className={`pdf-mode-tab${mode === 'easy' ? ' is-active' : ''}`}
            onClick={() => setMode('easy')}
          >
            <Smartphone size={16} aria-hidden="true" />
            <span>Llenado fácil (celular)</span>
          </button>
        </div>

        {/* Barra de herramientas */}
        <div className="pdf-toolbar">
          <div className="pdf-toolbar-group">
            {mode !== 'easy' && (
              <>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Página anterior"
                  disabled={pageNum <= 1}
                  onClick={() => setPageNum((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={16} aria-hidden="true" />
                </button>
                <span className="pdf-page-indicator">
                  Pág. <strong>{pageNum}</strong> / {numPages}
                </span>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Página siguiente"
                  disabled={pageNum >= numPages}
                  onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
                >
                  <ChevronRight size={16} aria-hidden="true" />
                </button>

                <label htmlFor="pdf-zoom-select" className="sr-only">
                  Zoom del documento
                </label>
                <select
                  id="pdf-zoom-select"
                  className="pdf-select"
                  value={zoomMode}
                  onChange={(e) => setZoomMode(e.target.value)}
                >
                  <option value="fit">Ajustar ancho</option>
                  <option value="0.75">75 %</option>
                  <option value="1">100 %</option>
                  <option value="1.25">125 %</option>
                  <option value="1.5">150 %</option>
                </select>
              </>
            )}

            {mode === 'free' && (
              <div className="pdf-free-tools" role="group" aria-label="Herramienta de escritura libre">
                <button
                  type="button"
                  className={`pdf-tool-chip${freeTool === 'text' ? ' is-active' : ''}`}
                  onClick={() => setFreeTool('text')}
                >
                  <Type size={14} aria-hidden="true" /> Texto
                </button>
                <button
                  type="button"
                  className={`pdf-tool-chip${freeTool === 'check' ? ' is-active' : ''}`}
                  onClick={() => setFreeTool('check')}
                >
                  <Check size={14} aria-hidden="true" /> Visto (✓)
                </button>
                <button
                  type="button"
                  className={`pdf-tool-chip${freeTool === 'cross' ? ' is-active' : ''}`}
                  onClick={() => setFreeTool('cross')}
                >
                  <X size={14} aria-hidden="true" /> Marca (X)
                </button>
              </div>
            )}
          </div>

          <div className="pdf-toolbar-group">
            {mode !== 'easy' && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setShowGuides((g) => !g)}
                title="Mostrar u ocultar contornos de los campos"
              >
                {showGuides ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                <span>{showGuides ? 'Ocultar guías' : 'Ver guías'}</span>
              </button>
            )}

            <label htmlFor="pdf-ink-select" className="sr-only">
              Color de tinta
            </label>
            <select
              id="pdf-ink-select"
              className="pdf-select"
              value={inkHex}
              onChange={(e) => setInkHex(e.target.value)}
            >
              <option value="#0038A8">Tinta azul</option>
              <option value="#111827">Tinta negra</option>
            </select>

            <button type="button" className="btn btn-secondary" onClick={() => setSigOpen(true)}>
              <PenTool size={15} aria-hidden="true" />
              <span>{signatureDataUrl ? 'Cambiar firma' : 'Firmar'}</span>
            </button>

            <button
              type="button"
              className="btn btn-ghost"
              disabled={filledCount === 0 && !signatureDataUrl}
              onClick={resetDraft}
            >
              <Eraser size={15} aria-hidden="true" />
              <span>Limpiar</span>
            </button>

            <button
              type="button"
              className="btn btn-primary"
              disabled={exporting || !pdfBytes}
              onClick={handleDownloadPdf}
            >
              <Download size={16} aria-hidden="true" />
              <span>{exporting ? 'Generando…' : 'Descargar PDF lleno'}</span>
            </button>
          </div>
        </div>

        <p className="pdf-meta-line">
          <strong>{activeFormTitle}</strong> · {fieldSourceLabel || 'Cargando estructura…'} ·{' '}
          <span>{filledCount} datos ingresados (guardado automático local)</span>
        </p>

        {errorMsg && (
          <div className="status-banner" data-tone="danger" role="alert">
            <span>{errorMsg}</span>
          </div>
        )}

        {toastMsg && (
          <div className="status-banner" role="status">
            <span>{toastMsg}</span>
          </div>
        )}

        {loading ? (
          <div className="surface-card" style={{ textAlign: 'center', padding: '3rem' }}>
            <p style={{ color: 'var(--ink-secondary)' }}>Preparando páginas y espacios del PDF…</p>
          </div>
        ) : mode === 'easy' ? (
          <div className="surface-card pdf-easy-panel">
            <div style={{ display: 'grid', gap: '0.35rem', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: 'var(--text-xl)' }}>Llenado fácil guiado</h2>
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-secondary)' }}>
                Ideal desde celular: escribe tus datos en orden y al descargar se ubicarán
                exactamente sobre las casillas del PDF oficial.
              </p>
            </div>

            {fields.length === 0 ? (
              <div className="status-banner" data-tone="warning">
                <span>
                  Este formulario aún no tiene campos definidos en plantilla. Puedes rellenarlo
                  usando el modo <strong>«Escribir libre»</strong> o calibrarlo en{' '}
                  <code>/admin</code>.
                </span>
              </div>
            ) : (
              <div className="pdf-easy-grid">
                {fields.map((field) => {
                  const val = values[field.id] ?? '';
                  if (field.type === 'photo') {
                    return (
                      <div key={field.id} className="field">
                        <label>{field.label} (Pág. {field.page})</label>
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => pickPhotoForField(field.id)}
                          >
                            <ImagePlus size={15} aria-hidden="true" />
                            <span>{val.startsWith('data:image/') ? 'Cambiar foto' : 'Subir foto / imagen'}</span>
                          </button>
                          {val.startsWith('data:image/') && (
                            <button
                              type="button"
                              className="btn btn-ghost"
                              onClick={() => setValues((prev) => ({ ...prev, [field.id]: '' }))}
                            >
                              Quitar
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  }
                  if (field.type === 'signature') {
                    return (
                      <div key={field.id} className="field">
                        <label>{field.label} (Pág. {field.page})</label>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => setSigOpen(true)}
                        >
                          <PenTool size={15} aria-hidden="true" />
                          <span>{signatureDataUrl ? 'Firma lista — Cambiar' : 'Dibujar firma'}</span>
                        </button>
                      </div>
                    );
                  }
                  if (field.type === 'checkbox') {
                    return (
                      <div key={field.id} className="pdf-easy-check">
                        <span>
                          {field.label} <small>(Pág. {field.page})</small>
                        </span>
                        <div style={{ display: 'flex', gap: '0.35rem' }}>
                          {(['✓', 'X', ''] as const).map((mark) => (
                            <button
                              key={mark || 'empty'}
                              type="button"
                              className={`pdf-check-btn${val === mark ? ' is-active' : ''}`}
                              onClick={() => setValues((prev) => ({ ...prev, [field.id]: mark }))}
                            >
                              {mark || 'Vacío'}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  }
                  if (field.type === 'multiline') {
                    return (
                      <div key={field.id} className="field pdf-easy-wide">
                        <label htmlFor={`easy-${field.id}`}>
                          {field.label} <small>(Pág. {field.page})</small>
                        </label>
                        <textarea
                          id={`easy-${field.id}`}
                          className="input"
                          rows={3}
                          value={val}
                          style={{ color: inkHex, fontFamily: "'PdfInkSans', sans-serif" }}
                          onChange={(e) =>
                            setValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                          }
                        />
                      </div>
                    );
                  }
                  return (
                    <div key={field.id} className="field">
                      <label htmlFor={`easy-${field.id}`}>
                        {field.label} <small>(Pág. {field.page})</small>
                      </label>
                      <input
                        id={`easy-${field.id}`}
                        type="text"
                        className="input"
                        value={val}
                        style={{ color: inkHex, fontFamily: "'PdfInkSans', sans-serif" }}
                        onChange={(e) =>
                          setValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                        }
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div ref={stageWrapRef} className="pdf-canvas-shell">
            {mode === 'free' && (
              <p className="pdf-hint-bar">
                Haz clic en cualquier espacio en blanco de la hoja para añadir{' '}
                <strong>
                  {freeTool === 'text'
                    ? 'un cuadro de texto'
                    : freeTool === 'check'
                      ? 'un visto bueno (✓)'
                      : 'una marca (X)'}
                </strong>
                . Arrastra desde el asa para moverlo.
              </p>
            )}

            <div className="pdf-paper-wrap">
              <canvas ref={canvasRef} className="pdf-canvas" />

              <div
                className={`pdf-overlay-layer${mode === 'free' ? ' is-free-mode' : ''}`}
                style={{
                  width: `${pageSize.widthPts * scale}px`,
                  height: `${pageSize.heightPts * scale}px`,
                }}
                onClick={handleOverlayClick}
                onPointerMove={moveDrag}
                onPointerUp={endDrag}
              >
                {/* Campos oficiales / AcroForm */}
                {pageFields.map((field) => {
                  const val = values[field.id] ?? '';
                  const style: React.CSSProperties = {
                    left: `${field.x * scale}px`,
                    top: `${field.y * scale}px`,
                    width: `${field.width * scale}px`,
                    height: `${field.height * scale}px`,
                    fontSize: `${Math.max(8, (field.fontSize || 9.5) * scale)}px`,
                    color: inkHex,
                  };

                  if (field.type === 'photo') {
                    const hasPhoto = val.startsWith('data:image/');
                    const isFotoBox = /foto/i.test(field.label);
                    return (
                      <div
                        key={field.id}
                        className={`pdf-field-box is-photo${showGuides ? ' show-guide' : ''}`}
                        style={style}
                      >
                        <button
                          type="button"
                          className="pdf-photo-trigger"
                          title={
                            hasPhoto
                              ? `Clic para cambiar ${isFotoBox ? 'la foto' : 'la imagen'}`
                              : `Clic para subir ${isFotoBox ? 'una foto' : 'una imagen'}`
                          }
                          aria-label={`${field.label}: ${hasPhoto ? 'cambiar imagen' : 'subir imagen'}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            pickPhotoForField(field.id);
                          }}
                        >
                          {hasPhoto ? (
                            <img src={val} alt={field.label} />
                          ) : (
                            <span>
                              <ImagePlus size={Math.max(14, Math.min(24, field.height * scale * 0.28))} aria-hidden="true" />
                              <strong>{isFotoBox ? 'Subir foto' : 'Subir imagen'}</strong>
                            </span>
                          )}
                        </button>
                        {hasPhoto && (
                          <button
                            type="button"
                            className="pdf-photo-remove"
                            aria-label={`Quitar ${field.label}`}
                            title="Quitar imagen"
                            onClick={(e) => {
                              e.stopPropagation();
                              setValues((prev) => ({ ...prev, [field.id]: '' }));
                            }}
                          >
                            <Trash2 size={11} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    );
                  }

                  if (field.type === 'signature') {
                    return (
                      <button
                        key={field.id}
                        type="button"
                        className={`pdf-field-box is-signature${showGuides ? ' show-guide' : ''}`}
                        style={style}
                        title="Haz clic para dibujar o cambiar tu firma"
                        onClick={() => setSigOpen(true)}
                      >
                        {signatureDataUrl ? (
                          <img src={signatureDataUrl} alt="Firma manuscrita" />
                        ) : (
                          <span>Firma aquí</span>
                        )}
                      </button>
                    );
                  }

                  if (field.type === 'checkbox') {
                    return (
                      <button
                        key={field.id}
                        type="button"
                        aria-label={`${field.label}: ${val || 'vacío'}`}
                        title="Clic para alternar: ✓ → X → vacío"
                        className={`pdf-field-box is-checkbox${showGuides ? ' show-guide' : ''}`}
                        style={style}
                        onClick={() => toggleCheckboxVal(field.id)}
                      >
                        {val}
                      </button>
                    );
                  }

                  if (field.type === 'multiline') {
                    return (
                      <textarea
                        key={field.id}
                        aria-label={field.label}
                        title={field.label}
                        className={`pdf-field-box is-multiline${showGuides ? ' show-guide' : ''}`}
                        style={style}
                        value={val}
                        onChange={(e) =>
                          setValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                        }
                      />
                    );
                  }

                  return (
                    <input
                      key={field.id}
                      type="text"
                      aria-label={field.label}
                      title={field.label}
                      className={`pdf-field-box${showGuides ? ' show-guide' : ''}`}
                      style={style}
                      value={val}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                      }
                    />
                  );
                })}

                {/* Anotaciones libres movibles */}
                {pageAnnotations.map((ann) => (
                  <div
                    key={ann.id}
                    className={`pdf-free-ann${mode === 'free' ? ' is-editable' : ''}`}
                    style={{
                      left: `${ann.x * scale}px`,
                      top: `${ann.y * scale}px`,
                      width: `${ann.width * scale}px`,
                      height: ann.kind === 'text' ? 'auto' : `${ann.height * scale}px`,
                      minHeight: `${ann.height * scale}px`,
                      color: ann.color,
                    }}
                  >
                    {mode === 'free' && (
                      <div
                        className="pdf-free-handle"
                        onPointerDown={(e) => startDrag(e, ann)}
                        title="Arrastrar para mover"
                      >
                        <span>⋮⋮</span>
                        <button
                          type="button"
                          aria-label="Eliminar anotación"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFreeAnnotations((prev) => prev.filter((x) => x.id !== ann.id));
                          }}
                        >
                          <Trash2 size={11} aria-hidden="true" />
                        </button>
                      </div>
                    )}

                    {ann.kind === 'check' && (
                      <span className="pdf-free-mark" style={{ fontSize: `${ann.height * scale * 0.85}px` }}>
                        ✓
                      </span>
                    )}
                    {ann.kind === 'cross' && (
                      <span className="pdf-free-mark" style={{ fontSize: `${ann.height * scale * 0.85}px` }}>
                        X
                      </span>
                    )}
                    {ann.kind === 'signature' && ann.dataUrl && (
                      <img src={ann.dataUrl} alt="Firma manuscrita" className="pdf-free-sig" />
                    )}
                    {ann.kind === 'text' && (
                      <textarea
                        aria-label="Cuadro de texto libre"
                        placeholder="Escribe aquí…"
                        className="pdf-free-textarea"
                        style={{
                          fontSize: `${Math.max(8, ann.fontSize * scale)}px`,
                          color: ann.color,
                        }}
                        rows={2}
                        value={ann.text}
                        onChange={(e) =>
                          setFreeAnnotations((prev) =>
                            prev.map((x) => (x.id === ann.id ? { ...x, text: e.target.value } : x)),
                          )
                        }
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <SignaturePadDialog
        open={sigOpen}
        onClose={() => setSigOpen(false)}
        onApply={handleApplySignature}
      />
    </div>
  );
}
