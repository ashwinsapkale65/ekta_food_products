import { Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import { z } from 'zod';
import type { AppEnv } from '../types';
import { computeCartSummary, getSiteSettings } from '../lib/db';
import { dispatchOwnerAlert, formatOrderAlertMessage } from '../lib/notifications';
import {
  checkRateLimit,
  generateOrderNumber,
  getClientIp,
  hmacSha256Hex,
  logJson,
  timingSafeStringEqual,
} from '../lib/security';
import { CART_COOKIE, optionalCustomer } from '../middleware/auth';
import { ORDER_STATUS_META } from '../../shared/constants';
import type { OrderStatus } from '../../shared/types';

export const checkoutRoutes = new Hono<AppEnv>();

const checkoutSchema = z.object({
  idempotency_key: z.string().min(8).max(80).optional(),
  customer_name: z.string().trim().min(2).max(120),
  customer_email: z.string().trim().email().max(150),
  customer_phone: z.string().trim().regex(/^[+\d\s-]{8,18}$/, 'Enter a valid mobile number'),
  shipping_address_line1: z.string().trim().min(4).max(200),
  shipping_address_line2: z.string().trim().max(200).optional(),
  landmark: z.string().trim().max(120).optional(),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code'),
  delivery_instructions: z.string().trim().max(300).optional(),
  order_notes: z.string().trim().max(300).optional(),
  payment_method: z.enum(['cod', 'razorpay', 'upi']),
  save_address: z.boolean().optional(),
});

// Place order (COD executes immediately; Razorpay/UPI creates server-verified Razorpay order)
checkoutRoutes.post('/place-order', optionalCustomer, async (c) => {
  const ip = getClientIp(c);
  const rl = await checkRateLimit(c.env.CACHE, `checkout:${ip}`, 15, 300);
  if (!rl.allowed) return c.json({ error: 'Too many checkout attempts. Please wait a moment.' }, 429);

  const settings = await getSiteSettings(c.env);
  const customer = c.get('customer');
  if (!settings.guestCheckoutEnabled && !customer) {
    return c.json({ error: 'Please sign in to place your order.' }, 401);
  }

  const parsed = checkoutSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'Please check your delivery details.' }, 400);
  }
  const input = parsed.data;

  // Idempotency check to prevent duplicate orders on retries/double-clicks
  if (input.idempotency_key) {
    const existingOrder = await c.env.DB.prepare(
      'SELECT order_number, status, payment_status, total_paise, payment_method FROM orders WHERE idempotency_key = ?'
    )
      .bind(input.idempotency_key)
      .first();
    if (existingOrder) {
      return c.json({ order: existingOrder, deduplicated: true });
    }
  }

  // Validate payment method availability server-side
  const razorpayReady = Boolean(c.env.RAZORPAY_KEY_ID && c.env.RAZORPAY_KEY_SECRET);
  if (input.payment_method === 'cod' && !settings.codEnabled) {
    return c.json({ error: 'Cash on Delivery is currently disabled.' }, 400);
  }
  if ((input.payment_method === 'razorpay' || input.payment_method === 'upi') && !razorpayReady) {
    return c.json({ error: 'Online payments are not yet configured. Please choose Cash on Delivery.' }, 400);
  }

  // Load authoritative cart from D1
  const cartId = getCookie(c, CART_COOKIE);
  if (!cartId) return c.json({ error: 'Your cart is empty.' }, 400);

  const cart = await computeCartSummary(c.env, cartId, customer?.id);
  if (cart.items.length === 0) return c.json({ error: 'Your cart is empty.' }, 400);
  if (cart.has_stock_issue) return c.json({ error: 'One or more items in your cart exceed available stock. Please review your cart.' }, 409);
  if (!cart.meets_min_order) {
    return c.json({ error: `Minimum order value is ₹${Math.ceil(cart.min_order_paise / 100)}.` }, 400);
  }
  if (cart.coupon_code && cart.coupon_error) {
    return c.json({ error: cart.coupon_error }, 400);
  }

  // Check PIN code serviceability
  const pinRow = await c.env.DB.prepare('SELECT is_active, cod_available FROM serviceable_pincodes WHERE pincode = ?')
    .bind(input.pincode)
    .first<{ is_active: number; cod_available: number }>();
  if (pinRow) {
    if (!pinRow.is_active) return c.json({ error: `Sorry, delivery is currently unavailable for PIN ${input.pincode}.` }, 400);
    if (input.payment_method === 'cod' && !pinRow.cod_available) {
      return c.json({ error: `Cash on Delivery is not available for PIN ${input.pincode}.` }, 400);
    }
  }

  // Atomic stock deduction with compensating rollback on contention
  const decremented: Array<{ variant_id: number; qty: number }> = [];
  for (const item of cart.items) {
    const upd = await c.env.DB.prepare(
      `UPDATE inventory
       SET stock_qty = stock_qty - ?, updated_at = datetime('now')
       WHERE variant_id = ? AND (stock_qty - reserved_qty) >= ?`
    )
      .bind(item.quantity, item.variant_id, item.quantity)
      .run();

    if ((upd.meta.changes ?? 0) !== 1) {
      // Compensate previously decremented items
      if (decremented.length > 0) {
        await c.env.DB.batch(
          decremented.map((d) =>
            c.env.DB.prepare('UPDATE inventory SET stock_qty = stock_qty + ?, updated_at = datetime(\'now\') WHERE variant_id = ?').bind(d.qty, d.variant_id)
          )
        );
      }
      return c.json({ error: `"${item.product_name} (${item.variant_label})" just ran low on stock. Please update your cart.` }, 409);
    }
    decremented.push({ variant_id: item.variant_id, qty: item.quantity });
  }

  const orderNumber = generateOrderNumber();
  const initialStatus: OrderStatus = 'order_placed';

  let razorpayOrderId: string | null = null;
  if (input.payment_method === 'razorpay' || input.payment_method === 'upi') {
    const auth = btoa(`${c.env.RAZORPAY_KEY_ID}:${c.env.RAZORPAY_KEY_SECRET}`);
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: cart.total_paise,
        currency: 'INR',
        receipt: orderNumber,
      }),
    });
    if (!rzpRes.ok) {
      // Roll back inventory if payment gateway fails
      await c.env.DB.batch(
        decremented.map((d) =>
          c.env.DB.prepare('UPDATE inventory SET stock_qty = stock_qty + ?, updated_at = datetime(\'now\') WHERE variant_id = ?').bind(d.qty, d.variant_id)
        )
      );
      logJson('error', 'razorpay_order_create_failed', { status: rzpRes.status, orderNumber });
      return c.json({ error: 'Unable to initialize online payment right now. Please try Cash on Delivery.' }, 502);
    }
    const rzpData = (await rzpRes.json()) as { id: string };
    razorpayOrderId = rzpData.id;
  }

  // Create order record
  const insertOrder = await c.env.DB.prepare(
    `INSERT INTO orders (
      order_number, idempotency_key, user_id, customer_name, customer_email, customer_phone,
      shipping_address_line1, shipping_address_line2, landmark, city, state, pincode,
      delivery_instructions, order_notes, status, payment_method, payment_status,
      subtotal_paise, discount_paise, coupon_code, shipping_paise, tax_paise, total_paise, currency
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, 'INR')`
  )
    .bind(
      orderNumber,
      input.idempotency_key || null,
      customer?.id ?? null,
      input.customer_name,
      input.customer_email.toLowerCase(),
      input.customer_phone,
      input.shipping_address_line1,
      input.shipping_address_line2 || null,
      input.landmark || null,
      input.city,
      input.state,
      input.pincode,
      input.delivery_instructions || null,
      input.order_notes || null,
      initialStatus,
      input.payment_method,
      cart.subtotal_paise,
      cart.discount_paise,
      cart.coupon_code || null,
      cart.shipping_paise,
      cart.tax_paise,
      cart.total_paise
    )
    .run();

  const orderId = Number(insertOrder.meta.last_row_id);
  const stmts: D1PreparedStatement[] = [];

  for (const it of cart.items) {
    const lineTax = Math.round((it.line_total_paise * it.tax_rate_bps) / (10000 + it.tax_rate_bps));
    stmts.push(
      c.env.DB.prepare(
        `INSERT INTO order_items (
          order_id, product_id, variant_id, product_name_snapshot, variant_label_snapshot,
          sku_snapshot, image_url_snapshot, unit_mrp_paise, unit_price_paise, tax_rate_bps,
          quantity, line_total_paise, line_tax_paise
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        orderId,
        it.product_id,
        it.variant_id,
        it.product_name,
        it.variant_label,
        it.sku,
        it.image_url,
        it.mrp_paise,
        it.unit_price_paise,
        it.tax_rate_bps,
        it.quantity,
        it.line_total_paise,
        lineTax
      ),
      c.env.DB.prepare(
        `INSERT INTO inventory_movements (variant_id, change_qty, reason, reference_type, reference_id, note)
         VALUES (?, ?, 'order_placed', 'order', ?, ?)`
      ).bind(it.variant_id, -it.quantity, orderNumber, `Order ${orderNumber}`)
    );
  }

  stmts.push(
    c.env.DB.prepare(
      `INSERT INTO order_status_history (order_id, from_status, to_status, note) VALUES (?, NULL, 'order_placed', ?)`
    ).bind(orderId, input.payment_method === 'cod' ? 'Cash on Delivery order placed' : 'Awaiting online payment confirmation'),
    c.env.DB.prepare(
      `INSERT INTO payments (order_id, provider, provider_order_id, amount_paise, currency, status)
       VALUES (?, ?, ?, ?, 'INR', 'pending')`
    ).bind(orderId, input.payment_method === 'cod' ? 'cod' : 'razorpay', razorpayOrderId, cart.total_paise)
  );

  if (cart.coupon_code && cart.discount_paise > 0) {
    stmts.push(
      c.env.DB.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE UPPER(code) = ?').bind(cart.coupon_code.toUpperCase())
    );
  }

  // Only clear cart immediately for COD; for online payment clear on verify
  if (input.payment_method === 'cod') {
    stmts.push(
      c.env.DB.prepare('DELETE FROM cart_items WHERE cart_id = ? AND saved_for_later = 0').bind(cartId),
      c.env.DB.prepare("UPDATE carts SET coupon_code = NULL, status = 'converted', updated_at = datetime('now') WHERE id = ?").bind(cartId)
    );
  }

  if (customer && input.save_address) {
    stmts.push(
      c.env.DB.prepare(
        `INSERT INTO customer_addresses (user_id, label, recipient_name, phone, address_line1, address_line2, landmark, city, state, pincode, is_default)
         VALUES (?, 'Saved Checkout', ?, ?, ?, ?, ?, ?, ?, ?, 0)`
      ).bind(
        customer.id,
        input.customer_name,
        input.customer_phone,
        input.shipping_address_line1,
        input.shipping_address_line2 || null,
        input.landmark || null,
        input.city,
        input.state,
        input.pincode
      )
    );
  }

  await c.env.DB.batch(stmts);

  // Non-blocking analytics + free owner order alerts (CallMeBot WhatsApp / Telegram / Meta API) + optional email
  c.executionCtx.waitUntil(
    c.env.DB.prepare(
      `INSERT INTO analytics_events (visitor_id, event_type, entity_type, entity_id, entity_name, path)
       VALUES (?, 'order_completed', 'order', ?, ?, '/checkout')`
    )
      .bind(cartId, orderNumber, `INR ${(cart.total_paise / 100).toFixed(2)}`)
      .run()
      .catch(() => undefined)
  );

  const adminBaseUrl = (c.env.SITE_URL || 'https://ektafoodproducts.com').replace(/\/$/, '');
  const alertMsg = formatOrderAlertMessage({
    orderNumber,
    customerName: input.customer_name,
    customerPhone: input.customer_phone,
    address: [input.shipping_address_line1, input.shipping_address_line2].filter(Boolean).join(', '),
    city: input.city,
    state: input.state,
    pincode: input.pincode,
    paymentMethod: input.payment_method,
    totalPaise: cart.total_paise,
    items: cart.items.map((it) => ({ name: it.product_name, variant: it.variant_label, qty: it.quantity })),
    siteUrl: adminBaseUrl,
  });
  c.executionCtx.waitUntil(
    dispatchOwnerAlert(c.env, alertMsg, {
      title: `New Order - ${orderNumber}`,
      clickUrl: `${adminBaseUrl}/admin`,
    }).catch(() => undefined)
  );

  if (c.env.RESEND_API_KEY && settings.orderNotificationsEmailEnabled) {
    c.executionCtx.waitUntil(
      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${c.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: c.env.EMAIL_FROM || 'orders@ektafoodproducts.com',
          to: input.customer_email,
          subject: `Order Confirmed — ${orderNumber} | Ekta Food Products`,
          html: `<p>Thank you for your order, ${input.customer_name}!</p><p>Order Number: <strong>${orderNumber}</strong><br/>Total: ₹${(cart.total_paise / 100).toFixed(2)}</p>`,
        }),
      }).catch(() => undefined)
    );
  }

  logJson('info', 'order_placed', { orderNumber, totalPaise: cart.total_paise, paymentMethod: input.payment_method });

  return c.json(
    {
      order: {
        order_number: orderNumber,
        status: initialStatus,
        payment_method: input.payment_method,
        payment_status: 'pending',
        total_paise: cart.total_paise,
        customer_name: input.customer_name,
        customer_email: input.customer_email,
      },
      razorpay: razorpayOrderId
        ? {
            key_id: c.env.RAZORPAY_KEY_ID,
            order_id: razorpayOrderId,
            amount: cart.total_paise,
            currency: 'INR',
          }
        : null,
    },
    201
  );
});

// Verify Razorpay payment server-side using HMAC-SHA256
checkoutRoutes.post('/razorpay/verify', optionalCustomer, async (c) => {
  if (!c.env.RAZORPAY_KEY_SECRET) {
    return c.json({ error: 'Online payment verification unavailable.' }, 400);
  }
  const body = z
    .object({
      order_number: z.string().min(4),
      razorpay_order_id: z.string().min(4),
      razorpay_payment_id: z.string().min(4),
      razorpay_signature: z.string().min(16),
    })
    .safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Invalid payment verification payload.' }, 400);

  const expectedSig = await hmacSha256Hex(
    c.env.RAZORPAY_KEY_SECRET,
    `${body.data.razorpay_order_id}|${body.data.razorpay_payment_id}`
  );
  const valid = await timingSafeStringEqual(expectedSig, body.data.razorpay_signature);
  if (!valid) {
    logJson('warn', 'razorpay_signature_mismatch', { orderNumber: body.data.order_number });
    return c.json({ error: 'Payment signature verification failed.' }, 400);
  }

  const order = await c.env.DB.prepare('SELECT id, payment_status FROM orders WHERE order_number = ?')
    .bind(body.data.order_number)
    .first<{ id: number; payment_status: string }>();
  if (!order) return c.json({ error: 'Order not found' }, 404);

  if (order.payment_status !== 'paid') {
    const cartId = getCookie(c, CART_COOKIE);
    const stmts: D1PreparedStatement[] = [
      c.env.DB.prepare(
        `UPDATE orders SET payment_status = 'paid', status = 'confirmed', updated_at = datetime('now') WHERE id = ?`
      ).bind(order.id),
      c.env.DB.prepare(
        `UPDATE payments SET provider_payment_id = ?, provider_signature = ?, status = 'paid', updated_at = datetime('now') WHERE order_id = ? AND provider_order_id = ?`
      ).bind(body.data.razorpay_payment_id, body.data.razorpay_signature, order.id, body.data.razorpay_order_id),
      c.env.DB.prepare(
        `INSERT INTO order_status_history (order_id, from_status, to_status, note) VALUES (?, 'order_placed', 'confirmed', 'Online payment verified')`
      ).bind(order.id),
    ];
    if (cartId) {
      stmts.push(
        c.env.DB.prepare('DELETE FROM cart_items WHERE cart_id = ? AND saved_for_later = 0').bind(cartId),
        c.env.DB.prepare("UPDATE carts SET coupon_code = NULL, status = 'converted', updated_at = datetime('now') WHERE id = ?").bind(cartId)
      );
    }
    await c.env.DB.batch(stmts);
  }

  return c.json({ verified: true, order_number: body.data.order_number });
});

// Razorpay Webhook (signature verified, idempotent)
checkoutRoutes.post('/webhooks/razorpay', async (c) => {
  if (!c.env.RAZORPAY_WEBHOOK_SECRET) {
    return c.json({ error: 'Webhook secret not configured' }, 400);
  }
  const signature = c.req.header('X-Razorpay-Signature') || '';
  const rawBody = await c.req.text();
  const expected = await hmacSha256Hex(c.env.RAZORPAY_WEBHOOK_SECRET, rawBody);
  if (!(await timingSafeStringEqual(expected, signature))) {
    return c.json({ error: 'Invalid webhook signature' }, 400);
  }

  const event = JSON.parse(rawBody) as {
    event: string;
    payload?: { payment?: { entity?: { id: string; order_id: string; method?: string; status?: string } } };
  };
  const entity = event.payload?.payment?.entity;
  if (entity?.order_id && event.event === 'payment.captured') {
    const payment = await c.env.DB.prepare('SELECT id, order_id, status FROM payments WHERE provider_order_id = ?')
      .bind(entity.order_id)
      .first<{ id: number; order_id: number; status: string }>();
    if (payment && payment.status !== 'paid') {
      await c.env.DB.batch([
        c.env.DB.prepare("UPDATE payments SET status = 'paid', provider_payment_id = ?, method_detail = ?, updated_at = datetime('now') WHERE id = ?")
          .bind(entity.id, entity.method || null, payment.id),
        c.env.DB.prepare("UPDATE orders SET payment_status = 'paid', status = CASE WHEN status = 'order_placed' THEN 'confirmed' ELSE status END, updated_at = datetime('now') WHERE id = ?")
          .bind(payment.order_id),
      ]);
    }
  }
  return c.json({ received: true });
});

// Secure public order tracking (requires order_number + matching email OR last 4+ digits of phone, OR owner session)
checkoutRoutes.post('/track', optionalCustomer, async (c) => {
  const ip = getClientIp(c);
  const rl = await checkRateLimit(c.env.CACHE, `track:${ip}`, 20, 300);
  if (!rl.allowed) return c.json({ error: 'Too many tracking attempts. Please try again later.' }, 429);

  const body = z
    .object({
      order_number: z.string().trim().min(4).max(40),
      contact: z.string().trim().min(4).max(150).optional(),
    })
    .safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: 'Enter a valid order number.' }, 400);

  const order = await c.env.DB.prepare('SELECT * FROM orders WHERE UPPER(order_number) = UPPER(?)')
    .bind(body.data.order_number)
    .first<Record<string, unknown>>();

  if (!order) return c.json({ error: 'No order found matching those details.' }, 404);

  const customer = c.get('customer');
  const isOwner = customer && Number(order.user_id) === customer.id;

  if (!isOwner) {
    const contact = (body.data.contact || '').trim().toLowerCase();
    const orderEmail = String(order.customer_email || '').toLowerCase();
    const orderPhoneDigits = String(order.customer_phone || '').replace(/\D/g, '');
    const contactDigits = contact.replace(/\D/g, '');
    const matched =
      Boolean(contact) &&
      (contact === orderEmail || (contactDigits.length >= 4 && orderPhoneDigits.endsWith(contactDigits)));
    if (!matched) {
      return c.json({ error: 'Enter the email address or mobile number (at least last 4 digits) used when placing this order.' }, 403);
    }
  }

  const [items, history] = await Promise.all([
    c.env.DB.prepare(
      'SELECT product_name_snapshot, variant_label_snapshot, sku_snapshot, image_url_snapshot, quantity, unit_price_paise, line_total_paise FROM order_items WHERE order_id = ?'
    )
      .bind(order.id)
      .all(),
    c.env.DB.prepare('SELECT id, from_status, to_status, note, created_at FROM order_status_history WHERE order_id = ? ORDER BY created_at ASC')
      .bind(order.id)
      .all(),
  ]);

  return c.json({
    order: {
      order_number: order.order_number,
      status: order.status,
      status_label: ORDER_STATUS_META[order.status as OrderStatus]?.label || order.status,
      payment_method: order.payment_method,
      payment_status: order.payment_status,
      subtotal_paise: order.subtotal_paise,
      discount_paise: order.discount_paise,
      shipping_paise: order.shipping_paise,
      tax_paise: order.tax_paise,
      total_paise: order.total_paise,
      courier_name: order.courier_name,
      tracking_number: order.tracking_number,
      tracking_url: order.tracking_url,
      city: order.city,
      state: order.state,
      pincode: order.pincode,
      placed_at: order.placed_at,
      items: items.results,
      history: history.results,
    },
  });
});

// Confirmation summary (requires order_number + email verification or recent same-session owner)
checkoutRoutes.get('/order-summary/:orderNumber', optionalCustomer, async (c) => {
  const email = (c.req.query('email') || '').trim().toLowerCase();
  const order = await c.env.DB.prepare('SELECT * FROM orders WHERE UPPER(order_number) = UPPER(?)')
    .bind(c.req.param('orderNumber'))
    .first<Record<string, unknown>>();
  if (!order) return c.json({ error: 'Order not found' }, 404);

  const customer = c.get('customer');
  const allowed =
    (customer && Number(order.user_id) === customer.id) ||
    (email && email === String(order.customer_email).toLowerCase());

  if (!allowed) {
    return c.json({
      order: {
        order_number: order.order_number,
        status: order.status,
        payment_method: order.payment_method,
        payment_status: order.payment_status,
        total_paise: order.total_paise,
        placed_at: order.placed_at,
        requiresVerification: true,
      },
    });
  }
  const items = await c.env.DB.prepare('SELECT * FROM order_items WHERE order_id = ?').bind(order.id).all();
  return c.json({ order: { ...order, items: items.results } });
});
