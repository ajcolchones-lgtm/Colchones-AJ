import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const DEFAULT_MODEL = Deno.env.get("GEMINI_MODEL") || "gemini-3.5-flash-lite";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_ANON_KEY =
  Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || "";
const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY") || "";

// Lightweight in-memory per-IP rate limiter for public chat (best effort per isolate)
const ipBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(req: Request, maxPerMinute = 20): boolean {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("cf-connecting-ip") ||
    "unknown";
  const now = Date.now();
  const existing = ipBuckets.get(ip);
  if (!existing || now > existing.resetAt) {
    ipBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (existing.count >= maxPerMinute) return false;
  existing.count += 1;
  return true;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function isSafePublicImageUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host.endsWith(".local") ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host === "169.254.169.254"
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function fetchImageAsInlinePart(imageUrl: string): Promise<{
  inlineData: { mimeType: string; data: string };
} | null> {
  if (!imageUrl || !isSafePublicImageUrl(imageUrl)) return null;
  const res = await fetch(imageUrl, { signal: AbortSignal.timeout(8_000) });
  if (!res.ok) return null;
  const contentType = res.headers.get("content-type")?.split(";")[0]?.trim() || "";
  if (!contentType.startsWith("image/")) return null;
  const lenHeader = Number(res.headers.get("content-length") || "0");
  if (lenHeader > 5 * 1024 * 1024) return null;
  const buf = new Uint8Array(await res.arrayBuffer());
  if (buf.byteLength === 0 || buf.byteLength > 5 * 1024 * 1024) return null;
  return {
    inlineData: {
      mimeType: contentType,
      data: uint8ToBase64(buf),
    },
  };
}

interface GeminiPart {
  text?: string;
  inlineData?: { mimeType: string; data: string };
}

async function callGemini(params: {
  systemInstruction?: string;
  contents: { role: "user" | "model"; parts: GeminiPart[] }[];
  responseMimeType?: string;
  maxOutputTokens?: number;
  temperature?: number;
}): Promise<string> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    DEFAULT_MODEL
  )}:generateContent`;

  const body: Record<string, unknown> = {
    contents: params.contents,
    generationConfig: {
      temperature: params.temperature ?? 0.5,
      maxOutputTokens: params.maxOutputTokens ?? 700,
      ...(params.responseMimeType ? { responseMimeType: params.responseMimeType } : {}),
    },
  };

  if (params.systemInstruction) {
    body.systemInstruction = {
      parts: [{ text: params.systemInstruction }],
    };
  }

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": GEMINI_API_KEY,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 260)}`);
  }

  const data = await res.json();
  const text =
    data?.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text || "")
      .join("")
      .trim() || "";

  if (!text) {
    throw new Error("La IA devolvió una respuesta vacía.");
  }
  return text;
}

async function requireAdmin(req: Request): Promise<{ ok: true; userId: string } | { ok: false; response: Response }> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return { ok: false, response: jsonResponse({ error: "unauthorized", message: "Inicia sesión como administrador." }, 401) };
  }

  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: userData, error: userErr } = await client.auth.getUser();
  if (userErr || !userData?.user) {
    return { ok: false, response: jsonResponse({ error: "unauthorized", message: "Sesión no válida o expirada." }, 401) };
  }

  const { data: adminRow } = await client
    .from("admin_users")
    .select("user_id")
    .eq("user_id", userData.user.id)
    .maybeSingle();

  if (!adminRow) {
    return { ok: false, response: jsonResponse({ error: "forbidden", message: "No tienes permisos de administrador." }, 403) };
  }

  return { ok: true, userId: userData.user.id };
}

function formatMoney(amount: number, currency = "COP"): string {
  try {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "COP" ? 0 : 2,
    }).format(amount);
  } catch {
    return `$${Math.round(amount).toLocaleString("es-CO")}`;
  }
}

async function buildStoreContext(): Promise<string> {
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const [settingsRes, promosRes, catsRes, prodsRes, faqsRes] = await Promise.all([
    client.from("site_settings").select("business_name,tagline,phone_display,whatsapp_number,email,city,country,address,schedule,currency_code,refund_policy,terms_conditions").eq("id", 1).maybeSingle(),
    client.from("promotions").select("title,message,discount_code").eq("is_active", true).order("sort_order", { ascending: true }),
    client.from("categories").select("id,name").eq("is_active", true).order("sort_order", { ascending: true }),
    client.from("products").select("name,category_id,short_description,description,price,compare_at_price,badge,in_stock,product_variants(label,price,in_stock)").eq("is_active", true).order("sort_order", { ascending: true }),
    client.from("faqs").select("question,answer").eq("is_active", true).order("sort_order", { ascending: true }),
  ]);

  const s = settingsRes.data;
  const currency = s?.currency_code || "COP";
  const catMap = new Map<string, string>();
  (catsRes.data || []).forEach((c: { id: string; name: string }) => catMap.set(c.id, c.name));

  const lines: string[] = [
    `Negocio: ${s?.business_name || "Colchones AJ"} — ${s?.tagline || ""}`,
    `Ubicación: ${s?.city || ""} ${s?.country || "Colombia"} · ${s?.address || ""}`,
    `Horario: ${s?.schedule || "Consultar por WhatsApp"}`,
    `WhatsApp: ${s?.phone_display || "+57 304 359 4891"} · Correo: ${s?.email || ""}`,
    `Moneda: ${currency}`,
    "",
    "PRODUCTOS DISPONIBLES:",
  ];

  (prodsRes.data || []).forEach((p: {
    name: string;
    category_id: string | null;
    short_description: string;
    description: string;
    price: number;
    compare_at_price: number | null;
    badge: string;
    in_stock: boolean;
    product_variants?: { label: string; price: number; in_stock: boolean }[];
  }) => {
    const cat = p.category_id ? catMap.get(p.category_id) || "" : "";
    const status = p.in_stock ? "Disponible" : "Agotado";
    const promo = p.compare_at_price && p.compare_at_price > p.price
      ? ` (antes ${formatMoney(Number(p.compare_at_price), currency)})`
      : "";
    lines.push(`- ${p.name}${cat ? ` [${cat}]` : ""} — ${status} · ${formatMoney(Number(p.price), currency)}${promo}${p.badge ? ` · ${p.badge}` : ""}`);
    if (p.short_description) lines.push(`  Resumen: ${p.short_description}`);
    const vars = p.product_variants || [];
    if (vars.length > 0) {
      lines.push(
        `  Variantes: ${vars
          .map((v) => `${v.label}: ${formatMoney(Number(v.price), currency)}${v.in_stock ? "" : " (Agotado)"}`)
          .join(" | ")}`
      );
    }
  });

  if ((promosRes.data || []).length > 0) {
    lines.push("", "PROMOCIONES ACTIVAS:");
    (promosRes.data || []).forEach((pr: { title: string; message: string; discount_code: string }) => {
      lines.push(`- ${pr.title}: ${pr.message}${pr.discount_code ? ` (Código: ${pr.discount_code})` : ""}`);
    });
  }

  if ((faqsRes.data || []).length > 0) {
    lines.push("", "PREGUNTAS FRECUENTES:");
    (faqsRes.data || []).forEach((f: { question: string; answer: string }) => {
      lines.push(`- P: ${f.question} | R: ${f.answer}`);
    });
  }

  if (s?.refund_policy) {
    lines.push("", `POLÍTICA DE CAMBIOS/GARANTÍAS (extracto): ${s.refund_policy.slice(0, 600)}`);
  }

  return lines.join("\n");
}

function parseJsonSafe<T>(raw: string): T | null {
  try {
    const cleaned = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "method_not_allowed" }, 405);
  }

  try {
    const body = await req.json();
    const action = String(body?.action || "");

    if (action === "status") {
      return jsonResponse({
        configured: Boolean(GEMINI_API_KEY),
        model: DEFAULT_MODEL,
      });
    }

    if (action === "chat") {
      if (!checkRateLimit(req, 20)) {
        return jsonResponse(
          { error: "rate_limited", message: "Demasiados mensajes seguidos. Espera un minuto." },
          429
        );
      }

      const message = String(body?.message || "").trim().slice(0, 600);
      if (!message) {
        return jsonResponse({ error: "invalid_message", message: "Escribe tu pregunta." }, 400);
      }

      if (!GEMINI_API_KEY) {
        return jsonResponse({
          configured: false,
          fallback: true,
          message: "GEMINI_API_KEY aún no está configurada en Supabase Edge Functions.",
        });
      }

      const rawHistory = Array.isArray(body?.history) ? body.history.slice(-8) : [];
      const contents: { role: "user" | "model"; parts: GeminiPart[] }[] = [];

      for (const turn of rawHistory) {
        const text = String(turn?.text || "").trim().slice(0, 600);
        if (!text) continue;
        contents.push({
          role: turn?.role === "assistant" ? "model" : "user",
          parts: [{ text }],
        });
      }
      contents.push({ role: "user", parts: [{ text: message }] });

      const context = await buildStoreContext();
      const systemInstruction = [
        "Eres un asistente virtual de atención al cliente en español para una tienda online.",
        "Reglas estrictas:",
        "1. Responde de forma cálida, clara, concisa (máximo 4-5 líneas o lista corta) y sin exagerar.",
        "2. Usa ÚNICAMENTE la información del catálogo y políticas de abajo. NO inventes precios, medidas, tiempos exactos ni promociones.",
        "3. Si un dato no aparece en el catálogo, dile con honestidad que un asesor lo confirma por WhatsApp.",
        "4. Cuando el cliente muestre intención de compra o pida hablar con un humano, invítalo a agregar al carrito y enviar su pedido por WhatsApp.",
        "",
        "CATÁLOGO Y POLÍTICAS EN VIVO:",
        context,
      ].join("\n");

      const reply = await callGemini({
        systemInstruction,
        contents,
        maxOutputTokens: 450,
        temperature: 0.4,
      });

      return jsonResponse({ configured: true, fallback: false, reply });
    }

    if (action === "describe_image") {
      const auth = await requireAdmin(req);
      if (!auth.ok) return auth.response;

      if (!GEMINI_API_KEY) {
        return jsonResponse(
          {
            error: "missing_api_key",
            message:
              "Agrega el secreto GEMINI_API_KEY en Supabase → Edge Functions → Secrets para generar descripciones con IA.",
          },
          503
        );
      }

      const imageUrl = String(body?.imageUrl || "").trim();
      const productName = String(body?.productName || "").trim().slice(0, 120);
      const categoryName = String(body?.categoryName || "").trim().slice(0, 80);

      const parts: GeminiPart[] = [];
      const inlinePart = await fetchImageAsInlinePart(imageUrl);
      if (!inlinePart) {
        return jsonResponse(
          { error: "invalid_image", message: "No se pudo leer la imagen. Asegúrate de que esté publicada (URL pública https)." },
          400
        );
      }
      parts.push(inlinePart);
      parts.push({
        text: `Analiza esta imagen de producto${productName ? ` ("${productName}")` : ""}${categoryName ? ` de la categoría "${categoryName}"` : ""}.
Devuelve únicamente JSON válido con esta estructura exacta:
{
  "alt": "texto alternativo accesible en español, concreto y descriptivo, máximo 125 caracteres, sin comillas ni emojis",
  "caption": "descripción atractiva y honesta de 1 o 2 frases para publicación en redes sociales en español"
}`,
      });

      const raw = await callGemini({
        contents: [{ role: "user", parts }],
        responseMimeType: "application/json",
        maxOutputTokens: 300,
        temperature: 0.4,
      });

      const parsed = parseJsonSafe<{ alt?: string; caption?: string }>(raw);
      if (!parsed?.alt) {
        return jsonResponse({ error: "parse_error", message: "No se pudo interpretar la respuesta de IA." }, 502);
      }

      return jsonResponse({
        alt: String(parsed.alt).trim().slice(0, 180),
        caption: String(parsed.caption || "").trim(),
      });
    }

    if (action === "generate_post") {
      const auth = await requireAdmin(req);
      if (!auth.ok) return auth.response;

      if (!GEMINI_API_KEY) {
        return jsonResponse(
          {
            error: "missing_api_key",
            message:
              "Agrega el secreto GEMINI_API_KEY en Supabase → Edge Functions → Secrets para redactar descripciones y publicaciones con IA.",
          },
          503
        );
      }

      const imageUrl = String(body?.imageUrl || "").trim();
      const productName = String(body?.productName || "").trim().slice(0, 140);
      const categoryName = String(body?.categoryName || "").trim().slice(0, 80);
      const businessName = String(body?.businessName || "nuestra tienda").trim().slice(0, 80);
      const price = String(body?.price || "").trim().slice(0, 40);
      const compareAtPrice = String(body?.compareAtPrice || "").trim().slice(0, 40);
      const variants = String(body?.variants || "").trim().slice(0, 500);
      const shortHint = String(body?.shortDescription || "").trim().slice(0, 300);
      const tone = String(body?.tone || "profesional").trim();

      const toneGuide =
        tone === "oferta"
          ? "enfocado en urgencia honesta y promoción sin engaños"
          : tone === "cercano"
          ? "cercano, cálido y conversacional (ideal para Colombia / WhatsApp)"
          : "profesional, claro, elegante y confiable";

      const parts: GeminiPart[] = [];
      if (imageUrl) {
        const inlinePart = await fetchImageAsInlinePart(imageUrl);
        if (inlinePart) parts.push(inlinePart);
      }

      parts.push({
        text: `Redacta textos comerciales en español con tono ${toneGuide} para el producto "${productName || "Producto"}" de la tienda "${businessName}".
Datos reales (no inventes datos técnicos que no estén aquí ni en la imagen):
- Categoría: ${categoryName || "General"}
- Precio: ${price || "Consultar"}
${compareAtPrice ? `- Precio anterior: ${compareAtPrice}` : ""}
${variants ? `- Opciones/medidas: ${variants}` : ""}
${shortHint ? `- Notas del dueño: ${shortHint}` : ""}

Devuelve únicamente JSON válido con esta estructura exacta:
{
  "alt": "texto alternativo accesible para la foto principal en español, máx 125 caracteres, sin emojis",
  "short_description": "descripción corta para la tarjeta del producto, 1 frase clara, máx 130 caracteres, sin emojis",
  "description": "descripción completa para el modal del producto en 2 o 3 frases claras y honestas, sin emojis",
  "social_post": "texto listo para publicar en Instagram, Facebook o estados de WhatsApp con título gancho, 3 viñetas cortas, llamado a la acción por WhatsApp y 4-6 hashtags relevantes en español"
}`,
      });

      const raw = await callGemini({
        contents: [{ role: "user", parts }],
        responseMimeType: "application/json",
        maxOutputTokens: 700,
        temperature: 0.6,
      });

      const parsed = parseJsonSafe<{
        alt?: string;
        short_description?: string;
        description?: string;
        social_post?: string;
      }>(raw);

      if (!parsed?.short_description && !parsed?.social_post) {
        return jsonResponse({ error: "parse_error", message: "No se pudo interpretar la respuesta de IA." }, 502);
      }

      return jsonResponse({
        alt: String(parsed.alt || "").trim().slice(0, 180),
        short_description: String(parsed.short_description || "").trim(),
        description: String(parsed.description || "").trim(),
        social_post: String(parsed.social_post || "").trim(),
      });
    }

    return jsonResponse({ error: "unknown_action", message: "Acción no reconocida." }, 400);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error interno";
    return jsonResponse({ error: "server_error", message }, 500);
  }
});
