import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function NotFoundPage() {
  return (
    <section className="container notfound-shell">
      <div className="surface-card notfound-card">
        <span className="eyebrow">Error 404</span>
        <h1>No encontramos esta página</h1>
        <p style={{ color: 'var(--ink-secondary)' }}>
          La dirección solicitada no existe o fue movida. Puedes volver al inicio del portal del
          Área de Medicina Tradicional – SEDES Santa Cruz.
        </p>
        <Link to="/" className="btn btn-primary">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Volver al inicio</span>
        </Link>
      </div>
    </section>
  );
}
