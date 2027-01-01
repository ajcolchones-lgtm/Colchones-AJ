import type { CartItem, SiteSettings } from '../types';

export function formatCurrency(
  amount: number,
  currencyCode = 'COP',
  currencySymbol = '$'
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: currencyCode || 'COP',
      maximumFractionDigits: currencyCode === 'COP' ? 0 : 2,
      minimumFractionDigits: currencyCode === 'COP' ? 0 : 2,
    }).format(safeAmount);
  } catch {
    return `${currencySymbol}${Math.round(safeAmount).toLocaleString('es-CO')}`;
  }
}

export function getDiscountPercent(
  price: number,
  compareAtPrice: number | null | undefined
): number | null {
  if (!compareAtPrice || compareAtPrice <= price || compareAtPrice <= 0) {
    return null;
  }
  const pct = Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
  return pct > 0 ? pct : null;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

export function sanitizeWhatsappNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10 && digits.startsWith('3')) {
    return `57${digits}`;
  }
  return digits || '573043594891';
}

export function generateOrderCode(prefix = 'AJ'): string {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  const cleanPrefix = prefix.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || 'AJ';
  return `${cleanPrefix}-${mm}${dd}-${rand}`;
}

export interface CheckoutPayload {
  orderCode: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerNote: string;
  items: CartItem[];
  total: number;
  settings: SiteSettings;
}

export function buildWhatsappOrderMessage(payload: CheckoutPayload): string {
  const {
    orderCode,
    customerName,
    customerPhone,
    customerAddress,
    customerNote,
    items,
    total,
    settings,
  } = payload;

  const fmt = (n: number) =>
    formatCurrency(n, settings.currency_code, settings.currency_symbol);

  const lines: string[] = [
    `${settings.whatsapp_greeting || 'Hola, quiero confirmar el siguiente pedido:'}`,
    ``,
    `*Pedido:* ${orderCode}`,
    `*Tienda:* ${settings.business_name}`,
    ``,
    `*Productos:*`,
  ];

  items.forEach((item, index) => {
    const variantPart = item.variantLabel ? ` (${item.variantLabel})` : '';
    const lineTotal = item.unitPrice * item.quantity;
    lines.push(
      `${index + 1}. ${item.name}${variantPart}\n   Cantidad: ${item.quantity} x ${fmt(item.unitPrice)} = ${fmt(lineTotal)}`
    );
  });

  lines.push(``);
  lines.push(`*Total del pedido:* ${fmt(total)}`);
  lines.push(``);
  lines.push(`*Datos del cliente:*`);
  lines.push(`Nombre: ${customerName.trim()}`);
  lines.push(`Teléfono: ${customerPhone.trim()}`);
  lines.push(`Dirección: ${customerAddress.trim()}`);

  if (customerNote.trim()) {
    lines.push(`Nota adicional: ${customerNote.trim()}`);
  }

  return lines.join('\n');
}

export function buildWhatsappUrl(number: string, message: string): string {
  const clean = sanitizeWhatsappNumber(number);
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

export function formatShortDate(iso?: string): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('es-CO', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function resolveAssetUrl(url: string | null | undefined): string {
  if (!url) return '';
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  if (normalizedBase !== '/' && url.startsWith(normalizedBase)) return url;
  if (url.startsWith('/')) {
    return `${normalizedBase}${url.slice(1)}`;
  }
  return `${normalizedBase}${url}`;
}

