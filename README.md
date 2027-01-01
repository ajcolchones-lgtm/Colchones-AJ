# Colchones AJ — Tienda Web Editable con Supabase y WhatsApp

Tienda online moderna, adaptable a cualquier negocio y **totalmente editable** desde un panel de administración protegido con **Supabase Auth + RLS**.

## Características principales

- **Identidad 100% editable:** cambia el nombre del negocio, eslogan, logo, moneda, portada, sección Nosotros, redes sociales, horario y número de WhatsApp desde `/admin`.
- **Editor completo de colores y tipografía:** 6 paletas profesionales con un clic, selector individual para cada color de la página (vista previa en vivo), 3 combinaciones tipográficas y modo oscuro opcional.
- **Imágenes completas sin recortes + múltiples fotos por producto:** galería con `object-contain`, miniaturas, visor en pantalla completa (**lightbox con zoom**), subida directa a Supabase Storage, ordenamiento y foto principal.
- **Variantes de producto:** medidas, tallas o colores con precio propio, precio anterior tachado y cálculo automático de `% OFF`.
- **Anuncios y promoción del día:** barra superior, banner destacado y ventana emergente (popup) activables desde el panel.
- **Buscador, filtros por categoría y ordenamiento:** por destacados, menor precio, mayor precio y más recientes.
- **Carrito persistente y pedido por WhatsApp:** valida nombre, teléfono y dirección obligatorios (+ nota opcional), guarda una copia del pedido en Supabase y abre WhatsApp con el mensaje completo listo para enviar.
- **Panel de administración seguro (`#/admin`):** acceso exclusivo para cuentas registradas en `public.admin_users`. Sin contraseñas escritas en el código fuente.
- **Secciones editables extra:** beneficios de compra, opiniones de clientes, preguntas frecuentes y botón flotante de WhatsApp.

## Variables de entorno

Crea un archivo `.env` local (no se sube a GitHub) basado en `.env.example`:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_tu_clave
```

## Desarrollo local

```bash
npm install
npm run dev
```

## Compilar para producción

```bash
npm run build
```

## Base de datos (Supabase)

- Esquema completo, políticas RLS, índices, triggers y bucket `store-media`: [`supabase/migrations/20261226000000_init_colchones_aj.sql`](supabase/migrations/20261226000000_init_colchones_aj.sql)
- Datos iniciales editables de ejemplo: [`supabase/seed.sql`](supabase/seed.sql)

### Autorizar un administrador

1. Crea el usuario en **Supabase Dashboard → Authentication → Users**.
2. Agrégalo a la tabla `public.admin_users`:

```sql
insert into public.admin_users (user_id, email)
values ('UUID-DEL-USUARIO', 'tu-correo@ejemplo.com');
```

## Despliegue rápido

Puedes desplegar gratis en **Vercel** o **Netlify** conectando este repositorio y agregando las dos variables de entorno (`VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`). Ya incluye `vercel.json` y `public/_redirects`.
