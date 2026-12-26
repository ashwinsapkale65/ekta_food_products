import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Heart,
  Menu,
  MessageCircle,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  User,
  X,
  Truck,
  Sparkles,
  CheckCircle2,
  Tag,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { discountPercent, formatINR } from '../shared/money';
import { buildWhatsAppUrl } from '../shared/whatsapp';
import { trackEvent } from '../lib/api';

function QuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, addToCart, settings } = useStore();
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (quickViewProduct) {
      const def = quickViewProduct.variants.find((v) => v.is_default === 1) || quickViewProduct.variants[0];
      setSelectedVariantId(def?.id ?? null);
      setQty(1);
    }
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;
  const variant = quickViewProduct.variants.find((v) => v.id === selectedVariantId) || quickViewProduct.variants[0];
  if (!variant) return null;
  const off = discountPercent(variant.mrp_paise, variant.sale_price_paise);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#241A15]/60 backdrop-blur-sm" onClick={() => setQuickViewProduct(null)}>
      <div
        className="relative w-full max-w-2xl rounded-3xl bg-[var(--ekta-surface)] border border-[var(--ekta-border)] overflow-hidden shadow-2xl grid sm:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={() => setQuickViewProduct(null)}
          className="absolute top-3 right-3 z-10 h-9 w-9 rounded-full bg-white/90 text-[#241A15] flex items-center justify-center shadow cursor-pointer"
          aria-label="Close quick view"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="aspect-square bg-[#F3E9D8]">
          <img src={quickViewProduct.primary_image || '/images/cat-penne.jpg'} alt={quickViewProduct.name} className="w-full h-full object-cover" />
        </div>
        <div className="p-6 flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ekta-secondary)]">{quickViewProduct.category_name}</p>
            <h3 className="font-display text-2xl font-bold mt-1">{quickViewProduct.name}</h3>
            <p className="text-sm text-[var(--ekta-muted)] mt-2 line-clamp-3">{quickViewProduct.short_description}</p>
            <div className="mt-4 flex items-baseline gap-2.5">
              <span className="font-mono-num text-2xl font-bold">{formatINR(variant.sale_price_paise, settings.currencySymbol)}</span>
              {variant.mrp_paise > variant.sale_price_paise && (
                <>
                  <span className="font-mono-num text-sm text-[var(--ekta-muted)] line-through">{formatINR(variant.mrp_paise, settings.currencySymbol)}</span>
                  <span className="text-xs font-bold text-[#C8372D]">{off}% OFF</span>
                </>
              )}
            </div>
            <div className="mt-4">
              <p className="text-xs font-semibold text-[var(--ekta-muted)] mb-2">Pack Size</p>
              <div className="flex flex-wrap gap-2">
                {quickViewProduct.variants.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border cursor-pointer ${
                      v.id === variant.id ? 'bg-[#241A15] text-white border-[#241A15]' : 'border-[var(--ekta-border)]'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-3">
              <div className="flex items-center rounded-full border border-[var(--ekta-border)]">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="p-2.5 cursor-pointer" aria-label="Decrease quantity"><Minus className="h-3.5 w-3.5" /></button>
                <span className="w-8 text-center text-sm font-semibold">{qty}</span>
                <button onClick={() => setQty((q) => Math.min(Math.max(1, variant.available_qty), q + 1))} className="p-2.5 cursor-pointer" aria-label="Increase quantity"><Plus className="h-3.5 w-3.5" /></button>
              </div>
              <button
                disabled={variant.available_qty < 1}
                onClick={async () => {
                  await addToCart(variant.id, qty, quickViewProduct.name, false);
                  setQuickViewProduct(null);
                }}
                className="btn-brand flex-1 py-3 px-5 text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                {variant.available_qty > 0 ? 'Add to Cart' : 'Out of Stock'}
              </button>
            </div>
            <Link
              to={`/product/${quickViewProduct.slug}`}
              onClick={() => setQuickViewProduct(null)}
              className="text-center text-xs font-semibold underline underline-offset-4 text-[var(--ekta-muted)] hover:text-[var(--ekta-primary)]"
            >
              View Full Product Details →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function MiniCartDrawer() {
  const { cart, cartOpen, setCartOpen, updateCartItem, removeCartItem, applyCoupon, removeCoupon, settings } = useStore();
  const [couponInput, setCouponInput] = useState('');

  if (!cartOpen) return null;
  const threshold = cart?.free_shipping_threshold_paise || settings.freeShippingThresholdPaise;
  const remaining = cart?.amount_to_free_shipping_paise ?? threshold;
  const progress = threshold > 0 ? Math.min(100, Math.round(((threshold - remaining) / threshold) * 100)) : 100;

  return (
    <div className="fixed inset-0 z-[110] flex justify-end bg-[#241A15]/50 backdrop-blur-[2px]" onClick={() => setCartOpen(false)}>
      <aside
        className="w-full max-w-md bg-[var(--ekta-surface)] h-full shadow-2xl flex flex-col border-l border-[var(--ekta-border)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--ekta-border)]">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[var(--ekta-primary)]" />
            <h2 className="font-display text-xl font-bold">Your Cart</h2>
            <span className="rounded-full bg-[#F3E9D8] px-2.5 py-0.5 text-xs font-semibold">{cart?.item_count ?? 0}</span>
          </div>
          <button onClick={() => setCartOpen(false)} className="h-9 w-9 rounded-full hover:bg-[#F3E9D8] flex items-center justify-center cursor-pointer" aria-label="Close cart">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free shipping indicator */}
        {cart && cart.items.length > 0 && (
          <div className="px-5 py-3 bg-[#F6EEE0] border-b border-[var(--ekta-border)]">
            <div className="flex items-center gap-2 text-xs font-medium text-[#241A15]">
              <Truck className="h-4 w-4 text-[var(--ekta-secondary)] shrink-0" />
              {remaining <= 0 ? (
                <span className="text-[var(--ekta-secondary)] font-semibold">Yay! You unlocked free standard delivery.</span>
              ) : (
                <span>
                  Add <strong>{formatINR(remaining, settings.currencySymbol)}</strong> more for <strong>free delivery</strong>!
                </span>
              )}
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-[#E3D5BD] overflow-hidden">
              <div className="h-full rounded-full bg-[var(--ekta-secondary)] transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {!cart || cart.items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="text-5xl mb-3">🍝</div>
              <h3 className="font-display text-xl font-semibold">Your bag is feeling hungry</h3>
              <p className="text-sm text-[var(--ekta-muted)] mt-1 max-w-[240px]">Explore our food lines, snacks, and combo boxes to fill it up.</p>
              <Link to="/shop" onClick={() => setCartOpen(false)} className="btn-brand mt-5 px-6 py-2.5 text-sm font-semibold">
                Explore Products
              </Link>
            </div>
          ) : (
            cart.items.map((item) => (
              <div key={item.id} className="flex gap-3 p-3 rounded-2xl bg-[#FAF5EB] border border-[var(--ekta-border)]">
                <img src={item.image_url || '/images/cat-penne.jpg'} alt={item.product_name} className="w-20 h-20 rounded-xl object-cover shrink-0 bg-[#EADCC8]" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link to={`/product/${item.product_slug}`} onClick={() => setCartOpen(false)} className="font-semibold text-sm leading-snug hover:text-[var(--ekta-primary)] truncate">
                      {item.product_name}
                    </Link>
                    <button onClick={() => removeCartItem(item.id)} className="text-[var(--ekta-muted)] hover:text-[#C8372D] p-1 cursor-pointer" aria-label="Remove item">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-[var(--ekta-muted)]">{item.variant_label}</p>
                  {item.quantity > item.available_qty && (
                    <p className="text-[11px] font-semibold text-[#C8372D] mt-0.5">Only {item.available_qty} left in stock</p>
                  )}
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center rounded-full bg-white border border-[var(--ekta-border)]">
                      <button
                        onClick={() => (item.quantity <= 1 ? removeCartItem(item.id) : updateCartItem(item.id, { quantity: item.quantity - 1 }))}
                        className="p-1.5 cursor-pointer"
                        aria-label="Decrease"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold">{item.quantity}</span>
                      <button
                        onClick={() => updateCartItem(item.id, { quantity: item.quantity + 1 })}
                        className="p-1.5 cursor-pointer"
                        aria-label="Increase"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="font-mono-num text-sm font-bold">{formatINR(item.line_total_paise, settings.currencySymbol)}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart && cart.items.length > 0 && (
          <div className="p-5 border-t border-[var(--ekta-border)] bg-[#FFFDF9] space-y-3">
            {cart.coupon_code && !cart.coupon_error ? (
              <div className="flex items-center justify-between rounded-xl bg-[#E8F3EA] px-3 py-2 text-xs text-[#2F5D3A]">
                <span className="flex items-center gap-1.5 font-semibold"><CheckCircle2 className="h-3.5 w-3.5" /> {cart.coupon_code} applied</span>
                <button onClick={removeCoupon} className="underline cursor-pointer">Remove</button>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!couponInput.trim()) return;
                  if (await applyCoupon(couponInput.trim())) setCouponInput('');
                }}
                className="flex gap-2"
              >
                <div className="relative flex-1">
                  <Tag className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ekta-muted)]" />
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Enter coupon code"
                    className="w-full rounded-full border border-[var(--ekta-border)] bg-[#FAF5EB] pl-8 pr-3 py-2 text-xs outline-none focus:border-[var(--ekta-primary)]"
                  />
                </div>
                <button type="submit" className="rounded-full bg-[#241A15] text-white px-4 py-2 text-xs font-semibold cursor-pointer">Apply</button>
              </form>
            )}
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-[var(--ekta-muted)]">
                <span>Subtotal</span>
                <span className="font-mono-num">{formatINR(cart.subtotal_paise, settings.currencySymbol)}</span>
              </div>
              {cart.discount_paise > 0 && (
                <div className="flex justify-between text-[var(--ekta-secondary)] font-medium">
                  <span>Discount</span>
                  <span className="font-mono-num">−{formatINR(cart.discount_paise, settings.currencySymbol)}</span>
                </div>
              )}
              <div className="flex justify-between text-[var(--ekta-muted)]">
                <span>Shipping</span>
                <span className="font-mono-num">{cart.shipping_paise === 0 ? 'FREE' : formatINR(cart.shipping_paise, settings.currencySymbol)}</span>
              </div>
              <div className="flex justify-between font-bold text-base pt-2 border-t border-[var(--ekta-border)]">
                <span>Estimated Total</span>
                <span className="font-mono-num">{formatINR(cart.total_paise, settings.currencySymbol)}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Link to="/cart" onClick={() => setCartOpen(false)} className="btn-outline-brand text-center py-2.5 text-sm font-semibold">
                View Cart
              </Link>
              <Link to="/checkout" onClick={() => setCartOpen(false)} className="btn-brand text-center py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-1.5">
                Checkout <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

export function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const { theme, settings, navigation, cart, setCartOpen, user, wishlistIds, bootstrapped } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const isProductPage = location.pathname.startsWith('/product/');
  const hideMobileCartBar =
    isProductPage ||
    location.pathname.startsWith('/cart') ||
    location.pathname.startsWith('/checkout') ||
    location.pathname.startsWith('/order-confirmation') ||
    location.pathname.startsWith('/admin');
  const showMobileCartBar = !hideMobileCartBar && Boolean(cart && cart.item_count > 0);
  const mobileBarActive = showMobileCartBar || isProductPage;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    setMobileMenuOpen(false);
    trackEvent({ event_type: 'page_view', path: location.pathname });
  }, [location.pathname]);

  const headerNav = navigation.filter((n) => n.location === 'header');
  const footerShop = navigation.filter((n) => n.location === 'footer_shop');
  const footerCompany = navigation.filter((n) => n.location === 'footer_company');
  const footerLegal = navigation.filter((n) => n.location === 'footer_legal');

  if (bootstrapped && settings.maintenanceMode && !location.search.includes('preview=1')) {
    return (
      <div className="min-h-screen grid place-items-center bg-[var(--ekta-bg)] p-6 text-center">
        <div className="max-w-lg surface-card p-10 shadow-xl">
          <div className="text-5xl mb-4">🍝</div>
          <h1 className="font-display text-3xl font-bold text-[var(--ekta-primary)]">{theme.brandName}</h1>
          <p className="mt-3 text-[var(--ekta-muted)] leading-relaxed">{settings.maintenanceMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--ekta-bg)] text-[var(--ekta-ink)]">
      {/* Announcement Bar */}
      {theme.announcementEnabled && theme.announcementText && (
        <div
          className="no-print text-center px-4 py-2 text-xs font-medium text-[#FAF5EB] tracking-wide"
          style={{ backgroundColor: theme.announcementBg || '#241A15' }}
        >
          <Link to={theme.announcementUrl || '/offers'} className="hover:underline inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#D99B26] shrink-0" />
            <span>{theme.announcementText}</span>
          </Link>
        </div>
      )}

      {/* Header */}
      <header className="no-print sticky top-0 z-50 border-b border-[var(--ekta-border)]/80 bg-[var(--ekta-bg)]/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-2.5 sm:px-6 lg:px-8 h-14 sm:h-[72px] flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden h-9 w-9 sm:h-10 sm:w-10 shrink-0 rounded-full hover:bg-[#EDE2D0] flex items-center justify-center cursor-pointer"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link to="/" className="flex items-center gap-2 sm:gap-2.5 group min-w-0">
              <img src={theme.logoUrl || '/images/ekta-logo-256.jpg'} alt={theme.brandName} className="h-9 sm:h-10 w-auto max-w-[110px] shrink-0 rounded-full bg-white object-contain shadow-sm ring-1 ring-[#E8DCC8] transition-transform group-hover:scale-105" />
              <div className="leading-none min-w-0">
                <span className="font-display text-[14px] min-[400px]:text-[16px] sm:text-xl font-bold tracking-tight block truncate">{theme.brandName}</span>
                <span className="hidden sm:block text-[10px] tracking-[0.14em] uppercase text-[var(--ekta-muted)] mt-0.5 truncate">
                  Every Shape. Every Taste.
                </span>
              </div>
            </Link>
          </div>

          <nav className="hidden lg:flex items-center gap-6 shrink-0">
            {headerNav.map((item) => (
              <Link
                key={item.id}
                to={item.url}
                className={`text-sm font-medium transition-colors hover:text-[var(--ekta-primary)] ${
                  location.pathname === item.url ? 'text-[var(--ekta-primary)] font-semibold' : 'text-[var(--ekta-ink)]/85'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-0.5 sm:gap-2 shrink-0">
            <button
              onClick={() => setSearchOpen((v) => !v)}
              className="h-9 w-9 sm:h-10 sm:w-10 rounded-full hover:bg-[#EDE2D0] flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Search products"
            >
              <Search className="h-[17px] w-[17px] sm:h-[18px] sm:w-[18px]" />
            </button>
            <Link
              to="/wishlist"
              className="hidden sm:flex relative h-10 w-10 rounded-full hover:bg-[#EDE2D0] items-center justify-center transition-colors"
              aria-label="Wishlist"
            >
              <Heart className="h-[18px] w-[18px]" />
              {wishlistIds.size > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[var(--ekta-primary)]" />
              )}
            </Link>
            <Link
              to={user ? '/account' : '/login'}
              className="h-9 w-9 sm:h-10 sm:w-10 rounded-full hover:bg-[#EDE2D0] flex items-center justify-center transition-colors"
              aria-label={user ? 'Customer Account' : 'Sign in'}
            >
              <User className="h-[17px] w-[17px] sm:h-[18px] sm:w-[18px]" />
            </Link>
            <button
              onClick={() => setCartOpen(true)}
              className="relative btn-brand inline-flex items-center gap-1.5 sm:gap-2 h-9 px-2.5 sm:h-10 sm:px-4 text-sm font-semibold cursor-pointer shrink-0"
              aria-label="Open cart"
            >
              <ShoppingBag className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Cart</span>
              <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[11px] font-mono-num leading-none">
                {cart?.item_count ?? 0}
              </span>
            </button>
          </div>
        </div>

        {/* Inline search bar */}
        {searchOpen && (
          <div className="border-t border-[var(--ekta-border)] bg-[var(--ekta-surface)] px-4 py-3">
            <form
              className="mx-auto max-w-2xl flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!searchQuery.trim()) return;
                trackEvent({ event_type: 'search', search_query: searchQuery.trim() });
                setSearchOpen(false);
                navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
              }}
            >
              <Search className="h-4 w-4 text-[var(--ekta-muted)] shrink-0" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, flavors, combos..."
                className="flex-1 bg-transparent text-sm outline-none py-1"
              />
              <button type="submit" className="btn-brand px-4 py-1.5 text-xs font-semibold cursor-pointer">Search</button>
              <button type="button" onClick={() => setSearchOpen(false)} className="p-1.5 text-[var(--ekta-muted)] cursor-pointer"><X className="h-4 w-4" /></button>
            </form>
          </div>
        )}

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[var(--ekta-border)] bg-[var(--ekta-surface)] px-4 py-4 space-y-1">
            {headerNav.map((item) => (
              <Link
                key={item.id}
                to={item.url}
                className="block rounded-xl px-3 py-2.5 text-base font-medium hover:bg-[#F3E9D8]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/wishlist"
              className="flex items-center justify-between rounded-xl px-3 py-2.5 text-base font-medium hover:bg-[#F3E9D8]"
            >
              <span className="inline-flex items-center gap-2"><Heart className="h-4 w-4" /> Wishlist</span>
              {wishlistIds.size > 0 && (
                <span className="rounded-full bg-[var(--ekta-primary)] text-white px-2 py-0.5 text-xs font-bold">{wishlistIds.size}</span>
              )}
            </Link>
            <div className="pt-2 border-t border-[var(--ekta-border)] flex gap-2">
              <Link to={user ? '/account' : '/login'} className="btn-outline-brand flex-1 text-center py-2 text-sm font-semibold">
                {user ? 'My Account' : 'Sign In'}
              </Link>
              <Link to="/distributors" className="btn-brand flex-1 text-center py-2 text-sm font-semibold">
                Distributors
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Main content */}
      <main className="flex-1">{children}</main>

      {/* Demo mode transparent disclaimer */}
      {settings.demoDisclaimerEnabled && (
        <div className="no-print border-t border-[#E6C993] bg-[#FDF5E3] px-4 py-2.5 text-center text-xs text-[#6B4A14]">
          {settings.demoDisclaimerText}
        </div>
      )}

      {/* Footer */}
      <footer
        className={`no-print ${mobileBarActive ? 'pb-20 sm:pb-0' : ''} ${
          theme.footerStyle === 'warm-cream'
            ? 'bg-[#F2E7D3] text-[#241A15] border-t border-[#E3D4BC]'
            : 'bg-[#1F1612] text-[#F5ECDF]'
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center gap-3">
              <img src={theme.logoUrl || '/images/ekta-logo-256.jpg'} alt={theme.brandName} className="h-12 w-auto max-w-[120px] rounded-full bg-white object-contain shadow-sm" />
              <div>
                <div className="font-display text-2xl font-bold leading-tight">{theme.brandName}</div>
                <div className="text-xs opacity-75">{theme.tagline}</div>
              </div>
            </Link>
            <p className="text-sm opacity-75 max-w-sm leading-relaxed">
              Bringing delicious food products to Indian kitchens — from pasta to snacks, combos, and warm family moments.
            </p>
            <div className="text-xs opacity-75 space-y-1">
              <div>{settings.businessHours}</div>
              <div>{settings.email} • {settings.phone}</div>
              {settings.fssaiNumber && <div>FSSAI: {settings.fssaiNumber}</div>}
              {settings.gstNumber && <div>GSTIN: {settings.gstNumber}</div>}
            </div>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider opacity-65 mb-4">Shop</h4>
            <ul className="space-y-2.5 text-sm">
              {footerShop.map((i) => (
                <li key={i.id}>
                  <Link to={i.url} className="opacity-85 hover:opacity-100 hover:underline underline-offset-4">{i.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider opacity-65 mb-4">Company</h4>
            <ul className="space-y-2.5 text-sm">
              {footerCompany.map((i) => (
                <li key={i.id}>
                  <Link to={i.url} className="opacity-85 hover:opacity-100 hover:underline underline-offset-4">{i.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider opacity-65 mb-4">Policies</h4>
            <ul className="space-y-2.5 text-sm">
              {footerLegal.map((i) => (
                <li key={i.id}>
                  <Link to={i.url} className="opacity-85 hover:opacity-100 hover:underline underline-offset-4">{i.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="border-t border-current/10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs opacity-65">
            <span>© {new Date().getFullYear()} {settings.businessName}. All rights reserved.</span>
            <Link to="/admin" className="hover:opacity-100 underline underline-offset-2">Store Admin</Link>
          </div>
        </div>
      </footer>

      <MiniCartDrawer />
      <QuickViewModal />

      {/* Sticky Mobile Cart Bar — lets shoppers add multiple items freely before reviewing cart */}
      {showMobileCartBar && cart && (
        <div className="no-print sm:hidden fixed inset-x-3 bottom-3 z-40">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="w-full flex items-center justify-between gap-3 rounded-2xl bg-[#241A15] text-[#FAF5EB] px-4 py-3 shadow-2xl border border-white/10 active:scale-[0.99] transition-transform cursor-pointer"
          >
            <div className="text-left min-w-0">
              <div className="flex items-center gap-2 text-sm font-bold leading-tight">
                <span>
                  {cart.item_count} {cart.item_count === 1 ? 'item' : 'items'}
                </span>
                <span className="opacity-40">•</span>
                <span className="font-mono-num">{formatINR(cart.total_paise, settings.currencySymbol)}</span>
              </div>
              <div className="text-[11px] text-[#E6D6BE] truncate mt-0.5">
                {cart.amount_to_free_shipping_paise <= 0
                  ? 'Free delivery unlocked!'
                  : `Add ${formatINR(cart.amount_to_free_shipping_paise, settings.currencySymbol)} more for free delivery`}
              </div>
            </div>
            <span className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[var(--ekta-primary)] text-white px-3.5 py-2 text-xs font-bold">
              View Cart <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>
        </div>
      )}

      {(() => {
        const waUrl = buildWhatsAppUrl(
          settings.whatsapp,
          `Hello ${settings.businessName}! I have a question about your products.`
        );
        return waUrl ? (
          <a
            href={waUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="Chat on WhatsApp"
            className={`no-print fixed left-4 sm:left-5 z-40 h-12 w-12 rounded-full bg-[#25D366] hover:bg-[#1FB858] text-white shadow-lg flex items-center justify-center transition-all hover:scale-105 ${
              mobileBarActive ? 'bottom-24 sm:bottom-5' : 'bottom-5'
            }`}
          >
            <MessageCircle className="h-6 w-6" />
          </a>
        ) : null;
      })()}
    </div>
  );
}
