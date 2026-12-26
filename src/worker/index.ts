import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import type { AppEnv } from './types';
import { isSameOriginOrLocal, logJson } from './lib/security';
import { publicRoutes } from './routes/public';
import { cartRoutes } from './routes/cart';
import { authRoutes } from './routes/auth';
import { checkoutRoutes } from './routes/checkout';
import { adminRoutes } from './routes/admin';
import { adminCmsRoutes } from './routes/adminCms';

const app = new Hono<AppEnv>();

// Security headers for API and edge responses
app.use(
  '*',
  secureHeaders({
    xFrameOptions: 'SAMEORIGIN',
    xContentTypeOptions: 'nosniff',
    referrerPolicy: 'strict-origin-when-cross-origin',
  })
);

// Request ID + structured request logging + CSRF origin check on mutations
app.use('/api/*', async (c, next) => {
  const requestId = crypto.randomUUID().slice(0, 8);
  c.set('requestId', requestId);

  // Skip origin CSRF check on signed external webhooks
  const isWebhook = c.req.path.startsWith('/api/checkout/webhooks/');
  if (!isWebhook && !isSameOriginOrLocal(c)) {
    return c.json({ error: 'Cross-origin request blocked.' }, 403);
  }

  await next();
  if (c.res.status >= 400) {
    logJson('warn', 'api_error', {
      requestId,
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
    });
  }
});

// Health endpoint
app.get('/api/health', async (c) => {
  try {
    await c.env.DB.prepare('SELECT 1').first();
    return c.json({ status: 'ok', service: 'ekta-food-products', ts: new Date().toISOString() });
  } catch (err) {
    logJson('error', 'health_check_failed', { error: err instanceof Error ? err.message : String(err) });
    return c.json({ status: 'degraded' }, 500);
  }
});

// Mount API route modules
app.route('/api', publicRoutes);
app.route('/api/cart', cartRoutes);
app.route('/api/auth', authRoutes);
app.route('/api/checkout', checkoutRoutes);
app.route('/api/admin', adminRoutes);
app.route('/api/admin/cms', adminCmsRoutes);

// Dynamic SEO robots.txt
app.get('/robots.txt', (c) => {
  const base = (c.env.SITE_URL || new URL(c.req.url).origin).replace(/\/$/, '');
  const body = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nDisallow: /checkout\nDisallow: /account\nSitemap: ${base}/sitemap.xml\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
});

// Dynamic SEO sitemap.xml (cached in KV)
app.get('/sitemap.xml', async (c) => {
  const cached = await c.env.CACHE.get('sitemap:xml').catch(() => null);
  if (cached) {
    return new Response(cached, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=1800' } });
  }
  const base = (c.env.SITE_URL || new URL(c.req.url).origin).replace(/\/$/, '');
  const [productLines, products, categories, recipes, pages] = await Promise.all([
    c.env.DB.prepare('SELECT slug, updated_at FROM product_lines WHERE is_visible = 1').all<{ slug: string; updated_at: string }>(),
    c.env.DB.prepare(
      `SELECT p.slug, p.updated_at FROM products p
       LEFT JOIN product_lines pl ON pl.id = p.product_line_id
       WHERE p.is_visible = 1 AND p.is_archived = 0 AND (p.product_line_id IS NULL OR pl.is_visible = 1)`
    ).all<{ slug: string; updated_at: string }>(),
    c.env.DB.prepare(
      `SELECT c.slug, c.updated_at FROM categories c
       LEFT JOIN product_lines pl ON pl.id = c.product_line_id
       WHERE c.is_visible = 1 AND (c.product_line_id IS NULL OR pl.is_visible = 1)`
    ).all<{ slug: string; updated_at: string }>(),
    c.env.DB.prepare('SELECT slug, updated_at FROM recipes WHERE is_visible = 1').all<{ slug: string; updated_at: string }>(),
    c.env.DB.prepare("SELECT slug, updated_at FROM website_pages WHERE status = 'published' AND page_type = 'custom'").all<{ slug: string; updated_at: string }>(),
  ]);

  const staticPaths = ['', '/shop', '/offers', '/recipes', '/about', '/quality', '/contact', '/bulk-orders', '/distributors', '/track-order', '/faq', '/privacy-policy', '/terms', '/shipping-policy', '/refund-policy'];
  const urls: string[] = [];
  for (const p of staticPaths) urls.push(`<url><loc>${base}${p}</loc></url>`);
  for (const pl of productLines.results) urls.push(`<url><loc>${base}/line/${pl.slug}</loc></url>`);
  for (const cat of categories.results) urls.push(`<url><loc>${base}/category/${cat.slug}</loc></url>`);
  for (const prod of products.results) urls.push(`<url><loc>${base}/product/${prod.slug}</loc></url>`);
  for (const rec of recipes.results) urls.push(`<url><loc>${base}/recipes/${rec.slug}</loc></url>`);
  for (const pg of pages.results) urls.push(`<url><loc>${base}/p/${pg.slug}</loc></url>`);

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
  c.executionCtx.waitUntil(c.env.CACHE.put('sitemap:xml', xml, { expirationTtl: 1800 }).catch(() => undefined));
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=1800' } });
});

// Explicit API 404
app.all('/api/*', (c) => c.json({ error: 'API endpoint not found' }, 404));

// Fallback to Cloudflare Workers Static Assets SPA
app.get('*', (c) => c.env.ASSETS.fetch(c.req.raw));

// Global error handler
app.onError((err, c) => {
  logJson('error', 'unhandled_worker_error', {
    path: c.req.path,
    method: c.req.method,
    error: err.message,
  });
  return c.json({ error: 'Something went wrong on our server. Please try again.' }, 500);
});

export default app;
