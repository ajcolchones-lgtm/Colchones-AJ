import { CheckCircle2, MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { createOrderRecord } from '../lib/api';
import {
  buildWhatsappOrderMessage,
  buildWhatsappUrl,
  formatCurrency,
  generateOrderCode,
  resolveAssetUrl,
} from '../lib/format';
import { isSupabaseConfigured } from '../lib/supabase';
import type { CartItem, SiteSettings } from '../types';

interface CartDrawerProps {
  items: CartItem[];
  settings: SiteSettings;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  onToast: (message: string, isError?: boolean) => void;
}

interface CompletedOrder {
  code: string;
  whatsappUrl: string;
}

export function CartDrawer({
  items,
  settings,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onToast,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState<CompletedOrder | null>(null);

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
      next.phone = 'Ingresa un número de contacto válido.';
    }
    if (customerAddress.trim().length < 5) {
      next.address = 'Ingresa tu dirección completa de entrega.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    if (!validate()) return;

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
      aria-label="Carrito de compras"
      onClick={onClose}
    >
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <ShoppingBag size={20} />
            <h2>Tu carrito</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Cerrar carrito"
          >
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {completed ? (
            <div className="order-success-box">
              <div style={{ display: 'flex', justifyContent: 'center', color: 'var(--color-whatsapp)' }}>
                <CheckCircle2 size={44} />
              </div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem' }}>
                ¡Pedido listo para enviar!
              </h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
                Referencia: <strong>{completed.code}</strong>
                <br />
                Abrimos WhatsApp con el resumen completo de tus productos y tus datos.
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
                  onClose();
                }}
              >
                Seguir comprando
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="empty-state" style={{ marginTop: '1rem' }}>
              <ShoppingBag size={32} style={{ margin: '0 auto 0.75rem', opacity: 0.5 }} />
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
                      <img src={resolveAssetUrl(item.imageUrl)} alt={item.name} />
                    ) : (
                      <ShoppingBag size={20} style={{ opacity: 0.35 }} />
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
                        aria-label={`Eliminar ${item.name}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div className="cart-item-bottom">
                      <div className="qty-control">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.key, -1)}
                          aria-label="Restar unidad"
                        >
                          <Minus size={13} />
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.key, 1)}
                          aria-label="Sumar unidad"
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
                <h3>Datos obligatorios para enviar tu pedido</h3>

                <div className="field">
                  <label htmlFor="checkout-name">Nombre completo *</label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    placeholder="Ej. María Gómez"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                  />
                  {errors.name && <span className="field-error">{errors.name}</span>}
                </div>

                <div className="field">
                  <label htmlFor="checkout-phone">Número de teléfono / WhatsApp *</label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    required
                    placeholder="Ej. 300 123 4567"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                  />
                  {errors.phone && <span className="field-error">{errors.phone}</span>}
                </div>

                <div className="field">
                  <label htmlFor="checkout-address">Dirección de entrega *</label>
                  <input
                    id="checkout-address"
                    type="text"
                    required
                    placeholder="Ej. Calle 45 #12-34, Barrio Centro, Ciudad"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                  />
                  {errors.address && <span className="field-error">{errors.address}</span>}
                </div>

                <div className="field">
                  <label htmlFor="checkout-note">Nota opcional (referencia, horario, pago)</label>
                  <textarea
                    id="checkout-note"
                    rows={2}
                    placeholder="Ej. Apto 302, prefiero pago contraentrega o Nequi"
                    value={customerNote}
                    onChange={(e) => setCustomerNote(e.target.value)}
                  />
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
            <p
              style={{
                fontSize: '0.75rem',
                color: 'var(--color-text-muted)',
                textAlign: 'center',
              }}
            >
              Se enviará el detalle completo a {settings.phone_display}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
