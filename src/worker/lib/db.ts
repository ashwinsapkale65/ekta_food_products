import { DEFAULT_SETTINGS, DEFAULT_THEME } from '../../shared/constants';
import { extractInclusiveTaxPaise } from '../../shared/money';
import type {
  CartItemView,
  CartSummary,
  Category,
  NavItem,
  PageSection,
  PastaMood,
  Product,
  ProductImage,
  ProductLine,
  ProductVariant,
  RecipeDetail,
  RecipeSummary,
  SiteSettings,
  ThemeConfig,
} from '../../shared/types';
import type { WorkerBindings } from '../types';

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function getTheme(env: WorkerBindings, mode: 'published' | 'draft' = 'published'): Promise<ThemeConfig> {
  const cacheKey = `theme:${mode}`;
  if (mode === 'published') {
    try {
      const cached = await env.CACHE.get(cacheKey);
      if (cached) return { ...DEFAULT_THEME, ...JSON.parse(cached) };
    } catch {
      // ignore cache errors
    }
  }
  const row = await env.DB.prepare('SELECT draft_json, published_json FROM theme_settings WHERE id = 1').first<{
    draft_json: string;
    published_json: string;
  }>();
  const parsed = safeJsonParse<Partial<ThemeConfig>>(
    mode === 'draft' ? row?.draft_json : row?.published_json,
    {}
  );
  const merged = { ...DEFAULT_THEME, ...parsed };
  if (mode === 'published') {
    try {
      await env.CACHE.put(cacheKey, JSON.stringify(merged), { expirationTtl: 300 });
    } catch {
      // ignore
    }
  }
  return merged;
}

export async function getSiteSettings(env: WorkerBindings): Promise<SiteSettings> {
  try {
    const cached = await env.CACHE.get('site:settings');
    if (cached) return { ...DEFAULT_SETTINGS, ...JSON.parse(cached) };
  } catch {
    // ignore
  }
  const rows = await env.DB.prepare('SELECT setting_key, setting_value_json FROM website_settings').all<{
    setting_key: string;
    setting_value_json: string;
  }>();
  const result: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const r of rows.results) {
    result[r.setting_key] = safeJsonParse(r.setting_value_json, result[r.setting_key]);
  }
  // Automatically disable online payment methods if server credentials are absent
  const razorpayConfigured = Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
  if (!razorpayConfigured) {
    result.razorpayEnabled = false;
    result.upiEnabled = false;
  }
  const finalSettings = result as unknown as SiteSettings;
  try {
    await env.CACHE.put('site:settings', JSON.stringify(finalSettings), { expirationTtl: 180 });
  } catch {
    // ignore
  }
  return finalSettings;
}

export async function invalidateStorefrontCache(env: WorkerBindings) {
  await Promise.allSettled([
    env.CACHE.delete('theme:published'),
    env.CACHE.delete('site:settings'),
    env.CACHE.delete('nav:all'),
    env.CACHE.delete('sitemap:xml'),
  ]);
}

export async function getNavigationMenus(env: WorkerBindings): Promise<NavItem[]> {
  try {
    const cached = await env.CACHE.get('nav:all');
    if (cached) return JSON.parse(cached) as NavItem[];
  } catch {
    // ignore
  }
  const res = await env.DB.prepare(
    'SELECT id, location, parent_id, label, url, is_external, is_visible, display_order FROM navigation_menus ORDER BY location, display_order, id'
  ).all<NavItem>();
  try {
    await env.CACHE.put('nav:all', JSON.stringify(res.results), { expirationTtl: 300 });
  } catch {
    // ignore
  }
  return res.results;
}

export async function getPageSections(
  db: D1Database,
  slug: string,
  draft: boolean
): Promise<{ page: { id: number; title: string; slug: string; status: string; seo_title: string | null; seo_description: string | null; page_type: string } | null; sections: PageSection[] }> {
  const page = await db
    .prepare(
      `SELECT id, title, slug, status, seo_title, seo_description, page_type FROM website_pages WHERE slug = ?`
    )
    .bind(slug)
    .first<{ id: number; title: string; slug: string; status: string; seo_title: string | null; seo_description: string | null; page_type: string }>();

  if (!page) return { page: null, sections: [] };
  const rows = await db
    .prepare(
      `SELECT id, section_key, section_type, title, is_enabled, display_order, config_json
       FROM page_sections
       WHERE page_id = ? AND is_draft = ?
       ORDER BY display_order ASC, id ASC`
    )
    .bind(page.id, draft ? 1 : 0)
    .all<{
      id: number;
      section_key: string;
      section_type: PageSection['section_type'];
      title: string;
      is_enabled: number;
      display_order: number;
      config_json: string;
    }>();

  return {
    page,
    sections: rows.results.map((r) => ({
      id: r.id,
      section_key: r.section_key,
      section_type: r.section_type,
      title: r.title,
      is_enabled: r.is_enabled,
      display_order: r.display_order,
      config: safeJsonParse<Record<string, unknown>>(r.config_json, {}),
    })),
  };
}

export async function hydrateProducts(db: D1Database, rawProducts: Array<Record<string, unknown>>): Promise<Product[]> {
  if (rawProducts.length === 0) return [];
  const ids = rawProducts.map((p) => Number(p.id));
  const placeholders = ids.map(() => '?').join(',');

  const [variantsRes, imagesRes] = await Promise.all([
    db
      .prepare(
        `SELECT v.id, v.product_id, v.label, v.sku, v.weight_grams, v.mrp_paise, v.sale_price_paise,
                v.is_default, v.is_active, v.display_order,
                COALESCE(i.stock_qty, 0) as stock_qty,
                COALESCE(i.reserved_qty, 0) as reserved_qty,
                MAX(0, COALESCE(i.stock_qty, 0) - COALESCE(i.reserved_qty, 0)) as available_qty,
                COALESCE(i.low_stock_threshold, 15) as low_stock_threshold
         FROM product_variants v
         LEFT JOIN inventory i ON i.variant_id = v.id
         WHERE v.product_id IN (${placeholders}) AND v.is_active = 1
         ORDER BY v.display_order ASC, v.id ASC`
      )
      .bind(...ids)
      .all<ProductVariant>(),
    db
      .prepare(
        `SELECT id, product_id, url, alt_text, image_type, display_order
         FROM product_images
         WHERE product_id IN (${placeholders})
         ORDER BY display_order ASC, id ASC`
      )
      .bind(...ids)
      .all<ProductImage>(),
  ]);

  const variantMap = new Map<number, ProductVariant[]>();
  for (const v of variantsRes.results) {
    const list = variantMap.get(v.product_id) || [];
    list.push(v);
    variantMap.set(v.product_id, list);
  }
  const imageMap = new Map<number, ProductImage[]>();
  for (const img of imagesRes.results) {
    const list = imageMap.get(img.product_id) || [];
    list.push(img);
    imageMap.set(img.product_id, list);
  }

  return rawProducts.map((p) => {
    const pid = Number(p.id);
    const images = imageMap.get(pid) || [];
    const primary = images.find((i) => i.image_type === 'primary') || images[0];
    return {
      id: pid,
      name: String(p.name),
      sku: String(p.sku),
      slug: String(p.slug),
      product_line_id: p.product_line_id ? Number(p.product_line_id) : null,
      product_line_name: p.product_line_name ? String(p.product_line_name) : null,
      product_line_slug: p.product_line_slug ? String(p.product_line_slug) : null,
      category_id: p.category_id ? Number(p.category_id) : null,
      category_name: p.category_name ? String(p.category_name) : null,
      category_slug: p.category_slug ? String(p.category_slug) : null,
      short_description: p.short_description ? String(p.short_description) : null,
      description: p.description ? String(p.description) : null,
      ingredients: p.ingredients ? String(p.ingredients) : null,
      nutrition: safeJsonParse<Record<string, string | number> | null>(p.nutrition_json as string | null, null),
      allergen_info: p.allergen_info ? String(p.allergen_info) : null,
      cooking_instructions: p.cooking_instructions ? String(p.cooking_instructions) : null,
      cooking_time_minutes: p.cooking_time_minutes ? Number(p.cooking_time_minutes) : null,
      storage_instructions: p.storage_instructions ? String(p.storage_instructions) : null,
      shelf_life: p.shelf_life ? String(p.shelf_life) : null,
      food_labelling_info: p.food_labelling_info ? String(p.food_labelling_info) : null,
      veg_type: (p.veg_type as Product['veg_type']) || 'veg',
      tax_rate_bps: Number(p.tax_rate_bps ?? 500),
      badges: safeJsonParse<string[]>(p.badges_json as string | null, []),
      attributes: safeJsonParse<Record<string, string>>(p.attributes_json as string | null, {}),
      is_visible: Number(p.is_visible ?? 1),
      is_featured: Number(p.is_featured ?? 0),
      is_bestseller: Number(p.is_bestseller ?? 0),
      is_new_arrival: Number(p.is_new_arrival ?? 0),
      is_archived: Number(p.is_archived ?? 0),
      is_demo: Number(p.is_demo ?? 0),
      display_order: Number(p.display_order ?? 0),
      rating_avg: Number(p.rating_avg ?? 0),
      review_count: Number(p.review_count ?? 0),
      seo_title: p.seo_title ? String(p.seo_title) : null,
      seo_description: p.seo_description ? String(p.seo_description) : null,
      variants: variantMap.get(pid) || [],
      images,
      primary_image: primary?.url || '/images/cat-penne.jpg',
    };
  });
}

export async function getProductLines(db: D1Database, includeHidden = false): Promise<ProductLine[]> {
  const res = await db
    .prepare(
      `SELECT pl.*,
              (SELECT COUNT(*) FROM categories c WHERE c.product_line_id = pl.id ${includeHidden ? '' : 'AND c.is_visible = 1'}) as category_count,
              (SELECT COUNT(*) FROM products p WHERE p.product_line_id = pl.id AND p.is_archived = 0 ${includeHidden ? '' : 'AND p.is_visible = 1'}) as product_count
       FROM product_lines pl
       ${includeHidden ? '' : 'WHERE pl.is_visible = 1'}
       ORDER BY pl.display_order ASC, pl.id ASC`
    )
    .all<ProductLine>();
  return res.results;
}

export async function getProducts(
  db: D1Database,
  opts: {
    search?: string;
    categorySlug?: string;
    lineSlug?: string;
    minPrice?: number;
    maxPrice?: number;
    weight?: string;
    inStock?: boolean;
    bestseller?: boolean;
    newArrival?: boolean;
    featured?: boolean;
    sort?: string;
    limit?: number;
    offset?: number;
    includeHidden?: boolean;
  } = {}
): Promise<Product[]> {
  const where: string[] = ['p.is_archived = 0'];
  const binds: (string | number)[] = [];

  if (!opts.includeHidden) {
    where.push('p.is_visible = 1');
    where.push('(p.product_line_id IS NULL OR pl.is_visible = 1)');
    where.push("(p.publish_at IS NULL OR p.publish_at <= datetime('now'))");
  }
  if (opts.categorySlug) {
    where.push('c.slug = ?');
    binds.push(opts.categorySlug);
  }
  if (opts.lineSlug) {
    where.push('pl.slug = ?');
    binds.push(opts.lineSlug);
  }
  if (opts.search) {
    where.push('(p.name LIKE ? OR p.short_description LIKE ? OR p.sku LIKE ? OR c.name LIKE ?)');
    const like = `%${opts.search.trim()}%`;
    binds.push(like, like, like, like);
  }
  if (opts.bestseller) where.push('p.is_bestseller = 1');
  if (opts.newArrival) where.push('p.is_new_arrival = 1');
  if (opts.featured) where.push('p.is_featured = 1');
  if (opts.minPrice !== undefined && Number.isFinite(opts.minPrice)) {
    where.push('EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.is_active = 1 AND v.sale_price_paise >= ?)');
    binds.push(Math.round(opts.minPrice));
  }
  if (opts.maxPrice !== undefined && Number.isFinite(opts.maxPrice)) {
    where.push('EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.is_active = 1 AND v.sale_price_paise <= ?)');
    binds.push(Math.round(opts.maxPrice));
  }
  if (opts.weight) {
    where.push('EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.is_active = 1 AND LOWER(v.label) LIKE ?)');
    binds.push(`%${opts.weight.toLowerCase().trim()}%`);
  }
  if (opts.inStock) {
    where.push(
      'EXISTS (SELECT 1 FROM product_variants v JOIN inventory i ON i.variant_id = v.id WHERE v.product_id = p.id AND v.is_active = 1 AND (i.stock_qty - i.reserved_qty) > 0)'
    );
  }

  let orderBy = 'p.display_order ASC, p.id DESC';
  switch (opts.sort) {
    case 'price_asc':
      orderBy = '(SELECT MIN(sale_price_paise) FROM product_variants v WHERE v.product_id = p.id AND v.is_active = 1) ASC';
      break;
    case 'price_desc':
      orderBy = '(SELECT MIN(sale_price_paise) FROM product_variants v WHERE v.product_id = p.id AND v.is_active = 1) DESC';
      break;
    case 'newest':
      orderBy = 'p.is_new_arrival DESC, p.created_at DESC';
      break;
    case 'rating':
      orderBy = 'p.rating_avg DESC, p.review_count DESC';
      break;
    case 'name':
      orderBy = 'p.name ASC';
      break;
    default:
      orderBy = 'p.is_bestseller DESC, p.display_order ASC, p.id ASC';
  }

  const limit = Math.min(Math.max(opts.limit ?? 50, 1), 100);
  const offset = Math.max(opts.offset ?? 0, 0);

  const sql = `
    SELECT p.*, c.name as category_name, c.slug as category_slug,
           pl.name as product_line_name, pl.slug as product_line_slug
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN product_lines pl ON pl.id = p.product_line_id
    WHERE ${where.join(' AND ')}
    ORDER BY ${orderBy}
    LIMIT ? OFFSET ?
  `;
  const res = await db.prepare(sql).bind(...binds, limit, offset).all<Record<string, unknown>>();
  return hydrateProducts(db, res.results);
}

export async function getCategories(db: D1Database, includeHidden = false, lineSlug?: string): Promise<Category[]> {
  const conds: string[] = [];
  const binds: string[] = [];
  if (!includeHidden) {
    conds.push('c.is_visible = 1');
    conds.push('(c.product_line_id IS NULL OR pl.is_visible = 1)');
  }
  if (lineSlug) {
    conds.push('pl.slug = ?');
    binds.push(lineSlug);
  }
  const whereSql = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
  const res = await db
    .prepare(
      `SELECT c.*,
              pl.name as product_line_name,
              pl.slug as product_line_slug,
              (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_archived = 0 ${includeHidden ? '' : 'AND p.is_visible = 1'}) as product_count
       FROM categories c
       LEFT JOIN product_lines pl ON pl.id = c.product_line_id
       ${whereSql}
       ORDER BY c.display_order ASC, c.id ASC`
    )
    .bind(...binds)
    .all<Category>();
  return res.results;
}

export async function getRecipes(db: D1Database, opts: { featured?: boolean; limit?: number; includeHidden?: boolean } = {}): Promise<RecipeSummary[]> {
  const where: string[] = [];
  if (!opts.includeHidden) where.push('is_visible = 1');
  if (opts.featured) where.push('is_featured = 1');
  const sql = `SELECT id, title, slug, short_description, image_url, prep_time_minutes, cook_time_minutes, difficulty, servings, cuisine_tag, tags_json, is_featured, is_demo
               FROM recipes ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
               ORDER BY display_order ASC, id DESC LIMIT ?`;
  const res = await db.prepare(sql).bind(Math.min(opts.limit ?? 50, 100)).all<Record<string, unknown>>();
  return res.results.map((r) => ({
    id: Number(r.id),
    title: String(r.title),
    slug: String(r.slug),
    short_description: r.short_description ? String(r.short_description) : null,
    image_url: r.image_url ? String(r.image_url) : '/images/recipe-white-sauce.jpg',
    prep_time_minutes: Number(r.prep_time_minutes ?? 10),
    cook_time_minutes: Number(r.cook_time_minutes ?? 15),
    difficulty: (r.difficulty as RecipeSummary['difficulty']) || 'Easy',
    servings: Number(r.servings ?? 2),
    cuisine_tag: r.cuisine_tag ? String(r.cuisine_tag) : null,
    tags: safeJsonParse<string[]>(r.tags_json as string | null, []),
    is_featured: Number(r.is_featured ?? 0),
    is_demo: Number(r.is_demo ?? 0),
  }));
}

export async function getRecipeBySlug(db: D1Database, slug: string): Promise<RecipeDetail | null> {
  const r = await db.prepare('SELECT * FROM recipes WHERE slug = ? AND is_visible = 1').bind(slug).first<Record<string, unknown>>();
  if (!r) return null;
  const rid = Number(r.id);
  const [ingRes, stepRes, prodRes] = await Promise.all([
    db.prepare('SELECT id, ingredient_text, quantity_text, display_order FROM recipe_ingredients WHERE recipe_id = ? ORDER BY display_order, id').bind(rid).all<{ id: number; ingredient_text: string; quantity_text: string | null; display_order: number }>(),
    db.prepare('SELECT id, step_number, instruction FROM recipe_steps WHERE recipe_id = ? ORDER BY step_number, id').bind(rid).all<{ id: number; step_number: number; instruction: string }>(),
    db.prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM product_recipes pr
       JOIN products p ON p.id = pr.product_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE pr.recipe_id = ? AND p.is_visible = 1 AND p.is_archived = 0`
    ).bind(rid).all<Record<string, unknown>>(),
  ]);
  return {
    id: rid,
    title: String(r.title),
    slug: String(r.slug),
    short_description: r.short_description ? String(r.short_description) : null,
    description: r.description ? String(r.description) : null,
    image_url: r.image_url ? String(r.image_url) : '/images/recipe-white-sauce.jpg',
    prep_time_minutes: Number(r.prep_time_minutes ?? 10),
    cook_time_minutes: Number(r.cook_time_minutes ?? 15),
    difficulty: (r.difficulty as RecipeSummary['difficulty']) || 'Easy',
    servings: Number(r.servings ?? 2),
    cuisine_tag: r.cuisine_tag ? String(r.cuisine_tag) : null,
    tags: safeJsonParse<string[]>(r.tags_json as string | null, []),
    is_featured: Number(r.is_featured ?? 0),
    is_demo: Number(r.is_demo ?? 0),
    ingredients: ingRes.results,
    steps: stepRes.results,
    products: await hydrateProducts(db, prodRes.results),
  };
}

export async function getPastaMoods(db: D1Database, includeHidden = false): Promise<PastaMood[]> {
  if (!includeHidden) {
    const pastaLine = await db.prepare("SELECT is_visible FROM product_lines WHERE slug = 'pasta'").first<{ is_visible: number }>();
    if (pastaLine && Number(pastaLine.is_visible) === 0) return [];
  }
  const moodsRes = await db
    .prepare(`SELECT * FROM pasta_moods ${includeHidden ? '' : 'WHERE is_visible = 1'} ORDER BY display_order ASC, id ASC`)
    .all<Record<string, unknown>>();
  if (moodsRes.results.length === 0) return [];

  const itemsRes = await db.prepare('SELECT mood_id, item_type, item_id FROM pasta_mood_items ORDER BY display_order ASC, id ASC').all<{
    mood_id: number;
    item_type: 'product' | 'recipe';
    item_id: number;
  }>();

  const [allProducts, allRecipes] = await Promise.all([
    getProducts(db, { limit: 100 }),
    getRecipes(db, { limit: 100 }),
  ]);
  const prodById = new Map(allProducts.map((p) => [p.id, p]));
  const recById = new Map(allRecipes.map((r) => [r.id, r]));

  return moodsRes.results.map((m) => {
    const mid = Number(m.id);
    const linked = itemsRes.results.filter((i) => i.mood_id === mid);
    return {
      id: mid,
      name: String(m.name),
      slug: String(m.slug),
      tagline: m.tagline ? String(m.tagline) : null,
      emoji: m.emoji ? String(m.emoji) : '🍝',
      accent_color: String(m.accent_color || '#C8372D'),
      image_url: m.image_url ? String(m.image_url) : null,
      display_order: Number(m.display_order ?? 0),
      is_visible: Number(m.is_visible ?? 1),
      products: linked
        .filter((i) => i.item_type === 'product')
        .map((i) => prodById.get(i.item_id))
        .filter((p): p is Product => Boolean(p)),
      recipes: linked
        .filter((i) => i.item_type === 'recipe')
        .map((i) => recById.get(i.item_id))
        .filter((r): r is RecipeSummary => Boolean(r)),
    };
  });
}

export interface CouponValidationResult {
  valid: boolean;
  code?: string;
  discountPaise: number;
  freeShipping: boolean;
  message?: string;
  error?: string;
}

export async function validateCoupon(
  db: D1Database,
  codeRaw: string | null | undefined,
  subtotalPaise: number,
  items: Array<{ product_id: number; category_id?: number | null; line_total_paise: number }>,
  userId?: number | null,
  customerEmail?: string | null
): Promise<CouponValidationResult> {
  if (!codeRaw || !codeRaw.trim()) {
    return { valid: false, discountPaise: 0, freeShipping: false };
  }
  const code = codeRaw.trim().toUpperCase();
  const coupon = await db
    .prepare('SELECT * FROM coupons WHERE UPPER(code) = ? AND is_active = 1')
    .bind(code)
    .first<Record<string, unknown>>();

  if (!coupon) {
    return { valid: false, discountPaise: 0, freeShipping: false, error: `Coupon "${code}" is invalid or inactive.` };
  }
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
  if (coupon.starts_at && String(coupon.starts_at) > now) {
    return { valid: false, discountPaise: 0, freeShipping: false, error: 'This coupon is not active yet.' };
  }
  if (coupon.ends_at && String(coupon.ends_at) < now) {
    return { valid: false, discountPaise: 0, freeShipping: false, error: 'This coupon has expired.' };
  }
  if (coupon.usage_limit && Number(coupon.used_count) >= Number(coupon.usage_limit)) {
    return { valid: false, discountPaise: 0, freeShipping: false, error: 'This coupon has reached its usage limit.' };
  }
  const minOrder = Number(coupon.min_order_paise ?? 0);
  if (subtotalPaise < minOrder) {
    return {
      valid: false,
      discountPaise: 0,
      freeShipping: false,
      error: `Add ₹${Math.ceil((minOrder - subtotalPaise) / 100)} more to use coupon ${code}.`,
    };
  }
  if (Number(coupon.first_order_only) === 1 && (userId || customerEmail)) {
    const prev = await db
      .prepare(
        `SELECT COUNT(*) as cnt FROM orders WHERE status != 'cancelled' AND (${userId ? 'user_id = ?' : 'LOWER(customer_email) = LOWER(?)'})`
      )
      .bind(userId ?? customerEmail)
      .first<{ cnt: number }>();
    if ((prev?.cnt ?? 0) > 0) {
      return { valid: false, discountPaise: 0, freeShipping: false, error: `${code} is valid on first orders only.` };
    }
  }

  const allowedProductIds = safeJsonParse<number[]>(coupon.applicable_product_ids_json as string | null, []);
  const allowedCategoryIds = safeJsonParse<number[]>(coupon.applicable_category_ids_json as string | null, []);

  let eligibleSubtotal = subtotalPaise;
  if (allowedProductIds.length > 0 || allowedCategoryIds.length > 0) {
    eligibleSubtotal = items
      .filter(
        (it) =>
          (allowedProductIds.length > 0 && allowedProductIds.includes(it.product_id)) ||
          (allowedCategoryIds.length > 0 && it.category_id && allowedCategoryIds.includes(it.category_id))
      )
      .reduce((s, it) => s + it.line_total_paise, 0);
    if (eligibleSubtotal <= 0) {
      return {
        valid: false,
        discountPaise: 0,
        freeShipping: false,
        error: `Coupon ${code} does not apply to the items in your cart.`,
      };
    }
  }

  const type = String(coupon.discount_type);
  const value = Number(coupon.discount_value ?? 0);
  const maxDiscount = coupon.max_discount_paise ? Number(coupon.max_discount_paise) : null;

  if (type === 'free_shipping') {
    return { valid: true, code, discountPaise: 0, freeShipping: true, message: `${code} applied: Free delivery!` };
  }
  if (type === 'percentage') {
    let discount = Math.round((eligibleSubtotal * value) / 10000);
    if (maxDiscount !== null && discount > maxDiscount) discount = maxDiscount;
    discount = Math.min(discount, subtotalPaise);
    return { valid: true, code, discountPaise: discount, freeShipping: false, message: `${code} applied!` };
  }
  const fixedDiscount = Math.min(value, subtotalPaise);
  return { valid: true, code, discountPaise: fixedDiscount, freeShipping: false, message: `${code} applied!` };
}

export async function computeCartSummary(
  env: WorkerBindings,
  cartId: string,
  userId?: number | null
): Promise<CartSummary> {
  const settings = await getSiteSettings(env);
  const cartRow = await env.DB.prepare('SELECT id, coupon_code FROM carts WHERE id = ?').bind(cartId).first<{
    id: string;
    coupon_code: string | null;
  }>();

  const rows = await env.DB.prepare(
    `SELECT ci.id, ci.product_id, ci.variant_id, ci.quantity, ci.saved_for_later,
            p.name as product_name, p.slug as product_slug, p.category_id, p.tax_rate_bps,
            p.is_visible, p.is_archived,
            v.label as variant_label, v.sku, v.mrp_paise, v.sale_price_paise, v.is_active as variant_active,
            COALESCE(i.stock_qty, 0) as stock_qty,
            COALESCE(i.reserved_qty, 0) as reserved_qty,
            (SELECT url FROM product_images pi WHERE pi.product_id = p.id ORDER BY CASE pi.image_type WHEN 'primary' THEN 0 ELSE 1 END, pi.display_order ASC LIMIT 1) as image_url
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     JOIN product_variants v ON v.id = ci.variant_id
     LEFT JOIN inventory i ON i.variant_id = v.id
     WHERE ci.cart_id = ?
     ORDER BY ci.id ASC`
  )
    .bind(cartId)
    .all<Record<string, unknown>>();

  const items: CartItemView[] = [];
  const savedItems: CartItemView[] = [];
  const couponItems: Array<{ product_id: number; category_id?: number | null; line_total_paise: number }> = [];

  let subtotal = 0;
  let mrpTotal = 0;
  let itemCount = 0;
  let taxTotal = 0;
  let hasStockIssue = false;

  for (const r of rows.results) {
    const qty = Number(r.quantity);
    const available = Math.max(0, Number(r.stock_qty) - Number(r.reserved_qty));
    const unitPrice = Number(r.sale_price_paise);
    const unitMrp = Math.max(unitPrice, Number(r.mrp_paise));
    const lineTotal = unitPrice * qty;
    const saved = Number(r.saved_for_later) === 1;
    const active = Number(r.is_visible) === 1 && Number(r.is_archived) === 0 && Number(r.variant_active) === 1;

    const item: CartItemView = {
      id: Number(r.id),
      product_id: Number(r.product_id),
      variant_id: Number(r.variant_id),
      product_name: String(r.product_name),
      product_slug: String(r.product_slug),
      variant_label: String(r.variant_label),
      sku: String(r.sku),
      image_url: r.image_url ? String(r.image_url) : '/images/cat-penne.jpg',
      mrp_paise: unitMrp,
      unit_price_paise: unitPrice,
      tax_rate_bps: Number(r.tax_rate_bps ?? settings.defaultTaxRateBps),
      quantity: qty,
      available_qty: active ? available : 0,
      saved_for_later: saved ? 1 : 0,
      line_total_paise: lineTotal,
      savings_paise: Math.max(0, (unitMrp - unitPrice) * qty),
    };

    if (saved) {
      savedItems.push(item);
    } else {
      items.push(item);
      subtotal += lineTotal;
      mrpTotal += unitMrp * qty;
      itemCount += qty;
      taxTotal += extractInclusiveTaxPaise(lineTotal, item.tax_rate_bps);
      couponItems.push({
        product_id: item.product_id,
        category_id: r.category_id ? Number(r.category_id) : null,
        line_total_paise: lineTotal,
      });
      if (!active || qty > available) {
        hasStockIssue = true;
      }
    }
  }

  let couponResult: CouponValidationResult = { valid: false, discountPaise: 0, freeShipping: false };
  if (cartRow?.coupon_code && subtotal > 0) {
    couponResult = await validateCoupon(env.DB, cartRow.coupon_code, subtotal, couponItems, userId);
  }

  const discountedSubtotal = Math.max(0, subtotal - couponResult.discountPaise);
  const freeThreshold = settings.freeShippingThresholdPaise;
  const shipping =
    subtotal === 0
      ? 0
      : couponResult.freeShipping || discountedSubtotal >= freeThreshold
      ? 0
      : settings.defaultShippingFeePaise;

  return {
    cart_id: cartId,
    items,
    saved_items: savedItems,
    coupon_code: couponResult.valid ? couponResult.code || cartRow?.coupon_code || null : cartRow?.coupon_code || null,
    coupon_message: couponResult.valid ? couponResult.message : null,
    coupon_error: cartRow?.coupon_code && !couponResult.valid ? couponResult.error : null,
    item_count: itemCount,
    subtotal_paise: subtotal,
    mrp_total_paise: mrpTotal,
    product_savings_paise: Math.max(0, mrpTotal - subtotal),
    discount_paise: couponResult.discountPaise,
    shipping_paise: shipping,
    free_shipping_threshold_paise: freeThreshold,
    amount_to_free_shipping_paise: subtotal === 0 ? freeThreshold : Math.max(0, freeThreshold - discountedSubtotal),
    tax_paise: taxTotal,
    total_paise: discountedSubtotal + shipping,
    min_order_paise: settings.minOrderPaise,
    meets_min_order: subtotal >= settings.minOrderPaise,
    has_stock_issue: hasStockIssue,
  };
}

export async function writeAuditLog(
  db: D1Database,
  params: {
    adminId: number | null;
    adminEmail: string | null;
    action: string;
    entityType: string;
    entityId?: string | number | null;
    summary: string;
    details?: Record<string, unknown>;
    ip?: string;
  }
) {
  try {
    await db
      .prepare(
        `INSERT INTO admin_audit_logs (admin_user_id, admin_email, action, entity_type, entity_id, summary, details_json, ip_address)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        params.adminId,
        params.adminEmail,
        params.action,
        params.entityType,
        params.entityId !== undefined && params.entityId !== null ? String(params.entityId) : null,
        params.summary,
        params.details ? JSON.stringify(params.details) : null,
        params.ip || null
      )
      .run();
  } catch {
    // Non-fatal
  }
}
