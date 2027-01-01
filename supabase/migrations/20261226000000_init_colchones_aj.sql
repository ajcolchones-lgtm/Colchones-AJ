-- Colchones AJ / Tienda Editable Multi-Negocio
-- Schema, RLS policies, indexes, triggers, and Storage configuration.

-- 1. Private helper schema (not exposed via Data API)
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- 2. Admin whitelist table (managed via SQL / Supabase Dashboard only)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

create policy "admin_users_select_own"
  on public.admin_users
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Security definer helper kept in non-exposed private schema
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to authenticated;

-- Updated_at trigger helper
create or replace function private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- 3. Site settings (singleton row id = 1)
create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  business_name text not null default 'Colchones AJ',
  tagline text not null default 'Descanso ortopédico y diseño hecho para durar',
  logo_url text,
  favicon_url text,
  whatsapp_number text not null default '573043594891',
  phone_display text not null default '+57 304 359 4891',
  email text not null default 'ajcolchones@gmail.com',
  address text not null default 'Envíos a domicilio en todo el país',
  city text not null default 'Colombia',
  schedule text not null default 'Lun - Sáb: 8:00 a.m. - 7:00 p.m.',
  currency_code text not null default 'COP',
  currency_symbol text not null default '$',
  hero_badge text not null default 'Fabricación y descanso superior',
  hero_title text not null default 'El descanso que tu cuerpo merece, cada noche.',
  hero_subtitle text not null default 'Colchones ortopédicos, bases cama y accesorios con materiales de alta densidad. Personaliza tu medida y pide directo por WhatsApp.',
  hero_cta_label text not null default 'Explorar catálogo',
  hero_secondary_cta_label text not null default 'Promoción del día',
  hero_image_url text,
  about_title text not null default 'Calidad honesta, trato directo.',
  about_body text not null default 'Cada producto es seleccionado y verificado para brindarte soporte real, frescura y durabilidad. Nuestro catálogo, precios y promociones se actualizan al instante para que compres con total claridad.',
  footer_text text not null default 'Todos los derechos reservados.',
  instagram_url text not null default '',
  facebook_url text not null default '',
  tiktok_url text not null default '',
  show_floating_whatsapp boolean not null default true,
  whatsapp_greeting text not null default 'Hola, quiero confirmar el siguiente pedido:',
  theme jsonb not null default '{
    "primary": "#1F2421",
    "primaryHover": "#323A35",
    "secondary": "#C4A484",
    "accent": "#B4533C",
    "bg": "#FAF9F6",
    "surface": "#FFFFFF",
    "surfaceAlt": "#F4F2ED",
    "text": "#1C1917",
    "textMuted": "#5F5A54",
    "border": "#E5E0D8",
    "headerBg": "#FAF9F6",
    "headerText": "#1C1917",
    "announcementBg": "#1F2421",
    "announcementText": "#FAF9F6",
    "footerBg": "#1B1917",
    "footerText": "#E8E4DC",
    "buttonText": "#FFFFFF",
    "whatsappColor": "#1F8A55",
    "fontPairing": "editorial",
    "darkModeDefault": false
  }'::jsonb,
  updated_at timestamptz not null default now()
);

create trigger site_settings_updated_at
  before update on public.site_settings
  for each row execute function private.set_updated_at();

alter table public.site_settings enable row level security;

create policy "site_settings_public_read"
  on public.site_settings for select
  to anon, authenticated
  using (true);

create policy "site_settings_admin_insert"
  on public.site_settings for insert
  to authenticated
  with check ((select private.is_admin()));

create policy "site_settings_admin_update"
  on public.site_settings for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- 4. Promotions (daily announcement bar, banner, popup)
create table if not exists public.promotions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  badge_text text not null default 'Promoción del día',
  cta_label text not null default 'Ver oferta',
  cta_link text not null default '#catalogo',
  image_url text,
  discount_code text not null default '',
  placement text not null default 'both' check (placement in ('bar', 'banner', 'popup', 'both')),
  bg_color text,
  text_color text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_promotions_active_sort
  on public.promotions (is_active, sort_order);

alter table public.promotions enable row level security;

create policy "promotions_anon_read"
  on public.promotions for select
  to anon
  using (is_active = true);

create policy "promotions_auth_read"
  on public.promotions for select
  to authenticated
  using (is_active = true or (select private.is_admin()));

create policy "promotions_admin_insert"
  on public.promotions for insert
  to authenticated
  with check ((select private.is_admin()));

create policy "promotions_admin_update"
  on public.promotions for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "promotions_admin_delete"
  on public.promotions for delete
  to authenticated
  using ((select private.is_admin()));

-- 5. Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  image_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_categories_active_sort
  on public.categories (is_active, sort_order);

alter table public.categories enable row level security;

create policy "categories_anon_read"
  on public.categories for select
  to anon
  using (is_active = true);

create policy "categories_auth_read"
  on public.categories for select
  to authenticated
  using (is_active = true or (select private.is_admin()));

create policy "categories_admin_insert"
  on public.categories for insert
  to authenticated
  with check ((select private.is_admin()));

create policy "categories_admin_update"
  on public.categories for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "categories_admin_delete"
  on public.categories for delete
  to authenticated
  using ((select private.is_admin()));

-- 6. Products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  short_description text not null default '',
  description text not null default '',
  price numeric(12,2) not null check (price >= 0),
  compare_at_price numeric(12,2) check (compare_at_price is null or compare_at_price >= 0),
  badge text not null default '',
  is_featured boolean not null default false,
  is_active boolean not null default true,
  in_stock boolean not null default true,
  sku text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category_id on public.products (category_id);
create index if not exists idx_products_active_sort on public.products (is_active, sort_order);
create index if not exists idx_products_featured on public.products (is_featured) where is_active = true;

create trigger products_updated_at
  before update on public.products
  for each row execute function private.set_updated_at();

alter table public.products enable row level security;

create policy "products_anon_read"
  on public.products for select
  to anon
  using (is_active = true);

create policy "products_auth_read"
  on public.products for select
  to authenticated
  using (is_active = true or (select private.is_admin()));

create policy "products_admin_insert"
  on public.products for insert
  to authenticated
  with check ((select private.is_admin()));

create policy "products_admin_update"
  on public.products for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "products_admin_delete"
  on public.products for delete
  to authenticated
  using ((select private.is_admin()));

-- 7. Product Images (multiple photos per product)
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  storage_path text,
  alt text not null default '',
  is_primary boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_images_product_sort
  on public.product_images (product_id, is_primary desc, sort_order);

alter table public.product_images enable row level security;

create policy "product_images_public_read"
  on public.product_images for select
  to anon, authenticated
  using (true);

create policy "product_images_admin_insert"
  on public.product_images for insert
  to authenticated
  with check ((select private.is_admin()));

create policy "product_images_admin_update"
  on public.product_images for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "product_images_admin_delete"
  on public.product_images for delete
  to authenticated
  using ((select private.is_admin()));

-- 8. Product Variants (size / color / measure with independent price)
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  label text not null,
  price numeric(12,2) not null check (price >= 0),
  compare_at_price numeric(12,2) check (compare_at_price is null or compare_at_price >= 0),
  in_stock boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_variants_product_sort
  on public.product_variants (product_id, sort_order);

alter table public.product_variants enable row level security;

create policy "product_variants_public_read"
  on public.product_variants for select
  to anon, authenticated
  using (true);

create policy "product_variants_admin_insert"
  on public.product_variants for insert
  to authenticated
  with check ((select private.is_admin()));

create policy "product_variants_admin_update"
  on public.product_variants for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "product_variants_admin_delete"
  on public.product_variants for delete
  to authenticated
  using ((select private.is_admin()));

-- 9. Editable Benefits
create table if not exists public.benefits (
  id uuid primary key default gen_random_uuid(),
  icon text not null default 'ShieldCheck',
  title text not null,
  description text not null,
  is_active boolean not null default true,
  sort_order integer not null default 0
);

alter table public.benefits enable row level security;

create policy "benefits_anon_read"
  on public.benefits for select
  to anon
  using (is_active = true);

create policy "benefits_auth_read"
  on public.benefits for select
  to authenticated
  using (is_active = true or (select private.is_admin()));

create policy "benefits_admin_insert"
  on public.benefits for insert
  to authenticated
  with check ((select private.is_admin()));

create policy "benefits_admin_update"
  on public.benefits for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "benefits_admin_delete"
  on public.benefits for delete
  to authenticated
  using ((select private.is_admin()));

-- 10. Editable FAQs
create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  is_active boolean not null default true,
  sort_order integer not null default 0
);

alter table public.faqs enable row level security;

create policy "faqs_anon_read"
  on public.faqs for select
  to anon
  using (is_active = true);

create policy "faqs_auth_read"
  on public.faqs for select
  to authenticated
  using (is_active = true or (select private.is_admin()));

create policy "faqs_admin_insert"
  on public.faqs for insert
  to authenticated
  with check ((select private.is_admin()));

create policy "faqs_admin_update"
  on public.faqs for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "faqs_admin_delete"
  on public.faqs for delete
  to authenticated
  using ((select private.is_admin()));

-- 11. Editable Testimonials
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  author_name text not null,
  author_location text not null default '',
  rating integer not null default 5 check (rating between 1 and 5),
  comment text not null,
  is_active boolean not null default true,
  sort_order integer not null default 0
);

alter table public.testimonials enable row level security;

create policy "testimonials_anon_read"
  on public.testimonials for select
  to anon
  using (is_active = true);

create policy "testimonials_auth_read"
  on public.testimonials for select
  to authenticated
  using (is_active = true or (select private.is_admin()));

create policy "testimonials_admin_insert"
  on public.testimonials for insert
  to authenticated
  with check ((select private.is_admin()));

create policy "testimonials_admin_update"
  on public.testimonials for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "testimonials_admin_delete"
  on public.testimonials for delete
  to authenticated
  using ((select private.is_admin()));

-- 12. Orders (public insert right before WhatsApp redirect; admin-only read/update/delete)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique check (length(trim(order_code)) between 4 and 32),
  customer_name text not null check (length(trim(customer_name)) between 2 and 120),
  customer_phone text not null check (length(trim(customer_phone)) between 6 and 40),
  customer_address text not null check (length(trim(customer_address)) between 5 and 300),
  customer_note text not null default '' check (length(customer_note) <= 500),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) > 0),
  subtotal numeric(12,2) not null check (subtotal >= 0),
  total numeric(12,2) not null check (total >= 0),
  currency_code text not null default 'COP',
  status text not null default 'nuevo' check (status in ('nuevo', 'confirmado', 'en_camino', 'entregado', 'cancelado')),
  whatsapp_sent boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_orders_created_at on public.orders (created_at desc);
create index if not exists idx_orders_status on public.orders (status);

alter table public.orders enable row level security;

create policy "orders_public_insert"
  on public.orders for insert
  to anon, authenticated
  with check (
    status = 'nuevo'
    and total >= 0
    and jsonb_typeof(items) = 'array'
    and jsonb_array_length(items) > 0
  );

create policy "orders_admin_select"
  on public.orders for select
  to authenticated
  using ((select private.is_admin()));

create policy "orders_admin_update"
  on public.orders for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "orders_admin_delete"
  on public.orders for delete
  to authenticated
  using ((select private.is_admin()));

-- 13. Explicit least-privilege table grants
grant usage on schema public to anon, authenticated;

grant select on
  public.site_settings,
  public.promotions,
  public.categories,
  public.products,
  public.product_images,
  public.product_variants,
  public.benefits,
  public.faqs,
  public.testimonials
to anon, authenticated;

grant insert on public.orders to anon, authenticated;

grant select on public.admin_users to authenticated;
grant insert, update, delete on
  public.site_settings,
  public.promotions,
  public.categories,
  public.products,
  public.product_images,
  public.product_variants,
  public.benefits,
  public.faqs,
  public.testimonials
to authenticated;
grant select, update, delete on public.orders to authenticated;

-- 14. Storage bucket for product photos, logo, hero, and promotion images
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'store-media',
  'store-media',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "store_media_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'store-media');

create policy "store_media_admin_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'store-media' and (select private.is_admin()));

create policy "store_media_admin_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'store-media' and (select private.is_admin()))
  with check (bucket_id = 'store-media' and (select private.is_admin()));

create policy "store_media_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'store-media' and (select private.is_admin()));
