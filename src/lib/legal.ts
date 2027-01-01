import type { SiteSettings } from '../types';

export type LegalTabId = 'privacy' | 'terms' | 'refunds' | 'cookies' | 'local';

export interface CookiePreferences {
  essential: true;
  preferences: boolean;
  analytics: boolean;
  decidedAt: string;
}

export const COOKIE_STORAGE_KEY = 'aj_cookie_consent_v1';

export function readCookiePreferences(): CookiePreferences | null {
  try {
    const raw = localStorage.getItem(COOKIE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookiePreferences>;
    if (typeof parsed.preferences !== 'boolean' || typeof parsed.analytics !== 'boolean') {
      return null;
    }
    return {
      essential: true,
      preferences: parsed.preferences,
      analytics: parsed.analytics,
      decidedAt: parsed.decidedAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveCookiePreferences(prefs: Omit<CookiePreferences, 'essential' | 'decidedAt'>): CookiePreferences {
  const full: CookiePreferences = {
    essential: true,
    preferences: prefs.preferences,
    analytics: prefs.analytics,
    decidedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(COOKIE_STORAGE_KEY, JSON.stringify(full));
  } catch {
    // ignore storage errors
  }
  return full;
}

export function getDefaultLegalTexts(s: Pick<SiteSettings, 'business_name' | 'legal_name' | 'tax_id' | 'email' | 'phone_display' | 'city' | 'country' | 'address' | 'schedule'>) {
  const owner = s.legal_name || s.business_name || 'Colchones AJ';
  const taxLine = s.tax_id ? ` (NIT/ID: ${s.tax_id})` : '';
  const contactLine = `${s.email || 'ajcolchones@gmail.com'} · WhatsApp ${s.phone_display || '+57 304 359 4891'}`;
  const locationLine = `${s.address ? `${s.address}, ` : ''}${s.city || s.country || 'Colombia'}`;

  return {
    privacy_policy: `Responsable del tratamiento: ${owner}${taxLine}.
Ubicación: ${locationLine}.
Contacto para datos personales (Habeas Data): ${contactLine}.

1. Datos que solicitamos (minimización de datos):
En el carrito y formulario de pedido únicamente pedimos tu nombre, número de teléfono/WhatsApp, dirección de entrega y una nota opcional si deseas añadir indicaciones de envío o pago. No solicitamos datos bancarios, contraseñas ni información sensible desde esta página.

2. Finalidad del tratamiento:
Usamos tus datos exclusivamente para:
- Registrar tu solicitud de pedido y generar el resumen con código de referencia.
- Comunicarnos contigo por WhatsApp para confirmar disponibilidad, valor final, medio de pago y entrega.
- Atender dudas, garantías o solicitudes postventa.

3. Base legal y derechos (Ley 1581 de 2012 - Colombia):
Al marcar la casilla de autorización en el formulario, nos autorizas de forma libre e informada a tratar los datos suministrados para gestionar tu pedido. Como titular puedes conocer, actualizar, rectificar o solicitar la supresión de tus datos en cualquier momento escribiéndonos a ${contactLine}.

4. Conservación y seguridad:
Los pedidos se almacenan con controles de acceso restringido (solo el administrador autorizado puede consultarlos). No vendemos ni compartimos tu información con terceros con fines publicitarios.`,

    terms_conditions: `Titular del sitio: ${owner}${taxLine}.
Domicilio / cobertura: ${locationLine}.
Horario de atención: ${s.schedule || 'Consulta disponibilidad por WhatsApp'}.
Contacto: ${contactLine}.

1. Naturaleza del catálogo:
Esta página funciona como catálogo digital y carrito de solicitud de pedidos. Al presionar "Finalizar pedido por WhatsApp" no se realiza un cobro automático en línea; el pedido se confirma directamente con un asesor por WhatsApp.

2. Precios, disponibilidad y errores tipográficos:
Todos los precios se muestran en la moneda indicada en la tienda. La disponibilidad de medidas, colores o promociones del día se verifica al confirmar tu pedido por WhatsApp. Si existiera un error evidente en un precio publicado, te lo informaremos antes de procesar cualquier pago.

3. Medios de pago y entrega:
Los medios de pago habilitados (transferencia, Nequi, Daviplata, pago contraentrega u otros) y los costos/tiempos de envío se acuerdan de forma clara durante la confirmación del pedido.

4. Promociones y cupones:
Los descuentos del día y códigos promocionales están sujetos a vigencia, disponibilidad y condiciones anunciadas en cada promoción.

5. Atención y reclamaciones:
Puedes presentar consultas, quejas o reclamos directamente en ${contactLine}.`,

    refund_policy: `Política de cambios, garantías, devoluciones y reembolsos de ${owner}.

1. Derecho de retracto (compras no presenciales / Colombia - Ley 1480 de 2011):
Cuando aplique por ley, el consumidor podrá ejercer el derecho de retracto dentro de los cinco (5) días hábiles siguientes a la entrega del producto, siempre que este sea devuelto en las mismas condiciones en que fue recibido, sin uso y con su empaque/etiquetas originales. Los costos de transporte de devolución se rigen por la normativa vigente. *Ten en cuenta las excepciones legales para productos de uso personal/higiene cuyo sello haya sido abierto o bienes fabricados bajo medidas personalizadas.*

2. Cambios por medida o referencia:
Si deseas solicitar un cambio antes del despacho o al recibir tu pedido, contáctanos lo antes posible por WhatsApp (${s.phone_display}) indicando tu código de pedido. Evaluaremos disponibilidad y condiciones de transporte.

3. Garantías:
Cada producto cuenta con la garantía informada al confirmar tu compra. Para hacerla efectiva, conserva tu comprobante o referencia de pedido y escríbenos a ${contactLine} describiendo el caso con fotos o video.

4. Reembolsos:
Una vez aprobada una devolución o cancelación pagada, el reembolso se realizará por el mismo medio acordado dentro del plazo legal correspondiente (máximo 30 días calendario según la normativa colombiana, o antes si es posible).`,

    cookies_policy: `En ${owner} respetamos tu privacidad y no utilizamos cookies publicitarias invasivas ni rastreadores de venta de datos.

1. Tecnologías que usamos en tu navegador (localStorage):
- Esenciales / funcionales (siempre activas): guardan los productos de tu carrito y tu elección en el aviso de cookies para que el sitio funcione correctamente.
- Preferencias de interfaz (opcional): recuerdan si prefieres ver la página en modo claro u oscuro.
- Analítica (desactivada por defecto): actualmente NO cargamos herramientas de analítica externa (como Google Analytics o Meta Pixel). Solo se activarían si en el futuro se habilitan y tú otorgas consentimiento expreso.

2. Cómo cambiar o retirar tu permiso:
Puedes modificar tus preferencias en cualquier momento desde el enlace "Preferencias de cookies" ubicado en el pie de página o borrando los datos del sitio desde tu navegador.`,

    third_party_notice: `Para ofrecerte una experiencia rápida, segura y actualizada, esta tienda utiliza únicamente servicios tecnológicos confiables de terceros:

- Supabase (base de datos, autenticación y almacenamiento de fotos): aloja el catálogo, configuraciones, imágenes subidas y copias de pedidos con acceso restringido mediante políticas de seguridad (RLS).
- WhatsApp (Meta): al enviar tu pedido o abrir el botón de contacto, serás redirigido a WhatsApp para conversar directamente con nuestro equipo. Su uso está sujeto a las políticas de privacidad de WhatsApp.
- Google Fonts: carga las tipografías visuales de la página.
- GitHub Pages (o el proveedor de alojamiento configurado): sirve los archivos estáticos de la tienda mediante conexión cifrada HTTPS.

No integramos pasarelas de pago externas dentro de la web ni vendemos información a redes de anuncios.`,

    local_law_notice: `Cumplimiento normativo aplicable en ${s.country || 'Colombia'}:
- Protección de datos personales (Habeas Data): Ley Estatutaria 1581 de 2012 y Decreto 1377 de 2013 (compilado en el Decreto 1074 de 2015).
- Protección al consumidor y comercio electrónico: Ley 1480 de 2011 (Estatuto del Consumidor) y Ley 527 de 1999 (comercio electrónico).
- Autoridad de vigilancia y control en Colombia: Superintendencia de Industria y Comercio (SIC) — https://www.sic.gov.co

Nota importante: si adaptas esta tienda a otro país o tipo de negocio, actualiza el titular, NIT/RUT, políticas y normativa aplicable desde el Panel Administrador → Legal y cumplimiento.`,

    images_rights_notice: `Derechos de imagen y propiedad intelectual:
Las fotografías, textos, logotipos y diseños publicados en esta tienda son de uso exclusivo de ${owner} o se utilizan con autorización/licencia correspondiente. Queda prohibida su reproducción comercial sin autorización previa.

Si administras la tienda, asegúrate de subir únicamente fotos propias o con licencia válida, y de incluir un texto alternativo (ALT) descriptivo en cada imagen.`,
  };
}
