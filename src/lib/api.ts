import { DEFAULT_STORE_DATA } from './defaults';
import { MEDIA_BUCKET, supabase } from './supabase';
import { mergeTheme } from './theme';
import type {
  Benefit,
  Category,
  FAQ,
  OrderItemSnapshot,
  OrderRecord,
  OrderStatus,
  Product,
  ProductImage,
  ProductVariant,
  Promotion,
  SiteSettings,
  StoreData,
  Testimonial,
} from '../types';

export async function fetchStoreData(includeInactive = false): Promise<StoreData> {
  if (!supabase) return DEFAULT_STORE_DATA;

  const [
    settingsRes,
    promotionsRes,
    categoriesRes,
    productsRes,
    benefitsRes,
    faqsRes,
    testimonialsRes,
  ] = await Promise.all([
    supabase.from('site_settings').select('*').eq('id', 1).maybeSingle(),
    (includeInactive
      ? supabase.from('promotions').select('*')
      : supabase.from('promotions').select('*').eq('is_active', true)
    ).order('sort_order', { ascending: true }),
    (includeInactive
      ? supabase.from('categories').select('*')
      : supabase.from('categories').select('*').eq('is_active', true)
    ).order('sort_order', { ascending: true }),
    (includeInactive
      ? supabase
          .from('products')
          .select('*, product_images(*), product_variants(*)')
      : supabase
          .from('products')
          .select('*, product_images(*), product_variants(*)')
          .eq('is_active', true)
    ).order('sort_order', { ascending: true }),
    (includeInactive
      ? supabase.from('benefits').select('*')
      : supabase.from('benefits').select('*').eq('is_active', true)
    ).order('sort_order', { ascending: true }),
    (includeInactive
      ? supabase.from('faqs').select('*')
      : supabase.from('faqs').select('*').eq('is_active', true)
    ).order('sort_order', { ascending: true }),
    (includeInactive
      ? supabase.from('testimonials').select('*')
      : supabase.from('testimonials').select('*').eq('is_active', true)
    ).order('sort_order', { ascending: true }),
  ]);

  const firstError =
    settingsRes.error ||
    promotionsRes.error ||
    categoriesRes.error ||
    productsRes.error ||
    benefitsRes.error ||
    faqsRes.error ||
    testimonialsRes.error;
  if (firstError) {
    throw firstError;
  }

  const settingsRow = settingsRes.data as SiteSettings | null;
  const settings: SiteSettings = settingsRow
    ? { ...DEFAULT_STORE_DATA.settings, ...settingsRow, theme: mergeTheme(settingsRow.theme) }
    : DEFAULT_STORE_DATA.settings;

  const products: Product[] = ((productsRes.data as Product[] | null) ?? []).map((p) => ({
    ...p,
    price: Number(p.price),
    compare_at_price: p.compare_at_price !== null ? Number(p.compare_at_price) : null,
    product_images: [...(p.product_images ?? [])].sort(
      (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order
    ),
    product_variants: [...(p.product_variants ?? [])]
      .map((v) => ({
        ...v,
        price: Number(v.price),
        compare_at_price: v.compare_at_price !== null ? Number(v.compare_at_price) : null,
      }))
      .sort((a, b) => a.sort_order - b.sort_order),
  }));

  // If DB is completely empty (e.g. before seed), fall back gracefully so storefront stays beautiful
  const hasDbSettings = Boolean(settingsRow);
  if (!hasDbSettings && products.length === 0 && !includeInactive) {
    return DEFAULT_STORE_DATA;
  }

  return {
    settings,
    promotions: (promotionsRes.data as Promotion[] | null) ?? [],
    categories: (categoriesRes.data as Category[] | null) ?? [],
    products,
    benefits: (benefitsRes.data as Benefit[] | null) ?? [],
    faqs: (faqsRes.data as FAQ[] | null) ?? [],
    testimonials: (testimonialsRes.data as Testimonial[] | null) ?? [],
  };
}

export async function checkIsAdmin(userId: string): Promise<boolean> {
  if (!supabase) return false;
  const { data, error } = await supabase
    .from('admin_users')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) return false;
  return Boolean(data);
}

export async function uploadMediaFile(
  file: File,
  folder = 'products'
): Promise<{ url: string; path: string }> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const path = `${folder}/${safeName}`;

  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type || 'image/jpeg',
  });

  if (error) throw error;

  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  return { url: data.publicUrl, path };
}

export async function deleteMediaFile(storagePath: string | null): Promise<void> {
  if (!supabase || !storagePath) return;
  await supabase.storage.from(MEDIA_BUCKET).remove([storagePath]);
}

export async function createOrderRecord(payload: {
  order_code: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  customer_note: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  total: number;
  currency_code: string;
}): Promise<void> {
  if (!supabase) return;
  // Intentionally no .select() because anon role has INSERT-only permission on orders.
  const { error } = await supabase.from('orders').insert({
    ...payload,
    status: 'nuevo',
    whatsapp_sent: true,
  });
  if (error) {
    throw error;
  }
}

export async function saveSiteSettings(settings: Partial<SiteSettings>): Promise<SiteSettings> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { updated_at: _unused, ...clean } = settings;
  const { data, error } = await supabase
    .from('site_settings')
    .upsert({ ...clean, id: 1 }, { onConflict: 'id' })
    .select('*')
    .single();
  if (error) throw error;
  const row = data as SiteSettings;
  return { ...row, theme: mergeTheme(row.theme) };
}

export async function savePromotion(promo: Partial<Promotion> & { id?: string }): Promise<Promotion> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { created_at: _unused, ...clean } = promo;
  if (clean.id) {
    const { data, error } = await supabase
      .from('promotions')
      .update(clean)
      .eq('id', clean.id)
      .select('*')
      .single();
    if (error) throw error;
    return data as Promotion;
  }
  const { id: _id, ...insertData } = clean;
  const { data, error } = await supabase.from('promotions').insert(insertData).select('*').single();
  if (error) throw error;
  return data as Promotion;
}

export async function deletePromotion(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { error } = await supabase.from('promotions').delete().eq('id', id);
  if (error) throw error;
}

export async function saveCategory(cat: Partial<Category> & { id?: string }): Promise<Category> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  if (cat.id) {
    const { data, error } = await supabase
      .from('categories')
      .update(cat)
      .eq('id', cat.id)
      .select('*')
      .single();
    if (error) throw error;
    return data as Category;
  }
  const { id: _id, ...insertData } = cat;
  const { data, error } = await supabase.from('categories').insert(insertData).select('*').single();
  if (error) throw error;
  return data as Category;
}

export async function deleteCategory(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw error;
}

export async function saveProduct(
  product: Partial<Product> & { id?: string }
): Promise<Product> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const {
    product_images: _imgs,
    product_variants: _vars,
    created_at: _c,
    ...clean
  } = product;

  if (clean.id) {
    const { data, error } = await supabase
      .from('products')
      .update(clean)
      .eq('id', clean.id)
      .select('*')
      .single();
    if (error) throw error;
    return data as Product;
  }
  const { id: _id, ...insertData } = clean;
  const { data, error } = await supabase.from('products').insert(insertData).select('*').single();
  if (error) throw error;
  return data as Product;
}

export async function deleteProduct(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw error;
}

export async function addProductImage(
  image: Omit<ProductImage, 'id'>
): Promise<ProductImage> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data, error } = await supabase
    .from('product_images')
    .insert(image)
    .select('*')
    .single();
  if (error) throw error;
  return data as ProductImage;
}

export async function setPrimaryProductImage(productId: string, imageId: string): Promise<void> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { error: e1 } = await supabase
    .from('product_images')
    .update({ is_primary: false })
    .eq('product_id', productId);
  if (e1) throw e1;
  const { error: e2 } = await supabase
    .from('product_images')
    .update({ is_primary: true })
    .eq('id', imageId);
  if (e2) throw e2;
}

export async function updateProductImageOrder(
  updates: { id: string; sort_order: number }[]
): Promise<void> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  await Promise.all(
    updates.map((u) =>
      supabase!.from('product_images').update({ sort_order: u.sort_order }).eq('id', u.id)
    )
  );
}

export async function updateProductImageAlt(imageId: string, alt: string): Promise<void> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { error } = await supabase
    .from('product_images')
    .update({ alt: alt.trim() })
    .eq('id', imageId);
  if (error) throw error;
}

export async function deleteProductImage(image: ProductImage): Promise<void> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { error } = await supabase.from('product_images').delete().eq('id', image.id);
  if (error) throw error;
  if (image.storage_path) {
    await deleteMediaFile(image.storage_path);
  }
}

export async function replaceProductVariants(
  productId: string,
  variants: Omit<ProductVariant, 'id' | 'product_id'>[]
): Promise<ProductVariant[]> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { error: delErr } = await supabase
    .from('product_variants')
    .delete()
    .eq('product_id', productId);
  if (delErr) throw delErr;
  if (variants.length === 0) return [];
  const rows = variants.map((v, idx) => ({
    product_id: productId,
    label: v.label,
    price: v.price,
    compare_at_price: v.compare_at_price,
    in_stock: v.in_stock,
    sort_order: idx + 1,
  }));
  const { data, error } = await supabase.from('product_variants').insert(rows).select('*');
  if (error) throw error;
  return data as ProductVariant[];
}

export async function saveBenefit(item: Partial<Benefit> & { id?: string }): Promise<Benefit> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  if (item.id) {
    const { data, error } = await supabase
      .from('benefits')
      .update(item)
      .eq('id', item.id)
      .select('*')
      .single();
    if (error) throw error;
    return data as Benefit;
  }
  const { id: _id, ...insertData } = item;
  const { data, error } = await supabase.from('benefits').insert(insertData).select('*').single();
  if (error) throw error;
  return data as Benefit;
}

export async function deleteBenefit(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { error } = await supabase.from('benefits').delete().eq('id', id);
  if (error) throw error;
}

export async function saveFaq(item: Partial<FAQ> & { id?: string }): Promise<FAQ> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  if (item.id) {
    const { data, error } = await supabase
      .from('faqs')
      .update(item)
      .eq('id', item.id)
      .select('*')
      .single();
    if (error) throw error;
    return data as FAQ;
  }
  const { id: _id, ...insertData } = item;
  const { data, error } = await supabase.from('faqs').insert(insertData).select('*').single();
  if (error) throw error;
  return data as FAQ;
}

export async function deleteFaq(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { error } = await supabase.from('faqs').delete().eq('id', id);
  if (error) throw error;
}

export async function saveTestimonial(
  item: Partial<Testimonial> & { id?: string }
): Promise<Testimonial> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  if (item.id) {
    const { data, error } = await supabase
      .from('testimonials')
      .update(item)
      .eq('id', item.id)
      .select('*')
      .single();
    if (error) throw error;
    return data as Testimonial;
  }
  const { id: _id, ...insertData } = item;
  const { data, error } = await supabase
    .from('testimonials')
    .insert(insertData)
    .select('*')
    .single();
  if (error) throw error;
  return data as Testimonial;
}

export async function deleteTestimonial(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { error } = await supabase.from('testimonials').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchOrders(): Promise<OrderRecord[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return ((data as OrderRecord[] | null) ?? []).map((o) => ({
    ...o,
    subtotal: Number(o.subtotal),
    total: Number(o.total),
  }));
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<void> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { error } = await supabase.from('orders').update({ status }).eq('id', id);
  if (error) throw error;
}

export async function deleteOrder(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { error } = await supabase.from('orders').delete().eq('id', id);
  if (error) throw error;
}
