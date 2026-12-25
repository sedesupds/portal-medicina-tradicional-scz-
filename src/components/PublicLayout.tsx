import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { QrCodeDialog } from './QrCodeDialog';
import { PrivacyDialog } from './PrivacyDialog';
import { ErrorBoundary } from './ErrorBoundary';

export function PublicLayout() {
  const [qrOpen, setQrOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  return (
    <div className="app-shell">
      <a href="#contenido-principal" className="skip-link">
        Saltar al contenido principal
      </a>

      <div className="scroll-progress-rail" aria-hidden="true" />
      <SiteHeader onOpenQr={() => setQrOpen(true)} />

      <main id="contenido-principal" className="app-main" tabIndex={-1}>
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>

      <SiteFooter onOpenPrivacy={() => setPrivacyOpen(true)} />

      <QrCodeDialog open={qrOpen} onClose={() => setQrOpen(false)} />
      <PrivacyDialog open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </div>
  );
}
