import {
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  X,
  ZoomIn,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useOverlayHistory } from '../hooks/useOverlayHistory';
import {
  buildWhatsappUrl,
  formatCurrency,
  getDiscountPercent,
  resolveAssetUrl,
} from '../lib/format';
import type { LegalTabId } from '../lib/legal';
import type { Product, ProductVariant, SiteSettings } from '../types';
import { Lightbox } from './Lightbox';

interface ProductModalProps {
  product: Product;
  categoryName?: string;
  settings: SiteSettings;
  onClose: () => void;
  onAddToCart: (product: Product, variant: ProductVariant | null, quantity: number) => void;
  onOpenLegal?: (tab: LegalTabId) => void;
}

export function ProductModal({
  product,
  categoryName,
  settings,
  onClose,
  onAddToCart,
  onOpenLegal,
}: ProductModalProps) {
  const images = product.product_images ?? [];
  const variants = product.product_variants ?? [];
  const [imgIndex, setImgIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(() => {
    const firstAvailable = variants.find((v) => v.in_stock);
    return firstAvailable?.id ?? variants[0]?.id ?? null;
  });
  const { requestClose, closeWithoutBack } = useOverlayHistory('product', onClose);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !lightboxOpen) requestClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, requestClose]);

  const activeVariant = variants.find((v) => v.id === selectedVariantId) ?? null;
  const activePrice = activeVariant ? activeVariant.price : product.price;
  const activeCompare = activeVariant ? activeVariant.compare_at_price : product.compare_at_price;
  const discount = getDiscountPercent(activePrice, activeCompare);
  const isAvailable = product.in_stock && (activeVariant ? activeVariant.in_stock : true);
  const activeImg = images[imgIndex];

  const fmt = (n: number) =>
    formatCurrency(n, settings.currency_code, settings.currency_symbol);

  const quickWhatsappMessage = `Hola ${settings.business_name}, tengo una consulta sobre *${product.name}*${
    activeVariant ? ` (${activeVariant.label})` : ''
  } — ${fmt(activePrice)}.`;

  return (
    <>
      <div
        className="modal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
        onClick={requestClose}
      >
        <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="icon-btn modal-close"
            onClick={requestClose}
            aria-label="Cerrar detalle del producto"
          >
            <X size={18} />
          </button>

          <div className="product-modal-grid">
            <div className="gallery-pane">
              <div
                className="gallery-main"
                onClick={() => activeImg && setLightboxOpen(true)}
                title="Haz clic para ver en pantalla completa"
              >
                {activeImg ? (
                  <img src={resolveAssetUrl(activeImg.url)} alt={activeImg.alt || product.name} />
                ) : (
                  <span style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
                    Sin imagen disponible
                  </span>
                )}

                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="gallery-nav prev"
                      onClick={(e) => {
                        e.stopPropagation();
                        setImgIndex((i) => (i - 1 + images.length) % images.length);
                      }}
                      aria-label="Imagen anterior"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      type="button"
                      className="gallery-nav next"
                      onClick={(e) => {
                        e.stopPropagation();
                        setImgIndex((i) => (i + 1) % images.length);
                      }}
                      aria-label="Imagen siguiente"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </>
                )}

                {activeImg && (
                  <span className="gallery-zoom-hint">
                    <ZoomIn size={13} />
                    Ampliar
                  </span>
                )}
              </div>

              {images.length > 1 && (
                <div className="gallery-thumbs">
                  {images.map((img, idx) => (
                    <button
                      key={img.id}
                      type="button"
                      className={`gallery-thumb ${idx === imgIndex ? 'active' : ''}`}
                      onClick={() => setImgIndex(idx)}
                      aria-label={`Ver foto ${idx + 1}`}
                    >
                      <img src={resolveAssetUrl(img.url)} alt={img.alt || `${product.name} ${idx + 1}`} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="product-info-pane">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
                {categoryName && <span className="product-cat">{categoryName}</span>}
                {product.badge && <span className="badge badge-dark">{product.badge}</span>}
                {discount && <span className="badge badge-accent">-{discount}%</span>}
                {!isAvailable && <span className="badge badge-soldout">Agotado</span>}
              </div>

              <h2 id="product-modal-title">{product.name}</h2>

              <div className="modal-price-row">
                <span className="modal-price">{fmt(activePrice)}</span>
                {activeCompare && activeCompare > activePrice && (
                  <span className="price-compare" style={{ fontSize: '1rem' }}>
                    {fmt(activeCompare)}
                  </span>
                )}
              </div>

              {product.sku && (
                <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                  Referencia: {product.sku}
                </span>
              )}

              <p className="modal-description">
                {product.description || product.short_description}
              </p>

              {variants.length > 0 && (
                <div className="variant-group">
                  <span className="variant-label">Selecciona una opción</span>
                  <div className="variant-options">
                    {variants.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        className={`variant-chip ${v.id === activeVariant?.id ? 'active' : ''}`}
                        disabled={!v.in_stock}
                        onClick={() => setSelectedVariantId(v.id)}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', paddingTop: '0.35rem' }}>
                <span className="variant-label">Cantidad</span>
                <div className="qty-control">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Disminuir cantidad"
                  >
                    <Minus size={14} />
                  </button>
                  <span>{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label="Aumentar cantidad"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  disabled={!isAvailable}
                  onClick={() => {
                    onAddToCart(product, activeVariant, quantity);
                    requestClose();
                  }}
                >
                  <ShoppingBag size={18} />
                  {isAvailable
                    ? `Agregar al carrito · ${fmt(activePrice * quantity)}`
                    : 'Producto agotado'}
                </button>

                <a
                  href={buildWhatsappUrl(settings.whatsapp_number, quickWhatsappMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                >
                  <MessageCircle size={17} />
                  Consultar por WhatsApp
                </a>

                {onOpenLegal && (
                  <button
                    type="button"
                    className="inline-link-btn"
                    style={{ alignSelf: 'center', fontSize: '0.8rem', marginTop: '0.15rem' }}
                    onClick={() => {
                      closeWithoutBack();
                      onOpenLegal('refunds');
                    }}
                  >
                    Ver garantía, cambios y devoluciones
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {lightboxOpen && images.length > 0 && (
        <Lightbox
          images={images}
          initialIndex={imgIndex}
          productName={product.name}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </>
  );
}
