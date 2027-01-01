import type { Session } from '@supabase/supabase-js';
import {
  ArrowLeft,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Megaphone,
  Package,
  Palette,
  Scale,
  Settings,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { AdminContentTab } from '../components/admin/AdminContentTab';
import { AdminLegalTab } from '../components/admin/AdminLegalTab';
import { AdminOrdersTab } from '../components/admin/AdminOrdersTab';
import { AdminProductsTab } from '../components/admin/AdminProductsTab';
import { AdminSecurityTab } from '../components/admin/AdminSecurityTab';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab';
import { AdminThemeTab } from '../components/admin/AdminThemeTab';
import { checkIsAdmin, fetchStoreData } from '../lib/api';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { SiteSettings, StoreData, ThemeConfig } from '../types';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'promotions'
  | 'categories'
  | 'theme'
  | 'settings'
  | 'legal'
  | 'security'
  | 'extras';

interface AdminPageProps {
  data: StoreData;
  onDataChange: (data: StoreData) => void;
  onPreviewTheme: (theme: ThemeConfig) => void;
  onBackToStore: () => void;
  onToast: (message: string, isError?: boolean) => void;
}

export function AdminPage({
  data,
  onDataChange,
  onPreviewTheme,
  onBackToStore,
  onToast,
}: AdminPageProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [tab, setTab] = useState<AdminTab>('overview');
  const [adminData, setAdminData] = useState<StoreData>(data);

  const refreshAdminData = async () => {
    try {
      const fresh = await fetchStoreData(true);
      setAdminData(fresh);
      onDataChange(fresh);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error cargando datos.', true);
    }
  };

  useEffect(() => {
    document.title = `Panel Admin — ${data.settings.business_name}`;
  }, [data.settings.business_name]);

  useEffect(() => {
    if (!supabase) {
      setCheckingAuth(false);
      return;
    }

    let mounted = true;

    const verify = async (nextSession: Session | null) => {
      if (!mounted) return;
      setSession(nextSession);
      if (nextSession?.user) {
        const ok = await checkIsAdmin(nextSession.user.id);
        if (!mounted) return;
        setIsAdmin(ok);
        if (ok) {
          const fresh = await fetchStoreData(true);
          if (mounted) {
            setAdminData(fresh);
            onDataChange(fresh);
          }
        }
      } else {
        setIsAdmin(false);
      }
      if (mounted) setCheckingAuth(false);
    };

    void supabase.auth.getSession().then(({ data: res }) => verify(res.session));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void verify(nextSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setAuthError('Supabase no está configurado en las variables de entorno.');
      return;
    }
    setAuthError(null);
    setSigningIn(true);
    try {
      const { data: authRes, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) {
        setAuthError('Correo o contraseña incorrectos.');
        return;
      }
      if (authRes.user) {
        const ok = await checkIsAdmin(authRes.user.id);
        if (!ok) {
          await supabase.auth.signOut();
          setAuthError('Esta cuenta no tiene permisos de administrador.');
          return;
        }
        setIsAdmin(true);
        setPassword('');
        await refreshAdminData();
        onToast('Bienvenido al panel de administración.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleLogout = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setIsAdmin(false);
    onToast('Sesión cerrada.');
  };

  const handleSettingsSaved = (settings: SiteSettings) => {
    const next = { ...adminData, settings };
    setAdminData(next);
    onDataChange(next);
    onPreviewTheme(settings.theme);
  };

  if (checkingAuth) {
    return (
      <div className="admin-auth-page">
        <p style={{ color: 'var(--color-text-muted)' }}>Verificando acceso…</p>
      </div>
    );
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="admin-auth-page">
        <div className="admin-auth-card">
          <h1>Configura Supabase</h1>
          <p className="admin-auth-subtitle">
            Agrega <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> en
            tu archivo <code>.env</code> (o en tu plataforma de despliegue) para activar el panel.
          </p>
          <button type="button" className="btn btn-secondary" onClick={onBackToStore}>
            <ArrowLeft size={16} />
            Volver a la tienda
          </button>
        </div>
      </div>
    );
  }

  if (!session || !isAdmin) {
    return (
      <div className="admin-auth-page">
        <div className="admin-auth-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--color-text-muted)' }}>
            <Lock size={18} />
            <span style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              Acceso restringido
            </span>
          </div>
          <h1>Panel de {data.settings.business_name}</h1>
          <p className="admin-auth-subtitle">
            Inicia sesión con tu cuenta de administrador para editar productos, fotos, promociones y
            colores de toda la página.
          </p>

          {authError && <div className="admin-alert">{authError}</div>}

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
            <div className="field">
              <label htmlFor="admin-email">Correo electrónico</label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                placeholder="tu-correo@ejemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="admin-password">Contraseña</label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary btn-lg" disabled={signingIn}>
              {signingIn ? 'Ingresando…' : 'Iniciar sesión'}
            </button>
          </form>

          <button type="button" className="btn btn-ghost btn-sm" onClick={onBackToStore}>
            <ArrowLeft size={15} />
            Volver a la tienda
          </button>
        </div>
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard; count?: number }[] = [
    { id: 'overview', label: 'Resumen', icon: LayoutDashboard },
    { id: 'orders', label: 'Pedidos', icon: ShoppingBag },
    { id: 'products', label: 'Productos', icon: Package, count: adminData.products.length },
    { id: 'promotions', label: 'Promociones', icon: Megaphone, count: adminData.promotions.length },
    { id: 'categories', label: 'Categorías', icon: FolderKanban, count: adminData.categories.length },
    { id: 'theme', label: 'Colores y estilo', icon: Palette },
    { id: 'settings', label: 'Negocio y textos', icon: Settings },
    { id: 'legal', label: 'Legal y cumplimiento', icon: Scale },
    { id: 'extras', label: 'Beneficios y FAQ', icon: Sparkles },
    { id: 'security', label: 'Seguridad y clave', icon: KeyRound },
  ];

  const activePromos = adminData.promotions.filter((p) => p.is_active).length;
  const visibleProducts = adminData.products.filter((p) => p.is_active).length;
  const totalPhotos = adminData.products.reduce(
    (sum, p) => sum + (p.product_images?.length ?? 0),
    0
  );

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">
          <div className="brand-mark" style={{ width: 34, height: 34, fontSize: '0.95rem' }}>
            {adminData.settings.business_name.slice(0, 2).toUpperCase()}
          </div>
          <div className="brand-text">
            <span className="brand-name" style={{ fontSize: '1.02rem' }}>
              {adminData.settings.business_name}
            </span>
            <span className="brand-tagline">Panel editable</span>
          </div>
        </div>

        <nav className="admin-nav" aria-label="Secciones del panel">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`admin-nav-btn ${tab === item.id ? 'active' : ''}`}
                onClick={() => setTab(item.id)}
              >
                <span className="admin-nav-btn-left">
                  <Icon size={17} />
                  <span>{item.label}</span>
                </span>
                {item.count !== undefined && (
                  <span className="admin-nav-count">{item.count}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="admin-sidebar-footer">
          <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', paddingInline: '0.4rem', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {session.user.email}
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onBackToStore}>
            <ArrowLeft size={14} />
            Ver tienda
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
            <LogOut size={14} />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <div className="admin-topbar">
          <div>
            <h1>{navItems.find((n) => n.id === tab)?.label}</h1>
            <p>Los cambios se reflejan de inmediato en tu tienda pública.</p>
          </div>
        </div>

        {tab === 'overview' && (
          <>
            <div className="admin-stats">
              <div className="stat-card">
                <span className="stat-label">Productos visibles</span>
                <span className="stat-value">
                  {visibleProducts} / {adminData.products.length}
                </span>
              </div>
              <div className="stat-card">
                <span className="stat-label">Fotos cargadas</span>
                <span className="stat-value">{totalPhotos}</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">Promociones activas</span>
                <span className="stat-value">{activePromos}</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">WhatsApp pedidos</span>
                <span className="stat-value" style={{ fontSize: '1.25rem', paddingTop: '0.45rem' }}>
                  {adminData.settings.phone_display}
                </span>
              </div>
            </div>

            <div className="admin-card">
              <h2>Accesos rápidos</h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setTab('products')}>
                  <Package size={15} />
                  Gestionar productos y fotos
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setTab('promotions')}>
                  <Megaphone size={15} />
                  Editar promoción del día
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setTab('theme')}>
                  <Palette size={15} />
                  Cambiar colores de la página
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setTab('orders')}>
                  <ShoppingBag size={15} />
                  Ver pedidos recibidos
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setTab('settings')}>
                  <Settings size={15} />
                  Cambiar negocio / WhatsApp
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setTab('legal')}>
                  <Scale size={15} />
                  Políticas legales y cookies
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setTab('security')}>
                  <KeyRound size={15} />
                  Cambiar contraseña
                </button>
              </div>
            </div>
          </>
        )}

        {tab === 'orders' && <AdminOrdersTab settings={adminData.settings} onToast={onToast} />}

        {tab === 'products' && (
          <AdminProductsTab
            products={adminData.products}
            categories={adminData.categories}
            settings={adminData.settings}
            onRefresh={refreshAdminData}
            onToast={onToast}
          />
        )}

        {tab === 'promotions' && (
          <AdminContentTab
            section="promotions"
            data={adminData}
            onRefresh={refreshAdminData}
            onToast={onToast}
          />
        )}

        {tab === 'categories' && (
          <AdminContentTab
            section="categories"
            data={adminData}
            onRefresh={refreshAdminData}
            onToast={onToast}
          />
        )}

        {tab === 'extras' && (
          <AdminContentTab
            section="extras"
            data={adminData}
            onRefresh={refreshAdminData}
            onToast={onToast}
          />
        )}

        {tab === 'theme' && (
          <AdminThemeTab
            settings={adminData.settings}
            onPreviewTheme={onPreviewTheme}
            onSaved={handleSettingsSaved}
            onToast={onToast}
          />
        )}

        {tab === 'settings' && (
          <AdminSettingsTab
            settings={adminData.settings}
            onSaved={handleSettingsSaved}
            onToast={onToast}
          />
        )}

        {tab === 'legal' && (
          <AdminLegalTab
            settings={adminData.settings}
            onSaved={handleSettingsSaved}
            onToast={onToast}
          />
        )}

        {tab === 'security' && (
          <AdminSecurityTab
            userEmail={session.user.email ?? data.settings.email}
            onToast={onToast}
          />
        )}
      </main>
    </div>
  );
}
