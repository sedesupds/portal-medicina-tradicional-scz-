import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Error controlado en módulo del portal:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <section className="container notfound-shell" role="alert">
          <div className="surface-card notfound-card">
            <span className="eyebrow">Recuperación automática</span>
            <h1>Esta sección tuvo un inconveniente temporal</h1>
            <p style={{ color: 'var(--ink-secondary)' }}>
              El resto del portal sigue disponible. Puedes recargar la vista o volver al inicio.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => window.location.reload()}
              >
                Recargar página
              </button>
              <a href="/" className="btn btn-secondary">
                Ir al inicio
              </a>
            </div>
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}
