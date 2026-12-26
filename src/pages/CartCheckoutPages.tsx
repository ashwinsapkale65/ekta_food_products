import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  CreditCard,
  MessageCircle,
  Minus,
  Plus,
  Printer,
  ShieldCheck,
  Tag,
  Trash2,
  Truck,
  Wallet,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../shared/money';
import { buildWhatsAppUrl } from '../shared/whatsapp';
import { INDIAN_STATES } from '../shared/constants';
import { api, trackEvent } from '../lib/api';
import type { OrderRecord, Product } from '../shared/types';
import { ProductCard } from '../components/ProductCard';

export function CartPage() {
  const { cart, updateCartItem, removeCartItem, applyCoupon, removeCoupon, settings } = useStore();
  const [coupon, setCoupon] = useState('');
  const [recs, setRecs] = useState<Product[]>([]);

  useEffect(() => {
    document.title = 'Shopping Cart | Ekta Food Products';
    api<{ products: Product[] }>('/api/products?bestseller=1&limit=4').then((d) => setRecs(d.products)).catch(() => {});
  }, []);

  if (!cart || (cart.items.length === 0 && cart.saved_items.length === 0)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <div className="text-6xl mb-4">🍝</div>
        <h1 className="font-display text-4xl font-bold">Your pasta cart is empty</h1>
        <p className="text-[var(--ekta-muted)] mt-2">Time to explore our golden shapes, combos, and recipe favorites.</p>
        <Link to="/shop" className="btn-brand inline-flex items-center gap-2 mt-7 px-7 py-3.5 text-sm font-semibold">
          Start Shopping <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <h1 className="font-display text-4xl font-bold mb-8">Shopping Cart</h1>

      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-4">
          {cart.items.map((item) => (
            <div key={item.id} className="surface-card p-4 sm:p-5 flex gap-4 items-center">
              <img src={item.image_url || '/images/cat-penne.jpg'} alt={item.product_name} className="w-24 h-24 rounded-2xl object-cover shrink-0 bg-[#EADCC8]" />
              <div className="flex-1 min-w-0">
                <Link to={`/product/${item.product_slug}`} className="font-display text-xl font-bold hover:text-[var(--ekta-primary)]">
                  {item.product_name}
                </Link>
                <p className="text-xs text-[var(--ekta-muted)] mt-0.5">{item.variant_label} • SKU {item.sku}</p>
                {item.quantity > item.available_qty && (
                  <p className="text-xs font-semibold text-[#C8372D] mt-1">Only {item.available_qty} currently available — please adjust quantity.</p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-4">
                  <div className="flex items-center rounded-full border border-[var(--ekta-border)] bg-[#FAF5EB]">
                    <button onClick={() => (item.quantity <= 1 ? removeCartItem(item.id) : updateCartItem(item.id, { quantity: item.quantity - 1 }))} className="p-2 cursor-pointer" aria-label="Decrease"><Minus className="h-3.5 w-3.5" /></button>
                    <span className="w-8 text-center text-sm font-bold">{item.quantity}</span>
                    <button onClick={() => updateCartItem(item.id, { quantity: item.quantity + 1 })} className="p-2 cursor-pointer" aria-label="Increase"><Plus className="h-3.5 w-3.5" /></button>
                  </div>
                  <button onClick={() => updateCartItem(item.id, { saved_for_later: true })} className="text-xs font-medium text-[var(--ekta-muted)] hover:text-[#241A15] inline-flex items-center gap-1 cursor-pointer">
                    <Bookmark className="h-3.5 w-3.5" /> Save for later
                  </button>
                  <button onClick={() => removeCartItem(item.id)} className="text-xs font-medium text-[#C8372D] hover:underline inline-flex items-center gap-1 cursor-pointer">
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-mono-num text-lg font-bold">{formatINR(item.line_total_paise, settings.currencySymbol)}</div>
                {item.savings_paise > 0 && (
                  <div className="text-[11px] font-semibold text-[var(--ekta-secondary)]">Save {formatINR(item.savings_paise, settings.currencySymbol)}</div>
                )}
              </div>
            </div>
          ))}

          {cart.saved_items.length > 0 && (
            <div className="pt-6">
              <h2 className="font-display text-2xl font-bold mb-3">Saved for Later</h2>
              <div className="space-y-3">
                {cart.saved_items.map((item) => (
                  <div key={item.id} className="surface-card p-4 flex items-center gap-4 opacity-90">
                    <img src={item.image_url || '/images/cat-penne.jpg'} alt={item.product_name} className="w-16 h-16 rounded-xl object-cover" />
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-sm">{item.product_name} ({item.variant_label})</div>
                      <div className="font-mono-num text-xs text-[var(--ekta-muted)]">{formatINR(item.unit_price_paise, settings.currencySymbol)}</div>
                    </div>
                    <button onClick={() => updateCartItem(item.id, { saved_for_later: false })} className="btn-outline-brand px-4 py-1.5 text-xs font-semibold cursor-pointer">Move to Cart</button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Summary */}
        <aside className="lg:col-span-4">
          <div className="surface-card p-6 sticky top-24 space-y-4">
            <h2 className="font-display text-2xl font-bold">Order Summary</h2>
            {cart.coupon_code && !cart.coupon_error ? (
              <div className="flex items-center justify-between rounded-xl bg-[#E8F3EA] px-3.5 py-2.5 text-xs text-[#2F5D3A]">
                <span className="font-semibold inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4" /> {cart.coupon_code} applied</span>
                <button onClick={removeCoupon} className="underline cursor-pointer">Remove</button>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (coupon.trim() && (await applyCoupon(coupon.trim()))) setCoupon('');
                }}
                className="flex gap-2"
              >
                <div className="relative flex-1">
                  <Tag className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ekta-muted)]" />
                  <input value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="Coupon code" className="w-full rounded-full border border-[var(--ekta-border)] bg-[#FAF5EB] pl-9 pr-3 py-2.5 text-xs outline-none" />
                </div>
                <button type="submit" className="rounded-full bg-[#241A15] text-white px-5 py-2.5 text-xs font-semibold cursor-pointer">Apply</button>
              </form>
            )}
            <div className="space-y-2 text-sm border-t border-[var(--ekta-border)] pt-4">
              <div className="flex justify-between text-[var(--ekta-muted)]"><span>Subtotal ({cart.item_count} items)</span><span className="font-mono-num">{formatINR(cart.subtotal_paise, settings.currencySymbol)}</span></div>
              {cart.product_savings_paise > 0 && <div className="flex justify-between text-[var(--ekta-secondary)]"><span>MRP Savings</span><span className="font-mono-num">−{formatINR(cart.product_savings_paise, settings.currencySymbol)}</span></div>}
              {cart.discount_paise > 0 && <div className="flex justify-between text-[var(--ekta-secondary)] font-semibold"><span>Coupon Discount</span><span className="font-mono-num">−{formatINR(cart.discount_paise, settings.currencySymbol)}</span></div>}
              <div className="flex justify-between text-[var(--ekta-muted)]"><span>Shipping</span><span className="font-mono-num">{cart.shipping_paise === 0 ? 'FREE' : formatINR(cart.shipping_paise, settings.currencySymbol)}</span></div>
              <div className="flex justify-between text-xs text-[var(--ekta-muted)]"><span>Included GST (estimated)</span><span className="font-mono-num">{formatINR(cart.tax_paise, settings.currencySymbol)}</span></div>
              <div className="flex justify-between font-bold text-lg pt-3 border-t border-[var(--ekta-border)]"><span>Total</span><span className="font-mono-num">{formatINR(cart.total_paise, settings.currencySymbol)}</span></div>
            </div>
            {!cart.meets_min_order && (
              <p className="text-xs text-[#C8372D] font-medium">Minimum order value is {formatINR(cart.min_order_paise, settings.currencySymbol)}.</p>
            )}
            <Link
              to={cart.items.length > 0 && !cart.has_stock_issue && cart.meets_min_order ? '/checkout' : '#'}
              className={`btn-brand w-full py-3.5 text-sm font-semibold inline-flex items-center justify-center gap-2 ${
                cart.items.length === 0 || cart.has_stock_issue || !cart.meets_min_order ? 'opacity-50 pointer-events-none' : ''
              }`}
            >
              Proceed to Checkout <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </aside>
      </div>

      {recs.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display text-3xl font-bold mb-6">Add Something Tasty</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {recs.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}

export function CheckoutPage() {
  const { cart, user, settings, payments, refreshCart, toast } = useStore();
  const navigate = useNavigate();
  const idemKey = useRef(`idem_${crypto.randomUUID()}`);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    customer_name: user?.full_name || '',
    customer_email: user?.email || '',
    customer_phone: user?.phone || '',
    shipping_address_line1: '',
    shipping_address_line2: '',
    landmark: '',
    city: '',
    state: 'Maharashtra',
    pincode: '',
    delivery_instructions: '',
    order_notes: '',
    payment_method: (payments.codEnabled ? 'cod' : payments.razorpayEnabled ? 'razorpay' : 'cod') as 'cod' | 'razorpay' | 'upi',
    save_address: Boolean(user),
  });

  useEffect(() => {
    document.title = 'Checkout | Ekta Food Products';
    trackEvent({ event_type: 'checkout_started', path: '/checkout' });
  }, []);

  useEffect(() => {
    if (user) {
      setForm((f) => ({
        ...f,
        customer_name: f.customer_name || user.full_name,
        customer_email: f.customer_email || user.email,
        customer_phone: f.customer_phone || user.phone || '',
      }));
      api<{ addresses: Array<any> }>('/api/auth/addresses')
        .then((d) => {
          const def = d.addresses.find((a) => a.is_default === 1) || d.addresses[0];
          if (def) {
            setForm((f) => ({
              ...f,
              shipping_address_line1: f.shipping_address_line1 || def.address_line1,
              shipping_address_line2: f.shipping_address_line2 || def.address_line2 || '',
              landmark: f.landmark || def.landmark || '',
              city: f.city || def.city,
              state: def.state || f.state,
              pincode: f.pincode || def.pincode,
            }));
          }
        })
        .catch(() => {});
    }
  }, [user]);

  if (!cart || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-bold">Your cart is empty</h1>
        <Link to="/shop" className="btn-brand inline-block mt-6 px-6 py-3 text-sm font-semibold">Explore Pasta</Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api<{
        order: { order_number: string; customer_email: string };
        razorpay: { key_id: string; order_id: string; amount: number; currency: string } | null;
      }>('/api/checkout/place-order', {
        method: 'POST',
        body: JSON.stringify({ ...form, idempotency_key: idemKey.current }),
      });

      if (res.razorpay) {
        // Load Razorpay checkout script dynamically
        await new Promise<void>((resolve, reject) => {
          const s = document.createElement('script');
          s.src = 'https://checkout.razorpay.com/v1/checkout.js';
          s.onload = () => resolve();
          s.onerror = () => reject(new Error('Could not load Razorpay checkout.'));
          document.body.appendChild(s);
        });
        const rzp = new (window as any).Razorpay({
          key: res.razorpay.key_id,
          amount: res.razorpay.amount,
          currency: res.razorpay.currency,
          name: settings.businessName,
          description: `Order ${res.order.order_number}`,
          order_id: res.razorpay.order_id,
          prefill: { name: form.customer_name, email: form.customer_email, contact: form.customer_phone },
          handler: async (resp: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
            await api('/api/checkout/razorpay/verify', {
              method: 'POST',
              body: JSON.stringify({ order_number: res.order.order_number, ...resp }),
            });
            await refreshCart();
            navigate(`/order-confirmation/${res.order.order_number}?email=${encodeURIComponent(form.customer_email)}`);
          },
          theme: { color: '#C8372D' },
        });
        rzp.open();
      } else {
        await refreshCart();
        navigate(`/order-confirmation/${res.order.order_number}?email=${encodeURIComponent(form.customer_email)}`);
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to place order', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <h1 className="font-display text-4xl font-bold mb-8">Checkout</h1>
      <form onSubmit={handleSubmit} className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          <div className="surface-card p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold">Contact & Delivery Details</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <input required placeholder="Full Name *" value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none focus:border-[var(--ekta-primary)]" />
              <input required placeholder="Mobile Number *" value={form.customer_phone} onChange={(e) => setForm({ ...form, customer_phone: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none focus:border-[var(--ekta-primary)]" />
              <input required type="email" placeholder="Email Address *" value={form.customer_email} onChange={(e) => setForm({ ...form, customer_email: e.target.value })} className="sm:col-span-2 rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none focus:border-[var(--ekta-primary)]" />
              <input required placeholder="House No., Building, Street Address *" value={form.shipping_address_line1} onChange={(e) => setForm({ ...form, shipping_address_line1: e.target.value })} className="sm:col-span-2 rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none focus:border-[var(--ekta-primary)]" />
              <input placeholder="Area / Colony (optional)" value={form.shipping_address_line2} onChange={(e) => setForm({ ...form, shipping_address_line2: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
              <input placeholder="Landmark (optional)" value={form.landmark} onChange={(e) => setForm({ ...form, landmark: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
              <input required placeholder="City *" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none focus:border-[var(--ekta-primary)]" />
              <select required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none">
                {INDIAN_STATES.map((st) => <option key={st} value={st}>{st}</option>)}
              </select>
              <input required placeholder="6-digit PIN Code *" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none focus:border-[var(--ekta-primary)]" />
              <input placeholder="Delivery instructions (optional)" value={form.delivery_instructions} onChange={(e) => setForm({ ...form, delivery_instructions: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
            </div>
            {user && (
              <label className="flex items-center gap-2 text-xs font-medium text-[var(--ekta-muted)]">
                <input type="checkbox" checked={form.save_address} onChange={(e) => setForm({ ...form, save_address: e.target.checked })} className="accent-[#C8372D]" />
                Save this address to my account
              </label>
            )}
          </div>

          <div className="surface-card p-6 space-y-3">
            <h2 className="font-display text-2xl font-bold">Payment Method</h2>
            {payments.codEnabled && (
              <label className={`flex items-center gap-3.5 p-4 rounded-2xl border cursor-pointer ${form.payment_method === 'cod' ? 'border-[var(--ekta-primary)] bg-[#FDF5F3]' : 'border-[var(--ekta-border)]'}`}>
                <input type="radio" name="pay" checked={form.payment_method === 'cod'} onChange={() => setForm({ ...form, payment_method: 'cod' })} className="accent-[#C8372D]" />
                <Wallet className="h-5 w-5 text-[var(--ekta-primary)]" />
                <div>
                  <div className="font-semibold text-sm">Cash on Delivery (COD)</div>
                  <div className="text-xs text-[var(--ekta-muted)]">Pay comfortably with cash or UPI when your order arrives.</div>
                </div>
              </label>
            )}
            {payments.razorpayEnabled && (
              <label className={`flex items-center gap-3.5 p-4 rounded-2xl border cursor-pointer ${form.payment_method === 'razorpay' ? 'border-[var(--ekta-primary)] bg-[#FDF5F3]' : 'border-[var(--ekta-border)]'}`}>
                <input type="radio" name="pay" checked={form.payment_method === 'razorpay'} onChange={() => setForm({ ...form, payment_method: 'razorpay' })} className="accent-[#C8372D]" />
                <CreditCard className="h-5 w-5 text-[var(--ekta-secondary)]" />
                <div>
                  <div className="font-semibold text-sm">Online Payment / UPI / Cards</div>
                  <div className="text-xs text-[var(--ekta-muted)]">Secure server-verified payment via Razorpay.</div>
                </div>
              </label>
            )}
            {!payments.razorpayEnabled && (
              <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#F4F8F2] border border-[#D4E5CE] text-xs text-[#2F5D3A]">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <strong>Simple ordering:</strong> Your order goes straight to our team in real time. No online card payment is required right now — pay on delivery or coordinate directly on WhatsApp after placing your order.
                </div>
              </div>
            )}
          </div>
        </div>

        <aside className="lg:col-span-5">
          <div className="surface-card p-6 sticky top-24 space-y-4">
            <h2 className="font-display text-2xl font-bold">Order Summary</h2>
            <div className="max-h-72 overflow-y-auto divide-y divide-[var(--ekta-border)]">
              {cart.items.map((it) => (
                <div key={it.id} className="py-3 flex items-center gap-3">
                  <img src={it.image_url || '/images/cat-penne.jpg'} alt={it.product_name} className="w-14 h-14 rounded-xl object-cover" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold truncate">{it.product_name}</div>
                    <div className="text-xs text-[var(--ekta-muted)]">{it.variant_label} × {it.quantity}</div>
                  </div>
                  <span className="font-mono-num text-sm font-bold">{formatINR(it.line_total_paise, settings.currencySymbol)}</span>
                </div>
              ))}
            </div>
            <div className="space-y-2 text-sm border-t border-[var(--ekta-border)] pt-4">
              <div className="flex justify-between text-[var(--ekta-muted)]"><span>Subtotal</span><span className="font-mono-num">{formatINR(cart.subtotal_paise, settings.currencySymbol)}</span></div>
              {cart.discount_paise > 0 && <div className="flex justify-between text-[var(--ekta-secondary)] font-semibold"><span>Discount ({cart.coupon_code})</span><span className="font-mono-num">−{formatINR(cart.discount_paise, settings.currencySymbol)}</span></div>}
              <div className="flex justify-between text-[var(--ekta-muted)]"><span>Shipping</span><span className="font-mono-num">{cart.shipping_paise === 0 ? 'FREE' : formatINR(cart.shipping_paise, settings.currencySymbol)}</span></div>
              <div className="flex justify-between text-xs text-[var(--ekta-muted)]"><span>Included GST</span><span className="font-mono-num">{formatINR(cart.tax_paise, settings.currencySymbol)}</span></div>
              <div className="flex justify-between font-bold text-xl pt-3 border-t border-[var(--ekta-border)]"><span>Total Payable</span><span className="font-mono-num">{formatINR(cart.total_paise, settings.currencySymbol)}</span></div>
            </div>
            <div className="rounded-2xl bg-[#FDF5E3] border border-[#E6C993] px-4 py-3 flex items-start gap-2.5 text-xs text-[#6B4A14]">
              <Clock className="h-4 w-4 shrink-0 mt-0.5 text-[#B87714]" />
              <span>
                <strong>Delivery Time Notice:</strong> Receiving your order can take a <strong>minimum of 1½ hours (1 hour 30 minutes)</strong> from the time your order is placed.
              </span>
            </div>
            <button disabled={submitting} type="submit" className="btn-brand w-full py-4 text-base font-semibold cursor-pointer disabled:opacity-55">
              {submitting ? 'Placing Your Order…' : `Place Order • ${formatINR(cart.total_paise, settings.currencySymbol)}`}
            </button>
            <div className="flex items-center justify-center gap-4 text-[11px] text-[var(--ekta-muted)] pt-1">
              <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5" /> Server-verified stock & price</span>
              <span className="inline-flex items-center gap-1"><Truck className="h-3.5 w-3.5" /> Min. 1.5 hrs delivery</span>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}

export function OrderConfirmationPage() {
  const { orderNumber } = useParams();
  const [searchParams] = useSearchParams();
  const { settings } = useStore();
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const email = searchParams.get('email') || '';

  useEffect(() => {
    document.title = `Order Confirmed ${orderNumber} | Ekta Food Products`;
    if (!orderNumber) return;
    api<{ order: OrderRecord }>(`/api/checkout/order-summary/${orderNumber}${email ? `?email=${encodeURIComponent(email)}` : ''}`)
      .then((d) => setOrder(d.order))
      .catch(() => {});
  }, [orderNumber, email]);

  const earliestTimeText = (() => {
    const raw = order?.placed_at;
    const base = raw ? new Date(raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`) : new Date();
    if (Number.isNaN(base.getTime())) return null;
    const earliest = new Date(base.getTime() + 90 * 60 * 1000);
    return earliest.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
  })();

  const whatsappOrderUrl = buildWhatsAppUrl(
    settings.whatsapp,
    order
      ? [
          `Hello ${settings.businessName}! I just placed an order:`,
          `Order No: ${order.order_number}`,
          `Name: ${order.customer_name || ''}`,
          ...(order.items || []).map((it) => `• ${it.product_name_snapshot} (${it.variant_label_snapshot}) × ${it.quantity}`),
          `Total: ${formatINR(order.total_paise, settings.currencySymbol)} (${order.payment_method.toUpperCase()})`,
          order.shipping_address_line1
            ? `Address: ${order.shipping_address_line1}, ${order.city}, ${order.state} - ${order.pincode}`
            : '',
        ]
          .filter(Boolean)
          .join('\n')
      : `Hello ${settings.businessName}! I just placed order ${orderNumber}.`
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <div className="surface-card p-8 sm:p-12 text-center">
        <div className="h-16 w-16 rounded-full bg-[#E8F3EA] text-[#2F5D3A] flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--ekta-secondary)]">Order Confirmed 🎉</p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold mt-2">Thank You for Your Order!</h1>
        <p className="text-[var(--ekta-muted)] mt-3">
          Your order <span className="font-mono-num font-bold text-[#241A15]">{orderNumber}</span> has been placed successfully.
        </p>

        <div className="mt-6 rounded-2xl bg-[#FDF5E3] border border-[#E6C993] px-5 py-4 flex items-start gap-3 text-left text-sm text-[#6B4A14]">
          <Clock className="h-5 w-5 shrink-0 mt-0.5 text-[#B87714]" />
          <div>
            <div className="font-bold">Estimated Delivery: Minimum 1½ Hours (90 mins)</div>
            <p className="text-xs sm:text-sm mt-0.5 leading-relaxed">
              Please allow <strong>at least 1 hour 30 minutes</strong> from the time you placed your order to receive it
              {earliestTimeText ? <> — earliest expected around <strong>{earliestTimeText}</strong></> : null}.
              Thank you for your patience!
            </p>
          </div>
        </div>

        {order && (
          <div className="mt-8 text-left bg-[#FAF5EB] rounded-2xl p-6 border border-[var(--ekta-border)] space-y-4">
            <div className="flex flex-wrap justify-between gap-2 text-sm border-b border-[var(--ekta-border)] pb-3">
              <div><span className="text-[var(--ekta-muted)]">Order No:</span> <strong className="font-mono-num">{order.order_number}</strong></div>
              <div><span className="text-[var(--ekta-muted)]">Payment:</span> <strong className="uppercase">{order.payment_method}</strong> ({order.payment_status})</div>
              <div><span className="text-[var(--ekta-muted)]">Total:</span> <strong className="font-mono-num">{formatINR(order.total_paise, settings.currencySymbol)}</strong></div>
            </div>
            {order.items && order.items.length > 0 && (
              <div className="divide-y divide-[var(--ekta-border)] text-sm">
                {order.items.map((it) => (
                  <div key={it.id} className="py-2.5 flex justify-between gap-3">
                    <span>{it.product_name_snapshot} ({it.variant_label_snapshot}) × {it.quantity}</span>
                    <span className="font-mono-num font-semibold">{formatINR(it.line_total_paise, settings.currencySymbol)}</span>
                  </div>
                ))}
              </div>
            )}
            {order.shipping_address_line1 && (
              <div className="text-xs text-[var(--ekta-muted)] pt-2 border-t border-[var(--ekta-border)]">
                <strong>Delivering to:</strong> {order.customer_name}, {order.shipping_address_line1}, {order.city}, {order.state} – {order.pincode}
              </div>
            )}
            <p className="text-[11px] text-[var(--ekta-muted)]">{settings.invoiceFooterNote}</p>
          </div>
        )}

        <div className="no-print mt-8 flex flex-wrap justify-center gap-3">
          {whatsappOrderUrl && (
            <a
              href={whatsappOrderUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-[#25D366] hover:bg-[#1FB858] text-white px-6 py-2.5 text-sm font-semibold inline-flex items-center gap-2 shadow-sm transition-colors"
            >
              <MessageCircle className="h-4 w-4" /> Send Order on WhatsApp
            </a>
          )}
          <button onClick={() => window.print()} className="btn-outline-brand px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer">
            <Printer className="h-4 w-4" /> Print Invoice
          </button>
          <Link to={`/track-order?order=${encodeURIComponent(orderNumber || '')}`} className="btn-outline-brand px-5 py-2.5 text-sm font-semibold">
            Track Order
          </Link>
          <Link to="/shop" className="btn-brand px-6 py-2.5 text-sm font-semibold">Continue Shopping</Link>
        </div>
      </div>
    </div>
  );
}
