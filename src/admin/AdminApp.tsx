import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Boxes,
  ChefHat,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Navigation,
  Package,
  Palette,
  Settings,
  Shield,
  ShoppingCart,
  Star,
  Tag,
  Users,
  X,
} from 'lucide-react';
import type { AdminUser } from '../shared/types';
import { api } from '../lib/api';
import { useStore } from '../context/StoreContext';
import { AdminOverview, AdminAnalytics } from './OverviewAndAnalytics';
import { AdminCategories, AdminCustomers, AdminInventory, AdminOrders, AdminProductLines, AdminProducts, AdminReviews } from './CatalogAndOrders';
import { AdminMediaLibrary, AdminNavigation, AdminThemeCustomizer, AdminWebsiteBuilder } from './WebsiteBuilder';
import { AdminEnquiries, AdminMarketing, AdminRecipesAndMoods, AdminSettings, AdminStaffLogs } from './OperationsAndSettings';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'lines'
  | 'products'
  | 'categories'
  | 'inventory'
  | 'customers'
  | 'reviews'
  | 'builder'
  | 'theme'
  | 'navigation'
  | 'media'
  | 'recipes'
  | 'marketing'
  | 'enquiries'
  | 'analytics'
  | 'settings'
  | 'staff';

const NAV_ITEMS: Array<{ key: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; perm?: string }> = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard, perm: 'dashboard.view' },
  { key: 'orders', label: 'Orders', icon: ShoppingCart, perm: 'orders.view' },
  { key: 'lines', label: 'Product Lines', icon: Layers, perm: 'products.view' },
  { key: 'products', label: 'Products', icon: Package, perm: 'products.view' },
  { key: 'categories', label: 'Categories', icon: Layers, perm: 'products.view' },
  { key: 'inventory', label: 'Inventory', icon: Boxes, perm: 'products.view' },
  { key: 'customers', label: 'Customers', icon: Users, perm: 'customers.view' },
  { key: 'reviews', label: 'Reviews', icon: Star, perm: 'products.view' },
  { key: 'builder', label: 'Website Builder', icon: Layers, perm: 'content.manage' },
  { key: 'theme', label: 'Theme Customizer', icon: Palette, perm: 'content.manage' },
  { key: 'navigation', label: 'Navigation', icon: Navigation, perm: 'content.manage' },
  { key: 'media', label: 'Media Library', icon: ImageIcon, perm: 'content.manage' },
  { key: 'recipes', label: 'Recipes & Moods', icon: ChefHat, perm: 'content.manage' },
  { key: 'marketing', label: 'Marketing', icon: Tag, perm: 'marketing.manage' },
  { key: 'enquiries', label: 'B2B & Enquiries', icon: MessageSquare, perm: 'enquiries.manage' },
  { key: 'analytics', label: 'Analytics', icon: BarChart3, perm: 'analytics.view' },
  { key: 'settings', label: 'Settings', icon: Settings, perm: 'settings.manage' },
  { key: 'staff', label: 'Staff & Audit', icon: Shield, perm: 'admins.manage' },
];

export function AdminApp() {
  const { toast, theme } = useStore();
  const navigate = useNavigate();
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [requiresToken, setRequiresToken] = useState(false);
  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileOpen, setMobileOpen] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [setupForm, setSetupForm] = useState({ full_name: '', email: '', phone: '', password: '', setup_token: '' });
  const [busy, setBusy] = useState(false);

  const checkSession = async () => {
    setLoading(true);
    try {
      const setup = await api<{ needsSetup: boolean; requiresSetupToken: boolean }>('/api/admin/setup-status');
      setNeedsSetup(setup.needsSetup);
      setRequiresToken(setup.requiresSetupToken);
      if (!setup.needsSetup) {
        const me = await api<{ admin: AdminUser }>('/api/admin/me').catch(() => null);
        setAdmin(me?.admin ?? null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'Admin Portal | Ekta Food Products';
    checkSession();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center bg-[#F4EEE4] text-[#241A15]">
        <div className="text-sm font-medium animate-pulse">Loading Ekta Admin…</div>
      </div>
    );
  }

  if (needsSetup) {
    return (
      <div className="min-h-screen grid place-items-center bg-[#F4EEE4] p-4">
        <div className="w-full max-w-md bg-white rounded-3xl border border-[#E6DAC6] p-8 shadow-xl space-y-5">
          <div className="text-center">
            <img src={theme.logoUrl || '/images/ekta-logo-256.jpg'} alt={theme.brandName} className="h-14 w-14 rounded-full mx-auto mb-3 object-contain bg-white border border-[#E6DAC6] shadow-sm" />
            <h1 className="font-display text-3xl font-bold text-[#241A15]">First-Time Admin Setup</h1>
            <p className="text-xs text-[#665448] mt-1">
              Create your Super Admin account. Once created, this setup screen permanently locks.
            </p>
          </div>
          <form
            className="space-y-3.5"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                const res = await api<{ admin: AdminUser }>('/api/admin/setup', { method: 'POST', body: JSON.stringify(setupForm) });
                setAdmin(res.admin);
                setNeedsSetup(false);
                toast('Super Admin account created!');
              } catch (err) {
                toast(err instanceof Error ? err.message : 'Setup failed', 'error');
              } finally {
                setBusy(false);
              }
            }}
          >
            <input required placeholder="Full Name" value={setupForm.full_name} onChange={(e) => setSetupForm({ ...setupForm, full_name: e.target.value })} className="w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
            <input required type="email" placeholder="Admin Email" value={setupForm.email} onChange={(e) => setSetupForm({ ...setupForm, email: e.target.value })} className="w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
            <input placeholder="Phone (optional)" value={setupForm.phone} onChange={(e) => setSetupForm({ ...setupForm, phone: e.target.value })} className="w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
            <input required type="password" minLength={10} placeholder="Strong Password (min 10 chars)" value={setupForm.password} onChange={(e) => setSetupForm({ ...setupForm, password: e.target.value })} className="w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
            {requiresToken && (
              <input required placeholder="ADMIN_SETUP_TOKEN" value={setupForm.setup_token} onChange={(e) => setSetupForm({ ...setupForm, setup_token: e.target.value })} className="w-full rounded-xl border border-[#C8372D] bg-[#FDF5F3] px-4 py-3 text-sm outline-none" />
            )}
            <button disabled={busy} className="w-full rounded-full bg-[#C8372D] text-white py-3.5 text-sm font-semibold cursor-pointer">
              {busy ? 'Creating…' : 'Create Super Admin'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="min-h-screen grid place-items-center bg-[#F4EEE4] p-4">
        <div className="w-full max-w-md bg-white rounded-3xl border border-[#E6DAC6] p-8 shadow-xl space-y-5">
          <div className="text-center">
            <img src={theme.logoUrl || '/images/ekta-logo-256.jpg'} alt={theme.brandName} className="h-14 w-14 rounded-full mx-auto mb-3 object-contain bg-white border border-[#E6DAC6] shadow-sm" />
            <h1 className="font-display text-3xl font-bold text-[#241A15]">Ekta Store Admin</h1>
            <p className="text-xs text-[#665448] mt-1">Sign in to manage orders, products, CMS, and analytics.</p>
          </div>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                const res = await api<{ admin: AdminUser }>('/api/admin/login', { method: 'POST', body: JSON.stringify(loginForm) });
                setAdmin(res.admin);
                toast(`Welcome back, ${res.admin.full_name}`);
              } catch (err) {
                toast(err instanceof Error ? err.message : 'Login failed', 'error');
              } finally {
                setBusy(false);
              }
            }}
          >
            <input required type="email" placeholder="Admin Email" value={loginForm.email} onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} className="w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
            <input required type="password" placeholder="Password" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} className="w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
            <button disabled={busy} className="w-full rounded-full bg-[#C8372D] text-white py-3.5 text-sm font-semibold cursor-pointer">
              {busy ? 'Signing in…' : 'Sign In to Admin'}
            </button>
          </form>
          <div className="text-center">
            <Link to="/" className="text-xs text-[#665448] hover:underline">← Back to Storefront</Link>
          </div>
        </div>
      </div>
    );
  }

  const can = (perm?: string) => !perm || admin.role_slug === 'super_admin' || admin.permissions.includes(perm);
  const visibleNav = NAV_ITEMS.filter((i) => can(i.perm));

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#1F1612] text-[#F5ECDF]">
      <div className="p-5 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <img src={theme.logoUrl || '/images/ekta-logo-256.jpg'} alt={theme.brandName} className="h-9 w-9 rounded-full object-contain bg-white" />
          <div className="leading-none">
            <div className="font-display font-bold text-base">Ekta Admin</div>
            <div className="text-[10px] opacity-60 uppercase tracking-wider mt-0.5">{admin.role_name}</div>
          </div>
        </div>
        <button onClick={() => setMobileOpen(false)} className="lg:hidden p-1"><X className="h-5 w-5" /></button>
      </div>
      <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              onClick={() => { setTab(item.key); setMobileOpen(false); }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                active ? 'bg-[#C8372D] text-white' : 'text-[#F5ECDF]/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
      <div className="p-4 border-t border-white/10 space-y-2">
        <Link to="/" target="_blank" className="flex items-center justify-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 py-2 text-xs font-semibold">
          View Storefront <ExternalLink className="h-3.5 w-3.5" />
        </Link>
        <button
          onClick={async () => {
            await api('/api/admin/logout', { method: 'POST' });
            setAdmin(null);
            navigate('/admin');
          }}
          className="w-full flex items-center justify-center gap-1.5 py-2 text-xs opacity-75 hover:opacity-100 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign Out ({admin.full_name.split(' ')[0]})
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4EEE4] text-[#241A15]">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-64 h-full">{sidebarContent}</div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-30 h-14 bg-white/90 backdrop-blur-md border-b border-[#E6DAC6] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="lg:hidden p-1.5 rounded-lg hover:bg-[#F3E9D8]" aria-label="Menu">
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-lg font-bold capitalize">
              {NAV_ITEMS.find((n) => n.key === tab)?.label || 'Admin'}
            </h1>
          </div>
          <span className="text-xs text-[#665448] hidden sm:inline">{admin.email}</span>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 flex-1">
          {tab === 'overview' && <AdminOverview onNavigate={(t) => setTab(t as AdminTab)} />}
          {tab === 'orders' && <AdminOrders />}
          {tab === 'lines' && <AdminProductLines />}
          {tab === 'products' && <AdminProducts />}
          {tab === 'categories' && <AdminCategories />}
          {tab === 'inventory' && <AdminInventory />}
          {tab === 'customers' && <AdminCustomers />}
          {tab === 'reviews' && <AdminReviews />}
          {tab === 'builder' && <AdminWebsiteBuilder />}
          {tab === 'theme' && <AdminThemeCustomizer />}
          {tab === 'navigation' && <AdminNavigation />}
          {tab === 'media' && <AdminMediaLibrary />}
          {tab === 'recipes' && <AdminRecipesAndMoods />}
          {tab === 'marketing' && <AdminMarketing />}
          {tab === 'enquiries' && <AdminEnquiries />}
          {tab === 'analytics' && <AdminAnalytics />}
          {tab === 'settings' && <AdminSettings />}
          {tab === 'staff' && <AdminStaffLogs />}
        </main>
      </div>
    </div>
  );
}
