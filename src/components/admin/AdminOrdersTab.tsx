import { MessageCircle, RefreshCw, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { deleteOrder, fetchOrders, updateOrderStatus } from '../../lib/api';
import { buildWhatsappUrl, formatCurrency, formatShortDate } from '../../lib/format';
import type { OrderRecord, OrderStatus, SiteSettings } from '../../types';

interface AdminOrdersTabProps {
  settings: SiteSettings;
  onToast: (message: string, isError?: boolean) => void;
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  nuevo: 'Nuevo',
  confirmado: 'Confirmado',
  en_camino: 'En camino',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

export function AdminOrdersTab({ settings, onToast }: AdminOrdersTabProps) {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchOrders();
      setOrders(data);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error al cargar pedidos.', true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleStatusChange = async (id: string, status: OrderStatus) => {
    try {
      await updateOrderStatus(id, status);
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
      onToast(`Estado actualizado a ${STATUS_LABELS[status]}.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'No se pudo actualizar.', true);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('¿Eliminar este registro de pedido?')) return;
    try {
      await deleteOrder(id);
      setOrders((prev) => prev.filter((o) => o.id !== id));
      onToast('Pedido eliminado.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'No se pudo eliminar.', true);
    }
  };

  const filtered =
    filterStatus === 'all' ? orders : orders.filter((o) => o.status === filterStatus);

  const fmt = (n: number, code?: string) =>
    formatCurrency(n, code || settings.currency_code, settings.currency_symbol);

  return (
    <div className="admin-card">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h2>Historial de pedidos ({orders.length})</h2>
          <p style={{ fontSize: '0.86rem', color: 'var(--color-text-muted)' }}>
            Cada pedido se guarda aquí automáticamente cuando el cliente presiona enviar por WhatsApp.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <select
            className="sort-select"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            aria-label="Filtrar pedidos por estado"
          >
            <option value="all">Todos los estados</option>
            {(Object.keys(STATUS_LABELS) as OrderStatus[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn-secondary btn-sm" onClick={load}>
            <RefreshCw size={14} />
            Actualizar
          </button>
        </div>
      </div>

      {loading ? (
        <p style={{ color: 'var(--color-text-muted)' }}>Cargando pedidos…</p>
      ) : filtered.length === 0 ? (
        <div className="empty-state">No hay pedidos registrados en este filtro todavía.</div>
      ) : (
        <div className="admin-list">
          {filtered.map((order) => (
            <article key={order.id} className="order-card">
              <div className="order-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '1rem' }}>{order.order_code}</strong>
                  <span className={`status-pill status-${order.status}`}>
                    {STATUS_LABELS[order.status]}
                  </span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                    {formatShortDate(order.created_at)}
                  </span>
                </div>

                <strong style={{ fontSize: '1.08rem' }}>
                  {fmt(order.total, order.currency_code)}
                </strong>
              </div>

              <div style={{ fontSize: '0.88rem', display: 'grid', gap: '0.2rem' }}>
                <div>
                  <strong>Cliente:</strong> {order.customer_name} · {order.customer_phone}
                </div>
                <div>
                  <strong>Dirección:</strong> {order.customer_address}
                </div>
                {order.customer_note && (
                  <div>
                    <strong>Nota:</strong> {order.customer_note}
                  </div>
                )}
              </div>

              <div className="order-items-list">
                {order.items.map((item, idx) => (
                  <div
                    key={idx}
                    style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}
                  >
                    <span>
                      {item.quantity}× {item.name}
                      {item.variant_label ? ` (${item.variant_label})` : ''}
                    </span>
                    <strong>{fmt(item.subtotal, order.currency_code)}</strong>
                  </div>
                ))}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.6rem',
                  flexWrap: 'wrap',
                }}
              >
                <select
                  className="sort-select"
                  value={order.status}
                  onChange={(e) => handleStatusChange(order.id, e.target.value as OrderStatus)}
                  aria-label={`Estado del pedido ${order.order_code}`}
                >
                  {(Object.keys(STATUS_LABELS) as OrderStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <a
                    href={buildWhatsappUrl(
                      order.customer_phone,
                      `Hola ${order.customer_name}, te escribimos de ${settings.business_name} sobre tu pedido ${order.order_code}.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-whatsapp btn-sm"
                  >
                    <MessageCircle size={14} />
                    Escribir al cliente
                  </a>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleDelete(order.id)}
                    aria-label={`Eliminar pedido ${order.order_code}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
