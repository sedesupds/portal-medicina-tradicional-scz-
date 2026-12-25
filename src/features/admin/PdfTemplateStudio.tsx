import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Download,
  ImagePlus,
  MousePointer2,
  PenTool,
  Save,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import type * as pdfjsLib from 'pdfjs-dist';
import { getSupabaseClient } from '../../lib/supabase';
import {
  autoDetectFlatPdfFields,
  exportFilledPdf,
  extractAcroFormFields,
  openPdfDocument,
  renderPdfPageToCanvas,
} from '../pdf/pdfEngine';
import {
  LOCAL_OFFICIAL_FORMS,
  type PdfFieldType,
  type PdfTemplateField,
} from '../pdf/types';

interface PdfTemplateStudioProps {
  userId: string;
  role: string;
  onPublished?: () => void;
}

type StudioTool = 'select' | PdfFieldType;

export function PdfTemplateStudio({ userId, role, onPublished }: PdfTemplateStudioProps) {
  const [title, setTitle] = useState('Formulario de Registro RUMETRAB (Matriz)');
  const [templateCode, setTemplateCode] = useState('PDF-USR-72679-DF8');
  const [docId, setDocId] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(1);
  const [pageNum, setPageNum] = useState(1);
  const [pageSize, setPageSize] = useState({ widthPts: 612, heightPts: 792 });
  const [scale, setScale] = useState(1);

  const [fields, setFields] = useState<PdfTemplateField[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tool, setTool] = useState<StudioTool>('select');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<{
    kind: 'move' | 'resize';
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const canPublish = ['superadmin', 'superadministrador', 'admin', 'administrador'].includes(role);

  // Cargar escala ajustada al contenedor
  useEffect(() => {
    const compute = () => {
      const w = Math.max(300, (wrapRef.current?.clientWidth || 640) - 24);
      setScale(Number(Math.max(0.5, Math.min(1.25, w / (pageSize.widthPts || 612))).toFixed(3)));
    };
    compute();
    const obs = new ResizeObserver(compute);
    if (wrapRef.current) obs.observe(wrapRef.current);
    return () => obs.disconnect();
  }, [pageSize.widthPts]);

  // Renderizar página actual
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;
    renderPdfPageToCanvas(pdfDoc, pageNum, canvasRef.current, scale).then((sz) => {
      if (!cancelled) setPageSize(sz);
    });
    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pageNum, scale]);

  const loadBytesAndDetect = async (bytes: Uint8Array, code?: string) => {
    const doc = await openPdfDocument(bytes);
    setPdfBytes(bytes);
    setPdfDoc(doc);
    setNumPages(doc.numPages);
    setPageNum(1);
    setSelectedId(null);

    // 1. Buscar si ya existe plantilla guardada en Supabase
    const supabase = getSupabaseClient();
    if (supabase && code) {
      const { data: tpl } = await supabase
        .from('pdf_templates')
        .select('id,document_id,title,fields_schema')
        .eq('template_code', code)
        .maybeSingle();
      if (tpl && Array.isArray(tpl.fields_schema) && tpl.fields_schema.length > 0) {
        setFields(tpl.fields_schema as PdfTemplateField[]);
        setDocId(tpl.document_id ?? null);
        setStatusMsg(`Plantilla guardada cargada (${tpl.fields_schema.length} campos).`);
        return;
      }
    }

    // 2. Autodetectar AcroForm o líneas planas
    const acro = await extractAcroFormFields(doc);
    if (acro.length > 0) {
      setFields(acro);
      setStatusMsg(`Autodetectados ${acro.length} campos AcroForm reales del PDF. Ajusta lo que necesites y publica.`);
      return;
    }
    const flat = await autoDetectFlatPdfFields(doc);
    setFields(flat);
    setStatusMsg(
      flat.length > 0
        ? `Sugeridos ${flat.length} espacios en PDF plano. Puedes moverlos, redimensionarlos o agregar nuevos.`
        : 'PDF plano sin líneas de guiones ni AcroForm: elige una herramienta arriba y haz clic sobre la hoja para crear espacios.',
    );
  };

  const handlePickExisting = async (code: string) => {
    const opt = LOCAL_OFFICIAL_FORMS.find((f) => f.templateCode === code);
    if (!opt) return;
    setErrorMsg('');
    setStatusMsg('Analizando PDF…');
    setUploadedFile(null);
    setTitle(opt.title);
    setTemplateCode(opt.templateCode);
    setDocId(null);
    try {
      const res = await fetch(opt.pdfUrl);
      if (!res.ok) throw new Error('No se pudo leer el archivo PDF.');
      await loadBytesAndDetect(new Uint8Array(await res.arrayBuffer()), opt.templateCode);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error cargando PDF.');
    }
  };

  const handleUploadNew = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg('');
    setStatusMsg('Analizando nuevo formulario…');
    setUploadedFile(file);
    const cleanTitle = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim();
    const newCode = `PDF-SCZ-${Date.now().toString().slice(-6)}`;
    setTitle(cleanTitle);
    setTemplateCode(newCode);
    setDocId(null);
    try {
      await loadBytesAndDetect(new Uint8Array(await file.arrayBuffer()));
    } catch {
      setErrorMsg('El archivo no es un PDF válido o está dañado.');
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (tool === 'select') {
      if (e.target === e.currentTarget) setSelectedId(null);
      return;
    }
    if (e.target !== e.currentTarget) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / scale;
    const y = (e.clientY - rect.top) / scale;
    const dims =
      tool === 'checkbox'
        ? { w: 15, h: 15, fs: 10 }
        : tool === 'photo'
          ? { w: 103, h: 88, fs: 9 }
          : tool === 'signature'
            ? { w: 150, h: 52, fs: 9 }
            : tool === 'multiline'
              ? { w: 220, h: 48, fs: 9.5 }
              : { w: 165, h: 18, fs: 9.5 };

    const field: PdfTemplateField = {
      id: `fld-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label:
        tool === 'checkbox'
          ? `Opción ${fields.length + 1}`
          : tool === 'photo'
            ? 'Foto / Imagen'
            : tool === 'signature'
              ? 'Firma y sello'
              : `Campo ${fields.length + 1}`,
      type: tool,
      page: pageNum,
      x: Number(Math.max(4, x).toFixed(1)),
      y: Number(Math.max(4, y).toFixed(1)),
      width: dims.w,
      height: dims.h,
      fontSize: dims.fs,
      source: 'manual',
    };
    setFields((prev) => [...prev, field]);
    setSelectedId(field.id);
    setTool('select');
  };

  const startPointer = (e: React.PointerEvent, field: PdfTemplateField, kind: 'move' | 'resize') => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setSelectedId(field.id);
    dragRef.current = {
      kind,
      id: field.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: field.x,
      origY: field.y,
      origW: field.width,
      origH: field.height,
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = (e.clientX - d.startX) / scale;
    const dy = (e.clientY - d.startY) / scale;
    setFields((prev) =>
      prev.map((f) => {
        if (f.id !== d.id) return f;
        if (d.kind === 'move') {
          return {
            ...f,
            x: Number(Math.max(0, Math.min(pageSize.widthPts - f.width, d.origX + dx)).toFixed(1)),
            y: Number(Math.max(0, Math.min(pageSize.heightPts - f.height, d.origY + dy)).toFixed(1)),
          };
        }
        return {
          ...f,
          width: Number(Math.max(10, d.origW + dx).toFixed(1)),
          height: Number(Math.max(10, d.origH + dy).toFixed(1)),
        };
      }),
    );
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

  const selectedField = useMemo(
    () => fields.find((f) => f.id === selectedId) ?? null,
    [fields, selectedId],
  );
  const pageFields = useMemo(() => fields.filter((f) => f.page === pageNum), [fields, pageNum]);

  const handleTestExport = async () => {
    if (!pdfBytes) return;
    const sampleValues: Record<string, string> = {};
    for (const f of fields) {
      sampleValues[f.id] =
        f.type === 'checkbox'
          ? '✓'
          : f.type === 'signature' || f.type === 'photo'
            ? ''
            : `Prueba: ${f.label.slice(0, 18)}`;
    }
    try {
      const out = await exportFilledPdf({
        originalBytes: pdfBytes,
        fields,
        values: sampleValues,
        freeAnnotations: [],
        inkHex: '#0038A8',
      });
      const blob = new Blob([out.slice()], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `PRUEBA-${templateCode}.pdf`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setStatusMsg('PDF de prueba descargado. Verifica que cada texto y ✓ caigan en su espacio exacto.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo generar el PDF de prueba.');
    }
  };

  const handlePublishTemplate = async () => {
    setErrorMsg('');
    if (!canPublish) {
      setErrorMsg('Solo administradores o superadministradores pueden publicar plantillas.');
      return;
    }
    const supabase = getSupabaseClient();
    if (!supabase) {
      setErrorMsg('Supabase no está configurado en el entorno.');
      return;
    }
    if (!title.trim() || !templateCode.trim() || fields.length === 0) {
      setErrorMsg('Añade un título, código y al menos 1 campo calibrado antes de publicar.');
      return;
    }

    setBusy(true);
    try {
      let linkedDocId = docId;

      // Si el superadmin subió un PDF nuevo, subirlo primero a Storage y registrar en documents
      if (uploadedFile && pdfBytes) {
        const safeName = uploadedFile.name.replace(/[^a-zA-Z0-9._-]+/g, '_');
        const storagePath = `oficiales/v1/${Date.now()}_${safeName}`;
        const { error: upErr } = await supabase.storage
          .from('portal-documents')
          .upload(storagePath, uploadedFile, {
            contentType: 'application/pdf',
            upsert: false,
          });
        if (upErr) throw upErr;

        const { data: pubData } = supabase.storage
          .from('portal-documents')
          .getPublicUrl(storagePath);

        const { data: insertedDoc, error: docErr } = await supabase
          .from('documents')
          .insert({
            title: title.trim(),
            category: 'Formularios oficiales',
            description: 'Formulario oficial publicado desde el Estudio de Plantillas PDF.',
            storage_path: storagePath,
            public_url: pubData.publicUrl,
            original_filename: uploadedFile.name,
            mime_type: 'application/pdf',
            file_size: uploadedFile.size,
            version: 1,
            status: 'published',
            upload_verified: true,
            is_editable_form: true,
            form_template_code: templateCode.trim(),
            created_by: userId,
            updated_by: userId,
          })
          .select('id')
          .single();
        if (docErr) throw docErr;
        linkedDocId = insertedDoc.id;
        setDocId(linkedDocId);
        setUploadedFile(null);
      }

      // Guardar plantilla versionada en public.pdf_templates
      const { error: tplErr } = await supabase.from('pdf_templates').upsert(
        {
          template_code: templateCode.trim(),
          title: title.trim(),
          description: `Plantilla calibrada con ${fields.length} campos.`,
          document_id: linkedDocId,
          page_width_pts: pageSize.widthPts,
          page_height_pts: pageSize.heightPts,
          fields_schema: fields,
          active: true,
          updated_by: userId,
        },
        { onConflict: 'template_code' },
      );
      if (tplErr) throw tplErr;

      setStatusMsg(
        `✓ Plantilla «${title}» publicada (${fields.length} campos). Ya está disponible para todos los ciudadanos en /editor-pdf.`,
      );
      onPublished?.();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al publicar plantilla en Supabase.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="studio-wrap">
      <div className="surface-card studio-top">
        <div>
          <span className="eyebrow">
            <Sparkles size={13} aria-hidden="true" style={{ display: 'inline', marginRight: 5 }} />
            Estudio de Plantillas PDF
          </span>
          <h2 style={{ fontSize: 'var(--text-xl)', marginTop: '0.2rem' }}>
            Sube cualquier formulario nuevo, calibra sus espacios y publícalo
          </h2>
        </div>

        <div className="studio-pick-row">
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf"
            className="sr-only"
            onChange={(e) => handleUploadNew(e.target.files?.[0])}
          />
          <button type="button" className="btn btn-primary" onClick={() => fileRef.current?.click()}>
            <Upload size={16} aria-hidden="true" />
            <span>Subir PDF nuevo</span>
          </button>

          {LOCAL_OFFICIAL_FORMS.map((f) => (
            <button
              key={f.templateCode}
              type="button"
              className="btn btn-secondary"
              onClick={() => handlePickExisting(f.templateCode)}
            >
              {f.title.split(' ').slice(0, 3).join(' ')}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="status-banner" data-tone="danger" role="alert">
          <span>{errorMsg}</span>
        </div>
      )}
      {statusMsg && (
        <div className="status-banner" role="status">
          <span>{statusMsg}</span>
        </div>
      )}

      {pdfDoc ? (
        <div className="studio-grid">
          <div className="studio-main">
            {/* Barra de herramientas del estudio */}
            <div className="pdf-toolbar">
              <div className="pdf-toolbar-group" role="group" aria-label="Herramientas de plantilla">
                {(
                  [
                    ['select', MousePointer2, 'Mover'],
                    ['text', Type, 'Texto'],
                    ['multiline', Type, 'Párrafo'],
                    ['checkbox', CheckSquare, 'Casilla ✓/X'],
                    ['photo', ImagePlus, 'Foto / Imagen'],
                    ['signature', PenTool, 'Firma'],
                  ] as const
                ).map(([tId, Icon, lbl]) => (
                  <button
                    key={tId}
                    type="button"
                    className={`pdf-tool-chip${tool === tId ? ' is-active' : ''}`}
                    onClick={() => setTool(tId)}
                  >
                    <Icon size={14} aria-hidden="true" />
                    <span>{lbl}</span>
                  </button>
                ))}
              </div>

              <div className="pdf-toolbar-group">
                <button
                  type="button"
                  className="icon-btn"
                  disabled={pageNum <= 1}
                  aria-label="Página anterior"
                  onClick={() => setPageNum((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="pdf-page-indicator">
                  {pageNum}/{numPages}
                </span>
                <button
                  type="button"
                  className="icon-btn"
                  disabled={pageNum >= numPages}
                  aria-label="Página siguiente"
                  onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
                >
                  <ChevronRight size={16} />
                </button>
                <button type="button" className="btn btn-secondary" onClick={handleTestExport}>
                  <Download size={15} aria-hidden="true" />
                  <span>Probar PDF</span>
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy || !canPublish}
                  onClick={handlePublishTemplate}
                >
                  <Save size={15} aria-hidden="true" />
                  <span>{busy ? 'Publicando…' : 'Publicar'}</span>
                </button>
              </div>
            </div>

            <div ref={wrapRef} className="pdf-canvas-shell">
              <div className="pdf-paper-wrap">
                <canvas ref={canvasRef} className="pdf-canvas" />
                <div
                  className={`pdf-overlay-layer${tool !== 'select' ? ' is-free-mode' : ''}`}
                  style={{
                    width: `${pageSize.widthPts * scale}px`,
                    height: `${pageSize.heightPts * scale}px`,
                  }}
                  onClick={handleCanvasClick}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                >
                  {pageFields.map((f) => {
                    const isSel = f.id === selectedId;
                    return (
                      <div
                        key={f.id}
                        className={`studio-field-box${isSel ? ' is-selected' : ''}`}
                        data-type={f.type}
                        style={{
                          left: `${f.x * scale}px`,
                          top: `${f.y * scale}px`,
                          width: `${f.width * scale}px`,
                          height: `${f.height * scale}px`,
                        }}
                        title={`${f.label} (${f.type})`}
                        onPointerDown={(e) => startPointer(e, f, 'move')}
                      >
                        <span className="studio-field-tag">{f.label}</span>
                        <span
                          className="studio-resize-handle"
                          onPointerDown={(e) => startPointer(e, f, 'resize')}
                          aria-hidden="true"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Inspector lateral */}
          <aside className="surface-card studio-inspector">
            <div className="field">
              <label htmlFor="st-title">Nombre público</label>
              <input
                id="st-title"
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="st-code">Código de plantilla</label>
              <input
                id="st-code"
                className="input mono-label"
                value={templateCode}
                onChange={(e) => setTemplateCode(e.target.value)}
              />
            </div>

            <hr style={{ border: 0, borderTop: '1px solid var(--border-subtle)', width: '100%' }} />

            <p className="prefs-label">
              {selectedField
                ? `Editando campo (Pág. ${selectedField.page})`
                : `${fields.length} campos totales (${pageFields.length} en esta pág.)`}
            </p>

            {selectedField ? (
              <div style={{ display: 'grid', gap: '0.75rem' }}>
                <div className="field">
                  <label htmlFor="st-fld-lbl">Etiqueta visible</label>
                  <input
                    id="st-fld-lbl"
                    className="input"
                    value={selectedField.label}
                    onChange={(e) =>
                      setFields((prev) =>
                        prev.map((f) =>
                          f.id === selectedField.id ? { ...f, label: e.target.value } : f,
                        ),
                      )
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor="st-fld-type">Tipo</label>
                  <select
                    id="st-fld-type"
                    className="input"
                    value={selectedField.type}
                    onChange={(e) =>
                      setFields((prev) =>
                        prev.map((f) =>
                          f.id === selectedField.id
                            ? { ...f, type: e.target.value as PdfFieldType }
                            : f,
                        ),
                      )
                    }
                  >
                    <option value="text">Texto corto</option>
                    <option value="multiline">Párrafo multilínea</option>
                    <option value="checkbox">Casilla (✓ / X)</option>
                    <option value="photo">Foto / Imagen</option>
                    <option value="signature">Firma</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="st-fld-fs">Tamaño letra (pt)</label>
                  <input
                    id="st-fld-fs"
                    type="number"
                    min={6}
                    max={18}
                    step={0.5}
                    className="input"
                    value={selectedField.fontSize}
                    onChange={(e) =>
                      setFields((prev) =>
                        prev.map((f) =>
                          f.id === selectedField.id
                            ? { ...f, fontSize: Number(e.target.value) || 9.5 }
                            : f,
                        ),
                      )
                    }
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ color: 'var(--danger)' }}
                  onClick={() => {
                    setFields((prev) => prev.filter((f) => f.id !== selectedField.id));
                    setSelectedId(null);
                  }}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  <span>Eliminar campo</span>
                </button>
              </div>
            ) : (
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-muted)' }}>
                Haz clic en cualquier cajita de la hoja para editar su nombre, tipo o tamaño, o
                elige una herramienta arriba para añadir un nuevo espacio.
              </p>
            )}
          </aside>
        </div>
      ) : (
        <div className="surface-card" style={{ textAlign: 'center', padding: '3rem' }}>
          <p style={{ color: 'var(--ink-secondary)' }}>
            Elige uno de los 3 formularios oficiales arriba o pulsa{' '}
            <strong>«Subir PDF nuevo»</strong> para calibrar sus espacios.
          </p>
        </div>
      )}
    </div>
  );
}
