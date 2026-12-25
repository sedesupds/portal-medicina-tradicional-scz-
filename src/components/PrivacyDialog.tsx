import { useEffect, useRef } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { SITE_INFO } from '../lib/siteConfig';

interface PrivacyDialogProps {
  open: boolean;
  onClose: () => void;
}

export function PrivacyDialog({ open, onClose }: PrivacyDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="app-dialog"
      style={{ width: 'min(92dvw, 34rem)' }}
      aria-labelledby="privacy-dialog-title"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="app-dialog-header">
        <div>
          <span className="eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <ShieldCheck size={13} aria-hidden="true" />
            Privacidad y datos
          </span>
          <h2 id="privacy-dialog-title" style={{ fontSize: 'var(--text-lg)', marginTop: 2 }}>
            Protección de tu información
          </h2>
        </div>
        <button type="button" className="icon-btn" aria-label="Cerrar aviso de privacidad" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="app-dialog-body" style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-secondary)', lineHeight: 1.58 }}>
        <p style={{ margin: 0 }}>
          El portal del <strong>{SITE_INFO.fullName}</strong> es un servicio público gratuito
          diseñado bajo principios de mínima recolección de datos:
        </p>
        <ul style={{ margin: 0, paddingInlineStart: '1.2rem', display: 'grid', gap: '0.45rem' }}>
          <li>
            <strong>Editor PDF 100 % local:</strong> tus textos, marcas, fotografías y firmas se
            procesan directamente en tu navegador. No subimos tus documentos llenados ni tu foto a
            ningún servidor.
          </li>
          <li>
            <strong>Sin rastreo publicitario:</strong> no utilizamos cookies de publicidad ni
            analítica invasiva. Solo se guardan en tu dispositivo preferencias locales (tema, tamaño
            de letra y avance de tu lista RUMETRAB).
          </li>
          <li>
            <strong>Consultas ciudadanas:</strong> únicamente cuando envías el formulario de
            contacto se registran tus datos para responder tu solicitud. No incluyas diagnósticos ni
            historiales médicos sensibles.
          </li>
          <li>
            <strong>Videos educativos:</strong> se reproducen mediante el modo de privacidad
            mejorada de YouTube (<code>youtube-nocookie.com</code>).
          </li>
        </ul>
        <p style={{ margin: 0, fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
          Para consultas sobre el tratamiento de datos institucionales escribe a{' '}
          <strong>{SITE_INFO.contactEmail}</strong>.
        </p>
        <button type="button" className="btn btn-primary" style={{ justifySelf: 'end' }} onClick={onClose}>
          Entendido
        </button>
      </div>
    </dialog>
  );
}
