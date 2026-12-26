import { Hono } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../types';
import {
  getCategories,
  getNavigationMenus,
  getPageSections,
  getPastaMoods,
  getProductLines,
  getProducts,
  getRecipeBySlug,
  getRecipes,
  getSiteSettings,
  getTheme,
  hydrateProducts,
  safeJsonParse,
} from '../lib/db';
import { checkRateLimit, getClientIp, verifyTurnstile } from '../lib/security';
import { optionalCustomer } from '../middleware/auth';

export const publicRoutes = new Hono<AppEnv>();

// Bootstrap storefront configuration (theme, settings, nav, payment readiness)
publicRoutes.get('/bootstrap', async (c) => {
  const preview = c.req.query('preview') === '1';
  const [theme, settings, nav, productLines, categories, moods] = await Promise.all([
    getTheme(c.env, preview ? 'draft' : 'published'),
    getSiteSettings(c.env),
    getNavigationMenus(c.env),
    getProductLines(c.env.DB, false),
    getCategories(c.env.DB, false),
    getPastaMoods(c.env.DB, false),
  ]);
  const setupCheck = await c.env.DB.prepare('SELECT COUNT(*) as cnt FROM admin_users').first<{ cnt: number }>();

  return c.json({
    theme,
    settings,
    navigation: nav.filter((n) => n.is_visible === 1),
    productLines,
    categories,
    moods,
    payments: {
      codEnabled: settings.codEnabled,
      razorpayEnabled: settings.razorpayEnabled && Boolean(c.env.RAZORPAY_KEY_ID && c.env.RAZORPAY_KEY_SECRET),
      upiEnabled: settings.upiEnabled && Boolean(c.env.RAZORPAY_KEY_ID && c.env.RAZORPAY_KEY_SECRET),
      razorpayKeyId: c.env.RAZORPAY_KEY_ID || null,
    },
    needsAdminSetup: (setupCheck?.cnt ?? 0) === 0,
  });
});

// Homepage or custom CMS page sections
publicRoutes.get('/pages/:slug', async (c) => {
  const slug = c.req.param('slug');
  const preview = c.req.query('preview') === '1';
  const { page, sections } = await getPageSections(c.env.DB, slug, preview);
  if (!page || (!preview && page.status !== 'published')) {
    return c.json({ error: 'Page not found' }, 404);
  }
  return c.json({
    page,
    sections: sections.filter((s) => Number(s.is_enabled) === 1),
  });
});

// Product Lines (Brand Hub departments — e.g. Pasta, Popcorn, or any future line)
publicRoutes.get('/product-lines', async (c) => {
  const productLines = await getProductLines(c.env.DB, false);
  return c.json({ productLines });
});

publicRoutes.get('/product-lines/:slug', async (c) => {
  const slug = c.req.param('slug');
  const line = await c.env.DB.prepare('SELECT * FROM product_lines WHERE slug = ? AND is_visible = 1')
    .bind(slug)
    .first<Record<string, unknown>>();
  if (!line) return c.json({ error: 'Product line not found' }, 404);
  const [categories, products, recipes] = await Promise.all([
    getCategories(c.env.DB, false, slug),
    getProducts(c.env.DB, { lineSlug: slug, limit: 60 }),
    slug === 'pasta' ? getRecipes(c.env.DB, { limit: 6 }) : Promise.resolve([]),
  ]);
  return c.json({ line, categories, products, recipes });
});

// Categories
publicRoutes.get('/categories', async (c) => {
  const categories = await getCategories(c.env.DB, false, c.req.query('line'));
  return c.json({ categories });
});

// Products listing with search, filter, sort + dynamic available weights for selected line
publicRoutes.get('/products', async (c) => {
  const q = c.req.query();
  const [products, weightsRes] = await Promise.all([
    getProducts(c.env.DB, {
      search: q.search,
      categorySlug: q.category,
      lineSlug: q.line,
      minPrice: q.minPrice ? Number(q.minPrice) : undefined,
      maxPrice: q.maxPrice ? Number(q.maxPrice) : undefined,
      weight: q.weight,
      inStock: q.inStock === '1' || q.inStock === 'true',
      bestseller: q.bestseller === '1',
      newArrival: q.newArrival === '1',
      featured: q.featured === '1',
      sort: q.sort,
      limit: q.limit ? Number(q.limit) : 48,
      offset: q.offset ? Number(q.offset) : 0,
    }),
    c.env.DB.prepare(
      `SELECT v.label, MIN(v.weight_grams) as wg
       FROM product_variants v
       JOIN products p ON p.id = v.product_id
       LEFT JOIN product_lines pl ON pl.id = p.product_line_id
       WHERE v.is_active = 1 AND p.is_visible = 1 AND p.is_archived = 0
         AND (p.product_line_id IS NULL OR pl.is_visible = 1)
         ${q.line ? 'AND pl.slug = ?' : ''}
       GROUP BY v.label
       ORDER BY wg ASC, v.label ASC`
    )
      .bind(...(q.line ? [q.line] : []))
      .all<{ label: string }>(),
  ]);
  return c.json({ products, availableWeights: weightsRes.results.map((r) => r.label) });
});

// Product detail by slug
publicRoutes.get('/products/:slug', async (c) => {
  const slug = c.req.param('slug');
  const row = await c.env.DB.prepare(
    `SELECT p.*, c.name as category_name, c.slug as category_slug
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     LEFT JOIN product_lines pl ON pl.id = p.product_line_id
     WHERE p.slug = ? AND p.is_visible = 1 AND p.is_archived = 0
       AND (p.product_line_id IS NULL OR pl.is_visible = 1)`
  )
    .bind(slug)
    .first<Record<string, unknown>>();

  if (!row) return c.json({ error: 'Product not found' }, 404);
  const [product] = await hydrateProducts(c.env.DB, [row]);

  const [recipesRes, relatedRes, reviewsRes] = await Promise.all([
    c.env.DB.prepare(
      `SELECT r.id, r.title, r.slug, r.short_description, r.image_url, r.prep_time_minutes, r.cook_time_minutes, r.difficulty, r.servings, r.cuisine_tag, r.tags_json, r.is_featured, r.is_demo
       FROM product_recipes pr JOIN recipes r ON r.id = pr.recipe_id
       WHERE pr.product_id = ? AND r.is_visible = 1`
    )
      .bind(product.id)
      .all<Record<string, unknown>>(),
    c.env.DB.prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN product_lines pl ON pl.id = p.product_line_id
       WHERE p.id != ? AND p.is_visible = 1 AND p.is_archived = 0
         AND (p.product_line_id IS NULL OR pl.is_visible = 1)
         AND (p.id IN (SELECT related_product_id FROM related_products WHERE product_id = ?) OR p.category_id = ? OR p.is_bestseller = 1)
       ORDER BY CASE WHEN p.id IN (SELECT related_product_id FROM related_products WHERE product_id = ?) THEN 0 WHEN p.category_id = ? THEN 1 ELSE 2 END
       LIMIT 4`
    )
      .bind(product.id, product.id, product.category_id, product.id, product.category_id)
      .all<Record<string, unknown>>(),
    c.env.DB.prepare(
      `SELECT id, author_name, rating, title, comment, is_verified_purchase, created_at
       FROM reviews WHERE product_id = ? AND status = 'approved' ORDER BY created_at DESC LIMIT 30`
    )
      .bind(product.id)
      .all(),
  ]);

  product.related_recipes = recipesRes.results.map((r) => ({
    id: Number(r.id),
    title: String(r.title),
    slug: String(r.slug),
    short_description: r.short_description ? String(r.short_description) : null,
    image_url: r.image_url ? String(r.image_url) : '/images/recipe-white-sauce.jpg',
    prep_time_minutes: Number(r.prep_time_minutes ?? 10),
    cook_time_minutes: Number(r.cook_time_minutes ?? 15),
    difficulty: (r.difficulty as 'Easy' | 'Medium' | 'Advanced') || 'Easy',
    servings: Number(r.servings ?? 2),
    cuisine_tag: r.cuisine_tag ? String(r.cuisine_tag) : null,
    tags: safeJsonParse<string[]>(r.tags_json as string | null, []),
    is_featured: Number(r.is_featured ?? 0),
    is_demo: Number(r.is_demo ?? 0),
  }));
  product.related_products = await hydrateProducts(c.env.DB, relatedRes.results);

  return c.json({ product, reviews: reviewsRes.results });
});

// Submit product review (pending moderation)
publicRoutes.post('/products/:slug/reviews', optionalCustomer, async (c) => {
  const ip = getClientIp(c);
  const rl = await checkRateLimit(c.env.CACHE, `review:${ip}`, 8, 600);
  if (!rl.allowed) return c.json({ error: 'Too many submissions. Please try again later.' }, 429);

  const body = z
    .object({
      author_name: z.string().trim().min(2).max(80),
      rating: z.number().int().min(1).max(5),
      title: z.string().trim().max(120).optional(),
      comment: z.string().trim().min(5).max(1200),
    })
    .safeParse(await c.req.json().catch(() => ({})));

  if (!body.success) return c.json({ error: 'Please complete all review fields properly.' }, 400);
  const product = await c.env.DB.prepare('SELECT id FROM products WHERE slug = ? AND is_archived = 0')
    .bind(c.req.param('slug'))
    .first<{ id: number }>();
  if (!product) return c.json({ error: 'Product not found' }, 404);

  const customer = c.get('customer');
  let verified = 0;
  if (customer) {
    const purchased = await c.env.DB.prepare(
      `SELECT 1 FROM orders o JOIN order_items oi ON oi.order_id = o.id
       WHERE o.user_id = ? AND oi.product_id = ? AND o.status = 'delivered' LIMIT 1`
    )
      .bind(customer.id, product.id)
      .first();
    if (purchased) verified = 1;
  }

  await c.env.DB.prepare(
    `INSERT INTO reviews (product_id, user_id, author_name, rating, title, comment, is_verified_purchase, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`
  )
    .bind(
      product.id,
      customer?.id ?? null,
      body.data.author_name,
      body.data.rating,
      body.data.title || null,
      body.data.comment,
      verified
    )
    .run();

  return c.json({ message: 'Thank you! Your review has been submitted for approval.' }, 201);
});

// Recipes
publicRoutes.get('/recipes', async (c) => {
  const pastaLine = await c.env.DB.prepare("SELECT is_visible FROM product_lines WHERE slug = 'pasta'").first<{ is_visible: number }>();
  if (pastaLine && Number(pastaLine.is_visible) === 0) return c.json({ recipes: [] });
  const recipes = await getRecipes(c.env.DB, {
    featured: c.req.query('featured') === '1',
    limit: c.req.query('limit') ? Number(c.req.query('limit')) : 50,
  });
  return c.json({ recipes });
});

publicRoutes.get('/recipes/:slug', async (c) => {
  const recipe = await getRecipeBySlug(c.env.DB, c.req.param('slug'));
  if (!recipe) return c.json({ error: 'Recipe not found' }, 404);
  return c.json({ recipe });
});

// Pasta Moods
publicRoutes.get('/moods', async (c) => {
  const moods = await getPastaMoods(c.env.DB, false);
  return c.json({ moods });
});

// Offers, Combos & Public Coupons
publicRoutes.get('/offers', async (c) => {
  const [promosRes, couponsRes, combos] = await Promise.all([
    c.env.DB.prepare(
      `SELECT * FROM promotions WHERE is_active = 1
       AND (starts_at IS NULL OR starts_at <= datetime('now'))
       AND (ends_at IS NULL OR ends_at >= datetime('now'))
       ORDER BY display_order ASC, id DESC`
    ).all(),
    c.env.DB.prepare(
      `SELECT code, title, description, discount_type, discount_value, max_discount_paise, min_order_paise, first_order_only, ends_at
       FROM coupons WHERE is_active = 1 AND is_public = 1
       AND (starts_at IS NULL OR starts_at <= datetime('now'))
       AND (ends_at IS NULL OR ends_at >= datetime('now'))
       ORDER BY id ASC`
    ).all(),
    getProducts(c.env.DB, { categorySlug: 'combo-packs', limit: 12 }),
  ]);
  return c.json({ promotions: promosRes.results, coupons: couponsRes.results, combos });
});

// PIN code serviceability check
publicRoutes.get('/serviceability/:pincode', async (c) => {
  const pincode = c.req.param('pincode').trim();
  if (!/^\d{6}$/.test(pincode)) {
    return c.json({ serviceable: false, message: 'Please enter a valid 6-digit PIN code.' }, 400);
  }
  const exact = await c.env.DB.prepare(
    `SELECT sp.pincode, sp.city, sp.state, sp.cod_available, sp.is_active, sp.estimated_days,
            sz.shipping_fee_paise, sz.free_shipping_threshold_paise, sz.min_order_paise
     FROM serviceable_pincodes sp
     LEFT JOIN shipping_zones sz ON sz.id = sp.zone_id
     WHERE sp.pincode = ?`
  )
    .bind(pincode)
    .first<Record<string, unknown>>();

  const settings = await getSiteSettings(c.env);
  if (exact) {
    const active = Number(exact.is_active) === 1;
    return c.json({
      serviceable: active,
      pincode,
      city: exact.city,
      state: exact.state,
      codAvailable: active && Number(exact.cod_available) === 1 && settings.codEnabled,
      estimatedDays: Number(exact.estimated_days ?? 4),
      shippingFeePaise: Number(exact.shipping_fee_paise ?? settings.defaultShippingFeePaise),
      freeShippingThresholdPaise: Number(exact.free_shipping_threshold_paise ?? settings.freeShippingThresholdPaise),
      message: active
        ? `Delivery available to ${exact.city || pincode} in approx. ${exact.estimated_days ?? 4} days.`
        : 'Sorry, this PIN code is currently not serviceable.',
    });
  }

  // Check if pan-India fallback zone exists
  const fallback = await c.env.DB.prepare(
    `SELECT * FROM shipping_zones WHERE is_active = 1 AND states_json LIKE '%"*"%' LIMIT 1`
  ).first<Record<string, unknown>>();

  if (fallback) {
    return c.json({
      serviceable: true,
      pincode,
      codAvailable: Number(fallback.cod_available) === 1 && settings.codEnabled,
      estimatedDays: Number(fallback.estimated_days_max ?? 6),
      shippingFeePaise: Number(fallback.shipping_fee_paise ?? settings.defaultShippingFeePaise),
      freeShippingThresholdPaise: Number(fallback.free_shipping_threshold_paise ?? settings.freeShippingThresholdPaise),
      message: `Estimated delivery to ${pincode} in ${fallback.estimated_days_min ?? 3}–${fallback.estimated_days_max ?? 6} business days.`,
    });
  }

  return c.json({
    serviceable: false,
    pincode,
    message: 'Sorry, delivery is currently unavailable for this PIN code.',
  });
});

// Newsletter subscription
publicRoutes.post('/newsletter', async (c) => {
  const ip = getClientIp(c);
  const rl = await checkRateLimit(c.env.CACHE, `newsletter:${ip}`, 10, 600);
  if (!rl.allowed) return c.json({ error: 'Too many requests.' }, 429);

  const body = z
    .object({ email: z.string().trim().email(), source: z.string().trim().max(40).optional() })
    .safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Please enter a valid email address.' }, 400);

  await c.env.DB.prepare(
    `INSERT INTO newsletter_subscribers (email, source, is_active) VALUES (?, ?, 1)
     ON CONFLICT(email) DO UPDATE SET is_active = 1`
  )
    .bind(body.data.email.toLowerCase(), body.data.source || 'footer')
    .run();

  return c.json({ message: 'You are subscribed! Watch your inbox for delicious pasta recipes and offers.' });
});

// Bulk / Distributor B2B enquiry
publicRoutes.post('/enquiries/b2b', async (c) => {
  const ip = getClientIp(c);
  const rl = await checkRateLimit(c.env.CACHE, `b2b:${ip}`, 6, 600);
  if (!rl.allowed) return c.json({ error: 'Too many enquiries. Please wait a few minutes.' }, 429);

  const body = z
    .object({
      enquiry_type: z.enum(['distributor', 'bulk']),
      business_name: z.string().trim().min(2).max(120),
      contact_person: z.string().trim().min(2).max(100),
      phone: z.string().trim().min(8).max(20),
      email: z.string().trim().email(),
      business_type: z.string().trim().min(2).max(80),
      location: z.string().trim().min(2).max(140),
      required_products: z.string().trim().max(500).optional(),
      estimated_quantity: z.string().trim().max(120).optional(),
      requirements: z.string().trim().max(1500).optional(),
      turnstileToken: z.string().optional(),
    })
    .safeParse(await c.req.json().catch(() => ({})));

  if (!body.success) return c.json({ error: 'Please fill in all required business enquiry fields.' }, 400);
  if (!(await verifyTurnstile(c.env.TURNSTILE_SECRET_KEY, body.data.turnstileToken, ip))) {
    return c.json({ error: 'Bot verification failed. Please refresh and try again.' }, 400);
  }

  const res = await c.env.DB.prepare(
    `INSERT INTO distributor_enquiries
     (enquiry_type, business_name, contact_person, phone, email, business_type, location, required_products, estimated_quantity, requirements, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new')`
  )
    .bind(
      body.data.enquiry_type,
      body.data.business_name,
      body.data.contact_person,
      body.data.phone,
      body.data.email.toLowerCase(),
      body.data.business_type,
      body.data.location,
      body.data.required_products || null,
      body.data.estimated_quantity || null,
      body.data.requirements || null
    )
    .run();

  return c.json({ id: res.meta.last_row_id, message: 'Thank you! Our team will contact you shortly with details.' }, 201);
});

// Contact / Support enquiry
publicRoutes.post('/enquiries/contact', optionalCustomer, async (c) => {
  const ip = getClientIp(c);
  const rl = await checkRateLimit(c.env.CACHE, `contact:${ip}`, 8, 600);
  if (!rl.allowed) return c.json({ error: 'Too many requests. Please try again later.' }, 429);

  const body = z
    .object({
      name: z.string().trim().min(2).max(100),
      email: z.string().trim().email(),
      phone: z.string().trim().max(20).optional(),
      subject: z.string().trim().min(2).max(150),
      message: z.string().trim().min(5).max(2000),
      turnstileToken: z.string().optional(),
    })
    .safeParse(await c.req.json().catch(() => ({})));

  if (!body.success) return c.json({ error: 'Please fill in all required contact fields.' }, 400);
  if (!(await verifyTurnstile(c.env.TURNSTILE_SECRET_KEY, body.data.turnstileToken, ip))) {
    return c.json({ error: 'Bot verification failed.' }, 400);
  }

  await c.env.DB.prepare(
    `INSERT INTO contact_enquiries (user_id, name, email, phone, subject, message, status)
     VALUES (?, ?, ?, ?, ?, ?, 'new')`
  )
    .bind(
      c.get('customer')?.id ?? null,
      body.data.name,
      body.data.email.toLowerCase(),
      body.data.phone || null,
      body.data.subject,
      body.data.message
    )
    .run();

  return c.json({ message: 'Message received! We will get back to you soon.' }, 201);
});

// Privacy-conscious analytics event ingestion
publicRoutes.post('/analytics/event', async (c) => {
  const body = z
    .object({
      visitor_id: z.string().min(8).max(80),
      session_id: z.string().max(80).optional(),
      event_type: z.enum([
        'page_view',
        'product_view',
        'search',
        'add_to_cart',
        'checkout_started',
        'order_completed',
        'recipe_view',
        'mood_selected',
      ]),
      path: z.string().max(300).optional(),
      entity_type: z.string().max(40).optional(),
      entity_id: z.string().max(80).optional(),
      entity_name: z.string().max(180).optional(),
      search_query: z.string().max(120).optional(),
      referrer: z.string().max(300).optional(),
      utm_source: z.string().max(80).optional(),
      device_type: z.enum(['mobile', 'tablet', 'desktop']).optional(),
    })
    .safeParse(await c.req.json().catch(() => ({})));

  if (!body.success) return c.json({ ok: false }, 400);

  const d = body.data;
  const insertPromise = c.env.DB.prepare(
    `INSERT INTO analytics_events (visitor_id, session_id, event_type, path, entity_type, entity_id, entity_name, search_query, referrer, utm_source, device_type)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      d.visitor_id,
      d.session_id || null,
      d.event_type,
      d.path || null,
      d.entity_type || null,
      d.entity_id || null,
      d.entity_name || null,
      d.search_query || null,
      d.referrer || null,
      d.utm_source || null,
      d.device_type || 'desktop'
    )
    .run();

  c.executionCtx.waitUntil(insertPromise);
  return c.json({ ok: true });
});

// Serve uploaded media assets from R2 (or D1 fallback when R2 is not yet enabled)
publicRoutes.get('/media/*', async (c) => {
  const key = c.req.path.replace(/^\/api\/media\//, '');
  if (!key || key.includes('..')) return c.json({ error: 'Invalid media key' }, 400);

  if (c.env.MEDIA) {
    const object = await c.env.MEDIA.get(key);
    if (object) {
      const headers = new Headers();
      object.writeHttpMetadata(headers);
      headers.set('ETag', object.httpEtag);
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      return new Response(object.body, { headers });
    }
  }

  const blob = await c.env.DB.prepare('SELECT mime_type, data_base64 FROM media_blobs WHERE object_key = ?')
    .bind(key)
    .first<{ mime_type: string; data_base64: string }>();
  if (!blob) return c.json({ error: 'Media not found' }, 404);

  const binary = atob(blob.data_base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Response(bytes, {
    headers: {
      'Content-Type': blob.mime_type,
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
});
