import {
  ChevronDown,
  ChevronUp,
  Images,
  Lock,
  MessageCircle,
  Moon,
  Search,
  ShoppingBag,
  Star,
  Sun,
  Tag,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AiChatWidget } from '../components/AiChatWidget';
import { CartDrawer } from '../components/CartDrawer';
import { CookieBanner } from '../components/CookieBanner';
import { DynamicIcon } from '../components/DynamicIcon';
import { LegalModal } from '../components/LegalModal';
import { ProductModal } from '../components/ProductModal';
import { PromoPopup } from '../components/PromoPopup';
import {
  buildWhatsappUrl,
  formatCurrency,
  getDiscountPercent,
  resolveAssetUrl,
} from '../lib/format';
import {
  readCookiePreferences,
  saveCookiePreferences,
  type CookiePreferences,
  type LegalTabId,
} from '../lib/legal';
import { isColorDark } from '../lib/theme';
import type {
  CartItem,
  Product,
  ProductVariant,
  StoreData,
  ThemeConfig,
} from '../types';

interface StorefrontProps {
  data: StoreData;
  effectiveTheme: ThemeConfig;
  cart: CartItem[];
  onAddToCart: (product: Product, variant: ProductVariant | null, quantity: number) => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  onToggleDark: () => void;
  onOpenAdmin: () => void;
  onToast: (message: string, isError?: boolean) => void;
}

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'newest';

export function Storefront({
  data,
  effectiveTheme,
  cart,
  onAddToCart,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onToggleDark,
  onOpenAdmin,
  onToast,
}: StorefrontProps) {
  const { settings, promotions, categories, products, benefits, faqs, testimonials } = data;
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<LegalTabId | null>(null);
  const [cookiePrefs, setCookiePrefs] = useState<CookiePreferences | null>(() =>
    readCookiePreferences()
  );
  const [cookiePrefsOpen, setCookiePrefsOpen] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string | null>(faqs[0]?.id ?? null);
  const [popupDismissed, setPopupDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('aj_promo_dismissed') === '1';
    } catch {
      return false;
    }
  });

  const isDark = isColorDark(effectiveTheme.bg);
  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const activeBarPromo = promotions.find(
    (p) => p.is_active && (p.placement === 'bar' || p.placement === 'both')
  );
  const activeBannerPromo = promotions.find(
    (p) => p.is_active && (p.placement === 'banner' || p.placement === 'both')
  );
  const activePopupPromo = promotions.find(
    (p) => p.is_active && (p.placement === 'popup' || p.placement === 'both')
  );

  // Show popup once per session if explicitly set to 'popup' (or not dismissed)
  const shouldShowPopup = Boolean(
    activePopupPromo && activePopupPromo.placement === 'popup' && !popupDismissed
  );

  useEffect(() => {
    document.title = `${settings.business_name} — ${settings.tagline || 'Tienda online'}`;
  }, [settings.business_name, settings.tagline]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.category_id !== selectedCategory) return false;
      if (!query) return true;
      return (
        p.name.toLowerCase().includes(query) ||
        p.short_description.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query) ||
        p.sku.toLowerCase().includes(query)
      );
    });

    const getMinPrice = (p: Product) => {
      const variants = p.product_variants ?? [];
      if (variants.length === 0) return p.price;
      return Math.min(...variants.map((v) => v.price));
    };

    const sorted = [...list];
    switch (sortBy) {
      case 'price_asc':
        sorted.sort((a, b) => getMinPrice(a) - getMinPrice(b));
        break;
      case 'price_desc':
        sorted.sort((a, b) => getMinPrice(b) - getMinPrice(a));
        break;
      case 'newest':
        sorted.sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''));
        break;
      default:
        sorted.sort(
          (a, b) =>
            Number(b.is_featured) - Number(a.is_featured) || a.sort_order - b.sort_order
        );
    }
    return sorted;
  }, [products, search, selectedCategory, sortBy]);

  const fmt = (n: number) =>
    formatCurrency(n, settings.currency_code, settings.currency_symbol);

  const initials = settings.business_name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="storefront-root">
      <a href="#catalogo" className="skip-link">
        Saltar al catálogo de productos
      </a>

      {/* Announcement Bar */}
      {activeBarPromo && (
        <div
          className="announcement-bar"
          style={{
            backgroundColor: activeBarPromo.bg_color || undefined,
            color: activeBarPromo.text_color || undefined,
          }}
        >
          <Tag size={14} />
          <span>
            {activeBarPromo.badge_text &&
            !activeBarPromo.title
              .toLowerCase()
              .startsWith(activeBarPromo.badge_text.toLowerCase()) ? (
              <>
                <strong>{activeBarPromo.badge_text}:</strong> {activeBarPromo.title}
              </>
            ) : (
              <strong>{activeBarPromo.title}</strong>
            )}
          </span>
          {activeBarPromo.discount_code && (
            <span className="announcement-code">{activeBarPromo.discount_code}</span>
          )}
          {activeBarPromo.cta_label && (
            <a href={activeBarPromo.cta_link || '#catalogo'} className="announcement-link">
              {activeBarPromo.cta_label}
            </a>
          )}
        </div>
      )}

      {/* Header */}
      <header className="site-header">
        <div className="container header-inner">
          <a href="#inicio" className="brand">
            <div className="brand-mark">
              {settings.logo_url ? (
                <img src={resolveAssetUrl(settings.logo_url)} alt={settings.business_name} />
              ) : (
                initials || 'AJ'
              )}
            </div>
            <div className="brand-text">
              <span className="brand-name">{settings.business_name}</span>
              {settings.tagline && <span className="brand-tagline">{settings.tagline}</span>}
            </div>
          </a>

          <nav className="header-nav" aria-label="Navegación principal">
            <a href="#catalogo">Catálogo</a>
            {activeBannerPromo && <a href="#promocion">Promoción</a>}
            {settings.about_title && <a href="#nosotros">Nosotros</a>}
            {faqs.length > 0 && <a href="#preguntas">Preguntas</a>}
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={onToggleDark}
              aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              title={isDark ? 'Modo claro' : 'Modo oscuro'}
            >
              {isDark ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={onOpenAdmin}
              aria-label="Panel de administración"
              title="Administrar tienda"
            >
              <Lock size={16} />
            </button>

            <button
              type="button"
              id="open-cart-btn"
              className="cart-trigger"
              onClick={() => setCartOpen(true)}
              aria-label={`Abrir carrito (${totalCartItems} artículos)`}
            >
              <ShoppingBag size={17} />
              <span className="cart-label">Carrito</span>
              <span className="cart-count">{totalCartItems}</span>
            </button>
          </div>
        </div>
      </header>

      <main id="inicio">
        {/* Hero */}
        <section className="hero-section">
          <div className="container hero-grid">
            <div className="hero-copy">
              {settings.hero_badge && <span className="hero-eyebrow">{settings.hero_badge}</span>}
              <h1 className="hero-title">{settings.hero_title}</h1>
              <p className="hero-subtitle">{settings.hero_subtitle}</p>
              <div className="hero-actions">
                <a href="#catalogo" className="btn btn-primary btn-lg">
                  {settings.hero_cta_label || 'Explorar catálogo'}
                </a>
                {activeBannerPromo && (
                  <a href="#promocion" className="btn btn-secondary btn-lg">
                    <Tag size={17} />
                    {settings.hero_secondary_cta_label || 'Ver promoción del día'}
                  </a>
                )}
              </div>
            </div>

            <div className="hero-media">
              <img
                src={resolveAssetUrl(settings.hero_image_url || '/images/hero-bedroom.jpg')}
                alt={settings.business_name}
              />
            </div>
          </div>
        </section>

        {/* Daily Promotion Banner */}
        {activeBannerPromo && (
          <section id="promocion" className="promo-section">
            <div className="container">
              <div className="promo-card">
                <div className="promo-content">
                  <span className="badge badge-accent">
                    <Tag size={12} />
                    {activeBannerPromo.badge_text || 'Promoción del día'}
                  </span>
                  <h2 className="promo-title">{activeBannerPromo.title}</h2>
                  <p className="promo-message">{activeBannerPromo.message}</p>
                  <div className="promo-meta">
                    <a
                      href={activeBannerPromo.cta_link || '#catalogo'}
                      className="btn btn-primary"
                    >
                      {activeBannerPromo.cta_label || 'Ver oferta'}
                    </a>
                    {activeBannerPromo.discount_code && (
                      <div className="promo-code-box">
                        <span>Menciona:</span>
                        <strong>{activeBannerPromo.discount_code}</strong>
                      </div>
                    )}
                  </div>
                </div>
                {activeBannerPromo.image_url && (
                  <div className="promo-media">
                    <img src={resolveAssetUrl(activeBannerPromo.image_url)} alt={activeBannerPromo.title} />
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Benefits */}
        {benefits.length > 0 && (
          <section className="benefits-section" aria-label="Ventajas de comprar con nosotros">
            <div className="container benefits-grid">
              {benefits.map((b) => (
                <article key={b.id} className="benefit-card">
                  <div className="benefit-icon">
                    <DynamicIcon name={b.icon} size={19} />
                  </div>
                  <h3>{b.title}</h3>
                  <p>{b.description}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Catalog */}
        <section id="catalogo" className="section">
          <div className="container">
            <div className="section-header">
              <div>
                <p className="section-kicker">Catálogo</p>
                <h2 className="section-title">Productos disponibles</h2>
              </div>
              <p style={{ fontSize: '0.88rem', color: 'var(--color-text-muted)' }}>
                {filteredProducts.length}{' '}
                {filteredProducts.length === 1 ? 'producto' : 'productos'}
              </p>
            </div>

            <div className="catalog-toolbar">
              <div className="search-box">
                <Search size={17} />
                <input
                  id="catalog-search"
                  type="search"
                  className="search-input"
                  placeholder="Buscar por nombre, característica o referencia…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <select
                id="catalog-sort"
                className="sort-select"
                aria-label="Ordenar productos"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
              >
                <option value="featured">Ordenar: Destacados</option>
                <option value="price_asc">Precio: menor a mayor</option>
                <option value="price_desc">Precio: mayor a menor</option>
                <option value="newest">Más recientes</option>
              </select>
            </div>

            {categories.length > 0 && (
              <div className="category-pills" role="tablist" aria-label="Filtrar por categoría">
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === 'all'}
                  className={`category-pill ${selectedCategory === 'all' ? 'active' : ''}`}
                  onClick={() => setSelectedCategory('all')}
                >
                  Todos
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={selectedCategory === cat.id}
                    className={`category-pill ${selectedCategory === cat.id ? 'active' : ''}`}
                    onClick={() => setSelectedCategory(cat.id)}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            )}

            {filteredProducts.length === 0 ? (
              <div className="empty-state">
                <p style={{ fontWeight: 600, color: 'var(--color-text)', marginBottom: '0.35rem' }}>
                  No encontramos productos con ese filtro
                </p>
                <p style={{ fontSize: '0.88rem', marginBottom: '1rem' }}>
                  Prueba con otra palabra clave o vuelve a ver todo el catálogo.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setSearch('');
                    setSelectedCategory('all');
                  }}
                >
                  Limpiar filtros
                </button>
              </div>
            ) : (
              <div className="products-grid">
                {filteredProducts.map((product) => {
                  const images = product.product_images ?? [];
                  const primaryImage = images.find((i) => i.is_primary) ?? images[0];
                  const variants = product.product_variants ?? [];
                  const minVariant =
                    variants.length > 0
                      ? [...variants].sort((a, b) => a.price - b.price)[0]
                      : null;
                  const displayPrice = minVariant ? minVariant.price : product.price;
                  const displayCompare = minVariant
                    ? minVariant.compare_at_price
                    : product.compare_at_price;
                  const discount = getDiscountPercent(displayPrice, displayCompare);
                  const catName = product.category_id
                    ? categoryMap.get(product.category_id)
                    : undefined;

                  return (
                    <article key={product.id} className="product-card">
                      <div
                        className="product-media"
                        onClick={() => setActiveProduct(product)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') setActiveProduct(product);
                        }}
                        aria-label={`Ver detalles y galería de ${product.name}`}
                      >
                        <div className="product-badges">
                          {!product.in_stock && <span className="badge badge-soldout">Agotado</span>}
                          {product.in_stock && discount && (
                            <span className="badge badge-accent">-{discount}%</span>
                          )}
                          {product.badge && <span className="badge badge-dark">{product.badge}</span>}
                        </div>

                        {primaryImage ? (
                          <img
                            src={resolveAssetUrl(primaryImage.url)}
                            alt={primaryImage.alt || product.name}
                            loading="lazy"
                          />
                        ) : (
                          <span style={{ color: 'var(--color-text-muted)', fontSize: '0.84rem' }}>
                            Sin foto
                          </span>
                        )}

                        {images.length > 1 && (
                          <span className="product-photo-count">
                            <Images size={12} />
                            {images.length} fotos
                          </span>
                        )}
                      </div>

                      <div className="product-body">
                        {catName && <span className="product-cat">{catName}</span>}
                        <h3 className="product-title">
                          <button
                            type="button"
                            className="product-title-btn"
                            onClick={() => setActiveProduct(product)}
                          >
                            {product.name}
                          </button>
                        </h3>
                        <p className="product-desc">{product.short_description}</p>
                        {variants.length > 0 && (
                          <p className="product-variants-hint">
                            {variants.length}{' '}
                            {variants.length === 1 ? 'opción disponible' : 'opciones disponibles'}
                          </p>
                        )}

                        <div className="product-footer">
                          <div className="price-stack">
                            {variants.length > 1 && <span className="price-prefix">Desde</span>}
                            <span className="price-current">{fmt(displayPrice)}</span>
                            {displayCompare && displayCompare > displayPrice && (
                              <span className="price-compare">{fmt(displayCompare)}</span>
                            )}
                          </div>

                          {variants.length > 0 ? (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => setActiveProduct(product)}
                            >
                              Ver opciones
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={!product.in_stock}
                              onClick={() => onAddToCart(product, null, 1)}
                            >
                              <ShoppingBag size={14} />
                              {product.in_stock ? 'Agregar' : 'Agotado'}
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* About */}
        {settings.about_title && (
          <section id="nosotros" className="section">
            <div className="container">
              <div className="about-panel">
                <div>
                  <p className="section-kicker">Sobre nosotros</p>
                  <h2>{settings.about_title}</h2>
                </div>
                <p>{settings.about_body}</p>
              </div>
            </div>
          </section>
        )}

        {/* Testimonials */}
        {testimonials.length > 0 && (
          <section id="opiniones" className="section">
            <div className="container">
              <div className="section-header">
                <div>
                  <p className="section-kicker">Clientes satisfechos</p>
                  <h2 className="section-title">Opiniones reales</h2>
                </div>
                {settings.reviews_disclaimer && (
                  <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', maxWidth: '40ch' }}>
                    {settings.reviews_disclaimer}
                  </p>
                )}
              </div>
              <div className="testimonials-grid">
                {testimonials.map((t) => (
                  <article key={t.id} className="testimonial-card">
                    <div className="stars" aria-label={`${t.rating} de 5 estrellas`}>
                      {Array.from({ length: t.rating }).map((_, idx) => (
                        <Star key={idx} size={15} fill="currentColor" aria-hidden="true" />
                      ))}
                    </div>
                    <p className="testimonial-comment">“{t.comment}”</p>
                    <p className="testimonial-author">
                      <strong>{t.author_name}</strong>
                      {t.author_location ? ` · ${t.author_location}` : ''}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* FAQs */}
        {faqs.length > 0 && (
          <section id="preguntas" className="section">
            <div className="container">
              <div className="section-header">
                <div>
                  <p className="section-kicker">Ayuda rápida</p>
                  <h2 className="section-title">Preguntas frecuentes</h2>
                </div>
              </div>
              <div className="faq-list">
                {faqs.map((faq) => {
                  const isOpen = openFaqId === faq.id;
                  return (
                    <div key={faq.id} className="faq-item">
                      <button
                        type="button"
                        className="faq-question"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      >
                        <span>{faq.question}</span>
                        {isOpen ? (
                          <ChevronUp size={18} aria-hidden="true" />
                        ) : (
                          <ChevronDown size={18} aria-hidden="true" />
                        )}
                      </button>
                      {isOpen && <div className="faq-answer">{faq.answer}</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid footer-grid-4">
            <div>
              <p className="footer-brand">{settings.legal_name || settings.business_name}</p>
              <p className="footer-muted">{settings.tagline}</p>
              {settings.tax_id && (
                <p className="footer-muted" style={{ marginTop: '0.4rem', fontSize: '0.82rem' }}>
                  NIT / ID: {settings.tax_id}
                </p>
              )}
              {(settings.instagram_url || settings.facebook_url || settings.tiktok_url) && (
                <div className="footer-socials">
                  {settings.instagram_url && (
                    <a
                      href={settings.instagram_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="footer-social-link"
                    >
                      Instagram
                    </a>
                  )}
                  {settings.facebook_url && (
                    <a
                      href={settings.facebook_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="footer-social-link"
                    >
                      Facebook
                    </a>
                  )}
                  {settings.tiktok_url && (
                    <a
                      href={settings.tiktok_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="footer-social-link"
                    >
                      TikTok
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="footer-col">
              <h4>Contacto</h4>
              <div className="footer-list">
                <a
                  href={buildWhatsappUrl(
                    settings.whatsapp_number,
                    `Hola ${settings.business_name}, quiero más información.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  WhatsApp: {settings.phone_display}
                </a>
                {settings.email && <a href={`mailto:${settings.email}`}>{settings.email}</a>}
                {settings.address && <span>{settings.address}</span>}
                <span>
                  {settings.city && settings.city !== settings.country
                    ? `${settings.city}, `
                    : ''}
                  {settings.country || 'Colombia'}
                </span>
                {settings.schedule && <span>{settings.schedule}</span>}
              </div>
            </div>

            <div className="footer-col">
              <h4>Información legal</h4>
              <div className="footer-list">
                <button type="button" className="footer-link-btn" onClick={() => setLegalTab('privacy')}>
                  Política de privacidad
                </button>
                <button type="button" className="footer-link-btn" onClick={() => setLegalTab('terms')}>
                  Términos y condiciones
                </button>
                <button type="button" className="footer-link-btn" onClick={() => setLegalTab('refunds')}>
                  Cambios y reembolsos
                </button>
                <button type="button" className="footer-link-btn" onClick={() => setLegalTab('cookies')}>
                  Cookies y terceros
                </button>
                <button type="button" className="footer-link-btn" onClick={() => setLegalTab('local')}>
                  Leyes locales e imágenes
                </button>
              </div>
            </div>

            <div className="footer-col">
              <h4>Navegación</h4>
              <div className="footer-list">
                <a href="#catalogo">Catálogo de productos</a>
                <a href="#preguntas">Preguntas frecuentes</a>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => setCookiePrefsOpen(true)}
                >
                  Preferencias de cookies
                </button>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={onOpenAdmin}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                >
                  <Lock size={13} aria-hidden="true" />
                  Acceso administrador
                </button>
              </div>
            </div>
          </div>

          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()} {settings.legal_name || settings.business_name}.{' '}
              {settings.footer_text}
            </span>
            <span>Derechos de imágenes reservados por su titular.</span>
          </div>
        </div>
      </footer>

      {/* Floating AI Assistant Widget */}
      {settings.show_ai_chat !== false && <AiChatWidget data={data} />}

      {/* Floating WhatsApp Button */}
      {settings.show_floating_whatsapp && (
        <a
          href={buildWhatsappUrl(
            settings.whatsapp_number,
            `Hola ${settings.business_name}, quiero recibir asesoría sobre sus productos.`
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="floating-wa"
          aria-label="Escribir por WhatsApp"
        >
          <MessageCircle size={19} aria-hidden="true" />
          <span>WhatsApp</span>
        </a>
      )}

      {/* Product Detail & Gallery Modal */}
      {activeProduct && (
        <ProductModal
          product={activeProduct}
          categoryName={
            activeProduct.category_id ? categoryMap.get(activeProduct.category_id) : undefined
          }
          settings={settings}
          onClose={() => setActiveProduct(null)}
          onAddToCart={(product, variant, qty) => {
            onAddToCart(product, variant, qty);
          }}
          onOpenLegal={(tab) => setLegalTab(tab)}
        />
      )}

      {/* Cart Drawer */}
      {cartOpen && (
        <CartDrawer
          items={cart}
          settings={settings}
          onClose={() => setCartOpen(false)}
          onUpdateQty={onUpdateQty}
          onRemoveItem={onRemoveItem}
          onClearCart={onClearCart}
          onOpenLegal={(tab) => setLegalTab(tab)}
          onToast={onToast}
        />
      )}

      {/* Legal & Compliance Modal */}
      {legalTab && (
        <LegalModal
          settings={settings}
          initialTab={legalTab}
          onClose={() => setLegalTab(null)}
          onOpenCookiePrefs={() => setCookiePrefsOpen(true)}
        />
      )}

      {/* Promo Popup (when configured as popup) */}
      {shouldShowPopup && activePopupPromo && (
        <PromoPopup
          promotion={activePopupPromo}
          onClose={() => {
            setPopupDismissed(true);
            try {
              sessionStorage.setItem('aj_promo_dismissed', '1');
            } catch {
              // ignore storage errors
            }
          }}
        />
      )}

      {/* Cookie Consent Banner */}
      {((settings.show_cookie_banner && !cookiePrefs) || cookiePrefsOpen) && (
        <CookieBanner
          initialPrefs={cookiePrefs}
          forceOpen={cookiePrefsOpen}
          onClose={() => setCookiePrefsOpen(false)}
          onOpenPolicy={() => setLegalTab('cookies')}
          onSave={(prefs) => {
            const saved = saveCookiePreferences(prefs);
            setCookiePrefs(saved);
            setCookiePrefsOpen(false);
            onToast('Preferencias de cookies guardadas.');
          }}
        />
      )}
    </div>
  );
}
