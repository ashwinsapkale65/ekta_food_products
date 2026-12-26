import { Hono, type Context } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import { z } from 'zod';
import type { AppEnv } from '../types';
import { computeCartSummary, validateCoupon } from '../lib/db';
import { generateSecureToken, isSecureRequest } from '../lib/security';
import { CART_COOKIE, optionalCustomer } from '../middleware/auth';

export const cartRoutes = new Hono<AppEnv>();

cartRoutes.use('*', optionalCustomer);

async function ensureCart(c: Context<AppEnv>): Promise<string> {
  const customer = c.get('customer');
  let cartId = getCookie(c, CART_COOKIE) || '';

  if (cartId) {
    const existing = await c.env.DB.prepare('SELECT id, user_id, status FROM carts WHERE id = ?')
      .bind(cartId)
      .first<{ id: string; user_id: number | null; status: string }>();
    if (existing && existing.status === 'active') {
      if (customer && !existing.user_id) {
        await c.env.DB.prepare('UPDATE carts SET user_id = ?, updated_at = datetime(\'now\') WHERE id = ?')
          .bind(customer.id, cartId)
          .run();
      }
      return cartId;
    }
  }

  if (customer) {
    const userCart = await c.env.DB.prepare(
      `SELECT id FROM carts WHERE user_id = ? AND status = 'active' ORDER BY updated_at DESC LIMIT 1`
    )
      .bind(customer.id)
      .first<{ id: string }>();
    if (userCart) {
      setCookie(c, CART_COOKIE, userCart.id, {
        httpOnly: true,
        sameSite: 'Lax',
        secure: isSecureRequest(c),
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      });
      return userCart.id;
    }
  }

  cartId = `cart_${generateSecureToken(16)}`;
  await c.env.DB.prepare('INSERT INTO carts (id, user_id, status) VALUES (?, ?, \'active\')')
    .bind(cartId, customer?.id ?? null)
    .run();

  setCookie(c, CART_COOKIE, cartId, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: isSecureRequest(c),
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
  return cartId;
}

cartRoutes.get('/', async (c) => {
  const cartId = await ensureCart(c);
  const summary = await computeCartSummary(c.env, cartId, c.get('customer')?.id);
  return c.json({ cart: summary });
});

cartRoutes.post('/items', async (c) => {
  const body = z
    .object({
      variant_id: z.number().int().positive(),
      quantity: z.number().int().min(1).max(50).default(1),
    })
    .safeParse(await c.req.json().catch(() => ({})));

  if (!body.success) return c.json({ error: 'Invalid cart item payload' }, 400);

  const variant = await c.env.DB.prepare(
    `SELECT v.id, v.product_id, v.is_active, p.is_visible, p.is_archived,
            COALESCE(i.stock_qty, 0) - COALESCE(i.reserved_qty, 0) as available_qty
     FROM product_variants v
     JOIN products p ON p.id = v.product_id
     LEFT JOIN inventory i ON i.variant_id = v.id
     WHERE v.id = ?`
  )
    .bind(body.data.variant_id)
    .first<{ id: number; product_id: number; is_active: number; is_visible: number; is_archived: number; available_qty: number }>();

  if (!variant || !variant.is_active || !variant.is_visible || variant.is_archived) {
    return c.json({ error: 'This product variant is no longer available.' }, 404);
  }
  if (variant.available_qty < 1) {
    return c.json({ error: 'This item is currently out of stock.' }, 409);
  }

  const cartId = await ensureCart(c);
  const existing = await c.env.DB.prepare(
    `SELECT id, quantity FROM cart_items WHERE cart_id = ? AND variant_id = ? AND saved_for_later = 0`
  )
    .bind(cartId, variant.id)
    .first<{ id: number; quantity: number }>();

  const nextQty = Math.min(variant.available_qty, (existing?.quantity ?? 0) + body.data.quantity, 50);

  if (existing) {
    await c.env.DB.prepare('UPDATE cart_items SET quantity = ?, updated_at = datetime(\'now\') WHERE id = ?')
      .bind(nextQty, existing.id)
      .run();
  } else {
    await c.env.DB.prepare(
      'INSERT INTO cart_items (cart_id, product_id, variant_id, quantity, saved_for_later) VALUES (?, ?, ?, ?, 0)'
    )
      .bind(cartId, variant.product_id, variant.id, nextQty)
      .run();
  }
  await c.env.DB.prepare('UPDATE carts SET last_activity_at = datetime(\'now\'), updated_at = datetime(\'now\') WHERE id = ?')
    .bind(cartId)
    .run();

  const summary = await computeCartSummary(c.env, cartId, c.get('customer')?.id);
  return c.json({ cart: summary });
});

cartRoutes.post('/items/bulk', async (c) => {
  const body = z
    .object({
      items: z.array(z.object({ variant_id: z.number().int().positive(), quantity: z.number().int().min(1).max(20).default(1) })).min(1).max(20),
    })
    .safeParse(await c.req.json().catch(() => ({})));

  if (!body.success) return c.json({ error: 'Invalid items list' }, 400);
  const cartId = await ensureCart(c);

  for (const item of body.data.items) {
    const variant = await c.env.DB.prepare(
      `SELECT v.id, v.product_id, COALESCE(i.stock_qty, 0) - COALESCE(i.reserved_qty, 0) as available_qty
       FROM product_variants v JOIN products p ON p.id = v.product_id
       LEFT JOIN inventory i ON i.variant_id = v.id
       WHERE v.id = ? AND v.is_active = 1 AND p.is_visible = 1 AND p.is_archived = 0`
    )
      .bind(item.variant_id)
      .first<{ id: number; product_id: number; available_qty: number }>();

    if (!variant || variant.available_qty < 1) continue;
    const existing = await c.env.DB.prepare(
      `SELECT id, quantity FROM cart_items WHERE cart_id = ? AND variant_id = ? AND saved_for_later = 0`
    )
      .bind(cartId, variant.id)
      .first<{ id: number; quantity: number }>();
    const nextQty = Math.min(variant.available_qty, (existing?.quantity ?? 0) + item.quantity, 50);
    if (existing) {
      await c.env.DB.prepare('UPDATE cart_items SET quantity = ?, updated_at = datetime(\'now\') WHERE id = ?')
        .bind(nextQty, existing.id)
        .run();
    } else {
      await c.env.DB.prepare(
        'INSERT INTO cart_items (cart_id, product_id, variant_id, quantity, saved_for_later) VALUES (?, ?, ?, ?, 0)'
      )
        .bind(cartId, variant.product_id, variant.id, nextQty)
        .run();
    }
  }
  await c.env.DB.prepare('UPDATE carts SET last_activity_at = datetime(\'now\'), updated_at = datetime(\'now\') WHERE id = ?')
    .bind(cartId)
    .run();

  const summary = await computeCartSummary(c.env, cartId, c.get('customer')?.id);
  return c.json({ cart: summary });
});

cartRoutes.patch('/items/:id', async (c) => {
  const itemId = Number(c.req.param('id'));
  const body = z
    .object({
      quantity: z.number().int().min(1).max(50).optional(),
      saved_for_later: z.boolean().optional(),
    })
    .safeParse(await c.req.json().catch(() => ({})));
  if (!body.success || !Number.isFinite(itemId)) return c.json({ error: 'Invalid update' }, 400);

  const cartId = await ensureCart(c);
  const existing = await c.env.DB.prepare(
    `SELECT ci.id, ci.variant_id, ci.quantity, ci.saved_for_later,
            COALESCE(i.stock_qty, 0) - COALESCE(i.reserved_qty, 0) as available_qty
     FROM cart_items ci
     LEFT JOIN inventory i ON i.variant_id = ci.variant_id
     WHERE ci.id = ? AND ci.cart_id = ?`
  )
    .bind(itemId, cartId)
    .first<{ id: number; variant_id: number; quantity: number; saved_for_later: number; available_qty: number }>();

  if (!existing) return c.json({ error: 'Cart item not found' }, 404);

  if (body.data.saved_for_later !== undefined) {
    const targetSaved = body.data.saved_for_later ? 1 : 0;
    const conflict = await c.env.DB.prepare(
      'SELECT id, quantity FROM cart_items WHERE cart_id = ? AND variant_id = ? AND saved_for_later = ? AND id != ?'
    )
      .bind(cartId, existing.variant_id, targetSaved, itemId)
      .first<{ id: number; quantity: number }>();

    if (conflict) {
      await c.env.DB.batch([
        c.env.DB.prepare('UPDATE cart_items SET quantity = MIN(50, ? + quantity) WHERE id = ?').bind(existing.quantity, conflict.id),
        c.env.DB.prepare('DELETE FROM cart_items WHERE id = ?').bind(itemId),
      ]);
    } else {
      await c.env.DB.prepare('UPDATE cart_items SET saved_for_later = ?, updated_at = datetime(\'now\') WHERE id = ?')
        .bind(targetSaved, itemId)
        .run();
    }
  } else if (body.data.quantity !== undefined) {
    if (body.data.quantity > existing.available_qty) {
      return c.json({ error: `Only ${Math.max(0, existing.available_qty)} units currently available.` }, 409);
    }
    await c.env.DB.prepare('UPDATE cart_items SET quantity = ?, updated_at = datetime(\'now\') WHERE id = ?')
      .bind(body.data.quantity, itemId)
      .run();
  }

  await c.env.DB.prepare('UPDATE carts SET last_activity_at = datetime(\'now\'), updated_at = datetime(\'now\') WHERE id = ?')
    .bind(cartId)
    .run();

  const summary = await computeCartSummary(c.env, cartId, c.get('customer')?.id);
  return c.json({ cart: summary });
});

cartRoutes.delete('/items/:id', async (c) => {
  const itemId = Number(c.req.param('id'));
  const cartId = await ensureCart(c);
  await c.env.DB.prepare('DELETE FROM cart_items WHERE id = ? AND cart_id = ?').bind(itemId, cartId).run();
  await c.env.DB.prepare('UPDATE carts SET last_activity_at = datetime(\'now\'), updated_at = datetime(\'now\') WHERE id = ?')
    .bind(cartId)
    .run();
  const summary = await computeCartSummary(c.env, cartId, c.get('customer')?.id);
  return c.json({ cart: summary });
});

cartRoutes.post('/coupon', async (c) => {
  const body = z.object({ code: z.string().trim().max(40) }).safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid coupon code' }, 400);

  const cartId = await ensureCart(c);
  const code = body.data.code.toUpperCase();
  if (!code) {
    await c.env.DB.prepare('UPDATE carts SET coupon_code = NULL, updated_at = datetime(\'now\') WHERE id = ?').bind(cartId).run();
    return c.json({ cart: await computeCartSummary(c.env, cartId, c.get('customer')?.id) });
  }

  const current = await computeCartSummary(c.env, cartId, c.get('customer')?.id);
  const productRows = await c.env.DB.prepare('SELECT id, category_id FROM products WHERE id IN (' + (current.items.map(() => '?').join(',') || '0') + ')')
    .bind(...(current.items.length ? current.items.map((i) => i.product_id) : [0]))
    .all<{ id: number; category_id: number | null }>();
  const catMap = new Map(productRows.results.map((r) => [r.id, r.category_id]));

  const validation = await validateCoupon(
    c.env.DB,
    code,
    current.subtotal_paise,
    current.items.map((i) => ({
      product_id: i.product_id,
      category_id: catMap.get(i.product_id) ?? null,
      line_total_paise: i.line_total_paise,
    })),
    c.get('customer')?.id
  );

  if (!validation.valid) {
    return c.json({ error: validation.error || 'Coupon could not be applied.', cart: current }, 400);
  }

  await c.env.DB.prepare('UPDATE carts SET coupon_code = ?, updated_at = datetime(\'now\') WHERE id = ?')
    .bind(code, cartId)
    .run();
  const updated = await computeCartSummary(c.env, cartId, c.get('customer')?.id);
  return c.json({ message: validation.message, cart: updated });
});

cartRoutes.delete('/coupon', async (c) => {
  const cartId = await ensureCart(c);
  await c.env.DB.prepare('UPDATE carts SET coupon_code = NULL, updated_at = datetime(\'now\') WHERE id = ?').bind(cartId).run();
  return c.json({ cart: await computeCartSummary(c.env, cartId, c.get('customer')?.id) });
});
