import { formatCurrency } from './format';
import { supabase } from './supabase';
import type { StoreData } from '../types';

export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface AiStatus {
  configured: boolean;
  model: string;
}

export interface GeneratedPostResult {
  alt: string;
  short_description: string;
  description: string;
  social_post: string;
}

export interface DescribeImageResult {
  alt: string;
  caption: string;
}

const FUNCTION_NAME = 'ai-assistant';

function toAbsoluteUrl(url: string): string {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  if (typeof window === 'undefined') return url;
  try {
    return new URL(url, window.location.href).toString();
  } catch {
    return url;
  }
}

export async function getAiStatus(): Promise<AiStatus> {
  if (!supabase) return { configured: false, model: 'gemini-3.5-flash-lite' };
  const { data, error } = await supabase.functions.invoke<AiStatus>(FUNCTION_NAME, {
    body: { action: 'status' },
  });
  if (error || !data) {
    return { configured: false, model: 'gemini-3.5-flash-lite' };
  }
  return data;
}

/**
 * Smart live-catalog responder used automatically whenever GEMINI_API_KEY
 * has not been configured yet or the Edge Function is temporarily unreachable.
 */
function answerFromCatalog(question: string, data: StoreData): string {
  const q = question
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const { settings, products, promotions, faqs } = data;
  const fmt = (n: number) =>
    formatCurrency(n, settings.currency_code, settings.currency_symbol);

  if (/(promo|descuento|oferta|cupon|codigo|hoy)/.test(q)) {
    const active = promotions.filter((p) => p.is_active);
    if (active.length > 0) {
      const p = active[0];
      return `Tenemos activa la promoción: **${p.title}**. ${p.message}${
        p.discount_code ? ` Usa el código: ${p.discount_code}.` : ''
      }`;
    }
    return `Por el momento no hay un cupón publicado, pero escríbenos por WhatsApp (${settings.phone_display}) para consultar ofertas vigentes.`;
  }

  if (/(garantia|reembolso|devolucion|cambio|retracto)/.test(q)) {
    return `Puedes consultar nuestra política completa de cambios, garantías y derecho de retracto en "Cambios y reembolsos" al pie de página. Para iniciar una solicitud, escríbenos con tu código de pedido por WhatsApp (${settings.phone_display}).`;
  }

  if (/(pago|nequi|daviplata|contraentrega|transferencia|tarjeta)/.test(q)) {
    const faq = faqs.find((f) => /pago/i.test(f.question));
    return (
      faq?.answer ||
      `Aceptamos transferencia, Nequi, Daviplata o pago contraentrega según cobertura. El pago se coordina directamente por WhatsApp (${settings.phone_display}).`
    );
  }

  if (/(envio|entrega|domicilio|ciudad|demora|tarda|horario)/.test(q)) {
    const faq = faqs.find((f) => /entrega|tarda|env/i.test(f.question));
    return `${faq?.answer || 'Coordinamos la entrega directamente contigo por WhatsApp.'} Horario de atención: ${settings.schedule || 'consulta por WhatsApp'}.`;
  }

  if (/(como compro|comprar|pedir|pedido|carrito|whatsapp)/.test(q)) {
    return `Es muy fácil: elige tus productos y medidas, agrégalos al carrito, completa tu nombre, teléfono y dirección, y pulsa "Finalizar pedido por WhatsApp". No se cobra nada en línea; confirmamos contigo por WhatsApp (${settings.phone_display}).`;
  }

  // Try matching specific products
  const matched = products.filter((p) => {
    const hay = `${p.name} ${p.short_description} ${p.description}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    return q
      .split(/\s+/)
      .filter((w) => w.length >= 4)
      .some((w) => hay.includes(w));
  });

  if (matched.length > 0) {
    const top = matched.slice(0, 3);
    const summary = top
      .map((p) => {
        const vars = p.product_variants ?? [];
        const min = vars.length > 0 ? Math.min(...vars.map((v) => v.price)) : p.price;
        return `• ${p.name} — desde ${fmt(min)}${vars.length > 0 ? ` (${vars.length} opciones)` : ''}`;
      })
      .join('\n');
    return `Esto es lo que encontré en nuestro catálogo:\n${summary}\n\nHaz clic en el producto para ver fotos completas o escríbenos por WhatsApp para asesorarte.`;
  }

  if (/(precio|cuanto|cuesta|recomienda|catalogo|producto|medida|colchon)/.test(q)) {
    const sample = products
      .slice(0, 4)
      .map((p) => {
        const vars = p.product_variants ?? [];
        const min = vars.length > 0 ? Math.min(...vars.map((v) => v.price)) : p.price;
        return `• ${p.name}: desde ${fmt(min)}`;
      })
      .join('\n');
    return `Actualmente tenemos ${products.length} productos disponibles. Algunos destacados:\n${sample}\n\nDime qué medida o producto buscas y te ayudo a elegir.`;
  }

  return `Puedo ayudarte con precios, medidas, promociones, envíos, medios de pago o garantías de ${settings.business_name}. Si prefieres atención personalizada, escríbenos directo por WhatsApp (${settings.phone_display}).`;
}

export async function askCustomerBot(
  message: string,
  history: ChatTurn[],
  data: StoreData
): Promise<{ reply: string; mode: 'ai' | 'catalog' }> {
  if (!supabase) {
    return { reply: answerFromCatalog(message, data), mode: 'catalog' };
  }

  try {
    const { data: res, error } = await supabase.functions.invoke<{
      configured?: boolean;
      fallback?: boolean;
      reply?: string;
    }>(FUNCTION_NAME, {
      body: {
        action: 'chat',
        message,
        history: history.slice(-8),
      },
    });

    if (!error && res?.reply && !res.fallback) {
      return { reply: res.reply, mode: 'ai' };
    }
  } catch {
    // Fall through gracefully to live catalog responder
  }

  return { reply: answerFromCatalog(message, data), mode: 'catalog' };
}

export async function describeImageWithAi(params: {
  imageUrl: string;
  productName: string;
  categoryName?: string;
}): Promise<DescribeImageResult> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data, error } = await supabase.functions.invoke<
    DescribeImageResult & { error?: string; message?: string }
  >(FUNCTION_NAME, {
    body: {
      action: 'describe_image',
      imageUrl: toAbsoluteUrl(params.imageUrl),
      productName: params.productName,
      categoryName: params.categoryName || '',
    },
  });

  if (error) {
    const serverMsg = await extractFunctionError(error);
    throw new Error(serverMsg || 'No se pudo generar la descripción con IA.');
  }
  if (!data?.alt) {
    throw new Error(data?.message || 'La IA no devolvió un texto ALT válido.');
  }
  return { alt: data.alt, caption: data.caption || '' };
}

export async function generateProductCopyWithAi(params: {
  imageUrl?: string;
  productName: string;
  categoryName?: string;
  businessName: string;
  price?: string;
  compareAtPrice?: string;
  variants?: string;
  shortDescription?: string;
  tone: 'profesional' | 'cercano' | 'oferta';
}): Promise<GeneratedPostResult> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data, error } = await supabase.functions.invoke<
    GeneratedPostResult & { error?: string; message?: string }
  >(FUNCTION_NAME, {
    body: {
      action: 'generate_post',
      ...params,
      imageUrl: params.imageUrl ? toAbsoluteUrl(params.imageUrl) : '',
    },
  });

  if (error) {
    const serverMsg = await extractFunctionError(error);
    throw new Error(serverMsg || 'No se pudo redactar el contenido con IA.');
  }
  if (!data?.short_description && !data?.social_post) {
    throw new Error(data?.message || 'La IA devolvió una respuesta incompleta.');
  }
  return {
    alt: data.alt || '',
    short_description: data.short_description || '',
    description: data.description || '',
    social_post: data.social_post || '',
  };
}

async function extractFunctionError(err: unknown): Promise<string | null> {
  try {
    const maybeCtx = (err as { context?: Response })?.context;
    if (maybeCtx && typeof maybeCtx.json === 'function') {
      const payload = (await maybeCtx.json()) as { message?: string };
      if (payload?.message) return payload.message;
    }
  } catch {
    // ignore parse error
  }
  return err instanceof Error ? err.message : null;
}
