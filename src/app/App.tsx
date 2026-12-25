import { Suspense, lazy, type ComponentType } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { PublicLayout } from '../components/PublicLayout';
import { HomePage } from '../pages/HomePage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { AtlasPage } from '../features/atlas/AtlasPage';
import { HerbariumPage } from '../features/herbario/HerbariumPage';
import { RumetrabPage } from '../features/rumetrab/RumetrabPage';
import { BibliotecaPage } from '../features/biblioteca/BibliotecaPage';

// Recarga una sola vez si un despliegue o rebuild reemplazó el hash de un chunk diferido
function lazyWithRetry<T extends ComponentType<unknown>>(
  importer: () => Promise<{ default: T }>,
) {
  return lazy(async () => {
    const key = 'sedes_chunk_reloaded';
    try {
      const mod = await importer();
      try {
        sessionStorage.removeItem(key);
      } catch {
        // Ignorar si sessionStorage no está disponible
      }
      return mod;
    } catch (err) {
      let alreadyRetried = false;
      try {
        alreadyRetried = sessionStorage.getItem(key) === '1';
        if (!alreadyRetried) sessionStorage.setItem(key, '1');
      } catch {
        alreadyRetried = true;
      }
      if (!alreadyRetried && typeof window !== 'undefined') {
        window.location.reload();
        return new Promise<{ default: T }>(() => {});
      }
      throw err;
    }
  });
}

// El módulo de administración, el motor pesado de PDF y el mapa Leaflet se descargan bajo demanda
const AdminGatePage = lazyWithRetry(() => import('../features/admin/AdminGatePage'));
const PdfEditorPage = lazyWithRetry(() =>
  import('../features/pdf/PdfEditorPage').then((m) => ({ default: m.PdfEditorPage })),
);
const ContactoPage = lazyWithRetry(() => import('../features/contacto/ContactoPage'));
const ComunidadPage = lazyWithRetry(() => import('../features/comunidad/ComunidadPage'));

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/admin/*"
          element={
            <Suspense
              fallback={
                <div className="admin-shell">
                  <p style={{ color: 'var(--ink-secondary)' }}>Cargando acceso institucional…</p>
                </div>
              }
            >
              <AdminGatePage />
            </Suspense>
          }
        />

        <Route element={<PublicLayout />}>
          <Route index element={<HomePage />} />
          <Route path="/atlas" element={<AtlasPage />} />
          <Route path="/herbario" element={<HerbariumPage />} />
          <Route path="/rumetrab" element={<RumetrabPage />} />
          <Route path="/biblioteca" element={<BibliotecaPage />} />
          <Route
            path="/comunidad"
            element={
              <Suspense
                fallback={
                  <div className="container section-block">
                    <p style={{ color: 'var(--ink-secondary)' }}>Cargando Comunidad…</p>
                  </div>
                }
              >
                <ComunidadPage />
              </Suspense>
            }
          />
          <Route
            path="/editor-pdf"
            element={
              <Suspense
                fallback={
                  <div className="container section-block">
                    <p style={{ color: 'var(--ink-secondary)' }}>Cargando Editor PDF…</p>
                  </div>
                }
              >
                <PdfEditorPage />
              </Suspense>
            }
          />
          <Route
            path="/contacto"
            element={
              <Suspense
                fallback={
                  <div className="container section-block">
                    <p style={{ color: 'var(--ink-secondary)' }}>Cargando Atención Ciudadana…</p>
                  </div>
                }
              >
                <ContactoPage />
              </Suspense>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
