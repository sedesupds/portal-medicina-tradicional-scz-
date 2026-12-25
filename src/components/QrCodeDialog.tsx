import { useEffect, useId, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Download, X } from 'lucide-react';
import { PUBLIC_ENV } from '../lib/env';

interface QrCodeDialogProps {
  open: boolean;
  onClose: () => void;
}

export function QrCodeDialog({ open, onClose }: QrCodeDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState<string>('');

  const shareUrl = PUBLIC_ENV.siteUrl ?? window.location.origin + '/';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    QRCode.toDataURL(shareUrl, {
      width: 512,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0B3D24', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) {
          setDataUrl(url);
          setError('');
        }
      })
      .catch(() => {
        if (active) {
          setError('No se pudo generar el código QR en este dispositivo.');
        }
      });
    return () => {
      active = false;
    };
  }, [open, shareUrl]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      onClose();
    }
  };

  const handleDownload = () => {
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'qr-portal-medicina-tradicional-sedes-scz.png';
    link.click();
  };

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={handleBackdropClick}
    >
      <div className="app-dialog-header">
        <div>
          <span className="eyebrow">Difusión oficial</span>
          <h2 id={titleId} style={{ fontSize: 'var(--text-lg)', marginTop: '0.2rem' }}>
            Código QR del portal
          </h2>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label="Cerrar ventana de código QR"
          onClick={onClose}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="app-dialog-body">
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-secondary)' }}>
          Compártelo o imprímelo para afiches y salas de espera en establecimientos de salud.
        </p>

        <div className="qr-frame">
          {error ? (
            <p style={{ color: 'var(--danger)', fontSize: 'var(--text-sm)' }}>{error}</p>
          ) : dataUrl ? (
            <img
              src={dataUrl}
              alt={`Código QR que dirige a ${shareUrl}`}
              width={220}
              height={220}
            />
          ) : (
            <p style={{ color: 'var(--ink-muted)', fontSize: 'var(--text-sm)' }}>Generando QR…</p>
          )}
        </div>

        <p
          className="mono-label"
          style={{
            textAlign: 'center',
            color: 'var(--ink-muted)',
            wordBreak: 'break-all',
          }}
        >
          {shareUrl}
        </p>

        <button
          type="button"
          className="btn btn-primary"
          disabled={!dataUrl}
          onClick={handleDownload}
        >
          <Download size={16} aria-hidden="true" />
          <span>Descargar QR en PNG</span>
        </button>
      </div>
    </dialog>
  );
}
