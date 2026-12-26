import { Hono } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../types';
import {
  getNavigationMenus,
  getPageSections,
  getPastaMoods,
  getProductLines,
  getRecipes,
  getSiteSettings,
  getTheme,
  invalidateStorefrontCache,
  safeJsonParse,
  writeAuditLog,
} from '../lib/db';
import { getClientIp, slugify } from '../lib/security';
import { dispatchOwnerAlert, isValidNtfyTopic, loadNotificationConfig } from '../lib/notifications';
import { requireAdmin } from '../middleware/auth';

export const adminCmsRoutes = new Hono<AppEnv>();

// =============================================================================
// PRODUCT LINES (STORE DEPARTMENTS / SUB-WEBSITES — PASTA, POPCORN, ETC.)
// =============================================================================
adminCmsRoutes.get('/product-lines', requireAdmin('products.view'), async (c) => {
  return c.json({ productLines: await getProductLines(c.env.DB, true) });
});

adminCmsRoutes.post('/product-lines', requireAdmin('products.manage'), async (c) => {
  const body = z
    .object({
      name: z.string().trim().min(2).max(80),
      slug: z.string().trim().optional(),
      tagline: z.string().max(180).optional(),
      description: z.string().max(800).optional(),
      hero_image_url: z.string().max(400).optional(),
      card_image_url: z.string().max(400).optional(),
      accent_color: z.string().max(24).default('#C8372D'),
      bg_color: z.string().max(24).default('#FAF5EB'),
      cta_label: z.string().max(60).default('Explore Products'),
      coming_soon: z.boolean().default(false),
      is_visible: z.boolean().default(true),
      display_order: z.number().int().default(0),
      seo_title: z.string().max(160).optional(),
      seo_description: z.string().max(320).optional(),
    })
    .safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid product line data' }, 400);
  const d = body.data;
  const slug = slugify(d.slug || d.name);
  const res = await c.env.DB.prepare(
    `INSERT INTO product_lines (name, slug, tagline, description, hero_image_url, card_image_url, accent_color, bg_color, cta_label, coming_soon, is_visible, display_order, seo_title, seo_description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      d.name, slug, d.tagline || null, d.description || null,
      d.hero_image_url || '/images/cat-combo.jpg',
      d.card_image_url || d.hero_image_url || '/images/cat-combo.jpg',
      d.accent_color, d.bg_color, d.cta_label,
      d.coming_soon ? 1 : 0, d.is_visible ? 1 : 0, d.display_order,
      d.seo_title || `${d.name} | Ekta Food Products`,
      d.seo_description || d.description || null
    )
    .run();
  await invalidateStorefrontCache(c.env);
  return c.json({ id: res.meta.last_row_id, slug }, 201);
});

adminCmsRoutes.patch('/product-lines/:id', requireAdmin('products.manage'), async (c) => {
  const id = Number(c.req.param('id'));
  const body = z
    .object({
      name: z.string().trim().min(2).max(80).optional(),
      slug: z.string().trim().optional(),
      tagline: z.string().max(180).nullable().optional(),
      description: z.string().max(800).nullable().optional(),
      hero_image_url: z.string().max(400).nullable().optional(),
      card_image_url: z.string().max(400).nullable().optional(),
      accent_color: z.string().max(24).optional(),
      bg_color: z.string().max(24).optional(),
      cta_label: z.string().max(60).optional(),
      coming_soon: z.boolean().optional(),
      is_visible: z.boolean().optional(),
      display_order: z.number().int().optional(),
      seo_title: z.string().max(160).nullable().optional(),
      seo_description: z.string().max(320).nullable().optional(),
    })
    .safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid update' }, 400);
  const d = body.data;
  await c.env.DB.prepare(
    `UPDATE product_lines SET
      name = COALESCE(?, name),
      slug = COALESCE(?, slug),
      tagline = COALESCE(?, tagline),
      description = COALESCE(?, description),
      hero_image_url = COALESCE(?, hero_image_url),
      card_image_url = COALESCE(?, card_image_url),
      accent_color = COALESCE(?, accent_color),
      bg_color = COALESCE(?, bg_color),
      cta_label = COALESCE(?, cta_label),
      coming_soon = COALESCE(?, coming_soon),
      is_visible = COALESCE(?, is_visible),
      display_order = COALESCE(?, display_order),
      seo_title = COALESCE(?, seo_title),
      seo_description = COALESCE(?, seo_description),
      updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(
      d.name ?? null,
      d.slug ? slugify(d.slug) : null,
      d.tagline ?? null,
      d.description ?? null,
      d.hero_image_url ?? null,
      d.card_image_url ?? null,
      d.accent_color ?? null,
      d.bg_color ?? null,
      d.cta_label ?? null,
      d.coming_soon === undefined ? null : d.coming_soon ? 1 : 0,
      d.is_visible === undefined ? null : d.is_visible ? 1 : 0,
      d.display_order ?? null,
      d.seo_title ?? null,
      d.seo_description ?? null,
      id
    )
    .run();
  await invalidateStorefrontCache(c.env);
  return c.json({ ok: true });
});

adminCmsRoutes.delete('/product-lines/:id', requireAdmin('products.manage'), async (c) => {
  await c.env.DB.prepare('DELETE FROM product_lines WHERE id = ?').bind(Number(c.req.param('id'))).run();
  await invalidateStorefrontCache(c.env);
  return c.json({ ok: true });
});

// =============================================================================
// WEBSITE BUILDER (HOMEPAGE + CUSTOM PAGES, DRAFT/PREVIEW/PUBLISH/REVISIONS)
// =============================================================================
adminCmsRoutes.get('/pages', requireAdmin('content.manage'), async (c) => {
  const pages = await c.env.DB.prepare(
    'SELECT id, title, slug, page_type, status, show_in_nav, seo_title, seo_description, updated_at FROM website_pages ORDER BY page_type = \'home\' DESC, id ASC'
  ).all();
  return c.json({ pages: pages.results });
});

adminCmsRoutes.post('/pages', requireAdmin('content.manage'), async (c) => {
  const body = z.object({
    title: z.string().trim().min(2).max(120),
    slug: z.string().trim().optional(),
    seo_title: z.string().max(160).optional(),
    seo_description: z.string().max(320).optional(),
    status: z.enum(['draft', 'published']).default('draft'),
    show_in_nav: z.boolean().default(false),
  }).safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid page data' }, 400);
  const d = body.data;
  const slug = slugify(d.slug || d.title);
  const res = await c.env.DB.prepare(
    `INSERT INTO website_pages (title, slug, page_type, status, show_in_nav, seo_title, seo_description)
     VALUES (?, ?, 'custom', ?, ?, ?, ?)`
  ).bind(d.title, slug, d.status, d.show_in_nav ? 1 : 0, d.seo_title || d.title, d.seo_description || '').run();
  const pageId = Number(res.meta.last_row_id);
  // Add an initial rich text section
  await c.env.DB.prepare(
    `INSERT INTO page_sections (page_id, section_key, section_type, title, is_enabled, display_order, config_json, is_draft)
     VALUES (?, 'intro', 'rich_text', ?, 1, 1, ?, 1)`
  ).bind(pageId, d.title, JSON.stringify({ content: 'Edit this section content in the Website Builder.' })).run();
  return c.json({ id: pageId, slug }, 201);
});

adminCmsRoutes.get('/pages/:slug/builder', requireAdmin('content.manage'), async (c) => {
  const slug = c.req.param('slug');
  const [draftRes, pubRes, revisionsRes] = await Promise.all([
    getPageSections(c.env.DB, slug, true),
    getPageSections(c.env.DB, slug, false),
    c.env.DB.prepare(
      `SELECT wr.id, wr.label, wr.created_at, a.full_name as created_by
       FROM website_revisions wr
       JOIN website_pages wp ON wp.id = wr.page_id
       LEFT JOIN admin_users a ON a.id = wr.created_by_admin_id
       WHERE wp.slug = ?
       ORDER BY wr.created_at DESC LIMIT 20`
    ).bind(slug).all(),
  ]);
  if (!draftRes.page) return c.json({ error: 'Page not found' }, 404);
  return c.json({
    page: draftRes.page,
    draftSections: draftRes.sections.length > 0 ? draftRes.sections : pubRes.sections,
    publishedSections: pubRes.sections,
    revisions: revisionsRes.results,
  });
});

adminCmsRoutes.put('/pages/:slug/draft', requireAdmin('content.manage'), async (c) => {
  const slug = c.req.param('slug');
  const body = z.object({
    sections: z.array(
      z.object({
        section_key: z.string().min(1).max(80),
        section_type: z.string().min(1).max(40),
        title: z.string().max(180).default(''),
        is_enabled: z.union([z.boolean(), z.number()]).default(true),
        display_order: z.number().int(),
        config: z.record(z.string(), z.unknown()).default({}),
      })
    ),
    seo_title: z.string().max(160).optional(),
    seo_description: z.string().max(320).optional(),
    title: z.string().max(120).optional(),
    status: z.enum(['draft', 'published']).optional(),
  }).safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid sections payload' }, 400);

  const page = await c.env.DB.prepare('SELECT id FROM website_pages WHERE slug = ?').bind(slug).first<{ id: number }>();
  if (!page) return c.json({ error: 'Page not found' }, 404);

  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare('DELETE FROM page_sections WHERE page_id = ? AND is_draft = 1').bind(page.id),
    c.env.DB.prepare(
      `UPDATE website_pages SET title = COALESCE(?, title), seo_title = COALESCE(?, seo_title), seo_description = COALESCE(?, seo_description), status = COALESCE(?, status), updated_at = datetime('now') WHERE id = ?`
    ).bind(body.data.title ?? null, body.data.seo_title ?? null, body.data.seo_description ?? null, body.data.status ?? null, page.id),
  ];
  for (let i = 0; i < body.data.sections.length; i++) {
    const s = body.data.sections[i];
    stmts.push(
      c.env.DB.prepare(
        `INSERT INTO page_sections (page_id, section_key, section_type, title, is_enabled, display_order, config_json, is_draft)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
      ).bind(page.id, s.section_key, s.section_type, s.title, s.is_enabled ? 1 : 0, i + 1, JSON.stringify(s.config))
    );
  }
  await c.env.DB.batch(stmts);
  return c.json({ ok: true, message: 'Draft saved.' });
});

adminCmsRoutes.post('/pages/:slug/publish', requireAdmin('content.manage'), async (c) => {
  const slug = c.req.param('slug');
  const admin = c.get('admin')!;
  const body = z.object({ label: z.string().max(100).optional() }).safeParse(await c.req.json().catch(() => ({})));
  const page = await c.env.DB.prepare('SELECT id FROM website_pages WHERE slug = ?').bind(slug).first<{ id: number }>();
  if (!page) return c.json({ error: 'Page not found' }, 404);

  const drafts = await c.env.DB.prepare(
    'SELECT section_key, section_type, title, is_enabled, display_order, config_json FROM page_sections WHERE page_id = ? AND is_draft = 1 ORDER BY display_order ASC'
  ).bind(page.id).all<Record<string, unknown>>();

  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare(
      `INSERT INTO website_revisions (page_id, label, snapshot_json, created_by_admin_id) VALUES (?, ?, ?, ?)`
    ).bind(page.id, (body.success && body.data.label) || `Published ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`, JSON.stringify(drafts.results), admin.id),
    c.env.DB.prepare('DELETE FROM page_sections WHERE page_id = ? AND is_draft = 0').bind(page.id),
    c.env.DB.prepare("UPDATE website_pages SET status = 'published', updated_by_admin_id = ?, updated_at = datetime('now') WHERE id = ?").bind(admin.id, page.id),
  ];
  for (const s of drafts.results) {
    stmts.push(
      c.env.DB.prepare(
        `INSERT INTO page_sections (page_id, section_key, section_type, title, is_enabled, display_order, config_json, is_draft)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0)`
      ).bind(page.id, s.section_key, s.section_type, s.title, s.is_enabled, s.display_order, s.config_json)
    );
  }
  await c.env.DB.batch(stmts);
  await invalidateStorefrontCache(c.env);
  await writeAuditLog(c.env.DB, {
    adminId: admin.id, adminEmail: admin.email, action: 'cms.publish',
    entityType: 'page', entityId: slug, summary: `Published page "${slug}"`, ip: getClientIp(c),
  });
  return c.json({ ok: true, message: 'Changes published live!' });
});

adminCmsRoutes.post('/pages/:slug/revisions/:revisionId/restore', requireAdmin('content.manage'), async (c) => {
  const slug = c.req.param('slug');
  const revId = Number(c.req.param('revisionId'));
  const rev = await c.env.DB.prepare(
    `SELECT wr.snapshot_json, wp.id as page_id FROM website_revisions wr JOIN website_pages wp ON wp.id = wr.page_id WHERE wr.id = ? AND wp.slug = ?`
  ).bind(revId, slug).first<{ snapshot_json: string; page_id: number }>();
  if (!rev) return c.json({ error: 'Revision not found' }, 404);

  const sections = safeJsonParse<Array<Record<string, unknown>>>(rev.snapshot_json, []);
  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare('DELETE FROM page_sections WHERE page_id = ? AND is_draft = 1').bind(rev.page_id),
  ];
  for (const s of sections) {
    stmts.push(
      c.env.DB.prepare(
        `INSERT INTO page_sections (page_id, section_key, section_type, title, is_enabled, display_order, config_json, is_draft)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
      ).bind(rev.page_id, s.section_key, s.section_type, s.title, s.is_enabled, s.display_order, s.config_json)
    );
  }
  await c.env.DB.batch(stmts);
  return c.json({ ok: true, message: 'Revision restored to draft. Click Publish to make it live.' });
});

adminCmsRoutes.delete('/pages/:id', requireAdmin('content.manage'), async (c) => {
  const id = Number(c.req.param('id'));
  const p = await c.env.DB.prepare('SELECT page_type FROM website_pages WHERE id = ?').bind(id).first<{ page_type: string }>();
  if (!p) return c.json({ error: 'Not found' }, 404);
  if (p.page_type === 'home') return c.json({ error: 'The homepage cannot be deleted.' }, 400);
  await c.env.DB.prepare('DELETE FROM website_pages WHERE id = ?').bind(id).run();
  return c.json({ ok: true });
});

// =============================================================================
// THEME CUSTOMIZER
// =============================================================================
adminCmsRoutes.get('/theme', requireAdmin('content.manage'), async (c) => {
  const [draft, published] = await Promise.all([getTheme(c.env, 'draft'), getTheme(c.env, 'published')]);
  return c.json({ draft, published });
});

adminCmsRoutes.put('/theme', requireAdmin('content.manage'), async (c) => {
  const admin = c.get('admin')!;
  const body = z.object({
    theme: z.record(z.string(), z.unknown()),
    publish: z.boolean().default(false),
  }).safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid theme configuration' }, 400);
  const currentDraft = await getTheme(c.env, 'draft');
  const merged = { ...currentDraft, ...body.data.theme };
  const json = JSON.stringify(merged);
  if (body.data.publish) {
    await c.env.DB.prepare("UPDATE theme_settings SET draft_json = ?, published_json = ?, updated_at = datetime('now') WHERE id = 1").bind(json, json).run();
    await invalidateStorefrontCache(c.env);
    await writeAuditLog(c.env.DB, {
      adminId: admin.id, adminEmail: admin.email, action: 'theme.publish',
      entityType: 'theme', summary: 'Published storefront theme updates', ip: getClientIp(c),
    });
  } else {
    await c.env.DB.prepare("UPDATE theme_settings SET draft_json = ?, updated_at = datetime('now') WHERE id = 1").bind(json).run();
  }
  return c.json({ ok: true, theme: merged });
});

// =============================================================================
// NAVIGATION MENUS
// =============================================================================
adminCmsRoutes.get('/navigation', requireAdmin('content.manage'), async (c) => {
  return c.json({ items: await getNavigationMenus(c.env) });
});

adminCmsRoutes.post('/navigation', requireAdmin('content.manage'), async (c) => {
  const body = z.object({
    location: z.enum(['header', 'footer_shop', 'footer_company', 'footer_legal']),
    label: z.string().trim().min(1).max(60),
    url: z.string().trim().min(1).max(300),
    is_external: z.boolean().default(false),
    is_visible: z.boolean().default(true),
    display_order: z.number().int().default(0),
  }).safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid navigation item' }, 400);
  const d = body.data;
  const res = await c.env.DB.prepare(
    'INSERT INTO navigation_menus (location, label, url, is_external, is_visible, display_order) VALUES (?, ?, ?, ?, ?, ?)'
  ).bind(d.location, d.label, d.url, d.is_external ? 1 : 0, d.is_visible ? 1 : 0, d.display_order).run();
  await invalidateStorefrontCache(c.env);
  return c.json({ id: res.meta.last_row_id }, 201);
});

adminCmsRoutes.patch('/navigation/:id', requireAdmin('content.manage'), async (c) => {
  const body = z.object({
    label: z.string().trim().min(1).max(60).optional(),
    url: z.string().trim().min(1).max(300).optional(),
    is_visible: z.boolean().optional(),
    display_order: z.number().int().optional(),
  }).safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid update' }, 400);
  const d = body.data;
  await c.env.DB.prepare(
    'UPDATE navigation_menus SET label = COALESCE(?, label), url = COALESCE(?, url), is_visible = COALESCE(?, is_visible), display_order = COALESCE(?, display_order) WHERE id = ?'
  ).bind(d.label ?? null, d.url ?? null, d.is_visible === undefined ? null : d.is_visible ? 1 : 0, d.display_order ?? null, Number(c.req.param('id'))).run();
  await invalidateStorefrontCache(c.env);
  return c.json({ ok: true });
});

adminCmsRoutes.delete('/navigation/:id', requireAdmin('content.manage'), async (c) => {
  await c.env.DB.prepare('DELETE FROM navigation_menus WHERE id = ?').bind(Number(c.req.param('id'))).run();
  await invalidateStorefrontCache(c.env);
  return c.json({ ok: true });
});

// =============================================================================
// MEDIA LIBRARY (CLOUDFLARE R2)
// =============================================================================
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

adminCmsRoutes.get('/media', requireAdmin('content.manage'), async (c) => {
  const search = c.req.query('search');
  const folder = c.req.query('folder');
  const where: string[] = ['1=1'];
  const binds: string[] = [];
  if (folder && folder !== 'all') { where.push('folder = ?'); binds.push(folder); }
  if (search) { where.push('(filename LIKE ? OR alt_text LIKE ?)'); binds.push(`%${search}%`, `%${search}%`); }
  const res = await c.env.DB.prepare(`SELECT * FROM media_assets WHERE ${where.join(' AND ')} ORDER BY created_at DESC LIMIT 200`).bind(...binds).all();
  return c.json({ assets: res.results });
});

adminCmsRoutes.post('/media/upload', requireAdmin('content.manage'), async (c) => {
  const admin = c.get('admin')!;
  const form = await c.req.formData();
  const file = form.get('file');
  const folder = slugify(String(form.get('folder') || 'general')) || 'general';
  const altText = String(form.get('alt_text') || '').trim().slice(0, 200);

  if (!(file instanceof File)) return c.json({ error: 'Please select an image file to upload.' }, 400);
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return c.json({ error: 'Unsupported file type. Upload JPEG, PNG, WebP, GIF, or SVG images.' }, 400);
  }
  const maxBytes = c.env.MEDIA ? MAX_UPLOAD_BYTES : 700 * 1024;
  if (file.size > maxBytes) {
    return c.json(
      {
        error: c.env.MEDIA
          ? 'File is too large. Maximum allowed size is 5 MB.'
          : 'Without R2 enabled yet, maximum upload size is 700 KB. Enable R2 in Cloudflare Dashboard for 5 MB uploads.',
      },
      400
    );
  }

  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const safeName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const key = `${folder}/${safeName}`;
  if (c.env.MEDIA) {
    await c.env.MEDIA.put(key, file.stream(), { httpMetadata: { contentType: file.type } });
  } else {
    const buf = new Uint8Array(await file.arrayBuffer());
    let bin = '';
    const chunk = 8192;
    for (let i = 0; i < buf.length; i += chunk) {
      bin += String.fromCharCode(...buf.subarray(i, i + chunk));
    }
    const base64 = btoa(bin);
    await c.env.DB.prepare('INSERT INTO media_blobs (object_key, mime_type, data_base64) VALUES (?, ?, ?)')
      .bind(key, file.type, base64)
      .run();
  }
  const publicUrl = `/api/media/${key}`;

  const ins = await c.env.DB.prepare(
    `INSERT INTO media_assets (object_key, public_url, filename, folder, mime_type, size_bytes, alt_text, uploaded_by_admin_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(key, publicUrl, file.name, folder, file.type, file.size, altText || file.name, admin.id).run();

  return c.json({
    asset: { id: ins.meta.last_row_id, object_key: key, public_url: publicUrl, filename: file.name, folder, mime_type: file.type, size_bytes: file.size, alt_text: altText || file.name },
  }, 201);
});

adminCmsRoutes.patch('/media/:id', requireAdmin('content.manage'), async (c) => {
  const body = z.object({ alt_text: z.string().max(200).optional(), folder: z.string().max(50).optional() }).safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid update' }, 400);
  await c.env.DB.prepare('UPDATE media_assets SET alt_text = COALESCE(?, alt_text), folder = COALESCE(?, folder) WHERE id = ?')
    .bind(body.data.alt_text ?? null, body.data.folder ? slugify(body.data.folder) : null, Number(c.req.param('id'))).run();
  return c.json({ ok: true });
});

adminCmsRoutes.delete('/media/:id', requireAdmin('content.manage'), async (c) => {
  const id = Number(c.req.param('id'));
  const asset = await c.env.DB.prepare('SELECT object_key, public_url FROM media_assets WHERE id = ?').bind(id).first<{ object_key: string; public_url: string }>();
  if (!asset) return c.json({ error: 'Asset not found' }, 404);
  const inUse = await c.env.DB.prepare('SELECT 1 FROM product_images WHERE url = ? LIMIT 1').bind(asset.public_url).first();
  if (inUse) {
    return c.json({ error: 'This image is currently used by a product. Remove it from the product before deleting.' }, 409);
  }
  if (c.env.MEDIA) {
    await c.env.MEDIA.delete(asset.object_key).catch(() => undefined);
  }
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM media_blobs WHERE object_key = ?').bind(asset.object_key),
    c.env.DB.prepare('DELETE FROM media_assets WHERE id = ?').bind(id),
  ]);
  return c.json({ ok: true });
});

// =============================================================================
// GLOBAL SETTINGS, SHIPPING ZONES & PINCODES
// =============================================================================
adminCmsRoutes.get('/settings', requireAdmin('settings.manage'), async (c) => {
  const [settings, zones, pincodes] = await Promise.all([
    getSiteSettings(c.env),
    c.env.DB.prepare('SELECT * FROM shipping_zones ORDER BY id ASC').all(),
    c.env.DB.prepare('SELECT * FROM serviceable_pincodes ORDER BY pincode ASC LIMIT 300').all(),
  ]);
  return c.json({
    settings,
    zones: zones.results,
    pincodes: pincodes.results,
    envStatus: {
      razorpayConfigured: Boolean(c.env.RAZORPAY_KEY_ID && c.env.RAZORPAY_KEY_SECRET),
      razorpayWebhookConfigured: Boolean(c.env.RAZORPAY_WEBHOOK_SECRET),
      turnstileConfigured: Boolean(c.env.TURNSTILE_SECRET_KEY),
      emailConfigured: Boolean(c.env.RESEND_API_KEY),
      whatsappConfigured: Boolean(c.env.WHATSAPP_API_TOKEN && c.env.WHATSAPP_PHONE_NUMBER_ID),
    },
  });
});

adminCmsRoutes.put('/settings', requireAdmin('settings.manage'), async (c) => {
  const admin = c.get('admin')!;
  const body = z.record(z.string(), z.unknown()).safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid settings payload' }, 400);

  const stmts = Object.entries(body.data).map(([k, v]) =>
    c.env.DB.prepare(
      `INSERT INTO website_settings (setting_key, setting_value_json, updated_at) VALUES (?, ?, datetime('now'))
       ON CONFLICT(setting_key) DO UPDATE SET setting_value_json = excluded.setting_value_json, updated_at = datetime('now')`
    ).bind(k, JSON.stringify(v))
  );
  if (stmts.length > 0) await c.env.DB.batch(stmts);
  await invalidateStorefrontCache(c.env);
  await writeAuditLog(c.env.DB, {
    adminId: admin.id, adminEmail: admin.email, action: 'settings.update',
    entityType: 'settings', summary: 'Updated global website settings', ip: getClientIp(c),
  });
  return c.json({ ok: true, settings: await getSiteSettings(c.env) });
});

adminCmsRoutes.post('/pincodes', requireAdmin('settings.manage'), async (c) => {
  const body = z.object({
    pincode: z.string().regex(/^\d{6}$/),
    city: z.string().max(80).optional(),
    state: z.string().max(80).optional(),
    cod_available: z.boolean().default(true),
    is_active: z.boolean().default(true),
    estimated_days: z.number().int().min(1).max(20).default(4),
  }).safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Enter a valid 6-digit PIN code.' }, 400);
  const d = body.data;
  await c.env.DB.prepare(
    `INSERT INTO serviceable_pincodes (pincode, city, state, zone_id, cod_available, is_active, estimated_days)
     VALUES (?, ?, ?, 1, ?, ?, ?)
     ON CONFLICT(pincode) DO UPDATE SET city=excluded.city, state=excluded.state, cod_available=excluded.cod_available, is_active=excluded.is_active, estimated_days=excluded.estimated_days`
  ).bind(d.pincode, d.city || null, d.state || null, d.cod_available ? 1 : 0, d.is_active ? 1 : 0, d.estimated_days).run();
  return c.json({ ok: true });
});

adminCmsRoutes.delete('/pincodes/:pincode', requireAdmin('settings.manage'), async (c) => {
  await c.env.DB.prepare('DELETE FROM serviceable_pincodes WHERE pincode = ?').bind(c.req.param('pincode')).run();
  return c.json({ ok: true });
});

// =============================================================================
// FREE AUTOMATIC ORDER ALERTS (NTFY PUSH, TELEGRAM BOT & CALLMEBOT WHATSAPP)
// Secret keys/topics are NEVER returned to the browser — only configured boolean flags.
// =============================================================================
adminCmsRoutes.get('/notifications', requireAdmin('settings.manage'), async (c) => {
  const cfg = await loadNotificationConfig(c.env);
  return c.json({
    ntfyConfigured: Boolean(cfg.ntfyTopic),
    callmebotPhone: cfg.callmebotPhone,
    callmebotConfigured: Boolean(cfg.callmebotApiKey),
    telegramChatId: cfg.telegramChatId,
    telegramConfigured: Boolean(cfg.telegramBotToken && cfg.telegramChatId),
    metaConfigured: Boolean(cfg.metaToken && cfg.metaPhoneNumberId),
  });
});

adminCmsRoutes.put('/notifications', requireAdmin('settings.manage'), async (c) => {
  const body = z
    .object({
      ntfy_topic: z.string().max(100).optional(),
      callmebot_phone: z.string().max(24).optional(),
      callmebot_api_key: z.string().max(120).optional(),
      telegram_bot_token: z.string().max(160).optional(),
      telegram_chat_id: z.string().max(60).optional(),
    })
    .safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid notification settings' }, 400);

  const d = body.data;
  const pairs: Array<[string, string]> = [];
  if (d.ntfy_topic !== undefined && d.ntfy_topic.trim() !== '') {
    const cleaned = d.ntfy_topic.trim();
    if (!isValidNtfyTopic(cleaned)) {
      return c.json(
        { error: 'ntfy topic must be 6-80 characters using only letters, numbers, hyphens (-), or underscores (_).' },
        400
      );
    }
    pairs.push(['ntfy_topic', cleaned]);
  }
  if (d.callmebot_phone !== undefined) pairs.push(['callmebot_phone', d.callmebot_phone.replace(/\D/g, '')]);
  if (d.callmebot_api_key !== undefined && d.callmebot_api_key.trim() !== '') {
    pairs.push(['callmebot_api_key', d.callmebot_api_key.trim()]);
  }
  if (d.telegram_bot_token !== undefined && d.telegram_bot_token.trim() !== '') {
    pairs.push(['telegram_bot_token', d.telegram_bot_token.trim()]);
  }
  if (d.telegram_chat_id !== undefined) pairs.push(['telegram_chat_id', d.telegram_chat_id.trim()]);

  if (pairs.length > 0) {
    await c.env.DB.batch(
      pairs.map(([k, v]) =>
        c.env.DB.prepare(
          `INSERT INTO private_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
           ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
        ).bind(k, v)
      )
    );
  }
  const cfg = await loadNotificationConfig(c.env);
  return c.json({
    ok: true,
    ntfyConfigured: Boolean(cfg.ntfyTopic),
    callmebotPhone: cfg.callmebotPhone,
    callmebotConfigured: Boolean(cfg.callmebotApiKey),
    telegramChatId: cfg.telegramChatId,
    telegramConfigured: Boolean(cfg.telegramBotToken && cfg.telegramChatId),
  });
});

adminCmsRoutes.post('/notifications/test', requireAdmin('settings.manage'), async (c) => {
  const results = await dispatchOwnerAlert(
    c.env,
    `Test Alert from Ekta Food Products!\nAutomatic order notifications are working on ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}.`,
    {
      title: 'Test Alert - Ekta Food Products',
      clickUrl: `${(c.env.SITE_URL || 'https://ektafoodproducts.com').replace(/\/$/, '')}/admin`,
    }
  );
  if (results.length === 0) {
    return c.json({ error: 'No automatic alert channel configured yet. Save an ntfy topic, Telegram Bot token, or CallMeBot API key first.' }, 400);
  }
  return c.json({ results });
});

// =============================================================================
// RECIPES & PASTA MOODS MANAGEMENT
// =============================================================================
adminCmsRoutes.get('/recipes', requireAdmin('content.manage'), async (c) => {
  return c.json({ recipes: await getRecipes(c.env.DB, { includeHidden: true, limit: 100 }) });
});

adminCmsRoutes.post('/recipes', requireAdmin('content.manage'), async (c) => {
  const body = z.object({
    title: z.string().trim().min(2).max(150),
    slug: z.string().optional(),
    short_description: z.string().max(400).optional(),
    description: z.string().max(2000).optional(),
    image_url: z.string().max(400).optional(),
    prep_time_minutes: z.number().int().min(1).default(10),
    cook_time_minutes: z.number().int().min(1).default(15),
    difficulty: z.enum(['Easy', 'Medium', 'Advanced']).default('Easy'),
    servings: z.number().int().min(1).default(2),
    cuisine_tag: z.string().max(60).optional(),
    tags: z.array(z.string()).default([]),
    is_featured: z.boolean().default(false),
    is_visible: z.boolean().default(true),
    ingredients: z.array(z.object({ ingredient_text: z.string().min(1), quantity_text: z.string().optional() })).default([]),
    steps: z.array(z.string().min(1)).default([]),
    product_ids: z.array(z.number().int()).default([]),
  }).safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid recipe data' }, 400);
  const d = body.data;
  const slug = slugify(d.slug || d.title);
  const ins = await c.env.DB.prepare(
    `INSERT INTO recipes (title, slug, short_description, description, image_url, prep_time_minutes, cook_time_minutes, difficulty, servings, cuisine_tag, tags_json, is_featured, is_visible, is_demo)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
  ).bind(d.title, slug, d.short_description || null, d.description || null, d.image_url || '/images/recipe-white-sauce.jpg', d.prep_time_minutes, d.cook_time_minutes, d.difficulty, d.servings, d.cuisine_tag || null, JSON.stringify(d.tags), d.is_featured ? 1 : 0, d.is_visible ? 1 : 0).run();
  const rid = Number(ins.meta.last_row_id);
  const stmts: D1PreparedStatement[] = [];
  d.ingredients.forEach((ing, i) => {
    stmts.push(c.env.DB.prepare('INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order) VALUES (?, ?, ?, ?)').bind(rid, ing.ingredient_text, ing.quantity_text || null, i + 1));
  });
  d.steps.forEach((st, i) => {
    stmts.push(c.env.DB.prepare('INSERT INTO recipe_steps (recipe_id, step_number, instruction) VALUES (?, ?, ?)').bind(rid, i + 1, st));
  });
  d.product_ids.forEach((pid) => {
    stmts.push(c.env.DB.prepare('INSERT OR IGNORE INTO product_recipes (product_id, recipe_id) VALUES (?, ?)').bind(pid, rid));
  });
  if (stmts.length > 0) await c.env.DB.batch(stmts);
  return c.json({ id: rid, slug }, 201);
});

adminCmsRoutes.delete('/recipes/:id', requireAdmin('content.manage'), async (c) => {
  await c.env.DB.prepare('DELETE FROM recipes WHERE id = ?').bind(Number(c.req.param('id'))).run();
  return c.json({ ok: true });
});

adminCmsRoutes.get('/moods', requireAdmin('content.manage'), async (c) => {
  return c.json({ moods: await getPastaMoods(c.env.DB, true) });
});

adminCmsRoutes.post('/moods', requireAdmin('content.manage'), async (c) => {
  const body = z.object({
    name: z.string().trim().min(2).max(60),
    tagline: z.string().max(200).optional(),
    emoji: z.string().max(12).optional(),
    accent_color: z.string().max(20).optional(),
    image_url: z.string().max(400).optional(),
    is_visible: z.boolean().default(true),
    product_ids: z.array(z.number().int()).default([]),
    recipe_ids: z.array(z.number().int()).default([]),
  }).safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid mood data' }, 400);
  const d = body.data;
  const ins = await c.env.DB.prepare(
    'INSERT INTO pasta_moods (name, slug, tagline, emoji, accent_color, image_url, is_visible) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).bind(d.name, slugify(d.name), d.tagline || null, d.emoji || '🍝', d.accent_color || '#C8372D', d.image_url || '/images/hero-pasta-feast.jpg', d.is_visible ? 1 : 0).run();
  const mid = Number(ins.meta.last_row_id);
  const stmts: D1PreparedStatement[] = [];
  d.product_ids.forEach((pid, i) => stmts.push(c.env.DB.prepare("INSERT INTO pasta_mood_items (mood_id, item_type, item_id, display_order) VALUES (?, 'product', ?, ?)").bind(mid, pid, i + 1)));
  d.recipe_ids.forEach((rid, i) => stmts.push(c.env.DB.prepare("INSERT INTO pasta_mood_items (mood_id, item_type, item_id, display_order) VALUES (?, 'recipe', ?, ?)").bind(mid, rid, i + 1)));
  if (stmts.length > 0) await c.env.DB.batch(stmts);
  return c.json({ id: mid }, 201);
});

adminCmsRoutes.delete('/moods/:id', requireAdmin('content.manage'), async (c) => {
  await c.env.DB.prepare('DELETE FROM pasta_moods WHERE id = ?').bind(Number(c.req.param('id'))).run();
  return c.json({ ok: true });
});
