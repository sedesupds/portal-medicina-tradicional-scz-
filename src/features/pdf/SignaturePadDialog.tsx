import { useEffect, useId, useRef, useState } from 'react';
import { Eraser, PenTool, X } from 'lucide-react';

interface SignaturePadDialogProps {
  open: boolean;
  onClose: () => void;
  onApply: (pngDataUrl: string) => void;
}

export function SignaturePadDialog({ open, onClose, onApply }: SignaturePadDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const [hasStroke, setHasStroke] = useState(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    drawingRef.current = true;
    ctx.strokeStyle = '#0038A8';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    setHasStroke(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
  };

  const applySignature = () => {
    if (!canvasRef.current || !hasStroke) return;
    onApply(canvasRef.current.toDataURL('image/png'));
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      style={{ width: 'min(94dvw, 34rem)' }}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="app-dialog-header">
        <div>
          <span className="eyebrow">Tinta azul institucional</span>
          <h2 id={titleId} style={{ fontSize: 'var(--text-lg)', marginTop: '0.2rem' }}>
            Dibuja tu firma
          </h2>
        </div>
        <button type="button" className="icon-btn" aria-label="Cerrar firma" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="app-dialog-body">
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-secondary)' }}>
          Traza tu firma con el mouse o con el dedo. Se incrusta con fondo transparente directamente
          en el PDF descargado (no se envía a ningún servidor).
        </p>

        <div className="sig-pad-frame">
          <canvas
            ref={canvasRef}
            width={520}
            height={190}
            className="sig-pad-canvas"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={clearCanvas}>
            <Eraser size={15} aria-hidden="true" />
            <span>Limpiar</span>
          </button>
          <button type="button" className="btn btn-primary" disabled={!hasStroke} onClick={applySignature}>
            <PenTool size={15} aria-hidden="true" />
            <span>Usar esta firma</span>
          </button>
        </div>
      </div>
    </dialog>
  );
}
