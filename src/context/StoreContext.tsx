import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_SETTINGS, DEFAULT_THEME } from '../shared/constants';
import type {
  CartSummary,
  Category,
  CustomerUser,
  NavItem,
  PastaMood,
  Product,
  ProductLine,
  SiteSettings,
  ThemeConfig,
} from '../shared/types';
import { api, trackEvent } from '../lib/api';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface PaymentAvailability {
  codEnabled: boolean;
  razorpayEnabled: boolean;
  upiEnabled: boolean;
  razorpayKeyId: string | null;
}

interface StoreContextValue {
  theme: ThemeConfig;
  settings: SiteSettings;
  navigation: NavItem[];
  productLines: ProductLine[];
  categories: Category[];
  moods: PastaMood[];
  payments: PaymentAvailability;
  needsAdminSetup: boolean;
  bootstrapped: boolean;
  user: CustomerUser | null;
  cart: CartSummary | null;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (p: Product | null) => void;
  wishlistIds: Set<number>;
  addToCart: (variantId: number, qty?: number, productName?: string, openDrawer?: boolean) => Promise<void>;
  bulkAddToCart: (items: Array<{ variant_id: number; quantity: number }>, openDrawer?: boolean) => Promise<void>;
  updateCartItem: (itemId: number, payload: { quantity?: number; saved_for_later?: boolean }) => Promise<void>;
  removeCartItem: (itemId: number) => Promise<void>;
  applyCoupon: (code: string) => Promise<boolean>;
  removeCoupon: () => Promise<void>;
  refreshCart: () => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshBootstrap: (preview?: boolean) => Promise<void>;
  toggleWishlist: (productId: number) => Promise<void>;
  toast: (message: string, type?: Toast['type']) => void;
  setUser: (u: CustomerUser | null) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function applyThemeCss(theme: ThemeConfig) {
  const root = document.documentElement;
  root.style.setProperty('--ekta-primary', theme.primaryColor);
  root.style.setProperty('--ekta-secondary', theme.secondaryColor);
  root.style.setProperty('--ekta-accent', theme.accentColor);
  root.style.setProperty('--ekta-bg', theme.mode === 'warm-dark' ? '#1E1713' : theme.backgroundColor);
  root.style.setProperty('--ekta-surface', theme.mode === 'warm-dark' ? '#2A201A' : theme.surfaceColor);
  root.style.setProperty('--ekta-ink', theme.mode === 'warm-dark' ? '#FAF3E7' : theme.textColor);
  root.style.setProperty('--ekta-border', theme.mode === 'warm-dark' ? '#3E3028' : '#E8DCC8');
  root.style.setProperty('--ekta-muted', theme.mode === 'warm-dark' ? '#C7B6A6' : '#665448');

  const radiusMap = { soft: '1.25rem', medium: '0.85rem', crisp: '0.35rem' };
  const btnMap = { pill: '9999px', rounded: '0.75rem', sharp: '0.25rem' };
  root.style.setProperty('--ekta-radius', radiusMap[theme.borderRadius] || '1.25rem');
  root.style.setProperty('--ekta-btn-radius', btnMap[theme.buttonStyle] || '9999px');
  root.style.setProperty('--ekta-font-display', `"${theme.headingFont}", Georgia, serif`);
  root.style.setProperty('--ekta-font-body', `"${theme.bodyFont}", -apple-system, sans-serif`);
  root.classList.toggle('no-motion', !theme.animationsEnabled);
  if (theme.faviconUrl) {
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = theme.faviconUrl;
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeConfig>(DEFAULT_THEME);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [navigation, setNavigation] = useState<NavItem[]>([]);
  const [productLines, setProductLines] = useState<ProductLine[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [moods, setMoods] = useState<PastaMood[]>([]);
  const [payments, setPayments] = useState<PaymentAvailability>({
    codEnabled: true,
    razorpayEnabled: false,
    upiEnabled: false,
    razorpayKeyId: null,
  });
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);
  const [bootstrapped, setBootstrapped] = useState(false);
  const [user, setUser] = useState<CustomerUser | null>(null);
  const [cart, setCart] = useState<CartSummary | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [wishlistIds, setWishlistIds] = useState<Set<number>>(new Set());
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((message: string, type: Toast['type'] = 'success') => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev.slice(-1), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2200);
  }, []);

  const refreshBootstrap = useCallback(async (preview = false) => {
    try {
      const data = await api<{
        theme: ThemeConfig;
        settings: SiteSettings;
        navigation: NavItem[];
        productLines?: ProductLine[];
        categories: Category[];
        moods: PastaMood[];
        payments: PaymentAvailability;
        needsAdminSetup: boolean;
      }>(`/api/bootstrap${preview ? '?preview=1' : ''}`);
      setTheme(data.theme);
      setSettings(data.settings);
      setNavigation(data.navigation);
      setProductLines(data.productLines || []);
      setCategories(data.categories);
      setMoods(data.moods);
      setPayments(data.payments);
      setNeedsAdminSetup(data.needsAdminSetup);
      applyThemeCss(data.theme);
    } catch {
      applyThemeCss(DEFAULT_THEME);
    } finally {
      setBootstrapped(true);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const data = await api<{ cart: CartSummary }>('/api/cart');
      setCart(data.cart);
    } catch {
      // ignore initial offline error
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    try {
      const data = await api<{ products: Product[] }>('/api/auth/wishlist');
      setWishlistIds(new Set(data.products.map((p) => p.id)));
    } catch {
      setWishlistIds(new Set());
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const data = await api<{ user: CustomerUser | null }>('/api/auth/me');
      setUser(data.user);
      if (data.user) {
        await refreshWishlist();
      } else {
        setWishlistIds(new Set());
      }
    } catch {
      setUser(null);
    }
  }, [refreshWishlist]);

  useEffect(() => {
    const isPreview = window.location.search.includes('preview=1');
    refreshBootstrap(isPreview);
    refreshCart();
    refreshUser();
  }, [refreshBootstrap, refreshCart, refreshUser]);

  const addToCart = useCallback(
    async (variantId: number, qty = 1, productName?: string, openDrawer = false) => {
      try {
        const data = await api<{ cart: CartSummary }>('/api/cart/items', {
          method: 'POST',
          body: JSON.stringify({ variant_id: variantId, quantity: qty }),
        });
        setCart(data.cart);
        trackEvent({ event_type: 'add_to_cart', entity_type: 'variant', entity_id: variantId, entity_name: productName });
        toast(productName ? `Added ${productName} to cart` : 'Added to cart', 'success');
        if (openDrawer) setCartOpen(true);
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Unable to add item', 'error');
      }
    },
    [toast]
  );

  const bulkAddToCart = useCallback(
    async (items: Array<{ variant_id: number; quantity: number }>, openDrawer = false) => {
      try {
        const data = await api<{ cart: CartSummary }>('/api/cart/items/bulk', {
          method: 'POST',
          body: JSON.stringify({ items }),
        });
        setCart(data.cart);
        toast('Added items to your cart!', 'success');
        if (openDrawer) setCartOpen(true);
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Unable to add items', 'error');
      }
    },
    [toast]
  );

  const updateCartItem = useCallback(
    async (itemId: number, payload: { quantity?: number; saved_for_later?: boolean }) => {
      try {
        const data = await api<{ cart: CartSummary }>(`/api/cart/items/${itemId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setCart(data.cart);
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Unable to update cart', 'error');
      }
    },
    [toast]
  );

  const removeCartItem = useCallback(
    async (itemId: number) => {
      try {
        const data = await api<{ cart: CartSummary }>(`/api/cart/items/${itemId}`, { method: 'DELETE' });
        setCart(data.cart);
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Unable to remove item', 'error');
      }
    },
    [toast]
  );

  const applyCoupon = useCallback(
    async (code: string) => {
      try {
        const data = await api<{ message?: string; cart: CartSummary }>('/api/cart/coupon', {
          method: 'POST',
          body: JSON.stringify({ code }),
        });
        setCart(data.cart);
        toast(data.message || `Coupon ${code.toUpperCase()} applied!`, 'success');
        return true;
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Coupon invalid', 'error');
        return false;
      }
    },
    [toast]
  );

  const removeCoupon = useCallback(async () => {
    try {
      const data = await api<{ cart: CartSummary }>('/api/cart/coupon', { method: 'DELETE' });
      setCart(data.cart);
    } catch {
      // ignore
    }
  }, []);

  const toggleWishlist = useCallback(
    async (productId: number) => {
      if (!user) {
        toast('Sign in to save favorites to your wishlist', 'info');
        return;
      }
      try {
        const data = await api<{ wishlisted: boolean }>(`/api/auth/wishlist/${productId}`, { method: 'POST' });
        setWishlistIds((prev) => {
          const next = new Set(prev);
          if (data.wishlisted) next.add(productId);
          else next.delete(productId);
          return next;
        });
        toast(data.wishlisted ? 'Saved to wishlist' : 'Removed from wishlist', 'success');
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Unable to update wishlist', 'error');
      }
    },
    [user, toast]
  );

  return (
    <StoreContext.Provider
      value={{
        theme,
        settings,
        navigation,
        productLines,
        categories,
        moods,
        payments,
        needsAdminSetup,
        bootstrapped,
        user,
        cart,
        cartOpen,
        setCartOpen,
        quickViewProduct,
        setQuickViewProduct,
        wishlistIds,
        addToCart,
        bulkAddToCart,
        updateCartItem,
        removeCartItem,
        applyCoupon,
        removeCoupon,
        refreshCart,
        refreshUser,
        refreshBootstrap,
        toggleWishlist,
        toast,
        setUser,
      }}
    >
      {children}
      {/* Toast Notifications */}
      <div className="no-print fixed bottom-24 sm:bottom-5 right-4 sm:right-5 left-4 sm:left-auto z-[120] flex flex-col gap-2 sm:max-w-sm sm:w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-2xl px-4 py-3 text-sm font-medium shadow-xl border backdrop-blur-md transition-all ${
              t.type === 'error'
                ? 'bg-[#9E2A22] text-white border-[#7C201A]'
                : t.type === 'info'
                ? 'bg-[#241A15] text-[#FAF5EB] border-[#3E3028]'
                : 'bg-[#2F5D3A] text-white border-[#244A2D]'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
