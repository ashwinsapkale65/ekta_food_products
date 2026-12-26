import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Tag, ArrowRight } from 'lucide-react';
import type { Product } from '../shared/types';
import { api } from '../lib/api';
import { formatINR } from '../shared/money';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

export function OffersPage() {
  const { toast, applyCoupon, settings } = useStore();
  const [data, setData] = useState<{ promotions: any[]; coupons: any[]; combos: Product[] }>({
    promotions: [],
    coupons: [],
    combos: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Offers & Combos | Ekta Food Products';
    api<{ promotions: any[]; coupons: any[]; combos: Product[] }>('/api/offers')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-14">
      <div className="text-center max-w-2xl mx-auto">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--ekta-primary)]">Savings & Bundles</p>
        <h1 className="font-display text-4xl sm:text-6xl font-bold mt-2">Offers & Combo Packs</h1>
        <p className="text-[var(--ekta-muted)] mt-3">Save more on family pasta boxes, festival deals, and coupon codes.</p>
      </div>

      {data.coupons.length > 0 && (
        <section>
          <h2 className="font-display text-3xl font-bold mb-6">Active Coupon Codes</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {data.coupons.map((c) => (
              <div key={c.code} className="surface-card p-6 border-dashed border-2 border-[var(--ekta-primary)]/40 flex flex-col">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C8372D]/10 text-[#C8372D] px-3 py-1 text-xs font-mono-num font-bold">
                    <Tag className="h-3.5 w-3.5" /> {c.code}
                  </span>
                  <span className="text-xs font-semibold text-[var(--ekta-secondary)]">
                    {c.discount_type === 'free_shipping'
                      ? 'FREE SHIPPING'
                      : c.discount_type === 'percentage'
                      ? `${c.discount_value / 100}% OFF`
                      : `${formatINR(c.discount_value, settings.currencySymbol)} OFF`}
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold mt-4">{c.title}</h3>
                <p className="text-sm text-[var(--ekta-muted)] mt-1 flex-1">{c.description}</p>
                {c.min_order_paise > 0 && (
                  <p className="text-xs text-[var(--ekta-muted)] mt-2">Min order: {formatINR(c.min_order_paise, settings.currencySymbol)}</p>
                )}
                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(c.code);
                      toast(`Copied ${c.code}`);
                    }}
                    className="btn-outline-brand flex-1 py-2 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </button>
                  <button
                    onClick={() => applyCoupon(c.code)}
                    className="btn-brand flex-1 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Apply to Cart
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {data.promotions.length > 0 && (
        <section className="grid md:grid-cols-2 gap-6">
          {data.promotions.map((p) => (
            <div key={p.id} className="surface-card overflow-hidden grid sm:grid-cols-2">
              <img src={p.image_url || '/images/cat-combo.jpg'} alt={p.title} className="w-full h-56 sm:h-full object-cover" />
              <div className="p-6 flex flex-col justify-center">
                {p.badge_text && <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ekta-primary)]">{p.badge_text}</span>}
                <h3 className="font-display text-2xl font-bold mt-1">{p.title}</h3>
                <p className="text-sm text-[var(--ekta-muted)] mt-2">{p.subtitle}</p>
                <Link to={p.cta_url || '/shop'} className="btn-brand mt-5 px-5 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 self-start">
                  {p.cta_label || 'Shop Now'} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </section>
      )}

      {!loading && data.combos.length > 0 && (
        <section>
          <h2 className="font-display text-3xl font-bold mb-6">Combo & Value Packs</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {data.combos.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}
