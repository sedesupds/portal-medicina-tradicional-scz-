import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  CalendarDays,
  Eye,
  EyeOff,
  FilePenLine,
  FileText,
  Flower2,
  Hospital,
  Inbox,
  LayoutDashboard,
  Lock,
  LogOut,
  Newspaper,
  Radio,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import { getSupabaseClient } from '../../lib/supabase';
import { isSupabaseConfigured } from '../../lib/env';
import {
  useLivePortalData,
  type LiveActivity,
  type LiveContentRow,
} from '../../lib/realtimeCms';
import { PdfTemplateStudio } from './PdfTemplateStudio';
import {
  AdminCalendarPanel,
  AdminCentersPanel,
  AdminHerbariumPanel,
  AdminSiteAtlasFaqPanel,
} from './AdminCmsEditors';
import {
  AdminAuditPanel,
  AdminContentPanel,
  AdminDocumentsPanel,
  AdminInquiriesPanel,
  AdminSourcesPanel,
  AdminUsersPanel,
  type AdminActivityRow,
  type AdminDocRow,
  type AdminInquiryRow,
  type AdminLogRow,
  type AdminNoticeRow,
  type AdminProfileRow,
  type AdminSourceRow,
  type AdminVideoRow,
} from './AdminModules';

type AdminTab =
  | 'overview'
  | 'site'
  | 'calendar'
  | 'herbarium'
  | 'docs'
  | 'studio'
  | 'content'
  | 'centers'
  | 'inquiries'
  | 'sources'
  | 'users'
  | 'activity';

interface AdminSession {
  userId: string;
  email: string;
  role: string;
}

/**
 * Panel privado de administración (/admin) — chunk JS aislado.
 * Control total en tiempo real (Supabase Auth + RLS + Realtime).
 */
export default function AdminGatePage() {
  const live = useLivePortalData();
  const [session, setSession] = useState<AdminSession | null>(null);
  const [checkingSession, setCheckingSession] = useState(() => Boolean(getSupabaseClient()));
  const [tab, setTab] = useState<AdminTab>('overview');
  const [toast, setToast] = useState<{ msg: string; isErr?: boolean } | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [docs, setDocs] = useState<AdminDocRow[]>([]);
  const [inquiries, setInquiries] = useState<AdminInquiryRow[]>([]);
  const [activities, setActivities] = useState<LiveActivity[]>([]);
  const [videos, setVideos] = useState<AdminVideoRow[]>([]);
  const [allContent, setAllContent] = useState<LiveContentRow[]>([]);
  const [centers, setCenters] = useState<Array<Record<string, unknown>>>([]);
  const [sources, setSources] = useState<AdminSourceRow[]>([]);
  const [profiles, setProfiles] = useState<AdminProfileRow[]>([]);
  const [logs, setLogs] = useState<AdminLogRow[]>([]);
  const [tplCount, setTplCount] = useState(0);

  const notify = useCallback((msg: string, isErr?: boolean) => {
    setToast({ msg, isErr });
    setTimeout(() => setToast((prev) => (prev?.msg === msg ? null : prev)), 4500);
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const [dRes, iRes, tRes, aRes, vRes, nRes, cRes, sRes, pRes, lRes] = await Promise.all([
      supabase
        .from('documents')
        .select('id,title,category,description,status,file_size,is_editable_form,form_template_code,public_url,storage_path')
        .order('created_at', { ascending: false })
        .limit(150),
      supabase
        .from('public_inquiries')
        .select('id,sender_name,sender_email,municipality,topic,message,status,admin_notes,created_at')
        .order('created_at', { ascending: false })
        .limit(80),
      supabase.from('pdf_templates').select('id', { count: 'exact', head: true }),
      supabase
        .from('department_activities')
        .select('id,title,activity_type,summary,description,activity_date,location,cover_image_url,video_url,is_featured,status')
        .order('activity_date', { ascending: false })
        .limit(100),
      supabase
        .from('educational_videos')
        .select('id,title,description,video_url,category,published_date,status')
        .order('published_date', { ascending: false })
        .limit(60),
      supabase
        .from('content_items')
        .select('id,slug,title,type,summary,body,url,status,sort_order,metadata,updated_at')
        .order('sort_order', { ascending: true })
        .limit(200),
      supabase
        .from('receiving_centers')
        .select('id,code,name,health_network,municipality,district,address,phone,hours,map_url,latitude,longitude,report_center,form101_instructions,active,sort_order')
        .order('sort_order', { ascending: true })
        .limit(100),
      supabase
        .from('news_sources')
        .select('id,name,institution,source_kind,feed_url,active')
        .order('name', { ascending: true })
        .limit(60),
      supabase
        .from('profiles')
        .select('id,email,role,active,created_at')
        .order('created_at', { ascending: false })
        .limit(50),
      supabase
        .from('activity_log')
        .select('id,action,entity,entity_id,created_at')
        .order('created_at', { ascending: false })
        .limit(60),
    ]);
    if (dRes.data) setDocs(dRes.data as AdminDocRow[]);
    if (iRes.data) setInquiries(iRes.data as AdminInquiryRow[]);
    if (typeof tRes.count === 'number') setTplCount(tRes.count);
    if (aRes.data) setActivities(aRes.data as LiveActivity[]);
    if (vRes.data) setVideos(vRes.data as AdminVideoRow[]);
    if (nRes.data) setAllContent(nRes.data as LiveContentRow[]);
    if (cRes.data) setCenters(cRes.data as Array<Record<string, unknown>>);
    if (sRes.data) setSources(sRes.data as AdminSourceRow[]);
    if (pRes.data) setProfiles(pRes.data as AdminProfileRow[]);
    if (lRes.data) setLogs(lRes.data as AdminLogRow[]);
  }, []);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        setCheckingSession(false);
        return;
      }
      const { data: prof } = await supabase
        .from('profiles')
        .select('role,active,email')
        .eq('id', data.user.id)
        .single();
      const role = String(prof?.role || '').toLowerCase();
      if (
        prof?.active &&
        ['superadmin', 'superadministrador', 'admin', 'administrador', 'editor'].includes(role)
      ) {
        setSession({ userId: data.user.id, email: prof.email || data.user.email || '', role });
        void loadWorkspaceData();
      }
      setCheckingSession(false);
    });
  }, [loadWorkspaceData]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const supabase = getSupabaseClient();
    if (!supabase) {
      setErrorMsg('Falta configurar VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en el entorno.');
      return;
    }

    setBusy(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error || !data.user) {
        throw new Error('Credenciales no válidas. Verifica tu correo y contraseña.');
      }

      const { data: profile, error: profError } = await supabase
        .from('profiles')
        .select('role,active,email')
        .eq('id', data.user.id)
        .single();

      if (profError || !profile || profile.active === false) {
        await supabase.auth.signOut();
        throw new Error('Esta cuenta no tiene un perfil institucional activo autorizado.');
      }

      const role = String(profile.role || '').toLowerCase();
      if (!['superadmin', 'superadministrador', 'admin', 'administrador', 'editor'].includes(role)) {
        await supabase.auth.signOut();
        throw new Error('Tu rol actual es de solo lectura y no puede acceder al panel.');
      }

      setPassword('');
      setSession({
        userId: data.user.id,
        email: profile.email || data.user.email || email,
        role,
      });
      void loadWorkspaceData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseClient();
    await supabase?.auth.signOut();
    setSession(null);
    setDocs([]);
    setInquiries([]);
  };

  if (checkingSession) {
    return (
      <div className="admin-shell">
        <p style={{ color: 'var(--ink-secondary)' }}>Verificando sesión institucional…</p>
      </div>
    );
  }

  if (session) {
    const publishedDocs = docs.filter((d) => d.status === 'published').length;
    const pendingInq = inquiries.filter((i) => i.status !== 'answered' && i.status !== 'closed').length;
    const notices = allContent
      .filter((c) => ['notice', 'news', 'banner', 'event'].includes(c.type))
      .map((c) => ({ id: c.id, title: c.title, type: c.type, summary: c.summary, url: c.url, status: c.status })) as AdminNoticeRow[];
    const actRows: AdminActivityRow[] = activities.map((a) => ({
      id: a.id,
      title: a.title,
      activity_type: a.activity_type,
      summary: a.summary,
      activity_date: a.activity_date,
      location: a.location,
      status: a.status,
    }));

    return (
      <div className="admin-console">
        <header className="admin-topbar">
          <div className="container admin-topbar-inner">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
              <span className="brand-mark-bar" aria-hidden="true" />
              <div>
                <strong style={{ display: 'block', fontSize: 'var(--text-sm)' }}>
                  Área de Medicina Tradicional · Panel en Vivo SEDES Santa Cruz
                </strong>
                <span style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  {session.email} · {session.role}
                  <span className={`live-pill ${live.connState === 'live' ? 'is-live' : ''}`}>
                    <Radio size={11} aria-hidden="true" />
                    {live.connState === 'live' ? 'Tiempo real activo' : 'Sincronizando…'}
                  </span>
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Link to="/" className="btn btn-secondary">
                <ArrowLeft size={15} aria-hidden="true" />
                <span>Ver portal</span>
              </Link>
              <button type="button" className="btn btn-ghost" onClick={handleSignOut}>
                <LogOut size={15} aria-hidden="true" />
                <span>Salir</span>
              </button>
            </div>
          </div>
        </header>

        <div className="container admin-body">
          {toast && (
            <div className="status-banner" data-tone={toast.isErr ? 'danger' : undefined} role="status" style={{ marginBottom: '1rem' }}>
              <span>{toast.msg}</span>
            </div>
          )}

          <nav className="admin-tabs" aria-label="Módulos administrativos">
            {(
              [
                ['overview', LayoutDashboard, 'Resumen'],
                ['site', Sparkles, 'Portada / Atlas / FAQ'],
                ['calendar', CalendarDays, `Calendario (${activities.length})`],
                ['herbarium', Flower2, `Herbario (${live.herbarium.length})`],
                ['docs', FileText, `Documentos (${docs.length})`],
                ['studio', FilePenLine, 'Estudio PDF'],
                ['content', Newspaper, 'Videos y Avisos'],
                ['centers', Hospital, `Centros (${centers.length || 10})`],
                ['inquiries', Inbox, `Consultas (${pendingInq})`],
                ['sources', Newspaper, `Fuentes (${sources.length})`],
                ['users', Users, `Usuarios (${profiles.length})`],
                ['activity', Activity, 'Auditoría'],
              ] as const
            ).map(([id, Icon, label]) => (
              <button
                key={id}
                type="button"
                className={`admin-tab-btn${tab === id ? ' is-active' : ''}`}
                aria-pressed={tab === id}
                onClick={() => setTab(id)}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          {tab === 'overview' && (
            <div style={{ display: 'grid', gap: 'var(--space-5)' }}>
              <div className="routes-grid">
                <div className="surface-card">
                  <span className="eyebrow">Documentos</span>
                  <p className="admin-stat-num">{publishedDocs}</p>
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
                    Publicados en portal-documents ({docs.length} totales)
                  </span>
                </div>
                <div className="surface-card">
                  <span className="eyebrow">Calendario</span>
                  <p className="admin-stat-num">{activities.length}</p>
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
                    Actividades y eventos en tiempo real
                  </span>
                </div>
                <div className="surface-card">
                  <span className="eyebrow">Herbario Digital</span>
                  <p className="admin-stat-num">{live.herbarium.length}</p>
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
                    Especies con foto real editables
                  </span>
                </div>
                <div className="surface-card">
                  <span className="eyebrow">Consultas</span>
                  <p className="admin-stat-num">{pendingInq}</p>
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
                    Pendientes ({inquiries.length} totales) · {tplCount} plantillas PDF
                  </span>
                </div>
              </div>

              <div className="surface-card" style={{ display: 'grid', gap: '0.75rem' }}>
                <span className="eyebrow">Control total en tiempo real</span>
                <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: 'var(--text-sm)' }}>
                  Cualquier cambio que guardes en <strong>Portada / Atlas / FAQ</strong>,{' '}
                  <strong>Calendario</strong>, <strong>Herbario</strong>, <strong>Documentos</strong>,{' '}
                  <strong>Videos y Avisos</strong>, <strong>Centros</strong> o <strong>Fuentes</strong>{' '}
                  se publica al instante para los ciudadanos sin necesidad de recompilar la página.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <button type="button" className="btn btn-primary" onClick={() => setTab('calendar')}>+ Nueva actividad</button>
                  <button type="button" className="btn btn-secondary" onClick={() => setTab('docs')}>+ Subir PDF</button>
                  <button type="button" className="btn btn-secondary" onClick={() => setTab('herbarium')}>Editar Herbario</button>
                  <button type="button" className="btn btn-secondary" onClick={() => setTab('site')}>Editar Portada</button>
                </div>
              </div>
            </div>
          )}

          {tab === 'site' && (
            <AdminSiteAtlasFaqPanel
              contentItems={allContent}
              siteSettings={live.siteSettings}
              onRefresh={() => void loadWorkspaceData()}
              notify={notify}
            />
          )}

          {tab === 'calendar' && (
            <AdminCalendarPanel
              activities={activities}
              onRefresh={() => void loadWorkspaceData()}
              notify={notify}
            />
          )}

          {tab === 'herbarium' && (
            <AdminHerbariumPanel
              contentItems={allContent}
              onRefresh={() => void loadWorkspaceData()}
              notify={notify}
            />
          )}

          {tab === 'studio' && (
            <PdfTemplateStudio
              userId={session.userId}
              role={session.role}
              onPublished={() => void loadWorkspaceData()}
            />
          )}

          {tab === 'docs' && (
            <AdminDocumentsPanel
              docs={docs}
              userId={session.userId}
              onChanged={() => void loadWorkspaceData()}
            />
          )}

          {tab === 'content' && (
            <AdminContentPanel
              activities={actRows}
              videos={videos}
              notices={notices}
              userId={session.userId}
              onChanged={() => void loadWorkspaceData()}
            />
          )}

          {tab === 'centers' && (
            <AdminCentersPanel
              centers={centers}
              onRefresh={() => void loadWorkspaceData()}
              notify={notify}
            />
          )}

          {tab === 'inquiries' && (
            <AdminInquiriesPanel
              inquiries={inquiries}
              onChanged={() => void loadWorkspaceData()}
            />
          )}

          {tab === 'sources' && (
            <AdminSourcesPanel
              sources={sources}
              onChanged={() => void loadWorkspaceData()}
            />
          )}

          {tab === 'users' && (
            <AdminUsersPanel
              profiles={profiles}
              currentRole={session.role}
              onChanged={() => void loadWorkspaceData()}
            />
          )}

          {tab === 'activity' && <AdminAuditPanel logs={logs} />}
        </div>
      </div>
    );
  }

  return (
    <div className="admin-shell">
      <main className="admin-card" aria-labelledby="admin-login-title">
        <div className="admin-brand-head">
          <span className="eyebrow">
            <Lock size={12} aria-hidden="true" style={{ display: 'inline', marginRight: 4 }} />
            Área de Medicina Tradicional · /admin
          </span>
          <h1 id="admin-login-title" style={{ fontSize: 'var(--text-xl)' }}>
            Panel SEDES Santa Cruz
          </h1>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-secondary)' }}>
            Acceso privado del Área de Medicina Tradicional – SEDES Santa Cruz, verificado por
            Supabase Auth y roles en base de datos.
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div className="status-banner" data-tone="warning" role="status">
            <ShieldAlert size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              <strong>Base de datos sin conectar:</strong> agrega <code>VITE_SUPABASE_URL</code> y{' '}
              <code>VITE_SUPABASE_ANON_KEY</code> en las variables de compilación del servidor
              (Cloudflare) y vuelve a compilar.
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="status-banner" data-tone="danger" role="alert">
            <span>{errorMsg}</span>
          </div>
        )}

        <form className="admin-form" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="admin-email">Correo institucional</label>
            <input
              id="admin-email"
              name="email"
              type="email"
              className="input"
              autoComplete="username"
              placeholder="usuario@sedescz.gob.bo"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="admin-password">Contraseña</label>
            <div className="password-wrap">
              <input
                id="admin-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                className="input"
                autoComplete="current-password"
                placeholder="Tu contraseña segura"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="password-toggle"
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Verificando…' : 'Iniciar sesión segura'}
          </button>
        </form>

        <div style={{ textAlign: 'center', borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem' }}>
          <Link to="/" className="btn btn-ghost">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Volver al portal público</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
