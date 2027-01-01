-- Initial editable demo data for Colchones AJ (safe to re-run with ON CONFLICT)

insert into public.site_settings (
  id,
  business_name,
  tagline,
  whatsapp_number,
  phone_display,
  email,
  address,
  city,
  schedule,
  currency_code,
  currency_symbol,
  hero_badge,
  hero_title,
  hero_subtitle,
  hero_cta_label,
  hero_secondary_cta_label,
  hero_image_url,
  about_title,
  about_body,
  footer_text,
  show_floating_whatsapp,
  whatsapp_greeting
) values (
  1,
  'Colchones AJ',
  'Descanso ortopédico y diseño hecho para durar',
  '573043594891',
  '+57 304 359 4891',
  'ajcolchones@gmail.com',
  'Entregas a domicilio — consulta cobertura',
  'Colombia',
  'Lun - Sáb: 8:00 a.m. - 7:00 p.m.',
  'COP',
  '$',
  'Descanso certificado',
  'El descanso que tu cuerpo merece, cada noche.',
  'Colchones ortopédicos, bases cama y accesorios con acabados superiores. Elige tu medida y finaliza tu pedido en segundos por WhatsApp.',
  'Explorar catálogo',
  'Ver promoción del día',
  '/images/hero-bedroom.jpg',
  'Calidad real, atención directa.',
  'Creemos que elegir tu colchón o renovar tu negocio debe ser claro y confiable. Por eso te mostramos cada producto en detalle, con precios actualizados y asesoría directa por WhatsApp para ayudarte a tomar la mejor decisión.',
  'Todos los derechos reservados.',
  true,
  'Hola, quiero confirmar el siguiente pedido:'
)
on conflict (id) do nothing;

-- Promotions
insert into public.promotions (title, message, badge_text, cta_label, cta_link, image_url, discount_code, placement, is_active, sort_order)
select * from (values
  (
    'Hasta 20% OFF en referencias seleccionadas',
    'Por compra de colchón ortopédico o Pillow Top hoy, recibe asesoría de medida y descuento especial al confirmar por WhatsApp.',
    'Promoción del día',
    'Ver ofertas',
    '#catalogo',
    '/images/colchon-pillowtop.jpg',
    'HOYAJ',
    'both',
    true,
    1
  )
) as v(title, message, badge_text, cta_label, cta_link, image_url, discount_code, placement, is_active, sort_order)
where not exists (select 1 from public.promotions);

-- Categories
insert into public.categories (name, slug, description, image_url, is_active, sort_order) values
  ('Colchones Ortopédicos', 'colchones-ortopedicos', 'Soporte firme e intermedio para el cuidado de tu espalda.', '/images/colchon-ortopedico.jpg', true, 1),
  ('Colchones Pillow Top', 'colchones-pillow-top', 'Capas acolchadas de confort superior y resortes independientes.', '/images/colchon-pillowtop.jpg', true, 2),
  ('Bases Cama', 'bases-cama', 'Estructuras tapizadas en lino con patas en madera sólida.', '/images/base-cama.jpg', true, 3),
  ('Almohadas y Accesorios', 'almohadas-accesorios', 'Complementos ergonómicos y frescos para completar tu cama.', '/images/almohadas-memory.jpg', true, 4)
on conflict (slug) do nothing;

-- Products
insert into public.products (category_id, name, slug, short_description, description, price, compare_at_price, badge, is_featured, is_active, in_stock, sku, sort_order)
select
  c.id,
  p.name,
  p.slug,
  p.short_description,
  p.description,
  p.price,
  p.compare_at_price,
  p.badge,
  p.is_featured,
  true,
  true,
  p.sku,
  p.sort_order
from (values
  (
    'colchones-ortopedicos',
    'Colchón Ortopédico Vital',
    'colchon-ortopedico-vital',
    'Soporte firme con espuma de alta densidad y tela jacquard transpirable.',
    'Diseñado para brindar alineación natural a tu columna durante toda la noche. Cuenta con núcleo ortopédico de alta densidad, acolchado en tela jacquard fresca y manijas laterales reforzadas para facilitar su rotación.',
    890000::numeric,
    1090000::numeric,
    'Más vendido',
    true,
    'AJ-ORT-01',
    1
  ),
  (
    'colchones-pillow-top',
    'Colchón Imperial Pillow Top',
    'colchon-imperial-pillow-top',
    'Resortes pocket independientes y doble capa Euro-top ultra confortable.',
    'Combina la suavidad envolvente de su Euro-top acolchado con resortes pocket embolsados individualmente que evitan la transferencia de movimiento. Acabado en laterales azul pizarra con costura vertical de alta resistencia.',
    1390000::numeric,
    1690000::numeric,
    'Oferta',
    true,
    'AJ-PIL-02',
    2
  ),
  (
    'bases-cama',
    'Base Cama Dividida Lino',
    'base-cama-dividida-lino',
    'Tapizado en tela lino tono arena con patas cónicas en madera natural.',
    'Estructura reforzada de fácil acceso gracias a su diseño dividido en dos módulos. Tapizada en lino resistente de tacto suave y sostenida por patas en madera sólida que aportan estabilidad y estilo minimalista.',
    540000::numeric,
    620000::numeric,
    'Nuevo',
    true,
    'AJ-BAS-03',
    3
  ),
  (
    'almohadas-accesorios',
    'Set x2 Almohadas Memory Foam',
    'set-almohadas-memory-foam',
    'Espuma viscoelástica ergonómica con funda desmontable de punto bambú.',
    'Se adaptan suavemente al contorno del cuello y los hombros aliviando la tensión acumulada. Su funda transpirable es fresca al tacto y fácil de lavar.',
    189000::numeric,
    240000::numeric,
    'Oferta',
    false,
    'AJ-ALM-04',
    4
  )
) as p(category_slug, name, slug, short_description, description, price, compare_at_price, badge, is_featured, sku, sort_order)
join public.categories c on c.slug = p.category_slug
on conflict (slug) do nothing;

-- Product Images (multiple photos per product!)
insert into public.product_images (product_id, url, alt, is_primary, sort_order)
select pr.id, img.url, img.alt, img.is_primary, img.sort_order
from (values
  ('colchon-ortopedico-vital', '/images/colchon-ortopedico.jpg', 'Vista completa Colchón Ortopédico Vital', true, 1),
  ('colchon-ortopedico-vital', '/images/colchon-detalle.jpg', 'Detalle del acolchado y manija lateral', false, 2),
  ('colchon-ortopedico-vital', '/images/hero-bedroom.jpg', 'Colchón ambientado en dormitorio moderno', false, 3),
  ('colchon-imperial-pillow-top', '/images/colchon-pillowtop.jpg', 'Vista completa Colchón Imperial Pillow Top', true, 1),
  ('colchon-imperial-pillow-top', '/images/colchon-detalle.jpg', 'Textura de tela jacquard respirable', false, 2),
  ('base-cama-dividida-lino', '/images/base-cama.jpg', 'Base Cama Dividida en lino arena', true, 1),
  ('set-almohadas-memory-foam', '/images/almohadas-memory.jpg', 'Par de almohadas ergonómicas memory foam', true, 1)
) as img(product_slug, url, alt, is_primary, sort_order)
join public.products pr on pr.slug = img.product_slug
where not exists (
  select 1 from public.product_images existing
  where existing.product_id = pr.id and existing.url = img.url
);

-- Product Variants (sizes with independent pricing)
insert into public.product_variants (product_id, label, price, compare_at_price, in_stock, sort_order)
select pr.id, v.label, v.price, v.compare_at_price, true, v.sort_order
from (values
  ('colchon-ortopedico-vital', 'Sencillo (100×190)', 750000::numeric, 920000::numeric, 1),
  ('colchon-ortopedico-vital', 'Semidoble (120×190)', 820000::numeric, 990000::numeric, 2),
  ('colchon-ortopedico-vital', 'Doble (140×190)', 890000::numeric, 1090000::numeric, 3),
  ('colchon-ortopedico-vital', 'Queen (160×190)', 1080000::numeric, 1290000::numeric, 4),
  ('colchon-ortopedico-vital', 'King (200×200)', 1390000::numeric, 1650000::numeric, 5),
  ('colchon-imperial-pillow-top', 'Semidoble (120×190)', 1190000::numeric, 1450000::numeric, 1),
  ('colchon-imperial-pillow-top', 'Doble (140×190)', 1390000::numeric, 1690000::numeric, 2),
  ('colchon-imperial-pillow-top', 'Queen (160×190)', 1590000::numeric, 1950000::numeric, 3),
  ('colchon-imperial-pillow-top', 'King (200×200)', 1990000::numeric, 2390000::numeric, 4),
  ('base-cama-dividida-lino', 'Sencillo (100×190)', 440000::numeric, 510000::numeric, 1),
  ('base-cama-dividida-lino', 'Doble (140×190)', 540000::numeric, 620000::numeric, 2),
  ('base-cama-dividida-lino', 'Queen (160×190)', 640000::numeric, 740000::numeric, 3),
  ('base-cama-dividida-lino', 'King (200×200)', 790000::numeric, 910000::numeric, 4),
  ('set-almohadas-memory-foam', 'Estándar (50×70 cm)', 189000::numeric, 240000::numeric, 1),
  ('set-almohadas-memory-foam', 'King (50×90 cm)', 239000::numeric, 290000::numeric, 2)
) as v(product_slug, label, price, compare_at_price, sort_order)
join public.products pr on pr.slug = v.product_slug
where not exists (
  select 1 from public.product_variants existing
  where existing.product_id = pr.id and existing.label = v.label
);

-- Benefits
insert into public.benefits (icon, title, description, is_active, sort_order)
select * from (values
  ('Truck', 'Entrega segura', 'Coordinamos el envío directamente contigo por WhatsApp hasta la puerta de tu casa.', true, 1),
  ('ShieldCheck', 'Garantía real', 'Respaldamos nuestros materiales y acabados con atención personalizada postventa.', true, 2),
  ('MessageCircle', 'Compra fácil y directa', 'Sin registros complicados: arma tu carrito y confirma tu pedido en un mensaje.', true, 3),
  ('Sparkles', 'Fotos reales y completas', 'Revisa cada ángulo del producto en tamaño completo antes de elegir tu medida.', true, 4)
) as v(icon, title, description, is_active, sort_order)
where not exists (select 1 from public.benefits);

-- FAQs
insert into public.faqs (question, answer, is_active, sort_order)
select * from (values
  ('¿Cómo realizo un pedido?', 'Agrega los productos y medidas que desees al carrito, completa tu nombre, teléfono y dirección, y presiona Enviar por WhatsApp. Recibirás confirmación inmediata de disponibilidad y entrega.', true, 1),
  ('¿Qué medios de pago aceptan?', 'Puedes coordinar transferencia, Nequi, Daviplata o pago contraentrega según tu ciudad al momento de confirmar el pedido por WhatsApp.', true, 2),
  ('¿Puedo ver el producto en otra medida o color?', 'Sí, muchos productos incluyen variantes de medida con precio actualizado. Si necesitas una medida especial, déjalo escrito en las notas del pedido.', true, 3),
  ('¿Cuánto tarda la entrega?', 'El tiempo varía según la ciudad y disponibilidad de inventario. Al recibir tu mensaje te confirmamos fecha y franja horaria exacta.', true, 4)
) as v(question, answer, is_active, sort_order)
where not exists (select 1 from public.faqs);

-- Testimonials
insert into public.testimonials (author_name, author_location, rating, comment, is_active, sort_order)
select * from (values
  ('Laura M.', 'Bogotá', 5, 'Excelente atención por WhatsApp. El colchón ortopédico llegó puntual, súper cómodo y tal como se ve en las fotos.', true, 1),
  ('Carlos R.', 'Medellín', 5, 'La base cama dividida en lino quedó hermosa en mi habitación. Muy firmes las patas y fácil de armar.', true, 2),
  ('Andrea G.', 'Cali', 5, 'Las almohadas memory foam cambiaron mi descanso. Proceso de compra muy rápido y claro.', true, 3)
) as v(author_name, author_location, rating, comment, is_active, sort_order)
where not exists (select 1 from public.testimonials);
