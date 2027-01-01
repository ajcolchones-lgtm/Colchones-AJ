export type FontPairing = 'editorial' | 'modern' | 'classic';

export interface ThemeConfig {
  primary: string;
  primaryHover: string;
  secondary: string;
  accent: string;
  bg: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  border: string;
  headerBg: string;
  headerText: string;
  announcementBg: string;
  announcementText: string;
  footerBg: string;
  footerText: string;
  buttonText: string;
  whatsappColor: string;
  fontPairing: FontPairing;
  darkModeDefault: boolean;
}

export interface SiteSettings {
  id: number;
  business_name: string;
  tagline: string;
  logo_url: string | null;
  favicon_url: string | null;
  whatsapp_number: string;
  phone_display: string;
  email: string;
  address: string;
  city: string;
  schedule: string;
  currency_code: string;
  currency_symbol: string;
  hero_badge: string;
  hero_title: string;
  hero_subtitle: string;
  hero_cta_label: string;
  hero_secondary_cta_label: string;
  hero_image_url: string | null;
  about_title: string;
  about_body: string;
  footer_text: string;
  instagram_url: string;
  facebook_url: string;
  tiktok_url: string;
  show_floating_whatsapp: boolean;
  whatsapp_greeting: string;
  legal_name: string;
  tax_id: string;
  country: string;
  privacy_policy: string;
  terms_conditions: string;
  refund_policy: string;
  cookies_policy: string;
  third_party_notice: string;
  local_law_notice: string;
  images_rights_notice: string;
  reviews_disclaimer: string;
  show_cookie_banner: boolean;
  show_ai_chat: boolean;
  ai_assistant_name: string;
  ai_welcome_message: string;
  theme: ThemeConfig;
  updated_at?: string;
}

export interface Promotion {
  id: string;
  title: string;
  message: string;
  badge_text: string;
  cta_label: string;
  cta_link: string;
  image_url: string | null;
  discount_code: string;
  placement: 'bar' | 'banner' | 'popup' | 'both';
  bg_color: string | null;
  text_color: string | null;
  is_active: boolean;
  sort_order: number;
  starts_at: string | null;
  ends_at: string | null;
  created_at?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  storage_path: string | null;
  alt: string;
  is_primary: boolean;
  sort_order: number;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  label: string;
  price: number;
  compare_at_price: number | null;
  in_stock: boolean;
  sort_order: number;
}

export interface Product {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  short_description: string;
  description: string;
  price: number;
  compare_at_price: number | null;
  badge: string;
  is_featured: boolean;
  is_active: boolean;
  in_stock: boolean;
  sku: string;
  sort_order: number;
  created_at?: string;
  product_images?: ProductImage[];
  product_variants?: ProductVariant[];
}

export interface Benefit {
  id: string;
  icon: string;
  title: string;
  description: string;
  is_active: boolean;
  sort_order: number;
}

export interface FAQ {
  id: string;
  question: string;
  answer: string;
  is_active: boolean;
  sort_order: number;
}

export interface Testimonial {
  id: string;
  author_name: string;
  author_location: string;
  rating: number;
  comment: string;
  is_active: boolean;
  sort_order: number;
}

export interface CartItem {
  key: string; // productId::variantId or productId
  productId: string;
  variantId: string | null;
  name: string;
  variantLabel: string | null;
  unitPrice: number;
  imageUrl: string | null;
  quantity: number;
}

export type OrderStatus = 'nuevo' | 'confirmado' | 'en_camino' | 'entregado' | 'cancelado';

export interface OrderItemSnapshot {
  product_id: string;
  variant_id: string | null;
  name: string;
  variant_label: string | null;
  unit_price: number;
  quantity: number;
  subtotal: number;
}

export interface OrderRecord {
  id: string;
  order_code: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  customer_note: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  total: number;
  currency_code: string;
  status: OrderStatus;
  whatsapp_sent: boolean;
  created_at: string;
}

export interface StoreData {
  settings: SiteSettings;
  promotions: Promotion[];
  categories: Category[];
  products: Product[];
  benefits: Benefit[];
  faqs: FAQ[];
  testimonials: Testimonial[];
}
