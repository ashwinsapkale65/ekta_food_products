import { Hono, type Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { z } from 'zod';
import type { AppEnv } from '../types';
import {
  checkRateLimit,
  generateSecureToken,
  getClientIp,
  hashPassword,
  isSecureRequest,
  sanitizeCsvCell,
  sha256Hex,
  slugify,
  timingSafeStringEqual,
  verifyPassword,
} from '../lib/security';
import { getCategories, getProducts, hydrateProducts, writeAuditLog } from '../lib/db';
import { ADMIN_SESSION_COOKIE, loadAdminFromToken, requireAdmin } from '../middleware/auth';
import type { OrderStatus } from '../../shared/types';

export const adminRoutes = new Hono<AppEnv>();

// First-time setup status
adminRoutes.get('/setup-status', async (c) => {
  const row = await c.env.DB.prepare('SELECT COUNT(*) as cnt FROM admin_users').first<{ cnt: number }>();
  return c.json({
    needsSetup: (row?.cnt ?? 0) === 0,
    requiresSetupToken: Boolean(c.env.ADMIN_SETUP_TOKEN),
  });
});

// Secure first-time Super Admin creation (permanently locked once any admin exists)
adminRoutes.post('/setup', async (c) => {
  const countRow = await c.env.DB.prepare('SELECT COUNT(*) as cnt FROM admin_users').first<{ cnt: number }>();
  if ((countRow?.cnt ?? 0) > 0) {
    return c.json({ error: 'Initial administrator setup has already been completed.' }, 403);
  }

  const body = z
    .object({
      full_name: z.string().trim().min(2).max(100),
      email: z.string().trim().email().max(150),
      phone: z.string().trim().max(20).optional(),
      password: z.string().min(10).max(128),
      setup_token: z.string().optional(),
    })
    .safeParse(await c.req.json().catch(() => ({})));

  if (!body.success) {
    return c.json({ error: 'Provide a valid name, email, and strong password (min 10 characters).' }, 400);
  }

  if (c.env.ADMIN_SETUP_TOKEN) {
    if (!body.data.setup_token || !(await timingSafeStringEqual(body.data.setup_token, c.env.ADMIN_SETUP_TOKEN))) {
      return c.json({ error: 'Invalid setup token.' }, 403);
    }
  }

  const role = await c.env.DB.prepare("SELECT id FROM roles WHERE slug = 'super_admin'").first<{ id: number }>();
  if (!role) return c.json({ error: 'System roles not initialized. Run D1 migrations first.' }, 500);

  const pwHash = await hashPassword(body.data.password);
  const res = await c.env.DB.prepare(
    'INSERT INTO admin_users (email, password_hash, full_name, phone, role_id, is_active) VALUES (?, ?, ?, ?, ?, 1)'
  )
    .bind(body.data.email.toLowerCase(), pwHash, body.data.full_name, body.data.phone || null, role.id)
    .run();

  const adminId = Number(res.meta.last_row_id);
  await createAdminSession(c, adminId);
  await writeAuditLog(c.env.DB, {
    adminId,
    adminEmail: body.data.email.toLowerCase(),
    action: 'admin.setup',
    entityType: 'admin_user',
    entityId: adminId,
    summary: 'Initial Super Admin created',
    ip: getClientIp(c),
  });

  const token = getCookie(c, ADMIN_SESSION_COOKIE);
  const admin = token ? await loadAdminFromToken(c.env.DB, token) : null;
  return c.json({ admin }, 201);
});

async function createAdminSession(c: Context<AppEnv>, adminId: number) {
  const rawToken = generateSecureToken(32);
  const tokenHash = await sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 12).toISOString().replace('T', ' ').slice(0, 19);

  await c.env.DB.batch([
    c.env.DB.prepare(
      `INSERT INTO sessions (id, token_hash, scope, admin_user_id, ip_address, user_agent, expires_at)
       VALUES (?, ?, 'admin', ?, ?, ?, ?)`
    ).bind(crypto.randomUUID(), tokenHash, adminId, getClientIp(c), (c.req.header('User-Agent') || '').slice(0, 240), expiresAt),
    c.env.DB.prepare("UPDATE admin_users SET last_login_at = datetime('now'), updated_at = datetime('now') WHERE id = ?").bind(adminId),
  ]);

  setCookie(c, ADMIN_SESSION_COOKIE, rawToken, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: isSecureRequest(c),
    path: '/',
    maxAge: 60 * 60 * 12,
  });
}

adminRoutes.post('/login', async (c) => {
  const ip = getClientIp(c);
  const rl = await checkRateLimit(c.env.CACHE, `admin_login:${ip}`, 10, 600);
  if (!rl.allowed) return c.json({ error: 'Too many login attempts. Please wait.' }, 429);

  const body = z
    .object({ email: z.string().trim().email(), password: z.string().min(1) })
    .safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid credentials' }, 400);

  const row = await c.env.DB.prepare('SELECT * FROM admin_users WHERE LOWER(email) = ?')
    .bind(body.data.email.toLowerCase())
    .first<Record<string, unknown>>();
  if (!row || Number(row.is_active) !== 1 || !(await verifyPassword(body.data.password, String(row.password_hash)))) {
    return c.json({ error: 'Invalid email or password.' }, 401);
  }

  await createAdminSession(c, Number(row.id));
  await writeAuditLog(c.env.DB, {
    adminId: Number(row.id),
    adminEmail: String(row.email),
    action: 'admin.login',
    entityType: 'session',
    summary: 'Admin signed in',
    ip,
  });

  const token = getCookie(c, ADMIN_SESSION_COOKIE);
  const admin = token ? await loadAdminFromToken(c.env.DB, token) : null;
  return c.json({ admin });
});

adminRoutes.post('/logout', async (c) => {
  const token = getCookie(c, ADMIN_SESSION_COOKIE);
  if (token) {
    await c.env.DB.prepare("DELETE FROM sessions WHERE token_hash = ? AND scope = 'admin'").bind(await sha256Hex(token)).run();
  }
  deleteCookie(c, ADMIN_SESSION_COOKIE, { path: '/' });
  return c.json({ ok: true });
});

adminRoutes.get('/me', requireAdmin(), (c) => c.json({ admin: c.get('admin') }));

// =============================================================================
// DASHBOARD OVERVIEW (100% REAL DATA)
// =============================================================================
adminRoutes.get('/dashboard', requireAdmin('dashboard.view'), async (c) => {
  const days = Math.min(Math.max(Number(c.req.query('days') || 30), 1), 365);
  const rangeStart = `-${days} days`;
  const prevStart = `-${days * 2} days`;

  const [
    orderAgg,
    todayAgg,
    prevAgg,
    statusCounts,
    custCounts,
    prodCounts,
    paymentDist,
    recentOrders,
    recentEnquiries,
    bestsellers,
    revenueSeries,
    analyticsAgg,
    abandonedCarts,
  ] = await Promise.all([
    c.env.DB.prepare(
      `SELECT COUNT(*) as total_orders,
              COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_paise ELSE 0 END), 0) as total_revenue,
              COALESCE(AVG(CASE WHEN status != 'cancelled' THEN total_paise END), 0) as aov
       FROM orders WHERE placed_at >= datetime('now', ?)`
    ).bind(rangeStart).first<{ total_orders: number; total_revenue: number; aov: number }>(),
    c.env.DB.prepare(
      `SELECT COUNT(*) as today_orders,
              COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_paise ELSE 0 END), 0) as today_revenue
       FROM orders WHERE date(placed_at) = date('now')`
    ).first<{ today_orders: number; today_revenue: number }>(),
    c.env.DB.prepare(
      `SELECT COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_paise ELSE 0 END), 0) as prev_revenue,
              COUNT(*) as prev_orders
       FROM orders WHERE placed_at >= datetime('now', ?) AND placed_at < datetime('now', ?)`
    ).bind(prevStart, rangeStart).first<{ prev_revenue: number; prev_orders: number }>(),
    c.env.DB.prepare(`SELECT status, COUNT(*) as cnt FROM orders GROUP BY status`).all<{ status: string; cnt: number }>(),
    c.env.DB.prepare(
      `SELECT COUNT(*) as total,
              SUM(CASE WHEN created_at >= datetime('now', ?) THEN 1 ELSE 0 END) as new_in_range
       FROM users`
    ).bind(rangeStart).first<{ total: number; new_in_range: number }>(),
    c.env.DB.prepare(
      `SELECT COUNT(*) as total_products,
              (SELECT COUNT(*) FROM inventory WHERE stock_qty - reserved_qty <= 0) as out_of_stock,
              (SELECT COUNT(*) FROM inventory WHERE stock_qty - reserved_qty > 0 AND stock_qty - reserved_qty <= low_stock_threshold) as low_stock
       FROM products WHERE is_archived = 0`
    ).first<{ total_products: number; out_of_stock: number; low_stock: number }>(),
    c.env.DB.prepare(
      `SELECT payment_method, COUNT(*) as cnt, COALESCE(SUM(total_paise), 0) as revenue
       FROM orders WHERE status != 'cancelled' AND placed_at >= datetime('now', ?)
       GROUP BY payment_method`
    ).bind(rangeStart).all(),
    c.env.DB.prepare(
      `SELECT id, order_number, customer_name, total_paise, status, payment_method, payment_status, placed_at
       FROM orders ORDER BY placed_at DESC LIMIT 8`
    ).all(),
    c.env.DB.prepare(
      `SELECT id, enquiry_type, business_name, contact_person, status, created_at
       FROM distributor_enquiries ORDER BY created_at DESC LIMIT 5`
    ).all(),
    c.env.DB.prepare(
      `SELECT oi.product_name_snapshot as name, SUM(oi.quantity) as qty_sold, SUM(oi.line_total_paise) as revenue
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
       WHERE o.status != 'cancelled' AND o.placed_at >= datetime('now', ?)
       GROUP BY oi.product_name_snapshot ORDER BY qty_sold DESC LIMIT 6`
    ).bind(rangeStart).all(),
    c.env.DB.prepare(
      `SELECT date(placed_at) as day,
              COUNT(*) as orders,
              COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_paise ELSE 0 END), 0) as revenue
       FROM orders WHERE placed_at >= datetime('now', ?)
       GROUP BY date(placed_at) ORDER BY day ASC`
    ).bind(rangeStart).all(),
    c.env.DB.prepare(
      `SELECT COUNT(DISTINCT visitor_id) as unique_visitors,
              SUM(CASE WHEN event_type = 'page_view' THEN 1 ELSE 0 END) as page_views,
              COUNT(DISTINCT CASE WHEN created_at >= datetime('now', '-15 minutes') THEN visitor_id END) as active_visitors,
              SUM(CASE WHEN event_type = 'order_completed' THEN 1 ELSE 0 END) as completed_events
       FROM analytics_events WHERE created_at >= datetime('now', ?)`
    ).bind(rangeStart).first<{ unique_visitors: number; page_views: number; active_visitors: number; completed_events: number }>(),
    c.env.DB.prepare(
      `SELECT COUNT(DISTINCT c.id) as cnt
       FROM carts c JOIN cart_items ci ON ci.cart_id = c.id
       WHERE c.status = 'active' AND ci.saved_for_later = 0 AND c.last_activity_at < datetime('now', '-1 hour')`
    ).first<{ cnt: number }>(),
  ]);

  const byStatus: Record<string, number> = {};
  for (const s of statusCounts.results) byStatus[s.status] = Number(s.cnt);
  const uniqueVisitors = Number(analyticsAgg?.unique_visitors ?? 0);
  const totalOrdersRange = Number(orderAgg?.total_orders ?? 0);
  const conversionRate = uniqueVisitors > 0 ? Number(((totalOrdersRange / uniqueVisitors) * 100).toFixed(2)) : 0;

  return c.json({
    rangeDays: days,
    kpis: {
      totalRevenuePaise: Number(orderAgg?.total_revenue ?? 0),
      prevRevenuePaise: Number(prevAgg?.prev_revenue ?? 0),
      todayRevenuePaise: Number(todayAgg?.today_revenue ?? 0),
      totalOrders: totalOrdersRange,
      prevOrders: Number(prevAgg?.prev_orders ?? 0),
      todayOrders: Number(todayAgg?.today_orders ?? 0),
      pendingOrders: byStatus.order_placed ?? 0,
      confirmedOrders: (byStatus.confirmed ?? 0) + (byStatus.processing ?? 0) + (byStatus.packed ?? 0) + (byStatus.shipped ?? 0) + (byStatus.out_for_delivery ?? 0),
      deliveredOrders: byStatus.delivered ?? 0,
      cancelledOrders: byStatus.cancelled ?? 0,
      aovPaise: Math.round(Number(orderAgg?.aov ?? 0)),
      totalCustomers: Number(custCounts?.total ?? 0),
      newCustomers: Number(custCounts?.new_in_range ?? 0),
      totalProducts: Number(prodCounts?.total_products ?? 0),
      outOfStock: Number(prodCounts?.out_of_stock ?? 0),
      lowStock: Number(prodCounts?.low_stock ?? 0),
      activeVisitors: Number(analyticsAgg?.active_visitors ?? 0),
      uniqueVisitors,
      pageViews: Number(analyticsAgg?.page_views ?? 0),
      conversionRate,
      abandonedCarts: Number(abandonedCarts?.cnt ?? 0),
    },
    revenueSeries: revenueSeries.results,
    paymentDistribution: paymentDist.results,
    bestsellers: bestsellers.results,
    recentOrders: recentOrders.results,
    recentEnquiries: recentEnquiries.results,
  });
});

// =============================================================================
// ORDERS MANAGEMENT
// =============================================================================
adminRoutes.get('/orders', requireAdmin('orders.view'), async (c) => {
  const status = c.req.query('status');
  const search = c.req.query('search');
  const where: string[] = ['1=1'];
  const binds: (string | number)[] = [];
  if (status && status !== 'all') {
    where.push('status = ?');
    binds.push(status);
  }
  if (search) {
    where.push('(order_number LIKE ? OR customer_name LIKE ? OR customer_email LIKE ? OR customer_phone LIKE ?)');
    const like = `%${search.trim()}%`;
    binds.push(like, like, like, like);
  }
  const orders = await c.env.DB.prepare(
    `SELECT * FROM orders WHERE ${where.join(' AND ')} ORDER BY placed_at DESC LIMIT 200`
  )
    .bind(...binds)
    .all();
  return c.json({ orders: orders.results });
});

adminRoutes.get('/orders/export.csv', requireAdmin('orders.view'), async (c) => {
  const rows = await c.env.DB.prepare('SELECT * FROM orders ORDER BY placed_at DESC LIMIT 1000').all<Record<string, unknown>>();
  const headers = ['Order Number', 'Date', 'Customer', 'Email', 'Phone', 'City', 'State', 'PIN', 'Status', 'Payment Method', 'Payment Status', 'Subtotal INR', 'Discount INR', 'Shipping INR', 'Total INR'];
  const lines = [headers.join(',')];
  for (const r of rows.results) {
    lines.push(
      [
        r.order_number, r.placed_at, r.customer_name, r.customer_email, r.customer_phone,
        r.city, r.state, r.pincode, r.status, r.payment_method, r.payment_status,
        (Number(r.subtotal_paise) / 100).toFixed(2),
        (Number(r.discount_paise) / 100).toFixed(2),
        (Number(r.shipping_paise) / 100).toFixed(2),
        (Number(r.total_paise) / 100).toFixed(2),
      ].map(sanitizeCsvCell).join(',')
    );
  }
  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="ekta-orders.csv"',
    },
  });
});

adminRoutes.get('/orders/:id', requireAdmin('orders.view'), async (c) => {
  const id = Number(c.req.param('id'));
  const order = await c.env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first();
  if (!order) return c.json({ error: 'Order not found' }, 404);
  const [items, history, payments, refunds] = await Promise.all([
    c.env.DB.prepare('SELECT * FROM order_items WHERE order_id = ?').bind(id).all(),
    c.env.DB.prepare('SELECT * FROM order_status_history WHERE order_id = ? ORDER BY created_at DESC').bind(id).all(),
    c.env.DB.prepare('SELECT * FROM payments WHERE order_id = ?').bind(id).all(),
    c.env.DB.prepare('SELECT * FROM refunds WHERE order_id = ?').bind(id).all(),
  ]);
  return c.json({ order: { ...order, items: items.results, history: history.results, payments: payments.results, refunds: refunds.results } });
});

adminRoutes.patch('/orders/:id', requireAdmin('orders.manage'), async (c) => {
  const id = Number(c.req.param('id'));
  const admin = c.get('admin')!;
  const body = z
    .object({
      status: z.enum([
        'order_placed', 'confirmed', 'processing', 'packed', 'shipped',
        'out_for_delivery', 'delivered', 'cancelled', 'return_requested',
        'returned', 'refunded',
      ]).optional(),
      payment_status: z.enum(['pending', 'authorized', 'paid', 'failed', 'refunded', 'partial_refund']).optional(),
      courier_name: z.string().max(100).optional(),
      tracking_number: z.string().max(100).optional(),
      tracking_url: z.string().max(300).optional(),
      internal_notes: z.string().max(1000).optional(),
      status_note: z.string().max(300).optional(),
      restore_inventory: z.boolean().optional(),
    })
    .safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid order update' }, 400);

  const existing = await c.env.DB.prepare('SELECT * FROM orders WHERE id = ?')
    .bind(id)
    .first<{ id: number; order_number: string; status: OrderStatus; payment_status: string; inventory_restored: number }>();
  if (!existing) return c.json({ error: 'Order not found' }, 404);

  const d = body.data;
  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare(
      `UPDATE orders
       SET status = COALESCE(?, status),
           payment_status = COALESCE(?, payment_status),
           courier_name = COALESCE(?, courier_name),
           tracking_number = COALESCE(?, tracking_number),
           tracking_url = COALESCE(?, tracking_url),
           internal_notes = COALESCE(?, internal_notes),
           updated_at = datetime('now')
       WHERE id = ?`
    ).bind(
      d.status ?? null,
      d.payment_status ?? null,
      d.courier_name ?? null,
      d.tracking_number ?? null,
      d.tracking_url ?? null,
      d.internal_notes ?? null,
      id
    ),
  ];

  if (d.status && d.status !== existing.status) {
    stmts.push(
      c.env.DB.prepare(
        `INSERT INTO order_status_history (order_id, from_status, to_status, note, changed_by_admin_id)
         VALUES (?, ?, ?, ?, ?)`
      ).bind(id, existing.status, d.status, d.status_note || `Updated to ${d.status}`, admin.id)
    );
  }

  // Automatic stock restoration on cancellation or return if requested / cancelled
  if ((d.status === 'cancelled' || d.restore_inventory) && !existing.inventory_restored) {
    const items = await c.env.DB.prepare('SELECT variant_id, quantity FROM order_items WHERE order_id = ?')
      .bind(id)
      .all<{ variant_id: number | null; quantity: number }>();
    stmts.push(c.env.DB.prepare('UPDATE orders SET inventory_restored = 1 WHERE id = ?').bind(id));
    for (const it of items.results) {
      if (it.variant_id) {
        stmts.push(
          c.env.DB.prepare("UPDATE inventory SET stock_qty = stock_qty + ?, updated_at = datetime('now') WHERE variant_id = ?").bind(it.quantity, it.variant_id),
          c.env.DB.prepare(
            `INSERT INTO inventory_movements (variant_id, change_qty, reason, reference_type, reference_id, note, created_by_admin_id)
             VALUES (?, ?, 'order_cancelled', 'order', ?, ?, ?)`
          ).bind(it.variant_id, it.quantity, existing.order_number, `Restored via admin (${d.status || 'manual'})`, admin.id)
        );
      }
    }
  }

  await c.env.DB.batch(stmts);
  await writeAuditLog(c.env.DB, {
    adminId: admin.id,
    adminEmail: admin.email,
    action: 'order.update',
    entityType: 'order',
    entityId: existing.order_number,
    summary: `Order ${existing.order_number} updated (${d.status || existing.status})`,
    details: d as unknown as Record<string, unknown>,
    ip: getClientIp(c),
  });

  return c.json({ ok: true });
});

adminRoutes.post('/orders/:id/refund', requireAdmin('orders.manage'), async (c) => {
  const id = Number(c.req.param('id'));
  const admin = c.get('admin')!;
  const body = z
    .object({ amount_paise: z.number().int().positive(), reason: z.string().trim().min(2).max(300) })
    .safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Provide a valid refund amount and reason.' }, 400);

  const order = await c.env.DB.prepare('SELECT id, order_number, total_paise FROM orders WHERE id = ?')
    .bind(id)
    .first<{ id: number; order_number: string; total_paise: number }>();
  if (!order) return c.json({ error: 'Order not found' }, 404);
  if (body.data.amount_paise > order.total_paise) {
    return c.json({ error: 'Refund cannot exceed order total.' }, 400);
  }

  const isFull = body.data.amount_paise >= order.total_paise;
  await c.env.DB.batch([
    c.env.DB.prepare(
      `INSERT INTO refunds (order_id, amount_paise, reason, status, created_by_admin_id) VALUES (?, ?, ?, 'processed', ?)`
    ).bind(id, body.data.amount_paise, body.data.reason, admin.id),
    c.env.DB.prepare(
      `UPDATE orders SET payment_status = ?, status = CASE WHEN ? THEN 'refunded' ELSE status END, updated_at = datetime('now') WHERE id = ?`
    ).bind(isFull ? 'refunded' : 'partial_refund', isFull ? 1 : 0, id),
    c.env.DB.prepare(
      `INSERT INTO order_status_history (order_id, to_status, note, changed_by_admin_id) VALUES (?, ?, ?, ?)`
    ).bind(id, isFull ? 'refunded' : 'return_requested', `Refund recorded: ₹${(body.data.amount_paise / 100).toFixed(2)} — ${body.data.reason}`, admin.id),
  ]);
  await writeAuditLog(c.env.DB, {
    adminId: admin.id,
    adminEmail: admin.email,
    action: 'order.refund',
    entityType: 'order',
    entityId: order.order_number,
    summary: `Recorded refund ₹${(body.data.amount_paise / 100).toFixed(2)} for ${order.order_number}`,
    ip: getClientIp(c),
  });
  return c.json({ ok: true });
});

// =============================================================================
// CATEGORIES CRUD
// =============================================================================
adminRoutes.get('/categories', requireAdmin('products.view'), async (c) => {
  return c.json({ categories: await getCategories(c.env.DB, true) });
});

adminRoutes.post('/categories', requireAdmin('products.manage'), async (c) => {
  const body = z
    .object({
      name: z.string().trim().min(2).max(80),
      slug: z.string().trim().optional(),
      product_line_id: z.number().int().nullable().optional(),
      description: z.string().max(400).optional(),
      image_url: z.string().max(400).optional(),
      display_order: z.number().int().default(0),
      is_visible: z.boolean().default(true),
      is_featured: z.boolean().default(false),
      seo_title: z.string().max(150).optional(),
      seo_description: z.string().max(300).optional(),
    })
    .safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid category data' }, 400);
  const d = body.data;
  const slug = slugify(d.slug || d.name);
  const res = await c.env.DB.prepare(
    `INSERT INTO categories (name, slug, product_line_id, description, image_url, display_order, is_visible, is_featured, seo_title, seo_description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(d.name, slug, d.product_line_id ?? null, d.description || null, d.image_url || '/images/cat-penne.jpg', d.display_order, d.is_visible ? 1 : 0, d.is_featured ? 1 : 0, d.seo_title || null, d.seo_description || null)
    .run();
  return c.json({ id: res.meta.last_row_id, slug }, 201);
});

adminRoutes.patch('/categories/:id', requireAdmin('products.manage'), async (c) => {
  const id = Number(c.req.param('id'));
  const body = z
    .object({
      name: z.string().trim().min(2).max(80).optional(),
      slug: z.string().trim().optional(),
      product_line_id: z.number().int().nullable().optional(),
      description: z.string().max(400).nullable().optional(),
      image_url: z.string().max(400).nullable().optional(),
      display_order: z.number().int().optional(),
      is_visible: z.boolean().optional(),
      is_featured: z.boolean().optional(),
    })
    .safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid update' }, 400);
  const d = body.data;
  await c.env.DB.prepare(
    `UPDATE categories SET
       name = COALESCE(?, name),
       slug = COALESCE(?, slug),
       product_line_id = CASE WHEN ? THEN ? ELSE product_line_id END,
       description = COALESCE(?, description),
       image_url = COALESCE(?, image_url),
       display_order = COALESCE(?, display_order),
       is_visible = COALESCE(?, is_visible),
       is_featured = COALESCE(?, is_featured),
       updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(
      d.name ?? null,
      d.slug ? slugify(d.slug) : null,
      d.product_line_id !== undefined ? 1 : 0,
      d.product_line_id ?? null,
      d.description ?? null,
      d.image_url ?? null,
      d.display_order ?? null,
      d.is_visible === undefined ? null : d.is_visible ? 1 : 0,
      d.is_featured === undefined ? null : d.is_featured ? 1 : 0,
      id
    )
    .run();
  return c.json({ ok: true });
});

adminRoutes.delete('/categories/:id', requireAdmin('products.manage'), async (c) => {
  await c.env.DB.prepare('DELETE FROM categories WHERE id = ?').bind(Number(c.req.param('id'))).run();
  return c.json({ ok: true });
});

// =============================================================================
// PRODUCTS CRUD, DUPLICATE, ARCHIVE, CSV
// =============================================================================
adminRoutes.get('/products', requireAdmin('products.view'), async (c) => {
  const products = await getProducts(c.env.DB, {
    search: c.req.query('search'),
    includeHidden: true,
    limit: 100,
  });
  return c.json({ products });
});

adminRoutes.get('/products/export.csv', requireAdmin('products.view'), async (c) => {
  const products = await getProducts(c.env.DB, { includeHidden: true, limit: 100 });
  const lines = ['Product Name,SKU,Slug,Category,Variant,Variant SKU,MRP INR,Sale INR,Stock,Visible'];
  for (const p of products) {
    for (const v of p.variants) {
      lines.push(
        [
          p.name, p.sku, p.slug, p.category_name || '', v.label, v.sku,
          (v.mrp_paise / 100).toFixed(2), (v.sale_price_paise / 100).toFixed(2),
          v.stock_qty, p.is_visible ? 'Yes' : 'No',
        ].map(sanitizeCsvCell).join(',')
      );
    }
  }
  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="ekta-products.csv"' },
  });
});

const productPayloadSchema = z.object({
  name: z.string().trim().min(2).max(160),
  sku: z.string().trim().min(2).max(60),
  slug: z.string().trim().nullable().optional(),
  product_line_id: z.number().int().nullable().optional(),
  category_id: z.number().int().nullable().optional(),
  short_description: z.string().max(400).nullable().optional(),
  description: z.string().max(4000).nullable().optional(),
  ingredients: z.string().max(1200).nullable().optional(),
  nutrition: z.record(z.string(), z.union([z.string(), z.number()])).nullable().optional(),
  allergen_info: z.string().max(500).nullable().optional(),
  cooking_instructions: z.string().max(1500).nullable().optional(),
  cooking_time_minutes: z.number().int().min(1).max(180).nullable().optional(),
  storage_instructions: z.string().max(500).nullable().optional(),
  shelf_life: z.string().max(160).nullable().optional(),
  food_labelling_info: z.string().max(500).nullable().optional(),
  veg_type: z.enum(['veg', 'non_veg', 'vegan']).default('veg'),
  tax_rate_bps: z.number().int().min(0).max(2800).default(500),
  badges: z.array(z.string()).default([]),
  is_visible: z.boolean().default(true),
  is_featured: z.boolean().default(false),
  is_bestseller: z.boolean().default(false),
  is_new_arrival: z.boolean().default(false),
  is_demo: z.boolean().default(false),
  seo_title: z.string().max(160).nullable().optional(),
  seo_description: z.string().max(320).nullable().optional(),
  variants: z.array(
    z.object({
      id: z.number().int().optional(),
      label: z.string().trim().min(1).max(60),
      sku: z.string().trim().min(2).max(60),
      weight_grams: z.number().int().min(0).default(500),
      mrp_paise: z.number().int().min(0),
      sale_price_paise: z.number().int().min(0),
      is_default: z.boolean().default(false),
      stock_qty: z.number().int().min(0).default(50),
      low_stock_threshold: z.number().int().min(0).default(15),
    })
  ).min(1),
  images: z.array(
    z.object({
      url: z.string().min(1).max(500),
      alt_text: z.string().max(200).nullable().optional(),
      image_type: z.enum(['primary', 'gallery', 'packaging', 'cooked']).default('gallery'),
    })
  ).default([]),
});

adminRoutes.post('/products', requireAdmin('products.manage'), async (c) => {
  const admin = c.get('admin')!;
  const parsed = productPayloadSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) return c.json({ error: parsed.error.issues[0]?.message || 'Invalid product payload' }, 400);
  const d = parsed.data;
  const slug = slugify(d.slug || d.name);

  const ins = await c.env.DB.prepare(
    `INSERT INTO products (
      name, sku, slug, product_line_id, category_id, short_description, description, ingredients, nutrition_json,
      allergen_info, cooking_instructions, cooking_time_minutes, storage_instructions, shelf_life,
      food_labelling_info, veg_type, tax_rate_bps, badges_json, is_visible, is_featured,
      is_bestseller, is_new_arrival, is_demo, seo_title, seo_description
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      d.name, d.sku, slug, d.product_line_id ?? null, d.category_id ?? null, d.short_description || null, d.description || null,
      d.ingredients || null, d.nutrition ? JSON.stringify(d.nutrition) : null, d.allergen_info || null,
      d.cooking_instructions || null, d.cooking_time_minutes ?? null, d.storage_instructions || null,
      d.shelf_life || null, d.food_labelling_info || null, d.veg_type, d.tax_rate_bps,
      JSON.stringify(d.badges), d.is_visible ? 1 : 0, d.is_featured ? 1 : 0, d.is_bestseller ? 1 : 0,
      d.is_new_arrival ? 1 : 0, d.is_demo ? 1 : 0, d.seo_title || null, d.seo_description || null
    )
    .run();
  const productId = Number(ins.meta.last_row_id);

  for (let i = 0; i < d.variants.length; i++) {
    const v = d.variants[i];
    const vRes = await c.env.DB.prepare(
      `INSERT INTO product_variants (product_id, label, sku, weight_grams, mrp_paise, sale_price_paise, is_default, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(productId, v.label, v.sku, v.weight_grams, v.mrp_paise, v.sale_price_paise, v.is_default || i === 0 ? 1 : 0, i + 1)
      .run();
    const vid = Number(vRes.meta.last_row_id);
    await c.env.DB.batch([
      c.env.DB.prepare('INSERT INTO inventory (variant_id, stock_qty, reserved_qty, low_stock_threshold) VALUES (?, ?, 0, ?)')
        .bind(vid, v.stock_qty, v.low_stock_threshold),
      c.env.DB.prepare(
        `INSERT INTO inventory_movements (variant_id, change_qty, reason, reference_type, note, created_by_admin_id)
         VALUES (?, ?, 'initial', 'admin', 'Initial product stock', ?)`
      ).bind(vid, v.stock_qty, admin.id),
    ]);
  }

  if (d.images.length > 0) {
    await c.env.DB.batch(
      d.images.map((img, i) =>
        c.env.DB.prepare(
          'INSERT INTO product_images (product_id, url, alt_text, image_type, display_order) VALUES (?, ?, ?, ?, ?)'
        ).bind(productId, img.url, img.alt_text || d.name, i === 0 ? 'primary' : img.image_type, i + 1)
      )
    );
  }

  await writeAuditLog(c.env.DB, {
    adminId: admin.id, adminEmail: admin.email, action: 'product.create',
    entityType: 'product', entityId: productId, summary: `Created product "${d.name}"`, ip: getClientIp(c),
  });
  return c.json({ id: productId, slug }, 201);
});

adminRoutes.put('/products/:id', requireAdmin('products.manage'), async (c) => {
  const productId = Number(c.req.param('id'));
  const admin = c.get('admin')!;
  const parsed = productPayloadSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) return c.json({ error: parsed.error.issues[0]?.message || 'Invalid product update' }, 400);
  const d = parsed.data;
  const slug = slugify(d.slug || d.name);

  await c.env.DB.prepare(
    `UPDATE products SET
      name=?, sku=?, slug=?, product_line_id=?, category_id=?, short_description=?, description=?, ingredients=?, nutrition_json=?,
      allergen_info=?, cooking_instructions=?, cooking_time_minutes=?, storage_instructions=?, shelf_life=?,
      food_labelling_info=?, veg_type=?, tax_rate_bps=?, badges_json=?, is_visible=?, is_featured=?,
      is_bestseller=?, is_new_arrival=?, is_demo=?, seo_title=?, seo_description=?, updated_at=datetime('now')
     WHERE id=?`
  )
    .bind(
      d.name, d.sku, slug, d.product_line_id ?? null, d.category_id ?? null, d.short_description || null, d.description || null,
      d.ingredients || null, d.nutrition ? JSON.stringify(d.nutrition) : null, d.allergen_info || null,
      d.cooking_instructions || null, d.cooking_time_minutes ?? null, d.storage_instructions || null,
      d.shelf_life || null, d.food_labelling_info || null, d.veg_type, d.tax_rate_bps,
      JSON.stringify(d.badges), d.is_visible ? 1 : 0, d.is_featured ? 1 : 0, d.is_bestseller ? 1 : 0,
      d.is_new_arrival ? 1 : 0, d.is_demo ? 1 : 0, d.seo_title || null, d.seo_description || null, productId
    )
    .run();

  // Upsert variants
  for (let i = 0; i < d.variants.length; i++) {
    const v = d.variants[i];
    if (v.id) {
      await c.env.DB.batch([
        c.env.DB.prepare(
          `UPDATE product_variants SET label=?, sku=?, weight_grams=?, mrp_paise=?, sale_price_paise=?, is_default=?, display_order=?, updated_at=datetime('now') WHERE id=? AND product_id=?`
        ).bind(v.label, v.sku, v.weight_grams, v.mrp_paise, v.sale_price_paise, v.is_default ? 1 : 0, i + 1, v.id, productId),
        c.env.DB.prepare(
          `UPDATE inventory SET stock_qty=?, low_stock_threshold=?, updated_at=datetime('now') WHERE variant_id=?`
        ).bind(v.stock_qty, v.low_stock_threshold, v.id),
      ]);
    } else {
      const vRes = await c.env.DB.prepare(
        `INSERT INTO product_variants (product_id, label, sku, weight_grams, mrp_paise, sale_price_paise, is_default, display_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(productId, v.label, v.sku, v.weight_grams, v.mrp_paise, v.sale_price_paise, v.is_default ? 1 : 0, i + 1)
        .run();
      await c.env.DB.prepare(
        'INSERT INTO inventory (variant_id, stock_qty, reserved_qty, low_stock_threshold) VALUES (?, ?, 0, ?)'
      ).bind(Number(vRes.meta.last_row_id), v.stock_qty, v.low_stock_threshold).run();
    }
  }

  // Replace images cleanly
  await c.env.DB.prepare('DELETE FROM product_images WHERE product_id = ?').bind(productId).run();
  if (d.images.length > 0) {
    await c.env.DB.batch(
      d.images.map((img, i) =>
        c.env.DB.prepare('INSERT INTO product_images (product_id, url, alt_text, image_type, display_order) VALUES (?, ?, ?, ?, ?)')
          .bind(productId, img.url, img.alt_text || d.name, i === 0 ? 'primary' : img.image_type, i + 1)
      )
    );
  }

  await writeAuditLog(c.env.DB, {
    adminId: admin.id, adminEmail: admin.email, action: 'product.update',
    entityType: 'product', entityId: productId, summary: `Updated product "${d.name}"`, ip: getClientIp(c),
  });
  return c.json({ ok: true });
});

adminRoutes.post('/products/:id/archive', requireAdmin('products.manage'), async (c) => {
  await c.env.DB.prepare("UPDATE products SET is_archived = 1, is_visible = 0, updated_at = datetime('now') WHERE id = ?")
    .bind(Number(c.req.param('id')))
    .run();
  return c.json({ ok: true });
});

adminRoutes.post('/products/:id/duplicate', requireAdmin('products.manage'), async (c) => {
  const id = Number(c.req.param('id'));
  const raw = await c.env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(id).first<Record<string, unknown>>();
  if (!raw) return c.json({ error: 'Product not found' }, 404);
  const [prod] = await hydrateProducts(c.env.DB, [raw]);
  const suffix = Math.floor(1000 + Math.random() * 9000);
  const ins = await c.env.DB.prepare(
    `INSERT INTO products (name, sku, slug, category_id, short_description, description, ingredients, nutrition_json, veg_type, tax_rate_bps, badges_json, is_visible, is_demo)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
  )
    .bind(`${prod.name} (Copy)`, `${prod.sku}-${suffix}`, `${prod.slug}-${suffix}`, prod.category_id, prod.short_description, prod.description, prod.ingredients, prod.nutrition ? JSON.stringify(prod.nutrition) : null, prod.veg_type, prod.tax_rate_bps, JSON.stringify(prod.badges), prod.is_demo)
    .run();
  const newId = Number(ins.meta.last_row_id);
  for (const v of prod.variants) {
    const vr = await c.env.DB.prepare(
      'INSERT INTO product_variants (product_id, label, sku, weight_grams, mrp_paise, sale_price_paise, is_default) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).bind(newId, v.label, `${v.sku}-${suffix}`, v.weight_grams, v.mrp_paise, v.sale_price_paise, v.is_default).run();
    await c.env.DB.prepare('INSERT INTO inventory (variant_id, stock_qty, reserved_qty, low_stock_threshold) VALUES (?, 0, 0, ?)').bind(Number(vr.meta.last_row_id), v.low_stock_threshold).run();
  }
  for (const img of prod.images) {
    await c.env.DB.prepare('INSERT INTO product_images (product_id, url, alt_text, image_type, display_order) VALUES (?, ?, ?, ?, ?)').bind(newId, img.url, img.alt_text, img.image_type, img.display_order).run();
  }
  return c.json({ id: newId }, 201);
});

// =============================================================================
// INVENTORY MANAGEMENT
// =============================================================================
adminRoutes.get('/inventory', requireAdmin('products.view'), async (c) => {
  const [items, movements] = await Promise.all([
    c.env.DB.prepare(
      `SELECT v.id as variant_id, v.label as variant_label, v.sku, v.sale_price_paise,
              p.id as product_id, p.name as product_name,
              COALESCE(i.stock_qty, 0) as stock_qty,
              COALESCE(i.reserved_qty, 0) as reserved_qty,
              MAX(0, COALESCE(i.stock_qty, 0) - COALESCE(i.reserved_qty, 0)) as available_qty,
              COALESCE(i.low_stock_threshold, 15) as low_stock_threshold,
              i.updated_at
       FROM product_variants v
       JOIN products p ON p.id = v.product_id
       LEFT JOIN inventory i ON i.variant_id = v.id
       WHERE p.is_archived = 0
       ORDER BY (COALESCE(i.stock_qty, 0) - COALESCE(i.reserved_qty, 0)) ASC, p.name ASC`
    ).all(),
    c.env.DB.prepare(
      `SELECT im.*, v.sku, v.label as variant_label, p.name as product_name, a.full_name as admin_name
       FROM inventory_movements im
       JOIN product_variants v ON v.id = im.variant_id
       JOIN products p ON p.id = v.product_id
       LEFT JOIN admin_users a ON a.id = im.created_by_admin_id
       ORDER BY im.created_at DESC LIMIT 80`
    ).all(),
  ]);
  return c.json({ items: items.results, movements: movements.results });
});

adminRoutes.post('/inventory/adjust', requireAdmin('inventory.manage'), async (c) => {
  const admin = c.get('admin')!;
  const body = z
    .object({
      variant_id: z.number().int().positive(),
      change_qty: z.number().int().refine((n) => n !== 0),
      reason: z.enum(['restock', 'adjustment', 'damage', 'return']),
      note: z.string().max(300).optional(),
      low_stock_threshold: z.number().int().min(0).optional(),
    })
    .safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid stock adjustment' }, 400);

  const d = body.data;
  const inv = await c.env.DB.prepare('SELECT stock_qty FROM inventory WHERE variant_id = ?').bind(d.variant_id).first<{ stock_qty: number }>();
  if (!inv) return c.json({ error: 'Inventory record not found' }, 404);
  const nextQty = Math.max(0, inv.stock_qty + d.change_qty);

  await c.env.DB.batch([
    c.env.DB.prepare(
      `UPDATE inventory SET stock_qty = ?, low_stock_threshold = COALESCE(?, low_stock_threshold), updated_at = datetime('now') WHERE variant_id = ?`
    ).bind(nextQty, d.low_stock_threshold ?? null, d.variant_id),
    c.env.DB.prepare(
      `INSERT INTO inventory_movements (variant_id, change_qty, reason, reference_type, note, created_by_admin_id)
       VALUES (?, ?, ?, 'admin', ?, ?)`
    ).bind(d.variant_id, nextQty - inv.stock_qty, d.reason, d.note || null, admin.id),
  ]);
  return c.json({ stock_qty: nextQty });
});

// =============================================================================
// CUSTOMERS
// =============================================================================
adminRoutes.get('/customers', requireAdmin('customers.view'), async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT u.id, u.email, u.phone, u.full_name, u.is_active, u.segment, u.created_at,
            COUNT(DISTINCT o.id) as order_count,
            COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total_paise ELSE 0 END), 0) as total_spent_paise
     FROM users u
     LEFT JOIN orders o ON o.user_id = u.id
     GROUP BY u.id
     ORDER BY u.created_at DESC LIMIT 200`
  ).all();
  return c.json({ customers: rows.results });
});

adminRoutes.get('/customers/export.csv', requireAdmin('customers.view'), async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT u.full_name, u.email, u.phone, u.segment, u.is_active, u.created_at,
            COUNT(DISTINCT o.id) as order_count,
            COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total_paise ELSE 0 END), 0) as total_spent_paise
     FROM users u LEFT JOIN orders o ON o.user_id = u.id GROUP BY u.id`
  ).all<Record<string, unknown>>();
  const lines = ['Name,Email,Phone,Segment,Active,Orders,Total Spent INR,Joined'];
  for (const r of rows.results) {
    lines.push([r.full_name, r.email, r.phone || '', r.segment, r.is_active ? 'Yes' : 'No', r.order_count, (Number(r.total_spent_paise) / 100).toFixed(2), r.created_at].map(sanitizeCsvCell).join(','));
  }
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="ekta-customers.csv"' } });
});

adminRoutes.patch('/customers/:id', requireAdmin('customers.manage'), async (c) => {
  const body = z.object({ is_active: z.boolean().optional(), segment: z.string().max(40).optional() }).safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid update' }, 400);
  await c.env.DB.prepare(
    "UPDATE users SET is_active = COALESCE(?, is_active), segment = COALESCE(?, segment), updated_at = datetime('now') WHERE id = ?"
  ).bind(body.data.is_active === undefined ? null : body.data.is_active ? 1 : 0, body.data.segment ?? null, Number(c.req.param('id'))).run();
  return c.json({ ok: true });
});

// =============================================================================
// MARKETING: COUPONS, PROMOTIONS, NEWSLETTER, ABANDONED CARTS
// =============================================================================
adminRoutes.get('/marketing', requireAdmin('marketing.manage'), async (c) => {
  const [coupons, promotions, subscribers, abandoned] = await Promise.all([
    c.env.DB.prepare('SELECT * FROM coupons ORDER BY id DESC').all(),
    c.env.DB.prepare('SELECT * FROM promotions ORDER BY display_order ASC, id DESC').all(),
    c.env.DB.prepare('SELECT * FROM newsletter_subscribers ORDER BY subscribed_at DESC LIMIT 300').all(),
    c.env.DB.prepare(
      `SELECT c.id, c.last_activity_at, u.email as customer_email, u.full_name as customer_name,
              COUNT(ci.id) as item_count,
              SUM(ci.quantity * v.sale_price_paise) as estimated_paise
       FROM carts c
       JOIN cart_items ci ON ci.cart_id = c.id AND ci.saved_for_later = 0
       JOIN product_variants v ON v.id = ci.variant_id
       LEFT JOIN users u ON u.id = c.user_id
       WHERE c.status = 'active' AND c.last_activity_at < datetime('now', '-30 minutes')
       GROUP BY c.id ORDER BY c.last_activity_at DESC LIMIT 50`
    ).all(),
  ]);
  return c.json({ coupons: coupons.results, promotions: promotions.results, subscribers: subscribers.results, abandonedCarts: abandoned.results });
});

adminRoutes.post('/coupons', requireAdmin('marketing.manage'), async (c) => {
  const body = z.object({
    code: z.string().trim().min(2).max(32),
    title: z.string().trim().min(2).max(100),
    description: z.string().max(300).optional(),
    discount_type: z.enum(['percentage', 'fixed', 'free_shipping']),
    discount_value: z.number().int().min(0),
    max_discount_paise: z.number().int().positive().nullable().optional(),
    min_order_paise: z.number().int().min(0).default(0),
    first_order_only: z.boolean().default(false),
    usage_limit: z.number().int().positive().nullable().optional(),
    ends_at: z.string().nullable().optional(),
    is_active: z.boolean().default(true),
    is_public: z.boolean().default(true),
  }).safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid coupon details' }, 400);
  const d = body.data;
  const res = await c.env.DB.prepare(
    `INSERT INTO coupons (code, title, description, discount_type, discount_value, max_discount_paise, min_order_paise, first_order_only, usage_limit, ends_at, is_active, is_public)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(d.code.toUpperCase(), d.title, d.description || null, d.discount_type, d.discount_value, d.max_discount_paise ?? null, d.min_order_paise, d.first_order_only ? 1 : 0, d.usage_limit ?? null, d.ends_at || null, d.is_active ? 1 : 0, d.is_public ? 1 : 0).run();
  return c.json({ id: res.meta.last_row_id }, 201);
});

adminRoutes.patch('/coupons/:id', requireAdmin('marketing.manage'), async (c) => {
  const body = z.object({ is_active: z.boolean() }).safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid update' }, 400);
  await c.env.DB.prepare('UPDATE coupons SET is_active = ? WHERE id = ?').bind(body.data.is_active ? 1 : 0, Number(c.req.param('id'))).run();
  return c.json({ ok: true });
});

adminRoutes.delete('/coupons/:id', requireAdmin('marketing.manage'), async (c) => {
  await c.env.DB.prepare('DELETE FROM coupons WHERE id = ?').bind(Number(c.req.param('id'))).run();
  return c.json({ ok: true });
});

adminRoutes.post('/promotions', requireAdmin('marketing.manage'), async (c) => {
  const body = z.object({
    title: z.string().trim().min(2).max(140),
    subtitle: z.string().max(300).optional(),
    promo_type: z.enum(['banner', 'flash_sale', 'combo', 'bogo', 'festival']),
    badge_text: z.string().max(40).optional(),
    image_url: z.string().max(400).optional(),
    cta_label: z.string().max(60).optional(),
    cta_url: z.string().max(300).optional(),
    coupon_code: z.string().max(40).optional(),
    discount_label: z.string().max(40).optional(),
    ends_at: z.string().nullable().optional(),
    is_active: z.boolean().default(true),
  }).safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid promotion data' }, 400);
  const d = body.data;
  const res = await c.env.DB.prepare(
    `INSERT INTO promotions (title, subtitle, promo_type, badge_text, image_url, cta_label, cta_url, coupon_code, discount_label, ends_at, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(d.title, d.subtitle || null, d.promo_type, d.badge_text || null, d.image_url || '/images/cat-combo.jpg', d.cta_label || 'Shop Now', d.cta_url || '/offers', d.coupon_code || null, d.discount_label || null, d.ends_at || null, d.is_active ? 1 : 0).run();
  return c.json({ id: res.meta.last_row_id }, 201);
});

adminRoutes.delete('/promotions/:id', requireAdmin('marketing.manage'), async (c) => {
  await c.env.DB.prepare('DELETE FROM promotions WHERE id = ?').bind(Number(c.req.param('id'))).run();
  return c.json({ ok: true });
});

// =============================================================================
// B2B ENQUIRIES, CONTACT ENQUIRIES & REVIEWS MODERATION
// =============================================================================
adminRoutes.get('/enquiries', requireAdmin('enquiries.manage'), async (c) => {
  const [b2b, contact] = await Promise.all([
    c.env.DB.prepare('SELECT * FROM distributor_enquiries ORDER BY created_at DESC LIMIT 200').all(),
    c.env.DB.prepare('SELECT * FROM contact_enquiries ORDER BY created_at DESC LIMIT 200').all(),
  ]);
  return c.json({ b2b: b2b.results, contact: contact.results });
});

adminRoutes.patch('/enquiries/b2b/:id', requireAdmin('enquiries.manage'), async (c) => {
  const body = z.object({
    status: z.enum(['new', 'contacted', 'in_discussion', 'quotation_sent', 'converted', 'closed']).optional(),
    admin_notes: z.string().max(1500).optional(),
  }).safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid update' }, 400);
  await c.env.DB.prepare(
    "UPDATE distributor_enquiries SET status = COALESCE(?, status), admin_notes = COALESCE(?, admin_notes), updated_at = datetime('now') WHERE id = ?"
  ).bind(body.data.status ?? null, body.data.admin_notes ?? null, Number(c.req.param('id'))).run();
  return c.json({ ok: true });
});

adminRoutes.patch('/enquiries/contact/:id', requireAdmin('enquiries.manage'), async (c) => {
  const body = z.object({
    status: z.enum(['new', 'in_progress', 'resolved', 'closed']).optional(),
    admin_notes: z.string().max(1500).optional(),
  }).safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid update' }, 400);
  await c.env.DB.prepare(
    "UPDATE contact_enquiries SET status = COALESCE(?, status), admin_notes = COALESCE(?, admin_notes), updated_at = datetime('now') WHERE id = ?"
  ).bind(body.data.status ?? null, body.data.admin_notes ?? null, Number(c.req.param('id'))).run();
  return c.json({ ok: true });
});

adminRoutes.get('/reviews', requireAdmin('products.view'), async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT r.*, p.name as product_name FROM reviews r JOIN products p ON p.id = r.product_id ORDER BY r.created_at DESC LIMIT 200`
  ).all();
  return c.json({ reviews: rows.results });
});

adminRoutes.patch('/reviews/:id', requireAdmin('products.manage'), async (c) => {
  const id = Number(c.req.param('id'));
  const body = z.object({ status: z.enum(['pending', 'approved', 'rejected']) }).safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid status' }, 400);
  const rev = await c.env.DB.prepare('SELECT product_id FROM reviews WHERE id = ?').bind(id).first<{ product_id: number }>();
  if (!rev) return c.json({ error: 'Review not found' }, 404);
  await c.env.DB.prepare('UPDATE reviews SET status = ? WHERE id = ?').bind(body.data.status, id).run();
  const agg = await c.env.DB.prepare(
    `SELECT COUNT(*) as cnt, COALESCE(AVG(rating), 0) as avg_rating FROM reviews WHERE product_id = ? AND status = 'approved'`
  ).bind(rev.product_id).first<{ cnt: number; avg_rating: number }>();
  await c.env.DB.prepare('UPDATE products SET rating_avg = ?, review_count = ? WHERE id = ?')
    .bind(Number((agg?.avg_rating ?? 0).toFixed(2)), agg?.cnt ?? 0, rev.product_id)
    .run();
  return c.json({ ok: true });
});

// =============================================================================
// REAL ANALYTICS DASHBOARD
// =============================================================================
adminRoutes.get('/analytics', requireAdmin('analytics.view'), async (c) => {
  const days = Math.min(Math.max(Number(c.req.query('days') || 30), 1), 365);
  const rangeStart = `-${days} days`;

  const [summary, funnel, topPages, topProducts, topSearches, devices, sources, dailyViews, categorySales, repeatCustomers] = await Promise.all([
    c.env.DB.prepare(
      `SELECT COUNT(DISTINCT visitor_id) as unique_visitors,
              SUM(CASE WHEN event_type = 'page_view' THEN 1 ELSE 0 END) as page_views,
              COUNT(DISTINCT CASE WHEN created_at >= datetime('now', '-15 minutes') THEN visitor_id END) as active_now
       FROM analytics_events WHERE created_at >= datetime('now', ?)`
    ).bind(rangeStart).first<{ unique_visitors: number; page_views: number; active_now: number }>(),
    c.env.DB.prepare(
      `SELECT event_type, COUNT(*) as cnt FROM analytics_events
       WHERE created_at >= datetime('now', ?) AND event_type IN ('product_view','add_to_cart','checkout_started','order_completed')
       GROUP BY event_type`
    ).bind(rangeStart).all<{ event_type: string; cnt: number }>(),
    c.env.DB.prepare(
      `SELECT path, COUNT(*) as views FROM analytics_events
       WHERE event_type = 'page_view' AND path IS NOT NULL AND created_at >= datetime('now', ?)
       GROUP BY path ORDER BY views DESC LIMIT 10`
    ).bind(rangeStart).all(),
    c.env.DB.prepare(
      `SELECT entity_name as name, COUNT(*) as views FROM analytics_events
       WHERE event_type = 'product_view' AND entity_name IS NOT NULL AND created_at >= datetime('now', ?)
       GROUP BY entity_name ORDER BY views DESC LIMIT 10`
    ).bind(rangeStart).all(),
    c.env.DB.prepare(
      `SELECT LOWER(search_query) as term, COUNT(*) as count FROM analytics_events
       WHERE event_type = 'search' AND search_query IS NOT NULL AND created_at >= datetime('now', ?)
       GROUP BY LOWER(search_query) ORDER BY count DESC LIMIT 10`
    ).bind(rangeStart).all(),
    c.env.DB.prepare(
      `SELECT COALESCE(device_type, 'desktop') as device, COUNT(*) as count FROM analytics_events
       WHERE created_at >= datetime('now', ?) GROUP BY COALESCE(device_type, 'desktop')`
    ).bind(rangeStart).all(),
    c.env.DB.prepare(
      `SELECT COALESCE(NULLIF(utm_source, ''), NULLIF(referrer, ''), 'Direct') as source, COUNT(*) as count
       FROM analytics_events WHERE event_type = 'page_view' AND created_at >= datetime('now', ?)
       GROUP BY source ORDER BY count DESC LIMIT 8`
    ).bind(rangeStart).all(),
    c.env.DB.prepare(
      `SELECT date(created_at) as day,
              COUNT(DISTINCT visitor_id) as visitors,
              SUM(CASE WHEN event_type = 'page_view' THEN 1 ELSE 0 END) as views
       FROM analytics_events WHERE created_at >= datetime('now', ?)
       GROUP BY date(created_at) ORDER BY day ASC`
    ).bind(rangeStart).all(),
    c.env.DB.prepare(
      `SELECT COALESCE(c.name, 'Uncategorized') as category, SUM(oi.line_total_paise) as revenue, SUM(oi.quantity) as qty
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       LEFT JOIN products p ON p.id = oi.product_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE o.status != 'cancelled' AND o.placed_at >= datetime('now', ?)
       GROUP BY COALESCE(c.name, 'Uncategorized') ORDER BY revenue DESC`
    ).bind(rangeStart).all(),
    c.env.DB.prepare(
      `SELECT COUNT(*) as repeat_count FROM (
         SELECT customer_email FROM orders WHERE status != 'cancelled' GROUP BY LOWER(customer_email) HAVING COUNT(*) > 1
       )`
    ).first<{ repeat_count: number }>(),
  ]);

  const funnelMap: Record<string, number> = {};
  for (const f of funnel.results) funnelMap[f.event_type] = Number(f.cnt);

  return c.json({
    days,
    summary: {
      uniqueVisitors: Number(summary?.unique_visitors ?? 0),
      pageViews: Number(summary?.page_views ?? 0),
      activeNow: Number(summary?.active_now ?? 0),
      repeatCustomers: Number(repeatCustomers?.repeat_count ?? 0),
    },
    funnel: funnelMap,
    topPages: topPages.results,
    topProducts: topProducts.results,
    topSearches: topSearches.results,
    devices: devices.results,
    sources: sources.results,
    dailyViews: dailyViews.results,
    categorySales: categorySales.results,
  });
});

// =============================================================================
// ADMIN USERS, ROLES & AUDIT LOGS
// =============================================================================
adminRoutes.get('/staff', requireAdmin('admins.manage'), async (c) => {
  const [admins, roles, logs] = await Promise.all([
    c.env.DB.prepare(
      `SELECT a.id, a.email, a.full_name, a.phone, a.is_active, a.last_login_at, a.created_at,
              r.slug as role_slug, r.name as role_name
       FROM admin_users a JOIN roles r ON r.id = a.role_id ORDER BY a.id ASC`
    ).all(),
    c.env.DB.prepare('SELECT id, slug, name, description FROM roles ORDER BY id ASC').all(),
    c.env.DB.prepare('SELECT * FROM admin_audit_logs ORDER BY created_at DESC LIMIT 100').all(),
  ]);
  return c.json({ admins: admins.results, roles: roles.results, logs: logs.results });
});

adminRoutes.post('/staff', requireAdmin('admins.manage'), async (c) => {
  const current = c.get('admin')!;
  const body = z.object({
    full_name: z.string().trim().min(2).max(100),
    email: z.string().trim().email(),
    password: z.string().min(10).max(128),
    role_id: z.number().int().positive(),
  }).safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Provide valid details and password (min 10 chars).' }, 400);
  const hash = await hashPassword(body.data.password);
  const res = await c.env.DB.prepare(
    'INSERT INTO admin_users (email, password_hash, full_name, role_id, is_active) VALUES (?, ?, ?, ?, 1)'
  ).bind(body.data.email.toLowerCase(), hash, body.data.full_name, body.data.role_id).run();
  await writeAuditLog(c.env.DB, {
    adminId: current.id, adminEmail: current.email, action: 'admin.create',
    entityType: 'admin_user', entityId: res.meta.last_row_id, summary: `Created staff account ${body.data.email}`, ip: getClientIp(c),
  });
  return c.json({ id: res.meta.last_row_id }, 201);
});

adminRoutes.patch('/staff/:id', requireAdmin('admins.manage'), async (c) => {
  const id = Number(c.req.param('id'));
  const current = c.get('admin')!;
  if (id === current.id) return c.json({ error: 'You cannot deactivate your own account.' }, 400);
  const body = z.object({ is_active: z.boolean().optional(), role_id: z.number().int().positive().optional() }).safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid update' }, 400);
  await c.env.DB.prepare(
    "UPDATE admin_users SET is_active = COALESCE(?, is_active), role_id = COALESCE(?, role_id), updated_at = datetime('now') WHERE id = ?"
  ).bind(body.data.is_active === undefined ? null : body.data.is_active ? 1 : 0, body.data.role_id ?? null, id).run();
  return c.json({ ok: true });
});
