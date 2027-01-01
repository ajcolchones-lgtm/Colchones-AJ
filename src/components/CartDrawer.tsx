import { CheckCircle2, MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useOverlayHistory } from '../hooks/useOverlayHistory';
import { createOrderRecord } from '../lib/api';
import {
  buildWhatsappOrderMessage,
  buildWhatsappUrl,
  formatCurrency,
  generateOrderCode,
  resolveAssetUrl,
} from '../lib/format';
import type { LegalTabId } from '../lib/legal';
import { isSupabaseConfigured } from '../lib/supabase';
import type { CartItem, SiteSettings } from '../types';

interface CartDrawerProps {
  items: CartItem[];
  settings: SiteSettings;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  onOpenLegal: (tab: LegalTabId) => void;
  onToast: (message: string, isError?: boolean) => void;
}

interface CompletedOrder {
  code: string;
  whatsappUrl: string;
}

const SUBMIT_COOLDOWN_MS = 10_000;
const LAST_ORDER_KEY = 'aj_last_order_ts';

export function CartDrawer({
  items,
  settings,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOpenLegal,
  onToast,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState<CompletedOrder | null>(null);
  const { requestClose } = useOverlayHistory('cart', onClose);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [requestClose]);

  const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const fmt = (n: number) =>
    formatCurrency(n, settings.currency_code, settings.currency_symbol);

  const validate = () => {
    const next: Record<string, string> = {};
    if (customerName.trim().length < 2) {
      next.name = 'Ingresa tu nombre completo.';
    }
    const phoneDigits = customerPhone.replace(/\D/g, '');
    if (phoneDigits.length < 7) {
      next.phone = 'Ingresa un número de contacto válido (mínimo 7 dígitos).';
    }
    if (customerAddress.trim().length < 5) {
      next.address = 'Ingresa tu dirección completa de entrega.';
    }
    if (!acceptedPolicies) {
      next.policies = 'Debes aceptar la política de privacidad y los términos para continuar.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    // Anti-spam honeypot
    if (honeypot.trim().length > 0) {
      return;
    }

    if (!validate()) return;

    // Basic anti-double-submit / rate limit
    try {
      const last = Number(sessionStorage.getItem(LAST_ORDER_KEY) || '0');
      if (Date.now() - last < SUBMIT_COOLDOWN_MS) {
        onToast('Espera unos segundos antes de enviar otro pedido.', true);
        return;
      }
    } catch {
      // ignore storage errors
    }

    setSubmitting(true);
    const orderCode = generateOrderCode(settings.business_name);
    const message = buildWhatsappOrderMessage({
      orderCode,
      customerName,
      customerPhone,
      customerAddress,
      customerNote,
      items,
      total,
      settings,
    });
    const whatsappUrl = buildWhatsappUrl(settings.whatsapp_number, message);

    try {
      if (isSupabaseConfigured) {
        await createOrderRecord({
          order_code: orderCode,
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          customer_address: customerAddress.trim(),
          customer_note: customerNote.trim(),
          items: items.map((item) => ({
            product_id: item.productId,
            variant_id: item.variantId,
            name: item.name,
            variant_label: item.variantLabel,
            unit_price: item.unitPrice,
            quantity: item.quantity,
            subtotal: item.unitPrice * item.quantity,
          })),
          subtotal: total,
          total,
          currency_code: settings.currency_code || 'COP',
        });
      }
      try {
        sessionStorage.setItem(LAST_ORDER_KEY, String(Date.now()));
      } catch {
        // ignore storage errors
      }
    } catch {
      onToast('No se pudo guardar la copia del pedido, pero puedes enviarlo por WhatsApp.', true);
    } finally {
      setSubmitting(false);
    }

    setCompleted({ code: orderCode, whatsappUrl });
    onClearCart();
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      onClick={requestClose}
    >
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <ShoppingBag size={20} aria-hidden="true" />
            <h2 id="cart-drawer-title">Tu carrito</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={requestClose}
            aria-label="Cerrar carrito"
          >
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {completed ? (
            <div className="order-success-box">
              <div style={{ display: 'flex', justifyContent: 'center', color: 'var(--color-whatsapp)' }}>
                <CheckCircle2 size={44} aria-hidden="true" />
              </div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem' }}>
                ¡Pedido listo para enviar!
              </h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
                Referencia: <strong>{completed.code}</strong>
                <br />
                Abrimos WhatsApp con el resumen completo de tus productos y tus datos. No se ha
                realizado ningún cobro en línea.
              </p>
              <a
                href={completed.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp btn-lg"
              >
                <MessageCircle size={18} />
                Abrir WhatsApp nuevamente
              </a>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setCompleted(null);
                  requestClose();
                }}
              >
                Seguir comprando
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="empty-state" style={{ marginTop: '1rem' }}>
              <ShoppingBag size={32} style={{ margin: '0 auto 0.75rem', opacity: 0.5 }} aria-hidden="true" />
              <p style={{ fontWeight: 600, color: 'var(--color-text)', marginBottom: '0.35rem' }}>
                Tu carrito está vacío
              </p>
              <p style={{ fontSize: '0.86rem' }}>
                Explora el catálogo y agrega los productos que te gusten.
              </p>
            </div>
          ) : (
            <>
              {items.map((item) => (
                <div key={item.key} className="cart-item">
                  <div className="cart-item-img">
                    {item.imageUrl ? (
                      <img
                        src={resolveAssetUrl(item.imageUrl)}
                        alt={`Foto de ${item.name}`}
                      />
                    ) : (
                      <ShoppingBag size={20} style={{ opacity: 0.35 }} aria-hidden="true" />
                    )}
                  </div>
                  <div className="cart-item-info">
                    <div className="cart-item-top">
                      <div>
                        <p className="cart-item-name">{item.name}</p>
                        {item.variantLabel && (
                          <p className="cart-item-variant">{item.variantLabel}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.key)}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: 'var(--color-text-muted)',
                          padding: '0.2rem',
                        }}
                        aria-label={`Eliminar ${item.name} del carrito`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div className="cart-item-bottom">
                      <div className="qty-control">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.key, -1)}
                          aria-label={`Restar una unidad de ${item.name}`}
                        >
                          <Minus size={13} />
                        </button>
                        <span aria-live="polite">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.key, 1)}
                          aria-label={`Sumar una unidad de ${item.name}`}
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                      <strong style={{ fontSize: '0.92rem' }}>
                        {fmt(item.unitPrice * item.quantity)}
                      </strong>
                    </div>
                  </div>
                </div>
              ))}

              <form id="checkout-form" className="checkout-form" onSubmit={handleSubmit} noValidate>
                <h3>Datos para confirmar tu pedido</h3>
                <p className="form-privacy-hint">
                  Solo pedimos los datos necesarios para contactarte por WhatsApp y coordinar la
                  entrega. No solicitamos datos bancarios aquí.
                </p>

                {/* Honeypot anti-spam field */}
                <div className="hp-field" aria-hidden="true">
                  <label htmlFor="checkout-website">Deja este campo vacío</label>
                  <input
                    id="checkout-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="checkout-name">Nombre completo *</label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    maxLength={120}
                    autoComplete="name"
                    placeholder="Ej. María Gómez"
                    value={customerName}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'checkout-name-err' : undefined}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      if (errors.name) setErrors((p) => ({ ...p, name: '' }));
                    }}
                  />
                  {errors.name && (
                    <span id="checkout-name-err" className="field-error" role="alert">
                      {errors.name}
                    </span>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="checkout-phone">Número de teléfono / WhatsApp *</label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    required
                    maxLength={40}
                    autoComplete="tel"
                    placeholder="Ej. 300 123 4567"
                    value={customerPhone}
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? 'checkout-phone-err' : undefined}
                    onChange={(e) => {
                      setCustomerPhone(e.target.value);
                      if (errors.phone) setErrors((p) => ({ ...p, phone: '' }));
                    }}
                  />
                  {errors.phone && (
                    <span id="checkout-phone-err" className="field-error" role="alert">
                      {errors.phone}
                    </span>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="checkout-address">Dirección de entrega *</label>
                  <input
                    id="checkout-address"
                    type="text"
                    required
                    maxLength={300}
                    autoComplete="street-address"
                    placeholder="Ej. Calle 45 #12-34, Barrio Centro, Ciudad"
                    value={customerAddress}
                    aria-invalid={Boolean(errors.address)}
                    aria-describedby={errors.address ? 'checkout-address-err' : undefined}
                    onChange={(e) => {
                      setCustomerAddress(e.target.value);
                      if (errors.address) setErrors((p) => ({ ...p, address: '' }));
                    }}
                  />
                  {errors.address && (
                    <span id="checkout-address-err" className="field-error" role="alert">
                      {errors.address}
                    </span>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="checkout-note">Nota opcional (referencia, horario, pago)</label>
                  <textarea
                    id="checkout-note"
                    rows={2}
                    maxLength={500}
                    placeholder="Ej. Apto 302, prefiero pago contraentrega o Nequi"
                    value={customerNote}
                    onChange={(e) => setCustomerNote(e.target.value)}
                  />
                </div>

                <div className="consent-block">
                  <label className="consent-row" htmlFor="checkout-policies">
                    <input
                      id="checkout-policies"
                      type="checkbox"
                      required
                      aria-required="true"
                      checked={acceptedPolicies}
                      aria-invalid={Boolean(errors.policies)}
                      aria-describedby={errors.policies ? 'checkout-policies-err' : undefined}
                      onChange={(e) => {
                        setAcceptedPolicies(e.target.checked);
                        if (errors.policies) setErrors((p) => ({ ...p, policies: '' }));
                      }}
                    />
                    <span>
                      Autorizo el tratamiento de mis datos según la{' '}
                      <button
                        type="button"
                        className="inline-link-btn"
                        onClick={() => onOpenLegal('privacy')}
                      >
                        Política de privacidad
                      </button>{' '}
                      y acepto los{' '}
                      <button
                        type="button"
                        className="inline-link-btn"
                        onClick={() => onOpenLegal('terms')}
                      >
                        Términos y condiciones
                      </button>
                      . *
                    </span>
                  </label>
                  {errors.policies && (
                    <span id="checkout-policies-err" className="field-error" role="alert">
                      {errors.policies}
                    </span>
                  )}
                </div>
              </form>
            </>
          )}
        </div>

        {!completed && items.length > 0 && (
          <div className="drawer-footer">
            <div className="total-row">
              <span>Total estimado</span>
              <span>{fmt(total)}</span>
            </div>
            <button
              type="submit"
              form="checkout-form"
              className="btn btn-whatsapp btn-lg"
              disabled={submitting}
              style={{ width: '100%' }}
            >
              <MessageCircle size={18} />
              {submitting ? 'Preparando pedido…' : 'Finalizar pedido por WhatsApp'}
            </button>
            <p className="drawer-footer-note">
              Se envía a {settings.phone_display}. El pago y la entrega se confirman contigo.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
