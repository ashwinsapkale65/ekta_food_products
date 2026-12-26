export type OrderStatus =
  | 'order_placed'
  | 'confirmed'
  | 'processing'
  | 'packed'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'return_requested'
  | 'returned'
  | 'refunded';

export type PaymentMethod = 'cod' | 'razorpay' | 'upi';
export type PaymentStatus = 'pending' | 'authorized' | 'paid' | 'failed' | 'refunded' | 'partial_refund';

export type AdminRoleSlug =
  | 'super_admin'
  | 'order_manager'
  | 'product_manager'
  | 'content_manager'
  | 'analytics_viewer';

export interface ThemeConfig {
  brandName: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  headingFont: 'Fraunces' | 'Playfair Display' | 'DM Serif Display' | 'DM Sans';
  bodyFont: 'DM Sans' | 'Inter' | 'Plus Jakarta Sans';
  buttonStyle: 'pill' | 'rounded' | 'sharp';
  borderRadius: 'soft' | 'medium' | 'crisp';
  cardStyle: 'warm-editorial' | 'elevated' | 'bordered';
  headerStyle: 'clean' | 'floating' | 'centered';
  footerStyle: 'dark-espresso' | 'warm-cream';
  announcementEnabled: boolean;
  announcementText: string;
  announcementUrl: string;
  announcementBg: string;
  animationsEnabled: boolean;
  mode: 'light' | 'warm-dark';
}

export interface SiteSettings {
  businessName: string;
  legalName: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  whatsapp: string;
  email: string;
  businessHours: string;
  socialInstagram: string;
  socialFacebook: string;
  socialYoutube: string;
  gstNumber: string;
  fssaiNumber: string;
  currency: string;
  currencySymbol: string;
  defaultTaxRateBps: number;
  defaultShippingFeePaise: number;
  freeShippingThresholdPaise: number;
  minOrderPaise: number;
  codEnabled: boolean;
  razorpayEnabled: boolean;
  upiEnabled: boolean;
  guestCheckoutEnabled: boolean;
  registrationEnabled: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  invoiceFooterNote: string;
  seoDefaultTitle: string;
  seoDefaultDescription: string;
  demoDisclaimerEnabled: boolean;
  demoDisclaimerText: string;
  orderNotificationsEmailEnabled: boolean;
  orderNotificationsWhatsappEnabled: boolean;
  policyPrivacy: string;
  policyTerms: string;
  policyShipping: string;
  policyRefund: string;
}

export interface HeroSlide {
  id: string;
  eyebrow: string;
  headline: string;
  subtext: string;
  imageUrl: string;
  primaryCtaLabel: string;
  primaryCtaUrl: string;
  secondaryCtaLabel?: string;
  secondaryCtaUrl?: string;
}

export interface ProductLine {
  id: number;
  name: string;
  slug: string;
  tagline: string | null;
  description: string | null;
  hero_image_url: string | null;
  card_image_url: string | null;
  accent_color: string;
  bg_color: string;
  cta_label: string;
  coming_soon: number;
  is_visible: number;
  display_order: number;
  seo_title: string | null;
  seo_description: string | null;
  category_count?: number;
  product_count?: number;
}

export interface PageSection {
  id?: number;
  section_key: string;
  section_type:
    | 'hero'
    | 'product_lines'
    | 'categories'
    | 'mood_finder'
    | 'bestsellers'
    | 'story'
    | 'recipes'
    | 'new_arrivals'
    | 'promo_banner'
    | 'offers'
    | 'why_choose'
    | 'testimonials'
    | 'quality'
    | 'b2b_cta'
    | 'faq'
    | 'newsletter'
    | 'social_gallery'
    | 'contact'
    | 'image_text'
    | 'video'
    | 'countdown'
    | 'rich_text'
    | 'product_collection';
  title: string;
  is_enabled: number | boolean;
  display_order: number;
  config: Record<string, unknown>;
}

export interface Category {
  id: number;
  parent_id: number | null;
  product_line_id: number | null;
  product_line_name?: string | null;
  product_line_slug?: string | null;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  display_order: number;
  is_visible: number;
  is_featured: number;
  seo_title: string | null;
  seo_description: string | null;
  product_count?: number;
}

export interface ProductVariant {
  id: number;
  product_id: number;
  label: string;
  sku: string;
  weight_grams: number;
  mrp_paise: number;
  sale_price_paise: number;
  is_default: number;
  is_active: number;
  display_order: number;
  stock_qty: number;
  reserved_qty: number;
  available_qty: number;
  low_stock_threshold: number;
}

export interface ProductImage {
  id: number;
  product_id: number;
  url: string;
  alt_text: string | null;
  image_type: 'primary' | 'gallery' | 'packaging' | 'cooked';
  display_order: number;
}

export interface Product {
  id: number;
  name: string;
  sku: string;
  slug: string;
  product_line_id: number | null;
  product_line_name?: string | null;
  product_line_slug?: string | null;
  category_id: number | null;
  category_name?: string | null;
  category_slug?: string | null;
  short_description: string | null;
  description: string | null;
  ingredients: string | null;
  nutrition: Record<string, string | number> | null;
  allergen_info: string | null;
  cooking_instructions: string | null;
  cooking_time_minutes: number | null;
  storage_instructions: string | null;
  shelf_life: string | null;
  food_labelling_info: string | null;
  veg_type: 'veg' | 'non_veg' | 'vegan';
  tax_rate_bps: number;
  badges: string[];
  attributes: Record<string, string>;
  is_visible: number;
  is_featured: number;
  is_bestseller: number;
  is_new_arrival: number;
  is_archived: number;
  is_demo: number;
  display_order: number;
  rating_avg: number;
  review_count: number;
  seo_title: string | null;
  seo_description: string | null;
  variants: ProductVariant[];
  images: ProductImage[];
  primary_image?: string | null;
  related_recipes?: RecipeSummary[];
  related_products?: Product[];
}

export interface RecipeSummary {
  id: number;
  title: string;
  slug: string;
  short_description: string | null;
  image_url: string | null;
  prep_time_minutes: number;
  cook_time_minutes: number;
  difficulty: 'Easy' | 'Medium' | 'Advanced';
  servings: number;
  cuisine_tag: string | null;
  tags: string[];
  is_featured: number;
  is_demo: number;
}

export interface RecipeDetail extends RecipeSummary {
  description: string | null;
  ingredients: { id: number; ingredient_text: string; quantity_text: string | null; display_order: number }[];
  steps: { id: number; step_number: number; instruction: string }[];
  products: Product[];
}

export interface PastaMood {
  id: number;
  name: string;
  slug: string;
  tagline: string | null;
  emoji: string | null;
  accent_color: string;
  image_url: string | null;
  display_order: number;
  is_visible: number;
  products: Product[];
  recipes: RecipeSummary[];
}

export interface NavItem {
  id: number;
  location: 'header' | 'footer_shop' | 'footer_company' | 'footer_legal';
  parent_id: number | null;
  label: string;
  url: string;
  is_external: number;
  is_visible: number;
  display_order: number;
}

export interface CartItemView {
  id: number;
  product_id: number;
  variant_id: number;
  product_name: string;
  product_slug: string;
  variant_label: string;
  sku: string;
  image_url: string | null;
  mrp_paise: number;
  unit_price_paise: number;
  tax_rate_bps: number;
  quantity: number;
  available_qty: number;
  saved_for_later: number;
  line_total_paise: number;
  savings_paise: number;
}

export interface CartSummary {
  cart_id: string;
  items: CartItemView[];
  saved_items: CartItemView[];
  coupon_code: string | null;
  coupon_message?: string | null;
  coupon_error?: string | null;
  item_count: number;
  subtotal_paise: number;
  mrp_total_paise: number;
  product_savings_paise: number;
  discount_paise: number;
  shipping_paise: number;
  free_shipping_threshold_paise: number;
  amount_to_free_shipping_paise: number;
  tax_paise: number;
  total_paise: number;
  min_order_paise: number;
  meets_min_order: boolean;
  has_stock_issue: boolean;
}

export interface CustomerUser {
  id: number;
  email: string;
  phone: string | null;
  full_name: string;
  marketing_opt_in: number;
  whatsapp_opt_in: number;
  segment: string;
  created_at: string;
}

export interface AdminUser {
  id: number;
  email: string;
  full_name: string;
  phone: string | null;
  role_slug: AdminRoleSlug;
  role_name: string;
  permissions: string[];
  is_active: number;
  last_login_at: string | null;
}

export interface OrderItemRecord {
  id: number;
  product_id: number | null;
  variant_id: number | null;
  product_name_snapshot: string;
  variant_label_snapshot: string;
  sku_snapshot: string;
  image_url_snapshot: string | null;
  unit_mrp_paise: number;
  unit_price_paise: number;
  tax_rate_bps: number;
  quantity: number;
  line_total_paise: number;
  line_tax_paise: number;
}

export interface OrderRecord {
  id: number;
  order_number: string;
  user_id: number | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address_line1: string;
  shipping_address_line2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  pincode: string;
  delivery_instructions: string | null;
  order_notes: string | null;
  internal_notes?: string | null;
  status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  subtotal_paise: number;
  discount_paise: number;
  coupon_code: string | null;
  shipping_paise: number;
  tax_paise: number;
  total_paise: number;
  currency: string;
  courier_name: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  cancelled_reason: string | null;
  placed_at: string;
  updated_at: string;
  items?: OrderItemRecord[];
  history?: { id: number; from_status: string | null; to_status: string; note: string | null; created_at: string }[];
}
