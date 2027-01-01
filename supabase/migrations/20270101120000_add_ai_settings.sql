-- Add editable AI assistant settings to site_settings
alter table public.site_settings
  add column if not exists show_ai_chat boolean not null default true,
  add column if not exists ai_assistant_name text not null default 'Asistente AJ',
  add column if not exists ai_welcome_message text not null default '¡Hola! Soy el asistente virtual. Pregúntame por productos, medidas, precios, promociones, envíos o garantías.';
