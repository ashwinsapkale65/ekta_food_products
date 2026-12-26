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
  sha256Hex,
  verifyPassword,
} from '../lib/security';
import { getSiteSettings, hydrateProducts } from '../lib/db';
import { CART_COOKIE, CUSTOMER_SESSION_COOKIE, optionalCustomer, requireCustomer } from '../middleware/auth';
import { ORDER_STATUS_META } from '../../shared/constants';
import type { OrderStatus } from '../../shared/types';

export const authRoutes = new Hono<AppEnv>();

authRoutes.use('*', optionalCustomer);

async function createCustomerSession(c: Context<AppEnv>, userId: number) {
  const rawToken = generateSecureToken(32);
  const tokenHash = await sha256Hex(rawToken);
  const sessionId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString().replace('T', ' ').slice(0, 19);

  await c.env.DB.prepare(
    `INSERT INTO sessions (id, token_hash, scope, user_id, ip_address, user_agent, expires_at)
     VALUES (?, ?, 'customer', ?, ?, ?, ?)`
  )
    .bind(sessionId, tokenHash, userId, getClientIp(c), (c.req.header('User-Agent') || '').slice(0, 240), expiresAt)
    .run();

  setCookie(c, CUSTOMER_SESSION_COOKIE, rawToken, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: isSecureRequest(c),
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });

  // Merge guest cart into customer cart if present
  const guestCartId = getCookie(c, CART_COOKIE);
  if (guestCartId) {
    await c.env.DB.prepare(`UPDATE carts SET user_id = ? WHERE id = ? AND user_id IS NULL`).bind(userId, guestCartId).run();
  }
}

authRoutes.post('/register', async (c) => {
  const settings = await getSiteSettings(c.env);
  if (!settings.registrationEnabled) {
    return c.json({ error: 'New customer registration is temporarily disabled.' }, 403);
  }
  const ip = getClientIp(c);
  const rl = await checkRateLimit(c.env.CACHE, `reg:${ip}`, 10, 600);
  if (!rl.allowed) return c.json({ error: 'Too many registration attempts. Try again later.' }, 429);

  const body = z
    .object({
      full_name: z.string().trim().min(2).max(100),
      email: z.string().trim().email().max(150),
      phone: z.string().trim().min(8).max(20).optional(),
      password: z.string().min(8).max(128),
    })
    .safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Please provide valid name, email, and password (min 8 characters).' }, 400);

  const email = body.data.email.toLowerCase();
  const existing = await c.env.DB.prepare('SELECT id FROM users WHERE LOWER(email) = ?').bind(email).first();
  if (existing) return c.json({ error: 'An account with this email already exists.' }, 409);

  const passwordHash = await hashPassword(body.data.password);
  const res = await c.env.DB.prepare(
    'INSERT INTO users (email, phone, password_hash, full_name) VALUES (?, ?, ?, ?)'
  )
    .bind(email, body.data.phone || null, passwordHash, body.data.full_name)
    .run();

  const userId = Number(res.meta.last_row_id);
  await createCustomerSession(c, userId);

  const user = await c.env.DB.prepare(
    'SELECT id, email, phone, full_name, marketing_opt_in, whatsapp_opt_in, segment, created_at FROM users WHERE id = ?'
  )
    .bind(userId)
    .first();

  return c.json({ user }, 201);
});

authRoutes.post('/login', async (c) => {
  const ip = getClientIp(c);
  const rl = await checkRateLimit(c.env.CACHE, `login:${ip}`, 15, 600);
  if (!rl.allowed) return c.json({ error: 'Too many login attempts. Please wait a few minutes.' }, 429);

  const body = z
    .object({ email: z.string().trim().email(), password: z.string().min(1) })
    .safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid email or password.' }, 400);

  const row = await c.env.DB.prepare('SELECT * FROM users WHERE LOWER(email) = ?')
    .bind(body.data.email.toLowerCase())
    .first<Record<string, unknown>>();

  if (!row || Number(row.is_active) !== 1 || !(await verifyPassword(body.data.password, String(row.password_hash)))) {
    return c.json({ error: 'Invalid email or password.' }, 401);
  }

  await createCustomerSession(c, Number(row.id));
  return c.json({
    user: {
      id: row.id,
      email: row.email,
      phone: row.phone,
      full_name: row.full_name,
      marketing_opt_in: row.marketing_opt_in,
      whatsapp_opt_in: row.whatsapp_opt_in,
      segment: row.segment,
      created_at: row.created_at,
    },
  });
});

authRoutes.post('/logout', async (c) => {
  const token = getCookie(c, CUSTOMER_SESSION_COOKIE);
  if (token) {
    const hash = await sha256Hex(token);
    await c.env.DB.prepare("DELETE FROM sessions WHERE token_hash = ? AND scope = 'customer'").bind(hash).run();
  }
  deleteCookie(c, CUSTOMER_SESSION_COOKIE, { path: '/' });
  return c.json({ ok: true });
});

authRoutes.get('/me', (c) => {
  return c.json({ user: c.get('customer') });
});

// Password reset request (creates token; sends email if provider configured, otherwise safe generic response)
authRoutes.post('/password-reset/request', async (c) => {
  const ip = getClientIp(c);
  const rl = await checkRateLimit(c.env.CACHE, `pwreset:${ip}`, 5, 600);
  if (!rl.allowed) return c.json({ error: 'Too many requests.' }, 429);

  const body = z.object({ email: z.string().trim().email() }).safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Enter a valid email address.' }, 400);

  const user = await c.env.DB.prepare('SELECT id, email, full_name FROM users WHERE LOWER(email) = ?')
    .bind(body.data.email.toLowerCase())
    .first<{ id: number; email: string; full_name: string }>();

  if (user) {
    const raw = generateSecureToken(24);
    const tokenHash = await sha256Hex(raw);
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60).toISOString().replace('T', ' ').slice(0, 19);
    await c.env.DB.prepare('INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)')
      .bind(user.id, tokenHash, expiresAt)
      .run();

    if (c.env.RESEND_API_KEY) {
      const resetUrl = `${c.env.SITE_URL}/reset-password?token=${raw}`;
      c.executionCtx.waitUntil(
        fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${c.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from: c.env.EMAIL_FROM || 'orders@ektafoodproducts.com',
            to: user.email,
            subject: 'Reset your Ekta Food Products password',
            html: `<p>Hi ${user.full_name},</p><p>Click <a href="${resetUrl}">here</a> to reset your password. This link expires in 1 hour.</p>`,
          }),
        }).catch(() => undefined)
      );
    }
  }

  return c.json({
    message: c.env.RESEND_API_KEY
      ? 'If an account matches that email, a password reset link has been sent.'
      : 'Password reset email service is not configured yet. Please contact support for assistance.',
  });
});

authRoutes.post('/password-reset/confirm', async (c) => {
  const body = z
    .object({ token: z.string().min(16), password: z.string().min(8).max(128) })
    .safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid reset token or password too short.' }, 400);

  const hash = await sha256Hex(body.data.token);
  const rec = await c.env.DB.prepare(
    `SELECT id, user_id FROM password_reset_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > datetime('now')`
  )
    .bind(hash)
    .first<{ id: number; user_id: number }>();

  if (!rec) return c.json({ error: 'Reset token is invalid or expired.' }, 400);
  const pwHash = await hashPassword(body.data.password);
  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE users SET password_hash = ?, updated_at = datetime(\'now\') WHERE id = ?').bind(pwHash, rec.user_id),
    c.env.DB.prepare('UPDATE password_reset_tokens SET used_at = datetime(\'now\') WHERE id = ?').bind(rec.id),
    c.env.DB.prepare("DELETE FROM sessions WHERE user_id = ? AND scope = 'customer'").bind(rec.user_id),
  ]);
  return c.json({ message: 'Password updated successfully. You can now sign in.' });
});

// Profile update
authRoutes.patch('/profile', requireCustomer, async (c) => {
  const customer = c.get('customer')!;
  const body = z
    .object({
      full_name: z.string().trim().min(2).max(100),
      phone: z.string().trim().max(20).optional(),
      marketing_opt_in: z.boolean().optional(),
      whatsapp_opt_in: z.boolean().optional(),
    })
    .safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid profile details' }, 400);

  await c.env.DB.prepare(
    `UPDATE users SET full_name = ?, phone = ?, marketing_opt_in = ?, whatsapp_opt_in = ?, updated_at = datetime('now') WHERE id = ?`
  )
    .bind(
      body.data.full_name,
      body.data.phone || null,
      body.data.marketing_opt_in === false ? 0 : 1,
      body.data.whatsapp_opt_in === false ? 0 : 1,
      customer.id
    )
    .run();
  const updated = await c.env.DB.prepare(
    'SELECT id, email, phone, full_name, marketing_opt_in, whatsapp_opt_in, segment, created_at FROM users WHERE id = ?'
  )
    .bind(customer.id)
    .first();
  return c.json({ user: updated });
});

// Saved addresses
authRoutes.get('/addresses', requireCustomer, async (c) => {
  const res = await c.env.DB.prepare(
    'SELECT * FROM customer_addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC'
  )
    .bind(c.get('customer')!.id)
    .all();
  return c.json({ addresses: res.results });
});

authRoutes.post('/addresses', requireCustomer, async (c) => {
  const customer = c.get('customer')!;
  const body = z
    .object({
      label: z.string().trim().min(1).max(30).default('Home'),
      recipient_name: z.string().trim().min(2).max(100),
      phone: z.string().trim().min(8).max(20),
      address_line1: z.string().trim().min(4).max(200),
      address_line2: z.string().trim().max(200).optional(),
      landmark: z.string().trim().max(120).optional(),
      city: z.string().trim().min(2).max(80),
      state: z.string().trim().min(2).max(80),
      pincode: z.string().trim().regex(/^\d{6}$/),
      is_default: z.boolean().optional(),
    })
    .safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Please fill in all address fields with a valid 6-digit PIN code.' }, 400);

  if (body.data.is_default) {
    await c.env.DB.prepare('UPDATE customer_addresses SET is_default = 0 WHERE user_id = ?').bind(customer.id).run();
  }
  const res = await c.env.DB.prepare(
    `INSERT INTO customer_addresses (user_id, label, recipient_name, phone, address_line1, address_line2, landmark, city, state, pincode, is_default)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      customer.id,
      body.data.label,
      body.data.recipient_name,
      body.data.phone,
      body.data.address_line1,
      body.data.address_line2 || null,
      body.data.landmark || null,
      body.data.city,
      body.data.state,
      body.data.pincode,
      body.data.is_default ? 1 : 0
    )
    .run();
  return c.json({ id: res.meta.last_row_id }, 201);
});

authRoutes.delete('/addresses/:id', requireCustomer, async (c) => {
  await c.env.DB.prepare('DELETE FROM customer_addresses WHERE id = ? AND user_id = ?')
    .bind(Number(c.req.param('id')), c.get('customer')!.id)
    .run();
  return c.json({ ok: true });
});

// Wishlist
authRoutes.get('/wishlist', requireCustomer, async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT p.*, c.name as category_name, c.slug as category_slug
     FROM wishlists w
     JOIN products p ON p.id = w.product_id
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE w.user_id = ? AND p.is_visible = 1 AND p.is_archived = 0
     ORDER BY w.created_at DESC`
  )
    .bind(c.get('customer')!.id)
    .all<Record<string, unknown>>();
  return c.json({ products: await hydrateProducts(c.env.DB, rows.results) });
});

authRoutes.post('/wishlist/:productId', requireCustomer, async (c) => {
  const customer = c.get('customer')!;
  const productId = Number(c.req.param('productId'));
  const existing = await c.env.DB.prepare('SELECT id FROM wishlists WHERE user_id = ? AND product_id = ?')
    .bind(customer.id, productId)
    .first();
  if (existing) {
    await c.env.DB.prepare('DELETE FROM wishlists WHERE user_id = ? AND product_id = ?').bind(customer.id, productId).run();
    return c.json({ wishlisted: false });
  }
  await c.env.DB.prepare('INSERT OR IGNORE INTO wishlists (user_id, product_id) VALUES (?, ?)').bind(customer.id, productId).run();
  return c.json({ wishlisted: true });
});

// Customer orders & eligible cancellation
authRoutes.get('/orders', requireCustomer, async (c) => {
  const customer = c.get('customer')!;
  const ordersRes = await c.env.DB.prepare(
    `SELECT * FROM orders WHERE user_id = ? ORDER BY placed_at DESC LIMIT 50`
  )
    .bind(customer.id)
    .all<Record<string, unknown>>();

  const orderIds = ordersRes.results.map((o) => Number(o.id));
  const itemsByOrder = new Map<number, unknown[]>();
  if (orderIds.length > 0) {
    const itemsRes = await c.env.DB.prepare(
      `SELECT * FROM order_items WHERE order_id IN (${orderIds.map(() => '?').join(',')})`
    )
      .bind(...orderIds)
      .all<Record<string, unknown>>();
    for (const it of itemsRes.results) {
      const oid = Number(it.order_id);
      const list = itemsByOrder.get(oid) || [];
      list.push(it);
      itemsByOrder.set(oid, list);
    }
  }

  return c.json({
    orders: ordersRes.results.map((o) => ({ ...o, items: itemsByOrder.get(Number(o.id)) || [] })),
  });
});

authRoutes.get('/orders/:orderNumber', requireCustomer, async (c) => {
  const customer = c.get('customer')!;
  const order = await c.env.DB.prepare('SELECT * FROM orders WHERE order_number = ? AND user_id = ?')
    .bind(c.req.param('orderNumber'), customer.id)
    .first<Record<string, unknown>>();
  if (!order) return c.json({ error: 'Order not found' }, 404);

  const [items, history] = await Promise.all([
    c.env.DB.prepare('SELECT * FROM order_items WHERE order_id = ?').bind(order.id).all(),
    c.env.DB.prepare('SELECT id, from_status, to_status, note, created_at FROM order_status_history WHERE order_id = ? ORDER BY created_at ASC').bind(order.id).all(),
  ]);
  return c.json({ order: { ...order, items: items.results, history: history.results } });
});

authRoutes.post('/orders/:orderNumber/cancel', requireCustomer, async (c) => {
  const customer = c.get('customer')!;
  const body = z.object({ reason: z.string().trim().max(300).optional() }).safeParse(await c.req.json().catch(() => ({})));
  const order = await c.env.DB.prepare('SELECT * FROM orders WHERE order_number = ? AND user_id = ?')
    .bind(c.req.param('orderNumber'), customer.id)
    .first<{ id: number; status: OrderStatus; inventory_restored: number }>();
  if (!order) return c.json({ error: 'Order not found' }, 404);

  const meta = ORDER_STATUS_META[order.status];
  if (!meta?.cancellableByCustomer) {
    return c.json({ error: 'This order can no longer be cancelled directly. Please contact support.' }, 400);
  }

  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare(
      `UPDATE orders SET status = 'cancelled', cancelled_reason = ?, inventory_restored = 1, updated_at = datetime('now') WHERE id = ?`
    ).bind(body.success ? body.data.reason || 'Cancelled by customer' : 'Cancelled by customer', order.id),
    c.env.DB.prepare(
      `INSERT INTO order_status_history (order_id, from_status, to_status, note, changed_by_user_id) VALUES (?, ?, 'cancelled', ?, ?)`
    ).bind(order.id, order.status, body.success ? body.data.reason || 'Cancelled by customer' : 'Cancelled by customer', customer.id),
  ];

  if (!order.inventory_restored) {
    const items = await c.env.DB.prepare('SELECT variant_id, quantity FROM order_items WHERE order_id = ?').bind(order.id).all<{ variant_id: number | null; quantity: number }>();
    for (const it of items.results) {
      if (it.variant_id) {
        stmts.push(
          c.env.DB.prepare('UPDATE inventory SET stock_qty = stock_qty + ?, updated_at = datetime(\'now\') WHERE variant_id = ?').bind(it.quantity, it.variant_id),
          c.env.DB.prepare(
            `INSERT INTO inventory_movements (variant_id, change_qty, reason, reference_type, reference_id, note)
             VALUES (?, ?, 'order_cancelled', 'order', ?, 'Restored on customer cancellation')`
          ).bind(it.variant_id, it.quantity, String(order.id))
        );
      }
    }
  }

  await c.env.DB.batch(stmts);
  return c.json({ ok: true, message: 'Your order has been cancelled.' });
});
