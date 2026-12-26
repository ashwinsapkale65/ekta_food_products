import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Heart, LogOut, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import { api } from '../lib/api';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../shared/money';
import { INDIAN_STATES, ORDER_STATUS_META } from '../shared/constants';
import type { OrderRecord, OrderStatus, Product } from '../shared/types';
import { ProductCard } from '../components/ProductCard';

export function LoginPage() {
  const { setUser, refreshUser, toast } = useStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api<{ user: any }>('/api/auth/login', { method: 'POST', body: JSON.stringify(form) });
      setUser(res.user);
      await refreshUser();
      toast('Welcome back!');
      navigate('/account');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Login failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="surface-card p-8 space-y-6">
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold">Welcome Back</h1>
          <p className="text-sm text-[var(--ekta-muted)] mt-1">Sign in to manage orders, saved addresses, and wishlist.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input required type="email" placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
          <input required type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
          <button disabled={busy} className="btn-brand w-full py-3.5 text-sm font-semibold cursor-pointer">{busy ? 'Signing in…' : 'Sign In'}</button>
        </form>
        <div className="text-center text-xs space-y-2 text-[var(--ekta-muted)]">
          <div><Link to="/reset-password" className="underline hover:text-[var(--ekta-primary)]">Forgot password?</Link></div>
          <div>New to Ekta Food Products? <Link to="/register" className="font-semibold text-[var(--ekta-primary)] hover:underline">Create an account</Link></div>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { setUser, refreshUser, toast } = useStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '' });
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api<{ user: any }>('/api/auth/register', { method: 'POST', body: JSON.stringify(form) });
      setUser(res.user);
      await refreshUser();
      toast('Account created! Welcome to Ekta Food Products.');
      navigate('/account');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Registration failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="surface-card p-8 space-y-6">
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold">Create Your Account</h1>
          <p className="text-sm text-[var(--ekta-muted)] mt-1">Create an account for faster checkout and easy order tracking.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input required placeholder="Full Name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="w-full rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
          <input required type="email" placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
          <input placeholder="Mobile Number (optional)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
          <input required type="password" minLength={8} placeholder="Password (min 8 characters)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
          <button disabled={busy} className="btn-brand w-full py-3.5 text-sm font-semibold cursor-pointer">{busy ? 'Creating Account…' : 'Create Account'}</button>
        </form>
        <p className="text-center text-xs text-[var(--ekta-muted)]">
          Already have an account? <Link to="/login" className="font-semibold text-[var(--ekta-primary)] hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const { toast } = useStore();
  const navigate = useNavigate();
  const token = params.get('token');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="surface-card p-8 space-y-5">
        <h1 className="font-display text-3xl font-bold text-center">Reset Password</h1>
        {!token ? (
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const res = await api<{ message: string }>('/api/auth/password-reset/request', { method: 'POST', body: JSON.stringify({ email }) });
                setMsg(res.message);
              } catch (err) {
                toast(err instanceof Error ? err.message : 'Request failed', 'error');
              }
            }}
          >
            <input required type="email" placeholder="Your account email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
            <button className="btn-brand w-full py-3 text-sm font-semibold cursor-pointer">Send Reset Link</button>
            {msg && <p className="text-xs text-[var(--ekta-secondary)] bg-[#E8F3EA] p-3 rounded-xl">{msg}</p>}
          </form>
        ) : (
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const res = await api<{ message: string }>('/api/auth/password-reset/confirm', { method: 'POST', body: JSON.stringify({ token, password }) });
                toast(res.message);
                navigate('/login');
              } catch (err) {
                toast(err instanceof Error ? err.message : 'Reset failed', 'error');
              }
            }}
          >
            <input required type="password" minLength={8} placeholder="New password (min 8 characters)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
            <button className="btn-brand w-full py-3 text-sm font-semibold cursor-pointer">Update Password</button>
          </form>
        )}
      </div>
    </div>
  );
}

export function WishlistPage() {
  const { user } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'My Wishlist | Ekta Food Products';
    if (!user) { setLoading(false); return; }
    api<{ products: Product[] }>('/api/auth/wishlist')
      .then((d) => setProducts(d.products))
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="font-display text-4xl font-bold mb-8">My Wishlist</h1>
      {!user ? (
        <div className="surface-card p-12 text-center">
          <Heart className="h-10 w-10 text-[var(--ekta-primary)] mx-auto mb-3" />
          <h2 className="font-display text-2xl font-bold">Sign in to view your saved favorites</h2>
          <Link to="/login" className="btn-brand inline-block mt-5 px-6 py-3 text-sm font-semibold">Sign In</Link>
        </div>
      ) : loading ? (
        <div className="h-64 rounded-3xl bg-[#EADCC8]/60 animate-pulse" />
      ) : products.length === 0 ? (
        <div className="surface-card p-12 text-center">
          <div className="text-4xl mb-3">💛</div>
          <h2 className="font-display text-2xl font-bold">No favorites saved yet</h2>
          <Link to="/shop" className="btn-brand inline-block mt-5 px-6 py-3 text-sm font-semibold">Explore Products</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {products.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}

export function AccountPage() {
  const { user, setUser, toast, settings, bulkAddToCart } = useStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'orders' | 'addresses' | 'profile'>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [profile, setProfile] = useState({ full_name: '', phone: '', marketing_opt_in: true, whatsapp_opt_in: true });
  const [addrForm, setAddrForm] = useState({ label: 'Home', recipient_name: '', phone: '', address_line1: '', landmark: '', city: '', state: 'Maharashtra', pincode: '', is_default: true });
  const [showAddrForm, setShowAddrForm] = useState(false);

  const loadData = () => {
    api<{ orders: OrderRecord[] }>('/api/auth/orders').then((d) => setOrders(d.orders)).catch(() => {});
    api<{ addresses: any[] }>('/api/auth/addresses').then((d) => setAddresses(d.addresses)).catch(() => {});
  };

  useEffect(() => {
    document.title = 'My Account | Ekta Food Products';
    if (!user) return;
    setProfile({
      full_name: user.full_name,
      phone: user.phone || '',
      marketing_opt_in: user.marketing_opt_in === 1,
      whatsapp_opt_in: user.whatsapp_opt_in === 1,
    });
    loadData();
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-bold">Sign in to view your account</h1>
        <Link to="/login" className="btn-brand inline-block mt-6 px-6 py-3 text-sm font-semibold">Sign In</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-4xl font-bold">Hello, {user.full_name}</h1>
          <p className="text-sm text-[var(--ekta-muted)]">{user.email}</p>
        </div>
        <button
          onClick={async () => {
            await api('/api/auth/logout', { method: 'POST' });
            setUser(null);
            navigate('/');
          }}
          className="btn-outline-brand px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign Out
        </button>
      </div>

      <div className="flex gap-2 mb-6 overflow-x-auto">
        {([
          ['orders', 'Order History', Package],
          ['addresses', 'Saved Addresses', MapPin],
          ['profile', 'Profile & Prefs', User],
        ] as const).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`rounded-full px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              tab === key ? 'bg-[#241A15] text-white' : 'bg-[var(--ekta-surface)] border border-[var(--ekta-border)]'
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="surface-card p-10 text-center">
              <p className="text-[var(--ekta-muted)]">You haven't placed any orders yet.</p>
              <Link to="/shop" className="btn-brand inline-block mt-4 px-6 py-2.5 text-sm font-semibold">Shop Products</Link>
            </div>
          ) : (
            orders.map((o) => {
              const meta = ORDER_STATUS_META[o.status as OrderStatus];
              return (
                <div key={o.id} className="surface-card p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ekta-border)] pb-3">
                    <div>
                      <div className="font-mono-num font-bold">{o.order_number}</div>
                      <div className="text-xs text-[var(--ekta-muted)]">{o.placed_at.slice(0, 10)} • {o.payment_method.toUpperCase()}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="rounded-full px-3 py-1 text-xs font-bold" style={{ backgroundColor: meta?.bg, color: meta?.color }}>
                        {meta?.label || o.status}
                      </span>
                      <span className="font-mono-num font-bold">{formatINR(o.total_paise, settings.currencySymbol)}</span>
                    </div>
                  </div>
                  <div className="text-xs text-[var(--ekta-muted)] space-y-1">
                    {o.items?.map((it) => (
                      <div key={it.id}>{it.product_name_snapshot} ({it.variant_label_snapshot}) × {it.quantity}</div>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Link to={`/order-confirmation/${o.order_number}?email=${encodeURIComponent(o.customer_email)}`} className="btn-outline-brand px-4 py-1.5 text-xs font-semibold">
                      View / Invoice
                    </Link>
                    <Link to={`/track-order?order=${o.order_number}`} className="btn-outline-brand px-4 py-1.5 text-xs font-semibold">Track</Link>
                    {o.items && o.items.some((i) => i.variant_id) && (
                      <button
                        onClick={() => bulkAddToCart(o.items!.filter((i) => i.variant_id).map((i) => ({ variant_id: i.variant_id!, quantity: i.quantity })), true)}
                        className="btn-brand px-4 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        Reorder
                      </button>
                    )}
                    {meta?.cancellableByCustomer && (
                      <button
                        onClick={async () => {
                          if (!confirm('Cancel this order?')) return;
                          try {
                            await api(`/api/auth/orders/${o.order_number}/cancel`, { method: 'POST', body: JSON.stringify({}) });
                            toast('Order cancelled');
                            loadData();
                          } catch (err) {
                            toast(err instanceof Error ? err.message : 'Unable to cancel', 'error');
                          }
                        }}
                        className="text-xs font-semibold text-[#C8372D] hover:underline px-2 cursor-pointer"
                      >
                        Cancel Order
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'addresses' && (
        <div className="space-y-4">
          <button onClick={() => setShowAddrForm((v) => !v)} className="btn-brand px-5 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <Plus className="h-4 w-4" /> Add New Address
          </button>
          {showAddrForm && (
            <form
              className="surface-card p-6 grid sm:grid-cols-2 gap-3"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await api('/api/auth/addresses', { method: 'POST', body: JSON.stringify(addrForm) });
                  toast('Address saved');
                  setShowAddrForm(false);
                  loadData();
                } catch (err) {
                  toast(err instanceof Error ? err.message : 'Error saving address', 'error');
                }
              }}
            >
              <input required placeholder="Label (Home / Office)" value={addrForm.label} onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-2.5 text-sm" />
              <input required placeholder="Recipient Name" value={addrForm.recipient_name} onChange={(e) => setAddrForm({ ...addrForm, recipient_name: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-2.5 text-sm" />
              <input required placeholder="Mobile Number" value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-2.5 text-sm" />
              <input required placeholder="Address Line" value={addrForm.address_line1} onChange={(e) => setAddrForm({ ...addrForm, address_line1: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-2.5 text-sm" />
              <input required placeholder="City" value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-2.5 text-sm" />
              <select value={addrForm.state} onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-2.5 text-sm">
                {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <input required placeholder="6-digit PIN" value={addrForm.pincode} onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-2.5 text-sm" />
              <button type="submit" className="btn-brand py-2.5 text-sm font-semibold cursor-pointer">Save Address</button>
            </form>
          )}
          <div className="grid sm:grid-cols-2 gap-4">
            {addresses.map((a) => (
              <div key={a.id} className="surface-card p-5 flex justify-between gap-3">
                <div className="text-sm space-y-1">
                  <div className="font-bold">{a.label} {a.is_default === 1 && <span className="text-[10px] rounded-full bg-[#E8F3EA] text-[#2F5D3A] px-2 py-0.5 ml-1">Default</span>}</div>
                  <div>{a.recipient_name} • {a.phone}</div>
                  <div className="text-[var(--ekta-muted)]">{a.address_line1}, {a.city}, {a.state} – {a.pincode}</div>
                </div>
                <button
                  onClick={async () => {
                    await api(`/api/auth/addresses/${a.id}`, { method: 'DELETE' });
                    loadData();
                  }}
                  className="text-[#C8372D] p-1 self-start cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <form
          className="surface-card p-6 max-w-lg space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const res = await api<{ user: any }>('/api/auth/profile', { method: 'PATCH', body: JSON.stringify(profile) });
              setUser(res.user);
              toast('Profile updated');
            } catch (err) {
              toast(err instanceof Error ? err.message : 'Update failed', 'error');
            }
          }}
        >
          <input required value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} placeholder="Full Name" className="w-full rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm" />
          <input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="Mobile Number" className="w-full rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm" />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={profile.marketing_opt_in} onChange={(e) => setProfile({ ...profile, marketing_opt_in: e.target.checked })} className="accent-[#C8372D]" /> Email recipes & offers</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={profile.whatsapp_opt_in} onChange={(e) => setProfile({ ...profile, whatsapp_opt_in: e.target.checked })} className="accent-[#C8372D]" /> Order updates on WhatsApp (when enabled)</label>
          <button type="submit" className="btn-brand px-6 py-2.5 text-sm font-semibold cursor-pointer">Save Changes</button>
        </form>
      )}
    </div>
  );
}
