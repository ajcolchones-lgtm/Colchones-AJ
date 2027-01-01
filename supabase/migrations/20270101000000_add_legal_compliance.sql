-- Add legal, privacy, cookies, third-party, local law, and image rights fields to site_settings
alter table public.site_settings
  add column if not exists legal_name text not null default 'Colchones AJ',
  add column if not exists tax_id text not null default '',
  add column if not exists country text not null default 'Colombia',
  add column if not exists privacy_policy text not null default '',
  add column if not exists terms_conditions text not null default '',
  add column if not exists refund_policy text not null default '',
  add column if not exists cookies_policy text not null default '',
  add column if not exists third_party_notice text not null default '',
  add column if not exists local_law_notice text not null default '',
  add column if not exists images_rights_notice text not null default '',
  add column if not exists reviews_disclaimer text not null default 'Mostramos únicamente opiniones reales compartidas por nuestros clientes. Puedes editarlas o retirarlas desde el panel de administración.',
  add column if not exists show_cookie_banner boolean not null default true;
