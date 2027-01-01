import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { fetchStoreData } from './lib/api';
import { DEFAULT_STORE_DATA } from './lib/defaults';
import { readCookiePreferences } from './lib/legal';
import { applyThemeToDocument, getEffectiveTheme, isColorDark } from './lib/theme';
import { AdminPage } from './pages/AdminPage';
import { Storefront } from './pages/Storefront';
import type { CartItem, Product, ProductVariant, StoreData, ThemeConfig } from './types';

const CART_STORAGE_KEY = 'colchones_aj_cart_v1';
const THEME_PREF_KEY = 'colchones_aj_dark_pref_v1';

function detectAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hash.startsWith('#/admin') ||
    window.location.pathname.endsWith('/admin')
  );
}

export function App() {
  const [data, setData] = useState<StoreData>(DEFAULT_STORE_DATA);
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(detectAdminRoute);
  const [previewTheme, setPreviewTheme] = useState<ThemeConfig | null>(null);
  const [darkOverride, setDarkOverride] = useState<boolean | null>(() => {
    try {
      const consent = readCookiePreferences();
      if (!consent?.preferences) return null;
      const saved = localStorage.getItem(THEME_PREF_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return null;
    } catch {
      return null;
    }
  });
  const [toast, setToast] = useState<{ message: string; isError: boolean } | null>(null);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const showToast = useCallback((message: string, isError = false) => {
    setToast({ message, isError });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Persist cart (essential storage)
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  // Sync route changes
  useEffect(() => {
    const sync = () => setIsAdminRoute(detectAdminRoute());
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);

  // Load live data from Supabase
  useEffect(() => {
    let active = true;
    fetchStoreData(false)
      .then((fresh) => {
        if (active) setData(fresh);
      })
      .catch(() => {
        // Keep graceful defaults if network/DB unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  // Apply dynamic CSS theme variables
  const baseTheme = previewTheme ?? data.settings.theme;
  const effectiveTheme = getEffectiveTheme(baseTheme, previewTheme ? null : darkOverride);

  useEffect(() => {
    applyThemeToDocument(effectiveTheme);
  }, [effectiveTheme]);

  const navigateTo = (admin: boolean) => {
    if (admin) {
      window.location.hash = '#/admin';
    } else {
      setPreviewTheme(null);
      const basePath = window.location.pathname.endsWith('/admin')
        ? import.meta.env.BASE_URL || '/'
        : window.location.pathname;
      window.history.replaceState({}, '', basePath);
    }
    setIsAdminRoute(admin);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (
    product: Product,
    variant: ProductVariant | null,
    quantity: number
  ) => {
    const key = variant ? `${product.id}::${variant.id}` : product.id;
    const unitPrice = variant ? variant.price : product.price;
    const images = product.product_images ?? [];
    const primaryImage = images.find((i) => i.is_primary) ?? images[0];

    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          variantId: variant?.id ?? null,
          name: product.name,
          variantLabel: variant?.label ?? null,
          unitPrice,
          imageUrl: primaryImage?.url ?? null,
          quantity,
        },
      ];
    });
    showToast(`Agregado: ${product.name}${variant ? ` (${variant.label})` : ''}`);
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.key === key ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const handleClearCart = () => setCart([]);

  const handleToggleDark = () => {
    const nextDark = !isColorDark(effectiveTheme.bg);
    setDarkOverride(nextDark);
    try {
      const consent = readCookiePreferences();
      if (consent?.preferences) {
        localStorage.setItem(THEME_PREF_KEY, nextDark ? 'dark' : 'light');
      } else {
        localStorage.removeItem(THEME_PREF_KEY);
      }
    } catch {
      // ignore storage errors
    }
  };

  return (
    <ErrorBoundary>
      {isAdminRoute ? (
        <AdminPage
          data={data}
          onDataChange={setData}
          onPreviewTheme={(t) => setPreviewTheme(t)}
          onBackToStore={() => navigateTo(false)}
          onToast={showToast}
        />
      ) : (
        <Storefront
          data={data}
          effectiveTheme={effectiveTheme}
          cart={cart}
          onAddToCart={handleAddToCart}
          onUpdateQty={handleUpdateQty}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onToggleDark={handleToggleDark}
          onOpenAdmin={() => navigateTo(true)}
          onToast={showToast}
        />
      )}

      {toast && (
        <div
          className={`toast ${toast.isError ? 'error' : ''}`}
          role="status"
          aria-live="polite"
        >
          {toast.message}
        </div>
      )}
    </ErrorBoundary>
  );
}

export default App;
